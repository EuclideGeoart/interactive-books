# Book IV — Proposed architecture decisions (M0 review draft)

| ID | Decision | Rationale / verification |
|---|---|---|
| AD-01 | Independent Astro 5 + Preact + MDX + KaTeX static application inside the canonical monorepo. | Book III's `package.json`, `astro.config.mjs`, source pages and acceptance establish a working local/offline architecture; no cross-book runtime coupling. Versions should be pinned after a dependency audit, not guessed from today's machine. |
| AD-02 | 15 Part-local manifests `src/parts/p01..p15/manifest.json`, single integrator-owned 66-row plan, ID/slug ↔ physical MDX path checks. | Adapt the verified Book III `src/curriculum/manifests.mjs`, `registry.ts` and `content.config.ts`. Generalize ownership regex beyond `p0[1-9]` for p10–p15 and `IV-xx` IDs. Reject duplicate slug across all Parts. |
| AD-03 | One typed, axis-aware tensor contract shared by Python/NumPy references and TS numerical kernels. | No silent batch-vs-column transpose. Pure Part-owned functions accept validated tensors and return a numerical result/error; presenters never reconstruct math. |
| AD-04 | Every interactive derives from a single immutable lesson state and an immutable detached trace. | Book II and III `platform/trace.ts`, `ui/useLesson.ts` established this. Tensor buffers must be copied into plain JSON data before frozen snapshot; mutation/fork/replay invalidates former playback state explicitly. |
| AD-05 | Two protected reference experiences: **IV-08** for learning and **IV-25** for attention. | Prevents 66 independent near-copy implementations or decorative attention models. Freeze the reference source footprint at owner acceptance, not at author submission. |
| AD-06 | Python + NumPy first, TS/browser parity after an independent oracle. PyTorch only later and optional. | The core must run offline with modest hardware, no heavy model weights/API. Independent analytic/exact checks (V1/V2) precede parity (V5). |
| AD-07 | Configure **absolute** Book II and III deployment bases by default, and retain a separate own-app subpath base. | Book III's existing `/math-foundations/` default is valid only under a collection host; Book IV should link to the two verified independent Pages domains by default. Validate HTTP(S) base and prevent base-prefix duplication/escape. |
| AD-08 | Quiet Part-first landing and contextual chapter navigation; Book IV visually distinct but reuse accessible patterns. | Inspect Book II `TopBar.astro`, `BookMap.astro` and Book III `BaseLayout`, `ChapterLayout`, `index.astro`. Fifteen Parts need compact indicator + searchable contents dialog rather than a permanent 66-chapter sidebar. |
| AD-09 | Integrator-only shared files and validation. Part-owned math, lessons, examples, oracles, fixtures, tests. | Mirrors accepted Book III ownership contract; avoid parallel edits to registry/core and frozen references. |
| AD-10 | Validation source/config snapshots, explicit root/subpath builds, offline/PWA checks, independent V0–V6 numerical ladder and real UI-state assertions. | Adapt Book III `scripts/production-state.mjs`, `validate.mjs`, Playwright/source-footprint validation; do not call a pass a success after only Python/TS agreement. |
| AD-11 | Commit only compact source, fixtures, hashes and concise acceptance; store bulky raw logs/screenshots outside Git. | Book I/II/III experienced repository growth from image captures. `.gitignore` alone cannot remove historical blobs. Define fixed gate budgets before first commit. |
| AD-12 | No automated cross-book edits, unrelated worktree cleanups or release actions. | All 14 existing canonical/linked worktrees are clean and protected as of preflight; previously accepted tree IDs verified. Remote `main` is currently **not marked branch-protected** by GitHub API, so process discipline is essential. |
| AD-13 | Educational components have accessible semantic fallbacks and same-number provenance, not canvas-only truth. | Keyboard/touch/full precision, focus return, spoken trace, reduced motion, scroll containment, invalid-input feedback are acceptance criteria. |
| AD-14 | No general-purpose ML/LLM engine or generic model-loading framework in M1. | Make a deliberately small reference and extend only when an accepted Part-specific fixture proves a need. |

## Decisions reserved for explicit owner acceptance

1. Final sibling directory, linked worktree and deployment path: proposed `Interactive-Neural-Networks-Transformers-LLMs-Book`, `book-iv-foundation`, and `/neural-networks/` (subpath test only).
2. Final 66 titles/IDs/slugs and Part exit conditions in `CURRICULUM_PLAN.json` (all currently proposed, not frozen).
3. Math conventions, ReLU kink policy, softmax fully masked behavior and tensor limits described in `NUMERICAL_TENSOR_CONTRACT.md`.
4. Scope of optional PyTorch installation/testing (core remains no-PyTorch).
5. Book IV license and publication rights: no inferred grant from Book III.
6. Deployment workflow/rules: GitHub `main` API reports `protected:false`; consider release approval/branch protections separately, but foundation must not change GitHub policy.

## Reuse conclusions grounded in inspected source

- **Carry the contract, not the files:** Book II and III have self-contained `platform/trace.ts`, `ui` and `shell`; Book III's implementation deliberately adapts rather than imports Book II.
- **Guard manifest registration carefully:** Book III loader uses `p0[1-9]` and III chapter ID expressions, so a naïve copy would silently exclude Parts 10–15. Widen and test structure/path binding, not just the prefix.
- **Use exact published bridge:** Book III III-40 and III-41 implement hand-chosen ReLU/identity/sigmoid, forward dot products and affine collapse; the prose and numerical model explicitly do not train. Book IV IV-08 starts the first actual backpropagation and optimizer update.
- **Split training from inference:** a transformer attention trace is not evidence of its training, ability or interpretable 'reasoning'.
- **Deferred:** GPU kernels, external tokenizers, pretrained weights, server-side inferencing, user accounts, syncing progress and paid cloud services.
