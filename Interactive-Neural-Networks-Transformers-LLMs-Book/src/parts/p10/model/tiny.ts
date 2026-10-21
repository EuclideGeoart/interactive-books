import { bounded, finite, NumericalFault, tensor, type TensorRecord } from '../../../platform/numerics';
import { snapshot } from '../../../platform/trace';
import { OUTPUT_HEAD_DEFAULTS, projectHeads, attendHeads, joinHeads } from '../../p06/model/heads';
import { componentTrace, featureNorm, sameShapeAdd, type ComponentTrace } from '../../p07/model/components';
import { feedForward } from '../../p07/model/ffn';
import { integerTensor } from '../../p09/model/text';

export const ALL_IDS = Object.freeze([97, 98, 512, 256, 257]);
export const TINY_NUMERIC_DEFAULTS = Object.freeze({
  merges: 0,
  e00: 1, e01: 0, e10: 0, e11: 1, e20: 0, e21: 0, e30: .5, e31: .5, e40: 1, e41: 1,
  u00: 1, u01: 0, u02: 0, u03: 0, u04: 0, u10: 0, u11: 1, u12: 0, u13: 0, u14: 0,
  b0: 0, b1: 0, b2: 0, b3: 0, b4: 0,
});

function ownData(state: unknown, names: string[]): Record<string, unknown> {
  if (!state || typeof state !== 'object' || Array.isArray(state) || ![Object.prototype, null].includes(Object.getPrototypeOf(state)))
    throw new NumericalFault('INVALID_INPUT', 'Provide a plain object with exactly the named data fields.');
  const keys = Reflect.ownKeys(state);
  if (keys.length !== names.length || keys.some(key => typeof key !== 'string' || !names.includes(key)))
    throw new NumericalFault('INVALID_INPUT', 'Provide every own field and no extra or symbol fields, including inactive parameters.');
  const values: Record<string, unknown> = {};
  for (const key of names) {
    const descriptor = Object.getOwnPropertyDescriptor(state, key);
    if (!descriptor || !Object.hasOwn(descriptor, 'value'))
      throw new NumericalFault('INVALID_INPUT', `${key} must be an own data field, not an accessor.`);
    values[key] = descriptor.value;
  }
  return values;
}
export function tinyParameters(state: Record<string, number>): Record<string, number> {
  const raw = ownData(state, Object.keys(TINY_NUMERIC_DEFAULTS)), result: Record<string, number> = {};
  for (const key of Object.keys(TINY_NUMERIC_DEFAULTS)) {
    const value = finite(raw[key] as number, key);
    if (key === 'merges') {
      if (!Number.isInteger(value) || value < 0 || value > 2)
        throw new NumericalFault('INVALID_INPUT', 'merges must be an integer from 0 to 2.');
      result[key] = value;
    } else result[key] = bounded(value, key[0] === 'b' ? -4 : -2, key[0] === 'b' ? 4 : 2, key);
  }
  return result;
}
export function tinyState(state: unknown): { text: string; numeric: Record<string, number> } {
  const raw = ownData(state, ['text', ...Object.keys(TINY_NUMERIC_DEFAULTS)]);
  if (typeof raw.text !== 'string') throw new NumericalFault('INVALID_INPUT', 'text must be an actual string, without coercion.');
  const numeric = Object.fromEntries(Object.keys(TINY_NUMERIC_DEFAULTS).map(key => [key, raw[key]]));
  return { text: raw.text, numeric: tinyParameters(numeric as Record<string, number>) };
}
function inputRows(inputIDs: number[], classIDs: number[]): { ids: number[]; rows: number[] } {
  if (!Array.isArray(inputIDs)) throw new NumericalFault('INVALID_INPUT', 'inputIDs must be an actual dense array.');
  if (inputIDs.length === 0) throw new NumericalFault('UNAVAILABLE', 'Numeric forward requires at least one observed input token.');
  if (inputIDs.length > 3) throw new NumericalFault('UNSUPPORTED_SIZE', 'Numeric inputIDs must contain at most 3 observed tokens.');
  const names = Array.from({ length: inputIDs.length }, (_, i) => String(i));
  if (Reflect.ownKeys(inputIDs).some(key => key !== 'length' && (typeof key !== 'string' || !names.includes(key))))
    throw new NumericalFault('INVALID_INPUT', 'inputIDs may have only dense indexed entries and length.');
  const ids: number[] = [], rows: number[] = [];
  for (let t = 0; t < inputIDs.length; t++) {
    const descriptor = Object.getOwnPropertyDescriptor(inputIDs, String(t));
    if (!descriptor || !Object.hasOwn(descriptor, 'value')) throw new NumericalFault('INVALID_INPUT', `inputIDs[${t}] must be an own data entry, not a hole or accessor.`);
    const id = descriptor.value, row = classIDs.indexOf(id);
    if (typeof id !== 'number' || !Number.isFinite(id) || !Number.isInteger(id) || row < 0) throw new NumericalFault('INVALID_INPUT', `inputIDs[${t}] must be an active public model ID.`);
    ids.push(id); rows.push(row);
  }
  return { ids, rows };
}

