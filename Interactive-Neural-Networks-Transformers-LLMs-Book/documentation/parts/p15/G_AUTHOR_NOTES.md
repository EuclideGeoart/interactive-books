# IV-65 A — numerical FIRST and actual source inventory

## FIRST saved before any IV-65 producer, canonical or oracle reads

This FIRST uses only the signed SIX-item owner contract. The independent four-item worksheet is a different experiment: its 15/64 is never this experiment's gold. Inputs are p0..p5,tau,m,blend, default (.75,.25,.75,.25,.5,.5,.5,0,0), labels (1,0,0,1,1,0). For id<m compute separately delta=labelOperand-base, taint=blend*delta, effective=base+taint. Otherwise copy the base word and record that the exposed branch did not run. In particular blend=0 does not bypass those three operations on exposed rows; -0 may change sign there.

Actual intended scalar calculation: capture all six effective probabilities once, then decisions using >=tau, correctness, residual=effective-labelOperand, square=residual*residual, and absolute residual. Nonzero residual with zero rounded square is retained as underflow evidence. FULL and CLEAN visit original IDs ascending, fresh +0 squared-error folds, and independent counts. Individual denominator-zero metrics are omitted with saved reasons. Both bins use fresh +0 probability and floating-label sums; calculate means, signed gap, absolute gap, binN/cohortN, then weight*absoluteGap separately, and fold occupied contributions in low/high order. Save contribution-underflow flags and maximum absolute gap. Each deletion uses a fresh +0 fold of retained squares, never rounded-total subtraction; endpoints copy saved omission scores with strict improvements preserving first original ID on ties.

Manual default: decisions (1,0,1,0,1,1), correctness (1,1,0,0,1,0), residuals (-1/4,1/4,3/4,-3/4,-1/2,1/2), squares (1/16,1/16,9/16,9/16,1/4,1/4). SSE successive sums are 1/16,1/8,11/16,5/4,3/2,7/4; TP2,FN1,FP2,TN1. Real ratios: accuracy1/2,Brier7/24,precision1/2,recall2/3. Low IDs1,3 have sumP1/2,sumY1,n2,means1/4 and1/2,gap-1/4,weight2/6. High IDs0,2,4,5 have sumP5/2,sumY2,n4,means5/8 and1/2,gap1/8,weight4/6. Real aggregate1/6 does not replace the separately rounded weight/product/fold computation.

Default fresh deletion SSEs for omitted IDs0..5 are (27/16,27/16,19/16,19/16,3/2,3/2), correct counts (2,2,3,3,2,3), denominator5. Accuracy min2/5 firstID0,max3/5 firstID2; Brier min19/80 firstID2,max27/80 firstID0. These are exact real anchors, not machine word fixtures.

Manual intervention m4,blend1 gives effective (1,0,0,1,.5,.5), correct5,SSE1/2, full accuracy5/6,Brier1/12; clean IDs4,5 accuracy1/2,Brier1/4. Full deletion accuracy[4/5,1],Brier[1/20,1/10]; clean deletion accuracy[0,1],Brier[1/4,1/4]. m5 with default blend gives clean ID5 only: accuracy0,Brier1/4,precision0,recall/deletions absent. m6,blend1 leaves no clean members. No missing metric is represented by NaN, null or a fake score zero.

Scope reaches only model/evaluation.ts, model/iv65.ts and this note. Shared decoder/numerics/state are read-only support; lead owns callers/UI/registration/tests and public adoption. Numerical FIRST precedes their source inspection and any public schema matching. Source64/66,320 exercises,14 whole Parts,runtime0 are supplied baselines, unchanged by this packet's bookkeeping. All checks UNRUN. Zero nested agents. No IV-66 application or acceptance increment.

The final actual signatures, ordered keys, frames, metadata, omissions, classes, bounds and closure will be appended only after the actual sources are saved. Owner adoption is separate.

## Actual SOURCE inventory — published before public matching or owner adoption

The two new source files have now been saved and read back as plaintext. This appendix describes those actual sources, not a guessed canonical/oracle interface. FIRST above is retained in place and chronology is unchanged. No IV65 canonical, independent authority, fixture or other producer implementation was read. The signed six-item derivation controls; earlier unsigned preparation and the closed four-item paper supply context only.

Literal source-prose authority: every frame label/equation/explanation, tensor provenance and text string/template is the exact literal in the saved `src/parts/p15/model/evaluation.ts` or `src/parts/p15/model/iv65.ts` at its corresponding `trace.add`, `tensor`/`integers`, or `texts` construction. Preserve those literal English strings, punctuation, whitespace inside strings, capitalization and template substitutions under later matching. The ordered schema below is exhaustive; it does not authorize replacing literal source prose with semantically similar summaries. Shared factory/fault/snapshot literal authority is the unchanged `src/parts/p15/model/decoder.ts`, `src/platform/numerics.ts`, `src/platform/trace.ts`. These exact source bodies, together with this inventory, must be read and explicitly adopted by the lead before B/D bind public metadata. This note is not that adoption.

