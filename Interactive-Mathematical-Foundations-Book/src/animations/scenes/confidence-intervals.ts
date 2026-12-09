import { intervals } from '../../math/statistics/intervals';
import { INTERVAL_CANONICAL } from '../../lessons/statistics/intervals-lesson';
import { dot, line, text } from '../drawing';
import type { Scene } from '../types';

// This fixed seed illustrates both possible outcomes with the chapter's normal sampling model.
const { runs, halfWidth, input } = intervals({ ...INTERVAL_CANONICAL, seed: 10, repetitions: 8 });
const { mu } = input;
const span = Math.max(...runs.map(run => Math.abs(run.mean - mu))) + halfWidth + 0.2;
const beat = 1.5;

const scene: Scene = {
  duration: 13,
  checkpoints: [
    { at: 0, label: 'Draw the first sample', note: 'The true mean stays at 2. The dot on the upper rail is the mean of the first actual sample from the fixed seed 10.' },
    { at: 1.1, label: 'The interval covers μ', note: 'The sample mean lies inside the shaded band. Its interval, shown below, reaches the fixed true mean.', tex: '|\\bar X-\\mu|\\le z\\sigma/\\sqrt n\\quad\\Longleftrightarrow\\quad\\mu\\in I(X)' },
    { at: 7.1, label: 'The fifth interval misses', note: 'This sample mean lies outside the band. Even with the same half-width, its interval cannot reach the true mean.' },
    { at: 12, label: 'Tally the repeated runs', note: 'Seven of these eight intervals cover the true mean. The procedure has 95% model coverage, while this run happened to cover 7/8.' },
  ],
  draw({ ctx, width, height, time, palette }) {
    const index = Math.min(runs.length - 1, Math.floor(time / beat));
    const phase = time / beat - index;
    const verdict = phase >= 0.58;
    const completed = index + Number(verdict);
    const run = runs[index]!;
    const color = verdict ? run.contains ? palette.derived : palette.caution : palette.primary;
    const left = 22;
    const right = width - 22;
    const x = (value: number) => left + (value - mu + span) / (2 * span) * (right - left);
    const center = x(mu);
    const top = height * 0.31;
    const bottom = height * 0.59;

    text(ctx, 'Sample ' + (index + 1) + ' of ' + runs.length, left, 15, palette.ink, { size: 13 });
    text(ctx, 'Fixed μ = 2', center, top - 32, palette.ink, { align: 'center', size: 12 });
    ctx.fillStyle = palette.grid;
    const bandLeft = x(mu - halfWidth);
    const bandRight = x(mu + halfWidth);
    ctx.fillRect(bandLeft, top - 15, bandRight - bandLeft, 30);
    line(ctx, left, top, right, top, palette.axis);
    line(ctx, left, bottom, right, bottom, palette.axis);
    line(ctx, center, top - 22, center, bottom + 14, palette.ink, 1.5);
    dot(ctx, x(run.mean), top, 5, color);
    text(ctx, 'Sample mean in shaded band?', left, top + 23, palette.ink, { size: 12 });

    if (phase >= 0.28) {
      const lower = x(run.lower);
      const upper = x(run.upper);
      ctx.save();
      if (verdict && !run.contains) ctx.setLineDash([5, 4]);
      line(ctx, lower, bottom, upper, bottom, color, 3);
      ctx.restore();
      line(ctx, lower, bottom - 6, lower, bottom + 6, color, 2);
      line(ctx, upper, bottom - 6, upper, bottom + 6, color, 2);
      dot(ctx, x(run.mean), bottom, 4.5, color);
      text(ctx, verdict ? run.contains ? 'Interval covers μ' : 'Interval misses μ' : 'Interval centered at the sample mean',
        left, bottom + 24, color, { size: 12 });
    }

    const covered = runs.slice(0, completed).filter(row => row.contains).length;
    const tallyY = height - 46;
    const pitch = (right - left) / runs.length;
    for (let i = 0; i < runs.length; i++) {
      const status = i < completed ? runs[i]!.contains ? '✓' : '×' : '·';
      const statusColor = i < completed ? runs[i]!.contains ? palette.derived : palette.caution : palette.muted;
      text(ctx, status, left + pitch * (i + 0.5), tallyY, statusColor, { align: 'center', size: 16 });
    }
    text(ctx, 'Covered: ' + covered + ' of ' + completed, left, height - 18, palette.ink, { size: 12 });
    text(ctx, 'Nominal: 95%', right, height - 18, palette.muted, { align: 'right', size: 12 });
  },
};

export default scene;
