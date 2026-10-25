# NOT ACCEPTED — remaining execution required

Independent mathematical acceptance checkpoint, 2026-10-25. **Global mathematical/runtime acceptance is withheld.** This report reviews existing source and saved evidence only. No test, oracle, mathematical program, build, browser, network request or job-control action was performed for this review. Zero nested delegation; this report is the sole edit.

The earlier resource stop is historical. The latest lead resource update says the identified FluxGeo jobs completed and several compact host snapshots were clear; that update is supplied context, not a fresh process inspection by this reviewer. No heavy work has resumed. The current barrier is missing execution on a frozen current source revision, not a permanent environment blocker. The coordinated next step is a clean source commit followed by authorized production/browser diagnostics, with no source writes during an active campaign. This checkpoint does not itself authorize or start that campaign.

## Evidence and revision binding

Read authority: BOOK `AGENTS.md`, `documentation/SOL_ULTRA_MASTER_EXECUTION_ASSIGNMENT.md`, `NUMERICAL_TENSOR_CONTRACT.md`, `IV08_REFERENCE_CONTRACT.md`, `IV25_REFERENCE_CONTRACT.md`, `VALIDATION_AND_EVIDENCE_POLICY.md`, the two `documentation/references/*_SOURCE_FOOTPRINT.json` inventories, and relevant campaign/handoff/source/fixture/oracle records. Historical “UNRUN” labels and original zero-campaign footprint counters are source-stage records; the saved executions below supersede those labels only for their exact executed scopes. They do not freeze either reference.

All run paths below are relative to `validation-results/stabilization-2026-10-25/` (**E**). JSON metadata provides exact command argv, cwd, start/end, exit, and before/after HEAD and source signature; corresponding same-stem `.log` files preserve console output. Runner commands below are abbreviated scopes, not instructions executed by this reviewer.

Full recorded HEAD identities:

- **A:** `76d16659b45cc4400aa2f940748347a628cdc2b9` — foundation and subsequent diagnostic/repair runs.
- **B:** `d1990b4805d16ff792027d83ae6218a5bf108743` — later production and browser diagnostics.
- Initial failed build/preflight: `df77440bc6ee8e2957dbcbfe3b2e6cd1b2e79acf`, in `E/2026-10-25T12-45-23.785287+00-00-initial-root-build.json` and `E/preflight.json`; not a passing baseline.

Recorded source signatures, each unchanged before/after its cited run:

| ID | Signature |
| --- | --- |
| S0 | `2351c3cb9f1a4cce2913ff0941bf8d33aca29514760b87950a862f8636134bb0` |
| S1 | `1edb8016f1bc78f2ba7b565aa1753adf6ba545b4c9e21fd52039969d5eb53941` |
| S2 | `c515666f493508ebf528d72702335b019406027cb69b074d7774e2d167a15c10` |
| S3 | `d4f43795e81550ef7c867c0cd2452629942182f6d59f28d3ab9d24ee86b72f3e` |
| S4 | `226cfaa572269a9229fc83dc97c1cb4da071d4c78ac9b2aa47114df3b5e302fd` |
| S5 | `76620301d575f11bf6abea76f5b1ffd1ac9a889a91ab3911dcd1a55e6c2ace10` |
| S6 | `b3859677cf3bbf7aaf9370d0cb67841b2d6212bf28299c512d4794e1d99aebda` |

**A alone does not identify all tested working-tree content:** S0–S4 differ despite the same recorded HEAD. Do not attribute every repaired run to pristine commit A, combine these runs into one campaign, or substitute a moving `finalHEAD` for tested provenance. No current source signature was generated here.

