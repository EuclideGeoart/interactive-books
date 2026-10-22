# IV54 shared display caller maintenance — N handoff

2026-10-22. **IMPLEMENTATION COMPLETE — UNVALIDATED — OWNER VALIDATION REQUIRED.**

**SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED**, limited to the expectation delta and caller/renderer mapping below. The owner already changed `src/parts/p09/TextLessonLab.tsx` to display saved negative zero as the literal ASCII `-0`. This packet changes old Book IV E2E expectation source only. It does not change computation, records, questions or any application renderer.

Read current root AGENTS, primary master/execution/authoring/tensor contracts, full signed p13d, exact IV54 curriculum, D_OWNER_PREPARATION, all 207 lines of Avicenna D_FIRST_PREPARATION, and current D_AUTHOR_NOTES. Signed p13d and the human scope override historical p13c/preparation gates. The paper's baseline52 is historical; it supplies no runtime authorization. Owner-adopted IV54 counts remain 42+35u steps, 18+14u tensors, 32 summaries and 26 texts; this maintenance does not recalculate or change them.

## Renderer and caller proof

The actual `TextLessonLab` local display function is `Object.is(value, -0) ? '-0' : String(value)`. Its HOUSE summary outputs, spoken summary values, selected trace input/output definition lists, scalar inspector and tensor cells use that function. Text metadata retains JSON serialization. Numeric `src/ui/LessonLab.tsx` still uses `String` for its summary, trace operands, scalar/tensor inspector and starting inputs; its spoken values use ordinary interpolation. Local TinyLanguageView, PrefillView, GenerationView, CacheGrowthView/CachePathView and TrainingView tables/operations still use their existing String/JSON rendering. CheckpointView already has its own signed-zero formatter.

| Candidate | Disposition and exact scope |
| --- | --- |
| tests/e2e/p10/a_support.ts | READ-ONLY. IV40/41/42 mount numeric LessonLab. Its scalar/summary/tensor/trace/speech expectations and local language-view operations must retain String. |
| tests/e2e/p10/b_support.ts | CHANGED. Added one small exported display formatter. `frame` HOUSE operands, `projection` HOUSE scalar entries, four summary outputs/spoken summary values and tensor cells use it. Existing `numericEntries` remains String because numeric LessonLab callers still need it. `tinyProjection` and its local operation maps remain unchanged. |
| tests/e2e/p10/iv43.spec.ts | CHANGED. `selected43` reads HOUSE inspector tensor cells and summary outputs; these use the existing support module's new display export. No local tiny-view projection expectations changed. |
| tests/e2e/p11/a_support.ts | READ-ONLY. `record44`/`frame44` re-export the corrected text support functions. `record45`/`frame45` bind numeric LessonLab and retain String-based `numericEntries`. Local `operations44`, `phase44` and `choice45` retain their renderer-specific String/JSON expectations. |
| tests/e2e/p11/b_support.ts | CHANGED. Existing mixed `frame` already determines `text` from IV47 versus IV46. Its expected HOUSE operand entries now use display only for that existing text branch, and String for IV46. `record46=record45` and local sampling/generation operation maps remain unchanged; `record47=projection` inherits the corrected text support. No parameter or flag was added. |
| tests/e2e/p12/a_support.ts | READ-ONLY. HOUSE `frame`/`projection` re-export p10 text support and inherit the correction for IV48/49. Local SavedOperations, CacheRows, CachePathView and CacheComparisons still render String/JSON; their expectation maps stay unchanged. |
| tests/e2e/p12/iv50.spec.ts | READ-ONLY. IV50 mounts numeric LessonLab, including its HOUSE inspector and trace, and uses existing cache local views. Its `pairs`, tensor values, summary and speech expectations correctly retain String/interpolation. |
| tests/e2e/p13/iv51.spec.ts | READ-ONLY. Actual packing model and currently authored cases contain exact integer counts/IDs/masks and boolean permissions, without a numerical signed-zero-producing operation. All eight numeric UI controls are select choices, whose actual house input handler excludes a `-0` draft. Existing String/JSON mappings therefore still match these cases; no speculative formatter was added. |
| tests/e2e/p13/iv52.spec.ts | CHANGED. Added one local display formatter for HOUSE `summaries` and `savedRecord` tensor/scalar expectations. Text metadata remains JSON. Local TrainingView rows, parameters, counters, prose and `operations` definition lists remain String because their actual renderer still uses String. |
| tests/e2e/p13/iv53.spec.ts | READ-ONLY. Existing local `show` and eta edit preserve negative zero; its assertions bind CheckpointView flags, words and local operations. Existing defaults are positive zero. No String-based HOUSE numerical map requiring replacement is present in this spec. |

