import { describe, expect, it } from 'vitest';
import { h } from 'preact';
import { render } from 'preact-render-to-string';
import { GD_BEATS, GD_CASES, GD_ETA, GD_EXPLORE_CAPTION, GD_FIRST, GD_HOLDS, GD_START, GD_STEPS, GD_STOPS, GD_TIMELINE as tl, along, caseRest, exactLoss, gdFrame, gradient, loss, regime, toPt, walk } from '../../src/lessons/optimization/descent-hero';
import { toNumber } from '../../src/math/quantity/rational';
import DescentHero from '../../src/lessons/optimization/DescentHero';

describe('VI.4 hero: gradient descent on a contour map', () => {
  it('one exact step from (2, 1) with η = 0.4 lands at (1.2, −0.6), past the valley floor, and L falls 4 → 1.44', () => {
    const w = walk(GD_START, GD_ETA);
    expect(toPt(w[1]!)).toEqual({ x: 1.2, y: -.6 }); expect(GD_FIRST).toEqual({ x: 1.2, y: -.6 });
    expect(toNumber(exactLoss(w[0]!))).toBe(4); expect(toNumber(exactLoss(w[1]!))).toBe(1.44);
  });
  it('every step multiplies x by 0.6 and y by −0.6, exactly', () => {
    const w = walk(GD_START, GD_ETA).map(toPt);
    for (let k = 1; k <= GD_STEPS; k++) { expect(w[k]!.x).toBeCloseTo(.6 * w[k - 1]!.x, 12); expect(w[k]!.y).toBeCloseTo(-.6 * w[k - 1]!.y, 12); }
    expect(walk(GD_START, GD_ETA)[GD_STEPS]![0]).toEqual({ num: 1458n, den: 15625n }); // 2·0.6⁶ = 0.093312
  });
  it('the gradient at θ₀ is (2, 4) and is perpendicular to the contour through θ₀', () => {
    const g = gradient({ x: 2, y: 1 }); expect(g).toEqual({ x: 2, y: 4 });
    // Tangent of x²/2 + 2y² = 4 at (2, 1) is (−4y, x) = (−4, 2); its dot product with the gradient is 0.
    expect(g.x * -4 + g.y * 2).toBe(0);
  });
  it('pauses for the guess with the gradient shown and no step taken', () => {
    expect(GD_HOLDS).toEqual([tl.end('guess')]);
    const f = gdFrame(tl.end('guess'));
    expect(f.guessable).toBe(true); expect(f.steps).toBe(0); expect(f.gradient).toBe(1); expect(f.atRest).toBe(true);
  });
  it('moving frames are not at rest; the step and the descent land on exact iterates', () => {
    expect(gdFrame((tl.start('step') + tl.end('step')) / 2).atRest).toBe(false);
    expect(gdFrame(tl.end('step')).steps).toBe(1);
    expect(gdFrame((tl.start('descend') + tl.end('descend')) / 2).atRest).toBe(false);
    expect(gdFrame(tl.end('descend')).steps).toBe(GD_STEPS);
    expect(along([{ x: 0, y: 0 }, { x: 2, y: 0 }], .5)).toEqual({ x: 1, y: 0 });
  });
  it('the step-size cases are held still: 0.25 settles slowly, 0.52 diverges; 0.5 bounces forever', () => {
    const expected = { slow: 'settles', explode: 'diverges' } as const;
    GD_CASES.slice(1, -1).forEach((c, i) => {
      const f = gdFrame(caseRest(i));
      expect(f.atRest).toBe(true); expect(f.held?.id).toBe(c.id); expect(f.eta).toBe(c.eta); expect(f.caption).toBe(c.note);
      expect(regime(c.eta)).toBe(expected[c.id as keyof typeof expected]);
    });
    expect(regime(GD_ETA)).toBe('settles'); expect(regime(.5)).toBe('bounces');
    const w = walk(GD_START, .52).map(toPt); expect(loss(w[GD_STEPS]!)).toBeGreaterThan(loss(w[0]!));
  });
  it('reduced-motion stops are increasing, all at rest, and end in explore', () => {
    expect(GD_STOPS.at(-1)).toBe(tl.total);
    for (let i = 1; i < GD_STOPS.length; i++) expect(GD_STOPS[i]!).toBeGreaterThan(GD_STOPS[i - 1]!);
    for (const stop of GD_STOPS) expect(gdFrame(stop).atRest).toBe(true);
  });
  it('explore uses the reader’s start and step size', () => {
    const f = gdFrame(tl.total, { start: [-1, .5], eta: .1 });
    expect(f.caption).toBe(GD_EXPLORE_CAPTION); expect(f.start).toEqual([-1, .5]); expect(f.eta).toBe(.1); expect(f.steps).toBe(GD_STEPS);
  });
  it('the reading caption is built from the model', () => {
    expect(GD_BEATS.find(b => b.id === 'read')!.caption).toContain('θ₁ = (2, 1) − 0.4·(2, 4) = (1.2, −0.6)');
    expect(GD_BEATS.find(b => b.id === 'read')!.caption).toContain('from 4 to 1.44');
  });
  it('server-renders the guess frame without the answer', () => {
    const html = render(h(DescentHero, { scope: 'unit-vi4' }));
    expect(html).toContain('data-beat="guess"'); expect(html).toContain('data-stage="hero-descent"');
    expect(html).toContain('data-equation="question"'); expect(html).not.toContain('1.2, −0.6'); expect(html).not.toContain('1.44');
  });
});
