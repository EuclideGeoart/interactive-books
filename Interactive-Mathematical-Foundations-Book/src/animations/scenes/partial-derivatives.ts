import { dot, line, plane, progress, text } from '../drawing';
import type { Scene } from '../types';
import { contours, eval2Number, slice } from '../../math/calculus/bivariate';
import { derivative, evalPolyNumber } from '../../math/calculus/polynomial';
import { SURFACES } from '../../math/calculus/surfaces';
import { r } from '../../math/calculus/univariate';
import { ONE } from '../../math/quantity/rational';

const saddle = SURFACES.saddle!.f;
const x = 1;
const y = 0.5;
const z = eval2Number(saddle, x, y);
const xSlice = slice(saddle, 'x', r(1, 2));
const ySlice = slice(saddle, 'y', ONE);
const xSlope = evalPolyNumber(derivative(xSlice), x);
const ySlope = evalPolyNumber(derivative(ySlice), y);
const window = { xMin: 0.15, xMax: 1.85, yMin: -0.35, yMax: 1.35 };
const levels = contours((a, b) => eval2Number(saddle, a, b), window, [-0.75, 0, 0.75, 1.5, 2.25], 24);
const equals = { id: 'equals', tex: '=' };
const minus = { id: 'minus', tex: '-' };
const xValue = { id: 'x-value', role: 'x' } as const;
const yValue = { id: 'y-value', role: 'y' } as const;

