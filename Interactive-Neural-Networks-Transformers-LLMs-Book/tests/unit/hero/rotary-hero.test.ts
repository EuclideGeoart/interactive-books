import { describe, expect, it } from 'vitest';
import { h } from 'preact';
import { render } from 'preact-render-to-string';
import RotaryHero from '../../../src/parts/p08/hero/RotaryHero';
import { BEFORE, MAX_POSITION, STOPS, TL, rotaryFrame, rotaryRow } from '../../../src/parts/p08/hero/rotary-hero';
import { shown } from '../../../src/ui/hero/format';

const gap = (pair: (typeof BEFORE.pairs)[number]) => pair.key.direction - pair.query.direction;

describe('IV-36 hero: position turns the clock hands', () => {
  it('matches the chapter’s hand formula with the scene’s slower quarter-radian turn', () => {
    for (let m = 0; m <= MAX_POSITION; m++) {
      for (let n = 0; n <= MAX_POSITION; n++) {
        const d = n - m, row = rotaryRow({ m, n });
        const fast = Math.cos(d) + 7 * Math.sin(d);
        const slow = 2 * Math.sin(d / 4);
        expect(row.offset).toBe(d);
        expect(row.pairs[0]!.dot).toBeCloseTo(fast, 12);
        expect(row.pairs[1]!.dot).toBeCloseTo(slow, 12);
        expect(row.score).toBeCloseTo((fast + slow) / 2, 12);
        expect(row.pairs.map(pair => pair.rate)).toEqual([1, .25]);
        expect(row.pairs.map(pair => pair.query.turn)).toEqual([m, m / 4]);
        expect(row.pairs.map(pair => pair.key.turn)).toEqual([n, n / 4]);
        expect(row.pairs[0]!.query.length).toBeCloseTo(Math.sqrt(5), 12);
        expect(row.pairs[0]!.key.length).toBeCloseTo(Math.sqrt(10), 12);
        expect(row.pairs[1]!.query.length).toBeCloseTo(1, 12);
        expect(row.pairs[1]!.key.length).toBeCloseTo(2, 12);
      }
    }
  });

  it('carries both angles through a shared shift, including the angular seam', () => {
    const frame = rotaryFrame(TL.start('shift') + 2);
    expect(frame.still).toBeNull();
    frame.clocks.forEach((clock, i) => {
      const before = BEFORE.pairs[i]!;
      const queryTurn = clock.query.direction - before.query.direction;
      const keyTurn = clock.key.direction - before.key.direction;
      expect(queryTurn).toBeGreaterThan(0);
      expect(queryTurn).toBeCloseTo(keyTurn, 12);
      expect(clock.key.direction - clock.query.direction).toBeCloseTo(gap(before), 12);
    });
    const still = rotaryFrame(TL.end('shift')).still!;
    expect(still.positions).toEqual({ m: 3, n: 5 });
    expect(still.offset).toBe(2);
    expect(still.score).toBeCloseTo(BEFORE.score, 12);
    expect(still.pairs[0]!.key.direction).toBeLessThan(0);
  });

  it('holds a new angle when only the key moves and keeps the sign when it passes the query', () => {
    const meet = rotaryFrame(TL.end('meet')).still!;
    const reverse = rotaryFrame(TL.end('reverse')).still!;
    expect(meet.positions).toEqual({ m: 3, n: 3 });
    expect(meet.score).toBeCloseTo(.5, 12);
    expect(reverse.positions).toEqual({ m: 3, n: 2 });
    expect(reverse.offset).toBe(-1);
    expect(reverse.score).toBeLessThan(0);
    expect(reverse.pairs[0]!.query.direction).toBe(meet.pairs[0]!.query.direction);
  });

  it('provides a still picture at every stop and uses both positions in explore', () => {
    expect(STOPS.at(-1)).toBe(TL.total);
    STOPS.forEach(stop => expect(rotaryFrame(stop).still).not.toBeNull());
    for (const id of ['turn', 'shift', 'meet', 'reverse'] as const) {
      expect(rotaryFrame(TL.start(id) + 1).still).toBeNull();
    }
    const position = { m: 8, n: 0 };
    expect(rotaryFrame(TL.total, position).still).toEqual(rotaryRow(position));
  });

  it('server-renders a prediction without the score or the answer', () => {
    const html = render(h(RotaryHero, {}));
    expect(html).toContain('data-beat="guess"');
    expect(html).toContain('data-score="question"');
    expect(html).toContain('Predict the score change');
    expect(html).not.toContain(shown(BEFORE.score).text);
    expect(html).not.toContain('only the gap between the tokens matters');
  });
});
