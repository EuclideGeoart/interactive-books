import { useState } from 'preact/hooks';
import { shown } from '../../../ui/hero/format';
import { HeroShell, useHero } from '../../../ui/hero/HeroShell';
import { EXPLORE_START, FOCUS, NAMES, OFF, ON, ORDERS, STOPS, TL, TOKENS, positionFrame, positionRun, type PositionExplore } from './position-hero';
import './position-hero.css';

const ROLES = ['a', 'b', 'c'] as const;
const PICKS = ['Moves unchanged', 'Stays in its slot', 'Changes value'] as const;
const slotX = (slot: number) => 74 + 136 * slot;
const cardY = (lift: number) => 103 + lift;
const point = (pair: readonly [number, number]) => {
  const [a, b] = pair.map(n => shown(n, 2));
  return `${a!.sign === '=' && b!.sign === '=' ? '=' : '≈'} (${a!.text}, ${b!.text})`;
};
type Frame = ReturnType<typeof positionFrame>;

function Cards({ frame: f }: { frame: Frame }) {
  const c = f.cards[FOCUS]!, cx = slotX(c.slot), cy = cardY(c.lift);
  const description = f.atRest
    ? [...f.cards].sort((a, b) => a.slot - b.slot).map(card =>
      `Slot ${card.slot}, card ${NAMES[card.token]}. Share in C’s mix ${shown(card.share * 100, 1).text} percent. Output ${point(card.output)}.`).join(' ')
    : 'The card positions, shares, and outputs are in motion.';
  return <svg class="ph-picture" viewBox="0 0 420 263" role="img" aria-label={description}>
    {TOKENS.map(slot => <g key={slot} transform={`translate(${slotX(slot)} 0)`}>
      <line class="ph-slot-line" y1="53" y2="251" />
      {f.atRest && <text class="ph-slot-label" y="23">Slot {slot}</text>}
      {f.signalStrength > 0 && <g opacity={f.signalStrength} data-slot-signal={slot}>
        <rect class="ph-signal" x="-39" y="30" width="78" height="22" rx="3" />
        {f.run.signals[slot]!.some(Boolean)
          ? <line class="ph-signal-icon" x1="-25" y1="44" x2={-25 + 9 * f.run.signals[slot]![0]} y2={44 - 9 * f.run.signals[slot]![1]} />
          : <circle class="ph-signal-icon" cx="-25" cy="41" r="2" />}
        {f.atRest && <text class="ph-slot-label" x="9" y="45">+({f.run.signals[slot]!.join(', ')})</text>}
      </g>}
    </g>)}
    {f.cards.map(card => {
      const x = slotX(card.slot), y = cardY(card.lift);
      const bend = Math.min(58, Math.min(cy, y) - 54);
      const d = card.token === FOCUS ? `M${cx - 15} ${cy} C${cx - 28} ${cy - 33} ${cx + 28} ${cy - 33} ${cx + 15} ${cy}`
        : `M${cx} ${cy} C${cx} ${cy - bend} ${x} ${y - bend} ${x} ${y}`;
      return <path key={card.token} class={`ph-link role-${ROLES[card.token]}`} d={d} stroke-width={1.5 + 9 * card.share} />;
    })}
    {f.cards.map(card => <g key={card.token} class={`ph-card role-${ROLES[card.token]}`}
      transform={`translate(${slotX(card.slot)} ${cardY(card.lift)})`} data-card={NAMES[card.token]}
      data-slot={f.atRest ? card.slot : undefined} data-output={f.atRest ? point(card.output) : undefined}>
      <rect class="ph-token" x="-53" width="106" height="41" rx="5" />
      {f.atRest && <>
        <text class="ph-token-name" x="-36" y="20">{NAMES[card.token]}</text>
        <text class="ph-share-label" x="42" y="20">{shown(card.share * 100, 1).sign === '≈' && '≈'}{shown(card.share * 100, 1).text}%</text>
      </>}
      <rect class="ph-share-track" x="-42" y="29" width="84" height="5" rx="2.5" />
      <rect class="ph-share" x="-42" y="29" width={84 * card.share} height="5" rx="2.5" />
      <line class="ph-stem" y1="41" y2="47" />
      <rect class="ph-output" x="-54" y="47" width="108" height="43" rx="4" />
      {card.output.map((feature, i) => <g key={i}>
        <rect class="ph-share-track" x="-42" y={54 + i * 7} width="84" height="4" rx="2" />
        <rect class="ph-feature" x="-42" y={54 + i * 7} width={42 * feature} height="4" rx="2" />
      </g>)}
      {f.atRest && <text class="ph-output-label" y="83">{point(card.output)}</text>}
    </g>)}
  </svg>;
}

