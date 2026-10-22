# IV54 numerical FIRST — early substantive source save

2026-10-22, after actual IV53 HEAD 1e4801a6c8cefd5a49e8b5185248626b06f8e28f, under signed documentation/dispatch/p13d.md. Exclusive three paths: src/parts/p13/model/generalization.ts, src/parts/p13/model/iv54.ts, this note. Actual numerical helper source saved first: complete fixed-feature data preparation, eight-row current-theta evaluation, separate observed/clean losses, ordered means/gradients, effective selection, four ordered omission means, comparison evidence, simultaneous SGD. No runtime execution.

FIRST APIs now exist in generalization.ts: generalizationState(value:unknown), generalizationTrace(), generalizationData(corruptValue:unknown,trace,prefix), evaluateGeneralization(thetaValue:unknown,dataValue:unknown,capacityValue:unknown,trace,prefix), generalizationSGD(thetaValue:unknown,mathematicalValue:unknown,effectiveValue:unknown,capacityValue:unknown,etaValue:unknown,trace,prefix). The public wrapper and full ordered inventories/counts follow in the same bounded ownership before handoff. This early save is substantive numerical source, not a downstream binding/adoption declaration.

All checks UNRUN; zero nested delegation, zero Git mutations, zero runtime. Parent retains adoption, UI, V3/V5/tests, registration, ledger and Git. IV08/25 source-protected, NOT runtime-frozen. SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED applies only after final static review below.

## FIRST public wrapper now durable

The conventional frozen DEFAULT_IV54={capacity:1,updates:2,corrupt:0,eta:0.25} and deriveIV54(value:unknown):TextResult now exist in iv54.ts. Its runtime import closure is only ./generalization and shared platform/numerics + platform/trace; TextResult is a type-only import. No old neural/text/training producer is executed or copied into this implementation. Every source file remains UNRUN.

The five defined root fields are exactly status,outputs,steps,tensors,texts, in that order. Unavailable has exactly status,code,reason. No private raw/state return packet. First four output keys are FINAL observedTrainHalfMSE,cleanTrainHalfMSE,validationHalfMSE,enabledParameters. Each actual step output subsequently has exactly one `${step.id}_${key}` alias. Full guard/step/tensor/text/count inventory follows below; adoption and all downstream bindings remain with the parent.

## Owner architecture correction before FIRST adoption

At the owner's explicit gate, removed the private WeakSet and factory-issuance requirement. GeneralizationTrace is a declared structural TRUSTED OBSERVER protocol, matching the earlier trace convention. Helpers validate prefix only, do not inspect observer properties/getters or authenticate its provenance, call trace.add directly, and propagate unknown observer errors. The optional generalizationTrace factory still finite-checks operands, enforces unique IDs and its512-frame cap, freezes each recorded six-field step and its facade. Its construction-time steps array stays mutable for appending; callers must treat it as trusted and append only through add. Root snapshot detaches/freezes the final public record. Membership never established step integrity. Raw and numerical-data guards are unchanged. This correction supersedes the early private factory check; there is no registry/brand fallback.

## Final numerical FIRST inventory — ready for owner adoption

**IMPLEMENTATION COMPLETE — UNVALIDATED — OWNER VALIDATION REQUIRED.** **SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED**, scoped only to static inspection/manual reasoning of these three numerical-author paths. This section supersedes the earlier pending-inventory language. Source53/265/12 is unchanged by this author; no chapter/Part acceptance or commit is claimed. Owner reviewed complete helper/wrapper arithmetic and explicitly adopted the structural trusted observer protocol before this inventory. Final downstream adoption remains the owner's decision.

### Actual APIs, ordered returns and numeric coherence

All signatures are actual source declarations, not proposed downstream names:

```ts
interface GeneralizationState { capacity: number; updates: number; corrupt: number; eta: number }
interface GeneralizationTrace {
  steps: StepRecord[];
  add(id: string, label: string, equation: string, explanation: string,
      inputs: Record<string, number>, outputs: Record<string, number>): void;
}
generalizationState(value: unknown): GeneralizationState
generalizationTrace(): GeneralizationTrace
generalizationData(corruptValue: unknown, trace: GeneralizationTrace, prefix: string): number[][]
evaluateGeneralization(thetaValue: unknown, dataValue: unknown, capacityValue: unknown,
                       trace: GeneralizationTrace, prefix: string): GeneralizationEvaluation
generalizationSGD(thetaValue: unknown, mathematicalValue: unknown, effectiveValue: unknown,
                  capacityValue: unknown, etaValue: unknown,
                  trace: GeneralizationTrace, prefix: string): { theta: number[]; tensors: TensorRecord[] }
DEFAULT_IV54 = Object.freeze({ capacity: 1, updates: 2, corrupt: 0, eta: .25 })
deriveIV54(value: unknown): TextResult
```

