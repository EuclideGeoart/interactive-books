import type { ComponentChildren } from 'preact';
import type { StepRecord, TensorRecord } from '../../platform/numerics';
import type { Exercise, NumericControl } from '../../ui/LessonLab';
import TextLessonLab from '../p09/TextLessonLab';
import type { DefinedTextResult } from '../p09/model/text';
import { DEFAULT_IV59, deriveIV59 } from './model/iv59';

const tokenChoices = [
  { value: 97, label: 'a — ID 97' },
  { value: 98, label: 'b — ID 98' },
  { value: 512, label: 'EOS — ID 512 (observed input)' },
];
export const iv59Controls: NumericControl[] = [
  { key: 'token0', label: 'Observed token at position 0 (token0)', min: 97, max: 512, step: 1, choices: tokenChoices },
  { key: 'token1', label: 'Observed token at position 1 (token1)', min: 97, max: 512, step: 1, choices: tokenChoices },
  { key: 'positionScale', label: 'Position 1, feature 1 addition (positionScale; includes -0)', min: 0, max: 1 },
  { key: 'q1', label: 'Block 1 query gain (q1; includes -0)', min: -1, max: 1, group: 'Block 1 gains' },
  { key: 'k1', label: 'Block 1 key gain (k1; includes -0)', min: -1, max: 1, group: 'Block 1 gains' },
  { key: 'v1', label: 'Block 1 value gain (v1; includes -0)', min: -1, max: 1, group: 'Block 1 gains' },
  { key: 'o1', label: 'Block 1 attention output gain (o1; includes -0)', min: -1, max: 1, group: 'Block 1 gains' },
  { key: 'f1', label: 'Block 1 FFN output gain (f1; includes -0)', min: -1, max: 1, group: 'Block 1 gains' },
  { key: 'q2', label: 'Block 2 query gain (q2; includes -0)', min: -1, max: 1, group: 'Block 2 gains' },
  { key: 'k2', label: 'Block 2 key gain (k2; includes -0)', min: -1, max: 1, group: 'Block 2 gains' },
  { key: 'v2', label: 'Block 2 value gain (v2; includes -0)', min: -1, max: 1, group: 'Block 2 gains' },
  { key: 'o2', label: 'Block 2 attention output gain (o2; includes -0)', min: -1, max: 1, group: 'Block 2 gains' },
  { key: 'f2', label: 'Block 2 FFN output gain (f2; includes -0)', min: -1, max: 1, group: 'Block 2 gains' },
  { key: 'biasA', label: 'Readout bias for a / ID 97 (biasA; includes -0)', min: -2, max: 2, group: 'Three-class readout biases' },
  { key: 'biasB', label: 'Readout bias for b / ID 98 (biasB; includes -0)', min: -2, max: 2, group: 'Three-class readout biases' },
  { key: 'biasEOS', label: 'Readout bias for EOS / ID 512 (biasEOS; includes -0)', min: -2, max: 2, group: 'Three-class readout biases' },
];
const show = (value: number | boolean) => Object.is(value, -0) ? '-0' : String(value);
const tensorAt = (result: DefinedTextResult, id: string) => result.tensors.find(record => record.id === id)!;
const values = (result: DefinedTextResult, id: string) => tensorAt(result, id).values as number[];
const textList = (result: DefinedTextResult, key: string) => result.texts[key] as string[];
const rowText = (words: (number | boolean)[], row: number, width: number) => `[${words.slice(row * width, row * width + width).map(show).join(', ')}]`;

