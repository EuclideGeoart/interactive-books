import { useId, useState } from 'preact/hooks';
import { HeroShell, useHero } from '../../../ui/hero/HeroShell';
import { easeInOutCubic as ease, lerp, window01 } from '../../../ui/hero/timeline';
import { BPE_BYTE_BOUND, MERGE_BOUND } from '../model/bpe';
import { bpeFrame, bpeRun, EXPLORE_START, MAIN, motionTiles, pairLabel, pieceLabel, samePair, STOPS, tileX, TL, type Rule } from './bpe-hero';
import './bpe-hero.css';

type Frame = ReturnType<typeof bpeFrame>;
const role = (id: number) => id === 97 ? 'a' : id === 98 ? 'b' : id === 99 ? 'c' : id >= 256 ? 'result' : 'ink';

function Tile({ id, x, y, rules, label = true, width = 35, height = 35 }: {
  id: number; x: number; y: number; rules: readonly Rule[]; label?: boolean; width?: number; height?: number;
}) {
  const piece = pieceLabel(id, rules);
  return <g class={`role-${role(id)}`} transform={`translate(${x} ${y})`} data-bp-id={id}>
    <rect class="bp-tile" width={width} height={height} rx="4" />
    {label && <text class={piece.length > 3 ? 'bp-piece bp-piece-small' : 'bp-piece'}
      x={width / 2} y={height / 2} text-anchor="middle" dominant-baseline="central">{piece}</text>}
  </g>;
}

function Shelf({ rules, all, active, labels = true }: {
  rules: readonly Rule[]; all: readonly Rule[]; active?: number; labels?: boolean;
}) {
  return <g>
    {labels && <text class="bp-title" x={active === undefined ? 16 : 344} y="278" text-anchor={active === undefined ? 'start' : 'end'}>Learned pieces · rule order</text>}
    <path class="bp-shelf" d="M16 329H344" />
    {rules.map((rule, i) => {
      const x = 16 + i * 83;
      return <g key={rule.id}>
        <title>{`ID ${rule.id}, bytes [${rule.bytes.join(', ')}]`}</title>
        <Tile id={rule.id} rules={all} x={x} y={287} width={65} height={32} label={labels} />
        {labels && <text class="bp-id" x={x + 32.5} y="344" text-anchor="middle">ID {rule.id}{pieceLabel(rule.id, all).startsWith('#') && ` · ${rule.bytes.length} bytes`}</text>}
        {active === i && <rect class="bp-active" x={x - 3} y="284" width="71" height="38" rx="6" />}
      </g>;
    })}
  </g>;
}

