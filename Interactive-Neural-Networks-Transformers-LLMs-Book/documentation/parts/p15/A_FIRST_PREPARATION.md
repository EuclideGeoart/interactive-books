# IV-59 independent mathematical/source FIRST preparation

Role J; 2026-10-22. Sole owned write: this paper.

**SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED. All checks UNRUN.** This is an independent reconciliation candidate, not an owner-signed specification, frozen contract, implementation, runtime verdict, public schema or count report. The first substantive version was saved before the larger source reading. Subsequent owner messages narrowed the working toy; the complete derivation below reconciles that candidate and supersedes the early illustrative asymmetric FFN/readout. No application code was written for either example.

The human authorizes source preparation under the FluxGeo hold. Concrete position rows, scalar weights and proposed parameter scope are the lead's working choices within that authorization, not choices prescribed by the human or dossier. The supplied Part XIV commit/progress is context, not a Git fact reverified by this worker. No Git, nested agents, imports, AST/discovery programs, project execution, numerical programs, fixture generation, tests, builds, installs, browsers or validation were used. Native lead notices used only `send_input`.

## Governing material and bounded source inspection

Read the complete root `AGENTS.md`, `documentation/SOL_ULTRA_MASTER_EXECUTION_ASSIGNMENT.md`, numerical tensor contract and chapter authoring standard, including their dossier counterparts for the latter two. The historical proposal/freeze language is subordinate to the current human source-only authorization. IV-08 and IV-25 are **source-protected, not runtime-frozen**. Books I–III remain immutable. No shared, implementation, test, fixture, ledger or protected file is edited here.

The following are source observations, never import or execution evidence:

| Source read | Relevant actual contract |
| --- | --- |
| `src/parts/p10/model/tiny.ts` | `forwardTiny(parameters,inputIDs,trace)` validates compact active IDs, gathers E, runs one pre-norm block with RoPE, then class readout. It has no arbitrary per-position-feature input. E/U/bias raw fields and active-prefix behavior belong to that older toy. |
| `src/parts/p10/model/iv43.ts` | Tokenization appends EOS for the objective; inputs and shifted targets are separate. The objective and readout derivatives live outside the observed-ID kernel. They are not IV-59 requirements. |
| `src/parts/p07/model/components.ts` | `featureNorm` is exactly two features per call, population variance and epsilon inside sqrt. `sameShapeAdd` requires identical dimensions **and named axes**, no broadcasting. `componentTrace` has a finite, copied scalar-step contract and a bounded history. |
| `src/parts/p07/model/ffn.ts` | `feedForward` accepts genuine `[B,T,2]` features with B/T/D axes, computes all three hidden affines, then all ReLUs, then three-term output contractions. Derived inputs are not subjected to the raw UI range. No residual lives inside this helper. |
| `src/parts/p06/model/heads.ts` | `projectHeads` accepts trusted scalar features/configuration, explicitly packs/splits/permutates Q/K/V. `attendHeads` computes every score cell, builds causal permission from j<=i, then mixes values in ascending key order. `joinHeads` copies/reassembles heads and projects WO; its Y is only the attention branch output. |
| `src/platform/numerics.ts`, `src/platform/trace.ts` | Stable softmax max/denominator cover allowed keys; forbidden terms are exact algorithmic zero. Tensor construction copies storage and validates named shape; snapshots recursively detach/freeze plain data. These paths are protected-read-only here. |
| `src/parts/p11/model/generation.ts`, `inference.ts`, `iv47.ts` | Generation tokenizes once and selects from actual last-row logits. An emitted terminal tail has no fabricated neural row. The wrapper supplies EOS/budget/context stop precedence; the numeric kernel itself permits observed EOS. |
| `src/parts/p11/model/choice.ts` | Exported `directDistribution` has useful strict-logit selection but also computes logS/LSE. Reusing it would add actual log leaves. For the working sqrt/exp-only anatomy candidate, use the existing stable-softmax primitive plus explicit logit selection instead. |
| Bounded sections of `code/python/p10/tiny_reference.py`, `code/python/p07/component_reference.py`, `ffn_reference.py`; `code/python/p06/head_reference.py` source locations | The old canonical path also gathers IDs and composes one block. Component/FFN arithmetic uses scalar operations with shaped NumPy storage, not opaque matrix reductions. This reading does not authorize importing those files or their loaders. |
| `oracle/p14/preference_authority.py` generic/enclosure/admission section; `oracle/p13/generalization_authority.py` generic RN section | Existing mechanisms separate exact primitive replay from admitted per-occurrence native words. IV-57's task replay and IV-54's task graph are not new-family anatomy authorities. |
| Both `documentation/references/IV08_SOURCE_FOOTPRINT.json` and `IV25_SOURCE_FOOTPRINT.json` | Protected closures extend beyond the chapter kernels, including shared platform/trace/UI paths for IV-25. Reuse does not authorize modifying them. |

