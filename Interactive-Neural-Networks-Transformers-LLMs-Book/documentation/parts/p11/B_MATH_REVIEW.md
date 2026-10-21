# Part XI packet B — independent D authority and handoff

CURRENT D2 HANDOFF: the final section below supersedes all historical D1 staging,
pending-schema and ten-path transfer statements in this retained derivation log.
D2 owns only the three authority sources, two fixtures and this note (SIX).
The actual complete-record binder is now connected; no RECORD_SCHEMA_PENDING
branch remains in authority code. D3 owns the four tests and its separate review
note; D2 has not written them. All execution checks remain UNRUN.

Stage D1: independent derivations recorded before inspecting any new A/B source.
All execution checks UNRUN. Source editing/manual mathematics only. No nested agents,
app messages, Git mutations, authored imports, Python, numerical scratch or test discovery.
Exclusive D ownership: oracle/p11/{sampling_authority,iv46_decimal,iv47_decimal}.py;
fixtures/p11/{iv46,iv47}.json; tests/unit/p11/{b_support.ts,iv46.test.ts,iv47.test.ts};
tests/unit/platform/p11b-python-parity.test.ts; this note. Old authorities remain read-only.

## Independent manual derivations (before new A/B)

Let M=4294967296 and a=1664525, c=1013904223. For integer seed s in [0,M),
q=(a*s) mod M, signedLow=q if q<2147483648 else q-M; the TS addition is
signedLow+c, and nextSeed=(signedLow+c) mod M. This equals (a*s+c) mod M.
Every integer in those expressions is exactly representable in binary64 (the
largest full product is below 2^53), and nextSeed/M is an exact dyadic binary64.
From seed0: low product0, sum1013904223, nextSeed1013904223. The next full
product+increment is 1687669940693298 = 392941*M+1196435762. Three times the
two states is respectively3041712669 and3589307286, each strictly below M,
so both uniforms are strictly below1/3. At seed M-1, signedLow=-1664525,
sum=nextSeed=1012239698. uint32 states require float64 integer-valued evidence;
passing them through a signed-int32 tensor would erase the original value.

Sampling ranks the actual saved scaled scores descending, with ascending public
ID for exact ties. For V5, compact IDs [97,98,512,256,257], tied top scores at
compact2/3 rank public256 before512. Greedy45 instead keeps compact2/EOS512.
For five equal scores and k3, retained compact indices are[0,1,3], not[0,1,2].
Division by positive temperature preserves exact-real order, but binary64
MIN_VALUE/4 rounds to zero; the sampler must rank its rounded divisions.

Write RN(x) for correctly rounded binary64, ties to even. Once the saved base
P values are independently enclosed, each is an exact rational input: mass is
m_0=0,m_(r+1)=RN(m_r+P[rank[r]]), then topKP[i]=RN(P[i]/m_k) for retained i,
zero otherwise. Top-p uses the same ranked order and the actual rounded running
sum, including the first crossing >=p; p=1 is an explicit all-k branch. Final
mass and finalP repeat those RN operations on exactly the retained topKP.
No tolerance is permitted for masks, subset identities, cumulative operands,
seed states, or selected IDs. Underflowed zero probabilities can be retained;
selection skips them and requires at least one positive entry.

CDF order is ascending public ID among retained entries, independent of rank.
With u in[0,1), the first positive entry satisfying u<cumulative owns the
half-open interval. Equality advances to the next positive interval. If every
positive candidate fails that strict comparison, the last positive entry is
selected with fallback=1; the saved cumulative is never forcibly set to1.
A one-candidate sampling decision still uses one draw; greedy uses zero.

For IV46 default [1,0,0], tau1,k3,p1, base P=(e,1,1)/(e+2).
Both later renormalizations use stored binary64 operands, so an ideal symbolic
P is an enclosure anchor, not permission to substitute a different computed
copy. Since e>1, exact-real P_a>1/3; the first u<1/3 gives a separated default.
At bounded raw extremes, scaled range[-160,160], exp argument>=-320 gives
positive binary64 tails; direct helper[0,-1000,-1000] may underflow tails to0.
At p1 all k entries remain even when a rounded prefix reaches1 early.

