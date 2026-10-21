# Packet B Role B — IV-32/IV-33 Python source

IMPLEMENTATION COMPLETE — UNVALIDATED — OWNER VALIDATION REQUIRED

Source implementation only, under the FluxGeo M4/M5 resource hold. Owned paths:

- `code/python/p07/ffn_reference.py`
- `code/python/p07/block_reference.py`
- `code/python/p07/iv32.py`
- `code/python/p07/iv33.py`
- `documentation/parts/p07/B_PYTHON_NOTES.md`

The four numerical sources were independently authored from the complete
AGENTS, master assignment, signed p07a/p07b contracts, packet B draft and actual
read-only component/head APIs, before reading A's new numerical implementation.
No TS, MDX, tests, fixtures, oracles, old helpers, shared files, manifests,
other-Part or other-Book sources were changed. No Git mutation. Every shell
command selected the exact absolute Book IV cwd; sibling writes used
`require_escalated` with absolute destinations. No module import/evaluation,
Python execution or numerical calculation program was run.

## Curriculum, APIs and consumers

IV-32 is **Position-Wise Feed-Forward Networks**, exact slug
`position-wise-feed-forward-networks`, prerequisites IV-30 and IV-09; objective:
apply token-independent MLP operations using shared parameters. IV-33 is
**A Complete Transformer Block**, exact slug `a-complete-transformer-block`,
prerequisites IV-29/30/31/32; objective: compose attention, residual,
normalization and FFN in order. MLP means multilayer perceptron; FFN means
feed-forward network. D=2 token features, M=3 hidden features, H attention heads
are different named dimensions.

`iv32.py` exports immutable `DEFAULT_IV32` and guarded `derive_iv32(state)`;
`iv33.py` exports immutable `DEFAULT_IV33` and guarded `derive_iv33(state)`.
Both use the unchanged component CLI: no argument selects defaults, one JSON
argument replaces the entire state, `-` reads one full JSON state from stdin.
These are future executable entry points, not commands run during authoring.

`ffn_reference.py` exports immutable `FFN_PARAMETERS`, `FFN_DEFAULTS`,
`ffn_state(state)` and `feed_forward(s,input_record,trace,prefix="ffn")` returning
`output`, `tensors`, `aliases`. `block_reference.py` exports immutable
`BLOCK_DEFAULTS`, `block_state(state)` and `transformer_block(s,trace)`;
local norm/attention/residual stages keep wrapper orchestration readable.
`transformer_block` consumes already validated state, returns all 48 tensors,
final aliases and stage aliases; it never supplies a partial success.

Actual unchanged dependencies are `code/python/p07/component_reference.py`
(`feature_norm`, `same_shape_add`, trace, tensor, finite, guard and CLI) and
`code/python/p06/head_reference.py` (`project_heads`, `attend_heads`,
`join_heads`, child trace and head defaults). IV08/25 contracts are preserved;
their sources were not touched. They are source-protected, not runtime-frozen.

C's raw-source display must show wrapper + FFN helper + component helper in
IV32, and wrapper + block helper + FFN helper + component helper + p06 head
helper in IV33. D owns independent oracle/fixture/test source; owner owns
registration and V3/V5. No duplicate tests were added in this five-file lane.

## Exact boundaries and scalar order

The local Python analogue of a plain/null-prototype JS state is an exact dict
or MappingProxyType. No subclass/missing/extra key is accepted. All inactive
slots are checked in default insertion order before any active-row selection;
booleans, numeric strings, complex and nonfinite values reject. No coercion,
clipping or implicit broadcasting is used. Defaults are immutable mappings.

IV32 has exactly 31 fields: B,T; the twelve X fields in NORM_DEFAULTS order;
then the exact seventeen FFN_PARAMETERS in signed order. B is integral 1..2,
T integral 1..3, all other raw fields finite in [-4,4]. Fixed hidden width M=3
is not an input or head count. FFN parameter order:
`f100,f101,f102,f110,f111,f112,fb10,fb11,fb12,f200,f201,f210,f211,f220,f221,fb20,fb21`.

