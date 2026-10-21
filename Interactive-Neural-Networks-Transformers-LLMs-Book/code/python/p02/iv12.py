"""IV12: true deterministic full-batch or single-sample updates on two examples."""
import numpy as np
from optimizer_reference import finite, optimizer_state, guarded, OptimizerTrace, tensor, run

DEFAULT_IV12 = {"w": 0, "eta": 1 / 4, "batchSize": 2, "order": 0, "steps": 2}
# Rows are self-authored [x,y], not a sampled or externally measured dataset.
DATA = np.array([[1, 1], [2, 0]], dtype=np.float64)


def samples(w):
    rows = []
    for x, y in DATA:
        prediction = finite(w * float(x), "sample prediction")
        error = finite(prediction - float(y), "sample error")
        rows.append({"prediction": prediction, "error": error,
                     "loss": finite(finite(error * error, "error square") / 2, "sample loss"),
                     "gradient": finite(error * float(x), "sample gradient")})
    return rows


def objective(w):
    rows = samples(w)
    return finite(finite(rows[0]["loss"] + rows[1]["loss"], "full loss sum") / 2, "full dataset mean loss")


@guarded
def derive_iv12(state):
    """Bounds apply only to starting controls. Finite updated weights are not clipped."""
    s = optimizer_state(state, DEFAULT_IV12,
                        {"w": (-10, 10), "eta": (0, 2), "batchSize": (1, 2), "order": (0, 1), "steps": (1, 8)},
                        ("batchSize", "order", "steps"))
    trace = OptimizerTrace(s)
    w, initial_loss = s["w"], objective(s["w"])
    path, selected_ids, history = [0, w, initial_loss], [], []
    trace.add("initial", "Starting parameter and full-data objective", "F=(loss0+loss1)/2",
              "Every edit restarts a deterministic path from this starting w.",
              {"w": w, "eta": s["eta"], "batchSize": s["batchSize"], "order": s["order"]}, {"currentW": w, "fullLoss": initial_loss})
    for index in range(int(s["steps"])):
        rows = samples(w)
        ids = [0, 1] if s["batchSize"] == 2 else [(index + int(s["order"])) % 2]
        gradient_sum, loss_sum = 0, 0
        for sample in ids:
            gradient_sum = finite(gradient_sum + rows[sample]["gradient"], "batch gradient sum")
            loss_sum = finite(loss_sum + rows[sample]["loss"], "batch loss sum")
            selected_ids.append(sample)
        divisor = len(ids)
        gradient, batch_loss = finite(gradient_sum / divisor, "batch mean gradient"), finite(loss_sum / divisor, "selected batch mean loss")
        delta = finite(s["eta"] * gradient, "subtracted update delta")
        next_w = finite(w - delta, "updated w")
        before, after = objective(w), objective(next_w)
        values = {"update": index + 1, "currentW": w, "sampleId0": ids[0], "batchGradientSum": gradient_sum,
                  "divisor": divisor, "gradient": gradient, "batchLossSum": loss_sum, "batchLoss": batch_loss,
                  "delta": delta, "parameterChange": -delta, "nextW": next_w,
                  "fullLossBefore": before, "fullLossAfter": after, "lossChange": finite(after - before, "full loss change")}
        if len(ids) == 2:
            values["sampleId1"] = ids[1]
        for sample, row in enumerate(rows):
            selected = int(sample in ids)
            values[f"sample{sample}Selected"] = selected
            values.update({f"sample{sample}{key[0].upper()}{key[1:]}": value for key, value in row.items()})
            history.extend([selected, row["prediction"], row["error"], row["loss"], row["gradient"]])
        trace.add(f"update_{index + 1}", f"Update {index + 1}: samples {', '.join(map(str, ids))}",
                  "g=sum(selected gradients)/divisor; delta=eta*g; nextW=currentW-delta; F_after=mean(all fresh losses)",
                  "Batch loss uses selected samples before the move. Full loss after uses both fresh predictions. Delta is the amount subtracted; parameterChange is its negative.",
                  {"currentW": w, "eta": s["eta"], "batchSize": s["batchSize"], "order": s["order"]}, values)
        w = next_w
        path.extend([index + 1, w, after])
    return trace.result({"finalW": w, "finalLoss": objective(w), "initialLoss": initial_loss,
                         "totalLossChange": finite(objective(w) - initial_loss, "total loss change")}, [
        tensor("dataset", [2, 2], ["sample", "x_and_y"], DATA, "Self-authored rows [x,y]; predictor w*x without bias."),
        tensor("path", [int(s["steps"]) + 1, 3], ["time", "update_w_full_loss"], path, "Columns: update index, actual w, fresh all-data F."),
        tensor("selectedSamples", [int(s["steps"]), int(s["batchSize"])], ["update", "batch_slot"], selected_ids, "Deterministic selected sample IDs; no shuffling."),
        tensor("sampleHistory", [int(s["steps"]), 2, 5], ["update", "sample", "selected_prediction_error_loss_gradient"], history, "Before each move: selected flag, prediction, error, loss, raw gradient.")])


if __name__ == "__main__":
    run(derive_iv12, DEFAULT_IV12)
