import { scatter } from '../../math/statistics/scatter';
import { SCATTER_CANONICAL } from '../../lessons/statistics/scatter-lesson';
import { toNumber } from '../../math/quantity/rational';
import { arrow, dot, line, progress, text } from '../drawing';
import type { Scene } from '../types';

const model = scatter(SCATTER_CANONICAL);
const { center, ellipse, spectral } = model;
const points = model.x.map((x, i) => [toNumber(x) - center.x, toNumber(model.y[i]!) - center.y] as const);
const major = spectral.pairs[0]!;
const angle = (Math.atan2(major.unit[1], major.unit[0]) + Math.PI) % Math.PI;
const xVariance = toNumber(model.mx.variance);
const yVariance = toNumber(model.my.variance);
const covariance = toNumber(model.covariance);

const scene: Scene = {
  duration: 12,
  checkpoints: [
    { at: 0, label: 'Project onto x', note: 'Center the chapter’s five observations and project them onto the horizontal direction. The projected variance is 4.', tex: '\\operatorname{Var}(u^T X)=u^T\\Sigma u' },
    { at: 4, label: 'Find the widest direction', note: 'In the first principal direction the projection of the ellipse has its largest radius. The squared radius is the larger eigenvalue.', tex: '\\max_{\\lVert u\\rVert=1} u^T\\Sigma u=\\lambda_1' },
    { at: 10, label: 'Find the narrowest direction', note: 'The perpendicular principal direction has the smallest projected variance. The projected dots show how little the cloud spreads in that direction.', tex: '\\min_{\\lVert u\\rVert=1} u^T\\Sigma u=\\lambda_2' },
  ],
  draw({ ctx, width, height, time, palette }) {
    const theta = angle * progress(time, 1, 4) + Math.PI / 2 * progress(time, 5.2, 10);
    const ux = Math.cos(theta);
    const uy = Math.sin(theta);
    const variance = xVariance * ux * ux + 2 * covariance * ux * uy + yVariance * uy * uy;
    const deviation = Math.sqrt(variance);
    const originX = width / 2;
    const originY = (height - 18) / 2;
    const scale = Math.min((width - 30) / 8.5, (height - 82) / 7.7);
    const point = (x: number, y: number) => [originX + scale * x, originY - scale * y] as const;
    const along = (length: number) => point(length * ux, length * uy);

    text(ctx, time <= 1 ? 'Project onto the x direction'
      : time >= 10 ? 'Smallest spread · second principal direction'
      : time >= 4 && time <= 5.2 ? 'Largest spread · first principal direction'
      : 'Rotate the projection direction', 18, 15, palette.ink, { size: 12 });
    line(ctx, ...point(-4.2, 0), ...point(4.2, 0), palette.grid);
    line(ctx, ...point(0, -3.8), ...point(0, 3.8), palette.grid);

    ctx.beginPath();
    for (const [i, p] of ellipse.entries()) {
      const xy = point(p.x - center.x, p.y - center.y);
      if (i === 0) ctx.moveTo(...xy);
      else ctx.lineTo(...xy);
    }
    ctx.strokeStyle = palette.muted;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    arrow(ctx, ...along(-3.9), ...along(3.9), palette.axis);
    ctx.save();
    ctx.setLineDash([3, 4]);
    for (const [x, y] of points) {
      line(ctx, ...point(x, y), ...along(x * ux + y * uy), palette.muted);
    }
    ctx.restore();

    line(ctx, ...along(-deviation), ...along(deviation), palette.derived, 5);
    for (const [x, y] of points) {
      dot(ctx, ...point(x, y), 4, palette.x);
      dot(ctx, ...along(x * ux + y * uy), 3, palette.ink);
    }
    dot(ctx, ...along(-deviation), 4, palette.derived);
    dot(ctx, ...along(deviation), 4, palette.derived);

    text(ctx, 'Variance ≈ ' + variance.toFixed(3), 18, height - 20, palette.ink, { size: 12 });
    text(ctx, 'Projected radius ≈ ' + deviation.toFixed(3), width - 18, height - 20, palette.derived, { size: 12, align: 'right' });
  },
};

export default scene;
