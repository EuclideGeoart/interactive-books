import { determinant2, matrix } from '../../math/linear-algebra/matrices';
import { toNumber } from '../../math/quantity/rational';
import { arrow, dot, line, plane, progress, text } from '../drawing';
import type { Scene } from '../types';

const first = [2, 0] as const;
const second = [1, 1] as const;
const original = toNumber(determinant2(matrix([[first[0], second[0]], [first[1], second[1]]])));

const determinant = { id: 'determinant', tex: String.raw`\det A(t)` };
const equals = { id: 'equals', tex: '=' };
const constant = { id: 'constant', tex: '2' };
const exchange = { id: 'exchange', tex: '-4t', role: 'derived' } as const;
const positiveSquare = { id: 'positive-square', tex: '+t^2', role: 'derived' } as const;
const negativeSquare = { ...positiveSquare, id: 'negative-square', tex: '-t^2' };
const expanded = [determinant, equals, constant, { id: 'cross-first', tex: '-3t', role: 'x' } as const, positiveSquare, { id: 'cross-second', tex: '-t', role: 'y' } as const, negativeSquare];

const scene: Scene = {
  duration: 11,
  checkpoints: [
    { at: 0, label: 'Preserved orientation', note: 'Follow the blue edge first and the green edge second. The ordered path goes counterclockwise and the signed area is 2.', terms: [{ ...determinant, tex: String.raw`\det A(0)` }, equals, constant] },
    { at: 2, label: 'Substitute the moving columns', note: 'The blue column moves from (2, 0) to (1, 1) while the green column moves the other way. Multiply blue x by green y, then subtract blue y times green x.', terms: [
      determinant, equals,
      { id: 'blue-x', tex: '(2-t)', role: 'x' }, { id: 'green-y', tex: '(1-t)', role: 'y' },
      { id: 'difference', tex: '-' }, { id: 'blue-y', tex: 't', role: 'x' }, { id: 'green-x', tex: '(1+t)', role: 'y' },
    ] },
    { at: 4, label: 'Expand at the collapse', note: 'At the halfway pose both columns equal their average, so the tile is a line segment. Expanding the cross-products shows two opposite squared terms.', terms: expanded },
    { at: 5.5, label: 'Cancel the two squares', note: 'The squared terms cancel for every value of t. The two remaining terms in t combine into −4t.', terms: expanded.map(term => term === positiveSquare || term === negativeSquare ? { ...term, cancel: true } : term) },
    { at: 6.5, label: 'Read the signed area', note: 'Only a linear dependence on t remains. At t = 1/2, the expression gives exactly zero and the tile has zero area.', terms: [determinant, equals, constant, exchange] },
    { at: 9, label: 'Reversed orientation', note: 'At the completed swap the outline returns to the original parallelogram, and the same color order now traces it clockwise. The ordinary area is still 2.', terms: [{ ...determinant, tex: String.raw`\det A(1)` }, equals, { ...constant, tex: '2' }, { ...exchange, tex: '-4' }, { id: 'final-equals', tex: '=' }, { id: 'signed-area', tex: '-2', role: 'derived' }] },
  ],
  draw(frame) {
    const { ctx, width, height, time, palette } = frame;
    const t = (progress(time, 1, 4) + progress(time, 7, 9)) / 2;
    const { point } = plane({ ...frame, height: height - 66 }, -0.5, 3.5, -0.7, 1.65);
    const origin = point(0, 0);
    const tip = point(first[0] + second[0], first[1] + second[1]);
    const a = point(first[0] + (second[0] - first[0]) * t, first[1] + (second[1] - first[1]) * t);
    const b = point(second[0] + (first[0] - second[0]) * t, second[1] + (first[1] - second[1]) * t);

    function trace(u: readonly [number, number], v: readonly [number, number]) {
      ctx.beginPath();
      ctx.moveTo(...origin);
      ctx.lineTo(...u);
      ctx.lineTo(...tip);
      ctx.lineTo(...v);
      ctx.closePath();
    }

    ctx.save();
    ctx.setLineDash([5, 4]);
    trace(point(...first), point(...second));
    ctx.strokeStyle = palette.muted;
    ctx.stroke();
    ctx.restore();

    trace(a, b);
    ctx.save();
    ctx.fillStyle = palette.derived;
    ctx.globalAlpha = 0.15;
    ctx.fill();
    ctx.restore();
    if (t === 0.5) {
      line(ctx, ...origin, ...tip, palette.derived, 3);
      dot(ctx, ...a, 4, palette.derived);
      text(ctx, 'Columns coincide', a[0], a[1] - 29, palette.derived, { align: 'center' });
    } else {
      arrow(ctx, ...origin, ...a, palette.x, 3);
      arrow(ctx, ...a, ...tip, palette.y, 3);
      line(ctx, ...origin, ...b, palette.y, 1.3);
      line(ctx, ...b, ...tip, palette.x, 1.3);
    }

    // The column-mixing matrix has determinant (1 − t)² − t².
    const signed = original * (1 - 2 * t);
    const rail = Math.min(width - 50, 440);
    const left = (width - rail) / 2;
    const y = height - 39;
    text(ctx, 'Signed area', width / 2, y - 18, palette.ink, { align: 'center', size: 13 });
    line(ctx, left, y, left + rail, y, palette.axis);
    for (const [i, label] of ['−2', '0', '2'].entries()) {
      const x = left + i * rail / 2;
      line(ctx, x, y - 4, x, y + 4, palette.axis);
      text(ctx, label, x, y + 17, palette.muted, { align: 'center', size: 12 });
    }
    dot(ctx, left + (signed + original) / (2 * original) * rail, y, 5, palette.derived);
  },
};

export default scene;
