# IV52 A2 — actual UI publication and binding inventory

**SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED.** Actual first UI publication: `src/parts/p13/IV52Lab.tsx` and `src/parts/p13/TrainingView.tsx` are saved, with exactly five corrective graded questions below. This note is available to B2/C2/D for source binding immediately; no app-message workaround is used. This is source publication in the locked checkout, not a runtime or chapter acceptance claim.

Root `/media/mario-geometry/WD_SN7100_NVMe/coding-projects/interactive-books-worktrees/book-iv-development/Interactive-Neural-Networks-Transformers-LLMs-Book`; branch `feature/book-iv-implementation`; baseline HEAD `a2229ed22946a998cb325cd469123c23b4c2d1cc`. Counts remain source51/255/12 until the owner’s separate IV52 gate. Runtime executions 0. Nested agents 0.

A2 writes exactly `src/parts/p13/IV52Lab.tsx`, `src/parts/p13/TrainingView.tsx`, and this note. Adopted `model/training.ts`, `model/iv52.ts`, `B_AUTHOR_NOTES.md`, IV51 helper, old kernels, shared shell, chapter, tests, Python, oracle and fixtures are read-only. Human says predecessor A is owner-adopted and CLOSED before this A2 transfer. No Git mutation, delegation, worktree, message, push, merge, release or deploy occurs here.

## Exactly five actual graded questions — published before final inventory

Conventional named exports are `exercisesIV52(result: DefinedTextResult): Exercise[]` and `iv52Controls: NumericControl[]`; root default export `IV52Lab` uses `TextLessonLab` and `deriveIV52`. There is no second graded set. The following is the actual saved question source, copied textually from IV52Lab, retaining every ID, full prompt, three options, zero-based answer and corrective explanation. Template substitutions use only the named current record values; no inspection selector enters this function.

