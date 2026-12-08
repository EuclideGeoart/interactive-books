import { inference } from '../../math/statistics/likelihood';
import { LIKELIHOOD_CANONICAL } from '../../lessons/statistics/likelihood-lesson';
import { toNumber } from '../../math/quantity/rational';
import { dot, line, text } from '../drawing';
import type { Scene } from '../types';

const { data } = LIKELIHOOD_CANONICAL;
const beat = 2;
const updates = Array.from({ length: data.length + 1 }, (_, count) => {
  const update = inference({ ...LIKELIHOOD_CANONICAL, data: data.slice(0, count) });
  const mode = update.mode.modes[0]!;
  const theta = toNumber(mode);
  const height = Math.exp((update.a - 1) * Math.log(theta) + (update.b - 1) * Math.log1p(-theta) - update.posteriorLogBeta);
  return { update, mode, theta, height };
});
const maxDensity = Math.ceil(Math.max(...updates.map(update => update.height)));

const scene: Scene = {
  duration: 13,
  checkpoints: [
    { at: 0, label: 'Start with Beta(2, 2)', note: 'Before observing any trial, the prior density is symmetric and its unique mode is 1/2.' },
    { at: 2, label: 'See a success', note: 'The first observation is 1. Multiplying by θ and normalizing adds one to the first Beta shape.', tex: '\\operatorname{Beta}(2,2)\\longrightarrow\\operatorname{Beta}(3,2)' },
    { at: 4, label: 'See a failure', note: 'The second observation is 0. Multiplying by 1−θ and normalizing adds one to the second shape.', tex: '\\operatorname{Beta}(3,2)\\longrightarrow\\operatorname{Beta}(3,3)' },
    { at: 10, label: 'Compare the final modes', note: 'After all five observations the posterior is Beta(5, 4). Its mode is 4/7, while the likelihood reaches its maximum at 3/5.', tex: '\\hat\\theta_{\\rm MAP}=4/7,\\qquad\\hat\\theta_{\\rm MLE}=3/5' },
  ],
  draw({ ctx, width, height, time, palette }) {
    const count = Math.min(data.length, Math.floor(time / beat));
    const { update, mode, theta, height: peak } = updates[count]!;
    const left = 34;
    const right = width - 19;
    const top = 69;
    const bottom = height - 54;
    const x = (p: number) => left + p * (right - left);
    const y = (density: number) => bottom - density / maxDensity * (bottom - top);
    const final = count === data.length;
    const detail = count ? data[count - 1] ? 'Success · add 1 to α' : 'Failure · add 1 to β' : 'Before any observations';

    text(ctx, 'Data', left, 16, palette.ink, { size: 12 });
    for (const [i, observation] of data.entries()) {
      const centerX = left + 46 + i * 27;
      if (i === count - 1) dot(ctx, centerX, 16, 10, observation ? palette.x : palette.y);
      text(ctx, i < count ? String(observation) : '·', centerX, 16, i === count - 1 ? palette.surface : palette.ink, { size: 13, align: 'center' });
    }
    text(ctx, detail, left, 42, palette.ink, { size: 12 });
    text(ctx, 'Beta(' + update.a + ', ' + update.b + ')', right, 42, palette.derived, { size: 12, align: 'right' });

    line(ctx, left, bottom, right, bottom, palette.axis);
    line(ctx, left, top, left, bottom, palette.axis);
    for (let density = 1; density <= maxDensity; density++) {
      line(ctx, left, y(density), right, y(density), palette.grid);
      text(ctx, String(density), left - 11, y(density), palette.muted, { size: 11, align: 'right' });
    }
    for (const [value, label] of [[0, '0'], [0.5, '½'], [1, '1']] as const) {
      line(ctx, x(value), bottom, x(value), bottom + 4, palette.axis);
      text(ctx, label, x(value), bottom + 15, palette.muted, { size: 11, align: 'center' });
    }

    const curve = (model: typeof update, color: string, thickness: number, dash: number[]) => {
      ctx.save();
      ctx.setLineDash(dash);
      ctx.beginPath();
      for (const [i, point] of model.curve.entries()) {
        const nodeX = x(point.theta);
        const nodeY = y(point.posterior.value!);
        if (i === 0) ctx.moveTo(nodeX, nodeY);
        else ctx.lineTo(nodeX, nodeY);
      }
      ctx.strokeStyle = color;
      ctx.lineWidth = thickness;
      ctx.stroke();
      ctx.restore();
    };

    if (count > 0) curve(updates[count - 1]!.update, palette.muted, 1.5, [3, 4]);
    curve(update, palette.derived, 2.5, []);
    if (final) {
      const mle = x(toNumber(update.mle!));
      ctx.save();
      ctx.setLineDash([5, 4]);
      line(ctx, mle, top, mle, bottom, palette.caution);
      ctx.restore();
      text(ctx, 'MLE = 3/5', right, height - 17, palette.caution, { size: 12, align: 'right' });
    }
    line(ctx, x(theta), y(peak), x(theta), bottom, palette.derived);
    dot(ctx, x(theta), y(peak), 4, palette.derived);
    text(ctx, (count ? 'MAP' : 'Prior mode') + ' = ' + mode.num + '/' + mode.den, left, height - 17, palette.derived, { size: 12 });
  },
};

export default scene;
