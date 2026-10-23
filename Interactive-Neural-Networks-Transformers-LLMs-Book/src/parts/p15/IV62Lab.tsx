import type { ComponentChildren } from 'preact';
import type { StepRecord, TensorRecord } from '../../platform/numerics';
import type { Exercise, NumericControl } from '../../ui/LessonLab';
import TextLessonLab from '../p09/TextLessonLab';
import type { DefinedTextResult } from '../p09/model/text';
import { DEFAULT_IV62, deriveIV62 } from './model/iv62';

export const iv62Controls: NumericControl[] = [
  { key: 'topK', label: 'Selected experts per token (topK)', min: 1, max: 2, step: 1,
    choices: [{ value: 1, label: '1 expert' }, { value: 2, label: '2 experts' }] },
  { key: 'capacity', label: 'Admitted assignments per expert (capacity)', min: 0, max: 3, step: 1,
    choices: [0, 1, 2, 3].map(value => ({ value, label: `${value} slots per expert` })) },
  ...['x00', 'x01', 'x10', 'x11', 'x20', 'x21'].map(key => ({ key,
    label: `Token ${key[1]}, feature ${key[2]} (${key}; includes -0)`, min: -2, max: 2,
    group: 'Six input features: original tokens 0, 1 and 2' })),
  ...['r0', 'r1', 'r2'].map(key => ({ key, label: `Expert ${key[1]} router post-projection gain (${key}; includes -0)`,
    min: -1, max: 1, group: 'Router gains: multiply the completed two-product sum' })),
  ...['b0', 'b1', 'b2'].map(key => ({ key, label: `Expert ${key[1]} router bias (${key}; includes -0)`,
    min: -2, max: 2, group: 'Router biases: add after the gain' })),
  ...['e0', 'e1', 'e2'].map(key => ({ key, label: `Expert ${key[1]} post-output gain (${key}; includes -0)`,
    min: -1, max: 1, group: 'Expert output gains: apply after the complete real MLP, including when gain is zero' })),
];
const show = (value: number | boolean) => Object.is(value, -0) ? '-0' : String(value);
const tensorAt = (result: DefinedTextResult, suffix: string) => result.tensors.find(t => t.id === `moe_${suffix}`)!;
const words = (result: DefinedTextResult, suffix: string) => tensorAt(result, suffix).values as number[];
const list = (result: DefinedTextResult, key: string) => result.texts[key] as string[];
const arrayText = (values: (number | boolean)[]) => `[${values.map(show).join(', ')}]`;
const rowText = (values: (number | boolean)[], row: number, width: number) => arrayText(values.slice(row * width, (row + 1) * width));

