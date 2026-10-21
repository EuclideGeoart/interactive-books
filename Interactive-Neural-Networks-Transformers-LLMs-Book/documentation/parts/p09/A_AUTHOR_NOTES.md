# A — IV-37/38 actual serialization inventory

IMPLEMENTATION COMPLETE — UNVALIDATED — OWNER VALIDATION REQUIRED. Baseline fc57dc546b1433978e2ce05dd97ba44da300c83e. The complete actual numerical inventory was published with the FIRST numerical source write, before UI completion, then adopted by the owner as the signed serialization addendum. No execution, Git mutation, delegation or shared edits.

## State, result and helpers

State own data keys are exactly IV37 `text,eos`; IV38 `text,vocabLimit,eos`, in that order on reconstruction. Plain/null-prototype only; no extras, symbols, inherited fields or accessors. Raw string type first, then all numeric types/finite/integer bounds, then UTF-16 length >32, then all surrogate validation, then actual UTF-8 length >32. Wrong numeric types/nonfinite return NONFINITE; finite noninteger/out-of-range INVALID_INPUT. Bound failures UNSUPPORTED_SIZE. Unavailable root ONLY `status,code,reason`.

Defined root order `status,outputs,steps,tensors,texts`. Every step order `id,label,equation,explanation,inputs,outputs`; no state field. Every output integer is exact int32. Final outputs order: summary aliases below, then every step output in step order as `<stepID>_<outputKey>`. Snapshot/traceFrom are consumed by TextLessonLab; model records remain pure. Tensors follow platform key order `id,shape,axes,dtype,values,provenance,precision`; dtype int32, precision 0, 1D, omit if empty. Original/decoded strings are exact, with BOM and noncharacters retained; no normalization.

Public helper exports: utf8Encode(text,prefix='source',trace=textTrace()) → `{bytes,codePoints,offsets,widths,byteOffsets,byteWidths}`. utf8Decode(bytes,prefix='utf8',trace=textTrace()) → actual string. decodeByteIDs(ids,eos,prefix='byte',trace=textTrace()) and decodeSubwordIDs(ids,eos,limit,prefix='subword',trace=textTrace()) → `{bytes,decoded}`. decodeCharacterIDs(ids,eos,prefix='char',trace=textTrace()) → actual string. greedyIDs(bytes,limit,trace) → IDs. integerArray validates actual arrays, dense own indices, integer types/ranges (no bool/NaN/holes). Bytes <=32; IDs <=33. Unknown/inactive IDs, misplaced/duplicate/missing EOS, malformed/overlong/truncated UTF8, surrogate/out-of-range code points INVALID_INPUT. Empty arrays valid when eos=0. EOS=512 tail iff eos=1. U+FEFF, U+FFFF, U+10FFFF valid. Future native decoder crosscheck must use `{fatal:true,ignoreBOM:true}`. Python strict utf-8 preserves BOM by default.

SUBWORDS fixed ordered IDs/expansions: 384 low=[108,111,119];385 lower=[108,111,119,101,114];386 lowest=[108,111,119,101,115,116];387 er=[101,114];388 est=[101,115,116];389 ing=[105,110,103];390 a=[97];391 ab=[97,98]. Active prefix exactly vocabLimit. Greedy longest BYTE match then lowest subword ID; one-byte matching entry beats byte fallback. Only no match uses current byte. EOS by flag only; literal <eos> ordinary text. Merge IDs256..259 remain reserved, unrecognized here. Character IDs1024+scalar; scalar vocabulary count1112064 plus EOS=1112065; byte257; subword257+limit. No large table allocation.

## Ordered common records

`source_scalar_i` in scalar order: inputs `scalarIndex,utf16Offset,utf16Width,codePoint,unit0` and `unit1` iff supplementary. Outputs `byteOffset,byteWidth,payload0..payload(w−1),byte0..byte(w−1)` in that order. w=1..4. UTF16 pair formula is explicit in code; payload masks are 31/15/7 for leads and63 continuations; single byte payload is itself. Original offsets and widths are actual scans.

`byte_token_i` inputs `index,byte`, outputs `id`. `char_token_i` inputs `index,codePoint,utf16Offset`, outputs `id`.

