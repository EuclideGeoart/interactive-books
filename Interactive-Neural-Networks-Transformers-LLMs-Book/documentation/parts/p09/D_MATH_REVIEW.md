# Packet p09a — independent integer and Unicode authority

Status: independent derivation recorded BEFORE reading any new A/B production source. Source implementation only; every validation command remains UNRUN. D owns only the signed p09a oracle/fixture/unit/parity sources and this note. No nested agents, heavy execution, or Git mutations.

## Independent truth, established first

The authority is Python's standard-library strict UTF-8 codec (`str.encode('utf-8', errors='strict')`, `bytes.decode('utf-8', errors='strict')`). It does not import canonical Python, NumPy, TS, fixtures, or authored modules. UTF-8 decoding must reconstruct the answer from the actual bytes. The original string is only compared AFTER reconstruction. No normalization, trimming, replacement, word splitting, or special-pattern recognition occurs. U+FEFF is ordinary input and survives decoding; a future native JS crosscheck must use `new TextDecoder('utf-8', {fatal:true, ignoreBOM:true})`. Unicode noncharacters including U+FFFF and U+10FFFF are legal scalars. Only surrogate values and values outside 0..0x10FFFF are excluded.

Here “base 64” means radix-64 INTEGER payload groups, not the Base64 text transport encoding. Independent long division repeatedly uses quotient/remainder by 64. Continuation bytes equal 128 + remainder. Lead bytes add the appropriate prefix (192, 224, 240) to the last quotient. The minimum scalar for widths 2/3/4 is 128/2048/65536; narrower encodings of the same value are invalid overlong sequences. The strict native codec supplies the independent executable truth; these hand identities anchor all widths without translating manual TS shifts.

- One byte: U+0041 = 65, so [65]; U+0000 = 0, so [0]. U+007F = 127 is the last one-byte scalar.
- Two bytes: U+00E9 = 233 = 3*64 + 41, so [192+3,128+41] = [195,169]. Reverse: (195-192)*64 + (169-128) = 233. U+0080 = 2*64+0 gives [194,128]; U+07FF = 31*64+63 gives [223,191].
- Three bytes: U+732B = 29483 = 7*4096 + 12*64 + 43, so [224+7,128+12,128+43] = [231,140,171]. Reverse 28672+768+43 = 29483. U+0800 = 0*4096+32*64+0 gives [224,160,128]. U+FFFF = 15*4096+63*64+63 gives [239,191,191] and is VALID.
- Four bytes: U+1F98A = 129418 = 31*4096 + 38*64 + 10 = 0*262144+31*4096+38*64+10, so [240,159,166,138]. Reverse 126976+2432+10 = 129418. U+10000 gives [240,144,128,128]. U+10FFFF = 4*262144+15*4096+63*64+63 gives [244,143,191,191] and is VALID.
- Fox UTF-16: high D83E minus D800 = 62; low DD8A minus DC00 = 394; 65536 + 62*1024 + 394 = 129418. The offset after A and é is 2; the fox occupies two UTF-16 units; the whole default occupies four units, three scalars, seven bytes.

Malformed examples are independently rejected: lone [128]; [192,128] or [193,191]; [224,128,128] (overlong); [240,128,128,128] (overlong); [237,160,128] (surrogate U+D800); [244,144,128,128] (> U+10FFFF); lead 245..255; a noncontinuation inside a multibyte sequence; truncated 2/3/4-byte sequences. Encoder rejects isolated high/low UTF-16 surrogates, never substitutes U+FFFD. Dense own byte/ID arrays are required: empty is valid; holes, booleans, nonintegers, NaN/infinity, negative/out-of-range values are invalid. Python's `bool` is explicitly excluded despite being an `int` subclass.

Input precedence follows the signed boundary: exact state fields/type/numeric domains FIRST (including inactive fields); UTF-16 units >32 -> UNSUPPORTED_SIZE; then surrogate rejection -> INVALID_INPUT; then actual UTF-8 byte count >32 -> UNSUPPORTED_SIZE. Python native supplementary characters count two UTF-16 units; JSON-escaped surrogate pairs denote the same scalar sequence, and isolated surrogates remain invalid. A valid 32-byte string is accepted, never truncated; 33 bytes are rejected. Four foxes occupy 16 bytes; eight occupy 32; nine exceed the bound. ZWJ 👩‍💻 is THREE scalars, UTF-16 widths 2+1+2 = 5 and UTF-8 widths 4+3+4 = 11. Two such sequences plus ten ASCII bytes total 32; plus eleven total 33. Grapheme segmentation is not claimed.