export function exercisesIV59(result: DefinedTextResult): Exercise[] {
  const ids = values(result, 'decoder_VocabularyIds'), logits = values(result, 'decoder_Logits');
  const probabilities = values(result, 'decoder_Probabilities'), selectedIds = values(result, 'decoder_ArgmaxIds');
  const wholeArgmaxId = selectedIds[1], answer = ids.indexOf(wholeArgmaxId);
  const raw = values(result, 'decoder_Raw');
  const rawDescription = textList(result, 'rawFields').map((key, i) => `${key}=${show(raw[i])}`).join(', ');
  return [
    { id: 'iv59-feature-handoff',
      prompt: 'What actually enters block 2 in this two-block decoder, including when both observed IDs are 97?',
      options: ['The original token IDs, looked up again in E', 'The actual Y1 per-position feature rows produced by block 1', 'The output head’s predicted token ID, embedded as a new input'], answer: 1,
      explanation: 'Block 2 consumes decoder_block1_Output, the actual Y1 feature words at each position. Looking up the original IDs again would discard contextual features and merge the embedding rows for repeated a. The output head runs after block 2; its recommendation is not fed back or appended in this forward calculation.' },
    { id: 'iv59-position-arithmetic',
      prompt: 'Fixed case: token0=token1=97 (a), E(a)=[1,0], P0=[0,0], P1=[0,1/2]. What is feature coordinate 1 of the positioned input X0 at position 1, before either block?',
      options: ['1/2, from embedding value 0 plus position value 1/2 at feature coordinate 1', '97, because the token ID is the feature value', '0, because repeated token IDs must have identical positioned rows'], answer: 0,
      explanation: 'At position 1, feature coordinate 1 is E(a)[1]+P1[1]=0+1/2=1/2, so X0 rows are [1,0] and [1,1/2]. Here 0 and 1/2 are values at feature coordinate 1, not coordinate indices. ID 97 selects a row; its magnitude is not a feature. Repeated IDs share the lookup row, while the explicitly added position rows can differ. This is a fully stated fixed case, independent of current edits.' },
    { id: 'iv59-hidden-width-three',
      prompt: 'For B=1, T=2 and D=2, W1 has shape [2,3] and W2 has shape [3,2]. What shape does the actual FFN hidden activation tensor have?',
      options: ['[1,2,2], because a residual must keep width 2 at every internal operation', '[1,3,2], because hidden coordinates replace the sequence axis', '[1,2,3], with all three hidden coordinates computed at each position'], answer: 2,
      explanation: 'W1 maps each two-feature row to three hidden coordinates: B,T,HiddenFeature=[1,2,3]. ReLU keeps that shape, including the computed zero third coordinate. W2 maps the three coordinates back to D=2 before the residual addition. The residual width does not constrain the hidden width, and T still counts the same two observed positions.' },
    { id: 'iv59-future-row-causality',
      prompt: 'Hold all gains, biases, positionScale and token0 fixed. If only token1 changes, can the final logits at position 0 change in this toy?',
      options: ['Yes: computing the future QK score automatically lets position 0 use key 1', 'No: both causal blocks exclude key 1 from row 0’s mixture, and norms/FFNs operate per position', 'Yes: the shared readout biases change when token1 changes'], answer: 1,
      explanation: 'Row 0 allows only key 0 in both blocks. The future score for query 0/key 1 is computed and inspectable, but its mask is false and its probability is exact +0; it cannot contribute future values. Normalization, FFNs, residuals and readout are per position. The shared biases remain fixed in the question. Position 1’s logits and the last-row recommendation can change; position 0’s final logits cannot.' },
    { id: 'iv59-current-whole-root',
      prompt: `Current WHOLE saved root: ${rawDescription}. Class order is [97,98,512]. Position 0 logits=${rowText(logits, 0, 3)}, probabilities=${rowText(probabilities, 0, 3)}; position 1 logits=${rowText(logits, 1, 3)}, probabilities=${rowText(probabilities, 1, 3)}. Which public token ID supplies the next-token recommendation from the LAST observed row? Use exact saved logits and the smallest-ID exact-tie rule, independently of the selected trace step.`,
      options: ['ID 97 (a), selected from the last observed row', 'ID 98 (b), selected from the last observed row', 'ID 512 (EOS), selected from the last observed row'], answer,
      explanation: `The saved position-1 selection is decoder_ArgmaxIds[1]=${show(wholeArgmaxId)}, matching outputs.nextTokenId=${show(result.outputs.nextTokenId)}. The producer scans actual last-row logits ${rowText(logits, 1, 3)} in ascending class-ID order [97,98,512] and replaces the winner only on strict greater, retaining the smallest public ID on exact ties. Its saved selected class index is ${show(values(result, 'decoder_ArgmaxIndices')[1])}; the unchanged selected probability is ${show(result.outputs.nextTokenProbability)}. Position 0 saves ID ${show(selectedIds[0])} but does not supply this recommendation. Each of the three answer branches corresponds to that saved last-row ID; rounded probabilities, assumed defaults and the trace cursor never determine grading. An observed EOS is an explicit input row, and recommending EOS here does not append a token or implement stopping.` },
  ];
}

