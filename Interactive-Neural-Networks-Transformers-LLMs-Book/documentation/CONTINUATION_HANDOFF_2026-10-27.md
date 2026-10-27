# Book IV continuation handoff — shutdown checkpoint, 2026-10-27

**PAUSED AT HUMAN REQUEST. NOT ACCEPTED.** The human requested a shutdown checkpoint and a handoff for a new session. No Book IV validation job or production server remains running. All subagents are closed. The heavy-work lock was verified free. Resume when the human starts the continuation; do not start an automation.

## Start here

Sole locked worktree:
`/media/mario-geometry/WD_SN7100_NVMe/coding-projects/interactive-books-worktrees/book-iv-development`

Book:
`Interactive-Neural-Networks-Transformers-LLMs-Book`

Branch: `feature/book-iv-implementation`. Reverify HEAD/status; this handoff is included in a new local checkpoint commit. Prior HEAD was `9248668e1f85f59f124da2dab5432148077cbf58`. The final checkpoint SHA is recorded in the final chat response and ignored `validation-results/stabilization-2026-10-25/SHUTDOWN_CHECKPOINT.json`. Do not assume the prior SHA is still HEAD.

Read this handoff, `VALIDATION_CAMPAIGN.md`, `ARCHITECTURE_DECISIONS.md`, `VALIDATION_CHECKPOINT_2026-10-27.json`, and the original mandatory handoff/ledger/risks/numerical/authoring/master-plan documents and validation/build/source-state/oracle scripts. Original source-completion reports contain historical UNRUN wording; they do not supersede the dated executed evidence here. Final mathematical/UX/release reports are still partial and must be completed later.

The objective remains full stabilization and independent acceptance of all 66 interactive chapters/330 exercises, including the actual five-command runner and both production browser editions. **Do not end at a green build or selected tests.**

## Authorization and boundaries

The human explicitly lifted the FluxGeo hold, later confirmed resumption, and most recently allowed other builds alongside Book IV. Do not ask again whether M4/M5 have completed. Serialize expensive Book IV work with `/tmp/interactive-books-heavy-gate.lock`, initially one browser/unit worker and BLAS1. Maximum four lead-dispatched subagents globally; no nested delegation. Use TMP-only candidates with explicit file ownership while a gate freezes source.

No push, main merge, PR, deployment, licensing change or publication. No new clones/worktrees. Books I–III, their dependencies/configuration/evidence/builds/licenses remain protected. Canonical main remains `1e2f2ba48b86a12033e1c16e2cb8bb2c4b2c46ae`.

Protected tree IDs, checked again at shutdown with no tracked working-file changes:

- I `96aaf3a70b3d21c2f736c20509af20426c01a22f`
- II `0e1121b8121dfac9d41af8df45573d07ca15e87a`
- III `281faaf802e22ed5d9a90427547de21367fa1d32`

Ignored/donor files have not received a complete bytewise audit. Final integrity must also inspect protected untracked/physical files. Do not edit AGENTS or the original governance handoff to relax rules; earlier automatic approval review rejected governance edits. Record progress in campaign/checkpoint/continuation documents instead.

## Environment and reboot recovery

Observed Node24.18.0, npm11.16.0, Python3.12.3, NumPy2.5.3; reverify after reboot. Book-local node_modules packages link to the preinstalled Book II installation under `/work/interactive-books/Interactive-Mathematical-Foundations-Book/node_modules`. `.astro`, `.vite`, `.vite-temp` writes were localized. Do not delete/reinstall donor packages. Donor lock SHA256: `a21342029b09fa7b03e0e793a58886255c0e792e633dc7d54738821bea3808f0`.

`/tmp` may disappear. Durable copies of runner/server/profilers/visual/offline/build helpers are in ignored `validation-results/stabilization-2026-10-25/harness/`. Independent rulings, patches, staged source proofs and reviews are in `source-reviews-2026-10-27/`. `shutdown-tools-review-manifest.json` hashes those copies. Raw logs, JSON reports, traces and screenshots are on the persistent worktree disk, not only in /tmp.

Recreate the Python wrapper before any Python validation; `-B` protects donor bytecode even with child `-E`:

```sh
cd '/media/mario-geometry/WD_SN7100_NVMe/coding-projects/interactive-books-worktrees/book-iv-development/Interactive-Neural-Networks-Transformers-LLMs-Book'
BOOK_IV_EVIDENCE="$PWD/validation-results/stabilization-2026-10-25"
mkdir -p /tmp/book-iv-python
mkdir -p /tmp/book-iv-python/bin
cat > /tmp/book-iv-python/bin/python3 <<'WRAPPER'
#!/bin/sh
exec /work/interactive-books/Interactive-Mathematical-Foundations-Book/.venv/bin/python3 -B "$@"
WRAPPER
chmod +x /tmp/book-iv-python/bin/python3
cp "$BOOK_IV_EVIDENCE"/harness/book-iv-* /tmp/
export BOOK_PYTHON=/tmp/book-iv-python/bin/python3
export PATH=/tmp/book-iv-python/bin:$PATH
export OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1
```

