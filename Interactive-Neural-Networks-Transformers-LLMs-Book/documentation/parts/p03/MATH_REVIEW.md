# Part III independent mathematical assurance — IV-16–IV-18

B Sol Extra High, 2026-10-21. Signed documentation/dispatch/p03.md and exact
curriculum rows 16–18 read. Work stays in the one locked native worktree.
No numerical/reference/oracle/test/build/typecheck/browser execution is authorized.
All sources below are authored and unvalidated. No Git mutations by B.

## Independence record — hand derivation BEFORE reading A implementation

IV-16: define indicator S[b,t,r]=1 if id[b,t]=r, else 0. Every retrieved
coordinate is X[b,t,d]=sum_{r=0}^2 S[b,t,r] E[r,d]. Exactly one summand survives.
Default IDs (2,0,2) give row features ((1,1),(1,0),(1,1)), shape [1,3,2].
With B=2 the second sequence (1,2,0) gives ((0,1),(1,1),(1,0)).
With T=1 both sequences retain their first row; inactive IDs must still validate.
Changing E[2,0] from 1 to -2 changes both default matching first coordinates to
-2, while E[0] and every nonmatching output stay unchanged. IDs are discrete
selectors; no derivative or multiplication by ID magnitude exists. Equal row
values do not imply output arrays alias parameter storage or each other.

IV-17: A=(a0,a1), B=(b0,b1). D=A dot B; nA=sqrt(a0²+a1²),
nB=sqrt(b0²+b1²); distance=sqrt((a0-b0)²+(a1-b1)²).
For nonzero norms C=sum_d (A_d/nA)(B_d/nB); for either zero norm C is
UNAVAILABLE. Defaults give D=1, nA=1, nB=sqrt(2), distance=1, C=1/sqrt(2).
Hand cases: (1,0),(2,0): D=2,norms=(1,2),distance=1,C=1;
(1,0),(0,1): D=0,distance=sqrt(2),C=0;
(1,0),(-1,0): D=-1,distance=2,C=-1;
(-1,-1),(-2,-2): D=4,norms=(sqrt(2),2sqrt(2)),distance=sqrt(2),C=1.
A quarter-turn R(x,y)=(-y,x) preserves dot, distance and cosine, while changing
coordinates. Independent symbolic expansion cancels cross terms in R^T R=I.
For A=(epsilon,0),B=(epsilon,epsilon), epsilon>0, C=1/sqrt(2) even when
binary64 nA*nB or the unnormalized dot underflows. Norm components must be
normalized before multiplication. Binary64 subnormal norms can themselves round;
real unit-length identities do not guarantee exact machine cosines or clipping.

IV-18: let I[t,r] be the discrete ID indicator. Objective
L(E,u,b)=1/T sum_t [softplus(z_t)-y_t z_t],
z_t=b+sum_{r,d} I[t,r] E[r,d] u_d.
Independently differentiate this scalar objective for EACH row/feature:
partial L/partial E[r,d]=u_d/T sum_t I[t,r](sigmoid(z_t)-y_t).
No reverse/scatter implementation is needed to establish this formula.
partial L/partial u_d=1/T sum_t (sigmoid(z_t)-y_t) sum_r I[t,r]E[r,d];
partial L/partial b=1/T sum_t(sigmoid(z_t)-y_t).
All partials refer to the SAME old parameter tuple. A simultaneous step subtracts
eta times each partial, then evaluates the entire objective at the new tuple.
No averaging by row occurrence count is allowed: only the objective divisor T.