export interface TinyDistribution {
  logits: number[]; max: number; shifted: number[]; terms: number[]; denominator: number; logS: number; lse: number;
  probabilities: number[]; nextRow: number; nextID: number; nextProbability: number;
}
export interface TinyForward {
  T: number; V: number; classIDs: number[]; inputIDs: number[]; inputRows: number[]; rows: TinyDistribution[]; tensors: TensorRecord[];
}
function distribution(s: Record<string, number>, y: number[], t: number, classIDs: number[], trace: ComponentTrace): TinyDistribution {
  const logits: number[] = [], V = classIDs.length;
  for (let c = 0; c < V; c++) {
    const y0 = y[t * 2], y1 = y[t * 2 + 1], u0 = s[`u0${c}`], u1 = s[`u1${c}`], bias = s[`b${c}`];
    const product0 = finite(y0 * u0, 'readout product0'), product1 = finite(y1 * u1, 'readout product1');
    const sum = finite(product0 + product1, 'readout sum'), logit = finite(sum + bias, 'readout logit');
    logits.push(logit);
    trace.add(`readout_${t}_${c}`, `Readout position ${t}, class ${c}`, 'product0=y0*u0; product1=y1*u1; sum=product0+product1; logit=sum+bias',
      'Final decoder features multiply only the active class columns. Bias is added last; targets are not operands.',
      { t, c, y0, u0, y1, u1, bias }, { product0, product1, sum, logit });
  }
  const max = Math.max(...logits), maximumInputs = Object.fromEntries(logits.map((value, c) => [`z${c}`, value]));
  trace.add(`class_${t}_max`, `Position ${t}: active class maximum`, 'max=max(active logits)',
    'The maximum stabilizes exponentiation; every active class participates before the target is selected.', maximumInputs, { max });
  const shifted: number[] = [], terms: number[] = [], running: Record<string, number> = {};
  let denominator = 0;
  for (let c = 0; c < V; c++) {
    const shift = finite(logits[c] - max, 'class shifted logit'), term = finite(Math.exp(shift), 'class exponential');
    shifted.push(shift); terms.push(term);
    trace.add(`class_${t}_exp_${c}`, `Position ${t}: exponentiate class ${c}`, 'shifted=logit-max; term=exp(shifted)',
      'At least one term is exp(0)=1. No probability is clipped or rounded for this calculation.', { t, c, logit: logits[c], max }, { shifted: shift, term });
    denominator = finite(denominator + term, 'class denominator'); running[`running${c}`] = denominator;
  }
  const logS = finite(Math.log(denominator), 'class logS'), lse = finite(max + logS, 'class logsumexp');
  trace.add(`class_${t}_normalize`, `Position ${t}: class denominator and logsumexp`, 'running starts at 0; running_c=previous+term_c; S=last running; logS=ln(S); LSE=max+logS',
    'Terms accumulate left to right in compact class order. NLL later uses the factored max-minus-target form, not subtraction of a rounded LSE.',
    { ...Object.fromEntries(terms.map((value, c) => [`term${c}`, value])), max }, { ...running, denominator, logS, lse });
  const probabilities: number[] = [];
  for (let c = 0; c < V; c++) {
    const probability = finite(terms[c] / denominator, 'class probability'); probabilities.push(probability);
    trace.add(`class_${t}_probability_${c}`, `Position ${t}: normalize class ${c}`, 'probability=term/S',
      'This is the stored binary64 probability for a real active class, before display formatting.', { t, c, term: terms[c], denominator }, { probability });
  }
  let nextRow = 0;
  for (let c = 1; c < V; c++) if (logits[c] > logits[nextRow]) nextRow = c;
  const nextID = classIDs[nextRow], nextProbability = probabilities[nextRow];
  trace.add(`class_${t}_argmax`, `Position ${t}: computed-logit winner`, 'argmax computed logits; exact ties choose smallest compact class',
    'Stored probabilities can appear tied even for different computed logits. This prediction is inspected, never fed back into teacher forcing.',
    maximumInputs, { nextRow, nextID, nextProbability });
  return { logits, max, shifted, terms, denominator, logS, lse, probabilities, nextRow, nextID, nextProbability };
}

