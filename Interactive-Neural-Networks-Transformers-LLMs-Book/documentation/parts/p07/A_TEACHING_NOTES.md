# Part VII packet A — Role C teaching handoff

Source-only authoring under the signed p07a resource hold. No nested agents, no heavy executions, no authored-code execution. This role owns only:

- `src/parts/p07/chapters/residual-connections-and-gradient-paths.mdx`
- `src/parts/p07/chapters/layer-normalization-and-rms-normalization.mdx`
- `documentation/parts/p07/A_TEACHING_NOTES.md`

Exact chapter IDs, titles, slugs and frontmatter prerequisites come from `src/curriculum/plan.json`: IV-30 prerequisites [IV-29,IV-09]; IV-31 [IV-30,VIII.3]. Both MDX sources place their actual lab near the opening, explain opening the native input/parameter groups before editing, import both their actual Python wrapper and `component_reference.py` as raw source, use `PythonSource source={...}`, and route prerequisites through `PrerequisiteLink` only. Tables use labelled, keyboard-focusable scroll regions. Each chapter has vocabulary, every tensor shape and axis, complete signed-reset hand arithmetic, rationale, limits/counterexamples, five matching corrective outlines, prior-Book links and recap/bridge. Both chapters target the signed 1,300–2,200 useful-word range, with no copied source-code blocks replacing exposition.

## Manual arithmetic authority

IV30: feature-last row weights F=XW+b, switch a=residual, Skip=aX, Y=Skip+F with identical named shapes; actual fixed-g scalar L=sum(g*Y), b/t/d ascending. Reset F=(1/2,0),(0,-1/2),(1/2,-1/2); Y=(3/2,0),(0,1/2),(3/2,1/2). Probe products 3/2,0,0,1,3/2,1 accumulate to 5. With a=0 the products 1/2,0,0,-1,1/2,-1 accumulate to -1. Input derivative sum_e(g_e*W_de)+a*g_d has branch (1/2,-1), skip (1,2), total (3/2,1), per token. Every dW product and running total is shown: dW rows (2,4),(2,4), db=(3,6). Cross-token/batch gradient sums arise from shared parameter reuse, not forward token mixing. With a=1, W=-I cancels the gradient and W=I doubles g; no stability or training claim.

IV31: each [b,t,:] row is independently width two. LN uses mu=(x0+x1)/2 and population variance ((x0-mu)^2+(x1-mu)^2)/2, then sqrt(variance+epsilon), then gamma*normalized+beta. Standard scale-only RMS uses original mean squares, sqrt(meanSquare+epsilon), then gamma*normalized with NO beta. Epsilon=3 is explicitly a hand-friendly teaching choice, not a production recommendation. Reset means 2,2,0; centered rows (1,-1),(0,0),(-1,1); variances 1,0,1; LN denominators 2,sqrt3,2; LN rows (1/2,-1/2),(0,0),(-1/2,1/2). RMS mean squares 5,4,1; denominators sqrt8,sqrt7,2; RMS rows (3/sqrt8,1/sqrt8),(2/sqrt7,2/sqrt7),(-1/2,1/2). All squares, sums, divisions and affine steps are shown.

Further manual examples distinguish affine parameters (gamma=(2,-1),beta=(1,-1)); LN additive shift identity ((3,1) versus (4,2)); RMS shift failure; epsilon's exact scale-invariance failure ((-1,1) versus (-2,2)); zero/constant rows; LN preaffine variance v/(v+epsilon), not one. These are algebraic examples, not fabricated program outputs.

## Exercise coordination

A_AUTHOR_NOTES.md provided stable IDs. Both completed actual labs were then read in full before final alignment, including each prompt, options, answer and corrective explanation. The MDX outlines below follow those actual questions in order, not solely the coordination note. B wrappers and helper were also read before final alignment.

IV30: `residual-path`, `shape-add`, `live-branch` (saved `residual_0_0_0`, default Y=3/2), `residual-toggle`, `cancellation`.

