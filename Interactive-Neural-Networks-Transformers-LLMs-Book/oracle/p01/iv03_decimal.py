"""IV-03 independent exponential-ratio authority, not binary64 simulation."""
from decimal import Decimal as D, localcontext
import json
from pathlib import Path


def rational(text):
    numerator, _, denominator = text.partition("/")
    return D(numerator)/D(denominator or "1")


def analytic(z):
    if not D(-40) <= z <= D(40):
        raise ValueError("The declared interval is [-40,40].")
    e = z.exp()
    square = e*e
    return {"relu":max(D(0),z), "reluSlope":D(1) if z>0 else D(0),
            "sigmoid":e/(1+e), "sigmoidSlope":e/(1+e)**2,
            "tanh":(square-1)/(square+1), "tanhSlope":4*square/(square+1)**2}


def self_check():
    fixture = json.loads((Path(__file__).resolve().parents[2]/"fixtures/p01/iv03.json").read_text())
    with localcontext() as context:
        context.prec = 100
        for case in fixture["cases"]:
            z = D(str((fixture["defaultState"] | case["patch"])["z"]))
            result = analytic(z)
            assert result["sigmoidSlope"] > 0 and result["tanhSlope"] > 0
            for key, expected in case["expected"].items():
                # Tail fixtures describe rounded binary64 outputs, not analytic zeros.
                assert abs(result[key]-rational(expected)) < D(str(fixture["absoluteTolerance"])), (case["id"],key)
            if case.get("smallPositiveSigmoid"):
                assert 0 < result["sigmoid"] < D("1e-17")
            opposite = analytic(-z)
            assert abs(result["sigmoid"]+opposite["sigmoid"]-1) < D("1e-90")
            assert abs(result["tanh"]+opposite["tanh"]) < D("1e-90")
        assert analytic(D(0))["sigmoidSlope"] == D(1)/4
        assert analytic(D(0))["reluSlope"] == 0  # A selected convention, not a derivative theorem.


if __name__ == "__main__":
    self_check()
    print("IV-03 Decimal identities and positive analytic tail slopes checked.")
