import { useId, useState } from 'preact/hooks';
import { HeroShell, useHero } from '../../../ui/hero/HeroShell';
import { shown } from '../../../ui/hero/format';
import { ACTIVATIONS, CURVES, EXPLORE_START, INPUT, STOPS, TL, activationFrame, activationRow, type Activation, type Explore } from './activation-hero';
import './activation-hero.css';

const X = (z: number) => 205 + 47 * z;
const Y = (a: number) => 169 - 40 * a;
const n = (value: number, digits = 3) => shown(value, digits).text;
const exact = (value: number) => `${shown(value).sign} ${n(value)}`;
const percent = (slope: number) => `${n(100 * slope, 2)}%`;
const percentLabel = (slope: number) => `${shown(100 * slope, 2).sign === '≈' ? '≈ ' : ''}${percent(slope)}`;
const spoken = (value: number) => `${shown(value).sign === '≈' ? 'about ' : ''}${n(value)}`;
const kinkSides = `Left slope ${n(activationRow('relu', -INPUT.step).slope)}. Right slope ${n(activationRow('relu', INPUT.step).slope)}.`;
const description = (row: ReturnType<typeof activationRow>) =>
  `${ACTIVATIONS[row.activation]} at input ${n(row.z)}. Output ${spoken(row.output)}. ${row.kink ? `${kinkSides} No unique tangent. Backward rule selects ${n(row.slope)}.` : `Slope ${spoken(row.slope)}.`} ${percentLabel(row.slope)} of a unit backward signal gets through.`;
const GUESSES = ['All of it', 'About half', 'Almost none'] as const;
type Guess = typeof GUESSES[number];
const PATHS = Object.fromEntries(CURVES.map(({ activation, points }) => [activation,
  points.map(({ z, output }, i) => `${i === 0 ? 'M' : 'L'}${X(z)} ${Y(output)}`).join(' '),
])) as Record<Activation, string>;

function Plot({ frame: { picture: r, row, explorable } }: { frame: ReturnType<typeof activationFrame> }) {
  const uid = useId(), x = X(r.z), y = Y(r.output);
  const angle = -Math.atan(r.slope * 40 / 47) * 180 / Math.PI;
  return <>
    <p id={uid} class="sr-only" aria-live={explorable ? 'off' : 'polite'}>{row ? description(row) : 'The point, tangent and backward signal are moving.'}</p>
    <svg class="ach-plot" viewBox="0 0 410 294" role="img" aria-label={`${ACTIVATIONS[r.activation]} curve and backward signal`} aria-describedby={uid}>
      {[-1, 1, 2, 3].map(a => <line key={a} class="ach-grid" x1={X(-3.5)} x2={X(3.5)} y1={Y(a)} y2={Y(a)} />)}
      <path class="ach-axis" d={`M${X(-3.5)} ${Y(0)} H${X(3.5)} M${X(0)} 202 V${Y(3.5)}`} />
      <text class="ach-axis-label" x="22" y="23">Output</text>
      <text class="ach-axis-label" x="388" y="196" text-anchor="end">Input</text>
      {row && <>
        {[-3, 0, 3].map(tick => <text key={tick} class="ach-tick" x={X(tick)} y="223" text-anchor="middle">{n(tick)}</text>)}
        {[-1, 1, 2, 3].map(tick => <text key={tick} class="ach-tick" x="29" y={Y(tick) + 5} text-anchor="end">{n(tick)}</text>)}
      </>}
      <path class="ach-curve" d={PATHS[r.activation]} />
      <path class="ach-guide" d={`M${x} 202 V${y} H${X(-3.5)}`} />
      {r.kink ? <path class="ach-tangent ach-kink" d={`M${X(-.76)} ${Y(0)} H${x} L${X(.76)} ${Y(.76)}`} />
        : <path class="ach-tangent" d="M-34 0 H34" transform={`translate(${x} ${y}) rotate(${angle})`} />}
      <circle class="ach-point" cx={x} cy={y} r="5.2" />
      <path class="ach-separator" d="M22 232 H388" />
      <text class="ach-signal-label" x="22" y="248">Signal out ←</text>
      <text class="ach-signal-label" x="205" y="248" text-anchor="middle">{r.kink ? '× rule' : '× slope'}</text>
      <text class="ach-signal-label" x="388" y="248" text-anchor="end">← Unit signal in</text>
      <path class="ach-pipe" d="M34 271 H376" />
      <path class="ach-flow" d="M376 271 H210" stroke-width="18" />
      <path class="ach-flow" d="M200 271 H34" stroke-width={18 * r.slope} />
      <path class="ach-arrow" d="M369 271 l12 -7 v14 Z" />
      <circle class="ach-valve" cx="205" cy="271" r="15" />
      <text class="ach-valve-mark" x="205" y="276" text-anchor="middle">×</text>
    </svg>
  </>;
}

