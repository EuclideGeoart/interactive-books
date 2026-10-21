"""IV-07: explicit reverse-topological chain rule with tied-slot accumulation."""
from dag_reference import (DEFAULT_DAG, EDGES, REVERSE_EDGES, adjoint_key, finite,
                           forward_dag, guarded, step, tensor, result, run)

DEFAULT_IV07 = dict(DEFAULT_DAG)


@guarded
def derive_iv07(state):
    """Accumulate each real operand edge once; do not optimize or use autograd."""
    outputs, steps = forward_dag(state)
    adjoints = {"loss": 1, "error": 0, "prediction": 0, "r": 0, "s": 0,
                "q": 0, "x": 0, "w": 0, "b": 0, "y": 0}
    steps.append(step("seed_loss", "Reverse: seed loss", "adjLoss=1; all other accumulators=0",
                      "A unit change of loss changes itself by one unit. No parameter is updated.",
                      {"loss": outputs["loss"]}, {"adjLoss": 1, "adjQ": 0}))
    for identifier in REVERSE_EDGES:
        _, source, target, _ = next(edge for edge in EDGES if edge[0] == identifier)
        downstream = adjoints[target]
        local = outputs["local_" + identifier]
        prior = adjoints[source]
        contribution = finite(downstream * local, "contribution_" + identifier)
        accumulator = finite(prior + contribution, "after_" + identifier)
        adjoints[source] = accumulator
        outputs["contribution_" + identifier] = contribution
        outputs["before_" + identifier] = prior
        outputs["after_" + identifier] = accumulator
        steps.append(step("reverse_" + identifier, "Reverse edge: " + identifier,
                          f"{adjoint_key(source)} += {adjoint_key(target)} * local_{identifier}",
                          f"Add this one {target} → {source} contribution. Do not propagate from q until r_q, s_left and s_right have all arrived.",
                          {"downstreamAdjoint": downstream, "localFactor": local, "prior": prior},
                          {"contribution": contribution, "accumulator": accumulator, adjoint_key(source): accumulator}))
    outputs.update({adjoint_key(node): value for node, value in adjoints.items()})
    outputs.update(qFromR=outputs["contribution_r_q"], qFromSLeft=outputs["contribution_s_left"],
                   qFromSRight=outputs["contribution_s_right"], qAfterR=outputs["after_r_q"],
                   qAfterSLeft=outputs["after_s_left"], qAfterSRight=outputs["after_s_right"])
    # Primary lab summary emphasizes reverse quantities; retain identical TS key order.
    ordered = {"loss": outputs["loss"], "adjQ": outputs["adjQ"], "adjW": outputs["adjW"], "adjX": outputs["adjX"], **outputs}
    values = [outputs[key] for key in ("adjX", "adjW", "adjB", "adjY")]
    extra = [tensor("inputJacobian", [1, 4], ["loss_component", "input_component"], values, "J=dL/d[x,w,b,y], in that order; scalar-output Jacobian row."),
             tensor("seedRow", [1, 1], ["seed_row", "loss_component"], [1], "Unit row seed for reverse VJP."),
             tensor("vjpRow", [1, 4], ["seed_row", "input_component"], values, "seedRow * inputJacobian; row VJP."),
             tensor("inputGradient", [4, 1], ["input_component", "column"], values, "Transpose of vjpRow; column gradient in x,w,b,y order.")]
    return result(ordered, steps, extra)


if __name__ == "__main__":
    run(derive_iv07, DEFAULT_IV07)
