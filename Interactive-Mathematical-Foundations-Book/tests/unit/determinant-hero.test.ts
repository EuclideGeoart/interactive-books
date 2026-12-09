import { describe, expect, it } from 'vitest';
import { h } from 'preact';
import { render } from 'preact-render-to-string';
import { toNumber } from '../../src/math/quantity/rational';
import { DET_A, DET_BEATS, DET_CASES, DET_EXPLORE_CAPTION, DET_HOLDS, DET_RECT, DET_RECT_AREA, DET_STOPS, DET_TIMELINE as tl, UNIT_SQUARE, caseRest, detFrame, detNumber, exactDet, fromColumns, image, orientation } from '../../src/lessons/linear-algebra/determinant-hero';
import { IDENTITY } from '../../src/lessons/linear-algebra/transform-hero';
import DeterminantHero from '../../src/lessons/linear-algebra/DeterminantHero';

/** Shoelace area (signed, counter-clockwise positive) of a polygon. */
const shoelace = (pts: readonly { x: number; y: number }[]) => pts.reduce((s, p, i) => { const q = pts[(i + 1) % pts.length]!; return s + p.x * q.y - q.x * p.y; }, 0) / 2;

describe('II.12 hero: the determinant is how much every area is multiplied', () => {
  it('det A = 1.5·2 − 0.5·0.5 = 11/4, exactly, and it is the signed area of the image of the unit square', () => {
    const d = exactDet(DET_A);
    expect(d).toEqual({ num: 11n, den: 4n });
    expect(shoelace(image(DET_A, UNIT_SQUARE))).toBeCloseTo(2.75, 12);
  });
  it('every area is multiplied by the same number: the rectangle of area 2 becomes 5.5', () => {
    expect(shoelace(DET_RECT)).toBe(DET_RECT_AREA);
    expect(shoelace(image(DET_A, DET_RECT))).toBeCloseTo(DET_RECT_AREA * 2.75, 12);
  });
  it('pauses for the guess once the columns are shown, before anything moves', () => {
    expect(DET_HOLDS).toEqual([tl.end('columns')]);
    const f = detFrame(tl.end('columns'));
    expect(f.guessable).toBe(true); expect(f.m).toEqual(IDENTITY); expect(f.applied).toBe(0); expect(f.grid).toBe(0); expect(f.ghosts).toBe(1);
    expect(detFrame(tl.end('square')).guessable).toBe(false);
  });
  it('the morph lands exactly on A; frames in motion are not at rest', () => {
    const mid = detFrame((tl.start('morph') + tl.end('morph')) / 2);
    expect(mid.atRest).toBe(false); expect(mid.applied).toBeGreaterThan(0); expect(mid.applied).toBeLessThan(1);
    expect(detFrame(tl.end('morph')).m).toEqual(DET_A); expect(detFrame(tl.end('morph')).atRest).toBe(true);
  });
  it('each case is held still with its exact determinant: shear 1, flat 0, mirror −11/4', () => {
    const expected = { shear: 1, flat: 0, flip: -2.75 } as const;
    DET_CASES.slice(1, -1).forEach((c, i) => {
      const f = detFrame(caseRest(i));
      expect(f.atRest).toBe(true); expect(f.held?.id).toBe(c.id); expect(f.m).toEqual(c.m); expect(f.caption).toBe(c.note);
      expect(toNumber(exactDet(f.m))).toBe(expected[c.id as keyof typeof expected]);
    });
    expect(orientation(detNumber(DET_CASES[3]!.m))).toBe('flipped');
    const slot = (tl.end('cases') - tl.start('cases')) / (DET_CASES.length - 1);
    expect(detFrame(tl.start('cases') + slot * .3).atRest).toBe(false);
  });
  it('going from positive to negative passes through zero area (the flip must flatten first)', () => {
    const slot = (tl.end('cases') - tl.start('cases')) / (DET_CASES.length - 1), from = tl.start('cases') + slot * 3;
    const dets = Array.from({ length: 61 }, (_, k) => detNumber(detFrame(from + (slot * .6 * k) / 60).m));
    expect(Math.min(...dets)).toBeLessThan(0); expect(Math.max(...dets)).toBeGreaterThan(0);
  });
  it('reduced-motion stops are increasing, all at rest, and end in explore', () => {
    expect(DET_STOPS.at(-1)).toBe(tl.total);
    for (let i = 1; i < DET_STOPS.length; i++) expect(DET_STOPS[i]!).toBeGreaterThan(DET_STOPS[i - 1]!);
    for (const stop of DET_STOPS) expect(detFrame(stop).atRest).toBe(true);
  });
  it('explore uses the dragged columns', () => {
    const m = fromColumns({ x: 2, y: 0 }, { x: 1, y: 1.5 }), f = detFrame(tl.total, m);
    expect(f.caption).toBe(DET_EXPLORE_CAPTION); expect(f.m).toEqual(m); expect(toNumber(exactDet(m))).toBe(3);
  });
  it('the reading caption is built from A, not typed', () => {
    expect(DET_BEATS.find(b => b.id === 'read')!.caption).toContain('1.5·2 − 0.5·0.5 = 2.75');
    expect(DET_BEATS.find(b => b.id === 'read')!.caption).toContain('became 5.5');
  });
  it('server-renders the guess frame without the answer', () => {
    const html = render(h(DeterminantHero, { scope: 'unit-ii12' }));
    expect(html).toContain('data-beat="columns"'); expect(html).toContain('data-stage="hero-determinant"');
    expect(html).toContain('data-equation="question"'); expect(html).not.toContain('2.75'); expect(html).not.toContain('11/4');
  });
});
