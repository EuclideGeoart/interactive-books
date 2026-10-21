# B — canonical IV39 Python source handoff

IMPLEMENTATION COMPLETE — UNVALIDATED — OWNER VALIDATION REQUIRED

SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED

Baseline 6f8aabe589b3258cf2defaf0e5d1fd9a8bc6b9a9. No B commit or Git mutation.
This is the bounded p09b canonical Python packet, not whole-Part IX acceptance.
No Part X work. IV08/25 remain source-protected, not runtime-frozen.

## Exact owned paths and callers

Only these three files were written beneath the authorized Book IV root:

- code/python/p09/bpe_reference.py — exact raw-state/array/rule validation,
  bounded manual UTF8 reuse, real learned pair counts/comparisons/selection,
  operand-byte concatenation, nonoverlapping train/target passes, strict actual
  ID reconstruction, ordered tensor records and deferred literal assertions.
- code/python/p09/iv39.py — DEFAULT_IV39, derive_iv39(state), ordered complete
  result/metadata orchestration, default/one-state/stdin CLI and deferred
  whole-record literal assertions.
- documentation/parts/p09/B_BPE_PYTHON_NOTES.md — this handoff.

Read AGENTS.md, the primary master assignment, CHAPTER_AUTHORING.md and ENTIRE
signed dispatch/p09b.md before writing, including later tie/data-index/current-
token-index/24-byte remap/all-k clarifications. The Ponytail skill was applied.
Existing token_reference.py is READ-ONLY, reused through a loader relative to
__file__. Wrapper likewise loads bpe_reference.py relative to its own file.
No sys.path or cwd dependency. Keep all three raw Python files together.
C's actual MDX raw-imports/displays iv39.py, bpe_reference.py and unchanged
token_reference.py. No B edit to callers/tests/fixtures/config/exports/shared
UI, prior Parts, Books I–III, protected references or Git index was needed.

## Owner adoption and final source cross-read

Started narrow math/boundary work from the signed specification. WAITED for
explicit OWNER ADOPTION of A's revised FIRST COMPLETE actual ordered inventory
before final serialization/tensor/provenance/text binding. Read the entire
A_BPE_AUTHOR_NOTES.md and both complete model/bpe.ts and model/iv39.ts after
adoption. Then reread the complete current numerical files against the final
Python orchestration/helper and manually inspected all Python source, including
assertions. Existing text.ts/unicode.ts/token_reference.py were fully read as
read-only dependencies. A's routine invalid-function declaration refinement
does not change the adopted numerical inventory.

No remaining numerical, ordered-field, tensor-provenance or text-label mismatch
was found in this SOURCE comparison. This is NOT executed V5 parity. Owner/D
independent review, imports, syntax/NumPy/CLI and all actual runtime validation
remain deferred. A/C/D/lead retain their disjoint integration/teaching/test work.

Public Python counterparts (trace is token_reference.TokenTrace; tensors=list):

- bpe_state(state) -> corpus,text,merges,eos mapping in signed order.
- encode_bounded(text,field,prefix,trace) -> bytes,codePoints,offsets,widths,
  byteOffsets,byteWidths; actual numeric arrays are NumPy int32.
- train_bpe(bytes,merges,trace,tensors) -> dict(ids=int32 array,rules=list).
- encode_bpe(bytes,rules,eos,trace,tensors) -> int32 target IDs.
- decode_bpe_ids(ids,rules,eos,prefix,trace) -> dict(bytes=int32,decoded=str).
- rule_table(rules) -> validated ID-to-int32-expansion map.

Rule field order is id,left,right,bytes. Rule bytes are actual int32 arrays.
Manual codec/trace/tensor/CLI helper alias is bpe_reference._token; the wrapper
loads it as _bpe._token. Both modules expose source_self_check() solely as
future assertion entry points, NEVER invoked by imports/default derivation/CLI.
The wrapper self-check calls the helper self-check only when explicitly invoked
later by an authorized validator. D received these signatures through native
collaboration; no new agent was spawned/resumed/delegated.

## Exact result binding

