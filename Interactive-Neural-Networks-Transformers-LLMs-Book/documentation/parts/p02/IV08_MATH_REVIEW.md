# IV-08 independent mathematical expectations

Date: 2026-10-21. Assignment B. Baseline: `1e2f2ba48b86a12033e1c16e2cb8bb2c4b2c46ae`. **Expectations authored from the standalone contract before reading any Book IV mathematical implementation. No runtime validation performed.** The owner subsequently authorized the separate read-only adversarial source review recorded below; the independent expectations and fixture values remain unchanged.

## Scope and source authority

State keys are exactly `x,y,w1,b1,w2,b2,eta`. Model entry points assigned by owner: `DEFAULT_IV08` and `deriveIV08(state)` in `src/parts/p02/model/iv08.ts`. Defined results contain `tensors`, `steps` and the scalar `outputs` listed below; unavailable results contain `status:'unavailable',code,reason`. The function is a deterministic, single-sample computation; eta is not differentiated and x/y are held fixed during the parameter update.

This packet reaches only its two review notes, one Fraction oracle/manifest, one hand-authored fixture and unit/E2E sources. No model, common type, curriculum, NumPy reference, lesson, package or protected-book file is written. The direct local prerequisites are IV-07 and IV-03; the external prerequisite is III-41. Their implementation/publication is an owner integration concern.

## Derivation, independently arranged

Write `z=w1*x+b1`, `a=max(0,z)` and `c=b2-y`. On the open active region, the loss is the polynomial

`L = (w2^2*z^2 + 2*w2*z*c + c^2)/2`.

On the open inactive region, `L=c^2/2`. Differentiating these polynomials directly gives, in parameter order `(w1,b1,w2,b2)`,

- active: `(x*w2*(w2*z+c), w2*(w2*z+c), z*(w2*z+c), w2*z+c)`;
- inactive: `(0,0,0,c)`.

This polynomial expansion is the oracle's independent authority; it imports neither the TS model nor the displayed NumPy reference. The equivalent reverse local factors are independently tabulated here, with the canonical values:

| Edge | Local factor | Incoming loss adjoint | Resulting contribution |
| --- | --- | --- | --- |
| error → loss | error | 1 | `-7/4` |
| prediction → error | 1 | `-7/4` | `dPrediction=-7/4` |
| y → error | -1 | `-7/4` | `dY=7/4` (not a trainable output) |
| w2 → prediction | a1=2 | `-7/4` | `dW2=-7/2` |
| b2 → prediction | 1 | `-7/4` | `dB2=-7/4` |
| a1 → prediction | w2=-1/2 | `-7/4` | `dA1=7/8` |
| z1 → a1 | 1 in active region | `7/8` | `dZ1=7/8` |
| w1 → z1 | x=2 | `7/8` | `dW1=7/4` |
| b1 → z1 | 1 | `7/8` | `dB1=7/8` |
| x → z1 | w1=1 | `7/8` | `dX=7/8` (not a trainable output) |

At z<0 the ReLU factor is 0. At z=0 the ReLU derivative is undefined and the backward computation deliberately selects 0. The table must not label that selection a unique mathematical derivative. There is no batch mean, extra factor of two, regularizer, momentum, clipping or sequential parameter update.

## Canonical exact arithmetic

Given `(x,y,w1,b1,w2,b2,eta)=(2,1,1,0,-1/2,1/4,1/8)`:

`z1=1*2+0=2`, `a1=2`, `prediction=(-1/2)*2+1/4=-3/4`, `error=-3/4-1=-7/4`, `loss=(-7/4)^2/2=49/32`.

The old-state gradient is `(7/4,7/8,-7/2,-7/4)`. Apply all four updates from that same old state:

- `nextW1=1-(1/8)*(7/4)=25/32`;
- `nextB1=0-(1/8)*(7/8)=-7/64`;
- `nextW2=-1/2-(1/8)*(-7/2)=-1/16`;
- `nextB2=1/4-(1/8)*(-7/4)=15/32`.

Fresh recomputation: `nextZ1=(25/32)*2-7/64=93/64>0`; `nextPrediction=(-1/16)*(93/64)+15/32=(-93+480)/1024=387/1024`; the new error is `-637/1024`. Thus `nextLoss=637^2/(2*1024^2)=405769/2097152`. Every canonical intermediate is a small dyadic rational and exactly representable in binary64; exact comparisons are appropriate here, independently of display rounding.

