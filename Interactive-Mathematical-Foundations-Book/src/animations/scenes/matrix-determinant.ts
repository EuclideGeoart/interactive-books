import { determinant2, matrix } from '../../math/linear-algebra/matrices';
import { toNumber } from '../../math/quantity/rational';
import { arrow, dot, line, plane, progress, text } from '../drawing';
import type { Scene } from '../types';

const first = [2, 0] as const;
const second = [1, 1] as const;
const original = toNumber(determinant2(matrix([[first[0], second[0]], [first[1], second[1]]])));

const scene: Scene = {
  duration: 10,
  checkpoints: [
    { at: 0, label: 'Preserved orientation', note: 'Follow the blue edge first and the green edge second. The ordered path goes counterclockwise and the signed area is 2.', tex: '\\det[\\mathbf a_1\\;\\mathbf a_2]=2' },
    { at: 4, label: 'The tile collapses', note: 'Halfway through the exchange, both columns equal their average. The tile is a line segment and its area is zero.', tex: '\\det A(1/2)=0' },
    { at: 8, label: 'Reversed orientation', note: 'The columns traded places. The outline returns to the original parallelogram, and the same color order now traces it clockwise.', tex: '\\det[\\mathbf a_2\\;\\mathbf a_1]=-2,\\quad |\\det|=2' },
  ],
  draw(frame) {
    const { ctx, width, height, time, palette } = frame;
    const t = (progress(time, 1, 4) + progress(time, 5, 8)) / 2;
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
