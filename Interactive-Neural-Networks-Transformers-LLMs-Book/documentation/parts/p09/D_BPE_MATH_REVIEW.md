# IV39 independent mathematics and assurance

Status: independent derivation written FIRST, before reading new A/B production.
Baseline: 6f8aabe589b3258cf2defaf0e5d1fd9a8bc6b9a9.
SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED.
All imports/assertions/tests remain UNRUN; no runtime acceptance is implied.

## Scope and independence

D owns only oracle/p09/bpe_authority.py, oracle/p09/iv39_integer.py,
fixtures/p09/iv39.json, tests/unit/p09/b_support.ts,
tests/unit/p09/iv39.test.ts, tests/unit/platform/p09b-python-parity.test.ts,
and this note. No E2E, shared, old-Part or protected-reference writes.
Existing utf8_authority.py may be reused read-only: its native strict stdlib
UTF-8 codec is independent of the canonical hand-written codec. No NumPy,
production import, fixture generator, evaluation or numerical execution.

## Independent mathematical derivation

Let s be a finite list of token IDs. Frequency of (a,b) is the cardinality
of {i: 0 <= i < len(s)-1, (s[i],s[i+1])=(a,b)}. These positions overlap.
Winner is min over keys (-frequency,a,b), with numeric lexicographic IDs.
Every frequency >=1 is eligible. Empty/singleton lists stop; there is no
frequency-two threshold. Fresh counts are necessary after each replacement.

Replacement partitions the old list from the left: consume two entries on
a match, otherwise consume one. For aaaa, aa has frequency 3 but only the
matches at old positions 0 and 2 are replaced, yielding [256,256]. For abba,
(97,98),(98,98),(98,97) have frequency one; (97,98) wins numerically.

Rules name fresh IDs 256+r and use bytes or earlier rule IDs only. Induction
on rank gives a finite, nonempty byte expansion for every ID. Replacing
(a,b) by its new ID preserves concatenated expansion exactly, so training
and encoding are lossless. Partial UTF-8 scalar pieces are allowed; decoding
is strict only after all bytes are concatenated. No normalization, case
folding, whitespace splitting or replacement-character decoding is valid.

Target encoding applies rules in increasing rank, with the same leftmost
nonoverlapping replacement. A later rule emits a fresh higher ID, never an
earlier operand, and consumes a contiguous pair without dropping its entire
span. It cannot create an earlier matching pair. Therefore a single full
pass for each rank agrees with repeatedly selecting the lowest active rank.
This proves rank application, not longest dictionary-prefix encoding.

Default: corpus abab -> [97,98,97,98], counts ab:2, ba:1; rank0 ab->256,
training [256,256]. Rank1 (256,256):1 ->257, training [257]. Expansions are
256:[97,98], 257:[97,98,97,98]. Target ababab -> [256,256,256] -> [257,256],
recovering exactly six bytes. Optional EOS512 is appended only to the final
target tail, never to the training corpus or learned rule operands.

Rank counterexample: corpus 'bc bc ab' has eight bytes. Initial bc and c-space
each have count2; (98,99) wins. Rank0 bc->256 leaves
[256,32,256,32,97,98]. Rank1 (256,32):2 ->257 leaves [257,257,97,98].
Rank2 ab->258 wins the three count-one candidates numerically and leaves
[257,257,258]. Target abc becomes [97,256] at rank0 and stays there.
Longest-prefix encoding would choose [258,99], proving a different rule.
Budget4 adds rank3 (257,257)->259 and training [259,258].

## Complete all-k trace proof (signed clarification)

For k ACTUAL merges, 0<=k<=4, the r-th training list has length <=24-r.
Adjacent count records <=L-1, winner comparisons <=L-1, selection1,
replacement records <=L-1: total <=3L-2. Rule concatenation has its own
record. Summing training gives <=70k-3k(k-1)/2, concatenations <=k.
The two source scalar encoders contribute <=48. Target scans contribute
<=24k. Training final token count <=24-k; target final count excluding EOS
<=24. Both decoded scalar counts <=24 each, so token expansions plus scalar
decodes <=96-k. Setup/final2, EOS append/strip2, terminal stop at most1.
Total <=149+94k-3k(k-1)/2, namely [149,243,334,422,507]. Successive
increments are 94-3k>0; the maximum is 507<512. In particular 92 is NOT a
uniform decode bound: it applies only at k=4. Empty/singleton training has
at most one real stop record. No fabricated no-match or per-field stages.
All tensors are nonempty 1D int32, precision0, named axes, dimensions<=64;
pair candidates<=23, rules<=4, each expansion<=24. No ragged padding.

