import { applyRule } from '../../math/calculus/rules';
import { r } from '../../math/calculus/univariate';
import { line, progress, text } from '../drawing';
import type { Scene } from '../types';

const example = applyRule('product', r(1), r(1), r(1), r(1), r(1, 2));
const { u, v, du, dv } = example;
const full = example.increment!;
const widthStrip = { id: 'width-strip', tex: 'v\\,\\Delta u', role: 'x' } as const;
const heightStrip = { id: 'height-strip', tex: 'u\\,\\Delta v', role: 'y' } as const;
const corner = { id: 'corner', tex: '\\Delta u\\,\\Delta v', role: 'caution' } as const;
const total = { id: 'total', tex: '\\Delta(uv)', role: 'derived' } as const;
const equals = { id: 'equals', tex: '=' };
const plusHeight = { id: 'plus-height', tex: '+' };
const plusCorner = { id: 'plus-corner', tex: '+' };

const scene: Scene = {
  duration: 13,
  checkpoints: [
    { at: 0, label: 'Base rectangle', note: 'At x = 1, the chapter’s factors u = x + 1 and v = x² + 1 both equal 2. Their product is the area of this rectangle.', terms: [
      { ...total, tex: 'uv' }, equals, { id: 'base-area', tex: '4', role: 'derived' },
    ] },
    { at: 2, label: 'Grow the width', note: 'A half-step in x increases u by 1/2. First isolate that change: the right strip has width Δu and the old height v.', terms: [
      { id: 'right-area', tex: '\\text{Right strip}' }, equals, widthStrip,
    ] },
    { at: 4, label: 'Add the top and corner', note: 'Now grow the height by Δv = 5/4. The top strip spans the old width u; the corner sits where both sides grew.', terms: [
      total, equals, widthStrip, plusHeight, heightStrip, plusCorner, corner,
    ] },
    { at: 6, label: 'Divide by the step', note: 'Divide every area by the same Δx. The bars measure area gained per unit of input, on a common scale. The corner still contributes for this finite step.', terms: [
      { ...total, tex: '\\frac{\\Delta(uv)}{\\Delta x}' }, equals,
      { ...widthStrip, tex: 'v\\frac{\\Delta u}{\\Delta x}' }, plusHeight,
      { ...heightStrip, tex: 'u\\frac{\\Delta v}{\\Delta x}' }, plusCorner,
      { ...corner, tex: '\\Delta u\\frac{\\Delta v}{\\Delta x}' },
    ] },
    { at: 10, label: 'Shrink the step', note: 'As Δx tends to zero, the corner’s area per unit input tends to zero because Δu tends to zero and Δv/Δx stays bounded. The colored edges mark the strips whose rates tend to 2 and 4.', terms: [
      { ...total, tex: '(uv)^{\\prime}' }, equals,
      { ...widthStrip, tex: 'v u^{\\prime}' }, plusHeight,
      { ...heightStrip, tex: 'u v^{\\prime}' },
    ] },
  ],
  draw({ ctx, width, height, time, palette }) {
    const wide = width >= 480;
    const plotWidth = wide ? width * 0.53 : width;
    const plotHeight = wide ? height : height * 0.58;
    const scale = Math.min((plotWidth - 44) / full.u2.value, (plotHeight - 54) / full.v2.value);
    const left = (plotWidth - full.u2.value * scale) / 2;
    const base = (plotHeight + full.v2.value * scale) / 2 + 2;
    const shrink = 1 - progress(time, 6, 10);
    const step = shrink / 2;
    const changeU = du.value * step * progress(time, 0, 2);
    const changeV = (dv.value + step) * step * progress(time, 2, 4);

    function rectangle(x: number, y: number, w: number, h: number, color: string) {
      if (!w || !h) return;
      ctx.fillStyle = color;
      ctx.globalAlpha = 0.18;
      ctx.fillRect(left + x * scale, base - (y + h) * scale, w * scale, h * scale);
      ctx.globalAlpha = 1;
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.4;
      ctx.strokeRect(left + x * scale, base - (y + h) * scale, w * scale, h * scale);
    }

    rectangle(0, 0, u.value, v.value, palette.derived);
    rectangle(u.value, 0, changeU, v.value, palette.x);
    rectangle(0, v.value, u.value, changeV, palette.y);
    rectangle(u.value, v.value, changeU, changeV, palette.caution);
    if (time >= 10) {
      const right = left + u.value * scale;
      const top = base - v.value * scale;
      line(ctx, right, base, right, top, palette.x, 3);
      line(ctx, left, top, right, top, palette.y, 3);
    }
    text(ctx, 'uv', left + u.value * scale / 2, base - v.value * scale / 2, palette.derived, { align: 'center', math: true });
    text(ctx, 'u', left + u.value * scale / 2, base + 14, palette.ink, { align: 'center', math: true });
    text(ctx, 'v', left - 12, base - v.value * scale / 2, palette.ink, { align: 'center', math: true });

    const legendLeft = wide ? plotWidth + 4 : 20;
    const legendTop = wide ? height / 2 - 60 : plotHeight + 15;
    const heading = time >= 10 ? 'Limiting rates' : time >= 6 ? 'Area per unit of input' : 'Added area';
    text(ctx, heading, legendLeft, legendTop, palette.ink, { size: 13 });
    const parts = [
      { label: 'Right strip', color: palette.x, value: v.value * changeU, rate: v.value * du.value },
      { label: 'Top strip', color: palette.y, value: u.value * changeV, rate: u.value * (dv.value + step) },
      { label: 'Corner', color: palette.caution, value: changeU * changeV, rate: du.value * step * (dv.value + step) },
    ];
    const trackLeft = legendLeft + 77;
    const trackRight = width - 49;
    for (const [index, { label, color, value, rate }] of parts.entries()) {
      const row = legendTop + 23 + index * (wide ? 30 : 21);
      const measured = time >= 6 ? rate : value;
      const end = trackLeft + (trackRight - trackLeft) * measured / (time >= 6 ? 5 : 2.5);
      text(ctx, label, legendLeft, row, color, { size: 12 });
      line(ctx, trackLeft, row, trackRight, row, palette.grid);
      if (measured > 0) line(ctx, trackLeft, row, end, row, color, 4);
      text(ctx, Number(measured.toFixed(3)).toString(), width - 16, row, color, { align: 'right', size: 12 });
    }
  },
};

export default scene;
