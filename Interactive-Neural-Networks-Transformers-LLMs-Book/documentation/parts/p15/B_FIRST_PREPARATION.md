# J60 independent FIRST preparation — UNSIGNED PAPER ONLY

Date: 2026-10-22. Sole owned/write path: `documentation/parts/p15/B_FIRST_PREPARATION.md`. This note is independent mathematical preparation, not an application contract, public schema, registry change, oracle, fixture file, grader or acceptance. The human reports IV59 source checkpoint `4e91251edf70713513fedc68576a1a5d1aa5b251`, source counts 59/295/14; these are reported context, not worker-verified Git facts. Nothing here advances them. Zero worker Git mutations; zero nested agents.

**HARD FluxGeo HOLD: every check UNRUN.** No project execution/imports, discovery/AST/parsing program, mathematical scratch program, NumPy/oracle, test/check/compiler/build/install/server/browser/screenshot/accessibility/offline/profile/benchmark/training execution. Work consists only of bounded text reads, manual derivation and this literal documentation write. FIRST below was derived and saved before consulting old numerical implementations. A later bounded source-reconciliation appendix may constrain reuse, never supply the independent mathematical proof.

Authority read: Book `AGENTS.md`; `documentation/SOL_ULTRA_MASTER_EXECUTION_ASSIGNMENT.md`; `documentation/SUBAGENT_DISPATCH_TEMPLATE.md`; dossier `NUMERICAL_TENSOR_CONTRACT.md`, `CHAPTER_AUTHORING.md`, `VALIDATION_AND_EVIDENCE_POLICY.md`; exact IV60 curriculum entry; complete `documentation/parts/p15/B_OWNER_PREPARATION.md` (UNSIGNED). Current human instructions narrow their general implementation authority to this one paper.

## 1. Curriculum and scope

IV-60: **Encoder, Decoder and Cross-Attention Variants**; slug `encoder-decoder-and-cross-attention-variants`; prerequisites IV-59 and IV-25. Exact objective: “Contrast bidirectional encoders, causal decoders and cross-attention.” Flagship: “Compute self- and cross-attention with distinct Q versus K/V origins.” Boundary: “Mask semantics and T_q≠T_k supported explicitly.”

Compare one attention sublayer in three contexts. These are hand-set toy parameters, not learned weights. No complete encoder/decoder network is claimed: there is no output projection, residual, normalization, positional mechanism, FFN, loss or training here. Each operation uses row-feature matrices, the explicit transpose of the column-vector weight convention in earlier books. Batch B=1, H=1, D=Dk=Dv=2; batch/head axes are suppressed below.

Let decoder/query source R=[(1,0),(0,1)] and encoder/memory source M=[(1,0),(0,1),(1,1)]. Q has Tq rows, K and V have Tk rows. QK^T has shape Tq×Tk, P has that same shape, and PV has shape Tq×2.

| Context label | Q source | K/V source | Tq,Tk | Allowed key j for query i, before padding |
|---|---|---|---|---|
| Encoder self-attention | M | M | 3,3 | every j in 0..2 |
| Decoder causal self-attention | R | R | 2,2 | j≤i, with aligned local positions and no cache offset |
| Cross-attention | R | M | 2,3 | every j in 0..2 |

The owner is considering raw17: `mode`, `query00/query01/query10/query11`, `memory00/memory01/memory10/memory11/memory20/memory21`, `q/k/v`, `key0/key1/key2`; numeric mode 0=encoder, 1=decoder, 2=cross. This is a candidate only. The five groups contain 1+4+6+3+3=17 fields. Query-named raw slots are R, not the active Q source in encoder mode. Keep that distinction visible.

## 2. Projection derivation, independent of old source

Candidate row-feature weights are exactly

WQ=[[q,+0],[q,q]], WK=[[k,+0],[+0,k]], WV=[[v,v],[+0,v]].

Each gain-bearing slot copies the gain WORD directly. Each structural zero is a literal positive-zero WORD, not a product of a gain with zero. Gains default to 1. Exact-real algebra for a row x=(a,b) is

Q(x)=(a q+b q, b q), K(x)=(a k,b k), V(x)=(a v,a v+b v).

These equalities describe reals. Reconciled owner proposal: a machine projection retains both products, including structural-zero products, then computes their DIRECT sum with one addition, without an initial +0 accumulator or bias. The same direct two-product sum applies to scores. Hence

Q_R=[(q,0),(q,q)]; K_R=[(k,0),(0,k)]; V_R=[(v,v),(0,v)].

Q_M=[(q,0),(q,q),(q+q,q)]; K_M=[(k,0),(0,k),(k,k)]; V_M=[(v,v),(0,v),(v,v+v)].

Here and throughout this worksheet, 0 denotes the exact real zero unless explicitly marked WORD. At default gains, the full scalar projection worksheet is:

