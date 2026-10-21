# Part V packet A — B canonical Python handoff

Status: SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED.

B owns exactly these new files:

- `code/python/p05/attention_reference.py`
- `code/python/p05/iv22.py`
- `code/python/p05/iv23.py`
- `code/python/p05/iv24.py`
- `documentation/parts/p05/B_PYTHON_NOTES.md`

No TypeScript, MDX, tests, fixtures, oracle, manifest, shared platform, old source, Git index, or Books I–III writes. All writes used sandbox escalation for this explicitly authorized sibling checkout. Nested agents: **0**. Heavy validation campaigns and numerical executions: **0**.

## Interfaces and source review

The public Python entry points are `derive_iv22(state)`, `derive_iv23(state)`, and `derive_iv24(state)`. Each returns the existing defined/unavailable JSON record schema. Frozen `MappingProxyType` defaults are named `DEFAULT_IV22`, `DEFAULT_IV23`, and `DEFAULT_IV24`; callers make a mutable replacement with `dict(DEFAULT_IV22)` and analogous names. The helper exports `PROJECTION_DEFAULTS`, `ATTENTION_DEFAULTS`, `validated_state`, `project`, `score`, `normalize`, and `attention_trace` with the corresponding stage responsibilities of A's helper.

Each CLI accepts no argument for defaults, one complete JSON object as a full replacement, or `-` for stdin. It prints compact JSON with `allow_nan=False`. Canonical files retain the earlier Parts' sibling-helper import pattern. NumPy must be available in the owner's later validation environment; it was neither installed nor imported during authoring.

Read the complete `AGENTS.md`, signed `documentation/dispatch/p05a.md`, and master authorization first. Inspected the earlier Python helper/CLI patterns and platform tensor/finite/stableSoftmax source. After independent implementation from the signed contract, directly read A's complete final `src/parts/p05/model/attention.ts` and `iv22.ts`/`iv23.ts`/`iv24.ts`. Matched step IDs, label/equation/explanation text, tensor provenance, numeric key insertion order, aliases, axes, dtype, precision, and stage composition by source inspection. This language-parity inspection is not an independent oracle and is not runtime acceptance.

Also read the owner's `tests/unit/platform/p05a-python-parity.test.ts` as source only. Its entry points match these files and CLIs. D owns independent oracle/fixture/unit/E2E sources. No B test source was added, per the signed disjoint ownership; the owner's parity source and D's sources are the deferred checks for this new logic.

## Exact scalar and record order

The projection state has exactly 28 named scalars: `B,T,Dk,Dv`, 12 X coordinates in batch/time/feature order, then four weights each for WQ, WK, WV in input-row/output-column order. IV24 adds `mode,valid0,valid1,valid2,shift`, giving 33. Only a plain Python dict or read-only mapping proxy with the exact key set is accepted; the latter lets each frozen canonical default be passed directly to its derive function. All slots, including inactive ones and ignored validity bits, are validated without merging, clipping, strings or boolean-to-number conversion. Dimensions/modes/validity are integer choices. D is fixed at 2 and is not a state key.

NumPy float64 arrays hold actual X/W/Q/K/V/raw/scores/logits/probabilities, and a bool array holds allowed. All numerical arithmetic uses explicit Python scalar operations after extracting Python floats: product0 first, product1 second, then their sum. There is no `matmul`, `dot`, vectorized reduction or BLAS call. Dk=1 omits the second score product altogether, not merely a zero contribution; each projection still retains both input features.

One setup step records the complete validated state, with outputs `B,T,D,Dk,Dv`. Projections then run Q, K, V, each in b,t,f order. Score steps run b,i,j with `b,i,j,Dk,divisor,q0,k0`, then q1,k1 only for Dk=2. Outputs are product0, optionally product1, raw, score. Normalization steps run b,i; inputs are b,i,mode,shift, all scores in key order, then all numeric allowed flags in key order. Outputs are max, denominator, allowed-only shifted operands, all terms, all probabilities. No step has a `state` property.

Summary insertion order is `B,T,Dk,Dv`, then Q/K/V aliases, then interleaved raw/score coordinate aliases for IV23–24, then p aliases for IV24, then every step's `${id}_${key}` outputs. No inactive coordinate aliases are invented. Tensor order is `X,WQ,WK,WV,Q,K,V`, followed by `raw,scores` for IV23–24, followed by `allowed,logits,probabilities` for IV24. Shapes and axes are those in the signed contract; numeric tensor precision is 8 and dtype float64. Allowed is first validated as finite 0/1 storage, then exposed as actual JSON booleans with dtype bool. Every tensor/step record detaches its scalar storage from the working arrays and caller state.

## Manual projection and score derivations

Identity defaults give Q=K=V=X with token rows `(1,0),(0,1),(1,1)`. The raw dot-product matrix is `[[1,0,1],[0,1,1],[1,1,2]]`; every score divides by sqrt(2). In particular, query 2 against key 2 explicitly computes `product0=1*1=1`, `product1=1*1=1`, `raw=1+1=2`, then `score=2/sqrt(2)`. Dv and T never enter the divisor. A score may be negative and its row need not sum to one.

For WQ=`[[1,2],[0,1]]`, WK=`[[0,1],[1,0]]`, WV=`[[1,-1],[2,0]]`, any row `(x0,x1)` gives:

- Q=`(x0*1+x1*0, x0*2+x1*1)`.
- K=`(x0*0+x1*1, x0*1+x1*0)`.
- V=`(x0*1+x1*2, x0*(-1)+x1*0)`.

