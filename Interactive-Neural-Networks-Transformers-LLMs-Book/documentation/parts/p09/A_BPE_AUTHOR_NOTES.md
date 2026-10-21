# IV-39 A: first complete core and binding inventory

Status: SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED. Baseline `6f8aabe589b3258cf2defaf0e5d1fd9a8bc6b9a9`. This FINAL FIRST numerical inventory, revised per owner source review to remove duplicate count/scan-prefix tensors and add explicit concatenation byte operands, accompanies complete `model/bpe.ts` and `model/iv39.ts` **before final UI authoring**. Owner adoption and relay to B/D are required before their final record binding. Full ordered NUMERIC step inputs/outputs, all tensor metadata including provenance, and all texts are binding V5 evidence. Independent authority narration intentionally differs, as in p09a; labels/equations/explanations need not match its narrative strings. Canonical source strings remain available in the two model files and unchanged Unicode helper. No program, test discovery, import, evaluation, typecheck, compiler, browser, Python, oracle, fixture generator or numerical scratch program was executed. Zero nested agents, zero heavy commands, zero Git mutations.

## Scope and unchanged dependencies

A writes only `src/parts/p09/model/{bpe,iv39}.ts`, `src/parts/p09/{IV39Lab,BPEView}.tsx`, `src/parts/p09/bpeControls.ts`, and this note. Consumers: lead chapter registration, C's MDX, B's canonical Python, D's independent authority/literals/unit/parity sources, and later E's browser test source. A does not write tests/oracles, the chapter, manifests, shared code, earlier Parts or Books I–III. Existing `model/text.ts`, `model/unicode.ts`, IV37/38 and `TokenView` remain unchanged. The lead-owned `TextLessonLab` was read: optional `textControls: {key,label}[]` and `byteBound=32` are present. IV39 will supply corpus/text descriptors and 24. No additional renderer request is needed.

## Public helper signatures and validation order

`bpe.ts` exports constants `BPE_BYTE_BOUND=24`, `MERGE_BASE=256`, `MERGE_BOUND=4`; interfaces `BPERule {id:number,left:number,right:number,bytes:number[]}` and `BPEState {corpus:string,text:string,merges:number,eos:number}`; and these functions:

1. `bpeState(state: TextState): BPEState`. Plain object (Object prototype or null), exactly own keys corpus/text/merges/eos with own **data** descriptors; no extra/symbol fields or accessors. Then actual corpus string, actual text string, actual finite merges number, integer merges 0..4, actual finite eos number, numeric eos 0/1. Returned field order corpus,text,merges,eos. All raw types/numbers precede all Unicode semantics. A numeric string is not coerced. NONFINITE is used for non-number/nonfinite state numerics; integer/range faults are INVALID_INPUT.
2. `encodeBounded(text:string, field:'corpus'|'text', prefix:string, trace:TextTrace): ReturnType<typeof utf8Encode>`. Actual string; early UTF-16 length >24 -> UNSUPPORTED_SIZE; unchanged helper validates **all** surrogates before actual UTF-8 byte bound; wrapper enforces 24. Catch/map **only** inherited helper UNSUPPORTED_SIZE to the named field's 24-byte reason; INVALID_INPUT malformed-surrogate faults propagate. Prefix corpus for training, source for target. Returns bytes,codePoints,offsets,widths,byteOffsets,byteWidths. Corpus call precedes target call.
3. `trainBPE(bytes:number[], merges:number, trace:TextTrace, tensors:TensorRecord[]): {ids:number[],rules:BPERule[]}`. Budget validation, then dense own-data byte array <=24, integers 0..255. Operates on a copy. Count all adjacent occurrences each round, sort candidates by numeric tuple, compare final frequencies, create ID256+rank and complete byte expansion, replace disjoint matches left to right. A single early-stop record only if another requested round meets length<2. Zero budget has no count/compare/select/rule/replacement/stop records. Rules have field order id,left,right,bytes.
4. `encodeBPE(bytes:number[], rules:BPERule[], eos:number, trace:TextTrace, tensors:TensorRecord[]): number[]`. Validated rule table, numeric eos0/1, dense own-data byte input<=24. Apply every rank once in ascending order; append EOS512 only afterward.
5. `decodeBPEIDs(ids:number[], rules:BPERule[], eos:number, prefix:string, trace:TextTrace): {bytes:number[],decoded:string}`. Validated rule table, eos, dense own-data IDs<=25 and integers0..512, exact EOS-tail agreement (no embedded/repeated EOS), active content namespaces only, expansion<=24, unchanged strict utf8Decode. Actual expansion and strict reconstruction precede equality. Both corpus (eos0,prefix corpus) and target (chosen eos,prefix target) use it.