| Origin row | Q first component | Q second component | K first component | K second component | V first component | V second component |
|---|---|---|---|---|---|---|
| R0=(1,0) | 1·1+0·1=1 | 1·0+0·1=0 | 1·1+0·0=1 | 1·0+0·1=0 | 1·1+0·0=1 | 1·1+0·1=1 |
| R1=(0,1) | 0·1+1·1=1 | 0·0+1·1=1 | 0·1+1·0=0 | 0·0+1·1=1 | 0·1+1·0=0 | 0·1+1·1=1 |
| M0=(1,0) | 1·1+0·1=1 | 1·0+0·1=0 | 1·1+0·0=1 | 1·0+0·1=0 | 1·1+0·0=1 | 1·1+0·1=1 |
| M1=(0,1) | 0·1+1·1=1 | 0·0+1·1=1 | 0·1+1·0=0 | 0·0+1·1=1 | 0·1+1·0=0 | 0·1+1·1=1 |
| M2=(1,1) | 1·1+1·1=2 | 1·0+1·1=1 | 1·1+1·0=1 | 1·0+1·1=1 | 1·1+1·0=1 | 1·1+1·1=2 |

Consequently defaults are:

- Encoder: Q=[(1,0),(1,1),(2,1)], K=[(1,0),(0,1),(1,1)], V=[(1,1),(0,1),(1,2)].
- Decoder: Q=[(1,0),(1,1)], K=[(1,0),(0,1)], V=[(1,1),(0,1)].
- Cross: Q=[(1,0),(1,1)], K=[(1,0),(0,1),(1,1)], V=[(1,1),(0,1),(1,2)].

These nonsymmetric WQ and WV detect different transpose mistakes: with row (1,0), using WQ^T gives (1,1) instead of (1,0), and using WV^T gives (1,0) instead of (1,1). WK alone cannot detect a transpose because it is diagonal.

## 3. Exact-real score and normalization worksheet

Define s=1/√2>0, r=exp(−s), t=exp(−2s)=r², with 0<t<r<1. All following expressions are symbolic exact-real expressions, not runtime decimals or native-backend equality claims.

For every pair, dot d_ij=Q_i0 K_j0+Q_i1 K_j1, two separately computed products then one DIRECT addition; score S_ij=d_ij/√2, without a score+0 stage. A row maximum is over allowed keys only. At an allowed key, shift is S_ij−m_i and E_ij=exp(S_ij−m_i). At a disallowed key there is no numerical shift or exp invocation; its displayed contribution is exact zero by masking, not exp(0). Denominators visit ascending key order starting at +0. Each weighted-value product is computed separately; only its output SUM starts at +0 and visits ascending key order. Future RN details must remain separate from these exact-real simplifications.

### Encoder 3×3: every score and all three rows

All keys allowed by default. Every dot and score:

| i,j | Ordered dot | Score |
|---|---|---|
| 0,0 | 1·1+0·0=1 | s |
| 0,1 | 1·0+0·1=0 | 0 |
| 0,2 | 1·1+0·1=1 | s |
| 1,0 | 1·1+1·0=1 | s |
| 1,1 | 1·0+1·1=1 | s |
| 1,2 | 1·1+1·1=2 | 2s |
| 2,0 | 2·1+1·0=2 | 2s |
| 2,1 | 2·0+1·1=1 | s |
| 2,2 | 2·1+1·1=3 | 3s |

Thus S=[[s,0,s],[s,s,2s],[2s,s,3s]]. Define ordered denominators A=((0+1)+r)+1=2+r, B=((0+r)+r)+1=1+2r, C=((0+r)+t)+1=1+r+t.

| Query | Maximum | Allowed shifts j=0,1,2 | Exp terms j=0,1,2 | Probabilities j=0,1,2 |
|---|---|---|---|---|
| M0 | s | (0,−s,0) | (1,r,1) | (1/A,r/A,1/A) |
| M1 | 2s | (−s,−s,0) | (r,r,1) | (r/B,r/B,1/B) |
| M2 | 3s | (−s,−2s,0) | (r,t,1) | (r/C,t/C,1/C) |

Every weighted-value product and output component:

| Query | j=0: P_i0·V0 | j=1: P_i1·V1 | j=2: P_i2·V2 | Ordered output first component | Ordered output second component |
|---|---|---|---|---|---|
| M0 | ((1/A)·1,(1/A)·1)=(1/A,1/A) | ((r/A)·0,(r/A)·1)=(0,r/A) | ((1/A)·1,(1/A)·2)=(1/A,2/A) | ((0+1/A)+0)+1/A=2/A | ((0+1/A)+r/A)+2/A=(3+r)/A |
| M1 | ((r/B)·1,(r/B)·1)=(r/B,r/B) | ((r/B)·0,(r/B)·1)=(0,r/B) | ((1/B)·1,(1/B)·2)=(1/B,2/B) | ((0+r/B)+0)+1/B=(1+r)/B | ((0+r/B)+r/B)+2/B=(2+2r)/B |
| M2 | ((r/C)·1,(r/C)·1)=(r/C,r/C) | ((t/C)·0,(t/C)·1)=(0,t/C) | ((1/C)·1,(1/C)·2)=(1/C,2/C) | ((0+r/C)+0)+1/C=(1+r)/C | ((0+r/C)+t/C)+2/C=(2+r+t)/C |

