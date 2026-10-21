import { bounded, finite, NumericalFault, tensor, type TensorRecord } from '../../../platform/numerics';
import { NORM_DEFAULTS, type ComponentTrace } from './components';

export const FFN_PARAMETERS = Object.freeze({
  f100: 1, f101: 0, f102: 1, f110: 0, f111: 1, f112: -1,
  fb10: 0, fb11: 0, fb12: 0,
  f200: .5, f201: 0, f210: 0, f211: -.5, f220: .25, f221: .25,
  fb20: 0, fb21: 0,
});
export const FFN_DEFAULTS: Readonly<Record<string, number>> = Object.freeze({
  ...Object.fromEntries(Object.entries(NORM_DEFAULTS).filter(([key]) => key === 'B' || key === 'T' || key.startsWith('x'))),
  ...FFN_PARAMETERS,
});

export function ffnState(state: Record<string, number>): Record<string, number> {
  if (!state || typeof state !== 'object' || Array.isArray(state) || ![Object.prototype, null].includes(Object.getPrototypeOf(state)))
    throw new NumericalFault('INVALID_INPUT', 'Use a plain object containing exactly the named scalar fields.');
  const keys = Reflect.ownKeys(state);
  if (keys.length !== Object.keys(FFN_DEFAULTS).length || keys.some(key => typeof key !== 'string' || !Object.hasOwn(FFN_DEFAULTS, key)))
    throw new NumericalFault('INVALID_INPUT', 'Provide all 31 own scalar fields and no extras, including inactive X.');
  const s: Record<string, number> = {};
  for (const key of Object.keys(FFN_DEFAULTS)) {
    if (!Object.hasOwn(state, key)) throw new NumericalFault('INVALID_INPUT', `${key} must be an own field.`);
    const dimension = key === 'B' || key === 'T';
    s[key] = bounded(state[key], dimension ? 1 : -4, key === 'B' ? 2 : key === 'T' ? 3 : 4, key);
    if (dimension && !Number.isInteger(s[key])) throw new NumericalFault('INVALID_INPUT', `${key} must be an integer dimension.`);
  }
  return s;
}

