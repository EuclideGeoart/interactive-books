"""Independent exact polynomial projection authority. Authored, NOT EXECUTED."""
from fractions import Fraction as F
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
BASE_FIELDS = {"B", "T", "Dk", "Dv"} | {
    f"x{b}{t}{d}" for b in range(2) for t in range(3) for d in range(2)
} | {f"w{p}{d}{f}" for p in "qkv" for d in range(2) for f in range(2)}


def validate(state, attention=False):
    fields = BASE_FIELDS | ({"mode", "valid0", "valid1", "valid2", "shift"} if attention else set())
    if type(state) is not dict or set(state) != fields:
        raise ValueError("Exactly the named scalar fields are required.")
    exact = {}
    for key, value in state.items():
        if type(value) not in (int, float, F):
            raise ValueError(f"Invalid numeric scalar {key}")
        try:
            value = F(value)
        except (ValueError, OverflowError) as error:
            raise ValueError(f"Nonfinite {key}") from error
        low, high = ((1, 3) if key == "T" else (1, 2) if key in ("B", "Dk", "Dv")
                     else (0, 3) if key == "mode" else (0, 1) if key.startswith("valid")
                     else (-10000, 10000) if key == "shift" else (-4, 4))
        discrete = key in ("B", "T", "Dk", "Dv", "mode") or key.startswith("valid")
        if not low <= value <= high or (discrete and value.denominator != 1):
            raise ValueError(f"Invalid {key}, including inactive slots")
        exact[key] = value
    return exact


def expectation(state):
    s = validate(state)
    batch, length, dk, dv = (int(s[k]) for k in ("B", "T", "Dk", "Dv"))
    result = {"B": batch, "T": length, "Dk": dk, "Dv": dv}
    # Each coordinate is the degree-two polynomial u*a+v*c, independent of XW code.
    for name, width in (("Q", dk), ("K", dk), ("V", dv)):
        result[name] = [s[f"x{b}{t}0"] * s[f"w{name.lower()}0{f}"]
                        + s[f"x{b}{t}1"] * s[f"w{name.lower()}1{f}"]
                        for b in range(batch) for t in range(length) for f in range(width)]
    return result


def self_check():
    fixture = json.loads((ROOT / "fixtures/p05/iv22.json").read_text())
    base = fixture["defaultState"]
    for case in fixture["cases"]:
        actual = expectation(base | case["patch"])
        for name in ("Q", "K", "V"):
            assert actual[name] == list(map(F, case[name])), (case["id"], name)
    for patch in fixture["badPatches"]:
        try:
            expectation(base | patch)
        except ValueError:
            pass
        else:
            raise AssertionError(f"Accepted invalid {patch}")
    for key in base:
        missing = dict(base)
        del missing[key]
        for bad in (missing, base | {key: True}, base | {key: "1"}, base | {key: float("nan")}):
            try:
                expectation(bad)
            except ValueError:
                pass
            else:
                raise AssertionError(f"Accepted malformed {key}")


if __name__ == "__main__":
    self_check()
    print("IV-22 exact polynomial checks completed; no evidence until executed by owner.")
