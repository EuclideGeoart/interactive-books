// SOURCE ONLY — imports, actual captures, authority calls and all assertions UNRUN.
import { expect, it } from 'vitest';
import { resolve } from 'node:path';
import { ROOT, python } from '../p13/a_support';
import { transport } from '../p13/float_support';
import { DEFAULT_IV63, deriveIV63 } from '../../../src/parts/p15/model/iv63';
import { exercisesIV63, iv63Controls } from '../../../src/parts/p15/IV63Lab';

const ids = ['iv63-zero-point-vocabulary', 'iv63-default-half-code-output', 'iv63-clip-three-error-references',
  'iv63-cancellation-counterexample', 'iv63-current-whole-output-error'];
function saved(state: any): any {
  const record: any = deriveIV63(state);
  const report = JSON.parse(python([resolve(ROOT, 'oracle/p15/iv63_exact.py'), '--verify', '-'], transport({ state, record })));
  expect(report).toEqual({ status: 'verified', chapter: 'IV-63', scope: 'complete-ordered-public-record',
    frames: record.steps.length, tensors: record.tensors.length,
    outputs: Object.keys(record.outputs).length, texts: Object.keys(record.texts).length });
  expect(Object.keys(report)).toEqual(['status', 'chapter', 'scope', 'frames', 'tensors', 'outputs', 'texts']);
  return record;
}
it('exposes exact raw12 controls with two finite choice alphabets and ten continuous fields — UNRUN', () => {
  expect(iv63Controls.map(c => c.key)).toEqual(['bits', 'mode', 'clip', 'w00', 'w01', 'w10', 'w11', 'w20', 'w21', 'x0', 'x1', 'x2']);
  expect(iv63Controls[0].choices?.map(c => c.value)).toEqual([2, 3, 4, 8]);
  expect(iv63Controls[1].choices?.map(c => c.value)).toEqual([0, 1]);
  expect(iv63Controls.filter(c => c.choices)).toHaveLength(2);
  expect(iv63Controls[2]).toMatchObject({ key: 'clip', min: 0.25, max: 4 });
  for (const control of iv63Controls.slice(3)) {
    expect(control.min).toBe(-4); expect(control.max).toBe(4); expect(control.step).toBeUndefined();
    expect(control.label).toContain('-0');
  }
});
it('has one exact five-question set with explicit fixed premises and corrective arithmetic — UNRUN', () => {
  const record = saved(DEFAULT_IV63), q = exercisesIV63(record);
  expect(q.map(e => e.id)).toEqual(ids); expect(q.map(e => e.answer)).toEqual([1, 2, 0, 1, 2]);
  expect(q.map(e => e.options.length)).toEqual([3, 3, 3, 3, 3]);
  for (const item of q.slice(0, 4)) expect(item.prompt).toMatch(/^Fixed /);
  expect(q[0].explanation).toContain('q-z'); expect(q[1].explanation).toContain('RNE(1/2)=0');
  expect(q[1].explanation).toContain('shape [2]'); expect(q[2].explanation).toContain('9/4,0,9/4');
  expect(q[3].explanation).toContain('cancel'); expect(q[4].prompt).toContain('Current WHOLE saved root');
  expect(q[4].explanation).toContain('never the playback cursor');
}, 300_000);
it('uses all current raw12 and actual saved outputs for each live agreement/underflow/nonzero-SSE branch — UNRUN', () => {
  const tiny = 2 ** -600;
  const states = [
    { state: DEFAULT_IV63, branch: 2 },
    { state: { ...DEFAULT_IV63, mode: 1 }, branch: 0 },
    { state: { ...DEFAULT_IV63, x0: 0, x1: 0, x2: 0 }, branch: 0 },
    { state: { ...DEFAULT_IV63, w01: tiny, w11: 0, w21: 0 }, branch: 1 },
    { state: { ...DEFAULT_IV63, w00: -0, x0: -0 }, branch: 2 },
  ];
  for (const { state, branch } of states) {
    const r = saved(state), q = exercisesIV63(r), current = q[4];
    expect(q.slice(0, 4).map(e => e.answer)).toEqual([1, 2, 0, 1]); expect(current.answer).toBe(branch);
    for (const field of Object.keys(DEFAULT_IV63)) expect(current.prompt).toContain(field + '=');
    for (const name of ['original_Y', 'clipped_Y', 'reconstructed_Y', 'output_total_Summary', 'output_total_SquaredUnderflow'])
      expect(current.prompt).toContain(name);
    expect(current.prompt).toContain('independently of the selected trace step');
    expect(current.explanation).toContain('WORD identity');
    if (Object.is(state.w00, -0)) expect(current.prompt).toContain('w00=-0');
    // Fixed worksheet answers stay fixed; the live key is a branch of THIS admitted whole root.
    if (branch === 1) expect(current.options[current.answer]).toContain('underflowed');
  }
}, 300_000);
