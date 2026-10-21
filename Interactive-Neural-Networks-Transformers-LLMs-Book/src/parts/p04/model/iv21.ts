import { finite, tensor, unavailable, type NumericalResult } from '../../../platform/numerics';
import { activate, fixedState, recurrentTrace } from './recurrent';

export const DEFAULT_IV21 = Object.freeze({ h0: 1, alpha: 0.5, T: 8, f: 0.75, activation: 0 });

export function deriveIV21(state: Record<string, number>): NumericalResult {
  try {
    const s = fixedState(state, DEFAULT_IV21, { h0: [-10, 10], alpha: [-4, 4], T: [1, 16], f: [0, 1], activation: [0, 1] }, ['T', 'activation']);
    const trace = recurrentTrace(), plainStates = [s.h0], gateStates = [s.h0], plainSensitivity = [1], gateSensitivity = [1];
    const plainLocalJacobian: number[] = [], gateLocalJacobian: number[] = [];
    trace.add('initial', 'Both autonomous chains start from the same explicit h0', 'h_0=s_0=h0; dh_0/dh0=ds_0/dh0=1',
      'Sensitivity is the signed derivative with respect to the initial state. There is no hidden loss, norm, training or measured accuracy.', s, { plainState: s.h0, gateState: s.h0, plainSensitivity: 1, gateSensitivity: 1 });
    for (let t = 1; t <= s.T; t++) {
      const previousPlain = plainStates[t - 1], plainProduct = finite(s.alpha * previousPlain, 'plain alpha*previous');
      const plain = activate(plainProduct, s.activation), jacobianPlain = finite(s.alpha * plain.slope, 'plain local Jacobian');
      const sensitivityPlain = finite(plainSensitivity[t - 1] * jacobianPlain, 'plain running sensitivity');
      plainStates.push(plain.state); plainSensitivity.push(sensitivityPlain); plainLocalJacobian.push(jacobianPlain);
      trace.add(`plain_${t}`, `Plain chain time ${t}`, 'product=alpha*previousState; candidate=a(product); localJacobian=alpha*aSlope; sensitivity=previousSensitivity*localJacobian',
        'This chain uses its own previous plain state. The running signed product is the derivative with respect to h0.',
        { t, previousState: previousPlain, alpha: s.alpha, activation: s.activation, previousSensitivity: plainSensitivity[t - 1] },
        { previousState: previousPlain, product: plainProduct, candidate: plain.state, activationSlope: plain.slope, localJacobian: jacobianPlain, sensitivity: sensitivityPlain, state: plain.state });
      const previousGate = gateStates[t - 1], gateProduct = finite(s.alpha * previousGate, 'gate alpha*previous');
      const candidate = activate(gateProduct, s.activation), candidateWeight = finite(1 - s.f, '1-f');
      const retained = finite(s.f * previousGate, 'retained old state'), weightedCandidate = finite(candidateWeight * candidate.state, 'weighted own candidate');
      const gateState = finite(retained + weightedCandidate, 'gate state');
      const candidateJacobian = finite(s.alpha * candidate.slope, 'gate candidate local Jacobian');
      const weightedJacobian = finite(candidateWeight * candidateJacobian, 'weighted candidate Jacobian');
      const jacobianGate = finite(s.f + weightedJacobian, 'gate local Jacobian'), sensitivityGate = finite(gateSensitivity[t - 1] * jacobianGate, 'gate running sensitivity');
      gateStates.push(gateState); gateSensitivity.push(sensitivityGate); gateLocalJacobian.push(jacobianGate);
      trace.add(`gate_${t}`, `Fixed-gate chain time ${t}`, 'candidate=a(alpha*previousState); state=f*previousState+(1-f)*candidate; localJacobian=f+(1-f)*(alpha*aSlope); sensitivity=previousSensitivity*localJacobian',
        'Compute the candidate from this branch’s own previous gated state, even at f=1. f is constant, independent of state for this derivative; this is not a learned LSTM/GRU gate.',
        { t, previousState: previousGate, alpha: s.alpha, f: s.f, activation: s.activation, previousSensitivity: gateSensitivity[t - 1] },
        { previousState: previousGate, product: gateProduct, candidate: candidate.state, activationSlope: candidate.slope, candidateWeight, retained, weightedCandidate, candidateJacobian, weightedJacobian, localJacobian: jacobianGate, sensitivity: sensitivityGate, state: gateState });
    }
    return { status: 'defined', outputs: { finalPlain: plainStates[s.T], finalGate: gateStates[s.T], sensitivityPlain: plainSensitivity[s.T], sensitivityGate: gateSensitivity[s.T], T: s.T, alpha: s.alpha, f: s.f, activation: s.activation, ...trace.outputs }, steps: trace.steps, tensors: [
      tensor('plainStates', [s.T + 1], ['State'], plainStates, 'Actual plain chain states, starting at time zero.'),
      tensor('gateStates', [s.T + 1], ['State'], gateStates, 'Actual independent fixed-gate chain states, starting at time zero.'),
      tensor('plainSensitivity', [s.T + 1], ['State'], plainSensitivity, 'Signed products of actual plain local Jacobians; initial value 1.'),
      tensor('gateSensitivity', [s.T + 1], ['State'], gateSensitivity, 'Signed products of actual fixed-gate local Jacobians; initial value 1.'),
      tensor('plainLocalJacobian', [s.T, 1, 1], ['T', 'OutputH', 'InputH'], plainLocalJacobian, 'Each scalar local Jacobian is logically [1,1]; signed, unclamped.'),
      tensor('gateLocalJacobian', [s.T, 1, 1], ['T', 'OutputH', 'InputH'], gateLocalJacobian, 'Each fixed-gate scalar local Jacobian is logically [1,1]; evaluated on its own branch.'),
    ] };
  } catch (error) { return unavailable(error); }
}
