import { describe, expect, it } from 'vitest';
import { h } from 'preact';
import { render } from 'preact-render-to-string';
import ReverseHero from '../../../src/parts/p02/hero/ReverseHero';
import { ARRIVALS, CANCEL, EDGES, EXPLORE_START, FLAT, MAIN, MAX_PIPE_WIDTH, STOPS, TL, WEIGHT, reverseFrame, reverseRow } from '../../../src/parts/p02/hero/reverse-hero';

describe('IV-07 hero: three paths meet at q', () => {
  it('matches the hand trace for the three worked cases', () => {
    const cases = [
      { row: MAIN, arrivals: [2, 2, 2], totals: [2, 4, 6], loss: 2, inputs: [3, 12, 2, -2] },
      { row: FLAT, arrivals: [-1, 0, 0], totals: [-1, -1, -1], loss: .5, inputs: [0, -2, -1, 1] },
      { row: CANCEL, arrivals: [-.25, .125, .125], totals: [-.25, -.125, 0], loss: 1 / 32, inputs: [0, 0, -.25, .25] },
    ];
    for (const { row, arrivals, totals, loss, inputs } of cases) {
      expect(ARRIVALS.map(id => row.edges[id].contribution || 0)).toEqual(arrivals);
      expect(ARRIVALS.map(id => row.edges[id].after)).toEqual(totals);
      expect(row.adjoint('q')).toBe(totals.at(-1));
      expect(row.values.loss).toBe(loss);
      expect((['x', 'w', 'b', 'y'] as const).map(key => row.adjoint(key) || 0)).toEqual(inputs);
    }
  });

  it('sends upstream only after the ordered arrivals have finished', () => {
    const frame = (p: number) => reverseFrame(TL.start('collect') + p * (TL.end('collect') - TL.start('collect')));
    for (const [k, total] of [[.31, 2], [.60, 4], [.88, 6]]) {
      const f = frame(k!);
      expect(f.sum).toBe(total);
      expect(f.reverse.q_w).toBe(0);
      expect(f.reverse.q_x).toBe(0);
    }
    const moving = frame(.5);
    expect(moving.row).toBeNull();
    expect(moving.reverse.s_left).toBeGreaterThan(0);
    expect(moving.reverse.s_right).toBe(0);
    expect(reverseFrame(TL.end('read')).reverse.q_w).toBe(1);
  });

  it('holds every stop, including each distinct worked case', () => {
    expect(STOPS.at(-1)).toBe(TL.total);
    for (const stop of STOPS) expect(reverseFrame(stop).atRest, String(stop)).toBe(true);
    expect(reverseFrame(TL.end('flat')).row).toBe(FLAT);
    expect(reverseFrame(TL.end('cancel')).row).toBe(CANCEL);
    expect(reverseFrame(TL.end('guess'))).toMatchObject({ backward: false, collected: false, guessable: true });
  });

  it('matches the closed form at every slider position', () => {
    for (let w = WEIGHT.min; w <= WEIGHT.max; w += WEIGHT.step) {
      const f = reverseFrame(TL.total, w), row = f.row!;
      const q = 2 * w, error = q * q + q, total = error * (2 * q + 1);
      expect(f.explorable).toBe(true);
      expect(row.edges.s_left.contribution).toBeCloseTo(error * q, 12);
      expect(row.edges.s_right.contribution).toBeCloseTo(error * q, 12);
      expect(f.sum).toBeCloseTo(total, 12);
      expect(Math.abs(f.sum)).toBeLessThanOrEqual(f.sumScale);
      for (const { id } of EDGES) expect(Math.abs(row.edges[id].contribution) * f.pipeScale).toBeLessThanOrEqual(MAX_PIPE_WIDTH);
      expect(row.adjoint('w')).toBeCloseTo(2 * total, 12);
      expect(row.adjoint('x')).toBeCloseTo(w * total, 12);
      expect(row.adjoint('b')).toBeCloseTo(error, 12);
      expect(row.adjoint('y')).toBeCloseTo(-error, 12);
    }
    expect(reverseRow(EXPLORE_START).values).toEqual(MAIN.values);
  });

  it('renders the forward graph and prediction prompt on the server', () => {
    const html = render(h(ReverseHero, {}));
    expect(html).toContain('data-beat="guess"');
    expect(html).toContain('data-equation="question"');
    expect(html).toContain('Forward values');
    expect(html).not.toContain('Backward sensitivities');
    expect(html).not.toContain('>+6<');
    expect(html).not.toContain('>+12<');
  });
});
