import { useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import type { StepRecord } from '../../platform/numerics';
import type { DefinedTextResult } from '../p09/model/text';
import { TRAINABLE_KEYS } from './model/training';

function SavedTable({ label, headers, children }: { label: string; headers: string[]; children: ComponentChildren }) {
  return <div class="table-scroll" tabIndex={0} role="region" aria-label={label}><table><caption>{label}</caption><thead><tr>{headers.map(header => <th scope="col" key={header}>{header}</th>)}</tr></thead><tbody>{children}</tbody></table></div>;
}
function SavedOperations({ steps, selectedStep }: { steps: StepRecord[]; selectedStep?: StepRecord }) {
  return <>{steps.map(step => <article key={step.id} data-training-step={step.id} aria-current={selectedStep?.id === step.id ? 'step' : undefined}>
    <h4>{step.id}: {step.label}</h4><p class="equation">{step.equation}</p><p>{step.explanation}</p>
    <div class="operation-flow">{(['inputs', 'outputs'] as const).map(side => <div key={side}><h5>Saved {side}</h5><dl>{Object.entries(step[side]).map(([key, value]) => <div key={key}><dt>{key}</dt><dd>{String(value)}</dd></div>)}</dl></div>)}</div>
  </article>)}</>;
}

export default function TrainingView({ result, selectedStep }: { result: DefinedTextResult; selectedStep?: StepRecord }) {
  const [rowChoice, setRow] = useState(0), [parameter, setParameter] = useState(0), [classChoice, setClass] = useState(2);
  const o = result.outputs;
  const tensor = (id: string) => result.tensors.find(record => record.id === id)!;
  const values = (id: string) => tensor(id).values as number[];
  const step = (id: string) => result.steps.find(record => record.id === id)!;
  const row = Math.min(rowChoice, values('TargetIDs').length - 1), c = classChoice;
  const doc = values('RowDocIDs')[row] === 0 ? 'A' : 'B', position = values('RowPositions')[row];
  const forward = `forward${doc}`, post = `post${doc}_${position}`;
  const ids = values('ActiveIDs'), active = c < ids.length;
  const gradient = step(`gradient_row_${row}`), contraction = step(`gradient_parameter_${parameter}`);
  const optimizer = step('optimizer_setup'), update = step(`optimizer_parameter_${parameter}`);
  const beforeLoss = step(`${forward}_loss_${position}`), afterLoss = step(`${post}_loss`);
  const inputIDs = values(`${forward}_InputIDs`);
  const show = (id: string, i: number) => String(values(id)[i]);
  return <section class="training-view" aria-label="IV-52 saved training evidence">
    <style>{`.training-view{min-width:0}.training-view h3{margin-top:2rem}.training-view select{width:100%;min-width:0}.training-view code,.training-view dd,.training-view th{overflow-wrap:anywhere}.training-view dd{margin-left:0}.training-view th,.training-view td{vertical-align:top}.training-view caption{text-align:left;padding:.6rem;font-weight:650;color:var(--teal)}.training-view article{border-top:1px solid var(--line);padding-block:.8rem}.training-view [aria-current=step]{border-left:3px solid var(--teal);padding-left:.65rem}.training-view .operation-flow{grid-template-columns:repeat(2,minmax(0,1fr));align-items:start}.training-view .operation-flow dl>div{flex-wrap:wrap}.training-view .training-streams{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,20rem),1fr));gap:1rem}.training-view .training-streams>div{border-top:2px solid var(--teal);min-width:0}.training-view .training-policies dd{font-size:.9rem}.training-view .training-inspection{background:var(--soft);padding:1rem}.lesson-lab[data-lesson="IV-52"] .lab-controls label{min-width:0}.lesson-lab[data-lesson="IV-52"] .lab-controls select{width:100%}@media(max-width:540px){.training-view .operation-flow{grid-template-columns:1fr}.lesson-lab[data-lesson="IV-52"] .lab-controls{grid-template-columns:1fr}}`}</style>
    <h3>Two actual token streams → selected real targets</h3>
    <p>{result.texts.trainingScope}</p>
    <div class="training-streams">{(['docA', 'docB'] as const).map((name, d) => <div key={name} data-training-document={name}>
      <h4>Document {d === 0 ? 'A' : 'B'}: <code>{JSON.stringify(result.texts[name])}</code></h4>
      <p>Raw UTF-8 bytes <code>{JSON.stringify(values(`${name}_SourceBytes`))}</code>; actual content IDs <code>{JSON.stringify(values(`${name}_ContentIDs`))}</code>; one-EOS sequence <code>{JSON.stringify(values(`${name}_SequenceIDs`))}</code>. Strict content reconstruction <code>{JSON.stringify(result.texts[`${name}_decoded`])}</code>.</p>
      <p>{d === 0 || o.batchSize === 2 ? 'Selected: true. Its real rows have an initial full forward and updated readout.' : 'Selected: false. B was validated and tokenized, but has no neural outputs, losses or gradients in this batch.'}</p>
      <details><summary>Document {d === 0 ? 'A' : 'B'}: tokenizer evidence</summary><p>Fixed corpus {JSON.stringify(result.texts[`${name}_corpus`])}; rules {JSON.stringify(result.texts[`${name}_ruleLabels`])}; expansions {JSON.stringify(result.texts[`${name}_ruleExpansions`])}; content labels {JSON.stringify(result.texts[`${name}_targetLabels`])}; content expansions {JSON.stringify(result.texts[`${name}_targetExpansions`])}. {result.texts[`${name}_trainingStop`]}</p></details>
    </div>)}</div>
    <p>{result.texts.batchPolicy} Active class IDs <code data-training-active-ids>{JSON.stringify(ids)}</code>. Public IDs label classes; they are not array offsets. U has shape [D,ModelRow]=[2,5], bias [5], and each selected Y has [B,T,D]=[1,T,2].</p>
    <p>{result.texts.objectivePolicy} A one-token document uses only mask slot 0. An unused slot 1 still validates but contributes no target. If a selected document is wholly loss-masked while N&gt;0 elsewhere, its full real neural evidence remains; loss masking does not change attention permissions.</p>
    <SavedTable label="All saved real rows and before/after target losses" headers={['Row / document / position', 'Input ID → target ID (compact row)', 'Loss mask / included', 'Before target P', 'Before NLL', 'Before mask×NLL', 'Before running sum', 'After target P', 'After NLL', 'After mask×NLL', 'After running sum']}>
      {values('TargetIDs').map((id, i) => <tr key={i} data-training-row={i}><th scope="row">{i} / {values('RowDocIDs')[i] === 0 ? 'A' : 'B'} / {show('RowPositions', i)}</th><td>{show('InputIDs', i)} → {id} ({show('TargetRows', i)})</td><td>{show('RequestedMask', i)} / {values('RequestedMask')[i] === 1 ? 'true' : 'false'}</td>{['BeforeTargetProbability', 'BeforeNLL', 'BeforeWeightedNLL', 'BeforeLossRunning', 'AfterTargetProbability', 'AfterNLL', 'AfterWeightedNLL', 'AfterLossRunning'].map(name => <td key={name}>{show(name, i)}</td>)}</tr>)}
    </SavedTable>
    <p class="equation" data-training-reduction>Before: saved sum {o.lossSumBefore} / included targets N={o.validTargets} = {o.meanNLLBefore}. After: saved sum {o.lossSumAfter} / the same N={o.validTargets} = {o.meanNLLAfter}. Saved change (after−before)={o.lossChange}.</p>
    <p>Here N counts included target tokens, not documents or attention cells. Different document lengths require one total-token denominator. N=0 makes the objective unavailable before neural work, with no mean or optimizer state published.</p>
    <details><summary>Saved target count and both mean reductions</summary><SavedOperations steps={['count', 'before_mean', 'gradient_count', 'after_mean'].map(step)} selectedStep={selectedStep} /></details>

    <div class="lab-controls training-inspection">
      <label for="IV-52-row">Saved prediction row (inspection only)<select id="IV-52-row" value={row} onChange={event => setRow(Number(event.currentTarget.value))}>{values('TargetIDs').map((id, i) => <option key={i} value={i}>Row {i}: {values('RowDocIDs')[i] === 0 ? 'A' : 'B'} position {values('RowPositions')[i]}, {values('InputIDs')[i]} → {id}</option>)}</select></label>
      <label for="IV-52-parameter">Saved parameter contraction and update<select id="IV-52-parameter" value={parameter} onChange={event => setParameter(Number(event.currentTarget.value))}>{TRAINABLE_KEYS.map((key, i) => <option key={key} value={i}>{key}</option>)}</select></label>
      <label for="IV-52-class">Saved compact vocabulary slot<select id="IV-52-class" value={c} onChange={event => setClass(Number(event.currentTarget.value))}>{values(`${forward}_AllClassIDs`).map((id, i) => <option key={id} value={i}>Slot {i}: ID{id} — {i < ids.length ? 'active' : 'inactive; no probability'}</option>)}</select></label>
    </div>
    <p role="status" aria-live="polite" aria-atomic="true" data-training-inspection>Inspecting saved row {row}, document {doc}, position {position}; parameter {TRAINABLE_KEYS[parameter]}; class slot {c}, active={active ? 'true' : 'false'}. These selectors only inspect the saved record and leave the trace cursor, starting inputs and question cases unchanged.</p>
    {selectedStep && <p data-training-selected-step={selectedStep.id}>Trace selection: {selectedStep.id}. Matching saved operations below are marked current.</p>}

    <h3>Document {doc}: its one or two actual old forward rows</h3>
    <p>Only the selected document’s saved initial forward is shown here. Select one of the other document’s prediction rows above to inspect its separate forward. Each row retains all three feed-forward hidden units, including the computed zero unit. Values below are stored without display rounding.</p>
    <SavedTable label={`Document ${doc}: actual initial encoder features and fixed block intermediates`} headers={['Position / input ID', 'X [1,T,2]', 'LN1 [1,T,2]', 'R1 [1,T,2]', 'LN2 [1,T,2]', 'Hidden [1,T,3]', 'F [1,T,2]', 'Y [1,T,2]']}>
      {inputIDs.map((id, t) => <tr key={t}><th scope="row">{t} / {id}</th>{['X', 'LN1', 'R1', 'LN2', 'Hidden', 'F', 'Y'].map(name => <td key={name}>{JSON.stringify(values(`${forward}_${name}`).slice(t * (name === 'Hidden' ? 3 : 2), (t + 1) * (name === 'Hidden' ? 3 : 2)))}</td>)}</tr>)}
    </SavedTable>
    <SavedTable label={`Document ${doc}: actual old causal permissions [B,H,Query,Key]=[1,1,T,T]`} headers={['Query', ...inputIDs.map((_, k) => `Key ${k}`)]}>
      {inputIDs.map((_, q) => <tr key={q}><th scope="row">{q}</th>{inputIDs.map((_, k) => <td key={k}>{String(tensor(`${forward}_Attentionallowed`).values[q * inputIDs.length + k])}</td>)}</tr>)}
    </SavedTable>
    <details><summary>Document {doc}: all saved initial full-forward operations</summary><SavedOperations steps={result.steps.filter(saved => saved.id.startsWith(`${forward}_`) && !saved.id.startsWith(`${forward}_loss_`))} selectedStep={selectedStep} /></details>

    <h3>Row {row}, class slot {c}: actual operands and probabilities</h3>
    <p>Logit z[c]=(Y[t,0]×U[0,c]+Y[t,1]×U[1,c])+bias[c]. A probability P[c] is the saved normalized exponential for an active class. Its target indicator is 1 only for the actual observed target. NLL uses (max−targetLogit)+logS, where logS is the logarithm of the saved shifted exponential sum.</p>
    <SavedTable label={`Saved gradient operands for row ${row}, compact class ${c}`} headers={['Active', 'Actual P before', 'Target indicator', 'P−indicator', 'Mask×difference', 'Divide by N: dLogit']}>
      <tr><th scope="row">{active ? 'true' : 'false'}</th><td>{active ? String(gradient.inputs[`probability${c}`]) : 'Absent: inactive class'}</td><td>{active ? String(gradient.inputs[`indicator${c}`]) : 'Not computed'}</td><td>{active ? String(gradient.outputs[`difference${c}`]) : 'Not computed'}</td><td>{active ? String(gradient.outputs[`masked${c}`]) : 'Not computed'}</td><td>{String(gradient.outputs[`gradient${c}`])}{!active && ' (structural zero)'}</td></tr>
    </SavedTable>
    {active ? <>
      <SavedTable label={`Saved active class ${c}, ID${ids[c]}: initial and updated distributions`} headers={['Phase', 'Logit', 'Max-shifted logit', 'Exponential term', 'Denominator', 'Actual P']}>
        <tr><th scope="row">Initial full forward</th><td>{show(`${forward}_Logits`, position * ids.length + c)}</td><td>{show(`${forward}_Shifted`, position * ids.length + c)}</td><td>{show(`${forward}_Terms`, position * ids.length + c)}</td><td>{show(`${forward}_Denominator`, position)}</td><td>{show(`${forward}_P`, position * ids.length + c)}</td></tr>
        <tr><th scope="row">Updated readout on same Y</th><td>{show(`${post}_Z`, c)}</td><td>{show(`${post}_Shifted`, c)}</td><td>{show(`${post}_Terms`, c)}</td><td>{show(`${post}_Denominator`, 0)}</td><td>{show(`${post}_P`, c)}</td></tr>
      </SavedTable>
      <details><summary>Selected class: initial/updated readout products and distribution steps</summary><SavedOperations steps={[step(`${forward}_readout_${position}_${c}`), step(`${forward}_class_${position}_max`), step(`${forward}_class_${position}_exp_${c}`), step(`${forward}_class_${position}_normalize`), step(`${forward}_class_${position}_probability_${c}`), step(`${post}_readout_${c}`), step(`${post}_class_max`), step(`${post}_class_exp_${c}`), step(`${post}_class_normalize`), step(`${post}_class_probability_${c}`)]} selectedStep={selectedStep} /></details>
    </> : <p data-training-inactive-class>No logit, normalized probability, exponential or target indicator was computed for this inactive class slot. Its saved derivative is structural zero; its raw initial U/bias values still validate and its coordinates remain in the optimizer table.</p>}
    <details><summary>Selected row: actual before/after target loss and all five logit derivatives</summary><SavedOperations steps={[beforeLoss, gradient, afterLoss]} selectedStep={selectedStep} /></details>

    <h3>Fifteen actual gradients → one simultaneous update</h3>
    <p>A gradient g is the derivative of this saved masked mean with respect to one initial readout parameter θ. For U[d,c], sum Y[row,d]×dLogit[row,c] in A-then-B position order; for bias[c], sum dLogit directly. Every new θ uses this same old gradient vector. The table includes inactive structural zeros.</p>
    <p>{result.texts.updatePolicy} First moments m average signed gradients; second moments v average squared gradients. Each starts at zero here. Adam’s bias-corrected moments are mHat/vHat; its denominator is sqrt(vHat)+ε, with ε outside the square root.</p>
    <SavedTable label="All fifteen saved readout coordinates, gradients, updates and moments" headers={['Parameter', 'Active class', 'θ before', 'Gradient g', 'Subtracted delta', 'θ after', 'm before', 'm after', 'v before', 'v after']}>
      {TRAINABLE_KEYS.map((key, k) => <tr key={key} data-training-parameter={key}><th scope="row">{key}</th><td>{step(`gradient_parameter_${k}`).inputs.active === 1 ? 'true' : 'false'}</td><td>{show('ThetaBefore', k)}</td><td>{show('Gradient', k)}</td><td>{String(step(`optimizer_parameter_${k}`).outputs.delta)}</td><td>{show('ThetaAfter', k)}</td><td>{show('MBefore', k)}</td><td>{show('MAfter', k)}</td><td>{show('VBefore', k)}</td><td>{show('VAfter', k)}</td></tr>)}
    </SavedTable>
    <SavedTable label="Actual shared optimizer counters for the fifteen-coordinate update" headers={['Counter', 'Before', 'After']}>
      <tr><th scope="row">Adam-only tAdam</th><td>{show('CountersBefore', 0)}</td><td>{show('CountersAfter', 0)}</td></tr><tr><th scope="row">Global completedUpdates</th><td>{show('CountersBefore', 1)}</td><td>{show('CountersAfter', 1)}</td></tr>
    </SavedTable>
    <p data-training-optimizer-branch>Saved optimizer: {optimizer.inputs.optimizer === 1 ? 'Adam' : 'SGD'}; η={optimizer.inputs.eta}. {optimizer.inputs.eta === 0 ? 'η=0 preserves weights while the available update still advances counters; Adam moments are still computed.' : 'A finite step may increase, decrease or preserve the objective.'} SGD leaves unused m/v and tAdam zero. Inactive Adam controls still validate.</p>
    <SavedTable label={`Actual ordered contraction for ${TRAINABLE_KEYS[parameter]}`} headers={['Prediction row', 'Saved dLogit g', 'Saved Y feature', 'Saved product', 'Saved running sum']}>
      {values('TargetIDs').map((_, r) => <tr key={r}><th scope="row">{r}</th><td>{String(contraction.inputs[`g${r}`])}</td><td>{contraction.inputs.d >= 0 ? String(contraction.inputs[`y${r}`]) : 'Bias: direct sum'}</td><td>{contraction.inputs.d >= 0 ? String(contraction.outputs[`product${r}`]) : 'No feature product'}</td><td>{String(contraction.outputs[`running${r}`])}</td></tr>)}
    </SavedTable>
    <details><summary>Selected parameter: full contraction, common optimizer setup and actual update operands</summary><SavedOperations steps={[contraction, optimizer, update]} selectedStep={selectedStep} /></details>

    <h3>Updated loss: new readout, same actual Y</h3>
    <p>{result.texts.postPolicy}</p>
    <p data-training-call-counts>Saved tokenizerCalls={o.tokenizerCalls}; initial fullForwardCalls={o.fullForwardCalls}; updated postReadoutRows={o.postReadoutRows}. No additional full encoder call occurs after the update. Initial U/bias editor limits describe starting inputs; finite derived weights may lie beyond them and are neither clamped nor put back through that editor. The tokenizer corpus, encoder defaults and tensor metadata are fixed; each edit creates a fresh detached saved record.</p>
    <p>{result.texts.lossChangePolicy}</p>
    <details><summary>Both actual tokenizer traces, EOS append steps and final call counts</summary><SavedOperations steps={result.steps.filter(saved => saved.id.startsWith('docA_') || saved.id.startsWith('docB_') || saved.id === 'setup' || saved.id === 'finish')} selectedStep={selectedStep} /></details>
    <details><summary>Saved model and computation policies</summary><dl class="training-policies">{['tokenizerPolicy', 'gradientPolicy', 'numericCoherence', 'provenance'].map(key => <div key={key}><dt>{key}</dt><dd>{result.texts[key]}</dd></div>)}</dl></details>
    <p>All tables copy the same saved record. Scrollable tables are named and keyboard-focusable; permissions use true/false words. The complete inspector below retains each tensor’s actual dtype, rank, axes, shape, precision and provenance. Inspection performs storage indexing only; displayed operands never feed another model calculation.</p>
  </section>;
}
