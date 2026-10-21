import { unavailable, type NumericalResult } from '../../../platform/numerics';
import { DEFAULT_DAG, DAG_EDGES, forwardDAG, dagTensors } from './dag';

export const DEFAULT_IV06 = DEFAULT_DAG;
export function deriveIV06(state: Record<string, number>): NumericalResult {
  try {
    const { outputs, steps } = forwardDAG(state);
    for (const edge of DAG_EDGES) steps.push({
      id: `local_${edge.id}`, label: `Local derivative: ${edge.id}`,
      equation: edge.formula,
      explanation: `Hold the other operand slot fixed. This edge factor is not the total loss derivative with respect to ${edge.source}.`,
      inputs: { ...steps.find(step => step.id === `forward_${edge.target}`)!.inputs },
      outputs: { localFactor: outputs[`local_${edge.id}`] },
    });
    return { status: 'defined', outputs, steps, tensors: dagTensors(outputs, steps) };
  } catch (error) { return unavailable(error); }
}
