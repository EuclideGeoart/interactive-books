import { arrow, dot, line, plane, progress, text } from '../drawing';
import type { Scene } from '../types';
import { eval2Number } from '../../math/calculus/bivariate';
import { jacobian } from '../../math/calculus/jacobian';
import { MAPS } from '../../math/calculus/surfaces';
import { r } from '../../math/calculus/univariate';
import { ONE, toNumber } from '../../math/quantity/rational';

const map = MAPS.square!;
const [a, b, c, d] = jacobian(map, ONE, r(1, 2)).flat().map(toNumber) as [number, number, number, number];
const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const;

const det = a * d - b * c;
const equals = { id: 'equals', tex: '=' };
const resultEquals = { id: 'result-equals', tex: '=' };
const minus = { id: 'minus', tex: '-' };
const magnified = { id: 'magnified', role: 'primary' } as const;
const linear = { id: 'linear', tex: 'J\\mathbf v', role: 'derived' } as const;
const determinant = { id: 'determinant', tex: '\\det J', role: 'derived' } as const;
const scale = { id: 'scale', tex: String(det), role: 'derived' } as const;

const scene: Scene = {
  duration: 17,
  checkpoints: [
    {
      at: 0, label: 'Measure the curved image',
      note: 'Center a square at p = (1, ½). The solid curve shows the output displacement from F(p), magnified by the reciprocal of the input half-width r.',
      terms: [
        { ...magnified, tex: '\\Delta_r F(\\mathbf v)' }, equals,
        { id: 'quotient', tex: '\\frac{F(p+r\\mathbf v)-F(p)}{r}' },
      ],
    },
    {
      at: 4, label: 'Shrink and magnify',
      note: 'For the complex-square map, the magnified displacement splits exactly into a linear term and a correction proportional to r. That correction bends the solid edges away from the dashed ones.',
      terms: [
        { ...magnified, tex: '\\Delta_r F(\\mathbf v)' }, equals, linear,
        { id: 'add-correction', tex: '+' }, { id: 'correction', tex: 'rF(\\mathbf v)', role: 'caution' },
      ],
    },
    {
      at: 7, label: 'Keep the linear image',
      note: 'At r = 1/32 the solid outline nearly matches the dashed parallelogram. As r tends to zero, the correction vanishes and the magnified outline tends to the Jacobian image.',
      terms: [{ ...magnified, tex: '\\lim_{r\\to0^+}\\Delta_r F(\\mathbf v)' }, equals, linear],
    },
    {
      at: 9, label: 'Trace the two edges',
      note: 'Both panes now share a drawing scale in units of r. A unit x step maps to the blue column a = (2, 1), and a unit y step maps to the green column b = (−1, 2). The full arrows span two units of their input directions, the side length of the rescaled square.',
      terms: [
        { id: 'column-x', tex: '\\mathbf a=(2,1)', role: 'x' },
        { id: 'column-separator', tex: ',\\quad' },
        { id: 'column-y', tex: '\\mathbf b=(-1,2)', role: 'y' },
      ],
    },
    {
      at: 11, label: 'Form the determinant',
      note: 'The signed area for one unit step along each edge is the determinant. Multiply the x component of the blue column by the y component of the green column, then subtract the other cross-product.',
      terms: [
        determinant, equals, { id: 'forward-product', tex: 'a_xb_y' }, minus, { id: 'backward-product', tex: 'a_yb_x' },
      ],
    },
    {
      at: 13, label: 'Evaluate the area factor',
      note: 'The first product is 4 and the second is −1. Their difference is 5, so the Jacobian preserves orientation and gives the shaded parallelogram five times the input area.',
      terms: [
        determinant, equals, { id: 'forward-product', tex: '2\\cdot2' }, minus, { id: 'backward-product', tex: '1\\cdot(-1)' },
        resultEquals, scale,
      ],
    },
    {
      at: 15, label: 'Read the local area scale',
      note: 'In rescaled coordinates, the square Sᵣ occupies area 4 and the shaded parallelogram occupies area 20. Both scale by the same r² when returned to the original units. The true curved image approaches the same area ratio as the input shrinks.',
      terms: [
        { id: 'area-ratio', tex: '\\lim_{r\\to0^+}\\frac{A(F(S_r))}{A(S_r)}', role: 'primary' },
        equals, { ...determinant, tex: '|\\det J|' }, resultEquals, scale,
      ],
    },
  ],
  draw(frame) {
    const { ctx, width, height, time, palette } = frame;
    const split = width * 0.38;
    const plotHeight = height - 64;
    const radius = 2 ** (-1 - 4 * progress(time, 1, 7));
    const input = plane({ ...frame, width: split, height: plotHeight }, -0.65, 0.65, -0.65, 0.65);
    const output = plane({ ...frame, width: width - split, height: plotHeight }, -4.5, 4.5, -4.5, 4.5);
    const inputScale = input.point(1, 0)[0] - input.point(0, 0)[0];
    const outputScale = output.point(1, 0)[0] - output.point(0, 0)[0];
    // At the area comparison, an input step of r spans one rescaled output unit on screen.
    const inputZoom = (outputScale / (radius * inputScale)) ** progress(time, 7.6, 9);
    const inputExtent = 0.65 / inputZoom;
    const inPoint = (x: number, y: number) => {
      const p = input.point(x * inputZoom, y * inputZoom);
      return [p[0], p[1] + 30] as const;
    };
    const outPoint = (x: number, y: number) => {
      const p = output.point(x, y);
      return [p[0] + split, p[1] + 30] as const;
    };

    text(ctx, time >= 9 ? 'Input ×32' : 'Input square', split / 2, 20, palette.ink, { align: 'center', size: 13 });
    text(ctx, `Magnified output ×${(1 / radius).toFixed(1)}`, (width + split) / 2, 20, palette.ink, { align: 'center', size: 13 });
    line(ctx, split, 37, split, height - 38, palette.grid);
    line(ctx, ...inPoint(-inputExtent, 0), ...inPoint(inputExtent, 0), palette.axis);
    line(ctx, ...inPoint(0, -inputExtent), ...inPoint(0, inputExtent), palette.axis);
    line(ctx, ...outPoint(-4.5, 0), ...outPoint(4.5, 0), palette.axis);
    line(ctx, ...outPoint(0, -4.5), ...outPoint(0, 4.5), palette.axis);
    const center = inPoint(0, 0);
    dot(ctx, ...center, 2.5, palette.primary);
    text(ctx, 'p', center[0] + 6, center[1] - 8, palette.primary, { size: 12, math: true });
    const linearPoint = (u: number, v: number) => outPoint(a * u + b * v, c * u + d * v);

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
      const p = linearPoint(u, v);
      if (i === 0) ctx.moveTo(...p);
      else ctx.lineTo(...p);
    });
    ctx.closePath();
    if (time >= 11) {
      ctx.globalAlpha = 0.13;
      ctx.fillStyle = palette.derived;
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    ctx.strokeStyle = palette.derived;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();

    if (time >= 9) {
      arrow(ctx, ...inPoint(-radius, -radius), ...inPoint(radius, -radius), palette.x, 2.4);
      arrow(ctx, ...inPoint(-radius, -radius), ...inPoint(-radius, radius), palette.y, 2.4);
      arrow(ctx, ...linearPoint(-1, -1), ...linearPoint(1, -1), palette.x, 2.4);
      arrow(ctx, ...linearPoint(-1, -1), ...linearPoint(-1, 1), palette.y, 2.4);
      const blue = linearPoint(0, -1);
      const green = linearPoint(-1, 0);
      text(ctx, '2a', blue[0] + 4, blue[1] + 14, palette.x, { align: 'center', size: 13, math: true });
      text(ctx, '2b', green[0] - 6, green[1] - 2, palette.y, { align: 'right', size: 13, math: true });
    }

    const keyY = height - 18;
    if (time >= 15) {
      text(ctx, 'Input area = 4', split / 2, keyY, palette.ink, { align: 'center', size: 12 });
      text(ctx, 'Linear image area = ' + 4 * Math.abs(det), (width + split) / 2, keyY, palette.derived, { align: 'center', size: 12 });
    } else {
      text(ctx, 'Solid true image', width / 2 - 10, keyY, palette.ink, { align: 'right', size: 12 });
      text(ctx, 'Dashed Jacobian image', width / 2 + 10, keyY, palette.derived, { size: 12 });
    }
  },
};

export default scene;