NFC é is [195,169], one scalar/two UTF-8 bytes. Decomposed e + U+0301 is [101,204,129], two scalars/three bytes. The strings and IDs remain different. Leading/trailing/repeated spaces, newline, NUL, literal `<eos>`, BOM, and case survive unchanged. Empty input has no invented tensor padding; only an explicit EOS may contribute an ID.

## Independent vocabulary, greedy and EOS truth

Byte IDs are byte values 0..255 by this toy's declaration. Character IDs equal 1024+scalar; scalar holes remain invalid (character IDs 56320..58367 would decode to surrogates). The scalar alphabet has 1114112-2048 = 1112064 entries; with the one reserved EOS item: 1112065. Byte vocabulary plus EOS has 257 items. Merge IDs 256..259, greedy IDs 384..391, EOS 512, and character IDs are disjoint. Unknown IDs or a wrong namespace are errors, never UNK.

EOS is permitted exactly once and only at the tail when eos=1; it is required then, and forbidden everywhere when eos=0. Literal `<eos>` has byte IDs [60,101,111,115,62], never ID512. Empty with eos=0 produces [], with eos=1 produces [512]; either decodes to the actual empty string. Strip the validated special tail before byte/scalar reconstruction. Reject missing tail, duplicate/interior EOS, inactive greedy IDs, and IDs of the wrong stream. A greedy piece is expanded to bytes; strict decoding happens only after ALL pieces have been concatenated (individual fallback bytes of non-ASCII text need not decode separately).

Ordered fixed entries: 384 low=[108,111,119]; 385 lower=[108,111,119,101,114]; 386 lowest=[108,111,119,101,115,116]; 387 er=[101,114]; 388 est=[101,115,116]; 389 ing=[105,110,103]; 390 a=[97]; 391 ab=[97,98]. vocabLimit chooses exactly the first 0..8 entries. Each decision examines every ACTIVE entry at the current BYTE offset, records actual matches, chooses greatest byte length then lowest ID, or emits the current byte unchanged. This is fixed greedy matching, not training or ranked BPE. There are no duplicate expansions or equal-length competing matches in the supplied vocabulary, so the tie rule is specified but no dishonest reachable tie fixture is claimed.

For default `lower low`, bytes are [108,111,119,101,114,32,108,111,119], character IDs [1132,1135,1143,1125,1138,1056,1132,1135,1143]. vocabLimit0 -> all nine byte IDs. limit1 -> [384,101,114,32,384], five pieces. limits2..8 -> [385,32,384], three pieces. The first offset matches low and lower but the width-five entry wins. With eos=1 add 512 once to each stream and add one to each count. At limit8 possible subword vocabulary size is 257+8=265, not an allocated embedding tensor. `lowest` uses [384,101,115,116] at BOTH limits1 and2 (lower does not match lowest), and [386] at limits3..8. `ab` uses [97,98] through limit6, [390,98] at limit7 and [391] at limit8. These anchors exercise all active prefixes and longest-match replacement. `猫` has character ID30507, three byte/fallback IDs [231,140,171], and no active wordpiece regardless of limit.

## Assurance plan and reserved final review

Write two literal JSON fixtures by hand; never generate or execute them. Oracle no-argument paths contain assert self-checks; one JSON argument returns independent complete truth. Unit and Python-parity source must compare every numeric operand/output, key/order/shape/axis/dtype, original and actual decoded strings, piece labels, and complete metadata/schema. Zero tolerance: these are exact bounded integer/discrete algorithms. V3 finite-difference/gradient checks are N/A; no fake gradients. Optional native JS crosschecks are deferred source only, with strict BOM preservation.