Optional `<stream>_eos` inputs `index,eos`, outputs `id`512. Optional `<stream>_strip_eos` inputs `index,id`, outputs `stripped`1, after all content expansions/inverses and before UTF8 decoding for byte/subword streams.

`<stream>_expand_i` for byte/subword content IDs: inputs `index,id`; outputs `byteOffset,byteWidth,byte0..byte(w−1)`. All actual expansions saved before strict scalar decoding. No expansion for EOS.

`<stream>_decode_i` (byte/subword) inputs `scalarIndex,byteOffset,byteWidth,byte0..byte(w−1)`; outputs interleaved `payload0,accumulator0,...,payload(w−1),accumulator(w−1),codePoint,utf16Width,unit0` and `unit1` iff supplementary. Accumulator starts0 then `previous*64+payload`; final scalar validates shortest encoding and legal range before reconstructing units. No replacement, no leading BOM stripping.

`char_inverse_i` inputs `index,id`; outputs `codePoint,utf16Width,unit0` and `unit1` iff supplementary. Inverse subtract1024 then actual UTF16 reconstruction. External character streams also undergo complete reconstructed-text bounds validation; this uses the same explicit encoder internally without appending redundant encoder records to the caller trace.

`subword_decision_i` inputs `byteOffset,remaining,candidateMatches`, then interleaved `candidate0ID,candidate0Width,...` for actual matches in active dictionary order. Outputs `id,byteWidth,nextByteOffset`. No separate per-nonmatch steps; candidate list plus fixed active dictionary exposes all eligible matches and the actual longest rule.

## IV37 exact order

Summary outputs `utf16Units,scalarCount,byteCount,tokenCount,eos,EOS`, then flattened steps.
Steps: `setup`; all `source_scalar_i`; all `byte_token_i`; optional `byte_eos`; all `byte_expand_i`; optional `byte_strip_eos`; all `byte_decode_i`; `roundtrip`.
`setup` inputs `eos`; outputs `utf16Units,scalarCount,byteBound,EOS`. `roundtrip` inputs `originalUnits,decodedUnits,decodedByteCount`; outputs `tokenCount,equal` (equality checked on actual reconstructed strings; mismatch unavailable).
Tensors order: CodePoints[Scalars],UTF16Offsets[Scalars],Bytes[Bytes],TokenIDs[Tokens],DecodedBytes[Bytes]. Empty omitted independently.
Texts order: `input,decoded,byteLabels,byteExpansions`. Labels are `byte <decimal>` or `EOS (explicit control)`. Expansions are JSON strings `[n]` or `[]` for EOS. Metadata never substitutes a byte as a decoded Unicode character.
Default Aé🦊: UTF16units4,scalars3,bytes7,tokenCount7; CP[65,233,129418],offsets[0,1,2],bytes[65,195,169,240,159,166,138]. EOS increases token count only. Fox units55358,56714 (D83E DD8A), payloads[0,31,38,10], decoder accumulators[0,31,2022,129418]. é payloads[3,41], accumulators[3,233]. Empty eos0: setup+roundtrip, zero tensors; empty eos1: setup,byte_eos,byte_strip_eos,roundtrip; only TokenIDs[512].

## IV38 exact order

