# IV55 independent acceptance-source review (I)

2026-10-22. Basis: signed `documentation/dispatch/p14a.md`, the complete A_SPEC_PROPOSAL, A_OWNER_DERIVATION and corrected 201-line A_FIRST_PREPARATION. The signed dispatch and current human hold override historical gates. This review changes no acceptance count or runtime authorization.

SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED.

## Findings for owner integration

### I-1 — P2: the central-before-packet rejection check cannot establish precedence

Location: `tests/unit/platform/p14a-python-parity.test.ts`, the `badRecord`/`packet:null` request in the actual-endpoint mutation test; also `oracle/p14/iv55_exact.py:check_v3_mutations` and its broken-root/null-packet request.

The TS test changes the central setup label and sends a null packet, then checks only nonzero exit and `verification-failed`. An implementation that inspects and rejects the null packet BEFORE binding the central record satisfies exactly those assertions. The comment claiming this proves central-first ordering is therefore unsupported by this negative case. The Python hook's generic `rejected` similarly accepts either known fault. This is precedence-test vacuity, not a claim that the current verifier has reversed precedence: `verify_gradient_packet` currently calls `verify_public_record` first.

Small owner fix: retain the two-defect request but assert its reason identifies the deliberately corrupted central field (`record.steps[0].label`, using the authority's actual diagnostic spelling). Separately send the unmodified valid central record with a null packet and assert the ordered-packet/schema reason. These paired cases distinguish the two checks without weakening central-first policy or executing anything now.

### I-2 — P2: actual cross-language/RN coverage omits full-scope non-dyadic adaptation

Location: `tests/unit/platform/p14a-python-parity.test.ts`, the control-product cases and the `whole actual eta` loop.

The full PRE/update/scope product uses the default eta=0.5. Every separate non-default eta case fixes scope=1, freezing both cross coordinates. Thus no supplied TS/canonical root is independently verified for full adaptation at eta=0.1 with later ADAPT stages. The model test comparing prepared/fresh trajectories at P=0 and eta=0.1 is a same-producer identity, not this missing independent RN witness. The authority's own schema checks do not bind an actual producer record either.

A full-scope eta=0.1, P=3/U=3 `actuals` case is the smallest meaningful addition. It exercises rounded, nonzero cross weights, their forward sums and later gradients in both producers against the independent complete root. Keep it outside exact-zero V3 scope. No arbitrary-eta zero-budget claim is needed.

### I-3 — P2: the TS helper's first-match duplicate-key policy has no discriminating case

Location: `tests/unit/p14/transfer-helpers.test.ts`, the memorizer test; `src/parts/p14/model/transfer.ts:memorizeTransfer`.

All actual-wrapper and TS helper cases use the eight fixed distinct x values. A change from first-match retention to overwriting with each later matching key would leave those cases unchanged. The signed ambient-helper contract explicitly promises first-match selection for coherent duplicate data. The canonical Python source has its own duplicate-key check, which cannot establish the TS helper's behavior.

Small owner fix: construct a coherent duplicate training row by copying all seven fields of an existing row into another train position, call the actual TS helper with a finite saved-prediction vector, and assert both duplicated samples select the first index. Inspect each scan's later equal=1/match=first fields as well, demonstrating continued comparisons after the first hit. The helper's `matches` and physical `sourceIndex0/1` distinguish first-versus-last even when coherent duplicate targets are equal. This needs no new raw control or producer change.

## Positive source conclusions and scope limits

The current 207-line IV55Lab and current 14-scenario browser source were inspected together with TextLessonLab, openLab, shared trace/snapshot/tensor presentation, current MDX region labels, Chapter 55 model/helper/boundary/gradient unit sources and actual packet builder, existing parent platform parity source, and the relevant independent binder/mutation-hook source. H's in-progress profile and exercise-test files are excluded.

No deterministic wrong selector, hidden-detail lookup failure or static TS incompatibility was identified in the reviewed browser paths. This is bounded source inspection, not a compiler or browser verdict. In particular:

- U=0 now selects cohort 2 before requesting `fresh_initial`; the obsolete failure is not reported.
- The miss case now tests individual exact `matchedDictionary0`/`matchedDictionary1` dt absence, rather than an order-sensitive old copy.
- SavedOperations articles use h4/equation/explanation followed by two dl groups, matching the browser helper. Its enclosing details are opened before assertions. The selected sample/coordinate/cohort combinations requested by the scenarios exist in the current projection.
- The eta=-0 path has explicit display support in projection, starting-input trace, selected trace operands and tensor inspector. The browser checks open the two house details before looking inside. The index 11 tensor check is the second update row's delta, matching the seven-field layout.
- Local stage rendering clamps before lookup on each new root while retaining the remembered stageChoice. The shrinking-stage scenario intentionally relies on stage 3 reappearing when switching to PRE; that agrees with current useState behavior. Inspection itself does not call house edit/seek and so preserves the answer state.
- Positive baseline verification precedes TS mutation loops, transport preserves negative zero, structuredClone avoids JSON zero-sign loss, and edited packets/roots are required to differ from their baselines. The broad mutation loops are not dismissed as authority-generated baselines. I-1 is a narrower unproven precedence claim.
- The packet builder reads actual central W/data/mask/G and retains fresh actual helper endpoint returns/tensors/traces. The authority binds the whole central record before packet copies and endpoint schema, and applies the scoped zero WORD comparison last. The direct TS `===` zero comparison alone is sign-insensitive, but the preceding authority WORD verdict covers that selected actual packet; it is not independently a signed-zero defect.

## Handoff

Only changed path: `/media/mario-geometry/WD_SN7100_NVMe/coding-projects/interactive-books-worktrees/book-iv-development/Interactive-Neural-Networks-Transformers-LLMs-Book/documentation/parts/p14/A_I_ACCEPTANCE_SOURCE_REVIEW.md`.

The owner integrates any accepted findings. No application, test, oracle, fixture, protected/shared source or Books I–III edits. No Git command or Git mutation. No nested delegation/resuming/spawning/app-thread messaging. No browser, authored import, assertion, numerical computation, Python, typecheck, compiler, build, server or other runtime execution. All executable checks remain UNRUN. IV08/25 remain source-protected, not runtime-frozen.

Runtime=0; nested=0; Git=0. IMPLEMENTATION COMPLETE — UNVALIDATED — OWNER VALIDATION REQUIRED (review document only). NO-WRITE HANDOFF STOP.