The complete exact-real encoder output is

O_enc=[(2/(2+r),(3+r)/(2+r)), ((1+r)/(1+2r),(2+2r)/(1+2r)), ((1+r)/(1+r+r²),(2+r+r²)/(1+r+r²))].

Row 2 completes the unsigned owner's partial encoder worksheet. Each denominator is positive because an allowed maximum contributes exp(0)=1. Each row sums to one by direct numerator addition: 1+r+1=A, r+r+1=B, r+t+1=C. These are exact-real identities, not bitwise replay assertions.

### Cross 2×3: every score and both rows

R supplies Q; M supplies K and V. All keys allowed. Repeated numerical entries retain distinct provenance:

| i,j | Ordered dot | Score |
|---|---|---|
| 0,0 | 1·1+0·0=1 | s |
| 0,1 | 1·0+0·1=0 | 0 |
| 0,2 | 1·1+0·1=1 | s |
| 1,0 | 1·1+1·0=1 | s |
| 1,1 | 1·0+1·1=1 | s |
| 1,2 | 1·1+1·1=2 | 2s |

S_cross=[[s,0,s],[s,s,2s]]. Row R0: m=s, shifts (0,−s,0), exps (1,r,1), ordered denominator ((0+1)+r)+1=A, P=(1/A,r/A,1/A). Products are ((1/A)·1,(1/A)·1), ((r/A)·0,(r/A)·1), ((1/A)·1,(1/A)·2). Output is (((0+1/A)+0)+1/A, ((0+1/A)+r/A)+2/A)=(2/(2+r),(3+r)/(2+r)).

Row R1: m=2s, shifts (−s,−s,0), exps (r,r,1), ordered denominator ((0+r)+r)+1=B, P=(r/B,r/B,1/B). Products are ((r/B)·1,(r/B)·1), ((r/B)·0,(r/B)·1), ((1/B)·1,(1/B)·2). Output is (((0+r/B)+0)+1/B, ((0+r/B)+r/B)+2/B)=((1+r)/(1+2r),(2+2r)/(1+2r)).

The first two encoder rows happen to match these outputs because M0=R0 and M1=R1 numerically. They are not the same source records. In particular P_cross[0,2]=1/(2+r)>0 although 2>0: memory position 2 is not a future decoder query. Applying j≤i here would incorrectly reduce cross row0 to V_M0=(1,1).

### Decoder causal 2×2: every score and both rows

R supplies all projections. Every unmasked score, including the subsequently excluded score, is:

| i,j | Ordered dot | Score | Causal allowed |
|---|---|---|---|
| 0,0 | 1·1+0·0=1 | s | true |
| 0,1 | 1·0+0·1=0 | 0 | false |
| 1,0 | 1·1+1·0=1 | s | true |
| 1,1 | 1·0+1·1=1 | s | true |

Row R0: allowed set {0}, m=s, shifts (0,not evaluated), exp contribution (1,masked +0), ordered denominator (0+1)+0=1. P=(1,0). Products are (1·1,1·1)=(1,1) and (0·0,0·1)=(0,0); O=((0+1)+0,(0+1)+0)=(1,1).

Row R1: allowed set {0,1}, m=s, shifts (0,0), exps (1,1), ordered denominator (0+1)+1=2. P=(1/2,1/2). Products are ((1/2)·1,(1/2)·1)=(1/2,1/2) and ((1/2)·0,(1/2)·1)=(0,1/2); O=((0+1/2)+0,(0+1/2)+1/2)=(1/2,1).

Thus O_dec=[(1,1),(1/2,1)]. Both decoder query rows remain present irrespective of key padding.

## 4. Padding and validation: candidate critique

Shared positional key bits are a small sufficient choice for this comparison. Recommend retaining the owner's raw17 candidate rather than adding per-mode masks, but require an explicit label: “key-position validity for the currently selected K/V source.” Encoder/cross use bits 0,1,2 against M; decoder uses bits 0,1 against R. key2 is retained inert in decoder mode. These bits do not permanently identify memory rows across mode changes. Do not label them simply “memory padding” in decoder mode.

For encoder/cross, allow(i,j)=key_j. For decoder, allow(i,j)=key_j AND (j≤i). Padding removes K/V eligibility, not query rows and not the finite-validation duty. A padded M row can still be an encoder query, including its Q projection. Query suppression would need a separate explicitly adopted policy and is unnecessary here.

