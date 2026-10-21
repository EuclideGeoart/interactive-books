import { describe, expect, test } from 'vitest';
import fixture from '../../../fixtures/p02/iv13.json';
import { DEFAULT_IV13, deriveIV13 } from '../../../src/parts/p02/model/iv13';
import { byId, defined, exact, rational, recordContract, rejected } from '../p01/support';
import { detachedTrace } from './vector-test-support';
import { rounded, startingFields } from './optimizer-test-support';

describe('IV-13 independent optimizer histories and hand root enclosures — authored, unexecuted', () => {
  test('eight starting fields, always zero initial memory', () => {
    expect(DEFAULT_IV13).toEqual(fixture.defaultState);
  });
  test.each(fixture.cases)('$id', example => {
    const state = { ...DEFAULT_IV13, ...example.patch };
    const result = defined(deriveIV13, state);
    recordContract(result);
    expect(Object.keys(result.outputs).slice(0, 4)).toEqual(['finalW', 'finalLoss', 'initialLoss', 'totalLossChange']);
    const path = byId(result, 'path'), memory = byId(result, 'optimizerMemory');
    expect(path.shape).toEqual([state.steps + 1, 3]);
    expect(path.axes).toEqual(['time', 'update_w_full_loss']);
    expect(memory.shape).toEqual([state.steps + 1, 4]);
    expect(memory.axes).toEqual(['time', 't_velocity_m_v']);
    expect(memory.values.slice(0, 4)).toEqual([0, 0, 0, 0]);
    const compare = state.method === 0 ? (a: number, b: number) => expect(a === b).toBe(true) : rounded;
    example.w.forEach((w, index) => {
      expect(path.values[3 * index]).toBe(index);
      compare(Number(path.values[3 * index + 1]), rational(w));
      compare(Number(path.values[3 * index + 2]), rational(example.loss[index]));
    });
    const rows = result.steps.slice(1);
    expect(rows).toHaveLength(state.steps);
    rows.forEach((step, index) => {
      expect(step.id).toBe(`update_${index + 1}`);
      const o = step.outputs, previous = result.steps[index].outputs;
      compare(o.currentW, rational(example.w[index]));
      compare(o.gradient, rational(example.w[index]));
      compare(o.nextW, rational(example.w[index + 1]));
      compare(o.fullLossBefore, rational(example.loss[index]));
      compare(o.fullLossAfter, rational(example.loss[index + 1]));
      for (const [old, key] of [['oldVelocity', 'velocity'], ['oldM', 'm'], ['oldV', 'v'], ['oldT', 't']]) {
        expect(step.inputs[old]).toBe(previous[key]);
        expect(o[old]).toBe(previous[key]);
      }
      if (state.method === 0) {
        exact(o.velocity, example.velocity![index]);
        expect(o.retainedVelocity).toBe(state.beta * previous.velocity);
        expect(o.m).toBe(0); expect(o.v).toBe(0); expect(o.t).toBe(0);
        expect(o).not.toHaveProperty('mHat');
      } else {
        expect(o.t).toBe(index + 1);
        for (const key of ['m', 'v', 'mHat', 'vHat', 'denominator', 'delta'] as const) rounded(o[key], rational(example[key]![index]));
        expect(o.denominator).toBe(o.rootVHat + state.epsilon);
        expect(o.correction1).toBe(1 - state.beta1 ** (index + 1));
        expect(o.correction2).toBe(1 - state.beta2 ** (index + 1));
        expect(o.velocity).toBe(0);
      }
      expect(memory.values.slice(4 * (index + 1), 4 * (index + 2))).toEqual([o.t, o.velocity, o.m, o.v]);
      expect(o.parameterChange === -o.delta).toBe(true);
      expect(o.lossChange).toBe(o.fullLossAfter - o.fullLossBefore);
    });
    compare(result.outputs.finalW, rational(example.w.at(-1)!));
    compare(result.outputs.finalLoss, rational(example.loss.at(-1)!));
    expect(result.outputs.totalLossChange).toBe(result.outputs.finalLoss - result.outputs.initialLoss);
    expect(result.steps.every(step => step.state === undefined)).toBe(true);
  });
  test('default Adam second step has the hand rational moments and independently squared root bounds', () => {
    const result = defined(deriveIV13, { ...DEFAULT_IV13, method: 1 });
    const second = result.steps[2].outputs, hand = fixture.adamSecond;
    for (const key of ['m', 'v', 'mHat', 'vHat'] as const) rounded(second[key], rational(hand[key]));
    exact(second.correction1, hand.correction); exact(second.correction2, hand.correction);
    for (const [key, interval] of [
      ['rootVHat', hand.sqrtVHat], ['denominator', hand.denominator], ['delta', hand.delta], ['nextW', hand.w], ['fullLossAfter', hand.loss],
    ] as const) {
      expect(second[key]).toBeGreaterThan(Number(interval[0]));
      expect(second[key]).toBeLessThan(Number(interval[1]));
    }
    expect(Number(hand.sqrtVHat[0]) ** 2).toBeLessThan(rational(hand.vHat));
    expect(Number(hand.sqrtVHat[1]) ** 2).toBeGreaterThan(rational(hand.vHat));
    expect(result.outputs.totalLossChange).not.toBe(result.outputs.lossChange);
  });
  test('zero gradient does not erase momentum memory; eta zero still advances Adam time', () => {
    const memory = defined(deriveIV13, { ...DEFAULT_IV13, eta: 1 });
    exact(memory.steps[1].outputs.nextW, '0');
    exact(memory.steps[2].outputs.gradient, '0');
    exact(memory.steps[2].inputs.oldVelocity, '1');
    exact(memory.steps[2].outputs.velocity, '1/2');
    exact(memory.steps[2].outputs.nextW, '-1/2');
    exact(memory.steps[2].outputs.fullLossAfter, '1/8');
    const idle = defined(deriveIV13, { ...DEFAULT_IV13, method: 1, eta: 0, steps: 6 });
    expect(idle.outputs.finalW).toBe(1);
    expect(idle.outputs.t).toBe(6);
    expect(idle.outputs.m).toBeGreaterThan(0);
    expect(idle.outputs.v).toBeGreaterThan(0);
  });
  test('sign symmetry changes first moments/velocity but not second moments or losses', () => {
    for (const method of [0, 1]) {
      const positive = defined(deriveIV13, { ...DEFAULT_IV13, method });
      const negative = defined(deriveIV13, { ...DEFAULT_IV13, method, w: -1 });
      rounded(negative.outputs.finalW, -positive.outputs.finalW);
      rounded(negative.outputs.finalLoss, positive.outputs.finalLoss);
      for (const [index, step] of positive.steps.slice(1).entries()) {
        const n = negative.steps[index + 1].outputs;
        rounded(n.velocity, -step.outputs.velocity);
        rounded(n.m, -step.outputs.m);
        rounded(n.v, step.outputs.v);
      }
    }
  });
  test('inactive method fields remain required/bounded, no custom memory or hidden resume', () => {
    startingFields(deriveIV13, DEFAULT_IV13, { w: [-10, 10], eta: [0, 1], method: [0, 1], beta: [0, 0.99], beta1: [0, 0.99], beta2: [0, 0.99], epsilon: [1e-8, 1], steps: [1, 6] }, ['method', 'steps']);
    for (const method of [0, 1]) for (const patch of fixture.badPatches) rejected(deriveIV13, { ...DEFAULT_IV13, method, ...patch });
    const before = defined(deriveIV13, DEFAULT_IV13);
    defined(deriveIV13, { ...DEFAULT_IV13, method: 1, steps: 6 });
    expect(deriveIV13(DEFAULT_IV13)).toEqual(before);
  });
  test('stored optimizer histories are detached from later edits', () => detachedTrace(deriveIV13, DEFAULT_IV13, { method: 1, steps: 6 }));
});
