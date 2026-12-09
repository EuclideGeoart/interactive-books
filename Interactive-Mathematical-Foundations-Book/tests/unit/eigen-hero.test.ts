import { describe, expect, it } from 'vitest';
import { h } from 'preact';
import { render } from 'preact-render-to-string';
import { CROSSINGS, EIG_A, EIG_BEATS, EIG_CASES, EIG_EXPLORE_CAPTION, EIG_HOLDS, EIG_OFF, EIG_STOPS, EIG_TIMELINE as tl, EIG_V1, EIG_V2, caseRest, eigFrame, eigenLines, imageOf, lineGap, pt, sweepAngle } from '../../src/lessons/linear-algebra/eigen-hero';
import { apply, fromColumns } from '../../src/lessons/linear-algebra/transform-hero';
import EigenHero from '../../src/lessons/linear-algebra/EigenHero';

const cross = (p: { x: number; y: number }, q: { x: number; y: number }) => p.x * q.y - p.y * q.x;

describe('II.17 hero: eigenvectors are the directions a matrix only stretches or flips', () => {
  it('A = [1, 2; 1, 0] has exact eigenvalues 2 and −1 along (2, 1) and (1, −1)', () => {
    const e = eigenLines(EIG_A);
    expect(e.kind).toBe('distinct');
    expect(e.pairs.map(p => p.value).sort((a, b) => a - b)).toEqual([-1, 2]);
    expect(pt(imageOf(EIG_A, EIG_V1))).toEqual({ x: 4, y: 2 }); expect(pt(imageOf(EIG_A, EIG_V2))).toEqual({ x: -1, y: 1 });
  });
  it('the opening vector is knocked off its line: A(−1, 2) = (3, −1)', () => {
    const av = pt(imageOf(EIG_A, EIG_OFF));
    expect(av).toEqual({ x: 3, y: -1 }); expect(cross({ x: EIG_OFF[0], y: EIG_OFF[1] }, av)).not.toBe(0);
  });
  it('pauses for the guess with v at rest and no eigen-line shown yet', () => {
    expect(EIG_HOLDS).toEqual([tl.end('guess')]);
    const f = eigFrame(tl.end('guess'));
    expect(f.guessable).toBe(true); expect(f.atRest).toBe(true); expect(f.found).toEqual([0, 0]); expect(f.grid).toBe(0);
  });
  it('the half-turn sweep crosses both eigen-lines, and at each crossing Av is on v’s line', () => {
    expect(CROSSINGS.every(c => c > 0 && c < 1)).toBe(true);
    for (const c of CROSSINGS) {
      const a = sweepAngle(0) + Math.PI * c, v = { x: Math.cos(a), y: Math.sin(a) };
      expect(Math.abs(cross(v, apply(EIG_A, [v.x, v.y])))).toBeLessThan(1e-9);
    }
    expect(eigFrame(tl.start('sweep') + .1).found).toEqual([0, 0]);
    expect(eigFrame(tl.end('sweep')).found).toEqual([1, 1]);
    expect(eigFrame((tl.start('sweep') + tl.end('sweep')) / 2).atRest).toBe(false);
  });
  it('during the whole-plane morph, the eigenvectors stay on their lines while (0, 2) turns away', () => {
    for (let k = 1; k < 20; k++) {
      const f = eigFrame(tl.start('plane') + k * (tl.end('plane') - tl.start('plane')) / 20);
      expect(Math.abs(cross({ x: EIG_V1[0], y: EIG_V1[1] }, apply(f.m, EIG_V1)))).toBeLessThan(1e-9);
      expect(Math.abs(cross({ x: EIG_V2[0], y: EIG_V2[1] }, apply(f.m, EIG_V2)))).toBeLessThan(1e-9);
    }
    expect(eigFrame(tl.end('plane')).m).toEqual(EIG_A);
    expect(eigFrame((tl.start('plane') + tl.end('plane')) / 2).atRest).toBe(false);
  });
  it('each case is held still with its exact eigen-geometry: rotation none, shear one (λ = 1), scaling every line (λ = 2)', () => {
    const kinds = { rotation: 'no-real', shear: 'defective', scale: 'scalar' } as const;
    EIG_CASES.slice(1, -1).forEach((c, i) => {
      const f = eigFrame(caseRest(i));
      expect(f.atRest).toBe(true); expect(f.held?.id).toBe(c.id); expect(f.caption).toBe(c.note);
      expect(eigenLines(f.m).kind).toBe(kinds[c.id as keyof typeof kinds]);
    });
    expect(eigenLines(EIG_CASES[2]!.m).pairs[0]!.value).toBe(1); expect(eigenLines(EIG_CASES[3]!.m).pairs[0]!.value).toBe(2);
  });
  it('the guess is scored by the angle to the nearest eigen-line', () => {
    expect(lineGap({ x: 4, y: 2 }, { x: 2, y: 1 })).toBeCloseTo(0, 9);
    expect(lineGap({ x: -1, y: 1 }, { x: 1, y: -1 })).toBeCloseTo(0, 9);
    expect(lineGap({ x: 0, y: 1 }, { x: 1, y: 0 })).toBeCloseTo(90, 9);
  });
  it('reduced-motion stops are increasing, all at rest, and end in explore', () => {
    expect(EIG_STOPS.at(-1)).toBe(tl.total);
    for (let i = 1; i < EIG_STOPS.length; i++) expect(EIG_STOPS[i]!).toBeGreaterThan(EIG_STOPS[i - 1]!);
    for (const stop of EIG_STOPS) expect(eigFrame(stop).atRest).toBe(true);
  });
  it('explore uses the dragged matrix and vector', () => {
    const m = fromColumns({ x: 3, y: 0 }, { x: 0, y: .5 }), f = eigFrame(tl.total, { m, v: [1, 0] });
    expect(f.caption).toBe(EIG_EXPLORE_CAPTION); expect(f.m).toEqual(m); expect(f.vExact).toEqual([1, 0]);
  });
  it('the reading caption is built from the model', () => {
    expect(EIG_BEATS.find(b => b.id === 'read')!.caption).toContain('A(2, 1) = (4, 2) = 2·(2, 1)');
    expect(EIG_BEATS.find(b => b.id === 'read')!.caption).toContain('A(1, −1) = (−1, 1) = −1·(1, −1)');
  });
  it('server-renders the guess frame without the eigen-directions', () => {
    const html = render(h(EigenHero, { scope: 'unit-ii17' }));
    expect(html).toContain('data-beat="guess"'); expect(html).toContain('data-stage="hero-eigen"');
    expect(html).not.toContain('eigen-line-'); expect(html).not.toContain('λ =');
  });
});
