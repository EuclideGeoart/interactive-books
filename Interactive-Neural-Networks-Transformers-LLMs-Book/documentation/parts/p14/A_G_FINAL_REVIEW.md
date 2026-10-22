# IV55 G final independent teaching/UI source review

2026-10-22. Whole-XIII source baseline: `3bd6bcd202d24bc6fe3d708eed469162b0d6c482`. Book root: `/media/mario-geometry/WD_SN7100_NVMe/coding-projects/interactive-books-worktrees/book-iv-development/Interactive-Neural-Networks-Transformers-LLMs-Book`.

**SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED.** The finished teaching/UI and the relevant source integration are reviewed below. This is a completed bounded source review, not a completed runtime gate.

## Owned scope and basis

Only `documentation/parts/p14/A_G_FINAL_REVIEW.md` is written by this reviewer. The complete signed `documentation/dispatch/p14a.md`, `A_SPEC_PROPOSAL.md`, `A_OWNER_DERIVATION.md` and corrected complete `A_FIRST_PREPARATION.md` were read. The full current `src/parts/p14/IV55Lab.tsx` (207 lines) and full `src/parts/p14/chapters/pretraining-fine-tuning-and-transfer.mdx` (617 lines) were read, not just notes or a diff. `A_AUTHOR_NOTES.md` supplies the actual numerical inventory; its helper/tensor/work contracts are cross-checked against the visible projection and lesson. Shared `TextLessonLab.tsx`, `PrerequisiteLink.astro`, `PythonSource.astro` and relevant stylesheet sources are read-only integration evidence.

This is a review of the finished UI/teaching and its actual source dependencies. Parent-owned in-progress e2e and H-owned exercise/profile tests are excluded. No test-source review is inferred from their current state. No IV56 implementation, shared/protected source, Books I–III, canonical, authority or fixture is edited. The adopted source contract and explicit human hold take precedence over historic execution gates.

## Completed manual mathematics review

The loss normalization is consistent: each sample adds two output half-squared errors; each split sums its own four saved sample losses from floating positive zero and divides by four. It is never an eight-coordinate mean. The matrix shorthand is `Htrain=5I/16`, `Hvalidation=5I/32`, `Ltrain=(5/32)||W-A||²_F`, `G=(5/16)(W-A)`.

The complete PRE gradient tables, two actual updates and final diagnostic agree: diagonals `0 -> 5/32 -> 295/1024`, next allowed diagonal `13085/32768`; PRE training means `5/16`, `3645/16384`, `2657205/16777216`, and half-sized real validation means. The stage-1 products `-27/128,-27/32` sum to `-135/128`, then /4 gives `-135/512`.

The full seven-state S table and eight-sample reduction table in MDX lines 242–290 are consistent. With shortfalls `d=1-a,c=t-b`, `S=d²+c²`, `B=S/8`, training losses are `[4B,B,B,4B]`, partial sums `[4B,5B,6B,10B]`; validation losses `[9B/4,B/4,B/4,9B/4]`, partial sums `[9B/4,10B/4,11B/4,20B/4]`. The /4 means are `5S/16` and `5S/32`. State numerators `793585`, `578523465`, `3645` and the diagonal-only `655855945`/`985` agree with their squared-shortfall ingredients and denominators.

All four reusable gradient chains have the correct signs and ordered products. Prepared ADAPT starts with `[-3645/16384,-5/32,+5/32,-3645/16384]`; one full half-rate step commits `[13085/32768,5/64,-5/64,13085/32768]`. Its final diagnostic is `[-98415/524288,-135/1024,+135/1024,-98415/524288]`. Fresh fine1 weights and diagnostics agree with the corresponding `d=27/32,c=27/64`. Diagonal scope retains the old cross coordinates while still computing their mathematical gradients.

The taught default full prepared train/validation losses are `2892617325/17179869184` and `2892617325/34359738368`; fresh is `18225/65536` and `18225/131072`; prepared diagonal is `3279279725/17179869184` and its half; fresh diagonal is `4925/16384` and its half. Prepared initial/dictionary validation is `3967925/33554432`. The memorizer's validation losses `[9C,C,C,9C]`, with `C=793585/33554432`, correctly reduce to `5C`; its actual label-copy training errors are zero.

The calculations are manual rational/source checks, not executed producer or oracle comparisons. Rational hand-table zero is explicitly distinguished from signed binary64 zero. The corrected scoped V3 discussion retains fresh old `n=1`, fresh next grid `2^-6`, prepared next exponent `max(5P+5,6)<=20`, positive eta `1/2` only, PRE stages and at most first ADAPT state, enabled coordinates, and the separate whole-record/zero-word obligations.

