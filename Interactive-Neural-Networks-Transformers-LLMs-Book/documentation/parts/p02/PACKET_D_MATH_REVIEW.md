# Packet D — independent IV-14 / IV-15 mathematics and assurance

B, Sol Extra High. Source checkpoint dc0f7a1c3c7f624f1efea0e9757caf23537e3285,
feature/book-iv-implementation. Signed p02d read in full. HARD HOLD respected:
source authoring and manual algebra only. No code/oracle/tests/framework executed.

## Independence record — established before reading A's packet D implementation

IV-14 transparently reuses the unchanged independent `iv09_fraction.expectation`:
its expanded fixed-ReLU-region quadratic is the authority, not a new engine.
Default z=(7/4,1/2), a=z, p=(1/2)(7/4)-(1/2)+1/4=5/8;
e=-3/8, L=e²/2=9/128. dZ=(-3/16,3/8), dW=dZ*xᵀ gives
(-3/8,3/16,3/4,-3/8), dB=dZ, dV=e*a=(-21/32,-3/16),
dC=-3/8, dX=Wᵀ*dZ=(-3/8,9/32). All are exact dyadic rationals.
At a ReLU kink selected slope zero is a convention, not a derivative claim.
Synthetic JSON reports encode this algebra only: TEST DATA — NOT FRAMEWORK
EXECUTION EVIDENCE. They must never preload the learner UI.

For IV-15 linear layers, p=x*product(w), where each w is an INDEPENDENT parameter.
Let P_i=product of all weights except w_i, with the empty product equal to 1.
Then d_i=(p-y)*x*P_i and dX=(p-y)*product(w). This division-free formula stays
valid at zero weights, unlike p/w_i. It does not clone reverse accumulation.
Changing alpha changes every initializer; dL/dalpha=sum_i d_i only if explicitly
asking about initializer sensitivity, never the individual optimizer gradients.

At depth3, x=1,y=0,w_i=1/2: h=(1,1/2,1/4,1/8), e=1/8,
L_data=1/128, P_i=1/4, d_i=1/32,dX=1/64.
||d||²=3/1024 and ||d||=sqrt(3)/32. With lambda=1/4,
penalty=(lambda/2)*3/4=3/32, objective=13/128,
t_i=d_i+lambda*w_i=5/32, ||t||²=75/1024.
SGD coupled and decoupled both give 1/2-(1/8)(5/32)=123/256.
Their full next-vector prediction is (123/256)^3=1860867/16777216.
FIRST Adam's corrected moments are t_i,t_i², so its step is
eta*t_i/(abs(t_i)+epsilon): (5/32)/(9/32)=5/9,
w_coupled=1/2-5/72=31/72. FIRST AdamW uses data gradient:
(1/32)/(5/32)=1/5, shrink=eta*lambda*w=1/64,
w_decoupled=1/2-1/40-1/64=147/320. Predictions are respectively
29791/373248 and 3176523/32768000; any next loss must use the
entire new vector, not one selected parameter or an old forward pass.

Other hand cases: depth1 gives p=1/2,dW=1/2,dX=1/4,
L_data=1/8, penalty=1/32, objective=5/32.
Depth8 at alpha=1/2 gives p=1/256,d_i=1/32768,dX=1/65536,
L_data=1/131072, penalty=1/4, objective=32769/131072.
Depth3 alpha=2 gives p=8,d_i=32,dX=64,L_data=32,penalty=3/2,
objective=67/2. Alpha=-1/2 gives p=-1/8,d_i=-1/32,dX=1/64.
With w=(1/2,0,1/2),y=1, only d_1=-1/4 survives. With two or
more zero weights every data weight derivative is zero. A ReLU negative/zero
path blocks downstream selected derivatives but can retain an L2 gradient.

Nonlinear supporting authority uses independently evaluated Decimal exponentials:
q=exp(-2*abs(z)), tanh(z)=sign(z)*(1-q)/(1+q), slope=4*q/(1+q)^2.
For each i, dW_i=e*h_i*slope_i*product_{j>i}(w_j*slope_j).
This is an analytic path product per independent parameter, not a reverse loop.
For stored adjoints dH_l=e*product_{j>=l}(w_j*slope_j). Real finite tanh has
positive slope; the binary64 expression 1-h*h may round to zero. The analytic
oracle must disclose that difference rather than require bit equality at saturation.
At z=80, q=exp(-160), 0<slope<1e-60, while binary64 may store tanh(80)=1
and slope zero. At z=1/2, 2.7182818<exp(1)<2.7182819 (Taylor expansion with
positive-tail bound) implies .462117<tanh(1/2)<.462119. Fixtures give conservative
intervals, not invented measured digits. Analytic transcendental comparisons use
a fixed error envelope away from saturation, not widened to excuse failures.

