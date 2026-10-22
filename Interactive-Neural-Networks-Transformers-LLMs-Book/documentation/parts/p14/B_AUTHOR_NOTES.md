# IV56 numerical source author inventory

2026-10-22. Exclusive A lane: only `src/parts/p14/model/lora.ts`, `src/parts/p14/model/iv56.ts`, and this note. Signed authority: full `documentation/dispatch/p14b.md`, `B_SPEC_PROPOSAL.md`, complete 213-line `B_FIRST_PREPARATION.md`, and `B_OWNER_DERIVATION.md`. Baseline actual55 checkpoint ae98fe87e747e39e136cc0d1d68dddd61ee4ec96; feature/book-iv-implementation in the sole Book IV worktree. Old55/shared/kernel files read only. Owner retains adoption, architecture, integration, UI, tests, registry, ledgers and Git.

## FIRST save: actual pure mechanism

Complete `loraState`, `evaluateLora`, and `loraSGD` SOURCE saved before wrapper/inventory bindings. No outline or symbolic weight shortcut. `evaluateLora` materializes every BA term, accumulates from +0, scales AFTER contraction, adds the copied base, calls actual readonly55 `evaluateTransfer`, and computes both old-factor chain-rule gradients. `loraSGD` computes every A proposal then every B proposal and publishes one pair. Both-zero initialization is supplied by the wrapper and follows these actual zero-gradient operations, not a special fabricated result.

Exact helper return order: `base,A,B,rank,alpha,scale,product,delta,weights,readout,gradientA,gradientB,tensors` (13). Nested actual readout order: `weights,predictions,trainHalfMSE,validationHalfMSE,mathematicalGradient,effectiveGradient,mask,tensors` (8). SGD order: `A,B,tensors`. Raw order: `rank,alpha,initialization,updates,eta`.

Actual helper inventory per evaluate: 4 materialization frames + readonly readout23 + 4r factor-gradient frames = 27+4r frames. Exactly21 tensors: seven materialization/copy tensors, all ten actual readout tensors, four factor-gradient tensors. Exactly167+32r scalar step-output entries, including the once-only scale result on materialize0. Each SGD:4r coordinate frames+1 commit; two tensors;16r scalar step-output entries. No total tensor-count cap. Helpers accept structural trusted TransferTrace; no WeakSet/origin brand. Snapshots detach/freeze arrays and duplicate every exposed float without normalization, retaining -0.

Initial inventory published by this early save; wrapper and complete guard/key/text/tensor/count inventory follow below in this same owned note. This FIRST save alone is not owner adoption and does not release downstream serialization or runtime validation.

Execution so far: runtime0, nested delegation/resume/spawn/messages0, Git mutations0. No test source belongs to this lane; the owner authors it. All authored sources remain UNRUN.

## Completed API and scope

Public source exports:

- `lora.ts`: interfaces `LoraState`, `LoraEvaluation`; functions `loraState(value:unknown):LoraState`, `evaluateLora(baseValue:unknown,AValue:unknown,BValue:unknown,dataValue:unknown,rankValue:unknown,alphaValue:unknown,trace:TransferTrace,prefix:string):LoraEvaluation`, `loraSGD(AValue:unknown,BValue:unknown,gradientAValue:unknown,gradientBValue:unknown,rankValue:unknown,etaValue:unknown,trace:TransferTrace,prefix:string):{A:number[];B:number[];tensors:TensorRecord[]}`.
- `iv56.ts`: `DEFAULT_IV56` frozen in exact raw order with values `1,1,0,1,0.5`; `deriveIV56(value:unknown):TextResult`. Undefined/partial input does not select defaults: callers must supply the entire five-field replacement. Raw edits restart PRE and adapter preparation.
- Exact defined root insertion order: `status,outputs,steps,tensors,texts`; status `defined`. Known-fault root: `status,code,reason`; status `unavailable`. Pure helpers throw known faults instead of returning a fault root. Unknown errors propagate from both helpers and wrapper.
- Every step exact six fields: `id,label,equation,explanation,inputs,outputs`. No optional state field is emitted. Every tensor exact seven fields: `id,shape,axes,dtype,values,provenance,precision`.
- All snapshots recursively detach and freeze plain arrays/objects; the existing snapshot gives objects a null prototype. No exposed arrays alias another exposed array or caller array. Numeric copying does not stringify, round or normalize zero. Declaration order is runtime insertion order, including the expansion rules below.

Source reach checked by bounded text search before writes: no existing IV56 model callers/exports existed. Future UI, canonical/independent serializers, V3 packets and tests consume this API only after owner adoption; this lane changes no caller, fixture, config, registry or shared export. Old55 `transfer.ts` and `iv55.ts`, platform numerics/trace and TextResult types are read only. No shared fix is requested.

## Exact guard precedence and reasons

Guard inspection is static, not executed. Helpers deliberately duplicate the small existing own-data/dense checks locally because old55 exports may not change. Reflection errors and observer exceptions are not caught. No observer brand or global tensor count restriction exists.