All 17 raw numeric slots, including unused R in encoder, unused M in decoder and inert key2, require finite validation before ANY domain validation. Thus an unused NaN/∞ is invalid and cannot be hidden by choosing another mode. Only after the complete finite pass may domains be considered: mode exactly 0/1/2, key bits exactly 0/1 without truthy coercion, agreed finite bounds for all ten source coordinates and three gains. Do not infer success from a valid active subset. Among multiple domain errors, future owner authority must specify precedence; this paper adopts no public error-key hierarchy. Sparse/missing/ragged representations or malformed structural input require boundary rejection rather than arithmetic.

For every retained query row require at least one allowed key. If ANY row is empty, use the existing typed `Unavailable(FULLY_MASKED_ROW)` semantics, with the exact house reason “This query has no allowed keys; no probability distribution exists.” No uniform probabilities, zero output presented as valid, NaN, or automatic unmasking. Reconciled owner proposal: complete raw structure/capture, ALL finite checks, ALL domains, then ASCII prefix, then form/preflight the ENTIRE allowed matrix BEFORE ANY trace addition, projection or sqrt/exp. The existing trusted collector stays unchanged on this known fault. This strengthens the initial proposal's row-local failure boundary; it invents no partial numeric results. For default decoder, key0=0 makes row0 empty even if key1=1. key2=1 cannot rescue it. Setting q=0, k=0 or v=0 does not repair an empty allowed set.

A minimal mode transition preserves all raw values/bits and changes only active origins/lengths/causal rule. The lesson must re-label source and dimensions immediately. Do not silently reset or sanitize retained invalid slots on transition. Exact bounds, failure codes beyond the inherited mathematical failure, prefix/guard order and copy contracts remain owner decisions, not settled schema here.

## 5. Distinct manual future-fixture designs (not executable fixtures)

All examples below were derived independently before any old implementation consultation. They name mathematical expectations, not test results.

**Padding with unequal axes.** Keep defaults and key=(1,0,1). Encoder/cross row0 has allowed scores (s,s), maximum s, exp terms (1,0,1), denominator ((0+1)+0)+1=2, P=(1/2,0,1/2), O=(1,3/2). Row1 has allowed scores (s,2s), maximum 2s, exp terms (r,0,1), denominator ((0+r)+0)+1=1+r, P=(r/(1+r),0,1/(1+r)), O=(1,(r+2)/(1+r)). Encoder row2 has allowed scores (2s,3s), maximum 3s, the same (r,0,1), hence the same P and O as row1. Its query row still exists. Decoder uses first two bits (1,0): both rows use only V_R0, giving (1,1) twice; retained key2=1 has no arithmetic effect.

**Causal intersection can fail while cross remains defined.** Defaults and key=(0,1,1): decoder row0 has no allowed key, so typed failure. Cross row0 allows keys1,2, with scores (0,s), maximum s, exps (0,r,1), denominator ((0+0)+r)+1=1+r, P=(0,r/(1+r),1/(1+r)), O=(1/(1+r),(r+2)/(1+r)). All-zero bits fail every mode. Finite but inactive key2=2 is a domain error even in decoder; key2=NaN is a finite-pass error before any domain error elsewhere.

**Zero query gain, separately zero key gain.** With q=+0,k=v=1, every exact-real score is zero. With k=+0,q=v=1, the same conclusion holds by a different origin change. All-valid encoder/cross rows each have maximum 0, exp terms (1,1,1), denominator ((0+1)+1)+1=3 and P=(1/3,1/3,1/3), O=((1+0+1)/3,(1+1+2)/3)=(2/3,4/3). Decoder row0 has P=(1,0), O=(1,1); row1 has P=(1/2,1/2), O=(1/2,1). Zero scores do not make causal row0 uniform over forbidden keys. Do not combine these two fixtures if the purpose is detecting independently miswired q and k controls.

**Zero value gain.** With v=+0,q=k=1, Q,K,scores,maxima,shifts,exps,denominators and P remain the default ones; V is exact-real zero and every weighted product/output is zero. This is distinct from changing attention weights. Empty masks still fail. Machine signs of arithmetic zeros need the later RN contract; the real worksheet does not prescribe every resulting zero WORD.

**Memory-origin edit, decoder/query origin held fixed.** Change only M2 from (1,1) to (2,1). Q_cross remains [(1,0),(1,1)], K_M2=(2,1), V_M2=(2,3). Cross row0 scores (s,0,2s), maximum 2s, shifts (−s,−2s,0), exps (r,t,1), denominator C=((0+r)+t)+1; products (r/C,r/C),(0,t/C),(2/C,3/C); O=((r+2)/C,(r+t+3)/C). Cross row1 scores (s,s,3s), maximum 3s, shifts (−2s,−2s,0), exps (t,t,1), denominator F=((0+t)+t)+1=1+2t; products (t/F,t/F),(0,t/F),(2/F,3/F); O=((t+2)/F,(2t+3)/F). Decoder is unchanged because M is inactive, assuming all raw validation still succeeds. Encoder Q_M2 changes to (3,1), which contrasts with cross's unchanged Q.

