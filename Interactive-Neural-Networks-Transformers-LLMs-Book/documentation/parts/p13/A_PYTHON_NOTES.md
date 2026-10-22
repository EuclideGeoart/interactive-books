# IV-51 Python canonical source — B2

IMPLEMENTATION COMPLETE — UNVALIDATED — OWNER VALIDATION REQUIRED.

Static source status: SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED. Baseline whole XII `6dcac29130260e377f862f606f2b326e8d4d1fa6`; accepted counts remain 50/250/12. Final binding follows the human owner's explicit adoption of the complete A2 numerical FIRST inventory, descriptor.value capture and catch-only-NumericalFault fixes. This coordination boundary is not runtime freeze or a chapter/source gate.

Changed paths are exactly `code/python/p13/packing_reference.py`, `code/python/p13/iv51.py` and this note. The predecessor's actual saved NumPy mechanics were retained, not restarted. D's independent FIRST paper and all older sources remain untouched. Caller search found the new wrapper and the helper's explicit assertion leaf; no old caller/export/config needs editing. Parent owns unit/V5/oracle/teaching/UI integration and registration.

## Actual five-file source closure

All FIVE actual local files have been read as source:

1. `code/python/p13/iv51.py` loads its adjacent `packing_reference.py` with `Path(__file__).resolve().with_name("packing_reference.py")`.
2. `code/python/p13/packing_reference.py` loads `code/python/p09/iv39.py` with `Path(__file__).resolve().parents[1] / "p09" / "iv39.py"`.
3. `code/python/p09/iv39.py` loads its adjacent `bpe_reference.py` with `Path(__file__).resolve().with_name(...)`.
4. `code/python/p09/bpe_reference.py` loads its adjacent `token_reference.py` in the same way.
5. `code/python/p09/token_reference.py` supplies the manual UTF codec, NumericalFault/guarded, old trace storage and old tensor serialization.

Preserve this relative p13/p09 layout when showing or copying raw sources. All loads use private importlib names and actual file locations, independent of caller cwd; no bare-module namespace replacement is needed. NumPy and Python's standard library are runtime dependencies, not additional local source files. No oracle, native-codec answer, fixture or generated record is imported. No dependency self-check runs.

`derive_iv51(state)` is the public canonical query. `tokenize_documents(state)` validates and detaches the complete ten-field raw state, then tokenizes docA followed by docB. Its ordered private return is `{state,docA,docB}`; each document has `{record,contentIDs,sequenceIDs}`, with an entire actual old record and int32 arrays. `_tokenize_document` is private, not an additional raw-input API. `pack_arrays(tokenized)` consumes only that trusted result and returns actual int32 ID/index/position/requested-mask/running-count arrays, bool predicates and Python integer counts. There is no hidden issuance/history/cache/global production state.

Each document makes one genuine `derive_iv39({corpus:'abab',text:doc,merges,eos:0})` call. It performs its own repeated fixed-corpus training and actual inverse paths. SourceBytes and TargetIDs come from those returned tensors; no hand lookup or retokenization supplies the content IDs. One explicit EOS512 is appended per document after EOS-off tokenization. Both full old traces/tensors/texts remain under unique docA_/docB_ scopes. The honest inner byteBound24/mergeBound4 evidence is preserved alongside the narrower outer two-byte/two-merge policy.

## Raw boundary and exact faults

Only `type(state) is dict` is accepted publicly. Dict subclasses and all mappingproxies are rejected before iteration/item access, including proxies wrapping hostile custom mappings. Immutable DEFAULT_IV51 stays a mappingproxy; the no-argument CLI uses `dict(defaults)`. Exact built-in string keys and the exact ten-field set are checked before values. Both string types precede every numeric field; all eight numeric domains precede either document's semantics. Accepted numbers are exact built-in int/float, excluding bool; finite arbitrary-precision integers are compared with the bounded domain before int/float conversion.

Default/validation order is `{docA:'ab',docB:'ba',merges:0,blockSize:6,isolate:1,m0:1,m1:1,m2:1,m3:1,m4:1}`. Returned state follows this order even when the caller inserted keys differently. Finite integral floats and allowed signed zero are accepted.

Exact adopted reasons:

- Wrong root: INVALID_INPUT `state must be a plain object.`
- Wrong key set/type: INVALID_INPUT `state must have exactly docA, docB, merges, blockSize, isolate, m0, m1, m2, m3, m4 as own fields.`
- Wrong string type, A then B: INVALID_INPUT `FIELD must be an actual string, without coercion.`
- For each numeric in default order, wrong type/nonfinite: NONFINITE `FIELD must be an actual finite number.` Finite wrong domain: INVALID_INPUT `merges must be an integer from 0 to 2.`, `blockSize must be 3 or 6.`, or `FIELD must be numeric 0 or 1.` Inactive masks are validated too.
- Complete docA semantics, then complete docB: UTF16 units>2 => UNSUPPORTED_SIZE `FIELD: more than 2 UTF-16 units necessarily exceeds this 2-byte field.` Then actual old strict codec faults are prefixed `FIELD: ` without changing the old reason. Actual SourceBytes>2 => UNSUPPORTED_SIZE `FIELD: the actual UTF-8 encoding exceeds 2 bytes; shorten this field explicitly.` Alphabet => UNAVAILABLE `FIELD: only raw a/b letters are supported; no trimming or normalization is performed.` Empty => UNAVAILABLE `FIELD: provide a nonempty document; its first content piece is given.`

Thus docB nonstring beats docA bad numerics; any numeric fault beats docA Unicode; docA empty beats docB oversized. Lone surrogate reasons retain exact old offsets. A two-unit supplementary scalar reaches actual-byte rejection, é reaches alphabet rejection, and € reaches actual-byte rejection. No partial successful trace escapes unavailable outcomes. Python has no own-data-descriptor/accessor representation for exact dict JSON; rejecting user-defined mappings prevents those access paths rather than emulating JavaScript descriptors.

## Ordered complete record

Defined root order is `status,outputs,steps,tensors,texts`; unavailable is exactly `status,code,reason`. All output data is ordinary detached JSON-compatible storage, with `deepcopy` at the final boundary. NumPy arrays are flattened explicitly in row-major order. No native codec, neural forward/softmax/probability/NLL/gradient/optimizer/training result supplies any value.

The first 42 outputs are, in order:

`packedTokens,paddingSlots,allowedCells,validTargets,merges,blockSize,isolate,chunks,classCount,byteBound,physicalSlots,predictionRows,tokenizerCalls,appendedEOS,neuralCalls,objectiveComputed,docAContentTokens,docBContentTokens,frames,tensorCount`, then docA followed by docB each prefix + `_` + `corpusBytes,byteCount,actualMerges,tokenCount,requestedMerges,corpusTokens,eos,byteBound,vocabularyItems,corpusEqual,equal`.

Every actual step output then becomes an alias `${step.id}_${key}` in step/key insertion order. No input aliases or omitted false gates. Default S6 has 474 scalar outputs:42 summary+2*84 old aliases+264 new aliases. General new alias count is120+24*S. Maximum S6 has622 outputs:42+2*158+264. These are manual source counts, not observed serialization.

All steps retain exact six-field order `id,label,equation,explanation,inputs,outputs`. Order: setup; all actual docA old steps then docA_append_eos; all actual docB old steps then docB_append_eos; slot_0..5; allowed_0..5; alignment_0..4; counts; finish. Actual old step prose, equations, scalar-key order and values are copied unchanged except prefixed IDs. No three-field private projection substitutes for a full old step. Old scalar-key families are the complete adopted A FIRST inventory and the actual three p09 sources in the closure above; every actual record is copied, not regenerated from a shortened inventory.

New scalar-key order:

- setup inputs merges,blockSize,isolate,m0..m4; outputs slots,chunks,classCount,byteBound,tokenizerCalls,EOS,PAD.
- append inputs docID,contentTokens,tokenizerEOS; outputs eosPosition,eosID,sequenceTokens.
- slot inputs globalIndex,packedTokens,blockSize,isolate; outputs id,docID,docPosition,chunkID,chunkPosition,positionID,valid.
- allowed inputs globalQuery,chunkID,queryPosition,queryID,queryDocID,queryValid,isolate; then for each local k, keykGlobalIndex,keykPosition,keykID,keykDocID,keykValid. Outputs each keykCausal,keykSameDoc,keykIsolationGate,keykAllowed, then rowAllowed,allowedRunning. All S key results come from the actual saved Allowed array, including false future/cross-document/PAD cells.
- alignment inputs row,inputGlobalIndex,targetGlobalIndex,isolate,requestedMask; then interleaved input/target ID,DocID,DocPosition,ChunkID,ChunkPosition,PositionID. Outputs inputValid,targetValid,sameChunk,sameDoc,isolationGate,structuralMask,effectiveMask,targetRow,validTargetsRunning.
- counts inputs docASequenceTokens,docBSequenceTokens,physicalSlots,predictionRows; outputs packedTokens,paddingSlots,allowedCells,validTargets.
- finish inputs tokenizerFrames,tokenizerTensors; outputs tokenizerCalls,appendedEOS,neuralCalls,objectiveComputed.

All scalar gates are numeric0/1. Every tensor has field order `id,shape,axes,dtype,values,provenance,precision`, precision0, actual int32/bool values and the adopted exact prose. First all actual old docA tensors, then all old docB tensors; only ID prefix and provenance prefix change. Provenance is exactly `Actual D IV39 call; fixed corpus abab, EOS off. ` + old provenance. Full old shapes/axes/values/dtypes remain intact.

New tensor order is:

1. ActiveIDs `[V]`, axis Class, int32; restricted prediction IDs, PAD excluded.
2. docA_ContentIDs `[Na]`, ContentPosition; docA_SequenceIDs `[Na+1]`, DocumentPosition; docB_ContentIDs `[Nb]`; docB_SequenceIDs `[Nb+1]`; all int32. Content and sequence provenance retain actual old EOS-off copying and explicit append disclosure.
3. SlotIDs,SlotGlobalIndices,SlotDocIDs,SlotDocPositions,SlotChunkIDs,SlotChunkPositions,SlotPositionIDs,SlotValid: `[C,S]`, Chunk/Slot. SlotValid bool, others int32.
4. Allowed `[C,S,S]`, Chunk/Query/Key, bool.
5. InputIDs,TargetIDs,InputDocIDs,TargetDocIDs,InputDocPositions,TargetDocPositions,InputChunkIDs,TargetChunkIDs,InputChunkPositions,TargetChunkPositions,InputPositionIDs,TargetPositionIDs,RequestedMask,InputValid,TargetValid,SameChunk,SameDoc,IsolationGate,StructuralMask,EffectiveMask,TargetRows,ValidTargetsRunning: `[5]`, PredictionRow. First13 and last2 int32; InputValid through EffectiveMask bool. RequestedMask is actual numeric int32 metadata, not bool.

New provenance strings and every policy/label/equation/explanation are literal bindings to the adopted A source, visible in iv51.py. Text order is docA,docB,tokenizerPolicy,separatorPolicy,contextPolicy,targetPolicy,paddingPolicy,objectivePolicy,provenance,modelVocabulary, followed by all eleven old text keys for docA then docB in their original order: corpus,input,corpusDecoded,decoded,corpusLabels,corpusExpansions,targetLabels,targetExpansions,ruleLabels,ruleExpansions,trainingStop. Total32. contextPolicy has the actual isolation/concatenation branch; old labels/expansion JSON/trainingStop prose are copied whole.

## B2 FIRST source recount and manual anchors

This independently recomputed the owner's counts from saved TypeScript and actual old Python source before final binding, without execution. It is a public-source inventory check, not D's preserved pre-implementation FIRST derivation.

New frames: setup1 + explicit EOS2 + slots6 + grouped allowed6 + alignment5 + counts1 + finish1 =22. New tensors: ActiveIDs1 + Content/Sequence4 + slot columns8 + Allowed1 + alignment columns22 =36.

For a two-byte document, old frame contributions are:

| Contribution | merges0 | merges1, ab / ba | merges2, ab / ba |
| --- | --- | --- | --- |
| setup | 1 | 1 / 1 | 1 / 1 |
| corpus+target UTF encoding | 6 | 6 / 6 | 6 / 6 |
| corpus training rounds | 0 | 9 / 9 | 14 / 14 |
| target rank scans | 0 | 1 / 2 | 2 / 4 |
| corpus expansion+decode | 8 | 6 / 6 | 5 / 5 |
| target expansion+decode | 4 | 3 / 4 | 3 / 4 |
| roundtrip comparison | 1 | 1 / 1 | 1 / 1 |
| per-call total | 20 | 27 / 29 | 32 / 35 |

