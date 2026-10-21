"""Independent real-vector Decimal authority. SOURCE ONLY; NOT EXECUTED.

Dot and squared distance are polynomial sums; cosine is a real identity.
Machine subnormal norms need not equal correctly rounded real unit lengths.
"""
from decimal import Decimal as D, localcontext
import json
from pathlib import Path


def expectation(state, precision=120):
    if type(state) is not dict or set(state) != {"a0", "a1", "b0", "b1"}:
        raise ValueError("Exactly four own named fields are required.")
    for value in state.values():
        if isinstance(value, bool) or not isinstance(value, (int, D)):
            raise ValueError("Use finite Decimal scalars, never coercion.")
        if not D(value).is_finite() or not -4 <= value <= 4:
            raise ValueError("Coordinates must be finite and in [-4,4].")
    with localcontext() as context:
        context.prec = precision
        a = [D(state[f"a{d}"]) for d in range(2)]
        b = [D(state[f"b{d}"]) for d in range(2)]
        dot = sum((a[d]*b[d] for d in range(2)), D(0))
        a2 = sum((x*x for x in a), D(0))
        b2 = sum((x*x for x in b), D(0))
        distance2 = sum(((a[d]-b[d])**2 for d in range(2)), D(0))
        n_a, n_b = a2.sqrt(), b2.sqrt()
        result = dict(dot=dot, normA=n_a, normB=n_b, distance=distance2.sqrt(),
                      normASquared=a2, normBSquared=b2, distanceSquared=distance2,
                      cosineAvailable=int(a2 != 0 and b2 != 0))
        if result["cosineAvailable"]:
            # Real identity; no clipped machine value or implementation input.
            result["cosine"] = dot/(a2*b2).sqrt()
        return result


def self_check():
    fixture = json.loads((Path(__file__).resolve().parents[2]/"fixtures/p03/iv17.json").read_text())
    base = {k: D(str(v)) for k, v in fixture["defaultState"].items()}
    for case in fixture["cases"]:
        actual = expectation(base | {k: D(str(v)) for k, v in case["patch"].items()})
        for key, value in case["exact"].items():
            assert actual[key] == D(value), (case["id"], key)
        if "cosineSquared" in case:
            assert abs(actual["cosine"]**2-D(case["cosineSquared"])) < D("1e-110"), case["id"]
            assert (actual["cosine"] > 0)-(actual["cosine"] < 0) == case["cosineSign"]
        else:
            assert "cosine" not in actual
    for tiny in (D("1e-200"), D("5e-324")):
        actual = expectation(dict(a0=tiny, a1=tiny, b0=tiny, b1=tiny))
        assert actual["dot"] > 0
        assert actual["cosine"] == 1
        assert actual["distance"] == 0
    rotated = expectation(dict(a0=D(0), a1=D(1), b0=D(-1), b1=D(1)))
    default = expectation(base)
    for key in ("dot", "normA", "normB", "distance", "cosine"):
        assert rotated[key] == default[key], key
    for patch in fixture["badPatches"]:
        try:
            expectation(base | {k: D(str(v)) for k, v in patch.items()})
        except ValueError:
            pass
        else:
            raise AssertionError(f"Accepted {patch}")
    for value in (D("NaN"), D("Infinity"), True, "1", None, []):
        try:
            expectation(base | {"a0": value})
        except ValueError:
            pass
        else:
            raise AssertionError("Accepted malformed coordinate")


if __name__ == "__main__":
    self_check()
    print("IV-17 Decimal real-vector assertions completed; not runtime evidence until executed.")