Local `/usr/lib/python3.12/_pydecimal.py` exp source was read as text: its general algorithm resolves correct rounding and forces HALF_EVEN at the final context rounding. The sqrt source was also inspected, but the owner's later integer-isqrt choice below makes Decimal sqrt unnecessary. This is local library-source evidence, not a native backend or hardware attestation.

## Exact Part XV curriculum, independently checked against both plans

`documentation/dossier/CURRICULUM_PLAN.json` and `src/curriculum/plan.json` agree on the following entries. Their status fields remain proposals; this paper changes no availability.

| ID, exact title and slug | Prerequisites | Objective; flagship; boundary |
| --- | --- | --- |
| IV-59 **Decoder-Only Transformer Anatomy**; `decoder-only-transformer-anatomy` | IV-43, IV-47 | Locate embeddings, repeated blocks, output head and causal decoding. Traverse an end-to-end model graph using actual tiny tensors. Architectural diagram is faithful to displayed toy computation only. |
| IV-60 **Encoder, Decoder and Cross-Attention Variants**; `encoder-decoder-and-cross-attention-variants` | IV-59, IV-25 | Contrast bidirectional encoders, causal decoders and cross-attention. Compute self- and cross-attention with distinct Q versus K/V origins. Mask semantics and T_q≠T_k supported explicitly. |
| IV-61 **Multi-Query and Grouped-Query Attention**; `multi-query-and-grouped-query-attention` | IV-29, IV-50 | Explain query-head to key/value-head mappings and memory tradeoffs. Vary Hq/Hkv and inspect exact sharing and computed cache sizes. Hq divisible by Hkv; heads sharing K/V are not independent projections. |
| IV-62 **Mixture-of-Experts Routing**; `mixture-of-experts-routing` | IV-33 | Compute router scores, top-k dispatch and gated expert outputs. Route a small token batch to real toy expert MLPs. Capacity overflow/ties/lost tokens use an explicit policy, not hidden. |
| IV-63 **Quantization and Numerical Approximation**; `quantization-and-numerical-approximation` | IV-59, VIII.1 | Quantize small weight tensors and measure reconstructed output error. Change bit width and per-tensor/per-channel scaling. Clipping, zero point, saturation, rounding and error measured independently. |
| IV-64 **Inference Systems: Throughput and Latency**; `inference-systems-throughput-and-latency` | IV-50, IV-61, IV-63 | Reason about prefill, decode, batching and memory-bound tradeoffs. Compute analytical resource estimates and compare separately measured toy timings. No fabricated benchmark numbers or unproven speedup claims. |
| IV-65 **Evaluating LLMs, Leakage and Reliability**; `evaluating-llms-leakage-and-reliability` | IV-58, III-35, III-39 | Examine evaluation design, leakage, calibration and uncertainty. Score a tiny disclosed test set and alter leakage conditions. Do not generalize from toy evaluation to real-world reliability. |
| IV-66 **From Text to Output: Full-Stack LLM Capstone**; `from-text-to-output-full-stack-llm-capstone` | IV-59, IV-60, IV-61, IV-62, IV-63, IV-64, IV-65 | Trace text → bytes/BPE → embeddings → positioned block → logits → decode. One integrated, editable, offline-capable numerical execution trace. Toy model clearly labeled; no hidden API/model call or invented output. |

## Why the new feature boundary is necessary

