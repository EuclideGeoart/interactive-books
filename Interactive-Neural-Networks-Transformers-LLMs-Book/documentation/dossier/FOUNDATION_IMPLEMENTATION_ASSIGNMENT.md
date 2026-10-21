# M0/M1 — Book IV foundation implementation assignment (READY FOR AUTHORIZATION; NOT DISPATCHED)

## Owner and safety

You are the Book IV foundation implementation agent. You may start **only after explicit user authorization** and integrator creation/assignment of an isolated linked worktree. Implementation agent role is read/analyze/author/commit within the allocated Book IV root; no direct push, PR/merge, canonical `main` modification, Cloudflare deployment, Book I–III edit, Git worktree prune, unrelated cleanup, dependency upgrade or self-acceptance.

**Crucial:** During implementation you MUST NOT execute any test, oracle, generated fixture, type-check, build, browser/screenshot, benchmark, profiling, or exploratory correctness script. Even 'quick checks' and trying out a tiny Python calculation are execution and belong to the integration owner. You may inspect source and hand-derive fixture values. Commit implementation-only scope and report `IMPLEMENTATION COMPLETE — UNVALIDATED — OWNER VALIDATION REQUIRED` with exact paths, commit, risk and expected owner checks.

## Source and branch protection

Canonical Git root: `/media/mario-geometry/WD_SN7100_NVMe/coding-projects/interactive-books`. Verified `main` HEAD and GitHub `main` on 2026-10-16: `1e2f2ba48b86a12033e1c16e2cb8bb2c4b2c46ae`; verify current fresh remote/local HEAD **again** when authorized. Proposed Book IV root: `Interactive-Neural-Networks-Transformers-LLMs-Book`; proposed linked worktree: `/media/mario-geometry/WD_SN7100_NVMe/coding-projects/interactive-books-worktrees/book-iv-foundation`; branch `feature/book-iv-foundation`. Only integrator creates/locks worktree from accepted baseline. `git worktree lock` it with explicit Linux-only D-volume reason before dispatch. Never create an independent clone. Do not prune any of the 13 older linked worktrees.

Protected trees at 2026-10-16 snapshot:

- Book I `96aaf3a70b3d21c2f736c20509af20426c01a22f`
- Book II `0e1121b8121dfac9d41af8df45573d07ca15e87a`
- Book III `281faaf802e22ed5d9a90427547de21367fa1d32`

No Book IV root currently exists. You must verify the proposed name has not been claimed by a competing owner before writing.

## M0 artifacts to author inside the authorized Book IV root

Produce validated source-controlled equivalents of:

1. `documentation/MASTER_PLAN.md`
2. `documentation/ARCHITECTURE_DECISIONS.md`
3. `src/curriculum/plan.json` generated/verified from `CURRICULUM_PLAN.json`
4. `documentation/CHAPTER_AUTHORING.md`
5. `documentation/OWNERSHIP_MAP.json`
6. `documentation/NUMERICAL_TENSOR_CONTRACT.md`
7. `documentation/VALIDATION_AND_EVIDENCE_POLICY.md`
8. `documentation/FOUNDATION_IMPLEMENTATION_ASSIGNMENT.md`
9. `src/curriculum/book-ii.json`, `src/curriculum/book-iii.json` with source-verified IDs, slugs and configurable actual bases, with validation.

These are *proposed* paths; owner approves final canonical names first. Preserve this preflight dossier as input but reconcile with the fresh repo rather than copying stale claims. Chapter count and user rights remain proposals until separately accepted.

## M1 smallest viable architecture — implement **only IV-08** numerically

