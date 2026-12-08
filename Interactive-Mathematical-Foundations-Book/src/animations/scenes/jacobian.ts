import { dot, line, plane, progress, text } from '../drawing';
import type { Scene } from '../types';
import { eval2Number } from '../../math/calculus/bivariate';
import { jacobian } from '../../math/calculus/jacobian';
import { MAPS } from '../../math/calculus/surfaces';
import { r } from '../../math/calculus/univariate';
import { ONE, toNumber } from '../../math/quantity/rational';

const map = MAPS.square!;
const [a, b, c, d] = jacobian(map, ONE, r(1, 2)).flat().map(toNumber) as [number, number, number, number];
const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const;

const scene: Scene = {
  duration: 9,
  checkpoints: [
    { at: 0, label: 'A curved image', note: 'Center a square at p = (1, 1/2). On the right, measure output displacement from F(p) in units of the input half-width r.', tex: '\\frac{F(p+r\\mathbf v)-F(p)}{r}' },
    { at: 4, label: 'Shrink and magnify', note: 'Shrink the input and increase the output magnification together. The dashed Jacobian image stays the same size, while the solid edges straighten.', tex: '\\frac{F(p+r\\mathbf v)-F(p)}{r}=J\\mathbf v+rF(\\mathbf v)' },
    { at: 7, label: 'Close to linear', note: 'At half-width 1/32, the solid image is close to the dashed parallelogram even at 32× magnification.', tex: '\\lim_{r\\to0^+}\\frac{F(p+r\\mathbf v)-F(p)}{r}=J\\mathbf v' },
  ],
  draw(frame) {
    const { ctx, width, height, time, palette } = frame;
    const split = width * 0.38;
    const plotHeight = height - 64;
    const input = plane({ ...frame, width: split, height: plotHeight }, -0.65, 0.65, -0.65, 0.65);
    const output = plane({ ...frame, width: width - split, height: plotHeight }, -4.5, 4.5, -4.5, 4.5);
    const radius = 2 ** (-1 - 4 * progress(time, 1, 7));
    const inPoint = (x: number, y: number) => {
      const p = input.point(x, y);
      return [p[0], p[1] + 30] as const;
    };
    const outPoint = (x: number, y: number) => {
      const p = output.point(x, y);
      return [p[0] + split, p[1] + 30] as const;
    };

    text(ctx, 'Input square', split / 2, 20, palette.ink, { align: 'center', size: 13 });
    text(ctx, `Magnified output ×${(1 / radius).toFixed(1)}`, (width + split) / 2, 20, palette.ink, { align: 'center', size: 13 });
    line(ctx, split, 37, split, height - 38, palette.grid);
    line(ctx, ...inPoint(-0.65, 0), ...inPoint(0.65, 0), palette.axis);
    line(ctx, ...inPoint(0, -0.65), ...inPoint(0, 0.65), palette.axis);
    line(ctx, ...outPoint(-4.5, 0), ...outPoint(4.5, 0), palette.axis);
    line(ctx, ...outPoint(0, -4.5), ...outPoint(0, 4.5), palette.axis);
    const center = inPoint(0, 0);
    dot(ctx, ...center, 2.5, palette.primary);
    text(ctx, 'p', center[0] + 8, center[1] + 12, palette.primary, { size: 12, math: true });

    ctx.beginPath();
    corners.forEach(([x, y], i) => {
      const p = inPoint(radius * x, radius * y);
      if (i === 0) ctx.moveTo(...p);
      else ctx.lineTo(...p);
    });
    ctx.closePath();
    ctx.strokeStyle = palette.primary;
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.beginPath();
    const samples = 24;
    for (const [edge, [x, y]] of corners.entries()) {
      const [nextX, nextY] = corners[(edge + 1) % corners.length]!;
      for (let i = 0; i < samples; i++) {
        const u = x + (nextX - x) * i / samples;
        const v = y + (nextY - y) * i / samples;
        const p = outPoint(a * u + b * v + radius * eval2Number(map.components[0]!, u, v), c * u + d * v + radius * eval2Number(map.components[1]!, u, v));
        if (edge === 0 && i === 0) ctx.moveTo(...p);
        else ctx.lineTo(...p);
      }
    }
    ctx.closePath();
    ctx.strokeStyle = palette.ink;
    ctx.lineWidth = 2.4;
    ctx.stroke();

    ctx.save();
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    corners.forEach(([u, v], i) => {
      const p = outPoint(a * u + b * v, c * u + d * v);
      if (i === 0) ctx.moveTo(...p);
      else ctx.lineTo(...p);
    });
    ctx.closePath();
    ctx.strokeStyle = palette.derived;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();

    const keyX = width / 2;
    const keyY = height - 18;
    text(ctx, 'Solid true image', keyX - 10, keyY, palette.ink, { align: 'right', size: 12 });
    text(ctx, 'Dashed Jacobian image', keyX + 10, keyY, palette.derived, { size: 12 });
  },
};

export default scene;
