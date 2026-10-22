# IV56 independent final numerical source review — E

2026-10-22. Exclusive write: this sidecar only. Signed authority: documentation/dispatch/p14b.md after actual55 checkpoint ae98fe87e747e39e136cc0d1d68dddd61ee4ec96; complete B_SPEC_PROPOSAL.md, closed 213-line B_FIRST_PREPARATION.md and B_OWNER_DERIVATION.md read. No author inventory has been read. This FIRST save records manual expectations before implementation comparison; it is not the final review verdict.

Scope: current complete src/parts/p14/model/{lora,iv56}.ts, parent-owned tests/unit/p14/{iv56-boundaries,lora-helpers,iv56}.test.ts and closed canonical FIRST mechanisms code/python/p14/{lora_reference,iv56}.py, with accepted old55 APIs read only as needed. No UI, independent D partial files or unadopted final public binding review. Owner integrates any fixes; this lane edits no implementation, test, fixture, registry, ledger or shared file.

## Independent manual FIRST expectations

The four training rays have feature-square mean H=(1+1/4)/4 I=5/16 I; the four held-out rays give (9/16+1/16)/4 I=5/32 I. Each sample loss sums two output half-squares and the mean divides by four samples, not eight outputs. PRE target is the two-feature vector itself. From W=0, G=(5/16)(W-I), eta=1/2, hence W_next=(27/32)W+5/32 I. The actual two transitions must give W1=5/32 I, G1=-135/512 I and W2=(160+135)/1024 I=295/1024 I, preserving all intermediate evaluations. This matrix is an expectation, never a permitted substitute for actual PRE.

With q=729/1024 and T=[[1,1/2],[-1/2,1]], E=W0-T=[[-q,-1/2],[1/2,-q]]. Thus G_W=(5/16)E=[[-3645/16384,-5/32],[5/32,-3645/16384]]. The initial objective is (5/32)(2q^2+1/2)=3967925/16777216. The held-out mean is mathematically half; both means must nevertheless be independently evaluated through their actual primitive reductions.

For c=alpha/r, dW=c(dB A+B dA), so G_A[k,i]=c sum_o B[o,k]G_W[o,i] and G_B[o,k]=c sum_i G_W[o,i]A[k,i]. Each contraction is two separately rounded products, increasing-index additions from +0, then one scaling. The materialized D=BA is a separate increasing-k reduction from +0, followed by delta=cD and W_eff=W0+delta. A factor-forward shortcut has different rounding semantics. Updates use both gradients from the same old A/B and publish both proposals together; base has no optimizer proposal.

At r1,alpha1,A=[1,0],B=0, G_A=+0 and G_B=[-3645/16384,5/32]. One eta=.5 transition gives B=[3645/32768,-5/64], A unchanged, W_eff=[13085/32768,0,-5/64,295/1024]. Column0 residual contracts by 27/32, column1 stays fixed; because their initial squared norms are equal, L1/L0=(1+(27/32)^2)/2=1753/2048. At the next diagnostic, G_W=[-98415/524288,-5/32,135/1024,-3645/16384]; G_A[0]=-(358722675+176947200)/17179869184=-535669875/17179869184, G_A[1]=(-18225+18225)/1048576=+0. G_B still selects the old first column. A second simultaneous transition would give A0=1+535669875/34359738368, B0=(116640+98415)/1048576=215055/1048576 and B1=-(160+135)/2048=-295/2048. Reusing newly proposed A for B would violate this anchor.

At r2,alpha2,A=I,B=0,c=1, the first effective update is -.5G_W, so W_eff=[13085/32768,5/64,-5/64,13085/32768], matching full fine-tuning's first transition. At r2,alpha1,c=.5, the effective first update is -.5c^2 G_W, one quarter as large, giving [41405/131072,5/256,-5/256,41405/131072] and residual multiplier123/128. At r1,alpha2,c=2, first W_eff=[6005/8192,0,-5/16,295/1024], column0 residual3/8 and L1/L0=73/128. This last anchor is outside the prior exact-FD scope. Both-zero factors must execute the actual contractions/updates, yield zero factor gradients despite nonzero G_W and stall; no special skipped evaluation is equivalent evidence.

