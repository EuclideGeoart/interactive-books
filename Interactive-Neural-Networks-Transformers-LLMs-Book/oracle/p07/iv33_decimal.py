"""IV33 independent full-chain Decimal110 authority. SOURCE ONLY — UNRUN.

D2 difference-square normalization, Q/K-eliminated bilinear scores, reciprocal
probabilities, direct value/WO quotients, expanded piecewise FFN. No production
or canonical imports; no derived Decimal -> float conversion; no fixture writer.
"""
from decimal import Decimal as D, localcontext
from pathlib import Path
import json
import math
import sys

FIXTURE = Path(__file__).resolve().parents[2] / "fixtures/p07/iv33.json"
PRECISION = 110
EPS = D.from_float(2.0 ** -52)
IDENTITY = D("1e-80")
BINARY_BUDGET = D.from_float(8192 * 2.0 ** -52)


def dec(value):
    return D.from_float(value) if type(value) is float else D(value)


def defaults():
    return json.loads(FIXTURE.read_text())["defaultState"]


def validate(state):
    if type(state) is not dict or set(state) != set(defaults()):
        raise ValueError("INVALID_INPUT: exact state keys")
    integers = {"B", "T", "H", "Dk", "Dv", "mode", "valid0", "valid1", "valid2"}
    for key, value in state.items():
        if type(value) not in (int, float) or not math.isfinite(value):
            raise ValueError("NONFINITE: finite numeric scalars")
        lo, hi = ((1, 3) if key == "T" else (1, 2) if key in {"B", "H", "Dk", "Dv"}
                  else (0, 3) if key == "mode" else (0, 1) if key.startswith("valid")
                  else (-10000, 10000) if key == "shift" else (1e-8, 4) if key.endswith("epsilon") else (-4, 4))
        if not lo <= value <= hi or (key in integers and int(value) != value):
            raise ValueError("INVALID_INPUT: bounds/integer choice")
    return {k: int(v) if k in integers else dec(v) for k, v in state.items()}


def norm_row(row, gamma, beta, epsilon):
    delta = (row[0]-row[1])/2
    variance = delta*delta
    den = (variance+epsilon).sqrt()
    normalized = [delta/den, -delta/den]
    output = [gamma[d]*normalized[d]+beta[d] for d in range(2)]
    gain = max(abs(g)*epsilon/(den**3) for g in gamma)
    return {"mean": (row[0]+row[1])/2, "variance": variance, "denominator": den,
            "centered": [delta, -delta], "normalized": normalized, "value": output, "gain": gain}


def ffn_row(s, row):
    z = [row[0]*s[f"f10{m}"]+row[1]*s[f"f11{m}"]+s[f"fb1{m}"] for m in range(3)]
    active = [m for m in range(3) if z[m] > 0]
    output, scale = [], []
    for d in range(2):
        terms = [row[e]*s[f"f1{e}{m}"]*s[f"f2{m}{d}"] for e in range(2) for m in active]
        terms += [s[f"fb1{m}"]*s[f"f2{m}{d}"] for m in active] + [s[f"fb2{d}"]]
        output.append(sum(terms, D(0)))
        scale.append(sum(map(abs, terms), D(0)))
    gain = max(sum((abs(s[f"f1{e}{m}"]*s[f"f2{m}{d}"]) for e in range(2) for m in active), D(0)) for d in range(2))
    return {"Z": z, "Hidden": [max(D(0), x) for x in z], "F": output, "scale": scale, "gain": gain}


def expectation(state):
    with localcontext() as ctx:
        ctx.prec = PRECISION
        return _expectation(validate(state))


