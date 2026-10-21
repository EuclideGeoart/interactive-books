# IV-08 — Protected manual backpropagation reference (M1 candidate)

**Status: numerical design proposal, not yet implemented or accepted.** The first Book IV chapter that must be built and frozen. The learner inspects one genuine training update of a **two-layer 1→1(ReLU)→1 network**, including actual parameter gradients, no autograd.

## Canonical task and exact oracle

`x=2`, `y=1`; `z1=w1*x+b1`, `a1=max(0,z1)`, `ŷ=w2*a1+b2`, `L=(ŷ-y)^2/2`, simultaneous SGD `θ_new=θ_old-η·grad`, `η=1/8`.

Initial `w1=1`, `b1=0`, `w2=-1/2`, `b2=1/4`. Exact forward: `z1=2`, `a1=2`, `ŷ=-3/4`, `L=49/32`.

Exact derivatives: `dL/dŷ=-7/4`, `dL/dw2=-7/2`, `dL/db2=-7/4`, `dL/da1=7/8`, `dL/dz1=7/8`, `dL/dw1=7/4`, `dL/db1=7/8`. Every backward arrow must cite the contributing local derivative and accumulated adjoint, not just an aggregate number.

New weights: `(w1,b1,w2,b2)=(25/32,-7/64,-1/16,15/32)`. New `z1=93/64`, `ŷ=387/1024`; new exact `L=405769/2097152 ≈ 0.19348573684692383`. All initial/post-update values are dyadic rationals, giving an excellent **independent Python Fraction oracle** without borrowing the forward implementation.

## UI and trace states

Show current numeric input/target, one hidden ReLU unit, two affine sets of parameters and shapes. At each operation, visibly select its operands in both equations and graph and reveal the computed scalar: first forward edges, loss, backward local derivative factors, fan-out if present, four parameter derivatives, *simultaneous* update and **fresh recomputation** of loss. Show before/after parameter table, derivative check residuals and precise full values. Learner can edit any finite bounded input/parameter/target/learning rate, select activation and replay or reset. Changing state invalidates/forks replay rather than editing historical frames.

## Edge cases and invariants

- Active ReLU: nonzero upstream/downstream parameter derivatives.
- Negative hidden preactivation: first-layer gradient is zero, while output-weight/bias gradients reflect active hidden/output values; do not treat inactive ReLU as a skipped training step.
- Hidden preactivation **zero**: forward `relu(0)=0`; choose subgradient 0 for backprop but label true derivative undefined; no central finite-difference "agreement" claimed across the kink.
- η=0 is a defined no-op with exactly unchanged loss; negative or nonfinite η is invalid under explicit teaching control bounds.
- A too-large positive η may raise loss; do not force or promise improvement.
- Shape mismatches, division errors in extensions, overflow and nonfinite intermediate arithmetic return a visible unavailability/error without corrupting last valid state.
- Activation change must recompute derivative semantics; any generalization to tanh/sigmoid is optional after ReLU semantics accepted.

## Independent validation acceptance

V0 all shapes (column single-sample) and parameter ownership; V1 above literal values; V2 **Fraction and symbolic local chain rule** independent of TS/NumPy forward code; V3 finite-difference checks for all four differentiable parameters at several non-boundary points, with an epsilon sweep and declared absolute+relative residuals; V4 optional PyTorch check *after* the hand computation is proven; V5 Python NumPy / TS value and trace parity; V6 browser input/parameter/trace/view/speech/reset/focus under three widths, two themes, root and subpath plus offline. Protect source hashes only after independent owner acceptance; freeze footprint extends model, NumPy, oracles, fixtures, chapter source, tests and reference notes.

M1 acceptance **does not** open other Parts until the integrator independently reviews the entire foundation and this reference. The next Part agent treats frozen IV-08 as read-only.
