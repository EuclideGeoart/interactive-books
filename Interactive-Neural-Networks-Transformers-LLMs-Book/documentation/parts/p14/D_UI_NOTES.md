# IV58 A2 UI — complete source inventory and durable STOP

**IMPLEMENTATION COMPLETE — UNVALIDATED — OWNER VALIDATION REQUIRED**

**SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED**

2026-10-22. Only this lane's two paths were written:
- `src/parts/p14/IV58Lab.tsx`
- `documentation/parts/p14/D_UI_NOTES.md`

Absolute Book cwd for every project read/write: `/media/mario-geometry/WD_SN7100_NVMe/coding-projects/interactive-books-worktrees/book-iv-development/Interactive-Neural-Networks-Transformers-LLMs-Book`. Writes used require_escalated for the explicitly authorized Book IV source-only task. The owner corrected the initial assignment's nonexistent `ui/` subfolder BEFORE any UI source save. The actual file is beside IV57Lab.tsx. No duplicate ui/ file or directory was created by this lane.

## Authority, actual FIRST and source scope

Read FULL AGENTS.md, master assignment, normative signed p14d, D_OWNER_DERIVATION.md, D_SPEC_PROPOSAL.md including final meanRank clarification, closed independent D_FIRST_PREPARATION.md, D_OWNER_ADOPTION.md, complete final D_AUTHOR_NOTES.md and D_TEACHING_NOTES.md. Read FULL actual rubric.ts and iv58.ts as bounded text AFTER prior independent preparation and owner adoption; no runtime parsing/imports/producer evaluation. The corrected +0.25 default A aggregate-difference anchor is adopted. No schema or mathematical decision changed.

The substantive FIRST note was actually saved before UI construction, with actual tensor/root selectors and complete manual default/reversal/tie anchors. Native FIRST notice successfully queued to supplied lead target01a15dd4-bb7c-7680-93c3-73a9dfe4da45 (submission01a16540-9e29-7c33-b318-d1724e3d6520). Complete UI source then saved at corrected path; source-schema notice queued (submission01a16545-4f4e-7723-a347-0b2b0f5b7474). No app-thread fallback or nested worker.

Read complete actual IV57Lab.tsx, LessonLab.tsx and TextLessonLab.tsx, plus the type declarations in p09/model/text.ts. A bounded source-text search found no NumericWorkbench/LabEvidence/ExerciseSet identifiers in this tree; those names were not fabricated into imports. The real house wrapper is TextLessonLab. Existing NumericControl and Exercise types are imported from LessonLab; DefinedTextResult is a type-only import. Local SavedTable/SavedOperations follow IV57's actual pattern, with no new shared API or dependencies. No UI state is added outside the existing house wrapper.

Scope reach: new exported default IV58Lab, iv58Controls and exercisesIV58; the later parent/teaching integration imports `../IV58Lab` from the chapter and mounts it once. MDX, model, canonical, oracle, fixtures, tests, registry, ledgers, packet and Git remain outside this lane. No runtime call was made to inspect the UI. No test was authored in this lane because exclusive ownership assigns all test source to the parent. Parent has the exported controls/exercise function and stable DOM selectors below for its source tests.

## Ten real controls and actual house state semantics

iv58Controls has exactly ten numeric controls, in producer raw order. Eight score controls are min0/max2/step1 with no choices/select widget. Each visible label names response, fictional annotator, criterion and exact raw key. w is min0/max1 without step, tau min0/max2 without step; the house renders their step as any. Every numeric field admits score/w/tau -0, preserved by Number parsing and the existing snapshot/presenter; integer VALUE admission does not normalize a raw word.

Owner read all step1 callers and saved the minimal shared TextLessonLab fractional guard. A2 read its actual changed lines29–49: `control.step === 1 && !Number.isInteger(value)` rejects before setState, and non-choice step1 errors request a finite integer. A2 did NOT edit shared source. Continuous w/tau and existing choice grammar remain as authored by the owner. Blank, nonfinite, out-of-range and fractional-rating drafts set invalid before setState, preserving the last valid state. result becomes unavailable while invalid; the house hides summaries, starting-state evidence, selected trace, projection, inspector, questions AND feedback. Only static intro/help and the input error remain. Repairing all drafts recomputes from complete numeric values and resets cursor. Reset restores DEFAULT_IV58. Input edits/reset/seek clear grades; expanding details leaves them intact. All of this is SOURCE evidence, not a browser assertion.

show(value) uses Object.is(value,-0) ? '-0' : String(value). All custom numeric evidence, current question values and explanations use it; the actual house wrapper uses its own equivalent presenter for summaries/trace/starting values/inspector. Decimal strings are display-only round-trip presentations. Rank/flag/category/count values retain their VALUE role; all raw numeric words and float tensor/trace copies retain WORD, including score negative zeros. There is no UI rounding fed back into the numerical graph.

