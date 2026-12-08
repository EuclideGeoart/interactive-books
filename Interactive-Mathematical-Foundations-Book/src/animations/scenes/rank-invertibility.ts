import { dot, line, plane, progress, text } from '../drawing';
import type { Scene } from '../types';

const scene: Scene = {
  duration: 9,
  checkpoints: [
    { at: 0, label: 'Start on the input line', note: 'The input (3, −1) maps to (1, 2) under the rank-one matrix.', tex: 'A(3,-1)=(1,2)' },
    { at: 4, label: 'Move along the null direction', note: 'Adding (−2, 1) changes the input to (1, 0). That change has zero image, so the output stays fixed.', tex: 'A(-2,1)=(0,0),\\qquad A(1,0)=(1,2)' },
    { at: 8, label: 'Many inputs share one output', note: 'Another step gives (−1, 1) and the same output. Every point on the dashed input line maps to (1, 2).', tex: 'A((1,0)+t(-2,1))=(1,2)' },
  ],
  draw(frame) {
    const { ctx, palette, time, width, height } = frame;
    const half = width / 2;
    const inputPlane = plane({ ...frame, width: half }, -3.55, 3.55, -3.55, 3.55);
    const inputPoint = inputPlane.point;
    const outputPoint = (x: number, y: number) => {
      const [px, py] = inputPoint(x, y);
      return [half + px, py] as const;
    };
    const t = 2 * progress(time, 1, 7) - 1;
    // The worked example has A = [[1,2],[2,4]] and z = (−2,1).
    const x = 1 - 2 * t;
    const y = t;
    const fixedImage = outputPoint(1, 2);

    for (const point of [inputPoint, outputPoint]) {
      line(ctx, ...point(-3.3, 0), ...point(3.3, 0), palette.grid);
      line(ctx, ...point(0, -3.3), ...point(0, 3.3), palette.grid);
    }
    line(ctx, half, 44, half, height - 46, palette.grid);
    text(ctx, 'Input space', half / 2, 27, palette.muted, { align: 'center', size: 13 });
    text(ctx, 'Output space', half * 1.5, 27, palette.muted, { align: 'center', size: 13 });

    ctx.save();
    ctx.setLineDash([4, 4]);
    line(ctx, ...inputPoint(3.25, -1.125), ...inputPoint(-3.15, 2.075), palette.x, 1.5);
    ctx.restore();
    dot(ctx, ...inputPoint(1, 0), 3, palette.muted);
    dot(ctx, ...inputPoint(x, y), 5, palette.x);
    line(ctx, ...outputPoint(-1.6, -3.2), ...outputPoint(1.6, 3.2), palette.derived, 1.75);
    dot(ctx, ...fixedImage, 5, palette.primary);
    text(ctx, '(1, 2)', fixedImage[0] - 8, fixedImage[1] - 12, palette.primary, { align: 'right', math: true });
    text(ctx, 'One input line maps to one point', half, height - 25, palette.ink, { align: 'center' });
  },
};

export default scene;
