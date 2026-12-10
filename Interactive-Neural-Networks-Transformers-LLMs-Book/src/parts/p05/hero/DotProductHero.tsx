import { useState } from 'preact/hooks';
import { Arrow, Dot, Handle, HeroPlane, Label, usePlane, type Pt } from '../../../ui/hero/HeroPlane';
import { HeroShell, useHero } from '../../../ui/hero/HeroShell';
import { shown } from '../../../ui/hero/format';
import { lerp } from '../../../ui/hero/timeline';
import { EXPLORE_START, KEYS, MAIN, ONE, QUERY_LIMITS, SIGNED, STOPS, TL, WINNER, dotProductFrame, scoreRow } from './dot-product-hero';
import './dot-product-hero.css';

const VIEW = { xMin: -2.25, xMax: 2.25, yMin: -1.9, yMax: 1.9 };
const HEIGHT = 480 * (VIEW.yMax - VIEW.yMin) / (VIEW.xMax - VIEW.xMin);
const ORIGIN = { x: 0, y: 0 };
const ROLES = ['a', 'b', 'c'] as const;
const LABELS = [{ dx: 21, dy: 17 }, { dx: -19, dy: 20 }, { dx: 23, dy: -17 }];
const n = (value: number) => shown(value).text;
const point = ({ x, y }: Pt) => `(${n(x)}, ${n(y)})`;
const rowY = (j: number) => 106 + j * 99;
const barX = (value: number, range: number) => 225 + 153 * value / range;
type Frame = ReturnType<typeof dotProductFrame>;

function PlaneLine({ from, to, className }: { from: Pt; to: Pt; className: string }) {
  const { at } = usePlane();
  const a = at(from), b = at(to);
  return <line x1={a.x} x2={b.x} y1={a.y} y2={b.y} class={className} aria-hidden="true" />;
}

function Shadows({ f }: { f: Frame }) {
  const { at } = usePlane();
  const q = f.query;
  const length = Math.hypot(q.x, q.y);
  if (!length || !f.bars.some(bar => bar.projection > 0)) return null;
  const lineEnd = { x: 3 * q.x / length, y: 3 * q.y / length };
  // Lay the shorter overlapping shadows on top so their ends remain visible.
  const order = [0, 1, 2].sort((a, b) => Math.abs(f.bars[b]!.raw) - Math.abs(f.bars[a]!.raw));
  const rightAngle = f.shownRow === SIGNED;
  const corner = [{ x: .15, y: -.15 }, { x: .3, y: 0 }, { x: .15, y: .15 }].map(p => at(p));
  return <g aria-hidden="true">
    <PlaneLine className="dph-query-line" from={{ x: -lineEnd.x, y: -lineEnd.y }} to={lineEnd} />
    {order.map(j => {
      const { projection, shadow, raw } = f.bars[j]!;
      if (!projection) return null;
      const key = f.keys[j]!;
      const falling = { x: lerp(key.x, shadow.x, projection), y: lerp(key.y, shadow.y, projection) };
      const cast = { x: shadow.x * projection, y: shadow.y * projection };
      return <g key={j} class={`role-${ROLES[j]}`} data-shadow={KEYS[j]}>
        <PlaneLine className="dph-drop" from={key} to={falling} />
        {Math.abs(raw) > 1e-10 && <PlaneLine className="dph-shadow" from={ORIGIN} to={cast} />}
        {projection === 1 && Math.abs(raw) > 1e-10 && <Dot at={shadow} role={ROLES[j]!} r={5} name="shadow-foot" />}
        {projection < 1 && <Dot at={falling} role={ROLES[j]!} r={5} name="dropping-tip" />}
      </g>;
    })}
    {rightAngle && <polyline points={corner.map(p => `${p.x},${p.y}`).join(' ')} class="dph-right-angle" />}
  </g>;
}