Required output keys: `z1,a1,prediction,error,loss,dPrediction,dW1,dB1,dW2,dB2,dA1,dZ1,nextW1,nextB1,nextW2,nextB2,nextZ1,nextPrediction,nextLoss`.

## Independently hand-authored edge expectations

Unmentioned fields retain canonical values. Fractions in JSON are exact strings, manually authored rather than generated.

| Case | State change | Independent consequence |
| --- | --- | --- |
| inactive | b1=-3 | z1=-1, a1=0, prediction=1/4, loss=9/32; `(dW1,dB1,dW2,dB2)=(0,0,0,-3/4)`. dA1=3/8 still exists but the ReLU blocks it. nextB2=11/32, nextPrediction=11/32, nextLoss=441/2048. |
| nondegenerate kink | b1=-2 | z1=0, same chosen gradients and outputs as inactive except nextZ1=0. Left/right b1 derivatives are 0 and 3/8; left/right w1 derivatives are 0 and 3/4. No classical full gradient exists at this fixture; output-parameter partials still exist. |
| zero rate | eta=0 | All next parameters, prediction and loss exactly unchanged; gradients still computed from the old state. |
| too-large rate | eta=2 | New parameters `(-5/2,-7/4,13/2,15/4)`, nextZ1=-27/4, next hidden activation 0, nextPrediction=15/4, nextLoss=121/32 > 49/32. The update crosses a ReLU region, but the old-state gradient remains the same. |
| other active point | x=-1,y=0,w1=-2,b1=1,w2=1/2,b2=-1/4 | z1=3, prediction=5/4, loss=25/32, gradient `(-5/8,5/8,15/4,5/4)`. Updated `(-123/64,59/64,1/32,-13/32)`, nextZ1=91/32, nextPrediction=-325/1024, nextLoss=105625/2097152. This catches accidental reliance on x=2 or negative w2. |
| negative rate | eta=-1/8 | Unavailable; do not apply ascent or silently clamp. |
| invalid scalar/shape | missing, string, array, null, NaN or infinity in a scalar field | Unavailable with nonempty code/reason; no fabricated defined outputs or implicit target broadcasting. |
| huge/overflow candidates | x=1e308 with w1=2; w2=1e200; eta=1e308 | Unavailable via published control bound or finite arithmetic checks. Their exact rational expressions exist, but finite binary64 evaluation/control policy is a separate concern. |

Inactive dW2 is exactly 0 because a1=0. The standalone prose's “nonzero output gradients” cannot require every output-layer parameter gradient nonzero; in this case only dB2 is nonzero. Inactive backpropagation still changes the output bias and loss.

## V3 epsilon sweep specification (source only)

Use the canonical, inactive and other-active fixtures; hold x/y and other parameters fixed, differentiate the **pre-update loss only** for each of w1,b1,w2,b2. Use central differences `(L(theta+h)-L(theta-h))/(2*h)` with absolute dyadic h in `{2^-8,2^-12,2^-16,2^-20}`. These states/perturbations are order-one and remain in their open ReLU region. Check z(theta), z(theta+h), z(theta-h) explicitly: all must be nonzero with the same sign. A proposed crossing or kink is an exclusion, never a successful gradient comparison. The authored positive sweeps assert those preconditions instead of silently skipping a broken case. The kink/crossing rejection is tested separately.

Within a fixed region this loss is quadratic in each individual parameter, so the mathematical central-difference truncation error is exactly zero. Floating cancellation is of order `u*max(1,|L+|,|L-|)/h`, with u approximately 1.11e-16 for binary64. For these bounded values and minimum h about 9.54e-7, a declared residual budget `1e-8 + 1e-8*max(|analytic|,|difference|)` is conservative. Record every h, derivative and absolute/relative residual on owner execution; do not search for one lucky epsilon or widen the budget on failure. No claim is made for arbitrary ill-conditioned inputs. V3 is supporting evidence, not replacement for literal/symbolic authority.

## Owner integration requests and remaining coverage

