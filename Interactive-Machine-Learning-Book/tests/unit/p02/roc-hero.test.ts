import { describe, expect, it } from 'vitest';
import { h } from 'preact';
import { render } from 'preact-render-to-string';
import { BASE_SEPARATION, EXPLORE_DEFAULT, LABELS, MAX_SEPARATION, N, P, ROC_EXPLORE_CAPTION, ROC_HOLDS, ROC_TIMELINE as tl, SEPARATE_PHASES, areaUpTo, rankCounts, rocFrame, scoresAt, sweepPath } from '../../../src/parts/p02/roc-hero';
import { confusion, roc } from '../../../src/parts/p02/model/classification';
import RocHero from '../../../src/parts/p02/RocHero';

const near = (a: number, b: number, tol = 1e-12) => expect(Math.abs(a - b)).toBeLessThanOrEqual(tol * (1 + Math.abs(b)));
const sepTime = (p: number) => tl.start('separate') + p * (tl.end('separate') - tl.start('separate'));

describe('ROC hero scene is derived from the chapter model', () => {
  it('has ten positives and ten negatives and pauses for a guess after the threshold appears', () => {
    expect(P).toBe(10); expect(N).toBe(10); expect(LABELS.filter(Boolean)).toHaveLength(10);
    expect(ROC_HOLDS).toEqual([tl.end('threshold')]);
  });
  it('AUC equals the rank-pair count (ties ½) for every separation, including all-ties d = 0', () => {
    for (const d of [0, .3, BASE_SEPARATION, 1.2, MAX_SEPARATION]) {
      const scores = scoresAt(d), ranks = rankCounts(scores, LABELS);
      const total = ranks.reduce<number>((s, r) => s + (r ?? 0), 0);
      near(roc(scores, LABELS).auc.value!, total / (P * N));
    }
  });
  it('d = 0 gives identical class scores and the exact diagonal, held during the separation beat', () => {
    const f = rocFrame(sepTime((SEPARATE_PHASES.merge + SEPARATE_PHASES.hold) / 2));
    expect(f.separation).toBe(0); expect(f.auc).toBe(.5);
    f.path.forEach(v => near(v.fpr, v.tpr));
    expect(f.path).toHaveLength(P + 1);
  });
  it('the separation beat bows the curve toward AUC 1 and returns to the base model', () => {
    expect(rocFrame(sepTime(SEPARATE_PHASES.apart)).auc).toBeGreaterThan(.97);
    expect(rocFrame(tl.total).separation).toBe(BASE_SEPARATION);
  });
  it('before the sweep nothing is predicted and the point is at the origin', () => {
    const f = rocFrame(tl.end('threshold'));
    expect(f.counts).toEqual({ tp: 0, fp: 0, tn: N, fn: P });
    expect(f.dot).toEqual({ fpr: 0, tpr: 0 }); expect(f.guessable).toBe(true);
  });
  it('during the sweep the counts are the model confusion and the settled dot is a ROC vertex', () => {
    for (let k = 1; k < 20; k++) {
      const t = tl.start('sweep') + k * .5, f = rocFrame(t), c = confusion(f.scores, LABELS, f.threshold);
      expect(f.counts).toEqual({ tp: c.tp, fp: c.fp, tn: c.tn, fn: c.fn });
    }
    const scores = scoresAt(BASE_SEPARATION), vertices = roc(scores, LABELS).points;
    vertices.slice(1).forEach((v, i, rest) => {
      const after = rest[i + 1]?.threshold, thr = after == null ? Math.max(0, v.threshold! - .05) : after + 1e-9; // just before the next transition
      const { dot } = sweepPath(scores, thr);
      near(dot.fpr, v.fpr.value!); near(dot.tpr, v.tpr.value!);
    });
  });
  it('the dot only moves up for positives and right for negatives', () => {
    let prev = { fpr: 0, tpr: 0 };
    for (let k = 0; k <= 400; k++) {
      const { dot } = sweepPath(scoresAt(BASE_SEPARATION), 1 - k / 400);
      expect(dot.fpr).toBeGreaterThanOrEqual(prev.fpr - 1e-12); expect(dot.tpr).toBeGreaterThanOrEqual(prev.tpr - 1e-12);
      prev = dot;
    }
    expect(prev).toEqual({ fpr: 1, tpr: 1 });
  });
  it('the marker is always the exact operating point of the displayed counts (review finding 1)', () => {
    for (let k = 0; k <= 640; k++) {
      const f = rocFrame(k * tl.total / 640);
      if (f.counts) { expect(f.dot).toEqual({ fpr: f.counts.fp / N, tpr: f.counts.tp / P }); }
    }
    for (const d of [0, .6, 1.2, 2.3, 2.4]) for (let th = 0; th <= 100; th++) {
      const f = rocFrame(tl.total, { threshold: th / 100, separation: d }), c = confusion(scoresAt(d), LABELS, th / 100);
      expect(f.dot).toEqual({ fpr: c.fp / N, tpr: c.tp / P });
    }
  });
  it('a score exactly at the threshold is included in counts and marker alike', () => {
    const scores = scoresAt(BASE_SEPARATION), s = scores[3]!, { dot } = sweepPath(scores, s), c = confusion(scores, LABELS, s);
    expect(dot).toEqual({ fpr: c.fp / N, tpr: c.tp / P });
  });
  it('the area label during the fill is the exact partial integral, then the AUC (review finding 2)', () => {
    const full = rocFrame(tl.end('sweep')).path, f = rocFrame(tl.start('area') + 1.05);
    expect(f.area).toBeGreaterThan(0); expect(f.area).toBeLessThan(1);
    near(f.aucShown, areaUpTo(full, f.area)); near(areaUpTo(full, 1), f.auc);
    near(rocFrame(tl.end('area')).aucShown, f.auc);
  });
  it('at d = 0 each positive ties one negative: 45 wins, 45 losses, 10 ties (caption is exact)', () => {
    const s = scoresAt(0); let win = 0, tie = 0, loss = 0;
    for (let i = 0; i < P; i++) for (let j = P; j < P + N; j++) { if (s[i]! > s[j]!) win++; else if (s[i] === s[j]) tie++; else loss++; }
    expect([win, loss, tie]).toEqual([45, 45, 10]);
  });
  it('the end frame is the explore view with the displayed defaults (review finding 4)', () => {
    const f = rocFrame(tl.total), c = confusion(scoresAt(EXPLORE_DEFAULT.separation), LABELS, EXPLORE_DEFAULT.threshold);
    expect(f.caption).toBe(ROC_EXPLORE_CAPTION); expect(f.threshold).toBe(EXPLORE_DEFAULT.threshold);
    expect(f.counts).toEqual({ tp: c.tp, fp: c.fp, tn: c.tn, fn: c.fn });
  });
  it('the Scores endpoint shows no threshold-beat elements yet (review finding 7)', () => {
    const f = rocFrame(tl.end('scores'));
    expect(f.threshold).toBeNull(); expect(f.counts).toBeNull(); expect(f.dot).toBeNull(); expect(f.guessable).toBe(false);
  });
  it('explore recomputes the curve from the chosen separation and threshold', () => {
    const f = rocFrame(tl.total, { threshold: .5, separation: 1.5 }), c = confusion(scoresAt(1.5), LABELS, .5);
    expect(f.caption).toBe(ROC_EXPLORE_CAPTION); near(f.auc, roc(scoresAt(1.5), LABELS).auc.value!);
    expect(f.counts).toEqual({ tp: c.tp, fp: c.fp, tn: c.tn, fn: c.fn });
    expect(rocFrame(5, { threshold: .5, separation: 1.5 }).separation).toBe(BASE_SEPARATION);
  });
  it('server-renders the guess frame without leaking the AUC', () => {
    const html = render(h(RocHero, { scope: 'unit-roc' }));
    expect(html).toContain('data-hero-scene="roc-sweep"'); expect(html).toContain('data-beat="threshold"');
    expect(html).not.toContain('AUC ='); expect(html).not.toContain('data-auc'); expect((html.match(/class="roc-(pos|neg)"/g) ?? []).length).toBe(20);
  });
});
