# SOL ULTRA — BOOK IV END-TO-END IMPLEMENTATION DIRECTIVE

**User authorization:** 21 October 2026.  **Authority:** The user is authorizing complete **source implementation** of Book IV, coordinated by Sol Ultra with Sol High/Extra High subagents, **one Part at a time**.  The user explicitly defers **browser validation and all machine-heavy development/validation processes until FluxGeo M4 and M5 are finished**.  This mandate deliberately changes the earlier Book IV preflight's *implementation stop rule* and *validated-wave-before-next-wave rule*, but **does not remove correctness standards or confer runtime acceptance**.

**Deliverable:** A fully authored, integrated, pedagogically complete and test-instrumented 15-Part/66-chapter Book IV application on a local feature branch, with precise unresolved validation status. **Not** a claim that the entire book builds, passes tests, is production-ready or may be published.

## 0. Read this before doing anything

You are **Sol Ultra**, the sole accountable Book IV **architect, execution owner, curriculum authority, integration owner, reviewer, and future validation/release coordinator**. You must actually delegate bounded work to **Sol High / Sol Extra High subagents**, review their mathematical and software output, resolve findings, perform serial Part integration and continue through the entire syllabus. Do not delegate overall responsibility or mark unrun checks green.

Use the accompanying **Book IV Preflight Dossier (16 files, 2026-10-16)** as the binding *proposal to inspect and adopt*, particularly:

- `CURRICULUM_PLAN.json` and `CURRICULUM_REVIEW.md` — exact 15 Parts, 66 IDs/titles, objectives, prerequisites, flagship interactions, numerical boundaries.
- `MASTER_PLAN.md`, `ARCHITECTURE_DECISIONS.md`, `SOURCE_REUSE_AUDIT.md` — agreed direction, prior source findings, and protection constraints.
- `NUMERICAL_TENSOR_CONTRACT.md`, `IV08_REFERENCE_CONTRACT.md`, `IV25_REFERENCE_CONTRACT.md` — mathematical truth conditions for the two protected experiences.
- `CHAPTER_AUTHORING.md`, `OWNERSHIP_MAP.json`, `PREREQUISITES_VERIFIED.json` — complete Part, physical-file, and actual cross-book prerequisite mappings.
- `VALIDATION_AND_EVIDENCE_POLICY.md`, `FOUNDATION_IMPLEMENTATION_ASSIGNMENT.md`, `PREFLIGHT_REPORT.md` — implementation/validation separation and previously verified repository facts.

These documents are *design proposals*, not already accepted code or frozen sources. Preserve their factual distinctions. Revise stale references to historical worktree counts: after cleanup the user reported **one registered canonical worktree and an empty `interactive-books-worktrees/` directory**. Reverify, do not assume.

**Decision priority when sources conflict:** explicit instructions in this 2026-10-21 authorization > compatible earlier dossier rules > existing code patterns. Log every reasoned deviation in `documentation/ARCHITECTURE_DECISIONS.md`. Never quietly weaken a mathematical invariant.

## 1. Repository boundaries and resource embargo

Canonical Git monorepo (not to be edited casually):

`/media/mario-geometry/WD_SN7100_NVMe/coding-projects/interactive-books`

Windows equivalent: `D:\coding-projects\interactive-books`.

Book IV is a **fourth sibling application** named (unless an actual collision is discovered):

`Interactive-Neural-Networks-Transformers-LLMs-Book`

Use **one durable D-volume linked worktree**, to prevent the previous multi-gigabyte buildup:

`/media/mario-geometry/WD_SN7100_NVMe/coding-projects/interactive-books-worktrees/book-iv-development`

Branch: `feature/book-iv-implementation` created from the **newly verified** canonical `main`. The former proposed `book-iv-foundation` / `feature/book-iv-foundation` are superseded by this single full-development worktree proposal. Lock the worktree (`git worktree lock`) with a Linux/D-volume reason. Do not make a new independent clone. Do not leave other durable Part worktrees behind; if genuine isolation forces temporary ones, remove them safely after integration, preserving required refs/evidence. One authoritative Book IV source root is required.

