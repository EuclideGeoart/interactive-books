import { matrix } from '../../math/linear-algebra/matrices';
import { action2, svd2, svdCircle, type NumericVector2 } from '../../math/linear-algebra/svd';
import { dot, line, plane, progress, text } from '../drawing';
import type { Scene } from '../types';

const svd = svd2(matrix([[3, 1], [0, 1]]));
const { U, singular: [major, minor] } = svd;
const circle = svdCircle(svd).oriented;
const samples: readonly NumericVector2[] = [[0.6, 0.8], [0.6, -0.8]];

const scene: Scene = {
  duration: 10,
  checkpoints: [
    { at: 0, label: 'Start with the full map', note: 'The chapter’s shear takes the unit circle to an ellipse. The two marked inputs in right singular coordinates share their first component and have opposite second components.', tex: 'A=\\sigma_1\\mathbf u_1\\mathbf v_1^T+\\sigma_2\\mathbf u_2\\mathbf v_2^T' },
    { at: 4.5, label: 'Halve the weaker term', note: 'The major radius stays fixed. The minor radius and the distance between the marked outputs are half their original lengths.', tex: 'A(1/2)=\\sigma_1\\mathbf u_1\\mathbf v_1^T+\\tfrac12\\sigma_2\\mathbf u_2\\mathbf v_2^T' },
    { at: 8, label: 'Keep one direction', note: 'The ellipse closes into a line segment and both marked outputs coincide on it. The two inputs differed only along the right singular direction that was removed.', tex: 'A_1=\\sigma_1\\mathbf u_1\\mathbf v_1^T,\\qquad \\lVert A-A_1\\rVert_F=\\sigma_2' },
  ],
  draw(frame) {
    const { ctx, width, height, time, palette } = frame;
    const { point } = plane({ ...frame, height: height - 42 }, -3.55, 3.55, -1.65, 1.65);
    const kept = 1 - (progress(time, 1, 4.5) + progress(time, 5.5, 8)) / 2;
    const mapped = (x: number, y: number, fraction: number) => point(...action2(U, [major * x, fraction * minor * y]));

    function ellipse(fraction: number) {
      ctx.beginPath();
      for (const [i, [x, y]] of circle.entries()) {
        const vertex = mapped(x, y, fraction);
        if (i === 0) ctx.moveTo(...vertex);
        else ctx.lineTo(...vertex);
      }
      ctx.closePath();
      ctx.stroke();
    }

    ctx.save();
    ctx.setLineDash([5, 5]);
    ctx.strokeStyle = palette.muted;
    ellipse(1);
    ctx.restore();

    line(ctx, ...mapped(-1, 0, 1), ...mapped(1, 0, 1), palette.x, 2);
    if (kept > 0) {
      line(ctx, ...mapped(0, -1, kept), ...mapped(0, 1, kept), palette.y, 2);
      ctx.strokeStyle = palette.derived;
      ctx.lineWidth = 2.5;
      ellipse(kept);
    }

    const p = mapped(...samples[0]!, kept);
    const q = mapped(...samples[1]!, kept);
    line(ctx, ...p, ...q, palette.primary, 1.5);
    dot(ctx, ...p, 4.5, palette.primary);
    if (kept > 0) dot(ctx, ...q, 4.5, palette.primary);
    const minorLabel = kept === 0 ? '0' : '≈ ' + (kept * minor).toFixed(2);
    text(ctx, 'Minor radius ' + minorLabel, width / 2, height - 19, palette.y, { align: 'center', size: 13 });
  },
};

export default scene;
