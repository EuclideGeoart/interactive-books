"""IV-36 — Rotary Position Embeddings (RoPE).

Adjacent pairs of Q and K rotate in radians: R_theta(x,y)=(x*c-y*s,
x*s+y*c), with c=cos(theta), s=sin(theta), omega=base**(-2*pair/D).
Q rotates at m; K at n. A separate path rotates K at n-m, including negative
relative positions, and checks dot(R_m Q,R_n K)=dot(Q,R_(n-m) K).
The standard Q/K mechanism here does not rotate a value vector.

For one pair the real relative dot is (q0*k0+q1*k1)*cos(delta)
+(q1*k0-q0*k1)*sin(delta). The default gives
cos(2)+7*sin(2)+2*sin(.02), with scaled score equal to this expression /2.
Rotations preserve real norms; coordinate values change and binary64 norm/dot
errors are measured, never overwritten with zero. A common position shift
preserves the real relative dot, not necessarily its rounded representation.
For supported D=2 and D=4, pair0 frequency is always base**0=1, so its
rotations agree for matched vectors/positions. D=4 adds a second pair and
uses score divisor 2, whereas D=2 uses sqrt(2). Higher-pair frequencies
in general depend on D. Dot products need not increase with distance.

Keep position_reference.py beside this file. Imports use file-relative paths.
This is authored executable source; execution and validation remain deferred.
"""
import importlib.util
import math
from pathlib import Path
from types import MappingProxyType
import numpy as np

_helper_spec = importlib.util.spec_from_file_location(
    "_p08_position_reference", Path(__file__).resolve().with_name("position_reference.py"))
_helper = importlib.util.module_from_spec(_helper_spec)
_helper_spec.loader.exec_module(_helper)

DEFAULT_IV36 = MappingProxyType(dict(_helper.ROPE_DEFAULTS))


