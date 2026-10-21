# M0 independent mathematics and curriculum review

Date: 2026-10-21. Reviewer: Assignment B, independent mathematics. Baseline: `1e2f2ba48b86a12033e1c16e2cb8bb2c4b2c46ae` (assigned checkout HEAD read directly). Status: **design adopted for source implementation, subject to owner integration of the clarifications below; runtime validation deferred**. This is neither acceptance nor a reference freeze.

## Authority and independence

Reviewed the dossier's full 66-row `CURRICULUM_PLAN.json`, human-readable curriculum, architecture decisions, reuse audit, numerical/tensor contract, both reference contracts, authoring standard, ownership map, prerequisite map, foundation assignment, preflight report and validation policy, together with `SOL_ULTRA_MASTER_EXECUTION_ASSIGNMENT.md`. No Book IV mathematical implementation was read before this review or the companion IV-08 derivation. The newer 2026-10-21 authorization supersedes old no-next-wave/freeze gates: the owner may advance after static source/pedagogy review, while actual V0–V6 execution and reference freezing remain deferred until authorized after FluxGeo M4/M5.

No test, oracle, numerical script, build, typecheck, browser, dependency installation, training or fixture generator was executed. No external call or Git mutation was made. The assignment's narrower seven-path ownership and no-commit rule override older general author permissions. Historical worktree counts and remote/live-route claims are dossier provenance, not newly verified facts.

## Curriculum adoption

Retain all 66 IDs, titles, slugs, prerequisite identifiers and the 15 physical Part boundaries; do not substitute titles or silently rename the unusual IV-36 slug. The listed within-book prerequisites point backward in the sequence. The conceptual progression supplies an appropriate learning path from explicit scalar training to the integrated tiny decoder, with autograd introduced only after hand differentiation.

| Part | IDs | Rows | Independent mathematical assessment |
| --- | --- | ---: | --- |
| p01 | IV-01–05 | 5 | Fixed computation versus actual learning, column-to-batch conversion, nonlinearities and stated loss reductions form a sound entry. |
| p02 | IV-06–15 | 10 | Local derivatives → accumulated adjoints → exact scalar update → matrix/batch gradients → checks/optimizers is coherent. IV-08 remains the scalar authority. |
| p03 | IV-16–18 | 3 | Distinguish integer lookup indices from vectors; repeated indices must accumulate into the same trainable row. Zero-norm cosine is unavailable. |
| p04 | IV-19–21 | 3 | Shared recurrent parameters need time-summed derivatives and an explicit detach/truncation policy. Gates do not guarantee long-range retention. |
| p05 | IV-22–26 | 5 | Distinct projections, dot products, scaling, allowed masks and stable normalization precede complete attention. IV-25 remains the attention authority. |
| p06 | IV-27–29 | 3 | Head split, per-head normalization and concatenation/output projection need explicit index maps and permutations. |
| p07 | IV-30–33 | 4 | Equal-shape residuals, feature-axis normalization and token-local FFNs support an explicitly ordered pre-norm block. |
| p08 | IV-34–36 | 3 | Position demonstrations need the mask qualification below; RoPE uses declared coordinate pairs, frequencies and absolute positions. |
| p09 | IV-37–39 | 3 | Valid-Unicode UTF-8 round-trip, reserved token IDs, deterministic pair counting/ties and ranked encoding give a bounded tokenizer. |
| p10 | IV-40–43 | 4 | Causal conditionals, shifted targets and stable token NLL precede the actual tiny-model objective; state every reduction denominator. |
| p11 | IV-44–47 | 4 | Prefill/decode distinctions and deterministic tie/filter/RNG semantics precede generation. Toy outputs make no production-capability claim. |
| p12 | IV-48–50 | 3 | Cache equivalence requires unchanged parameters, prefix, positions and mask policy; show real K/V storage and honest analytical costs. |
| p13 | IV-51–54 | 4 | Document packing boundaries, masked-loss denominators, optimizer/RNG/data state and honest measured-versus-unmeasured claims. |
| p14 | IV-55–58 | 4 | Actual toy adaptation and low-rank updates support preference objectives; preferences and proxy scores establish no safety/truth guarantee. |
| p15 | IV-59–66 | 8 | Variants, GQA head sharing, expert-routing policy and quantization feed one real offline capstone chain, not disconnected painted outputs. |

