"""Independent scalar-objective/indicator derivative authority. AUTHORED, NOT RUN.

No implementation/reference imports and no reverse/scatter accumulation engine.
Every row partial is its own complete indicator sum. Residuals are real Decimal
sigmoid derivatives, distinct from binary64's specified stored p-y operation.
"""
from decimal import Decimal as D, localcontext
from fractions import Fraction as F
import json
from pathlib import Path

WEIGHTS = ("e00", "e01", "e10", "e11", "e20", "e21")
FIELDS = set(WEIGHTS) | {"T", "i0", "i1", "i2", "y0", "y1", "y2", "u0", "u1", "b", "eta", "steps"}


def validate(state):
    if type(state) is not dict or set(state) != FIELDS:
        raise ValueError("Exactly eighteen own named fields are required.")
    for key, value in state.items():
        if isinstance(value, bool) or not isinstance(value, (int, D)) or not D(value).is_finite():
            raise ValueError(f"{key} must be a finite Decimal scalar.")
        low, high = ((1, 3) if key in ("T", "steps") else
                     (0, 2) if key.startswith("i") else
                     (0, 1) if key.startswith("y") or key == "eta" else (-4, 4))
        if not low <= value <= high:
            raise ValueError(f"{key} outside editor bounds.")
        if (key in ("T", "steps") or key.startswith(("i", "y"))) and value != int(value):
            raise ValueError(f"{key} must be an integer, including inactive slots.")


def log1p_small(q):
    if q >= D("0.1"):
        return (1+q).ln()
    # Alternating series retains q even if 1+q rounds to 1 at this precision.
    total, power, index = D(0), q, 1
    while True:
        term = power/index
        updated = total+term if index % 2 else total-term
        if updated == total:
            return total
        total, power, index = updated, power*q, index+1


def objective_partials(parameters, ids, targets):
    table, readout, bias = parameters
    length = D(len(ids))
    # Explicit selector sums give the objective independently of lookup code.
    features = [[sum((D(ids[t] == r)*table[r][d] for r in range(3)), D(0))
                 for d in range(2)] for t in range(len(ids))]
    logits = [bias+sum((readout[d]*features[t][d] for d in range(2)), D(0))
              for t in range(len(ids))]
    terms, residuals, probabilities = [], [], []
    for z, y in zip(logits, targets):
        q = (-abs(z)).exp()
        terms.append(log1p_small(q)+(z if z >= 0 and y == 0 else -z if z < 0 and y == 1 else 0))
        probabilities.append(1/(1+q) if z >= 0 else q/(1+q))
        # Stable derivative of softplus(z)-y*z; retains positive-label tails.
        residuals.append(((1-y)-y*q)/(1+q) if z >= 0 else ((1-y)*q-y)/(1+q))
    dz = [v/length for v in residuals]
    row_sums = [sum((D(ids[t] == r)*dz[t] for t in range(len(ids))), D(0)) for r in range(3)]
    de = [[readout[d]*row_sums[r] for d in range(2)] for r in range(3)]
    du = [sum((dz[t]*features[t][d] for t in range(len(ids))), D(0)) for d in range(2)]
    db = sum(dz, D(0))
    return dict(E=[x for row in table for x in row], u=list(readout), b=bias,
                X=[x for row in features for x in row], logits=logits,
                probabilities=probabilities, losses=terms, loss=sum(terms, D(0))/length,
                dZ=dz, rowSums=row_sums, dE=[x for row in de for x in row], dU=du, dB=db,
                contributions=[[dz[t]*readout[d] for d in range(2)] for t in range(len(ids))])


def expectation(state, precision=120):
    validate(state)
    with localcontext() as context:
        context.prec = precision
        table = [[D(state[f"e{r}{d}"]) for d in range(2)] for r in range(3)]
        readout, bias = [D(state[f"u{d}"]) for d in range(2)], D(state["b"])
        ids = [int(state[f"i{t}"]) for t in range(int(state["T"]))]
        targets = [D(state[f"y{t}"]) for t in range(len(ids))]
        history = []
        for step in range(int(state["steps"])):
            old = objective_partials((table, readout, bias), ids, targets)
            history.append(old)
            # Simultaneous scalar-objective partials at the SAME old tuple.
            table = [[table[r][d]-state["eta"]*old["dE"][2*r+d] for d in range(2)] for r in range(3)]
            readout = [readout[d]-state["eta"]*old["dU"][d] for d in range(2)]
            bias -= state["eta"]*old["dB"]
        final = objective_partials((table, readout, bias), ids, targets)
        return dict(initial=history[0], history=history, final=final)


def self_check():
    fixture = json.loads((Path(__file__).resolve().parents[2]/"fixtures/p03/iv18.json").read_text())
    base = {k: D(str(v)) for k, v in fixture["defaultState"].items()}
    with localcontext() as context:
        context.prec = 120
        for case in fixture["cases"]:
            result = expectation(base | {k: D(str(v)) for k, v in case["patch"].items()})
            for stage in ("initial", "final"):
                for key, expected in case.get(stage, {}).items():
                    actual = result[stage][key]
                    actual_values = actual if isinstance(actual, list) else [actual]
                    expected_values = expected if isinstance(expected, list) else [expected]
                    for value, text in zip(actual_values, expected_values, strict=True):
                        rational = F(text)
                        authority = D(rational.numerator)/D(rational.denominator)
                        if authority == 0:
                            assert value == 0, (case["id"], stage, key)
                        else:
                            assert abs(value-authority) <= abs(authority)*D("1e-110"), (case["id"], stage, key)
            assert abs(result["initial"]["loss"]-D(2).ln()) < D("1e-110"), case["id"]
        default = expectation(base)
        x, w = D(73)/288, D(23)/576
        hand_loss = (2*log1p_small((-x).exp())+w+log1p_small((-w).exp()))/3
        assert abs(default["final"]["loss"]-hand_loss) < D("1e-110")
        # This real tail is deliberately NOT compared to binary64 stored p-1.
        real = objective_partials(([[D(4), D(4)], [D(0), D(1)], [D(1), D(1)]], [D(4), D(4)], D(4)), [0], [D(1)])
        q = D(-36).exp()
        assert real["dZ"][0] < 0
        assert abs(real["dZ"][0]+q/(1+q)) < D("1e-110")
        assert real["loss"] > 0
        saturated_state = base | {"T": D(1), "i0": D(0), "e00": D(4), "e01": D(4), "u0": D(4), "u1": D(-4), "b": D(-4), "eta": D(1), "steps": D(2)}
        real_saturated = expectation(saturated_state)
        assert real_saturated["history"][1]["logits"][0] > 50
        assert real_saturated["history"][1]["dZ"][0] < 0
        assert 0 < real_saturated["final"]["loss"] < D("1e-20")
    for patch in fixture["badPatches"]:
        try:
            expectation(base | {k: D(str(v)) for k, v in patch.items()})
        except ValueError:
            pass
        else:
            raise AssertionError(f"Accepted invalid {patch}")
    for key in base:
        missing = dict(base)
        del missing[key]
        for bad in (missing, base | {key: True}, base | {key: "1"}, base | {key: []}, base | {key: D("NaN")}):
            try:
                validate(bad)
            except ValueError:
                pass
            else:
                raise AssertionError(f"Accepted malformed {key}")


if __name__ == "__main__":
    self_check()
    print("IV-18 Decimal indicator/objective assertions completed; not runtime evidence until executed.")
