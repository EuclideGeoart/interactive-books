import { describe, expect, it } from 'vitest';
import { h } from 'preact';
import { render } from 'preact-render-to-string';
import LossHero from '../../../src/parts/p10/hero/LossHero';
import { BASE, CURVE, EXPLORE_START, GAP_LIMIT, MAXIMUM, MINIMUM, MISS, MISTAKE_STOP, STOPS, TL, UNIFORM, controlFromGap, gapFromControl, lossCase, lossFrame } from '../../../src/parts/p10/hero/loss-hero';

describe('IV-42 loss hero', () => {
  it('matches the independently authored chances, log penalties, mean and perplexity', () => {
    for (const [run, chances] of [[BASE, [.5, .75, .8]], [MISS, [.01, .75, .8]]] as const) {
      const penalties = chances.map(p => -Math.log(p));
      run.rows.forEach((row, i) => {
        expect(row.probability).toBeCloseTo(chances[i]!, 14);
        expect(row.nll).toBeCloseTo(penalties[i]!, 14);
      });
      const sum = penalties.reduce((a, b) => a + b, 0);
      expect(run.count).toBe(3);
      expect(run.sum).toBeCloseTo(sum, 14);
      expect(run.mean).toBeCloseTo(sum / 3, 14);
      expect(run.perplexity).toBeCloseTo(Math.pow(1 / chances.reduce((a, b) => a * b, 1), 1 / 3), 14);
    }
    expect(MISS.rows[0]!.nll / BASE.rows[0]!.nll).toBeCloseTo(Math.log2(100), 12);
    expect(MISS.rows[0]!.nll).toBeGreaterThan(MISS.sum * .89);
  });

  it('compares the same included targets under equal chances', () => {
    expect(UNIFORM.count).toBe(3);
    UNIFORM.rows.forEach(row => expect(row.shares).toEqual([1 / 3, 1 / 3, 1 / 3]));
    expect(UNIFORM.mean).toBeCloseTo(Math.log(3), 14);
    expect(UNIFORM.perplexity).toBeCloseTo(3, 14);
  });

  it('uses the chapter’s finite endpoints and independently adjusts each position', () => {
    expect(gapFromControl(-1)).toBe(-GAP_LIMIT);
    expect(gapFromControl(1)).toBe(GAP_LIMIT);
    for (const gap of EXPLORE_START) expect(gapFromControl(controlFromGap(gap))).toBeCloseTo(gap, 14);
    expect(MINIMUM.rows[0]!.probability).toBeGreaterThan(0);
    expect(MINIMUM.rows[0]!.probability / (Math.exp(-80) / 2)).toBeCloseTo(1, 14);
    expect(MINIMUM.rows[0]!.nll).toBeCloseTo(80 + Math.LN2, 13);
    expect(Number.isFinite(MINIMUM.perplexity)).toBe(true);
    expect(MAXIMUM.rows[0]!.probability).toBe(1);
    expect(MAXIMUM.rows[0]!.nll).toBe(0);
    expect(MAXIMUM.rows[0]!.shares[1]).toBeGreaterThan(0);
    const changed = lossCase([EXPLORE_START[0], -80, EXPLORE_START[2]]);
    expect(changed.rows[1]!.nll).toBeCloseTo(80 + Math.LN2, 13);
    expect(changed.rows[0]).toEqual(BASE.rows[0]);
    expect(changed.rows[2]).toEqual(BASE.rows[2]);
    for (const point of CURVE) expect(point.probability).toBeGreaterThan(0);
  });

  it('holds every stop, keeps the mistake separate before leveling, and omits the answer on the server', () => {
    for (const stop of STOPS) expect(lossFrame(stop).atRest, String(stop)).toBe(true);
    expect(lossFrame(TL.start('curve') + 1).atRest).toBe(false);
    expect(lossFrame(MISTAKE_STOP).run).toBe(MISS);
    expect(lossFrame(MISTAKE_STOP).stack).toBe(0);
    expect(lossFrame(TL.end('mistake')).level).toBe(1);
    const html = render(h(LossHero, {}));
    expect(html).toContain('data-beat="guess"');
    expect(html).toContain('About 50×');
    expect(html).not.toContain('checked');
    expect(html).not.toContain('data-lh-ratio');
    expect(html).not.toContain('4.605');
  });
});