IV33 has the actual 54 OUTPUT_HEAD_DEFAULTS keys in their original order,
with twelve X values replaced by NORM_DEFAULTS without moving those keys;
then the seventeen FFN parameters; then
`n1gamma0,n1gamma1,n1beta0,n1beta1,n1epsilon,`
`n2gamma0,n2gamma1,n2beta0,n2beta1,n2epsilon`. The existing B/T/H/Dk/Dv/mode/
validity integer bounds and shift [-10000,10000] are preserved. All raw X and
projection/FFN/norm-affine fields use [-4,4], and each norm epsilon [1e-8,4].
No mask query is dropped; validity remains shared over batches/heads.

The reusable FFN checks integral active B/T, then all seventeen finite
parameters, then float64 input, exact [B,T,2] shape and B,T,D axes, dense flat
storage and finite input values, matching A's failure precedence. It deliberately does not apply raw
chapter bounds to derived N2 or kernel parameter values. The component tensor
boundary validates storage, dimensions and axes. Actual NumPy arrays are
float64 storage; scalar float reads, explicit multiplication/addition and
finite checks determine arithmetic. No matmul, vector reduction or fused
multiply-add is used. Neither token nor batch indices enter a contraction.

For hidden feature m: product0=x0*W1[0,m], product1=x1*W1[1,m],
sum=product0+product1, preactivation=sum+b1[m]. Compute all hidden affines
b/t/m first, then all ReLUs b/t/m, then all outputs b/t/d. Each output starts
at zero; for m=0,1,2 multiply h_m*W2[m,d] then immediately accumulate that
product, and add b2[d] after all three. ReLU maps zero to zero. This is only
forward evaluation, with no derivative or update claim at a ReLU kink.

## Full ordered numeric records

All scalar trace inputs/results are detached finite dictionaries, with no
step.state. The unchanged ComponentTrace enforces at most 512 steps and
appends every flattened `${step_id}_${output_key}` after summary aliases.
Tensors serialize actual row-major values, precision 8, dtype float64 except
the actual attention allowed mask, whose dtype and values remain bool.
Teaching label/equation/explanation/provenance strings may differ between
languages; owner V5 intentionally compares their full numeric projection.

IV32 setup inputs are the complete raw validated state; outputs B,T,D=2,M=3.
The hidden step `ffn_hidden_b_t_m` inputs are b,t,m,x0,x1,w0,w1,bias, outputs
product0,product1,sum,preactivation. ReLU step `ffn_relu_b_t_m` inputs
b,t,m,preactivation, output activation. Output step `ffn_output_b_t_d` inputs
b,t,d,h0,w0,h1,w1,h2,w2,bias; outputs product0,product1,product2,
running0,running1,running2,sum,value. The serialization groups products before
running sums, though arithmetic always accumulates immediately after each
product. Aliases are all pre, all h, all f b/t/coordinate. The wrapper summary
reorders them to all f first, B,T,M, all pre, all h, then every trace output.

FFN stage-local tensor order is W1[2,3] D,HiddenFeature; b1[3] HiddenFeature;
Z and Hidden[B,T,3] B,T,HiddenFeature; W2[3,2] HiddenFeature,D; b2[2] D;
F[B,T,2] B,T,D. Its caller owns input X or N2. IV32 prepends X and has exactly
8 tensors. Hand trace counts are 1+8BT: default 25, maximum 49.

IV33 setup inputs are all 81 original fields, outputs B,T,D,H,Dk,Dv,M,mode,
n1epsilon,n2epsilon. Order is exactly LN1, actual attention, R1, LN2, actual
FFN, Y. Each norm uses unchanged `feature_norm("layer",...)` per b/t with
prefixes n1_b_t or n2_b_t. Its statistics and feature inputs/outputs retain the
actual component helper order. Each norm contributes eight tensors: Gamma,
Beta, Mean, Variance, Denominator, Centered, Normalized, final N1 or N2. Gamma/
Beta use [2]/D, statistics [B,T,1]/B,T,Statistic, feature records [B,T,2]/B,T,D.
The caller input is not inserted again into the norm stage.

