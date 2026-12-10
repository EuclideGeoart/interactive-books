import { useId, useState } from 'preact/hooks';
import { HeroShell, useHero } from '../../../ui/hero/HeroShell';
import { shown } from '../../../ui/hero/format';
import { lerp, window01 } from '../../../ui/hero/timeline';
import { STOPS, STRENGTH, TL, WEAK, residualFrame, residualRow } from './residual-hero';
import './residual-hero.css';

const GUESSES = ['Almost none', 'About one unit', 'About two units'] as const;
type Guess = typeof GUESSES[number];
type Frame = ReturnType<typeof residualFrame>;
type Row = ReturnType<typeof residualRow>;
const n = (value: number) => shown(value, 4).text;
const exact = (value: number) => `${shown(value, 4).sign} ${n(value)}`;
const signed = (value: number) => value > 0 ? `+${n(value)}` : n(value);
const title = (row: Row) => row.shortcut ? 'With shortcut' : 'Without shortcut';
const PIPES = {
  input: 'M105 53 V74', skip: 'M105 74 V193', output: 'M105 193 V214',
  before: 'M105 74 C149 74 168 90 168 111', after: 'M168 154 C168 177 149 193 105 193',
};

function Flow({ path, value, progress, backward, role }: { path: string; value: number; progress: number; backward: boolean; role: string }) {
  const width = Math.abs(value) * 14;
  const offset = backward ? lerp(-100, 30, progress) : lerp(30, -100, progress);
  return <g class={`role-${role}`}>
    <path d={path} class="rsh-pipe" />
    {width > 0 && (progress === 1 ? <path d={path} class="rsh-flow" stroke-width={width} stroke-dasharray={value < 0 ? '6 4' : undefined} />
      : progress > 0 && <>
        <path d={path} class="rsh-flow rsh-halo" pathLength="100" stroke-width={width + 4} stroke-dasharray="30 100" stroke-dashoffset={offset} />
        <path d={path} class="rsh-flow" pathLength="100" stroke-width={width} stroke-dasharray={value < 0 ? '8 3 8 3 8 100' : '30 100'} stroke-dashoffset={offset} />
      </>)}
  </g>;
}

function Diagram({ f, row }: { f: Frame; row: Row }) {
  const uid = useId();
  const skipped = f.backward ? row.skipReturn : row.skip;
  const transformed = f.backward ? row.branchReturn : row.branch;
  const combined = f.backward ? row.total : row.y;
  const first = f.backward ? row.upstream : row.x;
  const joining = f.backward
    ? f.branch > .82 ? lerp(skipped, combined, window01(f.branch, .82, 1)) : lerp(0, skipped, window01(f.shortcut, .82, 1))
    : 0;
  const gauge = joining * 20;
  const description = f.atRest
    ? f.backward
      ? `At the output, ${n(row.upstream)} goes back through the join. Shortcut multiplier ${n(row.factor)} sends ${n(row.skipReturn)}. Branch multiplier ${n(row.weight)} sends ${n(row.branchReturn)}. Total at the input ${n(row.total)}.`
      : `Input ${n(row.x)}. Branch output ${n(row.branch)}. Shortcut value ${n(row.skip)}. They add to output ${n(row.y)}.`
    : f.backward ? 'A backward signal is traveling toward the input.' : 'The input is traveling toward the output.';

  return <div class="rsh-panel" data-shortcut={row.shortcut ? 'on' : 'off'} data-total={f.atRest && f.backward ? n(row.total) : undefined}>
    <p class="rsh-panel-title">{title(row)}</p>
    <p id={uid} class="sr-only" aria-live={f.explorable ? 'off' : 'polite'}>{description}</p>
    <svg class="rsh-diagram" viewBox="0 0 220 266" role="img" aria-label={`${title(row)} path diagram`} aria-describedby={uid}>
      <Flow path={PIPES.input} value={f.backward ? combined : first} progress={f.backward ? f.last : f.first} backward={f.backward} role={f.backward ? 'result' : 'a'} />
      <Flow path={PIPES.output} value={f.backward ? first : combined} progress={f.backward ? f.first : f.last} backward={f.backward} role="result" />
      {row.shortcut ? <Flow path={PIPES.skip} value={skipped} progress={f.shortcut} backward={f.backward} role="a" />
        : <path d="M105 74 V106 M105 162 V193" class="rsh-pipe" />}
      <Flow path={PIPES.before} value={f.backward ? transformed : row.x} progress={f.backward ? f.branch : f.fork} backward={f.backward} role="b" />
      <Flow path={PIPES.after} value={f.backward ? row.upstream : transformed} progress={f.backward ? f.fork : f.branch} backward={f.backward} role="b" />
      {[74, 193].map((y, i) => <g key={y}>
        <circle cx="105" cy={y} r={i === Number(!f.backward) ? 12 : 5} class={i === Number(!f.backward) ? 'rsh-join' : 'rsh-fork'} />
        {i === Number(!f.backward) && <text x="105" y={y + 5.5} class="rsh-plus">+</text>}
      </g>)}
      <rect x="129" y="111" width="79" height="43" rx="8" class="rsh-branch-box" />
      <text x="168" y={f.atRest ? 129 : 138} class="rsh-branch-label">Branch</text>
      {f.atRest && <text x="168" y="146" class="rsh-branch-label">{f.backward ? `×${n(row.weight)}` : n(row.branch)}</text>}
      <text x="88" y={f.atRest ? 130 : 137} text-anchor="end" class="rsh-skip-label">{row.shortcut ? 'Shortcut' : 'Off'}</text>
      {f.atRest && <text x="88" y="148" text-anchor="end" class="rsh-skip-label">{f.backward ? `×${n(row.factor)}` : n(row.skip)}</text>}
      <rect x="43" y="5" width="124" height="48" rx="9" class="rsh-input-box" />
      <text x="105" y={f.atRest || f.backward ? 24 : 34} class="rsh-node-label">Input</text>
      {f.atRest ? <text x="105" y="44" class="rsh-node-value">{f.backward ? signed(row.total) : n(row.x)}</text>
        : f.backward && <>
          <path d="M63 40 H147 M105 34 V46" class="rsh-gauge" />
          <rect x={105 + Math.min(gauge, 0)} y="36" width={Math.abs(gauge)} height="8" class="rsh-gauge-fill" />
        </>}
      <rect x="43" y="214" width="124" height="48" rx="9" class="rsh-output-box" />
      <text x="105" y={f.atRest ? 233 : 243} class="rsh-node-label">Output</text>
      {f.atRest && <text x="105" y="253" class="rsh-node-value">{f.backward ? signed(row.upstream) : n(row.y)}</text>}
    </svg>
    <p class="rsh-sum">
      {f.atRest && <><b class="role-a">{n(skipped)}</b> {transformed < 0 ? '−' : '+'} <b class="role-b">{n(Math.abs(transformed))}</b> <b class="role-result">{exact(combined)}</b></>}
    </p>
  </div>;
}