Private boundary guards reject array holes/inherited indices/accessor indices before element reads, and every rule's accessor fields before reading those fields. `ruleTable` accepts <=4 own-data rule objects/byte arrays; exact ID256+rank; integer operand bytes0..255 or prior merges only; no self/forward cycles, duplicate pairs, 384 dictionary IDs, character IDs, EOS operands or inactive merge IDs. Stored bytes must exactly equal left expansion followed by right expansion, with <=24 actual bytes. All rule descriptors are inspected before reading caller-supplied numeric fields or byte values. Decoder malformed UTF-8 remains INVALID_INPUT. No native production codec, replacement guesses or silent truncation.

`iv39.ts` exports `DEFAULT_IV39=Object.freeze({corpus:'abab',text:'ababab',merges:2,eos:0})` and `deriveIV39(state:TextState):TextResult`. This calls the above helpers and the existing textTrace/integerTensor/textResult/unavailable helpers. Trace/tensors are local, all stored input/output objects and tensor arrays are copied, and no caller input array is mutated. Renderer traceFrom supplies the existing deep-detached immutable replay snapshot. No extra JSON-encoded engine object or independently recomputed UI math exists.

## Root serialization, in exact insertion order

Defined root: `status, outputs, steps, tensors, texts` (existing textResult). Unavailable root: `status, code, reason` (existing unavailable), with no stale steps/tensors/texts.

Summary output order: **corpusBytes,byteCount,actualMerges,tokenCount**, then requestedMerges,corpusTokens,eos,byteBound,vocabularyItems,corpusEqual,equal. vocabularyItems=256+actualMerges+1 includes reserved EOS regardless of flag. tokenCount includes actual optional EOS; corpusTokens never includes EOS. After these summary fields, textResult appends **every** operation output in step/output insertion order as `${step.id}_${field}`. No scalar output is hidden or rounded.

Every step has order `id,label,equation,explanation,inputs,outputs`; no state field. Every numeric field is exact signed int32. Text helper trace bound remains 512 with no truncation. All values are literal integers: no tolerances or float display rounding.

## Complete ordered operation inventory

Notation r=zero-based rank; p=current-token position in the **input list of this pass**, not an original byte offset; j=sorted candidate index; i=scalar/token index. Dynamic byte/payload/unit fields ascend from 0. -1 means no next token / no previous best, never an emitted ID.

1. `setup`: inputs requestedMerges,eos; outputs corpusUnits,corpusScalars,utf16Units,scalarCount,byteBound,mergeBase,mergeBound,EOS.
2. All `corpus_scalar_i`, then all `source_scalar_i`, copied intact from unchanged utf8Encode. Inputs scalarIndex,utf16Offset,utf16Width,codePoint,unit0,[unit1 only width2]. Outputs byteOffset,byteWidth,all payload0..payload(w-1),all byte0..byte(w-1). One operation per actual Unicode scalar, no extra per-field validation steps.
3. For each actual training round r, in this order:
   - `train_count_r_p` for p=0..L-2, including overlapping pairs. Inputs rank,position,left,right,countBefore; outputs countAfter,distinctPairs. Each increment is retained as countBefore/countAfter scalar evidence; only the complete final candidate table becomes tensors.
   - `train_compare_r_j` for every candidate in numeric tuple order. Inputs candidateIndex,left,right,frequency,bestLeft,bestRight,bestFrequency. Outputs take,frequencyGreater,frequencyEqual,lexSmaller,bestLeft,bestRight,bestFrequency. Empty best sentinel (-1,-1,0); first candidate taken. Every actual frequency comparison retained; a string key is never sorted.
   - `train_select_r`: inputs rank,currentLength,candidateCount; outputs id,left,right,frequency.
   - `train_rule_r`: inputs id,left,right,leftWidth,rightWidth,all leftByte0..leftByte(lw-1),all rightByte0..rightByte(rw-1); outputs byteWidth,byte0..byte(w-1). This is the explicit real concatenation stage.
   - `train_replace_r_p` for each visited current-token position, including copies and a final unmatched tail. Inputs rank,position,inputLength,left,right,newID,currentID,nextID,outputLength. Outputs matched,id,consumed,nextPosition,outputLength. Match consumes2 current tokens; nonmatch consumes1. Positions can skip after a match; the complete pass Before/After lists plus the scalar scan records retain all actual changes. nextID=-1 declares absence of a next token, never a token or padding item.
