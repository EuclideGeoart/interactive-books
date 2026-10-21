# C — p10a teaching source handoff

**IMPLEMENTATION COMPLETE — UNVALIDATED — OWNER VALIDATION REQUIRED**

**SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED** describes this manual teaching review only. Whole-Part acceptance, execution, build, runtime parity and freeze are not claimed.

Signed authority: `documentation/dispatch/p10a.md`, including namespace, logit-argmax and owner-adopted ordered-inventory clarifications. Baseline `99694f917fc5c8fa32b125c5e4f87d50f9c4c5b4`. C read AGENTS.md, the complete master assignment, CHAPTER_AUTHORING.md and the entire signed packet before writing. Manual mathematics below was written before reading new A/B implementation. Final actual source matching followed owner adoption.

## Signed hand mathematics, established first

Let e=exp(1), Z=e+2, S=1+2/e=Z/e, r=e/Z, q=1/Z. Public prediction IDs [97,98,512] name a,b,EOS and map to classes [0,1,2]. Input E has only two rows [1,0],[0,1]; U rows [1,0,0],[0,1,0]; bias is zero. For a, the three pairs of products are (1,0),(0,0),(0,0), giving logits [1,0,0]. For b they are (0,0),(0,1),(0,0), giving [0,1,0]. Both row maxima are1. a shifts [0,−1,−1], exponentials [1,1/e,1/e]; b shifts [−1,0,−1], exponentials [1/e,1,1/e]. Sum from zero in class order gives real denominator S, probabilities [r,q,q] and [q,r,q]. Factored target NLL=(m−targetLogit)+lnS.

IV40 aba: compute each distribution before selecting its observed next target. Targets b|a and a|b have probabilityq and NLL1+lnS=lnZ. Conditional observed likelihoodq²=1/Z² GIVEN first token a, total NLL2lnZ. Final row predicts a with stored probabilityr and no observed next target. T1 has empty continuation product1/sum0 and a real next distribution, not first-token empirical success. Change x2 to b: earlier row0/1 logits fixed; row1 target loss becomeslnZ−1, likelihoode/Z², total2lnZ−1. Change x0 with x2 fixed: final logits fixed by field1.

IV41 a,b,EOS,PAD: real rows a→b,b→EOS have probabilityq, NLLlnZ, weight1; EOS→PAD has no gather/probability/NLL. Count2,sum2lnZ,meanlnZ,PPLZ. m0=0 retains real NLL but contributes0 and leaves count1. Change s2=b: real losseslnZ andlnZ−1 give meanlnZ−1/2 with both masks; then m0=0 yields meanlnZ−1 and PPLZ/e. Change s2=a alone leaves two computed rows with a PAD target at row2. Then s3=b gives third real pair a→b, map[0,1,2],count3,sum3lnZ,meanlnZ. All effective masks0 makes the whole aggregate unavailable, with no fabricated partial tensor output or mean.

IV42 diagonal unit logits, targets a/b/EOS and all masks1: each NLLlnS=lnZ−1; count3,sum3lnS,meanlnS,PPLS. dMean/dLogit diagonal(r−1)/3, offdiagonalq/3; exact row total(r−1+2q)/3=0. Change y0=b: row0 losslnS+1, total3lnS+1,meanlnS+1/3,PPLSexp(1/3). Keeping only m0=1 gives count1,meanlnZ,PPLZ, first gradient row(r,q−1,q) and other gradient rows exactly0. Uniform zero logits give terms[1,1,1],S3,P1/3,NLLln3,PPL3 for every allowed target with positive effective count. With masks[0,1,0], count is1 and the middle gradient has no mean factor1/3. Common row shifts cancel over the reals; representability/rounding qualifies floating comparisons.

Two affine products of magnitude≤4 plus bias magnitude≤4 imply |z|≤12, gap≤24, NLL≤24+ln3. IV42 |z|≤40 implies gap≤80,NLL≤80+ln3. Positive-count means obey the same bound and PPL≤3exp(80) is finite in binary64. Factor exp(m) from the sum to prove stable LSE/NLL. Differentiate logsumexp to obtain P, subtract the target indicator, then multiply by fixed mask/count. This analytic derivation is not independent numerical validation.

Signed precision cases are explained, not executed. For [0,Number.MIN_VALUE,0], computed logit1 is strictly greatest although all stored P can round equal1/3; select b and retain its storedP. For row0(40,−40,−40),targeta,masks[1,0,0], positive terms exp(−80) can disappear when added to1. Stored S1/targetP1/NLL0/mean0/PPL1 and targetgradient0 can coexist with positive tiny off-target probabilities/gradients. Exact NLLln(1+2exp(−80))>0. This is rounding, no clipping and no no-data success. Exact gradient row-sum0 need not hold for individually rounded stored components.

