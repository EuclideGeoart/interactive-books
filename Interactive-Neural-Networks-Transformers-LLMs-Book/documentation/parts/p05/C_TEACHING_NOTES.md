# Part V packet A — C teaching notes

Status: SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED. Final fifteen exercise outlines align with A's authored labs by source inspection.

## Ownership and authority

C owns only these four NEW files in the explicitly authorized shared locked checkout:

- `src/parts/p05/chapters/queries-keys-and-values-as-projections.mdx`
- `src/parts/p05/chapters/dot-product-attention-scores-and-scaling.mdx`
- `src/parts/p05/chapters/masking-and-numerically-stable-softmax.mdx`
- `documentation/parts/p05/C_TEACHING_NOTES.md`

Read the full checkout AGENTS.md and signed dispatch/p05a.md first, followed by the master execution assignment, current chapter-authoring standard, exact plan.json IV22–24 entries, prerequisite mappings and prior Part MDX/UI patterns. The plan-exact titles, slugs, objectives and required prerequisites are retained. No canonical-cwd, old source, other Part, shared UI, manifest, Python, calculation, fixture, oracle, test, Git-index or Books I–III write. Every write requested sandbox escalation for the authorized sibling checkout. No Git mutations or commits.

Nested agents spawned/resumed/delegated: **0**. No context compaction was needed for this bounded packet.

## Teaching sequence and interfaces

All three chapters use the existing MDX frontmatter and `PrerequisiteLink` component. Their labs import `../IV22Lab`, `../IV23Lab`, `../IV24Lab` respectively and mount with `client:load`. Each chapter imports its actual `code/python/p05/iv22.py`, `iv23.py` or `iv24.py` with `?raw`, and the actual shared `attention_reference.py?raw`, and passes both sources to `PythonSource`. No copied or invented executable snippet replaces the canonical programs.

IV22 prerequisites are IV16 and II.9; IV23 prerequisites IV22 and II.4; IV24 prerequisites IV23 and VII.7. The earlier-book components resolve through the existing prerequisite registry to the independent Book II public origin. Local bridges use the component so an unavailable future chapter remains labelled planned rather than getting a fabricated route. Link resolution/network access remains unexecuted. No manifest availability is asserted here; owner owns registration.

Each chapter opens with the concrete problem before equations, then gives the live lesson, local notation/axis definitions, full arithmetic, a why derivation, limits/counterexamples, actual Python and helper, five exercise outlines, and recap/bridge. All inputs/weights are explicitly hand-set. No semantic learning, training, cognitive explanation or output-value mixing is attributed to these three calculations.

## Manual derivation checkpoints

IV22 uses row-feature projection `(u,v)W=(u*w00+v*w10,u*w01+v*w11)`. Each coordinate forms product0, product1, then their sum. D stays two; Dk/Dv choose leading OUTPUT columns while retaining both input-feature rows. B and T select active independent batches and position prefixes. All stored inactive fields remain validated. Q/K shapes `[B,T,Dk]`, V `[B,T,Dv]`, weight axes and input axes are explicitly defined.

For column-vector mathematics, the equivalent weight matrix is the transpose of the row-feature matrix: `(W_col*x_col)^T=x_row*W_col^T`. The identity reset expands all six products/sums per projection and gives Q=K=V=`[[1,0],[0,1],[1,1]]`. The nonsymmetric example expands all eighteen coordinates in a table, with WQ=`[[1,2],[0,1]]`, WK=`[[0,1],[1,0]]`, WV=`[[1,-1],[2,0]]`, giving Q=`[[1,2],[0,1],[1,3]]`, K=`[[0,1],[1,0],[1,1]]`, V=`[[1,-1],[2,0],[3,-1]]`. Applying the unchanged numerical WQ to input COLUMN `(1,0)^T` gives `(1,0)^T` rather than the correct row result `(1,2)`; this is the explicit transpose counterexample. Dk1/Dv1, zero inputs and separate WV effects are explained.

