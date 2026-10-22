# IV58 numerical author — complete ordered source inventory and STOP

**IMPLEMENTATION COMPLETE — UNVALIDATED — OWNER VALIDATION REQUIRED**

**SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED**

Authority: signed `documentation/dispatch/p14d.md` after actual57 checkpoint `3510bf3b6033e55ddbde50a5711341a503f72751`. Read FULL AGENTS, master assignment, p14d, D_OWNER_DERIVATION, D_SPEC_PROPOSAL including final meanRank supersession, and closed independent D_FIRST_PREPARATION. This note is the complete final inventory, replacing the initial note's wrapper-outstanding status.

Exclusive writes, all in the supplied absolute Book cwd:
- `src/parts/p14/model/rubric.ts`
- `src/parts/p14/model/iv58.ts`
- `documentation/parts/p14/D_AUTHOR_NOTES.md`

Actual complete pure helper FIRST was saved before wrapper/public prose construction, with an early native FIRST notice successfully sent to supplied lead target `01a15dd4-bb7c-7680-93c3-73a9dfe4da45`. Current goal query returned null; no goal was created or changed. No nested workers or app messages. The wrapper and this full inventory are now saved. No further work is started by this lane.

## Actual closures and ordered returns

`rubric.ts` imports only readonly platform numerics (`finite`, `NumericalFault`, `tensor`, StepRecord/TensorRecord types) and platform trace (`snapshot`). Its exports are RubricState, RubricTrace, RubricEvaluation, rubricState(value: unknown), rubricTrace(), evaluateRubric(value: unknown, trace: RubricTrace, prefix: string). The observer is structurally trusted; no issuer brand, native elementary function, optimizer, other model import or new shared architecture.

`iv58.ts` imports only platform NumericalFault/NumericalResult, snapshot and the local three rubric functions. Local nonexported RubricResult has the established five-key defined/three-key unavailable shapes; no import from another chapter model. Wrapper exports DEFAULT_IV58 and deriveIV58(value: unknown). Default raw order/words: scoreA00=2, scoreA01=+0, scoreA10=1, scoreA11=2, scoreB00=+0, scoreB01=2, scoreB10=2, scoreB11=1, w=0.75, tau=1.25.

All snapshots deeply detach/freeze through the existing platform mechanism. Ordered state keys are exactly the ten default keys above; input own-key order may differ. Helper EXACT14 keys:
`state, complement, products, scores, means, criterionMeans, ranks, passes, criterionDifference, criterionDisagreement, aggregateDifference, aggregateDisagreement, weightGradient, tensors`.

Helper array values are actual saved arithmetic/copies, never projections regenerated from ideal formulas. Defined root EXACT5 keys: `status, outputs, steps, tensors, texts`; status `defined`. Unavailable root EXACT3 keys: `status, code, reason`; status `unavailable`, no numeric/text padding. Only NumericalFault is caught; unknown programmer/reflection/observer/storage errors escape by identity. Steps EXACT6 keys: `id, label, equation, explanation, inputs, outputs`; no step.state. Tensors EXACT7 keys: `id, shape, axes, dtype, values, provenance, precision`.

Main prefix is `rubric`. Detached endpoint evaluations use fresh rubricTrace factories and `v3Plus`/`v3Minus`; each helper alone appends33frames and returns all14fields/13tensors, without wrapper setup/finish. Endpoint/packet construction belongs to the owner, not these files. No V3 verdict or packet generator is implemented here.

## Guards, exact reasons and precedence

Known reasons below are exact, with template substitutions in backticks. INVALID_INPUT unless a different code is stated.