Attention uses the complete 54-field head state with active X replaced by
actual N1 values. It does NOT call head_state on those derived values: N1 can
legitimately exceed [-4,4]. The unchanged projection/attention/join kernels
compute real child traces. Only child setup is omitted; every other step is
copied with `attn_` id and `Attention: ` label, retaining original equation,
explanation, operand and output order. All 22 tensors copy original shapes,
axes, dtype, precision, values and case with `Attn` prepended: in particular
`Attnallowed`, `Attnlogits`, `Attnprobabilities` retain lowercase p06 suffixes.
AttnX is exactly N1. Projected, attended and joined aliases retain that order
with `attn_` prefixed. No synthesized, averaged or recomputed head map exists.

Both residual outputs come from actual unchanged `same_shape_add`: R1 adds
original X and AttnY; Y adds R1 and F. Steps r1_b_t_d then r2_b_t_d input
b,t,d,skip,branch and output value saved from that helper, without repeating
the arithmetic for a trace. Shape AND named axes must match, no broadcast.

All 48 tensors occur as X; 8 N1; 22 attention; R1; 8 N2; 7 FFN; Y. Summary
order is all y aliases b/t/d; B,T,H,Dk,Dv,M; all n1 aliases; all attn aliases
(projected,attended,joined); all r1; all n2; all FFN aliases pre/h/f with `ff_`
prefix; every flattened full trace output. Prefixes prevent duplicate/shadowed
keys. Hand default trace count is 136. Max attention has 256 steps including
its setup, so the full max is 1+18+255+12+18+48+12=364, below 512.

## Known p06 fault-class and import boundaries

The p06 helper's NumericalFault is a distinct class from p07's component
NumericalFault. `_attention_stage` catches exactly `_head.NumericalFault` and
rethrows component `NumericalFault(error.code,str(error))`. The outer
component-guarded wrapper then returns only status=unavailable, code, reason.
No partial steps, tensors or outputs escape after FULLY_MASKED_ROW or another
known head fault. Arbitrary exceptions are not turned into successful blocks.
The actual file-relative import uses Path(__file__).resolve().parent.parent /
"p06" / "head_reference.py" and importlib's file-location module loader;
there is no process-cwd guess or sys.path change. The old helper is untouched.
This loader and exception behavior have been reviewed as source, never run.

## Manual math, limits and validation obligations

Default W1 columns produce (x0,x1,x0-x1), with ReLU per coordinate;
F0=.5*max(0,x0)+.25*max(0,x0-x1),
F1=-.5*max(0,x1)+.25*max(0,x0-x1). Thus batch0 preactivation rows are
(3,1,2),(2,2,0),(-1,1,-2), activations (3,1,2),(2,2,0),(0,1,0).
First F0 products 1.5,0,.5 and running 1.5,1.5,2 yield 2; first F1
products 0,-.5,.5 and running 0,-.5,0 yield 0. Other batch0 outputs are
(1,-1),(0,-.5); batch1 outputs (1,.5),(0,0),(0,-1.5). These are manual
real identities, not observed output or generated fixtures.

Default LN1 maps X to (.5,-.5),(0,0),(-.5,.5). With s=exp(1/4),
a=(1-s²)/(2(1+s+s²)), actual head0 values are (.5,.25,a), head1 their
negatives; actual WO gives A=(0,1),(0,.5),(0,2a). The maps coincide only
because Q/K both flip sign at these defaults, not because heads are averaged.
R1=(3,2),(2,5/2),(-1,1+2a). Let u=1/sqrt(13) and
v=(1+a)/sqrt((1+a)²+3)>0. D2 LayerNorm with epsilon3 gives
N2=(u,-u),(-1/7,1/7),(-v,v); FFN gives (u,u/2),(0,-1/14),(0,-v/2).
Then Y=(3+u,2+u/2),(2,17/7),(-1,1+2a-v/2). Epsilon3 is hand-friendly,
not a production prescription. LN1 and LN2 use separate affine parameters
and epsilons, both population feature variances and epsilon inside the root.