Production schema binding and final independent A/B/C plus ten actual exercise-answer review remain pending until A publishes its actual ordered serialization inventory and the owner adopts it. The mathematical truth above is already established independently; schema binding must not replace it with the implementation's answers.

## Owner-adopted serialization binding and literal corrections

Owner explicitly adopted A's actual complete ordered inventory (including payload/accumulator/UTF-16-unit records, int32 precision0, no IV38 decoded-byte tensors). Read the latest entire A_AUTHOR_NOTES including the ten question IDs/prompts and [0,2,1,0,2] answer vectors. D adapters bind this schema only after independent truth was written. Numeric authority uses strict native codecs plus quotient/remainder identities, never TS bit shifts; full tensor provenance, axes, key order, exact piece metadata and raw strings are checked. Per-step teaching prose is the signed narrative exception, with complete ordered keys and nonempty text still enforced.

Two owner review corrections are incorporated, with independent recount:

1. `lowest` does not match `lower`: the fifth letters s/r differ. At limits1 AND2 it uses [384,101,115,116]; only limit3 activates lowest386. The incorrect proposed [385,115,116] would spell lowerst and is not an expectation anywhere.
2. `lower lowest er est ing a ab`: piece widths 5+6+2+3+3+1+2 =22 letters; six separating spaces add6 ->28 ASCII scalars/bytes and character/byte tokens. Seven dictionary IDs plus six space IDs ->13 greedy tokens. Literal summary corrected to [28,28,28,13].

Public integer/state validation catches OverflowError from math.isfinite on arbitrary huge Python ints before conversion. Python integral-valued floats are treated as integer numeric values (matching JS Number.isInteger), with bool, fractional, nonfinite and out-of-range values rejected; original typed storage narrowing never supplies truth. Empty arrays remain valid. External character-ID decoding applies the actual reconstructed UTF-8 byte bound.

## Final independent A/B/C source review

SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED.
IMPLEMENTATION COMPLETE — UNVALIDATED — OWNER VALIDATION REQUIRED.

Read all final A numerical files (text/unicode/iv37/iv38), local TextLessonLab, TokenView, controls and both actual lab/exercise exports; the entire latest owner-adopted A_AUTHOR_NOTES; all three final canonical B Python sources and B's final note; both complete C MDX chapters and C's final note. A/B/C are closed with no further writes per owner. This review does not invoke/import/evaluate any module, question function or codec. D independently read the owner's all-chapters.spec.ts assurance correction too. No remaining mathematical, tensor-provenance, text-label or serialization blocker was found in these inspected sources. No runtime conclusion follows.

The production encoder explicitly scans UTF-16 and emits prefix/payload bytes, while D truth asks the strict standard-library codec for the actual bytes/scalars and derives trace payloads/accumulators by integer division. The production decoder validates leads/continuations/shortest form/range and reconstructs actual text; D separately asks the native strict decoder to reconstruct from actual expanded IDs. Character inverses validate id−1024; each of the three IV38 strings is independently reconstructed before comparison. No original input is copied as decoded truth, and no decoded equality is forced to1. IDs do not represent semantic distances.

Complete schema comparison is authored for both TS and canonical Python against independent truth: root key order; every summary alias; every saved operand/output and its insertion order; every flattened output; all tensor keys/IDs/shapes/named axes/int32 values/precision0/provenance; all text keys and exact original/decoded strings/piece labels/byte expansions/vocabulary labels. Full step keys and nonempty explanatory prose are checked, while the signed allowance for language-specific teaching narration remains. IV37 tensors are CodePoints,UTF16Offsets,Bytes,TokenIDs,DecodedBytes with independently omitted empties. IV38 has CodePoints,Bytes,CharacterIDs,ByteIDs,SubwordIDs and active Vocab384Bytes..Vocab391Bytes in exact prefix order, with NO added decoded-byte tensors. All literal provenance strings match the adopted A/B tensor declarations; oracle authority remains independently native despite those shared descriptive schema strings.

