// SOURCE ONLY — imports, subprocesses, calculations and assertions UNRUN.
import { describe, expect, it } from 'vitest';
import { resolve } from 'node:path';
import { DEFAULT_IV59, deriveIV59 } from '../../../src/parts/p15/model/iv59';
import { exercisesIV59, iv59Controls } from '../../../src/parts/p15/IV59Lab';
import { ROOT, defined, python } from '../p13/a_support';
import { transport } from '../p13/float_support';
const authority = resolve(ROOT, 'oracle/p15/iv59_exact.py');
function admitted(state: Record<string, number>) {
  const record = deriveIV59(state);
  const report = JSON.parse(python([authority, '--verify', '-'], transport({ state, record })));
  expect(report.status).toBe('verified');
  return defined(record);
}
const ids = ['iv59-feature-handoff', 'iv59-position-arithmetic', 'iv59-hidden-width-three', 'iv59-future-row-causality', 'iv59-current-whole-root'];
const zero = { ...DEFAULT_IV59, token0: 512, token1: 512, positionScale: 0, o1: 0, f1: 0, o2: 0, f2: 0 };
describe('IV59 five actual corrective graders and real editable fields — SOURCE ONLY, UNRUN', () => {
  it('maps the complete sixteen raw inputs with actual sparse token-ID choices', () => {
    expect(iv59Controls.map(c => c.key)).toEqual(Object.keys(DEFAULT_IV59));
    expect(iv59Controls).toHaveLength(16);
    for (const c of iv59Controls.slice(0, 2)) expect(c.choices?.map(v => v.value)).toEqual([97, 98, 512]);
    for (const c of iv59Controls.slice(2)) { expect(c.choices).toBeUndefined(); expect(c.step).not.toBe(1); }
    expect(iv59Controls[2].min).toBe(0); expect(iv59Controls[2].max).toBe(1);
    for (const c of iv59Controls.slice(3, 13)) { expect(c.min).toBe(-1); expect(c.max).toBe(1); }
    for (const c of iv59Controls.slice(13)) { expect(c.min).toBe(-2); expect(c.max).toBe(2); }
  });
  for (const [name, state, expectedId, answer] of [
    ['default', { ...DEFAULT_IV59 }, 97, 0],
    ['all-zero logits, smallest-ID tie', { ...zero }, 97, 0],
    ['B wins', { ...zero, biasB: 1 }, 98, 1],
    ['EOS wins without appending', { ...zero, biasEOS: 1 }, 512, 2],
    ['A/B exact tie', { ...zero, biasA: 1, biasB: 1 }, 97, 0],
    ['B/EOS exact tie', { ...zero, biasB: 1, biasEOS: 1 }, 98, 1],
    ['EOS-to-A tie after bias edit', { ...zero, biasA: 1, biasEOS: 1 }, 97, 0],
  ] as const) it(`grades complete current-root branch: ${name}`, () => {
    const r = admitted(state); expect(r.outputs.nextTokenId).toBe(expectedId);
    const questions = exercisesIV59(r); expect(questions.map(q => q.id)).toEqual(ids); expect(questions).toHaveLength(5);
    expect(questions.map(q => q.answer)).toEqual([1, 0, 2, 1, answer]);
    for (const q of questions) {
      expect(q.options.length).toBe(3); expect(new Set(q.options).size).toBe(3);
      expect(q.answer).toBeGreaterThanOrEqual(0); expect(q.answer).toBeLessThan(q.options.length);
      expect(q.prompt.length).toBeGreaterThan(60); expect(q.explanation.length).toBeGreaterThan(100);
    }
    const live = questions[4];
    expect(live.prompt).toContain('LAST observed row'); expect(live.prompt).toContain('independently of the selected trace step');
    expect(live.options[answer]).toContain(String(expectedId));
    expect(live.explanation).toContain(`outputs.nextTokenId=${expectedId}`);
    expect(live.explanation).toContain('does not append a token');
    // Grading receives the full root only; cursor selection is not a numerical input.
    for (const frame of [r.steps[0], r.steps[100], r.steps[r.steps.length - 1]]) {
      expect(frame).toBeDefined(); expect(exercisesIV59(r)).toEqual(questions);
    }
  });
});
