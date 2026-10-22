# IV56 actual UI source and exact binding handoff

2026-10-22. Fresh A2 exclusive ownership: `src/parts/p14/IV56Lab.tsx` and this `documentation/parts/p14/B_UI_NOTES.md`, exactly two files. Sole Book IV worktree, branch `feature/book-iv-implementation`, baseline actual55 checkpoint `ae98fe87e747e39e136cc0d1d68dddd61ee4ec96`, after wholeXIII `3bd6bcd`. Accepted-source totals remain owner-controlled: 55/66 chapters, 275 corrective exercises, 13/15 whole Parts; target 15/66. This UI handoff does not register IV56 or claim its source gate complete.

Authority read in full: applicable AGENTS, SOL_ULTRA_MASTER_EXECUTION_ASSIGNMENT, signed dispatch/p14b, B_SPEC_PROPOSAL, complete213-line B_FIRST_PREPARATION, B_OWNER_DERIVATION, actual lora.ts and iv56.ts, full333-line B_AUTHOR_NOTES, and owner integration's complete numerical FIRST adoption after A COMPLETE+CLOSED. Old55 IV55Lab.tsx, TextLessonLab, numeric/control/result types and house styles were read only. No active writer's partial source was read. Ponytail and frontend-design instructions were applied within the explicit human source-only hold; every execution/render requirement remains deferred.

## Actual FIRST save and reach

Saved the complete actual UI before this inventory: full raw controls, exactly five graded questions, actual projection, PRE/adaptation tables, bounded inspection, complete saved operation fallback and local accessible styles. No outline or canned numerical trajectory was substituted. Public exports: `iv56Controls`, `exercisesIV56(result:DefinedTextResult):Exercise[]`, and default `IV56Lab`. The projection uses house `TextLessonLab`, `textControls=[]`, `initial={{...DEFAULT_IV56}}`, `deriveIV56`, and the exact current numerical inventory. There is no new numerical helper call in the projection, independent optimizer, rank calculator, finite-difference engine, model state mutation or dependency.

Scope before writing: these two new files only; no prior IV56 UI export/caller existed. Parent owns registration/import into the chapter, exact question references in MDX, all browser/unit/test bindings, architecture, mathematical adoption, shared sources, ledgers, integration and Git. No model, MDX, Python, oracle, fixture, test, package, shared, registry or old55 source was written. All old55/shared/kernel sources remain read only; BooksI–III and protected IV08/25 were not edited. IV08/25 are source-protected, not runtime-frozen.

The owner subsequently FULLread the actual226-line UI and reported no mathematical/index/source-type issue. Owner requested one beginner copy correction: question5 now says “eight factor entries” and “four factor entries,” because there are two factor matrices. Answer0 is unchanged. This is owner source feedback, not compilation or runtime evidence.

## Exact raw controls and display binding

Raw order/defaults are `rank=1,alpha=1,initialization=0,updates=1,eta=0.5`. Numeric selections enforce rank/alpha1or2, initialization0or1 and U0..3. Eta is the house finite[0,2] numeric draft including -0; no text input control exists. Raw controls are `#IV-56-rank`, `#IV-56-alpha`, `#IV-56-initialization`, `#IV-56-updates`, `#IV-56-eta` in this order. The exact labels/options and display accessor below are copied as TEXT from the completed source, never executed:

```tsx
export const iv56Controls: NumericControl[] = [
  { key: 'rank', label: 'Adapter rank r (changes actual factor shapes)', min: 1, max: 2, step: 1,
    choices: [{ value: 1, label: '1 — A:[1,2], B:[2,1]; four trainables' }, { value: 2, label: '2 — A:[2,2], B:[2,2]; eight trainables' }] },
  { key: 'alpha', label: 'Alpha α (scale c=α/r)', min: 1, max: 2, step: 1,
    choices: [{ value: 1, label: '1 — scale is 1/r' }, { value: 2, label: '2 — scale is 2/r' }] },
  { key: 'initialization', label: 'Factor initialization (numeric 0 or 1)', min: 0, max: 1, step: 1,
    choices: [{ value: 0, label: '0 — identity rows in A; positive-zero B' }, { value: 1, label: '1 — both factors positive zero: stalled' }] },
  { key: 'updates', label: 'Adapter updates U (PRE always has two)', min: 0, max: 3, step: 1,
    choices: [{ value: 0, label: '0 — evaluate stage 0 only' }, { value: 1, label: '1 — one simultaneous factor update' }, { value: 2, label: '2 — two simultaneous factor updates' }, { value: 3, label: '3 — three simultaneous factor updates' }] },
  { key: 'eta', label: 'Adapter learning rate η (eta; from 0 to 2)', min: 0, max: 2 },
];
const show = (value: number) => Object.is(value, -0) ? '-0' : String(value);
const values = (result: DefinedTextResult, id: string) => result.tensors.find(record => record.id === id)!.values as number[];

```

`show` preserves -0 and otherwise uses String's round-trip decimal; it does not round by tensor precision. Every tensor read in this UI goes through `values(...).values as number[]`: the adopted IV56 record contains numeric float64/int32 tensors only. The generic TensorRecord boolean union is narrowed locally, without changing shared types. Integer counts/masks/selectors are VALUE; floating factors, constants, losses, products/partials and copies are WORD, including integral-valued floats and negative zero. “Unchanged” in question4 deliberately compares numerical magnitudes with `===`; it is not a claim of WORD identity. Base-copy tables and the full inspector show stored signs.

The house shell supplies exact starting inputs, four numerical summaries, invalid-draft alert and hidden stale projection/questions, reset, complete trace selection/previous/next, complete output alias/text/tensor inspector and exactly five graded fieldsets. Editing any raw control, resetting or navigating trace clears answers. A local selector updates only local hook state, preserves answers and raw/trace state, and is absent from the grader. No house file was changed.

## Exact five questions, prompts, options, answer indices and branches

Exactly one `exercisesIV56` array is passed to the house shell. In order:

| # | ID | Category | Zero-based answer |
| --- | --- | --- | --- |
| 1 | iv56-frozen-base-meaning | intuition / frozen base and trainables | 1 |
| 2 | iv56-fixed-shapes-counts | shape and coordinate-count arithmetic | 0 |
| 3 | iv56-fixed-first-step | actual first contraction/update arithmetic | 1 |
| 4 | iv56-current-root-interpretation | live WHOLE current root | 1 |
| 5 | iv56-fixed-scale-rank-limit | transfer / scale and rounding counterexample | 0 |

Answer vector is `[1,0,1,1,0]`, independent of inspection and every defined raw setting. All fixed questions name all five raw inputs; question5 names all five for both compared cases. Question4 interpolates only actual whole-root summaries/tensors, never local stage/sample/factor/coordinate. Its corrective feedback independently distinguishes U0/no proposal; eta+0/-0 with all requested operations; Number.MIN_VALUE and rounding/underflow; numerical no movement despite U>0; actual both-zero stall with nonzero G_W; identity A/Bzero initialization; and an actually nonzero final diagnostic G_A when present. It never guarantees strict improvement or rank/quality/generalization. A requested update count and a tiny positive eta do not prove movement. Correct and incorrect responses both get the meaningful explanation through the house shell.

The following is the complete literal question/branch implementation copied as TEXT after the owner's factor-entry correction. Template expressions bind exactly to the named result fields; no evaluated transcript or default-only replacement is being published:

```tsx
export function exercisesIV56(result: DefinedTextResult): Exercise[] {
  const o = result.outputs;
  const finalA = values(result, `adapt_stage_${o.updates}_A`), finalB = values(result, `adapt_stage_${o.updates}_B`);
  const unchanged = finalA.every((value, i) => value === values(result, 'adapt_InitialA')[i])
    && finalB.every((value, i) => value === values(result, 'adapt_InitialB')[i]);
  const finalGA = values(result, `adapt_stage_${o.updates}_GradientA`);
  const transitions = o.updates === 0
    ? 'U=0: stage0 is evaluated completely, with no adapter proposal or commit.'
    : `U=${o.updates}: all requested factor proposals and simultaneous commits occur; the last evaluated stage has diagnostic gradients only.`;
  const rate = o.eta === 0
    ? `η=${show(o.eta)}: signed-zero products and subtractions still occur for every requested transition; factor magnitudes stay unchanged, and saved zero signs remain visible.`
    : o.eta === Number.MIN_VALUE
      ? 'η=Number.MIN_VALUE (5e-324): positive does not imply a visible step. Products can underflow and proposals can round back to old words; counts alone imply no strict improvement.'
      : unchanged && o.updates > 0
        ? 'The saved final factors equal their starts numerically despite requested updates. Stalling or rounding can prevent visible movement; this is no strict-improvement guarantee.'
        : 'Read the independently evaluated losses; a requested transition or positive η does not guarantee strict improvement.';
  const factors = o.initialization === 1
    ? `Both-zero initialization follows the actual stalled chain rule: G_A and G_B remain zero although G_W=[${values(result, 'adapt_stage_0_readout_MathematicalGradient').map(show).join(', ')}] is nonzero. A nonzero readout gradient does not bypass zero factors.`
    : `Identity-row A and zero B initially give zero G_A but nonzero G_B. ${finalGA.some(value => value !== 0) ? `The actual final diagnostic G_A=[${finalGA.map(show).join(', ')}] is nonzero; A is not permanently frozen.` : 'This root has no nonzero final G_A; the initially zero A gradient is not a rule freezing A at later states.'}`;
  return [
    { id: 'iv56-frozen-base-meaning', prompt: 'What does learning a LoRA adapter mean in this lab?',
      options: ['Reset the prepared base to zero and train validation targets', 'Keep the actual PRE2 base W0 fixed and train A and B, materializing W_eff=W0+(α/r)BA before prediction', 'Train only α and call the rounded effective matrix exactly rank r'], answer: 1,
      explanation: 'PRE really starts at zero and takes two full readout updates. The adapter copies that evaluated base and never proposes a new W0. A and B are the trainable factors; rank and α are raw settings, and α/r is their fixed scale within a run. Training errors supply gradients; held-out errors only evaluate. The structural rank bound concerns the exact-real factorized change, not the rounded effective matrix.' },
    { id: 'iv56-fixed-shapes-counts', prompt: 'Fixed case: rank=1, alpha=1, initialization=0, updates=0, η=0.5. What are A, B and BA shapes and the adapter trainable count compared with full 2×2 tuning?',
      options: ['A:[1,2], B:[2,1], BA:[2,2]; 4 trainables, equal to full tuning, plus 4 frozen base coordinates stored', 'A:[2,1], B:[1,2], BA:[1,1]; 2 trainables and no base storage', 'A:[1,2], B:[2,1], BA:[2,2]; 1 trainable because rank is 1'], answer: 0,
      explanation: 'The inner rank dimensions match in B:[2,1] times A:[1,2]. Each factor has two scalar entries, so 2+2=4 can learn, exactly the full readout count 2×2=4. W0 still stores four numbers. AB would be [1,1], a different multiplication. At rank2 the factors have eight trainables, more than full tuning; materialized matrices, gradients and trace add storage beyond these parameter counts.' },
    { id: 'iv56-fixed-first-step', prompt: 'Fixed case: rank=1, alpha=1, initialization=0, updates=1, η=0.5. A=[1,0], B=[0,0], G_W=[−3645/16384,−5/32,+5/32,−3645/16384]. Which simultaneous first update and effective W are correct?',
      options: ['Update A first, then use that proposal to recompute G_B; W0 also follows G_W', 'G_A=[0,0], G_B=[−3645/16384,+5/32]; A stays [1,0], B becomes [3645/32768,−5/64], W_eff=[13085/32768,0,−5/64,295/1024]', 'Both factor gradients vanish whenever B starts at zero, so W_eff stays W0'], answer: 1,
      explanation: 'G_A=c(BᵀG_W) has two products from zero B per coordinate, hence zero after the ordered contraction. G_B=c(G_WAᵀ) selects column0 because old A=[1,0]. Subtract ηG_B to get the two B entries. BA then changes column0 only; add it to the actual frozen diagonal 295/1024. All A and B proposals use the same old pair and publish together. Later A gradients can become nonzero after B moves.' },
    { id: 'iv56-current-root-interpretation', prompt: `Current whole saved root: rank=${o.rank}, alpha=${o.alpha}, initialization=${o.initialization}, updates=${o.updates}, η=${show(o.eta)}, c=${show(o.scale)}. ADAPT training mean ${show(o.adaptInitialTrainLoss)} → ${show(o.adaptTrainLoss)}; held-out mean ${show(o.adaptInitialValidationLoss)} → ${show(o.adaptValidationLoss)}. Adapter stages=${o.adapterStages}, factor coordinate updates=${o.factorCoordinateUpdates}, total readout stages=${o.stageCount}, frames=${o.frames}. Which reading is justified? Local inspection does not change this case.`,
      options: ['Every requested update strictly improves loss, and the initially zero A gradient freezes A forever', `The root saves ${o.adapterStages} adapter evaluations and ${o.updates} simultaneous adapter commits; final gradients are diagnostic. Its ${o.adapterTrainableParameters} factor trainables coexist with ${o.frozenBaseParameters} frozen base coordinates. Read actual losses and saved old-factor gradients.`, 'The local stage and factor selectors change the learned model and the answer; held-out rows supply G_A and G_B'], answer: 1,
      explanation: `${transitions} ${rate} ${factors} PRE always has three evaluated states and two updates at η=0.5. This root has ${o.stageCount} total readout stages, ${o.readoutGradientProducts} readout gradient products and ${o.factorGradientContractions} factor contractions, including final diagnostics. No local selector enters the grader. Neither rank nor these same-ray losses guarantee quality or population generalization.` },
    { id: 'iv56-fixed-scale-rank-limit', prompt: 'Fixed comparison: case A rank=2, alpha=1, initialization=0, updates=1, η=0.5; case B rank=2, alpha=2, initialization=0, updates=1, η=0.5. Which statement respects the scale and rank limits?',
      options: ['A has one quarter of B’s first effective step because c enters G_B and deltaW; structural exact-real rank(cBA)≤r does not certify rounded-entry rank or quality', 'A has half the first effective step, and a zero floating determinant certifies exact rounded rank', 'Higher rank always saves toy parameters and guarantees lower population loss'], answer: 0,
      explanation: 'Both cases start A=I and B=0. First B_new=−ηcG_W and deltaW=cB_newA=−ηc²G_W, so c=0.5 gives one quarter of the c=1 step. Changing rank at fixed α also changes c. Rank2 trains eight factor entries versus four full weights; rank1 trains four factor entries. Separately, with ε=2⁻²⁷, A=[1,1+ε], B=Aᵀ, c=1, exact-real BA has rank1, but rounded bottom-right loses ε². The exact determinant of those rounded entries is −2⁻⁵⁴ while a naive rounded determinant is +0. That arithmetic counterexample is not a trajectory point. No toy loss comparison establishes LLM quality or population generalization.' },
  ];
}
```

