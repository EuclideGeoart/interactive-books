import { finite, tensor, unavailable, type NumericalResult } from '../../../platform/numerics';
import { componentState, componentTrace, RESIDUAL_DEFAULTS, sameShapeAdd } from './components';

export const DEFAULT_IV30 = Object.freeze({ ...RESIDUAL_DEFAULTS });
export function deriveIV30(state: Record<string, number>): NumericalResult {
  try {
    const s = componentState(state, 30), trace = componentTrace(), { B, T, residual } = s;
    trace.add('setup', 'Validate all residual-probe inputs', 'D=2; X,g[B,T,D]; W[InputD,OutputD]; Y=residual*X+XW+b; L=sum(g*Y)',
      'All 33 fields, including inactive slots, are checked before selecting the active prefix. g is the fixed editable upstream derivative of a signed linear probe, not a target or probability.',
      s, { B, T, D: 2, residual });
    const X: number[] = [], g: number[] = [], W = [s.w00, s.w01, s.w10, s.w11], bias = [s.b0, s.b1];
    for (let b = 0; b < B; b++) for (let t = 0; t < T; t++) for (let d = 0; d < 2; d++) {
      X.push(s[`x${b}${t}${d}`]); g.push(s[`g${b}${t}${d}`]);
    }
    const F: number[] = [], Skip: number[] = [];
    for (let b = 0; b < B; b++) for (let t = 0; t < T; t++) for (let d = 0; d < 2; d++) {
      const offset = (b * T + t) * 2, x0 = X[offset], x1 = X[offset + 1], w0 = W[d], w1 = W[2 + d];
      const product0 = finite(x0 * w0, 'branch product0'), product1 = finite(x1 * w1, 'branch product1');
      const sum = finite(product0 + product1, 'branch sum'), branch = finite(sum + bias[d], 'branch bias addition');
      F.push(branch);
      trace.add(`branch_${b}_${t}_${d}`, `F[${b},${t},${d}]: two products and a bias`, 'product0=x0*w0; product1=x1*w1; sum=product0+product1; branch=sum+bias',
        'Each token uses both input features and the same row-weight matrix. There is no forward token mixing.',
        { b, t, d, x0, x1, w0, w1, bias: bias[d] }, { product0, product1, sum, branch });
    }
    for (const x of X) Skip.push(finite(residual * x, 'skip coordinate'));
    const shape = [B, T, 2], axes = ['B', 'T', 'D'];
    const xTensor = tensor('X', shape, axes, X, 'Active feature-last token rows; all stored slots validated before selection.');
    const fTensor = tensor('F', shape, axes, F, 'XW+b: each branch coordinate saves both products, their sum and the bias addition.');
    const skipTensor = tensor('Skip', shape, axes, Skip, 'residual*X: exact 0/1 switch for the identity path.');
    const yTensor = sameShapeAdd('Y', skipTensor, fTensor), Y = yTensor.values as number[];
    for (let b = 0; b < B; b++) for (let t = 0; t < T; t++) for (let d = 0; d < 2; d++) {
      const n = (b * T + t) * 2 + d;
      trace.add(`residual_${b}_${t}_${d}`, `Y[${b},${t},${d}]: add equal named shapes`, 'skip=residual*x; value=skip+branch',
        'The actual sameShapeAdd helper checked every dimension and axis name. Equal storage length alone is insufficient; broadcasting is forbidden.',
        { b, t, d, x: X[n], branch: F[n], residual }, { skip: Skip[n], value: Y[n] });
    }
    let L = 0;
    for (let b = 0; b < B; b++) for (let t = 0; t < T; t++) for (let d = 0; d < 2; d++) {
      const n = (b * T + t) * 2 + d, previous = L, product = finite(g[n] * Y[n], 'probe product');
      L = finite(previous + product, 'probe running sum');
      trace.add(`probe_${b}_${t}_${d}`, `L: accumulate g[${b},${t},${d}] times Y`, 'product=g*y; running=previous+product',
        'This signed scalar starts at zero and sums in ascending batch/token/feature order. Its derivative with respect to Y is exactly the edited g.',
        { b, t, d, g: g[n], y: Y[n], previous }, { product, running: L });
    }
    const dXBranch: number[] = [], dXSkip: number[] = [];
    for (let b = 0; b < B; b++) for (let t = 0; t < T; t++) for (let d = 0; d < 2; d++) {
      const n = (b * T + t) * 2 + d, offset = (b * T + t) * 2, g0 = g[offset], g1 = g[offset + 1];
      const w0 = W[d * 2], w1 = W[d * 2 + 1];
      const product0 = finite(g0 * w0, 'backward product0'), product1 = finite(g1 * w1, 'backward product1');
      const branchGradient = finite(product0 + product1, 'branch VJP'), skipGradient = finite(residual * g[n], 'identity VJP');
      const gradient = finite(branchGradient + skipGradient, 'input VJP');
      dXBranch.push(branchGradient); dXSkip.push(skipGradient);
      trace.add(`backward_${b}_${t}_${d}`, `dX[${b},${t},${d}]: combine branch and identity VJPs`, 'product0=g0*w0; product1=g1*w1; branchGradient=product0+product1; skipGradient=residual*g; gradient=branchGradient+skipGradient',
        'Input feature d receives contributions from both output features through W[d,e], plus its own identity path. The paths can cancel; residuals do not guarantee gradient stability.',
        { b, t, d, g0, g1, w0, w1, g: g[n], residual }, { product0, product1, branchGradient, skipGradient, gradient });
    }
    const branchGradientTensor = tensor('dXBranch', shape, axes, dXBranch, 'g times row weights transposed: sum_e g[b,t,e]*W[d,e].');
    const skipGradientTensor = tensor('dXSkip', shape, axes, dXSkip, 'residual*g: separate identity-path VJP.');
    const gradientTensor = sameShapeAdd('dX', branchGradientTensor, skipGradientTensor), dX = gradientTensor.values as number[];
    const dW: number[] = [], db: number[] = [];
    for (let d = 0; d < 2; d++) for (let e = 0; e < 2; e++) {
      let running = 0;
      for (let b = 0; b < B; b++) for (let t = 0; t < T; t++) {
        const offset = (b * T + t) * 2, x = X[offset + d], upstream = g[offset + e], previous = running;
        const product = finite(x * upstream, 'shared weight product'); running = finite(previous + product, 'shared weight sum');
        trace.add(`weight_grad_${b}_${t}_${d}_${e}`, `dW[${d},${e}]: add batch ${b}, token ${t}`, 'product=x*g; running=previous+product',
          'W[d,e] is reused by every active token and batch, so their derivatives sum in ascending b/t order. This reuse is not forward token mixing.',
          { b, t, d, e, x, g: upstream, previous }, { product, running });
      }
      dW.push(running);
    }
    for (let e = 0; e < 2; e++) {
      let running = 0;
      for (let b = 0; b < B; b++) for (let t = 0; t < T; t++) {
        const upstream = g[(b * T + t) * 2 + e], previous = running;
        running = finite(previous + upstream, 'shared bias sum');
        trace.add(`bias_grad_${b}_${t}_${e}`, `db[${e}]: add batch ${b}, token ${t}`, 'running=previous+g',
          'Every active use of the same bias contributes its upstream derivative. Residual toggling cannot change this sum or dW.',
          { b, t, e, g: upstream, previous }, { running });
      }
      db.push(running);
    }
    const aliases: Record<string, number> = {};
    for (const [name, values] of [['y', Y], ['dx', dX]] as const)
      for (let b = 0; b < B; b++) for (let t = 0; t < T; t++) for (let d = 0; d < 2; d++) aliases[`${name}${b}${t}${d}`] = values[(b * T + t) * 2 + d];
    for (let d = 0; d < 2; d++) for (let e = 0; e < 2; e++) aliases[`gw${d}${e}`] = dW[d * 2 + e];
    for (let e = 0; e < 2; e++) aliases[`gb${e}`] = db[e];
    return { status: 'defined', outputs: { L, B, T, residual, ...aliases, ...trace.outputs }, steps: trace.steps, tensors: [
      xTensor,
      tensor('W', [2, 2], ['InputD', 'OutputD'], W, 'Feature-last row weights: F_e=X_0*W_0e+X_1*W_1e+b_e.'),
      tensor('b', [2], ['OutputD'], bias, 'Shared output-feature bias.'),
      tensor('g', shape, axes, g, 'Editable fixed upstream derivative dL/dY of the actual linear probe L.'),
      fTensor, skipTensor, yTensor, branchGradientTensor, skipGradientTensor, gradientTensor,
      tensor('dW', [2, 2], ['InputD', 'OutputD'], dW, 'Sum_b,t X[b,t,d]*g[b,t,e], without averaging.'),
      tensor('db', [2], ['OutputD'], db, 'Sum_b,t g[b,t,e], without averaging.'),
    ] };
  } catch (error) { return unavailable(error); }
}
