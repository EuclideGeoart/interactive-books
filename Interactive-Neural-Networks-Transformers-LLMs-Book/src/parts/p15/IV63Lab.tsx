import type { ComponentChildren } from 'preact';
import type { StepRecord, TensorRecord } from '../../platform/numerics';
import type { Exercise, NumericControl } from '../../ui/LessonLab';
import TextLessonLab from '../p09/TextLessonLab';
import type { DefinedTextResult } from '../p09/model/text';
import { DEFAULT_IV63, deriveIV63 } from './model/iv63';

export const iv63Controls: NumericControl[] = [
  { key: 'bits', label: 'Logical code width (bits)', min: 2, max: 8, step: 1,
    choices: [2, 3, 4, 8].map(value => ({ value, label: `${value} bits` })) },
  { key: 'mode', label: 'Calibration groups (mode)', min: 0, max: 1, step: 1,
    choices: [{ value: 0, label: '0: one group for the whole tensor' }, { value: 1, label: '1: one group per output column' }] },
  { key: 'clip', label: 'Symmetric clipping threshold (clip)', min: 0.25, max: 4 },
  ...['w00', 'w01', 'w10', 'w11', 'w20', 'w21'].map(key => ({ key,
    label: `Input ${key[1]} → output ${key[2]} weight (${key}; includes -0)`, min: -4, max: 4,
    group: 'Six original weights: input-feature rows, output-feature columns' })),
  ...['x0', 'x1', 'x2'].map(key => ({ key, label: `Input feature ${key[1]} (${key}; includes -0)`, min: -4, max: 4,
    group: 'Three input features: the same input for all three output paths' })),
];
const show = (value: number | boolean) => Object.is(value, -0) ? '-0' : String(value);
const arrayText = (values: (number | boolean)[]) => `[${values.map(show).join(', ')}]`;
const tensorAt = (result: DefinedTextResult, suffix: string) => result.tensors.find(record => record.id === `quantization_${suffix}`)!;
const words = (result: DefinedTextResult, suffix: string) => tensorAt(result, suffix).values as number[];
const list = (result: DefinedTextResult, key: string) => result.texts[key] as string[];

