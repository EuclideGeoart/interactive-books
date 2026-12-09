import { arrow, dot, line, plane, progress, text } from '../drawing';
import type { Checkpoint, Scene } from '../types';
import { cubic } from '../../math/calculus/catalog';
import { quotientPolynomial } from '../../math/calculus/difference';
import { evalPolyNumber } from '../../math/calculus/polynomial';
import { ONE } from '../../math/quantity/rational';

const f = (x: number) => evalPolyNumber(cubic.poly!, x);
const secantPolynomial = quotientPolynomial(cubic.poly!, ONE);
const tangentSlope = cubic.slope(ONE).value!;

const quotient: NonNullable<Checkpoint['terms']> = [
  { id: 'slope', tex: 'm(h)' },
  { id: 'equals', tex: '=' },
];
const reciprocal = { id: 'reciprocal', tex: '\\frac{1}{h}', role: 'x' } as const;
const factor = { id: 'factor', tex: 'h', role: 'x' } as const;
const open = { id: 'open', tex: '\\bigl(' };
const close = { id: 'close', tex: '\\bigr)' };
const simplified: NonNullable<Checkpoint['terms']> = [
  { id: 'minus', tex: '-' },
  { id: 'linear', tex: '\\frac12', role: 'derived' },
  { id: 'add-quadratic', tex: '+' },
  { id: 'quadratic', tex: '\\frac h2', role: 'y' },
  { id: 'add-cubic', tex: '+' },
  { id: 'cubic', tex: '\\frac{h^2}6', role: 'y' },
];

