import { arrow, dot, line, plane, progress, text } from '../drawing';
import type { Scene } from '../types';

const scene: Scene = {
  duration: 9,
  checkpoints: [
    { at: 0, label: 'Start with the identity', note: 'The unit square, the basis, and the input vector are at their original positions.', tex: 'A(0)\\mathbf x=\\mathbf x=(2,1)' },
    { at: 4, label: 'Halfway through the shear', note: 'Points on the horizontal line at height 1 shift right by half a unit. The first basis vector stays fixed.', tex: 'A(1/2)(2,1)=(5/2,1)' },
    { at: 8, label: 'Read the new columns', note: 'The first column stays horizontal. The second leans right by one unit, and the same rule takes the input to (3, 1).', tex: 'A(1)\\mathbf x=2(1,0)+(1,1)=(3,1)' },
  ],
  draw(frame) {
    const { ctx, palette, time } = frame;
    const { point } = plane(frame, -1.65, 4.25, -1.85, 2.85);
    const origin = point(0, 0);
    // Each instant evaluates the horizontal shear A(s) = [[1,s],[0,1]].
    const s = progress(time, 1, 7);
    const image = (x: number, y: number) => point(x + s * y, y);

    ctx.save();
    ctx.setLineDash([3, 4]);
    for (let x = -1; x <= 3; x++) line(ctx, ...point(x, -1), ...point(x, 2), palette.grid);
    for (let y = -1; y <= 2; y++) line(ctx, ...point(-1, y), ...point(3, y), palette.grid);
    line(ctx, ...origin, ...point(2, 1), palette.muted);
    line(ctx, ...point(0, 1), ...point(1, 1), palette.muted);
    line(ctx, ...point(1, 0), ...point(1, 1), palette.muted);
    ctx.restore();

    for (let x = 0; x <= 2; x++) line(ctx, ...image(x, -1), ...image(x, 2), palette.axis);
    line(ctx, ...image(-0.5, 0), ...image(3, 0), palette.axis);
    line(ctx, ...image(-0.5, 2), ...image(2, 2), palette.axis);

    ctx.save();
    ctx.globalAlpha = 0.13;
    ctx.fillStyle = palette.primary;
    ctx.beginPath();
    ctx.moveTo(...origin);
    ctx.lineTo(...image(1, 0));
    ctx.lineTo(...image(1, 1));
    ctx.lineTo(...image(0, 1));
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    line(ctx, ...image(0, 1), ...image(1, 1), palette.x, 2);
    line(ctx, ...image(1, 0), ...image(1, 1), palette.y, 2);
    dot(ctx, ...point(0, 1), 2.5, palette.muted);
    dot(ctx, ...point(2, 1), 3, palette.muted);
    arrow(ctx, ...origin, ...image(2, 1), palette.primary, 2.5);
    arrow(ctx, ...origin, ...image(1, 0), palette.x, 2.5);
    arrow(ctx, ...origin, ...image(0, 1), palette.y, 2.5);

    const [ex, ey] = image(1, 0);
    const [fx, fy] = image(0, 1);
    const [vx, vy] = image(2, 1);
    text(ctx, 'A(s)e₁', ex, ey + 19, palette.x, { align: 'center', math: true });
    text(ctx, 'A(s)e₂', fx - 6, fy - 12, palette.y, { align: 'right', math: true });
    text(ctx, 'A(s)x', vx + 6, vy - 12, palette.primary, { math: true });
    if (s >= 0.65) {
      const [x, y] = point(2, 1);
      text(ctx, 'x', x, y + 16, palette.muted, { align: 'center', math: true });
    }

    const [labelX, labelY] = point(1.25, -1.55);
    text(ctx, `(x, y) ↦ (x + sy, y)    s ≈ ${s.toFixed(2)}`, labelX, labelY, palette.ink, { align: 'center', math: true });
  },
};

export default scene;
