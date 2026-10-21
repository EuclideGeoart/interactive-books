# Role B — Part VI Python source handoff

SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED

IMPLEMENTATION COMPLETE — UNVALIDATED — OWNER VALIDATION REQUIRED

Only five owned files were written: `code/python/p06/head_reference.py`,
`code/python/p06/iv27.py`, `code/python/p06/iv28.py`, `code/python/p06/iv29.py`,
and this note. No old Python, protected reference, manifest, shared source or
other book was edited. No Git mutation. Zero nested agents; zero heavy processes.
All shell commands explicitly used the absolute Book IV workdir. Sibling writes
used the authorized escalation. The only Python process used for authoring was
stdlib text replacement with pathlib; no lesson import or numerical code ran.

## Exact curriculum identities and callable sources

- IV-27 **Separating Attention Heads and Dimensions**,
  `separating-attention-heads-and-dimensions`; prerequisite IV-25. Objective:
  reshape concatenated projections into named head-specific axes.
- IV-28 **Independent Attention Heads**, `independent-attention-heads`;
  prerequisite IV-27. Objective: execute separate head-specific score, mask,
  softmax and value paths.
- IV-29 **Head Concatenation and Output Projection**,
  `head-concatenation-and-output-projection`; prerequisites IV-28 and II.10.
  Objective: concatenate real head outputs and apply an explicit output matrix.

The Python equivalents are `head_state(state, stage)`, `head_trace()`,
`split_heads(id, values, B, T, H, F, features, trace)`,
`project_heads(s, trace)`, `attend_heads(s, projected, trace)`, and
`join_heads(s, attended, trace)`. The helper is current-Part-local and imports no
Part V source. Every chapter exports its frozen `DEFAULT_IV27/28/29` mapping and
its guarded `derive_iv27/28/29(state)` entry point. CLI entry points are the three
chapter files; no argument selects defaults, one JSON argument replaces the
entire state, and `-` reads a JSON object from stdin. Keep the four Python files
beside one another. These entry points are for owner execution AFTER clearance.

## Source comparison with A

Read `src/parts/p06/model/heads.ts` and all three `iv27/28/29.ts` wrappers after
writing the Python source. The source contracts agree on:

- Default field insertion order: B,T,H,Dk,Dv; twelve X fields; Q/K/V weights in
  role,d,h,f order; then mode,valid0,valid1,valid2,shift; then eight WO fields.
  Counts are 41, 46, 54. All inactive scalars are finite/bounded and validated
  before slicing; no numeric strings, booleans, coercion, clamping or broadcasts.
- Setup first, outputs B,T,D,H,Dk,Dv. Project steps Q/K/V then b,t,h,f,
  each product0,product1,value. All projections precede reshape/permutation;
  split Q then K then V. Split emits one reshape record followed by b,h,t,f
  permutation records, with actual source and destination flat offsets.
- `project_heads` owns precisely X,WQ,WK,WV,QConcat,KConcat,VConcat,
  QSplit,QHeads,KSplit,KHeads,VSplit,VHeads,aliases,tensors in that order.
  It emits q/k/v aliases in role,b,h,t,f order and thirteen tensors in the
  signed dispatch order. No previous-stage aliases/tensors enter later stages.
- `attend_heads` owns raw,scores,allowed,logits,probabilities,OHeads,aliases,
  tensors. Score records are b,h,i,j; raw/score aliases interleave. Width1 uses
  product0 directly; width2 adds exactly product0+product1 before division.
  Row inputs list b,h,i,mode,shift, all scores, all allowed flags; outputs list
  max,denominator, allowed shifted fields only, all terms, all probabilities.
  The softmax computes terms before ascending-key denominator accumulation,
  then quotients, matching M1 arithmetic order. Mix records are b,h,i,f with
  interleaved p/v inputs, all products then all running sums then final value.
- `join_heads` owns only C,WO,Y,aliases,tensors. Concat records are b,t,h,f;
  output records b,t,d. Each output multiplies then immediately adds from zero
  in increasing joined-feature order. Output record keys are all products,
  all running sums, final value. WO-only edits cannot reach earlier stages.
- All wrappers put B,T,H,Dk,Dv first, then projection aliases, attention aliases
  if present, join aliases if present, then ALL flattened trace outputs.
  Tensor totals are 13/19/22; named axes, float64/bool dtypes and precision8
  match A. Tensor shape/axes/value lists are detached from NumPy arrays and
  no step has `state`. Trace inputs/outputs are cloned finite scalar maps.

