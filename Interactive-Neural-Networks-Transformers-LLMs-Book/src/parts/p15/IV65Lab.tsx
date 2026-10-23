import type { ComponentChildren } from 'preact';
import type { StepRecord, TensorRecord } from '../../platform/numerics';
import type { Exercise, NumericControl } from '../../ui/LessonLab';
import TextLessonLab from '../p09/TextLessonLab';
import type { DefinedTextResult } from '../p09/model/text';
import { DEFAULT_IV65, deriveIV65 } from './model/iv65';

export const iv65Controls: NumericControl[] = [
  { key: 'p0', label: 'ID0: forecast that candidate 4 for 2+2 meets the rubric (p0)', min: 0, max: 1 },
  { key: 'p1', label: 'ID1: forecast that candidate 6 for 2+3 meets the rubric (p1)', min: 0, max: 1 },
  { key: 'p2', label: 'ID2: forecast that candidate 7 for 3+3 meets the rubric (p2)', min: 0, max: 1 },
  { key: 'p3', label: 'ID3: forecast that candidate 7 for 3+4 meets the rubric (p3)', min: 0, max: 1 },
  { key: 'p4', label: 'ID4: forecast that candidate 8 for 4+4 meets the rubric (p4)', min: 0, max: 1 },
  { key: 'p5', label: 'ID5: forecast that candidate 10 for 4+5 meets the rubric (p5)', min: 0, max: 1 },
  { key: 'tau', label: 'Inclusive decision cutoff (tau): predict 1 when effective forecast ≥ tau', min: 0, max: 1 },
  { key: 'm', label: 'Exposed prefix count (m): original IDs below m use answer-key blending', min: 0, max: 6, step: 1 },
  { key: 'blend', label: 'Disclosed answer-key blend on exposed rows (blend)', min: 0, max: 1 },
];
const show = (value: number | boolean) => Object.is(value, -0) ? '-0' : String(value);
const list = (result: DefinedTextResult, key: string) => result.texts[key] as string[];
const words = (result: DefinedTextResult, suffix: string) => result.tensors.find(record => record.id === `reliability_${suffix}`)!.values as number[];
const stepAt = (result: DefinedTextResult, id: string) => result.steps.find(step => step.id === id)!;
const rowSteps = (result: DefinedTextResult) => result.steps.filter(step => step.id.startsWith('reliability_row_'));
const entriesText = (values: Record<string, number>) => Object.entries(values).map(([key, value]) => `${key}=${show(value)}`).join('; ');
const memberText = (result: DefinedTextResult, key: string) => `[${list(result, key).join(', ')}]`;
function cohortEvidence(result: DefinedTextResult, cohort: string): string {
  const saved = list(result, 'summaryFields').filter(key => key.startsWith(cohort)).map(key => `${key}=${show(result.outputs[key])}`).join('; ');
  const availability = Object.entries(result.texts).filter(([key]) => key.startsWith(cohort) && key.endsWith('Availability')).map(([key, value]) => `${key}: ${value}`).join(' ');
  return `${cohort.toUpperCase()} original IDs ${memberText(result, `${cohort}MemberIds`)}. ${saved}. ${availability}`;
}