Boundary source review covers exact own state fields and accessor rejection before raw string/numeric validation; all numeric choices including inactive fields; early >32 UTF16 units, then all surrogate validation, then actual >32 UTF8 bytes; dense own integer arrays with empty valid and holes/bool/NaN/nonfinite/fractions/out-of-range rejected; bounded bytes/IDs; explicit unique tailEOS only; missing/interior/duplicate/disabledEOS; inactive/unknown/wrong-namespace IDs; malformed lead/continuation/truncation/overlong/surrogate/max UTF8; all scalar-width transitions, legal noncharacters, BOM retained, NUL, empty, whitespace/case, literal '<eos>', NFC versus combining forms, ZWJ multiscalar and 32-byte boundaries. Integral numeric values like65.0 follow JS Number.isInteger; bool does not. Both D public finiteness boundaries and B's integer/_vocabulary paths guard oversized Python ints. No normalization, replacement, grapheme segmentation or training is claimed.

Greedy review follows every active prefix0..8, actual matched candidates in dictionary order, longest matching byte width/lower-ID tie policy, active one-byte entry preference and fallback. Fixed entries have no reachable equal-length competing expansion; no fake tie case is invented. Corrected lowest at limits1/2 and all-pieces28/28/28/13 literals are in the fixtures and independent assert source. Default actual decisions at0/5/6 consume5/1/3 bytes and emit385/32/384. Each decoder concatenates the fallback bytes before native/explicit UTF8 reconstruction. Possible vocabulary counts1112065/257/(257+limit) are algorithmic counts, with no huge table, performance claim or model quality inference.

The local UI uses one snapshot/traceFrom result for summaries, saved operations, token tables, raw text evidence, inspectors and graded answers. Its view reads saved values; it does no encoding/decoding/greedy calculation. Native labelled controls, escaped text, exact drafts, explicit invalid results, cursor/grade reset on edits, grade clearing on seek, no timer and no textarea maxlength are present in source. The actual reset walkthrough and C's progressive definitions, exact forward/reverse examples, five corrective outlines each, raw wrapper/helper displays, limitations, prior-Book ID links, recaps and planned-IV39 bridge agree with the adopted model. Keyboard/focus/screen-reader/mobile/theme/overflow behavior remains unobserved.

### Ten actual answers, independently read and rederived

Both actual answer vectors are [0,2,1,0,2], zero based. Every option and explanation was read, not only each answer index. The source checks bind the actual exported exercisesIV37/exercisesIV38, exact IDs/prompts/correct option text and live branches to literal expectations.

| Actual question ID | Index | Independently established answer |
| --- | --- | --- |
| scalar-versus-grapheme | 0 | Legal code point excluding surrogates; neither grapheme nor encoding-unit count |
| utf8-e-233 | 2 | 233=3*64+41; bytes192+3=195,128+41=169 |
| live-byte-id | 1 | Saved first byte maps to the same ID by declared vocabulary, not meaning |
| explicit-eos | 0 | Append one512; unchanged source bytes and actual decoded string |
| normalization-counterexample | 2 | [195,169] stays distinct from [101,204,129] |
| three-streams | 0 | Three computed ID streams for one exact input, independently decoded |
| longest-reset | 2 | [385,32,384], preserving the space and choosing lower's matching width5 |
| live-subword-choice | 1 | Actual saved chosen ID AND byteWidth with longest match/fallback mechanism |
| vocabulary-prefix | 0 | Only low active ->[384,101,114,32,384], five tokens |
| unicode-fallback | 2 | Cat counts1/3/3; characterID30507, bytes/fallback231,140,171 |

At reset, byte_token_0 is byte65/id65; subword_decision_0 is offset0/matches2/id385/width5/next5. Empty input has no first content record: byteCount0 and tokenCount/subwordTokens0 or1 according only to eos. Both live questions branch to these real counters without indexing absent tensors/steps. NUL instead supplies an actual byte0 and ID0. Edited Unicode first-byte and active/inactive longest-match cases have explicit source assertions. Fixed é/reset/cat questions state their own premises, so their answers remain meaningful after input edits. Same-number distractors with wrong mechanisms are correctly rejected by the teaching text.

### Owner's whole-book assurance-scope correction, read only

