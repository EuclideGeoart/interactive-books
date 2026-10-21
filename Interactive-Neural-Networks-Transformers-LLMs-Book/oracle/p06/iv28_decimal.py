"""Independent reciprocal ratios and direct weighted quotients. UNRUN source."""
from decimal import Decimal as D, localcontext
from fractions import Fraction as F
import json
from iv27_fraction import ROOT, defaults, validate, expectation as projection

PRECISION = 110
RELATIVE = D("1e-80")


def decimal(value):
    value = F(value)
    return D(value.numerator) / D(value.denominator)


def relative(actual, expected):
    if expected == 0:
        assert actual == 0, (actual, expected)
    else:
        assert actual != 0 and abs(actual - expected) <= RELATIVE * abs(expected), (actual, expected)


def conditioned(actual, expected, scale):
    assert abs(actual - expected) <= RELATIVE * max(D(1), scale), (actual, expected)


def expectation(state):
    s = validate(state, 28)
    exact = projection({key: s[key] for key in defaults()})
    B, T, H, dv = s["B"], s["T"], s["H"], s["Dv"]
    with localcontext() as context:
        context.prec = PRECISION
        scores = [decimal(value) / D(s["Dk"]).sqrt() for value in exact["raw"]]
        allowed = [not (s["mode"] in (1, 3) and j > i)
                   and not (s["mode"] in (2, 3) and s[f"valid{j}"] == 0)
                   for b in range(B) for h in range(H) for i in range(T) for j in range(T)]
        probabilities, output = [], []
        for row in range(B * H * T):
            b, h = row // (H * T), row // T % H
            permitted = [j for j in range(T) if allowed[row*T+j]]
            if not permitted:
                raise ValueError(f"FULLY_MASKED_ROW: batch {b}, head {h}, query {row % T}")
            logits = scores[row*T:(row+1)*T]
            probabilities.extend(D(0) if j not in permitted else
                                 D(1) / sum(((logits[k]-logits[j]).exp() for k in permitted), D(0))
                                 for j in range(T))
            exponentials = {j: logits[j].exp() for j in permitted}
            denominator = sum(exponentials.values(), D(0))
            for f in range(dv):
                numerator = sum((exponentials[j] * decimal(exact["VHeads"][((b*H+h)*T+j)*dv+f])
                                 for j in permitted), D(0))
                output.append(numerator / denominator)
        return exact | {"scores": scores, "allowed": allowed,
                        "logits": [value + decimal(s["shift"]) for value in scores],
                        "probabilities": probabilities, "OHeads": output}


def polynomial(terms, width):
    return sum((decimal(coefficient) * (D(power)/D(width).sqrt()).exp()
                for power, coefficient in terms.items()), D(0))


def fixture_checks():
    projections = json.loads((ROOT / "fixtures/p06/iv27.json").read_text())
    fixture = json.loads((ROOT / "fixtures/p06/iv28.json").read_text())
    with localcontext() as context:
        context.prec = PRECISION
        for case in fixture["cases"]:
            patch = projections["cases"][case.get("projectionCase", 0)]["patch"] | case["patch"]
            s = defaults(28) | patch
            actual = expectation(s)
            assert actual["raw"] == list(map(F, case["raw"])), case["id"]
            assert actual["VHeads"] == list(map(F, case["VHeads"])), case["id"]
            T, dv = s["T"], s["Dv"]
            assert len(case["rows"]) == s["B"] * s["H"] * T
            for row, literal in enumerate(case["rows"]):
                assert len(literal["powers"]) == T and len(literal["numerators"]) == dv
                denominator, numerators, anchor = {}, [{} for _ in range(dv)], None
                b, h = row // (s["H"]*T), row // T % s["H"]
                for j, power in enumerate(literal["powers"]):
                    assert actual["allowed"][row*T+j] == (power is not None)
                    if power is None:
                        assert actual["probabilities"][row*T+j] == 0
                        continue
                    offset = actual["raw"][row*T+j] - power
                    anchor = offset if anchor is None else anchor
                    assert offset == anchor
                    key = str(power)
                    denominator[key] = denominator.get(key, F(0)) + 1
                    for f in range(dv):
                        value = actual["VHeads"][((b*s["H"]+h)*T+j)*dv+f]
                        numerators[f][key] = numerators[f].get(key, F(0)) + value
                canonical = lambda terms: {str(k): F(v) for k, v in terms.items() if F(v) != 0}
                assert canonical(denominator) == canonical(literal["denominator"])
                Z = polynomial(literal["denominator"], s["Dk"])
                for j, power in enumerate(literal["powers"]):
                    expected = D(0) if power is None else (D(power)/D(s["Dk"]).sqrt()).exp()/Z
                    relative(actual["probabilities"][row*T+j], expected)
                for f in range(dv):
                    assert canonical(numerators[f]) == canonical(literal["numerators"][f])
                    expected = polynomial(literal["numerators"][f], s["Dk"])/Z
                    scale = sum((abs(decimal(actual["VHeads"][((b*s["H"]+h)*T+j)*dv+f]))
                                 * (D(power)/D(s["Dk"]).sqrt()).exp()/Z
                                 for j, power in enumerate(literal["powers"]) if power is not None), D(0))
                    conditioned(actual["OHeads"][row*dv+f], expected, scale)
                    if expected != 0 and abs(expected) < D("1e-12"):
                        relative(actual["OHeads"][row*dv+f], expected)
            for shift in (-10000, 10000):
                shifted = expectation(s | {"shift": shift})
                assert shifted["probabilities"] == actual["probabilities"]
                assert shifted["OHeads"] == actual["OHeads"]
        for patch in fixture["fullyMasked"] + fixture["badPatches"]:
            try:
                expectation(defaults(28) | patch)
            except ValueError as error:
                if patch in fixture["fullyMasked"]:
                    assert "FULLY_MASKED_ROW" in str(error)
            else:
                raise AssertionError(f"Accepted invalid state {patch}")


if __name__ == "__main__":
    fixture_checks()
    print("IV28 independent source checks completed only if owner executes this entry point.")
