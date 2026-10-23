# IV64 A numerical FIRST — source authoring in progress

Exclusive A paths: model/systems.ts, model/iv64.ts, model/timing-work.ts, and this note (all under src/parts/p15 or documentation/parts/p15). Authority: signed F_OWNER_DERIVATION after supplied IV63 commit c7ab04ce5958f025f6e76c48f495ea513d038671; no Git verification is claimed. All checks UNRUN; runtime0; timing NOT_MEASURED; zero nested agents. This substantive FIRST is saved before reading any IV64 producer/canonical/oracle implementation. No metadata adoption is claimed.

The selected arithmetic is fixed: d=M/Hq, J=Hkv*d; six per-layer parameter terms M*M, M*J, M*J, M*M, M*F, F*M are added in Q,K,V,O,FF1,FF2 order. At the default they are 16,8,8,16,32,32, with running sums 16,24,32,48,80,112. Tied embedding 32 plus distinct-layer weights 224 gives 256 parameters and 512 represented bytes. K and V each have 12 elements/24 bytes at S3, 16 elements/32 bytes at S4, 20 elements/40 bytes at S5. Prefill dense/allowed cells are 36/24. Actual append rows j1/j2 give 16/20 cells and 320/336 MACs; increasing-j totals are 36 cells and 656 MACs, total 1568 MACs/3136 matrix FLOPs. Scratch 576/208/224 bytes is only the disclosed one-layer buffer ledger; accounted 1136/784/816 bytes is not measured allocation. D0 has a computed zero append aggregate and no unperformed row tensor.

The separate actual fixed workload must execute XW1, ReLU, HW2 for one or three rows using +0 then two ordered product/add pairs for every coordinate, including zeros. Row hidden-linear values are (1,-1),(1,1),(2,+0), hidden values (1,+0),(1,1),(2,+0), and outputs (1,2),(+0,3),(2,4). Checksum is a +0 row-major fold: 1,3 then 3,6 then 8,12. No result constants may replace these products. In particular the row [1,0] negative zero product 0*(-1) in the second affine must remain a WORD even though the +0 fold yields +0. Factory buffers are private and allocated before any run; run must overwrite all evidence on every call, return the actual checksum, and perform no clock/trace/array/string/async work. Inspection must copy saved values only, throwing UNAVAILABLE before the first completed run. Pure helper will run independent one- and three-row factories once each without warmup or repetition.

Pending this early checkpoint: actual numerical source, wrapper, exact public schema/inventory and manual source budget. Parent owns timing controller/tests and must import the actual factory, never duplicate the kernel. No UI/Python/oracle/test/shared files are in A ownership. Source63/315/14 is unchanged; no IV64 acceptance or IV65 application is implied.

## Numerical FIRST saved; wrapper now authored

The earlier progress/pending paragraphs above are preserved history. Actual source now exists in all three A-owned TS paths. timing-work.ts was narrowly source-adopted by the lead as the unchanged parent controller dependency; this is not systems/root adoption or runtime evidence. The numerical FIRST systems.ts was saved before iv64.ts. No IV64 canonical/oracle/fixture/producer implementation was read. All checks remain UNRUN. Parent controller/test source and every other lane remain outside A ownership.

The exact public inventory below describes these actual saved sources for owner adoption. It does not claim that adoption has happened. Pending downstream work must bind this source inventory after the owner reads/adopts it; no inferred public gold or comparison was created here.

## Actual declaring functions, call graph and module boundary

All arities below are required/max positional counts; none of the newly declared functions has optional/default/rest arguments. No named self-check, test, test hook, alternate kernel, provider, source parser or hidden check runner was authored.

| Declaring file / scope | Function | Required/max |
|---|---|---|
| systems.ts | invalid(reason) | 1/1 |
| systems.ts | systemsState(value) | 1/1 |
| decoder.ts, unchanged exact alias systemsTrace | decoderTrace() | 0/0 |
| systems.ts | countTensor(id,shape,axes,values,provenance) | 5/5 |
| systems.ts | evaluateSystems(value,trace,prefix) | 3/3 |
| evaluateSystems closure | emit(id,label,equation,explanation,inputs,outputs) | 6/6 |
| evaluateSystems closure | cache(history,tag) | 2/2 |
| evaluateSystems closure | scratch(q,history,cacheBytes,tag) | 4/4 |
| evaluateSystems closure | preview(rows) | 1/1 |
| timing-work.ts | createToyWork(rows) | 1/1 |
| createToyWork closure | run() | 0/0 |
| createToyWork closure | inspect() | 0/0 |
| iv64.ts | deriveIV64(value) | 1/1 |

