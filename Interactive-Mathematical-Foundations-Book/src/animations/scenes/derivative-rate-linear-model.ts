import { arrow, dot, line, plane, progress, text } from '../drawing';
import type { Checkpoint, Scene } from '../types';
import { cubic } from '../../math/calculus/catalog';
import { evalPolyNumber } from '../../math/calculus/polynomial';
import { ONE } from '../../math/quantity/rational';

const position = (t: number) => evalPolyNumber(cubic.poly!, t);
const velocity = cubic.slope(ONE).value!;
const predict = (h: number) => position(1) + velocity * h;

const equals = { id: 'equals', tex: '=' };
const prediction = { id: 'prediction', tex: 'L(h)', role: 'derived' } as const;
const value = { id: 'value', tex: 's(1+h)' };
const residual = { id: 'residual', tex: 'e(h)', role: 'caution' } as const;
const heightAndRate: NonNullable<Checkpoint['terms']> = [
  { id: 'initial-sign', tex: '-' },
  { id: 'initial', tex: '\\frac56', role: 'primary' },
  { id: 'velocity-sign', tex: '-' },
  { id: 'velocity', tex: '\\frac h2', role: 'derived' },
];
const square = { id: 'square', tex: '\\frac{h^2}2', role: 'y' } as const;
const cube = { id: 'cube', tex: '\\frac{h^3}6', role: 'caution' } as const;
const addSquare = { id: 'add-square', tex: '+' };
const addCube = { id: 'add-cube', tex: '+' };