function SavedTable({ label, headers, children }: { label: string; headers: string[]; children: ComponentChildren }) {
  return <div class="table-scroll" tabIndex={0} role="region" aria-label={label}><table><caption>{label}</caption><thead><tr>{headers.map(header => <th scope="col" key={header}>{header}</th>)}</tr></thead><tbody>{children}</tbody></table></div>;
}
function SavedTensor({ record, fields }: { record: TensorRecord; fields?: string[] }) {
  const width = record.shape[record.shape.length - 1];
  return <article data-decoder-tensor={record.id}>
    <h4>{record.id}</h4>
    <p>{record.axes.map((axis, i) => `${axis}=${record.shape[i]}`).join(' × ')} · shape [{record.shape.join(',')}] · {record.dtype} · declared display precision {record.precision} · {record.values.length} stored cells</p>
    <p>{record.provenance}</p>
    <SavedTable label={`${record.id}: complete saved storage`} headers={['Outer row (zero-based)', ...Array.from({ length: width }, (_, column) => fields?.[column] ?? `${record.axes[record.axes.length - 1]} ${column}`)]}>
      {Array.from({ length: record.values.length / width }, (_, row) => <tr key={row}><th scope="row">{row}</th>{Array.from({ length: width }, (_, column) => {
        const index = row * width + column;
        return <td key={column} data-decoder-cell={`${record.id}:${index}`} data-storage-index={index}>{show(record.values[index])}</td>;
      })}</tr>)}
    </SavedTable>
  </article>;
}
function SavedOperations({ steps, selectedStep }: { steps: StepRecord[]; selectedStep?: StepRecord }) {
  return <>{steps.map(step => <article key={step.id} data-decoder-step={step.id} aria-current={selectedStep?.id === step.id ? 'step' : undefined}>
    <h4>{step.id}: {step.label}</h4><p class="equation" aria-label={`Equation: ${step.equation}`}>{step.equation}</p><p>{step.explanation}</p>
    <div class="operation-flow">{(['inputs', 'outputs'] as const).map(side => <div key={side}><h5>Saved {side}</h5><dl>{Object.entries(step[side]).map(([key, value]) => <div key={key}><dt>{key}</dt><dd data-decoder-operand={`${step.id}:${side}:${key}`}>{show(value)}</dd></div>)}</dl></div>)}</div>
  </article>)}</>;
}
function BlockView({ result, block }: { result: DefinedTextResult; block: 'decoder_block1' | 'decoder_block2' }) {
  const v = (suffix: string) => values(result, `${block}_${suffix}`);
  const featureRows = [
    ['Input features', 'Features', 2], ['First LayerNorm output', 'n1_Output', 2],
    ['Attention branch after WO', 'attn_Y', 2], ['First residual R1', 'R1', 2],
    ['Second LayerNorm output', 'n2_Output', 2], ['Hidden affine values', 'ffn_Z', 3],
    ['Hidden ReLU activations', 'ffn_Hidden', 3], ['FFN output branch', 'ffn_F', 2], ['Second residual / block output', 'Output', 2],
  ] as const;
  return <section data-decoder-block={block} aria-label={`${block} actual saved evidence`}>
    <h3>{block === 'decoder_block1' ? 'Block 1: X0 → Y1' : 'Block 2: actual Y1 → Y2'}</h3>
    <p>Both pre-norm blocks compute the same sequence with separate gains. A residual adds a branch to its unchanged input row. Each LayerNorm uses that position’s two features, population variance, epsilon 1/4, gamma=[1,1] and beta=[0,0]. FFN means feed-forward network; its hidden width is three, and ReLU keeps positive values and maps nonpositive values to zero.</p>
    <SavedTable label={`${block}: both per-position feature paths`} headers={['Saved boundary', 'Position 0', 'Position 1']}>
      {featureRows.map(([label, suffix, width]) => <tr key={suffix} data-decoder-boundary={`${block}_${suffix}`}><th scope="row">{label} · {suffix}</th><td>{rowText(v(suffix), 0, width)}</td><td>{rowText(v(suffix), 1, width)}</td></tr>)}
    </SavedTable>
    <SavedTable label={`${block}: every causal score, mask and attention probability`} headers={['Query position', 'Key position', 'QK dot product', 'Scaled score', 'Allowed', 'Saved attention logit', 'Attention probability']}>
      {[0, 1].flatMap(query => [0, 1].map(key => {
        const index = 2 * query + key;
        return <tr key={`${query}:${key}`} data-decoder-attention={`${block}:${query}:${key}`}><th scope="row">{query}</th><td>{key}</td><td>{show(v('attn_raw')[index])}</td><td>{show(v('attn_scores')[index])}</td><td>{show(tensorAt(result, `${block}_attn_allowed`).values[index])}</td><td>{show(v('attn_logits')[index])}</td><td>{show(v('attn_probabilities')[index])}</td></tr>;
      }))}
    </SavedTable>
    <p>Q, K and V are the query, key and value projections. Query i can use key j only when j≤i. The forbidden future score is still calculated; its mask is false, its exponential is omitted and its probability is exact +0. The tables below retain all expanded WQ/WK/WV/WO, Q/K/V copies, weighted values and both norm statistic rows. W1=[2,3] and W2=[3,2] retain the third hidden coordinate even when it is zero. Zero gains never bypass these operations.</p>
    <details data-decoder-block-storage={block}><summary>All {result.tensors.filter(record => record.id.startsWith(`${block}_`)).length} saved tensors for this block: complete matrices, norms, width-three FFN and native copies</summary>
      {result.tensors.filter(record => record.id.startsWith(`${block}_`)).map(record => <SavedTensor key={record.id} record={record} fields={record.id.endsWith('_Statistics') ? textList(result, 'normStatisticFields') : record.id.endsWith('_NativeArguments') ? textList(result, 'nativeFields') : record.id.endsWith('_Gains') ? textList(result, 'gainFields') : undefined} />)}
    </details>
  </section>;
}
function DecoderView({ result, selectedStep }: { result: DefinedTextResult; selectedStep?: StepRecord }) {
  const v = (suffix: string) => values(result, `decoder_${suffix}`);
  const graphIds = textList(result, 'graphTensorIds'), stages = textList(result, 'graphStages');
  const ids = v('VocabularyIds'), labels = textList(result, 'vocabularyLabels');
  const rootTensors = result.tensors.filter(record => !record.id.startsWith('decoder_block1_') && !record.id.startsWith('decoder_block2_'));
  return <section class="decoder-view" aria-label="IV-59 actual two-block decoder evidence" data-decoder-root>
    <style>{`.decoder-view{min-width:0}.decoder-view h3{margin-top:2rem}.decoder-view article{border-top:1px solid var(--line);padding-block:.75rem}.decoder-view caption{text-align:left;padding:.6rem;font-weight:650;color:var(--teal)}.decoder-view th,.decoder-view td{vertical-align:top}.decoder-view th,.decoder-view p,.decoder-view dd,.decoder-view .equation{overflow-wrap:anywhere}.decoder-view .operation-flow{grid-template-columns:repeat(2,minmax(0,1fr));align-items:start}.decoder-view .operation-flow dl>div{flex-wrap:wrap}.decoder-view [aria-current=step]{border-left:3px solid var(--teal);padding-left:.65rem}.decoder-view .decoder-graph{padding-left:1.5rem}.decoder-view .decoder-graph li{border-left:2px solid var(--teal);padding:.6rem .8rem;margin-block:.5rem;overflow-wrap:anywhere}.decoder-view .table-scroll:focus-visible{outline:3px solid var(--focus);outline-offset:3px}.lesson-lab[data-lesson="IV-59"] .lab-controls label{min-width:0}.lesson-lab[data-lesson="IV-59"] .lab-controls input,.lesson-lab[data-lesson="IV-59"] .lab-controls select{width:100%;min-width:0}.lesson-lab[data-lesson="IV-59"] .equation{white-space:pre-wrap;overflow-wrap:anywhere}.lesson-lab[data-lesson="IV-59"] .numeric-summary{grid-template-columns:repeat(auto-fit,minmax(min(100%,12rem),1fr))}.lesson-lab[data-lesson="IV-59"] .numeric-summary output{overflow-wrap:anywhere}@media(max-width:540px){.decoder-view .operation-flow{grid-template-columns:1fr}.lesson-lab[data-lesson="IV-59"] .lab-controls{grid-template-columns:1fr}}@media(prefers-reduced-motion:reduce){.lesson-lab[data-lesson="IV-59"] *{animation:none;transition:none;scroll-behavior:auto}}`}</style>
    {selectedStep && <p class="sr-only" role="status" aria-live="polite" aria-atomic="true" data-decoder-live-step={selectedStep.id}>Selected saved step {selectedStep.id}. {selectedStep.label}. Equation: {selectedStep.equation}. {selectedStep.explanation} Saved inputs: {Object.entries(selectedStep.inputs).map(([key, value]) => `${key}=${show(value)}`).join('; ')}. Saved outputs: {Object.entries(selectedStep.outputs).map(([key, value]) => `${key}=${show(value)}`).join('; ')}.</p>}
    <h3>Eight stages from the same saved root</h3>
    <p>B=1 is the batch count; T=2 counts observed positions; D=2 counts features; H=1 is the attention head count. Each head uses Dk=Dv=2 query/key and value coordinates. The class axis has three entries in ascending public-ID order. This diagram follows the actual toy tensors; two blocks are two levels of feature computation.</p>
    <ol class="decoder-graph" aria-label="Actual decoder tensor graph" data-decoder-graph>
      {stages.map((stage, index) => { const record = tensorAt(result, graphIds[index]); return <li key={record.id} data-decoder-stage={record.id}><strong>{stage}</strong><br /><code>{record.id}</code> · [{record.shape.join(',')}]<br /><span data-decoder-stage-values={record.id}>{record.values.map(show).join(', ')}</span></li>; })}
    </ol>
    <SavedTable label="Lookup once, then add the actual absolute position row" headers={['Observed position', 'Public ID', 'Embedding row', 'Position row', 'X0 = embedding + position']}>
      {[0, 1].map(position => <tr key={position} data-decoder-position={position}><th scope="row">{position}</th><td>{show(v('TokenIds')[position])}</td><td>{rowText(v('Embeddings'), position, 2)}</td><td>{rowText(v('Positions'), position, 2)}</td><td>{rowText(v('Features'), position, 2)}</td></tr>)}
    </SavedTable>
    <p>Token IDs select E rows: a=97, b=98 and EOS=512. An observed EOS uses its explicit [0,0] embedding; it does not trigger generation stopping. This toy adds absolute positions, unlike IV-43’s RoPE. Repeated IDs share an embedding lookup, while their positioned and contextual features can differ.</p>
    <BlockView result={result} block="decoder_block1" />
    <SavedTable label="Actual Y1 handoff: block 1 output and block 2 input" headers={['Position', 'Y1 = block 1 output', 'Actual block 2 captured features']}>
      {[0, 1].map(position => <tr key={position} data-decoder-handoff={position}><th scope="row">{position}</th><td>{rowText(v('block1_Output'), position, 2)}</td><td>{rowText(v('block2_Features'), position, 2)}</td></tr>)}
    </SavedTable>
    <p>Block 2 receives these actual Y1 words at each position. It does not look up the IDs again or consume predicted IDs or logits.</p>
    <BlockView result={result} block="decoder_block2" />
    <h3>All three classes at both positions</h3>
    <p>The hand-set readout U has shape [D,Vocab]=[2,3]. Each class uses two feature products, their sum and its bias last. Stable softmax shifts by that row’s saved maximum, exponentiates, adds three terms in order starting from +0, then divides by the saved denominator. The winner comes from the actual logits; equal logits retain the smallest public ID.</p>
    <SavedTable label="Every saved readout coordinate and class probability" headers={['Position', 'Public class', 'Product 0', 'Product 1', 'Saved sum', 'Bias', 'Logit', 'Shifted logit', 'Exp term', 'Final denominator', 'Probability']}>
      {[0, 1].flatMap(position => ids.map((id, c) => { const index = 3 * position + c; return <tr key={`${position}:${id}`} data-decoder-readout={`${position}:${id}`}><th scope="row">{position}</th><td>{labels[c]} / {show(id)}</td><td>{show(v('Readout')[4 * index])}</td><td>{show(v('Readout')[4 * index + 1])}</td><td>{show(v('Readout')[4 * index + 2])}</td><td>{show(v('Bias')[c])}</td><td>{show(v('Logits')[index])}</td><td>{show(v('ClassShifted')[index])}</td><td>{show(v('ClassTerms')[index])}</td><td>{show(v('ClassDenominators')[position])}</td><td>{show(v('Probabilities')[index])}</td></tr>; }))}
    </SavedTable>
    <SavedTable label="Both saved selections; only the last row supplies the recommendation" headers={['Observed position', 'Class index', 'Selected public ID', 'Selected probability', 'Role']}>
      {[0, 1].map(position => <tr key={position} data-decoder-selection={position}><th scope="row">{position}</th><td>{show(v('ArgmaxIndices')[position])}</td><td>{show(v('ArgmaxIds')[position])}</td><td>{show(v('SelectedProbabilities')[position])}</td><td>{position === 1 ? 'Last observed row: next-token recommendation' : 'Inspectable earlier-row prediction'}</td></tr>)}
    </SavedTable>
    <p data-decoder-recommendation>Current whole-root nextTokenId={show(result.outputs.nextTokenId)}; nextTokenProbability={show(result.outputs.nextTokenProbability)}. No token is appended. The trace cursor selects an explanation; it does not change this complete-root result or the fifth question’s answer.</p>
    <details data-decoder-root-storage><summary>All {rootTensors.length} remaining root tensors: raw16, E, positions, U, biases, both class rows and native copies</summary>
      <p>Every storage table groups the last named axis into columns; outer rows flatten the preceding axes in row-major order. A cell’s zero-based flat storage index is retained in its selector. Values use round-trip decimal text, with -0 explicit and booleans true/false. Declared precision is metadata; these tables do not round to it.</p>
      {rootTensors.map(record => <SavedTensor key={record.id} record={record} fields={record.id === 'decoder_Raw' ? textList(result, 'rawFields') : record.id === 'decoder_NativeArguments' ? textList(result, 'nativeFields') : undefined} />)}
    </details>
    <h3>Ordered native-leaf ledger</h3>
    <SavedTable label="All saved native occurrences: identity, kind, argument and actual output" headers={['Occurrence', 'Exact ID', 'Kind', 'Saved argument', 'Saved output']}>
      {textList(result, 'nativeIds').map((id, index) => <tr key={id} data-decoder-native={id}><th scope="row">{index}</th><td>{id}</td><td>{textList(result, 'nativeKinds')[index]}</td><td>{show(v('NativeArguments')[2 * index])}</td><td>{show(v('NativeArguments')[2 * index + 1])}</td></tr>)}
    </SavedTable>
    <p>{result.texts.nativePolicy}</p><p>{result.texts.nativeAdmissionPolicy}</p>
    <details data-decoder-operations><summary>Complete saved operation text fallback: all {result.steps.length} frames in trace order</summary><SavedOperations steps={result.steps} selectedStep={selectedStep} /></details>
    <details data-decoder-counts><summary>Saved source counts, input policy and numerical limits</summary>
      <SavedTable label="Twelve saved primary root outputs" headers={['Output key', 'Saved value']}>
        {Object.entries(result.outputs).slice(0, 12).map(([key, value]) => <tr key={key} data-decoder-count={key}><th scope="row">{key}</th><td>{show(value)}</td></tr>)}
      </SavedTable>
      <p>{result.texts.inputPolicy}</p><p>{result.texts.numericPolicy}</p><p>{result.texts.tracePolicy}</p><p>{result.texts.summaryPolicy}</p><p>{result.texts.limitsPolicy}</p><p>{result.texts.provenance}</p><p>{result.texts.validationPolicy}</p>
    </details>
    <p>The two block storage sections and remaining root section expose all {result.tensors.length} saved tensors. The house inspector below also exposes every scalar alias, all text metadata and each tensor. Each table, graph value, native row and frame reads this same saved root; no view performs model arithmetic.</p>
  </section>;
}

