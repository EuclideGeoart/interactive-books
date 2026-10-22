import { NumericalFault } from '../../../platform/numerics';
import { snapshot } from '../../../platform/trace';
import type { ComponentTrace } from '../../p07/model/components';
import type { OptimizerConfig, OptimizerState } from './training';

export const MAX_CHECKPOINT_TEXT = 8192;
export const CHECKPOINT_IDENTITIES = Object.freeze({
  model: 'iv53:tiny-b1-d2-h1-ffn3-default-encoder-v1',
  data: 'iv53:a,b:abab-bpe-lex-v1:merges0:eos-off+512:position0:classes97,98,512:target512:mask1:b1-v1',
  operation: 'iv53:binary64-separate-rn:class-ascending:gradient-feature-order:adam-half-eps1e-8:lcg32-highbit-eager-prefetch-v1',
});
export interface CheckpointState extends OptimizerState { rng: number; order: number[]; cursor: number; epoch: number }
const STATE_FIELDS = ['theta', 'm', 'v', 'tAdam', 'completedUpdates', 'rng', 'order', 'cursor', 'epoch'] as const;
const CONFIG_FIELDS = ['eta', 'optimizer', 'beta1', 'beta2', 'epsilon'] as const;
function invalid(reason: string): never { throw new NumericalFault('INVALID_INPUT', reason); }
function numeric(value: unknown, label: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) throw new NumericalFault('NONFINITE', `${label} must be an actual finite number.`);
  return value;
}
function ownData(value: unknown, names: readonly string[], label: string): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value) || ![Object.prototype, null].includes(Object.getPrototypeOf(value))) invalid(`${label} must be a plain object.`);
  const keys = Reflect.ownKeys(value);
  if (keys.length !== names.length || keys.some(key => typeof key !== 'string' || !names.includes(key))) invalid(`${label} must have exactly ${names.join(', ')} as own fields.`);
  const descriptors = names.map(key => {
    const descriptor = Object.getOwnPropertyDescriptor(value, key);
    if (!descriptor || !Object.hasOwn(descriptor, 'value')) invalid(`${label}.${key} must be an own data field, not an accessor.`);
    return descriptor;
  });
  return Object.fromEntries(names.map((key, i) => [key, descriptors[i].value]));
}
function dense(value: unknown, length: number, label: string): unknown[] {
  if (!Array.isArray(value) || Object.getPrototypeOf(value) !== Array.prototype) invalid(`${label} must be a dense ordinary array.`);
  if (Object.getOwnPropertyDescriptor(value, 'length')!.value !== length) invalid(`${label} requires exactly ${length} entries.`);
  const names = Array.from({ length }, (_, i) => String(i));
  if (Reflect.ownKeys(value).some(key => key !== 'length' && (typeof key !== 'string' || !names.includes(key)))) invalid(`${label} allows only indexed data and length.`);
  const descriptors = names.map(key => {
    const descriptor = Object.getOwnPropertyDescriptor(value, key);
    if (!descriptor || !Object.hasOwn(descriptor, 'value')) invalid(`${label}[${key}] must be an own data entry, not a hole or accessor.`);
    return descriptor;
  });
  return descriptors.map(descriptor => descriptor.value);
}
function configState(value: unknown): OptimizerConfig {
  const raw = ownData(value, CONFIG_FIELDS, 'config');
  const values = CONFIG_FIELDS.map(key => numeric(raw[key], `config.${key}`));
  const [eta, optimizer, beta1, beta2, epsilon] = values;
  if (eta < 0 || eta > 1) invalid('eta must be between 0 and 1.');
  if (optimizer !== 0 && optimizer !== 1) invalid('optimizer must be numeric 0 or 1.');
  if (beta1 !== .5 || beta2 !== .5 || !Object.is(epsilon, 1e-8)) invalid('IV53 requires beta1=beta2=0.5 and represented epsilon=1e-8.');
  return { eta, optimizer, beta1, beta2, epsilon };
}
export function checkpointState(value: unknown, optimizer: number, remaining = 0): CheckpointState {
  numeric(optimizer, 'optimizer'); numeric(remaining, 'remaining');
  if (optimizer !== 0 && optimizer !== 1) invalid('optimizer must be numeric 0 or 1.');
  if (!Number.isInteger(remaining) || remaining < 0 || remaining > 3) invalid('remaining must be an integer from 0 to 3.');
  const raw = ownData(value, STATE_FIELDS, 'checkpointState');
  const captured = ['theta', 'm', 'v', 'order'].map(key => dense(raw[key], key === 'order' ? 2 : 15, key));
  const [theta, m, v, order] = captured.map((entries, a) => entries.map((entry, i) => numeric(entry, `${['theta', 'm', 'v', 'order'][a]}[${i}]`)));
  const [tAdam, completedUpdates, rng, cursor, epoch] = ['tAdam', 'completedUpdates', 'rng', 'cursor', 'epoch'].map(key => numeric(raw[key], key));
  for (const [key, counter] of [['tAdam', tAdam], ['completedUpdates', completedUpdates], ['epoch', epoch]] as const)
    if (!Number.isSafeInteger(counter) || counter < 0 || counter > 3) invalid(`${key} must be an integer from 0 to 3.`);
  if (completedUpdates + remaining > 3) invalid('completedUpdates must leave room for the requested remaining updates.');
  if (v.some(entry => entry < 0)) invalid('Every second moment v must be nonnegative.');
  if (optimizer === 1 && tAdam !== completedUpdates) invalid('Fixed Adam requires tAdam=completedUpdates.');
  if ((tAdam === 0 || optimizer === 0) && (m.some(entry => entry !== 0) || v.some(entry => entry !== 0))) invalid('Zero Adam steps or SGD require zero m and v.');
  if (optimizer === 0 && tAdam !== 0) invalid('SGD requires tAdam=0.');
  if (!Number.isInteger(rng) || rng < 0 || rng > 4294967295) invalid('rng must be a uint32 integer.');
  if (!((order[0] === 0 && order[1] === 1) || (order[0] === 1 && order[1] === 0))) invalid('order must be exactly [0,1] or [1,0].');
  if (cursor !== 0 && cursor !== 1) invalid('cursor must be numeric 0 or 1.');
  if (epoch + Math.floor((cursor + remaining) / 2) > 3) invalid('epoch must leave room for the requested remaining updates.');
  // History relations are witnessed by normal transitions, never authenticated by a structural decoder.
  return snapshot({ theta, m, v, tAdam, completedUpdates, rng, order, cursor, epoch });
}
function encodeFloat(value: number) {
  const bytes = new DataView(new ArrayBuffer(8)); bytes.setFloat64(0, value, false);
  const high = bytes.getInt32(0, false), low = bytes.getInt32(4, false);
  const word = (high >>> 0).toString(16).padStart(8, '0') + (low >>> 0).toString(16).padStart(8, '0');
  return { value, high, low, word };
}
function word(value: unknown, label: string): string {
  if (typeof value !== 'string' || !/^[0-9a-f]{16}$/.test(value)) invalid(`${label} must be exactly sixteen lowercase hexadecimal digits.`);
  return value;
}
function decodeFloat(value: string, label: string) {
  const bytes = new DataView(new ArrayBuffer(8));
  bytes.setUint32(0, Number.parseInt(value.slice(0, 8), 16), false); bytes.setUint32(4, Number.parseInt(value.slice(8), 16), false);
  const high = bytes.getInt32(0, false), low = bytes.getInt32(4, false), decoded = numeric(bytes.getFloat64(0, false), label);
  return { value: decoded, high, low, word: value };
}
function configFrame(trace: ComponentTrace, phase: 'encode' | 'decode', optimizer: number, values: ReturnType<typeof encodeFloat>[]): void {
  const inputs: Record<string, number> = { optimizer }, outputs: Record<string, number> = {};
  ['eta', 'beta1', 'beta2', 'epsilon'].forEach((key, i) => {
    const entry = values[i];
    if (phase === 'encode') { inputs[key] = entry.value; outputs[`${key}High`] = entry.high; outputs[`${key}Low`] = entry.low; }
    else { inputs[`${key}High`] = entry.high; inputs[`${key}Low`] = entry.low; outputs[key] = entry.value; }
  });
  trace.add(`${phase}_config`, `${phase}: four actual config words`, phase === 'encode' ? 'setFloat64(value,bigEndian); high=getInt32(0); low=getInt32(4); word=hex32(high)||hex32(low)' : 'parse high/low hex; setUint32 halves bigEndian; value=getFloat64(0)',
    'Four genuine conversions in eta,beta1,beta2,epsilon order. Signed int32 halves are bit evidence, not overflowed unsigned tensor values.', inputs, outputs);
}
function stateFrames(trace: ComponentTrace, phase: 'encode' | 'decode', values: ReturnType<typeof encodeFloat>[][]): void {
  for (let k = 0; k < 15; k++) {
    const inputs: Record<string, number> = { k }, outputs: Record<string, number> = {};
    ['theta', 'm', 'v'].forEach((key, a) => {
      const entry = values[a][k];
      if (phase === 'encode') { inputs[key] = entry.value; outputs[`${key}High`] = entry.high; outputs[`${key}Low`] = entry.low; }
      else { inputs[`${key}High`] = entry.high; inputs[`${key}Low`] = entry.low; outputs[key] = entry.value; }
    });
    trace.add(`${phase}_parameter_${k}`, `${phase}: all three state words at parameter ${k}`, phase === 'encode' ? 'for theta,m,v: setFloat64(value,bigEndian); high=getInt32(0); low=getInt32(4); word=hex32(high)||hex32(low)' : 'for theta,m,v: parse high/low hex; setUint32 halves bigEndian; value=getFloat64(0)',
      'Three actual conversions per grouped parameter frame; all fifteen coordinates and all forty-five state values are retained, including signed zero.', inputs, outputs);
  }
}
export function encodeCheckpoint(value: unknown, config: OptimizerConfig, trace: ComponentTrace) {
  const cfg = configState(config), state = checkpointState(value, cfg.optimizer);
  const configValues = [cfg.eta, cfg.beta1, cfg.beta2, cfg.epsilon].map(encodeFloat);
  const stateValues = [state.theta, state.m, state.v].map(entries => entries.map(encodeFloat));
  configFrame(trace, 'encode', cfg.optimizer, configValues); stateFrames(trace, 'encode', stateValues);
  const configWords = configValues.map(entry => entry.word), vectors = stateValues.map(entries => entries.map(entry => entry.word));
  const text = JSON.stringify([1, CHECKPOINT_IDENTITIES.model, CHECKPOINT_IDENTITIES.data, CHECKPOINT_IDENTITIES.operation,
    [cfg.optimizer, ...configWords], ...vectors, [state.tAdam, state.completedUpdates], [state.rng, ...state.order, state.cursor, state.epoch]]);
  if (text.length > MAX_CHECKPOINT_TEXT) throw new NumericalFault('UNSUPPORTED_SIZE', 'checkpoint text exceeds 8192 UTF-16 code units.');
  return snapshot({ text, stateWords: vectors.flat(), configWords, bits: [...configValues, ...stateValues.flat()].flatMap(entry => [entry.high, entry.low]) });
}
export function decodeCheckpoint(text: unknown, config: OptimizerConfig, trace: ComponentTrace, remaining = 0) {
  if (typeof text !== 'string') invalid('checkpoint text must be an actual string.');
  if (text.length > MAX_CHECKPOINT_TEXT) throw new NumericalFault('UNSUPPORTED_SIZE', 'checkpoint text exceeds 8192 UTF-16 code units.');
  let parsed: unknown;
  try { parsed = JSON.parse(text); } catch (error) {
    if (error instanceof SyntaxError) invalid('checkpoint text must contain exactly one standard JSON value.');
    throw error;
  }
  const root = dense(parsed, 10, 'checkpoint');
  const configSlots = dense(root[4], 5, 'checkpoint.config');
  const vectors = [5, 6, 7].map(slot => dense(root[slot], 15, `checkpoint[${slot}]`));
  const counters = dense(root[8], 2, 'checkpoint.counters'), iterator = dense(root[9], 5, 'checkpoint.iterator');
  if (root[0] !== 1 || root[1] !== CHECKPOINT_IDENTITIES.model || root[2] !== CHECKPOINT_IDENTITIES.data || root[3] !== CHECKPOINT_IDENTITIES.operation) invalid('checkpoint version and compiled model/data/operation identities must match.');
  const expected = configState(config), optimizer = numeric(configSlots[0], 'checkpoint.config.optimizer');
  const configWords = configSlots.slice(1).map((value, i) => word(value, `checkpoint.config[${i + 1}]`));
  const stateWords = vectors.map((entries, a) => entries.map((value, k) => word(value, `checkpoint[${a + 5}][${k}]`)));
  const configValues = configWords.map((value, i) => decodeFloat(value, `checkpoint.config[${i + 1}]`));
  if (optimizer !== expected.optimizer || configValues.some((entry, i) => !Object.is(entry.value, [expected.eta, expected.beta1, expected.beta2, expected.epsilon][i]))) invalid('checkpoint config must match the current experiment exactly, including float bits.');
  const stateValues = stateWords.map((entries, a) => entries.map((value, k) => decodeFloat(value, `checkpoint[${a + 5}][${k}]`)));
  const state = checkpointState({ theta: stateValues[0].map(entry => entry.value), m: stateValues[1].map(entry => entry.value), v: stateValues[2].map(entry => entry.value),
    tAdam: counters[0], completedUpdates: counters[1], rng: iterator[0], order: iterator.slice(1, 3), cursor: iterator[3], epoch: iterator[4] }, expected.optimizer, remaining);
  configFrame(trace, 'decode', optimizer, configValues); stateFrames(trace, 'decode', stateValues);
  return snapshot({ state, stateWords: stateWords.flat(), configWords, bits: [...configValues, ...stateValues.flat()].flatMap(entry => [entry.high, entry.low]) });
}
