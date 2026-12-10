import { useState } from 'preact/hooks';
import { Arrow, Dot, Handle, HeroPlane, Label, usePlane, type Pt } from '../../../ui/hero/HeroPlane';
import { HeroShell, useHero } from '../../../ui/hero/HeroShell';
import { shown } from '../../../ui/hero/format';
import { lerp } from '../../../ui/hero/timeline';
import { A, EXPLORE_START, LIMITS, NAMES, RULERS, STOPS, TITLES, TL, compare, rank, similarityFrame } from './similarity-hero';
import './similarity-hero.css';

const ROLES = ['a', 'b', 'c'] as const;
const NOTES = {
  cosine: 'Unit A · unit candidate',
  dot: 'A · candidate = horizontal reach',
  distance: 'Shortest tip-to-tip gap first',
};
const value = (n: number | null) => n === null ? 'Undefined' : `${shown(n).sign} ${shown(n).text}`;
const point = (p: Pt) => `(${shown(p.x).text}, ${shown(p.y).text})`;
type Frame = ReturnType<typeof similarityFrame>;

function Measures({ frame }: { frame: Frame }) {
  const { at } = usePlane();
  const origin = at({ x: 0, y: 0 }), a = at(A), radius = a.x - origin.x;
  const direction = frame.id === 'cases' ? frame.tips[0]! : frame.tips[1]!;
  const angle = Math.atan2(direction.y, direction.x);
  const r = radius * .43;
  const arc = `M${origin.x + r} ${origin.y} a${r} ${r} 0 0 ${angle < 0 ? 1 : 0} ${r * (Math.cos(angle) - 1)} ${-r * Math.sin(angle)}`;
  return <g aria-hidden="true">
    {frame.unit > 0 && <circle class="eh-circle" cx={origin.x} cy={origin.y} r={radius} opacity={frame.unit} />}
    {((frame.unit > 0 || frame.id === 'cases') && angle !== 0) && <path class="eh-arc" d={arc} />}
    {frame.tips.map((tip, i) => {
      const end = at(tip), target = at({ x: tip.x, y: -.84 - i * .38 });
      const y = lerp(end.y, target.y, frame.projection);
      return <g key={i} class={`role-${ROLES[i]}`}>
        {frame.projection > 0 && <>
          <line class="eh-guide" x1={end.x} x2={end.x} y1={end.y} y2={y} />
          <line class="eh-projection" x1={origin.x} x2={lerp(origin.x, end.x, frame.projection)} y1={y} y2={y} />
        </>}
        {frame.bridges > 0 && <line class={i === 2 ? 'eh-gap eh-closest' : 'eh-gap'} x1={a.x} y1={a.y}
          x2={lerp(a.x, end.x, frame.bridges)} y2={lerp(a.y, end.y, frame.bridges)} />}
      </g>;
    })}
  </g>;
}

