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


## Stabilization checkpoint before the next campaign

Reviewed repairs committed in d1990b4805d16ff792027d83ae6218a5bf108743 include the IV66 direct-Python Unicode adapter, cold default-certificate fix, omitted tokenizer-alias count correction (1309 default /2106 ceiling outputs), strict TypeScript repairs, and bounded IV64 profile membership. The original512 trace cap is retained; actual source tests exercised510 retained frames,512 with two existing seed frames, and overflow with three seeds.

Executed diagnostics after earlier repairs: Part models1713 cases in113 files,1709 passed/four failed; targeted corrections283 cases in four files all passed. Repaired Astro/MDX check:547 files,zero errors/zero warnings/23 hints. These overlapping diagnostic counts must not be summed or promoted to a full-suite result. The full Part suite was not rerun after case partitioning.

Both production mounts built successfully at clean d1990b4: root70 pages and subpath70 pages. Both source signatures were76620301d575f11bf6abea76f5b1ffd1ac9a889a91ab3911dcd1a55e6c2ace10. ActualGET requests independently confirmed40 unique rendered Book II/III prerequisite URLs returned200 HTML; raw final URLs/hashes are local evidence.

Initial Playwright collection failed on missing Node24 JSON import attributes. After syntax correction, actual root desktop-light whole-chapter diagnostics completed53 passes and11 failures before the lead interrupted for a newly competing FluxGeo campaign; IV65 was interrupted and IV66 did not run. Exit130 and every failure remain recorded. Nine real1440x900 light screenshots (IV05,08,20,25,29,36,39,43,47) were directly inspected. No tablet/mobile/dark/subpath visual acceptance is claimed.

Source-only repairs now address endpoint ARIA roles; focusable displayed equations; duplicate cache landmarks; wide prose table containment; descriptive mathematical column headings; shell-comment contrast; and control/heading overlap. Existing Python source display order in IV33 was correct semantically; import order now matches its declared DOM panel order. New assertions retain all former checks and add default-state axe, errors/requests, control containment, equation focus and title/reset separation. The independent UI reviewer approved the bounded source changes; runtime checks remain pending.

The competing FluxGeo harness was followed by a compiler build and another harness. The human explicitly instructed waiting; Book IV stopped heavy work. Repeated later process snapshots showed those jobs ended, and their log contained a completed Summary. Heavy Book IV execution may resume conservatively under the shared lock after the source freeze. The Linux lock alone never establishes coordination with an independent Windows build.

IV66 guard scheduling remains unchanged under the independent local architecture ruling. Standard LRU compilation caching was rejected. Test matrices are partitioned without dropping assertions or increasing budgets. Large indivisible hook runtime remains an open validation-infrastructure risk.


## Explicit continued execution clearance

After another independent FluxGeo web build appeared, the human explicitly confirmed “FluxGeo is finished—resume Book IV” and then “it could have another builds no issues, keep going with your validation.” This supersedes the intervening wait instruction for competing builds. Continue with conservative Book IV concurrency and serialize Book IV heavy operations using the shared gate; do not infer that all other software is idle.

At bd80230375221d9ebdf2be9c2e549184afe525a6, focused reference/accessibility regressions passed66 cases in five files. Typechecking passed549 files with zero errors/zero warnings/23 hints. Root/subpath production each built70 pages,251 output files, respectively28045888/28073376 bytes. Their source signature wasb125b46bef15d906bc78366d0ac5211b03fcaa71ab5c967d0b881cb18229fec6.

The next root six-project whole-chapter sweep stopped after64 desktop-light passes and one IV65 axe failure (four math-only headers);331 cases did not run. All11 earlier failures were past the corresponding assertions. The test report is complete, but the outer execution returned143 and its gate JSON was not finalized; the cause is unknown. Preserve `root-all-chapters-bd80230-termination.json`; do not invent the child exit code or credit a complete campaign. IV65 now adds ordinary descriptive header text without changing equations or numeric records.

