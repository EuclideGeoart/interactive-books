import { finite, tensor, unavailable, type NumericalResult } from '../../../platform/numerics';
import { optimizerState, optimizerTrace } from './optimizer';

export const DEFAULT_IV15 = Object.freeze({ x: 1, y: 0, depth: 3, alpha: 0.5, probeIndex: 0, probeDelta: 0, activation: 0, lambda: 0.25, eta: 0.125, epsilon: 0.125 });

export function deriveIV15(state: Record<string, number>): NumericalResult {
  try {
    const s = optimizerState(state, DEFAULT_IV15, { x: [-10, 10], y: [-10, 10], depth: [1, 8], alpha: [-4, 4], probeIndex: [0, 7], probeDelta: [-4, 4], activation: [0, 2], lambda: [0, 2], eta: [0, 1], epsilon: [1e-8, 1] }, ['depth', 'probeIndex', 'activation']);
    // Revalidate against depth: reducing depth must never silently move the probe.
    if (s.probeIndex >= s.depth) return { status: 'unavailable', code: 'INVALID_INPUT', reason: 'probeIndex must be smaller than depth. Choose a valid probe index; it is never clamped.' };
    const { outputs: o, steps, add } = optimizerTrace(s);
    const weights = Array.from({ length: s.depth }, (_, l) => finite(s.alpha + (l === s.probeIndex ? s.probeDelta : 0), `w${l}`));
    add('initialize', 'Initialize distinct scalar parameters', 'w_l=alpha+(l==probeIndex ? probeDelta : 0); h0=x', 'Equal initial values are independent parameters. Alpha is an initializer, not a tied optimizer weight. Probe indices start at zero; displayed layer numbers start at one.', { alpha: s.alpha, probeIndex: s.probeIndex, probeDelta: s.probeDelta, x: s.x }, { h0: s.x, ...Object.fromEntries(weights.map((w, l) => [`w${l}`, w])) });
    function forward(vector: number[], prefix: string) {
      const h = [s.x], z: number[] = [], slopes: number[] = [];
      for (let l = 0; l < s.depth; l++) {
        z[l] = finite(vector[l] * h[l], `${prefix}z${l}`);
        h[l + 1] = finite(s.activation === 0 ? z[l] : s.activation === 1 ? Math.max(0, z[l]) : Math.tanh(z[l]), `${prefix}h${l + 1}`);
        const square = s.activation === 2 ? finite(h[l + 1] * h[l + 1], 'tanh activation squared') : 0;
        slopes[l] = finite(s.activation === 0 ? 1 : s.activation === 1 ? (z[l] > 0 ? 1 : 0) : 1 - square, `${prefix}slope${l}`);
        add(`${prefix}forward_${l}`, `${prefix || 'Starting'} forward layer ${l + 1}`, 'z_l=w_l*h_previous; h_l=activation(z_l); slope=1, (z>0 ? 1 : 0), or 1-h_l*h_l', 'A scalar product followed by the selected activation. ReLU chooses slope zero at its undefined zero kink. Stored binary64 tanh can round to ±1, making its evaluated slope zero.',
          { weight: vector[l], previousH: h[l], activation: s.activation }, { [`${prefix}z${l}`]: z[l], [`${prefix}h${l + 1}`]: h[l + 1], [`${prefix}slope${l}`]: slopes[l] });
      }
      const prediction = h[s.depth], error = finite(prediction - s.y, `${prefix}error`);
      const square = finite(error * error, `${prefix}error square`);
      const loss = finite(square / 2, `${prefix}data loss`);
      add(`${prefix}loss`, `${prefix || 'Starting'} data loss`, 'error=prediction-y; dataLoss=error*error/2', 'One scalar target and no depth divisor. This is a fresh forward pass using the full parameter vector named by this trace.', { prediction, y: s.y }, { [`${prefix}prediction`]: prediction, [`${prefix}error`]: error, [`${prefix}DataLoss`]: loss });
      return { h, z, slopes, prediction, error, loss };
    }
    const base = forward(weights, '');
    const dH = Array<number>(s.depth + 1).fill(0), dZ = Array<number>(s.depth).fill(0), dW = Array<number>(s.depth).fill(0);
    dH[s.depth] = base.error;
    for (let l = s.depth - 1; l >= 0; l--) {
      dZ[l] = finite(dH[l + 1] * base.slopes[l], 'preactivation adjoint');
      dW[l] = finite(dZ[l] * base.h[l], 'distinct weight gradient');
      dH[l] = finite(dZ[l] * weights[l], 'previous activation adjoint');
      add(`reverse_${l}`, `Reverse layer ${l + 1}`, 'dZ_l=dH_l*slope_l; dW_l=dZ_l*h_previous; dH_previous=dZ_l*w_l', 'Each weight is independent. Multiply by the other operand of the forward product; no division by a weight is used, even when a weight is zero.',
        { upstream: dH[l + 1], slope: base.slopes[l], previousH: base.h[l], weight: weights[l] }, { [`dH${l + 1}`]: dH[l + 1], [`dZ${l}`]: dZ[l], [`dW${l}`]: dW[l], [`dH${l}`]: dH[l] });
    }
    let weightSquares = 0, dataSquares = 0, totalSquares = 0;
    const total: number[] = [], sgdCoupled: number[] = [], sgdDecoupled: number[] = [], adamCoupled: number[] = [], adamW: number[] = [];
    for (let l = 0; l < s.depth; l++) {
      weightSquares = finite(weightSquares + finite(weights[l] * weights[l], 'weight square'), 'sum weight squares');
      dataSquares = finite(dataSquares + finite(dW[l] * dW[l], 'data gradient square'), 'sum data gradient squares');
      const penaltyGradient = finite(s.lambda * weights[l], 'L2 gradient');
      total[l] = finite(dW[l] + penaltyGradient, 'total gradient');
      totalSquares = finite(totalSquares + finite(total[l] * total[l], 'total gradient square'), 'sum total gradient squares');
      const sgdDelta = finite(s.eta * total[l], 'SGD coupled delta');
      const shrinkFactor = finite(1 - finite(s.eta * s.lambda, 'eta lambda'), 'shrink factor');
      const shrunk = finite(shrinkFactor * weights[l], 'decoupled shrunk weight');
      const dataDelta = finite(s.eta * dW[l], 'SGD data delta');
      sgdCoupled[l] = finite(weights[l] - sgdDelta, 'SGD coupled parameter');
      sgdDecoupled[l] = finite(shrunk - dataDelta, 'SGD decoupled parameter');
      // Keep IV13's operation order: g² and half-moments can underflow.
      function firstAdam(g: number, prefix: string) {
        const square = finite(g * g, 'gradient square');
        const m = finite(0.5 * g, 'first moment');
        const v = finite(0.5 * square, 'second moment');
        const mHat = finite(m / 0.5, 'corrected first moment');
        const vHat = finite(v / 0.5, 'corrected second moment');
        const root = finite(Math.sqrt(vHat), 'sqrt corrected second moment');
        const denominator = finite(root + s.epsilon, 'root plus epsilon');
        const numerator = finite(s.eta * mHat, 'eta times corrected first moment');
        const delta = finite(numerator / denominator, 'first Adam delta');
        const records = Object.fromEntries(Object.entries({ square, m, v, mHat, vHat, root, denominator, numerator, delta }).map(([key, value]) => [`${prefix}${key[0].toUpperCase()}${key.slice(1)}${l}`, value]));
        return { delta, records };
      }
      const coupled = firstAdam(total[l], 'coupled'), data = firstAdam(dW[l], 'data');
      const decayDelta = finite(s.eta * penaltyGradient, 'AdamW decay delta');
      adamCoupled[l] = finite(weights[l] - coupled.delta, 'first Adam coupled parameter');
      adamW[l] = finite(finite(weights[l] - data.delta, 'AdamW after data move') - decayDelta, 'first AdamW parameter');
      add(`penalty_update_${l}`, `Penalty and first-step comparisons for weight ${l + 1}`, 'q=g+lambda*w; SGD=w-eta*q=(1-eta*lambda)*w-eta*g; firstAdam(a): m=.5*a; v=.5*(a*a); mHat=m/.5; vHat=v/.5; delta=(eta*mHat)/(sqrt(vHat)+epsilon); AdamCoupled=w-delta(q); AdamW=w-delta(g)-eta*lambda*w',
        'All branches start from the same old vector. Plain SGD expressions are algebraically equal; last-bit arithmetic may differ. Adaptive branches use only the first step from zero moments; epsilon is outside the square root as in IV-13. No multi-step optimizer state is hidden.',
        { weight: weights[l], dataGradient: dW[l], lambda: s.lambda, eta: s.eta, epsilon: s.epsilon },
        { [`totalGradient${l}`]: total[l], [`penaltyGradient${l}`]: penaltyGradient, ...coupled.records, ...data.records, [`sgdCoupled${l}`]: sgdCoupled[l], [`sgdDecoupled${l}`]: sgdDecoupled[l], [`adamCoupled${l}`]: adamCoupled[l], [`adamW${l}`]: adamW[l] });
    }
    const penalty = finite(finite(s.lambda / 2, 'lambda half') * weightSquares, 'L2 penalty');
    const objective = finite(base.loss + penalty, 'total objective');
    const dataGradientNorm = finite(Math.sqrt(dataSquares), 'data gradient norm'), totalGradientNorm = finite(Math.sqrt(totalSquares), 'total gradient norm');
    add('norms', 'Actual norms and separate objective terms', 'penalty=(lambda/2)*sum(w_l²); objective=dataLoss+penalty; norm(g)=sqrt(sum(g_l²))', 'Norms aggregate the actual independent weight derivatives. The input derivative is excluded; it is not a weight parameter. Penalty, data loss and total objective are different quantities.', { lambda: s.lambda, weightSquares, dataSquares, totalSquares, dataLoss: base.loss }, { penalty, objective, dataGradientNorm, totalGradientNorm, inputGradient: dH[0] });
    const afterSGD = forward(sgdCoupled, 'sgd');
    const afterAdam = forward(adamCoupled, 'adamCoupled');
    const afterAdamW = forward(adamW, 'adamW');
    return { status: 'defined', outputs: { prediction: base.prediction, dataLoss: base.loss, penalty, objective, ...o, error: base.error, dataGradientNorm, totalGradientNorm, inputGradient: dH[0], sgdDataLoss: afterSGD.loss, adamCoupledDataLoss: afterAdam.loss, adamWDataLoss: afterAdamW.loss }, steps, tensors: [
      tensor('weights', [s.depth], ['layer'], weights, 'Independent scalar parameters initialized from alpha and one probe perturbation.'),
      tensor('activations', [s.depth + 1], ['input_then_layer'], base.h, 'h0=x, then the real post-activation at each layer.'),
      tensor('preactivations', [s.depth], ['layer'], base.z, 'w_l*h_previous before activation.'),
      tensor('slopes', [s.depth], ['layer'], base.slopes, 'Selected local slopes, including ReLU-zero=0 and stored binary64 tanh 1-h².'),
      tensor('dataGradients', [s.depth], ['layer'], dW, 'Distinct parameter partial derivatives of the data half-square.'),
      tensor('totalGradients', [s.depth], ['layer'], total, 'Data gradient plus lambda*w for coupled L2.'),
      tensor('activationAdjoints', [s.depth + 1], ['input_then_layer'], dH, 'Data loss sensitivities to h0 through h_depth; last entry is error.'),
      tensor('preactivationAdjoints', [s.depth], ['layer'], dZ, 'Data loss sensitivities after local activation slope.'),
      ...([['sgdCoupled', sgdCoupled], ['sgdDecoupled', sgdDecoupled], ['adamCoupled', adamCoupled], ['adamW', adamW]] as [string, number[]][]).map(([id, values]) => tensor(id, [s.depth], ['layer'], values, 'One simultaneous update from the starting full vector. Adaptive variants are FIRST steps from zero moments.')),
    ] };
  } catch (error) { return unavailable(error); }
}
