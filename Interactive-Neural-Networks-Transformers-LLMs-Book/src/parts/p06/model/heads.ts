import { bounded, finite, NumericalFault, stableSoftmax, tensor, type StepRecord } from '../../../platform/numerics';

export const HEAD_DEFAULTS = Object.freeze({
  B: 1, T: 3, H: 2, Dk: 1, Dv: 1,
  x000: 1, x001: 0, x010: 0, x011: 1, x020: 1, x021: 1,
  x100: 1, x101: 1, x110: -1, x111: 0, x120: 0, x121: 2,
  wq000: 1, wq001: 0, wq010: 0, wq011: 1,
  wq100: 0, wq101: 1, wq110: 1, wq111: 0,
  wk000: 1, wk001: 0, wk010: 0, wk011: 1,
  wk100: 0, wk101: 1, wk110: 1, wk111: 0,
  wv000: 1, wv001: 0, wv010: 0, wv011: 1,
  wv100: 0, wv101: 1, wv110: 1, wv111: 0,
});
export const ATTENTION_HEAD_DEFAULTS = Object.freeze({ ...HEAD_DEFAULTS, mode: 1, valid0: 1, valid1: 1, valid2: 1, shift: 0 });
export const OUTPUT_HEAD_DEFAULTS = Object.freeze({
  ...ATTENTION_HEAD_DEFAULTS,
  wo000: 1, wo001: 1, wo010: .5, wo011: 0,
  wo100: 1, wo101: -1, wo110: 0, wo111: .5,
});

export function headState(state: Record<string, number>, stage: 27 | 28 | 29): Record<string, number> {
  if (![27, 28, 29].includes(stage)) throw new NumericalFault('INVALID_INPUT', 'Use stage 27, 28 or 29.');
  const defaults = stage === 27 ? HEAD_DEFAULTS : stage === 28 ? ATTENTION_HEAD_DEFAULTS : OUTPUT_HEAD_DEFAULTS;
  if (!state || typeof state !== 'object' || Array.isArray(state) || ![Object.prototype, null].includes(Object.getPrototypeOf(state)))
    throw new NumericalFault('INVALID_INPUT', 'Use a plain object containing exactly the named scalar fields.');
  const keys = Reflect.ownKeys(state);
  if (keys.length !== Object.keys(defaults).length || keys.some(key => typeof key !== 'string' || !Object.hasOwn(defaults, key)))
    throw new NumericalFault('INVALID_INPUT', 'Provide every named scalar field and no extra fields, including inactive slots.');
  const s: Record<string, number> = {};
  for (const key of Object.keys(defaults)) {
    if (!Object.hasOwn(state, key)) throw new NumericalFault('INVALID_INPUT', `${key} must be an own field.`);
    const dimension = ['B', 'T', 'H', 'Dk', 'Dv'].includes(key), validity = key.startsWith('valid');
    const min = dimension ? 1 : validity || key === 'mode' ? 0 : key === 'shift' ? -10000 : -4;
    const max = key === 'T' || key === 'mode' ? 3 : dimension ? 2 : validity ? 1 : key === 'shift' ? 10000 : 4;
    s[key] = bounded(state[key], min, max, key);
    if ((dimension || validity || key === 'mode') && !Number.isInteger(s[key]))
      throw new NumericalFault('INVALID_INPUT', `${key} must be an integer choice.`);
  }
  return s;
}