`generalizationState` returns exact ordered capacity,updates,corrupt,eta, detached/frozen, preserving finite numeric bits including eta-0. `generalizationTrace` returns ordered steps,add; the facade and recorded steps are frozen, construction-time steps array remains appendable under the trusted observer convention. No private registry, provenance brand, observer getter inspection or broad catch exists. Supply a trusted conforming observer; errors from its add method propagate. Its own add validates unique nonempty IDs, finite trusted scalar input/output values and a512-frame cap. Helpers validate prefix before numerical arguments; helpers do not require this factory.

`generalizationData` returns a detached/frozen dense ordinary8x5 array. Rows are exactly [x,phiPlus,phiMinus,cleanTarget,observedTarget]. Order: train0..3,validation0..3. Fixed x are [-1,-.5,.5,1,-.75,-.25,.25,.75]. Each row actually computes -x, max(0,x), max(0,-x), abs(x), the corruption predicate and conditional observed target. Only row0 can use authored1.5. No artificial arithmetic is attributed to copying a target or selecting its label.

`GeneralizationEvaluation` has exact ordered fields theta,predictions,observedTrainHalfMSE,cleanTrainHalfMSE,validationHalfMSE,mathematicalGradient,effectiveGradient,mask,omissionMeans,omissionRange,tensors. Theta/mathematical/effective/mask coordinate order is aPlus,aMinus,b. Predictions have8 entries in data row order. Omission means have4 entries in omitted validation-index order0..3; range is [minimum,maximum]. Tensors are the12 ordered helper tensors listed below. The return is detached/frozen, without mutating inputs.

**Numeric coherence preconditions:** evaluateGeneralization accepts any structurally valid finite8x5 supplied rows and a finite3-coordinate theta, with NO raw-editor clamp. It does NOT certify that supplied x, features, targets or provenance came from generalizationData, that features equal the ReLU of x, or that supplied labels equal abs(x). For this ambient quadratic objective, capacity controls effective-gradient selection; it does NOT force supplied theta[1] to0 during evaluation. A caller making an authored-experiment claim must supply the actual coherent data/state. The wrapper does exactly that: it prepares generalizationData once, starts positive zeros, and passes actual simultaneously committed states. These are caller preconditions, not a new structural authenticity guard or brand.

`generalizationSGD` accepts finite ordinary length3 theta, mathematical and effective vectors, finite capacity/eta, and the trusted observer. It DOES require each effective entry to be Object.is-equal to capacity's conditional mathematical selection (disabled=positive0); in restricted capacity it ALSO requires theta[1] to be Object.is(+0). Mathematical/effective/other theta entries are finite and otherwise unbounded. It does not independently authenticate that a mathematical gradient was obtained from the matching data/objective/state; the wrapper passes that actual same-evaluation result. It returns exact ordered theta,tensors, with next theta length3 and one update tensor, detached/frozen. Every proposal is made from old theta, then three committed values publish together.

The public defined root has exactly ordered status,outputs,steps,tensors,texts. Each step has exactly ordered id,label,equation,explanation,inputs,outputs (no state). Each tensor has exactly ordered id,shape,axes,dtype,values,provenance,precision. Unavailable is exactly status,code,reason; only NumericalFault is mapped to it. Unknown reflection, observer, snapshot, invariant or programming errors propagate. No hidden raw/state/evaluation packets are added to the root.

### Exact guards, precedence and reasons

Object/array structure is checked before consuming numerical entries. Own field descriptors are ALL captured before extracting their values; dense-array index descriptors are likewise all captured before their values. Own plain/null-prototype records only; exact own keys, no symbols, extras or accessors. Ordinary arrays only (Array.prototype), no sparse entries, exotic prototypes, symbols, extra properties or accessors. Nonenumerable own data fields/indices are valid. Null-prototype **records** are allowed; arrays still require Array.prototype. Frozen ordinary arrays remain valid.

Raw precedence: plain shape -> exact own keys -> descriptors in capacity,updates,corrupt,eta order -> ALL4 actual finite-number checks in that order -> capacity domain -> updates domain -> corrupt domain -> eta domain. No coercion/default fill or early inactive-control exit. Thus capacity2+etaNaN => NONFINITE; updates4+corrupt string => NONFINITE; updates0+etaInfinity => NONFINITE. Finite domains: capacity/corrupt numeric0or1; updates integer0..3; eta[0,2]. Integer-value floating inputs and -0 selectors are accepted. Eta-0 and Number.MIN_VALUE are valid; eta2 is valid overshoot.