export function exercisesIV63(result: DefinedTextResult): Exercise[] {
  const raw = words(result, 'Raw'), summary = words(result, 'output_total_Summary');
  const answer = summary[1] === 0 ? 0 : summary[0] === 0 ? 1 : 2;
  const current = list(result, 'rawFields').map((key, index) => `${key}=${show(raw[index])}`).join(', ');
  const evidence = `Saved original_Y=${arrayText(words(result, 'original_Y'))}; clipped_Y=${arrayText(words(result, 'clipped_Y'))}; reconstructed_Y=${arrayText(words(result, 'reconstructed_Y'))}; output_total_Summary [sse,maxAbs]=${arrayText(summary)}; output_total_SquaredUnderflow=${arrayText(words(result, 'output_total_SquaredUnderflow'))}.`;
  const feedback = [
    'maxAbs is zero, so the directly saved output residuals are numerically zero for this input. This does not prove equal weight words: signed-zero changes or input cancellation can remain.',
    'SSE is zero while maxAbs is positive. A nonzero saved output residual has a rounded square of zero; inspect the saved SquaredUnderflow flags. This is squared-error underflow, not an all-zero group or a scale-underflow fault.',
    'SSE is positive, so the saved squared-error aggregate is nonzero. Read its actual value; do not replace it with the default 9/4. The underflow flags still matter because another residual can have a zero square.',
  ];
  return [
    { id: 'iv63-zero-point-vocabulary',
      prompt: 'Fixed default global worksheet: bits=2, mode=0, clip=2, W=[[-1,1/4],[0,1/2],[2,3/4]], x=[1,2,-1]. How can unsigned code 0 represent weight -1?',
      options: ['It cannot: unsigned codes only represent nonnegative weights', 'Scale s=1 and zero point z=1 give s*(q-z)=1*(0-1)=-1', 'The zero point is a bias added once to the final output'], answer: 1,
      explanation: 'Option 2 is correct. A code is a nonnegative label; its reconstructed weight uses q-z, which may be negative. Here s=1 and z=1, so code0 reconstructs -1 and code1 reconstructs zero. The zero point applies to each weight before multiplication, not once as an output bias.' },
    { id: 'iv63-default-half-code-output',
      prompt: 'Fixed default global worksheet: bits=2, mode=0, clip=2, W=[[-1,1/4],[0,1/2],[2,3/4]], x=[1,2,-1]. What happens to W[1,1]=1/2, and what is reconstructed output column1?',
      options: ['Code2, reconstructed weight1, output column1=1: round after adding z', 'Code1, reconstructed weight0, but three output coordinates because x has three entries', 'Code1, reconstructed weight0, output column1=-1 from products [0,0,-1]'], answer: 2,
      explanation: 'Option 3 is correct. The stored scale is1: scaled=1/2, RNE(1/2)=0, then candidate=0+z=1, code1, centered0 and reconstructed0. Rounding 1/2+1 instead would wrongly choose2. The three products for output column1 are 1*0=0, 2*0=0 and (-1)*1=-1; their partial sums are [0,0,-1]. W has two output columns, so the complete output has shape [2], not [3].' },
    { id: 'iv63-clip-three-error-references',
      prompt: 'Fixed clipping intervention: default W=[[-1,1/4],[0,1/2],[2,3/4]], x=[1,2,-1], bits=2, mode=0, clip=3/4. In order, what are yClipped-yOriginal, yReconstructed-yClipped and yReconstructed-yOriginal?',
      options: ['[3/2,0]; [0,0]; [3/2,0]', '[0,0]; [0,0]; [0,0], because quantization preserves the clipped output', '[3/2,0]; [0,0]; [0,0], because the clipped matrix replaces the original reference'], answer: 0,
      explanation: 'Option 1 is correct. Original products by output column are [-1,0,-2] and [1/4,1,-3/4], giving [-3,1/2]. Clipped products are [-3/4,0,-3/4] and [1/4,1,-3/4], giving [-3/2,1/2]. Reconstructed products are [-1,0,-1/2] and [0,1,-1/2], also giving [-3/2,1/2]. Direct subtraction gives [3/2,0], [0,0], [3/2,0]. A zero error against clipped weights does not remove the original reference; output SSEs are 9/4,0,9/4 and are not weight SSEs.' },
    { id: 'iv63-cancellation-counterexample',
      prompt: 'Fixed changed-matrix worksheet: W=[[-1,-1/2],[1/2,1/4],[2,1]], x=[1,2,-1], bits=2, clip=2. What happens when mode changes from global0 to per-output1?',
      options: ['Both weight SSE and output SSE must fall whenever a scale group becomes smaller', 'Weight SSE falls 9/16→5/16, but output SSE rises 1→5/4 because cancellation changes', 'Output SSE must be zero because per-output scaling always reconstructs every weight'], answer: 1,
      explanation: 'Option 2 is correct. Original output is [-2,-1]. Global reconstruction gives [-3,-1]; per-output reconstruction gives [-3,-3/2]. In column1, global weight errors +1/2 and -1/4 contribute (1/2)*1+(-1/4)*2=0: the two contributions cancel. Per-output scaling removes only the first error, leaving -1/2. Thus weight SSE improves from9/16 to5/16 while output SSE worsens from1 to5/4. This is the disclosed changed matrix, not the starting default. At x=[1,0,0], per-output output error instead becomes zero; the conclusion depends on the input.' },
    { id: 'iv63-current-whole-output-error',
      prompt: `Current WHOLE saved root: ${current}. ${evidence} Which statement describes this saved total output error? Read these saved values, independently of the selected trace step.`,
      options: ['The saved total output maxAbs is zero: numeric output agreement for this input', 'The saved total output SSE is zero but maxAbs is positive: squared residuals underflowed', 'The saved total output SSE is positive: the stored squared-error aggregate is nonzero'], answer,
      explanation: `${feedback[answer]} ${evidence} SSE has squared output units; maxAbs has output units. Neither numeric agreement nor an SSE alone proves WORD identity, unchanged weights or model quality. This key reads the complete current saved root, never the playback cursor or a recomputed output.` },
  ];
}

