# Role B — Part VII packet A Python source

IMPLEMENTATION COMPLETE — UNVALIDATED — OWNER VALIDATION REQUIRED

Source-only implementation; runtime acceptance is deferred. Owned files:
`code/python/p07/component_reference.py`, `code/python/p07/iv30.py`,
`code/python/p07/iv31.py`, and this note. No TS, MDX, test, fixture, oracle,
manifest, shared-source, old-Part or other-Book writes. No Git mutation.
All commands explicitly used the full Book IV workdir; sibling writes used
`require_escalated`. No lesson module was imported or executed.

## Curriculum, entry points and consumers

- IV-30 **Residual Connections and Gradient Paths**:
  `residual-connections-and-gradient-paths`, prerequisites IV-29 and IV-09.
- IV-31 **Layer Normalization and RMS Normalization**:
  `layer-normalization-and-rms-normalization`, prerequisites IV-30 and VIII.3.

Keep the three Python files beside one another. `iv30.py` exports immutable
`DEFAULT_IV30` and guarded `derive_iv30(state)`; `iv31.py` exports immutable
`DEFAULT_IV31` and guarded `derive_iv31(state)`. No CLI argument uses defaults;
one JSON argument replaces the full state; `-` reads the full JSON from stdin.
Neither wrapper updates parameters or trains. The helper exports
`RESIDUAL_DEFAULTS`, `NORM_DEFAULTS`, `component_state(state, stage)`,
`component_trace()`, `same_shape_add(identifier, left, right)` and
`feature_norm(kind, prefix, x, gamma, beta, epsilon, trace)`, plus the small
finite/guard/tensor/CLI utilities used only in these owned files.

C must display both actual wrapper and helper raw source through PythonSource.
D owns independent unit/oracle/fixture sources. Owner owns registration and V3/V5.
The future IV33 kernel caller supplies derived token rows to `feature_norm`;
that kernel validates finite width-two lists without imposing chapter raw bounds.

## Boundaries and ordered records

`component_state` accepts plain dicts or immutable mapping proxies, Python's
local analogue for the plain/null-prototype JS state boundary. It validates
exactly all 33 IV30 or 19 IV31 keys in declared default insertion order before
selecting any active X/g field. No bool/string coercion, clipping or broadcasting.
B/T/residual are integral choices; all inactive scalars are checked. Raw
X/gamma/beta and IV30 scalar fields lie in [-4,4]; wrapper epsilon is [1e-8,4].
Unsupported stages reject. Kernel epsilon only requires finite and positive.

`tensor` requires a dense flat Python list, 1–4 uniquely named nonempty axes,
dimensions 1–64 and at most 4096 values, then checks every finite scalar.
Python lists have no JS sparse holes; missing/None/non-numeric elements cannot
silently become zeros. `same_shape_add` explicitly rejects each non-float64 dtype,
revalidates each operand through that boundary, then compares full shape AND
axis labels. Equal element counts with different shapes or axis labels fail
SHAPE_MISMATCH. Output values/shape/axes are detached new lists. It never relies
on NumPy broadcasting. IV30's actual Y and dX come from this helper's results.

NumPy stores shaped float64 arrays, but all arithmetic uses Python float scalars
with explicit individual products and additions. No matmul, reduction, fused
multiply-add or hidden normalization. Every trace input and result is a new
finite dictionary; each step lacks `state`; the 512-step cap remains explicit.
Results put summary aliases first, then all `${step_id}_${output_key}` fields.
Tensor values serialize row-major, all dtype float64 and precision 8.

IV30 records: setup; all branch b/t/d; all residual b/t/d; all probe b/t/d;
all backward b/t/d; weight gradients d/e then b/t; bias gradients e then b/t.
Branch inputs b,t,d,x0,x1,w0,w1,bias and outputs product0,product1,sum,branch.
Residual inputs b,t,d,x,branch,residual and outputs skip,value. Probe inputs
b,t,d,g,y,previous and outputs product,running. Backward inputs
b,t,d,g0,g1,w0,w1,g,residual and outputs
product0,product1,branchGradient,skipGradient,gradient. Weight-gradient inputs
b,t,d,e,x,g,previous and outputs product,running. Bias-gradient inputs
b,t,e,g,previous and output running. All sums start at 0 and accumulate in the
signed order. Aliases L,B,T,residual; all y; all dx; all gw; all gb. Tensor order:
X,W,b,g,F,Skip,Y,dXBranch,dXSkip,dX,dW,db; named feature axes for W/dW are
InputD,OutputD; b/db use OutputD; all token tensors use B,T,D.

