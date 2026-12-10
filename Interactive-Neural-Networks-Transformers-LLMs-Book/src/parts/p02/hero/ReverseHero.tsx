import { useId, useState } from 'preact/hooks';
import { HeroShell, useHero } from '../../../ui/hero/HeroShell';
import { shown } from '../../../ui/hero/format';
import { lerp } from '../../../ui/hero/timeline';
import { ARRIVALS, EDGES, EXPLORE_START, INPUTS, MAIN, STOPS, TL, WEIGHT, reverseFrame, reverseRow, type EdgeId, type Node } from './reverse-hero';
import './reverse-hero.css';

const NODES = {
  x: [27, 80, 'x', 'a'], w: [27, 170, 'w', 'b'], q: [103, 125, 'q', 'a'],
  b: [190, 22, 'b', 'c'], r: [190, 77, 'r', 'c'], s: [190, 178, 's', 'b'],
  prediction: [256, 125, 'p', 'ink'], error: [318, 125, 'e', 'ink'],
  loss: [376, 125, 'L', 'result'], y: [318, 191, 'y', 'ink'],
} as const satisfies Record<Node, readonly [number, number, string, string]>;
// Every path is drawn from consumer back to operand, with a separate port for each use of q.
const PIPES: Record<EdgeId, string> = {
  q_x: 'M83 117 C61 113 68 80 47 80', q_w: 'M83 135 C61 139 68 170 47 170',
  r_q: 'M170 77 C146 77 147 115 123 115', r_b: 'M190 60 V39',
  s_left: 'M170 169 C151 169 145 128 123 128', s_right: 'M170 187 C139 187 150 140 123 140',
  prediction_r: 'M236 117 C219 117 228 77 210 77', prediction_s: 'M236 135 C219 135 228 178 210 178',
  error_prediction: 'M298 125 H276', error_y: 'M318 142 V174', loss_error: 'M356 125 H338',
};
const arrivalRole = (id: EdgeId) => id === 'r_q' ? 'c' : id === 's_left' || id === 's_right' ? 'b' : 'result';
const n = (value: number, digits = 3) => shown(value, digits).text;
const exact = (value: number, digits = 3) => `${shown(value, digits).sign} ${n(value, digits)}`;
const sign = (value: number) => value < 0 ? '−' : '+';
const signed = (value: number) => value === 0 ? '0' : `${sign(value)}${n(Math.abs(value))}`;
const spoken = (value: number) => `${shown(value).sign === '≈' ? 'about ' : ''}${n(value)}`;

