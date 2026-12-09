import { descentTrace } from '../../math/optimization/descent';
import { arrow, dot, line, plane, progress, text } from '../drawing';
import type { Scene } from '../types';

const step = descentTrace({ objective: 'quadratic', a: 1, center: 2, start: [0, 1], eta: 1, iterations: 1, constraint: 'box' }).frames[0]!.state;

const scene: Scene = {
  duration: 9,
  checkpoints: [
    { at: 0, label: 'Feasible start', note: 'The current iterate sits on the top edge of the box.', tex: '\\theta_0=(0,1)' },
    { at: 2.5, label: 'Propose', note: 'The gradient update proposes a point outside the box.', tex: 'z_0=(2,-3)' },
    { at: 5, label: 'Project', note: 'Clamping both coordinates reaches the closest point in the box.', tex: 'P_C(z_0)=(1,-1)' },
    { at: 7.5, label: 'Commit', note: 'The accepted displacement joins the previous and next feasible iterates.', tex: 'd_0=\\theta_1-\\theta_0=(1,-2)' },
  ],
  draw(frame) {
    const { ctx, palette, time } = frame;
    const { point } = plane(frame, -2.35, 3.25, -4.25, 2.1);
    const start = point(...step.point);
    const proposal = point(...step.projection!.proposed);
    const next = point(...step.next);
    const [left, top] = point(-1, 1);
    const [right, bottom] = point(1, -1);
    const drawVector = (from: readonly [number, number], to: readonly [number, number], color: string, a: number, b: number, size = 2) => {
      const p = progress(time, a, b);
      arrow(ctx, ...from, from[0] + p * (to[0] - from[0]), from[1] + p * (to[1] - from[1]), color, size);
    };

    for (let x = -2; x <= 3; x++) line(ctx, ...point(x, -3.4), ...point(x, 1.5), x === 0 ? palette.axis : palette.grid);
    for (let y = -3; y <= 1; y++) line(ctx, ...point(-2, y), ...point(3, y), y === 0 ? palette.axis : palette.grid);
    ctx.save();
    ctx.globalAlpha = 0.13;
    ctx.fillStyle = palette.derived;
    ctx.fillRect(left, top, right - left, bottom - top);
    ctx.restore();
    ctx.strokeStyle = palette.derived;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(left, top, right - left, bottom - top);
    text(ctx, 'Feasible box', left - 6, top + 13, palette.ink, { align: 'right', size: 12 });

    drawVector(start, proposal, palette.caution, 0.65, 2.5);
    drawVector(proposal, next, palette.derived, 3.1, 5);
    drawVector(start, next, palette.primary, 5.75, 7.5, 3);
    dot(ctx, ...start, 4.5, palette.x);
    text(ctx, 'Start (0, 1)', start[0], start[1] - 14, palette.ink, { align: 'center', size: 12 });
    if (time >= 2.5) {
      dot(ctx, ...proposal, 4, palette.caution);
      text(ctx, 'Proposal (2, −3)', proposal[0], proposal[1] + 15, palette.ink, { align: 'center', size: 12 });
    }
    if (time >= 5) {
      dot(ctx, ...next, 4.5, time >= 7.5 ? palette.primary : palette.derived);
      text(ctx, 'Next (1, −1)', next[0] - 8, next[1] + 14, palette.ink, { align: 'right', size: 12 });
    }
    const captions = ['Start with a feasible iterate', 'Draw the gradient proposal', 'Apply the projection correction', 'Read the accepted displacement'];
    const active = time >= 5.75 ? 3 : time >= 3.1 ? 2 : time >= 0.65 ? 1 : 0;
    text(ctx, captions[active]!, frame.width / 2, frame.height - 16, palette.ink, { align: 'center', size: 14 });
  },
};

export default scene;