```tsx
export function exercisesIV52(result: DefinedTextResult): Exercise[] {
  const o = result.outputs;
  const setup = result.steps.find(step => step.id === 'optimizer_setup')!;
  const adam = setup.inputs.optimizer === 1, zeroEta = setup.inputs.eta === 0;
  return [
    { id: 'iv52-readout-only', prompt: 'What is actually trained in this lab’s one language-model training step?',
      options: ['All embeddings, attention projections and feed-forward weights', 'Ten readout U weights and five biases, using saved fixed encoder features Y', 'The tokenizer merge rules, by differentiating the greedy predictions'], answer: 1,
      explanation: 'The fifteen readout coordinates turn fixed Y features into class logits. Actual target losses produce their gradients and one simultaneous update. Embeddings, attention, RoPE, normalization and the 2×3×2 feed-forward network stay fixed. Tokenization is deterministic preprocessing, and greedy predictions never replace the observed targets.' },
    { id: 'iv52-reset-hand-case', prompt: 'At reset (A=a, B=b, merges=0, batch=2, all masks=1), let α=1/√5, d=1/2+α, r=d/√(1+d²), A*=1+α+r and Z=exp(A*)+exp(−α)+1. Which hand calculation matches the actual starting case?',
      options: ['Two EOS targets; N=2; Yₐ=(A*,−α), Yᵦ=(−α,A*); each NLL and the mean equal ln Z in exact real arithmetic', 'Four targets including the two given first pieces; N=4; mean=ln Z/2', 'Two targets; N=2; a single old forward has Y shape [2,1,2] because the two documents share its batch axis'], answer: 0,
      explanation: 'The saved sequences are [97,512] and [98,512]. Each first piece is given, so each isolated B=1 forward has one input and one EOS target. Each Y has shape [1,1,2]. The default logits are (A*,−α,0) and (−α,A*,0); the EOS target logit is zero, giving NLL=ln Z. Adding those two losses and dividing by N=2 leaves ln Z. These hand expressions describe exact real arithmetic; the saved model evaluates in binary64.' },
    { id: 'iv52-live-masked-mean', prompt: `For the current saved starting case (all selected real rows, independent of inspection selectors), lossSumBefore=${o.lossSumBefore}, N=${o.validTargets}, predictionRows=${o.predictionRows}, and meanNLLBefore=${o.meanNLLBefore}. Which rule produced this mean?`,
      options: ['Treat N as the document count and weight document means equally, even when included target counts differ', `Add mask×NLL in A-then-B position order, then divide the saved sum ${o.lossSumBefore} once by the saved included-target count ${o.validTargets}`, 'Treat mask=0 as deletion of the neural row and its probability, while dividing by all real prediction rows'], answer: 1,
      explanation: `The saved before_mean divides lossSumBefore=${o.lossSumBefore} by validTargets=${o.validTargets}, giving meanNLLBefore=${o.meanNLLBefore}. The count visits only selected real rows; unused mask slots and unselected B add nothing. A masked row retains its real forward, probabilities and NLL but adds zero weighted loss and zero logit gradient. N=0 is unavailable before neural work, rather than an empty mean of zero. Equal-length defaults can hide the error in averaging document means.` },
    { id: 'iv52-live-optimizer-state', prompt: `For the current saved starting case, optimizer=${adam ? 'Adam (1)' : 'SGD (0)'}, η=${setup.inputs.eta}, tAdam after=${o.tAdam}, completedUpdates=${o.completedUpdates}. Which update mechanism and state claim is correct, independently of the inspected parameter?`,
      options: [adam ? `Adam computes m/v and bias corrections, divides by sqrt(vHat)+ε, and updates all coordinates from the same old gradient; tAdam=1 and completedUpdates=1.${zeroEta ? ' Here η=0 preserves weights while moments are still computed.' : ' A loss decrease is not guaranteed.'}` : `SGD uses θNew=θ−ηg simultaneously; unused m/v stay zero, tAdam=0 and completedUpdates=1.${zeroEta ? ' Here η=0 preserves weights but still completes one update.' : ' A loss decrease is not guaranteed.'}`,
        'Both optimizers use θNew=θ−ηg without moments; every available step leaves all counters at 0',
        'Each coordinate is changed before the next gradient is recomputed; η=0 cancels the update and all state work'], answer: 0,
      explanation: `${result.texts.updatePolicy} Every coordinate uses the same old θ and gradient vector. ${adam ? 'Adam retains its actual moment products, powers, corrections, corrected moments and denominator; ε is added after the square root. Its zero-moment first-step simplification in exact arithmetic does not replace the recorded operations.' : 'SGD records η×g then θ−delta; no Adam correction arithmetic is performed.'} ${zeroEta ? 'Zero learning rate does not mean an unavailable objective or a cancelled completed-update counter.' : 'Updated loss is actually recomputed on the same Y; its sign is not forced.'}` },
    { id: 'iv52-transfer-loss-increase', prompt: 'Transfer: set A=a, B=aa, merges=0, batch=2; mA0=mA1=mB0=1, mB1=0; all U=0; biases=[1,−4,−1,0,0]; η=1, SGD. Which conclusion follows from the fixed-feature counterexample?',
      options: ['A valid gradient guarantees the masked mean decreases for every η in [0,1]', 'Discard the masked B row and clamp the new b1 to −4 so the result fits the raw editor', 'The exact-real masked mean increases, and updated b1=−4−P(b)<−4 is a valid finite derived weight'], answer: 2,
      explanation: 'The two included rows share the actual position-zero Yₐ but target EOS and a. With α and A* from the reset derivation, C=1+(A*)²+α²>11/2 and D=P(a)−P(EOS)>3/4 give centered updated logit x′=1−CD/2<−17/16. The original mean is ln(2 cosh(1)+exp(−4)); the new mean exceeds ln(2 cosh(x′)), which is larger because |x′|>17/16 and 2 cosh(17/16)>2 cosh(1)+exp(−4). Since b is never an included target, its bias becomes −4−P(b), below the initial raw bound. Post-update evaluation uses finite derived weights on the saved Y without clipping or another full forward. The masked second B row still has real neural evidence. This argument is in exact real arithmetic.' },
  ];
}
```

Answers in order: **[1,0,1,0,2]**. IDs: `iv52-readout-only`, `iv52-reset-hand-case`, `iv52-live-masked-mean`, `iv52-live-optimizer-state`, `iv52-transfer-loss-increase`.

Q1 is intuitive actual scope. Q2 is explicitly reset, unaffected by any current edits or selectors; its exact-real hand expressions are not generated binary64 fixtures. Q3 always refers to **all selected real rows of the current saved starting case**, never the inspected row: prompt binds lossSumBefore, validTargets, predictionRows, meanNLLBefore. Q3’s wrong document-count interpretation can happen to give the same number for equal lengths/all masks1, but N still counts target tokens. Its other wrong option falsely deletes actual masked neural evidence. Their mechanisms remain distinct and explicitly false. The options are three distinct strings even at N=1 or equal document lengths.

