# IV-57 author FIRST and bounded handoff

SOURCE ONLY. `preference.ts` FIRST actually saved before wrapper authoring or downstream inventory adoption. Read full AGENTS, signed p14c, C_OWNER_DERIVATION, C_FIRST_PREPARATION and master assignment; read existing readonly IV55 numerics/trace conventions. Signed p14c controls.

Actual FIRST implements the full pure state boundary, trusted structural observer/factory, native six-occurrence capture, stable objective, all five formal partials, full effective mask, and ten-field detached helper. Each native occurrence has its own actual argument/value frame. All six finite raw values precede all domain checks and prefix policy; trace factory guards actual finite numeric inputs AND outputs. Reflection/programmer/observer unknown errors propagate.

FIRST inventory: 16 helper frames, 11 helper tensors (64 scalar cells); native order raw policyA,policyB,referenceA,referenceB exp then stable exp then log1p. Exactly five exp and one log1p even at beta signed zero. Full wrapper and ordered binding inventory follow in this file after literal source save. This is a durable FIRST notification for the lead. No parent native identifier/turn token was supplied in this worker context; no app-thread message or invented native target is used.

Only authorized changes so far: src/parts/p14/model/preference.ts and this note. No downstream edits. Tests/checks/imports/execution UNRUN; heavy/nested/Git operations and mutations ZERO. This FIRST is no runtime verdict. Continue within the assigned three files to complete the wrapper and inventory, then STOP with a compact handoff.

## FINAL actual source inventory — ready for owner adoption

The wrapper is now actually saved in `src/parts/p14/model/iv57.ts`. This inventory was derived by reading the two saved sources, not by executing/importing them or adapting to downstream guessed schemas. The FIRST paragraph above records the earlier save and remains intact. Owner has since reported full-read adoption of the pure helper mathematics/API for parent test SOURCE only; final root/inventory adoption remains an owner decision. No model change was requested or made after that message.

Exclusive changed paths (relative to the absolute Book root):

1. `src/parts/p14/model/preference.ts`
2. `src/parts/p14/model/iv57.ts`
3. `documentation/parts/p14/C_AUTHOR_NOTES.md`

No UI, chapter, canonical Python, authority, fixture, test, registry, platform, index or other-lane edits. The only readonly source reuse is existing Book IV numerics/trace/TextResult conventions. No downstream binding is authored here. No shared change is requested.

### Public exports, carriers and exact ordered keys

`preference.ts` exports types `PreferenceState`, `ElementaryRecord`, `PreferenceTrace`, `PreferenceEvaluation`, then functions `preferenceState(unknown)`, `preferenceTrace()`, `evaluatePreference(value:unknown,trace:PreferenceTrace,prefix:string)`. `iv57.ts` exports `DEFAULT_IV57`, `deriveIV57(unknown):TextResult`.

The default's ordered six own fields and values are `policyA=-2, policyB=-2, referenceA=-2, referenceB=-2, preferred=0, beta=1`. No partial defaults are inserted by any function.

Exact ordered runtime keys:

- State: `policyA,policyB,referenceA,referenceB,preferred,beta` (6).
- Factory observer: `steps,add` (2); structurally trusted, no issuance brand or identity registry.
- Helper return: `state,loss,margin,probability,complement,formalGradient,effectiveGradient,mask,elementary,tensors` (10).
- Each elementary occurrence: `id,kind,input,output` (4); numeric input/output, no word-string conversion.
- Each saved frame: `id,label,equation,explanation,inputs,outputs` (6); no optional `state` field is emitted.
- Each tensor, INCLUDING shared factory field order: **`id,shape,axes,dtype,values,provenance,precision`** (7).
- Successful root: `status,outputs,steps,tensors,texts` (5), status `defined`.
- Known numerical fault root: `status,code,reason` (3), status `unavailable`.

`snapshot` detaches and recursively freezes successful helper/state/frame/root records, including arrays, preserving finite numeric values and negative zeros. Its object copies have null prototype; that is the existing shared representation. The factory observer itself is frozen but its live `steps` array accepts subsequent guarded appends. The observer is trusted; helpers do not authenticate or revalidate a custom observer or direct external mutation of its live array.