1. Nonobject/null/array/nonordinary and non-null prototype: `state must be a plain object.`
2. Reflect all own keys including symbols; wrong/missing/extra/symbol keys: `state must have exactly scoreA00, scoreA01, scoreA10, scoreA11, scoreB00, scoreB01, scoreB10, scoreB11, w, tau as own fields.`
3. Inspect descriptors for ALL ten fields in raw order before any value validation. Missing/accessor descriptor: `state.${key} must be an own data field, not an accessor.` No getter invocation or coercion.
4. ALL ten captured descriptor values pass actual-number/finite validation in raw order BEFORE ANY domain. Code NONFINITE: `${label} must be an actual finite number.` Here label is the raw field name. Thus an early out-of-domain score plus later NaN fails NONFINITE first.
5. All eight scores in raw order: `${names[i]} must be an integer between 0 and 2.` Then `w must be between 0 and 1.` Then `tau must be between 0 and 2.` Domain admission treats score -0 as integer zero, without replacing any raw word. No clamp, partial defaults or inactive-criterion exception.
6. evaluateRubric calls rubricState FIRST, then prefix validation: `prefix must start with an ASCII letter and contain only ASCII letters, digits or underscores.` Uses start-letter test plus rejection of ANY non-ASCII-letter/digit/underscore; no multiline/newline acceptance, coercion or historical-bug claim.
7. Each factory add FIRST rejects nonstring/empty/duplicate ID: `Trace IDs must be nonempty and unique.` Then captures Object.entries(inputs) once and validates/saves those exact values, then outputs once. Code NONFINITE uses `${id}.inputs.${key} must be an actual finite number.` or `${id}.outputs.${key} must be an actual finite number.` Only AFTER both sides does capacity apply: UNSUPPORTED_SIZE `At most 512 operations are supported.` ID is added only after snapshot/frame append. Operand/reflection/snapshot failures and duplicate precedence are preserved; observer errors are not recast.

Every arithmetic call to existing finite uses NONFINITE `${label} must be finite.` Ordered label templates (A/B and A0/A1/B0/B1 follow the actual frame loops):
- `rubric complement`;
- `${rowKey} clarity product`, `${rowKey} context-fit product`, `${rowKey} weighted score`;
- `${responseKey} score sum`, `${responseKey} mean score`;
- `${responseKey} criterion ${criterion} sum`, `${responseKey} criterion ${criterion} mean`;
- `${responseKey} criterion ${criterion} difference`, `${responseKey} criterion ${criterion} disagreement`;
- `${responseKey} aggregate difference`, `${responseKey} aggregate disagreement`;
- `${rowKey} formal weight gradient`;
- `${responseKey} weight-gradient sum`, `${responseKey} formal mean weight gradient`.

No new tensor guards: existing tensor checks shape/axes rank1–4 and dense dimensions/axes, unique nonempty axes, dimensions1–64/cells<=4096, exact dense storage length, then every finite value. Exact platform reason templates: SHAPE_MISMATCH `${id}: name each of 1–4 axes uniquely.`, `${label} must be dense; index ${i} is missing.`, `${id}: each axis needs a unique name.`, `${id}: storage does not match dimensions.`; UNSUPPORTED_SIZE `${id}: dimensions 1–64 and at most 4096 elements required.`; NONFINITE `${id}[${i}] must be finite.` Dense labels are `${id} dimensions`, `${id} axes`, `${id} values`. These calls receive fixed valid metadata; construction order is Ranks, Passes, then Raw, Complement, Products, Scores, Means, CriterionMeans, CriterionDifference, CriterionDisagreement, AggregateDifference, AggregateDisagreement, WeightGradient. RETURN tensor order is the table below. No total tensor-count cap is introduced.

Shared snapshot TypeErrors propagate: `Trace values must be finite, plain JSON data.`, `Cyclic trace state is unsupported.`, `Copy typed arrays to plain arrays before tracing.`, `Sparse trace arrays are unsupported.` Final alias collision is an ordinary Error `IV58 output aliases must be unique.` and propagates. No silent unavailable conversion of unknown errors.

## Exact frame / operand / output order

Let P denote the supplied prefix, main `rubric`; row order A0,A1,B0,B1; response A,B; nested response/criterion suffix order A0,A1,B0,B1 (criterion0 clarity,1 context fit). Each comma-separated input/output list below is exact insertion order. Arithmetic within a row is in the literal source equation order; no contraction, reassociation, complement reconstruction or skipped product.