For generation, independently tokenize once with EOS off and reconstruct each
current observed prefix from that result and previously verified non-EOS IDs.
Validate its forward and choice before appending; never use the witness's next
context as authority. After append stop in order EOS, budget, next-context-cap.
An N3 input may emit a logical fourth ID but cannot make a T4 forward call.
A final emitted ID is pending output, with no invented row, logits or P.
Default prompt'a' and seed0 use contexts[97] then[97,97], logical[97,97,97],
generated[97,97], two draws/finalSeed1196435762, work1+2=3 and one generated
ID actually consumed. The two exact-real last-row a probabilities exceed1/3
(the all-a hidden row has positive first coordinate and opposing second
coordinate); both u values are strictly below1/3. Numerical enclosure must
still establish the finite/library margin. Stop TOKEN_BUDGET after emission2.
Greedy leaves seed0 unchanged. Strong EOS stops after one emission without
feeding EOS. N3/nonEOS/maxNew2 stops context after one emission. Budget1 wins
before context. Repeated a is valid and no retokenization is allowed.

## Conditional witness soundness and staged integration

Continuous graph enclosures are independent earlier Tiny Scalar/Interval and
Decimal120 sources. Validate every saved float and its metadata/copies first;
then use its exact Fraction value for each RN arithmetic/filter/CDF predicate.
A conditional witness proves that this implementation's actual continuous
results imply this exact discrete path. It does not prove every elementary
library takes the same near-boundary path. No ideal-path ID tolerance and no
black-box/canonical/production imports are allowed. BPE uses independent
ordered-record authority. Full forward57 tensors must bind to the reconstructed
current prefix before any emission is accepted.

Planned narrow CLI (implementation staged below; not yet an adoption claim):
`iv46_decimal.py --verify JSON|-` and `iv47_decimal.py --verify JSON|-` accept
exactly {state,record}; return an ordered structured verification report or
explicit nonzero failure. No query runs self-checks. No-args/--self-check assertions
live outside the JSON-fault catch. Optional --math is branch-conditioned.
A's ACTUAL ordered inventory and owner's adoption are required before final
ordered record binding; do not infer acceptance from the signed behavior alone.
D1 stages authority/hand fixtures; fresh D2 after lead closes D1 owns units/V5
and the full A/B/C/ten-answer/E-source review. This note will list exact remaining
work and a NO-WRITE handoff before context compaction.

## Early actual CLI/report contract for owner adoption

The source implementation uses `iv46_decimal.py` / `iv47_decimal.py`:

- no arguments or exactly `--self-check`: invoke that script's declared leaf
  assertions OUTSIDE the JSON/fault catch, then print its completion line;
- `--verify JSON` or `--verify -`: exactly one {state,record} envelope, strict JSON
  duplicate-key rejection. No implicit assertions. Return JSON on stdout;
- optional `--math [JSON|-]`: state/default independent continuous/RNG anchors,
  explicitly branch-conditioned, no implicit assertions;
- any malformed query, invalid witness, wrong branch/copy, or unsupported query:
  nonzero exit and ordered `{status:'verification-failed',chapter,code,reason}`.

For an independently invalid state, the only accepted record is EXACT ordered
`{status:'unavailable',code:<independent code>,reason:<nonempty actual string>}`.
No partial tensors, outputs, steps, texts or extra fields are accepted. Success
is ordered `{status:'verified-expected-fault',chapter,code,scope}` (exit0), where
scope is `complete-unavailable-record`. An invalid state never excuses a broken
unavailable record. Valid-state verification has a DIFFERENT eventual success
report `{status:'verified',chapter,scope,modelCalls,rngDraws,stepCount,tensorCount,
branchConditioning}`; scope is `complete-ordered-numeric-record`. No boolean is
accepted in a numeric field. Actual bool tensors are checked as booleans.

Until owner adoption of A's actual ordered inventory, valid-state record binding
returns nonzero `RECORD_SCHEMA_PENDING`, never a synthetic verification success.
This is an explicit D1 staging boundary, not a complete record-verification gate.
D2 must replace that boundary only after documented inventory adoption, then
implement and review EVERY actual numeric field, alias, tensor/provenance/text,
order and absent branch. CLI/report adoption alone does not adopt A's inventory.

## Independently checked owner boundary anchors

