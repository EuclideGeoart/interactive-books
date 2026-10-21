import { useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import type { StepRecord } from '../../platform/numerics';
import type { DefinedTextResult } from '../p09/model/text';

const tokenNames: Record<number, string> = { 97: 'a', 98: 'b', 512: 'EOS', 256: 'ab', 257: 'abab' };
const token = (id: number) => `${tokenNames[id]} (ID${id})`;
export default function TinyLanguageView({ result, selectedStep }: { result: DefinedTextResult; selectedStep?: StepRecord }) {
  const [position, setPosition] = useState(0), [classChoice, setClassChoice] = useState(0), [keyChoice, setKeyChoice] = useState(0);
  const T = result.outputs.contextLength, V = result.outputs.classCount;
  const t = Math.min(position, T - 1), c = Math.min(classChoice, V - 1), j = Math.min(keyChoice, T - 1);
  const record = (id: string) => result.tensors.find(item => item.id === id)!;
  const numbers = (id: string) => record(id).values as number[];
  const step = (id: string) => result.steps.find(item => item.id === id)!;
  const ids = numbers('InputIDs'), targets = numbers('TargetIDs'), classIDs = numbers('ClassIDs'), allIDs = numbers('AllClassIDs');
  const loss = step(`loss_${t}`), chosen = step(`class_${t}_argmax`), affine = step(`readout_${t}_${c}`), derivative = step(`gradient_${t}_${c}`);
  function table(label: string, headers: string[], rows: ComponentChildren) {
    return <div class="table-scroll" tabIndex={0} role="region" aria-label={`IV-43 ${label}`}><table>
      <caption>{label} — saved values without display rounding</caption>
      <thead><tr>{headers.map(header => <th scope="col" key={header}>{header}</th>)}</tr></thead><tbody>{rows}</tbody>
    </table></div>;
  }
  function operations(label: string, entries: StepRecord[]) {
    return table(label, ['Saved operation', 'Actual operands', 'Actual results'], entries.map(entry => <tr key={entry.id} data-step={entry.id} aria-current={selectedStep?.id === entry.id ? 'true' : undefined}>
      <th scope="row">{entry.id}</th><td>{Object.entries(entry.inputs).map(([name, value]) => <div key={name}>{name}={String(value)}</div>)}</td>
      <td>{Object.entries(entry.outputs).map(([name, value]) => <div key={name}>{name}={String(value)}</div>)}</td>
    </tr>));
  }
  const normSteps = result.steps.filter(entry => entry.id.startsWith(`ln1_${t}_`) || entry.id.startsWith(`ln2_${t}_`));
  const ffnSteps = result.steps.filter(entry => entry.id.startsWith(`ffn_hidden_0_${t}_`) || entry.id.startsWith(`ffn_relu_0_${t}_`) || entry.id.startsWith(`ffn_output_0_${t}_`));
  return <section class="tiny-language-view" aria-label="IV-43 actual tiny decoder computation">
    <h3>Follow one observed position through the entire decoder</h3>
    <p>The raw input is <code>{JSON.stringify(result.texts.input)}</code>; strict BPE decoding reconstructed <code>{JSON.stringify(result.texts.decoded)}</code>. The fixed training corpus is <code>{JSON.stringify(result.texts.tokenizer_corpus)}</code>. A token is an ID naming a byte piece; an embedding supplies its two features. A logit is a class score before normalization. A target is the next observed ID whose probability is scored.</p>
    <ol aria-label="Actual computation stages">
      <li>BPE pieces and one final EOS → observed inputs and shifted targets.</li>
      <li>E gather → feature layer norm → Q/K/V projections → position rotations of Q/K.</li>
      <li>Causal attention → identity output projection → first residual → second layer norm.</li>
      <li>Three-coordinate ReLU FFN → second residual Y → active readout logits and probabilities.</li>
      <li>Target NLL → mean and perplexity → conditional readout derivatives.</li>
    </ol>
    <p>Here B=1 batch, D=2 features, H=1 attention head, Dk=Dv=2 head features and T={T} positions. Model active class count V={V} differs from tokenizer vocabulary size {String(result.outputs.tokenizer_vocabularyItems)}. Raw E[5,2], U[2,5] and Bias[5] keep the full map; only the active class prefix gets logits/probabilities.</p>
    {table('Tokens and shifted targets', ['Position t', 'Observed input', 'Compact embedding row', 'Next observed target', 'Target compact class', 'Saved NLL'], ids.map((id, i) => <tr key={i} data-tiny-position={i} aria-current={i === t ? 'true' : undefined}>
      <th scope="row">{i}</th><td>{token(id)}</td><td>{String(numbers('InputRows')[i])}</td><td>{token(targets[i])}</td><td>{String(numbers('TargetRows')[i])}</td><td>{String(numbers('NLL')[i])}</td>
    </tr>))}
    <p>The first piece {token(numbers('SequenceIDs')[0])} is given. Every printed target is scored, including final EOS. The saved last-row prediction is {token(result.outputs.nextID)} with probability {String(result.outputs.nextProbability)}; teacher forcing still uses the observed sequence.</p>
    <div class="lab-controls">
      <label for="IV-43-tiny-position">Observed position / attention query to inspect<select id="IV-43-tiny-position" value={t} onChange={event => setPosition(Number(event.currentTarget.value))}>
        {ids.map((id, i) => <option key={i} value={i}>{i} — {token(id)}</option>)}
      </select></label>
      <label for="IV-43-tiny-key">Attention key position to inspect<select id="IV-43-tiny-key" value={j} onChange={event => setKeyChoice(Number(event.currentTarget.value))}>
        {ids.map((id, i) => <option key={i} value={i}>{i} — {token(id)}</option>)}
      </select></label>
      <label for="IV-43-tiny-class">Active compact readout class to inspect<select id="IV-43-tiny-class" value={c} onChange={event => setClassChoice(Number(event.currentTarget.value))}>
        {classIDs.map((id, i) => <option key={id} value={i}>{i} — {token(id)}</option>)}
      </select></label>
    </div>
    <p role="status" aria-live="polite" aria-atomic="true">Inspecting observed position {t}, key {j} and compact class {c}. These selectors only inspect the same saved record; the five questions use its starting inputs.</p>
    {selectedStep && <p data-tiny-selected-step={selectedStep.id}>Trace operation <strong>{selectedStep.id}</strong> is selected above. Its matching row is marked current below when that operation belongs to this inspection. Trace and inspection selectors are independent.</p>}
    <h4>Two features, with every residual preserved</h4>
    {table(`Token features at position ${t}`, ['Saved stage', 'Feature 0', 'Feature 1', 'Meaning'], [
      ['X', 'Embedding gathered from the observed ID'], ['LN1', 'Feature normalization before attention'], ['AttentionOutput', 'Actual causal P times unrotated V, then identity WO'],
      ['R1', 'X plus attention output'], ['LN2', 'Feature normalization of R1'], ['F', 'Actual FFN output'], ['Y', 'R1 plus F; the readout input'],
    ].map(([id, meaning]) => <tr key={id} data-tiny-stage={id}><th scope="row">{id}</th><td>{String(numbers(id)[t * 2])}</td><td>{String(numbers(id)[t * 2 + 1])}</td><td>{meaning}</td></tr>))}
    <details><summary>Inspect both layer norms and both residual additions for this position</summary>
      <p>Each layer norm uses only this token's two features: population variance, gamma=(1,1), beta=(0,0), epsilon=1 inside the square root. It does not mix positions or batch items. Residual additions require the same named [B,T,D] shape.</p>
      {operations('Saved normalization and residual arithmetic', result.steps.filter(entry => normSteps.includes(entry) || entry.id.startsWith(`residual1_${t}_`) || entry.id.startsWith(`residual2_${t}_`)))}
    </details>
    <h4>Position rotates matching Q/K feature pairs</h4>
    {table('Query and selected key pair rotations', ['Pair', 'Absolute position', 'Original feature 0', 'Original feature 1', 'Angle in radians', 'cos(angle)', 'sin(angle)', 'Rotated feature 0', 'Rotated feature 1'], [
      { name: 'Q', at: t, source: 'ProjectionQHeads', rotated: 'RotatedQHeads' }, { name: 'K', at: j, source: 'ProjectionKHeads', rotated: 'RotatedKHeads' },
    ].map(item => <tr key={item.name}><th scope="row">{item.name}</th><td>{item.at}</td><td>{String(numbers(item.source)[item.at * 2])}</td><td>{String(numbers(item.source)[item.at * 2 + 1])}</td>
      <td>{String(step(`rope_${item.name}_${item.at}`).outputs.angle)}</td><td>{String(step(`rope_${item.name}_${item.at}`).outputs.cos)}</td><td>{String(step(`rope_${item.name}_${item.at}`).outputs.sin)}</td>
      <td>{String(numbers(item.rotated)[item.at * 2])}</td><td>{String(numbers(item.rotated)[item.at * 2 + 1])}</td></tr>))}
    <p>The single pair's frequency is1, so angle=t radians. Original projections remain separately inspectable. Attention receives the rotated Q/K arrays and unrotated ProjectionVHeads; V is not a rotated pair.</p>
    <details><summary>Inspect all four rotation products and both saved sums</summary>{operations('Saved RoPE arithmetic', [step(`rope_Q_${t}`), step(`rope_K_${j}`)])}</details>
    <h4>Causal attention admits only keys at or before the query</h4>
    {table(`Causal attention for query ${t}`, ['Key j / observed ID', 'Raw rotated dot', 'Scaled score', 'Allowed j<=i', 'Stored probability', 'Unrotated V feature 0', 'Unrotated V feature 1'], ids.map((id, key) => <tr key={key} data-tiny-key={key} aria-current={key === j ? 'true' : undefined}>
      <th scope="row">{key} / {token(id)}</th><td>{String(numbers('Attentionraw')[t * T + key])}</td><td>{String(numbers('Attentionscores')[t * T + key])}</td>
      <td>{String(record('Attentionallowed').values[t * T + key])}</td><td>{String(numbers('Attentionprobabilities')[t * T + key])}</td>
      <td>{String(numbers('ProjectionVHeads')[key * 2])}</td><td>{String(numbers('ProjectionVHeads')[key * 2 + 1])}</td>
    </tr>))}
    <p>A forbidden future key may have a real raw score, but the mask removes it before the row maximum, exponentiation and weighted mixture. Its stored probability is exactly zero. Changing a later numeric input cannot affect earlier Y/logits/probabilities with IDs and positions held fixed. Editing characters can change BPE segmentation, so a character prefix is a different question.</p>
    <details><summary>Inspect the selected score, stable key normalization and both value mixtures</summary>{operations('Saved attention arithmetic', [
      step(`heads_score_0_0_${t}_${j}`), step(`heads_row_0_0_${t}`), step(`heads_head_mix_0_0_${t}_0`), step(`heads_head_mix_0_0_${t}_1`),
      step(`heads_output_0_${t}_0`), step(`heads_output_0_${t}_1`),
    ])}</details>
    <h4>The FFN computes three real hidden coordinates</h4>
    {table(`FFN hidden coordinates at position ${t}`, ['Hidden coordinate m', 'Affine preactivation Z', 'ReLU activation'], [0, 1, 2].map(m => <tr key={m}>
      <th scope="row">{m}</th><td>{String(numbers('Z')[t * 3 + m])}</td><td>{String(numbers('Hidden')[t * 3 + m])}</td>
    </tr>))}
    <p>W1 has rows (1,0,0)/(0,1,0), W2 has rows (1,0)/(0,1)/(0,0), and both biases are zero. Coordinate2 therefore computes zero from actual fixed weights; it is not padding. ReLU keeps positive preactivations and replaces nonpositive ones with zero. No derivative through its zero cusp is claimed.</p>
    <details><summary>Inspect the FFN's affine products, ReLU and running output sums</summary>{operations('Saved FFN arithmetic', ffnSteps)}</details>
    <h4>Final features become active class scores and a target loss</h4>
    <p>Selected readout {affine.id}: feature products {String(affine.outputs.product0)} and {String(affine.outputs.product1)} sum to {String(affine.outputs.sum)}, then bias {String(affine.inputs.bias)} gives logit {String(affine.outputs.logit)}.</p>
    {table(`Class probabilities at position ${t}`, ['Compact class / public ID', 'Logit', 'Shifted', 'exp(shifted)', 'Probability', 'Observed target?', 'd meanNLL / d logit'], classIDs.map((id, col) => <tr key={id} data-tiny-class={col} aria-current={col === c ? 'true' : undefined}>
      <th scope="row">{col} / {token(id)}</th><td>{String(numbers('Logits')[t * V + col])}</td><td>{String(numbers('Shifted')[t * V + col])}</td><td>{String(numbers('Terms')[t * V + col])}</td>
      <td>{String(numbers('P')[t * V + col])}</td><td>{numbers('TargetRows')[t] === col ? 'Yes' : 'No'}</td><td>{String(numbers('dLogits')[t * V + col])}</td>
    </tr>))}
    <p>Maximum={String(numbers('Max')[t])}; denominator S={String(numbers('Denominator')[t])}; ln(S)={String(numbers('LogS')[t])}; saved LSE={String(numbers('LSE')[t])}. Computed logits select {token(chosen.outputs.nextID)} with stored probability {String(chosen.outputs.nextProbability)}; exact logit ties select the smallest compact class. Rounded probabilities can appear tied even when logits differ.</p>
    <p data-tiny-loss={t}>The observed target is {token(loss.inputs.targetID)}, compact row {String(loss.inputs.targetRow)}. Saved gap {String(loss.outputs.gap)} plus logS {String(loss.inputs.logS)} gives NLL {String(loss.outputs.nll)} nats. Total lossSum={String(result.outputs.lossSum)} over {String(result.outputs.validCount)} scored targets gives meanNLL={String(result.outputs.meanNLL)} and perplexity={String(result.outputs.perplexity)}.</p>
    <p>The chosen class's saved logit derivative is (P−oneHot)/T: indicator {String(derivative.outputs.indicator)}, probability-minus-indicator {String(derivative.outputs.difference)}, derivative {String(derivative.outputs.gradient)}. A derivative measures sensitivity; it is not a learning step or an independent numerical check.</p>
    <details><summary>Inspect this class's readout, stable normalization, target and mean reduction</summary>{operations('Saved class and loss arithmetic', [
      affine, step(`class_${t}_max`), step(`class_${t}_exp_${c}`), step(`class_${t}_normalize`), step(`class_${t}_probability_${c}`), chosen,
      step(`target_lookup_${t}`), loss, ...result.steps.filter(entry => entry.id.startsWith('reduce_')), step('reduction'), derivative,
    ])}</details>
    <h4>Readout gradients match all raw U and bias entries</h4>
    {table('Full raw readout derivatives', ['Full model row / ID', 'Dependency', 'dU[0,c]', 'dU[1,c]', 'db[c]'], allIDs.map((id, col) => <tr key={id} data-tiny-gradient-class={col}>
      <th scope="row">{col} / {token(id)}</th><td>{col < V ? 'Active class contraction' : 'Inactive raw column: structural zero'}</td>
      <td>{String(numbers('dU')[col])}</td><td>{String(numbers('dU')[5 + col])}</td><td>{String(numbers('db')[col])}</td>
    </tr>))}
    <p>These are conditional readout derivatives dU[2,5] and db[5], with final features Y held fixed. Inactive raw columns have zero dependency; they do not become extra classes with fake probabilities. Gradients through E, layer norms, RoPE, attention and the FFN are outside this calculation. All parameters remain hand-set and untrained.</p>
    <details><summary>Inspect the selected active class's real gradient products and position sums</summary>{operations('Saved readout contractions', [step(`readout_gradient_0_${c}`), step(`readout_gradient_1_${c}`), step(`bias_gradient_${c}`)])}</details>
    <details><summary>Inspect tokenizer rules, expansions and actual saved token operations</summary>
      <p>Rules: <code>{JSON.stringify(result.texts.tokenizer_ruleLabels)}</code>. Target pieces: <code>{JSON.stringify(result.texts.tokenizer_targetLabels)}</code>. Expansions: <code>{JSON.stringify(result.texts.tokenizer_targetExpansions)}</code>. {result.texts.tokenizer_trainingStop}</p>
      <p>The outer model permits six bytes and at most two merges. Original tokenizer helper evidence retains its inner24-byte/mergeBound4 limits; those larger helper limits do not widen this chapter's input boundary.</p>
      {operations('Saved tokenizer arithmetic', result.steps.filter(entry => entry.id.startsWith('tokenizer_')))}
    </details>
    <p>All tables index the same detached numerical result. The full inspector below retains every tensor, named axis, dtype, precision and provenance; each trace step retains actual operands and intermediate arithmetic. Floating square roots, trigonometry, exponentials and logarithms are approximations. Perplexities across different tokenizations are not directly comparable.</p>
  </section>;
}
