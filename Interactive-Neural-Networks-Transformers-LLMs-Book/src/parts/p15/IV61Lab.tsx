import type { ComponentChildren } from 'preact';
import type { StepRecord, TensorRecord } from '../../platform/numerics';
import type { Exercise, NumericControl } from '../../ui/LessonLab';
import TextLessonLab from '../p09/TextLessonLab';
import type { DefinedTextResult } from '../p09/model/text';
import { DEFAULT_IV61, deriveIV61 } from './model/iv61';

const headChoices = [{ value: 1, label: '1' }, { value: 2, label: '2' }, { value: 3, label: '3' }, { value: 4, label: '4' }];
const keyChoices = [{ value: 0, label: '0 — key excluded' }, { value: 1, label: '1 — key valid' }];
export const iv61Controls: NumericControl[] = [
  { key: 'Hq', label: 'Query heads (Hq)', min: 1, max: 4, step: 1, choices: headChoices },
  { key: 'Hkv', label: 'Shared key/value groups (Hkv)', min: 1, max: 4, step: 1, choices: headChoices },
  { key: 'elementBytes', label: 'Analytical bytes per K/V scalar (elementBytes; no cast)', min: 2, max: 8, step: 1, choices: [
    { value: 2, label: '2 bytes — analytical assumption' }, { value: 4, label: '4 bytes — analytical assumption' }, { value: 8, label: '8 bytes — analytical assumption' },
  ] },
  { key: 'q0', label: 'Query head 0 post-projection gain (q0; includes -0)', min: -1, max: 1, group: 'Query gains: all four remain editable and validated; heads h >= Hq are inactive' },
  { key: 'q1', label: 'Query head 1 post-projection gain (q1; includes -0)', min: -1, max: 1, group: 'Query gains: all four remain editable and validated; heads h >= Hq are inactive' },
  { key: 'q2', label: 'Query head 2 post-projection gain (q2; includes -0)', min: -1, max: 1, group: 'Query gains: all four remain editable and validated; heads h >= Hq are inactive' },
  { key: 'q3', label: 'Query head 3 post-projection gain (q3; includes -0)', min: -1, max: 1, group: 'Query gains: all four remain editable and validated; heads h >= Hq are inactive' },
  { key: 'k0', label: 'Key group 0 post-projection gain (k0; includes -0)', min: -1, max: 1, group: 'Key gains: all four remain editable and validated; groups g >= Hkv are inactive' },
  { key: 'k1', label: 'Key group 1 post-projection gain (k1; includes -0)', min: -1, max: 1, group: 'Key gains: all four remain editable and validated; groups g >= Hkv are inactive' },
  { key: 'k2', label: 'Key group 2 post-projection gain (k2; includes -0)', min: -1, max: 1, group: 'Key gains: all four remain editable and validated; groups g >= Hkv are inactive' },
  { key: 'k3', label: 'Key group 3 post-projection gain (k3; includes -0)', min: -1, max: 1, group: 'Key gains: all four remain editable and validated; groups g >= Hkv are inactive' },
  { key: 'v0', label: 'Value group 0 post-projection gain (v0; includes -0)', min: -1, max: 1, group: 'Value gains: all four remain editable and validated; groups g >= Hkv are inactive' },
  { key: 'v1', label: 'Value group 1 post-projection gain (v1; includes -0)', min: -1, max: 1, group: 'Value gains: all four remain editable and validated; groups g >= Hkv are inactive' },
  { key: 'v2', label: 'Value group 2 post-projection gain (v2; includes -0)', min: -1, max: 1, group: 'Value gains: all four remain editable and validated; groups g >= Hkv are inactive' },
  { key: 'v3', label: 'Value group 3 post-projection gain (v3; includes -0)', min: -1, max: 1, group: 'Value gains: all four remain editable and validated; groups g >= Hkv are inactive' },
  { key: 'key0', label: 'Key position 0 validity (key0; excluding it empties causal row 0)', min: 0, max: 1, step: 1, choices: keyChoices, group: 'Key validity: intersect with j <= i; retain all queries' },
  { key: 'key1', label: 'Key position 1 validity (key1)', min: 0, max: 1, step: 1, choices: keyChoices, group: 'Key validity: intersect with j <= i; retain all queries' },
];
const show = (value: number | boolean) => Object.is(value, -0) ? '-0' : String(value);
const tensorAt = (result: DefinedTextResult, suffix: string) => result.tensors.find(record => record.id === `grouped_${suffix}`)!;
const words = (result: DefinedTextResult, suffix: string) => tensorAt(result, suffix).values as number[];
const textList = (result: DefinedTextResult, key: string) => result.texts[key] as string[];
const rowText = (values: (number | boolean)[], row: number, width: number) => `[${values.slice(row * width, (row + 1) * width).map(show).join(', ')}]`;

