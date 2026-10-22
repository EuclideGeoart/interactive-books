// SOURCE ONLY — every import, derivation and assertion is UNRUN under the FluxGeo hold.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { exercisesIV52, iv52Controls } from '../../../src/parts/p13/IV52Lab';
import { DEFAULT_IV52, deriveIV52 } from '../../../src/parts/p13/model/iv52';
import type { DefinedTextResult, TextState } from '../../../src/parts/p09/model/text';

const ids = ['iv52-readout-only', 'iv52-reset-hand-case', 'iv52-live-masked-mean', 'iv52-live-optimizer-state', 'iv52-transfer-loss-increase'];
const parameters = ['u00', 'u01', 'u02', 'u03', 'u04', 'u10', 'u11', 'u12', 'u13', 'u14', 'b0', 'b1', 'b2', 'b3', 'b4'];
function get(patch: TextState = {}): DefinedTextResult {
  const result = deriveIV52({ ...DEFAULT_IV52, ...patch });
  expect(result.status).toBe('defined');
  if (result.status !== 'defined') throw new Error(result.reason);
  return result;
}
function tensor(result: DefinedTextResult, id: string) {
  const record = result.tensors.find(record => record.id === id);
  expect(record, id).toBeDefined();
  return record!;
}
const values = (result: DefinedTextResult, id: string) => tensor(result, id).values as number[];
const source = (path: string) => readFileSync(new URL(`../../../${path}`, import.meta.url), 'utf8');
const zeroU = Object.fromEntries(parameters.slice(0, 10).map(key => [key, 0]));

