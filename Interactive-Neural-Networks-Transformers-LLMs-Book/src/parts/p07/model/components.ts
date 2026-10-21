import { bounded, finite, NumericalFault, tensor, type StepRecord, type TensorRecord } from '../../../platform/numerics';

const X_DEFAULTS = Object.freeze({
  x000: 1, x001: 0, x010: 0, x011: 1, x020: 1, x021: 1,
  x100: 1, x101: 1, x110: -1, x111: 0, x120: 0, x121: 2,
});
export const RESIDUAL_DEFAULTS = Object.freeze({
  B: 1, T: 3, ...X_DEFAULTS, w00: .5, w01: 0, w10: 0, w11: -.5, b0: 0, b1: 0,
  g000: 1, g001: 2, g010: 1, g011: 2, g020: 1, g021: 2,
  g100: 1, g101: 2, g110: 1, g111: 2, g120: 1, g121: 2, residual: 1,
});
export const NORM_DEFAULTS = Object.freeze({
  B: 1, T: 3, x000: 3, x001: 1, x010: 2, x011: 2, x020: -1, x021: 1,
  x100: 1, x101: -1, x110: 0, x111: 0, x120: -2, x121: 3,
  gamma0: 1, gamma1: 1, beta0: 0, beta1: 0, epsilon: 3,
});

export function componentState(state: Record<string, number>, stage: 30 | 31): Record<string, number> {
  if (stage !== 30 && stage !== 31) throw new NumericalFault('INVALID_INPUT', 'Use component stage 30 or 31.');
  const defaults = stage === 30 ? RESIDUAL_DEFAULTS : NORM_DEFAULTS;
  if (!state || typeof state !== 'object' || Array.isArray(state) || ![Object.prototype, null].includes(Object.getPrototypeOf(state)))
    throw new NumericalFault('INVALID_INPUT', 'Use a plain object containing exactly the named scalar fields.');
  const keys = Reflect.ownKeys(state);
  if (keys.length !== Object.keys(defaults).length || keys.some(key => typeof key !== 'string' || !Object.hasOwn(defaults, key)))
    throw new NumericalFault('INVALID_INPUT', 'Provide every own scalar field and no extra fields, including inactive slots.');
  const s: Record<string, number> = {};
  for (const key of Object.keys(defaults)) {
    if (!Object.hasOwn(state, key)) throw new NumericalFault('INVALID_INPUT', `${key} must be an own field.`);
    const dimension = key === 'B' || key === 'T', toggle = key === 'residual';
    const min = dimension ? 1 : toggle ? 0 : key === 'epsilon' ? 1e-8 : -4;
    const max = key === 'B' ? 2 : key === 'T' ? 3 : toggle ? 1 : 4;
    s[key] = bounded(state[key], min, max, key);
    if ((dimension || toggle) && !Number.isInteger(s[key])) throw new NumericalFault('INVALID_INPUT', `${key} must be an integer choice.`);
  }
  return s;
}

export function componentTrace() {
  const outputs: Record<string, number> = {}, steps: StepRecord[] = [];
  function add(id: string, label: string, equation: string, explanation: string, inputs: Record<string, number>, values: Record<string, number>) {
    Object.entries(inputs).forEach(([key, value]) => finite(value, key));
    Object.entries(values).forEach(([key, value]) => finite(value, key));
    if (steps.length >= 512) throw new NumericalFault('UNSUPPORTED_SIZE', 'At most 512 trace steps are supported.');
    steps.push({ id, label, equation, explanation, inputs: { ...inputs }, outputs: { ...values } });
    for (const [key, value] of Object.entries(values)) outputs[`${id}_${key}`] = value;
  }
  return { outputs, steps, add };
}
export type ComponentTrace = ReturnType<typeof componentTrace>;

export function sameShapeAdd(id: string, left: TensorRecord, right: TensorRecord): TensorRecord {
  const checked = [left, right].map((record, n) => {
    if (!record || record.dtype !== 'float64') throw new NumericalFault('INVALID_INPUT', `${id}: operand ${n} must be a float64 tensor.`);
    return tensor(record.id, record.shape, record.axes, record.values as number[], record.provenance);
  });
  const [a, b] = checked;
  if (a.shape.length !== b.shape.length || a.shape.some((size, n) => size !== b.shape[n] || a.axes[n] !== b.axes[n]))
    throw new NumericalFault('SHAPE_MISMATCH', `${id}: addition needs identical dimensions and named axes; no broadcasting.`);
  return tensor(id, a.shape, a.axes, (a.values as number[]).map((value, n) => finite(value + (b.values[n] as number), `${id}[${n}]`)),
    `Exact named-shape addition of ${left.id} and ${right.id}; no broadcasting.`);
}

