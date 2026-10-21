"""IV-04 independent rational affine/piecewise-polynomial authority; unrun."""
from fractions import Fraction as F
import json
from pathlib import Path


def expectation(s):
    hidden_z, hidden_a, prediction = [], [], []
    for x0,x1 in ((s["x00"],s["x01"]),(s["x10"],s["x11"])):
        z0 = s["w11"]*x0+s["w12"]*x1+s["b1"]
        z1 = s["w21"]*x0+s["w22"]*x1+s["b2"]
        a0,a1 = max(F(0),z0),max(F(0),z1)
        hidden_z.extend((z0,z1)); hidden_a.extend((a0,a1))
        prediction.append(s["v1"]*a0+s["v2"]*a1+s["c"])
    return {"hiddenZ":hidden_z,"hiddenA":hidden_a,"prediction":prediction}


def self_check():
    fixture = json.loads((Path(__file__).resolve().parents[2]/"fixtures/p01/iv04.json").read_text())
    for case in fixture["cases"]:
        state = {k:F(str(v)) for k,v in (fixture["defaultState"] | case["patch"]).items()}
        result = expectation(state)
        assert result == {k:list(map(F,v)) for k,v in case["expected"].items()},case["id"]
        assert len(result["hiddenZ"]) == 4 and len(result["prediction"]) == 2
    assert fixture["shapes"]["prediction"] == [2,1]
    assert fixture["shapes"]["W2_col"] == [1,2]


if __name__ == "__main__":
    self_check()
    print("IV-04 exact two-sample hidden/output assertions completed.")
