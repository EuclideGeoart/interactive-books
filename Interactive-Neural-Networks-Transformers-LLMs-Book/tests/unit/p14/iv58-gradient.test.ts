// SOURCE ONLY — all imports, actual roots/endpoints, oracles and assertions UNRUN.
import { describe, expect, it } from 'vitest';
import { resolve } from 'node:path';
import { DEFAULT_IV58, deriveIV58 } from '../../../src/parts/p14/model/iv58';
import { ROOT, defined, launch, python } from '../p13/a_support';
import { clone, transport } from '../p13/float_support';
import { actualIV58GradientPacket } from './iv58-gradient';
const authorityPath = resolve(ROOT, 'oracle/p14/iv58_exact.py');
function reject(state: unknown, record: unknown, packet: unknown) {
  const query = launch([authorityPath, '--gradient', '-'], transport({ state, record, packet }));
  expect(query.error).toBeUndefined(); expect(query.status).toBe(1); const report = JSON.parse(query.stdout); expect(report.status).toBe('verification-failed'); return report;
}
describe('IV58 narrow default six-score centered difference — SOURCE ONLY, UNRUN', () => {
  it('binds the complete actual central and both full endpoints before all six zero conclusions', () => {
    const state = { ...DEFAULT_IV58 }, record = defined(deriveIV58(state)), packet = actualIV58GradientPacket(record);
    expect(Object.keys(packet)).toEqual(['h', 'state', 'plus', 'minus', 'difference', 'denominator', 'central', 'gradient']);
    for (const endpoint of [packet.plus, packet.minus]) {
      expect(Object.keys(endpoint)).toEqual(['state', 'evaluation', 'steps']);
      expect(Object.keys(endpoint.evaluation)).toEqual(['state', 'complement', 'products', 'scores', 'means', 'criterionMeans', 'ranks', 'passes', 'criterionDifference', 'criterionDisagreement', 'aggregateDifference', 'aggregateDisagreement', 'weightGradient', 'tensors']);
      expect(endpoint.steps).toHaveLength(33); expect(endpoint.evaluation.tensors).toHaveLength(13);
      for (const key of Object.keys(state) as Array<keyof typeof state>) if (key !== 'w') {
        expect(Object.is(endpoint.state[key], state[key])).toBe(true); expect(Object.is(endpoint.evaluation.state[key], state[key])).toBe(true);
      }
    }
    const report = JSON.parse(python([authorityPath, '--gradient', '-'], transport({ state, record, packet })));
    expect(Object.keys(report)).toEqual(['status', 'chapter', 'scope', 'parameter', 'targets', 'truncation', 'rounding', 'residual']);
    expect(report).toEqual({ status: 'verified-gradient', chapter: 'IV-58', scope: 'complete-central-and-endpoint-records', parameter: 'w', targets: 6, truncation: 0, rounding: 0, residual: 0 });
    // Only the preceding whole-record independent verdict admits the prior zero claim.
    expect(packet.plus.state.w).toBe(769 / 1024); expect(packet.minus.state.w).toBe(767 / 1024);
    expect(packet.plus.evaluation.complement).toBe(255 / 1024); expect(packet.minus.evaluation.complement).toBe(257 / 1024);
    expect(packet.plus.evaluation.scores).toEqual([1538 / 1024, 1279 / 1024, 510 / 1024, 1793 / 1024]);
    expect(packet.minus.evaluation.scores).toEqual([1534 / 1024, 1281 / 1024, 514 / 1024, 1791 / 1024]);
    expect(packet.plus.evaluation.means).toEqual([2817 / 2048, 2303 / 2048]); expect(packet.minus.evaluation.means).toEqual([2815 / 2048, 2305 / 2048]);
    expect(packet.central).toEqual([2, -1, -2, 1, .5, -.5]); for (let i = 0; i < 6; i++) expect(Object.is(packet.central[i], packet.gradient[i])).toBe(true);
    expect(packet.plus.evaluation.passes[1]).toBe(0); expect(packet.minus.evaluation.passes[1]).toBe(1); expect(record.outputs.rubric_pass_A1_pass).toBe(1);
  });
  it('rejects isolated omissions, metadata, raw-copy, decision and score sensitivity corruption', () => {
    const state = { ...DEFAULT_IV58 }, record = defined(deriveIV58(state)), packet = actualIV58GradientPacket(record);
    expect(JSON.parse(python([authorityPath, '--gradient', '-'], transport({ state, record, packet }))).status).toBe('verified-gradient');
    const edits: Array<(p: typeof packet) => void> = [
      p => { p.h *= 2; }, p => { p.state.scoreA01 = -0; }, p => { p.plus.state.scoreB00 = -0; }, p => { p.minus.state.tau = 1; },
      p => { p.plus.evaluation.state.scoreA01 = -0; }, p => { p.plus.evaluation.complement = .25; }, p => { p.plus.evaluation.products[0] = 0; },
      p => { p.plus.evaluation.scores[1] = 1.25; }, p => { p.plus.evaluation.means[0] += .01; }, p => { p.plus.evaluation.ranks[0] = -1; },
      p => { p.plus.evaluation.passes[1] = 1; }, p => { p.minus.evaluation.criterionDifference[0] = -1; }, p => { p.minus.evaluation.aggregateDisagreement[0] = 0; },
      p => { p.plus.evaluation.tensors.pop(); }, p => { p.plus.evaluation.tensors[0].provenance += ' changed'; },
      p => { p.plus.steps[0].explanation += ' changed'; }, p => { p.minus.steps.reverse(); }, p => { p.plus.steps[0].outputs.complement = .25; },
      p => { p.difference[5] += p.h; }, p => { p.denominator = -p.denominator; }, p => { p.central.pop(); }, p => { p.gradient[0] = -2; },
    ];
    for (const edit of edits) { const bad = clone(packet); edit(bad); expect(transport(bad)).not.toBe(transport(packet)); reject(state, record, bad); }
    reject(state, record, { ...packet, extra: 0 }); reject(state, record, { state: packet.state, h: packet.h, plus: packet.plus, minus: packet.minus, difference: packet.difference, denominator: packet.denominator, central: packet.central, gradient: packet.gradient });
  });
  it('withholds the zero budget outside all ten exact default raw WORDS', () => {
    for (const patch of [{ w: .5 }, { w: .25 }, { tau: 1 }, { scoreA00: 1 }, { scoreA01: -0 }, { scoreB00: -0 }]) {
      const state = { ...DEFAULT_IV58, ...patch }, record = defined(deriveIV58(state)), packet = actualIV58GradientPacket(record); reject(state, record, packet);
    }
  });
  it('verifies a malformed central record before looking at an absent packet', () => {
    const state = { ...DEFAULT_IV58 }, record = defined(deriveIV58(state)), bad = clone(record); bad.steps[0].label += ' changed';
    const centralFailure = reject(state, bad, null), packetFailure = reject(state, record, null);
    expect(centralFailure.reason).toContain('record.steps[0].label'); expect(centralFailure.reason).not.toBe(packetFailure.reason);
  });
});
