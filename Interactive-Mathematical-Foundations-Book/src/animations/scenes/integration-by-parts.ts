import { dot, line, progress, text } from '../drawing';
import type { Scene } from '../types';

const v = (u: number) => u * u;
const first = 0.46;
const product = { id: 'product', tex: '[uv]_a^b', role: 'derived' } as const;
const rightStrip = { id: 'right-strip', tex: "\\int_a^b v u'\\,dx", role: 'x' } as const;
const topStrip = { id: 'top-strip', tex: "\\int_a^b u v'\\,dx", role: 'y' } as const;

const scene: Scene = {
  duration: 18,
  checkpoints: [
    { at: 0, label: 'Start with a product', note: 'In this example u = x and v = x squared. Both sides grow from zero as x moves from 0 to 1. At every position their product is the area of the rectangle through that point.', terms: [
      { id: 'product', tex: 'uv', role: 'derived' }, { id: 'equals', tex: '=' }, { id: 'area', tex: 'x^3', role: 'derived' },
    ] },
    { at: 3, label: 'Grow both sides', note: 'Advancing x adds a blue strip on the right, a green strip across the top and a gold corner where both increments meet.', terms: [
      { id: 'product', tex: '\\Delta(uv)', role: 'derived' }, { id: 'equals', tex: '=' },
      { id: 'right-strip', tex: 'v\\,\\Delta u', role: 'x' }, { id: 'join', tex: '+' },
      { id: 'top-strip', tex: 'u\\,\\Delta v', role: 'y' }, { id: 'corner-plus', tex: '+' },
      { id: 'corner', tex: '\\Delta u\\,\\Delta v', role: 'caution' },
    ] },
    { at: 6, label: 'Read the growth rate', note: 'Divide by the change in x and let that change shrink. The corner is a product of two small increments, so its contribution to the rate tends to zero. The two strip rates remain.', terms: [
      { id: 'product', tex: "(uv)'", role: 'derived' }, { id: 'equals', tex: '=' },
      { id: 'right-strip', tex: "v u'", role: 'x' }, { id: 'join', tex: '+' },
      { id: 'top-strip', tex: "u v'", role: 'y' },
    ] },
    { at: 10, label: 'Accumulate the strips', note: 'Blue vertical strips sweep the part below the curve and green horizontal strips sweep the part above it. Integrating the product rule and applying the fundamental theorem adds the two areas to the endpoint product change.', terms: [
      product, { id: 'equals', tex: '=' }, rightStrip, { id: 'join', tex: '+' }, topStrip,
    ] },
    { at: 13, label: 'Isolate the green region', note: 'Subtract the blue integral from both sides, then read the equality with the green term on the left. The green area equals the change in rectangle area minus the blue area.', terms: [
      topStrip, { id: 'equals', tex: '=' }, product, { id: 'join', tex: '-' }, rightStrip,
    ] },
    { at: 16, label: 'Read the two areas', note: 'For u = x and v = x squared on [0, 1], the blue integral is the integral of x squared, or 1/3. The green integral is the integral of 2x squared, or 2/3: the rest of the unit square.', terms: [
      { id: 'top-strip', tex: '\\frac23', role: 'y' }, { id: 'equals', tex: '=' },
      { id: 'product', tex: '1', role: 'derived' }, { id: 'join', tex: '-' },
      { id: 'right-strip', tex: '\\frac13', role: 'x' },
    ] },
  ],
  draw({ ctx, width, height, time, palette }) {
    const grow = progress(time, 0.65, 3) * (1 - progress(time, 3.8, 6));
    const sweep = progress(time, 6.7, 10);
    const u = first + 0.33 * grow + (1 - first) * sweep;
    const side = Math.min(width - 76, height - 90);
    const left = (width - side) / 2;
    const bottom = (height + side) / 2 + 2;
    const px = (value: number) => left + side * value;
    const py = (value: number) => bottom - side * value;
    const rect = (u0: number, v0: number, u1: number, v1: number, color: string, alpha: number) => {
      ctx.fillStyle = color;
      ctx.globalAlpha = alpha;
      ctx.fillRect(px(u0), py(v1), px(u1) - px(u0), py(v0) - py(v1));
      ctx.globalAlpha = 1;
    };

    text(ctx, 'u = x,  v = x²', width / 2, 19, palette.ink, { align: 'center', size: 15, math: true });
    line(ctx, px(0), py(0), px(1) + 10, py(0), palette.axis);
    line(ctx, px(0), py(0), px(0), py(1) - 9, palette.axis);
    text(ctx, 'u', px(1) + 14, py(0), palette.muted, { size: 14, math: true });
    text(ctx, 'v', px(0), py(1) - 18, palette.muted, { align: 'center', size: 14, math: true });
    text(ctx, '0', px(0) - 8, py(0) + 10, palette.muted, { align: 'right', size: 12 });
    text(ctx, '1', px(1), py(0) + 12, palette.muted, { align: 'center', size: 12 });
    text(ctx, '1', px(0) - 8, py(1), palette.muted, { align: 'right', size: 12 });

    if (time <= 6.7) {
      rect(0, 0, first, v(first), palette.derived, 0.22);
      rect(first, 0, u, v(first), palette.x, 0.31);
      rect(0, v(first), first, v(u), palette.y, 0.31);
      rect(first, v(first), u, v(u), palette.caution, 0.38);
      line(ctx, px(0), py(v(first)), px(u), py(v(first)), palette.derived);
      line(ctx, px(first), py(0), px(first), py(v(u)), palette.derived);
    } else {
      rect(0, 0, u, v(u), palette.y, 0.30);
      ctx.beginPath();
      ctx.moveTo(px(0), py(0));
      for (let i = 1; i <= 64; i++) {
        const sample = u * i / 64;
        ctx.lineTo(px(sample), py(v(sample)));
      }
      ctx.lineTo(px(u), py(0));
      ctx.closePath();
      ctx.fillStyle = palette.surface;
      ctx.fill();
      ctx.fillStyle = palette.x;
      ctx.globalAlpha = time >= 13 && time < 16 ? 0.21 : 0.32;
      ctx.fill();
      ctx.globalAlpha = 1;
      if (time >= 10) {
        text(ctx, time >= 16 ? '1/3' : '∫ v du', px(0.82), py(0.22), palette.x, { align: 'center', size: 16, math: true });
        text(ctx, time >= 16 ? '2/3' : '∫ u dv', px(0.35), py(0.67), palette.y, { align: 'center', size: 16, math: true });
      }
    }

    line(ctx, px(0), py(v(u)), px(u), py(v(u)), palette.derived, 1.5);
    line(ctx, px(u), py(0), px(u), py(v(u)), palette.derived, 1.5);
    ctx.beginPath();
    ctx.moveTo(px(0), py(0));
    for (let i = 1; i <= 64; i++) {
      const sample = i / 64;
      ctx.lineTo(px(sample), py(v(sample)));
    }
    ctx.lineWidth = 2;
    ctx.strokeStyle = palette.ink;
    ctx.stroke();
    dot(ctx, px(u), py(v(u)), 4.5, palette.derived);

    if (time >= 0.65 && time < 6) {
      text(ctx, 'v Δu', left, height - 16, palette.x, { size: 14, math: true });
      text(ctx, 'u Δv', width / 2, height - 16, palette.y, { align: 'center', size: 14, math: true });
      text(ctx, 'Δu Δv', px(1), height - 16, palette.caution, { align: 'right', size: 14, math: true });
    } else if (time >= 6 && time < 10) {
      text(ctx, 'v u′', left, height - 16, palette.x, { size: 14, math: true });
      text(ctx, 'u v′', px(1), height - 16, palette.y, { align: 'right', size: 14, math: true });
    }
  },
};

export default scene;
