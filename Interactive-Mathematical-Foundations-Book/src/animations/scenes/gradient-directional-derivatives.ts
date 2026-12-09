import { arrow, dot, line, plane, progress, text } from '../drawing';
import type { Scene } from '../types';
import { gradient } from '../../math/calculus/bivariate';
import { SURFACES } from '../../math/calculus/surfaces';
import { r } from '../../math/calculus/univariate';
import { ONE, toNumber } from '../../math/quantity/rational';

const [gx, gy] = gradient(SURFACES.elliptic!.f, ONE, r(1, 2)).map(toNumber) as [number, number];
const magnitude = Math.hypot(gx, gy);
const heading = Math.atan2(gy, gx);

const workedHeading = Math.atan2(4, 3);
const rateTerm = { id: 'rate', tex: 'D_{\\mathbf u}f(p)', role: 'primary' } as const;
const equals = { id: 'equals', tex: '=' };
const resultEquals = { id: 'result-equals', tex: '=' };
const plus = { id: 'plus', tex: '+' };
const alongX = { id: 'x-change', role: 'x' } as const;
const alongY = { id: 'y-change', role: 'y' } as const;
const remainder = { id: 'remainder', role: 'caution' } as const;
const projection = { id: 'projection', role: 'derived' } as const;
const rateValue = { id: 'rate-value', role: 'derived' } as const;