Summary outputs `byteCount,characterTokens,byteTokens,subwordTokens,scalarCount,utf16Units,activeSubwordEntries,characterVocabularyItems,byteVocabularyItems,subwordVocabularyItems,eos,EOS`, then flattened steps.
Steps: `setup`; all `source_scalar_i`; all `char_token_i`; optional `char_eos`; all `byte_token_i`; optional `byte_eos`; all `subword_decision_i`; optional `subword_eos`; all `char_inverse_i`; optional `char_strip_eos`; all `byte_expand_i`; optional `byte_strip_eos`; all `byte_decode_i`; all `subword_expand_i`; optional `subword_strip_eos`; all `subword_decode_i`; `roundtrip`.
`setup` inputs `vocabLimit,eos`; outputs `utf16Units,scalarCount,byteBound,characterBase,EOS`. `roundtrip` inputs `originalUnits,characterDecodedUnits,byteDecodedUnits,subwordDecodedUnits`; outputs `characterTokens,byteTokens,subwordTokens,characterEqual,byteEqual,subwordEqual`.
Tensors order CodePoints[Scalars],Bytes[Bytes],CharacterIDs[CharacterTokens],ByteIDs[ByteTokens],SubwordIDs[SubwordTokens], then Vocab384Bytes...Vocab(383+limit)Bytes each [PieceBytes], no additional decoded-byte tensors. Active vocab tensors remain even when text is empty.
Texts order `input,characterDecoded,byteDecoded,subwordDecoded,characterLabels,characterExpansions,byteLabels,byteExpansions,subwordLabels,subwordExpansions,vocabularyLabels`. Character labels JSON scalar literal then space then U+uppercasehex min4digits; character expansions JSON of actual original scalar byte slices. Byte labels/expansions as IV37. Subword labels JSON word literal for dictionary entries, else byte label/EOS label; expansions JSON actual declared bytes or []EOS. vocabularyLabels JSON word literals in active dictionary order. All labels originate in the model.
Default lower low: counts9/9/3; CharacterIDs[1132,1135,1143,1125,1138,1056,1132,1135,1143]; ByteIDs[108,111,119,101,114,32,108,111,119]; SubwordIDs[385,32,384]. Decision0 matches384width3,385width5; picks385width5; decision1 offset5 fallback32width1; decision2 offset6 matches384width3. Limit1 stream[384,101,114,32,384];limit0all9bytes. Cat1scalar3bytes[231,140,171] =>3 fallback subword IDs. Empty eos0 has only setup/roundtrip and active vocabulary tensors; eos1 additionally three emits and three strips, with three [512] ID tensors. CountsincludeEOStail. No ratios/division on empty streams.

Trace cap: <=5N+4B+8<=296, N<=B<=32. Matched candidates stay numeric fields inside one decision record. Discrete algorithm has no finite-difference derivative: exact literals, strict-codec independent authority, roundtrip and metamorphic tests belong to D. Test/oracle source owners D/E; A executes nothing.

## UI and exercises

UI source is complete; exact question IDs, prompts, answer indices and empty branches are recorded below. Canonical Python, MDX and assurance remain owned by B, C, D and E respectively.

## Completed UI inventory and exact exercises for C/D/E

Files: model/text.ts,unicode.ts,iv37.ts,iv38.ts; TextLessonLab.tsx,TokenView.tsx,IV37Lab.tsx,IV38Lab.tsx,controls.ts, and this note. All beneath signed A ownership. Shared LessonLab imports are type-only (Exercise/NumericControl). No existing UI/platform/manifest/prior-Part sources changed. No dependency, timer, network, installation or extra state abstraction. IV39 remains owner-gated.

Entry components default exports IV37Lab and IV38Lab. Pure exercise exports `exercisesIV37(DefinedTextResult)`, `exercisesIV38(DefinedTextResult)`. Every defined state has exactly FIVE questions per chapter (TEN total). Answer indices zero-based: IV37 [0,2,1,0,2]; IV38 [0,2,1,0,2]. No live empty branch reads a missing first record. Stable test hooks: section `[data-lesson="IV-37"]`/38; textarea `#IV-37-text`/38; selects `#IV-37-eos`, `#IV-38-vocabLimit`, `#IV-38-eos`; step selector `#IV-37-trace`/38; summary `[data-output="key"]`; selected heading `[data-selected-step="stepID"]`; operation articles `[data-operation="stepID"]`; stream sections `[data-token-stream="byte|character|subword"]`; decoded output `[data-decoded="decoded|characterDecoded|byteDecoded|subwordDecoded"]`; source `[data-text="input"]`; question fieldsets `[data-question="questionID"]`. Radios native name `IV-37-questionID` etc, option order below. All inputs labelled/native keyboard; reset, Previous step, Next step buttons. Every input edit clears cursor/grades even if invalid; seeking changes view only and clears grades, without modifying text or drafts. Unavailable hides ALL old computed views/questions. Textarea no maxlength, exact untrimmed drafts; numeric choices parse bounded decimal integer drafts only. No implicit state-value conversion, clamping or truncation.

