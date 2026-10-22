// SOURCE ONLY — all imports, actual records/endpoints/native calls/oracles/assertions UNRUN.
import { describe, expect, it } from 'vitest';
import { resolve } from 'node:path';
import { DEFAULT_IV57, deriveIV57 } from '../../../src/parts/p14/model/iv57';
import { ROOT, defined, launch, python } from '../p13/a_support';
import { clone, transport } from '../p13/float_support';
import { actualIV57GradientPacket } from './iv57-gradient';
const authorityPath = resolve(ROOT, 'oracle/p14/iv57_decimal.py');
describe('IV57 narrow default paired nonlinear cancellation — SOURCE ONLY, UNRUN', () => {
  for (const coordinate of [0, 1]) it(`complete central and both actual policy-${coordinate} endpoint helpers BEFORE zero`, () => {
    const state = { ...DEFAULT_IV57 }, record = defined(deriveIV57(state)), packet = actualIV57GradientPacket(record, coordinate);
    expect(Object.keys(packet)).toEqual(['coordinate', 'h', 'state', 'elementary', 'plus', 'minus', 'difference', 'denominator', 'central', 'gradient']);
    for (const endpoint of [packet.plus, packet.minus]) {
      expect(Object.keys(endpoint)).toEqual(['state', 'evaluation', 'steps']);
      expect(Object.keys(endpoint.evaluation)).toEqual(['state', 'loss', 'margin', 'probability', 'complement', 'formalGradient', 'effectiveGradient', 'mask', 'elementary', 'tensors']);
      expect(endpoint.steps).toHaveLength(16); expect(endpoint.evaluation.tensors).toHaveLength(11); expect(endpoint.evaluation.elementary).toHaveLength(6);
    }
    const report = JSON.parse(python([authorityPath, '--gradient', '-'], transport({ state, record, packet })));
    expect(report.status).toBe('verified-gradient'); expect(report.scope).toBe('complete-central-and-endpoint-records');
    expect(report.coordinate).toBe(coordinate); expect(report.arithmetic).toBe('admitted-native-words-with-exact-RN-replay');
    // Only the preceding complete independent verdict admits the paired/grid/WORD-zero conclusion.
    for (const index of [4, 5]) for (const field of ['input', 'output'] as const) expect(Object.is(packet.plus.evaluation.elementary[index][field], packet.minus.evaluation.elementary[index][field])).toBe(true);
    expect(Object.is(packet.central, packet.gradient)).toBe(true); expect(packet.central).toBe(coordinate === 0 ? -.5 : .5);
    expect(report.truncation).toBe(0); expect(report.rounding).toBe(0); expect(report.residual).toBe(0);
  });
  it('rejects incomplete endpoint/copy/prose/native/FD evidence rather than returning a scalar pass', () => {
    const state = { ...DEFAULT_IV57 }, record = defined(deriveIV57(state)), packet = actualIV57GradientPacket(record);
    expect(JSON.parse(python([authorityPath, '--gradient', '-'], transport({ state, record, packet }))).status).toBe('verified-gradient');
    const edits: Array<(p: typeof packet) => void> = [
      p => { p.coordinate = 2; }, p => { p.h *= 2; }, p => { p.state.beta = -0; },
      p => { p.elementary[0].output += .01; }, p => { p.elementary.reverse(); },
      p => { p.plus.state.policyB -= p.h; }, p => { p.plus.evaluation.state.referenceA -= p.h; },
      p => { p.plus.evaluation.elementary[4].input = 0; }, p => { p.plus.evaluation.elementary[5].output += .01; },
      p => { p.plus.evaluation.tensors.pop(); }, p => { p.plus.evaluation.tensors[0].provenance += ' changed'; },
      p => { p.plus.steps[0].explanation += ' changed'; }, p => { p.minus.steps.reverse(); },
      p => { p.plus.evaluation.effectiveGradient[2] = -0; }, p => { p.plus.evaluation.mask[2] = 1; },
      p => { p.gradient += .01; }, p => { p.difference += p.h; }, p => { p.denominator = -p.denominator; }, p => { p.central += .01; },
    ];
    for (const edit of edits) {
      const bad = clone(packet); expect(transport(bad)).toBe(transport(packet)); edit(bad); expect(transport(bad)).not.toBe(transport(packet));
      const query = launch([authorityPath, '--gradient', '-'], transport({ state, record, packet: bad }));
      expect(query.error).toBeUndefined(); expect(query.status).toBe(1); expect(JSON.parse(query.stdout).status).toBe('verification-failed');
    }
  });
  it('withholds zero outside the exact raw state, label, scale and policy-coordinate scope', () => {
    for (const patch of [{ policyA: -3 }, { preferred: 1 }, { beta: 0 }, { beta: -0 }, { beta: 2 }, { referenceA: -3 }]) {
      const state = { ...DEFAULT_IV57, ...patch }, record = defined(deriveIV57(state)), packet = actualIV57GradientPacket(record);
      const query = launch([authorityPath, '--gradient', '-'], transport({ state, record, packet }));
      expect(query.error).toBeUndefined(); expect(query.status).toBe(1); expect(JSON.parse(query.stdout).status).toBe('verification-failed');
    }
  });
});