export function exercisesIV62(result: DefinedTextResult): Exercise[] {
  const raw = words(result, 'Raw'), counts = words(result, 'Counts');
  const branch = counts[3] > 0 ? 2 : counts[2] > 0 ? 1 : 0;
  const current = list(result, 'rawFields').map((key, index) => `${key}=${show(raw[index])}`).join(', ');
  const evidence = `Saved SelectedExperts=${arrayText(words(result, 'SelectedExperts'))}; Gates=${arrayText(words(result, 'Gates'))}; Admitted=${arrayText(words(result, 'Admitted'))}; Slots=${arrayText(words(result, 'Slots'))}; Loads=${arrayText(words(result, 'Loads'))}; FullyLost=${arrayText(words(result, 'FullyLost'))}; PartiallyDropped=${arrayText(words(result, 'PartiallyDropped'))}; Y rows=${[0, 1, 2].map(t => rowText(words(result, 'Y'), t, 2)).join('; ')}.`;
  return [
    { id: 'iv62-current-whole-routing',
      prompt: `Current WHOLE saved root: ${current}. ${evidence} Which statement describes capacity admission for this complete computation? Use the saved flags, independently of the selected trace step.`,
      options: ['No selected assignment was dropped', 'Some assignments were dropped, but every original token still has an admitted assignment', 'At least one original token lost all of its selected assignments'], answer: branch,
      explanation: `Read Counts: ${show(counts[0])} selected assignments, ${show(counts[1])} admitted, ${show(counts[2])} dropped, ${show(counts[3])} fully lost tokens and ${show(counts[4])} partially dropped tokens. Option 1 requires zero drops. Option 2 requires at least one drop and no fully lost token. Option 3 requires at least one FullyLost flag. These cases are disjoint. ${evidence} A zero Y can also come from zero expert gains or cancellation; it does not establish a lost token. Neither controls nor the playback cursor supply the answer; it comes from this saved whole root.` },
    { id: 'iv62-meaningful-hidden-three',
      prompt: 'Fixed default expert worksheet: original token 0 has X=[1,0], expert 0 uses the disclosed W1 and +0 biases. What is its full three-coordinate ReLU hidden vector?',
      options: ['[1,0], because there are only two input features', '[1,0,1], because the third affine coordinate is 1*1+0*(-1)+0=1', '[1,1,0], because all zero weights can be skipped'], answer: 1,
      explanation: 'Option 2 is correct. The three affine calculations are (1*1+0*0)+0=1, (1*0+0*1)+0=0, and (1*1+0*(-1))+0=1. ReLU keeps the two positive ones and returns +0 at zero, producing [1,0,1]. Two input features do not force hidden width two. All three coordinates and all zero products execute before the second matrix returns two output features. The fixed banks are hand-set, not learned.' },
    { id: 'iv62-top-one-gate',
      prompt: 'Fixed topK=1 worksheet: all inputs are valid and the full three-expert probabilities are positive. What is the selected gate BEFORE the capacity decision?',
      options: ['Exactly 1, because the selected probability is divided by itself; it stays a pre-drop gate even if the assignment is dropped', 'The original full three-expert probability, because selecting one expert never renormalizes', 'Zero whenever capacity is zero, because the router must be skipped'], answer: 0,
      explanation: 'Option 1 is correct: the selected-sum fold is +0+P, so gate=P/P=1 for the saved positive finite P. The other experts still participated in the full softmax. Capacity is checked afterwards. A rejected assignment contributes literal +0 by policy, while its pre-drop gate remains 1. At capacity0 all nine router exponentials still execute; only the expert MLP calls are absent.' },
    { id: 'iv62-partial-drop-no-redistribution',
      prompt: 'Fixed changed-default worksheet: topK=2, capacity=2, all defaults except r2=-1. At original token2, expert2 is full and drops; expert0 still admits its second slot. Let g be the saved pre-drop gate of surviving expert0, whose postgain output is [1,1]. What is this token output?',
      options: ['[1,1], because a surviving gate must be raised to 1', '[0,0], because dropping one assignment always loses the whole token', '[g,g], because the original surviving gate is retained'], answer: 2,
      explanation: 'Option 3 is correct. The selected expert order is [2,0]. Expert2 already has two assignments and contributes the explicit dropped +0. Expert0 has one slot used and admits slot1. Its original gate is positive and below1 (q/(1+q) over the reals for q=exp(-1)). Each coordinate folds +0, then the dropped +0, then g*1, giving [g,g]. This is one partial drop and no fully lost token. Raising g to1 would implement a different post-drop redistribution policy.' },
    { id: 'iv62-logits-not-rounded-probabilities',
      prompt: 'Fixed rounding counterexample: all X and router gains are zero; b0=0, b1=the smallest positive binary64 number, b2=-1, topK=1. Even if full probabilities P0 and P1 round to the same value, which expert must rank first?',
      options: ['Expert0, because a displayed probability tie always chooses the lowest ID', 'Expert1, because its actual computed logit is strictly larger than expert0 logit', 'Expert2, because capacity changes the ranking'], answer: 1,
      explanation: 'Option 2 is correct. The actual logits are [0,epsilon,-1] with epsilon>0. Compare these stored logits directly: expert1 wins. Lower-ID tie-breaking applies only to exact computed-logit ties; it does not convert distinct logits into a tie after exp, division or display rounding. Capacity may later reject that selected assignment, but does not choose a different ranked expert. Even a permitted small native-word variation that reverses two probabilities must not change this logit-based policy.' },
  ];
}

