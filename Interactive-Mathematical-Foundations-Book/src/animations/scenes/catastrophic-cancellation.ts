import { cancellation } from '../../math/numerical-computing/error';
import { representation } from '../../math/numerical-computing/floating';
import { arrow, dot, line, progress, text } from '../drawing';
import type { Scene } from '../types';

// Here x+1 is exact in binary64, and the two roots still round to the same value.
const example = cancellation('8100000000000000');
const root = representation(String(example.rootB), 'binary64');
const spacing = root.next!.value - root.stored.value;
const gapInUlps = example.reference / spacing;

const scene: Scene = {
  duration: 9,
  checkpoints: [
    { at: 0, label: 'Preserve the increment', note: 'The binary64 inputs differ by exactly one. The two real square roots are therefore different.', tex: 'x=8{,}100{,}000{,}000{,}000{,}000' },
    { at: 2.8, label: 'Find the rounding midpoint', note: 'The true second root lies about 0.373 of one binary64 spacing above the first, below the halfway mark.' },
    { at: 5.5, label: 'Subtract rounded roots', note: 'Both roots round to 90,000,000. Their computed difference is zero.', tex: '90{,}000{,}000-90{,}000{,}000=0' },
    { at: 7.5, label: 'Keep the small result', note: 'Taking the reciprocal of the positive root sum gives a finite approximation to the true gap.', tex: '1/180{,}000{,}000\\approx 5.56\\times10^{-9}' },
  ],
  draw({ ctx, width, height, time, palette }) {
    const left = 30;
    const right = width - 30;
    const x = (fraction: number) => left + fraction * (right - left);
    const rulerY = height * 0.43;
    const roundY = rulerY + 34;
    const actual = x(gapInUlps);
    text(ctx, 'x + 1 and x differ by exactly 1', width / 2, height * 0.12, palette.ink, { align: 'center', size: 14 });
    text(ctx, 'Root offsets from 90,000,000', width / 2, height * 0.24, palette.ink, { align: 'center', size: 14 });
    line(ctx, left, rulerY, right, rulerY, palette.axis, 1.5);
    line(ctx, x(0.5), rulerY - 17, x(0.5), rulerY + 8, palette.axis);
    dot(ctx, left, rulerY, 4, palette.x);
    dot(ctx, right, rulerY, 4, palette.axis);
    text(ctx, '0', left, rulerY - 12, palette.ink, { align: 'center', size: 12 });
    text(ctx, '½ ULP', x(0.5), rulerY - 26, palette.ink, { align: 'center', size: 12 });
    text(ctx, '1 ULP', right, rulerY - 12, palette.ink, { align: 'center', size: 12 });
    const revealGap = progress(time, 1, 2.55);
    if (revealGap > 0) {
      ctx.save();
      ctx.globalAlpha = revealGap;
      dot(ctx, actual, rulerY, 5, palette.primary);
      text(ctx, 'True √(x + 1)', actual, rulerY + 14, palette.ink, { align: 'center', size: 12 });
      ctx.restore();
    }
    const rounding = progress(time, 3.45, 5.2);
    if (rounding > 0) {
      line(ctx, actual, rulerY + 21, actual, roundY, palette.grid);
      arrow(ctx, actual, roundY, actual - rounding * (actual - left), roundY, palette.caution);
    }
    if (time >= 5.5) text(ctx, `Direct subtraction = ${example.naive}`, width / 2, height * 0.74, palette.ink, { align: 'center', size: 14 });
    if (time >= 7.5) text(ctx, 'Rationalized result ≈ 5.56 × 10⁻⁹', width / 2, height * 0.87, palette.ink, { align: 'center', size: 14 });
  },
};

export default scene;