## Four local selectors, bounds and DOM hooks

All four local values initialize to0. BEFORE constructing a selected prefix, reading a selected tensor or step, or constructing selected table rows, source bounds stage to[0,U], sample to[0,sampleKeys.length-1], factor to[0,1], coordinate to[0,2r-1]. r/U come from the actual defined root. A shrink from r2/U3 to r1/U0 therefore cannot request stage3/coordinate3. Retained local choices may be re-exposed when a later root grows; they never alter the model. PRE has no extra selector: all three states appear in their own named sections and share the selected sample.

| DOM ID | Exact label | Options / interpretation |
| --- | --- | --- |
| IV-56-stage | Adapter stage (inspection only) | 0..U, `Stage s — before next update`, final `Stage U — final diagnostic` |
| IV-56-sample | Sample (inspection only) | `s: sampleKeys[s]`, 0..7 |
| IV-56-factor | Factor (inspection only) | numeric0 `A — rank × feature`; numeric1 `B — output × rank` |
| IV-56-coordinate | Factor coordinate (inspection only) | `c: A[floor(c/2),c%2]` or `c: B[floor(c/r),c%r]`, c0..2r-1 |

Polite atomic inspection status is `[data-lora-inspection]`, text `Inspecting ADAPT stage s, sample sampleKeys[t], Factor[row,col]. Local inspection only reads the saved root and preserves raw inputs, trace cursor and graded answers.` The main region name is `IV-56 saved low-rank adaptation evidence`. `[data-lora-selected-step=id]` reports the trace cursor; saved operations use `article[data-lora-step=id]` and aria-current=step when matching. Operations intentionally recur in focused disclosures and in the full fallback; tests must scope rather than assume globally unique article hooks.