describe('IV52 actual teaching/quiz bindings — SOURCE ONLY, UNRUN', () => {
  it('publishes exactly five unique IDs, fixed answers and three distinct corrective choices across real cases', () => {
    const cases: TextState[] = [
      { optimizer: 0, eta: 0 }, { optimizer: 0, eta: .1 },
      { optimizer: 1, eta: 0 }, { optimizer: 1, eta: .1 },
      { batchSize: 1, docB: 'bb' }, { docB: 'aa' },
      { docB: 'aa', mB0: 0, mB1: 0 }, { docA: 'ab', docB: 'ab', merges: 2 },
    ];
    for (const patch of cases) {
      const questions = exercisesIV52(get(patch));
      expect(questions).toHaveLength(5);
      expect(questions.map(question => question.id)).toEqual(ids);
      expect(new Set(questions.map(question => question.id)).size).toBe(5);
      expect(questions.map(question => question.answer)).toEqual([1, 0, 1, 0, 2]);
      for (const question of questions) {
        expect(question.options).toHaveLength(3);
        expect(new Set(question.options).size).toBe(3);
        expect(question.options.every(option => option.trim().length > 0)).toBe(true);
        expect(question.prompt.trim().length).toBeGreaterThan(0);
        expect(question.explanation.trim().length).toBeGreaterThan(0);
        expect(question.explanation).not.toMatch(/^(?:correct|wrong|try again)[.!]?$/i);
      }
    }
  });

  it.each([[0, 0], [0, .1], [1, 0], [1, .1]])('binds live feedback to optimizer=%s and eta=%s from the actual setup', (optimizer, eta) => {
    const result = get({ optimizer, eta }), question = exercisesIV52(result)[3];
    const setup = result.steps.find(step => step.id === 'optimizer_setup')!;
    expect(setup.inputs.optimizer).toBe(optimizer);
    expect(setup.inputs.eta).toBe(eta);
    expect(question.prompt).toContain(`optimizer=${optimizer === 1 ? 'Adam (1)' : 'SGD (0)'}`);
    expect(question.prompt).toContain(`η=${eta}`);
    expect(question.prompt).toContain(`tAdam after=${result.outputs.tAdam}, completedUpdates=${result.outputs.completedUpdates}`);
    expect(values(result, 'CountersAfter')).toEqual([optimizer, 1]);
    expect(question.explanation).toContain(result.texts.updatePolicy);
    expect(question.explanation).toContain('Every coordinate uses the same old θ and gradient vector.');
    if (optimizer === 1) {
      expect(question.options[0]).toContain('sqrt(vHat)+ε');
      expect(question.options[0]).toContain('tAdam=1 and completedUpdates=1');
      expect(question.explanation).toContain('ε is added after the square root');
      expect(values(result, 'MAfter').some(value => value !== 0)).toBe(true);
      expect(values(result, 'VAfter').some(value => value > 0)).toBe(true);
      const update = result.steps.find(step => step.id === 'optimizer_parameter_12')!;
      expect(update.outputs.denominator).toBe(update.outputs.root + setup.inputs.epsilon);
    } else {
      expect(question.options[0]).toContain('SGD uses θNew=θ−ηg simultaneously');
      expect(question.options[0]).toContain('tAdam=0 and completedUpdates=1');
      expect(question.explanation).toContain('SGD records η×g then θ−delta');
      expect(values(result, 'MAfter').every(value => value === 0)).toBe(true);
      expect(values(result, 'VAfter').every(value => value === 0)).toBe(true);
    }
    if (eta === 0) {
      expect(values(result, 'ThetaAfter')).toEqual(values(result, 'ThetaBefore'));
      expect(result.outputs.meanNLLAfter).toBe(result.outputs.meanNLLBefore);
      expect(question.options[0]).toContain(optimizer === 1
        ? 'Here η=0 preserves weights while moments are still computed.'
        : 'Here η=0 preserves weights but still completes one update.');
      expect(question.explanation).toContain('Zero learning rate does not mean an unavailable objective or a cancelled completed-update counter.');
    } else {
      expect(values(result, 'ThetaAfter')).not.toEqual(values(result, 'ThetaBefore'));
      expect(question.options[0]).toContain('A loss decrease is not guaranteed.');
      expect(question.explanation).toContain('Updated loss is actually recomputed on the same Y; its sign is not forced.');
    }
  });

  it('binds the fixed reset question to two isolated EOS targets and the actual feature/readout shapes', () => {
    const result = get(), questions = exercisesIV52(result), question = questions[1];
    expect(questions[0].options[1]).toContain('Ten readout U weights and five biases');
    expect(questions[0].explanation).toContain('Tokenization is deterministic preprocessing');
    expect(values(result, 'docA_SequenceIDs')).toEqual([97, 512]);
    expect(values(result, 'docB_SequenceIDs')).toEqual([98, 512]);
    expect(values(result, 'TargetIDs')).toEqual([512, 512]);
    expect(result.outputs.validTargets).toBe(2);
    expect(result.outputs.fullForwardCalls).toBe(2);
    expect(result.outputs.postReadoutRows).toBe(2);
    for (const doc of ['A', 'B']) {
      expect(tensor(result, `forward${doc}_Y`).shape).toEqual([1, 1, 2]);
      expect(tensor(result, `forward${doc}_U`).shape).toEqual([2, 5]);
      expect(tensor(result, `forward${doc}_Hidden`).shape).toEqual([1, 1, 3]);
      const y = values(result, `forward${doc}_Y`);
      expect(values(result, `forward${doc}_Logits`)).toEqual([...y, 0]);
    }
    // Bind actual saved intermediates exactly; the independent exact-real alpha/d/r/A proof is in the integration note.
    const alpha = values(result, 'forwardA_LN1')[0], r = values(result, 'forwardA_LN2')[0];
    expect(values(result, 'forwardA_Y')).toEqual([(1 + alpha) + r, -alpha]);
    expect(values(result, 'forwardB_Y')).toEqual([-alpha, (1 + alpha) + r]);
    const nll = values(result, 'BeforeNLL');
    expect(nll[0]).toBe(nll[1]);
    expect(result.outputs.meanNLLBefore).toBe(nll[0]);
    expect(question.options[0]).toContain('Two EOS targets; N=2');
    expect(question.options[0]).toContain('Yₐ=(A*,−α), Yᵦ=(−α,A*)');
    expect(question.options[0]).toContain('each NLL and the mean equal ln Z in exact real arithmetic');
    expect(question.explanation).toContain('Each Y has shape [1,1,2]');
    expect(question.explanation).toContain('the saved model evaluates in binary64');
  });

  it('uses every selected real row for the live mean, including unequal lengths and masked evidence', () => {
    const all = get({ ...zeroU, docB: 'aa', b0: 1 }), masked = get({ ...zeroU, docB: 'aa', b0: 1, mB0: 0, mB1: 0 });
    for (const result of [all, masked]) {
      const question = exercisesIV52(result)[2], o = result.outputs;
      expect(o.predictionRows).toBe(3);
      expect(question.prompt).toContain(`lossSumBefore=${o.lossSumBefore}, N=${o.validTargets}, predictionRows=3, and meanNLLBefore=${o.meanNLLBefore}`);
      expect(question.options[1]).toContain(`saved sum ${o.lossSumBefore} once by the saved included-target count ${o.validTargets}`);
      expect(question.explanation).toContain(`giving meanNLLBefore=${o.meanNLLBefore}`);
      expect(question.prompt).toContain('independent of inspection selectors');
      const sum = values(result, 'BeforeWeightedNLL').reduce((running, value) => running + value, 0);
      expect(o.lossSumBefore).toBe(sum);
      expect(o.meanNLLBefore).toBe(sum / o.validTargets);
    }
    expect(all.outputs.validTargets).toBe(3);
    const losses = values(all, 'BeforeNLL'), documentMean = (losses[0] + (losses[1] + losses[2]) / 2) / 2;
    expect(documentMean).toBeGreaterThan(all.outputs.meanNLLBefore);
    expect(masked.outputs.validTargets).toBe(1);
    expect(masked.outputs.meanNLLBefore).not.toBe(all.outputs.meanNLLBefore);
    expect(values(masked, 'BeforeNLL').every(loss => loss > 0)).toBe(true);
    expect(values(masked, 'BeforeWeightedNLL').slice(1).every(value => value === 0)).toBe(true);
    expect(values(masked, 'dLogits').slice(5).every(value => value === 0)).toBe(true);
    expect(tensor(masked, 'forwardB_Y').shape).toEqual([1, 2, 2]);
    expect(exercisesIV52(masked)[2].explanation).toContain('A masked row retains its real forward, probabilities and NLL');
    const one = get({ batchSize: 1, docB: 'aa' });
    expect(exercisesIV52(one)[2].prompt).toContain('N=1, predictionRows=1');
    expect(one.tensors.some(record => record.id.startsWith('forwardB_'))).toBe(false);
    expect(deriveIV52({ ...DEFAULT_IV52, batchSize: 1, mA0: 0 }).status).toBe('unavailable');
  });

  it('binds the fixed transfer question to the actual loss increase, unclamped bias and retained masked row', () => {
    const result = get({ ...zeroU, docA: 'a', docB: 'aa', merges: 0, batchSize: 2,
      b0: 1, b1: -4, b2: -1, b3: 0, b4: 0, eta: 1, optimizer: 0, mA0: 1, mA1: 1, mB0: 1, mB1: 0 });
    const question = exercisesIV52(result)[4];
    expect(values(result, 'TargetIDs')).toEqual([512, 97, 512]);
    expect(values(result, 'RequestedMask')).toEqual([1, 1, 0]);
    expect(result.outputs.validTargets).toBe(2);
    expect(result.outputs.meanNLLAfter).toBeGreaterThan(result.outputs.meanNLLBefore);
    const bProbability = values(result, 'forwardA_P')[1];
    expect(values(result, 'BiasAfter')[1]).toBe(-4 - bProbability);
    expect(values(result, 'BiasAfter')[1]).toBeLessThan(-4);
    expect(values(result, 'BeforeWeightedNLL')[2] === 0).toBe(true);
    expect(values(result, 'BeforeNLL')[2]).toBeGreaterThan(0);
    expect(result.outputs.fullForwardCalls).toBe(2);
    expect(result.outputs.postReadoutRows).toBe(3);
    expect(question.options[2]).toContain('updated b1=−4−P(b)<−4');
    expect(question.explanation).toContain('C=1+(A*)²+α²>11/2');
    expect(question.explanation).toContain('x′=1−CD/2<−17/16');
    expect(question.explanation).toContain('without clipping or another full forward');
    for (const index of [0, 1, 4]) expect(exercisesIV52(get({ optimizer: 1, eta: 0, batchSize: 1 }))[index]).toEqual(exercisesIV52(result)[index]);
  });

  it('keeps the 26 actual numeric names, labels and domains aligned with raw28', () => {
    const expected: Array<[string, string, number, number]> = [
      ['merges', 'BPE merge budget (fixed corpus abab)', 0, 2],
      ['batchSize', 'Selected isolated documents', 1, 2],
      ['u00', 'Initial U[0,0] (u00)', -2, 2], ['u01', 'Initial U[0,1] (u01)', -2, 2],
      ['u02', 'Initial U[0,2] (u02)', -2, 2], ['u03', 'Initial U[0,3] (u03)', -2, 2], ['u04', 'Initial U[0,4] (u04)', -2, 2],
      ['u10', 'Initial U[1,0] (u10)', -2, 2], ['u11', 'Initial U[1,1] (u11)', -2, 2],
      ['u12', 'Initial U[1,2] (u12)', -2, 2], ['u13', 'Initial U[1,3] (u13)', -2, 2], ['u14', 'Initial U[1,4] (u14)', -2, 2],
      ['b0', 'Initial bias[0] (b0)', -4, 4], ['b1', 'Initial bias[1] (b1)', -4, 4], ['b2', 'Initial bias[2] (b2)', -4, 4],
      ['b3', 'Initial bias[3] (b3)', -4, 4], ['b4', 'Initial bias[4] (b4)', -4, 4],
      ['eta', 'Learning rate η (eta), including 0', 0, 1], ['optimizer', 'Optimizer for this one update', 0, 1],
      ['beta1', 'Adam first-moment decay β1 (0 ≤ β1 < 1)', 0, .9999999999999999],
      ['beta2', 'Adam second-moment decay β2 (0 ≤ β2 < 1)', 0, .9999999999999999],
      ['epsilon', 'Adam ε outside sqrt (1e-8 ≤ ε ≤ 1)', 1e-8, 1],
      ['mA0', 'Loss mask mA0: document A, position 0', 0, 1], ['mA1', 'Loss mask mA1: document A, position 1', 0, 1],
      ['mB0', 'Loss mask mB0: document B, position 0', 0, 1], ['mB1', 'Loss mask mB1: document B, position 1', 0, 1],
    ];
    expect(iv52Controls).toHaveLength(26);
    expect(iv52Controls.map(({ key, label, min, max }) => [key, label, min, max])).toEqual(expected);
    expect(iv52Controls.map(control => control.key)).toEqual(Object.keys(DEFAULT_IV52).slice(2));
    expect(new Set(iv52Controls.map(control => control.key)).size).toBe(26);
    for (const [key, choices] of [
      ['merges', [0, 1, 2]], ['batchSize', [1, 2]], ['optimizer', [0, 1]],
      ['mA0', [0, 1]], ['mA1', [0, 1]], ['mB0', [0, 1]], ['mB1', [0, 1]],
    ] as Array<[string, number[]]>) {
      const control = iv52Controls.find(control => control.key === key)!;
      expect(control.step).toBe(1);
      expect(control.choices?.map(choice => choice.value)).toEqual(choices);
      expect(control.choices?.every(choice => choice.label.trim().length > 0)).toBe(true);
    }
    expect(iv52Controls.filter(control => !control.choices).every(control => control.step === undefined)).toBe(true);
    expect([...new Set(iv52Controls.map(control => control.group))]).toEqual([
      'Tokenization and isolated batch', 'Initial readout U [2,5]', 'Initial bias [5]',
      'One simultaneous optimizer update', 'Four requested loss masks',
    ]);
    for (const patch of [{ beta1: 1 }, { beta2: 1 }, { epsilon: 0 }, { optimizer: 0, beta2: 1 }, { batchSize: 1, mB1: 2 }]) {
      expect(deriveIV52({ ...DEFAULT_IV52, ...patch }).status).toBe('unavailable');
    }
  });

  it('binds both textareas and the sole quiz to the actual wrapper source, with inspection kept in TrainingView', () => {
    const lab = source('src/parts/p13/IV52Lab.tsx'), wrapper = source('src/parts/p09/TextLessonLab.tsx');
    const view = source('src/parts/p13/TrainingView.tsx'), chapter = source('src/parts/p13/chapters/language-model-training-steps-and-batches.mdx');
    expect(lab).toContain("textControls={[{ key: 'docA', label: 'Document A — authored toy text' }, { key: 'docB', label: 'Document B — authored toy text' }]} byteBound={2}");
    expect(lab).toContain('controls={iv52Controls} derive={deriveIV52} exercises={exercisesIV52}');
    expect(lab).toContain('projection={(result, step) => <TrainingView result={result} selectedStep={step} />}');
    expect(wrapper).toContain('textControls.map(control => <div key={control.key}>');
    expect(wrapper).toMatch(/<textarea\b[^>]*id=\{`\$\{id\}-\$\{control.key\}`\}[^>]*name=\{control.key\}/);
    expect(wrapper.match(/<textarea\b/g)).toHaveLength(1);
    expect(lab).not.toMatch(/<textarea\b/);
    expect(view).not.toMatch(/<textarea\b/);
    expect(wrapper).toContain('defined ? exercises(defined) : []');
    expect(wrapper).toContain("answers[question.id] === question.answer ? 'Correct. ' : 'Try again. '");
    expect(wrapper).toContain('{question.explanation}');
    for (const id of ['IV-52-row', 'IV-52-parameter', 'IV-52-class']) expect(view).toContain(`id="${id}"`);
    expect(view).toContain('leave the trace cursor, starting inputs and question cases unchanged');
    expect(view).not.toContain('exercisesIV52');
    expect(chapter.match(/<IV52Lab client:load\s*\/>/g)).toHaveLength(1);
    expect(chapter).not.toMatch(/<fieldset\b|answer:\s*\d|options:\s*\[/);
  });
});