export default function IV59Lab() {
  return <TextLessonLab id="IV-59" title="Decoder-Only Transformer Anatomy" initial={{ ...DEFAULT_IV59 }}
    textControls={[]} controls={iv59Controls} derive={deriveIV59} exercises={exercisesIV59}
    intro={<><p>Follow two observed token IDs through an embedding lookup, absolute position addition, two distinct causal blocks and a three-class readout. Edit a token or position value first; expand each gain or bias group to change the hand-set toy parameters. The same actual saved calculation supplies the graph, tables, selected operation and five graded questions.</p><p>The two token menus admit only a / 97, b / 98 and observed EOS / 512. positionScale accepts finite numbers in [0,1], all ten gains in [-1,1], and all three biases in [-2,2]. All fourteen numeric operands admit -0 and preserve its saved sign. An invalid, out-of-range or unfinished draft keeps the last valid input state internally while withholding all computed results, trace, evidence and questions. Fix it or use Reset example. Reset restores the declared default; editing, reset and trace selection clear answers.</p></>}
    projection={(result, selectedStep) => <DecoderView result={result} selectedStep={selectedStep} />}>
    <p>Exactly five corrective questions use fully stated fixed cases or the current whole root. Expand storage or operation details without changing grades. Focus a table region to scroll it with the keyboard; token menus, numeric fields, trace controls, details and reset use native keyboard controls. This authored forward-only toy performs no training, sampling or token appending.</p>
  </TextLessonLab>;
}
