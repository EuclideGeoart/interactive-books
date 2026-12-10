import { useId, useState } from 'preact/hooks';
import { HeroShell, useHero } from '../../../ui/hero/HeroShell';
import { shown } from '../../../ui/hero/format';
import { easeInOutCubic as ease, lerp, window01 } from '../../../ui/hero/timeline';
import { BASE, CURVE, EXPLORE_START, MISS, STOPS, TL, TOKENS, UNIFORM, controlFromGap, gapFromControl, lossCase, lossFrame, type Gaps } from './loss-hero';
import './loss-hero.css';

const ROLES = ['a', 'b', 'c'] as const;
const PENALTY_FACTOR = MISS.rows[0]!.nll / BASE.rows[0]!.nll;
const CHANCE_FACTOR = BASE.rows[0]!.probability / MISS.rows[0]!.probability;
const GUESSES = [2, Math.round(PENALTY_FACTOR), Math.round(CHANCE_FACTOR)] as const;
type Frame = ReturnType<typeof lossFrame>;

function read(value: number, digits = 3) {
  if (value !== 0 && (value < 10 ** -digits || value >= 1e5)) return `≈ ${value.toExponential(2).replace('-', '−')}`;
  return `${Number(value.toFixed(digits)) === value ? '=' : '≈'} ${shown(value, digits).text}`;
}

const chanceText = (p: number) => p > 0 && p < 1e-4 ? 'under 0.01%' : `${read(100 * p, 2).replace(/^= /, '')}%`;
const penaltyText = (loss: number) => `Penalty ${read(loss)} nats`;
const graphX = (p: number) => 74 + 222 * p;
const graphY = (nll: number) => 319 - 25.8 * nll;

function Curve({ f }: { f: Frame }) {
  const title = useId(), description = useId();
  const row = f.run.rows[0]!, x = graphX(row.probability), y = graphY(row.nll);
  const points = f.revealed ? CURVE : [BASE.rows[0]!, ...CURVE.filter(point => point.probability > BASE.rows[0]!.probability)];
  const line = points.map((point, i) => `${i ? 'L' : 'M'}${graphX(point.probability)} ${graphY(point.nll)}`).join(' ');
  return <svg class="lh-picture" viewBox="0 0 360 370" role="img" aria-labelledby={title} aria-describedby={description}>
    <title id={title}>The true token’s chance sets its penalty</title>
    <desc id={description}>{f.atRest
      ? `The observed next token is a. The chances are ${row.shares.map((p, i) => `${TOKENS[i]} ${chanceText(p)}`).join(', ')}. ${penaltyText(row.nll)}.`
      : 'The bar is shrinking and the dot is climbing.'}</desc>
    <text class="lh-title" x="16" y="24">Next-token chances</text>
    {[1, 2, 0].map((c, i) => {
      const rowY = 37 + i * 31;
      return <g key={c} class={`role-${ROLES[c]}`}>
        <rect class="lh-track" x="74" y={rowY} width="222" height="16" rx="3" />
        <rect class={c === 0 ? 'lh-fill' : 'lh-fill lh-other'} x="74" y={rowY} width={222 * row.shares[c]!} height="16" rx="3" />
        {f.atRest && <>
          <text class="lh-token" x="16" y={rowY + 12}>{TOKENS[c]}{c === 0 ? ' · true' : ''}</text>
          <text class="lh-number" x="342" y={rowY + 12} text-anchor="end">{chanceText(row.shares[c]!)}</text>
        </>}
      </g>;
    })}
    <text class="lh-title" x="342" y="147" text-anchor="end">Penalty · −ln(p)</text>
    {[1, 3, 5].map(tick => <g key={tick}>
      <path class="lh-grid" d={`M74 ${graphY(tick)}H296`} />
      {f.atRest && f.revealed && <text class="lh-axis-label" x="64" y={graphY(tick) + 4} text-anchor="end">{tick}</text>}
    </g>)}
    <path class="lh-axis" d="M74 164V319H296" />
    {f.atRest && <>
      <text class="lh-axis-label" x="74" y="336" text-anchor="middle">0%</text>
      <text class="lh-axis-label" x="185" y="336" text-anchor="middle">50%</text>
      <text class="lh-axis-label" x="296" y="336" text-anchor="middle">100%</text>
    </>}
    <text class="lh-axis-label" x="185" y="355" text-anchor="middle">Chance given to the true token</text>
    <path class="lh-curve" d={line} />
    <path class="lh-link" d={`M${x} 115V${y}`} />
    <circle class="lh-dot" cx={x} cy={y} r="5.5" />
  </svg>;
}

