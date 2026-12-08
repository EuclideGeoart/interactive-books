import { arrow, dot, line, progress, text } from '../drawing';
import type { Scene } from '../types';
import { chain, INNER, OUTER } from '../../math/calculus/chain';
import { r } from '../../math/calculus/univariate';

const transfer = chain(INNER.square!, OUTER.cube!, r(2), r(1, 2));

const scene: Scene = {
  duration: 9,
  checkpoints: [
    { at: 0, label: 'Start with dx', note: 'At x = 2, the forward values are u = 1 and y = 1/4. Use dx = 1/2 as the input to the linear model.', tex: 'dx=\\frac12' },
    { at: 3, label: 'Double at the inner stage', note: 'The inner slope is 2. Its linear model doubles the input change.', tex: 'du=g\'(2)\\,dx=2\\cdot\\frac12=1' },
    { at: 6, label: 'Take three quarters', note: 'Evaluate the outer slope at u = 1. Its linear model keeps three quarters of du, so the two factors together give 3/2.', tex: '\\frac{dy}{dx}=f\'(1)\\,g\'(2)=\\frac34\\cdot2=\\frac32' },
  ],
  draw({ ctx, width, height, time, palette }) {
    const left = 26;
    const right = width - 26;
    const scale = (right - left) * 0.84;
    const rows = [
      { y: height * 0.24, label: 'Input dx', value: '½', length: 0.5, color: palette.primary, opacity: 1 },
      { y: height * 0.51, label: 'Intermediate du', value: '1', length: transfer.duLinear.value, color: palette.x, opacity: progress(time, 1, 3) },
      { y: height * 0.78, label: 'Output dy', value: '¾', length: transfer.dyLinear.value, color: palette.y, opacity: progress(time, 4, 6) },
    ];
    text(ctx, 'First-order changes at x = 2', left, 20, palette.ink, { size: 13 });
    line(ctx, left, rows[0]!.y, left, rows[2]!.y, palette.axis);
    for (const { y, label, value, length, color, opacity } of rows) {
      line(ctx, left, y, right, y, palette.grid);
      text(ctx, label, left, y - 16, palette.ink, { size: 13 });
      ctx.save();
      ctx.globalAlpha = opacity;
      const end = left + scale * length;
      line(ctx, left, y, end, y, color, 5);
      dot(ctx, end, y, 4, color);
      text(ctx, value, end + 10, y, color, { size: 13 });
      ctx.restore();
    }

    for (const [upper, lower, label] of [[rows[0]!, rows[1]!, '× 2'], [rows[1]!, rows[2]!, '× ¾']] as const) {
      const y = (upper.y + lower.y) / 2;
      ctx.save();
      ctx.globalAlpha = lower.opacity;
      arrow(ctx, right - 5, y - 18, right - 5, y + 12, palette.derived, 1.5);
      text(ctx, label, right - 16, y, palette.derived, { align: 'right', size: 13 });
      ctx.restore();
    }
  },
};

export default scene;
