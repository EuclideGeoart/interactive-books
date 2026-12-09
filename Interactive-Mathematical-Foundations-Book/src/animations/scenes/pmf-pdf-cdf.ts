import { deriveBinomial, uniformCDFNumber } from '../../math/probability/distributions';
import { toNumber } from '../../math/quantity/rational';
import { dot, line, progress, text } from '../drawing';
import type { Scene } from '../types';

const model = deriveBinomial(2, 50, 0);
const masses = model.pmf.map(toNumber);
const cdf = model.cdf.map(toNumber);
const uniformStart = 0;
const uniformEnd = 0.5;

const scene: Scene = {
  duration: 15,
  checkpoints: [
    { at: 0, label: 'Sweep across PMF masses', note: 'Start to the left of the first outcome. The cutoff includes an outcome’s entire mass as soon as it reaches that value.', tex: 'F(x)=P(X\\le x)' },
    { at: 4, label: 'The jump at 1', note: 'Right at 1, the probability 1/2 at that point is included. The filled dot gives F(1), and the open dot marks its left limit.', tex: 'F(1^-)=1/4,\\qquad F(1)=3/4' },
    { at: 8, label: 'Sweep across density', note: 'Switch to the worked uniform density on [0, 1/2]. The colored area to the left of the cutoff grows continuously.' },
    { at: 11, label: 'Half the area', note: 'At 1/4, the covered rectangle has width 1/4 and height 2. Moving the cutoff a little adds only a thin strip.', tex: 'F(1/4)=2\\cdot(1/4)=1/2' },
  ],
  draw({ ctx, width, height, time, palette }) {
    const continuous = time >= 8;
    const blend = continuous ? progress(time, 8.5, 13.5) : progress(time, 1, 7);
    const left = 32;
    const right = width - 23;
    const min = -0.5;
    const max = continuous ? 1 : 2.5;
    const cutoff = min + (max - min) * blend;
    const x = (value: number) => left + (value - min) / (max - min) * (right - left);
    const cutoffX = x(cutoff);
    const massBase = Math.round(height / 2) - 13;
    const cdfBase = height - 31;
    const y = (value: number) => cdfBase - value * (cdfBase - massBase - 34);
    const current = continuous ? uniformCDFNumber(uniformStart, uniformEnd, cutoff) : cdf[Math.floor(cutoff)] ?? 0;
    const mode = continuous ? 'Uniform density on [0, ½]' : 'Binomial(2, ½) mass';

    text(ctx, mode, left, 16, palette.ink, { size: 13 });
    text(ctx, 'Accumulated F(x)', left, massBase + 17, palette.ink, { size: 13 });
    line(ctx, left, massBase, right, massBase, palette.axis);
    line(ctx, left, cdfBase, right, cdfBase, palette.axis);
    line(ctx, left, y(1), right, y(1), palette.grid);
    text(ctx, '1', left - 11, y(1), palette.muted, { align: 'right', size: 11 });

    const ticks = continuous ? [[0, '0'], [0.25, '¼'], [0.5, '½']] as const : [[0, '0'], [1, '1'], [2, '2']] as const;
    for (const [value, label] of ticks) {
      line(ctx, x(value), cdfBase, x(value), cdfBase + 4, palette.axis);
      text(ctx, label, x(value), cdfBase + 15, palette.muted, { align: 'center', size: 11 });
    }

    if (continuous) {
      const top = 38;
      ctx.fillStyle = palette.grid;
      ctx.fillRect(x(uniformStart), top, x(uniformEnd) - x(uniformStart), massBase - top);
      ctx.fillStyle = palette.x;
      ctx.fillRect(x(uniformStart), top, x(Math.max(uniformStart, Math.min(cutoff, uniformEnd))) - x(uniformStart), massBase - top);
      text(ctx, '2', left - 11, top, palette.muted, { align: 'right', size: 11 });

      line(ctx, left, y(0), Math.min(cutoffX, x(uniformStart)), y(0), palette.derived, 2.5);
      if (cutoff >= uniformStart) line(ctx, x(uniformStart), y(0), Math.min(cutoffX, x(uniformEnd)), y(current), palette.derived, 2.5);
      if (cutoff >= uniformEnd) line(ctx, x(uniformEnd), y(1), cutoffX, y(1), palette.derived, 2.5);
    } else {
      const barWidth = Math.min(20, width / 13);
      let from = min;
      let previous = 0;
      for (const [k, mass] of masses.entries()) {
        const barHeight = mass * (massBase - 37) / 0.5;
        ctx.fillStyle = k <= cutoff ? palette.x : palette.grid;
        ctx.fillRect(x(k) - barWidth / 2, massBase - barHeight, barWidth, barHeight);
        if (k > cutoff) continue;
        const next = cdf[k]!;
        line(ctx, x(from), y(previous), x(k), y(previous), palette.derived, 2.5);
        dot(ctx, x(k), y(previous), 4, palette.derived);
        dot(ctx, x(k), y(previous), 2, palette.surface);
        dot(ctx, x(k), y(next), 4, palette.derived);
        from = k;
        previous = next;
      }
      line(ctx, x(from), y(previous), cutoffX, y(previous), palette.derived, 2.5);
    }

    ctx.save();
    ctx.setLineDash([4, 4]);
    line(ctx, cutoffX, 31, cutoffX, cdfBase, palette.primary);
    ctx.restore();
    dot(ctx, cutoffX, y(current), 4, palette.primary);
    text(ctx, (continuous ? 'F(x) ≈ ' : 'F(x) = ') + current.toFixed(2), right, massBase + 17, palette.derived, { align: 'right', size: 12 });
  },
};

export default scene;
