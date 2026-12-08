import { dot, line, plane, progress, text } from '../drawing';
import type { Scene } from '../types';
import { cubic } from '../../math/calculus/catalog';
import { quotientPolynomial } from '../../math/calculus/difference';
import { evalPolyNumber } from '../../math/calculus/polynomial';
import { ONE } from '../../math/quantity/rational';

const f = (x: number) => evalPolyNumber(cubic.poly!, x);
const secantPolynomial = quotientPolynomial(cubic.poly!, ONE);
const tangentSlope = cubic.slope(ONE).value!;

const scene: Scene = {
  duration: 10,
  checkpoints: [
    { at: 0, label: 'Two secants', note: 'Keep P at x = 1 and place one sample on either side. Each line uses two distinct points.', tex: 'm(h)=\\frac{f(1+h)-f(1)}{h}\\quad(h\\ne0)' },
    { at: 4, label: 'Shrink both steps', note: 'As the samples move inward, the two slope markers approach the dashed tangent slope from opposite directions.', tex: 'm(h)=-\\frac12+\\frac h2+\\frac{h^2}6' },
    { at: 8, label: 'The common limit', note: 'The dashed tangent has slope −1/2. At h = 0 the sample points coincide with P and the secants disappear.', tex: "\\lim_{h\\to0^-}m(h)=\\lim_{h\\to0^+}m(h)=f'(1)=-\\frac12" },
  ],
  draw(frame) {
    const { ctx, width, height, time, palette } = frame;
    const railHeight = 68;
    const { point } = plane({ ...frame, height: height - railHeight }, -0.15, 2.2, -1.53, 0.36);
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

    if (time < 8) {
      const step = 2 ** (-6 * progress(time, 1, 8));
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
