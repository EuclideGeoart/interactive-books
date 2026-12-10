import { describe, expect, it } from 'vitest';
import { h } from 'preact';
import { render } from 'preact-render-to-string';
import ResidualHero from '../../../src/parts/p07/hero/ResidualHero';
import { CANCEL, MAIN, REINFORCE, STOPS, STRENGTH, TL, residualFrame } from '../../../src/parts/p07/hero/residual-hero';

describe('IV-30 hero: compare the same branch with and without a shortcut', () => {
  it('matches the hand calculation for the weak branch and both held cases', () => {
    // x=2, g=1. The forward value can differ from the input gradient.
    expect(MAIN[0]).toMatchObject({ x: 2, branch: 1 / 8, skip: 0, y: 1 / 8, branchReturn: 1 / 16, skipReturn: 0, total: 1 / 16 });
    expect(MAIN[1]).toMatchObject({ x: 2, branch: 1 / 8, skip: 2, y: 17 / 8, branchReturn: 1 / 16, skipReturn: 1, total: 17 / 16 });
    expect(CANCEL.map(row => row.total)).toEqual([-1, 0]);
    expect(CANCEL[1]).toMatchObject({ branchReturn: -1, skipReturn: 1 });
    expect(REINFORCE.map(row => row.total)).toEqual([1, 2]);
  });

  it('shows the copies before sending the combined return to the input', () => {
    const f = residualFrame(TL.start('return') + 4);
    expect(f.first).toBe(1);
    expect(f.shortcut).toBe(1);
    expect(f.branch).toBeGreaterThan(0);
    expect(f.branch).toBeLessThan(1);
    expect(f.last).toBe(0);
    expect(f.rows).toBeNull();
  });

  it('is still at every stop and uses the same branch input across Explore', () => {
    expect(STOPS.at(-1)).toBe(TL.total);
    for (const stop of STOPS) expect(residualFrame(stop).atRest, String(stop)).toBe(true);
    for (let w = STRENGTH.min; w <= STRENGTH.max; w += STRENGTH.step) {
      const f = residualFrame(TL.total, w), [without, withShortcut] = f.rows!;
      expect(f.explorable).toBe(true);
      expect(without.y).toBe(2 * w);
      expect(withShortcut.y).toBe(2 * w + 2);
      expect(without.total).toBe(w);
      expect(withShortcut.total).toBe(w + 1);
      expect(without.branchReturn).toBe(withShortcut.branchReturn);
    }
  });

  it('server-renders both forward graphs and the question without the backward answer', () => {
    const html = render(h(ResidualHero, {}));
    expect(html).toContain('data-beat="guess"');
    expect(html).toContain('With shortcut');
    expect(html).toContain('Without shortcut');
    expect(html).toContain('2.125');
    expect(html).not.toContain('1.0625');
    expect(html).not.toContain('data-total=');
  });
});
