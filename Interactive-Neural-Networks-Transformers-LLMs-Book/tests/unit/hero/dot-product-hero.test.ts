import { describe, expect, it } from 'vitest';
import { h } from 'preact';
import { render } from 'preact-render-to-string';
import DotProductHero from '../../../src/parts/p05/hero/DotProductHero';
import { MAIN, ONE, SIGNED, STOPS, TL, WINNER, dotProductFrame, scoreRow, shadowPoint } from '../../../src/parts/p05/hero/dot-product-hero';

describe('IV-23 hero', () => {
  it('uses the hand-computed products, raw sums and width-scaled scores', () => {
    const cases = [
      { row: MAIN, products: [[1, 0], [-1.5, .75], [1, .5]], raw: [1, -.75, 1.5], divisor: Math.SQRT2 },
      { row: ONE, products: [[1], [-1.5], [1]], raw: [1, -1.5, 1], divisor: 1 },
      { row: SIGNED, products: [[1, -0], [-1.5, -1.5], [1, -1]], raw: [1, -3, 0], divisor: Math.SQRT2 },
    ];
    cases.forEach(({ row, products, raw, divisor }) => {
      expect(row.divisor).toBe(divisor);
      expect(row.pairs.map(pair => pair.products)).toEqual(products);
      row.pairs.forEach((pair, j) => {
        expect(pair.raw).toBe(raw[j]);
        expect(pair.scaled).toBeCloseTo(raw[j]! / divisor, 12);
      });
    });
  });

  it('poses the question in server HTML and at the prediction hold', () => {
    const f = dotProductFrame(TL.end('guess'));
    expect(f.guessable).toBe(true);
    expect(f.shownRow).toBeNull();
    expect(f.bars.every(bar => bar.projection === 0)).toBe(true);
    const html = render(h(DotProductHero, {}));
    expect(html).toContain('data-beat="guess"');
    expect(html).not.toContain('data-score=');
    expect(html).not.toContain('aria-pressed="true"');
    expect(html).not.toContain('data-shadow=');
  });

  it('casts each shadow before carrying its score into the bar', () => {
    const early = dotProductFrame(9.5), flying = dotProductFrame(11);
    expect(early.bars[0]!.projection).toBeGreaterThan(0);
    expect(early.bars[0]!.score).toBe(0);
    expect(flying.bars[0]!.projection).toBe(1);
    expect(flying.bars[0]!.score).toBeGreaterThan(0);
    expect(flying.bars[0]!.score).toBeLessThan(1);
    for (const t of [9.5, 12, 20, 25, 30, 35]) expect(dotProductFrame(t).shownRow).toBeNull();
  });

  it('projects perpendicularly and the longest key loses the comparison', () => {
    expect(WINNER).toBe('C');
    expect(Math.hypot(-1.5, 1.5)).toBeGreaterThan(Math.hypot(1, 1));
    expect(shadowPoint(MAIN.query, 1.5)).toEqual({ x: 1.2, y: .6 });
    expect(shadowPoint(SIGNED.query, -3)).toEqual({ x: -1.5, y: 1.5 });
    expect(shadowPoint(SIGNED.query, 0).x).toBe(0);
    expect(shadowPoint({ x: 0, y: 0 }, 0)).toEqual({ x: 0, y: 0 });
  });

  it('shrinks all bars about zero by the same factor and holds each case', () => {
    const middle = dotProductFrame(20);
    const ratios = middle.bars.map(({ score }, j) => score / MAIN.pairs[j]!.raw);
    expect(ratios[0]).toBeGreaterThan(1 / Math.SQRT2);
    expect(ratios[0]).toBeLessThan(1);
    ratios.forEach(ratio => expect(ratio).toBeCloseTo(ratios[0]!, 12));
    expect(STOPS.map(t => dotProductFrame(t).atRest)).toEqual(Array(8).fill(true));
    expect(dotProductFrame(TL.end('width')).shownRow).toBe(ONE);
    expect(dotProductFrame(TL.end('signed')).shownRow).toBe(SIGNED);
    expect(dotProductFrame(TL.total).explorable).toBe(true);
  });

  it('explores the query at zero and the corners while keeping the same keys', () => {
    const keys = MAIN.pairs.map(pair => pair.key);
    for (const x of [-1, 0, 1]) {
      for (const y of [-1, 0, 1]) {
        const f = dotProductFrame(TL.total, { x, y });
        expect(f.query).toEqual({ x, y });
        expect(f.keys).toEqual(keys);
        expect(f.bars.map(bar => bar.score)).toEqual([x / Math.SQRT2, (1.5 * (y - x)) / Math.SQRT2, (x + y) / Math.SQRT2]);
        expect(f.bars.every(bar => Math.abs(bar.score) <= f.range)).toBe(true);
        expect(f.shownRow).toEqual(scoreRow({ x, y }));
      }
    }
  });
});
