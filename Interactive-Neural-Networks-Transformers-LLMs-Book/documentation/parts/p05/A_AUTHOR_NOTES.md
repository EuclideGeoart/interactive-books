# A — IV-22–IV-24 author handoff

SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED

Scope: signed `documentation/dispatch/p05a.md`, A only. This is source implementation and manual review, not execution evidence. All writes used the authorized shared sibling checkout and sandbox escalation. No Git mutations or commits. No MDX, Python reference, tests, fixtures, manifests, shared platform, old sources or Books I–III edits. Exactly 0 nested agents. Heavy executions: 0.

## Owned new files

- `src/parts/p05/model/attention.ts`
- `src/parts/p05/model/iv22.ts`
- `src/parts/p05/model/iv23.ts`
- `src/parts/p05/model/iv24.ts`
- `src/parts/p05/controls.ts`
- `src/parts/p05/AttentionView.tsx`
- `src/parts/p05/IV22Lab.tsx`
- `src/parts/p05/IV23Lab.tsx`
- `src/parts/p05/IV24Lab.tsx`
- `documentation/parts/p05/A_AUTHOR_NOTES.md`

## Stable helper and public records

`PROJECTION_DEFAULTS` has exactly the signed 28 fields. `ATTENTION_DEFAULTS` adds mode, valid0, valid1, valid2 and shift. Both are frozen scalar objects; each public `DEFAULT_IV22/23/24` is also frozen. `validatedState(state, attention)` returns a detached scalar record in default-field order, rejecting nonplain objects, absent/extra/inherited state fields, symbol keys, nonfinite numbers, out-of-range values and fractional choices. Every stored coordinate and weight is checked even when inactive. No clipping, broadcasting or numeric coercion occurs in the model.

The internal return layouts are intentionally simple and published in shared sources for B/C/D:

- `attentionTrace()` returns `{ outputs, steps, add }`. `add(id,label,equation,explanation,inputs,values)` checks all scalar values, copies both scalar records, appends a StepRecord without state, and flattens outputs under `${id}_${key}`.
- `project(s,trace)` returns `{X,WQ,WK,WV,Q,K,V,aliases,tensors}`. Arrays are row-major. It adds the single setup, then Q steps, then K, then V. Each projection role loops batch, token, feature. All three projections preserve both input rows. Tensor constructor detaches values, shapes and axes from working arrays.
- `score(s,projection,trace)` returns `{raw,scores,aliases,tensors}`. It appends score steps in batch/query/key order. Dk=1 has no q1/k1 input or product1 output. Dk=2 computes both products before adding. `raw` and `scores` use axes B, Query, Key.
- `normalize(s,scored,trace)` returns `{allowed,logits,probabilities,aliases,tensors}`. It calls the existing platform stableSoftmax on each actual finite score+shift row and actual allowed booleans. It appends row steps in batch/query order. Inputs have b,i,mode,shift, then all score entries, then all numeric allowed entries. Outputs have max,denominator, then only allowed shifted entries, then every term, then every probability, in ascending key order within each group. Only the allowed tensor is boolean; it is created from validated 0/1 values first. There is no fabricated masked shifted value or shifted tensor.

Every entry point returns summary fields B,T,Dk,Dv first, then projection aliases, score aliases where present, probability aliases where present, then the full trace outputs. Tensor order: X,WQ,WK,WV,Q,K,V; then raw,scores for IV-23/24; then allowed,logits,probabilities for IV-24. All float tensors use float64 and precision 8. The allowed tensor uses bool and precision 8. Alias names include only active coordinates. All indices are zero-based.

No softmax exists in IV-23. No value mixing exists in IV-22–24. If any IV-24 query lacks an allowed key, the entire public derivation returns unavailable/FULLY_MASKED_ROW with batch and query in the reason; partial trace data is not returned as a defined distribution.

## Manual mathematical review

Default X rows are (1,0), (0,1), (1,1); identity weights at Dk=Dv=2 give Q=K=V=X. Query-key raw rows are (1,0,1), (0,1,1), (1,1,2). Each is divided by sqrt(2), not T or Dv. Example raw[0,2,2]=(1*1)+(1*1)=2.

Nonsymmetric preset uses WQ=((1,2),(0,1)), WK=((0,1),(1,0)), WV=((1,-1),(2,0)). For input (u,v), Q=(u,2u+v), K=(v,u), V=(u+2v,-u). Thus:

- Input (1,0): Q=(1,2), K=(0,1), V=(1,-1).
- Input (0,1): Q=(0,1), K=(1,0), V=(2,0).
- Input (1,1): Q=(1,3), K=(1,1), V=(3,-1).

The raw score rows for that preset are (2,1,3), (1,0,1), (3,1,4), again divided by sqrt(2). This distinguishes xW from Wx-column. The equivalent column-vector operation is q_column=WQ-transpose*x_column.

For default causal probabilities let a=1/sqrt(2), r=exp(a):

