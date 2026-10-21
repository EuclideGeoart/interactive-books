# Packet C independent mathematics and source review — IV-11–IV-13

B / Sol Extra High, 2026-10-21. Signed authority: documentation/dispatch/p02c.md.
Status: independent derivations recorded BEFORE reading A's packet C source.
SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED applies only to the final static review below; it is not numerical execution evidence.

## Scope and hold

B owns only NEW oracle/p02/iv11_fraction.py, iv12_fraction.py, iv13_decimal.py; fixtures/p02/iv11.json, iv12.json, iv13.json; tests/unit/p02/iv11.test.ts, iv12.test.ts, iv13.test.ts; tests/e2e/p02/iv11.spec.ts, iv12.spec.ts, iv13.spec.ts; and this worksheet. These are thirteen physical files. Existing helpers are read-only. Owner alone changes manifests, parity sources, shared code and Git. No extra subagents, worktrees, dependencies or generated expectations.

HARD HOLD preserved: author source/prose/fixtures/tests/oracles only; manual algebra and narrow source/Git reading allowed. No tests, reference/oracle/numerical execution or scratch calculations, fixture generators, types/compilation/builds, installs, servers/browsers/Playwright/screenshots/accessibility scans, training/profiling/benchmarks. No agent Git mutations, no Books I–III/shared-source/manifests edits; no push/merge/deploy. No prior IV-01–IV-10 edits.

## Independent derivation: IV-11

Let q=theta, h>0. Expand the declared loss before differentiating:

L(q)=q^4/2-y*q^2+y^2/2.
L(q+h)=L(q)+(2*q^3-2*y*q)*h+(3*q^2-y)*h^2+2*q*h^3+h^4/2.
L(q-h)=L(q)-(2*q^3-2*y*q)*h+(3*q^2-y)*h^2-2*q*h^3+h^4/2.

Subtracting gives D_h=(L(q+h)-L(q-h))/(2*h)=2*q*(q^2-y)+2*q*h^2. The signed exact truncation is 2*q*h^2; its magnitude is abs(2*q*h^2). This identity is rational arithmetic authority, NOT the computed binary64 residual. Evaluate actual plus/minus losses independently; do not substitute D_h into the model or manufacture roundoff or a U curve.

At q=1,y=0,h=1/8: q+=9/8, q-=7/8; squares 81/64 and 49/64; losses 6561/8192 and 2401/8192. Their difference 4160/8192=65/128; divide by 1/4 ->65/32. Analytic derivative 2, residual 1/32. At q=-1 the estimate is -65/32, signed truncation -1/32, magnitude 1/32. At q=1,y=1 losses 289/8192 and 225/8192 give estimate 1/32 versus derivative 0. At q=0,y=1 both losses are 3969/8192, so estimate, derivative and truncation are exactly zero. An honest smooth diagnostic can have a stored zero error.

For ReLU at q=0,y=1: L(-h)=1/2, L(h)=(1-h)^2/2, so D_h=-1/2+h/4, equal to -15/32 at h=1/8. Left/right LOSS derivatives are 0 and -1; derivative selection 0 is a backprop convention, not a classical derivative here. For y=0 the loss is ReLU(q)^2/2, whose derivative at zero DOES exist and is zero. The underlying activation still has a kink; the conservative diagnostic excludes that activation boundary, without falsely claiming every composed loss is nondifferentiable.

At q=1/16,y=1,h=1/8: q+=3/16, q-=-1/16; losses 169/512 and 1/2; estimate -87/128, derivative at the baseline -15/16, but no accepted smooth comparison. At q=h=1/8,y=1 the endpoint lands on zero; the estimate -7/8 happens to equal the baseline derivative -7/8 but must still be excluded. At q=-1,y=1, the negative-branch constant loss has derivative/estimate zero; at q=1,y=0 both are 1. +0 and -0 select the same activation-boundary status.

Binary64 unresolved-step authority: at q=1,h=1e-16, q+h rounds to q; at q=10,h=1e-16 both sides round to q. Neither can support an accurate-zero claim. Perturbations beyond the editor interval (e.g. q=10,h=1) still evaluate the declared finite loss at 11 and 9; they are not clamped. h=10^-k for k=1..16 plus h=1/8 gives 17 actual rows by default; a selected h already in the sweep gives 16, not a duplicate.