export default function SimilarityHero() {
  const hero = useHero(TL, 'guess');
  const [guess, setGuess] = useState(0);
  const [b, setB] = useState(EXPLORE_START);
  const f = similarityFrame(hero.t, b);
  const { rows, ruler } = f;
  const order = rows && ruler ? rank(rows, ruler) : null;
  const winner = order?.[0]?.index;
  let caption: string = f.caption;
  if (f.id === 'cosine' && rows) {
    const result = 'B leads by cosine because it points exactly along A.';
    caption = guess > 0 ? `You picked ${NAMES[guess - 1]}. ${result}` : result;
  }
  if (f.id === 'dot' && rows) caption = 'C reaches farthest along A. Its length helps it earn the largest dot product.';
  const description = rows ? `Reference A at ${point(A)}. ${rows.map((_, i) => `${NAMES[i]} at ${point(f.tips[i]!)}`).join('. ')}.` : 'Arrows and comparison guides are moving.';
  const announce = (next: Pt) => {
    const row = compare(next);
    hero.say(`B at ${point(next)}. ${RULERS.map(key => `${TITLES[key]} ${value(row[key])}`).join('. ')}.`);
  };

  return <HeroShell hero={hero} name="similarity" title="Watch first: three ways to compare arrows" caption={caption} stops={STOPS}
    guessed={guess > 0} atRest={rows !== null}
    provenance={<>Hand-set two-feature vectors. Each comparison uses <code>deriveIV17</code>, the same calculation as the lab below.</>}>
    <div class="eh-layout">
      <HeroPlane window={f.view} axisNames={['', '']} label="Reference arrow A and its candidates" description={description}>
        <Arrow to={A} role="ink" dashed width={6} name="reference" />
        {f.tips.map((tip, i) => <Arrow key={i} to={tip} role={ROLES[i]!} width={4} opacity={i === 0 ? 1 : f.others} name={NAMES[i]} />)}
        {f.unit > 0 && <Dot at={A} r={5} role="ink" name="unit-reference" />}
        <Measures frame={f} />
        {winner !== undefined && <g class="role-result"><Winner point={f.tips[winner]!} /></g>}
        {rows && !f.explorable && <>
          <Label at={A} dx={f.unit === 1 ? 17 : 15} dy={-10} role="ink">A</Label>
          {rows.map((_, i) => <Label key={i} at={f.tips[i]!}
            dx={i === 0 ? f.unit === 1 ? -5 : f.id === 'cases' ? -13 : 0 : 13}
            dy={i === 0 ? f.unit === 1 ? 24 : f.id === 'cases' ? 23 : -14 : i === 1 ? -10 : 16}
            role={ROLES[i]!}>{NAMES[i]}</Label>)}
          {f.id === 'cases' && rows[0]!.cosine === null && <Dot at={f.tips[0]!} role="a" name="zero-tip" />}
        </>}
        {f.explorable && <><ExploreLabels frame={f} /><Handle value={b} limits={LIMITS} step={.125} role="a" label={`Candidate B ${point(b)}`}
          onChange={setB} onCommit={announce} /></>}
      </HeroPlane>
      <div class="eh-board" data-explore={f.explorable} data-winner={winner === undefined ? '' : NAMES[winner]}>
        {ruler ? <>
          <p class="eh-heading">{TITLES[ruler]}</p>
          <div class="eh-ranking" data-moving={!rows}>
            {(order ? order.map(entry => entry.index) : NAMES.map((_, i) => i)).map(i =>
              <div key={i} class={`eh-rank role-${ROLES[i]}`} data-leader={winner === i}
                style={{ transform: `translateY(${f.places[i]! * 100}%)`, '--lane': i }}>
                <b>{rows && NAMES[i]}</b><span>{rows && value(rows[i]![ruler])}</span>
              </div>)}
          </div>
          <p class="eh-note">{NOTES[ruler]}</p>
        </> : f.caseLabel || f.explorable ? <>
          <p class="eh-heading">{f.caseLabel ?? `B at ${point(b)}`}</p>
          {RULERS.map(key => {
            const ranked = f.explorable ? rank(rows!, key) : [];
            const reading = ranked.map((entry, i) => `${i === 0 ? '' : entry.value === ranked[i - 1]!.value ? ' = ' : ' › '}${NAMES[entry.index]}`).join('');
            return <div key={key} class="eh-summary" data-ruler={key}>
              <span>{TITLES[key]}</span><strong>{value(rows![0]![key])}</strong>
              {f.explorable && <span class="eh-leaders">{reading}</span>}
            </div>;
          })}
          <p class="eh-note">{rows![0]!.cosine === null ? 'B has no direction.' : f.explorable ? 'Ranked best first' : ''}</p>
        </> : f.guessable ? <>
          <p class="eh-heading">Your prediction</p>
          <input type="range" class="role-guess" min="0" max="3" step="1" value={guess}
            aria-label="Predict which arrow is most similar" aria-valuetext={NAMES[guess - 1] ?? 'No prediction'}
            onInput={event => setGuess(Number(event.currentTarget.value))}
            onChange={event => {
              const chosen = NAMES[Number(event.currentTarget.value) - 1];
              hero.say(chosen ? `Prediction: ${chosen}.` : 'Prediction cleared.');
            }} />
          <div class="eh-guess-labels role-guess" aria-hidden="true">{['None', ...NAMES].map(name => <span key={name}>{name}</span>)}</div>
        </> : f.id === 'arrows' ? <>
          <p class="eh-heading">Candidate tips</p>
          {rows?.map((row, i) => <div key={i} class={`eh-summary role-${ROLES[i]}`}><b>{NAMES[i]}</b><span>{point(row.b)}</span></div>)}
        </> : <p class="eh-heading">{f.id === 'cases' ? 'Follow B' : 'Drag B to compare again'}</p>}
      </div>
    </div>
  </HeroShell>;
}

function ExploreLabels({ frame }: { frame: Frame }) {
  const { at } = usePlane();
  const origin = at({ x: 0, y: 0 }), tip = at(frame.tips[0]!);
  const x = tip.x - origin.x, y = tip.y - origin.y;
  const labels = [
    { p: A, dx: 4, dy: -16, name: 'A', role: 'ink' },
    { p: frame.tips[1]!, dx: 14, dy: -8, name: 'C', role: 'b' },
    { p: frame.tips[2]!, dx: 15, dy: 17, name: 'D', role: 'c' },
  ] as const;
  return <>{labels.map(({ p, dx, dy, name, role }) => {
    const screen = at(p), lx = screen.x + dx - origin.x, ly = screen.y + dy - 7 - origin.y;
    const k = x || y ? Math.max(0, Math.min(1, (lx * x + ly * y) / (x * x + y * y))) : 0;
    const clear = Math.hypot(lx - k * x, ly - k * y) > 20 && Math.hypot(lx - x, ly - y) > 29;
    return clear && <Label key={name} at={p} dx={dx} dy={dy} role={role}>{name}</Label>;
  })}</>;
}

function Winner({ point }: { point: Pt }) {
  const p = usePlane().at(point);
  return <circle class="eh-winner" cx={p.x} cy={p.y} r="10" aria-hidden="true" />;
}
