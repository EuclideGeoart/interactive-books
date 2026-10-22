import { finite, NumericalFault, tensor, type TensorRecord } from '../../../platform/numerics';
import { snapshot } from '../../../platform/trace';
import { evaluateTransfer, type TransferEvaluation, type TransferTrace } from './transfer';

export interface LoraState { rank: number; alpha: number; initialization: number; updates: number; eta: number }
export interface LoraEvaluation {
  base: number[]; A: number[]; B: number[]; rank: number; alpha: number; scale: number;
  product: number[]; delta: number[]; weights: number[]; readout: TransferEvaluation;
  gradientA: number[]; gradientB: number[]; tensors: TensorRecord[];
}
function invalid(reason: string): never { throw new NumericalFault('INVALID_INPUT', reason); }
function numeric(value: unknown, label: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) throw new NumericalFault('NONFINITE', `${label} must be an actual finite number.`);
  return value;
}
function ownData(value: unknown, names: readonly string[], label: string): unknown[] {
  if (!value || typeof value !== 'object' || Array.isArray(value) || ![Object.prototype, null].includes(Object.getPrototypeOf(value))) invalid(`${label} must be a plain object.`);
  const keys = Reflect.ownKeys(value);
  if (keys.length !== names.length || keys.some(key => typeof key !== 'string' || !names.includes(key))) invalid(`${label} must have exactly ${names.join(', ')} as own fields.`);
  const descriptors = names.map(key => {
    const descriptor = Object.getOwnPropertyDescriptor(value, key);
    if (!descriptor || !Object.hasOwn(descriptor, 'value')) invalid(`${label}.${key} must be an own data field, not an accessor.`);
    return descriptor;
  });
  return descriptors.map(descriptor => descriptor.value);
}
function dense(value: unknown, length: number, label: string): unknown[] {
  if (!Array.isArray(value) || Object.getPrototypeOf(value) !== Array.prototype) invalid(`${label} must be a dense ordinary array.`);
  if (Object.getOwnPropertyDescriptor(value, 'length')!.value !== length) throw new NumericalFault('SHAPE_MISMATCH', `${label} requires exactly ${length} entries.`);
  const names = Array.from({ length }, (_, i) => String(i));
  if (Reflect.ownKeys(value).some(key => key !== 'length' && (typeof key !== 'string' || !names.includes(key)))) invalid(`${label} allows only indexed data and length.`);
  const descriptors = names.map(key => {
    const descriptor = Object.getOwnPropertyDescriptor(value, key);
    if (!descriptor || !Object.hasOwn(descriptor, 'value')) invalid(`${label}[${key}] must be an own data entry, not a hole or accessor.`);
    return descriptor;
  });
  return descriptors.map(descriptor => descriptor.value);
}
function numbers(values: unknown[], label: string): number[] { return values.map((value, i) => numeric(value, `${label}[${i}]`)); }
function oneOrTwo(value: number, label: string): void { if (value !== 1 && value !== 2) invalid(`${label} must be an integer 1 or 2.`); }
function scope(prefix: string): void {
  if (typeof prefix !== 'string' || !/^[A-Za-z][A-Za-z0-9_]*$/.test(prefix)) invalid('prefix must start with an ASCII letter and contain only ASCII letters, digits or underscores.');
}
export function loraState(value: unknown): LoraState {
  const names = ['rank', 'alpha', 'initialization', 'updates', 'eta'];
  const [rank, alpha, initialization, updates, eta] = ownData(value, names, 'state').map((entry, i) => numeric(entry, names[i]));
  oneOrTwo(rank, 'rank'); oneOrTwo(alpha, 'alpha');
  if (initialization !== 0 && initialization !== 1) invalid('initialization must be numeric 0 or 1.');
  if (!Number.isInteger(updates) || updates < 0 || updates > 3) invalid('updates must be an integer from 0 to 3.');
  if (eta < 0 || eta > 2) invalid('eta must be between 0 and 2.');
  return snapshot({ rank, alpha, initialization, updates, eta });
}