| Executed scope / command | Recorded source | Outcome and raw evidence under E |
| --- | --- | --- |
| Foundation/references: `npm test --` platform numerics/curriculum/softmax-gradient, IV08, Part V and parity selectors | A / S0 | Exit 0; **185 passed / 13 actual files**, zero failures/pending. `2026-10-25T12-47-45.429641+00-00-foundation-references.json`; `foundation-vitest.json`. IV08 contributes 24 tests. |
| Early targeted reference/capstone selectors | A / S1 | Exit 1; **36 passed / 3 failed / 39 total**. `2026-10-25T13-03-56.550643+00-00-targeted-reference-capstone.json`; `targeted-reference-capstone-vitest.json`. Failures include obsolete 1189-output expectation and two cold-loader guards. Preserve this failed history. |
| Cold loader/direct Unicode: `npm test --` two platform files with `-t 'cold support\|wrong source defaults\|direct Python UTF-16'` | A / S2 | Exit 0; **3 passed / 1 filtered**, not four passes or full parity. `2026-10-25T13-05-27.416065+00-00-targeted-unicode-loader.json`; `targeted-unicode-loader-vitest.json`. Earlier discrepancy is in `iv66-direct-unicode-before.log`, which has no standalone full revision certificate. |
| Repaired type/MDX check: `npm run check` | A / S3 | Exit 0; **547 files, 0 errors, 0 warnings, 23 hints**. `2026-10-25T13-40-07.475792+00-00-typecheck-repaired.json` and `.log`. |
| Integrated references/capstone parity selectors | A / S3 | **Interrupted**, exit -15, from 13:41:27.446062 to 14:08:09.652034 UTC: approximately **26m42s**. No completed count; designated `integrated-reference-capstone-vitest.json` absent. `2026-10-25T13-41-27.446062+00-00-integrated-reference-capstone.json`, `.log`, `integrated-reference-capstone-interruption.json`. |
| Part model/fixture/exercise diagnostic: `npm test -- tests/unit/p01 … tests/unit/p15` | A / S3 | Exit 1; **1709 passed / 4 failed / 1713 total / 113 files**. `2026-10-25T14-08-57.543636+00-00-part-model-diagnostics.json`; `part-model-vitest.json`. This is not the complete platform/parity suite. |
| Targeted repair rerun: IV33, IV38, IV61 boundaries, IV63 exercises | A / S4 | Exit 0; **283 passed / 4 files** (206 + 66 + 8 + 3). `2026-10-25T14-19-34.388852+00-00-part-failure-repairs.json`; `part-failure-repairs-vitest.json`. This does not turn the earlier whole diagnostic green. |
| Root production: `npm run build` | B / S5 | Exit 0; **70 pages**. `2026-10-25T14-24-03.615987+00-00-production-root-d1990b4.json` and `.log`. |
| Subpath production: `npm run build:subpath` | B / S5 | Exit 0; **70 pages**. `2026-10-25T14-25-58.607278+00-00-production-subpath-d1990b4.json` and `.log`. |
| Root desktop/light chapter diagnostic: `npm run test:e2e -- tests/e2e/platform/all-chapters.spec.ts --project=desktop-light …` | B / S6 | Exit 130; **53 passed, 11 failed, 1 interrupted, 1 not run, 0 flaky**. `2026-10-25T14-51-13.122444+00-00-root-desktop-chapters-02.json`; `root-desktop-chapters-02.json`; `browser-02-resource-interruption.json`. Playwright's two skipped entries are distinguished by the interruption record: IV65 interrupted, IV66 not run. |

The four Part diagnostic failures were two sweep timeouts (IV33/IV38), an IV61 signed-zero expectation and IV63 explanation text. `2026-10-25T14-12-17.484114+00-00-sweep-timeout-diagnostics.log` records the 5000ms failures; the repair source partitions complete sweeps rather than increasing deadlines. The 283-pass rerun is bounded repair evidence only.

The first full `npm run validate:milestone` attempt also ended -15 without a completed suite: `E/2026-10-25T12-48-33.639867+00-00-milestone-01.json` and `milestone-01-interruption.json`. The browser resource-interruption record documents the historical user-directed stop. Its nine previously inspected screenshots are a limited recorded subset; this reviewer inspected none. Current UI/teaching/test repairs postdate the B/S5 production build and remain untested at the current source state; the old 70-page builds do not certify them.

## Scoped independent mathematical source review

**SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED** applies only to the mechanisms inspected below. It is not whole-book mathematical acceptance or a new execution result.

