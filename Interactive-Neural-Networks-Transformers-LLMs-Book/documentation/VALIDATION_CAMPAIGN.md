# Book IV stabilization campaign — 2026-10-25

Status: IN PROGRESS — NOT ACCEPTED. No push, merge, PR, deployment, licensing change or publication authorized.

## Authorization and environment

The human explicitly lifted the resource hold while FluxGeo M4/M5 are paused, overriding the prior completion prerequisite for this campaign. Host-wide initial inspection found no competing build/test process. Expensive Linux execution uses `/tmp/interactive-books-heavy-gate.lock`; another host requires separate coordination.

Sole locked development worktree and feature branch retained. Initial clean HEAD: `df77440bc6ee8e2957dbcbfe3b2e6cd1b2e79acf`. Canonical main: `1e2f2ba48b86a12033e1c16e2cb8bb2c4b2c46ae`.

Node 24.18.0; npm 11.16.0; Python 3.12.3; NumPy 2.5.3. Direct dependency versions match package.json. Packages remain linked read-only to the preinstalled Book II installation under `/work/interactive-books/`. No Book IV lockfile exists; donor lockfile SHA256 `a21342029b09fa7b03e0e793a58886255c0e792e633dc7d54738821bea3808f0`. Book IV `.astro`, `.vite` and `.vite-temp` cache links were localized before execution. Existing donor Python is invoked through `/tmp/book-iv-python/bin/python3`, which adds `-B` to prevent dependency bytecode writes. Optional PyTorch is not enabled.

## Executed evidence

Complete raw logs, command arguments, per-command source signatures, timestamps and exit codes are ignored under `validation-results/stabilization-2026-10-25/`.

| Gate | Tested source | Actual result |
| --- | --- | --- |
| Initial root build | df77440 | Exit 1: IV36 exercise string apostrophe. Failed log preserved. |
| TS/TSX syntax scan after repairs | working tree before 76d1665 | 527 files, zero syntax errors; not typechecking. |
| Root production build | 76d16659b45cc4400aa2f940748347a628cdc2b9 | Exit 0; 70 pages including all 66 chapters. Before/after signature `2351c3cb9f1a4cce2913ff0941bf8d33aca29514760b87950a862f8636134bb0`. |
| Foundation/protected-reference checks | 76d1665 | Exit 0; 185 passed, zero failed/skipped, 13 files; JSON report preserved. |
| Actual milestone attempt 01 | 76d1665 | Lead interrupted; child exit -15, wrapper exit 241. No completed full-unit result. IV64 profiler retained duplicate code events, reaching 1,529,348 KiB RSS at 251 seconds; synchronous child exceeded authored 300,000ms testcase budget. Raw interruption record preserved. |
| Direct Python IV66 Unicode probe | 76d1665 plus disjoint assurance edits | Explicit valid UTF-16 pair incorrectly gave INVALID_INPUT, equivalent scalar gave UNSUPPORTED_SIZE. Independent verdict blocked separately by same-named scalar defaults collision in cold source guard. |

Initial protected Book I/II/III trees matched respectively `96aaf3a70b3d21c2f736c20509af20426c01a22f`, `0e1121b8121dfac9d41af8df45573d07ca15e87a`, `281faaf802e22ed5d9a90427547de21367fa1d32`; baseline-to-feature protected diff empty. Final recheck remains required.

## Reviews and corrections

Independent IV08/IV25 source review found no production mathematical defect; V5 tiny-probability/tiny-output/underflow coverage and protected footprints require expansion. Independent IV66 review identified direct Unicode compatibility and an exact 510-frame worksheet. Manual bounds and source reviews are not runtime acceptance.

Two syntax repairs committed as `76d1665`. Current further repairs address bounded membership profiling, source-file-specific authority defaults, local IV66 surrogate-pair adaptation, exact 510/512-frame regressions and reference assurance gaps. Targeted execution/review/commit are pending. No tolerance or trace cap was enlarged. Only lead dispatches; no nested delegation. Lead retains integration and acceptance authority.

## Remaining acceptance

Finish V0–V5 and all five actual milestone gates on clean committed source. Test root and subpath production mounts across all six viewport/theme projects; capture browser errors/failed requests and inspect screenshots. Add chapter accessibility/live-announcement evidence, real touch drag/cancel and timing-cancellation evidence. Exercise complete offline caching, unvisited chapters, failed installation/retry, edition updates/old-client continuity, cleanup, 404 behavior and root/subpath isolation. V4 optional framework evidence remains separately scoped.

Root bundle 28 MB and capstone HTML 2.1 MB are measured sizes, not performance approval. Full browser, visual, accessibility, offline and subpath gates remain unrun. Final validation, mathematical, UX/visual and release-readiness reports remain pending. Governing instructions were not rewritten; the current-session human authorization is recorded here.

Independent output-count reconciliation is documented in parts/p15/H_OUTPUT_COUNT_CORRECTION.md:1309 default/2106 ceiling, with all original traces/copies retained. Focused repaired cold-loader/direct-Unicode run passed3 tests (1 unrelated test filtered); prior targeted run passed36/39, including all30 IV25/26 parity cases and exact510/512-frame behavior. Astro strict check returned70errors/23hints; bounded typing repairs are underway.

Further executed diagnostics: strict Astro/MDX check passed547 files with0errors/0warnings/23hints. All Part-owned model/fixture/exercise diagnostics ran1713 tests across113 files:1709passed,4failed,0skipped. Verbose reproduction confirmed two default5000ms sweep timeouts. The same complete sweeps are now separately bounded test cases, without increasing deadlines; the VALUE-role mask-zero assertion and cancellation explanation were corrected from their source contracts. Targeted rerun:283/283passed across4files. The full capstone parity attempt was deliberately interrupted at26m42s without any completed count; raw exit-15 evidence is retained. Independent local architecture ruling retains current per-float guard scheduling; narrower compilation reuse remains unresolved. No complete milestone, browser or final acceptance claim follows.
