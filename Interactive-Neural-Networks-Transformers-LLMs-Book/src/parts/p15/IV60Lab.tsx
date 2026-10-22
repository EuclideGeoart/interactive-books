import type { ComponentChildren } from 'preact';
import type { StepRecord, TensorRecord } from '../../platform/numerics';
import type { Exercise, NumericControl } from '../../ui/LessonLab';
import TextLessonLab from '../p09/TextLessonLab';
import type { DefinedTextResult } from '../p09/model/text';
import { DEFAULT_IV60, deriveIV60 } from './model/iv60';

const keyChoices = [{ value: 0, label: '0 — key excluded' }, { value: 1, label: '1 — key valid' }];
export const iv60Controls: NumericControl[] = [
  { key: 'mode', label: 'Attention source and eligibility rule (mode)', min: 0, max: 2, step: 1, choices: [
    { value: 0, label: '0 — encoder: memory Q/K/V, bidirectional' },
    { value: 1, label: '1 — decoder: query Q/K/V, causal' },
    { value: 2, label: '2 — cross: query Q, memory K/V' },
  ] },
  { key: 'query00', label: 'Query source row 0, feature 0 (query00; includes -0)', min: -4, max: 4, group: 'Query source: two rows; inactive in encoder, still validated' },
  { key: 'query01', label: 'Query source row 0, feature 1 (query01; includes -0)', min: -4, max: 4, group: 'Query source: two rows; inactive in encoder, still validated' },
  { key: 'query10', label: 'Query source row 1, feature 0 (query10; includes -0)', min: -4, max: 4, group: 'Query source: two rows; inactive in encoder, still validated' },
  { key: 'query11', label: 'Query source row 1, feature 1 (query11; includes -0)', min: -4, max: 4, group: 'Query source: two rows; inactive in encoder, still validated' },
  { key: 'memory00', label: 'Memory source row 0, feature 0 (memory00; includes -0)', min: -4, max: 4, group: 'Memory source: three rows; inactive in decoder, still validated' },
  { key: 'memory01', label: 'Memory source row 0, feature 1 (memory01; includes -0)', min: -4, max: 4, group: 'Memory source: three rows; inactive in decoder, still validated' },
  { key: 'memory10', label: 'Memory source row 1, feature 0 (memory10; includes -0)', min: -4, max: 4, group: 'Memory source: three rows; inactive in decoder, still validated' },
  { key: 'memory11', label: 'Memory source row 1, feature 1 (memory11; includes -0)', min: -4, max: 4, group: 'Memory source: three rows; inactive in decoder, still validated' },
  { key: 'memory20', label: 'Memory source row 2, feature 0 (memory20; includes -0)', min: -4, max: 4, group: 'Memory source: three rows; inactive in decoder, still validated' },
  { key: 'memory21', label: 'Memory source row 2, feature 1 (memory21; includes -0)', min: -4, max: 4, group: 'Memory source: three rows; inactive in decoder, still validated' },
  { key: 'q', label: 'Query projection gain (q; includes -0)', min: -1, max: 1, group: 'Projection gains: WQ, WK and WV' },
  { key: 'k', label: 'Key projection gain (k; includes -0)', min: -1, max: 1, group: 'Projection gains: WQ, WK and WV' },
  { key: 'v', label: 'Value projection gain (v; includes -0)', min: -1, max: 1, group: 'Projection gains: WQ, WK and WV' },
  { key: 'key0', label: 'Current K/V source key position 0 (key0)', min: 0, max: 1, step: 1, choices: keyChoices, group: 'Key validity: memory in encoder/cross, query in decoder; key2 inactive in decoder' },
  { key: 'key1', label: 'Current K/V source key position 1 (key1)', min: 0, max: 1, step: 1, choices: keyChoices, group: 'Key validity: memory in encoder/cross, query in decoder; key2 inactive in decoder' },
  { key: 'key2', label: 'Current K/V source key position 2 (key2; inactive but validated in decoder)', min: 0, max: 1, step: 1, choices: keyChoices, group: 'Key validity: memory in encoder/cross, query in decoder; key2 inactive in decoder' },
];
const show = (value: number | boolean) => Object.is(value, -0) ? '-0' : String(value);
const tensorAt = (result: DefinedTextResult, suffix: string) => result.tensors.find(record => record.id === `variant_${suffix}`)!;
const words = (result: DefinedTextResult, suffix: string) => tensorAt(result, suffix).values as number[];
const textList = (result: DefinedTextResult, key: string) => result.texts[key] as string[];
const rowText = (values: (number | boolean)[], row: number, width: number) => `[${values.slice(row * width, (row + 1) * width).map(show).join(', ')}]`;

