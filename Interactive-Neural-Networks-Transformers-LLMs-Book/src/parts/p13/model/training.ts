import { finite, NumericalFault } from '../../../platform/numerics';
import { snapshot } from '../../../platform/trace';
import { type ComponentTrace } from '../../p07/model/components';
import { CHOICE_IDS, directDistribution, type DirectDistribution } from '../../p11/model/choice';

export const TRAINING_DEFAULTS = Object.freeze({
  docA: 'a', docB: 'b', merges: 0, batchSize: 2,
  u00: 1, u01: 0, u02: 0, u03: 0, u04: 0, u10: 0, u11: 1, u12: 0, u13: 0, u14: 0,
  b0: 0, b1: 0, b2: 0, b3: 0, b4: 0,
  eta: .1, optimizer: 0, beta1: .9, beta2: .999, epsilon: 1e-8,
  mA0: 1, mA1: 1, mB0: 1, mB1: 1,
});
export const TRAINABLE_KEYS = Object.freeze(['u00', 'u01', 'u02', 'u03', 'u04', 'u10', 'u11', 'u12', 'u13', 'u14', 'b0', 'b1', 'b2', 'b3', 'b4']);
export type TrainingState = { docA: string; docB: string } & Record<Exclude<keyof typeof TRAINING_DEFAULTS, 'docA' | 'docB'>, number>;
export interface OptimizerConfig { eta: number; optimizer: number; beta1: number; beta2: number; epsilon: number }
export interface OptimizerState { theta: number[]; m: number[]; v: number[]; tAdam: number; completedUpdates: number }
export interface TrainingRow { y: number[]; probabilities: number[]; targetID: number; mask: number }
export interface ReadoutGradients { validTargets: number; rowGradients: number[]; dU: number[]; db: number[]; gradient: number[] }

function invalid(reason: string): never { throw new NumericalFault('INVALID_INPUT', reason); }
function ownData(value: unknown, names: readonly string[], label: string): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value) || ![Object.prototype, null].includes(Object.getPrototypeOf(value)))
    invalid(`${label} must be a plain object.`);
  const actual = Reflect.ownKeys(value);
  if (actual.length !== names.length || actual.some(key => typeof key !== 'string' || !names.includes(key)))
    invalid(`${label} must have exactly ${names.join(', ')} as own fields.`);
  const descriptors: PropertyDescriptor[] = [];
  for (const key of names) {
    const descriptor = Object.getOwnPropertyDescriptor(value, key);
    if (!descriptor || !Object.hasOwn(descriptor, 'value')) invalid(`${label}.${key} must be an own data field, not an accessor.`);
    descriptors.push(descriptor);
  }
  return Object.fromEntries(names.map((key, i) => [key, descriptors[i].value]));
}
function numeric(value: unknown, key: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) throw new NumericalFault('NONFINITE', `${key} must be an actual finite number.`);
  return value;
}
function domain(value: unknown, key: string): number {
  const n = numeric(value, key);
  if (key === 'merges') {
    if (!Number.isInteger(n) || n < 0 || n > 2) invalid('merges must be an integer from 0 to 2.');
  } else if (key === 'batchSize') {
    if (n !== 1 && n !== 2) invalid('batchSize must be 1 or 2.');
  } else if (TRAINABLE_KEYS.slice(0, 10).includes(key)) {
    if (n < -2 || n > 2) invalid(`${key} must be between -2 and 2.`);
  } else if (TRAINABLE_KEYS.slice(10).includes(key)) {
    if (n < -4 || n > 4) invalid(`${key} must be between -4 and 4.`);
  } else if (key === 'eta') {
    if (n < 0 || n > 1) invalid('eta must be between 0 and 1.');
  } else if (key === 'beta1' || key === 'beta2') {
    if (n < 0 || n >= 1) invalid(`${key} must be at least 0 and less than 1.`);
  } else if (key === 'epsilon') {
    if (n < 1e-8 || n > 1) invalid('epsilon must be between 1e-8 and 1.');
  } else if (n !== 0 && n !== 1) invalid(`${key} must be numeric 0 or 1.`);
  return n;
}
export function trainingState(state: unknown): TrainingState {
  const names = Object.keys(TRAINING_DEFAULTS), raw = ownData(state, names, 'state');
  for (const key of ['docA', 'docB']) if (typeof raw[key] !== 'string') invalid(`${key} must be an actual string, without coercion.`);
  for (const key of names.slice(2)) raw[key] = domain(raw[key], key);
  return raw as TrainingState;
}
function denseData(value: unknown, min: number, max: number, label: string): unknown[] {
  if (!Array.isArray(value) || Object.getPrototypeOf(value) !== Array.prototype) invalid(`${label} must be a dense ordinary array.`);
  const length = Object.getOwnPropertyDescriptor(value, 'length')!.value as number;
  if (length < min || length > max) throw new NumericalFault('SHAPE_MISMATCH', `${label} requires ${min === max ? min : `${min} to ${max}`} entries.`);
  const names = Array.from({ length }, (_, i) => String(i));
  if (Reflect.ownKeys(value).some(key => key !== 'length' && (typeof key !== 'string' || !names.includes(key)))) invalid(`${label} allows only indexed data and length.`);
  const descriptors: PropertyDescriptor[] = [];
  for (let i = 0; i < length; i++) {
    const descriptor = Object.getOwnPropertyDescriptor(value, String(i));
    if (!descriptor || !Object.hasOwn(descriptor, 'value')) invalid(`${label}[${i}] must be an own data entry, not a hole or accessor.`);
    descriptors.push(descriptor);
  }
  return descriptors.map(descriptor => descriptor.value);
}
function vector(value: unknown, min: number, max: number, label: string): number[] {
  return denseData(value, min, max, label).map((entry, i) => numeric(entry, `${label}[${i}]`));
}
function classes(value: unknown): number[] {
  const ids = vector(value, 3, 5, 'classIDs');
  if (ids.some((id, c) => id !== CHOICE_IDS[c])) invalid('classIDs must be the declared compact model prefix.');
  return ids;
}
function scope(prefix: string): void { if (typeof prefix !== 'string' || prefix.length === 0) invalid('prefix must be an actual nonempty string.'); }