Default z=(0,0,0),p=(1/2,1/2,1/2),L=ln(2), and dZ=(-1/6,1/6,-1/6).
Row0 indicator sum is +1/6; row1 empty sum is 0; row2 sum is -1/3.
Thus dE=((1/6,0),(0,0),(-1/3,0)); dU=(-1/6,-1/3), dB=-1/6.
At eta=1/4, E0'=(23/24,0),E1'=(0,1),E2'=(13/12,1),
u'=(25/24,1/12), b'=-23/24. Fresh row2 logit is
(25/24)(13/12)+1/12-23/24=(325+24-276)/288=73/288.
Fresh row0 logit is (25/24)(23/24)-23/24=(575-552)/576=23/576.
Fresh objective is [2 log(1+exp(-73/288))+log(1+exp(23/576))]/3.
Those exact expressions, not fabricated measured digits, are fixture authority.
At z=0 two identical IDs with opposite labels give (-1/4,+1/4), hence ALL
row, classifier and bias gradients cancel. Identical positive labels reinforce:
row2 dE=(-1/2,0),dU=(-1/2,-1/2),dB=-1/2 for T=2.
At T=1 with default ID2,y1: dE2=(-1/2,0),dU=(-1/2,-1/2),dB=-1/2;
E2'=(9/8,1),u'=(9/8,1/8),b'=-7/8, fresh z=33/64.
Eta=0 leaves all parameters unchanged for every step. Unseen row1 is unchanged
exactly, including across repeated steps; gradients must still be explicitly zero.

Stable real authority uses q=exp(-abs(z)), logarithm log1p(q), and sign-aware
residuals: z>=0 gives residual (1-y-y*q)/(1+q); z<0 gives
(q-y-y*q)/(1+q). This avoids discarding a positive-label small negative tail.
BCE=log1p(q)+(z if y=0 and z>=0 else -z if y=1 and z<0 else 0).
For z=36,y=1 its real derivative is -exp(-36)/(1+exp(-36)), strictly negative;
a later larger positive logit can round sigmoid to 1, making stored p-y zero. Decimal authority
retains the real tail; separate machine assertions disclose rather than hide it.

## Scope and fixed comparison policy

B owns only NEW oracle/p03/{iv16_fraction,iv17_decimal,iv18_decimal}.py,
fixtures/p03/iv{16,17,18}.json, tests/unit/p03/iv{16,17,18}.test.ts,
optional tests/unit/p03/support.ts, tests/e2e/p03/iv{16,17,18}.spec.ts,
optional tests/e2e/p03/support.ts, and this review. No shared edits, manifests,
ledger, old sources, Books I–III, integration or Git writes. Parent owns V3/V5.
No duplicate A model is authored. Sources check records and literal hand cases.

Integer IDs, shapes/axes/dtypes, exact zeros and untouched rows are exact.
Dyadic literal gather/default expectations are exact; non-dyadic rational steps
use a fixed 128*binary64-epsilon relative budget plus 128eps absolute only for
magnitudes at least 1e-12. Tiny nonzero values require nonzero actual values and
relative-only comparisons. Number.MIN_VALUE comparisons use exact equality when
the relative budget underflows. Conditioned transcendental quantities use the
same predetermined budget; ill-conditioned cancellations and rounded/subnormal
norms are separate disclosed machine cases, never a widened post hoc tolerance.
Decimal calculations use independent high precision exp/ln, no NumPy/Torch/model
imports; sign-stable residuals and a small-argument log1p series retain tails.

## Final-review scope established before implementation read

Read A sources only after this independent record. Review all three model/UI/
chapter/Python/helper sources and fifteen exercises. Read owner LessonLab patch
and reason about old three-argument projections. Author actual both-coordinate
pointer/letterboxing/cancel/reset/numeric-equivalence E2E assertions. Review the
parent supporting V3/V5 suites when available. Every check remains source-only.

## Owner refinements received during independent authoring

The owner supersedes naive raw-hypot normalization with scale=max(abs coordinates),
scaled=v/scale, unit=scaled/hypot(scaled). This preserves real cosine and handles
A=B=(MIN_VALUE,MIN_VALUE): displayed norm may round to MIN_VALUE, dot to zero,
but scaled unit coordinates remain approximately 1/sqrt(2) and cosine near 1.
No clipping is allowed. Tests declare this literal machine case independently.
The scaled calculation is model-owned; the Decimal real authority stays unchanged.
The real residual at z=36 is strictly negative and already poorly conditioned
against stored p-1. No relative-tail comparison against that subtraction is made.
A valid two-step state E0=(4,4),u=(4,-4),b=-4,T=1,id0=0,y0=1,eta=1
creates a later logit above50: with s=sigmoid(4), new E0=(4+4s,4-4s),
u=(4+4s,-4+4s),b=-4+s, so z'=64s-4+s=65s-4>50
(s>9/10). Stored p-1 can then be exactly zero while stable loss is positive.
The tail source case explicitly distinguishes that machine record from the
strictly nonzero real Decimal derivative; neither uses a widened error budget.