4. Optional single `train_stop` if a still-requested round finds length<2: inputs rank,length,requestedMerges; output actualMerges. No stop when budget was reached, including requested0.
5. For every learned rank r, `encode_replace_r_p` with exactly the same numeric fields/order as train_replace; even nonmatching ranks scan each current target token. Empty targets have no scan events. No hidden longest-prefix or target-frequency selection.
6. Optional `target_eos`, from unchanged appendEOS: inputs index,eos; output id. Occurs after all ranked passes.
7. `corpus_expand_i`: inputs index,id; outputs byteOffset,byteWidth,byte0..byte(w-1), one per final corpus token. Then all `corpus_decode_i` from unchanged utf8Decode.
8. `target_expand_i`: same fields, one per target content token. Optional `target_strip_eos`: inputs index,id; output stripped. Then all `target_decode_i` from unchanged utf8Decode.
9. Decoder scalar operation inputs scalarIndex,byteOffset,byteWidth,byte0..byte(w-1); outputs interleaved payload0,accumulator0,payload1,accumulator1,...,codePoint,utf16Width,unit0,[unit1 only width2]. Prefix is corpus/target, so IDs are corpus_decode_i/target_decode_i. All strict lead/payload/reverse accumulator/UTF-16 reconstruction records are retained.
10. `roundtrip`: inputs corpusOriginalUnits,corpusDecodedUnits,corpusDecodedByteCount,originalUnits,decodedUnits,decodedByteCount; outputs corpusTokens,tokenCount,corpusEqual,equal. Both comparisons are on actual decoded strings after full reconstruction.

Literal label/equation/explanation text: use the complete first core files, and unchanged utf8Encode/utf8Decode/appendEOS strings. They are authored before B/D record binding; do not invent parallel descriptions for exact full-record parity.

## Complete ordered tensor inventory

All tensors are existing integerTensor records: dtype overwritten to **int32**, precision **0**. Actual object field order follows existing tensor: id,shape,axes,dtype,values,provenance,precision. shape=[actual length], one named axis. **Every empty array is omitted**, never padded; no ragged matrices. Provenance is the exact source string. Full ordering:

1. CorpusCodePoints/Scalars, CorpusUTF16Offsets/Scalars, CorpusUTF16Widths/Scalars, CorpusByteOffsets/Scalars, CorpusByteWidths/Scalars, CorpusBytes/Bytes.
2. SourceCodePoints/Scalars, SourceUTF16Offsets/Scalars, SourceUTF16Widths/Scalars, SourceByteOffsets/Scalars, SourceByteWidths/Scalars, SourceBytes/Bytes.
3. TrainInitialIDs/Tokens.
4. For each actual round r: complete final `TrainRrCandidateLeft`, `TrainRrCandidateRight`, `TrainRrCandidateFrequency`, axis Candidates, in numeric tuple order. These contain **all** final candidates, not just the winner. No per-count candidate tensors: countBefore/countAfter steps save every increment.
5. Still within r, after rule concatenation: `TrainRrBefore`/Tokens (complete input to this nonoverlapping pass), then `TrainRrAfter`/Tokens (complete actual output). Each scalar replacement record saves current-token position, emitted ID, consumed and nextPosition. No per-position output-prefix tensors.
6. CorpusIDs/Tokens, then RuleIDs/Rules, RuleLeft/Rules, RuleRight/Rules, then Rule256Bytes/Bytes,... in learned rank order (only active rules).
7. EncodeInitialIDs/Tokens; for each learned r, EncodeRrBefore/Tokens then EncodeRrAfter/Tokens. Same complete per-rank snapshot meaning as training. Empty lists omit tensors and require no scan events. TargetIDs/Tokens after optional EOS (including [512] for an empty target with EOS).
8. CorpusDecodedBytes/Bytes, TargetDecodedBytes/Bytes after the final equality stage; these are real expansions used by the decoder.

