"""Independent reciprocal exponential-RATIO authority, not stable softmax. UNRUN."""
from decimal import Decimal as D, localcontext
import json
from iv22_fraction import ROOT, validate
from iv23_decimal import PRECISION, RELATIVE, close, expectation as scores


def expectation(state):
    s = validate(state, True)
    projected = scores(state, attention=True)
    batch, length = projected["B"], projected["T"]
    probabilities, allowed = [], []
    with localcontext() as context:
        context.prec = PRECISION
        for b in range(batch):
            for i in range(length):
                indices = [j for j in range(length)
                           if (s["mode"] not in (1, 3) or j <= i)
                           and (s["mode"] not in (2, 3) or s[f"valid{j}"] == 1)]
                if not indices:
                    raise ValueError(f"FULLY_MASKED_ROW batch {b}, query {i}")
                row = projected["scores"][(b * length + i) * length:(b * length + i + 1) * length]
                # Divide the entire defining denominator by exp(score_j), separately for j.
                # Common shift cancels symbolically; no maximum or canonical softmax code.
                p = [D(1) / sum(((row[k] - row[j]).exp() for k in indices), D(0))
                     if j in indices else D(0) for j in range(length)]
                assert abs(sum(p) - 1) <= RELATIVE
                probabilities.extend(p)
                allowed.extend(j in indices for j in range(length))
    return {**projected, "allowed": allowed, "probabilities": probabilities}


def self_check():
    base = json.loads((ROOT / "fixtures/p05/iv22.json").read_text())["defaultState"]
    base |= {"mode": 1, "valid0": 1, "valid1": 1, "valid2": 1, "shift": 0}
    fixture = json.loads((ROOT / "fixtures/p05/iv24.json").read_text())
    with localcontext() as context:
        context.prec = PRECISION
        for case in fixture["cases"]:
            state = base | case["patch"]
            actual = expectation(state)
            assert actual["raw"] == case["raw"], case["id"]
            divisor = D(state["Dk"]).sqrt()
            offset = 0
            for powers in case["powers"]:
                # Literal powers supply a second, direct real-weight identity, without max shifting.
                weights = [(D(power) / divisor).exp() if power is not None else D(0) for power in powers]
                denominator = sum(weights)
                for j, weight in enumerate(weights):
                    close(actual["probabilities"][offset + j], weight / denominator)
                    assert actual["allowed"][offset + j] == (powers[j] is not None)
                    if case.get("underflow"):
                        assert actual["probabilities"][offset + j] > 0  # real tails survive Decimal
                offset += len(powers)
            assert len(actual["probabilities"]) == offset
            for shift in (-10000, 10000):
                assert expectation(state | {"shift": shift})["probabilities"] == actual["probabilities"]
        for patch in fixture["fullyMasked"] + fixture["badPatches"]:
            try:
                expectation(base | patch)
            except ValueError as error:
                if patch in fixture["fullyMasked"]:
                    assert "FULLY_MASKED_ROW" in str(error)
            else:
                raise AssertionError(f"Accepted unavailable/invalid {patch}")


if __name__ == "__main__":
    self_check()
    print("IV-24 110-digit ratio checks completed; still unvalidated until owner execution.")
