"""Independent one-hot/Fraction lookup authority. SOURCE ONLY; NEVER RUN HERE."""
from fractions import Fraction as F
import json
from pathlib import Path

FIELDS = {"e00", "e01", "e10", "e11", "e20", "e21", "B", "T",
          "i00", "i01", "i02", "i10", "i11", "i12"}


def expectation(state):
    if type(state) is not dict or set(state) != FIELDS:
        raise ValueError("Exactly fourteen own named fields are required.")
    for key, value in state.items():
        if isinstance(value, bool) or not isinstance(value, (int, F)):
            raise ValueError("Only finite exact numeric scalars are accepted.")
        low, high = ((-4, 4) if key.startswith("e") else
                     (1, 2) if key == "B" else (1, 3) if key == "T" else (0, 2))
        if not low <= value <= high or (not key.startswith("e") and value != int(value)):
            raise ValueError(f"Invalid {key}, including inactive slots.")
    batch, length = int(state["B"]), int(state["T"])
    table = [[F(state[f"e{r}{d}"]) for d in range(2)] for r in range(3)]
    ids = [[int(state[f"i{b}{t}"]) for t in range(length)] for b in range(batch)]
    # Independent selector sum over ALL vocabulary rows, not indexed row copying.
    values = [sum((F(ids[b][t] == r) * table[r][d] for r in range(3)), F(0))
              for b in range(batch) for t in range(length) for d in range(2)]
    return {"shape": [batch, length, 2], "ids": [i for row in ids for i in row],
            "E": [x for row in table for x in row], "X": values}


def self_check():
    fixture = json.loads((Path(__file__).resolve().parents[2]/"fixtures/p03/iv16.json").read_text())
    base = {k: F(str(v)) for k, v in fixture["defaultState"].items()}
    for case in fixture["cases"]:
        actual = expectation(base | {k: F(str(v)) for k, v in case["patch"].items()})
        assert actual["shape"] == case["shape"], case["id"]
        assert actual["X"] == list(map(F, case["X"])), case["id"]
        assert actual["ids"] == case["ids"], case["id"]
    for patch in fixture["badPatches"]:
        try:
            expectation(base | {k: F(str(v)) for k, v in patch.items()})
        except ValueError:
            pass
        else:
            raise AssertionError(f"Accepted invalid patch {patch}")
    for key in base:
        missing = dict(base)
        del missing[key]
        for bad in (missing, base | {key: True}, base | {key: "1"}, base | {key: []}):
            try:
                expectation(bad)
            except ValueError:
                pass
            else:
                raise AssertionError(f"Accepted malformed {key}")


if __name__ == "__main__":
    self_check()
    print("IV-16 Fraction/one-hot assertions completed; not runtime evidence until executed.")