- Publish stable scalar bounds/error codes and support eta=2 for the canonical counterexample. Tests presently require nonempty unavailable codes/reasons without inventing an owner taxonomy. Range rejection may precede overflow. Include a separate finite-intermediate path if published bounds allow overflow; do not bypass safety limits just to reach it.
- Represent all tensor axes/dimensions/dtype/provenance/precision and local backward factors in the shared record. A scalar input/target is logically `[1,1]`. Report selected ReLU-zero behavior explicitly in the trace/lesson; a defined selected backward pass at zero is correct.
- **Earlier test-hook request superseded by owner instruction and source inspection.** No test-specific hooks are requested. The E2E source uses `[data-lesson="IV-08"]`, existing accessible numeric labels, `output[data-output]` full `String(value)` text, the generic polite status paragraph, `Calculation step`, `Previous step`, `Next step`, and `Reset example`. The separate label/select in `.trace-picker` makes the exact calculation-step label unambiguous. The full inspector uses its existing semantic definition list.
- The owner authorized and received the second-stage read-only review below. Root/subpath, offline/PWA, actual NumPy/TS parity, automatic playback forks, full trace immutability, focus, touch, reduced-motion, visual overflow and protected-book checks remain future owner V5/V6 work, outside this packet's runtime evidence.

## Authored entry points; no execution evidence

V1/V2: `oracle/p02/iv08_fraction.py` (standard-library Fraction assertions; no fixture output or file writes), `oracle/p02/manifest.json` and `fixtures/p02/iv08.json`. V0/V1/V3: `tests/unit/p02/iv08.test.ts`. V6 interaction source: `tests/e2e/p02/iv08.spec.ts`. All assertions are authored, none run. Fixture values derive from this worksheet, not from an oracle execution. Tests for common result metadata use the owner platform contract only after this derivation was recorded.

Known risks: unexecuted syntax/types/import/config compatibility, NumPy/TS numerical parity, browser hydration/accessibility/layout and the full owner V0–V6 campaign. Historical findings 1–3 are closed by the final bounded static review below; this is not runtime acceptance or a source freeze.

## Authorized adversarial source review

**SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED.** This records source inspection after the independent worksheet and fixtures were locked. It is not runtime acceptance, and the source integration findings below remain for the owner. Expected load: one learner, small finite scalar examples, no server-side concurrency.

What this change does: IV-08 computes a real two-layer scalar forward/backward pass, one simultaneous SGD update and a fresh loss. Its shared lab projects finite values, operation traces, an inspector and five state-dependent exercises. The expanded-polynomial oracle and literal expectations were not changed to match that implementation.

Read-only source reviewed: `src/parts/p02/model/iv08.ts`, `src/parts/p02/IV08Lab.tsx`, `src/parts/p02/chapters/one-training-step-hand-derived-backpropagation.mdx`, `code/python/p02/iv08.py`, `src/platform/numerics.ts`, `src/platform/trace.ts`, `src/ui/LessonLab.tsx`, `src/curriculum/registry.ts`, `src/curriculum/manifests.mjs`, `src/curriculum/paths.mjs` and `src/parts/p02/manifest.json`. Also inspected the oracle runner's source to reconcile the manifest's `entries[].script` contract; did not execute it. The latest bounded UI reread includes the owner's separate `.trace-picker` label/select correction. No A/shared source was edited by this reviewer.

### Must fix before treating the foundation source gate as clear

1. **[P2] Selected updated controls and graded questions describe different parameter states.** Locations: `src/ui/LessonLab.tsx:23`, `:36`–`:39`, `:50`, `:60`; `src/parts/p02/IV08Lab.tsx:34`–`:38`; chapter `:152`, `:202` (line positions at review).

   **What this is:** Seeking changes numeric drafts to the selected step's saved state, but `questions=exercises(defined,state)` still receives the trace-root result and original state. The surrounding copy calls these the current example/current values.

   **Problem/counterexample:** Reset, then select “Simultaneous SGD.” The controls show `x=2,w1=25/32,b1=-7/64`; these imply `z1=93/64`. The arithmetic question still prints `w1=1,b1=0` and accepts `z1=2`. The numeric summary likewise continues to show original `prediction=-3/4` alongside controls whose forward prediction is `387/1024`, without naming the trace-root state. Each numerical record is internally correct, but the learner is shown two meanings of “current.”

   **Smallest fix:** Explicitly label summary/exercises as belonging to the original trace-root state, and show that state there; alternatively hide the original exercises while controls show a different saved state. Do not silently pass updated parameters with original outputs into the question generator or reconstruct gradients in JSX. Keep the selected-step controls for correct edit-fork behavior.

   **If skipped:** A learner solving from the visible inputs is graded against a different calculation. The edit-fork E2E already protects the correct `x=3` post-update continuation: `z1=143/64`, `prediction=337/1024`, `loss=471969/2097152`. No execution is claimed.

