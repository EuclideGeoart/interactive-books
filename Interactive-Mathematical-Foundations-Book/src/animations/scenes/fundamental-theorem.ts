import { dot, line, progress, text } from '../drawing';
import type { Scene } from '../types';
import { accumulation, INTEGRANDS, type ExactIntegrand } from '../../math/calculus/integration';
import { int } from '../../math/quantity/rational';

const integrand = INTEGRANDS.cubic as ExactIntegrand;
const total = accumulation(integrand, int(-2));
const f = (x: number) => integrand.f.number(x)!;
const F = (x: number) => total.number(x)!;
const end = 2.45;

const scene: Scene = {
  duration: 13,
  checkpoints: [
    { at: 0, label: 'Start accumulating', note: 'At x = −2 the interval has zero width and F = 0. Over the first stretch, f is positive, so adding its area makes F rise.', tex: 'F(x)=\\int_{-2}^x f(t)\\,dt' },
    { at: 4, label: 'The total turns down', note: 'At x = 0 the rate crosses from positive to negative. The total reaches a local maximum of 1, then starts falling.', tex: "f(0)=F'(0)=0,\\qquad F(0)=1" },
    { at: 8, label: 'The total turns up', note: 'At x = 2 the signed areas cancel. The rate changes from negative to positive, making F turn upward from a local minimum of 0.', tex: "f(2)=F'(2)=0,\\qquad F(2)=0" },
    { at: 11, label: 'Read the slope', note: 'The newest area adds to the total again. At each position, the height in the upper graph is the slope in the lower graph.', tex: "F'(x)=f(x)" },
  ],
  draw({ ctx, width, height, time, palette }) {
    const upper = -2 + 2 * progress(time, 0.7, 4) + 2 * progress(time, 4.7, 8) + (end - 2) * progress(time, 8.7, 11);
    const left = 25;
    const right = width - 25;
    const topAxis = height * 0.30;
    const bottomAxis = height * 0.81;
    const sx = (x: number) => left + (x + 2) / (end + 2) * (right - left);
    const fy = (value: number) => topAxis - value * height * 0.15;
    const Fy = (value: number) => bottomAxis - value * height * 0.22;

    text(ctx, 'Integrand f(x)', left, 18, palette.ink, { size: 13 });
    text(ctx, 'Accumulation F(x)', left, height * 0.51, palette.derived, { size: 13 });
    for (const [root, label] of [[-2, '−2'], [0, '0'], [2, '2']] as const) {
      const x = sx(root);
      line(ctx, x, height * 0.18, x, height * 0.43, palette.grid);
      line(ctx, x, height * 0.64, x, bottomAxis + 5, palette.grid);
      line(ctx, x, bottomAxis - 3, x, bottomAxis + 4, palette.axis);
      text(ctx, label, x, bottomAxis + 16, palette.muted, { align: 'center', size: 12 });
    }
    line(ctx, left, bottomAxis, right, bottomAxis, palette.axis);
    text(ctx, 'x', right, bottomAxis + 16, palette.muted, { align: 'right', size: 12 });

    for (const [start, stop, color] of [[-2, 0, palette.y], [0, 2, palette.caution], [2, end, palette.y]] as const) {
      const to = Math.min(upper, stop);
      if (to <= start) continue;
      ctx.beginPath();
      ctx.moveTo(sx(start), topAxis);
      for (let i = 0; i <= 48; i++) {
        const x = start + (to - start) * i / 48;
        ctx.lineTo(sx(x), fy(f(x)));
      }
      ctx.lineTo(sx(to), topAxis);
      ctx.closePath();
      ctx.save();
      ctx.fillStyle = color;
      ctx.globalAlpha = 0.26;
      ctx.fill();
      ctx.restore();
      line(ctx, sx(start), topAxis, sx(to), topAxis, color, 2);
    }
    line(ctx, left, topAxis, right, topAxis, palette.axis);

    ctx.save();
    ctx.setLineDash([4, 4]);
    line(ctx, sx(upper), height * 0.15, sx(upper), height * 0.44, palette.primary);
    line(ctx, sx(upper), height * 0.61, sx(upper), bottomAxis, palette.primary);
    ctx.restore();

    for (const [fn, sy, to, color] of [[f, fy, end, palette.ink], [F, Fy, upper, palette.derived]] as const) {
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
    dot(ctx, sx(upper), fy(f(upper)), 4.5, palette.primary);
    dot(ctx, sx(upper), Fy(F(upper)), 4.5, palette.primary);

    text(ctx, 'Above axis adds', left, height - 19, palette.y, { size: 12 });
    text(ctx, 'Below axis subtracts', right, height - 19, palette.caution, { align: 'right', size: 12 });
  },
};

export default scene;
