import { deriveBayes } from '../../math/probability/bayes';
import { BAYES_CANONICAL } from '../../lessons/probability/bayes-lesson';
import { toNumber } from '../../math/quantity/rational';
import { line, progress, text } from '../drawing';
import type { Scene } from '../types';

const { prior, sensitivity, falsePositive, evidence } = BAYES_CANONICAL;
const model = deriveBayes(prior, sensitivity, falsePositive, evidence);
const [defectiveFlag, defectiveNoFlag, otherFlag, otherNoFlag] = model.cells.map(toNumber) as [number, number, number, number];
const retained = toNumber(model.evidence);

const scene: Scene = {
  duration: 10,
  checkpoints: [
    { at: 0, label: 'All items', note: 'In the expected population of 10,000, 100 items are defective. The prior uses all 10,000 as its denominator.', tex: 'P(A)=100/10{,}000' },
    { at: 2, label: 'Keep flagged items', note: 'The flag keeps 90 defective items and 495 nondefective items in expectation. Together they occupy 585 of the original 10,000.', tex: 'P(E)=585/10{,}000' },
    { at: 8, label: 'Use the retained total', note: 'The same 90 defective flags are now measured against all 585 flags. Zooming preserves the ratio between the two retained groups.', tex: 'P(A\\mid E)=90/585=2/13' },
  ],
  draw({ ctx, width, height, time, palette }) {
    const inset = 24;
    const barWidth = width - 2 * inset;
    const y = height / 2 - 20;
    const barHeight = 42;
    const focus = progress(time, 4, 8);
    const keep = progress(time, 2, 3.5);
    const scale = 1 / (1 + (retained - 1) * focus);
    const screenX = (mass: number) => inset + (mass - defectiveNoFlag * focus) * barWidth * scale;
    const normalized = time >= 8;
    const title = normalized ? 'Flagged items · new reference total'
      : time >= 4 ? 'Zooming in on flagged items'
      : time >= 2 ? 'Keep only the flagged items' : 'All items · original reference total';

    text(ctx, title, inset, y - 53, palette.ink, { size: 15 });
    const total = normalized ? '585 expected items = 100% of flags'
      : time >= 4 ? 'The same 585 flagged items' : '10,000 expected items = 100% of all items';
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
