import { useId, useState } from 'preact/hooks';
import { HeroShell, useHero } from '../../../ui/hero/HeroShell';
import { shown } from '../../../ui/hero/format';
import { lerp } from '../../../ui/hero/timeline';
import { ANSWER, EXPERTS, EXPLORE_START, GUESSES, STOPS, TL, TOKEN_RANGE, moeCase, moeFrame, type Explore } from './moe-hero';
import './moe-hero.css';

type Frame = ReturnType<typeof moeFrame>;
type Guess = typeof GUESSES[number];
const ROLE = ['a', 'b', 'c'] as const;
const CX = [78, 220, 362];
const display = (value: number) => {
  const n = shown(value);
  return `${n.sign === '≈' ? '≈' : ''}${n.text}`;
};
const pair = (values: readonly number[]) => `(${values.map(v => shown(v).text).join(', ')})`;
const rounded = (values: readonly number[]) => values.some(v => shown(v).sign === '≈');
const nearPair = (values: readonly number[]) => `${rounded(values) ? '≈ ' : ''}${pair(values)}`;

function RoutingPicture({ f }: { f: Frame }) {
  const id = useId(), { row, atRest, dispatch, compute, join } = f;
  const revealed = atRest && join === 1;
  const inputX = lerp(10, 56, f.arrive);
  const description = !atRest ? 'The token and weighted returns are moving through the router.'
    : `Token ${row.token}, input ${pair(row.input)}. Scores in expert order ${row.scores.map(display).join(', ')}.${revealed ?
      ` ${row.routes.map(route => `Expert ${route.expert} ${route.kept ? `ran with weight ${display(route.gate)}` : `was full with ${route.countBefore} slots used and the route was dropped`}`).join('. ')}. Output ${nearPair(row.output)}.` : ''}`;
  return <>
    <p id={id} class="sr-only" aria-live={f.explorable ? 'off' : 'polite'}>{description}</p>
    <svg class="moh-graph" viewBox="0 0 440 337" role="img" aria-label="Token routing and expert join" aria-describedby={id}>
      <path d="M102 45H166" class="moh-pipe" />
      <g transform={`translate(${inputX} 0)`}>
        <rect x="0" y="20" width="96" height="50" rx="8" class="moh-token" />
        <text x="48" y={atRest ? 41 : 50} class="moh-label">{atRest ? `Token ${row.token}` : 'Token'}</text>
        {atRest && <text x="48" y="60" class="moh-small">{pair(row.input)}</text>}
      </g>
      <rect x="166" y="20" width="108" height="50" rx="8" class="moh-router" />
      <text x="220" y={revealed ? 41 : 50} class="moh-label">Router</text>
      {revealed && <text x="220" y="60" class="moh-small">Keep {f.demo.topK}</text>}
      {EXPERTS.map(expert => {
        const x = CX[expert]!, route = row.routes.find(entry => entry.expert === expert);
        const full = route && !route.kept && dispatch === 1;
        const running = route?.kept && compute > 0;
        const upstream = `M220 70C220 101 ${x} 83 ${x} 137`;
        const downstream = `M${x} 215C${x} 258 220 253 220 283`;
        const name = revealed ? full ? 'Full' : running ? 'Ran' : 'Idle' : 'Waiting';
        const output = revealed && running && route?.output ? nearPair(route.output) : '';
        return <g class={`role-${ROLE[expert]}`} key={expert} data-expert={expert} data-state={revealed ? name.toLowerCase() : undefined}>
          <path d={upstream} class="moh-pipe" />
          <path d={downstream} class="moh-pipe" />
          {route && dispatch > 0 && <path d={upstream} pathLength="100" class={`moh-dispatch${full ? ' moh-dropped' : ''}`}
            stroke-dasharray={full ? '5 4' : `${dispatch * 100} 100`} />}
          {route?.kept && join > 0 && <path d={downstream} pathLength="100" class="moh-flow" stroke-width={20 * route.gate} stroke-dasharray={`${join * 100} 100`} />}
          <rect x={x - 55} y="137" width="110" height="78" rx="9" class="moh-expert" />
          {running && <rect x={x - 54} y="138" width="108" height="76" rx="8" class="moh-lit" opacity={compute * .17} />}
          <text x={x} y={atRest ? 159 : 182} class={`moh-label${running ? ' moh-active' : ''}`}>Expert {expert}</text>
          {atRest && <>
            <text x={x} y="181" class={`moh-small${running ? ' moh-active' : ''}`}>{name}</text>
            <text x={x} y="201" class="moh-small" textLength={output.length > 13 ? '99' : undefined} lengthAdjust="spacingAndGlyphs">
              {full ? `${route.countBefore} of ${f.demo.capacity} used` : output}
            </text>
          </>}
          {revealed && Array.from({ length: f.demo.capacity }, (_, slot) =>
            <circle key={slot} cx={x + 9 * (slot - (f.demo.capacity - 1) / 2)} cy="209" r="2.4"
              class={`moh-slot${slot < row.occupied[expert] ? ' moh-slot-filled' : ''}`} />)}
          {f.score > 0 && <>
            <rect x={x - 45} y="99" width="90" height="26" rx="5" class="moh-tag" />
            <rect x={x - 44} y="100" width={88 * f.score} height="24" rx="4" class="moh-lit" opacity=".13" />
            <text x={x} y="117" class="moh-small moh-active">{atRest ? `Score ${display(row.scores[expert])}` : 'Score'}</text>
          </>}
          {full && <path class="moh-block" d={`M${x - 5} 130l10 10m0 -10l-10 10`} />}
          {revealed && route && <>
            <rect x={x - 48} y="222" width="96" height="25" rx="5" class="moh-tag" />
            <text x={x} y="239" class={`moh-small${route.kept ? ' moh-active' : ''}`}>{route.kept ? `Gate ${display(route.gate)}` : 'Dropped'}</text>
          </>}
        </g>;
      })}
      <circle cx="220" cy="281" r="13" class="moh-join" />
      <text x="220" y="287" class="moh-plus">+</text>
      {revealed && <text x="220" y="319" class="moh-label moh-result">Output {nearPair(row.output)}</text>}
    </svg>
  </>;
}

