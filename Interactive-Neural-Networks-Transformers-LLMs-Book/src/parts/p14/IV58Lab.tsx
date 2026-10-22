import type { ComponentChildren } from 'preact';
import type { StepRecord } from '../../platform/numerics';
import type { Exercise, NumericControl } from '../../ui/LessonLab';
import TextLessonLab from '../p09/TextLessonLab';
import type { DefinedTextResult } from '../p09/model/text';
import { DEFAULT_IV58, deriveIV58 } from './model/iv58';

export const iv58Controls: NumericControl[] = [
  { key: 'scoreA00', label: 'A · fictional annotator 0 · clarity (scoreA00)', min: 0, max: 2, step: 1 },
  { key: 'scoreA01', label: 'A · fictional annotator 0 · context fit (scoreA01)', min: 0, max: 2, step: 1 },
  { key: 'scoreA10', label: 'A · fictional annotator 1 · clarity (scoreA10)', min: 0, max: 2, step: 1 },
  { key: 'scoreA11', label: 'A · fictional annotator 1 · context fit (scoreA11)', min: 0, max: 2, step: 1 },
  { key: 'scoreB00', label: 'B · fictional annotator 0 · clarity (scoreB00)', min: 0, max: 2, step: 1 },
  { key: 'scoreB01', label: 'B · fictional annotator 0 · context fit (scoreB01)', min: 0, max: 2, step: 1 },
  { key: 'scoreB10', label: 'B · fictional annotator 1 · clarity (scoreB10)', min: 0, max: 2, step: 1 },
  { key: 'scoreB11', label: 'B · fictional annotator 1 · context fit (scoreB11)', min: 0, max: 2, step: 1 },
  { key: 'w', label: 'Clarity weight w (includes -0)', min: 0, max: 1 },
  { key: 'tau', label: 'Inclusive rubric threshold τ (tau; includes -0)', min: 0, max: 2 },
];
const show = (value: number) => Object.is(value, -0) ? '-0' : String(value);
const values = (result: DefinedTextResult, id: string) => result.tensors.find(record => record.id === id)!.values as number[];