1. Minimal independently buildable Astro/Preact/MDX/KaTeX static project. Use narrowly audited conventions, pinned dependencies and correct `BOOK_BASE`. Offline service worker and manifest scoped correctly at root and proposed `/neural-networks/`. Do not add pretrained/model inference APIs.
2. Landing with fifteen distinct Part cards, dedicated map/contents by Part, compact Part-position indicator in top navigation, contextual per-chapter menu (no permanent 66-chapter sidebar), excellent desktop/tablet/mobile accessibility, light/dark and reduced motion.
3. One-authority `src/curriculum` plan + `pNN/manifest.json` discovery for **p01 through p15**, physical ownership/path-derived IDs, unique slugs, future chapters as nonclickable planned entries. Note Book III's original regex only supports p01–p09; it must be generalized, tested and independently reviewed.
4. ID/slug/versioned external prerequisite resolver for Book II and III with absolute deployed bases by default, the site's own base applied once, and clear rejection of unknown IDs or unsafe paths. Verify actual Book II `III.6`/Book III `III-41` links, and other used prerequisites from source.
5. Tiny typed numerical tensor layer for positive small finite shapes, declared axes and conversion; pure `LessonState → NumericalResult` with independent renderer projections; deeply detached immutable JSON trace, cursor, state fork/reset, shape/invalid/overflow and source-bound text. Avoid a universal tensor library or complex training engine.
6. Exactly one complete reference lesson: **IV-08 — One Training Step: Hand-Derived Backpropagation**. Scalar two-layer ReLU network, every forward/backward/optimizer contribution, loss before/after, edit state, replay, shapes, graceful invalids, Python+NumPy reference, independent Fraction derivation, finite-difference check specifications, and five graded exercises. All initial/update exact values in `IV08_REFERENCE_CONTRACT.md`.
7. Author oracle/self-test and fixture files plus owner-run validation scripts, but **do not execute them**. V0–V6 tests must include corrected math, three viewports × two themes × root/subpath, real edit→render/aria consistency, offline/PWA, invalids, immutable replay and protected Book I–III tree/hash checks. Keep committed evidence compact and bulky outputs ignored.
8. Keep planned attention reference IV-25 as a formal contract and acceptance suite design, **not** as an implemented hidden attention engine. Do not implement other chapters or dispatch a later Part in M1.

## Specific acceptance criteria the integrator independently verifies

- Source is a single clean, committed Book IV-owned diff on a locked linked worktree; canonical Git main and all three protected book Git trees are unchanged.
- One stable authority for 66 proposed chapter IDs, fifteen Parts; physical manifest directory and registered chapter content agree, including `p10` and `p15` negative/positive cases.
- The displayed IV-08 Python is the executed NumPy source; independent `Fraction` oracle proves exact forward, gradients, update and new loss; V3 finite differences only away from ReLU kink; every TS computed value agrees within defended bounds.
- All interaction surfaces project the same trace data and handle edit during replay, reset, invalid finite/nonfinite arithmetic, keyboard, touch, reduced motion and accessible announced values.
- Explicit build-source/config freshness hashes remain unchanged before/after one owner-run combined validation; all root/subpath production, strict routing, no-network offline/PWA, DOM/canvas projection and responsive visual checks pass on the actual submitted source.
- Evidence counts and honest human visual review are recorded. No tests silently skipped, no baseline blanket reset, no massive screenshot blobs in Git.
- Independent source/math reviewer raises no unresolved blocking finding. Freeze reference footprint; publish the owner acceptance report with **actual** HEAD, commands, exits, hashes and limitations.

## Final author handoff and integration

Return commit SHA, every changed path, seeded fixtures and independence rationale, intended gate list, unverified risks and any narrowly scoped requests for the integrator. State prominently:

**IMPLEMENTATION COMPLETE — UNVALIDATED — OWNER VALIDATION REQUIRED**.

The integration owner alone runs validations under `/tmp/interactive-books-heavy-gate.lock`, coordinates active Windows/Book I–III and other builds, repairs failures by scoped author changes, inspects real screenshots, and determines **M1 ACCEPT/FREEZE**. Only that freeze can open Wave A. No push/publication is part of M1.
