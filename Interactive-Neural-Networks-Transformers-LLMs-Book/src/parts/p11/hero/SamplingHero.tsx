import { useId, useMemo, useState } from 'preact/hooks';
import { HeroShell, useHero } from '../../../ui/hero/HeroShell';
import { shown } from '../../../ui/hero/format';
import { clamp, lerp } from '../../../ui/hero/timeline';
import { BATCH_SIZE, COOL, EXPLORE_START, FAVOURITE, INITIAL, MAIN, STOPS, TL, TOKENS, drawBatch, samplingFrame, samplingRow, share, type Explore } from './sampling-hero';
import './sampling-hero.css';

const ROLES = ['a', 'b', 'ink', 'c'] as const;
const decimal = (n: number) => `${shown(n).sign} ${shown(n).text}`;
const tokenName = (token: number) => `“${TOKENS[token]}”`;
const X = 14, WHOLE = 316;
const position = (v: number) => X + WHOLE * clamp(v);
const barY = (rank: number) => 50 + rank * 30;
const describePick = (row: typeof MAIN) => `Draw u ${decimal(row.draw)} selects ${tokenName(row.picked)}, token ID ${row.pickedID}.`;

type Batch = ReturnType<typeof drawBatch>;
const describeBatch = ({ counts }: Batch) =>
  `Out of ${BATCH_SIZE} draws, ${counts.map((count, i) => `${tokenName(i)} came up ${count} times`).join(', ')}.`;