Raw `loraState` order:

1. `state` must be a non-array object with Object.prototype or null prototype. Else INVALID_INPUT `state must be a plain object.`
2. Reflect own keys; exactly five named raw keys, no symbols/extras/missing fields. Else INVALID_INPUT `state must have exactly rank, alpha, initialization, updates, eta as own fields.` Source key insertion order need not match raw order.
3. Capture ALL five descriptors in canonical raw order. Missing descriptor/accessor gives INVALID_INPUT `state.<key> must be an own data field, not an accessor.` Enumerability/writability/frozen status are unrestricted. Getter bodies are never read.
4. Validate captured rank, alpha, initialization, updates, eta as actual finite numbers in that order BEFORE ANY domain. Non-number/nonfinite gives NONFINITE `<key> must be an actual finite number.` No coercion, no inactive branch bypass.
5. Domain checks in order: rank then alpha each exactly1or2 (`<key> must be an integer 1 or 2.`); initialization exactly numeric0or1 (`initialization must be numeric 0 or 1.`); updates integer0..3 (`updates must be an integer from 0 to 3.`); eta[0,2] (`eta must be between 0 and 2.`). All these are INVALID_INPUT. Return ordered frozen raw5. Signed zero is accepted in zero-valued VALUE roles and eta; raw copies retain supplied finite words, with integer comparison by VALUE.

Dense capture routine, applied to every array BEFORE reading any numeric entries:

- Array.isArray and exact Array.prototype; otherwise INVALID_INPUT `<label> must be a dense ordinary array.` Typed/exotic arrays are rejected.
- Own length descriptor value equals required length; otherwise SHAPE_MISMATCH `<label> requires exactly <length> entries.`
- Own keys may only be length plus canonical indices0..length-1; otherwise INVALID_INPUT `<label> allows only indexed data and length.`
- Capture every index descriptor in increasing order; hole/accessor gives INVALID_INPUT `<label>[<index>] must be an own data entry, not a hole or accessor.` Descriptor numeric values remain unchecked until every dependent shape has been captured. Numeric scan then emits NONFINITE `<label>[<index>] must be an actual finite number.`

`evaluateLora` order:

1. Actual finite rank (`rank must be an actual finite number.` NONFINITE), then rank1or2 policy above. This dimension selector precedes prefix and every other operand.
2. Capture descriptors/shapes in order: base4, A2r, B2r, data outer8, data row0..7 each7. Every shape/descriptor failure precedes every array numeric error and alpha policy.
3. Numeric scan base0..3, A0..2r-1, B0..2r-1, data row-major8x7, then alpha finite. All finite checks precede alpha1or2 policy, even if alpha would otherwise be invalid.
4. Alpha1or2 policy; then prefix check: INVALID_INPUT `prefix must start with an ASCII letter and contain only ASCII letters, digits or underscores.` Exact regex `^[A-Za-z][A-Za-z0-9_]*$`.
5. Scale division, all materialization operations, actual readonly55 readout, A gradients, then B gradients. Every intermediate passes existing finite with NONFINITE `<label> must be finite.` New labels in actual operation order: `LoRA scale`; `LoRA product term`, `LoRA product sum` per k; `LoRA scaled product`, `LoRA effective weight` per coordinate; actual readout labels; `LoRA A gradient term`, `LoRA A gradient sum` per output and `LoRA A gradient` per A coordinate; then `LoRA B gradient term`, `LoRA B gradient sum` per feature and `LoRA B gradient` per B coordinate.
6. Existing tensor validation/snapshot/observer behavior remains unchanged. Ambient arbitrary finite base/factors and shape-valid finite data are permitted; data coherence and mathematical gradient coherence are caller preconditions, not provenance authentication or learned-state bounds.

`loraSGD` order: finite rank then1or2; descriptor capture A2r, B2r, gradientA2r, gradientB2r; numeric scan A then B then gradientA then gradientB then eta; only then eta[0,2], prefix check; all A coordinate proposals in row-major order, all B proposals, one commit. Each coordinate checks finite `LoRA SGD delta`, then `LoRA SGD proposed`. Arbitrary finite factors/gradients are accepted; no stored-state or origin check. No early return for eta+0/-0 or zero gradients. Only after both complete proposal arrays exist does the pair return. W0 never enters this helper.

Trusted `transferTrace` is reused without modification: ID must be nonempty/unique (INVALID_INPUT `Trace IDs must be nonempty and unique.`), all numeric input/output entries finite, trace length<512 before insertion (UNSUPPORTED_SIZE `At most 512 operations are supported.`). Structural observers may be supplied; unknown reflection/programming/observer errors escape. Wrapper catches only NumericalFault. Unreachable-loop guards and alias collisions are ordinary Error and propagate (`The fixed PRE loop must evaluate stages zero through two.`, `The validated adapter loop must evaluate stage zero.`, `IV56 output aliases must be unique.`).

