import { describe, expect, it } from 'vitest';
import { h } from 'preact';
import { render } from 'preact-render-to-string';
import SimilarityHero from '../../../src/parts/p03/hero/SimilarityHero';
import { CASES, CANDIDATES, EXPLORE_START, LIMITS, RULERS, START_ROWS, STOPS, TL, caseStop, compare, rank, similarityFrame } from '../../../src/parts/p03/hero/similarity-hero';

describe('IV-17 hero: ways to compare arrows', () => {
  it('gets each score from the chapter model and gives each ruler a distinct leader', () => {
    const anchors = [[1, .375, .625], [3 / Math.sqrt(13), 3, Math.sqrt(8)], [2 / Math.sqrt(5), 1, .5]];
    START_ROWS.forEach((row, i) => RULERS.forEach((ruler, j) => expect(row[ruler]).toBeCloseTo(anchors[i]![j]!, 12)));
    expect(RULERS.map(ruler => rank(START_ROWS, ruler).map(entry => entry.index))).toEqual([[0, 2, 1], [1, 2, 0], [2, 0, 1]]);
  });

  it('slides along the original rays and lands on the model’s unit directions', () => {
    const during = similarityFrame(TL.start('cosine') + 1);
    expect(during.rows).toBeNull();
    during.tips.forEach((tip, i) => {
      const original = CANDIDATES[i]!;
      expect(tip.x * original.y - tip.y * original.x).toBeCloseTo(0, 12);
      expect(tip.x).toBeGreaterThan(0);
    });
    const still = similarityFrame(TL.end('cosine'));
    expect(still.tips).toEqual(START_ROWS.map(row => row.unitB));
    still.tips.forEach(tip => expect(Math.hypot(tip.x, tip.y)).toBeCloseTo(1, 12));
  });

  it('holds every case with independently calculated values, leaving zero cosine undefined', () => {
    const anchors = [[1, 2, 1], [0, 0, Math.sqrt(2)], [-1, -1, 2], [null, 0, 1]];
    CASES.forEach((example, i) => {
      const f = similarityFrame(caseStop(i));
      expect(f.tips[0]).toEqual(example.point);
      expect(f.caseLabel).toBe(example.label);
      RULERS.forEach((ruler, j) => {
        const expected = anchors[i]![j]!;
        if (expected === null) expect(f.rows![0]![ruler]).toBeNull();
        else expect(f.rows![0]![ruler]).toBeCloseTo(expected, 12);
      });
    });
  });

  it('stops at every held picture and allows both coordinates to change during exploration', () => {
    STOPS.forEach(stop => expect(similarityFrame(stop).rows).not.toBeNull());
    expect(STOPS.at(-1)).toBe(TL.total);
    expect(similarityFrame(TL.total).tips[0]).toEqual(EXPLORE_START);
    expect(RULERS.map(key => rank(similarityFrame(TL.total).rows!, key)[0]!.index)).toEqual([0, 1, 2]);
    for (const point of [{ x: LIMITS.xMin, y: LIMITS.yMax }, { x: LIMITS.xMax, y: LIMITS.yMin }, { x: 0, y: 0 }]) {
      const f = similarityFrame(TL.total, point);
      expect(f.explorable).toBe(true);
      expect(f.tips).toEqual([point, ...CANDIDATES.slice(1)]);
      expect(f.rows).toEqual([compare(point), ...START_ROWS.slice(1)]);
    }
  });

  it('server-renders only the uncommitted question', () => {
    const html = render(h(SimilarityHero, {}));
    expect(html).toContain('data-beat="guess"');
    expect(html.match(/aria-pressed="false"/g)).toHaveLength(3);
    expect(html).not.toContain('data-leader');
    expect(html).not.toContain('leads by cosine');
  });
});