The source-reviewed interaction patch uses trusted native CDP touch gestures in configured mobile IV17 cases, retaining atomic updates, pointer capture, cancellation and coordinate bounds. IV64 cancellation observation is armed before the actual measure click, watches genuine rendered RUNNING and button wiring, then uses the real cancel control. No clock, scheduler, workload, timeout, numerical expectation or production model is replaced. These changes await runtime validation.


## Interaction and failure-localization follow-up

The first real-pointer browser case at50b4547 failed its30000ms watchdog because the vector plane's accessible name concatenated its title and long description. The correct ARIA binding now uses the title as `aria-labelledby` and the description as `aria-describedby`; no geometry or numerical expectation changes. Nine remaining targeted cases did not run. Isolating the command with the standard `setsid --wait` retained the actual exit1 and completed gate metadata, unlike the prior unexplained outer termination.

Vitest now stops after its first failed test (`bail:1`) to localize repairs and avoid continuing expensive validation after a gate is already failed. This is a resource/execution policy: a green full-suite run still requires every registered case to complete; stopped/unrun cases never count as passes. No assertion, case, timeout, mathematical tolerance or independent guard is removed or relaxed. The actual milestone runner is unchanged.


The next IV17 pointer case reached the real SVG but coordinates stayed at[1,0]. A bounded browser probe recorded the exact native hit: B's decorative projection path `M 1 0 V -1 H 0` painted over A's endpoint, preventing its pointerdown handler and capture. The geometry correction makes the SVG decoration layer ignore pointer hits while explicitly enabling both enlarged and visible handle circles. Projection/math state and coordinate clamping are unchanged. The diagnostic's normal exit is not an interaction acceptance pass; its raw hit/event observations are retained separately.


## Offline execution and second milestone diagnosis

At b594027, ten targeted production browser cases passed on desktop-light/mobile-light: native mouse and trusted CDP touch drag/cancellation, actual rendered RUNNING cancellation, and IV65/66 chapter/source/a11y checks. Their ten retained traces contain2634 network records and zero captured page/console/HTTP/request failures.

The complete root/subpath offline lifecycle passed in15 seconds after two harness repairs. The first async `waitForFunction` predicate treated a Promise as its truthy polling result; the installed Playwright source and worker probe demonstrated reload during INSTALLING. The second ready check initially accepted an ancestor root registration for the subpath. The final helper polls resolved exact registration scope, activated state and exact controller script. Application service-worker code was unchanged. Both failed attempts, real traces and three harness versions are retained locally. Final harness SHA256 aa6dbcdd888dd9166317b99ef11e1b4ec41a26ce80fe9a75493520bb8984aa42. Actual249-asset caches were body-hash checked for root/subpath; failed first install/retry, failed update survival, genuine A-to-B waiting/old-client continuity, cleanup/isolation, online404, offline unvisited navigation/edit/reset/grading/six source panels/fallback all completed.

Actual milestone02 exited1 at the first unit file after177 seconds; it did not reach the four later gates. Its first thirteen-packet test reached a wrong-preset negative after prior positive/hook work, then expected AssertionError where the contract's pinned bit_exact edge correctly raised exact owned Fault(INVALID_WITNESS, 'record.B: integer value differs.'). Independent Extra High review traced F_OWNER_DERIVATION, F_MATH_REVIEW and the declared bit_exact contract: root preset mismatch must retain Fault; helper selector/row mismatches retain AssertionError. The test now pins exact class/code/reason. No oracle exception conversion or mathematical relaxation was made.

A separate Vitest onTaskUpdate RPC timeout resulted from long synchronous Node subprocess calls. New asynchronous execFile helpers retain -E, exact input/output, real status/signal/error and32MiB bounds, with per-test cleanup limited to their own still-live child. The existing synchronous API is unchanged. The two long F assurance files now await every direct/transitive launch serially; assertions, ordinary original-wire admission, actual aggregates, source/native guards and existing deadlines remain. Four real transport regressions passed; strict checking passed550 files with zero errors/zero warnings/23 hints before this documentation-only addition. Full rerun remains required.


