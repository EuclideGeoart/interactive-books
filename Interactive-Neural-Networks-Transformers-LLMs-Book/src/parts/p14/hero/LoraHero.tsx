import { useId, useState } from 'preact/hooks';
import { Handle, HeroPlane, type Pt } from '../../../ui/hero/HeroPlane';
import { HeroShell, useHero } from '../../../ui/hero/HeroShell';
import { shown } from '../../../ui/hero/format';
import { lerp } from '../../../ui/hero/timeline';
import { CELLS, EXPLORE_START, FACTORS, MODEL, SIZES, SIZE_START, STOPS, TARGET, TL, counts, exploreRow, loraFrame } from './lora-hero';
import './lora-hero.css';

type Frame = ReturnType<typeof loraFrame>;
const cellText = (value: number) => {
  const display = shown(value);
  return `${display.sign === '≈' ? '≈' : ''}${display.text}`;
};
const integer = (value: number) => value.toLocaleString('en-US');
const spoken = (value: number) => `${shown(value).sign === '≈' ? 'about ' : ''}${shown(value).text}`;
const limits = { xMin: -2.35, xMax: 2.35, yMin: -1.65, yMax: 1.65 };
const SIZE = 64;
const X = 274, Y = 104;

function Matrix({ values, x, y, columns = 2, size = SIZE, role, read, active = -1, fill }: {
  values: readonly number[]; x: number; y: number; columns?: number; size?: number; role: string;
  read: boolean; active?: number; fill?: readonly number[];
}) {
  return <g class={`role-${role}`}>
    {values.map((value, i) => {
      const cx = x + (i % columns) * size, cy = y + Math.floor(i / columns) * size;
      const amount = fill?.[i] ?? 1, text = cellText(value);
      return <g key={i}>
        <rect class="lah-cell" x={cx} y={cy} width={size} height={size} />
        <rect class="lah-dye" x={cx + 1} y={cy + 1} width={Math.max(0, (size - 2) * amount)} height={size - 2}
          style={{ opacity: (value === 0 ? .08 : .2) + (i === active ? .24 : 0) }} />
        {i === active && <rect class="lah-focus-cell" x={cx + 1} y={cy + 1} width={size - 2} height={size - 2} />}
        {read && amount === 1 && <text class="lah-value" x={cx + size / 2} y={cy + size / 2 + size * .09} font-size={size * .3}
          textLength={text.length >= 6 ? size - 7 : undefined} lengthAdjust="spacingAndGlyphs">{text}</text>}
      </g>;
    })}
  </g>;
}

function Caption({ x, y, children, role = 'ink' }: { x: number; y: number; children: string; role?: string }) {
  return <text class={`lah-diagram-label role-${role}`} x={x} y={y}>{children}</text>;
}

function Lock({ x, y }: { x: number; y: number }) {
  return <g transform={`translate(${x} ${y})`} class="lah-lock">
    <rect x="-7" y="-1" width="14" height="10" rx="2" /><path d="M-4 -1v-3a4 4 0 0 1 8 0v3 M0 3v2" />
  </g>;
}

function CountDrawing({ f }: { f: Frame }) {
  const count = counts(f.size), size = f.atRest ? f.size : f.visibleSize;
  // At high density the lines are a schematic sample. The captions always give the exact counts.
  const lines = Math.min(20, Math.floor(size)), extent = Math.min(150, 105 + size * 6), slot = extent / size;
  const x = 278, y = 93;
  const description = f.atRest
    ? `${f.size} rows and columns. By formula, ${integer(count.full)} full trainables and ${integer(count.factors)} rank-one factor trainables.`
    : 'The weight grid gains rows and columns; the two strips grow in length.';
  return <svg class="lah-drawing" viewBox="0 0 440 270" role="img" aria-label={description}>
    <Caption x={105} y={48}>Full grid</Caption>
    <Caption x={348} y={48}>Rank-one strips</Caption>
    <g class="role-ink">
      <rect x={32} y={78} width={extent} height={extent} class="lah-cell" />
      <rect x={33} y={79} width={extent - 2} height={extent - 2} class="lah-dye" opacity=".17" />
      {Array.from({ length: lines - 1 }, (_, i) => {
        const offset = extent * (i + 1) / lines;
        return <path key={i} class="lah-mesh" d={`M${32 + offset} 78 v${extent} M32 ${78 + offset} h${extent}`} />;
      })}
    </g>
    <rect class="lah-mesh lah-outline" x={x} y={y} width={extent} height={extent} />
    <g class="role-a">
      <rect class="lah-strip" x={x} y={y - 7 - Math.max(slot, 3)} width={extent} height={Math.max(slot, 3)} />
      <text class="lah-axis-mark" x={x + extent / 2} y={y - 10}>A</text>
    </g>
    <g class="role-b">
      <rect class="lah-strip" x={x - 7 - Math.max(slot, 3)} y={y} width={Math.max(slot, 3)} height={extent} />
      <text class="lah-axis-mark" x={x - 12} y={y + extent / 2 + 5} text-anchor="end">B</text>
    </g>
  </svg>;
}

