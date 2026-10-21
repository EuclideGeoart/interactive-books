import { useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import type { StepRecord, TensorRecord } from '../../platform/numerics';
import type { DefinedLanguageResult } from './model/language';

type Lesson = 'IV-40' | 'IV-41' | 'IV-42';
const tokenLabels: Record<number, string> = { 97: 'a', 98: 'b', 512: 'EOS', 768: 'PAD' };
const tokenLabel = (id: number) => tokenLabels[id] ?? String(id);
export default function LanguageView({ result, lesson, selectedStep }: { result: DefinedLanguageResult; lesson: Lesson; selectedStep?: StepRecord }) {
  const [rowChoice, setRowChoice] = useState(0), [classChoice, setClassChoice] = useState(0);
  const find = (id: string) => result.tensors.find(record => record.id === id);
  const numbers = (id: string) => find(id)!.values as number[];
  const count = lesson === 'IV-40' ? result.outputs.contextLength : 3, t = Math.min(rowChoice, count - 1), c = classChoice;
  const positions = lesson === 'IV-41' ? numbers('ComputedPositions') : [];
  const k = lesson === 'IV-41' ? positions.indexOf(t) : t;
  const steps = result.steps.filter(step => step.id.startsWith(`row_${t}_`));
  const loss = result.steps.find(step => step.id === `row_${t}_target`);
  const prediction = result.steps.find(step => step.id === `row_${t}_argmax`);
  const affine = result.steps.find(step => step.id === `row_${t}_affine_${c}`);
  const derivative = result.steps.find(step => step.id === `gradient_${t}_${c}`);
  function table(label: string, headers: string[], rows: ComponentChildren) {
    return <div class="table-scroll" tabIndex={0} role="region" aria-label={`${lesson} ${label}`}><table>
      <caption>{label} — saved values without display rounding</caption>
      <thead><tr>{headers.map(header => <th scope="col" key={header}>{header}</th>)}</tr></thead><tbody>{rows}</tbody>
    </table></div>;
  }
  function operations(label: string, records: StepRecord[]) {
    return table(label, ['Saved step', 'Actual operands', 'Actual results'], records.map(step => <tr key={step.id} data-step={step.id} aria-current={selectedStep?.id === step.id ? 'true' : undefined}>
      <th scope="row">{step.id}</th>
      <td>{Object.entries(step.inputs).map(([key, value]) => <div key={key}>{key}={String(value)}</div>)}</td>
      <td>{Object.entries(step.outputs).map(([key, value]) => <div key={key}>{key}={String(value)}</div>)}</td>
    </tr>));
  }
  function parameter(record: TensorRecord) {
    return <div key={record.id}><h4>{record.id}</h4><p>{record.axes.map((axis, i) => `${axis}=${record.shape[i]}`).join(' × ')} · {record.dtype} · precision {record.precision}. {record.provenance}</p>
      {table(`${record.id} row-major storage`, ['Storage index', 'Value'], record.values.map((value, i) => <tr key={i}><th scope="row">{i}</th><td>{String(value)}</td></tr>))}
    </div>;
  }
  return <section aria-label={`${lesson} actual language computation`}>
    <h3>{lesson === 'IV-40' ? 'A causal distribution from the observed current token' : lesson === 'IV-41' ? 'Physical storage, shifted targets and computed rows' : 'From three logits to loss and its exact analytic derivative'}</h3>
    <p>A logit is a score before normalization. The three prediction classes are a (public ID97, compact class0), b (98, class1), EOS (end of sequence, 512, class2). Public IDs name tokens; compact rows index tensors. PAD768 is a storage sentinel with no prediction class.</p>
    {lesson !== 'IV-42' && <p>This disclosed affine toy has a one-token receptive field: only the current observed a/b token enters E[2,2], then its two features multiply U[2,3] and receive Bias[3]. E has no EOS or PAD input row. This calculation has no attention, training or parameter update.</p>}
    <div class="lab-controls">
      <label for={`${lesson}-language-row`}>Physical position / loss row to inspect<select id={`${lesson}-language-row`} value={t} onChange={event => setRowChoice(Number(event.currentTarget.value))}>
        {Array.from({ length: count }, (_, i) => <option key={i} value={i}>{i}</option>)}
      </select></label>
      <label for={`${lesson}-language-class`}>Compact prediction class to inspect<select id={`${lesson}-language-class`} value={c} onChange={event => setClassChoice(Number(event.currentTarget.value))}>
        <option value={0}>0 — a (ID97)</option><option value={1}>1 — b (ID98)</option><option value={2}>2 — EOS (ID512)</option>
      </select></label>
    </div>
    <p role="status" aria-live="polite" aria-atomic="true">Inspecting physical row {t}, compact class {c}. {k < 0 ? 'This PAD-target row is uncomputed.' : `Numeric tensor row ${k}.`} View selectors change only the inspection; the exercises use the starting inputs.</p>
    {selectedStep && <p>Selected saved trace operation: <strong>{selectedStep.id}</strong>. A matching operation row is marked current only when it belongs to the inspected row below. Trace and view selectors are independent; all trace operations remain selectable above.</p>}
    {lesson === 'IV-40' && <>
      <p>Full observed sequence: {numbers('InputIDs').map((id, i) => <span key={i}>[{i}: {tokenLabel(id)} / {id}] </span>)}. Prefix available at position {t}: {numbers('InputIDs').slice(0, t + 1).map(id => tokenLabel(id)).join(', ')}. Saved receptive start/end are {String(numbers('ReceptiveStart')[t])}/{String(numbers('ReceptiveEnd')[t])}; only this current token is used.</p>
      <p>Observed continuation likelihood GIVEN x0 is {String(result.outputs.likelihood)}; conditional NLL is {String(result.outputs.conditionalNLL)} nats. At T1 the empty product is1 and sum0 by definition; the next distribution still has three real classes. No probability is assigned to the given first token.</p>
    </>}
    {lesson === 'IV-41' && <>
      <p>All four physical slots: {numbers('Slots').map((id, i) => <span key={i}>s{i}={tokenLabel(id)} ({id}) </span>)}. Physical row t aligns s[t] to target s[t+1]. NonPAD targets are computed even when their requested mask is0.</p>
      {table('All three physical rows', ['Physical t', 'Observed input ID', 'Next target ID', 'Target class', 'Requested mask', 'PAD target', 'Computed', 'Effective mask'], [0, 1, 2].map(i => <tr key={i} aria-current={i === t ? 'true' : undefined}>
        <th scope="row">{i}</th><td>{tokenLabel(numbers('InputIDs')[i])} ({String(numbers('InputIDs')[i])})</td><td>{tokenLabel(numbers('TargetIDs')[i])} ({String(numbers('TargetIDs')[i])})</td>
        <td>{String(numbers('TargetRows')[i])}</td><td>{String(numbers('RequestedMask')[i])}</td><td>{String(numbers('IsPadding')[i])}</td><td>{String(numbers('Computed')[i])}</td><td>{String(numbers('EffectiveMask')[i])}</td>
      </tr>))}
      {table('Compact computed rows map back to physical positions', ['Computed row k', 'Physical position t'], positions.map((position, index) => <tr key={position}><th scope="row">{index}</th><td>{position}</td></tr>))}
      <p>Teacher forcing feeds the actual stored input. At reset row0 predicts a, but physical row1 reads observed b; the prediction is not fed back. EOS→PAD is an ignored physical row with no E gather. Manually masked NLL is still real; PAD NLL does not exist.</p>
    </>}
    {k < 0 ? <p data-language-uncomputed="true">Ignored / PAD target: targetRow=-1 is a sentinel, never a gather index. There is no class probability, NLL or numeric tensor row for this position. Its effective weight is0.</p> : <>
      {affine && <p>Selected affine {affine.id}: products {String(affine.outputs.product0)} and {String(affine.outputs.product1)} sum to {String(affine.outputs.sum)}; bias {String(affine.inputs.bias)} gives logit {String(affine.outputs.logit)}.</p>}
      {table(`Probability row for physical position ${t}`, ['Compact class', 'Public ID', 'Logit', 'Shifted', 'exp(shifted)', 'Probability'], [0, 1, 2].map(j => <tr key={j} aria-current={j === c ? 'true' : undefined}>
        <th scope="row">{j}</th><td>{tokenLabel(numbers('ClassIDs')[j])} ({String(numbers('ClassIDs')[j])})</td><td>{String(numbers('Logits')[k * 3 + j])}</td><td>{String(numbers('Shifted')[k * 3 + j])}</td><td>{String(numbers('Terms')[k * 3 + j])}</td><td>{String(numbers('P')[k * 3 + j])}</td>
      </tr>))}
      <p>Saved maximum={String(numbers('Max')[k])}; S={String(numbers('Denominator')[k])}; ln(S)={String(numbers('LogS')[k])}; LSE={String(numbers('LSE')[k])}. Probabilities use shifted terms divided by S, with no epsilon or clipping.</p>
      {prediction && <p>Highest computed logit selects {tokenLabel(prediction.outputs.nextID)} (ID{String(prediction.outputs.nextID)}), stored probability {String(prediction.outputs.nextProbability)}. Exact logit ties choose the lowest compact class. Rounded probabilities can appear tied even when computed logits differ.</p>}
      {loss ? <p>Observed target {tokenLabel(loss.inputs.targetID)} (ID{String(loss.inputs.targetID)}, compact class{String(loss.inputs.targetRow)}) has target logit {String(loss.inputs.targetLogit)}, probability {String(loss.inputs.probability)}. NLL=(m−targetLogit)+ln(S) uses saved gap {String(loss.outputs.gap)} plus saved ln(S) {String(loss.inputs.logS)}, giving {String(loss.outputs.nll)} nats. Weight {String(loss.inputs.weight)} gives contribution {String(loss.outputs.contribution)}. {loss.inputs.weight === 0 ? 'This manually masked row is computed but excluded from both sum and count.' : 'This observed target contributes to the objective.'}</p> : <p>This is the final current next-token distribution; there is no observed next target to score. No final-row target loss is fabricated.</p>}
      {derivative && <p>Saved {derivative.id}: target indicator {String(derivative.outputs.indicator)}, weight/count factor {String(derivative.outputs.factor)}, probability-minus-indicator {String(derivative.outputs.difference)}, derivative {String(derivative.outputs.gradient)}. One-hot is1 at the target class and0 elsewhere; a masked row has exact zero derivatives.</p>}
      {lesson === 'IV-42' && table('Analytic derivative of weighted mean NLL', ['Row', 'd/d logit a', 'd/d logit b', 'd/d logit EOS'], [0, 1, 2].map(i => <tr key={i}><th scope="row">{i}</th>{[0, 1, 2].map(j => <td key={j}>{String(numbers('dLogits')[i * 3 + j])}</td>)}</tr>))}
    </>}
    {operations(`Saved operations for physical row ${t}`, steps)}
    {lesson !== 'IV-40' && <>
      <p>Effective count={String(result.outputs.validCount)}, weighted loss sum={String(result.outputs.lossSum)}, mean NLL={String(result.outputs.meanNLL)} nats, perplexity={String(result.outputs.perplexity)}. The denominator counts effective target weights. If none remain, the entire result becomes UNAVAILABLE rather than zero mean or perplexity1.</p>
      {operations('Weighted reduction and selected analytic derivative', result.steps.filter(step => step.id.startsWith('reduce_') || step.id === 'reduction' || step.id === `gradient_${t}_${c}`))}
      <p>Perplexity is exp(mean NLL), a geometric measure of inverse target probability. Different tokenizers change the prediction units, so their perplexities are not directly comparable. A gradient here is a sensitivity, not an independent validation or a learning step.</p>
    </>}
    {lesson !== 'IV-42' && <details><summary>Inspect the shared content embedding and output parameters</summary>{['E', 'U', 'Bias'].map(id => parameter(find(id)!))}</details>}
    <p>The full-precision inspector contains every saved tensor, its named axes, dtype and provenance. Common logit shifts preserve the real mathematical distribution, NLL and derivative; floating shifts can round away differences.</p>
  </section>;
}