function Guided({ f }: { f: Frame }) {
  const { run, pass, tally, count, merge, atRest, rank } = f;
  const tiles = motionTiles(pass, merge);
  const encoding = f.id === 'encode';
  const shelfMove = ease(window01(merge, .72, 1));
  const joined = tiles[pass.replacements.findIndex(item => item.consumed === 2)];
  const total = tally?.visits.length ?? 0;
  const hits = count * total;
  const finished = Math.floor(hits);
  const next = tally?.visits[finished];
  const title = useId(), description = useId();
  return <svg class="bp-picture" viewBox="0 0 360 354" role="img" aria-labelledby={title} aria-describedby={description}>
    <title id={title}>{f.id === 'encode' ? 'Apply learned pieces' : 'Count adjacent pairs and merge their pieces'}</title>
    <desc id={description}>{atRest
      ? `${tiles.map(tile => pieceLabel(tile.id, run.rules)).join(', ')}. ${count === 1 && tally ? tally.candidates.map(c => `${pairLabel(c, run.rules)} occurs ${c.frequency} times`).join(', ') : ''}${count === 1 ? `. Selected pair ${pairLabel(pass.rule, run.rules)}.` : ''}`
      : 'The picture is moving.'}</desc>
    <text class="bp-title" x="16" y="27">{encoding ? 'New text · before this rule' : 'Training text'}</text>
    {merge === 0 && tally && tally.visits.map(({ position }, index) => {
      const start = tileX(position) + 17.5, end = start + 41;
      return <path key={position} class={next && index === finished && count > 0 ? 'bp-neighbour bp-neighbour-active' : 'bp-neighbour'}
        d={`M${start} 61v-7H${end}v7`} transform={`translate(0 ${index % 2 ? -7 : 0})`} />;
    })}
    {encoding && <>
      {pass.before.map((id, i) => <Tile key={i} id={id} x={tileX(i)} y={68} rules={run.rules} label={atRest} />)}
      <text class="bp-title" x="16" y="139">After this rule</text>
    </>}
    {tiles.map(tile => <Tile key={tile.key} id={tile.id} x={tile.x} y={encoding ? 151 : 68} rules={run.rules} label={atRest} />)}
    {tally && <>
      {(atRest || merge > 0) && <text class="bp-title" x="16" y="142">{merge > 0 ? 'Tallies from this pass' : 'Neighbour tallies'}</text>}
      {tally.candidates.map((candidate, i) => {
        const x = 16 + i * 83;
        return <g key={`${candidate.left}:${candidate.right}`}>
          <rect class={count === 1 && samePair(candidate, pass.rule) ? 'bp-winner' : 'bp-tally-track'} x={x} y="154" width="75" height="93" rx="4" />
          {atRest && <text class="bp-pair" x={x + 37.5} y="173" text-anchor="middle">{pairLabel(candidate, run.rules)}</text>}
          {count === 1 && atRest && f.id === 'tie' && <text class="bp-id" x={x + 37.5} y="190" text-anchor="middle">{candidate.left}, {candidate.right}</text>}
          {count === 1 && atRest && <text class="bp-count" x={x + 37.5} y="237" text-anchor="middle">{candidate.frequency}</text>}
        </g>;
      })}
      {tally.visits.slice(0, Math.ceil(hits)).map((visit, i) => {
        const column = tally.candidates.findIndex(candidate => samePair(candidate, visit));
        const flight = Math.min(1, hits - i);
        const x = lerp(tileX(visit.position) + 30, 34 + column * 83, flight);
        const y = lerp(105, 217 - (visit.countAfter - 1) * 13, flight);
        return <rect key={visit.position} class="bp-tally-mark" x={x} y={y} width="39" height="8" rx="2" />;
      })}
    </>}
    {encoding && <path class="bp-shelf-link" d={`M${48.5 + rank * 83} 284V198m-4 5 4-5 4 5`} />}
    <Shelf rules={run.rules.slice(0, f.learned)} all={run.rules} active={encoding ? rank : undefined} labels={atRest} />
    {!encoding && joined && shelfMove > 0 && shelfMove < 1 &&
      <Tile id={pass.rule.id} rules={run.rules} x={lerp(joined.x, 16 + rank * 83, shelfMove)} y={lerp(68, 287, shelfMove)}
        width={lerp(35, 65, shelfMove)} height={lerp(35, 32, shelfMove)} label={false} />}
  </svg>;
}

function ExplorePicture({ run }: { run: ReturnType<typeof bpeRun> }) {
  const id = useId();
  return <svg class="bp-picture" viewBox="0 0 360 354" role="img" aria-labelledby={id}>
    <title id={id}>{run.status === 'defined' ? `Training starts with ${run.initial.length} byte tokens and ends with ${run.final.length} tokens. Learned pieces: ${run.rules.map(rule => `ID ${rule.id}, bytes ${rule.bytes.join(', ')}`).join('; ')}.` : 'Waiting for valid training text'}</title>
    {run.status !== 'defined' && <text class="bp-title" x="16" y="40">Waiting for valid training text</text>}
    {run.status === 'defined' && <>
      {(['initial', 'final'] as const).map((field, row) => <g key={field}>
        <text class="bp-title" x="16" y={25 + 127 * row}>{row ? 'After training' : 'Start with bytes'}</text>
        {run[field].map((id, i) => <Tile key={i} id={id} x={tileX(i % 8)} y={35 + row * 127 + Math.floor(i / 8) * 34}
          height={28} rules={run.rules} />)}
        {run[field].length === 0 && <text class="bp-pair" x="16" y={54 + 127 * row}>Empty row</text>}
      </g>)}
      <Shelf rules={run.rules} all={run.rules} />
    </>}
  </svg>;
}

