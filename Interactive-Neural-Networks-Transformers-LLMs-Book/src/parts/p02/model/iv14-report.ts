import { finite, NumericalFault, type NumericalResult } from '../../../platform/numerics';
import { DEFAULT_IV14, deriveIV14 } from './iv14';

export const IV14_REPORT_MAX_BYTES = 64 * 1024;
export const IV14_REPORT_SCHEMA = 'book-iv-autograd-v1';
export const IV14_REPORT_MODEL = 'IV09-two-neuron-relu-half-square';
// A budget for conditioned toy dot products, not a universal gradient certificate.
export const IV14_REPORT_ATOL = 128 * Number.EPSILON;
export const IV14_REPORT_RTOL = 128 * Number.EPSILON;
export interface IV14Report {
  schema: typeof IV14_REPORT_SCHEMA;
  model: typeof IV14_REPORT_MODEL;
  dtype: 'float64';
  backwardPasses: 1;
  producer: { library: 'torch'; version: string };
  inputs: Record<string, number>;
  loss: number;
  prediction: number;
  gradients: { x: number[]; W: number[][]; b: number[]; v: number[]; c: number };
}
export interface IV14Comparison {
  name: string; manual: number; imported: number; residual: number; budget: number; agrees: boolean;
}
function object(value: unknown, keys: string[], label: string): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value) || Object.getPrototypeOf(value) !== Object.prototype)
    throw new NumericalFault('INVALID_INPUT', `${label} must be a plain JSON object.`);
  const record = value as Record<string, unknown>;
  if (Object.keys(record).length !== keys.length || keys.some(key => !Object.hasOwn(record, key)))
    throw new NumericalFault('SHAPE_MISMATCH', `${label} must contain exactly: ${keys.join(', ')}.`);
  return record;
}
function number(value: unknown, label: string): number {
  if (typeof value !== 'number') throw new NumericalFault('NONFINITE', `${label} must be a finite real JSON number.`);
  return finite(value, label);
}
function pair(value: unknown, label: string): number[] {
  if (!Array.isArray(value) || value.length !== 2 || Object.keys(value).length !== 2 || !Object.hasOwn(value, 0) || !Object.hasOwn(value, 1))
    throw new NumericalFault('SHAPE_MISMATCH', `${label} must be a dense two-number array.`);
  return [number(value[0], `${label}[0]`), number(value[1], `${label}[1]`)];
}
/** Throws a corrective NumericalFault; imported metadata is a claim, never execution evidence. */
export function parseIV14Report(text: string, state: Record<string, number>): IV14Report {
  if (typeof text !== 'string' || new TextEncoder().encode(text).byteLength > IV14_REPORT_MAX_BYTES)
    throw new NumericalFault('UNSUPPORTED_SIZE', 'Choose a UTF-8 JSON report no larger than 64 KiB.');
  const manual = deriveIV14(state);
  if (manual.status !== 'defined') throw new NumericalFault('INVALID_INPUT', 'Repair the current manual inputs before importing a report.');
  let parsed: unknown;
  try { parsed = JSON.parse(text); }
  catch { throw new NumericalFault('INVALID_INPUT', 'The file is not complete JSON. Export a fresh complete report.'); }
  const root = object(parsed, ['schema', 'model', 'dtype', 'backwardPasses', 'producer', 'inputs', 'loss', 'prediction', 'gradients'], 'Report');
  if (root.schema !== IV14_REPORT_SCHEMA || root.model !== IV14_REPORT_MODEL || root.dtype !== 'float64' || root.backwardPasses !== 1)
    throw new NumericalFault('INVALID_INPUT', 'Use book-iv-autograd-v1, the IV09 model, float64 and exactly one backward pass.');
  const producer = object(root.producer, ['library', 'version'], 'producer');
  if (producer.library !== 'torch' || typeof producer.version !== 'string' || !producer.version.trim())
    throw new NumericalFault('INVALID_INPUT', 'Producer must claim library torch and a nonempty actual version string.');
  const inputs = object(root.inputs, Object.keys(DEFAULT_IV14), 'inputs');
  const copiedInputs: Record<string, number> = {};
  for (const key of Object.keys(DEFAULT_IV14)) {
    const value = number(inputs[key], `inputs.${key}`);
    if (value !== state[key]) throw new NumericalFault('INVALID_INPUT', `Stale or mismatched report: inputs.${key} differs. Restore the exact inputs or export a new report.`);
    copiedInputs[key] = value;
  }
  const g = object(root.gradients, ['x', 'W', 'b', 'v', 'c'], 'gradients');
  if (!Array.isArray(g.W) || g.W.length !== 2 || Object.keys(g.W).length !== 2 || !Object.hasOwn(g.W, 0) || !Object.hasOwn(g.W, 1))
    throw new NumericalFault('SHAPE_MISMATCH', 'gradients.W must contain two dense rows of two numbers.');
  return {
    schema: IV14_REPORT_SCHEMA, model: IV14_REPORT_MODEL, dtype: 'float64', backwardPasses: 1,
    producer: { library: 'torch', version: producer.version }, inputs: copiedInputs,
    loss: number(root.loss, 'loss'), prediction: number(root.prediction, 'prediction'),
    gradients: { x: pair(g.x, 'gradients.x'), W: [pair(g.W[0], 'gradients.W[0]'), pair(g.W[1], 'gradients.W[1]')], b: pair(g.b, 'gradients.b'), v: pair(g.v, 'gradients.v'), c: number(g.c, 'gradients.c') },
  };
}
export function compareIV14Report(report: IV14Report, manual: NumericalResult): IV14Comparison[] {
  if (manual.status !== 'defined') throw new NumericalFault('INVALID_INPUT', 'No defined manual result is available for comparison.');
  for (const key of Object.keys(DEFAULT_IV14)) if (report.inputs[key] !== manual.outputs[key])
    throw new NumericalFault('INVALID_INPUT', 'The report is stale for this manual result. Import again for the displayed inputs.');
  const o = manual.outputs, g = report.gradients;
  const entries: [string, number, number][] = [
    ['prediction', o.prediction, report.prediction], ['loss', o.loss, report.loss],
    ['x[0]', o.dX0, g.x[0]], ['x[1]', o.dX1, g.x[1]],
    ['W[0,0]', o.dW00, g.W[0][0]], ['W[0,1]', o.dW01, g.W[0][1]],
    ['W[1,0]', o.dW10, g.W[1][0]], ['W[1,1]', o.dW11, g.W[1][1]],
    ['b[0]', o.dB0, g.b[0]], ['b[1]', o.dB1, g.b[1]],
    ['v[0]', o.dV0, g.v[0]], ['v[1]', o.dV1, g.v[1]], ['c', o.dC, g.c],
  ];
  return entries.map(([name, expected, imported]) => {
    finite(expected, name); finite(imported, name);
    const residual = Math.abs(imported - expected);
    const budget = expected === 0 ? 0 : IV14_REPORT_ATOL + IV14_REPORT_RTOL * Math.max(Math.abs(expected), Math.abs(imported));
    // Extreme finite claims may overflow the subtraction; Infinity is a visible mismatch.
    return { name, manual: expected, imported, residual, budget, agrees: expected === 0 ? imported === 0 : Number.isFinite(residual) && residual <= budget };
  });
}
