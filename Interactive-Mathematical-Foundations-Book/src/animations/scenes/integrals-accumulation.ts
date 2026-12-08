import { dot, line, progress, text } from '../drawing';
import type { Scene } from '../types';
import { INTEGRANDS, riemann } from '../../math/calculus/integration';
import { int } from '../../math/quantity/rational';

const integrand = INTEGRANDS.cubic!;
const f = (x: number) => integrand.f.number(x)!;
const partitions = [10, 20, 30, 40].map(n => riemann(integrand, int(-2), int(3), n, 'left').panels);
const above = { id: 'above', tex: '\\frac{41}{16}', role: 'y' } as const;
const below = { id: 'below', tex: '\\frac{16}{16}', role: 'caution' } as const;

const scene: Scene = {
  duration: 16,
  checkpoints: [
    { at: 0, label: 'One panel', note: 'In the highlighted panel, the left sample fixes the height. Multiply that height by the panel width to get its signed contribution.', terms: [
      { id: 'height', tex: 'f(\\xi_i)', role: 'primary' },
      { id: 'times', tex: '\\cdot' },
      { id: 'width', tex: '\\Delta x', role: 'x' },
    ] },
    { at: 3, label: 'Add the panels', note: 'The ten left panels each have width 1/2. Green contributes positively and gold negatively. Their signed sum is 45/64.', terms: [
      { id: 'sum', tex: 'S_{10}', role: 'derived' }, { id: 'equals', tex: '=' },
      { id: 'sigma', tex: '\\sum_{i=0}^{9}' },
      { id: 'height', tex: 'f(\\xi_i)', role: 'primary' },
      { id: 'times', tex: '\\cdot' },
      { id: 'width', tex: '\\Delta x', role: 'x' },
      { id: 'value-equals', tex: '=' }, { id: 'value', tex: '\\frac{45}{64}', role: 'derived' },
    ] },
    { at: 6, label: 'Refine', note: 'With forty left panels the width is 1/8. The shorter steps follow the curve more closely, including where it passes through the axis.', terms: [
      { id: 'sum', tex: 'S_{40}', role: 'derived' }, { id: 'equals', tex: '=' },
      { id: 'sigma', tex: '\\sum_{i=0}^{39}' },
      { id: 'height', tex: 'f(\\xi_i)', role: 'primary' },
      { id: 'times', tex: '\\cdot' },
      { id: 'width', tex: '\\frac18', role: 'x' },
    ] },
    { at: 9, label: 'Take the limit', note: 'For this continuous curve the sums converge as panel widths tend to zero. The two green regions add to the integral and the gold region subtracts.', terms: [
      { id: 'limit', tex: '\\lim_{n\\to\\infty}' },
      { id: 'sum', tex: 'S_n', role: 'derived' },
      { id: 'equals', tex: '=' },
      { id: 'integral', tex: '\\int_{-2}^{3} f(x)\\,dx', role: 'derived' },
    ] },
    { at: 11.5, label: 'Read signed area', note: 'In the original graph, the green regions contribute 41/16 and the gold region below the axis contributes −16/16. Their signed total is 25/16.', terms: [
      { id: 'integral', tex: '\\int_{-2}^{3} f(x)\\,dx', role: 'derived' },
      { id: 'equals', tex: '=' }, above, { id: 'sign', tex: '-' }, below,
      { id: 'value-equals', tex: '=' }, { id: 'value', tex: '\\frac{25}{16}', role: 'derived' },
    ] },
    { at: 14.5, label: 'Read geometric area', note: 'Taking the absolute value reflects the gold region above the axis. Its area stays 16/16 and now adds to the green regions, giving 57/16.', terms: [
      { id: 'integral', tex: '\\int_{-2}^{3} |f(x)|\\,dx', role: 'derived' },
      { id: 'equals', tex: '=' }, above, { id: 'sign', tex: '+' }, below,
      { id: 'value-equals', tex: '=' }, { id: 'value', tex: '\\frac{57}{16}', role: 'derived' },
    ] },
  ],
  draw({ ctx, width, height, time, palette }) {
    const left = 25;
    const right = width - 25;
    const axis = height * 0.68;
    const sx = (x: number) => left + (x + 2) / 5 * (right - left);
    const sy = (y: number) => axis - y * height * 0.125;
    const flipped = progress(time, 12.1, 14.5);
    const reflecting = time > 12.1 && time < 14.5;
    const area = progress(time, 6.7, 9);
    const reveal = progress(time, 0.7, 3);
    const refinement = Math.floor(3 * progress(time, 3.5, 6));
    const panels = partitions[refinement]!;
    const sample = panels[1]!;
    const sampleTop = sy(sample.heights[0]);
    const sampleAlpha = 1 - area;

    text(ctx, time < 3 ? 'One left-endpoint panel' : time < 9 ? panels.length + ' left-endpoint panels' : reflecting ? 'Absolute value' : time < 14.5 ? 'Signed accumulation' : 'Geometric area',
      left, 19, palette.ink, { size: 13 });
    if (reflecting) {
      text(ctx, 'Reflecting…', right, 19, palette.caution, { size: 13, align: 'right' });
    } else {
      text(ctx, flipped === 1 ? '|f(x)|' : 'f(x)', right, 19, palette.ink, { size: 14, align: 'right', math: true });
    }
    for (const [x, label] of [[-2, '−2'], [0, '0'], [2, '2'], [3, '3']] as const) {
      line(ctx, sx(x), 34, sx(x), height * 0.86, palette.grid);
      text(ctx, label, sx(x), height - 19, palette.muted, { size: 12, align: 'center' });
    }

    panels.forEach(({ x0, x1, heights }, index) => {
      const [value] = heights;
      if (value === 0 || (index !== 1 && index >= Math.ceil(reveal * panels.length))) return;
      const color = value > 0 ? palette.y : palette.caution;
      ctx.globalAlpha = sampleAlpha * (index === 1 && time < 3 ? 0.34 : 0.25 * reveal);
      ctx.fillStyle = color;
      ctx.fillRect(sx(x0), axis, sx(x1) - sx(x0), sy(value) - axis);
      ctx.globalAlpha = sampleAlpha * (index === 1 && time < 3 ? 1 : 0.55 * reveal);
      ctx.strokeStyle = color;
      ctx.lineWidth = 1;
      ctx.strokeRect(sx(x0), axis, sx(x1) - sx(x0), sy(value) - axis);
    });
    ctx.globalAlpha = 1;

    for (const [start, end, color] of [[-2, 0, palette.y], [0, 2, palette.caution], [2, 3, palette.y]] as const) {
      const factor = start === 0 ? 1 - 2 * flipped : 1;
      ctx.beginPath();
      ctx.moveTo(sx(start), axis);
      for (let i = 0; i <= 64; i++) {
        const x = start + (end - start) * i / 64;
        ctx.lineTo(sx(x), sy(f(x) * factor));
      }
      ctx.lineTo(sx(end), axis);
      ctx.closePath();
      ctx.globalAlpha = 0.29 * area;
      ctx.fillStyle = color;
      ctx.fill();

      ctx.beginPath();
      for (let i = 0; i <= 64; i++) {
        const x = start + (end - start) * i / 64;
        const y = sy(f(x) * factor);
        if (i === 0) ctx.moveTo(sx(x), y);
        else ctx.lineTo(sx(x), y);
      }
      ctx.globalAlpha = 1;
      ctx.strokeStyle = time >= 9 ? color : palette.ink;
      ctx.lineWidth = 2.4;
      ctx.stroke();
    }
    line(ctx, left, axis, right, axis, palette.axis);
    text(ctx, 'x', right + 9, axis, palette.muted, { size: 13, math: true });

    if (time < 9) {
      ctx.globalAlpha = sampleAlpha;
      line(ctx, sx(sample.x0), sampleTop, sx(sample.x0), axis, palette.primary, 2);
      dot(ctx, sx(sample.x0), sampleTop, 4, palette.primary);
      const mark = axis + 9;
      line(ctx, sx(sample.x0), mark, sx(sample.x1), mark, palette.x, 2);
      line(ctx, sx(sample.x0), mark - 3, sx(sample.x0), mark + 3, palette.x);
      line(ctx, sx(sample.x1), mark - 3, sx(sample.x1), mark + 3, palette.x);
      if (time < 3) {
        text(ctx, 'f(ξᵢ)', sx(sample.x0) + 10, (sampleTop + axis) / 2, palette.primary, { size: 14, math: true });
        text(ctx, 'Δx', (sx(sample.x0) + sx(sample.x1)) / 2, mark + 12, palette.x, { size: 14, align: 'center', math: true });
      }
      ctx.globalAlpha = 1;
    }

    if (time >= 11.5) {
      text(ctx, '41/16 above', left, 42, palette.y, { size: 12 });
      if (!reflecting) text(ctx, flipped === 1 ? '16/16 reflected' : '16/16 below', right, 42, palette.caution, { size: 12, align: 'right' });
    }
  },
};

export default scene;
