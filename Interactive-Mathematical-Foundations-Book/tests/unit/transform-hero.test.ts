import { describe, expect, it } from 'vitest';
import { h } from 'preact';
import { render } from 'preact-render-to-string';
import { Timeline, easeInOutCubic } from '../../src/ui/motion/timeline';
import { HERO_A, HERO_X, IDENTITY, RECIPES, TRANSFORM_BEATS, TRANSFORM_EXPLORE_CAPTION, TRANSFORM_HOLDS, TRANSFORM_STOPS, recipeRest, TRANSFORM_TIMELINE as tl, apply, exactProduct, fromColumns, toPoint, transformFrame } from '../../src/lessons/linear-algebra/transform-hero';
import TransformHero from '../../src/lessons/linear-algebra/TransformHero';

describe('motion timeline (ported from Book III)', () => {
  it('locates beats; a beat owns its end instant', () => {
    const t = new Timeline([{ id: 'a', label: 'A', duration: 2, caption: '' }, { id: 'b', label: 'B', duration: 3, caption: '' }]);
    expect(t.total).toBe(5); expect(t.locate(2)).toMatchObject({ index: 0, p: 1 }); expect(t.locate(2.0001).index).toBe(1);
    expect(() => new Timeline([])).toThrow(RangeError);
    expect(easeInOutCubic(0)).toBe(0); expect(easeInOutCubic(1)).toBe(1);
  });
});

describe('II.8 hero: two columns decide where every vector goes', () => {
  it('the exact answer is the recipe applied to the columns: Ax = 2·Ae₁ + 1·Ae₂ = (5/2, 2)', () => {
    const e = exactProduct(HERO_A, HERO_X);
    expect(toPoint(e.a1)).toEqual({ x: 1.5, y: .5 }); expect(toPoint(e.a2)).toEqual({ x: -.5, y: 1 });
    expect(toPoint(e.Ax)).toEqual({ x: 2.5, y: 2 });
    const a1 = toPoint(e.a1), a2 = toPoint(e.a2);
    expect(toPoint(e.Ax)).toEqual({ x: 2 * a1.x + 1 * a2.x, y: 2 * a1.y + 1 * a2.y });
  });
  it('pauses for the guess after the columns appear, before anything moves', () => {
    expect(TRANSFORM_HOLDS).toEqual([tl.end('columns')]);
    const f = transformFrame(tl.end('columns'));
    expect(f.guessable).toBe(true); expect(f.applied).toBe(0); expect(f.m).toEqual(IDENTITY); expect(f.grid).toBe(0); expect(f.ghosts).toBe(1);
    expect(transformFrame(tl.end('vector')).guessable).toBe(false);
  });
  it('the morph is linear in s and lands exactly on A; the output always equals M·recipe', () => {
    for (let k = 0; k <= 50; k++) {
      const f = transformFrame(tl.start('morph') + k * .1);
      const out = apply(f.m, f.recipe), e1 = apply(f.m, [1, 0]), e2 = apply(f.m, [0, 1]);
      expect(out.x).toBeCloseTo(f.recipe[0] * e1.x + f.recipe[1] * e2.x, 12); expect(out.y).toBeCloseTo(f.recipe[0] * e1.y + f.recipe[1] * e2.y, 12);
    }
    expect(transformFrame(tl.end('morph')).m).toEqual(HERO_A);
  });
  it('exact values are offered only at rest', () => {
    expect(transformFrame(tl.start('morph') + 2).atRest).toBe(false);
    expect(transformFrame(tl.end('morph')).atRest).toBe(true);
    const slot = (tl.end('any') - tl.start('any')) / (RECIPES.length - 1);
    expect(transformFrame(tl.start('any') + slot * .3).atRest).toBe(false);
    const still = transformFrame(tl.start('any') + slot * .8);
    expect(still.atRest).toBe(true); expect(still.recipe).toEqual(RECIPES[1]);
  });
  it('explore applies the dragged columns to the same recipe', () => {
    const m = fromColumns({ x: 2, y: 0 }, { x: 1, y: 1 }), f = transformFrame(tl.total, m);
    expect(f.caption).toBe(TRANSFORM_EXPLORE_CAPTION); expect(f.m).toEqual(m);
    expect(toPoint(exactProduct(m, HERO_X).Ax)).toEqual({ x: 5, y: 1 });
    expect(transformFrame(tl.total).m).toEqual(HERO_A);
  });
  it('reduced-motion stops land on rest states, including each varied recipe held still', () => {
    expect(TRANSFORM_STOPS.at(-1)).toBe(tl.total);
    for (let i = 1; i < TRANSFORM_STOPS.length; i++) expect(TRANSFORM_STOPS[i]!).toBeGreaterThan(TRANSFORM_STOPS[i - 1]!);
    for (const stop of TRANSFORM_STOPS) expect(transformFrame(stop).atRest).toBe(true);
    expect(transformFrame(recipeRest(0)).recipe).toEqual(RECIPES[1]); expect(transformFrame(recipeRest(1)).recipe).toEqual(RECIPES[2]);
    expect(toPoint(exactProduct(HERO_A, RECIPES[1]!).Ax)).toEqual({ x: -2.5, y: 1.5 });
    expect(toPoint(exactProduct(HERO_A, RECIPES[2]!).Ax)).toEqual({ x: 2.25, y: -1 });
  });
  it('captions take the recipe from the model, not from literals', () => {
    expect(TRANSFORM_BEATS.find(b => b.id === 'read')!.caption).toContain(`${HERO_X[0]}·Ae₁ + ${HERO_X[1]}·Ae₂`);
  });
  it('mid-morph frames are neither the identity nor A (their arrows must not be labelled as endpoints)', () => {
    const f = transformFrame((tl.start('morph') + tl.end('morph')) / 2);
    expect(f.applied).toBeGreaterThan(0); expect(f.applied).toBeLessThan(1); expect(f.atRest).toBe(false);
  });
  it('server-renders the guess frame without the answer', () => {
    const html = render(h(TransformHero, { scope: 'unit-ii8' }));
    expect(html).toContain('data-beat="columns"'); expect(html).toContain('data-stage="hero-matrix-transform"');
    expect(html).toContain('data-equation="recipe"'); expect(html).not.toContain('(2.5, 2)'); expect(html).not.toContain('Ax =');
  });
});
