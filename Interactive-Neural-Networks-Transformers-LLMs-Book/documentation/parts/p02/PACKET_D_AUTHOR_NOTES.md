# Packet D — A implementation handoff

SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED

IMPLEMENTATION COMPLETE — UNVALIDATED — OWNER VALIDATION REQUIRED

A / Sol High, signed `documentation/dispatch/p02d.md` including owner refinements. Work performed directly in the authorized feature worktree, branch `feature/book-iv-implementation`, against prior source checkpoint `dc0f7a1c3c7f624f1efea0e9757caf23537e3285`. No Git mutation or commit by A. Only the following twelve NEW A paths were authored. All prior/shared sources, manifests, Books I–III and IV-08 remain read-only.

## Exact changed paths

1. `src/parts/p02/model/iv14.ts`
2. `src/parts/p02/model/iv14-report.ts`
3. `src/parts/p02/model/iv15.ts`
4. `src/parts/p02/IV14Lab.tsx`
5. `src/parts/p02/AutogradReport.tsx`
6. `src/parts/p02/IV15Lab.tsx`
7. `src/parts/p02/chapters/pytorch-autograd-as-an-independent-check.mdx`
8. `src/parts/p02/chapters/initialization-regularization-and-gradient-pathologies.mdx`
9. `code/python/p02/iv14.py`
10. `code/python/p02/iv14_torch.py`
11. `code/python/p02/iv15.py`
12. `documentation/parts/p02/PACKET_D_AUTHOR_NOTES.md`

No optional DepthView/depth_reference was needed: the existing LessonLab and ordinary accessible tables cover the actual chain. No dependency, duplicate manual gradient engine or full optimizer engine was introduced.

## Stable public interfaces

- `model/iv14.ts`: `DEFAULT_IV14 = DEFAULT_IV09`; `deriveIV14(state): NumericalResult` delegates unchanged IV09 numerical core and changes explanatory provenance only. Outputs/tensors/step IDs stay IV09-compatible. No framework result lives in the manual record.
- `model/iv14-report.ts`: `parseIV14Report(text, state): IV14Report` throws a corrective `NumericalFault` on rejection. `compareIV14Report(report, manualNumericalResult): IV14Comparison[]` rechecks exact input binding. Constants `IV14_REPORT_MAX_BYTES=65536`, schema/model, ATOL and RTOL exported.
- Exact report keys: `{schema:'book-iv-autograd-v1',model:'IV09-two-neuron-relu-half-square',dtype:'float64',backwardPasses:1,producer:{library:'torch',version:string},inputs:exact12Fields,loss:number,prediction:number,gradients:{x:[2],W:[[2],[2]],b:[2],v:[2],c:number}}`. `[2]` denotes a dense two-number array, not the literal singleton number 2. No target gradient. All keys exact, all numerical leaves finite, all twelve inputs exactly match current state. Producer version is a nonempty claim, not execution proof.
- Comparison rows in order: prediction, loss, x[0/1], W[0,0/0,1/1,0/1,1], b[0/1], v[0/1], c; fields `name,manual,imported,residual,budget,agrees`. Both tolerance constants are `128*Number.EPSILON`. For nonzero manual values budget is `ATOL+RTOL*max(abs(manual),abs(imported))`, illustrative for a few dozen scalar operations in the conditioned toy. If manual is exactly zero, displayed budget is zero and imported must equal zero (±0 equal); every tiny nonzero claim remains a mismatch. Cancellation/kinks can need investigation; a mismatch alone assigns no blame. Actual values are preserved.
- `model/iv15.ts`: `DEFAULT_IV15`, `deriveIV15(state): NumericalResult`. Exactly the signed ten fields/defaults/bounds; no silent probe-index clamping. First four output keys are `prediction,dataLoss,penalty,objective`. Also `error,dataGradientNorm,totalGradientNorm,inputGradient`, per-layer `w0,z0,h1,slope0,dH1,dZ0,dW0,dH0,totalGradient0` etc, and `h0=x`.
- Update outputs per layer: `sgdCoupled0,sgdDecoupled0,adamCoupled0,adamW0`. Branch prefixes `sgd`, `adamCoupled`, `adamW` produce actual `prefixprediction`, `prefixerror`, `prefixDataLoss` plus every fresh layer product/activation/slope. No subsequent total objective is mislabeled as data loss. The starting loss trace also retains `DataLoss`; canonical summary key is `dataLoss`.
- First Adam operands per layer: `coupledSquare0,M0,V0,MHat0,VHat0,Root0,Denominator0,Numerator0,Delta0` with the prefix repeated on each key; same `data` prefix for AdamW's adaptive portion. Both branches explicitly evaluate fixed beta1=beta2=1/2, t=1, old m=v=0, including `g*g`, half-moments, corrections, root, numerator, denominator and division. No abs(g) machine shortcut.
- Tensors: `weights,activations,preactivations,slopes,dataGradients,totalGradients,activationAdjoints,preactivationAdjoints,sgdCoupled,sgdDecoupled,adamCoupled,adamW`. Rank1 `[depth]` on axis `layer`, except activations/activationAdjoints `[depth+1]` on `input_then_layer`. Probe indices zero-based; mathematical lesson layer numbers one-based.
- IV15 step IDs: `initialize`; `forward_l`, `loss`; `reverse_l` in reverse order; `penalty_update_l`; `norms`; then `sgdforward_l,sgdloss`, `adamCoupledforward_l,adamCoupledloss`, `adamWforward_l,adamWloss`. Maximum depth8 gives 54 finite-data steps, within the shared trace cap.
- Python `iv14.py` exposes `derive_iv14`, transparently imports unchanged `iv09.py` and `layer_reference.py`; all three shown raw. Optional self-contained `iv14_torch.py` exposes `derive_iv14_torch`; its genuine leaves/graph/one backward call read actual .grad and import no manual gradients. `iv15.py` exposes `derive_iv15`, using read-only `layer_reference.py` packaging. Both files shown raw. All CLIs accept default/no argument, full JSON, or `-` stdin. No invocation occurred.

