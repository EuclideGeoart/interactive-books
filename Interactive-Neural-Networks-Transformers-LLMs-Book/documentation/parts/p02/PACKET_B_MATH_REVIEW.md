# Packet B independent mathematics and source review — IV-09–IV-10

Independent author: B (Sol Extra High), 2026-10-21. Baseline: `70506516a5aa598042087a28caeacdff0a013f7c`, branch `feature/book-iv-implementation`. The worksheet below was authored from signed `documentation/dispatch/p02b.md` and the curriculum/contracts BEFORE reading A's IV-09/10 TS, Python, UI or prose. No numerical program or check has been executed.

## Independent worksheet (stable)

IV-09 uses fixed column x with two coordinates, hidden-by-input W, hidden column b, output row v and scalar c. There are twelve scalar input fields: x(2)+W(4)+b(2)+v(2)+c+y=12. All twelve specified fields must remain editable.

Let t=c-y and select s_h=1 if z_h>0, otherwise 0. Within a fixed activation region, put k0=v0*s0*w00+v1*s1*w10, k1=v0*s0*w01+v1*s1*w11, k2=t+v0*s0*b0+v1*s1*b1. Independently expand the objective as

`L=(k0²*x0² + k1²*x1² + k2² + 2*k0*k1*x0*x1 + 2*k0*k2*x0 + 2*k1*k2*x1)/2`.

Its input partials are `k0²*x0+k0*k1*x1+k0*k2` and `k1²*x1+k0*k1*x0+k1*k2`. Parameter partials follow coefficients of this same polynomial: `dW[h,i]=e*v[h]*s[h]*x[i]`, `db[h]=e*v[h]*s[h]`, `dv[h]=e*s[h]*(w[h,0]*x0+w[h,1]*x1+b[h])`, `dc=e`. At zero preactivation these formulas implement the selected slope 0; they do not assert a derivative exists there. dA may be nonzero even when the selected dZ is zero.

Default: z=a=[7/4,1/2], prediction=5/8, e=-3/8, L=9/128; dV=[-21/32,-3/16], dC=-3/8, dA=dZ=[-3/16,3/8], dW=[[-3/8,3/16],[3/4,-3/8]], dB=dZ. Contributions to input 0 are -3/16-3/16=-3/8; contributions to input 1 are -3/32+3/8=9/32. The output Jacobian row [1,-3/4] times e gives that same dX. W=[[1,1/2],[-1/2,1]], Wᵀ=[[1,-1/2],[1/2,1]]; square shape alone cannot detect a transpose error, so values AND named axes must be checked.

Inactive b1=1/2: z1=-3/2; kink b1=2: z1=0. Both give a1=0, selected slope1=0, prediction=9/8, e=1/8, L=1/128; dV=[7/32,0], dC=1/8, dA=[1/16,-1/8], dZ=[1/16,0], dW=[[1/8,-1/16],[0,0]], dX=[1/16,1/32]. With b0=-2,b1=1/2 both neurons are inactive: prediction=1/4, e=-3/4, L=9/32; all parameter gradients except dC vanish, although dA=[-3/8,3/4]. At y=5/8 all loss gradients vanish while the output Jacobian remains [1,-3/4].

Nonsymmetric perturbation: x=[-1,2], W=[[1/2,1],[-2,1/4]], b=[-1/2,3/4], v=[-3/2,1/2], c=-1/4,y=1. Then z=a=[1,13/4], prediction=-1/8, e=-9/8,L=81/128; dV=[-9/8,-117/32],dZ=[27/16,-9/16], dW=[[-27/16,27/8],[9/16,-9/8]]. Input contributions [[27/32,9/8],[27/16,-9/64]] sum to dX=[63/32,99/64]. Jacobian=[-7/4,-11/8].

IV-10 independently expands **each sample's** half-sum objective. For output h, r_h=b_h-y_sh; its polynomial is `(w_h0²*x_s0²+w_h1²*x_s1²+r_h²+2*w_h0*w_h1*x_s0*x_s1+2*w_h0*r_h*x_s0+2*w_h1*r_h*x_s1)/2`. Differentiate each polynomial, then add sample contributions for shared W,b. Only after that apply alpha=1 (sum) or 1/2 (sample mean). There is no feature divisor. X rows are samples; W remains output-by-input, and W_row=Wᵀ is the separately named row-batch operand.