Old `forwardTiny` accepts IDs plus one E row per active class. Two occurrences of ID97 must gather the same E row before its one-block computation. After position addition and contextual processing, those positions can have different features. No replacement E table indexed only by ID97 can represent both rows simultaneously. Even distinct IDs would make this workaround fragile: it changes the meaning of embeddings and still adds the old token-gather/position/readout machinery.

Therefore block2 must consume **actual block1 features**, not retokenized outputs, predicted IDs, readout logits, repeated embedding rows or a hardcoded second output. Repeating the same *block structure* does not mean sharing its layer weights. The working scalar weights are separate for layers1/2.

The minimal future Part15-only feature helper can accept a validated dense tensor `[1,T,2]`, T=1..3, and exactly q/k/v/o/f, and return its real output plus actual intermediates. This is the owner's narrowed reusable semantic boundary, not an adopted spelling/serialization. IV-59 calls it with T=2 twice. Embeddings, position addition, token IDs, class head, selection and stopping remain outside. This permits a future IV-66 wrapper to use its own explicit five-row E/head around the **same two real block calls**, without implementing that capstone here or changing old protected kernels.

## Current working toy and honest graph

For IV-59 alone: B=1, T=2, D=2, H=1, Dk=Dv=2; three unmerged classes in order [97,98,512]. Observed IDs may be 97,98 or512; observed EOS is not an implicit stop instruction. E(a)=(1,0), E(b)=(0,1), E(EOS)=(0,0). Position rows are P0=(0,0), P1=(0,positionScale). The latter coordinate is a word-preserving copy of the chosen scalar, not an invented sin/cos computation.

The owner's unsigned raw ordering is `token0, token1, positionScale, q1,k1,v1,o1,f1, q2,k2,v2,o2,f2, biasA,biasB,biasEOS`. Scalar projection/FFN multipliers are in [-1,1], positionScale in [0,1], biases in [-2,2]. These supplied candidate fields/bounds are recorded for reconciliation, not asserted as an implemented public contract.

Every norm uses gamma=(1,1), beta=(0,0), epsilon=1/4. In layer l, WQ=q_l I, WK=k_l I, WV=v_l I, WO=o_l I. Q/K/V and WO have no bias. FFN W1 is `[[1,0,0],[0,1,0]]`; W2 is `[[f_l,0],[0,f_l],[0,0]]`; both bias vectors are zero. The third hidden coordinate is genuinely computed. ReLU is applied before W2. In particular the FFN is not f times the entire normalized vector when one coordinate is negative.

The fixed row-feature readout matrix is `U=[[1,0,0],[0,1,0]]`, plus the three supplied biases. Even zero-weight products remain part of the actual chosen graph if the readout promises explicit two-product arithmetic.

`observed IDs -> E lookup -> add P once -> X -> block1 -> Y1 -> block2 -> Y2 -> U/bias logits -> class softmax -> next-ID prediction from last row`.

Each block is `N1=LN(input); Q/K/V=N1 projections; scores=Q K^T/sqrt(2); allowed[i,j]=(j<=i); A=stableSoftmax(scores,allowed); O=(A V) WO; R=input+O; N2=LN(R); F=ReLU(N2 W1+b1) W2+b2; output=R+F`.

There is no final extra norm, dropout, weight tying, optimizer, training step, target loss or FD claim in this candidate. A selected last-row ID is a prediction at the next logical slot, not an observed third input row. Any actual append/stop/reverse-decoder wrapper must be explicit before the graph claims those operations happened. The displayed diagram must say that these are hand-set, untrained toy parameters and exactly this positional/block variant.

## Complete manual default chain: exact-real expressions only

Defaults are repeated a, positionScale=1/2; q1=k1=v1=1, o1=f1=1/2; q2=v2=1, k2=1/2, o2=f2=1/4; all readout biases zero. All fractions are dyadic inputs. Square roots/exponentials below denote **formal real values**, not fabricated native decimal outputs or binary64 fixture words.

Define phi(d)=d/sqrt(d²+1). For any row (x,y), d=x-y, mean=(x+y)/2, centered=(d/2,-d/2), population variance=d²/4, sqrt input=(d²+1)/4, denominator=sqrt((d²+1)/4). Thus the real LN output is (phi(d),-phi(d)). This algebraic simplification is for the paper; an executable replay must retain the actual centered-square operation order.

