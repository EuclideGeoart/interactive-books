import type { NumericalResult, StepRecord } from '../../platform/numerics';
import type { NumericControl } from '../../ui/LessonLab';
import { ORDERS } from './model/recurrent';

type Defined = Extract<NumericalResult, { status: 'defined' }>;
export const recurrentControls: NumericControl[] = [
  ...[0, 1, 2].map(i => ({ key: `x${i}`, label: `Source item x${i} value (validated even if inactive)`, min: -4, max: 4 })),
  ...[{ key: 'wx', label: 'Shared input weight wx' }, { key: 'wh', label: 'Shared recurrent weight wh' }, { key: 'b', label: 'Shared recurrent bias b' }, { key: 'h0', label: 'Explicit initial state h0' }].map(control => ({ ...control, min: -2, max: 2 })),
  { key: 'T', label: 'Active prefix length T', min: 1, max: 3, choices: [1, 2, 3].map(value => ({ value, label: String(value) })) },
  { key: 'activation', label: 'Recurrent activation', min: 0, max: 1, choices: [{ value: 0, label: 'Linear: a(z)=z' }, { value: 1, label: 'Tanh: a(z)=tanh(z)' }] },
  { key: 'order', label: 'Source item order before selecting the active prefix', min: 0, max: 5, choices: ORDERS.map((ids, value) => ({ value, label: ids.map(id => `x${id}`).join(' → ') })) },
];

export default function RecurrentView({ result, prefix = '', selectedStep, patchInputs }: { result: Defined; prefix?: string; selectedStep?: StepRecord; patchInputs?: (values: Record<string, number>) => void }) {
  const name = (key: string) => prefix ? `${prefix}_${key}` : key;
  const values = (key: string) => result.tensors.find(tensor => tensor.id === name(key))!.values as number[];
  const sourceIds = values('sourceIds'), orderedValues = values('orderedValues'), states = values('states'), T = states.length - 1;
  function move(position: number, offset: number) {
    const neighbor = position + offset;
    if (!patchInputs || neighbor < 0 || neighbor >= sourceIds.length) return;
    const next = [...sourceIds]; [next[position], next[neighbor]] = [next[neighbor], next[position]];
    const order = ORDERS.findIndex(ids => ids.every((id, i) => id === next[i]));
    if (order >= 0) patchInputs({ order });
  }
  return <section aria-label={`${prefix || 'Current'} recurrent states`}>
    <h3>{prefix === 'updated' ? 'Fresh complete forward after the simultaneous update' : 'Ordered source items and actual forward states'}</h3>
    <p>Source identity stays visible even for equal values. Permute all three items first, then use only the leading T={T}. Inactive items cause no state update. h0={String(states[0])} initializes this calculation.</p>
    {patchInputs && <p>Move left / Move right swaps adjacent source identities through the existing input controls. The native order selector above is the keyboard equivalent; all buttons also work by keyboard.</p>}
    <div class="table-scroll" tabIndex={0} role="region" aria-label={`${prefix || 'Current'} full ordered source positions`}><table>
      <caption>All three ordered positions, before selecting the active prefix</caption>
      <thead><tr><th>Position</th><th>Source identity</th><th>Value</th><th>Prefix status</th>{patchInputs && <th>Move this source item</th>}</tr></thead>
      <tbody>{sourceIds.map((id, position) => <tr key={id}><th scope="row">{position + 1}</th><td>x{id}</td><td>{String(orderedValues[position])}</td><td>{position < T ? 'Active' : 'Inactive — skipped'}</td>{patchInputs && <td>
        <button type="button" aria-label={`Move x${id} left`} disabled={position === 0} onClick={() => move(position, -1)}>Move left</button>{' '}
        <button type="button" aria-label={`Move x${id} right`} disabled={position === 2} onClick={() => move(position, 1)}>Move right</button>
      </td>}</tr>)}</tbody>
    </table></div>
    <div class="table-scroll" tabIndex={0} role="region" aria-label={`${prefix || 'Current'} actual recurrent computation`}><table>
      <caption>{prefix || 'Current'} actual states: X[1,T,1], states[1,T+1,1], z/slopes[1,T,1]</caption>
      <thead><tr><th>Time</th><th>Source</th><th>Input</th><th>Previous state</th><th>wx × input</th><th>wh × previous</th><th>Product sum</th><th>Bias</th><th>z</th><th>Actual h</th><th>Stored slope</th></tr></thead>
      <tbody><tr><th scope="row">0</th><td colSpan={8}>Explicit initial state; no input consumed</td><td>{String(states[0])}</td><td>Not an activation step</td></tr>
        {Array.from({ length: T }, (_, i) => {
          const row = result.steps.find(step => step.id === name(`forward_${i + 1}`))!;
          return <tr key={i} aria-current={selectedStep?.id === row.id ? 'true' : undefined}><th scope="row">{i + 1}</th><td>x{sourceIds[i]}</td><td>{String(orderedValues[i])}</td>
            {['previousState', 'inputProduct', 'recurrentProduct', 'partialSum'].map(key => <td key={key}>{String(row.outputs[key])}</td>)}<td>{String(row.inputs.b)}</td>
            {['z', 'state', 'slope'].map(key => <td key={key}>{String(row.outputs[key])}</td>)}
          </tr>;
        })}
      </tbody>
    </table></div>
    <p>Tables show stored values. Tanh uses the stored slope 1−h², which may round to zero at saturation even when the finite real derivative is positive. Trace navigation highlights an actual operation; the controls remain the starting inputs.</p>
  </section>;
}