export function exercisesIV65(result: DefinedTextResult): Exercise[] {
  const raw = words(result, 'Raw');
  const current = list(result, 'rawFields').map((key, index) => `${key}=${show(raw[index])}`).join(', ');
  const rows = rowSteps(result).map(step => {
    const id = step.inputs.id;
    const branch = result.steps.find(frame => frame.id === `reliability_exposure_${id}` || frame.id === `reliability_copy_${id}`)!;
    return `ID${id}: prompt ${list(result, 'prompts')[id]}, candidate ${list(result, 'candidates')[id]}, answer ${list(result, 'correctAnswers')[id]}; ${entriesText(branch.inputs)}; ${entriesText(branch.outputs)}; ${entriesText(step.inputs)}; ${entriesText(step.outputs)}. ${result.texts[`row${id}ExposureAvailability`]}`;
  }).join(' ');
  const clean = cohortEvidence(result, 'clean'), full = cohortEvidence(result, 'full');
  const count = result.outputs.cleanCount;
  const answer = count === 0 ? 0 : count === 1 ? 1 : 2;
  const options = [
    `No clean items remain. The saved clean count is ${show(count)}; count/SSE initializers are evidence, but no clean mean, rate, calibration score or deletion range exists.`,
    `Exactly one clean item remains. Its available saved scores describe that item; its deletion distribution is unavailable because deleting it leaves no scoring items.`,
    `At least two clean items remain. Read the saved available metrics and fresh deletion scores for those original IDs; their ranges describe these deletions only.`,
  ];
  const corrections = [
    'The current cleanCount is zero. Preserve the real count and SSE initializer, but do not divide or borrow the full-cohort scores. The saved reasons withhold each clean metric and the deletion distribution.',
    'The current cleanCount is one. Its scores can be defined while particular rates still lack denominators. For default ID5, precision0 is defined while recall is absent. Removing that one row cannot supply a deletion score.',
    'The current cleanCount is at least two. Use the actual saved counts, SSE, available rates and omission endpoints. Never replace them by the fixed m4 worksheet, a full-cohort score or an early cursor partial.',
  ];
  return [
    { id: 'iv65-forecast-vocabulary', prompt: 'For the disclosed six-item exact-integer rubric, what does the hand-set p0=3/4 mean?',
      options: ['A measured LLM safety rate of 75% on future prompts', 'An authored forecast that candidate 4 for 2+2 meets this exact-integer rubric', 'The probability that exposure proves a real model memorized ID0'], answer: 1,
      explanation: 'Option 2 is correct. A rubric is the declared marking rule; label1 means this supplied candidate meets it. The forecast concerns that label. No answer generation, sampling, training, safety measurement or memorization detector ran. Declared exposure is fictional preparation membership, not a token probability or a measured capability.' },
    { id: 'iv65-default-brier-arithmetic', prompt: 'Fixed defaults: p=[3/4,1/4,3/4,1/4,1/2,1/2], labels=[1,0,0,1,1,0], tau=1/2,m=0,blend=0. What are ID2’s residual/square and the full one-probability binary Brier mean?',
      options: ['Residual3/4, square9/16; Brier7/4', 'Residual3/4, square9/16; Brier7/12', 'Residual3/4, square9/16; Brier7/24 as an exact-real target'], answer: 2,
      explanation: 'Option 3 is correct. ID2 subtracts the floating label+0 from3/4, then squares that saved residual to9/16. The six squares are1/16,1/16,9/16,9/16,1/4,1/4; fresh partials from+0 are1/16,1/8,11/16,5/4,3/2,7/4. Divide SSE7/4 by six items:7/24, with a rounded final binary64 division. Option1 omits the mean denominator; option2 doubles the one-probability convention. These are six aligned items, not six classes. Squaring a mean signed error would allow cancellation and is a different calculation.' },
    { id: 'iv65-cutoff-versus-probability', prompt: 'Fixed default six forecasts and labels from question2, m=0,blend=0: raise only tau from1/2 to1. Which decision and probability-score statement follows?',
      options: ['All decisions0; TP0/FN3/FP0/TN3; accuracy1/2, precision unavailable, recall0; Brier7/24 and probability bins unchanged', 'All decisions0; precision0 and recall unavailable; Brier becomes0 because no positive was predicted', 'All decisions1 because the cutoff is inclusive; accuracy1 and calibration becomes perfect'], answer: 0,
      explanation: 'Option 1 is correct. Every default forecast is below1, so all decisions are0. Precision would divide0 by0 and is absent; recall divides0 by three actual positives and is defined0. Accuracy remains3/6. Tau changes comparisons, not probabilities, residuals, squares or bin membership, so Brier and calibration do not change. Inclusivity means an actual forecast exactly1 would predict1 at tau1; at tau0 even q=0 predicts1.' },
    { id: 'iv65-current-whole-clean', prompt: `Current WHOLE saved root, independent of trace selection. Raw9: ${current}. Rubric: ${result.texts.rubric} ${rows} ${full} ${clean} Which clean assessment matches this actual record?`, options, answer,
      explanation: `${corrections[answer]} ${clean} The count is the denominator for accuracy and Brier; precision and recall use their own saved positive counts. Full and clean reuse the same current forecasts. Changing membership selects a different cohort; the difference is not a causal contamination estimate. Trace selection only inspects a saved operation and never changes this question. All current nine inputs, rows, counts, SSE, available metric values and reasons above come from the whole saved root.` },
    { id: 'iv65-calibration-deletion-limits', prompt: 'Fixed counterexample: all six base forecasts1/2, m=0,tau=1/2, labels=[1,0,0,1,1,0]. Also consider the default six-item deletion worksheet and a nonzero tiny residual whose square rounds to zero. Which interpretation is justified?',
      options: ['A zero two-bin gap proves perfect individual accuracy and population reliability; deletion endpoints are a 95% confidence interval', 'Upper-bin means both1/2 give gap0 with accuracy1/2 and Brier1/4; default deletion ranges describe specified omissions only; rounded square0 need not mean residual0', 'A rounded Brier0 proves exact forecast identity, so underflow flags and maximum residuals can be discarded'], answer: 1,
      explanation: 'Option 2 is correct. All-half forecasts put all six rows in the upper bin: both means are1/2, yet three decisions are wrong and each square is1/4. The lower bin has no means. Default accuracy[2/5,3/5] and Brier[19/80,27/80] are exact-real targets for these deletions, not confidence/credible intervals or probability coverage. Related handpicked items are not asserted IID. A smallest-subnormal nonzero residual can have rounded square+0: retain residual, maximum absolute residual and underflow flag/count. Likewise a rounded calibration contribution0 can coexist with a nonzero gap. None certifies real-world reliability.' },
  ];
}