## Independent derivation: IV-12

Authored examples (x0,y0)=(1,1), (x1,y1)=(2,0). Independent sample polynomials: L0=(w^2-2w+1)/2, L1=2*w^2; derivatives w-1 and 4*w. Mean F=(5*w^2-2*w+1)/4, F'=(5*w-1)/2. Completing the square gives F=(5/4)*(w-1/5)^2+1/5: optimum w=1/5 has irreducible loss 1/5, not zero. Full-batch error multiplier is 1-(5/2)*eta; contraction 0<eta<4/5 is specific to this quadratic and does not describe arbitrary SGD or general learning.

Default step 1: w=0; predictions [0,0], errors [-1,0], sample gradients [-1,0], sum -1, divisor 2, mean -1/2, selected batch mean loss 1/4. eta=1/4 gives subtractive delta eta*g=-1/8, move +1/8, next w=1/8, fresh all-data loss 53/256.
Step 2: predictions [1/8,1/4], errors [-7/8,1/4], sample gradients [-7/8,1/2], sum -3/8, mean -3/16, selected loss 53/256; subtractive delta -3/64, next w=11/64, fresh F=3293/16384. The full dataset is reevaluated after the update, not copied from batch loss.

Forward size-one order: sample 0 has g=-1 and loss 1/2 ->w=1/4,F=13/64. Sample 1 then has prediction 1/2,error 1/2,g=1,loss 1/8 ->w=0,F=1/4. Reverse order: sample 1 initially has zero loss/gradient, leaving w=0,F=1/4; sample 0 then reaches 1/4,F=13/64. At size 2 order has no effect. eta=0 keeps w fixed while selection still advances. eta=1 full batch goes 0 ->1/2,F=5/16 ->-1/4,F=29/64, demonstrating increase.

Only batch sizes 1 and 2 exist here. No random shuffling and no monotone/epoch/stochastic expectation promise. Starting controls do not resume history; all trace-current parameters are separate. Bounds apply to STARTING w only. Finite subsequent w outside [-10,10] must not be clamped or rejected merely for leaving the editor interval.

## Independent derivation: IV-13

F(w)=w^2/2 and g=w at OLD w. Classic momentum uses v'=beta*v+g followed by w'=w-eta*v'. No dampening, Nesterov or eta inside v. From w=1,v=0,beta=1/2,eta=1/8: v1=1,w1=7/8,F1=49/128; v2=1/2+7/8=11/8,w2=7/8-11/64=45/64,F2=2025/8192. beta=0 instead yields v2=7/8,w2=49/64,F2=2401/8192. eta=0 keeps w=1 but v advances 1,3/2. Negative starting w changes signs of w/g/v but not loss.

A memory/overshoot counterexample supplied independently by the owner and checked by hand: beta=1/2,eta=1,w=1 gives v1=1,w1=0,F1=0; then g2=0,v2=1/2,w2=-1/2,F2=1/8. Zero gradient alone does not zero velocity.

Adam starts m=v=t=0. At step 1, beta1=beta2=1/2: m=v=1/2; factors 1/2; mhat=vhat=1. sqrt(vhat)+epsilon=1+1/8=9/8; subtractive delta=(1/8)/(9/8)=1/9; w1=8/9,F1=32/81. This exact rational authority detects epsilon INSIDE sqrt and incorrect bias correction.

At step 2: g=8/9; m=1/4+4/9=25/36; v=1/4+32/81=209/324; t=2, factors 3/4; mhat=25/27,vhat=209/243. Let s=sqrt(209/243), d=s+1/8, delta=25/(216*d), w2=8/9-delta. No claim that s or w2 is rational.

Literal hand bounds (not program output): 0.9274^2*243=208.99719468<209 and 0.92741^2*243=209.0017018683>209, so 0.9274<s<0.92741; 1.0524<d<1.05241. Since 227.32056*0.10997=24.9984419832<25 and 227.3184*0.10998=25.000477632>25, 0.10997<delta<0.10998. Consequently 0.77890<w2<0.77893 and 0.30334<F2<0.30337. Independent Decimal source uses 80/110-digit moment histories and agreement bounds; this source has NOT run. The fixture is a literal enclosure, never a generated decimal result.