Readonly `evaluateTransfer` first checks prefix, captures weights4/data8x7/mask4 descriptors, scans weights/data/task/mask finite, checks task then mask numeric0or1, computes all operations and tensors. Here internal task is0 PRE or1 ADAPT and every mask is allones. `transferSGD` checks prefix; captures weights/mathematical/effective/mask4, scans these then eta finite; checks mask0or1, eta[0,2], then WORD-coherence of conditional effective gradients; actual fixed PRE calls satisfy these contracts by construction. No old55 source is changed.

## Ordered trace expansion and every numeric key

Notation: r=raw.rank, U=raw.updates, p is a helper prefix, q a readonly readout prefix, k increases0..r-1, j increases0..3, s increases0..7, c increases coordinate order. Lists below are exact insertion order, not sorted key sets. Labels/equations/explanations are the complete literal strings in the two new model sources and readonly transfer.ts; no prose is generated from expected fractions. These source strings, tensor provenance and text values are part of the public record and must be bound verbatim by downstream serializers, including the two initializationPolicy strings.

Application step order:

1. `setup`.
2. `data_0`..`data_7` from actual transferData once.
3. `pre_initial`.
4. For PRE stage0,1,2: all `pre_stage_s` readonly readout frames, then `pre_stage_s_stats`; after stage0 and1, all `pre_update_1` or `_2` readonly SGD frames.
5. `adapt_initial` after PRE2.
6. For adapter stage0..U: all evaluateLora frames with p=`adapt_stage_s`, then `adapt_stage_s_stats`; if s<U, all loraSGD frames with p=`adapt_update_(s+1)`.
7. `finish` after four adapter trajectory tensors are assembled.

Global input/output key orders:

- setup I: `rank,alpha,initialization,updates,eta`. O: `adapterTrainableParameters,fullFineTuneParameters,frozenBaseParameters,storedBaseAndFactors,structuralRankBound,scale,fixedFeatures,outputsPerSample,trainSamples,validationSamples,preUpdates,preEta`.
- data_s I: `sample,training,x,positiveZero,positiveHalf,negativeHalf`. O: `negatedX,phiPlus,phiMinus,preTarget0,preTarget1,scaledMinus,adaptTarget0,scaledPlus,adaptTarget1`.
- pre_initial I: `source0,source1,source2,source3`. O: `weight0,weight1,weight2,weight3`.
- pre_stage_s_stats I: `task,stage,requestedUpdates,weight0,weight1,weight2,weight3,trainHalfMSE,validationHalfMSE`. O: `trainHalfMSE,validationHalfMSE,diagnosticOnly,hasNextUpdate`.
- adapt_initial I: `rank,alpha,initialization,scale,base0,base1,base2,base3`. O: `base0,base1,base2,base3`, then all `A0..A(2r-1)`, then all `B0..B(2r-1)`.
- adapt_stage_s_stats I: `stage,requestedUpdates,rank,alpha,initialization,eta,scale,trainHalfMSE,validationHalfMSE`. O: `trainHalfMSE,validationHalfMSE,diagnosticOnly,hasNextUpdate`.
- finish I: raw5, `scale,adaptValidationLoss,adaptTrainLoss,adapterTrainableParameters,structuralRankBound`, then work43 in the order below. O: first four summaries, then work43.

Readonly readout q exact23 frames, in this order:

- q_forward_s for s0..7: I `sample,x,phiPlus,phiMinus,w00,w01,w10,w11`; O `product00,product01,product10,product11,prediction0,prediction1`.
- q_loss_s for s0..7: I `sample,task,prediction0,prediction1,target0,target1,divisor`; O `error0,error1,square0,square1,half0,half1,sampleLoss`.
- q_mean_d for d0..1: I `dataset,initialSum,divisor,loss0,loss1,loss2,loss3`; O `sum0,sum1,sum2,sum3,mean`.
- q_gradient_c for c0..3: I `coordinate,output,feature,initialSum,divisor`, then `error0,feature0,error1,feature1,error2,feature2,error3,feature3`; O `contribution0,sum0,contribution1,sum1,contribution2,sum2,contribution3,sum3,mathematical`.
- q_mask: I `positiveZero`, then `mathematical0,enabled0,mathematical1,enabled1,mathematical2,enabled2,mathematical3,enabled3`; O `effective0,effective1,effective2,effective3`. The ADAPT allones mask describes G_W, not permission to optimize W0.

For PRE q=`pre_stage_s`. For each adapter evaluateLora p, readonly q=`p_readout` and these23 frames follow all four materializations, before any factor gradient.

New evaluateLora p frames:

- p_materialize_c for c0..3: I `coordinate,output,feature,rank,alpha,scale,base,initialSum`, then `b0,a0` (and `b1,a1` if r2). O on coordinate0 starts with `scale` (the actual once-per-evaluation alpha/r division); then per k `productk,sumk`; then `product,delta,weight`. Coordinates1..3 omit the initial scale output; they use its saved word. ProductRows also stores the initial and every old partial. Separate product/addition, completed contraction scaling, then base addition.
- readonly p_readout23 as above, task1/maskallones.
- p_gradientA_c for c0..2r-1: I `coordinate,k,feature,scale,initialSum,b0,g0,b1,g1`; O `product0,sum0,product1,sum1,contraction,gradient`. c=2k+i; contraction output0 then1 uses B[o,k]*G_W[o,i].
- p_gradientB_c for c0..2r-1: I `coordinate,output,k,scale,initialSum,g0,a0,g1,a1`; same six O keys. c=o*r+k; contraction feature0 then1 uses G_W[o,i]*A[k,i]. All factor-gradient scales follow both additions.

Readonly PRE update p=`pre_update_1` then `_2`, five frames each:

- p_coordinate_c c0..3: I `coordinate,old,mathematical,effective,enabled,eta`; O `delta,proposed,committed`.
- p_commit: I `old0,old1,old2,old3`; O `weight0,weight1,weight2,weight3`.

New loraSGD p=`adapt_update_t` frames:

- p_A_c all c0..2r-1, then p_B_c all c0..2r-1. I `factor,coordinate,old,gradient,eta`; O `delta,proposed,committed`. factor0=A,1=B. The committed column records the proposal that will be published in the later pair commit; no evaluation reads a partial proposal.
- p_commit: I all `oldA0..oldA(2r-1)`, then all `oldB0..oldB(2r-1)`; O all `A0..A(2r-1)`, then all `B0..B(2r-1)`. Same-old gradients are never recomputed inside SGD.

## Complete tensor insertion order, axes, dtype and provenance roles

All new floating tensors use float64/precision8 from the existing tensor helper; these are display digits only. All pureinteger masks use int32/precision0. Initial identity/zero factors are FLOAT WORD tables despite containing only0or1. No bool tensor is emitted.

Application insertion order:

1. `Data` [8,7] axes Sample,DataField: once-prepared rows in dataFields order.
2. `pre_InitialWeights` [2,2] Output,Feature: authored+0 source words.
3. For each PRE stage0..2: all ten readout tensors below, then p_Stats [4] StageField; if a transition follows, its p_Update [4,7] Coordinate,UpdateField from readonly SGD. Stats values are train loss,validation loss,diagnosticOnly,hasNextUpdate. Update fields are old,mathematical,effective,enabled,delta,proposed,committed; all four enabled values are1.
4. `pre_StageMetrics` [3,2] Stage,Dataset; `pre_StageWeights` [3,4] Stage,Coordinate: copies of actual PRE states0,1,2, not an analytic trajectory.
5. `FrozenBase` [2,2] Output,Feature; `adapt_InitialA` [r,2] Rank,Feature; `adapt_InitialB` [2,r] Output,Rank. FrozenBase exactly copies evaluated pre_stage_2_Weights; factor values come from the selected actual initialization.
6. For each adapter stage0..U: its21 evaluateLora tensors below, then p_Stats [4] StageField; if a transition follows, two loraSGD tensors UpdateA [r,2,5] Rank,Feature,FactorUpdateField then UpdateB [2,r,5] Output,Rank,FactorUpdateField. Factor-update columns are old,gradient,delta,proposed,committed; all are floating WORD roles.
7. `adapt_StageMetrics` [U+1,2] Stage,Dataset; `adapt_StageA` [U+1,r,2] Stage,Rank,Feature; `adapt_StageB` [U+1,2,r] Stage,Output,Rank; `adapt_StageWeights` [U+1,4] Stage,Coordinate. Every entry copies an actual evaluated state after simultaneous commits.

Readonly readout exact ten-tensor order (q prefix as above):

| suffix | shape | axes | saved values / provenance |
| --- | --- | --- | --- |
| Weights | [2,2] | Output,Feature | detached actual same-state W00,W01,W10,W11 |
| Predictions | [8,2] | Sample,Output | actual two predictions per sample |
| Forward | [8,6] | Sample,ForwardField | four products and both predictions, texts.forwardFields |
| Loss | [8,9] | Sample,LossField | targets, errors, squares, halves, sample sum, texts.lossFields |
| Reductions | [2,4,3] | Dataset,DatasetSample,ReductionField | loss,oldSum,sum; both means start+0 independently |
| Means | [2] | Dataset | actual training then validation mean |
| GradientRows | [4,4,5] | Coordinate,TrainSample,GradientRowField | error,feature,contribution,oldSum,sum, coordinate-major |
| MathematicalGradient | [2,2] | Output,Feature | actual four same-state TRAIN derivatives |
| EffectiveGradient | [2,2] | Output,Feature | actual conditional derivative copies under allones mask |
| Mask | [2,2] | Output,Feature | int32/precision0 allones VALUE selectors |

