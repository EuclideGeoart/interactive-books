import { chain, INNER, OUTER } from '../../math/calculus/chain';
import { r } from '../../math/calculus/univariate';
import { arrow, dot, line, progress, text } from '../drawing';
import type { Scene } from '../types';

const transfer = chain(INNER.square!, OUTER.cube!, r(2), r(1, 2));
const baseU = { id: 'base-u', tex: '1', role: 'x' } as const;
const dx = { id: 'dx', tex: 'dx', role: 'primary' } as const;
const du = { id: 'du', tex: 'du', role: 'x' } as const;
const dy = { id: 'dy', tex: 'dy', role: 'y' } as const;
const innerSlope = { id: 'inner-slope', tex: '2', role: 'x' } as const;
const outerSlope = { id: 'outer-slope', tex: "f'\\mathopen{(}", role: 'y' } as const;
const outerClose = { id: 'outer-close', tex: '\\mathclose{)}', role: 'y' } as const;
const equals = { id: 'equals', tex: '=' };
const timesOuter = { id: 'times-outer', tex: '\\cdot' };
const timesInner = { id: 'times-inner', tex: '\\cdot' };

const scene: Scene = {
  duration: 15,
  checkpoints: [
    { at: 0, label: 'Find u', note: 'At x = 2, the inner function g(x) = x²/2 − 1 gives u = 1. The input bar is dx = 1/2 for the linear model.', terms: [
      { id: 'u', tex: 'u', role: 'x' }, equals, { id: 'inner-value', tex: 'g(2)', role: 'x' },
      { id: 'evaluates-to', tex: '=' }, baseU,
    ] },
    { at: 2, label: 'Compose the functions', note: 'Feed the same u = 1 into f(u) = u³/4. The base output is y = 1/4. The bars below the base values measure changes.', terms: [
      { id: 'y', tex: 'y', role: 'y' }, equals, { id: 'composed-value', tex: 'f(g(2))', role: 'y' },
      { id: 'substitutes-to', tex: '=' }, { id: 'outer-value', tex: 'f\\mathopen{(}', role: 'y' },
      baseU, outerClose, { id: 'evaluates-to', tex: '=' }, { id: 'base-y', tex: '\\frac14', role: 'y' },
    ] },
    { at: 4, label: 'Scale dx', note: 'The tangent slope g′(2) is 2. Multiply dx by 2 to build the blue bar for the intermediate differential du.', terms: [
      du, equals, innerSlope, timesInner, dx,
    ] },
    { at: 6, label: 'Scale du', note: 'The outer tangent uses the base value u = 1. It scales the blue differential du to make the green differential dy.', terms: [
      dy, equals, outerSlope, baseU, outerClose, timesOuter, du,
    ] },
    { at: 8, label: 'Substitute for du', note: 'Replace du with its inner-stage expression, 2 times dx. Follow the input through both arrows to the output.', terms: [
      dy, equals, outerSlope, baseU, outerClose, timesOuter, innerSlope, timesInner, dx,
    ] },
    { at: 10, label: 'Evaluate f′(1)', note: 'At u = 1, the outer derivative f′(1) is 3/4. Both factors are now numbers. For dx = 1/2, the linear output dy is 3/4.', terms: [
      dy, equals, { ...outerSlope, tex: '\\frac34' }, timesOuter, innerSlope, timesInner, dx,
    ] },
    { at: 12, label: 'Read the slope', note: 'The two slopes multiply to 3/2. Comparing the green and orange bars gives that same ratio. These bars show first-order changes at x = 2.', terms: [
      { ...dy, tex: '\\frac{dy}{dx}' }, equals,
      { ...outerSlope, tex: '\\frac34' }, timesOuter, innerSlope,
      { id: 'evaluates-to', tex: '=' }, { id: 'composite-slope', tex: '\\frac32', role: 'derived' },
    ] },
  ],
  draw({ ctx, width, height, time, palette }) {
    const left = 20;
    const edge = width - 18;
    const scale = width - 112;
    const rows = [
      { y: height * 0.26, base: 'x = 2', label: 'dx = ½', length: 0.5, color: palette.primary, baseOpacity: 1, opacity: 1 },
      { y: height * 0.51, base: 'u = 1', label: 'du = 1', length: transfer.duLinear.value, color: palette.x, baseOpacity: 1, opacity: progress(time, 2, 4) },
      { y: height * 0.76, base: 'y = ¼', label: 'dy = ¾', length: transfer.dyLinear.value, color: palette.y, baseOpacity: progress(time, 0, 2), opacity: progress(time, 4, 6) },
    ];
    text(ctx, 'First-order changes on one scale', left, 20, palette.ink, { size: 13 });
    line(ctx, left, rows[0]!.y, left, rows[2]!.y, palette.axis);
    for (const { y, base, label, length, color, baseOpacity, opacity } of rows) {
      line(ctx, left, y, left + scale, y, palette.grid);
      ctx.globalAlpha = baseOpacity;
      text(ctx, base, left, y - 17, color, { size: 13 });
      ctx.globalAlpha = opacity;
      const end = left + scale * length * opacity;
      line(ctx, left, y, end, y, color, 5);
      dot(ctx, end, y, 4, color);
      text(ctx, label, end + 9, y, color, { size: 12 });
      ctx.globalAlpha = 1;
    }

    const evaluating = time >= 10;
    const steps = [
      { upper: rows[0]!, lower: rows[1]!, forward: 'g(x)', linear: '× 2', forwardOpacity: 1 },
      { upper: rows[1]!, lower: rows[2]!, forward: 'f(u)', linear: evaluating ? '× ¾' : '× f′(1)', forwardOpacity: rows[2]!.baseOpacity },
    ];
    for (const { upper, lower, forward, linear, forwardOpacity } of steps) {
      const y = (upper.y + lower.y) / 2 - 3;
      const label = time < 3 ? forward : linear;
      ctx.globalAlpha = time < 3 ? forwardOpacity * (1 - progress(time, 2, 3)) : lower.opacity;
      arrow(ctx, edge, y - 14, edge, y + 9, lower.color, 1.6);
      text(ctx, label, edge - 10, y, lower.color, { align: 'right', size: 13 });
      ctx.globalAlpha = 1;
    }
    if (time >= 8) {
      const label = time >= 12 ? 'Composite slope  ·  3/2' : 'Follow both stages from dx to dy';
      text(ctx, label, left, height - 23, palette.derived, { size: 13 });
    }
  },
};

export default scene;