| Trigger | Code | Exact reason/template |
| --- | --- | --- |
| Bad raw object | INVALID_INPUT | `state must be a plain object.` |
| Wrong raw own keys | INVALID_INPUT | `state must have exactly capacity, updates, corrupt, eta as own fields.` |
| Raw accessor/missing descriptor | INVALID_INPUT | `state.${key} must be an own data field, not an accessor.` |
| Nonnumeric/nonfinite entry | NONFINITE | `${label} must be an actual finite number.` |
| Capacity/corrupt domain | INVALID_INPUT | `${label} must be numeric 0 or 1.` |
| Updates domain | INVALID_INPUT | `updates must be an integer from 0 to 3.` |
| Eta domain | INVALID_INPUT | `eta must be between 0 and 2.` |
| Prefix | INVALID_INPUT | `prefix must start with an ASCII letter and contain only ASCII letters, digits or underscores.` |
| Bad array/prototype | INVALID_INPUT | `${label} must be a dense ordinary array.` |
| Wrong array length | SHAPE_MISMATCH | `${label} requires exactly ${length} entries.` |
| Extra array own key | INVALID_INPUT | `${label} allows only indexed data and length.` |
| Array hole/accessor | INVALID_INPUT | `${label}[${key}] must be an own data entry, not a hole or accessor.` |
| Effective mismatch | INVALID_INPUT | `effective[${j}] must match the conditional mathematical gradient.` |
| Restricted SGD theta | INVALID_INPUT | `Restricted theta[1] must be positive zero.` |
| Factory ID empty/duplicate | INVALID_INPUT | `Trace IDs must be nonempty and unique.` |
| Factory frame limit | UNSUPPORTED_SIZE | `At most 512 operations are supported.` |
| Arithmetic nonfinite | NONFINITE | `${label} must be finite.` (platform finite) |

Helper precedence: prefix first. Data helper then numeric corrupt and its domain. Evaluation captures/finite-checks theta[3], captures all8 outer data entries and all8x5 row descriptors, finite-checks all row entries in row-major order, finite-checks capacity, then its domain. SGD captures/finite-checks theta[3], mathematical[3],effective[3], then numeric capacity,eta, then capacity/eta domains, effective checks0..2, restricted theta[1]. Reflection/observer failures are uncaught unless they are known NumericalFaults reaching the public wrapper.

Arithmetic nonfinite labels, exactly as authored: `negated x`, `positive feature product`, `negative feature product`, `feature sum`, `prediction`, `clean error`, `clean square`, `clean half-loss`, `observed error`, `observed square`, `observed half-loss`, `${name} sum`, `${name} mean` (name observed_mean/clean_mean/validation_mean), `gradient feature product`, `gradient sum`, `mathematical gradient`, `omission sum`, `omission mean`, `SGD delta`, `SGD proposed`. Tensor and trace boundary finite labels follow their actual IDs/keys via unchanged platform/factory helpers. No producer-owned broad UNAVAILABLE or overflow clipping branch is added. Unknown invariant Errors are `The validated stage loop must evaluate stage zero.` and `IV54 output aliases must be unique.` and are NOT converted to unavailable.

### Ordered step inventory, keys and aliases

Let u=updates, S=u+1, c=0..2, i=0..7, k=0..3. Complete global order:

1. `setup`
2. `data_0`..`data_7`
3. `initial`
4. For s=0..u, let p=`stage_${s}`: interleave `${p}_forward_i`,`${p}_loss_i` for each i in order; `${p}_observed_mean`,`${p}_clean_mean`,`${p}_validation_mean`; `${p}_gradient_0`..`_2`; `${p}_gate`; `${p}_omit_0`..`_3`; `${p}_range_1`..`_3`; `${p}_stats`.
5. Immediately after stats when s<u ONLY: p=`update_${s+1}`; `${p}_coordinate_0`..`_2`; `${p}_commit`.
6. `finish`.

The following lists are exact insertion orders. The six step fields and all literal label/equation/explanation prose are actual saved source in generalization.ts and iv54.ts; they are part of the whole public binder, not optional captions. This table publishes actual keys rather than a reduced semantic verdict.