### Declaring signatures, classes, closure and capture

- `evaluation.ts`: exported `reliabilityState(value: unknown): ReliabilityState` /1; exported `evaluateReliability(value: unknown, trace: DecoderTrace, prefix: string): ReliabilityEvaluation` /3. Export `reliabilityTrace` is EXACTLY `decoderTrace` from `./decoder`, declared there /0, through a direct export alias, without wrapper/reimplementation.
- Internal named functions: `invalid(reason: string): never` /1; `integers(id: string, shape: number[], axes: string[], values: number[], provenance: string): TensorRecord` /5; local `titleKey(key: string)` /1 inside each cohort. `titleKey` changes key spelling only. There are no new named checks, self-checks, hooks, loaders or verification functions.
- `iv65.ts`: frozen exported `DEFAULT_IV65` in exact raw9 order, values `(0.75,0.25,0.75,0.25,0.5,0.5,0.5,0,0)`; exported `deriveIV65(value: unknown): TextResult` /1. No CLI, class, singleton evaluator, native witness, cache or registry is added.
- New interfaces only: `ReliabilityState` has ordered p0,p1,p2,p3,p4,p5,tau,m,blend; `ReliabilityEvaluation` has state,summary,tensors,texts. Private `Row` has id,label,labelOperand,baseP,exposed,effectiveP,prediction,correct,residual,square,absoluteResidual,squareUnderflow,bin. No interface object is an extra public numerical root.
- Actual helper return root4 is ordered `{state,summary,tensors,texts}`. Actual chapter defined root5 is ordered `{status,outputs,steps,tensors,texts}`, status literal `defined`. Known-fault root3 is ordered `{status,code,reason}`, status literal `unavailable`. Frames are ordered `{id,label,equation,explanation,inputs,outputs}`; no optional state property is supplied. Tensor fields retain house order `{id,shape,axes,dtype,values,provenance,precision}`. Factory object is house `{outputs,steps,add}`, with declaring `decoderTrace.add(id,label,equation,explanation,inputs,values)` /6; its own alias map is not an additional returned root.
- Invoked project-function closure: the two new files, `decoder.ts` only for `decoderTrace`/its local `numeric`/`invalid`, `platform/numerics.ts` for `finite`, `tensor`/`requireDense` and `NumericalFault`, and `platform/trace.ts` for recursive `snapshot`. These are five function-declaring project files in this call graph, not a claim that decoder's static module-import graph contains only five files. Its existing attention/norm/FFN imports remain unchanged and their computations are never called by this evaluator. `TextResult` and `DecoderTrace` imports used as types are erased; no text evaluator is called. New source adds no dependency, import loader or cache policy. Existing ES-module caching remains host behavior, unexamined at runtime.
- Declaring support arities: `NumericalFault(code,message)` /2; `finite(value,label)` /2; `tensor(id,shape,axes,values,provenance)` /5; private `requireDense(values,label)` /2; `snapshot(value,ancestors=new Set())` has one required argument and one defaulted argument (JavaScript function length1); decoder private `numeric(value,label)` /2 and `invalid(reason)` /1. No new fault class. Known production fault class is the existing `NumericalFault`; duplicate root aliases throw ordinary `Error`. Unexpected errors, including proxy/programmer/resource faults, propagate by identity instead of becoming a successful score.
- Cache/closure claim is source-only. No import, module enumeration, dependency execution, AST, parser or counter was run.

### Guard precedence and literal fault boundaries

`reliabilityState`: (1) nonnull object, nonarray, prototype exactly ordinary or null; otherwise INVALID_INPUT `state must be a plain object.` (2) Reflect.ownKeys exactly nine expected names, no symbols/extras/missing; otherwise INVALID_INPUT `state must have exactly p0, p1, p2, p3, p4, p5, tau, m, blend as own fields.` (3) acquire all nine descriptors in raw order before inspecting any. (4) inspect every descriptor in raw order for own data value; first failure INVALID_INPUT `state.${field} must be an own data field, not an accessor.` (5) inspect all actual finite numbers in raw order before any domain, first failure NONFINITE `state.${field} must be an actual finite number.` (6) raw-order domains, probabilities/tau/blend [0,1] including -0, m integer [0,6]; first failure INVALID_INPUT `${field} must be between 0 and 1.` or `m must be an integer from 0 to 6.` (7) normalize only m's VALUE zero to +0 and snapshot. No getter is invoked to obtain a scalar. Structural reflection on hostile proxies is not authenticated.

`evaluateReliability` always completes that state guard first, then prefix LAST: actual string, starts ASCII letter, only ASCII letters/digits/underscore; otherwise INVALID_INPUT `prefix must start with an ASCII letter and contain only ASCII letters, digits or underscores.` No prefix frame is emitted before guards succeed. `deriveIV65` guards original raw input before setup; helper rechecks the detached raw state without revisiting original getters. Every field, including inactive blend and all six edited forecasts, is guarded at m0/m6.

