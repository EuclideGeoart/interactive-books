"""IV-02 independent rational matrix/transpose/bias authority; not executed."""
from fractions import Fraction as F
import json
from pathlib import Path


def expectation(s):
    for k in ("B", "D", "H", "Win", "biasRows"):
        if s[k] not in (1, 2):
            raise ValueError("Dimensions must be integer one or two.")
    B,D,H,Win,rows = (int(s[k]) for k in ("B","D","H","Win","biasRows"))
    if D != Win or rows != H:
        raise ValueError("Inner and bias dimensions must match explicitly.")
    x = [[s["x00"],F(2)],[F(3),F(4)]]
    w = [[s["w00"],F(-1)],[F(2),F(1,2)]]
    bias = [s["bias0"],F(-1,2)]
    x = [row[:D] for row in x[:B]]
    w = [row[:Win] for row in w[:H]]
    wrow = list(map(list, zip(*w)))
    z = [[sum((x[i][j]*w[h][j] for j in range(D)),F(0))+bias[h]
          for h in range(H)] for i in range(B)]
    def record(matrix):
        return {"shape":[len(matrix),len(matrix[0])], "values":[v for row in matrix for v in row]}
    return {"X":record(x), "W_col":record(w), "W_row":record(wrow),
            "bias":record([[v] for v in bias[:rows]]),
            "broadcast":record([bias[:H] for _ in range(B)]), "Z":record(z)}


def self_check():
    fixture = json.loads((Path(__file__).resolve().parents[2]/"fixtures/p01/iv02.json").read_text())
    for case in fixture["cases"]:
        state = {k:F(str(v)) for k,v in (fixture["defaultState"] | case["patch"]).items()}
        actual = expectation(state)
        for key, expected in case["expected"].items():
            assert actual[key]["shape"] == expected["shape"], (case["id"],key)
            assert actual[key]["values"] == list(map(F,expected["values"])), (case["id"],key)
    for patch in ({"Win":1},{"biasRows":1},{"D":F(3,2)}):
        try:
            expectation({k:F(str(v)) for k,v in (fixture["defaultState"] | patch).items()})
        except ValueError:
            pass
        else:
            raise AssertionError("Illegal shape was silently repaired.")


if __name__ == "__main__":
    self_check()
    print("IV-02 exact matrix/orientation/broadcast assertions completed.")