New evaluateLora exact21-tensor order:

| position / suffix | shape | axes | saved values / provenance |
| --- | --- | --- | --- |
| 1 Base | [2,2] | Output,Feature | exact frozen-base input WORD copies |
| 2 A | [r,2] | Rank,Feature | old A words, rank-major |
| 3 B | [2,r] | Output,Rank | old B words, output-major |
| 4 ProductRows | [2,2,r,3] | Output,Feature,Rank,ContractionField | product,oldSum,sum per BA term, ordered from+0 |
| 5 Product | [2,2] | Output,Feature | completed separately rounded BA entries |
| 6 Delta | [2,2] | Output,Feature | actual scale times completed contraction; no numeric rank claim |
| 7 Weights | [2,2] | Output,Feature | actual frozen base+delta before readout |
| 8..17 readout ten | as above | as above | same actual q=p_readout helper tensors, complete and unmodified |
| 18 GradientRowsA | [r,2,2,3] | Rank,Feature,Output,ContractionField | B^T G_W product,oldSum,sum; scale follows contraction |
| 19 GradientRowsB | [2,r,2,3] | Output,Rank,Feature,ContractionField | G_W A^T product,oldSum,sum; same old factors |
| 20 GradientA | [r,2] | Rank,Feature | actual scaled A contraction |
| 21 GradientB | [2,r] | Output,Rank | actual scaled B contraction |

Tensor suffixes include the exact helper prefix and underscore. The full provenance text is the literal fifth tensor argument in source; these descriptions explain its role, not substitute paraphrases for parity. All readout10 tensors appear BOTH in the helper readout.tensors and detached within its combined tensors. Exposed weights and nested readout.weights are WORD-identical detached copies, as are the corresponding two Weight tensors. ProductRows/GradientRows* retain separate products and all old/new partials; saved scale is available in helper return and trace, not a missing inferred parameter.

Mixed-role tables: pre*_Update column3 enabled is VALUE; every *_Stats column2 diagnosticOnly and column3 hasNextUpdate are VALUE. All other tensor numbers are floating WORD roles except Mask values, all VALUE. Data entries, targets, phi and constants including -0 are always WORD, even when numerically integral. Axes/dimensions themselves are VALUE metadata.

## Full ordered summary, WORK and once-only alias inventory

The first76 root output fields are summaries, in this exact insertion order. Entries1..31:

```text
adaptValidationLoss,adaptTrainLoss,adapterTrainableParameters,structuralRankBound,
rank,alpha,initialization,updates,eta,scale,
fullFineTuneParameters,frozenBaseParameters,storedBaseAndFactors,
fixedFeatures,outputsPerSample,trainSamples,validationSamples,preUpdates,preEta,
pretrainingTrainLoss,pretrainingValidationLoss,adaptInitialTrainLoss,adaptInitialValidationLoss,
baseWeight0,baseWeight1,baseWeight2,baseWeight3,
adaptWeight0,adaptWeight1,adaptWeight2,adaptWeight3
```

Then work43 below occupies32..74; `frames,tensorCount` are75..76. The first four are exactly mandated. First/final losses come from actual evaluated readouts; baseWeight* copies final-PRE words; adaptWeight* copies final materialized helper weights. No expected fraction supplies an output.

For formulas only, T=U+1 adapter evaluations, S=U+4 total readout evaluations, N=8S sample forwards/losses, C=4rT factor-gradient contractions. All43 work fields are integer VALUE roles. This table is their EXACT order and semantics; it does not imply a cost in seconds or bytes.

| # | work key | actual source count |
| --- | --- | --- |
| 1 | featureMaps | 8 once-prepared feature pairs |
| 2 | featureNegations | 8 |
| 3 | featureMaxSelections | 16 |
| 4 | preTargetCopies | 16 |
| 5 | adaptTargetScalings | 16 |
| 6 | adaptTargetAdditions | 16 |
| 7 | preparedWeightCopies | 4 final-PRE words copied into base; not a count of all trace copies |
| 8 | pretrainingStages | 3 |
| 9 | adapterStages | T |
| 10 | stageCount | S |
| 11 | forwardSampleEvaluations | N |
| 12 | forwardProducts | 4N |
| 13 | forwardSums | 2N |
| 14 | readoutGradientBatches | S |
| 15 | readoutGradientContractions | 4S |
| 16 | gradientRowContributions | 4S TRAIN rows across batches, not the16S coordinate-by-row products |
| 17 | readoutGradientProducts | 16S |
| 18 | readoutGradientAdditions | 16S, including first addition to+0 |
| 19 | readoutGradientDivisions | 4S |
| 20 | preOptimizerBatches | 2 |
| 21 | preCoordinateUpdates | 8 |
| 22 | adapterEvaluations | T |
| 23 | scaleDivisions | T+1: wrapper setup division plus one per evaluateLora |
| 24 | materializationProducts | 4rT |
| 25 | materializationAdditions | 4rT |
| 26 | materializationScalings | 4T |
| 27 | baseAdditions | 4T |
| 28 | factorGradientContractions | C |
| 29 | factorGradientProducts | 2C |
| 30 | factorGradientAdditions | 2C |
| 31 | factorGradientScalings | C |
| 32 | adapterOptimizerBatches | U |
| 33 | factorCoordinateUpdates | 4rU |
| 34 | factorUpdateProducts | 4rU |
| 35 | factorUpdateSubtractions | 4rU |
| 36 | finalDiagnosticBatches | 2: final PRE and final adapter |
| 37 | lossSampleEvaluations | N |
| 38 | lossComponentErrors | 2N |
| 39 | lossSquares | 2N |
| 40 | lossHalfDivisions | 2N |
| 41 | lossOutputSums | N |
| 42 | orderedLossAdditions | N |
| 43 | datasetMeanDivisions | 2S |

