import type { ComponentChildren } from 'preact';
import type { StepRecord } from '../../platform/numerics';
import type { Exercise, NumericControl } from '../../ui/LessonLab';
import TextLessonLab from '../p09/TextLessonLab';
import type { DefinedTextResult } from '../p09/model/text';
import { DEFAULT_IV57, deriveIV57 } from './model/iv57';

export const iv57Controls: NumericControl[] = [
  { key: 'policyA', label: 'Policy log-probability of A (policyA)', min: -8, max: -1 },
  { key: 'policyB', label: 'Policy log-probability of B (policyB)', min: -8, max: -1 },
  { key: 'referenceA', label: 'Reference log-probability of A (referenceA)', min: -8, max: -1 },
  { key: 'referenceB', label: 'Reference log-probability of B (referenceB)', min: -8, max: -1 },
  { key: 'preferred', label: 'Authored preference label (preferred)', min: 0, max: 1, step: 1,
    choices: [{ value: 0, label: '0 — choose A; reject B' }, { value: 1, label: '1 — choose B; reject A' }] },
  { key: 'beta', label: 'Comparison scale β (beta; includes -0)', min: 0, max: 2 },
];
const show = (value: number) => Object.is(value, -0) ? '-0' : String(value);
const values = (result: DefinedTextResult, id: string) => result.tensors.find(record => record.id === id)!.values as number[];

