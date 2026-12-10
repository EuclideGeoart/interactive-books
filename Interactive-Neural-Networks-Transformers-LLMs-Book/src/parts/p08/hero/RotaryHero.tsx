import { useState } from 'preact/hooks';
import { shown } from '../../../ui/hero/format';
import { HeroShell, useHero } from '../../../ui/hero/HeroShell';
import { BASE, BEFORE, EXPLORE_START, MAX_POSITION, PAIRS, PAIR_NAMES, STOPS, TL, rotaryFrame, rotaryRow, type Positions } from './rotary-hero';
import './rotary-hero.css';

const GUESSES = ['Fall', 'Stay the same', 'Rise'] as const;
const LANES = [{ position: 'm', name: 'Query', role: 'a' }, { position: 'n', name: 'Key', role: 'b' }] as const;
const TICKS = Array.from({ length: 12 }, (_, i) => i * 30);
const SLOTS = Array.from({ length: MAX_POSITION + 1 }, (_, i) => i);
const printed = (value: number) => { const { sign, text } = shown(value); return `${sign} ${text}`; };

const LABEL_OFFSETS = [24, 33, 42].flatMap(radius => Array.from({ length: 8 }, (_, i) => {
  const angle = i * Math.PI / 4;
  return { x: radius * Math.cos(angle), y: radius * Math.sin(angle) };
}));

function handLabels(tips: readonly { x: number; y: number }[]) {
  const options = tips.map((tip, index) => {
    const halfWidth = index === 0 ? 20 : 14, halfHeight = 8;
    return LABEL_OFFSETS.map(offset => ({ x: tip.x + offset.x, y: tip.y + offset.y, halfWidth }))
      .filter(({ x, y }) => {
        if (Math.abs(x) + halfWidth > 82 || Math.abs(y) + halfHeight > 82) return false;
        return tips.every(end => {
          const p = Math.max(0, Math.min(1, (x * end.x + y * end.y) / (end.x ** 2 + end.y ** 2)));
          return Math.hypot(x - p * end.x, y - p * end.y) > Math.hypot(halfWidth, halfHeight) + 2;
        });
      });
  });
  for (const q of options[0]!) {
    const k = options[1]!.find(k => Math.abs(q.x - k.x) > q.halfWidth + k.halfWidth + 2 || Math.abs(q.y - k.y) > 18);
    if (k) return [q, k];
  }
  return [];
}

function Clock({ pair, frame }: { pair: typeof PAIRS[number]; frame: ReturnType<typeof rotaryFrame> }) {
  const { query, key } = frame.clocks[pair]!;
  const readout = frame.still?.pairs[pair];
  const a = query.direction, b = key.direction;
  const gap = Math.atan2(Math.sin(b - a), Math.cos(b - a));
  const degrees = 180 / Math.PI;
  const radius = pair === 0 ? 34 : 24;
  const wedge = `M0 0 L${radius} 0 A${radius} ${radius} 0 0 ${gap < 0 ? 1 : 0} ${radius * Math.cos(gap)} ${-radius * Math.sin(gap)} Z`;
  const hands = [query, key];
  const lengths = hands.map(hand => hand.length * (pair === 0 ? 22 : 34));
  const labels = pair === 0 && readout ? handLabels(hands.map((hand, i) => ({
    x: lengths[i]! * Math.cos(hand.direction),
    y: -lengths[i]! * Math.sin(hand.direction),
  }))) : [];
  const name = PAIR_NAMES[pair];
  const description = readout
    ? `${name}. The query and key hands are about ${shown(Math.abs(gap) * degrees, 1).text} degrees apart.`
    : `${name}. Hands turning.`;
  return <figure class="rh-clock">
    <figcaption><strong>{name}</strong><span>{readout && `${shown(readout.rate).text} rad per position`}</span></figcaption>
    <svg viewBox="-83 -83 166 166" role="img" aria-label={description}>
      <circle class="rh-face" r="77" />
      {TICKS.map(angle => <line key={angle} class={angle % 90 === 0 ? 'rh-cardinal' : 'rh-tick'} x1={angle % 90 === 0 ? 65 : 71} x2="77" transform={`rotate(${angle})`} />)}
      <path class="rh-wedge" d={wedge} transform={`rotate(${-a * degrees})`} />
      {hands.map((hand, i) => {
        const length = lengths[i]!;
        return <g key={i} class={`rh-hand role-${LANES[i]!.role}`} transform={`rotate(${-hand.direction * degrees})`}>
          <line x2={length - 8} stroke-dasharray={i === 1 ? '4 4' : undefined} />
          <path d={`M${length} 0 l-11 -5 v10 Z`} />
        </g>;
      })}
      <circle class="rh-pin" r="3" />
      {labels.map(({ x, y }, i) => <text key={i} class={`rh-hand-label role-${LANES[i]!.role}`} x={x} y={y}
        text-anchor="middle" dominant-baseline="central" aria-hidden="true">{LANES[i]!.name.toLowerCase()}</text>)}
    </svg>
    <p class="rh-pair-readout">{readout && (frame.revealed ? <>Pair dot {printed(readout.dot)}</> : <>Features {2 * pair}–{2 * pair + 1}</>)}</p>
  </figure>;
}