## Third milestone and serial async harness review

Milestone03 at e5627f72f7a030433ce1f4ebced1e2b5a0452c25, signature8725e117785e86f934ea8fd2e1fd83cc8a98d8d1177994dc5ff46c01ecfb334d, exited1 at the first F test's unchanged300000ms deadline. Later tests/gates did not run. The earlier RPC error did not recur; its own Python child was terminated and verified gone. Failed logs remain intact. The negative helper substitution maps now put the deliberately mismatched helper first; all thirteen required labels and eight negative probes remain, and the positive campaign order is unchanged. The authority explicitly requires the label set, then checks entries in supplied order. This avoids rerunning valid positive prefixes before an intended rejection without changing oracle behavior, guards or budgets. Runtime effect remains to be measured.

A bounded independent implementation reviewer migrated only the three H assurance files to serial async/await. All22 parity vectors, ten original-record adversarial packets, assertions, native/source guard calls and deadlines remain. The adversarial child watchdog remains600000ms. Lead review checked every changed caller; the shared helper now carries that optional existing timeout and preserves actual timeout failure. Five real transport regressions passed, including explicit child termination/watchdog and raw stdin/stdout/error/status; strict checking passed550 files with zero errors, zero warnings and23 hints. These targeted checks do not establish complete-book acceptance.

The real offline lifecycle trace was inspected:1913 network records;411 recorded findings comprise397 aborted requests from intentionally failed transactional cache installation/update, five disconnected network attempts during offline probes, three deliberate503 capstone responses, four recorded404 responses and two console messages for the two deliberate missing-route navigations. No page exception was recorded. Successful retry and exact249-body cache inventories are independently retained in offline-acceptance.json; these deliberate fault events are not silently discarded.


## Fourth milestone, graph repair and accessibility completion

Milestone04 at6e0c0ab1589a875da21eb5ef64e802d7271139df, signature19d98e8a6d76cc6afa9bf938e5588a74e63fe890f53bc7fc04c710d8dc850aa4, exited1 after481.67s: five F tests passed before one terminal-graph failure; all later files/gates did not run. The Node/canonical thirteen-packet tests completed in200.716s/218.506s with their unchanged300s budgets. The exact graph expectation already included word/rn/bit_exact, but its project-name filter omitted those imported project primitives. Restoring those three names, rather than deleting expected edges, passed the focused declaration/graph case. Four previously unrun F tail cases then passed, including hostile loaders141.193s. The final actual aggregate exposed a missing explicit deadline: async execution correctly enforced the implicit5000ms default. It now has the same bounded300000ms allowance as neighboring complete-contract cases; unchanged full aggregate and optimized refusal passed in26.919s. This is an explicitly recorded timing-harness correction, not a numerical tolerance change. These separate diagnostics are not a combined full-suite pass.

Three targeted H boundary cases passed with their ORIGINAL deadlines: exact six/seven-file identities0.713s, strict CLI/fault identity3.031s, and real indexed NumPy/capture/native/strict39 evidence127.856s. Thirteen other cases were intentionally filtered, not passed.

An independent read-only browser coverage audit and a separate bounded implementation reviewer supplied the shared live-context correction and nine authored regressions. The numeric LessonLab dedicated polite message now includes the same first four complete result fields already displayed, followed by the full prior selected-frame label/explanation/all outputs. IV01 target-only y5-to1 changes loss4.5-to0.5 while its first frame remains the same; its dedicated announcement must carry current result context. The exact IV50 shared-message assertion is updated, preserving its full suffix. Six default five-question correct/wrong/edit/seek/reset lifecycles plus native IV08 numeric focus/recovery, real PythonSource keyboard traversal/scrolling and downstream-only announcement checks remain runtime-unvalidated. Protected references' footprints record shared-rendering impact and pending regressions. No numerical model, canonical Python, oracle, bound, tolerance or trace contract changes.