IV31: `feature-axis`, `population-variance` ((3,1) gives mean2/population variance1), `live-ln` (saved `ln_0_0_feature_0`, default value1/2), `beta-edit`, `constant-row` ((2,2) gives LN0 versus RMS2/sqrt7).

Both live questions name fixed batch0/token0/feature0 independently of view selectors; reset arithmetic is explicitly distinguished from answers after input edits. Static and arithmetic questions provide the requested vocabulary, two arithmetic/shape, edit-prediction and transfer/counterexample balance.

## Completed source cross-read

Required authority files read completely: AGENTS.md, documentation/dispatch/p07a.md, documentation/SOL_ULTRA_MASTER_EXECUTION_ASSIGNMENT.md, documentation/parts/p07/OWNER_DERIVATIONS.md. Exact plan entries, authoring contract, prior chapter pattern, registry/PythonSource/PrerequisiteLink/LessonLab contracts and local prerequisite mapping were read. Existing maps record real Book II chain-rule/conditioning and Book III neural-network routes; no network or link crawl was executed.

Read completed A source: `src/parts/p07/model/components.ts`, `iv30.ts`, `iv31.ts`, `src/parts/p07/IV30Lab.tsx`, `IV31Lab.tsx`, `ComponentsView.tsx`, `controls.ts`, and A_AUTHOR_NOTES.md. Read completed B source: `code/python/p07/component_reference.py`, `iv30.py`, `iv31.py`, and A_PYTHON_NOTES.md. Final manual comparison covers signed defaults, all tensor shapes/axes, row-weight orientation, scalar operation order, actual trace IDs, control-group labels, output display semantics and all ten prompts/answers/outlines. The MDX imports use the same relative pattern as the preceding Part; resolving/compiling them remains unexecuted.

The actual IV31 Python file is [code/python/p07/iv31.py](/media/mario-geometry/WD_SN7100_NVMe/coding-projects/interactive-books-worktrees/book-iv-development/Interactive-Neural-Networks-Transformers-LLMs-Book/code/python/p07/iv31.py), beside its wrapper sibling and helper. The raw import points to this actual sibling-worktree file.

Final source-text reads covered all three owned files. Cheap Git no-index whitespace checks emitted no diagnostics on each new file (exit 1 for the new-file differences); this is not a runtime result. Text-only word counts were 2,039/2,044 before the final wording refinement, including MDX/table syntax.

Actual exercise answer-index order read from the finished labs is IV30 [0,2,1,1,0], IV31 [1,2,0,2,1]. The live prompts read `residual_0_0_0` and `ln_0_0_feature_0` directly from results and do not consult view selectors. Arithmetic options use saved value and value±1, distinct within the bounded scalar range. No grade was exercised or claimed. The projection tables use String(value), without extra decimal rounding, so the prose distinguishes exact hand fractions/radicals from stored binary64 values without claiming the view rounds again.

## Mathematical caveats and deferred checks

The signed defaults are manual authorities, not observed runtime outputs. Residual stability is not guaranteed; g is fixed for the probe derivatives and is neither a target nor a squared loss. Shape equality includes axis names. LN/RMS statistics are feature-only, population variance divides by D=2, standard RMS has no beta, epsilon stays positive inside the square root, and epsilon breaks exact positive-scale invariance. Floating-point approximation, near cancellation and bounds qualify real-algebra invariances. No norm-gradient or training claim.

Unexecuted: MDX parsing/compilation, typecheck, tests, TS/Python/oracle/fixture execution or parity, numerical scratch programs, builds, browser/server/Playwright/screenshots/a11y, imports/link resolution, installation, training/profiling/benchmarks. All future checks remain with owner after explicit clearance. No Git mutation/commit, shared/manifest/old-Part/other-Book write. 0 nested / 0 heavy.

SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED

IMPLEMENTATION COMPLETE — UNVALIDATED — OWNER VALIDATION REQUIRED

No shared fix or mathematical contract change requested. Manifest/registration and runtime acceptance remain owner responsibilities. 0 nested agents / 0 heavy processes.