def _expectation(s):
    B, T, H, Dk, Dv = (s[k] for k in ("B", "T", "H", "Dk", "Dv"))
    n1_records, n2_records = [], []
    X = [[s[f"x{b}{t}{d}"] for d in range(2)] for b in range(B) for t in range(T)]
    for row in X:
        n1_records.append(norm_row(row, [s["n1gamma0"], s["n1gamma1"]], [s["n1beta0"], s["n1beta1"]], s["n1epsilon"]))
    N1 = [r["value"] for r in n1_records]
    A = [[D(0), D(0)] for _ in X]
    A_scale = [[D(0), D(0)] for _ in X]
    A_gain = [[D(0), D(0)] for _ in X]
    shift_error = [[D(0), D(0)] for _ in X]
    raw, scores, P, allowed, O, C = [], [], [], [], [], [[D(0)]*(H*Dv) for _ in X]
    for b in range(B):
        for h in range(H):
            # Algebraically eliminate Q and K rather than dot projected vectors.
            bilinear = [[sum((s[f"wq{d}{h}{f}"]*s[f"wk{e}{h}{f}"] for f in range(Dk)), D(0)) for e in range(2)] for d in range(2)]
            V = [[sum((N1[b*T+j][e]*s[f"wv{e}{h}{f}"] for e in range(2)), D(0)) for f in range(Dv)] for j in range(T)]
            # Collapse WV and WO before summing keys: independent output polynomial.
            coefficients = [[sum((s[f"wv{e}{h}{f}"]*s[f"wo{h}{f}{d}"] for f in range(Dv)), D(0)) for d in range(2)] for e in range(2)]
            collapsed = [[sum((N1[b*T+j][e]*coefficients[e][d] for e in range(2)), D(0)) for d in range(2)] for j in range(T)]
            for i in range(T):
                dots = [sum((N1[b*T+i][d]*bilinear[d][e]*N1[b*T+j][e] for d in range(2) for e in range(2)), D(0)) for j in range(T)]
                row_scores = [x/D(Dk).sqrt() for x in dots]
                mask = [((s["mode"] not in (1, 3) or j <= i) and (s["mode"] not in (2, 3) or s[f"valid{j}"] == 1)) for j in range(T)]
                J = [j for j in range(T) if mask[j]]
                if not J:
                    raise ValueError("FULLY_MASKED_ROW: entire block unavailable")
                probs = [D(0) if j not in J else 1/sum(((row_scores[k]-row_scores[j]).exp() for k in J), D(0)) for j in range(T)]
                anchor = max(row_scores[j] for j in J)
                terms = {j: (row_scores[j]-anchor).exp() for j in J}
                denominator = sum(terms.values(), D(0))
                raw.extend(dots); scores.extend(row_scores); P.extend(probs); allowed.extend(mask)
                for f in range(Dv):
                    quotient = sum((terms[j]*V[j][f] for j in J), D(0))/denominator
                    O.append(quotient); C[b*T+i][h*Dv+f] = quotient
                score_gain = max(
                    (sum((abs(sum((bilinear[d][e]*N1[b*T+j][e] for e in range(2)), D(0))) for d in range(2)), D(0))
                     + sum((abs(sum((N1[b*T+i][d]*bilinear[d][e] for d in range(2)), D(0))) for e in range(2)), D(0)))/D(Dk).sqrt() for j in J)
                actual_logit_magnitude = max(abs(row_scores[j]+s["shift"]) for j in J)
                shift_row_budget = 128*EPS+8*EPS*(1+actual_logit_magnitude)
                for d in range(2):
                    quotient = sum((terms[j]*collapsed[j][d] for j in J), D(0))/denominator
                    A[b*T+i][d] += quotient
                    absolute = sum((probs[j]*sum((abs(N1[b*T+j][e]*s[f"wv{e}{h}{f}"]*s[f"wo{h}{f}{d}"]) for e in range(2) for f in range(Dv)), D(0)) for j in J), D(0))
                    A_scale[b*T+i][d] += absolute
                    logit_gain = sum((probs[j]*abs(collapsed[j][d]-quotient) for j in J), D(0))
                    value_gain = sum((probs[j]*sum((abs(coefficients[e][d]) for e in range(2)), D(0)) for j in J), D(0))
                    A_gain[b*T+i][d] += score_gain*logit_gain+value_gain
                    # The inherited bound is ABSOLUTE deltaP, so its value/WO gain has no P factor.
                    shift_gain = sum((sum((abs(N1[b*T+j][e]*s[f"wv{e}{h}{f}"]*s[f"wo{h}{f}{d}"]) for e in range(2) for f in range(Dv)), D(0)) for j in J), D(0))
                    shift_error[b*T+i][d] += shift_row_budget*shift_gain
    R1 = [[X[n][d]+A[n][d] for d in range(2)] for n in range(B*T)]
    for row in R1:
        n2_records.append(norm_row(row, [s["n2gamma0"], s["n2gamma1"]], [s["n2beta0"], s["n2beta1"]], s["n2epsilon"]))
    N2 = [r["value"] for r in n2_records]
    ff = [ffn_row(s, row) for row in N2]
    F = [r["F"] for r in ff]
    Y = [[R1[n][d]+F[n][d] for d in range(2)] for n in range(B*T)]
    G1 = max(r["gain"] for r in n1_records)
    GA = max(max(row) for row in A_gain)
    G2 = max(r["gain"] for r in n2_records)
    GF = max(r["gain"] for r in ff)
    flat = lambda rows: [v for row in rows for v in row]
    scale = [[abs(X[n][d])+A_scale[n][d]+ff[n]["scale"][d] for d in range(2)] for n in range(B*T)]
    propagated_shift = [(1+n2_records[n]["gain"]*ff[n]["gain"])*max(shift_error[n]) for n in range(B*T)]
    return {"X": flat(X), "N1": flat(N1), "Attnraw": raw, "Attnscores": scores,
            "Attnallowed": allowed, "Attnprobabilities": P, "AttnOHeads": O, "AttnC": flat(C),
            "AttnY": flat(A), "R1": flat(R1), "N2": flat(N2), "Z": flat([r["Z"] for r in ff]),
            "Hidden": flat([r["Hidden"] for r in ff]), "F": flat(F), "Y": flat(Y),
            "condition": {"LN1": G1, "attention": GA, "LN2": G2, "FFN": GF,
                          "chain": (1+G2*GF)*(1+GA*G1), "outputScale": flat(scale),
                          "shiftDownstream": [x for x in propagated_shift for _ in range(2)]},
            "N1Records": n1_records, "N2Records": n2_records}


