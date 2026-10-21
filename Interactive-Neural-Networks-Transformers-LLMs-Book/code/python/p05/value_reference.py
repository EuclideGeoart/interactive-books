"""IV25–26 weighted values: real NumPy storage, Python-float scalar loops.

The shared attention helper owns validation, projections, scores and softmax.
This continuation contracts only the key axis: O[b,i,f]=sum_j P[b,i,j]*V[b,j,f].
The signed value coordinates are not probabilities. No extra average is taken.
"""
import numpy as np
from attention_reference import finite, tensor


def mix_values(s, projection, normalized, trace):
    """Append every actual product, running sum and output in b,i,f order."""
    B, T, Dv = s["B"], s["T"], s["Dv"]
    probabilities, V = normalized["probabilities"], projection["V"]
    O = np.empty((B, T, Dv), dtype=np.float64)
    aliases = {}
    for b in range(B):
        for i in range(T):
            for f in range(Dv):
                inputs = dict(b=b, i=i, f=f)
                products, running = {}, {}
                value = 0.0
                for j in range(T):
                    p = float(probabilities[b, i, j])
                    v = float(V[b, j, f])
                    inputs[f"p{j}"] = p
                    inputs[f"v{j}"] = v
                    # Masked probabilities still take the actual 0*V path.
                    product = finite(p * v, f"O[{b},{i},{f}] key {j} product")
                    products[f"product{j}"] = product
                    value = finite(value + product, f"O[{b},{i},{f}] running sum through key {j}")
                    running[f"running{j}"] = value
                O[b, i, f] = value
                aliases[f"o{b}{i}{f}"] = value
                trace.add(f"mix_{b}_{i}_{f}", f"O[{b},{i},{f}]: weighted value coordinate",
                          "product_j=p_j*v_j; running starts at 0; running_j=previous+product_j; value=last running sum",
                          "Use the saved probability row and the same value feature across all keys in this batch. Each product is computed before its running sum in ascending key order, including actual 0 times V for forbidden keys. There is no extra division by T or Dv. Value coordinates and the output may be signed.",
                          inputs, {**products, **running, "value": value})
    tensors = [tensor("O", [B, T, Dv], ["B", "Query", "Dv"], O,
                      "O=PV: one weighted sum over keys per query and value feature, with every product and sequential running sum recorded.")]
    return dict(O=O, aliases=aliases, tensors=tensors)
