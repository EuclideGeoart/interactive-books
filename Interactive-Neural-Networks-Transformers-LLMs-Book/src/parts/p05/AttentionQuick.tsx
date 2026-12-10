import { useState } from 'preact/hooks';
import type { NumericalResult } from '../../platform/numerics';
import { shown } from '../../ui/hero/format';
import '../../ui/hero/hero.css';
import './attention-quick.css';

const ROLES = ['a', 'b', 'c'] as const;
const num = (value: number) => shown(value).text;

/** The short version of the attention lab: the whole share grid and three controls. It reads the lab's own result (batch 0) and edits the lab's own inputs. */
export default function AttentionQuick({ result, state, patchInputs }: {
  result?: Extract<NumericalResult, { status: 'defined' }>; state: Record<string, number>; patchInputs: (values: Record<string, number>) => void;
}) {
  const [asking, setAsking] = useState(2);
  if (!result) return <p class="quick-lab">This picture returns when every input in the full calculation is valid.</p>;
  const { outputs: o } = result, T = o.T!, tokens = Array.from({ length: T }, (_, j) => j), i = Math.min(asking, T - 1);
  const allowed = result.tensors.find(t => t.id === 'allowed')!.values;
  const sees = (q: number, j: number) => allowed[q * T + j] === true;
  const share = (q: number, j: number) => o[`p0${q}${j}`]!;
  const values = (name: string, t: number) => Array.from({ length: o.Dv! }, (_, f) => o[`${name}0${t}${f}`]!);
  const vector = (v: readonly number[]) => `(${v.map(num).join(', ')})`;
  const output = values('o', i), exact = [...output, ...tokens.map(j => share(i, j))].every(v => shown(v).sign === '=');
  // One dial multiplies every query: WQ = focus × identity. Any other WQ was set in the full calculation.
  const simple = state.wq01 === 0 && state.wq10 === 0 && state.wq00 === state.wq11 && state.wq00! >= 0, focus = simple ? state.wq00! : 1;
  const ahead = state.mode === 0 || state.mode === 2;
  const summary = `Token ${i} listens to ${tokens.filter(j => sees(i, j)).map(j => `token ${j} with share ${num(share(i, j))}`).join(', ')}. Its output is ${vector(output)}.`;
  return <div class="quick-lab" data-quick-lab>
    <p class="quick-lead">Each row is one token listening. A bigger square means it listens more. Every row shares out one whole.</p>
    <div class="quick-layout">
      <div class="table-scroll" tabIndex={0} role="region" aria-label="Who listens to whom"><table class="quick-grid"><caption class="sr-only">Share of attention each token gives to each token</caption>
        <thead><tr><td /><th scope="colgroup" colSpan={T}>listens to</th></tr><tr><td />{tokens.map(j => <th scope="col" key={j} class={`role-${ROLES[j]}`}>token {j}</th>)}</tr></thead>
        <tbody>{tokens.map(q => <tr key={q} aria-current={q === i ? 'true' : undefined}><th scope="row">token {q}</th>{tokens.map(j => <td key={j} class={`role-${ROLES[j]}`} data-share={`${q}${j}`}>
          {sees(q, j) ? <><span class="quick-cell" aria-hidden="true"><i style={{ width: `${Math.sqrt(share(q, j)) * 100}%` }} /></span>{num(share(q, j))}</> : <><span class="quick-cell is-hidden" aria-hidden="true" />hidden</>}</td>)}</tr>)}</tbody>
      </table></div>
      <div class="quick-controls">
        <fieldset><legend>Which token is listening?</legend><div class="quick-choices">{tokens.map(q => <button type="button" key={q} aria-pressed={q === i} onClick={() => setAsking(q)}>Token {q}</button>)}</div></fieldset>
        <label class="quick-check"><input type="checkbox" checked={ahead} onChange={event => patchInputs({ mode: (state.mode! >= 2 ? 2 : 0) + (event.currentTarget.checked ? 0 : 1) })} /> Let tokens look ahead</label>
        <label class="quick-focus"><span>How picky are the queries? <strong>{simple ? `× ${num(focus)}` : 'custom'}</strong></span>
          <input type="range" min="0" max="4" step="0.5" value={focus} aria-valuetext={simple ? `${num(focus)} times` : 'Custom query weights'} onInput={event => { const value = Number(event.currentTarget.value); patchInputs({ wq00: value, wq01: 0, wq10: 0, wq11: value }); }} />
          <span class="quick-ends"><span>listens equally</span><span>picks favourites</span></span></label>
      </div>
    </div>
    <p class="quick-output" data-quick-output>Token {i}’s output {exact ? '=' : '≈'} {tokens.filter(j => sees(i, j)).map((j, k) => <span key={j}>{k > 0 && ' + '}<span class={`role-${ROLES[j]}`}>{num(share(i, j))}·{vector(values('v', j))}</span></span>)} {exact ? '=' : '≈'} <strong class="role-result">{vector(output)}</strong></p>
    <p class="sr-only" aria-live="polite" data-quick-said>{summary}</p>
    {o.B! > 1 && <p class="source-note">This picture shows batch 0.</p>}
  </div>;
}
