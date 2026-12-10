import { useState } from 'preact/hooks';
import { HeroShell, useHero } from '../../../ui/hero/HeroShell';
import { shown } from '../../../ui/hero/format';
import { EXPLORE_START, HEADS, MAIN, STOPS, TL, TOKENS, headRows, independentHeadsFrame, type Token } from './independent-heads-hero';
import './independent-heads-hero.css';

const x = (token: number) => 70 + 150 * token;
const Y = 165;
const ROLES = ['a', 'b'] as const;
const OPTIONS = ['Token 0', 'Even split', 'Token 1'] as const;
const answer = MAIN.heads[1]!.shares[0]! > MAIN.heads[1]!.shares[1]! ? OPTIONS[0]
  : MAIN.heads[1]!.shares[0]! === MAIN.heads[1]!.shares[1]! ? OPTIONS[1] : OPTIONS[2];
const n = (value: number) => shown(value).text;
const percentage = (share: number) => {
  const s = shown(100 * share, 1);
  return `${s.sign === '≈' ? '≈' : ''}${s.text}%`;
};

function arc(asking: number, target: Token, sign: number) {
  const from = x(asking), to = x(target);
  const distance = Math.min(1, Math.abs(target - asking));
  const direction = Math.sign(target - asking);
  // Blend a self-loop into a spanning arc as the asking position moves.
  const start = from - 13 * (1 - distance) + (15 + 7 * Math.max(0, Math.abs(target - asking) - 1)) * direction * distance;
  const end = to + 13 * (1 - distance) - 15 * direction * distance;
  const base = Y + sign * 24;
  const crown = Y + sign * (66 + 30 * Math.abs(target - asking));
  const a = start - 22 * (1 - distance) + 16 * direction * distance;
  const b = end + 22 * (1 - distance) - 16 * direction * distance;
  return `M${start} ${base} C${a} ${crown} ${b} ${crown} ${end} ${base}`;
}

function describe(row: ReturnType<typeof headRows>, h: number) {
  const head = row.heads[h]!;
  const out = shown(head.output);
  return `Head ${h} shares for tokens 0, 1, and 2: ${head.shares.map(percentage).join(', ')}. Output ${out.sign === '≈' ? 'about ' : ''}${out.text}.`;
}