ReLU can discard information: equal outputs do not imply equal inputs.
Shared FFN weights do not imply forward token mixing; attention can mix
allowed tokens. W2=0 and b2=0 imply F=0 and Y=R1, not necessarily X.
WO=0 implies R1=X, while FFN(LN2(X)) can still alter Y. W1=0 alone does not
force F=0 with nonzero biases. Pre-norm and residuals guarantee no general
training/gradient stability. Tiny allowed probabilities and underflow retain
p06 semantics; forbidden probabilities remain exact zero. Cross-runtime
sqrt/exp rounding and cancellation require the owner's predeclared full-chain
conditioning/tiny-nonzero/shift budgets, not a tolerance fitted to execution.

Owner V3/V5 entry points (read as source, never run):
`tests/unit/platform/p07b-ffn-gradient.test.ts` and
`tests/unit/platform/p07b-python-parity.test.ts`. Future canonical commands
are the two wrapper CLI entry points above. Independent oracle/fixture/unit/
browser sources remain in D's ownership. V5 compares every ordered output,
step id/input/output/state absence, tensor id/shape/axes/dtype/values/precision;
IV32 dyadic cases are exact and full IV33 uses predeclared conditioned bounds.

After independent Python authoring, all four current A model sources were read
in full: `src/parts/p07/model/ffn.ts`, `block.ts`, `iv32.ts`, `iv33.ts`.
Manual source comparison agrees on defaults and field order, all validation
bounds, setup numeric schemas, every step id/input/output key order and scalar
operation, alias/flattened output order, tensor ids/order/shapes/axes/dtypes/
precision and row-major values. The FFN parameter validation was moved before
input-tensor validation to match A's competing-invalid-input precedence.
Direct-helper B/T and parameter reads use mapping.get so missing fields reach
finite and raise component NONFINITE, rather than escaping as KeyError; all
seventeen parameter checks still precede input dtype/storage/shape checks.
Both implementations use actual component norm/residual helpers and actual
p06 head stages, bypass raw bounds on derived N1, and prefix child records
without changing original tensor case. Python additionally adapts the known
separate head fault class. A's stable API/exercise note and owner V3/V5 source
were read; no current numerical contract ambiguity or requested shared fix is
known. This is manual source review, not an executed parity result. Teaching
prose strings intentionally differ; V5 omits those strings. The implementation
split differs only internally: Python's block helper owns composition, whereas
A's `deriveIV33` owns composition.

SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED

No tests, typecheck, compile, build, server, browser/Playwright, screenshots,
a11y, install, numerical Python/NumPy/Torch/reference/oracle/scratch math,
fixture generation, training, profiling or benchmark was executed. No import
or syntax compilation check was run. Runtime behavior and numeric parity
require owner validation after explicit human clearance.

0 nested agents. 0 heavy processes.

Owner follow-up finalized by source inspection: feed_forward reads both B/T
and each of the seventeen known parameters through finite(s.get(key), key).
Missing known fields therefore enter the existing component NONFINITE fault
path, matching TS undefined, without a generalized boundary or new abstraction.
Dimension checks remain first, parameter checks second, tensor dtype/storage/
shape checks third. Full numeric schemas remain unchanged. This follow-up
required no further numerical-source edit; the requested reads were already
present. Old helpers remain read-only. No imports, evaluation or runtime checks
were executed. Final handoff: 0 nested agents, 0 heavy processes.

IMPLEMENTATION COMPLETE — UNVALIDATED — OWNER VALIDATION REQUIRED