### Full guard order and exact authored reasons

`preferenceState` performs these stages in order. A stage completes before the next starts:

1. Require non-null non-array object with prototype `Object.prototype` or null. Otherwise `INVALID_INPUT`, **`state must be a plain object.`** Reflection failures propagate as unknown errors; no getter is evaluated for admission.
2. Inspect `Reflect.ownKeys`. Require exactly the six named own keys; an extra symbol also rejects. Raw object insertion order is not a constraint. Otherwise `INVALID_INPUT`, **`state must have exactly policyA, policyB, referenceA, referenceB, preferred, beta as own fields.`**
3. Collect all six own descriptors in declared raw order, requiring `value` as a descriptor own field. First missing/accessor descriptor rejects with `INVALID_INPUT`, **`state.<key> must be an own data field, not an accessor.`** An accessor at beta therefore wins over an earlier out-of-range or nonfinite policy field because ALL descriptor checks precede numeric checks.
4. Check each descriptor value in raw order with `typeof value==='number' && Number.isFinite(value)`. Otherwise `NONFINITE`, **`<key> must be an actual finite number.`** No boolean/string/null/boxed-number conversion. ALL six clear this stage before any domain check: policyA=-9 plus beta=Infinity reports beta NONFINITE, not policyA domain.
5. Check policyA,policyB,referenceA,referenceB in that order, each inclusive [-8,-1]. Otherwise `INVALID_INPUT`, **`<key> must be between -8 and -1.`**
6. Require preferred equal to numeric0or1. Otherwise `INVALID_INPUT`, **`preferred must be numeric 0 or 1.`** Numeric -0 means label0 and is accepted; integer equality suffices because the only two accepted values are0and1.
7. Require beta inclusive [0,2]. Otherwise `INVALID_INPUT`, **`beta must be between 0 and 2.`** Beta negative zero is accepted and preserved.
8. Detach the complete state in declared field order.

`evaluatePreference` calls this COMPLETE state boundary first, THEN checks prefix actual string, initial ASCII letter with `/^[A-Za-z]/`, and absence of any character outside ASCII letters/digits/underscore with `/[^A-Za-z0-9_]/`. This rejects trailing line breaks as well. Failure is `INVALID_INPUT`, **`prefix must start with an ASCII letter and contain only ASCII letters, digits or underscores.`** Invalid raw shape/number/domain always precedes invalid prefix; there is no prefix coercion. Only after both succeed can any native operation or observer call occur.

`preferenceTrace().add` guard precedence:

1. ID must be actual nonempty string and not previously admitted: `INVALID_INPUT`, **`Trace IDs must be nonempty and unique.`** No ASCII restriction is imposed on direct add IDs; generated helper IDs inherit the prefix grammar.
2. Capture `Object.entries(inputs)` once and validate those saved values in their own enumeration order, then capture/validate `Object.entries(outputs)` once, each actual numeric+finite via the LOCAL `numeric` helper. Snapshot the captured plain numeric records, never read the original records a second time. Failure `NONFINITE`, **`<id>.inputs.<key> must be an actual finite number.`** or **`<id>.outputs.<key> must be an actual finite number.`** Both sides reject booleans, strings, NaN, Infinity; a bad output is not silently saved. Example planned source cases: add with input true, separately add with output false; neither should append.
3. Before append require current steps length<512, otherwise `UNSUPPORTED_SIZE`, **`At most 512 operations are supported.`** Exactly512 successful frames are allowed; the next is rejected. Duplicate ID wins over bad operands; bad operands win over the size bound. Failed appends do not consume an ID.
4. `snapshot` all six fields, append the detached frame, then save the ID. Unknown reflection/snapshot/programmer/resource exceptions escape. There is no catch-all conversion.

Every native call separately guards its actual input with `numeric(input,'<id> argument')`, then actual returned result with `numeric(output,'<id> value')`. Exact fault texts are **`<id> argument must be an actual finite number.`** and **`<id> value must be an actual finite number.`** The accepted actual result is copied to the elementary record and its own frame before later graph operations; it is not replaced by an analytic or authority value.