With beta1=beta2=0 the first step is unchanged, but step 2 has mhat=8/9,vhat=64/81,s=8/9,d=73/72,delta=8/73,w2=512/657,F2=131072/431649. eta=0 still advances t and moments (m=v=1/2 then 3/4). w=0 keeps g/m/v zero with finite denominator epsilon; epsilon=1 gives first d=2,delta=1/16,w1=15/16,F1=225/512. Starting state is always reset history; inactive controls are still validated.

## Final adversarial source review and closure

Pending A's complete packet C sources and owner's supporting test source. No A source read before the independent sections above were authored. Review must cover all models/labs/NumPy/MDX, every one of the fifteen corrective exercises, fixture/API correspondence, and scripts/run-oracles.mjs plus tests/unit/platform/oracle-runner.test.ts read-only. SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED must not be interpreted as tests passing.

### Review progress: findings sent to owner/A

Independent source reads now cover all four TS models/helper, all five UI files, all four Python sources, IV11/12 MDX, all fifteen exercise objects, and the three owner supporting runner/record/parity sources. IV13 MDX is still being authored at this checkpoint.

- Owner's selected-row and total-versus-last-update output collision findings are resolved in current TS/Python sources: primary selectedComparisonValid and totalLossChange are distinct from last-row diagnostics. B unit/E2E sources explicitly protect them.
- Old velocity/m/v/t are present in IV13 stored inputs and outputs, matching the preceding saved post-state. New-memory operands and all intermediates remain separate. B's Decimal oracle now names iteration separately from Adam t; inactive Adam t stays zero in momentum mode.
- The formerly malformed Python IV11 tail is coherent by full source read: sweepH construction, optional smoothResiduals, trace.result assignment, selected-field update and return are all present. Both languages use decimal-parsed sweep inputs. Nothing was compiled or executed.
- The owner's requested plot refinement now overlays stored theoretical truncation crosses with actual residual circles, uses a joint positive-log scale and separate zero lane, and retains theoretical values for unresolved quartic h. One wording finding sent for correction: the SVG description still says all invalid rows are omitted, while theoretical crosses remain. Say unavailable ACTUAL comparisons are omitted and the independent theoretical series remains.
- IV12 prose correctly derives F=(5/4)(w-1/5)^2+1/5 and its toy-specific contraction interval. One minor precision finding sent for correction: "nonlinear state updates" should say "parameter updates"; these particular update maps are affine and need not commute.
- Corrective exercises: IV11 independent/plus-loss/analytic/smaller-h/kink answers [0,1,2,1,2]; IV12 batch/gradient/move/order/overshoot [1,0,2,0,1]; IV13 memory/first-memory/first-move/restart/zero-gradient [2,0,1,2,1]. All fifteen have distinct prompts and substantive explanations for correct and incorrect choices. Current-number questions read stored starting-path records. B E2E uses existing allFiveExercises read-only to check wrong AND correct feedback for each.
- Owner supporting source review: Python -E ignores PYTHONOPTIMIZE before loading each oracle; temporary failing-oracle regression expects exit 1 and its AssertionError and cleans up in finally. p02-optimizer-records.test.ts protects selected status, total change and old memory for both methods. p02-optimizer-python-parity.test.ts compares numeric records exactly for IV11/12/momentum and uses a fixed 64-epsilon abs/relative bound only for the short nondegenerate Adam cases, with integer metadata and zeros exact. Text/provenance differences are intentionally outside numeric parity. These sources were read, never imported/run.

### B source inventory and tolerance policy

The optional authorized NEW tests/unit/p02/optimizer-test-support.ts is used by all three new unit files; total B physical file count is fourteen (thirteen mandatory plus this helper). It reuses old malformed/record helpers read-only and applies the narrower per-chapter input bounds. Mathematical zero expectations remain exact (either floating-zero sign allowed). Dyadic IV11/12/momentum authorities use exact binary64 comparison. Short rational Adam cases use 64*Number.EPSILON*(1+abs(expected)); the independent Decimal oracle uses 80 versus 110 digits with an authored 1e-70 agreement bound. These fixed envelopes were selected from the bounded arithmetic path before execution, never from observed implementation discrepancies. Default second-Adam literal intervals come from the manually squared bounds above, with no claimed generated high-precision decimal fixture.