Defined root order: status,outputs,steps,tensors,texts. Unavailable root:
status,code,reason only. Summary order: corpusBytes,byteCount,actualMerges,
tokenCount,requestedMerges,corpusTokens,eos,byteBound,vocabularyItems,
corpusEqual,equal. Every scalar operation output is flattened afterward in real
step/field order. Step keys: id,label,equation,explanation,inputs,outputs.
Payload/accumulator/UTF16-unit records retain unchanged helper field order.
No state field, fake timing, padding, truncation or rounded arithmetic.

Step order: setup; all corpus_scalar; all source_scalar; each round's count
increments, sorted-candidate comparisons, selection, explicit concatenation,
actual replacement/copy scans; optional single train_stop; each target rank's
replacement/copy scans; optional target_eos; corpus expansions/scalar decodes;
target expansions/optional tail strip/scalar decodes; roundtrip comparison.
train_rule inputs retain id,left,right,leftWidth,rightWidth,all leftByte fields,
all rightByte fields. Outputs byteWidth then all actual concatenated bytes.
Replacement positions/consumed/nextPosition count CURRENT PASS INPUT TOKENS,
never original byte offsets. -1 means absent next token/absent previous best,
never a token, padding item or decoded byte.

Tensor key order: id,shape,axes,dtype,values,provenance,precision. Actual int32,
precision0, one named axis, empty omission. Ordered groups: six Corpus source
arrays, six Source arrays; TrainInitialIDs; each round's complete final candidate
Left/Right/Frequency and complete Before/After token lists; CorpusIDs;
RuleIDs/Left/Right and rank-ordered Rule256Bytes etc.; EncodeInitialIDs;
per-rank EncodeBefore/After; TargetIDs; CorpusDecodedBytes/TargetDecodedBytes.
All exact adopted provenance strings are retained. There are NO per-count
candidate-table or per-position output-prefix tensors. No ragged flattening.

Texts order: corpus,input,corpusDecoded,decoded,corpusLabels,corpusExpansions,
targetLabels,targetExpansions,ruleLabels,ruleExpansions,trainingStop. Non-EOS
labels use ID plus actual compact JSON byte expansion; EOS label has ID512,
explicit-control wording and empty bytes. No piece is individually decoded or
guessed as replacement characters. Complete strict decoding follows concatenation
of ALL actual saved ID expansions; only then are both original strings compared.
Source input never supplies the decoded answer. trainingStop preserves the three
exact adopted zero-request/too-short/budget-completed messages in that priority.

## Boundaries, mechanics and corrected source finding

Exact built-in dict/MappingProxyType with named own string keys rejects arbitrary
mapping/attribute objects before getter reads. Dense data uses exact built-in
list/tuple or dense numeric 1D ndarray, before indexed reads and int32 conversion;
subclasses, object/masked/ragged arrays, bool/fractional/nonfinite/out-of-range
entries are rejected. Python integral floats match JS integer-valued Numbers.

All actual corpus/text strings validate BEFORE numeric merges/eos; all numeric
domains validate BEFORE corpus Unicode then target Unicode. Huge Python integer
finiteness OverflowError becomes the documented numerical fault. Each string:
>24UTF16units first, then ALL surrogate validation, then actual24UTF8byte bound.
Owner's inherited-reason finding is corrected: nine foxes18units/36bytes cause
the unchanged32-byte encoder to reject before the postcheck. Catch/map ONLY
UNSUPPORTED_SIZE to the correct field's24-byte message. Seven foxes14units/
28bytes hit the direct postcheck. Surrogate INVALID_INPUT propagates unchanged.

Train a single exact byte stream including spaces; never append corpus EOS.
Each round counts ALL adjacent occurrences, including overlaps, from scratch.
Greatest frequency wins, ties use NUMERIC tuple order, frequency1 eligible.
Each selected pair replaces left-to-right without overlap and saves all copies/
matches. Target uses every learned rank in order, then optional tail512 only.
Rules<=4, exact consecutive256+rank, operand bytes or earlier ranks only,
no duplicate pairs/self/forward cycles/wrong namespaces, exact byte concat<=24.
Decoder dense IDs<=25, known active IDs, exact required single EOS tail,
expanded bytes<=24, strict manual UTF8; BOM/NUL/noncharacters preserved.
No normalization, word splitting, inferred EOS or native production codec.