// The caller supplies actual fixed encoder Y; finite features alone cannot certify their origin.
export function finiteReadout(y: number[], theta: number[], classIDs: number[], trace: ComponentTrace, prefix: string): DirectDistribution {
  scope(prefix);
  const features = vector(y, 2, 2, 'y'), weights = vector(theta, 15, 15, 'theta'), ids = classes(classIDs), logits: number[] = [];
  for (let c = 0; c < ids.length; c++) {
    const y0 = features[0], y1 = features[1], u0 = weights[c], u1 = weights[5 + c], bias = weights[10 + c];
    const product0 = finite(y0 * u0, 'readout product0'), product1 = finite(y1 * u1, 'readout product1');
    const sum = finite(product0 + product1, 'readout sum'), logit = finite(sum + bias, 'readout logit');
    logits.push(logit);
    trace.add(`${prefix}_readout_${c}`, `Updated readout class ${c}`, 'product0=y0*u0; product1=y1*u1; sum=product0+product1; logit=sum+bias',
      'Two fixed-feature products in feature order, then bias last. Derived finite weights have no initial-editor bounds.',
      { c, y0, u0, y1, u1, bias }, { product0, product1, sum, logit });
  }
  return directDistribution(logits, ids, trace, `${prefix}_class`);
}

// Probabilities must come from the same fixed-feature/weight/class evaluation as the objective being differentiated.
export function readoutGradients(rows: TrainingRow[], classIDs: number[], trace: ComponentTrace, prefix: string): ReadoutGradients {
  scope(prefix);
  const ids = classes(classIDs), captured = denseData(rows, 1, 4, 'rows').map((row, r) => ownData(row, ['y', 'probabilities', 'targetID', 'mask'], `rows[${r}]`));
  const checked = captured.map((row, r) => {
    const y = vector(row.y, 2, 2, `rows[${r}].y`), probabilities = vector(row.probabilities, ids.length, ids.length, `rows[${r}].probabilities`);
    const targetID = numeric(row.targetID, `rows[${r}].targetID`), mask = numeric(row.mask, `rows[${r}].mask`), targetRow = ids.indexOf(targetID);
    if (targetRow < 0) invalid(`rows[${r}].targetID must be an active class ID.`);
    if (mask !== 0 && mask !== 1) invalid(`rows[${r}].mask must be numeric 0 or 1.`);
    if (probabilities.some(p => p < 0 || p > 1) || !probabilities.some(p => p > 0)) invalid(`rows[${r}].probabilities must be nonnegative probabilities at most 1 with at least one positive entry.`);
    return { y, probabilities, targetID, targetRow, mask };
  });
  let validTargets = 0;
  const countInputs: Record<string, number> = {}, countOutputs: Record<string, number> = {};
  checked.forEach((row, r) => { countInputs[`mask${r}`] = row.mask; validTargets += row.mask; countOutputs[`running${r}`] = validTargets; });
  if (validTargets === 0) throw new NumericalFault('UNAVAILABLE', 'No selected real target has mask 1; the masked mean is undefined.');
  countOutputs.validTargets = validTargets;
  trace.add(`${prefix}_count`, 'Count included gradient rows', 'N starts at 0; running_r=previous+mask_r',
    'Only actual rows, in document then position order, contribute. This repeats the wrapper count on the supplied gradient operands.', countInputs, countOutputs);
  const rowGradients: number[] = [];
  checked.forEach((row, r) => {
    const inputs: Record<string, number> = { r, targetID: row.targetID, targetRow: row.targetRow, mask: row.mask, validTargets };
    const outputs: Record<string, number> = {};
    for (let c = 0; c < 5; c++) {
      outputs[`active${c}`] = Number(c < ids.length);
      if (c < ids.length) {
        const probability = row.probabilities[c], indicator = Number(c === row.targetRow);
        const difference = finite(probability - indicator, 'probability minus indicator'), masked = finite(row.mask * difference, 'masked difference');
        const gradient = finite(masked / validTargets, 'mean logit gradient');
        Object.assign(inputs, { [`probability${c}`]: probability, [`indicator${c}`]: indicator });
        Object.assign(outputs, { [`difference${c}`]: difference, [`masked${c}`]: masked, [`gradient${c}`]: gradient });
        rowGradients.push(gradient);
      } else { outputs[`gradient${c}`] = 0; rowGradients.push(0); }
    }
    trace.add(`${prefix}_row_${r}`, `All five logit derivatives for row ${r}`, 'active: difference=P-indicator; masked=mask*difference; gradient=masked/N; inactive: gradient=0',
      'Every active class operand and result is retained. Inactive slots have structural zero derivatives without invented probabilities.', inputs, outputs);
  });
  const gradient: number[] = [];
  for (let k = 0; k < 15; k++) {
    const c = k % 5, d = k < 10 ? Math.floor(k / 5) : -1;
    const inputs: Record<string, number> = { k, c, d, active: Number(c < ids.length) }, outputs: Record<string, number> = {};
    let running = 0;
    checked.forEach((row, r) => {
      const g = rowGradients[r * 5 + c]; inputs[`g${r}`] = g;
      if (d >= 0) {
        const feature = row.y[d], product = finite(feature * g, 'parameter gradient product'); inputs[`y${r}`] = feature;
        running = finite(running + product, 'parameter gradient sum'); outputs[`product${r}`] = product;
      } else running = finite(running + g, 'bias gradient sum');
      outputs[`running${r}`] = running;
    });
    outputs.gradient = running; gradient.push(running);
    trace.add(`${prefix}_parameter_${k}`, `Derivative ${TRAINABLE_KEYS[k]}`, d >= 0 ? 'product_r=Y[r,d]*g[r,c]; running starts at 0; running_r=previous+product_r' : 'running starts at 0; running_r=previous+g[r,c]',
      'Immediately accumulate in document then position order. All fifteen parameters remain present, including inactive structural zeros.', inputs, outputs);
  }
  return snapshot({ validTargets, rowGradients, dU: gradient.slice(0, 10), db: gradient.slice(10), gradient });
}

