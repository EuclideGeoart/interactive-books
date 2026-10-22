# IV55 numerical FIRST: actual source inventory and bounded handoff

2026-10-22. Basis: signed `documentation/dispatch/p14a.md`, complete `A_SPEC_PROPOSAL.md`, `A_OWNER_DERIVATION.md`, and corrected complete 201-line `A_FIRST_PREPARATION.md`; exact curriculum IV-55, **Pretraining, Fine-Tuning and Transfer**, slug `pretraining-fine-tuning-and-transfer`, prerequisite IV-52. Baseline whole-XIII local source commit `3bd6bcd202d24bc6fe3d708eed469162b0d6c482`; branch `feature/book-iv-implementation`.

**SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED.** This is the actual numerical FIRST inventory for owner adoption, not adoption on the owner's behalf. All executable checks are UNRUN. No UI, chapter, canonical Python, independent authority, fixture, test, assertion, manifest, shared source, protected reference or later-chapter source was authored in this lane. No runtime approval is requested or conferred.

Exactly three owned changed paths, relative to the absolute Book root `/media/mario-geometry/WD_SN7100_NVMe/coding-projects/interactive-books-worktrees/book-iv-development/Interactive-Neural-Networks-Transformers-LLMs-Book`:

- `src/parts/p14/model/transfer.ts`
- `src/parts/p14/model/iv55.ts`
- `documentation/parts/p14/A_AUTHOR_NOTES.md`

The substantive helpers were saved first, before the wrapper and this full inventory. House `numerics.ts`/`trace.ts` and the TextResult declaration were read as text only; TextResult is imported type-only in the authored source. No module was imported or executed during authorship. Only bounded text reads/writes and lightweight read-only Git inspection were used; sibling writes used explicit escalation and every shell call had an absolute working directory. No shared changes are requested.

## Final source corrections and copy provenance

The owner identified two precise early inventory corrections; both are in the actual sources:

1. A dictionary hit indexes the actual stored Dictionary `[4,3]`, whose columns are x,target0,target1. Thus `sourceIndex0=match===-1?2*sample:3*match+1`, `sourceIndex1=sourceIndex0+1`. A miss indexes the actual flat saved prepared Predictions `[8,2]`. No separate flat dictionary-pair array is invented. The selection equation, explanation and Selections provenance all say this.
2. `gradientRowContributions` counts four training rows per actual gradient batch; `gradientProducts` separately counts all sixteen coordinate-by-row multiplications. Both counts occur in work, finish outputs, summary and once-only aliases; computePolicy explicitly distinguishes them.

Selection inputs contain sample, match and the actual saved prepared pair; matchedDictionary0/1 exist only for a hit. Eight computed selector/index/source/prediction fields are outputs. The return schemas and nine-column Selections tensor stay unchanged. Cohort initialization also retains the actual source weights and mask as inputs; statistics retain the saved loss-copy operands; finish retains the actual copied metrics and work as inputs as well as reporting them as outputs. These input-copy details do not change output-key, step or tensor counts.

## Exported APIs, ordered returns and trust boundary

`TransferState={preUpdates,updates,scope,eta}`. `TransferTrace={steps,add}` is a structural TRUSTED observer. Its add operands are `(id,label,equation,explanation,inputs,outputs)`; no brand, registry, authentication, getter inspection or private issuance condition is used. Helpers validate prefix and numerical arguments and then call the supplied observer directly. Observer/reflection/programming exceptions propagate. A helper does not authenticate the origin of any gradient, data or observer.

Ordered exports and responsibilities:

| Export | Arguments / exact ordered result |
|---|---|
| `transferState` | `(value:unknown)` -> frozen detached `{preUpdates,updates,scope,eta}` |
| `transferTrace` | `()` -> frozen observer object `{steps,add}`; the live steps accumulator is intentionally appendable by add, each appended six-field frame is detached/frozen |
| `transferData` | `(trace,prefix)` -> detached/frozen ordinary dense eight rows of seven numbers, not an object wrapper |
| `evaluateTransfer` | `(weightsValue,dataValue,taskValue,maskValue,trace,prefix)` -> `{weights,predictions,trainHalfMSE,validationHalfMSE,mathematicalGradient,effectiveGradient,mask,tensors}` |
| `transferSGD` | `(weightsValue,mathematicalValue,effectiveValue,maskValue,etaValue,trace,prefix)` -> `{weights,tensors}` |
| `memorizeTransfer` | `(dataValue,preparedPredictionsValue,trace,prefix)` -> `{predictions,matches,trainHalfMSE,validationHalfMSE,tensors}` |
| `DEFAULT_IV55` | frozen `{preUpdates:2,updates:1,scope:0,eta:0.5}` in that order; no implicit default filling |
| `deriveIV55` | `(value:unknown):TextResult` -> defined root `{status,outputs,steps,tensors,texts}` or unavailable root `{status,code,reason}` |

All returned numerical data/results are detached and recursively frozen through the house snapshot. Weights/gradients/masks have flat length4 in 00,01,10,11 order. Predictions have flat length16, sample-major output0,output1. Matches have length8. Data is `[8][7]`, not flat. Task0 means PRE and task1 ADAPT. Masks contain numeric zero/one selectors; arbitrary valid selector arrangements are allowed at the helper boundary.

