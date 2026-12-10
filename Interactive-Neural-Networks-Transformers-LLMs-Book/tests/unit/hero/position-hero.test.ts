import { describe, expect, it } from 'vitest';
import { h } from 'preact';
import { render } from 'preact-render-to-string';
import PositionHero from '../../../src/parts/p08/hero/PositionHero';
import { DEFAULT_ORDER, FOCUS, OFF, ON, ORDERS, STOPS, TL, positionFrame, positionRun } from '../../../src/parts/p08/hero/position-hero';

const r = Math.exp(1 / Math.sqrt(2)), Z = 2 * r + 1, H = 2 + r;
const raw = [[2 * r / Z, (1 + r) / Z], [(1 + r) / Z, 2 * r / Z], [(1 + r) / H, (1 + r) / H]];
const pairClose = (actual: readonly number[], expected: readonly number[]) =>
  expected.forEach((v, i) => expect(actual[i]).toBeCloseTo(v, 12));

describe('IV-34 hero: outputs follow reordered cards', () => {
  it('carries all outputs and C’s shares by token for every unmasked no-signal order', () => {
    ORDERS.forEach((order, permutation) => {
      const run = positionRun(permutation, false);
      expect(run.order).toEqual(order);
      run.after.forEach((card, i) => {
        expect(card.slot).toBe(order.indexOf(i as 0 | 1 | 2));
        pairClose(card.output, raw[i]!);
        pairClose(run.before[i]!.output, raw[i]!);
        expect(card.share).toBeCloseTo((i === FOCUS ? r : 1) / H, 12);
      });
      pairClose(run.comparison.difference, [0, 0]);
    });
  });

  it('uses the pinned-slot example’s saved results and agrees with the hand calculation', () => {
    const denominator = r + r ** 3 + r ** 5;
    const second = (r ** 3 + 2 * r ** 5) / denominator;
    expect(ON.signals).toEqual([[0, 0], [1, 0], [0, 1]]);
    pairClose(ON.comparison.before, [1, second]);
    pairClose(ON.comparison.after, [1, 1]);
    pairClose(ON.comparison.difference, [0, 1 - second]);
    ON.after.forEach(card => expect(card.share).toBeCloseTo(1 / 3, 12));
    ON.before.forEach((card, i) => expect(card.share).toBeCloseTo(r ** (1 + 2 * i) / denominator, 12));
    pairClose(positionRun(0, true).comparison.difference, [0, 0]);
  });

  it('repeats the same trajectory, keeps the signals pinned, and hides readouts in motion', () => {
    for (let second = .1; second < 4.3; second += .2) {
      const a = positionFrame(TL.start('shuffle') + second), b = positionFrame(TL.start('shuffle-signal') + second);
      expect(a.atRest).toBe(false); expect(b.atRest).toBe(false);
      expect(a.signalStrength).toBe(0); expect(b.signalStrength).toBe(1);
      expect(b.run.signals).toEqual(ON.signals);
      a.cards.forEach((card, i) => {
        expect(card.slot).toBeCloseTo(b.cards[i]!.slot, 12);
        expect(card.lift).toBeCloseTo(b.cards[i]!.lift, 12);
      });
    }
  });

  it('holds every stop, resets to the signaled starting order, and honors both explore controls', () => {
    STOPS.forEach(stop => expect(positionFrame(stop).atRest).toBe(true));
    expect(positionFrame(TL.end('shuffle')).cards.map(card => card.output)).toEqual(OFF.after.map(card => card.output));
    expect(positionFrame(TL.end('signal')).cards.map(card => card.slot)).toEqual([0, 1, 2]);
    expect(positionFrame(TL.end('signal')).cards.map(card => card.output)).toEqual(ON.before.map(card => card.output));
    for (const signal of [false, true]) {
      const explore = positionFrame(TL.total, { permutation: 2, signal });
      expect(explore.cards.map(card => card.slot)).toEqual([1, 0, 2]);
      expect(explore.run).toEqual(positionRun(2, signal));
    }
    expect(positionFrame(TL.total, { permutation: DEFAULT_ORDER, signal: true }).signalResult).toBe(true);
  });

  it('server-renders only the uncommitted prediction', () => {
    const html = render(h(PositionHero, {}));
    expect(html).toContain('data-beat="guess"');
    expect(html.match(/aria-pressed="false"/g)).toHaveLength(3);
    expect(html).not.toContain('data-comparison');
    expect(html).not.toContain('data-slot-signal');
    expect(html).not.toContain('The outputs reorder');
  });
});