export default function IndependentHeadsHero() {
  const hero = useHero(TL, 'guess');
  const [guess, setGuess] = useState<(typeof OPTIONS)[number] | null>(null);
  const [settings, setSettings] = useState(EXPLORE_START);
  const f = independentHeadsFrame(hero.t, settings);
  const feedback = guess === null ? '' : guess === answer ? `You picked ${answer}. Head 1 gives it the thicker arc.`
    : `You picked ${guess}. Head 1 gives the thicker arc to ${answer.toLowerCase()}.`;
  const graphDescription = f.row ? `Token ${f.row.asking} asks. ${HEADS.filter(h => f.visible[h]).map(h => describe(f.row!, h)).join(' ')}` : 'The attention paths are moving.';
  const setToken = (asking: Token) => {
    const next = { ...settings, asking };
    setSettings(next);
    const row = headRows(next);
    hero.say(`Token ${asking} asks. ${describe(row, 0)} ${describe(row, 1)}`);
  };

  return <HeroShell hero={hero} name="independent-heads" title="Watch first: independent attention heads"
    caption={f.caption} stops={STOPS} atRest={f.atRest} guessed={guess !== null}
    provenance={<>Uses the chapter’s causal example and one edit to head 1’s query weights. Shares and separate outputs come from <code>deriveIV28</code>.</>}>
    <div class="ih-stage" data-stage>
      <svg class="ih-graph" viewBox="0 0 440 330" role="img" aria-label={graphDescription}>
        <g aria-hidden="true">
          <line x1="70" x2="370" y1={Y} y2={Y} class="ih-token-line" />
          <circle cx={x(f.asking)} cy={Y} r="29" class="ih-asking" />
          {HEADS.map(h => {
            const sign = h === 0 ? -1 : 1;
            const head = f.heads[h]!;
            const visible = f.visible[h];
            return <g key={h} class={`role-${ROLES[h]}`} data-path-head={h}>
              <text class="ih-head-name" x="14" y={h === 0 ? 23 : 316}>Head {h}</text>
              {TOKENS.map(j => <g key={j}>
                {head.growth > 0 && head.shares[j]! > 0 && <path
                  d={arc(f.asking, j, sign)}
                  class="ih-arc"
                  stroke-width={head.shares[j]! * 28}
                  pathLength="1"
                  stroke-dasharray={head.growth === 1 ? undefined : `${head.growth} 1`}
                  data-arc={j} />}
                {visible && j <= f.asking && <text x={x(j)} y={h === 0 ? 48 : 285} text-anchor="middle" class="ih-share" data-share={`${h}-${j}`}>
                  {percentage(visible.shares[j]!)}
                </text>}
              </g>)}
            </g>;
          })}
          {TOKENS.map(j => <g key={j}>
            <circle class={`ih-token${j > f.asking ? ' ih-future' : ''}`} cx={x(j)} cy={Y} r="20" />
            {f.atRest && <text x={x(j)} y={Y + 6} class="ih-token-name" text-anchor="middle">{j}</text>}
          </g>)}
          {f.atRest && <>
            <text x="426" y="23" class="ih-ask-name" text-anchor="end">Token {f.asking} asks</text>
            {TOKENS.filter(j => j > f.asking).map(j => <text key={j} x={x(j)} y={Y + 43} class="ih-ask-name" text-anchor="middle">future</text>)}
          </>}
        </g>
      </svg>
      <div class="ih-blends">
        {HEADS.map(h => {
          const visible = f.visible[h], out = visible && shown(visible.output);
          return <div key={h} class={`ih-blend role-${ROLES[h]}`} data-head-output={h}>
            <p><strong>Head {h} output</strong>{out && <span class="ih-result" data-output={h}>{out.sign} {out.text}</span>}</p>
            <div class="ih-output-track" aria-hidden="true">
              {f.heads[h]!.pieces.map((piece, j) => piece > 0 && <span key={j} style={{ width: `${100 * piece}%` }} />)}
            </div>
            <p class="ih-values">{visible && <>Values by token <span>{visible.values.map(n).join(' · ')}</span></>}</p>
          </div>;
        })}
      </div>
    </div>

    <p class="sr-only" aria-live="polite">{!f.explorable && f.visible[1] && `${graphDescription}${f.id === 'read' ? ` ${feedback}` : ''}`}</p>
    <div class="ih-readout">
      {f.guessable && <div class="ih-guess" role="group" aria-label="Predict head 1’s focus">
        {OPTIONS.map(option => <button key={option} type="button" aria-pressed={guess === option}
          onClick={() => { setGuess(option); hero.say(`Guess set to ${option.toLowerCase()}.`); }}>{option}</button>)}
      </div>}
      {f.id === 'read' && guess !== null && <p class="ih-feedback">{feedback}</p>}
      {f.id === 'edit' && f.row && <p>Head 1 query weight <strong>{n(MAIN.weight)} → {n(f.row.weight)}</strong></p>}
      {f.explorable && <div class="ih-explore">
        <label>Asking token
          <select value={settings.asking} onChange={event => setToken(Number(event.currentTarget.value) as Token)}>
            {TOKENS.map(j => <option key={j} value={j}>Token {j}</option>)}
          </select>
        </label>
        <label class="role-b"><span>Head 1 query weight <strong>{n(settings.weight)}</strong></span>
          <input type="range" min="-2" max="3" step=".25" value={settings.weight}
            onInput={event => setSettings({ ...settings, weight: event.currentTarget.valueAsNumber })}
            onChange={event => {
              const next = { ...settings, weight: event.currentTarget.valueAsNumber };
              setSettings(next);
              hero.say(`Head 1 query weight ${n(next.weight)}. ${describe(headRows(next), 1)}`);
            }} />
        </label>
      </div>}
    </div>
  </HeroShell>;
}