### Lookup, position and first normalization

E lookups both return (1,0). Addition gives X0=(1,0), X1=(1,1/2).

- Token0: mean=1/2, centered=(1/2,-1/2), squares=(1/4,1/4), variance=1/4, sqrt input=1/2, denominator=sqrt(1/2), output=(u,-u), u=1/sqrt(2).
- Token1: mean=3/4, centered=(1/4,-1/4), squares=(1/16,1/16), variance=1/16, sqrt input=5/16, denominator=sqrt(5)/4, output=(v,-v), v=1/sqrt(5).

Here 0<v<u<1. The source's sqrt(1/2) then divide is not to be replaced by a supposed identical binary64 `1/sqrt(2)` evaluation.

### Layer1 attention and first residual

Q1=K1=V1 have rows (u,-u),(v,-v). The full raw dot matrix is `[[2u²,2uv],[2uv,2v²]]`, and the full scaled matrix is

`S1=[[1/sqrt(2),1/sqrt(5)],[1/sqrt(5),sqrt(2)/5]]`.

The upper-right score is computed but forbidden. The mask is `[[true,false],[true,true]]`, derived from indices, not supplied as unexplained fixture data. Row0 maximum is S1[0,0], shifted terms are (exp(0),0)=(1,0), denominator1, probabilities(1,0).

For row1, maximum is S1[1,0], since 1/sqrt(5)>sqrt(2)/5. Let

`e1=exp(sqrt(2)/5 - 1/sqrt(5))`, `a1=1/(1+e1)`, `b1=e1/(1+e1)`, `w=a1*u+b1*v`.

These are stable max-shift terms (1,e1), not exponentials of unshifted scores. The real attention rows are (1,0) and (a1,b1), with 0<e1<1 and v<w<u. The head outputs are (u,-u),(w,-w). Projection WO=I/2 gives O1 rows (u/2,-u/2),(w/2,-w/2).

The first residual rows are

`R10=(1+u/2,-u/2)`, `R11=(1+w/2,1/2-w/2)`.

Their differences are h0=1+u and h1=1/2+w. Their means are 1/2 and3/4. The second norm has centered rows (h_i/2,-h_i/2), variance h_i²/4, exact sqrt inputs (h_i²+1)/4, denominators sqrt((h_i²+1)/4), and outputs (r_i,-r_i), where r_i=phi(h_i).

### Layer1 FFN and second residual

For each token, the three hidden preactivations are (r_i,-r_i,0), ReLU outputs (r_i,0,0), and W2 contractions are (r_i/2,0). All zero products, hidden coordinate2, bias additions and running sums belong to the actual primitive computation.

`Y10=(1+(u+r0)/2,-u/2)`;

`Y11=(1+(w+r1)/2,1/2-w/2)`.

Define d0=1+u+r0/2 and d1=1/2+w+r1/2, their actual formal feature differences. Since h0>h1>0 and phi is strictly increasing, d0>d1>0. This Y1, without a class projection or token conversion, is the input to block2.

### Layer2 first norm, projections, attention and first residual

The two row means are (1+r0/2)/2 and (3/2+r1/2)/2. Centered rows are (d_i/2,-d_i/2), variances d_i²/4, exact sqrt inputs (d_i²+1)/4, denominators sqrt((d_i²+1)/4). Write m_i=phi(d_i); the norm outputs are (m_i,-m_i), with 0<m1<m0<1.

Q2=V2 rows are (m_i,-m_i); K2 rows are (m_i/2,-m_i/2). Raw dot matrix entries are m_i*m_j. Therefore

`S2=[[m0²/sqrt(2),m0*m1/sqrt(2)],[m1*m0/sqrt(2),m1²/sqrt(2)]]`.

Again compute every score and apply the same index-derived causal mask. Row0 probabilities are (1,0). Row1 maximum is m1*m0/sqrt(2). Define

`e2=exp((m1²-m1*m0)/sqrt(2))`, `a2=1/(1+e2)`, `b2=e2/(1+e2)`, `z=a2*m0+b2*m1`.

Row1 shifted terms are (1,e2); 0<e2<1 and m1<z<m0. Write c0=m0 and c1=z. The head outputs are (c_i,-c_i), and WO=I/4 produces (c_i/4,-c_i/4). Thus

