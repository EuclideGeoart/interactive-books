import { softmaxPipeline } from '../../math/information-theory/softmax';
import { dot, line, progress, text } from '../drawing';
import type { Scene } from '../types';

const scene: Scene = {
  duration: 9,
  checkpoints: [
    { at: 0, label: 'Direct sum underflows', note: 'The maximum score is −1000. All three direct exponentials round to zero, while centered normalization still works.', tex: 'z=(-1000,-1001,-1002)' },
    { at: 4, label: 'Both evaluations work', note: 'The centered scores are still (0, −1, −2). Now the direct denominator is also finite and positive.', tex: 'z=(0,-1,-2)' },
    { at: 8, label: 'Direct sum overflows', note: 'The maximum is now 1000. Subtracting it before exponentiation keeps the centered scores and normalized probabilities the same.', tex: 'z-m=(0,-1,-2)' },
  ],
  draw({ ctx, width, height, time, palette }) {
    const offset = time <= 4
      ? -1000 + Math.round(1000 * progress(time, 0.6, 3.7))
      : Math.round(1000 * progress(time, 4.4, 7.7));
    const result = softmaxPipeline([offset, offset - 1, offset - 2]);
    if (result.status !== 'valid') return;

    const x = (v: number) => 34 + (v + 1000) * (width - 68) / 2000;
    const railY = height * 0.21;
    const score = (v: number) => `${v}`.replace('-', '−');
    const denominator = result.naiveStatus === 'overflow' ? '∞ (overflow)'
      : result.naiveStatus === 'zero-denominator' ? '0 (underflow)'
      : `≈ ${result.naiveDenominator.toExponential(2)}`;
    text(ctx, `Raw scores (${result.logits.map(score).join(', ')})`, width / 2, railY - 23, palette.ink, { align: 'center', size: 14 });
    line(ctx, x(-1000), railY, x(1000), railY, palette.axis);
    for (const tick of [-1000, 0, 1000]) {
      line(ctx, x(tick), railY - 6, x(tick), railY + 6, palette.axis);
      text(ctx, score(tick), x(tick), railY + 18, palette.ink, { align: 'center', size: 12 });
    }
    dot(ctx, x(result.max), railY, 5, palette.primary);
    text(ctx, `Direct exp sum ${denominator}`, width / 2, height * 0.43, palette.ink, { align: 'center', size: 14 });

    const barBase = height * 0.82;
    const barWidth = Math.min(42, width / 8);
    text(ctx, 'Probabilities after max shift', width / 2, height * 0.55, palette.ink, { align: 'center', size: 14 });
    line(ctx, 22, barBase, width - 22, barBase, palette.axis);
    result.probabilities.forEach((value, i) => {
      const cx = width * (i + 1) / 4;
      const barTop = barBase - value * height * 0.25;
      ctx.fillStyle = palette.derived;
      ctx.fillRect(cx - barWidth / 2, barTop, barWidth, barBase - barTop);
      text(ctx, value.toFixed(3), cx, barTop - 9, palette.ink, { align: 'center', size: 12 });
      text(ctx, `z − m = ${score(result.shifted[i]!)}`, cx, barBase + 17, palette.ink, { align: 'center', size: 12, math: true });
    });
  },
};

export default scene;
