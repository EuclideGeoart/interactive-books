# IV-58 independent FIRST source review and bounded handoff

2026-10-22. FIRST saved before any IV-58 producer or canonical source read.
Authority read FULL: Book-root AGENTS/master directive, signed
`documentation/dispatch/p14d.md`, `D_OWNER_DERIVATION.md`, `D_SPEC_PROPOSAL.md`
(including final meanRank clarification), closed 133-line `D_FIRST_PREPARATION.md`.
Actual source57 checkpoint supplied by lead: 3510bf3b6033e55ddbde50a5711341a503f72751.
The ten-input toy and representation are LEAD choices inside human source-only
scope; do not attribute this concrete rubric to the human.

Exclusive writes (exactly four): `oracle/p14/rubric_authority.py`,
`oracle/p14/iv58_exact.py`, `fixtures/p14/iv58.json`, this note.
No IV58 producer/canonical source has been read. Public inventory adoption has
not been supplied to this lane. This is independent mechanism source, not an
accepted chapter or complete public-record verifier. No count advancement.

## Independent mathematical FIRST

Raw order: scoreA00,scoreA01,scoreA10,scoreA11,scoreB00,scoreB01,scoreB10,
scoreB11,w,tau; default 2,0,1,2,0,2,2,1,3/4,5/4. All ten raw numeric copies
are WORD roles, including all eight score -0 values; score integer-domain
membership alone is VALUE. Capture the complete plain dict first, then every
actual numeric-type/finite check, then every score/w/tau domain check, then
float conversion. Bools, strings, missing/extra keys and dict subclasses are
not admitted. Huge Python integers fail domain before conversion. Python JSON
cannot witness JS prototypes, symbols or accessors; parent owns JS guard tests.
The independent CLI preserves the WORD of JSON literal -0 (default parse_int
would erase it), rejects duplicate keys and non-JSON NaN/Infinity constants.

Compute c=RN(1-w) once. For A0,A1,B0,B1 compute RN(w*s0), RN(c*s1),
then RN(p+q). Means use each pair's RN sum followed by RN division by 2.
Criterion means use raw same-criterion annotator pairs, not transposed axes.
Ranks compare stored score operands, including separately stored means; six
passes compare four scores then two means with inclusive >=tau. Categories
are VALUE 0 both tie, 1 opposite strict, 2 one tie, 3 same strict. Signed
criterion/aggregate differences precede abs; formal score derivatives are
s0-s1 then the ordered mean of each pair. No derivative of a decision.
Private Graph evidence is not a guessed production trace/observer adapter.

Default products [3/2,0,3/4,1/2,0,1/2,3/2,1/4], scores
[3/2,5/4,1/2,7/4], means [11/8,9/8], criterion means [3/2,1,1,3/2],
ranks [1,-1,1], category 1, passes [1,1,0,1,1,0]. Criterion signed
[1,-2,-2,1], absolute [1,2,2,1]; aggregate signed [1/4,-5/4],
absolute [1/4,5/4]. Formal score gradients [2,-1,-2,1,1/2,-1/2].
At w=1/4 means [9/8,11/8], ranks [-1,1,-1]. At w=1/2 both
annotators and means tie and both means pass tau=5/4 at equality. Fixture
also covers both weight boundaries without product pruning, threshold 0/2,
an edited mean of 2 passing at 2, one-tie/one-strict and same-strict cases.

Counterexample 1: u=2^-55, w=1/8+3u. Saved c=7/8-4u. Actual
A1=RN(15/8-5u)=15/8-8u, while RN(2-w)=RN(15/8-3u)=15/8.
Words: w=3fc0000000000003, c=3febffffffffffff,
actual A1=3ffdffffffffffff, simplified=3ffe000000000000.
Counterexample 2: w=1/2-2^-54, saved c=1/2 (ties-even), scores
[1-2^-53,3/2,1,3/2], means [5/4,5/4], ranks [-1,0,0], category 2.
These are independently hand-derived rounded counterexamples, not observations.
Actual operand comparison, not ideal algebra, is indispensable here.