Q4 reads only the fixed `optimizer_setup` for that saved starting case, not the inspected parameter. Four actual live branches: SGD/η>0, SGD/η=0, Adam/η>0, Adam/η=0. The prompt includes actual optimizer, η, tAdam after and completedUpdates. Correct option0 switches the saved mechanism; at η=0 it explicitly retains the available update and appropriate state work. Wrong option1 says both optimizers omit moments and leave counters0; wrong option2 claims sequential gradient recomputation and cancelled zero-η state work. All options remain distinct even when a coordinate’s gradient or η is zero. Feedback switches the exact saved updatePolicy, SGD versus Adam explanation and η0 versus nonzero final sentence; all literal branches are in the actual source above.

Q5 is the fixed transfer counterexample, with every raw setting specified: A=a/B=aa, merges0, batch2, all ten U0, bias [1,-4,-1,0,0], eta1, optimizer0, beta defaults irrelevant but valid, mA0=mA1=mB0=1/mB1=0. Its proof comes from preserved B_FIRST_PREPARATION plus adopted B_AUTHOR_NOTES. It asserts exact-real increase, no fabricated decimal runtime comparison; finite derived b1 can cross -4. Masked selected rows retain genuine evidence. Q1/Q2/Q5 are not altered by inspection or live branch changes. Q3/Q4 are recomputed only from the current derived starting-input record. No questions exist for unavailable input; the shell shows the explicit error instead.

## Exact editable raw28 and control source

Text controls: `docA` then `docB`, exact labels “Document A — authored toy text” / “Document B — authored toy text”, each with byteBound2 and no normalization/cropping. Default a/b. Numeric control order matches the adopted remaining raw26 exactly. Actual source:

```tsx
export const iv52Controls: NumericControl[] = [
  { key: 'merges', label: 'BPE merge budget (fixed corpus abab)', min: 0, max: 2, step: 1, group: 'Tokenization and isolated batch',
    choices: [{ value: 0, label: '0 — active a, b, EOS' }, { value: 1, label: '1 — also active ab (ID256)' }, { value: 2, label: '2 — also active abab (ID257)' }] },
  { key: 'batchSize', label: 'Selected isolated documents', min: 1, max: 2, step: 1, group: 'Tokenization and isolated batch',
    choices: [{ value: 1, label: '1 — A only; still tokenize B' }, { value: 2, label: '2 — A then B' }] },
  ...TRAINABLE_KEYS.map((key, k): NumericControl => ({ key, label: k < 10 ? `Initial U[${Math.floor(k / 5)},${k % 5}] (${key})` : `Initial bias[${k - 10}] (${key})`,
    min: k < 10 ? -2 : -4, max: k < 10 ? 2 : 4, group: k < 10 ? 'Initial readout U [2,5]' : 'Initial bias [5]' })),
  { key: 'eta', label: 'Learning rate η (eta), including 0', min: 0, max: 1, group: 'One simultaneous optimizer update' },
  { key: 'optimizer', label: 'Optimizer for this one update', min: 0, max: 1, step: 1, group: 'One simultaneous optimizer update',
    choices: [{ value: 0, label: '0 — SGD' }, { value: 1, label: '1 — Adam from zero moments' }] },
  { key: 'beta1', label: 'Adam first-moment decay β1 (0 ≤ β1 < 1)', min: 0, max: .9999999999999999, group: 'One simultaneous optimizer update' },
  { key: 'beta2', label: 'Adam second-moment decay β2 (0 ≤ β2 < 1)', min: 0, max: .9999999999999999, group: 'One simultaneous optimizer update' },
  { key: 'epsilon', label: 'Adam ε outside sqrt (1e-8 ≤ ε ≤ 1)', min: 1e-8, max: 1, group: 'One simultaneous optimizer update' },
  ...['mA0', 'mA1', 'mB0', 'mB1'].map((key): NumericControl => ({ key, label: `Loss mask ${key}: document ${key[1]}, position ${key[2]}`, min: 0, max: 1, step: 1, group: 'Four requested loss masks',
    choices: [{ value: 0, label: '0 — exclude loss; retain real row evidence' }, { value: 1, label: '1 — include if this selected real row exists' }] })),
];
```