Manually multiplied:7306*m=31379031064576 and18851643*a=31379031064575,
so their difference is1 and the inverse is m-18851643=4276115653.
For s0=634785765, a*s0=1056616775486625; adding c gives
1056617789390848=246013*m exactly. Therefore next(s0)=0. Since a is odd,
next(s0+m/2)=m/2: seed2782269413 gives u=.5. Its next draw is3161387871/m,
another state above signed-int32. On raw[0,0,-1],k2,p1, equal stored P_a=P_b=x
and exact doubling2x give two exact .5 quotients. The half-open predicate must
chooseb98 at u=.5. Derived[-1000,0,0] with s0/u0 skips zero a and choosesb.
These are now handmade fixture anchors; no numerical program was executed.

The defensive fallback flag/policy remains real. There is deliberately NO
fabricated positive-fallback fixture. With <=5 nonnegative terms and normalized
positive retained mass, the loose64*2^-53 CDF error bound is much smaller than
the LCG gap2^-32. A fallback1 test requires an independently valid reachable
state/seed proof; an arbitrary u1 or mutated probability is an INVALID witness.

## Owner follow-up semantics retained for D2 binding

Exported samplingOptions must validate its V argument FIRST as an actual finite
integer3..5, then inspect exact option descriptors, then validate temperature,
topK,topP,seed. D's independent options() now applies this V guard. Future unit
sources must cover VNaN/Infinity/bool/2/3.5, including invalid V with invalid
options so fault precedence is checked, plus the valid3 case. No old helper is
modified. A owns its guard correction; D does not write A files.

For IV47 EVERY emission must additionally retain raw MODEL P at that call's
last row AND actual selected compact row. Sampling FinalP is a second, distinct
selected-policy probability; temperature BaseP is a third distribution. Never
substitute the greedy NextProbability when sampling chooses another row. Greedy
retains actual modelP, consumes zero draws and has no phantom sampledProbability
or filter arrays. Owner's clarification preceded first A-inventory adoption;
D2 must wait for actual adopted names/order and check all three copied values,
shape/class maps, traces/tensors/summary/view/teaching/exercise uses. The early A
source read by D still used a single selectedProbability for policyP and is NOT
the final adopted probability inventory.

Seed grid disclosure: LCG uniforms lie on the finite2^-32 dyadic grid and follow
a deterministic pseudorandom stream. Do not claim independent continuous draws,
exact empirical frequencies, learned language quality or a universal cross-library
sequence. Teaching author/owner owns the prose; D2 reviews the final source.

## D1 bounded NO-WRITE handoff — 2026-10-22

D1 STOPPED WRITING after this checkpoint. Lead must CLOSE D1 BEFORE assigning
fresh D2 the exact same ten D paths. Zero nested agents, resumes, delegates,
app messages, Git mutations, imports or runtime/numerical execution. No E2E
ownership. No whole-Part source gate is claimed. Reviewed D1 operand/manual work:
SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED. ALL execution checks UNRUN.

### Exact authored paths and current stage

1. oracle/p11/sampling_authority.py: independent exact Fraction RN, strict raw
   validation, V-first options guard, exact LCG, stable continuous graph, saved
   distribution operand checks, exact filter/CDF evidence, expected-fault record
   verification, strict JSON parsing and adopted CLI/report implementation.
2. oracle/p11/iv46_decimal.py: actual chapter CLI and deferred leaf assertions.
3. oracle/p11/iv47_decimal.py: actual chapter CLI and deferred leaf assertions.
4. fixtures/p11/iv46.json: handmade defaults/seed/boundary/filter/guard anchors.
5. fixtures/p11/iv47.json: handmade loop/stop/pending-tail/guard/three-P anchors.
6. documentation/parts/p11/B_MATH_REVIEW.md: this independent derivation and transfer.

The other FOUR owned paths remain UNCREATED for fresh D2/D3:
tests/unit/p11/b_support.ts; tests/unit/p11/iv46.test.ts;
tests/unit/p11/iv47.test.ts; tests/unit/platform/p11b-python-parity.test.ts.
No existing p11a/all-parts helper or old authority was changed.