function Picture({ f, guess, batch }: { f: ReturnType<typeof samplingFrame>; guess: number | null; batch: Batch | null }) {
  const title = useId(), description = useId();
  const { row, atRest, ranked, intervals, threshold, final, reorder, lift, landing, stripArrival, picked } = f;
  const stripY = lerp(216, 184, final), stripH = 26;
  const thresholdReady = threshold !== null && threshold === row.topP;
  const crossing = thresholdReady && row.topP < 1 ? row.kept.at(-1) : null;
  const guessMark = f.guessable ? guess ?? .5 : f.id === 'cool' && atRest ? guess : null;
  const marker = threshold ?? guessMark;
  const order = ranked.map(({ token }, i) => `${tokenName(token)} ${share(f.bars[token]!)}${f.cutoff === 1 && i >= row.topK ? ', cut by rank' : ''}`).join(', ');
  const kept = thresholdReady ? `Threshold p ${decimal(row.topP)} keeps ${row.kept.map(tokenName).join(', ')}.` : '';
  const finalOrder = reorder === 1 ? 'token ID order' : 'score order';
  const cdf = final === 1 ? `Final shares in ${finalOrder}: ${(reorder === 1 ? row.cdf : row.kept).map(token => `${tokenName(token)} ${share(row.finalP[token]!)}`).join(', ')}.` : '';
  return <svg class="sh-picture" viewBox="0 0 344 334" role="img" aria-labelledby={title} aria-describedby={description}>
    <title id={title}>How the tokens share one whole</title>
    <desc id={description}>{atRest
      ? `Temperature ${f.temperature}. In score order: ${order}. ${kept} ${cdf} ${batch ? describeBatch(batch) : picked !== null ? describePick(row) : ''}`
      : 'The picture is moving.'}</desc>

    <text class="sh-heading" x="14" y="24">{f.refill === 1 ? 'Refilled shares' : 'Token shares'} · score order</text>
    {ranked.map(({ token }, i) => {
      const y = barY(i), cut = f.cutoff === 1 && i >= row.topK;
      return <g key={token} class={`role-${ROLES[token]}`}>
        <rect class="sh-track" x="58" y={y - 9} width="165" height="18" rx="3" />
        <rect class="sh-fill" x="58" y={y - 9} width={165 * f.bars[token]!} height="18" rx="3" />
        {atRest && <>
          <text class="sh-token" x="14" y={y + 4}>{TOKENS[token]}</text>
          <text class={cut ? 'sh-cut-label' : 'sh-value'} x="229" y={y + 4}>{cut ? 'cut' : share(f.bars[token]!)}</text>
        </>}
      </g>;
    })}
    {f.cutoff > 0 && <path class="sh-dash" d={`M14 ${lerp(157, barY(row.topK - 1) + 15, f.cutoff)}H267`} />}
    <g transform="translate(304 74)">
      <text class="sh-dial-label" text-anchor="middle" y="-38">Temperature</text>
      <circle class="sh-dial" r="23" />
      {[-125, -62.5, 0, 62.5, 125].map(a => <path key={a} class="sh-tick" d="M0 -21v4" transform={`rotate(${a})`} />)}
      <path class="sh-needle" d="M0 5V-14" transform={`rotate(${125 * Math.log2(f.temperature) / 2})`} />
      <circle class="sh-dial-center" r="3" />
      {atRest && <text class="sh-dial-value" text-anchor="middle" y="45">τ = {shown(f.temperature).text}</text>}
    </g>

    <text class="sh-heading" x={X} y={stripY - 12}>{threshold !== null ? 'Top-p reads this strip' : 'One whole'}</text>
    {thresholdReady && atRest && <text class="sh-value sh-limit-label" x="330" y={stripY - 12} text-anchor="end">p {decimal(row.topP)}</text>}
    <rect class="sh-strip" x={X} y={stripY} width={WHOLE} height={stripH} rx="2" />
    {ranked.map(({ token, from, to }, i) => {
      const tail = thresholdReady && !row.kept.includes(token);
      const left = lerp(58, position(from), stripArrival);
      const y = lerp(barY(i) - 9, stripY, stripArrival);
      const width = lerp(165 * f.bars[token]!, position(to) - position(from), stripArrival);
      const center = left + width / 2;
      const labelFits = width >= (token === 2 ? 31 : 25) && (marker === null || Math.abs(center - position(marker)) >= 15);
      return <g key={token} class={`role-${ROLES[token]}`}>
        <rect class={tail ? 'sh-fill sh-tail' : 'sh-fill'} x={left} y={y} width={width} height={lerp(18, stripH, stripArrival)} />
        {atRest && !tail && labelFits && <text class="sh-piece-name" x={center} y={y + 17} text-anchor="middle">{TOKENS[token]}</text>}
        {crossing === token && <rect class="sh-crossing" x={left} y={y} width={width} height={stripH} />}
        {tail && width > 0 && <path class="sh-dash" d={`M${left} ${y + stripH}l${width} ${-stripH}`} />}
      </g>;
    })}
    {threshold !== null && <path class="sh-p-line" d={`M${position(threshold)} ${stripY - 7}v${stripH + 14}`} />}
    {guessMark !== null && <g class="sh-guess-mark" transform={`translate(${position(guessMark)} ${stripY + stripH})`}>
      <path d={`M0 ${-stripH}v${stripH + 10}m-5 0 5 -7 5 7z`} />
    </g>}

    {final > 0 && <g opacity={Math.min(1, final * 4)}>
      <text class="sh-heading" x={X} y="294">Final shares{atRest && ` · ${finalOrder}`}</text>
      <rect class="sh-strip" x={X} y="252" width={WHOLE} height={stripH} rx="2" />
      {intervals.map(({ token, from, to, rankFrom }) => {
        const width = position(to) - position(from);
        const leftInOrder = lerp(rankFrom, from, reorder);
        const left = position(lerp(leftInOrder * row.finalMass, leftInOrder, final));
        const stretched = lerp(width * row.finalMass, width, final);
        const y = 252 - (rankFrom > from ? 30 * lift : 0);
        return <g key={token} class={`role-${ROLES[token]}`}>
          <rect class="sh-fill" x={left} y={y} width={stretched} height={stripH} />
          {atRest && !batch && width >= 25 && <text class="sh-piece-name" x={left + width / 2} y={y + 17} text-anchor="middle">{TOKENS[token]}</text>}
          {!batch && picked === token && <rect class="sh-picked" x={position(from)} y="252" width={width} height={stripH} />}
        </g>;
      })}
      {batch && <>
        {batch.draws.map((draw, i) => <circle key={draw.seed} class="sh-batch-mark" data-batch-mark={draw.pickedID}
          cx={position(draw.draw)} cy={256 + (i % 5) * 4.5} r="2.7" style={{ animationDelay: `${i * 34}ms` }} />)}
        {TOKENS.map((token, i) => <g key={token} class={`role-${ROLES[i]}`} data-batch-count={batch.counts[i]}>
          <text class="sh-token" x={X + i * 81} y="311">{token} {share(row.finalP[i]!)}</text>
          <text class="sh-value" x={X + i * 81} y="325">{batch.counts[i]}/{BATCH_SIZE} draws</text>
        </g>)}
      </>}
      {!batch && landing > 0 && <g class="sh-draw" transform={`translate(${position(row.draw)} ${lerp(227, 252, landing)})`}>
        <path d="M0 0l-7 -10h14z" />
      </g>}
    </g>}
  </svg>;
}