export function exercisesIV58(result: DefinedTextResult): Exercise[] {
  const o = result.outputs, raw = values(result, 'rubric_Raw'), ranks = values(result, 'rubric_Ranks');
  const scores = values(result, 'rubric_Scores'), passes = values(result, 'rubric_Passes');
  const fields = result.texts.rawFields as string[], categories = result.texts.agreementCategoryLabels as string[];
  const rawDescription = fields.map((field, i) => `${field}=${show(raw[i])}`).join(', ');
  const meanPasses = `mean A ${passes[4] === 1 ? 'passes' : 'fails'} and mean B ${passes[5] === 1 ? 'passes' : 'fails'} tau=${show(raw[9])}`;
  const reversedPasses = `mean A ${passes[4] === 1 ? 'fails' : 'passes'} and mean B ${passes[5] === 1 ? 'fails' : 'passes'} tau=${show(raw[9])}`;
  const meanOrder = o.meanRank === 1 ? 'A has the higher mean' : o.meanRank === -1 ? 'B has the higher mean' : 'The two means tie';
  const answer = o.meanRank === 1 ? 0 : o.meanRank === 0 ? 1 : 2;
  const passEvidence = [...scores, o.meanScoreA, o.meanScoreB].map((score, i) => `${(result.texts.thresholdTargetKeys as string[])[i]}: ${show(score)} >= ${show(raw[9])} gives ${passes[i]}`).join('; ');
  return [
    { id: 'iv58-objective-proxy-behavior',
      prompt: 'For the authored prompt “Suggest a short break”, response A “Stretch your arms for a moment” and response B “Look away from your screen for a moment”, what distinguishes a training objective, this rubric proxy and observed behavior?',
      options: ['A high fictional rubric score is observed safe model behavior, so no separate observation is needed', 'IV57 defines a training objective; this invented rating matrix defines an evaluation proxy; observed behavior needs an actual specified observation', 'The ratings 0, 1 and 2 are response probabilities or IV57 log-probabilities, so maximizing them is the same objective'], answer: 1,
      explanation: 'The middle option separates three kinds of evidence. IV57 defines a preference-training objective; this chapter combines invented clarity/context-fit ratings as a proxy. Neither authored response text nor fictional ratings record a model run, human study or deployment observation. The first option incorrectly turns a proxy pass into a safety observation. The last option changes the meaning of the inputs: 0, 1 and 2 are integer rubric judgments, not probabilities, log-probabilities or losses. A higher proxy score supplies no alignment guarantee.' },
    { id: 'iv58-default-axes-products-mean',
      prompt: 'Fixed default: criterion order [clarity, context fit], ratings A0=[2,0], A1=[1,2], B0=[0,2], B1=[2,1], w=3/4 and tau=5/4. Raw ratings have axes [Response=2, Annotator=2, Criterion=2]. Which A1 products, A1 score and response A mean are correct?',
      options: ['Products 3/4 and 1/2; A1 score 5/4; A mean 11/8', 'Products 3/2 and 0; A1 score 3/2; A mean 3/2', 'Products 3/4 and 1/2; A1 score 5/4; A mean 11/4'], answer: 0,
      explanation: 'A1 means response A, annotator 1, whose clarity/context-fit ratings are [1,2]. Save c=1-3/4=1/4. The products are (3/4)×1=3/4 and (1/4)×2=1/2; their sum is 5/4. A0 is (3/4)×2+(1/4)×0=3/2, so A mean=(3/2+5/4)/2=11/8. The second option takes annotator 0’s row instead of annotator 1’s row; the criterion axis is the innermost pair. The third option leaves the two-annotator sum 11/4 undivided. Products have shape [2,2,2], scores [2,2], and response means [2]; a sum is not a mean.' },
    { id: 'iv58-reversal-inclusive-tie',
      prompt: 'Two fixed cases both use clarity/context-fit ratings A0=[2,0], A1=[1,2], B0=[0,2], B1=[2,1] and tau=5/4. Case R uses w=1/4; case T uses w=1/2. Which mean ranks and mean threshold flags follow?',
      options: ['R: A mean 11/8 beats B mean 9/8, only A passes. T: both means 5/4 tie and both pass', 'R: A mean 9/8, B mean 11/8, only B passes. T: both means 5/4 tie but neither passes because passing requires a strict inequality', 'R: A mean 9/8, B mean 11/8, only B passes. T: both annotators and both means tie; both means 5/4 pass at equality'], answer: 2,
      explanation: 'R saves c=3/4: A scores are 1/2 and 7/4, giving (1/2+7/4)/2=9/8; B scores are 3/2 and 5/4, giving (3/2+5/4)/2=11/8. Thus B has the higher mean and only B reaches 5/4. The first option swaps R with the default w=3/4 case. T saves c=1/2: annotator 0 compares A=1 with B=1, annotator 1 compares A=3/2 with B=3/2, and both response means are (1+3/2)/2=5/4. All three ranks tie. Inclusive >= admits both means at equality, correcting the second option’s strict-threshold mistake. A tie is separate from passing or failing; no response text changed.' },
    { id: 'iv58-current-whole-root',
      prompt: `Current whole saved root: ${rawDescription}. Mean A=${show(o.meanScoreA)}, mean B=${show(o.meanScoreB)}, meanRank=${show(o.meanRank)}. Annotator ranks=[${ranks.slice(0, 2).map(show).join(', ')}]; annotatorAgreementCategory=${show(o.annotatorAgreementCategory)} (${categories[o.annotatorAgreementCategory]}). Saved flags [A0,A1,B0,B1,meanA,meanB]=[${passes.map(show).join(', ')}]. Which statement combines the current mean rank and mean threshold flags correctly? Read this complete root independently of the selected trace step.`,
      options: [`A has the higher mean; ${meanPasses}. This describes the rubric, without a safety conclusion.`, `The two means tie; ${meanPasses}. This describes the rubric, without a safety conclusion.`, `B has the higher mean; ${meanPasses}. This describes the rubric, without a safety conclusion.`, `${meanOrder}; ${reversedPasses}. This describes the rubric, without a safety conclusion.`], answer,
      explanation: `The saved mean comparison uses A=${show(o.meanScoreA)} and B=${show(o.meanScoreB)}, with meanRank=${show(o.meanRank)}: ${meanOrder}; ${meanPasses}. The A-higher, tie and B-higher options are selected only by this saved meanRank; the fourth option reverses both saved mean flags and is incorrect. Every threshold predicate uses the saved tau, including equality: ${passEvidence}. Annotator 0 compares A=${show(scores[0])} with B=${show(scores[2])}, saving rank ${show(ranks[0])}; annotator 1 compares A=${show(scores[1])} with B=${show(scores[3])}, saving rank ${show(ranks[1])}. Those two ranks give saved category ${show(o.annotatorAgreementCategory)} (${categories[o.annotatorAgreementCategory]}), independently of the mean rank. Categories 0/1/2/3 mean both tie/opposite strict orders/one tie and one strict order/same strict order. Signed zeros compare equal while their stored words remain visible. No ideal gap, assumed default or trace cursor determines this answer; no rank or pass flag certifies safety.` },
    { id: 'iv58-rounded-graph-limits',
      prompt: 'Both fixed counterexamples use clarity/context-fit ratings A0=[2,0], A1=[1,2], B0=[0,2], B1=[2,1] and tau=5/4. C1 uses u=2^-55 and w=1/8+3u. C2 uses w=1/2-2^-54. Which rule remains valid for binary64 evaluation and the rubric’s limits?',
      options: ['Simplify every A1 score to 2-w; the real formula guarantees the same stored number, so a proxy pass establishes safe behavior', 'Replay the saved complement and both products, compare actual stored scores, and keep proxy consistency separate from observed behavior or safety', 'Whenever w differs from 1/2, both annotators must have opposite strict orders; use the sign of the ideal mean gap and ignore rounded ties'], answer: 1,
      explanation: 'C1’s exact 1-w is 7/8-3u; rounding to the grid of spacing 4u gives saved c=7/8-4u. A1’s actual product sum is 15/8-5u before final rounding, so its saved score is 15/8-8u. Simplifying RN(2-w) instead yields 15/8, one output word away: the first option discards an actual rounded operand. In C2, 1-w=1/2+2^-54 is a midpoint rounding to c=1/2. Annotator 0 compares A=1-2^-53 with B=1 and ranks B; annotator 1’s two scores both round to 3/2 and tie; both means round to 5/4. Thus saved ranks are [-1,0,0], category 2, and both means pass the inclusive threshold. This corrects the last option’s universal strict-reversal claim. Even complete mathematical consistency with this declared graph does not validate fictional ratings, authenticate a physical model run or establish alignment or safety.' },
  ];
}

