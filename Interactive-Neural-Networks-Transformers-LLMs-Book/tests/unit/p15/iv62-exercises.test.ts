// SOURCE ONLY — UI/model imports, producer/authority calls, graders/assertions UNRUN.
import { describe, expect, it } from 'vitest';
import { resolve } from 'node:path';
import { iv62Controls, exercisesIV62 } from '../../../src/parts/p15/IV62Lab';
import { DEFAULT_IV62, deriveIV62 } from '../../../src/parts/p15/model/iv62';
import { ROOT, defined, python, tensor } from '../p13/a_support';
import { transport } from '../p13/float_support';
const authority = resolve(ROOT, 'oracle/p15/iv62_exact.py');
const fields = ['topK', 'capacity', 'x00', 'x01', 'x10', 'x11', 'x20', 'x21', 'r0', 'r1', 'r2', 'b0', 'b1', 'b2', 'e0', 'e1', 'e2'];
const ids = ['iv62-current-whole-routing', 'iv62-meaningful-hidden-three', 'iv62-top-one-gate', 'iv62-partial-drop-no-redistribution', 'iv62-logits-not-rounded-probabilities'];
const show = (value: number | boolean) => Object.is(value, -0) ? '-0' : String(value);
function capture(patch: Record<string, number> = {}) {
  const state = { ...DEFAULT_IV62, ...patch }, record = defined(deriveIV62(state));
  const report = JSON.parse(python([authority, '--verify', '-'], transport({ state, record })));
  expect(report).toEqual({ status: 'verified', chapter: 'IV-62', scope: 'complete-ordered-public-record',
    frames: record.steps.length, tensors: record.tensors.length,
    outputs: Object.keys(record.outputs).length, texts: Object.keys(record.texts).length });
  return record;
}

describe('IV62 actual seventeen controls and five corrective graders — SOURCE ONLY, UNRUN', () => {
  it('provides exact raw17 order, two choice menus and fifteen continuous signed operands', () => {
    expect(iv62Controls.map(control => control.key)).toEqual(fields);
    expect(iv62Controls.filter(control => control.choices).map(control => [control.key, control.choices!.map(choice => choice.value)]))
      .toEqual([['topK', [1, 2]], ['capacity', [0, 1, 2, 3]]]);
    const continuous = iv62Controls.filter(control => !control.choices); expect(continuous).toHaveLength(15);
    for (const control of continuous) {
      const bound = control.key.startsWith('x') || control.key.startsWith('b') ? 2 : 1;
      expect([control.min, control.max]).toEqual([-bound, bound]); expect(control.step).toBeUndefined();
      expect(control.label).toContain('includes -0');
    }
  });
  it('publishes exactly five identities and the manually derived default answer inventory', () => {
    const questions = exercisesIV62(capture());
    expect(questions.map(question => question.id)).toEqual(ids);
    expect(questions.map(question => question.answer)).toEqual([2, 1, 0, 2, 1]);
    for (const question of questions) { expect(question.options).toHaveLength(3); expect(question.explanation.length).toBeGreaterThan(100); }
    for (const question of questions.slice(1)) expect(question.prompt).toContain('Fixed');
    expect(questions[1].options[1]).toContain('[1,0,1]');
    expect(questions[2].options[0]).toContain('Exactly 1');
    expect(questions[3].options[2]).toContain('[g,g]');
    expect(questions[4].options[1]).toContain('Expert1');
  });
  const branches: Array<{ patch: Record<string, number>; answer: number; description: string }> = [
    { patch: {}, answer: 2, description: 'default last token loses both routes' },
    { patch: { capacity: 0 }, answer: 2, description: 'zero capacity loses every original token' },
    { patch: { capacity: 3 }, answer: 0, description: 'enough slots admits every selected route' },
    { patch: { r2: -1 }, answer: 1, description: 'partial drop with every token still admitted somewhere' },
    { patch: { capacity: 3, e0: 0, e1: 0, e2: 0 }, answer: 0, description: 'all zero output is not a lost token' },
    { patch: { topK: 1, capacity: 1 }, answer: 2, description: 'top1 expert0 overflows on last token' },
    { patch: { topK: 1, capacity: 2 }, answer: 0, description: 'top1 two expert0 slots suffice' },
    { patch: { capacity: 3, x00: -0, e2: -0 }, answer: 0, description: 'saved signed raw zeros remain visible' },
  ];
  for (const { patch, answer, description } of branches) it(`grades CURRENT WHOLE root: ${description}`, () => {
    const record = capture(patch), questions = exercisesIV62(record), current = questions[0];
    expect(questions.map(question => question.id)).toEqual(ids);
    expect(questions.map(question => question.answer)).toEqual([answer, 1, 0, 2, 1]);
    const raw = tensor(record, 'moe_Raw').values;
    expect(current.prompt).toContain('Current WHOLE saved root');
    for (const [index, field] of fields.entries()) expect(current.prompt).toContain(`${field}=${show(raw[index])}`);
    for (const suffix of ['SelectedExperts', 'Gates', 'Admitted', 'Slots', 'Loads', 'FullyLost', 'PartiallyDropped'])
      expect(current.prompt).toContain(`${suffix}=[${tensor(record, 'moe_' + suffix).values.map(show).join(', ')}]`);
    const y = tensor(record, 'moe_Y').values;
    for (const token of [0, 1, 2]) expect(current.prompt).toContain(`[${y.slice(2 * token, 2 * token + 2).map(show).join(', ')}]`);
    expect(current.explanation).toContain('A zero Y can also come from zero expert gains or cancellation');
    expect(current.explanation).toContain('Neither controls nor the playback cursor supply the answer');
  });
});
