import { useState } from 'preact/hooks';
import { Arrow, Dot, Handle, HeroPlane, Label, usePlane, type Pt, type Role } from '../../../ui/hero/HeroPlane';
import { HeroShell, useHero } from '../../../ui/hero/HeroShell';
import { shown } from '../../../ui/hero/format';
import { lerp } from '../../../ui/hero/timeline';
import { EXPLORE_START, MAIN, STOPS, TL, attentionFrame, exploreRow, nearPoint, point } from './attention-hero';
import './attention-hero.css';

const ROLES: readonly Role[] = ['a', 'b', 'c'], GUESS_START: Pt = { x: .5, y: .2 };
const LABELS = [{ dx: 12, dy: 36 }, { dx: -36, dy: -12 }, { dx: 14, dy: -14 }] as const;
const GUESS_LIMITS = { xMin: 0, xMax: 1.5, yMin: 0, yMax: 1.3 }, QUERY_LIMITS = { xMin: -2, xMax: 2, yMin: -2, yMax: 2 };
/** Score that would fill a bar, before the bars change meaning and show shares (full bar = 1). */
const SCORE_FULL = 1.5;
const say = (v: number) => { const s = shown(v); return `${s.sign === '≈' ? 'about ' : ''}${s.text}`; };

/** The region the output can reach: a point, a segment or the triangle of the visible messages. */
function Reach({ points, opacity }: { points: readonly Pt[]; opacity: number }) {
  const { at } = usePlane();
  return opacity <= 0 ? null : <polygon class="ah-reach" data-part="reach" points={points.map(p => { const s = at(p); return `${s.x},${s.y}`; }).join(' ')} style={{ opacity }} aria-hidden="true" />;
}