export function evaluateLora(baseValue: unknown, AValue: unknown, BValue: unknown, dataValue: unknown, rankValue: unknown, alphaValue: unknown, trace: TransferTrace, prefix: string): LoraEvaluation {
  const rank = numeric(rankValue, 'rank'); oneOrTwo(rank, 'rank');
  const capturedBase = dense(baseValue, 4, 'base'), capturedA = dense(AValue, 2 * rank, 'A'), capturedB = dense(BValue, 2 * rank, 'B');
  const capturedData = dense(dataValue, 8, 'data').map((row, sample) => dense(row, 7, `data[${sample}]`));
  const base = numbers(capturedBase, 'base'), A = numbers(capturedA, 'A'), B = numbers(capturedB, 'B');
  const data = capturedData.map((row, sample) => numbers(row, `data[${sample}]`)), alpha = numeric(alphaValue, 'alpha');
  oneOrTwo(alpha, 'alpha'); scope(prefix);
  const scale = finite(alpha / rank, 'LoRA scale');
  const product: number[] = [], delta: number[] = [], weights: number[] = [], productRows: number[] = [];
  for (let coordinate = 0; coordinate < 4; coordinate++) {
    const output = Math.floor(coordinate / 2), feature = coordinate % 2;
    const inputs: Record<string, number> = { coordinate, output, feature, rank, alpha, scale, base: base[coordinate], initialSum: 0 };
    const outputs: Record<string, number> = coordinate === 0 ? { scale } : {};
    let sum = 0;
    for (let k = 0; k < rank; k++) {
      const b = B[output * rank + k], a = A[2 * k + feature], oldSum = sum;
      const term = finite(b * a, 'LoRA product term'); sum = finite(oldSum + term, 'LoRA product sum');
      inputs[`b${k}`] = b; inputs[`a${k}`] = a; outputs[`product${k}`] = term; outputs[`sum${k}`] = sum;
      productRows.push(term, oldSum, sum);
    }
    const scaled = finite(scale * sum, 'LoRA scaled product'), weight = finite(base[coordinate] + scaled, 'LoRA effective weight');
    product.push(sum); delta.push(scaled); weights.push(weight);
    outputs.product = sum; outputs.delta = scaled; outputs.weight = weight;
    trace.add(`${prefix}_materialize_${coordinate}`, 'Materialize one effective readout coordinate', 'scale=alpha/rank once before coordinate0; term_k=B[o,k]*A[k,i]; sum starts at +0 and adds term_k in increasing k; product=sum; delta=scale*product; weight=base+delta',
      'Multiply each old factor pair separately, then add in rank order from floating positive zero. Scale the completed contraction and add the frozen base entry. The readout will use this saved matrix, so no alternative factor-forward expression can change the rounding order. The base is copied, never optimized.', inputs, outputs);
  }
  const readout = evaluateTransfer(weights, data, 1, [1, 1, 1, 1], trace, `${prefix}_readout`);
  const gradientA: number[] = [], gradientB: number[] = [], rowsA: number[] = [], rowsB: number[] = [];
  for (let coordinate = 0; coordinate < 2 * rank; coordinate++) {
    const k = Math.floor(coordinate / 2), feature = coordinate % 2;
    const inputs: Record<string, number> = { coordinate, k, feature, scale, initialSum: 0 }, outputs: Record<string, number> = {};
    let sum = 0;
    for (let output = 0; output < 2; output++) {
      const b = B[output * rank + k], g = readout.mathematicalGradient[2 * output + feature], oldSum = sum;
      const term = finite(b * g, 'LoRA A gradient term'); sum = finite(oldSum + term, 'LoRA A gradient sum');
      inputs[`b${output}`] = b; inputs[`g${output}`] = g; outputs[`product${output}`] = term; outputs[`sum${output}`] = sum;
      rowsA.push(term, oldSum, sum);
    }
    const gradient = finite(scale * sum, 'LoRA A gradient'); gradientA.push(gradient); outputs.contraction = sum; outputs.gradient = gradient;
    trace.add(`${prefix}_gradientA_${coordinate}`, 'Apply the chain rule to one A coordinate', 'term_o=B[o,k]*G_W[o,i]; sum starts at +0 and adds output0 then output1; contraction=sum; gradient=scale*contraction',
      'Changing A changes the effective matrix through the same old B. Contract the two saved readout derivatives with that B column, then scale once after the sum. These are real-expression derivatives evaluated at the saved words, not derivatives of the rounding map. A zero B makes this contraction zero.', inputs, outputs);
  }
  for (let coordinate = 0; coordinate < 2 * rank; coordinate++) {
    const output = Math.floor(coordinate / rank), k = coordinate % rank;
    const inputs: Record<string, number> = { coordinate, output, k, scale, initialSum: 0 }, outputs: Record<string, number> = {};
    let sum = 0;
    for (let feature = 0; feature < 2; feature++) {
      const g = readout.mathematicalGradient[2 * output + feature], a = A[2 * k + feature], oldSum = sum;
      const term = finite(g * a, 'LoRA B gradient term'); sum = finite(oldSum + term, 'LoRA B gradient sum');
      inputs[`g${feature}`] = g; inputs[`a${feature}`] = a; outputs[`product${feature}`] = term; outputs[`sum${feature}`] = sum;
      rowsB.push(term, oldSum, sum);
    }
    const gradient = finite(scale * sum, 'LoRA B gradient'); gradientB.push(gradient); outputs.contraction = sum; outputs.gradient = gradient;
    trace.add(`${prefix}_gradientB_${coordinate}`, 'Apply the chain rule to one B coordinate', 'term_i=G_W[o,i]*A[k,i]; sum starts at +0 and adds feature0 then feature1; contraction=sum; gradient=scale*contraction',
      'Changing B changes the effective matrix through the same old A. Multiply the saved readout derivatives by that A row, add both terms, and only then apply scale. No A proposal has been made. When both old factors are zero, both factor gradients vanish even though the readout derivative can be nonzero.', inputs, outputs);
  }
  const tensors = [
    tensor(`${prefix}_Base`, [2, 2], ['Output', 'Feature'], base, 'Exact floating-word copy of the frozen base supplied to this evaluation; no base optimizer proposal.'),
    tensor(`${prefix}_A`, [rank, 2], ['Rank', 'Feature'], A, 'Detached actual old A factor in rank-major then feature order.'),
    tensor(`${prefix}_B`, [2, rank], ['Output', 'Rank'], B, 'Detached actual old B factor in output-major then rank order.'),
    tensor(`${prefix}_ProductRows`, [2, 2, rank, 3], ['Output', 'Feature', 'Rank', 'ContractionField'], productRows, 'Actual product,oldSum,sum for BA; coordinate-major, increasing rank; every accumulator starts at floating positive zero.'),
    tensor(`${prefix}_Product`, [2, 2], ['Output', 'Feature'], product, 'Actual separately rounded BA entries after their ordered contractions; no numerical rank certificate.'),
    tensor(`${prefix}_Delta`, [2, 2], ['Output', 'Feature'], delta, 'Actual scale times completed BA entries; structural exact-real rank(cBA)<=r does not certify the exact rank of these rounded words.'),
    tensor(`${prefix}_Weights`, [2, 2], ['Output', 'Feature'], weights, 'Actual base+delta entries, materialized before the unchanged IV55 ADAPT evaluation.'),
    ...readout.tensors,
    tensor(`${prefix}_GradientRowsA`, [rank, 2, 2, 3], ['Rank', 'Feature', 'Output', 'ContractionField'], rowsA, 'Actual product,oldSum,sum for B-transpose times the same saved G_W; output0 then output1; scale applied only after each contraction.'),
    tensor(`${prefix}_GradientRowsB`, [2, rank, 2, 3], ['Output', 'Rank', 'Feature', 'ContractionField'], rowsB, 'Actual product,oldSum,sum for the same saved G_W times A-transpose; feature0 then feature1; scale applied only after each contraction.'),
    tensor(`${prefix}_GradientA`, [rank, 2], ['Rank', 'Feature'], gradientA, 'Actual scale*(B-transpose G_W), computed entirely from old factors and saved materialized readout errors.'),
    tensor(`${prefix}_GradientB`, [2, rank], ['Output', 'Rank'], gradientB, 'Actual scale*(G_W A-transpose), computed entirely from the same old factors and readout errors.'),
  ];
  return snapshot({ base, A, B, rank, alpha, scale, product, delta, weights, readout, gradientA, gradientB, tensors });
}

