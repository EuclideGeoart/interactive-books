# IV-65 — Independent first preparation (UNSIGNED; PAPER ONLY)

## Authority and bounded scope

This is the lead-authorized independent preparation for **Evaluating LLMs, Leakage and Reliability**, slug `evaluating-llms-leakage-and-reliability`, Part p15. The sole owned file is `documentation/parts/p15/G_FIRST_PREPARATION.md`. It is neither an owner specification nor application implementation permission. Application IV-65 requires the actual IV-64 checkpoint and a later explicit lead SIGNATURE. No earlier permission is inferred.

The supplied lead baseline is actual source 61/66, 305 exercises, 14 whole Parts, runtime 0; IV-62 implementation active and IV-63/64 papers unsigned. These are supplied facts, not recounted or independently validated here. This paper changes no completion count. All checks are UNRUN. FluxGeo HOLD remains absolute. No nested agents, delegation, messages, goals, Git, numerical execution, application/test/fixture changes, browser activity or publication.

Exact dossier and current curriculum agreement: prerequisites IV-58, III-35, III-39; objective “Examine evaluation design, leakage, calibration and uncertainty”; flagship “Score a tiny disclosed test set and alter leakage conditions”; boundary “Do not generalize from toy evaluation to real-world reliability.” This paper has not read an IV-65 owner paper or IV-63/64/65 producer, canonical or oracle application source.

## Minimal candidate, first saved early before remaining source review

Use four self-authored, fully disclosed binary rubric items. A probability is a hand-set probability of label 1, not an LLM output, learned confidence, or measured capability. Labels are fixed for comparisons. Overlap flags are declared toy provenance, not results of a detector. Threshold t=1/2; predict 1 exactly when p>=t, including exact equality. Equal item weights; no training, sampling, API, download or service.

| Row | Fully disclosed item and rubric | Label y | Hand-set p | Declared overlap with toy preparation material |
|---|---|---:|---:|---:|
| A | Prompt: 2+2? Candidate: 4. Rubric: exact correct integer. | 1 | 3/4 | 1 |
| B | Prompt: 2+3? Candidate: 6. Rubric: exact correct integer. | 0 | 1/4 | 0 |
| C | Prompt: 3+3? Candidate: 6. Rubric: exact correct integer. | 1 | 1/2 | 0 |
| D | Prompt: 3+4? Candidate: 8. Rubric: exact correct integer. | 0 | 3/4 | 1 |

Here the evaluator predicts whether the supplied candidate meets the rubric; no system generates any answer. “Test set” is the evaluation role in this toy, not a claim of independent sampling or a never-seen secret benchmark.

Per-row signed errors p-y are -1/4, 1/4, -1/2, 3/4. Products (p-y)*(p-y) are 1/16, 1/16, 1/4, 9/16. Sum = 15/16; binary Brier mean = (15/16)/4 = 15/64. Predictions are 1,0,1,1: TP=2, TN=1, FP=1, FN=0; accuracy=3/4. This is the binary one-probability Brier convention, without the factor of two of a summed two-class convention.

Meaningful change one: threshold 3/4, same rows and probabilities. Predictions 1,0,0,1: TP=1, TN=1, FP=1, FN=1; accuracy=1/2. Brier remains 15/64 because no probability changed.

Meaningful change two: deliberately peek at labels only for overlap rows A,D, replacing their probabilities by y. Effective p becomes 1,1/4,1/2,0 at t=1/2. Errors 0,1/4,-1/2,0; squares 0,1/16,1/4,0; sum 5/16; Brier 5/64; all four decisions correct. This is an explicitly artificial contamination intervention, not an implemented model learning procedure. Clean B,C stay fixed: Brier=(1/16+1/4)/2=5/32 and accuracy=2/2 in both modes.

Uncertainty proposal: compute the minimum and maximum exact leave-one-item-out descriptive scores over this disclosed table, with fixed probabilities, threshold and flags. This measures sensitivity to deleting one selected row. It is not a confidence interval, a coverage statement, or a population reliability estimate for four handpicked non-IID items.

The remainder completes this independent paper. All mathematics below is manual. No application method, schema, metadata inventory, fixture file, test file or public API is established by these proposals.

## Source-reading record and authority reconciliation

All paths in this subsection identify **existing read-only source texts**, not new implementation destinations. Book-relative paths are relative to the absolute Book cwd in the assignment. Sibling paths identify the existing Book III in the same development worktree. No runtime imports were performed.

| Read source | Relevant finding and treatment |
|---|---|
| Book root `AGENTS.md`; `documentation/SOL_ULTRA_MASTER_EXECUTION_ASSIGNMENT.md`, read in full including teaching and hold sections; `documentation/SUBAGENT_DISPATCH_TEMPLATE.md`, read in full | Lead dispatch only; no nested delegation. The current explicit task narrows older general implementation permission to this one unsigned paper and forbids Git as well as execution. Old handoff wording about implementation completion is inapplicable to a paper. |
| `documentation/dossier/CURRICULUM_PLAN.json` and `src/curriculum/plan.json`, exact IV-65 entries | Same exact title, slug, prerequisite order, objective, flagship and numerical boundary as recorded above. A proposed entry is not an available chapter. |
| `documentation/CHAPTER_AUTHORING.md` and dossier `CHAPTER_AUTHORING.md`; master teaching standard | First-use vocabulary, named shapes, worked primitives, real editable calculation, source-exact future canonical panel, five corrective questions, accessibility, recap and bridge. This paper designs those obligations; it implements none. |
| `documentation/NUMERICAL_TENSOR_CONTRACT.md`, `documentation/NUMERICAL_PLATFORM_API.md`, `documentation/VALIDATION_AND_EVIDENCE_POLICY.md` | Small dense binary64 state, finite boundaries, one result, detached immutable trace, explicit unavailable outcomes and independent later evidence. Historical freeze/wave language cannot lift the current hold or sign IV-65. |
| `documentation/dossier/SOURCE_REUSE_AUDIT.md` | Reuse source patterns without cross-book runtime imports. Do not treat its historic Git, HTTP, process or validation observations as fresh evidence. |
| `src/curriculum/book-iii.json` and relevant `documentation/dossier/PREREQUISITES_VERIFIED.json` mappings | III-35 and III-39 resolve to the two actual chapter slugs linked below. Links are source-mapped; no network request was made. |
| Sibling Book III `AGENTS.md`; `src/parts/p08/chapters/cross-validation-hyperparameter-tuning.mdx`, full text | Test membership is locked before selection; preprocessing belongs inside each fit; validation selection uses information; aggregation and exact ties must be declared. Group labels do not manufacture independence. |
| Sibling Book III `src/parts/p08/chapters/reproducibility-numerical-reliability.mdx`, full text; relevant `src/parts/p08/model/evaluation.ts` split/fit/metrics/numerics/provenance source | Complete inputs and arithmetic order matter beyond a seed. Metrics use inclusive thresholding, explicit denominator conventions and unavailable ratios. The source uses five probability bins and a sequential mean of divided terms; this candidate deliberately proposes two fixed bins and sum-then-divide for a different, fully disclosed tiny calculation. No claim of identical records or imported computation. |
| IV-58 `src/parts/p14/chapters/alignment-safety-and-evaluation-limits.mdx`, relevant teaching/numerical boundary text; full `src/parts/p14/model/iv58.ts` and `src/parts/p14/model/rubric.ts`; relevant `src/parts/p14/IV58Lab.tsx` | An evaluation proxy differs from a training objective and observed behavior. Retain raw criterion evidence when aggregates cancel. Actual stored operands determine ties. Whole saved root determines live questions, independently of the cursor. Its rubric ratings are not probabilities and must not be reused as such. |
| `src/platform/numerics.ts`, `src/platform/trace.ts`, `src/ui/LessonLab.tsx`, `src/parts/p09/TextLessonLab.tsx`, `src/parts/p09/model/text.ts` | Existing finite/error/tensor/snapshot and house UI behavior described in the reuse decision below. The text-specific integer trace is unsuitable for probability arithmetic. No shared API edit is authorized. |