Prior verified main as of 2026-10-16 / last cleanup: `1e2f2ba48b86a12033e1c16e2cb8bb2c4b2c46ae`. **Do not assume it remains current; recheck status, HEAD, branch, remote tip when accessible, and absence of concurrent changes.** Historic protected tree hashes:

- Book I: `96aaf3a70b3d21c2f736c20509af20426c01a22f`
- Book II: `0e1121b8121dfac9d41af8df45573d07ca15e87a`
- Book III: `281faaf802e22ed5d9a90427547de21367fa1d32`

Record current baselines and ensure all three existing books remain unchanged. Never modify, rebuild, reformat or clean Books I–III. Do not delete historical Git refs, prune worktrees, run `git gc`, force-push or rewrite history.

### HARD RESOURCE HOLD — until FluxGeo M4 **and** M5 are finished

FluxGeo development has exclusive priority for heavy machine activity. **Do not launch**:

- Astro/Vite/TypeScript production or dev builds, compilation, typecheck (`astro check`, `tsc`, etc.), bundling or static-site servers.
- Vitest, Playwright, browsers, screenshots, automated accessibility scans, UI automation, E2E suites, test runners, benchmarks or profiling.
- Python/NumPy oracle executions, finite-difference scripts, fixtures generators, training jobs, or exploratory computation scripts — even “quick smoke tests” by subagents.
- `npm install`, `pnpm install`, heavy dependency resolution or package upgrades, model downloads, GPU jobs, heavyweight asset processing, or bulk content/build pipelines.
- Concurrent expensive validation or any background resource-hungry task.

**Allowed while the hold is active:** writing code/prose/tests/oracles as text, bounded file reads, manual mathematical derivation/review, schema/interface reviews, inexpensive read-only Git inspection (`status`, `diff`, `diff --check`, `log`, `ls-tree`), small scope-only documentation/manifests and local Git commits. No author or subagent executes tests. Sol Ultra can do **static source inspection**; that is **not** a test pass. Do not claim timings, screenshots, working UI or passing tests from it.

The `flock /tmp/interactive-books-heavy-gate.lock` gate remains defined for the *later* validation campaign, but acquiring it is **not** permission to start heavy work during the hold; Linux flock also does not coordinate Windows. Only after the user confirms **both** FluxGeo M4 and M5 are finished and authorizes machine-heavy Book IV verification may the owner start those commands.

Do not “work in the background” or promise later delivery without an actual supported scheduling tool. Carry out everything feasible in the active authorized agent execution; checkpoint transparently if the session ends.

## 2. Executive work sequence — complete the book in dependency order

The prior preflight stopped before creation. This new authorization grants the following serial **implementation** sequence:

**M0:** reverify source; independently inspect/adopt/revise 66-chapter curriculum, publication prerequisites, ownership, typography and mathematical conventions; record decisions and static reviewer approval of the design. This is **design-approved for implementation**, *not* a validated/frozen foundation.

**M1:** implement the independent Astro/Preact/MDX/KaTeX static shell, PWA/offline implementation files, 15-Part map/registry, shared numerical/trace/inspector contracts, external Book II/III prerequisites, and the first protected learning reference **IV-08**. Author tests and exact independent oracles **without running them**. Give IV-08 a source-level protected footprint; do **not** call it runtime-frozen.

**Then implement one complete Part at a time, sequentially:**

