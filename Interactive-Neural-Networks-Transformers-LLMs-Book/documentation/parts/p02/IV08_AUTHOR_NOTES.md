# IV-08 author handoff

IMPLEMENTATION COMPLETE — UNVALIDATED — OWNER VALIDATION REQUIRED

Assignment A, M1 IV-08 only. Baseline read from the existing shared development checkout:
`1e2f2ba48b86a12033e1c16e2cb8bb2c4b2c46ae`. No commit or Git mutation made.
This is source implementation plus manual mathematical review, not numerical,
UI, parity, type, build or runtime evidence. FluxGeo M4/M5 resource hold remains active.

## Exact authored paths

Paths below are relative to
`/media/mario-geometry/WD_SN7100_NVMe/coding-projects/interactive-books-worktrees/book-iv-development/Interactive-Neural-Networks-Transformers-LLMs-Book/`:

1. `src/parts/p02/model/iv08.ts`
2. `src/parts/p02/IV08Lab.tsx`
3. `src/parts/p02/chapters/one-training-step-hand-derived-backpropagation.mdx`
4. `code/python/p02/iv08.py`
5. `documentation/parts/p02/IV08_AUTHOR_NOTES.md`

No manifest, shared platform/UI, other chapter, test, fixture, oracle or Book I–III
file was authored. No dependencies or assets added. The owner registers the chapter.

## Contract and source coverage

- `DEFAULT_IV08` is the specified seven-field default. `deriveIV08` is a pure,
  caught numerical derivation returning the shared defined/unavailable union.
- Model imports `NumericalResult`, `TensorRecord`, `StepRecord`, `tensor`,
  `finite`, `bounded` and `unavailable` from the owner's platform module.
- Every supplied input/parameter is finite and in [-100,100], except eta in [0,2].
  These are input bounds, not output clamps. Each computed product, sum, loss,
  propagated gradient, delta and post-update quantity is finite-checked.
- Each numerical output is scalar, represented as a one-element [1,1] tensor
  with row/column axes and owner-supplied float64/provenance/precision metadata.
  No implicit batch reduction, orientation conversion or bias broadcasting.
- Every local factor is explicit: dL/de=e, de/dPrediction=1,
  dPrediction/dw2=a1, dPrediction/db2=1, dPrediction/da1=w2,
  da1/dz1=(z1>0 ? 1 : 0), dz1/dw1=x, dz1/db1=1.
  The ReLU zero branch explicitly labels the chosen subgradient 0.
- All original gradients precede all four deltas; all deltas precede the
  simultaneous update. Fresh preactivation, ReLU, prediction and loss follow.
- The 19 requested scalar outputs are present with their exact specified keys.
  Additional trace intermediates include products, squared errors, local loss
  derivative, deltas and the fresh activation/error. No fabricated residuals.
- Eighteen canonical trace operations have matching TS/Python IDs, labels, equations,
  explanations and input/output names. Each gets its own detached seven-field
  state object. Frames before `sgd-simultaneous` contain original parameters;
  that update frame and all fresh-forward frames contain all four new parameters.
- The wrapper uses the owner's LessonLab for controls/reset, immutable trace
  projection, prev/next, precision inspection, keyboard controls and aria-live.
  Those shared behaviors were read as source only, not exercised.
- Five feedback exercises use the live numbers: sensitivity interpretation,
  forward scalar/shape arithmetic, local-factor gradient arithmetic, direction
  of a positive-rate update, and fresh-loss interpretation/counterexample.
  For unavailable results the wrapper returns no stale exercise questions.
- The chapter defines every symbol/shape, includes the full fractional example,
  SGD timing, ReLU inactive/zero cases, too-large eta, the actual Python source,
  prerequisite links from the dossier, a recap and the IV-09 bridge.
- The NumPy reference uses explicit scalar arithmetic without autograd and emits
  JSON with `allow_nan=False`. CLI accepts an optional complete JSON object,
  '-' for stdin, or no argument for the canonical default. No CLI was run.