Floating copies, constants, products, old/new partial sums, scale, eta and computed losses/gradients have WORD roles, including signed zero. Selectors/counts/indices are VALUE roles. In RN-even, +0+(-0)=+0; negative zero products can occur before that addition and must remain visible. With eta=-0 and initial positive A0, A1=+0, zero G_A yields eta*G_A=-0, old-(negative zero) keeps +0 at A1. For negative initial G_B0, eta*G_B0=+0 and B0 remains+0; positive G_B1 instead gives eta*G_B1=-0, also leaving B1+0. Raw eta must retain its negative-zero word even when committed factors coincide. Ambient negative-zero factor/base copies must not be sanitized.

Raw precedence: exact ordinary/null-prototype own-data descriptors, all five actual numeric finiteness checks in ordered raw fields, then rank/alpha/initialization/updates/eta policy. Pure-helper precedence: finite/domain rank first as dimension selector; all dependent array shapes/descriptors before any array numeric check; all array values plus alpha/eta finite before scalar policy. Ambient finite base/factors/gradients are unrestricted. For evaluation data, coherence follows the accepted old55 helper contract, not a producer-origin brand. Unknown observer/reflection/program failures must escape known-fault handling.

The structural statement is exact-real rank(cBA)<=r at saved factors. For epsilon=2^-27, A=[1,1+epsilon],B=A^T,c1, separately rounded D=[1,1+epsilon,1+epsilon,1+2epsilon]. The exact determinant of these stored words is -epsilon^2=-2^-54, while rounded off-diagonal multiplication loses epsilon^2 and a naive rounded determinant becomes+0. This separate ambient counterexample neither claims numeric rank1 for rounded entries nor describes a current trajectory point.

Prior V3 is restricted to initialization0/stage0/eta positive.5/h=2^-12 and r1alpha1 or r2alpha1/2; U may0..3. Every A/B coordinate participates. Perturbing A keeps Bzero, so endpoint parameter words differ but losses coincide; perturbing B changes one W entry by +/-ch, giving FD=cG_W at the selected coordinate with distinct losses. Features on2^-2, W on2^-13 and errors on2^-15 yield half-square grid2^-31, means2^-33, endpoint difference numerator<2^36; division by2h is exact power-of-two scaling. Full endpoint factor contractions on2^-31 with numerator<2^34 and c=1 or.5 are representable. This proves a scoped primitive exactness possibility, not an accepted packet: actual whole central record and complete endpoint helper/trace/copy WORD binding precede any zero verdict. Later/other states receive no zero-FD claim.

Trainables are 4r versus full4, with frozenbase4 retained: r1 equals full adaptation, r2 uses more. The separate analytical4096x4096/r8 example has full16777216/factors65536, ratio256, with no time/memory/quality measurement. Final steps/tensors/output aliases/texts/work/default/max counts will be independently enumerated from CURRENT source, including the owner's newly retained once-per-evaluation scale output, before reading A's full final inventory. No historical note/count is presumed current.

## Work remaining after FIRST save

Read complete current TS helpers/wrapper, accepted readonly55 dependencies, three completed parent test sources and canonical FIRST mechanisms. Derive actual inventory directly; read B_AUTHOR_NOTES only if complete final inventory is present, after that derivation. Record concrete defects or explicit static non-findings; do not diagnose signed pending public bindings as implemented defects.

Runtime/validation executions 0; nested delegation/resume/spawn/app-thread messages 0; Git mutations 0. Source review in progress; all executable checks remain UNRUN.

## Independent CURRENT source inventory — saved before author-note inventory