## Exercises, vocabulary and visible state semantics

Exactly five graded exercises are authored in `IV55Lab.tsx:34–48`; their zero-based answers are **[1,0,1,1,2]**. They comprise one transfer-meaning check, two fixed arithmetic/shape/update checks, one live whole-root interpretation, and one fixed memorizer counterexample. Every fixed case states all four raw inputs. The live prompt uses the whole root and actual summary/work fields, never local inspection. Explanations teach the reason for each result, including zero updates/rates, subnormal nonmovement, final diagnostics, frozen coordinates and limited held-out meaning.

The lesson defines pretraining/fine-tuning/transfer, scalar/feature/readout/parameter/target, ReLU, row-major/transpose/tensor, error/sample loss/mean, derivative/gradient/rate/batch, stage/update/cohort/mask/optimizer, feature ray/Gram/outer product and subnormal. Shapes consistently distinguish single-sample `W:[2,2] phi:[2,1]` from row-batch `F:[4,2] W^T:[2,2]`. IV52's text cross-entropy and learned readout on fixed features are distinguished from this numeric regression task.

The local view bounds cohort/stage/sample/coordinate before all lookups (`IV55Lab.tsx:70–80`). It projects saved arrays and operations; no local selector drives new model arithmetic or grading. `hasNextUpdate` guards update lookup; the final stage has diagnostics and no outgoing update. The house lab clears answers/cursor on raw edits and reset, and clears answers on trace seek. Its invalid branch removes derived results/questions rather than showing stale results. Reset restores raw defaults and trace start; MDX explicitly explains local inspection can remain selected and remembers choices across a smaller valid stage domain.

`show` and house `display` use `Object.is(value,-0)` before string conversion. Eta input is a numeric draft with step `any`; Number('-0'), snapshot copies and source projection retain the sign. No raw clamp is taught or performed; clamping applies only to inspection indices. HTML-native numeric-input representation and actual keyboard behavior remain untested.

## Static accessibility and claim boundaries

`SavedTable` (`IV55Lab.tsx:52–54`) supplies a named focusable scrolling region, caption, column headers and caller-provided row headers. Each local selector has an explicit label/id. Current inspection has an atomic polite status; marked trace operations use `aria-current`. Tables and full text operation operands remain available without charts or motion. Styles contain horizontal table overflow, minimum-width handling, a narrow single-column inspector/operand layout, visible focus outlines and reduced-motion rules. Shared tensor storage has named focusable regions and source panels use keyboard-focusable scrolling preformatted text. This is source provision, not a rendered narrow-viewport, contrast, screen-reader or keyboard result.

Both lesson and UI state that validation only rescales the same two feature rays. The real half-loss identity is qualified and does not apply to the lookup. Prepared/fresh comparisons share ADAPT settings but the additional PRE work is disclosed. The memorizer has 32 actual comparisons, four matches/four misses, twelve extra numeric dictionary slots and no extra neural forward/gradient/SGD. There is no claimed population generalization, universal transfer, cognition, safety, alignment, hardware speed or automatic toy LoRA parameter saving.

## Concrete finding for owner integration

1. **P3 — The shared exercise introduction gives IV55 two contradictory instructions.** Locations: `src/parts/p09/TextLessonLab.tsx:94`, alongside `src/parts/p14/IV55Lab.tsx:37`, `:40`, `:46` and `:205`; the lesson's accurate explanation is `src/parts/p14/chapters/pretraining-fine-tuning-and-transfer.mdx:49–51`.

   What this is: the shared intro immediately above the questions says “Use this trace’s starting inputs” and “Editing any input ... clears the graded answers.” IV55 instead deliberately supplies four fixed-case questions plus one live whole-root question, and its four inspection controls preserve answers.

   Concrete case: at the default P2/U1 root, question 2 explicitly asks for P1/U0 PRE stage 1. A beginner following the nearer generic intro would use the wrong case. After answering a question, changing the sample or coordinate selector also preserves the answer, contrary to a literal reading of “any input.” The per-question fixed-case prefixes and IV55's existing explanations mitigate this, so this is a minor copy issue, not a grading, arithmetic or state-management defect.

   Minimal semantic correction for owner integration: say that fixed questions use their stated inputs, the live question uses the current raw inputs, and only raw edits/reset/trace navigation clear answers; inspection preserves them. Keep the five questions and answer vector unchanged. This reviewer makes no shared-file edit; the current no-shared-source-change boundary remains in force. If a shared wording change is outside the present lane, retain this as an explicit inherited copy limitation rather than expanding IV55's implementation.

No additional concrete mathematical, projection-indexing, missing-panel, missing-prerequisite or overstated scientific-claim defect was found in the completed UI/MDX scope. This is not a claim that executable checks pass.