export default function MoeHero() {
  const hero = useHero(TL, 'guess'), [guess, setGuess] = useState<Guess | null>(null);
  const [explore, setExplore] = useState<Explore>(EXPLORE_START);
  const f = moeFrame(hero.t, explore), { row, demo, id } = f;
  const revealed = f.atRest && f.join === 1;
  const change = (next: Explore) => {
    setExplore(next);
    const current = moeCase(next).tokens[2];
    hero.say(`Token 2. ${current.used} ${current.used === 1 ? 'expert' : 'experts'} ran. Output ${nearPair(current.output)}.`);
  };
  return <HeroShell hero={hero} name="moe" title="Watch first: choose experts for each token" caption={f.caption} stops={STOPS} atRest={f.atRest} guessed={guess !== null}
    provenance={<>Uses <code>deriveIV62</code> with the chapter’s changed router gain. The three stored experts are hand-set networks. Pipe widths show the original selected gates.</>}>
    <div class="moh-stage">
      <div class="moh-key">
        <strong>{demo.experts} experts stored{revealed && ` · ${row.used} ran for this token`}</strong>
        <span>Return width = gate · dots = filled slots</span>
      </div>
      <RoutingPicture f={f} />
      <div class="moh-board" data-board
        data-routes={revealed ? row.routes.filter(route => route.kept).map(route => route.expert).join(',') : undefined}
        data-output={revealed ? JSON.stringify(row.output) : undefined}>
        {f.guessable && <div class="moh-prediction role-guess" role="group" aria-label="Predict the experts for Token 0">
          {GUESSES.map(choice => <button key={choice} type="button" aria-pressed={guess === choice} onClick={() => {
            setGuess(choice); hero.say(`You picked experts ${choice}.`);
          }}>{choice}</button>)}
        </div>}
        {id === 'arrive' && <p>Every box gets a score. A box lights up when it runs.</p>}
        {!f.atRest && id !== 'arrive' && <p>Each open route carries the whole token.</p>}
        {revealed && !f.explorable && <>
          <p>Gate × expert return</p>
          {row.routes.filter(route => route.kept && route.output).map(route => <p key={route.expert} class={`moh-sum role-${ROLE[route.expert]}`}>
            <b>{display(route.gate)} × {nearPair(route.output!)} {rounded([route.gate, ...route.output!, ...route.message]) ? '≈' : '='} {pair(route.message)}</b>
          </p>)}
          {id === 'read' && guess && <p>{guess === ANSWER ? 'You picked the two experts that ran.' : `You picked ${guess}. Experts ${ANSWER} ran.`}</p>}
          {id === 'full' && <p>Slots go to tokens in order. Exact score ties put the lower expert number first.</p>}
          {id === 'room' && <p>Across the batch, {demo.acceptedAssignments} routes ran and {demo.droppedAssignments} were dropped.</p>}
        </>}
        {f.explorable && <div class="moh-explore">
          <label class="moh-range role-a"><span>Token 2 first feature <b>{display(explore.x)}</b></span>
            <input type="range" {...TOKEN_RANGE} value={explore.x} onInput={event => change({ ...explore, x: event.currentTarget.valueAsNumber })} />
          </label>
          <label class="moh-select">Experts to keep <select value={explore.topK} onChange={event => change({ ...explore, topK: Number(event.currentTarget.value) })}>
            <option value="1">1 expert</option><option value="2">2 experts</option>
          </select></label>
        </div>}
      </div>
    </div>
  </HeroShell>;
}
