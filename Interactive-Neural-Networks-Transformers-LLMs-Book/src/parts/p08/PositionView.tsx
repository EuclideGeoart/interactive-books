import { useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import type { NumericalResult, StepRecord, TensorRecord } from '../../platform/numerics';

type Defined = Extract<NumericalResult, { status: 'defined' }>;
type Lesson = 'IV-34' | 'IV-35' | 'IV-36';
export default function PositionView({ result, lesson, selectedStep }: { result: Defined; lesson: Lesson; selectedStep?: StepRecord }) {
  const [token, setToken] = useState(0), [feature, setFeature] = useState(0), [pair, setPair] = useState(0);
  const t = token, d = Math.min(feature, lesson === 'IV-34' ? 1 : 3), r = Math.min(pair, result.outputs.D / 2 - 1);
  const indices = (count: number) => Array.from({ length: count }, (_, index) => index);
  const step = (id: string): StepRecord => result.steps.find(record => record.id === id)!;
  const find = (id: string): TensorRecord => result.tensors.find(record => record.id === id)!;
  const records = (prefix: string) => result.steps.filter(record => record.id.startsWith(prefix));
  function table(label: string, columns: string[], rows: ComponentChildren) {
    return <div class="table-scroll" tabIndex={0} role="region" aria-label={`${lesson} ${label}`}><table>
      <caption>{label}; saved values shown without display rounding</caption>
      <thead><tr>{columns.map(column => <th scope="col" key={column}>{column}</th>)}</tr></thead><tbody>{rows}</tbody>
    </table></div>;
  }
  function operations(label: string, saved: StepRecord[]) {
    const inputs = [...new Set(saved.flatMap(record => Object.keys(record.inputs)))];
    const outputs = [...new Set(saved.flatMap(record => Object.keys(record.outputs)))];
    return table(label, ['Saved operation', ...inputs.map(key => `Input ${key}`), ...outputs.map(key => `Result ${key}`)], saved.map(record =>
      <tr key={record.id} data-step={record.id} aria-current={selectedStep?.id === record.id ? 'true' : undefined}>
        <th scope="row">{record.id}</th>
        {inputs.map(key => <td key={`in-${key}`}>{Object.hasOwn(record.inputs, key) ? String(record.inputs[key]) : 'Not used'}</td>)}
        {outputs.map(key => <td key={`out-${key}`}>{Object.hasOwn(record.outputs, key) ? String(record.outputs[key]) : 'Not used'}</td>)}
      </tr>));
  }
  function matrix(id: string, rowName: string, columnName: string, rowLabels?: string[]) {
    const record = find(id), columns = record.shape.length === 1 ? 1 : record.shape[record.shape.length - 1], rows = record.values.length / columns;
    return <div key={id} data-tensor={id}><h4>{id}</h4>
      <p>{record.axes.map((axis, index) => `${axis}=${record.shape[index]}`).join(' × ')} · {record.dtype} · display precision {record.precision}. {record.provenance}</p>
      {table(id, [rowName, ...indices(columns).map(index => `${columnName} ${index}`)], indices(rows).map(row =>
        <tr key={row}><th scope="row">{rowLabels?.[row] ?? row}</th>{indices(columns).map(column => <td key={column}>{String(record.values[row * columns + column])}</td>)}</tr>))}
    </div>;
  }
  function selector(key: string, label: string, count: number, value: number, update: (value: number) => void) {
    return <label for={`${lesson}-view-${key}`}>{label}<select id={`${lesson}-view-${key}`} value={value} onChange={event => update(Number(event.currentTarget.value))}>
      {indices(count).map(index => <option key={index} value={index}>{index}</option>)}
    </select></label>;
  }
  const comparison = lesson === 'IV-34' ? step(`compare_${t}_${d}`) : undefined;
  const addition = lesson === 'IV-35' ? step(`add_${t}_${d}`) : undefined;
  const rotation = lesson === 'IV-36' ? step(`q_rotate_${r}`) : undefined;
  const summary = lesson === 'IV-36' ? step('summary') : undefined;
  return <section aria-label={`${lesson} saved positional computation`}>
    <h3>{lesson === 'IV-34' ? 'Compare corresponding rows after a real recomputation' : lesson === 'IV-35' ? 'Build a position vector, then add it to the token' : 'Rotate pairs, compare two dot-product routes, and inspect squared norms'}</h3>
    <div class="lab-controls">{lesson === 'IV-36' ? selector('pair', 'Adjacent pair to inspect', result.outputs.D / 2, r, setPair) : <>
      {selector('token', 'Token / new slot to inspect', 3, t, setToken)}
      {selector('feature', 'Feature coordinate to inspect', lesson === 'IV-34' ? 2 : 4, d, setFeature)}
    </>}</div>
    <p role="status" aria-live="polite">{lesson === 'IV-36' ? `Inspecting pair ${r}.` : `Inspecting token ${t}, feature ${d}.`} These selectors change the view only. The live graded question uses a fixed coordinate and the current starting inputs.</p>
    {selectedStep && <p>The selected trace operation is <strong>{selectedStep.id}</strong>; its matching saved table row is marked current. Calculation step above exposes its equation, explanation and all inputs and outputs.</p>}
    <details><summary>All validated setup fields and declared dimensions</summary>{operations('setup', [step('setup')])}</details>
    {lesson === 'IV-34' && comparison && <>
      <p>A permutation is a rearrangement of rows. Here pi maps a <em>new slot</em> to its <em>old row</em>. Left computes F(X+P), Right computes F(pi X+P), and Expected gathers pi F(X+P). P stays attached to slots in both inputs. Both calls use the same editable projection weights, all keys allowed, and no causal mask.</p>
      <p>Saved <strong>{comparison.id}</strong>: right slot {t}, feature {d} has {String(comparison.inputs.right)}; expected left row {String(comparison.inputs.sourceIndex)} has {String(comparison.inputs.expected)}. The actual subtraction right−expected is <output data-position-value="difference">{String(comparison.outputs.difference)}</output>. The largest absolute coordinate difference is {String(result.outputs.maxAbsDifference)}.</p>
      {matrix('RawX', 'Original token row (batch 0)', 'Feature')}
      {matrix('SlotSignals', 'Fixed slot (batch 0)', 'Feature')}
      {matrix('Permutation', 'New slot', 'Old row')}
      <h4>All input assemblies, in saved execution order</h4>
      <p>For every coordinate, first gather the indicated token feature and then add the fixed slot coordinate. All six left assemblies precede all six right assemblies.</p>
      {operations('left token plus slot signal', records('left_input_'))}
      {operations('right reordered token plus slot signal', records('right_input_'))}
      {(['Left', 'Right'] as const).map(title => {
        const prefix = title.toLowerCase();
        return <section key={title} aria-label={`${title} full unmasked attention`}>
          <h3>{title}: the protected IV-25 computation, used unchanged</h3>
          <p>Each side retains all 37 saved child steps, including setup, and all 13 child tensors. The names identify the side; the arithmetic is the same projection → score → key-axis softmax → weighted-value sequence taught in IV-25.</p>
          <details><summary>{title} child setup: all 33 input fields</summary>{operations(`${title} setup`, [step(`${prefix}_setup`)])}</details>
          {['X', 'WQ', 'WK', 'WV', 'Q', 'K', 'V'].map(id => matrix(`${title}${id}`, id.startsWith('W') ? 'Input feature' : 'Token / query (batch 0)', 'Output feature'))}
          <h4>Every projection product and sum</h4>
          <p>A token row times each weight column gives two feature products and their sum. Q, K and V are separately recomputed on this side's assembled X.</p>
          {operations(`${title} projection operations`, records(`${prefix}_project_`))}
          <h4>Every query–key dot product and scaling</h4>
          <p>The saved product0 and product1 add to raw; score divides raw by sqrt(2). These signed scores are not probabilities.</p>
          {operations(`${title} score operations`, records(`${prefix}_score_`))}
          {matrix(`${title}raw`, 'Query', 'Key')}{matrix(`${title}scores`, 'Query', 'Key')}
          <h4>Every unmasked softmax row</h4>
          <p>All allowed flags are true. Subtract the saved row maximum, exponentiate each shifted logit, add the terms in increasing key order, then divide each term by the denominator. No key is dropped, and shift is zero.</p>
          {operations(`${title} softmax operations`, records(`${prefix}_row_`))}
          {['allowed', 'logits', 'probabilities'].map(id => matrix(`${title}${id}`, 'Query', 'Key'))}
          <h4>Every probability × value product and running sum</h4>
          <p>For a fixed output feature, multiply each saved key probability by that key's V coordinate, and accumulate from zero in key order. The final running sum is the output feature.</p>
          {operations(`${title} weighted value operations`, records(`${prefix}_mix_`))}
          {matrix(`${title}O`, 'Query / slot (batch 0)', 'Value feature')}
        </section>;
      })}
      <h3>All six corresponding-coordinate comparisons</h3>
      {operations('right minus gathered left output', records('compare_'))}
      {matrix('Expected', 'New slot (batch 0)', 'Feature')}{matrix('Difference', 'New slot (batch 0)', 'Feature')}
      <p>With signals off, unmasked attention is permutation equivariant in real arithmetic: rearranging inputs rearranges outputs in the same way. It does not leave each row unchanged. Reordering the key summation can leave a small stored residual, so this lab never forces equality. Fixed slot signals generally break that identity; an identity permutation or uniform attention can still agree. A fixed causal mask does not meet the arbitrary-permutation premise unless the mask is permuted too.</p>
    </>}
    {lesson === 'IV-35' && addition && <>
      <p>A position index selects where a token sits; a position vector supplies one numerical coordinate per token feature. X and PE both have shape [T,D]=[3,4]. The output Y keeps that shape because it adds matching coordinates, rather than appending features or multiplying token IDs.</p>
      <p>Saved <strong>{addition.id}</strong>: token coordinate {String(addition.inputs.token)} plus position-vector coordinate {String(addition.inputs.position)} gives Y[{t},{d}]=<output data-position-value="addition">{String(addition.outputs.value)}</output>. Token {t}'s position index is {String(find('Positions').values[t])}; the addition record's field named position is the vector coordinate, not that index.</p>
      {matrix('X', 'Token', 'Feature')}{matrix('Positions', 'Token', 'Position index')}
      {matrix('LearnedTable', 'Position index', 'Feature')}
      {result.outputs.kind === 1 ? <>
        <h3>Every sine/cosine pair</h3>
        <p>For pair r, frequency=base^(−2r/4), angle=position×frequency in radians, and features 2r,2r+1 receive sin(angle),cos(angle). Read exponent, frequency, angle, sine and cosine in these six saved records. At base=10000 the frequencies are 1 and 1/100. The displayed table remains editable and validated but is not used by this scheme.</p>
        {operations('sinusoidal position pairs', records('sinusoid_'))}
      </> : <>
        <h3>Every learned-table gather</h3>
        <p>Each offset is position×4+d in the 16-coordinate row-major table. The source is copied directly, without averaging or interpolation. Two tokens with the same index share a table row. The word learned describes the parameterization; these edits perform no training.</p>
        {operations('learned position lookups', records('lookup_'))}
      </>}
      {matrix('PE', 'Token', 'Feature')}
      <h3>All twelve token-plus-position additions</h3>
      {operations('coordinate additions', records('add_'))}
      {matrix('Y', 'Token', 'Feature')}
      <p>Try index 4: sinusoidal coordinates are defined, while learned mode reports UNSUPPORTED_SIZE because its only rows are 0..3. It never clamps or wraps the index. At base=1 both frequencies are 1, so the two pairs repeat. A formula being defined at an unseen position does not prove that a trained model generalizes there; periodic coordinates are not a universal uniqueness guarantee.</p>
    </>}
    {lesson === 'IV-36' && rotation && summary && <>
      <p>Q and K are query and key feature vectors, with D active coordinates. Adjacent features (0,1) and, at D=4, (2,3) form pairs. Each pair turns by an angle: its position index times its frequency. Angles are radians. This lesson rotates Q at m and K at n; the standard mechanism shown here leaves value vectors unrotated.</p>
      <p>Saved <strong>{rotation.id}</strong> starts with ({String(rotation.inputs.x)}, {String(rotation.inputs.y)}), frequency {String(rotation.outputs.frequency)}, and angle {String(rotation.outputs.angle)}. Its four products are {String(rotation.outputs.product0)}, {String(rotation.outputs.product1)}, {String(rotation.outputs.product2)}, {String(rotation.outputs.product3)}. Subtraction gives {String(rotation.outputs.value0)}; addition gives {String(rotation.outputs.value1)}. These are the actual stored rotated coordinates.</p>
      {matrix('Q', 'Feature', 'Coordinate')}{matrix('K', 'Feature', 'Coordinate')}
      {matrix('Frequencies', 'Adjacent pair', 'Frequency')}
      {matrix('Angles', 'Route', 'Pair', ['Q at m', 'K at n', 'Relative K at n−m'])}
      <h3>All query rotations, then all key rotations, then all relative-key rotations</h3>
      <p>For original pair (x,y), c=cos(angle), s=sin(angle), the four products are x×c, y×s, x×s, y×c. Subtract the first two for coordinate 0; add the last two for coordinate 1. The relative route rotates the original K by the signed position n−m, which can be negative.</p>
      {operations('query pair rotations', records('q_rotate_'))}
      {operations('key pair rotations', records('k_rotate_'))}
      {operations('relative key pair rotations', records('relative_rotate_'))}
      {matrix('RotatedQ', 'Feature', 'Coordinate')}{matrix('RotatedK', 'Feature', 'Coordinate')}{matrix('RelativeK', 'Feature', 'Coordinate')}
      <h3>Two independent saved dot-product routes</h3>
      <p>Each pair contributes q0×k0+q1×k1. Both routes start their running sum at zero and visit pairs in increasing order. The first uses RotatedQ and RotatedK; the second uses original Q and RelativeK.</p>
      {operations('rotated dot products', records('dot_'))}
      {operations('relative dot products', records('relative_dot_'))}
      <p>The first stored dot is <output data-position-value="dot">{String(result.outputs.dot)}</output>; the relative route is {String(result.outputs.relativeDot)}. The actual residual first−relative is {String(result.outputs.difference)}. Their scores are {String(result.outputs.score)} and {String(result.outputs.relativeScore)} after dividing by sqrt(D), with D={String(result.outputs.D)}.</p>
      <h3>Norm preservation: actual squares and sums</h3>
      <p>A squared norm is the sum of squared coordinates; it measures squared vector length. Each pair's before/after sums are saved below. The totals start at zero and add these pair sums in increasing order. This checks length, not whether individual coordinates stay unchanged.</p>
      {operations('pair squared norms', records('norm_'))}
      {records('norm_').map(record => <p key={record.id}><strong>{record.id}</strong>: Q before=({String(record.inputs.q0)})²+({String(record.inputs.q1)})²={String(record.outputs.qBeforeSquared)}; Q after=({String(record.inputs.qR0)})²+({String(record.inputs.qR1)})²={String(record.outputs.qAfterSquared)}. K before=({String(record.inputs.k0)})²+({String(record.inputs.k1)})²={String(record.outputs.kBeforeSquared)}; K after=({String(record.inputs.kR0)})²+({String(record.inputs.kR1)})²={String(record.outputs.kAfterSquared)}.</p>)}
      {table('total squared norm evidence', ['Vector', 'Before squared norm', 'After squared norm', 'Actual after−before'], <>
        <tr><th scope="row">Q</th><td>{String(summary.inputs.qBeforeSquared)}</td><td>{String(summary.inputs.qAfterSquared)}</td><td>{String(summary.outputs.normQError)}</td></tr>
        <tr><th scope="row">K</th><td>{String(summary.inputs.kBeforeSquared)}</td><td>{String(summary.inputs.kAfterSquared)}</td><td>{String(summary.outputs.normKError)}</td></tr>
      </>)}
      {operations('final scaling and identity/norm residuals', [summary])}
      <p>In real arithmetic, dot(R_m q,R_n k)=dot(q,R_(n−m) k), and each rotation preserves squared norm. The saved binary64 residuals are computed, never overwritten with zero. Equal positions give the original dot in real arithmetic; a common valid shift of both positions preserves the real dot. Greater distance need not lower a score because sine and cosine oscillate.</p>
      <p>Pair 0 has frequency base^0=1 for both D=2 and D=4: matched first-pair inputs and positions give the same first-pair rotations. D=4 adds the second pair and scales the full dot by 2 rather than sqrt(2), so full scores may differ. Frequencies of higher pairs generally depend on D. D=3 is unavailable because it leaves an unpaired coordinate; base=1 is valid and repeats frequencies.</p>
    </>}
    <p>Every number above comes from a saved tensor or operation record. The full-precision inspector also lists all scalar aliases, named axes, dtypes, provenance and detached row-major storage. Changing an input creates a new trace and resets the graded answers.</p>
  </section>;
}