Tight bounds: |RN(1-w)-(1-w)|<=2^-54; exact w+c lies in the rounding
cell of 1. Scaling by 2 is exact, RN(2w+2c)=2. Products by 0/1/2 are
exact and monotonicity gives every stored score/mean in [0,2], criterion
means in {0,1/2,1,3/2,2}, absolute disagreements <=2. No clamp/reassociation.
Signed zero is preserved in raw copies/products; opposite-sign zero addition
can yield +0, and abs(-0)=+0. VALUE comparisons still equate both zero signs.

## PRIOR default w-only six-score proof

Only exact ten default WORDS, w=3/4, h=2^-10. Plus w/c=769/1024,
255/1024; minus=767/1024,257/1024. Plus scores [1538,1279,510,1793]/1024;
minus [1534,1281,514,1791]/1024. Plus means [2817,2303]/2048;
minus [2815,2305]/2048. Difference [4,-2,-4,2,1,-1]/1024,
positive 2h=1/512. Quotients [2,-1,-2,1,1/2,-1/2]. Numerators of
products/sums/means have at most 12 significant bits, all operations including
endpoint subtraction/division are exact dyadics. Real targets are affine,
so truncation=0. Rounding/residual zero are CONDITIONAL on full actual capture
binding; this manual theorem and internal check are never a public verdict.
A1 pass is plus 0, minus 1, central 1 at equality. No Boolean derivative.
Whole actual central must verify BEFORE packet schema/scope/null tests; both
endpoints need all 14 helper fields, full fresh traces/tensors, nine unchanged
raw WORDS, actual changed w and complement before any zero report. The hand
fixture is exact rational/WORD/integer data, never a generated public baseline.

## Exact source closure and entry points

Three project code files only:
1. NEW `oracle/p14/iv58_exact.py` -> exact adjacent `rubric_authority.py`,
   identity `_book_iv_p14_rubric_authority`.
2. NEW `oracle/p14/rubric_authority.py` -> exact file-relative READONLY
   `oracle/p13/generalization_authority.py`, identity
   `_book_iv_p13_generalization_authority`.
3. READONLY generic file above. Only Fault/SemanticFault/require,
   binary64/word/fraction/rn/primitive/bit_exact and explicit check_primitives
   are used. No SignedGraph, IV54 task/data/state/check aggregator is called
   or used. An initial over-broad bounded read included unused task definitions;
   no task code is reused or executed. No other project import edge exists.
Standard-library dependencies: fractions, math, struct in generic primitives;
importlib.util, pathlib, sys in loaders; json in CLI. No NumPy, Decimal,
producer, canonical, TS parser or native elementary-function dependency.
Identity collisions fail with RuntimeError; failed loads remove only the new
registry entry and re-raise the same unknown exception. Definitions are loaded
only when later executed; no project import has been executed in this lane.

Authority module functions (positional arity): raw_state(1), mechanisms(1),
verify_record(2), verify_gradient(3), _exact(2), _hand_state(1),
check_hand_anchors(1), check_rounded_cases(1), check_raw_guards(0),
check_prior_default(1), check_first(1).
Graph methods including self: __init__(1), save(5), op(5), absolute(3),
rank(4), passes(4), category(3). Nested check_raw_guards.rejected(4).
CLI functions: _pairs(1), _constant(1), _integer(1), load_json(1),
_payload(2), check_cli(0), main(0 or 1).
Generic explicit terminal: generalization_authority.check_primitives(0).

Explicit deferred check call graph:
`iv58_exact.main(['--self-check'])` -> fixture load -> authority.check_first(1)
-> generic.check_primitives(0), check_raw_guards(0), check_hand_anchors(1),
check_rounded_cases(1), check_prior_default(1); then CLI.check_cli(0).
The three fixture checks call independent mechanisms/raw_state/Graph and generic
RN/WORD/comparator primitives. Guard checks cover all ten fields, finite-before-
domain precedence, huge ints, inactive-criterion validation, every raw -0 copy,
negative product zero versus positive score zero, abs zero and all categories.
CLI checks cover signed-zero JSON, large integer retention, malformed/duplicate/
non-JSON input and exact payload keys. These are mechanism/parser checks, not
captured-record mutation hooks. Imports/helpers/queries call zero checks.
All check declarations and call graphs are SOURCE ONLY, not executed evidence.