This recount is from the full 158-line lora.ts and 169-line iv56.ts read directly, including lora.ts:66's once-per-evaluation materialize_0.scale output. Historical line counts do not identify its presence. Set r=rank, U=updates, N=U+1 adapter evaluations and S=3+N=U+4 complete readout evaluations. Neither initialization, alpha nor eta changes these loops, including signed-zero eta and stalled factors.

Each readonly55 evaluateTransfer has 23 frames: 8 forward, 8 loss, 2 mean, 4 gradient and 1 mask. Their output entries are respectively48,56,10,36,4, totaling154. Each readout has ten tensors and258 stored cells. Each PRE stats frame adds4 outputs and its Stats tensor4 cells. Each actual PRE transition has four coordinate frames and one commit,16 output entries, one[4,7] Update tensor and28 cells. There are exactly three PRE evaluations and two PRE transitions.

Each evaluateLora has four materialization frames,23 readout frames and4r factor-gradient frames, totaling27+4r. Materialization outputs total4(2r+3)+1=13+8r: scale is first in coordinate0 ONLY, then product_k,sum_k pairs,product,delta,weight; other coordinates omit scale output. Each factor gradient outputs product0,sum0,product1,sum1,contraction,gradient: six entries per coordinate,24r total. Thus helper outputs total167+32r. The wrapper adds one stats frame and four outputs per adapter stage. Each loraSGD has4r coordinate frames plus one commit; coordinate outputs(delta,proposed,committed) total12r and commit outputs(A coordinates then B coordinates)4r, giving16r outputs and two update tensors.

| Actual retained item | Formula | Default r1,U1 | Maximum r2,U3 |
| --- | --- | --- | --- |
| Readout evaluations S | U+4 | 5 | 7 |
| Adapter evaluations N | U+1 | 2 | 4 |
| Frames | 94+N(28+4r)+U(4r+1)=122+4r+U(29+8r) | 163 | 265 |
| Tensors | 46+22N+2U=68+24U | 92 | 140 |
| All tensor cells, including masks/mixed selectors | 924+4r+N(284+48r)+20rU=1208+52r+U(284+68r) | 1612 | 2572 |
| Step-output aliases | 645+4r+N(171+32r)+16rU=816+36r+U(171+48r) | 1071 | 1689 |
| Nonalias root output fields | 31 named summaries+43 work+frames+tensorCount | 76 | 76 |
| ALL root output fields | 76+aliases | 1147 | 1765 |
| Text keys | 20 strings+18 arrays | 38 | 38 |
| Text array elements / all string leaves | 78 / 98 | 78 / 98 | 78 / 98 |

At U0: r1 has126 frames/68 tensors/852 aliases/928 root outputs/1260 cells; r2 has130/68/888/964/1312. At r1,U3:237 frames/140 tensors/1509 aliases/1585 outputs/2316 cells. Maximum tensor rank is4, maximum individual dimension9 (LossField), maximum individual cells80 (readout GradientRows), well below each existing local bound. There is no total tensor-count cap. Frames/tensorCount summaries are evaluated after finish is added; the alias pass adds each saved output once and rejects a name collision.

Fixed frame subtotal94 comprises setup1,data8,pre_initial1,three(23+1) PRE stages,two5-frame PRE transitions,adapt_initial1,finish1. Fixed alias subtotal645+4r comprises setup12,data72,pre_initial4,PRE474,PRE updates32,adapt_initial(4+4r),finish47. The finish47 is first four summaries plus all43 work fields. No tensor exists merely to store a trace frame: tensors and frames are separate evidence projections.

Ordered tensors, with variable prefixes s for a stage and u for a transition:

1. Data[8,7](Sample,DataField), pre_InitialWeights[2,2](Output,Feature).
2. For each PRE s=0..2, in order: Weights[2,2](Output,Feature); Predictions[8,2](Sample,Output); Forward[8,6](Sample,ForwardField); Loss[8,9](Sample,LossField); Reductions[2,4,3](Dataset,DatasetSample,ReductionField); Means[2](Dataset); GradientRows[4,4,5](Coordinate,TrainSample,GradientRowField); MathematicalGradient[2,2](Output,Feature); EffectiveGradient[2,2](Output,Feature); Mask[2,2](Output,Feature); Stats[4](StageField). Each of s0,s1 is immediately followed by pre_update_(s+1)_Update[4,7](Coordinate,UpdateField).
3. pre_StageMetrics[3,2](Stage,Dataset), pre_StageWeights[3,4](Stage,Coordinate), FrozenBase[2,2](Output,Feature), adapt_InitialA[r,2](Rank,Feature), adapt_InitialB[2,r](Output,Rank).
4. Each adapter s=0..U: Base[2,2](Output,Feature), A[r,2](Rank,Feature), B[2,r](Output,Rank), ProductRows[2,2,r,3](Output,Feature,Rank,ContractionField), Product[2,2](Output,Feature), Delta[2,2](Output,Feature), Weights[2,2](Output,Feature); all ten readout tensors in the same order/shape/axes above with nested _readout_ prefix; GradientRowsA[r,2,2,3](Rank,Feature,Output,ContractionField), GradientRowsB[2,r,2,3](Output,Rank,Feature,ContractionField), GradientA[r,2](Rank,Feature), GradientB[2,r](Output,Rank), Stats[4](StageField). If s<U immediately append adapt_update_(s+1)_UpdateA[r,2,5](Rank,Feature,FactorUpdateField) and UpdateB[2,r,5](Output,Rank,FactorUpdateField).
5. adapt_StageMetrics[N,2](Stage,Dataset), adapt_StageA[N,r,2](Stage,Rank,Feature), adapt_StageB[N,2,r](Stage,Output,Rank), adapt_StageWeights[N,4](Stage,Coordinate).

Every tensor's ordered seven fields are id,shape,axes,dtype,values,provenance,precision. All readout Mask tensors are int32/precision0, all others float64/precision8. In mixed floats, pre Update field3(enabled) is VALUE, Stats indices2,3 are VALUE; every other tensor value is WORD. There are S masks containing4S integer cells; mixed VALUE cells are8+2S, so total tensor VALUE cells are8+6S (38default/50max), with the remaining1574default/2522max cells WORD. Snapshot/tensor source copies numeric primitives directly and never JSON-roundtrips, preserving -0 through nested snapshots and all aliases; snapshot also detaches repeated references rather than preserving object identity.

Ordered root5 and known-fault3 agree with the signed contract. The thirteen helper fields are exactly base,A,B,rank,alpha,scale,product,delta,weights,readout,gradientA,gradientB,tensors. The nested accepted readout eight fields are weights,predictions,trainHalfMSE,validationHalfMSE,mathematicalGradient,effectiveGradient,mask,tensors. SGD returns exactly A,B,tensors. No extra public helper field or omitted readout tensor was found.

The31 leading nonalias summaries are, in order: adaptValidationLoss,adaptTrainLoss,adapterTrainableParameters,structuralRankBound; rank,alpha,initialization,updates,eta,scale; fullFineTuneParameters,frozenBaseParameters,storedBaseAndFactors; fixedFeatures,outputsPerSample,trainSamples,validationSamples,preUpdates,preEta; pretrainingTrainLoss,pretrainingValidationLoss; adaptInitialTrainLoss,adaptInitialValidationLoss; baseWeight0..3; adaptWeight0..3. Follow with the43 work fields below, then frames,tensorCount, then aliases in step order and each step's insertion order. Floating summary roles are eta,scale,preEta,all losses,all base/adapt weights. Every work/count/selector/rank/alpha field is VALUE. All arithmetic constants/initial accumulators, copied words and intermediate trace outputs remain WORD; trace indices/tasks/masks/diagnostic selectors are VALUE.

