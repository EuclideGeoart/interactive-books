import { h } from 'preact';
import { render } from 'preact-render-to-string';
import { describe, expect, it } from 'vitest';
import ProjectionHero from '../../src/lessons/vectors/ProjectionHero';
import { BEATS, PROJECTION_HOLDS, PROJECTION_STOPS, PROJECTION_TIMELINE as tl, START, fmt, guessFactor, guessFeedback, guessPoint, projection, projectionFrame } from '../../src/lessons/vectors/projection-hero';
import { rational } from '../../src/math/quantity/rational';

describe('Projection hero', () => {
  it('holds for the prediction on its own beat, before revealing any geometry', () => {
    expect(tl.total).toBe(29);
    expect(PROJECTION_HOLDS).toEqual([7]);
    expect(projectionFrame(7)).toMatchObject({ beat: { id: 'guess' }, guessable: true, foot: null, exact: null });
    expect(projectionFrame(7.01).guessable).toBe(false);
  });

  it('moves the tip along the perpendicular and names the shadow only at rest', () => {
    const frame = projectionFrame(tl.start('reveal') + 1);
    expect(frame).toMatchObject({ atRest: false, nameShadow: false, exact: null, showAngle: false });
    expect((frame.foot!.x - START.b.x) * START.a.x + (frame.foot!.y - START.b.y) * START.a.y).toBeCloseTo(0, 12);
    const rest = projectionFrame(tl.end('reveal'));
    expect(rest).toMatchObject({
      atRest: true, nameShadow: true, showAngle: true, foot: { x: 1.56, y: 2.08 },
      exact: {
        product: rational(13n), denominator: rational(25n), factor: rational(13n, 25n),
        projected: { x: rational(39n, 25n), y: rational(52n, 25n) },
        residual: { x: rational(-64n, 25n), y: rational(48n, 25n) }, residualDot: rational(0n),
      },
    });
  });

  it('holds the negative and zero cases at reduced-motion stops', () => {
    expect(PROJECTION_STOPS).toEqual([3, 7, 12, 17, 22, 27, 29]);
    expect(PROJECTION_STOPS.map(t => projectionFrame(t).atRest)).toEqual(BEATS.map(() => true));
    for (const id of ['obtuse', 'perpendicular'] as const) {
      expect(projectionFrame(tl.start(id) + 1)).toMatchObject({ atRest: false, exact: null, nameB: false, nameShadow: false });
    }
    expect(projectionFrame(21).exact).toMatchObject({ product: rational(-8n), factor: rational(-8n, 25n) });
    expect(projectionFrame(26)).toMatchObject({ foot: { x: 0, y: 0 }, exact: { product: rational(0n), residualDot: rational(0n) } });
  });

  it('keeps guesses on the line and compares them in world units', () => {
    expect(guessPoint(guessFactor({ x: .6, y: 1.3 }))).toEqual({ x: .9, y: 1.2 });
    expect(guessFeedback(.3)).toContain('1.1 units');
    expect(guessFeedback(.52)).toContain('exactly right');
  });

  it('recomputes exact values in explore and handles a zero direction', () => {
    expect(projectionFrame(tl.total)).toMatchObject(START);
    const moved = { ...START, a: { x: 0, y: 4 } };
    expect(projectionFrame(tl.total, moved)).toMatchObject({ foot: { x: 0, y: 4 }, exact: { factor: rational(1n) } });
    expect(projectionFrame(tl.total, moved, true)).toMatchObject({ foot: { x: 0, y: 4 }, exact: null, nameShadow: false });
    expect(projectionFrame(tl.total, { ...moved, a: { x: 0, y: 0 } })).toMatchObject({ foot: null, exact: { defined: false } });
  });

  it('builds coordinate captions from the exact input constants', () => {
    const given = projection(START);
    expect(BEATS[0]!.caption).toContain(fmt(given.u));
    expect(BEATS[0]!.caption).toContain(fmt(given.v));
    expect(projectionFrame(tl.end('read')).caption).toContain('13/25 of a at (39/25, 52/25)');
    expect(projectionFrame(tl.end('obtuse')).caption).toContain('a·b = −8');
    expect(projectionFrame(tl.end('perpendicular')).caption).toContain('a·b = 0');
  });

  it('server-renders the prediction without the answer, even in the plane description', () => {
    const html = render(h(ProjectionHero, { scope: 'unit-ii5' }));
    expect(html).toContain('data-stage="hero-vector-projection"');
    expect(html).toContain('data-beat="guess"');
    expect(html).toContain('Your guess for the shadow foot');
    expect(html).not.toMatch(/data-equation|shadow-foot|1\.56|2\.08|operatorname/);
  });
});