Strict deferred CLI forms: `--verify JSON|-`, exact {state,record};
`--gradient JSON|-`, exact {state,record,packet}; `--self-check` alone.
No arguments/other flags/wrong arity exit 2; deliberately declared query Fault
returns ordered {status:'verification-failed',chapter:'IV-58',code,reason},
exit 1. Only JSONDecodeError becomes INVALID_JSON; unknown resource/programmer/
assertion errors escape. Self-check lives outside the query Fault catch.
Both query functions currently fail closed with BINDINGS_NOT_ADOPTED;
verify_gradient calls verify_record FIRST before touching packet, even null.
No success record/expected-fault/gradient report or zero-budget public claim
is implemented before adoption; no scalar-only fallback is permitted.

## Remaining bindings / STOP BEFORE COMPACTION

No actual A inventory adoption was supplied. STOP here without idle waiting.
A later lead-owned handoff must provide the adopted actual FIRST inventory:
ordered guards/reasons/prefix/once-only observer capture; public root/fault/helper
14-field shape; frame IDs, inputs/outputs/prose/aliases/copies; tensors, axes,
dtypes, precision, native NONE, exact texts and actual counts. Then independently
bind the complete ordered public/helper/endpoint record and exact eight-key
packet h,state,plus,minus,difference,denominator,central,gradient. Bind all
nine unchanged raw endpoint WORDS, actual complement, all numeric/discrete
fields, fresh traces/tensors and actual central gradient copy. Parent owns
actual packet construction/target IDs and integration/test source. Keep actual
baseline-FIRST record/V3 mutation hooks separate from the explicit mechanism
checks above; no substitute hand/public/generated baseline. Future successful
reports must follow signed p14d, including meanRank and all-six identities
before zero metrics; no IV57 native cap4/RN120 policy. This lane requests no
shared edit and makes no new architecture/math decision.

Status: **SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED** (bounded independent
FIRST only). **IMPLEMENTATION COMPLETE — UNVALIDATED — OWNER VALIDATION REQUIRED**
applies to this FIRST packet, not complete IV58 public binding/chapter acceptance.
All checks UNRUN. Project imports/discovery/AST/checks/numerical programs/scratch/
NumPy/TS/build/install/server/browser/Playwright/screenshots/a11y/offline/profile/
training/fixture-generation execution: 0. Git operations/mutations: 0. Nested
spawn/resume/delegation: 0; app-thread messages: 0. Native start/FIRST notices
sent to supplied lead root 01a15dd4-bb7c-7680-93c3-73a9dfe4da45 via send_input.
Only bounded text reads/manual math/literal writes; no Git status/hash integrity
check. Books I-III were not written. No XV work/publication/license action.

## D2 actual final-binding FIRST — saved early

2026-10-22. Prior Turing FIRST mechanism/guard/fixture/proof source above is
preserved. D2 FULLread signed p14d, both owner mathematical documents, closed
independent FIRST, D_OWNER_ADOPTION, complete final D_AUTHOR_NOTES and BOTH
actual A numerical sources AFTER that earlier independent FIRST. No canonical58
source read. Owner adopted helper14/trace33/tensors13/cells56 and root35/
outputs99/texts36; all numeric roles and literal metadata now bind to that
inventory. No new mathematical decision, baseline generation or execution.
Scope remains exactly these four D files. Callers are this CLI and parent-owned
unit/parity/raw/packet test SOURCE; no shared/export/config edit requested.
D2 will replace fail-closed placeholders with complete independent RN public
and exact default V3 binding, add captured-actual-baseline-FIRST mutation hooks,
and narrowly map int-token ValueError to INVALID_JSON inside _integer.
All checks UNRUN; runtime/import/discovery/AST/numerical/scratch/TS/NumPy/Git
execution0, nested0, app messages0. Native start notice delivered to supplied
lead root. This early save is not a completed final-binding verdict.