IMPORTANT actual interruption state: the last completed write before the human
bounded-transfer correction appended an UNUSED, UNREVIEWED binder fragment to
sampling_authority.py starting at `def numeric_record` (Witness collector,
saved-library helper, bind_forward_graph and fixed verify_forward). This fragment
has NOT been connected to verify_record. It is not a full ordered binder, source
gate, or coverage claim. D2 must independently inspect/repair/use or remove that
fragment; do not assume the owner's earlier ~500-line operand review covered it.
The reviewed operand core was preserved. The shared deferred leaf entry point
is restored at EOF; no check was executed.

`verify_record` STILL returns explicit nonzero RECORD_SCHEMA_PENDING for EVERY
valid state. This is honest staging, not rejection of A's now-adopted inventory.
Invalid-state expected-fault witnesses use the fully authored distinct exit0
verified-expected-fault report; malformed/wrong/partial/reordered fault records
fail. No valid state is silently accepted as an unavailable result. D2 MUST
replace the staging boundary with complete independently validated binding before
the whole-Part gate. Units/V5 must never treat RECORD_SCHEMA_PENDING as success.

### Adoption and full remaining D2 work

Owner has now adopted A's ACTUAL complete numerical inventory, including V-first
samplingOptions, exact10/33 raws, 39 sampler tensors, IV46 root/IV47 text root,
all real ordered steps/outputs/tensors/provenance/texts and distinct model/base/
policy P at the SELECTED compact row. D1 read complete current B_AUTHOR_NOTES
and current generation.ts after this adoption. The earlier single-probability
source observation above is historical and superseded. Numerical binding may
now proceed; no further invented schema or generic interpreter is needed.

1. Inspect the complete current A sampling/generation/wrappers and adopted note
   again. Finish exact ordered sampler records (all39 tensors) and IV46 full
   root40 tensors. Check every step operand/output, mask/map/cumulative/RNG
   predicate/metadata/provenance/precision/flattened alias/absent branch against
   independently validated values. Use the staged per-primitive RN authority,
   never production/canonical imports, TS parsing or a sample-path tolerance.
2. Complete IV47 binding: independently obtain the ENTIRE BPE ordered record via
   read-only tokenizer_record; reconstruct current prefix from the actual
   independent prompt and PREVIOUS VERIFIED emissions; verify that prefix's
   entire old independent forward/57 tensor graph BEFORE choosing/appending.
   Finish exact floating copy links and primitive checks, all call scopes,
   selected raw ModelP versus temperature BaseP versus final PolicyP, all
   conditional/absent greedy fields, seeds/draws, EOS→budget→context, consumed
   IDs, pending tail, counts, learned-rule reverse decoder, texts and aliases.
   Check no unprocessed terminal tail has invented neural evidence. Determine
   exact full-step versus numeric-projection handling; the unused fragment
   accepts uniform full steps (prose nonempty) or the established numeric
   id/inputs/outputs projection, and compares tensor metadata/root texts in full.
   This policy still needs D2 review against the signed full numeric contract.
3. Retain exact bool rejection in every numeric field; only actual bool-typed
   tensor masks accept bools. Keep Decimal/Fraction exact singleton/copy/zero
   handling and truthful tiny-positive/cancellation/outward-enclosure premises.
   No library zero shortcut, no widened discrete tolerance, no guessed path.
4. Finish/expand leaf authority assertions and negative complete-record mutations:
   rank/public tie, p1 tail, first crossing, masks, CDF equality, seed/draw count,
   bool coercion, wrong current prefix/forward metadata, stale P copies, wrong
   pending tail/count/stop, extra phantom greedy arrays, all ordering/provenance.
   Retain the real defensive fallback flag; NO fabricated fallback1 fixture.
5. Author the FOUR owned unit/V5 paths after actual final schemas; verify BOTH
   canonical and TS actual paths independently on EVERY state. Cross-language
   exact path equality only where independent branch margins are established.
   Cover valid defaults/full replacement JSON/stdin, malformed/duplicate JSON,
   noargs/explicit check modes, no implicit query checks, direct-helper guard
   precedence (including VNaN/Infinity/bool/2/3.5), ordinary array/descriptors,
   raw inactive fields, strict state, immutable detached snapshots and uint32
   exact integer-valued float64/precision0 evidence. Keep old45 smooth V3 source
   read-only; no new discrete V3 claim. Owner may dispatch D3 for remaining test
   source only after closing the predecessor and transferring ownership.
