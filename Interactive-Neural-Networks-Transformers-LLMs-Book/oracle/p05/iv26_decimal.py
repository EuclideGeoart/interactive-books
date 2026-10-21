"""Same independent full-value authority, changed masks. Authored, NEVER RUN HERE."""
from decimal import localcontext
from iv23_decimal import PRECISION, decimal
from iv25_decimal import expectation, fixture_checks, weighted_close


def self_check():
    base = fixture_checks(26, 0)
    all_keys = expectation(base)
    causal = expectation(base | {"mode": 1})
    assert causal["O"][:2] != all_keys["O"][:2]
    for key in ("Q", "K", "V", "raw", "scores"):
        assert causal[key] == all_keys[key]
    for mode in (0, 1):
        assert expectation(base | {"mode": mode, "valid0": 0, "valid1": 0, "valid2": 0})["O"] == expectation(base | {"mode": mode})["O"]
    with localcontext() as context:
        context.prec = PRECISION
        for mode in range(4):
            result = expectation(base | {"B": 2, "mode": mode, "valid2": 0})
            assert len(result["O"]) == 12  # Last query is retained in both batches.
            for b in range(2):
                for i in range(3):
                    permitted = [j for j in range(3) if result["allowed"][(b * 3 + i) * 3 + j]]
                    for f in range(2):
                        values = [decimal(result["V"][(b * 3 + j) * 2 + f]) for j in permitted]
                        value = result["O"][(b * 3 + i) * 2 + f]
                        # Decimal rounding is disclosed at either convex-hull boundary.
                        scale = sum(map(abs, values))
                        if value < min(values):
                            weighted_close(value, min(values), scale)
                        if value > max(values):
                            weighted_close(value, max(values), scale)


if __name__ == "__main__":
    self_check()
    print("IV-26 independent mask/value sources checked only if owner executes this entry point.")
