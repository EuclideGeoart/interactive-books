# IV51 C2 teaching source handoff

IMPLEMENTATION COMPLETE — UNVALIDATED — OWNER VALIDATION REQUIRED

SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED

Baseline verified by read-only Git: wholeXII `6dcac29130260e377f862f606f2b326e8d4d1fa6`. Accepted progress remains50/250/12. This is completion of the two C2 teaching paths, not registration, a chapter gate, numerical/runtime freeze, acceptance increment or release. No C commit; Git mutations belong to the lead.

## Exact scope and authority

Only these two files were written beneath the authorized absolute Book IV ROOT:

- `src/parts/p13/chapters/training-data-packing-and-causal-boundaries.mdx`
- `documentation/parts/p13/A_TEACHING_NOTES.md`

Read the complete signed `documentation/dispatch/p13a.md`, complete `OWNER_DERIVATIONS.md`, master execution/plan, chapter authoring and numerical/tensor contracts, exact curriculum51 and local AGENTS before the manuscript. Ponytail skill applied to keep the work inside this teaching scope. Every command used the full absolute ROOT cwd; sibling writes used require_escalated with the authorized Book IV source-only reason. The saved predecessor numerical files and D FIRST paper were preserved. No numerical, UI, Python, oracle, fixture, test, shared renderer, curriculum, manifest, config, earlier-Part, protected-kernel or Books I–III source was edited by C2. No nested agents, app messages, worktrees or Git mutations.

The latest direct human/owner message adopted A2 numerical FIRST after descriptor.value capture and known-NumericalFault-only catching. Read the actual adopted `packing.ts` and `iv51.ts`, plus the entire A_AUTHOR_NOTES numerical inventory. This coordination freeze was honored; no model/schema change was made. Source status is distinct from runtime acceptance.

## Completed beginner manuscript

Exact title, ID and prerequisites are Training Data, Packing and Causal Boundaries / IV-51 / [IV-39,IV-41]. Zero-prop IV51Lab is the sole live/graded experience. The chapter opens with a concrete packing problem, authored ab/ba and abab provenance, actual reset counts and an immediate isolation edit. Vocabulary explains documents, tokens/IDs, BPE, UTF-8 bytes, chunks, context, causal/isolation policy, attention queries/keys, target masks, named axes, row-major storage, integer/bool dtype, EOS and PAD before relying on them.

The manuscript derives both permission and target predicates, every newly introduced tensor-family shape/axis/dtype, document/chunk/global position identities, public ID versus compact class row, and physical versus included prediction rows. Six labelled focusable scroll regions contain the raw controls, default slot identities, tensor shapes, complete default permission grid, five default alignments and merged-policy comparison. Tables use text and numeric/boolean labels; no meaning depends on color.

The actual fixed-corpus rule derivation is shown: abab gives ab twice versus ba once, rule256=(97,98), then rule257=(256,256). ab becomes content[256] at either positive merge count; ba remains[98,97]. Each genuine EOS-off tokenizer is retained separately and followed by exactly one explicit EOS512. Old24-byte/four-merge evidence is disclosed honestly beneath the outer2-byte/two-merge policy. BPE rule learning is explicitly separated from neural parameter training.

All hand examples were derived manually, not by executing a numerical scratch program:

| Documents / merges | S | Policy | Slots | Allowed cells | Effective masks (all requests1) | Count |
| --- | --- | --- | --- | --- | --- | --- |
| ab/ba,0 | 6 | isolated | [97,98,512,98,97,512] | 12 | [1,1,0,1,1] | 4 |
| ab/ba,0 | 6 | concat | same six slots | 21 | [1,1,1,1,1] | 5 |
| ab/ba,0 | 3 | either | [97,98,512] / [98,97,512] | 12 | [1,1,0,1,1] | 4 |
| ab/ba,1 or2 | 6 | isolated | [256,512,98,97,512,768] | 9 | [1,0,1,1,0] | 3 |
| ab/ba,1 or2 | 6 | concat | same merged slots | 15 | [1,1,1,1,0] | 4 |
| ab/ba,1 or2 | 3 | isolated | [256,512,98] / [97,512,768] | 7 | [1,0,0,1,0] | 2 |
| ab/ba,1 or2 | 3 | concat | same two chunks | 9 | [1,1,0,1,0] | 3 |

Default isolated positionIDs012012 versus concatenated012345 are fully tabulated. Merged isolated01012−1 stays document-local under either S; concat gives01234−1 at S6 and01201−1 at S3. Merged isolated S3 permission rows100,110,001 /100,110,000 give4+3=7; concat100,110,111 /100,110,000 gives6+3=9. The same-document b→a pair at physical row2 is cut by chunking despite matching docIDs; its actual outside-chunk target and class remain visible. EOS alone does not block the default q3/global-key0 cell. Requested m0=0 removes one eligible default row without changing attention permissions.

