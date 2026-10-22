# IV51 A2 FIRST — actual numerical inventory

SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED. FIRST saved before UI completion. Owner adoption, B/D binding, final source gate, registration and numerical freeze are NOT claimed. Baseline wholeXII 6dcac29130260e377f862f606f2b326e8d4d1fa6; accepted counts remain 50/250/12. This fresh continuation read the complete signed dispatch p13a.md, OWNER_DERIVATIONS.md, master execution/plan, authoring/tensor contracts, exact curriculum51 and actual reused source. Predecessor core source was preserved.

Ownership is exactly model/packing.ts, model/iv51.ts, IV51Lab.tsx, PackingView.tsx under src/parts/p13, plus this note. No other writes, Git mutations, nested agents, app messages or worktrees. The parent owns canonical/oracle/fixtures/test sources, MDX, registration and integration. No authored imports, discovery, tests, numerical scratch, Python/NumPy, oracle/fixture generation, TS/typecheck/compiler/build/install/server/browser/screenshots/a11y/offline/bench/profile/training were executed.

## Source scope and two bounded corrections

Caller search found deriveIV51 only in its saved definition before the new lab; tokenizePackingDocument is called twice by deriveIV51. No prior caller/export/config/fixture was changed. New IV51Lab consumes deriveIV51 and exports exercisesIV51; PackingView consumes the saved defined result. Parent wires chapter/manifest/tests separately.

1. deriveIV51 imports NumericalFault and catches ONLY instanceof NumericalFault, returning snapshot(unavailable(error)); every unknown exception propagates. The old IV39 catch-all remains READONLY: its historical behavior is preserved, not misrepresented as newly narrowed. Future CLI unknown-error handling must distinguish errors that actually escape deriveIV51. Shared TextLessonLab has its own historical presentation catch; no shared edit was made.
2. packingState checks all descriptors first, retains the descriptor objects, then builds a fresh Object.fromEntries in default order from descriptor.value. String and numeric checks use only this detached raw object; there is no subsequent original state[key] read. Own accessors reject before any value check. This avoids Proxy.get for data-field access; getPrototypeOf/ownKeys/getOwnPropertyDescriptor traps remain normal platform behavior. No Proxy detection or authenticity promise was added. Parent owns the meaningful get-trap boundary source assertion.

## Raw state, order and exact faults

Default and own-field order is exactly {docA:'ab',docB:'ba',merges:0,blockSize:6,isolate:1,m0:1,m1:1,m2:1,m3:1,m4:1}. PackingState has two string and eight number fields, no optional field. Caller insertion order may differ; validation and detached return use default order. Signed zero is accepted where numeric zero is allowed.

Validation precedence:

1. Nonobject/null/array/nonplain prototype: INVALID_INPUT `state must be a plain object.` Plain Object.prototype or null accepted.
2. Reflect.ownKeys exact set/count (including rejection of symbols/extras/missing): INVALID_INPUT `state must have exactly docA, docB, merges, blockSize, isolate, m0, m1, m2, m3, m4 as own fields.`
3. In default order, missing/accessor descriptor: INVALID_INPUT `state.KEY must be an own data field, not an accessor.` ALL ten descriptor checks precede capture/type checks. Nonenumerable data fields are accepted.
4. Capture descriptor.value into detached raw; check docA then docB actual string types: INVALID_INPUT `KEY must be an actual string, without coercion.` Both precede every numeric fault.
5. Numeric order merges,blockSize,isolate,m0,m1,m2,m3,m4. For EACH field, nonnumber/nonfinite: NONFINITE `KEY must be an actual finite number.` Finite domain failure: merges INVALID_INPUT `merges must be an integer from 0 to 2.`; blockSize INVALID_INPUT `blockSize must be 3 or 6.`; other fields INVALID_INPUT `KEY must be numeric 0 or 1.` No inactive mask bypass.
6. Complete docA semantics, then complete docB semantics through the helper below. Thus any numeric-field fault precedes either document's Unicode/size/alphabet/empty semantics. No trimming/coercion/normalization.

Public pure signature is `tokenizePackingDocument(text: string, merges: number, field: 'docA' | 'docB' = 'docA'): PackingDocument`. Ordered return keys: contentIDs:number[], sequenceIDs:number[], activeIDs:number[], result:DefinedTextResult. Return is detached/deep frozen through snapshot; no hidden issuance/global state/history. This helper throws NumericalFault for known invalid inputs; it does not return unavailable. It is available for IV52 without changing its API.