The collector capability's unchanged add(id,label,equation,explanation,inputs,values) is 6/6. Reused platform declarations are NumericalFault(code,message) 2/2, tensor(id,shape,axes,values,provenance) 5/5, snapshot(value,ancestors=new Set()) 1/2. The compiler-only types are SystemsState, SystemsEvaluation, ToyInspection, ToyWork, DecoderTrace, TensorRecord and TextResult; no new runtime class is declared.

Actual new-source call graph: deriveIV64 -> systemsTrace (exact decoderTrace) -> evaluateSystems -> systemsState/snapshot; numerical emit -> supplied trace.add; cache/scratch -> emit; tensor creation -> countTensor -> tensor or direct tensor; preview(1), then preview(3) -> createToyWork -> run ONCE -> inspect -> snapshot; preview trace/tensor projections only copy saved float operands/results. evaluateSystems snapshots helper4; wrapper adds finish, refuses alias collisions, snapshots root5. Factory run never calls trace, snapshot, tensor, a callback, an allocator constructor or any other function; inspect copies typed storage with Array.from then snapshot. No source invocation occurred during authoring.

Runtime import closure, read as source imports (not loaded): new iv64.ts, systems.ts, timing-work.ts; unchanged platform/numerics.ts, platform/trace.ts; unchanged p15/model/decoder.ts plus its unchanged p06/model/heads.ts, p07/model/components.ts, p07/model/ffn.ts. These are NINE runtime modules. Heads/components import only numerics; FFN imports numerics and components. Trace has only a type import. The p09/model/text.ts TextResult import in iv64.ts is type-only and erased; it is not a tenth runtime task. Decoder's other tasks and p06/p07 kernels are never invoked by IV64; the exact required decoderTrace alias is the only decoder function used. Those support modules contain elementary-math functions for their own tasks; IV64 has zero such calls. No protected IV08/25 source is imported or edited by this closure.

Imports create ordinary fixed source constants/function definitions, not a toy workspace or a model evaluation. There is no custom module loader, sys.modules/cache mutation, dynamic import, filesystem lookup, provider/native witness, query cache, memoization, global numerical buffer, background work, clock or initialization self-check. Each factory call owns nine private Float64Array buffers and scalar completed/checksum state. A successful run replaces all saved evidence; it does not reuse a cached answer. Each inspect returns a fresh detached immutable JSON-data copy; subsequent runs cannot change an earlier inspection. Snapshot makes plain records null-prototype/frozen and arrays frozen; TypeScript interfaces are structural descriptions, not security brands. The capability object itself is ordinary frozen {rows,run,inspect}; callable fields are not a JSON numerical witness. Capture its rows and the result of inspect only AFTER an actual completed run, never serialize callable run/inspect. Parent timing controller owns its action/revision/provenance report, not this deterministic inspection record.

## Exact public records and key order

- DEFAULT_IV64 is frozen in raw order B,L,T,D,M,Hq,Hkv,F,V,weightBits,kvBits, with values 1,2,3,2,4,2,1,8,8,16,16. deriveIV64 has no implicit default argument: an absent/undefined value is unavailable; callers explicitly pass DEFAULT_IV64 for defaults.
- systemsState returns detached frozen raw11 in that order. Each field is VALUE, including D=-0.
- systemsTrace IS decoderTrace, not a wrapper or copied collector. Its frozen capability order is outputs,steps,add; outputs and steps remain the collector's mutable containers, containing detached immutable frames.
- evaluateSystems returns helper4 in order state,summary,tensors,texts. It adds frames to the supplied collector but does not return it or add finish. Existing collector history is retained; a later collector/callback failure is not a transaction rollback. Complete raw/prefix rejection precedes any trace.add or factory allocation.
- deriveIV64 returns defined root5 in order status,outputs,steps,tensors,texts. status is exactly defined. NumericalFault produces only fault3 status,code,reason, with status unavailable. Unknown exceptions retain identity and are rethrown; no broad unavailable fallback. Root outputs start with the 29 helper summary fields below, then frames,tensorCount, then every frame output alias in actual frame/key insertion order. Collision throws Error, never overwrites. Root prefix is literal systems; final frame ID is finish.
- Frame6 order is id,label,equation,explanation,inputs,outputs. There is no state field. Tensor7 order is id,shape,axes,dtype,values,provenance,precision. Actual prose is the literal label/equation/explanation or provenance in the saved A source, not generated Python/oracle prose; these source strings are the exact binding authority.
- Inspection15 order is algorithm,rows,X,W1,W2,affine1,hiddenLinear,hidden,affine2,Y,checksumFolds,checksum,productsPerRow,additionsPerRow,reluPerRow. algorithm is iv64-mlp-ordered-fold-v1. rows is 1 or 3. X is flat 2*rows words, W1 and W2 each four words. affine1/affine2 each have 20*rows words, offset ((r*2+c)*2+k)*5, fields left,right,product,previous,sum. hiddenLinear/hidden/Y each have 2*rows words at 2*r+c. checksumFolds has 6*rows words at (2*r+c)*3, fields previous,value,sum. checksum copies saved final fold. productsPerRow=8, additionsPerRow=8, reluPerRow=2 are VALUE counts; every X/weight/evidence/result/checksum word is WORD. No dimensions, mutable typed arrays, optional model/provider or callable capability are embedded in this record.

