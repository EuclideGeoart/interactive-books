# Book IV bounded guard/route source audit — J

2026-10-22. SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED. One-note ownership only. Signed p14c governs; AGENTS.md, the master directive, C_OWNER_DERIVATION.md and C_FIRST_PREPARATION.md read in full. Books I–III were not opened or modified. No application/test changes, acceptance increments or IV58/Part XV work.

## FIRST actual save

Read the actual paths.mjs and registry.ts contracts before searching callers. The current external route assertions in IV54–57 supply externalHref(base, slug); local assertions supply chapterHref(slug, base) with base derived from the actual page URL. No current one-argument/full-href externalHref call or hard-coded root-base chapterHref call was found in the searched Book IV source.

Three older prefix guard candidates are present: src/parts/p13/model/generalization.ts:50, src/parts/p14/model/transfer.ts:48 and src/parts/p14/model/lora.ts:42. All are /^[A-Za-z][A-Za-z0-9_]*$/ WITHOUT the multiline flag. ECMAScript's non-multiline $ requires end-of-input: it does not grant the final-line-terminator exception found in some other regular-expression dialects. These literals therefore are not evidence of the proposed LF/CR/U+2028 bypass. Do not mechanically report or repair them as a confirmed JavaScript defect. IV57's separate first-letter/forbidden-character guard is already present; no duplicate change requested.

IV54–56 route assertions use page.getByRole('link').filter(...).first(). Their chapter template includes prerequisites inside a closed details element, but getByRole defaults to excluding hidden elements; .first() alone does not establish selection of that hidden copy. Connected rendered-prose and caller inspection remains to be recorded below. Initial confirmed defect count: 0; no runtime claim.

This FIRST save contains actual bounded audit conclusions, not an implementation proposal. Further reads are confined to the connected prefix callers, canonical guards and route rendering/test contracts. All imports/execution/checks/tests/builds/browser work UNRUN; heavy execution 0, nested delegation 0, Git operations/mutations 0.

## Final ordered results and manual counts

**Confirmed defects in the requested patterns: 0. Targeted test-source coverage gaps: 2 (low priority).** Three matching older ASCII prefix guard sites cover nine public helpers. Four E2E files contain eight route-helper assertion call sites (four chapterHref, four externalHref); the external loops cover twelve named prerequisite IDs, plus four local prerequisite assertions. These are manually counted source sites/cases, not executed assertions. No claim of a whole-book correctness audit or review of all 66 chapter implementations.

### 1. Low priority — missing older-helper invalid-prefix test source

Actual sites and connected public contracts:

| Guard | Public helpers using it | Current consumers |
|---|---|---|
| src/parts/p13/model/generalization.ts:49–50, scope | generalizationData:74; evaluateGeneralization:90; generalizationSGD:198 | src/parts/p13/model/iv54.ts:43,59,74; tests/unit/p13/iv54-gradient.ts:10,13; tests/unit/p13/generalization-helpers.test.ts |
| src/parts/p14/model/transfer.ts:47–48, scope | transferData:70; evaluateTransfer:122; transferSGD:177; memorizeTransfer:202 | src/parts/p14/model/iv55.ts:53,70,85,102; src/parts/p14/model/iv56.ts:57,67,77; src/parts/p14/model/lora.ts:80; tests/unit/p14/iv55-gradient.ts:10,13; tests/unit/p14/iv56-gradient.ts:11; tests/unit/p14/transfer-helpers.test.ts |
| src/parts/p14/model/lora.ts:41–42, scope | evaluateLora:54; loraSGD:127 | src/parts/p14/model/iv56.ts:103,114; tests/unit/p14/iv56-gradient.ts:16–17; tests/unit/p14/lora-helpers.test.ts |

All three guards use the same ASCII grammar and no flags: `/^[A-Za-z][A-Za-z0-9_]*$/`. At the end assertion, ECMAScript first accepts an actual end-of-input position; otherwise the absent multiline flag makes the assertion fail. A final LF, CR, CRLF, U+2028 or U+2029 is outside the character class and cannot be skipped. The proposed newline admission is therefore not a concrete defect in these literals. Do not import Python re.match/$ behavior into this JavaScript conclusion. Searches of other dollar-ending source patterns found path/slug validation, owned-path matching, record selection and raw-text protocols; none supplied another ASCII prefix guard defect. The p13 training scope requires only a nonempty string, a different contract, so it is excluded rather than silently tightened.