## Physical scope and deferred entry points

Only NEW B paths in signed p02d: two oracle files, two JSON fixtures, three unit
files, two E2E files, this review. Parent owns every manifest/shared entry point,
Git operation and integration. Prior sources remain read-only.
Future owner-cleared entries: `python3 -E oracle/p02/iv14_fraction.py`,
`python3 -E oracle/p02/iv15_decimal.py`, the three packet-D unit files and the two
packet-D E2E files. These are source declarations only, NOT EXECUTION EVIDENCE.
Optional actual Torch execution registration belongs to the parent and must be
explicitly unavailable/skipped when Torch is absent; synthetic parser tests are
never a substitute. No automatic framework install or import belongs in core tests.

## Adversarial review

A implementation and both chapters read completely after independent derivation.
No blocking source finding remains in the model, report parser, UI or ten exercises.
Parent integration entrypoints remain a separate source review below. No runtime acceptance.

## Owner refinements checked independently

Depth1: t=1/2+(1/4)(1/2)=5/8. First coupled denominator=3/4,
step=(1/8)(5/6)=5/48, w'=19/48. First AdamW step=(1/8)(4/5)=1/10,
plus shrink1/64, w'=123/320. With zero FIRST weight (0,1/2,1/2),x=y=1,
dW=(-1/4,0,0),dX=0 by excluded products, consistent with the owner case.

Owner's later FIRST adaptive binary64 refinement retains beta1=beta2=1/2 and
IV13's exact operation order: squared=g*g; m=.5*g;v=.5*squared;
mHat=m/.5;vHat=v/.5;root=sqrt(vHat);delta=eta*mHat/(root+epsilon).
Fraction/Decimal updates retain the real identity sqrt(g²)=abs(g); they are not
bitwise oracles at subnormal boundaries. A minimum positive binary64 gradient
can halve to zero. Example depth1,alpha0,x=Number.MIN_VALUE,y=-1,lambda0:
p=0,e=1,dW=Number.MIN_VALUE, but m=mHat=v=vHat=delta=0 under this machine
policy, leaving w'=0. Simplifying directly to abs(g) would produce a nonzero
step for eta1,epsilon1e-8. This deliberate real/machine distinction needs a
separate literal regression and visible disclosure, not relaxed exact fixtures.

Predetermined IV14 comparison policy from the owner (before execution):
atol=rtol=128*Number.EPSILON, scoped to short CONDITIONED toy arithmetic only.
If the manual value is exactly zero, the imported value must equal zero too
(either zero sign accepted); a tiny nonzero is a visible mismatch even when it
is below the absolute term. Nonzero near-zero values retain the declared mixed
budget. Cancellation and kink-sensitive alternative arithmetic require
investigation and cannot establish which program is wrong from residual alone.
This is a fixed source policy, never a threshold tuned after running tests.

The tanh-half enclosure has a manual bound: summing exp(1)'s series through
n=11 gives 108505112/39916800, and its remaining positive tail is less than
13/(12*12!). These bound exp(1) between 2.7182818 and 2.7182819.
Monotonicity of (E-1)/(E+1) then bounds tanh(1/2) inside the fixture interval;
squaring that positive interval and halving bounds its data loss. The intervals
are deliberately conservative; no digits were generated by an oracle execution.

### A source review and findings closure

Read all A implementation sources: `model/iv14.ts`, `model/iv14-report.ts`,
`model/iv15.ts`, `IV14Lab.tsx`, `AutogradReport.tsx`, `IV15Lab.tsx`,
both chapter MDX files, `iv14.py`, `iv14_torch.py`, `iv15.py` and author notes.
Also reread unchanged dependencies `model/iv09.ts`, `model/vector-layer.ts`,
`model/optimizer.ts`, `LayerView.tsx`, `iv09.py`, `layer_reference.py`,
`LessonLab.tsx`, numerical/trace test contracts and old IV09 exact authority.
No change was made to any of those files by B.

- IV14 wrapper retains the actual twelve-input numerical result and every old
  trace/tensor; explanatory provenance clearly identifies IV14 and IV09 reuse.
- Parser accepts only plain JSON objects with exact keys, dense 2x2/length-two
  shapes and finite numeric leaves. Its byte cap is applied to UTF-8, independent
  of JS string length. All twelve fields bind at parse and comparison time.
