# IV55 A2 UI and five-question binding contract

2026-10-22. Absolute Book root: `/media/mario-geometry/WD_SN7100_NVMe/coding-projects/interactive-books-worktrees/book-iv-development/Interactive-Neural-Networks-Transformers-LLMs-Book`.
Basis: whole-XIII `3bd6bcd202d24bc6fe3d708eed469162b0d6c482`, locked `feature/book-iv-implementation`, signed `documentation/dispatch/p14a.md`, full spec/owner derivation/corrected 201-line FIRST, actual complete adopted transfer.ts/iv55.ts/A_AUTHOR_NOTES and formal A_OWNER_INTEGRATION adoption. Historical unsigned/paper-only gates are superseded by that adoption; no runtime clearance is added.

**The complete actual UI and all five exercises were saved FIRST in `src/parts/p14/IV55Lab.tsx`, before this note.** Owner/C2/D2 may bind the source now. Only two files are owned/written in this lane: that UI and this note. No model, A_AUTHOR_NOTES, canonical, authority, fixtures, tests, chapter, shared source, registry or manifest changes belong to A2.

**SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED.** All executable checks UNRUN. Exactly five questions: intuition, arithmetic/shape, arithmetic/update, live whole-root interpretation, transfer/memorizer counterexample. Zero-based answers in display order: **[1,0,1,1,2]**.

## Exact question IDs, prompts, options, answers and explanations

The following is a verbatim text copy of the complete saved `exercisesIV55` function. Template interpolation defines the exact LIVE prompt/options/explanation for each current root, not a default-only literal. `o=result.outputs`; `show` is `Object.is(value,-0)?'-0':String(value)`. No grader reads local cohort/stage/sample/coordinate state or the selected trace step. The only derived display predicate compares first/final saved ADAPT weights numerically; it performs no training or objective arithmetic.

