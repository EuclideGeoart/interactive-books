# Part V packet B — Role A implementation handoff

Status: SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED.

This records Role A's source inspection, not runtime acceptance, an independent acceptance gate or a source freeze. Implemented directly in the authorized sibling Book IV checkout. All commands explicitly set that full Book IV workdir; all writes used absolute paths and require_escalated. No Git mutations, commits, shared files, manifests, prior chapter or other Book edits by A. Nested agents: **0**. Heavy operations: **0**. Numerical executions: **0**.

## Exact write manifest

Only these seven NEW files are owned/written by A:

- `/media/mario-geometry/WD_SN7100_NVMe/coding-projects/interactive-books-worktrees/book-iv-development/Interactive-Neural-Networks-Transformers-LLMs-Book/src/parts/p05/model/weighted.ts`
- `/media/mario-geometry/WD_SN7100_NVMe/coding-projects/interactive-books-worktrees/book-iv-development/Interactive-Neural-Networks-Transformers-LLMs-Book/src/parts/p05/model/iv25.ts`
- `/media/mario-geometry/WD_SN7100_NVMe/coding-projects/interactive-books-worktrees/book-iv-development/Interactive-Neural-Networks-Transformers-LLMs-Book/src/parts/p05/model/iv26.ts`
- `/media/mario-geometry/WD_SN7100_NVMe/coding-projects/interactive-books-worktrees/book-iv-development/Interactive-Neural-Networks-Transformers-LLMs-Book/src/parts/p05/IV25Lab.tsx`
- `/media/mario-geometry/WD_SN7100_NVMe/coding-projects/interactive-books-worktrees/book-iv-development/Interactive-Neural-Networks-Transformers-LLMs-Book/src/parts/p05/IV26Lab.tsx`
- `/media/mario-geometry/WD_SN7100_NVMe/coding-projects/interactive-books-worktrees/book-iv-development/Interactive-Neural-Networks-Transformers-LLMs-Book/src/parts/p05/ValueView.tsx`
- `/media/mario-geometry/WD_SN7100_NVMe/coding-projects/interactive-books-worktrees/book-iv-development/Interactive-Neural-Networks-Transformers-LLMs-Book/documentation/parts/p05/B_AUTHOR_NOTES.md`

Read the complete AGENTS.md and dispatch/p05b.md before implementation, then the master assignment, relevant p05a contract, exact plan IV25/26 identities/objectives/prerequisites, IV25 reference/tensor contracts, and owner derivations. Inspected the complete existing attention.ts, controls.ts, AttentionView.tsx, prior wrappers/labs, LessonLab, numerical primitives and trace snapshots. Old attention.ts/controls.ts/AttentionView.tsx remain read-only to A; owner supplied the stage wording update in AttentionView.

## Composition and records

Public exports: frozen DEFAULT_IV25 and deriveIV25(state):NumericalResult; frozen DEFAULT_IV26 and deriveIV26(state):NumericalResult; mixValues(s,projection,normalized,trace). IV25 spreads all ATTENTION_DEFAULTS unchanged (causal mode 1); IV26 spreads the same defaults and changes only mode to 0 (bidirectional). deriveIV26 calls deriveIV25 with the complete supplied state: exactly one real validation -> projection -> score -> normalize -> mix chain, with no alternate numeric engine, cached branch, mock result or chapter-dependent arithmetic. The IV26 default is supplied by its lab/caller, never silently substituted for a caller field.

The existing helper stages return stage-local aliases/tensors. IV25 assembles summary B,T,Dk,Dv first, then projection aliases, score aliases, p aliases, o aliases, and finally ALL trace outputs. No setup or earlier trace key is interposed before o aliases. Existing trace steps retain their order, followed by mix_b_i_f in ascending b,i,f order. There is exactly one setup, and no step.state or resumable partial numerical state.

Tensor order is X,WQ,WK,WV,Q,K,V,raw,scores,allowed,logits,probabilities,O. O is appended LAST, shape [B,T,Dv], axes B,Query,Dv, float64, precision 8, with detached row-major numeric values. Only active b,i,f aliases o000,... exist. Packet A precision, mask Boolean dtype and earlier metadata are preserved by reuse.