## Completed actual-inventory cross-check

`A_AUTHOR_NOTES.md` was read in full, including its correction of physical dictionary indices and its distinction between four training-row contributions and sixteen gradient products per state. The actual `src/parts/p14/model/{transfer,iv55}.ts` source supplies the projection's named values and operations; no model was imported or executed.

The UI's prefix/index contracts match the source: `pre/adapt/fresh_stage_s`, eight forwards/losses, two independent means, four coordinate gradients, one mask and one Stats boundary; only a nonfinal stage has `cohort_update_(s+1)_Update` and its coordinate/commit steps. Forward rows have six fields, losses nine, update rows seven, comparisons five and selections nine; the UI slices those actual strides. Its selected gradient reads `error0..3`, `feature0..3`, `contribution0..3`, `sum0..3` and `mathematical`, all present in the actual helper step. Both target pairs remain visible for all eight samples.

The complete MDX shape inventory (`:500–554`) matches the actual ten evaluation tensors, one conditional update tensor, cohort initials/Stats/trajectories, Data/AdaptMask and eight memorizer tensors. The eight-field evaluation return is distinguished from its ten tensors. Masks/matches are int32/precision0; mixed-table decision/index positions are explicitly identified, and other tensors are float64/precision8 with unrounded storage. The two-output/four-sample objective and all four mathematical gradients are preserved even when only two coordinates adapt.

The source/manual frame recount is coherent: with `K=P+2U` and `S=K+3`, frames are `24S+5K+40=112+29K`, tensors `11S+K+19=52+12K`, scalar outputs `904+174K` including once-only aliases after 76 summaries, and texts 35. Default K4 gives 228/100/1600; maximum K9 gives 373/160/2470. This is an inventory check, not a runtime count measurement. All work-counter names displayed by the UI exist in the source, including `gradientRowContributions=4S` versus `gradientProducts=16S`.

Dictionary evidence addresses actual `[4,3]` storage at `3j+1,3j+2`; misses use same-sample saved PRE `[8,2]` storage at `2s,2s+1`. The comparison table retains all 32 comparisons and old/new match indices; the selection table and selected operation retain actual branch-specific operands, with no fabricated zero matched pair on misses. The independent authority's adopted three-project-file closure is not confused with the two-file canonical closure; independent whole-record bindings and parent V3/test packets are outside this review.

## State edge cases and boundary precision

The implemented semantics are source-consistent for P0, U0, eta +0/-0, positive subnormal eta, both scopes, both ADAPT cohorts and final diagnostics. Numeric equality in exercise feedback intentionally compares weight magnitudes (`IV55Lab.tsx:22–31`); it does not claim signed words are equal. Saved scalar/tensor/operation display uses the explicit negative-zero formatter. Native number-input rendering and actual DOM interaction remain untested.

One additional source-observed lifecycle detail should inform the owner's integration: invalid eta drafts remove the `TransferView` child (`TextLessonLab.tsx:27`, `:78–86`). Correcting the draft remounts it with cohort1/stage0/sample0/coordinate0 (`IV55Lab.tsx:63–64`). Thus remembered local choices survive **valid-to-valid** raw changes and valid resets, including stage-domain shrink/growth, but do not survive an invalid-to-valid remount. Reset while unavailable also remounts the default inspection. The lesson does not promise invalid-state preservation; its remembered-choice example concerns a valid update-count change. No defect is inferred from this lifecycle choice.

The raw numerical API checks full structure, all finite numbers before domains, signed eta and exact frozen-word consistency; unknown errors propagate from `deriveIV55` and the canonical public entry. At the outer presentation layer, the existing house lab catches a derivation/trace exception and `platform/numerics.ts:44–46` converts an unexpected one to generic `UNAVAILABLE`. This is an inherited UI fallback, not evidence of a conforming numerical input fault and not a claim that unknown errors propagate through the entire rendered component. No artificial exception was injected and no shared catch behavior was changed. Full boundary/runtime assurance belongs to the deferred owner campaign.

## Python panels: actual paths, full closure and prose binding

MDX `:11–12` resolves four parent directories to the Book root and imports exactly these complete files with `?raw`; `:572–574` and `:606–608` pass their complete strings to the existing source renderer:

- `code/python/p14/transfer_reference.py` (319 lines): full helper source read as text, including all guards, fixed construction, ordered forwards/losses/means/gradients, simultaneous SGD, first-match lookup, cohort loop and detached experiment evidence.
- `code/python/p14/iv55.py` (899 lines): import closure, public serializers, complete derive boundary, strict parser, CLI dispatch and explicit check aggregator inspected as text. This was not a second independent audit of every canonical check body or every public prose literal.