## Production keyboard and protected-reference browser follow-up

At2fe676f959af17c1667d3efe47ee08806efa311e, strict checking passed551 files, zero errors/warnings and23 hints. Root production built70 pages, signaturebfd56fde82d552d6ee2d926f42d1a436a59e7471c055331ed53c36d8ccce6188. All nine new desktop-light keyboard/grading/live cases passed24.2s. Their nine real traces contain2358 network records and zero captured page/console/HTTP/failed-request findings.

The first six-project reference diagnostic passed all eight desktop IV08 cases, then IV25's exact wrapped-select label lookup timed out. The actual DOM retained the correct region and control. A lead misdiagnosis attempted an inapplicable regex edit, which changed no file; its unnecessary identical rerun was stopped with actual wrapper exit-2, eight passed/one interrupted/117 not run, preserved separately. A bounded real Chromium probe then established exact getByLabel count0 versus exact combobox-accessible-name count1: raw label text included nested option text. All33 PartV inspector lookup call sites now target exact accessible combobox names. The weighted live-message assertion also targets its actual dedicated paragraph, retaining the nested output's legitimate implicit status role. No UI or math change was needed.

The next diagnostic passed eleven cases before the combined33-control sweep exhausted30000ms after625 browser API calls, continuing normal defined-state progress through wk10. Disjoint groups of at most six preserve all33 controls and every original assertion under the unchanged per-case deadline. Another retained diagnostic reached the responsive table focus sweep at its cumulative30000ms default; all coordinate/numerical assertions had completed. That complete table sweep is now a separate case with the same opened tensor-inspector precondition and unchanged deadline. Final IV25 targeted production run passed all20 cases across desktop-light and mobile-dark in2.4min, including every scalar, native selector/clamp, signed/nonsymmetric dependency, six weighted coordinates and all reference-width table checks. This is bounded reference assurance, not all-six-project or whole-book acceptance.

A separate read-only downstream audit found64 matching wrapped-select call sites and one IV36 implicit-status ambiguity across17 P06–P11 test files; P12–P15 and reachable helpers had none. Lead compared every proposed changed line after normalizing only those two locator substitutions: all65 original actions, expected values and assertions remain exact. The reviewed test-only corrections are integrated for the forthcoming authored full browser campaign, runtime pending. All source audit notes, real probe, failed traces and successful targeted logs remain in ignored evidence.


## Fifth milestone and compiler-mode inventory repair

Milestone05 at e18acf31f24a14c64ec628e865d0901b69923289, signature5e70d586fc87c1c0052e14886b74e5287c305664187446f8feab84343dd03a02, exited1 after688.35s. The complete eleven-test F independent assurance file passed681.771s for the first time; the next E canonical file passed two then failed a direct-edge filter. Its signed expected graph required imported quantization_trace, but the filter omitted that imported project name. Restoring the filter entry passed the graph case without changing its expected edges or production implementation.

The complete E diagnostic then passed three cases and failed the normal-versus-optimized code-family inventory, also reproducing the synchronous onTaskUpdate RPC error. CPython3.12 removes nested code after the unconditional immediate refusal under-O/-OO. Tiny real compiler/refusal checks and actual-source compile-only checks establish17/15 named normal codes in entry/helper, versus six roots each under optimized modes. A separate Extra High review approved retaining the full hardcoded normal inventory while requiring exact source-compiled family AND code equality at the current optimizer level, with optimized names constrained to the declared normal inventory. All immediate guards, arities, source/globals identity, no-implicit-check profiling and actual aggregate assertions remain. Production code and comparator guard A are unchanged.

A separate bounded transport migration converted the E file's forty direct/transitive helper calls to serial await using the existing async API; all eleven test bodies, once-captured original-wire admission, deadlines and assertions remain. Lead-reviewed integration passed all eleven E canonical assurance cases in137.865s, signature302bf1129e811f855d20e0b74add9f8fdff3876e8a66f81e8b07522733274a2d. No unhandled RPC error recurred. Independent review and both real compiler proof sources/results are retained locally. These bounded passes do not establish complete command-gate acceptance.