The 27 analytical summary keys, in exact order, are:

`d,J,groupWidth,parameters,weightBytes,metadataBytes,prefillKBytes,prefillVBytes,prefillCacheBytes,finalKBytes,finalVBytes,finalCacheBytes,cacheGrowthBytes,prefillDenseCells,prefillAllowedCells,appendScoreCells,baseMACPerToken,prefillMAC,appendMAC,totalMAC,matrixFLOPs,prefillScratchBytes,prefillAccountedBytes,finalScratchBytes,finalAccountedBytes,finalHistory,selectedOutputsWithoutEOS`.

Helper summary appends `oneRowChecksum,threeRowChecksum`, both WORD; all preceding fields are VALUE. Root primary summary appends `frames,tensorCount`, both VALUE. Finish output keys match all 31 root primary keys. Finish inputs in order are oneRowChecksum,threeRowChecksum,frames,tensorCount with their same roles. Summary counts copy saved numerical results; the two floats copy actual inspected checksums. frames is the fresh-root helper length plus one and tensorCount is the saved list length.

Exact texts key order (29): rawFields,analyticalFields,parameterNames,parameterFields,weightFields,cacheStages,cacheFields,causalFields,prefillFields,appendFields,appendTotalFields,scratchFields,affineFields,foldFields,workCountFields,toyAlgorithm,toyEvidence,timingStatus,appendAbsence,architecturePolicy,axesPolicy,countPolicy,scratchPolicy,representationPolicy,generationPolicy,toyPolicy,rolePolicy,timingPolicy,validationPolicy. All are string/string-array fields. Arrays give column order below; policy values are the exact saved source literals. toyAlgorithm=iv64-mlp-ordered-fold-v1, toyEvidence=probe-correctness, timingStatus=NOT_MEASURED. There is no numeric timing/rate placeholder, natives field, empty native tensor or native-kind field.

## Guard order and exact owned failures

Structural object/prototype guard first; exactly-own raw-name/symbol/extra/missing-field guard second. Acquire ALL eleven descriptors before inspecting ANY descriptor's data property. Inspect ALL descriptors, in raw order, before reading any descriptor.value into a finite check. Then complete ALL raw finite checks in raw order before ANY domain. A nonfinite inactive kvBits therefore beats an earlier out-of-domain B even at D=0. Domains are raw order B,L,T,D,M,Hq,Hkv,F,V,weightBits,kvBits. Integer ranges respectively 1..4,1..4,1..16,0..8,2..16,1..4,1..4,1..32,2..32; bits exactly 8,16,32. Then M%Hq, then Hkv<=Hq, then Hq%Hkv. evaluateSystems validates ASCII prefix LAST. No coercion, clamping, truncation, implicit defaults, sparse expansion or inactive bypass. Ordinary/null-prototype records with exactly own data fields are accepted; arrays, other prototypes, symbols, accessors, extras and missing own data fields are rejected without invoking getters. As with house reflection, a throwing Proxy trap is an unknown exception, not a fabricated semantic fault.

| Code/class | Exact message or literal template |
|---|---|
| INVALID_INPUT | state must be a plain object. |
| INVALID_INPUT | state must have exactly B, L, T, D, M, Hq, Hkv, F, V, weightBits, kvBits as own fields. |
| INVALID_INPUT | state.{rawField} must be an own data field, not an accessor. |
| NONFINITE | state.{rawField} must be an actual finite number. |
| INVALID_INPUT | {rawField} must be an integer from {min} to {max}. |
| INVALID_INPUT | {weightBits-or-kvBits} must be exactly 8, 16 or 32. |
| INVALID_INPUT | M must be divisible by Hq. |
| INVALID_INPUT | Hkv must be no greater than Hq. |
| INVALID_INPUT | Hq must be divisible by Hkv. |
| INVALID_INPUT | prefix must start with an ASCII letter and contain only ASCII letters, digits or underscores. |
| UNSUPPORTED_SIZE | IV64 count intermediates must be nonnegative safe integers. |
| NONFINITE, factory before allocation | rows must be an actual finite number. |
| INVALID_INPUT, factory before allocation | rows must be exactly 1 or 3. |
| UNAVAILABLE, inspect before completed run | Toy evidence is unavailable before a completed run. |
| Error, production invariant | IV64 causal counts must match the closed form. |
| Error, production invariant | IV64 ordered append totals must match the closed form. |
| Error, production invariant | IV64 toy return must equal its saved checksum word. |
| Error, root alias refusal | IV64 output aliases must be unique. |