export function loraSGD(AValue: unknown, BValue: unknown, gradientAValue: unknown, gradientBValue: unknown, rankValue: unknown, etaValue: unknown, trace: TransferTrace, prefix: string): { A: number[]; B: number[]; tensors: TensorRecord[] } {
  const rank = numeric(rankValue, 'rank'); oneOrTwo(rank, 'rank');
  const capturedA = dense(AValue, 2 * rank, 'A'), capturedB = dense(BValue, 2 * rank, 'B');
  const capturedGradientA = dense(gradientAValue, 2 * rank, 'gradientA'), capturedGradientB = dense(gradientBValue, 2 * rank, 'gradientB');
  const A = numbers(capturedA, 'A'), B = numbers(capturedB, 'B');
  const gradientA = numbers(capturedGradientA, 'gradientA'), gradientB = numbers(capturedGradientB, 'gradientB'), eta = numeric(etaValue, 'eta');
  if (eta < 0 || eta > 2) invalid('eta must be between 0 and 2.'); scope(prefix);
  const nextA: number[] = [], nextB: number[] = [], rowsA: number[] = [], rowsB: number[] = [];
  for (let factor = 0; factor < 2; factor++) {
    const name = factor === 0 ? 'A' : 'B', oldFactor = factor === 0 ? A : B, gradient = factor === 0 ? gradientA : gradientB;
    const next = factor === 0 ? nextA : nextB, rows = factor === 0 ? rowsA : rowsB;
    for (let coordinate = 0; coordinate < 2 * rank; coordinate++) {
      const old = oldFactor[coordinate], g = gradient[coordinate];
      const delta = finite(eta * g, 'LoRA SGD delta'), proposed = finite(old - delta, 'LoRA SGD proposed');
      next.push(proposed); rows.push(old, g, delta, proposed, proposed);
      trace.add(`${prefix}_${name}_${coordinate}`, 'Propose one factor coordinate from the unchanged old state', 'delta=eta*gradient; proposed=old-delta; committed=proposed at the later simultaneous factor commit',
        'All A proposals precede all B proposals, but neither factor is published until both are complete. Every multiplication and subtraction takes place even for eta positive or negative zero. W0 has no optimizer proposal; gradients are supplied from one coherent old evaluation.',
        { factor, coordinate, old, gradient: g, eta }, { delta, proposed, committed: proposed });
    }
  }
  const inputs: Record<string, number> = {}, outputs: Record<string, number> = {};
  for (let coordinate = 0; coordinate < 2 * rank; coordinate++) inputs[`oldA${coordinate}`] = A[coordinate];
  for (let coordinate = 0; coordinate < 2 * rank; coordinate++) inputs[`oldB${coordinate}`] = B[coordinate];
  for (let coordinate = 0; coordinate < 2 * rank; coordinate++) outputs[`A${coordinate}`] = nextA[coordinate];
  for (let coordinate = 0; coordinate < 2 * rank; coordinate++) outputs[`B${coordinate}`] = nextB[coordinate];
  trace.add(`${prefix}_commit`, 'Publish both complete factor proposals together', 'nextA=[all proposed A coordinates]; nextB=[all proposed B coordinates]; publish the pair simultaneously',
    'One optimizer step commits this pair. Neither gradient used an updated factor. The next stage rematerializes the effective matrix and performs a complete new evaluation. The final requested stage has diagnostics and no additional commit.', inputs, outputs);
  return snapshot({ A: nextA, B: nextB, tensors: [
    tensor(`${prefix}_UpdateA`, [rank, 2, 5], ['Rank', 'Feature', 'FactorUpdateField'], rowsA, 'Actual old,gradient,delta,proposed,committed for every A coordinate; committed copies the proposal published with all B proposals.'),
    tensor(`${prefix}_UpdateB`, [2, rank, 5], ['Output', 'Rank', 'FactorUpdateField'], rowsB, 'Actual old,gradient,delta,proposed,committed for every B coordinate; all gradients belong to the same old A/B pair.'),
  ] });
}