6. Read complete FINAL A/B/C and all ten ACTUAL questions/prompts/options/answers/
   corrective explanations/live branches, plus fresh E source when published.
   Independently audit math/answers, canonical raw closure/check declaration
   graph, accessible actual-record projections, selectors, no phantom branches.
   Owner owns registry/manifests/ledger/inventory adoption/review/Git; request
   narrow fixes through this owned note/final handoff, never app messaging.

Owner-adopted manual source counts: IV46 helper19/default21 total steps and
40 root tensors (39 sampler). IV47 default236steps/227tensors; greedy198/147;
tighter whole-source bound436. These are source/manual counts, NOT execution.

Owner-adopted UI/exercise inventory (D2 independent full source review PENDING):
IV46 IDs sampling-order,live-filter-shapes,live-cdf-and-rng,live-score-public-order,
half-open-boundary-transfer; zero-based answers[1,2,0,2,1]. Q3 fallback0/1 wording,
Q4 computed tie/unique branches, Q5 exactu.5→b. IV47 IDs generation-loop-meaning,
live-emitted-consumed-work,live-selected-probabilities,live-stop-and-pending,
fixed-boundary-repetition-transfer; answers[0,2,1,0,2]. Q3 distinguishes three
sampling probabilities/greedy modelP, Q4 actual EOS/context/budget, Q5 fixed BPE
[256,256,256] with no retokenization. Actual selectors IV-46-class and IV-47-call,
position,key,class; IV-47-sample-class exists only for sampling. Owner adoption
is relayed here, not falsely reported as D's independent final answer review.

### Added non-greedy THREE-probability fixture

Fixture `non-greedy-three-probabilities` uses all E0, only b1=1, temperature2,
k2,p1,seed634785765,maxNew1. Every hidden/readout product is zero, so raw logits
are EXACT[0,1,0]. Greedy row1 is b, but rank b then a with u0 chooses a/row0.
The independent exact-real anchors are raw ModelP_a=1/(e+2), temperature BaseP_a
=1/(sqrt(e)+2), final PolicyP_a=1/(sqrt(e)+1). They are strictly increasing in
that order. Actual binary64 values must first pass continuous enclosures and
then every saved copy must match EXACTLY; do not substitute the symbols as
stored floats. One call, one emission97, finalSeed0, decodedaa, budget stop,
no emitted token fed to another call. The fixture explicitly declares stale
ModelP-from-greedy, ModelP-from-policy, BaseP-from-model and summary/tensor-copy
negative mutations for D2/D3 test authoring. It matches C's actual worked state.

NO-WRITE: D1 will not make further edits after this handoff. All execution checks
remain UNRUN; source review is not runtime acceptance, freeze or release.

## D2 FINAL six-path source handoff — 2026-10-22

IMPLEMENTATION COMPLETE — UNVALIDATED — OWNER VALIDATION REQUIRED.
SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED.

D1 was CLOSED before this exclusive six-path transfer. D2 retained its real
Fraction quotient/remainder RN/ties-even/subnormal code, continuous library
enclosures, exact filtering/RNG evidence, strict raw guards, fault/CLI mechanics
and handmade fixtures. The disconnected forward fragment was reread, repaired
and connected to the complete adopted ordered record adapter. No placeholder,
generic successful trace acceptance or synthetic full successful record remains.
This bounded implementation review is not the whole-XI independent source gate.

### Exact authored paths; none remaining in D2 scope

1. oracle/p11/sampling_authority.py
2. oracle/p11/iv46_decimal.py
3. oracle/p11/iv47_decimal.py
4. fixtures/p11/iv46.json
5. fixtures/p11/iv47.json
6. documentation/parts/p11/B_MATH_REVIEW.md

All reads/edits used the existing locked BookIV worktree. Every shell command
had the full absolute BookIV working directory; every sibling write used
require_escalated with an authorized BookIV source-only reason. No production,
canonical, old independent, p11a/all-parts helper, unit/platform/E2E, shared
registry/manifest/ledger, protected reference or Books I–III file was changed.
No Git mutation, new worktree, spawn/resume/delegation, nested agent or app
message occurred. Owner alone controls integration and Git.