| Step family | Ordered inputs | Ordered outputs |
| --- | --- | --- |
| setup | capacity,updates,corrupt,eta | storedParameters,enabledParameters,trainSamples,validationSamples,fixedFeatures |
| data_i | sample,training,x,zero,corrupt,corruptTarget | negatedX,phiPlus,phiMinus,cleanTarget,corrupted,observedTarget |
| initial | capacity,positiveZero | theta0,theta1,theta2,mask0,mask1,mask2 |
| stage_s_forward_i | sample,x,phiPlus,phiMinus,aPlus,aMinus,b | productPlus,productMinus,featureSum,prediction |
| stage_s_loss_i, i<4 | sample,prediction,observedTarget,cleanTarget,divisor | cleanError,cleanSquare,cleanHalf,observedError,observedSquare,observedHalf |
| stage_s_loss_i, i>=4 | sample,prediction,cleanTarget,divisor | cleanError,cleanSquare,cleanHalf |
| stage_s_observed_mean / clean_mean / validation_mean | initialSum,divisor,loss0,loss1,loss2,loss3 | sum0,sum1,sum2,sum3,mean |
| stage_s_gradient_c, c<2 | coordinate,initialSum,divisor,error0,feature0,error1,feature1,error2,feature2,error3,feature3 | product0,sum0,product1,sum1,product2,sum2,product3,sum3,gradient |
| stage_s_gradient_2 | coordinate,initialSum,divisor,error0,error1,error2,error3 | sum0,sum1,sum2,sum3,gradient |
| stage_s_gate | capacity,mathematical0,mathematical1,mathematical2,frozenZero | mask0,mask1,mask2,effective0,effective1,effective2 |
| stage_s_omit_k | omitted,initialSum,divisor,included0,loss0,included1,loss1,included2,loss2 | sum0,sum1,sum2,mean |
| stage_s_range_i, i=1..3 | omission,value,oldMinimum,oldMaximum | lower,higher,minimum,maximum |
| stage_s_stats | stage,updates,theta0,theta1,theta2 | observedTrainHalfMSE,cleanTrainHalfMSE,validationHalfMSE,omissionMinimum,omissionMaximum,diagnosticOnly,hasNextUpdate |
| update_t_coordinate_c | coordinate,old,mathematical,effective,enabled,eta,frozenZero | delta,proposed,committed |
| update_t_commit | old0,old1,old2 | theta0,theta1,theta2 |
| finish | requestedUpdates,enabledParameters,storedParameters | featureMaps,stageCount,forwardSampleEvaluations,gradientBatches,gradientRowContributions,gradientContractions,optimizerBatches,usedForUpdateRows,storedCoordinateUpdateRecords,enabledCoordinateUpdates,omissionMeans,rangeComparisons,finalStage |

In each mean, arithmetic actually starts at floating+0, adds the saved four half-losses in dataset order and divides by4. Training loss code actually computes clean error/square/half first, THEN separately observed error/square/half, even when equal. Gradient0/1 products are feature*observedError; bias uses errors directly, with no fictitious1*error. For omissions, included validation indices are [1,2,3],[0,2,3],[0,1,3],[0,1,2] respectively; sums start+0 and divide3, not total-minus-omitted. Range initializes minimum and maximum by copying omissionMeans[0], then executes two comparisons/selects per remaining mean. Gate is a selector, not multiplication. Coordinate updates retain even frozen delta/proposal and explicitly commit positive0.

Ordered32 summary outputs BEFORE aliases:

```text
observedTrainHalfMSE, cleanTrainHalfMSE, validationHalfMSE, enabledParameters,
capacity, updates, corrupt, eta,
storedParameters, fixedFeatures, trainSamples, validationSamples,
featureMaps, stageCount, forwardSampleEvaluations, gradientBatches,
gradientRowContributions, gradientContractions, optimizerBatches, usedForUpdateRows,
storedCoordinateUpdateRecords, enabledCoordinateUpdates, omissionMeans, rangeComparisons,
finalStage, finalTheta0, finalTheta1, finalTheta2,
omissionMinimum, omissionMaximum, frames, tensorCount
```

Then iterate actual steps in the above order and each step.outputs in its above insertion order, appending exactly one alias `${step.id}_${key}`. Aliases have no extra prefix or nested packet. The source checks collision against existing summary/alias keys and propagates a programming Error if violated. Final means/theta/range are from the actual final evaluation, never a pre-update substitute. Summary eta preserves the raw floating sign; selectors remain numeric-value semantics.

### Ordered tensor inventory, values, dtypes and exact provenance

Every tensor uses ordinary row-major flattened values and exact ordered fields id,shape,axes,dtype,values,provenance,precision. All are float64/precision8 except EnabledMask=int32/precision0. Flags/indices carried inside mixed float64 tables still have the semantic VALUE roles below. All shapes and axes are explicit, no reshape or broadcast is silently introduced. Scalar prediction has two products plus a separate bias addition; this is the explicit row-sample conversion of theta^T[phiPlus,phiMinus,1]. No b is counted twice.

Initial tensor order:

| ID | Shape | Axes | Exact provenance |
| --- | --- | --- | --- |
| Data | [8,5] | Sample,DataField | Actual once-computed authored data in texts.sampleKeys and texts.dataFields order; first four train, last four held-out validation; clean labels are abs(x). |
| InitialTheta | [3] | Coordinate | Authored floating positive-zero readout initialization in aPlus,aMinus,b order. |
| EnabledMask | [3] | Coordinate | Authored capacity-dependent integer selectors in aPlus,aMinus,b order; never feature or gradient multipliers. |

