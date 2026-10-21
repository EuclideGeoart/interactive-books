# Part I independent mathematical worksheet and source review

Packet B, 2026-10-21. Scope: IV-01–IV-05 only. Authority: owner-signed `documentation/dispatch/p01.md`, exact curriculum entries and `documentation/NUMERICAL_PLATFORM_API.md`, plus the packet's normative scalar keys. M1 assigned source checkpoint is 8a7d480; the first narrow HEAD read for this packet returned 864677c (owner integration activity, not a reviewer commit). No remote call or Git mutation by B.

**Independent expectations below were written before reading A's new p01 implementation.** No test, Python/oracle/numerical script, fixture generator, typecheck, build, server, browser, installation, benchmark or training has been executed. Source, fixtures and assertions are authored only. This note is not runtime acceptance.

## Exact chapter coverage

| ID | Exact title | Prerequisites | Independent teaching check |
| --- | --- | --- | --- |
| IV-01 | From Fixed Neurons to Learning | III-40, III-41, III-05 | Editing a target changes loss/gradient; parameters change only through an explicitly selected single update. |
| IV-02 | Parameters, Batches and Tensor Shapes | IV-01, II.9, III-02 | Columns become row samples through a declared transpose; illegal multiplication/bias sizes stay unavailable. |
| IV-03 | Activations, Derivatives and Saturation | IV-02, III.6, III-40 | Compare activation outputs and slopes; disclose the ReLU-zero convention and floating saturation. |
| IV-04 | A Trainable MLP Forward Pass | IV-02, IV-03, III-41 | Execute both actual sample paths with inspectable products/bias broadcast, without claiming training. |
| IV-05 | Losses, Targets and Reduction Rules | IV-04, III-16, VII.4 | Targets have task-specific meaning; mean divides by two samples, not three classes/features. |

## IV-01: fixed computation versus one update

State: `x,y,w,b,eta,update`, with update exactly 0 or 1. Let `p=w*x+b`, `e=p-y`, `L=e^2/2`. Directly expand `L=(w^2*x^2+2*w*x*(b-y)+(b-y)^2)/2`; polynomial differentiation gives `dW=x*(w*x+b-y)` and `dB=w*x+b-y`. All proposed updates use these same old-state gradients. At default `(2,5,1,0,1/8,0)`, `p=2,e=-3,L=9/2,dW=-6,dB=-3`. Proposed `(w',b')=(7/4,3/8)` gives fresh `p'=31/8`, error `-9/8`, loss `81/128`.

In fixed mode the shown fixed prediction/loss remain `2,9/2`, even if a proposed update is inspectable. In update mode perform exactly one update from the declared starting parameters; repeated root derivation or navigation must not accumulate steps. Editing an explicitly selected updated state deliberately begins a new calculation under the shared fork contract. With target changed to 1, fixed p stays 2 while L becomes 1/2; the new proposed p is 11/8 and proposed loss 9/128. At eta=0 the update is a no-op but the gradients still exist. At eta=2 the canonical proposal is `(13,6)`, p'=32, L'=729/2 >9/2. At x=0 the first weight gradient is zero, but bias gradient -5 still changes prediction from 0 to 5/8 and loss from 25/2 to 1225/128. No monotonicity guarantee for finite eta.

## IV-02: shapes, slices and explicit broadcast

State: `B,D,H,Win,biasRows,x00,w00,bias0`. Five dimensions are integers in {1,2}; require `D=Win` and `biasRows=H` before multiplication/broadcast. Authored arrays are `X=[[x00,2],[3,4]]`, `W_col=[[w00,-1],[2,1/2]]`, `b_col=[[bias0],[-1/2]]`, each cropped to declared rows/columns; dimension controls select these prefixes, not random new data. `W_row=W_col^T` has shape `[Win,H]`, so `X:[B,D]` legally gives `[B,H]` only when inner sizes match. Bias column `[H,1]` is explicitly transposed to row `[1,H]` and broadcast to `[B,H]`; neither operation is accidental host-language broadcasting.

Defaults: `X=[[1,2],[3,4]]`, `W_col=[[1,-1],[2,1/2]]`, `W_row=[[1,2],[-1,1/2]]`, bias row `[1/2,-1/2]`. Outputs are `[[1-2+1/2,2+1-1/2],[3-4+1/2,6+2-1/2]]=[[-1/2,5/2],[-1/2,15/2]]`.