Standalone authored IV08 Fraction and IV25 Decimal authorities both exited0 on the unchanged pending E-transport source signaturecb630f93c4e0b3e8b7aef245e13c2d51312c5118341bb9d741bff0022cedf289. They independently execute their hand-fixture/polynomial/local-factor and weighted-ratio/masking/dependency assertions. The complete66-entry oracle campaign remains required.

To avoid repeatedly paying already successful eleven-minute and two-minute diagnostic prefixes while localizing new failures, temporary unit diagnostics may explicitly exclude those two completed files. Such commands are scoped diagnostics only. The final actual validate:milestone invocation must still execute every unit file and all five gates on one unchanged committed source; no exclusion is adopted into the runner/configuration and no full acceptance is credited to diagnostics.


## Remaining unit diagnosis and IV61 provider/compiler repair

Scoped remaining-unit-diagnostic01 at0799e2e6b5b26941e858b4c7c9c8c15bf69fcdc3 excluded only the completed F-independent/E-canonical files. It exited1 with eight C-independent passes, one failure and one unhandled RPC error; remaining194-file scope was not completed. The failed metadata assertion expected pure _pydecimal.__name__ to equal its import key; actual CPython3.12 deliberately reports cosmetic name decimal, spec _pydecimal and file /usr/lib/python3.12/_pydecimal.py. Exact provider object/spec/file and integer-isqrt identities now establish the intended independence at both C occurrences and the identical B assertion; the native C decimal provider is not accepted merely by a cosmetic name.

C's bounded transport migration preserves serial whole admission, both existing64MiB custom buffers and all child/test deadlines, including120000ms defaults. The shared async helper's optional fifth maxBuffer argument preserves those existing caps; six actual transport regressions passed, including a real overflow at a16-byte custom cap. C then passed its first ten cases without the prior RPC error before exposing the same impossible optimized nested-code inventory expectation as E. A second Extra High review approved exact source-mode family/code correspondence while retaining every full normal AST name/class/arity/source guard and all compiler-retained runtime objects.

The affected C inventory/actual-aggregate/optimized-refusal cases passed3/3 after that reviewed correction (signature1654c41d1505988579dc7d58966626d979f64cc019292ba11ee0cbdceb3ce20b). Separately, the two previously unrun native-reference/separate canonical capture cases passed2/2 in80.14s (signature7b0b6e495234e75f3199e0e03ff9c6f80c9ae04c3ec418d1a04e217d0096caa9); eleven filtered cases are not passes in that run. These complementary diagnostics do not constitute one complete C suite or full command-gate campaign. No production or oracle source, numerical expectation, native CAP4 bound, trace cap, guard A or tolerance changed.

A read-only audit identifies other long synchronous assurance callers and the beforeAll/onTestFinished lifecycle constraint. Bounded test-only migration proposals are being reviewed; no deadlines or checks may be silently relaxed. Every final actual milestone gate remains required.


## Serial assurance transport integration and complete D/E diagnostic

The deg-async-assurance run at HEAD0799e2e6b5b26941e858b4c7c9c8c15bf69fcdc3, unchanged signature6ffe01db42b3062270fe49e19c78a53545fc4e7941ef3c38f2bab4930f78eec2, exited1 after1183.73s: complete D-independent18/18 and E-independent10/10 passed; G-adversarial first exhaustive actual-root check was killed by its existing600000ms child deadline. The remaining six G cases were not run. Overall28passed/1failed of35 authored cases; this is not a three-suite pass. No mathematical assertion was reported before timeout. Actual process memory sampled around40MiB; exhaustive runtime remains unresolved. Preserve the complete log, real SIGTERM/killed result and JSON under the timestamped18:13:40 gate. Independent budget/workload review is pending; no deadline or numerical tolerance has been changed.

