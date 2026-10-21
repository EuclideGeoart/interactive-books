"""IV-34 — Why Position Matters to Attention.

X[1,3,2] stores token rows. pi[new_slot] names the old row to copy.
Compare F(pi X+P) with pi F(X+P), keeping P attached to the SLOT. Both
calls use the actual unchanged p05 IV-25 implementation in UNMASKED mode.
Without slot signals, the real identity is F(pi X)=pi F(X). Floating-point
key-summation order can leave a residual; never replace it with a forced zero.
An unchanged causal mask does not satisfy the arbitrary-permutation premise.

Hand default: a=1/sqrt(2), r=exp(a). The unmasked left rows are
(2r/(2r+1),(r+1)/(2r+1)), its coordinate reverse, and
((1+r)/(2+r),(1+r)/(2+r)). pi=(2,0,1) permutes the OUTPUT rows too.
With signal=1, left inputs are (1,0),(1,1),(1,2), right inputs
(1,1),(2,0),(0,2). Right row0 gives (1,1), while expected left row2
has second coordinate (exp(3a)+2exp(5a))/(exp(a)+exp(3a)+exp(5a))>1.
These are exact real hand expressions, not observed runtime values.

Keep position_reference.py here and the original p05 sibling directory.
Imports use this file's location, independent of the process working directory.
Source only: no import, execution or numerical verification was performed.
"""
import importlib.util
from pathlib import Path
from types import MappingProxyType
import numpy as np

_helper_spec = importlib.util.spec_from_file_location(
    "_p08_position_reference", Path(__file__).resolve().with_name("position_reference.py"))
_helper = importlib.util.module_from_spec(_helper_spec)
_helper_spec.loader.exec_module(_helper)

DEFAULT_IV34 = MappingProxyType(dict(_helper.PERMUTATION_DEFAULTS))


@_helper.guarded
def derive_iv34(state):
    """Assemble, recompute both canonical attention paths, then compare rows."""
    s = _helper.position_state(state, 34)
    trace = _helper.position_trace()
    trace.add("setup", "Validate the token permutation and fixed slot signals",
              "Left=X+P; Right=pi X+P; compare F(Right) with pi F(Left)",
              "pi maps each new slot to its old token row; both attention paths are unmasked.",
              s, dict(B=1, T=3, D=2, permutation=s["permutation"], signal=s["signal"]))
    X = np.empty((1, 3, 2), dtype=np.float64)
    P = np.empty((1, 3, 2), dtype=np.float64)
    pi = np.array(_helper.PERMUTATIONS[s["permutation"]], dtype=np.int32)
    for t in range(3):
        for d in range(2):
            X[0, t, d] = s[f"x0{t}{d}"]
            P[0, t, d] = 1.0 if s["signal"] == 1 and (t, d) in ((1, 0), (2, 1)) else 0.0
    left_input = np.empty((1, 3, 2), dtype=np.float64)
    right_input = np.empty((1, 3, 2), dtype=np.float64)
    # Assemble every left coordinate before any right coordinate.
    for name, target in (("left", left_input), ("right", right_input)):
        for t in range(3):
            source_index = t if name == "left" else int(pi[t])
            for d in range(2):
                token, signal = float(X[0, source_index, d]), float(P[0, t, d])
                value = _helper.finite(token + signal, "assembled attention input")
                target[0, t, d] = value
                trace.add(f"{name}_input_{t}_{d}", f"{name.capitalize()} input [{t},{d}]",
                          "value=token+signal",
                          "Copy the selected token row, then add the signal of the destination slot.",
                          dict(t=t, d=d, sourceIndex=source_index, token=token, signal=signal), dict(value=value))
    left = _helper.protected_attention(s, left_input)
    left_saved = _helper.append_attention(trace, left, "left", "Left")
    right = _helper.protected_attention(s, right_input)
    right_saved = _helper.append_attention(trace, right, "right", "Right")
    expected = np.empty((1, 3, 2), dtype=np.float64)
    difference = np.empty((1, 3, 2), dtype=np.float64)
    maximum = 0.0
    for t in range(3):
        source_index = int(pi[t])
        for d in range(2):
            wanted = left["outputs"][f"o0{source_index}{d}"]
            actual = right["outputs"][f"o0{t}{d}"]
            delta = _helper.finite(actual - wanted, "equivariance difference")
            expected[0, t, d], difference[0, t, d] = wanted, delta
            maximum = max(maximum, abs(delta))
            trace.add(f"compare_{t}_{d}", f"Compare permuted output [{t},{d}]",
                      "difference=right-expected; expected=LeftO[pi[t],d]",
                      "Compare against the corresponding permuted left output, not the unchanged row label.",
                      dict(t=t, d=d, sourceIndex=source_index, right=actual, expected=wanted), dict(difference=delta))
    summary = dict(maxAbsDifference=maximum)
    for t in range(3):
        for d in range(2):
            summary[f"difference{t}{d}"] = float(difference[0, t, d])
    summary.update(B=1, T=3, D=2, permutation=s["permutation"], signal=s["signal"])
    summary.update(left_saved["aliases"])
    summary.update(right_saved["aliases"])
    tensors = [
        _helper.tensor("RawX", [1, 3, 2], ["B", "T", "D"], X, "Original token rows before permutation or slot addition."),
        _helper.tensor("SlotSignals", [1, 3, 2], ["B", "T", "D"], P, "Fixed signals of destination slots, not token identities."),
        _helper.tensor("Permutation", [3], ["NewSlot"], pi, "Each new slot stores its old token row index.", "int32"),
        *left_saved["tensors"], *right_saved["tensors"],
        _helper.tensor("Expected", [1, 3, 2], ["B", "T", "D"], expected, "Actual LeftO rows gathered with pi[new_slot]."),
        _helper.tensor("Difference", [1, 3, 2], ["B", "T", "D"], difference, "Actual RightO minus permuted actual LeftO; no residual is forced to zero."),
    ]
    return trace.result(summary, tensors)


if __name__ == "__main__":
    _helper.run(derive_iv34, DEFAULT_IV34)