Other hooks: `[data-lora-case]`, `[data-lora-base=j]`, `[data-lora-stage=pre-s|adapt-s]`, `[data-lora-history=s-A-c|s-B-c]`, `[data-lora-zero-policy]`, `[data-lora-factor=A-c|B-c]`, `[data-lora-product=j-k]`, `[data-lora-materialize=j]`, `[data-lora-sample=q-s]`, `[data-lora-means=q]`, `[data-lora-contraction=t]`, `[data-lora-contraction-result]`, `[data-lora-update=A-c|B-c]`, `[data-lora-no-update]`, `[data-lora-summary=key]`, `[data-lora-scale-limit]`, `[data-lora-rank-limit]`. q is a readout prefix below. Parent shell hooks: `[data-lesson=IV-56]`, `[data-question=id]`, radio name `IV-56-<question.id>`, `[data-output=summaryKey]`.

PRE readout tables sit inside “Every PRE state: complete readout evidence and both simultaneous transitions,” with their own nested disclosures. The owner explicitly plans a browser helper that opens ALL ancestor details recursively; opening only the nearest details does not reveal a hidden outer PRE region. No UI flattening is required. This handoff publishes that nesting fact without executing a browser.

## Exact table captions and cell mapping

Notation: r=outputs.rank, U=outputs.updates, s=bounded selected ADAPT stage, t=bounded sample, f=AorB, c=bounded factor coordinate, j=readout coordinate0..3, k=rank term0..r-1, d=dataset0or1. p=`adapt_stage_${s}`; q=p+`_readout` for ADAPT or `pre_stage_${n}` for PRE n0,1,2. Readout coordinate names are texts.parameterKeys in actual order W00,W01,W10,W11. Row-major A coordinate c=2k+i; B coordinate c=o*r+k. Every saved value below is shown via `show` except integer masks/labels. Header names from `texts.*Fields` retain the adopted exact order.

Every SavedTable uses the SAME exact caption and aria-label, focusable `.table-scroll` region (tabIndex0), column headers scope=col, row headers scope=row. Below is the full actual caption inventory and flat-cell mapping; brackets denote notation, not literal brackets in captions.

