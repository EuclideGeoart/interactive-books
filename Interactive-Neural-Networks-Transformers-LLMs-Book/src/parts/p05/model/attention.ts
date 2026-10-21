import { bounded, finite, NumericalFault, stableSoftmax, tensor, type StepRecord } from '../../../platform/numerics';

export const PROJECTION_DEFAULTS = Object.freeze({
  B: 1, T: 3, Dk: 2, Dv: 2,
  x000: 1, x001: 0, x010: 0, x011: 1, x020: 1, x021: 1,
  x100: 1, x101: 1, x110: -1, x111: 0, x120: 0, x121: 2,
  wq00: 1, wq01: 0, wq10: 0, wq11: 1,
  wk00: 1, wk01: 0, wk10: 0, wk11: 1,
  wv00: 1, wv01: 0, wv10: 0, wv11: 1,
});
export const ATTENTION_DEFAULTS = Object.freeze({ ...PROJECTION_DEFAULTS, mode: 1, valid0: 1, valid1: 1, valid2: 1, shift: 0 });

export function validatedState(state: Record<string, number>, attention: boolean): Record<string, number> {
  const defaults = attention ? ATTENTION_DEFAULTS : PROJECTION_DEFAULTS;
  if (!state || typeof state !== 'object' || Array.isArray(state) || ![Object.prototype, null].includes(Object.getPrototypeOf(state)))
    throw new NumericalFault('INVALID_INPUT', 'Use a plain object containing exactly the named scalar fields.');
  const keys = Reflect.ownKeys(state);
  if (keys.length !== Object.keys(defaults).length || keys.some(key => typeof key !== 'string' || !Object.hasOwn(defaults, key)))
    throw new NumericalFault('INVALID_INPUT', 'Provide every named scalar field and no extra fields, including inactive slots.');
  const s: Record<string, number> = {};
  for (const key of Object.keys(defaults)) {
    if (!Object.hasOwn(state, key)) throw new NumericalFault('INVALID_INPUT', `${key} must be an own field.`);
    const dimension = ['B', 'T', 'Dk', 'Dv'].includes(key);
    const validity = key.startsWith('valid');
    const min = dimension ? 1 : validity || key === 'mode' ? 0 : key === 'shift' ? -10000 : -4;
    const max = key === 'T' || key === 'mode' ? 3 : dimension ? 2 : validity ? 1 : key === 'shift' ? 10000 : 4;
    s[key] = bounded(state[key], min, max, key);
    if ((dimension || validity || key === 'mode') && !Number.isInteger(s[key]))
      throw new NumericalFault('INVALID_INPUT', `${key} must be an integer choice.`);
  }
  return s;
}

export function attentionTrace() {
  const outputs: Record<string, number> = {}, steps: StepRecord[] = [];
  function add(id: string, label: string, equation: string, explanation: string, inputs: Record<string, number>, values: Record<string, number>) {
    Object.entries(inputs).forEach(([key, value]) => finite(value, key));
    Object.entries(values).forEach(([key, value]) => { outputs[`${id}_${key}`] = finite(value, key); });
    steps.push({ id, label, equation, explanation, inputs: { ...inputs }, outputs: { ...values } });
  }
  return { outputs, steps, add };
}
export type AttentionTrace = ReturnType<typeof attentionTrace>;