export function exercisesIV60(result: DefinedTextResult): Exercise[] {
  const raw = words(result, 'Raw'), mode = raw[0], Tq = result.outputs.Tq, Tk = result.outputs.Tk;
  const rawDescription = textList(result, 'rawFields').map((key, i) => `${key}=${show(raw[i])}`).join(', ');
  const rows = Array.from({ length: Tq }, (_, i) => `row ${i}: allowed=${rowText(tensorAt(result, 'Allowed').values, i, Tk)}, P=${rowText(words(result, 'Probabilities'), i, Tk)}, O=${rowText(words(result, 'Output'), i, 2)}`).join('; ');
  return [
    { id: 'iv60-cross-origins',
      prompt: 'Fixed default cross-attention worksheet: query R has two rows and memory M has three. Which source supplies Q, K and V?',
      options: ['Q, K and V all come from R because output rows follow queries', 'Q comes from R; K and V come from M', 'Q comes from M; K and V come from R'], answer: 1,
      explanation: 'Q is the query projection of R; K and V are the key and value projections of M. R0 and M0 happen to have equal default numbers, but they remain different sources. Encoder self-attention uses M for all three projections; decoder self-attention uses R for all three. Equal values never merge provenance.' },
    { id: 'iv60-unequal-shapes',
      prompt: 'Fixed default cross-attention worksheet: B=H=1, Tq=2, Tk=3, Dk=Dv=2. After suppressing singleton B/H axes, what are the shapes of QK-transpose, P and output O?',
      options: ['Scores [3,3], P [3,3], O [3,2]: memory decides output length', 'Scores [2,2], P [2,2], O [2,2]: different lengths must be truncated', 'Scores [2,3], P [2,3], O [2,2]: each query mixes three two-feature values'], answer: 2,
      explanation: 'Q [2,2] times K-transpose [2,3] contracts Dk and leaves Tq,Tk=[2,3]. Softmax preserves that grid. P [2,3] times V [3,2] contracts Tk and leaves Tq,Dv=[2,2]. Full stored score/P shapes are [1,1,2,3] and output is [1,1,2,2]. No query is padded or memory row discarded to make lengths equal.' },
    { id: 'iv60-default-decoder-products',
      prompt: 'Fixed DEFAULT decoder worksheet (mode=1, all other DEFAULT_IV60 fields unchanged): row 1 has equal scores, terms [1,1], P=[1/2,1/2], V0=[1,1], V1=[0,1]. What is its output row after the actual weighted products and ordered sums?',
      options: ['[1/2,1]: feature 0 uses (1/2)*1 then (1/2)*0; feature 1 uses (1/2)*1 then (1/2)*1', '[1,1]: add the two value rows without their probabilities', '[1/2,1/2]: return the probability row instead of mixing value features'], answer: 0,
      explanation: 'The default decoder saves weighted products [1/2,1/2] for key0 and [0,1/2] for key1. Its saved partial rows are [1/2,1/2] then [1/2,1]. Each feature starts at +0: ((+0+1/2)+0)=1/2 and ((+0+1/2)+1/2)=1. These are exact default worksheet values, independent of current edits. Probabilities choose how much of each V row enters; they are not the output feature row.' },
    { id: 'iv60-memory-edit-provenance',
      prompt: 'Fixed default worksheets, all key bits valid: change only memory row 2 from [1,1] to [2,1], leaving R and gains fixed. Which prediction respects source provenance in cross and decoder modes?',
      options: ['Cross Q changes because every memory edit changes every projection; decoder gains change too', 'Cross Q stays fixed, memory K2/V2 and the cross mixture change; decoder numerical output stays fixed while its saved raw evidence changes', 'Cross ignores memory key2 because 2>0, so its row0 output cannot change'], answer: 1,
      explanation: 'In cross mode R still supplies Q. The changed memory row supplies K2=[2,1] and V2=[2,3] at unit gains and can change output0 even though key2>query0: there is no cross-stream causal rule. In the decoder worksheet M is inactive, so active Q/K/V/output stay fixed if every raw field remains valid; the captured raw record still changes. In encoder mode memory also supplies Q, so Q2 changes. Numerical output equality is not whole-record equality.' },
    { id: 'iv60-current-whole-root-rule',
      prompt: `Current WHOLE saved root: ${rawDescription}. Saved mode=${result.texts.modeName}; Q source=${result.texts.querySource}; K/V source=${result.texts.keyValueSource}; Tq=${show(Tq)}, Tk=${show(Tk)}. ${rows}. Which source and key-eligibility rule produced this complete record? Use the saved root, independently of the selected trace step.`,
      options: ['Memory supplies Q/K/V; every valid memory key is eligible for every retained memory query (bidirectional encoder)', 'Query supplies Q/K/V; a valid query key j is eligible only when j<=i (causal decoder); key2 is inactive', 'Query supplies Q and memory supplies K/V; every valid memory key is eligible, including j>i (cross-attention without cross causality)'], answer: mode,
      explanation: `The saved raw mode is ${show(mode)} (${result.texts.modeName}), with Q from ${result.texts.querySource} and K/V from ${result.texts.keyValueSource}. The actual mask/P/output rows are ${rows}. ${result.texts.inactivePolicy} Padding excludes keys and retains ALL query rows. An empty allowed row yields FULLY_MASKED_ROW: This query has no allowed keys; no probability distribution exists. It is never repaired by uniform weights. Concrete counterexample: key=(0,1,1) fails decoder row0 because key0 is excluded and future key1 is forbidden; inactive key2 cannot rescue it. In cross mode the same bits leave memory keys1,2 eligible for both query rows, so the sublayer is defined, including query0/key2. The answer follows the whole saved mode and source rule, never controls, assumed defaults, rounded values or the trace cursor.` },
  ];
}

