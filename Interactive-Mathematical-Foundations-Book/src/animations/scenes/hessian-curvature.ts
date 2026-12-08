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

const model = { id: 'model', tex: 'Q(t\\mathbf u)', role: 'derived' } as const;
const equals = { id: 'equals', tex: '=' };
const extraEquals = { id: 'value-equals', tex: '=' };
const minus = { id: 'minus', tex: '-' };
const base = { id: 'base', role: 'primary' } as const;
const linear = { id: 'linear', role: 'primary' } as const;
const plus = { id: 'add-linear', tex: '+' };
const addQuadratic = { id: 'add-quadratic', tex: '+' };
const quadratic = { id: 'quadratic', tex: '\\tfrac12t^2\\,\\mathbf u^{\\mathsf T}H\\mathbf u', role: 'derived' } as const;
const xTerm = { id: 'x-term', role: 'x' } as const;
const yTerm = { id: 'y-term', role: 'y' } as const;

const scene: Scene = {
  duration: 14,
  checkpoints: [
    {
      at: 0, label: 'Build the quadratic model',
      note: 'At the origin, the slice model adds the starting height, the linear change, and the Hessian contribution. The violet curve is also the exact slice because this saddle is already quadratic.',
      terms: [
        model, equals, { ...base, tex: 'f(0)' }, plus,
        { ...linear, tex: 't\\,\\nabla f(0)\\cdot\\mathbf u' }, addQuadratic, quadratic,
      ],
    },
    {
      at: 2, label: 'Use the flat tangent',
      note: 'The origin has height zero and zero gradient. The orange tangent is horizontal, so the quadratic term accounts for the whole change in height.',
      terms: [model, equals, { ...base, tex: '0', cancel: true }, plus,
        { ...linear, tex: '0', cancel: true }, addQuadratic, quadratic],
    },
    {
      at: 4, label: 'Bend up along x',
      note: 'The Hessian has diagonal entries 2 and −2 and mixed entry zero. The factor of ½ gives t² times the squared x component minus t² times the squared y component. Along x, only the upward term survives and the slice’s second derivative is 2.',
      terms: [
        model, equals, { ...xTerm, tex: 't^2(1)^2' }, minus, { ...yTerm, tex: 't^2(0)^2' },
        extraEquals, { ...quadratic, tex: 't^2' },
      ],
    },
    {
      at: 7, label: 'Balance on the diagonal',
      note: 'The blue and green components now have equal length. Their squared contributions have opposite signs and cancel for every t.',
      terms: [
        model, equals, { ...xTerm, tex: '(t/\\sqrt2)^2', cancel: true }, minus,
        { ...yTerm, tex: '(t/\\sqrt2)^2', cancel: true },
      ],
    },
    {
      at: 9, label: 'Read the flat slice',
      note: 'The whole diagonal slice has height zero, so its second derivative is zero. The purple profile lies on the horizontal tangent.',
      terms: [model, equals, { ...quadratic, tex: '0' }],
    },
    {
      at: 12, label: 'Bend down along y',
      note: 'Along y, only the downward term survives. The second derivative is −2. The upward and downward slices through the same point reveal the saddle.',
      terms: [
        model, equals, { ...xTerm, tex: 't^2(0)^2' }, minus, { ...yTerm, tex: 't^2(1)^2' },
        extraEquals, { ...quadratic, tex: '-t^2' },
      ],
    },
  ],
  draw(frame) {
    const { ctx, width, height, time, palette } = frame;
    const angle = Math.PI / 4 * (progress(time, 4.6, 7) + progress(time, 9.6, 12));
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
    text(ctx, 'Slice and model', (width + split) / 2, 20, palette.ink, { align: 'center', size: 13 });
    line(ctx, split, 37, split, height - 38, palette.grid);
    line(ctx, ...inPoint(-1.22, 0), ...inPoint(1.22, 0), palette.axis);
    line(ctx, ...inPoint(0, -1.22), ...inPoint(0, 1.22), palette.axis);
    text(ctx, 'x', ...inPoint(1.24, -0.23), palette.x, { size: 12, math: true });
    text(ctx, 'y', ...inPoint(-0.25, 1.24), palette.y, { size: 12, math: true });
    ctx.save();
    ctx.setLineDash([3, 5]);
    line(ctx, ...inPoint(-0.9, -0.9), ...inPoint(0.9, 0.9), palette.muted);
    line(ctx, ...inPoint(-0.9, 0.9), ...inPoint(0.9, -0.9), palette.muted);
    ctx.restore();
    line(ctx, ...inPoint(-ux, -uy), ...inPoint(0, 0), palette.ink, 1.6);
    arrow(ctx, ...inPoint(0, 0), ...inPoint(ux, 0), palette.x, 2.4);
    arrow(ctx, ...inPoint(ux, 0), ...inPoint(ux, uy), palette.y, 2.4);
    if (ux > 0.01 && uy > 0.01) arrow(ctx, ...inPoint(0, 0), ...inPoint(ux, uy), palette.ink, 1.6);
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
    ctx.save();
    ctx.setLineDash([5, 6]);
    line(ctx, ...outPoint(-1.22, 0), ...outPoint(1.22, 0), palette.primary, 1.5);
    ctx.restore();
    dot(ctx, ...outPoint(0, 0), 3.6, palette.primary);

    const value = Number(curvature.toFixed(2));
    const label = Math.abs(curvature) < 1e-12 ? 'Flat slice' : curvature > 0 ? 'Bends up' : 'Bends down';
    text(ctx, label, split / 2, height - 20, palette.ink, { align: 'center', size: 13 });
    text(ctx, `Curvature ${Math.abs(curvature - value) < 1e-12 ? '=' : '≈'} ${String(value).replace('-', '−')}`, (width + split) / 2, height - 20, palette.derived, { align: 'center', size: 13 });
  },
};

export default scene;