Verify actual donor paths and tool versions. Optional Torch was not requested/enabled; do not download it.

The harness invocation is:

```sh
"$BOOK_PYTHON" /tmp/book-iv-run-gate.py descriptive-run-name setsid --wait npm test -- TEST_PATH --maxWorkers=1 --minWorkers=1 --reporter=verbose
```

It acquires the heavy lock, records actual exit/log/timestamps/HEAD/branch/source signature/protected trees before and after. **No tracked source, documentation, HEAD or index changes during a gate.** Ignored evidence and TMP writes are allowed. Preserve every failed run. Do not run a second expensive campaign while the lock is held.

## What was just fixed and actually executed

The IV-66 exception-origin repair is applied and independently source-approved after two rejected candidates. Current authority SHA256s:

- `oracle/p15/capstone_authority.py`: `8beb20093e7f0dce9dc5b6a25a1d8837c0cf2bb39c46df44ed6cbe06556492df`
- `oracle/p15/iv66_exact.py`: `1da38f02f2313708955761baf3d7d3e2ae5c1984c802cbeed453443ad59565b1`

Approved patch `1a3cf77ca640ac1c27f539133d59d5b5e6596c5c929738a01d4ee98ee4f979df`; final source review `book-iv-h-fault-independent-review-v3.md`. Original two real CLI replay reds were reproduced before correction; later independent counterexamples were source-derived, not all reproduced against old code.

The selected architecture is invocation-local observations, authentic successful guard issuers, ORIGINAL invocation boundary, exact code/globals and call-site edges/traceback adjacency. Standalone `witness_rejection/1` is a compatibility bool, never suppression authority. Native exception descriptors avoid hostile attribute/formatting dispatch. Native-authenticated compiler proof happens before live checks. Both definition and dispatch provenance retain the exact code object that actually passed comparison, not later audited rereads. All original guard/numerical/native/WORD checks remain.

Actual results:

- `h-original-replay-and-hostile-runtime`, 03:35:33–03:35:46 UTC: **4/4 PASS**, original two replay cases plus unknown/subtype/resource hostile-access cases, normal/-O. Signature `ca2f61bc9d4c3c4ce5b85a95acb244564f0c2e8f3d97d7e50bd338feebfb6bd1`.
- `h-provenance-and-memo-runtime`: **all18 compiler-reuse cases passed**, but combined command FAILED at the first new provenance test. Its trace observer omitted `return capture`, so it observed zero exceptions. A diagnostic confirmed original error propagation/classifierFalse, rather than a production regression. Three test-only trace callbacks were corrected; assertions were not weakened.
- `h-provenance-runtime-after-tracer-fix`, 03:39:14–04:03:00 UTC: **14/14 PASS**, 1425.05s. Includes genuine stage/codec/factory/native faults, native ID/kind/input/output damage, readonly fault getter/formatter mutation, compiler forgery/ordering, and the audit/code/CERT substitution with SAME escape/empty CLI stdout/restored numerical positive. Both normal/-O. Signature `dbd5ad383b9e711630fe79f82511ea2dfec12eaf80b5b99cb187df65741ba40a`.

These are targeted results, not full H/all-book acceptance. No full strict check has run after the H files were added; run it on resumption. Earlier six-file async integration checked559 files with0errors/0warnings/33hints before these H additions.

## Immediate next task: measured IV-66 layout cost

`h-first500-guard-layout-profile-02`, 04:03:36–04:03:47 UTC, completed its intentional bounded sample and propagated its SAME diagnostic marker. **Not a complete admission.**

- 500 successful real guards; 10.595s; peakRSS49156KiB.
- `_call_sites`: 29607 calls, 7.635s cumulative of10.577 profiled seconds; material hotspot.
- Actual full numerical regression cases took readonlyFields206.941s normal/139.899s optimized; auditedCodeCapture422.642s/291.962s; final positive188.208s/143.955s. These whole-case times are context, not isolated guard timing or invented acceptance limits.
- Profile data: `iv66-first500-guards-profile.{json,txt}` and `.pstats`; script archived in harness. Initial diagnostic loader forgot sys.modules registration and failed before validation; corrected profiler/failed evidence preserved.

