"""IV-03: compare activation values and their stored-number slopes."""
import numpy as np
from reference import validate, finite, guarded, tensor, step, result, run

DEFAULT_IV03 = {"z": 0}


@guarded
def derive_iv03(state):
    """ReLU at zero uses selected backward 0, not a unique true derivative."""
    z = validate(state, DEFAULT_IV03, {"z": (-40, 40)})["z"]
    relu = finite(np.float64(z if z > 0 else 0), "relu")
    reluSlope = np.float64(1 if z > 0 else 0)
    # The exponential argument is never positive in this stable evaluation.
    sigmoidArgument = finite(-z if z >= 0 else z, "sigmoid argument")
    sigmoidExp = finite(np.exp(sigmoidArgument), "sigmoid exponential")
    sigmoidDenominator = finite(np.float64(1) + sigmoidExp, "sigmoid denominator")
    sigmoidValue = finite(np.float64(1) / sigmoidDenominator if z >= 0 else sigmoidExp / sigmoidDenominator, "sigmoid")
    sigmoidComplement = finite(np.float64(1) - sigmoidValue, "sigmoid complement")
    sigmoidSlope = finite(sigmoidValue * sigmoidComplement, "sigmoid slope")
    tanh = finite(np.tanh(z), "tanh")
    tanhSquared = finite(tanh * tanh, "tanh squared")
    tanhSlope = finite(np.float64(1) - tanhSquared, "tanh slope")
    steps = [
        step("relu", "ReLU value and selected backward slope", "relu=max(0,z); slope=(z>0 ? 1 : 0)", "Undefined derivative at zero; selected subgradient 0." if z == 0 else "Slope 1 for positive z, 0 for negative z.", {"z": z}, {"relu": relu, "reluSlope": reluSlope}),
        step("sigmoid", "Stable sigmoid value", "sigmoid=1/(1+exp(-z))" if z >= 0 else "e=exp(z); sigmoid=e/(1+e)", "Avoid exponentiating a positive argument.", {"z": z}, {"sigmoidArgument": sigmoidArgument, "sigmoidExp": sigmoidExp, "sigmoidDenominator": sigmoidDenominator, "sigmoid": sigmoidValue}),
        step("sigmoid-slope", "Sigmoid local slope", "sigmoidSlope=sigmoid*(1-sigmoid)", "Finite-tail zero may be floating-point saturation.", {"sigmoid": sigmoidValue}, {"sigmoidComplement": sigmoidComplement, "sigmoidSlope": sigmoidSlope}),
        step("tanh", "Hyperbolic tangent value", "tanh=tanh(z)", "Finite tails may round to endpoints.", {"z": z}, {"tanh": tanh}),
        step("tanh-slope", "Tanh local slope", "tanhSlope=1-tanh*tanh", "Use the stored activation, with its rounding limits.", {"tanh": tanh}, {"tanhSquared": tanhSquared, "tanhSlope": tanhSlope}),
    ]
    tensors = [tensor("activation_comparison", [3, 2], ["activation", "quantity"], [relu, reluSlope, sigmoidValue, sigmoidSlope, tanh, tanhSlope], "Rows ReLU/sigmoid/tanh; columns output/slope.")]
    return result(tensors, steps, {"relu": relu, "sigmoid": sigmoidValue, "tanh": tanh, "sigmoidSlope": sigmoidSlope, "reluSlope": reluSlope, "tanhSlope": tanhSlope, "z": z})


if __name__ == "__main__":
    run(derive_iv03, DEFAULT_IV03)