// Targets, tokenization and stopping policy belong to the wrapper, not this reusable observed-ID kernel.
export function forwardTiny(parameters: Record<string, number>, inputIDs: number[], trace: ComponentTrace): TinyForward {
  const s = tinyParameters(parameters), V = 3 + s.merges, classIDs = ALL_IDS.slice(0, V);
  const gathered = inputRows(inputIDs, classIDs), T = gathered.ids.length, X: number[] = [], ln1: number[] = [];
  const tensors: TensorRecord[] = [
    ...integerTensor('AllClassIDs', 'ModelRow', [...ALL_IDS], 'Full compact model row map: a,b,EOS,ab,abab; public IDs are not storage offsets.'),
    ...integerTensor('ClassIDs', 'Class', classIDs, 'Active prefix of the full model row map; V=3+merges.'),
    tensor('E', [5, 2], ['ModelRow', 'D'], Array.from({ length: 5 }, (_, r) => [s[`e${r}0`], s[`e${r}1`]]).flat(), 'All ten validated editable embeddings, including EOS and inactive learned pieces.'),
    tensor('U', [2, 5], ['D', 'ModelRow'], [0, 1].flatMap(d => ALL_IDS.map((_, c) => s[`u${d}${c}`])), 'All ten validated editable readout weights; only the first V columns contribute logits.'),
    tensor('Bias', [5], ['ModelRow'], ALL_IDS.map((_, c) => s[`b${c}`]), 'All five validated editable biases; inactive columns have no objective dependency.'),
    ...integerTensor('InputIDs', 'Position', gathered.ids, 'Observed public IDs supplied directly to the numeric kernel; active EOS is permitted.'),
    ...integerTensor('InputRows', 'Position', gathered.rows, 'Compact model row gathered for each observed ID; never index by public ID512.'),
  ];
  for (let t = 0; t < T; t++) {
    const inputRow = gathered.rows[t], x0 = s[`e${inputRow}0`], x1 = s[`e${inputRow}1`]; X.push(x0, x1);
    trace.add(`input_${t}`, `Gather observed token at position ${t}`, 'inputRow=compactRow(inputID); X[0,t,:]=E[inputRow,:]',
      'EOS is an ordinary available embedding row in this numeric kernel. There is no implicit stop rule or target lookup.',
      { t, inputID: gathered.ids[t] }, { inputRow, x0, x1 });
  }
  for (let t = 0; t < T; t++) ln1.push(...featureNorm('layer', `ln1_${t}`, X.slice(t * 2, t * 2 + 2), [1, 1], [0, 0], 1, trace).values);
  const xTensor = tensor('X', [1, T, 2], ['B', 'T', 'D'], X, 'Actual gathered E rows; B=1, token-major storage and D=2.'),
    ln1Tensor = tensor('LN1', [1, T, 2], ['B', 'T', 'D'], ln1, 'Per-token feature layer norm of X; population variance, gamma=(1,1), beta=(0,0), epsilon=1 inside sqrt.');
  tensors.push(xTensor, ln1Tensor);
  const hs: Record<string, number> = {
    ...OUTPUT_HEAD_DEFAULTS, B: 1, T, H: 1, Dk: 2, Dv: 2, mode: 1, shift: 0,
    wq000: 1, wq001: 0, wq100: 0, wq101: 1,
    wk000: 1, wk001: 0, wk100: 0, wk101: 1,
    wv000: 1, wv001: 0, wv100: 0, wv101: 1,
    wo000: 1, wo001: 0, wo010: 0, wo011: 1,
  };
  for (let t = 0; t < T; t++) for (let d = 0; d < 2; d++) hs[`x0${t}${d}`] = ln1[t * 2 + d];
  const headTrace: ComponentTrace = { ...trace, add: (id, label, equation, explanation, inputs, outputs) => trace.add(`heads_${id}`, label, equation, explanation, inputs, outputs) };
  const projected = projectHeads(hs, headTrace);
  tensors.push(...projected.tensors.map(record => ({ ...record, id: `Projection${record.id}`, provenance: `${record.provenance} Source is LN1; ProjectionQHeads and ProjectionKHeads are unrotated.` })));
  const angles: number[] = [], cosines: number[] = [], sines: number[] = [];
  function rotate(id: 'Q' | 'K', values: number[]): number[] {
    const rotated: number[] = [];
    for (let t = 0; t < T; t++) {
      const x0 = values[t * 2], x1 = values[t * 2 + 1], frequency = 10000 ** 0, angle = finite(t * frequency, 'RoPE angle');
      const cos = finite(Math.cos(angle), 'RoPE cosine'), sin = finite(Math.sin(angle), 'RoPE sine');
      const product0 = finite(x0 * cos, 'RoPE x0*cos'), product1 = finite(x1 * sin, 'RoPE x1*sin');
      const product2 = finite(x0 * sin, 'RoPE x0*sin'), product3 = finite(x1 * cos, 'RoPE x1*cos');
      const rotated0 = finite(product0 - product1, 'RoPE first coordinate'), rotated1 = finite(product2 + product3, 'RoPE second coordinate');
      rotated.push(rotated0, rotated1);
      if (id === 'Q') { angles.push(angle); cosines.push(cos); sines.push(sin); }
      trace.add(`rope_${id}_${t}`, `Rotate ${id} pair at absolute position ${t}`, 'frequency=10000^0; angle=t*frequency; cos=cos(angle); sin=sin(angle); rotated0=x0*cos-x1*sin; rotated1=x0*sin+x1*cos',
        'The only adjacent feature pair has frequency1 and angle t radians. Q and K rotate; V keeps its original projection. Every product and both final coordinates are saved.',
        { t, x0, x1, base: 10000, exponent: 0 }, { frequency, angle, cos, sin, product0, product1, product2, product3, rotated0, rotated1 });
    }
    return rotated;
  }
  const rotatedQ = rotate('Q', projected.QHeads), rotatedK = rotate('K', projected.KHeads);
  tensors.push(
    tensor('RotatedQHeads', [1, 1, T, 2], ['B', 'H', 'T', 'Dk'], rotatedQ, 'Actual RoPE(ProjectionQHeads) supplied as attendHeads QHeads; original projection is retained separately.'),
    tensor('RotatedKHeads', [1, 1, T, 2], ['B', 'H', 'T', 'Dk'], rotatedK, 'Actual RoPE(ProjectionKHeads) supplied as attendHeads KHeads; original projection is retained separately.'),
    tensor('RoPEAngles', [T], ['Position'], angles, 'Absolute position t times the single-pair frequency1, in radians.'),
    tensor('RoPECos', [T], ['Position'], cosines, 'Stored cos(angle) used in the Q pair rotation; K uses the same angle.'),
    tensor('RoPESin', [T], ['Position'], sines, 'Stored sin(angle) used in the Q pair rotation; K uses the same angle.'),
  );
  const attended = attendHeads(hs, { ...projected, QHeads: rotatedQ, KHeads: rotatedK }, headTrace);
  tensors.push(...attended.tensors.map(record => ({ ...record, id: `Attention${record.id}`, provenance: `${record.provenance} QHeads=RotatedQHeads; KHeads=RotatedKHeads; VHeads=ProjectionVHeads.` })));
  const joined = joinHeads(hs, attended, headTrace);
  const joinedTensors = joined.tensors.map(record => ({ ...record, id: record.id === 'Y' ? 'AttentionOutput' : `Attention${record.id}`, provenance: `${record.provenance} Source is AttentionOHeads; active WO is explicitly identity2.` }));
  tensors.push(...joinedTensors);
  const attentionOutput = joinedTensors[joinedTensors.length - 1], r1 = sameShapeAdd('R1', xTensor, attentionOutput);
  for (let t = 0; t < T; t++) for (let d = 0; d < 2; d++) trace.add(`residual1_${t}_${d}`, `First residual position ${t}, feature ${d}`, 'value=X+AttentionOutput',
    'Add identical named [B,T,D] shapes without broadcasting. The shortcut carries the original embedding.', { t, d, left: X[t * 2 + d], right: joined.Y[t * 2 + d] }, { value: r1.values[t * 2 + d] as number });
  const ln2: number[] = [];
  for (let t = 0; t < T; t++) ln2.push(...featureNorm('layer', `ln2_${t}`, (r1.values as number[]).slice(t * 2, t * 2 + 2), [1, 1], [0, 0], 1, trace).values);
  const ln2Tensor = tensor('LN2', [1, T, 2], ['B', 'T', 'D'], ln2, 'Per-token feature layer norm of R1; population variance, gamma=(1,1), beta=(0,0), epsilon=1 inside sqrt.');
  tensors.push(r1, ln2Tensor);
  const fs = { B: 1, T, f100: 1, f101: 0, f102: 0, f110: 0, f111: 1, f112: 0, fb10: 0, fb11: 0, fb12: 0,
    f200: 1, f201: 0, f210: 0, f211: 1, f220: 0, f221: 0, fb20: 0, fb21: 0 };
  const ffn = feedForward(fs, ln2Tensor, trace, 'ffn'); tensors.push(...ffn.tensors);
  const yTensor = sameShapeAdd('Y', r1, ffn.output), y = yTensor.values as number[];
  for (let t = 0; t < T; t++) for (let d = 0; d < 2; d++) trace.add(`residual2_${t}_${d}`, `Second residual position ${t}, feature ${d}`, 'value=R1+F',
    'The FFN applies to each token separately; the real third hidden coordinate is computed with zero weights.',
    { t, d, left: r1.values[t * 2 + d] as number, right: ffn.output.values[t * 2 + d] as number }, { value: y[t * 2 + d] });
  tensors.push(yTensor);
  const rows: TinyDistribution[] = [];
  for (let t = 0; t < T; t++) rows.push(distribution(s, y, t, classIDs, trace));
  tensors.push(
    tensor('Logits', [T, V], ['Position', 'Class'], rows.flatMap(row => row.logits), 'Final Y times the active U prefix, then active Bias; targets are not operands.'),
    tensor('Max', [T], ['Position'], rows.map(row => row.max), 'Maximum computed active class logit at each position.'),
    tensor('Shifted', [T, V], ['Position', 'Class'], rows.flatMap(row => row.shifted), 'Computed class logit minus its saved row maximum.'),
    tensor('Terms', [T, V], ['Position', 'Class'], rows.flatMap(row => row.terms), 'Actual exp(Shifted) before left-to-right class summation.'),
    tensor('Denominator', [T], ['Position'], rows.map(row => row.denominator), 'Shifted exponential sum from zero in ascending compact class order.'),
    tensor('LogS', [T], ['Position'], rows.map(row => row.logS), 'ln(Denominator), saved for factored NLL.'),
    tensor('LSE', [T], ['Position'], rows.map(row => row.lse), 'Max+LogS; saved evidence, not subtracted from target logits to compute NLL.'),
    tensor('P', [T, V], ['Position', 'Class'], rows.flatMap(row => row.probabilities), 'Terms/Denominator for real active classes only; no inactive-class probabilities.'),
    ...integerTensor('NextRows', 'Position', rows.map(row => row.nextRow), 'Highest computed logit; exact ties keep the smallest compact class.'),
    ...integerTensor('NextIDs', 'Position', rows.map(row => row.nextID), 'Public ID mapped from each computed-logit winner.'),
    tensor('NextProbability', [T], ['Position'], rows.map(row => row.nextProbability), 'Stored class probability of the computed-logit winner; never fed back as an observed input.'),
  );
  return snapshot({ T, V, classIDs, inputIDs: gathered.ids, inputRows: gathered.rows, rows, tensors });
}
export { componentTrace as tinyTrace };
