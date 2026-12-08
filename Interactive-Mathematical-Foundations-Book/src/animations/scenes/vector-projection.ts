import { dot, line, plane, progress, text } from '../drawing';
import type { Scene } from '../types';

const distance = { id: 'total', tex: String.raw`\|\mathbf v-t\mathbf u\|^2`, role: 'caution' } as const;
const perpendicular = { id: 'perpendicular', tex: String.raw`\|\mathbf v-\mathbf u\|^2`, role: 'derived' } as const;
const parallel = { id: 'parallel', tex: String.raw`\|(1-t)\mathbf u\|^2`, role: 'x' } as const;
const plus = { id: 'plus', tex: '+' };
const equals = { id: 'equals', tex: '=' };

const scene: Scene = {
  duration: 11,
  checkpoints: [
    { at: 0, label: 'Split the squared distance', note: 'The violet leg from the foot to v is fixed. The blue leg from the trial point t u to the foot slides along the line. The right angle lets their squares add to the squared gap.', terms: [distance, equals, perpendicular, plus, parallel] },
    { at: 3, label: 'Substitute the two lengths', note: 'The fixed leg has squared length 5. The moving leg is a multiple of u, whose squared length is also 5. Only the blue term depends on t.', terms: [{ ...distance, tex: 'E(t)' }, equals, { ...perpendicular, tex: '5' }, plus, { ...parallel, tex: '5(1-t)^2' }] },
    { at: 4.5, label: 'Make the penalty zero', note: 'At t = 1 the trial point reaches the foot. The whole blue term is zero and can leave the equation.', terms: [{ ...distance, tex: 'E(1)' }, equals, { ...perpendicular, tex: '5' }, plus, { ...parallel, tex: '0', cancel: true }] },
    { at: 6, label: 'Read the minimum', note: 'The squared perpendicular distance remains. Any other point adds a positive squared penalty.', terms: [{ ...distance, tex: 'E(1)' }, equals, { ...perpendicular, tex: '5' }] },
    { at: 9, label: 'Compare the other side', note: 'The along-line leg now points the opposite way and has its original length. Squaring gives the same penalty at equal distances from the foot.', terms: [{ ...distance, tex: 'E(2)' }, equals, { ...perpendicular, tex: '5' }, plus, { ...parallel, tex: '5' }, { id: 'extra-equals', tex: '=' }, { id: 'substituted-total', tex: '10', role: 'caution' }] },
  ],
  draw(frame) {
    const { ctx, palette, time } = frame;
    const { point } = plane(frame, -0.9, 5, -0.85, 3.85);
    // The worked example has u = (2,1), v = (1,3), and projection p = u.
    const t = progress(time, 1, 4.5) + progress(time, 6.5, 9);
    const candidate = point(2 * t, t);
    const foot = point(2, 1);
    const target = point(1, 3);

    line(ctx, ...point(-0.65, -0.325), ...point(4.65, 2.325), palette.axis);
    line(ctx, ...foot, ...target, palette.derived, 2.5);
    line(ctx, ...candidate, ...foot, palette.x, 3);
    ctx.save();
    ctx.setLineDash([5, 4]);
    line(ctx, ...candidate, ...target, palette.caution, 2);
    ctx.restore();

    const side = t < 1 ? -1 : 1;
    const along = point(2 + side * 0.32, 1 + side * 0.16);
    const corner = point(2 + side * 0.32 - 0.16, 1 + side * 0.16 + 0.32);
    const up = point(2 - 0.16, 1 + 0.32);
    line(ctx, ...along, ...corner, palette.derived);
    line(ctx, ...corner, ...up, palette.derived);
    dot(ctx, ...target, 4.5, palette.ink);
    dot(ctx, ...candidate, 4.5, palette.x);
    dot(ctx, ...foot, 3, palette.primary);
    text(ctx, 'v', target[0] - 10, target[1] - 11, palette.ink, { align: 'right', math: true });
    text(ctx, 'Projection', foot[0], foot[1] + 20, palette.primary, { align: 'center', size: 13 });
    if (Math.abs(t - 1) >= 0.4) {
      text(ctx, 'tu', candidate[0] + 4, candidate[1] + 19, palette.x, { math: true });
    }

    const extra = 5 * (t - 1) ** 2;
    const score = 'Squared distance ' + (Number.isInteger(extra) ? '= ' : '≈ ') + (5 + extra).toFixed(2);
    text(ctx, score, frame.width / 2, point(0, -0.5)[1], palette.ink, { align: 'center' });
  },
};

export default scene;