Ambient numerical coherence is a caller precondition: helpers accept arbitrary finite weights and structurally valid finite features/targets without editor clipping or task-origin brands. They do not prove that phi came from x, targets came from T, or gradients were computed from these weights. SGD verifies effective/math/mask word coherence only. The wrapper supplies actual once-prepared data, actual evaluated gradients and actual final-PRE predictions. Coherent duplicate dictionary keys are permitted by ambient helpers; first match wins.

## Guard precedence and exact reasons

No broad catch exists in any helper. Only deriveIV55 converts a known `NumericalFault` to the three-field unavailable root; all other errors propagate. There is no assertion/test or implicit validation execution at module load.

Raw state guard order:

1. Ordinary or null-prototype object, never an array/exotic object. `INVALID_INPUT`: `state must be a plain object.`
2. Exactly four own string keys preUpdates,updates,scope,eta, irrespective of supplied insertion order; symbols and extras reject. `INVALID_INPUT`: `state must have exactly preUpdates, updates, scope, eta as own fields.`
3. Capture all four own data descriptors in the named order before consuming values. An accessor rejects without invoking it. `INVALID_INPUT`: `state.<name> must be an own data field, not an accessor.`
4. Finite-number pass over all four captured values BEFORE ANY domain pass. No coercion; booleans/nonnumbers/NaN/infinity yield `NONFINITE`: `<name> must be an actual finite number.` Thus a later NaN wins over an earlier finite out-of-domain value, after successful structural checks.
5. Domain order: preUpdates integer0..3 (`preUpdates must be an integer from 0 to 3.`), updates integer0..3 (`updates must be an integer from 0 to 3.`), scope numeric0/1 (`scope must be numeric 0 or 1.`), eta0..2 (`eta must be between 0 and 2.`); all `INVALID_INPUT`. Eta is checked even when updates=0. No raw value is normalized, including eta=-0.

Every traced helper first validates prefix. `INVALID_INPUT`: `prefix must start with an ASCII letter and contain only ASCII letters, digits or underscores.` Pattern `^[A-Za-z][A-Za-z0-9_]*$`.

Dense capture, reused for every array:

- Only an ordinary Array with Array.prototype: `INVALID_INPUT`, `<label> must be a dense ordinary array.`
- Exact length: `SHAPE_MISMATCH`, `<label> requires exactly <length> entries.`
- Only indexed own keys plus length, no symbols/extras: `INVALID_INPUT`, `<label> allows only indexed data and length.`
- Capture all indexed descriptors before reading their values; holes/accessors reject: `INVALID_INPUT`, `<label>[<index>] must be an own data entry, not a hole or accessor.`
- Numeric consumption then uses `NONFINITE`, `<label>[<index>] must be an actual finite number.` Nested data labels are `data[i][j]`.

Helper-specific ordering after prefix:

- evaluateTransfer: capture weights4, data8 and all seven-entry rows in row order, mask4; only then consume numbers in weights, data row-major, task, mask order. Only after all numeric passes, test task0/1 then each mask entry0/1. Reasons `task must be numeric 0 or 1.` and `mask[i] must be numeric 0 or 1.`, `INVALID_INPUT`.
- transferSGD: capture weights4, mathematical4, effective4, mask4; consume numbers in that order, then eta. After all numeric passes, mask selectors, eta domain, then coordinate0..3 `Object.is(effective[i],mask[i]===1?mathematical[i]:+0)`. Failure `INVALID_INPUT`, `effective[i] must match the conditional mathematical gradient.` No bound or forced-zero rule on an old weight. A disabled effective -0 fails the required +0 comparison; an enabled copied mathematical -0 is preserved.
- memorizeTransfer: capture data8/all rows7 then preparedPredictions16 before numeric consumption; consume data row-major then preparedPredictions. No extra policy domain or origin check.
- transferData has no numerical input beyond its authored constants; only prefix is guarded before computation.

Unexpected errors from Reflect.ownKeys, getPrototypeOf, getOwnPropertyDescriptor or observer.add are not converted to a known input error. The helpers never read an accessor through ordinary property access as a substitute for captured descriptors.

Factory add guards: nonempty unique string ID first (`INVALID_INPUT`, `Trace IDs must be nonempty and unique.`); then finite values of inputs followed by outputs in insertion order (`NONFINITE`, `<key> must be finite.`); then the512-step cap (`UNSUPPORTED_SIZE`, `At most 512 operations are supported.`). It stores exactly six ordered fields, no optional state. It is an available observer factory, not mandatory proof of issuance.

All scalar arithmetic intermediates use the house finite check (`NONFINITE`, `<label> must be finite.`). Actual labels are: `negated x`, `scaled negative feature`, `adaptation target 0`, `scaled positive feature`, `adaptation target 1`; `forward product 00/01/10/11`, `prediction 0/1`; `output 0 error`, `output 1 error`, `output 0 square`, `output 1 square`, `output 0 half-loss`, `output 1 half-loss`, `sample loss`, `dataset loss sum`, `dataset mean`; `gradient contribution`, `gradient sum`, `mathematical gradient`; `SGD delta`, `SGD proposed`. Here slash lists expand to the separate labels in source, not a literal slash-containing reason.

Internal impossible loop/alias failures remain ordinary Error, respectively `The validated cohort loop must evaluate stage zero.` and `IV55 output aliases must be unique.` They are not unavailable states. House tensor finite/shape guards and snapshot exceptions remain unchanged; no shared source was modified.

## Actual arithmetic and cohort order