With D=Win=1, B=H=biasRows=2, the result is `[[3/2,3/2],[7/2,11/2]]`. With B=H=biasRows=1 and D=Win=2, the result is `[[-1/2]]`; all dimensions 1 gives `[[3/2]]`. At default dimensions but x00=2,w00=-1,bias0=1, result is `[[-3,9/2],[-6,15/2]]`. These nonsymmetric examples catch transposes or misplaced coefficient controls. D=2/Win=1 is unavailable; H=2/biasRows=1 is separately unavailable. Noninteger, zero or size-3 dimensions are invalid, not coerced or repaired.

## IV-03: analytic functions versus floating evaluation

State z is finite and bounded to [-40,40]. For independent Decimal authority put `E=exp(z)>0`. Then sigmoid `s=E/(1+E)`, analytic sigmoid slope `E/(1+E)^2`, tanh `t=(E^2-1)/(E^2+1)`, analytic tanh slope `4E^2/(E^2+1)^2`. These exponential ratios are an alternative exact-real derivation, not a translation of stable TS sigmoid or `Math.tanh`.

At z=0: ReLU 0, selected backward slope 0 (the true derivative is undefined); sigmoid 1/2 with slope 1/4; tanh 0 with slope 1. On z<0 ReLU slope is 0; on z>0 it is 1. At ideal z=ln3 the other outputs/slopes are `3/4,3/16,4/5,9/25`. At -ln3 they are `1/4,3/16,-4/5,9/25`. A JSON decimal approximation of ln3 is not exact ln3; fixture comparisons allow 2e-15 absolute for this negligible input perturbation and binary64 evaluation.

At finite ±40 both analytic smooth slopes remain strictly positive. Binary64 sigmoid at +40 rounds to 1 and its prescribed `s*(1-s)` then rounds to 0; at -40 sigmoid is small and positive. Binary64 tanh at either tail can round to ±1 and `1-t*t` to 0. A zero computed slope is not proof the analytic finite-input derivative is zero. Decimal authority must preserve the tiny positive slopes, while browser tests recognize the explicitly documented saturation. No central difference through the ReLU kink.

## IV-04: two real sample paths, no update

Normative state is `x00,x01,x10,x11,w11,w12,w21,w22,b1,b2,v1,v2,c`. Bias b1 belongs to hidden neuron 0, b2 to hidden neuron 1; c is the output bias. `X=[[1,2],[-1,1]]` row samples, `W1_col=[[1,-1],[1/2,1]]`, `W1_row=[[1,1/2],[-1,1]]`, hidden bias `[0,1/2]`, output column weight `W2_col=[[1,-2]]`, transposed row-feature weight `[[1],[-2]]`, output bias 1/4.

The four hidden sums are `(1-2)+0=-1`, `(1/2+2)+1/2=3`, `(-1-1)+0=-2`, `(-1/2+1)+1/2=1`. Hidden preactivation `[[-1,3],[-2,1]]`, ReLU `[[0,3],[0,1]]`, output rows `[[-23/4],[-7/4]]`. Every multiply/add and bias broadcast is explicit. Trainable names do not mean any parameter is learned here.

Changing w12 to 1 gives hidden `[[3,3],[0,1]]`, predictions `[[-11/4],[-7/4]]`. An asymmetric alternative `(w11,w12,w21,w22,b1,b2,v1,v2,c)=(-2,1/2,1,-1/2,1/4,-1/4,-1/2,2,-1/4)` gives hidden `[[-3/4,-1/4],[11/4,-7/4]]`, ReLU `[[0,0],[11/4,0]]`, predictions `[[-1/4],[-13/8]]`. With default inputs/weights but b1=b2=-5 every hidden activation is 0 (preactivations [-6,-5/2,-7,-9/2]) and both predictions equal c=1/4. Fixed scalar fields reject arrays/ragged structures instead of pretending to accept a new matrix shape; any additional exported tensor boundary must enforce its declared dimensions.

## IV-05: three objectives and two reductions

State: `mode,reduction,p0,p1,y0,y1,z0,z1,a0,a1,a2,class0,class1`. Mode is 0/1/2, reduction 0=mean or 1=sum, classes integer 0/1/2. All declared fields remain finite/bounded even when inactive in the selected mode. BCE labels must be exactly 0 or 1; MSE targets are bounded real values, not coerced class IDs.

MSE: default losses `(1/4-0)^2/2=1/32`, `(-3/4-1)^2/2=49/32`, sum25/16 and mean25/32. With targets `(1/2,-1/2)`, each loss1/32, mean1/32, sum1/16.