Maximum source IDs/scalars/bytes24, target IDs25 including EOS, candidate columns23, rule columns4, rule expansions24. Each tensor dimension<=25<64. Complete per-rank lists and final candidate columns use separate bounded 1D tensors, never a >64 dimension flattening or padded table. Example substitution: `TrainRrCandidateLeft` at r0 is `TrainR0CandidateLeft`.

## Complete ordered text inventory

`corpus` original corpus string; `input` original target string; `corpusDecoded` actual strict corpus reconstruction; `decoded` actual strict target reconstruction; `corpusLabels` array; `corpusExpansions` array; `targetLabels` array; `targetExpansions` array; `ruleLabels` array; `ruleExpansions` array; `trainingStop` string.

Non-EOS label exactly `ID ${id}, bytes ${JSON.stringify(actualExpansion)}`. EOS label exactly `ID 512: EOS (explicit control), bytes []`. Expansion strings are JSON decimal arrays without extra spaces. Rule labels use the same non-EOS pattern. Labels NEVER decode an individual piece or introduce U+FFFD guesses: a byte piece may contain incomplete UTF-8. Array ordering is token/rule order. Empty arrays remain [] in texts even when their tensors are omitted.

trainingStop exactly one of `Zero merges requested: no training round or pair selection occurs.`, `Stopped early: fewer than two current training tokens remain.`, `Requested merge budget completed.` (in that conditional priority).

## Manual mechanics, anchors and all-k bound

Default corpus abab bytes[97,98,97,98]. Round0 final pairs (97,98):2,(98,97):1. Rule256=(97,98),bytes[97,98], current-token positions0/2 each consume2 -> [256,256]. Round1 pair(256,256):1, rule257 bytes[97,98,97,98] ->[257]. Target ababab bytes[97,98,97,98,97,98], rank0->[256,256,256], rank1 position0 consumes2->257 then position2 copies256 ->[257,256]. Actual target expansion concatenates [97,98,97,98] and [97,98], then strict decoding yields ababab. EOS on adds512 to IDs, no bytes. First four summaries default4,6,2,2.

Overlap aaaa,merges1: aa counted at current-token positions0/1/2 => frequency3. Replacement visits positions0/2, consumes2 each =>[256,256], **two** matches, not3. abba tie picks(97,98). Discriminating bbaa tie encounters (98,98),(98,97),(97,97),all1; sorted candidates (97,97),(98,97),(98,98), **last encountered aa wins** ->[98,98,256]. This must not use insertion order.

Corpus `bc bc ab`,text `abc`,merges3: round0 bc(98,99):2 ties c-space(99,32):2, numeric bc wins->256,training[256,32,256,32,97,98]. Round1 (256,32):2 wins->257 bytes[98,99,32],training[257,257,97,98]. Round2 (97,98),(257,97),(257,257) each1; **numeric**97<257 chooses ab->258,training[257,257,258]. Target rank0 bc->[97,256]; later ab cannot match, so final[97,256]. Longest dictionary prefix would instead choose258 then99, proving it is a different algorithm. Rank4,if requested, would select(257,257) over(257,258),output259,training[259,258].

One ascending pass per rank suffices here: later rules emit a new higher ID, cannot produce an earlier lower-ID operand, and never remove all tokens between two untouched operands (two become one new token). Thus no later rank can create a new earlier-rank pair. This proves the declared system's ranked application; it is not a claim about every tokenizer preprocessing convention.

