import { useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import type { StepRecord } from '../../platform/numerics';
import type { DefinedTextResult } from '../p09/model/text';

const names: Record<number, string> = { 97: 'a', 98: 'b', 512: 'EOS', 256: 'ab', 257: 'abab' };
const token = (id: number) => `${names[id]} (ID${id})`;
export default function PrefillView({ result, selectedStep }: { result: DefinedTextResult; selectedStep?: StepRecord }) {
  const [phaseChoice, setPhase] = useState('Prefill'), [position, setPosition] = useState(0), [keyChoice, setKey] = useState(0), [classChoice, setClass] = useState(0);
  const executed = result.outputs.decodeExecuted === 1, phase = executed && phaseChoice === 'Decode' ? 'Decode' : 'Prefill', prefix = phase.toLowerCase();
  const record = (id: string) => result.tensors.find(item => item.id === id)!;
  const values = (id: string) => record(id).values as number[];
  const numbers = (id: string) => values(`${phase}${id}`);
  const ids = numbers('InputIDs'), classIDs = numbers('ClassIDs'), T = ids.length, V = classIDs.length;
  const t = Math.min(position, T - 1), j = Math.min(keyChoice, T - 1), c = Math.min(classChoice, V - 1);
  const step = (id: string) => result.steps.find(item => item.id === `${prefix}_${id}`)!;
  function table(label: string, headers: string[], rows: ComponentChildren) {
    return <div class="table-scroll" tabIndex={0} role="region" aria-label={`IV-44 ${label}`}><table><caption>{label} — saved values without display rounding</caption>
      <thead><tr>{headers.map(header => <th key={header} scope="col">{header}</th>)}</tr></thead><tbody>{rows}</tbody></table></div>;
  }
  function operations(label: string, entries: StepRecord[]) {
    return table(label, ['Saved operation', 'Actual inputs', 'Actual outputs'], entries.map(entry => <tr key={entry.id} data-step={entry.id} aria-current={selectedStep?.id === entry.id ? 'true' : undefined}>
      <th scope="row">{entry.id}</th><td>{Object.entries(entry.inputs).map(([key, value]) => <div key={key}>{key}={String(value)}</div>)}</td>
      <td>{Object.entries(entry.outputs).map(([key, value]) => <div key={key}>{key}={String(value)}</div>)}</td></tr>));
  }
  const phaseSteps = result.steps.filter(entry => entry.id.startsWith(`${prefix}_`));
  return <section class="prefill-view" aria-label="IV-44 actual prefill and single-token decode">
    <style>{`.prefill-view{min-width:0}.prefill-view code{overflow-wrap:anywhere}.prefill-view td{vertical-align:top}.prefill-view .lab-controls select{max-width:100%}`}</style>
    <h3>One prompt, one externally supplied continuation</h3>
    <p>Prompt <code>{JSON.stringify(result.texts.input)}</code> encoded once as <code data-prefill-prompt-ids>{JSON.stringify(values('PromptIDs'))}</code>. Append {token(result.outputs.nextID)} to obtain logical IDs <code data-prefill-result-ids>{JSON.stringify(values('ResultIDs'))}</code>. The actual strict decoder reconstructed <code data-prefill-decoded>{JSON.stringify(result.texts.decoded)}</code>, from bytes <code>{JSON.stringify(values('ResultBytes'))}</code>.</p>
    <p>The supplied ID is your external choice. The model's last prefill prediction is {token(result.outputs.prefillNextID)}, stored probability {String(result.outputs.prefillNextProbability)}. {executed && <>After processing the extended prefix, its last prediction is {token(result.outputs.decodeNextID)}, stored probability {String(result.outputs.decodeNextProbability)}.</>} Neither prediction is substituted for your choice.</p>
    <p>Prefill processes {result.outputs.prefillWorkTokens} token rows and {result.outputs.prefillScoreCells} score cells. {executed
      ? <>The second call processes {result.outputs.decodeWorkTokens} rows and {result.outputs.decodeScoreCells} score cells, although only {result.outputs.newTokensConsumed} ID is novel. Its appended token has absolute position {result.outputs.newPosition}.</>
      : <>EOS is a terminal logical marker: zero novel IDs enter a second call and zero decode rows or score cells are computed.</>} Cache used={result.outputs.cacheUsed}; cache entries={result.outputs.cacheEntries}. K/V reuse is a later chapter.</p>
    {!executed && <p role="status" data-prefill-eos-stop="true">Stopped on EOS. No Decode tensor, EOS embedding gather, decode probability or prefix comparison was computed. The prefill computation remains inspectable below.</p>}
    <ol aria-label="Actual inference stages"><li>Actual BPE prompt, EOS off → compact embedding gathers at absolute positions0..N−1.</li><li>Feature normalization → Q/K/V → Q/K position rotations → causal attention.</li><li>Two residual additions around the attention and FFN branches → logits and probabilities.</li><li>Append the selected ID; stop on EOS or recompute the extended prefix at absolute positions0..N.</li><li>Strictly reverse-decode the retained logical ID stream with the same learned rules.</li></ol>
    <div class="lab-controls">
      <label for="IV-44-phase">Actual model call to inspect<select id="IV-44-phase" value={phase} onChange={event => setPhase(event.currentTarget.value)}><option value="Prefill">Prefill — original prompt</option>{executed && <option value="Decode">Decode — uncached extended prefix</option>}</select></label>
      <label for="IV-44-position">Observed position / attention query<select id="IV-44-position" value={t} onChange={event => setPosition(Number(event.currentTarget.value))}>{ids.map((id, i) => <option key={i} value={i}>{i} — {token(id)}</option>)}</select></label>
      <label for="IV-44-key">Attention key position<select id="IV-44-key" value={j} onChange={event => setKey(Number(event.currentTarget.value))}>{ids.map((id, i) => <option key={i} value={i}>{i} — {token(id)}</option>)}</select></label>
      <label for="IV-44-class">Active compact readout class<select id="IV-44-class" value={c} onChange={event => setClass(Number(event.currentTarget.value))}>{classIDs.map((id, i) => <option key={id} value={i}>{i} — {token(id)}</option>)}</select></label>
    </div>
    <p role="status" aria-live="polite" aria-atomic="true">Inspecting actual {phase} position {t}, key {j}, compact class {c}. Inspection selectors read the same saved result and leave exercise answers unchanged.</p>
    {selectedStep && <p data-prefill-selected-step={selectedStep.id}>Selected trace operation <strong>{selectedStep.id}</strong>. Its matching operation row is marked current when included in this inspection. Trace selection and these selectors are independent.</p>}
    <div data-prefill-phase={phase}>
      <h4>{phase}: actual inputs and absolute positions</h4>
      <p>Here B=1 batch, T={T} consumed positions, D=2 features, H=1 head, Dk=Dv=2, M=3 hidden coordinates and V={V} active classes. Raw E[5,2], U[2,5], Bias[5] include inactive values. Logits[{T},{V}] contain only active classes. Position0 is always the first retained ID.</p>
      {table(`${phase} consumed IDs`, ['Absolute position', 'Observed ID', 'Compact embedding row', 'Computed next-ID prediction', 'Stored prediction probability'], ids.map((id, i) => <tr key={i} data-prefill-position={i} aria-current={t === i ? 'true' : undefined}><th scope="row">{i}</th><td>{token(id)}</td><td>{String(numbers('InputRows')[i])}</td><td>{token(numbers('NextIDs')[i])}</td><td>{String(numbers('NextProbability')[i])}</td></tr>))}
      <h4>Follow both features without dropping residuals</h4>
      {table(`${phase} position ${t} features`, ['Saved stage', 'Feature0', 'Feature1', 'Meaning'], [
        ['X', 'Actual embedding gather'], ['LN1', 'Feature-only layer norm'], ['AttentionOutput', 'Causal weighted values and output projection'], ['R1', 'X plus attention output'], ['LN2', 'Feature-only layer norm of R1'], ['F', 'Three-coordinate ReLU FFN'], ['Y', 'R1 plus FFN output'],
      ].map(([id, meaning]) => <tr key={id} data-prefill-stage={id}><th scope="row">{id}</th><td>{String(numbers(id)[t * 2])}</td><td>{String(numbers(id)[t * 2 + 1])}</td><td>{meaning}</td></tr>))}
      <details><summary>Inspect this position's normalization and residual operands</summary><p>Both layer norms use only this row's two features, population variance, gamma=(1,1), beta=(0,0) and epsilon1 inside the square root. Residual addition requires identical named [B,T,D] shapes.</p>
        {operations('Saved normalization and residual arithmetic', phaseSteps.filter(entry => entry.id.startsWith(`${prefix}_ln1_${t}_`) || entry.id.startsWith(`${prefix}_ln2_${t}_`) || entry.id.startsWith(`${prefix}_residual1_${t}_`) || entry.id.startsWith(`${prefix}_residual2_${t}_`)))}
      </details>
      <h4>Position rotates Q and K; values stay unrotated</h4>
      {table(`${phase} selected Q/K rotations`, ['Pair', 'Absolute position', 'Unrotated pair', 'Angle', 'Cosine', 'Sine', 'Rotated pair'], [
        { id: 'Q', at: t }, { id: 'K', at: j },
      ].map(item => <tr key={item.id}><th scope="row">{item.id}</th><td>{item.at}</td><td>{JSON.stringify(numbers(`Projection${item.id}Heads`).slice(item.at * 2, item.at * 2 + 2))}</td><td>{String(step(`rope_${item.id}_${item.at}`).outputs.angle)}</td><td>{String(step(`rope_${item.id}_${item.at}`).outputs.cos)}</td><td>{String(step(`rope_${item.id}_${item.at}`).outputs.sin)}</td><td>{JSON.stringify(numbers(`Rotated${item.id}Heads`).slice(item.at * 2, item.at * 2 + 2))}</td></tr>))}
      <details><summary>Inspect all rotation products and sums</summary>{operations('Saved position rotation arithmetic', [step(`rope_Q_${t}`), step(`rope_K_${j}`)])}</details>
      <h4>Only keys at or before the query contribute</h4>
      {table(`${phase} query ${t} attention`, ['Key / ID', 'Raw Q·K', 'Scaled score', 'Allowed?', 'Stored probability', 'Unrotated V pair'], ids.map((id, key) => <tr key={key} data-prefill-key={key} aria-current={key === j ? 'true' : undefined}><th scope="row">{key} / {token(id)}</th><td>{String(numbers('Attentionraw')[t * T + key])}</td><td>{String(numbers('Attentionscores')[t * T + key])}</td><td>{String(record(`${phase}Attentionallowed`).values[t * T + key])}</td><td>{String(numbers('Attentionprobabilities')[t * T + key])}</td><td>{JSON.stringify(numbers('ProjectionVHeads').slice(key * 2, key * 2 + 2))}</td></tr>))}
      <p>Scores divide the rotated dot product by sqrt(Dk)=sqrt2. A forbidden future cell retains its actual raw score but has exactly zero probability. Each value mixture multiplies then immediately accumulates in ascending key order, including masked zero terms. This is computation, not an explanation of a trained model's reasoning.</p>
      <details><summary>Inspect selected score, stable attention row and both value mixtures</summary>{operations('Saved causal attention arithmetic', [step(`heads_score_0_0_${t}_${j}`), step(`heads_row_0_0_${t}`), step(`heads_head_mix_0_0_${t}_0`), step(`heads_head_mix_0_0_${t}_1`), step(`heads_output_0_${t}_0`), step(`heads_output_0_${t}_1`)])}</details>
      <h4>All three FFN coordinates are real calculations</h4>
      {table(`${phase} position ${t} FFN`, ['Hidden coordinate', 'Affine Z', 'ReLU activation'], [0, 1, 2].map(m => <tr key={m}><th scope="row">{m}</th><td>{String(numbers('Z')[t * 3 + m])}</td><td>{String(numbers('Hidden')[t * 3 + m])}</td></tr>))}
      <p>The fixed third hidden coordinate has zero weights, so its zero is computed. The residual retains X even when normalized branches vanish. This lesson performs no target scoring, loss calculation, gradient or parameter update.</p>
      <details><summary>Inspect this token's complete FFN products and ReLU operations</summary>{operations('Saved FFN arithmetic', phaseSteps.filter(entry => entry.id.startsWith(`${prefix}_ffn_hidden_0_${t}_`) || entry.id.startsWith(`${prefix}_ffn_relu_0_${t}_`) || entry.id.startsWith(`${prefix}_ffn_output_0_${t}_`)))}</details>
      <h4>Readout produces actual logits and active probabilities</h4>
      {table(`${phase} position ${t} active classes`, ['Compact class / public ID', 'Computed logit', 'Shifted logit', 'exp(shifted)', 'Stored probability'], classIDs.map((id, col) => <tr key={id} data-prefill-class={col} aria-current={col === c ? 'true' : undefined}><th scope="row">{col} / {token(id)}</th><td>{String(numbers('Logits')[t * V + col])}</td><td>{String(numbers('Shifted')[t * V + col])}</td><td>{String(numbers('Terms')[t * V + col])}</td><td>{String(numbers('P')[t * V + col])}</td></tr>))}
      <p>Saved maximum {String(numbers('Max')[t])}, denominator {String(numbers('Denominator')[t])}, logS {String(numbers('LogS')[t])}, LSE {String(numbers('LSE')[t])}. Computed-logit winner {token(numbers('NextIDs')[t])}; exact ties keep the lowest compact class. This prediction does not claim the probability of the externally supplied ID.</p>
      <details><summary>Inspect selected affine readout and stable class normalization</summary>{operations('Saved readout arithmetic', [step(`readout_${t}_${c}`), step(`class_${t}_max`), step(`class_${t}_exp_${c}`), step(`class_${t}_normalize`), step(`class_${t}_probability_${c}`), step(`class_${t}_argmax`)])}</details>
    </div>
    {executed && <section aria-label="Actual prior-prefix comparisons" data-prefill-comparison="true"><h4>Compare every earlier row from the two actual calls</h4>
      <p>Saved maximum absolute differences: Y={String(result.outputs.prefixYMaxDiff)}, logits={String(result.outputs.prefixLogitsMaxDiff)}, P={String(result.outputs.prefixPMaxDiff)}. These come from actual before/after operands. The same IDs, positions and parameters plus strict causal masking preserve the earlier rows; raw future score cells are not required to match.</p>
      {operations('Complete saved prior-row comparison operands', result.steps.filter(entry => entry.id.startsWith('compare_')))}
    </section>}
    <details><summary>Inspect prompt BPE evidence and actual final reconstruction</summary>
      <p>Fixed corpus <code>{JSON.stringify(result.texts.tokenizer_corpus)}</code>. Learned rules <code>{JSON.stringify(result.texts.tokenizer_ruleLabels)}</code>. Actual prompt labels <code>{JSON.stringify(result.texts.tokenizer_targetLabels)}</code>. {result.texts.tokenizer_trainingStop}</p>
      <p>The old helper records its real inner bound24bytes/4merges; this lesson enforces the smaller outer6bytes/2merges and at most2 encoded prompt tokens. Result IDs remain fixed even when decoding them creates characters that a fresh tokenizer would combine.</p>
      {operations('Saved tokenizer and strict reverse decoder operations', result.steps.filter(entry => entry.id.startsWith('tokenizer_') || entry.id.startsWith('result_')))}
    </details>
    <p>The full inspector retains all57 tensors from each actual forward call, every dtype/axis/provenance and all decoder evidence. Values shown here are stored binary64 values. Square roots, trigonometry, exponentials and logarithms are approximate library operations; these hand-set parameters have not been trained.</p>
  </section>;
}
