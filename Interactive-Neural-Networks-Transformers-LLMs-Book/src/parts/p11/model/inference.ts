import { finite, NumericalFault } from '../../../platform/numerics';
import { snapshot } from '../../../platform/trace';
import { deriveIV39 } from '../../p09/model/iv39';
import type { BPERule } from '../../p09/model/bpe';
import type { DefinedTextResult } from '../../p09/model/text';
import { ALL_IDS, TINY_NUMERIC_DEFAULTS, tinyState } from '../../p10/model/tiny';

export const INFERENCE_DEFAULTS = Object.freeze({ text: 'ab', ...TINY_NUMERIC_DEFAULTS, nextID: 97 });
export function inferenceState(state: unknown): { text: string; numeric: Record<string, number>; nextID: number } {
  const names = Object.keys(INFERENCE_DEFAULTS);
  if (!state || typeof state !== 'object' || Array.isArray(state) || ![Object.prototype, null].includes(Object.getPrototypeOf(state)))
    throw new NumericalFault('INVALID_INPUT', 'Provide a plain object with exactly the named input fields.');
  const keys = Reflect.ownKeys(state);
  if (keys.length !== names.length || keys.some(key => typeof key !== 'string' || !names.includes(key)))
    throw new NumericalFault('INVALID_INPUT', 'Provide every field, including inactive parameters, and no extra or symbol fields.');
  const raw: Record<string, unknown> = {};
  for (const key of names) {
    const descriptor = Object.getOwnPropertyDescriptor(state, key);
    if (!descriptor || !Object.hasOwn(descriptor, 'value')) throw new NumericalFault('INVALID_INPUT', `${key} must be an own data field, not an accessor.`);
    raw[key] = descriptor.value;
  }
  const validated = tinyState({ text: raw.text, ...Object.fromEntries(Object.keys(TINY_NUMERIC_DEFAULTS).map(key => [key, raw[key]])) });
  const nextID = finite(raw.nextID as number, 'nextID');
  if (!Number.isInteger(nextID) || !ALL_IDS.slice(0, 3 + validated.numeric.merges).includes(nextID))
    throw new NumericalFault('INVALID_INPUT', 'nextID must be an active public ID: a97, b98, EOS512, ab256 with merges>=1, or abab257 with merges=2.');
  return { ...validated, nextID };
}
export function inferencePrompt(text: string, merges: number): { ids: number[]; rules: BPERule[]; result: DefinedTextResult } {
  if (typeof text !== 'string') throw new NumericalFault('INVALID_INPUT', 'text must be an actual string.');
  finite(merges, "merges");
  if (!Number.isInteger(merges) || merges < 0 || merges > 2) throw new NumericalFault("INVALID_INPUT", "merges must be an integer from 0 to 2.");
  if (text.length > 6) throw new NumericalFault('UNSUPPORTED_SIZE', 'text exceeds the outer 6 UTF-16-unit guard for a 6-byte prompt.');
  const result = deriveIV39({ corpus: 'abab', text, merges, eos: 0 });
  if (result.status === 'unavailable') throw new NumericalFault(result.code, result.reason);
  const values = (id: string): number[] => (result.tensors.find(record => record.id === id)?.values ?? []) as number[];
  const bytes = values('SourceBytes');
  if (bytes.length > 6) throw new NumericalFault('UNSUPPORTED_SIZE', 'The actual UTF-8 prompt exceeds 6 bytes.');
  if (bytes.some(byte => byte !== 97 && byte !== 98)) throw new NumericalFault('UNAVAILABLE', 'This toy prompt accepts raw a/b letters only; no normalization, unknown token or truncation is applied.');
  if (!bytes.length) throw new NumericalFault('UNAVAILABLE', 'An empty prompt has no observed first token to prefill.');
  const ids = values('TargetIDs');
  if (ids.length > 2) throw new NumericalFault('UNSUPPORTED_SIZE', 'The actual BPE prompt exceeds 2 tokens; change the text or merges explicitly.');
  const rules = values('RuleIDs').map((id, rank) => ({ id, left: values('RuleLeft')[rank], right: values('RuleRight')[rank], bytes: values(`Rule${id}Bytes`) }));
  return snapshot({ ids, rules, result });
}
