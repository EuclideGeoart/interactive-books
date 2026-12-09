import { dot, line, plane, progress, text } from '../drawing';
import type { Scene } from '../types';

const observations = [[-1, 0], [0, 2], [1, 2]] as const;
const intercept = 4 / 3;

const scene: Scene = {
  duration: 10,
  checkpoints: [
    { at: 0, label: 'Try a horizontal fit', note: 'A horizontal line at the mean height leaves a squared error of eight thirds.', tex: 'E(0)=8/3' },
    { at: 4.5, label: 'Reach the best fit', note: 'Slope 1 minimizes the sum of the three squared vertical residuals. The middle point still has a nonzero residual.', tex: 'E(1)=2/3' },
    { at: 9, label: 'Go beyond the best slope', note: 'A slope of 2 raises the error back to eight thirds. The extra error is twice the square of the change in slope.', tex: 'E(m)=2/3+2(m-1)^2' },
  ],
  draw(frame) {
    const { ctx, palette, time, width } = frame;
    const { point } = plane(frame, -1.8, 1.8, -1.9, 4.25);
    const slope = 2 * progress(time, 1, 8);
    const fitted = (t: number) => intercept + slope * t;
    let score = 0;

    line(ctx, ...point(-1.55, 0), ...point(1.55, 0), palette.grid);
    line(ctx, ...point(0, -1.15), ...point(0, 3.95), palette.grid);
    ctx.save();
    ctx.setLineDash([5, 4]);
    line(ctx, ...point(-1.25, intercept - 1.25), ...point(1.25, intercept + 1.25), palette.derived, 2);
    ctx.restore();
    line(ctx, ...point(-1.25, fitted(-1.25)), ...point(1.25, fitted(1.25)), palette.primary, 2.5);

    for (const [t, y] of observations) {
      const predicted = fitted(t);
      score += (y - predicted) ** 2;
      line(ctx, ...point(t, predicted), ...point(t, y), palette.caution, 2.5);
      dot(ctx, ...point(t, y), 4.5, palette.ink);
    }

    text(ctx, `Squared error ≈ ${score.toFixed(2)}`, width / 2, point(0, -1.48)[1], palette.primary, { align: 'center' });
    text(ctx, 'Best squared error = 2/3', width / 2, point(0, -1.48)[1] + 19, palette.ink, { align: 'center', size: 13 });
  },
};

export default scene;
