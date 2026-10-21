# Part V packet B — weighted-value Python handoff

Status: SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED.

## Ownership and entry points

Only these four NEW files were written by B, with absolute paths and sandbox escalation in the authorized Book IV development checkout:

- `code/python/p05/value_reference.py`
- `code/python/p05/iv25.py`
- `code/python/p05/iv26.py`
- `documentation/parts/p05/B_VALUE_PYTHON_NOTES.md`

`attention_reference.py` and every prior chapter, TS/MDX/test/oracle/fixture/shared/manifest file remain read-only to B. No Git mutation, commit, nested spawn, resume or delegation. Nested agents: **0**. Heavy operations and numerical executions: **0**. The stdlib Python used for file authoring only read/wrote source text; it never imported lesson code or NumPy.

Public entry points are `derive_iv25(state)`, `derive_iv26(state)`, and `mix_values(s, projection, normalized, trace)`. Frozen `MappingProxyType` defaults preserve all 33 ATTENTION_DEFAULTS fields: IV25 retains causal mode 1; IV26 changes only mode to 0. Each chapter imports the existing helper and new value helper directly. Each CLI reuses `run`: no argument selects defaults, one complete JSON object replaces the state, and `-` reads stdin. JSON serialization uses the inherited finite-only path. Keep the two helpers beside either chapter program.

## Actual computation and exact records

Both chapter wrappers run the same validation -> projection -> score -> normalize -> mix chain. There is no Python-only numerical authority, hardcoded result, hidden averaging, mask shortcut, BLAS, matmul or vectorized reduction. Validation of all active and inactive fields, key-only masking shared across batches, and whole-result FULLY_MASKED_ROW behavior come from the existing helper unchanged. The mix stage is reached only after every probability row is available; no partial result is returned for an invalid state.

`mix_values` allocates an actual NumPy float64 array O[B,T,Dv]. Loops run ascending batch b, query i, value feature f, then key j. Array entries are extracted as Python floats. Starting from Python float 0.0, each actual p_j*v_j product is finite-checked before adding it to the finite-checked sequential running sum. Forbidden keys still execute 0*V, including signed value coordinates. No other axis is reduced. Dk and Dv can differ, batches stay separate, T=1 uses its single key, and every retained query gets an output.

Each step is `mix_b_i_f`. Input insertion order is b,i,f,p0,v0,p1,v1,... for active keys only. Output insertion order is all product0..product(T-1), then all running0..running(T-1), then value. Alias insertion order is o000,... in actual b,i,f order. The shared trace validates and detaches all scalar operands/outputs. No step.state, inactive aliases, rounded intermediates or resumable numerical state is introduced.

Full public output order is B,T,Dk,Dv, all projection aliases, score aliases, p aliases, o aliases, then ALL flattened trace outputs in step order. Existing setup/projection/score/normalization steps retain their prior order, followed by mix steps. Tensor order is X,WQ,WK,WV,Q,K,V,raw,scores,allowed,logits,probabilities,O. O is last, shape [B,T,Dv], axes B,Query,Dv, dtype float64, precision 8, with detached row-major scalar values. Existing mask booleans and other metadata are inherited unchanged.

## Source comparison and owner tensor-assembly correction

Read the complete AGENTS.md, p05b.md, relevant p05a.md contract, exact plan entries IV25/26, master directive, IV25_REFERENCE_CONTRACT.md, NUMERICAL_TENSOR_CONTRACT.md and OWNER_DERIVATIONS.md. After independent weighted implementation, read A's actual `model/weighted.ts`, `iv25.ts`, `iv26.ts` and complete `attention.ts`. Aligned mix step labels, equation/explanation text, finite-operation labels, tensor provenance, key order, axes, precision and scalar contraction order with A's source. A routes IV26 through deriveIV25; both explicit Python chapter chains consume the same helpers and return the same records for the same full state. This comparison is source inspection, not measured language parity or independent oracle validation.

An owner follow-up described Python score/normalize as cumulative and requested concatenating only normalized and mixed tensors. A direct reread of THIS authorized checkout instead shows `attention_reference.py` project returns its 7 tensors, score constructs only raw/scores at lines 199–201, and normalize constructs only allowed/logits/probabilities at lines 278–282. Its aliases are likewise stage-local. Existing iv24.py explicitly concatenates those three stages. Accordingly both new wrappers retain projection + score + normalize + mix: 7+2+3+1 = 13 unique tensor IDs. Normalized + mixed alone would omit nine required tensors and yield only four. No helper or prior wrapper was changed. If the owner deliberately changes the helper to cumulative returns later, adjust these new callers with that contract change rather than removing required tensors against the current source.

## Manual mathematics, without execution

For identity defaults put a=1/sqrt(2), r=exp(a). Causal probability rows are (1,0,0), (1/(1+r),r/(1+r),0), (1/(2+r),1/(2+r),r/(2+r)). V rows are (1,0),(0,1),(1,1).

