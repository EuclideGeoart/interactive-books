# Agent E — Part VI browser acceptance source

SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED

IMPLEMENTATION COMPLETE — UNVALIDATED — OWNER VALIDATION REQUIRED

## Authority and exact write manifest

Read the Book IV AGENTS.md, complete documentation/dispatch/p06.md including the bounded-context ownership amendment, and the master execution assignment. The lead explicitly reported D Volta's acknowledgement of no E2E writes and transfer, and B/C completion/closure. The lead subsequently reported reading all four test sources without a blocking finding and D's independent final source gate completion/closure. These coordination messages came from the lead, not directly from the human. Those are source-review reports, not execution evidence.

Only these five new paths were written by E, all under the authorized sibling Book IV root:

1. `/media/mario-geometry/WD_SN7100_NVMe/coding-projects/interactive-books-worktrees/book-iv-development/Interactive-Neural-Networks-Transformers-LLMs-Book/tests/e2e/p06/iv27.spec.ts`
2. `/media/mario-geometry/WD_SN7100_NVMe/coding-projects/interactive-books-worktrees/book-iv-development/Interactive-Neural-Networks-Transformers-LLMs-Book/tests/e2e/p06/iv28.spec.ts`
3. `/media/mario-geometry/WD_SN7100_NVMe/coding-projects/interactive-books-worktrees/book-iv-development/Interactive-Neural-Networks-Transformers-LLMs-Book/tests/e2e/p06/iv29.spec.ts`
4. `/media/mario-geometry/WD_SN7100_NVMe/coding-projects/interactive-books-worktrees/book-iv-development/Interactive-Neural-Networks-Transformers-LLMs-Book/tests/e2e/p06/support.ts`
5. `/media/mario-geometry/WD_SN7100_NVMe/coding-projects/interactive-books-worktrees/book-iv-development/Interactive-Neural-Networks-Transformers-LLMs-Book/documentation/parts/p06/E_BROWSER_TEST_SOURCE_NOTES.md`

No kernel, model, MDX, Python lesson, unit, oracle, fixture, shared UI, platform regression, manifest, other Part or other Book writes. No Git mutation. Every exec command specified the absolute Book IV working directory; sibling writes used require_escalated. Python3 pathlib was used only for literal text editing, never numerical computation or source evaluation. The first attempted text-editor invocation used an unavailable `python` executable; it was corrected to `python3` without running lesson/test code.

## Source inspection and coverage

Read the actual current heads.ts, all three stage wrappers, controls.ts, HeadView.tsx, all three labs, all three complete MDX chapters, shared LessonLab grouping/rendering, relevant generic old helpers, the owner control-groups.spec.ts source, owner derivation/budget notes, and the protected IV25 wrapper/lab as read-only context. E's final own review reread support and all three specs in full and manually checked labels, IDs, control keys, feedback, indices and arithmetic against those sources. No blocking source finding remains and no shared fix is requested.

The three specs contain 23 authored test declarations (6/8/9), not an executed test count:

- IV27: actual two-input projection products, named weight packing, all active aliases and source/destination indices, storage-preserving split versus separate permutation, nonsymmetric signed B2/H2/Dk2/Dv2 edits, head/batch isolation, unequal widths, inactive-slot rejection, active prefixes, native selector keys/clamping, saved-step speech and reset.
- IV28: real different default P/O paths; legitimately equal Dk2 maps; Q-only and WV-only head isolation; all four mask families shared over B/H while retaining queries; whole-result FULLY_MASKED_ROW with exact Batch 0/head 0/query 0 reason and stale-view/trace/grade removal; recovery; nonsymmetric scores; batch isolation; causal future exclusion/prefixes; T1; independent widths; signed values, allowed underflow versus forbidden zero and a representable nonzero tail.
- IV29: c=h*Dv+f copies and actual offsets; every active WO product, ascending running sum and Y; head/feature parameter identity when Dv changes; nonsymmetric signed four-feature products; batch isolation/prefixes; WO-only upstream invariance; zero WO; translated-logit bounds propagated through the actual value and WO gains; H1 equivalence stopping at OHeads unless WO is explicitly identity; native output-coordinate keys, dimension clamping and empty-result handling.
- All chapters: all five wrong and correct grades at default and edited live arithmetic, exact reset values, each stored scalar restarting saved calculations/grades (41/46/54), independently labelled focusable lab table scroll regions and deferred 390×844 / 820×1180 / 1440×900 layout/keyboard checks. Existing six Playwright projects supply light/dark and desktop/tablet/mobile contexts; source is compatible with the owner's BOOK_TEST_URL root/subpath navigation.