| Part | Chapter IDs | Expected learner milestone | Special implementation requirement |
|---|---|---|---|
| I — Neural Network Foundations | IV-01–05 | Fixed neurons → explicit parameters, shapes, activations, losses | Make the difference between a calculation and learning unmistakable |
| II — Learning, Backpropagation and Optimization | IV-06–15 | Computational graph → explicit reverse chain rule → SGD/Adam/autograd | Integrate the M1 IV-08 reference; never replace hand differentiation with autograd |
| III — Embeddings | IV-16–18 | IDs → vector lookup → actual embedding updates | Learning must update the actual lookup rows |
| IV — Sequence Models | IV-19–21 | Temporal state → BPTT → limitations | Real recurrent state/gradients, not animations pretending to train |
| V — Self-Attention | IV-22–26 | Q/K/V → score/scale/mask/softmax → complete attention | Implement **IV-25** from its numerical contract; source-level pin before Part VI |
| VI — Multi-Head Attention | IV-27–29 | Different heads → head assembly and output projection | Preserve IV-25 axes and mask semantics |
| VII — Transformer Blocks | IV-30–33 | Residual, normalization, FFN, one complete pre-norm block | Every intermediate tensor inspectable |
| VIII — Positional Information | IV-34–36 | Position effects, sinusoidal/learned, RoPE | Real pair rotations, correct position indices |
| IX — Tokenization | IV-37–39 | Unicode/UTF-8 → IDs → complete deterministic BPE | Reversibility and exact merge/tie rules |
| X — Language Modeling | IV-40–43 | Causal next-token objectives, teacher forcing, NLL/perplexity | Real tiny decoder objective with disclosed data |
| XI — Autoregressive Inference | IV-44–47 | Prefill → logits → deterministic greedy/sampling → generation | Repeatable seeded sampling and actual distributions |
| XII — KV Cache | IV-48–50 | K/V growth → cached/uncached equivalence → costs | Honest cache validity and invalidation |
| XIII — Training Language Models | IV-51–54 | Data/packing → actual training steps → checkpoint → limits | No fabricated loss/scaling curves; use small toy data |
| XIV — Fine-Tuning and Alignment | IV-55–58 | Transfer, LoRA, preference objectives, limits | Tiny inspectable adaptation; make limitations explicit |
| XV — Modern LLM Architectures | IV-59–66 | Decoder/encoder variants, GQA, MoE, quantization, systems, evaluation, capstone | Capstone runs the *real same tiny computation chain* offline |

Use exact chapter names/slugs/objectives/prerequisites from the 66-entry dossier, not improvised substitutes. IV-08 may be coded during M1 before IV-06/07 source is written; link its eventual explanatory prerequisites once Part II is integrated. Mark planned Part entries honestly until each is implemented. For long Parts II and XV use 2–3-chapter implementation packets **within** that Part; do not open the next Part before static review of the previous Part's sources.

**Critical changed gate:** You MAY proceed to the next Part after a *static source and pedagogy gate* even though V0–V6 and actual builds are postponed. Label that gate **SOURCE-REVIEWED — VALIDATION DEFERRED**, never `ACCEPT`, `FREEZE`, `PASSED` or `PUBLISHED`. Keep a known-risks ledger, especially for dependencies on IV-08 and IV-25. Avoid broad refactors of pinned references; if a later Part requires an interface change, record the changed downstream risks and update all affected source/tests textually.

## 3. Sol Ultra ↔ subagent ownership and dispatch

Latest explicit human update on 2026-10-21: at most **FOUR implementing/review subagents active globally at any time**, dispatched only by the lead, with no nested delegation and fresh bounded handoffs before context compaction, preferably one **Sol High** and one **Sol Extra High**. One current Part owns the development lane; do not dispatch many unrelated Parts in parallel.

**Before each Part**, Sol Ultra supplies a compact signed specification from the curriculum: chapter IDs/titles and prerequisites; exact input/shape/output numerical contracts; axis and error semantics; owned files; expected educational story; required fixtures/oracles; UI/trace fields; accessible interaction requirements; acceptance tests to *author*; and explicit no-execution/no-heavy-work rules.

**Agent A — Sol High (implementation/learning experience)** receives exclusively:

- `src/parts/pNN/**` including mathematical TS model, state/trace projection, chapter MDX, interactive UI/styles, accessible controls and five per-chapter exercises.
- `code/python/pNN/**` canonical NumPy reference (source displayed exactly from executable file, not a fake screenshot or prose copy).
- `data/pNN/**` small openly licensed/self-authored examples, with provenance.
- `documentation/parts/pNN/AUTHOR_NOTES.md` (no shared-path edits).