## D2 FINAL adopted whole-record/default-V3 binding — bounded STOP

**IMPLEMENTATION COMPLETE — UNVALIDATED — OWNER VALIDATION REQUIRED**

**SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED**

This FINAL supersedes the historical FIRST's BINDINGS_NOT_ADOPTED and remaining-
bindings sections; it preserves that FIRST's independent provenance and manual
proof. D2 read complete actual A sources only after owner adoption and the closed
independent FIRST. No canonical58 was read. Read parent-owned actual packet
SOURCE `tests/unit/p14/iv58-gradient.ts`, gradient-test source and existing
p14d parity/raw/root tests; no imports, discovery, parsing or checks executed.
Native start and schema notices reached the supplied lead root. No new shared
API/math decision or requested shared fix.

Exactly four changed paths, all exclusive D ownership:
- `oracle/p14/rubric_authority.py`
- `oracle/p14/iv58_exact.py`
- `fixtures/p14/iv58.json`
- `documentation/parts/p14/D_MATH_REVIEW.md`

### Complete binding and numerical roles

Independent Fraction/RN graph/guards/handcases and both rounded counterexamples
remain. The private category node now occurs immediately after the three ranks,
before thresholds, matching the adopted whole operation order. No mathematical
formula was replaced with a TS numerical answer. Public binding reads saved
independent operation operands/outputs; serialization adds no arithmetic graph.
Exact literal labels/equations/explanations/provenance/texts were transcribed from
both adopted A sources, with no runtime TS parser or producer/canonical import.

Successful root exact5, fault exact3, frames exact6, tensors exact7. Whole35frames,
95aliases+4primary summaries=99outputs,36texts,13tensors/56cells; helper exact14,
33frames/55outputs. All declared numeric fields, constants and copies bind.
All10 raw/state/operand/storage copies are WORD including every score -0;
arithmetic, gradients and mean summaries WORD. Ranks, passes, category, setup
counts, finish work counts, tensor dimensions/precision VALUE. Agreement input
rank0/rank1 and finish rank/savedAgreementCategory VALUE; remaining arithmetic
inputs WORD. Every alias retains its originating role. No native leaves/caps,
model runs, pass counts or fictitious alignment loss. Exact dynamic text projects
actual independent rank/category/pass values. Complete unavailable records bind
status/code/full reason and order, with no padding or partial scalar verdict.
The new fixture faultCases are hand-authored exact unavailable literals, including
finite-before-domain precedence and inactive-criterion rejection, not captured or
generated successful producer baselines. Fraction/WORD handcases remain intact.
JS prototype/symbol/descriptor/observer guarantees remain parent-owned JS tests;
a Python JSON carrier cannot witness them.

`verify_gradient(state,record,packet)` calls whole verify_record FIRST, even
before null/schema/scope. Only ALL10 exact default WORDS/h2^-10. Packet exact8,
each endpoint exact3, helper14/tensors13/fresh33frames, nine unchanged WORDS,
actual RN(w+/-h), complement, every product/mean/criterion/rank/category/flag/
disagreement/formal-gradient and all metadata/copies bind. Actual endpoint scores4
plus means2 provide all6 differences, positive2h denominator and6 RN quotients;
actual central Raw and WeightGradient tensors supply saved state/gradient copies.
Required actual A1 passes plus0/minus1/central1 are bound, not differentiated.
`_prove_default_weight` independently establishes exact representability of every
primitive in the central/endpoints, real affine target endpoints, six real slopes
[2,-1,-2,1,1/2,-1/2], exact subtractions/divisions and all6 WORD identities.
Only THEN return ordered signed-p14d gradient report with targets6 and truncation,
rounding,residual all0. All other admitted states retain full RN record grading
but fail V3 scope; no fallback or RN120/native policy.