| Root frame positions | ID pattern | Ordered inputs | Ordered outputs |
|---|---|---|---|
| 1 | setup | ten raw fields | ten raw fields, responseCount, annotatorCount, criterionCount, rawInputCount |
| 2 | P_complement | one,w | complement |
| 3–6 | P_score_{A0,A1,B0,B1} | w,score0,complement,score1 | product0,product1,score |
| 7–8 | P_mean_{A,B} | annotator0,annotator1,two | sum,mean |
| 9–12 | P_criterionMean_{A0,A1,B0,B1} | annotator0,annotator1,two | sum,mean |
| 13–15 | P_rank_{0,1,2} | scoreA,scoreB | rank |
| 16 | P_agreement | rank0,rank1 | annotatorAgreementCategory |
| 17–22 | P_pass_{A0,A1,B0,B1,meanA,meanB} | score,tau | pass |
| 23–26 | P_criterionDisagreement_{A0,A1,B0,B1} | annotator0,annotator1 | difference,disagreement |
| 27–28 | P_aggregateDisagreement_{A,B} | annotator0,annotator1 | difference,disagreement |
| 29–32 | P_weightGradient_{A0,A1,B0,B1} | score0,score1 | gradient |
| 33–34 | P_weightGradient_mean{A,B} | annotator0,annotator1,two | sum,gradient |
| 35 | finish | meanA,meanB,rank,savedAgreementCategory | meanScoreA,meanScoreB,meanRank,annotatorAgreementCategory, then22work fields below |

Equations, labels and explanations are literal public data in each trace.add call in rubric.ts and iv58.ts; those saved SOURCE literals are the prose authority, including punctuation/spacing and repeated row-family strings. Do not replace them with the abbreviated table descriptions. Prefix substitutes in IDs only; finite arithmetic labels remain as authored. There are no native-call records or Elementary tensors.

Rank code +1=A higher,0=tie,-1=B higher uses actual saved score comparisons, never an ideal gap. Agreement evaluates `rank0===0 && rank1===0 ? 0 : rank0===0 || rank1===0 ? 2 : rank0===rank1 ? 3 : 1`; category0 both tie,1 opposite strict orders,2 one tie/one strict,3 same strict. The wrapper reads the saved rubric_agreement frame output; it does not recompute the category. All six flags are inclusive score>=tau. No pass counts or agreement probabilities are computed or displayed.

## Exact ordered tensor / helper-array table

All values are row-major. Tensor provenance strings are literal public data in rubric.ts's tensor calls and remain exact SOURCE authority. All axes below are exact case-sensitive names; noninteger table dtype/precision float64/8, including numerically integral gradients and every raw score word. Only the two marked tables are int32/0. No wrapper tensor is appended.

| Return position / suffix (prepend P_) | Shape / axes | Value order / role |
|---|---|---|
| 1 Raw | [10] / RawField | ten raw fields, ALL WORD including score -0 |
| 2 Complement | [1] / ComplementField | actual once-computed complement, WORD |
| 3 Products | [2,2,2] / Response,Annotator,ProductField | A/B then0/1 then product0,product1, WORD; helper products flat8 |
| 4 Scores | [2,2] / Response,Annotator | A0,A1,B0,B1, WORD; scores flat4 |
| 5 Means | [2] / Response | A,B, WORD; means flat2 |
| 6 CriterionMeans | [2,2] / Response,Criterion | A clarity,A context fit,B clarity,B context fit, WORD; flat4 |
| 7 Ranks | [3] / Comparison | annotator0,annotator1,mean, VALUE int32/0; flat3 |
| 8 Passes | [6] / ThresholdTarget | A0,A1,B0,B1,meanA,meanB, VALUE int32/0; flat6 |
| 9 CriterionDifference | [2,2] / Response,Criterion | A clarity,A context fit,B clarity,B context fit signed ann0-ann1, WORD; flat4 |
| 10 CriterionDisagreement | [2,2] / Response,Criterion | abs of preceding saved differences, WORD; flat4 |
| 11 AggregateDifference | [2] / Response | A,B weighted-score signed ann0-ann1, WORD; flat2 |
| 12 AggregateDisagreement | [2] / Response | abs of preceding saved differences, WORD; flat2 |
| 13 WeightGradient | [6] / ScoreTarget | A0,A1,B0,B1,meanA,meanB formal real w derivatives, WORD; flat6 |