function SavedTable({ label, headers, children }: { label: string; headers: string[]; children: ComponentChildren }) {
  return <div class="table-scroll" tabIndex={0} role="region" aria-label={label}><table><caption>{label}</caption><thead><tr>{headers.map(header => <th scope="col" key={header}>{header}</th>)}</tr></thead><tbody>{children}</tbody></table></div>;
}
function SavedTensor({ record, fields }: { record: TensorRecord; fields?: string[] }) {
  const width = record.shape[record.shape.length - 1];
  return <article data-variant-tensor={record.id}>
    <h4>{record.id}</h4><p>{record.axes.map((axis, i) => `${axis}=${record.shape[i]}`).join(' × ')} · shape [{record.shape.join(',')}] · {record.dtype} · declared display precision {record.precision} · {record.values.length} stored cells</p><p>{record.provenance}</p>
    <SavedTable label={`${record.id}: complete saved storage`} headers={['Outer row (zero-based)', ...Array.from({ length: width }, (_, column) => fields?.[column] ?? `${record.axes[record.axes.length - 1]} ${column}`)]}>
      {Array.from({ length: record.values.length / width }, (_, row) => <tr key={row}><th scope="row">{row}</th>{Array.from({ length: width }, (_, column) => {
        const index = row * width + column;
        return <td key={column} data-variant-cell={`${record.id}:${index}`} data-storage-index={index}>{show(record.values[index])}</td>;
      })}</tr>)}
    </SavedTable>
  </article>;
}
function SavedOperations({ steps, selectedStep }: { steps: StepRecord[]; selectedStep?: StepRecord }) {
  return <>{steps.map(step => <article key={step.id} data-variant-step={step.id} aria-current={selectedStep?.id === step.id ? 'step' : undefined}>
    <h4>{step.id}: {step.label}</h4><p class="equation" aria-label={`Equation: ${step.equation}`}>{step.equation}</p><p>{step.explanation}</p>
    <div class="operation-flow">{(['inputs', 'outputs'] as const).map(side => <div key={side}><h5>Saved {side}</h5><dl>{Object.entries(step[side]).map(([key, value]) => <div key={key}><dt>{key}</dt><dd data-variant-operand={`${step.id}:${side}:${key}`}>{show(value)}</dd></div>)}</dl></div>)}</div>
  </article>)}</>;
}
function VariantView({ result, selectedStep }: { result: DefinedTextResult; selectedStep?: StepRecord }) {
  const v = (suffix: string) => words(result, suffix);
  const Tq = result.outputs.Tq, Tk = result.outputs.Tk;
  const queryRows = Array.from({ length: Tq }, (_, i) => i), keyRows = Array.from({ length: Tk }, (_, j) => j);
  const graphIds = textList(result, 'graphTensorIds'), stages = textList(result, 'graphStages');
  const operation = (id: string) => result.steps.find(step => step.id === id)!;
  return <section class="variant-view" aria-label="IV-60 actual saved attention-sublayer evidence" data-variant-root>
    {selectedStep && <p class="sr-only" role="status" aria-live="polite" aria-atomic="true" data-variant-live-step={selectedStep.id}>Selected saved step {selectedStep.id}. {selectedStep.label}. Equation: {selectedStep.equation}. {selectedStep.explanation} Saved inputs: {Object.entries(selectedStep.inputs).map(([key, value]) => `${key}=${show(value)}`).join('; ')}. Saved outputs: {Object.entries(selectedStep.outputs).map(([key, value]) => `${key}=${show(value)}`).join('; ')}.</p>}
    <h3>{result.texts.modeName}: follow the sources</h3>
    <p data-variant-origins>Q (query projection) uses {result.texts.querySource}; K (key projection) and V (value projection) use {result.texts.keyValueSource}. Tq={show(Tq)} counts retained query rows; Tk={show(Tk)} counts key/value rows. B=1 is one batch and H=1 is one head. D=Dk=Dv=2 counts source, query/key and value features. Output has Tq rows, each with two value features.</p>
    <p data-variant-inactive>{result.texts.inactivePolicy} Inactive fields: {textList(result, 'inactiveFields').join(', ') || 'none'}. All remain editable and validated.</p>
    <p>{result.texts.scopePolicy}</p>
    <h3>Eleven stages from this saved root</h3>
    <ol class="variant-graph" aria-label="Actual mode-aware attention tensor graph" data-variant-graph>
      {stages.map((stage, index) => { const record = result.tensors.find(tensor => tensor.id === graphIds[index])!; return <li key={record.id} data-variant-stage={record.id}><strong>{stage}</strong><br /><code>{record.id}</code> · {record.axes.map((axis, i) => `${axis}=${record.shape[i]}`).join(' × ')} · [{record.shape.join(',')}]<br /><span data-variant-stage-values={record.id}>{record.values.map(show).join(', ')}</span></li>; })}
    </ol>
    <SavedTable label="Both complete raw source streams, including inactive rows" headers={['Raw source', 'Row', 'Saved features', 'Current projection roles']}>
      {(['Query', 'Memory'] as const).flatMap(source => Array.from({ length: tensorAt(result, source).shape[1] }, (_, i) => <tr key={`${source}:${i}`} data-variant-source={`${source}:${i}`}><th scope="row">{source}</th><td>{i}</td><td>{rowText(v(source), i, 2)}</td><td>{[result.texts.querySource === source.toLowerCase() ? 'Q' : '', result.texts.keyValueSource === source.toLowerCase() ? 'K/V' : ''].filter(Boolean).join(' and ') || 'Inactive numerically; still captured and validated'}</td></tr>))}
    </SavedTable>
    <h3>Q, K and V: the actual two-product projections</h3>
    <p>Each row-feature weight matrix maps a two-feature source row to two projected features. WQ=[[q,+0],[q,q]], WK=[[k,+0],[+0,k]], WV=[[v,v],[+0,v]]. Gain entries copy their saved word, including -0; structural zeros are literal +0. Each output uses product0+product1 directly, with no initial +0 or bias. Expand complete storage below to inspect all three weight matrices and source offsets.</p>
    <SavedTable label="Every saved Q/K/V projection coordinate and both products" headers={['Projection', 'Origin', 'Row', 'Feature', 'Raw source offsets', 'Source row', 'Product 0', 'Product 1', 'Direct sum']}>
      {(['Q', 'K', 'V'] as const).flatMap(name => Array.from({ length: tensorAt(result, name).shape[2] }, (_, i) => [0, 1].map(d => {
        const step = operation(`variant_project_${name}_${i}_${d}`), index = 2 * i + d;
        return <tr key={`${name}:${i}:${d}`} data-variant-projection={`${name}:${i}:${d}`}><th scope="row">{name}</th><td>{name === 'Q' ? result.texts.querySource : result.texts.keyValueSource}</td><td>{i}</td><td>{d}</td><td>{show(step.inputs.rawOffset0)}, {show(step.inputs.rawOffset1)}</td><td>[{show(step.inputs.x0)}, {show(step.inputs.x1)}]</td><td>{show(v(`${name}Products`)[2 * index])}</td><td>{show(v(`${name}Products`)[2 * index + 1])}</td><td>{show(v(name)[index])}</td></tr>;
      })))}
    </SavedTable>
    <h3>Every score, its eligibility and stable probability</h3>
    <p>For query i and key j, the two Q/K products are added directly, then divided by the single saved sqrt(2) divisor. Every finite score is computed, including forbidden positions. The Boolean mask decides eligibility for softmax. Each row uses its saved allowed-only maximum, actual exponential terms and Tk-ordered denominator starting at +0. Forbidden terms and probabilities are +0; forbidden shifts and exponential calls do not exist.</p>
    <SavedTable label="Every query/key cell: products, dot, scale, mask and stable softmax" headers={['Query i', 'Key j', 'Score offset', 'Product 0', 'Product 1', 'Dot', 'Divisor', 'Score', 'Allowed', 'Row max', 'Saved shift', 'Exp term', 'Denominator', 'P[i,j]']}>
      {queryRows.flatMap(i => keyRows.map(j => { const index = i * Tk + j, row = operation(`variant_row_${i}`); return <tr key={`${i}:${j}`} data-variant-attention={`${i}:${j}`}><th scope="row">{i}</th><td>{j}</td><td>{index}</td><td>{show(v('ScoreProducts')[2 * index])}</td><td>{show(v('ScoreProducts')[2 * index + 1])}</td><td>{show(v('Dots')[index])}</td><td>{show(v('Divisor')[0])}</td><td>{show(v('Scores')[index])}</td><td>{show(tensorAt(result, 'Allowed').values[index])}</td><td>{show(v('Maxima')[i])}</td><td>{Object.hasOwn(row.outputs, `shifted${j}`) ? show(row.outputs[`shifted${j}`]) : 'Not evaluated: forbidden key'}</td><td>{show(v('Terms')[index])}</td><td>{show(v('Denominators')[i])}</td><td>{show(v('Probabilities')[index])}</td></tr>; }))}
    </SavedTable>
    <p>{result.texts.maskPolicy}</p><p>{result.texts.softmaxPolicy}</p>
    <h3>Every weighted value and running sum</h3>
    <p>P[i,j] multiplies V[j,d] for each value feature d. Each feature accumulator starts at +0 and visits every key in ascending order, including forbidden keys with P=+0. A negative value can produce a saved -0 product. The last saved partial sum becomes output[i,d]; the view copies these words without calculating a new mixture.</p>
    <SavedTable label="Complete i,j,d weighted traversal with saved previous and updated sums" headers={['Query i', 'Key j', 'Feature d', 'Storage offset', 'P[i,j]', 'V[j,d]', 'Previous sum', 'Product', 'Updated partial']}>
      {queryRows.flatMap(i => keyRows.flatMap(j => [0, 1].map(d => { const index = (i * Tk + j) * 2 + d, step = operation(`variant_weighted_${i}_${j}_${d}`); return <tr key={`${i}:${j}:${d}`} data-variant-weighted={`${i}:${j}:${d}`}><th scope="row">{i}</th><td>{j}</td><td>{d}</td><td>{index}</td><td>{show(step.inputs.probability)}</td><td>{show(step.inputs.value)}</td><td>{show(step.inputs.previous)}</td><td>{show(v('WeightedProducts')[index])}</td><td>{show(v('WeightedPartials')[index])}</td></tr>; })))}
    </SavedTable>
    <SavedTable label="Final output for every retained query row" headers={['Query i', 'Q source row', 'P row over Tk keys', 'Saved output [feature 0, feature 1]']}>
      {queryRows.map(i => <tr key={i} data-variant-output={i}><th scope="row">{i}</th><td>{result.texts.querySource} {i}</td><td>{rowText(v('Probabilities'), i, Tk)}</td><td>{rowText(v('Output'), i, 2)}</td></tr>)}
    </SavedTable>
    <details data-variant-storage><summary>All {result.tensors.length} saved tensors: every cell, source marker, offset and native copy</summary>
      <p>Tables group the last named axis into columns and flatten preceding axes into outer rows. Every cell retains its zero-based flat index. Shapes, axes, dtype, declared precision and provenance come from each saved record. Values are round-trip decimal words with -0 explicit and Boolean true/false; declared precision does not round these tables.</p>
      {result.tensors.map(record => <SavedTensor key={record.id} record={record} fields={record.id === 'variant_Raw' ? textList(result, 'rawFields') : record.id === 'variant_NativeArguments' ? textList(result, 'nativeFields') : record.id === 'variant_SourceOrigins' ? textList(result, 'sourceRoles') : record.id.endsWith('Products') && ['variant_QProducts', 'variant_KProducts', 'variant_VProducts'].includes(record.id) ? textList(result, 'projectionProductFields') : record.id === 'variant_ScoreProducts' ? textList(result, 'scoreProductFields') : undefined} />)}
    </details>
    <h3>Ordered native-leaf ledger</h3>
    <SavedTable label="Every actual native occurrence: identity, kind, argument and output" headers={['Occurrence', 'Exact ID', 'Kind', 'Saved argument', 'Saved native output']}>
      {textList(result, 'nativeIds').map((id, index) => <tr key={id} data-variant-native={id}><th scope="row">{index}</th><td>{id}</td><td>{textList(result, 'nativeKinds')[index]}</td><td>{show(v('NativeArguments')[2 * index])}</td><td>{show(v('NativeArguments')[2 * index + 1])}</td></tr>)}
    </SavedTable>
    <p>{result.texts.nativePolicy}</p>
    <details data-variant-operations><summary>Complete saved operation text fallback: all {result.steps.length} frames in trace order</summary><SavedOperations steps={result.steps} selectedStep={selectedStep} /></details>
    <details data-variant-counts><summary>Saved primary counts and complete numerical policies</summary>
      <SavedTable label="Thirteen saved primary mode, source, shape and graph counts" headers={['Output key', 'Saved value']}>
        {Object.entries(result.outputs).slice(0, 13).map(([key, value]) => <tr key={key} data-variant-count={key}><th scope="row">{key}</th><td>{show(value)}</td></tr>)}
      </SavedTable>
      <p>{result.texts.sourcePolicy}</p><p>{result.texts.arithmeticPolicy}</p><p>{result.texts.wordPolicy}</p><p>{result.texts.storagePolicy}</p><p>{result.texts.tracePolicy}</p><p>{result.texts.summaryPolicy}</p><p>{result.texts.validationPolicy}</p>
    </details>
    <p>All {result.tensors.length} tensors above, every native occurrence and every saved frame read this same complete root. The house inspector below also retains all scalar outputs and aliases, all text metadata, and complete tensor storage. The selected trace step changes the explanation; it does not change this whole-root evidence or the current question's answer.</p>
  </section>;
}