| Exact caption / template | Rows and saved cells |
| --- | --- |
| PRE: all three actual states and two updates from zero | n0..2; pre_StageWeights[4n+j], pre_StageMetrics[2n+d]; next action from pre_stage_n_stats.outputs.hasNextUpdate |
| Frozen base: exact PRE2 copy and every selected-stage copy | j0..3; pre_InitialWeights[j], pre_stage_2_Weights[j], FrozenBase[j], p_Base[j], p_Weights[j], p_readout_Weights[j] |
| PRE update n: all four old-state proposals | n1or2; j rows, pre_update_n_Update[7j+h], h0..6 in preUpdateFields order old,mathematical,effective,enabled,delta,proposed,committed |
| ADAPT: every actual materialized state and its losses | n0..U; adapt_StageWeights[4n+j], adapt_StageMetrics[2n+d]; next action from adapt_stage_n_stats |
| ADAPT: all saved A and B coordinates by stage | n0..U, factor A then B, c0..2r-1; adapt_StageA[2rn+c] or adapt_StageB[2rn+c] |
| p: both actual factors and their gradients | A then B rows c0..2r-1; p_A[c]/p_GradientA[c], p_B[c]/p_GradientB[c] |
| p: every BA product and ordered partial sum | j0..3 outer, k0..r-1 inner; p_materialize_j.inputs.bk,ak; p_ProductRows[3(jr+k)+h] h0..2 product,oldSum,sum |
| p: completed BA, scaled change and base addition | j rows; p_Base[j], p_Product[j], p_materialize_j.inputs.scale, p_Delta[j], p_Weights[j] |
| p: selected Factor[row,col] two-term contraction | term0or1; A uses p_gradientA_c.inputs.bt,gt, B uses p_gradientB_c.inputs.gt,at; p_GradientRowsA/B[3(2c+term)+h] h0..2 product,oldSum,sum |
| ADAPT update n: all A proposals from the same old pair | n=s+1 only when selected Stats.hasNextUpdate=1; c rows, adapt_update_n_UpdateA[5c+h], h0..4 old,gradient,delta,proposed,committed |
| ADAPT update n: all B proposals from the same old pair | same condition; adapt_update_n_UpdateB[5c+h] in same field order |
| Whole current root: final losses, parameters, work and record counts | Object.entries(outputs).slice(0,76), actual insertion order; key row header and saved scalar value; all43 WORK entries included |

The six ReadoutTables caption templates are instantiated for all PRE n0..2 and for the selected actual ADAPT readout:

| Exact caption / template | Rows and saved cells |
| --- | --- |
| q: all eight samples, targets, predictions and losses | sample u0..7; Data[7u+h] h0..6, q_Predictions[2u], [2u+1], q_Loss[9u+8]; labels split training0..3 / heldout4..7 |
| q: four products and two output sums per sample | u0..7, q_Forward[6u+h] h0..5 in forwardFields order product00,product01,product10,product11,prediction0,prediction1 |
| q: targets, errors, squares, halves and sample sums | u0..7, q_Loss[9u+h] h0..8 in lossFields order target0,target1,error0,error1,square0,square1,half0,half1,sampleLoss |
| q: both ordered four-sample loss reductions | d0,1 then rowu0..3; q_Reductions[3(4d+u)+h] h0..2 loss,oldSum,sum; actual means q_Means[0/1] in following paragraph |
| q: actual readout weights, gradients and mask | j0..3; q_Weights[j], q_MathematicalGradient[j], q_EffectiveGradient[j], q_Mask[j] |
| q: G_W training contractions | j0..3 then training u0..3; q_GradientRows[5(4j+u)+h] h0..4 error,feature,contribution,oldSum,sum |