Owner caught the missing eta override in the authored saturation self-check;
the source now explicitly sets Decimal eta=1, matching the hand state above.
With eta=1/4 the next logit would instead be (65/4)s-4<12.25, so the >50
assertion would be invalid. This was a source finding, corrected without execution.

## Authored test-source refinements from owner review

The IV17 letterboxing test now sizes its forced 2:1 SVG to
min(560,parent.clientWidth), with height=width/2 and max-width100%, so pointer
targets remain inside mobile as well as desktop viewports. This still tests the
actual screen matrix and a genuinely non-square client rectangle. Pointer moves
assert both model inputs, result tensors, endpoint attributes, coordinate table,
score agreement, trace reset and cleared grading; captured mutation observations
reject mixed old/new coordinate pairs. Cancel releases capture and stops edits;
a subsequent B drag outside the visible square checks both explicit bounds.

The owner identified a locator-scoping error before execution: a filter(has)
locator prefixed with details would search for details INSIDE each .tensor. The
helper now selects the semantic exact tensor heading inside the opened inspector
and its direct parent, and asserts one match with class tensor. No product or
shared file was changed. Transcendental loss identity checks keep the fixed budget;
eta0 histories require exact equality to their actual initial stored loss.

B's own follow-up source review caught a vertical pointer-target risk: selecting
trace/exercise controls can scroll the plane away after initial sizing. The
letterboxing test now scrolls the plane into view AGAIN immediately before
reading client coordinates and delivering the gesture. Numeric/tensor helpers
also reject empty displayed text before numeric conversion, avoiding Number('')
masquerading as a computed zero. All edits remain authored, never run.

## Final independent A source and teaching review

All A sources were read completely after the independent derivations above:
model/{embedding,iv16,iv17,iv18}.ts; IV16Lab.tsx, IV17Lab.tsx, IV18Lab.tsx,
GeometryView.tsx; all three exact-slug MDX chapters; all four code/python/p03
files including embedding_reference.py; and AUTHOR_NOTES.md. Final changed
wrapper, pointer, normalization, operand, ID-renumbering and conflicting-label
passages were reread after owner/A corrections. These are read-only source
conclusions, not test results or evidence of rendering.

- IV16 validates all fourteen fields, including inactive IDs; strict own keys,
  finite bounds and integer choices precede lookup. Each coordinate trace carries
  b,t,ID,row,feature,rowValue. IDs are int32 [B,T], E is float64 [Vocab,D], X is
  float64 [B,T,D], with detached row-major buffers. One parameter row may supply
  repeated output copies. Vocabulary and both batch shapes are concrete, with
  no multiplication by IDs or derivative of integer addresses.
- IV17 validates four actual coordinates and derives all table/SVG components,
  products, raw hypot lengths and distance from the one numerical record.
  Zero-norm cosine is absent with flag0, rather than zero. Max-coordinate-scaled
  unit directions handle two-component subnormals without clipping. Real versus
  raw binary64 identities are explained in trace and prose. Actual CTM inversion
  accounts for letterboxing and flips y; one patch carries both coordinates.
  Explicit pointer bounds, capture/release/cancel and pointer-identity-guarded
  lost capture are present. Four labelled native numeric inputs are equivalent
  keyboard controls. Each projection table has its own labelled focusable scroll
  wrapper; final IV16 single-opening/single-closing wrappers are balanced by
  source inspection, with no extra closing div left.