The four Error invariants/alias failures propagate, preserving identity. Normal house tensor/snapshot/collector errors are not rewritten. Collector duplicate/empty ID fails INVALID_INPUT with `Trace IDs must be nonempty and unique.` BEFORE operands; finite operand failure is NONFINITE `{id}.inputs.{key} must be an actual finite number.` or `{id}.outputs.{key} must be an actual finite number.` in input/output insertion order; cap follows finite captures and is UNSUPPORTED_SIZE `At most 512 operations are supported.`. Its alias dictionary is id_key; the root deliberately reconstructs aliases from actual saved steps.

Tensor primitive guard order is shape/axis structure, dense shape/axes, unique nonempty axes, size limits, value storage matching shape, dense values, finite values. Literal errors retained: `{id}: name each of 1–4 axes uniquely.`; `{label} must be dense; index {i} is missing.`; `{id}: each axis needs a unique name.`; `{id}: dimensions 1–64 and at most 4096 elements required.`; `{id}: storage does not match dimensions.`; `{id}[{i}] must be finite.` (first is SHAPE_MISMATCH; size is UNSUPPORTED_SIZE; finite is NONFINITE; remaining structure errors SHAPE_MISMATCH). Snapshot's unchanged TypeErrors are `Trace values must be finite, plain JSON data.`, `Cyclic trace state is unsupported.`, `Copy typed arrays to plain arrays before tracing.`, `Sparse trace arrays are unsupported.`. Actual valid bounded data cannot reach these size/shape failures; this is source reasoning, not a run.

## Actual frame inventory and ordered numeric keys

Use P for caller prefix (literal systems at root). Indices: h0..Hq-1; n0..5; i0..T-1; j1..D. Every analytical frame input and output is VALUE; table braces below list exact insertion order. These frames use actual emit/add sites, not guessed future metadata.

| Frame suffix after P_ | Inputs | Outputs |
|---|---|---|
| dimensions | M,Hq,Hkv,weightBits,kvBits,bitsPerByte | d,J,groupWidth,weightBytesPerScalar,kvBytesPerScalar |
| map_h | h,groupWidth | group |
| parameter_n | n,inputWidth,outputWidth,previous | product,partial |
| weights | V,M,L,A,weightBytesPerScalar | embeddingParameters,layerParameters,parameters,weightBytes,metadataBytes,representedBytes |
| base | L,A,M,V | layerMatrixMAC,readoutMAC,baseMACPerToken |
| cache_growth; cache_prefill; cache_append_j | B,L,Hkv,history,d,kvBytesPerScalar | history,kBL,kGroups,kRows,KElements,KBytes,vBL,vGroups,vRows,VElements,VBytes,totalElements,totalBytes |
| dense | B,L,Hq,T | BL,BLHq,prefillHeadQueries,prefillDenseCells |
| causal_i | i,previous | keys,partial |
| allowed | T,BLHq,causalSum,divisor | nextT,triangleProduct,triangle,prefillAllowedCells,closedAllowedCells |
| scratch_prefill; scratch_append_j | B,q,history,M,F,V,Hq,featureBuffers,activationBytes,representedBytes,cacheBytes | q,history,Bq,fiveM,plusF,width,featureElements,BHq,headQueries,scoreElements,probabilityElements,scorePair,totalElements,scratchBytes,weightAndCache,accountedBytes |
| prefill | B,T,baseMACPerToken,d,prefillDenseCells | prefillRows,prefillBaseMAC,prefillScoreMAC,prefillMessageMAC,prefillBaseAndScores,prefillMAC |
| append_j | T,j,BLHq,B,baseMACPerToken,d,previousCells,previousMAC | history,scoreCells,baseMAC,scoreMAC,messageMAC,baseAndScores,matrixMAC,appendScoreCells,appendMAC |
| appendClosed | D,T,BLHq,B,baseMACPerToken,d,divisor,appendScoreCells,appendMAC | DT,nextD,appendTriangleProduct,appendTriangle,historySum,closedAppendCells,batchAppends,appendBaseMAC,appendScoreMAC,appendMessageMAC,appendBaseAndScores,closedAppendMAC |
| totals | prefillMAC,appendMAC,T,D,two | all 27 analytical summary keys above |