## Exact hand derivation (not machine output)

Input: x=2, y=1, w1=1, b1=0, w2=-1/2, b2=1/4, eta=1/8.

Forward:

- w1*x=2; z1=2+0=2; a1=max(0,2)=2.
- w2*a1=-1; prediction=-1+1/4=-3/4.
- error=-3/4-1=-7/4; errorSquared=49/16; loss=49/32.

Backward, starting with incoming dL/dL=1:

- dLossDError=error=-7/4; dErrorDPrediction=1; dPrediction=(-7/4)*1=-7/4.
- dW2=dPrediction*a1=(-7/4)*2=-7/2.
- dB2=dPrediction*1=-7/4.
- dA1=dPrediction*w2=(-7/4)*(-1/2)=7/8 (original w2).
- dA1DZ1=1 since z1>0; dZ1=(7/8)*1=7/8.
- dW1=dZ1*x=(7/8)*2=7/4; dB1=dZ1*1=7/8.

Parameter order (w1,b1,w2,b2), gradient=(7/4,7/8,-7/2,-7/4).
Deltas=(7/32,7/64,-7/16,-7/32).
Simultaneously updated parameters=(25/32,-7/64,-1/16,15/32).

Fresh forward:

- nextFirstProduct=(25/32)*2=25/16=100/64.
- nextZ1=100/64-7/64=93/64; nextA1=93/64.
- nextSecondProduct=(-1/16)*(93/64)=-93/1024.
- nextPrediction=-93/1024+15/32=(-93+480)/1024=387/1024.
- nextError=387/1024-1=-637/1024.
- 637^2=(600+37)^2=360000+44400+1369=405769.
- nextLoss=405769/(2*1024^2)=405769/2097152.

All reference fractions are dyadic and these particular intermediates fit
binary64 exactly. No claim of exactness is made for arbitrary decimal controls.

Other manually derived boundaries:

- eta=0: every delta is zero and parameters/fresh forward/loss are unchanged.
- Default state except eta=2: next parameters=(-5/2,-7/4,13/2,15/4);
  nextZ1=-27/4, nextA1=0, nextPrediction=15/4, nextError=11/4,
  nextLoss=121/32 > 49/32.
- Default state except w1=-1: z1=-2, a1=0, prediction=1/4,
  error=-3/4, loss=9/32; dA1=3/8 but dZ1=dW1=dB1=0,
  dW2=0, dB2=-3/4. nextB2=11/32 and nextLoss=441/2048.
- Default state except w1=b1=0: ReLU itself has no unique derivative at z1=0;
  the declared subgradient gives dZ1=dW1=dB1=0. Output bias can still change.

## Owner integration and deferred validation

The assignment's supplied MDX relative paths were one level too deep for the
assigned `src/parts/p02/chapters/` location. The source deliberately uses:

- `../../../ui/PythonSource.astro` (resolves to `src/ui/PythonSource.astro`)
- `../../../../code/python/p02/iv08.py?raw` (resolves to book-local Python source)

This is a relative-path correction, not a shared-file change. LessonLab remains
`../../ui/LessonLab` from `src/parts/p02/IV08Lab.tsx`. Its actual default export
and Exercise type, and the optional StepRecord.state field, were read in the
owner's newly present source and match these imports/records.

Owner exclusively handles chapter registration and any shared changes. No new
shared API is requested. Python tensor precision currently mirrors the platform
helper's `precision: 8`; stored values and JSON remain unrounded. If that shared
metadata policy changes, update the reference in the same parity review.

Later owner validation should cover the independent author's actual entry points
under `oracle/p02/`, `fixtures/p02/`, `tests/unit/p02/` and `tests/e2e/p02/`.
Their existence, filenames and contents are not certified by this author. Do not
substitute this NumPy reference for the independent Fraction/analytic oracle.

