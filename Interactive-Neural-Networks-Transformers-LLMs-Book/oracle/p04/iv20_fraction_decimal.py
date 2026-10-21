"""Independent termwise polynomial and exp/path oracle; AUTHORED, UNEXECUTED.

Truncated derivatives belong to a suffix polynomial holding the BASELINE cut
state fixed. Real Decimal tanh slopes retain tails; they do not assert equality
with the implementation's binary64 1-h_stored*h_stored convention at saturation.
"""
from decimal import Decimal as D, localcontext
from fractions import Fraction as F
from pathlib import Path
from math import prod
import json
from iv19_fraction import BOUNDS, INTEGERS, ORDERS, validate, polynomial, partials

LOSS_BOUNDS = BOUNDS | dict(v=(-2, 2), c=(-2, 2), y=(-2, 2), eta=(0, 1), horizon=(1, 3))


def fraction_expectation(state):
    s = validate(state, LOSS_BOUNDS, INTEGERS+("horizon",))
    if s["activation"] != 0:
        raise ValueError("Linear Fraction authority only.")
    n = int(s["T"])
    inputs = [s[f"x{j}"] for j in ORDERS[int(s["order"])][:n]]
    states = [s["h0"]] + [polynomial(s["wx"], s["wh"], s["b"], s["h0"], inputs[:t]) for t in range(1, n+1)]
    used = min(int(s["horizon"]), n)
    cut = n-used
    boundary = states[cut]  # baseline value; never a function during differentiation
    p = s["v"]*states[-1]+s["c"]
    e = p-s["y"]
    h_partials = partials(s["wx"], s["wh"], s["b"], boundary, inputs[cut:])
    dh = [F(0) if t < cut else e*s["v"]*s["wh"]**(n-t) for t in range(n+1)]
    dz = [F(0) if t < cut else e*s["v"]*s["wh"]**(n-t-1) for t in range(n)]
    dx = [F(0)]*cut + [e*s["v"]*q for q in h_partials["x"]]
    scalars = dict(loss=e*e/2, prediction=p, error=e,
                   dWx=e*s["v"]*h_partials["wx"], dWh=e*s["v"]*h_partials["wh"], dB=e*s["v"]*h_partials["b"],
                   dV=e*states[-1], dC=e, dH0=dh[0] if cut == 0 else F(0),
                   boundaryAdjoint=e*s["v"]*h_partials["boundary"], cut=F(cut), usedHorizon=F(used))
    gradients = [scalars[k] for k in ("dWx", "dWh", "dB", "dV", "dC")]
    updated = [s[k]-s["eta"]*g for k, g in zip(("wx", "wh", "b", "v", "c"), gradients)]
    a, r, b, v, c = updated
    fresh = [s["h0"]]+[polynomial(a, r, b, s["h0"], inputs[:t]) for t in range(1, n+1)]
    fresh_p = v*fresh[-1]+c
    return dict(scalars=scalars, states=states, dH=dh, dZ=dz, dX=dx, updatedParameters=updated,
                updatedStates=fresh, updatedPrediction=fresh_p, finalLoss=(fresh_p-s["y"])**2/2)


def decimal(value):
    q = F(value)
    return D(q.numerator)/D(q.denominator)


def tanh_real(z):
    """Stable exp identity with positive real slope even at saturated output."""
    q = (-2*abs(z)).exp()
    value = (1-q)/(1+q)
    return (-value if z < 0 else value), 4*q/(1+q)**2


def decimal_forward(a, r, bias, initial, inputs, activation):
    states, slopes = [initial], []
    for x in inputs:
        z = a*x+r*states[-1]+bias
        h, slope = (z, D(1)) if activation == 0 else tanh_real(z)
        states.append(h)
        slopes.append(slope)
    return states, slopes