def identity(actual, expected, scale=None):
    allowance = IDENTITY*(abs(expected) if expected else max(D(1), scale or D(0)))
    assert abs(actual-expected) <= allowance, (actual, expected, allowance)


def self_check():
    with localcontext() as ctx:
        ctx.prec = PRECISION
        fixture = json.loads(FIXTURE.read_text())
        base = expectation(defaults())
        s = (D(1)/4).exp(); a = (1-s*s)/(2*(1+s+s*s)); u = 1/D(13).sqrt()
        v = (1+a)/((1+a)**2+3).sqrt()
        literal = {"N1": [D(".5"), D("-.5"), D(0), D(0), D("-.5"), D(".5")],
                   "AttnY": [D(0), D(1), D(0), D(".5"), D(0), 2*a],
                   "R1": [D(3), D(2), D(2), D(5)/2, D(-1), 1+2*a],
                   "N2": [u, -u, -D(1)/7, D(1)/7, -v, v],
                   "F": [u, u/2, D(0), -D(1)/14, D(0), -v/2],
                   "Y": [3+u, 2+u/2, D(2), D(17)/7, D(-1), 1+2*a-v/2]}
        for key, expected in literal.items():
            for actual, truth in zip(base[key], expected, strict=True):
                identity(actual, truth)
        for case in fixture["cases"]:
            out = expectation(defaults() | case["patch"])
            for key in ("N1", "AttnY", "R1", "N2", "F", "Y"):
                if key in case:
                    for actual, truth in zip(out[key], case[key], strict=True):
                        identity(actual, dec(truth))
            if case["id"] == "derived-outside-raw-bounds":
                identity(out["Y"][0], D(17)/2+u); identity(out["Y"][1], D(15)/2+u/2)
        for B in (1, 2):
            for T in (1, 2, 3):
                for H in (1, 2):
                    for Dk in (1, 2):
                        for Dv in (1, 2):
                            for mode in (0, 1, 2, 3):
                                out = expectation(defaults() | {"B": B, "T": T, "H": H, "Dk": Dk, "Dv": Dv, "mode": mode})
                                assert len(out["Y"]) == B*T*2
                                for n in range(B*H*T):
                                    probs = out["Attnprobabilities"][n*T:(n+1)*T]
                                    identity(sum(probs, D(0)), D(1))
                                    assert all(p == 0 for p, ok in zip(probs, out["Attnallowed"][n*T:(n+1)*T]) if not ok)
        shifted = expectation(defaults() | {"shift": 10000})
        assert base["Y"] == shifted["Y"]  # Real authority cancels the common shift algebraically.
        for patch in fixture["fullyMaskedPatches"] + fixture["badPatches"] + [{"x121": float("nan")}, {"fb20": "0"}, {"B": True}]:
            try:
                expectation(defaults() | patch)
            except ValueError:
                pass
            else:
                raise AssertionError(("Accepted unavailable state", patch))


if __name__ == "__main__":
    if len(sys.argv) > 1:
        # Decimal strings preserve110-digit truth through the test bridge.
        print(json.dumps(expectation(json.loads(sys.argv[1], parse_int=lambda token: -0.0 if token == '-0' else int(token))), default=str))
    else:
        self_check()
        print("IV33 authority executed only by owner after explicit clearance.")