function WeightDrawing({ f }: { f: Frame }) {
  const uid = useId();
  const { row, atRest: read, id } = f;
  const overlay = id === 'overlay', limit = id === 'limit';
  const multiply = id === 'multiply', showFactors = !overlay && !limit;
  const colX = X + (f.cell % 2) * SIZE + 10, rowY = Y + Math.floor(f.cell / 2) * SIZE + 13;
  const description = !read ? 'Colored cells fill or slide into place.'
    : limit ? `Rank-one change ${row.delta.map(spoken).join(', ')}. Needed change ${TARGET.map(spoken).join(', ')}. The needed rows are not multiples.`
      : `Frozen base ${row.base.map(spoken).join(', ')}. B column ${row.B.map(spoken).join(', ')}. A row ${row.A.map(spoken).join(', ')}. ${
        multiply ? `Filled product cells ${row.product.filter((_, i) => f.fill[i] === 1).map(spoken).join(', ')}.`
          : overlay || f.explorable ? `Weights in use ${row.weights.map(spoken).join(', ')}.` : ''}`;
  return <>
    <p id={uid} class="sr-only" aria-live={f.explorable ? 'off' : 'polite'}>{description}</p>
    <svg class="lah-drawing" viewBox="0 0 440 270" role="img" aria-label="LoRA weight and factor grids" aria-describedby={uid}>
    {limit ? <>
      <Caption x={100} y={64} role="result">Rank-one change</Caption>
      <Matrix values={row.delta} x={36} y={Y - 15} role="result" read={read} />
      <Caption x={338} y={64}>Needed for this task</Caption>
      <Matrix values={TARGET} x={X} y={Y - 15} role="ink" read={read} />
      <path class="lah-row-link role-result" d="M33 123H19v64h14 M28 181l5 6-5 6" />
      <Caption x={100} y={244} role="result">One row scaled</Caption>
      <Caption x={338} y={244}>Different directions</Caption>
    </> : <>
      <Caption x={f.explorable ? 85 : 88} y={f.explorable ? 22 : 90}>Frozen base</Caption>
      <Lock x={f.explorable ? 153 : 161} y={f.explorable ? 17 : 85} />
      <Matrix values={row.base} x={f.explorable ? 35 : 24} y={f.explorable ? 29 : Y} size={f.explorable ? 50 : SIZE} role="ink" read={read} />
      {showFactors && <>
        <Caption x={X + SIZE} y={18} role="a">A · 1×2</Caption>
        <Caption x={X - 56} y={94} role="b">B · 2×1</Caption>
        <Matrix values={row.A} x={X} y={26} role="a" read={read} active={multiply ? f.cell % 2 : f.explorable ? 1 : -1} />
        <Matrix values={row.B} x={X - 88} y={Y} columns={1} role="b" read={read} active={multiply ? Math.floor(f.cell / 2) : f.explorable ? 1 : -1} />
        <Caption x={X + SIZE} y={254} role="result">{multiply ? 'Product BA' : 'Change ΔW'}</Caption>
        <Matrix values={multiply ? row.product : row.delta} x={X} y={Y} role="result" read={read} active={multiply ? f.cell : -1} fill={multiply ? f.fill : undefined} />
      </>}
      {multiply && <g aria-hidden="true">
        <path class="lah-guide role-a" d={`M${colX} 90 V${rowY}`} />
        <path class="lah-guide role-b" d={`M250 ${rowY} H${colX}`} />
        <circle class="lah-meet role-result" cx={colX} cy={rowY} r="3" />
      </g>}
      {overlay && <>
        <Caption x={X + SIZE} y={90} role="result">{read ? 'Weights in use' : 'Copy of base'}</Caption>
        <Matrix values={read ? row.weights : row.base} x={X} y={Y} role={read ? 'result' : 'ink'} read={read} />
        {f.fuse < 1 && <g opacity={1 - f.fuse}>
          <Matrix values={row.delta} x={X - 108 * f.separate * (1 - f.merge)} y={Y} role="result" read={false} />
        </g>}
        {read && <text x="213" y="181" class="lah-overlay-arrow">→</text>}
      </>}
      {f.explorable && <>
        <Caption x={85} y={151} role="result">Weights in use</Caption>
        <Matrix values={row.weights} x={35} y={160} size={50} role="result" read={read} />
      </>}
    </>}
    </svg>
  </>;
}

