import { dot, line, plane, progress, text } from '../drawing';
import type { Scene } from '../types';

const scene: Scene = {
  duration: 10,
  checkpoints: [
    { at: 0, label: 'Try the origin', note: 'The two legs of the right triangle contribute equally to the squared distance from the origin to v.', tex: '\\|\\mathbf v-0\\mathbf u\\|^2=5+5=10' },
    { at: 4.5, label: 'Reach the closest point', note: 'At the projection, the leg along the line shrinks to zero. Only the perpendicular distance remains.', tex: '\\|\\mathbf v-\\mathbf u\\|^2=5' },
    { at: 9, label: 'Go past the projection', note: 'The along-line leg grows on the other side. Its square adds the same penalty at equal distances from the projection.', tex: '\\|\\mathbf v-2\\mathbf u\\|^2=5+5=10' },
  ],
  draw(frame) {
    const { ctx, palette, time } = frame;
    const { point } = plane(frame, -0.9, 5, -0.85, 3.85);
    // The worked example has u = (2,1), v = (1,3), and projection p = u.
    const t = 2 * progress(time, 1, 8);
    const candidate = point(2 * t, t);
    const foot = point(2, 1);
    const target = point(1, 3);

    line(ctx, ...point(-0.65, -0.325), ...point(4.65, 2.325), palette.axis);
    line(ctx, ...foot, ...target, palette.derived, 2.5);
    line(ctx, ...candidate, ...foot, palette.x, 3);
    ctx.save();
    ctx.setLineDash([5, 4]);
    line(ctx, ...candidate, ...target, palette.caution, 2);
    ctx.restore();

    const side = t < 1 ? -1 : 1;
    const along = point(2 + side * 0.32, 1 + side * 0.16);
    const corner = point(2 + side * 0.32 - 0.16, 1 + side * 0.16 + 0.32);
    const up = point(2 - 0.16, 1 + 0.32);
    line(ctx, ...along, ...corner, palette.derived);
    line(ctx, ...corner, ...up, palette.derived);
    dot(ctx, ...target, 4.5, palette.ink);
    dot(ctx, ...candidate, 4.5, palette.x);
    dot(ctx, ...foot, 3, palette.primary);
    text(ctx, 'v', target[0] - 10, target[1] - 11, palette.ink, { align: 'right', math: true });
    text(ctx, 'Projection', foot[0], foot[1] + 20, palette.primary, { align: 'center', size: 13 });
    if (Math.abs(t - 1) >= 0.4) {
      text(ctx, 'tu', candidate[0] + 4, candidate[1] + 19, palette.x, { math: true });
    }

    const extra = 5 * (t - 1) ** 2;
    const score = 'Squared distance ' + (Number.isInteger(extra) ? '= ' : '≈ ') + (5 + extra).toFixed(2);
    text(ctx, score, frame.width / 2, point(0, -0.5)[1], palette.ink, { align: 'center' });
  },
};

export default scene;