**Decoder/query-origin edit, memory held fixed; causal independence.** Change only R1 from (0,1) to (1,1). Cross K,V stay default; Q_R1 becomes (2,1). Cross row0 stays default. Cross row1 now has scores (2s,s,3s), exp terms (r,t,1), denominator C, and O=((1+r)/C,(2+r+t)/C), the independently derived encoder row2 expression. Encoder stays default because R is inactive. Decoder row0 still only uses Q_R0,K_R0,V_R0, so O_dec0=(1,1). Decoder row1 uses Q=(2,1), K=[(1,0),(1,1)], V=[(1,1),(1,2)]; scores (2s,3s), shifts (−s,0), exps (r,1), denominator (0+r)+1=1+r, products (r/(1+r),r/(1+r)), (1/(1+r),2/(1+r)), O=(1,(r+2)/(1+r)). A later decoder row cannot numerically influence earlier rows under this mask, provided validation succeeds; an invalid later raw value can still invalidate the whole request.

## 6. Operation order and zero-word hazards

A future precise contract should separately name: direct WORD copies into gain-bearing matrix slots; literal +0 structural slots; row/component/index traversal; two individual projection products with ONE DIRECT addition; two score products with ONE DIRECT addition; division by the single sqrt(2); allowed-only max and subtraction; exp per allowed shift; ascending denominator accumulation from +0; individual P divisions; individual value products followed by ascending output additions from +0. No fused multiply-add, bias, score+0 stage or algebraic reassociation may be silently substituted if exact RN replay is required.

**Correction of initial FIRST proposal, before adoption:** the first saved projection/score tables used an initial 0 addition. That was an unnecessary proposed operation, not the owner's selected direct-sum contract. Tables and order here now use direct sums. Exact-real default values remain the same, but WORDs are not asserted equivalent. For source row (−0,−0) and q=1, Q0's two products are (−0,−0); their direct sum is −0, whereas an initialized (+0+−0)+−0 is +0 under RN-even. This counterexample is why the initial proposal is withdrawn rather than described as a harmless machine rewrite. +0 initialization remains appropriate for the denominator and weighted-output reductions only.

In particular, the exact-real identities s=1/√2, 2s=2/√2, t=r² and simplified output ratios do not authorize computing native S2 as 2·RN(s), native exp(−2s) as native exp(−s) squared, or outputs as one numerator division. A product P·V followed by an ordered sum is not a license to sum weighted numerators first. A scale implemented by division and a scale implemented by multiplication by a rounded reciprocal have different operation histories.

If −0 gains are admitted as finite in-domain inputs, copying q preserves its sign; evaluating q·0 in structural-zero positions would wrongly make them −0. Adding +0 as a “copy,” absolute-value normalization, JSON round-tripping or truthy defaulting may erase a zero sign or replace a legitimate zero gain. A literal masked +0 is a separate sentinel from an allowed probability that numerically underflows to +0. Even a masked +0 multiplied by a negative finite V can produce −0 before the initialized output sum. Do not demand all arithmetic zeros have the mask sentinel's sign. Equal maxima/ties require a declared traversal/selection rule if a selected operand WORD is retained. NaN/∞ input rejection and finite intermediate checks cannot be skipped because a value is subsequently masked.

No native backend has been shown equal to an independent sqrt/exp value, and no exact RN replay has occurred. Algebra here supplies exact-real V1 authority only. Later V2 transcendental reference and exact RN validation are separate obligations, all UNRUN.

## 7. Learning objectives and exactly five future concept designs

A beginner should be able to identify the two source streams; multiply the nonsymmetric row-feature projections; read Tq×Tk score axes; explain bidirectional versus causal eligibility; intersect padding with that eligibility without deleting queries; distinguish changing Q/K from changing V; and recognize unavailable empty rows. The flagship should expose the same authoritative operands/results in source labels, tables, selected cells, formulas and accessible narration. Neither an attention weight nor a hand-set output proves learned reasoning.

The following are exactly five future exercise concepts, not implemented questions or a grader:

1. **Origin vocabulary.** In cross mode, identify where Q and K/V come from. Expected reasoning: Q from R, K/V from M; encoder uses M for all three, decoder R for all three. Corrective feedback should distinguish same numeric rows from same source identity.
2. **Shape arithmetic.** Given R has two rows and M three, work out cross Q=(2,2), K^T=(2,3), scores/P=(2,3), output=(2,2). Feedback should explain the contracted feature/key axes and why output length follows queries.
3. **Actual default value arithmetic.** Compute decoder row1 using scores (s,s), stable terms (1,1), P=(1/2,1/2), V0=(1,1), V1=(0,1): O=(1/2,1). Feedback should show each component product and sum, distinguishing V from Q.
4. **Edit prediction.** Change only memory row2 to (2,1). Predict unchanged cross Q and changed K/V/output; unchanged decoder numerical result when all raw slots remain valid. Feedback can expose the symbolic row0 result ((r+2)/C,(r+t+3)/C) above and compare provenance.
5. **Mask transfer/counterexample.** Compare key=(0,1,1) in decoder and cross at row0. Decoder is unavailable; cross is defined and can use memory key2 although 2>0. Feedback should explicitly reject both a fabricated uniform repair and applying decoder causality between streams.

## 8. FIRST save boundary (historical, now followed by reconciliation)

The independent FIRST worksheet was saved before old numerical source reads. The later direct-sum correction above records a real proposal change transparently. Owner raw17/mode/mask recommendations remain UNSIGNED. Nothing has been adopted, registered or implemented for IV60 by this worker. The bounded reconciliation below is complete; no old IV59 task adapter is used as proof for IV60.

All checks UNRUN; zero nested agents; zero worker Git mutations. No test/oracle entry point is created by this paper.

## 9. Final bounded reconciliation with the unsigned owner proposal

The complete `B_OWNER_DERIVATION.md` was read AFTER substantive FIRST was saved; its final traversal/source-routing clarification was then read in bounded text ranges. The human's last three-panel clarification is incorporated here. This is reconciliation of an UNSIGNED proposal, not signature, public API/schema adoption or permission to implement IV60. The final source bounds are 4 and gain bounds 1; cross mode 2 is the proposed default. These replace the earlier deliberately unsettled bounds in this paper.

**Result: no remaining concrete mathematical, masking or planned project-file-closure blocker was found in this bounded paper review.** The initial projection/score +0 proposal was a real order error and has been withdrawn/corrected in Sections 2, 3 and 6. The owner proposal already preserves signed masked products and now states source-edit independence clearly. No further mathematical change to its final proposal is requested. Runtime/library premises and eventual implementation bindings remain unvalidated.

### Exact traversal and failure boundary

The clarified traversal is coherent: after successful raw17 validation, prefix validation and all-row mask preflight, capture/setup; project ALL Q then ALL K then ALL V, each row ascending and feature0 then feature1, with product0, product1, direct sum; one sqrt(2); ALL score cells in i,j order with two products/direct sum/division; ALL softmax rows in i order with allowed exp visits in ascending j; weighted outputs in i,j,d order with a separate +0 accumulator per output component. Product and partial-sum storage offset is `(i*Tk+j)*2+d`; output offset is `2*i+d`. Interleaving the two feature accumulators in i,j,d order preserves each feature's ascending-key reduction; the tables above present each component's exact-real sum, without prescribing a conflicting interleaving. Metadata/counts still belong to future actual-source adoption.

For valid states the whole rectangular score grid is computed, including forbidden cells. Every weighted product slot is also computed. There are no numerical masked shifts or exp calls. An illustrative valid signed-zero case is cross memory row1=(0,−1), v=1, key=(1,0,1): V1's second component is −1; its forbidden probability +0 times −1 produces −0. Save that product normally, even if an output's subsequent +0-initialized additions erase its sign. The owner's final text does exactly this; “masked +0” must refer to terms/probabilities, not forcibly rewritten product WORDs.

The all-row preflight is sound and preferable to constructing a partially evaluated undefined distribution. In mode1, key=(0,1,1) produces allowed rows (false,false) and (false,true): the first empty row invalidates the request BEFORE any projection, sqrt/exp, frame or alias is added. A pre-existing collector retains its outputs, steps and ID state. A wrapper must therefore perform no setup trace addition before this preflight. Invalid unused raw values take precedence over domains; domain errors precede prefix errors; an invalid prefix precedes empty-mask failure. For example, unused memory NaN in decoder mode cannot be hidden by an invalid mode or empty mask; a valid raw state with prefix `1bad` and empty keys fails prefix validation first. These are manual precedence expectations, not executed checks.

No silent query deletion is added. In encoder mode, padding key1 still leaves M1's query row, which may attend other valid keys. In decoder, key2 remains validated but cannot supply a third key. With only key2 valid, encoder/cross every query has P=(0,0,1) and exact-real O=(1,2); decoder fails before arithmetic. Shared bits therefore need mode-specific K/V source labels. Changing an inactive source leaves active numerical projections/output unchanged while changing retained raw evidence; do not assert whole-record equality.

### Bounded p06/p07 and platform source reconciliation

Read-only source consulted AFTER FIRST: complete `src/parts/p06/model/heads.ts`, `src/parts/p07/model/block.ts`, `src/parts/p07/model/iv33.ts`, `src/platform/numerics.ts`, and the earlier p06 review note. Also inspected bounded generic/header ranges of `src/parts/p15/model/decoder.ts`, the IV59 owner adoption/integration/native notes and oracle manifest. No old IV59 task computation is used as IV60 proof.

