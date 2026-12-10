import { describe, expect, it } from 'vitest';
import { h } from 'preact';
import { render } from 'preact-render-to-string';
import BPEHero from '../../../src/parts/p09/hero/BPEHero';
import { MAIN, TIE, TL, STOPS, bpeFrame, bpeRun, motionTiles, pieceLabel } from '../../../src/parts/p09/hero/bpe-hero';

describe('IV-39 BPE hero', () => {
  it('counts each neighbour and uses the saved nonoverlapping replacements', () => {
    const [first, second] = MAIN.training;
    expect(first!.before).toEqual([97, 97, 98, 97, 98, 97, 98, 98]);
    expect(first!.candidates).toEqual([
      { left: 97, right: 97, frequency: 1 }, { left: 97, right: 98, frequency: 3 },
      { left: 98, right: 97, frequency: 2 }, { left: 98, right: 98, frequency: 1 },
    ]);
    expect(first!.visits.map(visit => visit.countAfter)).toEqual([1, 1, 1, 2, 2, 3, 1]);
    expect(first!.after).toEqual([97, 256, 256, 256, 98]);
    expect(second!.visits.filter(visit => visit.left === 256 && visit.right === 256)).toHaveLength(2);
    expect(second!.replacements.filter(event => event.consumed === 2)).toEqual([{ position: 1, consumed: 2, id: 257 }]);
    expect(motionTiles(second!, 1).map(tile => tile.id)).toEqual([97, 257, 256, 98]);
  });

  it('shows the last-encountered aa winning the equal counts and keeps encoding in learned order', () => {
    expect(TIE.training[0]!.visits.map(({ left, right }) => [left, right])).toEqual([[98, 98], [98, 97], [97, 97]]);
    expect(TIE.training[0]!.candidates.map(pair => pair.frequency)).toEqual([1, 1, 1]);
    expect(TIE.rules[0]).toEqual({ id: 256, left: 97, right: 97, bytes: [97, 97] });
    expect(MAIN.encoding.map(pass => pass.after)).toEqual([[256, 256, 256], [257, 256]]);
  });

  it('shows byte fallback and the full model bounds without decoding partial pieces', () => {
    const empty = bpeFrame(TL.total, { corpus: '', merges: 4 }).exploration;
    expect(empty).toMatchObject({ status: 'defined', rules: [], initial: [], final: [] });
    expect(bpeRun({ corpus: 'é'.repeat(13), merges: 1 }).status).toBe('unavailable');
    const cat = bpeRun({ corpus: '猫', merges: 1 });
    expect(cat).toMatchObject({ status: 'defined', final: [231, 256], rules: [{ bytes: [140, 171] }] });
    if (cat.status !== 'defined') throw new Error(cat.reason);
    expect(pieceLabel(256, cat.rules)).toBe('#256');
    expect(pieceLabel(231, cat.rules)).toBe('E7ₕ');
  });

  it('holds all stops and renders candidates with neither a choice nor a revealed winner', () => {
    for (const stop of STOPS) expect(bpeFrame(stop).atRest, String(stop)).toBe(true);
    expect(bpeFrame(TL.start('first') + 1).atRest).toBe(false);
    expect(bpeFrame(TL.start('first') + 3).atRest).toBe(false);
    const html = render(h(BPEHero, {}));
    expect(html).toContain('data-beat="guess"');
    expect(html).toContain('b + a');
    expect(html).not.toContain('checked');
    expect(html).not.toContain('bp-winner');
    expect(html).not.toContain('Selected pair');
  });
});