export function project(s: Record<string, number>, trace: AttentionTrace) {
  trace.add('setup', 'Validate all scalar inputs and select active dimensions', 'D=2; X[B,T,D]; WQ,WK[D,Dk]; WV[D,Dv]',
    'All stored slots are validated. Active tensors use only the selected batches, time prefix and leading output columns; neither input-feature row is removed.',
    s, { B: s.B, T: s.T, D: 2, Dk: s.Dk, Dv: s.Dv });
  const X: number[] = [], WQ: number[] = [], WK: number[] = [], WV: number[] = [];
  for (let b = 0; b < s.B; b++) for (let t = 0; t < s.T; t++)
    for (let d = 0; d < 2; d++) X.push(s[`x${b}${t}${d}`]);
  for (let d = 0; d < 2; d++) {
    for (let f = 0; f < s.Dk; f++) { WQ.push(s[`wq${d}${f}`]); WK.push(s[`wk${d}${f}`]); }
    for (let f = 0; f < s.Dv; f++) WV.push(s[`wv${d}${f}`]);
  }
  const Q: number[] = [], K: number[] = [], V: number[] = [], aliases: Record<string, number> = {};
  for (const [name, weights, width, target] of [
    ['Q', WQ, s.Dk, Q], ['K', WK, s.Dk, K], ['V', WV, s.Dv, V],
  ] as const) {
    for (let b = 0; b < s.B; b++) for (let t = 0; t < s.T; t++) for (let f = 0; f < width; f++) {
      const x0 = X[(b * s.T + t) * 2], x1 = X[(b * s.T + t) * 2 + 1];
      const w0 = weights[f], w1 = weights[width + f];
      const product0 = finite(x0 * w0, `${name} first projection product`);
      const product1 = finite(x1 * w1, `${name} second projection product`);
      const value = finite(product0 + product1, `${name} coordinate`);
      target.push(value); aliases[`${name.toLowerCase()}${b}${t}${f}`] = value;
      trace.add(`project_${name}_${b}_${t}_${f}`, `${name}[${b},${t},${f}]: two input-feature contributions`, 'product0=x0*w0; product1=x1*w1; value=product0+product1',
        'One token row times one weight column. Both products are computed separately, then added; no bias, activation or training is hidden.',
        { b, t, f, x0, x1, w0, w1 }, { product0, product1, value });
    }
  }
  return { X, WQ, WK, WV, Q, K, V, aliases, tensors: [
    tensor('X', [s.B, s.T, 2], ['B', 'T', 'D'], X, 'Active input token rows, selected without padding or broadcasting.'),
    tensor('WQ', [2, s.Dk], ['D', 'Dk'], WQ, 'Both input rows; leading Dk query columns of the editable WQ.'),
    tensor('WK', [2, s.Dk], ['D', 'Dk'], WK, 'Both input rows; leading Dk key columns of the editable WK.'),
    tensor('WV', [2, s.Dv], ['D', 'Dv'], WV, 'Both input rows; leading Dv value columns of the editable WV.'),
    tensor('Q', [s.B, s.T, s.Dk], ['B', 'T', 'Dk'], Q, 'Q=XWQ, with each coordinate traced as two products and one sum.'),
    tensor('K', [s.B, s.T, s.Dk], ['B', 'T', 'Dk'], K, 'K=XWK, with each coordinate traced as two products and one sum.'),
    tensor('V', [s.B, s.T, s.Dv], ['B', 'T', 'Dv'], V, 'V=XWV, available for later value mixing; not mixed in IV-22–24.'),
  ] };
}

export function score(s: Record<string, number>, projection: ReturnType<typeof project>, trace: AttentionTrace) {
  const raw: number[] = [], scores: number[] = [], aliases: Record<string, number> = {};
  const divisor = finite(Math.sqrt(s.Dk), 'sqrt(Dk)');
  for (let b = 0; b < s.B; b++) for (let i = 0; i < s.T; i++) for (let j = 0; j < s.T; j++) {
    const q0 = projection.Q[(b * s.T + i) * s.Dk], k0 = projection.K[(b * s.T + j) * s.Dk];
    const inputs: Record<string, number> = { b, i, j, Dk: s.Dk, divisor, q0, k0 };
    const products: Record<string, number> = { product0: finite(q0 * k0, 'first dot product contribution') };
    let dot = products.product0;
    if (s.Dk === 2) {
      inputs.q1 = projection.Q[(b * s.T + i) * s.Dk + 1];
      inputs.k1 = projection.K[(b * s.T + j) * s.Dk + 1];
      products.product1 = finite(inputs.q1 * inputs.k1, 'second dot product contribution');
      dot = finite(products.product0 + products.product1, 'raw dot product');
    }
    const scaled = finite(dot / divisor, 'scaled score');
    raw.push(dot); scores.push(scaled);
    aliases[`raw${b}${i}${j}`] = dot; aliases[`score${b}${i}${j}`] = scaled;
    trace.add(`score_${b}_${i}_${j}`, `Batch ${b}: query ${i} against key ${j}`, s.Dk === 1 ? 'product0=q0*k0; raw=product0; score=raw/sqrt(Dk)' : 'product0=q0*k0; product1=q1*k1; raw=product0+product1; score=raw/sqrt(Dk)',
      'Compare matching query/key features in the same batch. The divisor uses key-feature width Dk, not time length T or value width Dv. A signed score is not a probability.',
      inputs, { ...products, raw: dot, score: scaled });
  }
  return { raw, scores, aliases, tensors: [
    tensor('raw', [s.B, s.T, s.T], ['B', 'Query', 'Key'], raw, 'QK transpose: explicit feature products followed by their sum, within each batch.'),
    tensor('scores', [s.B, s.T, s.T], ['B', 'Query', 'Key'], scores, 'Raw query-key agreement divided by sqrt(Dk); not softmax probabilities.'),
  ] };
}