For each actual stage s, prefix p=`stage_${s}`, append these12 helper tensors THEN `${p}_Stats`:

| Suffix | Shape | Axes | Exact provenance |
| --- | --- | --- | --- |
| _Theta | [3] | Coordinate | Actual saved represented theta in aPlus,aMinus,b order; no raw-editor bounds on derived coordinates. |
| _Forward | [8,4] | Sample,ForwardField | Actual two products, feature sum and bias-last prediction, in texts.forwardFields order. |
| _TrainLoss | [4,8] | TrainSample,TrainLossField | Actual separately computed observed and clean fields in texts.trainLossFields order; authored truth remains distinct from optimizer labels. |
| _ValidationLoss | [4,4] | ValidationSample,ValidationLossField | Actual clean validation fields in texts.validationLossFields order; never gradient targets. |
| _Means | [3] | Objective | Ordered observed training, clean training, clean validation half-MSE; each averages four saved half-losses. |
| _GradientRows | [3,4,2] | Coordinate,TrainSample,GradientRowField | Actual contribution and ordered partial sum; feature products for coordinates0/1, direct error contributions for bias2. |
| _MathematicalGradient | [3] | Coordinate | All three observed-objective derivatives at the same saved theta; final-stage values are diagnostic. |
| _EffectiveGradient | [3] | Coordinate | Actual conditional optimizer selection; disabled coordinate is floating positive zero. |
| _OmissionRows | [4,3,3] | Omission,IncludedPosition,OmissionRowField | Included original index, saved loss and actual ordered partial sum; no total-minus-omitted shortcut. |
| _OmissionMeans | [4] | Omission | Four actual division-by-three means in omitted-index order, generally rounded binary64. |
| _RangeComparisons | [3,7] | Comparison,RangeField | Actual comparison operands, numeric flags and selected endpoints in texts.rangeFields order. |
| _OmissionRange | [2] | Endpoint | Minimum then maximum of the four actual omission means; descriptive membership sensitivity only. |
| _Stats | [7] | StageField | Actual same-theta stage metrics and diagnostic/update selectors in texts.stageFields order. |

If s<u, append `update_${s+1}_Update`, shape[3,7], axes Coordinate,UpdateField, exact provenance: `Actual old, mathematical, effective, enabled, delta, proposed, committed fields in texts.updateFields order; all proposals use the same old theta.` Values are coordinate-major old,mathematical,effective,enabled,delta,proposed,committed; eta itself is retained in every coordinate trace input.

After all stages/transitions, append StageMetrics [S,3], axes Stage,Objective, provenance `Only actual evaluated stages0..updates in texts.objectiveKeys order; no padded, interpolated, fitted or analytic-optimum points.` Then StageTheta [S,3], axes Stage,Coordinate, provenance `Only actual same-stage readout coordinates in aPlus,aMinus,b order, including genuinely evaluated final theta.` No zero-update empty update tensor is fabricated.

### Ordered text inventory

Exactly26 texts entries, in this order. The12 policy/provenance strings below are verbatim saved literals, not runtime-status evidence:

| Key | Exact value |
| --- | --- |
| trainingScope | A smaller scalar regression network with two fixed ReLU features and three stored readout coordinates. All actual stages0..updates are evaluated; the final gradient is diagnostic. This is not full Transformer or LLM training. |
| dataPolicy | Authored nonzero training x=[-1,-0.5,0.5,1] and distinct validation x=[-0.75,-0.25,0.25,0.75]. Clean truth is abs(x). Corrupt1 replaces only the first observed training target1 with1.5. Validation remains clean and never supplies gradients. |
| capacityPolicy | Capacity0 enables aPlus,b and freezes aMinus at positive zero; capacity1 enables all three. Both fixed features, both forward products and all three mathematical gradients are computed in either capacity. This is representational capacity, not a hardware speed claim. |
| objectivePolicy | Prediction=(aPlus*phiPlus+aMinus*phiMinus)+b. Each loss computes error=prediction-target, square=error*error, half=square/2. Each four-point mean accumulates those half-losses from floating positive zero in sample order, then divides by4. Observed and clean training losses are computed separately even when equal. |
| gradientPolicy | All three mathematical derivatives use only the current observed training errors. Feature coordinates sum feature*error in row order and divide by4; bias sums errors directly and divides by4. The derivative concerns the underlying real quadratic at represented theta, not rounding discontinuities. Effective gradients use a conditional selector with frozen positive zero. |
| updatePolicy | Each coordinate computes delta=eta*effective, proposed=old-delta, committed=enabled?proposed:positiveZero. All three proposals use the same old theta and gradient, then commit together. Eta0 still performs every requested transition. Every following stage genuinely reevaluates all eight samples, including final theta. |
| evaluationPolicy | The four omission means each sum the other three saved validation half-losses from positive zero in original index order, then divide by3. No retraining, resplit or extra prediction occurs. Their actual minimum/maximum are descriptive membership sensitivity, not a confidence interval or population error bound. |
| computePolicy | Work counts report actual feature maps, evaluated samples, gradient batches including the final diagnostic, row contributions, optimizer batches, stored/enabled coordinate updates and omission means. They are algorithmic counts, not FLOPs, timing, throughput, benchmarks or a scaling law. |
| numericPolicy | Separate binary64 round-to-nearest ties-to-even +,-,*,/ with gradual underflow and no fused multiply-add; fixed-input max/abs and explicit comparisons. All inputs and intermediates are finite-checked. Arbitrary valid eta can round or underflow; signed zero is preserved, including raw eta and delta/proposal records. |
| diagnosticPolicy | A centered gradient comparison with h=2^-12 has an exact arithmetic proof only for eta1/4 or2, stages0..3, either capacity or corruption choice, and enabled coordinates. The observed-training objective is quadratic. The proof covers distinct endpoints and every operation; signed-zero words need separate treatment. It does not extend to arbitrary learning rates. |
| scientificLimits | The grid is authored, not random, IID or population-representative; there is no unseen test set. More capacity or updates need not improve validation. A corrupted first step can accidentally lower this validation mean: noisy6969/131072 versus clean8381/131072. Repeated selection can overfit this same validation set. This toy cannot establish universal LLM scaling or frontier performance. |
| provenance | Authored toy inputs, clean abs(x) labels, one explicit optional wrong observed training label, positive-zero initialization and future live deterministic computation. Source authorship is not a claim that training or a historical measurement has already run. |

Remaining ordered string arrays (exact values/order):

```text
rawFields = [capacity,updates,corrupt,eta]
parameterKeys = [aPlus,aMinus,b]
dataFields = [x,phiPlus,phiMinus,cleanTarget,observedTarget]
sampleKeys = [train0,train1,train2,train3,validation0,validation1,validation2,validation3]
forwardFields = [productPlus,productMinus,featureSum,prediction]
trainLossFields = [observedTarget,observedError,observedSquare,observedHalf,cleanTarget,cleanError,cleanSquare,cleanHalf]
validationLossFields = [cleanTarget,cleanError,cleanSquare,cleanHalf]
objectiveKeys = [observedTrainHalfMSE,cleanTrainHalfMSE,validationHalfMSE]
gradientRowFields = [contribution,sum]
omissionRowFields = [includedIndex,loss,sum]
rangeFields = [value,oldMinimum,oldMaximum,lower,higher,minimum,maximum]
endpointKeys = [minimum,maximum]
updateFields = [old,mathematical,effective,enabled,delta,proposed,committed]
stageFields = [observedTrainHalfMSE,cleanTrainHalfMSE,validationHalfMSE,omissionMinimum,omissionMaximum,diagnosticOnly,hasNextUpdate]
```

These metadata strings do not authorize surfacing parent/tool/governance details in learner flow. Parent owns final UI/teaching projection. The scientificLimits fractions name the **full-capacity eta1/4 one-update** hand case, not arbitrary controls, not a source-run measurement, not a quality-harm assumption and not values supplied to computation.

### Tight counts from the actual source loops

u=updates in0..3, S=u+1, E=2 if restricted else3. All counts include eta0/no-op transitions. Fixed features are prepared ONCE for8 rows; they are not recomputed per stage or endpoint inside evaluation. Each evaluated stage uses8 forwards,12 distinct half-loss calculations (8 training observed/clean +4 validation),3 ordered objective means,3 gradient contractions,1 gate,4 omission means and3 two-sided range comparisons. Four gradient **row** contributions are distinguished from twelve coordinate-row terms, eight of which are products and four direct bias errors. Final diagnostic gradients count as work, not an extra update.

| Quantity | Exact count |
| --- | --- |
| featureMaps | 8 |
| ReLU maxima / negations / abs label operations, once | 16 / 8 / 8 |
| stageCount | S |
| forwardSampleEvaluations | 8S |
| actual forward products / additions | 16S / 16S |
| observed+clean/validation errors / squares / half divisions | 12S / 12S / 12S |
| objective mean batches / ordered additions / divisions | 3S / 12S / 3S |
| gradientBatches / gradientRowContributions / gradientContractions | S / 4S / 3S |
| gradient coordinate-row contributions / products / ordered additions / divisions | 12S / 8S / 12S / 3S |
| effective gradient conditional selections | 3S |
| optimizerBatches / usedForUpdateRows | u / 4u |
| storedCoordinateUpdateRecords / enabledCoordinateUpdates | 3u / Eu |
| actual deltas / proposals / committed selections | 3u / 3u / 3u |
| omissionMeans / ordered additions / divisions | 4S / 12S / 4S |
| rangeComparisons / selected endpoints after comparisons | 6S / 6S |