## Trust boundaries and planned source checks

Exact state keys/order are corpus,text,merges,eos. Check raw string types
and all numeric fields before corpus then target Unicode semantics. For
each string: early UTF16-unit bound24, strict surrogate rejection, then
UTF8 byte bound24. Numeric nonfinite errors precede Unicode/size errors.
Budgets0..4 distinguish requested from actual rules. Empty corpus means
byte fallback; empty target means [] or [512]. Raw drafts are preserved.

Decoder validates dense IDs<=25; at most4 sequential rules, operands only
bytes/earlier IDs, no duplicate pairs, cycles, wrong namespaces or inactive
merge IDs. Enforce decoded bytes<=24 and exactly one required trailing EOS.
Helpers reject booleans, enormous integers, malformed UTF8 and sparse or
accessor arrays without running getters. Native codec preserves BOM/NUL,
combining marks, noncharacters, supplementary scalars, case and spaces.

V1 hand literal fixtures; V2 Counter/combinatoric count truth plus a distinct
functional replacement and acyclic expansion; V3 discrete N/A (no gradient);
V4 strict native UTF8 and metamorphic identities; V5 all ordered numeric
records/tensors/texts, exact zero tolerance, no prose-value comparison.
Tests will cover budget0..4, stops, raw states, Unicode/errors, bad IDs/rules,
snapshots, max24/507 caps and canonical helpers, but execute NONE now.

## Serialization and final source-review gate

Await the owner's adoption of A's FIRST complete ordered helper/record/
tensor/text inventory before binding schema adapters. Then inspect actual
A/B/C sources, the five actual exercise answers including live no-rule
branches, and the lead-owned TextLessonLab extension. Confirm IV37/38
default labels and state order survive, and IV39 labels Training corpus /
Input text, byteBound24, raw drafts/all-fields validation and grade clearing.
No final review or adapter completion is claimed at this initial checkpoint.

Additional independent tie anchor (owner signed): bbaa encounters bb=(98,98),
ba=(98,97), aa=(97,97), each once. LAST-encountered aa wins numerically;
rank0 gives [98,98,256]. This discriminates insertion-order ties. The third
bc bc ab rule also discriminates numeric tuples from sorted string keys:
(97,98) is smaller than both (257,257) and (257,97).

Owner trust-boundary clarification: BPE arrays/objects require OWN DATA
indices/fields, checked by descriptors before reads. Reject accessors without
calling them; preserve old IV37/38 helpers unchanged. Replacement positions
are CURRENT TOKEN indices, not original byte offsets. Save position, consumed
and nextPosition; byte expansion width is a separate quantity. The overlap
literal spans are [position,consumed,nextPosition]=[0,2,2],[2,2,4].

Owner ADOPTED the revised complete FIRST numerical inventory after removing
redundant per-count/per-position prefix tensors and adding actual leftByteN /
rightByteN concatenation operands. Final D binding uses that revision:
complete initial/per-rank Before/After/final IDs, complete sorted final pair
columns, source descriptors, rule columns/bytes, both actual decoded bytes;
no TrainRrCountp or ScanBefore/After tensors. -1 is declared absence only.
V5 compares all ordered numeric fields/tensor metadata/provenance/texts;
independent narration intentionally differs. Signed-zero values compare as
exact arithmetic integers using ===; no tolerance or Object.is distinction.

Additional manual transfer anchor: corpus é has ONE scalar but TWO byte
IDs [195,169]. With target é,merges4,eos0 it learns rule256=(195,169),
corpus/target [256], actualMerges1, summary[2,2,1,1], then one early stop.
Too-short means fewer than two current BYTE tokens, never fewer than two
Unicode scalars or visible characters. The corresponding literal is authored.

