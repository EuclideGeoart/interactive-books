import { NumericalFault } from '../../../platform/numerics';
import { snapshot } from '../../../platform/trace';
import { deriveIV39 } from '../../p09/model/iv39';
import { EOS, type DefinedTextResult, type TextState } from '../../p09/model/text';

export const PAD = 768;
export const PACKING_DEFAULTS = Object.freeze({ docA: 'ab', docB: 'ba', merges: 0, blockSize: 6, isolate: 1, m0: 1, m1: 1, m2: 1, m3: 1, m4: 1 });
export interface PackingState {
  docA: string; docB: string; merges: number; blockSize: number; isolate: number;
  m0: number; m1: number; m2: number; m3: number; m4: number;
}
function invalid(reason: string): never { throw new NumericalFault('INVALID_INPUT', reason); }
function numeric(value: unknown, key: string): asserts value is number {
  if (typeof value !== 'number' || !Number.isFinite(value)) throw new NumericalFault('NONFINITE', `${key} must be an actual finite number.`);
  if (key === 'merges') {
    if (!Number.isInteger(value) || value < 0 || value > 2) invalid('merges must be an integer from 0 to 2.');
  } else if (key === 'blockSize') {
    if (value !== 3 && value !== 6) invalid('blockSize must be 3 or 6.');
  } else if (value !== 0 && value !== 1) invalid(`${key} must be numeric 0 or 1.`);
}
export function packingState(state: TextState): PackingState {
  if (!state || typeof state !== 'object' || Array.isArray(state) || ![Object.prototype, null].includes(Object.getPrototypeOf(state)))
    invalid('state must be a plain object.');
  const keys = Object.keys(PACKING_DEFAULTS), actual = Reflect.ownKeys(state);
  if (actual.length !== keys.length || actual.some(key => typeof key !== 'string' || !keys.includes(key)))
    invalid('state must have exactly docA, docB, merges, blockSize, isolate, m0, m1, m2, m3, m4 as own fields.');
  const descriptors: PropertyDescriptor[] = [];
  for (const key of keys) {
    const descriptor = Object.getOwnPropertyDescriptor(state, key);
    if (!descriptor || !Object.hasOwn(descriptor, 'value')) invalid(`state.${key} must be an own data field, not an accessor.`);
    descriptors.push(descriptor);
  }
  const raw = Object.fromEntries(keys.map((key, i) => [key, descriptors[i].value]));
  for (const key of ['docA', 'docB']) if (typeof raw[key] !== 'string') invalid(`${key} must be an actual string, without coercion.`);
  for (const key of keys.slice(2)) numeric(raw[key], key);
  return raw as unknown as PackingState;
}
export interface PackingDocument {
  contentIDs: number[]; sequenceIDs: number[]; activeIDs: number[]; result: DefinedTextResult;
}
export function tokenizePackingDocument(text: string, merges: number, field: 'docA' | 'docB' = 'docA'): PackingDocument {
  if (field !== 'docA' && field !== 'docB') invalid('field must be docA or docB.');
  if (typeof text !== 'string') invalid(`${field} must be an actual string, without coercion.`);
  numeric(merges, 'merges');
  if (text.length > 2) throw new NumericalFault('UNSUPPORTED_SIZE', `${field}: more than 2 UTF-16 units necessarily exceeds this 2-byte field.`);
  const result = deriveIV39({ corpus: 'abab', text, merges, eos: 0 });
  if (result.status === 'unavailable') throw new NumericalFault(result.code, `${field}: ${result.reason}`);
  const bytes = result.tensors.find(record => record.id === 'SourceBytes')?.values ?? [];
  if (bytes.length > 2) throw new NumericalFault('UNSUPPORTED_SIZE', `${field}: the actual UTF-8 encoding exceeds 2 bytes; shorten this field explicitly.`);
  if (!/^[ab]*$/.test(text)) throw new NumericalFault('UNAVAILABLE', `${field}: only raw a/b letters are supported; no trimming or normalization is performed.`);
  if (!text.length) throw new NumericalFault('UNAVAILABLE', `${field}: provide a nonempty document; its first content piece is given.`);
  const contentIDs = [...result.tensors.find(record => record.id === 'TargetIDs')!.values] as number[];
  return snapshot({ contentIDs, sequenceIDs: [...contentIDs, EOS], activeIDs: [97, 98, EOS, 256, 257].slice(0, 3 + merges), result });
}