function SavedTable({ label, headers, children }: { label: string; headers: string[]; children: ComponentChildren }) {
  return <div class="table-scroll" tabIndex={0} role="region" aria-label={label}><table><caption>{label}</caption><thead><tr>{headers.map(header => <th scope="col" key={header}>{header}</th>)}</tr></thead><tbody>{children}</tbody></table></div>;
}
function SavedTensor({ record }: { record: TensorRecord }) {
  return <article data-iv65-tensor={record.id} data-iv65-shape={JSON.stringify(record.shape)} data-iv65-axes={JSON.stringify(record.axes)} data-iv65-dtype={record.dtype} data-iv65-precision={record.precision}>
    <h4>{record.id}</h4><p>Shape [{record.shape.join(', ')}] · axes [{record.axes.join(', ')}] · {record.dtype} · declared display precision {record.precision}</p><p data-iv65-provenance>{record.provenance}</p>
    <SavedTable label={`${record.id}: every saved cell in original row-major storage order`} headers={['Storage index (zero-based)', 'Saved value']}>
      {record.values.map((value, index) => <tr key={index}><th scope="row">{index}</th><td data-iv65-cell={`${record.id}:${index}`} data-storage-index={index}>{show(value)}</td></tr>)}
    </SavedTable>
  </article>;
}
function SavedOperations({ steps, selectedStep }: { steps: StepRecord[]; selectedStep?: StepRecord }) {
  return <>{steps.map(step => <article key={step.id} data-iv65-step={step.id} aria-current={selectedStep?.id === step.id ? 'step' : undefined}>
    <h4 data-iv65-step-label>{step.label}</h4><p><code>{step.id}</code>{selectedStep?.id === step.id ? ' — selected saved step' : ''}</p>
    <p class="equation" data-iv65-step-equation aria-label={`Equation: ${step.equation}`}>{step.equation}</p><p data-iv65-step-explanation>{step.explanation}</p>
    <div class="operation-flow">{(['inputs', 'outputs'] as const).map(side => <div key={side}><h5>Saved {side}</h5><dl>{Object.entries(step[side]).map(([key, value]) => <div key={key}><dt>{key}</dt><dd data-iv65-operand={`${step.id}:${side}:${key}`}>{show(value)}</dd></div>)}</dl></div>)}</div>
  </article>)}</>;
}
function CohortView({ result, cohort }: { result: DefinedTextResult; cohort: string }) {
  const summary = result.outputs, stem = `reliability_${cohort}`, ids = list(result, `${cohort}MemberIds`);
  const omissions = result.steps.filter(step => step.id.startsWith(`${stem}_loo_`) && step.id.endsWith('_metrics'));
  return <section data-iv65-cohort={cohort} aria-label={`${cohort.toUpperCase()} complete saved evidence`}>
    <h3>{cohort === 'full' ? 'FULL: all six original items' : 'CLEAN: the current unexposed original items'}</h3>
    <p data-iv65-members={cohort}>Retained original IDs {memberText(result, `${cohort}MemberIds`)}. {result.texts[`${cohort}MembershipAvailability`]}</p>
    <SavedTable label={`${cohort.toUpperCase()}: saved counts, squared-error sum and rounding evidence`} headers={['Saved field', 'Saved value']}>
      {['Count', 'Correct', 'TP', 'FN', 'FP', 'TN', 'PredictedPositive', 'ActualPositive', 'SSE', 'MaxAbsoluteResidual', 'SquareUnderflowCount', 'ContributionUnderflowCount'].map(field => <tr key={field}><th scope="row">{field}</th><td data-iv65-summary={`${cohort}${field}`}>{show(summary[`${cohort}${field}`])}</td></tr>)}
    </SavedTable>
    <p>TP is a correct positive; FN a missed positive; FP a false positive; TN a correct negative. Accuracy divides Correct by Count. Brier divides the fresh squared-error sum (SSE) by Count. Precision divides TP by PredictedPositive; recall divides TP by ActualPositive. A missing denominator withholds only that metric.</p>
    <SavedTable label={`${cohort.toUpperCase()}: actual saved metrics and their availability`} headers={['Metric / meaning', 'Saved value or explicit absence', 'Saved reason']}>
      {(['Accuracy', 'Brier', 'Precision', 'Recall', 'CalibrationGap'] as const).map(field => {
        const key = `${cohort}${field}`, availability = `${cohort}${field === 'CalibrationGap' ? 'Calibration' : field}Availability`;
        return <tr key={key}><th scope="row">{field}</th><td data-iv65-metric={key}>{Object.hasOwn(summary, key) ? show(summary[key]) : 'Unavailable — no numeric value'}</td><td class="iv65-reason" data-iv65-availability={availability}>{result.texts[availability]}</td></tr>;
      })}
      {Object.hasOwn(summary, `${cohort}MaxAbsoluteBinGap`) && <tr><th scope="row">MaxAbsoluteBinGap</th><td data-iv65-metric={`${cohort}MaxAbsoluteBinGap`}>{show(summary[`${cohort}MaxAbsoluteBinGap`])}</td><td class="iv65-reason">Saved maximum occupied-bin absolute gap; inspect contribution-underflow evidence as well.</td></tr>}
    </SavedTable>
    <h4>Both fixed probability bins</h4><p>These bins group forecasts of label1, independently of tau. Exactly 1/2 belongs to the upper bin. The means compare class1 forecasts with observed class1 labels, not decision accuracy.</p>
    {[0, 1].map(bin => {
      const start = stepAt(result, `${stem}_bin${bin}_start`), finish = stepAt(result, `${stem}_bin${bin}_finish`);
      return <section key={bin} data-iv65-bin={`${cohort}:${bin}`} aria-label={`${cohort} bin ${bin}`}>
        <h5>Bin {bin}: {list(result, 'binLabels')[bin]}</h5><p>Original IDs {memberText(result, `${cohort}Bin${bin}MemberIds`)}. Saved boundaries: {entriesText(start.inputs)}.</p>
        <p class="iv65-reason" data-iv65-availability={`${cohort}Bin${bin}Availability`}>{result.texts[`${cohort}Bin${bin}Availability`]}</p>
        <SavedTable label={`${cohort} bin ${bin}: actual count and fresh probability/label sums`} headers={['Saved operand', 'Saved value']}>
          {['binN', 'cohortN', 'sumP', 'sumY'].map(field => <tr key={field}><th scope="row">{field}</th><td data-iv65-preview-operand={`${finish.id}:inputs:${field}`}>{show(finish.inputs[field])}</td></tr>)}
        </SavedTable>
        {finish.inputs.binN > 0 && <SavedTable label={`${cohort} bin ${bin}: complete saved means, gaps, weight, product and aggregate evidence`} headers={['Saved result', 'Saved value']}>
          {Object.entries(finish.outputs).map(([key, value]) => <tr key={key}><th scope="row">{key}</th><td data-iv65-preview-operand={`${finish.id}:outputs:${key}`}>{show(value)}</td></tr>)}
        </SavedTable>}
      </section>;
    })}
    <h4>Every fresh leave-one-out score and its endpoint owner</h4>
    <p class="iv65-reason" data-iv65-availability={`${cohort}LooAvailability`}>{result.texts[`${cohort}LooAvailability`]}</p>
    {omissions.length > 0 && <>
      <SavedTable label={`${cohort}: every omission in original-ID order, with fixed captured forecasts`} headers={['Omitted original ID', 'Retained original IDs', 'Retained count', 'Correct', 'Fresh SSE', 'Accuracy', 'Brier']}>
        {omissions.map(step => <tr key={step.id} data-iv65-omission={`${cohort}:${step.inputs.omittedId}`}><th scope="row">{show(step.inputs.omittedId)}</th><td>[{ids.filter(id => id !== String(step.inputs.omittedId)).join(', ')}]</td>{['n', 'correct', 'SSE'].map(field => <td key={field} data-iv65-preview-operand={`${step.id}:inputs:${field}`}>{show(step.inputs[field])}</td>)}{['accuracy', 'brier'].map(field => <td key={field} data-iv65-preview-operand={`${step.id}:outputs:${field}`}>{show(step.outputs[field])}</td>)}</tr>)}
      </SavedTable>
      <SavedTable label={`${cohort}: copied deletion endpoints and first original omission ID attaining each`} headers={['Endpoint', 'Saved score', 'Original omitted ID']}>
        {['AccuracyMin', 'AccuracyMax', 'BrierMin', 'BrierMax'].map(field => <tr key={field}><th scope="row">{field}</th><td data-iv65-summary={`${cohort}${field}`}>{show(summary[`${cohort}${field}`])}</td><td data-iv65-summary={`${cohort}${field}Id`}>{show(summary[`${cohort}${field}Id`])}</td></tr>)}
      </SavedTable>
    </>}
    <p>Deletion holds forecasts and the cutoff fixed. Each omission freshly folds the retained squares from +0, rather than subtracting from a rounded total. Strict endpoint comparisons retain the first original omission ID on equality. These are descriptive deletion scores, not confidence intervals or population reliability guarantees.</p>
  </section>;
}