Within each mix step the input field insertion order is b,i,f,p0,v0,... in ascending active key order. Outputs are all product0..product(T-1), then all running0..running(T-1), then value. Arithmetic itself interleaves a product and its immediate running-sum addition for each key. Running begins at 0. Both operations are finite-checked. Forbidden keys still execute their actual stored 0*V product, including negative V; no masked skip, extra average over T/Dv or reduction over features/batches occurs. The view renders these saved fields rather than recomputing any weighted sum.

After authoring, source-compared the actual new value_reference.py, iv25.py and iv26.py from B. Their mix labels/equation/explanation/finite-operation labels, provenance, scalar extraction/contraction order, fields, aliases and 13-tensor assembly match this TS source by inspection. This is not executed language parity. Both Python helpers must remain beside their chapter entry point. The owner owns full-record V5 sources and V3 value-injection sensitivity sources.

## Branch-by-branch source inspection

- State boundary: inherited validatedState requires a plain object with Object.prototype or null prototype, exactly 33 own named scalar keys, no extra/missing/symbol keys, and finite values for active AND inactive slots. No coercion/clipping/broadcast. B is integer 1..2, T integer 1..3, Dk/Dv integer 1..2; input/weight slots are [-4,4]; mode is integer 0..3; valid0/1/2 are exact integer 0/1; shift is [-10000,10000]. The same validated state feeds every stage.
- Shape/orientation: X indexes (b*T+t)*2+d, weights retain both input rows and select leading Dk/Dv columns. Query/key width controls dot products and sqrt(Dk); Dv controls value/output widths. Mix fixes b,i,f, indexes P by (b*T+i)*T+j and V by (b*T+j)*Dv+f. These loops cover B=2, T=1/2/3 and Dk!=Dv without shared-batch mixing or inactive aliases. tensor() enforces named axes, dense finite values and matching storage size.
- Projection/score: inherited code finite-checks both projection products before their sum. Dk=1 takes only the first query/key feature; Dk=2 computes both products then adds. Positive sqrt(Dk) divides raw scores; no probability claim is made for scores. New mixing checks each product before its sequential addition and then tensor/trace construction rechecks finite storage.
- Mask policy: modes 1/3 require j<=i; modes 2/3 require valid_j===1; combined mode is AND. Validity is deliberately shared across batches and masks keys only. Modes 0/1 ignore validity for allowed pairs but still validate every flag. Inactive flags remain validated. No zero-vector inference deletes a key/query.
- Empty mask: normalize checks every batch/query allowed set before stableSoftmax and throws FULLY_MASKED_ROW identifying b/i. deriveIV25 catches the fault and returns a whole unavailable result; deriveIV26 inherits that result. Mixing is not reached for any partially invalid normalization. No uniform/zero row, silent unmasking or NaN sentinel is returned.
- Softmax/translation: finite logits score+shift are stored even for forbidden keys. Only allowed logits enter max/subtraction/exp; disallowed terms/probabilities are exact zero, and disallowed shifted fields are absent. Terms sum from zero in ascending j. At least one allowed maximum has exp(0)=1, so the denominator is positive. The helper's allowed exponent underflow is retained and distinguished by the mask; no tiny-tail fabrication or post-hoc tolerance change is introduced. Large shifts can round score differences before subtraction and therefore affect the stored weighted output.
- Purity/detachment: model functions allocate fresh arrays/records on every call. tensor() and trace.add copy arrays/maps. LessonLab applies traceFrom/snapshot to provide the immutable shared UI result. No mutable state is saved in numerical steps. Maximum supported dimensions give only 73 steps by manual count, below the inherited 512-step UI cap; no runtime count was executed.
- View branches: ValueView only receives a defined complete result from these labs. Native output batch/query/feature selections clamp to active dimensions after edits. O cells use (b*T+q)*Dv+f. Contribution rows read mix inputs/outputs, allowed flags use (b*T+i)*T+j, and the previous-running column reads the prior saved running field except initial literal zero. Allowed stored p=0 is annotated as rounded zero; forbidden keys are labelled separately. No probability/output recomputation is hidden in the presentation.
- Editing/grading: both labs use all 33 attentionControls and the same real derive function. LessonLab validates drafts, recomputes the whole chain after valid input changes, resets cursor/grades, and hides stale defined views/exercises on invalid input or unavailable math. The nonsymmetric example edits the projection/input subset through patchInputs, preserving current mask/shift explicitly. Each lab returns exactly five exercises only for defined results. Live questions read saved row_0_0 or mix_0_0_0, with fixed coordinate labels independent of view selection.