## Exact C footprint

All four files are new sources in this packet. Root:
`/media/mario-geometry/WD_SN7100_NVMe/coding-projects/interactive-books-worktrees/book-iv-development/Interactive-Neural-Networks-Transformers-LLMs-Book`.

- `src/parts/p10/chapters/autoregressive-next-token-prediction.mdx`
- `src/parts/p10/chapters/teacher-forcing-and-shifted-targets.mdx`
- `src/parts/p10/chapters/cross-entropy-nll-and-perplexity.mdx`
- `documentation/parts/p10/C_TEACHING_NOTES.md`

No implementation, comments, fixtures or tests outside this C footprint were edited. C owns no callers, exports, registration, configuration or test entry points. The existing lab components, PythonSource source prop and prerequisite resolver are reused. Lead owns all Git/index operations. Earlier Parts, Books I–III, shared code and IV08/25 are untouched by C.

## Final actual source matching

Source-read the actual A `controls.ts`, `LanguageView.tsx`, all three `IV40Lab.tsx`/`IV41Lab.tsx`/`IV42Lab.tsx` files including ALL prompts/options/feedback and both dynamic branches, the adopted four model sources and complete A_AUTHOR_NOTES inventory. Source-read B's maintained `code/python/p10/language_reference.py`, all three actual wrappers and final B_PYTHON_NOTES. No module was imported/evaluated.

Controls are described by their actual labels and keys: IV40 T/x0/x1/x2; IV41 s0..s3/m0..m2; shared 13 E/U/bias fields; IV42 nine z controls/y0..y2/m0..m2. Group labels and reset/trace controls match actual source. The two physical-row/class view selectors only choose inspection; exercises use starting inputs. IV40 live question3 uses transition_0 or T1 empty identities, not the final-row argmax. IV41 live question3 uses row0 actual NLL/weight/contribution. IV42 live question3 uses gradient_0_0, including its masked branch. Each final MDX five-outline section now follows those actual arrays in order.

Actual tensor naming is preserved: input E[2,2], U[2,3], Bias[3]; IV40 Position/Class distribution axes and Transition targets; IV41 Slots[4]/PhysicalSlot, metadata[3]/PhysicalRow, ComputedPositions and compact ComputedRow numerical axes; IV42 Row/Class and dLogits[3,3]. PAD-target rows have no numerical loss/P rows; manually masked rows retain real NLL and zero weighted contribution. T1 omits the empty transition tensor block. All 13 raw parameters validate even when unused.

Each chapter imports BOTH its real `iv40.py`/`iv41.py`/`iv42.py?raw` wrapper and the actual `language_reference.py?raw` helper through `PythonSource source={...}`. There is no inline divergent Python example. Prose maps `derive_iv40/41/42` to `derive40/41/42`, `language_state`, `affine_distribution`, `distribution`/`stable_values`, `target_loss`/`target_nll`, `reduce_loss`, `LanguageTrace`, and actual NumPy tensors/gradient loops. Adjacent-file loading via __file__, no-argument defaults/complete JSON/standard-input CLI, exact full-state validation and explicitly deferred self-checks are explained. Helpers need to remain adjacent for later owner execution.

The three plan titles/slugs/frontmatter prerequisite arrays match `src/curriculum/plan.json` exactly: IV40 [IV-26,IV-39], IV41 [IV-40], IV42 [IV-41,VII.4,VII.7]. ID→slug authority is `registry.ts`/`paths.mjs` with `book-ii.json` and `book-iii.json`, not Roman-prefix inference. VII.4 is Book II `cross-entropy-nll`, VII.7 Book II `stable-logsumexp`, with defaults https://interactive-math-foundations.pages.dev/chapters/cross-entropy-nll/ and https://interactive-math-foundations.pages.dev/chapters/stable-logsumexp/. Additional actual links use II.9 `matrix-vector`, III-02 `samples-features-labels-targets`, III-16 `softmax-regression`, III-40 `linear-model-artificial-neuron`, III-41 `composition-learned-representations`. Rendered links all go through PrerequisiteLink, respecting configured origins and suppressing unpublished routes. No network URL check ran. IV43 stays a planned bridge to the full tiny decoder, distinct from the current one-token affine model.

## All fifteen actual corrective outlines

Answer numbers are ZERO-BASED source indices, not executed grading evidence. Every full actual option array and explanation was read; the rejected options and both live branches are accounted for below.

