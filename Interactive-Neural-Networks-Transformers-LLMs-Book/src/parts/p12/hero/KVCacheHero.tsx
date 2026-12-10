import { useId, useState } from 'preact/hooks';
import { HeroShell, useHero } from '../../../ui/hero/HeroShell';
import { shown } from '../../../ui/hero/format';
import { lerp } from '../../../ui/hero/timeline';
import { cacheFrame, CORRECT, EXPLORE_START, MAX_TOKENS, ORIGINAL_RUNS, STOPS, TL, type Run } from './kv-cache-hero';
import './kv-cache-hero.css';

const ROLES = ['a', 'b', 'c'] as const;
const OUTPUTS = ['a', 'b', 'stop'] as const;
const PROBABILITY_ROLES = ['a', 'b', 'ink'] as const;
const delta = (gap: number) => gap > 0 && gap < .001 ? gap.toExponential(2) : shown(gap).text;
const gapText = (gap: number) => `Largest probability gap ${gap === 0 ? '=' : '≈'} ${delta(gap)}`;
const workText = (r: Run) => `Start over makes ${r.fullTotal} ${r.fullTotal === 1 ? 'pair' : 'pairs'}. Cache makes ${r.cachedRows} and stores ${r.entries}.`;
const chances = (values: number[]) => values.map((p, i) => {
  const rounded = shown(100 * p, 1);
  return `${OUTPUTS[i]} ${rounded.sign === '≈' ? 'about ' : ''}${rounded.text} percent`;
}).join(', ');
type Frame = ReturnType<typeof cacheFrame>;

function DrawLane({ f, cached }: { f: Frame; cached: boolean }) {
  const { atRest, run, arrival, make, edit, previous, compare } = f;
  const x = cached ? 204 : 14;
  const pairs = cached ? run.cached : run.full;
  const chance = cached ? run.cachedP : run.fullP;
  const total = cached ? run.cachedRows : run.fullTotal;
  const previousTotal = (cached ? previous?.cachedRows : previous?.fullTotal) ?? 0;
  const rebuilding = edit > 0 && edit < 1;
  const oldPrefix = cached && edit < .5 && rebuilding;
  return <g transform={`translate(${x} 0)`}>
    <text class="kv-heading" y="88">{cached ? 'Keep a cache' : 'Start over'}</text>
    {ROLES.map((role, i) => <rect key={role} class="kv-slot" x={i * 54} y="101" width="48" height="96" rx="4" />)}
    {pairs.map((pair, i) => {
      const current = i === pairs.length - 1;
      const making = make < 1 && (current || !cached);
      const pulse = making ? Math.sin(Math.PI * make) : 0;
      const opacity = current ? Math.max(.15, arrival) : 1;
      return <g key={i} class={`role-${ROLES[i]}`} data-cache-card={i}
        transform={`translate(${i * 54} ${current ? lerp(-7, 0, arrival) : 0})`} opacity={opacity}>
        <rect class="kv-card" y="101" width="48" height="96" rx="4" />
        {atRest && <text class="kv-token" x="24" y="121" text-anchor="middle">{pair.token}</text>}
        {[pair.key, pair.value].map((vector, j) => {
          const y = 128 + j * 32;
          return <g key={j} opacity={making ? .18 + .82 * make : 1}>
            <rect class="kv-tile" x="4" y={y} width="40" height="25" rx="3" />
            <text class="kv-tile-label" x="9" y={y + 16}>{j ? 'V' : 'K'}</text>
            <path class="kv-axis" d={`M30 ${y + 5}v15`} />
            <path class="kv-vector" d={`M30 ${y + 9}h${20 * vector[0]!} M30 ${y + 16}h${20 * vector[1]!}`} />
          </g>;
        })}
        {pulse > 0 && <rect class="kv-pulse" y="101" width="48" height="96" rx="4" opacity={pulse} />}
        {oldPrefix && i === 0 && <path class="kv-strike" d="M5 190L43 107 M5 107l38 83" />}
        {rebuilding && !oldPrefix && i === 0 && <rect class="kv-pulse" y="101" width="48" height="96" rx="4" opacity={1 - edit} />}
      </g>;
    })}
    {cached && <g class={f.memory ? 'kv-shelf kv-shelf-focus' : 'kv-shelf'}>
      <path d={`M0 204h${lerp(previous ? previous.cached.length * 54 - 6 : 0, run.entries * 54 - 6, arrival)}`} />
    </g>}
    <g>
      {Array.from({ length: total }, (_, i) => <rect key={i} class="kv-work" x={i * 12} y="217" width="8" height="8" rx="1"
        opacity={atRest || i < previousTotal ? 1 : make} />)}
      {atRest && <text class="kv-total" y="242">{total} {total === 1 ? 'pair' : 'pairs'} made</text>}
    </g>
    {compare && <g>
      <text class="kv-chance-label" y="269">Next-token chances</text>
      {chance.map((value, i) => {
        const left = chance.slice(0, i).reduce((sum, p) => sum + p, 0);
        return <rect key={i} class={`kv-probability role-${PROBABILITY_ROLES[i]}`} x={156 * left} y="279" width={156 * value} height="13" />;
      })}
      {atRest && OUTPUTS.map((token, i) => <g key={token} class={`role-${PROBABILITY_ROLES[i]}`} transform={`translate(${i * 52} 307)`}>
        <rect class="kv-probability" width="7" height="7" y="-6" />
        <text class="kv-chance-label" x="11">{token}</text>
      </g>)}
    </g>}
  </g>;
}