function Transfers({ f }: { f: Frame }) {
  return f.bars.map(({ transfer, shadow, score }, j) => {
    if (transfer <= 0 || transfer >= 1) return null;
    const px = (shadow.x - VIEW.xMin) / (VIEW.xMax - VIEW.xMin);
    const py = (VIEW.yMax - shadow.y) / (VIEW.yMax - VIEW.yMin);
    const bx = barX(score, f.range) / 480, by = rowY(j) / HEIGHT;
    const percent = (v: number) => `${100 * v}%`;
    return <i key={j} aria-hidden="true" class={`dph-transfer role-${ROLES[j]}`}
      style={{
        '--wide-x': percent(lerp(px / 2, .5 + bx / 2, transfer)),
        '--wide-y': percent(lerp(py, by, transfer)),
        '--tall-x': percent(lerp(px, bx, transfer)),
        '--tall-y': percent(lerp(py / 2, .5 + by / 2, transfer)),
      }} />;
  });
}

function describeScores(row: NonNullable<Frame['shownRow']>, scaled: boolean) {
  return `${scaled ? 'Scaled' : 'Raw'} scores. ${row.pairs.map(pair => {
    const s = shown(scaled ? pair.scaled : pair.raw);
    return `${pair.name} ${s.sign === '≈' ? 'about ' : ''}${s.text}`;
  }).join(', ')}.`;
}

