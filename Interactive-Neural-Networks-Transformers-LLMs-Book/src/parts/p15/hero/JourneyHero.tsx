import { useState } from 'preact/hooks';
import { Arrow, Dot, HeroPlane, Label, type Pt } from '../../../ui/hero/HeroPlane';
import { HeroShell, useHero } from '../../../ui/hero/HeroShell';
import { MAIN, PROMPTS, RUNS, STOPS, TL, journeyFrame, n, point, tip, type Prompt } from './journey-hero';
import './journey-hero.css';

const STAGES = ['its own arrow', 'plus its place in line', 'after block 1 listens', 'after block 1 thinks', 'after block 2 listens', 'after block 2 thinks'];
const nth = (pieces: readonly { name: string }[], t: number) => pieces.filter(p => p.name === pieces[t]!.name).length > 1 ? `${pieces[t]!.name} (${t + 1})` : pieces[t]!.name;

export default function JourneyHero() {
  const hero = useHero(TL, 'guess'), [guess, setGuess] = useState<string | null>(null), [prompt, setPrompt] = useState<Prompt>('ba');
  const f = journeyFrame(hero.t, prompt), { pass } = f, last = pass.pieces.length - 1, choosing = f.candidates > 0, scored = f.scores >= 1;
  const first = MAIN.passes[0]!, verdict = guess === null ? '' : guess === first.pick.name ? ' You called it.' : ` You picked ${guess}.`;
  const caption = f.id === 'score' ? `${scored ? f.caption : 'Each candidate is scored by how well the last arrow matches it. Then the scores become shares of one whole.'}${scored ? verdict : ''}` : f.caption;
  const settled = f.atRest && Number.isInteger(f.stage), winner = scored && f.atRest ? pass.pick.name : null;
  const description = !f.atRest ? 'The picture is moving.' : f.grow < 1 ? `The text ${MAIN.prompt} is cut into ${pass.pieces.map(p => p.name).join(' and ')}.`
    : `${pass.pieces.map((_, t) => `Arrow for ${nth(pass.pieces, t)} ends at ${point(f.tips[t]!)}`).join('. ')}. ${winner ? `Next piece: ${winner}.` : ''}`;
  const choose = (next: Prompt) => { setPrompt(next); const r = RUNS[next], p = r.passes[0]!; hero.say(`Starting from ${next}, the last arrow ends at ${point(tip(p))}. The next piece is ${p.pick.name}. The model writes ${r.text}.`); };
  // The path a tip has taken so far, one corner per finished stage.
  const trail = (t: number): Pt[] => [...pass.stages.slice(0, Math.floor(f.stage) + 1).map(s => s[t]!), f.tips[t]!];

  return <HeroShell hero={hero} name="journey" title="Watch first: one text through a whole transformer" caption={caption} stops={STOPS} atRest={f.atRest} guessed={guess !== null}
    provenance={<>A hand-set toy with two features and an alphabet of a and b, not a trained model. Still frames show <code>deriveIV66</code>, the same calculation as the lab below, at its reset settings with the starting text “ba”. Numbers are rounded to two decimals.</>}>
    <div class="jh-tape" data-tape={f.atRest ? f.written : 'moving'} style={{ '--cut': f.explorable || f.id !== 'split' ? 1 : f.cut }}>
      <span class="jh-tape-name">Text</span>
      {pass.pieces.map((piece, t) => <span key={t} class={`jh-card role-${piece.role}${choosing && t === last ? ' is-last' : ''}`}>{piece.name}</span>)}
      {f.joined > 0 && f.joined < 1 && <span class={`jh-card role-${first.pick.role}`} style={{ opacity: f.joined }}>{first.pick.name}</span>}
      {winner ? <><span class="jh-next" aria-hidden="true">→</span><span class={`jh-card is-new role-${pass.pick.role}`}>{winner}</span></> : choosing && f.joined === 0 && <span class="jh-card is-empty">?</span>}
    </div>
    <div class="hero-layout">
      <HeroPlane window={f.view} label="Arrows moving through the model" description={description} axisNames={['feature 0', 'feature 1']}>
        {f.grow === 0 && f.id === 'split' && <Label at={{ x: .55, y: 1.25 }} role="ink">Each piece will become an arrow here</Label>}
        {choosing && pass.choices.filter(c => c.name !== 'stop').map(c => <g key={c.id} style={{ opacity: f.candidates }}><Arrow to={c.arrow} role={c.role} width={winner === c.name ? 5 : 3} dashed name={`candidate-${c.name}`} />
          <Label at={c.arrow} dx={c.name === 'b' ? -14 : c.name === 'a' ? 0 : 16} dy={c.name === 'a' ? 34 : -6} role={c.role}>{c.name}</Label></g>)}
        {f.grow > 0 && pass.pieces.map((piece, t) => {
          const at = { x: f.tips[t]!.x * f.grow, y: f.tips[t]!.y * f.grow }, leads = choosing && t === last, role = leads ? 'result' as const : piece.role, path = trail(t);
          return <g key={t} style={{ opacity: choosing && !leads ? 1 - .8 * f.candidates : 1 }}>
            {f.grow >= 1 && path.slice(1).map((to, i) => <Arrow key={i} from={path[i]!} to={to} role={role} width={1.5} opacity={.6} name={`trail-${t}-${i}`} />)}
            <Arrow to={at} role={role} width={leads ? 6 : 5} name={`piece-${t}`} />
            {f.grow >= 1 && (!choosing || leads) && <><Dot at={at} role={role} r={4} name={`tip-${t}`} /><Label at={at} dx={at.x < 0 ? -10 : 12} dy={-12} anchor={at.x < 0 ? 'end' : 'start'} role={role}>{leads ? 'last arrow' : nth(pass.pieces, t)}</Label></>}
          </g>;
        })}
      </HeroPlane>
      <div class="hero-board" data-board data-result={winner ? `${winner}:${point(tip(pass))}` : 'question'}>
        {f.explorable && <fieldset class="jh-choices is-explore"><legend>Starting text</legend>{PROMPTS.map(p => <button type="button" key={p} aria-pressed={p === prompt} onClick={() => choose(p)}>{p}</button>)}</fieldset>}
        {f.guessable && <fieldset class="jh-choices"><legend>Your prediction</legend>{first.choices.map(c => <button type="button" key={c.id} aria-pressed={guess === c.name} onClick={() => { setGuess(c.name); hero.say(`You picked ${c.name}.`); }}>{c.name}</button>)}</fieldset>}
        {!choosing && <>
          <p><strong>{f.grow === 0 ? 'Pieces the model knows' : settled ? `Each piece, ${STAGES[f.stage]}` : 'Moving through the model'}</strong></p>
          {f.grow === 0 ? <p class="jh-known">{pass.choices.map(c => <span key={c.id} class={`jh-card role-${c.role}`}>{c.name}</span>)}</p>
            : <dl class="jh-tips">{pass.pieces.map((piece, t) => <div key={t} class={`role-${piece.role}`}><dt>{nth(pass.pieces, t)}</dt><dd>{settled && f.grow >= 1 ? point(f.tips[t]!) : '…'}</dd></div>)}</dl>}
          {f.listening && <><p>Who the last piece listens to:</p><div class="jh-strip">{f.listening.map((w, t) => <span key={t} class={`role-${pass.pieces[t]!.role}`} style={{ flexGrow: w }}><b>{pass.pieces[t]!.name}</b> {n(w)}</span>)}</div></>}
        </>}
        {choosing && <>
          <p><strong>{scored ? 'Scores become shares' : 'Candidates for the next piece'}</strong></p>
          <div class="jh-rows">{pass.choices.map(c => <div key={c.id} class={`jh-row role-${c.role}${winner === c.name ? ' is-winner' : ''}`} data-choice={c.name}><span>{c.name}</span>
            <span class="jh-track"><i style={{ width: `${100 * c.share * f.scores}%` }} /></span><span class="jh-number">{scored ? n(c.share) : f.scores > 0 ? '…' : '?'}</span><small>{scored ? `score ${n(c.score)}` : ''}</small></div>)}</div>
          {winner && f.explorable && <p class="jh-writes">The model writes <span class="hero-result role-result">{f.written}</span>{f.run.passes.length > 1 && <> by picking {f.run.passes.map(p => p.pick.name).join(', then ')}.</>}</p>}
          {winner && f.explorable && pass.pieces.length === 1 && <p class="hero-note">{prompt} is a single piece, so it has nobody else to listen to.</p>}
        </>}
      </div>
    </div>
  </HeroShell>;
}