export default function RotaryHero() {
  const hero = useHero(TL, 'guess');
  const [guess, setGuess] = useState<number | null>(null);
  const [positions, setPositions] = useState<Positions>(EXPLORE_START);
  const f = rotaryFrame(hero.t, positions);
  const row = f.still;
  const score = row && f.revealed ? printed(row.score) : null;
  const commitGuess = (value: number) => {
    setGuess(value);
    hero.say(`Prediction: ${GUESSES[value]}.`);
  };
  let caption: string = f.caption;
  if (f.id === 'read' && guess !== null) {
    caption = `${guess === 1 ? 'You called it' : `You predicted a ${GUESSES[guess]!.toLowerCase()}`}, and the score stayed the same. With these arrows, only the gap between the tokens matters.`;
  }
  if (f.id === 'meet' && row) caption = 'The tokens share a position. Their arrows still point in different directions.';

  return <HeroShell hero={hero} name="rotary" title="Watch first: position turns the clock hands" caption={caption}
    stops={STOPS} atRest={row !== null} guessed={guess !== null}
    provenance={<>The lab’s hand-set query and key stay fixed. This scene uses <code>deriveIV36</code> with base {BASE} so the slower turn is easier to see.</>}>
    <div class="rh-stage">
      <div class="rh-clocks">{PAIRS.map(pair => <Clock key={pair} pair={pair} frame={f} />)}</div>
      <div class="rh-positions">
        {LANES.map(({ position, name, role }) => {
          const label = `${name} position`, value = f.positions[position];
          return <div key={position} class={`rh-lane role-${role}`}>
            <span class="rh-lane-label"><i aria-hidden="true" />{label}{row && <b> {value}</b>}</span>
            {f.explorable
              ? <input type="range" min="0" max={MAX_POSITION} step="1" value={value} aria-label={label}
                  onInput={event => setPositions({ ...positions, [position]: Number(event.currentTarget.value) })}
                  onChange={event => {
                    const next = rotaryRow({ ...positions, [position]: Number(event.currentTarget.value) });
                    hero.say(`Query position ${next.positions.m}, key position ${next.positions.n}. Signed gap ${next.offset}. Score ${printed(next.score)}.`);
                  }} />
              : <div class="rh-track" aria-hidden="true">
                  {SLOTS.map(slot => <i key={slot} style={{ left: `${100 * slot / MAX_POSITION}%` }} />)}
                  <span style={{ left: `${100 * value / MAX_POSITION}%` }} />
                </div>}
          </div>;
        })}
      </div>
      <div class="rh-readout" data-score={score ?? (row ? 'question' : 'moving')}>
        {f.guessable ? <div class="rh-guess role-guess" role="group" aria-label="Predict the score change">
          {GUESSES.map((choice, i) => <button key={choice} type="button" aria-pressed={guess === i} onClick={() => commitGuess(i)}>{choice}</button>)}
        </div> : score && row ? <>
          <div><span class="rh-label">Key position − query position</span>
            <strong><span class="role-b">{row.positions.n}</span> − <span class="role-a">{row.positions.m}</span> = {shown(row.offset).text}</strong></div>
          <div><span class="rh-label">Match score</span><strong class="role-result">{score}</strong>
            <span class="rh-label">{f.id === 'shift' || f.id === 'read' ? `Before shift ${printed(BEFORE.score)}` : `Sum of pair dots ÷ ${shown(Math.sqrt(row.width)).text}`}</span></div>
        </> : <span class="rh-label">{row ? 'Both arrow lengths stay fixed.' : 'Arrow lengths stay fixed as the hands turn.'}</span>}
      </div>
    </div>
  </HeroShell>;
}
