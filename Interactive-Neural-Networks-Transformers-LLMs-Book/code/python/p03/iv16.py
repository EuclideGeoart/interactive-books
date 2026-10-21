"""IV16: exact discrete row selection into detached feature-last tensor storage."""
from embedding_reference import EMBEDDING_DEFAULTS, Trace, embedding_rows, fixed_state, guarded, run, tensor

DEFAULT_IV16 = {**EMBEDDING_DEFAULTS, "B": 1, "T": 3,
                "i00": 2, "i01": 0, "i02": 2, "i10": 1, "i11": 2, "i12": 0}


@guarded
def derive_iv16(state):
    """Validate all 14 fields, then gather active IDs, never multiply by them."""
    id_keys = ("i00", "i01", "i02", "i10", "i11", "i12")
    bounds = {key: (-4, 4) for key in EMBEDDING_DEFAULTS}
    bounds.update({key: (0, 2) for key in id_keys})
    bounds.update(B=(1, 2), T=(1, 3))
    s = fixed_state(state, DEFAULT_IV16, bounds, ("B", "T", *id_keys))
    E, ids, X, trace = embedding_rows(s), [], [], Trace()
    for b in range(s["B"]):
        for t in range(s["T"]):
            identifier = s[f"i{b}{t}"]
            ids.append(identifier)
            for d in range(2):
                # Each appended scalar is copied; X never shares writable E storage.
                value = float(E[2 * identifier + d])
                X.append(value)
                trace.add(f"gather_{b}_{t}_{d}", f"Gather batch {b}, position {t}, feature {d}",
                          "X[b,t,d]=E[ID[b,t],d]", "Select the row and feature; repeated IDs reuse parameters, not output storage.",
                          dict(b=b, t=t, ID=identifier, row=identifier, feature=d, rowValue=value), {f"x{b}{t}{d}": value})
    return trace.result(dict(B=s["B"], T=s["T"], D=2, lookupCount=s["B"] * s["T"]), [
        tensor("ids", [s["B"], s["T"]], ["B", "T"], ids, "0=oak, 1=river, 2=sun.", "int32"),
        tensor("E", [3, 2], ["Vocab", "D"], E, "One parameter row per vocabulary entry."),
        tensor("X", [s["B"], s["T"], 2], ["B", "T", "D"], X, "Detached feature-last row-major lookup outputs."),
    ])


if __name__ == "__main__":
    run(derive_iv16, DEFAULT_IV16)