For query 0, feature 0 products are 1*1,0*0,0*1; running sums are 1,1,1. Feature 1 products are 1*0,0*1,0*1; running sums are 0,0,0. For query 1, feature 0 products are 1/(1+r),0,0; feature 1 products are 0,r/(1+r),0. For query 2, feature 0 products are 1/(2+r),0,r/(2+r); running sums are 1/(2+r),1/(2+r),(1+r)/(2+r). Feature 1 products are 0,1/(2+r),r/(2+r); running sums are 0,1/(2+r),(1+r)/(2+r). Thus O rows are (1,0), (1/(1+r),r/(1+r)), ((1+r)/(2+r),(1+r)/(2+r)). These are exact real expressions, not asserted binary64 bit patterns or executed results.

For the owner's nonsymmetric projections, V=(1,-1),(2,0),(3,-1). Causal query 0 returns (1,-1). Query 1 has probabilities (r,1,0)/(r+1): first-feature contributions r/(r+1),2/(r+1),0 and second-feature contributions -r/(r+1),0,0. Its output is ((r+2)/(r+1),-r/(r+1)). Query 2 has probabilities (r^2,1,r^3)/Z, Z=1+r^2+r^3. Products for feature 0 are r^2/Z,2/Z,3r^3/Z; for feature 1 they are -r^2/Z,0,-r^3/Z. The output is ((r^2+2+3r^3)/Z,-(r^2+r^3)/Z). Signed outputs are compatible with nonnegative normalized probabilities.

For IV26 default bidirectional query 0, P=(r,1,r)/(1+2r). Feature 0 products are r/(1+2r),0,r/(1+2r), giving 2r/(1+2r). Feature 1 products are 0,1/(1+2r),r/(1+2r), giving (1+r)/(1+2r). This differs from causal (1,0) with identical projections.

Changing to padding-only with valid2=0 recomputes probabilities from surviving keys, rather than zeroing an already normalized probability. Query 2 has allowed logits a,a; maximum a; shifted values 0,0; terms 1,1,0; denominator ((0+1)+1)+0=2; P=(1/2,1/2,0). Its feature 0 products 1/2,0,0 accumulate 1/2,1/2,1/2; feature 1 products 0,1/2,0 accumulate 0,1/2,1/2. Output is (1/2,1/2), and the last query remains. Other output rows become (r,1)/(1+r) and (1,r)/(1+r). Intersecting this padding mask with causal changes query 0 to (1,0). Causal+valid0=0 makes query 0 unavailable for the entire derivation. A valid zero vector still participates in normalization and is never inferred to be padding.

With fixed X,WQ,WK and mask, changing WV preserves Q,K,P and changes only V and dependent O/mix records. For fixed earlier X and projection weights, changing a later X cannot affect earlier causal O: its allowed probabilities and values involve only the unchanged prefix. This assumes no upstream cross-token mixing or changed earlier position representations. In real arithmetic each output coordinate lies within the extrema of allowed V coordinates; floating-point comparisons need the owner's stated conditioning budget.

## Deferred checks and risks

Owner validation entry points after resource clearance: canonical iv25.py/iv26.py CLIs; independent oracle/p05/iv25_decimal.py and iv26_decimal.py; fixtures/p05/iv25.json and iv26.json; Part-local unit/E2E sources; owner's packet B full-record V5 parity and `tests/unit/platform/p05b-value-sensitivity.test.ts` V3 source. B authored no tests by explicit ownership. Read the owner's `tests/unit/platform/p05b-python-parity.test.ts` as source after it became available: its CLI paths, full numeric record key-order comparison, exact mix inputs and shifted weighted-value conditioning match these entry points. These entries were not executed.

Required later cases include default/nonsymmetric projections, B=2, T=1/2/3, Dk!=Dv, signed/repeated/zero values, all mask families and intersections, invalid/inactive fields, WV-only edits, prefix isolation, mask zeros, allowed underflow and large common shifts. Preserve the predeclared 128eps conditioned budget and owner shift-conditioning refinement; do not fit or widen tolerances to unrun outputs. Exact shape/indices/mask zeros stay exact. The value stage inherits stored rounded probabilities, so large-shift conditioning can propagate into weighted outputs. The owner's V5 source predeclares the active-coordinate L1 amplification factor max(1,max_b,f sum_j abs(V[b,j,f])) for shifted weighted records, from the triangle inequality; no tolerance was measured or fitted here. Allowed tiny real terms may underflow separately from forbidden exact-zero terms.

No tests, compilation, syntax checker, typecheck, build, server, browser, Playwright, screenshot, accessibility scan, install, benchmark, profile, training, numerical Python/NumPy/Torch/reference/oracle/scratch calculation or fixture generation ran. Remaining runtime risks include NumPy/environment availability, CLI integration, syntax/runtime behavior and cross-language exp/sqrt rounding. Full record parity and mathematical acceptance require owner execution after the hold is lifted.

IMPLEMENTATION COMPLETE — UNVALIDATED — OWNER VALIDATION REQUIRED.