## Import UI state and accessibility

The labelled native local file input caps file bytes before reading, and the parser caps UTF-8 text bytes again. State starts NOT RUN and never imports tests/fixtures. A loaded report binds both a detached complete state and the actual immutable derived result identity. Rendering checks both synchronously, so it cannot pair old report values with new manual results even before effects run. Reset always rebuilds LessonLab's result and invalidates the report, including a same-default reset; reverting edited numbers does not resurrect it. Invalid input unmounts the projection. File read completions are discarded after calculation changes/new selections/clear; unmount cleanup invalidates pending reads too. Shared LessonLab was not edited.

Successful parsing displays IMPORTED, not authenticated execution or runtime acceptance. Each imported value, manual value, absolute residual, budget and mismatch is shown independently. No report updates manual inputs, tensors or traces. Tables have captions/headers and labelled keyboard-focusable overflow regions; errors/status use alert/live text. File content is rendered as text only. Reset, trace navigation and five graded corrective exercises use the existing LessonLab.

## Manual mathematical review

IV14: z=(7/4,1/2), a=z, p=5/8, error=-3/8, loss9/128. Readout dV=(-21/32,-3/16), dC=-3/8; hidden dZ=dB=(-3/16,3/8). Outer dW=[[-3/8,3/16],[3/4,-3/8]], input dX=(-3/8,9/32). These are reused mathematical values, not framework evidence. IV09 numerical code and independent authority remain unchanged.

IV15 default: h=(1,1/2,1/4,1/8), error1/8,dataLoss1/128. Reverse gives each distinct dW1/32 and input derivative1/64; data norm sqrt(3)/32. Weight squares3/4 yield penalty3/32,total13/128,total gradients5/32,total norm5sqrt(3)/32. SGD weight123/256. Coupled first moment m5/64,v25/2048,mHat5/32,vHat25/1024,root5/32,denominator9/32,numerator5/256,delta5/72,weight31/72. Data first moment m1/64,v1/2048,mHat1/32,vHat1/1024,root1/32,denominator5/32,numerator1/256,delta1/40; AdamW old-weight decay1/64 gives147/320. Every reported subsequent loss is a fresh full-vector forward pass.

Independent hand cases included in lesson: linear weights(0,1/2,1/2),x=y=1 gives data dW(-1/4,0,0),dX0 without division; depth1 default gives coupled first weight19/48 and AdamW123/320; linear depth8 alpha1/2 gives p1/256 and each data dW1/32768. No derivative is a tied-alpha sum.

ReLU-zero is a disclosed selected0 at an undefined activation derivative. tanh slope is stored binary64 `1-h*h` and can round0 while the real slope is positive. First-moment or squared-gradient underflow can break the symbolic abs(g) shortcut, so the actual operations are retained in both languages. Scalar-chain observations are not vector-network initialization prescriptions; no fake training plot or general descent claim.

## Source review / parent integration

Both plan-exact chapters have complete beginner openings, defined symbols/axes, worked calculations, misconception/counterexample sections, actual Python/helper sources, prerequisite links and recap/bridge. File word counts approximately1662 and1814 (including frontmatter/imports), within the signed guideline. Each lab supplies five distinct graded corrective exercises; actual numbers drive at least one question.

Read-only interface review covered B's two oracle sources, both fixtures, all three unit suites and both E2E suites. Their expected public names/tensors/step IDs/labels match current A sources; independent product and exponential authorities remain separate from A's reverse engine. Synthetic report data is never preloaded. This is a static source assessment, not an executed pass. B/parent retain final independent source review authority.

Parent-owned integration still required: register both chapters and their prerequisites/availability in manifests; register Python/reference/oracle/unit/E2E/parity and optional framework entrypoints and source-protection footprints. Planned source entrypoints include `oracle/p02/iv14_fraction.py`, `oracle/p02/iv15_decimal.py`, unit `iv14.test.ts,iv15.test.ts,iv14-report.test.ts`, E2E `iv14.spec.ts,iv15.spec.ts`. Optional Torch absence must remain unavailable/skipped, never a green substitute from synthetic reports. No shared helper/API change is requested.

Heavy campaigns executed: 0. No tests, imports of NumPy/Torch into tools, reference/oracle/numerical programs, scratch calculations, generators, compilation/typechecks/builds, browser/server/scans/screenshots, installs, training, profiling or benchmarks. Source/prose reads, text authoring and manual algebra only; read-only Git branch/status inspected. Runtime risks remain unmeasured Python/TS transcendental parity, framework availability/version behavior, TS/MDX compilation, actual accessibility/layout and async browser event behavior. No runtime/freeze/acceptance claim is made.