function Picture({ f }: { f: Frame }) {
  const title = useId(), description = useId();
  return <svg class="kv-picture" viewBox="0 0 374 324" role="img" aria-labelledby={title} aria-describedby={description}>
    <title id={title}>Two ways to make the same key and value pairs</title>
    <desc id={description}>{f.atRest
      ? `Both paths have processed ${f.run.text.split('').join(', ')}. ${workText(f.run)} ${f.compare ? `Start over chances ${chances(f.run.fullP)}. Cached chances ${chances(f.run.cachedP)}. ${gapText(f.run.probabilityGap)}.` : ''}`
      : 'The picture is moving.'}</desc>
    {ROLES.map((role, i) => {
      const current = i === f.run.text.length - 1;
      return <g key={role} class={`role-${role}`} transform={`translate(${122 + i * 46} ${current ? lerp(4, 17, f.arrival) : 17})`}>
        <rect class={i < f.run.text.length ? 'kv-card' : 'kv-slot'} width="36" height="30" rx="4" />
        {f.atRest && <text class="kv-token" x="18" y="20" text-anchor="middle">{f.run.text[i]}</text>}
      </g>;
    })}
    <path class="kv-feed" d="M187 53v7H92v9m-4-4 4 4 4-4 M187 60h95v9m-4-4 4 4 4-4" />
    <path class="kv-divider" d="M187 79v214" />
    <DrawLane f={f} cached={false} />
    <DrawLane f={f} cached />
  </svg>;
}

export default function KVCacheHero() {
  const hero = useHero(TL, 'guess');
  const [guess, setGuess] = useState<number | null>(null);
  const [explore, setExplore] = useState(EXPLORE_START);
  const f = cacheFrame(hero.t, explore);
  const { run, atRest } = f;
  const answer = ORIGINAL_RUNS.at(-1)!;
  const guessOptions = [
    `Start over ${answer.fullRows} · cache ${answer.cachedRows}`,
    `Start over ${answer.fullTotal} · cache ${answer.cachedRows}`,
    `Start over ${answer.fullTotal} · cache ${answer.cachedRows - ORIGINAL_RUNS[1]!.cachedRows}`,
  ];
  const change = (patch: Partial<typeof explore>) => {
    const next = { ...explore, ...patch };
    setExplore(next);
    hero.say(workText(cacheFrame(TL.total, next).run));
  };

  return <HeroShell hero={hero} name="kv-cache" title="Watch first: keep the old keys and values"
    caption={f.caption} stops={STOPS} atRest={atRest} guessed={guess !== null}
    provenance={<>Uses <code>deriveIV48</code> on each successive prefix. The counts add the pairs each actual call makes for this one-layer example. K means key and V means value.</>}>
    <div class="kv-stage">
      <Picture f={f} />
      <div class="kv-reading" data-kv-reading>
        {f.guessable && <fieldset class="kv-prediction">
          <legend>Pairs made by the end</legend>
          {guessOptions.map((option, i) => <label key={option}>
            <input type="radio" name="kv-guess" checked={guess === i} onChange={() => { setGuess(i); hero.say(`Prediction. ${option}.`); }} />
            {option}
          </label>)}
        </fieldset>}
        {f.id === 'setup' && <p>Both paths make the first key and value.</p>}
        {f.reveal && (!atRest || f.id === 'edit' && f.edit === 0) && <p>{f.id === 'edit' ? 'The shelf belongs to a particular text.' : 'Watch the new work light up.'}</p>}
        {atRest && (f.id === 'second' || f.id === 'third') && <>
          <p>Start over <strong>{ORIGINAL_RUNS.slice(0, run.entries).map(r => r.fullRows).join(' + ')} = {run.fullTotal}</strong><br />
            Keep a cache <strong>{ORIGINAL_RUNS.slice(0, run.entries).map((r, i) => r.cachedRows - (ORIGINAL_RUNS[i - 1]?.cachedRows ?? 0)).join(' + ')} = {run.cachedRows}</strong></p>
          {f.id === 'third' && guess !== null && <p class="kv-guess-feedback">{guess === CORRECT ? 'Your prediction matched.' : guess === 0 ? 'Starting over counts the earlier pairs again.' : 'The cache count includes every append.'}</p>}
        </>}
        {atRest && f.id === 'compare' && <p class="kv-result" data-probability-gap={run.probabilityGap}>
          <strong>{run.probabilityGap === 0 ? 'The chances agree' : 'The chances are close'}</strong><br />{gapText(run.probabilityGap)}
        </p>}
        {atRest && f.memory && <p><strong>{run.entries} pairs on the shelf</strong><br />{run.retainedExact ? 'The earlier pairs stayed exactly the same after each new token.' : 'The shelf holds one key and one value for each token.'}</p>}
        {atRest && f.id === 'edit' && f.edit === 1 && <p><strong>{ORIGINAL_RUNS[0]!.text} → {run.text[0]}</strong><br />The first key and value change with the first token.</p>}
        {f.explorable && <>
          <p data-kv-work={`${run.fullTotal}:${run.cachedRows}:${run.entries}`}>{workText(run)}</p>
          <label class="kv-control">Tokens processed <strong>{explore.length}</strong>
            <input type="range" min="1" max={MAX_TOKENS} step="1" value={explore.length} aria-label="Tokens processed"
              onInput={event => change({ length: event.currentTarget.valueAsNumber })} />
          </label>
          <label class="kv-control">First token
            <select value={explore.edited ? 'b' : 'a'} onChange={event => change({ edited: event.currentTarget.value === 'b' })}>
              <option value="a">a</option><option value="b">b</option>
            </select>
          </label>
        </>}
      </div>
    </div>
  </HeroShell>;
}