For actual k in0..4, corpus length before r<=24-r; successful pass contains >=1 replacement. Counts<=L-1, comparisons<=L-1, selection1, replacements/copies<=L-1 =>3L-2. Sum<=70k−3k(k−1)/2. Explicit rule concatenations<=k; source scalar encoders<=48; target scans<=24k. Corpus final tokens<=24-k, corpus decoded scalars<=24, target content tokens<=24, target decoded scalars<=24: two actual expansions+scalar decodes<=96-k (**92 only at k4**). Setup/final2, optional EOS append/strip2, terminal stop<=1. Total<=149+94k−3k(k−1)/2, caps **[149,243,334,422,507]**, always<512. Per-rank tensors and scalar outputs are evidence attached to these existing stages, not extra trace operations. No proof step was executed on a machine.

## Deferred source-case requests and UI contract

D owns tests/fixtures, so A writes none. Required deferred boundary cases: both wrong raw strings with invalid numeric controls (raw fields first), 25 UTF-16 units (early bound), valid 24-byte fields, seven foxes (14 units/28 bytes, wrapper rejection24), nine foxes (18 units/36 bytes, inherited32 rejection remapped24), malformed surrogate after <=24 units (INVALID_INPUT preserved), malformed corpus versus malformed target ordering, accessor state/ID/rule fields and byte entries rejected without invoking getters, holes/inherited entries, wrong/cyclic/forward/duplicate/inactive rule IDs or bytes, EOS missing/interior/repeated/forbidden, invalid/overlong/truncated expanded UTF-8, total decoded bytes>24. Include bbaa and numeric97-vs257 ties, count3-vs-replace2 overlap, rank-vs-longest counterexample, empty corpus/target, merges0, early stop, both strict decodes, full record/tensor/text V5 and scalar order. These are source requests, **not executed checks**.

UI will consume the exact core above. Controls ordered corpus,text,merges,eos. Text descriptors [{key:'corpus',label:'Training corpus'},{key:'text',label:'Input text'}],byteBound24; numeric merges0..4 then eos0/1. No native maxlength. All saved candidate tables, rules, current-token snapshots, actual expansions and strict decodes must be accessible. Five questions will include terminology, full default arithmetic, a live first selection with distinct zero-budget versus too-short branches, overlap arithmetic, and the rank/lex counterexample; exact final exercise array will be recorded below without changing this numerical schema.

## Owner adoption and final actual UI inventory

Owner explicitly adopted the revised complete numerical/helper/ordered inventory after full-reading both core files and this note. The private `invalid` helper is now a function declaration to make unknown-array control-flow narrowing unambiguous; this does not change any adopted serialized field. The adopted inventory is stable. Independent authority narrative strings may differ; exact V5 evidence is ordered numeric inputs/outputs, all tensor metadata/provenance and all texts. The earlier recommendation to use source narration concerns canonical visible explanations, not a requirement to copy independent authority narration.

Final `bpeControls.ts` exports `bpeTextControls=[{key:'corpus',label:'Training corpus'},{key:'text',label:'Input text'}]` and `iv39Controls` in merges,eos order. Merges options0..4 are budgets; EOS applies to target only. `IV39Lab` consumes actual `TextLessonLab` optional textControls and byteBound24, with state corpus,text,merges,eos. No renderer edits by A. `BPEView` consumes only saved steps/tensors/texts; it performs no training, tokenization, per-piece codec conversion or inverse arithmetic. It shows each complete final candidate column, every count/comparison/concat through expandable operations, per-rank lists and every actual scan, both reconstructed strings and all strict reverse operations.

Visible teaching includes the complete default, overlapping counts versus disjoint replacements, bbaa last-encountered tie, numeric97-vs257 tie, rank-versus-longest counterexample, zero budget versus short **byte** corpus, and é with merges4 yielding actualMerges1 and both IDs[256]. VocabularyItems counts possible items, **not** maxID+1: sparse public EOS512 is a name and requires a declared compact-row mapping in a later embedding implementation. No embedding implementation or speculative feature was added here.

## Exact five-question array for C/D and future E

`exercisesIV39(result:DefinedTextResult):Exercise[]` is exported from IV39Lab.tsx. IDs/order and zero-based answer indices are exactly:

1. learned-byte-pair ->1
2. default-ranked-encoding ->2
3. live-first-merge ->1
4. overlap-count-versus-replace ->0
5. rank-versus-longest ->2