**No layout optimization has been implemented or dispatched.** All agents are closed. Independent Extra High ruling `book-iv-h-layout-reuse-ruling.md` permits it in principle now that profiling established the hotspot. A 500-guard profile suffices before implementation; no duplicate four-packet baseline campaign is required. All four full admissions are mandatory AFTER a change.

Next lead should make/delegate a bounded TMP-only candidate and independently review it:

1. Reuse only immutable `_call_sites`/eligible nested-code structural tuples, keyed by exact CodeType OBJECT IDENTITY with strong references, in a fresh self-initialized OWNED invocation-local immutable table.
2. No cache of observations, bindings/classes/globals/frames, source/certificates/verdicts, numerical results or WORDs. No ambient/global/context/ancestor lookup, public seed or cross-root reuse. Fresh compared-code membership, live binding snapshots, fault classes and authentic issuer frames remain mandatory.
3. Every source/path/spec/stdlib/code/default/closure/base/MRO/constant/import/membership/alias and mathematical/native check stays at its current point, including finite -> support -> WORD. Preserve fallback compiler/SAME/native-proof order, original boundary and adjacency/edge checks.
4. Private keyword-only `layouts=None` threading is permitted if old positional arities/default return shapes remain and typed defaults/helpers are inventoried/tested. Forged/copy/GC-visible private arguments cannot mint root authority.
5. Hits may omit repeated pure layout work/allocation/OWNED opcode-probe audit events under the explicit policy-A extension. No synthetic event replay or observational-equivalence claim. Readonly live declaration/binding audit reads stay fresh.
6. Require independent source review and normal/-O hit/miss, distinct-equal-code identity, fresh-root/reentry, GC/forgery, SAME, fresh bindings/default precedence, all existing36 targeted cases, and full default/forced510-frame/67-native actual Node + separately executed canonical packets. Do not raise512 or truncate records.

The prior native compilation optimization is already applied; its immutable root-local C/key/CodeType table and all18 regressions must remain intact.

## Late numerical test infrastructure and expensive checks

Six files `{p13a,p13c,p13d,p14a,p14c,p14d}-python-parity.test.ts` now use the existing serial async transport. Static proof retained149 call sites,47 test declarations,11 raw Python blocks, argument/order/fixtures/assertions. Six-file patch `6cc2fde4…` is archived with exact inverse/AST proof. No shared transport/production/numerical expectation change. Strict559 passed at `98e55318…` before later timeout-only/H additions.

Measured per-case budgets are committed, not global testTimeout changes. Original failures remain:

- IV51 32-record batch14554ms ->60s;99-query unavailable batch10832ms ->30s;133-query mutation batch17726ms ->60s.
- IV53 first whole state28743ms ->120s for32+6 generated whole-state/config instances with the same three-query fanout. Other IV53 batches still have5s defaults and are UNRUN; measure them rather than assume a pass.
- IV54 final two-producer mutation hooks6109ms ->15s. Other30 cases passed the diagnostic; full repaired file still pending.
- IV55 unavailable4827ms ->10s; mutation5716ms ->12s; full endpoint/corruption batch5490ms ->15s.
- IV58 signed-zero83-query batch5181ms ->12s. IV57 original whole file passed in the diagnostic; later async full file still requires execution.

IV55 exhaustive two-producer hook is much larger. Actual Node record299746bytes,228frames/100tensors; at least28003 record mutations before role-zero/V3 attacks. Actual packet SHA `cc181f5191178b2fde79301224291582fb7263fffe8727a725efd3f9d8660b31`. A20-minute diagnostic timed out during producer2. Observed child transition under the same serial Vitest worker proves producer1 completed its actual record+V3 hooks in about16minutes; this is partial phase evidence, NOT a passing testcase. Source case now has a bounded1-hour allowance and per-completed-producer timing output; it has NOT been rerun to completion.

Prepared but NOT RUN: `harness/book-iv-iv55-bounded-profile.py` profiles the first500 completed genuine rejections on that actual Node packet. Use it to attribute cost before further optimization. No numeric tolerances/assertions were changed. Do not repeatedly rerun an unchanged insufficient deadline.

## Other completed checkpoints worth preserving