Exact frame order: dimensions; all map_h; all parameter_n in Q,K,V,O,FF1,FF2 order; weights; base; cache_growth; dense; all causal_i; allowed; cache_prefill; scratch_prefill; prefill; for each increasing j: append_j,cache_append_j,scratch_append_j; appendClosed; totals; entire toy1 preview; entire toy3 preview. Only root then adds finish. The mathematical labels/equations/explanations are the literal source arguments at these sites and are part of the exact record, not explanatory UI recomputation.

For N=1 then N=3, toy frame tag is P_toyN. Within each r=0..N-1: for each c0,1 first-affine terms k0,1 then that c's ReLU; then for each output c0,1 second-affine terms k0,1; then checksum c0,1. After all rows comes complete. Exact patterns/keys:

| Frame | Inputs | Outputs / roles |
|---|---|---|
| P_toyN_a1_r_c_k; P_toyN_a2_r_c_k | r,c,k,left,right,previous | product,sum; r/c/k VALUE, all other inputs/outputs WORD |
| P_toyN_relu_r_c | r,c,linear,zero | value; r/c VALUE, linear/zero/value WORD (zero is literal +0) |
| P_toyN_checksum_r_c | r,c,previous,value | sum; r/c VALUE, remaining WORD |
| P_toyN_complete | rows,returnedChecksum,productsPerRow,additionsPerRow,reluPerRow | checksum,products,additions,reluDecisions,checksumAdditions; only returnedChecksum/checksum WORD |

Finish's exact label is `Retain resource counts and real untimed toy correctness separately`; equation is `summary=copied saved analytical counts and toy checksums; frames=helperFrames+1; tensorCount=saved tensors length`. Explanation is `All eleven raw fields and the prefix passed before any frame. Analytical integers describe the disclosed hypothetical model. Toy checksum words come from two independent actual one-run previews. No clock, duration, throughput, native elementary function or runtime validation is implied.` Every alias inherits the role of its originating frame output. No additional terminal helper frame exists.

## Exact tensor7 inventory, order, axes and provenance

All tensors use dtype `float64`. The countTensor helper keeps that dtype and changes precision to 0; direct toy tensor calls retain house precision 8. Count/value roles do not depend on dtype or integral appearance. Rows are flat row-major values. The exact tensor7 property order is id,shape,axes,dtype,values,provenance,precision. The following quoted provenance strings are exact current source strings. P=systems in the root; a direct helper uses its actual caller prefix.

Analytical tensor order is the following table, with AppendRows conditionally omitted at D=0. Every value is VALUE, precision 0. No hypothetical neural weight/cache/score array is created; these are small count ledgers.

| ID suffix P_ | Shape | Axes | Exact provenance |
|---|---|---|---|
| RawState | [11] | RawField | All eleven captured raw VALUE fields in texts.rawFields order; D=-0 is VALUE zero. |
| HeadToGroup | [Hq] | QueryHead | Contiguous shared K/V group per query head; no expanded cache is allocated. |
| ParameterLedger | [6,4] | Matrix,ParameterField | Q,K,V,O,FF1,FF2 rows; inputWidth,outputWidth,product,partial. Only scalar count evidence, never allocated model weights. |
| WeightLedger | [7] | WeightField | embeddingParameters,layerParameters,parameters,weightBytesPerScalar,weightBytes,metadataBytes,representedBytes; zero metadata is an assumption. |
| CacheLedger | [D+2,7] | CacheStage,CacheField | Rows: one-position growth, prefill, then performed append passes in increasing j. Fields: history,KElements,VElements,totalElements,KBytes,VBytes,totalBytes. No hypothetical cache tensor is allocated. |
| CausalRows | [T,3] | PromptQuery,CausalField | keys,previous,partial for actual increasing-query causal eligibility; dense computed work stays separate. |
| PrefillCounts | [5] | PrefillField | denseCells,allowedCells,matrixMAC,scratchBytes,accountedBytes for prefill; counts are not observations. |
| AppendRows (D>0 only) | [D,11] | AppendPass,AppendField | j,history,scoreCells,matrixMAC,KBytes,VBytes,cacheBytes,scratchBytes,accountedBytes,cumulativeScoreCells,cumulativeMAC for performed passes only. Absent when D=0. |
| AppendTotals | [7] | AppendTotalField | actualScoreCells,closedScoreCells,historySum,baseMAC,scoreMAC,messageMAC,actualMAC; a computed zero aggregate is retained at D=0. |
| ScratchLedger | [D+1,16] | ScratchStage,ScratchField | Prefill then performed append rows. q,history,Bq,fiveM,plusF,width,featureElements,BHq,headQueries,scoreElements,probabilityElements,scorePair,totalElements,scratchBytes,weightAndCache,accountedBytes. Declared one-layer buffers only, not physical peak memory. |
| AnalyticalSummary | [27] | AnalyticalField | Saved analytical VALUE counts in texts.analyticalFields order; no toy float, clock, duration or rate. |