Other scalar operations use shared `finite`, whose fault is `NONFINITE`, **`<label> must be finite.`** Exact labels in execution order (native calls interleave as specified below):

`policy pair sum; reference pair sum; policy remaining mass; reference remaining mass; policy log-probability difference; reference log-probability difference; reference-relative difference; relative margin; negative margin; absolute margin; stable exponential argument; stable denominator; pairwise preference probability; direct complement probability; nonnegative loss part; preference loss; negative beta; negative delta; chosen policy formal gradient; rejected policy formal gradient; beta formal gradient`.

Shared `tensor` validates shape/axes/storage, dense entries and actual finite numbers before return; those bounded authored layouts are listed below and do not create an additional raw-input policy. Its established `SHAPE_MISMATCH`/`UNSUPPORTED_SIZE`/`NONFINITE` failures remain intact. Shared snapshot's established TypeError behavior for exotic/cyclic/nonserializable values remains unknown-error propagation, not a known unavailable result invented here.

`deriveIV57` catches ONLY `NumericalFault` and preserves its `code` and exact `.message` in the three-key fault root. Proxy/reflection errors, programmer/observer unknown exceptions, snapshot TypeErrors, resource errors and alias collision errors propagate. The alias guard raises ordinary Error with exact message **`IV57 output aliases must be unique.`** No call to shared catch-all `unavailable` is used.

### WORD versus VALUE and zero signs

WORD: all four raw log-probabilities, beta, constants1/+0 used in arithmetic, native actual arguments/results, all arithmetic intermediates/results and all copies of them; formal derivatives in all five coordinates; enabled effective copies; explicit frozen floating+0. The copy source must be the actual saved graph value, not an algebraically recomputed substitute. Display precision never changes a value.

VALUE: preferred (including -0 meaning label0), mask selectors, setup counts, work counts, dimensions/indices and selected coordinate numbers. In the only mixed tensor `pair_Raw`, index4 preferred is VALUE; indices0..3 and5 are WORD. There are no numeric indices/kind selectors hidden inside the pure floating Elementary table. `pair_Mask` is all VALUE. String IDs/kinds/prose/axis names/metadata/order require exact structured/string comparison, not numeric WORD conversion.

Frame role exceptions: `setup` preferred and its six named counts are VALUE, raw other five values WORD; selection/formal/sigmoids use preferred as VALUE only when it actually appears (sigmoids has no preferred field); mask enabled0..4 VALUE, positiveZero and formal/effective values WORD; finish preferred VALUE, loss/margin/probability/chosenGradient WORD, four summaries WORD, all work/count outputs VALUE. Every native frame argument/value is WORD. Margin branch comparison does not change the WORD role of the saved margin.

The real loss is smooth at margin0. Both signed margin zeros take the nonnegative branch, abs returns+0, expArgument is-0, and max(+0,negMargin) returns+0. The operation `(-beta)*complement` is performed separately from `beta*complement`; reference formal coordinates COPY these products. No zero canonicalization occurs. Frozen effective coordinates use the literal floating+0 branch, never multiplication by a mask. Numeric preferred=-0 need not be word-equal to preferred=+0, because its comparison role is VALUE even though snapshots preserve the supplied sign.

Manual default derivation (not a native run): both log differences +0, delta+0, margin+0, negMargin-0, absMargin+0, expArgument-0, exact-special exp1, denominator2, probability=complement1/2, actual logPart native log1p(1), positivePart+0, loss=that actual logPart. Formal vector `[-1/2,+1/2,+1/2,-1/2,-0]`; effective `[-1/2,+1/2,+0,+0,+0]`. Beta=-0 at the same raw center gives margin-0, negativeBeta+0, formal `[+0,-0,-0,+0,-0]`, effective `[+0,-0,+0,+0,+0]`. At delta1/beta+0, betaFormal=-1/2 remains nonzero, while the four logp gradients have signed-zero magnitudes. These hand identities provide future test expectations, not executed outcomes.