export function featureNorm(kind: 'layer' | 'rms', prefix: string, x: number[], gamma: number[], beta: number[], epsilon: number, trace: ComponentTrace): { values: number[]; normalized: number[]; statistics: Record<string, number> } {
  if (kind !== 'layer' && kind !== 'rms') throw new NumericalFault('INVALID_INPUT', 'Use layer or rms normalization.');
  for (const [name, values] of [['x', x], ['gamma', gamma], ['beta', beta]] as const) {
    if (!Array.isArray(values) || values.length !== 2) throw new NumericalFault('SHAPE_MISMATCH', `${name} needs exactly two dense features.`);
    for (let d = 0; d < 2; d++) {
      if (!Object.hasOwn(values, d)) throw new NumericalFault('SHAPE_MISMATCH', `${name}[${d}] is missing.`);
      finite(values[d], `${name}[${d}]`);
    }
  }
  finite(epsilon, 'epsilon');
  if (epsilon <= 0) throw new NumericalFault('INVALID_INPUT', 'epsilon must be strictly positive.');
  const statistics: Record<string, number> = {};
  let source: number[];
  if (kind === 'layer') {
    statistics.sum = finite(x[0] + x[1], 'feature sum');
    statistics.mean = finite(statistics.sum / 2, 'feature mean');
    statistics.centered0 = finite(x[0] - statistics.mean, 'centered0');
    statistics.centered1 = finite(x[1] - statistics.mean, 'centered1');
    statistics.square0 = finite(statistics.centered0 * statistics.centered0, 'centered square0');
    statistics.square1 = finite(statistics.centered1 * statistics.centered1, 'centered square1');
    statistics.squareSum = finite(statistics.square0 + statistics.square1, 'centered square sum');
    statistics.variance = finite(statistics.squareSum / 2, 'population variance');
    statistics.variancePlusEpsilon = finite(statistics.variance + epsilon, 'variance plus epsilon');
    statistics.denominator = finite(Math.sqrt(statistics.variancePlusEpsilon), 'LN denominator');
    source = [statistics.centered0, statistics.centered1];
  } else {
    statistics.square0 = finite(x[0] * x[0], 'square0');
    statistics.square1 = finite(x[1] * x[1], 'square1');
    statistics.squareSum = finite(statistics.square0 + statistics.square1, 'square sum');
    statistics.meanSquare = finite(statistics.squareSum / 2, 'mean square');
    statistics.meanSquarePlusEpsilon = finite(statistics.meanSquare + epsilon, 'mean square plus epsilon');
    statistics.denominator = finite(Math.sqrt(statistics.meanSquarePlusEpsilon), 'RMS denominator');
    source = [...x];
  }
  trace.add(`${prefix}_statistics`, `${prefix}: feature-only ${kind === 'layer' ? 'mean and population variance' : 'mean square'}`,
    kind === 'layer' ? 'sum=x0+x1; mean=sum/2; centered=x-mean; squareSum=centered0²+centered1²; variance=squareSum/2; denominator=sqrt(variance+epsilon)' : 'squareSum=x0²+x1²; meanSquare=squareSum/2; denominator=sqrt(meanSquare+epsilon)',
    'Only these two features contribute. Epsilon is inside the square root; no batch or token statistics are mixed.',
    { x0: x[0], x1: x[1], epsilon }, statistics);
  const normalized: number[] = [], values: number[] = [];
  for (let d = 0; d < 2; d++) {
    const n = finite(source[d] / statistics.denominator, 'normalized feature');
    const scaled = finite(gamma[d] * n, 'scaled feature');
    const value = kind === 'layer' ? finite(scaled + beta[d], 'LN affine feature') : scaled;
    normalized.push(n); values.push(value);
    trace.add(`${prefix}_feature_${d}`, `${prefix}: affine feature ${d}`,
      kind === 'layer' ? 'normalized=source/denominator; scaled=gamma*normalized; value=scaled+beta' : 'normalized=source/denominator; scaled=gamma*normalized; value=scaled',
      kind === 'layer' ? 'The source is the saved centered feature. Gamma and beta may change output mean and variance.' : 'The source is the original feature: scale-only RMS has no centering and no beta addition.',
      { d, source: source[d], denominator: statistics.denominator, gamma: gamma[d], ...(kind === 'layer' ? { beta: beta[d] } : {}) },
      { normalized: n, scaled, value });
  }
  return { values, normalized, statistics };
}
