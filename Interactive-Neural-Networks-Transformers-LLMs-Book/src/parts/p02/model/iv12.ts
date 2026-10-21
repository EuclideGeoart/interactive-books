import { finite, tensor, unavailable, type NumericalResult } from '../../../platform/numerics';
import { optimizerState, optimizerTrace } from './optimizer';

export const DEFAULT_IV12 = Object.freeze({ w: 0, eta: 1 / 4, batchSize: 2, order: 0, steps: 2 });

function samples(w: number) {
  return [1, 2].map((x, sample) => {
    const y = sample === 0 ? 1 : 0;
    const prediction = finite(w * x, 'sample prediction');
    const error = finite(prediction - y, 'sample error');
    return { prediction, error, loss: finite(finite(error * error, 'error square') / 2, 'sample loss'), gradient: finite(error * x, 'sample gradient') };
  });
}
function objective(w: number) {
  const rows = samples(w);
  return finite(finite(rows[0].loss + rows[1].loss, 'full loss sum') / 2, 'full dataset mean loss');
}

export function deriveIV12(state: Record<string, number>): NumericalResult {
  try {
    const s = optimizerState(state, DEFAULT_IV12, { w: [-10, 10], eta: [0, 2], batchSize: [1, 2], order: [0, 1], steps: [1, 8] }, ['batchSize', 'order', 'steps']);
    const { outputs: o, steps, add } = optimizerTrace(s);
    let w = s.w;
    const initialLoss = objective(w);
    const path = [0, w, initialLoss];
    const selectedIds: number[] = [];
    const sampleHistory: number[] = [];
    add('initial', 'Starting parameter and full-data objective', 'F(w)=(loss0(w)+loss1(w))/2', 'The editor supplies the starting w. Later finite weights may leave its bounds. Every edit restarts this deterministic path.', { w, eta: s.eta, batchSize: s.batchSize, order: s.order }, { currentW: w, fullLoss: initialLoss });
    for (let index = 0; index < s.steps; index++) {
      const rows = samples(w);
      const ids = s.batchSize === 2 ? [0, 1] : [(index + s.order) % 2];
      let batchGradientSum = 0, batchLossSum = 0;
      for (const id of ids) {
        batchGradientSum = finite(batchGradientSum + rows[id].gradient, 'batch gradient sum');
        batchLossSum = finite(batchLossSum + rows[id].loss, 'batch loss sum');
        selectedIds.push(id);
      }
      const divisor = ids.length;
      const gradient = finite(batchGradientSum / divisor, 'batch mean gradient');
      const batchLoss = finite(batchLossSum / divisor, 'selected batch mean loss');
      const delta = finite(s.eta * gradient, 'subtracted update delta');
      const nextW = finite(w - delta, 'updated w');
      const fullLossBefore = objective(w), fullLossAfter = objective(nextW);
      const values: Record<string, number> = { update: index + 1, currentW: w, sampleId0: ids[0], batchGradientSum, divisor, gradient, batchLossSum, batchLoss, delta, parameterChange: -delta, nextW, fullLossBefore, fullLossAfter, lossChange: finite(fullLossAfter - fullLossBefore, 'full loss change') };
      if (ids.length === 2) values.sampleId1 = ids[1];
      rows.forEach((row, id) => {
        values[`sample${id}Selected`] = Number(ids.includes(id));
        for (const [key, value] of Object.entries(row)) values[`sample${id}${key[0].toUpperCase()}${key.slice(1)}`] = value;
        sampleHistory.push(Number(ids.includes(id)), row.prediction, row.error, row.loss, row.gradient);
      });
      add(`update_${index + 1}`, `Update ${index + 1}: samples ${ids.join(', ')}`, 'g=sum(selected sample gradients)/divisor; delta=eta*g; nextW=currentW-delta; F_after=mean(all fresh sample losses)',
        'Sample IDs are deterministic. Batch loss is measured before the move on selected samples; full loss after the move always uses both samples. Delta is the amount subtracted; parameterChange is its negative. Controls remain starting inputs.',
        { currentW: w, eta: s.eta, batchSize: s.batchSize, order: s.order }, values);
      w = nextW;
      path.push(index + 1, w, fullLossAfter);
    }
    return { status: 'defined', outputs: { finalW: w, finalLoss: objective(w), initialLoss, totalLossChange: finite(objective(w) - initialLoss, 'total loss change'), ...o }, steps, tensors: [
      tensor('dataset', [2, 2], ['sample', 'x_and_y'], [1, 1, 2, 0], 'Self-authored fixed teaching data: rows [x,y]; predictor w*x, no bias.'),
      tensor('path', [s.steps + 1, 3], ['time', 'update_w_full_loss'], path, 'Initial point and fresh all-data objective after every actual update. Columns: update index, w, F.'),
      tensor('selectedSamples', [s.steps, s.batchSize], ['update', 'batch_slot'], selectedIds, 'Batch two always [0,1]. Batch one cycles the chosen order, without random shuffling.'),
      tensor('sampleHistory', [s.steps, 2, 5], ['update', 'sample', 'selected_prediction_error_loss_gradient'], sampleHistory, 'Before each move: selected flag, prediction, error, sample half-square, raw sample gradient. Batch reduction is separate.'),
    ] };
  } catch (error) { return unavailable(error); }
}
