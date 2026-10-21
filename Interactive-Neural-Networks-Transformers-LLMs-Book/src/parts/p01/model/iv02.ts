import { NumericalFault, bounded, finite, tensor, unavailable, type NumericalResult, type StepRecord } from '../../../platform/numerics';
import { choice, traceTensors } from './support';

export const DEFAULT_IV02 = Object.freeze({ B: 2, D: 2, H: 2, Win: 2, biasRows: 2, x00: 1, w00: 1, bias0: 0.5 });

export function deriveIV02(state: Record<string, number>): NumericalResult {
  try {
    const dims = ['B', 'D', 'H', 'Win', 'biasRows'];
    for (const key of Object.keys(DEFAULT_IV02)) {
      bounded(state[key], dims.includes(key) ? 1 : -100, dims.includes(key) ? 2 : 100, key);
      if (dims.includes(key)) choice(state[key], [1, 2], key);
    }
    const { B, D, H, Win, biasRows, x00, w00, bias0 } = state;
    if (D !== Win) throw new NumericalFault('SHAPE_MISMATCH', 'D must equal Win: each input feature needs a matching weight column.');
    if (biasRows !== H) throw new NumericalFault('SHAPE_MISMATCH', 'biasRows must equal H: one declared bias per output feature is required.');
    const authoredX = [[x00, 2], [3, 4]];
    const authoredW = [[w00, -1], [2, 0.5]];
    const X = authoredX.slice(0, B).flatMap(row => row.slice(0, D));
    const Wcol = authoredW.slice(0, H).flatMap(row => row.slice(0, Win));
    const Wrow: number[] = [];
    for (let d = 0; d < Win; d++) for (let h = 0; h < H; h++) Wrow.push(Wcol[h * Win + d]);
    const b = [bias0, -0.5].slice(0, biasRows);
    const biasBatch: number[] = [];
    for (let sample = 0; sample < B; sample++) biasBatch.push(...b);
    const steps: StepRecord[] = [
      { id: 'shapes', label: 'Validate matrix dimensions', equation: 'X[B,D] * W_row[Win,H], with D=Win and biasRows=H', explanation: 'Dimensions slice the leading rows/columns of authored arrays; incompatible dimensions are rejected.', inputs: { B, D, H, Win, biasRows }, outputs: { outputRows: B, outputColumns: H } },
      { id: 'transpose', label: 'Explicitly transpose column weights', equation: 'W_row[d,h]=W_col[h,d]', explanation: 'Each column of W_row is one original neuron row. The transpose changes orientation, not parameter values.', inputs: { H, Win }, outputs: Object.fromEntries(Wrow.map((value, index) => [`entry${index}`, value])) },
      { id: 'broadcast', label: 'Explicitly broadcast the bias', equation: 'bias_batch[sample,h]=b[h,0]', explanation: 'Copy the H biases into each sample row; no other broadcast rule is permitted.', inputs: Object.fromEntries(b.map((value, h) => [`bias${h}`, value])), outputs: Object.fromEntries(biasBatch.map((value, index) => [`entry${index}`, value])) },
    ];
    const Z: number[] = [];
    for (let sample = 0; sample < B; sample++) for (let h = 0; h < H; h++) {
      let sum = 0;
      for (let d = 0; d < D; d++) {
        const input = X[sample * D + d], weight = Wrow[d * H + h];
        const product = finite(input * weight, 'affine product');
        const priorSum = sum;
        sum = finite(priorSum + product, 'affine partial sum');
        steps.push({ id: `dot-${sample}-${h}-${d}`, label: `Sample ${sample}, output ${h}, feature ${d}`, equation: 'sum=priorSum+input*weight', explanation: 'Accumulate features from index zero upward, before adding the bias.', inputs: { input, weight, priorSum }, outputs: { product, sum } });
      }
      const bias = biasBatch[sample * H + h];
      const value = finite(sum + bias, 'biased output');
      Z.push(value);
      steps.push({ id: `bias-${sample}-${h}`, label: `Add bias: sample ${sample}, output ${h}`, equation: 'value=sum+bias_batch[sample,h]', explanation: 'Add exactly one bias after completing the dot product.', inputs: { sum, bias }, outputs: { value } });
    }
    const tensors = [
      tensor('X', [B, D], ['sample', 'input_feature'], X, 'Leading slice of authored [[x00,2],[3,4]].'),
      tensor('W_col', [H, Win], ['output_feature', 'input_feature'], Wcol, 'Leading slice of authored [[w00,-1],[2,0.5]].'),
      tensor('W_row', [Win, H], ['input_feature', 'output_feature'], Wrow, 'Explicit transpose of W_col.'),
      tensor('b', [biasRows, 1], ['output_feature', 'column'], b, 'Authored bias column [bias0,-0.5], sliced by biasRows.'),
      tensor('bias_batch', [B, H], ['sample', 'output_feature'], biasBatch, 'Named copy of b into every sample row.'),
      tensor('Z', [B, H], ['sample', 'output_feature'], Z, 'Explicit ordered dot products followed by bias additions.'),
      ...traceTensors(steps),
    ];
    return { status: 'defined', tensors, steps, outputs: { z00: Z[0], outputRows: B, outputColumns: H, featureCount: D } };
  } catch (error) { return unavailable(error); }
}