After these, all eleven toy1 tensors below, then all eleven toy3 tensors. N=1 or3, tag=P_toyN. Everything except WorkCounts is WORD with precision 8; WorkCounts is VALUE with precision 0. Each repeated weight table is a detached evidence copy of that factory's actual weights, not additional planner parameters. The two factory workspaces are independent.

| Suffix after tag_ | Shape | Axes | Exact provenance |
|---|---|---|---|
| X | [N,2] | Row,Input | Actual fixed binary64 row-feature input; independent sample rows, not autoregressive tokens. |
| W1 | [2,2] | Input,Hidden | Actual fixed untrained row-feature first weights [[1,-1],[1,1]]; zero biases are omitted, not added. |
| W2 | [2,2] | Hidden,Output | Actual fixed untrained row-feature second weights [[1,2],[-1,1]]; shared by all rows. |
| Affine1 | [N,2,2,5] | Row,Hidden,Input,AffineField | Saved left,right,product,previous,sum per first-affine term, in row,hidden,input order. Every entry is a binary64 WORD, including +0 and computed -0. |
| HiddenLinear | [N,2] | Row,Hidden | Saved final first-affine partials before ReLU; no floating recomputation while inspecting or tracing. |
| Hidden | [N,2] | Row,Hidden | Saved actual ReLU outputs, with literal +0 for linear<=0. |
| Affine2 | [N,2,2,5] | Row,Output,Hidden,AffineField | Saved left,right,product,previous,sum per second-affine term, in row,output,hidden order. All zero products execute. |
| Y | [N,2] | Row,Output | Saved actual second-affine outputs consumed by the checksum; no constant-result replacement. |
| ChecksumFolds | [N,2,3] | Row,Output,FoldField | Saved previous,value,sum per actual row-major checksum addition, initialized literal +0. |
| Checksum | [1] | Scalar | Copy of the completed factory checksum WORD; deterministic correctness only, never a duration or measurement. |
| WorkCounts | [4] | WorkCount | products,affineAdditions,reluDecisions,checksumAdditions for one complete batch; loop/index/control/buffer stores are additional. |

Column strings exactly match the ordered texts arrays: parameterFields, weightFields, cacheFields, causalFields, prefillFields, appendFields, appendTotalFields, scratchFields, affineFields, foldFields, workCountFields. parameterNames is Q,K,V,O,FF1,FF2. cacheStages is growth,prefill,append_1,...,append_D; at D=0 exactly growth,prefill. analyticalFields is the 27-key list above; rawFields is the eleven-key raw list. No array's shape/precision/prose is inferred from an oracle or producer other than this actual saved source.

## Saved-float copy graph and hand-complete toy worksheet

This is manual math, not an executed fixture. W1 flat [1,-1,1,1]; W2 flat [1,2,-1,1]. Every affine coordinate initializes literal +0 and executes k0 product/add, then k1 product/add. In the table each tuple is `(left,right,product,previous,sum)`; +0/-0 denote actual IEEE signs, not formatting equivalence. Row0 occurs in BOTH independent previews; rows1/2 occur only in the three-row preview.

| Row / coordinate | First-affine k0 | First-affine k1 | hiddenLinear -> ReLU |
|---|---|---|---|
| 0 / 0, X=[1,+0] | (1,1,1,+0,1) | (+0,1,+0,1,1) | 1 -> 1 |
| 0 / 1 | (1,-1,-1,+0,-1) | (+0,1,+0,-1,-1) | -1 -> +0 |
| 1 / 0, X=[+0,1] | (+0,1,+0,+0,+0) | (1,1,1,+0,1) | 1 -> 1 |
| 1 / 1 | (+0,-1,-0,+0,+0) | (1,1,1,+0,1) | 1 -> 1 |
| 2 / 0, X=[1,1] | (1,1,1,+0,1) | (1,1,1,1,2) | 2 -> 2 |
| 2 / 1 | (1,-1,-1,+0,-1) | (1,1,1,-1,+0) | +0 -> +0 |

| Row / output | Second-affine k0 | Second-affine k1 | Y |
|---|---|---|---|
| 0 / 0 | (1,1,1,+0,1) | (+0,-1,-0,1,1) | 1 |
| 0 / 1 | (1,2,2,+0,2) | (+0,1,+0,2,2) | 2 |
| 1 / 0 | (1,1,1,+0,1) | (1,-1,-1,1,+0) | +0 |
| 1 / 1 | (1,2,2,+0,2) | (1,1,1,2,3) | 3 |
| 2 / 0 | (2,1,2,+0,2) | (+0,-1,-0,2,2) | 2 |
| 2 / 1 | (2,2,4,+0,4) | (+0,1,+0,4,4) | 4 |