- **IV08:** `src/parts/p02/model/iv08.ts`, canonical `code/python/p02/iv08.py`, `oracle/p02/iv08_fraction.py` and `fixtures/p02/iv08.json` agree in the inspected forward/backward/update mechanism. Manual arithmetic gives loss `49/32`, ordered gradients `(7/4, 7/8, -7/2, -7/4)`, simultaneous updated parameters `(25/32, -7/64, -1/16, 15/32)` and fresh loss `405769/2097152`. The oracle differentiates an expanded piecewise Fraction polynomial, distinct from the backward graph. ReLU's local derivative is undefined at zero; chosen backward value 0 is a convention. Numerical derivative comparisons must exclude kinks and crossing perturbations. A successful canonical update does not establish general loss decrease.
- **IV25:** inspected `src/parts/p05/model/{attention,weighted,iv25}.ts`, platform `numerics.ts`, `oracle/p05/{iv23_decimal,iv25_decimal}.py` and literal fixture support row-feature Q/K/V orientation, scaling by `sqrt(Dk)`, allowed-key normalization, exact forbidden zeros, fully masked unavailability and ascending weighted products/sums. With `r=exp(1/sqrt(2))`, canonical probability rows are `(1,0,0)`, `(1,r,0)/(1+r)` and `(1,1,r)/(2+r)`; final output row is `((1+r)/(2+r),(1+r)/(2+r))`. The independent expanded bilinear score and direct Decimal weighted quotient provide a different derivation. Nonsymmetric, multi-batch, width, signed/tiny-output and underflow fixtures exist. Exact real shift invariance does not imply identical rounded shifted evaluations; allowed underflow is distinct from forbidden mask zero.
- **IV66 inventory:** [H_OUTPUT_COUNT_CORRECTION.md](parts/p15/H_OUTPUT_COUNT_CORRECTION.md) supersedes old **1189/1948** output hypotheses. They omitted original saved tokenizer aliases, while counting the separate output-copy family. Default is **317 frames / 1309 outputs**: `72+120+131+310+634+42`. The exact `aa`, merges=2, two-257-selection boundary is **510 frames / 2106 outputs**: `72+158+169+636+1003+68`. Fixture and current unit assertions retain all copies and the **512-frame cap**. The Part diagnostic records the default and exact-boundary tests passing; the earlier targeted run records the stale default count failure and the boundary test passing. These scoped unit results do not establish complete independent whole-record parity.
- **Oracle and native assumptions:** independent Fraction/Decimal and exact round-to-nearest-even primitive sources exist, including `oracle/p13/generalization_authority.py`, `oracle/p15/decoder_authority.py`, `capstone_authority.py` and `iv66_exact.py`. Their existence and inspected declarations are not a completed oracle campaign. The IV66 contract separately binds each backend's native occurrence ID/kind/input WORD, admits a positive finite sqrt/exp output within four ordered binary64 word steps of an independently isolated RN-even reference, then binds primitive results and copies exactly. Declared reference domains are sqrt `[1/4,4096]`, exp `[-256,0]`, with exp at signed zero exactly +1. These are conditional binary64/native premises, not certification of every host libm or bitwise cross-libm equality. No whole-output tolerance relaxation follows.
- **Comparator guard A:** the inspected `_compare` in `oracle/p15/capstone_authority.py` still invokes `_support()` at each expected floating leaf. Bounded diff against A confirms that comparator/guard schedule is unchanged; reviewed defaults/count corrections are separate. The recorded ruling in `documentation/ARCHITECTURE_DECISIONS.md` rejects an invocation-local comparator because callbacks can change live guard state/failure precedence. The subsequent compilation-reuse and partition ruling is now recorded in the same architecture ledger: standard LRU reuse was rejected, while assertion-preserving test registration/profile storage repairs were source-reviewed. That later ledger update was supplied after this independent review; no compiler optimization is credited. None is credited as adopted or validated; guard A remains the review basis. Runtime cost/failure-precedence evidence is incomplete.

The protected IV08/IV25 footprints include shared numerical, trace, UI, fixture and assurance paths. They explicitly defer runtime freeze and contain no accepted content-hash freeze. This review did not re-audit every footprint file or every chapter. Neither reference is accepted/frozen by the 185-test subset.

## Remaining acceptance obligations

`scripts/validate.mjs` defines **five command gates**, separate from the V0–V6 mathematical/browser ladder:

| Gate | Current checkpoint |
| --- | --- |
| Full unit suite, including authored V0/V1/V3/V5 checks | **BLOCKED: incomplete.** Part and targeted subsets cannot replace the interrupted comprehensive suite/parity run. |
| Full independent oracle campaign | **BLOCKED: incomplete.** Authored Fraction/Decimal/conditional witnesses and mutation/loader checks require actual completed results. |
| Type and MDX checks | Historical A/S3 pass only; repeat for frozen current repairs. |
| Root production | Historical B/S5 pass only; repeat for frozen current repairs. |
| Subpath production | Historical B/S5 pass only; repeat for frozen current repairs. |

No complete five-gate campaign on one unchanged current source signature is established. V0/V1/V2/V3/V5 have only bounded source or execution support; full applicability and completion remain unestablished. V3 is required for actual smooth differentiated claims with valid endpoint evidence, not discrete tokenizer decisions or forward-only IV66. **V4 is not enabled**; optional framework comparisons must not be represented as executed or as a mandatory missing Torch result.

**V6 remains incomplete:** both production mounts (`/` and `/neural-networks/`), desktop/tablet/mobile × light/dark, numerical/trace/DOM/speech consistency, edit/reset/replay/fork behavior, keyboard/touch, reduced motion, accessibility/screen-reader and reviewed visual evidence, asset/prerequisite/404 routing, offline install/reload/retry/update and mount isolation still need the planned campaign. The failed/interrupted single desktop-light diagnostic supplies no full-browser acceptance.

After source review/freeze, preserve exact clean commit, source signature, full argv, exits/counts and unchanged before/after inputs for each rerun. Recheck protected-book integrity then; saved historical tree hashes are not a fresh integrity check. Any source repair during execution invalidates the affected evidence and requires a new campaign. Production/browser diagnostics are the next planned work, not a result of this report. **Current independent basis remains scoped source review; global acceptance remains NOT ACCEPTED — remaining execution required.**