Helper guard order/reasons: invalid field => INVALID_INPUT `field must be docA or docB.`; text actual string check as above; numeric merges guard as above; text.length>2 => UNSUPPORTED_SIZE `FIELD: more than 2 UTF-16 units necessarily exceeds this 2-byte field.`; genuine deriveIV39({corpus:'abab',text,merges,eos:0}); known old unavailable => NumericalFault(old code, `FIELD: OLD_REASON`); actual saved SourceBytes.length>2 => UNSUPPORTED_SIZE `FIELD: the actual UTF-8 encoding exceeds 2 bytes; shorten this field explicitly.`; alphabet => UNAVAILABLE `FIELD: only raw a/b letters are supported; no trimming or normalization is performed.`; empty => UNAVAILABLE `FIELD: provide a nonempty document; its first content piece is given.`

Strict old UTF16 scan precedes its encoding: lone high/low surrogate INVALID_INPUT `FIELD: Unpaired high surrogate at UTF-16 offset I.` / `FIELD: Unpaired low surrogate at UTF-16 offset I.`. Outer >2 storage-unit failure happens first; a two-unit valid supplementary scalar gets actual-byte failure, not alphabet. Two-unit malformed strings get surrogate failure, even if an earlier scalar would exceed the outer byte cap. Valid é (two bytes) reaches alphabet UNAVAILABLE; valid € (three bytes) reaches outer byte UNSUPPORTED_SIZE. Old fixed corpus always valid. No fake successful record/partial old trace escapes any unavailable result.

Helper contentIDs are copied actual old TargetIDs (EOS off). sequenceIDs append exactly one EOS512. activeIDs is [97,98,512,256,257].slice(0,3+merges), not tokenizer full-byte vocabulary. For fixed abab actual rules are rank0 (97,98)->256 bytes[97,98], rank1 (256,256)->257 bytes[97,98,97,98]. No accepted two-byte document emits257, but it is a genuine active class at merges2. PAD768 is excluded. Each helper makes ONE actual old call; derive makes TWO, preserving both complete records, not shared fictional training. Outer two-byte/two-merge policy does not overwrite honest inner byteBound24/mergeBound4 evidence.

## Ordered public root, summaries, aliases and texts

Defined root exact order: status='defined', outputs, steps, tensors, texts (textResult insertion order preserved by snapshot). Unavailable root exact order: status='unavailable', code, reason. No other root keys, optional state, wrapper, fake training result or hidden cache.

outputs summary exact order (42 keys):

`packedTokens,paddingSlots,allowedCells,validTargets,merges,blockSize,isolate,chunks,classCount,byteBound,physicalSlots,predictionRows,tokenizerCalls,appendedEOS,neuralCalls,objectiveComputed,docAContentTokens,docBContentTokens,frames,tensorCount`, then for docA followed docB each prefix + `_` + `corpusBytes,byteCount,actualMerges,tokenCount,requestedMerges,corpusTokens,eos,byteBound,vocabularyItems,corpusEqual,equal`.

First four are the house summary. byteBound=2,physicalSlots=6,predictionRows=5,tokenizerCalls=2,appendedEOS=2,neuralCalls=0,objectiveComputed=0. Each old summary byteBound remains24 and eos0. Then EVERY saved step output in step order/key insertion order is appended as `${step.id}_${key}`; no input aliases, omitted boolean gates, shortened private steps or rounded values. Step aliases are independent of summary keys. S6 default has 474 scalar output keys by hand:42 summary+2*84 old aliases+264 outer aliases. General outer alias count=120+24*S (192 at S3,264 at S6). Maximum old aliases158 each at merges2 length2/no ab match gives622 output keys at S6. These are manual source counts, not serialization evidence.

texts exact base order: `docA,docB,tokenizerPolicy,separatorPolicy,contextPolicy,targetPolicy,paddingPolicy,objectivePolicy,provenance,modelVocabulary`. Then docA followed docB each prefix + `_` + `corpus,input,corpusDecoded,decoded,corpusLabels,corpusExpansions,targetLabels,targetExpansions,ruleLabels,ruleExpansions,trainingStop`. Total32 text entries. docA/docB are exact raw strings. modelVocabulary is ordered `compact row R: public ID ID`. The complete literal policy prose remains in iv51.ts; only contextPolicy branches: isolate1=document-local positions/same-document keys/first piece given; isolate0=chunk-local positions/cross-document conditioning. All other policy text is unconditional. Prefixed old texts are copied without prose edits, including fixed corpus, actual reconstruction, exact labels/JSON byte-expansion arrays and requested-budget-completed vs zero-budget trainingStop. No old evidence is lost.

## Complete ordered steps and all scalar-key families

Every step exact six-field order: id,label,equation,explanation,inputs,outputs. No state key. textTrace validates exact int32 operands/results and <=512 frames; snapshot detaches/freezes all nested plain arrays/objects. Old literal label/equation/explanation/input/output records are copied verbatim, changing ONLY step.id by doc prefix. Their authoritative literal prose is in readonly p09/model/{iv39,bpe,unicode}.ts; this is the actual dependency closure, not pseudocode. Each public old step retains all six fields.