`R2_i=Y1_i+(c_i/4,-c_i/4)`.

Set k_i=d_i+c_i/2, the feature difference of R2_i. Its mean is unchanged from Y1_i; centered coordinates are (k_i/2,-k_i/2), variance k_i²/4, sqrt input (k_i²+1)/4, denominator sqrt((k_i²+1)/4). Its second norm output is (n_i,-n_i), n_i=phi(k_i)>0.

### Layer2 FFN, final residual and readout

Hidden preactivations are (n_i,-n_i,0), hidden activations (n_i,0,0), and FFN outputs (n_i/4,0). The final feature rows are (x_i,y_i), where

`x0=1+(u+r0)/2+m0/4+n0/4`, `y0=-u/2-m0/4`;

`x1=1+(w+r1)/2+z/4+n1/4`, `y1=1/2-w/2-z/4`.

This closes both actual residuals in both blocks. The feature differences are

`x_i-y_i=k_i+n_i/4>0`.

Both x_i>1, while y0<0 and y1<1/2. The default readout logits at each position are exactly (x_i,y_i,0) in real arithmetic; the EOS logit is zero because of the declared zero readout column and zero bias, not because EOS has been masked out.

Let `g_i=exp(y_i-x_i)`, `j_i=exp(-x_i)`, `Z_i=1+g_i+j_i`. The exact stable class distribution is

`P_i=(1/Z_i,g_i/Z_i,j_i/Z_i)`.

The actual ordered denominator would accumulate from zero through the three terms. All three classes participate. The formal winner is a/ID97 at both rows because x_i>y_i and x_i>0. The next prediction uses row1; row0's prediction never replaces its observed next input a. These real inequalities are not a word-level certificate for an unexecuted producer.

## Explicit o=f=0 hand case: every block still computes

Set **o1=f1=o2=f2=+0**, keeping every other default, including repeated a, position1/2, q1=k1=v1=q2=v2=1 and k2=1/2. Do not short-circuit either block when an output multiplier is zero.

1. Lookup/add position and layer1 first norm are exactly the X/u/v case above. Q/K/V and all full S1 cells still compute. Row0 still has (1,0); row1 still uses e1,a1,b1,w. Head outputs are still (u,-u),(w,-w), including the nontrivial row1 mixture.
2. WO=0 has all its matrix products and running additions performed, yielding real O1=(0,0) at both positions. R1=X. Its second norm is recomputed independently: sqrt inputs 1/2 and5/16; norm outputs (u,-u),(v,-v).
3. FFN hidden preactivations are (u,-u,0),(v,-v,0); hidden activations (u,0,0),(v,0,0). W2=0 still contracts all three hidden coordinates and adds its biases. F1=(0,0) and Y1=X.
4. Block2 first norm is a fresh call on that actual Y1, again producing formal (u,-u),(v,-v). Its Q/V are those rows, K is their half. Every raw score is computed, giving the full scaled matrix

   `S20=[[1/(2sqrt(2)),1/(2sqrt(5))],[1/(2sqrt(5)),sqrt(2)/10]]`.

   With the same causal mask, define `e20=exp(sqrt(2)/10-1/(2sqrt(5)))`, `a20=1/(1+e20)`, `b20=e20/(1+e20)`, `w20=a20*u+b20*v`. The head outputs are (u,-u),(w20,-w20). This is a distinct exponential occurrence even though its formal exponent is half the earlier exponent; do not substitute sqrt(e1).
5. Its zero WO products/running sums give O2=(0,0), hence R2=X. The second norm is again independently computed with sqrt inputs 1/2 and5/16, outputs (u,-u),(v,-v). The three hidden coordinates and zero W2 contractions are computed as above, so F2=(0,0) and Y2=X.
6. Readout logits are (1,0,0) for token0 and (1,1/2,0) for token1. Their stable distributions are

   `(1,e^-1,e^-1)/(1+2e^-1)` and `(1,e^(-1/2),e^-1)/(1+e^(-1/2)+e^-1)`.

   The two e^-1 terms in row0 are separate actual class exponentials, not one shared leaf. Both logit winners are97. No EOS stop occurs, and there is no observed third row.

