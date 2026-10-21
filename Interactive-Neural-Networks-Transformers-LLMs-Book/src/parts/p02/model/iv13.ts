import { finite, tensor, unavailable, type NumericalResult } from '../../../platform/numerics';
import { optimizerState, optimizerTrace } from './optimizer';

export const DEFAULT_IV13 = Object.freeze({ w: 1, eta: 1 / 8, method: 0, beta: 1 / 2, beta1: 1 / 2, beta2: 1 / 2, epsilon: 1 / 8, steps: 2 });
const objective = (w: number) => finite(finite(w * w, 'w squared') / 2, 'half-square objective');

export function deriveIV13(state: Record<string, number>): NumericalResult {
  try {
    const s = optimizerState(state, DEFAULT_IV13, { w: [-10, 10], eta: [0, 1], method: [0, 1], beta: [0, 0.99], beta1: [0, 0.99], beta2: [0, 0.99], epsilon: [1e-8, 1], steps: [1, 6] }, ['method', 'steps']);
    const { outputs: o, steps, add } = optimizerTrace(s);
    let w = s.w, velocity = 0, m = 0, v = 0, t = 0;
    const initialLoss = objective(w);
    const path = [0, w, initialLoss];
    const memory = [0, velocity, m, v];
    add('initial', 'Start with zero optimizer memory', 'F(w)=w*w/2; g=w; velocity=m=v=t=0', 'All edits recompute from zero memory. Inactive method fields are still validated. Controls show starting inputs, not resumed optimizer history.', { w, method: s.method, eta: s.eta }, { currentW: w, fullLoss: initialLoss, velocity, m, v, t });
    for (let index = 0; index < s.steps; index++) {
      const gradient = w;
      const values: Record<string, number> = { update: index + 1, currentW: w, gradient, oldVelocity: velocity, oldM: m, oldV: v, oldT: t };
      let delta: number;
      if (s.method === 0) {
        const retainedVelocity = finite(s.beta * velocity, 'retained velocity');
        velocity = finite(retainedVelocity + gradient, 'next velocity');
        delta = finite(s.eta * velocity, 'momentum subtracted delta');
        Object.assign(values, { retainedVelocity, velocity });
      } else {
        const gradientSquare = finite(gradient * gradient, 'gradient square');
        const retainedM = finite(s.beta1 * m, 'retained m');
        const newM = finite(finite(1 - s.beta1, '1-beta1') * gradient, 'new m contribution');
        const retainedV = finite(s.beta2 * v, 'retained v');
        const newV = finite(finite(1 - s.beta2, '1-beta2') * gradientSquare, 'new v contribution');
        m = finite(retainedM + newM, 'next m');
        v = finite(retainedV + newV, 'next v');
        t += 1;
        const beta1Power = finite(s.beta1 ** t, 'beta1 to t'), beta2Power = finite(s.beta2 ** t, 'beta2 to t');
        const correction1 = finite(1 - beta1Power, 'first bias correction'), correction2 = finite(1 - beta2Power, 'second bias correction');
        const mHat = finite(m / correction1, 'corrected first moment'), vHat = finite(v / correction2, 'corrected second moment');
        const rootVHat = finite(Math.sqrt(vHat), 'sqrt corrected second moment');
        const denominator = finite(rootVHat + s.epsilon, 'sqrt(vHat) plus epsilon');
        delta = finite(finite(s.eta * mHat, 'eta times mHat') / denominator, 'Adam subtracted delta');
        Object.assign(values, { gradientSquare, retainedM, newM, retainedV, newV, m, v, t, beta1Power, beta2Power, correction1, correction2, mHat, vHat, rootVHat, denominator });
      }
      const nextW = finite(w - delta, 'updated w');
      const fullLossBefore = objective(w), fullLossAfter = objective(nextW);
      Object.assign(values, { velocity, m, v, t, delta, parameterChange: -delta, nextW, fullLossBefore, fullLossAfter, lossChange: finite(fullLossAfter - fullLossBefore, 'objective change') });
      add(`update_${index + 1}`, `${s.method === 0 ? 'Classic momentum' : 'Standard Adam'} update ${index + 1}`,
        s.method === 0 ? 'velocity=beta*oldVelocity+g; delta=eta*velocity; nextW=currentW-delta' : 'm=beta1*oldM+(1-beta1)*g; v=beta2*oldV+(1-beta2)*g^2; t=oldT+1; mHat=m/(1-beta1^t); vHat=v/(1-beta2^t); delta=eta*mHat/(sqrt(vHat)+epsilon); nextW=currentW-delta',
        'Evaluate g at the old w, update memory, then subtract delta exactly once. F is freshly recomputed. t counts Adam moment updates; it stays zero for the inactive Adam state in momentum mode. The update number counts either method.',
        { currentW: w, eta: s.eta, beta: s.beta, beta1: s.beta1, beta2: s.beta2, epsilon: s.epsilon, oldVelocity: values.oldVelocity, oldM: values.oldM, oldV: values.oldV, oldT: values.oldT }, values);
      w = nextW;
      path.push(index + 1, w, fullLossAfter);
      memory.push(t, velocity, m, v);
    }
    return { status: 'defined', outputs: { finalW: w, finalLoss: objective(w), initialLoss, totalLossChange: finite(objective(w) - initialLoss, 'total objective change'), ...o }, steps, tensors: [
      tensor('path', [s.steps + 1, 3], ['time', 'update_w_full_loss'], path, 'Initial point and actual finite updates. Columns: update index, w, F(w). Editor bounds do not clip later w.'),
      tensor('optimizerMemory', [s.steps + 1, 4], ['time', 't_velocity_m_v'], memory, 'Zero initial state, then full persistent optimizer memory after each move. Inactive method memory remains zero; t is the Adam timestep.'),
    ] };
  } catch (error) { return unavailable(error); }
}