Overall ordered IDs:

1. setup.
2. All docA old steps in their actual order below, then docA_append_eos.
3. All docB old steps in their actual order below, then docB_append_eos.
4. slot_0..slot_5.
5. allowed_0..allowed_5 (six grouped global queries even at S3).
6. alignment_0..alignment_4 (ALWAYS five physical shifted rows).
7. counts, finish.

For EACH document D=docA/docB, old step sequence before prefix:

`setup`; `corpus_scalar_0..3`; `source_scalar_0..L-1`; for each requested rank r (0..merges-1): `train_count_r_p` for each adjacent current-token position, `train_compare_r_j` for sorted numeric candidate tuples, `train_select_r`, `train_rule_r`, `train_replace_r_p` for scanned disjoint positions; then all target `encode_replace_r_p` in rank order; then `corpus_expand_0..Nc-1`, `corpus_decode_0..3`, `target_expand_0..N-1`, `target_decode_0..L-1`, `roundtrip`. No train_stop on fixed corpus at merges<=2; no old target_eos/strip_eos because eos0. Scalar indices/positions are actual old saved indices, never synthesized as contiguous replacement scans when matches skip a position.

All old scalar-key orders (braces preserve insertion order; numbered keys ascending):

- setup in {requestedMerges,eos}; out {corpusUnits,corpusScalars,utf16Units,scalarCount,byteBound,mergeBase,mergeBound,EOS}.
- corpus/source_scalar_i in {scalarIndex,utf16Offset,utf16Width,codePoint,unit0}; out {byteOffset,byteWidth,payload0,byte0} on every accepted ASCII input. General old codec adds unit1 for supplementary input and all payloadj then all bytej for multi-byte scalars, but these rejected outer inputs have no public defined IV51 record.
- train_count_r_p in {rank,position,left,right,countBefore}; out {countAfter,distinctPairs}.
- train_compare_r_j in {candidateIndex,left,right,frequency,bestLeft,bestRight,bestFrequency}; out {take,frequencyGreater,frequencyEqual,lexSmaller,bestLeft,bestRight,bestFrequency}.
- train_select_r in {rank,currentLength,candidateCount}; out {id,left,right,frequency}.
- train_rule_r in {id,left,right,leftWidth,rightWidth,leftByte0..,rightByte0..}; out {byteWidth,byte0..}.
- train/encode_replace_r_p in {rank,position,inputLength,left,right,newID,currentID,nextID,outputLength}; out {matched,id,consumed,nextPosition,outputLength}.
- corpus/target_expand_i in {index,id}; out {byteOffset,byteWidth,byte0..}.
- corpus/target_decode_i in {scalarIndex,byteOffset,byteWidth,byte0}; out {payload0,accumulator0,codePoint,utf16Width,unit0} on accepted ASCII.
- roundtrip in {corpusOriginalUnits,corpusDecodedUnits,corpusDecodedByteCount,originalUnits,decodedUnits,decodedByteCount}; out {corpusTokens,tokenCount,corpusEqual,equal}.

All outer scalar-key orders:

- setup in {merges,blockSize,isolate,m0,m1,m2,m3,m4}; out {slots,chunks,classCount,byteBound,tokenizerCalls,EOS,PAD}.
- D_append_eos in {docID,contentTokens,tokenizerEOS}; out {eosPosition,eosID,sequenceTokens}.
- slot_i in {globalIndex,packedTokens,blockSize,isolate}; out {id,docID,docPosition,chunkID,chunkPosition,positionID,valid}.
- allowed_q in starts {globalQuery,chunkID,queryPosition,queryID,queryDocID,queryValid,isolate}; for every LOCAL k=0..S-1 append {keykGlobalIndex,keykPosition,keykID,keykDocID,keykValid}. out for each k append {keykCausal,keykSameDoc,keykIsolationGate,keykAllowed}, then {rowAllowed,allowedRunning}. These contain every gate including false future/cross-document/PAD. Same-chunk membership is structural through the actual key-index construction.
- alignment_i in starts {row,inputGlobalIndex,targetGlobalIndex,isolate,requestedMask}; then interleaved {inputID,targetID,inputDocID,targetDocID,inputDocPosition,targetDocPosition,inputChunkID,targetChunkID,inputChunkPosition,targetChunkPosition,inputPositionID,targetPositionID}. out {inputValid,targetValid,sameChunk,sameDoc,isolationGate,structuralMask,effectiveMask,targetRow,validTargetsRunning}.
- counts in {docASequenceTokens,docBSequenceTokens,physicalSlots,predictionRows}; out {packedTokens,paddingSlots,allowedCells,validTargets}.
- finish in {tokenizerFrames,tokenizerTensors}; out {tokenizerCalls,appendedEOS,neuralCalls,objectiveComputed}.