```tsx
export function exercisesIV55(result: DefinedTextResult): Exercise[] {
  const o = result.outputs;
  const unchanged = ['adapt', 'fresh'].every(key => {
    const weights = result.tensors.find(record => record.id === `${key}_StageWeights`)!.values;
    return weights.slice(-4).every((value, j) => value === weights[j]);
  });
  const movement = o.updates === 0
    ? 'Here updates=0: both ADAPT starts are evaluated with diagnostic gradients and no ADAPT transition.'
    : o.eta === 0
      ? 'Here η is zero: all requested transitions and evaluations remain counted although weight magnitudes do not move; saved zero signs are still retained.'
      : unchanged
        ? 'Here both ADAPT final weight vectors equal their starts numerically despite requested transitions. Very small positive η can round away changes; an update count does not certify a strict loss decrease.'
        : 'Read the saved final losses directly. Requested transitions do not by themselves certify a strict loss decrease or a universal advantage from preparation.';
  return [
    { id: 'iv55-transfer-meaning', prompt: 'In this lab, what changes when the prepared network moves from PRE to ADAPT?',
      options: ['The hidden ReLU features are learned again and validation targets supply the gradient', 'The target rule changes from copying the features to Tφ; the actual final PRE weights are copied as the ADAPT start, and the selected readout weights may then change', 'A historical language-model checkpoint is loaded and its token accuracy is measured'], answer: 1,
      explanation: 'PRE learns two numeric feature-copy outputs from zero. ADAPT wants a different pair of numeric outputs on the same inputs and fixed features. Prepared ADAPT copies the actual final PRE weights; fresh ADAPT starts at zero with the same ADAPT labels, η, scope and update count. Only training errors drive gradients. No hidden feature or Transformer is trained here.' },
    { id: 'iv55-fixed-pre-shapes-loss', prompt: 'Fixed case: preUpdates=1, updates=0, scope=0, η=1/2 (PRE η is also fixed at 1/2). At PRE stage 1, W=diag(5/32,5/32). For x=−1, what are the prediction, sample loss and four-sample row-batch prediction shape?',
      options: ['[0,5/32], 729/2048, and [4,2] from F:[4,2] times Wᵀ:[2,2]', '[5/32,0], 729/1024, and [2,4] from W times F without a transpose', '[0,5/32], 729/8192, and [4,1] because both outputs share one loss'], answer: 0,
      explanation: 'φ=[0,1]ᵀ. Four products give output0=0+0=0 and output1=0+5/32=5/32. PRE target=[0,1], so errors=[0,−27/32], squares=[0,729/1024], halves=[0,729/2048], and their sum is 729/2048. This is one sample, before averaging four sample losses. Four feature rows times the transposed readout give four rows of two outputs. The PRE training mean is 3645/16384.' },
    { id: 'iv55-fixed-frozen-proposals', prompt: 'Fixed case: preUpdates=2, updates=1, scope=1, η=1/2. Prepared ADAPT starts at W=[295/1024,0,0,295/1024] with mathematical gradient [−3645/16384,−5/32,+5/32,−3645/16384]. What is the simultaneous committed W in row-major order?',
      options: ['[13085/32768,5/64,−5/64,13085/32768], because a nonzero derivative unfreezes its weight', '[13085/32768,0,0,13085/32768], because effective=[−3645/16384,+0,+0,−3645/16384] and frozen commits copy their old words', '[295/1024,0,0,295/1024], because freezing two entries disables the entire optimizer'], answer: 1,
      explanation: '295/1024−(1/2)(−3645/16384)=9440/32768+3645/32768=13085/32768 for each diagonal. Mathematical cross derivatives still exist, but their effective gradients are +0. All four delta/proposal calculations use the same old state; the disabled coordinates commit the old value, including its zero sign, rather than an invented reset. A final diagnostic evaluation follows with no extra update.' },
    { id: 'iv55-current-root-interpretation', prompt: `Current whole saved root: preUpdates=${o.preUpdates}, updates=${o.updates}, scope=${o.scope}, η=${show(o.eta)} (PRE η=${show(o.preEta)}). Final ADAPT validation: prepared=${show(o.fineTunedValidationLoss)}, fresh=${show(o.freshValidationLoss)}, memorizer=${show(o.memorizerValidationLoss)}; train: prepared=${show(o.fineTunedTrainLoss)}, fresh=${show(o.freshTrainLoss)}, memorizer=${show(o.memorizerTrainLoss)}. Saved stages=${o.stageCount}, optimizer batches=${o.optimizerBatches}, gradient rows=${o.gradientRowContributions}, gradient products=${o.gradientProducts}. Which reading is justified? Local inspection does not change this case.`,
      options: ['Every requested batch strictly improves held-out loss, even when η=0 or too small to change a stored weight', `Prepared and fresh use the same ADAPT objective and settings. The ${o.stageCount} saved stages include three final diagnostic gradients; ${o.optimizerBatches} optimizer batches use training errors. The memorizer copies matching labels and otherwise keeps saved unadapted predictions.`, 'The PRE loss and ADAPT loss measure identical targets, and dictionary comparisons count as neural forward passes'], answer: 1,
      explanation: `${movement} ${o.preUpdates === 0 ? 'preUpdates=0 means no pretraining occurred; prepared and fresh have the same numerical initialization.' : `PRE really performs ${o.preUpdates} updates at fixed η=0.5 before its weights are copied.`} The current root has PRE/prepared/fresh stage counts ${o.pretrainingStages}/${o.preparedAdaptStages}/${o.freshAdaptStages}; ${o.gradientRowContributions} counts four training rows per gradient batch, whereas ${o.gradientProducts} counts sixteen coordinate-by-row multiplications per batch. All four mathematical gradients exist, with ${o.trainableAdaptParameters} enabled ADAPT weights. Final diagnostics and dictionary scans add no SGD batches. Positive subnormal η may leave stored values unchanged; inspect actual losses without assuming strict improvement. These authored rays do not establish a population result.` },
    { id: 'iv55-fixed-memorizer-counterexample', prompt: 'Fixed case: preUpdates=2, updates=1, scope=0, η=1/2. The dictionary has ADAPT training loss 0 and validation loss 3967925/33554432, while fine-tuned validation is 2892617325/34359738368. What does the lookup demonstrate?',
      options: ['Zero training loss proves the dictionary learned the ADAPT rule on all inputs and needs no extra storage', 'Every memorizer has worse population performance, and the four held-out magnitudes prove universal transfer', 'Training-label copies can fit all four keys exactly while the four missing keys retain unadapted saved PRE predictions; training fit alone does not guarantee held-out adaptation'], answer: 2,
      explanation: 'All eight queries compare all four keys: 32 comparisons, four matches and four misses. Hits copy a dictionary target pair at physical flat positions 3j+1 and 3j+2; misses copy that same sample’s saved final-PRE pair at 2s and 2s+1. Its twelve extra numeric slots are four keys plus eight target values, alongside four retained prepared weights. No extra neural forward or SGD step is performed. The held-out grid tests only rescaled versions of the same two feature rays, not a population or a universal transfer benefit.' },
  ];
}

```