export function exercisesIV57(result: DefinedTextResult): Exercise[] {
  const o = result.outputs, raw = values(result, 'pair_Raw');
  const relative = values(result, 'pair_Relative'), stable = values(result, 'pair_Stable');
  const formal = values(result, 'pair_FormalGradient'), effective = values(result, 'pair_EffectiveGradient');
  const delta = relative[2], decreasing = raw[5] === 2;
  const direction = delta === 0 ? 2 : decreasing ? (delta > 0 ? 1 : 0) : (delta > 0 ? 0 : 1);
  const betaEffect = delta === 0
    ? 'Delta is zero, so varying beta alone leaves the real margin zero and loss ln(2). This does not erase policy/reference partials when beta is positive.'
    : delta > 0
      ? `Delta is positive. The real beta derivative is negative, so ${decreasing ? 'decreasing beta raises' : 'increasing beta lowers'} the real loss.`
      : `Delta is negative. The real beta derivative is positive, so ${decreasing ? 'decreasing beta lowers' : 'increasing beta raises'} the real loss.`;
  return [
    { id: 'iv57-raw-versus-logistic',
      prompt: 'Fixed default: policyA=-2, policyB=-2, referenceA=-2, referenceB=-2, preferred=0, beta=1. What does pairwise p=1/2 mean?',
      options: ['Policy P(A)=1/2 and A plus B exhaust all probability mass', 'The labeled policy and reference log gaps are equal; raw policy P(A)=exp(-2), with remaining mass outside A and B', 'Half of measured humans preferred A, so the label establishes objective quality'], answer: 1,
      explanation: 'Subtract (-2)-(-2)=0 separately in both models, then delta=0-0=0 and margin=1×0=0. Thus t=1, D=2 and logistic p=q=1/2. Raw P(A)=exp(-2); the policy pair sum is 2exp(-2) and its remaining mass is 1-2exp(-2). Dividing by that pair sum would change the displayed quantity. The label and responses are authored; no human agreement, truth or safety was measured.' },
    { id: 'iv57-fixed-relative-arithmetic',
      prompt: 'Fixed nondefault: policyA=-1, policyB=-2, referenceA=-2, referenceB=-2, preferred=0, beta=1. Which dPolicy, dReference, delta, margin and stable loss are correct?',
      options: ['1, 0, 1, 1; L=log1p(exp(-1))', '1, 0, 0, 0; L=ln(2), because a fixed reference cancels the policy gap', '1, 0, 1, -1; L=1+log1p(exp(-1)), because every negative raw log-probability gives a negative margin'], answer: 0,
      explanation: 'A is chosen: dPolicy=(-1)-(-2)=1 and dReference=(-2)-(-2)=0. Subtract the reference gap: delta=1-0=1; multiply beta=1 to obtain margin=1. Negate the absolute margin to obtain -1; t=exp(-1), D=1+t, p=1/D and q=t/D. The positive loss part max(+0,-1) is +0, so L=log1p(t). Fixing the reference during a policy partial does not discard its saved gap. Negative raw log-probabilities do not determine the sign of their difference.' },
    { id: 'iv57-fixed-formal-selection',
      prompt: 'Compare two complete cases in coordinate order [policyA,policyB,referenceA,referenceB,beta]. D: (-2,-2,-2,-2,0,1). Z: (-1,-2,-2,-2,0,+0). Each tuple is [policyA,policyB,referenceA,referenceB,preferred,beta]. Which formal/effective vectors and shape are correct?',
      options: ['Both vectors have six entries, including a derivative for preferred; freezing reference makes its formal partials zero', 'Five entries: D formal [-1/2,+1/2,+1/2,-1/2,-0], effective [-1/2,+1/2,+0,+0,+0]; Z formal [-0,+0,+0,-0,-1/2], effective [-0,+0,+0,+0,+0]', 'At beta=0 every formal partial is zero, and applying the mask updates the two policy log-probabilities'], answer: 1,
      explanation: 'The discrete label selects copies and has no derivative. D has delta=+0, q=1/2, minus=(-1)×1/2=-1/2, plus=+1/2 and betaFormal=(-0)×1/2=-0. Z instead has delta=1 and beta=+0: q=1/2, minus=-0, plus=+0 and betaFormal=(-1)×1/2=-1/2. Map the saved products in raw coordinate order, then select [1,1,0,0,0]. Enabled policy entries copy their zero signs; three frozen entries are literal floating +0. Frozen is different from formally insensitive. Each gradient has shape [5], each margin/loss is scalar, and no update occurs.' },
    { id: 'iv57-current-root-beta-direction',
      prompt: `Current whole saved root: policyA=${show(raw[0])}, policyB=${show(raw[1])}, referenceA=${show(raw[2])}, referenceB=${show(raw[3])}, preferred=${show(raw[4])}, beta=${show(raw[5])}. dPolicy=${show(relative[0])}, dReference=${show(relative[1])}, delta=${show(delta)}, margin=${show(o.relativeMargin)}, p=${show(o.pairwisePreferenceProbability)}, q=${show(stable[6])}, loss=${show(o.preferenceLoss)}. With the four log-probabilities and label fixed, use this saved delta as the coefficient in the smooth real function L(beta)=log(1+exp(-beta×delta)). What does a sufficiently small allowed ${decreasing ? 'decrease' : 'increase'} in beta do to the real objective? Read the whole root, independently of the selected trace step.`,
      options: ['Lowers the real loss; a particular binary64 edit may still round to no visible change', 'Raises the real loss; a particular binary64 edit may still round to no visible change', 'Leaves the real loss ln(2) unchanged because delta is zero'], answer: direction,
      explanation: `${betaEffect} The chain rule is dL/dbeta=-delta×q with q>0; this root saves formal beta=${show(formal[4])} and effective beta=${show(effective[4])}. ${raw[5] === 0 ? 'At beta=+0 or -0, the four log-probability partials have zero magnitudes, but formal beta remains -delta/2 and need not vanish. ' : ''}${decreasing ? 'Beta is at its upper bound 2, so the question uses an allowed decrease rather than an out-of-domain increase. ' : 'Beta is below 2, so a sufficiently small increase stays in its domain. '}The direction concerns the smooth real objective with this saved delta as its fixed coefficient, not a guarantee of strict binary64 movement. Tiny products or edits can round away. This root still records ${o.finish_exponentialCalls} exp calls, ${o.finish_log1pCalls} log1p call, ${o.finish_elementaryOccurrences} native occurrences and ${o.setup_optimizerSteps} optimizer steps. No trace cursor enters this answer, and neither a smaller loss nor the frozen effective beta certifies quality or erases formal sensitivity.` },
    { id: 'iv57-reference-relative-limit',
      prompt: 'Fixed counterexample: policyA=-2, policyB=-3, referenceA=-1, referenceB=-3, preferred=0, beta=1. The policy ranks chosen A above B. Which conclusion respects the reference and the objective’s limits?',
      options: ['dPolicy=1 but dReference=2, so delta=margin=-1; agreement with the label alone does not give a favorable relative margin or certify truth/safety', 'A outranks B in the policy, so margin must be positive and the lower loss certifies a safe response', 'The reference mask is zero, so ignore dReference and its formal derivative or reset referenceA before comparison'], answer: 0,
      explanation: 'Compute (-2)-(-3)=1 and (-1)-(-3)=2, then delta=1-2=-1 and margin=1×(-1)=-1. The reference already favors A more strongly. With t=exp(-1), the negative branch gives p=t/(1+t), q=1/(1+t) and L=1+log1p(t). The reference chosen partial is formally +beta×q, but its effective selector remains zero; no reset or update follows. A changed or mistaken preference label can change the objective without changing response content. A valid common shift of both policy log-probabilities can preserve its gap/loss while changing raw mass. Ranking fit therefore proves neither identical distributions, objective truth nor safety.' },
  ];
}

