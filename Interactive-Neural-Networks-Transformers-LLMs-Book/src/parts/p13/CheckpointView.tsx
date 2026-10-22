import { useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import type { StepRecord } from '../../platform/numerics';
import type { DefinedTextResult } from '../p09/model/text';

function SavedTable({ label, headers, children }: { label: string; headers: string[]; children: ComponentChildren }) {
  return <div class="table-scroll" tabIndex={0} role="region" aria-label={label}><table><caption>{label}</caption><thead><tr>{headers.map(header => <th scope="col" key={header}>{header}</th>)}</tr></thead><tbody>{children}</tbody></table></div>;
}
function SavedOperations({ steps, selectedStep }: { steps: StepRecord[]; selectedStep?: StepRecord }) {
  return <>{steps.map(step => <article key={step.id} data-checkpoint-step={step.id} aria-current={selectedStep?.id === step.id ? 'step' : undefined}>
    <h4>{step.id}: {step.label}</h4><p class="equation">{step.equation}</p><p>{step.explanation}</p>
    <div class="operation-flow">{(['inputs', 'outputs'] as const).map(side => <div key={side}><h5>Saved {side}</h5><dl>{Object.entries(step[side]).map(([key, value]) => <div key={key}><dt>{key}</dt><dd>{Object.is(value, -0) ? '-0' : String(value)}</dd></div>)}</dl></div>)}</div>
  </article>)}</>;
}
const show = (value: number) => Object.is(value, -0) ? '-0' : String(value);

export default function CheckpointView({ result, selectedStep }: { result: DefinedTextResult; selectedStep?: StepRecord }) {
  const [rowChoice, setRow] = useState(0), [stateChoice, setState] = useState('Prefix');
  const [parameter, setParameter] = useState(0), [wordChoice, setWord] = useState(0), [classChoice, setClass] = useState(2);
  const o = result.outputs;
  const step = (id: string) => result.steps.find(record => record.id === id)!;
  const tensor = (id: string) => result.tensors.find(record => record.id === id)!;
  const values = (id: string) => tensor(id).values as number[];
  const textList = (key: string) => result.texts[key] as string[];
  const rows = result.steps.filter(record => record.id.endsWith('_select'));
  const row = rows[rowChoice], prefix = row.id.slice(0, -'_select'.length);
  const states = result.tensors.filter(record => record.id.endsWith('_Theta')).map(record => record.id.slice(0, -'_Theta'.length));
  const state = states.includes(stateChoice) ? stateChoice : 'Prefix';
  const keys = textList('parameterKeys'), fields = textList('comparisonFields');
  const words = [...textList('checkpointConfigWords'), ...textList('checkpointWords')];
  const wordLabels = textList('bitWordOrder'), c = classChoice;
  const doc = row.outputs.docID === 0 ? 'A' : 'B', forward = `forward${doc}`;
  const gradient = step(`${prefix}_gradient_row_0`), active = gradient.outputs[`active${c}`] === 1;
  const loss = step(`${prefix}_loss`), optimizer = step(`${prefix}_optimizer_setup`);
  const wordParameter = wordChoice < 4 ? undefined : (wordChoice - 4) % keys.length;
  const wordSteps = wordParameter === undefined ? ['encode_config', 'decode_config'] : [`encode_parameter_${wordParameter}`, `decode_parameter_${wordParameter}`];
  return <section class="checkpoint-view" aria-label="IV-53 saved checkpoint and continuation evidence">
    <style>{`.checkpoint-view{min-width:0}.checkpoint-view h3{margin-top:2rem}.checkpoint-view select{width:100%;min-width:0}.checkpoint-view code,.checkpoint-view dd,.checkpoint-view th{overflow-wrap:anywhere}.checkpoint-view dd{margin-left:0}.checkpoint-view th,.checkpoint-view td{vertical-align:top}.checkpoint-view caption{text-align:left;padding:.6rem;font-weight:650;color:var(--teal)}.checkpoint-view article{border-top:1px solid var(--line);padding-block:.8rem}.checkpoint-view [aria-current=step]{border-left:3px solid var(--teal);padding-left:.65rem}.checkpoint-view .operation-flow{grid-template-columns:repeat(2,minmax(0,1fr));align-items:start}.checkpoint-view .operation-flow dl>div{flex-wrap:wrap}.checkpoint-view .checkpoint-inspection{background:var(--soft);padding:1rem}.checkpoint-view .checkpoint-json{white-space:pre-wrap;overflow-wrap:anywhere;max-height:24rem;overflow:auto;padding:1rem;border:1px solid var(--line);background:var(--surface)}.lesson-lab[data-lesson="IV-53"] .lab-controls label{min-width:0}.lesson-lab[data-lesson="IV-53"] .lab-controls select{width:100%}@media(max-width:540px){.checkpoint-view .operation-flow{grid-template-columns:1fr}.lesson-lab[data-lesson="IV-53"] .lab-controls{grid-template-columns:1fr}}`}</style>
    <h3>Did the saved state survive — and did continuation agree?</h3>
    <div class="numeric-summary" role="status" aria-live="polite" aria-atomic="true" aria-label="Actual checkpoint comparison flags">
      {[['roundtripEqual', 'Prefix → decoded: all state'], ['stateEqual', 'Baseline → resumed: final full state'], ['trajectoryEqual', 'Every corresponding update'], ['thetaEqual', 'Final weights only']].map(([key, label]) => <div key={key}><span>{label}</span><output data-checkpoint-flag={key}>{o[key] === 1 ? 'equal (1)' : 'different (0)'}</output></div>)}
    </div>
    <p>Round-trip compares the original prefix with its unmodified decode. Recovery is applied afterwards. Final-state equality compares all weights, moments, counters, RNG, order, cursor and epoch. Trajectory equality also checks samples, pre-update losses, gradients and every post-update state. Equal weights alone do not settle the other comparisons.</p>
    <p data-checkpoint-case>Current saved experiment: seed={o.seed}, split={o.split}, mode={o.mode}, η={o.eta}, optimizer={o.optimizer === 1 ? 'Adam' : 'SGD'}. {result.texts.recoveryPolicy}</p>
    <p><strong>Every NLL below is measured BEFORE its associated update.</strong> NLL (negative log-likelihood) measures surprise at the known EOS target; lower means more target probability for that sample. There is no objective evaluation after the final update and no training curve of a fixed evaluation set.</p>
    <SavedTable label="Six actual update rows: baseline, interrupted prefix and decoded suffix" headers={['Saved row / completed index before', 'Sample / input → target', 'Pre-update NLL', 'Before: RNG / order / cursor / epoch', 'After: RNG / order / cursor / epoch', 'After: tAdam / completedUpdates']}>
      {rows.map(saved => {
        const p = saved.id.slice(0, -'_select'.length), advance = step(`${p}_advance`);
        return <tr key={p} data-checkpoint-row={p}><th scope="row">{p} / {saved.inputs.completedUpdates}</th><td>{saved.outputs.docID === 0 ? 'A' : 'B'} / {saved.outputs.inputID} → {saved.outputs.targetID}</td><td>{show(step(`${p}_loss`).outputs.meanNLL)}</td><td>{saved.inputs.rng} / [{saved.inputs.order0},{saved.inputs.order1}] / {saved.inputs.cursor} / {saved.inputs.epoch}</td><td>{advance.outputs.rng} / [{advance.outputs.order0},{advance.outputs.order1}] / {advance.outputs.cursor} / {advance.outputs.epoch}</td><td>{advance.outputs.tAdam} / {advance.outputs.completedUpdates}</td></tr>;
      })}
    </SavedTable>
    <p>{result.texts.trainingScope} Saved counts: updates={o.realUpdates}; initial full forwards={o.fullForwardCalls}; current readouts={o.readoutCalls}; RNG draws={o.rngDraws}. A and B each have one input, one EOS target, mask=1 and included-target count N=1.</p>

    <div class="lab-controls checkpoint-inspection">
      <label for="IV-53-row">Actual update row (inspection only)<select id="IV-53-row" value={rowChoice} onChange={event => setRow(Number(event.currentTarget.value))}>{rows.map((saved, i) => <option key={saved.id} value={i}>{saved.id}</option>)}</select></label>
      <label for="IV-53-state">Saved state boundary (inspection only)<select id="IV-53-state" value={state} onChange={event => setState(event.currentTarget.value)}>{states.map(name => <option key={name} value={name}>{name}</option>)}</select></label>
      <label for="IV-53-parameter">Parameter coordinate (inspection only)<select id="IV-53-parameter" value={parameter} onChange={event => setParameter(Number(event.currentTarget.value))}>{keys.map((key, k) => <option key={key} value={k}>{k}: {key}</option>)}</select></label>
      <label for="IV-53-word">Encoded float word (inspection only)<select id="IV-53-word" value={wordChoice} onChange={event => setWord(Number(event.currentTarget.value))}>{wordLabels.map((label, i) => <option key={label} value={i}>{i}: {label}</option>)}</select></label>
      <label for="IV-53-class">Model class slot (inspection only)<select id="IV-53-class" value={c} onChange={event => setClass(Number(event.currentTarget.value))}>{values(`${forward}_AllClassIDs`).map((id, i) => <option key={id} value={i}>Slot {i}: ID {id}{i < o.classCount ? ' — active' : ' — inactive; no P'}</option>)}</select></label>
    </div>
    <p role="status" aria-live="polite" aria-atomic="true">Inspecting {prefix}, state {state}, parameter {keys[parameter]}, word {wordLabels[wordChoice]}, class slot {c}. These selectors index saved evidence only; they preserve the raw inputs, selected trace step and question cases.</p>
    {selectedStep && <p data-checkpoint-selected-step={selectedStep.id}>Selected trace: {selectedStep.id}. Matching saved operations below are marked current. This trace cursor is independent of the inspection selectors.</p>}

    <h3>Complete saved state: {state}</h3>
    <p>θ (theta) is a trainable readout coordinate. First moment m averages signed gradients; second moment v averages squared gradients. The fifteen coordinates are ten U weights in feature-major [2,5] storage, then five biases. Adam’s step tAdam controls bias correction; completedUpdates counts successful optimizer transitions for either optimizer.</p>
    <SavedTable label={`${state}: all fifteen parameter and optimizer-memory coordinates`} headers={['Parameter', 'θ', 'm', 'v']}>
      {keys.map((key, k) => <tr key={key}><th scope="row">{key}</th>{['Theta', 'M', 'V'].map(name => <td key={name}>{show(values(`${state}_${name}`)[k])}</td>)}</tr>)}
    </SavedTable>
    <SavedTable label="Important actual continuation boundaries" headers={['Boundary', 'tAdam / completedUpdates', 'Future RNG (uint32)', 'Prefetched order', 'Cursor / epoch']}>
      {[...new Set([state, 'Initial', 'Prefix', 'Decoded', 'Recovered', 'BaselineFinal', 'ResumedFinal'])].map(name => <tr key={name}><th scope="row">{name}</th><td>{values(`${name}_Counters`).join(' / ')}</td><td>{show(values(`${name}_RNG`)[0])}</td><td>[{values(`${name}_Order`).join(',')}]</td><td>{values(`${name}_Position`).join(' / ')}</td></tr>)}
    </SavedTable>
    <p>{result.texts.iteratorPolicy} Normal uninterrupted transitions establish completedUpdates=2×epoch+cursor and order matching the current RNG high bit. These relations describe that history; the structural decoder does not authenticate origin or require these relations after an explicit intervention.</p>
    <details><summary>Selected boundary: actual tensor axes, dtype, precision and provenance</summary>{['Theta', 'M', 'V', 'Counters', 'RNG', 'Order', 'Position'].map(name => {
      const record = tensor(`${state}_${name}`);
      return <p key={name}><code>{record.id}</code>: {record.axes.map((axis, i) => `${axis}=${record.shape[i]}`).join(' × ')}; {record.dtype}; display precision {record.precision}. {record.provenance}</p>;
    })}</details>

    <h3>One actual readout, loss, gradient and update: {prefix}</h3>
    <p>The selected document {doc} uses its initial saved encoder Y with shape [batch,position,feature]=[1,1,2]. A feature is one numeric component of that encoder output. U is the trainable [feature,class] weight matrix; bias adds one value per class. Only this readout is repeated. Its logit z (unnormalized score) for active class index c is (Y[0]×U[0,c]+Y[1]×U[1,c])+bias[c]. P is the saved normalized exponential probability over the three active classes. No probability exists for the two inactive slots.</p>
    <SavedTable label={`Document ${doc}: actual initial fixed encoder features`} headers={['Tensor', 'Saved values']}>
      {['X', 'LN1', 'R1', 'LN2', 'Hidden', 'F', 'Y'].map(name => <tr key={name}><th scope="row">{forward}_{name}</th><td>[{values(`${forward}_${name}`).map(show).join(', ')}]</td></tr>)}
    </SavedTable>
    {active ? <SavedTable label={`${prefix}: active class ${c} actual distribution operands`} headers={['Logit z', 'Shifted z', 'exp(shifted)', 'Denominator', 'logS', 'P']}>
      <tr><th scope="row">{show(values(`${prefix}_Z`)[c])}</th>{['Shifted', 'Terms'].map(name => <td key={name}>{show(values(`${prefix}_${name}`)[c])}</td>)}{['Denominator', 'LogS'].map(name => <td key={name}>{show(values(`${prefix}_${name}`)[0])}</td>)}<td>{show(values(`${prefix}_P`)[c])}</td></tr>
    </SavedTable> : <p data-checkpoint-inactive>No logit, exponential, P or target indicator was computed for slot {c}. Its saved logit derivative is a structural zero; its parameters and optimizer memory are still retained.</p>}
    <p>Let max be the largest active logit and logS the logarithm of the sum of their shifted exponentials. For the actual EOS target, NLL=(max−targetLogit)+logS. The loss mask is 1 and N=1 here; the source still performs mask multiplication, accumulation and division.</p>
    <SavedTable label={`${prefix}: all actual PRE-update loss operands and reductions`} headers={['max', 'targetLogit', 'logS', 'target P', 'gap', 'NLL', 'mask×NLL', 'loss sum', 'mean NLL']}>
      <tr>{['max', 'targetLogit', 'logS', 'probability'].map(name => <td key={name}>{show(loss.inputs[name])}</td>)}{['gap', 'nll', 'weightedNLL', 'lossSum', 'meanNLL'].map(name => <td key={name}>{show(loss.outputs[name])}</td>)}</tr>
    </SavedTable>
    <SavedTable label={`${prefix}: selected class gradient, mask=1 and N=1`} headers={['Slot', 'Actual P', 'Target indicator', 'P−indicator', 'Mask×difference', 'dLogit']}>
      <tr><th scope="row">{c}</th><td>{active ? show(gradient.inputs[`probability${c}`]) : 'Absent'}</td><td>{active ? show(gradient.inputs[`indicator${c}`]) : 'Not computed'}</td><td>{active ? show(gradient.outputs[`difference${c}`]) : 'Not computed'}</td><td>{active ? show(gradient.outputs[`masked${c}`]) : 'Not computed'}</td><td>{show(gradient.outputs[`gradient${c}`])}{!active && ' (structural zero)'}</td></tr>
    </SavedTable>
    <p>A gradient g tells how this current loss changes with a parameter. dLogit[c] is the derivative with respect to class c’s logit; its target indicator is 1 for EOS and 0 otherwise. With feature index d equal to 0 or 1, U[d,c] has g=Y[d]×dLogit[c]; a bias uses dLogit directly, with accumulation from zero. All fifteen new coordinates use the same old parameter state and gradient vector.</p>
    <SavedTable label={`${prefix}: every actual simultaneous parameter update`} headers={['Parameter', 'θ before', 'Gradient g', 'Subtracted delta', 'θ after', 'm before / after', 'v before / after']}>
      {keys.map((key, k) => {
        const update = step(`${prefix}_optimizer_parameter_${k}`);
        return <tr key={key}><th scope="row">{key}</th><td>{show(update.inputs.theta)}</td><td>{show(update.inputs.gradient)}</td><td>{show(update.outputs.delta)}</td><td>{show(update.outputs.thetaNew)}</td><td>{show(update.inputs.mOld)} / {show(update.outputs.mNew)}</td><td>{show(update.inputs.vOld)} / {show(update.outputs.vNew)}</td></tr>;
      })}
    </SavedTable>
    <p>{result.texts.optimizerPolicy} For Adam, β1=β2=1/2 are decay factors; ε is the represented 1e-8 constant, and η scales the weight change. A prime means the new value: m′=β1 m+(1−β1)g and v′=β2 v+(1−β2)g². At new Adam step t, mHat=m′/(1−β1^t) and vHat=v′/(1−β2^t) are the bias-corrected moments. Subtract η×mHat/(sqrt(vHat)+ε) from θ. SGD instead subtracts ηg and keeps unused m/v and tAdam zero. The saved operations below retain the actual arithmetic order.</p>
    <p>{result.texts.powerPremise}</p>
    <details><summary>Why moment memory matters: a fixed hand calculation</summary><p>This exact-real helper example is separate from the current saved run: take one coordinate, old Adam step 1, gradient g=1, η=1 and β1=β2=1/2. If old m=v=1, then m′=v′=1/2+1/2=1; at new step 2 the correction is 1−1/4=3/4, so mHat=vHat=4/3. Reset only old m/v to 0 and the same calculation gives m′=v′=1/2, hence mHat=vHat=2/3. The subtracted changes are (4/3)/(sqrt(4/3)+ε) and (2/3)/(sqrt(2/3)+ε). These differ even though old θ and the counter agree. This illustrates the dependency; the actual binary64 operands for the selected coordinate are below.</p></details>
    <details><summary>{prefix}, {keys[parameter]}: actual contraction, optimizer setup, moment arithmetic and iterator commit</summary><SavedOperations steps={[step(`${prefix}_gradient_parameter_${parameter}`), optimizer, step(`${prefix}_optimizer_parameter_${parameter}`), step(`${prefix}_advance`)]} selectedStep={selectedStep} /></details>
    <details><summary>Selected sample, loss and class operations with their scope</summary><SavedOperations steps={[row, loss, gradient, ...(active ? [step(`${prefix}_readout_${c}`), step(`${prefix}_class_max`), step(`${prefix}_class_exp_${c}`), step(`${prefix}_class_normalize`), step(`${prefix}_class_probability_${c}`)] : [])]} selectedStep={selectedStep} /></details>

    <h3>All actual random draws and counter boundaries</h3>
    <p>The linear congruential generator (LCG) is a small deterministic teaching generator. Each draw computes next=(1664525×rng+1013904223) mod 4294967296, then bit=floor(next/2147483648). Bit 0 gives [A,B]; bit 1 gives [B,A]. Every integer product and sum is below 2^53. This is not cryptographic randomness or a promise of independent shuffles.</p>
    <SavedTable label="Every actual LCG draw: retained integer arithmetic and prefetched order" headers={['Draw ID / source RNG', 'Product', 'Sum', 'Next uint32', 'High bit', 'Order']}>
      {result.steps.filter(saved => saved.id.endsWith('_rng')).map(saved => <tr key={saved.id}><th scope="row">{saved.id} / {saved.inputs.rng}</th><td>{saved.outputs.product}</td><td>{saved.outputs.sum}</td><td>{saved.outputs.next}</td><td>{saved.outputs.bit}</td><td>[{saved.outputs.order0},{saved.outputs.order1}]</td></tr>)}
    </SavedTable>
    <p>Fixed hand case, seed 0 before any update: 1664525×0+1013904223=1013904223; reduction modulo 4294967296 leaves that value, and floor(1013904223/2147483648)=0, so prefetch [A,B]. After the second consumed item, the next draw is 1196435762 and again selects [A,B]. Seed 3 instead reaches 1018897798 then 2365144877, selecting [A,B] then [B,A]. These are fixed arithmetic illustrations, not extra draws in the saved trace.</p>
    <details><summary>Every actual draw, initial state, recovery and update boundary</summary><SavedOperations steps={result.steps.filter(saved => saved.id.endsWith('_rng') || saved.id === 'initial_state' || saved.id === 'recovery' || saved.id.endsWith('_advance'))} selectedStep={selectedStep} /></details>

    <h3>The actual checkpoint: ten slots, forty-nine float words</h3>
    <p>Binary64 is the 64-bit floating-point representation used here. Each float becomes sixteen lowercase hexadecimal digits in big-endian byte order (most significant bytes first). This retains finite bits, including +0 versus −0. The displayed signed high/low integers are two bit halves, not rounded values or unsigned RNG states.</p>
    <p>Representation hand example: +0 has word <code>0000000000000000</code>, whereas −0 has <code>8000000000000000</code> with signed high half −2147483648 and low half 0. Sixteen hex digits retain 16×4=64 bits. Ordinary numeric JSON can erase this distinction. This example explains the format; all 49 actual words below are copied from the saved checkpoint texts.</p>
    <p>Saved JSON length={o.checkpointCharacters} UTF-16 code units; cap={o.checkpointLimit}. Version is 1. The fixed slot names and revision labels below describe the same saved text. They are context identifiers, not hashes or proof of authentic training.</p>
    <ol start={0}>{textList('checkpointSlots').map(name => <li key={name}><code>{name}</code></li>)}</ol>
    <details><summary>Actual saved checkpoint JSON (read only)</summary><pre class="checkpoint-json" tabIndex={0} role="region" aria-label="Actual saved prefix checkpoint JSON" data-checkpoint-json>{result.texts.checkpointJSON}</pre></details>
    <details><summary>Actual context, config and continuation-field inventory</summary><dl>{['modelIdentity', 'dataIdentity', 'operationIdentity'].map(key => <div key={key}><dt>{key}</dt><dd>{result.texts[key]}</dd></div>)}</dl><p>Config slots: {textList('configFields').join(', ')}. Continuation fields: {textList('stateFields').join(', ')}.</p><p>{result.texts.checkpointPolicy}</p></details>
    <SavedTable label="All 49 actual encoded/decoded words and signed int32 halves" headers={['Word / field', 'Actual hexadecimal word', 'Encoded high / low', 'Decoded high / low']}>
      {wordLabels.map((label, i) => <tr key={label} data-checkpoint-word={i}><th scope="row">{i}: {label}</th><td><code>{words[i]}</code></td><td>{show(values('CheckpointBits')[2 * i])} / {show(values('CheckpointBits')[2 * i + 1])}</td><td>{show(values('DecodedBits')[2 * i])} / {show(values('DecodedBits')[2 * i + 1])}</td></tr>)}
    </SavedTable>
    <details><summary>Selected word {wordLabels[wordChoice]}: genuine encode/decode operands</summary><p>Config is grouped in one frame per phase; each parameter frame groups θ/m/v at that coordinate. The frames retain all actual conversions, including the selected word; grouping adds no model or codec computation here.</p><SavedOperations steps={wordSteps.map(step)} selectedStep={selectedStep} /></details>

    <h3>Full coordinate and field comparisons</h3>
    <p>Float flags use Object.is on actual values, which distinguishes signed zero. Discrete counters, RNG, order entries, cursor and epoch use exact integer value equality. A flag of 1 means equal; 0 means different. The tables preserve every coordinate, including inactive parameters and zero moments.</p>
    <SavedTable label="All 45 float-state equality flags: prefix/decoded and baseline/resumed" headers={['Parameter', 'Round-trip θ / m / v', 'Final θ / m / v']}>
      {keys.map((key, k) => <tr key={key}><th scope="row">{key}</th>{['RoundtripCoordinatesEqual', 'FinalCoordinatesEqual'].map(id => <td key={id}>{[0, 1, 2].map(a => values(id)[a * keys.length + k]).join(' / ')}</td>)}</tr>)}
    </SavedTable>
    <SavedTable label="Every discrete continuation coordinate and equality flag" headers={['Field', 'Prefix', 'Decoded', 'Round-trip flag', 'Baseline final', 'Resumed final', 'Final flag']}>
      {fields.map(field => {
        const saved = step('compare_fields');
        return <tr key={field}><th scope="row">{field}</th><td>{saved.inputs[`prefix_${field}`]}</td><td>{saved.inputs[`decoded_${field}`]}</td><td>{saved.outputs[`roundtrip_${field}`]}</td><td>{saved.inputs[`baseline_${field}`]}</td><td>{saved.inputs[`resumed_${field}`]}</td><td>{saved.outputs[`equal_${field}`]}</td></tr>;
      })}
    </SavedTable>
    <SavedTable label="Every paired update: sample/loss flags and all gradient/state/field flags" headers={['Update index', 'Sample / PRE-update NLL', '15 gradient flags', '15 θ flags', '15 m flags', '15 v flags', '7 discrete field flags']}>
      {[0, 1, 2].map(i => <tr key={i}><th scope="row">{i + 1}</th><td>{values('TrajectorySampleLossEqual').slice(i * 2, i * 2 + 2).join(' / ')}</td>{['Gradient', 'Theta', 'M', 'V'].map(name => <td key={name}>{values(`Trajectory${name}Equal`).slice(i * keys.length, (i + 1) * keys.length).join(', ')}</td>)}<td>{values('TrajectoryFieldsEqual').slice(i * fields.length, (i + 1) * fields.length).join(', ')}</td></tr>)}
    </SavedTable>
    <details><summary>Selected coordinate and all paired-update comparison operands</summary><SavedOperations steps={[step(`compare_parameter_${parameter}`), step('compare_fields'), ...[1, 2, 3].map(i => step(`compare_update_${i}`)), step('finish')]} selectedStep={selectedStep} /></details>
    <p>Mode 1 under SGD resets moments already zero. Mode 3 at split 2 resets cursor 0 to 0. At η=0 weights can agree while Adam memory still evolves. With seed 0/split 1/mode 2, samples and weight arithmetic can agree while RNG differs; seed 3 changes the third sample, without guaranteeing every weight or loss differs. The tables report the actual case rather than manufacturing divergence.</p>
    <details><summary>Actual fixed documents, tokenizer and full initial forward traces</summary>{(['docA', 'docB'] as const).map((name, i) => <div key={name}><h4>{name}: {JSON.stringify(result.texts[name])}</h4><p>Content IDs [{values(`${name}_ContentIDs`).join(',')}]; one-EOS sequence [{values(`${name}_SequenceIDs`).join(',')}]; corpus {JSON.stringify(result.texts[`${name}_corpus`])}; reconstruction {JSON.stringify(result.texts[`${name}_decoded`])}. {result.texts[`${name}_trainingStop`]}</p><SavedOperations steps={result.steps.filter(saved => saved.id.startsWith(`${name}_`) || saved.id.startsWith(`forward${i === 0 ? 'A' : 'B'}_`))} selectedStep={selectedStep} /></div>)}</details>
    <p>{result.texts.backendPolicy}</p><p>{result.texts.numericCoherence}</p>
    <p>All values and operations above come from the saved public root. The complete inspector below retains every tensor’s axes, shape, dtype, precision, provenance and stored values. Display indexing does not rerun a model, regenerate a checkpoint or create a separate raw state.</p>
  </section>;
}