IV23 expands all nine default raw dot products, each with both feature products before the sum. Raw=`[[1,0,1],[0,1,1],[1,1,2]]`, scores=raw/sqrt(2). Axes are `[B,Query,Key]`; the contraction sums the matching query/key FEATURE, not positions or batches. Scaling depends on Dk, not T or Dv. Dk1 reset raw=scores=`[[1,0,1],[0,0,0],[1,0,1]]`. Signed example `(1,-1)·(1,2)=1-2=-1` establishes negative scores. Zero queries and repeated keys establish zero and equal comparisons without inventing probabilities in this lesson.

The required nonsymmetric projection example happens to yield symmetric raw=`[[2,1,3],[1,0,1],[3,1,4]]`. The chapter states that coincidence explicitly. For a real asymmetry counterexample, keep that WQ but reset WK to identity: raw[0,0,1]=`1*0+2*1=2`, whereas raw[0,1,0]=`0*1+1*0=0`. The variance motivation for sqrt(Dk) is derived only under centered unit-variance products and zero interfeature covariance; no unconditional distribution claim is made for these hand-set or actual correlated projections.

IV24 defines all four modes exactly: all keys; causal j<=i; valid keys; intersection. Key validity is shared across batches, masks only keys, and never deletes queries. Ignored/inactive flags stay validated. Default allowed rows are 100,110,111. Write a=1/sqrt(2), r=exp(a). Row0 shifted allowed value0 gives terms(1,0,0),denominator1,P(1,0,0). Row1 allowed subtractions(0-a,a-a)=(-a,0), terms(1/r,1,0),denominator(1+r)/r,P(1/(1+r),r/(1+r),0). Row2 subtractions(a-2a,a-2a,2a-2a)=(-a,-a,0),terms(1/r,1/r,1),denominator(2+r)/r,P(1/(2+r),1/(2+r),r/(2+r)). Every subtraction/exponential/denominator/division is shown. Expressions are real identities; implementation sums actual stored terms in ascending key order.

The max subtraction is derived by cancelling exp(max) from numerator/denominator. Allowed shifted logits are nonpositive, at least one is zero, at least one term is one and denominator>=1. Forbidden cells have Boolean false, term0 and p0; they have no fabricated shifted operands. No mask infinity sentinel is described. A fully forbidden row rejects the WHOLE result with FULLY_MASKED_ROW identifying batch/query. Zero query with n allowed keys instead gives 1/n over allowed keys: uniformity is valid there, not an empty-row fallback. Conditional causal isolation fixes earlier embeddings and weights and excludes upstream cross-token mixing. The bridge to IV25 explicitly reserves P-times-V for that next lesson.

## Final fifteen-question alignment

Read every actual prompt, all options, the zero-based correct answer and full corrective explanation. Replaced the provisional exercise outlines completely, retaining the UI order and explicit current-state expressions:

- IV22: roles / shapes / live-coordinate / separate-weights / transpose; answer indices `[1,0,2,1,2]`. Shape outline supplies current `[B,T,Dk]` and `[B,T,Dv]` plus concrete variable-width examples. Live Q[0,0,0] explicitly uses `x000*wq00+x001*wq10`, reset `1*1+0*0=1`, `project_Q_0_0_0` products and alias `q000`. WV-only caveat includes zero-operand edits. Transfer explicitly gives row `[1,0]` times nonsymmetric WQ = `[1,2]` and both coordinate calculations.
- IV23: meaning / divisor / live-score / identical-keys / zero-query; answer indices `[1,0,1,2,0]`. Fixed divisor question explicitly uses T3,Dk2,Dv1 and sqrt2. Live batch0/query0/key0 is `score000=raw000/sqrt(Dk)`, with actual one/two-product branch and reset `1/sqrt2`. Identical-key and zero-query explanations preserve the distinction between scores and later masked probabilities.
- IV24: allowed-meaning / default-row-one / live-denominator / common-shift / fully-masked; answer indices `[1,2,2,0,0]`. Default query1 ratio has all subtractions/exponents/division and explains both distractors. Live batch0/query0 denominator sums that row's current `term0..term(T-1)` in ascending order, refers to `row_0_0_denominator`, and gives reset `((0+1)+0)+0=1`. Shift question states real invariance and binary64 rounding. Transfer specifies mode3,T3,valid0=0,valid1=valid2=1 and identifies batch0/query0 as the first unavailable row.

