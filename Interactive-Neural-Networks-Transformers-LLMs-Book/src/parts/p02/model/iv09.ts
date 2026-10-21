import { finite, tensor, unavailable, type NumericalResult } from '../../../platform/numerics';
import { fixedState, layerTrace } from './vector-layer';

export const DEFAULT_IV09 = Object.freeze({ x0: 2, x1: -1, w00: 1, w01: 0.5, w10: -0.5, w11: 1, b0: 0.25, b1: 2.5, v0: 0.5, v1: -1, c: 0.25, y: 1 });

export function deriveIV09(state: Record<string, number>): NumericalResult {
  try {
    const s = fixedState(state, DEFAULT_IV09);
    const { outputs: o, steps, add } = layerTrace(s);
    for (let h = 0; h < 2; h++) {
      const product0 = finite(s[`w${h}0`] * s.x0, 'hidden product0');
      const product1 = finite(s[`w${h}1`] * s.x1, 'hidden product1');
      const dot = finite(product0 + product1, 'hidden dot');
      const z = finite(dot + s[`b${h}`], 'hidden bias addition');
      add(`forward_hidden_${h}`, `Hidden neuron ${h}: dot then bias`, 'z_h=W[h,0]*x0+W[h,1]*x1+b_h', 'W rows enumerate hidden neurons; columns enumerate input coordinates. Bias is added after the two products.',
        { w0: s[`w${h}0`], x0: s.x0, w1: s[`w${h}1`], x1: s.x1, bias: s[`b${h}`] }, { [`z${h}Product0`]: product0, [`z${h}Product1`]: product1, [`z${h}Dot`]: dot, [`z${h}`]: z });
      add(`relu_${h}`, `Hidden neuron ${h}: ReLU and local slope`, 'a_h=max(0,z_h); slope_h=1 if z_h>0 else 0', 'At z=0 the mathematical derivative is undefined; this program selects backward slope 0.',
        { z }, { [`a${h}`]: Math.max(0, z), [`slope${h}`]: z > 0 ? 1 : 0 });
    }
    const p0 = finite(s.v0 * o.a0, 'output product0');
    const p1 = finite(s.v1 * o.a1, 'output product1');
    const dot = finite(p0 + p1, 'output dot');
    add('forward_prediction', 'Readout: combine both hidden activations', 'prediction=v*a+c', 'The row v multiplies the activation column. This produces one scalar prediction.',
      { v0: s.v0, a0: o.a0, v1: s.v1, a1: o.a1, c: s.c }, { predictionProduct0: p0, predictionProduct1: p1, predictionDot: dot, prediction: finite(dot + s.c, 'prediction') });
    const error = finite(o.prediction - s.y, 'error');
    const square = finite(error * error, 'errorSquare');
    add('forward_loss', 'One scalar half-square loss', 'error=prediction-y; loss=error*error/2', 'There is one scalar target and no feature or sample averaging. Its upstream prediction sensitivity is error.',
      { prediction: o.prediction, y: s.y }, { error, errorSquare: square, loss: finite(square / 2, 'loss'), dC: error });
    for (let h = 0; h < 2; h++) {
      const dV = finite(error * o[`a${h}`], 'dV');
      const dA = finite(error * s[`v${h}`], 'dA');
      const dZ = finite(dA * o[`slope${h}`], 'dZ');
      add(`reverse_hidden_${h}`, `Reverse through readout and ReLU ${h}`, 'dV_h=error*a_h; dA_h=v_h*error; dZ_h=dA_h*slope_h; dB_h=dZ_h', 'A zero activation blocks this readout-weight derivative; a zero selected ReLU slope blocks the hidden parameter path.',
        { error, a: o[`a${h}`], v: s[`v${h}`], slope: o[`slope${h}`] }, { [`dV${h}`]: dV, [`dA${h}`]: dA, [`dZ${h}`]: dZ, [`dB${h}`]: dZ });
      for (let d = 0; d < 2; d++) add(`outer_${h}${d}`, `Outer product: dW[${h},${d}]`, 'dW[h,d]=dZ[h]*x[d]', 'Keep the same hidden-by-input axes as W. An outer product fills every weight cell, without summing these axes.',
        { dZ, x: s[`x${d}`] }, { [`dW${h}${d}`]: finite(dZ * s[`x${d}`], 'dW') });
    }
    for (let d = 0; d < 2; d++) {
      const from0 = finite(s[`w0${d}`] * o.dZ0, 'input contribution0');
      const from1 = finite(s[`w1${d}`] * o.dZ1, 'input contribution1');
      add(`input_${d}`, `Accumulate both neurons into input ${d}`, 'dX[d]=W[0,d]*dZ0+W[1,d]*dZ1', 'This is W transpose times dZ. Add both neuron paths into the same input coordinate, in neuron order 0 then 1.',
        { w0: s[`w0${d}`], dZ0: o.dZ0, w1: s[`w1${d}`], dZ1: o.dZ1 }, { [`dX${d}From0`]: from0, [`dX${d}From1`]: from1, [`dX${d}`]: finite(from0 + from1, 'dX') });
      const j0 = finite(finite(s.v0 * o.slope0, 'v0 slope0') * s[`w0${d}`], 'Jacobian contribution0');
      const j1 = finite(finite(s.v1 * o.slope1, 'v1 slope1') * s[`w1${d}`], 'Jacobian contribution1');
      const jacobian = finite(j0 + j1, 'outputJacobian');
      add(`jacobian_${d}`, `Forward output sensitivity to input ${d}`, 'J[0,d]=v0*slope0*W[0,d]+v1*slope1*W[1,d]', 'This row differentiates prediction, before the loss seed. At a ReLU kink it records the selected backward convention rather than a classical Jacobian.',
        { v0: s.v0, slope0: o.slope0, w0: s[`w0${d}`], v1: s.v1, slope1: o.slope1, w1: s[`w1${d}`], error }, { [`jacobian${d}From0`]: j0, [`jacobian${d}From1`]: j1, [`jacobian${d}`]: jacobian, [`dX${d}ViaJacobian`]: finite(error * jacobian, 'seeded Jacobian') });
    }
    const col = (id: string, values: number[], axis: string, provenance: string) => tensor(id, [2, 1], [axis, 'column'], values, provenance);
    return { status: 'defined', outputs: { loss: o.loss, prediction: o.prediction, dX0: o.dX0, dX1: o.dX1, ...o }, steps, tensors: [
      col('x', [s.x0, s.x1], 'input', 'Authored input column.'),
      tensor('W', [2, 2], ['hidden', 'input'], [s.w00, s.w01, s.w10, s.w11], 'Column-map weights: z=W*x+b.'),
      tensor('WTranspose', [2, 2], ['input', 'hidden'], [s.w00, s.w10, s.w01, s.w11], 'Explicit transpose of W, used for dX.'),
      col('b', [s.b0, s.b1], 'hidden', 'One bias for each hidden neuron; no batch broadcast.'),
      col('z', [o.z0, o.z1], 'hidden', 'Two dot products followed by bias addition.'),
      col('a', [o.a0, o.a1], 'hidden', 'Elementwise ReLU(z).'),
      col('slopes', [o.slope0, o.slope1], 'hidden', 'Selected ReLU slopes: 1 for positive z, otherwise 0; undefined derivative at zero.'),
      tensor('v', [1, 2], ['readout', 'hidden'], [s.v0, s.v1], 'Readout row: prediction=v*a+c.'),
      tensor('dV', [1, 2], ['readout', 'hidden'], [o.dV0, o.dV1], 'error*a transpose; same shape as v.'),
      col('dA', [o.dA0, o.dA1], 'hidden', 'v transpose times error.'),
      col('dZ', [o.dZ0, o.dZ1], 'hidden', 'dA elementwise selected slopes.'),
      tensor('dW', [2, 2], ['hidden', 'input'], [o.dW00, o.dW01, o.dW10, o.dW11], 'Outer product dZ*x transpose; same axes as W.'),
      col('dB', [o.dB0, o.dB1], 'hidden', 'Bias derivative equals dZ.'),
      tensor('dXContributions', [2, 2], ['input', 'hidden'], [o.dX0From0, o.dX0From1, o.dX1From0, o.dX1From1], 'Each input row sums its two hidden-neuron contributions.'),
      col('dX', [o.dX0, o.dX1], 'input', 'W transpose times dZ, accumulating hidden axis.'),
      tensor('outputJacobian', [1, 2], ['prediction', 'input'], [o.jacobian0, o.jacobian1], 'v*diag(slopes)*W; selected convention at a kink.'),
      tensor('lossSeed', [1, 1], ['seed_row', 'prediction'], [error], 'Half-square prediction adjoint; no feature divisor.'),
    ] };
  } catch (error) { return unavailable(error); }
}