Helper state and all arithmetic/copy arrays and tensors retain words independently in snapshots. No hidden int32 score projection, label normalization or index columns in float tables. Tensor shapes, indices and count metadata are VALUE; string/array order is structured exact.

## Complete ordered outputs / counts

Root outputs first FOUR keys exactly `meanScoreA, meanScoreB, meanRank, annotatorAgreementCategory`, with roles WORD,WORD,VALUE,VALUE. First two copy evaluated.means[0/1], third copies evaluated.ranks[2], fourth copies rubric_agreement's saved output. meanPreference does not exist.

Then, for EVERY root frame in table order and EVERY output key in that frame's listed order, append exactly `${step.id}_${key}` once. This rule is the complete ordered alias inventory; e.g. setup_scoreA00, rubric_score_A0_product0, rubric_agreement_annotatorAgreementCategory, finish_meanRank. Aliases preserve the source field's role, including setup score -0. No additional numeric output keys exist. Finish re-emits four summaries, intentionally producing their four finish aliases as well as the four leading summaries.

Finish work fields EXACT order/value:
`complementSubtractions=1, scoreMultiplications=8, scoreAdditions=4, responseMeanAdditions=2, responseMeanDivisions=2, criterionMeanAdditions=4, criterionMeanDivisions=4, rankDecisions=3, agreementClassifications=1, thresholdComparisons=6, criterionDifferenceSubtractions=4, criterionAbsoluteValues=4, aggregateDifferenceSubtractions=2, aggregateAbsoluteValues=2, weightGradientSubtractions=4, meanGradientAdditions=2, meanGradientDivisions=2, nativeElementaryCalls=0, modelRuns=0, optimizerSteps=0, frames=35, tensorCount=13`.

All22 work fields are VALUE source bookkeeping. Rank decisions/classifications count declared decisions, not the number of evaluated language comparisons; no hardware timings/memory/measurement claim. frames is actual trace.steps.length+1 before finish; tensorCount is actual tensors.length. Scalar arithmetic tally, by manual source reading:8 multiplications+12 additions+11 subtractions+8 divisions+6 absolute values=45; this tally is not an extra root field.

Manual source counts confirmed, NOT executed:
- Pure helper33frames; helper output-entry counts by table families:1+12+4+8+3+1+6+8+4+4+4=55.
- Wrapper adds setup+finish:35rootframes. Setup outputs14, finish outputs26 (4 summaries+22 work).
- 95 once-only aliases =14+55+26; plus4 leading summaries =99 ordered outputs.
- 13 tensors,56 total cells =10+1+8+4+2+4+3+6+4+4+2+2+6.
- 36 ordered root texts below; no shape/total-count conjecture inherited from57.

WORD trace operands: all raw ratings, w/tau, actual arithmetic/copied scores/means/gradients and numeric constants. VALUE exceptions: agreement inputs rank0/rank1; finish inputs rank/savedAgreementCategory. WORD outputs: setup ten raw fields, all helper arithmetic/gradient outputs, finish meanScoreA/meanScoreB. VALUE outputs: setup four counts, helper rank/pass/category, finish meanRank/category and22work fields. All aliases inherit these roles. IEEE signed-zero copies must survive the owner's existing capture convention; ordinary JSON that renders -0 as0 is not word evidence. Snapshots do not normalize numeric zeros.

## Complete ordered texts / literal prose authority

Exactly36 text keys in this insertion order:
`prompt, responseLabels, responseTexts, annotatorLabels, criterionLabels, contextPolicy, inputPolicy, shapePolicy, scorePolicy, meanPolicy, rankPolicy, thresholdPolicy, disagreementPolicy, gradientPolicy, zeroPolicy, numericPolicy, boundsPolicy, counterexamplePolicy, diagnosticPolicy, computePolicy, limitsPolicy, provenance, rawFields, responseKeys, annotatorKeys, criterionKeys, productFields, comparisonKeys, thresholdTargetKeys, scoreTargetKeys, rankLabels, agreementCategoryLabels, rankResults, agreementCategory, passResults, integerValuePolicy`.