- IV18 validates eighteen fields before active selection. Each active old-snapshot
  logit/probability/stable BCE is stored; mean scaling occurs once over T. All
  per-position contributions and running row/readout/bias sums precede the full
  simultaneous E/u/b update. Update-step operands include every old parameter,
  completed gradient and eta. New features, logits and mean loss are computed
  from each actual new tuple. History stores detached full arrays, including
  unclamped finite values outside editor bounds. Initial gradients and losses
  remain explicitly initial while final parameters and loss are labelled final.
  No partial state advertises an invalid editable restart; all step.state fields
  are omitted. Unseen rows receive exact zero data gradients and stay unchanged.
- Python/helper sources validate the same complete replacement states, reject
  bool/nonfinite/malformed/inactive bad inputs, and preserve explicit binary64
  operation order. NumPy stores arrays, while scalar finite checks, snapshot
  serialization and fresh forwards retain the same numerical semantics. The
  canonical no-argument/full-JSON/'-' CLI is present and was never invoked.
- Each chapter matches its plan identity/prerequisites and supplies a gentle
  motivation, defined symbols and shapes, real editable mechanism, complete
  default arithmetic, why derivation, commented actual Python and full raw helper
  display, counterexamples and limits, recap and bridge. IV16 now correctly says
  renaming labels changes no coordinates and vector-preserving ID renumbering
  requires a consistent permutation of mapping AND table rows. IV17 separates
  lengths/dot/distance/directions and actual machine arithmetic from ideal
  identities. IV18 derives every default partial and fresh logit/loss expression
  without invented measured digits, explains averaging/scatter/simultaneity,
  cancellation, unseen rows, eta0, multiple steps and saturation.
- Final balanced-conflict addition is correct: with one shared probability p and
  opposite balanced labels, L=-log(p(1-p))/2, p(1-p)=1/4-(p-1/2)^2. Minimum
  real mean loss is ln2 at p=1/2; summed parameter gradients vanish there despite
  positive individual losses. A's exercise-5 explanation retains the same correct
  answer and explicitly attributes this to conflicting targets for a model with
  no sequence context.

All fifteen exercises and corrective explanations were inspected individually:
IV16 index/shape/current X coordinate/repeated-row edit/invalid ID;
IV17 direction/current dot/default distance/positive scaling/zero direction;
IV18 discrete routing/current initial dE20/exact13/12 update/unseen row over
three steps/repeated-ID opposite-label cancellation. The authored E2E tests
select both a wrong and correct answer for each, check meaningful explanations,
and verify that numeric edits/drag/reset clear grading and restart the trace.
No question relies on an unlabelled last-step gradient or fictitious semantic
meaning. Final cancellation feedback remains compatible with the authored regex.

## Shared LessonLab and parent supporting-suite gate

Read the full shared LessonLab.tsx and its exact source diff. The ONLY behavior
addition is the fourth projection callback and single-key edit refactor through
editMany. For an old edit(key,raw), {...drafts,...{[key]:raw}} is exactly the old
complete draft. The same controls loop checks every entry and the same
snapshot({...state,...frame.state,...values}) starts a new trace, resets cursor
and clears grading. The new callback rejects unknown editable keys and nonfinite
numeric values before converting a coupled patch into that SAME full-draft path;
it does not create geometry-owned parameter state or bypass model validation.

All existing p01/p02 projection declarations were inspected for signature use.
They accept one, two or three parameters; a function accepting fewer parameters
can be passed where a callback is called with more, and JavaScript ignores the
extra argument. Their original first three argument positions and values are
unchanged. Shared Props is local and LessonLab's only projection invocation now
supplies all four arguments. Existing saved-state merge, reset/seek, trace speech,
invalid-output suppression and old numerical source mechanisms remain unchanged
in the diff. No old caller or model source was edited by B.

Read the final parent supporting sources COMPLETELY, without executing them:
- tests/unit/platform/p03-lookup-gradient.test.ts
- tests/unit/platform/p03-python-parity.test.ts

