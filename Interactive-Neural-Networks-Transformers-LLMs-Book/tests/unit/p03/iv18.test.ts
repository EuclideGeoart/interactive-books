import { describe, expect, test } from 'vitest';
import fixture from '../../../fixtures/p03/iv18.json';
import { DEFAULT_IV18, deriveIV18 } from '../../../src/parts/p03/model/iv18';
import { byId, contract, defined, detachedTrace, fields, rational, rejected, rounded } from './support';

type Result = ReturnType<typeof defined>;
const values = (r: Result, name: string) => byId(r, name).values as number[];
function array(r: Result, name: string, expected: string[]) {
  const actual = values(r, name); expect(actual).toHaveLength(expected.length);
  expected.forEach((value, i) => rounded(actual[i], rational(value)));
}

describe('IV-18 literal indicator partials and actual simultaneous history — authored, unexecuted', () => {
  test('exact eighteen-field default', () => {
    expect(DEFAULT_IV18).toEqual(fixture.defaultState); expect(Object.keys(DEFAULT_IV18)).toHaveLength(18);
  });
  test.each(fixture.cases)('$id: hand rational authority for all parameter partials and first step', example => {
    const state = { ...DEFAULT_IV18, ...example.patch }, result = defined(deriveIV18, state), o = result.outputs;
    contract(result);
    expect(Object.keys(o).slice(0, 4)).toEqual(['initialLoss', 'finalLoss', 'steps', 'updatedRows']);
    rounded(o.initialLoss, Math.LN2); expect(o.steps).toBe(state.steps);
    const initial = example.initial as Record<string, string | string[]>;
    const final = example.final as Record<string, string | string[]>;
    for (const [key, expected] of Object.entries(initial)) {
      if (key === 'dB') rounded(o.dB, rational(expected as string));
      else array(result, key === 'dE' || key === 'dU' || key === 'dZ' ? `step1_${key}` : `initial_${key}`, expected as string[]);
    }
    for (const [key, expected] of Object.entries(final)) {
      if (key === 'b') rounded(o.finalB, rational(expected as string));
      else array(result, key === 'E' ? 'finalE' : key === 'u' ? 'finalU' : `step${state.steps}_${key}`, expected as string[]);
    }
    for (const prefix of ['initial', `step${state.steps}`]) {
      expect(byId(result, `${prefix}_X`).shape).toEqual([1, state.T, 2]); expect(byId(result, `${prefix}_X`).axes).toEqual(['B', 'T', 'D']);
      for (const suffix of ['logits', 'probabilities']) {
        expect(byId(result, `${prefix}_${suffix}`).shape).toEqual([1, state.T]); expect(byId(result, `${prefix}_${suffix}`).axes).toEqual(['B', 'T']);
      }
    }
    expect(byId(result, 'targets').shape).toEqual([1, state.T]); expect(byId(result, 'targets').axes).toEqual(['B', 'T']);
    expect(byId(result, 'step1_dE').axes).toEqual(['Vocab', 'D']); expect(byId(result, 'step1_dU').shape).toEqual([1, 2]); expect(byId(result, 'step1_dU').axes).toEqual(['Output', 'D']);
    const gradient = values(result, 'step1_dE');
    gradient.forEach((g, j) => expect(o[`dE${Math.floor(j / 2)}${j % 2}`]).toBe(g));
    expect([o.dU0, o.dU1]).toEqual(values(result, 'step1_dU'));
    expect(result.steps.every(s => s.state === undefined)).toBe(true);
  });
  test('default scatter contributions, running sums and complete old update operands', () => {
    const result = defined(deriveIV18, DEFAULT_IV18);
    const first = result.steps.find(s => s.id === 'step1_scatter_0')!, second = result.steps.find(s => s.id === 'step1_scatter_1')!, third = result.steps.find(s => s.id === 'step1_scatter_2')!;
    rounded(first.outputs.contribution0, -1 / 6); expect(first.outputs.contribution1 === 0).toBe(true);
    rounded(first.outputs.runningE20, -1 / 6); rounded(second.outputs.runningE00, 1 / 6); rounded(third.outputs.runningE20, -1 / 3);
    rounded(third.outputs.runningU0, -1 / 6); rounded(third.outputs.runningU1, -1 / 3); rounded(third.outputs.runningB, -1 / 6);
    for (const step of [first, second, third]) expect([step.inputs.oldU0, step.inputs.oldU1]).toEqual([1, 0]);
    const update = result.steps.find(s => s.id === 'step1_update')!;
    expect([update.inputs.oldE00, update.inputs.oldE01, update.inputs.oldE10, update.inputs.oldE11, update.inputs.oldE20, update.inputs.oldE21]).toEqual([1, 0, 0, 1, 1, 1]);
    expect([update.inputs.oldU0, update.inputs.oldU1, update.inputs.oldB, update.inputs.eta]).toEqual([1, 0, -1, 0.25]);
    rounded(update.inputs.dE00, 1 / 6); rounded(update.inputs.dE20, -1 / 3); rounded(update.inputs.dU0, -1 / 6); rounded(update.inputs.dU1, -1 / 3); rounded(update.inputs.dB, -1 / 6);
    const logits = values(result, 'step1_logits'); rounded(logits[0], 73 / 288); rounded(logits[1], 23 / 576); rounded(logits[2], 73 / 288);
    // Exact expression from hand algebra; no measured digits or log(probability).
    rounded(result.outputs.finalLoss, (2 * Math.log1p(Math.exp(-73 / 288)) + Math.log1p(Math.exp(23 / 576))) / 3);
    expect(result.outputs.updatedRows).toBe(2);
  });
  test('all three actual steps have fresh features, logits, losses, full snapshots and untouched row1', () => {
    const state = { ...DEFAULT_IV18, steps: 3 }, result = defined(deriveIV18, state);
    const E = values(result, 'EHistory'), U = values(result, 'UHistory'), bias = values(result, 'bHistory'), losses = values(result, 'lossHistory');
    expect(byId(result, 'EHistory').shape).toEqual([4, 3, 2]); expect(byId(result, 'EHistory').axes).toEqual(['Snapshot', 'Vocab', 'D']);
    expect(byId(result, 'UHistory').shape).toEqual([4, 1, 2]); expect(byId(result, 'UHistory').axes).toEqual(['Snapshot', 'Output', 'D']);
    expect(losses).toHaveLength(4); expect(losses[0]).toBe(result.outputs.initialLoss); expect(losses[3]).toBe(result.outputs.finalLoss);
    for (let k = 0; k <= 3; k++) {
      expect(E.slice(k * 6 + 2, k * 6 + 4)).toEqual([0, 1]);
      const prefix = k === 0 ? 'initial' : `step${k}`;
      expect(byId(result, `${prefix}_X`).shape).toEqual([1, 3, 2]); expect(byId(result, `${prefix}_X`).axes).toEqual(['B', 'T', 'D']);
      const h = values(result, `${prefix}_X`), z = values(result, `${prefix}_logits`);
      expect(h).toEqual([...E.slice(k * 6 + 4, k * 6 + 6), ...E.slice(k * 6, k * 6 + 2), ...E.slice(k * 6 + 4, k * 6 + 6)]);
      z.forEach((v, t) => rounded(v, U[k * 2] * h[2 * t] + U[k * 2 + 1] * h[2 * t + 1] + bias[k]));
      const bce = z.map((v, t) => Math.max(v, 0) - v * state[`y${t}` as keyof typeof state] + Math.log1p(Math.exp(-Math.abs(v))));
      rounded(losses[k], (bce[0] + bce[1] + bce[2]) / 3);
      if (k > 0) {
        expect(values(result, `step${k}_dE`).slice(2, 4).every(v => v === 0)).toBe(true);
        const old = result.steps.find(s => s.id === `step${k}_update`)!.inputs;
        E.slice((k - 1) * 6, k * 6).forEach((v, j) => {
          expect(old[`oldE${Math.floor(j / 2)}${j % 2}`]).toBe(v);
          rounded(E[k * 6 + j], v - state.eta * old[`dE${Math.floor(j / 2)}${j % 2}`]);
        });
        expect(old.oldU0).toBe(U[(k - 1) * 2]); expect(old.oldU1).toBe(U[(k - 1) * 2 + 1]); expect(old.oldB).toBe(bias[k - 1]);
        rounded(U[k * 2], old.oldU0 - state.eta * old.dU0); rounded(U[k * 2 + 1], old.oldU1 - state.eta * old.dU1); rounded(bias[k], old.oldB - state.eta * old.dB);
      }
    }
    expect(E.slice(6, 12)).not.toEqual(E.slice(12, 18));
    expect(byId(result, 'initialU').shape).toEqual([1, 2]); expect(byId(result, 'initialU').axes).toEqual(['Output', 'D']);
    expect(byId(result, 'targets').shape).toEqual([1, 3]); expect(byId(result, 'ids').dtype).toBe('int32');
  });
  test('eta zero preserves parameters exactly and row values beyond editor bounds remain real history', () => {
    const idle = defined(deriveIV18, { ...DEFAULT_IV18, eta: 0, steps: 3 });
    expect(values(idle, 'finalE')).toEqual(values(idle, 'initialE')); expect(values(idle, 'finalU')).toEqual([1, 0]); expect(idle.outputs.finalB).toBe(-1);
    expect(values(idle, 'lossHistory')).toEqual(Array(4).fill(idle.outputs.initialLoss)); rounded(idle.outputs.initialLoss, Math.LN2); expect(idle.outputs.updatedRows).toBe(0);
    const wide = defined(deriveIV18, { ...DEFAULT_IV18, T: 1, i0: 0, e00: 4, e01: 4, u0: 4, u1: -4, b: -4, eta: 1, steps: 2 });
    expect(values(wide, 'EHistory')[6]).toBeGreaterThan(4); expect(values(wide, 'UHistory')[2]).toBeGreaterThan(4);
    expect(values(wide, 'step1_logits')[0]).toBeGreaterThan(50);
    expect(values(wide, 'step1_probabilities')[0]).toBe(1);
    expect(values(wide, 'step2_dZ')[0]).toBe(0);
    expect(wide.outputs.finalLoss).toBeGreaterThan(0); expect(wide.outputs.finalLoss).toBeLessThan(1e-20);
    contract(wide);
  });
  test('real sigmoid tails and stored subtraction have separate authority, never relaxed relative budgets', () => {
    const negative = defined(deriveIV18, { ...DEFAULT_IV18, T: 1, i0: 0, e00: -4, e01: -4, u0: 4, u1: 4, b: -4, y0: 0, eta: 0 });
    expect(values(negative, 'initial_logits')).toEqual([-36]);
    const p = values(negative, 'initial_probabilities')[0]; expect(p).toBeGreaterThan(1e-16); expect(p).toBeLessThan(1e-15);
    expect(values(negative, 'step1_dZ')[0]).toBe(p); expect(negative.outputs.initialLoss).toBeGreaterThan(0);
    rounded(negative.outputs.initialLoss, Math.log1p(Math.exp(-36)));
    const positive = defined(deriveIV18, { ...DEFAULT_IV18, T: 1, i0: 0, e00: 4, e01: 4, u0: 4, u1: 4, b: 4, y0: 1, eta: 0 });
    expect(values(positive, 'initial_logits')).toEqual([36]);
    expect(values(positive, 'step1_dZ')[0]).toBe(values(positive, 'initial_probabilities')[0] - 1);
    rounded(positive.outputs.initialLoss, Math.log1p(Math.exp(-36)));
  });
  test('all eighteen own finite fields and inactive IDs/targets validate before selection', () => {
    const bounds = Object.fromEntries(Object.keys(DEFAULT_IV18).map(k => [k, k === 'T' || k === 'steps' ? [1, 3] : k.startsWith('i') ? [0, 2] : k.startsWith('y') || k === 'eta' ? [0, 1] : [-4, 4]])) as Record<string, [number, number]>;
    fields(deriveIV18, DEFAULT_IV18, bounds, ['T', 'steps', 'i0', 'i1', 'i2', 'y0', 'y1', 'y2']);
    for (const patch of fixture.badPatches) rejected(deriveIV18, { ...DEFAULT_IV18, ...patch });
    detachedTrace(deriveIV18, DEFAULT_IV18, { T: 2, i1: 2, steps: 3 });
  });
});
