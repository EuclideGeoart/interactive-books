import { describe, expect, test } from 'vitest';
import fixture from '../../../fixtures/p02/iv07.json';
import forwardFixture from '../../../fixtures/p02/iv06.json';
import { DEFAULT_IV07, deriveIV07 } from '../../../src/parts/p02/model/iv07';
import { traceFrom } from '../../../src/platform/trace';
import { byId, defined, exact, recordContract, rejected, rejectMalformedScalars } from '../p01/support';

const reverseIds = ['loss_error', 'error_prediction', 'error_y', 'prediction_r', 'prediction_s', 'r_b', 'r_q', 's_left', 's_right', 'q_w', 'q_x'];

describe('IV-07 independent expanded-polynomial adjoints — authored, unexecuted', () => {
  test('exports the input contract without optimizer or update state', () => {
    expect(DEFAULT_IV07).toEqual(fixture.defaultState);
  });

  test.each(fixture.cases)('$id: exact partials, edge contributions and running accumulators', example => {
    const result = defined(deriveIV07, { ...fixture.defaultState, ...example.patch });
    recordContract(result);
    expect(Object.keys(result.outputs).slice(0, 4)).toEqual(["loss", "adjQ", "adjW", "adjX"]);
    for (const [key, expected] of Object.entries(example.expected)) {
      exact(result.outputs[key], expected);
      exact(byId(result, key).values[0], expected);
    }
    const forward = forwardFixture.cases.find(item => item.id === example.id)!;
    for (const [key, value] of Object.entries(forward.expected)) exact(result.outputs[key], value);
    const edges = ['r_q', 's_left', 's_right'];
    for (const [index, edge] of edges.entries()) {
      const step = result.steps.find(item => item.id === `reverse_${edge}`)!;
      exact(result.outputs[`contribution_${edge}`], example.contributions[index]);
      exact(result.outputs[`after_${edge}`], example.accumulators[index]);
      exact(result.outputs[`before_${edge}`], index === 0 ? '0' : example.accumulators[index - 1]);
      exact(step.inputs.prior, index === 0 ? '0' : example.accumulators[index - 1]);
      exact(step.outputs.contribution, example.contributions[index]);
      exact(step.outputs.accumulator, example.accumulators[index]);
      exact(step.outputs.adjQ, example.accumulators[index]);
      exact(byId(result, `reverse_${edge}.accumulator`).values[0], example.accumulators[index]);
    }
    for (const [index, key] of ['qFromR', 'qFromSLeft', 'qFromSRight'].entries()) exact(result.outputs[key], example.contributions[index]);
    for (const [index, key] of ['qAfterR', 'qAfterSLeft', 'qAfterSRight'].entries()) exact(result.outputs[key], example.accumulators[index]);
    const gradients = ['adjX', 'adjW', 'adjB', 'adjY'].map(key => result.outputs[key]);
    for (const [id, shape, axes] of [
      ['inputJacobian', [1, 4], ['loss_component', 'input_component']],
      ['vjpRow', [1, 4], ['seed_row', 'input_component']],
      ['inputGradient', [4, 1], ['input_component', 'column']],
    ] as const) {
      expect(byId(result, id).shape).toEqual(shape);
      expect(byId(result, id).axes).toEqual(axes);
      expect(byId(result, id).values).toEqual(gradients);
    }
    expect(byId(result, 'seedRow').shape).toEqual([1, 1]);
    expect(byId(result, 'seedRow').values).toEqual([1]);
    for (const tensor of result.tensors.filter(item => !['inputJacobian', 'vjpRow', 'inputGradient'].includes(item.id))) {
      expect(tensor.shape).toEqual([1, 1]);
    }
    expect(result.steps.filter(step => step.id.startsWith('reverse_')).map(step => step.id))
      .toEqual(reverseIds.map(id => `reverse_${id}`));
    expect(result.steps.find(step => step.id === 'seed_loss')!.outputs).toEqual({ adjLoss: 1, adjQ: 0 });
    for (const id of ['q_w', 'q_x']) {
      const step = result.steps.find(item => item.id === `reverse_${id}`)!;
      exact(step.inputs.downstreamAdjoint, example.expected.adjQ);
      exact(step.inputs.prior, '0');
      exact(step.outputs.contribution, id === 'q_w' ? example.expected.adjW : example.expected.adjX);
    }
    // All saved steps after the forward pass must precede, never perform, updates.
    expect(result.steps.every(step => step.state === undefined || JSON.stringify(step.state) === JSON.stringify({ ...fixture.defaultState, ...example.patch }))).toBe(true);
  });

  test('cancellation is a sum of three nonzero terms, never overwrite or deduplication', () => {
    const result = defined(deriveIV07, { ...DEFAULT_IV07, w: -0.25 });
    expect([result.outputs.qFromR, result.outputs.qFromSLeft, result.outputs.qFromSRight]).toEqual([-0.25, 0.125, 0.125]);
    expect(result.outputs.adjQ === 0).toBe(true);
    expect(result.outputs.adjW === 0).toBe(true);
    expect(result.outputs.adjX === 0).toBe(true);
    expect(result.outputs.adjB).toBe(-0.25);
    expect(result.outputs.adjY).toBe(0.25);
  });

  test('all required fields reject invalid data, but the inclusive boundaries are legal', () => {
    rejectMalformedScalars(deriveIV07, fixture.defaultState);
    for (const patch of fixture.badPatches) rejected(deriveIV07, { ...fixture.defaultState, ...patch });
    for (const key of Object.keys(fixture.defaultState)) {
      const inherited = Object.assign(Object.create({ [key]: fixture.defaultState[key as keyof typeof fixture.defaultState] }), fixture.defaultState);
      delete inherited[key];
      rejected(deriveIV07, inherited);
      for (const value of [-100, 100]) recordContract(defined(deriveIV07, { ...fixture.defaultState, [key]: value }));
    }
    expect(deriveIV07({ ...DEFAULT_IV07, update: 1, eta: NaN })).toEqual(deriveIV07(DEFAULT_IV07));
  });

  test('derivation is pure and saved trace frames do not share mutable source data', () => {
    const state = Object.freeze({ ...DEFAULT_IV07 });
    const source = defined(deriveIV07, state);
    const saved = traceFrom(source);
    const before = JSON.stringify(saved);
    defined(deriveIV07, { ...state, y: 4 });
    expect(deriveIV07(state)).toEqual(source);
    if (saved.status !== 'defined') throw new Error('Defined record became unavailable.');
    expect(Object.isFrozen(saved.steps[0].outputs)).toBe(true);
    expect(Object.isFrozen(saved.tensors[0].values)).toBe(true);
    source.outputs.adjQ = 999;
    source.steps[0].outputs.q = 999;
    source.tensors[0].values[0] = 999;
    expect(JSON.stringify(saved)).toBe(before);
    expect(state).toEqual(fixture.defaultState);
  });
});