## Hand anchors and deferred assertions

All following values were manually established, never observed from a run:

- abab trains (97,98)->256 then (256,256)->257; corpus IDs[257]. ababab target
  rank0[256,256,256], rank1[257,256], optional tail512. Separate actual expansions
  recover corpus4bytes and target6bytes; first summaries4,6,2,2.
- aaaa: adjacent aa positions0/1/2 give count3, disjoint replacements0/2 give
  two output256 tokens. Count occurrences and replacement events differ.
- bbaa encounters bb,ba,aa each1; LAST-encountered numeric(97,97) wins and gives
  [98,98,256]. This detects insertion-order ties unlike abba alone.
- bc bc ab trains bc256,bc-space257,ab258; third-round numeric(97,98) beats
  (257,97)/(257,257), detecting decimal-string sorting errors. Target abc gives
  [97,256], unlike greedy longest-prefix [258,99].
- Independently recounted default44steps: setup/final2 + scalar encoders10 +
  train9+5 + target3+2 + corpus expansion/decode5 + target expansion/decode8.
  EOS adds2 ->46. Requested3/4 adds one real stop ->45/47.
- Independently recounted default37nonempty tensors:12source +1traininitial
  +10rounds +1corpusfinal +3rulecolumns +2ruleexpansions +1targetinitial
  +4targetpasssnapshots +1targetfinal +2decoded. EOS changes values, not IDs/count.
- Empty source/target remain actual empty arrays/strings; omit empty tensors.
  Zero budget has no fabricated first selection/stop. Positive short-corpus
  budget adds a single stop. Empty target is[] or[512] as explicitly selected.

Both deferred self-check sources retain these literals, int32 dtype/order/text
assertions, explicit concat operands, current-token tail sentinel, huge-int/raw
field precedence, own-data getter rejection, wrong/cyclic/duplicate rules,
malformed expanded UTF8/IDs/EOS, decoded oversize, BOM and 7/9fox message cases.
D owns additional independent fixtures/unit/V5/native-codec checks. Independent
native strict-codec authority is separate from these explicit production shifts;
V3 continuous finite differences do not apply to discrete BPE.

For k actual rules0..4, source<=48; training<=70k-3k(k-1)/2; concat<=k;
target scans<=24k; both expansion/scalar decoders<=96-k; setup/final2;
EOS emit/strip<=2; terminal stop<=1. Total<=149+94k-3k(k-1)/2, caps
[149,243,334,422,507]. Decoder92 is ONLY k4 shorthand, not a uniform bound.
Each successful round consumes at least one pair; visited train positions
L-replacements<=L-1 even with a copied final tail. Later ranks emit higher IDs
and leave replacement tokens, so cannot create earlier-rank operand pairs.

## Deferred validation and no-write handoff

All CLI modes (defaults, one full replacement JSON, '-' stdin), arbitrary-cwd
file-relative imports, NumPy dtype behavior, syntax/imports, literal assertions
and full TS/canonical/independent parity remain UNRUN. No runtime pass, freeze,
acceptance, release, timing or publication claim. No shared fix requested.

Human hold observed: ZERO tests/discovery/imports/evaluation, Python/NumPy/
oracle/reference/scratchmath/fixturegeneration/training/bench/profile,
TSchecks/compiler/build/install/server/browser/Playwright/screenshots/a11y.
Only source reading/manual derivation/text editing and cheap read-only Git.
Every shell command used the explicit full authorized cwd; every sibling write
used require_escalated with the authorized source-only reason. Native messaging
was coordination only. No app-ancestor messaging. No nested delegation.

B source packet complete. 0 nested agents, 0 heavy executions, 0 Git mutations.
Remaining risk: unexecuted syntax/import/CLI/NumPy/parity validation, reserved to
the owner after human clearance. NO FURTHER WRITES.
