"""IV30 independent expanded-polynomial authority. SOURCE ONLY — UNRUN.

No production/reference imports. Fixtures were hand-written before A/B inspection.
Each supplied binary64 scalar is represented exactly by Fraction.
"""
from fractions import Fraction as F
from pathlib import Path
import json
import math

ROOT = Path(__file__).resolve().parents[2]
FIXTURE = ROOT / "fixtures/p07/iv30.json"


def defaults():
    return json.loads(FIXTURE.read_text())["defaultState"]


def validate(state):
    if type(state) is not dict or set(state) != set(defaults()):
        raise ValueError("INVALID_INPUT: exact state keys")
    for key, value in state.items():
        if type(value) not in (int, float) or not math.isfinite(value):
            raise ValueError("NONFINITE: numeric finite scalar")
        low, high = ((1, 2) if key == "B" else (1, 3) if key == "T"
                     else (0, 1) if key == "residual" else (-4, 4))
        if not low <= value <= high or (key in ("B", "T", "residual") and int(value) != value):
            raise ValueError("INVALID_INPUT: bounds/integer choice")
    return {key: int(value) if key in ("B", "T", "residual") else F(value)
            for key, value in state.items()}


def expectation(state):
    s = validate(state)
    p, q, r, w = (s[key] for key in ("w00", "w01", "w10", "w11"))
    c, d, z = s["b0"], s["b1"], s["residual"]
    out = {key: [] for key in ("X", "F", "Skip", "Y", "g", "dXBranch", "dXSkip", "dX")}
    out.update(W=[p, q, r, w], b=[c, d], dW=[F(0)] * 4, db=[F(0)] * 2, L=F(0))
    for batch in range(s["B"]):
        for token in range(s["T"]):
            a, b = (s[f"x{batch}{token}{i}"] for i in range(2))
            u, v = (s[f"g{batch}{token}{i}"] for i in range(2))
            # Eight expanded monomials, independent of summing g times computed Y.
            out["L"] += a*u*p + b*u*r + u*c + z*a*u + a*v*q + b*v*w + v*d + z*b*v
            out["X"].extend((a, b)); out["g"].extend((u, v))
            out["F"].extend((a*p+b*r+c, a*q+b*w+d))
            out["Skip"].extend((z*a, z*b))
            out["Y"].extend((a*(p+z)+b*r+c, a*q+b*(w+z)+d))
            out["dXBranch"].extend((u*p+v*q, u*r+v*w))
            out["dXSkip"].extend((z*u, z*v))
            out["dX"].extend((u*(p+z)+v*q, u*r+v*(w+z)))
            for i, partial in enumerate((a*u, a*v, b*u, b*v)):
                out["dW"][i] += partial
            out["db"][0] += u; out["db"][1] += v
    return out


def self_check():
    fixture = json.loads(FIXTURE.read_text())
    for case in fixture["cases"]:
        state = defaults() | case["patch"]
        actual = expectation(state)
        for key, expected in case.items():
            if key in actual:
                assert actual[key] == ([F(v) for v in expected] if isinstance(expected, list) else F(expected)), (case["id"], key)
        assert actual["L"] == sum((g*y for g, y in zip(actual["g"], actual["Y"])), F(0))
        # Exact rational central differences: no real truncation for these coordinates.
        h = F(1, 1024)
        for key in state:
            if key[0] not in ("x", "w", "b") or key == "B":
                continue
            plus, minus = dict(state), dict(state)
            # All hand cases and h are dyadic; conversion back to float is exact here.
            if not -4 < state[key] < 4:
                continue
            plus[key], minus[key] = float(F(state[key])+h), float(F(state[key])-h)
            derivative = (expectation(plus)["L"]-expectation(minus)["L"])/(2*h)
            if key.startswith("w"):
                expected = actual["dW"][2*int(key[1])+int(key[2])]
            elif key.startswith("b"):
                expected = actual["db"][int(key[1])]
            else:
                batch, token, feature = map(int, key[1:])
                expected = (actual["dX"][(batch*state["T"]+token)*2+feature]
                            if batch < state["B"] and token < state["T"] else F(0))
            assert derivative == expected, (case["id"], key)
    for B in (1, 2):
        for T in (1, 2, 3):
            a = expectation(defaults() | {"B": B, "T": T, "residual": 1})
            b = expectation(defaults() | {"B": B, "T": T, "residual": 0})
            assert a["F"] == b["F"] and a["dW"] == b["dW"] and a["db"] == b["db"]
            assert all(x-y == g for x, y, g in zip(a["dX"], b["dX"], a["g"]))
    bad = fixture["badPatches"] + [{"x121": float("nan")}, {"g121": float("inf")}, {"B": True}, {"b0": "0"}, {"extra": 0}]
    for patch in bad:
        try:
            expectation(defaults() | patch)
        except ValueError:
            pass
        else:
            raise AssertionError(("Accepted invalid state", patch))
    missing = defaults(); del missing["x121"]
    try:
        expectation(missing)
    except ValueError:
        pass
    else:
        raise AssertionError("Accepted missing inactive field")


if __name__ == "__main__":
    self_check()
    print("IV30 authority checked only when explicitly executed by the owner after clearance.")
