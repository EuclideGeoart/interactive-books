# Packet A independent mathematical worksheet — IV-06 and IV-07

Status: SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED.
Source-only resource hold: no code, oracle, tests, builds, browsers or numerical scripts executed. This worksheet and the literal fixtures were written from dispatch/p02a.md before reading A's implementation. B owns only the new assurance files enumerated in that dispatch; the owner owns the oracle manifest, integration and Git.

## Independent expanded-polynomial authority

Inputs x,w,b,y are finite scalars in [-100,100], logically [1,1]. Put c=b-y for this derivation only. Substituting the shared expression gives

L = (w^4 x^4 + 2 w^3 x^3 + (1+2c) w^2 x^2 + 2cwx + c^2)/2.

Differentiate this expanded polynomial, rather than implementing a reverse DAG:

- dL/dw = 2w^3 x^4 + 3w^2 x^3 + (1+2c)wx^2 + cx.
- dL/dx = 2w^4 x^3 + 3w^3 x^2 + (1+2c)w^2 x + cw.
- dL/db = w^2 x^2 + wx + c; dL/dy = -(w^2 x^2 + wx + c).

The first derivative is written explicitly as the division-free polynomial; no special case at w=0 is necessary. All operations are rational and differentiable everywhere. For a separate check, the polynomial in q=wx is L=(q^4+2q^3+(1+2c)q^2+2cq+c^2)/2, giving dL/dq=2q^3+3q^2+(1+2c)q+c. Factoring only on paper gives e(2q+1). Neither oracle needs an autodiff engine or an imported implementation.

Forward reconstruction for inspecting intermediate nodes is q=wx, r=wx+b, s=w^2x^2, prediction=w^2x^2+wx+b, error=prediction-y. The independent expanded loss must equal error^2/2.

## Local edge worksheet (IV-06)

Each edge records the receiving operand slot, not just its pair of nodes. The two q-to-s slots s_left and s_right each have local factor q. The grouped derivative 2q belongs to the whole square expression, never to each slot.

| Edge meaning | Local factor | Default |
| --- | --- | --- |
| w to q | x | 2 |
| x to q | w | 1/2 |
| q to r; b to r | 1; 1 | 1; 1 |
| q to s_left; q to s_right | q; q | 1; 1 |
| r to prediction; s to prediction | 1; 1 | 1; 1 |
| prediction to error; y to error | 1; -1 | 1; -1 |
| error to loss | error | 2 |

At default, the w-to-q local factor is 2 while the total loss gradient dL/dw is 12. These answer different questions. At zero q both square factors vanish, but the q-to-r factor stays 1.

## Literal hand arithmetic (both fixtures)

All unlisted inputs use x=2,w=1/2,b=1,y=1. Values below are exact fractions, not rounded displays.

| Case/patch | q,r,s,prediction,error,loss | q contributions r,left,right | q accumulator after r,left,right | dX,dW,dB,dY |
| --- | --- | --- | --- | --- |
| default | 1,2,1,3,2,2 | 2,2,2 | 2,4,6 | 3,12,2,-2 |
| cancellation: w=-1/4 | -1/2,1/2,1/4,3/4,-1/4,1/32 | -1/4,1/8,1/8 | -1/4,-1/8,0 | 0,0,-1/4,1/4 |
| zero-q: w=0,b=0 | 0,0,0,0,-1,1/2 | -1,0,0 | -1,-1,-1 | 0,-2,-1,1 |
| changed-b: b=0 | 1,1,1,2,1,1/2 | 1,1,1 | 1,2,3 | 3/2,6,1,-1 |
| changed-y: y=4 | 1,2,1,3,-1,1/2 | -1,-1,-1 | -1,-2,-3 | -3/2,-6,-1,1 |
| zero-error: b=-1 | 1,0,1,1,0,0 | 0,0,0 | 0,0,0 | 0,0,0,0 |
| negative-q: x=-2,w=3/4 | -3/2,-1/2,9/4,7/4,3/4,9/32 | 3/4,-9/8,-9/8 | 3/4,-3/8,-3/2 | -9/8,3,3/4,-3/4 |

Cancellation arithmetic: (-1/4)(-1/2)=1/8 at each square slot; -1/4+1/8=-1/8; -1/8+1/8=0. Therefore 0 times x or w is zero, although bias and target gradients remain nonzero. For zero-q, e=-1 and the linear path alone yields adjQ=-1, dW=-2. Changed y leaves prediction fixed but changes the loss derivative. Changed b shifts both prediction and residual without changing q or its local square factors.