## Stable controls and selectors for matching

Exports: default `IV55Lab`, `iv55Controls:NumericControl[]`, `exercisesIV55(result:DefinedTextResult):Exercise[]`.
House `TextLessonLab` receives `id="IV-55"`, exact title **Pretraining, Fine-Tuning and Transfer**, a spread of DEFAULT_IV55, `textControls={[]}`, `derive={deriveIV55}`. Raw controls appear in exact order preUpdates,updates,scope,eta. First three are native selects; eta is the native number control with min0/max2/step any. PRE eta remains fixed0.5, always full scope. No raw memorizer control.

| Selector | Meaning |
|---|---|
| `[data-lesson="IV-55"]` | House lab root |
| `#IV-55-preUpdates`, `#IV-55-updates`, `#IV-55-scope`, `#IV-55-eta` | Four raw controls in that order |
| `#IV-55-error` with role alert | House invalid draft/derive error; projection/questions absent while unavailable |
| `#IV-55-trace`, `[data-selected-step]` | House trace cursor and selected frame |
| `[data-output="fineTunedValidationLoss"]`, freshValidationLoss, memorizerValidationLoss, trainableAdaptParameters | House first four summary outputs, in adopted order |
| `#IV-55-cohort` | Local inspection: 0 PRE,1 prepared ADAPT,2 fresh ADAPT |
| `#IV-55-stage` | Local evaluated stage within the selected cohort |
| `#IV-55-sample` | Local index0..7, train0..3 then validation0..3 |
| `#IV-55-coordinate` | Local index0..3, W00,W01,W10,W11 |
| `[data-transfer-case]` | Exact current raw case and stored/enabled count |
| `[data-transfer-stage="pre-0"]` etc. | Saved stage row; values pre-s/adapt-s/fresh-s |
| `[data-transfer-final="prepared"]`, fresh, memorizer | Whole-root final ADAPT comparison rows |
| `[data-transfer-zero-policy]` | P0/U0/eta0 or positive-eta-rounding explanation |
| `[data-transfer-inspection]` | Polite atomic local selection status |
| `[data-transfer-selected-step="<id>"]` | Independently selected house trace frame ID |
| `[data-transfer-sample="0"]` ..7 | All eight same-state prediction/target/loss rows |
| `[data-transfer-gradient="0"]` ..3 | All four math/effective gradient rows |
| `[data-transfer-update="0"]` ..3 | Four actual proposal rows; only if a next update exists |
| `[data-transfer-no-update]` | Final diagnostic-only branch, no invented Update tensor read |
| `[data-transfer-dictionary="0"]` ..3 | Actual four Dictionary rows |
| `[data-transfer-selection="0"]` ..7 | Nine saved selection fields per sample |
| `[data-transfer-comparison="0-0"]` ..7-3 | All 32 comparison rows inside native details |
| `[data-transfer-memorizer-limit]` | Actual zero train/unadapted held-out counterexample |
| `[data-transfer-work="<outputKey>"]` | Every39 WORK keys plus frames/tensorCount, copied from whole root |
| `[data-transfer-geometry]` | Real half-loss identity and two-ray limitation |
| `[data-transfer-step="<id>"]` | Saved operation article; aria-current=step only when its ID matches trace cursor |
| `[data-question="<questionID>"]` | House graded fieldset; exact five IDs above |
| `input[name="IV-55-<questionID>"]` | Three house radio options in source order; zero-based answers above |

Initial local inspection is prepared ADAPT/stage0/sample0/coordinate0. All local selectors are bounded BEFORE dependent reads for every new root. In particular cohort is bounded before choosing StageMetrics; stage is bounded by the CURRENT selected cohort's saved stage count before composing any stage prefix. Reducing either preUpdates or updates, or switching from a longer to shorter cohort, cannot read a removed stage. The stored choice may remain higher and later reappear when a longer trajectory exists; the displayed/used index is always the bounded one.

## Exact table captions and named keyboard regions

Each SavedTable has a semantic caption, scoped column headers and scoped row headers, wrapped in `div.table-scroll`, `tabIndex=0`, `role=region`, `aria-label` exactly equal to its caption. Native details progressively disclose the larger arithmetic tables; no plot, animation or second calculation engine is needed. For template captions, key=pre/adapt/fresh, stage is the bounded current stage, coordinate resolves to W00/W01/W10/W11.

