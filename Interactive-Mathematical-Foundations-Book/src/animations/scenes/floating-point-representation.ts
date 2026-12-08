import { decode, representation } from '../../math/numerical-computing/floating';
import { dot, line, progress, text } from '../drawing';
import type { Scene } from '../types';

const boundary = representation('1', 'fp16').stored;
const values = [-2n, -1n, 0n, 1n, 2n].map(delta => decode(boundary.bits + delta, 'fp16'));
const beats = [0, 1.5, 3, 5.2, 7.3];

const scene: Scene = {
  duration: 9,
  checkpoints: [
    { at: 0, label: 'Just below 1', note: 'The ruler marks consecutive values in software-emulated FP16. Below one, their gap is one ruler unit.', tex: '\\Delta x=2^{-11}' },
    { at: 3, label: 'Reach the boundary', note: 'The number 1 starts the next exponent range. Its immediate left neighbor is still one ruler unit away.', tex: '1-x_{\\mathrm{prev}}=2^{-11}' },
    { at: 5.2, label: 'Step past 1', note: 'The next representable number is two ruler units away. The scale of the ruler stays fixed.', tex: 'x_{\\mathrm{next}}-1=2^{-10}' },
    { at: 7.3, label: 'Compare the gaps', note: 'The gap to the right of the exponent boundary is twice the gap to the left.', tex: '2^{-10}=2\\cdot 2^{-11}' },
  ],
  draw({ ctx, width, height, time, palette }) {
    const left = 30;
    const right = width - 30;
    const rulerY = height * 0.48;
    const unit = 2 ** -11;
    const offset = (value: number) => (value - boundary.value) / unit;
    const x = (n: number) => left + (n + 2) * (right - left) / 6;
    const active = beats.findLastIndex(at => time >= at);
    const selected = values[active]!;
    const selectedX = x(offset(selected.value));

    text(ctx, 'Consecutive FP16 values around 1', width / 2, height * 0.13, palette.ink, { align: 'center', size: 15 });
    text(ctx, `Selected value = ${selected.value}`, width / 2, height * 0.26, palette.ink, { align: 'center', size: 13 });
    line(ctx, left, rulerY, right, rulerY, palette.axis);
    line(ctx, x(0), rulerY - 24, x(0), rulerY + 9, palette.derived, 2);
    text(ctx, '1', x(0), rulerY - 34, palette.ink, { align: 'center', size: 13 });
    for (const { value } of values) {
      const n = offset(value);
      dot(ctx, x(n), rulerY, value === selected.value ? 6 : 3.5, value === selected.value ? palette.primary : palette.axis);
      const label = n < 0 ? `−${-n}` : n > 0 ? `+${n}` : '0';
      text(ctx, label, x(n), rulerY + 18, palette.ink, { align: 'center', size: 12 });
    }
    line(ctx, selectedX, rulerY - 12, selectedX, rulerY - 8, palette.primary, 2);
    text(ctx, 'Offset from 1, in units of 2⁻¹¹', width / 2, height * 0.66, palette.muted, { align: 'center', size: 12 });

    const gapY = height * 0.79;
    const markGap = (from: number, to: number, label: string, start: number, end: number, color: string) => {
      const p = progress(time, start, end);
      if (p === 0) return;
      const tip = x(from) + p * (x(to) - x(from));
      line(ctx, x(from), gapY - 4, x(from), gapY + 4, color);
      line(ctx, x(from), gapY, tip, gapY, color, 2);
      line(ctx, tip, gapY - 4, tip, gapY + 4, color);
      if (p === 1) text(ctx, label, (x(from) + x(to)) / 2, gapY + 14, palette.ink, { align: 'center', size: 13 });
    };
    markGap(-1, 0, '2⁻¹¹', 1.5, 2.85, palette.x);
    markGap(0, 2, '2⁻¹⁰', 3.8, 5.1, palette.derived);
  },
};

export default scene;