Current impact: no identified malformed-prefix admission in these nine helpers, and no raw learner control supplies their prefixes. deriveIV54 constructs data/stage/update IDs; deriveIV55 constructs cohort-stage/update and memorizer IDs; deriveIV56 constructs PRE/ADAPT IDs; V3 sources use v3Data/v3Plus/v3Minus. Existing helper tests exercise numeric, structure and observer failures but contain no explicit invalid-prefix matrix. That is a coverage gap for direct helper callers, not evidence that learner controls accept malicious strings.

Narrow follow-up: after the IV57 checkpoint, or during the owner's whole-XIV source closure, add rejection cases to the three existing helper-test files using otherwise valid inputs and fresh traces. Cover empty, leading digit, punctuation/non-ASCII and each listed trailing line terminator; preserve each helper's existing raw/prefix failure precedence. A valid mixed ASCII prefix should remain admitted. No source guard rewrite is necessary on the evidence here; if later runtime evidence exposes a separate defect, repair that exact scope guard once and retain the same tests. IV57 already has the explicit forbidden-character guard at preference.ts:52 and authored terminator cases at tests/unit/p14/preference-helpers.test.ts:71–73; do not duplicate its completed work.

Canonical parity boundary: code/python/p14/lora_reference.py:272–275 uses re.fullmatch with this exact ASCII class; evaluate_lora:347–352 and lora_sgd:375–380 call it after their input boundary. No Python final-newline exception applies to fullmatch. For IV54/55, generalization_reference.py:203 and transfer_reference.py:199 expose numeric evaluators without the TS prefix parameter; adjacent iv54.py:83/225 and iv55.py:428/493 construct internal record prefixes. Do not invent a cross-language public-prefix API or change numerical machinery to make these interfaces look identical. Any added canonical prefix regression belongs only to a real public prefix-taking API.

Protected IV08/IV25: no kernel edits required by this test-only follow-up; neither protected numerical source was opened or modified.

### 2. Low priority — missing independent external-subpath route anchor