Full actual prompts and corrective explanations are the literal source array. Exact options, in order (template expressions interpolate only the saved result):

**learned-byte-pair**

0. `The larger ID is a more meaningful word, so it can discard spaces`
1. `A selected adjacent pair of current token IDs gets a new ID whose bytes are the left expansion followed by the right expansion`
2. `A whole Unicode character must be one token, so every merge joins two visible letters`

**default-ranked-encoding**

0. `[257,257]: use the four-byte rule twice and invent two extra source bytes`
1. `[256,256,256]: stop after rank0 and ignore the learned rank1`
2. `[257,256]: rank0 creates three 256s; rank1 merges the first two; expand four bytes then two bytes to recover ababab`

**live-first-merge** uses `first=result.steps.find(step=>step.id==='train_select_0')`; `zeroBudget=result.outputs.requestedMerges===0` (arithmetic equality, including signed zero). No scalar/visible-character heuristic controls the branch.

When first exists, prompt template: `Current train_select_0 saves pair (${first.outputs.left},${first.outputs.right}), frequency ${first.outputs.frequency}. Which value and mechanism describe the first learned rule?`

0. `ID ${first.outputs.id}: make ${first.outputs.frequency} replacements even if the counted occurrences overlap`
1. `ID ${first.outputs.id} from (${first.outputs.left},${first.outputs.right}), frequency ${first.outputs.frequency}: choose the greatest overlapping-pair count, with numeric tuple tie-breaking, then replace only disjoint matches`
2. `ID ${first.outputs.id}: choose the first encountered pair regardless of its final count or numeric tie order`

When no first and zeroBudget, prompt template: `Current requestedMerges=${result.outputs.requestedMerges}, corpusBytes=${result.outputs.corpusBytes}. Why is there no first selection?`

0. `No first selection means the corpus is malformed and must be padded`
1. `The requested budget is 0, so training never enters a round, even if the corpus has adjacent byte pairs; the target keeps byte IDs plus only explicitly requested EOS`
2. `A budget of 0 still requires fabricating rule256 from the first two visible characters`

When no first and positive budget, prompt template: `Current requestedMerges=${result.outputs.requestedMerges}, corpusBytes=${result.outputs.corpusBytes}, actualMerges=${result.outputs.actualMerges}. Why is there no first selection?`

0. `Fewer than two Unicode scalars always means fewer than two byte tokens`
1. `The valid corpus has ${result.outputs.corpusBytes} initial byte token(s), fewer than two; no adjacent pair exists, so the positive budget stops early without inventing a rule`
2. `The requested budget must be reached by inventing pairs and padding tokens`

Each live correct option states the actual value **and** its mechanism. Feedback distinguishes budget0 from byte-short corpus, count overlap from replacement overlap, and é's two bytes from its one scalar. Empty corpus with budget0 uses the zero-budget explanation; empty/one-byte corpus with positive budget uses actual early-stop evidence; é with positive budget uses the **real selection** branch.

**overlap-count-versus-replace**

0. `Frequency3; two disjoint replacements give [256,256], because counting visits positions0/1/2 but replacement consumes pairs at0/2`
1. `Frequency2; [256,256], because overlap must be excluded when counting as well as replacing`
2. `Frequency3; [256,256,256], because every counted overlap can consume the same middle byte again`

**rank-versus-longest**

0. `Use string-key order so (257,257) beats (97,98); choose any longest dictionary prefix`
1. `Use insertion order for ties; encode [258,99] because the later ab piece is a longest prefix`
2. `Use numeric tuple order so (97,98) wins round2 over (257,97)/(257,257); encode [97,256] because rank0 merges bc before the later ab rule can apply`

Static/transfer question values explicitly name their fixed example states; the live question alone follows current saved values. All five have corrective feedback explaining each mechanism and the failure in distractors. No old IV37/38 exercise is changed.

## Actual selectors and deferred interaction contract

Lead renderer (unchanged by A):

