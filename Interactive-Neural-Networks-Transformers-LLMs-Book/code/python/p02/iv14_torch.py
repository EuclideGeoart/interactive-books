"""Optional IV14 report producer. No hand-derived gradient implementation is imported.

This source has not been run during the resource hold. Torch is optional and is
never a browser dependency. Keep the JSON report as a claim about a local run,
not as proof that this source or any particular machine executed it.
"""
import argparse
import json
import math
import sys

DEFAULT_IV14 = {"x0": 2, "x1": -1, "w00": 1, "w01": 0.5, "w10": -0.5, "w11": 1,
                "b0": 0.25, "b1": 2.5, "v0": 0.5, "v1": -1, "c": 0.25, "y": 1}


def derive_iv14_torch(state):
    """Build fresh float64 leaves, one half-square loss, and call backward once."""
    if type(state) is not dict or set(state) != set(DEFAULT_IV14):
        raise ValueError("Use exactly the twelve IV09 scalar input fields.")
    for key, value in state.items():
        if type(value) not in (int, float) or not -20 <= value <= 20 or not math.isfinite(value):
            raise ValueError(f"{key} must be a finite real number from -20 to 20.")
    import torch  # Optional local dependency, loaded only when explicitly requested.

    s = state
    # These are genuine leaf tensors. No .grad field is set by this program.
    def leaf(values):
        return torch.tensor(values, dtype=torch.float64, requires_grad=True)

    x = leaf([[s["x0"]], [s["x1"]]])
    W = leaf([[s["w00"], s["w01"]], [s["w10"], s["w11"]]])
    b = leaf([[s["b0"]], [s["b1"]]])
    v = leaf([[s["v0"], s["v1"]]])
    c = leaf(s["c"])
    # Expand the tiny dots in the declared order, preserving graph operations.
    z0 = (W[0, 0] * x[0, 0] + W[0, 1] * x[1, 0]) + b[0, 0]
    z1 = (W[1, 0] * x[0, 0] + W[1, 1] * x[1, 0]) + b[1, 0]
    a0, a1 = torch.relu(z0), torch.relu(z1)
    prediction = (v[0, 0] * a0 + v[0, 1] * a1) + c
    error = prediction - s["y"]  # Target is fixed data, not a gradient leaf.
    loss = (error * error) / 2
    loss.backward()  # Exactly ONE reverse pass on a newly constructed graph.

    def scalar(value):
        number = float(value.detach().item())
        if not math.isfinite(number):
            raise ValueError("Framework output or gradient is nonfinite; no report emitted.")
        return number

    # Read actual accumulated .grad values from the fresh leaves.
    for name, value in (("x", x), ("W", W), ("b", b), ("v", v), ("c", c)):
        if value.grad is None:
            raise ValueError(f"Torch did not produce leaf gradient {name}.")
    return {"schema": "book-iv-autograd-v1", "model": "IV09-two-neuron-relu-half-square",
            "dtype": "float64", "backwardPasses": 1,
            "producer": {"library": "torch", "version": str(torch.__version__)},
            "inputs": dict(s), "prediction": scalar(prediction), "loss": scalar(loss),
            "gradients": {"x": [scalar(x.grad[d, 0]) for d in range(2)],
                          "W": [[scalar(W.grad[h, d]) for d in range(2)] for h in range(2)],
                          "b": [scalar(b.grad[h, 0]) for h in range(2)],
                          "v": [scalar(v.grad[0, h]) for h in range(2)], "c": scalar(c.grad)}}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("state", nargs="?", help="Complete JSON state, or '-' for stdin; omission uses defaults.")
    args = parser.parse_args()
    try:
        state = json.load(sys.stdin) if args.state == "-" else json.loads(args.state) if args.state else dict(DEFAULT_IV14)
        output = derive_iv14_torch(state)
    except (ImportError, ValueError, OSError, RuntimeError, OverflowError) as error:
        output = {"status": "unavailable", "reason": str(error)}
    print(json.dumps(output, allow_nan=False, separators=(",", ":")))


if __name__ == "__main__":
    main()
