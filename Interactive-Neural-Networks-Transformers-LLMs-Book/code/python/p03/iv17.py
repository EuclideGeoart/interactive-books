"""IV17: actual dot, lengths, distance and robust direction cosine."""
import math
from embedding_reference import Trace, finite, fixed_state, guarded, run, tensor

DEFAULT_IV17 = dict(a0=1, a1=0, b0=1, b1=1)


@guarded
def derive_iv17(state):
    """A zero vector leaves cosine absent while other quantities remain defined."""
    s = fixed_state(state, DEFAULT_IV17, {key: (-4, 4) for key in DEFAULT_IV17})
    trace = Trace()
    trace.add("coordinates", "Actual editable feature coordinates", "A=[a0,a1]; B=[b0,b1]", "These are the actual model coordinates.", s, s)
    product0, product1 = finite(s["a0"] * s["b0"], "product0"), finite(s["a1"] * s["b1"], "product1")
    dot = finite(product0 + product1, "dot")
    trace.add("dot", "Dot product", "dot=a0*b0+a1*b1", "Add signed matching-component products.", s, dict(product0=product0, product1=product1, dot=dot))
    normA, normB = finite(math.hypot(s["a0"], s["a1"]), "normA"), finite(math.hypot(s["b0"], s["b1"]), "normB")
    trace.add("norms", "Vector lengths", "norm=hypot(coordinates)", "Raw binary64 lengths can round in the subnormal range.", s, dict(normA=normA, normB=normB))
    difference0, difference1 = finite(s["a0"] - s["b0"], "difference0"), finite(s["a1"] - s["b1"], "difference1")
    distance = finite(math.hypot(difference0, difference1), "distance")
    trace.add("distance", "Euclidean distance between endpoints", "distance=hypot(a0-b0,a1-b1)", "Length of the actual difference vector.", s, dict(difference0=difference0, difference1=difference1, distance=distance))
    if normA == 0 or normB == 0:
        trace.add("cosine", "Cosine unavailable: a zero vector has no direction", "cosine unavailable when a norm is zero", "Unavailable is not orthogonal: omit the cosine value.", dict(normA=normA, normB=normB), dict(cosineAvailable=0))
    else:
        # Normalize the scaled direction, not a severely rounded raw tiny length.
        scaleA, scaleB = max(abs(s["a0"]), abs(s["a1"])), max(abs(s["b0"]), abs(s["b1"]))
        scaledA0, scaledA1 = finite(s["a0"] / scaleA, "scaledA0"), finite(s["a1"] / scaleA, "scaledA1")
        scaledB0, scaledB1 = finite(s["b0"] / scaleB, "scaledB0"), finite(s["b1"] / scaleB, "scaledB1")
        scaledNormA, scaledNormB = finite(math.hypot(scaledA0, scaledA1), "scaledNormA"), finite(math.hypot(scaledB0, scaledB1), "scaledNormB")
        unitA0, unitA1 = finite(scaledA0 / scaledNormA, "unitA0"), finite(scaledA1 / scaledNormA, "unitA1")
        unitB0, unitB1 = finite(scaledB0 / scaledNormB, "unitB0"), finite(scaledB1 / scaledNormB, "unitB1")
        cosine = finite(finite(unitA0 * unitB0, "normalized product0") + finite(unitA1 * unitB1, "normalized product1"), "cosine")
        trace.add("cosine", "Cosine of nonzero directions", "scale=max(abs(coords)); scaled=coords/scale; unit=scaled/hypot(scaled); cosine=unitA0*unitB0+unitA1*unitB1",
                  "Preserve actual raw lengths and dot; use scaled unit directions for cosine. No clipping or angle API.",
                  dict(normA=normA, normB=normB, scaleA=scaleA, scaleB=scaleB, scaledA0=scaledA0, scaledA1=scaledA1, scaledB0=scaledB0, scaledB1=scaledB1, scaledNormA=scaledNormA, scaledNormB=scaledNormB, unitA0=unitA0, unitA1=unitA1, unitB0=unitB0, unitB1=unitB1), dict(cosineAvailable=1, cosine=cosine))
    return trace.result(dict(dot=dot, distance=distance, normA=normA, normB=normB), [
        tensor("A", [2], ["D"], [s["a0"], s["a1"]], "First actual vector."),
        tensor("B", [2], ["D"], [s["b0"], s["b1"]], "Second actual vector; no semantic claim."),
    ])


if __name__ == "__main__":
    run(derive_iv17, DEFAULT_IV17)