All scalar booleans are exact numeric0/1; tensor booleans below are actual booleans. Counts sum actual saved gate products in ascending/row-major order. No softmax/NN/P/NLL/loss/optimizer/training call; allfalse PAD permission rows are storage policy, never valid softmax rows. Old FULLY_MASKED_ROW would apply if one incorrectly queried them.

## Complete ordered tensors, shapes, axes, dtype and provenance

Every tensor exact field order {id,shape,axes,dtype,values,provenance,precision}. All precision0. Shape storage is flat row-major plain arrays. Old tensors stay int32; new indicated boolean tensors hold true/false and dtype bool. No float64 tensors remain after construction. All old dimensions<=4 here, new dimensions<=6, largest new tensor has36 cells (Allowed at S6).

First ALL old docA tensors, then ALL old docB tensors, preserving old shape/axes/values/dtype/precision. Prefix each ID `D_`; provenance is exactly `Actual D IV39 call; fixed corpus abab, EOS off. ` + old provenance. No tokenizer tensor dropped, relabelled as packing output or rounded.

Per-document old tensor order:

- CorpusCodePoints,CorpusUTF16Offsets,CorpusUTF16Widths,CorpusByteOffsets,CorpusByteWidths: [4], axis Scalars; CorpusBytes:[4],Bytes.
- SourceCodePoints,SourceUTF16Offsets,SourceUTF16Widths,SourceByteOffsets,SourceByteWidths:[L],Scalars; SourceBytes:[L],Bytes (accepted a/b makes units=scalars=bytes).
- TrainInitialIDs:[4],Tokens.
- For each rank r: TrainRrCandidateLeft,TrainRrCandidateRight,TrainRrCandidateFrequency:[Kr],Candidates; TrainRrBefore:[current length],Tokens; TrainRrAfter:[replaced length],Tokens. K0=2,current4->2; K1=1,current2->1.
- CorpusIDs:[Nc],Tokens (Nc4/2/1 at merges0/1/2).
- ONLY when merges>0: RuleIDs,RuleLeft,RuleRight:[merges],Rules; Rule256Bytes:[2],Bytes; Rule257Bytes:[4],Bytes only merges2. No fake empty tensors at merges0.
- EncodeInitialIDs:[L],Tokens; for each rank EncodeRrBefore,EncodeRrAfter:[actual stream length],Tokens; TargetIDs:[N],Tokens.
- CorpusDecodedBytes:[4],Bytes; TargetDecodedBytes:[L],Bytes.

Old provenance literally comes from readonly iv39/bpe integerTensor calls: exact code points/UTF16 offsets and widths/UTF8 offsets and widths/manual bytes; initial training IDs; sorted actual candidate columns; full before/after scans; final corpus IDs; ordered rule IDs/operands/expansion bytes; initial/final target IDs; actual strict-decoder bytes. No old metadata is synthesized from the new numerical policy.

Then new tensors in EXACT order:

1. ActiveIDs:[V],Class int32. Provenance `Restricted prediction-class public IDs; PAD excluded; not the full tokenizer vocabulary.`
2. docA_ContentIDs:[Na],ContentPosition; docA_SequenceIDs:[Na+1],DocumentPosition; docB_ContentIDs:[Nb],ContentPosition; docB_SequenceIDs:[Nb+1],DocumentPosition. Content provenance `Actual old EOS-off TargetIDs, copied without lookup or retokenization.` Sequence provenance `Actual content IDs followed by exactly one explicit EOS512.`
3. SlotIDs,SlotGlobalIndices,SlotDocIDs,SlotDocPositions,SlotChunkIDs,SlotChunkPositions,SlotPositionIDs,SlotValid ALL [C,S], axes Chunk,Slot. SlotValid bool, others int32. Common provenance `Six physical slots, row-major; actual document/chunk identities and declared position policy.`
4. Allowed:[C,S,S], axes Chunk,Query,Key bool. Provenance `Actual conjunction of both validity flags, local causality and the declared document gate. No attention probabilities computed.`
5. ALL [5],PredictionRow in order: InputIDs,TargetIDs,InputDocIDs,TargetDocIDs,InputDocPositions,TargetDocPositions,InputChunkIDs,TargetChunkIDs,InputChunkPositions,TargetChunkPositions,InputPositionIDs,TargetPositionIDs,RequestedMask,InputValid,TargetValid,SameChunk,SameDoc,IsolationGate,StructuralMask,EffectiveMask,TargetRows,ValidTargetsRunning. First13 and last2 int32; InputValid through EffectiveMask bool. RequestedMask intentionally int32 raw0/1. Common provenance `All five physical shifted pairs, including excluded rows; copied saved operands and exact gate products.`