- Upload lifecycle is synchronously guarded by result identity AND complete
  input equality during rendering. Async reads carry both calculation identity
  and request serial. Reset creates a fresh calculation even at identical values;
  edit-away-and-back cannot revive a result from the old calculation. New file
  and Clear invalidate pending request serials. Invalid manual input removes the
  projection. Effect-only clearing is not used. These are source conclusions,
  not observed browser behavior; authored E2E holds File.text and checks delayed
  reads after edit/reset/clear/newer selection plus committed-DOM stale states.
- Default is NOT RUN with no framework numbers. Only a supplied report produces
  IMPORTED; producer metadata is explicitly unauthenticated. Mismatches retain
  both numbers and residuals. No innerHTML, evaluation, network or hidden framework
  computation supplies the comparison.
- Optional Torch source is self-contained. All leaves explicitly request float64;
  fresh leaves receive one real backward call, and report values come from their
  genuine .grad fields. No hand-gradient helper is imported. Missing Torch yields
  unavailable. This source has NEVER been imported or invoked in this review.
- IV15 computes distinct weights, every real forward local factor and reverse
  partial, both gradient norms, data loss, penalty and objective. Probe validity
  is checked against depth without clamping. Zero-weight derivatives use products,
  not division. Both TS and NumPy preserve explicit first-moment operation order,
  old-weight decay, simultaneous full vectors and fresh subsequent data losses.
- Prose defines terms/shapes/indexing, supplies complete arithmetic and symbolic
  derivation, displays every actual Python dependency, explains ReLU convention,
  real versus binary64 tanh saturation, adaptive underflow and scalar-to-vector
  limitations. Curriculum titles and prerequisites match the signed plan.
- Ten exercises reviewed individually: IV14 leaf sensitivity, current dW01,
  hidden/input axes, target state binding, report authority; IV15 independent
  parameter partial, current dW0, current objective sum, depth8 edit, SGD/adaptive
  decay counterexample. Wrong and correct feedback explain the same mathematical
  reason; E2E source exercises both outcomes for every question.

Closure: owner's comparison-budget concern is resolved in parser/UI/MDX with
fixed 128eps terms and exact-zero matching. Explicit first-moment ordering is
present in TS and NumPy, and visible in trace and prose. Synchronous stale-report
render protection is present. Final A author notes were reread and now use the
128eps/exact-zero policy as well; the obsolete handoff sentence is closed. A
also adds unmount cleanup to invalidate pending request serials. No A source
change request remains from B.
### Complete B changed paths (all new; no shared/manifests/Git changes)

- oracle/p02/iv14_fraction.py
- oracle/p02/iv15_decimal.py
- fixtures/p02/iv14.json
- fixtures/p02/iv15.json
- tests/unit/p02/iv14.test.ts
- tests/unit/p02/iv14-report.test.ts
- tests/unit/p02/iv15.test.ts
- tests/e2e/p02/iv14.spec.ts
- tests/e2e/p02/iv15.spec.ts
- documentation/parts/p02/PACKET_D_MATH_REVIEW.md

No optional support file, replacement IV09 engine, dependency, manifest or Git
mutation was needed. Parent parity/optional-framework source review is complete
in the final addendum below. Known runtime limits: all Python/TS/MDX and E2E
sources remain unexecuted, uncompiled and unrendered. No source-only finding
or authored assertion grants acceptance or freeze.

Additional literal checks: flipping all three default weights to -1/2 negates
all data/total gradients and all three updated vectors, preserving the loss.
With epsilon=1 the coupled denominator is37/32, data denominator33/32;
first weights are1/2-5/296=143/296 and1/2-1/264-1/64=1015/2112.
These extend the sign and epsilon-placement fixtures without running arithmetic.

Existing parent suites read as supporting context: p02 optimizer Python parity,
oracle runner and oracle-runner assertion-preservation tests. Runner source
passes -E so inherited PYTHONOPTIMIZE cannot remove authority assertions. The
new parent D parity and optional Torch suites are reviewed in the final addendum.
Manifest integration remains parent-owned.

B source status: SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED.
IMPLEMENTATION COMPLETE — UNVALIDATED — OWNER VALIDATION REQUIRED

## Final bounded parent-suite and correction review

Read the NEW parent files completely, as source only:
`tests/unit/platform/p02-depth-python-parity.test.ts` and
`tests/unit/platform/optional-torch.test.ts`. Neither file was edited by B.