Default: P=[[11/2,-1/4],[3/2,5/4]], E=[[11/2,-5/4],[1/2,9/4]]. Per-sample losses are 509/32 and 85/32, hence sum=297/16 and mean=297/32. Raw per-sample dW, sample-major then output then input, is [11/2,11,-5/4,-5/2,-1/2,1/2,-9/4,9/4]. Sum dW=[5,23/2,-7/2,-1/4], sum dB=[6,1], sum dX=[27/4,83/8,-7/4,17/8]; mean halves each. Raw per-sample dW and forward values never depend on reduction.

The independent row seed g=[1,2] gives gJ=[-1,3], while direction column v=[1/2,-1] gives Jv=[-3/2,-1]. They are unrelated to loss residual E. Changed g=[-2,1/2], v=[-1,2] gives VJP=[-5/2,-15/4], JVP=[3,2], with objective and all loss gradients unchanged. Zeroing both demonstration seeds zeros just their products. Matching targets to predictions zeros objective gradients while leaving these general seed demonstrations nonzero.

Nonsymmetric batch perturbation: X=[[2,-1],[1,3]], W=[[1/2,-1],[2,1/4]], b=[-1/2,3/4], Y=[[1,-2],[0,1]], g=[-2,1],v=[2,1/2]. P=[[3/2,9/2],[-3,7/2]], E=[[1/2,13/2],[-3,5/2]], per-loss=[85/4,61/8]. Raw per-sample dW=[1,-1/2,13,-13/2,-3,-9,5/2,15/2]. Sum loss=231/8,dW=[-2,-19/2,31/2,1],dB=[-5/2,9],dX=[53/4,9/8,7/2,29/8]. VJP=[1,9/4],JVP=[1/2,33/8]. Mean divides objective gradients by two exactly once.

## Assurance source inventory and interface closure

Both independent Fraction authorities, literal JSON fixtures, unit assertions and E2E suites are authored. All ten exercises and both complete A chapters/models/labs/Python sources have been read. Parent owns both manifests and global parity tests. Fixed-size field records reject missing/inherited/nonfinite/non-scalar/bounds/unsupported-extra errors.

No tests, builds, typechecks, Python/oracles, fixture generators, servers, browsers, screenshots, numerical scratch programs, installs, training, profiling or benchmarks have run. No Git mutation by B.

Status: SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED.

## Authored assurance interfaces (stable)

All following files are NEW B-owned source. No manifest edits, A edits, existing chapter edits or Git mutation by B.

- `oracle/p02/iv09_fraction.py`: `expectation(state)` returns `{scalars,arrays}` with exact Fractions; `self_check()` reads only literal `fixtures/p02/iv09.json`. Six cases: default, inactive-second, kink-second, both-inactive, zero-error, nonsymmetric-active.
- `oracle/p02/iv10_fraction.py`: same interface using separately differentiated per-sample polynomials; seven cases: default-mean, default-sum, nonsymmetric-sum, nonsymmetric-mean, zero-demo-seeds, changed-demo-seeds, zero-loss-seeds.
- `fixtures/p02/iv09.json`, `fixtures/p02/iv10.json`: `{chapterId,status,source,defaultState,cases,badPatches,...}`; each case has `{id,patch,scalars,arrays}` and literal rational strings. They were authored manually before A inspection; no generator has run. IV09 scalar keys prediction/error/loss/dC; array keys z/a/slopes/dV/dA/dZ/dW/dB/dX/inputContributions/forwardJacobian. IV10 scalar keys loss/factor; array keys predictions/errors/sampleLosses/perSampleDW/dW/dB/dX/vjp/jvp.
- `tests/unit/p02/iv09.test.ts`, `tests/unit/p02/iv10.test.ts`: literal exact values and corresponding named scalar outputs; axes/shapes/provenance; transposes and explicit broadcast; raw gradients before reduction; actual contribution operands/results; both reduction modes; distinct VJP/JVP; row-sample permutation; malformed/missing/inherited/nonfinite/sparse/out-of-bounds/unsupported field rejection; detached trace and pure input behavior.
- `tests/unit/p02/vector-test-support.ts`: small exact-array, fixed-field boundary and detached-trace helpers, reusing existing p01 support read-only.
- `tests/e2e/p02/iv09.spec.ts`, `tests/e2e/p02/iv10.spec.ts`: real labelled native controls, four summary selectors, unique tensor table selectors, all ten graded exercises' wrong AND correct feedback, next/previous/seek/edit restart, numeric edits, invalid-state hiding and reset. IV09 covers inactive/kink/both-inactive and zero-loss paths. IV10 covers sum/mean changes to dW/dB/dX, unchanged forward/raw values, zero and changed g/v seeds and a one-target edit.
- `tests/e2e/p02/vector-test-support.ts`: packet-local literal step matching. Existing dag-test-support's regex interpolation is unsuitable for new labels containing `[o,d]`; this helper escapes labels while reusing all other existing helpers read-only.
- `documentation/parts/p02/PACKET_B_MATH_REVIEW.md`: this independent worksheet and closure record.