type Frame = ReturnType<typeof reverseFrame>;
function Graph({ frame: f }: { frame: Frame }) {
  const uid = useId();
  const marker = (name: string) => `url(#${uid}-${name})`;
  const nodes = Object.entries(NODES) as [Node, typeof NODES[Node]][];
  const input = (node: Node) => INPUTS.some(key => key === node);
  const received = (node: Node) => EDGES.filter(edge => edge.source === node).every(edge => f.reverse[edge.id] === 1);
  const valueAt = (node: Node) => {
    if (!f.row) return null;
    if (!f.backward) return f.row.values[node];
    return received(node) ? f.row.adjoint(node) : null;
  };
  const description = f.row
    ? `Weight w and input x make q. The sum r reads q once and the square s reads it twice. Prediction p adds r and s. Error e subtracts target y, then loss L halves the squared error. ${f.backward ? 'Backward sensitivities' : 'Forward values'}: ${nodes.flatMap(([node, [, , symbol]]) => valueAt(node) === null ? [] : [`${symbol} ${spoken(valueAt(node)!)}`]).join(', ')}.`
    : f.backward ? 'Sensitivity is moving backward through the graph.' : 'Values are moving forward through the graph.';
  return <>
    <p id={`${uid}-description`} class="sr-only" aria-live={f.explorable ? 'off' : 'polite'}>{description}</p>
    <svg class="rvh-graph" role="img" aria-label="Computational graph" aria-describedby={`${uid}-description`} viewBox="0 0 402 213">
      <defs>
        {['a', 'b', 'c', 'result', 'ink'].map(role => <marker key={role} id={`${uid}-${role}`} class={`role-${role}`} viewBox="0 0 6 8" refX="5" refY="4" markerWidth="6" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto-start-reverse">
          <path class="rvh-arrow" d="M0 0 L6 4 L0 8 Z" />
        </marker>)}
      </defs>
      {EDGES.map(({ id }) => {
        const p = f.backward ? f.reverse[id] : f.forward[id];
        const { from, contribution } = f.picture.edges[id];
        const amount = f.backward ? lerp(from, contribution, p) : 1;
        const role = f.backward ? arrivalRole(id) : 'ink';
        const width = f.backward ? Math.abs(amount) * f.pipeScale : 3.5;
        const offset = f.backward ? lerp(35, -100, p) : lerp(-100, 35, p);
        const active = p > 0 && p < 1 && width > 0;
        const arrived = p === 1 && amount !== 0;
        return <g key={id} class={`role-${role}`}>
          <path class="rvh-pipe" d={PIPES[id]} />
          {arrived && <>
            <path class="rvh-flow" d={PIPES[id]} stroke-width={f.backward ? Math.abs(amount) * f.pipeScale : 1.6} stroke-dasharray={f.backward && amount < 0 ? '4 3' : undefined} />
            <path class="rvh-direction" d={PIPES[id]} marker-end={f.backward ? marker(role) : undefined} marker-start={f.backward ? undefined : marker(role)} />
          </>}
          {active && <>
            <path class="rvh-flow rvh-halo" d={PIPES[id]} pathLength="100" stroke-width={width + 6}
              stroke-dasharray="35 100" stroke-dashoffset={offset} />
            <path class="rvh-flow" d={PIPES[id]} pathLength="100" stroke-width={width}
              stroke-dasharray={f.backward && amount < 0 ? '9 4 9 4 9 100' : '35 100'} stroke-dashoffset={offset} />
          </>}
        </g>;
      })}
      {nodes.map(([node, [x, y, symbol, role]]) => {
        const fed = Math.min(...EDGES.filter(edge => edge.target === node).map(edge => f.forward[edge.id]));
        const fill = f.backward ? (node === 'loss' || received(node) ? 1 : 0) : input(node) ? 1 : fed;
        const value = valueAt(node);
        const shownLabel = value === null ? '' : `${shown(value).sign === '≈' ? '≈' : ''}${f.backward ? signed(value) : n(value)}`;
        const junction = f.backward && node === 'q';
        const band = 17 * f.sum / f.sumScale;
        return <g key={node} class={`rvh-node role-${f.backward && (fill || junction) ? 'result' : role}`} transform={`translate(${x} ${y})`}>
          <rect class="rvh-vessel" x="-20" y="-17" width="40" height="34" rx="8" />
          {fill > 0 && <rect class="rvh-fill" x="-19" y="-16" width="38" height={32 * fill} rx="7" transform="scale(1 -1)" />}
          {junction && !f.collected && <>
            <path class="rvh-origin" d="M0 5 v7" />
            <rect class="rvh-band" x={Math.min(0, band)} y="6" width={Math.abs(band)} height="5" />
          </>}
          {f.row && <><text class="rvh-name" y={shownLabel || junction ? '-4' : '5'}>{symbol}</text>
            {shownLabel && <text class="rvh-value" y="11" textLength={shownLabel.length >= 5 ? "34" : undefined} lengthAdjust="spacingAndGlyphs">{shownLabel}</text>}</>}
        </g>;
      })}
    </svg>
  </>;
}

