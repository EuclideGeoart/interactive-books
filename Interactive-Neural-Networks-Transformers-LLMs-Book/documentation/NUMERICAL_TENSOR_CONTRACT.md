# Book IV — Numerical, tensor, shape and trace contract (M0 candidate)

**Status: proposed. Freeze before M1 writes mathematical kernels.** Applies to Python/NumPy, TypeScript/browser, fixtures, formulas, tables, SVGs and accessible output. No component may secretly adjust these conventions.

## 1. Orientation and named axes

Book II and Book III use mathematical **column vectors**. Preserve them for single-sample derivations: `x:[D,1]`, `W:[H,D]`, `b:[H,1]`, `z=Wx+b:[H,1]`. A flat JS vector is storage for a column; shape remains logically `[D,1]`.

To batch, make an **explicit conversion** to row samples: `X:[B,D]`, `W_row = transpose(W_col):[D,H]`, `b_row:[H]`, `Z = X @ W_row + broadcast_b:[B,H]`. Bias broadcasting is allowed **only when named by an operation** (`broadcast_bias` with source/destination shapes), never as silent NumPy/JS accident.

Transformer convention is feature-last: `X:[B,T,D]`, `W_Q:[D,Dk]`, `W_K:[D,Dk]`, `W_V:[D,Dv]`, `Q,K:[B,T,Dk]`, `V:[B,T,Dv]`. One-head scores and output are

`S = matmul(Q, transpose_last_two(K)) / sqrt(Dk) : [B,Tq,Tk]`,

`P = row_softmax(mask(S)) : [B,Tq,Tk]`,

`O = matmul(P,V) : [B,Tq,Dv]`.

Self-attention has `Tq=Tk=T`; cross-attention can have unequal lengths and separate query versus key/value provenance. The `W_Q` above is **row-feature storage**, not the same orientation as a mathematical column `W_col`; the transpose relation must be recorded.

Multi-head convention: `Q,K:[B,H,T,Dk]`, `V:[B,H,T,Dv]`, `S,P:[B,H,Tq,Tk]`, `O_heads:[B,H,Tq,Dv]`; move/concatenate to `[B,Tq,H*Dv]` with a declared permutation before `W_O:[H*Dv,D]`. For GQA define `Hq`, `Hkv` and an explicit query-head→K/V-head mapping; no arbitrary implicit repeat.

**Named axes**: `B` batch, `T` sequence, `Tq` queries, `Tk` keys, `D` features, `H` heads, `Dk` head query/key width, `Dv` head value width, `O` output width, `Vocab` vocabulary size. A tensor record must include `dtype`, axis names, dimensions, provenance, values and display precision. No implicit transpose/reshape/flatten/reduction/broadcast. Restrict foundation tensors to nonempty dense rectangular shapes, finite real scalar inputs, explicit upper bounds and IEEE 754 binary64 arithmetic; reject unsupported sizes and ragged/sparse/NaN/∞ inputs.

## 2. Numeric authority and invalid outcomes

- Distinguish *mathematical exactness* from binary64 evaluated values, display rounding, tolerances and visualization. A formatted value never feeds subsequent computation.
- Part numerical code is pure, deterministic for fixed inputs, with explicit operation order. TS and Python follow agreed loop/contraction order where exact replay comparison is required. NumPy BLAS reorderings may differ in low bits; a scientifically reasoned bound is required when order differs.
- Use finite checks on inputs **and intermediates**. Underflow/rounding/saturation may be representable results with explicit explanation, while undefined denominators, shape errors, nonfinite arithmetic, unsupported sizes and invalid mask rows return typed unavailable/error states with reasons.
- Stable sigmoid and log-sum-exp/softmax; do not exponentiate raw +1000 logits. Log-softmax/NLL should use `logsumexp - target_logit`, not `log(softmax probability)` where it underflows.
- For ReLU, `relu(0)=0` and **chosen backpropagation subgradient at 0 is 0**; communicate that there is no unique derivative there. Central-difference gradient checks exclude kinks and perturbations crossing them. Sigmoid derivative can be computed from stable output but saturated tails must be disclosed.
- For LayerNorm, specify **feature-axis** statistics, population variance `mean((x-mu)^2)`, `sqrt(variance+epsilon)`, epsilon positive and learned gamma/beta shape `[D]`. RMSNorm omits mean subtraction and uses `sqrt(mean(x^2)+epsilon)`; never conflate them.
- A mask is `allowed:boolean` with `true` meaning the key is allowed; causal mode allows `key_index <= query_position` (accounting for offsets during cached decoding). Compose masks with logical AND. Masked probabilities are **exact zero by algorithmic contract**. Softmax max-shift and denominator cover allowed keys only. An entirely masked row returns `Unavailable(FULLY_MASKED_ROW)`, not NaN, uniform fake weights or silent unmasking.
- Deterministic tie-breaking: lowest index for argmax where declared; sorting/Top-k/Top-p uses descending score then ascending token ID; nucleus accumulation includes the first token crossing p; require one valid candidate. Sampling uses an explicit recorded uniform stream/seed. The Book III 32-bit LCG is a reusable deterministic *teaching* choice, not a cryptographic or NumPy-PCG equivalence guarantee.
- Tokenization: byte-level UTF-8 round-trip is exact for valid Unicode strings without implicit normalization. Special tokens live in reserved IDs and do not collide with byte tokens. BPE tie-breaking, vocabulary order and decoder behavior are fixed and visible.