The actual tests/e2e/platform/all-chapters.spec.ts now requires at least one displayed Python import inside the current Part and confines EVERY displayed Python import to Book IV code/python. Its per-disclosure DOM text versus actual file text comparison remains intact. This permits deliberately composed chapters to show earlier-Part helper source without weakening exact-source checks or permitting other Books' code. The owner records motivating IV33 p06 and IV34 p05 helper reuse; D inspected the corrected rule and its unchanged exact-display loop, without running it or editing any E2E path. It is a source assurance correction, not an observed browser failure. Fresh E exclusively owns the later p09 browser-source packet.

## Exact D assurance inventory and no-write handoff

Read-only Git reports feature/book-iv-implementation at fc57dc546b1433978e2ce05dd97ba44da300c83e. D made no commit/index/branch mutation. The wider goal remains15Parts/66chapters; this packet covers IV37/38 only. D does not claim whole PartIX, IV39, PartX, a new source-count checkpoint, protected-Book integrity evidence, acceptance/freeze or release readiness. Lead retains registration, oracle manifest, source gate and Git/checkpoint ownership. The owner's oracle/p09/manifest.json points at the correct IV37/38 no-argument entry paths and literal fixtures; D read it but did not write it.

Exact TEN files written by D (root /media/mario-geometry/WD_SN7100_NVMe/coding-projects/interactive-books-worktrees/book-iv-development/Interactive-Neural-Networks-Transformers-LLMs-Book):

- oracle/p09/utf8_authority.py — independent strict native UTF8, quotient/remainder/UTF16 anchors, exact integer/EOS/vocabulary boundaries, shared ordered adapters, no-argument asserts and one JSON {text} utility query.
- oracle/p09/iv37_integer.py — complete independently computed IV37 record; no-argument literal/assert self-checks and one complete JSON-state query.
- oracle/p09/iv38_integer.py — all three independently reconstructed streams, active-prefix longest match, complete IV38 record; no-argument literal/assert self-checks and one complete JSON-state query.
- fixtures/p09/iv37.json — hand-written valid/malformed/boundary/EOS literals, never generated.
- fixtures/p09/iv38.json — hand-written fixed dictionary/prefix/longest/fallback/Unicode/EOS literals, including the two corrected identities.
- tests/unit/p09/a_support.ts — exact ordered integer/string/tensor-metadata comparison, schema and raw-state boundary assurance.
- tests/unit/p09/iv37.test.ts — literals/full authority records, strict native JS codec anchors with fatal:true/ignoreBOM:true, malformed private helpers, EOS/dense arrays/state boundaries, five actual answers/live branches.
- tests/unit/p09/iv38.test.ts — all prefixes/longest/fallback/namespaces/actual three decoders/bounds, detached frozen text/numeric snapshots, five actual answers/live branches.
- tests/unit/platform/p09a-python-parity.test.ts — exact canonical Python/TS versus independent complete truth; deferred literal canonical-helper strict-codec/ID/int32/bool/nonfinite/oversized-int checks.
- documentation/parts/p09/D_MATH_REVIEW.md — derivation first, correction provenance, adopted schema, final full-source/ten-answer review and this handoff.

No D write reached A/B/C, E/browser, manifest/shared, prior-Part or other-Book paths. No nested spawn/resume/delegation or replacement agent. No compaction occurred. All shell commands used the exact full authorized workdir; sibling writes requested require_escalated. Source reads, literal text edits, directory creation for owned files and cheap read-only Git inspection only.

ALL VALIDATION UNRUN: tests, authored-module imports/evaluation, Python/NumPy/codecs/references/oracles/scratch math, fixture generation, typechecks/compilers/builds, install/server/browser/Playwright/screenshots/a11y, training/benchmarks/profiling. V3 continuous derivatives are N/A for these discrete algorithms; exact/metamorphic assertions replace any fake gradient claim. No runtime pass or timing is reported. Remaining risks are unexecuted Python/TS/JSX/MDX syntax/import/NumPy/CLI/parity and rendered interaction/accessibility/integration behavior, reserved to authorized owner validation after FluxGeo M4 AND M5 clearance.

FINAL NO-WRITE HANDOFF: 0 nested; 0 heavy executions; 0 Git mutations. D's bounded source packet is complete. NO FURTHER WRITES. Lead may close D; IV39 remains behind the owner's internal packet-A gate, with no PartX work opened by D.
