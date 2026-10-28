# Validation cost proposal — 2026-10-27

Status: APPROVED BY THE HUMAN on 2026-10-28; exact source-reviewed candidate applied. Runtime acceptance remains pending. The original acceptance requirements remain in force until the human explicitly changes them. This document does not change AGENTS, the original handoff, production validators, or mathematical tolerances.

The current working tree passed the 562-file strict check with zero errors/warnings and both 70-page production builds at source signature b0c225b50fab37d8e566976da5082e352cfec509241727da3659524feaeb6421. Build success is not full acceptance.

## Measured bottleneck

The default IV66 whole-binding hook schedules 11,908 direct comparisons per actual producer: 9,989 scalar/string leaves, 1,108 object-order changes and 811 list truncations. The authored suite executes this dense root hook separately for Node and canonical Python. Late-record comparison samples took roughly 63–75 seconds each under the observed load. A later profiled complete positive admission took 33.95 seconds under different load. Earlier mutation positions can reject sooner; these measurements do not establish a reliable whole-hook ETA. They do establish that the current serial dense replay is a multi-day risk.

The 20-sample diagnostic was deliberately stopped after partial completed samples; its failed/interrupted receipt and all completed sample timings are preserved. It is not a full-hook result. No coverage has been silently reduced.

## Proposed bounded acceptance

Only the two dense default-root replay loops would move out of the default release-validation path into an explicitly requested exhaustive run. The original exhaustive function would remain available and unchanged.

| Gate | Proposed treatment |
| --- | --- |
| Ordinary production verifier, every reached live source/binding/finite/WORD/native check | Unchanged |
| Complete Node and separately captured canonical default and 510-frame/67-native admissions | Required |
| All 52 compiler/layout/provenance/replay regressions, normal and optimized Python | Required |
| Existing public schema, numerical role, native damage, exception identity and adversarial tests | Required |
| Default-root public mutation probes | Retain the original 47 scheduled full-public mutation calls per producer, plus VALUE-zero verification and declared default shape/count assertions |
| Dense 11,908 direct object/list/leaf comparisons per default-root producer | Explicitly deferred from routine acceptance; opt-in exhaustive gate retained |
| Two authored whole-binding trace hooks | Required, unchanged |
| Other chapters' authored unit/oracle/parity/gradient/hook checks | Required, unchanged |
| Actual five-command milestone runner | Required; same five commands, with the explicitly approved test coverage change documented in its evidence |
| All 3,834 authored browser cases at each production mount, all six projects | Required; investigate skips and failures |
| Final PWA lifecycle, visual/accessibility review, mathematical/UX/release reports, protected physical integrity | Required |

No production guard, numerical expectation, tolerance, frame cap, provenance rule, cross-root cache rule, or model computation would be weakened. This is a proposed change in automatic stress-test coverage, not an implementation optimization or a claim of equivalent exhaustive execution.

The lost execution coverage is explicit: routine acceptance would no longer demonstrate rejection of every individual concrete scalar/string occurrence, every ordered object, and every list truncation in those two default-root records. The retained full-record positives, public mutation probes and other adversarial/structural tests do not constitute execution of the deferred loops.

If approved, prepare and independently review a test-only bounded helper that preserves the original 47 public probes and zero/count checks, exposes the exhaustive choice explicitly, and records the selected policy in campaign evidence. Do not hot-patch or bypass the production validator. Final acceptance must name the approved bounded policy and the deferred exhaustive evidence.

A finish time still depends on the first complete browser campaigns and remaining failures. This proposal removes the identified combinatorial replay cost; it is not a promise of a completion date.

## Concrete candidate, still unapproved

A TMP-only test candidate and independent source review are archived under `validation-results/stabilization-2026-10-25/source-reviews-2026-10-27/iv66-bounded-policy-proposal-unapproved/`. Candidate SHA256 `0c497b70197b9e756d224535057c55ab4484b869141e9ce28688a09e7435f4dc`; patch SHA256 `1c5a4ed6f07c28c03dfc600fba64d5b26fa17547a2f7430fe8680b0a6625e473`. Source review approved only this proposed implementation against the bounded criteria; human authorization to reduce coverage remains pending. The candidate is NOT applied. No candidate execution, equivalent-coverage claim or timing result exists. Its inherited10-minute child and100-minute outer limits remain a measurement issue; source approval does not justify an unmeasured budget increase.

## Human approval and application — 2026-10-28

The human explicitly answered “Approve the reviewed bounded proposal”. The exact reviewed candidate0c497b70197b9e756d224535057c55ab4484b869141e9ce28688a09e7435f4dc is now applied. Earlier proposal/unapproved statements above describe the prior checkpoint and are superseded by this dated approval. Production authority and entry hashes remain unchanged. `IV66_DEFAULT_ROOT_POLICY=exhaustive` still selects the original dense hook; ordinary acceptance now explicitly uses the approved bounded policy. Deferred dense loops are not counted as executed or equivalent coverage. All retained checks, the actual five-command runner, both full browser matrices and final reports/integrity remain required. The inherited10-minute child/100-minute case deadlines have not yet changed; measurement is still needed before a full retained-probe run.

## Measured bounded-command allowance — 2026-10-28

Three genuine retained public probes completed in44–50seconds each, with29.85seconds of initial baseline/planning. They do not establish completion or a bound for all47. Current test5a6f59ec47e058b29e882e22e2e617939a2fc259f1f1c24547d2ccc60a32f7cb retains the approved Python template exactly and gives only the two bounded full-root child commands90minutes. The existing100-minute outer cases and allother10-minute child defaults remain unchanged. This is a finite resource allowance; full retained-probe execution is still required. Original exhaustive-mode execution/allowance is not claimed complete.
