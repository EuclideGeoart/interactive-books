import { arrow, dot, line, plane, progress, text } from '../drawing';
import type { Scene } from '../types';

const scene: Scene = {
  duration: 10,
  checkpoints: [
    { at: 0, label: 'Compare three inputs', note: 'Compare one vector along each axis and their sum. Each dotted line passes through the origin and one input.', tex: '\\mathbf e_1+\\mathbf e_2=(1,1)' },
    { at: 2, label: 'Stretch along the x-axis', note: 'The first axis vector doubles in length and points the same way.', tex: 'A\\mathbf e_1=2\\mathbf e_1' },
    { at: 4.5, label: 'Reverse along the y-axis', note: 'The second axis vector keeps its length and points the opposite way along the same line.', tex: 'A\\mathbf e_2=-\\mathbf e_2' },
    { at: 7, label: 'Test the diagonal', note: 'The two images add to (2, −1). The sum has left the diagonal line shared by its input and the origin.', tex: 'A(1,1)=(2,-1)' },
  ],
  draw(frame) {
    const { ctx, palette, time } = frame;
    const { point } = plane(frame, -2.35, 3.2, -2.15, 2.45);
    const origin = point(0, 0);

    ctx.save();
    ctx.setLineDash([4, 5]);
    line(ctx, ...point(-1.85, 0), ...point(2.75, 0), palette.axis);
    line(ctx, ...point(0, -1.65), ...point(0, 1.75), palette.axis);
    line(ctx, ...point(-1.55, -1.55), ...point(1.7, 1.7), palette.muted);
    ctx.restore();

    const [ux, uy] = point(1, 0);
    const [vx, vy] = point(0, 1);
    const [wx, wy] = point(1, 1);
    dot(ctx, ux, uy, 3.25, palette.muted);
    dot(ctx, vx, vy, 3.25, palette.muted);
    line(ctx, ...origin, wx, wy, palette.muted);
    dot(ctx, wx, wy, 3.25, palette.muted);
    text(ctx, 'e₁', ux, uy - 10, palette.muted, { align: 'center', math: true });
    text(ctx, 'e₂', vx - 8, vy - 5, palette.muted, { align: 'right', math: true });
    text(ctx, 'e₁ + e₂', wx + 7, wy - 9, palette.muted, { math: true });

    // The chapter's A = diag(2,−1) acts once on each input.
    if (time > 6.25) {
      ctx.save();
      ctx.globalAlpha = progress(time, 6.25, 7);
      const output = point(2, -1);
      ctx.save();
      ctx.setLineDash([3, 4]);
      line(ctx, ...point(2, 0), ...output, palette.y);
      line(ctx, ...point(0, -1), ...output, palette.x);
      ctx.restore();
      arrow(ctx, ...origin, ...output, palette.primary, 2.5);
      text(ctx, 'A(e₁ + e₂)', output[0] + 8, output[1] + 8, palette.primary, { math: true });
      ctx.restore();
    }
    if (time > 1.25) {
      ctx.save();
      ctx.globalAlpha = progress(time, 1.25, 2);
      const output = point(2, 0);
      arrow(ctx, ...origin, ...output, palette.x, 2.5);
      text(ctx, '2e₁', output[0] + 7, output[1] - 9, palette.x, { math: true });
      ctx.restore();
      dot(ctx, ux, uy, 2.75, palette.muted);
    }
    if (time > 3.75) {
      ctx.save();
      ctx.globalAlpha = progress(time, 3.75, 4.5);
      const output = point(0, -1);
      arrow(ctx, ...origin, ...output, palette.y, 2.5);
      text(ctx, '−e₂', output[0] - 8, output[1] - 4, palette.y, { align: 'right', math: true });
      ctx.restore();
    }
  },
};

export default scene;