Independent default recount: source scalar encoders4+6=10; training round0
3 counts+2 comparisons+1 selection+1 concat+2 replacements=9; round1
1+1+1+1+1=5. Target scans3+2=5; corpus decode1 expansion+4 scalar=5;
target decode2 expansions+6 scalar=8; setup/final2. Total44. Tensor count:
source descriptors12+train initial1+two rounds*(candidate3+Before/After2)=23,
corpus final1+rule columns3+rule byte lists2=29, target initial1+rank lists4
+target final1=35, decoded byte lists2=37. EOS adds emit+strip2 operations,
no tensor ID; requested3/4 adds one stop. Thus44/46 or45/47 steps,37 tensors.
These are manual literal/source assertions, never observed execution.

Vocabulary cardinality clarification: vocabularyItems=257+k counts possible
items (bytes256, k rules, EOS1), not maxID+1. EOS512 leaves numeric gaps;
these public names are not automatically dense embedding row indices. A later
language-model lesson must explicitly map IDs to compact rows. No embedding
implementation belongs in this packet. The source assertions keep the actual
cardinality separate from the EOS ID and decoded content length.

## Final independent A/B/teaching and renderer source review

SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED.

Read the complete adopted current A bpe.ts/iv39.ts, full final IV39Lab,
BPEView and bpeControls, and the complete original numerical inventory plus
final A handoff/question/selector additions. Read B's complete bpe_reference.py,
iv39.py and final B note, including both authored source_self_check functions.
Read the complete C chapter and its final actual-exercise/helper additions.
Read the lead-owned TextLessonLab extension and its committed HEAD version,
plus unchanged text/unicode helpers and prior IV37/38 defaults/controls.
Every read is text inspection; no module, question function or codec was run.

No remaining mathematical, ordered numerical-field, tensor-provenance,
text-label or actual-question blocker was found in these inspected sources.
This is not V5 execution or runtime acceptance. A/B/C final handoffs declare
no further writes. C is complete per the native collaboration status; its full
final teaching note was read and matches the actual inspected chapter and
five-question source. A/B were closed by the lead; D spawned/resumed none.

A and B count overlapping windows, compare final frequencies in numeric tuple
order, select frequency-one candidates, concatenate actual earlier expansions,
replace left to right without overlapping consumption, and apply target ranks
in order. The independent authority instead uses Counter/combinatoric prefix
cardinalities and functional tuple partitioning. Its best-at-each-prefix is
min(-count,pair), separately establishing every comparison's winner. Native
strict UTF8 supplies bytes and real decoded strings; quotient/remainder yields
payload/reverse-accumulator/UTF16-unit records without production bit shifts.
Every actual expanded decoder byte list is retained independently before
string equality, never replaced by an input copy or hardcoded success flag.

Full ordered V5 source binds root and summary order, EVERY step numeric input
and output and flattened alias, all tensor IDs/axes/shapes/dtype/int32 values/
precision0/provenance, and all original/decoded/piece-label/expansion/stop text.
Only independent narrative wording differs; complete step keys and nonempty
narrative strings still have assertions. Empty arrays omit tensors but keep
valid empty text arrays. No partial/ragged/padded snapshot representation.

State validation precedes text semantics across both strings and controls.
Own data descriptors precede caller field/index reads in the new BPE guards;
old IV37/38 guards are unchanged. Corpus Unicode precedence, UTF16 early24,
all surrogate checks, true UTF8-bound24, inherited32 remap, signed zero,
finite/huge integers, unsupported dimensions/dense arrays, sequential rule IDs,
prior-rank operands, wrong namespaces, inactive IDs, duplicate pairs/cycles,
stored concatenation mismatch, decoded-size24 and unique required EOS tail
all have authored boundary coverage. Native strict-codec source includes BOM,
NUL, combining forms, supplementary scalars, noncharacters, partial pieces,
case/spaces and malformed streams. V3 discrete N/A; no fake gradient test.

