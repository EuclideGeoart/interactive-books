import { useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import type { StepRecord } from '../../platform/numerics';
import type { Exercise, NumericControl } from '../../ui/LessonLab';
import TextLessonLab from '../p09/TextLessonLab';
import type { DefinedTextResult } from '../p09/model/text';
import { DEFAULT_IV54, deriveIV54 } from './model/iv54';

export const iv54Controls: NumericControl[] = [
  { key: 'capacity', label: 'Capacity (enabled readout coordinates)', min: 0, max: 1, step: 1,
    choices: [{ value: 0, label: '0 — train aPlus and b; freeze aMinus at +0' }, { value: 1, label: '1 — train aPlus, aMinus and b' }] },
  { key: 'updates', label: 'Full-batch updates (start again from zero)', min: 0, max: 3, step: 1,
    choices: [{ value: 0, label: '0 — evaluate initialization only' }, { value: 1, label: '1 — one update, two evaluated stages' }, { value: 2, label: '2 — two updates, three evaluated stages' }, { value: 3, label: '3 — three updates, four evaluated stages' }] },
  { key: 'corrupt', label: 'Training label quality (validation stays clean)', min: 0, max: 1, step: 1,
    choices: [{ value: 0, label: '0 — all observed training labels are clean' }, { value: 1, label: '1 — change only train0 observed target from 1 to 1.5' }] },
  { key: 'eta', label: 'Learning rate η (eta; 2 is a valid overshoot case)', min: 0, max: 2 },
];
const show = (value: number) => Object.is(value, -0) ? '-0' : String(value);

export function exercisesIV54(result: DefinedTextResult): Exercise[] {
  const o = result.outputs;
  const enabled = o.enabledParameters;
  const noMovement = o.updates === 0
    ? 'Here updates=0: stage 0 is evaluated, all final gradients are diagnostic, and no optimizer transition occurs.'
    : o.eta === 0
      ? 'Here η=0: every requested transition and evaluation still occurs even though parameters do not move.'
      : 'Each requested update uses the observed training gradient; validation is evaluated again after the simultaneous commit.';
  return [
    { id: 'iv54-capacity-meaning', prompt: 'What does capacity=0 change in this fixed-feature regression network?',
      options: ['It removes negative training samples and changes the loss denominator from four to two', 'It freezes aMinus at +0, leaving two enabled coordinates and three stored coordinates; both features and all mathematical gradients are still computed', 'It learns a new hidden ReLU feature and proves a measured hardware speedup'], answer: 1,
      explanation: 'Capacity means which readout coordinates may change. aPlus and b remain enabled; aMinus remains stored and frozen at positive zero. Both fixed features, both forward products and all three mathematical derivatives are still computed. All four training rows remain in the objective. This count describes representational capacity, not measured speed.' },
    { id: 'iv54-fixed-initial-half-mse', prompt: 'Fixed case: capacity=1, updates=0, corrupt=0, η=1/4. At θ=[0,0,0], train targets are [1,1/2,1/2,1]. What is the observed training half-MSE and the explicit augmented row-design shape?',
      options: ['5/8 and [3,4], because the half factor can be omitted', '5/16 and [4,2], because the bias requires no coordinate', '5/16 and [4,3]: (1+1/4+1/4+1)/8, with columns phiPlus, phiMinus, 1'], answer: 2,
      explanation: 'Each error is minus its target. The squared errors sum to 5/2; divide each square by two, then average four losses: (5/2)/8=5/16. Four samples become four rows, with two fixed-feature columns and one bias column. [4,3] times θ:[3,1] gives [4,1]. The implementation adds b separately after the two products; it does not add a second bias.' },
    { id: 'iv54-fixed-frozen-update', prompt: 'Fixed case: capacity=0, updates=1, corrupt=0, η=1/4. At initialization the mathematical gradient is [-5/16,-5/16,-3/4]. What is the simultaneously committed θ after one update?',
      options: ['[5/64,0,3/16], because effective gradient=[-5/16,0,-3/4] and every proposal uses the same old θ', '[5/64,5/64,3/16], because a nonzero mathematical derivative unfreezes aMinus', '[5/64,0,3/4], because bias is added without multiplying its gradient by η'], answer: 0,
      explanation: 'Select the effective gradient first. Then 0-(1/4)(-5/16)=5/64 for aPlus and 0-(1/4)(-3/4)=3/16 for b. The mathematical aMinus derivative is still -5/16; the optimizer selects +0 for that frozen coordinate and explicitly commits +0. All three proposals use the same saved old θ and gradient before they publish together.' },
    { id: 'iv54-current-root-interpretation', prompt: `Current whole saved root: capacity=${o.capacity}, updates=${o.updates}, corrupt=${o.corrupt}, η=${show(o.eta)}; final observed train=${show(o.observedTrainHalfMSE)}, clean train=${show(o.cleanTrainHalfMSE)}, validation=${show(o.validationHalfMSE)}; enabled=${enabled}, stages=${o.stageCount}, optimizer batches=${o.optimizerBatches}, sample forwards=${o.forwardSampleEvaluations}. Which interpretation is justified? Inspection selectors do not change this case.`,
      options: ['A lower displayed validation mean proves this authored grid represents an unseen population', `The three means use the actual final θ; only observed training errors drive updates. The ${o.stageCount} evaluated stages include the final evaluation, with ${o.optimizerBatches} optimizer batches and ${o.forwardSampleEvaluations} actual sample forwards.`, 'Validation supplies gradients whenever observed and clean training losses disagree; the final gradient adds another optimizer batch'], answer: 1,
      explanation: `${noMovement} The current root stores ${o.storedParameters} coordinates, ${enabled} enabled. Corrupt=${o.corrupt} ${o.corrupt === 1 ? 'changes only train0 observed target to 1.5; clean truth stays 1' : 'keeps observed targets clean; the observed and clean losses are nevertheless computed separately'}. Validation labels never enter gradients. All eight predictions at a stage use the same θ. Final-stage gradients count as diagnostic work, not an extra update. None of these means establishes population error or universal improvement.` },
    { id: 'iv54-fixed-counterexamples-transfer', prompt: 'Fixed transfer cases: full capacity, one update. With clean labels and η=2, training half-MSE changes from 5/16 to 765/1024. At η=1/4, corrupt=1 gives validation 6969/131072 versus clean 8381/131072. What can these cases and the four omission means establish?',
      options: ['Every update improves training, and corrupted labels improve validation in general', 'The omission range is a population confidence interval, so its width certifies unseen performance', 'A valid step can overshoot; one corrupted step can accidentally lower this small validation mean. Omission means describe membership sensitivity of the same four saved losses, without retraining or a universal scaling claim'], answer: 2,
      explanation: '5/16=320/1024, so η=2 increases training loss by 445/1024 despite being a valid input. In the named η=1/4 cases, 6969<8381, so forcing noise to harm every finite-step validation result would be false. Each omission mean sums three existing validation half-losses in original order and divides by three. The subsets overlap; their min/max is descriptive, not a confidence interval, cross-validation with retraining, a test-set guarantee or evidence of frontier LLM scaling.' },
  ];
}

function SavedTable({ label, headers, children }: { label: string; headers: string[]; children: ComponentChildren }) {
  return <div class="table-scroll" tabIndex={0} role="region" aria-label={label}><table><caption>{label}</caption><thead><tr>{headers.map(header => <th scope="col" key={header}>{header}</th>)}</tr></thead><tbody>{children}</tbody></table></div>;
}
function SavedOperations({ steps, selectedStep }: { steps: StepRecord[]; selectedStep?: StepRecord }) {
  return <>{steps.map(step => <article key={step.id} data-generalization-step={step.id} aria-current={selectedStep?.id === step.id ? 'step' : undefined}>
    <h4>{step.id}: {step.label}</h4><p class="equation">{step.equation}</p><p>{step.explanation}</p>
    <div class="operation-flow">{(['inputs', 'outputs'] as const).map(side => <div key={side}><h5>Saved {side}</h5><dl>{Object.entries(step[side]).map(([key, value]) => <div key={key}><dt>{key}</dt><dd>{show(value)}</dd></div>)}</dl></div>)}</div>
  </article>)}</>;
}

function GeneralizationView({ result, selectedStep }: { result: DefinedTextResult; selectedStep?: StepRecord }) {
  const [stageChoice, setStage] = useState(0), [sampleChoice, setSample] = useState(0);
  const [coordinateChoice, setCoordinate] = useState(0), [omissionChoice, setOmission] = useState(0);
  const o = result.outputs;
  const step = (id: string) => result.steps.find(record => record.id === id)!;
  const values = (id: string) => result.tensors.find(record => record.id === id)!.values as number[];
  const names = result.texts.parameterKeys as string[], samples = result.texts.sampleKeys as string[];
  const stages = result.steps.filter(record => /^stage_\d+_stats$/.test(record.id));
  // Clamp on every new root, before indexing: reducing updates can remove the selected stage.
  const stage = Math.min(stageChoice, stages.length - 1), sample = Math.min(sampleChoice, samples.length - 1);
  const coordinate = Math.min(coordinateChoice, names.length - 1), omitted = Math.min(omissionChoice, 3);
  const p = `stage_${stage}`, theta = values(`${p}_Theta`), data = values('Data'), mask = values('EnabledMask');
  const mathematical = values(`${p}_MathematicalGradient`), effective = values(`${p}_EffectiveGradient`);
  const hasUpdate = step(`${p}_stats`).outputs.hasNextUpdate === 1;
  const update = hasUpdate ? values(`update_${stage + 1}_Update`) : undefined;
  const omissionMeans = values(`${p}_OmissionMeans`), range = values(`${p}_OmissionRange`);
  const omission = step(`${p}_omit_${omitted}`), gradient = step(`${p}_gradient_${coordinate}`);
  return <section class="generalization-view" aria-label="IV-54 saved training and validation evidence">
    <style>{`.generalization-view{min-width:0}.generalization-view h3{margin-top:2rem}.generalization-view select{width:100%;min-width:0}.generalization-view code,.generalization-view dd,.generalization-view th{overflow-wrap:anywhere}.generalization-view dd{margin-left:0}.generalization-view th,.generalization-view td{vertical-align:top}.generalization-view caption{text-align:left;padding:.6rem;font-weight:650;color:var(--teal)}.generalization-view article{border-top:1px solid var(--line);padding-block:.8rem}.generalization-view [aria-current=step]{border-left:3px solid var(--teal);padding-left:.65rem}.generalization-view .operation-flow{grid-template-columns:repeat(2,minmax(0,1fr));align-items:start}.generalization-view .operation-flow dl>div{flex-wrap:wrap}.generalization-view .generalization-inspection{background:var(--soft);padding:1rem}.lesson-lab[data-lesson="IV-54"] .lab-controls label{min-width:0}.lesson-lab[data-lesson="IV-54"] .lab-controls select{width:100%}@media(max-width:540px){.generalization-view .operation-flow{grid-template-columns:1fr}.lesson-lab[data-lesson="IV-54"] .lab-controls{grid-template-columns:1fr}}`}</style>
    <h3>Actual evaluated stages: three different questions about error</h3>
    <p data-generalization-case>Current saved case: capacity={o.capacity}, updates={o.updates}, corrupt={o.corrupt}, η={show(o.eta)}. There are {o.enabledParameters} enabled and {o.storedParameters} stored coordinates. Each raw edit starts again at θ=[+0,+0,+0].</p>
    <p>Observed training loss asks how closely predictions fit the labels used for updates. Clean training loss compares the same predictions with the original truth. Validation loss compares predictions on four distinct clean inputs held out of the gradient. Lower half-MSE means smaller average squared error; it is not an accuracy percentage or token cross-entropy.</p>
    <SavedTable label="Every actual stage: same-theta coordinates and four-point objective means" headers={['Stage / next action', 'aPlus', 'aMinus', 'b', 'Observed train half-MSE', 'Clean train half-MSE', 'Clean validation half-MSE']}>
      {stages.map(saved => {
        const s = saved.inputs.stage, state = values(`stage_${s}_Theta`);
        return <tr key={saved.id} data-generalization-stage={s}><th scope="row">{s} / {saved.outputs.hasNextUpdate === 1 ? 'then update' : 'final; diagnostic gradient only'}</th>{state.map((value, j) => <td key={j}>{show(value)}</td>)}{['observedTrainHalfMSE', 'cleanTrainHalfMSE', 'validationHalfMSE'].map(key => <td key={key}>{show(saved.outputs[key])}</td>)}</tr>;
      })}
    </SavedTable>
    <p>Stage 0 precedes every update; stage {o.finalStage} genuinely evaluates the final parameters. The table contains only saved evaluations: no fitted curve, padding, analytic optimum or interpolated measurements. More updates or enabled parameters need not improve validation. η=0 still performs requested updates; updates=0 has one evaluated stage and no update.</p>

    <div class="lab-controls generalization-inspection">
      <label for="IV-54-stage">Evaluated stage (inspection only)<select id="IV-54-stage" value={stage} onChange={event => setStage(Number(event.currentTarget.value))}>{stages.map(saved => <option key={saved.id} value={saved.inputs.stage}>Stage {saved.inputs.stage}{saved.outputs.diagnosticOnly === 1 ? ' — final diagnostic' : ' — before next update'}</option>)}</select></label>
      <label for="IV-54-sample">Sample (inspection only)<select id="IV-54-sample" value={sample} onChange={event => setSample(Number(event.currentTarget.value))}>{samples.map((name, i) => <option key={name} value={i}>{i}: {name}</option>)}</select></label>
      <label for="IV-54-coordinate">Readout coordinate (inspection only)<select id="IV-54-coordinate" value={coordinate} onChange={event => setCoordinate(Number(event.currentTarget.value))}>{names.map((name, j) => <option key={name} value={j}>{j}: {name}</option>)}</select></label>
      <label for="IV-54-omission">Omitted validation sample (inspection only)<select id="IV-54-omission" value={omitted} onChange={event => setOmission(Number(event.currentTarget.value))}>{samples.slice(4).map((name, k) => <option key={name} value={k}>{k}: omit {name}</option>)}</select></label>
    </div>
    <p role="status" aria-live="polite" aria-atomic="true">Inspecting stage {stage}, sample {samples[sample]}, coordinate {names[coordinate]}, omission {omitted}. These selectors preserve the four raw controls, trace cursor and whole-root question cases.</p>
    {selectedStep && <p data-generalization-selected-step={selectedStep.id}>Selected trace: {selectedStep.id}. Matching operations below are marked current. The trace cursor and local inspection are independent.</p>}

    <h3>All eight samples at stage {stage}</h3>
    <p>A feature is a fixed numeric input to the readout. φPlus=max(0,x) keeps the positive part; φMinus=max(0,−x) keeps the negative magnitude. Prediction=(aPlus×φPlus+aMinus×φMinus)+b. θ (theta) names the three readout coordinates. Here θ=[{theta.map(show).join(', ')}]. The features stay fixed while enabled readout coordinates learn.</p>
    <SavedTable label={`Stage ${stage}: all authored inputs, fixed features, predictions, targets and half-losses`} headers={['Sample / gradient role', 'x', 'φPlus', 'φMinus', 'Prediction', 'Clean target', 'Observed training target', 'Observed train half-loss', 'Clean half-loss']}>
      {samples.map((name, i) => {
        const row = data.slice(i * 5, i * 5 + 5), forward = step(`${p}_forward_${i}`), loss = step(`${p}_loss_${i}`);
        return <tr key={name} data-generalization-sample={i}><th scope="row">{name} / {i < 4 ? 'trains' : 'held out'}</th><td>{show(row[0])}</td><td>{show(row[1])}</td><td>{show(row[2])}</td><td>{show(forward.outputs.prediction)}</td><td>{show(row[3])}</td><td>{i < 4 ? show(loss.inputs.observedTarget) : 'Not a training label'}</td><td>{i < 4 ? show(loss.outputs.observedHalf) : 'Not in training objective'}</td><td>{show(loss.outputs.cleanHalf)}</td></tr>;
      })}
    </SavedTable>
    <p>Only train0 can have a wrong observed target: corrupt=1 changes 1 to 1.5. Original clean truth remains |x|. Validation targets never change; validation predictions can change when trained θ changes. These authored grids are distinct, nonrandom inputs with no claim of population representativeness or an unseen test set.</p>
    <details><summary>Selected sample {samples[sample]}: every feature, product, error, square and half-loss</summary><SavedOperations steps={[step(`data_${sample}`), step(`${p}_forward_${sample}`), step(`${p}_loss_${sample}`)]} selectedStep={selectedStep} /></details>
    <details><summary>Stage {stage}: all ordered objective sums and divisions</summary><p>For each point, error=prediction−target, square=error×error and half-loss=square/2. Start at +0, add four saved half-losses in original row order, then divide by 4. This is Σ error²/8. Observed and clean losses are calculated separately even when equal.</p><SavedOperations steps={['observed_mean', 'clean_mean', 'validation_mean'].map(name => step(`${p}_${name}`))} selectedStep={selectedStep} /></details>

    <h3>Mathematical gradient, effective gradient and simultaneous update</h3>
    <p>The gradient tells how the underlying real training objective changes for a small coordinate change at the saved θ. For each feature coordinate it is Σ(feature×observed error)/4. For b it is Σ observed error/4; the code sums errors directly. Validation and clean diagnostic truth never replace observed errors in this gradient.</p>
    <SavedTable label={`Stage ${stage}: all mathematical derivatives, enabled selectors and effective optimizer gradients`} headers={['Coordinate', 'Saved θ', 'Enabled selector', 'Mathematical gradient', 'Effective gradient']}>
      {names.map((name, j) => <tr key={name} data-generalization-gradient={j}><th scope="row">{name}</th><td>{show(theta[j])}</td><td>{mask[j]}</td><td>{show(mathematical[j])}</td><td>{show(effective[j])}</td></tr>)}
    </SavedTable>
    <p>A frozen aMinus can have a nonzero mathematical derivative. Capacity=0 selects effective +0 and explicitly preserves its committed +0. The selector is a conditional choice; no multiplication is invented. Both feature products and every mathematical derivative are still computed.</p>
    <SavedTable label={`Stage ${stage}: four actual observed-error contributions to ${names[coordinate]}`} headers={['Training row', 'Observed error', coordinate < 2 ? 'Fixed feature' : 'Bias contribution rule', coordinate < 2 ? 'Actual feature × error' : 'Direct error contribution', 'Ordered running sum']}>
      {samples.slice(0, 4).map((name, i) => <tr key={name}><th scope="row">{name}</th><td>{show(gradient.inputs[`error${i}`])}</td><td>{coordinate < 2 ? show(gradient.inputs[`feature${i}`]) : 'Sum the error directly'}</td><td>{show(coordinate < 2 ? gradient.outputs[`product${i}`] : gradient.inputs[`error${i}`])}</td><td>{show(gradient.outputs[`sum${i}`])}</td></tr>)}
    </SavedTable>
    <p>Divide the final sum by {gradient.inputs.divisor} to obtain {names[coordinate]} mathematical gradient {show(gradient.outputs.gradient)}.</p>
    {update ? <>
      <SavedTable label={`Update ${stage + 1}: all proposals from the same old θ, committed together`} headers={['Coordinate', 'Old', 'Mathematical gradient', 'Effective gradient', 'Enabled', 'η × effective', 'Proposed old − delta', 'Committed']}>
        {names.map((name, j) => <tr key={name} data-generalization-update={j}><th scope="row">{name}</th>{update.slice(j * 7, j * 7 + 7).map((value, k) => <td key={k}>{show(value)}</td>)}</tr>)}
      </SavedTable>
      <p>Compute delta=η×effective, proposed=old−delta, and committed=enabled?proposed:+0 for all three coordinates. No new coordinate feeds another gradient. Only then publish the vector and evaluate all eight rows again at stage {stage + 1}.</p>
      <details><summary>Selected coordinate update and simultaneous commit</summary><SavedOperations steps={[step(`update_${stage + 1}_coordinate_${coordinate}`), step(`update_${stage + 1}_commit`)]} selectedStep={selectedStep} /></details>
    </> : <p data-generalization-no-update>Stage {stage} is the final evaluation. Its three gradients are diagnostic only. No coordinate-update table, optimizer transition or extra next stage exists here.</p>}
    <details><summary>Why these derivatives work, and what the shapes mean</summary><p>One half-loss is (prediction−target)²/2. Differentiating the square gives 2×error; dividing by 2 cancels that factor. The derivative of prediction with respect to aPlus is φPlus, with respect to aMinus is φMinus, and with respect to b is 1. Average four row contributions. The fixed features do not depend on these coordinates, so this is a smooth quadratic in θ; we are not differentiating ReLU with respect to x at a kink.</p><p>For one sample, augmented feature column [φPlus,φMinus,1]ᵀ has shape [3,1], as does θ; θᵀ times that column gives one scalar. Explicitly turning four samples into rows gives F:[4,3] and Fθ:[4,1]. The implementation stores θ:[3] and adds b last after two products. Data:[8,5] stores sample × data field; stage forwards:[8,4] store sample × forward field. Named axes and every stored value are available in the house inspector below.</p><SavedOperations steps={[gradient, step(`${p}_gate`)]} selectedStep={selectedStep} /></details>

    <h3>How sensitive is validation to membership in this tiny grid?</h3>
    <p>The full stage-{stage} validation half-MSE is {show(step(`${p}_validation_mean`).outputs.mean)}. Each row below omits one of its four saved losses, adds the other three in their original order from +0, then divides by 3. There is no retraining, random draw, resplit or extra prediction.</p>
    <SavedTable label={`Stage ${stage}: all four actual validation omission means`} headers={['Omitted validation sample', 'Included original indices', 'Mean of three saved half-losses']}>
      {omissionMeans.map((mean, k) => {
        const saved = step(`${p}_omit_${k}`);
        return <tr key={k} data-generalization-omission={k}><th scope="row">{samples[k + 4]}</th><td>{[saved.inputs.included0, saved.inputs.included1, saved.inputs.included2].join(', ')}</td><td>{show(mean)}</td></tr>;
      })}
    </SavedTable>
    <p data-generalization-range>Actual omission minimum={show(range[0])}; maximum={show(range[1])}. This is descriptive membership sensitivity on four authored points. The overlapping subsets do not form a confidence interval or a cross-validation experiment with retraining. Even zero spread cannot prove zero uncertainty outside this grid. Repeated selection against this validation set can overfit the selection.</p>
    <SavedTable label={`Stage ${stage}: omission ${omitted} ordered accumulation`} headers={['Included position', 'Original validation index', 'Saved half-loss', 'Running sum']}>
      {[0, 1, 2].map(i => <tr key={i}><th scope="row">{i}</th><td>{omission.inputs[`included${i}`]}</td><td>{show(omission.inputs[`loss${i}`])}</td><td>{show(omission.outputs[`sum${i}`])}</td></tr>)}
    </SavedTable>
    <p>Last sum / {omission.inputs.divisor} = {show(omission.outputs.mean)}. Division by 3 is generally rounded in binary64 even when its input losses are exact dyadic fractions.</p>
    <details><summary>Selected omission and every actual minimum/maximum comparison</summary><SavedOperations steps={[omission, ...[1, 2, 3].map(i => step(`${p}_range_${i}`))]} selectedStep={selectedStep} /></details>

    <h3>Count the actual work separately from the requested updates</h3>
    <SavedTable label="Whole current root: actual algorithmic work and stored-record counts" headers={['Quantity', 'Actual count']}>
      {[
        ['featureMaps', 'Fixed feature maps (once)'], ['stageCount', 'Evaluated stages'], ['forwardSampleEvaluations', 'Sample forward evaluations'],
        ['gradientBatches', 'Gradient batches, including final diagnostic'], ['gradientRowContributions', 'Training rows in all gradient batches'], ['gradientContractions', 'Coordinate gradient contractions'],
        ['optimizerBatches', 'Completed optimizer batches'], ['usedForUpdateRows', 'Training rows used by optimizer batches'], ['storedCoordinateUpdateRecords', 'Stored-coordinate update records'], ['enabledCoordinateUpdates', 'Enabled-coordinate updates'],
        ['omissionMeans', 'Three-point omission means'], ['rangeComparisons', 'Minimum/maximum comparisons'], ['frames', 'Saved operation frames'], ['tensorCount', 'Saved tensors'],
      ].map(([key, label]) => <tr key={key}><th scope="row">{label}</th><td><output data-generalization-work={key}>{o[key]}</output></td></tr>)}
    </SavedTable>
    <p>There are 8 feature maps once, 8 sample forwards per evaluated stage, 4 training rows and 3 mathematical contractions per gradient batch, and 3 stored-coordinate proposal records per requested update. All gradients are computed even when one coordinate is frozen. Final gradients and omission statistics add work without adding optimizer batches. These are algorithmic counts, not FLOPs, elapsed time, throughput or hardware scaling measurements.</p>

    <details><summary>Hand-worked anchors, capacity proof and counterexamples</summary>
      <p>Fixed clean initial case: θ=[0,0,0]. Training squares are [1,1/4,1/4,1], so training half-MSE=(1+1/4+1/4+1)/8=5/16. Validation squares are [9/16,1/16,1/16,9/16], giving 5/32. Initial validation half-losses are [9/32,1/32,1/32,9/32]; omitting an endpoint gives (1/32+1/32+9/32)/3=11/96, while omitting an inner point gives 19/96. These fractions are mathematical anchors; the /3 displays are rounded.</p>
      <p>Fixed full-capacity, clean, η=1/4 first update: gPlus=(0+0−1/4−1)/4=−5/16, gMinus=(−1−1/4+0+0)/4=−5/16, and gB=(−1−1/2−1/2−1)/4=−3/4. Thus θ₁=[5/64,5/64,3/16]. At x=1, prediction=(5/64×1+5/64×0)+3/16=17/64; error=−47/64, square=2209/4096, half-loss=2209/8192. At |x|=1/2, prediction=29/128 and error=−35/128. Averaging the four actual half-losses gives train 10061/65536; validation gives 8381/131072. Capacity=0 instead commits [5/64,0,3/16].</p>
      <p>Representational proof: θ=[1,1,0] gives max(0,x)+max(0,−x)=|x| for every real x by construction. When aMinus=0, every negative input predicts the same b, so the two negative training targets 1 and 1/2 cannot both be fitted. This algebraic possibility does not say that three updates reach the ideal, that learned hidden features generalize, or that more capacity always improves validation.</p>
      <p>Fixed full-capacity, clean, one update at η=2: θ₁=[5/8,5/8,3/2]. Training errors at |x|=1 and 1/2 are 9/8 and 21/16, giving train 765/1024 &gt; 5/16=320/1024. This valid overshoot refutes guaranteed improvement. In the distinct full-capacity, one-update η=1/4 cases, corrupt=1 gives validation 6969/131072, below clean 8381/131072. One wrong label can accidentally help this small validation mean; that is no general benefit of corruption.</p>
      <p>The underlying observed objective is quadratic, so its exact-real centered difference has zero truncation error. An exact binary64 arithmetic proof is restricted to η=1/4 or 2, stages 0..3, either capacity/quality choice, enabled coordinates and h=2⁻¹². It requires distinct exactly represented endpoints and bounds on every operation; signed-zero words need separate treatment. It excludes omission /3 statistics and does not extend to arbitrary η. Displayed decimals are round-trip strings of saved binary64 numbers, not exact-real fractions.</p>
    </details>
    <p>IV-52 used cross-entropy on a frozen decoder readout. Here a deliberately smaller scalar regression network uses fixed ReLU features and half-MSE so capacity, compute, label quality and evaluation membership are inspectable. This short authored experiment cannot establish universal LLM scaling laws, natural-text generalization or frontier performance. Part XIV builds on the distinction between changing parameters and evaluating an adaptation.</p>
  </section>;
}

export default function IV54Lab() {
  return <TextLessonLab id="IV-54" title="Scaling Limits and Generalization" initial={{ ...DEFAULT_IV54 }}
    textControls={[]} controls={iv54Controls} derive={deriveIV54} exercises={exercisesIV54}
    intro={<><p>Try to predict |x|, the distance of a number from zero. A tiny network has two fixed ReLU features and three stored readout coordinates. Change capacity, update count, one known wrong training label or the learning rate; compare fitting the observed labels with error against clean truth and held-out inputs.</p><p>This is an authored toy experiment with a fresh zero initialization after each edit. The stage table shows actual saved evaluations, including final parameters, and the inspectors explain every operation. The four-point validation grid is small and nonrandom.</p></>}
    projection={(result, selectedStep) => <GeneralizationView result={result} selectedStep={selectedStep} />}>
    <p>Exactly five graded questions follow the saved calculation. Fixed cases state all four inputs; the live case uses the whole current root. Local inspection preserves answers and numerical state; raw edits, reset and trace navigation clear answers.</p>
  </TextLessonLab>;
}
