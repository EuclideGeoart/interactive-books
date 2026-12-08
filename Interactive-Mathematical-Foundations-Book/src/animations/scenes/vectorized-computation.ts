import { broadcasting } from '../../math/numerical-computing/tensors';
import { toNumber } from '../../math/quantity/rational';
import { dot, line, progress, text } from '../drawing';
import type { Scene } from '../types';

const example = broadcasting({ left: '(2,3)', right: '(3,)', axis: '1', operation: 'add', aStart: 1, bStart: 10 });
const index = { id: 'column', label: 'Right-vector index', min: 0, max: 2, step: 1, initial: 1 };
const transfers = [[1, 3], [4, 6]] as const;

const scene: Scene = {
  duration: 10,
  parameters: [index],
  checkpoints: [
    { at: 0, label: 'Choose a source', note: 'Pick an index of the right-hand vector. That index will be used in both output rows.', tex: 'B=(10,11,12),\\qquad C_{ij}=A_{ij}+B_j' },
    { at: 3, label: 'Use it in row 0', note: 'The left-hand value comes from row 0. The output column selects an entry of the right-hand vector.', tex: 'C_{0j}=A_{0j}+B_j' },
    { at: 6, label: 'Reuse it in row 1', note: 'The left-hand value comes from row 1. The very same entry of the right-hand vector supplies the second addition.', tex: 'C_{1j}=A_{1j}+B_j' },
    { at: 8, label: 'Read the full output', note: 'Each column repeats this correspondence. The six output entries are sums, and the right-hand vector still has three entries.', tex: 'C=\\begin{bmatrix}11&13&15\\\\14&16&18\\end{bmatrix}' },
  ],
  draw({ ctx, width, height, time, parameters, palette }) {
    const j = parameters.column ?? index.initial;
    const stride = Math.min(87, width * 0.24);
    const center = (col: number) => width / 2 + (col - 1) * stride;
    const yB = 48;
    const yC = height * 0.55;
    const step = 43;
    const side = stride * 0.74;
    const x = center(j);
    const complete = time >= 8;
    const latest = time >= 6 ? 1 : 0;
    const selected = example.mappings[latest * 3 + j]!;

    for (const [row, [start, end]] of transfers.entries()) {
      if (time < start) continue;
      const t = progress(time, start, end);
      const bend = x + (row === 0 ? -1 : 1) * stride * 0.48;
      const y = yC + row * step - 10;
      line(ctx, x, yB + 14, bend, yB + 22, palette.x);
      line(ctx, bend, yB + 22, bend, y, palette.x);
      line(ctx, bend, y, x + (row === 0 ? -1 : 1) * side / 2, y, palette.x);
      if (t < 1) dot(ctx, bend, yB + 22 + t * (y - yB - 22), 4, palette.x);
    }

    text(ctx, 'Source vector B (3,)', width / 2, 17, palette.ink, { align: 'center', size: 13 });
    for (const [col, value] of example.bValues.entries()) {
      const px = center(col);
      ctx.fillStyle = palette.surface;
      ctx.fillRect(px - side / 2, yB - 14, side, 28);
      ctx.strokeStyle = col === j ? palette.x : palette.axis;
      ctx.lineWidth = col === j ? 2 : 1;
      ctx.strokeRect(px - side / 2, yB - 14, side, 28);
      text(ctx, String(toNumber(value)), px, yB, col === j ? palette.x : palette.ink, { align: 'center', math: true });
    }

    text(ctx, 'Output C (2 × 3)', center(j === 0 ? 2 : 0), yC - 34, palette.ink, { align: 'center', size: 12 });
    for (const entry of example.mappings) {
      const [row, col] = entry.index as [number, number];
      const px = center(col);
      const y = yC + row * step;
      const focused = col === j;
      const arrived = time >= transfers[row]![1];
      ctx.fillStyle = palette.surface;
      ctx.fillRect(px - side / 2, y - 15, side, 30);
      ctx.strokeStyle = focused && arrived ? palette.x : palette.grid;
      ctx.lineWidth = focused && arrived ? 2 : 1;
      ctx.strokeRect(px - side / 2, y - 15, side, 30);
      text(ctx, complete || (focused && arrived) ? String(toNumber(entry.value)) : '·', px, y, focused && arrived ? palette.x : palette.ink, { align: 'center', math: true });
    }

    const readout = time < 3
      ? 'B[' + j + '] = ' + toNumber(selected.b)
      : 'C[' + latest + ', ' + j + '] = ' + toNumber(selected.a) + ' + ' + toNumber(selected.b) + ' = ' + toNumber(selected.value);
    text(ctx, readout, width / 2, height - 19, palette.ink, { align: 'center', math: true, size: 15 });
  },
};

export default scene;