BPEView projects saved results only. It does not tokenize or decode separately:
all source/candidate/rule/pass/actual reverse tables, labels, selected-operation
markers and inspected values come from the same record. Current-token position,
consumed and nextPosition are explained separately from byte width; copied
last-token nextID=-1 and empty-best sentinels are explicit absence, not padding.
The actual cat piece [140,171] remains JSON bytes until full concatenation.
Both view and chapter distinguish vocabulary cardinality from sparse public
EOS512 names and defer any compact embedding-row map to the later model.

### Five actual graded answers

Read every actual prompt, option and corrective explanation, not just indices.
The actual zero-based answer vector is [1,2,1,0,2], with exact ID/prompt/correct
option assertions authored against the exported exercisesIV39 array:

| Actual ID | Index | Independent answer |
| --- | --- | --- |
| learned-byte-pair | 1 | Fresh ID names left-byte expansion followed by right-byte expansion; nothing is dropped. |
| default-ranked-encoding | 2 | [257,256]; rank0 gives three256s, rank1 merges first two, expansion recovers six bytes. |
| live-first-merge | 1 | Actual saved pair/ID/frequency, greatest overlapping count and numeric ties, then disjoint replacement. |
| overlap-count-versus-replace | 0 | aaaa: three counted adjacent aa occurrences, two consumed disjoint pairs, output[256,256]. |
| rank-versus-longest | 2 | Numeric97<257 chooses ab at round2; targetabc remains[97,256], unlike longest-prefix[258,99]. |

Live reset selection is256,(97,98),frequency2. aaaa supplies frequency3,
bbaa supplies (97,97):1, the rank counterexample supplies (98,99):2, and
é supplies (195,169):1. All live branches use actual train_select_0 existence.
Budget0 deliberately skips training even when adjacent byte pairs exist. Positive
budget with empty/one-BYTE corpus stops once without a first selection. The
scalar count is never the branch criterion: é learns a rule and then stops.
Both EOS states and empty targets retain meaningful feedback without indexing
absent records or showing undefined. Fixed reset/overlap/transfer questions
state their own premises and remain meaningful after input edits.

C's chapter now defines every relevant unit/term, gives complete default and
rank tables, forward/inverse derivations, overlap and bbaa/string-key traps,
partial-UTF8 and é transfers, named axes/shapes, all-k507 proof, actual raw
three-file Python disclosure and step-by-step helper walkthrough. Its five
corrective outlines match the actual A IDs/order/options/live mechanisms.
Prior-Book links and the planned IV40 bridge use existing PrerequisiteLink.
No trained language quality, compression guarantee or timing is asserted.

### Lead TextLessonLab extension and IV37/38 regression review

The default remains one descriptor {key:'text',label:'Input text'} and
byteBound32. Its field ID/name/help target remain <chapter>-text, text and
<chapter>-text-help; native label remains 'Input text (exact Unicode; at most
32 UTF-8 bytes)'. IV37 default keys text,eos and IV38 text,vocabLimit,eos
retain their original order and labels. Building edited state from the default
one-descriptor map still inserts text before numeric controls, exactly as HEAD.
The general help sentence now qualifies the bound per field, matching IV39.

IV39 passes its two actual descriptors in corpus,text order and byteBound24;
numeric controls follow as merges,eos. Every edit first preserves all raw
string drafts, resets cursor/grades, and checks every numeric draft before
setting derived state. Invalid results hide summaries/projections/traces/
inspector/exercises together, retaining field drafts. Reset restores exact
initial insertion order; seek clears grades. No maxlength truncation, native
codec in the view, delayed unseen-field validation or stale successful trace
is introduced. Native labels, error alert, status updates and scroll regions
are present in source; rendered accessibility/layout/hydration remain UNRUN.
The D unit source additionally protects prior default state order/control
labels/summary values and new descriptor/control order. No renderer edit by D.

Final lead wording reread: BPEView now explicitly says reverse decoding
multiplies the running integer by64 and adds the next six-bit payload. This
removes any ambiguity with the unrelated Base64 transport encoding. The lead
also simplified TextLessonLab help to say longer text is reported rather than
cut off. No schema, selector, label, state-order or answer change results.

