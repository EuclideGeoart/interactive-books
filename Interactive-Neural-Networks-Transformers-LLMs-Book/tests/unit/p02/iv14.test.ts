import { describe, expect, test } from 'vitest';
import fixture from '../../../fixtures/p02/iv14.json';
import exactAuthority from '../../../fixtures/p02/iv09.json';
import { DEFAULT_IV14, deriveIV14 } from '../../../src/parts/p02/model/iv14';
import { DEFAULT_IV09, deriveIV09 } from '../../../src/parts/p02/model/iv09';
import { byId, defined, exact, recordContract } from '../p01/support';
import { detachedTrace, exactArray, fixedFields } from './vector-test-support';

// TEST DATA — NOT FRAMEWORK EXECUTION EVIDENCE. No Torch import or execution.
describe('IV-14 unchanged manual authority — authored, unexecuted', () => {
  test('the optional comparison adds no hidden parameters or mandatory framework result', () => {
    expect(DEFAULT_IV14).toEqual(exactAuthority.defaultState);
    expect(DEFAULT_IV14).toBe(DEFAULT_IV09);
    expect(Object.keys(DEFAULT_IV14)).toHaveLength(12);
    expect(fixture.defaultFrameworkStatus).toBe('NOT RUN');
    expect(fixture.evidence).toBe('TEST DATA — NOT FRAMEWORK EXECUTION EVIDENCE');
  });
  test.each(exactAuthority.cases)('$id: transparently reused independent exact IV-09 expectations', example => {
    const state = { ...DEFAULT_IV14, ...example.patch };
    const result = defined(deriveIV14, state), old = defined(deriveIV09, state);
    recordContract(result);
    expect(result.outputs).toEqual(old.outputs);
    for (const [key, value] of Object.entries(example.scalars)) exact(result.outputs[key], value);
    for (const [key, tensor] of Object.entries({ z: 'z', a: 'a', slopes: 'slopes', dW: 'dW', dX: 'dX', dB: 'dB', dV: 'dV' })) {
      exactArray(result, tensor, example.arrays[key as keyof typeof example.arrays]);
      expect(byId(result, tensor).shape).toEqual(byId(old, tensor).shape);
      expect(byId(result, tensor).axes).toEqual(byId(old, tensor).axes);
    }
    expect(result.tensors.every(t => /IV-14.*IV-09/.test(t.provenance))).toBe(true);
    expect(result.steps.every(step => /IV-14.*IV-09/.test(step.explanation))).toBe(true);
    expect(result.steps.map(step => ({ ...step, explanation: '' }))).toEqual(old.steps.map(step => ({ ...step, explanation: '' })));
    expect(result.outputs).not.toHaveProperty('frameworkLoss');
    expect(result.outputs).not.toHaveProperty('agrees');
  });
  test('own finite fields, exact bounds, no matrix/axis overrides', () => fixedFields(deriveIV14, DEFAULT_IV14));
  test('new comparison wrapper does not mutate prior manual snapshots', () => detachedTrace(deriveIV14, DEFAULT_IV14, { b1: 2 }));
});