Expanded ordered keys: `docA,docB,merges,batchSize,u00,u01,u02,u03,u04,u10,u11,u12,u13,u14,b0,b1,b2,b3,b4,eta,optimizer,beta1,beta2,epsilon,mA0,mA1,mB0,mB1`. Initial values come solely from DEFAULT_IV52; no duplicate default state. U shape [2,5] with initial [-2,2]; bias [5] with initial [-4,4]. Numeric beta max `.9999999999999999` is the largest binary64 below1; native `step=any` retains all representable allowed decays and rejects1 through the existing shell. Epsilon minimum1e-8; maximum1. Categorical options and native controls are in the exact source above. The 26 numeric controls are grouped under five meaningful house `details` sections; text controls use the existing exact-Unicode textareas. No new editors for fixed encoder/tokenizer metadata or derived weights.

## Actual inspection selectors and saved evidence

Three native selectors, always inspection-only, with IDs:

| ID | Options and effective selection | Saved operands reached |
| --- | --- | --- |
| `IV-52-row` | Each actual TargetIDs row; initial0. Effective min(rowChoice, R-1) after changed input. Label names document, position, input→target IDs. | RowDocIDs/RowPositions choose forwardA/B and postA/B_position scopes; selected doc’s one/two old forward rows; target before/after losses; same row’s all-five logit derivatives. |
| `IV-52-parameter` | TRAINABLE_KEYS order all15, initial0. | gradient_parameter_k, optimizer_setup, optimizer_parameter_k; complete ordered real row contraction. |
| `IV-52-class` | Actual selected forward’s AllClassIDs five slots, initial2 (EOS). Active membership uses stored ActiveIDs length. | Initial/post affine operands, actual class max/exp/denominator/probability steps for active slots only; gradient_row_r structural zero for inactive. |

Selectors update local Preact inspection state only. They do not alter inputs, trace cursor, question cases or graded answers. Selection announcements name row/document/position, parameter and class activity using a polite atomic live region. Clamping rowChoice is storage inspection, not model arithmetic. Only lengths/indices/slices/shape labels and saved scope selection are computed in the view; no loss, softmax, feature, gradient, moment, update, probability, reduction or second-forward arithmetic exists in JSX.

The house trace selector is `IV-52-trace`, with Previous/Next step and Reset example supplied by TextLessonLab. It reads all actual saved steps and their own operands; `data-training-selected-step` identifies it in this view and matching operation articles have `aria-current=step`. Input edits/reset/trace navigation clear graded answers, per existing shell behavior. The three local inspection selectors do not.

## First saved surface and parent binding points

Two actual token streams: SourceBytes, ContentIDs, SequenceIDs for docA/docB, exact texts, actual old decoded text, old fixed corpus/rules/expansions/labels/trainingStop. Batch1 explicitly labels B “Selected: false” and claims no B neural output; batch2 selects A/B. The content IDs come from actual saved tokenization, no hand ID lookup. Both source textareas and all raw numeric fields still validate regardless of activity.

All selected real rows table retains saved RowDocIDs, RowPositions, InputIDs, TargetIDs, TargetRows, RequestedMask; before/after TargetProbability, NLL, WeightedNLL, LossRunning. Caption names both phases and row identity. Summary equation prints saved sum/N/mean/change values without recomputing them. Saved count, before_mean, gradient_count and after_mean operations retain their actual operands. Unused mask1 slots, fully loss-masked selected documents when N>0, N0 unavailability before neural work and token-weighted reduction are explained.

Selected document table copies each actual X/LN1/R1/LN2/Hidden/F/Y row via storage slices; Hidden uses actual width3, others width2. Both positions of a two-token document are visible even when a target is masked. Attentionallowed has actual bool values, shown as true/false, with named [B,H,Query,Key] shape. Expanded old-forward operations retain all original primitive products, contractions, mask gates and metadata. No fake neural drawing, B=2 old forward or packed-permission decoder claim.

Active class table reads actual initial forward Logits/Shifted/Terms/Denominator/P at [position,class] and updated directDistribution Z/Shifted/Terms/Denominator/P at [class]. Full selected affine/class max/exp/normalize/probability steps are shown. The gradient operand table prints saved active P/indicator/difference/masked/gradient values. Inactive slot branch prints no P, indicator, exp or logit, only its actual structural zero derivative. Full selected before/after loss operands preserve max, targetLogit, logS, probability, mask and each reduction output, with no probability clipping.

