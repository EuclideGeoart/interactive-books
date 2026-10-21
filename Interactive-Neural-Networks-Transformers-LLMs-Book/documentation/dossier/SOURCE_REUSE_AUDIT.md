# Book IV — Independent read-only reuse audit (Books II and III)

Date: 2026-10-16. Source root: `/media/mario-geometry/WD_SN7100_NVMe/coding-projects/interactive-books`, canonical `main` commit `1e2f2ba48b86a12033e1c16e2cb8bb2c4b2c46ae` (also verified via GitHub branch API). **This is a source-pattern audit, not an executed/benchmark/browser audit of Books II/III.** No existing source or worktree was mutated.

## Inspected source and findings

| Source read | Observed source contract | Book IV treatment |
|---|---|---|
| Book II `src/platform/trace.ts` and Book III `src/platform/trace.ts` | Deep, detached, immutable plain-data frames with pure cursor; typed arrays rejected in snapshots. Book III additionally safely copies unusual object keys via `Object.defineProperty`. | Adapt Book III's safer snapshot contract for bounded JSON tensor records; never freeze live typed buffers or save screenshots instead of semantic trace. |
| Book III `src/ui/useLesson.ts`, `TraceStepper.tsx`, `Inspector.tsx` | Single lesson state derives model and projects UI; trace selector and accessible inspector. | Adapt principle, not import at runtime; strengthen selected operation scalar/axis metadata and fork/history behavior. |
| Book III `src/curriculum/{plan.json,manifests.mjs,registry.ts,prerequisites.mjs,book-ii.json}`, `src/content.config.ts` | Plan authority, Part-local JSON manifests, unique ID/slug, physical source/MDX identity; source-verified Book II links. **Source assumes `p0[1-9]` and `III-xx`.** | Generalize to `p01..p15` and `IV-01..IV-66`; reject cross-Part paths, duplicates, ghost pages, unknown prerequisites. Add actual Book III map and absolute deployment roots. |
| Book III `src/parts/p09/{manifest.json,lesson.ts,model/forward.ts,chapters/*.mdx}` | Hand-chosen, untrained neuron and 2-layer ReLU/identity/sigmoid forward passes. Shape checks, all dot contributions and affine-collapse proof; no optimizer/loss/training in p09. | Preserve as external prerequisite; teach true derivatives/backprop/update beginning at IV-08. No copy of III-40/41 as a supposedly new lesson. |
| Book III `src/pages/index.astro`, `src/shell/{BaseLayout,ChapterLayout,href}.astro` | Part-first home, contextual chapters, theme/accessibility, source-exact links and base helper. | Adopt compact navigation but redesign visual language for 15 Parts; adapt from better Book II book-map/ruler, no permanent giant sidebar. |
| Book II `src/shell/{TopBar,BookMap}.astro`, `src/curriculum/curriculum.ts` | Thin Part indicator, explicit contents dialog and authoritative curriculum. | Reimplement for 15-part indicator/searchable dialog/illustrated landing; avoid importing Book II pages. |
| Book III `package.json`, `astro.config.mjs` | Astro 5 + Preact + MDX + KaTeX + installed fonts; root/subpath static builds. | Adapt dependencies and rigorous KaTeX error policy. Do not copy entire dependency tree, install unknown upgrades or dynamically load external libraries in core. |
| Book III `scripts/{production-state.mjs,validate.mjs}` | Source/config hash guard, generated PWA, nine-gate milestone, active source signature check, root/subpath site. | Adapt owner runner; eliminate `p0[1-9]` regex, update own subpath and include all 15 manifests/source roots. Avoid service-worker stale cache and large untracked build artifacts entering Git. |
| Book III `documentation/{ARCHITECTURE_DECISIONS,CHAPTER_AUTHORING,FOUNDATION_ACCEPTANCE_REPORT,OWNERSHIP_MAP}.md/.json` | Explicit owner vs Part author boundary, independent reference, source-frozen math/visual acceptance, numeric Python fixture authority. | Carry principles; author validation prohibited by Book IV handoff even where old Book III templates invite tests. |
| Book II `documentation/BOOK_II_REUSE_AUDIT.md` | Independently established that Book I's reusable value was architectural ideas and validation habits, not portable code. | Reinforces avoiding a universal shared runtime/package extraction in M1. |

## Source-bound concerns and mitigations

1. **Part-ID widen:** Book III's `manifests.mjs`, `registry.ts`, `content.config.ts` and `scripts/validate.mjs` are bounded to 9 Parts. M1 must enumerate 15 and intentionally test **p10 and p15**.
2. **No formula copies:** Single authoritative derived state must drive numeric record, formulas, rendered paths, inspectors and screen-reader announcements; use trace op metadata for IV-08/IV-25.
3. **Versioned published links:** Book III's default Book II prefix is `/math-foundations/`, which is not by itself a valid cross-domain address. Book IV defaults to fully qualified `https://interactive-math-foundations.pages.dev/` and `https://interactive-machine-learning.pages.dev/`, configurable per deployment; two critical chapter routes were HTTP-200 checked.
4. **Performance risk:** Deep immutable trace frames duplicate values; M1 cap tensor, trace and input sizes. Avoid giant stored-frame arrays; later optimize only with proven fixture and profiling.
5. **Evidence volume risk:** Book III `validation-results/` and `artifacts/` are ignored, but histories can contain old PNGs after deletion. Define source signature, hashes and screenshot budget from the first Book IV commit.
6. **Build safety:** Actual Book III node_modules, dist and caches exist; do not run any Book II/III builds, install dependencies there, modify baselines or prune old worktrees.

## Scope/limitations

Source files were read but existing applications were neither built nor retested. Preflight process query ran in a restricted/native isolated process view and cannot prove absence of host-wide builds. Desktop Commander devices for Linux and Windows were reported offline, although independent Native Commander read access to Linux worked. The three published-book tree IDs matched Git at local/GitHub verified `main`; no runtime regression claim beyond this source-integrity check.
