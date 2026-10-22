// SOURCE ONLY — imports, computations, processes and graders are UNRUN.
import { expect, it } from 'vitest';
import { resolve } from 'node:path';
import { DEFAULT_IV60, deriveIV60 } from '../../../src/parts/p15/model/iv60';
import { exercisesIV60, iv60Controls } from '../../../src/parts/p15/IV60Lab';
import { ROOT, defined, python } from '../p13/a_support';
import { transport } from '../p13/float_support';
const authority = resolve(ROOT, 'oracle/p15/iv60_exact.py');
function current(patch: Record<string, number> = {}) {
  const state = { ...DEFAULT_IV60, ...patch }, record = defined(deriveIV60(state));
  const report = JSON.parse(python([authority, '--verify', '-'], transport({ state, record })));
  expect(report).toEqual({ status: 'verified', chapter: 'IV-60', scope: 'complete-ordered-public-record',
    frames: record.steps.length, tensors: record.tensors.length, outputs: Object.keys(record.outputs).length, texts: Object.keys(record.texts).length });
  return record;
}
it('provides exactly the complete raw17 controls with four native choices and thirteen continuous operands', () => {
  expect(iv60Controls.map(control => control.key)).toEqual(Object.keys(DEFAULT_IV60));
  expect(iv60Controls.length).toBe(17);
  expect(iv60Controls.filter(control => control.choices).map(control => control.key)).toEqual(['mode', 'key0', 'key1', 'key2']);
  expect(iv60Controls.find(control => control.key === 'mode')!.choices!.map(choice => choice.value)).toEqual([0, 1, 2]);
  for (const control of iv60Controls) {
    if (control.key.startsWith('key')) expect(control.choices!.map(choice => choice.value)).toEqual([0, 1]);
    if (control.choices) { expect(control.step).toBe(1); continue; }
    expect(control.step).toBeUndefined();
    expect([control.min, control.max]).toEqual(['q', 'k', 'v'].includes(control.key) ? [-1, 1] : [-4, 4]);
    expect(control.label).toContain(control.key); expect(control.group).toBeTruthy();
  }
  expect(iv60Controls.filter(control => !control.choices).length).toBe(13);
});
for (const mode of [0, 1, 2]) for (const key1 of [0, 1]) it(`grades the actual whole-root mode ${mode}, padding key1=${key1}, after independent admission`, () => {
  const record = current({ mode, key1 }), questions = exercisesIV60(record);
  expect(questions.map(question => question.id)).toEqual(['iv60-cross-origins', 'iv60-unequal-shapes', 'iv60-default-decoder-products', 'iv60-memory-edit-provenance', 'iv60-current-whole-root-rule']);
  expect(questions.map(question => question.answer)).toEqual([1, 2, 0, 1, mode]);
  for (const question of questions) {
    expect(question.options.length).toBe(3); expect(Number.isInteger(question.answer)).toBe(true);
    expect(question.answer).toBeGreaterThanOrEqual(0); expect(question.answer).toBeLessThan(question.options.length);
    expect(question.explanation.length).toBeGreaterThan(120);
  }
  for (const question of questions.slice(0, 4)) expect(question.prompt).toMatch(/[Dd][Ee][Ff][Aa][Uu][Ll][Tt]/);
  const live = questions[4];
  expect(live.prompt).toContain('Current WHOLE saved root'); expect(live.prompt).toContain(`mode=${mode}`);
  expect(live.prompt).toContain(`key1=${key1}`); expect(live.prompt).toContain(String(record.texts.modeName));
  expect(live.prompt).toContain(`Tq=${record.outputs.Tq}, Tk=${record.outputs.Tk}`);
  expect(live.prompt).toContain('allowed=['); expect(live.prompt).toContain('P=['); expect(live.prompt).toContain('O=[');
  expect(live.explanation).toContain('FULLY_MASKED_ROW'); expect(live.explanation).toContain('key=(0,1,1)');
  expect(live.explanation).toContain('never controls, assumed defaults, rounded values or the trace cursor');
  expect(exercisesIV60(record)).toEqual(questions);
});
it('keeps the fixed worksheets explicit while the live question follows edited saved evidence', () => {
  const record = current({ mode: 2, memory20: 2, q: -.5, v: .75, key0: 0 });
  const questions = exercisesIV60(record);
  expect(questions.map(question => question.answer)).toEqual([1, 2, 0, 1, 2]);
  expect(questions[4].prompt).toContain('memory20=2'); expect(questions[4].prompt).toContain('q=-0.5');
  expect(questions[4].prompt).toContain('key0=0'); expect(questions[4].prompt).toContain('K/V source=memory');
  expect(questions[2].options[0]).toContain('[1/2,1]');
});