All15 parameter rows: ThetaBefore, Gradient, actual optimizer_parameter_k.delta, ThetaAfter, MBefore/After, VBefore/After and saved active flag from gradient_parameter_k. Separate common counters table copies CountersBefore/After in [tAdam,completedUpdates] order, which apply to the same fifteen-coordinate update. Parameter contraction table copies actual g_r/y_r/product_r/running_r and correctly omits a fabricated feature product for biases. Full selected contraction/common setup/update articles expose every branch-specific moment, correction, root, denominator and delta operand. η0 words distinguish unchanged weights from still-computed state; SGD m/v/tAdam0 remains explicit. Derived weights outside initial bounds are explained and never become raw editor inputs.

Actual updated loss uses saved before/after loss tensors and post steps from genuine finite updated readout on same old Y. Call-count prose reads tokenizerCalls/fullForwardCalls/postReadoutRows and discloses no second full encoder pass. No monotonic curve, full-model backprop claim, sampled target or readout-dependent cache reuse.

Data hooks for later parent browser/test SOURCE: `data-training-document=docA|docB`, `data-training-active-ids`, `data-training-row=0..R-1`, `data-training-reduction`, `data-training-inspection`, `data-training-selected-step=stepID`, `data-training-step=stepID`, `data-training-inactive-class`, `data-training-parameter=TRAINABLE_KEY`, `data-training-optimizer-branch`, `data-training-call-counts`; shell retains `data-lesson=IV-52`, first-four `data-output`, and each exercise’s `data-question`. These hooks are authored, not executed browser evidence.

## House direction and source-only review limits

The visual direction is a compact training ledger: two genuine document streams lead to row losses, all15 contractions/updates and the finite post-readout comparison. House `lesson-lab`, `numeric-summary`, `lab-controls`, `table-scroll`, `operation-flow`, `equation` and existing typography/color tokens carry the layout. Local CSS lives inside TrainingView only. It uses `--teal/--soft/--line`, no fixed theme colors or external assets/dependencies; class-specific mobile stacking keeps native labels/selectors full width. Every table has a descriptive caption plus a named focusable scrolling region; logical headers identify rows/columns. Boolean permissions and activity use true/false words; colors encode no unique meaning. Saved operations wrap operands and stack below540px. The existing shell provides focus styling, error alerts, reset, text help, numeric draft rejection and live result/trace announcements. No extra animation or assets.

The existing shared TextLessonLab complete inspector now supports real float64/int32/bool dtype, arbitrary saved rank1..4, axes, shape, precision, every text entry/output and all tensors. It is consumed unchanged. Its historical catch behavior is inherited; A2 adds no catch or exception-to-result conversion. New UI lookups assume the adopted defined record contract and let unexpected failures propagate. No shared hardening is silently claimed.

Adopted model remains exact defined root5 `{status,outputs,steps,tensors,texts}`, initial45 summaries then step aliases, texts35; source counts default217 frames/211 tensors and maximum441/271. UI neither adds public roots nor derives replacement payloads. These counts are adopted manual source inventories, not observed runtime results. IV08/25 stay source-protected, not runtime-frozen.

Deferred parent checks: source assertions for raw28/26-control coverage and domains; five IDs/three distinct options/answers [1,0,1,0,2] across four optimizer/η branches and variable N; selector independence; row shrink/batch1; inactive class3/4 at merges0; active unseen class257 at merges2; masked selected document; all-masked unavailability; full15 gradients/moments/counters and bias-vs-U contraction table; derived-out-of-bounds transfer; exact model/root parity. Tests belong to the owner, so A2 writes no test path or numerical self-check. Compiler, unit/V3/V5, browser/viewports/themes/keyboard/focus/a11y/offline and screenshots remain **UNRUN** by human hard hold, not “expected passing”. No import/discovery, numerical scratch, Python/NumPy, oracle, fixture generation, TS/typecheck/compiler/build/install/server, browser/Playwright, screenshot/a11y/offline, bench/profile or training execution.

A2 source publication is ready for B2/C2/D and owner reading; no messages were sent. Final bounded static review and NO-WRITE STOP will follow in this same note before ownership transfer.

## Bounded final source reconciliation

Publication corrections are already reflected in the complete copied question source above: Q3’s wrong options state the false document-count interpretation and false deletion of masked neural evidence; Q2 identifies exact-real hand algebra versus binary64 evaluation; Q5 keeps project validation status out of learner feedback. IDs, answers, correct mechanisms and all four optimizer/η branches are unchanged. The post-readout section explicitly explains fixed tokenizer/encoder/tensor metadata and fresh detached records on input edits.