Required later checks include the exact default and the above manual boundaries;
all output names and tensor shapes; invalid/nonfinite/missing/array-valued input;
negative/overbound eta; binary64 TS/NumPy trace and result parity; smooth-point
finite differences with perturbations not crossing a ReLU kink; frame state
identity/detachment and edit-from-updated-frame behavior; exercise feedback after
edits/reset; raw Python import; MDX rendering; keyboard/focus/aria-live and
responsive themes; root/subpath navigation and published prerequisite links.

## Known risks and limits

1. No code was executed. Syntax/types, MDX compilation, NumPy availability,
   exact parity and shared UI behavior remain unvalidated. No passing checks,
   gradient residuals, screenshots or numerical measurements are claimed.
2. A legal input can produce an updated parameter outside [-100,100]. The
   computed frame/loss is still defined and un-clamped; a subsequent edit from
   that frame must bring every supplied parameter within bounds or be visibly
   unavailable. The owner must verify shared controls preserve this distinction.
3. The lab models one step. Editing an updated frame can begin another step;
   no training loop or persistent optimizer state was added.
4. Generic row/column axes are sufficient only for this scalar [1,1] reference.
   Later multi-neuron lessons must declare their own feature/parameter meanings.
5. Exact numerical records are the parity target. Malformed top-level JSON and
   unknown extra keys have language-specific exception wording; only the seven
   declared numeric fields participate. Runtime error-message parity is deferred.
6. At z1=0 the chosen zero subgradient is a convention. No numerical gradient
   agreement across the kink or guaranteed improvement for finite eta is claimed.

Skipped under explicit resource hold: tests, Python/oracle execution, fixture
creation, typecheck, builds, installs, servers, browsers and benchmarks. No external
calls, Git mutations or changes outside the five assigned files were performed.

Final static integration steering applied: LessonLab id is `IV-08`. Both TS and
Python output objects begin with `prediction`, `loss`, `nextPrediction`,
`nextLoss`, so the owner's shared first-four summary presents the before/after
outcome. The remaining scalar outputs retain their specified keys for inspection.
NumPy's ReLU uses an explicit positive-branch selection with positive zero on
nonpositive inputs, matching JS `Math.max(0,z1)` even for signed-zero inputs.

## Required optional numerical diagnostics — authored source only

Narrow follow-up changes: `src/parts/p02/model/iv08.ts`,
`code/python/p02/iv08.py`, this note, and the assigned MDX chapter. No wrapper,
canonical output, shared interface, test, oracle or fixture change was needed.
The original nineteen outputs and their first-four presentation order remain.

Four optional trace steps are appended after the eighteen canonical steps, in
parameter order w1,b1,w2,b2, with IDs `diagnostic-w1`, `diagnostic-b1`,
`diagnostic-w2`, `diagnostic-b2`. Each uses h=2^-12=1/4096, starts from the
original pre-update state and perturbs exactly one parameter at a time. Every
one of these step.state objects is a detached copy of originalState, including
x,y,w1,b1,w2,b2,eta. Post-update canonical states remain unchanged.

A separate fresh-forward helper evaluates each perturbation: product, hidden
sum, ReLU, output product, prediction, error, error square and half-square loss,
in the same scalar order in TS and NumPy, with finite checks at every arithmetic
boundary. It reuses no baseline activation, prediction or analytic gradient to
compute either nearby loss. This separate evaluation is a diagnostic technique,
not an independent implementation/oracle authority.

Matching diagnostic inputs contain all original fields plus z1,h,analytic,
minusTheta,plusTheta,minusZ1,plusZ1. When the baseline and both perturbed
preactivations are nonzero and share the same sign, numeric outputs are
minusPrediction,plusPrediction,minusLoss,plusLoss,lossDifference,twoH,
centralDifference,analyticDifference,absoluteResidual. All arithmetic for the
difference, denominator, quotient and residual is finite-checked. Diagnostic
tensor IDs are prefixed with the step ID to keep all inspector IDs unique.