IV37 exact IDs and prompts, each followed by correct option index and mechanism:
1. scalar-versus-grapheme — “What does this lab mean by a Unicode scalar?” — 0: legal code point excluding surrogates; a perceived character can contain several scalars.
2. utf8-e-233 — “Scalar é is 233=3×64+41. Which actual UTF-8 bytes encode it?” — 2: [195,169], prefixes192|3 and128|41.
3. live-byte-id — nonempty source “Saved byte_token_0 has byte=${live.inputs.byte}. Which ID and mechanism apply to this current first source byte?” — 1: `${live.outputs.id}: look up the declared byte vocabulary, where ID equals the byte value`. Empty source “Current input has byteCount=${result.outputs.byteCount} and tokenCount=${result.outputs.tokenCount}. What happened to the first source-byte token?” — 1: no source-byte token, actual total from explicit EOS only. With empty/eos0 values0/0; empty/eos1 values0/1.
4. explicit-eos — “Keep a valid text input fixed and switch EOS from off to on. What changes?” — 0: one appended512 token; same decoded text/source bytes.
5. normalization-counterexample — “Compare precomposed é with e followed by a combining acute accent. What does exact preservation require?” — 2: [195,169] distinct from [101,204,129], no normalization.

IV38 exact IDs and prompts:
1. three-streams — “What is compared by the three streams in this lab?” — 0: three actual ID streams for exact same text, independently decoded with declared vocabularies.
2. longest-reset — “For lower low, all eight subwords active and EOS off, which greedy ID sequence is produced?” — 2: [385,32,384], longest lower then space then low.
3. live-subword-choice — nonempty “Saved subword_decision_0 starts at byteOffset=${live.inputs.byteOffset} with candidateMatches=${live.inputs.candidateMatches}. Which current choice and mechanism are correct?” — 1: `${live.outputs.id}, width ${live.outputs.byteWidth}` with longest active match/lower ID tie or byte fallback. Empty “Current byteCount=${result.outputs.byteCount} and subwordTokens=${result.outputs.subwordTokens}. Why is there no subword_decision_0?” — 1: no source bytes, total tokens from explicit EOS only. Reset prompt offsets0/matches2; ID385,width5; empty eos0=0/0,eos1=0/1.
4. vocabulary-prefix — “Keep lower low fixed with EOS off. Set vocabLimit from 8 to 1. What happens?” — 0: [384,101,114,32,384], five tokens, only low active.
5. unicode-fallback — “With the fixed ASCII dictionary and EOS off, how is 猫 represented by the three schemes?” — 2:1/3/3 tokens from one scalar/three actual bytes/three fallback IDs.

Each correct and incorrect answer displays specific corrective explanation, not a bare correctness marker. Live values come only from saved records; JSX does no encoding, decoding, greedy selection or equality computation. Stream tables show every ID/label/actual byte expansion; scalar table every source code point/offset/width; disclosures show every actual operation’s operands, intermediate payloads/accumulators and results. Full inspector exposes every numeric alias and all texts/tensor metadata. No tensor zero padding or fake empty ratio.

Manual default derivations: é233=3×64+41→C3A9; fox62×1024+394+65536=129418, UTF8groups0,31,38,10→F09FA68A; decoder0→31→2022→129418. Lower low reset candidates384width3/385width5 choose385; space32; low384. All source claims, not executed output.

A final bounded textual inspection is complete; the handoff below closes this write scope. All numerical/UI/type/build/test/oracle/browser validation remains UNRUN. Test source belongs to D/E; A authors no extra fixture/test file outside ownership. Planned unit/oracle/parity entry points are the signed p09a D paths; E owns later full UI browser specs. V3 finite-difference not applicable to discrete algorithms.

## Final bounded handoff — NO FURTHER WRITES

IMPLEMENTATION COMPLETE — UNVALIDATED — OWNER VALIDATION REQUIRED.
SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED.

