import { arrow, dot, line, plane, progress, text } from '../drawing';
import type { Scene } from '../types';
import { eval2Number, hessian } from '../../math/calculus/bivariate';
import { SURFACES } from '../../math/calculus/surfaces';
import { toNumber, ZERO } from '../../math/quantity/rational';

const saddle = SURFACES.saddle!.f;
const H = hessian(saddle, ZERO, ZERO);
const hxx = toNumber(H.fxx);
const hxy = toNumber(H.fxy);
const hyy = toNumber(H.fyy);

const scene: Scene = {
  duration: 10,
  checkpoints: [
    { at: 0, label: 'Bends up', note: 'Through the origin in the x direction, the slice of the saddle is t². Its second derivative is positive.', tex: 'f(t,0)=t^2,\\quad \\mathbf u^{\\mathsf T}H\\mathbf u=2' },
    { at: 4, label: 'Flat diagonal', note: 'Along the diagonal, the x² and y² terms cancel for every point of the slice.', tex: 'f(t/\\sqrt2,t/\\sqrt2)=0,\\quad \\mathbf u^{\\mathsf T}H\\mathbf u=0' },
    { at: 8, label: 'Bends down', note: 'The y direction gives the slice −t² and a negative second derivative. Opposite signs in different directions make the origin a saddle.', tex: 'f(0,t)=-t^2,\\quad \\mathbf u^{\\mathsf T}H\\mathbf u=-2' },
  ],
  draw(frame) {
    const { ctx, width, height, time, palette } = frame;
    const angle = Math.PI / 4 * (progress(time, 0.7, 4) + progress(time, 4.7, 8));
    const ux = Math.cos(angle);
    const uy = Math.sin(angle);
    const curvature = hxx * ux * ux + 2 * hxy * ux * uy + hyy * uy * uy;
    const split = width * 0.43;
    const plotHeight = height - 64;
    const plan = plane({ ...frame, width: split, height: plotHeight }, -1.32, 1.32, -1.32, 1.32);
    const slice = plane({ ...frame, width: width - split, height: plotHeight }, -1.32, 1.32, -1.57, 1.57);
    const inPoint = (x: number, y: number) => {
      const p = plan.point(x, y);
      return [p[0], p[1] + 30] as const;
    };
    const outPoint = (x: number, y: number) => {
      const p = slice.point(x, y);
      return [p[0] + split, p[1] + 30] as const;
    };

    text(ctx, 'Direction in xy', split / 2, 20, palette.ink, { align: 'center', size: 13 });
    text(ctx, 'Slice height', (width + split) / 2, 20, palette.ink, { align: 'center', size: 13 });
    line(ctx, split, 37, split, height - 38, palette.grid);
    line(ctx, ...inPoint(-1.22, 0), ...inPoint(1.22, 0), palette.axis);
    line(ctx, ...inPoint(0, -1.22), ...inPoint(0, 1.22), palette.axis);
    text(ctx, 'x', ...inPoint(1.24, -0.23), palette.muted, { size: 12, math: true });
    text(ctx, 'y', ...inPoint(-0.25, 1.24), palette.muted, { size: 12, math: true });
    ctx.save();
    ctx.setLineDash([3, 5]);
    line(ctx, ...inPoint(-0.9, -0.9), ...inPoint(0.9, 0.9), palette.muted);
    line(ctx, ...inPoint(-0.9, 0.9), ...inPoint(0.9, -0.9), palette.muted);
    ctx.restore();
    line(ctx, ...inPoint(-ux, -uy), ...inPoint(0, 0), palette.x, 2.4);
    arrow(ctx, ...inPoint(0, 0), ...inPoint(ux, uy), palette.x, 2.4);
    dot(ctx, ...inPoint(0, 0), 3.6, palette.primary);

    line(ctx, ...outPoint(-1.22, 0), ...outPoint(1.22, 0), palette.axis);
    line(ctx, ...outPoint(0, -1.45), ...outPoint(0, 1.45), palette.axis);
    text(ctx, 't', ...outPoint(1.26, -0.23), palette.muted, { size: 12, math: true });
    ctx.beginPath();
    for (let i = 0; i <= 64; i++) {
      const t = (i / 32 - 1) * 1.12;
      const p = outPoint(t, eval2Number(saddle, t * ux, t * uy));
      if (i === 0) ctx.moveTo(...p);
      else ctx.lineTo(...p);
    }
    ctx.strokeStyle = palette.derived;
    ctx.lineWidth = 2.6;
    ctx.stroke();
    dot(ctx, ...outPoint(0, 0), 3.6, palette.primary);

    const value = Number(curvature.toFixed(2));
    const label = Math.abs(curvature) < 1e-12 ? 'Flat slice' : curvature > 0 ? 'Bends up' : 'Bends down';
    text(ctx, label, split / 2, height - 20, palette.x, { align: 'center', size: 13 });
    text(ctx, `Curvature ${Math.abs(curvature - value) < 1e-12 ? '=' : '≈'} ${String(value).replace('-', '−')}`, (width + split) / 2, height - 20, palette.derived, { align: 'center', size: 13 });
  },
};

export default scene;