- p06 `projectHeads` uses one X and one T for Q/K/V, and `attendHeads` traverses T×T with the same T in both offsets. p07 IV33 normalizes one source and delegates its attention to those p06 helpers. Neither already provides two-origin unequal-Tq/Tk cross attention. Re-labeling axes, padding queries to a fake third row or calling the IV59 task adapter would not meet the curriculum boundary.
- The owner choice of a small new local rectangular projection/contraction is the minimal complete direction. Leave old kernels/protected chapters unchanged; reuse platform finite/tensor/snapshot and the generic collector as scoped. No new generalized multihead or architecture abstraction is motivated here.
- p06 projections/scores use direct product0+product1; its value mixture starts at +0 and visits every key. The corrected proposal matches these relevant arithmetic conventions. p06 additionally computes score+shift; raw17 has no shift control, so importing an extra score+0 operation would change WORD histories and is unnecessary.
- Old p06 numeric modes mean 0=unmasked, 1=causal, 2=padding, 3=causal+padding. New modes mean encoder/decoder/cross with padding always active. Passing the new mode directly into old mask selection would miss decoder padding and cannot fix unequal lengths. Construct the new explicit Boolean mask from the new semantics instead.
- Unchanged `stableSoftmax` is suitable for the actual finite Tk-length row and Boolean allowed mask: allowed-only Math.max, including +0 preference on mixed-zero ties; allowed-only exponentials; forbidden literal +0 terms; ascending denominator from +0; each term divided by that denominator. Preserve this maximum policy rather than borrowing IV59's separate strict-first readout maximum. Finite forbidden scores are still validated.
- Native exp arguments may be reconstructed as the identical subtraction of saved immutable score and returned maximum. The exp OUTPUT must be the actual saved term, with one occurrence per allowed cell. This is functional argument reconstruction, not physical interception of Math.exp. No fresh exp during serialization, no symbolic −s substituted for a rounded subtraction, and no fabricated forbidden shift field.
- Tensor helper rank is at most four. The owner's rank3 `[Tq,Tk,Dv]` weighted products/partials and rank4 singleton-head scores fit; `[B,H,Tq,Tk,Dv]` would not. Fixed singleton axes need no invented head permutation.

For successful all-valid evaluations, manual native occurrence totals are 10 encoder (one sqrt, nine exp), 4 decoder (one sqrt, three exp), and 7 cross (one sqrt, six exp). With n valid memory keys, encoder has 3n exp and cross 2n exp. A valid decoder must have key0=1 and has 2+key1 exp. Empty preflight failures have zero native occurrences. These counts follow the proposed graph, not an observed implementation inventory or runtime measurement.

### Independent RN/native reuse: unchanged scopes only

Bounded text inspected: generic portions of `oracle/p15/decoder_authority.py`, `oracle/p13/generalization_authority.py`, and the IV59 authority/CLI source declarations. No module was imported and no check function was called. Future reuse may select generic Fault/require, WORD comparison, rational-to-binary64 RN, signed-zero-aware primitives, generic Graph operations and sqrt/exp admission. It must NOT select old raw16/task data, block/attention/readout task execution, `_evaluate`, `block_mechanisms`, IV59 public projections/verifier or IV59 task checks as IV60 proof.

The independent scalar authority converts finite binary64 operands to exact rational values, computes the specified elementary arithmetic exactly, then rounds to nearest with ties to even, including subnormal/sign-zero handling. It is not NumPy or a translation of a producer call. Generic `Graph.sum` initializes +0, so it belongs to denominator/output folds; direct Q/K/V and score sums need one explicit addition of their two products instead. A reused generic module alone is not the complete new IV60 independent graph or whole-record proof.

For sqrt reference, if argument x=n/d, let L=2^256 and k=floor(sqrt(floor(nL²/d))). Integer inequalities give k²d≤nL²<(k+1)²d, hence k/L≤sqrt(x)<(k+1)/L; an exact square collapses the endpoints. Round both rational endpoints independently; differing resulting WORDs mean INCONCLUSIVE_REFERENCE. The scope remains **[1/4,4096]**; sqrt(2) is inside it.

For exp reference, the inspected mechanism converts the exact binary64 argument to pure `_pydecimal`, evaluates exp with RN-even precision120, takes its adjacent context neighbors, converts them by exact integer ratios, and requires both endpoint RN WORDs to agree. This uses the documented RN exp reference premise; it does not assume arbitrary directed transcendental rounding. Its scope stays **[−256,0]**, with exp(±0) exactly +1. Failed isolation stays inconclusive rather than widening precision/ranges or relaxing a budget opportunistically.

