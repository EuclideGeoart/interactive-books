# Part I — Assignment A source handoff

IMPLEMENTATION COMPLETE — UNVALIDATED — OWNER VALIDATION REQUIRED

Scope: p01, IV-01–IV-05 only. Read the signed dispatch, exact curriculum rows,
NUMERICAL_PLATFORM_API and actual numerical/UI types. Read-only HEAD observed
before authoring was `864677c249edd9d78baf035ea1a8833baae7e1f9`; the user's M1 gate
commit is `8a7d480`. The owner may advance this shared checkout independently.
No commit, index/branch/worktree mutation or integration was performed by A.

This note is a source handoff and manual derivation ledger, not runtime evidence.
Owner acceptance/static integration and all later numerical/UI validation remain
separate. The FluxGeo M4/M5 resource hold was observed throughout.

## Exact authored files

All paths are relative to:
`/media/mario-geometry/WD_SN7100_NVMe/coding-projects/interactive-books-worktrees/book-iv-development/Interactive-Neural-Networks-Transformers-LLMs-Book/`

- `src/parts/p01/model/support.ts`
- `src/parts/p01/model/iv01.ts`
- `src/parts/p01/model/iv02.ts`
- `src/parts/p01/model/iv03.ts`
- `src/parts/p01/model/iv04.ts`
- `src/parts/p01/model/iv05.ts`
- `src/parts/p01/TensorView.tsx`
- `src/parts/p01/IV01Lab.tsx`
- `src/parts/p01/IV02Lab.tsx`
- `src/parts/p01/IV03Lab.tsx`
- `src/parts/p01/IV04Lab.tsx`
- `src/parts/p01/IV05Lab.tsx`
- `src/parts/p01/chapters/from-fixed-neurons-to-learning.mdx`
- `src/parts/p01/chapters/parameters-batches-and-tensor-shapes.mdx`
- `src/parts/p01/chapters/activations-derivatives-and-saturation.mdx`
- `src/parts/p01/chapters/a-trainable-mlp-forward-pass.mdx`
- `src/parts/p01/chapters/losses-targets-and-reduction-rules.mdx`
- `code/python/p01/reference.py`
- `code/python/p01/iv01.py`
- `code/python/p01/iv02.py`
- `code/python/p01/iv03.py`
- `code/python/p01/iv04.py`
- `code/python/p01/iv05.py`
- `documentation/parts/p01/AUTHOR_NOTES.md`

No manifest was authored. No shared/global, p02/IV08, Books I–III,
test/oracle/fixture, data or license file was changed by this packet. All toy
values are self-authored and live in the models; no separate data files needed.

## Shared contract and presentation

Each model exports DEFAULT_IVNN and deriveIVNN(state:Record<string,number>), with
all normative scalar keys. Each catches faults into the shared unavailable union.
Finite/bounded input checks precede all math. Semantic dimensions/modes/classes
are integer choices; BCE labels must be exactly 0 or 1 in binary mode. MSE targets
are real bounded values. Missing/array-valued/nonfinite scalars are unavailable.

NumericalResult is the only authority for output/table/trace values. Most useful
four scalar outputs appear first and are listed below for B. Structural tensors
have row-major storage with named axes; every scalar operation output additionally
gets tensor ID `<step-id>.<output-key>`, shape [1,1], axes
`scalar_row,scalar_column`. Those are unique within each result. Precision is
metadata only. No rounded display value feeds arithmetic.

The only TS numerical support is integer-choice validation and scalar trace-to-
tensor record construction. TensorView is a rank-two layout formatter: its index
arithmetic locates stored cells; it does not evaluate a model. No generic neural
or loss engine was introduced. Actual math stays in the five chapter models.

Lab IDs are exactly IV-01 through IV-05. Every lab has five dynamic-number
corrective-feedback exercises and its own mechanism: conditional update and
parameter table; dimensions/transposes/broadcast matrices; activation/slope
comparison; two-stage MLP matrices; task-specific losses and reductions. Native
choices use the owner's NumericControl extension. Invalid results do not retain
stale exercises/projections. Trace editing/reset/history/aria-live are shared UI
behaviors and have not been exercised by A.

Every MDX imports its actual Python file raw and also shows the raw sibling helper
in an optional disclosure. Cross-book and local prerequisites use the owner's
PrerequisiteLink.astro ID resolver, so configurable origins and planned-page
suppression remain effective. No literal external URLs are required in prose.
All titles/slugs/prerequisites match the five signed plan rows. Recaps/bridges do
not invent links to unavailable later pages.

Prose has complete worked defaults, symbols/shapes, source commentary, meaningful
counterexamples and explicit limits. Static source word counts before the final
optional algebra additions were 1393/1250/1390/1263/1510 for IV01–05 respectively;
these include frontmatter/math and are not exact explanatory-word measurements.
Optional additions derive sigmoid/tanh slopes, stable BCE and multiclass NLL;
IV01 includes the explicit substitution before error-factorization. No boilerplate
was used as a substitute for a chapter explanation.