export default function LoraHero() {
  const hero = useHero(TL, 'guess'), [guess, setGuess] = useState<number | null>(null);
  const [explore, setExplore] = useState(EXPLORE_START), [sizeIndex, setSizeIndex] = useState(SIZE_START);
  const f = loraFrame(hero.t, explore, sizeIndex), { row, id } = f;
  const count = counts(f.size), gap = guess === null ? null : Math.abs(guess - MODEL.factors);
  const a = row.A[f.cell % 2], b = row.B[Math.floor(f.cell / 2)];
  const point: Pt = { x: explore.a, y: explore.b };

  return <HeroShell hero={hero} name="lora" title="Watch first: a change made from two strips" caption={f.caption} stops={STOPS} atRest={f.atRest} guessed={guess !== null}
    provenance={<>The toy values use <code>deriveIV56</code> and the chapter’s factor evaluator. The larger grids use the counting formula only. The base stays stored.</>}>
    <div class="lah-stage">
      <div class="lah-key" aria-live="polite"><strong>{id === 'grow' ? 'Formula counts · square grids at rank one' : 'Chapter model · rank one'}</strong>
        <span>{id === 'grow' ? 'Larger grids drawn schematically' : 'Locked base · trainable strips'}</span></div>
      {id === 'grow' ? <CountDrawing f={f} /> : <WeightDrawing f={f} />}
      <div class="lah-readout" data-board
        data-count={id === 'count' ? `${MODEL.factors}/${MODEL.full}` : id === 'grow' && f.atRest ? `${count.factors}/${count.full}` : undefined}
        data-cell={id === 'multiply' && f.atRest ? f.cell : undefined}
        data-weights={(f.explorable || id === 'overlay') && f.atRest ? JSON.stringify(row.weights) : undefined}>
        {f.guessable && <label class="lah-range role-guess"><span>Numbers to train in both strips <strong>{guess ?? '—'}</strong></span>
          <input type="range" min="0" max="10" step="1" value={guess ?? 0} onInput={event => {
            const value = event.currentTarget.valueAsNumber;
            setGuess(value);
            hero.say(`You guessed ${value}.`);
          }} />
        </label>}
        {id === 'setup' && <p><b class="role-b">B starts at zero.</b> Every change is zero, so the weights in use match the frozen base.</p>}
        {id === 'count' && <><p class="lah-equation"><b class="role-b">{MODEL.factors} in the strips</b> = {MODEL.full} in the full grid</p>
          {gap !== null && <p>{gap === 0 ? 'Your guess matched.' : `Your guess was off by ${gap}.`}</p>}
        </>}
        {id === 'grow' && f.atRest && <>
          <div class="lah-counts">
            <p>Full grid <b>{integer(count.full)}</b> <span>rows × columns</span></p>
            <p>Strips <b class="role-b">{integer(count.factors)}</b> <span>rank × (rows + columns)</span></p>
          </div>
          <label class="lah-range role-ink"><span>Grid side <strong>{integer(f.size)}</strong></span>
            <input type="range" min="0" max={SIZES.length - 1} step="1" value={sizeIndex} aria-valuetext={integer(f.size)} onFocus={hero.pause} onInput={event => {
              const index = event.currentTarget.valueAsNumber, next = counts(SIZES[index]!);
              hero.pause(); setSizeIndex(index);
              hero.say(`${integer(SIZES[index]!)} per side. ${integer(next.full)} full grid trainables, ${integer(next.factors)} in the strips.`);
            }} />
          </label>
        </>}
        {id === 'grow' && !f.atRest && <p>The square fills out faster than the strips.</p>}
        {id === 'multiply' && <>
          <p>Green row entry × blue column entry</p>
          {f.atRest && <p class="lah-equation"><b class="role-b">{cellText(b)}</b> × <b class="role-a">{cellText(a)}</b> <b class="role-result">{shown(row.product[f.cell]).sign} {shown(row.product[f.cell]).text}</b></p>}
        </>}
        {id === 'overlay' && <><p class="lah-equation">Frozen base + <b class="role-result">change</b> = weights in use</p>
          {f.atRest && <p>At scale ×{row.scale}, top left {cellText(row.base[0])} + {cellText(row.delta[0])} {shown(row.weights[0]).sign} {shown(row.weights[0]).text}</p>}
        </>}
        {id === 'limit' && <p>The needed rows have signs <b>+ +</b> and <b>− +</b>. In exact arithmetic, scaling a row can flip both signs or keep both.</p>}
        {id === 'explore' && !f.explorable && <p>The locked grid stays in place as the two strips change.</p>}
        {f.explorable && <div class="lah-explore">
          <div class="lah-pad">
            <p>Edit A₂ and B₂</p>
            <HeroPlane window={limits} label="Factor values" description="Move horizontally to edit the second A entry and vertically to edit the second B entry." axisNames={['A₂', 'B₂']}>
              <Handle value={point} limits={FACTORS} step={.25} role="ink" label={`Strip values A two ${spoken(point.x)}, B two ${spoken(point.y)}`}
                onChange={next => setExplore(old => ({ ...old, a: next.x, b: next.y }))}
                onCommit={next => {
                  const edited = exploreRow({ a: next.x, b: next.y, alpha: explore.alpha });
                  hero.say(`A two ${spoken(next.x)}. B two ${spoken(next.y)}. Bottom right weight ${spoken(edited.weights[3])}.`);
                }} />
            </HeroPlane>
          </div>
          <label class="lah-scale"><span>Scale (α/r)</span><select value={explore.alpha} onChange={event => {
            const alpha = Number(event.currentTarget.value);
            const edited = exploreRow({ ...explore, alpha });
            setExplore(old => ({ ...old, alpha }));
            hero.say(`Scale ${alpha}. Bottom right weight ${spoken(edited.weights[3])}.`);
          }}><option value="1">×1</option><option value="2">×2</option></select></label>
        </div>}
      </div>
    </div>
  </HeroShell>;
}