## View and teaching integration

ValueView embeds the existing AttentionView, then the O matrix and one selected weighted-sum table. Output selectors have labels/IDs:

- `Output batch to inspect` / `IV-25-value-batch` or `IV-26-value-batch`.
- `Output query to inspect` / `IV-25-value-query` or `IV-26-value-query`.
- `Output value feature to inspect` / `IV-25-value-feature` or `IV-26-value-feature`.

These selectors are explicitly independent from AttentionView's probability batch/query selectors and the global saved trace step. All consume the same immutable result. The selected O output exposes data-output=o[b][i][f]; complete table cells expose data-coordinate with the same active alias. Both new tables have their own labelled, focusable table-scroll region, captions and row/column headers; selection/status text does not rely on color. No accessibility/browser execution occurred.

Owner's novice wording corrections are applied: “numbers calculated from the same starting inputs,” “Saved weighted sum,” and explicit product-then-immediate-add-before-next-key language. Owner's initial full source read found the real indexing, products, running sums, selection, flags and ten answers coherent; this is source feedback only, not runtime acceptance.

Exercise order and zero-based correct option indexes are fixed for C/D alignment:

| IV25 id | Topic | Answer |
| --- | --- | --- |
| weighted-sum | Probability-weighted matching V feature, summed over keys | 2 |
| output-shape | B=1,T=3,Dk=2,Dv=1 gives [1,3,1] | 1 |
| live-weighted-output | Current saved mix_0_0_0 final running sum, without extra averaging | 1 |
| value-only-edit | WV can change V/O, preserves Q/K/scores/P | 0 |
| signed-values | (3/4)*(-2)+(1/4)*4=-1/2 | 0 |

| IV26 id | Topic | Answer |
| --- | --- | --- |
| causal-rule | Earlier/self keys j<=i | 0 |
| bidirectional-output | Default O0=(2r,1+r)/(1+2r) | 2 |
| live-allowed-count | Current row_0_0 Boolean allowed count, separate from underflow | 2 |
| prefix-isolation | Fixed earlier representations/weights and no upstream future leakage | 1 |
| empty-intersection | Causal+valid0=0 makes query 0 and whole result unavailable | 1 |

Thus IV25 answers [2,1,1,0,0]; IV26 [0,2,2,1,1]. Each question has corrective reasoning, not only a right/wrong label. The live numerical options use stored records, not rounded display values. C owns aligning the two MDX outlines to these actual questions. No MDX was written by A.

## Manual mathematics and caveats

Let a=1/sqrt(2), r=exp(a). Identity defaults give V0=(1,0), V1=(0,1), V2=(1,1). Causal P rows are (1,0,0), (1,r,0)/(1+r), (1,1,r)/(2+r). Query 0's feature products are (1,0,0) and (0,0,0), giving O0=(1,0). Query 1's products are (1/(1+r),0,0) and (0,r/(1+r),0), giving O1=(1,r)/(1+r). Query 2's products are (1/(2+r),0,r/(2+r)) and (0,1/(2+r),r/(2+r)); sequential sums give O2=(1+r,1+r)/(2+r). These constrain live arithmetic but are not hardcoded outputs or claimed binary64 serializations.

For nonsymmetric WQ[[1,2],[0,1]], WK[[0,1],[1,0]], WV[[1,-1],[2,0]], projection rows are Q=(1,2),(0,1),(1,3); K=(0,1),(1,0),(1,1); V=(1,-1),(2,0),(3,-1). Raw score rows are (2,1,3),(1,0,1),(3,1,4). Causal O0=(1,-1); O1=((r+2)/(r+1),-r/(r+1)); with Z=1+r^2+r^3, O2=((r^2+2+3r^3)/Z,-(r^2+r^3)/Z). The signed values are valid; probabilities and value coordinates are different quantities.