export default function SamplingHero() {
  const hero = useHero(TL, 'guess');
  const [guess, setGuess] = useState<number | null>(null);
  const [explore, setExplore] = useState(EXPLORE_START);
  const [batch, setBatch] = useState<Batch | null>(null);
  const f = useMemo(() => samplingFrame(hero.t, explore), [hero.t, explore]);
  const { row, atRest, picked } = f;
  const update = (patch: Partial<Explore>) => {
    setExplore(current => ({ ...current, ...patch }));
    setBatch(null);
  };
  const runBatch = () => {
    const next = drawBatch(row);
    setExplore(current => ({ ...current, seed: next.last.seed }));
    setBatch(next);
    hero.say(describeBatch(next));
  };
  const announce = (patch: Partial<Explore>) => hero.say(describePick(samplingRow({ ...explore, ...patch })));
  const gap = guess === null ? null : shown(100 * Math.abs(guess - COOL.base[FAVOURITE]!), 1);

  return <HeroShell hero={hero} name="sampling" title="Watch first: how a model picks the next token"
    caption={f.caption} stops={STOPS} atRest={atRest} guessed={guess !== null}
    provenance={<>Uses <code>deriveIV46</code>, the calculation in the lab below, with hand-set scores ({[INITIAL.z0, INITIAL.z1, INITIAL.z2, INITIAL.z3].join(', ')}) for a, b, stop and ab. The chapter calls the stop token EOS.</>}>
    <div class="sh-stage">
      <Picture f={f} guess={guess} batch={f.explorable ? batch : null} />
      <div class="sh-reading" data-sampling-reading>
        {f.guessable && <label class="sh-control sh-prediction">
          <span>Your guess <strong>{share(guess ?? .5)}</strong></span>
          <input type="range" min="0" max="100" step="1" value={100 * (guess ?? .5)}
            aria-label="Your guess for the favourite’s share" aria-valuetext={share(guess ?? .5)}
            onInput={event => setGuess(event.currentTarget.valueAsNumber / 100)}
            onChange={event => hero.say(`Guess set at ${share(event.currentTarget.valueAsNumber / 100)}.`)} />
        </label>}
        {f.id === 'shares' && <p>{atRest && <><strong class="role-c">{tokenName(FAVOURITE)} {share(row.base[FAVOURITE]!)}</strong><br /></>}The longest bar is the most likely token.</p>}
        {(f.id === 'cool' || f.id === 'warm') && <>
          {atRest && <p>Favourite’s share <strong class="role-c">{share(f.bars[FAVOURITE]!)}</strong></p>}
          <p class="sh-equation">scaled score = score ÷ temperature</p>
          {atRest && f.id === 'cool' && gap && <p class="sh-guess-text">Your guess was {gap.sign === '≈' ? 'about ' : ''}{gap.text} percentage points away.</p>}
        </>}
        {f.id === 'top-k' && <>
          {atRest && <p><strong>Keep the first {row.topK}</strong><br />{tokenName(row.rank[2]!)} (ID {row.ids[2]}) comes before {tokenName(row.rank[3]!)} (ID {row.ids[3]}).</p>}
          <p class="sh-equation">{atRest && f.refill === 0 ? `Kept share ${share(row.topKMass)}` : 'new share = old share ÷ kept share'}</p>
        </>}
        {f.id === 'nucleus' && <>
          {atRest && <p><strong>Keep {row.kept.map(tokenName).join(' and ')}</strong><br />The line falls inside {tokenName(row.kept.at(-1)!)}. Its whole piece stays.</p>}
          {(!atRest || f.final === 1) && <p class="sh-equation">final share = refilled share ÷ kept share</p>}
        </>}
        {f.id === 'draw' && !atRest && <p class="sh-equation">The same seed gives the same draw.</p>}
        {atRest && picked !== null && (!f.explorable || !batch) && <p class="sh-result" data-picked={row.pickedID}>
          <span>Draw u {decimal(row.draw)}</span> <strong>Next token {tokenName(picked)}</strong>
        </p>}
        {f.explorable && <>
          {batch && <p class="sh-result">Samples can differ from shares.</p>}
          <div class="sh-explore-controls">
            <label class="sh-control">
              <span>Temperature <strong>{row.temperature}</strong></span>
              <input type="range" min=".25" max="4" step=".05" value={row.temperature} aria-label="Temperature"
                onInput={event => update({ temperature: event.currentTarget.valueAsNumber })}
                onChange={event => announce({ temperature: event.currentTarget.valueAsNumber })} />
            </label>
            <label class="sh-control">
              <span>Top-p line <strong>{row.topP}</strong></span>
              <input type="range" min=".01" max="1" step=".01" value={row.topP} aria-label="Top-p line"
                onInput={event => update({ topP: event.currentTarget.valueAsNumber })}
                onChange={event => announce({ topP: event.currentTarget.valueAsNumber })} />
            </label>
          </div>
          <div class="sh-actions">
            <button type="button" onClick={() => { update({ seed: row.nextSeed }); announce({ seed: row.nextSeed }); }}>Next draw</button>
            <button type="button" onClick={runBatch}>Draw {BATCH_SIZE} times</button>
          </div>
        </>}
      </div>
    </div>
  </HeroShell>;
}