Only generic Part V DOM/interaction helpers are reused: inspector, records, frame, trace, tensorText/tensorValues, nativeEnd, allFiveExercises, clearedGrades, openLab and traceSpeech. No Part V mathematical alignment helper or production model/fixture/oracle is imported. Part VI mathematical consistency checks retain the explicit head axis. Every displayed projection/copy/score/mix/concat/output row is checked against indexed operands and summaries; trace selection exercises first projection and last permutation per role/batch/head, last score key per query, every softmax row, every weighted coordinate, every concatenation coordinate and every final output coordinate. Table data-step and aria-current checks connect those selected records to their displayed operands and outputs.

Grouped editing opens the actual input's ancestor native details.control-group summary before filling. Dimensions/masks stay visible. At the owner's request, linked()'s unused matching locator and zero-descendant assertion were deleted; the row's own data-step/aria-current checks establish the connection. The owner-owned platform control-groups.spec.ts was read but not changed or duplicated.

## Manual arithmetic and numerical limits

Zero-based correct answers are exactly IV27 `[0,1,2,1,2]`, IV28 `[1,0,1,2,0]`, IV29 `[1,0,2,0,1]`. Feedback regexes match the actual explanatory strings. Live edited correct values are IV27 `3*(1/2)+2*(-1)=-1/2`, IV28 head-zero/query-zero output `-2`, and IV29 first output `-2` after wo000=-2.

For e=exp(1), g=1+2e, reset OHeads are head zero `[1,1/2,2e/g]` and head one `[0,e/(1+e),2e/g]`. Different middle-query probabilities drive different outputs; the last outputs can coincide. Default Y is `[(1,1),(1/2+e/(1+e),1/2-e/(1+e)),(4e/g,0)]`. Independence means separate computation, not statistical independence or a requirement that maps differ. At default Dk2, swapping both Q/K feature orders preserves dot products and legitimately gives equal head maps.

For the nonsymmetric first input `(2,-1)`, packed Q is `(3/2,-4,3,3)` and V is `(-5/2,5,0,-6)`. C at causal query zero copies that V row; WO rows `(2,-1),(-1/2,1),(3/2,-2),(-1,1/2)` give Y `(-3/2,9/2)`. These dyadic examples are hand arithmetic, not computed evidence. At Dv2 default C's first row is `(1,0,0,1)` and default WO yields `(1,3/2)`; head1/feature0 remains its named row when the packed row number changes.

H1/Dk=Dv2 is compared with actual protected IV25 browser arrays after squeezing H only. IV29 first verifies its nonidentity default WO does not copy IV25 O into Y, then sets wo000=1, wo001=0, wo010=0, wo011=1 and requires Y to equal that O. Protected IV25 source is read-only.

Exact DOM arithmetic uses `===`, so String(-0) becoming `0` cannot cause a false failure. Short conditioned transcendental chains use the predeclared 512eps scale allowance; the exp(-512) tail requires nonzero and relative-only error. With the underflow example, scalar Q/K coordinates are ±32 and score differences reach 2048; allowed zeros are labelled underflow, whereas forbidden probabilities are exact zeros with no shifted-logit alias. These cases do not erase representable tails.

Large-shift probability changes use the inherited absolute bound `128eps + 8eps*(1+maxAbsAllowedTranslatedLogit)`. Head-output bounds multiply by the actual sum of absolute V coordinates; Y bounds propagate through the actual absolute WO weights and add a separate contribution-scaled arithmetic allowance. The 0.0001 percentage allowance applies only to CSSOM tint serialization and is never used as a probability budget. E's browser checks do not replace D's independent mathematics, owner V3/V5, unit tests or oracle authority.

## Deferred owner entry points and remaining risks

After explicit human confirmation that both FluxGeo M4/M5 are complete AND authorization to validate Book IV, the owner can run the three E-owned Playwright spec entry points listed in the manifest, using the existing playwright.config.ts and appropriate root/subpath BOOK_TEST_URL. The existing owner platform/control-groups.spec.ts and independent Part VI unit/oracle/V3/V5 campaigns remain separate owner entry points. No invocation is authorized by these notes.

Every test, browser, Playwright process, screenshot, accessibility scan, server, typecheck, compile/build, install, numerical Python/NumPy/Torch program, oracle/reference, scratch computation, fixture generator, training, profile and benchmark remains unexecuted by E. Only bounded source reads, hand algebra, text edits and cheap scoped Git reads occurred. Git diff --check does not validate untracked source content; it is not test evidence. Runtime locator behavior, native keyboard timing, CSSOM serialization, actual overflow/focus, browser arithmetic and the provisional 180-second per-test timeout require owner execution. No screenshot or accessibility acceptance is claimed.

No agents were spawned/resumed/delegated, and no interchat messages were sent. No compaction was needed. 0 nested agents. 0 heavy processes.

IMPLEMENTATION COMPLETE — UNVALIDATED — OWNER VALIDATION REQUIRED
