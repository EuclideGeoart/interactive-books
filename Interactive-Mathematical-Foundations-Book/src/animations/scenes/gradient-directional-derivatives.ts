import { arrow, dot, line, plane, progress, text } from '../drawing';
import type { Scene } from '../types';
import { gradient } from '../../math/calculus/bivariate';
import { SURFACES } from '../../math/calculus/surfaces';
import { r } from '../../math/calculus/univariate';
import { ONE, toNumber } from '../../math/quantity/rational';

const [gx, gy] = gradient(SURFACES.elliptic!.f, ONE, r(1, 2)).map(toNumber) as [number, number];
const magnitude = Math.hypot(gx, gy);
const heading = Math.atan2(gy, gx);

const scene: Scene = {
  duration: 10,
  checkpoints: [
    { at: 0, label: 'Along the gradient', note: 'The unit direction points along the gradient. Its signed projection is the full gradient length, the steepest uphill rate.', tex: 'D_{\\mathbf u}f=\\|\\nabla f\\|=\\sqrt5' },
    { at: 4, label: 'Across the gradient', note: 'A perpendicular direction is tangent to the level curve at this point. The projection lands at the origin and the rate is zero.', tex: 'D_{\\mathbf u}f=\\sqrt5\\cos(\\pi/2)=0' },
    { at: 8, label: 'Against the gradient', note: 'The projection points against the walking direction, giving the most negative rate and the steepest downhill direction.', tex: 'D_{\\mathbf u}f=-\\|\\nabla f\\|=-\\sqrt5' },
  ],
  draw(frame) {
    const { ctx, width, height, time, palette } = frame;
    const angle = heading + (Math.PI / 2) * (progress(time, 0.7, 4) + progress(time, 4.7, 8));
    const ux = Math.cos(angle);
    const uy = Math.sin(angle);
    const rate = gx * ux + gy * uy;
    const { point } = plane({ ...frame, height: height - 64 }, -2.72, 2.72, -2.72, 2.72);
    const origin = point(0, 0);
    const foot = point(rate * ux, rate * uy);
    const tip = point(gx, gy);

    line(ctx, ...point(-2.55 * ux, -2.55 * uy), ...point(2.55 * ux, 2.55 * uy), palette.axis, 1.4);
    line(ctx, ...origin, ...foot, palette.derived, 5);
    ctx.save();
    ctx.setLineDash([4, 4]);
    line(ctx, ...tip, ...foot, palette.derived, 1.7);
    ctx.restore();
    arrow(ctx, ...origin, ...tip, palette.primary, 2.4);
    arrow(ctx, ...origin, ...point(ux, uy), palette.x, 2.6);
    dot(ctx, ...foot, 4.4, palette.derived);
    text(ctx, '∇f', tip[0] + 8, tip[1] - 8, palette.primary, { size: 14, math: true });
    const unitTip = point(ux, uy);
    text(ctx, 'u', unitTip[0] - 9 * uy, unitTip[1] - 11 * ux, palette.x, { align: 'center', size: 14, math: true });

    const rail = height - 26;
    const left = 25;
    const right = width - 25;
    const middle = width / 2;
    const marker = middle + (rate / magnitude) * (right - left) / 2;
    text(ctx, 'Signed projection', left, rail - 21, palette.ink, { size: 13 });
    line(ctx, left, rail, right, rail, palette.axis);
    line(ctx, middle, rail, marker, rail, palette.derived, 3);
    for (const [x, label] of [[left, '−√5'], [middle, '0'], [right, '+√5']] as const) {
      line(ctx, x, rail - 4, x, rail + 4, palette.axis);
      text(ctx, label, x, rail + 16, palette.muted, { align: 'center', size: 12 });
    }
    dot(ctx, marker, rail, 4.6, palette.derived);
  },
};

export default scene;
