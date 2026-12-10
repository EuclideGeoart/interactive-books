import { describe, expect, it } from 'vitest';
import { h } from 'preact';
import { render } from 'preact-render-to-string';
import MoeHero from '../../../src/parts/p15/hero/MoeHero';
import { EXPLORE_START, MAIN, ROOM, STOPS, TL, moeCase, moeFrame } from '../../../src/parts/p15/hero/moe-hero';

describe('IV-62 hero: choose experts for each token', () => {
  it('matches the hand worksheet for the first two tokens and shows different pairs', () => {
    const [first, second] = MAIN.tokens;
    expect(first.scores).toEqual([1, 0, 1]);
    expect(second.scores).toEqual([0, 1, 1]);
    expect(first.routes.map(route => route.expert)).toEqual([0, 2]);
    expect(second.routes.map(route => route.expert)).toEqual([1, 2]);
    expect(first.routes.map(route => route.output)).toEqual([[2, 1], [.5, 1.5]]);
    expect(first.output).toEqual([1.25, 1.25]);
    expect(second.output).toEqual([.75, .75]);
  });

  it('retains the smaller gate when the expert with the larger gate is full', () => {
    const row = MAIN.tokens[2], q = Math.exp(-1), small = q / (1 + q);
    expect(row.routes[0]).toMatchObject({ expert: 2, kept: false, countBefore: 2, output: null, message: [0, 0] });
    expect(row.routes[1]).toMatchObject({ expert: 0, kept: true, output: [1, 1] });
    expect(row.routes[1].gate).toBeCloseTo(small, 14);
    expect(row.output[0]).toBeCloseTo(small, 14);
    expect(row.output[1]).toBeCloseTo(small, 14);
    expect(row.used).toBe(1);
    expect(MAIN.tokens.map(token => token.occupied)).toEqual([[1, 0, 1], [1, 1, 2], [2, 1, 2]]);
    expect(MAIN.loads).toEqual([2, 1, 2]);
    expect(ROOM.tokens[2].scores).toEqual(row.scores);
    expect(ROOM.tokens[2].output[0]).toBeCloseTo(1, 14);
    expect(ROOM.tokens[2].output[1]).toBeCloseTo(2 - small, 14);
  });

  it('holds every stop, keeps dispatch ahead of the join, and follows both Explore controls', () => {
    for (const stop of STOPS) expect(moeFrame(stop).atRest, String(stop)).toBe(true);
    expect(moeFrame(TL.end('guess'))).toMatchObject({ guessable: true, dispatch: 0, join: 0 });
    expect(moeFrame(TL.start('route') + 1)).toMatchObject({ compute: 0, join: 0 });
    expect(moeFrame(TL.end('second')).row).toBe(MAIN.tokens[1]);
    expect(moeFrame(TL.end('full')).row).toBe(MAIN.tokens[2]);
    const left = moeCase({ x: -2, topK: 2 }).tokens[2];
    expect(left.routes.map(route => route.expert)).toEqual([1, 2]);
    const one = moeFrame(TL.total, { ...EXPLORE_START, topK: 1 });
    expect(one.row.routes).toHaveLength(1);
    expect(one.row.routes[0]).toMatchObject({ expert: 2, gate: 1, kept: true });
  });

  it('server-renders scores and unselected guesses before any expert runs', () => {
    const html = render(h(MoeHero, {}));
    expect(html).toContain('data-beat="guess"');
    expect(html).toContain('Score 1');
    expect(html.match(/aria-pressed="false"/g)).toHaveLength(3);
    expect(html).not.toContain('data-routes=');
    expect(html).not.toContain('data-output=');
    expect(html).not.toContain('ran for this token');
  });
});
