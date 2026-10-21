import { finite, tensor, unavailable, type NumericalResult } from '../../../platform/numerics';
import { fixedState, RECURRENT_DEFAULTS, RECURRENT_BOUNDS, RECURRENT_INTEGERS, recurrentForward, recurrentTrace } from './recurrent';

export const DEFAULT_IV20 = Object.freeze({ ...RECURRENT_DEFAULTS, v: 1, c: 0, y: 1, eta: 0.125, horizon: 3 });

export function deriveIV20(state: Record<string, number>): NumericalResult {
  try {
    const s = fixedState(state, DEFAULT_IV20, { ...RECURRENT_BOUNDS, v: [-2, 2], c: [-2, 2], y: [-2, 2], eta: [0, 1], horizon: [1, 3] }, [...RECURRENT_INTEGERS, 'horizon']);
    const trace = recurrentTrace(), initial = recurrentForward(s, trace, 'initial');
    function readout(h: number, v: number, c: number, prefix: string) {
      const product = finite(v * h, 'v*hT'), prediction = finite(product + c, 'prediction');
      const error = finite(prediction - s.y, 'error'), square = finite(error * error, 'error square'), loss = finite(square / 2, 'half squared loss');
      trace.add(`${prefix}_readout`, `${prefix}: final-state prediction and loss`, 'product=v*hT; prediction=product+c; error=prediction-y; loss=error²/2',
        'One scalar final-state loss, with no time or batch averaging. Prediction is a real number, not a sigmoid probability.',
        { hT: h, v, c, y: s.y }, { product, prediction, error, square, loss });
      return { prediction, error, loss };
    }
    const before = readout(initial.states[s.T], s.v, s.c, 'initial');
    const usedHorizon = Math.min(s.horizon, s.T), cut = s.T - usedHorizon, fullBPTT = cut === 0 ? 1 : 0;
    const dH = Array<number>(s.T + 1).fill(0), dZ = Array<number>(s.T).fill(0), dX = Array<number>(s.T).fill(0);
    const contributionWx = Array<number>(s.T).fill(0), contributionWh = Array<number>(s.T).fill(0), contributionB = Array<number>(s.T).fill(0);
    dH[s.T] = finite(before.error * s.v, 'final state adjoint');
    const dV = finite(before.error * initial.states[s.T], 'readout gradient dV'), dC = before.error;
    trace.add('backward_seed', fullBPTT ? 'Full BPTT: seed the original loss derivative' : 'Truncated surrogate: seed after saving a fixed boundary',
      'usedHorizon=min(horizon,T); cut=T-usedHorizon; dH_T=error*v; dV=error*hT; dC=error',
      fullBPTT ? 'Differentiate the full original sequence objective using all old shared parameters.' : 'Treat the current saved h_cut as a constant for parameter partials. Earlier input/state propagation is stopped; these are not full original-loss derivatives.',
      { error: before.error, v: s.v, hT: initial.states[s.T], horizon: s.horizon, T: s.T, savedBoundary: initial.states[cut] },
      { usedHorizon, cut, fullBPTT, dHT: dH[s.T], dV, dC });
    let dWx = 0, dWh = 0, dB = 0;
    for (let t = s.T; t > cut; t--) {
      const i = t - 1;
      dZ[i] = finite(dH[t] * initial.slopes[i], 'dZ');
      contributionWx[i] = finite(dZ[i] * initial.x[i], 'dWx contribution');
      contributionWh[i] = finite(dZ[i] * initial.states[i], 'dWh contribution');
      contributionB[i] = dZ[i];
      dWx = finite(dWx + contributionWx[i], 'running dWx'); dWh = finite(dWh + contributionWh[i], 'running dWh'); dB = finite(dB + contributionB[i], 'running dB');
      dH[i] = finite(dZ[i] * s.wh, 'previous state adjoint'); dX[i] = finite(dZ[i] * s.wx, 'ordered input derivative');
      trace.add(`backward_${t}`, `Reverse time ${t}: add shared parameter contributions`,
        'dZ=dH*slope; dWx_t=dZ*x; dWh_t=dZ*previousState; dB_t=dZ; sums+=contributions; dHprev=dZ*oldWh; dX=dZ*oldWx',
        'All local factors and running sums use the same old wx, wh, b, v, c. Time states are distinct; the parameter identities are shared.',
        { t, dH: dH[t], slope: initial.slopes[i], x: initial.x[i], previousState: initial.states[i], wx: s.wx, wh: s.wh },
        { dZ: dZ[i], contributionWx: contributionWx[i], contributionWh: contributionWh[i], contributionB: contributionB[i], runningWx: dWx, runningWh: dWh, runningB: dB, dHprev: dH[i], dX: dX[i] });
    }
    const boundaryAdjoint = dH[cut], dH0 = cut === 0 ? dH[0] : 0;
    trace.add('boundary', fullBPTT ? 'Reached the genuine initial-state derivative' : 'Stop propagation at the saved boundary',
      'boundaryAdjoint=dH_cut; dH0=boundaryAdjoint if cut=0 else 0',
      fullBPTT ? 'This adjoint is the full loss sensitivity to h0.' : 'boundaryAdjoint reports sensitivity to the saved boundary value, which may be nonzero. Do not propagate it to earlier states or inputs. Earlier zeros express stop-gradient in the declared surrogate.',
      { savedBoundary: initial.states[cut], cut }, { boundaryAdjoint, dH0 });
    const parameterKeys = ['wx', 'wh', 'b', 'v', 'c'] as const, gradients = [dWx, dWh, dB, dV, dC];
    const updated = { ...s }, updateInputs: Record<string, number> = { eta: s.eta }, updateOutputs: Record<string, number> = {};
    parameterKeys.forEach((key, i) => {
      const decrement = finite(s.eta * gradients[i], `eta*d${key}`);
      updated[key] = finite(s[key] - decrement, `updated ${key}`);
      Object.assign(updateInputs, { [`old_${key}`]: s[key], [`gradient_${key}`]: gradients[i] });
      Object.assign(updateOutputs, { [`decrement_${key}`]: decrement, [`updated_${key}`]: updated[key] });
    });
    trace.add('update', 'One simultaneous update from the complete old gradient', 'thetaNew=thetaOld-eta*gradient for wx,wh,b,v,c',
      'Finish every gradient before changing parameters. Inputs, order, h0 and target stay fixed. Finite updated parameters are not clipped to starting-control bounds. Controls remain the starting state.', updateInputs, updateOutputs);
    const afterForward = recurrentForward(updated, trace, 'updated'), after = readout(afterForward.states[s.T], updated.v, updated.c, 'updated');
    const tensors = [...initial.tensors, ...afterForward.tensors,
      tensor('dH', [1, s.T + 1, 1], ['B', 'State', 'H'], dH, 'Adjoints on the differentiated suffix, including the saved boundary adjoint. Earlier slots are stopped zeros.'),
      tensor('dZ', [1, s.T, 1], ['B', 'T', 'H'], dZ, 'Active ordered preactivation partials; before cut, stopped zero.'),
      tensor('dX', [1, s.T, 1], ['B', 'T', 'D'], dX, 'ORDERED active input partials; before cut, stopped zero, not full-loss derivatives.'),
      tensor('contributionWx', [1, s.T, 1], ['B', 'T', 'H'], contributionWx, 'Per-time shared wx contributions.'),
      tensor('contributionWh', [1, s.T, 1], ['B', 'T', 'H'], contributionWh, 'Per-time shared wh contributions.'),
      tensor('contributionB', [1, s.T, 1], ['B', 'T', 'H'], contributionB, 'Per-time shared bias contributions.'),
      tensor('parameters', [5], ['Parameter'], parameterKeys.map(key => s[key]), 'Old parameters in order wx,wh,b,v,c.'),
      tensor('gradients', [5], ['Parameter'], gradients, 'Old-snapshot original-loss gradients if full; otherwise fixed-boundary surrogate partials. Order wx,wh,b,v,c.'),
      tensor('updatedParameters', [5], ['Parameter'], parameterKeys.map(key => updated[key]), 'Actual simultaneous updated parameters, order wx,wh,b,v,c.'),
      tensor('lossHistory', [2], ['Snapshot'], [before.loss, after.loss], 'Initial and freshly recomputed complete sequence loss. No guaranteed decrease.'),
    ];
    const orderedPartials = Object.fromEntries(dX.map((value, i) => [`dX${i}`, value]));
    return { status: 'defined', outputs: { initialLoss: before.loss, finalLoss: after.loss, usedHorizon, cut, loss: before.loss, error: before.error, prediction: before.prediction, updatedPrediction: after.prediction, fullBPTT, boundaryAdjoint, dWx, dWh, dB, dV, dC, dH0, ...orderedPartials,
      updatedWx: updated.wx, updatedWh: updated.wh, updatedB: updated.b, updatedV: updated.v, updatedC: updated.c, ...trace.outputs }, steps: trace.steps, tensors };
  } catch (error) { return unavailable(error); }
}