The source bounds/gain bounds in the final owner proposal fit these scopes even for the actual rounded scalar graph. With source absolute values≤4 and gains≤1, each Q0 product has magnitude≤4 and their direct sum≤8; Q1≤4, each K coordinate≤4, V0≤4 and V1≤8. Each score's two products have magnitudes≤32 and≤16, so |dot|≤48. These endpoints are exactly representable; RN monotonicity preserves the bounds. The admitted sqrt2 divisor is >1 (sqrt2>5/4 and the four-word-step allowance is far smaller than the gap to1). Division therefore gives |score|≤48, including rounding. An allowed-only maximum of such scores produces subtraction arguments in **[−96,0]**, again bounded after RN because −96 and0 are representable. Thus no scope widening is needed for any admissible raw17 state, including forbidden scores and zero/negative gains.

Native admission must bind actual occurrence identity, kind and exact argument WORD BEFORE requiring a positive finite output within four ordered positive WORD steps of the isolated reference; exp(±0) must remain exact +1. Repeated identical arguments remain distinct occurrences. Do not infer that any installed native backend satisfies this admission budget. Later actual TS and canonical records must EACH be replayed using THEIR OWN admitted native leaves and exact RN elementary operations/copy roles. Exact cross-backend full-WORD equality, exact equality with a native sqrt/exp reference, and runtime correctness have not been established.

### Planned closures and teaching support

The owner-proposed canonical project-file closure of THREE is coherent: new IV60 entry, new variants reference, readonly existing `code/python/p15/decoder_reference.py` support. Inspected support has generic NumericalFault, exact dict/_FrozenDict capture, freeze, ASCII prefix and `decoder_trace`/`_PublicTrace` mechanisms; its imported NumPy is an external dependency, not a fourth project file. Generic collector dependencies such as `_numeric` and `_trace_entries` remain inside that support file. Preserve the same fault/frozen-record identities and once-captured trusted observer semantics. Do not call `decoder_state`, old block/attention/head mechanisms or old task checks. There is no reason to pull the old IV59 CLI/entry into the new entry's project closure.

The independent project-file closure of FOUR is likewise coherent: new IV60 oracle entry, new variants authority, readonly `oracle/p15/decoder_authority.py` generic mechanisms, readonly `oracle/p13/generalization_authority.py` generic RN support. The third file already resolves the fourth through its explicit file-relative cached module identity. Preserve that identity/rollback discipline; no cwd/path search, producer/canonical/NumPy import, old IV59 CLI or task adapter. Closure size counts resolved project files, not separate Python objects or standard-library modules. Future profile/direct-call evidence must distinguish loading this generic provider from executing its old task definitions; the latter cannot be credited as IV60 proof. Future ordinary imports/queries must run zero implicit checks. No such import, profile, closure assertion or check graph has run here.

The latest human teaching clarification calls for THREE FULL raw Python panels, in dependency order: readonly `decoder_reference.py` support, new `variants_reference.py`, new `iv60.py` entry. Explain the same-folder file dependency and that IV60 invokes only the permitted generic support, never the old IV59 model tasks. This is a future teaching requirement, not an assertion that new files/panels exist. A single new-entry snippet would hide the actual executable dependency and be incomplete. Keep accessible source labels and mode-specific notices explicit, including inert query/memory/key2 fields.

The owner's revised source-routing sentence is correct: editing ONLY query row1 changes neither earlier decoder output0 nor cross output0; editing memory row2 can change cross output0 despite 2>0. The independent memory/query counterexamples above make this distinction visible even though the first two default source rows coincide. Exactly the five concept designs in Section7 remain proposed; no additional exercise or grader was created.

## 10. Final bounded handoff — STOP

**PREPARATION COMPLETE — UNSIGNED PAPER ONLY — OWNER SIGNATURE/IMPLEMENTATION DECISION REMAINS WITH LEAD.** No unresolved concrete mathematical/mask/closure correction remains within the inspected proposal; the withdrawn +0 projection/score proposal and its signed-zero counterexample are explicitly documented. Future native/RN, whole-record/copy/guard/collector, exact project closure and teaching/runtime evidence remain required after separately authorized work.

Only changed path: `documentation/parts/p15/B_FIRST_PREPARATION.md`, in the absolute Book cwd stated in the dispatch. All sibling writes used `require_escalated` under the existing explicit human authorization. No other path, public schema, registry, application/model/Python/oracle/fixture/test source, accepted count or Git state was changed by this worker. Bounded source-reading is complete; no waiting, further historical-source search or follow-on task is needed.

**ALL checks UNRUN**, including syntax/import/AST/discovery programs, numerical scratch/Fraction/Decimal/NumPy/oracle execution, tests/checks/compiler/build/install/server/browser/screenshots/accessibility/offline/profile/benchmarks/training. Independent derivation and source reconciliation are manual, with no native-backend equality or runtime acceptance claim. **Zero nested agents; zero worker Git mutations. STOP.**
