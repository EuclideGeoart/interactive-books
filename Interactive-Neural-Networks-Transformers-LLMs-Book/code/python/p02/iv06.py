"""IV-06: forward nodes and actual operand-edge local derivatives."""
from dag_reference import DEFAULT_DAG, EDGES, forward_dag, guarded, step, result, run

DEFAULT_IV06 = dict(DEFAULT_DAG)


@guarded
def derive_iv06(state):
    """Evaluate one bounded DAG; inspect each edge holding other slots fixed."""
    outputs, steps = forward_dag(state)
    for identifier, source, target, formula in EDGES:
        # The consumer's named operands reveal the factor, e.g. x in dq/dw=x.
        operands = next(operation["inputs"] for operation in steps if operation["id"] == "forward_" + target)
        steps.append(step("local_" + identifier, "Local derivative: " + identifier, formula,
                          f"Hold the other operand slot fixed. This edge factor is not the total loss derivative with respect to {source}.",
                          operands, {"localFactor": outputs["local_" + identifier]}))
    return result(outputs, steps)


if __name__ == "__main__":
    run(derive_iv06, DEFAULT_IV06)