function SavedTable({ label, headers, children }: { label: string; headers: string[]; children: ComponentChildren }) {
  return <div class="table-scroll" tabIndex={0} role="region" aria-label={label}><table><caption>{label}</caption><thead><tr>{headers.map(header => <th scope="col" key={header}>{header}</th>)}</tr></thead><tbody>{children}</tbody></table></div>;
}
function SavedTensor({ record }: { record: TensorRecord }) {
  return <article data-quantization-tensor={record.id} data-quantization-shape={JSON.stringify(record.shape)} data-quantization-axes={JSON.stringify(record.axes)} data-quantization-dtype={record.dtype} data-quantization-precision={record.precision}>
    <h4>{record.id}</h4><p>Shape [{record.shape.join(', ')}] · {record.axes.map((axis, index) => `${axis}=${record.shape[index]}`).join(' × ')} · {record.dtype} · declared display precision {record.precision}</p><p data-quantization-provenance>{record.provenance}</p>
    <SavedTable label={`${record.id}: every saved cell in row-major storage order`} headers={['Storage index (zero-based)', 'Saved value']}>
      {record.values.map((value, index) => <tr key={index}><th scope="row">{index}</th><td data-quantization-cell={`${record.id}:${index}`} data-storage-index={index}>{show(value)}</td></tr>)}
    </SavedTable>
  </article>;
}
function SavedOperations({ steps, selectedStep }: { steps: StepRecord[]; selectedStep?: StepRecord }) {
  return <>{steps.map(step => <article key={step.id} data-quantization-step={step.id} aria-current={selectedStep?.id === step.id ? 'step' : undefined}>
    <h4 data-quantization-step-label>{step.label}</h4><p><code>{step.id}</code>{selectedStep?.id === step.id ? ' — selected saved step' : ''}</p>
    <p class="equation" data-quantization-step-equation aria-label={`Equation: ${step.equation}`}>{step.equation}</p><p data-quantization-step-explanation>{step.explanation}</p>
    <div class="operation-flow">{(['inputs', 'outputs'] as const).map(side => <div key={side}><h5>Saved {side}</h5><dl>{Object.entries(step[side]).map(([key, value]) => <div key={key}><dt>{key}</dt><dd data-quantization-operand={`${step.id}:${side}:${key}`}>{show(value)}</dd></div>)}</dl></div>)}</div>
  </article>)}</>;
}
function QuantizationView({ result, selectedStep }: { result: DefinedTextResult; selectedStep?: StepRecord }) {
  const v = (suffix: string) => words(result, suffix);
  const groups = result.tensors.filter(record => /^quantization_g[01]_Calibration$/.test(record.id));
  return <section class="quantization-view" aria-label="IV-63 actual saved quantization evidence" data-quantization-root>
    <p class="sr-only" role="status" aria-live="polite" aria-atomic="true" data-quantization-live>
      Saved whole outputs: original {arrayText(v('original_Y'))}; clipped {arrayText(v('clipped_Y'))}; reconstructed {arrayText(v('reconstructed_Y'))}. Total output SSE,maxAbs {arrayText(v('output_total_Summary'))}; squared-underflow flags {arrayText(v('output_total_SquaredUnderflow'))}.
      {selectedStep && <> Selected saved step {selectedStep.id}. {selectedStep.label}. Equation: {selectedStep.equation}. {selectedStep.explanation} Inputs: {Object.entries(selectedStep.inputs).map(([key, value]) => `${key}=${show(value)}`).join('; ')}. Outputs: {Object.entries(selectedStep.outputs).map(([key, value]) => `${key}=${show(value)}`).join('; ')}.</>}
    </p>
    <h3>Three outputs from the same three inputs</h3>
    <p>W has three input-feature rows and two output-feature columns. Each output adds three input contributions. These are complete saved outputs; selecting a step only highlights a frame.</p>
    <SavedTable label="Current whole outputs and total output error" headers={['Original Y', 'Clipped Y', 'Reconstructed Y', 'Total SSE (squared output units)', 'Total maxAbs (output units)', 'Squared-underflow flags']}>
      <tr><th scope="row" data-quantization-original-y>{arrayText(v('original_Y'))}</th><td data-quantization-clipped-y>{arrayText(v('clipped_Y'))}</td><td data-quantization-reconstructed-y>{arrayText(v('reconstructed_Y'))}</td><td data-quantization-output-sse>{show(v('output_total_Summary')[0])}</td><td data-quantization-output-maxabs>{show(v('output_total_Summary')[1])}</td><td>{arrayText(v('output_total_SquaredUnderflow'))}</td></tr>
    </SavedTable>
    <p>{result.texts.limitsPolicy}</p>
    <h3>Every original, clipped and reconstructed weight</h3>
    <SavedTable label="Six connections in original row-major order; flags are distinct saved decisions" headers={['W cell [input,output]', 'Original W', 'Clipped W', 'Reconstructed W', 'Group', 'Code', 'Clipped flag', 'Saturated / low endpoint / high endpoint / zero-point code']}>
      {['[0,0]', '[0,1]', '[1,0]', '[1,1]', '[2,0]', '[2,1]'].map((cell, index) => <tr key={cell} data-quantization-weight={index}><th scope="row">{cell}</th><td>{show(v('WOriginal')[index])}</td><td>{show(v('WClipped')[index])}</td><td>{show(v('WReconstructed')[index])}</td><td>{show(v('CellGroups')[index])}</td><td>{show(v('Codes')[index])}</td><td>{show(v('ClipFlags')[index])}</td><td>{arrayText(v('CodeFlags').slice(index * 4, index * 4 + 4))}</td></tr>)}
    </SavedTable>
    <SavedTable label="Whole-tensor decision counts; endpoint occupancy does not imply saturation" headers={['Decision', 'Saved count']}>
      {list(result, 'countFields').map((field, index) => <tr key={field}><th scope="row">{field}</th><td>{show(v('Counts')[index])}</td></tr>)}
    </SavedTable>
    <h3>Fit each actual group, including zero</h3>
    <p>{result.texts.roundingPolicy}</p>
    {groups.map((calibration, group) => <section key={calibration.id} data-quantization-group={group} aria-label={`Saved calibration group ${group}`}>
      <h4>Group {group}</h4><p>{list(result, 'groupPolicies')[group]}</p>
      <SavedTable label={`Group ${group}: fitted bounds, actual scale and saved zero-point decision`} headers={['Calibration field', 'Saved value']}>
        {list(result, 'calibrationFields').map((field, index) => <tr key={field}><th scope="row">{field}</th><td>{show(calibration.values[index])}</td></tr>)}
        <tr><th scope="row">zeroGroup (1=assigned zero policy)</th><td>{show(v(`g${group}_ZeroGroup`)[0])}</td></tr><tr><th scope="row">zeroPoint</th><td>{show(v(`g${group}_ZeroPoint`)[0])}</td></tr>
      </SavedTable>
      <details><summary>Group {group}: all members, fit operands/partials, code stages and counts</summary>
        <p>FitPartials columns: {list(result, 'fitBoundFields').join(', ')}. ZeroPointOperands: {list(result, 'zeroPointOperandFields').join(', ')}. IntegerStages columns: {list(result, 'integerStageFields').join(', ')}. Counts: {list(result, 'countFields').join(', ')}.</p>
        {result.tensors.filter(record => record.id.startsWith(`quantization_g${group}_`)).map(record => <SavedTensor key={record.id} record={record} />)}
      </details>
    </section>)}
    <p>{result.texts.zeroPolicy}</p>
    {list(result, 'uncomputed').length > 0 && <div data-quantization-uncomputed><h4>Arithmetic not performed</h4><ul>{list(result, 'uncomputed').map(reason => <li key={reason}>{reason}</li>)}</ul></div>}
    <h3>Every affine product and partial sum</h3>
    <p>{result.texts.arithmeticPolicy}</p>
    {list(result, 'affinePaths').map(path => <SavedTable key={path} label={`${path}: saved products and ordered partial sums from +0`} headers={['Output feature', 'Products at inputs 0,1,2', 'Partials after inputs 0,1,2', 'Final Y']}>
      {[0, 1].map(column => <tr key={column} data-quantization-affine={`${path}:${column}`}><th scope="row">{column}</th><td>{arrayText([v(`${path}_Products`)[column], v(`${path}_Products`)[column + 2], v(`${path}_Products`)[column + 4]])}</td><td>{arrayText([v(`${path}_Partials`)[column], v(`${path}_Partials`)[column + 2], v(`${path}_Partials`)[column + 4]])}</td><td>{show(v(`${path}_Y`)[column])}</td></tr>)}
    </SavedTable>)}
    <h3>Six independent error reductions</h3>
    <p>{result.texts.errorPolicy}</p>
    {(['weight', 'output'] as const).map(kind => <section key={kind} aria-label={`All saved ${kind} errors`}>
      <h4>{kind === 'weight' ? 'Weight' : 'Output'} errors</h4>
      {list(result, 'errorFamilies').map(family => {
        const prefix = `${kind}_${family}`, summary = v(`${prefix}_Summary`);
        return <details key={prefix} data-quantization-error={prefix}><summary>{kind} {family}: saved SSE={show(summary[0])}; maxAbs={show(summary[1])}</summary>
          <p>SSE uses squared {kind} units; maxAbs uses {kind} units. Clipping compares clipped with original; quantization compares reconstructed with clipped; total compares reconstructed with original. Weight cells are row-major; output cells are output-feature order.</p>
          <SavedTable label={`${kind} ${family}: every residual, square, underflow flag and reduction partial`} headers={['Error cell', 'Direct difference', 'Square', 'Absolute', 'Squared-underflow flag', 'SSE after cell', 'maxAbs after cell']}>
            {v(`${prefix}_Difference`).map((difference, index) => <tr key={index}><th scope="row">{index}</th><td>{show(difference)}</td><td>{show(v(`${prefix}_Squares`)[index])}</td><td>{show(v(`${prefix}_Absolute`)[index])}</td><td>{show(v(`${prefix}_SquaredUnderflow`)[index])}</td><td>{show(v(`${prefix}_ReductionPartials`)[2 * index])}</td><td>{show(v(`${prefix}_ReductionPartials`)[2 * index + 1])}</td></tr>)}
          </SavedTable>
        </details>;
      })}
    </section>)}
    <details data-quantization-raw><summary>All twelve current saved controls and the three input words</summary>
      <p>{result.texts.rawPolicy}</p><SavedTable label="Complete saved raw12 in capture order" headers={['Field', 'Saved value']}>
        {list(result, 'rawFields').map((field, index) => <tr key={field} data-quantization-raw-field={field}><th scope="row">{field}</th><td>{show(v('Raw')[index])}</td></tr>)}
      </SavedTable><SavedTensor record={tensorAt(result, 'X')} />
    </details>
    <details data-quantization-storage><summary>Complete tensor fallback: every cell and all seven metadata fields ({result.tensors.length} tensors)</summary>
      <p>Values show saved words without display rounding, including -0. Shape and axes locate each row-major storage index. Index arithmetic only locates saved cells; the view does not quantize, multiply, subtract errors or reduce them.</p>
      <p>{result.texts.summaryPolicy}</p>{result.tensors.map(record => <SavedTensor key={record.id} record={record} />)}
    </details>
    <details data-quantization-operations><summary>Complete operation fallback: all six fields of every saved frame ({result.steps.length} frames)</summary>
      <p>{result.texts.tracePolicy}</p><SavedOperations steps={result.steps} selectedStep={selectedStep} />
    </details>
  </section>;
}
export default function IV63Lab() {
  return <TextLessonLab id="IV-63" title="Reconstruct six weights, then compare the actual outputs" initial={{ ...DEFAULT_IV63 }} controls={iv63Controls} derive={deriveIV63} exercises={exercisesIV63} textControls={[]}
    intro={<><p>A small integer code names a reconstructed weight. Change the code width or fit a separate scale for each output column, then compare the saved original, clipped and reconstructed calculations using the same three inputs.</p><p>The fixed starting worksheet has global scale1 and zero point1. Its W[1,1]=1/2 rounds to integer0 before adding the zero point, so code1 reconstructs zero. The hand-derived starting outputs are [-3,1/2], [-3,1/2] and [-3,-1]. Current results below come from the saved computation.</p><p>The two menus select bits and grouping. The clipping threshold and all nine weight/input fields accept continuous finite numbers within their labeled bounds, including -0 for weights and inputs. Open the weight and input groups to edit them. Invalid drafts withhold results and grading; correct the draft or choose Reset example. Editing, resetting and selecting a trace step clear answers; opening a disclosure preserves them. Replay selection highlights saved evidence and never substitutes a cursor value for the whole result.</p></>}
    projection={(result, selectedStep) => <QuantizationView result={result} selectedStep={selectedStep} />}>
    <style>{`.lesson-lab[data-lesson="IV-63"]{min-width:0}.lesson-lab[data-lesson="IV-63"] .lab-controls label{min-width:0}.lesson-lab[data-lesson="IV-63"] .lab-controls input,.lesson-lab[data-lesson="IV-63"] select{width:100%;min-width:0;min-height:44px}.lesson-lab[data-lesson="IV-63"] button,.lesson-lab[data-lesson="IV-63"] summary,.lesson-lab[data-lesson="IV-63"] .answer-option{min-height:44px}.lesson-lab[data-lesson="IV-63"] .equation{white-space:pre-wrap;overflow-wrap:anywhere}.lesson-lab[data-lesson="IV-63"] .text-metadata div{min-width:0}.quantization-view{min-width:0}.quantization-view h3{margin-top:2rem}.quantization-view article{border-top:1px solid var(--line);padding-block:.75rem}.quantization-view caption{text-align:left;padding:.6rem;font-weight:650;color:var(--teal)}.quantization-view th,.quantization-view td{vertical-align:top}.quantization-view th,.quantization-view h4,.quantization-view p,.quantization-view dd,.quantization-view li,.quantization-view summary{overflow-wrap:anywhere}.quantization-view .operation-flow{grid-template-columns:repeat(2,minmax(0,1fr));align-items:start}.quantization-view .operation-flow dl>div{flex-wrap:wrap}.quantization-view [aria-current=step]{border-left:3px solid var(--teal);padding-left:.65rem}.lesson-lab[data-lesson="IV-63"] .table-scroll:focus-visible{outline:3px solid var(--focus);outline-offset:3px}@media(max-width:540px){.quantization-view .operation-flow{grid-template-columns:1fr}.lesson-lab[data-lesson="IV-63"] .lab-controls{grid-template-columns:1fr}}@media(prefers-reduced-motion:reduce){.lesson-lab[data-lesson="IV-63"] *{animation:none;transition:none;scroll-behavior:auto}}`}</style>
    <p>Five corrective questions follow the evidence. The first four name fixed worksheets; the fifth reads this current whole saved calculation. All runtime, browser and accessibility checks remain UNRUN.</p>
  </TextLessonLab>;
}
