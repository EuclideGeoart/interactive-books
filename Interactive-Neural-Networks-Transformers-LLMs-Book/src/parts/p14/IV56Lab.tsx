import { useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import type { StepRecord } from '../../platform/numerics';
import type { Exercise, NumericControl } from '../../ui/LessonLab';
import TextLessonLab from '../p09/TextLessonLab';
import type { DefinedTextResult } from '../p09/model/text';
import { DEFAULT_IV56, deriveIV56 } from './model/iv56';

export const iv56Controls: NumericControl[] = [
  { key: 'rank', label: 'Adapter rank r (changes actual factor shapes)', min: 1, max: 2, step: 1,
    choices: [{ value: 1, label: '1 — A:[1,2], B:[2,1]; four trainables' }, { value: 2, label: '2 — A:[2,2], B:[2,2]; eight trainables' }] },
  { key: 'alpha', label: 'Alpha α (scale c=α/r)', min: 1, max: 2, step: 1,
    choices: [{ value: 1, label: '1 — scale is 1/r' }, { value: 2, label: '2 — scale is 2/r' }] },
  { key: 'initialization', label: 'Factor initialization (numeric 0 or 1)', min: 0, max: 1, step: 1,
    choices: [{ value: 0, label: '0 — identity rows in A; positive-zero B' }, { value: 1, label: '1 — both factors positive zero: stalled' }] },
  { key: 'updates', label: 'Adapter updates U (PRE always has two)', min: 0, max: 3, step: 1,
    choices: [{ value: 0, label: '0 — evaluate stage 0 only' }, { value: 1, label: '1 — one simultaneous factor update' }, { value: 2, label: '2 — two simultaneous factor updates' }, { value: 3, label: '3 — three simultaneous factor updates' }] },
  { key: 'eta', label: 'Adapter learning rate η (eta; from 0 to 2)', min: 0, max: 2 },
];
const show = (value: number) => Object.is(value, -0) ? '-0' : String(value);
const values = (result: DefinedTextResult, id: string) => result.tensors.find(record => record.id === id)!.values as number[];

export function exercisesIV56(result: DefinedTextResult): Exercise[] {
  const o = result.outputs;
  const finalA = values(result, `adapt_stage_${o.updates}_A`), finalB = values(result, `adapt_stage_${o.updates}_B`);
  const unchanged = finalA.every((value, i) => value === values(result, 'adapt_InitialA')[i])
    && finalB.every((value, i) => value === values(result, 'adapt_InitialB')[i]);
  const finalGA = values(result, `adapt_stage_${o.updates}_GradientA`);
  const transitions = o.updates === 0
    ? 'U=0: stage0 is evaluated completely, with no adapter proposal or commit.'
    : `U=${o.updates}: all requested factor proposals and simultaneous commits occur; the last evaluated stage has diagnostic gradients only.`;
  const rate = o.eta === 0
    ? `η=${show(o.eta)}: signed-zero products and subtractions still occur for every requested transition; factor magnitudes stay unchanged, and saved zero signs remain visible.`
    : o.eta === Number.MIN_VALUE
      ? 'η=Number.MIN_VALUE (5e-324): positive does not imply a visible step. Products can underflow and proposals can round back to old words; counts alone imply no strict improvement.'
      : unchanged && o.updates > 0
        ? 'The saved final factors equal their starts numerically despite requested updates. Stalling or rounding can prevent visible movement; this is no strict-improvement guarantee.'
        : 'Read the independently evaluated losses; a requested transition or positive η does not guarantee strict improvement.';
  const factors = o.initialization === 1
    ? `Both-zero initialization follows the actual stalled chain rule: G_A and G_B remain zero although G_W=[${values(result, 'adapt_stage_0_readout_MathematicalGradient').map(show).join(', ')}] is nonzero. A nonzero readout gradient does not bypass zero factors.`
    : `Identity-row A and zero B initially give zero G_A but nonzero G_B. ${finalGA.some(value => value !== 0) ? `The actual final diagnostic G_A=[${finalGA.map(show).join(', ')}] is nonzero; A is not permanently frozen.` : 'This root has no nonzero final G_A; the initially zero A gradient is not a rule freezing A at later states.'}`;
  return [
    { id: 'iv56-frozen-base-meaning', prompt: 'What does learning a LoRA adapter mean in this lab?',
      options: ['Reset the prepared base to zero and train validation targets', 'Keep the actual PRE2 base W0 fixed and train A and B, materializing W_eff=W0+(α/r)BA before prediction', 'Train only α and call the rounded effective matrix exactly rank r'], answer: 1,
      explanation: 'PRE really starts at zero and takes two full readout updates. The adapter copies that evaluated base and never proposes a new W0. A and B are the trainable factors; rank and α are raw settings, and α/r is their fixed scale within a run. Training errors supply gradients; held-out errors only evaluate. The structural rank bound concerns the exact-real factorized change, not the rounded effective matrix.' },
    { id: 'iv56-fixed-shapes-counts', prompt: 'Fixed case: rank=1, alpha=1, initialization=0, updates=0, η=0.5. What are A, B and BA shapes and the adapter trainable count compared with full 2×2 tuning?',
      options: ['A:[1,2], B:[2,1], BA:[2,2]; 4 trainables, equal to full tuning, plus 4 frozen base coordinates stored', 'A:[2,1], B:[1,2], BA:[1,1]; 2 trainables and no base storage', 'A:[1,2], B:[2,1], BA:[2,2]; 1 trainable because rank is 1'], answer: 0,
      explanation: 'The inner rank dimensions match in B:[2,1] times A:[1,2]. Each factor has two scalar entries, so 2+2=4 can learn, exactly the full readout count 2×2=4. W0 still stores four numbers. AB would be [1,1], a different multiplication. At rank2 the factors have eight trainables, more than full tuning; materialized matrices, gradients and trace add storage beyond these parameter counts.' },
    { id: 'iv56-fixed-first-step', prompt: 'Fixed case: rank=1, alpha=1, initialization=0, updates=1, η=0.5. A=[1,0], B=[0,0], G_W=[−3645/16384,−5/32,+5/32,−3645/16384]. Which simultaneous first update and effective W are correct?',
      options: ['Update A first, then use that proposal to recompute G_B; W0 also follows G_W', 'G_A=[0,0], G_B=[−3645/16384,+5/32]; A stays [1,0], B becomes [3645/32768,−5/64], W_eff=[13085/32768,0,−5/64,295/1024]', 'Both factor gradients vanish whenever B starts at zero, so W_eff stays W0'], answer: 1,
      explanation: 'G_A=c(BᵀG_W) has two products from zero B per coordinate, hence zero after the ordered contraction. G_B=c(G_WAᵀ) selects column0 because old A=[1,0]. Subtract ηG_B to get the two B entries. BA then changes column0 only; add it to the actual frozen diagonal 295/1024. All A and B proposals use the same old pair and publish together. Later A gradients can become nonzero after B moves.' },
    { id: 'iv56-current-root-interpretation', prompt: `Current whole saved root: rank=${o.rank}, alpha=${o.alpha}, initialization=${o.initialization}, updates=${o.updates}, η=${show(o.eta)}, c=${show(o.scale)}. ADAPT training mean ${show(o.adaptInitialTrainLoss)} → ${show(o.adaptTrainLoss)}; held-out mean ${show(o.adaptInitialValidationLoss)} → ${show(o.adaptValidationLoss)}. Adapter stages=${o.adapterStages}, factor coordinate updates=${o.factorCoordinateUpdates}, total readout stages=${o.stageCount}, frames=${o.frames}. Which reading is justified? Local inspection does not change this case.`,
      options: ['Every requested update strictly improves loss, and the initially zero A gradient freezes A forever', `The root saves ${o.adapterStages} adapter evaluations and ${o.updates} simultaneous adapter commits; final gradients are diagnostic. Its ${o.adapterTrainableParameters} factor trainables coexist with ${o.frozenBaseParameters} frozen base coordinates. Read actual losses and saved old-factor gradients.`, 'The local stage and factor selectors change the learned model and the answer; held-out rows supply G_A and G_B'], answer: 1,
      explanation: `${transitions} ${rate} ${factors} PRE always has three evaluated states and two updates at η=0.5. This root has ${o.stageCount} total readout stages, ${o.readoutGradientProducts} readout gradient products and ${o.factorGradientContractions} factor contractions, including final diagnostics. No local selector enters the grader. Neither rank nor these same-ray losses guarantee quality or population generalization.` },
    { id: 'iv56-fixed-scale-rank-limit', prompt: 'Fixed comparison: case A rank=2, alpha=1, initialization=0, updates=1, η=0.5; case B rank=2, alpha=2, initialization=0, updates=1, η=0.5. Which statement respects the scale and rank limits?',
      options: ['A has one quarter of B’s first effective step because c enters G_B and deltaW; structural exact-real rank(cBA)≤r does not certify rounded-entry rank or quality', 'A has half the first effective step, and a zero floating determinant certifies exact rounded rank', 'Higher rank always saves toy parameters and guarantees lower population loss'], answer: 0,
      explanation: 'Both cases start A=I and B=0. First B_new=−ηcG_W and deltaW=cB_newA=−ηc²G_W, so c=0.5 gives one quarter of the c=1 step. Changing rank at fixed α also changes c. Rank2 trains eight factor entries versus four full weights; rank1 trains four factor entries. Separately, with ε=2⁻²⁷, A=[1,1+ε], B=Aᵀ, c=1, exact-real BA has rank1, but rounded bottom-right loses ε². The exact determinant of those rounded entries is −2⁻⁵⁴ while a naive rounded determinant is +0. That arithmetic counterexample is not a trajectory point. No toy loss comparison establishes LLM quality or population generalization.' },
  ];
}

function SavedTable({ label, headers, children }: { label: string; headers: string[]; children: ComponentChildren }) {
  return <div class="table-scroll" tabIndex={0} role="region" aria-label={label}><table><caption>{label}</caption><thead><tr>{headers.map(header => <th scope="col" key={header}>{header}</th>)}</tr></thead><tbody>{children}</tbody></table></div>;
}
function SavedOperations({ steps, selectedStep }: { steps: StepRecord[]; selectedStep?: StepRecord }) {
  return <>{steps.map(step => <article key={step.id} data-lora-step={step.id} aria-current={selectedStep?.id === step.id ? 'step' : undefined}>
    <h4>{step.id}: {step.label}</h4><p class="equation">{step.equation}</p><p>{step.explanation}</p>
    <div class="operation-flow">{(['inputs', 'outputs'] as const).map(side => <div key={side}><h5>Saved {side}</h5><dl>{Object.entries(step[side]).map(([key, value]) => <div key={key}><dt>{key}</dt><dd>{show(value)}</dd></div>)}</dl></div>)}</div>
  </article>)}</>;
}

function ReadoutTables({ result, prefix, sample, selectedStep }: { result: DefinedTextResult; prefix: string; sample: number; selectedStep?: StepRecord }) {
  const v = (suffix: string) => values(result, `${prefix}_${suffix}`);
  const step = (suffix: string) => result.steps.find(record => record.id === `${prefix}_${suffix}`)!;
  const samples = result.texts.sampleKeys as string[], data = values(result, 'Data');
  const fields = (key: string) => result.texts[key] as string[];
  return <>
    <SavedTable label={`${prefix}: all eight samples, targets, predictions and losses`} headers={['Sample / role', ...fields('dataFields'), 'Prediction 0', 'Prediction 1', 'Sample loss']}>
      {samples.map((name, s) => <tr key={name} data-lora-sample={`${prefix}-${s}`}><th scope="row">{name} / {s < 4 ? 'training' : 'held out'}</th>{data.slice(7 * s, 7 * s + 7).map((value, j) => <td key={j}>{show(value)}</td>)}{v('Predictions').slice(2 * s, 2 * s + 2).map((value, j) => <td key={`p${j}`}>{show(value)}</td>)}<td>{show(v('Loss')[9 * s + 8])}</td></tr>)}
    </SavedTable>
    <details><summary>All eight forwards and two-output losses</summary>
      <SavedTable label={`${prefix}: four products and two output sums per sample`} headers={['Sample', ...fields('forwardFields')]}>
        {samples.map((name, s) => <tr key={name}><th scope="row">{name}</th>{v('Forward').slice(6 * s, 6 * s + 6).map((value, j) => <td key={j}>{show(value)}</td>)}</tr>)}
      </SavedTable>
      <SavedTable label={`${prefix}: targets, errors, squares, halves and sample sums`} headers={['Sample', ...fields('lossFields')]}>
        {samples.map((name, s) => <tr key={name}><th scope="row">{name}</th>{v('Loss').slice(9 * s, 9 * s + 9).map((value, j) => <td key={j}>{show(value)}</td>)}</tr>)}
      </SavedTable>
    </details>
    <SavedTable label={`${prefix}: both ordered four-sample loss reductions`} headers={['Dataset / row', ...fields('reductionFields')]}>
      {(result.texts.datasetKeys as string[]).flatMap((name, d) => [0, 1, 2, 3].map(s => <tr key={`${d}-${s}`}><th scope="row">{name} / {s}</th>{v('Reductions').slice((4 * d + s) * 3, (4 * d + s) * 3 + 3).map((value, j) => <td key={j}>{show(value)}</td>)}</tr>))}
    </SavedTable>
    <p data-lora-means={prefix}>Training mean={show(v('Means')[0])}; held-out mean={show(v('Means')[1])}. Each reduction starts at +0 and divides its own final sum by 4. Each sample loss first sums two output half-losses; the denominator is four samples, not eight scalar outputs.</p>
    <SavedTable label={`${prefix}: actual readout weights, gradients and mask`} headers={['Coordinate', 'Saved W', 'Mathematical G_W', 'Effective gradient', 'Mask (VALUE)']}>
      {(result.texts.parameterKeys as string[]).map((name, j) => <tr key={name}><th scope="row">{name}</th><td>{show(v('Weights')[j])}</td><td>{show(v('MathematicalGradient')[j])}</td><td>{show(v('EffectiveGradient')[j])}</td><td>{v('Mask')[j]}</td></tr>)}
    </SavedTable>
    <details><summary>All sixteen training gradient contributions, including old partial sums</summary>
      <SavedTable label={`${prefix}: G_W training contractions`} headers={['Coordinate / training row', ...fields('gradientRowFields')]}>
        {(result.texts.parameterKeys as string[]).flatMap((name, c) => [0, 1, 2, 3].map(s => <tr key={`${c}-${s}`}><th scope="row">{name} / {samples[s]}</th>{v('GradientRows').slice((4 * c + s) * 5, (4 * c + s) * 5 + 5).map((value, j) => <td key={j}>{show(value)}</td>)}</tr>))}
      </SavedTable>
      <SavedOperations steps={[0, 1, 2, 3].map(c => step(`gradient_${c}`))} selectedStep={selectedStep} />
    </details>
    <details><summary>Selected sample, both means and mask: complete saved operands</summary>
      <SavedOperations steps={[result.steps.find(record => record.id === `data_${sample}`)!, step(`forward_${sample}`), step(`loss_${sample}`), step('mean_0'), step('mean_1'), step('mask')]} selectedStep={selectedStep} />
    </details>
  </>;
}

function LoraView({ result, selectedStep }: { result: DefinedTextResult; selectedStep?: StepRecord }) {
  const [stageChoice, setStage] = useState(0), [sampleChoice, setSample] = useState(0);
  const [factorChoice, setFactor] = useState(0), [coordinateChoice, setCoordinate] = useState(0);
  const o = result.outputs, r = o.rank, U = o.updates;
  const samples = result.texts.sampleKeys as string[], names = result.texts.parameterKeys as string[];
  // Raw rank/U edits can remove coordinates/stages; bound all selectors before any selected lookup.
  const stage = Math.max(0, Math.min(stageChoice, U)), sample = Math.max(0, Math.min(sampleChoice, samples.length - 1));
  const factor = Math.max(0, Math.min(factorChoice, 1)), coordinate = Math.max(0, Math.min(coordinateChoice, 2 * r - 1));
  const factorName = factor === 0 ? 'A' : 'B', p = `adapt_stage_${stage}`;
  const v = (id: string) => values(result, id), step = (id: string) => result.steps.find(record => record.id === id)!;
  const A = v(`${p}_A`), B = v(`${p}_B`), base = v('FrozenBase');
  const ga = v(`${p}_GradientA`), gb = v(`${p}_GradientB`), hasUpdate = step(`${p}_stats`).outputs.hasNextUpdate === 1;
  const contraction = step(`${p}_gradient${factorName}_${coordinate}`);
  const factorCoordinate = (name: string, c: number) => name === 'A' ? `A[${Math.floor(c / 2)},${c % 2}]` : `B[${Math.floor(c / r)},${c % r}]`;
  const stageRows = (key: string, count: number) => Array.from({ length: count }, (_, s) => {
    const metrics = v(`${key}_StageMetrics`), weights = v(`${key}_StageWeights`), stats = step(`${key}_stage_${s}_stats`);
    return <tr key={`${key}-${s}`} data-lora-stage={`${key}-${s}`}><th scope="row">{key} {s} / {stats.outputs.hasNextUpdate === 1 ? 'then update' : 'final diagnostic only'}</th>{weights.slice(4 * s, 4 * s + 4).map((value, j) => <td key={j}>{show(value)}</td>)}<td>{show(metrics[2 * s])}</td><td>{show(metrics[2 * s + 1])}</td></tr>;
  });
  const stageHeaders = ['Task / stage / next action', ...names, 'Training mean', 'Held-out mean'];
  return <section class="lora-view" aria-label="IV-56 saved low-rank adaptation evidence">
    <style>{`.lora-view{min-width:0}.lora-view h3{margin-top:2rem}.lora-view select{width:100%;min-width:0}.lora-view code,.lora-view dd,.lora-view th{overflow-wrap:anywhere}.lora-view dd{margin-left:0}.lora-view th,.lora-view td{vertical-align:top}.lora-view caption{text-align:left;padding:.6rem;font-weight:650;color:var(--teal)}.lora-view article{border-top:1px solid var(--line);padding-block:.8rem}.lora-view [aria-current=step]{border-left:3px solid var(--teal);padding-left:.65rem}.lora-view .operation-flow{grid-template-columns:repeat(2,minmax(0,1fr));align-items:start}.lora-view .operation-flow dl>div{flex-wrap:wrap}.lora-view .lora-inspection{background:var(--soft);padding:1rem}.lesson-lab[data-lesson="IV-56"] .lab-controls label{min-width:0}.lesson-lab[data-lesson="IV-56"] .lab-controls select{width:100%}.lora-view .table-scroll:focus-visible{outline:3px solid var(--focus);outline-offset:3px}@media(max-width:540px){.lora-view .operation-flow{grid-template-columns:1fr}.lesson-lab[data-lesson="IV-56"] .lab-controls{grid-template-columns:1fr}}@media(prefers-reduced-motion:reduce){.lora-view *{animation:none;transition:none;scroll-behavior:auto}}`}</style>
    <h3>Freeze an actual prepared base; learn its additive change</h3>
    <p data-lora-case>Whole current case: rank={r}, alpha={o.alpha}, initialization={o.initialization}, updates={U}, η={show(o.eta)}, c={show(o.scale)}. A:[{r},2], B:[2,{r}], BA:[2,2]. Adapter trainables={o.adapterTrainableParameters}; full tuning={o.fullFineTuneParameters}; frozen base stored={o.frozenBaseParameters}; base plus factors={o.storedBaseAndFactors}. Every raw edit restarts the complete PRE and adapter experiment.</p>
    <p>A factor is a smaller matrix whose entries can learn. A base is the readout prepared before adapter learning. The fixed features φ=[max(0,x),max(0,−x)]ᵀ keep positive and negative input parts. W0 and W_eff have output rows and feature columns. B times A is legal because their rank axes match. AB instead has shape [r,r]. A sample prediction is W_eff:[2,2] times φ:[2,1]; four feature rows F:[4,2] use F W_effᵀ:[4,2].</p>
    <SavedTable label="PRE: all three actual states and two updates from zero" headers={stageHeaders}>{stageRows('pre', 3)}</SavedTable>
    <SavedTable label="Frozen base: exact PRE2 copy and every selected-stage copy" headers={['Coordinate', 'PRE initial', 'PRE2 evaluated W', 'FrozenBase', 'Selected helper Base', 'Selected materialized W_eff', 'Selected readout W']}>
      {names.map((name, j) => <tr key={name} data-lora-base={j}><th scope="row">{name}</th>{[v('pre_InitialWeights')[j], v('pre_stage_2_Weights')[j], base[j], v(`${p}_Base`)[j], v(`${p}_Weights`)[j], v(`${p}_readout_Weights`)[j]].map((value, k) => <td key={k}>{show(value)}</td>)}</tr>)}
    </SavedTable>
    <p>PRE starts with four positive zeros and really performs two simultaneous full-coordinate updates at η=0.5. The resulting base is copied word for word; its readout gradient during ADAPT is diagnostic evidence for factor gradients, never a base optimizer proposal.</p>
    <details><summary>Every PRE state: complete readout evidence and both simultaneous transitions</summary>
      <SavedOperations steps={[step('pre_initial')]} selectedStep={selectedStep} />
      {[0, 1, 2].map(s => <section key={s} aria-label={`PRE stage ${s} evidence`}><h4>PRE stage {s}: feature-copy targets</h4>
        <ReadoutTables result={result} prefix={`pre_stage_${s}`} sample={sample} selectedStep={selectedStep} />
        {s < 2 && <><SavedTable label={`PRE update ${s + 1}: all four old-state proposals`} headers={['Coordinate', ...(result.texts.preUpdateFields as string[])]}>
          {names.map((name, c) => <tr key={name}><th scope="row">{name}</th>{v(`pre_update_${s + 1}_Update`).slice(7 * c, 7 * c + 7).map((value, j) => <td key={j}>{show(value)}</td>)}</tr>)}
        </SavedTable><SavedOperations steps={[0, 1, 2, 3].map(c => step(`pre_update_${s + 1}_coordinate_${c}`)).concat(step(`pre_update_${s + 1}_commit`))} selectedStep={selectedStep} /></>}
        <SavedOperations steps={[step(`pre_stage_${s}_stats`)]} selectedStep={selectedStep} />
      </section>)}
    </details>
    <SavedTable label="ADAPT: every actual materialized state and its losses" headers={stageHeaders}>{stageRows('adapt', U + 1)}</SavedTable>
    <details><summary>Both complete factor histories, including the final diagnostic state</summary>
      <SavedTable label="ADAPT: all saved A and B coordinates by stage" headers={['Stage / factor coordinate', 'Saved factor word']}>
        {Array.from({ length: U + 1 }, (_, s) => ['A', 'B'].flatMap(name => Array.from({ length: 2 * r }, (_, c) => <tr key={`${s}-${name}-${c}`} data-lora-history={`${s}-${name}-${c}`}><th scope="row">{s} / {factorCoordinate(name, c)}</th><td>{show(v(`adapt_Stage${name}`)[2 * r * s + c])}</td></tr>)))}
      </SavedTable>
    </details>
    <p data-lora-zero-policy>{U === 0 ? 'U=0: complete stage0 evaluation, no adapter proposal or commit. ' : `U=${U}: all requested transitions are retained, even if factors do not move. `}{o.eta === 0 ? `η=${show(o.eta)}: every requested signed-zero multiplication, subtraction and commit still occurs. ` : 'A positive η may underflow or round a proposal back to its old word; no strict loss decrease is guaranteed. '}{o.initialization === 1 ? 'Both-zero factors actually stall: both factor gradients vanish although G_W is nonzero. ' : 'Initially B=0 makes G_A=0, but nonzero identity-row A permits B to move. A can receive nonzero gradients later. '}The last evaluated gradients are diagnostic only.</p>

    <div class="lab-controls lora-inspection">
      <label for="IV-56-stage">Adapter stage (inspection only)<select id="IV-56-stage" value={stage} onChange={event => setStage(Number(event.currentTarget.value))}>{Array.from({ length: U + 1 }, (_, s) => <option key={s} value={s}>Stage {s}{s === U ? ' — final diagnostic' : ' — before next update'}</option>)}</select></label>
      <label for="IV-56-sample">Sample (inspection only)<select id="IV-56-sample" value={sample} onChange={event => setSample(Number(event.currentTarget.value))}>{samples.map((name, s) => <option key={name} value={s}>{s}: {name}</option>)}</select></label>
      <label for="IV-56-factor">Factor (inspection only)<select id="IV-56-factor" value={factor} onChange={event => setFactor(Number(event.currentTarget.value))}><option value={0}>A — rank × feature</option><option value={1}>B — output × rank</option></select></label>
      <label for="IV-56-coordinate">Factor coordinate (inspection only)<select id="IV-56-coordinate" value={coordinate} onChange={event => setCoordinate(Number(event.currentTarget.value))}>{Array.from({ length: 2 * r }, (_, c) => <option key={c} value={c}>{c}: {factorCoordinate(factorName, c)}</option>)}</select></label>
    </div>
    <p role="status" aria-live="polite" aria-atomic="true" data-lora-inspection>Inspecting ADAPT stage {stage}, sample {samples[sample]}, {factorCoordinate(factorName, coordinate)}. Local inspection only reads the saved root and preserves raw inputs, trace cursor and graded answers.</p>
    {selectedStep && <p data-lora-selected-step={selectedStep.id}>Selected trace: {selectedStep.id}. Matching saved operations are marked current. Trace navigation and local inspection are independent.</p>}

    <h3>Stage {stage}: materialize all four effective coordinates first</h3>
    <SavedTable label={`${p}: both actual factors and their gradients`} headers={['Factor coordinate', 'Old saved word', 'Same-state gradient']}>
      {['A', 'B'].flatMap(name => Array.from({ length: 2 * r }, (_, c) => <tr key={`${name}-${c}`} data-lora-factor={`${name}-${c}`}><th scope="row">{factorCoordinate(name, c)}</th><td>{show((name === 'A' ? A : B)[c])}</td><td>{show((name === 'A' ? ga : gb)[c])}</td></tr>))}
    </SavedTable>
    <SavedTable label={`${p}: every BA product and ordered partial sum`} headers={['W coordinate / rank term', 'Old B[o,k]', 'Old A[k,i]', 'Product', 'Old sum', 'New sum']}>
      {names.flatMap((name, c) => Array.from({ length: r }, (_, k) => {
        const record = step(`${p}_materialize_${c}`), offset = (c * r + k) * 3;
        return <tr key={`${c}-${k}`} data-lora-product={`${c}-${k}`}><th scope="row">{name} / k={k}</th><td>{show(record.inputs[`b${k}`])}</td><td>{show(record.inputs[`a${k}`])}</td>{v(`${p}_ProductRows`).slice(offset, offset + 3).map((value, j) => <td key={j}>{show(value)}</td>)}</tr>;
      }))}
    </SavedTable>
    <SavedTable label={`${p}: completed BA, scaled change and base addition`} headers={['Coordinate', 'Frozen base', 'BA contraction', 'c=α/r', 'deltaW=c×BA', 'W_eff=W0+deltaW']}>
      {names.map((name, c) => <tr key={name} data-lora-materialize={c}><th scope="row">{name}</th><td>{show(v(`${p}_Base`)[c])}</td><td>{show(v(`${p}_Product`)[c])}</td><td>{show(step(`${p}_materialize_${c}`).inputs.scale)}</td><td>{show(v(`${p}_Delta`)[c])}</td><td>{show(v(`${p}_Weights`)[c])}</td></tr>)}
    </SavedTable>
    <p>Every BA accumulator starts at floating +0, takes separate products and additions in increasing rank order, then multiplies by c once. W_eff is materialized before calling the unchanged ADAPT readout. The algebraically equivalent W0φ+cB(Aφ) can round differently and is not substituted here.</p>
    <details><summary>All four materialization operations and once-per-evaluation scale result</summary><SavedOperations steps={names.map((_, c) => step(`${p}_materialize_${c}`))} selectedStep={selectedStep} /></details>
    <h3>The actual materialized readout: all eight samples and both means</h3>
    <ReadoutTables result={result} prefix={`${p}_readout`} sample={sample} selectedStep={selectedStep} />
    <p>The nested readout retains weights, predictions, training mean, validation mean, mathematical gradient, effective gradient, mask and all ten tensors. Its all-one mask describes the readout derivative G_W; it grants no permission to optimize W0. Only four training rows contribute to G_W. Targets for ADAPT are Tφ with T=[[1,0.5],[−0.5,1]].</p>

    <h3>Chain rule at the same old factors</h3>
    <p>G_W is the derivative of the training mean with respect to an effective weight. Changing A[k,i] reaches output o through old B[o,k], so G_A=c(BᵀG_W). Changing B[o,k] reaches feature i through old A[k,i], so G_B=c(G_WAᵀ). These rounded calculations approximate derivatives of the corresponding real expression using saved values; they are not derivatives of rounding. Both two-term contractions finish before scaling; neither uses a proposed factor.</p>
    <SavedTable label={`${p}: selected ${factorCoordinate(factorName, coordinate)} two-term contraction`} headers={['Contraction term', factor === 0 ? 'Old B[o,k]' : 'G_W[o,i]', factor === 0 ? 'G_W[o,i]' : 'Old A[k,i]', 'Product', 'Old sum', 'New sum']}>
      {[0, 1].map(term => {
        const rows = v(`${p}_GradientRows${factorName}`), offset = (2 * coordinate + term) * 3;
        return <tr key={term} data-lora-contraction={term}><th scope="row">{factor === 0 ? 'Output' : 'Feature'} {term}</th><td>{show(contraction.inputs[`${factor === 0 ? 'b' : 'g'}${term}`])}</td><td>{show(contraction.inputs[`${factor === 0 ? 'g' : 'a'}${term}`])}</td>{rows.slice(offset, offset + 3).map((value, j) => <td key={j}>{show(value)}</td>)}</tr>;
      })}
    </SavedTable>
    <p data-lora-contraction-result>Completed contraction={show(contraction.outputs.contraction)}; multiply AFTER both terms by c={show(contraction.inputs.scale)} to get {factorCoordinate(factorName, coordinate)} gradient={show(contraction.outputs.gradient)}.</p>
    <details><summary>Every A and B chain-rule operation, with both old-factor products</summary><SavedOperations steps={['A', 'B'].flatMap(name => Array.from({ length: 2 * r }, (_, c) => step(`${p}_gradient${name}_${c}`)))} selectedStep={selectedStep} /></details>
    {hasUpdate ? <>
      {['A', 'B'].map(name => <SavedTable key={name} label={`ADAPT update ${stage + 1}: all ${name} proposals from the same old pair`} headers={['Factor coordinate', ...(result.texts.factorUpdateFields as string[])]}>
        {Array.from({ length: 2 * r }, (_, c) => <tr key={c} data-lora-update={`${name}-${c}`}><th scope="row">{factorCoordinate(name, c)}</th>{v(`adapt_update_${stage + 1}_Update${name}`).slice(5 * c, 5 * c + 5).map((value, j) => <td key={j}>{show(value)}</td>)}</tr>)}
      </SavedTable>)}
      <p>η={show(o.eta)}. First compute delta=η×gradient and proposed=old−delta for every A coordinate and every B coordinate using the same old evaluation. The committed column copies the proposal published in one simultaneous pair commit after both arrays are complete. No B gradient reads an A proposal. The next stage rematerializes and evaluates the committed pair.</p>
      <details><summary>Every factor proposal and the single simultaneous pair commit</summary><SavedOperations steps={['A', 'B'].flatMap(name => Array.from({ length: 2 * r }, (_, c) => step(`adapt_update_${stage + 1}_${name}_${c}`))).concat(step(`adapt_update_${stage + 1}_commit`))} selectedStep={selectedStep} /></details>
    </> : <p data-lora-no-update>ADAPT stage {stage} is the final evaluated state. Both factor gradients and G_W are diagnostic only. There is no proposal table, next commit or extra stage here.</p>}
    <details><summary>Exact factor initialization and selected stage boundary</summary><SavedOperations steps={[step('adapt_initial'), step(`${p}_stats`)]} selectedStep={selectedStep} /></details>

    <h3>Counts and limits belong beside the losses</h3>
    <SavedTable label="Whole current root: final losses, parameters, work and record counts" headers={['Saved summary key', 'Actual value']}>
      {Object.entries(o).slice(0, 76).map(([key, value]) => <tr key={key}><th scope="row">{key}</th><td><output data-lora-summary={key}>{show(value)}</output></td></tr>)}
    </SavedTable>
    <p>Rank1 trains 4 coordinates, equal to full tuning’s 4; rank2 trains 8, more. The four frozen base coordinates remain stored, alongside extra materializations, gradients and trace. Three PRE states plus U+1 adapter states give U+4 readout evaluations, each with eight forwards and final diagnostic gradients. Counts describe source operations, not measured speed, memory or quality.</p>
    <p data-lora-scale-limit>Changing rank at fixed α changes c=α/r and the available directions. With identity-row A and zero B, the first effective step contains c². At rank2, α=1 gives one quarter of the first step at α=2. Holding α=r controls c=1 but does not prove a rank-quality ordering.</p>
    <p data-lora-rank-limit>structuralRankBound={o.structuralRankBound} bounds only the EXACT-REAL factorized expression cBA at stored factors. It is not the exact algebraic rank of separately rounded BA, deltaW or W_eff. No numerical rank or floating determinant certificate is computed.</p>
    <details><summary>Separate rounded-rank arithmetic counterexample and analytical large-matrix counts</summary>
      <p>{result.texts.rankCounterexample}</p><p>{result.texts.analyticalCounts}</p>
    </details>
    <p>Held-out inputs merely change magnitudes on the same two feature rays. Their real Gram matrix is half the training one, so the real held-out mean is half the real training mean for any fixed readout. Both means are still evaluated independently in binary64. These two-output regression results establish no population generalization, language-model capability, safety or alignment claim.</p>
    <p>{result.texts.diagnosticPolicy}</p>
    <p>All displayed floating numbers are saved round-trip decimals; −0 is shown explicitly. Display precision never feeds computation. Rank, dimensions, counts, masks and status flags are integer VALUE roles; arithmetic operands and factor/base copies retain WORD roles even when numerically integral. No numerical experiment runs inside these inspection controls.</p>
    <details><summary>Complete saved operation text fallback: every record in trace order</summary><SavedOperations steps={result.steps} selectedStep={selectedStep} /></details>
    <p>The house inspector below also exposes every scalar alias, all text evidence, all tensor axes, dtype, precision, provenance and full storage indices from this same result. It includes every history, old/new contraction partial, factor proposal and base copy. IV-57 next asks how preference examples can provide a different training signal.</p>
  </section>;
}

export default function IV56Lab() {
  return <TextLessonLab id="IV-56" title="Low-Rank Adaptation (LoRA)" initial={{ ...DEFAULT_IV56 }}
    textControls={[]} controls={iv56Controls} derive={deriveIV56} exercises={exercisesIV56}
    intro={<><p>Keep a readout that the lab really prepared, and learn an additive change through two factors. Change rank, α, initialization, update count or η to recompute the full experiment. The default shows one actual adapter step after two PRE updates from zero.</p><p>Compare frozen base storage, trainable factors and actual losses. This tiny example has no trainable-count saving: rank1 equals full tuning and rank2 uses more. The four local selectors inspect saved evidence without changing the model or answers.</p></>}
    projection={(result, selectedStep) => <LoraView result={result} selectedStep={selectedStep} />}>
    <p>Exactly five graded questions accompany this lab. Fixed cases name all five raw inputs; the live question uses the whole current root independently of local inspection. Raw edits, reset and trace navigation clear answers; inspection preserves them. The chapter’s Python panels show the actual four-file source closure.</p>
  </TextLessonLab>;
}