export default function AttentionHero() {
  const hero = useHero(TL, 'guess'), [guess, setGuess] = useState<Pt | null>(null), [q, setQ] = useState(EXPLORE_START);
  const f = attentionFrame(hero.t, q), { row } = f, seen = row?.seen ?? 3;
  const gap = guess ? Math.hypot(guess.x - MAIN.output.x, guess.y - MAIN.output.y) : null;
  const caption = f.id === 'read' && gap !== null ? `${f.caption} Your guess was ${gap < .05 ? 'right there' : `${shown(gap, 2).text} away`}.` : f.caption;
  const revealed = f.output !== null;
  const description = !row ? 'The picture is moving.'
    : `Messages: ${row.values.map((v, j) => `token ${j} ${point(v)}`).join(', ')}. ${revealed ? `Token ${f.query} blends them with shares ${row.weights.map(say).join(', ')}. Output ${nearPoint(row.output)}.` : ''}`;
  // Pieces laid tip to tail: token j's piece starts where the earlier pieces end.
  const chain = f.pieces.map((k, j) => {
    const sum = (upTo: number) => MAIN.values.slice(0, upTo).reduce((s, v, i) => ({ x: s.x + v.x * f.weights[i]!, y: s.y + v.y * f.weights[i]! }), { x: 0, y: 0 });
    const from = sum(j), w = f.weights[j]! * k; return { from, to: { x: from.x + MAIN.values[j]!.x * w, y: from.y + MAIN.values[j]!.y * w } };
  });
  const announce = (next: Pt) => { const r = exploreRow(next); hero.say(`Query ${point(next)}. Shares ${r.weights.map(say).join(', ')}. Output ${nearPoint(r.output)}.`); };

  return <HeroShell hero={hero} name="attention" title="Watch first: self-attention is a weighted blend" caption={caption} stops={STOPS} atRest={f.atRest} guessed={guess !== null}
    provenance={<>Uses this chapter’s reset example: three hand-set tokens, identity projections and a causal mask. Still frames show <code>deriveIV25</code>, the same calculation as the lab below. Explore changes only W<sub>Q</sub>.</>}>
    <div class="hero-layout">
      <HeroPlane window={f.view} label="Messages and their blend" description={description} axisNames={['feature 0', 'feature 1']}>
        <Reach points={MAIN.values.slice(0, seen)} opacity={f.hull} />
        {MAIN.values.map((v, j) => <g key={j}>
          <Arrow to={v} role={ROLES[j]!} width={revealed || f.pieces[0]! > 0 ? 2.5 : 5} opacity={f.messages[j]! * (j < seen ? f.pieces[0]! > 0 ? .5 : 1 : .15)} name={`message-${j}`} />
          {f.messages[j]! >= 1 && !f.explorable && <Label at={v} {...LABELS[j]!} role={ROLES[j]!}>token {j}</Label>}</g>)}
        {f.explorable && MAIN.values.map((v, j) => <Label key={j} at={v} dx={[0, -24, 30][j]!} dy={[36, -8, 6][j]!} role={ROLES[j]!}>{j}</Label>)}
        {chain.map((piece, j) => f.pieces[j]! > 0 && <Arrow key={j} from={piece.from} to={piece.to} role={ROLES[j]!} width={6} name={`piece-${j}`} />)}
        {f.output && <><Dot at={f.output} role="result" r={9} name="output" />{row && !f.explorable && <Label at={f.output} dx={-16} dy={-14} anchor="end" role="result">output {f.query}</Label>}</>}
        {guess && !f.guessable && !f.explorable && f.id !== 'mask' && TL.locate(hero.t).index > 2 && <Dot at={guess} role="guess" r={6} name="guess-mark" />}
        {f.guessable && <Handle value={guess ?? GUESS_START} limits={GUESS_LIMITS} step={.05} role="guess" label={`Your guess for the blend ${point(guess ?? GUESS_START)}`}
          onChange={setGuess} onCommit={p => { setGuess(p); hero.say(`Guess set at ${point(p)}.`); }} />}
        {f.explorable && <><Arrow to={q} role="ink" width={3} dashed name="query" /><Label at={q} dx={0} dy={-26} role="ink">query</Label>
          <Handle value={q} limits={QUERY_LIMITS} step={.25} role="ink" label={`Token 2’s query ${point(q)}`} onChange={setQ} onCommit={announce} /></>}
      </HeroPlane>
      <div class="hero-board" data-board data-equation={row && revealed ? `${f.query}:${point(row.output)}` : 'question'}>
        <p><strong>{f.query === null ? 'Who listens to whom?' : `Token ${f.query} is asking`}</strong></p>
        <div class="ah-rows">{ROLES.map((role, j) => {
          const hidden = row !== null && j >= seen, score = (row ?? MAIN).scores[j]!;
          return <div key={j} class={`ah-row role-${role}`}><span>token {j}</span>
            <span class="ah-track"><i style={{ width: `${100 * f.scores * lerp(Math.max(0, MAIN.scores[j]!) / SCORE_FULL, f.weights[j]!, f.shares)}%` }} /></span>
            <span class="ah-number">{hidden ? 'hidden' : row && f.scores >= 1 ? f.shares >= 1 ? `share ${shown(row.weights[j]!).text}` : shown(score).text : ''}</span></div>;
        })}</div>
        <div class="ah-strip" aria-hidden="true">{f.shares > 0 && f.weights.map((w, j) => <i key={j} class={`role-${ROLES[j]}`} data-share={j} style={{ width: `${w * 100 * f.shares}%` }} />)}</div>
        <p class="ah-whole">{f.shares >= 1 ? 'The shares fill exactly one whole.' : 'One whole, waiting to be shared.'}</p>
        {revealed && row && <p class="ah-equation">output {row.weights.every(w => shown(w).sign === '=') ? '=' : '≈'} {row.weights.map((w, j) => <span key={j}>{j > 0 && ' + '}<span class={`role-${ROLES[j]}`}>{shown(w).text}·{point(row.values[j]!)}</span></span>)} <span class="hero-result role-result">{nearPoint(row.output)}</span></p>}
        <p class="hero-note">{row ? 'Shares and outputs are rounded to three decimals.' : 'Moving: values return when it stops.'}</p>
      </div>
    </div>
  </HeroShell>;
}
