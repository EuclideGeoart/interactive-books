import type { ComponentChildren } from 'preact';
import type { StepRecord, TensorRecord } from '../../platform/numerics';
import type { Exercise, NumericControl } from '../../ui/LessonLab';
import TextLessonLab from '../p09/TextLessonLab';
import type { DefinedTextResult } from '../p09/model/text';
import { DEFAULT_IV66, deriveIV66 } from './model/iv66';

export const iv66Controls: NumericControl[] = [
  { key: 'merges', label: 'BPE merge budget (merges)', min: 0, max: 2, step: 1 },
  { key: 'outputs', label: 'Requested decisions (outputs)', min: 1, max: 2, step: 1 },
  { key: 'positionScale', label: 'Absolute position scale (positionScale)', min: 0, max: 1 },
  { key: 'q1', label: 'Block 1 query gain (q1)', min: -1, max: 1 },
  { key: 'k1', label: 'Block 1 key gain (k1)', min: -1, max: 1 },
  { key: 'v1', label: 'Block 1 value gain (v1)', min: -1, max: 1 },
  { key: 'o1', label: 'Block 1 attention-output gain (o1)', min: -1, max: 1 },
  { key: 'f1', label: 'Block 1 FFN-output gain (f1)', min: -1, max: 1 },
  { key: 'q2', label: 'Block 2 query gain (q2)', min: -1, max: 1 },
  { key: 'k2', label: 'Block 2 key gain (k2)', min: -1, max: 1 },
  { key: 'v2', label: 'Block 2 value gain (v2)', min: -1, max: 1 },
  { key: 'o2', label: 'Block 2 attention-output gain (o2)', min: -1, max: 1 },
  { key: 'f2', label: 'Block 2 FFN-output gain (f2)', min: -1, max: 1 },
  { key: 'biasA', label: 'Public ID 97 bias (biasA)', min: -2, max: 2 },
  { key: 'biasB', label: 'Public ID 98 bias (biasB)', min: -2, max: 2 },
  { key: 'biasAB', label: 'Public ID 256 bias (biasAB)', min: -2, max: 2 },
  { key: 'biasABAB', label: 'Public ID 257 bias, even when inactive (biasABAB)', min: -2, max: 2 },
  { key: 'biasEOS', label: 'Public ID 512 EOS bias (biasEOS)', min: -2, max: 2 },
];
const show = (value: unknown) => Object.is(value, -0) ? '-0' : String(value);
const list = (result: DefinedTextResult, key: string) => result.texts[key] as string[];
function stored(result: DefinedTextResult, id: string): TensorRecord {
  const record = result.tensors.find(item => item.id === id);
  if (!record) throw new Error(`IV66 saved tensor missing: ${id}`);
  return record;
}
const vector = (record: TensorRecord) => `[${record.values.map(show).join(', ')}]`;
const ids = (result: DefinedTextResult, suffix: string) => vector(stored(result, `capstone_${suffix}`));
const operands = (values: Record<string, number>) => Object.entries(values).map(([key, value]) => `${key}=${show(value)}`).join('; ');
const selections = (result: DefinedTextResult) => result.steps.filter(step => /^capstone_forward[01]_select$/.test(step.id));
function rawInputs(result: DefinedTextResult): string {
  const raw = stored(result, 'capstone_Raw').values;
  return `text=${JSON.stringify(result.texts.input)}; ${list(result, 'rawNumericFields').map((key, index) => `${key}=${show(raw[index])}`).join('; ')}`;
}
const summaryText = (result: DefinedTextResult) => list(result, 'summaryFields').map(key => `${key}=${show(result.outputs[key])}`).join('; ');
function wholeEvidence(result: DefinedTextResult): string {
  return `Raw19: ${rawInputs(result)}. Prompt IDs ${ids(result, 'tokenizer_TargetIDs')}; logical IDs ${ids(result, 'LogicalIds')}; selected IDs ${ids(result, 'SelectedIds')}; decoded bytes ${ids(result, 'DecodedBytes')}; decoded text ${JSON.stringify(result.texts.decoded)}; stopReason=${result.texts.stopReason}. Complete saved summary: ${summaryText(result)}. ${selections(result).map(step => `${step.id}: candidates ${operands(step.inputs)}; selected ${operands(step.outputs)}`).join('. ')}.`;
}