function Blocks({ f, selected }: { f: Frame; selected: number }) {
  const title = useId(), description = useId();
  const { run, atRest, stack, level } = f;
  const centers = [76, 180, 284], bottom = 265;
  const width = lerp(62, 186, window01(level, 0, .7));
  const spread = ease(window01(level, .7, 1));
  const normalScale = f.id === 'average' || f.id === 'perplexity' ? BASE.sum : MISS.sum;
  const unit = 132 / Math.max(normalScale, run.sum);
  const meanY = bottom - run.mean * unit;
  let stackedAbove = 0;
  return <svg class="lh-picture" viewBox="0 0 360 370" role="img" aria-labelledby={title} aria-describedby={description}>
    <title id={title}>Three penalty blocks and their mean</title>
    <desc id={description}>{atRest
      ? `The observed tokens are ${TOKENS.join(', ')}. ${run.rows.map((row, i) => `${TOKENS[i]} chance ${chanceText(row.probability)}, ${penaltyText(row.nll)}`).join('. ')}. Sum ${read(run.sum)}, mean ${read(run.mean)}, perplexity ${read(run.perplexity)}.`
      : 'The penalty blocks are moving.'}</desc>
    <text class="lh-title" x="16" y="24">True tokens in this text</text>
    {run.rows.map((row, i) => {
      const x = centers[i]! - 45;
      return <g key={i} class={`role-${ROLES[i]}`}>
        <rect class={f.explorable && i === selected ? 'lh-token-card lh-selected' : 'lh-token-card'} x={x} y="35" width="90" height="59" rx="5" />
        {atRest && <>
          <text class="lh-token" x={centers[i]} y="52" text-anchor="middle">{TOKENS[i]}</text>
          <text class="lh-number" x={centers[i]} y="85" text-anchor="middle">{chanceText(row.probability)}</text>
        </>}
        <rect class="lh-track" x={x + 7} y="61" width="76" height="8" rx="2" />
        <rect class="lh-fill" x={x + 7} y="61" width={76 * row.probability} height="8" rx="2" />
      </g>;
    })}
    <text class="lh-title" x="16" y="119">{level === 1 ? 'Same total, shared evenly' : 'Penalty blocks'}</text>
    <path class="lh-axis" d={`M18 ${bottom}H342`} />
    {/* The blocks shrink to fit large penalties, so one nat is always drawn beside them. */}
    <path class="lh-scale" data-lh-unit={unit} d={`M335 ${bottom}h10m-5 0v${-unit}m-5 0h10`} />
    <text class="lh-axis-label" x="340" y={bottom - unit - 7} text-anchor="middle">1 nat</text>
    <g>
      {run.rows.map((row, i) => {
        const height = row.nll * unit, y = lerp(bottom - height, bottom - (stackedAbove + height) * 62 / width, stack);
        const x = lerp(centers[i]! - 31, 180 - width / 2, stack);
        stackedAbove += height;
        return <g key={i} class={`role-${ROLES[i]}`}>
          {spread > 0
            ? centers.map((center, j) => <rect key={center} class="lh-fill" x={lerp(x + 62 * j, center - 31, spread)} y={y} width="62" height={height / 3} />)
            : <rect class="lh-fill" x={x} y={y} width={width} height={height * 62 / width} />}
          {atRest && stack === 0 && <text class="lh-number" x={centers[i]} y={bottom + 17} text-anchor="middle">{read(row.nll)}</text>}
        </g>;
      })}
    </g>
    {atRest && (level === 1 || f.id === 'limit' || f.explorable) &&
      <path class="lh-mean" d={`M18 ${meanY}H342`} />}
    {atRest && <text class="lh-axis-label" x="180" y="302" text-anchor="middle">
      {stack === 1 && level === 0 ? `Total penalty ${read(run.sum)} nats` : `Mean loss ${read(run.mean)} nats`}
    </text>}
    {f.id === 'perplexity' && <>
      <path class="lh-grid" d="M16 311H344" />
      <text class="lh-number" x="16" y="328">This run</text>
      <text class="lh-result" x="344" y="328" text-anchor="end">Perplexity {read(run.perplexity)}</text>
      <text class="lh-number" x="16" y="352">Equal chances</text>
      {UNIFORM.rows[0]!.shares.map((p, i) => <rect key={i} class={`lh-fill role-${ROLES[i]}`} x={117 + 23 * i} y="341" width={69 * p} height="12" />)}
      <text class="lh-result" x="344" y="352" text-anchor="end">Perplexity {read(UNIFORM.perplexity)}</text>
    </>}
  </svg>;
}