Seven bounded async proposals were reviewed and integrated across eleven additional assurance files: B-independent; A/B/C/D/F-canonical; E-public/parity; F/G-public; G-parity. They reuse existing shared asynchronous child transport and preserve serial capture/admission/mutation order, capture-once caches, hostile-cwd lifetime, every inline Python block, subprocess arguments and existing deadlines/buffers. A separate lead TypeScript-AST comparison confirmed unchanged raw Python templates, test titles/budgets and child argument lists for all eleven targets. B's exact pure Decimal provider identity repair is retained. Runtime and strict integration checks remain pending, including implicit5000ms budgets exposed by responsive worker timers. No production/oracle source, mathematical expectation, native guard, trace cap or tolerance changed in this integration.

Lightweight current browser enumeration completed:3828 authored cases across70files and six viewport/theme projects. Enumeration is not execution. Additional actual mobile-dark IV25 trace frames were visually inspected and recorded in ignored manual-mobile-dark-review.json; this is a bounded root-edition sample, not full visual acceptance.


## Measured B workload and fixture/compiler integration

Strict integration at signature2b1108e9a0ca6987faf5a36d2258285c5451c7ae616f76be4dc43979735bf2e5 passed551files,0errors,0warnings,23hints. AB-budget-diagnostic01 then exited1 after two B-independent passes and the exhaustive metadata test hit its implicit5000ms ceiling. A separately recorded CLI600000ms diagnostic completed that complete test in292054ms, preserving all hooks/assertions, then failed the following profiled closure at600000ms (three passes/one failure; other cases unrun). This diagnostic override is not a final gate pass. Based on observed292s full execution, only the exhaustive metadata case now has an explicit600000ms execution budget; numerical tolerances and all mathematical checks remain unchanged. Closure runtime remains unresolved.

Bounded independent review retained per-call resolved-path rejection and all original observer predicates, precomputed two immutable reference code families, and changed append-only seen events to a bounded set because only membership is queried. No production certificate or comparator cache is introduced. Runtime benefit remains unmeasured.

A fixture-safe cleanup registrar proposal was reviewed and integrated: normal tests keep onTestFinished; beforeAll explicitly uses a collection-registered afterAll owner, refuses late child registration after teardown, and awaits owned children. Cleanup requests SIGTERM, escalates after250ms and surfaces failure if actual close is absent after1000ms. All execution watchdogs/buffers, fixture120000ms and existing test budgets are preserved; the cancellation bound is not a mathematical/performance acceptance threshold. Three new actual-child transport regressions cover hook registration, owner rejection and SIGTERM resistance; runtime and setup-failure/timeout checks remain pending.

Actual compile-only CPython3.12 evidence, with exact source hashes and no project import/eval, confirmed optimized nested-code omissions in C/D/F declaring sources. Three bounded canonical inventory repairs were prepared to bind complete actual loaded families to exact same-mode compiled source, retaining full hardcoded normal inventories, methods/arities/variadic rules and actual retained immediate-refusal probes. No normal source guard or ordinary numerical behavior is removed. Targeted normal/optimized execution remains pending.


The integrated hook/compiler source at signaturef4ab5084627c7abeef71009d5dfc77417d93e72f3204c493e2698608d1553a35 passed all9actual child-transport regressions (including genuine SIGTERM resistance ->SIGKILL) and strict551files/0errors/0warnings/23hints. A separate ignored nested-run integration deliberately caused setup assertion failure and500ms setup timeout; both collection-registered afterAll owners terminated/reaped their live children with actualSIGKILL, and the timed-out continuation was denied a new child. The nested suites correctly exited1; the outer diagnostic asserted those expected failures and both real processes absent, then exited0. This is lifecycle cleanup evidence, not two additional book test passes. Harness/fixture hashes and raw nested stdout/stderr/report are preserved under hook-failure-meta/.