This is a textual/manual comparison, not a claim of executed parity. Trace labels,
explanations and tensor provenance are equivalent teaching prose, not identical
strings. The owner's `tests/unit/platform/p06-python-parity.test.ts` was also read
as source: its `numeric()` projection checks ordered output/step keys and tensor
id/shape/axes/dtype/values/precision while deliberately omitting teaching prose.
The Python entry paths and record projection agree with that authored checker;
no checker was executed. Python uses shaped NumPy arrays internally, while A uses flat arrays;
serialized tensor values are row-major lists in both. The small arrays are bounded
by B2,T3,H2,Dk2,Dv2: hand-counted IV29 maximum 256 steps, below the 512 cap.

## Hand algebra and index evidence

For width F, packed projection feature c=hF+f is
`X[b,t,0]*W[0,c] + X[b,t,1]*W[1,c]`, with two explicit products then their sum.
Reshape produces R[B,T,H,F] without changing any flat value. The separate NumPy
permutation declares axes `(0,2,1,3)` and copies into U[B,H,T,F]. Source offset
`((b*T+t)*(H*F)+h*F+f)` and destination offset `((b*H+h)*T+t)*F+f`
name the same numerical coordinate. Copying back to C uses the inverse map.
`split_heads` rejects invalid dimensions before feature mismatch; a mismatch or
storage-length/type fault precedes numeric value traversal. Python lists are dense;
nonfinite list entries reject as numerical faults, never become missing values.

Default Q/K/V packed flat list is `[1,0,0,1,1,1]`; reshape preserves it, and the
head permutation gives `[1,0,1,0,1,1]`. For a stronger manual copy example with
B2,T3,H2,F2, sentinels 1 through 24 become
`[1,2,5,6,9,10,3,4,7,8,11,12,13,14,17,18,21,22,15,16,19,20,23,24]`.
This is an index derivation, not a generated fixture or executed check.

At default causal widths1, H0 Q/K/V are `[1,0,1]`, H1 are `[0,1,1]`.
Let e=exp(1). H0 query1 has equal logits, P=(1/2,1/2,0), giving O=1/2;
H1 query1 has P=(1,e,0)/(1+e), giving O=e/(1+e). Last-row H0 terms
are (e,1,e), H1 terms (1,e,e), so each O=2e/(1+2e). Thus head outputs
are `[1,1/2,2e/(1+2e)]` and `[0,e/(1+e),2e/(1+2e)]`. Default WO rows
(1,1),(1,-1) give Y rows `(1,1)`,
`(1/2+e/(1+e),1/2-e/(1+e))`, `(4e/(1+2e),0)`.
These are exact real-arithmetic expressions; the code computes stable binary64
operations, so they are not asserted as exact serialized decimals.

H1,Dk=Dv2 packs head0 identity weights. Removing the singleton H axis gives
protected IV25's same projection, two-product score, scaling, masking, key softmax
and product/running value order for matched inputs/weights/mask/shift. Default Dk2
with two heads swaps coordinates, preserving dot products: independent heads are
allowed to agree. No learned specialization claim follows from hand-set weights.

## Caveats, deferred validation and integration

Any fully masked query rejects the entire result with FULLY_MASKED_ROW and a
batch/head/query reason. Masked probabilities are exactly zero, and their real
0*V products remain in the trace. Allowed exponential underflow is different:
large legal score spreads can produce a zero term even for an allowed key.
Large common shifts preserve exact softmax but may lose low bits before max
subtraction. `math.exp`/`Math.exp` and sqrt cross-runtime rounding require the
predeclared owner/D budgets, never exact decimal or bitwise equality assumptions.
WO outputs can be signed and cancellation must be assessed by absolute term
contributions, not a tolerance that erases a small positive probability.

No numerical execution, import check, py_compile, tests, oracle/reference runs,
fixture generation, NumPy/Torch computation, build, typecheck, dev server, browser,
Playwright, screenshot, accessibility, install, training, profiling or benchmark
was performed. D owns the independent test/oracle/fixture source, so this lane
creates no duplicate tests. The owner owns V5 parity and registration. No shared
change is requested by B. All actual runtime behavior and full-record comparisons
remain unvalidated until the human lifts the resource hold.

0 nested agents. 0 heavy processes.
