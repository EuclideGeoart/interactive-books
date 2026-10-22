// SOURCE ONLY — authored imports, producers and assertions remain UNRUN.
import { describe, expect, it } from 'vitest';
import { DEFAULT_IV56, deriveIV56 } from '../../../src/parts/p14/model/iv56';
import { exercisesIV56, iv56Controls } from '../../../src/parts/p14/IV56Lab';
import { defined } from '../p13/a_support';
const ids = ['iv56-frozen-base-meaning', 'iv56-fixed-shapes-counts', 'iv56-fixed-first-step', 'iv56-current-root-interpretation', 'iv56-fixed-scale-rank-limit'];
const show = (value: number) => Object.is(value, -0) ? '-0' : String(value);
const cases = [
  { ...DEFAULT_IV56 }, { ...DEFAULT_IV56, updates: 0 }, { ...DEFAULT_IV56, updates: 2 },
  { ...DEFAULT_IV56, updates: 3, eta: 2 }, { ...DEFAULT_IV56, eta: 0 }, { ...DEFAULT_IV56, eta: -0 },
  { ...DEFAULT_IV56, eta: Number.MIN_VALUE }, { ...DEFAULT_IV56, initialization: 1, updates: 3 },
  { ...DEFAULT_IV56, rank: 2, alpha: 1 }, { ...DEFAULT_IV56, rank: 2, alpha: 2, updates: 3 },
  { ...DEFAULT_IV56, rank: 1, alpha: 2, updates: 2 }, { ...DEFAULT_IV56, rank: 2, initialization: 1, updates: 0, eta: -0 },
];
describe('IV56 five actual corrective questions — SOURCE ONLY, UNRUN', () => {
  for (const state of cases) it(`whole root r${state.rank}/a${state.alpha}/init${state.initialization}/U${state.updates}/eta${show(state.eta)}`, () => {
    const result = defined(deriveIV56(state)), o = result.outputs, questions = exercisesIV56(result);
    const v = (id: string) => result.tensors.find(t => t.id === id)!.values as number[];
    expect(questions).toHaveLength(5); expect(questions.map(q => q.id)).toEqual(ids); expect(questions.map(q => q.answer)).toEqual([1, 0, 1, 1, 0]);
    for (const q of questions) {
      expect(q.options).toHaveLength(3); expect(new Set(q.options).size).toBe(3);
      expect(q.prompt.length).toBeGreaterThan(40); expect(q.explanation.length).toBeGreaterThan(100); expect(q.options[q.answer].length).toBeGreaterThan(20);
    }
    const live = questions[3];
    expect(live.prompt).toContain(`rank=${o.rank}, alpha=${o.alpha}, initialization=${o.initialization}, updates=${o.updates}, η=${show(o.eta)}, c=${show(o.scale)}`);
    expect(live.prompt).toContain(`ADAPT training mean ${show(o.adaptInitialTrainLoss)} → ${show(o.adaptTrainLoss)}; held-out mean ${show(o.adaptInitialValidationLoss)} → ${show(o.adaptValidationLoss)}`);
    expect(live.prompt).toContain(`Adapter stages=${o.adapterStages}, factor coordinate updates=${o.factorCoordinateUpdates}, total readout stages=${o.stageCount}, frames=${o.frames}`);
    expect(live.prompt).toContain('Local inspection does not change this case');
    expect(live.options[1]).toContain(`${o.adapterStages} adapter evaluations and ${o.updates} simultaneous adapter commits`);
    expect(live.options[1]).toContain(`${o.adapterTrainableParameters} factor trainables coexist with ${o.frozenBaseParameters} frozen base coordinates`);
    expect(live.explanation).toContain(`${o.stageCount} total readout stages, ${o.readoutGradientProducts} readout gradient products and ${o.factorGradientContractions} factor contractions`);
    expect(live.explanation).toContain('PRE always has three evaluated states and two updates at η=0.5');
    expect(live.explanation).toContain('No local selector enters the grader'); expect(live.explanation).toContain('Neither rank nor these same-ray losses guarantee quality or population generalization');
    expect(live.explanation).toContain(state.updates === 0 ? 'U=0: stage0 is evaluated completely, with no adapter proposal or commit' : `U=${state.updates}: all requested factor proposals and simultaneous commits occur`);
    if (state.eta === 0) {
      expect(live.explanation).toContain(`η=${show(state.eta)}: signed-zero products and subtractions still occur`);
      expect(live.explanation).toContain('factor magnitudes stay unchanged');
    } else if (state.eta === Number.MIN_VALUE) {
      expect(live.explanation).toContain('η=Number.MIN_VALUE (5e-324)'); expect(live.explanation).toContain('Products can underflow and proposals can round back to old words');
    } else {
      const unchanged = ['A', 'B'].every(name => v(`adapt_stage_${state.updates}_${name}`).every((value, i) => value === v(`adapt_Initial${name}`)[i]));
      expect(live.explanation).toContain(unchanged && state.updates > 0 ? 'saved final factors equal their starts numerically' : 'Read the independently evaluated losses');
    }
    if (state.initialization === 1) {
      expect(live.explanation).toContain(`G_W=[${v('adapt_stage_0_readout_MathematicalGradient').map(show).join(', ')}] is nonzero`);
      expect(live.explanation).toContain('G_A and G_B remain zero'); expect(live.explanation).toContain('does not bypass zero factors');
    } else {
      expect(live.explanation).toContain('Identity-row A and zero B initially give zero G_A but nonzero G_B');
      const finalGA = v(`adapt_stage_${state.updates}_GradientA`);
      expect(live.explanation).toContain(finalGA.some(value => value !== 0) ? `actual final diagnostic G_A=[${finalGA.map(show).join(', ')}] is nonzero; A is not permanently frozen` : 'initially zero A gradient is not a rule freezing A at later states');
    }
    expect(o.adapterTrainableParameters).toBe(4 * state.rank); expect(o.fullFineTuneParameters).toBe(4); expect(o.frozenBaseParameters).toBe(4);
    expect(o.frames).toBe(122 + 4 * state.rank + state.updates * (29 + 8 * state.rank));
    expect(o.tensorCount).toBe(68 + 24 * state.updates); expect(Object.keys(o)).toHaveLength(892 + 36 * state.rank + state.updates * (171 + 48 * state.rank));
    // Fixed questions keep their fully specified cases across live edits.
    const baseline = exercisesIV56(defined(deriveIV56({ ...DEFAULT_IV56 })));
    for (const index of [0, 1, 2, 4]) expect(questions[index]).toEqual(baseline[index]);
    expect(questions[0].options[1]).toContain('Keep the actual PRE2 base W0 fixed'); expect(questions[0].explanation).toContain('never proposes a new W0');
    expect(questions[1].prompt).toContain('rank=1, alpha=1, initialization=0, updates=0, η=0.5');
    expect(questions[1].options[0]).toContain('A:[1,2], B:[2,1], BA:[2,2]; 4 trainables'); expect(questions[1].explanation).toContain('AB would be [1,1]');
    expect(questions[2].prompt).toContain('rank=1, alpha=1, initialization=0, updates=1, η=0.5');
    expect(questions[2].options[1]).toContain('B becomes [3645/32768,−5/64], W_eff=[13085/32768,0,−5/64,295/1024]');
    expect(questions[2].explanation).toContain('same old pair and publish together');
    expect(questions[4].prompt).toContain('case A rank=2, alpha=1, initialization=0, updates=1, η=0.5; case B rank=2, alpha=2, initialization=0, updates=1, η=0.5');
    for (const fragment of ['one quarter', 'eight factor entries versus four full weights', 'rank1 trains four factor entries', '−2⁻⁵⁴', 'naive rounded determinant is +0', 'not a trajectory point', 'No toy loss comparison establishes LLM quality or population generalization']) expect(questions[4].explanation).toContain(fragment);
    expect(questions[4].options[0]).toContain('structural exact-real rank(cBA)≤r does not certify rounded-entry rank or quality');
  });
  it('exposes exactly the five adopted raw controls and domains', () => {
    expect(iv56Controls.map(c => c.key)).toEqual(['rank', 'alpha', 'initialization', 'updates', 'eta']);
    expect(iv56Controls.map(c => [c.min, c.max])).toEqual([[1, 2], [1, 2], [0, 1], [0, 3], [0, 2]]);
    expect(iv56Controls.slice(0, 4).map(c => c.choices!.map(choice => choice.value))).toEqual([[1, 2], [1, 2], [0, 1], [0, 1, 2, 3]]);
    expect(iv56Controls.slice(0, 4).map(c => c.step)).toEqual([1, 1, 1, 1]); expect(iv56Controls[4].choices).toBeUndefined();
    expect(iv56Controls[0].choices!.map(c => c.label)).toEqual(['1 — A:[1,2], B:[2,1]; four trainables', '2 — A:[2,2], B:[2,2]; eight trainables']);
  });
});