House contract: src/curriculum/paths.mjs:5–13 is chapterHref(slug, ownBase='/') and externalHref(externalBookBase, slug). src/curriculum/registry.ts:10 supplies import.meta.env.BASE_URL for local URLs; lines14–16 select PUBLIC_BOOK_II_BASE/PUBLIC_BOOK_III_BASE (or that book's stored default) for external URLs. These bases are deliberately separate.

Exact present call sites: tests/e2e/p13/iv54.spec.ts:57; tests/e2e/p14/iv55.spec.ts:225–230; tests/e2e/p14/iv56.spec.ts:115–116; tests/e2e/p14/iv57.spec.ts:103–109. All supply both external arguments and derive the own base with new URL('../../', page.url()).pathname. For a chapter at /neural-networks/chapters/<slug>/, that expression yields /neural-networks/; at /chapters/<slug>/ it yields /. openLab in tests/e2e/p01/support.ts:2–6 uses relative chapters/<slug>/ navigation, while playwright.config.ts:4 takes BOOK_TEST_URL as baseURL. No present externalHref(fullHref) one-argument caller or chapterHref(..., '/') E2E root override was found. No duplicate IV57 route/base repair requested.

Actual coverage gap: tests/unit/platform/curriculum.test.ts:16–20 contains a literal expected local /neural-networks/ URL and a literal external root-origin URL, but no literal expected external URL whose independently configured book base includes a subpath. E2E external expectations reuse the same externalHref helper as the registry, so they cannot independently establish that helper's external-subpath join semantics. No current bad joined URL is demonstrated.

Narrow follow-up: add a literal external-subpath expectation in that existing platform test, for example externalHref('https://example.test/math/', 'chain-rule') -> 'https://example.test/math/chapters/chain-rule/'. Keep the existing own-base anchor and independent Book II/III configuration. This is test source only; no paths.mjs, registry, fixtures, canonical numerical source or application rewrite is justified by this audit. Later execution remains contingent on explicit hold clearance.

Protected IV08/IV25: no numerical kernel changes required.

### Hidden-prerequisite first-match concern — excluded as an unconfirmed defect

src/pages/chapters/[slug].astro:11 renders the prerequisite list inside closed header details, then .lesson-prose, then chapter-sequence navigation. src/ui/PrerequisiteLink.astro:4–6 delegates each prose link to the same prerequisite registry. IV54 prose links occur at scaling-limits-and-generalization.mdx:20,28,124; IV55 at pretraining-fine-tuning-and-transfer.mdx:20,22,463; IV56 at low-rank-adaptation-lora.mdx:18. Every asserted prerequisite has a visible prose counterpart in source.

The older tests start from getByRole('link'), whose default hidden exclusion matters: they do not use page.locator('a') or includeHidden:true. A hidden header duplicate therefore does not by itself make .first() choose it. No earlier test code opens the header prerequisite disclosure in these dedicated route scenarios. IV57 already explicitly scopes to .lesson-prose and asserts visibility. Applying that same prose scope and visibility assertion to IV54–56 could make their intended target clearer, but this is optional test clarity, not a proven fault or a third coverage finding. No change to rendering, disclosure behavior or routing is requested.

## Durable bounded handoff — STOP

Only changed/new file: documentation/BOOK_IV_GUARD_ROUTE_FINDINGS.md. FIRST actual body was saved before this final connected-source accounting. No application/test/canonical/oracle/fixture/ledger/shared files were written; no other ownership lane was edited. No native lead recipient ID was supplied in this lane; no guessed recipient, app-thread message or nested worker was used. This durable note and final response are the handoff.

Owner sequence: retain the current IV57 source checkpoint and signed p14c authority; consider only the two test-source gaps after that checkpoint or at whole-XIV closure. No IV58 application or Part XV start, no acceptance/count advance. Signed dispatch context remains 56/66 chapters,280 exercises,13/15 whole Parts; this sidecar does not certify later concurrent work.

All tests/checks **UNRUN**. Project imports/module discovery, assertions, Python/NumPy/numerical scratch, oracle execution, fixture generation, TS/typecheck/build/install/server/browser/a11y/offline/profiling/training: **0 executions**. Heavy execution **0**; nested spawning/resuming/delegation **0**; app-thread messaging **0**; Git operations and mutations **0**. Only bounded text reads/searches and literal writes to this one authorized sibling-worktree note occurred. Runtime correctness, configured deployment behavior and rendered accessibility remain unverified.

**SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED. BOUNDED SIDECAR COMPLETE; NO FURTHER WRITES.**

Owner independent normative confirmation: [ECMAScript CompileAssertion](https://tc39.es/ecma262/multipage/text-processing.html#sec-compileassertion), dollar assertion rule6–7. Text-only source retrieval confirms the non-multiline end-of-input rule; no browser or JavaScript execution. The prior owner bypass diagnosis is withdrawn in the chapter ledger.

Owner whole-XIV source follow-up2026-10-22: both low-priority test-source gaps now covered. Existing three helper tests add malformed-prefix matrices for all9actualhelpers, validASCII examples and existing prefix/numeric precedence. Platformcurriculumtest adds independent literal external-subpath anchor. Prefix kernels/route implementation unchanged; no historical newline bug claim revived. All added cases UNRUN.

Separate REAL factory finding from owner's connected source inspection: generalizationTrace and transferTrace validated Object.entries operands, then snapshot reread original accessors. Owner minimalfix captures both sides into plain records ONCE, retains existing both-side-enumeration-before-finite-check order, finite labels/ID precedence/capacity/snapshot contract, saves those validated copies. Both helpertestfiles add changinggetter(-0 first/NaN second) source regression on both sides. Ordinary kernel graph/metadata/copies unchanged; no IV08/25 or other-book numerical edit. This is separate from the earlier regex concern; later independentreview required. All checks/runtime UNRUN.