Reverse dependency order: seed loss=1; error receives e; prediction receives e and y receives -e; r and s each receive e; q receives r,s_left,s_right in that declared order; only then can w and x receive adjQ*x and adjQ*w. b receives e. A stored q node must not overwrite or deduplicate repeated operand slots.

## Shape and invalid-state expectations

The scalar-output Jacobian in input order x,w,b,y is a row [1,4]. Multiplying a scalar seed row [1,1] by that Jacobian gives a row VJP [1,4]. Its transpose is the mathematical column gradient [4,1]. Each individual scalar/tensor remains [1,1]. A local factor, a per-edge contribution and an accumulated total are separate records.

Unknown extra state keys do not affect results. Missing own required keys, nonnumeric/nonfinite required values, and required inputs outside [-100,100] must be unavailable; boundary values ±100 remain legal. No optimizer, update flag or hidden parameter update belongs to these lessons. No data or existing runtime interfaces are changed by B's new files.

## Initial checkpoint before implementation review

A's files have not yet been read. Oracle and fixture sources will be followed by unit/E2E authoring, then a separate adversarial source and pedagogy review of every A file. Initial findings and their final source closure will be recorded separately. Runtime acceptance and manifest integration remain owner work.

## Initial source findings — OPEN at initial read

The independent worksheet/fixtures above predate all A reads. After their notification, B read the first dag.ts, iv06.ts and iv07.ts source and the shared numerical/trace/lab contracts to author assurance against the real interfaces. Arithmetic matched all seven hand cases on source inspection. The owner independently reported the same four source requests:

1. Required state fields initially accepted inherited properties; require own x,w,b,y. New unit sources include inherited-field rejection.
2. Initial local-step inputs were source/target values, omitting the actual other operand (notably x for dq/dw). Local trace inputs must contain the receiving operation's named operands.
3. IV-07 initially led with forward results; its first-four summary should foreground accumulated adjoints.
4. That reorder could duplicate table/summary data-output selectors; final-node adjoint selectors must be distinct from summary selectors.

These are initial open findings, not a claim that they remain unresolved. Final closure is recorded separately after reading A's final files. No A file is edited by B.

## Assurance source inventory

- oracle/p02/iv06_fraction.py: exact expanded-input-polynomial loss and independent local factors; self_check compares all seven literal forward/local cases and invalid/boundary exact inputs.
- oracle/p02/iv07_fraction.py: independently term-differentiated quartic partials; self_check checks all seven literal gradient cases and separately checks edge sums against polynomial derivatives.
- fixtures/p02/iv06.json and iv07.json: hand-authored dyadic values, partial sums, orientation and invalid candidates. No fixture generator was run.
- tests/unit/p02/iv06.test.ts and iv07.test.ts: literal values; record/shape metadata; edge identity/order/partial sums; final accumulated q before propagation to w,x; zero-q and cancellation; required-field/bounds rejection and ignored extras; pure derivation and detached frozen trace.
- tests/e2e/p02/iv06.spec.ts and iv07.spec.ts, plus dag-test-support.ts: actual data-lesson/data-output/named-control/Calculation-step interfaces; every one of ten exercises receives wrong and correct answers with explanatory feedback; default, edit while seeking, announcements, cancellation/zero-q, invalid state and reset; selector uniqueness.

Intended later entry points: python3 oracle/p02/iv06_fraction.py; python3 oracle/p02/iv07_fraction.py; the two Vitest files and two Playwright files. These are descriptions of deferred commands, not executions. Parent must append oracle/p02/manifest.json and integrate chapter/route registrations and NumPy parity; B does not edit manifests.

## Final source closure — models, UI, Python and chapter pedagogy

Status: SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED.

B independently read the complete current sources: src/parts/p02/model/dag.ts, iv06.ts, iv07.ts; src/parts/p02/IV06Lab.tsx, IV07Lab.tsx, DagView.tsx; code/python/p02/dag_reference.py, iv06.py, iv07.py; and both new chapter MDX files. This is a source and manual-mathematics conclusion only. No runtime acceptance, rendered layout, working interaction or test pass is claimed.

Initial findings 1–4 are CLOSED IN SOURCE:

