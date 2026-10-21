"""IV-13 independent weighted-gradient histories. AUTHORED, NOT RUN.

Moments are finite weighted sums of all old gradients, not a translation of A's
recursive optimizer. 80/110-digit histories and hand rational/root bounds are
independent authorities. This module never imports the implementation.
"""
from decimal import Decimal as D, localcontext
from fractions import Fraction as F
import json
from pathlib import Path


def expectation(state, precision=80):
    bounds = {"w": ("-10", "10"), "eta": ("0", "1"), "method": ("0", "1"),
              "beta": ("0", ".99"), "beta1": ("0", ".99"), "beta2": ("0", ".99"),
              "epsilon": ("1e-8", "1"), "steps": ("1", "6")}
    if not isinstance(state, dict) or set(state) != set(bounds):
        raise ValueError("Supply exactly the eight declared starting fields.")
    for key, (low, high) in bounds.items():
        value = state[key]
        if (isinstance(value, bool) or not isinstance(value, (int, D))
                or not D(value).is_finite() or not D(low) <= value <= D(high)):
            raise ValueError(f"Invalid exact decimal scalar {key}.")
    if state["method"] not in (0, 1) or state["steps"] != int(state["steps"]):
        raise ValueError("Method and step count must be declared integers.")
    with localcontext() as context:
        context.prec = precision
        w, eta = D(state["w"]), D(state["eta"])
        beta, b1, b2, epsilon = (D(state[key]) for key in ("beta", "beta1", "beta2", "epsilon"))
        gradients, rows = [], []
        # beta=0 has weight 1 for the newest gradient; Decimal rejects 0**0.
        weight = lambda b, power: D(1) if power == 0 else b**power
        for n in range(1, int(state["steps"])+1):
            gradients.append(w)
            # t is Adam memory; iteration counts either optimizer.
            row = dict(iteration=D(n), t=D(n) if state["method"] == 1 else D(0),
                       gradient=w, oldW=w, oldLoss=w*w/2)
            if state["method"] == 0:
                velocity = sum((weight(beta, n-j-1)*g for j, g in enumerate(gradients)), D(0))
                delta = eta*velocity
                row.update(velocity=velocity, delta=delta)
            else:
                m = (1-b1)*sum((weight(b1, n-j-1)*g for j, g in enumerate(gradients)), D(0))
                v = (1-b2)*sum((weight(b2, n-j-1)*g*g for j, g in enumerate(gradients)), D(0))
                c1, c2 = 1-b1**n, 1-b2**n
                mh, vh = m/c1, v/c2
                root = context.sqrt(vh)
                denominator = root+epsilon
                delta = eta*mh/denominator
                row.update(m=m, v=v, correction1=c1, correction2=c2, mHat=mh, vHat=vh,
                           sqrtVHat=root, denominator=denominator, delta=delta)
            w -= delta
            row.update(w=w, loss=w*w/2)
            assert all(value.is_finite() for value in row.values())
            rows.append(row)
        return rows


def self_check():
    fixture = json.loads((Path(__file__).resolve().parents[2]/"fixtures/p02/iv13.json").read_text())
    base = {key: D(str(value)) for key, value in fixture["defaultState"].items()}
    with localcontext() as context:
        context.prec = 110
        tolerance = D("1e-70")
        def rational(text):
            q = F(text)
            return D(q.numerator)/D(q.denominator)
        for case in fixture["cases"]:
            state = base | {key: D(str(value)) for key, value in case["patch"].items()}
            rows, higher = expectation(state, 80), expectation(state, 110)
            for row, other in zip(rows, higher):
                for key, value in row.items():
                    assert abs(value-other[key]) < tolerance, (case["id"], key, "precision")
            for key in ("w", "loss", "velocity", "m", "v", "mHat", "vHat", "denominator", "delta"):
                if key not in case:
                    continue
                expected = case[key][1:] if key in ("w", "loss") else case[key]
                assert len(expected) == len(rows)
                for row, value in zip(rows, expected):
                    assert abs(row[key]-rational(value)) < tolerance, (case["id"], key)
        state = base | {"method": D(1)}
        rows, higher = expectation(state, 80), expectation(state, 110)
        for row, other in zip(rows, higher):
            for key, value in row.items():
                assert abs(value-other[key]) < tolerance, (key, "precision")
        second, hand = rows[1], fixture["adamSecond"]
        for key in ("m", "v", "mHat", "vHat"):
            assert abs(second[key]-rational(hand[key])) < tolerance, key
        assert second["correction1"] == second["correction2"] == rational(hand["correction"])
        for key in ("sqrtVHat", "denominator", "delta", "w", "loss"):
            low, high = map(D, hand[key])
            assert low < second[key] < high, key
        low, high = map(D, hand["sqrtVHat"])
        assert low*low < rational(hand["vHat"]) < high*high
        assert rows[0]["t"] == 1 and rows[1]["t"] == 2
        # Beta zero and a zero gradient do not retain old moments.
        for method in (D(0), D(1)):
            zero = expectation(base | {"method": method, "w": D(0)})
            assert all(row["w"] == row["loss"] == row["delta"] == 0 for row in zero)
        negative = expectation(base | {"method": D(1), "w": D(-1)})
        for positive, neg in zip(rows, negative):
            assert positive["w"] == -neg["w"] and positive["loss"] == neg["loss"]
        for patch in fixture["badPatches"]:
            try:
                expectation(base | {key: D(str(value)) for key, value in patch.items()})
            except ValueError:
                pass
            else:
                raise AssertionError(f"Accepted {patch}")
        for key in base:
            missing = dict(base)
            del missing[key]
            for invalid in (missing, base | {key: True}, base | {key: None}, base | {key: "1"},
                            base | {key: []}, base | {key: D("NaN")}, base | {key: D("Infinity")}):
                try:
                    expectation(invalid)
                except ValueError:
                    pass
                else:
                    raise AssertionError(f"Accepted malformed {key}")
        for invalid in (None, [], base | {"oldM": D(1)}):
            try:
                expectation(invalid)
            except ValueError:
                pass
            else:
                raise AssertionError("Accepted custom history")


if __name__ == "__main__":
    self_check()
    print("IV-13 independent Decimal assertions completed.")