Oracle future entry points: `python3 oracle/p02/iv09_fraction.py` and `python3 oracle/p02/iv10_fraction.py`, from the Book IV root. Both are assertion-based authorities, not fixture writers. No entry point has been invoked. Parent alone registers oracle entries and chapter manifests.

## Static model/Python/UI findings

Read completely: A's `src/parts/p02/model/vector-layer.ts`, `model/iv09.ts`, `model/iv10.ts`, `IV09Lab.tsx`, `IV10Lab.tsx`, `LayerView.tsx`; `code/python/p02/layer_reference.py`, `iv09.py`, `iv10.py`. These agree with the independently established polynomials, shape orientation and signed scalar bounds. Both TS/Python retain actual row/column storage and scalar contraction order. No mathematics was inferred from rendering or a claimed runtime result.

Default IV09 summary keys are `loss,prediction,dX0,dX1`; IV10 keys are `loss,reductionFactor,vjp0,jvp0`. Unit/E2E assertions use these actual exports and interfaces. Scalar dC is in the recorded outputs/forward_loss trace, rather than its own tensor. IV09 selected-kink `outputJacobian` provenance and prose explicitly disclaim a classical Jacobian there.

IV09 step IDs: `forward_hidden_0,relu_0,forward_hidden_1,relu_1,forward_prediction,forward_loss,reverse_hidden_0,outer_00,outer_01,reverse_hidden_1,outer_10,outer_11,input_0,jacobian_0,input_1,jacobian_1`.

IV09 tensor IDs: `x,W,WTranspose,b,z,a,slopes,v,dV,dA,dZ,dW,dB,dXContributions,dX,outputJacobian,lossSeed`. `inputContributions` fixture maps to `dXContributions`; `forwardJacobian` maps to `outputJacobian`. Shapes/axes are asserted exhaustively in iv09.test.ts.

IV10 step IDs: `transpose_weights,broadcast_bias`; per sample s=0,1: `forward_s0,forward_s1,sample_loss_s,sample_outer_s00,sample_outer_s01,sample_outer_s10,sample_outer_s11`; then `reduce_loss,reduce_weight_00,reduce_weight_01,reduce_bias_0,reduce_weight_10,reduce_weight_11,reduce_bias_1,input_00,input_01,input_10,input_11,vjp_0,vjp_1,jvp_0,jvp_1` (substitute each s in the template).

IV10 tensor IDs: `X,W,WRow,b,broadcastBias,Y,P,E,sampleLosses,perSampleDW,perSampleDB,sumDW,dW,dB,sumDX,dX,J,g,vjp,vjpColumn,v,jvp`. Fixture predictions/errors map to P/E; factor maps to reductionFactor. `perSampleDW:[sample,output,input]=[2,2,2]`; `dW:[output,input]=[2,2]`; `dX:[sample,input]=[2,2]`; `vjp:[seed_row,input]=[1,2]`; `vjpColumn:[input,column]=[2,1]`; `jvp:[output,column]=[2,1]`. Square numerical dimensions do not erase the axis distinction.

Boundary reconciliation: B initially inherited an “ignored extra” assertion from earlier oracle conventions. Owner correctly identified that p02b fixes the entire width; both B oracles now reject unknown fields and self-check that rejection, consistent with A's SHAPE_MISMATCH policy. Required own fields and invalid shapes are tested in TS; exact authorities deliberately accept int/Fraction only, rather than serving as binary64 JSON parsers. All arithmetic checks remain unexecuted.

## Parent-owned global validation source review

Read completely `tests/unit/platform/p02-vector-gradient.test.ts` and `p02-layer-python-parity.test.ts`. V3 excludes IV09's kink case, asserts nonzero and unchanged signs for BOTH hidden preactivations at the base and both perturbations, evaluates fresh losses with h=2^-8 for every input/parameter/target, and uses -error for target sensitivity. Within each singly perturbed fixed region, prediction is affine and loss quadratic; the small dyadic examples keep these source-authored differences exactly representable. This exact-equality rationale is limited to these fixtures, not arbitrary decimal control values.