Manual count: `5+10+3+3+5+3+4+3+3+4+4+3+4+4+8=66`. No row is thereby claimed implemented or validated. The IV-08 direct prerequisites remain IV-07, IV-03 and III-41; M1 may author IV-08 first but must not link unavailable local chapters as published pages.

## Adopted numerical and architectural semantics

- Independent Astro/Preact/MDX/KaTeX static sibling; no cross-book runtime dependency or Book I–III edit. One source owner controls common types, registry, manifests and integration; Part authors own disjoint mathematical sources and assurance files.
- Single sample uses logical columns `x:[D,1]`, `W:[H,D]`, `b:[H,1]`; row-sample batching explicitly transposes weights to `[D,H]`. Every broadcast, reduction, reshape and permutation is declared. IV-08's scalar neurons and parameters can be represented as explicit `[1,1]` tensors without hidden averaging.
- Transformers use row-feature `[B,T,D]`; one-head score axes are `[B,Tq,Tk]`; multi-head Q/K use `[B,H,T,Dk]`, V uses `[B,H,T,Dv]`. Name the key normalization axis and head-to-K/V mapping.
- Finite binary64 input and intermediate checks; bounded nonempty dense tensors; exact math, floating evaluation and display rounding are separate. Values formatted for display never feed later arithmetic.
- ReLU local derivative is undefined at zero; backward computation deliberately selects 0. A finite-difference experiment crossing the kink proves no derivative identity. Stable softmax uses allowed keys only; disallowed probabilities are exactly 0 and a fully masked row is unavailable.
- One pure derived numerical record drives equations, table, diagram, inspector, announcements and detached plain-data history. Edit during replay must terminate/fork playback from visible state, never mutate prior frames.
- Independent literal/exact/symbolic authority precedes floating differences and NumPy/TS parity. Authored tests and oracle assertions remain unexecuted source under the hold; static inspection is not V0–V6 evidence.
- Fifteen physical manifests must include p10 and p15; unknown/duplicate IDs and escaped/cross-Part paths must be rejected. Cross-book URLs use independent absolute Book II/III bases, separate from Book IV's own base. Dossier source mappings were reviewed; no URL was probed here.
- Adopt the substantive beginner rubric: motivating problem, defined symbols/shapes, every arithmetic step, actual editable computation, actual imported Python, counterexample, five corrective-feedback exercises, recap and bridge. Unrun training and timing sources cannot be presented as measured results.

## Owner refinements required in integration notes

1. **IV-34 permutation equivariance:** the unrestricted claim needs its mask conditions. Without positions, unmasked attention is permutation equivariant; with a mask M it is equivariant when the mask transforms as `P M P^T`. A fixed triangular causal mask is not equivariant under arbitrary token permutation. The interactive must distinguish order introduced by masking from order introduced by position signals.
2. **IV-10 derivative orientation:** preserve its exact title and objectives but explain reverse mode as a cotangent/VJP (`v^T J`, or `J^T v` in column notation). A JVP `Jv` is a different operation; do not use those names interchangeably.
3. **IV-27 storage wording:** a reshape preserves the linear storage sequence; a head-axis permutation is a separate declared operation. A valid transpose/permutation changes index placement, not numerical values. Do not turn “reshape cannot reorder values” into a ban on the required permutation.
4. **Numerical/control bounds:** the proposal requests bounded inputs but gives no complete numeric limits/error taxonomy. Owner must publish limits and stable unavailable reasons. For IV-08, support the hand-authored eta=2 canonical loss-increase example, reject negative/nonfinite eta, and reject overflow safely even if an input bound catches it first. A scalar API rejects non-scalar targets rather than inventing broadcast dimensions.
5. **ReLU kink wording:** the activation has no derivative at z1=0, but some parameter partials (e.g. b2) still exist, and degenerate compositions can be smooth. Do not claim every entire loss is nondifferentiable at every zero preactivation. The nondegenerate kink fixture here is deliberately nonsmooth in w1/b1.
6. **Reference/validation status:** the new static gate permits further implementation, never a runtime freeze. IV-08/IV-25 changes propagate downstream and need an owner risk entry. No automatic license/publication grant follows from source reuse patterns.

