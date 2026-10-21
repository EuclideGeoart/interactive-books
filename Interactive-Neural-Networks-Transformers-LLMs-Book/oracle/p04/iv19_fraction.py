"""Independent expanded-polynomial Fraction authority. AUTHORED, UNEXECUTED.

No TS/reference imports and no reverse recurrence. Run only after owner releases
resource hold. Powers are differentiated termwise, including at wh=0.
"""
from fractions import Fraction as F
from pathlib import Path
import json

ORDERS = ((0, 1, 2), (0, 2, 1), (1, 0, 2), (1, 2, 0), (2, 0, 1), (2, 1, 0))
BOUNDS = dict(x0=(-4, 4), x1=(-4, 4), x2=(-4, 4), wx=(-2, 2), wh=(-2, 2),
              b=(-2, 2), h0=(-2, 2), T=(1, 3), activation=(0, 1), order=(0, 5))
INTEGERS = ("T", "activation", "order")


def validate(state, bounds=BOUNDS, integers=INTEGERS):
    if type(state) is not dict or set(state) != set(bounds):
        raise ValueError("Exactly the complete named scalar object is required.")
    result = {}
    for key, (low, high) in bounds.items():
        value = state[key]
        if isinstance(value, bool) or not isinstance(value, (int, float, F)):
            raise ValueError(f"{key}: finite numeric scalar required.")
        try:
            q = F(str(value)) if isinstance(value, float) else F(value)
        except (ValueError, OverflowError) as error:
            raise ValueError(f"{key}: finite numeric scalar required.") from error
        if not low <= q <= high or (key in integers and q.denominator != 1):
            raise ValueError(f"{key}: outside declared bounds/choices.")
        result[key] = q
    return result


def polynomial(a, r, bias, initial, inputs):
    n = len(inputs)
    return r**n*initial + a*sum((q*r**(n-j-1) for j, q in enumerate(inputs)), F(0)) + bias*sum((r**k for k in range(n)), F(0))


def partials(a, r, bias, initial, inputs):
    n = len(inputs)
    return dict(wx=sum((q*r**(n-j-1) for j, q in enumerate(inputs)), F(0)),
                wh=n*r**(n-1)*initial + a*sum(((n-j-1)*q*r**(n-j-2) for j, q in enumerate(inputs[:-1])), F(0)) + bias*sum((k*r**(k-1) for k in range(1, n)), F(0)),
                b=sum((r**k for k in range(n)), F(0)),
                boundary=r**n,
                x=[a*r**(n-j-1) for j in range(n)])


def expectation(state):
    s = validate(state)
    if s["activation"] != 0:
        raise ValueError("Fraction authority covers the linear polynomial only; use Decimal tanh authority.")
    ids = ORDERS[int(s["order"])]
    inputs = [s[f"x{j}"] for j in ids[:int(s["T"])]]
    states = [s["h0"]] + [polynomial(s["wx"], s["wh"], s["b"], s["h0"], inputs[:t]) for t in range(1, len(inputs)+1)]
    return dict(ids=list(ids), X=inputs, states=states, partials=partials(s["wx"], s["wh"], s["b"], s["h0"], inputs))


def self_check():
    fixture = json.loads((Path(__file__).resolve().parents[2]/"fixtures/p04/iv19.json").read_text())
    base = fixture["defaultState"]
    for case in fixture["cases"]:
        got = expectation(base | case["patch"])
        assert got["ids"] == case["ids"], case["id"]
        for key in ("X", "states"):
            assert got[key] == [F(v) for v in case[key]], (case["id"], key)
    for patch in fixture["badPatches"]:
        try:
            expectation(base | patch)
        except ValueError:
            continue
        raise AssertionError(f"Accepted invalid {patch}")
    # Independent zero-power derivative at zero, not 0/0 or wh division.
    p = expectation(base | {"wh": 0})["partials"]
    assert p["wh"] == 1 and p["wx"] == -1 and p["b"] == 1


if __name__ == "__main__":
    self_check()
    print("IV19 Fraction source assertions completed; execution evidence belongs to owner.")