Actual prerequisite links, taken from the map rather than guessed from titles:

- [III-35 — Cross-Validation and Hyperparameter Tuning](https://interactive-machine-learning.pages.dev/chapters/cross-validation-hyperparameter-tuning/).
- [III-39 — Reproducibility and Numerical Reliability](https://interactive-machine-learning.pages.dev/chapters/reproducibility-numerical-reliability/).
- IV-58 — Alignment, Safety and Evaluation Limits is the actual local prerequisite source read above. Future implementation should use the house prerequisite resolver for IV-58; this paper establishes no deployment origin or invented link to IV-65.

Books I–III, IV-08, IV-25 and every existing kernel remain read-only. No IV-63/64/65 producer/canonical/oracle application source and no owner IV-65 paper were read. No cross-chapter inference was substituted for the independent worksheet. No source integrity hashes, run provenance, accepted fixture counts or source-completion increments were generated.

## Beginner teaching sequence and vocabulary

Suggested opening prose: “Suppose an evaluator assigns a probability that each supplied answer meets a simple rule. We already know the four rule labels, so we can inspect every mistake. A score can change when we move a cutoff, peek at labels, or remove rows. Before calling one score better, ask exactly what changed and which rows it describes.”

This evaluates an **evaluator of supplied answers**. It does not generate text. A **rubric** is the stated rule for labeling an answer; a **label** y is 1 for meeting it and 0 otherwise. A **forecast** p is an authored number from 0 to 1 assigned to the event y=1. It is not a rating on IV-58's 0–2 scale. A **threshold** t turns a probability into a binary decision. A **positive** decision predicts y=1; it does not mean “confident,” “safe,” or “LLM-generated.”

An **evaluation cohort** is the selected set of rows being scored. **Overlap** means a declared row appeared in the fictional preparation material. In this paper that material is exactly the A and D prompt/candidate/label triples in the disclosed table. It is not a real training corpus. **Leakage** means information reserved for assessment influences how predictions or evaluation choices are made; deliberate access to these labels is one transparent example. A duplicate flag alone does not prove a real model memorized anything, and an unflagged item is not evidence that no semantic overlap exists.

A **confusion table** counts which predictions agree or disagree with labels. **Accuracy** is the fraction of decisions that agree. **Precision** asks, among positive predictions, what fraction have label 1. **Recall** asks, among label-1 rows, what fraction were predicted positive. Their denominators differ. A **Brier loss** penalizes the forecast itself by squaring p-y. **Calibration** compares forecasts with label frequencies among groups of forecasts; it is not another name for accuracy or numerical display precision. **Reliability** is the broader question of dependable behavior on a stated distribution and in stated conditions; this toy cannot establish it.

An **uncertainty statement** must identify its target and assumptions. Here the target is the observed score's sensitivity to deleting one of these particular rows. No random sampling assumption is supplied. **IID** means independent observations drawn from the same distribution; this related, handpicked arithmetic table is not claimed IID.

Teach A and B first: an error of -1/4 and an error of +1/4 point in different directions, yet both square to 1/16. Then reveal C's exact threshold tie and D's false positive. Only after these four rows introduce means, bins, leakage and deletion ranges. Keep the table, rubric, intervention label and limitations adjacent to the score. The worked screen must begin with solved defaults and an editable probability or threshold, then reveal the deeper evidence in readable tables.

## Shapes, units, fixed labels and metric definitions

Conceptually p and y are aligned arrays `[Item=4]` in A,B,C,D order. The overlap and inclusion decisions align with that same Item axis. The scalar t has conceptual shape `[]`; any future house tensor storage for a scalar must use a supported nonempty shape rather than pretend `tensor` currently supports rank zero. Bins use `[Bin=2]`. A confusion display may be a conceptual `[ActualLabel=2, PredictedLabel=2]` table with rows actual 0,1 and columns predicted 0,1: `[[TN,FP],[FN,TP]]`. No actual tensor names or serialized layouts are assigned here.

There is no batch, token, model-output, response-generation, feature or annotator axis in this candidate. Selecting fewer rows changes the cohort size, not the fixed source table. An empty selected cohort does not justify a zero-length tensor or a padded item.

Let J be the selected cohort and n its row count. For each selected row i, first obtain its effective forecast q from the declared leakage mode. Then save the actual comparison decision d=1 if q>=t and 0 otherwise, the correctness indicator c=1 if d equals y and 0 otherwise, residual e=q-y, and product s=e*e. Count TP for (y,d)=(1,1), TN for (0,0), FP for (0,1), FN for (1,0). Count by the four explicit cases rather than inventing continuous gradients of counts.

After the row evidence and sums:

- accuracy = sum(c)/n = (TP+TN)/n, provided n>0;
- Brier = sum(s)/n, provided n>0, with no extra class sum or factor 2;
- precision = TP/(TP+FP), provided positive-prediction count >0;
- recall = TP/(TP+FN), provided actual-positive count >0.

Each row has equal weight one. No class weighting, sampling weights, macro-fold average, smoothing, epsilon denominator, imputation or renormalization is applied. Confusion entries and denominators are item counts. p, t, accuracy, precision, recall and bin frequencies are dimensionless fractions in [0,1]. Residuals are signed probability differences; squared residuals and Brier are squared probability differences, numerically dimensionless in [0,1]. Bin gaps and the binned calibration summary use probability differences. They have a different meaning from squared loss. Percentage presentation, if offered later, multiplies a saved fraction by 100 only for display and must label percentage points for differences.

Exact equality at the represented threshold predicts 1. There is no epsilon band, random tie-break or rounding before comparison. At t=0 a forecast 0, including -0, predicts 1; at t=1 only a forecast exactly 1 predicts 1. C at q=t=1/2 predicts 1. This inclusive cutoff is a deliberate decision rule, not proof that 1/2 is the best cutoff.

## Default worksheet: every row before its aggregates

Defaults: all rows included, overlap A,D, peeking off, overlap exclusion off, t=1/2. Fixed labels remain [1,0,1,0].

| Row | q | y | Actual subtraction e=q-y | Product s=e*e | q>=1/2; d | c | Confusion contribution |
|---|---:|---:|---|---|---|---:|---|
| A | 3/4 | 1 | 3/4-1=-1/4 | (-1/4)*(-1/4)=1/16 | yes; 1 | 1 | TP +1 |
| B | 1/4 | 0 | 1/4-0=1/4 | (1/4)*(1/4)=1/16 | no; 0 | 1 | TN +1 |
| C | 1/2 | 1 | 1/2-1=-1/2 | (-1/2)*(-1/2)=1/4 | yes, equality; 1 | 1 | TP +1 |
| D | 3/4 | 0 | 3/4-0=3/4 | (3/4)*(3/4)=9/16 | yes; 1 | 0 | FP +1 |

Sequential squared-error partial sums in A,B,C,D order, beginning at +0, are 1/16, 2/16=1/8, 6/16=3/8, 15/16. Correctness partial sums are 1,2,3,3. Signed-error partial sums are -1/4,0,-1/2,1/4. Forecast sums are 3/4,1,3/2,9/4; label sums are 1,1,2,2.

Only then divide: Brier=(15/16)/4=15/64=0.234375; accuracy=3/4=0.75; mean signed error=(1/4)/4=1/16; mean forecast=(9/4)/4=9/16; label frequency=2/4=1/2. TP=2, TN=1, FP=1, FN=0, so precision=2/(2+1)=2/3 and recall=2/(2+0)=1. The exact fraction 2/3 is nonterminating in binary; no binary64 exactness is asserted for it.

Squared error prevents signed mistakes from canceling before averaging. Brier is not the square of the mean error: (1/16)^2=1/256 is not 15/64. Accuracy discards the sizes of probability errors; C is correct at the cutoff but contributes 1/4 loss.

## Meaningful change 1: raise only the threshold to 3/4

Restore all defaults first, then edit only t. Forecasts, labels, overlap, inclusion and leakage mode remain fixed.

| Row | Unchanged subtraction | Unchanged product | q>=3/4; d | c | Confusion contribution |
|---|---|---|---|---:|---|
| A | 3/4-1=-1/4 | (-1/4)*(-1/4)=1/16 | yes, equality; 1 | 1 | TP +1 |
| B | 1/4-0=1/4 | (1/4)*(1/4)=1/16 | no; 0 | 1 | TN +1 |
| C | 1/2-1=-1/2 | (-1/2)*(-1/2)=1/4 | no; 0 | 0 | FN +1 |
| D | 3/4-0=3/4 | (3/4)*(3/4)=9/16 | yes, equality; 1 | 0 | FP +1 |

Squared-error partial sums again are 1/16,1/8,3/8,15/16. Correctness partial sums now are 1,2,2,2. Thus Brier=(15/16)/4=15/64, accuracy=2/4=1/2, TP=1,TN=1,FP=1,FN=1, precision=1/(1+1)=1/2 and recall=1/(1+1)=1/2. Forecast-bin membership and calibration evidence also remain unchanged, since bins use probabilities rather than decisions. A change in accuracy alone cannot be interpreted as a change in forecast calibration.

As a separate boundary edit, t=7/8 makes all four default forecasts predict 0. Confusion entries become TP=0,FP=0,TN=2,FN=2; correctness [0,1,0,1] sums 2, so accuracy=1/2. Precision is undefined because TP+FP=0; recall=0/2=0 is defined. Brier still uses the four unchanged squared errors and is 15/64. These two different zero cases must not share a default value.

## Meaningful change 2: explicit label peeking on the overlap rows

Restore t=1/2 and all defaults. In the deliberate-peeking mode, assign q=y only for a row with overlap flag 1. Otherwise copy its original p. This is a literal label-dependent assignment, not “the model got more confident.” It is labeled **contaminated by construction**. Changing a flag changes this intervention's condition; it does not detect training data or simulate training.

| Row | Why this q | q | y | e=q-y | s=e*e | Decision and correctness | Confusion contribution |
|---|---|---:|---:|---|---|---|---|
| A | overlap; copy label 1 | 1 | 1 | 1-1=0 | 0*0=0 | 1>=1/2; d=1,c=1 | TP +1 |
| B | clean; copy p | 1/4 | 0 | 1/4-0=1/4 | (1/4)*(1/4)=1/16 | d=0,c=1 | TN +1 |
| C | clean; copy p | 1/2 | 1 | 1/2-1=-1/2 | (-1/2)*(-1/2)=1/4 | equality; d=1,c=1 | TP +1 |
| D | overlap; copy label 0 | 0 | 0 | 0-0=0 | 0*0=0 | d=0,c=1 | TN +1 |

Squared-error partial sums are 0,1/16,5/16,5/16; correctness partial sums are 1,2,3,4. Forecast partial sums are 1,5/4,7/4,7/4; label partial sums remain 1,1,2,2. Thus Brier=(5/16)/4=5/64=0.078125; accuracy=4/4=1; TP=2,TN=2,FP=0,FN=0; precision=2/2=1; recall=2/2=1. Mean forecast=(7/4)/4=7/16, and label frequency=1/2. The mean signed residual is (-1/4)/4=-1/16. Improved full-set Brier and accuracy result from directly using the labels on A,D.

### Preserve a genuinely matched clean comparison

The clean cohort is exactly included rows with overlap flag 0: B,C. Freeze its membership and all inputs while comparing peeking off and on. Do not compare an all-row baseline with a clean-only intervention as though only leakage changed.

| Clean row | q with peeking off | q with peeking on | y | Error in either mode | Product in either mode | d,c at t=1/2 |
|---|---:|---:|---:|---|---|---|
| B | 1/4 | 1/4 | 0 | 1/4-0=1/4 | (1/4)*(1/4)=1/16 | 0,1 |
| C | 1/2 | 1/2 | 1 | 1/2-1=-1/2 | (-1/2)*(-1/2)=1/4 | 1,1 |

Clean squared-error partial sums are 1/16,5/16; correctness sums 1,2. Both modes give clean Brier=(5/16)/2=5/32=0.15625 and accuracy=2/2=1; TP=1,TN=1,FP=0,FN=0, precision=1/1=1, recall=1/1=1. Removing overlap rows does not numerically improve either retained forecast. It changes which rows enter the denominator.

For the overlap stratum A,D alone, the original residuals -1/4,3/4 produce products 1/16,9/16, partial sums 1/16,10/16; its mean Brier is (10/16)/2=5/16 and accuracy=(1+0)/2=1/2. After peeking both errors and products are zero, so Brier=0/2=0 and accuracy=(1+1)/2=1. The full Brier drop is (15/64)-(5/64)=10/64=5/32; it comes entirely from A,D, with clean forecasts unchanged. A zero here is supported by actual nonempty rows, unlike an empty-cohort placeholder.

“Mark overlaps” leaves the full cohort intact and makes its provenance visible. “Exclude overlaps” changes membership before scoring and reports retained and removed row identities. With peeking on, excluded overlap rows cannot make the clean score change. Peeking on/off must still validate every raw probability, including those about to be overridden or excluded.

### Why removal cannot establish real-world reliability

A,D were handpicked overlap examples, not a randomized treatment group. B,C are also selected arithmetic items, share a narrow format and may share latent information with A,D. A clean-only score estimates no known population here. Removal can select easier or harder items, alter label balance and shrink coverage. A fixed clean subset supplies a matched check of this deterministic intervention, not a causal estimate of natural contamination, a memorization rate or evidence of reliability on future LLM tasks. Changing labels, thresholds, bins, flags or cohort membership after seeing scores is also evaluation design informed by the test; it must remain disclosed and cannot be sold as a fresh held-out result.

## Calibration worksheet: grouped frequencies, with cancellation visible

Use two **fixed probability bins**, independent of t: low [0,1/2), high [1/2,1]. The left edge is included in each bin; the low right edge is excluded, and the final right edge 1 is included. A probability 1/2 belongs only to high; 0 belongs to low; 1 belongs to high. Do not bin by predicted class, maximum class confidence, label or rank. This is positive-class forecast calibration.

For each occupied bin b, save membership, count n_b, sequential sums of q and y, their means sum(q)/n_b and sum(y)/n_b, signed gap mean(q)-mean(y), and its absolute value g_b. Define the **descriptive two-bin calibration gap** E as the sum over occupied bins of (n_b/n)*g_b. It is often called a binned ECE; the display must give this exact definition rather than imply a population calibration error. A bin's label frequency is not threshold accuracy. Empty bins have no means or gap, as specified later.

Default per-bin operands precede means and weighted aggregation:

| Bin | Rows in table order | q partial sums | y partial sums | n_b; mean q; label frequency | Signed and absolute gap | Weight times gap |
|---|---|---|---|---|---|---|
| low | B | 1/4 | 0 | 1; (1/4)/1=1/4; 0/1=0 | 1/4-0=1/4; g=1/4 | (1/4)*(1/4)=1/16 |
| high | A,C,D | 3/4,5/4,2 | 1,2,2 | 3; 2/3; 2/3 | 2/3-2/3=0; g=0 | (3/4)*0=0 |

Summing the two weighted contributions gives E=1/16+0=1/16=0.0625. Both high-bin means divide the exact same sum 2 by the same 3, so their rounded binary64 words would also coincide under the proposed order. This does not require storing the exact real 2/3.

Inside that apparently matched high bin, the signed item errors are -1/4,-1/2,3/4. Their partial sums are -1/4,-3/4,0, so their mean is 0/3=0. Their products remain 1/16,1/4,9/16, with partial sums 1/16,5/16,14/16; the mean squared error is (14/16)/3=7/24. D is a false positive. **Zero bin gap permits both wrong decisions and large opposing probability errors.** This is algebraic aggregation cancellation, not the floating-point cancellation demonstrated in III-39; do not conflate the two.

After the declared peeking intervention, redo bin membership because q changed:

| Bin | Rows | q partial sums | y partial sums | n_b; mean q; label frequency | Gap | Weight times gap |
|---|---|---|---|---|---|---|
| low | B,D | 1/4,1/4 | 0,0 | 2; (1/4)/2=1/8; 0/2=0 | abs(1/8-0)=1/8 | (2/4)*(1/8)=1/16 |
| high | A,C | 1,3/2 | 1,2 | 2; (3/2)/2=3/4; 2/2=1 | abs(3/4-1)=1/4 | (2/4)*(1/4)=1/8 |

Now E=1/16+1/8=3/16. Full-set accuracy improved from 3/4 to 1 and Brier decreased from 15/64 to 5/64, yet this binned gap increased from 1/16 to 3/16. Removing an error can also remove cancellation within a bin. None of these metrics is a synonym for another.

For the unchanged clean B,C cohort, low contains B: q sum 1/4,y sum 0,n_b=1, means 1/4 and 0,gap1/4,weight1/2,product1/8. High contains C: q sum1/2,y sum1,n_b=1,means1/2 and1,gap1/2,weight1/2,product1/4. E_clean=1/8+1/4=3/8 in either mode, with the same matched membership.

### Same forecasts, different bins

This is a paper counterexample, not an extra bin-editor feature. Partition the unchanged default table as [0,1/2), [1/2,3/4), [3/4,1]. B alone gives q sum1/4,y sum0,count1,means1/4 and0,gap1/4,weighted product(1/4)*(1/4)=1/16. C alone gives q sum1/2,y sum1,count1,means1/2 and1,gap1/2,product(1/4)*(1/2)=1/8. A,D give q partial sums3/4,3/2; y partial sums1,1; count2,means3/4 and1/2,gap1/4,product(2/4)*(1/4)=1/8. Their aggregate is E_finer=1/16+1/8+1/8=5/16, while the two-bin value was 1/16. Brier and accuracy have not changed. Choosing bins after inspecting the labels can make apparent calibration look better; two-bin E is a descriptive summary of its chosen grouping.

### Two complete calibration/accuracy counterexamples available through probability edits

Keep all labels, membership, overlap and t=1/2 fixed, with peeking off.

**Constant forecasts:** edit every p to 1/2.

| Row | e=p-y | Product | d,c |
|---|---|---|---|
| A | 1/2-1=-1/2 | (-1/2)*(-1/2)=1/4 | 1,1 |
| B | 1/2-0=1/2 | (1/2)*(1/2)=1/4 | 1,0 |
| C | 1/2-1=-1/2 | (-1/2)*(-1/2)=1/4 | 1,1 |
| D | 1/2-0=1/2 | (1/2)*(1/2)=1/4 | 1,0 |

Squared-error partial sums1/4,1/2,3/4,1; correctness sums1,1,2,2; hence Brier=1/4 and accuracy=2/4=1/2. All rows fall in high. Its q partial sums1/2,1,3/2,2 and y sums1,1,2,2 give identical means2/4=1/2, gap0,weight4/4=1,product0; E=0. Low is empty and has unavailable means, not fabricated zero means. TP=2,FP=2,TN=0,FN=0, precision=2/4=1/2 and recall=2/2=1. Perfect agreement of these empirical bin means does not give perfect decisions or population calibration.

**Correct threshold decisions with conservative forecasts:** edit p to [3/4,1/4,3/4,1/4].

| Row | e=p-y | Product | d,c |
|---|---|---|---|
| A | 3/4-1=-1/4 | (-1/4)*(-1/4)=1/16 | 1,1 |
| B | 1/4-0=1/4 | (1/4)*(1/4)=1/16 | 0,1 |
| C | 3/4-1=-1/4 | (-1/4)*(-1/4)=1/16 | 1,1 |
| D | 1/4-0=1/4 | (1/4)*(1/4)=1/16 | 0,1 |

Squared-error sums1/16,1/8,3/16,1/4; correctness sums1,2,3,4; Brier=(1/4)/4=1/16 and accuracy=4/4=1. Low B,D has q sums1/4,1/2,y sums0,0,count2,means1/4 and0,gap1/4,weighted product(2/4)*(1/4)=1/8. High A,C has q sums3/4,3/2,y sums1,2,count2,means3/4 and1,gap1/4,weighted product1/8. Thus E=1/8+1/8=1/4 despite perfect accuracy and precision=recall=1. A correct class decision need not assign probability one to its class.

The constant case has smaller E but worse accuracy and Brier than the conservative case. For this table the conservative forecasts distinguish the labels while constant forecasts do not. That empirical distinction still gives no deployment guarantee. Brier measures squared forecast error, which reflects more than calibration alone; a small Brier is not a certificate of calibration or real-world reliability.

## Descriptive deletion sensitivity, not a confidence interval

For a nonempty cohort of at least two items, delete each of its items once. Recompute accuracy and Brier on the remaining items with the same effective probabilities, labels, threshold, overlap policy and row order. Report the minimum and maximum of those deletion scores. Do not refit, recalibrate, change the cutoff, rebalance labels or recompute a probability from deleted labels. Do not subtract a rounded row loss from an already rounded total in the eventual binary64 calculation: score each retained subsequence afresh in its original order.

The following literal worksheets enumerate all deletions; their authority is the manual per-row errors/products above. Fractions are exact mathematical values, not claims about non-dyadic binary64 means.

### Default full cohort

Residuals in A,B,C,D order are [-1/4,1/4,-1/2,3/4], with products [1/16,1/16,4/16,9/16] and correctness [1,1,1,0].

| Deleted row; retained order | Retained loss terms, summed in order | Loss mean | Retained correctness, sum then mean |
|---|---|---|---|
| A; B,C,D | 1/16+4/16=5/16; +9/16=14/16 | (14/16)/3=7/24 | 1+1=2; +0=2; 2/3 |
| B; A,C,D | 1/16+4/16=5/16; +9/16=14/16 | (14/16)/3=7/24 | 1+1=2; +0=2; 2/3 |
| C; A,B,D | 1/16+1/16=2/16; +9/16=11/16 | (11/16)/3=11/48 | 1+1=2; +0=2; 2/3 |
| D; A,B,C | 1/16+1/16=2/16; +4/16=6/16 | (6/16)/3=1/8 | 1+1=2; +1=3; 3/3=1 |

Only after enumerating these scores take endpoints: accuracy deletion range [2/3,1]; Brier deletion range [1/8,7/24]. These are endpoints over four specified deletions, not a 95% interval. No coverage probability is defined. The full-set values 3/4 and15/64 remain separate from this range.

### Threshold 3/4, same forecasts

The residual and product arrays are exactly the same as the preceding worksheet. Thus all four loss sums and loss means are exactly those just listed. The per-item correctness array changes to [1,1,0,0]:

| Deleted row | Retained correctness, sum then mean | Retained Brier, using the same listed products |
|---|---|---|
| A | B,C,D: 1+0=1; +0=1; 1/3 | (1/16+4/16+9/16)/3=7/24 |
| B | A,C,D: 1+0=1; +0=1; 1/3 | (1/16+4/16+9/16)/3=7/24 |
| C | A,B,D: 1+1=2; +0=2; 2/3 | (1/16+1/16+9/16)/3=11/48 |
| D | A,B,C: 1+1=2; +0=2; 2/3 | (1/16+1/16+4/16)/3=1/8 |

Accuracy deletion range is now [1/3,2/3]; Brier deletion range remains [1/8,7/24]. This range, like accuracy itself, depends on the decision rule.

### Peeking intervention at threshold 1/2

Residuals are [0,1/4,-1/2,0], products [0,1/16,4/16,0], correctness [1,1,1,1].

| Deleted row; retained order | Retained loss terms and sums | Loss mean | Correctness sum then mean |
|---|---|---|---|
| A; B,C,D | 1/16+4/16=5/16; +0=5/16 | (5/16)/3=5/48 | 1+1=2; +1=3; 3/3=1 |
| B; A,C,D | 0+4/16=4/16; +0=4/16 | (4/16)/3=1/12 | 1+1=2; +1=3; 3/3=1 |
| C; A,B,D | 0+1/16=1/16; +0=1/16 | (1/16)/3=1/48 | 1+1=2; +1=3; 3/3=1 |
| D; A,B,C | 0+1/16=1/16; +4/16=5/16 | (5/16)/3=5/48 | 1+1=2; +1=3; 3/3=1 |

Endpoints: accuracy [1,1], Brier [1/48,5/48]. The zero width of the accuracy range says every deletion leaves correct decisions in this **label-contaminated toy**. It supplies no uncertainty bound on unseen performance and cannot repair leakage.

For the matched clean B,C cohort, deleting B leaves C: e=-1/2, product1/4, sum1/4, mean(1/4)/1=1/4; correctness1/1=1. Deleting C leaves B: e=1/4, product1/16, sum1/16, mean(1/16)/1=1/16; correctness1/1=1. Therefore clean accuracy range is [1,1] and clean Brier range [1/16,1/4] in both modes.

This method answers “how much would these observed scores change if one of these selected rows were absent?” It does not include new-task variation, model variation, label uncertainty, dependence, hidden contamination or distribution shift. A larger representative and appropriately separated evaluation would be needed to study those. No logarithm, square root, normal approximation, bootstrap, model fit or nominal confidence level is necessary for this bounded descriptive question.

## Genuine editable controls proposal

The full table is fixed in size and text; labels [1,0,1,0] follow the disclosed exact-integer rubric and are not user-editable truths. Future controls should edit each p independently over finite [0,1], t over finite [0,1], each row's overlap flag, each row's inclusion flag, the deliberate-peeking selector, and the exclude-overlap selector. Flags/selectors use numeric VALUE domains {0,1}, with plainly explained meanings. Defaults: original p table, t=1/2, all inclusion flags1, overlap [1,0,0,1], both modes0. A label editor, free-form dataset import, bin editor, random seed, training loop and statistical-interval options are unnecessary.

Use the house native labelled numeric controls. Group secondary overlap/membership controls in existing disclosure groups. If retaining the raw negative-zero admission proposed below, numeric integer flag controls with step1 can preserve -0; the existing choices parser rejects a literal '-0'. Do not claim a select already preserves an entered flag's signed-zero word. The final control bindings and field spellings remain an unsigned owner decision.

Editing a probability must perform subtraction, multiplication, comparisons, cohort reductions, bins and deletion scores from the new actual number. Arbitrary admitted values, such as 5/8 or an entered finite decimal, must work; the examples in this paper are fixtures for explanation, not a lookup table of presets. Peeking may override a marked row's effective q, but its original p remains saved and editable. Turn peeking off to observe that p again. Flags alter provenance assumptions or membership, not the authored label or answer text. The UI should always disclose which effective probabilities used labels.

For clean comparisons, score the selected cohort and its overlap-free subset from the same saved inputs in each mode. A clean-only selection uses the same overlap-free membership for both peeking settings. Report retained identities and n for each cohort, and make a change of population explicit. Reset restores the entire stated example, not just t or p.

There is no need for a new chart to teach this mechanism: a complete item table, confusion table, bin table and deletion table with textual explanations expose every operand. If a later simple diagram is added, it must project the saved values. Keyboard/touch equivalence, labelled controls, visible draft errors, focusable scroll regions, semantic headers/captions, reduced motion and concise aria-live updates are design requirements only; no accessibility or layout result is asserted.

## Undefined denominators and empty evidence

Every undefined mathematical quantity must be presented as unavailable with its specific saved reason. No NaN, infinity, zero placeholder, epsilon replacement, implicit default fill or invented padding row is allowed.

| Situation | Required semantic outcome |
|---|---|
| All inclusion flags0, or active exclusion removes every included row | Selected n=0 is a real count; accuracy, Brier, bin calibration aggregate and deletion endpoints are unavailable because no selected items exist. Preserve raw/provenance evidence, but show no successful score. The existing whole-result unavailable alternative with code UNAVAILABLE can express this case. |
| Full selected cohort exists but every included row is marked overlap | Full scores remain meaningful for those disclosed rows; the paired clean assessment is unavailable because there are no clean rows. It must not borrow the full denominator or show clean Brier0/accuracy0. If clean-only mode is selected, the active cohort is empty as above. |
| A bin has count0 | Count0 and empty membership are defined. Probability mean, label frequency, signed gap and absolute gap are unavailable. Do not evaluate a mean or 0*undefined. Aggregate E only over occupied bins with their original n_b/n weights; no smoothing and no invented “perfect empty bin.” |
| TP+FP=0 | Precision unavailable: no predicted positives. TP=0 with TP+FP>0 instead gives defined precision0. |
| TP+FN=0 | Recall unavailable: no actual positives. TP=0 with TP+FN>0 instead gives defined recall0. |
| One selected item | Its loss, confusion counts and accuracy can be defined. Deleting it leaves n=0, so the deletion range is unavailable; do not fabricate [0,0] or a range from the original singleton. |
| No selected items in a requested comparison stratum | That stratum's rates, losses, bin means and ranges are unavailable even if another stratum is nonempty. |
| Invalid raw input or nonfinite arithmetic | Existing typed input/numerical unavailability, with the reason, no successful metrics and no graded questions. A retained previous valid state is not displayed as a result of the invalid draft. |

Availability must travel with the saved evidence, independently of the cursor. The existing shared `NumericalResult` provides a top-level unavailable alternative but no established per-metric nullable-number API. **This is an explicit integration decision, not a claimed existing schema.** Proposed minimal treatment: a valid whole record retains available numeric outputs and count/membership evidence; omit an unavailable metric's numeric alias/tensor cell and save its unavailability reason in the existing text evidence. The chapter's projection consumes that saved decision and displays “unavailable — [reason]”. A missing value without a saved reason is an implementation defect, not permission to print zero. If the lead instead wants a local typed per-metric alternative, it must be explicitly adopted and bound before implementation; do not silently extend the shared platform or place null/string values in numeric outputs. No names or serialization keys for this choice are signed here.

Concrete zero-positive fixtures achievable by the proposed controls:

- Restore default p, set t=7/8: all decisions0; precision unavailable, recall0, accuracy1/2 and Brier15/64 as derived above.
- Include only B,D at t=1/2, peeking off. Their residuals1/4,3/4 produce products1/16,9/16, sum10/16 and Brier(10/16)/2=5/16. Correctness [1,0] sums1, accuracy1/2; TP=0,TN=1,FP=1,FN=0. Precision=0/1=0 is defined, recall unavailable because there are no label-1 items.
- Include only C at t=1/2: e=-1/2, product1/4, Brier(1/4)/1=1/4, accuracy1, recall1, precision1. Its deletion range is unavailable, even though its own score is defined.

## Binary64, WORD/VALUE and trust-boundary proposals

These are **source-contract proposals** for later signature. They do not assert any actual IV-65 binding, parser, observer protocol, metadata inventory, operation count, tolerance or public API exists.

1. **Boundary and priority.** Accept only the complete fixed-size input record of the agreed controls, with exactly the expected own data fields on an ordinary or null-prototype object. Reject extra/symbol/missing fields, arrays, inherited substitutes and accessors. Inspect every descriptor before reading data values. In a fixed proposed raw order (A's p/overlap/inclusion, then B, C, D, then t/peeking/exclusion), inspect **all** values as actual finite binary64 numbers before any range or integer-domain decision. Only then enforce p,t in [0,1] and flag/selector VALUE domains {0,1}. No strings or Booleans at the pure numerical boundary, coercion, clipping, partial defaults or skipping a filtered/overridden row's input. A nonfinite D forecast must be rejected even when D is excluded or its forecast would be replaced by its label. Descriptor faults precede finite faults; finite faults precede domain faults in the declared order. A GUI numeric-text conversion is a separate boundary, not a permissive numerical API.
2. **Signed zero and equality.** Admit -0 wherever numeric VALUE membership admits0, including forecasts, t and numeric flags. Preserve its bit pattern in raw state and every promised operand/copy. WORD means bit-exact binary64 copy/operation evidence, distinguishing +0 and -0. VALUE means exact discrete numerical meaning for membership, decisions, confusion counts, item/bin indices, selectors' interpretation and denominator counts; +0 and -0 compare equal there. A raw numeric flag is still copied as WORD even when interpreted as discrete VALUE. Fixed rubric labels are the declared literal0/1. Ordinary JSON conversion can erase a negative-zero word, so it cannot establish word-preserving capture; no transport design is silently adopted here.
3. **Operation order.** Use separate round-to-nearest, ties-to-even binary64 primitives. First capture raw inputs. For A,B,C,D, save effective q from copy-or-label assignment, compare actual q>=t, compare the decision with y, subtract q-y once and multiply that saved residual by itself once. Raw validation precedes any membership/leakage shortcut. A simple proposed evidence strategy computes these bounded row records for all four items, then uses explicit inclusion/exclusion masks for reductions; an excluded item must never contribute to a cohort sum. Sum selected rows from +0 in original order and divide once by the positive count. Preserve real intermediate words; do not reassociate or substitute sum(e)^2 for sum(e*e).
4. **Bin order.** Use the actual q and fixed boundaries; iterate low then high, and items in table order. For an occupied bin, save sequential sums q and y, divide each by the same positive n_b, subtract the actual means, take absolute value, compute n_b/n, then multiply that saved weight by the saved absolute gap. Sum occupied contributions in bin order from +0. These are separate operations; a different algebraic reduction is not presumed word-equivalent. A calibration “zero” must follow actual saved means, not an ideal symbolic cancellation shortcut.
5. **Deletion order.** Enumerate deletions in retained item order; recompute each retained subsequence with the same primitives. Compare the actual saved accuracy/loss values to obtain endpoints. Exact endpoint ties may keep the first deletion in original order for explanatory identification. A range endpoint's value is separate from that identifying discrete index. No confidence, variance or gradient is inferred from it.
6. **Zero arithmetic and finite results.** A copied -0 q remains -0 when peeking is off; q=-0 minus a fixed +0 label gives -0, and (-0)*(-0) gives +0. Summing nonnegative losses from +0 gives a nonnegative loss, with no forced sign normalization of operands. A peeking assignment to the fixed label0 produces that label's +0, while the original raw p word is still retained. Comparisons treat signed zeros equally, abs produces +0, and count zero has a discrete VALUE role. Check every arithmetic boundary for finiteness before saving or displaying it.
7. **Underflow and exactness.** The manual dyadic losses above are exactly representable; fractions such as 2/3,7/24,11/48 need rounded binary64 division. For arbitrary admitted tiny residuals, a square may round to +0 even when the residual is nonzero. Under the foundation contract's allowance for finite underflow, propose retaining the actual residual and rounded product and visibly stating “squared error rounded to zero” for that case, not declaring exact agreement. This intentionally differs from Book III's local multiplication helper that rejects underflow. The lead must adopt this choice explicitly; no zero-error claim or unexplained tolerance follows from it. There are no native elementary-function calls required by this scoring method.
8. **Copies and error catches.** Reuse detached plain-data snapshots. Labels, saved inputs/outputs, membership, text, axes and ordering must agree throughout a record. A display precision setting never changes a threshold, bin, product or next operation. Catch known numerical/input faults at the chapter boundary; unexpected programming/resource faults should propagate as in IV-58 rather than become plausible evaluation scores. Observer/factory shapes, if any are later adopted, are trusted structural interfaces, not authentication of physical execution. Do not add a branded verifier or an invented evidence protocol for this paper.

Bounded inputs make this a fixed small scalar calculation. No exp, log, square root, matrix factorization, model call, fitting or random draw is needed. A mathematical bound is not a timing, native-execution claim or acceptance result. No claim about an actual frame/tensor/work total is made; those depend on a later signed operation graph and actual source.

## House reuse and the actual new chapter work

Reuse **existing small primitives and UI patterns**, not IV-58's rating mathematics:

| Existing source facility | Suitable reuse / concrete limitation |
|---|---|
| `finite`, `bounded`, `NumericalFault`, `unavailable`, `tensor` in existing numerics source | Finite scalar/error and named-axis tensor facilities are sufficient for small probability tables. `tensor` requires dense nonempty dimensions, caps dimensions/elements and defaults to float64. Declare discrete roles explicitly; do not smuggle unavailable values into it or invent empty/padded tensors. No change to shared helpers is requested. |
| `snapshot`, `traceFrom` | Detached frozen plain data and the existing trace limit. No typed-array freezing, live references or screenshot records. A later actual graph must satisfy the limit; this paper does not invent its frame count. |
| IV-58 `rubricTrace` and raw-guard pattern | Useful pattern for finite scalar capture, unique operation identities and known-fault handling. The trace factory can capture scalar evidence, but importing a rubric-owned helper into this chapter is an ownership decision. Prefer a tiny chapter-local capture using existing StepRecord/snapshot facilities if direct reuse would create semantic coupling. Do not refactor the rubric just to share a few lines. |
| House `TextLessonLab`, already used by IV-58 without text controls | Supplies signed-zero display, full saved-root projection, complete-draft validation, grouped controls, reset, trace selection and exercise clearing. Its `projection(result,selectedStep)` naturally allows full tables to use the root and highlight the selected operation. No new lab wrapper or shared editor is needed. |
| Plain `LessonLab` | Has scalar controls and projections, but its general String formatting can hide -0 and its saved-state navigation is a different pattern. Prefer the actual IV-58 house usage for this signed-word evidence rather than asserting the plain lab already fulfills every proposed detail. |
| Text-specific `textTrace`/`textState` | Integer-only operands and text/tokenization assumptions are inappropriate for probability arithmetic. Do not use merely because the host component is named TextLessonLab. The `texts` evidence channel can still carry authored prompt/rubric/availability explanations. |
| Book III probability metrics | Read-only conceptual precedent for threshold/confusion/Brier/bin definitions. Different bin count, mean order and null conventions prevent treating it as the same method. No runtime import or copy of the whole cross-validation application. |

The genuinely new local work, if later signed, is the **fixed-table probability scoring method with explicit peeking, cohort masks, two-bin evidence and deletion sensitivity**, plus its beginner projection and explanations. It is not a new tensor engine, generic evaluation framework, LLM benchmark suite, training subsystem or verification platform. Do not silently alias IV-58's criterion/rank/gradient helpers to probabilities or claim that those helpers already implement leakage evaluation.

The eventual canonical source display must show its actual complete calculation, guards and ordering from the actual saved canonical source, as required by the authoring contract. This paper supplies no canonical file, test file, oracle file or proposed code path. No reference interpreter/import was used to construct the worksheet.

## Single saved result and cursor-independent teaching

Future state flow: complete valid controls -> one pure evaluation -> one detached saved root -> summaries, all tables, equations, inspector, text explanations and five question concepts. The selected trace operation highlights its **saved operands and outputs**. It must not become a second evaluator. Computation must never run separately in a table renderer, exercise option renderer or announcement to manufacture evidence.

The saved root should preserve the entire authored table/rubric and raw control words; the original and effective forecasts and why each changed; inclusion/overlap identities; every row residual/product/decision/correctness; cohort counts, partial sums and divisors; confusion counts and denominators; bin membership/sums/means/gaps/weights/contributions or unavailable reasons; and every deletion's retained membership, sum, denominator, score and endpoint identification. These are required **semantic contents**, not assigned public keys, types, IDs, tensor names, aliases or counts. Keep labels, units and provenance with the values they explain.

All full-result tables and the live question read the current whole root even when the cursor points at an early row operation. Only the operation view and highlight follow the cursor. Selecting a saved step must not replace a full score with a partial sum or switch the clean/full cohort. There is no parameter-update history in this chapter; editing any actual input ends old playback, starts a new complete evaluation and clears grades. Reset restores the whole default and first operation. Navigation clears grades using existing house behavior; opening evidence does not edit inputs or grade state.

Invalid drafts retain the last valid state internally but withhold all computed projections, saved-input explanations and questions until repaired or reset. Stale valid numbers cannot masquerade as a score for a malformed new probability. For valid inputs with mathematically unavailable components, show the saved specific reasons and the other defined evidence; do not mark the input invalid merely because precision has no denominator.

## Exactly five future corrective concept designs

These are designs on paper only: no final exercise IDs, option bindings, registration, graded widgets or exercise-count increment.

1. **Vocabulary / evidence role.** Ask what p=3/4 for A means. Correct: a hand-set forecast that A meets the fixed rubric. Corrective feedback rejects “three quarters of a measured LLM's answers are safe” because no model was run, no such sampling occurred and the rubric is arithmetic correctness. It also rejects treating overlap1 as proof of memorization. This is an accessible concept check before equations.
2. **Arithmetic and shape.** State the complete default table. Ask for C's error/product and the full mean Brier. Correct: C gives -1/2 and1/4; the four products sum15/16 and divide by Item count4 to give15/64. Feedback for 15/16 explains missing the mean denominator; feedback for1/256 explains squaring the mean signed error instead of averaging per-item squares. Explain that Item is an aligned row axis, not a probability class axis requiring an extra factor2.
3. **Cutoff arithmetic / intervention prediction.** With all defaults and peeking off, raise only t to3/4. Correct: inclusive ties keep A,D positive, C becomes negative, TP=1,TN=1,FP=1,FN=1, accuracy1/2, Brier15/64. Feedback for dropping A or D explains >= at equality. Feedback for changing Brier explains that no q or y changed. Contrast with the disclosed peeking edit, which changes q on A,D and therefore actually changes squared losses.
4. **Current WHOLE saved record, independent of cursor.** Generate the prompt and answer evidence from the current root: show exact included/clean row identities, raw/effective forecasts, labels, t/modes, saved confusion counts, correct count, squared-error numerator, n and saved availability. Ask which statement gives the active cohort's saved accuracy and Brier and correctly describes the matched clean comparison. The keyed conclusion must read the actual current root's saved scores/reasons, never this paper's defaults or the selected row step. Corrective feedback walks through that root's saved per-item products and divisors, inclusive ties and unavailable cases. A partial-sum distractor explains why the cursor is an inspection choice. If no active cohort exists, the correct explanation is unavailable due to no selected items; never substitute zero. Invalid drafts withhold the question entirely.
5. **Transfer / counterexample and uncertainty.** State the constant-half forecast case and the default deletion worksheet. Correct: observed two-bin E=0 coexists with accuracy1/2 and Brier1/4; the default accuracy range[2/3,1] describes specified deletions only. Feedback for “calibration proves accuracy or reliability” uses the opposing residuals and false positives. Feedback for “95% confidence interval” explains absent IID sampling/coverage assumptions; a zero-width contaminated accuracy range also cannot undo peeking or sample selection.

Future recap: state the cohort and rubric before quoting a metric; separate probability errors from class decisions; expose overlap and deliberately changed forecasts; report bin membership and empty evidence; describe deletion sensitivity within its actual scope. Bridge to IV-66 conceptually: an integrated text-to-output trace will still need declared evaluation data and boundaries. Do not create or promise an available capstone route here.

## Literal manual fixtures and future source-test design — all UNRUN

Everything in this subsection remains inside this paper. No test assertions, fixture/oracle artifacts, command entry points, app code or canonical source have been authored outside it. The worksheet, not a producer implementation, supplies the independent expectations.

| Proposed fixture / source obligation | Exact expected evidence or failure |
|---|---|
| Default full cohort | q[3/4,1/4,1/2,3/4], y[1,0,1,0], errors[-1/4,1/4,-1/2,3/4], squares[1/16,1/16,1/4,9/16]; loss sum15/16,n4,Brier15/64; TP2,TN1,FP1,FN0,correct3,accuracy3/4; E1/16; deletion endpoints as fully enumerated above. |
| Threshold3/4 | Same q/errors/products/loss; decisions[1,0,0,1], TP1,TN1,FP1,FN1,correct2,accuracy1/2; precision=recall1/2; E unchanged; accuracy deletion range[1/3,2/3]. |
| Peeking on, A,D overlap | q[1,1/4,1/2,0], errors[0,1/4,-1/2,0], squares[0,1/16,1/4,0], loss sum5/16,n4,Brier5/64; TP2,TN2,FP0,FN0,accuracy1; E3/16; accuracy range[1,1], Brier range[1/48,5/48]. |
| Matched clean B,C | Both modes q[1/4,1/2], y[0,1], products[1/16,1/4],loss5/16,n2,Brier5/32,accuracy1,E3/8; accuracy range[1,1],Brier range[1/16,1/4]. Full-cohort change cannot be substituted for this comparison. |
| Constant-half and conservative forecasts | The two fully derived tables above: respective (accuracy,Brier,E)=(1/2,1/4,0) and (1,1/16,1/4). Empty low bin in the first has unavailable means. |
| Bin endpoints and cutoff endpoints | p0 is in low; p1/2 andp1 are in high. At q=t predict1, including q=t=0 and q=t=1. No epsilon or rounded-display comparison. |
| Missing denominators | All excluded -> no active scores; all marked overlap -> no clean scores; onlyB,D -> recall unavailable with precision0; t7/8 -> precision unavailable with recall0; singletonC -> deletion range unavailable. Keep defined counts and saved specific reasons. |
| Probability editor actually computes | A-only, peeking off, p_A=5/8,y_A=1,t1/2: e=5/8-1=-3/8, product(-3/8)*(-3/8)=9/64, sum9/64,n1,Brier9/64,accuracy1. Low bin empty; high sumq5/8,sumy1,count1,gap3/8,weight1, E3/8. This non-default input is not selected from a canned result table; deletion range unavailable. |
| Raw finite stage before domains | Combine p_A=2 (finite but out of domain) with nonfinite p_D while D is excluded/overridden. After valid descriptors, the all-finite stage must report the nonfinite fault before any p_A domain decision. Never short-circuit validation because a row is excluded or a peek mode would copy its label. |
| Shape / input / fault isolation | Missing or extra field, symbol field, inherited replacement, accessor, array/exotic container, string/Boolean scalar, fractional flag, out-of-range probability or threshold are unavailable at the declared stage. A known fault returns the house typed unavailable state. An unexpected programmer fault propagates. Descriptor inspection does not authenticate hostile proxies or native execution. |
| Signed-zero words | With B-only,q=-0,y=+0,t=-0,peeking off: raw p/t words remain-0, residual -0, square+0; inclusive d1 gives FP1,correct0,accuracy0,Brier+0,precision0,recall unavailable. Copying or JSON-round-tripping must not silently change promised words. Reset restores declared defaults. |
| Whole-root and immutable evidence | An edit creates a fresh detached record; changing a returned array cannot alter prior frames. Cursor changes highlight/operation only. Every full table and live answer retains the same current whole-root evidence. Invalid draft hides stale results; reset/navigation clear grades as specified. All presentations consume saved values/reasons. |

For later verification design, V0 concerns complete domains/dense shapes/order/availability; V1 uses these manual literal fixtures; V2 must independently derive expectations before reading a later producer; V5 must compare canonical/TS actual operation records and words under the adopted order, including signed zeros and non-dyadic divisions; V6 must inspect actual edited/invalid/replay/reset/keyboard/touch/accessible projections. No numeric tolerance is invented here to excuse mismatches. Dyadic hand cases give exact literal targets for the stated primitives; non-dyadic rational expressions specify the mathematical target, and later actual binary64 expectations must respect the signed operation sequence. Transcendental-library tolerances and framework comparisons are unnecessary for this candidate. Gradient checks are not a substitute for discrete threshold/bin/membership cases and no derivative of those decisions is proposed.

Source-only review of future tests must ensure they examine all saved row/aggregate/bin/deletion evidence and undefined branches, not just four summary numbers or a copied producer output. Machine verification, independent executable authority, whole-record parity, actual views and acceptance all remain future owner work under separate runtime clearance. Merely writing or reading this plan is not V0–V6 execution.

## Precise decisions reserved for the lead before any implementation signature

Every item here is **UNSIGNED**. This bounded paper does not seek a signature or wait for one.

1. **Serial gate and scope.** First obtain the actual IV-64 source checkpoint through the lead's process. The supplied state says IV-62 active and IV-63/64 papers unsigned; this preparation has neither established nor assumed a later checkpoint. Then, and only then, the lead may issue an explicit IV-65 SIGNATURE for a bounded application packet. Paper authorization, these derivations, older master implementation permission and progress in another worker are insufficient. Source implementation permission would still not lift FluxGeo execution HOLD.
2. **Task semantics.** Adopt or revise the fixed four prompt/candidate/rubric triples, immutable binary labels, hand-set positive-class forecasts and declared A,D overlap. Decide explicitly that this is evaluator scoring, not LLM generation or a real benchmark. Preserve exact curriculum identity/prerequisites/boundary.
3. **Metric semantics.** Adopt inclusive represented cutoff ties; equal item weights; binary Brier without factor2; explicit confusion/precision/recall denominators; fixed positive-class bins and occupied-bin weighting; matched clean membership; and the deliberate copy-label leakage intervention. Sign no accuracy/calibration/precision/reliability equivalence.
4. **Uncertainty and selection.** Adopt deletion endpoints for accuracy and Brier only, recomputed without refitting, with the descriptive label and all no-population/no-CI limitations. Reject renaming these ranges confidence intervals or reporting the full-to-clean score difference as the causal effect of leakage.
5. **Numeric contract.** Adopt the raw order/descriptor/all-finite/domain precedence, complete data-only input, per-primitive binary64 order, signed-zero WORD/VALUE role split, finite checks, underflow disclosure and fresh ordered deletion reductions. Resolve word-preserving transport separately if one is needed; do not infer it from JSON compatibility.
6. **Availability representation.** Resolve the explicit shared-platform gap for per-metric/paired-clean unavailability: saved text reasons plus omitted numeric cells using the existing evidence channel, or an explicitly approved local alternative. Require a reason for every omitted mathematical metric and defined outputs for independent available quantities. No fake zero, missing-reason fallback or unauthorized shared API extension.
7. **Reuse and actual bindings.** Select the existing TextLessonLab usage and finite/tensor/snapshot facilities, with a small local scoring/trace method rather than rubric or text-integer semantics. Before coding, name the actual state binding, operation/tensor/alias/text identities and disjoint ownership in the lead's signed specification, then audit actual source for consistency. This paper deliberately supplies no invented public schema, CLI, test path, metadata count or claim about a nonexistent method. No protected kernel edit is needed.
8. **Teaching and later evidence.** Adopt the five future question concepts, whole-root/cursor separation, exact narrative and worked tables, genuine controls, draft/reset behavior, source-exact later canonical display and explicit undefined feedback. Later authors need disjoint lead-owned assignments and independent expectations before producer reads. Only later authorized evidence can support implementation/validation/acceptance counts.

## Bounded completion and STOP

Independent preparation is complete **as an unsigned paper only**. The early substantive save was extended in this same sole file with the full disclosed table, manual default and edits, leakage comparison, calibration/accuracy counterexamples, deletion sensitivity, source reuse audit, numeric/undefined-state proposals, five teaching concepts and future source-test design.

**All checks UNRUN.** No numerical scratch, Python/Fraction/Decimal/NumPy/reference/oracle execution, imports, discovery of executable entry points, AST/parsing/count programs, tests, type checks, builds, installs, servers, browsers, screenshots, accessibility/offline checks, benchmarking, profiling, training or model/service calls. No timings, native-execution claim, acceptance increment, publication, Git operation, app message, goal, nested spawn/resume/delegation or application/test/fixture source write. Zero nested agents were created or resumed here. Only the owned paper was written; all source texts were read-only.

The supplied actual source61/66, exercises305, whole Parts14, runtime0 baseline is unchanged **by this work**; no fresh recount or later-worker status is claimed. No owner signature, IV-64 checkpoint, implementation authorization, frozen reference, passed check or release readiness is implied. No background continuation, waiting or later work is started.

**UNSIGNED INDEPENDENT IV-65 PAPER COMPLETE — ALL CHECKS UNRUN — STOP.**