Counts describe retained numerical algorithm work, excluding validation guards, bookkeeping/copies and text/tensor construction. The wrapper accumulates completed stage/update counts from actual returned arrays/calls; no fabricated calls or capacity speedups are counted. All three frozen-coordinate mathematical gradients/products and all three proposal records remain computed. Bias multiplication by1 is absent, so it is NOT counted.

A complete stage has16 interleaved forward/loss frames +3 means +3 gradients +1 gate +4 omissions +3 range frames +1 stats =31. Each update has3 coordinate frames +1 commit =4. Setup+8 data+initial+finish=11 global frames. Therefore frames=11+31S+4u=42+35u. Tensors=3 initial+13S+u+2 trajectory=18+14u. Every tensor's maximum axis is8, maximum rank3, maximum individual cell count40 (Data); comfortably within axes<=64,cells<=4096,trace<=512 without truncation or artificial tensor-count cap.

All step output counts: setup5, data48, initial6, each stage147, each update12, finish13. Thus aliases=72+147S+12u=219+159u; root outputs=32+aliases=251+159u. Tensor scalar cells=46 initial+186S stage+21u update+6S aggregate=238+213u.

| u | Stages | Frames | Tensors | Step aliases | All root outputs | All tensor cells |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | 1 | 42 | 18 | 219 | 251 | 238 |
| 1 | 2 | 77 | 32 | 378 | 410 | 451 |
| 2 (default) | 3 | 112 | 46 | 537 | 569 | 664 |
| 3 | 4 | 147 | 60 | 696 | 728 | 877 |

These are MANUAL SOURCE RECOUNTS, never executed measurements. The paper's165 grouped-frame estimate is historical and is NOT this source's count. Policy texts26, public roots5, fields/step6 and fields/tensor7 are invariant across all valid cases. Unavailable has3 fields and no fabricated steps/tensors/texts.

### Floating roles, endpoint API and adopted proof

WORD roles, including every zero sign: raw eta, x, negatedX, ReLU zero operands/results, clean/observed target values, corruptTarget1.5, theta initializers/saved/committed values, products/sums/predictions/errors/squares/half-losses/means, all floating divisors2/3/4, initialSum/positiveZero/frozenZero, mathematical/effective gradients, all gradient products and accumulated sums, loss/range comparison operands/endpoints, eta products/deltas/proposals, copies and aliases of those roles. Structural counts, row/stage/coordinate/omission/included indices, raw selector values, mask/enabled, diagnosticOnly/hasNextUpdate/training/corrupted/lower/higher flags use integer VALUE semantics. Mixed float64 tables preserve those semantic distinctions; dtype alone is not a reason to bind an abstract index as a float authority answer or a floating accumulator as an integer. Existing source uses JS Numbers everywhere, not a license to erase eta-0 via JSON transport. Parent V5 should preserve scalar zero signs and structuredClone before intentional record mutation.

For owner V3: get actual Data rows from the Data tensor using8 slices of5 values (no feature/label recomputation), obtain represented theta_s from stage_s_Theta (or corresponding StageTheta row), detach ordinary length3 arrays, perturb enabled coordinate j only by +/-h with h=2^-12, and call evaluateGeneralization(thetaEndpoint, sameData, sameCapacity, trustedObserver, uniquePrefix). The return's observedTrainHalfMSE is the endpoint objective; mathematicalGradient[j] at the unperturbed same state is the analytic comparator. The helper actually evaluates all8 rows and all diagnostics at each endpoint; it does not discard them or use a lookup. Parent must bind endpoint construction/copy identities, endpoint full records, loss subtraction, positive2h denominator and final central quotient before any numeric zero assertion. This numerical author has not authored or executed the parent's V3/V5 checker.

Use ONLY the adopted Avicenna prior proof: eta1/4, capacity/corrupt0or1, saved stages<=3 => theta granularity2^-6s, magnitude<=8071/8192<1; h endpoints exact/distinct, all8 endpoint errors denominator<=2^20 and magnitude<4, square integer numerator<2^44, four-term numerator<2^46. Eta2 gives granularity2^-3s, magnitude<=721/16<46; endpoints denominator2^12, errors denominator<=2^14 and magnitude<128, squares<2^42 and sums<2^44. State-update/gradient primitive induction stays below53 significant bits; subtraction and division by positive2h are exact with safe exponents. The objective is quadratic, so exact-real central truncation is0; under these prescribed separate RN operations numeric FD residual is0 for this PREDECLARED family. Signed-zero equality is a separate word obligation. Omission /3 means are generally rounded and are NOT part of the objective/proof. No loose fallback E/R budget or fitted tolerance is adopted. Other valid eta remains an exact primitive-RN oracle task, not an asserted exact-FD case.