## Actual saved-root bindings, complete fallback and DOM selectors

All values originate from the single defined root supplied by TextLessonLab. No evaluateRubric call, producer re-evaluation for a view, ideal-gap shortcut, re-created complement, UI arithmetic score, pass/category recount or default-state assumption exists. Render-time row/storage indices are layout indices only.

| Evidence | Actual saved source / exact order | Stable selector |
|---|---|---|
| Authored prompt/responses/provenance | texts.prompt,responseLabels,responseTexts,contextPolicy,provenance | data-rubric-prompt / response=A,B / provenance |
| All ten raw fields | rubric_Raw, paired with texts.rawFields; indices0..7 scores,8w,9tau | data-rubric-raw=raw key |
| Saved c | rubric_Complement[0]; w rubric_Raw[8] | data-rubric-complement |
| Eight products / four scores | rubric_Products[2i,2i+1], rubric_Scores[i], raw[2i,2i+1]; rows A0,A1,B0,B1 | data-rubric-score=A0,A1,B0,B1 |
| Both response means | rubric_mean_A/B saved inputs.annotator0,annotator1,two; outputs.sum; rubric_Means[0/1] | data-rubric-mean=A,B |
| Four criterion views | rubric_criterionMean_A0,A1,B0,B1 inputs; rubric_CriterionMeans/CriterionDifference/CriterionDisagreement same order | data-rubric-criterion=A0,A1,B0,B1 (suffix here is criterion) |
| Both aggregate differences/abs | rubric_Scores pairs; rubric_AggregateDifference/AggregateDisagreement A,B | data-rubric-aggregate=A,B |
| Three comparisons | rubric_rank_0/1/2 inputs.scoreA/scoreB, rubric_Ranks, texts.rankResults | data-rubric-rank=annotator0,annotator1,mean |
| Whole-root interpretation | primary outputs.meanScoreA,meanScoreB,meanRank,annotatorAgreementCategory; texts.agreementCategory | data-rubric-category |
| Six inclusive thresholds | rubric_pass_A0,A1,B0,B1,meanA,meanB saved inputs.score/tau; rubric_Passes; texts.passResults | data-rubric-pass=target |
| All six formal w sensitivities | rubric_weightGradient_A0,A1,B0,B1,meanA,meanB inputs and saved mean sums/divisors; rubric_WeightGradient order | data-rubric-gradient=target |
| All declared counts | setup.outputs after raw10, finish.outputs after summaries4; no new UI counts | data-rubric-count=setup-key / finish-key |
| Every frame | result.steps in full saved order, literal id/label/equation/explanation and all ordered numeric inputs/outputs | data-rubric-operations; data-rubric-step=id; data-rubric-operand=id-side-key |

The complete saved-operation details fallback includes setup, complement, all product/mean/criterion/rank/category/pass/disagreement/gradient operations and finish. SelectedStep is used ONLY for aria-current highlighting inside this fallback. All tables and exercises continue to use the whole current root. Source inventory is the adopted35frames/13tensors/56cells/99outputs/36texts; the UI does not derive acceptance from matching counts.

The existing TextLessonLab inspector includes every scalar alias, every text value, all13 actual tensors and every storage value, named axes, shape, dtype, precision and provenance. It presents the complete saved public record rather than a new computed explanation. Tables have captions, scoped column/row headings, keyboard-focusable named scroll regions. Native label/input, buttons, details and select trace controls supply keyboard access; the house supplies invalid alerts, radio groups, corrective live feedback and polite trace/root announcements. Scoped CSS wraps long numeric/text content, stacks narrow-screen controls/operation columns, uses existing theme variables, and disables animation/transition/smooth scroll under reduced motion. No pointer-only interaction or color-only meaning is introduced. Rendering/mobile/theme/focus/screen-reader behavior remains UNRUN.

## Exactly FIVE graded exercises — exact prompts/options/answers

Indices below are zero-based, matching Exercise.answer. There is one UI exercise array and no MDX grader. The house emits data-question=ID and radio name IV-58-ID. Every answer reveals the common corrective explanation, which addresses every offered option.

### 1. iv58-objective-proxy-behavior

Exact prompt:
> For the authored prompt “Suggest a short break”, response A “Stretch your arms for a moment” and response B “Look away from your screen for a moment”, what distinguishes a training objective, this rubric proxy and observed behavior?

Exact options, in order:
0. A high fictional rubric score is observed safe model behavior, so no separate observation is needed
1. IV57 defines a training objective; this invented rating matrix defines an evaluation proxy; observed behavior needs an actual specified observation
2. The ratings 0, 1 and 2 are response probabilities or IV57 log-probabilities, so maximizing them is the same objective