| Chapter / ID | Answer | Corrective reasoning matched to MDX |
| --- | --- | --- |
| IV40 observed-current-token | 1 | Only observed current x(t) enters the toy; printed future target is unavailable to the predictor; full prefix display does not expand field1. |
| IV40 compact-class-shapes | 2 | E[2,2],U[2,3],bias[3]; two content rows, three compact classes; neither513 rows nor EOS/PAD input/class invention. |
| IV40 live-conditional-product | 1 | T>1 reads transition_0 operands/results: multiply probability, add NLL; T1 product1/sum0 are empty identities, not first-token success. No probability addition, NLL multiplication or fabricated x0 factor. |
| IV40 future-target-edit | 0 | x2 cannot change row0/1 logits; can change row1 selected target probability/NLL; tied targets can yield equal loss. |
| IV40 one-token-counterexample | 2 | Changing x0 while holding x2/parameters fixed leaves final logits fixed; architectural limitation, not proof that words never require longer context. |
| IV41 teacher-input-not-argmax | 1 | Actual observed b feeds row1 despite row0 predicting a; neither argmax feedback nor skipping ahead to EOS. |
| IV41 shifted-default-rows | 2 | a→b,b→EOS counted; EOS→PAD uncomputed; count2, not3, and EOS is a real target class. |
| IV41 live-manual-mask | 1 | Row0 is always real in a defined prefix. Weight1 includes actual contribution/count; weight0 keeps NLL but excludes both. Neither PAD conversion nor physical-length averaging. |
| IV41 storage-topology-error | 2 | [a,EOS,b,PAD] invalid; optional EOS permits[a,b,PAD,PAD] and last EOS permits[a,b,a,EOS]. PAD gaps also invalid; no trim/reorder. |
| IV41 all-ignored-counterexample | 0 | m0=m1=0,m2=1 at reset still has effective count0; PAD request cannot rescue an observation. Whole UNAVAILABLE, no perfect mean0/PPL1. |
| IV42 nll-and-perplexity-units | 1 | Nats, one-hot CE=NLL, sum/count then one exp; neither accuracy/raw max nor arithmetic mean inverseP. |
| IV42 default-factored-loss | 0 | Target gap0,lnS per row,sum3lnS/count3,meanlnS/PPLS. Reject missing target subtraction and sum-as-mean. |
| IV42 live-logit-gradient | 1 | gradient_0_0 uses actual P, compact target indicator, weight/count factor and product; mask0 retains real NLL but gives exact zero. No public-ID subtraction or fixed divisor3. |
| IV42 common-shift-transfer | 2 | Common exponential factor/max-target shifts cancel in real P/NLL/gradient; LSE shifts; finite input rounding can erase gaps. Logits decide argmax. |
| IV42 one-active-target-counterexample | 1 | Uniform rows,masks[0,1,0]:count1,meanln3,PPL3; middle gradient factor1 and excluded rows exact zero. All masks0 unavailable. |

Source sequences: IV40 answers [1,2,1,0,2]; IV41 [1,2,1,2,0]; IV42 [1,0,1,2,1]. These match the source arrays after independent manual reading; nothing was graded by running them.

## Findings, limits and owner handoff

Owner requested logit-argmax/minimum-subnormal teaching, correct final question binding and the explicit dominant-target roundoff case; all are incorporated. A's initial IV41 child sentence suggesting s2=a alone creates a third computed row was an actual source-teaching error. Owner relayed it to A; C subsequently read A's correction: s2=a alone keeps two rows, then s3=b creates the third a→b pair. C chapter prose includes that same complete edit and arithmetic. No C source-level mathematical blocker or shared API/schema change remains identified.

Independent D/owner integration review is still required. Deferred entry points belong to B/D/E: B's four source_self_check declarations, D's independent oracle/fixture/unit/parity/gradient sources, E's UI/semantic-header/prior-reference regression sources. C executed none and does not claim their completion or results. The lead's scope=col edit to two shared inspector headers was read but never edited by C. Runtime parsing/import resolution, rendering/layout/accessibility, Python availability, full numeric/schema parity and link behavior are unverified until the human hold is lifted. No acceptance/freeze/release claim.

C counters: nested spawn/resume/delegation **0**; heavy processes **0**; tests/discovery/imports/authored-module evaluation/numerical Python/NumPy/oracles/references/scratch math/fixture generation/compiler/TScheck/build/install/server/browser/Playwright/screenshots/a11y/training/bench/profile **0**; Git mutations **0**. Only source reads, manual mathematics, text editing and cheap Git reads. No ancestor app message or delegation.

**NO FURTHER WRITES.** Lead closes C before successor ownership; C makes no further source changes after the closing handoff. No automatic runtime work is scheduled, running or implied.
