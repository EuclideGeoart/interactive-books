// SOURCE ONLY — actual computation, grader calls and assertions UNRUN.
import { describe, expect, it } from 'vitest';
import { DEFAULT_IV58, deriveIV58 } from '../../../src/parts/p14/model/iv58';
import { exercisesIV58, iv58Controls } from '../../../src/parts/p14/IV58Lab';
import { defined } from '../p13/a_support';
const ids = ['iv58-objective-proxy-behavior', 'iv58-default-axes-products-mean', 'iv58-reversal-inclusive-tie', 'iv58-current-whole-root', 'iv58-rounded-graph-limits'];
const sameStrictA = { scoreA00: 2, scoreA01: 2, scoreA10: 2, scoreA11: 2, scoreB00: 0, scoreB01: 0, scoreB10: 0, scoreB11: 0 };
const negativeScores = { scoreA00: -0, scoreA01: -0, scoreA10: -0, scoreA11: -0, scoreB00: -0, scoreB01: -0, scoreB10: -0, scoreB11: -0, tau: -0 };
const cases = [
  { patch: {}, answer: 0, category: 1, meanFlags: [1, 0] },
  { patch: { w: .25 }, answer: 2, category: 1, meanFlags: [0, 1] },
  { patch: { w: .5 }, answer: 1, category: 0, meanFlags: [1, 1] },
  { patch: { w: .5 - 2 ** -54 }, answer: 1, category: 2, meanFlags: [1, 1] },
  { patch: sameStrictA, answer: 0, category: 3, meanFlags: [1, 0] },
  { patch: { tau: 2 }, answer: 0, category: 1, meanFlags: [0, 0] },
  { patch: { tau: 0 }, answer: 0, category: 1, meanFlags: [1, 1] },
  { patch: negativeScores, answer: 1, category: 0, meanFlags: [1, 1] },
];
describe('IV58 one five-question corrective grader — SOURCE ONLY, UNRUN', () => {
  it('exposes all ten raw controls and integer-step rating admission without restricting continuous weights', () => {
    expect(iv58Controls.map(c => c.key)).toEqual(Object.keys(DEFAULT_IV58)); expect(iv58Controls).toHaveLength(10);
    for (const c of iv58Controls.slice(0, 8)) { expect(c.min).toBe(0); expect(c.max).toBe(2); expect(c.step).toBe(1); expect(c.choices).toBeUndefined(); }
    for (const c of iv58Controls.slice(8)) { expect(c.step).toBeUndefined(); expect(c.choices).toBeUndefined(); }
  });
  for (const [index, fixture] of cases.entries()) it(`binds live whole-root rank/category/threshold case ${index}`, () => {
    const record = defined(deriveIV58({ ...DEFAULT_IV58, ...fixture.patch })), q = exercisesIV58(record);
    expect(q.map(question => question.id)).toEqual(ids); expect(q).toHaveLength(5); expect(q.map(question => question.answer)).toEqual([1, 0, 2, fixture.answer, 1]);
    expect(record.outputs.annotatorAgreementCategory).toBe(fixture.category);
    const flags = record.tensors.find(t => t.id === 'rubric_Passes')!.values; expect(flags.slice(4)).toEqual(fixture.meanFlags);
    const tau = (record.tensors.find(t => t.id === 'rubric_Raw')!.values as number[])[9];
    const show = (v: number) => Object.is(v, -0) ? '-0' : String(v);
    const expectedPasses = `mean A ${fixture.meanFlags[0] ? 'passes' : 'fails'} and mean B ${fixture.meanFlags[1] ? 'passes' : 'fails'} tau=${show(tau)}`;
    expect(q[3].options).toHaveLength(4); expect(q[3].options[fixture.answer]).toContain(expectedPasses); expect(q[3].options[fixture.answer]).toContain('without a safety conclusion');
    expect(q[3].options[3]).not.toContain(expectedPasses); expect(q[3].prompt).toContain('whole saved root'); expect(q[3].prompt).toContain('independently of the selected trace step');
    for (const key of Object.keys(DEFAULT_IV58)) expect(q[3].prompt).toContain(`${key}=`);
    expect(q[3].explanation).toContain(record.texts.agreementCategory as string); expect(q[3].explanation).toContain('no rank or pass flag certifies safety');
    for (const question of q) { expect(question.options.length).toBeGreaterThanOrEqual(3); expect(new Set(question.options).size).toBe(question.options.length); expect(question.answer).toBeLessThan(question.options.length); expect(question.explanation.length).toBeGreaterThan(0); }
  });
  it('keeps fixed questions fully named and corrective when the live root changes', () => {
    const defaults = exercisesIV58(defined(deriveIV58(DEFAULT_IV58))), changed = exercisesIV58(defined(deriveIV58({ ...DEFAULT_IV58, w: .25, tau: 0 })));
    for (const index of [0, 1, 2, 4]) expect(changed[index]).toEqual(defaults[index]);
    expect(defaults[0].explanation).toContain('not probabilities'); expect(defaults[1].prompt).toContain('A1=[1,2]'); expect(defaults[1].explanation).toContain('11/4 undivided');
    expect(defaults[2].prompt).toContain('Case R uses w=1/4'); expect(defaults[2].prompt).toContain('case T uses w=1/2'); expect(defaults[2].explanation).toContain('Inclusive >=');
    expect(defaults[4].prompt).toContain('C1 uses u=2^-55'); expect(defaults[4].prompt).toContain('C2 uses w=1/2-2^-54'); expect(defaults[4].explanation).toContain('[-1,0,0]'); expect(defaults[4].explanation).toContain('universal strict-reversal');
  });
});