export default function ActivationHero() {
  const hero = useHero(TL, 'guess'), [guess, setGuess] = useState<Guess | null>(null), [explore, setExplore] = useState<Explore>(EXPLORE_START);
  const selectId = useId();
  const f = activationFrame(hero.t, explore), { row, picture } = f;
  const comparison = guess === 'Almost none' ? 'You picked almost none. The thin pipe shows how little gets through.'
    : guess ? `You picked ${guess.toLowerCase()}. The thin pipe shows that almost none gets through.` : '';
  const changeExplore = (next: Explore) => { setExplore(next); hero.say(description(activationRow(next.activation, next.z))); };

  return <HeroShell hero={hero} name="activation" title="Watch first: when an activation quiets the backward signal" caption={f.caption} stops={STOPS} atRest={f.atRest} guessed={guess !== null}
    provenance={<>The plot and slopes use <code>deriveIV03</code>. The backward pipe starts with one unit to show what a single activation passes through.</>}>
    <div class="ach-stage">
      <div class="ach-heading"><strong>{ACTIVATIONS[picture.activation]}</strong><span>{row && <>Input {exact(row.z)} <span class="ach-output">· Output {exact(row.output)}</span></>}</span></div>
      <Plot frame={f} />
      <div class="ach-readout" data-board data-signal={row ? n(row.slope, 8) : undefined}>
        {f.guessable ? <div class="ach-prediction role-guess" role="group" aria-label="Predict how much signal gets through">
          {GUESSES.map(choice => <button key={choice} type="button" aria-pressed={guess === choice} onClick={() => {
            setGuess(choice);
            hero.say(`You picked ${choice.toLowerCase()}.`);
          }}>{choice}</button>)}
        </div> : <>
          {row ? <>
            <p class="ach-percent">{percentLabel(row.slope)} <span>gets through</span></p>
            <p class="ach-equation">{row.kink ? 'No unique tangent. Backward slope' : 'Local slope'} <b>{exact(row.slope)}</b></p>
            {row.kink && !f.explorable && <p class="ach-note">{kinkSides}</p>}
            {f.id === 'read' && comparison && <p class="ach-note">{comparison}</p>}
          </> : <p class="ach-equation">The orange pipe follows the tilt of the little line.</p>}
        </>}
        {f.explorable && <div class="ach-explore">
          <div class="ach-choice"><label for={selectId}>Activation</label><select id={selectId} value={explore.activation} onChange={event => changeExplore({ ...explore, activation: event.currentTarget.value as Activation })}>
            {Object.entries(ACTIVATIONS).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
          </select></div>
          <label class="ach-range role-a"><span>Input z <strong>{n(explore.z)}</strong></span>
            <input type="range" {...INPUT} value={explore.z} onInput={event => changeExplore({ ...explore, z: event.currentTarget.valueAsNumber })} />
          </label>
        </div>}
      </div>
    </div>
  </HeroShell>;
}