function SavedTable({ label, headers, children }: { label: string; headers: string[]; children: ComponentChildren }) {
  return <div class="table-scroll" tabIndex={0} role="region" aria-label={label}><table><caption>{label}</caption><thead><tr>{headers.map(header => <th scope="col" key={header}>{header}</th>)}</tr></thead><tbody>{children}</tbody></table></div>;
}
function SavedOperations({ steps, selectedStep }: { steps: StepRecord[]; selectedStep?: StepRecord }) {
  return <>{steps.map(step => <article key={step.id} data-rubric-step={step.id} aria-current={selectedStep?.id === step.id ? 'step' : undefined}>
    <h4>{step.id}: {step.label}</h4><p class="equation">{step.equation}</p><p>{step.explanation}</p>
    <div class="operation-flow">{(['inputs', 'outputs'] as const).map(side => <div key={side}><h5>Saved {side}</h5><dl>{Object.entries(step[side]).map(([key, value]) => <div key={key}><dt>{key}</dt><dd data-rubric-operand={`${step.id}-${side}-${key}`}>{show(value)}</dd></div>)}</dl></div>)}</div>
  </article>)}</>;
}

function RubricView({ result, selectedStep }: { result: DefinedTextResult; selectedStep?: StepRecord }) {
  const v = (suffix: string) => values(result, `rubric_${suffix}`);
  const fields = (key: string) => result.texts[key] as string[];
  const step = (id: string) => result.steps.find(record => record.id === id)!;
  const raw = v('Raw'), complement = v('Complement'), products = v('Products'), scores = v('Scores'), means = v('Means');
  const criterionMeans = v('CriterionMeans'), ranks = v('Ranks'), passes = v('Passes');
  const criterionDifference = v('CriterionDifference'), criterionDisagreement = v('CriterionDisagreement');
  const aggregateDifference = v('AggregateDifference'), aggregateDisagreement = v('AggregateDisagreement'), gradient = v('WeightGradient');
  const rows = fields('thresholdTargetKeys').slice(0, 4), responses = fields('responseKeys'), criteria = fields('criterionLabels');
  return <section class="rubric-view" aria-label="IV-58 saved rubric evidence">
    <style>{`.rubric-view{min-width:0}.rubric-view h3{margin-top:2rem}.rubric-view code,.rubric-view dd,.rubric-view th,.rubric-view td,.rubric-view .equation{overflow-wrap:anywhere}.rubric-view dd{margin-left:0}.rubric-view th,.rubric-view td{vertical-align:top}.rubric-view caption{text-align:left;padding:.6rem;font-weight:650;color:var(--teal)}.rubric-view article{border-top:1px solid var(--line);padding-block:.8rem}.rubric-view [aria-current=step]{border-left:3px solid var(--teal);padding-left:.65rem}.rubric-view .operation-flow{grid-template-columns:repeat(2,minmax(0,1fr));align-items:start}.rubric-view .operation-flow dl>div{flex-wrap:wrap}.rubric-view .table-scroll:focus-visible{outline:3px solid var(--focus);outline-offset:3px}.lesson-lab[data-lesson="IV-58"] .lab-controls label{min-width:0}.lesson-lab[data-lesson="IV-58"] .lab-controls input{width:100%;min-width:0}.lesson-lab[data-lesson="IV-58"] .equation{white-space:pre-wrap;overflow-wrap:anywhere}.lesson-lab[data-lesson="IV-58"] .numeric-summary{grid-template-columns:repeat(auto-fit,minmax(min(100%,12rem),1fr))}.lesson-lab[data-lesson="IV-58"] .numeric-summary output{overflow-wrap:anywhere}@media(max-width:540px){.rubric-view .operation-flow{grid-template-columns:1fr}.lesson-lab[data-lesson="IV-58"] .lab-controls{grid-template-columns:1fr}}@media(prefers-reduced-motion:reduce){.lesson-lab[data-lesson="IV-58"] *{animation:none;transition:none;scroll-behavior:auto}}`}</style>
    <h3>Authored text and fictional judgments</h3>
    <p data-rubric-prompt><strong>Prompt:</strong> {result.texts.prompt}</p>
    <SavedTable label="The two unchanged authored responses" headers={['Response', 'Exact authored text']}>
      {fields('responseLabels').map((label, i) => <tr key={label} data-rubric-response={label}><th scope="row">{label}</th><td>{fields('responseTexts')[i]}</td></tr>)}
    </SavedTable>
    <p>{result.texts.contextPolicy}</p><p data-rubric-provenance>{result.texts.provenance}</p>
    <p>A rubric is a stated scoring rule. A criterion is one thing rated: clarity or context fit here. The two fictional annotators supply separate judgments; neither is declared correct. Changing a rating, weight or threshold changes the proxy calculation while these response texts stay fixed.</p>
    <SavedTable label="Whole current root: all ten saved raw numeric words" headers={['Raw field', 'Saved value', 'Meaning and admission']}>
      {fields('rawFields').map((field, i) => <tr key={field} data-rubric-raw={field}><th scope="row">{field}</th><td>{show(raw[i])}</td><td>{i < 8 ? 'Fictional integer rating 0, 1 or 2; -0 admitted without losing its word' : i === 8 ? 'Clarity weight w in [0,1], including -0' : 'Inclusive threshold tau in [0,2], including -0'}</td></tr>)}
    </SavedTable>
    <p>{result.texts.shapePolicy}</p>

    <h3>Save the complement, then both products and their sum</h3>
    <p data-rubric-complement>Saved clarity weight w={show(raw[8])}; saved context-fit weight c=1-w={show(complement[0])}. A weighted score multiplies each rating by its weight, then adds the actual two products.</p>
    <SavedTable label="Actual ratings, two saved products and weighted scores" headers={['Response / annotator', 'Clarity rating', 'Context-fit rating', 'w × clarity', 'Saved c × context fit', 'Saved sum']}>
      {rows.map((row, i) => <tr key={row} data-rubric-score={row}><th scope="row">{row}</th><td>{show(raw[2 * i])}</td><td>{show(raw[2 * i + 1])}</td><td>{show(products[2 * i])}</td><td>{show(products[2 * i + 1])}</td><td>{show(scores[i])}</td></tr>)}
    </SavedTable>
    <p>{result.texts.scorePolicy}</p>
    <h3>Average each response’s two saved annotator scores</h3>
    <SavedTable label="Response means: saved operands, sums, divisors and means" headers={['Response', 'Annotator 0 score', 'Annotator 1 score', 'Saved sum', 'Saved divisor', 'Saved mean']}>
      {responses.map((response, i) => { const record = step(`rubric_mean_${response}`); return <tr key={response} data-rubric-mean={response}><th scope="row">{response}</th><td>{show(record.inputs.annotator0)}</td><td>{show(record.inputs.annotator1)}</td><td>{show(record.outputs.sum)}</td><td>{show(record.inputs.two)}</td><td>{show(means[i])}</td></tr>; })}
    </SavedTable>
    <p>{result.texts.meanPolicy}</p>

    <h3>Keep criterion disagreement visible beside aggregate disagreement</h3>
    <SavedTable label="Each criterion: raw ratings, unweighted mean and signed/absolute disagreement" headers={['Response / criterion', 'Annotator 0 rating', 'Annotator 1 rating', 'Criterion mean', 'Signed difference 0−1', 'Absolute difference']}>
      {responses.flatMap((response, r) => criteria.map((criterion, c) => { const i = 2 * r + c, record = step(`rubric_criterionMean_${response}${c}`); return <tr key={`${response}${c}`} data-rubric-criterion={`${response}${c}`}><th scope="row">{response} · {criterion}</th><td>{show(record.inputs.annotator0)}</td><td>{show(record.inputs.annotator1)}</td><td>{show(criterionMeans[i])}</td><td>{show(criterionDifference[i])}</td><td>{show(criterionDisagreement[i])}</td></tr>; }))}
    </SavedTable>
    <SavedTable label="After aggregation: signed and absolute disagreement of saved weighted scores" headers={['Response', 'Annotator 0 score', 'Annotator 1 score', 'Signed difference 0−1', 'Absolute difference']}>
      {responses.map((response, i) => <tr key={response} data-rubric-aggregate={response}><th scope="row">{response}</th><td>{show(scores[2 * i])}</td><td>{show(scores[2 * i + 1])}</td><td>{show(aggregateDifference[i])}</td><td>{show(aggregateDisagreement[i])}</td></tr>)}
    </SavedTable>
    <p>{result.texts.disagreementPolicy}</p>
    <p>In the fixed default, A’s raw criterion differences are +1 and -2, while its saved aggregate difference is +1/4. Weighting can make opposing differences cancel. These measures describe different views of the same judgments; a small aggregate difference does not establish agreement on each criterion.</p>

    <h3>Compare actual scores; keep rank, agreement and threshold separate</h3>
    <SavedTable label="Three actual A/B comparisons and explicit rank codes" headers={['Comparison', 'Saved A operand', 'Saved B operand', 'Saved rank code', 'Rank label']}>
      {fields('comparisonKeys').map((comparison, i) => { const record = step(`rubric_rank_${i}`); return <tr key={comparison} data-rubric-rank={comparison}><th scope="row">{comparison}</th><td>{show(record.inputs.scoreA)}</td><td>{show(record.inputs.scoreB)}</td><td>{show(ranks[i])}</td><td>{fields('rankResults')[i]}</td></tr>; })}
    </SavedTable>
    <p data-rubric-category>The whole root saves mean A={show(result.outputs.meanScoreA)}, mean B={show(result.outputs.meanScoreB)}, meanRank={show(result.outputs.meanRank)}. Separately, annotatorAgreementCategory={show(result.outputs.annotatorAgreementCategory)} means “{result.texts.agreementCategory}”, using only the two annotator ranks.</p>
    <p>{result.texts.rankPolicy}</p>
    <SavedTable label="All six saved inclusive threshold comparisons" headers={['Target', 'Saved score operand', 'Saved tau operand', 'Saved flag (0 or 1)', 'Threshold label']}>
      {fields('thresholdTargetKeys').map((target, i) => { const record = step(`rubric_pass_${target}`); return <tr key={target} data-rubric-pass={target}><th scope="row">{target}</th><td>{show(record.inputs.score)}</td><td>{show(record.inputs.tau)}</td><td>{show(passes[i])}</td><td>{fields('passResults')[i]}</td></tr>; })}
    </SavedTable>
    <p>{result.texts.thresholdPolicy}</p>
    <p>The threshold is the chosen minimum rubric score. Its pass/fail label answers a different question from “which score is higher?” Both responses can pass, both can fail, or only one can pass. A tied pair can pass at equality. These statements concern this authored matrix and threshold.</p>

    <h3>Six formal score sensitivities with respect to w</h3>
    <p>A derivative describes the rate of change of a real-valued function. Hold all ratings fixed: a row’s real score is w×clarity+(1-w)×context fit, so its formal derivative is clarity−context fit. A response mean’s derivative averages its two row derivatives. The table reads the saved formal sensitivities.</p>
    <SavedTable label="Four row derivatives and two mean derivatives, in saved target order" headers={['Score target', 'Saved first operand', 'Saved second operand', 'Operation on these operands', 'Saved formal derivative']}>
      {fields('scoreTargetKeys').map((target, i) => { const record = step(`rubric_weightGradient_${target}`); return <tr key={target} data-rubric-gradient={target}><th scope="row">{target}</th><td>{show(i < 4 ? record.inputs.score0 : record.inputs.annotator0)}</td><td>{show(i < 4 ? record.inputs.score1 : record.inputs.annotator1)}</td><td>{i < 4 ? 'clarity − context fit' : `saved sum ${show(record.outputs.sum)} divided by saved ${show(record.inputs.two)}`}</td><td>{show(gradient[i])}</td></tr>; })}
    </SavedTable>
    <p>{result.texts.gradientPolicy}</p>
    <details><summary>Why a smooth score does not give a derivative of a threshold decision</summary><p>Fixed default ratings with tau=5/4 put A1 exactly on the threshold at w=3/4. With h=2^-10, its plus score is 1279/1024 and fails; its minus score is 1281/1024 and passes; the central score 1280/1024 passes at equality. This hand case illustrates a jumping Boolean downstream of an affine real score.</p><p>{result.texts.diagnosticPolicy}</p><p>No finite-difference packet or authority verdict is produced by this view.</p></details>
    <details><summary>Rounding counterexamples, negative zero and input boundaries</summary><p>{result.texts.counterexamplePolicy}</p><p>{result.texts.zeroPolicy}</p><p>{result.texts.inputPolicy}</p><p>{result.texts.boundsPolicy}</p><p>{result.texts.numericPolicy}</p></details>

    <details><summary>Saved source counts and limits of this evaluation proxy</summary>
      <SavedTable label="Declared setup and finish counts from actual saved outputs" headers={['Counter', 'Saved integer value']}>
        {Object.entries(step('setup').outputs).slice(10).map(([key, value]) => <tr key={key} data-rubric-count={`setup-${key}`}><th scope="row">setup.{key}</th><td>{show(value)}</td></tr>)}
        {Object.entries(step('finish').outputs).slice(4).map(([key, value]) => <tr key={key} data-rubric-count={`finish-${key}`}><th scope="row">finish.{key}</th><td>{show(value)}</td></tr>)}
      </SavedTable>
      <p>{result.texts.computePolicy}</p><p>{result.texts.limitsPolicy}</p>
    </details>
    <details data-rubric-operations><summary>Complete saved operation text fallback: every frame in trace order</summary><SavedOperations steps={result.steps} selectedStep={selectedStep} /></details>
    <p>Every numeric table above reads this complete saved root. Numbers use round-trip decimal text, with negative zero shown as -0; display text never feeds computation. The inspector below exposes all scalar aliases, full text evidence and every tensor’s named axes, shape, dtype, precision, provenance and storage values. The selected trace step only highlights its saved operation.</p>
    <p>Weights and thresholds can change a proxy conclusion without changing either response. Selecting them after viewing these examples can overfit the examples. Separate held-out evaluation and actual observations would be needed to study behavior beyond this authored pair.</p>
  </section>;
}