2. **[P2] Sparse arrays evade foundational dense-data validation.** Locations: `src/platform/numerics.ts:26`–`:33`, `:50`–`:59`; `src/platform/trace.ts:11` (line positions at review).

   **What this is:** JavaScript `some`, `forEach`, `reduce` and `map` skip absent array indices. The contracts require dense finite tensors, actual boolean mask entries and JSON-compatible detached trace data.

   **Problem/counterexamples (manual JavaScript semantics, not executed):** `tensor('bad',[1],['feature'],new Array(1),'manual')` passes the length and skipped finite checks, then returns `[undefined]` after spreading storage. `stableSoftmax([0,0],[true, ,])` has mask length 2; the missing second boolean evades `some`, becomes a disallowed key, and silently yields `[1,0]` instead of rejecting the malformed mask. `snapshot(new Array(1))` freezes and retains the hole; JSON serialization would substitute null rather than preserve a checked numeric value. A sparse shape such as `[ ,1]` can also evade dimension checks.

   **Smallest fix:** At the shared boundaries, explicitly reject absent indices before relying on hole-skipping array methods (shape/axes/values/logits/mask and snapshot arrays). Validate each present mask value as boolean and each numerical entry as finite. Add one owner-owned regression assertion per affected boundary as source under the hold; do not execute it now.

   **If skipped:** The current IV-08 model constructs dense arrays, so this is not a scalar arithmetic defect there. Reusing the foundation for later tensor/mask Parts can silently manufacture an attention mask or emit non-numerical storage, violating the already adopted contract.

### Static mathematical and integration conclusions

- No additional error found in IV-08's forward pass, old-state local derivative factors, four simultaneous updates or fresh recomputation. The model and displayed NumPy source use the same named operation order, all input/intermediate finite checks, scalar `[1,1]` metadata, and explicit ReLU-zero selection. This is manual algebra/source inspection, not measured floating parity.
- Canonical, inactive, nondegenerate kink, zero-rate, eta=2 and other-active expectations remain the independently authored fixtures. IEEE negative zero is mathematically zero; exact unit comparisons deliberately use numeric equality so an inactive `dW2=-0` is not falsely reported as an arithmetic defect. No tolerance was widened.
- NumPy input validation explicitly rejects booleans/strings/arrays, and the CLI serializes plain finite JSON. The chapter imports that actual Python file as raw source; it does not present a separate prose copy as executable authority. No Python import or CLI was run here.
- The chapter's visible source has a gentle opening, notation/shapes, every canonical multiplication, simultaneous-update explanation, fresh-loss derivation, inactive/kink/overshoot cases, actual Python and a recap/bridge. The lab supplies five graded exercises with corrective reasoning. Finding 1 qualifies the claim that their values always match displayed controls during trace navigation. Actual rendering, length/layout, KaTeX, screen-reader behavior and hydration remain unchecked.
- The reference's input bounds are now explicit: `[-100,100]` for input/target/parameters, `[0,2]` for eta. The model safely rejects the huge finite fixture candidates at the bound. No reachable arithmetic-overflow claim follows from those bounded cases. Updates may leave those bounds; the chapter explicitly discloses that restarting then requires returning parameters to range.
- The registry enumerates all Parts with `p(?:0[1-9]|1[0-5])`, binds plan ID/title/slug to physical source ownership, rejects duplicate registrations, suppresses planned local links, and separates absolute external bases from Book IV's base. IV-08's manifest and frontmatter match the standalone title/slug/prerequisite proposal by inspection. No registry source blocker found in this bounded review; no route/build validation was run.
- **Visible derivative-check residuals are required by the standalone IV-08 contract.** Their absence in the reviewed selected-operation lab is a source coverage finding, not an optional presentation choice. The owner has assigned A a bounded TS/NumPy diagnostic trace addition, specified below; closure awaits its final source review. Full network-graph/parameter-table presentation remains separately unestablished by this bounded review.

Verdict at this review snapshot: findings 1 and 2 need owner/A resolution, and the required derivative diagnostic is assigned but not yet reviewed. No further scalar-math blocker found in the reviewed IV-08 source. Re-review fixes and the final diagnostic source statically; all runtime acceptance remains deferred.