**Agent B — Sol Extra High (mathematical independence / adversarial assurance)** receives the **specification before Agent A's implementation**, and independently authors:

- `oracle/pNN/**` with independent Fraction/Decimal/analytic/algebraic derivations, never a TS-to-Python translation.
- `fixtures/pNN/**` compact, source-proven deterministic expected values including invalid/degenerate cases.
- `tests/unit/pNN/**` and `tests/e2e/pNN/**` as executable **source not to be run**.
- `documentation/parts/pNN/MATH_REVIEW.md` with independent derivations, unresolved ambiguities and later read-only adversarial review of Agent A's finished source.

For very hard references (IV-08, IV-25, IV-36 RoPE, IV-43/52 language-model training, IV-49 cache equivalence, IV-66 capstone), prefer Extra High for core mathematical semantics and independent adversarial review; adjust A/B allocations only with **physically disjoint write ownership** and a recorded owner decision. The independent oracle author starts from the frozen mathematical *specification*, not a copied implementation. A reviews interface coverage after B has independently established expectations.

**Sol Ultra exclusively owns:** `src/platform/**`, `src/curriculum/**`, `src/ui/**`, `src/shell/**`, `src/pages/**`, `src/styles/**`, `scripts/**`, package/build/config files, global docs, registration integration, common types, shared numerical primitive APIs, Git index/commits, and release/validation governance. When an agent needs a shared change, it writes `documentation/parts/pNN/INTEGRATION_REQUESTS.md` containing a minimal missing contract and motivating fixture; owner decides and implements it.

Subagents must not edit another Part or Books I–III, run tests, invoke browsers, install packages, merge/push branches, run heavyweight scripts, self-accept, or change global curriculum. Prefer that subagents leave local file edits and precise handoff; **Sol Ultra alone makes checked local commits** to the one implementation branch, so parallel agents cannot collide in Git's index. If the agent runtime mandates isolated scratch worktrees, create the minimum necessary, inspect/move the scoped patch into the authoritative worktree and retire scratch worktrees without losing unique commits; no accumulating permanent Part checkout directories.

**Subagent handoff text (mandatory):** `IMPLEMENTATION COMPLETE — UNVALIDATED — OWNER VALIDATION REQUIRED`. Include all changed paths, intended oracle/test entry points, exact hand-derivations, known mathematical caveats, untested runtime concerns, and requested shared fixes. “It should pass” is not evidence.

**Sol Ultra's static integration checklist before moving on:** correct Part file ownership, complete chapter coverage and exact names, intended class/types and shape assertions in source, numerical identities independently inspected, no invented/fake outputs, UI projections consume same derived model record, full beginner teaching rubric satisfied, exercise feedback real, registered slugs/prerequisites consistent, no unrelated edits, no large raw artifacts committed. Inspect diff/source and perform only lightweight Git operations; commit a coherent Part source checkpoint and update `documentation/IMPLEMENTATION_LEDGER.md`.

## 4. **Beginner-friendly and genuinely detailed** — NONNEGOTIABLE teaching standard

The whole book must support someone who knows basic arithmetic and is willing to review Book II/III prerequisites; do not write as if the learner already knows modern ML jargon. Teach precisely without condescension. Each chapter must answer in plain language:

**What problem are we solving? What are the inputs? What do the numbers mean? Why does this operation exist? What changes when I interact? How is every output computed? What can go wrong? What does the next chapter add?**

Each complete lesson should have the following **visible progressive teaching journey** (sequence can vary for comprehension):