1. `PRE objective only: every saved stage and weight`
2. `ADAPT objective: every saved prepared and fresh stage and weight`
3. `Whole current root: final ADAPT comparison`
4. `${key} stage ${stage}: all eight samples, targets, predictions and losses`
5. `${key} stage ${stage}: four products and two output sums per sample`
6. `${key} stage ${stage}: targets, errors, squares, halves and sample sums`
7. `${key} stage ${stage}: four mathematical and effective gradients`
8. `${key} stage ${stage}: four training contributions to ${names[coordinate]}`
9. `${key} update ${stage+1}: four proposals from the same old W` (only before a real update)
10. `Memorizer: four actual dictionary rows`
11. `Memorizer: all eight selections and physical source indices`
12. `Memorizer: all 32 comparisons and first-match decisions`
13. `Memorizer: all eight ADAPT losses from selected predictions`
14. `Whole current root: actual work and record counts`

## Binding/branch facts available to C2 and D2

- PRE table alone measures the feature-copy objective. Prepared/fresh stage rows and all three final comparison rows measure ADAPT. No apples-to-oranges loss comparison is implied. Every saved stage contains actual four-coordinate W and independently computed train/held-out means; final gradients are diagnostic with no extra step.
- Eight sample rows show Data's actual x/features/BOTH target pairs, selected-cohort two-output predictions and current-task sample loss. Expandable forwards show all four products and two sums for every row. Loss tables show all nine actual fields and SavedOperations show all operands/partials of both four-sample reductions. No /8 after summing output half-losses.
- Full four math/effective gradients and mask values are copied from actual tensors. The selected coordinate shows all four actual training contributions and ordered partial sums. Update table uses actual seven-field rows old/mathematical/effective/enabled/delta/proposed/committed. Freeze always copies OLDWORD, not forced zero. Exact initialization, mask, Stats, selected coordinate update and simultaneous commit are visible as saved records.
- Diagnostic branch uses actual Stats.hasNextUpdate. When false, Update is never read and no proposal/extra next state is shown. Both U0 ADAPT starts and P0 PRE start therefore remain valid inspectable diagnostics.
- Dictionary uses actual [4,3] rows, all32 [8,4,5] comparison rows and all8 [8,9] selections. The eight computed selector/index/source/prediction outputs are preserved. Source kind0 indexes physical Dictionary positions3j+1/+2 (skipping x), kind1 indexes saved final-PRE Predictions2s/+1. Selected operation inputs expose matchedDictionary0/1 only on hits; misses have no fabricated matching operand. First-match policy and all four comparisons after a hit are explicit. Memorizer losses/means are copied actual independently calculated records; no fake forward/SGD call.
- P0 explicitly says no pretraining and equal numerical starts. U0 explicitly says no ADAPT transition. Signed eta0 still counts requested transitions/evaluations; a positive subnormal eta can leave represented weights unchanged. LIVE feedback reads the entire root and compares numeric saved first/final states; it never demands a universal strict improvement, and does not confuse numeric equality with signed-word identity.
- All39 actual work fields plus frame/tensor counts are displayed. In particular gradientRowContributions=4S is not gradientProducts=16S; four rows are reused across four coordinate contractions. PRE/prepared/fresh stage counts, three diagnostic batches, eta0 batches and zero memorizer neural/gradient/optimizer counts remain distinct. `finish` operands/outputs are available as a whole-root saved-operation detail.
- Exact scalar display is local Object.is(-0) preservation followed by String: no decimal rounding enters computation. Every derived value in UI comes from saved tensors, frame operands or root outputs; local arithmetic only indexes bounded storage and compares saved state for feedback.

## Beginner mathematics and limits

UI introduces parameter/readout/cohort/target/feature/loss/gradient/eta/mask before their detailed tables, explains phi columns [2,1], W[2,2], prediction[2,1], row-major00/01/10/11 and batch F[4,2] W-transpose[2,2] ->[4,2]. It distinguishes this two-output regression from IV52 token cross-entropy and keeps hidden features fixed.