Manual source bindings checked against unchanged tiny.ts/directDistribution: forward readout IDs `forwardD_readout_t_c`; initial distribution `forwardD_class_t_{max,exp_c,normalize,probability_c}`; post affine `postD_t_readout_c`; post distribution `postD_t_class_{max,exp_c,normalize,probability_c}`. Old AllClassIDs, Hidden width3, Attentionallowed bool, Logits/Shifted/Terms/P row-major positions, and new post Z/P class storage match the saved view references. New selected loss/gradient/contraction/optimizer IDs match adopted iv52.ts/training.ts directly. No truth flag or inactive P is inferred from a fabricated neural calculation.

Source inspection confirms all28 editable raw fields are reached in the adopted order (two texts plus26 numeric controls); native defaults come from DEFAULT_IV52; parameter labels explicitly map TRAINABLE_KEYS storage indices; beta1/beta2 cannot reach1. Exactly five question definitions have three distinct literal/mechanism options, including all four η/optimizer branches, and answers [1,0,1,0,2]. Questions are functions of the fixed saved record only. These are manual inspection conclusions, not executed assertions.

Cheap read-only Git no-index whitespace inspections of the first saved three owned files emitted no whitespace diagnostics. Subsequent textual corrections remain subject to the same final cheap inspection. Actual authored imports were never evaluated. No new import/query check leaf, script, test or model path was added. Shared TextLessonLab behavior is inherited, including its existing general unavailable conversion; A2 adds no catches and makes no stronger exception guarantee for that read-only shell.

## Final A2 handoff — NO-WRITE HANDOFF STOP

**IMPLEMENTATION COMPLETE — UNVALIDATED — OWNER VALIDATION REQUIRED.** **SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED.** This covers the assigned IV52 UI stage only, not whole-chapter acceptance, checkpoint, execution or release. Both real UI source files and the complete five-question/control/selector inventory were saved early, before this final handoff.

Changed owned paths, exactly:

- `src/parts/p13/IV52Lab.tsx`
- `src/parts/p13/TrainingView.tsx`
- `documentation/parts/p13/B_UI_NOTES.md`

Exact root/cwd: `/media/mario-geometry/WD_SN7100_NVMe/coding-projects/interactive-books-worktrees/book-iv-development/Interactive-Neural-Networks-Transformers-LLMs-Book`. Last cheap read-only HEAD remains `a2229ed22946a998cb325cd469123c23b4c2d1cc` on the assigned `feature/book-iv-implementation`. These three new files are left for the owner; no Git mutation/commit or other-path edit was performed by A2. All sibling writes used require_escalated with the authorized Book IV source-only reason. Other concurrent authors’ paths were not modified.

Final pre-handoff cheap Git no-index whitespace inspections of both corrected TSX files and this note emitted no whitespace diagnostics. This final prose append is not a runtime check. Manual source review covered current raw28/control26 order, all saved step/tensor references, old bool permissions, actual FFN width3, active/inactive class branches, selected/unselected and masked rows, fixed-Y post-readout, all15 gradients/updates/moments/counters, exact five question definitions, η0/SGD/Adam branches, three distinct options per question and selector-independent cases. Q5 now includes the exact-real cosh loss comparison directly in its corrective feedback, synchronized above; no numerical evaluation was performed.

Owner next: consume actual note for B2/C2/D binding; integrate the widget/chapter/registry only in owner-owned paths; author owner UI/unit/browser checks from the published exports/hooks; perform the IV52 source gate and local checkpoint before any IV53 implementation. No Part XIV before the whole Part XIII commit. A2 adds no second exercise set, tests, fixtures, Python, oracles, MDX, numerical/helper edits, public root extension, dependencies or external assets. The conventional exports, view props and complete exercise source above are the concrete handoff, not an unwritten design.

All authored imports/discovery, tests, numerical scratch, Python/NumPy, oracle/fixture generation, TS/typecheck/compiler/build/install/server, browser/Playwright/screenshots/a11y/offline, bench/profile and training execution remain **UNRUN**. Runtime validation **0**. Nested agents **0**. No app messages or workaround routing. No worktree creation, Git mutation, push/merge/release/deploy. IV08/25 remain source-protected, not runtime-frozen. Remaining risks are unexecuted type/runtime integration, actual browser layout/keyboard/accessibility behavior and the inherited shared shell exception behavior; no passing/accepted/frozen claim is made.

Parent should close A2 before any further ownership transfer. This author makes no more writes. **NO-WRITE HANDOFF STOP.**