1. **Gentle, concrete opening (no prerequisites assumed silently).** Start with a small motivating problem and 2–4 plain-language sentences before a dense equation. Distinguish metaphor/analogy from technical fact. Avoid anthropomorphism such as “attention is thinking.”
2. **Friendly vocabulary and notation.** Define every term on first use (`tensor`, `gradient`, `logit`, `token`, `head`, `residual`, `loss`, `embedding`, `KV cache`). Explain what symbols and **dimensions** mean; identify rows/columns/axes and why multiplication is legal. Provide little local notation hints rather than making students hunt.
3. **One believable small worked example.** Begin with two or three numbers (or a 2×2 matrix), show each product, sum, normalization, derivative or probability **in the actual order used by code**. Display intermediate values before the big result. Exact and rounded representations are separately labeled.
4. **Interactive first, mathematically real.** A gentle default exercise is already solved on screen; editable values cause real recomputation, not a canned animation. Clearly label meaningful controls, reset, invalid state and what the learner should observe after an edit. Equations, tables, arrows, diagrams, narration and trace must agree because they share the same authoritative numerical result.
5. **A guided explanation of why.** Explain the intuition in paragraphs as a careful teacher would. THEN introduce formal definitions and derive the equations step by step without missing algebra. When necessary, show a “Why this works” expandable deeper explanation.
6. **Python from scratch, with comments.** Use explicit scalar/vector/matrix operations and NumPy before abstractions. Explain *what each line computes*, and map variable names to the live trace. Show runnable actual source imported from `code/python/pNN`, not pseudocode masquerading as code. Introduce optional PyTorch only after from-scratch principles.
7. **Misconceptions, counterexamples and numerical boundaries.** Show at least one case where intuition fails: too-large learning rate increases loss; ReLU at zero has no unique derivative; sigmoid saturates; attention weights do not prove explanation; full mask invalid; token order changes meaning; cache invalidation matters. Distinguish a mathematical identity, a floating-point approximation and a demonstration.
8. **Five graded exercises with immediate corrective feedback** per chapter: 1 accessible vocabulary/intuitive check, 2 straightforward arithmetic/shape checks, 1 interpretation/edit-prediction, 1 transfer or counterexample. Feedback must explain the reasoning, not merely “wrong.” At least one question should require working with the interactive's actual numbers.
9. **Recap and bridge.** End with 3–5 concrete takeaways and one sentence connecting to the next chapter. Link to real published Book II/III prerequisite URLs and useful local past chapters; never invent routes to unpublished lessons.

**Depth standard:** Explanations must be *beginner friendly and substantial*, not terse theorem headings or a string of charts. Give concepts room to breathe: usually around **900–1,800 words of actual explanation** for straightforward chapters and **1,300–2,500** for difficult reference/capstone chapters, excluding code and exercise boilerplate, as a *guideline* rather than filler quota. Prefer several digestible sections, short paragraphs, worked derivations and progressive disclosure; never pad or repeat. A novice should understand a chapter without consulting external search to decode its notation. The exploratory stage should give an immediate meaningful outcome in the first viewport.

Use friendly, clear, thoughtful English, accessible to beginners and technically precise for an expert. Do **not** let a subagent submit placeholder prose, empty derivations, unearned “as you can see” assertions, synthetic demonstration numbers, generic exercises or opaque framework wrappers. Math correctness and genuine understanding outrank chapter count or visual polish.

## 5. Mathematical contracts — do not alter silently

Book II and III mathematically use column vectors. **Single sample:** `x:[D,1]`, `W:[H,D]`, `b:[H,1]`, `z=Wx+b`. **Batch samples:** `X:[B,D]` with an explicitly named transformation to feature-last row weights. **Transformer:** `X:[B,T,D]` with queries/keys `Q,K:[B,H,T,Dk]` and values `V:[B,H,T,Dv]`; every transpose, split/concatenate and broadcast must be specified, never implicit. Each tensor inspector shows named axes, dimensions, dtype, numeric values, provenance and precision.

Use small bounded dense binary64 arrays, stable sigmoid/softmax/logsumexp and finite checks at every relevant boundary. Masks express **allowed positions**; disallowed attention probabilities are exactly zero; a fully masked row is **`Unavailable(FULLY_MASKED_ROW)`**, not a fake uniform distribution or NaN. For backpropagating ReLU at zero choose subgradient **0** and openly state that the mathematical derivative is undefined there; do not finite-difference across the kink. Specify loss scaling, optimizers' order/state, deterministic tie-breaking and random seeds. Softmax shift invariance, cache correctness, BPE Unicode/tie rules, and gradient-check validity must be testable from authored fixtures.