export function exercisesIV61(result: DefinedTextResult): Exercise[] {
  const raw = words(result, 'Raw'), Hq = raw[0], Hkv = raw[1];
  const branch = Hq === 1 ? 0 : Hkv === 1 ? 1 : Hkv === Hq ? 3 : 2;
  const rawDescription = textList(result, 'rawFields').map((key, i) => `${key}=${show(raw[i])}`).join(', ');
  const mapping = `[${words(result, 'HeadToGroup').map(show).join(', ')}]`;
  const counts = words(result, 'CacheCounts'), joined = tensorAt(result, 'Joined');
  const evidence = `Saved head-to-group map=${mapping}; K=${show(counts[0])} scalars, V=${show(counts[1])} scalars, total=${show(counts[2])} scalars, logical payload=${show(counts[3])} bytes under the saved byte assumption. Joined shape=[${joined.shape.join(',')}], row0=${rowText(joined.values, 0, joined.shape[2])}, row1=${rowText(joined.values, 1, joined.shape[2])}.`;
  return [
    { id: 'iv61-current-whole-sharing',
      prompt: `Current WHOLE saved root: ${rawDescription}. ${evidence} Which description identifies the saved query paths and K/V sharing? Use this complete root independently of the selected trace step.`,
      options: ['Single-head endpoint: one query path and one KV group; MHA and MQA endpoint descriptions coincide', 'MQA with multiple query heads: all query paths share one KV group', 'Intermediate GQA: multiple KV groups are each shared by a contiguous set of query heads', 'MHA with multiple query heads: each query head has its own KV group'], answer: branch,
      explanation: `Read saved Raw Hq=${show(Hq)}, Hkv=${show(Hkv)} and HeadToGroup=${mapping}. Option 1 applies only to 1/1; labelling that case exclusively MQA or exclusively MHA would be ambiguous. Option 2 requires Hq>1 and Hkv=1: sharing K/V does not merge queries. Option 3 requires 1<Hkv<Hq, the intermediate grouping (4/2 in this bounded domain). Option 4 requires Hq=Hkv>1, so the mapping gives a different KV group to every query head. ${evidence} Gains may make values equal or zero without changing these architectural identities. Byte width changes analytical payload only. Neither controls nor the playback cursor supply the answer.` },
    { id: 'iv61-legal-joined-shape',
      prompt: 'Fixed shape worksheet: B=1, Tq=Tk=2, Dk=Dv=2; every gain is 1 and both key bits are 1. Which head setting and joined shape are both legal?',
      options: ['Hq=4, Hkv=3; Joined [1,2,8]', 'Hq=3, Hkv=3; Joined [1,2,6]', 'Hq=3, Hkv=1; Joined [1,2,2]'], answer: 1,
      explanation: 'Option 2 is correct: 3/3 maps heads [0,1,2] to groups [0,1,2]; three two-feature messages join to six features. Option 1 has a plausible joined width but fails divisibility: 4/3 is not an integer group width. Option 3 has valid head counts, but MQA retains all three query outputs, so its joined width is also six, not two. Odd counts 3/1 and 3/3 are legal. Joining copies h*Dv+d after moving axes; it neither averages heads nor replaces Hq by Hkv. This is the stated fixed worksheet, independent of current gain edits.' },
    { id: 'iv61-cache-units',
      prompt: 'Fixed GQA worksheet: B=1, Tk=2, Hq=4, Hkv=2, Dk=Dv=2, all gains 1, both keys valid. How many one-layer logical cache bytes at 2 bytes per scalar, then at 4 bytes per scalar?',
      options: ['16 then 32 bytes', '32 then 64 bytes', '64 then 128 bytes'], answer: 1,
      explanation: 'K contains 1*2*2*2=8 scalars and V contains another 8. Add them ONCE: 16 scalars; 16*2=32 bytes, then 16*4=64 bytes (option 2). Option 1 omits one of K or V. Option 3 multiplies by an extra two after both were already included. Q, weights, scores, outputs and audit copies are excluded. These are analytical payloads under explicit representation assumptions, not measured allocation or traffic. Changing elementBytes performs no FP16/FP32 cast: actual values and arithmetic remain binary64. The fixed dimensions and byte assumptions define this question even after gain edits.' },
    { id: 'iv61-query-gain-edit',
      prompt: 'Fixed default GQA4/2 worksheet: all twelve gains start at 1, both keys are valid. Change ONLY q1 to 0 (the post-projection gain for query head 1, at BOTH rows). What happens at query row 1?',
      options: ['Only head 1 gets tied scores and P=[1/2,1/2], O=[1/2,1/2]; its group remains 0 and K/V storage is unchanged', 'Both heads 0 and 1 get tied scores because they share group 0', 'Head 1 moves to group 1 because its query is zero'], answer: 0,
      explanation: 'Option 1 is correct. Scaling Q1 to zero makes its two allowed dot scores tie, so the saved stable terms would be [1,1], denominator 2 and probabilities [1/2,1/2]. Group0 values [1,0] and [0,1] mix to [1/2,1/2]. q1 changes both Q1 rows; row0 still has only key0 allowed. Option 2 confuses a query gain with k0: setting k0=0 would tie row1 scores for BOTH mapped heads0/1. Head0 Q and all K/V remain fixed under q1 alone. Option 3 is false because the map depends on head counts and head index, not score values. Logical payload also stays fixed. This prediction uses the stated default worksheet, not arbitrary current gains.' },
    { id: 'iv61-contiguous-counterexample',
      prompt: 'Fixed default GQA4/2 worksheet: unit gains, both keys valid, fixed head/group labels. Can h mod Hkv replace the contiguous map without changing outputs?',
      options: ['No: head 1 switches from group 0 to group 1, changing even its causal row0 output from [1,0] to [2,0]', 'Yes: both maps assign two query heads to each group', 'Yes: fewer KV groups always losslessly compress arbitrary MHA'], answer: 0,
      explanation: 'Option 1 gives a concrete counterexample: floor(1/(4/2))=0, while 1 mod 2=1. Causal row0 has P=[1,0], so the selected V0 is [1,0] for group0 versus [2,0] for group1. Balanced group counts (option 2) do not preserve fixed head identities; correct [0,0,1,1] differs from modulo [0,1,0,1]. The endpoint maps agree at Hkv=1 and Hkv=Hq, so endpoint-only comparisons miss this error. Option 3 is false: arbitrary MHA has independently parameterized K/V; tying different projections can change outputs and says nothing about model quality or speed. Current gain edits do not alter the fixed premises of this counterexample.' },
  ];
}

