# IV-25 — Protected self-attention numerical reference (Wave C design)

**Status: SOURCE-PROTECTED — SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED.** Explicit human authorization on2026-10-21 supersedes the historical runtime-before-next-wave rule. Dependent source Parts may proceed after independent mathematical/source review and owner integration, always labelled SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED. No reference is runtime-accepted or frozen before genuine V0–V6 acceptance.

## Canonical operation

With row-feature X: `[B,T,D]`, matrices `W_Q:[D,Dk]`, `W_K:[D,Dk]`, `W_V:[D,Dv]`:

1. `Q=X@W_Q`, `K=X@W_K`, `V=X@W_V` — fully inspectable projection terms.
2. `raw=Q @ Kᵀ` — every query-key dot product and its summation order.
3. `scores=raw/sqrt(Dk)` — divisor shown, `Dk>0` mandatory.
4. Apply an **allowed** boolean mask (causal/padding modes) — masked logits represented as masked, never as user input NaN.
5. Stable per-query-row softmax **only over allowed keys**, `p_i=exp(s_i-m)/sum_allowed(exp(s_j-m))` — show max shift, terms and denominator.
6. `O=P@V` — expose `p_ij*V_j` for each key and each output coordinate, plus accumulation order.

Rendered attention heatmap, source code, numerical table, inspector, formula, speech and selected-token trace MUST all be projections of these same tensors. No painted probability unrelated to computation.

## First deterministic case

`B=1,T=3,D=2,Dk=Dv=2`; `X=[[1,0],[0,1],[1,1]]`; all projection matrices 2×2 identity; `allowed(i,j)=j<=i`. Then unmasked scores are

```
[[1/sqrt(2),          0, 1/sqrt(2)],
 [        0, 1/sqrt(2), 1/sqrt(2)],
 [1/sqrt(2), 1/sqrt(2),      sqrt(2)]]
```

Stable masked row probabilities approximately:

```
[[1,          0,          0],
 [0.33023845, 0.66976155, 0],
 [0.24825508, 0.24825508, 0.50348984]]
```

Attention output rows approximately:

```
[[1,          0],
 [0.33023845, 0.66976155],
 [0.75174492, 0.75174492]]
```

Full precision and separately derived exponential ratios are oracle authority; printed decimals are examples, not the expected exact binary64 serialization.

## Required counterexamples and stress cases

- Nonidentity, nonsymmetric Q/K/V matrices; verify projection and transpose orientation independently.
- Batch dimension B>1, T=1, variable T, repeated embeddings and a token reorder with positional policy declared.
- Change one input or one W entry: all dependencies update, no stale heatmap.
- Unmasked and causal/padding masks; masked weight **exactly 0**; all-masked query row **unavailable with reason**, never NaN/uniform/fake.
- Very large shifted logits, stable max-subtraction, row sum≈1 with justified binary64 tolerance; softmax invariant to adding a constant to all allowed scores in a row.
- Different Dk and Dv and bad shape; missing/extra feature dimension rejected.
- Autoregressive prefix isolation: a causal output at position i cannot change when a *later* token changes, for this architecture and unchanged earlier embeddings/parameters. State and check the exact conditions.
- NumPy↔TypeScript full operation-order parity; an independent decimal/logsumexp oracle must not call the same kernel.

## Owner acceptance freeze

One owner-run combined V0–V6 campaign, independent source/math reviewer, minimum desktop/tablet/mobile in light/dark, selected-token dot/score/softmax/weighted-value visual integrity, keyboard/touch and state fork, root/subpath/offline. Immutable reference footprint records source hashes and mathematical signatures. The human-authorized source-only lane may implement Parts VI/VII after the independent static source gate; runtime acceptance, publication and release still require this complete campaign. Evolution of the reference requires a bounded correction, refreshed independent checks and downstream impact review.

Currentsourceimplementation: Part V complete, fiveactualchapters. IV25 protectedpath/semantics inventory is references/IV25_SOURCE_FOOTPRINT.json. Exact33-field UIstate includesB1..2,T1..3,Dk/Dv1..2,Dfixed2,allinactiveinput/weight slots,maskmode0..3,threevalidityflags andcommonshift. Tensororder X,WQ,WK,WV,Q,K,V,raw,scores,allowed,logits,probabilities,O. Scalarloopsandactualrecords areindependentlysource-reviewed; bothreferencesstillrequiredeferredV0–V6 before runtimefreeze.


### Explicit finite maximum zero-tie refinement — 2026-10-25

Independent Extra High owner review selects the existing TypeScript attention convention for both implementations: when the greatest allowed numerical value is zero, choose +0 if any allowed maximizing candidate is +0, and preserve -0 if all allowed maximizing zero candidates are -0. A forbidden +0 cannot affect selection. Candidate order, nonzero maximum words, causal/key masks, allowed-only exponential arguments, denominator order and weighted values remain as specified above. Real-number maximum did not settle this signed-zero corner; this explicit refinement requires fresh actual complete-record evidence and does not freeze the reference or relax any native/tolerance assumption. The ruling is recorded in ARCHITECTURE_DECISIONS.md.