1. forwardDAG now checks Object.hasOwn for each required input before bounded validation; NumPy requires a concrete JSON dict and each key. Unknown extras remain irrelevant. Null/missing/nonfinite and bounds paths are guarded into unavailable results.
2. IV-06 local steps copy the receiving forward operation's named inputs, including w,x for q_w/q_x, q_left/q_right for the two square slots, prediction/y for subtraction and error for the unary half-square. Python exposes the same operands. Unit source now asserts all eleven input records against independently specified operand names/values.
3. IV-07 orders its first four outputs loss,adjQ,adjW,adjX in both languages. Its summary distinguishes completed totals from partial trace sums.
4. The forward-node table uses node_* and final_adj* selectors, so the summary's adjQ/adjW/adjX do not collide. Local and reverse tables retain their own edge keys. E2E source asserts selector uniqueness.

Forward arithmetic, every local factor, and the reverse edge order agree with the worksheet. The two square factors are q, not 2q. Reverse q contributions arrive once each in order r_q,s_left,s_right, before q_w/q_x propagate the total. Accumulators are fresh per derivation. No optimizer/update path or hidden autograd exists. All scalar tensor records use [1,1]; the four input-ordered derivative records have the declared row and column orientations.

DagView projects numeric node values, factors and completed adjoints directly from result.outputs. Its partial reverse rows read saved StepRecord inputs/outputs; selected trace and highlighting share step IDs. The SVG has a title/description and a keyboard-focusable scrolling region; accessible tables expose every number independently of SVG layout. Native named controls, shared reset/seek handling, aria-live outputs and invalid-state hiding are present in source. The reverse graph openly labels node adjoints as completed totals; selected operations show partial values. Actual browser/accessibility/geometry behavior remains unverified.

### Five-exercise audit

| Lesson | Vocabulary/intuitive | Arithmetic 1 | Arithmetic 2 | Interpretation/edit | Transfer/counterexample |
| --- | --- | --- | --- | --- | --- |
| IV-06 | One stored q versus two operand slots | Current q=wx | Current single square-edge factor q | Target-only edit leaves prediction fixed | Zero square factors leave linear r path |
| IV-07 | Adjoint as total loss sensitivity | Sum current three contributions | Current adjW=adjQ*x | Target subtraction explains adjY sign | Nonzero incoming contributions cancel while loss remains positive |

Each exercise has three distinct alternatives, a valid answer index and a corrective explanation identifying the operation or dependency. Dynamic arithmetic/prompt/feedback values are drawn from the current numerical record. The ten-question E2E helper authors both wrong and correct feedback checks for every exercise; edit/reset clears prior answers in the shared lab source.

Both MDX frontmatters match plan IDs, exact titles and prerequisite arrays (IV-06: IV-05,III.10; IV-07: IV-06,III.6,III.8). Both begin with a concrete problem and solved editable lab, define vocabulary/symbols/shapes before dense derivations, fully work forward/reverse arithmetic, explain all intermediate quantities, show optional deeper square algebra, and discuss meaningful limits. IV-06 distinguishes local factors from total gradients; IV-07 defines the scalar seed, reverse topology, row VJP and transposed column gradient and works cancellation and zero-q explicitly. Actual NumPy files and the required sibling helper are raw-imported through PythonSource. CLI forms default/full JSON/'-' stdin are documented. Both use PrerequisiteLink IDs, avoid raw planned-chapter URLs, provide concrete recaps and bridge to the next concept. The explanatory depth is substantial and within the dispatch's approximate beginner-length guideline; no word-count program was run.

### Supporting parent V3/V5 sources (read-only review)

Read completely: tests/unit/platform/p02-dag-gradient.test.ts and tests/unit/platform/p02-dag-python-parity.test.ts. No ownership change or edits by B.

For a quartic f(t)=At^4+Bt^3+Ct^2+Dt+E, central differencing gives D_h f-f'=h^2(4At+B). Substituting the independent expanded loss gives h^2*x^3*(2q+1) for w and h^2*w^3*(2q+1) for x. Dependence on b/y is quadratic, so that truncation term is zero. The authored V3 source uses fresh IV-06 losses against IV-07 adjoints for all seven small dyadic cases at h=2^-8, and compares the exact nonzero truncation term instead of incorrectly expecting exact equality to the derivative. These fixtures/perturbations keep their dyadic arithmetic within binary64 significand capacity; this claim is confined to these cases, not arbitrary edits or bounds.