export default function ResidualHero() {
  const hero = useHero(TL, 'guess'), [weight, setWeight] = useState(WEAK), [guess, setGuess] = useState<Guess | null>(null);
  const f = residualFrame(hero.t, weight);
  const note = f.id === 'read' && guess ? `You picked ${guess.toLowerCase()}. With the shortcut, just over one unit reaches the input.`
    : f.id === 'cancel' && f.atRest ? 'The shortcut still sends a full copy. The branch sends an equal copy with the opposite sign.'
    : f.backward ? 'Both pictures start with the same signal at the output.' : 'Only the shortcut switch differs between the two pictures.';
  return <HeroShell hero={hero} name="residual" title="Watch first: a shortcut for the backward signal" caption={f.caption} stops={STOPS} atRest={f.atRest} guessed={guess !== null}
    provenance={<>Uses <code>deriveIV30</code> for one token’s first feature. Both pictures use the same diagonal weights and zero bias. Only the shortcut switch differs.</>}>
    <div class="rsh-stage">
      <div class="rsh-key"><strong>{f.backward ? '↑ Backward signal' : '↓ Forward values'}</strong><span>Wider means stronger · dashed means negative</span></div>
      <div class="rsh-pair">
        {f.picture.map(row => <Diagram key={Number(row.shortcut)} f={f} row={row} />)}
      </div>
      <div class="rsh-readout">
        {f.guessable && <div class="rsh-prediction role-guess" role="group" aria-label="Predict the return with the shortcut">
          {GUESSES.map(choice => <button key={choice} type="button" aria-pressed={guess === choice} onClick={() => {
            setGuess(choice);
            hero.say(`You picked ${choice.toLowerCase()}.`);
          }}>{choice}</button>)}
        </div>}
        {f.explorable && <label class="rsh-range role-b"><span>Branch weight <strong>{exact(weight)}</strong></span>
          <input type="range" {...STRENGTH} value={weight} onInput={event => {
            const next = event.currentTarget.valueAsNumber;
            const without = residualRow(next, false), withShortcut = residualRow(next, true);
            setWeight(next);
            hero.say(`Branch weight ${n(next)}. Without shortcut ${n(without.total)}. With shortcut ${n(withShortcut.total)}.`);
          }} />
        </label>}
        {!f.guessable && !f.explorable && <p>{note}</p>}
      </div>
    </div>
  </HeroShell>;
}