export function exercisesIV66(result: DefinedTextResult): Exercise[] {
  const { eos, budgetReached, decisions } = result.outputs;
  const answer = eos === 1 && budgetReached === 0 && (decisions === 1 || decisions === 2) ? 0 : eos === 0 && budgetReached === 1 && decisions === 1 ? 1 : eos === 0 && budgetReached === 1 && decisions === 2 ? 2 : -1;
  if (answer < 0) throw new Error('IV66 saved stop flags do not describe a supported whole-run answer.');
  const current = wholeEvidence(result);
  return [
    { id: 'iv66-id-row', prompt: "In the fixed ascending table [97,98,256,257,512], what is EOS 512's zero-based row, and is 257 active with one merge?",
      options: ['Row 4; 257 is inactive.', 'Row 512; 257 is active because it has a logit.', 'Row 2; EOS is an ordinary byte.'], answer: 0,
      explanation: 'Public IDs name pieces; their values are not storage offsets. The fixed table places 512 in row 4. Rule 257 requires the second merge, so one merge leaves it inactive even though its real logit is computed. EOS is a control ID with no bytes.' },
    { id: 'iv66-bpe', prompt: 'For prompt ab, corpus abab and exactly one merge, which reversible path is correct (prompt EOS off)?',
      options: ['[97,98] → [256] → [97,98], using rule 256=(97,98).', '[97,98] → [512] → [], because BPE adds EOS.', '[97,98] → [257] → [97,98,97,98], ignoring merge rank.'], answer: 0,
      explanation: 'The corpus has adjacent pair (97,98) twice, so rank 0 creates 256=(97,98). The actual target pass consumes those two byte IDs and emits 256. Reverse expansion restores both bytes. The prompt tokenizer has EOS off; rank 1 and ID 257 require a second merge.' },
    { id: 'iv66-position', prompt: 'In the explicit two-observed-token [256,256] handcase with positionScale=1/2, what enters block 1 at position 1, what is the full input shape, and what enters block 2?',
      options: ['[1,3/2]; [1,2,2]; the actual block-1 output.', '[1,1]; [1,2,5]; a fresh embedding lookup.', '[1,2]; [2,1,2]; block-1 output plus position again.'], answer: 0,
      explanation: 'E[256]=[1,1] and absolute P1=[0,1/2], giving [1,3/2]. Shape [1,2,2] names Batch,Token,Feature. Position is added once before block 1. Block 2 consumes the real block-1 feature words, without re-embedding or adding position a second time. Two blocks do not mean two generation decisions.' },
    { id: 'iv66-whole-stop', prompt: `Current WHOLE saved root, independent of trace selection. ${current} Which stopping account matches this current whole saved run, regardless of the replay cursor?`,
      options: ['EOS ended the run; the selected EOS contributes no bytes and is never forwarded.', 'The one-decision budget ended the run; its final selected ID is not forwarded.', 'The two-decision budget ended the run; its final selected ID is not forwarded.'], answer,
      explanation: `${answer === 0 ? 'Saved eos=1 and budgetReached=0 select the EOS account, even if the requested count also ends here.' : `Saved eos=0, budgetReached=1 and decisions=${show(decisions)} select the ${show(decisions)}-decision budget account.`} ${current} The saved selection compares active actual logits with strict greater in ascending public-ID order; rounded probabilities never choose it. The complete logical IDs are expanded and strictly decoded once. The final selected tail has no later neural forward. Selecting an earlier frame only inspects it; this question follows the whole current root.` },
    { id: 'iv66-limits', prompt: 'In the explicit one-merge, one-decision zero-output-gain handcase with logits [1,1,0,2,0] in ascending public-ID order, which account is correct?',
      options: ['Inactive 257 loses; 97 wins the active tie. A budget-final ID has no later forward; selecting EOS instead would add no bytes.', '257 wins because its logit is greatest, even while inactive.', 'A final ID must always be forwarded; an old one-block cache supplies that state.'], answer: 0,
      explanation: 'The actual active set with one merge is 97,98,256,512. Inactive 257 cannot win or have an exponential occurrence. IDs 97 and 98 tie at 1; strict-greater scanning keeps 97. Final [256,97] decodes to aba. With two merges 257 becomes active and [256,257] decodes to ababab in one decision, a different history from the two-decision worksheet. EOS contributes no bytes and takes stop precedence. Neither terminal tail has a later forward; the earlier one-block RoPE cache is incompatible with these two blocks.' },
  ];
}