- Query 0 allowed=(true,false,false); maximum a; terms=(1,0,0); denominator 1; P=(1,0,0).
- Query 1 allowed=(true,true,false); logits=(0,a,a) at shift 0; allowed maximum a; allowed shifted=(-a,0); terms=(exp(-a),1,0); denominator exp(-a)+1. P=(1/(1+r),r/(1+r),0).
- Query 2 allowed=(true,true,true); logits=(a,a,2a); maximum 2a; shifted=(-a,-a,0); terms=(exp(-a),exp(-a),1); denominator (exp(-a)+exp(-a))+1. P=(1/(2+r),1/(2+r),r/(2+r)).

For Dk=1 only output column 0 participates, but each projected coordinate still sums two input-feature products; score divisor is 1. For Dv=1 only V's first output column exists and scoring is unchanged. B=2 uses each batch's own X/Q/K/V, sharing weights without cross-batch comparisons. T=1 and T=2 select true active prefixes, not padded rows. Identical keys give identical scores for a fixed query; a zero query gives zero scores; negative scores remain valid signed numbers.

Causal+padding with valid0=0 rejects query 0 even if later keys are valid. Padding flags are ignored by the computation in all-keys/causal modes, while still validated. Padding masks keys, never queries. Any causal no-future claim is conditional on fixed earlier input embeddings and projection weights, without earlier token/position mixing.

## Large shift and underflow refinement (owner, before execution)

Real softmax is invariant to a common score translation because `(score_j+c)-max(score+c)=score_j-max(score)`. Binary64 adding/subtracting shift ±10000 may change rounded differences. Keep exact zero/mask/shape/index/metadata comparisons exact. The owner predeclared ordinary unshifted conditioned comparison budget remains 128 epsilon (with the signed contract's ordinary scale conditioning). For shifted numerical comparisons to unshifted real authority use absolute budget:

`128*epsilon + 8*epsilon*(1 + max_abs_translated_allowed_logits)`

Here translated allowed logits are actual `score+shift` values before max subtraction. The second term covers add/subtract cancellation and conditioned softmax; Python/TS shifted-record parity uses the same owner bound. No empirical widening, numeric evaluation or fixture generation occurred here. D and owner own the executable checks.

The signed input bounds allow very large score gaps: a projected feature may be ±32, a two-feature raw score may be ±2048, and a scaled-score gap can exceed 745. Therefore allowed exp terms can underflow to zero; division can also round an extremely small allowed probability to zero. No arbitrary tiny real exponential tail is asserted equal to its binary64 representation. The view labels a zero with allowed=true as underflow and a zero with allowed=false as forbidden. It never infers the mask from whether p is zero.

## Lab and exercise integration

All three labs use existing LessonLab validation, input/reset/trace/feedback behavior. The view consumes result tensors and step inputs/outputs only; it computes no duplicate numerical projections, scores or probabilities. Its only numeric arithmetic is row-major indexing, view selection and probability-to-tint presentation. Native batch/query selectors change inspection only, independently of the selected saved trace step. Every table has its own labelled, keyboard-focusable table-scroll region. Full stored values accompany every probability tint; forbidden cells and allowed-underflow zeros are textually distinct. The nonsymmetric preset restores all 28 projection fields; IV-24 mask/validity/shift fields remain at their current values.

C should align MDX outlines to these five actual exercise sequences (answers are zero-based):

- IV-22: `roles` (1), `shapes` (0), `live-coordinate` (2), `separate-weights` (1), `transpose` (2).
- IV-23: `meaning` (1), `divisor` (0), `live-score` (1), `identical-keys` (2), `zero-query` (0).
- IV-24: `allowed-meaning` (1), `default-row-one` (2), `live-denominator` (2), `common-shift` (0), `fully-masked` (0).

Each lab includes vocabulary, two direct arithmetic/shape questions, an edit prediction and a transfer/counterexample. Live answers use actual current trace numbers; distractors remain distinct throughout the bounded domain. Corrective feedback gives products/sums, dimensions, invariants or the failing mask reason. The IV-22 novice wording now correctly says both products per output coordinate.

## Owner/D follow-up and deferred checks

D owns independent test sources `tests/unit/p05/iv22.test.ts`, `iv23.test.ts`, `iv24.test.ts`; E2E sources `tests/e2e/p05/iv22.spec.ts`, `iv23.spec.ts`, `iv24.spec.ts`; oracle and fixture sources named by the dispatch. Owner owns registration/manifest/integration and eventual V0–V6 execution. B owns actual Python references and C owns teaching MDX/raw source imports. No shared API fix is currently requested. Owner noted that later IV-25/26 reuse should update this view's stage-specific no-value-mixing wording; A did not expand scope into those chapters.

Manual source review covered every model output alias, step operand/output group, tensor shape/axis/storage offset, control key/bound, view selection offset, and all 15 exercise answers against the signed packet and surrounding platform API. Static review makes no assertion that TypeScript compiles, UI renders, controls work at runtime, parity holds, or independent tests pass. Tests, builds, typechecks, browsers, accessibility scans, numerical Python/oracles/scratch computations, fixtures generation, servers, installs, training, benchmarks and profiling were not executed. The only Python use was stdlib text replacement of the corrected IV-22 sentence.

IMPLEMENTATION COMPLETE — UNVALIDATED — OWNER VALIDATION REQUIRED