BCE: independent exact-real loss is `ln(1+exp(z))` for y=0 and `ln(1+exp(-z))` for y=1; use Decimal with sufficient precision rather than reproduce the stable binary64 branch. At z0=z1=0 each loss ln2, mean ln2, sum2ln2. At mismatched extreme `(z0,z1)=(40,-40)` and labels `(0,1)`, each is `40+ln(1+e^-40)`; the rounded mean is 40, sum80. At matched `(-40,40)` each is `ln(1+e^-40)`, strictly positive and below 1e-17. Binary64 must retain this small loss using log1p, not round `log(1+tiny)` to 0 or take log of an underflowed probability.

Multiclass rows are exactly `[a0,a1,a2]` and `[a2,a1,a0]`, not duplicate rows. The independent oracle computes `ln(sum(exp(row_j-target_logit)))`; it does not call shared logsumexp. At all zeros each loss ln3, mean ln3, sum2ln3. With a=(3,1,-1), class=(1,0), losses are `2+q,4+q` where `q=ln(1+e^-2+e^-4)`; mean3+q, sum6+2q. Adding 8 to all three logits leaves them unchanged mathematically. With a=(40,0,-40), class=(2,0), each NLL is `80+ln(1+e^-40+e^-80)`; rounded mean80, sum160. Very confident correct-class NLL can round to 0 through logsumexp-minus-target cancellation even while exact loss is positive; do not equate that representable rounded result with an analytic zero. There is no extra division by vocabulary size3.

## Planned authority and review boundary

Five hand-authored fixtures and five standalone stdlib Fraction/Decimal oracle entrypoints will correspond to these worksheets. Oracles assert against literal rational values/analytic identities, write no files and are not executed now. Unit/E2E sources will reconcile actual tensor IDs/output names only after this document exists, without adjusting mathematical expectations to fit code. Matrix storage is flattened row-major; tests must check numerical values and logical shapes, not just a plausible output scalar.

A's implementation has not been inspected at this stage. Next stage is read-only review of all five completed model/lab/MDX/Python sources, actual declared bounds, output/tensor mappings, five corrective-feedback exercises and exact curriculum identities. Shared changes are requested here, not made by B. All runtime V0–V6 evidence, Python/TS parity, root/subpath/offline, rendered trace/accessibility/layout and protected-book checks remain for the owner after explicit resource clearance.

## Authored assurance and interface reconciliation

The worksheet and five fixtures/oracles existed before new A source inspection. Read the five model functions and Part-local `support.ts`, then five labs/`TensorView.tsx` and the five real NumPy references plus their validation/JSON helper. The mathematical expectations above were unchanged. IV-01 deliberately distinguishes proposed fresh values in the mathematical oracle from *applied* `nextPrediction/nextLoss`: fixed mode reports the original values, as the signed spec requires. No extra proposed-fresh display API is required.

Actual first-four summary outputs and stable record mappings used by tests:

| Chapter | Summary outputs, in order | Semantic tensor IDs |
| --- | --- | --- |
| IV-01 | prediction, loss, nextPrediction, nextLoss | parametersBefore, gradients, parametersProposed, parametersAfter; rows w,b |
| IV-02 | z00, outputRows, outputColumns, featureCount | X, W_col, W_row, b, bias_batch, Z |
| IV-03 | relu, sigmoid, tanh, sigmoidSlope | activation_comparison; ReLU/sigmoid/tanh rows, value/slope columns |
| IV-04 | prediction0, prediction1, hidden00, hidden01 | X, W1_col, W1_row, hidden_bias, hidden_bias_batch, Z1, A1, W2_col, W2_row, output_bias, output_bias_batch, prediction |
| IV-05 | objective, sampleLoss0, sampleLoss1, meanLoss | scores, targets, sample_losses, probabilities (multiclass only); sumLoss is also in full outputs |

Published source bounds are [-100,100] for ordinary data/parameters, eta in [0,2], dimensions in {1,2}, activation z in [-40,40], loss logits in [-1000,1000]. Modes/reductions/classes are explicit integer choices. Inactive loss-family fields still get finite/bounded validation; class IDs are always discrete, while binary-label restriction applies only to BCE. Huge fixture candidates are rejected by the input bound; no claim of having reached arithmetic-overflow branches follows from them.

