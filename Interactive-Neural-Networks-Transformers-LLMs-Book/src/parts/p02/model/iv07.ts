import { finite, tensor, unavailable, type NumericalResult } from '../../../platform/numerics';
import { DEFAULT_DAG, DAG_EDGES, REVERSE_EDGES, adjointKey, forwardDAG, dagTensors } from './dag';

export const DEFAULT_IV07 = DEFAULT_DAG;
export function deriveIV07(state: Record<string, number>): NumericalResult {
  try {
    const { outputs, steps } = forwardDAG(state);
    const adjoints: Record<string, number> = { loss: 1, error: 0, prediction: 0, r: 0, s: 0, q: 0, x: 0, w: 0, b: 0, y: 0 };
    steps.push({ id: 'seed_loss', label: 'Reverse: seed loss', equation: 'adjLoss=1; all other accumulators=0', explanation: 'A unit change of loss changes itself by one unit. No parameter is updated.', inputs: { loss: outputs.loss }, outputs: { adjLoss: 1, adjQ: 0 } });
    for (const id of REVERSE_EDGES) {
      const edge = DAG_EDGES.find(edge => edge.id === id)!;
      const downstreamAdjoint = adjoints[edge.target];
      const localFactor = outputs[`local_${id}`];
      const prior = adjoints[edge.source];
      const contribution = finite(downstreamAdjoint * localFactor, `contribution_${id}`);
      const accumulator = finite(prior + contribution, `after_${id}`);
      adjoints[edge.source] = accumulator;
      outputs[`contribution_${id}`] = contribution;
      outputs[`before_${id}`] = prior;
      outputs[`after_${id}`] = accumulator;
      steps.push({ id: `reverse_${id}`, label: `Reverse edge: ${id}`, equation: `${adjointKey(edge.source)} += ${adjointKey(edge.target)} * local_${id}`, explanation: `Add this one ${edge.target} → ${edge.source} contribution. Do not propagate from q until r_q, s_left and s_right have all arrived.`, inputs: { downstreamAdjoint, localFactor, prior }, outputs: { contribution, accumulator, [adjointKey(edge.source)]: accumulator } });
    }
    for (const [node, value] of Object.entries(adjoints)) outputs[adjointKey(node)] = value;
    outputs.qFromR = outputs.contribution_r_q;
    outputs.qFromSLeft = outputs.contribution_s_left;
    outputs.qFromSRight = outputs.contribution_s_right;
    outputs.qAfterR = outputs.after_r_q;
    outputs.qAfterSLeft = outputs.after_s_left;
    outputs.qAfterSRight = outputs.after_s_right;
    const values = [outputs.adjX, outputs.adjW, outputs.adjB, outputs.adjY];
    const orderedOutputs = { loss: outputs.loss, adjQ: outputs.adjQ, adjW: outputs.adjW, adjX: outputs.adjX, ...outputs };
    return { status: 'defined', outputs: orderedOutputs, steps, tensors: [
      ...dagTensors(orderedOutputs, steps),
      tensor('inputJacobian', [1, 4], ['loss_component', 'input_component'], values, 'J=dL/d[x,w,b,y], in that order; scalar-output Jacobian row.'),
      tensor('seedRow', [1, 1], ['seed_row', 'loss_component'], [1], 'Unit row seed for reverse VJP.'),
      tensor('vjpRow', [1, 4], ['seed_row', 'input_component'], values, 'seedRow * inputJacobian; row VJP.'),
      tensor('inputGradient', [4, 1], ['input_component', 'column'], values, 'Transpose of vjpRow; column gradient in x,w,b,y order.'),
    ] };
  } catch (error) { return unavailable(error); }
}