export default function ReverseHero() {
  const hero = useHero(TL, 'guess'), [guess, setGuess] = useState<number | null>(null), [w, setWeight] = useState(EXPLORE_START);
  const f = reverseFrame(hero.t, w), { row } = f;
  const gap = guess === null ? null : Math.abs(guess - MAIN.adjoint('q'));
  const caption = f.id === 'read' && row && gap !== null
    ? `The total now reaches both inputs. ${gap === 0 ? 'Your guess matched.' : `Your guess was ${n(gap)} away.`}` : f.caption;
  const changeGuess = (value: number) => { setGuess(value); hero.say(`Guess set at ${spoken(value)}.`); };
  const changeWeight = (value: number) => {
    setWeight(value);
    const next = reverseRow(value);
    hero.say(`Weight ${spoken(value)}. Sensitivity at q ${spoken(next.adjoint('q'))}. ${INPUTS.map(key => `${key} ${spoken(next.adjoint(key))}`).join(', ')}.`);
  };
  const sumWidth = Math.abs(f.sum) / f.sumScale * 44;
  const sumExact = row && ARRIVALS.every(key => shown(row.edges[key].contribution).sign === '=') && shown(row.adjoint('q')).sign === '=';
  const seed = row?.edges.loss_error;

  return <HeroShell hero={hero} name="reverse" title="Watch first: three paths meet at q" caption={caption} stops={STOPS} atRest={f.atRest} guessed={guess !== null}
    provenance={<>Uses this chapter’s <code>deriveIV07</code> trace. The flat-square and cancellation examples magnify the thinner pulses so you can see them.</>}>
    <div class="rvh-stage">
      <div class="rvh-key">
        <strong>{f.backward ? '← Backward sensitivities' : 'Forward values →'}</strong>
        <span>{f.backward ? 'Wider means stronger · dashed means negative' : 'Multiply → branch → compare'}</span>
      </div>
      <Graph frame={f} />
      <div class="rvh-readout" data-board data-equation={row && f.collected ? n(row.adjoint('q')) : 'question'}>
        {f.backward && <>
          <div class="rvh-total"><strong>{row ? 'Running total at q' : 'Running total'}</strong><span aria-hidden="true">{row && (f.collected ? exact(row.adjoint('q')) : 'waiting for arrivals')}</span></div>
          <div class="rvh-track" aria-hidden="true"><span>−</span><i style={{ width: `${sumWidth}%`, left: `${50 - (f.sum < 0 ? sumWidth : 0)}%` }} /><span>+</span></div>
        </>}
        {f.guessable ? <label class="rvh-range role-guess">
          <span>Your guess for q’s sensitivity <strong>{guess === null ? '—' : signed(guess)}</strong></span>
          <input type="range" min="-12" max="12" step=".5" value={guess ?? 0} onInput={event => changeGuess(event.currentTarget.valueAsNumber)} />
        </label> : f.explorable ? <label class="rvh-range role-b">
          <span>Weight w <strong>{exact(w, 4)}</strong></span>
          <input type="range" {...WEIGHT} value={w} onInput={event => changeWeight(event.currentTarget.valueAsNumber)} />
        </label> : null}
        {!f.backward && !f.guessable && <p class="rvh-equation">{row ? <>One stored value <b>q</b> feeds <b class="role-c">r = q + b</b> and <b class="role-b">s = q × q</b>.</> : 'Follow the values as the nodes fill.'}</p>}
        {row && f.backward && <p class="rvh-equation">
          {f.collected ? <>{ARRIVALS.map((key, i) => <span key={key}>{i > 0 && ' + '}<b class={`role-${arrivalRole(key)}`}>{row.edges[key].contribution < 0 && i > 0 ? `(${n(row.edges[key].contribution)})` : n(row.edges[key].contribution)}</b></span>)} <b class="role-result">{sumExact ? '=' : '≈'} {n(row.adjoint('q'))}</b></>
            : f.reverse.loss_error === 1
              ? <>The first pipe <b class="role-result">{n(seed!.from)} × {n(seed!.factor)} {exact(seed!.contribution)}</b></>
              : <>Seed at loss <b class="role-result">{exact(row.adjoint('loss'))}</b></>}
        </p>}
        {f.id === 'read' && row && <p class="rvh-equation">Toward w, <b class="role-result">{n(row.edges.q_w.from)} × {n(row.edges.q_w.factor)} {exact(row.edges.q_w.contribution)}</b>. Toward x, <b class="role-result">{n(row.edges.q_x.from)} × {n(row.edges.q_x.factor)} {exact(row.edges.q_x.contribution)}</b>.</p>}
        {f.id === 'flat' && row && <p class="rvh-equation">At q {exact(row.values.q)}, both square pipes multiply by zero.</p>}
        {f.id === 'cancel' && row && <p class="rvh-equation">Loss {exact(row.values.loss, 5)}. Bias and target still have sensitivity.</p>}
      </div>
    </div>
  </HeroShell>;
}