Batch V3 omits the discrete reduction selector, checks each x/w/b/y derivative with its proper sample factor, and expects zero objective derivative for the independent g/v demonstrations. Parity compares numeric outputs, step IDs/operands/results and named tensors; signed zero and absent state normalize through JSON. Python's terse labels are intentionally excluded; prose has separate static review. No numerical discrepancy or schema mismatch found by this source reading. Neither source was executed.

## Teaching/exercise review so far

The complete IV09 MDX was read: exact title/prerequisites, beginner motivation before symbols, dimension ledger, all hidden/readout/loss arithmetic, full outer product, both input-path sums, true W transpose, selected ReLU-zero caveat, independent forward Jacobian versus loss seed, inactive-neuron counterexample, commented raw Python plus actual helper import, recap and bridge to IV10. A's raw PythonSource calls initially passed unsupported filename props; parent has already requested A remove those props locally. No shared component edit is needed.

All five IV09 exercises were read: sensitivity vocabulary; live dW01 arithmetic; live dX1 accumulation; inactive-neuron edit prediction; kink/finite-difference counterexample. All five IV10 exercises were read: VJP/JVP axes; raw per-sample outer product; shared reduction arithmetic; sum/mean edit prediction; independent seed counterexample. Each has three choices and explanatory corrective feedback, and the arithmetic questions derive from the same completed NumericalResult. E2E source explicitly checks both incorrect and correct feedback for every exercise.

Both MDX chapters are now read completely. The unsupported PythonSource filename props have been removed locally in both chapters, confirmed against the existing source-only Props interface. No shared component change was needed.

## Final teaching and boundary closure

IV10's complete MDX matches the curriculum title and prerequisites IV09/III.9. It introduces affine map, Jacobian, direction, seed, batch, broadcast and residual before relying on those terms. It explicitly calculates both Jv entries, both gJ entries and the column transpose; displays X/W/WRow/broadcast with named axes; expands all four prediction entries and both sample losses; materializes both raw outer products; sums shared weight and bias derivatives; and expands all four input-gradient entries before halving for sample mean. It explains why the example has no ReLU, why square dimensions conceal orientation mistakes, why general g/v do not seed the loss, and why changing targets can change loss gradients without changing J. Actual raw Python/helper imports, binary64/exact-fraction distinction, recap and bridge to gradient checking are present. Both chapters provide substantial beginner prose and real corrective exercises rather than placeholder boilerplate.

Final current A source reading found no unresolved mathematical, shape/orientation, reduction, scalar boundary, control/selector, exercise arithmetic or teaching blocker. The fixed-width oracle-extra-field policy, unsupported PythonSource props and inactive-exercise wording are resolved in source. The initial B worksheet field-count typo was corrected to twelve before model review, as recorded by the owner. No protected IV08 or IV01–08 source was edited by B, and no Books I–III path was touched by B.

Risks retained for later owner validation: source has not been compiled or typechecked; Fraction self-checks, unit/V3/parity/E2E sources are unexecuted; actual hydration, announcements, keyboard interaction, responsive layout and root/subpath/offline behavior have no runtime evidence. Exact equality in these dyadic fixtures is not a general binary64 accuracy guarantee for arbitrary edits. At the kink, selected-zero propagation is a declared convention and remains excluded from V3. Parent must register both manifests, integrate these B files and perform the deferred validation campaign only after user clearance.

B authored exactly eleven new files in the inventory above, including the two optional packet-local test helpers. Existing p01/dag helpers were reused read-only. No external service, browser, server, installation, generated numerical fixture, training/benchmark/profiling task or Git mutation was used. Heavy validation campaigns executed: **0**.

Final confirmation: A’s completed PACKET_B_AUTHOR_NOTES.md and final corrections were read. IV09’s inactive prompt now asks “Which result follows?”, matching its loss/gradient answer. Both MDX files pass only source to PythonSource. Both oracle guards reject unknown fields and their self-check sources assert rejection. The final author notes report unchanged scalar/tensor/trace APIs. No independent source blocker remains.

**SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED**

**IMPLEMENTATION COMPLETE — UNVALIDATED — OWNER VALIDATION REQUIRED**