Final closure still requires IV13 MDX and a source reread of the two requested wording corrections. No B manifest edits, Git changes or validation execution.

All three MDX chapters have now been read completely. IV13 derives velocity's finite history and Adam's geometric-sum correction factors, distinguishes v from centered variance, computes both default steps, shows the zero-gradient memory overshoot, and explicitly separates exact rational authority from binary64 and later Decimal validation. Each chapter raw-imports its actual Python and helper and uses the plan-exact title, slug and prerequisite IDs.

Fixture representation refinement: IV11's ReLU cases use literal null for the inapplicable QUARTIC truncation magnitude; the oracle returns None, while the TS result is required to omit that field. This avoids a fake zero for an inapplicable series. All actual defined model numbers remain finite. Current B unit assertions explicitly check absence for ReLU and exact values for the quartic.

## FINAL INDEPENDENT CLOSURE — 2026-10-21

SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED

The complete A implementation has been read adversarially: four TS model/helper files, five UI/projection files, all four Python reference/helper files, all three full MDX chapters, all fifteen exercise objects, and final PACKET_C_AUTHOR_NOTES.md. Owner supporting scripts/run-oracles.mjs and tests/unit/platform/{oracle-runner,p02-optimizer-records,p02-optimizer-python-parity}.test.ts were read only, never executed. Source review found no remaining mathematical or API blocker in this bounded packet.

Final separate findings closure:

1. CONFIRMED in final source: IV12/13 primary totalLossChange cannot be shadowed by per-update lossChange; IV11 selectedComparisonValid and other selected fields cannot be replaced by the final tiny sweep row. Unit and owner regression sources defend these distinctions.
2. CONFIRMED: oldVelocity/oldM/oldV/oldT are actual recorded inputs as well as outputs for each IV13 update; no step.state supplies an incomplete resume state. Controls are starting inputs, edits rebuild histories from zero memory, and trace-current parameters are independently labeled.
3. CONFIRMED: iv11.py has a coherent result/tensor/return block; decimal-parsed sweep inputs match TS. Exact V5 diagnostic comparisons are appropriate source intentions; their execution is still deferred.
4. CONFIRMED after the requested wording correction: DiagnosticPlot's description now says invalid rows have no computed-residual marker while theoretical quartic markers may remain. Its caption separately explains zero residual squares and zero theoretical crosses. Both positive series use the same log range and stored rows; no fake U curve or runtime accuracy claim is present. B E2E source protects the theoretical series, absent ReLU series and actual-zero square markers.
5. CONFIRMED after the requested correction: IV12 now says "parameter updates", without incorrectly calling its affine toy update maps nonlinear. The inconsistent-data minimum F(1/5)=1/5, toy-specific 0<eta<4/5 full-batch contraction and finite later weights beyond editor bounds are explicit.
6. CONFIRMED: ReLU y=1 at zero has loss slopes 0 and -1; y=0 has a differentiable loss composition while the conservative diagnostic still excludes the underlying activation boundary. No claim that all ReLU compositions inherit nondifferentiability remains.
7. CONFIRMED by bounded final read of owner's two prose changes: IV13's velocity-history recurrence uses generic momentum index k, explicitly reserving record t for Adam. Its bridge returns to the earlier hand-differentiated network for optional framework GRADIENT comparison; it makes no optimizer-equivalence claim.
8. CONFIRMED by final author-note read: API, keys, axes, operation order, source-only handoff, ownership and fifteen exercise answers match the reviewed code and B test source. No new manifest/shared/helper edit is requested by B. Prior source checkpoint observed read-only: 560ac520a321c720e1c6dba986bc0f1b288ae255 on feature/book-iv-implementation. No B Git mutation or commit.

### Exact B-owned changed paths and deferred entry points

All paths below are NEW files under the sole authorized source root:
/media/mario-geometry/WD_SN7100_NVMe/coding-projects/interactive-books-worktrees/book-iv-development/Interactive-Neural-Networks-Transformers-LLMs-Book