export default function PositionHero() {
  const hero = useHero(TL, 'guess');
  const [guess, setGuess] = useState<number | null>(null);
  const [explore, setExplore] = useState(EXPLORE_START);
  const f = positionFrame(hero.t, explore);
  let caption: string = f.caption;
  if (f.id === 'read' && guess !== null) caption = guess === 0
    ? 'You called it. With every card allowed to see every other card, each output moves with its card.'
    : `You predicted C’s output would ${guess === 1 ? 'stay in its slot' : 'change value'}. It moved with C and kept its value.`;
  const update = (next: PositionExplore) => {
    setExplore(next);
    const example = positionRun(next.permutation, next.signal);
    hero.say(`Order ${example.order.map(i => NAMES[i]).join(', ')}. Slot signals ${next.signal ? 'on' : 'off'}. C’s output before ${point(example.comparison.before)}, after ${point(example.comparison.after)}.`);
  };
  const comparisons = f.explorable
    ? [{ label: explore.signal ? 'Slot signals' : 'No signals', data: f.run.comparison, result: true }]
    : [
      { label: 'No signals', data: OFF.comparison, result: f.noSignalResult },
      { label: 'Slot signals', data: ON.comparison, result: f.signalResult },
    ];
  return <HeroShell hero={hero} name="position" title="Watch first: the same shuffle, with and without position" caption={caption}
    stops={STOPS} atRest={f.atRest} guessed={guess !== null}
    provenance={<>The lab’s hand-set cards and shared identity projections. <code>deriveIV34</code> compares unmasked attention in both orders. Reordering a sum can leave a last-bit rounding difference.</>}>
    <div class="ph-stage">
      <div class="ph-legend"><span><i class="ph-share-mark" /> Shares in C’s mix</span><span><i class="ph-output-mark" /> Output features</span></div>
      <Cards frame={f} />
      <div class="ph-board" data-position-signal={f.signalStrength === 1}>
        {f.guessable ? <div class="ph-guess role-guess" role="group" aria-label="Predict what happens to C’s output">
          {PICKS.map((label, i) => <button key={label} type="button" aria-pressed={guess === i} onClick={() => {
            setGuess(i);
            hero.say(`Prediction: ${label}.`);
          }}>{label}</button>)}
        </div> : <div role="table" aria-label="C’s output before and after the shuffle">
          <div class="ph-compare ph-columns" role="row"><b role="columnheader">C’s output</b><span role="columnheader">Before</span><span role="columnheader">After</span></div>
          {comparisons.map(({ label, data, result }, i) => <div key={label} class="ph-compare" data-comparison={label} role="row">
            <span role="rowheader">{label}</span>
            <strong role="cell">{f.atRest && (i === 0 || f.signalBaseline) ? point(data.before) : '·'}</strong>
            <strong role="cell" class={result && f.atRest ? 'role-result' : ''}>{result && f.atRest ? point(data.after) : '·'}</strong>
          </div>)}
        </div>}
        {f.explorable && <div class="ph-explore">
          <label>Order <select aria-label="Card order" value={explore.permutation} onChange={event => update({ ...explore, permutation: Number(event.currentTarget.value) })}>
            {ORDERS.map((order, i) => <option value={i} key={i}>{order.map(token => NAMES[token]).join(' → ')}</option>)}
          </select></label>
          <label><input type="checkbox" checked={explore.signal} onChange={event => update({ ...explore, signal: event.currentTarget.checked })} /> Slot signals</label>
        </div>}
      </div>
    </div>
  </HeroShell>;
}