`src/ui/PythonSource.astro:5` emits the full supplied source as escaped code inside a keyboard-focusable scrolling `pre`; it does not slice a snippet or execute Python. Both panels have named enclosing sections. The helper imports only standard-library modules plus NumPy. The wrapper's only project import is its file-relative adjacent helper (`iv55.py:8–16`); its other, including deferred check-local, imports are standard library. There is no earlier-task, producer-parser or oracle project dependency in this canonical closure. The project closure is therefore **two adjacent files**, with NumPy and Python standard-library dependencies explicitly taught.

The MDX's function-by-function commentary matches the actual helper names and order. The wrapper record serializers (`iv55.py:386–548`) preserve actual evidence and physical indices; `derive_iv55` (`:551–622`) forms the five-field defined or known-fault three-field unavailable root and once-only aliases. Its public catch covers only `NumericalFault`. Imports/default/JSON/stdin queries do not call the explicit aggregator. `source_self_check` (`:237–248`) calls the exact eight named leaves in the MDX's order and requires assertions enabled; only the explicit CLI switch dispatches it. The JSON parse catch is limited to `strict_json` (`:625–668`), rejects duplicate keys/nonstandard constants, retains literal JSON -0, and remains outside semantic evaluation/serialization/check execution. Usage-count exit2 and known query exit0 agree with the prose. The examples are actual authored interface examples, all UNRUN.

## PrerequisiteLink: actual source targets

Read-only evidence is `src/ui/PrerequisiteLink.astro`, `src/curriculum/{registry.ts,paths.mjs,manifests.mjs,plan.json,book-ii.json,book-iii.json}`, the p13 manifest, and the existing IV52 lesson introduction. Every ID actually used by this MDX is defined. `registry.ts` chooses the local source route first; external routes use each book's own configurable base. With the recorded default external bases, the actual targets are:

| ID | Source-resolved target |
| --- | --- |
| IV-52 | `{Book IV base}/chapters/language-model-training-steps-and-batches/`; the p13 manifest and physical MDX exist |
| II.9 | `https://interactive-math-foundations.pages.dev/chapters/matrix-vector/` |
| II.10 | `https://interactive-math-foundations.pages.dev/chapters/matrix-composition/` |
| III-04 | `https://interactive-machine-learning.pages.dev/chapters/training-validation-testing/` |
| III-07 | `https://interactive-machine-learning.pages.dev/chapters/linear-regression/` |
| III-09 | `https://interactive-machine-learning.pages.dev/chapters/regression-gradient-descent/` |
| III-35 | `https://interactive-machine-learning.pages.dev/chapters/cross-validation-hyperparameter-tuning/` |

The IV52 introduction confirms readout-only training with earlier decoder features fixed, so the opening bridge is accurate. These are actual source-resolved destinations, not network reachability results. No URL or browser request was made. IV56 remains a plainly planned prose bridge, not a fabricated available route. Its formula, rank1 factor count4/rank2 count8 versus full4, and zero-initialized-branch teaching obligation agree with the adopted scope. Parent registration/checkpoint work is still outside this completed-UI review; no finding is manufactured from an unfinished parent manifest.

## Bounded final handoff

**Verdict:** no mathematical or saved-projection blocker found in the completed IV55 teaching/UI scope; one minor inherited exercise-copy inconsistency is recorded above. Owner integrates any correction. This review alone accepts no chapter, registers no route and completes no whole Part. It adds no runtime approval. IV08/25 remain source-protected, not runtime-frozen; Books I–III and old kernels/shared source are untouched.

**IMPLEMENTATION COMPLETE — UNVALIDATED — OWNER VALIDATION REQUIRED** applies only to this single review document. **SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED.**

Full changed path, exactly one:

`/media/mario-geometry/WD_SN7100_NVMe/coding-projects/interactive-books-worktrees/book-iv-development/Interactive-Neural-Networks-Transformers-LLMs-Book/documentation/parts/p14/A_G_FINAL_REVIEW.md`

No authored import/discovery/assertion/test, Python/NumPy/numerical scratch/oracle/fixture-generation, TypeScript/typecheck/compiler/build/install/server/browser/Playwright/screenshot/a11y/offline/benchmark/profile/training execution occurred. Parent e2e and H exercise/profile test sources were not reviewed. No remote UI-guideline fetch was attempted under the bounded-text/source-only instruction. No source modules were executed; all execution checks are **UNRUN**.

Runtime/heavy execution=0. Nested delegation/resuming/spawning/app-thread messaging=0. Git calls=0; Git mutations=0. No changes outside the owned review file. **NO-WRITE HANDOFF STOP.**
