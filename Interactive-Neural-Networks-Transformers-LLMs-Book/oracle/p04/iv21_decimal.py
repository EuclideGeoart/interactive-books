"""Independent closed powers and real exp-path products. AUTHORED, UNEXECUTED.

Each branch owns its candidate and history. This is initial-state sensitivity,
not a loss, accuracy measurement or a learned LSTM gate. Real slopes and stored
binary64 subtraction slopes have separate authorities, especially at z=40.
"""
from decimal import Decimal as D, localcontext
from fractions import Fraction as F
from pathlib import Path
from math import prod
import json
from iv19_fraction import validate
from iv20_fraction_decimal import tanh_real, decimal, close_real

BOUNDS = dict(h0=(-10, 10), alpha=(-4, 4), T=(1, 16), f=(0, 1), activation=(0, 1))


def expectation(state, precision=140):
    raw = validate(state, BOUNDS, ("T", "activation"))
    with localcontext() as context:
        context.prec = precision
        s = {k: decimal(v) for k, v in raw.items()}
        n, a, gate, h0 = int(s["T"]), s["alpha"], s["f"], s["h0"]
        if s["activation"] == 0:
            k = gate+(1-gate)*a
            return dict(plainStates=[h0]+[h0*a**t for t in range(1, n+1)],
                        gateStates=[h0]+[h0*k**t for t in range(1, n+1)],
                        plainSensitivity=[D(1)]+[a**t for t in range(1, n+1)],
                        gateSensitivity=[D(1)]+[k**t for t in range(1, n+1)],
                        plainLocalJacobian=[a]*n, gateLocalJacobian=[k]*n)
        states, factors, records = {}, {}, {}
        for name, f in (("plain", D(0)), ("gate", gate)):
            chain, local, rows = [h0], [], []
            for t in range(n):
                previous = chain[-1]
                z = a*previous
                candidate, slope = tanh_real(z)
                value = f*previous+(1-f)*candidate
                jacobian = f+(1-f)*a*slope
                chain.append(value)
                local.append(jacobian)
                rows.append(dict(previousState=previous, product=z, candidate=candidate,
                                 realActivationSlope=slope, localJacobian=jacobian))
            states[name], factors[name], records[name] = chain, local, rows
        return dict(plainStates=states["plain"], gateStates=states["gate"],
                    plainLocalJacobian=factors["plain"], gateLocalJacobian=factors["gate"],
                    plainSensitivity=[prod(factors["plain"][:t], start=D(1)) for t in range(n+1)],
                    gateSensitivity=[prod(factors["gate"][:t], start=D(1)) for t in range(n+1)],
                    realRecords=records)


def self_check():
    fixture = json.loads((Path(__file__).resolve().parents[2]/"fixtures/p04/iv21.json").read_text())
    base = fixture["defaultState"]
    with localcontext() as context:
        context.prec = 140
        for case in fixture["cases"]:
            got = expectation(base | case["patch"])
            for branch in ("plain", "gate"):
                expected = decimal(F(case[f"{branch}Final"]))
                close_real(got[f"{branch}States"][-1], expected)
                close_real(got[f"{branch}Sensitivity"][-1], expected)
        for alpha in (0, F(1, 2), 2, F(-1, 2), -2):
            for n in (1, 3, 8, 16):
                for f in (0, F(3, 4), 1):
                    for h0 in (0, 1, -2):
                        s = base | dict(alpha=alpha, T=n, f=f, h0=h0)
                        got = expectation(s)
                        # Exact independent Fraction powers anchor every time point.
                        k = F(f)+(1-F(f))*F(alpha)
                        for t in range(n+1):
                            close_real(got["plainSensitivity"][t], decimal(F(alpha)**t))
                            close_real(got["gateSensitivity"][t], decimal(k**t))
                            close_real(got["plainStates"][t], decimal(F(h0)*F(alpha)**t))
                            close_real(got["gateStates"][t], decimal(F(h0)*k**t))
        for f in (0, 1):
            got = expectation(base | dict(activation=1, f=f, T=3))
            if f == 0:
                assert got["plainStates"] == got["gateStates"]
                assert got["plainSensitivity"] == got["gateSensitivity"]
            else:
                assert got["gateStates"] == [D(1)]*4
                assert got["gateSensitivity"] == [D(1)]*4
                assert len(got["realRecords"]["gate"]) == 3  # candidates still computed
        nonlinear = expectation(base | dict(activation=1, T=3))
        assert nonlinear["plainStates"][1] != nonlinear["gateStates"][1]
        assert nonlinear["realRecords"]["plain"][1]["product"] != nonlinear["realRecords"]["gate"][1]["product"]
        saturated = expectation(base | dict(activation=1, alpha=4, h0=10, T=1))
        assert saturated["plainSensitivity"][1] > 0
        assert saturated["realRecords"]["plain"][0]["realActivationSlope"] > 0
        # These real positive quantities must never be compared as stored 1-h².
    for patch in fixture["badPatches"]:
        try:
            expectation(base | patch)
        except ValueError:
            continue
        raise AssertionError(f"Accepted invalid {patch}")


if __name__ == "__main__":
    self_check()
    print("IV21 Decimal/closed-power source assertions completed; execution evidence belongs to owner.")
