"""IV-35 — Learned and Sinusoidal Position Embeddings.

X[T=3,D=4] stores token features. The learned table [Position=4,D=4]
is a set of editable parameters; this program performs no training. kind=0
looks up rows 0..3 and rejects larger positions without clamping or wrapping.
kind=1 uses PE[t,2r]=sin(p_t*base**(-2r/4)) and the corresponding cosine
at 2r+1. Either scheme computes Y[t,d]=X[t,d]+PE[t,d], not token-ID addition.

Hand sinusoidal default: frequencies (1,1/100), PE rows (0,1,0,1),
(sin(1),cos(1),sin(.01),cos(.01)), (sin(2),cos(2),sin(.02),cos(.02)).
Thus Y rows are (1,1,0,1), (sin(1),1+cos(1),sin(.01),cos(.01)),
(sin(2),cos(2),1+sin(.02),cos(.02)). Learned defaults instead give
(1,0,0,0),(1,1,0,0),(0,1,1,0). These are hand-derived expressions.
Base=1 is valid but gives identical pair frequencies. Being defined beyond a
training length does not prove model generalization or universal uniqueness.

Keep position_reference.py beside this file. Imports use file-relative paths;
source only, never imported or executed during the resource hold.
"""
import importlib.util
import math
from pathlib import Path
from types import MappingProxyType
import numpy as np

_helper_spec = importlib.util.spec_from_file_location(
    "_p08_position_reference", Path(__file__).resolve().with_name("position_reference.py"))
_helper = importlib.util.module_from_spec(_helper_spec)
_helper_spec.loader.exec_module(_helper)

DEFAULT_IV35 = MappingProxyType(dict(_helper.ENCODING_DEFAULTS))


@_helper.guarded
def derive_iv35(state):
    """Save every positional lookup or trigonometric pair, then every addition."""
    s = _helper.position_state(state, 35)
    trace = _helper.position_trace()
    trace.add("setup", "Validate both position schemes and every stored parameter",
              "Y[t,d]=X[t,d]+PE[t,d]; learned table has four rows; sinusoidal D=4",
              "Even inactive table entries and base are checked before selecting a scheme; no learning occurs.",
              s, dict(T=3, D=4, kind=s["kind"], tableRows=4, base=s["base"]))
    X, table = np.empty((3, 4), dtype=np.float64), np.empty((4, 4), dtype=np.float64)
    positions = np.array([s[f"p{t}"] for t in range(3)], dtype=np.int32)
    for t in range(3):
        for d in range(4):
            X[t, d] = s[f"x{t}{d}"]
    for p in range(4):
        for d in range(4):
            table[p, d] = s[f"l{p}{d}"]
    PE, Y = np.empty((3, 4), dtype=np.float64), np.empty((3, 4), dtype=np.float64)
    if s["kind"] == 1:
        for t in range(3):
            position = int(positions[t])
            for pair in range(2):
                exponent = -2 * pair / 4
                frequency = _helper.finite(s["base"] ** exponent, "sinusoidal frequency")
                angle = _helper.finite(position * frequency, "sinusoidal angle")
                sine = _helper.finite(math.sin(angle), "sinusoidal sine")
                cosine = _helper.finite(math.cos(angle), "sinusoidal cosine")
                PE[t, 2 * pair], PE[t, 2 * pair + 1] = sine, cosine
                trace.add(f"sinusoid_{t}_{pair}", f"Position {position}, pair {pair}, token slot {t}",
                          "frequency=base**exponent; angle=position*frequency; sine=sin(angle); cosine=cos(angle)",
                          "Adjacent coordinates share one angle in radians: sine first, cosine second.",
                          dict(t=t, pair=pair, position=position, base=s["base"], exponent=exponent),
                          dict(frequency=frequency, angle=angle, sine=sine, cosine=cosine))
    else:
        for t in range(3):
            position = int(positions[t])
            for d in range(4):
                offset = position * 4 + d
                source = float(table[position, d])
                PE[t, d] = source
                trace.add(f"lookup_{t}_{d}", f"Learned table row {position}, feature {d}",
                          "offset=position*D+d; value=LearnedTable[position,d]",
                          "Copy a real stored parameter; there is no interpolation or extrapolation.",
                          dict(t=t, d=d, position=position, offset=offset, source=source), dict(value=source))
    # All positional coordinates are computed before any token addition.
    for t in range(3):
        for d in range(4):
            token, position = float(X[t, d]), float(PE[t, d])
            value = _helper.finite(token + position, "token plus position")
            Y[t, d] = value
            trace.add(f"add_{t}_{d}", f"Add token and positional feature [{t},{d}]",
                      "value=token+position",
                      "Here position is the actual PE feature value, not the integer position index.",
                      dict(t=t, d=d, token=token, position=position), dict(value=value))
    summary = {f"y{t}{d}": float(Y[t, d]) for t in range(3) for d in range(4)}
    summary.update(T=3, D=4, kind=s["kind"], base=s["base"])
    summary.update({f"pe{t}{d}": float(PE[t, d]) for t in range(3) for d in range(4)})
    tensors = [
        _helper.tensor("X", [3, 4], ["T", "D"], X, "Original token feature rows before positional addition."),
        _helper.tensor("LearnedTable", [4, 4], ["Position", "D"], table, "Four editable learned parameter rows; no training in this program."),
        _helper.tensor("Positions", [3], ["T"], positions, "Explicit integer position index for each token slot.", "int32"),
        _helper.tensor("PE", [3, 4], ["T", "D"], PE, "Actual positional features from the selected scheme."),
        _helper.tensor("Y", [3, 4], ["T", "D"], Y, "Coordinate-wise X+PE, with all twelve additions recorded."),
    ]
    return trace.result(summary, tensors)


if __name__ == "__main__":
    _helper.run(derive_iv35, DEFAULT_IV35)
