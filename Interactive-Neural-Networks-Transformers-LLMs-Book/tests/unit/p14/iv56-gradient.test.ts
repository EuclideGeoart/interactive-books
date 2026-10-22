// SOURCE ONLY — actual central/helper/authority computations and assertions UNRUN.
import { describe, expect, it } from 'vitest';
import { resolve } from 'node:path';
import { DEFAULT_IV56, deriveIV56 } from '../../../src/parts/p14/model/iv56';
import { defined, ROOT, python } from '../p13/a_support';
import { transport } from '../p13/float_support';
import { actualIV56GradientPacket } from './iv56-gradient';
const authorityPath = resolve(ROOT, 'oracle/p14/iv56_exact.py');
describe('IV56 prior initial-factor V3, whole central and endpoints BEFORE zero — SOURCE ONLY, UNRUN', () => {
  for (const [rank, alpha] of [[1, 1], [2, 1], [2, 2]]) for (const updates of [0, 1, 2, 3]) it(`r${rank}/alpha${alpha}/U${updates} all A and B coordinates`, () => {
    const state = { ...DEFAULT_IV56, rank, alpha, updates }, record = defined(deriveIV56(state));
    for (const factor of [0, 1]) for (let coordinate = 0; coordinate < 2 * rank; coordinate++) {
      const packet = actualIV56GradientPacket(record, 0, factor, coordinate);
      const name = factor === 0 ? 'A' : 'B', center = packet[name][coordinate], plus = packet.plus[name][coordinate], minus = packet.minus[name][coordinate];
      expect(plus).toBeGreaterThan(center); expect(minus).toBeLessThan(center); expect(plus - center).toBe(packet.h); expect(center - minus).toBe(packet.h);
      if (factor === 0) expect(Object.is(packet.plus.evaluation.readout.trainHalfMSE, packet.minus.evaluation.readout.trainHalfMSE)).toBe(true);
      else expect(packet.plus.evaluation.readout.trainHalfMSE).not.toBe(packet.minus.evaluation.readout.trainHalfMSE);
      const report = JSON.parse(python([authorityPath, '--gradient', '-'], transport({ state, record, packet })));
      expect(report.status).toBe('verified-gradient'); expect(report.scope).toBe('complete-central-and-endpoint-records');
      // Only the preceding full independent WORD/public verdict permits the scoped zero assertion.
      expect(packet.central - packet.gradient).toBe(0); expect(Object.is(packet.central, packet.gradient)).toBe(true);
      expect(report.truncation).toBe(0); expect(report.rounding).toBe(0); expect(report.residual).toBe(0);
    }
  });
});
