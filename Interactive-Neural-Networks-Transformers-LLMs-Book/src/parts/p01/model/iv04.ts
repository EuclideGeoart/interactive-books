import { bounded, finite, tensor, unavailable, type NumericalResult, type StepRecord } from '../../../platform/numerics';
import { traceTensors } from './support';

export const DEFAULT_IV04 = Object.freeze({
  x00: 1, x01: 2, x10: -1, x11: 1,
  w11: 1, w12: -1, w21: 0.5, w22: 1, b1: 0, b2: 0.5, v1: 1, v2: -2, c: 0.25,
});

export function deriveIV04(state: Record<string, number>): NumericalResult {
  try {
    for (const key of Object.keys(DEFAULT_IV04)) bounded(state[key], -100, 100, key);
    const { x00, x01, x10, x11, w11, w12, w21, w22, b1, b2, v1, v2, c } = state;
    const X = [x00, x01, x10, x11];
    const W1col = [w11, w12, w21, w22];
    const W1row = [w11, w21, w12, w22];
    const hiddenBias = [b1, b2];
    const hiddenBiasBatch = [b1, b2, b1, b2];
    const W2col = [v1, v2], W2row = [v1, v2];
    const outputBiasBatch = [c, c];
    const steps: StepRecord[] = [
      { id: 'orient', label: 'Declare row samples and transpose weights', equation: 'X[s,d]=x_s[d,0]; W1_row[d,h]=W1_col[h,d]', explanation: 'Two original column samples become two batch rows. Weight transposition is explicit.', inputs: { x00, x01, x10, x11, w11, w12, w21, w22 }, outputs: { rowWeight00: w11, rowWeight01: w21, rowWeight10: w12, rowWeight11: w22 } },
      { id: 'broadcast-hidden', label: 'Broadcast hidden biases across samples', equation: 'hiddenBiasBatch[s,h]=hiddenBias[h]', explanation: 'Repeat one bias per hidden unit across both sample rows.', inputs: { b1, b2 }, outputs: { bias00: b1, bias01: b2, bias10: b1, bias11: b2 } },
    ];
    const Z1: number[] = [], A1: number[] = [];
    for (let sample = 0; sample < 2; sample++) for (let hidden = 0; hidden < 2; hidden++) {
      let sum = 0;
      for (let feature = 0; feature < 2; feature++) {
        const input = X[sample * 2 + feature], weight = W1row[feature * 2 + hidden];
        const product = finite(input * weight, 'hidden product');
        const priorSum = sum;
        sum = finite(priorSum + product, 'hidden sum');
        steps.push({ id: `hidden-dot-${sample}-${hidden}-${feature}`, label: `Hidden dot: sample ${sample}, unit ${hidden}, feature ${feature}`, equation: 'sum=priorSum+input*weight', explanation: 'Accumulate features in index order. Samples never contribute to one another.', inputs: { input, weight, priorSum }, outputs: { product, sum } });
      }
      const bias = hiddenBiasBatch[sample * 2 + hidden];
      const z = finite(sum + bias, 'hidden preactivation');
      const activation = finite(Math.max(0, z), 'hidden activation');
      Z1.push(z); A1.push(activation);
      steps.push({ id: `hidden-relu-${sample}-${hidden}`, label: `Hidden bias and ReLU: sample ${sample}, unit ${hidden}`, equation: 'z=sum+bias; activation=max(0,z)', explanation: 'ReLU is an elementwise operation after the bias addition.', inputs: { sum, bias }, outputs: { z, activation } });
    }
    steps.push({ id: 'broadcast-output', label: 'Transpose output weights and broadcast output bias', equation: 'W2_row[h,0]=W2_col[0,h]; outputBiasBatch[s,0]=c', explanation: 'The single output reads both hidden activations, using one shared output bias.', inputs: { v1, v2, c }, outputs: { outputWeight0: v1, outputWeight1: v2, bias0: c, bias1: c } });
    const predictions: number[] = [];
    for (let sample = 0; sample < 2; sample++) {
      let sum = 0;
      for (let hidden = 0; hidden < 2; hidden++) {
        const activation = A1[sample * 2 + hidden], weight = W2row[hidden];
        const product = finite(activation * weight, 'output product');
        const priorSum = sum;
        sum = finite(priorSum + product, 'output sum');
        steps.push({ id: `output-dot-${sample}-${hidden}`, label: `Output dot: sample ${sample}, hidden ${hidden}`, equation: 'sum=priorSum+activation*weight', explanation: 'The output combines hidden features. No output activation is applied.', inputs: { activation, weight, priorSum }, outputs: { product, sum } });
      }
      const bias = outputBiasBatch[sample];
      const prediction = finite(sum + bias, 'prediction');
      predictions.push(prediction);
      steps.push({ id: `output-bias-${sample}`, label: `Output bias: sample ${sample}`, equation: 'prediction=sum+bias', explanation: 'This is a forward evaluation of trainable parameters, not a training update.', inputs: { sum, bias }, outputs: { prediction } });
    }
    const tensors = [
      tensor('X', [2, 2], ['sample', 'input_feature'], X, 'Authored column samples explicitly arranged as rows.'),
      tensor('W1_col', [2, 2], ['hidden_unit', 'input_feature'], W1col, 'Editable first-layer weights; not fitted.'),
      tensor('W1_row', [2, 2], ['input_feature', 'hidden_unit'], W1row, 'Explicit transpose of W1_col.'),
      tensor('hidden_bias', [2, 1], ['hidden_unit', 'column'], hiddenBias, 'Hidden bias column: state b1,b2.'),
      tensor('hidden_bias_batch', [2, 2], ['sample', 'hidden_unit'], hiddenBiasBatch, 'Named broadcast of hidden bias column.'),
      tensor('Z1', [2, 2], ['sample', 'hidden_unit'], Z1, 'Hidden preactivations before ReLU.'),
      tensor('A1', [2, 2], ['sample', 'hidden_unit'], A1, 'Elementwise ReLU of Z1.'),
      tensor('W2_col', [1, 2], ['output_feature', 'hidden_unit'], W2col, 'Output weight row v1,v2; not fitted.'),
      tensor('W2_row', [2, 1], ['hidden_unit', 'output_feature'], W2row, 'Explicit transpose of W2_col, same flat values.'),
      tensor('output_bias', [1, 1], ['output_feature', 'column'], [c], 'Output bias c; distinct from state b2, a hidden bias.'),
      tensor('output_bias_batch', [2, 1], ['sample', 'output_feature'], outputBiasBatch, 'Named broadcast of c across samples.'),
      tensor('prediction', [2, 1], ['sample', 'output_feature'], predictions, 'Linear outputs, with no parameter updates.'),
      ...traceTensors(steps),
    ];
    return { status: 'defined', tensors, steps, outputs: { prediction0: predictions[0], prediction1: predictions[1], hidden00: A1[0], hidden01: A1[1] } };
  } catch (error) { return unavailable(error); }
}
