"""Independent inverse-index / Fraction bilinear authority. SOURCE ONLY, UNRUN.

Only independent sibling authorities and hand-literal JSON are imported. No
production TS, chapter Python, NumPy or canonical attention reference imports.
"""
from fractions import Fraction as F
from pathlib import Path
import json
import math

ROOT = Path(__file__).resolve().parents[2]
BASE = json.loads((ROOT / "fixtures/p06/iv27.json").read_text())["defaultState"]
ATTENTION = {"mode": 1, "valid0": 1, "valid1": 1, "valid2": 1, "shift": 0}
OUTPUT = json.loads((ROOT / "fixtures/p06/iv29.json").read_text())["outputDefaults"]


def defaults(stage=27):
    return BASE | (ATTENTION if stage >= 28 else {}) | (OUTPUT if stage == 29 else {})


def validate(state, stage=27):
    expected = defaults(stage)
    if type(state) is not dict or set(state) != set(expected):
        raise ValueError("INVALID_INPUT: exact own state fields required")
    for key, value in state.items():
        if type(value) not in (int, float) or not math.isfinite(value):
            raise ValueError("NONFINITE: numeric finite scalar required")
        low, high = ((1, 3) if key == "T" else (1, 2) if key in ("B", "H", "Dk", "Dv")
                     else (0, 3) if key == "mode" else (0, 1) if key.startswith("valid")
                     else (-10000, 10000) if key == "shift" else (-4, 4))
        if not low <= value <= high:
            raise ValueError("INVALID_INPUT: bounded scalar required")
        if (key in ("B", "T", "H", "Dk", "Dv", "mode") or key.startswith("valid")) and int(value) != value:
            raise ValueError("INVALID_INPUT: integer choice required")
    return {key: int(value) if key in ("B", "T", "H", "Dk", "Dv", "mode") or key.startswith("valid") else value
            for key, value in state.items()}


def inverse_permutation(joined, B, T, H, Fwidth, features):
    for dim, high in ((B, 2), (T, 3), (H, 2), (Fwidth, 2), (features, 4)):
        if type(dim) is not int or not 1 <= dim <= high:
            raise ValueError("INVALID_INPUT: split dimensions")
    if features != H * Fwidth or type(joined) is not list or len(joined) != B * T * features:
        raise ValueError("SHAPE_MISMATCH: joined features/storage")
    if any(type(value) not in (int, float, F) or not math.isfinite(value) for value in joined):
        raise ValueError("NONFINITE: joined values")
    # Decode destination flat indices, then read their unique source positions.
    return [joined[((n // (Fwidth * T * H) * T + n // Fwidth % T) * H
                    + n // (Fwidth * T) % H) * Fwidth + n % Fwidth]
            for n in range(len(joined))]


def expectation(state):
    s = validate(state)
    B, T, H = s["B"], s["T"], s["H"]
    result = {key: s[key] for key in ("B", "T", "H", "Dk", "Dv")}
    result["X"] = [F(s[f"x{b}{t}{d}"]) for b in range(B) for t in range(T) for d in range(2)]
    for role in ("Q", "K", "V"):
        width = s["Dv"] if role == "V" else s["Dk"]
        result[f"W{role}"] = [F(s[f"w{role.lower()}{d}{h}{f}"])
                              for d in range(2) for h in range(H) for f in range(width)]
        joined = [sum((F(s[f"x{b}{t}{d}"]) * F(s[f"w{role.lower()}{d}{h}{f}"])
                       for d in range(2)), F(0))
                  for b in range(B) for t in range(T) for h in range(H) for f in range(width)]
        result[f"{role}Concat"] = joined
        result[f"{role}Split"] = list(joined)
        result[f"{role}Heads"] = inverse_permutation(joined, B, T, H, width, H * width)
    result["bilinear"] = [[sum((F(s[f"wq{d}{h}{f}"]) * F(s[f"wk{e}{h}{f}"])
                               for f in range(s["Dk"])), F(0))
                           for d in range(2) for e in range(2)] for h in range(H)]
    # Eliminate Q/K: X_i (WQ WK^T) X_j^T, independent of projected-dot arithmetic.
    result["raw"] = [sum((F(s[f"x{b}{i}{d}"]) * result["bilinear"][h][2*d+e]
                           * F(s[f"x{b}{j}{e}"]) for d in range(2) for e in range(2)), F(0))
                     for b in range(B) for h in range(H) for i in range(T) for j in range(T)]
    return result


def self_check():
    fixture = json.loads((ROOT / "fixtures/p06/iv27.json").read_text())
    sentinel = fixture["sentinels"]
    assert inverse_permutation(sentinel["joined"], 2, 3, 2, 2, 4) == sentinel["heads"]
    for case in fixture["cases"]:
        actual = expectation(defaults() | case["patch"])
        for key in ("QConcat", "QHeads", "KHeads", "VHeads", "bilinear"):
            if key in case:
                expected = ([[F(value) for value in row] for row in case[key]] if key == "bilinear"
                            else list(map(F, case[key])))
                assert actual[key] == expected, (case["id"], key)
    for H in (1, 2):
        for dk in (1, 2):
            for dv in (1, 2):
                actual = expectation(defaults() | {"B": 2, "T": 1, "H": H, "Dk": dk, "Dv": dv})
                assert len(actual["VHeads"]) == 2 * H * dv
    for patch in fixture["badPatches"]:
        try:
            expectation(defaults() | patch)
        except ValueError:
            pass
        else:
            raise AssertionError(f"Accepted invalid state {patch}")


if __name__ == "__main__":
    self_check()
    print("IV27 independent source checks completed only if owner executes this entry point.")
