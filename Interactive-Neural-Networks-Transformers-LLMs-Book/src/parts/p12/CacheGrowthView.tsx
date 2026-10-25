import { useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import type { StepRecord, TensorRecord } from '../../platform/numerics';
import type { DefinedTextResult } from '../p09/model/text';

export const tokenLabel = (id: number) => `${({ 97: 'a', 98: 'b', 512: 'EOS', 256: 'ab', 257: 'abab' } as Record<number, string>)[id]} / ID${id}`;
export function SavedTable({ label, headers, children }: { label: string; headers: string[]; children: ComponentChildren }) {
  return <div class="table-scroll" tabIndex={0} role="region" aria-label={label}><table><caption>{label} — stored values without display rounding</caption><thead><tr>{headers.map(header => <th key={header} scope="col">{header}</th>)}</tr></thead><tbody>{children}</tbody></table></div>;
}
export function SavedOperations({ label, steps, selectedStep }: { label: string; steps: StepRecord[]; selectedStep?: StepRecord }) {
  return <SavedTable label={label} headers={['Saved operation / equation', 'Actual inputs', 'Actual outputs']}>
    {steps.map(step => <tr key={step.id} data-cache-step={step.id} aria-current={selectedStep?.id === step.id ? 'true' : undefined}><th scope="row">{step.id}<p>{step.equation}</p><p>{step.explanation}</p></th>
      <td>{Object.entries(step.inputs).map(([key, value]) => <div key={key}>{key}={String(value)}</div>)}</td><td>{Object.entries(step.outputs).map(([key, value]) => <div key={key}>{key}={String(value)}</div>)}</td></tr>)}
  </SavedTable>;
}
function Shape({ record }: { record: TensorRecord }) {
  return <span>{record.id} {JSON.stringify(record.shape)} · {record.axes.join(',')} · {record.dtype} · precision {record.precision} · {record.provenance}</span>;
}
export function CacheRows({ result, stem, label }: { result: DefinedTextResult; stem: string; label: string }) {
  const record = (id: string) => result.tensors.find(item => item.id === `${stem}${id}`)!;
  const ids = record('IDs'), positions = record('Positions'), keys = record('Keys'), values = record('Values');
  return <section role="group" aria-label={label}><h4>{label}</h4><p><Shape record={keys} /></p><p><Shape record={values} /></p>
    <SavedTable label={label} headers={['Cache row', 'Observed public ID', 'Absolute position', 'Already rotated K0', 'K1', 'Unrotated V0', 'V1']}>
      {ids.values.map((id, j) => <tr key={j} data-cache-row={`${stem}${j}`}><th scope="row">{j}</th><td>{tokenLabel(id as number)}</td><td>{String(positions.values[j])}</td><td>{String(keys.values[j * 2])}</td><td>{String(keys.values[j * 2 + 1])}</td><td>{String(values.values[j * 2])}</td><td>{String(values.values[j * 2 + 1])}</td></tr>)}
    </SavedTable>
  </section>;
}
export function CachePolicy({ result }: { result: DefinedTextResult }) {
  return <details><summary>Cache trust, model identity and numerical limits</summary><p>{result.texts.cacheTrust}</p><p>{result.texts.modelIdentityPolicy}</p>
    <p>{result.texts.positionPolicy ?? 'Absolute positions start at0. Only new Q/K rotate at the agreed prefix length; V never rotates.'}</p>
    <p>Exact unchanged copies within one implementation are a separate fact from independently witnessing numeric coherence. Exact-real equivalence does not promise bitwise agreement across math libraries. Stored binary64 operands and actual computed differences remain visible; no timing or trained-model quality is measured.</p>
  </details>;
}
export function CacheComparisons({ result, selectedStep }: { result: DefinedTextResult; selectedStep?: StepRecord }) {
  return <section aria-label="Actual cache comparison magnitudes" data-cache-comparisons="true"><h4>Six comparisons from real operands</h4>
    <p>Read every coordinate, not only the winning ID. Delta is cached−full; the running maximum follows flat storage order. These are computed differences, never a forced zero.</p>
    {['K', 'V', 'Attention', 'Y', 'Logits', 'P'].map(name => {
      const record = (suffix: string) => result.tensors.find(item => item.id === `Compare${name}${suffix}`)!;
      const left = record('Cached'), right = record('Full'), delta = record('Delta'), abs = record('Abs'), running = record('RunningMax');
      return <details key={name} data-cache-comparison={name}><summary>{name}: maximum absolute error {String(result.outputs[`${name}MaxError`])}</summary><p><Shape record={delta} /></p>
        <SavedTable label={`${name} actual coordinate errors`} headers={['Flat coordinate', 'Cached', 'Full', 'Signed delta', 'Absolute error', 'Running maximum']}>
          {left.values.map((value, i) => <tr key={i}><th scope="row">{i}</th><td>{String(value)}</td><td>{String(right.values[i])}</td><td>{String(delta.values[i])}</td><td>{String(abs.values[i])}</td><td>{String(running.values[i])}</td></tr>)}
        </SavedTable>
        <SavedOperations label={`${name} saved comparison calculation`} steps={result.steps.filter(step => step.id === `compare_${name}`)} selectedStep={selectedStep} />
      </details>;
    })}
  </section>;
}

// This projects actual saved tensors/operands only; index arithmetic addresses their flat storage.
export function CachePathView({ result, prefix, cached, query, keyIndex, classIndex, selectedStep }: {
  result: DefinedTextResult; prefix: string; cached: boolean; query: number; keyIndex: number; classIndex: number; selectedStep?: StepRecord;
}) {
  const record = (id: string) => result.tensors.find(item => item.id === `${prefix}_${id}`)!;
  const numbers = (id: string) => record(id).values as number[];
  const ids = numbers(cached ? 'AfterIDs' : 'InputIDs'), classIDs = numbers('ClassIDs'), T = ids.length, V = classIDs.length;
  const t = cached ? 0 : query, absolute = cached ? numbers('AbsoluteQueryPosition')[0] : t;
  const attentionOffset = t * T, classOffset = t * V;
  const pathSteps = result.steps.filter(step => step.id.startsWith(`${prefix}_`));
  const step = (id: string) => pathSteps.find(item => item.id === `${prefix}_${id}`)!;
  const distribution = (id: string) => numbers(cached ? `Choice${id}` : id);
  const scalar = (id: string) => distribution(id)[cached ? 0 : t];
  const qRotation = step(`rope_Q_${t}`), kRotation = cached ? step('rope_K_0') : step(`rope_K_${keyIndex}`);
  return <section aria-label={`${prefix} saved neural path`} data-cache-path={prefix}>
    <h4>{prefix}: actual query at absolute position {absolute}</h4>
    <p>B=1 batch, H=1 head, D=Dk=Dv=2 features; FFN hidden width3; active V={V}. {cached ? 'Local query0 is the one new row; old queries are absent from this call.' : `This full call computes all ${T} input rows; the selector displays one of them.`}</p>
    <p><Shape record={record('RotatedQHeads')} /></p><p><Shape record={record(cached ? 'AfterKeys' : 'RotatedKHeads')} /></p><p><Shape record={record('Attentionprobabilities')} /></p>
    <SavedTable label={`${prefix} selected feature row`} headers={['Saved stage', 'Feature0', 'Feature1']}>
      {['X', 'LN1', 'AttentionOutput', 'R1', 'LN2', 'F', 'Y'].map(id => <tr key={id} data-cache-feature={id}><th scope="row">{id}</th><td>{String(numbers(id)[t * 2])}</td><td>{String(numbers(id)[t * 2 + 1])}</td></tr>)}
    </SavedTable>
    <p>R1=X+attention output; LN2 normalizes that row; the full three-coordinate ReLU FFN produces F; Y=R1+F. Both layer norms use population variance, epsilon1 inside the square root, gamma1 and beta0.</p>
    <SavedTable label={`${prefix} actual rotations`} headers={['Pair', 'Absolute position', 'Unrotated pair', 'Angle', 'Cosine', 'Sine', 'Rotated pair']}>
      {[['Q', qRotation], ['K', kRotation]].map(([name, entry]) => {
        const rotation = entry as StepRecord;
        return <tr key={String(name)}><th scope="row">{String(name)}</th><td>{String(rotation.inputs.position ?? rotation.inputs.t)}</td><td>{JSON.stringify([rotation.inputs.x0, rotation.inputs.x1])}</td><td>{String(rotation.outputs.angle)}</td><td>{String(rotation.outputs.cos)}</td><td>{String(rotation.outputs.sin)}</td><td>{JSON.stringify([rotation.outputs.rotated0, rotation.outputs.rotated1])}</td></tr>;
      })}
    </SavedTable>
    <p>{cached ? 'The K rotation row above is only the newly appended key. Earlier keys below were already rotated in their saved prefixes; they are not rotated again.' : 'The K rotation row above follows the selected key.'} V stays unrotated.</p>
    <SavedTable label={`${prefix} query ${absolute} attention`} headers={['Key / observed ID', 'Rotated K pair', 'Raw dot', 'Scaled score', 'Allowed?', 'Attention probability', 'Unrotated V pair']}>
      {ids.map((id, j) => <tr key={j} data-cache-key={j} aria-current={j === keyIndex ? 'true' : undefined}><th scope="row">{j} / {tokenLabel(id)}</th>
        <td>{JSON.stringify(numbers(cached ? 'AfterKeys' : 'RotatedKHeads').slice(j * 2, j * 2 + 2))}</td><td>{String(numbers('Attentionraw')[attentionOffset + j])}</td><td>{String(numbers('Attentionscores')[attentionOffset + j])}</td>
        <td>{record('Attentionallowed').values[attentionOffset + j] ? 'true — allowed' : 'false — masked'}</td><td>{String(numbers('Attentionprobabilities')[attentionOffset + j])}</td><td>{JSON.stringify(numbers(cached ? 'AfterValues' : 'ProjectionVHeads').slice(j * 2, j * 2 + 2))}</td></tr>)}
    </SavedTable>
    <p>The mask means allowed=true when absolute key≤absolute query. All available keys are allowed on a cached append. A full call retains raw future scores but assigns forbidden probabilities exact zero. Scores divide the two-product dot by sqrt2; the mixtures multiply and immediately accumulate unrotated V in key order.</p>
    <SavedOperations label={`${prefix} selected score and normalization`} steps={cached
      ? [step(`score_${keyIndex}`), step('row'), step('mix_0'), step('mix_1')]
      : [step(`heads_score_0_0_${t}_${keyIndex}`), step(`heads_row_0_0_${t}`), step(`heads_head_mix_0_0_${t}_0`), step(`heads_head_mix_0_0_${t}_1`)]} selectedStep={selectedStep} />
    <SavedTable label={`${prefix} complete hidden FFN row`} headers={['Hidden coordinate', 'Affine Z', 'ReLU activation']}>
      {[0, 1, 2].map(m => <tr key={m}><th scope="row">{m}</th><td>{String(numbers('Z')[t * 3 + m])}</td><td>{String(numbers('Hidden')[t * 3 + m])}</td></tr>)}
    </SavedTable>
    <p><Shape record={record('Logits')} /></p><p><Shape record={record(cached ? 'ChoiceP' : 'P')} /></p>
    <SavedTable label={`${prefix} query ${absolute} active class distribution`} headers={['Compact class / public ID', 'Logit', 'Shifted logit', 'Exponential term', 'Stored probability']}>
      {classIDs.map((id, c) => <tr key={id} data-cache-class={c} aria-current={c === classIndex ? 'true' : undefined}><th scope="row">{c} / {tokenLabel(id)}</th><td>{String(numbers('Logits')[classOffset + c])}</td><td>{String(distribution('Shifted')[classOffset + c])}</td><td>{String(distribution('Terms')[classOffset + c])}</td><td>{String(distribution('P')[classOffset + c])}</td></tr>)}
    </SavedTable>
    <p>Saved maximum={String(cached ? step('class_max').outputs.max : scalar('Max'))}, denominator={String(scalar('Denominator'))}, logS={String(scalar('LogS'))}, LSE={String(scalar('LSE'))}. Winner={tokenLabel(scalar(cached ? 'NextID' : 'NextIDs'))}; probability={String(scalar('NextProbability'))}. Argmax uses strict computed logits and lowest compact index for exact ties. This winner does not select the observed input.</p>
    <SavedOperations label={`${prefix} selected readout and stable class normalization`} steps={cached
      ? [step(`readout_${classIndex}`), step('class_max'), step(`class_exp_${classIndex}`), step('class_normalize'), step(`class_probability_${classIndex}`), step('class_argmax')]
      : [step(`readout_${t}_${classIndex}`), step(`class_${t}_max`), step(`class_${t}_exp_${classIndex}`), step(`class_${t}_normalize`), step(`class_${t}_probability_${classIndex}`), step(`class_${t}_argmax`)]} selectedStep={selectedStep} />
    <details><summary>Every actual operation in this saved path, including every coordinate</summary><p>No neural arithmetic is reconstructed in this view. These are all saved operands, products, sums, copy offsets, masks and results for normalization, Q/K/V projection, rotations, attention, output projection, residuals, hidden3 FFN and readout.</p>
      <SavedOperations label={`${prefix} complete arithmetic`} steps={pathSteps} selectedStep={selectedStep} />
    </details>
    <details><summary>All saved path tensor shapes and provenance</summary>{result.tensors.filter(item => item.id.startsWith(`${prefix}_`)).map(item => <p key={item.id}><Shape record={item} /></p>)}</details>
  </section>;
}

export default function CacheGrowthView({ result, selectedStep }: { result: DefinedTextResult; selectedStep?: StepRecord }) {
  const [prefixChoice, setPrefix] = useState(0), [path, setPath] = useState('cached'), [queryChoice, setQuery] = useState(0), [keyChoice, setKey] = useState(0), [classChoice, setClass] = useState(0);
  const ids = result.tensors.find(item => item.id === 'ObservedIDs')!.values as number[];
  const t = Math.min(prefixChoice, ids.length - 1), cached = path === 'cached', prefix = cached ? `growth${t}` : 'reference';
  const visibleIDs = cached ? ids.slice(0, t + 1) : ids, query = cached ? 0 : Math.min(queryChoice, ids.length - 1);
  const j = Math.min(keyChoice, visibleIDs.length - 1), classIDs = result.tensors.find(item => item.id === `${prefix}_ClassIDs`)!.values as number[], c = Math.min(classChoice, classIDs.length - 1);
  return <section class="cache-view" aria-label="IV-48 saved cache growth">
    <style>{`.cache-view{min-width:0}.cache-view code,.cache-view th,.cache-view td{overflow-wrap:anywhere}.cache-view td{vertical-align:top}.cache-view select{max-width:100%}.cache-view .table-scroll{max-width:100%}`}</style>
    <h3>Grow actual K/V from empty metadata</h3>
    <p>Exact input <code>{JSON.stringify(result.texts.input)}</code> encoded once as <code data-cache-observed-ids>{JSON.stringify(ids)}</code>; reconstructed text <code data-cache-decoded>{JSON.stringify(result.texts.decoded)}</code>. There are {result.outputs.observedTokens} observed tokens and {result.outputs.classCount} active classes.</p>
    <SavedTable label="IV-48 actual growth work" headers={['Append', 'Observed ID', 'Saved new query rows', 'Available keys', 'Cumulative score cells', 'Retained old K/V exact?']}>
      {ids.map((id, i) => {
        const count = result.steps.find(step => step.id === `growth_count_${i}`)!;
        return <tr key={i}><th scope="row">{i}</th><td>{tokenLabel(id)}</td><td>{String(count.inputs.newQueryRows)}</td><td>{String(count.inputs.keyCount)}</td><td>{String(count.outputs.cachedScoreCells)}</td><td>{count.outputs.retainedExact === 1 ? 'true' : 'false'}</td></tr>;
      })}
    </SavedTable>
    <p>Cached rows={result.outputs.cachedQueryRows}, reference rows={result.outputs.referenceQueryRows}, actual harness rows={result.outputs.actualHarnessRows}. Raw score cells={result.outputs.cachedScoreCells} cached / {result.outputs.referenceScoreCells} final reference. These are actual toy work counts, not timing.</p>
    <div class="lab-controls">
      <label for="IV-48-prefix">Saved growth prefix<select id="IV-48-prefix" value={t} onChange={event => setPrefix(Number(event.currentTarget.value))}>{ids.map((id, i) => <option key={i} value={i}>After append {i}: {tokenLabel(id)}</option>)}</select></label>
      <label for="IV-48-path">Saved neural path<select id="IV-48-path" value={path} onChange={event => { setPath(event.currentTarget.value); setQuery(t); }}><option value="cached">Cached — selected genuine new query</option><option value="reference">Full — single final-prefix reference</option></select></label>
      <label for="IV-48-query">Saved query<select id="IV-48-query" value={cached ? t : query} onChange={event => setQuery(Number(event.currentTarget.value))}>{(cached ? [t] : ids.map((_, i) => i)).map(i => <option key={i} value={i}>Absolute {i}{cached ? ' / local0' : ''}</option>)}</select></label>
      <label for="IV-48-key">Attention key<select id="IV-48-key" value={j} onChange={event => setKey(Number(event.currentTarget.value))}>{visibleIDs.map((id, i) => <option key={i} value={i}>{i}: {tokenLabel(id)}</option>)}</select></label>
      <label for="IV-48-class">Active compact class<select id="IV-48-class" value={c} onChange={event => setClass(Number(event.currentTarget.value))}>{classIDs.map((id, i) => <option key={id} value={i}>{i}: {tokenLabel(id)}</option>)}</select></label>
    </div>
    <p role="status" aria-live="polite" aria-atomic="true">Inspecting {prefix}, absolute query {cached ? t : query}, key {j}, class {c}. These selectors only read saved records; trace selection and graded answers are unchanged.</p>
    {selectedStep && <p data-cache-selected-step={selectedStep.id}>Selected trace operation: {selectedStep.id}. Matching arithmetic rows are marked current.</p>}
    {t === 0 ? <p data-cache-empty-before="true">Before append0: zero cache entries, IDs=[], positions=[], K=[], V=[] are empty metadata. There is no before tensor or padded zero row.</p>
      : <CacheRows result={result} stem={`growth${t}_Before`} label={`Before growth append ${t}`} />}
    <CacheRows result={result} stem={`growth${t}_After`} label={`After growth append ${t}`} />
    <SavedOperations label="IV-48 actual retained-copy calculation" steps={result.steps.filter(step => step.id === `growth${t}_append`)} selectedStep={selectedStep} />
    <CachePathView result={result} prefix={prefix} cached={cached} query={query} keyIndex={j} classIndex={c} selectedStep={selectedStep} />
    <CacheComparisons result={result} selectedStep={selectedStep} />
    <details><summary>Actual prompt bytes, BPE rules and reconstruction</summary><p>Fixed corpus={JSON.stringify(result.texts.tokenizer_corpus)}. Rules={JSON.stringify(result.texts.tokenizer_ruleLabels)}. Expansions={JSON.stringify(result.texts.tokenizer_ruleExpansions)}. Labels={JSON.stringify(result.texts.tokenizer_targetLabels)}. {result.texts.tokenizer_trainingStop}</p>
      <SavedOperations label="IV-48 complete tokenizer evidence" steps={result.steps.filter(step => step.id.startsWith('tokenizer_'))} selectedStep={selectedStep} />
    </details>
    <CachePolicy result={result} />
  </section>;
}