export default function IV60Lab() {
  return <TextLessonLab id="IV-60" title="Encoder, Decoder and Cross-Attention Variants" initial={{ ...DEFAULT_IV60 }}
    textControls={[]} controls={iv60Controls} derive={deriveIV60} exercises={exercisesIV60}
    intro={<><p>Compare one hand-set attention sublayer in three modes. Start in cross-attention: two query rows ask for a mixture of three memory value rows. Change the mode to compare encoder memory self-attention and causal decoder query self-attention. Open a source group to edit its coordinates, a gain group to change projections, or key validity to exclude keys. The graph, tables, trace and questions share one saved calculation.</p><p>All ten source coordinates accept finite numbers in [-4,4]; q/k/v gains accept [-1,1], including -0. Mode and the three key bits use native menus. Every field remains editable and validated in every mode, including inactive query fields in encoder and inactive memory/key2 in decoder. Key bits refer to the current K/V source. Padding retains query rows; an empty allowed row is unavailable.</p><p>An empty, unfinished, nonfinite or out-of-range draft withholds all computed views, evidence and questions. Fix every draft or choose Reset example, which restores the default cross case. Editing, reset and trace selection clear graded answers. Opening a disclosure preserves them.</p></>}
    projection={(result, selectedStep) => <VariantView result={result} selectedStep={selectedStep} />}>
    <style>{`.lesson-lab[data-lesson="IV-60"]{min-width:0}.lesson-lab[data-lesson="IV-60"] .lab-controls label{min-width:0}.lesson-lab[data-lesson="IV-60"] .lab-controls input,.lesson-lab[data-lesson="IV-60"] .lab-controls select{width:100%;min-width:0}.lesson-lab[data-lesson="IV-60"] .equation{white-space:pre-wrap;overflow-wrap:anywhere}.lesson-lab[data-lesson="IV-60"] .numeric-summary{grid-template-columns:repeat(auto-fit,minmax(min(100%,12rem),1fr))}.lesson-lab[data-lesson="IV-60"] .numeric-summary output{overflow-wrap:anywhere}.variant-view{min-width:0}.variant-view h3{margin-top:2rem}.variant-view article{border-top:1px solid var(--line);padding-block:.75rem}.variant-view caption{text-align:left;padding:.6rem;font-weight:650;color:var(--teal)}.variant-view th,.variant-view td{vertical-align:top}.variant-view th,.variant-view p,.variant-view dd{overflow-wrap:anywhere}.variant-view .operation-flow{grid-template-columns:repeat(2,minmax(0,1fr));align-items:start}.variant-view .operation-flow dl>div{flex-wrap:wrap}.variant-view [aria-current=step]{border-left:3px solid var(--teal);padding-left:.65rem}.variant-view .variant-graph{padding-left:1.5rem}.variant-view .variant-graph li{border-left:2px solid var(--teal);padding:.6rem .8rem;margin-block:.5rem;overflow-wrap:anywhere}.variant-view .table-scroll:focus-visible{outline:3px solid var(--focus);outline-offset:3px}@media(max-width:540px){.variant-view .operation-flow{grid-template-columns:1fr}.lesson-lab[data-lesson="IV-60"] .lab-controls{grid-template-columns:1fr}}@media(prefers-reduced-motion:reduce){.lesson-lab[data-lesson="IV-60"] *{animation:none;transition:none;scroll-behavior:auto}}`}</style>
    <p>Exactly five corrective questions use stated default worksheets or the current WHOLE saved root. Focus a table region to scroll with the keyboard; menus, number inputs, trace controls, disclosures and reset use native keyboard controls. This toy computes one attention sublayer with hand-set weights; it performs no training, generation or complete encoder/decoder block.</p>
  </TextLessonLab>;
}