### Manual anchors, static scope check and remaining bindings

Source equations agree by manual inspection with the signed independent anchors: stage0 clean train5/16, noisy observed15/32, validation5/32; gradients clean[-5/16,-5/16,-3/4], noisy[-5/16,-7/16,-7/8]. Full clean eta1/4 theta1=[5/64,5/64,3/16], train10061/65536,val8381/131072. Restricted first train22477/131072,val18877/262144. Noisy full theta1=[5/64,7/64,7/32], observed16201/65536,clean8649/65536,val6969/131072. Clean default theta2=[543/4096,543/4096,321/1024], train21563669/268435456,val16504709/536870912. Eta2 full clean theta1=[5/8,5/8,3/2], train765/1024>5/16, val1773/2048. Initial omission exact-real range[11/96,19/96] requires RN /3. Fractions appear only as hand anchors/prose, NEVER as an implementation lookup or computed-curve replacement.

Bounded static review read the complete207-line D_FIRST_PREPARATION, D_OWNER_PREPARATION, full signed p13d, primary master/authoring/tensor contracts, applicable AGENTS and actual exact curriculum54. No nested AGENTS under src/documentation or in inspected ancestors. Complete authored helper/wrapper and parent boundary-test source were text-read; new helper callers are exclusively this wrapper pending parent tests. Read-only HEAD confirmed1e4801a6c8cefd5a49e8b5185248626b06f8e28f before writing. Read-only whitespace diff produced no diagnostics for tracked work; these new files are untracked and that tracked diff is NOT a syntax/runtime check. Parent/concurrent ledger/preparation/test edits were not changed by this author.

Remaining bindings: parent FIRST adoption; fresh UI/inspector/exercises and teaching/canonical/public independent whole-root binder completion; owner helper-boundary/V3/V5/e2e/browser SOURCE and later authorized execution; registration/ledger; whole-XIII integration/source commit BEFORE any XIV. This role does not write UI, old kernels, shared code, prior Parts/books, canonical Python, independent authority, fixtures, tests, registration, ledger or Git. No app-message route, nesting or idle wait was used.

All authored imports/discovery/assertions/tests/Python/NumPy/numerical scratch/oracles/fixture generation/TS/typecheck/compiler/build/install/server/browser/Playwright/screenshots/a11y/offline/benchmark/profile/training executions remain **UNRUN / ZERO**. No dependencies installed. IV08/25 remain source-protected, NOT runtime-frozen. Risk: no runtime/type/parity/word-sign/public-binder/browser evidence exists; the ambient helper's finite data guard does not authenticate caller coherence. Human resource hold remains absolute.

Changed paths, exclusively and in full:

- `/media/mario-geometry/WD_SN7100_NVMe/coding-projects/interactive-books-worktrees/book-iv-development/Interactive-Neural-Networks-Transformers-LLMs-Book/src/parts/p13/model/generalization.ts`
- `/media/mario-geometry/WD_SN7100_NVMe/coding-projects/interactive-books-worktrees/book-iv-development/Interactive-Neural-Networks-Transformers-LLMs-Book/src/parts/p13/model/iv54.ts`
- `/media/mario-geometry/WD_SN7100_NVMe/coding-projects/interactive-books-worktrees/book-iv-development/Interactive-Neural-Networks-Transformers-LLMs-Book/documentation/parts/p13/D_AUTHOR_NOTES.md`

Zero nested delegation. Zero Git mutations (only lightweight read-only inspection). Zero runtime execution. All sibling writes used authorized BookIVsource-only require_escalated with absolute Book-root cwd. No commit SHA produced by this role. **NO-WRITE HANDOFF STOP.**

## Owner numerical adoption and wording adjustment

2026-10-22 after Darwin completed and was closed: owner adopts the actual numerical helpers, wrapper, structural trusted observer protocol and complete ordered FIRST inventory for downstream binding. Counts42+35u frames,18+14u tensors,32 summaries,26 texts agree with owner manual recount. Owner replaced only diagnosticPolicy literal with learner-facing gradient language, preserving all schema/order/arithmetic. Fresh canonical/authority authors must read the actual current literal. This is source adoption, not a runtime or full chapter gate; UI, tests, canonical, authority and final independent reviews remain outstanding.