Finite arithmetic uses existing `finite`, NONFINITE `${label} must be finite.` Literal labels in operation order are: exposure delta, exposure taint, effective probability (exposed only); row residual, row squared error, absolute residual; cohort SSE per retained row; accuracy, Brier, precision, recall only if their denominators exist; bin probability sum then bin label sum per bin member; bin mean probability, bin observed fraction, bin signed gap, bin absolute gap, bin weight, bin contribution, calibration fold for occupied bins; deletion SSE per retained omission member, deletion accuracy, deletion Brier per omission. Repetition follows the exact loops below. No arithmetic failure is repaired or clamped.

The unchanged factory rejects empty/duplicate IDs BEFORE capturing finite input then output operands, then enforces at most512 frames AFTER operand capture; INVALID_INPUT `Trace IDs must be nonempty and unique.`, NONFINITE `${id}.inputs.${key} must be an actual finite number.` / `${id}.outputs.${key} must be an actual finite number.`, UNSUPPORTED_SIZE `At most 512 operations are supported.` Frames are detached through snapshot and each output alias copies its captured frame word. The unchanged tensor guard enforces dense finite shape/data, rank1..4, dimension1..64, max4096. The wrapper alias collision throws `Error('IV65 output aliases must be unique.')` and propagates. Snapshot's existing errors propagate except an existing NumericalFault is caught at the chapter boundary. No generic `unavailable(error)` fallback swallows unknown failures.

Direct explicit-check graph: EMPTY. No production call triggers a test, self-check, assertion, reference, oracle, import probe, numerical diagnostic or generated fixture. Production guard/capture graph is `deriveIV65 -> reliabilityState; reliabilityTrace(=decoderTrace); add(setup); evaluateReliability -> reliabilityState -> snapshot; prefix guard; finite/scalar loops; add -> numeric -> snapshot; tensor -> requireDense/finite; helper snapshot; add(finish); alias collision guard; final snapshot`. `reliabilityState` and `evaluateReliability` can also be called directly with their same active production guards. No -O convention is relevant to these TypeScript files; no Python file was changed.

### Complete ordered frames and numeric keys

Notation is literal substitution, not optional reordering: `P` is the actual ASCII prefix; wrapper uses `P=reliability`. `C` visits `full`, then `clean`; `S=P_C`; item, bin-member, omitted-item and retained-item loops all visit ascending ORIGINAL ID, not compressed position. `B=S_bin0`, then `S_bin1`. The wrapper prepends setup and appends finish; helper direct call omits only those two wrapper frames. All other frames are actual helper frames. Within each frame inputs and outputs use these exact key orders.

| Frame ID, emission order | Inputs in order | Outputs in order |
|---|---|---|
| `setup` | p0,p1,p2,p3,p4,p5,tau,m,blend | p0,p1,p2,p3,p4,p5,tau,m,blend,itemCount,rawInputCount,binCount |
| `P_raw` | p0,p1,p2,p3,p4,p5,tau,m,blend | p0,p1,p2,p3,p4,p5,tau,m,blend |
| For id0..5: `P_exposure_id` ONLY id<m, otherwise `P_copy_id` | exposed: id,labelOperand,baseP,blend; copy: id,baseP | exposed: delta,taint,effectiveP; copy: effectiveP |
| Immediately after that item's exposure/copy: `P_row_id` | id,label,labelOperand,effectiveP,tau | prediction,correct,residual,square,absoluteResidual,squareUnderflow,bin |
| `S_start` | firstId,sourceCount | n,correct,TP,FN,FP,TN,SSE,maxAbsoluteResidual,squareUnderflowCount,calibrationSum,maxAbsoluteBinGap,contributionUnderflowCount |
| `S_fold_id`, retained IDs ascending | id,label,prediction,rowCorrect,square,absoluteResidual,squareUnderflow,previousN,previousCorrect,previousTP,previousFN,previousFP,previousTN,previousSSE,previousMaxAbsoluteResidual,previousSquareUnderflowCount | n,correct,TP,FN,FP,TN,SSE,maxAbsoluteResidual,squareUnderflowCount |
| `S_metrics` | n,correct,TP,FN,FP,TN,SSE | predictedPositive,actualPositive; then accuracy,brier ONLY n>0; then precision ONLY predictedPositive>0; then recall ONLY actualPositive>0 |
| For each bin: `B_start` | bin,lower,upper,upperInclusive | n,sumP,sumY |
| `B_fold_id`, this bin's retained IDs ascending | id,previousN,previousSumP,effectiveP,previousSumY,labelOperand | n,sumP,sumY |
| `B_finish` occupied | binN,cohortN,sumP,sumY,previousAggregate,previousMaxAbsoluteBinGap,previousContributionUnderflowCount | meanP,observedFraction,signedGap,absoluteGap,weight,contribution,contributionUnderflow,aggregate,maxAbsoluteBinGap,contributionUnderflowCount |
| `B_finish` empty, same position | binN,cohortN,sumP,sumY | n,sumP,sumY; NO mean/gap/weight/product/fold outputs |
| After both bins: `S_calibration` | n,aggregate,maxAbsoluteBinGap,contributionUnderflowCount | n>0: calibrationGap,maxAbsoluteBinGap,contributionUnderflowCount; n0: contributionUnderflowCount ONLY |
| n>=2, for each omitted ID: `S_loo_omitted_fold_id` for each other member | omittedId,id,previousN,previousCorrect,previousSSE,rowCorrect,square | n,correct,SSE |
| `S_loo_omitted_metrics` | omittedId,n,correct,SSE | accuracy,brier |
| `S_loo_omitted_select`, first omission | omittedId,accuracy,brier | accuracyMin,accuracyMax,brierMin,brierMax,accuracyMinId,accuracyMaxId,brierMinId,brierMaxId |
| `S_loo_omitted_select`, every later omission | omittedId,accuracy,brier,accuracyMin,accuracyMax,brierMin,brierMax,accuracyMinId,accuracyMaxId,brierMinId,brierMaxId (the eight trailing cells are PREVIOUS values/IDs) | accuracyMin,accuracyMax,brierMin,brierMax,accuracyMinId,accuracyMaxId,brierMinId,brierMaxId (updated values/IDs) |
| n0/n1 ONLY: `S_looUnavailable`, replaces entire omission loop | n | omissionCount |
| `finish` | complete helper summary order below | complete wrapper summary order below |