@_helper.guarded
def derive_iv36(state):
    """Save three rotation routes, both dot products, and actual norm evidence."""
    s = _helper.position_state(state, 36)
    D, pairs, base, m, n = s["D"], s["D"] // 2, s["base"], s["m"], s["n"]
    trace = _helper.position_trace()
    trace.add("setup", "Validate the complete RoPE state before selecting active pairs",
              "omega_r=base**(-2*r/D); dot(R_m q,R_n k)=dot(q,R_(n-m) k)",
              "D is even; inactive q/k scalars are validated too. Relative position n-m may be negative.",
              s, dict(D=D, pairs=pairs, base=base, m=m, n=n))
    Q = np.array([s[f"q{d}"] for d in range(D)], dtype=np.float64)
    K = np.array([s[f"k{d}"] for d in range(D)], dtype=np.float64)
    rotated_q, rotated_k, relative_k = (np.empty(D, dtype=np.float64) for _ in range(3))
    frequencies = np.empty(pairs, dtype=np.float64)
    angles = np.empty((3, pairs), dtype=np.float64)
    # Complete the Q route, then K, then relative K. Never interleave routes.
    routes = (("q", Q, rotated_q, m), ("k", K, rotated_k, n), ("relative", K, relative_k, n - m))
    for route, (name, source, target, position) in enumerate(routes):
        for pair in range(pairs):
            x, y = float(source[2 * pair]), float(source[2 * pair + 1])
            exponent = -2 * pair / D
            frequency = _helper.finite(base ** exponent, "RoPE frequency")
            angle = _helper.finite(position * frequency, "RoPE angle")
            cosine = _helper.finite(math.cos(angle), "RoPE cosine")
            sine = _helper.finite(math.sin(angle), "RoPE sine")
            product0 = _helper.finite(x * cosine, "rotation x*cos")
            product1 = _helper.finite(y * sine, "rotation y*sin")
            product2 = _helper.finite(x * sine, "rotation x*sin")
            product3 = _helper.finite(y * cosine, "rotation y*cos")
            value0 = _helper.finite(product0 - product1, "rotated first coordinate")
            value1 = _helper.finite(product2 + product3, "rotated second coordinate")
            target[2 * pair], target[2 * pair + 1] = value0, value1
            frequencies[pair], angles[route, pair] = frequency, angle
            trace.add(f"{name}_rotate_{pair}", f"{name.capitalize()} route, adjacent pair {pair}",
                      "frequency=base**exponent; angle=position*frequency; c=cos(angle); s=sin(angle); product0=x*c; product1=y*s; product2=x*s; product3=y*c; value0=product0-product1; value1=product2+product3",
                      "Four separate scalar products precede the subtraction and addition; angles are in radians.",
                      dict(pair=pair, position=position, base=base, D=D, x=x, y=y, exponent=exponent),
                      dict(frequency=frequency, angle=angle, cosine=cosine, sine=sine,
                           product0=product0, product1=product1, product2=product2, product3=product3,
                           value0=value0, value1=value1))
    dots = []
    for name, query, key in (("dot", rotated_q, rotated_k), ("relative_dot", Q, relative_k)):
        running = 0.0
        for pair in range(pairs):
            q0, q1 = float(query[2 * pair]), float(query[2 * pair + 1])
            k0, k1 = float(key[2 * pair]), float(key[2 * pair + 1])
            previous = running
            product0 = _helper.finite(q0 * k0, "dot product0")
            product1 = _helper.finite(q1 * k1, "dot product1")
            pair_dot = _helper.finite(product0 + product1, "pair dot")
            running = _helper.finite(previous + pair_dot, "dot running sum")
            trace.add(f"{name}_{pair}", f"{name.replace('_', ' ').capitalize()}, pair {pair}",
                      "product0=q0*k0; product1=q1*k1; pairDot=product0+product1; running=previous+pairDot",
                      "Pair sums are accumulated in ascending pair order, starting from zero.",
                      dict(pair=pair, q0=q0, q1=q1, k0=k0, k1=k1, previous=previous),
                      dict(product0=product0, product1=product1, pairDot=pair_dot, running=running))
        dots.append(running)
    q_before = q_after = k_before = k_after = 0.0
    for pair in range(pairs):
        q0, q1 = float(Q[2 * pair]), float(Q[2 * pair + 1])
        k0, k1 = float(K[2 * pair]), float(K[2 * pair + 1])
        qr0, qr1 = float(rotated_q[2 * pair]), float(rotated_q[2 * pair + 1])
        kr0, kr1 = float(rotated_k[2 * pair]), float(rotated_k[2 * pair + 1])
        # Each norm uses two separate squares, then their sum; no NumPy norm.
        qb = _helper.finite(_helper.finite(q0 * q0, "q0 squared") + _helper.finite(q1 * q1, "q1 squared"), "Q pair squared norm")
        qa = _helper.finite(_helper.finite(qr0 * qr0, "qR0 squared") + _helper.finite(qr1 * qr1, "qR1 squared"), "rotated Q pair squared norm")
        kb = _helper.finite(_helper.finite(k0 * k0, "k0 squared") + _helper.finite(k1 * k1, "k1 squared"), "K pair squared norm")
        ka = _helper.finite(_helper.finite(kr0 * kr0, "kR0 squared") + _helper.finite(kr1 * kr1, "kR1 squared"), "rotated K pair squared norm")
        trace.add(f"norm_{pair}", f"Squared norm evidence for pair {pair}",
                  "qBeforeSquared=q0*q0+q1*q1; qAfterSquared=qR0*qR0+qR1*qR1; kBeforeSquared=k0*k0+k1*k1; kAfterSquared=kR0*kR0+kR1*kR1",
                  "Real rotations preserve squared norms; these saved values retain their actual rounding.",
                  dict(pair=pair, q0=q0, q1=q1, k0=k0, k1=k1, qR0=qr0, qR1=qr1, kR0=kr0, kR1=kr1),
                  dict(qBeforeSquared=qb, qAfterSquared=qa, kBeforeSquared=kb, kAfterSquared=ka))
        q_before = _helper.finite(q_before + qb, "total Q squared norm")
        q_after = _helper.finite(q_after + qa, "total rotated Q squared norm")
        k_before = _helper.finite(k_before + kb, "total K squared norm")
        k_after = _helper.finite(k_after + ka, "total rotated K squared norm")
    dot, relative_dot = dots
    divisor = _helper.finite(math.sqrt(D), "score divisor")
    score = _helper.finite(dot / divisor, "RoPE score")
    relative_score = _helper.finite(relative_dot / divisor, "relative score")
    difference = _helper.finite(dot - relative_dot, "relative dot difference")
    norm_q_error = _helper.finite(q_after - q_before, "Q squared norm error")
    norm_k_error = _helper.finite(k_after - k_before, "K squared norm error")
    trace.add("summary", "Compare the actual dot products and squared norms",
              "score=dot/sqrt(D); relativeScore=relativeDot/sqrt(D); difference=dot-relativeDot; normQError=qAfterSquared-qBeforeSquared; normKError=kAfterSquared-kBeforeSquared",
              "The real identities do not justify forcing a binary64 residual to zero.",
              dict(dot=dot, relativeDot=relative_dot, D=D, qBeforeSquared=q_before, qAfterSquared=q_after,
                   kBeforeSquared=k_before, kAfterSquared=k_after),
              dict(score=score, relativeScore=relative_score, difference=difference,
                   normQError=norm_q_error, normKError=norm_k_error))
    summary = dict(dot=dot, relativeDot=relative_dot, score=score, difference=difference,
                   relativeScore=relative_score, normQError=norm_q_error, normKError=norm_k_error,
                   D=D, m=m, n=n, base=base)
    tensors = [
        _helper.tensor("Q", [D], ["Feature"], Q, "Active original query features in adjacent-pair order."),
        _helper.tensor("K", [D], ["Feature"], K, "Active original key features in adjacent-pair order."),
        _helper.tensor("RotatedQ", [D], ["Feature"], rotated_q, "Actual adjacent-pair rotation of Q at position m."),
        _helper.tensor("RotatedK", [D], ["Feature"], rotated_k, "Actual adjacent-pair rotation of K at position n."),
        _helper.tensor("RelativeK", [D], ["Feature"], relative_k, "Separate actual rotation of K at relative position n-m."),
        _helper.tensor("Frequencies", [pairs], ["Pair"], frequencies, "base**(-2*pair/D); first pair frequency is 1 for both supported widths."),
        _helper.tensor("Angles", [3, pairs], ["Route", "Pair"], angles, "Routes in order: Q at m, K at n, relative K at n-m; radians."),
    ]
    return trace.result(summary, tensors)


if __name__ == "__main__":
    _helper.run(derive_iv36, DEFAULT_IV36)