export default function LossHero() {
  const hero = useHero(TL, 'guess');
  const [guess, setGuess] = useState<number | null>(null);
  const [gaps, setGaps] = useState(EXPLORE_START);
  const [position, setPosition] = useState(0);
  const f = lossFrame(hero.t, gaps), { run, atRest } = f;
  const row = run.rows[f.explorable ? position : 0]!;
  const entry = (value: number): Gaps => {
    const next: [number, number, number] = [...gaps];
    next[position] = gapFromControl(value);
    return next;
  };
  const announce = (next: Gaps, selected: number) => {
    const result = lossCase(next), r = result.rows[selected]!;
    hero.say(`${TOKENS[selected]} chance ${chanceText(r.probability)}. ${penaltyText(r.nll)}. Mean loss ${read(result.mean)}. Perplexity ${read(result.perplexity)}.`);
  };

  return <HeroShell hero={hero} name="loss" title="Watch first: the cost of a confident mistake"
    caption={f.caption} stops={STOPS} atRest={atRest} guessed={guess !== null}
    provenance={<>Uses <code>deriveIV42</code> and its stable row helpers with hand-set scores for a, b and stop (EOS). All three observed targets count in the mean.</>}>
    <div class="lh-stage">
      {f.graph ? <Curve f={f} /> : <Blocks f={f} selected={position} />}
      <div class="lh-reading">
        {f.id === 'target' && <p><strong class="role-a">a came next.</strong><br />Read its bar and follow the dotted line to the penalty.</p>}
        {f.guessing && <fieldset class="lh-prediction">
          <legend>How many times as large?</legend>
          {GUESSES.map(factor => <label key={factor}>
            <input type="radio" name="loss-guess" checked={guess === factor}
              onChange={() => { setGuess(factor); hero.say(`Prediction. About ${factor} times as large.`); }} />
            About {factor}×
          </label>)}
        </fieldset>}
        {f.revealed && <>
          <p>Penalty (NLL) = −ln(chance)<br />For one true token, this is cross-entropy.</p>
          {atRest && f.run === MISS && <>
            <p data-lh-ratio={PENALTY_FACTOR}><strong class="role-result">{read(PENALTY_FACTOR, 2)}× the starting penalty</strong><br />
              {read(BASE.rows[0]!.nll).replace(/^= /, '')} → {read(row.nll).replace(/^= /, '')} nats</p>
            {guess !== null && <p class="lh-feedback">{guess === Math.round(PENALTY_FACTOR) ? 'Your prediction matched.' : `You predicted about ${guess}×.`}</p>}
          </>}
        </>}
        {f.id === 'average' && <p>
          <strong>Mean loss = total penalty ÷ positions</strong>
          {atRest && f.level === 1 && <><br /><span data-lh-mean={run.mean}>{read(run.mean)} nats</span></>}
        </p>}
        {f.id === 'perplexity' && <p><strong>Perplexity = exp(mean loss)</strong><br />Equal chances over three choices give perplexity 3 in exact arithmetic.</p>}
        {f.id === 'mistake' && <p>{atRest && run === MISS ? <>
          <strong class="role-a">The first block contributes {chanceText(row.nll / run.sum)} of the total.</strong><br />
          {f.level === 1 ? `Mean loss rises from ${read(BASE.mean).replace(/^= /, '')} to ${read(run.mean).replace(/^= /, '')} nats.` : 'The other two penalties stayed the same.'}
        </> : run === MISS ? 'Stack and share the new total.' : 'Watch the first block grow.'}</p>}
        {f.id === 'limit' && <p><strong>Chance {read(row.probability)}</strong><br />{penaltyText(row.nll)}.<br />The score bounds keep the chance above zero. The blocks are drawn much smaller here: compare the 1 nat mark.</p>}
        {f.explorable && <>
          <label class="lh-select">Position
            <select value={position} onChange={event => {
              const next = Number(event.currentTarget.value); setPosition(next); announce(gaps, next);
            }}>{TOKENS.map((token, i) => <option key={i} value={i}>{i + 1} · {token}</option>)}</select>
          </label>
          <label class="lh-control"><span>True token’s chance <strong>{chanceText(row.probability)}</strong></span>
            <input aria-label="True token’s chance" aria-valuetext={chanceText(row.probability)} type="range"
              min="-1" max="1" step=".001" value={controlFromGap(gaps[position]!)}
              onInput={event => setGaps(entry(event.currentTarget.valueAsNumber))}
              onChange={event => announce(entry(event.currentTarget.valueAsNumber), position)} />
          </label>
          <p data-lh-explore={row.nll}>{penaltyText(row.nll)}<br />Perplexity {read(run.perplexity)}</p>
          <p class="lh-limit-note">{row.probability === 1
            ? 'The stored chance rounds to 100%. The other chances are still positive.'
            : 'Bounded scores keep every stored chance positive.'}</p>
        </>}
      </div>
    </div>
  </HeroShell>;
}
