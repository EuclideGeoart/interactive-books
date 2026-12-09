import { compareDistributions } from '../../math/information-theory/comparison';
import { distribution } from '../../math/information-theory/probabilities';
import { line, progress, text } from '../drawing';
import type { Scene } from '../types';

const { entropy, cross, kl } = compareDistributions(distribution([2, 1, 1]), distribution([1, 2, 1]), 'bits');

const scene: Scene = {
  duration: 8.5,
  checkpoints: [
    { at: 0, label: 'Source entropy', note: 'Coding outcomes with their source probabilities costs 1.50 bits per outcome on average.', tex: 'H(P)=3/2\\,\\text{bits}' },
    { at: 3, label: 'Cross entropy', note: 'Using the prediction probabilities for those same source outcomes raises the average cost to 1.75 bits.', tex: 'H(P,Q)=7/4\\,\\text{bits}' },
    { at: 6.5, label: 'Read the excess', note: 'With both lengths on one scale, the extra quarter bit is the forward KL divergence.', tex: 'D_{\\mathrm{KL}}(P\\|Q)=7/4-3/2=1/4\\,\\text{bit}' },
  ],
  draw({ ctx, width, height, time, palette }) {
    const left = 24;
    const right = width - 24;
    const unit = (right - left) / 2;
    const x = (bits: number) => left + bits * unit;
    const rulerY = height * 0.76;
    const entropyY = height * 0.24;
    const crossY = height * 0.48;
    const crossReveal = progress(time, 1.05, 2.75);
    const gapReveal = progress(time, 4, 6);
    const barHeight = 16;

    for (let tick = 0; tick <= 2; tick += 0.5) {
      line(ctx, x(tick), entropyY - 5, x(tick), rulerY, palette.grid);
      line(ctx, x(tick), rulerY - 3, x(tick), rulerY + 4, palette.axis);
      text(ctx, `${tick}`, x(tick), rulerY + 16, palette.ink, { align: 'center', size: 12 });
    }
    line(ctx, left, rulerY, right, rulerY, palette.axis);
    text(ctx, 'Average bits per outcome', width / 2, rulerY + 35, palette.muted, { align: 'center', size: 12 });

    text(ctx, 'Source entropy H(P)', left, entropyY - 17, palette.ink, { size: 13 });
    text(ctx, `${entropy.toFixed(2)} bits`, right, entropyY - 17, palette.ink, { align: 'right', size: 13 });
    ctx.fillStyle = palette.x;
    ctx.fillRect(left, entropyY, entropy * unit, barHeight);
    if (crossReveal > 0) {
      text(ctx, 'Cross entropy H(P, Q)', left, crossY - 17, palette.ink, { size: 13 });
      ctx.fillStyle = palette.primary;
      ctx.fillRect(left, crossY, cross * unit * crossReveal, barHeight);
    }
    if (crossReveal === 1) text(ctx, `${cross.toFixed(2)} bits`, right, crossY - 17, palette.ink, { align: 'right', size: 13 });
    if (gapReveal > 0) {
      ctx.save();
      ctx.globalAlpha = gapReveal;
      ctx.fillStyle = palette.x;
      ctx.fillRect(left, crossY, entropy * unit, barHeight);
      const gapY = crossY + 25;
      line(ctx, x(entropy), entropyY + barHeight, x(entropy), gapY + 4, palette.x);
      line(ctx, x(cross), crossY + barHeight, x(cross), gapY + 4, palette.derived);
      line(ctx, x(entropy), gapY, x(cross), gapY, palette.derived, 2);
      text(ctx, `KL = ${kl.toFixed(2)} bit`, x(entropy) - 7, gapY, palette.ink, { align: 'right', size: 13 });
      ctx.restore();
    }
  },
};

export default scene;
