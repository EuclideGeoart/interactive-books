import { describe, expect, it } from 'vitest';
import { h } from 'preact';
import { render } from 'preact-render-to-string';
import KVCacheHero from '../../../src/parts/p12/hero/KVCacheHero';
import { EDITED_RUNS, ORIGINAL_RUNS, STOPS, TL, cacheFrame } from '../../../src/parts/p12/hero/kv-cache-hero';

describe('IV-48 cache hero', () => {
  it('counts cumulative pairs across actual full calls and cached appends', () => {
    ORIGINAL_RUNS.forEach((run, i) => {
      const n = i + 1;
      expect(run.fullRows).toBe(n);
      expect(run.fullTotal).toBe(n * (n + 1) / 2);
      expect(run.cachedRows).toBe(n);
      expect(run.entries).toBe(n);
      expect(run.retainedExact).toBe(true);
    });
  });

  it('matches the hand-derived K, V and final class probabilities', () => {
    const alpha = 1 / Math.sqrt(5), k2 = [alpha * (Math.cos(2) + Math.sin(2)), alpha * (Math.sin(2) - Math.cos(2))];
    const main = ORIGINAL_RUNS[2]!;
    expect(main.cached.map(pair => pair.id)).toEqual([97, 98, 97]);
    main.cached[2]!.key.forEach((coordinate, i) => expect(coordinate).toBeCloseTo(k2[i]!, 14));
    main.cached[2]!.value.forEach((coordinate, i) => expect(coordinate).toBeCloseTo(i === 0 ? alpha : -alpha, 14));
    const g = Math.SQRT2 / 5, e0 = Math.exp(g * (Math.cos(2) - 1)), e1 = Math.exp(-g * (1 + Math.cos(1)));
    const blend = alpha * (e0 - e1 + 1) / (e0 + e1 + 1), d = .5 + blend;
    const weights = [Math.exp(1 + blend + d / Math.sqrt(1 + d * d)), Math.exp(-blend), 1];
    const normalizer = weights.reduce((sum, w) => sum + w, 0);
    main.cachedP.forEach((p, i) => expect(p).toBeCloseTo(weights[i]! / normalizer, 14));
    expect(main.fullP).toEqual(main.cachedP);
    expect(main.probabilityGap).toBe(0);
  });

  it('keeps past pairs under appending and builds a different first pair for edited text', () => {
    const original = ORIGINAL_RUNS[2]!, edited = EDITED_RUNS[2]!;
    expect(original.cached.slice(0, 2)).toEqual(ORIGINAL_RUNS[1]!.cached);
    expect(edited.cached[0]!.key).toEqual(original.cached[1]!.value);
    expect(edited.cached[0]!.value).toEqual(original.cached[1]!.value);
    expect(edited.cached.slice(1)).toEqual(original.cached.slice(1));
    expect(cacheFrame(TL.total, { length: 1, edited: true }).run.text).toBe('b');
  });

  it('adds one fresh rebuild to the work already done before the edit', () => {
    expect(cacheFrame(TL.end('memory')).rebuild).toBeNull();
    expect(cacheFrame(TL.end('edit')).rebuild).toEqual({ oldFull: 6, oldCached: 3, full: 3, cached: 3, fullTotal: 9, cachedTotal: 6 });
    expect(cacheFrame(TL.total).rebuild).toBeNull();
  });

  it('holds every stop and server-renders unselected predictions', () => {
    for (const stop of STOPS) expect(cacheFrame(stop).atRest).toBe(true);
    expect(cacheFrame(TL.start('third') + 1.5).atRest).toBe(false);
    const html = render(h(KVCacheHero, {}));
    expect(html).toContain('data-beat="guess"');
    expect(html).not.toContain('checked');
    expect(html).not.toContain('6 pairs made');
    expect(html).not.toContain('Largest probability gap');
  });
});
