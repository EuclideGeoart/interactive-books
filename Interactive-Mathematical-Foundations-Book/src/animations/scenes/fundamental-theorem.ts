import { dot, line, progress, text } from '../drawing';
import type { Scene } from '../types';
import { accumulation, INTEGRANDS, type ExactIntegrand } from '../../math/calculus/integration';
import { int } from '../../math/quantity/rational';

const integrand = INTEGRANDS.cubic as ExactIntegrand;
const total = accumulation(integrand, int(-2));
const f = (x: number) => integrand.f.number(x)!;
const F = (x: number) => total.number(x)!;
const anchor = 2.25;
const end = 3;
const sharedInterval = '\\int_{-2}^{x} f(t)\\,dt';
const strip = { id: 'strip', tex: '\\int_{x}^{x+h} f(t)\\,dt', role: 'primary' } as const;
const delta = { id: 'change', tex: '\\Delta F', role: 'primary' } as const;
const quotient = { id: 'change', tex: '\\frac{\\Delta F}{h}', role: 'primary' } as const;

const scene: Scene = {
  duration: 23,
  checkpoints: [
    { at: 0, label: 'Start accumulating', note: 'At x = −2 the interval has zero width and F = 0. Over the first stretch, f is positive, so adding its area makes F rise.', terms: [
      { id: 'total', tex: 'F(x)', role: 'derived' }, { id: 'equals', tex: '=' }, { id: 'larger', tex: '\\int_{-2}^{x} f(t)\\,dt', role: 'derived' },
    ] },
    { at: 4, label: 'The total turns down', note: 'At x = 0 the rate crosses from positive to negative. The total reaches a local maximum of 1, then starts falling.', terms: [
      { id: 'height', tex: 'f(0)', role: 'primary' }, { id: 'equals', tex: '=' }, { id: 'zero', tex: '0' },
      { id: 'next', tex: '\\quad' }, { id: 'total', tex: 'F(0)', role: 'derived' }, { id: 'total-equals', tex: '=' }, { id: 'value', tex: '1', role: 'derived' },
    ] },
    { at: 8, label: 'The total turns up', note: 'At x = 2 the signed areas cancel. The rate changes from negative to positive, making F turn upward from a local minimum of 0.', terms: [
      { id: 'height', tex: 'f(2)', role: 'primary' }, { id: 'equals', tex: '=' }, { id: 'zero', tex: '0' },
      { id: 'next', tex: '\\quad' }, { id: 'total', tex: 'F(2)', role: 'derived' }, { id: 'total-equals', tex: '=' }, { id: 'value', tex: '0', role: 'derived' },
    ] },
    { at: 11, label: 'Add a strip', note: 'Hold x fixed just beyond 2 and advance to x + h. The extra strip under f accounts for the change in F between the two points below.', terms: [
      delta, { id: 'equals', tex: '=' }, { id: 'larger', tex: 'F(x+h)', role: 'derived' },
      { id: 'subtract', tex: '-' }, { id: 'total', tex: 'F(x)', role: 'derived' },
    ] },
    { at: 13, label: 'Cancel the shared area', note: 'Split the longer integral at x. Both totals contain the signed area from −2 to x. Those copies cancel, leaving only the orange strip.', terms: [
      delta, { id: 'equals', tex: '=' },
      { id: 'larger', tex: sharedInterval, role: 'derived', cancel: true },
      { id: 'add', tex: '+' }, strip, { id: 'subtract', tex: '-' },
      { id: 'total', tex: sharedInterval, role: 'derived', cancel: true },
    ] },
    { at: 15, label: 'Divide by the width', note: 'Divide the strip area by its width h. This is both the average height of f over the strip and the slope of the secant between the two points on F.', terms: [
      quotient, { id: 'equals', tex: '=' }, { id: 'inverse-width', tex: '\\frac{1}{h}', role: 'x' }, strip,
    ] },
    { at: 18, label: 'Narrow the strip', note: 'As h shrinks, the strip’s heights cluster near f(x) and the secant turns toward the tangent. The quotient stays finite even as the area and width shrink.', terms: [
      { id: 'limit', tex: '\\lim_{h\\to 0}' }, quotient, { id: 'equals', tex: '=' },
      { id: 'limit-average', tex: '\\lim_{h\\to 0}' }, { id: 'inverse-width', tex: '\\frac{1}{h}', role: 'x' }, strip,
    ] },
    { at: 21, label: 'Read the tangent', note: 'Continuity at x makes the strip average approach f(x), from either side. The limiting slope on the lower graph is F′(x), equal to the marked height on the upper graph.', terms: [
      { id: 'total', tex: "F'(x)", role: 'derived' }, { id: 'slope-equals', tex: '=' },
      { id: 'limit', tex: '\\lim_{h\\to 0}' }, quotient, { id: 'equals', tex: '=' },
      { id: 'height', tex: 'f(x)', role: 'primary' },
    ] },
  ],
  draw({ ctx, width, height, time, palette }) {
    const upper = -2 + 2 * progress(time, 0.7, 4) + 2 * progress(time, 4.7, 8) + (anchor - 2) * progress(time, 8.5, 9.5);
    const h = progress(time, 9.5, 11) * (0.43 * (1 - progress(time, 15.6, 18)) + 0.22 * (1 - progress(time, 18.5, 21)));
    const left = 25;
    const right = width - 25;
    const topAxis = height * 0.37;
    const bottomAxis = height * 0.82;
    const sx = (x: number) => left + (x + 2) / (end + 2) * (right - left);
    const fy = (value: number) => topAxis - value * height * 0.07;
    const Fy = (value: number) => bottomAxis - value * height * 0.12;
    const stripping = time >= 9.5;

    text(ctx, 'Integrand f(x)', left, 18, palette.ink, { size: 13 });
    text(ctx, 'Accumulation F(x)', left, height * 0.52, palette.derived, { size: 13 });
    for (const [root, label] of [[-2, '−2'], [0, '0'], [2, '2']] as const) {
      const px = sx(root);
      line(ctx, px, height * 0.17, px, height * 0.44, palette.grid);
      line(ctx, px, height * 0.60, px, bottomAxis + 4, palette.grid);
      line(ctx, px, bottomAxis - 3, px, bottomAxis + 4, palette.axis);
      text(ctx, label, px, bottomAxis + 14, palette.muted, { align: 'center', size: 12 });
    }
    line(ctx, left, bottomAxis, right, bottomAxis, palette.axis);
    text(ctx, 'x', right, bottomAxis + 14, palette.muted, { align: 'right', size: 12 });

    for (const [start, to, color] of [
      [-2, Math.min(upper, 0), palette.y], [0, Math.min(upper, 2), palette.caution],
      [2, upper, palette.y], [upper, upper + h, palette.primary],
    ] as const) {
      if (to <= start) continue;
      ctx.beginPath();
      ctx.moveTo(sx(start), topAxis);
      for (let i = 0; i <= 48; i++) {
        const x = start + (to - start) * i / 48;
        ctx.lineTo(sx(x), fy(f(x)));
      }
      ctx.lineTo(sx(to), topAxis);
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.globalAlpha = color === palette.primary ? 0.4 : stripping ? 0.15 : 0.29;
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    line(ctx, left, topAxis, right, topAxis, palette.axis);

    if (time >= 13 && time < 15) {
      const y = topAxis - 9;
      line(ctx, left, y, sx(upper), y, palette.derived, 2);
      line(ctx, left, y - 4, left, y + 4, palette.derived, 2);
      line(ctx, sx(upper), y - 4, sx(upper), y + 4, palette.derived, 2);
      text(ctx, 'Shared interval', (left + sx(upper)) / 2, y - 12, palette.derived, { align: 'center', size: 12 });
    }

    const marked = sx(upper);
    const next = sx(upper + h);
    const level = Fy(F(upper));
    const nextLevel = Fy(F(upper + h));
    ctx.save();
    ctx.setLineDash([4, 4]);
    line(ctx, marked, fy(f(upper)), marked, topAxis, palette.primary);
    line(ctx, marked, height * 0.59, marked, bottomAxis, palette.grid);
    if (h > 0) line(ctx, next, fy(f(upper + h)), next, topAxis, palette.x);
    ctx.restore();

    for (const [fn, sy, to, color] of [[f, fy, end, palette.ink], [F, Fy, upper + h, palette.derived]] as const) {
      ctx.beginPath();
      ctx.moveTo(left, sy(fn(-2)));
      for (let i = 1; i <= 112; i++) {
        const x = -2 + (to + 2) * i / 112;
        ctx.lineTo(sx(x), sy(fn(x)));
      }
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = color;
      ctx.stroke();
    }

    if (h > 0) {
      line(ctx, marked, topAxis + 8, next, topAxis + 8, palette.x, 2);
      line(ctx, marked, level, next, level, palette.x, 2);
      line(ctx, next, level, next, nextLevel, palette.primary, 2);
      line(ctx, marked, level, next, nextLevel, palette.primary, 2.5);
      dot(ctx, next, nextLevel, 3, palette.primary);
      text(ctx, 'width h', left, height - 19, palette.x, { size: 12 });
      text(ctx, time < 15 ? 'strip area ΔF' : 'secant slope ΔF/h', right, height - 19, palette.primary, { size: 12, align: 'right' });
    } else if (time >= 21) {
      const from = upper - 0.55;
      const to = upper + 0.65;
      const tangent = (x: number) => F(upper) + (x - upper) * f(upper);
      line(ctx, marked, topAxis, marked, fy(f(upper)), palette.primary, 2);
      line(ctx, sx(from), Fy(tangent(from)), sx(to), Fy(tangent(to)), palette.derived, 2.5);
      text(ctx, 'tangent slope F′(x)', left, height - 19, palette.derived, { size: 12 });
      text(ctx, 'height f(x)', right, height - 19, palette.primary, { size: 12, align: 'right' });
    } else {
      text(ctx, 'Above axis adds', left, height - 19, palette.y, { size: 12 });
      text(ctx, 'Below axis subtracts', right, height - 19, palette.caution, { align: 'right', size: 12 });
    }
    dot(ctx, marked, fy(f(upper)), 4.5, palette.primary);
    dot(ctx, marked, level, 4.5, palette.derived);
  },
};

export default scene;
