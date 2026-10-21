"""IV-05 exact rational MSE and independent Decimal exponential-sum authority."""
from decimal import Decimal as D, localcontext
from fractions import Fraction as F
import json
from pathlib import Path


def expectation(s):
    if s["mode"] not in (0,1,2) or s["reduction"] not in (0,1):
        raise ValueError("Mode/reduction must be declared integer choices.")
    if any(s[k] not in (0,1,2) for k in ("class0","class1")):
        raise ValueError("Class IDs must be integer indices in [0,2].")
    if s["mode"] == 0:
        exact = [(F(str(s[p]))-F(str(s[y])))**2/2 for p,y in (("p0","y0"),("p1","y1"))]
        losses = [D(v.numerator)/D(v.denominator) for v in exact]
    elif s["mode"] == 1:
        if any(s[k] not in (0,1) for k in ("y0","y1")):
            raise ValueError("BCE targets are exactly 0 or 1.")
        losses = [(1+((1-2*s[y])*s[z]).exp()).ln() for z,y in (("z0","y0"),("z1","y1"))]
    else:
        rows = [[s["a0"],s["a1"],s["a2"]],[s["a2"],s["a1"],s["a0"]]]
        losses = []
        for row,key in zip(rows,("class0","class1")):
            target = row[int(s[key])]
            losses.append(sum(((v-target).exp() for v in row),D(0)).ln())
    total = sum(losses,D(0))
    return {"sampleLosses":losses,"sum":total,"mean":total/2,
            "reduced":total/2 if s["reduction"] == 0 else total}


def expression(text):
    q = (1+D(-2).exp()+D(-4).exp()).ln()
    ell = (1+D(-40).exp()).ln()
    r = (1+D(-40).exp()+D(-80).exp()).ln()
    known = {"ln2":D(2).ln(),"2*ln2":2*D(2).ln(),"ln3":D(3).ln(),"2*ln3":2*D(3).ln(),
             "ell":ell,"2*ell":2*ell,"40+ell":40+ell,"80+2*ell":80+2*ell,
             "2+q":2+q,"4+q":4+q,"3+q":3+q,"6+2*q":6+2*q,
             "80+r":80+r,"160+2*r":160+2*r}
    if text in known:
        return known[text]
    fraction = F(text)
    return D(fraction.numerator)/D(fraction.denominator)


def self_check():
    fixture = json.loads((Path(__file__).resolve().parents[2]/"fixtures/p01/iv05.json").read_text())
    with localcontext() as context:
        context.prec = 100
        results = {}
        for case in fixture["cases"]:
            state = {k:D(str(v)) for k,v in (fixture["defaultState"] | case["patch"]).items()}
            result = expectation(state)
            for key, expected in case["expected"].items():
                if key == "sampleLosses":
                    assert all(abs(a-expression(e)) < D("1e-90") for a,e in zip(result[key],expected)),case["id"]
                else:
                    assert abs(result[key]-expression(expected)) < D("1e-90"),(case["id"],key)
            assert abs(result["sum"]-2*result["mean"]) < D("1e-90")
            results[case["id"]] = result
        assert 0 < results["bce-extreme-correct"]["mean"] < D("1e-17")
        assert abs(results["multiclass-reversed-rows"]["mean"]-results["multiclass-shifted"]["mean"]) < D("1e-90")


if __name__ == "__main__":
    self_check()
    print("IV-05 rational/Decimal loss, target and reduction assertions completed.")