The p10 support `projection`/`frame` callers were text-traced through IV43 directly; IV44 via p11 a_support `record44`/`frame44`; IV47 via p11 b_support `record47` plus its mixed frame; IV48/49 via p12 a_support re-exports. IV43's spec also uses the same helpers for its integer-tokenizer regression cases. Those integer/boolean values still display identically. A repository E2E text search found remaining `numericEntries` consumers only in p11 a_support numeric `record45`/`frame45`, so changing that generic formatter would incorrectly alter the numeric-renderer contract.

The decisive manual edge case is the same stored value `-0`: HOUSE `TextLessonLab` produces `-0`, while numeric LessonLab and the inspected String-based local views produce `0`. The new expected maps follow that distinction. `Object.is` matches only numeric negative zero; ordinary positive zero, numbers, booleans and text retain String behavior. No expected numerical value, tolerance, alias comparison, shape/order check, error handling, assertion count or model/record/quiz logic was removed or relaxed.

## Changed paths in full

- /media/mario-geometry/WD_SN7100_NVMe/coding-projects/interactive-books-worktrees/book-iv-development/Interactive-Neural-Networks-Transformers-LLMs-Book/tests/e2e/p10/b_support.ts
- /media/mario-geometry/WD_SN7100_NVMe/coding-projects/interactive-books-worktrees/book-iv-development/Interactive-Neural-Networks-Transformers-LLMs-Book/tests/e2e/p10/iv43.spec.ts
- /media/mario-geometry/WD_SN7100_NVMe/coding-projects/interactive-books-worktrees/book-iv-development/Interactive-Neural-Networks-Transformers-LLMs-Book/tests/e2e/p11/b_support.ts
- /media/mario-geometry/WD_SN7100_NVMe/coding-projects/interactive-books-worktrees/book-iv-development/Interactive-Neural-Networks-Transformers-LLMs-Book/tests/e2e/p13/iv52.spec.ts
- /media/mario-geometry/WD_SN7100_NVMe/coding-projects/interactive-books-worktrees/book-iv-development/Interactive-Neural-Networks-Transformers-LLMs-Book/documentation/parts/p13/D_DISPLAY_CALLER_REVIEW.md

Only these four existing test files and this note were intentionally retained as writes. All commands used an absolute cwd. Sibling text writes used the authorized Book-IV-source-only require_escalated route. A patch-created `.orig` backup was removed immediately; no generated artifact remains part of this handoff. Source/diff inspection is not syntax, type, numerical or browser validation.

## Remaining bindings and risks

Owner owns adoption, IV54 browser/unit/V3/V5 source and its existing negative-zero regression, remaining IV54 bindings, registration/ledger/Git, and the whole-XIII source commit before XIV. Latest owner update: all producers and F/G are closed; fresh H will review this actual N delta and G3/G4 source closures. This worker did not touch IV54 test/application source, shared renderers, canonical references, independent authority, fixtures, old kernels, other Books, protected references, registry or ledger. IV08/25 remain source-protected, NOT runtime-frozen. No runtime or whole-Part acceptance is claimed.

All authored imports/discovery/assertions/tests/Python/NumPy/numerical scratch/oracles/fixture generation/TS/typecheck/compiler/build/install/server/browser/Playwright/screenshots/a11y/offline/benchmark/profile/training execution are **UNRUN / ZERO**. No dependency installation. The remaining risk is unexecuted syntax/type/browser compatibility; local views deliberately retain their current zero-sign display behavior. No broader old-test audit or new framework was added.

Zero nested delegation; zero Git mutations (bounded read-only diff inspection only); zero runtime execution. **NO-WRITE HANDOFF STOP.**