Unit sources use exact equality for dyadic cases (accepting either IEEE zero sign), 2e-15 absolute tolerance for the rounded ln3 activation example, and `3e-13 + 3e-15*abs(expected)` for the finite loss examples. The latter allows conservative accumulated binary64 log/exp rounding across short expressions and differences with loss magnitude up to 2000; it is not evidence for arbitrary conditioning. The tiny BCE case additionally requires positivity and relative agreement with exp(-40), so an absolute tolerance cannot hide a lost tail. Decimal oracles use precision100 and an analytic comparison budget1e-90 to allow finite-context rounding, distinct from browser budgets. No budget was adjusted after an executed failure; nothing was executed.

Authored owner entrypoints: `oracle/p01/manifest.json` has five `entries[].script` paths (`iv01_fraction.py`, `iv02_fraction.py`, `iv03_decimal.py`, `iv04_fraction.py`, `iv05_decimal.py`). Each reads only its hand-authored fixture and writes no files. Fraction authority uses polynomial/closed-update or exact coordinate identities; Decimal authority uses exponential ratios and target-shifted exponential sums rather than A's stable binary64 algorithms. Negative-zero handling in unit fixtures is deliberate mathematical equality, not loss of validation.

`tests/unit/p01/iv01.test.ts`–`iv05.test.ts` cover all five expected models, tensor orientations, actual selected trace contributions, malformed/nonfinite/array/missing scalar fields, illegal dimensions/classes, fixed-versus-one-update and saturation/reduction/extreme cases. `tests/e2e/p01/iv01.spec.ts`–`iv05.spec.ts` address actual accessible controls, native choice selects, existing data-lesson/data-output fields, true matrix table cells, status/alerts, exercises, invalid recovery and reset/state behavior. Their Part-local support modules contain only reused assertion/navigation helpers. No shared or p02 reference source was edited.

At this checkpoint the first two chapter MDX sources were also read in full: their exact titles/prerequisites, default arithmetic, column/batch explanation, overshoot/broadcast counterexamples, genuine Python raw-source imports and visible helper source agree with the signed spec. The remaining chapter/author notes are still being authored; a complete five-chapter static/pedagogy verdict is pending their final source read. This checkpoint is not a Part acceptance or runtime pass.

## Independent algebra for the final optional teaching derivations

These identities are manual expectations for the requested IV-03/IV-05 explanatory additions, not results obtained by executing A's code.

For sigmoid set `E=exp(z)`, so `E'=E`. The quotient rule gives `d[E/(1+E)]/dz=(E*(1+E)-E*E)/(1+E)^2=E/(1+E)^2`. Since `s=E/(1+E)` and `1-s=1/(1+E)`, this is `s*(1-s)`.

For tanh set `u=exp(z)`, `v=exp(-z)`, hence `u'=u`, `v'=-v`. Differentiating `(u-v)/(u+v)` yields `((u+v)^2-(u-v)^2)/(u+v)^2=1-tanh(z)^2`. Equivalently the difference of squares in the numerator is `4uv=4`; this is positive at every finite real z. The selected numerical slope formula may still round to zero from a stored endpoint.

For BCE, `q=exp(z)/(1+exp(z))` and `1-q=1/(1+exp(z))` imply `log(q)=z-log(1+exp(z))` and `log(1-q)=-log(1+exp(z))`. Substitution into `-y*log(q)-(1-y)*log(1-q)` gives `log(1+exp(z))-y*z`. For nonnegative z, factor exp(z) inside the log to get `z+log(1+exp(-z))`; for negative z keep `log(1+exp(z))`. Combine those branches as `max(z,0)-y*z+log1p(exp(-abs(z)))`. The mathematical derivation precedes the log1p evaluation choice; do not imply a stored zero probability is a safe intermediate.

For multiclass, `p_c=exp(a_c)/sum_j exp(a_j)` gives `-log(p_c)=log(sum_j exp(a_j))-a_c`. Factor `exp(m)`, where `m=max_j a_j`, from the sum to obtain `m+log(sum_j exp(a_j-m))-a_c`. The subtraction is from the target **logit**, not a logarithm of a rounded target probability. Sample reduction occurs afterward and has no extra class divisor.

For the +/-1000 unit stress cases, the exact correction stays positive while binary64 exp(-1000) underflows. One elementary bound is exp(5)>100 (already the first seven nonnegative series terms exceed 100), hence exp(-1000)<1e-400, far below half the least positive binary64 subnormal. Large wrong-class NLL is 2000 plus a correction far below a binary64 ulp there; finite 2000 and a displayed zero target probability are therefore compatible. No numerical script established these facts.

## Final source review in progress: bounded findings so far