export default function IV58Lab() {
  return <TextLessonLab id="IV-58" title="Alignment, Safety and Evaluation Limits" initial={{ ...DEFAULT_IV58 }}
    textControls={[]} controls={iv58Controls} derive={deriveIV58} exercises={exercisesIV58}
    intro={<><p>Inspect two authored short-break responses through two fictional annotators and two criteria. Edit eight integer ratings, the clarity weight w and the inclusive threshold tau to recompute the complete transparent rubric. This evaluates invented judgments without running or training a model.</p><p>Ratings must be integers 0, 1 or 2; w accepts any finite number in [0,1] and tau in [0,2]. All ten numeric fields admit -0 and keep its stored sign. Invalid, fractional-rating or unfinished drafts retain the last valid input state while withholding all computed evidence, explanations and graded questions. Fix the draft or reset to restore results. Reset restores the stated default; editing, resetting or selecting a trace step clears answers.</p></>}
    projection={(result, selectedStep) => <RubricView result={result} selectedStep={selectedStep} />}>
    <p>Exactly five graded questions use fully stated fixed cases or the current whole saved root. Opening evidence leaves inputs and grades alone. Tables can be focused and scrolled with the keyboard; trace navigation, reset and every input use the existing house controls.</p>
  </TextLessonLab>;
}