function SavedTable({ label, headers, children }: { label: string; headers: string[]; children: ComponentChildren }) {
  return <div class="table-scroll" tabIndex={0} role="region" aria-label={label}><table><caption>{label}</caption><thead><tr>{headers.map(header => <th scope="col" key={header}>{header}</th>)}</tr></thead><tbody>{children}</tbody></table></div>;
}
function SavedOperations({ steps, selectedStep }: { steps: StepRecord[]; selectedStep?: StepRecord }) {
  return <>{steps.map(step => <article key={step.id} data-preference-step={step.id} aria-current={selectedStep?.id === step.id ? 'step' : undefined}>
    <h4>{step.id}: {step.label}</h4><p class="equation">{step.equation}</p><p>{step.explanation}</p>
    <div class="operation-flow">{(['inputs', 'outputs'] as const).map(side => <div key={side}><h5>Saved {side}</h5><dl>{Object.entries(step[side]).map(([key, value]) => <div key={key}><dt>{key}</dt><dd data-preference-operand={`${step.id}-${side}-${key}`}>{show(value)}</dd></div>)}</dl></div>)}</div>
  </article>)}</>;
}

function PreferenceView({ result, selectedStep }: { result: DefinedTextResult; selectedStep?: StepRecord }) {
  const v = (suffix: string) => values(result, `pair_${suffix}`);
  const fields = (key: string) => result.texts[key] as string[];
  const step = (id: string) => result.steps.find(record => record.id === id)!;
  const raw = v('Raw'), probabilities = v('Probabilities'), masses = v('Masses'), selected = v('Selected');
  const relative = v('Relative'), stable = v('Stable'), products = v('GradientProducts');
  const formal = v('FormalGradient'), effective = v('EffectiveGradient'), mask = v('Mask'), elementary = v('Elementary');
  const chosen = raw[4] === 0 ? 0 : 1, labels = fields('responseLabels'), responses = fields('responseTexts');
  return <section class="preference-view" aria-label="IV-57 saved preference objective evidence">
    <style>{`.preference-view{min-width:0}.preference-view h3{margin-top:2rem}.preference-view code,.preference-view dd,.preference-view th,.preference-view td,.preference-view .equation{overflow-wrap:anywhere}.preference-view dd{margin-left:0}.preference-view th,.preference-view td{vertical-align:top}.preference-view caption{text-align:left;padding:.6rem;font-weight:650;color:var(--teal)}.preference-view article{border-top:1px solid var(--line);padding-block:.8rem}.preference-view [aria-current=step]{border-left:3px solid var(--teal);padding-left:.65rem}.preference-view .operation-flow{grid-template-columns:repeat(2,minmax(0,1fr));align-items:start}.preference-view .operation-flow dl>div{flex-wrap:wrap}.preference-view .table-scroll:focus-visible{outline:3px solid var(--focus);outline-offset:3px}.lesson-lab[data-lesson="IV-57"] .lab-controls label{min-width:0}.lesson-lab[data-lesson="IV-57"] .lab-controls input,.lesson-lab[data-lesson="IV-57"] .lab-controls select{width:100%;min-width:0}.lesson-lab[data-lesson="IV-57"] .equation{white-space:pre-wrap;overflow-wrap:anywhere}.lesson-lab[data-lesson="IV-57"] .numeric-summary{grid-template-columns:repeat(auto-fit,minmax(min(100%,12rem),1fr))}.lesson-lab[data-lesson="IV-57"] .numeric-summary output{overflow-wrap:anywhere}@media(max-width:540px){.preference-view .operation-flow{grid-template-columns:1fr}.lesson-lab[data-lesson="IV-57"] .lab-controls{grid-template-columns:1fr}}@media(prefers-reduced-motion:reduce){.lesson-lab[data-lesson="IV-57"] *{animation:none;transition:none;scroll-behavior:auto}}`}</style>
    <h3>One authored pair, two different model distributions</h3>
    <p data-preference-prompt><strong>Prompt:</strong> {result.texts.prompt}</p>
    <SavedTable label="Authored responses and the current strict preference" headers={['Response', 'Exact authored text', 'Label role']}>
      {labels.map((label, i) => <tr key={label} data-preference-response={label}><th scope="row">{label}</th><td>{responses[i]}</td><td>{i === chosen ? 'chosen' : 'rejected'}</td></tr>)}
    </SavedTable>
    <p>{result.texts.labelPolicy}</p><p data-preference-provenance>{result.texts.provenance}</p>
    <p>A log-probability is the natural logarithm of a response probability. A policy is the distribution being compared; the reference is a separate comparison distribution. Chosen and rejected identify the authored ranking within this pair. No token model or annotator runs here.</p>
    <SavedTable label="Whole current root: six saved raw inputs" headers={['Raw field', 'Saved number', 'Meaning and domain']}>
      {fields('rawFields').map((name, i) => <tr key={name} data-preference-raw={name}><th scope="row">{name}</th><td>{show(raw[i])}</td><td>{i < 4 ? 'Natural-log probability; finite [-8,-1]; WORD' : i === 4 ? '0 chooses A, 1 chooses B; discrete VALUE' : 'Comparison scale; finite [0,2], including -0; WORD'}</td></tr>)}
    </SavedTable>
    <p>{result.texts.shapePolicy}</p>

    <h3>Raw probability and mass outside the pair</h3>
    <SavedTable label="Both models: raw response probabilities, pair sums and remaining masses" headers={['Model', 'log P(A)', 'log P(B)', 'Raw P(A)', 'Raw P(B)', 'Saved pair sum', 'Saved remaining mass']}>
      {fields('modelKeys').map((model, i) => <tr key={model} data-preference-model={model}><th scope="row">{model}</th><td>{show(raw[2 * i])}</td><td>{show(raw[2 * i + 1])}</td><td>{show(probabilities[2 * i])}</td><td>{show(probabilities[2 * i + 1])}</td><td>{show(masses[2 * i])}</td><td>{show(masses[2 * i + 1])}</td></tr>)}
    </SavedTable>
    <p>{result.texts.probabilityPolicy}</p>
    <p>At the default, raw P(A)=exp(-2), while pairwise p=1/2. The raw probabilities come from four separate exp calls, and the remaining mass is saved as 1 minus each saved pair sum. A common allowed shift of both policy log-probabilities changes these probabilities and remaining mass while preserving the policy log gap and the real preference loss.</p>

    <h3>Copy chosen and rejected scores, then subtract the reference gap</h3>
    <SavedTable label="Chosen and rejected log-probability copies for both models" headers={['Model', 'Chosen response', 'Chosen log-probability', 'Rejected response', 'Rejected log-probability']}>
      {fields('modelKeys').map((model, i) => <tr key={model} data-preference-selection={model}><th scope="row">{model}</th><td>{labels[chosen]}</td><td>{show(selected[2 * i])}</td><td>{labels[chosen === 0 ? 1 : 0]}</td><td>{show(selected[2 * i + 1])}</td></tr>)}
    </SavedTable>
    <p>{result.texts.relativePolicy}</p>
    <SavedTable label="Saved relative gaps and scaled margin" headers={['Field', 'Actual saved value']}>
      {fields('relativeFields').map((name, i) => <tr key={name} data-preference-relative={name}><th scope="row">{name}</th><td>{show(relative[i])}</td></tr>)}
    </SavedTable>
    <p>A difference of natural log-probabilities is a log probability ratio. Delta subtracts the reference’s chosen-to-rejected log ratio from the policy’s. A positive policy gap can still give negative delta if the reference gap is larger. Beta multiplies delta; beta is a comparison scale rather than a learning rate.</p>
    <details><summary>Chosen/rejected copy and reference-relative subtraction operands</summary><SavedOperations steps={[step('pair_selection'), step('pair_relative')]} selectedStep={selectedStep} /></details>

    <h3>One stable exponential feeds direct p, direct q and the loss</h3>
    <p>{result.texts.objectivePolicy}</p>
    <SavedTable label="Every saved stable-objective intermediate" headers={['Stable field in dependency order', 'Actual saved value']}>
      {fields('stableFields').map((name, i) => <tr key={name} data-preference-stable={name}><th scope="row">{name}</th><td>{show(stable[i])}</td></tr>)}
    </SavedTable>
    <p data-preference-branch>The saved margin is {show(relative[3])}. This evaluation used the {relative[3] >= 0 ? 'nonnegative branch: p=1/denominator and q=t/denominator' : 'negative branch: p=t/denominator and q=1/denominator'}. Both signed zeros use the nonnegative branch. p is the logistic preference probability; q is its directly evaluated counterpart, never a UI subtraction of p from one.</p>
    <p>The mathematical loss is L=log(1+exp(-m)), where m is the relative margin. Numerically it is max(+0,-m)+log1p(exp(-abs(m))). The real function is smooth at zero even though this stable evaluation uses abs and max. Each margin and loss is a scalar for one pair, with no batch mean. The argument -abs(m) stays between -28 and zero; log1p computes the small logarithmic part without first rounding 1+t in this producer.</p>
    <details><summary>All stable branches, divisions and loss operands as saved text</summary><SavedOperations steps={['pair_stability', 'pair_stable_exp', 'pair_denominator', 'pair_sigmoids', 'pair_log1p', 'pair_loss'].map(step)} selectedStep={selectedStep} /></details>

    <h3>All six actual elementary occurrences</h3>
    <SavedTable label="Native calls: identity, kind, equation, actual argument and returned result" headers={['Call ID in order', 'Kind', 'Saved equation', 'Actual argument', 'Actual returned value']}>
      {fields('elementaryIds').map((id, i) => <tr key={id} data-preference-native={id}><th scope="row">{id}</th><td>{fields('elementaryKinds')[i]}</td><td>{step(id).equation}</td><td>{show(elementary[2 * i])}</td><td>{show(elementary[2 * i + 1])}</td></tr>)}
    </SavedTable>
    <p>Equal arguments do not merge occurrences. Four raw exp calls recover response probabilities; a fifth exp supplies the shared stable t; log1p consumes that saved t. The table reads the saved Elementary tensor, IDs, kinds and actual call frames. Moving the trace cursor only selects evidence from the same completed calculation.</p>
    <p>{result.texts.numericPolicy}</p>

    <h3>Five formal sensitivities, then five effective selections</h3>
    <p>The chain rule gives dL/dm=-q. A partial derivative changes one numeric coordinate while holding the other inputs fixed. For chosen policy the sensitivity is -beta×q; for rejected policy it is +beta×q. Reference chosen/rejected sensitivities copy the opposite products. Beta’s formal sensitivity is -delta×q. The discrete preferred label has no derivative.</p>
    <SavedTable label="Saved chain-rule signs and three gradient products" headers={['Product field', 'Actual saved value']}>
      {fields('gradientProductFields').map((name, i) => <tr key={name} data-preference-product={name}><th scope="row">{name}</th><td>{show(products[i])}</td></tr>)}
    </SavedTable>
    <p>{result.texts.gradientPolicy}</p>
    <SavedTable label="All five derivative coordinates: formal partial, mask and effective selection" headers={['Coordinate', 'Formal sensitivity', 'Mask (integer VALUE)', 'Effective sensitivity']}>
      {fields('coordinateKeys').map((name, i) => <tr key={name} data-preference-gradient={name}><th scope="row">{name}</th><td>{show(formal[i])}</td><td>{mask[i]}</td><td>{show(effective[i])}</td></tr>)}
    </SavedTable>
    <p>{result.texts.effectivePolicy}</p>
    <p data-preference-beta-policy>{result.texts.betaPolicy}</p>
    <p data-preference-zero-policy>{result.texts.zeroPolicy}</p>
    <p>For example, policyA=-1, policyB=-2, referenceA=referenceB=-2, preferred=0, beta=+0 gives delta=1 and formal beta=-1/2, although all four formal log-probability sensitivities have zero magnitudes. With beta=-0 those zero signs differ. At the default, formal beta is -0; its effective frozen entry is +0. This display preserves stored -0 instead of replacing it with 0.</p>
    <details><summary>All gradient products, coordinate copies and frozen-zero operands</summary><SavedOperations steps={['pair_gradient_products', 'pair_formal', 'pair_mask'].map(step)} selectedStep={selectedStep} /></details>

    <h3>Count the actual declared work, without inferring training or speed</h3>
    <SavedTable label="Saved setup counts and complete work counts from finish" headers={['Saved counter', 'Actual integer value']}>
      {Object.entries(step('setup').outputs).slice(6).map(([key, value]) => <tr key={key} data-preference-count={`setup-${key}`}><th scope="row">setup.{key}</th><td>{show(value)}</td></tr>)}
      {Object.entries(step('finish').outputs).slice(4).map(([key, value]) => <tr key={key} data-preference-count={`finish-${key}`}><th scope="row">finish.{key}</th><td>{show(value)}</td></tr>)}
    </SavedTable>
    <p>{result.texts.computePolicy}</p><p>{result.texts.limitsPolicy}</p>
    <p>Small loss measures agreement with this reference-relative authored ranking. It supplies no factual or safety judgment, annotator agreement, normalized model update or population evaluation. Increasing beta helps this real objective only for positive delta; a negative delta reverses that effect. At very favorable margins the logistic sensitivity becomes small, which is saturation rather than proof of response quality.</p>
    <details><summary>Numerical admission and the narrowly conditional default derivative diagnostic</summary><p>{result.texts.admissionPolicy}</p><p>{result.texts.diagnosticPolicy}</p><p>No native call, complete record or finite-difference packet has been verified by this view. The UI reads the producer’s saved records; it does not issue an authority verdict.</p></details>
    <details data-preference-operations><summary>Complete saved operation text fallback: every frame in trace order</summary><SavedOperations steps={result.steps} selectedStep={selectedStep} /></details>
    <p>All numbers above are saved round-trip decimal presentations, with negative zero shown as -0. Arithmetic values and floating copies retain WORD roles; labels, masks, indices and counts use VALUE roles. Display text never feeds computation. The house inspector below exposes all scalar aliases, full text metadata and all eleven tensors with axes, dtype, precision, provenance and storage indices from this same root.</p>
    <p>IV-58 next considers alignment, safety and evaluation limits: the preference objective here supplies a training signal’s definition, while observed behavior needs separate evidence.</p>
  </section>;
}

export default function IV57Lab() {
  return <TextLessonLab id="IV-57" title="Preference Data and Optimization Objectives" initial={{ ...DEFAULT_IV57 }}
    textControls={[]} controls={iv57Controls} derive={deriveIV57} exercises={exercisesIV57}
    intro={<><p>Compare two authored responses with a reference-relative pairwise objective. Edit four log-probabilities, the strict preference label and beta to recompute the complete saved calculation. Default log-probabilities are all -2, A is chosen, and beta is 1.</p><p>The five numeric fields accept finite values in their stated ranges; beta also accepts -0. Invalid or unfinished drafts withhold results and graded questions until every field is valid. Reset restores the default. Changing an input or the trace step clears answers. No model is trained or updated.</p></>}
    projection={(result, selectedStep) => <PreferenceView result={result} selectedStep={selectedStep} />}>
    <p>Exactly five graded questions use complete stated cases or the current whole root. There are no extra raw fields or local inspection selectors. The full saved-operation fallback and house tensor inspector can be opened with the keyboard; opening evidence does not change inputs or answers.</p>
  </TextLessonLab>;
}
