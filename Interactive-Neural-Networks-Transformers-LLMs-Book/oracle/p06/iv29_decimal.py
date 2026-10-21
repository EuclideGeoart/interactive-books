"""Independent common-denominator output polynomial authority. UNRUN source."""
from decimal import Decimal as D, localcontext
import json
from iv27_fraction import ROOT, defaults, validate
from iv28_decimal import PRECISION, decimal, conditioned, expectation as attention


def expectation(state):
    s = validate(state, 29)
    prior = attention({key: s[key] for key in defaults(28)})
    B, T, H, dv = s["B"], s["T"], s["H"], s["Dv"]
    with localcontext() as context:
        context.prec = PRECISION
        C = [prior["OHeads"][((b*H+h)*T+t)*dv+f]
             for b in range(B) for t in range(T) for h in range(H) for f in range(dv)]
        WO = [decimal(s[f"wo{h}{f}{d}"]) for h in range(H) for f in range(dv) for d in range(2)]
        Y = []
        for b in range(B):
            for t in range(T):
                denominators, numerators = [], []
                for h in range(H):
                    start = ((b*H+h)*T+t)*T
                    terms = {j: prior["scores"][start+j].exp() for j in range(T) if prior["allowed"][start+j]}
                    denominators.append(sum(terms.values(), D(0)))
                    numerators.append([sum((weight * sum((decimal(prior["VHeads"][((b*H+h)*T+j)*dv+f])
                                                           * decimal(s[f"wo{h}{f}{d}"]) for f in range(dv)), D(0))
                                             for j, weight in terms.items()), D(0)) for d in range(2)])
                Z = D(1)
                for denominator in denominators:
                    Z *= denominator
                for d in range(2):
                    numerator = D(0)
                    for h in range(H):
                        term = numerators[h][d]
                        for g in range(H):
                            if g != h:
                                term *= denominators[g]
                        numerator += term
                    Y.append(numerator/Z)
        return prior | {"C": C, "WO": WO, "Y": Y}


def self_check():
    p27 = json.loads((ROOT / "fixtures/p06/iv27.json").read_text())
    p28 = json.loads((ROOT / "fixtures/p06/iv28.json").read_text())
    fixture = json.loads((ROOT / "fixtures/p06/iv29.json").read_text())
    with localcontext() as context:
        context.prec = PRECISION
        for case in fixture["cases"]:
            upstream = p28["cases"][case["attentionCase"]]
            s = defaults(29) | p27["cases"][upstream.get("projectionCase", 0)]["patch"] | upstream["patch"] | case["patch"]
            actual = expectation(s)
            assert actual["WO"] == list(map(decimal, case["WO"]))
            for key in ("C", "Y"):
                literal = case.get(f"literal{key}", case[f"first{key}"])
                for value, expected in zip(actual[key], literal):
                    conditioned(value, decimal(expected), abs(decimal(expected)))
            for b in range(s["B"]):
                for t in range(s["T"]):
                    for d in range(2):
                        terms = [actual["C"][(b*s["T"]+t)*s["H"]*s["Dv"]+c]*actual["WO"][2*c+d]
                                 for c in range(s["H"]*s["Dv"])]
                        conditioned(sum(terms, D(0)), actual["Y"][(b*s["T"]+t)*2+d], sum(map(abs, terms), D(0)))
            for shift in (-10000, 10000):
                assert expectation(s | {"shift": shift})["Y"] == actual["Y"]
        for patch in fixture["badPatches"]:
            try:
                expectation(defaults(29) | patch)
            except ValueError:
                pass
            else:
                raise AssertionError(f"Accepted invalid state {patch}")


if __name__ == "__main__":
    self_check()
    print("IV29 independent source checks completed only if owner executes this entry point.")