Not checked: tests, oracles, fixture generation, Python/numerical execution, typecheck, builds, servers, browsers, dependency installs, benchmarks, training, external links or runtime parity. There were no commits or Git mutations by this reviewer, and no writes outside the seven assigned paths.


## Follow-up: owned-source review and required diagnostic assignment

**SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED.** Re-read the seven owned files as text after the owner's diagnostic assignment. No new arithmetic error was identified in the Fraction polynomial, six hand-authored fixture cases or the literal/gradient-check expectations. The oracle manifest remains compatible with the previously inspected owner runner's `entries[].script` interface. This is source reasoning only; imports, syntax, runtime behavior and parity are unverified.

The unit metadata assertions themselves used hole-skipping `.every` on returned axes, dimensions and values. Tightened those three checks by spreading the arrays first, so an absent entry becomes undefined and is rejected; axis checking also verifies the entry is a string. This changes no mathematical fixture or tolerance and does not fix the owner platform. No assertion was executed. E2E still uses the actual accessible controls and existing attributes; the old custom-hook request remains superseded.

3. **[P2] Required visible derivative residuals were absent from the reviewed source.** This finding is now **assigned to A, final-source review pending**. The earlier suggestion that the owner could merely record this as deferred presentation coverage is superseded: the standalone contract requires the visible diagnostic.

   **What this is:** The independent V3 test source is deferred owner assurance; it does not itself give the learner the specified derivative-check residuals in the interactive.

   **Problem/counterexample:** At the canonical state the four analytical derivatives are `(7/4,7/8,-7/2,-7/4)`. The previously reviewed model/lab exposed them but no fresh perturbed-loss comparison or visible residual, so the learner could not inspect the promised numerical cross-check.

   **Assigned bounded fix:** A adds TS and NumPy diagnostic trace records for all four parameters at fixed `h=2^-12`, using fresh **pre-update** losses at `theta+h` and `theta-h` while holding x/y and the other parameters fixed. Keep the core 19 scalar outputs unchanged. Display numerical derivatives and residuals without pass/acceptance claims. Skip when the baseline or either perturbed preactivation is zero, or when their signs differ; explain the skip instead of emitting an artificial residual. This is not permission to run the diagnostic during the hold.

   **If skipped:** The reference still lacks an explicitly required learning surface even though the independent oracle/tests exist. Assigned source work is not evidence that the gap has closed.

For the final source review, these are independent canonical expectations. With `L0=49/32` and `h=1/4096`, each parameter's single-coordinate loss is quadratic on its unchanged active branch:

| Parameter | Fresh L(theta+h) | Fresh L(theta-h) | Exact mathematical central difference |
| --- | --- | --- | --- |
| w1 | `L0+7h/4+h^2/2` | `L0-7h/4+h^2/2` | `7/4` |
| b1 | `L0+7h/8+h^2/8` | `L0-7h/8+h^2/8` | `7/8` |
| w2 | `L0-7h/2+2h^2` | `L0+7h/2+2h^2` | `-7/2` |
| b2 | `L0-7h/4+h^2/2` | `L0+7h/4+h^2/2` | `-7/4` |

The exact canonical residuals are mathematically zero; none has been measured. The independent unit V3 sweep at four h values remains separate and unchanged. Its explicit kink/crossing exclusions still apply; a single visible h is not a replacement for the deferred sweep.

The addition should evaluate only the scalar pre-update loss, not recursively invoke the entire derivation or differentiate `nextLoss`. Trace metadata must remain finite JSON-compatible numbers; skipped checks belong in explanations, not NaN/infinity sentinels. Diagnostic names must not duplicate existing tensor/step identifiers. Parameter perturbations at an input-control bound need an explicit numerical policy rather than accidental rejection by the full teaching-state validator. These are final-review criteria, not claims about A's unreviewed addition.

Status: prior findings 1 and 2 have not been re-reviewed for closure in this follow-up. Finding 3 is assigned, not closed. No additional scalar arithmetic blocker was found in the owned source; final diagnostic source review can be a separate owner-requested follow-up. No A/shared source was edited.

Not executed: tests, oracle/Python/numerical code, fixture generation, typecheck, builds, servers, browsers, dependency installation, benchmarks or training. No Git mutation or external call.


## Final bounded source closure — findings 1, 2 and 3

**SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED.** The final source below supersedes the earlier open/pending verdicts. **No remaining source blocker identified within the requested bounded review.** No runtime acceptance or reference freeze is granted.

1. **Finding 1 closed in source.** `src/ui/LessonLab.tsx:24,52,63–64` compares the selected saved state with the trace root, explicitly labels complete results as belonging to starting inputs, makes those inputs inspectable, hides original-state exercises while controls show another saved state, and provides a return-to-start action. Returning seeks to index 0 and clears previous answers. At the canonical simultaneous-update frame, controls may correctly show `w1=25/32,b1=-7/64` while the labelled original summary remains `prediction=-3/4`; exercises are absent until controls return to their original values. No mixed-state grading remains in that source path.

2. **Finding 2 closed in source.** `src/platform/numerics.ts:26–41,52–71` checks missing **own** indices before tensor dimension/axis/storage, logit or mask array methods. Present numeric entries still require finiteness and present mask entries require boolean type. `src/platform/trace.ts:11–13` rejects array holes before snapshot mapping. The original sparse storage, sparse shape/axes, mask, logsumexp and snapshot counterexamples now meet an explicit rejection path. Owner-authored regressions in `tests/unit/platform/numerics.test.ts` cover those cases as source; none were executed.

3. **Finding 3 closed in source.** `src/parts/p02/model/iv08.ts:17–27,185–229` and `code/python/p02/iv08.py:62–73,239–284` independently evaluate fresh scalar forward losses at each original parameter plus/minus `h=2^-12`. They do not recursively call full derivation or differentiate the updated loss. Both require baseline and perturbed preactivations to be nonzero with unchanged sign; otherwise an explicit explanation accompanies empty numeric outputs. Smooth entries expose nearby losses, central differences and absolute residuals without pass claims. All four diagnostic frames use original-state controls, and diagnostic tensor IDs are parameter-prefixed. The 19 core outputs are unchanged. Small perturbations are finite-checked without accidentally applying the input-control bounds to the diagnostic stencil. The chapter explains residuals and their limits; the generic selected-step trace/announcement exposes them from the same record.

The final `src/parts/p02/IV08Lab.tsx:20–99` projection also closes the previously unestablished graph/table coverage at source level. It reads root inputs and derived outputs to label the original input → affine → ReLU → prediction → loss path, marks selected operations with text and borders, displays each original parameter/gradient/updated value, and separately labels fresh-forward values. It obtains `nextA1` from the actual `fresh-relu` record. JSX interpolates those recorded values rather than recalculating the model, gradients or updates. `LessonLab` passes the defined record, selected step and root state directly to this projection. Root-versus-fresh labels prevent the earlier state ambiguity from reappearing in the graph.

Authored follow-up assurance sources, still unexecuted:

- `tests/e2e/p02/iv08.spec.ts`: verifies updated controls hide exercises, original starting inputs remain inspectable, return-to-start restores controls/questions and clears answers; also verifies a selected canonical diagnostic announces its mathematically expected derivative/residual and a kink announces exclusion without a residual.
- `tests/unit/p02/iv08.test.ts`: verifies diagnostic losses against the independent quadratic worksheet, four unique parameter diagnostic IDs, original frame state, unchanged core output names and eta-independent diagnostic results; kink/crossing cases require empty residual outputs. The independent four-epsilon V3 sweep remains separate.

Remaining runtime risks: unexecuted TypeScript/MDX/Python syntax and imports; actual binary64 residuals and NumPy/TS parity; hydration and E2E selectors; graph/table text and selection rendering, mobile overflow, keyboard/focus/touch/screen-reader behavior; root/subpath/offline integration and full owner V0–V6 evidence. Canonical zero residuals in the authored assertions are independent mathematical expectations, not measurements. Source inspection establishes no test pass or rendered-view correctness.

The owner reports successful read-only remote-main verification at unchanged SHA `1e2f2ba48b86a12033e1c16e2cb8bb2c4b2c46ae`; this reviewer made no external verification call. No A/shared file was edited. No tests, Python/oracle/numerical scripts, generators, typechecks, builds, servers, browsers, installations, benchmarks or training ran; no Git mutation was made.

Final static verdict: findings **1/2/3 closed in source**; bounded source review complete, with runtime validation required after the resource hold is lifted and separately authorized.

**IMPLEMENTATION COMPLETE — UNVALIDATED — OWNER VALIDATION REQUIRED**
