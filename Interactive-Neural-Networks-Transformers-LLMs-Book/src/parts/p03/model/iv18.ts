import { finite, sigmoid, tensor, unavailable, type NumericalResult } from '../../../platform/numerics';
import { EMBEDDING_DEFAULTS, embeddingRows, embeddingState, embeddingTrace } from './embedding';

export const DEFAULT_IV18 = Object.freeze({ ...EMBEDDING_DEFAULTS, T: 3, i0: 2, i1: 0, i2: 2, y0: 1, y1: 0, y2: 1, u0: 1, u1: 0, b: -1, eta: 0.25, steps: 1 });

export function deriveIV18(state: Record<string, number>): NumericalResult {
  try {
    const bounds: Record<string, [number, number]> = Object.fromEntries([...Object.keys(EMBEDDING_DEFAULTS), 'u0', 'u1', 'b'].map(k => [k, [-4, 4]]));
    for (let t = 0; t < 3; t++) { bounds[`i${t}`] = [0, 2]; bounds[`y${t}`] = [0, 1]; }
    const s = embeddingState(state, DEFAULT_IV18, { ...bounds, T: [1, 3], eta: [0, 1], steps: [1, 3] }, ['T', 'steps', 'i0', 'i1', 'i2', 'y0', 'y1', 'y2']);
    const ids = Array.from({ length: s.T }, (_, t) => s[`i${t}`]), targets = ids.map((_, t) => s[`y${t}`]);
    let E = embeddingRows(s), U = [s.u0, s.u1], bias = s.b;
    const initialE = [...E];
    const { outputs, steps, add } = embeddingTrace();
    const tensors = [tensor('initialE', [3, 2], ['Vocab', 'D'], E, 'Starting embedding parameters.'), tensor('initialU', [1, 2], ['Output', 'D'], U, 'Mathematical output row u; h is stored as a feature row, so z=h*u^T+b.')];
    const idTensor = tensor('ids', [1, s.T], ['B', 'T'], ids, 'Discrete routing IDs, no ID derivative.'); idTensor.dtype = 'int32'; tensors.push(idTensor);
    tensors.push(tensor('targets', [1, s.T], ['B', 'T'], targets, 'Binary target at each active position.'));
    function forward(e: number[], u: number[], b: number, prefix: string) {
      const X: number[] = [], z: number[] = [], p: number[] = [], losses: number[] = [];
      let sum = 0;
      for (let t = 0; t < s.T; t++) {
        const id = ids[t], h0 = e[2 * id], h1 = e[2 * id + 1]; X.push(h0, h1);
        const term0 = finite(u[0] * h0, 'u0*h0'), term1 = finite(u[1] * h1, 'u1*h1');
        z[t] = finite(finite(term0 + term1, 'readout sum') + b, 'logit'); p[t] = finite(sigmoid(z[t]), 'probability');
        const positive = Math.max(z[t], 0), targetTerm = finite(z[t] * targets[t], 'z*y');
        const tail = finite(Math.exp(-Math.abs(z[t])), 'exp tail'), logTail = finite(Math.log1p(tail), 'log1p tail');
        losses[t] = finite(finite(positive - targetTerm, 'BCE linear term') + logTail, 'BCE from logit'); sum = finite(sum + losses[t], 'loss sum');
        add(`${prefix}_position_${t}`, `${prefix}: forward position ${t}`, 'h=E[id]; z=u0*h0+u1*h1+b; p=sigmoid(z); BCE=max(z,0)-z*y+log1p(exp(-abs(z)))', 'Read the entire current parameter snapshot. Loss is evaluated from logits, never log of a rounded probability.',
          { t, ID: id, h0, h1, u0: u[0], u1: u[1], b, y: targets[t] }, { [`${prefix}_z${t}`]: z[t], [`${prefix}_p${t}`]: p[t], [`${prefix}_BCE${t}`]: losses[t] });
      }
      const loss = finite(sum / s.T, 'mean loss');
      add(`${prefix}_loss`, `${prefix}: mean position loss`, 'loss=sum(BCE_t)/T', 'Average once over positions. There is no feature-count divisor and no occurrence-count divisor.', { sum, T: s.T }, { [`${prefix}_loss`]: loss });
      tensors.push(tensor(`${prefix}_X`, [1, s.T, 2], ['B', 'T', 'D'], X, `${prefix}: freshly gathered features.`), tensor(`${prefix}_logits`, [1, s.T], ['B', 'T'], z, `${prefix}: actual logits.`), tensor(`${prefix}_probabilities`, [1, s.T], ['B', 'T'], p, `${prefix}: stable sigmoid outputs.`));
      return { X, z, p, loss };
    }
    let current = forward(E, U, bias, 'initial');
    const initialLoss = current.loss, lossHistory = [initialLoss], EHistory = [...E], UHistory = [...U], bHistory = [bias];
    const initialGradients: Record<string, number> = {};
    for (let k = 1; k <= s.steps; k++) {
      const dE = Array<number>(6).fill(0), dU = [0, 0], dZ: number[] = []; let dB = 0;
      for (let t = 0; t < s.T; t++) {
        dZ[t] = finite(finite(current.p[t] - targets[t], 'p-y') / s.T, 'dZ');
        const contribution: Record<string, number> = {};
        for (let d = 0; d < 2; d++) {
          const c = finite(dZ[t] * U[d], 'embedding contribution');
          dE[2 * ids[t] + d] = finite(dE[2 * ids[t] + d] + c, 'scatter-add row sum');
          const readoutContribution = finite(dZ[t] * current.X[2 * t + d], 'readout contribution');
          dU[d] = finite(dU[d] + readoutContribution, 'readout sum');
          Object.assign(contribution, { [`contribution${d}`]: c, [`runningE${ids[t]}${d}`]: dE[2 * ids[t] + d], [`readoutContribution${d}`]: readoutContribution, [`runningU${d}`]: dU[d] });
        }
        dB = finite(dB + dZ[t], 'bias gradient');
        add(`step${k}_scatter_${t}`, `Update ${k}: scatter-ADD position ${t}`, 'dZ=(p-y)/T; dE[id,d]+=dZ*u_d; dU_d+=dZ*h_d; dB+=dZ', 'All contributions use the same old E, u and b. Add repeated occurrences into a shared parameter row before changing any parameter.', { t, ID: ids[t], p: current.p[t], y: targets[t], T: s.T, oldU0: U[0], oldU1: U[1], h0: current.X[2 * t], h1: current.X[2 * t + 1] }, { [`step${k}_dZ${t}`]: dZ[t], ...contribution, runningB: dB });
      }
      const gradient: Record<string, number> = { dU0: dU[0], dU1: dU[1], dB };
      dE.forEach((v, j) => { gradient[`dE${Math.floor(j / 2)}${j % 2}`] = v; }); dZ.forEach((v, t) => { gradient[`dZ${t}`] = v; });
      if (k === 1) Object.assign(initialGradients, gradient);
      add(`step${k}_gradients`, `Update ${k}: complete OLD-parameter gradients`, 'dE[r,d]=sum_{t:id_t=r}(dZ_t*u_d)', 'Rows absent from the active IDs have exactly zero data gradient. Summation is over positions, never an average over occurrences.', { eta: s.eta }, Object.fromEntries(Object.entries(gradient).map(([key, v]) => [`step${k}_${key}`, v])));
      tensors.push(tensor(`step${k}_dE`, [3, 2], ['Vocab', 'D'], dE, `Update ${k}: old-snapshot scatter sums.`), tensor(`step${k}_dU`, [1, 2], ['Output', 'D'], dU, `Update ${k}: old-snapshot classifier gradient.`), tensor(`step${k}_dZ`, [1, s.T], ['B', 'T'], dZ, `Update ${k}: mean-loss logit derivatives.`));
      const oldParameters: Record<string, number> = { eta: s.eta, oldU0: U[0], oldU1: U[1], oldB: bias, ...gradient };
      E.forEach((v, j) => { oldParameters[`oldE${Math.floor(j / 2)}${j % 2}`] = v; });
      E = E.map((v, j) => finite(v - finite(s.eta * dE[j], 'eta*dE'), 'updated E'));
      U = U.map((v, d) => finite(v - finite(s.eta * dU[d], 'eta*dU'), 'updated U'));
      bias = finite(bias - finite(s.eta * dB, 'eta*dB'), 'updated bias');
      const updated: Record<string, number> = { [`step${k}_b`]: bias, [`step${k}_u0`]: U[0], [`step${k}_u1`]: U[1] };
      E.forEach((v, j) => { updated[`step${k}_e${Math.floor(j / 2)}${j % 2}`] = v; });
      add(`step${k}_update`, `Update ${k}: simultaneous SGD`, 'Enew=Eold-eta*dE; unew=uold-eta*dU; bnew=bold-eta*dB', 'Every gradient was finished before this update. History is actual finite arithmetic, including weights outside the editor range; nothing is clamped. Histories start from the controls, not a resumable intermediate state.', oldParameters, updated);
      current = forward(E, U, bias, `step${k}`);
      lossHistory.push(current.loss); EHistory.push(...E); UHistory.push(...U); bHistory.push(bias);
    }
    const finalParameters: Record<string, number> = { finalU0: U[0], finalU1: U[1], finalB: bias };
    E.forEach((v, j) => { finalParameters[`finalE${Math.floor(j / 2)}${j % 2}`] = v; });
    tensors.push(tensor('finalE', [3, 2], ['Vocab', 'D'], E, 'Actual final embedding parameters.'), tensor('finalU', [1, 2], ['Output', 'D'], U, 'Actual final classifier row.'), tensor('lossHistory', [s.steps + 1], ['Snapshot'], lossHistory, 'Initial loss followed by fresh loss after each full update.'), tensor('EHistory', [s.steps + 1, 3, 2], ['Snapshot', 'Vocab', 'D'], EHistory, 'Detached full embedding snapshots, initial first.'), tensor('UHistory', [s.steps + 1, 1, 2], ['Snapshot', 'Output', 'D'], UHistory, 'Detached classifier rows, initial first.'), tensor('bHistory', [s.steps + 1], ['Snapshot'], bHistory, 'Initial and actual updated biases.'));
    const updatedRows = [0, 1, 2].filter(r => E[2 * r] !== initialE[2 * r] || E[2 * r + 1] !== initialE[2 * r + 1]).length;
    return { status: 'defined', outputs: { initialLoss, finalLoss: current.loss, steps: s.steps, updatedRows, ...outputs, ...initialGradients, ...finalParameters }, steps, tensors };
  } catch (error) { return unavailable(error); }
}