export default function DotProductHero() {
  const hero = useHero(TL, 'guess');
  const [guess, setGuess] = useState<(typeof KEYS)[number] | null>(null);
  const [query, setQuery] = useState(EXPLORE_START);
  const f = dotProductFrame(hero.t, query);
  const row = f.shownRow;
  const target = row?.pairs[2];
  const feedback = guess === null ? '' : guess === WINNER ? `You picked ${WINNER}. It reaches farthest forward.` : `You picked ${guess}. ${WINNER} reaches farther forward.`;
  const scoreDescription = row ? describeScores(row, f.scaled) : hero.t > TL.end('guess') ? 'The scores are moving.' : 'Scores are hidden until the reveal.';
  const oneFeature = row === ONE;
  const last = target && shown(f.scaled ? target.scaled : target.raw);

  return <HeroShell hero={hero} name="dot-product" title="Watch first: dot products and scaling"
    caption={f.caption} stops={STOPS} atRest={f.atRest} guessed={guess !== null}
    provenance={<>The arrows are hand-set. Products, sums and scaled scores come from <code>deriveIV23</code>, the calculation used in the lab.</>}>
    <div class="dph-stage" data-stage>
      <HeroPlane window={VIEW} label="Query and key arrows" axisNames={['', '']}
        description={f.atRest ? `Query ${point(f.query)}. ${KEYS.map((name, j) => `Key ${name} ${point(f.keys[j]!)}`).join('. ')}.` : 'The picture is moving.'}>
        <text x="17" y="31" class="dph-plot-title" aria-hidden="true">Query and keys</text>
        <Shadows f={f} />
        {(oneFeature ? [2, 1, 0] : [0, 1, 2]).map(j => <Arrow key={j} to={f.keys[j]!} role={ROLES[j]!} width={oneFeature && j === 0 ? 2 : 4.5} dashed={oneFeature && j === 0} name={`key-${KEYS[j]}`} />)}
        {f.atRest && f.keys.map((key, j) =>
          <Label key={j} at={key} {...(oneFeature && j === 2 ? { dx: 24, dy: -17 } : LABELS[j]!)} role={ROLES[j]!}>{KEYS[j]}</Label>)}
        <Arrow to={f.query} role="ink" dashed width={3} name="query" />
        {f.atRest && !oneFeature && !f.explorable &&
          <Label at={f.query} dx={-21} dy={f.query.y > 0 ? 44 : 24} anchor="end" role="ink">query</Label>}
        {f.explorable && <Handle value={f.query} limits={QUERY_LIMITS} step={.25} role="ink" label={`Query ${point(f.query)}`} onChange={setQuery}
          onCommit={next => hero.say(`Query ${point(next)}. ${describeScores(scoreRow(next), true)}`)} />}
      </HeroPlane>

      <svg class="dph-chart" viewBox={`0 0 480 ${HEIGHT}`} role="img" aria-label={scoreDescription} data-board>
        <g aria-hidden="true">
          <text x="17" y="31" class="dph-plot-title">{row ? (f.scaled ? 'Scaled scores' : 'Raw scores') : 'Scores'}</text>
          {row && <text x="463" y="31" text-anchor="end" class="dph-muted">D<tspan baseline-shift="sub" font-size="12">k</tspan> = {row.width}</text>}
          <text x="69" y="65" class="dph-muted">−</text>
          <text x="376" y="65" class="dph-muted">+</text>
          {f.atRest && <text x="225" y="65" text-anchor="middle" class="dph-muted">0</text>}
          <line x1="225" x2="225" y1="77" y2="349" class="dph-zero" />
          {f.bars.map(({ raw, score, transfer }, j) => {
            const y = rowY(j), pair = row?.pairs[j], value = pair && shown(f.scaled ? pair.scaled : pair.raw);
            const end = barX(score, f.range);
            return <g key={j} class={`role-${ROLES[j]}`} data-part={`score-${KEYS[j]}`}>
              <text x="18" y={y + 6} class="dph-key-name">{KEYS[j]}</text>
              <line x1="72" x2="378" y1={y} y2={y} class="dph-track" />
              {transfer > 0 && <>
                <line x1="225" x2={end} y1={y} y2={y} class="dph-score" />
                {f.id === 'scale' && <line class="dph-raw-mark" x1={barX(raw, f.range)} x2={barX(raw, f.range)} y1={y - 12} y2={y + 12} />}
                <circle cx={end} cy={y} r="5" class="dph-end" />
              </>}
              {value && <text x="470" y={y + 6} text-anchor="end" class="dph-value" data-score={KEYS[j]}>{value.sign} {value.text}</text>}
            </g>;
          })}
        </g>
      </svg>
      <Transfers f={f} />
    </div>

    <p class="sr-only" aria-live="polite">{row && !f.explorable && `${scoreDescription}${f.id === 'read' ? ` ${feedback}` : ''}`}</p>
    <div class="dph-readout" data-readout>
      {f.guessable && <div class="dph-predict" role="group" aria-label="Predict which key agrees most">
        {KEYS.map(key => <button type="button" key={key} aria-pressed={guess === key}
          onClick={() => { setGuess(key); hero.say(`Guess set to key ${key}.`); }}>Key {key}</button>)}
      </div>}
      {row && target && last && f.id !== 'products' && <div>
        <p><strong class="role-c">Key C</strong> <span class="dph-equation">{target.products.map((_, j) => {
          const q = j === 0 ? row.query.x : row.query.y;
          const k = j === 0 ? target.key.x : target.key.y;
          return <span key={j}>{j > 0 && ' + '}<span class="dph-term">{q < 0 ? `(${n(q)})` : n(q)}×{n(k)}</span></span>;
        })}
        {' = '}{n(target.raw)}{f.scaled && <span class="dph-scaled"> → {n(target.raw)} ÷ √{n(row.width)} {last.sign} <strong>{last.text}</strong></span>}</span></p>
        {oneFeature && <p class="dph-detail">With both features, C had {MAIN.pairs[2]!.products.map(n).join(' + ')} to add and used √{n(MAIN.width)} as the divisor.</p>}
        {f.id === 'read' && guess !== null && <p class="dph-feedback">{feedback}</p>}
      </div>}
      {f.id === 'products' && <p class="dph-detail">Forward shadows give positive scores. Backward shadows give negative scores.</p>}
      {f.id === 'scale' && !row && <p class="dph-detail">The dashed marks show the raw endpoints.</p>}
    </div>
  </HeroShell>;
}