The zero branch output does not mean the attention or FFN was not computed. In binary64, a negative value multiplied by +0 can create -0 before a running addition yields +0. The real zero notation above does not authorize replacing those operations, changing signed-zero words, or claiming a captured native value.

## Minimum correct helper, trace and public-graph boundaries

The feature helper is Part15-only. Its accepted shape is `[1,T,2]` with B/T/D names and T=1..3; IV-59's public wrapper remains T=2 and three classes. It accepts actual features, plus the exact five scalar multipliers, and composes existing p07/p06 primitives. Embedding/readout vocabulary width is outside that helper. It should not become a generic Transformer framework, a new shared-platform API, an old forwardTiny overload or an IV-66 implementation.

A trusted adapter may construct the existing internal head/FFN configurations from already validated captured data. `projectHeads` is not a substitute for the new raw trust-boundary guard, and raw `headState`/`ffnState` UI ranges are not validators for arbitrary derived features. Capture raw own-data operands once, validate that captured data, then calculate from it. Exact malformed-input precedence, prototypes/accessors/symbol rejection and domain checks must be signed; the old tiny guard's per-field finite/domain order is not automatically an all-fields-finite-first policy.

Each block needs a distinct namespace for tensor IDs, step IDs, aliases, norm prefixes, projection/attention tensors and FFN records. Otherwise old names such as X/Y/F/W1 collide in a single end-to-end trace. Retain actual residual operands/results: `sameShapeAdd` does not itself emit their trace steps. The attention `joinHeads` Y must be labeled as the attention branch before the block's first residual; it is not the full decoder output.

Use `[B,T,D]` for both residuals, `[B,H,Query,Key]` for attention scores/allowed/weights, and `[B,H,Query,Dv]` for head outputs. Any display that suppresses the singleton batch axis must explicitly say so. The per-position norm must not report invented batch/token statistics. Fixed B=1 is a real singleton axis, not evidence of tested multi-batch behavior.

The trusted once-capture trace adapter must detach actual operands/results, preserve all elementary call sites, and feed one authoritative numerical result to the graph/table/equations/inspector/accessibility text. Reconstructing an argument from immutable operands is not physical capture of the Math call. The selected step changes a view, not the graph's input or a saved frame. Typed-array storage must be copied before snapshots; metadata/copies cannot be accepted merely because their numerical values seem plausible. Review the actual final trace against the existing capacity; no schema, trace inventory or count is guessed here.

## Independent native-leaf and exact-primitive authority for this family

There are two distinct statements to establish later:

- **Formal real mathematics:** the expressions and inequalities above.
- **Actual producer arithmetic conditional on admitted leaves:** binary64 raw words, each independently admitted sqrt/exp result at its reconstructed actual binary64 argument, exact RN-even primitive replay, then whole public-record binding.

Neither is a claim that Math.sqrt/Math.exp or Python's backend produced any particular word today. Cross-language bit equality is not assumed. Each producer's complete actual graph must be verified independently before comparison. No producer/canonical import, source parser, AST-derived graph or task-function reuse may manufacture the independent expectation.

### Elementary occurrences, not just distinct arguments

For each actual block call, preserve the source call order: first norm sqrt for each token; one `sqrt(Dk)` in `attendHeads`; allowed-key exp calls in ascending query/key order; second norm sqrt for each token. At IV-59's T=2, the attention exp sites are (query0,key0), (query1,key0), (query1,key1). The forbidden (0,1) cell has its score computed but **no exp call**. Native sqrt(Dk) occurs anew in block2 even though Dk remains2.

Every norm call has its own sqrt occurrence, including repeated inputs in the zero-output case. Every allowed maximum contributes its own exp(0); these must not be deduplicated across rows/blocks. The class-softmax sites are one exp per actual position/class, including the two equal e^-1 arguments in the zero case and the zero-weight EOS readout column. With the current stableSoftmax-based head there are no log/sin/cos calls. Any future switch to old `directDistribution`, RoPE, NLL or sampling changes that closure and needs reconciliation first.