All root summaries are WORD roles EXCEPT integer VALUE selectors/counts: adapterTrainableParameters,structuralRankBound,rank,alpha,initialization,updates,fullFineTuneParameters,frozenBaseParameters,storedBaseAndFactors,fixedFeatures,outputsPerSample,trainSamples,validationSamples,preUpdates, all43 work fields, frames,tensorCount. Eta, scale, preEta, every loss and every copied weight retain WORD identity, including zero signs.

After these76 summaries, iterate actual trace.steps in saved order, then Object.entries(step.outputs) in insertion order. Each pair is copied exactly ONCE into root outputs as `<step.id>_<output.key>`. No step input is implicitly aliased. Distinct frames retaining the same value still have distinct aliases. The alias collision guard is an ordinary Error; aliases are never silently overwritten. All aliases inherit the WORD/VALUE role of their exact step output. Integer outputs are counts/selectors/flags; all actual arithmetic and copies, including identity and zero factor values, remain WORD. This rule fully expands the alias order from the trace key inventory above without a hidden whitelist.

## Full ordered texts inventory

Exactly38 keys,20 strings and18 arrays. Literal values are in the `texts` object in iv56.ts, source lines15..52 at completion. Bind the exact complete strings/array values from that object; the following ordered inventory names the roles and lists every array, rather than introducing a second prose authority. Only initializationPolicy is conditional on raw.initialization; both complete strings are authored in source. No generated proof verdict is a text field.

| order / key | type / value or required role |
| --- | --- |
| 1 trainingScope | string: fixed regression/PRE/frozen base/factors; no Transformer or historical checkpoint |
| 2 shapePolicy | string: all dimensions, column-vector multiplication, explicit batch transpose and AB distinction |
| 3 dataPolicy | string: exact authored grid, PRE and ADAPT targets, once-only features, held-out nontraining role |
| 4 preparationPolicy | string: actual PRE stages0,1,2 and two eta0.5 updates; readonly55 reuse |
| 5 initializationPolicy | string, conditional: identity rows/B+0 OR actual both-zero stalled branch |
| 6 materializationPolicy | string: ordered separate BA products/additions, post-contraction scaling and actual materialized readout |
| 7 objectivePolicy | string: errors/squares/halves/two-output sum/four-sample mean, independent datasets |
| 8 gradientPolicy | string: actual G_W plus G_A/G_B chain rule, same-old states and scale-after-contraction |
| 9 updatePolicy | string: all A then B proposals, one pair commit, final diagnostics and signed-zero eta operations |
| 10 rankPolicy | string: structural EXACT-REAL bound; rounded-entry rank not certified |
| 11 rankCounterexample | string: separate epsilon2^-27 rounded-rank and naive-determinant limit, not a trajectory point |
| 12 parameterPolicy | string: toy4r versusfull4, frozenbase4 and extra trace/gradient storage |
| 13 analyticalCounts | string: separate4096x4096/r8 trainable counts and ratio256; no measured savings |
| 14 scalePolicy | string: fixed-alpha rank confound, first step scale-squared and selected initial column |
| 15 evaluationPolicy | string: same two rays, real half-loss identity, independent RN means and no population claim |
| 16 numericPolicy | string: separate finite RN-even binary64 primitives, WORD copies/zero signs, display-only precision |
| 17 diagnosticPolicy | string: scoped prior V3, central/endpoint binding, flat A versus nonflat B, all exclusions |
| 18 computePolicy | string: exact source-work semantics, final diagnostics, scaleDivisions T+1, no time/bytes |
| 19 provenance | string: authored data, actual PRE2, exact copies/initializations/proposals; anchors never inputs |
| 20 rawFields | array: rank,alpha,initialization,updates,eta |
| 21 parameterKeys | array: W00,W01,W10,W11 |
| 22 cohortKeys | array: pre,adapt |
| 23 cohortLabels | array: Actual pretraining from zero; Adapter on the actual frozen PRE2 base |
| 24 taskKeys | array: PRE,ADAPT |
| 25 factorKeys | array: A,B |
| 26 initializationLabels | array: Identity rows in A; positive-zero B / Both factors positive zero: stalled (two full strings, slash is a separator here only) |
| 27 dataFields | array: x,phiPlus,phiMinus,preTarget0,preTarget1,adaptTarget0,adaptTarget1 |
| 28 sampleKeys | array: train0,train1,train2,train3,validation0,validation1,validation2,validation3 |
| 29 forwardFields | array: product00,product01,product10,product11,prediction0,prediction1 |
| 30 lossFields | array: target0,target1,error0,error1,square0,square1,half0,half1,sampleLoss |
| 31 datasetKeys | array: training,validation |
| 32 reductionFields | array: loss,oldSum,sum |
| 33 gradientRowFields | array: error,feature,contribution,oldSum,sum |
| 34 preUpdateFields | array: old,mathematical,effective,enabled,delta,proposed,committed |
| 35 contractionFields | array: product,oldSum,sum |
| 36 factorUpdateFields | array: old,gradient,delta,proposed,committed |
| 37 stageFields | array: trainHalfMSE,validationHalfMSE,diagnosticOnly,hasNextUpdate |
| 38 integerValuePolicy | string: all mask/Stats/Update and scalar WORD/VALUE roles |

