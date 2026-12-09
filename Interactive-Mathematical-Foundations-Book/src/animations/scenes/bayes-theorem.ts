import { deriveBayes } from '../../math/probability/bayes';
import { BAYES_CANONICAL } from '../../lessons/probability/bayes-lesson';
import { toNumber } from '../../math/quantity/rational';
import { line, progress, text } from '../drawing';
import type { Scene } from '../types';

const { prior, sensitivity, falsePositive, evidence } = BAYES_CANONICAL;
const model = deriveBayes(prior, sensitivity, falsePositive, evidence);
const [defectiveFlag, defectiveNoFlag, otherFlag, otherNoFlag] = model.cells.map(toNumber) as [number, number, number, number];
const retained = toNumber(model.evidence);

const allDefective = { id: 'defective', tex: 'P(A)', role: 'x' } as const;
const defectiveFlags = { id: 'defective-flags', tex: String.raw`P(A\cap E)`, role: 'x' } as const;
const otherFlags = { id: 'other-flags', tex: String.raw`P(\bar A\cap E)`, role: 'y' } as const;
const allFlags = { id: 'flagged', tex: 'P(E)' };
const posterior = { id: 'posterior', tex: String.raw`P(A\mid E)`, role: 'derived' } as const;
const equals = { id: 'equals', tex: '=' };
const extraEquals = { id: 'extra-equals', tex: '=' };
const multiply = { id: 'multiply', tex: String.raw`\cdot` };
const numerator = { ...defectiveFlags, tex: String.raw`\tfrac{90}{10{,}000}` };
const denominator = { ...allFlags, tex: String.raw`\tfrac{585}{10{,}000}` };
const divide = { id: 'divide', tex: String.raw`\div` };

const scene: Scene = {
  duration: 13,
  checkpoints: [
    { at: 0, label: 'Count defectives first', note: 'In the expected population of 10,000, 100 items are defective. The prior uses all 10,000 as its denominator.', terms: [allDefective, equals, { id: 'prior-count', tex: String.raw`\tfrac{100}{10{,}000}`, role: 'x' }] },
    { at: 2, label: 'Multiply within the blue group', note: 'Ninety percent of the 100 defectives flag. Multiplying the blue share by its flag rate gives the numerator, still measured against the whole population.', terms: [defectiveFlags, equals, allDefective, multiply, { id: 'sensitivity', tex: String.raw`P(E\mid A)`, role: 'x' }, extraEquals, { ...numerator, id: 'blue-share' }] },
    { at: 4, label: 'Add both flagged groups', note: 'There are 90 expected blue flags and 495 expected green flags. Add their shares of the original population to find the complete evidence probability.', terms: [allFlags, equals, defectiveFlags, { id: 'plus', tex: '+' }, otherFlags, extraEquals, { ...denominator, id: 'total-share' }] },
    { at: 8, label: 'Change the reference total', note: 'Zoom to all flags. Divide the blue flagged share by the share of all flags so the retained group is the new whole.', terms: [posterior, equals, defectiveFlags, divide, allFlags] },
    { at: 9.5, label: 'Substitute the two shares', note: 'Both shares are measured out of 10,000. Dividing by the flagged share multiplies by its reciprocal.', terms: [posterior, equals, numerator, multiply, { ...denominator, tex: String.raw`\tfrac{10{,}000}{585}` }] },
    { at: 11, label: 'Remove the old reference total', note: 'The old total divides the first factor and multiplies the second. Its net factor is one. The blue flags are now 90 out of 585.', terms: [posterior, equals, { ...numerator, tex: String.raw`\tfrac{90}{585}` }, multiply, { ...denominator, tex: String.raw`\tfrac{10{,}000}{10{,}000}`, cancel: true }] },
    { at: 12, label: 'Read the posterior', note: 'The blue portion is 90 of the 585 flagged items. Reduce the fraction to 2/13.', terms: [posterior, equals, { ...numerator, tex: String.raw`\tfrac{90}{585}` }, extraEquals, { id: 'posterior-value', tex: String.raw`\tfrac{2}{13}`, role: 'derived' }] },
  ],
  draw({ ctx, width, height, time, palette }) {
    const inset = 24;
    const barWidth = width - 2 * inset;
    const y = height / 2 - 20;
    const barHeight = 42;
    const focus = progress(time, 5, 8);
    const keep = progress(time, 2, 3.5);
    const scale = 1 / (1 + (retained - 1) * focus);
    const screenX = (mass: number) => inset + (mass - defectiveNoFlag * focus) * barWidth * scale;
    const normalized = time >= 8;
    const title = normalized ? 'Flagged items · new reference total'
      : time >= 5 ? 'Zooming in on flagged items'
      : time >= 2 ? 'Keep only the flagged items' : 'All items · original reference total';

    text(ctx, title, inset, y - 53, palette.ink, { size: 15 });
    const total = normalized ? '585 expected items = 100% of flags'
      : time >= 5 ? 'The same 585 flagged items' : '10,000 expected items = 100% of all items';
    text(ctx, total, inset, y - 28, palette.muted, { size: 12 });

    ctx.save();
    ctx.beginPath();
    ctx.rect(inset, y, barWidth, barHeight);
    ctx.clip();
    ctx.fillStyle = palette.grid;
    ctx.fillRect(inset, y, barWidth, barHeight);

    let left = 0;
    const cells = [
      { mass: defectiveNoFlag, color: palette.x, flagged: false },
      { mass: defectiveFlag, color: palette.x, flagged: true },
      { mass: otherFlag, color: palette.y, flagged: true },
      { mass: otherNoFlag, color: palette.y, flagged: false },
    ];
    for (const cell of cells) {
      ctx.globalAlpha = cell.flagged ? 1 : 1 - keep;
      ctx.fillStyle = cell.color;
      ctx.fillRect(screenX(left), y, cell.mass * barWidth * scale, barHeight);
      if (cell.flagged && time >= 2 && time < 4) {
        line(ctx, screenX(left), y, screenX(left), y + barHeight, palette.ink);
      }
      left += cell.mass;
    }
    ctx.restore();

    if (time >= 2 && time < 8) {
      const first = screenX(defectiveNoFlag);
      const last = screenX(defectiveNoFlag + retained);
      const bracketY = y + barHeight + 9;
      line(ctx, first, bracketY, last, bracketY, palette.ink, 1.5);
      line(ctx, first, bracketY - 5, first, bracketY, palette.ink, 1.5);
      line(ctx, last, bracketY - 5, last, bracketY, palette.ink, 1.5);
    }

    text(ctx, normalized ? '90 / 585 defective' : time >= 2 ? '90 defective flags' : '100 defective',
      inset, y + barHeight + 34, palette.x, { size: 13 });
    text(ctx, normalized ? '495 / 585 nondefective' : time >= 2 ? '495 nondefective flags' : '9,900 nondefective',
      inset, y + barHeight + 56, palette.y, { size: 13 });
  },
};

export default scene;