### Actual adoption and reads

Read the ENTIRE signed dispatch first, full B_MATH_REVIEW and actual D1 authority,
owner adoption in INTEGRATION_REVIEW, complete B_AUTHOR_NOTES and the actual four
A numerical cores. Read master/execution/authoring/numerical contracts and exact
IV46/47 curriculum entries. Reused actual readonly old inference forward,
forward_record, tokenizer_record, old Tiny Scalar/Interval/Decimal120 graph,
tensor serializer, native-codec/Counter BPE records and strict scalar decoder.
The authority imports ONLY those independent earlier sources, never production,
canonical, TS parsing, a black-box sampler or an ideal fixed generation path.

Owner adopted A's V-first guard/raw10/raw33/complete ordered schema/three-P
inventory and early CLI before this final binding. Read final B canonical
handoff in full after Banach CLOSED, including actual raw closure3/11, json
import/uniform spelling corrections and declaring-check graph. Inspected actual
readonly Python Tiny/choice/head/component library call sites for the owner's
same-implementation copy obligation: math.exp/log/sqrt and deterministic ordered
scalar operations agree with the corresponding JS Math operations within each
implementation. Read final C teaching note and both final MDX sources after
Ampere CLOSED, including maintained raw panels, paper math, non-greedy three-P
example and real question outlines. No new production API or numerical-radius
change was required. Full final independent A/B/C/ten-question/E review remains
reserved for the later owner/D review; reading their inventories is not that gate.

### Complete numeric binding and copy obligations

Public --verify first validates independently the raw state. An invalid state
requires EXACT ordered status/code/reason unavailable evidence and the correct
independent code, with a nonempty actual reason string; no partial defined data
is accepted. A valid state cannot be reported as a successful unavailable record.

The valid public record requires exact ordered root fields and EVERY actual
six-field step: id,label,equation,explanation,inputs,outputs. Prose fields must be
actual nonempty strings. Deleted labels, all-projected steps and mixed forms
are rejected before numerical binding. Only AFTER that guard is there a PRIVATE
id/inputs/outputs projection for independent mathematics. No alternate projected
public query is authorized. Root texts, tensor metadata/provenance, shapes,
dtypes, precision, ordered values, all numeric step operands/results, flattened
outputs, summaries, aliases and absent branches are compared in full. Numerical
booleans are rejected; only the inherited Attentionallowed tensor is actual bool.
Step prose is structurally checked; wording is reviewed in source rather than
used as a mathematical oracle or forced identical across TS/Python explanations.

46: RawZ keeps all five validated fields. Scaled logits are independent exact
per-primitive RN divisions. Actual base library outputs must lie in the old
independent continuous graph and exact-operand library enclosures. Deterministic
repeated elementary calls at the same operand must agree exactly. Base maximum
and compact greedy metadata use actual saved logits, including winner-P gather.
All subsequent rank maps, top-k masses/divisions, visited nucleus crossing/
continue flags, p1-all-k, final mass/divisions, public-ID CDF, positive/strict-<
selection/fallback, int32 maps and float64 uint32 RNG evidence are independently
derived exactly from those validated actual operands. All39 helper tensors,
RawZ, every step/summary/copy and no-text root bind in actual source order.

47: Reuse the ENTIRE old independent tokenizer_record (all training, encoding,
native Unicode/UTF8 scalar evidence, rule metadata, reconstructions and texts).
Cross-check its actual prompt against independent Counter tokenization. Rebuild
each current prefix from that prompt plus PREVIOUS VERIFIED non-EOS emissions.
For each call bind the entire old independent forward/forward_record graph,
all57 tensors and all numerical steps/metadata, then enforce each fixed RN
primitive over actual saved operands. Scalar identity groups bind exact copies;
explicit attention row-P-to-mixture/tensor links close independently recreated
old serializer nodes. Readout Y/U/bias/logits/class maps, actual saved winner
maximum, shifts/terms/denominator/logS/LSE/P/Next rows/IDs/probabilities have
explicit exact copy predicates after enclosure. No loose interval substitutes
for a mutable alias or invented logit.