The38 ordered text keys are trainingScope,shapePolicy,dataPolicy,preparationPolicy,initializationPolicy,materializationPolicy,objectivePolicy,gradientPolicy,updatePolicy,rankPolicy,rankCounterexample,parameterPolicy,analyticalCounts,scalePolicy,evaluationPolicy,numericPolicy,diagnosticPolicy,computePolicy,provenance,rawFields,parameterKeys,cohortKeys,cohortLabels,taskKeys,factorKeys,initializationLabels,dataFields,sampleKeys,forwardFields,lossFields,datasetKeys,reductionFields,gradientRowFields,preUpdateFields,contractionFields,factorUpdateFields,stageFields,integerValuePolicy. Only initializationPolicy branches; other stored prose/array order is fixed. Current step labels/equations/explanations and tensor provenance are complete source literals, with19 narrative families: setup,data,pre_initial,readout forward/loss/mean/gradient/mask,pre stats/update/commit,adapt_initial,materialize,gradientA,gradientB,adapt stats/factor update/factor commit,finish. No final canonical/public text binding is reviewed or assumed from these observations.

### Independently counted ordered work fields

Default column is r1,U1; maximum column is r2,U3. These are source counts, not timings. Here gradientRowContributions counts four training ROW batches per evaluated state (a row contributes a four-coordinate vector); actual scalar error-feature products/additions are16S and have their separate fields. This distinction prevents confusing the two counters.

| Ordered field | Formula | Default | Maximum |
| --- | --- | --- | --- |
| featureMaps | 8 | 8 | 8 |
| featureNegations | 8 | 8 | 8 |
| featureMaxSelections | 16 | 16 | 16 |
| preTargetCopies | 16 | 16 | 16 |
| adaptTargetScalings | 16 | 16 | 16 |
| adaptTargetAdditions | 16 | 16 | 16 |
| preparedWeightCopies | 4 | 4 | 4 |
| pretrainingStages | 3 | 3 | 3 |
| adapterStages | N | 2 | 4 |
| stageCount | S | 5 | 7 |
| forwardSampleEvaluations | 8S | 40 | 56 |
| forwardProducts | 32S | 160 | 224 |
| forwardSums | 16S | 80 | 112 |
| readoutGradientBatches | S | 5 | 7 |
| readoutGradientContractions | 4S | 20 | 28 |
| gradientRowContributions | 4S row-vector contributions | 20 | 28 |
| readoutGradientProducts | 16S | 80 | 112 |
| readoutGradientAdditions | 16S | 80 | 112 |
| readoutGradientDivisions | 4S | 20 | 28 |
| preOptimizerBatches | 2 | 2 | 2 |
| preCoordinateUpdates | 8 | 8 | 8 |
| adapterEvaluations | N | 2 | 4 |
| scaleDivisions | 1+N | 3 | 5 |
| materializationProducts | 4rN | 8 | 32 |
| materializationAdditions | 4rN | 8 | 32 |
| materializationScalings | 4N | 8 | 16 |
| baseAdditions | 4N | 8 | 16 |
| factorGradientContractions | 4rN | 8 | 32 |
| factorGradientProducts | 8rN | 16 | 64 |
| factorGradientAdditions | 8rN | 16 | 64 |
| factorGradientScalings | 4rN | 8 | 32 |
| adapterOptimizerBatches | U | 1 | 3 |
| factorCoordinateUpdates | 4rU | 4 | 24 |
| factorUpdateProducts | 4rU | 4 | 24 |
| factorUpdateSubtractions | 4rU | 4 | 24 |
| finalDiagnosticBatches | 2 | 2 | 2 |
| lossSampleEvaluations | 8S | 40 | 56 |
| lossComponentErrors | 16S | 80 | 112 |
| lossSquares | 16S | 80 | 112 |
| lossHalfDivisions | 16S | 80 | 112 |
| lossOutputSums | 8S | 40 | 56 |
| orderedLossAdditions | 8S | 40 | 56 |
| datasetMeanDivisions | 2S | 10 | 14 |

