# Book IV — Sol High / Extra High subagent assignment template

Sol Ultra fills in `[bracketed fields]` for **one Part and one bounded chapter packet**. Do not dispatch a vague "build Book IV" order.

## Assignment header

- Owner / integration reviewer: **Sol Ultra**
- Authoring agent: `[Sol High or Sol Extra High]`
- Part and packet: `[pNN / IV-xx ... IV-yy]`
- Branch/worktree: `feature/book-iv-implementation` in `interactive-books-worktrees/book-iv-development`
- Exact baseline commit (reverify): `[sha]`
- Exclusive owned directories: `[physical paths; no overlap with other agent]`
- Read-only specification: `documentation/MASTER_PLAN.md`, `src/curriculum/plan.json`, `NUMERICAL_TENSOR_CONTRACT.md`, specific reference contract where applicable, previously implemented dependency chapters.

## Required deliverable

Implement `[exact list of chapter IDs and titles]` following the curriculum's stated objective, prerequisites, flagship interaction and numerical boundary. For each chapter: beginner-friendly explanation and first-use definitions; actual inspectable interaction and one authoritative numerical record; explicit shapes/provenance; full worked example; step-by-step algebra; canonical Python/NumPy source or, for oracle ownership, an independent exact/analytic expectation; meaningful invalid cases; five graded exercises with corrective feedback; real links; accessible keyboard/touch/replay/reset; recap and transition. Make substantial explanations easy to follow, not terse notes or polished decoration.

### Split the files correctly

- **Implementation agent A:** only `src/parts/pNN/**`, `code/python/pNN/**`, `data/pNN/**` and the assigned author note.
- **Independent oracle/test agent B:** only `oracle/pNN/**`, `fixtures/pNN/**`, `tests/unit/pNN/**`, `tests/e2e/pNN/**` and `MATH_REVIEW.md`; derive expectations independently from specification before viewing A's implementation.
- The integrator alone edits shared files, commits after review and resolves interface or registry changes.

### HARD NO-EXECUTION RULE

Until FluxGeo M4 and M5 are completed and user authorizes Book IV validation: do not run unit tests, Python oracles/fixture generators, numerical scratch scripts, compilation/typecheck, npm installation, Astro or production build, browser/screenshot/Playwright/accessibility scans, benchmarking/profiling, model downloads, or other heavy processes. Allowed: source reading, code/content/test authoring, manual derivation, read-only narrow git inspection. Authoring tests is required; executing tests is not authorized.

### Handoff

Return exact changed paths, chapter coverage, interface assumptions, hand-derived math/expected values, added fixtures/test source, numerical limitations, known risks, and any `INTEGRATION_REQUESTS.md` entry. **Do not claim any tests passed.** End exactly with:

**IMPLEMENTATION COMPLETE — UNVALIDATED — OWNER VALIDATION REQUIRED**
