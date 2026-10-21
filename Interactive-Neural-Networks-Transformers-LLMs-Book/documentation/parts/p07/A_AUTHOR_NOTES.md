# Packet A source implementation handoff

IMPLEMENTATION COMPLETE — UNVALIDATED — OWNER VALIDATION REQUIRED

SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED

Role A source only, baseline `20bdc50a30ed0b9099e6bb161b028b593983d195`. All commands explicitly used the full shared Book IV workdir; sibling writes used require_escalated and absolute paths. No Git mutation, manifests, shared code, old Parts, other Books, Python, MDX or test-source writes. 0 nested agents / 0 heavy executions.

## Exact owned paths

- `src/parts/p07/model/components.ts`
- `src/parts/p07/model/iv30.ts`
- `src/parts/p07/model/iv31.ts`
- `src/parts/p07/IV30Lab.tsx`
- `src/parts/p07/IV31Lab.tsx`
- `src/parts/p07/ComponentsView.tsx`
- `src/parts/p07/controls.ts`
- `documentation/parts/p07/A_AUTHOR_NOTES.md`

Exact curriculum identities: IV-30 Residual Connections and Gradient Paths, slug `residual-connections-and-gradient-paths`, prerequisites IV-29/IV-09; IV-31 Layer Normalization and RMS Normalization, slug `layer-normalization-and-rms-normalization`, prerequisites IV-30/VIII.3. Lead owns registration; C owns exact chapter MDX imports and Python display.

## Stable APIs and saved numeric contracts

`model/iv30.ts` exports `DEFAULT_IV30`, `deriveIV30`; `model/iv31.ts` exports `DEFAULT_IV31`, `deriveIV31`. Defaults are frozen; derive functions return the platform NumericalResult with explicit unavailable faults.

`model/components.ts` exports `RESIDUAL_DEFAULTS`, `NORM_DEFAULTS`, `sameShapeAdd(id,left:TensorRecord,right:TensorRecord):TensorRecord`, `componentState(state,stage:30|31)`, `componentTrace()`, `ComponentTrace`, and `featureNorm(kind:'layer'|'rms',prefix:string,x:number[],gamma:number[],beta:number[],epsilon:number,trace:ComponentTrace):{values:number[],normalized:number[],statistics:Record<string,number>}`.

State checks require the exact 33/19 own fields on a plain/null-prototype object, including all inactive fields, no coercion. B/T and residual require integer choices. Every input uses signed bounds before active selection. Unsupported stages reject. Trace clones finite inputs/outputs, flattens every output key, caps at 512 and never writes step.state. Manual maximum counts: IV30 1+14BT=85, IV31 1+6BT=37.

sameShapeAdd explicitly rejects every non-float64 dtype before calling the existing tensor boundary for dense finite shape/axes/values validation. It compares full dimensions AND named axes, rejects same-size incompatible shapes with SHAPE_MISMATCH, never broadcasts, and returns detached output through tensor. Both actual Y and dX use this helper. featureNorm validates all three dense width-two finite arrays, including beta for RMS; epsilon must be finite and strictly positive. It imposes no raw chapter bounds on finite derived x, allowing IV33 reuse. Every intermediate product/sum/division/sqrt/affine result is checked finite.

Signed p07a step IDs, input/output fields, operation order, tensor order and flattened trace keys are preserved. IV30 setup is followed by all branch b/t/d, residual b/t/d, probe b/t/d, backward b/t/d, weight d/e then b/t, bias e then b/t. Summary aliases are L,B,T,residual; all y; all dx; all gw; all gb; then all flattened step outputs. Tensor order X,W,b,g,F,Skip,Y,dXBranch,dXSkip,dX,dW,db. All float64, precision8; row-weight axes InputD,OutputD.

IV31 calls all LN rows b/t first, then all RMS rows; each call saves statistics then feature0/1. Prefixes ln_b_t/rms_b_t. Summary aliases B,T,epsilon; all ln; all rms; then mu,var,ms interleaved pertoken; then flattened trace outputs. Tensor order X,gamma,beta,mean,variance,lnDenominator,centered,LNNormalized,LN,meanSquare,rmsDenominator,RMSNormalized,RMS. Statistics use [B,T,1] with B,T,Statistic; no fake rank0 tensor. All float64, precision8.

## Ten final exercise IDs and corrective outlines

Each lab has five graded questions through LessonLab. Live options use actual saved values and bounded-value +/-1 distractors, so their displayed numeric choices remain distinct. Editing resets answers. View selectors do not change the named question coordinate.

