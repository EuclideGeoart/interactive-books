import { useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import type { StepRecord } from '../../platform/numerics';
import type { Exercise, NumericControl } from '../../ui/LessonLab';
import TextLessonLab from '../p09/TextLessonLab';
import type { DefinedTextResult } from '../p09/model/text';
import { DEFAULT_IV55, deriveIV55 } from './model/iv55';

export const iv55Controls: NumericControl[] = [
  { key: 'preUpdates', label: 'PRE updates from zero (learning rate fixed at 0.5)', min: 0, max: 3, step: 1,
    choices: [{ value: 0, label: '0 — no pretraining; evaluate zero weights' }, { value: 1, label: '1 — one PRE update' }, { value: 2, label: '2 — two PRE updates' }, { value: 3, label: '3 — three PRE updates' }] },
  { key: 'updates', label: 'ADAPT updates (each of prepared and fresh)', min: 0, max: 3, step: 1,
    choices: [{ value: 0, label: '0 — evaluate both starts only' }, { value: 1, label: '1 — one update per ADAPT cohort' }, { value: 2, label: '2 — two updates per ADAPT cohort' }, { value: 3, label: '3 — three updates per ADAPT cohort' }] },
  { key: 'scope', label: 'ADAPT scope (PRE always trains all four weights)', min: 0, max: 1, step: 1,
    choices: [{ value: 0, label: '0 — train W00, W01, W10 and W11' }, { value: 1, label: '1 — train W00 and W11; freeze the old cross weights' }] },
  { key: 'eta', label: 'ADAPT learning rate η (eta; from 0 to 2)', min: 0, max: 2 },
];
const show = (value: number) => Object.is(value, -0) ? '-0' : String(value);

export function exercisesIV55(result: DefinedTextResult): Exercise[] {
  const o = result.outputs;
  const unchanged = ['adapt', 'fresh'].every(key => {
    const weights = result.tensors.find(record => record.id === `${key}_StageWeights`)!.values;
    return weights.slice(-4).every((value, j) => value === weights[j]);
  });
  const movement = o.updates === 0
    ? 'Here updates=0: both ADAPT starts are evaluated with diagnostic gradients and no ADAPT transition.'
    : o.eta === 0
      ? 'Here η is zero: all requested transitions and evaluations remain counted although weight magnitudes do not move; saved zero signs are still retained.'
      : unchanged
        ? 'Here both ADAPT final weight vectors equal their starts numerically despite requested transitions. Very small positive η can round away changes; an update count does not certify a strict loss decrease.'
        : 'Read the saved final losses directly. Requested transitions do not by themselves certify a strict loss decrease or a universal advantage from preparation.';
  return [
    { id: 'iv55-transfer-meaning', prompt: 'In this lab, what changes when the prepared network moves from PRE to ADAPT?',
      options: ['The hidden ReLU features are learned again and validation targets supply the gradient', 'The target rule changes from copying the features to Tφ; the actual final PRE weights are copied as the ADAPT start, and the selected readout weights may then change', 'A historical language-model checkpoint is loaded and its token accuracy is measured'], answer: 1,
      explanation: 'PRE learns two numeric feature-copy outputs from zero. ADAPT wants a different pair of numeric outputs on the same inputs and fixed features. Prepared ADAPT copies the actual final PRE weights; fresh ADAPT starts at zero with the same ADAPT labels, η, scope and update count. Only training errors drive gradients. No hidden feature or Transformer is trained here.' },
    { id: 'iv55-fixed-pre-shapes-loss', prompt: 'Fixed case: preUpdates=1, updates=0, scope=0, η=1/2 (PRE η is also fixed at 1/2). At PRE stage 1, W=diag(5/32,5/32). For x=−1, what are the prediction, sample loss and four-sample row-batch prediction shape?',
      options: ['[0,5/32], 729/2048, and [4,2] from F:[4,2] times Wᵀ:[2,2]', '[5/32,0], 729/1024, and [2,4] from W times F without a transpose', '[0,5/32], 729/8192, and [4,1] because both outputs share one loss'], answer: 0,
      explanation: 'φ=[0,1]ᵀ. Four products give output0=0+0=0 and output1=0+5/32=5/32. PRE target=[0,1], so errors=[0,−27/32], squares=[0,729/1024], halves=[0,729/2048], and their sum is 729/2048. This is one sample, before averaging four sample losses. Four feature rows times the transposed readout give four rows of two outputs. The PRE training mean is 3645/16384.' },
    { id: 'iv55-fixed-frozen-proposals', prompt: 'Fixed case: preUpdates=2, updates=1, scope=1, η=1/2. Prepared ADAPT starts at W=[295/1024,0,0,295/1024] with mathematical gradient [−3645/16384,−5/32,+5/32,−3645/16384]. What is the simultaneous committed W in row-major order?',
      options: ['[13085/32768,5/64,−5/64,13085/32768], because a nonzero derivative unfreezes its weight', '[13085/32768,0,0,13085/32768], because effective=[−3645/16384,+0,+0,−3645/16384] and frozen commits copy their old words', '[295/1024,0,0,295/1024], because freezing two entries disables the entire optimizer'], answer: 1,
      explanation: '295/1024−(1/2)(−3645/16384)=9440/32768+3645/32768=13085/32768 for each diagonal. Mathematical cross derivatives still exist, but their effective gradients are +0. All four delta/proposal calculations use the same old state; the disabled coordinates commit the old value, including its zero sign, rather than an invented reset. A final diagnostic evaluation follows with no extra update.' },
    { id: 'iv55-current-root-interpretation', prompt: `Current whole saved root: preUpdates=${o.preUpdates}, updates=${o.updates}, scope=${o.scope}, η=${show(o.eta)} (PRE η=${show(o.preEta)}). Final ADAPT validation: prepared=${show(o.fineTunedValidationLoss)}, fresh=${show(o.freshValidationLoss)}, memorizer=${show(o.memorizerValidationLoss)}; train: prepared=${show(o.fineTunedTrainLoss)}, fresh=${show(o.freshTrainLoss)}, memorizer=${show(o.memorizerTrainLoss)}. Saved stages=${o.stageCount}, optimizer batches=${o.optimizerBatches}, gradient rows=${o.gradientRowContributions}, gradient products=${o.gradientProducts}. Which reading is justified? Local inspection does not change this case.`,
      options: ['Every requested batch strictly improves held-out loss, even when η=0 or too small to change a stored weight', `Prepared and fresh use the same ADAPT objective and settings. The ${o.stageCount} saved stages include three final diagnostic gradients; ${o.optimizerBatches} optimizer batches use training errors. The memorizer copies matching labels and otherwise keeps saved unadapted predictions.`, 'The PRE loss and ADAPT loss measure identical targets, and dictionary comparisons count as neural forward passes'], answer: 1,
      explanation: `${movement} ${o.preUpdates === 0 ? 'preUpdates=0 means no pretraining occurred; prepared and fresh have the same numerical initialization.' : `PRE really performs ${o.preUpdates} updates at fixed η=0.5 before its weights are copied.`} The current root has PRE/prepared/fresh stage counts ${o.pretrainingStages}/${o.preparedAdaptStages}/${o.freshAdaptStages}; ${o.gradientRowContributions} counts four training rows per gradient batch, whereas ${o.gradientProducts} counts sixteen coordinate-by-row multiplications per batch. All four mathematical gradients exist, with ${o.trainableAdaptParameters} enabled ADAPT weights. Final diagnostics and dictionary scans add no SGD batches. Positive subnormal η may leave stored values unchanged; inspect actual losses without assuming strict improvement. These authored rays do not establish a population result.` },
    { id: 'iv55-fixed-memorizer-counterexample', prompt: 'Fixed case: preUpdates=2, updates=1, scope=0, η=1/2. The dictionary has ADAPT training loss 0 and validation loss 3967925/33554432, while fine-tuned validation is 2892617325/34359738368. What does the lookup demonstrate?',
      options: ['Zero training loss proves the dictionary learned the ADAPT rule on all inputs and needs no extra storage', 'Every memorizer has worse population performance, and the four held-out magnitudes prove universal transfer', 'Training-label copies can fit all four keys exactly while the four missing keys retain unadapted saved PRE predictions; training fit alone does not guarantee held-out adaptation'], answer: 2,
      explanation: 'All eight queries compare all four keys: 32 comparisons, four matches and four misses. Hits copy a dictionary target pair at physical flat positions 3j+1 and 3j+2; misses copy that same sample’s saved final-PRE pair at 2s and 2s+1. Its twelve extra numeric slots are four keys plus eight target values, alongside four retained prepared weights. No extra neural forward or SGD step is performed. The held-out grid tests only rescaled versions of the same two feature rays, not a population or a universal transfer benefit.' },
  ];
}

function SavedTable({ label, headers, children }: { label: string; headers: string[]; children: ComponentChildren }) {
  return <div class="table-scroll" tabIndex={0} role="region" aria-label={label}><table><caption>{label}</caption><thead><tr>{headers.map(header => <th scope="col" key={header}>{header}</th>)}</tr></thead><tbody>{children}</tbody></table></div>;
}
function SavedOperations({ steps, selectedStep }: { steps: StepRecord[]; selectedStep?: StepRecord }) {
  return <>{steps.map(step => <article key={step.id} data-transfer-step={step.id} aria-current={selectedStep?.id === step.id ? 'step' : undefined}>
    <h4>{step.id}: {step.label}</h4><p class="equation">{step.equation}</p><p>{step.explanation}</p>
    <div class="operation-flow">{(['inputs', 'outputs'] as const).map(side => <div key={side}><h5>Saved {side}</h5><dl>{Object.entries(step[side]).map(([key, value]) => <div key={key}><dt>{key}</dt><dd>{show(value)}</dd></div>)}</dl></div>)}</div>
  </article>)}</>;
}

function TransferView({ result, selectedStep }: { result: DefinedTextResult; selectedStep?: StepRecord }) {
  const [cohortChoice, setCohort] = useState(1), [stageChoice, setStage] = useState(0);
  const [sampleChoice, setSample] = useState(0), [coordinateChoice, setCoordinate] = useState(0);
  const o = result.outputs;
  const step = (id: string) => result.steps.find(record => record.id === id)!;
  const values = (id: string) => result.tensors.find(record => record.id === id)!.values as number[];
  const cohorts = result.texts.cohortKeys as string[], labels = result.texts.cohortLabels as string[];
  const names = result.texts.parameterKeys as string[], samples = result.texts.sampleKeys as string[];
  // Bound every local index on each new root before lookup; either P or U can remove a stage.
  const cohort = Math.max(0, Math.min(cohortChoice, cohorts.length - 1)), key = cohorts[cohort];
  const stages = values(`${key}_StageMetrics`).length / 2;
  const stage = Math.max(0, Math.min(stageChoice, stages - 1));
  const sample = Math.max(0, Math.min(sampleChoice, samples.length - 1));
  const coordinate = Math.max(0, Math.min(coordinateChoice, names.length - 1));
  const p = `${key}_stage_${stage}`, weights = values(`${p}_Weights`), data = values('Data');
  const mask = values(`${p}_Mask`), mathematical = values(`${p}_MathematicalGradient`), effective = values(`${p}_EffectiveGradient`);
  const stats = step(`${p}_stats`), gradient = step(`${p}_gradient_${coordinate}`);
  const hasUpdate = stats.outputs.hasNextUpdate === 1;
  const update = hasUpdate ? values(`${key}_update_${stage + 1}_Update`) : undefined;
  const dictionary = values('memorizer_Dictionary'), comparisons = values('memorizer_Comparisons'), selections = values('memorizer_Selections');
  const stageRows = (cohortKey: string) => {
    const metrics = values(`${cohortKey}_StageMetrics`), states = values(`${cohortKey}_StageWeights`);
    return Array.from({ length: metrics.length / 2 }, (_, s) => {
      const saved = step(`${cohortKey}_stage_${s}_stats`);
      return <tr key={`${cohortKey}-${s}`} data-transfer-stage={`${cohortKey}-${s}`}><th scope="row">{cohortKey} {s} / {saved.outputs.hasNextUpdate === 1 ? 'then update' : 'final diagnostic only'}</th>{states.slice(4 * s, 4 * s + 4).map((value, j) => <td key={j}>{show(value)}</td>)}<td>{show(metrics[2 * s])}</td><td>{show(metrics[2 * s + 1])}</td></tr>;
    });
  };
  const stageHeaders = ['Cohort / stage / next action', 'W00', 'W01', 'W10', 'W11', 'Train mean', 'Held-out mean'];
  return <section class="transfer-view" aria-label="IV-55 saved pretraining and transfer evidence">
    <style>{`.transfer-view{min-width:0}.transfer-view h3{margin-top:2rem}.transfer-view select{width:100%;min-width:0}.transfer-view code,.transfer-view dd,.transfer-view th{overflow-wrap:anywhere}.transfer-view dd{margin-left:0}.transfer-view th,.transfer-view td{vertical-align:top}.transfer-view caption{text-align:left;padding:.6rem;font-weight:650;color:var(--teal)}.transfer-view article{border-top:1px solid var(--line);padding-block:.8rem}.transfer-view [aria-current=step]{border-left:3px solid var(--teal);padding-left:.65rem}.transfer-view .operation-flow{grid-template-columns:repeat(2,minmax(0,1fr));align-items:start}.transfer-view .operation-flow dl>div{flex-wrap:wrap}.transfer-view .transfer-inspection{background:var(--soft);padding:1rem}.lesson-lab[data-lesson="IV-55"] .lab-controls label{min-width:0}.lesson-lab[data-lesson="IV-55"] .lab-controls select{width:100%}.transfer-view .table-scroll:focus-visible{outline:3px solid var(--focus);outline-offset:3px}@media(max-width:540px){.transfer-view .operation-flow{grid-template-columns:1fr}.lesson-lab[data-lesson="IV-55"] .lab-controls{grid-template-columns:1fr}}@media(prefers-reduced-motion:reduce){.transfer-view *{animation:none;transition:none;scroll-behavior:auto}}`}</style>
    <h3>First learn PRE; then compare the same ADAPT objective</h3>
    <p data-transfer-case>Whole current case: preUpdates={o.preUpdates}, updates={o.updates}, scope={o.scope}, η={show(o.eta)}. PRE always uses η={show(o.preEta)} and all four weights. There are {o.storedParameters} stored weights and {o.trainableAdaptParameters} enabled ADAPT weights. Every raw edit starts the complete experiment again from zero.</p>
    <p>A parameter is a stored number that learning can change. A readout multiplies fixed features by those parameters to predict outputs. PRE (pretraining) first learns to copy two features. ADAPT (adaptation or fine-tuning) asks for a new target pair; the prepared cohort (comparison group) starts with the actual final PRE weights, while fresh starts at zero. Their data, loss rule, update count, scope and ADAPT η agree.</p>
    <SavedTable label="PRE objective only: every saved stage and weight" headers={stageHeaders}>{stageRows('pre')}</SavedTable>
    <p>PRE targets are [φPlus,φMinus]. Its loss measures feature copying. A smaller PRE loss and a larger ADAPT loss can describe the same W because the targets differ. The next table changes targets to [φPlus+φMinus/2,−φPlus/2+φMinus] for both cohorts.</p>
    <SavedTable label="ADAPT objective: every saved prepared and fresh stage and weight" headers={stageHeaders}>{stageRows('adapt')}{stageRows('fresh')}</SavedTable>
    <SavedTable label="Whole current root: final ADAPT comparison" headers={['Method', 'ADAPT training mean', 'ADAPT held-out mean', 'Initialization / prediction rule']}>
      <tr data-transfer-final="prepared"><th scope="row">Prepared adaptation</th><td>{show(o.fineTunedTrainLoss)}</td><td>{show(o.fineTunedValidationLoss)}</td><td>Copy actual final PRE W, then {o.updates} ADAPT steps</td></tr>
      <tr data-transfer-final="fresh"><th scope="row">Fresh adaptation</th><td>{show(o.freshTrainLoss)}</td><td>{show(o.freshValidationLoss)}</td><td>Positive-zero W, then {o.updates} ADAPT steps</td></tr>
      <tr data-transfer-final="memorizer"><th scope="row">Constructed memorizer</th><td>{show(o.memorizerTrainLoss)}</td><td>{show(o.memorizerValidationLoss)}</td><td>Copy training labels on hits; saved unadapted PRE predictions on misses</td></tr>
    </SavedTable>
    <p data-transfer-zero-policy>{o.preUpdates === 0 ? 'P=0: no pretraining occurred; prepared and fresh start at the same numerical zero weights. ' : `P=${o.preUpdates}: the prepared start copies genuinely evaluated PRE weights. `}{o.updates === 0 ? 'U=0: only the two ADAPT initial states are evaluated; neither is updated. ' : `U=${o.updates}: each ADAPT cohort performs this many requested transitions. `}{o.eta === 0 ? 'ADAPT η=0: requested transitions and evaluations still occur without changing weight magnitudes; signed-zero arithmetic remains visible.' : 'A positive η can be too small to change a stored weight after rounding. Counts alone do not imply strict improvement.'}</p>

    <div class="lab-controls transfer-inspection">
      <label for="IV-55-cohort">Cohort (inspection only)<select id="IV-55-cohort" value={cohort} onChange={event => setCohort(Number(event.currentTarget.value))}>{cohorts.map((name, i) => <option key={name} value={i}>{i}: {labels[i]}</option>)}</select></label>
      <label for="IV-55-stage">Evaluated stage (inspection only)<select id="IV-55-stage" value={stage} onChange={event => setStage(Number(event.currentTarget.value))}>{Array.from({ length: stages }, (_, s) => <option key={s} value={s}>Stage {s}{s === stages - 1 ? ' — final diagnostic' : ' — before next update'}</option>)}</select></label>
      <label for="IV-55-sample">Sample (inspection only)<select id="IV-55-sample" value={sample} onChange={event => setSample(Number(event.currentTarget.value))}>{samples.map((name, i) => <option key={name} value={i}>{i}: {name}</option>)}</select></label>
      <label for="IV-55-coordinate">Readout coordinate (inspection only)<select id="IV-55-coordinate" value={coordinate} onChange={event => setCoordinate(Number(event.currentTarget.value))}>{names.map((name, j) => <option key={name} value={j}>{j}: {name}</option>)}</select></label>
    </div>
    <p role="status" aria-live="polite" aria-atomic="true" data-transfer-inspection>Inspecting {labels[cohort]}, stage {stage}, sample {samples[sample]}, coordinate {names[coordinate]}. These selectors only read the saved root; they preserve the raw controls, trace cursor and graded answers.</p>
    {selectedStep && <p data-transfer-selected-step={selectedStep.id}>Selected trace: {selectedStep.id}. Matching operations below are marked current; the trace cursor and local inspection are independent.</p>}

    <h3>{key} stage {stage}: inputs, both outputs and losses</h3>
    <p>φ (phi) names a feature column: φPlus=max(0,x), φMinus=max(0,−x). ReLU means keeping a positive part and replacing a negative part by zero. W is a 2×2 matrix: rows select output 0 or 1, columns select φPlus or φMinus. Here W=[{weights.map(show).join(', ')}] in row-major order 00,01,10,11. W:[2,2] times φ:[2,1] gives prediction:[2,1], with four products and two sums, no bias or softmax.</p>
    <SavedTable label={`${key} stage ${stage}: all eight samples, targets, predictions and losses`} headers={['Sample / role', 'x', 'φPlus', 'φMinus', 'PRE target 0', 'PRE target 1', 'ADAPT target 0', 'ADAPT target 1', 'Prediction 0', 'Prediction 1', 'Current-task sample loss']}>
      {samples.map((name, i) => {
        const row = data.slice(7 * i, 7 * i + 7), forward = step(`${p}_forward_${i}`), loss = step(`${p}_loss_${i}`);
        return <tr key={name} data-transfer-sample={i}><th scope="row">{name} / {i < 4 ? 'training' : 'held out'}</th>{row.map((value, j) => <td key={j}>{show(value)}</td>)}<td>{show(forward.outputs.prediction0)}</td><td>{show(forward.outputs.prediction1)}</td><td>{show(loss.outputs.sampleLoss)}</td></tr>;
      })}
    </SavedTable>
    <p>Current task: {cohort === 0 ? 'PRE feature-copy targets' : 'ADAPT transformed targets'}. A target is the desired numeric answer; an error is prediction minus target. Each sample loss is error0²/2 + error1²/2. Add four saved sample losses in order from +0, then divide by 4 to get each dataset mean. Sum the two output half-losses before averaging samples; do not divide the sum of sample losses by 8. Training rows alone drive gradients; held-out rows only evaluate W.</p>
    <details><summary>All eight forwards: every product and sum at the saved W</summary><SavedTable label={`${key} stage ${stage}: four products and two output sums per sample`} headers={['Sample', 'W00 × φPlus', 'W01 × φMinus', 'W10 × φPlus', 'W11 × φMinus', 'Prediction 0', 'Prediction 1']}>
      {samples.map((name, i) => <tr key={name}><th scope="row">{name}</th>{values(`${p}_Forward`).slice(6 * i, 6 * i + 6).map((value, j) => <td key={j}>{show(value)}</td>)}</tr>)}
    </SavedTable></details>
    <details><summary>All eight two-output losses and both ordered means</summary><SavedTable label={`${key} stage ${stage}: targets, errors, squares, halves and sample sums`} headers={['Sample', ...(result.texts.lossFields as string[])]}>
      {samples.map((name, i) => <tr key={name}><th scope="row">{name}</th>{values(`${p}_Loss`).slice(9 * i, 9 * i + 9).map((value, j) => <td key={j}>{show(value)}</td>)}</tr>)}
    </SavedTable><SavedOperations steps={[step(`${p}_mean_0`), step(`${p}_mean_1`)]} selectedStep={selectedStep} /></details>
    <details><summary>Selected sample: actual feature construction, forward and loss operands</summary><SavedOperations steps={[step(`data_${sample}`), step(`${p}_forward_${sample}`), step(`${p}_loss_${sample}`)]} selectedStep={selectedStep} /></details>

    <h3>Why the gradient can exist for a frozen weight</h3>
    <p>A mathematical gradient G tells how the underlying real training mean changes for a small weight change. For W[o,i], o names an output and i a feature. Differentiating error²/2 gives error, then multiplying by the prediction’s derivative gives error[o]×φ[i]. Sum these contributions over four training rows and divide by 4. Features stay fixed, so this is a smooth quadratic in W even though ReLU as a function of x has a corner.</p>
    <SavedTable label={`${key} stage ${stage}: four mathematical and effective gradients`} headers={['Coordinate', 'Saved W', 'Enabled', 'Mathematical G', 'Effective G']}>
      {names.map((name, j) => <tr key={name} data-transfer-gradient={j}><th scope="row">{name}</th><td>{show(weights[j])}</td><td>{mask[j]}</td><td>{show(mathematical[j])}</td><td>{show(effective[j])}</td></tr>)}
    </SavedTable>
    <p>Enabled=1 selects the mathematical derivative; enabled=0 selects effective +0. A disabled weight can still have a nonzero mathematical derivative. PRE always enables all four; diagonal ADAPT freezes cross weights W01/W10. Frozen means preserve the old stored value, including a nonzero value or −0; it never means force the weight to zero.</p>
    <SavedTable label={`${key} stage ${stage}: four training contributions to ${names[coordinate]}`} headers={['Training row', 'Error for selected output', 'Selected fixed feature', 'Error × feature', 'Ordered running sum']}>
      {samples.slice(0, 4).map((name, i) => <tr key={name}><th scope="row">{name}</th><td>{show(gradient.inputs[`error${i}`])}</td><td>{show(gradient.inputs[`feature${i}`])}</td><td>{show(gradient.outputs[`contribution${i}`])}</td><td>{show(gradient.outputs[`sum${i}`])}</td></tr>)}
    </SavedTable>
    <p>Final running sum / {gradient.inputs.divisor} = {show(gradient.outputs.mathematical)} for {names[coordinate]}. Four row contributions here become sixteen products across all four coordinates, even at a final diagnostic stage.</p>
    {update ? <>
      <SavedTable label={`${key} update ${stage + 1}: four proposals from the same old W`} headers={['Coordinate', ...(result.texts.updateFields as string[])]}>
        {names.map((name, j) => <tr key={name} data-transfer-update={j}><th scope="row">{name}</th>{update.slice(7 * j, 7 * j + 7).map((value, k) => <td key={k}>{show(value)}</td>)}</tr>)}
      </SavedTable>
      <p>η (eta) is the step size: delta=η×effective, proposed=old−delta. Compute these for all four coordinates from the same old W; enabled coordinates commit their proposals and frozen coordinates commit their exact old words. Publish all four together, then evaluate the new state. This selected cohort uses η={show(step(`${key}_initial`).inputs.eta)}.</p>
      <details><summary>Selected coordinate proposal and simultaneous commit</summary><SavedOperations steps={[step(`${key}_update_${stage + 1}_coordinate_${coordinate}`), step(`${key}_update_${stage + 1}_commit`)]} selectedStep={selectedStep} /></details>
    </> : <p data-transfer-no-update>{key} stage {stage} is its final evaluated state. All four gradients are diagnostic only. No proposal table, optimizer transition or extra next stage exists here.</p>}
    <details><summary>Exact initialization, mask selection and stage boundary</summary><SavedOperations steps={[step(`${key}_initial`), gradient, step(`${p}_mask`), stats]} selectedStep={selectedStep} /></details>

    <h3>A lookup can fit training without adapting held-out predictions</h3>
    <p>The memorizer is an explicit dictionary, not another trained network. Store each of the four training x keys with its two ADAPT targets. On a matching input, copy that label pair; on a miss, copy the same sample’s already saved final-PRE predictions. No new neural forward, gradient or SGD step is called. There are {o.dictionaryExtraSlots} extra numeric dictionary slots plus {o.retainedPreparedWeights} already retained prepared weights; this is no measured byte or time claim.</p>
    <SavedTable label="Memorizer: four actual dictionary rows" headers={['Training key index j', 'x', 'ADAPT target 0', 'ADAPT target 1']}>
      {[0, 1, 2, 3].map(j => <tr key={j} data-transfer-dictionary={j}><th scope="row">{j}</th>{dictionary.slice(3 * j, 3 * j + 3).map((value, k) => <td key={k}>{show(value)}</td>)}</tr>)}
    </SavedTable>
    <SavedTable label="Memorizer: all eight selections and physical source indices" headers={['Sample', ...(result.texts.selectionFields as string[])]}>
      {samples.map((name, i) => <tr key={name} data-transfer-selection={i}><th scope="row">{name}</th>{selections.slice(9 * i, 9 * i + 9).map((value, j) => <td key={j}>{show(value)}</td>)}</tr>)}
    </SavedTable>
    <p>match=−1 means no key matched. sourceKind=0 means dictionary, whose actual [4,3] storage includes x: targets are at 3j+1 and 3j+2, not 2j and 2j+1. sourceKind=1 means the saved prepared prediction array [8,2]: sample s has positions 2s and 2s+1. sourceSample identifies j on a hit and s on a miss. source0/source1 are copied to prediction0/prediction1. The selector record includes matchedDictionary operands only on a hit; it never invents zeros for a missing pair.</p>
    <details><summary>All 32 key comparisons, including after a match</summary><SavedTable label="Memorizer: all 32 comparisons and first-match decisions" headers={['Sample / key index', ...(result.texts.comparisonFields as string[])]}>
      {samples.flatMap((name, i) => [0, 1, 2, 3].map(j => <tr key={`${i}-${j}`} data-transfer-comparison={`${i}-${j}`}><th scope="row">{name} / {j}</th>{comparisons.slice((4 * i + j) * 5, (4 * i + j) * 5 + 5).map((value, k) => <td key={k}>{show(value)}</td>)}</tr>))}
    </SavedTable><p>Start oldMatch at −1. At every key compare x==keyX, then retain the first matching index. All four comparisons occur even after a hit; coherent duplicate keys at the helper boundary would still select the first one. The fixed data has {o.memorizerMatches} matches and {o.memorizerMisses} misses.</p></details>
    <details><summary>Memorizer losses for all eight selected pairs and both means</summary><SavedTable label="Memorizer: all eight ADAPT losses from selected predictions" headers={['Sample', ...(result.texts.lossFields as string[])]}>
      {samples.map((name, i) => <tr key={name}><th scope="row">{name}</th>{values('memorizer_Loss').slice(9 * i, 9 * i + 9).map((value, j) => <td key={j}>{show(value)}</td>)}</tr>)}
    </SavedTable><SavedOperations steps={[step('memorizer_mean_0'), step('memorizer_mean_1')]} selectedStep={selectedStep} /></details>
    <details><summary>Selected memorizer sample: scan, branch-specific operands and loss</summary><SavedOperations steps={[step('memorizer_dictionary'), step(`memorizer_scan_${sample}`), step(`memorizer_select_${sample}`), step(`memorizer_loss_${sample}`)]} selectedStep={selectedStep} /></details>
    <p data-transfer-memorizer-limit>Actual dictionary training mean={show(o.memorizerTrainLoss)}; held-out mean={show(o.memorizerValidationLoss)}. The held-out fallback keeps the unadapted prepared ADAPT mean={show(o.preparedInitialValidationLoss)}, irrespective of the fine-tuning steps. Zero training loss follows from the actual selected-label subtractions, and does not imply the ADAPT rule was learned on missing keys.</p>

    <h3>Count evaluations, updates and dictionary work separately</h3>
    <SavedTable label="Whole current root: actual work and record counts" headers={['Quantity', 'Actual count']}>
      {[
        ['featureMaps', 'Fixed feature maps (once)'], ['featureNegations', 'Feature negations'], ['featureMaxSelections', 'ReLU max selections'],
        ['preTargetCopies', 'PRE target copies'], ['adaptTargetScalings', 'ADAPT target half-scalings'], ['adaptTargetAdditions', 'ADAPT target additions'], ['preparedWeightCopies', 'Prepared weight copies'],
        ['pretrainingStages', 'PRE evaluated stages'], ['preparedAdaptStages', 'Prepared ADAPT evaluated stages'], ['freshAdaptStages', 'Fresh ADAPT evaluated stages'],
        ['stageCount', 'Total network stages S'], ['forwardSampleEvaluations', 'Network sample forwards'], ['forwardProducts', 'Forward products'], ['forwardSums', 'Forward output sums'],
        ['gradientBatches', 'Gradient batches (including final diagnostics)'], ['gradientContractions', 'Coordinate gradient contractions'], ['gradientRowContributions', 'Training rows in gradient batches (4S)'], ['gradientProducts', 'Coordinate-by-row gradient multiplications (16S)'],
        ['optimizerBatches', 'Completed optimizer batches K'], ['usedForUpdateRows', 'Rows used by optimizer batches'], ['storedCoordinateUpdateRecords', 'All-coordinate proposal records'], ['enabledCoordinateUpdates', 'Enabled-coordinate commits'], ['finalDiagnosticBatches', 'Final diagnostic gradient batches'],
        ['lossSampleEvaluations', 'Loss sample evaluations (networks plus memorizer)'], ['lossComponentErrors', 'Component errors'], ['lossSquares', 'Error squares'], ['lossHalfDivisions', 'Half-loss divisions'], ['lossOutputSums', 'Two-output half-loss sums'], ['orderedLossAdditions', 'Ordered loss accumulation additions'], ['datasetMeanDivisions', 'Dataset mean divisions'],
        ['memorizerComparisons', 'Dictionary key comparisons'], ['memorizerSelections', 'Dictionary prediction selections'], ['memorizerMatches', 'Dictionary matches'], ['memorizerMisses', 'Dictionary misses'], ['dictionaryExtraSlots', 'Extra numeric dictionary slots'], ['retainedPreparedWeights', 'Retained prepared weights'],
        ['memorizerForwardEvaluations', 'Extra memorizer neural forwards'], ['memorizerGradientBatches', 'Memorizer gradient batches'], ['memorizerOptimizerBatches', 'Memorizer optimizer batches'], ['frames', 'Saved operation frames'], ['tensorCount', 'Saved tensors'],
      ].map(([name, label]) => <tr key={name}><th scope="row">{label}</th><td><output data-transfer-work={name}>{o[name]}</output></td></tr>)}
    </SavedTable>
    <p>P means preUpdates and U means updates per ADAPT cohort. K=P+2U counts transitions; S=K+3 counts evaluated states because each of the three cohorts also evaluates its start. Each state computes eight forwards, four training rows and sixteen gradient products. There are four proposals per transition regardless of scope, three final diagnostic batches without updates, and independent dictionary losses without new network forwards. At η=0 these requested operations still count. These are algorithmic counts, not hardware speed or throughput.</p>
    <details><summary>Whole-root final summary and saved work-copy operands</summary><SavedOperations steps={[step('finish')]} selectedStep={selectedStep} /></details>

    <details><summary>Default worked mathematics: preparation, adaptation and comparison</summary>
      <p>This fixed hand case is preUpdates=2, updates=1, scope=0, η=1/2. Fractions here explain the default; the tables above always use the current saved root. At PRE stage 0, W is zero. For x=−1, φ=[0,1]ᵀ, prediction=[0,0], target=[0,1], errors=[0,−1], squares=[0,1], halves=[0,1/2], sample loss=1/2. Training sample losses in order are [1/2,1/8,1/8,1/2]. Starting at +0 gives partial sums 1/2,5/8,3/4,5/4; divide by 4 to obtain 5/16.</p>
      <p>Initially G00=(0+0−1/4−1)/4=−5/16 and G11=(−1−1/4+0+0)/4=−5/16; cross derivatives are zero. Subtracting ηG gives first PRE diagonal 5/32. Its diagonal derivative is (5/16)(5/32−1)=−135/512, so the second step gives 5/32+135/1024=295/1024. All eight rows are evaluated at each of these actual stages; no historical trained weights are supplied.</p>
      <p>Now change targets to Tφ with T=[[1,1/2],[−1/2,1]]. At x=−1, compute scaledMinus=(1/2)×1=1/2, target0=0+1/2=1/2, scaledPlus=(−1/2)×0=−0, target1=−0+1=1. Prepared prediction=[0,295/1024], errors=[−1/2,−729/1024]. Squares are [1/4,531441/1048576], halves [1/8,531441/2097152], sum 793585/2097152. The ±1/2 samples have one quarter of this loss; the four-sample mean is 3967925/16777216.</p>
      <p>Prepared initial G in 00,01,10,11 order is [−3645/16384,−5/32,+5/32,−3645/16384]. For G00 the negative-x products are −0; positive rows contribute −729/4096 and −729/1024, giving sum −3645/4096 then /4. Full fine-tuning subtracts half of each G: W=[13085/32768,5/64,−5/64,13085/32768]. At x=−1 the four products are [0,5/64,−0,13085/32768]; predictions=[5/64,13085/32768], errors=[−27/64,−19683/32768]. Their squares are [729/4096,387420489/1073741824], halves [729/8192,387420489/2147483648], sum 578523465/2147483648. Ordered averaging of the four losses gives 2892617325/17179869184; held-out mean is 2892617325/34359738368.</p>
      <p>Fresh initial ADAPT G=[−5/16,−5/32,+5/32,−5/16]. One η=1/2 step gives [5/32,5/64,−5/64,5/32], training mean 18225/65536 and held-out 18225/131072. Prepared diagonal-only scope instead keeps its old cross weights and has training mean 3279279725/17179869184, held-out 3279279725/34359738368. The dictionary’s four hits copy exact ADAPT labels, giving zero training error; its four misses keep the unadapted prepared validation mean 3967925/33554432.</p>
      <p>For four feature rows F:[4,2], predictions are F Wᵀ:[4,2]; the transpose turns the single-sample column equation into row-batch storage. The feature Gram matrix H=FᵀF/4 summarizes average feature products. Training has H=diag(5/16,5/16). For target matrix A (I for PRE or T for ADAPT), G=(W−A)H and real Ltrain=(5/32)Σ(Woi−Aoi)². This explains why each full η=1/2 step contracts the residual by 27/32. These identities explain the ordered sample arithmetic; they do not replace it with a second numeric engine.</p>
    </details>
    <h3>What this held-out grid can tell us</h3>
    <p data-transfer-geometry>All eight inputs lie on the same two feature rays: [positive,0] or [0,positive]. Validation merely changes magnitudes. Its Gram matrix is 5I/32, half of training’s 5I/16 (I is the 2×2 identity). For any fixed W and either homogeneous matrix target, real Lvalidation=Ltrain/2. The two means are nevertheless computed independently and can round in represented arithmetic. This relationship does not apply to the dictionary’s lookup rule. It tests neither new directions, nonlinear target rules, a distribution nor population generalization.</p>
    <p>The saved decimals are round-trip representations of binary64 values; −0 is kept visible. Separate products, sums and divisions can round. A scoped exact centered-gradient identity at η=+0.5 covers PRE stages and only ADAPT stage 0 or the first updated state on enabled coordinates, with h=2⁻¹²; it gives no blanket exactness promise for later ADAPT stages or arbitrary η. No finite-difference experiment runs in this view.</p>
    <p>Pretraining changes the starting weights; fine-tuning changes selected weights for a new target rule; held-out loss evaluates inputs excluded from gradients. The memorizer shows why training fit alone is insufficient. This two-output regression lab trains a fixed-feature readout, unlike IV-52’s token cross-entropy; it establishes no universal transfer benefit, LLM training result, cognition, safety or alignment claim. IV-56 next asks how an additive low-rank change can adapt a readout; in this tiny 2×2 case factorization does not automatically save trainable parameters.</p>
  </section>;
}

export default function IV55Lab() {
  return <TextLessonLab id="IV-55" title="Pretraining, Fine-Tuning and Transfer" initial={{ ...DEFAULT_IV55 }}
    textControls={[]} controls={iv55Controls} derive={deriveIV55} exercises={exercisesIV55}
    intro={<><p>Learn one simple numeric task, then ask the same small network to do a related task. Compare adapting weights that the lab actually prepared with learning the new task from zero. A lookup table provides a third comparison: perfect training fit can coexist with unadapted held-out predictions.</p><p>Change PRE updates, ADAPT updates, ADAPT scope or ADAPT η. PRE always starts at zero and uses η=0.5. The tables read the saved computation, including all final evaluations; inspection selectors only choose which saved details to show.</p></>}
    projection={(result, selectedStep) => <TransferView result={result} selectedStep={selectedStep} />}>
    <p>Exactly five graded questions use the saved calculation. Fixed cases name all four raw inputs; the live question uses the complete current root. Inspection preserves answers; raw edits, reset and trace navigation clear answers. The chapter’s source panels explain the corresponding Python calculation.</p>
  </TextLessonLab>;
}