Data order is training x=-1,-1/2,+1/2,+1 then validation x=-3/4,-1/4,+1/4,+3/4. Per row execute unary negation, the two fixed ReLU max selections, PRE feature copies, +1/2 times phiMinus and its addition to phiPlus, then -1/2 times phiPlus and its addition to phiMinus. No historical pretrained W, Gram shortcut or hand-anchor trajectory is fed to the computation.

At a state, perform all eight same-W forwards first. For each sample perform four row-major products then two row sums. Then perform eight loss records: both errors, both squares, both /2, sum the two halves. Independently reduce training then validation, each from floating +0 over four SAVED sampleLoss values in order, then /4. This is a mean over four samples of a SUM of two output half-losses, never /8.

For each row-major coordinate, use only the four training errors: actual error*feature, then ordered accumulation from floating +0, then /4. All four gradients exist even for frozen entries and final diagnostics. Mask selection is conditional math-gradient or floating +0. SGD computes all four eta*effective deltas and old-delta proposals from one old state, then enabled?proposed:OLDWORD. Every frozen nonzero/negative-zero word survives. Only after all proposals does the four-entry next state publish.

Cohorts run to completion in order:

1. `pre`, cohort0, task0, fixed eta=0.5, mask[1,1,1,1], fresh positive zeros, stages0..P with P actual transitions.
2. `adapt`, cohort1, task1, raw eta and selected mask, exact final-PRE weight copies, stages0..U with U actual transitions.
3. `fresh`, cohort2, task1, same raw eta/mask, positive zeros, stages0..U with U actual transitions.
4. `memorizer`, task1, no NN forward/gradient/SGD. Copy four train x and eight train targets. For each sample compare all four keys without early exit, keeping the first match or -1. Copy the selected dictionary target pair or SAME-SAMPLE final-PRE saved prediction pair. Then perform the same eight losses and two independent means.

P=0 truthfully means no pretraining; U=0 means initial adaptation evaluations only; eta=+0/-0 retains every requested transition and subsequent evaluation. Three final gradient batches are diagnostic only. Lookup storage is twelve extra numeric slots plus four already-retained prepared weights, no byte/time claim. Four matches/four misses and32 comparisons follow the actual fixed input keys; ambient duplicates still use first-match policy.

## Root order, all summary keys and once-only aliases

Defined root order: `status='defined',outputs,steps,tensors,texts` (five fields). Unavailable root: `status='unavailable',code,reason` (three). No additional raw/evaluation/packet field.

The 76 summary keys, in exact order, are these 35 keys, then the 39-key WORK list, then frames,tensorCount:

```
fineTunedValidationLoss, freshValidationLoss, memorizerValidationLoss, trainableAdaptParameters,
preUpdates, updates, scope, eta,
storedParameters, fixedFeatures, outputsPerSample, trainSamples, validationSamples, preEta,
pretrainingTrainLoss, pretrainingValidationLoss,
preparedInitialTrainLoss, preparedInitialValidationLoss,
freshInitialTrainLoss, freshInitialValidationLoss,
fineTunedTrainLoss, freshTrainLoss, memorizerTrainLoss,
preWeight0, preWeight1, preWeight2, preWeight3,
fineWeight0, fineWeight1, fineWeight2, fineWeight3,
freshWeight0, freshWeight1, freshWeight2, freshWeight3
```

WORK, exact insertion order (39):

```
featureMaps, featureNegations, featureMaxSelections,
preTargetCopies, adaptTargetScalings, adaptTargetAdditions,
preparedWeightCopies, pretrainingStages, preparedAdaptStages, freshAdaptStages,
stageCount, forwardSampleEvaluations, forwardProducts, forwardSums,
gradientBatches, gradientContractions, gradientRowContributions, gradientProducts,
optimizerBatches, usedForUpdateRows, storedCoordinateUpdateRecords, enabledCoordinateUpdates,
finalDiagnosticBatches,
lossSampleEvaluations, lossComponentErrors, lossSquares, lossHalfDivisions,
lossOutputSums, orderedLossAdditions, datasetMeanDivisions,
memorizerComparisons, memorizerSelections, memorizerMatches, memorizerMisses,
dictionaryExtraSlots, retainedPreparedWeights,
memorizerForwardEvaluations, memorizerGradientBatches, memorizerOptimizerBatches
```

After these76 keys, iterate steps in actual order and each step's output keys in actual insertion order; append exactly once `<step.id>_<outputKey>` with the actual copied value. No input aliases, recursive aliases, omitted outputs or renamed special cases. Collision is an ordinary Error. The family/output inventory below fully enumerates every alias by expansion. All numerical copies including raw eta=-0 remain unchanged by this projection.

## Six-field steps: full ordered family/key inventory

Each step has exactly `{id,label,equation,explanation,inputs,outputs}` in that order. Literal label/equation/explanation strings are in the actual source calls, not generated by this note; the following gives every call family, operand order, output order and mathematical meaning. Full explanations in source introduce the beginner terms, dimensions and why each operation occurs; none contains tool/governance instructions for the learner.

Notation: i/sample=0..7, j/coordinate=0..3. Repeated key groups expand in increasing index order with keys interleaved exactly as shown. E=`<cohort>_stage_<stage>`, Q=`<cohort>_update_<nextStage>`. Cohort order is pre,adapt,fresh; nextStage starts1. F denotes the six finish-loss keys listed below, WORK is the ordered list above.