In old `stableSoftmax`, the exp argument is the immutable logit minus its allowed maximum. `attendHeads` subsequently subtracts those same immutable operands again for the trace's shifted value. An independent new-family adapter can reconstruct the exact RN subtraction word from those operands and bind the repeated trace subtraction to it. This proves a source-level conditional witness relation; it is **not hardware attestation**, instrumentation of the exp boundary, or proof that arbitrary producer code actually invoked a native call. Do not invent a masked shifted argument or exponentiate a forbidden cell to fill a rectangular witness table.

### Readonly generic mechanisms and new references

`oracle/p13/generalization_authority.py` offers independently implemented `fraction`, `rn`, `primitive`, `word`, `negative`, `bit_exact` and generic operand machinery. Its integer/Fraction RN path handles ties, gradual underflow, overflow and signed zero without native arithmetic computing the rounded answer. Only these generic adapters are potential readonly reuse. Its task-specific dataset/training/V3 functions are irrelevant; `SignedGraph.relu` explicitly rejects zero and cannot be reused unchanged for this toy's actual zero third coordinate. New-family ReLU must implement the chosen max(+0,x) tie behavior, including -0 -> +0.

For sqrt the owner now proposes an independent **integer-isqrt enclosure at 256 fractional bits**, not Decimal sqrt. For positive exact binary64 input a=N/D, let K=floor(sqrt(floor((N*2^512)/D))). Then K=floor(2^256*sqrt(a)), so

`K/2^256 <= sqrt(a) < (K+1)/2^256`.

All quantities can be represented as integers/Fractions; equality of the lower square can identify an exact root. Apply generic exact RN to outward endpoints and require a single isolated binary64 reference word; if not isolated, return inconclusive rather than guessing. Here sqrt inputs include fixed2 and actual variance+1/4; the latter must be reconstructed by the actual primitive sequence. The algebraically simplified paper sqrt arguments are not substituted for that sequence. This is a proposed reference construction, not an executed enclosure.

For exp the readonly IV-57 `_pydecimal` RN120 + neighboring-decimal pattern is suitable in principle: exact `Decimal.from_float` conversion, RN120 exp, outward context neighbors converted to exact rational endpoints, then exact generic RN isolation. Existing `reference_interval('exp',...)` is chapter-scoped to [-28,0] and treats zero specially. It is not a ready-made IV-59 authority: the owner must either prove every permitted actual new-family argument lies in that scope, or explicitly adopt a new bounded exp resolver. Formal normalization bounds suggest the default is comfortably in range; actual RN/leaf admission bounds must establish the permitted domain independently rather than assume a real-arithmetic inequality is an actual-word bound.

An owner-adopted per-call admissibility rule must be fixed before witness checks. IV-57's four ordered-word-step cap is a precedent, not an automatically inherited sqrt/exp budget or a whole-output tolerance. Bind occurrence ID, kind and reconstructed argument WORD first; independently isolate its real-function RN reference; admit the supplied finite output only under the adopted rule. Require exp(±0) to have exact positive-one output. The chosen sqrt inputs are positive, so negative/zero/nonfinite witnesses must be rejected as appropriate. No late widening after seeing a producer result.

### WORD, VALUE, signed zero, copies and guards

Arithmetic raw values (position/scales/biases), matrix constants used as floats, operands, results, admitted native arguments/results and every public copy/alias are WORD roles. Token IDs, indices, dimensions and selector/count roles are VALUE roles, subject to actual numeric/integer validation; booleans are not numbers. Literal strings/axis metadata/provenance/order are bound exactly once the owner adopts them. JSON integer spelling of zero cannot erase a floating WORD role's sign requirement.

Preserve signed zero through lookup, matrix packing, indexed copies, multiplications, primitive cancellation, residuals and readout copies. Explicit +0 accumulator initialization, max(+0,x), and exact greater-than selection have their own semantics. Do not bind a float result merely with numerical ==, and do not use an ordinary JSON serialization that silently erases -0 as evidence of its original word. The final owner capture/encoding boundary must make the word claim representable without inventing a new public format in this paper.

Both sides of every primitive, unary choice, copy and native leaf need finite/domain guards. A certificate cannot repair an invalid raw state or validate a plausible public output without rebuilding its operands. Snapshot detachment, trace/tensor copies, complete literal metadata and actual alias order need whole-record binding. Unavailable results must have only the adopted failure record, not a partial fabricated graph. JS prototype/descriptor/accessor/symbol behavior is not representable by a Python JSON dict; those remain explicit source/test obligations for the owner.