export function optimizerUpdate(state: OptimizerState, gradient: number[], config: OptimizerConfig, trace: ComponentTrace, prefix: string): OptimizerState {
  scope(prefix);
  const raw = ownData(state, ['theta', 'm', 'v', 'tAdam', 'completedUpdates'], 'optimizerState');
  const cfg = ownData(config, ['eta', 'optimizer', 'beta1', 'beta2', 'epsilon'], 'optimizerConfig');
  const theta = vector(raw.theta, 15, 15, 'theta'), m = vector(raw.m, 15, 15, 'm'), v = vector(raw.v, 15, 15, 'v'), g = vector(gradient, 15, 15, 'gradient');
  const tAdam = numeric(raw.tAdam, 'tAdam'), completedUpdates = numeric(raw.completedUpdates, 'completedUpdates');
  for (const [key, value] of [['tAdam', tAdam], ['completedUpdates', completedUpdates]] as const)
    if (!Number.isSafeInteger(value) || value < 0 || value >= Number.MAX_SAFE_INTEGER) invalid(`${key} must be a nonnegative safe counter with room for one update.`);
  if (tAdam > completedUpdates) invalid('tAdam cannot exceed completedUpdates.');
  if (v.some(value => value < 0)) invalid('Every second moment v must be nonnegative.');
  if (tAdam === 0 && (m.some(value => value !== 0) || v.some(value => value !== 0))) invalid('Zero Adam steps require zero m and v.');
  const eta = domain(cfg.eta, 'eta'), optimizer = domain(cfg.optimizer, 'optimizer'), beta1 = domain(cfg.beta1, 'beta1'), beta2 = domain(cfg.beta2, 'beta2'), epsilon = domain(cfg.epsilon, 'epsilon');
  if (optimizer === 0 && (tAdam !== 0 || m.some(value => value !== 0) || v.some(value => value !== 0))) invalid('SGD requires unused zero Adam moments and tAdam=0.');
  const completedNew = completedUpdates + 1, tNew = optimizer === 1 ? tAdam + 1 : 0;
  const setupInputs = { eta, optimizer, beta1, beta2, epsilon, tAdam, completedUpdates };
  const setupOutputs: Record<string, number> = { completedNew, tNew };
  let oneMinusBeta1 = 0, oneMinusBeta2 = 0, correction1 = 1, correction2 = 1;
  if (optimizer === 1) {
    oneMinusBeta1 = finite(1 - beta1, 'one minus beta1'); oneMinusBeta2 = finite(1 - beta2, 'one minus beta2');
    const power1 = finite(beta1 ** tNew, 'beta1 power'), power2 = finite(beta2 ** tNew, 'beta2 power');
    correction1 = finite(1 - power1, 'first bias correction'); correction2 = finite(1 - power2, 'second bias correction');
    if (!(correction1 > 0 && correction2 > 0)) throw new NumericalFault('UNAVAILABLE', 'Adam bias corrections must be positive.');
    Object.assign(setupOutputs, { oneMinusBeta1, oneMinusBeta2, power1, power2, correction1, correction2 });
  }
  trace.add(`${prefix}_setup`, 'Compute the common optimizer arithmetic once', optimizer === 1 ? 'completedNew=completedUpdates+1; tNew=tAdam+1; oneMinusBeta=1-beta; power=beta**tNew; correction=1-power' : 'completedNew=completedUpdates+1; tNew=0',
    'Global completed updates and Adam-only steps are distinct. Every coordinate below uses the same old state and gradient.', setupInputs, setupOutputs);
  const nextTheta: number[] = [], nextM: number[] = [], nextV: number[] = [];
  for (let k = 0; k < 15; k++) {
    const inputs: Record<string, number> = { k, theta: theta[k], gradient: g[k], eta, mOld: m[k], vOld: v[k] };
    const outputs: Record<string, number> = {}; let mNew = 0, vNew = 0, delta: number;
    if (optimizer === 1) {
      Object.assign(inputs, { beta1, beta2, oneMinusBeta1, oneMinusBeta2, correction1, correction2, epsilon, tNew });
      const mDecay = finite(beta1 * m[k], 'm decay'), mProduct = finite(oneMinusBeta1 * g[k], 'm gradient product');
      mNew = finite(mDecay + mProduct, 'new first moment');
      const square = finite(g[k] * g[k], 'gradient square'), vDecay = finite(beta2 * v[k], 'v decay'), vProduct = finite(oneMinusBeta2 * square, 'v gradient product');
      vNew = finite(vDecay + vProduct, 'new second moment');
      const mHat = finite(mNew / correction1, 'corrected first moment'), vHat = finite(vNew / correction2, 'corrected second moment');
      const root = finite(Math.sqrt(vHat), 'Adam square root'), denominator = finite(root + epsilon, 'Adam denominator');
      const normalized = finite(mHat / denominator, 'normalized Adam gradient'); delta = finite(eta * normalized, 'Adam delta');
      Object.assign(outputs, { mDecay, mProduct, mNew, square, vDecay, vProduct, vNew, mHat, vHat, root, denominator, normalized });
    } else delta = finite(eta * g[k], 'SGD delta');
    const thetaNew = finite(theta[k] - delta, 'updated parameter');
    Object.assign(outputs, { mNew, vNew, delta, thetaNew }); nextTheta.push(thetaNew); nextM.push(mNew); nextV.push(vNew);
    trace.add(`${prefix}_parameter_${k}`, `Simultaneously update ${TRAINABLE_KEYS[k]}`, optimizer === 1 ? 'mDecay=beta1*mOld; mProduct=(1-beta1)*g; mNew=mDecay+mProduct; square=g*g; vDecay=beta2*vOld; vProduct=(1-beta2)*square; vNew=vDecay+vProduct; mHat=mNew/correction1; vHat=vNew/correction2; root=sqrt(vHat); denominator=root+epsilon; normalized=mHat/denominator; delta=eta*normalized; thetaNew=theta-delta' : 'delta=eta*g; thetaNew=theta-delta; mNew=vNew=0',
      'The old arrays are never mutated. A complete new state is published only after every finite calculation succeeds; epsilon is outside sqrt.', inputs, outputs);
  }
  return snapshot({ theta: nextTheta, m: nextM, v: nextV, tAdam: tNew, completedUpdates: completedNew });
}
