import { finite, NumericalFault, tensor, unavailable, type NumericalResult } from '../../../platform/numerics';
import { fixedState, layerTrace } from './vector-layer';

export const DEFAULT_IV10 = Object.freeze({ x00: 1, x01: 2, x10: -1, x11: 1, w00: 1, w01: 2, w10: -1, w11: 0.5, b0: 0.5, b1: -0.25, y00: 0, y01: 1, y10: 1, y11: -1, reduction: 1, g0: 1, g1: 2, v0: 0.5, v1: -1 });

export function deriveIV10(state: Record<string, number>): NumericalResult {
  try {
    const s = fixedState(state, DEFAULT_IV10);
    if (!Number.isInteger(s.reduction) || (s.reduction !== 0 && s.reduction !== 1)) throw new NumericalFault('INVALID_INPUT', 'reduction must be 0 (sum) or 1 (sample mean).');
    const { outputs: o, steps, add } = layerTrace(s);
    add('transpose_weights', 'Convert column-map weights to row-batch weights', 'W_row[d,o]=W[o,d]', 'W and its transpose have equal dimensions here but different axes and different off-diagonal entries.',
      { w00: s.w00, w01: s.w01, w10: s.w10, w11: s.w11 }, { wRow00: s.w00, wRow01: s.w10, wRow10: s.w01, wRow11: s.w11 });
    add('broadcast_bias', 'Name the bias broadcast', 'broadcastBias[s,o]=b[o] for s=0,1', 'The source bias column [output,column]=[2,1] is explicitly copied to [sample,output]=[2,2].',
      { b0: s.b0, b1: s.b1 }, { broadcastBias00: s.b0, broadcastBias01: s.b1, broadcastBias10: s.b0, broadcastBias11: s.b1 });
    for (let sample = 0; sample < 2; sample++) {
      for (let out = 0; out < 2; out++) {
        const p0 = finite(s[`x${sample}0`] * o[`wRow0${out}`], 'batch dot product0');
        const p1 = finite(s[`x${sample}1`] * o[`wRow1${out}`], 'batch dot product1');
        const dot = finite(p0 + p1, 'batch dot');
        const prediction = finite(dot + o[`broadcastBias${sample}${out}`], 'batch prediction');
        const error = finite(prediction - s[`y${sample}${out}`], 'batch error');
        add(`forward_${sample}${out}`, `Sample ${sample}, output ${out}: prediction and error`, 'P[s,o]=X[s,0]*W_row[0,o]+X[s,1]*W_row[1,o]+broadcastBias[s,o]; E=P-Y', 'Sum the input-feature axis; keep sample and output axes distinct.',
          { x0: s[`x${sample}0`], w0: o[`wRow0${out}`], x1: s[`x${sample}1`], w1: o[`wRow1${out}`], bias: o[`broadcastBias${sample}${out}`], y: s[`y${sample}${out}`] }, { [`p${sample}${out}Product0`]: p0, [`p${sample}${out}Product1`]: p1, [`p${sample}${out}Dot`]: dot, [`p${sample}${out}`]: prediction, [`e${sample}${out}`]: error });
      }
      const sq0 = finite(o[`e${sample}0`] * o[`e${sample}0`], 'output error square0');
      const sq1 = finite(o[`e${sample}1`] * o[`e${sample}1`], 'output error square1');
      add(`sample_loss_${sample}`, `Sample ${sample}: sum output half-squares`, 'sampleLoss[s]=(E[s,0]^2+E[s,1]^2)/2', 'The factor one half belongs to the square derivative. There is no division by the number of output features.',
        { e0: o[`e${sample}0`], e1: o[`e${sample}1`] }, { [`errorSquare${sample}0`]: sq0, [`errorSquare${sample}1`]: sq1, [`sampleLoss${sample}`]: finite(finite(sq0 + sq1, 'sample squared-error sum') / 2, 'sample loss') });
      for (let out = 0; out < 2; out++) for (let d = 0; d < 2; d++) add(`sample_outer_${sample}${out}${d}`, `Raw sample ${sample}: weight gradient [${out},${d}]`, 'sampleDW[s,o,d]=E[s,o]*X[s,d]', 'Materialize the per-sample outer product before the sample reduction. These values do not depend on sum versus mean.',
        { error: o[`e${sample}${out}`], x: s[`x${sample}${d}`] }, { [`sampleDW${sample}${out}${d}`]: finite(o[`e${sample}${out}`] * s[`x${sample}${d}`], 'sampleDW') });
    }
    const factor = s.reduction === 0 ? 1 : 0.5;
    const lossSum = finite(o.sampleLoss0 + o.sampleLoss1, 'lossSum');
    add('reduce_loss', 'Reduce over samples exactly once', 'loss=reductionFactor*(sampleLoss0+sampleLoss1)', 'Sum uses factor 1; sample mean uses factor 1/2. Predictions and raw sample gradients are unchanged.',
      { sampleLoss0: o.sampleLoss0, sampleLoss1: o.sampleLoss1, reduction: s.reduction }, { reductionFactor: factor, lossSum, loss: finite(factor * lossSum, 'loss') });
    for (let out = 0; out < 2; out++) {
      for (let d = 0; d < 2; d++) {
        const sum = finite(o[`sampleDW0${out}${d}`] + o[`sampleDW1${out}${d}`], 'sumDW');
        add(`reduce_weight_${out}${d}`, `Accumulate shared weight [${out},${d}] over samples`, 'sumDW[o,d]=sampleDW[0,o,d]+sampleDW[1,o,d]; dW=reductionFactor*sumDW', 'The same parameter is used by both samples. Add their contributions, then apply the objective factor once.',
          { sample0: o[`sampleDW0${out}${d}`], sample1: o[`sampleDW1${out}${d}`], reductionFactor: factor }, { [`sumDW${out}${d}`]: sum, [`dW${out}${d}`]: finite(factor * sum, 'dW') });
      }
      const sum = finite(o[`e0${out}`] + o[`e1${out}`], 'sumDB');
      add(`reduce_bias_${out}`, `Reduce broadcast bias gradient ${out}`, 'sumDB[o]=E[0,o]+E[1,o]; dB=reductionFactor*sumDB', 'Reverse the named bias broadcast by summing the sample axis.',
        { sample0: o[`e0${out}`], sample1: o[`e1${out}`], reductionFactor: factor }, { [`sumDB${out}`]: sum, [`dB${out}`]: finite(factor * sum, 'dB') });
    }
    for (let sample = 0; sample < 2; sample++) for (let d = 0; d < 2; d++) {
      const from0 = finite(o[`e${sample}0`] * s[`w0${d}`], 'input output0 path');
      const from1 = finite(o[`e${sample}1`] * s[`w1${d}`], 'input output1 path');
      const raw = finite(from0 + from1, 'sumDX');
      add(`input_${sample}${d}`, `Sample ${sample}: input gradient ${d}`, 'sumDX[s,d]=E[s,0]*W[0,d]+E[s,1]*W[1,d]; dX=reductionFactor*sumDX', 'Each sample retains its own input row. Sum output paths, not different sample inputs.',
        { e0: o[`e${sample}0`], w0: s[`w0${d}`], e1: o[`e${sample}1`], w1: s[`w1${d}`], reductionFactor: factor }, { [`dX${sample}${d}From0`]: from0, [`dX${sample}${d}From1`]: from1, [`sumDX${sample}${d}`]: raw, [`dX${sample}${d}`]: finite(factor * raw, 'dX') });
    }
    for (let d = 0; d < 2; d++) {
      const from0 = finite(s.g0 * s[`w0${d}`], 'VJP product0');
      const from1 = finite(s.g1 * s[`w1${d}`], 'VJP product1');
      add(`vjp_${d}`, `General row-seed VJP component ${d}`, 'vjp[d]=g0*J[0,d]+g1*J[1,d]; J=W', 'The illustrative row seed g is independent of E. It never changes the batch objective or its gradients.',
        { g0: s.g0, j0: s[`w0${d}`], g1: s.g1, j1: s[`w1${d}`] }, { [`vjp${d}From0`]: from0, [`vjp${d}From1`]: from1, [`vjp${d}`]: finite(from0 + from1, 'VJP') });
    }
    for (let out = 0; out < 2; out++) {
      const from0 = finite(s[`w${out}0`] * s.v0, 'JVP product0');
      const from1 = finite(s[`w${out}1`] * s.v1, 'JVP product1');
      add(`jvp_${out}`, `General column-direction JVP component ${out}`, 'jvp[o]=J[o,0]*v0+J[o,1]*v1; J=W', 'JVP sends an input direction forward into output space. It is different from the reverse row-seed VJP.',
        { j0: s[`w${out}0`], v0: s.v0, j1: s[`w${out}1`], v1: s.v1 }, { [`jvp${out}From0`]: from0, [`jvp${out}From1`]: from1, [`jvp${out}`]: finite(from0 + from1, 'JVP') });
    }
    const batch = (id: string, values: number[], provenance: string) => tensor(id, [2, 2], ['sample', 'output'], values, provenance);
    const weight = (id: string, values: number[], provenance: string) => tensor(id, [2, 2], ['output', 'input'], values, provenance);
    return { status: 'defined', outputs: { loss: o.loss, reductionFactor: factor, vjp0: o.vjp0, jvp0: o.jvp0, ...o }, steps, tensors: [
      tensor('X', [2, 2], ['sample', 'input'], [s.x00, s.x01, s.x10, s.x11], 'Explicit conversion to two input rows.'),
      weight('W', [s.w00, s.w01, s.w10, s.w11], 'Mathematical column-map weights.'),
      tensor('WRow', [2, 2], ['input', 'output'], [o.wRow00, o.wRow01, o.wRow10, o.wRow11], 'Explicit W transpose for row-batch prediction.'),
      tensor('b', [2, 1], ['output', 'column'], [s.b0, s.b1], 'Bias column before named broadcast.'),
      batch('broadcastBias', [o.broadcastBias00, o.broadcastBias01, o.broadcastBias10, o.broadcastBias11], 'Explicit replication of bias across samples.'),
      batch('Y', [s.y00, s.y01, s.y10, s.y11], 'Two output targets per sample; no feature mean.'),
      batch('P', [o.p00, o.p01, o.p10, o.p11], 'X*WRow+broadcastBias.'),
      batch('E', [o.e00, o.e01, o.e10, o.e11], 'P-Y; raw loss seeds before sample reduction.'),
      tensor('sampleLosses', [2, 1], ['sample', 'column'], [o.sampleLoss0, o.sampleLoss1], 'Half the sum over each sample output axis.'),
      tensor('perSampleDW', [2, 2, 2], ['sample', 'output', 'input'], [o.sampleDW000, o.sampleDW001, o.sampleDW010, o.sampleDW011, o.sampleDW100, o.sampleDW101, o.sampleDW110, o.sampleDW111], 'Unreduced E[s,o]*X[s,d], independent of reduction mode.'),
      batch('perSampleDB', [o.e00, o.e01, o.e10, o.e11], 'Raw bias gradients before shared-parameter reduction.'),
      weight('sumDW', [o.sumDW00, o.sumDW01, o.sumDW10, o.sumDW11], 'Sum perSampleDW across sample axis.'),
      weight('dW', [o.dW00, o.dW01, o.dW10, o.dW11], 'reductionFactor*sumDW; same orientation as W.'),
      tensor('dB', [2, 1], ['output', 'column'], [o.dB0, o.dB1], 'Sum sample contributions, then multiply reductionFactor once.'),
      tensor('sumDX', [2, 2], ['sample', 'input'], [o.sumDX00, o.sumDX01, o.sumDX10, o.sumDX11], 'E*W; unreduced sum-loss input gradients.'),
      tensor('dX', [2, 2], ['sample', 'input'], [o.dX00, o.dX01, o.dX10, o.dX11], 'reductionFactor*(E*W), without summing separate input rows.'),
      weight('J', [s.w00, s.w01, s.w10, s.w11], 'Affine forward Jacobian J[o,d]=W[o,d].'),
      tensor('g', [1, 2], ['seed_row', 'output'], [s.g0, s.g1], 'Illustrative output row seed; independent of batch errors.'),
      tensor('vjp', [1, 2], ['seed_row', 'input'], [o.vjp0, o.vjp1], 'g*J; reverse row VJP.'),
      tensor('vjpColumn', [2, 1], ['input', 'column'], [o.vjp0, o.vjp1], 'Explicit transpose of the VJP row: J transpose*g transpose.'),
      tensor('v', [2, 1], ['input', 'column'], [s.v0, s.v1], 'Illustrative input direction column.'),
      tensor('jvp', [2, 1], ['output', 'column'], [o.jvp0, o.jvp1], 'J*v; forward directional output change.'),
    ] };
  } catch (error) { return unavailable(error); }
}