Actual parent packet source agrees with these eight/three/fourteen-field forms,
main Raw/WeightGradient copy roles and v3Plus/v3Minus prefixes. Deferred expected
failure reasons supplied to owner: an isolated setup-label mutation reaches
`record.steps[0].label: literal differs.`; null packet after valid default central
reaches `packet: ordered fields differ.`. These are source-derived reasons,
not observed query outputs.

### Exact three-project-file closure / function and code identities

CLI file `oracle/p14/iv58_exact.py` -> adjacent authority under cache identity
`_book_iv_p14_rubric_authority` -> readonly
`oracle/p13/generalization_authority.py` under
`_book_iv_p13_generalization_authority`. Those are the ONLY3 project code files.
CLI's module name is __main__ or its caller's import-spec name. Loaders resolve
from __file__, reuse the exact cached file identity, reject collisions, and on
failed new loads remove only their registry entry and re-raise the same error.
No IV54 task adapter/state/data/check aggregator is used. Only generic primitive
and explicit check_primitives code is called; readonly file was not modified.
Standard library: fractions, copy, importlib.util, math, pathlib, sys, json;
generic struct/math/Fraction; explicit CLI test also contextlib/io/unittest.mock.
No NumPy/Decimal/native/producer/canonical/TS parser dependency.

Declaring-module positional arities (defaults count; Graph includes self):

| Module | Functions / arities |
|---|---|
| rubric_authority | raw_state1, mechanisms1, _frame6, _helper_binding2, _texts1, _root_binding1, _fault_record1, verify_record2, _ordered3, _prove_default_weight6, verify_gradient3 |
| rubric_authority, explicit check/helper declarations | _exact2, _hand_state1, check_hand_anchors1, check_rounded_cases1, check_raw_guards0, check_prior_default1, check_fault_anchors1, check_first1, _rejected1, _edit_copy3, _reject_edit4, check_record_mutations2, check_v3_mutations3 |
| rubric_authority.Graph | __init__1, save5, op5, absolute3, rank4, passes4, category3 |
| iv58_exact | _pairs1, _constant1, _integer1, load_json1, _payload2, check_cli0, check_source_contract0, check_cli_contract0, main1 (argv optional) |
| generic54 primitives | require3, finite2, binary642, word1, fraction1, power_two1, nearest_even2, rn2, negative1, primitive3, bit_exact3, check_primitives0; Fault.__init__3, SemanticFault.__init__4 |

`iv58_exact.check_record_mutations IS authority.check_record_mutations`, likewise
check_v3_mutations; these are aliases, not duplicate wrapper check nodes. Authority
Fault/SemanticFault/require/binary64/word/fraction/rn/primitive/bit_exact ARE the
same generic objects. `check_source_contract` explicitly checks those identities,
cache-file identities, __module__, __globals__ identity, code.co_filename resolved
file, co_name and co_argcount for every top-level function/Graph method above.
It checks the two exception constructors' generic declaring code as well.
Nested named check helpers: check_raw_guards.rejected4 (authority);
check_cli_contract.verify2, gradient3, forbidden0+variadic args/kwargs (CLI).
Anonymous deferred mutation callbacks have lexical authority code; query lambdas
accept1 candidate, _reject_edit's rejection lambda accepts0. None is an import-
time check. Code identities here are authored invariants, not executed findings.

### Explicit check graph, baseline-FIRST hooks and CLI

Deferred `iv58_exact.main(['--self-check'])`:
1. Read hand fixture via load_json.
2. authority.check_first -> generic.check_primitives, check_raw_guards,
   check_hand_anchors, check_rounded_cases, check_prior_default,
   check_fault_anchors (in that order). Hand/prior paths use independent
   mechanisms/Graph/_exact/_hand_state and generic primitives, not IV54 task checks.
   Fault anchors call verify_record on the independent literal fault records,
   then _rejected for changed full reasons/status/code.