Full cohort frames complete before any clean cohort frame. Within each cohort, ALL scoring folds precede metrics; bin0 completes before bin1; calibration precedes the entire deletion loop. There is no endpoint recomputation frame or hidden range fold. The first deletion selection has no fictitious previous endpoint fields. Each later selection inputs the ACTUAL previous four endpoint words and IDs, even when a tie keeps them unchanged. Every omission has freshly initialized retainedN0,retainedCorrect0,retainedSSE+0; its first fold saves those actual initializers.

WORD exceptions are explicit rather than inferred from dtype: n/count/firstId/sourceCount/id/omittedId/bin/upperInclusive/label/prediction/rowCorrect/correct/TP/FN/FP/TN/exposed/squareUnderflow/contributionUnderflow/*UnderflowCount/previous discrete counterparts/omissionCount/endpoint IDs/setup counts/frames/tensorCount/m are VALUE. All other frame numeric cells are WORD: base/effective probabilities, tau/blend, labelOperand, raw probabilities, lower/upper bin boundaries, residual/square/absolute/maxima/SSE, previous floating folds, means, gaps, weights, contributions, accuracy/Brier/precision/recall/endpoints and all copies. Row bin comparison constant0.5 is the literal half in the equation and bin boundary capture, not a new native or hidden model parameter. No fake zero taint appears for a copied row.

Frame literal-prose selectors are exhaustive: setup is `Set up six disclosed rubric forecasts`; P_raw `Capture the complete evaluation state`; exposed `Expose answer-key blend for item ${id}`; copy `Copy unexposed forecast for item ${id}`; row `Score saved forecast for item ${id}`. Title is exactly `Full cohort` or `Clean cohort`. Cohort labels are `${title}: fresh accumulators`, `${title}: retain item ${row.id}`, `${title}: available score divisions`; bin labels `${title}: initialize probability bin ${bin}`, `${title}: bin ${bin} retains item ${row.id}`, `${title}: score occupied bin ${bin}` / `${title}: empty bin ${bin}`; calibration `${title}: saved calibration evidence`; deletion `${title}: omit ${omitted.id}, retain ${row.id}`, `${title}: scores omitting ${omitted.id}`, `${title}: compare omission ${omitted.id} endpoints`, or `${title}: deletion distribution unavailable`. Finish is `Report the whole saved evaluation and its evidence limits`. Exact equations/explanations are the adjacent literal arguments in the saved actual source, never rewritten from these labels.

### Summary order, aliases and omissions

Helper summary visits full then clean. For each cohort C, exact insertion order is:

1. Always `CCount,CCorrect,CTP,CFN,CFP,CTN,CPredictedPositive,CActualPositive,CSSE,CMaxAbsoluteResidual,CSquareUnderflowCount,CContributionUnderflowCount`.
2. `CAccuracy,CBrier` only n>0, then `CPrecision` only predictedPositive>0, then `CRecall` only actualPositive>0.
3. `CCalibrationGap,CMaxAbsoluteBinGap` only n>0.
4. `CAccuracyMin,CAccuracyMax,CBrierMin,CBrierMax,CAccuracyMinId,CAccuracyMaxId,CBrierMinId,CBrierMaxId` only n>=2.

For example `CSSE` means literal `fullSSE` or `cleanSSE`; `CAccuracyMinId` means `fullAccuracyMinId` or `cleanAccuracyMinId`. There is no field called C itself, no nested cohort public object, and no alternate Brier casing. The summary's SSE/maxAbsoluteResidual fields are WORD accumulators even for n0 (the literal initialized +0, explicitly not means). MaxAbsoluteBinGap is absent as a reported metric when n0 although its initialized accumulator is retained in start/calibration INPUT evidence. All other always summary cells are VALUE.

Wrapper summary order: take present `fullAccuracy,fullBrier,cleanAccuracy,cleanBrier` FIRST in that order, then helper summary keys in their original order skipping those already inserted; append `frames,tensorCount`. No undefined property is inserted if clean empty. `finish.inputs` uses helper order, `finish.outputs` uses this wrapper order. Root outputs start with the complete wrapper summary, then for every step in saved order and every output key in its saved insertion order append `${step.id}_${key}`. Every alias copies the captured numeric word and inherits its WORD/VALUE role. Factory's own outputs map follows the same alias convention. No frame inputs are aliased. No alias is emitted for an omitted result. Alias collisions propagate Error. There are no hidden native/clock/gradient/V3 fields.

Undefined branches preserve available evidence. Empty clean n0 retains actual counts/SSE/max-absolute-residual initializer and both empty-bin counts/sums, but omits accuracy/Brier/precision/recall/calibration/max-bin-gap/LOO metrics and associated tensors/aliases. Singleton clean keeps its available row/loss/decision and any defined precision/recall; LOO distribution/endpoints are absent. Empty bins keep count/sum initializer copies, omit every member/metric tensor, and execute no contribution or aggregate addition. Empty membership text arrays are allowed plain evidence, not empty tensors. All reasons below are saved root texts and independent of cursor.

### Complete ordered tensors, shapes, axes and provenance authority

Notation P,C,S,B as above. Each tensor uses exact house field order. `F` means float64 precision8; `I` means int32 precision0. Except `P_Raw[7]` (m VALUE), every F cell is WORD, including floating label operands, signs of zero and all copied endpoints. Every I cell is VALUE. No scalar shape[] or zero-sized axis is used. Tensor order follows this table, full cohort then clean, with each conditional omission removing that entire entry and no padding.

| ID | Shape; axes | Type | Values in order / exact source provenance selector |
|---|---|---|---|
| `P_Raw` | [9]; RawField | F | raw9; `Captured raw9 in declared order; m is VALUE, all other cells WORD.` |
| `P_Labels` | [6]; Item | I | [1,0,0,1,1,0]; `Fixed disclosed rubric labels in original ID order0..5.` |
| `P_Rows` | [6,7]; Item,RowWordField | F | baseP,labelOperand,effectiveP,tau,residual,square,absoluteResidual per item; `Actual saved baseP,labelOperand,effectiveP,tau,residual,square,absoluteResidual words per original item.` |
| `P_RowDecisions` | [6,7]; Item,RowDecisionField | I | id,label,exposed,prediction,correct,squareUnderflow,bin; `Actual id,label,exposed,prediction,correct,squareUnderflow,bin VALUE fields per original item.` |
| `P_Exposure`, m>0 ONLY | [m,4]; ExposedItem,ExposureField | F | labelOperand,delta,taint,effectiveP for exposed original IDs0..m-1; `Actually executed labelOperand,delta,taint,effectiveP words for exposed IDs0..m-1 only.` |
| `S_MemberIds`, n>0 ONLY | [n]; CohortItem | I | original retained IDs; `Retained original IDs in ascending order; full0..5 or clean m..5.` |
| `S_Counts` | [10]; CountField | I | n,correct,TP,FN,FP,TN,predictedPositive,actualPositive,squareUnderflowCount,contributionUnderflowCount; `Actual n,correct,TP,FN,FP,TN,predictedPositive,actualPositive,squareUnderflowCount,contributionUnderflowCount VALUE fields.` |
| `S_Statistics` | [2]; StatisticField | F | SSE,maxAbsoluteResidual; `Actual ordered SSE and maxAbsoluteResidual accumulator words; empty-cohort values are literal +0 initializers, not means.` |
| `S_accuracy`, `S_brier` n>0; `S_precision` predictedPositive>0; `S_recall` actualPositive>0, in that order | each [1]; Metric | F | actual respective division; literal template `Actual saved ${key} division word; this tensor exists only with a positive denominator.` with lowercase key accuracy,brier,precision,recall |
| For bin0 then bin1: `B_Count` | [1]; Count | I | binN; `Actual retained bin count, including a real empty-bin zero.` |
| `B_Sums` | [2]; BinSumField | F | sumP,sumY; `Fresh ascending-ID +0 sumP,sumY; empty-bin sums retain their actual +0 initializers.` |
| `B_MemberIds`, binN>0 ONLY | [binN]; BinItem | I | original retained IDs; `Retained original IDs in this occupied bin, ascending.` |
| `B_Metrics`, binN>0 ONLY | [6]; BinMetricField | F | meanP,observedFraction,signedGap,absoluteGap,weight,contribution; `Actual meanP,observedFraction,signedGap,absoluteGap,weight,contribution words; no algebraic reassociation.` |
| After both bins: `S_Calibration`, n>0 ONLY | [2]; CalibrationField | F | calibrationGap,maxAbsoluteBinGap; `Actual final occupied-bin contribution fold and maximum absolute gap words; no empty-cohort placeholder.` |
| `S_OmissionIds`, n>=2 ONLY | [n]; Omission | I | omitted original IDs; `All omitted original IDs in ascending order.` |
| `S_LooScores`, n>=2 ONLY | [n,3]; Omission,LooScoreField | F | retained SSE,accuracy,brier; `Actual fresh retained SSE,accuracy,brier words for each omission, in omission-ID order.` |
| `S_LooCounts`, n>=2 ONLY | [n,2]; Omission,LooCountField | I | retained n,correct; `Actual retained n,correct integer folds for every omission.` |
| `S_Endpoints`, n>=2 ONLY | [4]; Endpoint | F | accuracyMin,accuracyMax,brierMin,brierMax; `Copied actual accuracyMin,accuracyMax,brierMin,brierMax words; descriptive deletion sensitivity only.` |
| `S_EndpointIds`, n>=2 ONLY | [4]; Endpoint | I | their original omission IDs in identical endpoint order; `First original omission ID attaining each accuracyMin,accuracyMax,brierMin,brierMax endpoint.` |

The per-row exposure arithmetic and full cohort/bin/LOO partials are saved in the complete ordered frames even where no redundant tensor repeats every intermediate. No trace list is truncated. No P_Exposure exists at m0; no unexposed delta/taint filler; no LOO tensor at n0/n1. Neither matrices nor source data in other chapters are altered.

### Complete ordered texts and literal availability prose

Helper texts initial order is EXACTLY:

`rawFields,prompts,candidates,correctAnswers,rubric,rowWordFields,rowDecisionFields,exposureFields,countFields,statisticFields,binSumFields,binMetricFields,calibrationFields,looScoreFields,looCountFields,endpointFields,cohortOrder,binLabels,inputPolicy,exposurePolicy,metricPolicy,calibrationPolicy,deletionPolicy,zeroPolicy,underflowPolicy,provenance,limitsPolicy`.

The first eighteen keys' exact array/string values are those saved at the start of the actual `texts` object in evaluation.ts; all field arrays also appear in the tensor table above. Prompts/candidates/correctAnswers are arrays of STRINGs, not numeric aliases: prompts `["2+2","2+3","3+3","3+4","4+4","4+5"]`, candidates `["4","6","7","7","8","10"]`, correctAnswers `["4","5","6","7","8","9"]`. Rubric is exactly `For every item, the supplied candidate must equal the exact correct integer for the disclosed addition.` Cohort order is `["full","clean"]`; binLabels `["[0,0.5)","[0.5,1]"]`. The nine policy/provenance prose values at the end of that initial object are their literal source values; no evidence metadata or canonical matching has permission to shorten/rewrite them.

Then append in order `row0ExposureAvailability` through `row5ExposureAvailability`, followed by `exposureTensorAvailability`. For each C=full then clean append EXACTLY:

`CMemberIds,CMembershipAvailability,CAccuracyAvailability,CBrierAvailability,CPrecisionAvailability,CRecallAvailability,CBin0MemberIds,CBin0Availability,CBin1MemberIds,CBin1Availability,CCalibrationAvailability,CLooAvailability`.

All MemberIds arrays are STRING original IDs in ascending order, including an actual empty array when no members exist; they do not create an empty tensor. No row text or policy key is missing at an unavailable metric branch. Each availability string is chosen exactly as follows:

| Key template / branch | Exact literal value |
|---|---|
| row{id}ExposureAvailability, exposed | `Defined: id<m; subtraction, multiplication and addition all executed.` |
| row{id}ExposureAvailability, copied | `Unavailable: id>=m; delta, taint and exposure addition did not execute. effectiveP copies baseP WORD.` |
| exposureTensorAvailability, m>0 | `Defined: exposed branch words exist for IDs0..m-1.` |
| exposureTensorAvailability, m0 | `Unavailable: m=0; no exposure branch or exposure tensor exists.` |
| CMembershipAvailability, n>0 | `Defined: retained original IDs in ascending order.` |
| CMembershipAvailability, n0 | `Unavailable: no clean items remain; member tensor is omitted.` |
| CAccuracyAvailability, n>0 | `Defined: correct/n with n>0.` |
| CAccuracyAvailability, n0 | `Unavailable: n=0; accuracy has no denominator.` |
| CBrierAvailability, n>0 | `Defined: SSE/n with n>0.` |
| CBrierAvailability, n0 | `Unavailable: n=0; Brier has no denominator.` |
| CPrecisionAvailability, predictedPositive>0 | `Defined: TP/(TP+FP) with predictedPositive>0.` |
| CPrecisionAvailability, zero | `Unavailable: TP+FP=0; there are no predicted positives.` |
| CRecallAvailability, actualPositive>0 | `Defined: TP/(TP+FN) with actualPositive>0.` |
| CRecallAvailability, zero | `Unavailable: TP+FN=0; there are no actual positives.` |
| CBin{bin}Availability, binN>0 | `Defined: binN>0; both means, signed/absolute gap, weight and contribution exist.` |
| CBin{bin}Availability, binN0 | `Unavailable: binN=0; member tensor, means, observed fraction, signed/absolute gap, weight and contribution are omitted; no aggregate term executed.` |
| CCalibrationAvailability, n>0 | `Defined: separately rounded occupied-bin weight/product/fold.` |
| CCalibrationAvailability, n0 | `Unavailable: n=0; no calibration score or maximum-gap metric exists.` |
| CLooAvailability, n>=2 | `Defined: n>=2; fresh folds for every omission and strict first-ID endpoint selection.` |
| CLooAvailability, n0 | `Unavailable: n=0; no items exist to omit.` |
| CLooAvailability, n1 | `Unavailable: n=1; deletion leaves no scoring items.` |

Wrapper appends EXACTLY `summaryFields,graphStages,graphTensorIds,tracePolicy,rolePolicy,validationPolicy`. summaryFields is the actual ordered wrapper summary key array. graphTensorIds is the actual complete tensor-ID array in saved order, without removed/nonexistent tensors. graphStages is exactly `["Validated raw forecasts","Disclosed exposure blend or word copy","Saved row decisions and squared errors","Full cohort fresh scoring","Clean cohort fresh scoring","Fixed two-bin calibration","Fresh deletion sensitivity"]`. These are conceptual stage labels, not a reordering of trace emission. tracePolicy/rolePolicy/validationPolicy use the exact literal source prose in iv65.ts. There are no native IDs/kinds/arguments, native admission fields, empty native ledger or clock metadata. Every text key is present for every defined record, while values and array lengths follow actual saved membership/availability. There are manually 58 helper text keys and 64 chapter text keys; this is a source derivation, no counter was executed.

### Manual finite bounds and count formulas — no execution

Let c=6-m, n be a cohort count, I=(n>0?1:0), J=(n>=2?1:0), Pn=(predictedPositive>0?1:0), Rn=(actualPositive>0?1:0), and o the number of occupied bins (0 if n0; 1..2 otherwise). These symbols in prose are NOT added runtime fields or API options.

For each cohort, start1 + score folds n + metrics1 + bin starts/finishes4 + bin folds n + calibration1 gives7+2n frames before deletion. Let L(n)=n(n-1)+n+n=n²+n for n>=2 (fresh retained folds, omission metrics, selection respectively); L(0)=L(1)=1 for the unavailable frame. The full cohort n6 has7+12+42=61 frames. The helper starts with raw1+six(exposure/copy+row)=13 frames. Actual chapter frame count is therefore2+13+61+(7+2c+L(c))=83+2c+L(c). Default c6 gives137 (helper135); c0 gives84; c1 gives86. The maximum137 is below512 without dropping any primitive operands, partials or endpoint comparisons. Arbitrary trusted external trace collectors can have preexisting frames/IDs; the unchanged factory still enforces its own total512/uniqueness limits.

Per-cohort tensor count T(n)=6+4I+Pn+Rn+2o+5J. Six always are Counts,Statistics and both bins' Count/Sums. Four for positive n are member IDs,two main metrics,Calibration. Pn/Rn add respective precision/recall scalar tensors. Every occupied bin adds member IDs and Metrics. Each valid deletion distribution adds OmissionIds,LooScores,LooCounts,Endpoints,EndpointIds. Root tensorCount is4+(m>0?1:0)+T(6)+T(c). Each T<=21, so at most47; default m0, both occupied bins and defined precision/recall gives46. For m1 with default forecasts and blend0, both full/clean have both bins and both rates, giving47 by manual structure. No total tensor cap is invented; each actual tensor respects house caps.

Largest individual tensor storage is42 cells in Rows or RowDecisions [6,7]. Counts has maximum axis10; every other axis is at most9 or7 or6. Maximum rank2. Exposure at most24cells; LooScores at most18; all other tensors are smaller than42. Thus every positive dimension<=10<64, rank<=2<4, per-tensor elements<=42<4096. No missing metric is given a fake scalar cell and no zero-dimension tensor is used. All six row squared errors are finite, each residual lies within the small probability/label range; positive cohort/deletion/bin denominators are integer1..6. Each probability sum is at most six terms, each SSE at most six squared residuals; these bounded scalar folds do not risk floating overflow. No bound permits reassociation, an exposure shortcut, output clipping or a timing claim.

Optional exact inventory-size formulas for later owner binding: helper summary count S(n)=12+4I+Pn+Rn+8J per cohort; wrapper summary count K=S(6)+S(c)+2. Frame output-cell count per cohort H(n)=27+12n+4I+Pn+Rn+7o+U(n), with U(n)=3n²+7n for n>=2, otherwise1. There are12 setup outputs,9 raw outputs,6+2m exposure/copy outputs and42 row outputs. Therefore aliases number69+2m+H(6)+H(c)+K (the final K are finish outputs), and root output keys number2K+69+2m+H(6)+H(c). Default H(6)=269,K54 gives715 root numeric keys including aliases,46 tensors,137 frames and64 text keys. These are manual counts of actual source construction, not a runtime check or fixture generator. Integer accumulation of these small counts is VALUE; floating metric aliases remain WORD.

### Manual edge anchors and requested owner review

FIRST's default/intervention arithmetic is unchanged. Additional hand anchors, all UNRUN:

- m2/blend0 leaves clean IDs2..5: correctness1 of4, SSE13/8, Brier13/32. This is selection, not measured memorization or a causal leakage estimate.
- m5/default blend leaves cleanID5, p.5,y0,tau.5: FP1,accuracy0,Brier1/4,precision0 is defined; actualPositive0 makes recall absent; n1 makes all deletion tensors/endpoints absent. The table still has full-cohort results.
- m6/blend1 yields constructed label forecasts in the ordinary dyadic default case and empty clean membership. Clean count/sum zeros do not become scores. The general exposed WORD graph is never replaced by the label-copy shortcut.
- At tau1 with ordinary default forecasts all decisions0, full accuracy1/2, precision absent, recall0. Tau0 gives all decisions1, full accuracy1/2, precision1/2, recall1. Brier and bin evidence do not use tau.
- Constant all p.5,m0 gives full accuracy1/2,Brier1/4,upper-only bin meanP=observedFraction=.5,coarse gap0; lower-bin means/products absent. Constant all p.75 still gives accuracy1/2 but Brier5/16 and coarse gap1/4. No conclusion about population reliability follows.
- False row ID1, base=-0, unexposed: effective=-0, labelOperand=+0, residual=-0, square=+0, absoluteResidual=+0. With exposed rowID1,blend=+0: delta=+0,taint=+0,effective=+0. Raw/base words remain-0 in either state; no blend0 WORD-equivalence claim.
- A false row with the smallest positive binary64 subnormal base p has residual p nonzero and rounded square+0. Keep squareUnderflow1 and maximum absolute residual p even if summed Brier rounds0. For contribution evidence, take only ID1 in the lower bin with that p, and other false IDs2/5 at.5 and true IDs0/3/4 at1, m0. Lower-bin mean/gap=p, weight=RN(1/6)>0, rounded contribution0 and contributionUnderflow1. The saved mean/gap/product/fold words, maximum gap and count remain inspectable. No machine float fixture was generated.
- Boundary guards must reject nonfinite p5 before finite-but-out-of-domain p0 because ALL finite checks precede ANY domain. Accessor descriptor fails before a prior field's NaN is tested. Fractional/out-of-range m fails before later blend domain; earlier blend cannot bypass any raw guard even at m0. Invalid prefix fails only after valid whole state. Null-prototype complete state is admitted; symbol/extra/missing/inherited/accessor/array/exotic values are not.
- First-ID tie selection is illustrated by FIRST's default full endpoints: accuracy minimum at omission0 and maximum at2; Brier minimum at2 and maximum at0. Retained dyadic sums are exact in that worksheet; divisions such as7/24,19/80,27/80 are real-fraction targets, not invented binary64 decimal words. Independent later RN authority must bind the separate rounded graph.

Scope review of actual own sources: SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED. This label means only bounded plaintext inspection/manual arithmetic of these two new sources and this note. It is neither independent owner adoption, passed V0–V6, syntax/type verification nor runtime acceptance. All checks remain UNRUN.

Pending source bindings: lead must explicitly adopt the ACTUAL complete inventory/prose/roles above; B/D must remain failclosed until that adoption and preserve their own prior FIRST chronology on later binding. Lead owns actual UI, whole-root projection, invalid draft behavior, exactly five graded exercises, real source panels, registration/manifest, parent test source, source reviews and checkpoint. This packet adds no guessed UI, no test/Python/oracle/fixture binding and no IV66 application. Existing BooksI–III, protected08/25, previous64 and read-only generics were not written.

No nested agents were spawned/resumed/delegated: ZERO. No Git, goal, app, message, clock, waiting, import/execution/discovery, AST/parser/counter/syntax check, numerical scratch, NumPy/Fraction/Decimal/reference/oracle/fixture generator/check/test/TS/type/build/install/server/browser/screenshot/a11y/offline/benchmark/profile/training operation was performed. Shell was used only for bounded plaintext reads/searches and authorized literal writes. No elapsed-time or measured-resource claim is made. Source64/66,320exercises,14wholeParts,runtime0 supplied baseline is not incremented here. No self-acceptance or ownership transfer is asserted.

All checks UNRUN; meaningful risks are uncompiled TypeScript, unexecuted complete-record WORD parity/edge guards, unreviewed integration/UI and absent owner public adoption. No broad fallback or extra framework was added. Bounded Role A source packet complete; STOP without idle waiting, public matching, further delegation or compaction continuation.

IMPLEMENTATION COMPLETE — UNVALIDATED — OWNER VALIDATION REQUIRED
