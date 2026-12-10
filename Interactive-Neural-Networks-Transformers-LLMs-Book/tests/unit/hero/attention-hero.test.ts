import { describe, expect, it } from 'vitest';
import { h } from 'preact';
import { render } from 'preact-render-to-string';
import AttentionHero from '../../../src/parts/p05/hero/AttentionHero';
import { CASES, MAIN, ROWS, STOPS, TL, attentionFrame, caseRest, exploreRow } from '../../../src/parts/p05/hero/attention-hero';
import { shown } from '../../../src/ui/hero/format';

const r = Math.exp(1 / Math.sqrt(2)); // the chapter's closed forms, independent of the model
describe('IV-25 hero: self-attention is a weighted blend', () => {
  it('matches the chapter’s hand-derived shares and outputs for all three queries', () => {
    const shares = [[1, 0, 0], [1 / (1 + r), r / (1 + r), 0], [1 / (2 + r), 1 / (2 + r), r / (2 + r)]];
    const outputs = [[1, 0], [1 / (1 + r), r / (1 + r)], [(1 + r) / (2 + r), (1 + r) / (2 + r)]];
    ROWS.forEach((row, i) => { row.weights.forEach((w, j) => expect(w).toBeCloseTo(shares[i]![j]!, 12)); expect(row.output.x).toBeCloseTo(outputs[i]![0]!, 12); expect(row.output.y).toBeCloseTo(outputs[i]![1]!, 12); });
  });
  it('pauses for the prediction before any share or output exists', () => {
    const f = attentionFrame(TL.end('guess')); expect(f.guessable).toBe(true); expect(f.shares).toBe(0); expect(f.output).toBeNull(); expect(f.atRest).toBe(true);
  });
  it('is still at every stop, moving between them, and ends in explore', () => {
    expect(STOPS.at(-1)).toBe(TL.total); STOPS.forEach((stop, i) => { expect(attentionFrame(stop).row, String(stop)).not.toBeNull(); if (i) expect(stop).toBeGreaterThan(STOPS[i - 1]!); });
    for (const id of ['messages', 'shares', 'blend'] as const) expect(attentionFrame((TL.start(id) + TL.end(id)) / 2).row).toBeNull();
    expect(attentionFrame(TL.start('mask') + .05 * 11).row).toBeNull();
  });
  it('holds each earlier query on its own causal row', () => CASES.forEach((c, i) => {
    const f = attentionFrame(caseRest(i)); expect(f.query).toBe(c.query); expect(f.row).toBe(ROWS[c.query]); expect(f.caption).toBe(c.note); expect(f.row!.seen).toBe(c.query + 1);
  }));
  it('shares sum to one in every frame, so a moving output also stays in the triangle', () => {
    for (let t = 0; t <= TL.total; t += .1) { const f = attentionFrame(t); expect(f.weights.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 12); if (f.output) { expect(f.output.x + f.output.y).toBeGreaterThanOrEqual(1 - 1e-9); expect(Math.max(f.output.x, f.output.y)).toBeLessThanOrEqual(1 + 1e-9); } }
  });
  it('explore sets token 2’s query exactly and leaves every message alone', () => {
    for (const q of [{ x: 2, y: -2 }, { x: -2, y: .25 }, { x: 0, y: 0 }]) { const row = exploreRow(q); expect(row.query.x).toBeCloseTo(q.x, 12); expect(row.query.y).toBeCloseTo(q.y, 12); expect(row.values).toEqual(MAIN.values); }
    exploreRow({ x: 0, y: 0 }).weights.forEach(w => expect(w).toBeCloseTo(1 / 3, 12));
  });
  it('marks rounded values as approximate', () => { expect(shown(.5)).toEqual({ sign: '=', text: '0.5' }); expect(shown(1 / 3)).toEqual({ sign: '≈', text: '0.333' }); expect(shown(-0).text).toBe('0'); });
  it('server-renders the question without the answer', () => {
    const html = render(h(AttentionHero, {})); expect(html).toContain('data-beat="guess"'); expect(html).toContain('data-equation="question"');
    expect(html).not.toContain(shown(MAIN.output.x).text); expect(html).not.toContain(shown(MAIN.weights[2]!).text);
  });
});
