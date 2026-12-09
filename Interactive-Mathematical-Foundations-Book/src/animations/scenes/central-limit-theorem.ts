import { deriveBinomial, normalCDF } from '../../math/probability/distributions';
import { toNumber } from '../../math/quantity/rational';
import { dot, line, text } from '../drawing';
import type { Scene } from '../types';

const p = 0.25;
const leftZ = -3.25;
const rightZ = 3.25;
const normalCurve = Array.from({ length: 101 }, (_, i) => {
  const z = leftZ + (rightZ - leftZ) * i / 100;
  return { z, cdf: normalCDF(z) };
});
const batches = [1, 4, 12, 30].map(n => {
  const binomial = deriveBinomial(n, 100 * p, 0);
  const mean = toNumber(binomial.mean);
  const sd = Math.sqrt(toNumber(binomial.variance));
  const jumps = binomial.cdf.map((cdf, k) => ({ z: (k - mean) / sd, cdf: toNumber(cdf) }));
  return { n, jumps, atZero: toNumber(binomial.cdf[Math.floor(mean)]!) };
});

const scene: Scene = {
  duration: 12,
  checkpoints: [
    { at: 0, label: 'One observation', note: 'For a Bernoulli source with p = 1/4, one observation has two possible standardized values. The exact CDF makes two jumps.' },
    { at: 3, label: 'Four observations', note: 'Each jump is the probability of one binomial success count. The jump at zero is included in the probability at zero.', tex: 'Z_n=\\frac{K-np}{\\sqrt{np(1-p)}},\\quad K\\sim\\operatorname{Binomial}(n,p)' },
    { at: 6, label: 'Twelve observations', note: 'More possible counts give more jumps. The curve still describes a discrete distribution, with no simulation noise.' },
    { at: 9, label: 'Thirty observations', note: 'Compare the exact CDF with the smooth normal reference. At zero, the exact probability is still different from the normal probability 0.5.', tex: 'P(Z_n\\le z)\\longrightarrow\\Phi(z)' },
  ],
  draw({ ctx, width, height, time, palette }) {
    const { n, jumps, atZero } = batches[Math.min(batches.length - 1, Math.floor(time / 3))]!;
    const left = 37;
    const right = width - 18;
    const top = 52;
    const bottom = height - 52;
    const x = (z: number) => left + (z - leftZ) / (rightZ - leftZ) * (right - left);
    const y = (v: number) => bottom - v * (bottom - top);

    text(ctx, 'Exact CDF · n = ' + n, left, 16, palette.x, { size: 13 });
    text(ctx, 'Normal CDF', right, 16, palette.muted, { align: 'right', size: 13 });
    for (const [value, label] of [[0, '0'], [0.5, '½'], [1, '1']] as const) {
      line(ctx, left, y(value), right, y(value), palette.grid);
      text(ctx, label, left - 11, y(value), palette.muted, { align: 'right', size: 11 });
    }
    for (const [value, label] of [[-3, '−3'], [-2, '−2'], [-1, '−1'], [0, '0'], [1, '1'], [2, '2'], [3, '3']] as const) {
      line(ctx, x(value), bottom, x(value), bottom + 4, palette.axis);
      text(ctx, label, x(value), bottom + 13, palette.muted, { align: 'center', size: 11 });
    }
    line(ctx, x(0), top, x(0), bottom, palette.axis);
    line(ctx, left, top, left, bottom, palette.axis);
    line(ctx, left, bottom, right, bottom, palette.axis);

    ctx.save();
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    normalCurve.forEach((point, index) => {
      if (index === 0) ctx.moveTo(x(point.z), y(point.cdf));
      else ctx.lineTo(x(point.z), y(point.cdf));
    });
    ctx.strokeStyle = palette.muted;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();

    let from = leftZ;
    let previous = 0;
    for (const jump of jumps) {
      if (jump.z > rightZ) break;
      if (jump.z >= leftZ) {
        line(ctx, x(from), y(previous), x(jump.z), y(previous), palette.x, 2.5);
        line(ctx, x(jump.z), y(previous), x(jump.z), y(jump.cdf), palette.x);
      }
      from = Math.max(leftZ, jump.z);
      previous = jump.cdf;
    }
    line(ctx, x(from), y(previous), right, y(previous), palette.x, 2.5);

    dot(ctx, x(0), y(0.5), 3.5, palette.muted);
    dot(ctx, x(0), y(atZero), 4, palette.x);
    text(ctx, 'At z = 0', left, height - 14, palette.ink, { size: 12 });
    text(ctx, '≈ ' + atZero.toFixed(3) + ' exact', x(0), height - 14, palette.x, { align: 'center', size: 12 });
    text(ctx, '0.500 normal', right, height - 14, palette.muted, { align: 'right', size: 12 });
  },
};

export default scene;