## Output interface — ordered and stable

| Chapter | First four scalar output keys | Remaining scalar keys |
| --- | --- | --- |
| IV01 | prediction, loss, nextPrediction, nextLoss | error, dW, dB, proposedW, proposedB, nextW, nextB, update |
| IV02 | z00, outputRows, outputColumns, featureCount | none; all other entries in Z/trace |
| IV03 | relu, sigmoid, tanh, sigmoidSlope | reluSlope, tanhSlope, z |
| IV04 | prediction0, prediction1, hidden00, hidden01 | none; hidden outputs are A1 activations |
| IV05 | objective, sampleLoss0, sampleLoss1, meanLoss | sumLoss, mode, reduction |

IV01 IMPORTANT: `next*` denotes the actually applied mode, not the hypothetical
proposal. Default update=0 leaves parameters/prediction/loss unchanged while
showing proposedW/proposedB. With update=1 nextW/nextB equal proposedW/proposedB.
This distinction is deliberate and needs B's fixture reconciliation.

## Stable structural tensor IDs, shapes and semantics

IV01:
- `parametersBefore`, `gradients`, `parametersProposed`, `parametersAfter`:
  [2,1], axes parameter,column; row order w,b.
- Other scalars use the trace-derived IDs described below.

IV02:
- `X`: [B,D], sample,input_feature.
- `W_col`: [H,Win], output_feature,input_feature.
- `W_row`: [Win,H], input_feature,output_feature, explicit transpose.
- `b`: [biasRows,1], output_feature,column.
- `bias_batch`: [B,H], sample,output_feature, explicit sample broadcast.
- `Z`: [B,H], sample,output_feature.
- Require D=Win and biasRows=H; each dimension is exactly 1 or 2.
  Dimensions select leading slices, not generated or silently padded arrays.

IV03:
- `activation_comparison`: [3,2], activation,quantity.
  Rows ReLU/sigmoid/tanh, columns output/slope.
- All stable sigmoid operands appear in `sigmoid` step outputs:
  sigmoidArgument, sigmoidExp, sigmoidDenominator, sigmoid.

IV04 (bias IDs clarified at owner request):
- `X`: [2,2], sample,input_feature.
- `W1_col`: [2,2], hidden_unit,input_feature.
- `W1_row`: [2,2], input_feature,hidden_unit.
- `hidden_bias`: [2,1], hidden_unit,column; scalar state keys b1,b2.
- `hidden_bias_batch`: [2,2], sample,hidden_unit.
- `Z1`, `A1`: [2,2], sample,hidden_unit, pre/post ReLU respectively.
- `W2_col`: [1,2], output_feature,hidden_unit.
- `W2_row`: [2,1], hidden_unit,output_feature.
- `output_bias`: [1,1], output_feature,column; scalar state key c only.
- `output_bias_batch`, `prediction`: [2,1], sample,output_feature.
- There is no arbitrary external matrix-input API or shape selector here;
  fixed dimensions are constructed from validated scalar fields and checked by
  tensor(). No train/training/optimizer call is performed by this chapter.

IV05:
- `scores`: [2,1] for squared/BCE, [2,3] for multiclass; axes sample and
  output_feature (squared) or class_score (classification).
- `targets`: [2,1], sample,target.
- `sample_losses`: [2,1], sample,loss.
- `probabilities`: multiclass only, [2,3], sample,class.
- Multiclass rows are exactly [a0,a1,a2] and [a2,a1,a0]. No class-axis mean.

## Stable trace IDs and numeric fields

TS and Python intend matching operation order, IDs and numeric inputs/outputs.
Human explanations/provenance are not byte-equality parity targets; Python uses
shorter wording in several places. No parity execution is claimed.

IV01 (6 steps):
- `forward`: inputs w,x,b; outputs product,prediction.
- `loss`: inputs prediction,y; outputs error,squaredError,loss.
- `gradients`: inputs error,x; outputs dW,dB.
- `proposal`: inputs w,b,eta,dW,dB;
  outputs deltaW,deltaB,proposedW,proposedB.
- `apply`: inputs update,w,b,proposedW,proposedB; outputs nextW,nextB.
- `fresh`: inputs nextW,x,nextB,y;
  outputs nextProduct,nextPrediction,nextError,nextSquaredError,nextLoss.
- All six frames have detached complete six-field state objects:
  x,y,w,b,eta,update. Original state before apply; actually applied parameters
  at apply/fresh. The update flag retains its selected value; editing a later
  state can deliberately start a new one-step computation, not a hidden loop.