const scene: Scene = {
  duration: 14,
  checkpoints: [
    {
      at: 0, label: 'Split the step',
      note: 'From p = (1, ½), walk a step h along the unit direction (3/5, 4/5). The blue and green legs are the coordinate steps. Each leg contributes its step times the corresponding partial at p to the height change Δf.',
      terms: [
        { ...rateTerm, tex: '\\Delta f' }, equals,
        { ...alongX, tex: 'f_xhu_x' }, plus, { ...alongY, tex: 'f_yhu_y' },
        { id: 'add-remainder', tex: '+' }, { ...remainder, tex: 'O(h^2)' },
      ],
    },
    {
      at: 2, label: 'Divide by h',
      note: 'Divide the height change by h. Each h in the linear contributions cancels, leaving the components of the unit direction. The remaining error is of order h and tends to zero.',
      terms: [
        { ...rateTerm, tex: '\\frac{\\Delta f}{h}' }, equals,
        { ...alongX, tex: 'f_xu_x' }, plus, { ...alongY, tex: 'f_yu_y' },
        { id: 'add-remainder', tex: '+' }, { ...remainder, tex: 'O(h)', cancel: true },
      ],
    },
    {
      at: 4, label: 'Find the rate',
      note: 'In the limit h → 0, only the linear contributions remain. The valley’s partials are 1 and 2, so the two unit-direction components contribute 3/5 and 8/5.',
      terms: [
        rateTerm, equals, { ...alongX, tex: '1\\cdot\\tfrac35' }, plus, { ...alongY, tex: '2\\cdot\\tfrac45' },
        resultEquals, { ...rateValue, tex: '\\tfrac{11}{5}' },
      ],
    },
    {
      at: 6, label: 'Project the gradient',
      note: 'The sum of the two contributions is the dot product. Drop a perpendicular from the orange gradient to the line of travel. The violet projection has signed length 11/5 in this direction.',
      terms: [
        rateTerm, equals, { id: 'dot-product', tex: '\\nabla f(p)\\cdot\\mathbf u' },
        resultEquals, { ...projection, tex: '\\sqrt5\\cos\\theta' },
      ],
    },
    {
      at: 8, label: 'Along the gradient',
      note: 'The unit direction now points along the orange gradient. The violet projection reaches the gradient tip and gives the steepest uphill rate, square root of 5.',
      terms: [
        rateTerm, equals, { ...projection, tex: '\\sqrt5\\cos 0' },
        resultEquals, { ...rateValue, tex: '\\sqrt5' },
      ],
    },
    {
      at: 10, label: 'Across the gradient',
      note: 'The direction is perpendicular to the gradient and tangent to the level curve at this point. The projection lands at the origin and the rate is zero.',
      terms: [
        rateTerm, equals, { ...projection, tex: '\\sqrt5\\cos(\\pi/2)' },
        resultEquals, { ...rateValue, tex: '0' },
      ],
    },
    {
      at: 12, label: 'Against the gradient',
      note: 'The projection points against the walking direction. The rate is negative square root of 5, the steepest downhill rate.',
      terms: [
        rateTerm, equals, { ...projection, tex: '\\sqrt5\\cos\\pi' },
        resultEquals, { ...rateValue, tex: '-\\sqrt5' },
      ],
    },
  ],
  draw(frame) {
    const { ctx, width, height, time, palette } = frame;
    const angle = workedHeading + (heading - workedHeading) * progress(time, 6.6, 8)
      + (Math.PI / 2) * (progress(time, 8.6, 10) + progress(time, 10.6, 12));
    const ux = Math.cos(angle);
    const uy = Math.sin(angle);
    const rate = gx * ux + gy * uy;
    const { point } = plane({ ...frame, height: height - 64 }, -2.72, 2.72, -2.72, 2.72);
    const origin = point(0, 0);
    const foot = point(rate * ux, rate * uy);
    const tip = point(gx, gy);

    line(ctx, ...point(-2.55 * ux, -2.55 * uy), ...point(2.55 * ux, 2.55 * uy), palette.axis, 1.4);
    text(ctx, '∇f', tip[0] + 8, tip[1] - 8, palette.primary, { size: 14, math: true });

    const rail = height - 26;
    const left = 25;
    const right = width - 25;
    const middle = width / 2;
    if (time < 6) {
      arrow(ctx, ...origin, ...tip, palette.primary, 2.4);
      const unitStep = time >= 4;
      const h = unitStep ? 1 : 2 ** (-progress(time, 0.65, 4));
      const elbow = point(h * ux, 0);
      const stepTip = point(h * ux, h * uy);
      arrow(ctx, ...origin, ...elbow, palette.x, 2.6);
      arrow(ctx, ...elbow, ...stepTip, palette.y, 2.6);
      dot(ctx, ...stepTip, 3.6, palette.x);
      dot(ctx, ...origin, 3.2, palette.primary);
      text(ctx, unitStep ? 'uₓ' : 'huₓ', (origin[0] + elbow[0]) / 2, elbow[1] + 16, palette.x, { align: 'center', size: 13, math: true });
      text(ctx, unitStep ? 'uᵧ' : 'huᵧ', elbow[0] + 7, (elbow[1] + stepTip[1]) / 2, palette.y, { size: 13, math: true });
      text(ctx, unitStep ? 'Unit direction (3/5, 4/5)' : 'Step length h = ' + h.toFixed(2), left, rail, palette.ink, { size: 13 });
      return;
    }

    line(ctx, ...origin, ...foot, palette.derived, 5);
    ctx.save();
    ctx.setLineDash([4, 4]);
    line(ctx, ...tip, ...foot, palette.derived, 1.7);
    ctx.restore();
    // Keep the gradient arrow visible where the projection lies directly under it.
    arrow(ctx, ...origin, ...tip, palette.primary, 2.4);
    const unitTip = point(ux, uy);
    arrow(ctx, ...origin, ...unitTip, palette.x, 2.6);
    dot(ctx, ...foot, 4.4, palette.derived);
    text(ctx, 'u', unitTip[0] - 9 * uy, unitTip[1] - 11 * ux, palette.x, { align: 'center', size: 14, math: true });

    const marker = middle + (rate / magnitude) * (right - left) / 2;
    text(ctx, 'Signed projection', left, rail - 21, palette.ink, { size: 13 });
    line(ctx, left, rail, right, rail, palette.axis);
    line(ctx, middle, rail, marker, rail, palette.derived, 3);
    for (const [x, label] of [[left, '−√5'], [middle, '0'], [right, '+√5']] as const) {
      line(ctx, x, rail - 4, x, rail + 4, palette.axis);
      text(ctx, label, x, rail + 16, palette.muted, { align: 'center', size: 12 });
    }
    dot(ctx, marker, rail, 4.6, palette.derived);
  },
};

export default scene;