As an independent arithmetic cross-check, each readout evaluates150 scalar arithmetic operations:48 forward,56 component/sample-loss,10 dataset reductions and36 gradient. Data preparation has40 (including8 unary negations), PRE proposals16, wrapper scale1; each adapter adds28r+9 beyond its readout; transitions add8rU. Total57+150S+N(28r+9)+8rU gives889default/1415max, excluding feature-max/mask selections, copies, guards, loop/index/control/bookkeeping arithmetic. This cross-check is not an extra public work field or a measurement.

## Current implementation/test/canonical FIRST comparison

Static source comparison so far: PRE is actually run from+0 for exactly two full-coordinate transitions, final evaluated weights copied to FrozenBase and each adapter Base/readout/trajectory; no whole55 extra adaptation/memorizer experiment is called. Current materialization/readout/gradient/update order matches the manual FIRST. No factor is published before both proposals complete; final gradients remain diagnostic. Both-zero uses the actual path. The actual readout and factor primitives are retained rather than replaced by a Gram formula, stored anchor or factor-forward shortcut.

Raw and helper dimension-selector precedence match the signed contract. Pure helpers capture all dependent array descriptors, then all numbers before alpha/eta policy. Ambient arbitrary finite factors/base/data/gradients are accepted with caller-owned coherence, while intermediate overflow is a known NONFINITE fault. Structural TransferTrace is trusted without a brand, and unknown reflection/observer errors propagate; deriveIV56 catches only NumericalFault. loraState captures nonenumerable own-data fields and null-prototype records while rejecting accessors, extras, exotic prototypes and coercion. VALUE controls may be represented as negative zero where their domain admits zero; their role remains VALUE. Floating eta keeps its word.

The three complete parent tests (61/116/90 lines as read) assert default/rank2/scale2/both-zero hand anchors, PRE provenance/copies, same-old second transition, raw all-finite versus helper rank-first precedence, ambient finite/overflow/signed-zero and unknown observer/reflection propagation. The rounded-rank test extracts exact integer determinant terms from ACTUAL returned product entries. The root test checks output alias WORD copies and tensor schema/bounds. There is no outdated formal fixed alias/frame/tensor count in these tests. These source assertions are UNRUN; no passing result is inferred. Final public/gradient packet source review is recorded separately below.

Closed canonical FIRST (209-line lora_reference.py and365-line iv56.py) independently implements the same arithmetic graph with NumPy storage only and explicit Python float operations. It reuses actual55 fixed_data/evaluate_transfer/transfer_sgd and never calls old55 whole mechanics_experiment or memorizer; PRE has three full stages/two transitions. Public13/root projections are explicitly pending owner adoption, not falsely advertised by its mechanism record. No defect is inferred from those signed stubs.

Canonical file-relative identity closure is iv56.py -> lora_reference.py -> iv55.py -> transfer_reference.py, exactly the two new/two readonly old files. Shared NumericalFault, fixed_data, evaluate_transfer,transfer_sgd and strict_json aliases resolve through that actual loaded55 module. Its guarded __main__ is inactive under file-relative import. Canonical explicit terminal checks are check_raw_guards,check_hand_anchors,check_helper_guards_and_words,check_same_old_factor_graph,check_controls_and_closure,check_cli_and_query_isolation, reached only by source_self_check. --self-check dispatch lies outside parse/query catches; ordinary callback queries call zero checks. Parser ValueError catch is confined to strict_json; semantic/query catches only known NumericalFault; unexpected semantic, parser/resource, assertion and serialization failures propagate. Normal standalone run/__main__/derive/public serialization remain a declared downstream binding obligation, not this completed FIRST's claimed surface.

## Explicit guard order / reason inventory

Raw loraState: (1) ordinary/null-prototype nonarray record, otherwise INVALID_INPUT "state must be a plain object."; (2) exact own string key set, otherwise "state must have exactly rank, alpha, initialization, updates, eta as own fields."; (3) capture descriptors in rank,alpha,initialization,updates,eta order, rejecting any missing/accessor field with "state.<key> must be an own data field, not an accessor."; (4) actual finite-number checks in those five fields, NONFINITE "<key> must be an actual finite number."; (5) rank then alpha policy, "<key> must be an integer 1 or 2."; (6) initialization numeric0/1; (7) updates integer0..3; (8) eta[0,2]. Steps5..8 are INVALID_INPUT. No raw domain can win against a later nonfinite raw number, but structure/descriptor faults intentionally precede all numbers.