## Source-derived exact counts — current scale-output revision

These are MANUAL static loop/key counts, not measured/generated records or passing tests. Four materialization frames include one scale OUTPUT on coordinate0. This intentional pre-adoption source refinement retains the actual once-per-evaluation division explicitly and adds ONE alias per adapter evaluation compared with the owner's earlier count. No frames or tensors were added. Earlier output formulas `891+36r+U(170+48r)` / default1145 / max1761 are superseded by the current actual source below; no downstream binding is assumed adopted.

- Readout:23 frames,10 tensors,154 scalar step outputs =48 forwards+56 losses+10 means+36 gradient+4 mask.
- evaluateLora:27+4r frames;21 tensors;167+32r scalar step outputs. Materialization contributes1+4(2r+3)=13+8r outputs; readout154; factor gradients24r. All return fields remain13 and nested readout8.
- loraSGD:4r+1 frames,2 tensors,16r step outputs (12r coordinate proposals+4r pair-commit copies).
- Application frames: `94+(U+1)(28+4r)+U(4r+1) = 122+4r+U(29+8r)`. Fixed94=setup1+data8+pre_initial1+PRE evaluations69+PRE Stats3+PRE updates10+adapt_initial1+finish1.
- Application tensors: `68+24U`. PRE including Data=39; adapter initial copies3; each stage22; each transition2; final adapter trajectories4. `39+3+22(U+1)+2U+4` is the unexpanded count.
- Summaries76; work43; texts38. Aliases: `816+36r+U(171+48r)`. Root outputs including summaries: `892+36r+U(171+48r)`.
- Alias derivation before expansion: setup12+data72+pre_initial4+PRE stage outputs474+PRE updates32+adapt_initial(4+4r)+adapter stages(U+1)(171+32r)+adapter updates16rU+finish47. Finish47=first4+work43. All aliases appear once in root order after summaries.

| rank | U | frames | tensors | aliases | total outputs |
| --- | --- | --- | --- | --- | --- |
| 1 | 0 | 126 | 68 | 852 | 928 |
| 1 | 1 (default) | 163 | 92 | 1071 | 1147 |
| 1 | 2 | 200 | 116 | 1290 | 1366 |
| 1 | 3 | 237 | 140 | 1509 | 1585 |
| 2 | 0 | 130 | 68 | 888 | 964 |
| 2 | 1 | 175 | 92 | 1155 | 1231 |
| 2 | 2 | 220 | 116 | 1422 | 1498 |
| 2 | 3 | 265 | 140 | 1689 | 1765 |

No alpha/initialization/eta branch changes these counts. No early return for U0 or eta0 skips stage0; only the requested U controls transitions. Both-zero factors still execute all primitives. Maximum current axis9 (LossField), maximum tensor80cells (GradientRows4x4x5), maximum frame265. Existing caps remain axis64/cells4096/trace512; no total tensor-count cap is added. No global output-count restriction is invented.

## Manual mathematical review and prior V3 boundary

PRE really starts W=+0 and performs its two accepted full updates; the independent expected matrices are0, (5/32)I, (295/1024)I. Actual final-PRE weights are copied, never replaced with these fractions. Initial ADAPT expected G_W is[-3645/16384,-5/32,5/32,-3645/16384]. Default initialized A=[1,0], B=[+0,+0] gives G_A=[+0,+0], G_B=[-3645/16384,5/32]; first simultaneous step gives B=[3645/32768,-5/64], unchanged A, and materialized W=[13085/32768,0,-5/64,295/1024]. These expectations agree by manual substitution in the two-term helper contractions.