| Step ID in execution order | Ordered inputs | Ordered outputs | Actual operation / source prose purpose |
|---|---|---|---|
| setup | preUpdates,updates,scope,eta | storedParameters,trainableAdaptParameters,fixedFeatures,outputsPerSample,trainSamples,validationSamples,preEta | Set up two numeric outputs, a learned readout on fixed features, changed targets and a fresh comparison; distinguish this regression from token probabilities. |
| data_i (eight) | sample,training,x,positiveZero,positiveHalf,negativeHalf | negatedX,phiPlus,phiMinus,preTarget0,preTarget1,scaledMinus,adaptTarget0,scaledPlus,adaptTarget1 | Prepare features and both target pairs once. Define a feature and distinguish training from evaluation inputs. |
| cohort_initial (before that cohort's stages) | cohort,task,requestedUpdates,eta,sourceWeight0..3,mask0..3 | weight0..3,enabled0..3 | Copy actual final-PRE weights into prepared adaptation or start PRE/fresh at declared zeros. Explain what stays fixed and what target changes. |
| E_forward_i (eight) | sample,x,phiPlus,phiMinus,w00,w01,w10,w11 | product00,product01,product10,product11,prediction0,prediction1 | All four products/two sums at the same W. Explain the legal [2,2] times [2,1] shape, no bias/softmax or sparse shortcut. |
| E_loss_i (eight) | sample,task,prediction0,prediction1,target0,target1,divisor | error0,error1,square0,square1,half0,half1,sampleLoss | Two numeric differences, squares, halves, sum. Explain both signs of error and four-sample rather than eight-coordinate averaging. |
| E_mean_d, d=0,1 | dataset,initialSum,divisor,loss0..3 | sum0..3,mean | Saved four losses, ordered +0 reduction, /4. Explain independent validation and no validation gradient. |
| E_gradient_j (four) | coordinate,output,feature,initialSum,divisor,(error0,feature0),...,(error3,feature3) | (contribution0,sum0),...,(contribution3,sum3),mathematical | Ordered actual error-feature products and partial sums, /4. Explain a derivative, why error times feature appears, and diagnostic/frozen derivatives. |
| E_mask | positiveZero,(mathematical0,enabled0),...,(mathematical3,enabled3) | effective0..3 | Conditional selection, not mask multiplication. Explain mathematical versus optimizer gradient. |
| E_stats | cohort,task,stage,requestedUpdates,weight0..3,trainHalfMSE,validationHalfMSE | trainHalfMSE,validationHalfMSE,diagnosticOnly,hasNextUpdate | Copy actual same-state means and update boundary; no fitted/interpolated trajectory or extra final update. |
| Q_coordinate_j, only if stage<requestedUpdates | coordinate,old,mathematical,effective,enabled,eta | delta,proposed,committed | Actual delta/proposal for every coordinate, enabled proposal or exact old-word commit. Explain gradient signs and freezing. |
| Q_commit | old0..3 | weight0..3 | Publish all four completed proposals simultaneously; explain no sequential gradient contamination. |
| memorizer_dictionary | (dataX0,dataTarget0_0,dataTarget0_1),...,(dataX3,dataTarget3_0,dataTarget3_1) | (key0,target0_0,target0_1),...,(key3,target3_0,target3_1) | Copy twelve slots; explicitly a constructed lookup, not SGD training. |
| memorizer_scan_i | sample,x,noMatch,key0..3 | (equal0,match0),...,(equal3,match3) | All four comparisons and first-match retention. Old match is -1 initially, then the preceding match output; full oldMatch operands also appear in Comparisons. |
| memorizer_select_i, immediately after scan_i | sample,match,prepared0,prepared1; append matchedDictionary0,matchedDictionary1 ONLY on a hit | sourceKind,sourceSample,sourceIndex0,sourceIndex1,source0,source1,prediction0,prediction1 | Compute all eight outputs. Kind0 indexes actual Dictionary flat 3*match+1/+2; kind1 indexes actual prepared predictions flat2*sample/+1. Explain copying, no extra forward, and why train fit says nothing about misses. |
| memorizer_loss_i (eight, after all scans/selections) | sample,task,prediction0,prediction1,target0,target1,divisor | error0,error1,square0,square1,half0,half1,sampleLoss | Same actual two-output ADAPT loss arithmetic; not a fabricated zero loss. |
| memorizer_mean_d, d=0,1 | dataset,initialSum,divisor,loss0..3 | sum0..3,mean | Same actual independent four-sample means. |
| finish | preUpdates,updates,scope,eta,trainableAdaptParameters,F,WORK | F,WORK | Report actual copied final metrics/work; explain dictionary counterexample and counts versus elapsed time, bytes or universal benefit. |

F is ordered `fineTunedValidationLoss,freshValidationLoss,memorizerValidationLoss,fineTunedTrainLoss,freshTrainLoss,memorizerTrainLoss` (six). Scan/select alternate per sample, not all scans followed by all selects. A stage's update comes after its Stats; the next stage reevaluates the committed weights. After each cohort the two trajectory tensors are added without another frame. Thus every actual frame and alias is determined by the table and the bounded loops.

## Seven-field tensors: order, axes, values, dtype and provenance

Every tensor has exactly ordered `{id,shape,axes,dtype,values,provenance,precision}`. The shared constructor produces float64/precision8; only Mask, AdaptMask and Matches are set to int32/precision0 before snapshot. Values are copied, unrounded, dense row-major numeric arrays. Precision is display metadata only.

Complete root tensor ordering: Data,AdaptMask; then each cohort in pre,adapt,fresh order: InitialWeights, then each stage's ten evaluation tensors and Stats, followed by that stage's Update tensor if another stage follows, then StageMetrics,StageWeights after the final stage. Finally append the memorizer's eight tensors in the order below.

Evaluation tensor order (E is the actual evaluation prefix, which can also be v3Plus/v3Minus at a future caller):

| ID | Shape | Axes, exact order | Values and exact provenance literal |
|---|---|---|---|
| E_Weights | [2,2] | Output,Feature | Actual flat W. `Detached actual same-state W, row-major 00,01,10,11; arbitrary finite represented weights are permitted.` |
| E_Predictions | [8,2] | Sample,Output | Actual flat sixteen predictions. `Actual two-output predictions from all four products and both sums per sample, with the same W for all eight rows.` |
| E_Forward | [8,6] | Sample,ForwardField | product00,product01,product10,product11,prediction0,prediction1. `Actual product00,product01,product10,product11,prediction0,prediction1; no zero-product shortcut.` |
| E_Loss | [8,9] | Sample,LossField | target0,target1,error0,error1,square0,square1,half0,half1,sampleLoss. `Actual target0,target1,error0,error1,square0,square1,half0,half1,sampleLoss in sample order; each sample loss sums both output half-losses.` |
| E_Reductions | [2,4,3] | Dataset,DatasetSample,ReductionField | Training then validation, loss,oldSum,sum. `Actual saved loss, oldSum, sum for each ordered four-sample reduction, training then validation, each initialized at floating positive zero.` |
| E_Means | [2] | Dataset | Training mean,validation mean. `Actual independent training and validation means; each divides its own ordered four-sample sum by floating four.` |
| E_GradientRows | [4,4,5] | Coordinate,TrainSample,GradientRowField | error,feature,contribution,oldSum,sum, coordinate-major then training-row-major. `Actual error,feature,contribution,oldSum,sum in coordinate-major then training-row order; each contraction starts at floating positive zero.` |
| E_MathematicalGradient | [2,2] | Output,Feature | Four actual G. `All four actual derivatives of the current training objective; the final cohort stage is diagnostic only.` |
| E_EffectiveGradient | [2,2] | Output,Feature | Conditional G or +0. `Actual conditional mathematical-gradient or floating-positive-zero selection, in row-major W order.` |
| E_Mask | [2,2] | Output,Feature | int32/precision0. `Actual numeric zero-or-one selectors in row-major W order; integer values select effective gradients, never rescale features.` |

Update helper returns one tensor, Q_Update `[4,7]`, axes Coordinate,UpdateField, values old,mathematical,effective,enabled,delta,proposed,committed. Exact provenance: `Actual old,mathematical,effective,enabled,delta,proposed,committed; enabled is an integer VALUE in this mixed float table. Frozen commits copy the old word, including nonzero values and negative zero.`

Memorizer tensor order (prefix memorizer in the wrapper):

| Suffix | Shape | Axes | Values and exact provenance literal |
|---|---|---|---|
| Dictionary | [4,3] | TrainKey,DictionaryField | x,adaptTarget0,adaptTarget1. `Actual copied training x,adaptTarget0,adaptTarget1; four keys plus eight target values, twelve extra numeric slots.` |
| Comparisons | [8,4,5] | Sample,TrainKey,ComparisonField | x,keyX,equal,oldMatch,match. `Actual x,keyX,equal,oldMatch,match for all 32 comparisons; equal and both match columns are integer VALUE positions in this mixed float table.` |
| Selections | [8,9] | Sample,SelectionField | match,sourceKind,sourceSample,sourceIndex0,sourceIndex1,source0,source1,prediction0,prediction1. `Actual match,sourceKind,sourceSample,sourceIndex0,sourceIndex1,source0,source1,prediction0,prediction1; first five columns are integer VALUE positions. Source zero indexes target columns at 3*match+1 and 3*match+2 in the flat stored Dictionary:[4,3]; source one indexes 2*sample and 2*sample+1 in the flat saved prepared Predictions:[8,2].` |
| Predictions | [8,2] | Sample,Output | Selected pair values. `Actual selected two-output values; no new neural forward, gradient or optimizer step.` |
| Matches | [8] | Sample | int32/precision0. `Actual first matching training-key index or minus one for every sample; fixed data gives four matches and four misses.` |
| Loss | [8,9] | Sample,LossField | Same nine loss fields and exact provenance as E_Loss above. |
| Reductions | [2,4,3] | Dataset,DatasetSample,ReductionField | Same three fields and exact provenance as E_Reductions. |
| Means | [2] | Dataset | Same independent means and exact provenance as E_Means. |

Wrapper tensor families:

| ID | Shape | Axes | Values and exact provenance literal |
|---|---|---|---|
| Data | [8,7] | Sample,DataField | Actual data rows flattened without changing column order. `Actual once-prepared authored inputs, features and both target pairs in texts.dataFields order; first four training, last four validation.` |
| AdaptMask | [2,2] | Output,Feature | Actual int32/precision0 adaptation mask. `Actual scope-dependent ADAPT selectors in row-major W order; PRE always enables all four coordinates.` |
| cohort_InitialWeights | [2,2] | Output,Feature | Actual copied initial state. `Actual cohort initialization: PRE/fresh copy authored positive zeros; prepared ADAPT copies the saved final-PRE weight words.` |
| E_Stats | [4] | StageField | trainHalfMSE,validationHalfMSE,diagnosticOnly,hasNextUpdate. `Actual training mean,validation mean,diagnosticOnly,hasNextUpdate in texts.stageFields order; last two positions are integer VALUE selectors.` |
| cohort_StageMetrics | [count,2] | Stage,Dataset | Actual training/validation pairs for stages0..requestedUpdates. `Only actual cohort stages zero through its requested update count; training then independently computed validation mean.` |
| cohort_StageWeights | [count,4] | Stage,Coordinate | Actual flat same-stage W. `Only actual evaluated cohort weights in row-major 00,01,10,11 order; final weights have a real final evaluation.` |

Only evaluation Mask, wrapper AdaptMask and memorizer Matches are pure integer tensors. Mixed float64 integer VALUE positions: Update column3; Stats positions2,3; Comparisons columns2,3,4; Selections columns0..4. Steps' coordinate/sample/dataset/task/cohort/index/count/selector values, all WORK counters, frames and tensorCount are also integer VALUE roles. Data/targets/weights/predictions/errors/products/partial sums/means/gradients/deltas/proposals/source copies and arithmetic floating constants/initializers are WORD roles, including signed zeros. Raw fields and their repeated copies retain the supplied words; discrete domain decisions use integer value semantics. Integer selectors such as -0 versus +0 are not floating measurements, but no raw/copy value is silently rewritten.

All actual tensor dimensions are at most9, largest actual tensor is Comparisons with160 cells; GradientRows has80 cells, Selections/Loss72, Data56. House limits remain axis64,4096 cells, rank1..4. There is NO total tensor-count cap. The full root may have160 tensors without violating any tensor-size or trace rule.

## Texts: all35 ordered keys and actual contents

Scalar prose is authored directly in the wrapper, no hidden external text packet. Exact key order and subject/content follow; array contents are fully listed below. For literal parity, the quoted source strings are authoritative, including punctuation and zero-stage cohort label. No downstream serializer should reconstruct these from approximate descriptions.

1. trainingScope: tiny two-feature/two-output neural regression; four learned W entries, no bias; numeric squared error differs from IV52 cross-entropy, fixed hidden features and no Transformer training.
2. shapePolicy: exact phi column [2,1], W[2,2], prediction[2,1], flat00,01,10,11; explicit batch F W^T with F[4,2].
3. dataPolicy: all eight authored nonzero inputs, fixed once-computed features, PRE copies, actual two half-scalings/two additions for Tphi; no random/population/test-set implication.
4. preparationPolicy: actual PRE updates from positive-zero W at fixed0.5, all evaluated stages, exact prepared copy and fresh-zero comparison.
5. adaptationPolicy: same adaptation labels/count/eta/scope for both cohorts, scope0 allfour/scope1 diagonal, targets change while inputs/features/loss form stay fixed, actual states only.
6. zeroPolicy: no pretraining at P0, no adaptation transitions at U0, eta signed-zero retains actual transitions/evaluations and arithmetic.
7. objectivePolicy: complete errors/squares/halves/sample sum, four saved sample losses from +0 then/4, never/8.
8. gradientPolicy: all four training-only ordered error-feature contractions /4; final diagnostics do not cause an update.
9. updatePolicy: conditional effective gradient, all four delta/proposals from same old state, frozen OLDWORD including nonzero/-0, simultaneous publication.
10. memorizerPolicy: actual four-key/eight-target dictionary, all comparisons/first match, same-sample saved PRE fallback, independently computed losses, no NN/SGD pretense, twelve extra slots plus retainedW4.
11. evaluationPolicy: same two rays, real Gram5I/32 versus5I/16 and half-loss relationship, independent computed means can round, no new directions/nonlinear rules/population.
12. transferLimits: no universal benefit; actual train-fit/held-out-miss dictionary counterexample, no LLM cognition/safety/alignment claim.
13. computePolicy: exact four training-row contributions and sixteen gradient products per batch, diagnostic versus optimizer and dictionary work, no seconds/bytes/hardware claim.
14. numericPolicy: separate finite binary64 +,-,*,/ round-to-nearest-even, no FMA/reassociation, fixed max/comparisons, signed words and display separation.
15. diagnosticPolicy: exact eta=positive0.5 scoped centered identity h2^-12, PRE0..P and prepared/freshADAPT0..min(1,U), enabled coordinates, fresh nextgrid2^-6 and maximal selected exponent20, separate zero signs; no arbitrary-eta/later-stage extension.
16. provenance: authored inputs/targets, declared positive-zero starts, actual PRE steps/copies, constructed lookup; no historical checkpoint or measured run supplied.
17. rawFields = [preUpdates,updates,scope,eta].
18. parameterKeys = [W00,W01,W10,W11].
19. cohortKeys = [pre,adapt,fresh].
20. cohortLabels = [`Pretraining from zero`, P===0 ? `Prepared start: no pretraining steps` : `Adaptation from actual pretraining`, `Adaptation from fresh zero weights`]. Only this middle label is conditional.
21. taskKeys = [PRE,ADAPT].
22. dataFields = [x,phiPlus,phiMinus,preTarget0,preTarget1,adaptTarget0,adaptTarget1].
23. sampleKeys = [train0,train1,train2,train3,validation0,validation1,validation2,validation3].
24. forwardFields = [product00,product01,product10,product11,prediction0,prediction1].
25. lossFields = [target0,target1,error0,error1,square0,square1,half0,half1,sampleLoss].
26. datasetKeys = [training,validation].
27. reductionFields = [loss,oldSum,sum].
28. gradientRowFields = [error,feature,contribution,oldSum,sum].
29. updateFields = [old,mathematical,effective,enabled,delta,proposed,committed].
30. stageFields = [trainHalfMSE,validationHalfMSE,diagnosticOnly,hasNextUpdate].
31. dictionaryFields = [x,adaptTarget0,adaptTarget1].
32. comparisonFields = [x,keyX,equal,oldMatch,match].
33. selectionFields = [match,sourceKind,sourceSample,sourceIndex0,sourceIndex1,source0,source1,prediction0,prediction1].
34. predictionSources = [`dictionary target pair`,`same-sample saved prepared prediction pair`].
35. integerValuePolicy: exact mixed-table VALUE positions and int32/precision0 masks/matches as enumerated above; indices/selectors are not rounded measurements.

All unquoted array entries above are literal strings, not variable references. The full substantive beginner explanations accompany the source step records in addition to these35 text fields; the note does not replace those actual public strings.

## Source-derived default/max counts and full alias recount

These are manual counts from actual loops and insertion lists, not executed measurements or planning estimates. Let P=preUpdates, U=updates, M=4(full) or2(diagonal), K=P+2U (0..9), S=K+3 actual evaluated states (3..12).

- transferData:8 steps, no tensor return object.
- evaluateTransfer:8 forwards+8 losses+2 means+4 gradients+1 mask =23 steps,10 tensors,154 step-output aliases.
- transferSGD:4 coordinate proposals+1 commit =5 steps,1 tensor,16 aliases.
- memorizeTransfer:1 dictionary+8 alternating scan/selection pairs+8 losses+2 means =27 steps,8 tensors,206 aliases. Output count is12+8*8+8*8+8*7+2*5=206, including all eight computed selection outputs.
- Each actual state adds one Stats step (4 aliases) and one Stats tensor to the23-step/10-tensor evaluation. Each cohort contributes one initial step (8 aliases), InitialWeights and two final trajectory tensors.
- Other frames: setup1 (7 aliases), data8 (72 aliases), cohort initials3 (24 aliases), memorizer27 (206 aliases), finish1 (45 aliases: six metrics+39 WORK). Fixed frame total40, fixed alias total354.
- Total frames=24S+5K+40=112+29K: minimum112, **default228**, **maximum373**, safely below512.
- Total tensors=11S+K+19=52+12K: minimum52, **default100**, **maximum160**;19 constants comprise Data/AdaptMask2, three InitialWeights3, six trajectory tensors6, memorizer8.
- Total aliases=158S+16K+354=828+174K: minimum828, **default1524**, **maximum2394**.
- Summary keys=35+39+2=76. Total output keys=76+aliases=904+174K: minimum904, **default1600**, **maximum2470**.
- Text keys=35 in every valid branch. Root fields5, step fields6, tensor fields7, unavailable fields3. Scope/eta/zero-stage choices change values and one text label, not these formulas. Default P2,U1 gives K4,S7; max P3,U3 gives K9,S12.

Full WORK counts, in source order:

| Key(s) | Actual formula | Default P2,U1,full | Max P3,U3,full |
|---|---|---|---|
| featureMaps | 8 | 8 | 8 |
| featureNegations | 8 | 8 | 8 |
| featureMaxSelections | 16 | 16 | 16 |
| preTargetCopies | 16 | 16 | 16 |
| adaptTargetScalings | 16 | 16 | 16 |
| adaptTargetAdditions | 16 | 16 | 16 |
| preparedWeightCopies | 4 | 4 | 4 |
| pretrainingStages | P+1 | 3 | 4 |
| preparedAdaptStages | U+1 | 2 | 4 |
| freshAdaptStages | U+1 | 2 | 4 |
| stageCount | S | 7 | 12 |
| forwardSampleEvaluations | 8S | 56 | 96 |
| forwardProducts | 32S | 224 | 384 |
| forwardSums | 16S | 112 | 192 |
| gradientBatches | S | 7 | 12 |
| gradientContractions | 4S | 28 | 48 |
| gradientRowContributions | 4S training rows | 28 | 48 |
| gradientProducts | 16S coordinate-by-row multiplications | 112 | 192 |
| optimizerBatches | K | 4 | 9 |
| usedForUpdateRows | 4K | 16 | 36 |
| storedCoordinateUpdateRecords | 4K | 16 | 36 |
| enabledCoordinateUpdates | 4P+2UM | 16 | 36 |
| finalDiagnosticBatches | 3 | 3 | 3 |
| lossSampleEvaluations | 8(S+1) | 64 | 104 |
| lossComponentErrors | 16(S+1) | 128 | 208 |
| lossSquares | 16(S+1) | 128 | 208 |
| lossHalfDivisions | 16(S+1) | 128 | 208 |
| lossOutputSums | 8(S+1) | 64 | 104 |
| orderedLossAdditions | 8(S+1) | 64 | 104 |
| datasetMeanDivisions | 2(S+1) | 16 | 26 |
| memorizerComparisons | 32 | 32 | 32 |
| memorizerSelections | 8 | 8 | 8 |
| memorizerMatches | actual matches, fixed data4 | 4 | 4 |
| memorizerMisses | actual misses, fixed data4 | 4 | 4 |
| dictionaryExtraSlots | 12 | 12 | 12 |
| retainedPreparedWeights | 4 | 4 | 4 |
| memorizerForwardEvaluations | 0 | 0 | 0 |
| memorizerGradientBatches | 0 | 0 | 0 |
| memorizerOptimizerBatches | 0 | 0 | 0 |

For diagonal scope enabledCoordinateUpdates=4P+4U, default12/max24; the full/diagonal choice does not suppress mathematical gradients, any of the four proposal arithmetic records, or any sample evaluation. Scalar loss arithmetic covers S neural states PLUS the separate memorizer; no dictionary loss is miscounted as a neural forward. Per-gradient ordered additions are sixteen and divisions four; per-transition delta products/subtractions are four each even with frozen entries. These identities describe the loops; no extra summary fields are invented for unreported counters.

## Manual mathematics, limits and future independent checks

For the actual fixed feature rows, Htrain=diag(5/16,5/16), Hvalidation=diag(5/32,5/32). With target matrix A, real Ltrain=(5/32)||W-A||_F^2 and G=(5/16)(W-A). The implementation still computes every sample primitive instead of substituting these identities. PRE from zero at etaPre=1/2 yields p_s I, p_s=1-(27/32)^s: p1=5/32, p2=295/1024, p3=13085/32768.

Hand anchors for the default, not constants fed into code:

- Final PRE W=(295/1024,0,0,295/1024); PRE train2657205/16777216, validation2657205/33554432.
- Prepared initial ADAPT G=(-3645/16384,-5/32,+5/32,-3645/16384), train3967925/16777216, validation3967925/33554432.
- One full fine step gives W=(13085/32768,5/64,-5/64,13085/32768); final train2892617325/17179869184, validation2892617325/34359738368.
- Fresh one-step W=(5/32,5/64,-5/64,5/32); train18225/65536, validation18225/131072.
- Diagonal-only prepared one-step W retains its old cross words; train3279279725/17179869184, validation3279279725/34359738368.
- Dictionary training loss0 comes from actual copied-target subtractions; held-out fallback predictions stay at the initial prepared ADAPT performance, validation3967925/33554432. This does not depend on adaptation update count.
- Default first four summaries therefore correspond to the two fine/fresh validation fractions, the dictionary validation fraction, and integer4. They are produced through the actual helpers, not a canned summary.

The validation mean is half the neural training mean in underlying real arithmetic for either matrix target and any fixed W on these two balanced rays. It is not a new-direction or population test; arbitrary represented arithmetic computes the means separately and need not have identical literal-half words. The lookup rule breaks the homogeneous neural map and exhibits perfect train fit without corresponding held-out adaptation. No general transfer, memorization exclusion, LLM capability/safety/alignment or production-speed conclusion follows.

Adopted future V3 scope stays eta=positive0.5, PRE0..P and prepared/freshADAPT0..min(1,U), enabled coordinates, h=2^-12. PRE old exponent5s; first prepared ADAPT old exponentmax(5P,1), fresh old exponent1, next exponentmax(5P+5,6)<=20. Largest selected weight p4=517135/1048576<1/2. The corrected independent paper bounds all state/endpoint/gradient/objective primitives below53 significant bits; real quadratic central truncation and scoped primitive rounding residuals are zero, with signed words a separate obligation. No extension to arbitrary eta or later adaptation states is made here.

Parent owns the future packet builder and whole-record verification. Its ordered packet schema remains cohort,stage,coordinate,h,weights,data,dataSteps,plus,minus,difference,denominator,central,gradient; actual copied central data/W/G, fresh transferData trace v3Data and full endpoint evaluateTransfer returns/tensors/traces v3Plus/v3Minus must precede a scoped zero verdict, after verifying the whole central public root. This lane authors no packet builder or test. Canonical/independent full bindings follow owner adoption of THIS actual inventory; independent closure stays three project files with read-only generic54 RN reuse, canonical closure two adjacent new files. No old task mechanism or producer/oracle execution was used here.

## Bounded no-write handoff

**IMPLEMENTATION COMPLETE — UNVALIDATED — OWNER VALIDATION REQUIRED** applies to the three owned numerical-FIRST paths only. Parent can now adopt this actual inventory before B/D final serialization/binding; UI remains for a later fresh A2. No accepted-chapter count, whole-Part completion, source commit or runtime freeze is claimed by this author.

Intended later checks belong to the owner: complete structural/raw/fault/prose/tensor/alias binding, independent RN WORD/VALUE comparison, ambient-helper/frozen-nonzero/-0 cases, canonical parity, scoped V3 packet checks, and later UI/exercises. None was authored or run in this lane; this lane's exclusive file ownership excludes test/assertion authorship, while the human resource hold forbids execution and expressly requires test sources. Only text/source inspection and manual mathematics support this note.

Known limits: actual TypeScript compilation, runtime behavior, independent full-record parity and rendered UI are unvalidated. The geometric evaluation limit is deliberate and explicitly taught. No shared fix or extra human approval is needed to hand off these sources; downstream adoption is the parent's next source action.

Runtime/heavy execution=0. Nested delegation/resuming/spawning/app-thread messaging=0. Git mutations=0. Books I–III, old kernels/shared source, IV08/25 source, UI and later chapters untouched by this author. IV08/25 remain source-protected, not runtime-frozen. All checks UNRUN. **SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED. NO-WRITE HANDOFF STOP.**
