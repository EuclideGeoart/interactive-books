// SOURCE ONLY — imports, calculations and assertions UNRUN.
import { describe, expect, it } from 'vitest';
import { NumericalFault } from '../../../src/platform/numerics';
import { decoderBlock, decoderTrace, evaluateDecoder } from '../../../src/parts/p15/model/decoder';
import { DEFAULT_IV59 } from '../../../src/parts/p15/model/iv59';
const gains = { q: 1, k: 1, v: 1, o: .5, f: .5 };
function fault(operation: () => unknown, code: string) {
  let caught: unknown; try { operation(); } catch (error) { caught = error; }
  expect(caught).toBeInstanceOf(NumericalFault); expect((caught as NumericalFault).code).toBe(code);
}
describe('Part XV actual feature block and trusted trace boundaries — SOURCE ONLY, UNRUN', () => {
  for (const [T, frames, nativeCount] of [[1, 42, 4], [2, 82, 8], [3, 124, 13]])
    it(`computes real T=${T} features with all namespaced evidence`, () => {
      const features = Array.from({ length: 2 * T }, (_, i) => i % 2 === 0 ? 1 : i / 8);
      const before = [...features], trace = decoderTrace(), r = decoderBlock(features, gains, trace, 'probe');
      expect(Object.keys(r)).toEqual(['features', 'gains', 'output', 'natives', 'tensors', 'texts']);
      expect(trace.steps).toHaveLength(frames); expect(r.tensors).toHaveLength(47); expect(r.natives).toHaveLength(nativeCount);
      expect(r.output.shape).toEqual([1, T, 2]); expect(r.output.axes).toEqual(['B', 'T', 'D']);
      expect(r.tensors.every(t => t.id.startsWith('probe_'))).toBe(true);
      expect(trace.steps.every(s => s.id.startsWith('probe_'))).toBe(true);
      expect(features).toEqual(before); expect(Object.isFrozen(features)).toBe(false);
      features[0] = 16; expect(r.features[0]).toBe(1); expect(Object.isFrozen(r.features)).toBe(true);
    });
  it('rejects holes, accessors, exotic arrays, extra properties and symbols before arithmetic', () => {
    const sparse = [1, 0]; delete sparse[1];
    const accessor = [1, 0]; let reads = 0;
    Object.defineProperty(accessor, '1', { get() { reads++; return 0; } });
    class Exotic extends Array<number> {}
    for (const features of [null, {}, [1], [1, 0, 2], new Float64Array([1, 0]), new Exotic(1, 0), sparse, accessor,
      Object.assign([1, 0], { extra: 0 }), Object.assign([1, 0], { [Symbol('extra')]: 0 })]) {
      const trace = decoderTrace(); fault(() => decoderBlock(features, gains, trace, 'probe'), 'INVALID_INPUT');
      expect(trace.steps).toHaveLength(0);
    }
    expect(reads).toBe(0);
  });
  it('keeps complete features, then gains, then ASCII prefix precedence', () => {
    fault(() => decoderBlock([17, NaN], gains, decoderTrace(), ''), 'NONFINITE');
    fault(() => decoderBlock([17, 0], { ...gains, f: NaN }, decoderTrace(), ''), 'INVALID_INPUT');
    fault(() => decoderBlock([1, 0], { ...gains, q: 2, f: NaN }, decoderTrace(), ''), 'NONFINITE');
    for (const prefix of ['', '1probe', 'é', 'a-b', 'A\n', 'A\r', 'A\u2028', 'A\u2029'])
      fault(() => decoderBlock([1, 0], gains, decoderTrace(), prefix), 'INVALID_INPUT');
    expect(decoderBlock([1, -0], gains, decoderTrace(), 'A_09').output.shape).toEqual([1, 1, 2]);
  });
  it('captures both trace operand sides once and retains signed-zero words', () => {
    let beforeReads = 0, afterReads = 0;
    const inputs = { get x() { beforeReads++; return beforeReads === 1 ? -0 : NaN; } };
    const outputs = { get y() { afterReads++; return afterReads === 1 ? -0 : NaN; } };
    const trace = decoderTrace(); trace.add('capture', 'label', 'equation', 'explanation', inputs, outputs);
    expect(beforeReads).toBe(1); expect(afterReads).toBe(1);
    expect(Object.is(trace.steps[0].inputs.x, -0)).toBe(true);
    expect(Object.is(trace.steps[0].outputs.y, -0)).toBe(true); expect(Object.is(trace.outputs.capture_y, -0)).toBe(true);
    fault(() => trace.add('capture', '', '', '', { x: NaN }, {}), 'INVALID_INPUT');
    for (let i = 1; i < 512; i++) trace.add(`step${i}`, '', '', '', {}, {});
    fault(() => trace.add('full', '', '', '', { x: NaN }, {}), 'NONFINITE');
    fault(() => trace.add('full', '', '', '', {}, {}), 'UNSUPPORTED_SIZE');
    expect(trace.steps).toHaveLength(512);
  });
  it('propagates an unknown observer error unchanged through both public evaluators', () => {
    const marker = new Error('observer identity');
    const trace = { outputs: {}, steps: [], add() { throw marker; } };
    for (const operation of [() => decoderBlock([1, 0], gains, trace, 'probe'),
      () => evaluateDecoder(DEFAULT_IV59, trace, 'probe')]) {
      let caught: unknown; try { operation(); } catch (error) { caught = error; }
      expect(caught).toBe(marker);
    }
  });
});