function ReliabilityView({ result, selectedStep }: { result: DefinedTextResult; selectedStep?: StepRecord }) {
  const raw = words(result, 'Raw'), rows = rowSteps(result);
  return <section class="iv65-view" data-iv65-root aria-label="IV-65 complete saved six-item evaluation">
    <p class="sr-only" role="status" aria-live="polite" aria-atomic="true" data-iv65-live>
      Current whole evaluation. {cohortEvidence(result, 'full')} {cohortEvidence(result, 'clean')}
      {selectedStep && <> Selected saved step {selectedStep.id}. {selectedStep.label}. Equation: {selectedStep.equation}. {selectedStep.explanation} Inputs: {entriesText(selectedStep.inputs)}. Outputs: {entriesText(selectedStep.outputs)}.</>}
    </p>
    <h3>Six supplied answers, one disclosed rule</h3><p>{result.texts.rubric}</p>
    <p>A forecast is an authored probability that the supplied candidate meets that rule. Label1 means it does; label0 means it does not. Decision1 means the effective forecast is at least tau. The original IDs below never change when a cohort shrinks.</p>
    <SavedTable label="Every actual prompt, supplied candidate, answer, label and current saved forecast" headers={['Original ID', 'Prompt', 'Candidate', 'Correct answer', 'Label y', 'Base forecast', 'Effective forecast', 'Exposed (1=yes)', 'Prediction', 'Correct (1=yes)']}>
      {rows.map(step => {
        const id = step.inputs.id, branch = result.steps.find(frame => frame.id === `reliability_exposure_${id}` || frame.id === `reliability_copy_${id}`)!;
        return <tr key={step.id} data-iv65-row={id}><th scope="row">{id}</th><td>{list(result, 'prompts')[id]}</td><td>{list(result, 'candidates')[id]}</td><td>{list(result, 'correctAnswers')[id]}</td><td>{show(step.inputs.label)}</td><td>{show(branch.inputs.baseP)}</td><td>{show(step.inputs.effectiveP)}</td><td>{Object.hasOwn(branch.inputs, 'blend') ? '1' : '0'}</td><td>{show(step.outputs.prediction)}</td><td>{show(step.outputs.correct)}</td></tr>;
      })}
    </SavedTable>
    <p>{result.texts.provenance}</p>
    <details data-iv65-row-evidence><summary>All row errors and every executed exposure stage</summary>
      <p>For exposed IDs only: subtract labelOperand−baseP, multiply blend×delta, then add baseP+taint, with separate rounding at each stage. An unexposed row copies its base word; its absent branch has a saved reason instead of fake zero arithmetic.</p>
      {rows.map(step => {
        const id = step.inputs.id, branch = result.steps.find(frame => frame.id === `reliability_exposure_${id}` || frame.id === `reliability_copy_${id}`)!;
        return <section key={step.id} data-iv65-exposure={id} aria-label={`Original item ${id}: saved exposure and score evidence`}>
          <h4>Original item {id}</h4><p class="iv65-reason" data-iv65-availability={`row${id}ExposureAvailability`}>{result.texts[`row${id}ExposureAvailability`]}</p>
          <SavedTable label={`Item ${id}: all actual exposure/copy inputs and outputs`} headers={['Saved side', 'Field', 'Saved value']}>
            {(['inputs', 'outputs'] as const).flatMap(side => Object.entries(branch[side]).map(([key, value]) => <tr key={`${side}:${key}`}><th scope="row">{side}</th><td>{key}</td><td data-iv65-preview-operand={`${branch.id}:${side}:${key}`}>{show(value)}</td></tr>))}
          </SavedTable>
          <SavedTable label={`Item ${id}: inclusive decision, residual, square, absolute residual, underflow flag and bin`} headers={['Saved side', 'Field', 'Saved value']}>
            {(['inputs', 'outputs'] as const).flatMap(side => Object.entries(step[side]).map(([key, value]) => <tr key={`${side}:${key}`}><th scope="row">{side}</th><td>{key}</td><td data-iv65-preview-operand={`${step.id}:${side}:${key}`}>{show(value)}</td></tr>))}
          </SavedTable>
        </section>;
      })}
    </details>
    <p>FULL scores all six rows; CLEAN scores the current IDs not exposed. To compare blend0 with blend1, keep m fixed so clean membership is matched. Changing m also selects a different cohort. The current summaries and questions always read the complete saved root; Previous/Next and the step menu only select an operation to inspect.</p>
    {list(result, 'cohortOrder').map(cohort => <CohortView key={cohort} result={result} cohort={cohort} />)}
    <p>{result.texts.underflowPolicy}</p><p>{result.texts.limitsPolicy}</p>
    <details data-iv65-raw><summary>All nine current saved inputs in exact capture order</summary>
      <SavedTable label="Complete current raw9: probabilities, cutoff, exposure count and blend" headers={['Raw field', 'Saved value']}>
        {list(result, 'rawFields').map((field, index) => <tr key={field}><th scope="row">{field}</th><td data-iv65-raw-field={field}>{show(raw[index])}</td></tr>)}
      </SavedTable><p>{result.texts.inputPolicy}</p><p>{result.texts.zeroPolicy}</p>
    </details>
    <details data-iv65-storage><summary>Complete tensor fallback: all seven fields and every cell ({result.tensors.length} tensors)</summary>
      <p>Each actual tensor appears exactly once in this storage namespace, in saved order, with no truncated cells or nonexistent metric padding. Values preserve saved -0. All int32 cells are discrete VALUE; float64 cells are WORD except Raw index7 (m), which is VALUE. Declared display precision never changes the shown saved number.</p>
      {result.tensors.map(record => <SavedTensor key={record.id} record={record} />)}
    </details>
    <details data-iv65-operations><summary>Complete frame fallback: all six fields and every operand ({result.steps.length} frames)</summary>
      <p>{result.texts.tracePolicy}</p><SavedOperations steps={result.steps} selectedStep={selectedStep} />
    </details>
    <p>Open the house “Inspect all stored values, text metadata and tensor storage” disclosure below for every scalar output and alias, every text field and all policy/column arrays. The compact headline is only a preview; no complete record is truncated.</p><p>{result.texts.validationPolicy}</p>
  </section>;
}