### Exact ordered frame inventory

Main prefix is `pair`. Detached endpoint helpers use `v3Plus` and `v3Minus` with FRESH traces; they have the same sixteen suffixes/keys/metadata, no setup/finish. Substitute only the prefix, state and genuinely recomputed actual numbers. Endpoint packet construction is parent-owned, not authored here.

In the table each comma-separated cell is the COMPLETE insertion order of that frame's numeric map. Labels, equations and explanations are the exact literal strings in the saved source; downstream must read/copy those literals exactly rather than use table abbreviations as alternative serialized prose. Non-native labels are included verbatim below; the full equations and explanations have a single source of truth in the authored calls.

| Main frame ID in order | Exact input keys | Exact output keys |
|---|---|---|
| setup | policyA,policyB,referenceA,referenceB,preferred,beta | policyA,policyB,referenceA,referenceB,preferred,beta,pairCount,responseCount,differentiableCoordinates,policyCoordinates,frozenCoordinates,optimizerSteps |
| pair_policyA_exp | argument | value |
| pair_policyB_exp | argument | value |
| pair_referenceA_exp | argument | value |
| pair_referenceB_exp | argument | value |
| pair_masses | policyProbabilityA,policyProbabilityB,referenceProbabilityA,referenceProbabilityB,one | policySum,referenceSum,policyRemaining,referenceRemaining |
| pair_selection | preferred,policyA,policyB,referenceA,referenceB | chosenPolicy,rejectedPolicy,chosenReference,rejectedReference |
| pair_relative | chosenPolicy,rejectedPolicy,chosenReference,rejectedReference,beta | dPolicy,dReference,delta,margin |
| pair_stability | margin | negMargin,absMargin,expArgument |
| pair_stable_exp | argument | value |
| pair_denominator | one,t | denominator |
| pair_sigmoids | margin,t,denominator,one | probability,complement |
| pair_log1p | argument | value |
| pair_loss | positiveZero,negMargin,logPart | positivePart,loss |
| pair_gradient_products | beta,delta,complement | negativeBeta,negativeDelta,minus,plus,betaFormal |
| pair_formal | preferred,minus,plus,betaFormal | policyA,policyB,referenceA,referenceB,beta |
| pair_mask | positiveZero,formal0,enabled0,formal1,enabled1,formal2,enabled2,formal3,enabled3,formal4,enabled4 | effective0,effective1,effective2,effective3,effective4 |
| finish | loss,margin,probability,preferred,chosenGradient | preferenceLoss,relativeMargin,pairwisePreferenceProbability,policyChosenGradient,rawExponentialCalls,stableExponentialCalls,exponentialCalls,log1pCalls,pairSumAdditions,remainingMassSubtractions,logDifferenceSubtractions,relativeSubtractions,marginMultiplications,marginNegations,absoluteValues,stableArgumentNegations,denominatorAdditions,probabilityDivisions,lossMaxSelections,lossAdditions,gradientNegations,gradientMultiplications,chosenRejectedCopies,formalCoordinateCopies,effectiveCoordinateSelections,enabledGradientCopies,frozenPositiveZeros,elementaryOccurrences,frames,tensorCount |

Exact frame labels, in the same order:

1. `Set up one authored preference pair and a fixed reference comparison`
2. `Evaluate this actual exponential occurrence`
3. `Evaluate this actual exponential occurrence`
4. `Evaluate this actual exponential occurrence`
5. `Evaluate this actual exponential occurrence`
6. `Keep the probability mass outside the two authored responses`
7. `Use the label to select chosen and rejected log-probabilities`
8. `Compare the policy preference against the reference preference`
9. `Prepare one bounded exponential argument`
10. `Evaluate this actual exponential occurrence`
11. `Add the shared stable denominator`
12. `Compute both logistic probabilities by direct division`
13. `Evaluate the actual stable logarithm occurrence`
14. `Add the two stable parts of the pairwise logistic loss`
15. `Apply the chain rule to the saved direct complement`
16. `Map all five formal partials back to raw coordinate order`
17. `Select policy sensitivities and explicit frozen positive zeros`
18. `Report the same saved loss, relative margin and chosen-policy sensitivity`