const scene: Scene = {
  duration: 12,
  checkpoints: [
    {
      at: 0, label: 'Fix y',
      note: 'At p = (1, ½), the solid blue line holds y at ½. The right plot shows the resulting curve as x varies.',
      terms: [
        { id: 'slice', tex: 'f(t,\\tfrac12)', role: 'primary' }, equals,
        { ...xValue, tex: 't^2' }, minus, { ...yValue, tex: '\\tfrac14' },
      ],
    },
    {
      at: 2, label: 'Differentiate in x',
      note: 'The blue term differentiates to 2t. The green term comes from the fixed y coordinate, so its derivative is zero.',
      terms: [
        { id: 'slice', tex: '\\frac{d}{dt}f(t,\\tfrac12)', role: 'primary' }, equals,
        { ...xValue, tex: '\\frac{d}{dt}t^2' }, minus, { ...yValue, tex: '\\frac{d}{dt}\\big(\\tfrac14\\big)', cancel: true },
      ],
    },
    {
      at: 4, label: 'Read the x slope',
      note: 'Evaluate 2t at the marked x coordinate, t = 1. The violet tangent rises twice as far as it runs: the x partial is 2.',
      terms: [
        { id: 'slice', tex: 'f_x(1,\\tfrac12)', role: 'primary' }, equals,
        { ...xValue, tex: '2(1)' }, { id: 'value-equals', tex: '=' }, { id: 'slope', tex: '2', role: 'derived' },
      ],
    },
    {
      at: 6, label: 'Fix x',
      note: 'Follow the dashed green line through the same point. It holds x at 1, so only y varies in the right plot.',
      terms: [
        { id: 'slice', tex: 'f(1,t)', role: 'primary' }, equals,
        { ...xValue, tex: '1' }, minus, { ...yValue, tex: 't^2' },
      ],
    },
    {
      at: 8, label: 'Differentiate in y',
      note: 'The blue constant now has derivative zero. The variable term, with its minus sign, differentiates to −2t.',
      terms: [
        { id: 'slice', tex: '\\frac{d}{dt}f(1,t)', role: 'primary' }, equals,
        { ...xValue, tex: '\\frac{d}{dt}1', cancel: true }, minus, { ...yValue, tex: '\\frac{d}{dt}t^2' },
      ],
    },
    {
      at: 10, label: 'Read the y slope',
      note: 'Evaluate −2t at the marked y coordinate, t = ½. The violet tangent falls by one unit per unit of run: the y partial is −1.',
      terms: [
        { id: 'slice', tex: 'f_y(1,\\tfrac12)', role: 'primary' }, equals,
        minus, { ...yValue, tex: '2(\\tfrac12)' }, { id: 'value-equals', tex: '=' }, { id: 'slope', tex: '-1', role: 'derived' },
      ],
    },
  ],
  draw(frame) {
    const { ctx, width, height, time, palette } = frame;
    const alongX = time < 6;
    const role = alongX ? 'x' : 'y';
    const curve = alongX ? xSlice : ySlice;
    const coordinate = alongX ? x : y;
    const slope = alongX ? xSlope : ySlope;
    const tangent = alongX ? progress(time, 2, 4) : progress(time, 8, 10);
    const split = width * 0.43;
    const plotHeight = height - 64;
    const map = plane({ ...frame, width: split, height: plotHeight }, window.xMin, window.xMax, window.yMin, window.yMax);
    const plot = plane({ ...frame, width: width - split, height: plotHeight }, -0.12, 1.72, -1.65, 2.5);
    const mapPoint = (a: number, b: number) => {
      const p = map.point(a, b);
      return [p[0], p[1] + 30] as const;
    };
    const plotPoint = (t: number, h: number) => {
      const p = plot.point(t, h);
      return [p[0] + split, p[1] + 30] as const;
    };

    text(ctx, 'Contour map', split / 2, 20, palette.ink, { align: 'center', size: 13 });
    text(ctx, alongX ? 'Slice with y = ½' : 'Slice with x = 1', (width + split) / 2, 20, palette[role], { align: 'center', size: 13 });
    line(ctx, split, 37, split, height - 38, palette.grid);
    ctx.save();
    ctx.globalAlpha = 0.4;
    ctx.beginPath();
    for (const [a, b] of levels) {
      ctx.moveTo(...mapPoint(a!.x, a!.y));
      ctx.lineTo(...mapPoint(b!.x, b!.y));
    }
    ctx.strokeStyle = palette.axis;
    ctx.stroke();
    ctx.restore();

    line(ctx, ...mapPoint(window.xMin, y), ...mapPoint(window.xMax, y), alongX ? palette.x : palette.axis, alongX ? 2.5 : 1);
    ctx.save();
    ctx.setLineDash([6, 4]);
    line(ctx, ...mapPoint(x, window.yMin), ...mapPoint(x, window.yMax), alongX ? palette.axis : palette.y, alongX ? 1 : 2.5);
    ctx.restore();
    const p = mapPoint(x, y);
    dot(ctx, ...p, 4.5, palette.primary);
    text(ctx, 'p', p[0] + 10, p[1] - 11, palette.primary, { size: 13, math: true });
    text(ctx, 'x', ...mapPoint(window.xMax, y - 0.17), palette.x, { align: 'right', size: 12, math: true });
    text(ctx, 'y', ...mapPoint(x + 0.14, window.yMax), palette.y, { size: 12, math: true });

    line(ctx, ...plotPoint(-0.09, 0), ...plotPoint(1.70, 0), palette.axis);
    line(ctx, ...plotPoint(0, -1.60), ...plotPoint(0, 2.45), palette.axis);
    text(ctx, 't', ...plotPoint(1.70, -0.22), palette[role], { align: 'right', size: 12, math: true });
    text(ctx, 'height', ...plotPoint(0.10, 2.45), palette.muted, { size: 12 });
    ctx.beginPath();
    for (let i = 0; i <= 48; i++) {
      const t = i / 30;
      const sample = plotPoint(t, evalPolyNumber(curve, t));
      if (i === 0) ctx.moveTo(...sample);
      else ctx.lineTo(...sample);
    }
    ctx.strokeStyle = palette[role];
    ctx.lineWidth = 2.5;
    ctx.stroke();

    if (tangent > 0) {
      ctx.save();
      ctx.globalAlpha = tangent;
      ctx.setLineDash([5, 4]);
      line(ctx, ...plotPoint(coordinate - 0.46, z - slope * 0.46), ...plotPoint(coordinate + 0.56, z + slope * 0.56), palette.derived, 2.3);
      ctx.setLineDash([]);
      line(ctx, ...plotPoint(coordinate, z), ...plotPoint(coordinate + 0.36, z), palette.derived, 1.5);
      line(ctx, ...plotPoint(coordinate + 0.36, z), ...plotPoint(coordinate + 0.36, z + slope * 0.36), palette.derived, 1.5);
      ctx.restore();
    }
    dot(ctx, ...plotPoint(coordinate, z), 4.5, palette.primary);
    text(ctx, alongX ? 'Only x varies' : 'Only y varies', split / 2, height - 19, palette[role], { align: 'center', size: 13 });
    text(ctx, tangent === 1 ? `Tangent slope = ${String(slope).replace('-', '−')}` : alongX ? 'At t = 1' : 'At t = ½',
      (width + split) / 2, height - 19, tangent === 1 ? palette.derived : palette.primary, { align: 'center', size: 13 });
  },
};

export default scene;
