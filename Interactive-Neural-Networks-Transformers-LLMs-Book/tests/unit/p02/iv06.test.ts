import { describe, expect, test } from 'vitest';
import fixture from '../../../fixtures/p02/iv06.json';
import { DEFAULT_IV06, deriveIV06 } from '../../../src/parts/p02/model/iv06';
import { traceFrom } from '../../../src/platform/trace';
import { byId, defined, exact, recordContract, rejected, rejectMalformedScalars } from '../p01/support';

describe('IV-06 independent literal local-edge authority — authored, unexecuted', () => {
  test('exports exactly the four contracted inputs', () => {
    expect(DEFAULT_IV06).toEqual(fixture.defaultState);
  });

  test.each(fixture.cases)('$id: forward values and every operand-local factor', example => {
    const result = defined(deriveIV06, { ...fixture.defaultState, ...example.patch });
    recordContract(result);
    for (const [key, expected] of Object.entries(example.expected)) exact(result.outputs[key], expected);
    const o = result.outputs;
    const operandInputs = {
      q_w: { w: o.w, x: o.x }, q_x: { w: o.w, x: o.x },
      r_q: { q: o.q, b: o.b }, r_b: { q: o.q, b: o.b },
      s_left: { q_left: o.q, q_right: o.q }, s_right: { q_left: o.q, q_right: o.q },
      prediction_r: { r: o.r, s: o.s }, prediction_s: { r: o.r, s: o.s },
      error_prediction: { prediction: o.prediction, y: o.y }, error_y: { prediction: o.prediction, y: o.y },
      loss_error: { error: o.error },
    };
    for (const [edge, expected] of Object.entries({ ...fixture.localConstants, ...example.locals })) {
      exact(result.outputs[`local_${edge}`], expected);
      const step = result.steps.find(item => item.id === `local_${edge}`);
      expect(step, `Missing independently specified operand edge ${edge}`).toBeDefined();
      expect(step!.inputs).toEqual(operandInputs[edge as keyof typeof operandInputs]);
      exact(step!.outputs.localFactor, expected);
      exact(byId(result, `local_${edge}`).values[0], expected);
      exact(byId(result, `local_${edge}.localFactor`).values[0], expected);
    }
    for (const tensor of result.tensors) expect(tensor.shape).toEqual([1, 1]);
    expect(result.steps.map(step => step.id)).toEqual([
      'forward_q', 'forward_r', 'forward_s', 'forward_prediction', 'forward_error', 'forward_loss',
      'local_q_w', 'local_q_x', 'local_r_q', 'local_r_b', 'local_s_left', 'local_s_right',
      'local_prediction_r', 'local_prediction_s', 'local_error_prediction', 'local_error_y', 'local_loss_error',
    ]);
    const outputs = result.outputs;
    expect(result.steps.find(step => step.id === 'forward_s')!.inputs)
      .toEqual({ q_left: outputs.q, q_right: outputs.q });
    for (const step of result.steps) {
      if (step.id.startsWith('forward_')) {
        for (const [key, value] of Object.entries(step.outputs)) expect(value).toBe(outputs[key]);
      }
    }
  });

  test('two tied operand slots retain q, without placing 2q on either edge', () => {
    const result = defined(deriveIV06, DEFAULT_IV06);
    expect(result.outputs.local_s_left).toBe(1);
    expect(result.outputs.local_s_right).toBe(1);
    expect(result.outputs.local_q_w).toBe(2);
    // The independently established total dL/dw is 12, a different quantity.
    expect(result.steps.find(step => step.id === 'local_q_w')!.explanation).toMatch(/not the total loss/i);
    const zero = defined(deriveIV06, { ...DEFAULT_IV06, w: 0, b: 0 }).outputs;
    expect(zero.local_s_left).toBe(0);
    expect(zero.local_s_right).toBe(0);
    expect(zero.local_r_q).toBe(1);
  });

  test('rejects missing, nonfinite, malformed and out-of-bound required inputs', () => {
    rejectMalformedScalars(deriveIV06, fixture.defaultState);
    for (const patch of fixture.badPatches) rejected(deriveIV06, { ...fixture.defaultState, ...patch });
    for (const key of Object.keys(fixture.defaultState)) {
      const inherited = Object.assign(Object.create({ [key]: fixture.defaultState[key as keyof typeof fixture.defaultState] }), fixture.defaultState);
      delete inherited[key];
      rejected(deriveIV06, inherited);
      for (const value of [-100, 100]) recordContract(defined(deriveIV06, { ...fixture.defaultState, [key]: value }));
    }
  });

  test('extra keys cannot train or alter the four-input computation', () => {
    expect(deriveIV06({ ...DEFAULT_IV06, update: 1, eta: NaN, unused: Infinity }))
      .toEqual(deriveIV06(DEFAULT_IV06));
  });

  test('a fresh edit cannot mutate an earlier detached trace', () => {
    const state = Object.freeze({ ...DEFAULT_IV06 });
    const source = defined(deriveIV06, state);
    const saved = traceFrom(source);
    const before = JSON.stringify(saved);
    defined(deriveIV06, { ...state, b: -1 });
    expect(deriveIV06(state)).toEqual(source);
    if (saved.status !== 'defined') throw new Error('Defined record became unavailable.');
    expect(Object.isFrozen(saved.steps[0].outputs)).toBe(true);
    expect(Object.isFrozen(saved.tensors[0].values)).toBe(true);
    source.outputs.loss = 999;
    source.steps[0].outputs.q = 999;
    source.tensors[0].values[0] = 999;
    expect(JSON.stringify(saved)).toBe(before);
    expect(state).toEqual(fixture.defaultState);
  });
});