The appended owner derivation was explicitly read after its update, not sampled from another writer's partial source. Its independent first losses are default TRAIN6955772525/34359738368 and validation6955772525/68719476736; rank2/alpha1 TRAIN60030737325/274877906944 and validation60030737325/549755813888. Rank2/alpha2 has c1/A=I and first weights matching the old55 full-fine first step, with TRAIN2892617325/17179869184. Rank1/alpha2 has W=[6005/8192,0,-5/16,295/1024] and first lossL0*73/128; it remains OUTSIDE zeroV3.

Default stage1 expected G_A=[-535669875/17179869184,+0], G_B=[-98415/524288,135/1024]. Both contractions use the old B=[3645/32768,-5/64] and old A=[1,0]. A second simultaneous step expects A0=1+535669875/34359738368, B0=215055/1048576, B1=-295/2048. No proposal can influence the other factor's gradient in this source. Later materializations still follow explicit RN; these hand anchors do not confer a later-stage finite-difference identity.

Both-zero factors give actual zero contractions while G_W remains nonzero, illustrating a stalled bilinear parameterization. The structural rank bound is only for exact-real cBA at stored factors. The separate epsilon2^-27 example has exact determinant of rounded entries -2^-54 and naive rounded determinant+0; source reports no determinant/rank number. Toy4r versusfull4 is truthful: r1 equal, r2 more, plus frozenbase4 retained. The analytical4096/r8 counts are explicitly separate from storage/time/quality evidence.

No V3 packet builder belongs here. Owner must bind the whole actual central record FIRST, copy its actual base/A/B/data and selected gradient, use fresh actual transferData(v3Data) as matching feature evidence, then evaluate both complete endpoints through this SAME evaluateLora with its13-field return, nested8-field readout and fresh v3Plus/v3Minus traces. Only initial stage0/init0/eta positive0.5/r1alpha1 orr2alpha1or2/h2^-12 qualify for the adopted prior zero budget after all record/metadata/word/FD obligations. Every A and B coordinate participates; A endpoints have distinct PARAMETER words but intentionally identical LOSS words when Bzero. Distinct losses are required only for the nonflat B branch. No widening to r1alpha2/bothzero/later stages/other eta; no final owner verdict is emitted by the model.

## Completed static handoff

SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED.
IMPLEMENTATION COMPLETE — UNVALIDATED — OWNER VALIDATION REQUIRED.

Actual completed files (exclusive owned scope):

- `/media/mario-geometry/WD_SN7100_NVMe/coding-projects/interactive-books-worktrees/book-iv-development/Interactive-Neural-Networks-Transformers-LLMs-Book/src/parts/p14/model/lora.ts`
- `/media/mario-geometry/WD_SN7100_NVMe/coding-projects/interactive-books-worktrees/book-iv-development/Interactive-Neural-Networks-Transformers-LLMs-Book/src/parts/p14/model/iv56.ts`
- `/media/mario-geometry/WD_SN7100_NVMe/coding-projects/interactive-books-worktrees/book-iv-development/Interactive-Neural-Networks-Transformers-LLMs-Book/documentation/parts/p14/B_AUTHOR_NOTES.md`

Owner fresh-worker continuation: independently review/adopt this CURRENT inventory before final UI, canonical/authority serialization or V3 binding. Fresh UI ownership starts only after this A lane is complete/CLOSED. Canonical project closure remains four files new lora_reference/iv56 plus readonly transfer_reference/iv55; independent closure remains four files new lora_authority/iv56_exact plus readonly transfer_authority/generic54 generalization_authority. This lane has not read other active writers' partial files, changed their code, authored their tests, or assumed their adoption. Parent reports its future test SOURCE is authored; this author has not read or executed it. No test entry point is created in this three-file lane.

Static source review covered raw/helper guard precedence, exact shapes and old-factor contraction order, materialization before readout, simultaneous commit, base-copy provenance, ordered roots/steps/tensors/texts/aliases, count derivations and scientific limits. No shared correction or unresolved architecture decision was found. Owner still owns final independent review, math adoption, integration and all validation; compilation and runtime behavior remain unverified.

Executed project imports/discovery/assertions/tests/numerical scratch/oracles/fixtures/TS/compiler/build/install/server/browser/a11y/offline/benchmark/profile/training:0. Python was used only as an explicitly permitted stdlib TEXT editor, with no project import, AST, arithmetic evaluation or assertion. Nested delegation/resume/spawn/app-thread messaging/sendback:0. Git mutations:0. Allowed bounded text reads and lightweight Git inspection only; no BooksI–III, old55/shared/kernel, UI, test, fixture, Python-project, ledger/registry or other source writes. No polling or idle wait.

Skipped: every runtime check under the human FluxGeo hold; all nonowned integration/UI/test/serialization writes. Risk: complete authored numerical/record source still requires owner adoption and later authorized type/runtime/parity validation. IV08/25 remain source-protected, not runtime-frozen.

NO-WRITE HANDOFF — STOP.