Literal text authority is the full `texts` object and its local agreementCategoryLabels declaration in saved iv58.ts. This includes ALL long policy/provenance strings; no abbreviated or inferred canonical replacements. Exact arrays/literals for binding:
- prompt `Suggest a short break`; responseLabels/responseKeys `[A,B]`; responseTexts `[Stretch your arms for a moment,Look away from your screen for a moment]`.
- annotatorLabels `[Fictional annotator 0,Fictional annotator 1]`; criterionLabels `[Clarity,Context fit]`; annotatorKeys `[0,1]` AS STRINGS; criterionKeys `[clarity,contextFit]`.
- rawFields = ten state field names in raw order; productFields `[product0,product1]`; comparisonKeys `[annotator0,annotator1,mean]`.
- thresholdTargetKeys and scoreTargetKeys both `[A0,A1,B0,B1,meanA,meanB]`.
- rankLabels `[B (-1),Tie (0),A (+1)]`; agreementCategoryLabels `[both tie,opposite strict orders,one tie and one strict order,same strict order]`.
- rankResults maps actual saved rank1 to `A`, -1 to `B`, otherwise `tie` in comparison order. agreementCategory copies the category label indexed by the saved decision. passResults maps each actual saved flag1 to `pass`, otherwise `fail`. These are text projections only, not new numeric decisions or UI recomputations.

## Manual anchors / remaining owner work / durable STOP

Default literal products [1.5,0,0.75,0.5,0,0.5,1.5,0.25], scores [1.5,1.25,0.5,1.75], means [1.375,1.125], criterionMeans [1.5,1,1,1.5], ranks [1,-1,1], category1, passes [1,1,0,1,1,0]. Criterion differences [1,-2,-2,1], absolute [1,2,2,1]; aggregate differences [0.25,-1.25], absolute [0.25,1.25]; formal w derivatives [2,-1,-2,1,0.5,-0.5]. These are hand-derived dyadic anchors, not observed execution.

w=0.25 reverses mean ordering without changing text; w=0.5 gives three ties and two inclusive mean passes at1.25. At w=1/8+3*2^-55 the saved complement counterexample forbids simplifying A1 to2-w. At w=1/2-2^-54 the actual annotator ranks [-1,0] and mean rank0 require category2. The owner/independent prior proof, not fitted tolerance, limits score-only six-target zero FD to all ten exact default words and h2^-10. Required endpoint A1 flags plus0/minus1 and central1 are not decision gradients. Tight score/mean bound [0,2] uses the actual rounded-complement proof, with no clamp.

Parent owns final adoption, UI, canonical/authority final bindings, actual V3 packet, test source, fixtures, registry/ledgers, mathematical decisions, integration and Git. No shared fix requested. This lane added no UI/tests/other writes and no speculative features/counts. Do not begin XV before the whole XIV source commit. Actual source count/checkpoint decisions remain with the owner; this note claims no chapter or Part acceptance increment.

**STOP: numerical helper, wrapper and complete ordered inventory are saved. No additional tasks, idle waiting, pending background work or further code polish.** Runtime/imports/discovery/AST/checks/assertions/numerical programs/scratch/NumPy/TS/build/install/server/browser/Playwright/screenshots/a11y/offline/profiling/training/fixture-generation executions0. All checks UNRUN, including typecheck/tests and protected-book integrity checks. Git operations/mutations0; nested spawn/resume/delegation0; app-thread messages0. BooksI–III untouched by this lane. No push/merge/publication/license action. Runtime/type/transport/cross-language behavior remains unvalidated under the unchanged FluxGeo hold.

Owner source-review correction after A CLOSED: the final manual-anchor prose accidentally gave A aggregate difference -0.25. Literal source subtracts1.5-1.25=+0.25; corrected the note above. Numerical source unchanged, no schema change or execution.