const scene: Scene = {
  duration: 18,
  checkpoints: [
    {
      at: 0,
      label: 'Predict position',
      note: 'At time 1 second, the orange point is the initial position. The dashed violet tangent continues with the instantaneous velocity s′(1) = −1/2 metres per second. The blue arrow is the elapsed time h.',
      terms: [prediction, equals,
        { id: 'initial', tex: 's(1)', role: 'primary' },
        { id: 'velocity-sign', tex: '+' },
        { id: 'velocity', tex: "s'(1)h", role: 'derived' }],
    },
    {
      at: 2.5,
      label: 'Use the rate',
      note: 'Start at position −5/6 metre. One second at velocity −1/2 metre per second gives the violet prediction L(1) = −4/3 metres.',
      terms: [prediction, equals, ...heightAndRate],
    },
    {
      at: 5,
      label: 'Expand position',
      note: 'The exact Taylor expansion of this cubic stops at h³. At h = 1 second, add the green quadratic rise of 1/2 metre and then the amber cubic rise of 1/6 metre to reach the true position on the black curve.',
      terms: [value, equals, ...heightAndRate, addSquare, square, addCube, cube],
    },
    {
      at: 6.5,
      label: 'Match the derivatives',
      note: 'Differentiate a polynomial in h k times and set h to zero. This selects k! times its hᵏ coefficient, so matching the kth derivative of s at 1 requires dividing by k!. The green and amber terms match the second and third derivatives.',
      terms: [
        value, equals,
        { id: 'initial', tex: 's(1)', role: 'primary' },
        { id: 'velocity-sign', tex: '+' },
        { id: 'velocity', tex: "s'(1)h", role: 'derived' },
        addSquare, { ...square, tex: "\\tfrac{s''(1)}{2!}h^2" },
        addCube, { ...cube, tex: "\\tfrac{s'''(1)}{3!}h^3" },
      ],
    },
    {
      at: 8,
      label: 'Group L(h)',
      note: 'The constant and linear terms together are the violet prediction L(h). The green and amber segments stack from that prediction up to the true position.',
      terms: [value, equals, prediction, addSquare, square, addCube, cube],
    },
    {
      at: 10,
      label: 'Subtract L(h)',
      note: 'To find the vertical error, subtract L(h) from the true position. The two violet copies of L(h), one added and one subtracted, cancel.',
      terms: [residual, equals, { ...prediction, cancel: true }, addSquare, square, addCube, cube,
        { id: 'subtract-model', tex: '-' }, { ...prediction, id: 'subtracted-model', cancel: true }],
    },
    {
      at: 12,
      label: 'Halve h',
      note: 'At h = 1/2 second, the quadratic contribution is one quarter of its original height and the cubic contribution is one eighth. Their sum gives an error of 7/48 metre.',
      terms: [residual, equals, square, addCube, cube],
    },
    {
      at: 16,
      label: 'Scale by h²',
      note: 'At h = 1/4 second, the error is only 13/384 metre. The strip now shows the error divided by h². Its green part stays at 1/2, and the amber part h/6 tends to zero as h shrinks.',
      terms: [
        { ...residual, tex: '\\frac{e(h)}{h^2}' }, equals,
        { ...square, tex: '\\frac12' }, addCube, { ...cube, tex: '\\frac h6' },
      ],
    },
  ],
  draw(frame) {
    const { ctx, width, height, time, palette } = frame;
    const h = 2 ** (-progress(time, 10.5, 12) - progress(time, 12.8, 16));
    const quadratic = h ** 2 / 2;
    const cubicRise = h ** 3 / 6;
    const { point } = plane({ ...frame, height: height - 60 }, 0.15, 2.22, -1.55, 0.2);
    const anchor = point(1, position(1));
    const predicted = point(1 + h, predict(h));
    const afterSquare = point(1 + h, predict(h) + quadratic);
    const actual = point(1 + h, position(1 + h));

    line(ctx, ...point(0.15, 0), ...point(2.22, 0), palette.axis);
    text(ctx, 't', ...point(2.22, 0.1), palette.muted, { align: 'right', size: 12 });
    ctx.beginPath();
    for (let i = 0; i <= 80; i++) {
      const t = 0.15 + i / 40;
      const sample = point(t, position(t));
      if (i === 0) ctx.moveTo(...sample);
      else ctx.lineTo(...sample);
    }
    ctx.strokeStyle = palette.ink;
    ctx.lineWidth = 2;
    ctx.stroke();
    text(ctx, 's(t)', ...point(2.14, -0.5), palette.ink, { align: 'right', size: 14, math: true });

    ctx.save();
    ctx.setLineDash([6, 5]);
    line(ctx, ...point(0.2, predict(-0.8)), ...point(2.17, predict(1.17)), palette.derived, 2);
    ctx.restore();

    const guideY = predicted[1] + 19;
    line(ctx, anchor[0], anchor[1] + 5, anchor[0], guideY + 4, palette.axis);
    line(ctx, predicted[0], predicted[1] + 5, predicted[0], guideY + 4, palette.axis);
    arrow(ctx, anchor[0], guideY, predicted[0], guideY, palette.x);
    text(ctx, 'h', (anchor[0] + predicted[0]) / 2, guideY + 10, palette.x, { align: 'center', size: 13, math: true });
    text(ctx, 'h = ' + h.toFixed(3) + ' s', 20, 18, palette.x, { size: 12 });

    if (time >= 5) {
      line(ctx, ...predicted, ...afterSquare, palette.y, 3.5);
      line(ctx, ...afterSquare, ...actual, palette.caution, 3.5);
      dot(ctx, ...actual, 4, palette.ink);

      const normalized = time >= 16;
      const scale = (width - 40) / (normalized ? 2 * h ** 2 / 3 : 2 / 3);
      const barY = height - 25;
      const afterQuadratic = 20 + scale * quadratic;
      text(ctx, normalized ? 'Error divided by h²' : 'Vertical error', 20, barY - 15, palette.ink, { size: 12 });
      line(ctx, 20, barY, width - 20, barY, palette.axis);
      line(ctx, 20, barY, afterQuadratic, barY, palette.y, 5);
      line(ctx, afterQuadratic, barY, afterQuadratic + scale * cubicRise, barY, palette.caution, 5);
      text(ctx, 'Quadratic', 20, barY + 13, palette.y, { size: 12 });
      text(ctx, 'Cubic', 88, barY + 13, palette.caution, { size: 12 });
    }

    dot(ctx, ...anchor, 4.5, palette.primary);
    text(ctx, 's(1)', anchor[0] + 8, anchor[1] - 14, palette.primary, { size: 13, math: true });
    dot(ctx, ...predicted, 4, palette.derived);
    text(ctx, 'L(h)', predicted[0] + 9, predicted[1] + 19, palette.derived, { size: 13, math: true });
  },
};

export default scene;
