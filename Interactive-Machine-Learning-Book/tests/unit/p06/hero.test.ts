import { describe, expect, it } from 'vitest';
import { h } from 'preact';
import { render } from 'preact-render-to-string';
import { Timeline, easeInOutCubic } from '../../../src/ui/motion/timeline';
import { EXPLORE_CAPTION, HERO_CLOUD, HERO_FIT, HERO_HOLDS, HERO_TIMELINE as tl, PC1_ANGLE, PC2_ANGLE, fold, heroFrame, project, spread } from '../../../src/parts/p06/hero';
import PCAHero from '../../../src/parts/p06/PCAHero';

const near = (a: number, b: number, tol = 1e-12) => expect(Math.abs(a - b)).toBeLessThanOrEqual(tol * (1 + Math.abs(b)));

describe('motion timeline', () => {
  const t = new Timeline([{ id: 'a', label: 'A', duration: 2, caption: '' }, { id: 'b', label: 'B', duration: 3, caption: '' }]);
  it('sums beats and locates times; a beat owns its end instant', () => {
    expect(t.total).toBe(5);
    expect(t.locate(0)).toMatchObject({ index: 0, p: 0 });
    expect(t.locate(2)).toMatchObject({ index: 0, p: 1 });
    expect(t.locate(2.0001).index).toBe(1);
    expect(t.locate(99)).toMatchObject({ index: 1, p: 1 });
    expect(t.progress('b', 1)).toBe(0); expect(t.progress('b', 3.5)).toBe(.5); expect(t.progress('b', 9)).toBe(1);
  });
  it('rejects empty timelines and non-positive durations', () => {
    expect(() => new Timeline([])).toThrow(RangeError);
    expect(() => new Timeline([{ id: 'x', label: '', duration: 0, caption: '' }])).toThrow(RangeError);
  });
  it('eases monotonically between fixed ends', () => {
    expect(easeInOutCubic(0)).toBe(0); expect(easeInOutCubic(1)).toBe(1); expect(easeInOutCubic(.5)).toBe(.5);
    for (let i = 1; i <= 100; i++) expect(easeInOutCubic(i / 100)).toBeGreaterThanOrEqual(easeInOutCubic((i - 1) / 100));
  });
});

describe('PCA hero scene is derived from the chapter model', () => {
  it('uses a deterministic, defined cloud', () => {
    expect(HERO_CLOUD).toHaveLength(24);
    expect(HERO_FIT.eigenvalues[0]).toBeGreaterThan(HERO_FIT.eigenvalues[1]);
    expect(HERO_HOLDS).toEqual([tl.end('center')]);
  });
  it('the spread curve peaks at λ₁ on PC1 and bottoms at λ₂ on PC2, 90° apart', () => {
    near(spread(PC1_ANGLE), HERO_FIT.eigenvalues[0]); near(spread(PC2_ANGLE), HERO_FIT.eigenvalues[1]);
    near(fold(PC2_ANGLE - PC1_ANGLE), Math.PI / 2);
    for (let i = 0; i < 720; i++) {
      const v = spread(i * Math.PI / 720);
      expect(v).toBeLessThanOrEqual(HERO_FIT.eigenvalues[0] * (1 + 1e-12)); expect(v).toBeGreaterThanOrEqual(HERO_FIT.eigenvalues[1] * (1 - 1e-12));
    }
  });
  it('spread(θ) is the variance of the actual projected scores', () => {
    const theta = .7, z = HERO_FIT.centered.map(x => x[0] * Math.cos(theta) + x[1] * Math.sin(theta));
    near(spread(theta), z.reduce((s, v) => s + v * v, 0) / (HERO_CLOUD.length - 1));
  });
  it('starts empty, shows the raw cloud, then the centred cloud at the guess hold', () => {
    expect(heroFrame(0).points.every(p => p.scale === 0)).toBe(true);
    const raw = heroFrame(tl.end('cloud'));
    raw.points.forEach((p, i) => { expect(p.at).toEqual(HERO_CLOUD[i]!.x); near(p.scale, 1); });
    const held = heroFrame(tl.end('center'));
    expect(held.beat).toBe(1); expect(held.line).toBeNull(); expect(held.curve.opacity).toBe(0); expect(held.guessable).toBe(true);
    held.points.forEach((p, i) => { near(p.at[0], HERO_FIT.centered[i]![0]); near(p.at[1], HERO_FIT.centered[i]![1]); });
  });
  it('shadows during the sweep are exact projections onto the displayed line', () => {
    const f = heroFrame(tl.start('sweep') + 3);
    expect(f.line).not.toBeNull();
    f.shadows.at.forEach((s, i) => { const p = project(HERO_FIT.centered[i]!, f.line!.angle); near(s[0], p[0]); near(s[1], p[1]); });
  });
  it('settles on PC1, then collapses every point onto its PC1 reconstruction', () => {
    const settled = heroFrame(tl.end('settle') - 1e-9);
    near(fold(settled.line!.angle), PC1_ANGLE, 1e-6);
    const end = heroFrame(tl.total);
    expect(end.retainedBar).toBe(1); expect(end.explorable).toBe(true);
    end.points.forEach((p, i) => {
      const rec = HERO_FIT.rows[i]!.reconstructed; // mean + score·v1, from the model
      near(p.at[0] + HERO_FIT.mean[0], rec[0], 1e-10); near(p.at[1] + HERO_FIT.mean[1], rec[1], 1e-10);
    });
  });
  it('explore mode overrides the line only after the scene has finished', () => {
    expect(heroFrame(10, 1).line!.angle).not.toBe(1);
    const f = heroFrame(tl.total, 1);
    expect(f.line!.angle).toBe(1); expect(f.curve.dot).toBe(1); expect(f.retainedBar).toBe(0);
    expect(f.caption).toBe(EXPLORE_CAPTION); expect(heroFrame(tl.total).caption).not.toBe(EXPLORE_CAPTION);
  });
  it('server-renders the still guess frame, never an empty stage', () => {
    const html = render(h(PCAHero, { scope: 'unit-hero' }));
    expect(html).toContain('data-hero-scene="pca-spread"');
    expect(html).toContain('data-beat="center"');
    expect((html.match(/class="hero-point"/g) ?? []).length).toBe(24);
    // The guess frame must not leak the answer to assistive technology.
    expect(html).not.toMatch(/λ₁ \d/); expect(html).not.toContain('PC1 at');
    expect(html).toMatch(/<svg class="hero-curve is-idle"[^>]*aria-hidden="true"/);
  });
});