IV02:
- `shapes`: inputs B,D,H,Win,biasRows; outputs outputRows,outputColumns.
- `transpose`: inputs H,Win; outputs entry0... in W_row row-major order.
- `broadcast`: inputs bias0...; outputs entry0... in bias_batch order.
- `dot-<sample>-<output>-<feature>`: inputs input,weight,priorSum;
  outputs product,sum.
- `bias-<sample>-<output>`: inputs sum,bias; output value.
- 15 steps at the complete default shape; fewer for legal leading slices.

IV03 (5 steps):
- `relu`: input z; outputs relu,reluSlope.
- `sigmoid`: input z;
  outputs sigmoidArgument,sigmoidExp,sigmoidDenominator,sigmoid.
- `sigmoid-slope`: input sigmoid; outputs sigmoidComplement,sigmoidSlope.
- `tanh`: input z; output tanh.
- `tanh-slope`: input tanh; outputs tanhSquared,tanhSlope.

IV04 (21 steps):
- `orient`: inputs the four x scalars and four w scalars;
  outputs rowWeight00,rowWeight01,rowWeight10,rowWeight11.
- `broadcast-hidden`: inputs b1,b2; outputs bias00,bias01,bias10,bias11.
- `hidden-dot-<sample>-<hidden>-<feature>`: inputs input,weight,priorSum;
  outputs product,sum.
- `hidden-relu-<sample>-<hidden>`: inputs sum,bias; outputs z,activation.
- `broadcast-output`: inputs v1,v2,c;
  outputs outputWeight0,outputWeight1,bias0,bias1.
- `output-dot-<sample>-<hidden>`: inputs activation,weight,priorSum;
  outputs product,sum.
- `output-bias-<sample>`: inputs sum,bias; output prediction.

IV05:
- Squared mode: `squared-0`, `squared-1` inputs prediction,target;
  outputs error,square,sampleLoss.
- BCE mode: `bce-0`, `bce-1` inputs z,target;
  outputs positive,targetProduct,linear,negativeMagnitude,expTerm,correction,sampleLoss.
- Multiclass: for each sample, `nll-<sample>-term-<class>` inputs logit,max,priorSum;
  outputs shifted,term,denominator; then `nll-<sample>` inputs target,max,denominator,targetLogit;
  outputs logDenominator,normalizer,probability0,probability1,probability2,sampleLoss.
- All modes end with `reduction` inputs sampleLoss0,sampleLoss1,reduction;
  outputs sumLoss,meanLoss,objective.
- Counts: 3 squared/BCE, 9 multiclass. The normalizer uses the same traced
  max+logDenominator, without a second hidden normalization call.

## Independent manual expectations — not executed measurements

IV01 default fixed mode:
- product=2, prediction=2, error=-3, square=9, loss=9/2.
- dW=-6,dB=-3; deltas=-3/4,-3/8; proposal=(7/4,3/8).
- Applied parameters remain (1,0); nextPrediction=2,nextLoss=9/2.
- Switching update to 1 applies (7/4,3/8), yielding 31/8, error -9/8,
  fresh loss 81/128.
- eta=0 is a no-op. At eta=1 and update=1: next parameters=(7,3),
  prediction=17, error=12, loss=72 > 9/2.
- Algebra: e'=(w-eta*e*x)x+(b-eta*e)-y
  =e-eta*e*x^2-eta*e=(1-eta*(x^2+1))*e.

IV02:
- X=[[1,2],[3,4]], W_col=[[1,-1],[2,1/2]], W_row=[[1,2],[-1,1/2]].
- Dot products before bias: [[-1,3],[-1,8]].
- Bias batch=[[1/2,-1/2],[1/2,-1/2]].
- Z=[[-1/2,5/2],[-1/2,15/2]].
- Full shape first four outputs=(-1/2,2,2,2).
- All dimensions=1 gives first output 1*1+1/2=3/2.
- D!=Win or biasRows!=H returns SHAPE_MISMATCH, no automatic repair.

IV03 origin:
- ReLU value 0, selected slope 0 (true derivative undefined).
- sigmoidArgument=0,exp=1,denominator=2,value=1/2,complement=1/2,slope=1/4.
- tanh=0,square=0,slope=1.
- Sigmoid derivative: e^-z/(1+e^-z)^2=s*(1-s).
- Let u=e^z,v=e^-z; tanh t=(u-v)/(u+v).
  Quotient differentiation yields ((u+v)^2-(u-v)^2)/(u+v)^2=1-t^2.
- Negative ReLU smooth region has exact slope 0; positive region slope 1.
  Finite sigmoid/tanh tails can round to endpoint/zero computed slope, whereas
  their exact analytic slopes remain positive. No finite difference at kink.