| Lesson | Exercise ID | Corrective outline |
|---|---|---|
| IV30 | residual-path | Identity adds residual*g to the branch VJP; g is an editable fixed linear-probe derivative, not a target. |
| IV30 | shape-add | [1,2,2] and [1,1,4] cannot add despite equal counts; both exact dimensions and axis names must match. |
| IV30 | live-branch | Use saved residual_0_0_0 inputs/output: skip=residual*x; value=skip+branch. Always [0,0,0], independently of view selectors. |
| IV30 | residual-toggle | Changing only residual leaves F,dW,db unchanged; Y,L,dX may change, with zero-change special cases possible. |
| IV30 | cancellation | W=-I,residual=1 gives -g+g=0; W=I doubles g. The path supplies no stability guarantee. |
| IV31 | feature-axis | Only X[b,t,0],X[b,t,1] enter that row’s statistics; no token/batch mixing. |
| IV31 | population-variance | Specific row (3,1): mean2, deviations(1,-1), population variance(1+1)/2=1, not sample variance2. |
| IV31 | live-ln | Use saved ln_0_0_feature_0 source/denominator/gamma/beta: normalized, scaled, then value. Always [0,0,0]. |
| IV31 | beta-edit | beta0 affects only LN feature0; all RMS values and all statistics stay unchanged. RMS validates beta but never uses it. |
| IV31 | constant-row | (2,2),gamma1,beta0,epsilon3 gives LN(0,0), RMS(2/sqrt7,2/sqrt7). LN need not have unit variance. |

The outlines were made available promptly and owner reported sharing them with B/C. C should align its corrective prose to the actual final labs above.

## Manual mathematics and caveats

For F_e=X0*W0e+X1*W1e+b_e and a=residual, L=sum_bte g_bte*(a*X_bte+F_bte). Differentiating gives dX_d=(g0*Wd0+g1*Wd1)+a*g_d, dW_de=sum_bt X_d*g_e, db_e=sum_bt g_e. Forward d selects an output column; backward d selects an input row. Shared gradient sums arise from parameter reuse, not forward token mixing. No averaging or training update is present. L is an actual signed scalar probe; g is fixed while differentiating.

At default F=(1/2,0),(0,-1/2),(1/2,-1/2), Skip=X, Y=(3/2,0),(0,1/2),(3/2,1/2). Probe products 3/2,0,0,1,3/2,1 sum to L=5. Branch dX=(1/2,-1), skip=(1,2), total=(3/2,1) pertoken. dW rows(2,4),(2,4),db(3,6). Residual0 yields L=-1 and dX=(1/2,-1), leaving F,dW,db unchanged. W=-I cancels, W=I doubles; no gradient-stability guarantee follows.

For width2, mu=(a+b)/2 and population variance=(a-b)^2/4; production LN deliberately uses centered squares, separate from the independent authority’s difference-square identity. RMS meanSquare=(a²+b²)/2. Default LN means2,2,0; variances1,0,1; denominators2,sqrt3,2; outputs(.5,-.5),(0,0),(-.5,.5). Default RMS meanSquares5,4,1; denominatorssqrt8,sqrt7,2; outputs(3/sqrt8,1/sqrt8),(2/sqrt7,2/sqrt7),(-.5,.5).

Scale-only RMS has neither centering nor beta addition. Constant LN maps to beta; constant nonzero RMS need not vanish. Before affine LN variance is var/(var+epsilon), generally below1; gamma/beta can further change mean and scale. LN additive-shift invariance is a real identity subject to stored rounding and raw bounds; RMS is not generally shift invariant. Epsilon is inside sqrt, positive; default3 is pedagogical, not a production recommendation. Positive epsilon breaks exact positive rescale invariance. No normalization-gradient or training guarantees are made. Sqrt/division rounding, tiny nonzero results and cancellation still need the owner’s predeclared independent budgets during later validation.

## UI and source-only review

Existing LessonLab supplies reset, native grouped matrix controls, validation/invalid state, detached platform trace handling, grading, aria-live updates and full tensor inspector. The new ComponentsView uses actual saved step inputs/outputs and tensors. It has native keyboard batch/token/output-feature selectors, every table in a labelled focusable scroll region, current trace-step marking, all forward residual additions, full signed probe, separate input-gradient branches and all shared weight/bias running sums. LN/RMS views show all saved statistics and both feature affines for the selected row, with actual perbatch tensors for every row. No numerical derivation engine is duplicated in UI.

Source reads compared the core contract with owner V3 `tests/unit/platform/p07a-residual-gradient.test.ts`, owner V5 `tests/unit/platform/p07a-python-parity.test.ts`, and B’s `component_reference.py`/A_PYTHON_NOTES. Signed aliases, operation order and ordered numeric schemas align on inspection; this is not an executed parity result. No shared fix requested. No duplicate test source: D/owner own independent tests and authorities.

## Deferred checks

UNEXECUTED: all unit/E2E tests, V3 differences, V5 Python/TS parity, independent Fraction/Decimal authorities, fixtures, import/compile/typecheck/build, server/browser/Playwright/screenshots/accessibility, installation, numerical scratch calculations, training, profiling and benchmarks. Owner must validate the helper boundaries, all B/T choices, model records, live-question reset/selector behavior, keyboard controls and rendered layouts after explicit human clearance. Source review and cheap Git reads confer no runtime acceptance.

0 nested agents. 0 heavy executions.
