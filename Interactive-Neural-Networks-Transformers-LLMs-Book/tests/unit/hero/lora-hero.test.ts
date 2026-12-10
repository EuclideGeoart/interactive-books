import { describe, expect, it } from 'vitest';
import { h } from 'preact';
import { render } from 'preact-render-to-string';
import LoraHero from '../../../src/parts/p14/hero/LoraHero';
import { BIG_SIDE, EXAMPLE, EXPLORE_START, INITIAL, MODEL, STOPS, TARGET, TL, counts, exploreRow, loraFrame } from '../../../src/parts/p14/hero/lora-hero';

describe('IV-56 hero: a change made from two strips', () => {
  it('uses the chapter’s prepared grid, initialization and tied trainable counts', () => {
    expect(MODEL).toEqual({ rows: 2, columns: 2, rank: 1, full: 4, factors: 4 });
    expect(INITIAL.base).toEqual([295 / 1024, 0, 0, 295 / 1024]);
    expect(INITIAL.A).toEqual([1, 0]);
    expect(INITIAL.B).toEqual([0, 0]);
    expect(INITIAL.delta).toEqual([0, 0, 0, 0]);
    expect(INITIAL.weights).toEqual(INITIAL.base);
    expect(counts(2)).toEqual({ full: 4, factors: 4 });
    expect(counts(8)).toEqual({ full: 64, factors: 16 });
    expect(counts(4096)).toEqual({ full: 16_777_216, factors: 8192 });
  });

  it('fills one matching strip product at a time and holds each cell', () => {
    const productStops = STOPS.filter(t => t > TL.start('multiply') && t <= TL.end('multiply'));
    expect(productStops).toHaveLength(4);
    productStops.forEach((time, i) => {
      const frame = loraFrame(time);
      expect(frame.atRest).toBe(true);
      expect(frame.cell).toBe(i);
      expect(frame.fill).toEqual([0, 1, 2, 3].map(cell => Number(cell <= i)));
    });
    expect(EXAMPLE.product).toEqual([.5, 1, -.25, -.5]);
    expect(loraFrame(TL.start('multiply') + .5).atRest).toBe(false);
    expect(loraFrame(TL.start('overlay') + 1).atRest).toBe(false);
    for (const stop of STOPS) expect(loraFrame(stop).atRest, String(stop)).toBe(true);
  });

  it('materializes a scaled change from the editable entries and retains the same base', () => {
    const row = exploreRow({ a: -1.5, b: -1, alpha: 2 });
    expect(row.product).toEqual([.5, -1.5, -.5, 1.5]);
    expect(row.delta).toEqual([1, -3, -1, 3]);
    expect(row.weights).toEqual([1319 / 1024, -3, -1, 3367 / 1024]);
    expect(row.base).toEqual(INITIAL.base);
    expect(loraFrame(TL.total, EXPLORE_START).explorable).toBe(true);
  });

  it('takes the needed correction from the two unit-feature residuals', () => {
    expect(TARGET).toEqual([729 / 1024, .5, -.5, 729 / 1024]);
    expect(TARGET[0] * TARGET[3] - TARGET[1] * TARGET[2]).toBeGreaterThan(0);
    expect(EXAMPLE.delta[2]).toBe(-.5 * EXAMPLE.delta[0]);
    expect(EXAMPLE.delta[3]).toBe(-.5 * EXAMPLE.delta[1]);
  });

  it('opens on the toy tie before asking for the large-grid count', () => {
    const html = render(h(LoraHero, {}));
    expect(html).toContain('data-beat="count"');
    expect(html).toContain('data-count="4/4"');
    expect(TL.end('count')).toBeLessThan(TL.end('guess'));
    expect(loraFrame(TL.start('grow') + 1).visibleSize).toBeLessThan(BIG_SIDE);
    expect(loraFrame(TL.end('grow')).visibleSize).toBe(BIG_SIDE);
    expect(html).not.toContain('data-weights=');
    expect(html).not.toContain('8,192');
  });
});