The first cdf-mode-a-fixture-targets diagnostic exited1 with A fixture/trace case passed and D optimized inventory failed; C/F were not reached. Lead integration error: git apply returned0 while silently skipping the three diff--git hunks whose paths were Book-relative. The separate A plain unified patch had applied and its9-regression/strict/setup-failure evidence remains valid. The C/D/F hunks were subsequently applied from the monorepo root with explicit --directory=Interactive-Neural-Networks-Transformers-LLMs-Book; verbose output and independent post-application markers/hashes confirmed all three files actually changed. The failed diagnostic therefore certifies neither C/D/F repair nor a new compiler discrepancy. Preserve it and rerun on the corrected source signature.


CDF-mode-targets02 on signaturebe5b766555872045aa76092a7ae3aa42e35e7152d64be468db9850aa90f97593 completed both C/D optimized retained-hook/ordinary-grading cases successfully, then F's normal AST case failed its serialization-name whitelist. Independent AST inspection located only the missing builtin range in evaluate_systems line911: ['growth','prefill'] + ['append_' + str(j) for j in range(1,D+1)]. This creates labels for already saved append rows; it performs no arithmetic on saved floats or regenerated planner/toy evidence. The smallest correction adds range to that existing shape/index/source-label whitelist, preserving the no-Subscript/no-Attribute and forbidden-mechanism-call checks. Two scoped passes and one failure are not a C/D/F suite pass; F normal/optimized targeted rerun follows.


F-mode-ast-targets03 passed both affected cases on unchanged signature7c8349ba072e2f898c839b015e7bd67bed06e9051f8b618468132596fb70d788: complete normal AST/direct edges26.681s and normal/-O hostile-cwd closure/zero implicit actual checks78.391s; six filtered F cases are not passes. C/D's two optimized cases passed in the preceding source-bound run. A's actual beforeAll full admissions and selected numeric-index/proto/collision/large-word case also passed in the earlier bounded diagnostic. These targeted results support the reviewed infrastructure/compiler corrections, not full C/D/F/A suites or whole-book acceptance. Complete B closure runtime, remaining unit files, all66 oracles and final five gates remain outstanding.


## Complete oracle diagnostic and IV65 saved-certificate probe repair

The first complete authored66-entry oracle invocation at clean43a737a86bf6eb44420dac058f5102ef6fc36a68/signatured17cb8ec2dd45407c2043ba956a7802e9c40977eee108afa87a6054a972713be exited1 in39.3s. Verified manifest order is exactlyIV01..66: IV01..64 completed with real exit0, IV65 self-check raised IndexError in check_cache_contract, andIV66 was not executed. Saved compact command inventory includes each source hash and actual argv; full failed output remains intact.

Root cause: certificates contain four-field class records and seven-field function records. The authored negative probe indexed declarations[0] as a function; it is a class in this execution. An independently approved self-check-only repair selects the first actual class and function, asserts their schema lengths, preserves declaration order, and corrupts class bases/MRO plus every original function code/default/kwdefault/closure/globals field separately. The function code probe retains the real check_cache_contract.__code__ sentinel. Exact ImportError rejection is required for every altered certificate; source-bytes, saved alias, None-incumbent and live validator checks remain. No _declarations/_identity/ordinary grading, mathematical expectation, native bound or trace cap changed.

A separate default-budget A/B-canonical diagnostic passed A's strict CLI and complete actual root/helper admission, then A's hostile-cwd/real dispatch test hit its implicit5000ms budget; B was not reached. Its raw8.41s result is preserved. Full workload measurement and any scoped execution-budget decision remain pending; no global timeout policy is adopted.


The repaired IV65 actual CLI --self-check exited0 in5.24s at unchanged signature9bfd160c38dd7589b8cbb169630d78907a5261c7802120b5f41c659a9e9530cb, completing both certificate schemas and all original explicit source checks. This is a targeted regression; the complete66-entry oracle campaign must be rerun on the committed repair before claiming that gate complete.