function SavedTable({ label, headers, children }: { label: string; headers: string[]; children: ComponentChildren }) {
  return <div class="table-scroll" tabIndex={0} role="region" aria-label={label}><table><caption>{label}</caption><thead><tr>{headers.map(header => <th scope="col" key={header}>{header}</th>)}</tr></thead><tbody>{children}</tbody></table></div>;
}
function SavedTensor({ record }: { record: TensorRecord }) {
  const width = record.shape[record.shape.length - 1];
  return <article data-moe-tensor={record.id} data-moe-shape={JSON.stringify(record.shape)} data-moe-axes={JSON.stringify(record.axes)} data-moe-dtype={record.dtype} data-moe-precision={record.precision}>
    <h4>{record.id}</h4><p>{record.axes.map((axis, i) => `${axis}=${record.shape[i]}`).join(' × ')} · shape [{record.shape.join(',')}] · {record.dtype} · declared display precision {record.precision}</p><p data-moe-provenance>{record.provenance}</p>
    <SavedTable label={`${record.id}: complete saved storage`} headers={['Outer storage row (zero-based)', ...Array.from({ length: width }, (_, i) => `${record.axes[record.axes.length - 1]} ${i}`)]}>
      {Array.from({ length: record.values.length / width }, (_, row) => <tr key={row}><th scope="row">{row}</th>{Array.from({ length: width }, (_, column) => {
        const index = row * width + column;
        return <td key={column} data-moe-cell={`${record.id}:${index}`} data-storage-index={index}>{show(record.values[index])}</td>;
      })}</tr>)}
    </SavedTable>
  </article>;
}
function SavedOperations({ steps, selectedStep }: { steps: StepRecord[]; selectedStep?: StepRecord }) {
  return <>{steps.map(step => <article key={step.id} data-moe-step={step.id} aria-current={selectedStep?.id === step.id ? 'step' : undefined}>
    <h4 data-moe-step-label>{step.label}</h4><p><code>{step.id}</code></p>
    <p class="equation" data-moe-step-equation aria-label={`Equation: ${step.equation}`}>{step.equation}</p><p data-moe-step-explanation>{step.explanation}</p>
    <div class="operation-flow">{(['inputs', 'outputs'] as const).map(side => <div key={side}><h5>Saved {side}</h5><dl>{Object.entries(step[side]).map(([key, value]) => <div key={key}><dt>{key}</dt><dd data-moe-operand={`${step.id}:${side}:${key}`}>{show(value)}</dd></div>)}</dl></div>)}</div>
  </article>)}</>;
}
function MoeView({ result, selectedStep }: { result: DefinedTextResult; selectedStep?: StepRecord }) {
  const v = (suffix: string) => words(result, suffix), K = v('Raw')[0], counts = v('Counts');
  const invocations = list(result, 'invocationPrefixes');
  return <section class="moe-view" aria-label="IV-62 actual saved mixture-of-experts evidence" data-moe-root>
    {selectedStep && <p class="sr-only" role="status" aria-live="polite" aria-atomic="true" data-moe-live-step={selectedStep.id}>Selected saved step {selectedStep.id}. {selectedStep.label}. Equation: {selectedStep.equation}. {selectedStep.explanation} Saved inputs: {Object.entries(selectedStep.inputs).map(([key, value]) => `${key}=${show(value)}`).join('; ')}. Saved outputs: {Object.entries(selectedStep.outputs).map(([key, value]) => `${key}=${show(value)}`).join('; ')}.</p>}
    <h3>One router, real experts, three original token rows</h3>
    <p data-moe-summary>{show(counts[0])} selected assignments; <strong>{show(counts[1])} admitted, {show(counts[2])} dropped</strong>; {show(counts[3])} fully lost tokens and {show(counts[4])} partially dropped tokens. A token is one row with two features. An assignment is one token sent to one selected expert; it is the unit capacity counts.</p>
    <p>{result.texts.limitsPolicy}</p>
    <SavedTable label="Every original token: input, actual router probabilities, admission and output" headers={['Original token', 'X row', 'Logits over all3 experts', 'Full P over all3 experts', 'Selected IDs in rank order', 'Pre-drop gates', 'Admitted flags', 'Expert slots (-1=dropped)', 'Kept/lost gate mass', 'Fully lost / partial flags', 'Y row']}>
      {[0, 1, 2].map(t => <tr key={t} data-moe-token={t}><th scope="row">{t}</th><td>{rowText(v('X'), t, 2)}</td><td>{rowText(v('Logits'), t, 3)}</td><td>{rowText(v('Probabilities'), t, 3)}</td><td>{rowText(v('SelectedExperts'), t, K)}</td><td>{rowText(v('Gates'), t, K)}</td><td>{rowText(v('Admitted'), t, K)}</td><td>{rowText(v('Slots'), t, K)}</td><td>{show(v('KeptMass')[t])} / {show(v('LostMass')[t])}</td><td>{show(v('FullyLost')[t])} / {show(v('PartiallyDropped')[t])}</td><td data-moe-output-row={t}>{rowText(v('Y'), t, 2)}</td></tr>)}
    </SavedTable>
    <p>{result.texts.capacityPolicy}</p>
    <details data-moe-graph><summary>Eight saved computation stages</summary><ol>{list(result, 'graphStages').map((stage, index) => <li key={stage} data-moe-stage={index}>{stage}</li>)}</ol><ul>{list(result, 'graphTensorIds').map(id => <li key={id} data-moe-graph-tensor={id}><code>{id}</code></li>)}</ul></details>
    <h3>Raw inputs and fixed banks remain visible even when capacity is zero</h3>
    <SavedTable label="Complete current raw17, in declared capture order" headers={['Offset', 'Field', 'Saved value']}>
      {list(result, 'rawFields').map((field, index) => <tr key={field} data-moe-raw={field}><th scope="row">{index}</th><td>{field}</td><td>{show(v('Raw')[index])}</td></tr>)}
    </SavedTable>
    <p>Raw X has shape [B=1,T=3,D=2]. The router weight matrix [D=2,Expert=3] transforms each two-feature row into three scores. Each expert expands to three hidden features, then returns two output features. Fixed banks include every expert, but a fixed matrix being visible does not mean its MLP ran.</p>
    <h3>Only admitted assignments compute an expert MLP</h3>
    <p>{result.texts.invocationPolicy}</p>
    {invocations.length === 0 ? <p data-moe-no-invocations>No expert invocation was computed. This is not a table of zero hidden vectors: all selected assignments were dropped. Router scores, full probabilities, selected gates and the nine exp occurrences still exist.</p> : <SavedTable label="Actual admitted invocation contexts and completed M3 results" headers={['Invocation prefix', 'Original token/rank/expert/slot', 'Source offset / local batch / local token', 'Copied input', 'Three hidden coordinates', 'F before output gain', 'PostGain']}>
      {invocations.map(prefix => {
        const t = (suffix: string) => result.tensors.find(record => record.id === `${prefix}_${suffix}`)!;
        const context = t('Context').values;
        return <tr key={prefix} data-moe-invocation={prefix}><th scope="row">{prefix}</th><td>{arrayText(context.slice(0, 4))}</td><td>{arrayText(context.slice(4))}</td><td>{arrayText(t('Input').values)}</td><td>{arrayText(t('ffn_Hidden').values)}</td><td>{arrayText(t('ffn_F').values)}</td><td>{arrayText(t('PostGain').values)}</td></tr>;
      })}
    </SavedTable>}
    <p>{result.texts.combinePolicy}</p>
    <details data-moe-native><summary>Nine saved exp occurrences, including functional argument witnesses</summary><p>{result.texts.nativePolicy}</p><p>{result.texts.nativeAdmissionPolicy}</p>
      <SavedTable label="Complete saved native occurrence ledger; not a physical instruction trace" headers={['Occurrence', 'ID', 'Kind', 'Saved argument', 'Actual return']}>
        {list(result, 'nativeIds').map((id, index) => <tr key={id} data-moe-native-row={id}><th scope="row">{index}</th><td>{id}</td><td>{list(result, 'nativeKinds')[index]}</td><td>{show(v('NativeArguments')[2 * index])}</td><td>{show(v('NativeArguments')[2 * index + 1])}</td></tr>)}
      </SavedTable>
    </details>
    <details data-moe-storage><summary>Every actual saved tensor, in original record order ({result.tensors.length} tensors)</summary><p>{result.texts.zeroPolicy}</p><p>These tables show the stored words without display rounding. Indices only locate copies; the view does not calculate router scores, gates, expert outputs or sums.</p>{result.tensors.map(record => <SavedTensor key={record.id} record={record} />)}</details>
    <details data-moe-operations><summary>Every saved operation, including all expert products and both combine branches ({result.steps.length} frames)</summary><p>{result.texts.tracePolicy}</p><SavedOperations steps={result.steps} selectedStep={selectedStep} /></details>
  </section>;
}
export default function IV62Lab() {
  return <TextLessonLab id="IV-62" title="Route a small batch through real experts" initial={{ ...DEFAULT_IV62 }} controls={iv62Controls} derive={deriveIV62} exercises={exercisesIV62} textControls={[]}
    intro={<><p>A router gives each token row three scores and selects one or two expert networks. Each admitted expert really computes a three-feature hidden layer and a two-feature output; the saved gates weight those results.</p><p>In the starting worksheet, expert0 and expert1 each fill two slots before token2 arrives. Token2 therefore has two dropped assignments and a defined zero branch output. Change capacity to3 to admit it, or set r2=-1 to explore a partial drop. These statements describe that fixed starting worksheet.</p><p>Open the feature/gain/bias groups to edit all fifteen floating operands, including -0 and unused experts. The two menus choose topK and capacity. Invalid or fractional menu values withhold results and grading; correct the draft or choose Reset example. Editing, reset and trace selection clear graded answers; opening a disclosure preserves them.</p></>}
    projection={(result, selectedStep) => <MoeView result={result} selectedStep={selectedStep} />}>
    <style>{`.lesson-lab[data-lesson="IV-62"]{min-width:0}.lesson-lab[data-lesson="IV-62"] .lab-controls label{min-width:0}.lesson-lab[data-lesson="IV-62"] .lab-controls input,.lesson-lab[data-lesson="IV-62"] .lab-controls select{width:100%;min-width:0;min-height:44px}.lesson-lab[data-lesson="IV-62"] button{min-height:44px}.lesson-lab[data-lesson="IV-62"] .equation{white-space:pre-wrap;overflow-wrap:anywhere}.moe-view{min-width:0}.moe-view h3{margin-top:2rem}.moe-view article{border-top:1px solid var(--line);padding-block:.75rem}.moe-view caption{text-align:left;padding:.6rem;font-weight:650;color:var(--teal)}.moe-view th,.moe-view td{vertical-align:top}.moe-view th,.moe-view p,.moe-view dd,.moe-view li{overflow-wrap:anywhere}.moe-view .operation-flow{grid-template-columns:repeat(2,minmax(0,1fr));align-items:start}.moe-view .operation-flow dl>div{flex-wrap:wrap}.moe-view [aria-current=step]{border-left:3px solid var(--teal);padding-left:.65rem}.moe-view .table-scroll:focus-visible{outline:3px solid var(--focus);outline-offset:3px}@media(max-width:540px){.moe-view .operation-flow{grid-template-columns:1fr}.lesson-lab[data-lesson="IV-62"] .lab-controls{grid-template-columns:1fr}}@media(prefers-reduced-motion:reduce){.lesson-lab[data-lesson="IV-62"] *{animation:none;transition:none;scroll-behavior:auto}}`}</style>
    <p>Exactly five corrective questions use explicit fixed worksheets or this current WHOLE saved root. Native controls, focused scrollable tables and the complete operation fallback support keyboard/touch exploration. All runtime, browser and accessibility checks remain deferred.</p>
  </TextLessonLab>;
}