- oracle/p02/iv11_fraction.py
- oracle/p02/iv12_fraction.py
- oracle/p02/iv13_decimal.py
- fixtures/p02/iv11.json
- fixtures/p02/iv12.json
- fixtures/p02/iv13.json
- tests/unit/p02/iv11.test.ts
- tests/unit/p02/iv12.test.ts
- tests/unit/p02/iv13.test.ts
- tests/unit/p02/optimizer-test-support.ts
- tests/e2e/p02/iv11.spec.ts
- tests/e2e/p02/iv12.spec.ts
- tests/e2e/p02/iv13.spec.ts
- documentation/parts/p02/PACKET_C_MATH_REVIEW.md

The three oracle scripts' __main__/self_check entry points and the six test files are intended ONLY for later owner execution after human clearance. Owner alone registers oracle manifest entries, physical lesson manifests and global parity sources. No fixture was generated by executing any implementation, oracle or calculation program.

### Final API / record / selector handoff

- IV11: DEFAULT_IV11 / deriveIV11; theta,y,mode,epsilon. Primary outputs in order: analyticGradient,selectedH,loss,selectedComparisonValid. Steps baseline,sweep_0..sweep_(n-1); selected row has selected=1. Row keys h,thetaPlus,thetaMinus,lossPlus,lossMinus,stepResolved,activationBoundary,comparisonValid; central only when resolved, absResidual only when a valid smooth comparison, truncationMagnitude only for the quartic. Selected row fields additionally use selected + capitalized key, independent of aggregate last-row records. Tensors sweepH [n,1], smoothResiduals [valid_n,2] (omit when empty). UI selected table row uses aria-current; numerical selector suffixes sweep_{row}_{quantity}. Default h1/8 adds a seventeenth row; an existing decimal grid h does not duplicate a row.
- IV12: DEFAULT_IV12 / deriveIV12; w,eta,batchSize,order,steps. Primary outputs finalW,finalLoss,initialLoss,totalLossChange. Steps initial,update_1..N. Each update exposes selected sample IDs, both sample predictions/errors/losses/raw gradients and selection flags, batchGradientSum,divisor,gradient,batchLossSum,batchLoss,delta,parameterChange,currentW,nextW,fullLossBefore,fullLossAfter,lossChange. Tensors dataset [2,2],path [N+1,3],selectedSamples [N,batchSize],sampleHistory [N,2,5]. delta is the signed amount SUBTRACTED, parameterChange is -delta. Starting w bounds never clip later finite w.
- IV13: DEFAULT_IV13 / deriveIV13; w,eta,method,beta,beta1,beta2,epsilon,steps. Same four primary outputs and initial/update step IDs as IV12. Old memory inputs/outputs oldVelocity,oldM,oldV,oldT; post-state velocity,m,v,t. Momentum adds retainedVelocity. Adam adds gradientSquare,retainedM,newM,retainedV,newV,beta1Power,beta2Power,correction1,correction2,mHat,vHat,rootVHat,denominator. Both record gradient,currentW,nextW,delta,parameterChange,fullLossBefore,fullLossAfter,lossChange. Tensors path [N+1,3],optimizerMemory [N+1,4]; Adam t increments before correction and remains zero when inactive. Epsilon is outside sqrt; eta*mHat is formed before division. No resumed custom memory.
- IV12/13 UI selectors trace_currentW,trace_nextW,path_{time}_{w,loss},trace_update_{n}_{quantity}; exact label Starting parameter w; shared Calculation step / Previous step / Next step / Reset example. Projection selectors are prefixed, leaving four unique primary output selectors. Existing test helpers are imported read-only. Canonical Python derive_iv11/12/13 support default/full-JSON/'-' stdin as authored source.

### Remaining owner validation risks

No tests, Python/reference/oracle/numerical or scratch programs, fixture generation, typechecks, compilation/builds, servers, browsers/scans/screenshots, installs, training, benchmarks or profiling ran. Campaign count remains 0. Later owner validation must check parsing/types/MDX, exact numeric-record parity and independent oracle assertions, event/reset behavior, exercise feedback, accessible SVG/table projection, theme/mobile/keyboard layout and engine-specific tiny-step behavior. The broad literal second-Adam enclosure is intentionally hand-proven; high-precision Decimal history comparison and the fixed binary64 budgets are authored checks, not observed outcomes. No runtime acceptance, freeze, release readiness or passing-test claim is made.

IMPLEMENTATION COMPLETE — UNVALIDATED — OWNER VALIDATION REQUIRED