First training round:3 pair counts+2 comparisons+selection1+rule1+replacements2=9 frames. Second:one of each=5. Corpus decoding keeps four scalars; expansion falls4→2→1 IDs. ab scans one current piece per rank; ba/aa/bb scan two. At one-byte L1 the old counts are smaller: merges0 gives17. No computation script counted anything.

Old tensors are18 at merges0. Each rank adds candidate3+training snapshots2+target snapshots2+rulebytes1=8, plus three shared rule columns for nonzero merges:29 at merges1,37 at merges2. Nonempty inputs make these genuine arrays. Combined exact source counts:

| State family | frames | tensors |
| --- | --- | --- |
| default ab/ba, merges0 | 20+20+22=62 | 18+18+36=72 |
| ab/ba, merges1 | 27+29+22=78 | 29+29+36=94 |
| ab/ba, merges2 | 32+35+22=89 | 37+37+36=110 |
| aa/bb, merges2 maximum | 35+35+22=92 | 37+37+36=110 |

Block size/isolation/requested masks change values but not counts. Signed conservative frame caps102/128 and old trace cap512 remain unchanged.

Manual math anchors: default slots `[97,98,512,98,97,512]`; S6 isolated allowed12/effective11011/count4, concatenated allowed21/effective11111/count5. S3 both modes allowed12/effective11011/count4. Merged ab/ba slots `[256,512,98,97,512,768]`; S6 isolated allowed9/effective10110/count3 versus concatenated allowed15/effective11110/count4; S3 isolated allowed7/effective10010/count2 versus concatenated allowed9/effective11010/count3. The same-document b→a pair2 is cut by the chunk boundary. One-byte a/b gives four tokens/two PAD, isolated allowed6/effective10100/count2. All-zero requests preserve permissions and give validTargets0. PAD targetRow−1 is never gathered; all-false PAD query rows never enter softmax.

## CLI, explicit leaves and deferred validation

`iv51.py` is the actual entry point. No argument means a copied full default; one JSON argument completely replaces it; `-` reads stdin. Nested duplicate keys and NaN/Infinity/-Infinity constants reject through object_pairs_hook/parse_constant. Missing/extra keys reject through the raw guard. Query JSON uses allow_nan=False and compact separators. Parsing ValueError/OSError alone becomes an INVALID_INPUT record; derive runs outside that catch. Only known NumericalFault is converted by guarded; unknown implementation errors propagate. JSON serialization errors propagate too.

`--self-check` is mutually exclusive with a state argument, calls only iv51.source_self_check outside the query catch, and makes no implicit default query. That explicit leaf has literal checks for complete root/summary/step/alias/tensor order and dtypes, exact source counts, default/concat/chunk/merged/PAD/one-byte cases, all-zero masks, cut same-document targets, detachment, exact fault precedence/reasons, duplicate keys and constants. Its unknown-error assertion temporarily replaces pack_arrays and restores it in finally, proving the intended propagation boundary when the owner eventually runs it.

Check-leaf graph: imports and normal queries call ZERO declared self-check leaves. Explicit iv51.source_self_check calls derive_iv51 and strict JSON parsing, but no other self-check leaf. The separate packing_reference.source_self_check calls actual mechanics and guarded faults, including hostile dict/proxy rejection, but no other check leaf. Readonly iv39.source_self_check calls readonly bpe_reference.source_self_check; neither is reached by IV51 import/query/self-check. No dependency check or hidden old check is added. Parent owns unit/V5/independent witness validation; none is claimed here.

All imports, test discovery/tests, Python/NumPy/numerical programs, oracles, fixture generation, typecheck/compiler/build/install/server/browser/screenshots/a11y/offline/bench/profile/training remain UNRUN. Only source reads, manual arithmetic, scoped text edits and cheap read-only Git inspection were used. No Git mutation, nested agent, app message, worktree creation, gate/freeze/count increment or release occurred. Runtime parity, actual CLI behavior and complete-record comparison await owner validation after the hold is lifted.
