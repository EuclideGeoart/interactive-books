import { tensor, unavailable, type NumericalResult, type TensorRecord } from '../../../platform/numerics';
import { attendHeads, headTrace, joinHeads, OUTPUT_HEAD_DEFAULTS, projectHeads } from '../../p06/model/heads';
import { blockState, BLOCK_DEFAULTS } from './block';
import { componentTrace, featureNorm, sameShapeAdd, type ComponentTrace } from './components';
import { feedForward } from './ffn';

export const DEFAULT_IV33 = Object.freeze({ ...BLOCK_DEFAULTS });

function normalize(s: Record<string, number>, input: TensorRecord, stage: 'n1' | 'n2', trace: ComponentTrace) {
  const { B, T } = s, id = stage === 'n1' ? 'N1' : 'N2', gamma = [s[`${stage}gamma0`], s[`${stage}gamma1`]], beta = [s[`${stage}beta0`], s[`${stage}beta1`]];
  const values: number[] = [], normalized: number[] = [], centered: number[] = [], mean: number[] = [], variance: number[] = [], denominator: number[] = [];
  const aliases: Record<string, number> = {};
  for (let b = 0; b < B; b++) for (let t = 0; t < T; t++) {
    const offset = (b * T + t) * 2;
    const row = featureNorm('layer', `${stage}_${b}_${t}`, (input.values as number[]).slice(offset, offset + 2), gamma, beta, s[`${stage}epsilon`], trace);
    values.push(...row.values); normalized.push(...row.normalized); centered.push(row.statistics.centered0, row.statistics.centered1);
    mean.push(row.statistics.mean); variance.push(row.statistics.variance); denominator.push(row.statistics.denominator);
    for (let d = 0; d < 2; d++) aliases[`${stage}${b}${t}${d}`] = row.values[d];
  }
  const shape = [B, T, 2], axes = ['B', 'T', 'D'], statisticShape = [B, T, 1], statisticAxes = ['B', 'T', 'Statistic'];
  const output = tensor(id, shape, axes, values, `${id}: this stage's feature-only LayerNorm affine output.`);
  return { output, aliases, tensors: [
    tensor(`${id}Gamma`, [2], ['D'], gamma, `${id} independent shared per-feature scales.`),
    tensor(`${id}Beta`, [2], ['D'], beta, `${id} independent shared per-feature offsets.`),
    tensor(`${id}Mean`, statisticShape, statisticAxes, mean, `${id} per-token feature mean; no token/batch averaging.`),
    tensor(`${id}Variance`, statisticShape, statisticAxes, variance, `${id} per-token population variance over D=2 features.`),
    tensor(`${id}Denominator`, statisticShape, statisticAxes, denominator, `${id} sqrt(variance+${stage}epsilon).`),
    tensor(`${id}Centered`, shape, axes, centered, `${input.id} minus this stage's per-token mean.`),
    tensor(`${id}Normalized`, shape, axes, normalized, `${id} centered features divided by the saved denominator, before gamma/beta.`), output,
  ] };
}

function residual(id: 'R1' | 'Y', prefix: 'r1' | 'r2', skip: TensorRecord, branch: TensorRecord, trace: ComponentTrace) {
  const output = sameShapeAdd(id, skip, branch), [B, T] = output.shape;
  for (let b = 0; b < B; b++) for (let t = 0; t < T; t++) for (let d = 0; d < 2; d++) {
    const offset = (b * T + t) * 2 + d;
    trace.add(`${prefix}_${b}_${t}_${d}`, `${id}[${b},${t},${d}]: skip plus branch`, 'value=skip+branch',
      'Actual same-shape addition with identical B,T,D axes; the residual is always on and does not broadcast.',
      { b, t, d, skip: skip.values[offset] as number, branch: branch.values[offset] as number }, { value: output.values[offset] as number });
  }
  return output;
}

export function deriveIV33(state: Record<string, number>): NumericalResult {
  try {
    const s = blockState(state), trace = componentTrace(), { B, T, H, Dk, Dv, mode, n1epsilon, n2epsilon } = s;
    trace.add('setup', 'Validate the complete pre-norm block inputs', 'N1=LN1(X); A=MHA(N1,mask); R1=X+A; N2=LN2(R1); F=FFN(N2); Y=R1+F',
      'All 81 raw fields are validated. LN1 and LN2 are independent feature normalizations; M=3 hidden features differs from H attention heads. Both residuals are always on. Any fully masked attention query makes the entire block unavailable.',
      s, { B, T, D: 2, H, Dk, Dv, M: 3, mode, n1epsilon, n2epsilon });
    const raw: number[] = [];
    for (let b = 0; b < B; b++) for (let t = 0; t < T; t++) for (let d = 0; d < 2; d++) raw.push(s[`x${b}${t}${d}`]);
    const X = tensor('X', [B, T, 2], ['B', 'T', 'D'], raw, 'Original raw block input retained on the first residual skip.'), n1 = normalize(s, X, 'n1', trace);
    const attentionState = Object.fromEntries(Object.keys(OUTPUT_HEAD_DEFAULTS).map(key => [key, s[key]]));
    for (let b = 0; b < B; b++) for (let t = 0; t < T; t++) for (let d = 0; d < 2; d++)
      attentionState[`x${b}${t}${d}`] = n1.output.values[(b * T + t) * 2 + d] as number;
    // Derived N1 is finite kernel input, not a raw state: do not reapply headState's [-4,4] bounds.
    const child = headTrace(), projected = projectHeads(attentionState, child), attended = attendHeads(attentionState, projected, child), joined = joinHeads(attentionState, attended, child);
    for (const step of child.steps) if (step.id !== 'setup')
      trace.add(`attn_${step.id}`, `Attention: ${step.label}`, step.equation, step.explanation, step.inputs, step.outputs);
    const attentionTensors: TensorRecord[] = [...projected.tensors, ...attended.tensors, ...joined.tensors].map(record => ({
      ...record, id: `Attn${record.id}`, shape: [...record.shape], axes: [...record.axes], values: [...record.values],
    }));
    const A = attentionTensors.find(record => record.id === 'AttnY')!, R1 = residual('R1', 'r1', X, A, trace);
    const n2 = normalize(s, R1, 'n2', trace), ffn = feedForward(s, n2.output, trace), Y = residual('Y', 'r2', R1, ffn.output, trace);
    const final: Record<string, number> = {}, r1Aliases: Record<string, number> = {}, attentionAliases: Record<string, number> = {}, ffnAliases: Record<string, number> = {};
    for (let b = 0; b < B; b++) for (let t = 0; t < T; t++) for (let d = 0; d < 2; d++) {
      const offset = (b * T + t) * 2 + d;
      final[`y${b}${t}${d}`] = Y.values[offset] as number; r1Aliases[`r1${b}${t}${d}`] = R1.values[offset] as number;
    }
    for (const stage of [projected, attended, joined]) for (const [key, value] of Object.entries(stage.aliases)) attentionAliases[`attn_${key}`] = value;
    for (const [key, value] of Object.entries(ffn.aliases)) ffnAliases[`ff_${key}`] = value;
    return { status: 'defined', outputs: { ...final, B, T, H, Dk, Dv, M: 3, ...n1.aliases, ...attentionAliases, ...r1Aliases, ...n2.aliases, ...ffnAliases, ...trace.outputs },
      steps: trace.steps, tensors: [X, ...n1.tensors, ...attentionTensors, R1, ...n2.tensors, ...ffn.tensors, Y] };
  } catch (error) { return unavailable(error); }
}
