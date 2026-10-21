"""Independent Fraction polynomials / Decimal direct exponential quotient. UNRUN.

No production/reference imports. Earlier independent authorities establish Q/K/raw/P;
O is a separate defining numerator/denominator quotient, never canonical max-shift
or a translation of the production weighted-value loop.
"""
from decimal import Decimal as D, localcontext
from fractions import Fraction as F
import json
from iv22_fraction import ROOT, BASE_FIELDS, validate, expectation as projection
from iv23_decimal import PRECISION, RELATIVE, decimal, close
from iv24_decimal import expectation as ratios


def expectation(state):
    s = validate(state, True)
    exact = projection({key: value for key, value in s.items() if key in BASE_FIELDS})
    real = ratios(state)
    batch, length, width = exact["B"], exact["T"], exact["Dv"]
    outputs = []
    with localcontext() as context:
        context.prec = PRECISION
        for row in range(batch * length):
            b = row // length
            start = row * length
            permitted = [j for j in range(length) if real["allowed"][start + j]]
            weights = {j: real["scores"][start + j].exp() for j in permitted}
            denominator = sum(weights.values(), D(0))
            for f in range(width):
                # Direct quotient, distinct from sum of rounded p_j * rounded V_j.
                numerator = sum((weights[j] * decimal(exact["V"][(b * length + j) * width + f])
                                 for j in permitted), D(0))
                outputs.append(numerator / denominator)
    return {**exact, **real, "O": outputs}


def polynomial(terms, width):
    return sum((decimal(F(coefficient)) * (D(exponent) / D(width).sqrt()).exp()
                for exponent, coefficient in terms.items()), D(0))


def weighted_close(actual, expected, scale):
    # Signed cancellation is conditioned by absolute contributions, not relative to zero.
    assert abs(actual - expected) <= RELATIVE * max(D(1), scale), (actual, expected)


def fixture_checks(chapter, default_mode):
    base = json.loads((ROOT / "fixtures/p05/iv22.json").read_text())["defaultState"]
    base |= {"mode": default_mode, "valid0": 1, "valid1": 1, "valid2": 1, "shift": 0}
    fixture = json.loads((ROOT / f"fixtures/p05/iv{chapter}.json").read_text())
    with localcontext() as context:
        context.prec = PRECISION
        for case in fixture["cases"]:
            state = base | case["patch"]
            actual = expectation(state)
            assert actual["raw"] == list(map(F, case["raw"])), case["id"]
            assert actual["V"] == list(map(F, case["V"])), case["id"]
            length, width = state["T"], state["Dv"]
            assert len(case["rows"]) == state["B"] * length
            for row, literal in enumerate(case["rows"]):
                assert len(literal["powers"]) == length
                assert len(literal["numerators"]) == width
                assert any(power is not None for power in literal["powers"])
                b = row // length
                # Verify the literal rational expressions as exact coefficient identities,
                # independently of all Decimal arithmetic and implementations.
                denominator = {}
                numerators = [{} for _ in range(width)]
                anchor = None
                for j, power in enumerate(literal["powers"]):
                    at = row * length + j
                    assert actual["allowed"][at] == (power is not None)
                    if power is None:
                        assert actual["probabilities"][at] == 0
                        continue
                    offset = F(case["raw"][at]) - power
                    anchor = offset if anchor is None else anchor
                    assert offset == anchor, (case["id"], "wrong exponential powers")
                    denominator[str(power)] = denominator.get(str(power), F(0)) + 1
                    for f in range(width):
                        coefficient = F(case["V"][(b * length + j) * width + f])
                        key = str(power)
                        numerators[f][key] = numerators[f].get(key, F(0)) + coefficient
                canonical = lambda terms: {str(k): F(v) for k, v in terms.items() if F(v) != 0}
                assert canonical(denominator) == canonical(literal["denominator"]), case["id"]
                denom = polynomial(literal["denominator"], state["Dk"])
                for j, power in enumerate(literal["powers"]):
                    expected = D(0) if power is None else (D(power) / D(state["Dk"]).sqrt()).exp() / denom
                    close(actual["probabilities"][row * length + j], expected)
                    if case.get("underflow"):
                        assert expected > 0  # Mathematical tails exist even when binary64 rounds to zero.
                for f in range(width):
                    assert canonical(numerators[f]) == canonical(literal["numerators"][f]), case["id"]
                    expected = polynomial(literal["numerators"][f], state["Dk"]) / denom
                    scale = sum((abs(decimal(F(case["V"][(b * length + j) * width + f])))
                                 for j, p in enumerate(literal["powers"]) if p is not None), D(0))
                    weighted_close(actual["O"][row * width + f], expected, scale)
                    # Independently link reciprocal-ratio probabilities to the direct quotient.
                    mixture = sum((actual["probabilities"][row * length + j]
                                   * decimal(actual["V"][(b * length + j) * width + f])
                                   for j in range(length)), D(0))
                    weighted_close(mixture, actual["O"][row * width + f], scale)
            for shift in (-10000, 10000):
                shifted = expectation(state | {"shift": shift})
                assert shifted["probabilities"] == actual["probabilities"]
                assert shifted["O"] == actual["O"]  # Exact real common-shift cancellation.
        for patch in fixture.get("fullyMasked", []) + fixture.get("badPatches", []):
            try:
                expectation(base | patch)
            except ValueError as error:
                if patch in fixture.get("fullyMasked", []):
                    assert "FULLY_MASKED_ROW" in str(error)
            else:
                raise AssertionError(f"Accepted invalid or unavailable {patch}")
    return base


def self_check():
    base = fixture_checks(25, 1)
    before = expectation(base | {"B": 2})
    after = expectation(base | {"B": 2, "x020": -4, "x021": 3})
    assert after["O"][:4] == before["O"][:4]
    assert after["O"][6:] == before["O"][6:]
    changed = expectation(base | {"B": 2, "wv00": -2, "wv10": 3})
    for key in ("Q", "K", "raw", "probabilities"):
        assert changed[key] == before[key]
    assert changed["O"] != before["O"]
    for dk in (1, 2):
        for dv in (1, 2):
            single = expectation(base | {"B": 2, "T": 1, "Dk": dk, "Dv": dv})
            assert single["O"] == list(map(decimal, single["V"]))


if __name__ == "__main__":
    self_check()
    print("IV-25 independent weighted-ratio sources checked only if owner executes this entry point.")