## Exact D-owned source inventory and final no-write handoff

IMPLEMENTATION COMPLETE — UNVALIDATED — OWNER VALIDATION REQUIRED.
SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED.

Authorized root:
/media/mario-geometry/WD_SN7100_NVMe/coding-projects/interactive-books-worktrees/book-iv-development/Interactive-Neural-Networks-Transformers-LLMs-Book

Only these SEVEN files were written by D, all new/untracked at the final cheap
scope-only Git read. HEAD remained 6f8aabe589b3258cf2defaf0e5d1fd9a8bc6b9a9.
No D commit/index/branch or other Git mutation occurred.

- oracle/p09/bpe_authority.py: independently established Counter/combinatoric
  counts, functional tuple-partition replacement, acyclic expansions, actual
  native strict decoding and raw/ID/rule/EOS/huge-int boundary assertions.
- oracle/p09/iv39_integer.py: adopted exact ordered serialization adapter over
  independent truth; full scalar/tensor/text evidence, hand-fixture assertions
  and all-k caps. BOTH owned .py paths support no-arg assert self-checks or
  one complete JSON state query. Assertions must remain enabled (-E, no -O).
- fixtures/p09/iv39.json: 27 hand-authored valid literals, 17 invalid patches,
  malformed namespaces/EOS and all-k caps. Includes default44/37, EOS46/37,
  early stops, budgets0..4, aaaa/abba/bbaa, numeric97vs257/rank counterexample,
  empty/Unicode24/BOM/NUL/combining/case/spaces/partial-piece/é transfers.
- tests/unit/p09/b_support.ts: exact arithmetic integer equality (signed0),
  recursive own-key/order/dense-schema assertions, full adopted inventory,
  literal binding, independent query source and raw-state boundaries.
- tests/unit/p09/iv39.test.ts: literal/full authority source, count/concat/
  current-token-scan evidence, all-k bounds, helpers/IDs/rules/cycles/EOS,
  native strict UTF8/metamorphics, detached immutable snapshots, all five
  ACTUAL answers/live branches and IV37/38 defaults/order/control regression.
- tests/unit/platform/p09b-python-parity.test.ts: full exact ordered canonical
  Python/TS/independent V5 matrix plus signed0, future canonical helper/native
  codec/huge-int/storage checks. The wrapper self-check already calls its
  helper self-check; the deferred test avoids invoking that helper twice.
- documentation/parts/p09/D_BPE_MATH_REVIEW.md: independent note FIRST,
  signed/additional anchors, complete conditional507 proof, owner-adoption
  record, final A/B/C/five-answer/lead-renderer review and this handoff.

No D writes reached production A/B/C, renderer/shared/manifests, E2E/browser,
prior Parts, protected IV08/25 or Books I–III. No full protected-book hash audit
was attempted; no runtime freeze/acceptance/integration/whole-IX completion is
claimed. Lead retains oracle manifest/registration/Part gate/commit ownership;
fresh E alone owns its browser-test source. No PartX before wholeIX source
commit; D opened none. No source license/push/deploy/publication action.

Every shell command supplied the explicit FULL authorized cwd; every sibling
write requested require_escalated with its authorized source-only reason.
Only text inspection/manual derivation/text edits/cheap read-only Git and
native coordination/status were used. No app-ancestor messages, spawn,
resume, nested delegation or context compaction occurred. Lead may close D.

ALL execution remains UNRUN: authored-module imports/evaluation/assertions,
tests/discovery, Python/NumPy/oracles/references/scratch math, fixture generation,
training/bench/profile, TypeScript checks/compiler/build/install/server,
browser/Playwright/screenshots/a11y. V3 discrete N/A; native V4 and all other
assertions are source only. Remaining risk is unverified syntax/import/CLI/
NumPy/parity/MDX/hydration/rendered interaction/accessibility and integration,
reserved to owner validation after explicit human FluxGeo M4 AND M5 clearance.

FINAL: 0 nested agents; 0 heavy executions; 0 Git mutations. D's assigned
source packet and static review are complete. NO FURTHER WRITES.