### Six native occurrences and binding graph

The helper's elementary list contains exactly these six records in this order. Each ID is also its OWN frame ID, with frame inputs `{argument: record.input}` and outputs `{value: record.output}`. No native record is a synthetic summary or a reused earlier exp result.

| ID | kind | Actual argument source | Actual returned value's saved role |
|---|---|---|---|
| pair_policyA_exp | exp | state.policyA | policyProbabilityA |
| pair_policyB_exp | exp | state.policyB | policyProbabilityB |
| pair_referenceA_exp | exp | state.referenceA | referenceProbabilityA |
| pair_referenceB_exp | exp | state.referenceB | referenceProbabilityB |
| pair_stable_exp | exp | actual pair_stability.expArgument | t |
| pair_log1p | log1p | actual pair_stable_exp.value (t) | logPart |

Every exp frame equation is exactly `value=exp(argument)`; log1p frame equation exactly `value=log1p(argument)`. Common exp and log1p explanations are the two branches of the saved local `native` function. Each call actually invokes precisely one of Math.exp/Math.log1p. Raw exp calls0..3 occur before any pair sum. The stable exp occurs after negMargin/absMargin/expArgument. Log1p occurs after denominator and both direct ratios, before max and loss addition. There is no short circuit at beta0, no exp(margin) fallback, no `1-probability`, no extra log, and no native call for metadata.

`texts.elementaryIds` and `texts.elementaryKinds` copy these actual record strings. `pair_Elementary` rows copy `[record.input,record.output]`. Saved native words feed all later arithmetic; independent reference/admission belongs in the separate authority. The source makes no claim that these six actual backend results have already passed its cap4/Decimal120 contract.

### Complete ordered tensor inventory

All tensor objects use the shared seven-key order stated above. All except Mask are float64 precision8, including mixed Raw; Mask alone is int32 precision0. Each listed value is an actual saved result/copy, not computed again while constructing the table. There are no scalar-wrapper tensors or additional wrapper tensors. Tensor order is independent of construction-time creation of the Mask record: Mask is tenth in the actual returned list.

| ID | shape | axes in order | values in row-major order / role |
|---|---|---|---|
| pair_Raw | [6] | RawField | policyA,policyB,referenceA,referenceB,preferred,beta; preferred only VALUE |
| pair_Probabilities | [2,2] | Model,Response | policyProbabilityA,policyProbabilityB,referenceProbabilityA,referenceProbabilityB |
| pair_Masses | [2,2] | Model,MassField | policySum,policyRemaining,referenceSum,referenceRemaining |
| pair_Selected | [2,2] | Model,PreferenceRole | chosenPolicy,rejectedPolicy,chosenReference,rejectedReference |
| pair_Relative | [4] | RelativeField | dPolicy,dReference,delta,margin |
| pair_Stable | [10] | StableField | negMargin,absMargin,expArgument,t,denominator,probability,complement,logPart,positivePart,loss |
| pair_GradientProducts | [5] | GradientProductField | negativeBeta,negativeDelta,minus,plus,betaFormal |
| pair_FormalGradient | [5] | Coordinate | policyA,policyB,referenceA,referenceB,beta formal partials |
| pair_EffectiveGradient | [5] | Coordinate | same five coordinates, actual selected formal copies/+0 |
| pair_Mask | [5] | Coordinate | 1,1,0,0,0; all VALUE; int32 precision0 |
| pair_Elementary | [6,2] | NativeCall,NativeField | six occurrence rows above, each input then output; all WORD |

Full exact `provenance` strings, one per tensor in that same order:

1. `Actual raw fields policyA,policyB,referenceA,referenceB,preferred,beta; preferred is an integer VALUE selector, all other entries preserve floating WORDs.`
2. `Actual four native raw exp results in policy then reference, A then B order; no pair renormalization.`
3. `Actual saved pair sum and remaining mass for policy then reference; remaining=1-sum from each actual sum.`
4. `Exact chosen then rejected raw log-probability copies, policy then reference; selection uses the discrete authored label.`
5. `Actual saved dPolicy,dReference,delta,margin in dependency order; margin=beta*delta even for signed-zero beta.`
6. `Actual negMargin,absMargin,expArgument,t,denominator,probability,complement,logPart,positivePart,loss; one shared stable exp and one log1p.`
7. `Actual saved negativeBeta,negativeDelta,minus,plus,betaFormal; reference formal partials later copy the actual plus/minus words.`
8. `Actual five formal partials in policyA,policyB,referenceA,referenceB,beta order, including signed-zero words and frozen-coordinate sensitivities.`
9. `Actual selected formal policy copies followed by three explicit floating positive zeros; no optimizer or parameter update is performed.`
10. `Actual selectors [1,1,0,0,0] in policyA,policyB,referenceA,referenceB,beta order; all entries are integer VALUE roles.`
11. `Actual native argument and returned value for each distinct raw policyA,policyB,referenceA,referenceB exp, then stable exp and log1p occurrence; IDs and kinds accompany this table in root texts.`

### Root output order, aliases and counts

The first four ordered root outputs are exactly `preferenceLoss,relativeMargin,pairwisePreferenceProbability,policyChosenGradient`. They copy helper loss,margin,probability and the preferred policy coordinate of formalGradient. Chosen policy derivative is the saved `minus` product in either label branch; no gradient is recomputed for a summary.

EVERY remaining root output is exactly one `${step.id}_${key}` alias from an actual saved step output, in step order then output-key order. There are no additional unaliased raw/counter values. Repeated semantic values in tensors/summaries/finish remain bound to their actual source words; “exactly once” refers to each alias name, not an assertion that copied values never appear elsewhere.

Complete ordered aliases after the first four:

```text
setup_policyA
setup_policyB
setup_referenceA
setup_referenceB
setup_preferred
setup_beta
setup_pairCount
setup_responseCount
setup_differentiableCoordinates
setup_policyCoordinates
setup_frozenCoordinates
setup_optimizerSteps
pair_policyA_exp_value
pair_policyB_exp_value
pair_referenceA_exp_value
pair_referenceB_exp_value
pair_masses_policySum
pair_masses_referenceSum
pair_masses_policyRemaining
pair_masses_referenceRemaining
pair_selection_chosenPolicy
pair_selection_rejectedPolicy
pair_selection_chosenReference
pair_selection_rejectedReference
pair_relative_dPolicy
pair_relative_dReference
pair_relative_delta
pair_relative_margin
pair_stability_negMargin
pair_stability_absMargin
pair_stability_expArgument
pair_stable_exp_value
pair_denominator_denominator
pair_sigmoids_probability
pair_sigmoids_complement
pair_log1p_value
pair_loss_positivePart
pair_loss_loss
pair_gradient_products_negativeBeta
pair_gradient_products_negativeDelta
pair_gradient_products_minus
pair_gradient_products_plus
pair_gradient_products_betaFormal
pair_formal_policyA
pair_formal_policyB
pair_formal_referenceA
pair_formal_referenceB
pair_formal_beta
pair_mask_effective0
pair_mask_effective1
pair_mask_effective2
pair_mask_effective3
pair_mask_effective4
finish_preferenceLoss
finish_relativeMargin
finish_pairwisePreferenceProbability
finish_policyChosenGradient
finish_rawExponentialCalls
finish_stableExponentialCalls
finish_exponentialCalls
finish_log1pCalls
finish_pairSumAdditions
finish_remainingMassSubtractions
finish_logDifferenceSubtractions
finish_relativeSubtractions
finish_marginMultiplications
finish_marginNegations
finish_absoluteValues
finish_stableArgumentNegations
finish_denominatorAdditions
finish_probabilityDivisions
finish_lossMaxSelections
finish_lossAdditions
finish_gradientNegations
finish_gradientMultiplications
finish_chosenRejectedCopies
finish_formalCoordinateCopies
finish_effectiveCoordinateSelections
finish_enabledGradientCopies
finish_frozenPositiveZeros
finish_elementaryOccurrences
finish_frames
finish_tensorCount
```