Sampler InputLogits binds EXACTLY to the actual call's final Logits row. Raw
selectedModelProbability gathers actual P[lastRow,selectedRow], even for a
non-greedy emission. Selected temperature BaseP and final PolicyP remain distinct
sampling-only saved values. At temperature1 full sampler BaseP MUST equal that
same implementation's actual last raw modelP exactly: division by1 is identity,
and maximum/subtraction/exp/ordered sum/division use the same primitives and
library. At other temperatures no such identity is imposed. Across recomputed
calls, the retained old-prefix Y/Logits/P MUST agree exactly. Causality preserves
all allowed operands; extra forbidden terms/products are numeric zeros, so
ordered additions preserve these values. Signed-zero spelling remains equivalent
under the prior numeric policy. No counterexample was found in actual control/
dataflow. This does not assert equality between different positions or between
different elementary libraries.

After exact verified choice, append one real ID; evaluate every predicate and
stop EOS→budget→next-context-cap. Only continuation updates the observed prefix.
Greedy creates no filter/RNG/probability placeholders and draws0; sampling draws1
per emission, including a single candidate. Work, full T*T scores, consumed flags,
pending tail/position, actual call scopes and absent call1 are exact. Final strict
inverse uses independently learned rule expansions and native-codec scalar
records; EOS is stripped only on actual EOS stop. All outer tensors/texts and
every ordered summary/flattened alias bind to this path, with no extra tail call.

### Final CLI, report and deferred assertion contract

- iv46_decimal.py / iv47_decimal.py: no arguments or exactly --self-check runs
  ONLY its declared leaf source_self_check OUTSIDE the JSON fault catch, then
  prints completion. Queries/imports invoke no declared check.
- --verify JSON or --verify - accepts exactly {state,record}; duplicate object
  keys at every depth and non-JSON constants are rejected. Complete replacement
  state only; unknown/missing envelope fields fail.
- Valid full witness: ordered status,chapter,scope,modelCalls,rngDraws,stepCount,
  tensorCount,branchConditioning. Status verified, scope
  complete-ordered-numeric-record. IV46 modelCalls0/rngDraws1. IV47 counts follow
  only actual verified calls and strategy.
- Independently invalid state with correct complete fault witness: ordered
  status,chapter,code,scope; verified-expected-fault/complete-unavailable-record.
- Broken witness/malformed JSON/schema/nonfinite/bool/copy/predicate: nonzero,
  ordered status,chapter,code,reason with verification-failed, never exit-zero
  unavailable masquerading as verification. Missing indexed evidence also gets
  structured failure. Assertion failures in explicit checks are not swallowed.
- --math [complete-state-JSON|-] supplies independent continuous/RNG anchors and
  marks branch conditioning. It imposes no universal near-boundary sequence and
  invokes no self-check. Encoded Scalar zero/error spellings are preserved.

Three owned source_self_check leaf declarations: shared sampling_authority,
iv46_decimal and iv47_decimal. Shared source covers RN midpoint/subnormal ties,
LCG preimages/maxseed, public-ID ties, rank masks, p1 tails, positive support,
half-open equality/u0, V-first errors, exact base arithmetic and inconsistent/
bool copies. Wrappers retain handmade raw/fault/seed checks and reject partial
or unavailable witnesses for valid states. None calls another declared check.
There is NO synthetic successful complete-record assertion.

Additional explicit check_record_mutations(chapter,state,record) is deferred
assertion SOURCE taking a caller-supplied ACTUAL full TS or canonical output.
It is not a noargs leaf, query form, fixture generator or implicit invocation.
It first verifies that supplied baseline, clones it without mutating the caller,
then rejects deleted-label/all-projected/mixed forms, numeric bool and wrong
fallback. For47 it changes ONLY the LAST SelectedModelProbabilities tensor cell;
all forward/prefix/sampler/decision/summary evidence remains unchanged until the
outer exact copy check. Separately it exercises verify_recomputed_prefix directly
with an adjacent old-prefix point inside its independent continuous enclosure,
so an earlier local alias guard cannot mask absence of cross-call equality.
D3 may use these sources on both actual implementations after clearance.