- Container `[data-lesson="IV-39"]`; heading `#IV-39-lab-title`.
- Text controls `#IV-39-corpus`/name corpus and `#IV-39-text`/name text, labels Training corpus/Input text, byte bound24. Numeric selects `#IV-39-merges`/name merges and `#IV-39-eos`/name eos.
- First four `[data-output="corpusBytes"]`, `[data-output="byteCount"]`, `[data-output="actualMerges"]`, `[data-output="tokenCount"]`.
- Reset button accessible name `Reset example`; trace select `#IV-39-trace`; Previous step/Next step buttons; `[data-selected-step="stepID"]`; invalid alert `#IV-39-error`.
- Five fieldsets `[data-question="exact-ID-above"]`; radio group name `IV-39-${question.id}`. Correct/try-again feedback has role status. Edit/reset/seek clears graded answers. Invalid state hides numerical summary/projection/trace/inspector/questions together while retaining raw text drafts.

A view:

- Root accessible name `IV-39 complete learned byte-pair computation`.
- `[data-text="corpus"]`, `[data-text="input"]`, `[data-source-bytes="corpus"]`, `[data-source-bytes="target"]`.
- `[data-training-stop]`, optional `[data-no-training]`, actual `[data-training-round="r"]`, `[data-candidate="r-j"]`, `[data-rule="r"]`.
- `[data-bpe-pass="train-r"]`/`[data-bpe-pass="encode-r"]`, `[data-snapshot="TrainRrBefore"]`/After and Encode equivalents; `[data-scan="train_replace_r_p"]`/encode equivalent; p is current-token input position, so matched scans can skip indices.
- `[data-token-stream="corpus"]`/target; `[data-decoded="corpusDecoded"]`/decoded; `[data-expanded-bytes="corpus"]`/target.
- `[data-vocabulary-items]`; expandable exact operations `[data-operation="stepID"]` with aria-current=step for the selected record. Saved scan rows use the same selected-step semantic marker.

## Independently recounted source anchors and final handoff

Manual default recount (no execution): setup/final2 + corpus/target scalar encoders4+6 + round0(count3+compare2+select1+rule1+replace2)=9 + round1(1+1+1+1+1)=5 + target passes3+2 + corpus inverse(expand1+scalar4)=5 + target inverse(expand2+scalar6)=8 =**44 steps**. Tensor count: source descriptor groups12 + TrainInitial1 + two rounds each(final candidate columns3+Before/After2)=10 + CorpusIDs1+rule columns3+rule byte expansions2=6 + EncodeInitial1+two pass Before/After4+TargetIDs1=6 + decoded byte streams2 =**37 nonempty tensors**. EOS appends/strips add2 steps ->46 and retain37 tensor IDs. Requested merges3/4 yield one real train_stop after the same two learned rules ->45 steps, or47 with EOS. These are hand-derived authored expectations, not observations of a run.

é/é,merges4,eos0: bytes[195,169] each, frequency1 selects rule256=(195,169), both final ID streams[256], actualMerges1, summary[2,2,1,1], then one early stop. Signed-zero state fields are numerically valid zero; arithmetic equality, not Object.is(-0,0), is the declared numeric comparison convention. D owns the deferred direct/V5 assertions.

Final owned paths: src/parts/p09/model/bpe.ts; src/parts/p09/model/iv39.ts; src/parts/p09/IV39Lab.tsx; src/parts/p09/BPEView.tsx; src/parts/p09/bpeControls.ts; documentation/parts/p09/A_BPE_AUTHOR_NOTES.md. No caller, shared renderer, test/oracle, old Part, manifest or Git index was edited by A. Planned independent entry points belong to D: oracle/p09/bpe_authority.py and iv39_integer.py; tests/unit/p09/iv39.test.ts; tests/unit/platform/p09b-python-parity.test.ts; later E owns tests/e2e/p09/iv39.spec.ts. All remain unrun by A.

IMPLEMENTATION COMPLETE — UNVALIDATED — OWNER VALIDATION REQUIRED. Source review only; compilation, runtime/browser layout, native codec parity and executable tests remain deferred under the human FluxGeo M4/M5 hold. No remaining source-level mathematical blocker was found in A's bounded manual review; this is not runtime acceptance or a freeze. **Zero nested agents, zero heavy execution, zero Git mutations. NO FURTHER WRITES after final A handoff.**
