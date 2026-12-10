import { describe, expect, it } from 'vitest';
import { h } from 'preact';
import { render } from 'preact-render-to-string';
import SamplingHero from '../../../src/parts/p11/hero/SamplingHero';
import { COOL, CUT_STOP, EXPLORE_START, FAVOURITE, MAIN, NUCLEUS_STOP, STOPS, TL, WARM, drawBatch, samplingFrame, samplingRow, share } from '../../../src/parts/p11/hero/sampling-hero';

describe('IV-46 hero sampling', () => {
  it('uses the hand-calculated shares at each temperature and keeps one whole as they move', () => {
    for (const row of [MAIN, COOL, WARM]) {
      const t = row.temperature, weights = [Math.exp(1 / t), 1, 1, Math.exp(1.5 / t)];
      const total = weights[0]! + 2 + weights[3]!;
      row.base.forEach((v, i) => expect(v).toBeCloseTo(weights[i]! / total, 12));
    }
    for (let t = 0; t <= TL.end('warm'); t += .05) {
      expect(samplingFrame(t).ranked.at(-1)!.to).toBeCloseTo(1, 12);
    }
  });

  it('cuts the tie by public ID, then crosses p on the normalized shares', () => {
    const a = Math.exp(1), ab = Math.exp(1.5);
    expect(MAIN.ids).toEqual([256, 97, 98, 512]);
    expect(samplingFrame(CUT_STOP).bars[2]).toBe(0);
    expect(samplingFrame(CUT_STOP).ranked.at(-1)!.to).toBeCloseTo((ab + a + 1) / (ab + a + 2), 12);
    MAIN.topKP.forEach((v, i) => expect(v).toBeCloseTo([a, 1, 0, ab][i]! / (ab + a + 1), 12));
    expect(samplingFrame(NUCLEUS_STOP).threshold).toBe(.8);
    expect(MAIN.kept).toEqual([3, 0]);
    expect(MAIN.finalMass).toBeCloseTo((ab + a) / (ab + a + 1), 12);
    expect(samplingRow({ ...EXPLORE_START, topP: 1 }).kept).toEqual([3, 0, 1]);
  });

  it('places the exact seed-zero draw on the smaller share in public ID order', () => {
    const f = samplingFrame(TL.end('draw')), first = f.intervals[0]!, second = f.intervals[1]!;
    expect([first.token, second.token]).toEqual([0, 3]);
    expect(first.from).toBe(0);
    expect(first.to).toBeCloseTo(1 / (1 + Math.exp(.5)), 12);
    expect(second.from).toBe(first.to);
    expect(second.rankFrom).toBe(0);
    expect(first.rankFrom).toBeCloseTo(1 - first.to, 12);
    expect(samplingFrame(TL.end('nucleus')).reorder).toBe(0);
    expect(f.reorder).toBe(1);
    expect(second.to).toBeCloseTo(1, 12);
    expect(f.row.draw).toBe(1013904223 / 2 ** 32);
    expect(f.picked).toBe(0);
    expect(f.row.pickedID).toBe(97);
    const later = samplingFrame(TL.total, { ...EXPLORE_START, seed: 2782269413 });
    expect(later.row.draw).toBe(.5);
    expect(later.row.pickedID).toBe(256);
  });

  it('holds every stop, ends in explore and leaves moving frames unlabelled', () => {
    expect(STOPS.at(-1)).toBe(TL.total);
    STOPS.forEach((stop, i) => {
      expect(stop).toBeGreaterThan(STOPS[i - 1] ?? 0);
      expect(samplingFrame(stop).atRest, String(stop)).toBe(true);
    });
    for (const id of ['cool', 'warm', 'top-k', 'nucleus', 'draw'] as const) {
      expect(samplingFrame(TL.start(id) + 1).atRest, id).toBe(false);
    }
    expect(samplingFrame(TL.total).explorable).toBe(true);
  });

  it('server-renders the prediction with only the starting shares', () => {
    const html = render(h(SamplingHero, {}));
    expect(html).toContain('data-beat="guess"');
    expect(html).toContain(share(MAIN.base[FAVOURITE]!));
    expect(html).not.toContain(share(COOL.base[FAVOURITE]!));
    expect(html).not.toContain('data-picked');
    expect(html).not.toContain('Final shares');
  });
});

describe('IV-46 draw batch', () => {
  it('uses the twenty consecutive LCG states after the displayed draw', () => {
    const { draws, counts, last } = drawBatch(MAIN);
    const modulus = 2n ** 32n;
    let state = 1013904223n;
    const aShare = 1 / (1 + Math.exp(.5));
    let aDraws = 0;
    expect(draws).toHaveLength(20);
    for (const draw of draws) {
      expect(draw.seed).toBe(Number(state));
      state = (1664525n * state + 1013904223n) % modulus;
      expect(draw.draw).toBe(Number(state) / Number(modulus));
      const picksA = draw.draw < aShare;
      expect(draw.pickedID).toBe(picksA ? 97 : 256);
      if (picksA) aDraws++;
    }
    expect(last.nextSeed).toBe(Number(state));
    expect(counts).toEqual([aDraws, 0, 0, 20 - aDraws]);
  });
});
