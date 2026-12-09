import { h } from 'preact';
import { render } from 'preact-render-to-string';
import { describe, expect, it } from 'vitest';
import SecantHero from '../../src/lessons/calculus/SecantHero';
import { BEATS, EXPLORE, NEAR_STOP, SECANT_HOLDS, SECANT_STOPS, SECANT_TIMELINE as tl, START_X, guessFeedback, secantFrame } from '../../src/lessons/calculus/secant-hero';
import { rational } from '../../src/math/quantity/rational';

describe('Secant hero', () => {
  it('holds for the prediction and stops at each finished beat and the closer pair', () => {
    expect(tl.total).toBe(31);
    expect(SECANT_HOLDS).toEqual([tl.end('guess')]);
    expect(secantFrame(SECANT_HOLDS[0]).guessable).toBe(true);
    expect(SECANT_STOPS).toEqual([3, 7, NEAR_STOP, 15, 19, 23, 27, 31]);
    for (const stop of SECANT_STOPS) expect(secantFrame(stop).atRest).toBe(true);
  });

  it('moves Q along the curve without naming intermediate secants or showing numbers', () => {
    const frame = secantFrame(tl.start('reveal') + 1);
    expect(frame).toMatchObject({ atRest: false, values: null, nameSecants: false, tangent: null });
    for (const { Q, slope } of frame.shots) {
      expect(Q.y).toBeCloseTo(Q.x ** 2 / 2, 12);
      expect(slope).toBeCloseTo((Q.y - frame.P.y) / (Q.x - frame.P.x), 12);
    }
  });

  it('uses exact slopes from both sides at each held step', () => {
    const slopes = (t: number) => secantFrame(t).values?.secants.map(sample => sample.exactSlope);
    expect(slopes(tl.end('guess'))).toEqual([rational(2n), rational(1n, 2n)]);
    expect(slopes(NEAR_STOP)).toEqual([rational(3n, 2n), rational(1n)]);
  });

  it('shows the analytic tangent at coincidence, the vertex and the negative example', () => {
    const ends = ['reveal', 'flat', 'negative'] as const;
    for (const [i, id] of ends.entries()) {
      const expected = [1.25, 0, -1][i];
      const frame = secantFrame(tl.end(id));
      expect(frame).toMatchObject({ h: 0, shots: [], showTangent: true, tangent: expected, values: { secants: [] } });
    }
  });

  it('starts explore at the original point and updates exact values on either side of P', () => {
    expect(secantFrame(tl.total)).toMatchObject(EXPLORE);
    const frame = secantFrame(tl.total, { x: 1.5, h: -.5 });
    expect(frame.values).toMatchObject({ slope: rational(3n, 2n), secants: [{ exactSlope: rational(5n, 4n) }] });
    expect(secantFrame(tl.total, { x: 1.5, h: 0 })).toMatchObject({ values: { secants: [] }, tangent: 1.5 });
    expect(secantFrame(tl.total, { x: 1.5, h: -.5 }, true).values).toBeNull();
  });

  it('builds captions and guess feedback from the exact starting values', () => {
    expect(BEATS[0]!.caption).toContain(String(START_X));
    expect(secantFrame(tl.end('read')).caption).toContain('f′(1.25) = 1.25');
    expect(guessFeedback(.25)).toContain('1 slope unit away');
    expect(guessFeedback(START_X)).toContain('exactly right');
  });

  it('server-renders both finite slopes, the guess and no tangent answer', () => {
    const html = render(h(SecantHero, { scope: 'unit-iii3' }));
    expect(html).toContain('data-stage="hero-secant-tangent"');
    expect(html).toContain('data-beat="guess"');
    expect(html).toContain('data-equation="2"');
    expect(html).not.toMatch(/data-part="tangent"|\\lim|The tangent slope is/);
  });
});