The authored V5 source supplies complete states to NumPy's CLI and compares outputs, step IDs/operands/outputs/state and tensor IDs/shapes/axes/dtypes/values/precision. JSON normalization explicitly equates signed zeros and omits absent state. Both languages retain the same operation/edge/output ordering. This is supporting parity, not independent proof: the expanded Fraction authorities and literal fixtures remain separate. Subprocess behavior, imports, NumPy availability and actual equality remain unexecuted owner checks.

## API, tensor and selector handoff

Exports: DEFAULT_IV06, DEFAULT_IV07; deriveIV06/deriveIV07(state:Record<string,number>):NumericalResult. Required own inputs x,w,b,y, each [-100,100]. Defaults x2,w1/2,b1,y1.

- Forward outputs: loss,prediction,q,r,s,error,errorSquare,x,w,b,y.
- Edge IDs: q_w,q_x,r_q,r_b,s_left,s_right,prediction_r,prediction_s,error_prediction,error_y,loss_error. IV-06/07 expose local_<edge> for all eleven.
- IV-07 totals: adjLoss,adjError,adjPrediction,adjR,adjS,adjQ,adjX,adjW,adjB,adjY. Every reverse edge additionally exposes contribution_<edge>,before_<edge>,after_<edge>.
- IV-07 q aliases: qFromR,qFromSLeft,qFromSRight,qAfterR,qAfterSLeft,qAfterSRight.
- Forward step IDs: forward_q,forward_r,forward_s,forward_prediction,forward_error,forward_loss. IV-06 appends local_<edge> in the declared edge order. IV-07 appends seed_loss then reverse_<edge> in loss_error,error_prediction,error_y,prediction_r,prediction_s,r_b,r_q,s_left,s_right,q_w,q_x order.
- Each numerical output is a scalar tensor; step outputs also have tensor IDs <stepId>.<key>. IV-07 additionally has inputJacobian [1,4], seedRow [1,1], vjpRow [1,4], inputGradient [4,1], ordered x,w,b,y.
- UI: data-lesson IV-06/IV-07; named controls Input x,Weight w,Bias b,Target y; Calculation step, Inspect operand edge, Reset example, Previous step, Next step. Table selectors node_<node>, final_<adjointKey>, local_<edge>, contribution_<edge>, after_<edge>; summary uses the first four output keys.

## Remaining limits and owner work

No additional source arithmetic or pedagogy blocker found. This packet does not complete Part II. The owner retains manifests, registration, Git, protected-tree inventory and all V0–V6 execution after the human lifts the hold. In particular compiler/MDX syntax, actual oracle execution, NumPy import/CLI/parity, signed-zero rendering, browser selectors/announcements, keyboard/focus/mobile/theme/overflow and offline behavior are runtime risks, not evidence obtained by this review. Books I–III and existing IV-08 files were not edited by B. No Git mutation occurred.

## Final stable-handoff confirmation

Read A's complete documentation/parts/p02/PACKET_A_AUTHOR_NOTES.md after its final handoff. Its twelve-file inventory, APIs, output/step/tensor IDs, selector prefixes, hand mathematics and exercise indices agree with the sources inspected above. Confirmed both MDX examples now use python3; the earlier host-spelling request is CLOSED IN SOURCE. The owner can register/integrate this packet: no open source mathematics or pedagogy blocker remains from B's review. Source readiness is not runtime acceptance.

B authored exactly these ten new paths, all within dispatch ownership:

- oracle/p02/iv06_fraction.py
- oracle/p02/iv07_fraction.py
- fixtures/p02/iv06.json
- fixtures/p02/iv07.json
- tests/unit/p02/iv06.test.ts
- tests/unit/p02/iv07.test.ts
- tests/e2e/p02/dag-test-support.ts
- tests/e2e/p02/iv06.spec.ts
- tests/e2e/p02/iv07.spec.ts
- documentation/parts/p02/PACKET_A_MATH_REVIEW.md

The independent worksheet and fixtures were notified before reading A; both oracles were then authored from the expanded polynomial before the first A read. Final B-only static refinements assert all actual local operands and first-four summary keys, use the final_adjB table selector, and match the SVG's title-plus-description accessible name by its stable title prefix. Scoped read-only Git status lists those ten paths as new; B made no commits or other Git mutations. No manifest, A source, IV-08, shared platform source, or Books I–III file was edited by B.

All executable assurance remains authored and UNEXECUTED. Heavy validation campaigns executed: 0.

IMPLEMENTATION COMPLETE — UNVALIDATED — OWNER VALIDATION REQUIRED