There are six readout table templates above plus the following paragraph/operations projections (the component's full readout evidence includes all ten tensors). q_Means appear in `data-lora-means=q`; both actual mean step records expose four ordered sums, divisor4 and independently computed means. Selected sample operations show data_t, q_forward_t, q_loss_t; q_mask and all four q_gradient_j operations retain every operand, contribution, scale/divisor, mathematical/effective derivative and mask. No held-out gradient is computed or inferred.

The selected-factor result paragraph directly reads contraction.outputs.contraction, contraction.inputs.scale, contraction.outputs.gradient. It does not multiply/reduce again. A contraction terms are output0then1, B terms feature0then1, from +0, scaling AFTER both terms. ProductRows similarly retain all four materialization coordinates and every rank product/oldSum/newSum, never an inferred term. The four materialize operations expose the once-per-evaluation division as the first output on materialize0; scale is reused from the saved word elsewhere.

Full proposal tables always show BOTH A and B, using old-state gradients and delta/proposed/committed fields. Their complete operation disclosure shows all A coordinate frames then all B frames and exactly one saved pair-commit record. “Committed” columns are saved proposal copies to be published together, not evidence of incremental commits. On selected final stage U (including U0), no update tensors/frames are looked up; `data-lora-no-update` states diagnostic-only/no next stage. PRE transition tables similarly show all four coordinate proposals and their full commit.

## Complete record coverage, scientific limits and counts

UI never reconstructs the thirteen-field helper return by running it. It projects actual stored base/A/B/rank/alpha/scale/product/delta/weights, full nested eight-field readout via its ten tensors and complete operations, both gradients and all helper tensor evidence. Materialized weight and readout weight copies appear together; frozen base copies explicitly link actual PRE2 to each selected adapter base. Actual raw/default fields, feature data, initialization, all PRE and adapter states, Stats, histories and final diagnostics are retained. The house inspector exposes every tensor's exact ID/axes/shape/dtype/precision/provenance/full flat storage, every scalar alias, all38 texts and all ordered steps in the trace. The named “Complete saved operation text fallback: every record in trace order” disclosure additionally renders EVERY actual step's id/label/equation/explanation and ordered inputs/outputs without requiring a particular local selection.

Source summaries follow the CURRENT adopted inventory:76 summaries including43 WORK fields,38 texts, frames `122+4r+U(29+8r)`, tensors `68+24U`, total outputs `892+36r+U(171+48r)` including materialize0's saved scale output. Default163frames/92tensors/1147outputs; maximum265/140/1765. These formulas are manual adopted source counts, not generated records. UI displays actual saved counts and does not hard-code those endpoint values. Earlier1145/1761 counts are superseded.

Toy trainable entries4r versus full4: r1 equal, r2 more; base4 retained and intermediates extra. Fixed-alpha rank edits confound scale and direction; first effective step includes c². StructuralRankBound describes EXACT-REAL cBA at stored factors only; rounded matrices get no exact rank, determinant, SVD or threshold claim. The epsilon2^-27 example is separately named arithmetic, never current trajectory evidence. Analytical4096x4096/r8 trainable counts and256 ratio are separate from measured bytes/time/memory/quality. Held-out grid remains two feature rays/regression, with no population/LLM/safety/alignment claims.

The UI repeats actual diagnosticPolicy: ONLY stage0/init0/eta positive0.5/h2^-12/r1alpha1 orr2alpha1or2 after whole central/full endpoint binding; A endpoints have distinct parameter words with intentionally identical losses, B endpoints differ in loss. No finite-difference computation or verdict is authored in the UI; later/other cases receive no exact-FD claim. No numerical-rank computation exists.

## Parent bindings and authored-check handoff

Owner retains all actual tests/test-source writes; this two-file lane cannot add tests outside its signed scope. The parent has explicitly confirmed it will author the browser helper for recursively opening ancestor details. These are concrete source assertions for the parent to AUTHOR and later execute only after clearance:

- Exported controls key order/defaults/raw descriptors and exactly five question IDs/answer vector above; Q2/Q3/Q5 fixed cases remain fully specified and independent of live edits.
- Q4 root binding and feedback branches using raw cases: default r1/a1/init0/U1/eta0.5 (actual later nonzero G_A), U0, eta+0, eta-0, Number.MIN_VALUE, init1 both-zero, r2/a1 andr2/a2. No local selector changes the question, answer or model result.
- Default PRE3states/two updates and all eight rows for PRE0/1/2; full independent training/held-out means and mathematical/effective/mask evidence; copied base and materialized/readout weight WORD identities.
- Both ranks: every BA coordinate/term/partial at specified cell mapping, selected A/B two-term contractions and post-contraction scaling, all same-old A/B proposals before one simultaneous pair commit. No final-stage proposal lookup.
- Stage3/coordinate3 selected under r2/U3, followed by shrink to r1/U0, bounds selections to stage0/coordinate1 BEFORE lookup. Sample/factor switches preserve answers and raw/trace state; raw/reset/trace clear them.
- Invalid draft hides stale projection/questions and has aria alert; eta-0 retained in raw display/trace/tables, display never normalizes floating copies; no test assumes every integral-looking value is VALUE.
- Each caption names a focusable scroll region; selectors have exact labels; tables have row/column scopes; inspection status is polite/atomic; focus ring/reduced-motion/responsive source rules are present. Future viewport/theme checks remain UNRUN.
- Full trace fallback contains every saved operation in trace order; scope hooks to avoid deliberate duplicate focused/fallback records. Parent must open all ancestor details, including PRE outer and inner disclosures.

B2 canonical and D2 independent authority are active owner lanes; this UI handoff does not inspect or adopt their partial sources. C2 later binds the exact five question identities/prompts/options above into the lesson and complete four canonical source panels. UI owns no extra questions, no duplicate MDX quiz, no57 application, and no shared fix is requested. The parent must decide actual integration and final source gate.

## Final owner-requested pedagogy qualifier

The UI chain-rule paragraph now states exactly: “These rounded calculations approximate derivatives of the corresponding real expression using saved values; they are not derivatives of rounding.” This avoids implying that arbitrary later stored gradient words equal ideal real derivatives exactly. The initial exact identity remains restricted to the adopted V3 scope and complete central/endpoint binding. No model/API, numerical operation, question text/option/answer, selector, table caption or tensor mapping changed; the exact question inventory and answer vector above remain stable for owner unit/browser authorship. C2 has received the same clarification per the owner. This final change is text only; no check was executed.

## Final static-only handoff

SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED.
IMPLEMENTATION COMPLETE — UNVALIDATED — OWNER VALIDATION REQUIRED.

Completed actual full paths, exactly:

- `/media/mario-geometry/WD_SN7100_NVMe/coding-projects/interactive-books-worktrees/book-iv-development/Interactive-Neural-Networks-Transformers-LLMs-Book/src/parts/p14/IV56Lab.tsx`
- `/media/mario-geometry/WD_SN7100_NVMe/coding-projects/interactive-books-worktrees/book-iv-development/Interactive-Neural-Networks-Transformers-LLMs-Book/documentation/parts/p14/B_UI_NOTES.md`

Reviewed manually as source: actual helper/root suffixes and types, flat tensor offsets, shape/shrink bounds, same-old contractions/proposals, diagnostic/no-update cases, root-only question logic, factor-entry terminology, truthful counts/rank/scale/rounding limits, accessibility source and complete fallback coverage. Owner reported no mathematical/index/source-type issue after its full UI read; actual typechecking remains UNRUN. No separate architecture decision or shared correction is requested.

Executed project imports/discovery/assertions/tests/numerical scratch/oracles/fixture generation/TS/typecheck/compiler/build/install/server/browser/Playwright/screenshots/a11y/offline/benchmark/profile/training:0. Stdlib Python was used ONLY for TEXT editing/copying the owned TSX/notes, with no project imports, AST, mathematical evaluation, check or assertion. Bounded text reads/manual derivation/lightweight read-only Git inspection only. Runtime0; nested delegation/resume/spawn/app-thread messaging/sendback0; Git mutations0. No polling or idle waiting.

Skipped: all execution and visual/keyboard/a11y verification under the human FluxGeo hold; nonowned registration, MDX, tests and canonical/authority bindings remain with their signed owner lanes. Risk: this authored UI requires owner integration and later authorized type/runtime/browser verification; no run or screenshot establishes behavior yet.

NO-WRITE HANDOFF — STOP.