All fifteen outlines now describe the actual graded questions, with no generic “requested by the lab” placeholders. LessonLab supplies grading/feedback; C changed no UI question code. Runtime grading remains unexecuted.

## Owner pre-execution precision refinement

Owner's 2026-10-21 refinement is reflected in IV24 prose. Real common-shift invariance is derived algebraically; binary64 first stores score+shift and can lose small differences before allowed-maximum subtraction at shift ±10000. For shifted-row comparisons to unshifted real authority, the predeclared absolute budget is `128*eps + 8*eps*(1+max_abs_shifted_allowed_logits)`, derived as a conservative add/subtract cancellation and conditioned-softmax bound. Unshifted conditioned budget remains `128*eps`. Ordinary Python/TS records use `128*eps`, shifted numerical records the shift-conditioned bound; mask zeros and metadata remain exact. These are owner-declared deferred comparison rules, not measured error or a runtime proof.

Permitted score differences can exceed roughly 745, so a positive real allowed exponential can underflow to stored zero. A tiny nonzero term's division can also round to zero. Allowed=true distinguishes numerical zero from mask=false structural zero. The chapter makes no equality claim between an arbitrary tiny real tail and binary64 zero. Shifting is a common scalar translation, not a learned bias or mask sentinel. Exact real ratios are kept separate from floating-point operation order throughout.

## Source reading and deferred validation

Read A's full attention.ts, iv22.ts/iv23.ts/iv24.ts, controls.ts, AttentionView.tsx and all three complete IV22Lab/IV23Lab/IV24Lab files, the shared LessonLab source, and B's full three chapter Python programs and attention_reference.py. Cross-read B's notes and owner derivation/integration notes. The written teaching matches the inspected dimension bounds, trace/product names, key-only mask modes, finite shifted logits for forbidden cells, Boolean mask records, exact mask zeros, allowed-only shifted fields, row normalization and no weighted values. This is manual source inspection, not numerical parity or runtime acceptance.

Owner/D deferred entry points include `oracle/p05/iv22_fraction.py`, `iv23_decimal.py`, `iv24_decimal.py`; `fixtures/p05/iv22.json`, `iv23.json`, `iv24.json`; corresponding `tests/unit/p05/iv22.test.ts`, `iv23.test.ts`, `iv24.test.ts`; `tests/e2e/p05/iv22.spec.ts`, `iv23.spec.ts`, `iv24.spec.ts`; and owner `tests/unit/platform/p05a-python-parity.test.ts`. C authored no calculation, Python, oracle, fixture or test.

No tests, compilation, typechecks, builds, devservers, browsers, Playwright, screenshots, accessibility scans, installs, training, profiling, benchmarks, numerical Python/NumPy/Torch, oracle/reference programs, scratch math programs or fixture generators ran. Only source/text reading, manual derivations, scoped text writes and cheap Git reads occurred. `git diff --check` on the owned paths was a cheap source whitespace read, not execution evidence; new-file content was also read directly.

Remaining owner responsibilities: register/integrate the three exact slugs, inspect final teaching/questions against A's final sources, and later validate MDX parsing, imports, rendering, links, keyboard/touch/mobile behavior, accessibility, actual grading and numerical/language parity after the hold is lifted. Runtime acceptance remains deferred. No shared numerical or UI modification is requested by C.

IMPLEMENTATION COMPLETE — UNVALIDATED — OWNER VALIDATION REQUIRED