## 3. Single numerical record / trace

Suggested semantic types (illustrative, not prematurely frozen TypeScript API):

`TensorRecord = {id, shape:[positive integers], axes:[names], dtype:'float64'|'int32'|'bool', values:JSON-plain-data, provenance:{kind,sourceId,seed?}, status}`.

`StepRecord = {index, operationId, kind, inputTensorIds, outputTensorIds, consumedAxes, producedAxes, equationTemplate, contributions?, explanation, priorStateHash}`.

`NumericalResult = {status:'defined', tensors, steps, outputs} | {status:'unavailable', code, reason, offendingOperationId}`.

Trace frames are deep **detached frozen JSON-compatible** snapshots; Preact selection changes frame index, not history. Typed arrays (which cannot be safely `Object.freeze`d as Book III requires) must be copied into ordinary arrays before building snapshots. For M1 bounds are intentionally small, with no opaque “huge matrix” fallback. One derived record drives equation, editable controls, table, diagram, inspector, exact values and announced prose; source line references attach to genuine computation, not explanatory fiction. Editing seeks/forks from the visible state and ends replay. The visible selected frame, aria explanation and full-precision inspector must agree.

## 4. Numerical reference A — IV-08

Model (all rational binary-exact at the chosen test point): single input `x=2`; two affine layers with one ReLU hidden neuron:

`z1=w1*x+b1`, `a1=relu(z1)`, `ŷ=w2*a1+b2`, `L=(ŷ-y)^2/2` with `y=1`. Initial `w1=1`, `b1=0`, `w2=-1/2`, `b2=1/4`, learning rate `eta=1/8`. There is **no hidden batch averaging**; this is one sample.

Exact forward: `z1=2`, `a1=2`, `ŷ=-3/4`, error `ŷ-y=-7/4`, `L=49/32`.

At this differentiable point: `∂L/∂ŷ=-7/4`; `∂L/∂w2=-7/2`; `∂L/∂b2=-7/4`; `∂L/∂a1=7/8`; `∂L/∂z1=7/8`; `∂L/∂w1=7/4`; `∂L/∂b1=7/8`.

After one simultaneous SGD step, in frozen parameter order `w1,b1,w2,b2`: `w1'=25/32`, `b1'=-7/64`, `w2'=-1/16`, `b2'=15/32`. Recomputed `z1'=93/64`, `ŷ'=387/1024`, `L'=405769/2097152` (≈0.19348573684692383). Exact rational and independently analytic fixtures; finite differences at differentiable perturbations provide separate V3 checks.

**Required invalid/edge cases:** ReLU inactive region zero gradient to first layer but nonzero output gradients; z1=0 explicit selected derivative 0 and gradient checker reports nondifferentiability; mismatched target dimensions; 0, negative, huge/nonfinite learning rates; overflow; changing a parameter during replay; learning rate too large causing increased loss. A decrease at the canonical point is not a general monotonicity guarantee. `IV08_REFERENCE_CONTRACT.md` is the standalone implementation checklist.

## 5. Numerical reference B — IV-25

Toy numerical reference: `B=1,T=3,D=2,Dk=Dv=2`, `X=[[1,0],[0,1],[1,1]]`, `W_Q=W_K=W_V=identity(2)`. Causal allowed mask `j<=i`. The unmasked score matrix is `X Xᵀ / sqrt(2)`; first row allowed only the first key. The post-mask, post-softmax reference probabilities are approximately:

`P[0]=[1,0,0]`

`P[1]=[0.33023845,0.66976155,0]`

`P[2]=[0.24825508,0.24825508,0.50348984]`

and outputs `O[0]=[1,0]`, `O[1]=[0.33023845,0.66976155]`, `O[2]=[0.75174492,0.75174492]`. Derive expectations independently from the explicit exponential ratios and weighted sums, not by calling the implementation under test; fixture tolerances must be justified for binary64.

Additional fixtures MUST use nonidentity, nonsymmetric projection matrices to catch transpose swaps, both B>1 and T variation, extreme row logits/translation invariance, mask permutations, padding+causal intersection, exact zeros and all-masked rejection. Freeze this semantic contract **before** dependent Part VI/VII implementation. `IV25_REFERENCE_CONTRACT.md` expands the invariants.

## 6. Reference, parity and tolerances

V0 tensor dimensions/axes/mask state; V1 independently hand-worked rational/analytic fixture; V2 independent Fraction/Decimal/alternative matrix oracle; V3 central finite differences at smooth points; V4 external library/framework checks *after* mechanism established; V5 NumPy↔TypeScript parity; V6 real browser/state/trace/accessible integrity. Use exact comparison for integer/mask/rational fixtures and documented absolute+relative tolerances for transcendental binary64; tolerance never widens merely because a test fails. All source/frozen reference footprints and evidence are owner-controlled.