Saved row-major checksum tuples `(previous,value,sum)` are (+0,1,1),(1,2,3), then (3,+0,3),(3,3,6), then (6,2,8),(8,4,12). One-row checksum is 3, three-row checksum 12. The one-row factory does not run unused rows; the three-row factory computes all rows. Both affines perform eight products plus eight additions per row; ReLU makes two decisions; checksum adds two more times per row. Operation counts are 8/8/2/2 for one row and 24/24/6/6 for three rows. Index/control/buffer stores and loop/call work are additional. Repeating a whole unit would recompute its neural values and all evidence stores; no repetition is done in the pure helper beyond its one invocation of each distinct preset. A future trial of 128 units has manual checksum384/1536; neither was executed here.

Copy obligations, all WORD unless noted:

1. Factory X and W1 indexed operands -> affine1.left/right; product and each actual partial are saved. Last partial -> hiddenLinear, then actual >0 branch -> hidden or literal +0. No bias operation exists.
2. Saved hidden and W2 indexed operands -> affine2.left/right, separate product/partial -> saved Y. Every Y is read into the actual checksum fold only after both coordinates for that row exist. Last checksum sum -> scalar checksum -> run return.
3. inspect copies each private buffer and scalar checksum, then snapshots; no floating arithmetic or ReLU/checksum replay occurs. Operation counts/rows remain VALUE.
4. Pure preview's p is detached immutable. Its saved operands/results feed toy frame fields, tensors and checksum summary; only dimension/operation-count/index arithmetic occurs during projection. The return-vs-saved checksum Object.is invariant compares exact words before any toy projection. p.Y and each affine/fold copy must all be bound, not merely the final checksum.
5. helper snapshot detaches state/summary/tensors/texts; root finish copies saved summary and source counts, aliases copy actual saved frame outputs; final snapshot detaches root. A clock cannot enter through these APIs. There is no public native record to ignore, empty out or admit.

In particular row1 first-affine c1/k0 and rows0/2 second-affine c0/k1 have computed -0 products. The initialized +0 fold can erase that sign in its sum, but the product evidence must retain it. VALUE validation compares allowed D=-0 as zero; it never excuses a WORD sign mismatch. Neither decimal display precision nor JSON's ordinary signed-zero spelling is numerical authority for these WORD fields. A canonical/independent binding must preserve its own adopted WORD-aware capture convention; no fictitious word-sign loss is accepted here.

## Actual integer ledger semantics, absences and bounds

The six per-layer parameter products are accumulated from +0 in matrix order; their final partial is A. weights separately saves V*M and L*A then their sum; bytes multiply total parameters by weightBits/8. Metadata literal0 is added into representedBytes. base separately saves L*A and M*V before summation. Cache growth, prefill and each increasing append row compute K and V factors independently (B*L, then Hkv, then history, then d, then bytes/scalar) and sum once. Query-to-group mapping is contiguous floor(h/groupWidth), not modulo; groupWidth=Hq/Hkv. The dense prefill graph saves B*L, times Hq, times T, times T. The allowed graph really sums keys1..T before multiplying BLHq and retains the triangle closed form separately. Prefill MACs separately save matrix base, score d*cells, weighted-value d*cells, then ordered additions. Each append saves S=T+j, all three MAC terms and both increasing-j cell/MAC aggregates. The append closed form uses D*T + D*(D+1)/2 and checks BOTH actual aggregates. Matrix FLOPs are exactly 2*totalMAC; this is not a count of every toy/controller operation.

Scratch saves B*q, 5*M, +F, +V, the feature-element product, B*Hq, *q, separate *S score/probability products, pair and total sums, then *4. representedBytes+cacheBytes is added before scratchBytes. This is only the disclosed simultaneously retained one-layer buffer collection; not a runtime allocation or traffic model. Shared weights do not multiply by B; all-layer caches do. No neural array has planner-sized storage, no rank-five tensor is constructed, and no hypothetical bit choice alters factory float buffers.

D=0 truly skips the append loop and every append frame. AppendRows is omitted, never a dimension-zero tensor or empty substitute. AppendTotals remains a real seven-cell computed aggregate (zeros for append work); final cache/scratch fields copy the actual prefill records. CacheLedger contains only growth,prefill; ScratchLedger only prefill. There is NO lastAppend field/table/tensor or invented final append value. Exact appendAbsence string is `D=0: no appended forward pass occurred; AppendRows and last-append detail are absent. Final cache and scratch copy prefill; append aggregates are computed zero.` For D>0 it is `No absence: every requested append pass has its saved row, cache and scratch counts.` Both previews are always present because they are separate, explicitly performed fixed work, even at D=0.