These are bounded semantic clarifications; no new engine, activation family, dependency or curriculum expansion is needed. Assignment B cannot edit owner-wide decision/risk documents and requests the owner carry these findings there. There is no independent finished-source review yet: wait for the owner's later request before inspecting Agent A's implementation.

## Owner adoption and subsequent bounded source review

The owner explicitly adopted the IV-34 mask-equivariance, IV-10 VJP/JVP, IV-27 reshape/permutation and kink/composition refinements and stated they are being recorded in the global ADR. This reviewer did not modify that owner-owned ADR.

**SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED.** After independently locking IV-08 mathematics and fixtures, and after the owner's later authorization, reviewed A's model/lab/MDX/NumPy and the shared numerics/trace/LessonLab/registry sources. Exact findings and manual counterexamples are in `documentation/parts/p02/IV08_MATH_REVIEW.md`, under “Authorized adversarial source review.”

Two source-gate findings remain for owner/A: (1) seeking to an updated parameter frame leaves unlabelled original-state exercises/summary beside updated controls; (2) hole-skipping JavaScript array methods allow sparse tensors/masks/trace arrays past the adopted dense-data boundary. The current scalar IV-08 arithmetic has no additional identified mathematical blocker. No A/shared file was fixed by Assignment B; no runtime evidence or acceptance follows from this review.

The earlier proposed test-specific UI instrumentation is **superseded**. Authored E2E uses existing accessible controls, `data-lesson`, `data-output`, status announcements and the corrected separately labelled trace selector. The seven-file packet includes a hand-authored six-case rational fixture, exact Fraction/polynomial/local-factor assertions, invalid cases, a kink-excluding four-epsilon V3 specification and actual UI interaction test source. None was executed.

## Required IV-08 derivative diagnostic: assignment, not closure

The standalone IV-08 contract requires visible derivative-check residuals. The owner assigned A a bounded TS/NumPy trace diagnostic for four parameters at `h=2^-12`, fresh pre-update perturbed losses, explicit zero/sign-crossing ReLU exclusions, unchanged core 19 outputs and no pass claims. This is a third source coverage finding in `documentation/parts/p02/IV08_MATH_REVIEW.md`; the final addition has not been inspected by Assignment B. The earlier suggestion to treat the residual display as optional/deferred presentation is superseded.

The seven owned files were re-read without execution. No new arithmetic blocker was identified; three unit metadata predicates were tightened to detect sparse returned arrays. Prior findings 1 and 2 await separate closure review. Status remains **SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED**, with the diagnostic assigned and unreviewed, not accepted.

## Final M1 bounded review closure

**SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED.** The latest final closure in `documentation/parts/p02/IV08_MATH_REVIEW.md` supersedes earlier open/pending entries: findings 1/2/3 are closed by source inspection. Reviewed the explicit trace-root labels and exercise hiding/return path, dense own-index rejection plus owner-authored regression sources, four TS/NumPy pre-update diagnostic stencils with kink exclusions, and the final true-record IV-08 graph/parameter-table projection. No remaining blocker was identified in that bounded source scope. Owned E2E/unit regression sources were extended without execution. Runtime acceptance, parity, rendering/accessibility, root/subpath/offline and the complete V0–V6 campaign remain deferred; this is not a reference freeze.
