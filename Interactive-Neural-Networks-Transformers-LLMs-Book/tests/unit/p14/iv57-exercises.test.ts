// SOURCE ONLY — all UI/model imports, computations and assertions UNRUN.
import { describe, expect, it } from 'vitest';
import { DEFAULT_IV57, deriveIV57 } from '../../../src/parts/p14/model/iv57';
import { exercisesIV57, iv57Controls } from '../../../src/parts/p14/IV57Lab';
import { defined } from '../p13/a_support';
const ids = ['iv57-raw-versus-logistic', 'iv57-fixed-relative-arithmetic', 'iv57-fixed-formal-selection', 'iv57-current-root-beta-direction', 'iv57-reference-relative-limit'];
const show = (x: number) => Object.is(x, -0) ? '-0' : String(x);
const cases: Array<[Record<string, number>, number]> = [
  [{}, 2], [{ beta: 2 }, 2], [{ policyA: -1 }, 0], [{ policyA: -1, beta: 2 }, 1],
  [{ policyB: -1 }, 1], [{ policyB: -1, beta: 2 }, 0], [{ policyA: -1, preferred: 1 }, 1],
  [{ policyA: -1, beta: 0 }, 0], [{ policyA: -1, beta: -0 }, 0], [{ policyB: -1, beta: 0 }, 1],
  [{ policyA: -1, beta: Number.MIN_VALUE }, 0], [{ policyA: -1, policyB: -8, referenceA: -8, referenceB: -1, beta: 2 }, 1],
];
describe('IV57 exactly five corrective exercises and live whole-root branches — SOURCE ONLY, UNRUN', () => {
  for (const [patch, direction] of cases) it(`saved-root beta direction ${JSON.stringify(patch)}`, () => {
    const state = { ...DEFAULT_IV57, ...patch }, r = defined(deriveIV57(state)), questions = exercisesIV57(r);
    const v = (id: string) => r.tensors.find(t => t.id === id)!.values as number[];
    const raw = v('pair_Raw'), relative = v('pair_Relative'), stable = v('pair_Stable');
    expect(questions).toHaveLength(5); expect(questions.map(q => q.id)).toEqual(ids);
    expect(questions.map(q => q.answer)).toEqual([1, 0, 1, direction, 0]);
    for (const q of questions) { expect(q.options).toHaveLength(3); expect(new Set(q.options).size).toBe(3); expect(q.prompt.length).toBeGreaterThan(40); expect(q.explanation.length).toBeGreaterThan(100); }
    const live = questions[3];
    expect(live.prompt).toContain(`policyA=${show(raw[0])}, policyB=${show(raw[1])}, referenceA=${show(raw[2])}, referenceB=${show(raw[3])}, preferred=${show(raw[4])}, beta=${show(raw[5])}`);
    expect(live.prompt).toContain(`dPolicy=${show(relative[0])}, dReference=${show(relative[1])}, delta=${show(relative[2])}, margin=${show(r.outputs.relativeMargin)}, p=${show(r.outputs.pairwisePreferenceProbability)}, q=${show(stable[6])}, loss=${show(r.outputs.preferenceLoss)}`);
    expect(live.prompt).toContain('use this saved delta as the coefficient'); expect(live.prompt).toContain('independently of the selected trace step');
    expect(live.prompt).toContain(raw[5] === 2 ? 'allowed decrease' : 'allowed increase');
    expect(live.explanation).toContain(`formal beta=${show(v('pair_FormalGradient')[4])} and effective beta=${show(v('pair_EffectiveGradient')[4])}`);
    expect(live.explanation).toContain('5 exp calls, 1 log1p call, 6 native occurrences and 0 optimizer steps');
    expect(live.explanation).toContain('No trace cursor enters this answer'); expect(live.explanation).toContain('not a guarantee of strict binary64 movement');
    if (raw[5] === 0) expect(live.explanation).toContain('formal beta remains -delta/2');
    if (raw[5] === 2) expect(live.explanation).toContain('upper bound 2');
    const baseline = exercisesIV57(defined(deriveIV57(DEFAULT_IV57)));
    for (const index of [0, 1, 2, 4]) expect(questions[index]).toEqual(baseline[index]);
    expect(questions[0].explanation).toContain('remaining mass is 1-2exp(-2)');
    expect(questions[1].explanation).toContain('delta=1-0=1'); expect(questions[2].explanation).toContain('betaFormal=(-1)×1/2=-1/2');
    expect(questions[2].explanation).toContain('Each gradient has shape [5]'); expect(questions[4].explanation).toContain('delta=1-2=-1');
    expect(questions[4].explanation).toContain('proves neither identical distributions, objective truth nor safety');
  });
  it('exposes exactly four log-probabilities, one label dropdown and one comparison scale', () => {
    expect(iv57Controls.map(c => c.key)).toEqual(['policyA', 'policyB', 'referenceA', 'referenceB', 'preferred', 'beta']);
    expect(iv57Controls.map(c => [c.min, c.max])).toEqual([[-8, -1], [-8, -1], [-8, -1], [-8, -1], [0, 1], [0, 2]]);
    expect(iv57Controls.filter(c => c.choices)).toHaveLength(1); expect(iv57Controls[4].step).toBe(1);
    expect(iv57Controls[4].choices).toEqual([{ value: 0, label: '0 — choose A; reject B' }, { value: 1, label: '1 — choose B; reject A' }]);
    expect(iv57Controls.filter(c => !c.choices)).toHaveLength(5);
    expect(exercisesIV57.length).toBe(1); // No trace cursor or inspector selector can enter the grader.
  });
});
