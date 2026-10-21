# Book IV — Chapter authoring standard (proposed contract)

**Status: M0 proposal.** The Part plan is `CURRICULUM_PLAN.json`. Chapter IDs use `IV-01`…`IV-66`; physical content is `src/parts/pNN/chapters/<slug>.mdx` with the slug from its own manifest and title from the plan. Parts `p01`…`p15` register only their own chapters via JSON manifests. All generated pages and prerequisites must pass source/slug/physical ownership checks; central availability is computed from accepted manifests, not hand-edited by agents.

## The chapter must teach the real numerical mechanism

Opening viewport: a **working, bounded, accessible** flagship widget with current input, shapes, computed output and one immediately meaningful learner control. Do not make a decorative diagram the flagship. A complete chapter includes, in this order as pedagogically appropriate:

1. Problem statement, what can change, and input provenance (authored toy / deterministic seeded / explicitly measured real data).
2. Intuition and its limitations; precise definitions with named axes and shape conversion where applicable.
3. Primitive equations and every intermediate numerical operation, with selected-row/cell inspection.
4. A complete hand-worked deterministic case. Use actual computed numbers and state reduction rules.
5. Actual canonical `code/python/pNN/<name>.py` loaded through a raw-source import; exact displayed source is runnable by the owner validation, not a rewritten demo snippet.
6. Editable state → pure derived record → synchronized tables, diagrams, formulas, trace, speech and (where relevant) model update. Replay/history immutable and detached.
7. Independent mathematical validation strategy (V1/V2) and numerical caveats (V0/V3), with deliberately invalid and degenerate examples.
8. Honest connection to actual Book II and III chapters using validated ID→slug maps. Avoid repeating III-40/41 untrained forward-only content as if new.
9. **Five graded questions** with meaningful corrective feedback and at least one transfer/counterexample question.
10. Summary, limitations and prerequisite for the next chapter.

**Never claim a toy attention map explains a model's reasoning.** Never claim loss always decreases under one arbitrary learning-rate step or that a model learned without parameter updates. No black-box trained endpoints.

## Proposed frontmatter

`chapterId`, `title` (plan-exact), `hero`, `lede`, `description` (20–300 chars), `prerequisites` (may refer to IDs `II.9`, `III-41`, `IV-08`), `referenceKind?` for the two protected cases, and `ownerPart` derived and validated from **physical path** rather than trusting a user-supplied string. Slug is derived from the registered manifest and filename. All prerequisites must refer to currently published earlier books or earlier Book IV planned/available IDs, with links suppressed for unpublished chapters.

## Part-local file contract

- `src/parts/pNN/{manifest.json,chapters/,model/,lesson.ts,*.tsx,*.css}`
- `code/python/pNN/` reference implementation
- `oracle/pNN/` mathematically independent oracle, tests and owned `manifest.json` for explicit owner execution
- `fixtures/pNN/` compact golden input/expectation/provenance JSON
- `data/pNN/` optional small licensed and explicitly sourced data
- `tests/unit/pNN/` numeric shape and control tests
- `tests/e2e/pNN/` interaction and rendered-state tests
- `documentation/parts/pNN/` author handoff and integration requests

Do not edit other Parts or the integrator-only shared shell and platform. Request shared extensions with a narrow failing fixture and explanation. Once IV-08 or IV-25 is frozen, their owned footprint is protected from incidental changes. No author may rederive reference math independently in a JSX render function.

## Visual, accessibility and state contract

At 1440×900, 820×1180, 390×844 and two color themes, figures, tensor tables, controls, captions, formula overflow and traces must fit. Avoid permanent 66-item sidebar. Pointer/touch/keyboard editing, native focus, every numeric draft's invalid reason, readable equations with semantic text, visible axes, real full-precision inspector, aria-live result updates, reduced motion and correct reset are mandatory. No semantic information solely by color or a heatmap. When replaying, explain any selected step and its actual operands, not an approximate illustration. Reveal computation before optional longer prose.

## Mathematical source and provenance

Python+NumPy is the primary executable reference. HTML/TS numerical code must meet its **documented** arithmetic order/conventions; independent `Fraction`, `Decimal`, analytic or alternative algorithms provide oracle authority. Explicitly separate rounding in display from arithmetic in the model. Include samples with invalid dimensions, underflow/overflow, nonfinite intermediates, masked rows, zero denominators, ties and non-differentiability as appropriate. State all loss denominators, optimizer timesteps/epsilon, token vocabulary and seed algorithm.

## Implementation-only handoff

Agent may **read, analyze, write scoped code/tests/fixtures/oracle declarations and commit**. Agent may **NOT execute** tests, oracle runs, fixture generators, TypeScript checks, builds, browser/screenshots, profiling, or exploratory scripts. Report exactly:

`IMPLEMENTATION COMPLETE — UNVALIDATED — OWNER VALIDATION REQUIRED`

Include changed paths, commit SHA, planned tests/oracle independence, suspected risks and reproducibility notes. Integrator verifies source/diff, performs one combined owner-run validation, requests bounded corrections if necessary and independently accepts/freeze. Author-reported 'expected passes' are not runtime evidence.
