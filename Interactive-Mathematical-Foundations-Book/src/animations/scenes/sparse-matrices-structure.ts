import { sparseMatrix } from '../../math/numerical-computing/sparse';
import { fractionText } from '../../math/numerical-computing/floating';
import { arrow, line, progress, text } from '../drawing';
import type { Scene } from '../types';

const matrix = sparseMatrix({ rows: 3, cols: 3, entries: '0,0,2;2,2,4', vector: '1,2,3', threshold: '1e-6' });
const rowStarts = [0, 2.85, 5.45];
const rowEnds = [1.95, 4.65, 7.45];

const scene: Scene = {
  duration: 9,
  checkpoints: [
    { at: 0, label: 'Locate row 0', note: 'The first row spans stored slot 0. Its column index 0 selects x[0].', tex: '\\mathrm{indptr}[0:2]=(0,1)' },
    { at: 1.95, label: 'Commit row 0', note: 'The first row has one product, 2 times 1, yielding 2.' },
    { at: 2.85, label: 'Skip the empty row', note: 'Both pointers are 1, so the half-open slice contains no stored coefficients.', tex: '[1,1)=\\varnothing' },
    { at: 4.65, label: 'Write zero', note: 'The empty row has no coefficient product, so its accumulator stays at zero.' },
    { at: 5.45, label: 'Locate row 2', note: 'Slot 1 reads column index 2, so the second stored coefficient uses x[2].' },
    { at: 7.45, label: 'Read the result', note: 'The final stored coefficient makes one more product. The output is (2, 0, 12).', tex: 'Ax=(2,0,12)' },
  ],
  draw({ ctx, width, height, time, palette }) {
    const row = rowStarts.findLastIndex(at => time >= at);
    const first = matrix.indptr[row]!;
    const end = matrix.indptr[row + 1]!;
    const term = matrix.terms.find(t => t.row === row);
    const cx = (i: number, count: number) => width * (i + 1) / (count + 1);
    const pointersY = height * 0.15;
    const slotsY = height * 0.36;
    const vectorY = height * 0.56;
    const outputY = height * 0.86;
    const halfCell = Math.min(33, width / 11);
    const cell = (label: string, center: number, y: number, active: boolean, color: string) => {
      ctx.lineWidth = active ? 2 : 1;
      ctx.strokeStyle = active ? color : palette.axis;
      ctx.strokeRect(center - halfCell, y - 11, 2 * halfCell, 22);
      text(ctx, label, center, y, palette.ink, { align: 'center', size: 12, math: true });
    };

    text(ctx, 'Row pointers (indptr)', width / 2, pointersY - 23, palette.ink, { align: 'center', size: 13 });
    matrix.indptr.forEach((value, i) => cell(String(value), cx(i, 4), pointersY, i === row || i === row + 1, first === end ? palette.caution : palette.primary));
    text(ctx, `Row ${row} uses [${first}, ${end})`, width / 2, height * 0.255, palette.ink, { align: 'center', size: 13 });
    matrix.terms.forEach((entry, i) => {
      cell(fractionText(entry.value), cx(i, 2), slotsY, i === first && !!term, palette.primary);
      text(ctx, `Slot ${i} · col ${entry.col}`, cx(i, 2), slotsY + 19, palette.ink, { align: 'center', size: 11 });
    });
    matrix.vector.forEach((value, i) => cell(`x[${i}] = ${fractionText(value)}`, cx(i, 3), vectorY, term?.col === i, palette.x));
    if (term) {
      const from = cx(first, 2);
      const to = cx(term.col, 3);
      const p = progress(time, rowStarts[row]! + 0.12, rowEnds[row]! - 0.25);
      const fromY = slotsY + 26;
      arrow(ctx, from, fromY, from + (to - from) * p, fromY + (vectorY - 12 - fromY) * p, palette.x);
    }
    const calculation = term ? `${fractionText(term.value)} × ${fractionText(term.input)} = ${fractionText(term.product)}` : 'Empty slice · no product';
    if (!term || time >= rowEnds[row]!) text(ctx, calculation, width / 2, height * 0.695, palette.ink, { align: 'center', size: 14, math: !!term });
    line(ctx, 22, height * 0.77, width - 22, height * 0.77, palette.grid);
    matrix.result.forEach((value, i) => {
      const label = time >= rowEnds[i]! ? fractionText(value) : '·';
      cell(`Ax[${i}] = ${label}`, cx(i, 3), outputY, time >= rowEnds[i]!, palette.derived);
    });
  },
};

export default scene;