Owner has completely read/adopted all four numerical files and the actual serialization inventory, including int32 precision:0, and has completely read the local renderer, controls, projection and all ten question definitions. Owner found no mathematical/UI source blocker. A's final textual read covered all ten owned files and the entire latest note; caller/interface searches found the expected local labs, model helpers and newly authored MDX/assurance consumers. No numerical schema changed after the first published inventory. No shared integration change requested.

Exact files written by A (nine new source files and this new note):

- /media/mario-geometry/WD_SN7100_NVMe/coding-projects/interactive-books-worktrees/book-iv-development/Interactive-Neural-Networks-Transformers-LLMs-Book/src/parts/p09/model/text.ts
- /media/mario-geometry/WD_SN7100_NVMe/coding-projects/interactive-books-worktrees/book-iv-development/Interactive-Neural-Networks-Transformers-LLMs-Book/src/parts/p09/model/unicode.ts
- /media/mario-geometry/WD_SN7100_NVMe/coding-projects/interactive-books-worktrees/book-iv-development/Interactive-Neural-Networks-Transformers-LLMs-Book/src/parts/p09/model/iv37.ts
- /media/mario-geometry/WD_SN7100_NVMe/coding-projects/interactive-books-worktrees/book-iv-development/Interactive-Neural-Networks-Transformers-LLMs-Book/src/parts/p09/model/iv38.ts
- /media/mario-geometry/WD_SN7100_NVMe/coding-projects/interactive-books-worktrees/book-iv-development/Interactive-Neural-Networks-Transformers-LLMs-Book/src/parts/p09/TextLessonLab.tsx
- /media/mario-geometry/WD_SN7100_NVMe/coding-projects/interactive-books-worktrees/book-iv-development/Interactive-Neural-Networks-Transformers-LLMs-Book/src/parts/p09/TokenView.tsx
- /media/mario-geometry/WD_SN7100_NVMe/coding-projects/interactive-books-worktrees/book-iv-development/Interactive-Neural-Networks-Transformers-LLMs-Book/src/parts/p09/IV37Lab.tsx
- /media/mario-geometry/WD_SN7100_NVMe/coding-projects/interactive-books-worktrees/book-iv-development/Interactive-Neural-Networks-Transformers-LLMs-Book/src/parts/p09/IV38Lab.tsx
- /media/mario-geometry/WD_SN7100_NVMe/coding-projects/interactive-books-worktrees/book-iv-development/Interactive-Neural-Networks-Transformers-LLMs-Book/src/parts/p09/controls.ts
- /media/mario-geometry/WD_SN7100_NVMe/coding-projects/interactive-books-worktrees/book-iv-development/Interactive-Neural-Networks-Transformers-LLMs-Book/documentation/parts/p09/A_AUTHOR_NOTES.md

Source findings: complete manual strict UTF8 encoding/decoding, all-three actual streams, exact prefix dictionary, actual matched candidates, strict dense integer boundaries/EOS/namespaces, original and reconstructed strings together, BOM/noncharacter preservation, actual empty streams/tensor omission, and all ten value-plus-mechanism graded questions. No unresolved source-level blocker found by A or owner. No numerical/helper/fixture/test/oracle/module was imported or evaluated for this inspection.

Deferred entry points: tests/unit/p09/iv37.test.ts and iv38.test.ts; tests/unit/platform/p09a-python-parity.test.ts; oracle/p09/iv37_integer.py and iv38_integer.py with utf8_authority.py; fresh E's two UI browser specs after slot closure. Their authors own these sources; every validation remains UNRUN. Runtime integration, exact Python/oracle parity, TypeScript/JSX compatibility, keyboard/focus, screen-reader announcements, mobile/themes and rendered overflow remain unverified risks until authorized owner validation. No claim of passing tests, browser behavior, acceptance, freeze or release readiness.

0 nested agents; 0 spawn/resume/delegation; 0 heavy executions; 0 Git mutations. Only text editing, bounded text reads and cheap Git reads used; every shell command had the exact authorized full workdir and all sibling writes used require_escalated. No compaction occurred or replacement was spawned by A.

NO FURTHER WRITES. Lead may close A's slot and dispatch fresh E. IV39 remains behind the internal packet-A gate; no Part X opened. No wait for B/D, no execution permission implied.
