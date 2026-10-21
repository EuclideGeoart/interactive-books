"""IV13: classic momentum or standard Adam with all persistent state visible."""
import numpy as np
from optimizer_reference import finite, optimizer_state, guarded, OptimizerTrace, tensor, run

DEFAULT_IV13 = {"w": 1, "eta": 1 / 8, "method": 0, "beta": 1 / 2, "beta1": 1 / 2,
                "beta2": 1 / 2, "epsilon": 1 / 8, "steps": 2}


def objective(w):
    return finite(finite(w * w, "w squared") / 2, "half-square objective")


@guarded
def derive_iv13(state):
    """Every path starts at zero memory; epsilon is outside sqrt(vHat)."""
    s = optimizer_state(state, DEFAULT_IV13,
                        {"w": (-10, 10), "eta": (0, 1), "method": (0, 1), "beta": (0, 0.99),
                         "beta1": (0, 0.99), "beta2": (0, 0.99), "epsilon": (1e-8, 1), "steps": (1, 6)}, ("method", "steps"))
    trace = OptimizerTrace(s)
    w, velocity, m, v, t = s["w"], 0, 0, 0, 0
    initial_loss = objective(w)
    path, memory = [0, w, initial_loss], [0, velocity, m, v]
    trace.add("initial", "Start with zero optimizer memory", "F=w*w/2; g=w; velocity=m=v=t=0",
              "Starting controls do not resume old history. All declared inactive inputs are still validated.",
              {"w": w, "method": s["method"], "eta": s["eta"]}, {"currentW": w, "fullLoss": initial_loss, "velocity": velocity, "m": m, "v": v, "t": t})
    for index in range(int(s["steps"])):
        gradient = w  # Preserve old w until both its gradient and new memory exist.
        values = {"update": index + 1, "currentW": w, "gradient": gradient,
                  "oldVelocity": velocity, "oldM": m, "oldV": v, "oldT": t}
        if s["method"] == 0:
            retained = finite(s["beta"] * velocity, "retained velocity")
            velocity = finite(retained + gradient, "next velocity")
            delta = finite(s["eta"] * velocity, "momentum subtracted delta")
            values.update({"retainedVelocity": retained, "velocity": velocity})
            equation = "velocity=beta*oldVelocity+g; delta=eta*velocity; nextW=currentW-delta"
        else:
            square = finite(gradient * gradient, "gradient square")
            retained_m = finite(s["beta1"] * m, "retained m")
            new_m = finite(finite(1 - s["beta1"], "1-beta1") * gradient, "new m contribution")
            retained_v = finite(s["beta2"] * v, "retained v")
            new_v = finite(finite(1 - s["beta2"], "1-beta2") * square, "new v contribution")
            m, v = finite(retained_m + new_m, "next m"), finite(retained_v + new_v, "next v")
            t += 1  # Increment BEFORE taking powers for the correction factors.
            power1, power2 = finite(s["beta1"] ** t, "beta1 to t"), finite(s["beta2"] ** t, "beta2 to t")
            correction1, correction2 = finite(1 - power1, "first bias correction"), finite(1 - power2, "second bias correction")
            m_hat, v_hat = finite(m / correction1, "corrected first moment"), finite(v / correction2, "corrected second moment")
            root = finite(np.sqrt(v_hat), "sqrt corrected second moment")
            denominator = finite(root + s["epsilon"], "sqrt(vHat) plus epsilon")
            delta = finite(finite(s["eta"] * m_hat, "eta times mHat") / denominator, "Adam subtracted delta")
            values.update({"gradientSquare": square, "retainedM": retained_m, "newM": new_m, "retainedV": retained_v, "newV": new_v,
                           "m": m, "v": v, "t": t, "beta1Power": power1, "beta2Power": power2,
                           "correction1": correction1, "correction2": correction2, "mHat": m_hat, "vHat": v_hat, "rootVHat": root, "denominator": denominator})
            equation = "m=beta1*oldM+(1-beta1)*g; v=beta2*oldV+(1-beta2)*g^2; t=oldT+1; mHat=m/(1-beta1^t); vHat=v/(1-beta2^t); delta=eta*mHat/(sqrt(vHat)+epsilon); nextW=currentW-delta"
        next_w = finite(w - delta, "updated w")
        before, after = objective(w), objective(next_w)
        values.update({"velocity": velocity, "m": m, "v": v, "t": t, "delta": delta, "parameterChange": -delta,
                       "nextW": next_w, "fullLossBefore": before, "fullLossAfter": after, "lossChange": finite(after - before, "objective change")})
        trace.add(f"update_{index + 1}", f"{'Classic momentum' if s['method'] == 0 else 'Standard Adam'} update {index + 1}", equation,
                  "Gradient uses old w, memory updates next, parameter changes once. t counts Adam updates and stays zero for inactive Adam memory in momentum mode.",
                  {"currentW": w, "eta": s["eta"], "beta": s["beta"], "beta1": s["beta1"], "beta2": s["beta2"], "epsilon": s["epsilon"], "oldVelocity": values["oldVelocity"], "oldM": values["oldM"], "oldV": values["oldV"], "oldT": values["oldT"]}, values)
        w = next_w
        path.extend([index + 1, w, after])
        memory.extend([t, velocity, m, v])
    return trace.result({"finalW": w, "finalLoss": objective(w), "initialLoss": initial_loss,
                         "totalLossChange": finite(objective(w) - initial_loss, "total objective change")}, [
        tensor("path", [int(s["steps"]) + 1, 3], ["time", "update_w_full_loss"], path, "Update index, actual w, fresh F; later weights are not clipped."),
        tensor("optimizerMemory", [int(s["steps"]) + 1, 4], ["time", "t_velocity_m_v"], memory, "Zero memory then complete persistent state; inactive fields remain zero.")])


if __name__ == "__main__":
    run(derive_iv13, DEFAULT_IV13)