function SavedTable({ label, headers, children }: { label: string; headers: string[]; children: ComponentChildren }) {
  return <div class="table-scroll" tabIndex={0} role="region" aria-label={label}><table><caption>{label}</caption><thead><tr>{headers.map(header => <th scope="col" key={header}>{header}</th>)}</tr></thead><tbody>{children}</tbody></table></div>;
}
function SavedTensor({ record, fields }: { record: TensorRecord; fields?: string[] }) {
  const width = record.shape[record.shape.length - 1];
  return <article data-grouped-tensor={record.id}>
    <h4>{record.id}</h4><p>{record.axes.map((axis, i) => `${axis}=${record.shape[i]}`).join(' × ')} · shape [{record.shape.join(',')}] · {record.dtype} · declared display precision {record.precision} · {record.values.length} stored cells</p><p>{record.provenance}</p>
    <SavedTable label={`${record.id}: complete saved storage`} headers={['Outer row (zero-based)', ...Array.from({ length: width }, (_, column) => fields?.[column] ?? `${record.axes[record.axes.length - 1]} ${column}`)]}>
      {Array.from({ length: record.values.length / width }, (_, row) => <tr key={row}><th scope="row">{row}</th>{Array.from({ length: width }, (_, column) => {
        const index = row * width + column;
        return <td key={column} data-grouped-cell={`${record.id}:${index}`} data-storage-index={index}>{show(record.values[index])}</td>;
      })}</tr>)}
    </SavedTable>
  </article>;
}
function SavedOperations({ steps, selectedStep }: { steps: StepRecord[]; selectedStep?: StepRecord }) {
  return <>{steps.map(step => <article key={step.id} data-grouped-step={step.id} aria-current={selectedStep?.id === step.id ? 'step' : undefined}>
    <h4>{step.id}: {step.label}</h4><p class="equation" aria-label={`Equation: ${step.equation}`}>{step.equation}</p><p>{step.explanation}</p>
    <div class="operation-flow">{(['inputs', 'outputs'] as const).map(side => <div key={side}><h5>Saved {side}</h5><dl>{Object.entries(step[side]).map(([key, value]) => <div key={key}><dt>{key}</dt><dd data-grouped-operand={`${step.id}:${side}:${key}`}>{show(value)}</dd></div>)}</dl></div>)}</div>
  </article>)}</>;
}
function GroupedView({ result, selectedStep }: { result: DefinedTextResult; selectedStep?: StepRecord }) {
  const v = (suffix: string) => words(result, suffix);
  const raw = v('Raw'), heads = Array.from({ length: tensorAt(result, 'HeadToGroup').shape[0] }, (_, h) => h);
  const groups = Array.from({ length: tensorAt(result, 'KCache').shape[1] }, (_, g) => g);
  const positions = [0, 1], features = [0, 1], joined = tensorAt(result, 'Joined');
  const operation = (id: string) => result.steps.find(step => step.id === id)!;
  const tensorFields = (suffix: string) => suffix === 'Raw' ? textList(result, 'rawFields') : suffix.endsWith('Projection') ? textList(result, 'projectionFields') : suffix === 'ScoreEvidence' ? textList(result, 'scoreFields') : suffix === 'AllowedCoordinates' ? textList(result, 'allowedCoordinateFields') : suffix === 'CacheCounts' ? textList(result, 'cacheFields') : suffix === 'NativeArguments' ? textList(result, 'nativeFields') : undefined;
  return <section class="grouped-view" aria-label="IV-61 actual saved grouped-attention evidence" data-grouped-root>
    {selectedStep && <p class="sr-only" role="status" aria-live="polite" aria-atomic="true" data-grouped-live-step={selectedStep.id}>Selected saved step {selectedStep.id}. {selectedStep.label}. Equation: {selectedStep.equation}. {selectedStep.explanation} Saved inputs: {Object.entries(selectedStep.inputs).map(([key, value]) => `${key}=${show(value)}`).join('; ')}. Saved outputs: {Object.entries(selectedStep.outputs).map(([key, value]) => `${key}=${show(value)}`).join('; ')}.</p>}
    <h3>Keep every query path; share the original keys and values</h3>
    <p data-grouped-configuration>Saved Hq={show(raw[0])} query heads, Hkv={show(raw[1])} KV groups. Map [{v('HeadToGroup').map(show).join(', ')}]. Joined shape [{joined.shape.join(',')}]. Saved one-layer logical payload: <strong data-grouped-logical-bytes>{show(v('CacheCounts')[3])} bytes</strong> at the saved analytical {show(raw[2])} bytes per scalar.</p>
    <p>A query head is one matching-and-mixture path. A KV group supplies one key sequence and one value sequence that its mapped heads share. B=1 is one sequence; Tq=Tk=2 are query/key positions; Din=Dk=Dv=2 are source, matching and value features. Hq and Hkv are different axes. At 1/1 the MHA and MQA endpoint descriptions coincide: one query head, one KV group.</p>
    <p>{result.texts.limitsPolicy}</p>
    <details data-grouped-graph><summary>Eight computation stages and eleven saved graph tensors</summary>
      <ol>{textList(result, 'graphStages').map((stage, index) => <li key={stage} data-grouped-stage={index}>{stage}</li>)}</ol>
      <p>The stage list describes operations; the tensor list below separately includes both K and V and the mask. They are not paired one-to-one.</p>
      <ul>{textList(result, 'graphTensorIds').map(id => { const record = result.tensors.find(t => t.id === id)!; return <li key={id} data-grouped-graph-tensor={id}><code>{id}</code> · {record.axes.map((axis, i) => `${axis}=${record.shape[i]}`).join(' × ')} · [{record.shape.join(',')}] · {record.values.map(show).join(', ')}</li>; })}</ul>
    </details>
    <h3>The full saved input and all fixed matrices</h3>
    <SavedTable label="Raw17 in declared order, including every inactive gain" headers={['Offset', 'Field', 'Captured value']}>
      {textList(result, 'rawFields').map((key, index) => <tr key={key} data-grouped-raw={key}><th scope="row">{index}</th><td>{key}</td><td>{show(raw[index])}</td></tr>)}
    </SavedTable>
    <p>Every gain remains editable in its control group, including inactive h≥Hq and g≥Hkv. Each scales the result AFTER projecting the same basis X through its fixed matrix. Inactive gains are still validated and captured. These are hand-set matrices, not learned weights; changing Hkv selects different projected group paths.</p>
    <p data-grouped-basis>Saved X rows: {rowText(v('X'), 0, 2)}; {rowText(v('X'), 1, 2)}. Row-feature storage uses X[i,f] times W[n,f,d]. Both products and their direct sum execute; the gain multiplies that saved sum afterwards.</p>
    <SavedTable label="All four matrices in each fixed Q, K and V bank" headers={['Saved bank', 'Head or group n', 'Source feature f', 'Matrix row over output feature d']}>
      {(['WQBank', 'WKBank', 'WVBank'] as const).flatMap(name => Array.from({ length: tensorAt(result, name).shape[0] }, (_, n) => positions.map(f => <tr key={`${name}:${n}:${f}`} data-grouped-bank={`${name}:${n}:${f}`}><th scope="row">{name}</th><td>{n}</td><td>{f}</td><td>{rowText(v(name), n * 2 + f, 2)}</td></tr>)))}
    </SavedTable>
    <h3>Actual group mapping and separate head paths</h3>
    <p>{result.texts.mappingPolicy}</p>
    <SavedTable label="Every query head: shared group, own Q and own output at both positions" headers={['Head h', 'Saved group g', 'Saved group width', 'Q row0', 'Q row1', 'Head output row0', 'Head output row1']}>
      {heads.map(h => <tr key={h} data-grouped-head={h}><th scope="row">{h}</th><td>{show(v('HeadToGroup')[h])}</td><td>{show(operation(`grouped_map_${h}`).inputs.groupWidth)}</td><td>{rowText(v('Q'), h * 2, 2)}</td><td>{rowText(v('Q'), h * 2 + 1, 2)}</td><td>{rowText(v('HeadOutputs'), h * 2, 2)}</td><td>{rowText(v('HeadOutputs'), h * 2 + 1, 2)}</td></tr>)}
    </SavedTable>
    <SavedTable label="Original shared K/V cache storage: one row per group and key, without Hq expansion" headers={['Group g', 'Key j', 'Flat row start', 'Saved K[g,j,:]', 'Saved V[g,j,:]']}>
      {groups.flatMap(g => positions.map(j => <tr key={`${g}:${j}`} data-grouped-cache={`${g}:${j}`}><th scope="row">{g}</th><td>{j}</td><td>{(g * 2 + j) * 2}</td><td>{rowText(v('KCache'), g * 2 + j, 2)}</td><td>{rowText(v('VCache'), g * 2 + j, 2)}</td></tr>))}
    </SavedTable>
    <h3>Every real projection: two products, direct sum, then gain</h3>
    <p>{result.texts.projectionPolicy}</p>
    <SavedTable label="All active Q/K/V coordinates and saved projection operands/results" headers={['Kind', 'Head/group n', 'Position', 'Feature d', 'X row', 'W column', 'Gain', 'Product 0', 'Product 1', 'Unscaled direct sum', 'Post-gain value']}>
      {(['Q', 'K', 'V'] as const).flatMap(kind => Array.from({ length: tensorAt(result, `${kind}Projection`).shape[0] }, (_, n) => positions.flatMap(i => features.map(d => {
        const step = operation(`grouped_${kind.toLowerCase()}_${n}_${i}_${d}`);
        return <tr key={`${kind}:${n}:${i}:${d}`} data-grouped-projection={`${kind}:${n}:${i}:${d}`}><th scope="row">{kind}</th><td>{n}</td><td>{i}</td><td>{d}</td><td>[{show(step.inputs.x0)}, {show(step.inputs.x1)}]</td><td>[{show(step.inputs.w0)}, {show(step.inputs.w1)}]</td><td>{show(step.inputs.gain)}</td><td>{show(step.outputs.product0)}</td><td>{show(step.outputs.product1)}</td><td>{show(step.outputs.unscaled)}</td><td>{show(step.outputs.value)}</td></tr>;
      }))))}
    </SavedTable>
    <h3>Every score cell, mask and stable probability</h3>
    <p>{result.texts.attentionPolicy} Allowed is an int32 decision (1 or 0). A forbidden cell still has its raw score, but no shifted argument or exponential leaf. Its saved term and probability are literal +0. Padding affects keys only; no head or query row is discarded.</p>
    <SavedTable label="Complete h,i,j score grid, including forbidden cells and every stable term" headers={['Head h', 'Group g', 'Query i', 'Key j', 'Score offset', 'Q row', 'K row', 'Product 0', 'Product 1', 'Dot', 'Divisor', 'Score', 'Allowed', 'Row maximum', 'Saved shift', 'Exp term', 'Denominator', 'Probability']}>
      {heads.flatMap(h => positions.flatMap(i => positions.map(j => {
        const index = (h * 2 + i) * 2 + j, score = operation(`grouped_score_${h}_${i}_${j}`), row = operation(`grouped_row_${h}_${i}`);
        return <tr key={`${h}:${i}:${j}`} data-grouped-score={`${h}:${i}:${j}`}><th scope="row">{h}</th><td>{show(score.inputs.g)}</td><td>{i}</td><td>{j}</td><td>{index}</td><td>[{show(score.inputs.q0)}, {show(score.inputs.q1)}]</td><td>[{show(score.inputs.k0)}, {show(score.inputs.k1)}]</td><td>{show(score.outputs.product0)}</td><td>{show(score.outputs.product1)}</td><td>{show(score.outputs.dot)}</td><td>{show(score.inputs.divisor)}</td><td>{show(v('Scores')[index])}</td><td>{show(v('Allowed')[index])}</td><td>{show(v('RowMaxima')[h * 2 + i])}</td><td>{Object.hasOwn(row.outputs, `shifted${j}`) ? show(row.outputs[`shifted${j}`]) : 'Absent: forbidden key; no exponential'}</td><td>{show(v('Terms')[index])}</td><td>{show(v('Denominators')[h * 2 + i])}</td><td>{show(v('Probabilities')[index])}</td></tr>;
      })))}
    </SavedTable>
    <h3>All weighted products and running sums</h3>
    <p>Each head mixes its group's original V rows using its own probability row. Every feature fold starts at +0 and visits BOTH keys, even when P is masked +0. A negative V may produce a saved -0 product. This view copies saved products/partials and does not calculate a new mixture.</p>
    <SavedTable label="Every h,i,j,d weighted operation with its original shared value" headers={['Head h', 'Group g', 'Query i', 'Key j', 'Feature d', 'Storage offset', 'Probability', 'Shared V', 'Previous sum', 'Product', 'Updated partial']}>
      {heads.flatMap(h => positions.flatMap(i => positions.flatMap(j => features.map(d => {
        const index = ((h * 2 + i) * 2 + j) * 2 + d, step = operation(`grouped_weighted_${h}_${i}_${j}_${d}`);
        return <tr key={`${h}:${i}:${j}:${d}`} data-grouped-weighted={`${h}:${i}:${j}:${d}`}><th scope="row">{h}</th><td>{show(step.inputs.g)}</td><td>{i}</td><td>{j}</td><td>{d}</td><td>{index}</td><td>{show(step.inputs.probability)}</td><td>{show(step.inputs.value)}</td><td>{show(step.inputs.previous)}</td><td>{show(v('WeightedProducts')[index])}</td><td>{show(v('WeightedPartials')[index])}</td></tr>;
      }))))}
    </SavedTable>
    <h3>Join all heads by copying, without averaging</h3>
    <p>First move [B,Hq,Tq,Dv] to [B,Tq,Hq,Dv], then join the adjacent head/feature axes. The saved source and destination offsets below witness each copy. A plain reshape would mix positions and heads. An output projection back to Din=2 would be a further operation; this toy stops at Joined.</p>
    <SavedTable label="Complete i,h,d head-to-join copy map" headers={['Query i', 'Head h', 'Feature d', 'HeadOutputs source offset', 'Joined destination offset', 'Saved source word', 'Saved destination word']}>
      {positions.flatMap(i => heads.flatMap(h => features.map(d => {
        const step = operation(`grouped_join_${i}_${h}_${d}`);
        return <tr key={`${i}:${h}:${d}`} data-grouped-join={`${i}:${h}:${d}`}><th scope="row">{i}</th><td>{h}</td><td>{d}</td><td>{show(step.inputs.sourceOffset)}</td><td>{show(step.inputs.destinationOffset)}</td><td>{show(step.inputs.value)}</td><td>{show(joined.values[step.inputs.destinationOffset])}</td></tr>;
      })))}
    </SavedTable>
    <SavedTable label="Both complete joined output rows, in query-head then value-feature order" headers={['Query i', 'Saved joined row']}>
      {positions.map(i => <tr key={i} data-grouped-output={i}><th scope="row">{i}</th><td>{rowText(joined.values, i, joined.shape[2])}</td></tr>)}
    </SavedTable>
    <h3>Count logical cache payload with explicit units</h3>
    <p>K elements=B*Tk*Hkv*Dk; V elements=B*Tk*Hkv*Dv. Add K and V once, then multiply by the assumed bytes per scalar. The following values are saved CacheCounts; this view does not recalculate them from controls.</p>
    <SavedTable label="All six saved counts with their distinct units" headers={['Saved field', 'Value', 'Unit and meaning']}>
      {textList(result, 'cacheFields').map((key, index) => <tr key={key} data-grouped-count={key}><th scope="row">{key}</th><td>{show(v('CacheCounts')[index])}</td><td>{['K scalars retained', 'V scalars retained', 'K+V scalars retained', 'Analytical bytes for one layer', 'Q activation scalars; excluded from KV payload', 'Dense query/key score cells; excluded from KV payload'][index]}</td></tr>)}
    </SavedTable>
    <p>{result.texts.cachePolicy} All actual scalar calculations remain binary64 at every byte choice. No FP16/FP32 conversion, allocator measurement, latency measurement or quality comparison occurs here. The UI itself retains extra audit copies, so this payload is not its resident memory.</p>
    <details data-grouped-storage><summary>All {result.tensors.length} saved tensors and every cell, including inactive weight banks</summary>
      <p>Each table groups the last named axis into columns and flattens preceding axes into outer rows. Cells carry their original zero-based flat offset. Shape, axes, dtype, precision and provenance come from the saved record. Round-trip decimal strings preserve -0 explicitly; declared display precision does not round these tables.</p>
      {result.tensors.map(record => <SavedTensor key={record.id} record={record} fields={tensorFields(record.id.slice('grouped_'.length))} />)}
    </details>
    <h3>Complete ordered native-leaf ledger</h3>
    <SavedTable label="Every actual native occurrence: saved identity, kind, input and output" headers={['Occurrence', 'Exact saved ID', 'Kind', 'Kind code', 'Saved argument', 'Saved output']}>
      {textList(result, 'nativeIds').map((id, index) => <tr key={id} data-grouped-native={id}><th scope="row">{index}</th><td>{id}</td><td>{textList(result, 'nativeKinds')[index]}</td><td>{show(v('NativeKinds')[index])}</td><td>{show(v('NativeArguments')[2 * index])}</td><td>{show(v('NativeArguments')[2 * index + 1])}</td></tr>)}
    </SavedTable>
    <p>{result.texts.nativePolicy}</p>
    <details data-grouped-operations><summary>Complete saved operation text fallback: all {result.steps.length} frames in trace order</summary><SavedOperations steps={result.steps} selectedStep={selectedStep} /></details>
    <details data-grouped-policies><summary>All fourteen primary summaries and every saved policy</summary>
      <SavedTable label="Saved dimensions, cache units and source graph counts" headers={['Primary output key', 'Saved value']}>
        {Object.entries(result.outputs).slice(0, 14).map(([key, value]) => <tr key={key} data-grouped-summary={key}><th scope="row">{key}</th><td>{show(value)}</td></tr>)}
      </SavedTable>
      {Object.entries(result.texts).filter(([, value]) => typeof value === 'string').map(([key, value]) => <p key={key} data-grouped-policy={key}><strong>{key}: </strong>{value}</p>)}
    </details>
    <p>The house inspector below retains all scalar aliases, all text metadata and complete tensor storage from this same whole root. The trace cursor selects an explanation; it does not replace these saved results or change the live question's answer. An edit starts a new calculation and clears grading; trace navigation clears the chosen answer while preserving the same question and answer key.</p>
  </section>;
}

