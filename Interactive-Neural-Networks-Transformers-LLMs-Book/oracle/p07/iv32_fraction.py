"""IV32 independent piecewise-polynomial Fraction authority. SOURCE ONLY, UNRUN.

Truth expands each fixed activation region directly in input/parameter monomials.
It imports no production or canonical reference, and never generates fixtures.
"""
from fractions import Fraction as Q
from pathlib import Path
import json
import math

FIXTURE = Path(__file__).resolve().parents[2] / "fixtures/p07/iv32.json"


def defaults():
    return json.loads(FIXTURE.read_text())["defaultState"]


def validate(state):
    if type(state) is not dict or set(state) != set(defaults()):
        raise ValueError("INVALID_INPUT: exact own state fields")
    for key, value in state.items():
        if type(value) not in (int, float) or not math.isfinite(value):
            raise ValueError("NONFINITE: finite numeric scalar required")
        lo, hi = (1, 2) if key == "B" else (1, 3) if key == "T" else (-4, 4)
        if not lo <= value <= hi or (key in ("B", "T") and int(value) != value):
            raise ValueError("INVALID_INPUT: bounds/integer choice")
    return {k: int(v) if k in ("B", "T") else Q(v) for k, v in state.items()}


def row_authority(s, a, c):
    # Region membership only; output truth is the expanded polynomial below.
    z = [a*s[f"f10{m}"]+c*s[f"f11{m}"]+s[f"fb1{m}"] for m in range(3)]
    active = [m for m in range(3) if z[m] > 0]
    result = [
        a*sum((s[f"f10{m}"]*s[f"f2{m}{d}"] for m in active), Q(0))
        + c*sum((s[f"f11{m}"]*s[f"f2{m}{d}"] for m in active), Q(0))
        + sum((s[f"fb1{m}"]*s[f"f2{m}{d}"] for m in active), Q(0)) + s[f"fb2{d}"]
        for d in range(2)]
    hidden = [max(Q(0), v) for v in z]
    products = [[hidden[m]*s[f"f2{m}{d}"] for m in range(3)] for d in range(2)]
    running = [[sum(p[:m+1], Q(0)) for m in range(3)] for p in products]
    assert result == [r[-1]+s[f"fb2{d}"] for d, r in enumerate(running)]
    return {"Z": z, "Hidden": hidden, "F": result, "products": products, "running": running}


def expectation(state):
    s = validate(state)
    out = {k: [] for k in ("X", "Z", "Hidden", "F", "products", "running")}
    for b in range(s["B"]):
        for t in range(s["T"]):
            a, c = s[f"x{b}{t}0"], s[f"x{b}{t}1"]
            out["X"].extend((a, c))
            row = row_authority(s, a, c)
            for key in ("Z", "Hidden", "F"):
                out[key].extend(row[key])
            for key in ("products", "running"):
                out[key].append(row[key])
    return out


def self_check():
    fixture = json.loads(FIXTURE.read_text())
    for case in fixture["cases"]:
        out = expectation(defaults() | case["patch"])
        for key in ("Z", "Hidden", "F"):
            if key in case:
                assert out[key] == [Q(v) for v in case[key]], (case["id"], key)
    first = expectation(defaults())
    for d in range(2):
        assert first["products"][0][d] == [Q(v) for v in fixture["firstOutput"][f"products{d}"]]
        assert first["running"][0][d] == [Q(v) for v in fixture["firstOutput"][f"running{d}"]]
    for B in (1, 2):
        for T in (1, 2, 3):
            state = defaults() | {"B": B, "T": T}
            out = expectation(state)
            for b in range(B):
                for t in range(T):
                    changed = expectation(state | {f"x{b}{t}0": -3})
                    for other in range(B*T):
                        if other != b*T+t:
                            assert changed["F"][2*other:2*other+2] == out["F"][2*other:2*other+2]
            # Every row sees the same final bias, regardless of activation pattern.
            shifted = expectation(state | {"fb20": 0.5})
            assert all(shifted["F"][i]-v == (Q(1, 2) if i % 2 == 0 else 0) for i, v in enumerate(out["F"]))
    for patch in fixture["badPatches"] + [{"x121": float("nan")}, {"f221": float("inf")}, {"B": True}, {"fb12": "0"}]:
        try:
            expectation(defaults() | patch)
        except ValueError:
            pass
        else:
            raise AssertionError(("Accepted invalid state", patch))
    # Direct reusable helper authority: finite derived rows are not raw-state bounded.
    s = validate(defaults())
    assert row_authority(s, Q(6), Q(-1, 2))["F"] == [Q(37, 8), Q(13, 8)]


if __name__ == "__main__":
    self_check()
    print("IV32 authority executed only by owner after explicit clearance.")
