import { bounded, finite, NumericalFault, tensor, type TensorRecord } from '../../../platform/numerics';
import { snapshot } from '../../../platform/trace';
import { componentTrace, type ComponentTrace } from '../../p07/model/components';
import { integerTensor } from '../../p09/model/text';

export const CHOICE_IDS = Object.freeze([97, 98, 512, 256, 257]);
export const CHOICE_DEFAULTS = Object.freeze({ V: 3, z0: 1, z1: 0, z2: 0, z3: 0, z4: 0 });
export function choiceState(state: unknown): Record<string, number> {
  const names = Object.keys(CHOICE_DEFAULTS);
  if (!state || typeof state !== 'object' || Array.isArray(state) || ![Object.prototype, null].includes(Object.getPrototypeOf(state)))
    throw new NumericalFault('INVALID_INPUT', 'Provide a plain object containing exactly V and z0 through z4.');
  const keys = Reflect.ownKeys(state);
  if (keys.length !== names.length || keys.some(key => typeof key !== 'string' || !names.includes(key)))
    throw new NumericalFault('INVALID_INPUT', 'Provide every raw field, including inactive logits, and no extra or symbol fields.');
  const raw: Record<string, unknown> = {};
  for (const key of names) {
    const descriptor = Object.getOwnPropertyDescriptor(state, key);
    if (!descriptor || !Object.hasOwn(descriptor, 'value')) throw new NumericalFault('INVALID_INPUT', `${key} must be an own data field.`);
    raw[key] = descriptor.value;
  }
  const result: Record<string, number> = {};
  for (const key of names) {
    const value = bounded(raw[key] as number, key === 'V' ? 3 : -40, key === 'V' ? 5 : 40, key);
    if (key === 'V' && !Number.isInteger(value)) throw new NumericalFault('INVALID_INPUT', 'V must be an integer from 3 to 5.');
    result[key] = value;
  }
  return result;
}
function dense(values: unknown, label: string): asserts values is number[] {
  if (!Array.isArray(values)) throw new NumericalFault('INVALID_INPUT', `${label} must be a dense actual array.`);
  if (Object.getPrototypeOf(values) !== Array.prototype) throw new NumericalFault("INVALID_INPUT", `${label} must have the ordinary Array prototype.`);
  if (values.length < 3 || values.length > 5) throw new NumericalFault('UNSUPPORTED_SIZE', `${label} requires 3 to 5 active entries.`);
  const names = Array.from({ length: values.length }, (_, c) => String(c));
  if (Reflect.ownKeys(values).some(key => key !== 'length' && (typeof key !== 'string' || !names.includes(key))))
    throw new NumericalFault('INVALID_INPUT', `${label} allows only indexed data and length.`);
  for (let c = 0; c < values.length; c++) {
    const descriptor = Object.getOwnPropertyDescriptor(values, String(c));
    if (!descriptor || !Object.hasOwn(descriptor, 'value')) throw new NumericalFault('INVALID_INPUT', `${label}[${c}] must be an own data entry, not a hole or accessor.`);
  }
}
export interface DirectDistribution {
  classIDs: number[]; logits: number[]; max: number; shifted: number[]; terms: number[];
  denominator: number; logS: number; lse: number; probabilities: number[];
  nextRow: number; nextID: number; nextProbability: number; tensors: TensorRecord[];
}
// Derived logits deliberately have no raw-control [-40,40] restriction.
export function directDistribution(logits: number[], classIDs: number[], trace: ComponentTrace, prefix = 'choice'): DirectDistribution {
  if (typeof prefix !== "string" || prefix.length === 0) throw new NumericalFault("INVALID_INPUT", "prefix must be an actual nonempty string.");
  dense(logits, 'logits'); dense(classIDs, 'classIDs');
  if (logits.length !== classIDs.length) throw new NumericalFault('SHAPE_MISMATCH', 'Class IDs must match the active logit count.');
  const z = logits.map((value, c) => finite(value, `logit ${c}`)), ids = classIDs.map((value, c) => finite(value, `class ID ${c}`)), V = z.length;
  for (let c = 0; c < V; c++) if (ids[c] !== CHOICE_IDS[c]) throw new NumericalFault('INVALID_INPUT', 'Class IDs must be the declared compact model prefix.');
  const maximumInputs = Object.fromEntries(z.map((value, c) => [`z${c}`, value])), max = Math.max(...z);
  trace.add(`${prefix}_max`, 'Find the maximum active computed logit', 'max=max(z0,...,z[V-1])',
    'All active computed input logits participate. The maximum stabilizes exponentiation; it is not a rounded probability.', maximumInputs, { max });
  const shifted: number[] = [], terms: number[] = [], running: Record<string, number> = {};
  let denominator = 0;
  for (let c = 0; c < V; c++) {
    const shift = finite(z[c] - max, 'shifted logit'), term = finite(Math.exp(shift), 'shifted exponential');
    shifted.push(shift); terms.push(term);
    trace.add(`${prefix}_exp_${c}`, `Exponentiate active class ${c}`, 'shifted=logit-max; term=exp(shifted)',
      'No clipping, epsilon or display rounding feeds the distribution. Underflow is retained if a derived input reaches it.',
      { c, logit: z[c], max }, { shifted: shift, term });
    denominator = finite(denominator + term, 'denominator'); running[`running${c}`] = denominator;
  }
  if (!(denominator > 0)) throw new NumericalFault('UNAVAILABLE', 'The shifted exponential denominator must be positive.');
  const logS = finite(Math.log(denominator), 'logS'), lse = finite(max + logS, 'logsumexp');
  trace.add(`${prefix}_normalize`, 'Accumulate terms and compute logsumexp', 'running starts at 0; running_c=previous+term_c; logS=ln(S); LSE=max+logS',
    'The denominator adds terms in ascending compact class order. Every actual running sum is saved.',
    { ...Object.fromEntries(terms.map((term, c) => [`term${c}`, term])), max }, { ...running, denominator, logS, lse });
  const probabilities: number[] = [];
  for (let c = 0; c < V; c++) {
    const probability = finite(terms[c] / denominator, 'probability'); probabilities.push(probability);
    trace.add(`${prefix}_probability_${c}`, `Normalize active class ${c}`, 'probability=term/S',
      'This stored binary64 probability is displayed without feeding its formatting back into arithmetic.', { c, term: terms[c], denominator }, { probability });
  }
  let nextRow = 0;
  for (let c = 1; c < V; c++) if (z[c] > z[nextRow]) nextRow = c;
  const nextID = ids[nextRow], nextProbability = probabilities[nextRow];
  trace.add(`${prefix}_argmax`, 'Choose the highest computed input logit', 'strict greater-than updates the winner; exact ties retain lowest compact index',
    'Greedy choice uses the saved logits, never argmax of rounded or stored probabilities. Compact index order differs from ascending public ID order.',
    maximumInputs, { nextRow, nextID, nextProbability });
  const tensors: TensorRecord[] = [
    ...integerTensor('ClassIDs', 'Class', ids, 'Active compact prefix [97,98,512,256,257]; public IDs are labels, not offsets.'),
    tensor('Z', [V], ['Class'], z, 'Actual finite computed input logits; no derived-input clipping.'),
    tensor('Shifted', [V], ['Class'], shifted, 'Z minus the saved active maximum.'),
    tensor('Terms', [V], ['Class'], terms, 'Actual exp(Shifted), before normalization.'),
    tensor('Denominator', [1], ['Scalar'], [denominator], 'Actual left-to-right sum of active shifted terms.'),
    tensor('LogS', [1], ['Scalar'], [logS], 'Natural logarithm of Denominator.'),
    tensor('LSE', [1], ['Scalar'], [lse], 'Saved max+LogS in binary64.'),
    tensor('P', [V], ['Class'], probabilities, 'Terms/Denominator for active classes only, without clipping or padding.'),
    ...integerTensor('NextRow', 'Decision', [nextRow], 'Lowest compact index among highest computed logits.'),
    ...integerTensor('NextID', 'Decision', [nextID], 'Public class ID gathered at NextRow.'),
    tensor('NextProbability', [1], ['Decision'], [nextProbability], 'Stored P gathered at the computed-logit winner.'),
  ];
  return snapshot({ classIDs: ids, logits: z, max, shifted, terms, denominator, logS, lse, probabilities, nextRow, nextID, nextProbability, tensors });
}
export { componentTrace as choiceTrace };
