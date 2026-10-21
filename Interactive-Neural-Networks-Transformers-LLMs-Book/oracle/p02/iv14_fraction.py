"""IV-14 exact authority adapter, AUTHORED NOT RUN.

Unchanged IV-09 mathematics transparently reuses its independent expanded
piecewise-polynomial Fraction authority. No second engine, NumPy or Torch.
Synthetic report assertions below are TEST DATA, NOT FRAMEWORK EXECUTION EVIDENCE.
"""
from fractions import Fraction as F
import json
from pathlib import Path
from iv09_fraction import expectation


def self_check():
    root = Path(__file__).resolve().parents[2]
    old = json.loads((root / "fixtures/p02/iv09.json").read_text())
    fixture = json.loads((root / "fixtures/p02/iv14.json").read_text())
    assert fixture["evidence"] == "TEST DATA — NOT FRAMEWORK EXECUTION EVIDENCE"
    assert fixture["reusedCases"] == [case["id"] for case in old["cases"]]
    base = {key: F(str(value)) for key, value in old["defaultState"].items()}
    for case in old["cases"]:
        result = expectation(base | {key: F(str(value)) for key, value in case["patch"].items()})
        assert result["scalars"] == {key: F(value) for key, value in case["scalars"].items()}
        assert result["arrays"] == {key: list(map(F, values)) for key, values in case["arrays"].items()}
    report = fixture["syntheticReport"]
    assert report["producer"]["version"] == "SYNTHETIC-NOT-EXECUTED"
    assert report["inputs"] == old["defaultState"]
    manual = expectation(base)
    assert F(str(report["loss"])) == manual["scalars"]["loss"] == F(9, 128)
    assert F(str(report["prediction"])) == manual["scalars"]["prediction"] == F(5, 8)
    for name, key in (("x", "dX"), ("b", "dB"), ("v", "dV")):
        assert list(map(lambda value: F(str(value)), report["gradients"][name])) == manual["arrays"][key]
    matrix = report["gradients"]["W"]
    assert len(matrix) == 2 and all(len(row) == 2 for row in matrix)
    assert [F(str(value)) for row in matrix for value in row] == manual["arrays"]["dW"]
    assert F(str(report["gradients"]["c"])) == manual["scalars"]["dC"]


if __name__ == "__main__":
    self_check()
    print("IV-14 reused exact-authority assertions completed; synthetic report is not framework evidence.")