const scene: Scene = {
  duration: 16,
  checkpoints: [
    {
      at: 0,
      label: 'Run and rise',
      note: 'The blue horizontal arrow on the right is the run h. The green vertical arrow is the signed rise f(1+h) − f(1). Multiply the rise by 1/h to get the secant slope. The left sample uses a negative h.',
      terms: [...quotient, reciprocal, open,
        { id: 'sample', tex: 'f(1+h)', role: 'y' },
        { id: 'subtract-base', tex: '-' },
        { id: 'base', tex: 'f(1)', role: 'primary' }, close],
    },
    {
      at: 3,
      label: 'Expand rise',
      note: 'Expanding the cubic gives a constant term of −5/6. Subtracting f(1) adds 5/6, so those two constants cancel. The signed steps are ±1/2.',
      terms: [...quotient, reciprocal, open,
        { id: 'constant-sign', tex: '-' },
        { id: 'sample', tex: '\\frac56', role: 'y', cancel: true },
        { id: 'minus', tex: '-' },
        { id: 'linear', tex: '\\frac h2', role: 'derived' },
        { id: 'add-quadratic', tex: '+' },
        { id: 'quadratic', tex: '\\frac{h^2}2', role: 'y' },
        { id: 'add-cubic', tex: '+' },
        { id: 'cubic', tex: '\\frac{h^3}6', role: 'y' },
        { id: 'subtract-base', tex: '+' },
        { id: 'base', tex: '\\frac56', role: 'primary', cancel: true }, close],
    },
    {
      at: 6,
      label: 'Factor out h',
      note: 'Every term of the rise has a factor of h. The samples are still distinct at steps ±1/4, and each secant still has its own slope.',
      terms: [...quotient, reciprocal, { id: 'multiply', tex: '\\cdot' }, factor, open, ...simplified, close],
    },
    {
      at: 8,
      label: 'Cancel h',
      note: 'The samples hold at steps ±1/4. Because h is nonzero on each side, h times 1/h is one. The cancellation applies to the whole rise.',
      terms: [...quotient, { ...reciprocal, cancel: true }, { id: 'multiply', tex: '\\cdot' },
        { ...factor, cancel: true }, open, ...simplified, close],
    },
    {
      at: 11,
      label: 'Secant slope',
      note: 'At steps ±1/8, the blue and green slope markers are nearer the violet marker. As both steps shrink further, the corrections h/2 and h²/6 tend to zero.',
      terms: [...quotient, ...simplified],
    },
    {
      at: 14,
      label: 'Tangent limit',
      note: 'Both sides approach the violet marker at −1/2. When the sample points coincide with P, the secants disappear and the dashed tangent keeps the limiting slope.',
      terms: [
        { id: 'derivative', tex: "f'(1)", role: 'derived' },
        { id: 'equals-limit', tex: '=' },
        { id: 'slope', tex: '\\lim_{h\\to0} m(h)' },
        { id: 'equals', tex: '=' },
        ...simplified.slice(0, 2),
      ],
    },
  ],
  draw(frame) {
    const { ctx, width, height, time, palette } = frame;
    const railHeight = 68;
    const { point } = plane({ ...frame, height: height - railHeight }, -0.15, 2.2, -1.53, 0.69);
    const p = point(1, f(1));
    const y = height - 33;
    const slopeX = (slope: number) => 25 + (slope + 1) / 1.25 * (width - 50);
    const tangentX = slopeX(tangentSlope);

    line(ctx, ...point(0, -1.53), ...point(0, 0.36), palette.axis);
    line(ctx, ...point(-0.15, 0), ...point(2.2, 0), palette.axis);
    text(ctx, 'x', ...point(2.2, -0.10), palette.muted, { align: 'right', size: 12 });

    ctx.beginPath();
    for (let i = 0; i <= 88; i++) {
      const x = i / 40;
      const sample = point(x, f(x));
      if (i === 0) ctx.moveTo(...sample);
      else ctx.lineTo(...sample);
    }
    ctx.strokeStyle = palette.ink;
    ctx.lineWidth = 2;
    ctx.stroke();
    text(ctx, 'f(x) = x³/6 − x', ...point(0.10, 0.21), palette.ink, { size: 13 });

    const onLine = (slope: number, x: number) => point(x, f(1) + slope * (x - 1));
    text(ctx, 'Slope', 25, y - 21, palette.ink, { size: 13 });
    line(ctx, slopeX(-1), y, slopeX(0.25), y, palette.axis);
    for (const [value, label] of [[-1, '−1'], [0, '0']] as const) {
      const x = slopeX(value);
      line(ctx, x, y - 4, x, y + 4, palette.axis);
      text(ctx, label, x, y + 21, palette.muted, { align: 'center', size: 12 });
    }
    line(ctx, tangentX, y - 10, tangentX, y + 10, palette.derived, 2);
    text(ctx, '−½ tangent', tangentX, y + 21, palette.derived, { align: 'center', size: 12 });

    if (time < 14) {
      const halvings = progress(time, 0.7, 3) + progress(time, 3.7, 6)
        + progress(time, 8.7, 11) + 3 * progress(time, 11.7, 14);
      const step = 2 ** -halvings;
      for (const [side, color, label] of [[-1, palette.x, 'Left'], [1, palette.y, 'Right']] as const) {
        const h = side * step;
        const slope = evalPolyNumber(secantPolynomial, h);
        const q = point(1 + h, f(1 + h));
        const farX = side < 0 ? Math.min(1.95, 1 - 0.68 / slope) : 2.02;
        line(ctx, ...onLine(slope, 0), ...onLine(slope, farX), color, 1.8);
        dot(ctx, ...q, 4, color);
        dot(ctx, slopeX(slope), y, 4.5, color);
        text(ctx, label, side < 0 ? width - 95 : width - 25, y - 21, color, { align: 'right', size: 12 });
      }
      const corner = point(1 + step, f(1));
      const q = point(1 + step, f(1 + step));
      const rise = f(1 + step) - f(1);
      arrow(ctx, ...p, ...corner, palette.x);
      arrow(ctx, ...corner, ...q, palette.y);
      text(ctx, 'Run h ≈ +' + step.toFixed(3), width * 0.25, 22, palette.x, { align: 'center', size: 12 });
      text(ctx, 'Rise Δf ≈ ' + (rise < 0 ? '−' : '+') + Math.abs(rise).toFixed(3), width * 0.75, 22, palette.y, { align: 'center', size: 12 });
    } else {
      text(ctx, 'Common limit', width - 25, y - 21, palette.derived, { align: 'right', size: 12 });
    }

    ctx.save();
    ctx.setLineDash([6, 5]);
    line(ctx, ...onLine(tangentSlope, 0.1), ...onLine(tangentSlope, 2.02), palette.derived, 2.5);
    ctx.restore();
    dot(ctx, ...p, 4.5, palette.primary);
    text(ctx, 'P', p[0], p[1] - 14, palette.primary, { align: 'center', size: 13 });
  },
};

export default scene;