3. CLI.check_cli -> load_json/_payload; parser signed-zero/large-int/malformed/
   duplicate/non-JSON and 5000-digit integer-token known failure SOURCE.
4. CLI.check_source_contract (identity/arity/closure only).
5. CLI.check_cli_contract -> patched dispatch-only main calls, known Fault exit1,
   noarg/misuse2, zero implicit check nodes, unknown semantic/parser/resource error
   identity escape and explicit-self-check Fault escape. Stub contract-only
   reports test dispatch and are not successful numerical record baselines.

Separate deferred captured-actual hooks, NEVER called by self-check or a query:
- check_record_mutations(state,record) verifies the supplied COMPLETE actual
  baseline FIRST (including full unavailable when appropriate), then isolated
  structure/order/metadata/prose/alias/numeric/tensor/raw-WORD/copy changes.
- check_v3_mutations(state,record,packet) verifies the supplied actual central
  AND complete actual packet FIRST, then check_record_mutations and isolated
  packet keys/endpoints/full helper/trace/tensor/copy/flags/derivative changes.
  It also distinguishes corrupt-central/null-packet failure order.
Both use deepcopy/_edit_copy/_reject_edit/_rejected only after baseline grading.
They never fabricate a producer baseline. Explicit VALUE-zero changes are tested
for legitimate success; WORD raw-zero changes are isolated rejection cases.
These bounded mutations make no universal mutation-kill/physical provenance claim.
No ordinary import/helper/--verify/--gradient invokes ANY check_* node. The query
proof _prove_default_weight is required grading mathematics, not a self-check.

Strict CLI: --verify JSON|- exact {state,record}; --gradient JSON|- exact
{state,record,packet}; --self-check ALONE. No arguments exits2 by the signed
independent interface; it does not load defaults or run checks. Known query Fault
returns ordered status/chapter/code/reason JSON exit1, successful report exit0,
misuse exit2. Only JSONDecodeError and the narrowly scoped _integer int(token)
ValueError become INVALID_JSON. _integer retains literal -0, and the deferred
'9'*5000 case is an expected known parse failure. No broad semantic ValueError
catch; unknown parser/semantic/resource/identity errors escape. Explicit self-check
is outside the query Fault catch and publishes only mechanism status, never an
actual-baseline acceptance report. All checks remain UNRUN.

### Durable STOP / owner handoff

D2 final owned source is saved. No pending D2 binding, no idle wait/background job,
no next-Part work. Parent owns actual packet, tests, integration/registry/ledgers,
Git and chapter/Part source gate. Source57/66,285exercises,13wholeParts unchanged;
no acceptance increment. Do not begin XV before whole XIV source commit.
Runtime/import/discovery/AST/assertion/check/numerical/scratch/NumPy/TS/typecheck/
build/install/server/browser/Playwright/screenshots/a11y/offline/profile/training/
fixture-generation execution0. Git operations/mutations0. Nested spawn/resume/
delegation0; app-thread messages0. Only bounded text reads, manual mathematics,
authorized literal writes and native lead notices. Books I-III untouched by this
lane; integrity hashes/tests UNRUN. No push/merge/publication/license action.
Unverified risks: syntax, runtime, transport and cross-language integration await
owner-authorized validation; mathematical consistency alone cannot authenticate
physical execution or establish rubric validity. No extra features/dependencies.

Owner correction after D2 CLOSED, from independent test-source reviewer I: six explicit-entry guards used assert __debug__, which -O deletes. Owner replaced each existing guard with if not __debug__: raise AssertionError('Assertions must be enabled.'). Guarded entries remain authority check_first and the two baseline-FIRST hooks, plus CLI check_cli/check_source_contract/check_cli_contract; no new function or graph edge/signature change. Hook whole-baseline grading still occurs FIRST. Normal verify/gradient admission and require-based grading remain active under -O; no blanket refusal claim for ordinary queries or every directly callable internal terminal. I authors deferred optimized-mode entry tests. No execution.
