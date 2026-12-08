import { deriveJoint } from '../../math/probability/joint';
import { toNumber } from '../../math/quantity/rational';
import { line, progress, text } from '../drawing';
import type { Scene } from '../types';

const dependent = deriveJoint([1, 1, 0, 1, 2, 1, 0, 1, 1]);
const independent = deriveJoint([1, 2, 1, 2, 4, 2, 1, 2, 1]);
const mass = dependent.mass.map(toNumber);
const product = independent.mass.map(toNumber);
const conditional = dependent.rowConditional[0]!.map(toNumber);
const marginal = independent.columns.map(toNumber);
const values = ['−1', '0', '1'];

const scene: Scene = {
  duration: 10,
  checkpoints: [
    { at: 0, label: 'Start with dependence', note: 'Square area encodes joint mass. Conditioning on the top row assigns probability zero to V = 1, whereas its unconditional probability is 1/4.', tex: 'p_{V\\mid U=-1}=[1/2,1/2,0]' },
    { at: 4.5, label: 'Mix the two tables equally', note: 'Average the dependent and independent tables cell by cell. Each original table has the same row and column totals, so the mixture has those totals too.', tex: 'p_{1/2}(U,V)=\\tfrac12 p_{\\mathrm{dep}}+\\tfrac12 p_{\\mathrm{ind}}' },
    { at: 8, label: 'Reach independence', note: 'At the product table, the conditional bars match the unconditional markers. Throughout the mixture, both marginals stayed at 1/4, 1/2, 1/4.', tex: 'p_{V\\mid U=-1}=p_V=[1/4,1/2,1/4]' },
  ],
  draw({ ctx, width, height, time, palette }) {
    const t = (progress(time, 1, 4.5) + progress(time, 5.5, 8)) / 2;
    const cell = Math.min(56, (width - 164) / 3, (height - 93) / 3);
    const bar = Math.min(154, width - 3 * cell - 72);
    const left = (width - 3 * cell - bar - 55) / 2 + 22;
    const top = (height - cell * 3) / 2 + 9;
    const bars = left + 3 * cell + 26;

    text(ctx, 'Joint mass', left + 1.5 * cell, top - 35, palette.ink, { align: 'center', size: 14 });
    text(ctx, 'V given U = −1', bars + bar / 2, top - 35, palette.ink, { align: 'center', size: 14 });
    for (const [i, value] of values.entries()) {
      const x = left + (i + 0.5) * cell;
      const y = top + (i + 0.5) * cell;
      text(ctx, value, x, top - 11, palette.muted, { align: 'center', size: 12 });
      text(ctx, value, left - 12, y, i === 0 ? palette.x : palette.muted, { align: 'right', size: 12 });
      text(ctx, value, bars - 7, y, palette.muted, { align: 'right', size: 12 });

      const p = conditional[i]! + t * (marginal[i]! - conditional[i]!);
      const marker = bars + 2 * bar * marginal[i]!;
      line(ctx, bars, y, bars + bar, y, palette.grid);
      ctx.fillStyle = palette.x;
      ctx.fillRect(bars, y - 5, 2 * bar * p, 10);
      line(ctx, marker, y - 9, marker, y + 9, palette.derived, 2);
    }

    for (const [i, start] of mass.entries()) {
      const row = Math.floor(i / 3);
      const col = i % 3;
      const x = left + col * cell;
      const y = top + row * cell;
      const p = start + t * (product[i]! - start);
      const side = 0.78 * cell * Math.sqrt(p / 0.25);
      ctx.strokeStyle = row === 0 ? palette.x : palette.grid;
      ctx.strokeRect(x, y, cell, cell);
      ctx.fillStyle = row === 0 ? palette.x : palette.muted;
      ctx.fillRect(x + (cell - side) / 2, y + (cell - side) / 2, side, side);
    }
    const narrow = width < 400;
    const footer = top + 3 * cell + 16;
    text(ctx, 'Both marginals stay ¼, ½, ¼', narrow ? width / 2 : left + 1.5 * cell, footer, palette.ink, { align: 'center', size: 12 });
    text(ctx, 'Violet marks show the V marginal', narrow ? width / 2 : bars + bar / 2, footer + (narrow ? 16 : 0), palette.derived, { align: 'center', size: 12 });
  },
};

export default scene;