**Protected numerical reference IV-08** in M1: `x=2,y=1,w1=1,b1=0,w2=-1/2,b2=1/4,η=1/8`; exact `L=49/32`, gradients `(∂w1,∂b1,∂w2,∂b2)=(7/4,7/8,-7/2,-7/4)`, after simultaneous update parameters `(25/32,-7/64,-1/16,15/32)`, new `L=405769/2097152`. The independent Fraction oracle must hand-derive each operation. “Gradient works” may not be claimed before owner V0–V6 execution.

**Protected numerical reference IV-25** in Part V: one-head canonical causal `X=[[1,0],[0,1],[1,1]]`, `W_Q=W_K=W_V=I₂`, `d_k=2`, `Q=XW_Q`, `K=XW_K`, `V=XW_V`, scaled scores `QKᵀ/sqrt(2)`, allow only `key<=query`, rowwise numerically stable softmax and `O=AV`. Each selected query must expose all projections, dot products, scaled scores, masks, denominators, exact zero weights, weighted values and output components. Independent exponential-ratio and nonidentity projection tests must be authored. Later Parts may not reinterpret this contract.

No opaque pretrained model or paid API for core lessons. Offline toy programs may involve hand-set parameters (clearly marked) or genuinely trained small parameters (with the update disclosed); never confuse them. Never claim the toy demonstrates production-level LLM cognition or capabilities.

## 6. Product, UX, and platform requirements

Keep Book IV's visual identity fresh and coherent — distinct from Books II and III while retaining good usability: **15 illustrated Part cards, dedicated searchable contents map, quiet compact Part indicator, contextual chapter navigation, no permanent 66-chapter sidebar, strong mobile priority, light/dark themes**. Use semantic HTML, focus management, touch/keyboard-equivalent controls, accessible equations with text explanations, aria-live numeric update announcements, scrollable tensor/matrix tables, reduced motion, and meaningful offline fallback. Required future reviewed viewports: 1440×900, 820×1180, 390×844, both themes.

The mathematical core is Python/NumPy and TS/Preact with actual source shown; `LessonState -> derived NumericalResult -> all visual/text projections`; immutable, deep-detached trace frames store declared numerical state, not screenshot commands. Editing during playback forks/restarts from displayed state, never mutates saved history. Reject invalid input rather than silently manufacturing outputs.

Use Part-local manifests `p01`–`p15` with unique `IV-01`–`IV-66` IDs and physical ownership/slug validation; **Book III's old `p0[1-9]` assumptions must not be copied**. Default Book II/III prerequisite links to their actual independent public origins (`https://interactive-math-foundations.pages.dev/`, `https://interactive-machine-learning.pages.dev/`), configurable independently from Book IV's own base path. Proposed Book IV subpath for later test: `/neural-networks/`; do not run it during embargo. Treat all network URL validation as deferred.

Avoid large generated evidence in Git. The previously published Book III's multi-gigabyte worktree history is an explicit reason to keep one durable Book IV checkout, compact fixtures, versioned small manifests, and ignored bulky `validation-results/` artifacts. **No package publishing, GitHub push, PR merge, changes to `main`, Cloudflare deployment, release, external API calls or auto-granted source license.** Copyright is reserved pending explicit Book IV-specific user licensing decision. Do not copy unlicensed books, datasets, model weights or diagrams.

## 7. Static-only implementation checkpoints (while M4/M5 hold continues)

The owner records a narrow checkpoint for M0/M1 and **each Part**. Each checkpoint must include:

- Current local branch and commit, exact changed files, chapter IDs/availability, author and independent math-review note.
- Unique, physical path/manifest ownership evidence and links to genuine Book II/III/local prerequisites.
- Reference to Part-owned Python, TS, independent oracle, fixtures, unit tests, E2E test **source** and representative invalid cases.
- An explicit pedagogical audit: glossary/shape language, full worked example, derivation, annotated code, five corrective-feedback exercises, accessible true-computation flagship, recap and bridge.
- Reasons for any retained source-level numerical uncertainties, API mismatches or contract-change requests; downstream risk list if IV-08/IV-25 touched.
- Exact status `PART pNN IMPLEMENTATION COMPLETE — STATICALLY REVIEWED — RUNTIME VALIDATION DEFERRED`; never assert scripts ran, screenshots inspected, build passed or chapter accepted.
- Number of heavy validation campaigns executed: **0**, until user lifts hold.

Report progress to the user after finishing each Part or major M1 checkpoint; do not repeatedly ask permission for routine next-Part source implementation. Stop and ask the owner only if a decision would violate protected source trees, involve licensing/publication, require heavy execution or create incompatible mathematical semantics. Preserve clear handoff state across conversations: `documentation/IMPLEMENTATION_LEDGER.md`, `documentation/OPEN_VALIDATION_RISKS.md`, exact progress chart and source commits.

## 8. Deferred validation campaign — planned, absolutely NOT run now

After the user confirms FluxGeo M4/M5 completion **and** clears machine use:

1. Coordinate Linux/Windows resource activity and obtain the heavy gate; verify clean source HEAD, unchanged protected Book I–III tree hashes, source/config signatures and full inventory of 66 actual chapter sources.
2. Run **foundation and two mathematical references first**: M1 tensor/trace/manifest checks, IV-08 exact Fraction/symbolic/finite-difference checks, IV-25 independent score/mask/softmax checks. Fail or repair upstream foundations before trusting dependent Parts. Freeze only on real evidence.
3. Execute V0 structural/type/axes, V1 literal hand fixtures, V2 independent oracles, V3 mathematical gradient checks away from kinks, V4 optional framework comparisons, V5 Python/NumPy↔TS parity, V6 browser state/view/trace/accessibility integrity; per Part plus combined whole-book regression.
4. Run typecheck, all unit/oracle scripts, exact root and `/neural-networks/` production builds, deployment crawl/static 404, asset/ref links, offline/PWA, true browser editing/keyboard/touch/replay and actual accessibility checks at desktop/tablet/mobile × light/dark with reduced motion.
5. Inspect screenshots **actually rendered and reviewed**; record precise test counts, exit statuses, flaky/skipped/errors, per-gate hashes and genuine human-reviewed images. No blanket baseline resets, fabricated pass counts or invented timings.
6. Repair failures in bounded Part-local waves, rerun exact affected + global gates under lock. The input signature must be unchanged within each accepted campaign. Preserve failures; publish only compact acceptance reports/hashed evidence manifests, keep large raw logs/images ignored and outside Git.
7. Independent final pedagogical and mathematical review of every Part and the IV-66 capstone; only then label M1/IV-08 and Part V/IV-25 **ACCEPT/FREEZE** and ultimately `BOOK IV VALIDATED`. Licensing, final branch integration, pushing and Cloudflare release require **separate explicit user approval**.

The current assignment is **end-to-end authored and statically reviewed source**. It explicitly does not authorize Sol to bypass the deferred verification and announce a validated finished book.

## 9. Mandatory final response to the user on completing the source phase

Provide a compact factual scorecard: exact Book IV branch/commit, 15/15 Part source count and 66/66 actual chapters if achieved, reference math/oracle/test-source inventory, novice pedagogy review summaries, open issues, exact protected-book integrity status and commands **not executed**. State prominently:

**BOOK IV SOURCE IMPLEMENTATION COMPLETE — VALIDATION DEFERRED UNTIL FLUXGEO M4/M5 CLEARANCE — NOT RELEASE-READY.**

If the source phase was not fully completed in the current execution context, report actual completed Parts, branch/commit, blocked changes and the precise next subagent packet rather than claiming future/background completion.

**Start now with cheap repository preflight and the 16-file dossier review, then proceed through M0, M1, and Part I to Part XV in order under the machine-resource embargo.**
