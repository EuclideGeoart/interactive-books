import { bounded, finite, tensor, unavailable, type NumericalResult, type StepRecord } from '../../../platform/numerics';
import { traceTensors } from './support';

export const DEFAULT_IV03 = Object.freeze({ z: 0 });

export function deriveIV03(state: Record<string, number>): NumericalResult {
  try {
    const z = bounded(state.z, -40, 40, 'z');
    const relu = finite(Math.max(0, z), 'relu');
    const reluSlope = z > 0 ? 1 : 0;
    const sigmoidArgument = finite(z >= 0 ? -z : z, 'sigmoid argument');
    const sigmoidExp = finite(Math.exp(sigmoidArgument), 'sigmoid exponential');
    const sigmoidDenominator = finite(1 + sigmoidExp, 'sigmoid denominator');
    const sigmoidValue = finite(z >= 0 ? 1 / sigmoidDenominator : sigmoidExp / sigmoidDenominator, 'sigmoid');
    const sigmoidComplement = finite(1 - sigmoidValue, 'sigmoid complement');
    const sigmoidSlope = finite(sigmoidValue * sigmoidComplement, 'sigmoid slope');
    const tanh = finite(Math.tanh(z), 'tanh');
    const tanhSquared = finite(tanh * tanh, 'tanh squared');
    const tanhSlope = finite(1 - tanhSquared, 'tanh slope');
    const steps: StepRecord[] = [
      { id: 'relu', label: 'ReLU value and selected backward slope', equation: 'relu=max(0,z); slope=(z>0 ? 1 : 0)', explanation: z === 0 ? 'The true ReLU derivative is undefined at zero. The selected backward subgradient is 0.' : 'The positive branch has slope 1; the negative branch is constant with slope 0.', inputs: { z }, outputs: { relu, reluSlope } },
      { id: 'sigmoid', label: 'Stable sigmoid value', equation: z >= 0 ? 'sigmoid=1/(1+exp(-z))' : 'e=exp(z); sigmoid=e/(1+e)', explanation: 'Only a nonpositive exponential argument is used. At large positive z the stored result may round to 1.', inputs: { z }, outputs: { sigmoidArgument, sigmoidExp, sigmoidDenominator, sigmoid: sigmoidValue } },
      { id: 'sigmoid-slope', label: 'Sigmoid local slope', equation: 'sigmoidSlope=sigmoid*(1-sigmoid)', explanation: 'A stored zero at a finite tail is a floating-point saturation result, not an exactly zero analytic slope.', inputs: { sigmoid: sigmoidValue }, outputs: { sigmoidComplement, sigmoidSlope } },
      { id: 'tanh', label: 'Hyperbolic tangent value', equation: 'tanh=tanh(z)', explanation: 'Tanh maps real inputs between -1 and 1; binary64 may round finite tails to an endpoint.', inputs: { z }, outputs: { tanh } },
      { id: 'tanh-slope', label: 'Tanh local slope', equation: 'tanhSlope=1-tanh*tanh', explanation: 'Compute from the stored activation. Rounding at an endpoint can make this computed slope zero.', inputs: { tanh }, outputs: { tanhSquared, tanhSlope } },
    ];
    const tensors = [
      tensor('activation_comparison', [3, 2], ['activation', 'quantity'], [relu, reluSlope, sigmoidValue, sigmoidSlope, tanh, tanhSlope], 'Rows ReLU/sigmoid/tanh; columns output/selected or computed slope.'),
      ...traceTensors(steps),
    ];
    return { status: 'defined', tensors, steps, outputs: { relu, sigmoid: sigmoidValue, tanh, sigmoidSlope, reluSlope, tanhSlope, z } };
  } catch (error) { return unavailable(error); }
}
