// SOURCE ONLY — imports, producers/native calls, authority processes and graders UNRUN.
import { describe, expect, it } from 'vitest';
import { resolve } from 'node:path';
import { iv61Controls, exercisesIV61 } from '../../../src/parts/p15/IV61Lab';
import { DEFAULT_IV61, deriveIV61 } from '../../../src/parts/p15/model/iv61';
import { ROOT, defined, python, tensor } from '../p13/a_support';
import { transport } from '../p13/float_support';
const authority = resolve(ROOT, 'oracle/p15/iv61_exact.py');
const rawFields = ['Hq', 'Hkv', 'elementBytes', 'q0', 'q1', 'q2', 'q3', 'k0', 'k1', 'k2', 'k3', 'v0', 'v1', 'v2', 'v3', 'key0', 'key1'];
const ids = ['iv61-current-whole-sharing', 'iv61-legal-joined-shape', 'iv61-cache-units', 'iv61-query-gain-edit', 'iv61-contiguous-counterexample'];
const show = (value: number | boolean) => Object.is(value, -0) ? '-0' : String(value);
function capture(patch: Record<string, number> = {}) {
  const state = { ...DEFAULT_IV61, ...patch }, record = defined(deriveIV61(state));
  const report = JSON.parse(python([authority, '--verify', '-'], transport({ state, record })));
  expect(report).toEqual({ status: 'verified', chapter: 'IV-61', scope: 'complete-ordered-public-record',
    frames: record.steps.length, tensors: record.tensors.length, outputs: Object.keys(record.outputs).length, texts: Object.keys(record.texts).length });
  return record;
}

describe('IV61 controls and actual five corrective graders — SOURCE ONLY, UNRUN', () => {
  it('exposes exactly five choices and twelve continuous gain operands in raw17 order', () => {
    expect(iv61Controls.map(control => control.key)).toEqual(rawFields);
    const choices = iv61Controls.filter(control => control.choices), continuous = iv61Controls.filter(control => !control.choices);
    expect(choices.map(control => control.key)).toEqual(['Hq', 'Hkv', 'elementBytes', 'key0', 'key1']);
    expect(choices.map(control => control.choices!.map(choice => choice.value))).toEqual([[1, 2, 3, 4], [1, 2, 3, 4], [2, 4, 8], [0, 1], [0, 1]]);
    expect(continuous.length).toBe(12);
    for (const control of continuous) { expect([control.min, control.max]).toEqual([-1, 1]); expect(control.step).toBeUndefined(); }
  });
  it('has exactly the five declared question identities and manually derived default answers', () => {
    const record = capture(), questions = exercisesIV61(record);
    expect(questions.map(question => question.id)).toEqual(ids);
    expect(questions.map(question => question.answer)).toEqual([2, 1, 1, 0, 0]);
    expect(questions[0].options).toHaveLength(4);
    for (const question of questions.slice(1)) expect(question.prompt).toContain('Fixed');
    expect(questions[1].options[1]).toContain('Hq=3, Hkv=3; Joined [1,2,6]');
    expect(questions[2].options[1]).toBe('32 then 64 bytes');
    expect(questions[3].options[0]).toContain('P=[1/2,1/2], O=[1/2,1/2]');
    expect(questions[4].options[0]).toContain('from [1,0] to [2,0]');
  });
  for (const [Hq, Hkv, answer, elementBytes, key1] of [
    [1, 1, 0, 8, 0], [2, 1, 1, 2, 1], [2, 2, 3, 4, 0], [3, 1, 1, 8, 1],
    [3, 3, 3, 2, 0], [4, 1, 1, 4, 1], [4, 2, 2, 8, 0], [4, 4, 3, 2, 1],
  ]) it(`grades CURRENT WHOLE ${Hq}/${Hkv} without confusing the single-head endpoint`, () => {
    const record = capture({ Hq, Hkv, elementBytes, key1, q0: -0, q1: 0, q2: -.5, k0: .25, v3: -.75 });
    const questions = exercisesIV61(record), current = questions[0], raw = tensor(record, 'grouped_Raw').values;
    expect(questions.map(question => question.id)).toEqual(ids);
    expect(questions.map(question => question.answer)).toEqual([answer, 1, 1, 0, 0]);
    expect(current.prompt).toContain('Current WHOLE saved root');
    for (const [i, key] of rawFields.entries()) expect(current.prompt).toContain(`${key}=${show(raw[i])}`);
    const mapping = tensor(record, 'grouped_HeadToGroup').values.map(show).join(', ');
    expect(current.prompt).toContain(`Saved head-to-group map=[${mapping}]`);
    const counts = tensor(record, 'grouped_CacheCounts').values;
    expect(current.prompt).toContain(`logical payload=${show(counts[3])} bytes`);
    const joined = tensor(record, 'grouped_Joined'), width = joined.shape[2];
    expect(current.prompt).toContain(`Joined shape=[${joined.shape.join(',')}]`);
    for (const i of [0, 1]) expect(current.prompt).toContain(`row${i}=[${joined.values.slice(i * width, (i + 1) * width).map(show).join(', ')}]`);
    expect(current.explanation).toContain('Gains may make values equal or zero without changing these architectural identities.');
    expect(current.explanation).toContain('Neither controls nor the playback cursor supply the answer.');
  });
});
