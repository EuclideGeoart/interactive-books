# Book IV — Validation, source authority and evidence-retention policy

**Status: M0 proposal.** Implementation agent reports are source handoffs, not acceptance evidence. **Only the integration/validation owner executes commands** after source review and scheduling under the monorepo's existing heavy-work lock.

## Mandatory independent validation ladder

| Level | Purpose | Source of authority | Examples |
|---|---|---|---|
| V0 | Structural invariants | Hand-defined tensor/axis/type/mask contract | Rectangular arrays; B/T/H dimensions; no implicit broadcasts; valid indices; full mask unavailable |
| V1 | Hand-worked deterministic fixture | Literal rational/analytic worksheet | IV-08 Fraction loss/gradient/updated values; IV-25 3-token exponential ratios |
| V2 | Independent mathematical oracle | Distinct derivation/algorithm, not a TS→Python translation | Fraction, Decimal, analytic identities, independently arranged matrix algebra |
| V3 | Smooth-point numerical derivatives | Central differences and reasoned epsilon sweep | All IV-08 parameters and later loss/softmax derivatives, except kinks |
| V4 | External library check after primitive semantics | NumPy/PyTorch or separate established implementation | Framework parity is supporting evidence, never sole mathematical proof |
| V5 | Implementation parity | Canonical NumPy reference vs TS/browser kernel | Same inputs/trace/shape, documented operation-order tolerance |
| V6 | Actual browser projection | DOM state, rendered geometry/text, accessible output and user action | One edit updates graph, equation, table, inspector, speech and stored trace |

Use exact comparison for IDs, boolean masks, rational fixtures, integral math and probability zeroing; use documented absolute+relative error budgets for transcendental binary64 and distinct contraction orders. For each tolerance, cite arithmetic growth/conditioning or independent high precision. Reject any relaxation justified only as 'now tests pass'. V3 at nondifferentiable ReLU(0) is invalid, and gradient conventions must be explicitly tested separately.

## Non-mathematical acceptance

- Astro/TypeScript, schema content paths, manifest/part permissions, unit and integration suites.
- One whole-book registry cycle with all manifest IDs, physical paths, ownership, pristine protected trees and prerequisite links validated.
- Explicit production bundles at `/` and proposed `/neural-networks/`, strict static 404/crawl, no missing assets, path escapes or broken PWA scope; repeat for each accepted wave. Public deployment is NOT part of acceptance.
- Work offline after install/reload with no paid API, runtime model download, credential or network dependency. Playwright offline tests are supporting evidence, not a substitute for independent end-user hardware/screen-reader QA.
- Browser widths **1440×900**, **820×1180**, **390×844** × light/dark, with DPR/touch emulation on mobile and reduced-motion checks. Assert selected true numeric state, horizontal formula/tensor scroll containment, focus/keyboard paths, touch targets, aria-live values, and actual sprite/data alignment. Browser screenshots are captured for genuinely reviewed states, not wholesale baseline churn.
- Bound heavy validation to one Linux campaign at a time via `/tmp/interactive-books-heavy-gate.lock`. Windows host activity is coordinated separately; Linux `flock` does not synchronize it. Max two normal Part implementation authors working on disjoint source; **no author executes tests, oracles, fixture generation, type checking, builds, browsers or profiling**.

## Run provenance and freshness

Capture before owner validation: exact `git rev-parse HEAD`, branch, `git status --porcelain`, protected-book `git ls-tree` hashes, source/config signature over relevant source/code/data/fixtures/public/scripts/locks/configs, build target, command argv, tool versions, start timestamp, selected Part scope. Capture after each gate: exit status, unchanged signature, actual test counts/errors/skips/flaky, source HEAD and artifacts' SHA-256. If any input changes mid-campaign, **invalidate** the campaign; do not salvage an otherwise green final tally. Milestone scope is whole accepted source, not an author's own Part only. Record true human screenshot-review subset; checksums of unseen images are not a visual review.

**Proposed owner-run commands** (exact package scripts have to be implemented and source-reviewed in M1, not treated as existing Book IV commands):

`flock /tmp/interactive-books-heavy-gate.lock -c 'npm run validate:milestone'`

`npm run validation:enumerate -- --part p01` lists its planned gates without running them. Root+subpath production and browser gates are always included even in focused validation. Do not start a heavy run while other OS/build tasks are active; check platform state first.

## Keep the Git repository lean

1. In Git: small actual source datasets with permissions, reviewed deterministic fixtures, approved reference footprints (path → content digest), summary manifests and concise acceptance reports. Store source code/hashes, not screenshot dumps. Preserve failed-run manifest metadata and raw-evidence pointers.
2. Out of Git: raw console logs, full Playwright JSON/XML, temporary builds, bulky PNG recordings and performance captures under worktree-local ignored `validation-results/` or another dedicated reproducible location, with a SHA-256 inventory and command information. Do not purge failed evidence before acceptance; following acceptance, cleanup/archiving is an explicit owner decision.
3. Proposed **soft budget**: ≤1 MiB of new committed acceptance/evidence per wave; **hard gate**: >5 MiB requires a named owner exception and a Git-history growth check before commit. These budgets exclude necessary book source and honest small numeric fixtures, and they are not a reason to weaken test coverage.
4. Screenshots should be real selected states; store only a compact, curated reference subset in Git if specifically needed, ideally textual bounds/hashes rather than PNG. Review all representative mobile/desktop edge cases without committing thousands of images.
5. No blanket `--update-snapshots`, no rewriting a red run into green, no late `.gitignore` as fake deletion of previously committed blobs. Inspect `git rev-list --objects` / newly introduced blobs before owner acceptance when size risk exists.
6. Sensitive/personal data, third-party corpora, proprietary model weights, and unlicensed assets do not enter fixture or published source trees. No publishing until a Book IV-specific license and permissions decision is recorded.

## Reference freeze and release boundary

At M1, freeze IV-08 footprint only after **independent** math and source review, exact owner-run V0–V6 evidence, screenshot inspection, root/subpath/offline and audit of protected trees. Freeze IV-25 similarly in Wave C, explicitly gating Waves D and beyond. Subsequent Part integration cannot mutate either footprint silently. **No GitHub push, PR, main promotion, Cloudflare project creation or deployment** is permitted by this policy or the handoff alone.

## Preflight evidence already available (2026-10-16)

Read-only native Git and GitHub connector inspected `main=1e2f2ba...`; canonical and all 13 linked worktrees report clean; Git tree IDs for Books I–III match handoff; GitHub remote `main` independently matches local SHA. No Book IV branch/worktree found. Both spot-checked published prerequisites return HTTP 200 by `curl -I`. Native process query saw no named build task, but the process tool's isolated view **does not establish a host-wide no-build guarantee**, and remote Windows/Desktop Commander devices were offline; recheck before any owner heavy runs.
