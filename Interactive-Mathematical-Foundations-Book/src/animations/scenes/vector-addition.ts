import { arrow, dot, line, plane, progress, text } from '../drawing';
import type { Scene } from '../types';

const scene: Scene = {
  duration: 9,
  checkpoints: [
    { at: 0, label: 'Start at the origin', note: 'Travel by (2, 1) and then by (1, 2). The shortcut from start to finish is the sum.', tex: '(2,1)+(1,2)=(3,3)' },
    { at: 4, label: 'Shift the whole journey', note: 'The start, turn and finish all move one unit left. Each arrow keeps the same components.', tex: '(2,3)-(-1,0)=(3,3)' },
    { at: 8, label: 'Compare the two routes', note: 'The live route now starts two units left of the original. Its endpoint has moved just as far, so its total displacement is the same.', tex: '(1,3)-(-2,0)=(3,3)' },
  ],
  draw(frame) {
    const { ctx, palette, time } = frame;
    const { point } = plane(frame, -2.85, 3.9, -1.15, 3.85);
    const shift = -2 * progress(time, 1, 7);

    line(ctx, ...point(-2.6, 0), ...point(3.55, 0), palette.grid);
    line(ctx, ...point(0, -0.5), ...point(0, 3.5), palette.grid);

    ctx.save();
    ctx.setLineDash([4, 4]);
    const originalStart = point(0, 0);
    const originalTurn = point(2, 1);
    const originalEnd = point(3, 3);
    line(ctx, ...originalStart, ...originalTurn, palette.muted);
    line(ctx, ...originalTurn, ...originalEnd, palette.muted);
    line(ctx, ...originalStart, ...originalEnd, palette.muted);
    line(ctx, ...originalEnd, ...point(1, 3), palette.grid);
    ctx.restore();

    const start = point(shift, 0);
    const turn = point(shift + 2, 1);
    const end = point(shift + 3, 3);
    arrow(ctx, ...start, ...end, palette.primary, 2.5);
    arrow(ctx, ...start, ...turn, palette.x, 2.5);
    arrow(ctx, ...turn, ...end, palette.y, 2.5);
    dot(ctx, ...start, 3.5, palette.ink);

    const [ux, uy] = point(shift + 1, 0.5);
    const [vx, vy] = point(shift + 2.5, 2);
    const [sumX, sumY] = point(shift + 1.5, 1.5);
    text(ctx, 'u', ux + 4, uy + 15, palette.x, { math: true });
    text(ctx, 'v', vx + 10, vy - 3, palette.y, { math: true });
    text(ctx, 'u + v', sumX - 9, sumY - 5, palette.primary, { align: 'right', math: true });
    text(ctx, 'Total displacement (3, 3)', frame.width / 2, point(0, -0.85)[1], palette.ink, { align: 'center' });
  },
};

export default scene;