export default function BPEHero() {
  const hero = useHero(TL, 'guess');
  const [guess, setGuess] = useState<number | null>(null);
  const [explore, setExplore] = useState(EXPLORE_START);
  const f = bpeFrame(hero.t, explore);
  const example = f.exploration;
  const first = MAIN.training[0]!;
  const guessCorrect = guess !== null && samePair(first.candidates[guess]!, first.rule);
  const announce = (next: typeof explore) => {
    const run = bpeRun(next);
    hero.say(run.status === 'defined' ? `Learned ${run.rules.length} ${run.rules.length === 1 ? 'rule' : 'rules'}. ${run.final.length} tokens remain.` : run.reason);
  };
  return <HeroShell hero={hero} name="bpe" title="Watch first: learn pieces by counting pairs"
    caption={f.caption} stops={STOPS} atRest={f.atRest} guessed={guess !== null}
    provenance={<>Uses <code>deriveIV39</code>, the calculation in the lab below. Non-printable and non-ASCII bytes use hex. Longer or non-ASCII pieces use their learned ID.</>}>
    <div class="bp-stage">
      {example ? <ExplorePicture run={example} /> : <Guided f={f} />}
      <div class="bp-reading">
        {f.guessing && <fieldset class="bp-prediction">
          <legend>Your first pair</legend>
          {first.candidates.map((pair, i) => <label key={i}>
            <input type="radio" name="bpe-guess" checked={guess === i} onChange={() => { setGuess(i); hero.say(`Prediction. ${pairLabel(pair, MAIN.rules)}.`); }} />
            {pairLabel(pair, MAIN.rules)}
          </label>)}
        </fieldset>}
        {f.id === 'look' && <p>The row is the training text. Each card begins as a single byte.</p>}
        {f.tally && f.count === 1 && f.atRest && <div>
          <p data-bp-selected={f.pass.rule.id}><strong>{pairLabel(f.pass.rule, f.run.rules)}</strong> wins.</p>
          {f.id === 'first' && guess !== null && <p class="bp-feedback">{guessCorrect ? 'Your prediction matched.' : `Your pair got ${first.candidates[guess]!.frequency} tallies. The winner got ${first.candidates.find(pair => samePair(pair, first.rule))!.frequency}.`}</p>}
          {f.id === 'tie' && <p>Every pair got one tally. The smallest left ID is {f.pass.rule.left}.</p>}
          {f.merge === 1 && <p>{f.pass.before.length} cards → {f.pass.after.length} cards</p>}
        </div>}
        {f.count > 0 && f.count < 1 && <p>Each mark comes from a pair on the row.</p>}
        {f.merge > 0 && f.merge < 1 && <p>Each joined card uses two neighbours.</p>}
        {f.id === 'encode' && f.atRest && <p data-bp-rank={f.rank}><strong>Rule {f.rank + 1}</strong> · {pairLabel(f.pass.rule, f.run.rules)} → {pieceLabel(f.pass.rule.id, f.run.rules)}</p>}
        {example && <>
          <label class="bp-control">Training text
            <textarea rows={2} value={explore.corpus}
              onInput={event => setExplore({ ...explore, corpus: event.currentTarget.value })}
              onChange={event => announce({ ...explore, corpus: event.currentTarget.value })} />
          </label>
          <label class="bp-control">Merge budget <strong>{explore.merges}</strong>
            <input type="range" min="0" max={MERGE_BOUND} step="1" value={explore.merges} aria-label="Merge budget"
              onInput={event => setExplore({ ...explore, merges: event.currentTarget.valueAsNumber })}
              onChange={event => announce({ ...explore, merges: event.currentTarget.valueAsNumber })} />
          </label>
          <p class="bp-explore-status" aria-live="polite">
            {example.status === 'defined'
              ? <span data-bp-learned={example.rules.length}>{example.initial.length} / {BPE_BYTE_BOUND} bytes · {example.rules.length} rules learned</span>
              : example.code === 'UNSUPPORTED_SIZE'
                ? `Shorten the training text to at most ${BPE_BYTE_BOUND} UTF-8 bytes.`
                : example.reason}
          </p>
        </>}
      </div>
    </div>
  </HeroShell>;
}