Packet-B independent closure: EIGHT declaring files/NINE declared checks:
new shared+two wrappers (3 leaves), old inference (1 leaf), old Tiny (1 leaf,
already precision-decorated), old UTF8 (1 leaf), old IV39 (1 declaration) and
old BPE (self_check plus boundary_self_check). SEVEN explicit calls are the
three new leaves, old inference/Tiny/UTF8/IV39; IV39 alone reaches both old BPE
checks nested. Count resolved (file,function), not loaded instances. The entire
XI closure additionally has the two unchanged IV44/45 wrapper leaves, giving
10 declaring files/11 checks, nine explicit plus the same two nested edges.
No check in either graph was called here. Final canonical graph is DIFFERENT:
eight files/eight checks, seven explicit plus only old IV39→BPE nested once,
exactly as B's final adopted note documents. Raw display closure remains3/11.

### Handmade fixtures, premises and remaining independent work

Both fixtures preserve all D1 literal raw/seed/filter/stop/context/boundary cases.
The allE0/b1=1/tau2/k2/p1/seed634785765/maxNew1 three-probability case was already
present and is retained: greedyb98, actual u0 choosesa97; raw1/(e+2), temperature
1/(sqrt(e)+2), final1/(sqrt(e)+1), one call, no consumed generated ID. The
hand-derived half-uniform case keeps final[.5,.5,0]/CDF[.5,1] and choosesb; the
derived[-1000,0,0]/u0 case skips zeroa. No positive fallback1 is invented. New
fixture contract/mutation inventories name the full public schema, aliases,
same-implementation copy obligations and caller-supplied actual-output assertions.
No fixture numerical record was generated or executed.

Manual counts retained: sampler2V+13<=23/39tensors, IV46 2V+15 (default21) /
40tensors; IV47 samplingdefault236/227, greedy198/147, worst bound436<480<512.
These are source counts, NOT observations. Continuous acceptance remains
conditional on 4ulp for ALL elementary libraries, nearest binary64, gradual
underflow, separate products/additions/no FMA and the independent graph bounds.
No library-at-zero exact shortcut or radius widening was added. Future TS
consumers must preserve exact Decimal zero spelling BEFORE Number conversion;
rounded-to-zero conversion cannot justify a singleton or copy exception.
Exact masks/IDs/copies are never relaxed by these conditional premises.

D2 has NO remaining implementation file in its six-path scope. Remaining owners:

- D3 ONLY tests/unit/p11/{b_support.ts,iv46.test.ts,iv47.test.ts},
  tests/unit/platform/p11b-python-parity.test.ts and
  documentation/parts/p11/B_TEST_SOURCE_REVIEW.md. Author full actual TS/canonical
  positive/negative/CLI/guards/check-graph/V5 cases; no pending-schema success,
  projected public record or universal near-boundary ID equality. D2 wrote NONE
  of these five paths. Full final ten-answer/A/B/C/E independent review stays
  with the later owner-designated source reviewer, not an implied D2 gate.
- E ONLY tests/e2e/p11/{b_support.ts,iv46.spec.ts,iv47.spec.ts} and
  documentation/parts/p11/B_BROWSER_TEST_SOURCE_NOTES.md; native/browser/a11y
  behavior remains unexecuted. D2 has not reviewed finished E as a gate.
- F ONLY documentation/parts/p11/B_INTERVAL_AUDIT.md; its final independent
  arithmetic/copy/enclosure audit is separate and pending at this D2 handoff.
- Owner: adoption, shared registry/oracle manifest/ledger, inventory/review,
  whole-Part source gate and Git. No registration/commit is claimed by D2.

### Exact NO-WRITE boundary

D2 stops ALL writes NOW, before context compaction. This is the exact six-file
NO-WRITE handoff. Lead must CLOSE D2 before fresh ownership of any of these paths.
No self-resume, nested agent, delegation, app-message workaround or background
work is authorized or claimed. Zero nested agents; zero author Git mutations.

ALL checks UNRUN: imports/modules, test discovery/tests, Python/NumPy/numerical
scratch/oracles/fixture generation, V0–V6, TS/typecheck/compiler/build/install/
server, browser/Playwright/screenshots/a11y/offline, bench/profile/training.
Only source reading/manual math/text editing occurred. IV08/25 remain
SOURCE-PROTECTED, NOT runtime-frozen. No pass/runtime acceptance/freeze/release,
push/merge/deploy/licensing claim. Ordinary syntax/behavior/library/platform
risks remain unmeasured until the human authorizes execution.
