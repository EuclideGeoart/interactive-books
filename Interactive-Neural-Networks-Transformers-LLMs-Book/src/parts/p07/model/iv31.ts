import { tensor, unavailable, type NumericalResult } from '../../../platform/numerics';
import { componentState, componentTrace, featureNorm, NORM_DEFAULTS } from './components';

export const DEFAULT_IV31 = Object.freeze({ ...NORM_DEFAULTS });
export function deriveIV31(state: Record<string, number>): NumericalResult {
  try {
    const s = componentState(state, 31), trace = componentTrace(), { B, T, epsilon } = s;
    trace.add('setup', 'Validate all feature-normalization inputs', 'D=2; normalize each X[b,t,:] independently; epsilon>0 inside sqrt',
      'All 19 stored fields are validated, including inactive X. Both LN and scale-only RMS are always computed. Epsilon=3 is a hand-friendly teaching default, not a production recommendation.',
      s, { B, T, D: 2, epsilon });
    const X: number[] = [], gamma = [s.gamma0, s.gamma1], beta = [s.beta0, s.beta1];
    for (let b = 0; b < B; b++) for (let t = 0; t < T; t++) for (let d = 0; d < 2; d++) X.push(s[`x${b}${t}${d}`]);
    const LN: number[] = [], LNNormalized: number[] = [], centered: number[] = [], mean: number[] = [], variance: number[] = [], lnDenominator: number[] = [];
    const RMS: number[] = [], RMSNormalized: number[] = [], meanSquare: number[] = [], rmsDenominator: number[] = [];
    for (let b = 0; b < B; b++) for (let t = 0; t < T; t++) {
      const offset = (b * T + t) * 2;
      const row = featureNorm('layer', `ln_${b}_${t}`, X.slice(offset, offset + 2), gamma, beta, epsilon, trace);
      LN.push(...row.values); LNNormalized.push(...row.normalized);
      centered.push(row.statistics.centered0, row.statistics.centered1);
      mean.push(row.statistics.mean); variance.push(row.statistics.variance); lnDenominator.push(row.statistics.denominator);
    }
    for (let b = 0; b < B; b++) for (let t = 0; t < T; t++) {
      const offset = (b * T + t) * 2;
      const row = featureNorm('rms', `rms_${b}_${t}`, X.slice(offset, offset + 2), gamma, beta, epsilon, trace);
      RMS.push(...row.values); RMSNormalized.push(...row.normalized);
      meanSquare.push(row.statistics.meanSquare); rmsDenominator.push(row.statistics.denominator);
    }
    const aliases: Record<string, number> = {};
    for (const [name, values] of [['ln', LN], ['rms', RMS]] as const)
      for (let b = 0; b < B; b++) for (let t = 0; t < T; t++) for (let d = 0; d < 2; d++) aliases[`${name}${b}${t}${d}`] = values[(b * T + t) * 2 + d];
    for (let b = 0; b < B; b++) for (let t = 0; t < T; t++) {
      const n = b * T + t;
      aliases[`mu${b}${t}`] = mean[n]; aliases[`var${b}${t}`] = variance[n]; aliases[`ms${b}${t}`] = meanSquare[n];
    }
    const shape = [B, T, 2], axes = ['B', 'T', 'D'], statisticShape = [B, T, 1], statisticAxes = ['B', 'T', 'Statistic'];
    return { status: 'defined', outputs: { B, T, epsilon, ...aliases, ...trace.outputs }, steps: trace.steps, tensors: [
      tensor('X', shape, axes, X, 'Feature-last active rows, two features per token.'),
      tensor('gamma', [2], ['D'], gamma, 'Per-feature scale shared across batches and tokens, used by both variants.'),
      tensor('beta', [2], ['D'], beta, 'Per-feature offset used only by LN; validated but never applied to scale-only RMS.'),
      tensor('mean', statisticShape, statisticAxes, mean, 'LN sum of two features divided by D=2, separately per token.'),
      tensor('variance', statisticShape, statisticAxes, variance, 'Population variance: sum of centered feature squares divided by 2, not 1.'),
      tensor('lnDenominator', statisticShape, statisticAxes, lnDenominator, 'sqrt(variance+epsilon); epsilon is strictly positive and inside sqrt.'),
      tensor('centered', shape, axes, centered, 'X minus that token’s feature mean.'),
      tensor('LNNormalized', shape, axes, LNNormalized, 'centered/sqrt(variance+epsilon), before gamma and beta.'),
      tensor('LN', shape, axes, LN, 'gamma*LNNormalized+beta; no promise of output zero mean or unit variance.'),
      tensor('meanSquare', statisticShape, statisticAxes, meanSquare, 'RMS sum of original feature squares divided by 2, with no mean subtraction.'),
      tensor('rmsDenominator', statisticShape, statisticAxes, rmsDenominator, 'sqrt(meanSquare+epsilon).'),
      tensor('RMSNormalized', shape, axes, RMSNormalized, 'Original X divided by the token’s rmsDenominator.'),
      tensor('RMS', shape, axes, RMS, 'gamma*RMSNormalized; standard scale-only RMS has no beta addition.'),
    ] };
  } catch (error) { return unavailable(error); }
}