function SavedTable({ label, headers, children }: { label: string; headers: string[]; children: ComponentChildren }) {
  return <div class="table-scroll" tabIndex={0} role="region" aria-label={label}><table><caption>{label}</caption><thead><tr>{headers.map(header => <th scope="col" key={header}>{header}</th>)}</tr></thead><tbody>{children}</tbody></table></div>;
}
function SavedTensor({ record }: { record: TensorRecord }) {
  return <article data-iv66-tensor={record.id} data-iv66-shape={JSON.stringify(record.shape)} data-iv66-axes={JSON.stringify(record.axes)} data-iv66-dtype={record.dtype} data-iv66-precision={record.precision}>
    <h4>{record.id}</h4><p>Shape [{record.shape.join(', ')}] · axes [{record.axes.join(', ')}] · dtype {record.dtype}</p>
    <SavedTable label={`${record.id}: every cell in original row-major storage order`} headers={['Zero-based storage index', 'Saved value']}>
      {record.values.map((value, index) => <tr key={index}><th scope="row">{index}</th><td data-iv66-cell={`${record.id}:${index}`}>{show(value)}</td></tr>)}
    </SavedTable>
    <p data-iv66-provenance>{record.provenance}</p><p>Declared display precision {record.precision}; the cells above retain their saved values.</p>
  </article>;
}
function SavedOperations({ steps, selectedStep }: { steps: StepRecord[]; selectedStep?: StepRecord }) {
  return <>{steps.map(step => <article key={step.id} data-iv66-step={step.id} aria-current={selectedStep?.id === step.id ? 'step' : undefined}>
    <p><code>{step.id}</code>{selectedStep?.id === step.id ? ' — selected saved step' : ''}</p><h4 data-iv66-step-label>{step.label}</h4>
    <p class="equation" data-iv66-step-equation aria-label={`Equation: ${step.equation}`}>{step.equation}</p><p data-iv66-step-explanation>{step.explanation}</p>
    <div class="operation-flow">{(['inputs', 'outputs'] as const).map(side => <div key={side}><h5>Saved {side}</h5><dl>{Object.entries(step[side]).map(([key, value]) => <div key={key}><dt>{key}</dt><dd data-iv66-operand={`${step.id}:${side}:${key}`}>{show(value)}</dd></div>)}</dl></div>)}</div>
  </article>)}</>;
}
function NativeLedger({ result }: { result: DefinedTextResult }) {
  const tensorIds = list(result, 'nativeTensorIds'), nativeIds = list(result, 'nativeIds'), kinds = list(result, 'nativeKinds');
  let offset = 0;
  const rows: ComponentChildren[] = [];
  for (let pair = 0; pair < tensorIds.length; pair += 2) {
    const argumentsRecord = stored(result, tensorIds[pair]), kindsRecord = stored(result, tensorIds[pair + 1]);
    kindsRecord.values.forEach((kind, local) => {
      const index = offset++;
      rows.push(<tr key={nativeIds[index]} data-iv66-native={nativeIds[index]}><th scope="row">{index}</th><td class="iv66-wrap">{nativeIds[index]}</td><td>{kinds[index]}</td><td>{show(kind)}</td><td>{show(argumentsRecord.values[2 * local])}</td><td>{show(argumentsRecord.values[2 * local + 1])}</td><td class="iv66-wrap">{argumentsRecord.id} / {kindsRecord.id}; local {local}</td></tr>);
    });
  }
  if (offset !== nativeIds.length || offset !== kinds.length) throw new Error('IV66 saved native chunks and occurrence labels disagree.');
  return <details data-iv66-natives><summary>Every native occurrence, including both global chunks when present</summary>
    <p>{result.texts.nativePolicy}</p><p>{result.texts.nativeAdmissionPolicy}</p>
    <SavedTable label="Complete saved global native ledger joined by nativeTensorIds, nativeIds and nativeKinds" headers={['Global occurrence', 'Actual occurrence ID', 'Saved kind', 'Saved kind code', 'Saved input WORD', 'Saved output WORD', 'Actual chunk tensors and local index']}>{rows}</SavedTable>
    <p>These are saved mathematical occurrences, not timings or hardware instructions. Repeated arguments remain distinct. The global ledger retains all occurrences across chunks of at most 64; block-local duplicate ledgers remain in complete tensor storage. No native function is evaluated by this table.</p>
  </details>;
}
function ForwardView({ result, selection, selectedStep }: { result: DefinedTextResult; selection: StepRecord; selectedStep?: StepRecord }) {
  const prefix = selection.id.slice(0, -'_select'.length);
  const observed = stored(result, `${prefix}_ObservedIds`), features = stored(result, `${prefix}_Features`);
  const disposition = result.steps.find(step => step.id === `${prefix}_disposition`)!;
  const readouts = result.steps.filter(step => step.id.startsWith(`${prefix}_readout_`));
  const softmax = result.steps.filter(step => step.id.startsWith(`${prefix}_softmax_`));
  return <section data-iv66-forward={prefix} aria-label={`${prefix}: complete actual forward`}>
    <h4>{prefix}</h4><p>Actual observed IDs <span data-iv66-observed={prefix}>{vector(observed)}</span>. Input shape [{features.shape.join(', ')}], axes [{features.axes.join(', ')}]. This is one full uncached forward.</p>
    <details data-iv66-features={prefix}><summary>Actual lookup, absolute position and feature addition before block 1</summary>
      <SavedOperations steps={result.steps.filter(step => step.id.startsWith(`${prefix}_feature_`))} selectedStep={selectedStep} />
      {['Positions', 'Embeddings', 'Features'].map(suffix => <SavedTensor key={suffix} record={stored(result, `${prefix}_${suffix}`)} />)}
    </details>
    {['block1', 'block2'].map(block => {
      const stem = `${prefix}_${block}`;
      return <section key={block} data-iv66-block={stem} aria-label={`${stem}: causal decoder features`}>
        <h5>{block}: actual causal feature path</h5>
        <ol class="iv66-graph" aria-label={`${stem}: saved intermediate feature graph`}>
          {[
            ['Features', 'Input features'], ['n1_Output', 'First feature normalization'], ['attn_QHeads', 'Query'], ['attn_KHeads', 'Key'], ['attn_VHeads', 'Value'],
            ['attn_scores', 'Scaled causal scores'], ['attn_allowed', 'Allowed key mask'], ['attn_probabilities', 'Allowed-key probabilities'], ['attn_Y', 'Attention output projection'],
            ['R1', 'First residual'], ['n2_Output', 'Second feature normalization'], ['ffn_Hidden', 'All three ReLU hidden coordinates'], ['ffn_F', 'FFN output'], ['Output', 'Second residual / block output'],
          ].map(([suffix, label]) => {
            const record = stored(result, `${stem}_${suffix}`);
            return <li key={suffix}><strong>{label}</strong> <code>{record.id}</code> [{record.shape.join(', ')}] <span class="saved-text">{vector(record)}</span></li>;
          })}
        </ol>
        <p>{result.texts[`${stem}_featurePolicy`]}</p>
        <details><summary>All original tensors for {stem}: norms, weights, projections, causal mask, residuals, FFN and native copies</summary>{result.tensors.filter(record => record.id.startsWith(`${stem}_`)).map(record => <SavedTensor key={record.id} record={record} />)}</details>
      </section>;
    })}
    <h5>All five classes at every observed position</h5>
    <SavedTable label={`${prefix}: all actual head products, sums, logits, active flags and probabilities`} headers={['Observed position', 'Class index', 'Public ID', 'Active (1=yes)', 'Product 0', 'Product 1', 'Sum', 'Logit', 'Probability']}>
      {readouts.map(step => {
        const row = softmax.find(frame => frame.inputs.t === step.inputs.t)!, c = step.inputs.c;
        return <tr key={step.id} data-iv66-readout={step.id}><th scope="row">{show(step.inputs.t)}</th><td>{show(c)}</td><td>{show(step.inputs.tokenId)}</td><td>{show(row.inputs[`allowed${c}`])}</td>{['product0', 'product1', 'sum', 'logit'].map(field => <td key={field} data-iv66-head={`${step.id}:${field}`}>{show(step.outputs[field])}</td>)}<td data-iv66-probability={`${prefix}:${step.inputs.t}:${c}`}>{show(row.outputs[`p${c}`])}</td></tr>;
      })}
    </SavedTable>
    <p>Only the last observed row chooses. Its saved active-logit selection is class {show(selection.outputs.index)}, public ID <strong data-iv66-selected={prefix}>{show(selection.outputs.tokenId)}</strong>, logit {show(selection.outputs.logit)}, probability {show(selection.outputs.probability)}. An inactive class can have the largest displayed logit and still be ineligible.</p>
    <details><summary>All saved head maxima, executed shifts, terms, ordered partial sums, divisions and selection operands</summary><SavedOperations steps={[...softmax, selection]} selectedStep={selectedStep} /></details>
    <p data-iv66-disposition={prefix}>{disposition.explanation} Actual after IDs {vector(stored(result, `${prefix}_AfterIds`))}.</p>
    <SavedOperations steps={[disposition]} selectedStep={selectedStep} />
  </section>;
}
function CapstoneView({ result, selectedStep }: { result: DefinedTextResult; selectedStep?: StepRecord }) {
  const decisions = selections(result), raw = stored(result, 'capstone_Raw');
  return <section class="iv66-view" data-iv66-root aria-label="IV-66 complete saved text-to-output run">
    <p class="sr-only" role="status" aria-live="polite" aria-atomic="true" data-iv66-live>
      Current whole run. Decoded text {JSON.stringify(result.texts.decoded)}. Selected IDs {ids(result, 'SelectedIds')}. Stop {result.texts.stopReason}. {summaryText(result)}.
      {selectedStep && <> Selected saved step {selectedStep.id}. {selectedStep.label}. Equation: {selectedStep.equation}. {selectedStep.explanation} Inputs: {operands(selectedStep.inputs)}. Outputs: {operands(selectedStep.outputs)}.</>}
    </p>
    <h3>Current whole decoded text</h3><output class="saved-text iv66-decoded" data-iv66-decoded>{JSON.stringify(result.texts.decoded)}</output>
    <p>Original prompt <span data-iv66-prompt>{JSON.stringify(result.texts.input)}</span>; observed prompt IDs {ids(result, 'tokenizer_TargetIDs')}; actual selected IDs {ids(result, 'SelectedIds')}; final logical IDs <span data-iv66-logical>{ids(result, 'LogicalIds')}</span>; decoded bytes <span data-iv66-decoded-bytes>{ids(result, 'DecodedBytes')}</span>. Stop: <strong data-iv66-stop>{result.texts.stopReason}</strong>.</p>
    <p>The whole run and questions remain the same while the replay cursor inspects an earlier step. Change an input to compute a new run. The final selected tail is decoded and has no later feature row, block state or cache entry.</p>
    <details data-iv66-summary><summary>Complete saved summary in original field order</summary><dl>{list(result, 'summaryFields').map(field => <div key={field}><dt>{field}</dt><dd data-iv66-summary-field={field}>{show(result.outputs[field])}</dd></div>)}</dl></details>
    <h3>Text → actual bytes and BPE → features → two blocks → active choice → strict decode</h3>
    <p>{result.texts.provenance}</p>
    <section data-iv66-tokenizer aria-label="Actual once-prepared byte and BPE evidence">
      <h4>1. Once-prepared real tokenizer</h4><p>Corpus {JSON.stringify(result.texts.corpus)}. Original prompt bytes {ids(result, 'tokenizer_SourceBytes')}; initial byte IDs {ids(result, 'tokenizer_EncodeInitialIDs')}; actual BPE prompt IDs {ids(result, 'tokenizer_TargetIDs')}. Prompt EOS is off.</p>
      <p data-iv66-rules>Actual rule labels: {JSON.stringify(result.texts.capstone_tokenizer_ruleLabels)}. Actual byte expansions: {JSON.stringify(result.texts.capstone_tokenizer_ruleExpansions)}. {result.texts.capstone_tokenizer_trainingStop}</p>
      <details><summary>Every original tokenizer tensor, including actual before/after rank passes and roundtrip bytes</summary>{result.tensors.filter(record => record.id.startsWith('capstone_tokenizer_')).map(record => <SavedTensor key={record.id} record={record} />)}</details>
    </section>
    <section data-iv66-vocabulary aria-label="Actual five-class tables and active mask"><h4>2. Public IDs, storage rows and activity</h4>
      <SavedTable label="Actual ascending public IDs, embedding rows, biases and active flags" headers={['Zero-based class row', 'Public ID', 'Saved label', 'Active', 'Embedding feature 0', 'Embedding feature 1', 'Saved bias']}>
        {stored(result, 'capstone_VocabularyIds').values.map((id, c) => <tr key={c}><th scope="row">{c}</th><td>{show(id)}</td><td>{list(result, 'vocabularyLabels')[c]}</td><td>{show(stored(result, 'capstone_ActiveMask').values[c])}</td><td>{show(stored(result, 'capstone_E').values[2 * c])}</td><td>{show(stored(result, 'capstone_E').values[2 * c + 1])}</td><td>{show(stored(result, 'capstone_Bias').values[c])}</td></tr>)}
      </SavedTable><p>{result.texts.architecturePolicy}</p><details><summary>Actual feature-last readout weights U</summary><SavedTensor record={stored(result, 'capstone_U')} /></details>
    </section>
    <h4>3. Every real full forward and generation disposition</h4>{decisions.map(selection => <ForwardView key={selection.id} result={result} selection={selection} selectedStep={selectedStep} />)}
    <section data-iv66-decoding aria-label="Actual final ID expansion and strict byte reconstruction"><h4>4. Decode the complete actual logical stream once</h4>
      <p>{result.texts.generationPolicy}</p><details><summary>Every final expansion, optional EOS strip and UTF-8 reconstruction</summary><SavedOperations steps={result.steps.filter(step => step.id.startsWith('capstone_decode_'))} selectedStep={selectedStep} /></details>
    </section>
    <NativeLedger result={result} />
    <details data-iv66-raw><summary>All nineteen current inputs in exact capture order</summary>
      <SavedTable label="Current whole raw19: original text and all eighteen numeric controls" headers={['Raw field', 'Saved value']}>
        {list(result, 'rawFields').map(field => <tr key={field}><th scope="row">{field}</th><td class="iv66-wrap" data-iv66-raw-field={field}>{field === 'text' ? JSON.stringify(result.texts.input) : show(raw.values[list(result, 'rawNumericFields').indexOf(field)])}</td></tr>)}
      </SavedTable><p>{result.texts.inputPolicy}</p>
    </details>
    <details data-iv66-storage><summary>Complete tensor fallback: all seven fields and every cell ({result.tensors.length} tensors)</summary>
      <p>{result.texts.rolePolicy}</p><p>{result.texts.emptyPolicy}</p>{result.tensors.map(record => <SavedTensor key={record.id} record={record} />)}
    </details>
    <details data-iv66-operations><summary>Complete frame fallback: all six fields and every operand ({result.steps.length} frames)</summary>
      <p>{result.texts.copyPolicy}</p><SavedOperations steps={result.steps} selectedStep={selectedStep} />
    </details>
    <p>Open the house “Inspect all stored values, text metadata and tensor storage” disclosure below for every output alias and text field in saved order. Signed zero is shown as -0; boolean cells are true/false. Display precision never rounds these stored values. No probability, winner, tokenization or decoded string is recomputed by a view.</p>
    <p>{result.texts.limitsPolicy}</p><p>{result.texts.validationPolicy}</p>
  </section>;
}
export default function IV66Lab() {
  return <TextLessonLab id="IV-66" title="Follow actual text through two blocks and back to bytes" initial={{ ...DEFAULT_IV66 }} controls={iv66Controls} derive={deriveIV66} catchNumericalFaults={false} exercises={exercisesIV66}
    textControls={[{ key: 'text', label: 'Prompt text (text): nonempty a/b only' }]} byteBound={2}
    textHelp="The original text is retained without trimming, normalization or silent truncation. The model requires nonempty a/b text, at most two UTF-16 units and two actual UTF-8 bytes, and one or two real BPE IDs. Empty, unsupported or oversized text reports its actual reason. Repair the draft or Reset example."
    intro={<><p>This untrained, hand-set offline toy turns actual prompt bytes into BPE IDs, adds absolute positions to embeddings, runs two unchanged causal decoder blocks and chooses from real active logits. One or two greedy decisions feed a real final byte decoder. There is no service, downloaded model, compatible cache or learned answer table.</p><p>Try raising biasEOS to 2 and lowering biasAB to -2 to explore stopping; the actual current gains and scores still decide. For the separate exact zero-output-gain worksheet, set o1=f1=o2=f2=0. Both blocks still compute all branches. Changing merges can activate a previously ineligible class even though all five logits were already computed.</p><p>One text field is followed by eighteen numeric controls in raw order. Only merges and outputs require integers. Position scale, gains and biases accept every finite value in their shown intervals, with step any. Invalid numeric drafts retain the last admitted state internally and withhold successful views and grading. Semantically invalid text also withholds results through the model’s explicit unavailable record. Every edit, reset or trace seek clears answers; opening an inspector preserves them.</p></>}
    projection={(result, selectedStep) => <CapstoneView result={result} selectedStep={selectedStep} />}>
    <style>{`.lesson-lab[data-lesson="IV-66"]{min-width:0}.lesson-lab[data-lesson="IV-66"] .lab-controls label{min-width:0}.lesson-lab[data-lesson="IV-66"] .lab-controls input,.lesson-lab[data-lesson="IV-66"] select,.lesson-lab[data-lesson="IV-66"] textarea{min-width:0;max-width:100%;min-height:44px}.lesson-lab[data-lesson="IV-66"] button,.lesson-lab[data-lesson="IV-66"] summary,.lesson-lab[data-lesson="IV-66"] .answer-option{min-height:44px}.lesson-lab[data-lesson="IV-66"] .equation{white-space:pre-wrap;overflow-wrap:anywhere}.lesson-lab[data-lesson="IV-66"] .text-metadata div{min-width:0}.lesson-lab[data-lesson="IV-66"] .table-scroll{max-width:100%;overflow-x:auto}.lesson-lab[data-lesson="IV-66"] .table-scroll:focus-visible{outline:3px solid var(--focus);outline-offset:3px}.iv66-view{min-width:0}.iv66-view article{border-top:1px solid var(--line);padding-block:.75rem}.iv66-view caption{text-align:left;padding:.6rem;font-weight:650;color:var(--teal)}.iv66-view th,.iv66-view td{vertical-align:top}.iv66-view th,.iv66-view p,.iv66-view h4,.iv66-view h5,.iv66-view dd,.iv66-view summary,.iv66-view li{overflow-wrap:anywhere}.iv66-view th{overflow-wrap:normal}.iv66-view .iv66-wrap{white-space:normal;min-width:15ch;overflow-wrap:anywhere}.iv66-view .operation-flow{grid-template-columns:repeat(2,minmax(0,1fr));align-items:start}.iv66-view .operation-flow dl>div{flex-wrap:wrap}.iv66-view [aria-current=step]{border-left:3px solid var(--teal);padding-left:.65rem}.iv66-view dd{margin-left:0}.iv66-graph{padding-left:1.4rem}.iv66-graph li{margin-block:.6rem}.iv66-graph .saved-text{display:block}.iv66-decoded{display:block;padding:1rem;border:1px solid var(--line);background:var(--soft)}@media(max-width:540px){.iv66-view .operation-flow{grid-template-columns:1fr}.lesson-lab[data-lesson="IV-66"] .lab-controls{grid-template-columns:1fr}}@media(prefers-reduced-motion:reduce){.lesson-lab[data-lesson="IV-66"] *{animation:none;transition:none;scroll-behavior:auto}}`}</style>
  </TextLessonLab>;
}
