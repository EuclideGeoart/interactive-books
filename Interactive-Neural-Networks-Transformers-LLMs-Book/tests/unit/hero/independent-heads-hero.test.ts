import { describe, expect, it } from 'vitest';
import { h } from 'preact';
import { render } from 'preact-render-to-string';
import IndependentHeadsHero from '../../../src/parts/p06/hero/IndependentHeadsHero';
import { EDITED, LAST, MAIN, STOPS, TL, headRows, independentHeadsFrame } from '../../../src/parts/p06/hero/independent-heads-hero';

describe('IV-28 hero', () => {
  it('shows the chapter’s middle-token causal rows and separate outputs', () => {
    const share = Math.E / (1 + Math.E);
    expect(MAIN.heads[0]).toEqual({
      shares: [.5, .5, 0], values: [1, 0, 1], products: [.5, 0, 0], output: .5,
    });
    expect(MAIN.heads[1]!.shares[0]).toBeCloseTo(1 / (1 + Math.E), 12);
    expect(MAIN.heads[1]!.shares[1]).toBeCloseTo(share, 12);
    expect(MAIN.heads[1]!.shares[2]).toBe(0);
    expect(MAIN.heads[1]!.values).toEqual([0, 1, 1]);
    expect(MAIN.heads[1]!.output).toBeCloseTo(share, 12);
  });

  it('reverses head 1’s favorite and leaves head 0’s whole path fixed', () => {
    expect(EDITED.heads[0]).toEqual(MAIN.heads[0]);
    expect(EDITED.heads[1]!.output).toBeCloseTo(1 / (1 + Math.E), 12);
    const moving = independentHeadsFrame(20.5);
    expect(moving.atRest).toBe(false);
    expect(moving.visible[0]).toEqual(MAIN.heads[0]);
    expect(moving.visible[1]).toBeNull();
    expect(moving.heads[0]!.pieces).toEqual(MAIN.heads[0]!.products);
  });

  it('can produce equal outputs from different last-token maps', () => {
    const g = 1 + 2 * Math.E;
    expect(LAST.heads[0]!.shares[1]).toBeCloseTo(1 / g, 12);
    expect(LAST.heads[1]!.shares[0]).toBeCloseTo(1 / g, 12);
    for (const head of LAST.heads) expect(head.output).toBeCloseTo(2 * Math.E / g, 12);
  });

  it('withholds head 1’s path and answer through the prediction and server render', () => {
    const f = independentHeadsFrame(TL.end('guess'));
    expect(f.guessable).toBe(true);
    expect(f.heads[1]!.growth).toBe(0);
    expect(f.visible[1]).toBeNull();
    const html = render(h(IndependentHeadsHero, {}));
    expect(html).toContain('data-beat="guess"');
    expect(html).toContain('data-output="0"');
    expect(html).not.toContain('data-output="1"');
    expect(html).not.toContain('73.1');
  });

  it('holds every stop, then explores both controls with a causal mask', () => {
    STOPS.forEach(stop => expect(independentHeadsFrame(stop).atRest).toBe(true));
    for (const asking of [0, 1, 2] as const) {
      const first = independentHeadsFrame(TL.total, { asking, weight: -2 });
      const second = headRows({ asking, weight: 3 });
      expect(first.visible[0]).toEqual(second.heads[0]);
      for (const head of first.visible) {
        expect(head!.shares.reduce((a, b) => a + b)).toBeCloseTo(1, 12);
        expect(head!.shares.slice(asking + 1).every(p => p === 0)).toBe(true);
      }
    }
  });
});