Slots always six; C=6/S. Real slots concatenate actual Asequence then Bsequence. PAD tail id768, docID/docPosition/positionID=-1, valid=false; physical global/chunk/local slot indices still exist on PAD. positionID=docPosition if isolate1 else chunkPosition on valid slots. Document first piece given in isolated conditioning; EOS512 is still a real target. Allowed = both valid AND localKey<=localQuery AND (!isolate OR sameDoc). Prediction pairs i->i+1 always retain actual IDs/positions, even when cross-chunk or excluded. Structural=inputValid*targetValid*sameChunk*isolationGate; effective=requestedMask*structural. targetRow=activeIDs.indexOf(targetID) if targetValid else-1; never gathered. All-zero masks validTargets0 is a defined packing record, not a claimed defined mean objective.

## Independent manual examples and exact reachable caps

At reset slots[97,98,512,98,97,512], docIDs[0,0,0,1,1,1], docPositions[0,1,2,0,1,2]. S6 isolate1 allowed12, effective[1,1,0,1,1], valid4; isolate0 allowed21, effective[1,1,1,1,1],valid5. S3 both modes allowed12/effective[1,1,0,1,1],valid4: pair2 crosses chunks.

Merges1/2 reset documents: slots[256,512,98,97,512,768], docIDs[0,0,1,1,1,-1], docPositions[0,1,0,1,2,-1]. S6 isolate1 allowed9/effective[1,0,1,1,0],valid3; isolate0 allowed15/effective[1,1,1,1,0],valid4. S3 isolate1 allowed7/effective[1,0,0,1,0],valid2; isolate0 allowed9/effective[1,1,0,1,0],valid3. Same-document b->a pair2 is cut by chunking. m0=0 subtracts one only when its structural row is valid. All m zero leaves valid0 and all saved permissions unchanged. q3/key0 reset is causal but isolation forbids it; separator ID alone does not.

Manual frame recount from actual readonly loops (no program): let L=1..2 bytes, N=post-rank0 content count (N=L except ab becomes1). Merges0 old B=14+3L (max20). Merges1 old B=21+2L+2N (ab27,ba29). Merges2 old B=25+2L+3N (ab32; aa/ba/bb35). Derivation: setup1+corpus encoding4+source encodingL+train frames0/9/14+target scan frames0/N/2N+corpus expansion4/2/1+corpus decode4+target expansionNfinal+target decodeL+roundtrip1. No EOS frames in old calls.

Outer22 frames = setup1+explicit EOS2+slots6+allowedrows6+alignments5+counts1+finish1. Default20+20+22=62. Merges1 default27+29+22=78. Merges2 default32+35+22=89. Max two two-letter non-ab docs (e.g. aa/bb), merges2:35+35+22=92. Safe signed102/128 frame caps remain conservative; textTrace cap512 is untouched.

Old tensors: 18 at merges0; 18+8m+3 when m>0 =>29/37. Reason: base12 codec+TrainInitial/CorpusIDs2+EncodeInitial/TargetIDs2+decoded2=18; each rank candidate3+train before/after2+encode before/after2+rulebytes1=8, plus shared RuleIDs/Left/Right3. All accepted arrays nonempty. Outer36=ActiveIDs1+document content/sequence4+slotcolumns8+Allowed1+alignment22. Default18*2+36=72; merges1 29*2+36=94; merges2 37*2+36=110, independent of chunk/mask/isolation. These counts independently agree with the owner's separately supplied source recount. No execution, runtime evidence or numerical freeze.

## FIRST boundary

Numerical/helper inventory is complete above before final UI binding. Parent must adopt/relay to B/D and owns source assertions, unknown-error CLI distinction, independent metadata/prose witness and eventual gate. No app message was sent. UI/exercise publication follows in this same owned note once saved. No source gate, registration, acceptance increment, release or runtime-pass claim.

## Owner adoption and A2 UI completion

The human/owner subsequently read and ADOPTED the complete numerical FIRST above: descriptor capture, narrowed catch, root/42 summary+all aliases/32 texts, all six step fields/key families/tensor metadata/provenance/helper inventory and counts. This is a numerical/schema coordination freeze, NOT runtime freeze or a chapter gate. No model changes followed adoption. The initial FIRST-boundary/adoption-pending wording above records the original pre-adoption checkpoint. B/D binding and parent unit/V5 source work are owner-coordinated; this author did not message or delegate to them.

Both UI files are now source-authored. IV51Lab imports the adopted DEFAULT_IV51/deriveIV51, unchanged TextLessonLab, PackingView and type-only house interfaces. Public exports are default IV51Lab, named iv51Controls, named exercisesIV51. PackingView exports default PackingView; SavedColumns/SavedOperation are private presentation helpers within its owned file. No shared renderer, other Part, registration, MDX or style file was edited.