V5 serializes the complete canonical numerical records (outputs, step operands,
step IDs, tensors, axes, shape, dtype and precision). IV14 transparently reuses
all read-only IV09 fixture states and requires exact binary64 equality. IV15
includes all exact/nonlinear literal cases and an explicit minimum-positive
binary64-gradient case. Its predetermined 128eps envelope is confined to the
short conditioned sqrt/tanh records; expected zeros, shapes, precision and
nonnumeric metadata remain exact. Values below 1e-12 use a relative-only bound
and must remain nonzero. At Number.MIN_VALUE the computed tolerance underflows
to zero, so only identical nonzero values can pass; a flushed data gradient is
not hidden by a unit-scale absolute tolerance. Machine half-moment zeros remain
exactly zero. This tests language parity, not independent mathematical truth;
the Fraction/Decimal authorities remain distinct.

V4 declares describe.skip by default. Only BOOK_IV_OPTIONAL_TORCH=yes enables
future execution of the actual self-contained iv14_torch.py through python3 -E
(or the explicitly configured BOOK_PYTHON executable). It supplies IV09 fixture
INPUTS to the actual graph producer, parses the emitted report and compares all
13 numerical rows. It never supplies synthetic output values, invokes an install,
or imports Torch into the mandatory/browser experience. A returned unavailable
payload throws OPTIONAL TORCH UNAVAILABLE and fails the opted-in test; absence
cannot become a passed framework check. Process failure, malformed JSON/schema,
stale inputs and numerical mismatches also fail. A skipped suite remains skipped,
not framework evidence. No source blocker found in either parent suite.

Final model/UI/Python/prose/handoff corrections reread: fixed 128eps/exact-zero
comparison is consistent across parser, UI, IV14 chapter and A notes; explicit
first-moment order and underflow distinctions agree in TS, NumPy, IV15 chapter
and handoff. The synchronous result/input rendering guard remains present;
unmount cleanup invalidates the pending request serial. All actual Python
helper imports are displayed raw. Ten exercise answers and corrective reasoning
remain aligned with the derived records. No new blocking source finding.

IV14 E2E originally did not import or call generic spoken(lab). Its shared helper
would match TWO polite live-status paragraphs after the optional framework panel
is mounted: trace speech and framework status. B's added trace assertion is
therefore local and explicit: `:scope > p[role="status"][aria-live="polite"]`,
which selects LessonLab's own direct-child trace paragraph and excludes the
nested framework paragraph. It asserts one match and actual selected dW01 value.
No shared helper or old test file was changed.

Handoff commands corrected to the host executable: python3 -E for both new
oracle entrypoints. Current follow-up B edits touch only this review and the
NEW B-owned tests/e2e/p02/iv14.spec.ts. No Git mutations, manifests or other
ownership changes. No tests, Python/Torch/NumPy/oracles, builds, typechecks,
servers or browsers were executed. All V4/V5 behavior above is source reasoning.

SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED
IMPLEMENTATION COMPLETE — UNVALIDATED — OWNER VALIDATION REQUIRED

## Final owner wording and computed-norm boundary closure

Owner's final tiny A-source edits were read without changing A/shared files:
IV15's first exercise now says "Weights share an initializer alpha" rather than
assuming three layers, so its independent-partial answer remains correct after
editing depth. IV15 UI and MDX now explicitly distinguish the computed norm
sqrt(sum(g_i*g_i)) from the real Euclidean norm: squaring tiny stored nonzero
components can underflow to zero, so displayed zero does not establish that all
stored components vanish. This accurately describes the existing operation order
and directs learners to inspect components. Both chapters now state that omitting
the CLI state argument uses defaults, removing the ambiguous omission wording.
No numerical implementation, axes, exercise answer or source interface changed.

B's existing Number.MIN_VALUE unit case now explicitly requires BOTH stored data
and total gradient components to equal Number.MIN_VALUE, while dataGradientNorm
and totalGradientNorm each compare ===0. Manual reasoning: depth1, alpha0, x=the
minimum positive binary64 value, y=-1, lambda0 gives p0,e1,g=MIN_VALUE and total
gradient=MIN_VALUE. Each computed squared component rounds to0; sum0 and sqrt0
therefore give both computed norms0. The nonzero components remain visible and
are not replaced by the norm. This is a machine-arithmetic regression declaration,
not a claim that either real norm is zero or that any test has executed.

Only NEW B-owned tests/unit/p02/iv15.test.ts and this math review were edited in
this closing follow-up. No A/shared/manifests/Git changes by B. No runtime,
numerical/oracle, test, build/typecheck or browser process was launched. All final
source findings are closed; owner validation remains deferred under the hold.

SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED
IMPLEMENTATION COMPLETE — UNVALIDATED — OWNER VALIDATION REQUIRED
