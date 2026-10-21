"""IV31 independent D2 difference-square / RMS Decimal authority. UNRUN.

No production/reference imports. 110-digit arithmetic; binary64 inputs are read
exactly with Decimal.from_float. Hand-literal symbolic roots remain independent. The tiny case explicitly tags
its radicand 1 as a rounded binary64 literal: row_authority retains 1+q*q.
"""
from decimal import Decimal as D, localcontext
from pathlib import Path
import json
import math

ROOT = Path(__file__).resolve().parents[2]
FIXTURE = ROOT / "fixtures/p07/iv31.json"
PRECISION = 110
IDENTITY_RELATIVE = D("1e-80")
BINARY_BUDGET = D.from_float(512 * 2.0 ** -52)


def dec(value):
    return D.from_float(value) if type(value) is float else D(value)


def defaults():
    return json.loads(FIXTURE.read_text())["defaultState"]


def validate(state):
    if type(state) is not dict or set(state) != set(defaults()):
        raise ValueError("INVALID_INPUT: exact state keys")
    for key, value in state.items():
        if type(value) not in (int, float) or not math.isfinite(value):
            raise ValueError("NONFINITE: numeric finite scalar")
        low, high = ((1, 2) if key == "B" else (1, 3) if key == "T"
                     else (1e-8, 4) if key == "epsilon" else (-4, 4))
        if not low <= value <= high or (key in ("B", "T") and int(value) != value):
            raise ValueError("INVALID_INPUT: bounds/integer choice")
    return {key: int(value) if key in ("B", "T") else dec(value) for key, value in state.items()}


def row_authority(a, b, gamma, beta, epsilon):
    """Algebraic D2 identity, not production centered-squares arithmetic."""
    with localcontext() as ctx:
        ctx.prec = PRECISION
        mean = (a+b)/2
        variance = (a-b)**2/4
        mean_square = (a*a+b*b)/2
        centered = [(a-b)/2, (b-a)/2]
        ln_den, rms_den = (variance+epsilon).sqrt(), (mean_square+epsilon).sqrt()
        ln_n = [value/ln_den for value in centered]
        rms_n = [a/rms_den, b/rms_den]
        return {"mean": mean, "variance": variance, "meanSquare": mean_square,
                "lnDenominator": ln_den, "rmsDenominator": rms_den,
                "centered": centered, "LNNormalized": ln_n, "RMSNormalized": rms_n,
                "LN": [gamma[i]*ln_n[i]+beta[i] for i in range(2)],
                "RMS": [gamma[i]*rms_n[i] for i in range(2)]}


def expectation(state):
    s = validate(state)
    out = {key: [] for key in ("X", "mean", "variance", "meanSquare", "lnDenominator", "rmsDenominator", "centered", "LNNormalized", "RMSNormalized", "LN", "RMS")}
    out["gamma"] = [s["gamma0"], s["gamma1"]]; out["beta"] = [s["beta0"], s["beta1"]]
    for b in range(s["B"]):
        for t in range(s["T"]):
            a, c = (s[f"x{b}{t}{i}"] for i in range(2))
            out["X"].extend((a, c))
            row = row_authority(a, c, out["gamma"], out["beta"], s["epsilon"])
            for key, value in row.items():
                out[key].extend(value if isinstance(value, list) else [value])
    return out


def close(actual, expected, scale=None, identity=False, tiny=False):
    assert actual.is_finite() and expected.is_finite()
    budget = IDENTITY_RELATIVE if identity else BINARY_BUDGET
    if tiny and expected:
        assert actual != 0
        allowance = budget*abs(expected)
    elif identity and expected:
        allowance = budget*abs(expected)
    else:
        allowance = budget*max(D(1), abs(expected) if scale is None else scale)
    assert abs(actual-expected) <= allowance, (actual, expected, allowance)


def self_check():
    with localcontext() as ctx:
        ctx.prec = PRECISION
        fixture = json.loads(FIXTURE.read_text())
        for case in fixture["cases"]:
            state = defaults() | case["patch"]
            out = expectation(state)
            for key in ("mean", "variance", "meanSquare", "centered", "LNExact"):
                if key in case:
                    actual = out["LN" if key == "LNExact" else key]
                    for a, e in zip(actual, case[key], strict=True):
                        close(a, dec(e), tiny=0 < abs(e) < 1e-12)
            for kind, tensor in (("ln", "LN"), ("rms", "RMS")):
                for i, numerator in enumerate(case[f"{kind}Numerators"]):
                    root = dec(case[f"{kind}Radicands"][i//2]).sqrt()
                    addend = dec(state[f"beta{i%2}"]) if kind == "ln" else D(0)
                    expected = dec(numerator)/root+addend
                    close(out[tensor][i], expected, abs(dec(numerator)/root)+abs(addend), tiny=0 < abs(expected) < D("1e-12"))
            for n, variance in enumerate(out["variance"]):
                a, b = out["X"][2*n:2*n+2]
                mean = out["mean"][n]
                centered_square = ((a-mean)**2+(b-mean)**2)/2
                close(variance, centered_square, identity=True)
                close(out["meanSquare"][n], variance+mean*mean, identity=True)
                normalized = out["LNNormalized"][2*n:2*n+2]
                target = variance/(variance+dec(state["epsilon"]))
                close(sum(v*v for v in normalized)/2, target, identity=True)
                close(sum(normalized), D(0), identity=True)
        base = defaults() | {"T": 1, "epsilon": 1}
        for B in (1, 2):
            for T in (1, 2, 3):
                assert len(expectation(defaults() | {"B": B, "T": T})["LN"]) == B*T*2
        a = expectation(base)
        shifted = expectation(base | {"x000": 4, "x001": 2})
        assert a["LN"] == shifted["LN"] and a["RMS"] != shifted["RMS"]
        scaled = expectation(base | {"x000": 1.5, "x001": 0.5})
        assert a["LN"] != scaled["LN"] and a["RMS"] != scaled["RMS"]
        beta = expectation(base | {"beta0": 2, "beta1": -3})
        assert a["RMS"] == beta["RMS"] and a["LN"] != beta["LN"]
        for patch in fixture["badPatches"] + [{"x121": float("nan")}, {"epsilon": float("inf")}, {"beta1": "0"}, {"B": True}, {"extra": 0}]:
            try:
                expectation(defaults() | patch)
            except ValueError:
                pass
            else:
                raise AssertionError(("Accepted invalid state", patch))


if __name__ == "__main__":
    self_check()
    print("IV31 authority checked only when explicitly executed by the owner after clearance.")
