import { bounded, finite, NumericalFault, tensor, type StepRecord } from '../../../platform/numerics';

export const RECURRENT_DEFAULTS = Object.freeze({ x0: 1, x1: 2, x2: -1, wx: 0.5, wh: 0.5, b: 0, h0: 0, T: 3, activation: 0, order: 0 });
export const ORDERS: readonly (readonly number[])[] = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];
export const RECURRENT_BOUNDS: Record<string, [number, number]> = { x0: [-4, 4], x1: [-4, 4], x2: [-4, 4], wx: [-2, 2], wh: [-2, 2], b: [-2, 2], h0: [-2, 2], T: [1, 3], activation: [0, 1], order: [0, 5] };
export const RECURRENT_INTEGERS = ['T', 'activation', 'order'];

export function fixedState(state: Record<string, number>, defaults: Readonly<Record<string, number>>, bounds: Record<string, [number, number]>, integers: readonly string[] = []) {
  if (!state || typeof state !== 'object' || Array.isArray(state) || ![Object.prototype, null].includes(Object.getPrototypeOf(state)))
    throw new NumericalFault('INVALID_INPUT', 'Use a plain object containing exactly the named scalar fields.');
  const keys = Reflect.ownKeys(state);
  if (keys.length !== Object.keys(defaults).length || keys.some(key => typeof key !== 'string' || !Object.hasOwn(defaults, key)))
    throw new NumericalFault('INVALID_INPUT', 'Provide every named scalar field and no extra fields, including inactive slots.');
  const copy: Record<string, number> = {};
  for (const key of Object.keys(defaults)) {
    if (!Object.hasOwn(state, key)) throw new NumericalFault('INVALID_INPUT', `${key} must be an own field.`);
    copy[key] = bounded(state[key], ...bounds[key], key);
    if (integers.includes(key) && !Number.isInteger(copy[key])) throw new NumericalFault('INVALID_INPUT', `${key} must be an integer choice.`);
  }
  return copy;
}

export function recurrentTrace() {
  const outputs: Record<string, number> = {}, steps: StepRecord[] = [];
  function add(id: string, label: string, equation: string, explanation: string, inputs: Record<string, number>, values: Record<string, number>) {
    Object.entries(inputs).forEach(([key, value]) => finite(value, key));
    Object.entries(values).forEach(([key, value]) => { outputs[`${id}_${key}`] = finite(value, key); });
    steps.push({ id, label, equation, explanation, inputs: { ...inputs }, outputs: { ...values } });
  }
  return { outputs, steps, add };
}
export type RecurrentTrace = ReturnType<typeof recurrentTrace>;

export function activate(z: number, activation: number) {
  const state = finite(activation === 0 ? z : Math.tanh(z), 'activation');
  const square = finite(state * state, 'stored activation square');
  const slope = activation === 0 ? 1 : finite(1 - square, 'stored tanh slope');
  return { state, slope };
}

export function recurrentForward(s: Record<string, number>, trace: RecurrentTrace, prefix = '') {
  const sourceValues = [s.x0, s.x1, s.x2], sourceIds = [...ORDERS[s.order]];
  const orderedValues = sourceIds.map(id => sourceValues[id]), x = orderedValues.slice(0, s.T);
  const states = [s.h0], z: number[] = [], slopes: number[] = [];
  const name = (key: string) => prefix ? `${prefix}_${key}` : key;
  trace.add(name('sequence'), `${prefix || 'Current'}: ordered active sequence`, 'permute three source identities; take leading T; initialize h0', 'Inactive positions are skipped, not zero-padded. Every calculation starts from this explicit h0.',
    { ...s }, { source0: sourceIds[0], source1: sourceIds[1], source2: sourceIds[2], T: s.T, h0: s.h0 });
  for (let i = 0; i < s.T; i++) {
    const t = i + 1, previousState = states[i];
    const inputProduct = finite(s.wx * x[i], 'wx*x'), recurrentProduct = finite(s.wh * previousState, 'wh*previousState');
    const partialSum = finite(inputProduct + recurrentProduct, 'input plus recurrent product');
    z[i] = finite(partialSum + s.b, 'z');
    const value = activate(z[i], s.activation); states.push(value.state); slopes.push(value.slope);
    trace.add(name(`forward_${t}`), `${prefix || 'Current'}: forward time ${t}`, 'inputProduct=wx*x; recurrentProduct=wh*previousState; z=(inputProduct+recurrentProduct)+b; state=a(z); slope=1 or 1-state²',
      'The same wx, wh and b are reused at each time. A stored tanh slope can round to zero although the finite real derivative is positive.',
      { t, sourceId: sourceIds[i], x: x[i], wx: s.wx, wh: s.wh, b: s.b, previousState, activation: s.activation },
      { previousState, inputProduct, recurrentProduct, partialSum, z: z[i], state: value.state, slope: value.slope });
  }
  const ids = tensor(name('sourceIds'), [3], ['Position'], sourceIds, 'Source identity at each ordered position, even when values coincide.'); ids.dtype = 'int32';
  const tensors = [
    tensor(name('X'), [1, s.T, 1], ['B', 'T', 'D'], x, 'Actual active ordered inputs; inactive positions omitted.'),
    tensor(name('states'), [1, s.T + 1, 1], ['B', 'State', 'H'], states, 'Explicit h0 followed by every actual recurrent state.'),
    tensor(name('z'), [1, s.T, 1], ['B', 'T', 'H'], z, 'Actual preactivations.'),
    tensor(name('slopes'), [1, s.T, 1], ['B', 'T', 'H'], slopes, 'Stored linear or 1-state² slopes; saturation can produce zero.'), ids,
    tensor(name('orderedValues'), [3], ['Position'], orderedValues, 'Full permutation before selecting the active prefix.'),
    tensor(name('sourceValues'), [3], ['Source'], sourceValues, 'Original source values indexed by identity.'),
  ];
  return { x, sourceIds, orderedValues, states, z, slopes, tensors };
}
