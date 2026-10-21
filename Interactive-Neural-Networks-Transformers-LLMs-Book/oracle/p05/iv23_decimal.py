"""Independent expanded bilinear-score/Decimal-sqrt authority; NEVER RUN HERE."""
from decimal import Decimal as D, localcontext
from fractions import Fraction as F
import json
from iv22_fraction import ROOT, validate

PRECISION = 110
RELATIVE = D("1e-80")


def decimal(value):
    return D(value.numerator) / D(value.denominator)


def close(actual, expected):
    if expected == 0:
        assert actual == 0
    else:
        assert abs(actual - expected) <= RELATIVE * abs(expected)


def expectation(state, attention=False):
    s = validate(state, attention)
    batch, length, width = (int(s[k]) for k in ("B", "T", "Dk"))
    # Four coefficients contract weight columns before touching token pairs:
    # us*C00 + ut*C01 + vs*C10 + vt*C11. No projected Q/K arrays.
    coefficients = {(d, e): sum((s[f"wq{d}{f}"] * s[f"wk{e}{f}"]
                                  for f in range(width)), F(0))
                    for d in range(2) for e in range(2)}
    raw = [sum((s[f"x{b}{i}{d}"] * s[f"x{b}{j}{e}"] * coefficients[d, e]
                for d in range(2) for e in range(2)), F(0))
           for b in range(batch) for i in range(length) for j in range(length)]
    with localcontext() as context:
        context.prec = PRECISION
        divisor = D(width).sqrt()
        scores = [decimal(value) / divisor for value in raw]
    return {"B": batch, "T": length, "Dk": width, "raw": raw, "scores": scores}


def self_check():
    base = json.loads((ROOT / "fixtures/p05/iv22.json").read_text())["defaultState"]
    fixture = json.loads((ROOT / "fixtures/p05/iv23.json").read_text())
    with localcontext() as context:
        context.prec = PRECISION
        for case in fixture["cases"]:
            state = base | case["patch"]
            actual = expectation(state)
            assert actual["raw"] == list(map(F, case["raw"])), case["id"]
            for score, raw in zip(actual["scores"], case["raw"]):
                close(score, decimal(F(raw)) / D(state["Dk"]).sqrt())
            assert expectation(state | {"Dv": 1, "wv00": -4})["raw"] == actual["raw"]
        zero = expectation(base | {"wk00": 0, "wk11": 0})
        assert all(value == 0 for value in zero["scores"])


if __name__ == "__main__":
    self_check()
    print("IV-23 expanded polynomial/Decimal checks completed; owner must execute later.")