Thus Q=`[[1,2],[0,1],[1,3]]`, K=`[[0,1],[1,0],[1,1]]`, V=`[[1,-1],[2,0],[3,-1]]`. For row `(1,1)`, Q's second component is product0=2, product1=1, value=3; V's first is product0=1, product1=2, value=3. The nonsymmetric raw matrix is `[[2,1,3],[1,0,1],[3,1,4]]`, divided by sqrt(2) for scores. This exposes an accidental transpose that identity weights would hide. In column-vector notation, the equivalent map uses the transpose of these row-feature weights.

With the same nonsymmetric matrices but Dk=1, Q's active column is `[1,0,1]`, K's is `[0,1,1]`, and raw=scores=`[[0,1,1],[0,0,0],[0,1,1]]` because sqrt(1)=1. Dv=1 retains V's first column `[1,2,3]`; it does not truncate input rows or change scores. With B=2 and identity weights, batch 1 is `[[1,1],[-1,0],[0,2]]`; its raw matrix is `[[2,-1,2],[-1,1,0],[2,0,4]]`, computed without cross-batch products. Smaller T takes the active leading time rows and does not pad them.

## Manual masking and softmax derivation

Mode 0 permits all keys; 1 enforces `j<=i`; 2 permits only valid_j=1; 3 intersects both rules. Key validity is shared across batches, and every query remains. Default causal rows are `100,110,111`.

Write a=1/sqrt(2), r=exp(a), shift=0. Row 0 permits only key 0: max=a, shifted0=0, terms=`[1,0,0]`, denominator=1, probabilities=`[1,0,0]`. Row 1 has scores `[0,a,a]` but allows only keys 0 and 1: max=a, shifted0=-a, shifted1=0, terms=`[exp(-a),1,0]`, denominator=`exp(-a)+1`. Dividing gives `[1/(1+r),r/(1+r),0]` in real arithmetic.

Row 2 has scores `[a,a,2a]` and allows every key. Subtractions in key order are `a-2a=-a`, `a-2a=-a`, `2a-2a=0`. Terms are `[exp(-a),exp(-a),1]`. The actual denominator is built as `((0+exp(-a))+exp(-a))+1`, and the three divisions use that stored denominator. Multiplying the real numerator/denominator by exp(a) gives `[1/(2+r),1/(2+r),r/(2+r)]`. No weighted V sum or output O is computed in IV24; IV25 owns that continuation.

A zero query creates equal scores and a uniform distribution over its allowed keys only. Identical keys produce equal scores, and equal probabilities if both are allowed. In mode 0/1, validity bits are ignored computationally but still validated. In mode 3, valid0=0 makes query 0 fully masked even if later keys are valid: the entire result returns `FULLY_MASKED_ROW`, with batch/query in its reason and no partial numerical records. In mode 2, all validity bits zero has the same failure. There is no empty-row uniform fallback, infinity sentinel or fabricated masked shifted field.

The row maximum considers only allowed logits. Each allowed shifted logit is <=0, at least one is exactly 0, and that exponential is 1; the denominator is therefore at least 1. Terms accumulate in ascending j. Masked terms/probabilities are exactly zero, while the allowed tensor preserves the reason for every zero. Editing a future token cannot affect earlier causal probabilities when earlier token representations and projection weights remain fixed; this does not promise causality if embeddings were mixed across positions before attention.

## Owner's pre-execution precision refinement

A common score shift preserves softmax in real arithmetic. Binary64 first stores `score+shift`, then subtracts the stored allowed maximum; cancellation at shifts ±10000 can alter the smaller score differences. Per the owner's 2026-10-21 message, comparisons against unshifted real authority for shifted rows use the predeclared absolute budget `128*eps + 8*eps*(1+max_abs_shifted_allowed_logits)`, from conservative add/subtract cancellation and conditioned softmax. Unshifted conditioned budget stays `128*eps`. Python/TS parity uses `128*eps` for ordinary records and the shift-conditioned bound for shifted numerical records. Exact zeros, masks and metadata stay exact. These bounds were recorded before any execution; no runtime tolerance was fitted here.

Allowed score differences can exceed the binary64 exponential underflow region (roughly 745 in magnitude). An allowed tiny exponential, or its probability after division, can round to zero. Such a stored zero is distinct from forbidden-key zero: allowed=true identifies the former, allowed=false the latter. No claim equates arbitrary nonzero real tails to stored binary64 zero. Platform exp/libm and operation rounding require later owner checks; decimal ratio authority must treat genuine underflow separately from relative comparisons of nonzero tiny values.

## Deferred validation and remaining concerns

Owner entry points to run only after explicit resource clearance: the three canonical CLIs above; `tests/unit/platform/p05a-python-parity.test.ts`; D's `oracle/p05/iv22_fraction.py`, `iv23_decimal.py`, `iv24_decimal.py`, fixtures and Part-local unit/E2E sources. Cover default/nonsymmetric/B2/T1/T2/Dk1/Dv1/zero/repeated/sign/invalid/all-masked/large-shift/ignored-validity/causal-prefix cases. This note records hand derivations and source comparison, not passing checks.

No requested shared fix remains from B's source inspection. Runtime concerns remain import/environment availability, JSON/process integration, syntax/runtime behavior, exp/sqrt cross-language rounding and underflow boundaries. None was executed or accepted. No tests, compilation, typechecks, build, server, browser, screenshot, accessibility scan, install, training, benchmark, profiling, oracle, numerical reference, fixture generator or scratch calculation ran. Only source reads, cheap Git reads and stdlib text editing were used. No Git mutation or commit.

IMPLEMENTATION COMPLETE — UNVALIDATED — OWNER VALIDATION REQUIRED.
