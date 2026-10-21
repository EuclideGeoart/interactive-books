export type FaultCode = 'INVALID_INPUT' | 'SHAPE_MISMATCH' | 'NONFINITE' | 'UNSUPPORTED_SIZE' | 'FULLY_MASKED_ROW' | 'UNAVAILABLE';
export class NumericalFault extends Error {
  constructor(public code: FaultCode, message: string) { super(message); }
}
export interface TensorRecord {
  id: string; shape: number[]; axes: string[]; dtype: 'float64' | 'int32' | 'bool';
  values: (number | boolean)[]; provenance: string; precision: number;
}
export interface StepRecord {
  id: string; label: string; equation: string; explanation: string;
  inputs: Record<string, number>; outputs: Record<string, number>;
  state?: Record<string, number>;
}
export type NumericalResult =
  | { status: 'defined'; tensors: TensorRecord[]; steps: StepRecord[]; outputs: Record<string, number> }
  | { status: 'unavailable'; code: FaultCode; reason: string };
export function finite(value: number, label: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) throw new NumericalFault('NONFINITE', `${label} must be finite.`);
  return value;
}
export function bounded(value: number, min: number, max: number, label: string): number {
  finite(value, label);
  if (value < min || value > max) throw new NumericalFault('INVALID_INPUT', `${label} must be between ${min} and ${max}.`);
  return value;
}
function requireDense(values: readonly unknown[], label: string): void {
  for (let i=0;i<values.length;i++) if (!Object.hasOwn(values,i))
    throw new NumericalFault('SHAPE_MISMATCH', `${label} must be dense; index ${i} is missing.`);
}
export function tensor(id: string, shape: number[], axes: string[], values: number[], provenance: string): TensorRecord {
  if (!Array.isArray(shape) || !Array.isArray(axes) || shape.length < 1 || shape.length > 4 || shape.length !== axes.length)
    throw new NumericalFault('SHAPE_MISMATCH', `${id}: name each of 1–4 axes uniquely.`);
  requireDense(shape,`${id} dimensions`); requireDense(axes,`${id} axes`);
  if (new Set(axes).size !== axes.length || axes.some(a => typeof a !== 'string' || !a))
    throw new NumericalFault('SHAPE_MISMATCH', `${id}: each axis needs a unique name.`);
  if (shape.some(d => !Number.isInteger(d) || d < 1 || d > 64) || shape.reduce((a,b) => a*b,1) > 4096)
    throw new NumericalFault('UNSUPPORTED_SIZE', `${id}: dimensions 1–64 and at most 4096 elements required.`);
  if (!Array.isArray(values) || values.length !== shape.reduce((a,b) => a*b,1)) throw new NumericalFault('SHAPE_MISMATCH', `${id}: storage does not match dimensions.`);
  requireDense(values,`${id} values`);
  values.forEach((v,i) => finite(v, `${id}[${i}]`));
  return { id, shape: [...shape], axes: [...axes], dtype: 'float64', values: [...values], provenance, precision: 8 };
}
export function unavailable(error: unknown): Extract<NumericalResult, {status: 'unavailable'}> {
  return error instanceof NumericalFault ? { status: 'unavailable', code: error.code, reason: error.message }
    : { status: 'unavailable', code: 'UNAVAILABLE', reason: error instanceof Error ? error.message : 'The computation is unavailable.' };
}
export function sigmoid(z: number): number {
  finite(z, 'sigmoid input');
  if (z >= 0) return 1 / (1 + Math.exp(-z));
  const e = Math.exp(z); return e / (1 + e);
}
export function logsumexp(logits: readonly number[]): number {
  if (!Array.isArray(logits) || !logits.length || logits.length > 64) throw new NumericalFault('UNSUPPORTED_SIZE', 'Use 1–64 logits.');
  requireDense(logits,'logits');
  logits.forEach((x,i) => finite(x, `logit ${i}`));
  const max = Math.max(...logits);
  return finite(max + Math.log(logits.reduce((s,x) => s + Math.exp(finite(x-max,'shifted logit')),0)), 'logsumexp');
}
export function stableSoftmax(logits: readonly number[], allowed: readonly boolean[] = logits.map(() => true)) {
  if (!Array.isArray(logits) || !Array.isArray(allowed) || !logits.length || logits.length > 64 || allowed.length !== logits.length)
    throw new NumericalFault('SHAPE_MISMATCH', 'A boolean allowed mask must match 1–64 logits.');
  requireDense(logits,'logits');
  logits.forEach((x,i) => finite(x, `logit ${i}`));
  requireDense(allowed,'allowed mask');
  if (allowed.some(v => typeof v !== 'boolean')) throw new NumericalFault('INVALID_INPUT','Every mask entry must be boolean.');
  const candidates = logits.filter((_,i) => allowed[i]);
  if (!candidates.length) throw new NumericalFault('FULLY_MASKED_ROW', 'This query has no allowed keys; no probability distribution exists.');
  const max = Math.max(...candidates);
  const terms = logits.map((x,i) => allowed[i] ? Math.exp(finite(x-max,'shifted logit')) : 0);
  const denominator = finite(terms.reduce((s,x) => s+x,0), 'softmax denominator');
  return { max, terms, denominator, probabilities: terms.map(x => x/denominator) };
}