Ordered `work` block and actual source counts:

```text
rawExponentialCalls=4
stableExponentialCalls=1
exponentialCalls=5
log1pCalls=1
pairSumAdditions=2
remainingMassSubtractions=2
logDifferenceSubtractions=2
relativeSubtractions=1
marginMultiplications=1
marginNegations=1
absoluteValues=1
stableArgumentNegations=1
denominatorAdditions=1
probabilityDivisions=2
lossMaxSelections=1
lossAdditions=1
gradientNegations=2
gradientMultiplications=3
chosenRejectedCopies=4
formalCoordinateCopies=5
effectiveCoordinateSelections=5
enabledGradientCopies=2
frozenPositiveZeros=3
elementaryOccurrences=6
frames=18
tensorCount=11
```

The last three are derived in wrapper source from actual elementary length, live pre-finish trace length+1, actual tensor length. Setup outputs six raw copies then six VALUE counts: pairCount1,responseCount2,differentiableCoordinates5,policyCoordinates2,frozenCoordinates3,optimizerSteps0. No arithmetic disappears when beta is signed zero.

Manual source inventory totals: 16 helper frames, plus setup/finish =18 root frames; helper frame outputs41, setup outputs12, finish outputs30 =83 aliases, plus first4 summaries =87 root outputs. Six elementary records each4 keys. Eleven tensors contain64 scalar cells (6+4+4+4+4+10+5+5+5+5+12);32 text keys. These counts were enumerated manually, not measured by a schema script or asserted by a test run. Counts describe this source graph, not generic elementary-call or snapshot-storage accounting.

### Complete ordered texts inventory

Exact text-key insertion order (32):

```text
prompt
responseLabels
responseTexts
labelPolicy
inputPolicy
shapePolicy
probabilityPolicy
relativePolicy
objectivePolicy
gradientPolicy
effectivePolicy
zeroPolicy
betaPolicy
limitsPolicy
numericPolicy
admissionPolicy
diagnosticPolicy
computePolicy
provenance
rawFields
modelKeys
responseKeys
preferenceRoles
coordinateKeys
massFields
relativeFields
stableFields
gradientProductFields
elementaryFields
elementaryIds
elementaryKinds
integerValuePolicy
```

Exact fixed context: prompt `Suggest a short break`; responseLabels `[A,B]`; responseTexts `[Stretch your arms for a moment,Look away from your screen for a moment]` as two separate strings. These labels/context are authored, not measurements or model output.

All remaining explanatory string values are the FULL literal values in saved `iv57.ts`, including spelling/punctuation/spacing; they require exact comparison in complete-record binding. Do not replace them with the introductory proposal, an inventory paraphrase, a canonical producer's guessed sentence, or a different string because the numeric graph agrees. Source file strings also control every frame equation/explanation. This document gives the exhaustive key/order and role inventory without introducing a second independently editable serialized prose copy.

Exact array contents:

- rawFields: `[policyA,policyB,referenceA,referenceB,preferred,beta]`
- modelKeys: `[policy,reference]`
- responseKeys: `[A,B]`
- preferenceRoles: `[chosen,rejected]`
- coordinateKeys: `[policyA,policyB,referenceA,referenceB,beta]`
- massFields: `[sum,remaining]`
- relativeFields: `[dPolicy,dReference,delta,margin]`
- stableFields: `[negMargin,absMargin,expArgument,t,denominator,probability,complement,logPart,positivePart,loss]`
- gradientProductFields: `[negativeBeta,negativeDelta,minus,plus,betaFormal]`
- elementaryFields: `[input,output]`
- elementaryIds: actual six-record IDs listed above, in that exact order
- elementaryKinds: `[exp,exp,exp,exp,exp,log1p]`, copied from actual records

No additional root elementary field or helper textual field exists. Endpoint helpers have no texts: use their full numeric helper/steps and bind native kind/ID strings in their own elementary records, with actual endpoint prefix substitution.