export function headTrace() {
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
export type HeadTrace = ReturnType<typeof headTrace>;

export function splitHeads(id: string, values: number[], B: number, T: number, H: number, F: number, features: number, trace: HeadTrace) {
  for (const [name, value, max] of [['B', B, 2], ['T', T, 3], ['H', H, 2], ['F', F, 2], ['features', features, 4]] as const) {
    bounded(value, 1, max, name);
    if (!Number.isInteger(value)) throw new NumericalFault('INVALID_INPUT', `${name} must be an integer dimension.`);
  }
  if (features !== H * F) throw new NumericalFault('SHAPE_MISMATCH', `${id}: projection features must equal H*F; no feature may be discarded.`);
  if (!Array.isArray(values) || values.length !== B * T * features)
    throw new NumericalFault('SHAPE_MISMATCH', `${id}: dense storage must contain B*T*features values.`);
  for (let n = 0; n < values.length; n++) if (!Object.hasOwn(values, n))
    throw new NumericalFault('SHAPE_MISMATCH', `${id}: storage index ${n} is missing.`);
  values.forEach((value, n) => finite(value, `${id}[${n}]`));
  const split = [...values], heads: number[] = [];
  trace.add(`reshape_${id}`, `${id}: reshape the packed feature axis`, '[B,T,H*F] → [B,T,H,F]; feature=h*F+f',
    'Reshaping preserves every flat value and its order. H counts attention heads; F counts features within each head. No projection feature is dropped.',
    { B, T, H, F, features, elements: B * T * H * F }, { elements: B * T * H * F });
  for (let b = 0; b < B; b++) for (let h = 0; h < H; h++) for (let t = 0; t < T; t++) for (let f = 0; f < F; f++) {
    const feature = h * F + f, sourceOffset = (b * T + t) * features + feature;
    const destinationOffset = ((b * H + h) * T + t) * F + f, sourceValue = split[sourceOffset];
    heads.push(sourceValue);
    trace.add(`permute_${id}_${b}_${h}_${t}_${f}`, `${id}: copy [${b},${t},${h},${f}] to [${b},${h},${t},${f}]`, 'axes [0,2,1,3]; destination[b,h,t,f]=source[b,t,h,f]',
      'Moving the head axis is a declared permutation, separate from reshape. The recorded offsets are actual row-major flat indices; this indexed value is copied unchanged.',
      { b, h, t, f, feature, sourceOffset, destinationOffset, sourceValue }, { value: sourceValue });
  }
  const width = id === 'V' ? 'Dv' : 'Dk';
  return { split, heads, tensors: [
    tensor(`${id}Split`, [B, T, H, F], ['B', 'T', 'H', width], split, `${id}Concat reshaped without changing flat order; feature=h*F+f.`),
    tensor(`${id}Heads`, [B, H, T, F], ['B', 'H', 'T', width], heads, `${id}Split permuted by axes [0,2,1,3]; every copied source/destination offset is traced.`),
  ] };
}

export function projectHeads(s: Record<string, number>, trace: HeadTrace) {
  const { B, T, H, Dk, Dv } = s;
  trace.add('setup', 'Validate every scalar slot, then select active dimensions', 'D=2; X[B,T,2]; WQ,WK[2,H*Dk]; WV[2,H*Dv]',
    'All inactive fields remain finite and bounded. Parameter names identify input d, head h and feature f, so changing width never relabels a head’s weights.',
    s, { B, T, D: 2, H, Dk, Dv });
  const X: number[] = [], WQ: number[] = [], WK: number[] = [], WV: number[] = [];
  for (let b = 0; b < B; b++) for (let t = 0; t < T; t++) for (let d = 0; d < 2; d++) X.push(s[`x${b}${t}${d}`]);
  for (let d = 0; d < 2; d++) for (let h = 0; h < H; h++) {
    for (let f = 0; f < Dk; f++) { WQ.push(s[`wq${d}${h}${f}`]); WK.push(s[`wk${d}${h}${f}`]); }
    for (let f = 0; f < Dv; f++) WV.push(s[`wv${d}${h}${f}`]);
  }
  const QConcat: number[] = [], KConcat: number[] = [], VConcat: number[] = [];
  for (const [id, weights, F, target] of [['Q', WQ, Dk, QConcat], ['K', WK, Dk, KConcat], ['V', WV, Dv, VConcat]] as const) {
    for (let b = 0; b < B; b++) for (let t = 0; t < T; t++) for (let h = 0; h < H; h++) for (let f = 0; f < F; f++) {
      const x0 = X[(b * T + t) * 2], x1 = X[(b * T + t) * 2 + 1];
      const w0 = weights[h * F + f], w1 = weights[H * F + h * F + f];
      const product0 = finite(x0 * w0, `${id} first projection product`), product1 = finite(x1 * w1, `${id} second projection product`);
      const value = finite(product0 + product1, `${id} projection coordinate`); target.push(value);
      trace.add(`project_${id}_${b}_${t}_${h}_${f}`, `${id}[${b},${t},head ${h},feature ${f}]: both input contributions`, 'product0=x0*w0; product1=x1*w1; value=product0+product1',
        'One token row times the packed column h*F+f, keeping both input-feature rows. Weights are hand-set; no bias, activation or learning is hidden.',
        { b, t, h, f, x0, x1, w0, w1 }, { product0, product1, value });
    }
  }
  const q = splitHeads('Q', QConcat, B, T, H, Dk, H * Dk, trace);
  const k = splitHeads('K', KConcat, B, T, H, Dk, H * Dk, trace);
  const v = splitHeads('V', VConcat, B, T, H, Dv, H * Dv, trace);
  const aliases: Record<string, number> = {};
  for (const [id, values, F] of [['q', q.heads, Dk], ['k', k.heads, Dk], ['v', v.heads, Dv]] as const)
    for (let b = 0; b < B; b++) for (let h = 0; h < H; h++) for (let t = 0; t < T; t++) for (let f = 0; f < F; f++)
      aliases[`${id}${b}${h}${t}${f}`] = values[((b * H + h) * T + t) * F + f];
  return { X, WQ, WK, WV, QConcat, KConcat, VConcat, QSplit: q.split, QHeads: q.heads, KSplit: k.split, KHeads: k.heads, VSplit: v.split, VHeads: v.heads, aliases, tensors: [
    tensor('X', [B, T, 2], ['B', 'T', 'D'], X, 'Active token rows; D=2 input features always retained.'),
    tensor('WQ', [2, H * Dk], ['D', 'QueryFeature'], WQ, 'Query columns packed by h*Dk+f from wq{d}{h}{f}.'),
    tensor('WK', [2, H * Dk], ['D', 'KeyFeature'], WK, 'Key columns packed by h*Dk+f from wk{d}{h}{f}.'),
    tensor('WV', [2, H * Dv], ['D', 'ValueFeature'], WV, 'Value columns packed by h*Dv+f from wv{d}{h}{f}.'),
    tensor('QConcat', [B, T, H * Dk], ['B', 'T', 'QueryFeature'], QConcat, 'XWQ; each packed coordinate has two products and one sum.'),
    tensor('KConcat', [B, T, H * Dk], ['B', 'T', 'KeyFeature'], KConcat, 'XWK; each packed coordinate has two products and one sum.'),
    tensor('VConcat', [B, T, H * Dv], ['B', 'T', 'ValueFeature'], VConcat, 'XWV; values are projected separately from queries and keys.'),
    ...q.tensors, ...k.tensors, ...v.tensors,
  ] };
}

export function attendHeads(s: Record<string, number>, projected: ReturnType<typeof projectHeads>, trace: HeadTrace) {
  const { B, T, H, Dk, Dv } = s, divisor = finite(Math.sqrt(Dk), 'sqrt(Dk)');
  const raw: number[] = [], scores: number[] = [], allowedValues: number[] = [], logits: number[] = [], probabilities: number[] = [], OHeads: number[] = [];
  const aliases: Record<string, number> = {};
  for (let b = 0; b < B; b++) for (let h = 0; h < H; h++) for (let i = 0; i < T; i++) for (let j = 0; j < T; j++) {
    const q0 = projected.QHeads[((b * H + h) * T + i) * Dk], k0 = projected.KHeads[((b * H + h) * T + j) * Dk];
    const inputs: Record<string, number> = { b, h, i, j, Dk, divisor, q0, k0 };
    const products: Record<string, number> = { product0: finite(q0 * k0, 'first score product') };
    let dot = products.product0;
    if (Dk === 2) {
      inputs.q1 = projected.QHeads[((b * H + h) * T + i) * Dk + 1];
      inputs.k1 = projected.KHeads[((b * H + h) * T + j) * Dk + 1];
      products.product1 = finite(inputs.q1 * inputs.k1, 'second score product');
      dot = finite(products.product0 + products.product1, 'raw score');
    }
    const scaled = finite(dot / divisor, 'scaled score'); raw.push(dot); scores.push(scaled);
    aliases[`raw${b}${h}${i}${j}`] = dot; aliases[`score${b}${h}${i}${j}`] = scaled;
    trace.add(`score_${b}_${h}_${i}_${j}`, `Batch ${b}, head ${h}: query ${i} against key ${j}`, Dk === 1 ? 'product0=q0*k0; raw=product0; score=raw/sqrt(Dk)' : 'product0=q0*k0; product1=q1*k1; raw=product0+product1; score=raw/sqrt(Dk)',
      'Matching features are multiplied inside this batch and head only. Dk, not H or T or Dv, supplies the scaling width. Signed scores are not probabilities.',
      inputs, { ...products, raw: dot, score: scaled });
  }
  const causal = s.mode === 1 || s.mode === 3, padding = s.mode === 2 || s.mode === 3;
  for (let b = 0; b < B; b++) for (let h = 0; h < H; h++) for (let i = 0; i < T; i++) {
    const allowed: boolean[] = [], rowLogits: number[] = [], inputs: Record<string, number> = { b, h, i, mode: s.mode, shift: s.shift };
    for (let j = 0; j < T; j++) {
      const score = scores[((b * H + h) * T + i) * T + j]; inputs[`score${j}`] = score;
      allowed.push((!causal || j <= i) && (!padding || s[`valid${j}`] === 1));
      rowLogits.push(finite(score + s.shift, 'score plus common shift'));
    }
    for (let j = 0; j < T; j++) inputs[`allowed${j}`] = allowed[j] ? 1 : 0;
    if (!allowed.some(Boolean)) throw new NumericalFault('FULLY_MASKED_ROW', `Batch ${b}, head ${h}, query ${i} has no allowed keys; the entire result is unavailable.`);
    const row = stableSoftmax(rowLogits, allowed), values: Record<string, number> = { max: row.max, denominator: row.denominator };
    for (let j = 0; j < T; j++) if (allowed[j]) values[`shifted${j}`] = finite(rowLogits[j] - row.max, 'allowed shifted logit');
    for (let j = 0; j < T; j++) values[`term${j}`] = row.terms[j];
    for (let j = 0; j < T; j++) {
      const p = finite(row.probabilities[j], 'head probability'); values[`p${j}`] = p; aliases[`p${b}${h}${i}${j}`] = p;
      allowedValues.push(allowed[j] ? 1 : 0); logits.push(rowLogits[j]); probabilities.push(p);
    }
    trace.add(`row_${b}_${h}_${i}`, `Batch ${b}, head ${h}, query ${i}: key-axis stable softmax`, 'logit_j=score_j+shift; max=max(allowed logits); term_j=allowed_j?exp(logit_j-max):0; denominator=sum_j term_j; p_j=term_j/denominator',
      'Each head has its own probabilities. Key validity is shared across batches and heads; queries remain. Forbidden terms are exactly zero, without an infinity sentinel or invented shifted value. Allowed terms can underflow; a large common shift can change low bits.',
      inputs, values);
  }
  for (let b = 0; b < B; b++) for (let h = 0; h < H; h++) for (let i = 0; i < T; i++) for (let f = 0; f < Dv; f++) {
    const inputs: Record<string, number> = { b, h, i, f }, products: Record<string, number> = {}, running: Record<string, number> = {};
    let value = 0;
    for (let j = 0; j < T; j++) {
      const p = probabilities[((b * H + h) * T + i) * T + j], v = projected.VHeads[((b * H + h) * T + j) * Dv + f];
      inputs[`p${j}`] = p; inputs[`v${j}`] = v;
      products[`product${j}`] = finite(p * v, 'head value product');
      value = finite(value + products[`product${j}`], 'head value running sum'); running[`running${j}`] = value;
    }
    OHeads.push(value); aliases[`oh${b}${h}${i}${f}`] = value;
    trace.add(`head_mix_${b}_${h}_${i}_${f}`, `OHeads[${b},${h},${i},${f}]: this head’s weighted values`, 'product_j=p_j*v_j; running starts at 0; running_j=previous+product_j; value=last running sum',
      'Use the real probability row and values in the same head and batch. Compute each product, then immediately accumulate in ascending key order, including actual zero times V for forbidden keys. No averaging across heads or extra division.',
      inputs, { ...products, ...running, value });
  }
  const shape = [B, H, T, T], axes = ['B', 'H', 'Query', 'Key'];
  const mask = tensor('allowed', shape, axes, allowedValues, 'Causal and/or valid-key mask; shared validity across B and H; every query retained.');
  mask.values = allowedValues.map(value => value === 1); mask.dtype = 'bool';
  return { raw, scores, allowed: mask.values as boolean[], logits, probabilities, OHeads, aliases, tensors: [
    tensor('raw', shape, axes, raw, 'Separate QHeads KHeads transpose products within every batch and head.'),
    tensor('scores', shape, axes, scores, 'raw/sqrt(Dk); the two-product order matches IV25 for H1,Dk2.'),
    mask,
    tensor('logits', shape, axes, logits, 'Finite score+shift, including forbidden cells; mask applied separately.'),
    tensor('probabilities', shape, axes, probabilities, 'Stable allowed-key softmax for each B/H/query independently; forbidden probabilities exactly zero.'),
    tensor('OHeads', [B, H, T, Dv], ['B', 'H', 'Query', 'Dv'], OHeads, 'Actual per-head P times VHeads; every product and running sum is traced.'),
  ] };
}

export function joinHeads(s: Record<string, number>, attended: ReturnType<typeof attendHeads>, trace: HeadTrace) {
  const { B, T, H, Dv } = s, C: number[] = [], WO: number[] = [], Y: number[] = [], aliases: Record<string, number> = {};
  for (let b = 0; b < B; b++) for (let t = 0; t < T; t++) for (let h = 0; h < H; h++) for (let f = 0; f < Dv; f++) {
    const concatFeature = h * Dv + f, sourceOffset = ((b * H + h) * T + t) * Dv + f;
    const destinationOffset = (b * T + t) * (H * Dv) + concatFeature, sourceValue = attended.OHeads[sourceOffset];
    C.push(sourceValue); aliases[`c${b}${t}${concatFeature}`] = sourceValue;
    trace.add(`concat_${b}_${t}_${h}_${f}`, `Join head ${h}, feature ${f} into C[${b},${t},${concatFeature}]`, 'C[b,t,h*Dv+f]=OHeads[b,h,t,f]',
      'Copy one actual head output unchanged. Concatenate in head order then within-head feature order; never average heads or mix batches.',
      { b, t, h, f, concatFeature, sourceOffset, destinationOffset, sourceValue }, { value: sourceValue });
  }
  for (let h = 0; h < H; h++) for (let f = 0; f < Dv; f++) for (let d = 0; d < 2; d++) WO.push(s[`wo${h}${f}${d}`]);
  for (let b = 0; b < B; b++) for (let t = 0; t < T; t++) for (let d = 0; d < 2; d++) {
    const inputs: Record<string, number> = { b, t, d }, products: Record<string, number> = {}, running: Record<string, number> = {};
    let value = 0;
    for (let c = 0; c < H * Dv; c++) {
      inputs[`c${c}`] = C[(b * T + t) * (H * Dv) + c]; inputs[`w${c}`] = WO[c * 2 + d];
      products[`product${c}`] = finite(inputs[`c${c}`] * inputs[`w${c}`], 'output projection product');
      value = finite(value + products[`product${c}`], 'output projection running sum'); running[`running${c}`] = value;
    }
    Y.push(value); aliases[`y${b}${t}${d}`] = value;
    trace.add(`output_${b}_${t}_${d}`, `Y[${b},${t},${d}]: explicit output projection`, 'product_c=C_c*WO[c,d]; running starts at 0; running_c=previous+product_c; Y=last running sum',
      'WO rows preserve named head/feature identity when Dv changes. Every joined feature contributes one recorded product and running sum. Y may be signed; no output softmax, bias, residual, dropout or normalization is added.',
      inputs, { ...products, ...running, value });
  }
  return { C, WO, Y, aliases, tensors: [
    tensor('C', [B, T, H * Dv], ['B', 'T', 'JoinedValue'], C, 'OHeads permuted to token-major order then joined by c=h*Dv+f; values unchanged.'),
    tensor('WO', [H * Dv, 2], ['JoinedValue', 'D'], WO, 'wo{h}{f}{d} packed in h,f,d order, preserving parameter identity.'),
    tensor('Y', [B, T, 2], ['B', 'T', 'D'], Y, 'Y=C WO, summing products in ascending joined-feature order from zero; no normalization.'),
  ] };
}