- Full authored P12a **77/77 PASS**, 3186.49s, on615155f/signature `b9a931c9…`; all six original full packet bodies completed, plus final source/alias/CLI checks. Do not rerun separately without a reason; final milestone necessarily reruns it.
- All66 authored oracle entry self-checks passed, strict554 passed, root/subpath production70pages EACH passed at source `407c574e…` before later oracle/test-only changes.
- Native-compiler optimization previously admitted actual Node and serialized canonical default317-frame/36-native and forced510-frame/67-native packets, all four, before the provenance additions. These do not validate current/new-layout full admissions.
- Production visual harness at both mounts x3viewports x2themes:84metrics/96captures/12AXtrees, zero unintended captured errors. Actual16 additional images inspected at this checkpoint, at least one view per12contexts; prior18 original and six header-fix captures also inspected. New manifest `visual-footprint-readability-fix/lead-additional-review-0318.json`. Do not certify uninspected images.
- Actual IV66 mobile table header fix keeps64/65/66 and word headings intact; no mathematics lost. Observed DOM40122default/58424ceiling, sampled peakJSheap167.1MiB, max measured multi-edit/reset batch1260ms; observations, not acceptance thresholds.
- Full real PWA lifecycle passed both mounts:249-body exact caches, failed install/recovery, failed update preserving old edition, two-client activation, root/subpath isolation, offline unseen navigation/interactions/source panels. Reports `offline-acceptance-readability.json` and trace. Deliberate abort/503/404/offline failures are retained/explained separately.
- Approved asynchronous browser transport/admission receipt/source-freeze infrastructure has18 regression passes and strict559. Actual authored67-native mobile-dark scenario passed root45.5s and subpath2.5min before the current provenance changes. Whole browser suites remain pending.

## Remaining acceptance work — substantial

Do not claim the remaining work is merely a build:

- Complete pure model/structural unit files after prior four-failure repairs; initial1713-case run was not subsequently rerun whole.
- Complete the late parity files above. IV56 LoRA has four large actual packet cases; only the first Node/factor0 was previously fully measured/pass (~492s). IV59/P15a has additional helper packets/full file pending. IV65/G has two exhaustive actual packet cases still not completed; earlier six other cases passed. Prior bounded G projection of2.52h is NOT a result. H full parity/public/adversarial/hooks also remain.
- Reverify independent V0–V5/IV08/IV25/IV66 including actual full default/510 records after any optimization. Independent reference math review is archived under source-reviews-2026-10-26; native4ULP/Decimal and smooth-point/exclusion assumptions must stay explicit. Optional Torch remains unrequested.
- Commit reviewed fixes, clean source, run actual `BOOK_IV_VALIDATION_AUTHORIZED=yes npm run validate:milestone` under the heavy gate. Five authored commands: unit/oracles/strict/root/subpath. Preserve exact source/HEAD/log/exit before-after. Passing these is not full acceptance.
- Start static production server (never Astro dev), run ALL authored Playwright cases at both `/` and `/neural-networks/`. Current enumeration3828cases/70files/six viewport-theme projects PER MOUNT is a source count, not an executed result. Validate controls, pointer/touch cancellation, keyboard/focus, speech, grading, errors, overflow, reduced motion and accessibility. Existing all-chapter/error/visual instrumentation and failure traces should be used; no unrequested sweeping70-file rewrite.
- Production static server4471 was stopped. To restart, restore archived helper then run `"$BOOK_PYTHON" /tmp/book-iv-production-server.py "$BOOK_IV_EVIDENCE/production-server-state.json"`; set BOOK_TEST_URL to the actual mount for each browser campaign. Dist editions currently retain prior successful product artifacts; refresh them through final gates.
- Refresh visual/PWA evidence at final source as appropriate, complete independent acceptance/final mathematical/UX/release reports, compact hashes and final clean Git/protected physical integrity. Final deliverable must name exact tested source versus any later report-only commit.

## Evidence and integrity details

All raw evidence is ignored under `validation-results/stabilization-2026-10-25/`. `RECOVERY-2026-10-27.json` is supplementary; this handoff supersedes older active-session notes. `SHUTDOWN_CHECKPOINT.json` records final commit/status/process stop and source signatures after the checkpoint commit.

Last actually tested implementation signature before documentation wrap-up: full source `dbd5ad383b9e711630fe79f82511ea2dfec12eaf80b5b99cb187df65741ba40a`; implementation/tests/config excluding documentation `8e6236ed1b25c729069d081c768eeeaade1e30ffb4f56609df67d050a69a251b` (924files). `shutdown-before-documentation.json` has every file hash. The shutdown commit adds reports after those scoped runs; it is not a claim that a full campaign ran at that new SHA.

Git apply pitfall: Book-relative patches require applying from worktree root with `--directory=Interactive-Neural-Networks-Transformers-LLMs-Book`; monorepo-prefixed patches need no extra directory. Running git apply from Book can silently skip with exit0. Always compare actual applied hashes.

No new source implementation is needed merely to resume the profilers; /tmp helpers are archived. Keep failed logs and rejected09b64ae/2e16b73d source reviews. Do not mistake a bounded profile's exit0 for a full admission, reuse a failed campaign as complete evidence, or enlarge math tolerances to match an implementation.