IV04:
- Hidden sample 0 sums: 1-2+0=-1; 1/2+2+1/2=3.
- Hidden sample 1 sums: -1-1+0=-2; -1/2+1+1/2=1.
- Z1=[[-1,3],[-2,1]], A1=[[0,3],[0,1]].
- Outputs: 0*1+3*(-2)+1/4=-23/4; 0*1+1*(-2)+1/4=-7/4.
- First four outputs=(-23/4,-7/4,0,3).
- Changing x00 from1 to2 makes sample0 A1=[0,7/2], prediction=-27/4;
  sample1 unchanged. Editing v1 alone has no default effect because its input
  activation is zero for both samples. Neither observation claims training.

IV05:
- Squared errors 1/4,-7/4; losses 1/32,49/32; sum25/16,mean25/32.
  First four outputs=(25/32,1/32,49/32,25/32) in default mean mode.
- Binary zero logits give expTerm1,correction ln2 and both sample losses ln2;
  sum2ln2,mean ln2. Binary y must be exactly0or1; real y=.5 is legal in squared mode.
- Multiclass zero rows give max0,terms[1,1,1],denominator3,normalizer ln3,
  probabilities[1/3,1/3,1/3], both losses ln3; sum2ln3,mean ln3.
- BCE identity: y=0 gives log(1+e^z); y=1 subtracts z. Factor e^z for nonnegative
  z to get max(z,0)-y*z+log1p(exp(-abs(z))).
- NLL identity: -log(exp(a_c)/sumexp(a))=logsumexp(a)-a_c;
  max factoring gives normalizer=m+log(sum(exp(a-m))).
- Extreme first row[-1000,1000,0] with class0=0 has finite loss near2000 even
  when its stored target probability underflows. Binary z=1000,y=0 near1000;
  z=1000,y=1 has a tiny positive analytic loss which may store as zero.

## Python entry points and parity limits

All five files support direct path invocation with no argument for defaults, a
complete JSON object positional argument, or '-' for standard input. Example
future entry point: `python code/python/p01/iv01.py`; NOT RUN. Each exports
DEFAULT_IVNN and snake-case derive_ivNN. reference.py must stay beside them.
A programmatic importer must put that directory on Python's module search path
or load it as an appropriate package; normal direct CLI invocation already does.

Math is explicitly local NumPy float64 scalar code, not validation-helper math.
Dot-product accumulation uses feature order and sample/output nesting matching
TS. Sigmoid uses the same traced operands and branch. Native tanh and exp/log/
log1p implementations can differ in low bits: use justified tolerances for
transcendentals, exact rational expectations where appropriate. Python record
shape/axes/rank/element checks use the adopted rank1–4, dimensions1–64, max4096,
nonempty unique named-axis limits. Stored data are unrounded JSON float values.

Residual source risks: Python depends on NumPy availability and its floating-point
error settings; underflow in stable extreme-logit exponentials is a legitimate
zero term, not a promised positive probability. Error wording and metadata
provenance differ by language; do not mistake those for numeric parity. Syntax,
MDX component interoperability, types, native select behavior, visual overflow,
keyboard/focus/reset/replay and accessible announcements remain unvalidated.
Updated IV01 parameters can exceed subsequent input bounds; the actual computed
result is finite and not clamped, while a next edit must supply valid bounded
starting state. Scalar-only IV04 intentionally cannot accept arbitrary matrices.

## Owner/B integration and deferred verification

Owner alone registers the five chapters in p01/manifest.json, integrates any shared
changes and commits. No additional shared API change is requested. Existing
LessonLab, NumericControl.choices, PythonSource and PrerequisiteLink were read
and consumed through their declared interfaces.

B owns independent oracle/fixture/unit/E2E sources. A did not read/copy/modify
those sources and does not certify their current filenames or results. Intended
later coverage is under oracle/p01/, fixtures/p01/, tests/unit/p01/ and
tests/e2e/p01/. B can reconcile via the output/tensor/trace contracts above.

Later owner validation should include default Fractions and independent Decimal
nonlinear expectations, invalid/noninteger dims/modes/classes, BCE label domain,
real MSE labels, missing/nonfinite scalar rejection, legal slices and mismatched
bias shapes, branch/kink/saturation behavior, fixed/updated frame edits, zero and
large eta, sum/mean relation, shifted/extreme logits, TS/NumPy numeric trace
parity, 25 feedback questions, raw Python/helper rendering, configurable origin
links, responsive matrices and native selects, accessible reset/navigation and
root/subpath/offline routing. No tolerance, fixture or source baseline is declared
accepted by A.

Skipped by explicit user hold: tests, numerical/oracle/Python execution, scripts,
fixture generation, typechecks, builds, installs, dev servers, browsers, training,
benchmarks and all external calls. Only bounded source/prose writes/reads,
lexical source word counts and narrow read-only Git inspection were used.

IMPLEMENTATION COMPLETE — UNVALIDATED — OWNER VALIDATION REQUIRED