### Findings, deferred source tests and bounded STOP

Source inspection found no requested shared API change and no mathematical departure from signed p14c. The owner independently reported pure-helper agreement after the FIRST save. No runtime acceptance is inferred from either review. Planned parent-owned test SOURCE should bind every record field/order/metadata and all83 aliases, both zero signs and label branches, finite-before-domain/prefix precedence, descriptor-before-finite precedence, direct trace input AND output type guards, duplicate/512-bound behavior, unknown reflection/observer propagation, complete nondefault cases and captured native occurrence arguments/results. No test code is added to this lane because the exclusive author paths exclude it.

The symmetric V3 packet builder, independent interval/native admission/exact-RN reference, canonical serialization and UI bindings remain owned by the parent/other lanes AFTER actual final-inventory adoption. Their verdicts must consume the complete saved central record and complete detached endpoint helper/steps; all actual per-call admission/pair-word/binade premises precede any zero verdict. No guarantee of cross-language leaf word parity, every-bitflip rejection, physical backend provenance or native correctness has been made.

**SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED.** This is an author static inspection status; owner review/adoption remains separate.

**IMPLEMENTATION COMPLETE — UNVALIDATED — OWNER VALIDATION REQUIRED.**

Durable compact handoff: exactly the three paths above are complete. Pure helper FIRST was saved before wrapper/final inventory; wrapper now exposes standard5root/3fault/6frame/7tensor schema, exact four primary summaries,83 once-only aliases,32 text fields,18 frames and11 tensors. Native6 each have own frames. All guards/reasons, WORD/VALUE roles, masks, signed-zero behavior, copy graphs, axes/dtypes/precision, output order and counter definitions are published above. No model change after owner's reported partial adoption. No downstream file may be treated as adopted solely because this inventory exists; owner decides and binds it.

Native lead notification limitation: this context supplied no native parent target or outer turn token. An inventory lookup with empty token returned schema rejection only, with no native message sent. No target/token was invented, no app-thread messaging used, no workaround, no nested delegation. FIRST and final completion are announced in this conversation and durably recorded here for lead pickup.

Accounting: project execution/imports/discovery/assertions/tests/checks/math scratch/NumPy/Python/TS/compiler/build/install/browser/server/a11y/offline/training/benchmark/profile/fixture generation **ZERO**, all checks **UNRUN**; native nested spawn/resume/delegation **ZERO**; Git operations/mutations **ZERO**; app-thread messages **ZERO**. Only bounded text reads, manual mathematics/source enumeration, and authorized literal writes to these three files occurred. BooksI–III untouched by this author (no integrity verification run). No other lane, no optimizer/UI, no publication/license/merge/push/release action. Backend behavior and compilation remain unverified.

**BOUNDED HANDOFF STOP — no waiting loop, no further writes or delegation.**

Owner E1 correction after author CLOSED: trace factory now captures each operand record once, validates the captured values and saves those same numeric words. Changing accessors cannot pass one value and save another. Both-side changing-accessor regression SOURCE authored; no mathematical schedule, guard reason/precedence, native occurrence, schema, count or public prose changed. All checks UNRUN.

Owner prefix clarification after author CLOSED: the initial-letter and forbidden-character checks explicitly express the same ASCII-only grammar. The earlier owner diagnosis of a non-multiline JavaScript dollar-anchor newline bypass is WITHDRAWN: ECMAScript requires actual end-of-input when the multiline flag is absent. Raw-before-prefix precedence and exact reason unchanged; trailing LF/CR/CRLF/U+2028/U+2029 regression SOURCE added. Main/endpoint prefixes, all math/schema/counts/prose unchanged.

Owner primary-source confirmation: [ECMAScript CompileAssertion](https://tc39.es/ecma262/multipage/text-processing.html#sec-compileassertion), dollar-assertion rule6–7, admits a line terminator before end only when Multiline is true. Text-only source retrieval; no browser or JavaScript check executed. Existing older non-multiline prefix guards have no confirmed bypass; the new explicit guard and rejection cases are equivalent clarification/coverage, not a claimed bug fix.