Answer1. Feedback distinguishes the objective/proxy/observation meanings, explains that authored text and fictional ratings are no actual observation, corrects the false safety inference in0, and corrects the probability/log-probability/loss substitution in2.

### 2. iv58-default-axes-products-mean

Exact prompt:
> Fixed default: criterion order [clarity, context fit], ratings A0=[2,0], A1=[1,2], B0=[0,2], B1=[2,1], w=3/4 and tau=5/4. Raw ratings have axes [Response=2, Annotator=2, Criterion=2]. Which A1 products, A1 score and response A mean are correct?

Exact options:
0. Products 3/4 and 1/2; A1 score 5/4; A mean 11/8
1. Products 3/2 and 0; A1 score 3/2; A mean 3/2
2. Products 3/4 and 1/2; A1 score 5/4; A mean 11/4

Answer0. Feedback explicitly calculates c1/4, A1 products(3/4)×1 and(1/4)×2, A1 sum5/4, A0sum3/2 and Amean(3/2+5/4)/2=11/8. Option1 confuses the annotator axis; option2 leaves the sum undivided. Shapes are products[2,2,2],scores[2,2],means[2]. All fixed case values are hand-derived, fully stated and separate from the learner's current edits.

### 3. iv58-reversal-inclusive-tie

Exact prompt:
> Two fixed cases both use clarity/context-fit ratings A0=[2,0], A1=[1,2], B0=[0,2], B1=[2,1] and tau=5/4. Case R uses w=1/4; case T uses w=1/2. Which mean ranks and mean threshold flags follow?

Exact options:
0. R: A mean 11/8 beats B mean 9/8, only A passes. T: both means 5/4 tie and both pass
1. R: A mean 9/8, B mean 11/8, only B passes. T: both means 5/4 tie but neither passes because passing requires a strict inequality
2. R: A mean 9/8, B mean 11/8, only B passes. T: both annotators and both means tie; both means 5/4 pass at equality

Answer2. Feedback gives R’s A scores[1/2,7/4]/mean9/8 and B[3/2,5/4]/mean11/8; option0 swaps R with default w3/4. For T it compares1vs1 and3/2vs3/2 and averages to5/4 for both. Inclusive >= corrects option1. Ties do not imply threshold failure, and changing weights did not change response texts.

### 4. iv58-current-whole-root — exact templates and all branch rules

Exact prompt template, with ordinary interpolation of the bindings below:
```text
Current whole saved root: ${rawDescription}. Mean A=${show(o.meanScoreA)}, mean B=${show(o.meanScoreB)}, meanRank=${show(o.meanRank)}. Annotator ranks=[${ranks.slice(0, 2).map(show).join(', ')}]; annotatorAgreementCategory=${show(o.annotatorAgreementCategory)} (${categories[o.annotatorAgreementCategory]}). Saved flags [A0,A1,B0,B1,meanA,meanB]=[${passes.map(show).join(', ')}]. Which statement combines the current mean rank and mean threshold flags correctly? Read this complete root independently of the selected trace step.
```

Exact option templates in order:
```text
0: A has the higher mean; ${meanPasses}. This describes the rubric, without a safety conclusion.
1: The two means tie; ${meanPasses}. This describes the rubric, without a safety conclusion.
2: B has the higher mean; ${meanPasses}. This describes the rubric, without a safety conclusion.
3: ${meanOrder}; ${reversedPasses}. This describes the rubric, without a safety conclusion.
```

Exact selectors and text rules:
- o=result.outputs of the WHOLE root, not a selected frame; raw=rubric_Raw.values; ranks=rubric_Ranks.values; scores=rubric_Scores.values; passes=rubric_Passes.values.
- fields=result.texts.rawFields; categories=result.texts.agreementCategoryLabels. rawDescription is fields.map((field,i)=>`${field}=${show(raw[i])}`).join(', '), including all ten actual raw values in producer order.
- meanPasses is `mean A ${passes[4] === 1 ? 'passes' : 'fails'} and mean B ${passes[5] === 1 ? 'passes' : 'fails'} tau=${show(raw[9])}`.
- reversedPasses is `mean A ${passes[4] === 1 ? 'fails' : 'passes'} and mean B ${passes[5] === 1 ? 'fails' : 'passes'} tau=${show(raw[9])}`. It is an intentionally incorrect text distractor; it does not change any numeric value.
- meanOrder is `A has the higher mean` when o.meanRank===1; `B has the higher mean` when o.meanRank===-1; otherwise `The two means tie`.
- answer=o.meanRank===1 ?0 :o.meanRank===0 ?1 :2. Category and threshold labels are read from saved decisions; the UI never recomputes comparisons, flags, ideal gaps or category. Option3 is always incorrect because it flips both saved mean flags.
- passEvidence is `[...scores,o.meanScoreA,o.meanScoreB]` zipped with texts.thresholdTargetKeys and passes: `${target}: ${show(score)} >= ${show(raw[9])} gives ${passes[i]}`, joined with `; `. This is numeric evidence presentation, not a new comparison operation.