The fixed default worked detail states ALL raw inputs P2,U1,scope0,eta1/2. It supplies PRE initial sample operations/ordered mean, both actual PRE updates to295/1024, signed ADAPT targets, prepared errors/squares/halves/mean, all four fine gradients, simultaneous fine weights, a full fine sample forward/loss/mean, fresh and diagonal comparisons, dictionary fallback and feature-Gram derivation. Those are explanatory hand fractions, never data fed into the producer. Current tables remain root-dependent after edits. PRE first diagonal5/32, second295/1024; default full fine diagonal13085/32768/cross+5/64,−5/64. Default fine/fresh/memorizer validation fractions agree with the signed owner derivation and corrected independent FIRST.

Real Htrain=5I/16, Hvalidation=5I/32 explains Lvalidation=Ltrain/2 for any fixed W under either homogeneous matrix target; actual independent means can round. The dictionary is a different lookup rule, so its training-zero/held-out relation does not inherit that identity. Same-two-ray rescaling tests no new directions/nonlinearities/distribution/population. No universal benefit, non-memorization certificate, LLM training, cognition, alignment, safety, bytes or timing claim is made. The IV56 bridge says a tiny low-rank factorization need not save parameters.

Scoped centered-gradient prose does not widen the adopted proof: eta positive0.5, PRE stages0..P, prepared/fresh ADAPT stages0..min(1,U), enabled coordinates, h2^-12; corrected fresh old n1 and next2^-6 remain in the adopted numerical notes. No FD/derivation/test is executed by this UI authorship.

## Source-only review and integration boundary
Owner static type correction applied before handoff: platform TensorRecord.values has generic `(number | boolean)[]` storage, but the adopted IV55 tensor contract is entirely numeric. The local `values(id)` accessor narrows the actual saved array with `as number[]`, matching IV54. This adds no Number coercion, numeric recomputation, guard or runtime execution. Owner accepted the mathematics and answer vector [1,0,1,1,2]; no typecheck was run.


Read as bounded text: full signed dispatch, spec, owner derivation, corrected complete FIRST, full actual helper/wrapper/inventory, formal owner adoption, TextLessonLab, full IV54Lab and relevant shared display/focus/table/reduced-motion styles. The source was manually matched to actual tensor suffixes, frame IDs, key order and strides. Adopted inventory remains K=P+2U, S=K+3; frames112+29K (default228/max373), tensors52+12K (default100/max160), outputs904+174K (default1600/max2470),76 summaries,35 texts. UI does not replace or serialize that root.

House behavior is reused: raw invalid drafts produce the labeled role=alert; raw edits/reset/trace navigation clear answers, local inspection does not. All controls have native labels and normal keyboard behavior. Scroll regions retain house focus outline; local responsive layout uses house theme tokens and single-column small-screen controls; reduced motion disables local animation/transition/smooth scrolling and the UI introduces no animation. These are source properties only, not an accessibility/browser pass.

No shared integration request is needed. Owner/C2 owns chapter and actual canonical/Python panels; A2 adds no CLI panel, registry entry, test or later chapter. The chapter import should use this default IV55Lab and describe these exact five questions/selectors; parent owns test-source matching and final adoption. No accepted chapter count or source commit is claimed by this lane.

## Bounded handoff

**IMPLEMENTATION COMPLETE — UNVALIDATED — OWNER VALIDATION REQUIRED.**
Changed paths (absolute):

- `/media/mario-geometry/WD_SN7100_NVMe/coding-projects/interactive-books-worktrees/book-iv-development/Interactive-Neural-Networks-Transformers-LLMs-Book/src/parts/p14/IV55Lab.tsx`
- `/media/mario-geometry/WD_SN7100_NVMe/coding-projects/interactive-books-worktrees/book-iv-development/Interactive-Neural-Networks-Transformers-LLMs-Book/documentation/parts/p14/A_UI_NOTES.md`

All runtime/module imports/assertions/tests/numerical scratch/Python/NumPy/oracle/fixture generation/TS/typecheck/compiler/build/install/server/browser/Playwright/screenshots/a11y/offline/benchmark/profile/training execution UNRUN. No authored source was imported/executed. Runtime/heavy execution=0; nested delegation/resuming/spawning/app-thread messaging=0; Git mutations=0. Books I–III, old kernels/shared sources, IV08/25 and all other owned lanes untouched by A2. IV08/25 remain source-protected, not runtime-frozen. Known risks: compilation, rendered behavior, keyboard/a11y and grading/runtime parity have not been validated. No new human runtime approval requested.

**SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED. NO-WRITE HANDOFF STOP.**
