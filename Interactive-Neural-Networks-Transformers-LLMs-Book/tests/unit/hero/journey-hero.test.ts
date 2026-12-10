import { describe, expect, it } from 'vitest';
import { DEFAULT_IV66, deriveIV66 } from '../../../src/parts/p15/model/iv66';
import { MAIN, PROMPTS, RUNS, STOPS, TL, journeyFrame, n, tip } from '../../../src/parts/p15/hero/journey-hero';

describe('IV-66 journey hero', () => {
  it('tells the story the model computes for ba', () => {
    expect(MAIN.passes.map(p => p.pieces.map(x => x.name))).toEqual([['b', 'a'], ['b', 'a', 'ab']]);
    expect(MAIN.passes.map(p => p.pick.name)).toEqual(['ab', 'ab']); expect(MAIN.text).toBe('baabab');
  });
  it('reads scores, shares and picks straight from deriveIV66', () => {
    for (const prompt of PROMPTS) {
      const r = deriveIV66({ ...DEFAULT_IV66, text: prompt }); if (r.status !== 'defined') throw new Error(r.reason);
      RUNS[prompt].passes.forEach((pass, f) => {
        const T = pass.pieces.length, row = (id: string) => (r.tensors.find(t => t.id === `capstone_forward${f}_${id}`)!.values as number[]).slice((T - 1) * 5, T * 5), keep = [0, 1, 2, 4];
        expect(pass.choices.map(c => c.score)).toEqual(keep.map(c => row('Logits')[c])); expect(pass.choices.map(c => c.share)).toEqual(keep.map(c => row('Probabilities')[c]));
        expect(pass.choices.reduce((s, c) => s + c.share, 0)).toBeCloseTo(1, 12); expect(pass.pick.name).toBe([...pass.choices].sort((a, b) => b.score - a.score)[0]!.name);
        for (const c of pass.choices) expect(tip(pass).x * c.arrow.x + tip(pass).y * c.arrow.y).toBeCloseTo(c.score, 12);
        pass.listening.forEach(shares => expect(shares.reduce((s, w) => s + w, 0)).toBeCloseTo(1, 12));
      });
    }
  });
  it('makes claims the numbers support, as displayed', () => {
    const [first] = MAIN.passes, end = tip(first!), ab = first!.choices.find(c => c.name === 'ab')!;
    expect(end.x).toBeGreaterThan(end.y); expect(Number(n(end.x)) + Number(n(end.y))).toBeCloseTo(Number(n(ab.score)), 9);
    expect(first!.stages[1]![1]!.y - first!.stages[0]![1]!.y).toBe(.5); expect(first!.stages[1]![0]).toEqual(first!.stages[0]![0]);
  });
  it('rests at every stop on an exact stage, and is continuous in between', () => {
    expect([...STOPS]).toEqual([...STOPS].sort((a, b) => a - b)); expect(STOPS.at(-1)).toBe(TL.total);
    for (const stop of STOPS) { const f = journeyFrame(stop); expect(f.atRest, String(stop)).toBe(true); expect(Number.isInteger(f.stage), String(stop)).toBe(true); expect(f.caption).not.toBe(''); if (f.grow > 0) expect(f.tips).toEqual(f.pass.stages[f.stage]); }
    expect(STOPS.map(s => journeyFrame(s).stage)).toEqual([0, 1, 2, 3, 5, 5, 5, 1, 5, 5]);
    for (let t = 0; t < TL.total; t += .02) { const a = journeyFrame(t), b = journeyFrame(Math.min(TL.total, t + .02)); if (a.pass === b.pass && a.grow === 1 && b.grow === 1) a.tips.forEach((p, i) => expect(Math.hypot(p.x - b.tips[i]!.x, p.y - b.tips[i]!.y)).toBeLessThan(.12)); }
  });
  it('keeps every arrow inside the picture', () => {
    const fits = (f: ReturnType<typeof journeyFrame>) => f.tips.every(p => { const x = p.x * f.grow, y = p.y * f.grow; return x > f.view.xMin + .2 && x < f.view.xMax - .2 && y > f.view.yMin + .1 && y < f.view.yMax - .2; });
    for (let t = 0; t <= TL.total; t += .05) expect(fits(journeyFrame(t)), `t=${t}`).toBe(true);
    for (const prompt of PROMPTS) expect(fits(journeyFrame(TL.total, prompt)), prompt).toBe(true);
  });
});