The view follows house tables/tokens/type/spacing and uses no media, animation, added dependency or new parallel design system. Six physical slots, a full query/key permission grid and two five-row alignment tables express the data structures directly. Both documents show exact raw JSON text, actual SourceBytes/ContentIDs/SequenceIDs, strict reconstruction and actual learned-rule/expansion metadata. Both complete tokenizer six-field traces plus separate EOS appends are also available as saved operations. All slot columns and all22 alignment columns are visible, including excluded pairs and the actual outside-chunk target.

SavedColumns reads tensors by ID, displays stored values with String, retains shape/axes/dtype/precision/provenance, and has a caption, scope=col headers, scope=row headers and labelled focusable scroll region. Allowed grid uses only storage index globalQuery*S+localKey into the saved Allowed tensor; no gate is recomputed. It labels chunk/global query/local query rows and local key columns, with true/false text, not color. Selected gate/pair displays use actual saved step operands/results. SavedOperation shows all six public step fields, scalar keys/values and saved prose; aria-current=step marks a matching shared trace selection. No NN/P/loss/training or packing arithmetic is implemented in the UI. Formatting/iteration/index clamping are presentation only.

The local projection explicitly describes all multidimensional axes and boolean values. The reused renderer’s historical generic integer/one-dimensional inspector help is unchanged; actual tensor headers show true metadata and stored bool values. This wording limitation is not a numerical conversion or omitted evidence, and no unauthorized shared fix was made.

## All controls, selectors and live branches

TextLessonLab ID is IV-51; title is exact curriculum51; initial is a copy of DEFAULT_IV51. textControls order is docA then docB, labels `Document A — authored toy text` / `Document B — authored toy text`; byteBound=2. Shared native textareas: #IV-51-docA/#IV-51-docB, name docA/docB, no maxlength/cropping, no trimming/normalization. Custom intro and textHelp explicitly replace the old codec lesson’s empty-valid/domain text. Native text labels announce two-byte maximum; help and errors use aria-describedby, aria-invalid and shared role=alert.

Numeric controls order is merges,blockSize,isolate,m0,m1,m2,m3,m4, IDs #IV-51-KEY and matching name. Every one is a labelled native select. merges0/1/2; blockSize3/6; isolate0/1; m0..4 each0/1 in the shared details group `Five requested target masks`. No inactive field is omitted or skipped. Exact control labels/options are copied below from saved source; they are UI declarations, not executed checks.

Projection selectors (all inspection-only native selects, no derive/helper/raw edits, grading reset or trace seek):

- #IV-51-query: global queries0..5 always; initial3. Options label `Query Q: ID ID`, sourced from SlotGlobalIndices/SlotIDs. Stored local useState query is always one of these six indices; six rows persist for every valid input.
- #IV-51-key: local keys0..S-1 in the selected query’s saved chunk; initial0. Key index is clamped with min(keyChoice,S-1) when S shrinks. Options label `Local key K: global GLOBAL`, with global index from the selected allowed_q.inputs. It is never interpreted as an outside-chunk key. On S6→S3, old choices3..5 display local2; on subsequent expansion the retained choice may return. This is selection state only.
- #IV-51-prediction: physical rows0..4 always; initial2. Options label `Row I: input ID → target ID`, from saved InputIDs/TargetIDs. No row disappears with PAD, chunk cuts, document boundaries or mask0.

Shared controls/selectors: `[data-lesson="IV-51"]`; #IV-51-lab-title; Reset example; Previous step/Next step; #IV-51-trace; `[data-selected-step]`; #IV-51-error when unavailable; #IV-51-docA-help/#IV-51-docB-help. First four summary outputs are `[data-output="packedTokens"]`, paddingSlots,allowedCells,validTargets. Inspector exposes every scalar alias/text/tensor. Five fieldsets use `[data-question="ID"]` below; native radio name is `IV-51-ID`. Selecting an answer announces Correct/Try again plus the same corrective explanation. Raw input edits, reset and shared trace seek clear answers; projection selections do not. Shared trace reset/cursor behavior is reused without changes; no timed playback exists.

Projection publication selectors: `[data-packing-document="docA"]`/docB, `[data-packing-active-ids]`, `[data-packing-context-policy]`, `[data-packing-allowed]`, `[data-packing-cell]`, `[data-packing-pair]`, `[data-packing-selected-step="actual ID"]`, `[data-packing-objective-policy]`, `[data-packing-step="actual ID"]` plus optional aria-current=step. Cell and pair summaries have role=status/aria-live=polite/aria-atomic=true. Selects use visible labels and native keyboard interaction; scroll regions have tabIndex0 and descriptive aria-labels. Exact-text/code/dl/table CSS wraps and contains overflow using existing house classes and local .packing-view rules. Nothing relies on color, motion, hover or pointer-only controls.

Live branches are fully enumerated:

- No defined record: shared error branch shows actual unavailable code/reason; projection and all five questions absent; controls/reset remain. Both string drafts preserve entered content; numeric draft validation is shared, then the adopted derive owns raw semantic faults.
- Defined contextPolicy: isolate1/0 policy prose comes directly from saved result; positions displayed as saved. Both branches retain all physical rows and metadata.
- merges0: rules/expansions empty arrays shown honestly; merges1/2 show actual nonempty old arrays. Same fixed corpus remains disclosed separately for BOTH calls. No made-up no-merge steps.
- S3/S6: all six query rows still exist, with3/6 local-key columns; saved Allowed shape changes [2,3,3]/[1,6,6]. Global/chunk/local indices come from saved records.
- PAD valid=false and allfalse query/key cells are shown explicitly; excluded prediction rows retain IDs/positions/targetRow. No PAD neural or class prediction is invented.
- All requested masks0: valid packing, actual effective masks false, validTargets0; no fabricated mean loss. Policy disclosure is always present.
- Trace selection undefined/defined: optional selected-step text/aria-current; it never controls math. Selected query/prediction operation details are chosen from saved IDs independently of trace cursor.
- Question iv51-live-boundary-gate ONLY dynamic choice branch: permitted iff saved allowed_3.outputs.key0Allowed===1. Correct option0 has distinct Allowed/Forbidden text, reproduced literally below. Prompts/options/explanations also interpolate actual gate operands and actual counts. No question silently swaps its answer index. Question1/2/5 are fixed vocabulary/reset/transfer statements even after edits; their prompts say so. Question3 reads live summary counts; question4 reads the actual current query3/local0 cell.

## Exact controls and five graded questions, verbatim saved source

This textual publication includes every prompt, all three options, zero-based answer index, corrective explanation and dynamic template branch. `o` is the current saved outputs; `gate` is the saved allowed_3 step; permitted is its stored key0Allowed===1. No numerical helper is called by exercises. Answers in order are [1,2,1,0,2]. Exactly five questions, no duplicate graded set or hidden sixth question. The fixed reset example and transfer example are stated explicitly; the live count and gate questions use actual current saved numbers.

