# Book IV UX and visual review

Status: IN PROGRESS — NOT ACCEPTED. This checkpoint distinguishes real inspection from authored coverage. No visual snapshot was automatically accepted or rewritten.

## Executed production browser evidence

Production content: d1990b4805d16ff792027d83ae6218a5bf108743. Root mount `/`, served by the local static production server at `http://127.0.0.1:4471/`; no Astro development server. Browser-test source signature: `b3859677cf3bbf7aaf9370d0cb67841b2d6212bf28299c512d4794e1d99aebda` (Node24 import-attribute repair after that production build). Chromium153.0.8010.12, Playwright1.63.0, one worker.

The whole-chapter diagnostic reported53 passed,11 failed,one interrupted andone not run, exit130. The lead stopped it on detecting newly competing FluxGeo validation; the human explicitly chose to wait. IV65 was interrupted; IV66 was not run. Raw reports, all failed-run traces and screenshots remain in ignored `validation-results/stabilization-2026-10-25/` and its `root-desktop-chapters-02/` directory.

The suite opens real routes, checks the lesson and five exercise groups, grades the first option with substantive feedback, compares displayed Python bodies to actual files, checks document overflow, captures runtime/console/request/HTTP errors, and runs axe after opening source panels. This is neither exhaustive exercise-option grading nor complete interaction/a11y acceptance. Tests that fail earlier do not establish the later assertions.

## Actual visual inspection

The lead viewed the original1440×900 light screenshots for IV05, IV08, IV20, IV25, IV29, IV36, IV39, IV43 and IV47. These capture the workbench starting state, not the entire long chapter or every mechanism. The numerical summaries and explanatory prose are readable in those views. Select/control labels overlap adjacent cells in IV05/29/36/47; IV20's long title crowds the reset control. These are actual inspection findings, not image hashes treated as visual approval.

| Mount | Desktop1440×900 light | Desktop dark | Tablet820×1180, both themes | Mobile390×844 touch/DPR2, both themes |
| --- | --- | --- | --- | --- |
| Root | Partial automated run; nine screenshots inspected | Not executed | Not executed | Not executed |
| `/neural-networks/` | Not executed | Not executed | Not executed | Not executed |

## Observed failures and reviewed repairs

| Evidence | Root cause | Source correction | Current assurance |
| --- | --- | --- | --- |
| Playwright collection failed before tests | Node24 requires JSON import attributes | Explicit `with { type: 'json' }` on eleven browser-suite imports | Subsequent66-test collection and partial run succeeded |
| IV17 axe aria-prohibited-attr | Labelled SVG endpoint circles lacked a permitted role | Explicit image roles; equivalent labelled numeric controls and drag behavior retained | Source-reviewed; runtime pending |
| IV26/44 axe scrollable-region-focusable | Overflowing displayed prose equations were not focusable in Safari | Rehype transform adds tabindex0 to actual `.katex-display` nodes, preserving MathML and equations | Tiny direct transform self-check passed; unit/browser pending |
| IV48/49 axe landmark-unique | Outer cache section and its inner scrolling region shared a landmark name | Outer section becomes a named group; table region/caption/labels retained for IV48/49/50 | Independent source review; runtime pending |
| IV33 source display assertion | Imported helper order differed from the correct displayed panel order | Import declaration order aligned to existing panels; source bodies unchanged | Source-reviewed; runtime pending |
| IV50/53 document overflow | Wide prose tables lacked local containment | Four/eight named focusable table-scroll wrappers | Independent source review; runtime pending |
| IV54/55/56 axe empty-table-header | Math-only headers lacked discernible ordinary text for axe | Descriptive feature/weight/shortfall/update names alongside unchanged mathematics | Independent source review; runtime pending |
| IV55/56 axe color-contrast | Default highlighted shell comments measured3.04:1 | Installed GitHub dark high contrast theme selected for highlighted code | Source-reviewed; contrast and visual retest pending |
| Inspected control/title overlap | Intrinsic select/grid widths and title flex sizing | Shrinkable wrapping labels, contained selects/inputs, reserved reset-button width | Independent source review; all-chapter containment regressions authored, runtime pending |

The new browser checks also require keyboard-focusable displayed equations and reject header/reset intersections. The visible-label check does not cover controls hidden in closed disclosures. Shared styling affects IV08/25 and later chapters; their full keyboard/edit/reset/trace regressions must be rerun after rebuilding.

## Remaining UX acceptance

Execute every authored browser suite against both new production mounts in all six projects. Inspect the changed high-contrast code treatment and representative mathematical diagrams, tables, traces and invalid states at every reference viewport/theme. Verify all exercise answers, resets/replay, native keyboard focus, reduced motion, actual touch drag/cancellation, numeric drafts, disclosure/source visibility and announcements. The authored IV64 timing-cancellation case may skip when RUNNING is missed; a skip cannot establish actual cancellation coverage. No screen-reader or accessibility-tree acceptance is claimed yet.

The complete root/subpath service-worker lifecycle harness is prepared but unexecuted: failed installation/retry, actual-edition update and waiting clients, cache cleanup, full asset-body hashes, offline unvisited navigation and interactions,404 fallback and subpath isolation. Offline and bundle/DOM usability acceptance remain outstanding. No paid API, credentials or model download is part of the authored learning application; actual offline independence still requires execution.

Review method included the current Web Interface Guidelines at https://raw.githubusercontent.com/vercel-labs/web-interface-guidelines/main/command.md. Those guidelines supplement the book's mathematical, accessibility and production contracts; source review does not replace browser evidence.