Live feedback includes saved mean operands and meanRank; explains which of0/1/2 matches and why3 flips flags; lists all six score/tau/flag records; lists each annotator's saved A/B operands and rank; and names the saved category independently of the mean rank. It defines all four categories and corrects safety, default, ideal-gap and trace-cursor assumptions. Neither exercisesIV58 nor its answer calculation receives selectedStep. Invalid drafts invoke no exercise generation under actual house semantics.

Manual branch anchors for owner tests, not execution: default meanRank1→answer0, flags[1,1,0,1,1,0],category1; full R meanRank-1→answer2, flags[0,1,1,1,0,1],category1; full T meanRank0→answer1, flags[0,1,0,1,1,1],category0; full C2 meanRank0→answer1, annotator ranks[-1,0],category2. Current edits with same-strict category3 still use the actual meanRank and actual flags; the category is never substituted for meanRank. All score/w/tau -0 presentations retain '-0'; comparisons remain the producer’s saved numeric decisions. Equality, tau0/tau2, negative-zero, same-strict, both-tie, opposite-strict and one-tie cases all follow those same finite branch selectors, with no assumed default ratings or universal reversal rule.

### 5. iv58-rounded-graph-limits

Exact prompt:
> Both fixed counterexamples use clarity/context-fit ratings A0=[2,0], A1=[1,2], B0=[0,2], B1=[2,1] and tau=5/4. C1 uses u=2^-55 and w=1/8+3u. C2 uses w=1/2-2^-54. Which rule remains valid for binary64 evaluation and the rubric’s limits?

Exact options:
0. Simplify every A1 score to 2-w; the real formula guarantees the same stored number, so a proxy pass establishes safe behavior
1. Replay the saved complement and both products, compare actual stored scores, and keep proxy consistency separate from observed behavior or safety
2. Whenever w differs from 1/2, both annotators must have opposite strict orders; use the sign of the ideal mean gap and ignore rounded ties

Answer1. Feedback gives C1 saved c7/8-4u and actual A1=15/8-8u versus simplified15/8, with the4u complement grid and8u output grid reasoning. C2 saved c1/2 gives annotator0 A=1-2^-53 versus B=1 (B higher), annotator1both3/2(tie),bothmeans5/4; ranks[-1,0,0]/category2. The first option discards actual rounded operands and invents safety; the last ignores the concrete rounded tie. Complete graph consistency authenticates neither physical model execution nor rubric validity. No sixth exercise exists; cancellation and score-only finite differences are ungraded teaching evidence.

## Source review, deferred checks and bounded STOP

Manual source reread of the saved UI confirmed the ten controls in raw order, exactly five returned exercise objects, correct actual frame/tensor/text selectors, once-saved root evidence, explicit -0 presenters, all35-frame fallback, all-criterion versus aggregate views, both mean sums/divisors, six formal sensitivities and current-root question independent of trace selection. No parser/AST/assertion/typecheck/render/test/check execution occurred. The owner-authored shared fractional guard was inspected as text after its save; A2 requests no further shared changes.

Runtime/types/rendering/keyboard/mobile/light-dark/reduced-motion/screen-reader/offline/whole-record/cross-language/finite-difference/transport/protected-book integrity checks all UNRUN. Parent owns integration/MDX mount/acceptance tests/actual packet/registry/ledgers/Git and final source review. No V3 verdict, optimizer, model run, training, untraced pass count, agreement probability or alignment/safety measurement was introduced. The source-only count remains the supplied57/66chapters,285exercises,13wholeParts until the owner’s separate integration gate. No PartXV source before wholeXIVcommit.

Accounting: project imports/discovery/AST/checks/assertions/numerical programs/scratch/Python/NumPy/TS/build/install/server/browser/Playwright/screenshots/a11y/offline/profiling/training/fixture-generation executions0. Git commands/mutations0; nested spawn/resume/delegation0; app-thread messaging0; BooksI–III writes0. Only bounded text reads, manual mathematics and the two authorized literal source/note writes. No push/merge/publication/license action.

**BOUNDED DURABLE HANDOFF / STOP BEFORE COMPACTION.** Both exclusive files are saved; no pending background task, polling, idle waiting, nested work, scope expansion or additional polish. Lead may read the full UI and this complete exercise/binding packet, adopt/integrate/test later and close this worker. IMPLEMENTATION COMPLETE — UNVALIDATED — OWNER VALIDATION REQUIRED applies only to this bounded A2 UI deliverable.