export default function IV61Lab() {
  return <TextLessonLab id="IV-61" title="Multi-Query and Grouped-Query Attention" initial={{ ...DEFAULT_IV61 }}
    textControls={[]} controls={iv61Controls} derive={deriveIV61} exercises={exercisesIV61}
    intro={<><p>Start with four query heads sharing two key/value groups. Follow the saved head-to-group map, each head's separate mixture and the original shared cache. Change Hkv to 1 for multi-query attention or to 4 for multi-head attention at Hq=4. You can also vary Hq from 1 to 4. Both menus stay freely editable: invalid pairs report a reason instead of silently changing the other menu.</p><p>Legal pairs are 1/1, 2/1, 2/2, 3/1, 3/3, 4/1, 4/2 and 4/4. Open the Q, K or V gain group to edit any of its four continuous gains in [-1,1], including -0. A gain scales BOTH positions after the fixed matrix projection. Inactive gains remain editable and validated. Open key validity to intersect its bits with causality j≤i; setting key0=0 empties the first query's allowed set.</p><p>Empty, unfinished, nonfinite or out-of-range drafts, invalid head pairs and fully masked rows withhold computed views and questions. Correct the input or choose Reset example. The 2/4/8-byte menu is an analytical payload assumption only; all actual arithmetic remains binary64. Editing, reset and trace selection clear graded answers; opening a disclosure preserves them.</p></>}
    projection={(result, selectedStep) => <GroupedView result={result} selectedStep={selectedStep} />}>
    <style>{`.lesson-lab[data-lesson="IV-61"]{min-width:0}.lesson-lab[data-lesson="IV-61"] .lab-controls label{min-width:0}.lesson-lab[data-lesson="IV-61"] .lab-controls input,.lesson-lab[data-lesson="IV-61"] .lab-controls select{width:100%;min-width:0}.lesson-lab[data-lesson="IV-61"] .equation{white-space:pre-wrap;overflow-wrap:anywhere}.lesson-lab[data-lesson="IV-61"] .numeric-summary{grid-template-columns:repeat(auto-fit,minmax(min(100%,12rem),1fr))}.grouped-view{min-width:0}.grouped-view h3{margin-top:2rem}.grouped-view article{border-top:1px solid var(--line);padding-block:.75rem}.grouped-view caption{text-align:left;padding:.6rem;font-weight:650;color:var(--teal)}.grouped-view th,.grouped-view td{vertical-align:top}.grouped-view th,.grouped-view p,.grouped-view dd,.grouped-view li{overflow-wrap:anywhere}.grouped-view .operation-flow{grid-template-columns:repeat(2,minmax(0,1fr));align-items:start}.grouped-view .operation-flow dl>div{flex-wrap:wrap}.grouped-view [aria-current=step]{border-left:3px solid var(--teal);padding-left:.65rem}.grouped-view .table-scroll:focus-visible{outline:3px solid var(--focus);outline-offset:3px}@media(max-width:540px){.grouped-view .operation-flow{grid-template-columns:1fr}.lesson-lab[data-lesson="IV-61"] .lab-controls{grid-template-columns:1fr}}@media(prefers-reduced-motion:reduce){.lesson-lab[data-lesson="IV-61"] *{animation:none;transition:none;scroll-behavior:auto}}`}</style>
    <p>Exactly five corrective questions use either explicit fixed worksheets or the current WHOLE saved root. Focus a table region for keyboard scrolling; menus, numeric inputs, trace controls, disclosures and reset use native controls. All execution and browser validation remain deferred under the FluxGeo hold.</p>
  </TextLessonLab>;
}
