import { describe, expect, it } from 'vitest';
import { spawnSync } from 'node:child_process';
import type { NumericalResult } from '../../../src/platform/numerics';
import { DEFAULT_IV32, deriveIV32 } from '../../../src/parts/p07/model/iv32';
import { DEFAULT_IV33, deriveIV33 } from '../../../src/parts/p07/model/iv33';
type Defined = Extract<NumericalResult, { status: 'defined' }>;
const numeric = (r: Defined) => JSON.parse(JSON.stringify({ outputs: r.outputs, steps: r.steps.map(s => ({ id: s.id, inputs: s.inputs, outputs: s.outputs, state: s.state })), tensors: r.tensors.map(t => ({ id: t.id, shape: t.shape, axes: t.axes, dtype: t.dtype, values: t.values, precision: t.precision })) }));
function conditioning(r: any, state: Record<string, number>) {
  const tensor = (id: string) => r.tensors.find((t: any) => t.id === id);
  const magnitude = (id: string) => Math.max(0, ...tensor(id).values.map((v: number) => Math.abs(v)));
  function columnGain(id: string) {
    const t = tensor(id), [rows, columns] = t.shape;
    return Math.max(...Array.from({ length: columns }, (_, c) => Array.from({ length: rows }, (_, row) => Math.abs(t.values[row * columns + c])).reduce((a, b) => a + b, 0)));
  }
  const n1 = Math.max(Math.abs(state.n1gamma0), Math.abs(state.n1gamma1)) / Math.sqrt(state.n1epsilon);
  const n2 = Math.max(Math.abs(state.n2gamma0), Math.abs(state.n2gamma1)) / Math.sqrt(state.n2epsilon);
  const score = Math.sqrt(state.Dk) * (columnGain('AttnWQ') * magnitude('AttnKHeads') + columnGain('AttnWK') * magnitude('AttnQHeads'));
  const attention = columnGain('AttnWO') * (columnGain('AttnWV') + .5 * state.T * magnitude('AttnVHeads') * score);
  const ffn = columnGain('W1') * columnGain('W2');
  // LN infinity gain <= max|gamma|/sqrt(epsilon); softmax row gain <=1/2;
  // ReLU is 1-Lipschitz. Extra ones retain local arithmetic/identity paths.
  const chain = (1 + n1) * (1 + attention) * (1 + n2) * (1 + ffn);
  const allowed = tensor('Attnallowed');
  const logits = tensor('Attnlogits');
  const translated = Math.max(0, ...logits.values.filter((_: number, i: number) => allowed.values[i]).map((v: number) => Math.abs(v)));
  const V = tensor('AttnVHeads'), WO = tensor('AttnWO'), [B, H, T, F] = V.shape;
  let headL1 = 0, outputL1 = 0;
  for (let b = 0; b < B; b++) {
    for (let h = 0; h < H; h++) for (let f = 0; f < F; f++) {
      let sum = 0; for (let j = 0; j < T; j++) sum += Math.abs(V.values[((b * H + h) * T + j) * F + f]);
      headL1 = Math.max(headL1, sum);
    }
    for (let d = 0; d < 2; d++) {
      let sum = 0;
      for (let h = 0; h < H; h++) for (let f = 0; f < F; f++) for (let j = 0; j < T; j++)
        sum += Math.abs(V.values[((b * H + h) * T + j) * F + f]) * Math.abs(WO.values[(h * F + f) * 2 + d]);
      outputL1 = Math.max(outputL1, sum);
    }
  }
  // Absolute deltaP uses UNWEIGHTED key-value/WO L1 sums. The actual second
  // norm's centered values bound its saved square/statistic sensitivities too.
  const n2Envelope = (1 + 8 * magnitude('N2Centered')) * (1 + 1 / Math.sqrt(state.n2epsilon))
    * (1 + Math.max(Math.abs(state.n2gamma0), Math.abs(state.n2gamma1)));
  const shiftGain = Math.max(1, T * T, headL1, outputL1) * (1 + n2Envelope)
    * (1 + columnGain('W1')) * (1 + columnGain('W2'));
  return { chain: Math.max(1, chain), translated, shiftGain };
}
function exactField(path: string, r: any) {
  if (/^outputs\.(B|T|H|Dk|Dv|M|setup_.*)$/.test(path)) return true;
  const step = path.match(/^steps\.(\d+)\.(inputs|outputs)\.(.+)$/);
  if (step) {
    const id = r.steps[Number(step[1])].id, key = step[3];
    if (id === 'setup') return true;
    if (step[2] === 'inputs' && /^(b|t|d|m|h|i|j|Dk|F|H|T|B|features|elements|feature|concatFeature|sourceOffset|destinationOffset|mode|shift|epsilon|gamma|beta|bias|w\d|allowed\d)$/.test(key)) return true;
    if (/^n1_/.test(id) && id.endsWith('_statistics')) return step[2] === 'inputs' || key !== 'denominator';
  }
  const t = path.match(/^tensors\.(\d+)\.(.+)$/);
  return !!t && (t[2].startsWith('shape.') || t[2] === 'precision' || t[2].startsWith('values.') && ['X', 'N1Gamma', 'N1Beta', 'N2Gamma', 'N2Beta', 'AttnWQ', 'AttnWK', 'AttnWV', 'AttnWO', 'W1', 'b1', 'W2', 'b2'].includes(r.tensors[Number(t[1])].id));
}
function affectedStep(id: string) { return /^(attn_(row_|head_mix_|concat_|output_)|r1_|n2_|ffn_|r2_)/.test(id); }
function shifted(path: string, r: any) {
  if (/^outputs\.(y\d|r1\d|n2\d|ff_|attn_(p\d|oh\d|c\d|y\d))/.test(path)) return true;
  const step = path.match(/^steps\.(\d+)\.(inputs|outputs)\.(.+)$/);
  if (step) return affectedStep(r.steps[Number(step[1])].id);
  if (path.startsWith('outputs.')) return r.steps.some((s: any) => affectedStep(s.id) && path.startsWith(`outputs.${s.id}_`));
  const t = path.match(/^tensors\.(\d+)\.values\./);
  return !!t && ['Attnlogits', 'Attnprobabilities', 'AttnOHeads', 'AttnC', 'AttnY', 'R1', 'N2Mean', 'N2Variance', 'N2Denominator', 'N2Centered', 'N2Normalized', 'N2', 'Z', 'Hidden', 'F', 'Y'].includes(r.tensors[Number(t[1])].id);
}
function probability(path: string, r: any) {
  if (/^outputs\.attn_p\d/.test(path) || /^outputs\.attn_row_\d_\d_\d_p\d$/.test(path)) return true;
  const step = path.match(/^steps\.(\d+)\.(inputs|outputs)\.p\d$/);
  if (step) { const id = r.steps[Number(step[1])].id; return step[2] === 'outputs' ? id.startsWith('attn_row_') : id.startsWith('attn_head_mix_'); }
  const tensor = path.match(/^tensors\.(\d+)\.values\./);
  return !!tensor && r.tensors[Number(tensor[1])].id === 'Attnprobabilities';
}
// Predeclared conditioned full-chain budget, reviewed with actual matrix/norm gains.
// This is engineering acceptance source, not a universal directed-rounding proof.
function compare(a: any, e: any, r: any, exact: boolean, shift: number, c: { chain: number; translated: number; shiftGain: number }, path = '') {
  if (typeof e === 'number') {
    expect(typeof a, path).toBe('number'); expect(Number.isFinite(a), path).toBe(true);
    if (exact || exactField(path, r) || a === e) { expect(a === e, path).toBe(true); return; }
    const isP = probability(path, r);
    if (isP && e === 0) { expect(a === 0, path).toBe(true); return; }
    const base = 8192 * Number.EPSILON, translated = shift !== 0 && shifted(path, r);
    const extra = translated ? 128 * Number.EPSILON + 8 * Number.EPSILON * (1 + c.translated) : 0;
    const budget = base * c.chain + extra * (isP ? 1 : c.shiftGain), scale = Math.max(Math.abs(a), Math.abs(e));
    if (isP && e !== 0 && Math.abs(e) < 1e-12) { expect(a !== 0, path).toBe(true); expect(Math.abs(a - e), path).toBeLessThanOrEqual(budget * Math.abs(e)); }
    else expect(Math.abs(a - e), path).toBeLessThanOrEqual(budget * Math.max(1, scale));
    return;
  }
  if (e === null || typeof e !== 'object') { expect(a, path).toBe(e); return; }
  expect(Array.isArray(a), path).toBe(Array.isArray(e)); expect(Object.keys(a), path).toEqual(Object.keys(e));
  for (const key of Object.keys(e)) compare(a[key], e[key], r, exact, shift, c, path ? `${path}.${key}` : key);
}
const cases = [
  { id: '32', initial: DEFAULT_IV32, derive: deriveIV32, patches: [{}, { B: 2, T: 1 }, { B: 2, T: 2, f100: -.5, f112: 1.5, f201: .25, fb10: -.25, fb21: .5 }, { T: 1, x000: 0, x001: 0 }, { T: 1, x000: -2, x001: 3 }] },
  { id: '33', initial: DEFAULT_IV33, derive: deriveIV33, patches: [{}, { B: 2, T: 1 }, { H: 1, Dk: 2, Dv: 2 }, { B: 2, T: 2, Dk: 2, Dv: 2, n1gamma0: .5, n1beta1: .25, n2gamma1: -.5, wq001: .5, wk110: -.5, f201: .5 }, { mode: 0 }, { mode: 2, valid2: 0 }, { mode: 3, valid1: 0 }, { shift: 10000 }, { shift: -10000 }, { mode: 3, valid0: 0 }, { n1epsilon: 0 }] },
];
describe('Part VII B complete canonical Python/TS numeric records — UNRUN', () => {
  for (const entry of cases) for (const [index, patch] of entry.patches.entries()) it(`IV-${entry.id} case ${index}`, () => {
    const state = { ...entry.initial, ...patch } as Record<string, number>, ts = entry.derive(state);
    const run = spawnSync(process.env.BOOK_PYTHON || 'python3', ['-E', `code/python/p07/iv${entry.id}.py`, JSON.stringify(state)], { encoding: 'utf8' });
    expect(run.error).toBeUndefined(); expect(run.status, run.stderr).toBe(0); const python = JSON.parse(run.stdout);
    expect(python.status).toBe(ts.status);
    if (ts.status === 'unavailable') { expect(python.code).toBe(ts.code); expect(python.reason).toBeTruthy(); return; }
    const expected = numeric(ts), exact = entry.id === '32';
    compare(numeric(python), expected, expected, exact, state.shift || 0, exact ? { chain: 1, translated: 0, shiftGain: 1 } : conditioning(expected, state));
  });
});