## Alternatives and narrow decisions still needed

1. **Working choice: dyadic absolute position table plus Part15 feature block.** It reuses actual p06/p07 primitives, explains repeated token features, and keeps native authority to sqrt/exp. It differs from IV-43's RoPE toy and must say so. The diagram must show addition before both blocks, not a rotary stage or position addition inside each block. Its standalone three-class head is separate from any later capstone five-class wrapper.
2. **Feasible alternative: Part15 feature block with explicit per-layer RoPE.** This could preserve more of the IV-43 positional story and still solve the feature-input limitation. It adds separate Q/K rotation occurrences, native sin/cos arguments/results and an independent reference policy; it does not make two old ID-based forwards valid. It is not the owner's current bounded candidate and would require a fresh signature/authority reconciliation.

The owner still needs to adopt the exact helper/public signature and raw failure precedence, trace/tensor namespace and metadata, capture/word encoding, elementary admissibility limits, finite intermediate policy and source closure. The supplied raw ordering/bounds and T=1..3 helper extent are working constraints, not signed implementation evidence. No UI parameter groups, field counts beyond the supplied candidate, oracle/test totals, pass counts or finalized reports are invented here.

IV-59 has **no V3 requirement for this forward-only anatomy**, because it makes no differentiated loss or gradient claim. This is not a Part XV-wide exemption. If a later lesson adds even a readout-only score/loss sensitivity diagnostic, it needs its own prior derivative/numerical proof, complete actual endpoint binding and gate. No fake finite difference, optimizer or training trajectory belongs in this chapter.

## Downstream semantic constraints, without implementing later chapters

- IV-60 must distinguish query source from key/value source and support Tq!=Tk. The reusable self-attention block's single T does not become cross-attention by relabeling its two axes. Derive masks from actual origin/position semantics rather than carrying j<=i into a foreign source without justification.
- IV-61 must preserve a real query-head→KV-head map, Hq divisibility and exact cache storage. A shared K/V projection is not an independently projected query head. H=1 here proves no GQA behavior.
- IV-62 must compute router scores, dispatch, each selected expert and combination with explicit tie/capacity/lost-token policy. Replacing the dense FFN cannot silently change residual ownership or invent inactive expert outputs.
- IV-63 must declare quantizer rounding, clipping/saturation, zero points and scale axes, then compare reconstructed outputs independently. Existing binary64 RN witness discipline is not evidence about a future integer quantizer's error.
- IV-64 may expose analytical work/storage estimates; measurements remain UNRUN and cannot be synthesized from formulas or called speedups. Distinguish logical output tokens from rows actually computed.
- IV-65 needs a disclosed test set, explicit leakage conditions and limited toy reliability claims. Neither the default winner nor the hand-set embeddings are learned knowledge or evaluation evidence.
- IV-66 must wrap actual BPE/observed-prefix features around the same real block computation. The narrowed T=1..3 feature helper supports that future scope; the capstone may explicitly supply E5/head5 outside it. Do not retokenize intermediate features, swap in the old one-block graph, fabricate a final consumed tail, or claim today that capstone integration/offline behavior has run.

## Bounded stop and handoff

Only `documentation/parts/p15/A_FIRST_PREPARATION.md` was written. All source/math above is preparatory and conditional on owner adoption; no shared/protected changes are requested to make the feature boundary work. Native notices are bounded and no nested agents were created. Role J stops here without waiting, further exploration or implementation.

**FIRST PREPARATION COMPLETE — UNVALIDATED — OWNER ADOPTION/VALIDATION REQUIRED.**

All checks remain **UNRUN**. The material risk is unadopted numerical/public/capture contracts and entirely deferred runtime validation; this paper supplies neither a frozen contract nor a runtime verdict.

Selection clarification for the working head: rank the actual computed logits, with exact ties selecting the lowest public token ID. The fixed order [97,98,512] is increasing, so a strict-greater scan retaining the earliest class implements that rule here. Stored or printed probabilities are never the ranking input. No sampling, implicit append or EOS stopping is inferred from this selection.