If any of those preactivations is zero or changes sign, the corresponding trace
step explicitly explains the skipped/no-comparison state and has empty numeric
outputs. No finite-difference quotient or residual is computed for that step.
There is no pass/fail threshold, green success claim or kink-agreement claim.
The trace entries are optional reading, not an additional training operation.

Control bounds apply to original user state. A +/-h probe at a control boundary
may lie just outside [-100,100]; it evaluates the same finite scalar formula
without clamping, not a second user-submitted state. The diagnostic uses original
eta for frame identity only; eta does not enter its loss evaluations.

Manual reasoning for future owner expectations, not measured residuals:
On the default positive ReLU branch, writing t for a change in one parameter,

- L(w1+t)=49/32+(7/4)t+(1/2)t^2.
- L(b1+t)=49/32+(7/8)t+(1/8)t^2.
- L(w2+t)=49/32-(7/2)t+2t^2.
- L(b2+t)=49/32-(7/4)t+(1/2)t^2.

Thus L(theta+h)-L(theta-h)=2*h*analytic for these quadratics. The real-arithmetic
central differences equal the existing hand derivatives and the theoretical
residuals are zero. This is an algebraic expectation, not an executed comparison.
The default dyadic probe arithmetic also fits binary64's significand, but later
owner parity checks must establish the actual emitted records. Other inputs can
suffer loss-subtraction cancellation; a single h supplies no universal accuracy
bound. General smooth functions have central truncation error O(h^2); this fixed
branch's coordinatewise quadratic loss cancels that term in exact arithmetic.

Manual skip cases to cover later: z1=0 excludes all four diagnostics. With x=2,
w1=0 and b1=h/2, the w1 and b1 probes cross zero and are skipped; w2 and b2 leave
the positive hidden preactivation unchanged and remain comparable. A negative
baseline with both probes negative is smooth and is eligible for comparison.

No TS, Python, numerical/oracle script, test, typecheck, build, browser or other
runtime validation was executed for this follow-up. The full resource hold and
owner validation requirement remain in force.

## Standalone network and parameter projection — authored source only

The final presentation follow-up changes only `src/parts/p02/IV08Lab.tsx`, the
assigned MDX chapter and this note. The wrapper supplies the newly owner-provided
LessonLab projection(resultDefined,selectedStep,stateRoot) callback. No shared UI
source was edited and no arithmetic is duplicated in the projection.

The small network is a semantic, wrapping ordered list in a captioned figure:
x -> z1 -> a1 -> prediction -> loss. All actual inputs/parameters, intermediate
values, target, error and loss are taken from stateRoot/result.outputs. Nodes
for the selected original forward/backward operation receive both a visible
"Selected operation" label, a stronger border and aria-current=step. The selected
trace operation's label is always visible, including diagnostics/updates.

The figure is explicitly the original complete forward path; it is not silently
relabelled with the edited controls' post-update frame state. Fresh hidden
preactivation, activation, prediction and loss are separately labelled. The
activation is read from the fresh-relu step's existing outputs; no ReLU is run
inside JSX. Selected fresh operations receive a text label and border there.

A semantic parameter table has four original/gradient/updated rows in fixed
w1,b1,w2,b2 order, using stateRoot and the nineteen existing outputs. The relevant
backward/diagnostic row or all update rows receive explicit selected-operation
text. Its shared table-scroll container is keyboard focusable and accessibly
named; an expandable plain-text alternative lists the same values. Flex wrapping,
min-width zero and long-number wrapping keep the graph within its container;
actual responsive/accessibility rendering is unexecuted and remains owner work.

This source closes the authored network/table/residual presentation coverage.
It does not certify standalone/browser behavior, mathematical parity or a test
result. All five assigned files now contain the complete accumulated IV08 work;
no sixth file, test, fixture, oracle or shared source was authored.