V3 varies all nine continuous starting parameters, never IDs, over four
conditioned states and three dyadic h values. With one scalar parameter varied,
each starting logit is affine with its stated slope a_t. Logistic-loss third
parameter derivative is a_t^3 p(1-p)(1-2p); absolute value is bounded by
|a_t|^3/4 because p(1-p)<=1/4 and |1-2p|<=1. Central first-difference truncation
is at most h² mean(|a_t|³)/24. The slope function correctly uses old readout for
an addressed E cell, old selected E for a u component and 1 for bias. All probes
remain within editor bounds. The fixed 128eps*8/h term is openly an engineering
roundoff allowance, not a mathematical libm guarantee. InitialLoss and initial
gradient keys bind to the same state. Eta0 isolates starting sensitivities.
The additional exact repeated-row/untouched-row assertions agree with hand math.

V5 invokes only the canonical Python sources in a FUTURE test callback, with -E,
complete JSON state and no install path. It compares output keys/values, step IDs
and actual operands/results/state, and tensor IDs/shapes/axes/dtypes/values/
precision. Gather is exact; all zero values and dimensions/precision are exact.
Short geometry/logistic records have the predetermined128eps envelope. Below
1e-12 the bound is relative only and requires nonzero actual values; at MIN_VALUE
it underflows to zero, retaining exact nonzero equality. Both single-component
and two-component subnormal geometry are explicitly covered. Positive/negative
large logits compare the two languages' SAME stored sigmoid/subtraction policy;
this is language parity, not proof of real tail accuracy or independence. The
separate Decimal real authority must not be weakened to match rounded p-y.
No blocking source finding remains in either supporting suite.

## Closed source findings and remaining uncertainty

Closed without execution: IV17 raw-subnormal normalization; actual old operands
missing from IV18 update trace; responsive per-table wrappers including IV16's
transient unmatched closer; lost-capture pointer identity; IV16 consistent ID
renumbering; IV18 balanced conflicting-label interpretation; B oracle saturation
eta literal; scoped trace live announcement; E2E tensor-heading locator scoping;
mobile forced-SVG width; plane scroll position immediately before pointer input;
and empty-text conversion masquerading as a numerical zero. Only B-owned new
paths were edited by B; A/owner made every A/shared correction.

No remaining blocking SOURCE finding was identified. Runtime correctness,
Python/JS last-bit agreement, JSX/MDX/TypeScript compatibility, actual pointer and
capture behavior, accessibility/browser events, scroll behavior and all test
assertions still require owner execution after the human lifts the hold. No
acceptance, freeze, passing test or validated behavior is claimed.

## Exact B changed paths — fifteen NEW files only

- oracle/p03/iv16_fraction.py
- oracle/p03/iv17_decimal.py
- oracle/p03/iv18_decimal.py
- fixtures/p03/iv16.json
- fixtures/p03/iv17.json
- fixtures/p03/iv18.json
- tests/unit/p03/support.ts
- tests/unit/p03/iv16.test.ts
- tests/unit/p03/iv17.test.ts
- tests/unit/p03/iv18.test.ts
- tests/e2e/p03/support.ts
- tests/e2e/p03/iv16.spec.ts
- tests/e2e/p03/iv17.spec.ts
- tests/e2e/p03/iv18.spec.ts
- documentation/parts/p03/MATH_REVIEW.md

Future owner-cleared entrypoints: python3 -E oracle/p03/iv16_fraction.py,
python3 -E oracle/p03/iv17_decimal.py, python3 -E oracle/p03/iv18_decimal.py;
the three unit/p03 lesson files and three e2e/p03 lesson files. The local support
files are imported helpers. Parent registers manifests and owns V3/V5/integration.
These commands are documentation only and were NEVER launched in this task.

Read-only branch inspection reports feature/book-iv-implementation in the exact
requested locked worktree. No worktree/repo/thread creation or Git mutation by B.
No prior sources, shared manifests/ledger or Books I–III were edited by B.
All actual work is authored and unvalidated. No runtime, numerical experiment,
reference/oracle execution, NumPy/Torch import, fixture generation, test, build,
typecheck, browser/server/install/profiling/benchmark or training was performed.

SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED
IMPLEMENTATION COMPLETE — UNVALIDATED — OWNER VALIDATION REQUIRED