Manual anchors: default d2,J2,groupWidth2,A112,parameters256,weight512; cache K24+V24=48 at S3, K32+V32=64 at S4, K40+V40=80 at S5; growth16. Dense36 versus allowed24. PrefillMAC912; append320+336=656; total1568/FLOPs3136. Scratch576,208,224; accounted1136,784,816. B2 preserves weight512, doubles final cache160 and totalMAC3136. Hkv2 keeps score36/24, changes J4,A128,parameters288,weight576,cache96->160,totalMAC1728. Both8-bit assumptions give weight256/cache24->40 without changing MAC1568 or the real binary64 toy. D0 gives finalHistory3/cache48, appendMAC0/totalMAC912; G3 selection policy D2 gives cache80/total1568, whereas D3 processes the last selection too and adds352 at S6, cache96,total1920. These are hand derivations only.

Selected simultaneous maximum B4,L4,T16,D8,M16,Hq4,Hkv4,F32,V32,bits32: d4,J16,A2048,parameters8704,weight34816,Cbase8704; dense16384,append10496; prefill688128,append362496,total1050624MAC,2101248matrixFLOPs (<2^22, far below2^53). Cache32768->49152, growth2048. Prefill scratch69632/accounted137216; final append scratch5376/accounted89344. J<=M, Hq*d=M bound the joint products; there was no enumerator, parser, source counter or numerical program. These bounds do not measure allocated memory or time.

Manual source budget: helper frame additions are 67+Hq+T+3D; fresh root adds one finish, so 68+Hq+T+3D. The constant67 is seventeen analytical fixed frames plus fifty preview frames (12 per row for four total preview rows, plus two complete frames). Default helper78/root79; selected maximum helper111/root112, strictly below512. An already-populated supplied collector still enforces its own512 cap; helper counts here are additions, not a promise to fit arbitrary prior history. No preflight source counter was executed.

Manual tensor count is33 for D>0 (eleven analytical + eleven for each preview) or32 for D=0 (AppendRows absent). Largest single tensor has144 cells: maximum ScratchLedger[9,16]. Largest dimension27, rank4 maximum, all positive; each tensor stays well under4096 cells and each dimension under64. Total cells are353+Hq+3T+34D: default432, selected maximum677; this is evidence cell storage, not hypothetical model allocation. Factory private storage is54*N+8 binary64 cells in nine fixed buffers, thus62/170 cells for N1/N3; copied immutable witnesses/engine objects/temporaries are additional and not a physical heap claim.

Root primary output count31. Helper frame-output aliases are212+Hq+2T+38D; root adds31 finish aliases, so total root aliases243+Hq+2T+38D and total output fields274+Hq+2T+38D. Default aliases327/root outputs358; maximum aliases583/root outputs614. The frame cap bounds frames, not output-key count. All counts here were manually obtained from actual saved add/output/tensor sites, not a program run. Runtime/native elementary calls ZERO; clocks ZERO; heavy validation campaigns ZERO.

## Precise pending owner gate and STOP

The lead narrowly adopted the unchanged factory only, by human message in this task. This packet publishes the COMPLETE actual source inventory above for separate systems/root adoption. No later full adoption message has been received in this lane; therefore full canonical/authority/UI metadata matching and whole IV64 source acceptance remain PENDING. B/D must not treat this note as their own independent derivation or owner acceptance; they can bind the actual source only after the owner's explicit adoption. Parent must reuse this actual createToyWork API for its separate controller/test source; A has authored no duplicate timing/controller/test kernel and changed no adopted factory API/schema.

A-owned work is complete in systems.ts,iv64.ts,timing-work.ts,F_AUTHOR_NOTES.md. All imports/execution, checks/tests, Python/NumPy/Fraction/Decimal/oracles/references, fixture generation, AST/parsers/counters, type/build/install/server/browser/screenshots/a11y/offline/timing/benchmark/profile/training remain UNRUN. No Git/goals/app messages/spawn/resume/delegation/idlepolling; zero nested agents. No other paths, protected IV08/25 or Books I–III were written. Existing FIRST preserved. Source63/315/14/runtime0 is unchanged; no IV64 acceptance increment, no IV65 application, no release claim.

Bounded A packet only: **IMPLEMENTATION COMPLETE — UNVALIDATED — OWNER VALIDATION REQUIRED**. STOP; no waiting for other lanes or guessed adoption.