export function feedForward(s: Record<string, number>, input: TensorRecord, trace: ComponentTrace, prefix = 'ffn'): { output: TensorRecord; tensors: TensorRecord[]; aliases: Record<string, number> } {
  const { B, T } = s;
  for (const [key, value, max] of [['B', B, 2], ['T', T, 3]] as const) {
    bounded(value, 1, max, key);
    if (!Number.isInteger(value)) throw new NumericalFault('INVALID_INPUT', `${key} must be an integer dimension.`);
  }
  for (const key of Object.keys(FFN_PARAMETERS)) finite(s[key], key);
  if (!input || input.dtype !== 'float64') throw new NumericalFault('INVALID_INPUT', 'FFN input must be a float64 tensor.');
  const checked = tensor(input.id, input.shape, input.axes, input.values as number[], input.provenance);
  const shape = [B, T, 2], axes = ['B', 'T', 'D'];
  if (checked.shape.length !== 3 || checked.shape.some((size, n) => size !== shape[n] || checked.axes[n] !== axes[n]))
    throw new NumericalFault('SHAPE_MISMATCH', 'FFN input must have the validated [B,T,2] shape and B,T,D axes.');
  const X = checked.values as number[], W1: number[] = [], W2: number[] = [];
  const b1 = [s.fb10, s.fb11, s.fb12], b2 = [s.fb20, s.fb21];
  for (let d = 0; d < 2; d++) for (let m = 0; m < 3; m++) W1.push(s[`f1${d}${m}`]);
  for (let m = 0; m < 3; m++) for (let d = 0; d < 2; d++) W2.push(s[`f2${m}${d}`]);
  const Z: number[] = [], Hidden: number[] = [], F: number[] = [], aliases: Record<string, number> = {};
  for (let b = 0; b < B; b++) for (let t = 0; t < T; t++) for (let m = 0; m < 3; m++) {
    const x0 = X[(b * T + t) * 2], x1 = X[(b * T + t) * 2 + 1], w0 = W1[m], w1 = W1[3 + m], bias = b1[m];
    const product0 = finite(x0 * w0, 'hidden first product'), product1 = finite(x1 * w1, 'hidden second product');
    const sum = finite(product0 + product1, 'hidden sum'), preactivation = finite(sum + bias, 'hidden preactivation');
    Z.push(preactivation); aliases[`pre${b}${t}${m}`] = preactivation;
    trace.add(`${prefix}_hidden_${b}_${t}_${m}`, `Hidden affine [${b},${t},${m}]`, 'product0=x0*w0; product1=x1*w1; sum=product0+product1; preactivation=sum+bias',
      'The same W1 and b1 apply separately to each token. Add bias after the two input products; no token sum occurs.',
      { b, t, m, x0, x1, w0, w1, bias }, { product0, product1, sum, preactivation });
  }
  for (let b = 0; b < B; b++) for (let t = 0; t < T; t++) for (let m = 0; m < 3; m++) {
    const preactivation = Z[(b * T + t) * 3 + m], activation = finite(Math.max(0, preactivation), 'ReLU activation');
    Hidden.push(activation); aliases[`h${b}${t}${m}`] = activation;
    trace.add(`${prefix}_relu_${b}_${t}_${m}`, `ReLU [${b},${t},${m}]`, 'activation=max(0,preactivation)',
      'ReLU means rectified linear unit: keep a positive value and replace a nonpositive value with zero, including zero itself.',
      { b, t, m, preactivation }, { activation });
  }
  for (let b = 0; b < B; b++) for (let t = 0; t < T; t++) for (let d = 0; d < 2; d++) {
    const h0 = Hidden[(b * T + t) * 3], h1 = Hidden[(b * T + t) * 3 + 1], h2 = Hidden[(b * T + t) * 3 + 2];
    const w0 = W2[d], w1 = W2[2 + d], w2 = W2[4 + d], bias = b2[d];
    const product0 = finite(h0 * w0, 'output product0'), running0 = finite(0 + product0, 'output running0');
    const product1 = finite(h1 * w1, 'output product1'), running1 = finite(running0 + product1, 'output running1');
    const product2 = finite(h2 * w2, 'output product2'), running2 = finite(running1 + product2, 'output running2');
    const sum = running2, value = finite(sum + bias, 'FFN output');
    F.push(value); aliases[`f${b}${t}${d}`] = value;
    trace.add(`${prefix}_output_${b}_${t}_${d}`, `FFN output [${b},${t},${d}]`, 'product_m=h_m*w_m; running starts at 0; running_m=previous+product_m; sum=running2; value=sum+bias',
      'Multiply then immediately accumulate hidden features in ascending order 0,1,2. Add b2 last. Output may be signed; there is no softmax or residual inside the FFN.',
      { b, t, d, h0, w0, h1, w1, h2, w2, bias }, { product0, product1, product2, running0, running1, running2, sum, value });
  }
  const output = tensor('F', shape, axes, F, 'ReLU(X W1+b1) W2+b2, independently per token with shared parameters.');
  return { output, aliases, tensors: [
    tensor('W1', [2, 3], ['D', 'HiddenFeature'], W1, 'Shared input-to-hidden weights, f1{d}{m}; M=3 hidden features.'),
    tensor('b1', [3], ['HiddenFeature'], b1, 'Shared hidden bias, added after the two products.'),
    tensor('Z', [B, T, 3], ['B', 'T', 'HiddenFeature'], Z, 'Hidden preactivations X W1+b1; no batch or token mixing.'),
    tensor('Hidden', [B, T, 3], ['B', 'T', 'HiddenFeature'], Hidden, 'ReLU(Z)=max(0,Z), before the second affine layer.'),
    tensor('W2', [3, 2], ['HiddenFeature', 'D'], W2, 'Shared hidden-to-output weights, f2{m}{d}.'),
    tensor('b2', [2], ['D'], b2, 'Shared output bias, added after all three running sums.'), output,
  ] };
}