IV31 records: setup; all LN rows b/t, each statistics then feature0/feature1;
then all RMS rows b/t likewise. LN statistics keys:
sum,mean,centered0,centered1,square0,square1,squareSum,variance,
variancePlusEpsilon,denominator. RMS statistics keys:
square0,square1,squareSum,meanSquare,meanSquarePlusEpsilon,denominator.
Statistics inputs x0,x1,epsilon. Feature inputs d,source,denominator,gamma,
then beta only for LN; outputs normalized,scaled,value. Aliases:
B,T,epsilon; all ln; all rms; mu,var,ms interleaved per b/t. Tensor order:
X,gamma,beta,mean,variance,lnDenominator,centered,LNNormalized,LN,
meanSquare,rmsDenominator,RMSNormalized,RMS. Per-token statistics have
shape [B,T,1], axes B,T,Statistic. Gamma/beta have shape [2], axis D.

## Manual mathematics and caveats

With F_e=X0*W0e+X1*W1e+b_e and a=residual,
L=sum_bte g_bte*(a*X_bte+F_bte). Differentiating the scalar gives
`dX_d=(g0*Wd0+g1*Wd1)+a*g_d`, `dW_de=sum_bt X_d*g_e`,
`db_e=sum_bt g_e`. Forward d denotes an output column; backward d denotes
an input row. Both products precede the corresponding sum; bias is added last.
Shared parameter sums do not imply forward mixing across tokens or batches.

At default F=(1/2,0),(0,-1/2),(1/2,-1/2) and Y=(3/2,0),(0,1/2),(3/2,1/2).
Probe terms are 3/2,0,0,1,3/2,1, so L=5. Branch dX=(1/2,-1), skip=(1,2),
total=(3/2,1). Both dW rows are (2,4), db=(3,6). Switching only residual to 0
leaves F/dW/db unchanged, gives L=-1 and dX=(1/2,-1). W=-I with residual=1
cancels the input gradient; W=I doubles g. A residual path guarantees neither
nonzero gradients nor training stability. L is signed and g is fixed, not a target.

For width two, manual identities are mu=(a+b)/2, var=(a-b)^2/4 and
meanSquare=(a²+b²)/2. The production reference deliberately uses centered
squares for LN, separate from D's independent variance identity. Default LN
means 2,2,0; variances 1,0,1; denominators 2,sqrt3,2; rows
(1/2,-1/2),(0,0),(-1/2,1/2). RMS meanSquares 5,4,1;
denominators sqrt8,sqrt7,2; rows (3/sqrt8,1/sqrt8),
(2/sqrt7,2/sqrt7),(-1/2,1/2). Constant LN maps to beta; constant nonzero
RMS generally remains nonzero. LN is feature-only population normalization;
even preaffine variance is var/(var+epsilon), not generally 1. Affine gamma/beta
can alter both output mean and scale. RMS uses scale only and ignores beta,
though it still validates beta. Epsilon is inside sqrt and strictly positive;
its default 3 is pedagogical, not a production hyperparameter recommendation.
Epsilon breaks exact rescale invariance; RMS is not generally shift invariant.
Cross-runtime sqrt rounding and cancellation require the owner's declared
512eps/relative-only tiny-nonzero budgets; no tolerance was fitted to execution.

## Final source alignment and deferred owner validation

Owner V3/V5 test sources `tests/unit/platform/p07a-residual-gradient.test.ts`
and `p07a-python-parity.test.ts` were read, never run. V5 compares full ordered
numeric outputs/step inputs/step outputs and tensor id/shape/axes/dtype/values/
precision, omitting teaching prose. A's helper `components.ts` was read before
writing this source. After authoring, all three current A files
`src/parts/p07/model/components.ts`, `iv30.ts` and `iv31.ts` were reread in full.
Manual source comparison agrees on default key order and values, validation
bounds, every step id/input/output key and scalar operation, flattened output
order, alias order, tensor ids/order/shapes/axes/dtypes/precision. IV30's actual
Y and dX both use the same-shape helper. There is no current concrete numerical
contract ambiguity or requested shared fix. This is source review, not an
executed parity result. The hand-counted maximum trace lengths are 85 for IV30
and 37 for IV31, below 512. Teaching labels/equations/explanations/provenance
are equivalent Python teaching prose, not identical strings; V5 deliberately
excludes those strings. NumPy internal shapes differ from TS flat storage;
serialized tensor values use the same row-major coordinate order.

SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED

No numerical reference/oracle/scratch calculation, fixture generation, import
check, py_compile, tests, typecheck, compile, build, server, browser, Playwright,
screenshot, accessibility scan, install, training, profiling or benchmark ran.
D owns tests, so this lane adds no duplicate test source. No shared change requested.
All runtime behavior and parity remain owner-validation obligations after clearance.

0 nested agents. 0 heavy processes.