PAD768 is storage outside prediction classes; all PAD query/key permissions stay false, and no softmax is invoked. Incorrectly querying an all-false row would meet FULLY_MASKED_ROW, not produce a uniform/valid-zero probability row. All requested masks0 gives a defined packing record with validTargets0; no mean/objective/perplexity is invented. The manuscript distinguishes IV41's actual-mean failure from IV51 bookkeeping and requires a later separate nonzero-denominator check. No NN, P, NLL, gradient, optimizer or training result is claimed.

Raw precedence includes all own names/descriptors, both actual string types, every numeric field in default order, then full A semantics before B. Each document checks outer UTF16>2, strict surrogates, actual UTF8>2, alphabet and empty, with representative unsupported/invalid/unavailable cases. Numeric strings/booleans are not raw numeric flags; inactive masks still validate. No normalization, truncation, unknown-token guess, evaluation-data separation or privacy guarantee is fabricated.

## Actual UI and all five question cross-read

Read the entire saved IV51Lab.tsx, PackingView.tsx and final A_AUTHOR_NOTES, including every control option, question prompt, all three answer options, correct index, corrective explanation and dynamic template/branch. Read the complete reused TextLessonLab as source; no shared edit.

Exact input labels are Document A — authored toy text / Document B — authored toy text; BPE merge budget for each document (fixed corpus abab); Slots in each chunk; Document context and position policy; and Requested mask m0..m4 in Five requested target masks. All exact domains are in the chapter's raw-field table. Selectors are Saved global query (inspection only), Saved local key in this query's chunk, Saved prediction row (inspection only). They only read stored operands, preserve answers/trace/input state and initially select3/0/2. Input edits, reset and shared trace seeks clear answers; unavailable results remove projections/questions and show their reason. A manually clamped inspection key on S shrink is presentation only. No selector changes the graded question's fixed query3/local0 reference.

The only graded definitions remain A's `exercisesIV51`; the MDX contains no second Exercise array, copied radio group, additional graded set or invented questions. Its final explanatory paragraph follows the actual five checks. Audit below summarizes the actual options/feedback rather than defining another set. Zero-based answers are [1,2,1,0,2].

| Actual ID | Answer | Correct option and corrective reasoning / distractors checked |
| --- | --- | --- |
| iv51-separator-versus-policy | 1 | Explicit separator, separately gated context/target inclusion. EOS does not automatically isolate, create PAD or remove content targets. Feedback distinguishes EOS as actual target, the permission conjunction, chunk/request gates and PAD outside classes. |
| iv51-reset-shape-and-targets | 2 | [1,6], actual six IDs, effective11011, count4. [2,3]/five targets and [1,6]/six targets are rejected with storage-versus-pair reasoning; row2 crosses documents and both preceding-content→EOS pairs remain eligible. |
| iv51-live-counts | 1 | Current allowedCells counts true query/key cells; validTargets counts effective rows. Loss-per-key and unconditional requested-row counting are false. Prompt/option/feedback interpolate actual packed/padding/permission/target counts and explicitly handle validTargets0 without an objective. |
| iv51-live-boundary-gate | 0 | Correct option branches literally Allowed/Forbidden from saved allowed_3.key0Allowed. Lower global index cannot override boundaries; EOS does not erase all context. Full feedback interpolates queryValid,keyValid,causal,sameDoc,isolationGate,allowed and explains own-chunk key identity. |
| iv51-transfer-chunk-cut | 2 | Merged ab/ba,S3,isolate1 keeps actual row2 target a but sameChunk0 excludes it. Same-document override and discarding ba are false. Feedback gives full slots/effective10010/count2, continued exclusion with isolate0 and all-zero request boundary. |

Live gate branch completeness: S6/isolate1 yields forbidden because q3 belongs to B and key0 to A for every legal document length. S6/isolate0 yields allowed. S3 uses local key0=global3, the valid query slot itself, and yields allowed in either document policy. Legal documents always occupy at least four real slots, so this q3 self cell is valid even with PAD tail. Changing the inspection query/key does not change the question or its answer index. Other live branches read actual summary values rather than inferring defaults. Fixed reset/transfer prompts remain explicitly labelled after edits. No claim of exercised radio/selector behavior is made.

## Complete actual Python raw closure and CLI

Read both complete saved p13 Python files, including all deferred assertion source, and the entire three-file reused p09 closure as text. The MDX has exactly five actual raw imports, each displayed through PythonSource:

1. code/python/p13/iv51.py — adjacent helper loader; derive_iv51 complete ordered public binder; source_self_check; CLI main.
2. code/python/p13/packing_reference.py — file-relative p09 loader; packing_state, tokenize_documents, pack_arrays, strict CLI parser and a separate mechanics check leaf.
3. code/python/p09/iv39.py — actual EOS-off BPE composition called twice, with complete inverse/string reconstruction evidence.
4. code/python/p09/bpe_reference.py — actual pair counts, sorted numeric comparisons, ranked nonoverlapping replacements and byte expansions.
5. code/python/p09/token_reference.py — actual strict manual UTF codec, NumericalFault/guarded, integer traces and old tensor storage.

Actual loader graph is iv51 → adjacent packing_reference → ../p09/iv39 → adjacent bpe_reference → adjacent token_reference. It resolves from __file__, not caller cwd or sys.path. Keep p13/p09 relative layout; standard library and NumPy are external runtime requirements, not missing project panels. No oracle or native-codec production answer is hidden in the closure.

Python walk-through binds the real functions/variables and complete detached record: tokenize_documents calls A then B after raw validation; pack_arrays uses int32 IDs/counts/RequestedMask and bool gates, including isolationGate and validTargetsRunning; wrapper copies old six-field steps/tensors/texts, saves every new tensor and returns deepcopy(TokenTrace.result(...)). Plain JSON fields are ordered status/outputs/steps/tensors/texts; summaries42, texts32, then all saved step aliases. All dtypes, axes and original provenance are retained. The TS public helper returns detached frozen contentIDs/sequenceIDs/activeIDs/result, with exactly one real tokenizer call per helper, no hidden history and known faults thrown before a return. The manuscript does not mislabel Python deepcopy as freezing.

Manual inventory: outer22frames and36tensors; old default20/18 per call gives62/72. ab/ba merges1 gives27+29+22=78frames, tensors94; merges2 gives32+35+22=89frames,tensors110. aa/bb merges2 reaches35+35+22=92frames,tensors110. These match owner/A/B source recounts. Default scalar outputs474=42+2*84+264, texts32; S6 maximum outputs622. The chapter provides the useful frame/tensor counts, while A's inventory remains authority for every key/alias/literal.

CLI source is fully bound in the manuscript: noargs copies defaults; one complete JSON argument replaces all10 fields; '-' reads complete stdin; strict duplicate keys (including nested) and NaN/Infinity constants reject; known NumericalFault gives status/code/reason, parse ValueError/OSError is separately caught, unknown errors escaping derive propagate. Every example command is literal manuscript text, never executed. --self-check cannot combine with a query and runs the supplied IV51 assertion leaf outside query handling. That leaf calls no other declared check; packing's leaf is separate and also calls none; old IV39's leaf calls old BPE's leaf only on explicit invocation. No import/default/JSON/stdin query invokes check leaves. The old TS IV39 catch-all is preserved, not described as newly narrowed.

## Resolver bindings and limits

Read PrerequisiteLink.astro, PythonSource.astro, registry.ts and actual Book II/III maps. Frontmatter exactly matches [IV-39,IV-41]. In-body real resolver IDs are I.8→Book II indexed summation, III-02→samples/features/labels/targets and III-04→training/validation/testing. Mapped default origins are interactive-math-foundations.pages.dev and interactive-machine-learning.pages.dev with their actual mapped slugs. Planned IV52 bridge uses the resolver's unavailable-route suppression. No invented URL, network request, publication claim or earlier-book write.

The reused shared inspector retains historical generic integer/one-dimensional help, as A discloses. Actual named-axis/dtype headers and bool values are correct; A's projection and the chapter explicitly explain multidimensional arrays and booleans. No unauthorized shared-renderer edit was made. Actual MDX parsing/rendering, source imports, CLI behavior, numerical/metadata parity, keyboard/a11y/overflow/offline behavior and owner independent gate remain unvalidated. A closed-slot final browser-source packet and all test ownership belong to the lead.

## Exact NO-WRITE handoff — STOP

C2 source authoring is complete in the two paths above. No write ownership is transferred here: the lead must close C2 before assigning either path to another worker. Zero nested agents and zero app messages. Lead owns integration, unit/V5/browser source, final independent review, registration and commits; no IV52 implementation before the IV51 source checkpoint.

All authored-module imports/discovery/tests, Python/NumPy/oracles/numerical scratch/fixture generation, TS/typecheck/compiler/build/install/server/browser/Playwright/screenshots/a11y/offline/bench/profile/training execution are UNRUN. Only source reads/manual math/text edits/cheap read-only Git were used. No unrun pass, source gate, runtime freeze, count increment or release is claimed. No further C2 writes after final handoff.