export function normalize(s: Record<string, number>, scored: ReturnType<typeof score>, trace: AttentionTrace) {
  const allowedValues: number[] = [], logits: number[] = [], probabilities: number[] = [], aliases: Record<string, number> = {};
  const causal = s.mode === 1 || s.mode === 3, padding = s.mode === 2 || s.mode === 3;
  for (let b = 0; b < s.B; b++) for (let i = 0; i < s.T; i++) {
    const allowed: boolean[] = [], rowLogits: number[] = [];
    const inputs: Record<string, number> = { b, i, mode: s.mode, shift: s.shift };
    for (let j = 0; j < s.T; j++) {
      const value = scored.scores[(b * s.T + i) * s.T + j];
      inputs[`score${j}`] = value;
      allowed.push((!causal || j <= i) && (!padding || s[`valid${j}`] === 1));
      rowLogits.push(finite(value + s.shift, 'score plus common shift'));
    }
    for (let j = 0; j < s.T; j++) inputs[`allowed${j}`] = allowed[j] ? 1 : 0;
    if (!allowed.some(Boolean)) throw new NumericalFault('FULLY_MASKED_ROW', `Batch ${b}, query ${i} has no allowed keys; no probability distribution exists.`);
    const row = stableSoftmax(rowLogits, allowed);
    const values: Record<string, number> = { max: row.max, denominator: row.denominator };
    for (let j = 0; j < s.T; j++) if (allowed[j]) values[`shifted${j}`] = finite(rowLogits[j] - row.max, 'allowed logit minus row maximum');
    for (let j = 0; j < s.T; j++) values[`term${j}`] = row.terms[j];
    for (let j = 0; j < s.T; j++) {
      values[`p${j}`] = row.probabilities[j]; aliases[`p${b}${i}${j}`] = row.probabilities[j];
      allowedValues.push(allowed[j] ? 1 : 0); logits.push(rowLogits[j]); probabilities.push(row.probabilities[j]);
    }
    trace.add(`row_${b}_${i}`, `Batch ${b}: masked key-axis softmax for query ${i}`, 'logit_j=score_j+shift; max=max(allowed logits); term_j=allowed_j?exp(logit_j-max):0; denominator=sum_j term_j; p_j=term_j/denominator',
      'Keys alone are masked; every query remains. Terms sum in increasing key order. Forbidden keys have exact zero probability; allowed terms can also underflow to zero in binary64. The common shift preserves real softmax but can change rounded results.',
      inputs, values);
  }
  const mask = tensor('allowed', [s.B, s.T, s.T], ['B', 'Query', 'Key'], allowedValues, 'True means this key may contribute to this query; key validity is shared across batches.');
  mask.values = allowedValues.map(value => value === 1); mask.dtype = 'bool';
  return { allowed: mask.values as boolean[], logits, probabilities, aliases, tensors: [
    mask,
    tensor('logits', [s.B, s.T, s.T], ['B', 'Query', 'Key'], logits, 'Finite score+common shift for every active key, including forbidden keys; no mask sentinel.'),
    tensor('probabilities', [s.B, s.T, s.T], ['B', 'Query', 'Key'], probabilities, 'Allowed-key stable softmax along the key axis only. Forbidden keys have exactly zero; allowed exponential underflow is separately possible.'),
  ] };
}