Evaluation dimension rank: NONFINITE actual finite rank, then INVALID_INPUT rank1/2, before any shape. Shape/descriptor order is base4,A2r,B2r,data8 and data[0]..data[7] each7. For each array, ordinary array prototype check precedes exact own length; then reject extra/symbol keys; then capture all indexed own-data descriptors. Dense wrong length is SHAPE_MISMATCH "<label> requires exactly <length> entries."; ordinary-array, extra-key, hole/accessor failures are INVALID_INPUT. All these shapes/descriptors precede any entry-number check. Numeric order is base entries,A entries,B entries,all data row entries,then alpha; each NONFINITE "<label>[i] must be an actual finite number." (alpha's label is simply alpha). Alpha policy1/2 follows all of them; then the ASCII prefix policy. Thus alpha3 plus a NaN array returns NONFINITE, but rank3 plus malformed arrays returns rank INVALID_INPUT, and a later malformed shape outranks earlier NaN array entries. No learned-state bounds or hidden data-origin constraint are added.

SGD dimension rank precedes shapes A,B,gradientA,gradientB; all descriptors precede numeric checks in the same array order followed by eta. Eta policy[0,2] follows every finite-number check, then prefix. Supplied arbitrary finite gradients are permitted; coherent linkage is a caller precondition. This does not weaken accepted55 transferSGD's own effective/mask coherence checks, which remain in the actual PRE path.

Every actual new arithmetic result is checked by finite: LoRA scale, LoRA product term/sum, LoRA scaled product/effective weight, LoRA A gradient term/sum/gradient, LoRA B gradient term/sum/gradient, LoRA SGD delta/proposed. Overflow returns known NONFINITE "<label> must be finite.". Accepted55 readout arithmetic retains its own finite checks. Prefix/observer reflection failures outside these known faults escape rather than being fabricated as successful records. The canonical FIRST preserves the same numerical/domain ordering, with its independently named mechanism fault messages; matching final TS public reason projection is pending signed binding, not presumed already complete.

## Newly completed parent V3 packet/test sources

Read complete tests/unit/p14/iv56-gradient.ts (26 lines) and iv56-gradient.test.ts (25 lines) following the owner's explicit announcement that these sources were authored after pure-helper API adoption. No D partial authority/binder file was read.

The builder's insertion order is the exact signed15: stage,factor,coordinate,h,base,A,B,data,dataSteps,plus,minus,difference,denominator,central,gradient. base/A/B are detached copies of the selected actual central stage tensors; data is all8x7 entries copied from actual central Data. Both real evaluateLora calls consume that same base/data/rank/alpha; only the selected factor coordinate changes, by actual +/-h. Separate transferData(v3Data) supplies fresh feature trace evidence, rather than silently replacing central data. plus/minus each have exactly A,B,evaluation,steps, with fresh v3Plus/v3Minus traces and complete thirteen-field helper/nested eight-field readout/all tensors. No endpoint reinitialization or factor-forward replacement occurs.

The FD numerator uses actual plus/minus readout training means, denominator2*h and actual quotient; selected analytic gradient is copied from the actual central stage GradientA/B tensor. The builder itself makes no zero-budget claim and is a test-only helper over a supplied central record. The independent authority is responsible for validating that entire supplied central record before packet schema/copies, and then both full endpoint records before numeric claims. Its not-yet-adopted final implementation is outside this review; a future successful status string is not currently evidence of that implementation.

Test source declares all three signed(r,alpha) cohorts,each U0..3,each factor and all2r coordinates:12 test cases enclosing80 packets (16r1/64r2),160 actual endpoint calls when eventually executed. All A parameter endpoints differ from center and each other despite equal objective WORDs; B endpoints have distinct objective values. The independent --gradient call receives the actual supplied state,record,packet through the existing signed-zero-preserving transport; it expects verified-gradient/complete-central-and-endpoint-records BEFORE asserting central-gradient zero, WORD identity and report truncation/rounding/residual0. The transport emits -0.0 rather than losing zero signs through ordinary JSON.stringify; no JSON clone is used for the packet.

Each endpoint has its own27+4r-frame evaluation trace (31r1/35r2),21 tensors and complete nested readout. Its data trace has8 separate frames. These independent packet traces are never concatenated into the application's512-frame timeline. No exact verdict is extended to r1alpha2,both-zero,eta other than positive.5 or later stages. Mutation/rejection hooks and complete public/endpoint authority binding remain owner/downstream integration obligations; no finding is invented from their signed pending status.

## Final bounded E disposition and owner handoff

SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED.
IMPLEMENTATION COMPLETE — UNVALIDATED — OWNER VALIDATION REQUIRED.

This bounded review found no concrete corrective source defect in the complete current pure model/wrapper, the five completed parent test-support/test files, or the closed canonical FIRST numerical/CLI/check mechanisms. That is a static finding, not a claim that imports,typecheck,tests,oracles,fixtures or builds work. The source-derived inventory above includes the NEW materialize_0.scale output; any count from the earlier helper without that output is superseded by exactly N aliases/root outputs, with no frame/tensor change.

Author-note boundary: B_AUTHOR_NOTES.md was NOT read because A was explicitly still finishing its full final inventory and no closed final-note handoff was supplied during this bounded review. Own complete source counts were saved first. The older IV55 A_AUTHOR_NOTES.md was not substituted for the IV56 author's note. Owner must reconcile the saved independent inventory with A's completed note before adoption, then dispatch fresh final public binder work. This report does not adopt an active writer's partial note, poll for completion, or imply completed canonical/authority/public/V3 binding review.

Remaining owner sequence: reconcile A/E current inventory and any final source edits; adopt exact ordered prose/schema/roles/aliases/counts; finish canonical and independent public serialization/whole-central/full-endpoint/mutation-hook bindings with fresh workers; integrate source-only chapter/UI/registry/tests under the signed ownership map; obtain the explicit future human execution clearance before any validation. If the model changes after this reviewed source, affected counts and evidence require a fresh bounded review. No shared fix or architecture expansion is requested by E.

Future validation source entry points, all UNRUN: tests/unit/p14/{iv56-boundaries,lora-helpers,iv56,iv56-gradient}.test.ts; test-only packet builder tests/unit/p14/iv56-gradient.ts; canonical iv56.py:source_self_check and its six explicit terminal checks, with public CLI launch only after final binding; owner-finished independent iv56_exact.py --verify/--gradient/checks once its actual binding is separately reviewed. The mathematical caveats remain scoped prior-FD exactness, same-ray regression validation, structural exact-real rank versus rounded entries, and4r-versus4 toy counts. These are declared model limits, not runtime measurements.

Only changed path (absolute): /media/mario-geometry/WD_SN7100_NVMe/coding-projects/interactive-books-worktrees/book-iv-development/Interactive-Neural-Networks-Transformers-LLMs-Book/documentation/parts/p14/B_E_NUMERICAL_REVIEW.md.
No implementation/test/oracle/fixture/UI/shared/ledger/Git edits, no architecture/adoption decisions, and no BooksI–III or IV08/25 source changes. Accepted-source progress remains55/66 chapters,275 corrective exercises,13/15 whole Parts; this sidecar advances no acceptance ledger. Runtime/validation executions0; authored-import/discovery/assertion/test/numerical-scratch executions0; nested delegation/resume/spawn/app-thread messaging0; Git operations/mutations0.

NO-WRITE HANDOFF — STOP. Exclusive E work is saved and closed. Owner retains all subsequent adoption,fix,integration,source checkpoint and future validation responsibility.