def decimal_expectation(state, precision=140):
    raw = validate(state, LOSS_BOUNDS, INTEGERS+("horizon",))
    with localcontext() as context:
        context.prec = precision
        s = {k: decimal(v) for k, v in raw.items()}
        n = int(s["T"])
        inputs = [s[f"x{j}"] for j in ORDERS[int(s["order"])][:n]]
        states, slopes = decimal_forward(s["wx"], s["wh"], s["b"], s["h0"], inputs, s["activation"])
        used = min(int(s["horizon"]), n)
        cut = n-used
        e = s["v"]*states[-1]+s["c"]-s["y"]
        # Every injection is multiplied by its later path, with no backward loop.
        later = [prod((s["wh"]*slopes[k] for k in range(t+1, n)), start=D(1)) for t in range(n)]
        dz = [D(0) if t < cut else e*s["v"]*slopes[t]*later[t] for t in range(n)]
        dh = [D(0) if t < cut else e*s["v"]*prod((s["wh"]*slopes[k] for k in range(t, n)), start=D(1)) for t in range(n+1)]
        gradients = [sum((dz[t]*inputs[t] for t in range(cut, n)), D(0)),
                     sum((dz[t]*states[t] for t in range(cut, n)), D(0)),
                     sum(dz[cut:], D(0)), e*states[-1], e]
        updated = [s[k]-s["eta"]*g for k, g in zip(("wx", "wh", "b", "v", "c"), gradients)]
        fresh, _ = decimal_forward(*updated[:3], s["h0"], inputs, s["activation"])
        p_new = updated[3]*fresh[-1]+updated[4]
        return dict(states=states, realSlopes=slopes, gradients=gradients, dZ=dz,
                    dX=[q*s["wx"] for q in dz], dH=dh, boundaryAdjoint=dh[cut], cut=cut,
                    loss=e*e/2, updatedStates=fresh, updatedParameters=updated,
                    updatedPrediction=p_new, finalLoss=(p_new-s["y"])**2/2)


def close_real(actual, expected):
    if expected == 0:
        assert actual == 0
    else:
        assert actual != 0 and abs(actual-expected) <= abs(expected)*D("1e-110"), (actual, expected)


def self_check():
    fixture = json.loads((Path(__file__).resolve().parents[2]/"fixtures/p04/iv20.json").read_text())
    base = fixture["defaultState"]
    for case in fixture["cases"]:
        got = fraction_expectation(base | case["patch"])
        assert got["scalars"] == {k: F(v) for k, v in case["scalars"].items()}, case["id"]
        for key in ("dX", "dZ", "dH"):
            assert got[key] == [F(v) for v in case[key]], (case["id"], key)
    got, literal = fraction_expectation(base), fixture["defaultUpdated"]
    assert got["updatedParameters"] == [F(v) for v in literal["parameters"]]
    assert got["updatedStates"] == [F(v) for v in literal["states"]]
    assert got["updatedPrediction"] == F(literal["prediction"])
    assert got["finalLoss"] == F(literal["residual"])**2/2
    # Sum of independent path injections must match forward-mode sensitivities.
    with localcontext() as context:
        context.prec = 140
        for horizon in (1, 2, 3):
            s = {k: decimal(v) for k, v in validate(base | {"activation": 1, "horizon": horizon}, LOSS_BOUNDS, INTEGERS+("horizon",)).items()}
            got = decimal_expectation(base | {"activation": 1, "horizon": horizon})
            cut = got["cut"]
            for key in ("wx", "wh", "b"):
                sensitivity = D(0)  # fixed saved boundary for truncated suffix
                for t in range(cut, 3):
                    injection = [D(1), D(2), D(-1)][t] if key == "wx" else got["states"][t] if key == "wh" else D(1)
                    sensitivity = got["realSlopes"][t]*(injection+s["wh"]*sensitivity)
                residual = s["v"]*got["states"][-1]+s["c"]-s["y"]
                close_real(got["gradients"][("wx", "wh", "b").index(key)], residual*s["v"]*sensitivity)
        real_h, real_slope = tanh_real(D(40))
        assert real_h < 1 and real_slope > 0
        assert D("1e-35") < real_slope < D("1e-33")
        # Do not round this oracle slope to the stored binary64 cancellation.
        close_real(real_slope, 4*D(-80).exp()/(1+D(-80).exp())**2)
    for patch in fixture["badPatches"]:
        try:
            fraction_expectation(base | patch)
        except ValueError:
            continue
        raise AssertionError(f"Accepted invalid {patch}")


if __name__ == "__main__":
    self_check()
    print("IV20 Fraction/Decimal source assertions completed; execution evidence belongs to owner.")