All five model/lab/NumPy/MDX sources have now been read in full. No concrete arithmetic or semantic source blocker has been identified in the signed five-chapter mechanism. The five chapters use exact titles/slugs/prerequisite identifiers and genuine local Python raw imports; they expose the helper source too. Initial direct prose URLs in IV-01/02 were subsequently replaced by the owner's requested `PrerequisiteLink.astro` path; the latest source read shows all five prose prerequisite sets use that resolver-backed component. No external URL was probed by B.

The owner-authored `tests/unit/platform/p01-python-parity.test.ts` was read, not modified or run. It enumerates all five independent fixture sets, invokes the genuine CLI only inside future test callbacks, compares numerical output/trace/tensor records, treats signed zeros as equal, and separates exact dyadic comparison from a bounded nonlinear budget with relative checks for tiny nonzero tails. It is V5 supporting source, not independent V1/V2 proof or executed evidence.

The latest shared lab source places the complete root-labelled summary before controls and the selected trace before the chapter projection, with unchanged data flow, native controls and existing selectors. B's E2E sources require no new UI hooks for this order change. A's final optional derivation paragraphs and author notes remain the last read-only closure step; no source gate or runtime acceptance is asserted before that read.

## Final p01 bounded static closure

**SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED**

The final bounded reread is complete. IV-03's “Why these slopes work” derivations, IV-05's stable BCE and multiclass NLL derivations, IV-01's error-substitution algebra, and the final AUTHOR_NOTES agree with the independent worksheet and the reconciled interfaces above. There is no remaining concrete blocking source finding in the reviewed IV-01–IV-05 models, labs, Python references, or MDX. This closure supersedes the earlier pending-final-content status.

In particular, IV-01 gives e' = [1 − eta(x² + 1)]e for one simultaneous update; IV-03 derives sigmoid' = s(1 − s) and tanh' = 1 − t² with the stated ReLU kink convention; IV-05 derives max(z, 0) − yz + log1p(exp(−|z|)) and logsumexp(logits) − targetLogit without taking logs of rounded probabilities. Fixed versus applied updates, sample-only reduction, and analytic versus rounded saturation slopes remain explicit.

All five chapters have source coverage for motivation, notation and shapes, a worked example, an interactive trace, the actual Python reference, five corrective-feedback exercises, a counterexample or boundary case, and a recap/bridge. The final prose additions strengthen derivation coverage without changing the independently authored expectations. No rendered, interactive, numerical, or accessibility acceptance is implied.

Remaining owner validation includes syntax/types and MDX imports; execution of the independent Fraction/Decimal assertions and fixture comparisons; Python/TypeScript numerical parity and residual budgets; hydration, controls, trace navigation and reset; keyboard, focus, touch and screen-reader behavior; layout overflow, root/subpath/offline behavior, and registry integration. The owner's V5 parity source remains unexecuted supporting evidence. No tests, oracle/Python/numerical execution, builds, typechecks, installations, servers, browsers, training, or exploratory calculations were run by B.

Owner alone integrates and commits Part I before starting the next Part. B made no Git mutations and no writes to shared files, A's implementation, p02, or Books I–III.

### Exact B-owned changed paths

- `documentation/parts/p01/MATH_REVIEW.md`
- `oracle/p01/manifest.json`
- `oracle/p01/iv01_fraction.py`
- `oracle/p01/iv02_fraction.py`
- `oracle/p01/iv03_decimal.py`
- `oracle/p01/iv04_fraction.py`
- `oracle/p01/iv05_decimal.py`
- `fixtures/p01/iv01.json`
- `fixtures/p01/iv02.json`
- `fixtures/p01/iv03.json`
- `fixtures/p01/iv04.json`
- `fixtures/p01/iv05.json`
- `tests/unit/p01/support.ts`
- `tests/unit/p01/iv01.test.ts`
- `tests/unit/p01/iv02.test.ts`
- `tests/unit/p01/iv03.test.ts`
- `tests/unit/p01/iv04.test.ts`
- `tests/unit/p01/iv05.test.ts`
- `tests/e2e/p01/support.ts`
- `tests/e2e/p01/iv01.spec.ts`
- `tests/e2e/p01/iv02.spec.ts`
- `tests/e2e/p01/iv03.spec.ts`
- `tests/e2e/p01/iv04.spec.ts`
- `tests/e2e/p01/iv05.spec.ts`

IMPLEMENTATION COMPLETE — UNVALIDATED — OWNER VALIDATION REQUIRED