```tsx
export const iv51Controls: NumericControl[] = [
  { key: 'merges', label: 'BPE merge budget for each document (fixed corpus abab)', min: 0, max: 2, step: 1,
    choices: [{ value: 0, label: '0 — byte IDs' }, { value: 1, label: '1 — learn ab as ID256' }, { value: 2, label: '2 — also learn abab as ID257' }] },
  { key: 'blockSize', label: 'Slots in each chunk', min: 3, max: 6, step: 3,
    choices: [{ value: 3, label: '3 — two independent chunks' }, { value: 6, label: '6 — one chunk' }] },
  { key: 'isolate', label: 'Document context and position policy', min: 0, max: 1, step: 1,
    choices: [{ value: 0, label: '0 — concatenate documents; chunk-local positions' }, { value: 1, label: '1 — isolate documents; document-local positions' }] },
  ...Array.from({ length: 5 }, (_, i): NumericControl => ({ key: `m${i}`, label: `Requested mask m${i} for physical prediction row ${i}`, min: 0, max: 1, step: 1, group: 'Five requested target masks',
    choices: [{ value: 0, label: '0 — exclude this row' }, { value: 1, label: '1 — include only if structurally valid' }] })),
];
export function exercisesIV51(result: DefinedTextResult): Exercise[] {
  const o = result.outputs;
  const gate = result.steps.find(step => step.id === 'allowed_3')!;
  const permitted = gate.outputs.key0Allowed === 1;
  return [
    { id: 'iv51-separator-versus-policy', prompt: 'What does appending EOS512 after each document do by itself?',
      options: ['It automatically blocks every later query from reading earlier documents', 'It adds one explicit separator token; attention isolation and target inclusion still depend on their saved gates', 'It creates PAD768 and removes the preceding content target'], answer: 1,
      explanation: 'EOS512 is an actual sequence item and can be a shifted target. It carries no automatic attention mask. The allowed record separately checks validity, causality and the selected document policy; effective target masks also check chunk boundaries and your requested switches. PAD768 only fills unused physical storage and is outside the active prediction classes.' },
    { id: 'iv51-reset-shape-and-targets', prompt: 'At reset (ab, ba, no merges, one six-slot chunk, isolation on, all requested masks 1), which storage and target count are correct?',
      options: ['Shape [2,3] and five included targets, because EOS always joins documents', 'Shape [1,6] and six included targets, because every stored slot must predict', 'Shape [1,6], IDs [97,98,512,98,97,512], effective masks [1,1,0,1,1], and four included targets'], answer: 2,
      explanation: 'Byte IDs for ab are [97,98], and ba gives [98,97]. Appending one EOS to each gives six slots in one chunk: [1,6]. Five physical pairs connect adjacent slots. Row2 is EOS from docA to the first piece of docB, so isolation excludes it. The other four pairs remain included, including each document’s preceding-content-to-EOS pair. Six stored tokens do not imply six prediction rows.' },
    { id: 'iv51-live-counts', prompt: `Current packedTokens=${o.packedTokens}, paddingSlots=${o.paddingSlots}, allowedCells=${o.allowedCells}, validTargets=${o.validTargets}. Which interpretation uses the saved counts correctly?`,
      options: ['allowedCells is the language-model loss, so every allowed key adds a loss term', `There are ${o.allowedCells} true query/key permission cells and ${o.validTargets} effective prediction rows; these count different saved objects and no objective was computed`, 'validTargets includes every requested row even when its target is PAD or in another chunk'], answer: 1,
      explanation: `Allowed cells count the actual boolean Allowed tensor, with a key axis for every query. validTargets=${o.validTargets} is the ascending sum of the five EffectiveMask entries. Requested switches can remove structurally valid pairs but cannot restore excluded pairs. packedTokens=${o.packedTokens} includes both explicit EOS markers; paddingSlots=${o.paddingSlots} counts storage only. Even validTargets=0 is valid packing metadata; a later mean objective needs a separate nonzero-denominator check.` },
    { id: 'iv51-live-boundary-gate', prompt: `Inspect saved global query3 (chunk ${gate.inputs.chunkID}) and local key0 (global ${gate.inputs.key0GlobalIndex}). The saved key0Allowed is ${gate.outputs.key0Allowed}. Which explanation matches this cell?`,
      options: [permitted ? 'Allowed: both slots are valid, the key is causal, and the selected document gate permits it' : 'Forbidden: at least one saved validity, causal or document-policy gate is false; EOS alone does not decide the cell', 'Always allowed because a lower global index overrides document isolation and chunk boundaries', 'Always forbidden because every occurrence of EOS erases all earlier context'], answer: 0,
      explanation: `The actual saved operands are queryValid=${gate.inputs.queryValid}, keyValid=${gate.inputs.key0Valid}, causal=${gate.outputs.key0Causal}, sameDoc=${gate.outputs.key0SameDoc}, isolationGate=${gate.outputs.key0IsolationGate}, allowed=${gate.outputs.key0Allowed}. The local key belongs to the query’s own chunk. At reset, query3 and global key0 are in different documents, so isolation forbids the otherwise causal cell. With chunk size3, query3’s local key0 is global3, its own valid slot. Turning isolation off with chunk size6 permits earlier-document context and changes the conditioning policy.` },
    { id: 'iv51-transfer-chunk-cut', prompt: 'Transfer: use ab / ba, one merge, chunk size3, isolation on, all requested masks1. Does the same-document b → a pair at physical row2 contribute?',
      options: ['Yes: sharing a document overrides the chunk boundary', 'No: merging ab means the original ba text must be discarded', 'No: its actual target a is visible in the record but lies in the next chunk, so the structural and effective masks are 0'], answer: 2,
      explanation: 'The saved sequence is [256,512,98,97,512,768]. Pair2 connects b at global2 to a at global3: both belong to docB, but they lie in different three-slot chunks. sameChunk=0 forces structuralMask=effectiveMask=0 even with requestedMask=1, and even if isolation is later disabled. Isolated effective masks are [1,0,0,1,0], so validTargets=2. Setting all five requested masks to0 instead gives a defined packing record with validTargets=0, without computing or inventing a mean loss.' },
  ];
}
```

## A2 source-only review and exact NO-WRITE handoff

IMPLEMENTATION COMPLETE — UNVALIDATED — OWNER VALIDATION REQUIRED.

All five owned paths exist. Predecessor packing semantics/helper/records preserved; only owner-requested descriptor capture and narrowed catch changed the numerical files before adoption. FIRST inventory was saved before UI; the owner explicitly adopted/froze numerical/schema coordination before final UI source. No model change followed adoption. Final source reads checked both UI files, all five question declarations, full actual inventory and the two bounded numerical edits. Cheap Git whitespace/diff inspection is source-only evidence; it is not a test, compile or runtime result.

Manual review covered default and merged masks/counts, S3/S6 storage indexing, all six query rows/all five alignments surviving PAD/all-zero masks, actual gate-operand lookup, label/ID relationships, native selectors/radios, aria-live and table metadata. Parent's independent review of questions/public binder and teacher's final question binding remain owner work. Intended later tests are parent's unit/V5 and browser-source packets, not author-executed entry points. All automated/runtime/browser/type/a11y/offline/visual validation remains UNRUN; generic shared-inspector help wording remains the scoped limitation noted above.

NO-WRITE HANDOFF — STOP. A2 authored work is complete for these exact five paths; no ownership transfer is performed by A2. Lead closes this continuation before reassigning any of them. Zero nested agents, zero app messages, zero Git mutations, no source gate/freeze/count increment/release. Source status only; accepted50/250/12 unchanged.