Default bidirectional query 0 has P=(r,1,r)/(1+2r); products (r,0,r)/(1+2r) and (0,1,r)/(1+2r) yield O0=(2r,1+r)/(1+2r). Causal query 0 with identical projections gives (1,0).

Padding-only valid2=0 retains every query. Query 0 allowed scores (a,0) have max a, terms (1,exp(-a),0), denominator 1+exp(-a), P=(r,1,0)/(1+r). Feature products (r/(1+r),0,0) accumulate the same first value throughout; (0,1/(1+r),0) accumulate 0,1/(1+r),1/(1+r). O0=(r,1)/(1+r), O1=(1,r)/(1+r), O2=(1/2,1/2). Adding causality changes only O0 to (1,0); marking valid0=0 in combined mode makes the entire result unavailable. Zero-valued valid vectors remain competitors in normalization.

At T=1 with the sole key allowed, P=1 and O=V0. Dk!=Dv keeps comparison/value axes separate. Repeated or zero values can hide changes in P, so equal O does not imply equal P. Changing only WV preserves Q/K/P; a particular O need not change if the affected inputs are zero/inactive or contributions cancel. With fixed earlier X, fixed projection weights and no prior future mixing, changing a later X cannot change an earlier causal O, while bidirectional O may change. These are conditional arithmetic facts, not a generic text-understanding claim.

Real nonnegative normalized weights imply each O coordinate lies within the extrema of allowed V coordinates. Stored probabilities and sums can round, so do not assert exact binary64 convex bounds or real shift-invariance as bitwise equivalence. Forbidden zero and allowed underflow zero remain distinct. Preserve the owner's predeclared 128eps conditioning/shift refinement; A did not adjust tolerances or execute any numerical calculation.

## Owner handoff and deferred validation

Owner integration owns shared registration/manifests/current IV25 contract/reference footprint/ledger and already supplied the AttentionView stage wording. Parent owns `tests/unit/platform/p05b-value-sensitivity.test.ts` (V3) and `tests/unit/platform/p05b-python-parity.test.ts` (V5). B owns the three canonical Python files, C the two exact-slug MDX sources, D the independent Decimal oracles, fixtures, Part-local unit/E2E sources and final independent mathematics read. A added no shared support or tests outside its seven-file ownership. Source tests are supplied by those authorized owners; none were run by A.

After the human lifts the hold, intended owner entry points are `deriveIV25`, `deriveIV26`, the canonical iv25.py/iv26.py programs, oracle/p05/iv25_decimal.py and iv26_decimal.py, fixtures/p05/iv25.json and iv26.json, tests/unit/p05/iv25.test.ts and iv26.test.ts, tests/e2e/p05/iv25.spec.ts and iv26.spec.ts, and the two owner V3/V5 sources. Cover full record key/order/metadata parity, default and nonsymmetric values, B2/T1/T2/T3, Dk!=Dv, negative/repeated/zero values, all mask families/intersections, invalid and inactive slots, allowed underflow, large common shift conditioning, WV-only edits and causal-prefix isolation. Validate native selection, full trace, input/grade resets and all ten answers in actual browsers after authorization.

Only source reads, manual algebra, stdlib text editing and read-only Git inspection were used. Read-only `git diff --check` and `git diff --no-index --check /dev/null <owned path>` inspected whitespace, including each of the seven new owned files; no whitespace diagnostics were printed. These are source-text inspections, not type or runtime validation. No tests, syntax checker, compilation, typecheck, build, devserver, browser, Playwright, screenshots, accessibility scan, install, benchmark, profiling, training, numerical Python/NumPy/Torch/reference/oracle/scratch math or fixture generation was executed. Untested runtime, type, display/layout, Python environment and cross-language rounding/integration behavior remain owner risks. IV25 requires the independent source gate before protection and genuine later V0–V6 evidence before any runtime acceptance/freeze.

0 nested agents / 0 heavy operations.

IMPLEMENTATION COMPLETE — UNVALIDATED — OWNER VALIDATION REQUIRED.