export default function IV65Lab() {
  return <TextLessonLab id="IV-65" title="Score six disclosed forecasts, then inspect the clean evidence" initial={{ ...DEFAULT_IV65 }} controls={iv65Controls} derive={deriveIV65} exercises={exercisesIV65} textControls={[]}
    intro={<><p>Six supplied arithmetic answers already have known rubric labels. Edit a forecast or the decision cutoff, then compare probability error with decision accuracy. The starting example has accuracy1/2 and exact-real Brier7/24; the current saved values below use the actual rounded calculation.</p><p>All nine controls are native number inputs in capture order p0..p5,tau,m,blend. Forecasts, tau and blend accept continuous finite values from 0 to 1, including -0. Only m requires a whole number 0..6. Original IDs below m are declared exposed; blend deliberately uses their answer keys. This is an authored contamination example, not training, a memorization detector or a real LLM benchmark.</p><p>Try m4 then blend1 to see the full score improve by construction while clean IDs4,5 keep their own forecasts. Try m5 for one clean item or m6 for no clean evidence. A missing metric has a saved reason, not a replacement zero. Invalid drafts withhold results and grading; repair the draft or Reset example. Editing, resetting and selecting a trace step clear answers. Opening a disclosure preserves them.</p></>}
    projection={(result, selectedStep) => <ReliabilityView result={result} selectedStep={selectedStep} />}>
    <style>{`.lesson-lab[data-lesson="IV-65"]{min-width:0}.lesson-lab[data-lesson="IV-65"] .lab-controls label{min-width:0}.lesson-lab[data-lesson="IV-65"] .lab-controls input,.lesson-lab[data-lesson="IV-65"] select{width:100%;min-width:0;min-height:44px}.lesson-lab[data-lesson="IV-65"] button,.lesson-lab[data-lesson="IV-65"] summary,.lesson-lab[data-lesson="IV-65"] .answer-option{min-height:44px}.lesson-lab[data-lesson="IV-65"] .equation{white-space:pre-wrap;overflow-wrap:anywhere}.lesson-lab[data-lesson="IV-65"] .text-metadata div{min-width:0}.lesson-lab[data-lesson="IV-65"] .table-scroll{max-width:100%;overflow-x:auto}.lesson-lab[data-lesson="IV-65"] .table-scroll:focus-visible{outline:3px solid var(--focus);outline-offset:3px}.iv65-view{min-width:0}.iv65-view h3{margin-top:2rem}.iv65-view article{border-top:1px solid var(--line);padding-block:.75rem}.iv65-view caption{text-align:left;padding:.6rem;font-weight:650;color:var(--teal)}.iv65-view th,.iv65-view td{vertical-align:top}.iv65-view th,.iv65-view p,.iv65-view h4,.iv65-view h5,.iv65-view dd,.iv65-view summary{overflow-wrap:anywhere}.iv65-view .iv65-reason{white-space:normal;min-width:16ch;overflow-wrap:anywhere}.iv65-view .operation-flow{grid-template-columns:repeat(2,minmax(0,1fr));align-items:start}.iv65-view .operation-flow dl>div{flex-wrap:wrap}.iv65-view [aria-current=step]{border-left:3px solid var(--teal);padding-left:.65rem}@media(max-width:540px){.iv65-view .operation-flow{grid-template-columns:1fr}.lesson-lab[data-lesson="IV-65"] .lab-controls{grid-template-columns:1fr}}@media(prefers-reduced-motion:reduce){.lesson-lab[data-lesson="IV-65"] *{animation:none;transition:none;scroll-behavior:auto}}`}</style>
    <p>Exactly five corrective questions follow the saved evidence: vocabulary, a fixed default calculation, a cutoff edit, the current whole clean record, and calibration/deletion/underflow limits. All runtime, browser and accessibility checks remain UNRUN.</p>
  </TextLessonLab>;
}
