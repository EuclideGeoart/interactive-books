# IV64 independent core numerical source review — Role E

## Independent FIRST saved before any IV64 producer read

2026-10-23. Exclusive write: this note only. This FIRST is derived from the FULL signed `F_OWNER_DERIVATION.md`, FULL closed `F_FIRST_PREPARATION.md`, FULL `F_OWNER_PREPARATION.md` including both addenda, the exact IV64 entries in `src/curriculum/plan.json` and `documentation/dossier/CURRICULUM_PLAN.json`, the Part XV curriculum review, numerical/tensor contract and evidence policy. Root AGENTS, master assignment, dispatch template and signed p15f were read. No IV64 producer, author note, canonical, oracle, fixture, UI, timer controller or test has been read at this checkpoint. Later producer reconciliation will be explicitly subsequent to this saved FIRST.

The signed 2026-10-23 decision supersedes historical unsigned wording: both affine coordinates start at literal +0 and add both separately computed products in increasing feature order. The supplied IV63 checkpoint is c7ab04ce5958f025f6e76c48f495ea513d038671; it was not independently reverified with Git. Supplied source63/315/14, runtime0 stays unchanged. This note cannot accept IV64 or authorize IV65.

All executable checks UNRUN. Only plaintext reads, manual mathematics and literal note writes are authorized. No project import/execution/discovery/parser/counter/numerical scratch, clock/timing, source tests or tool-based computation; no Git, goals, app messages, spawn/resume/delegation/nested agents. Sibling writes use require_escalated under existing human authorization; no relocated canonical root.

## Independent boundary and mathematical expectations

Raw order is B,L,T,D,M,Hq,Hkv,F,V,weightBits,kvBits. Require exactly eleven own data properties on ordinary/null-prototype records, no arrays/extras/symbols/accessors/inherited fields. Capture all descriptors before finite checks; ALL eleven finite checks precede ANY raw-order individual-domain check, then M%Hq, Hkv<=Hq, Hq%Hkv, then prefix LAST. No coercion, repair, implicit defaults or D0 inactive bypass. D=-0 has VALUE zero semantics. Bounds are B/L1..4,T1..16,D0..8,M2..16,Hq/Hkv1..4,F1..32,V2..32,bits8/16/32. No hypothetical neural allocation.

For d=M/Hq,J=Hkv*d,g=Hq/Hkv, contiguous sharing is floor(h/g), preserving every Hq score path and storing only Hkv K/V paths. Six matrices per layer have sizes M*M,M*J,M*J,M*M,M*F,F*M. Ordered sum A=2M²+2MJ+2MF; P=VM+LA; payload=P*weightBits/8, metadata0 only by fictional raw-format assumption. Layers are distinct, embeddings/readout tied once, and all processed rows receive readout. K and V each have BLHkvSd elements; sum before multiplying kvBits/8. Per-append batch growth=2BLHkv*d*kvBits/8.

Dense prefill cells=BLHqT²; allowed causal cells=BLHq*T(T+1)/2. Append j includes its own K/V: S=T+j, cells=BLHqS. Sum actual j=1..D cells, MACs and cache growth separately; compare cells with BLHq*(DT+D(D+1)/2). Cbase=LA+MV; prefillMAC=BT*Cbase+2d*denseCells; appendMAC(j)=B*Cbase+2d*cells(j). FLOPs=2*MAC is matrix-only, excludes nonlinearities/control/checksum/data movement. Scratch(q,S)=4*[Bq*(5M+F+V)+2BHq*qS] counts one explicitly listed layer's buffers; accounted=weights+cache+scratch is no measured heap, peak or traffic statement.

| Manual case | Parameters / weight bytes | Cache prefill / final | MAC prefill / append / total | Scratch prefill / last | Accounted prefill / last |
|---|---|---|---|---|---|
| Default | 256 / 512 | 48 / 80 | 912 / 656 / 1568 | 576 / 224 | 1136 / 816 |
| D0 | 256 / 512 | 48 / 48 | 912 / 0 / 912 | 576 / absent | 1136 / absent |
| B2 only | 256 / 512 | 96 / 160 | 1824 / 1312 / 3136 | 1152 / 448 | 1760 / 1120 |
| Hkv2 only (MHA) | 288 / 576 | 96 / 160 | 1008 / 720 / 1728 | 576 / 224 | 1248 / 960 |
| Both bits8 only | 256 / 256 | 24 / 40 | 912 / 656 / 1568 | 576 / 224 | 856 / 520 |
| Joint signed upper | 8704 / 34816 | 32768 / 49152 | 688128 / 362496 / 1050624 | 69632 / 5376 | 137216 / 89344 |

Default d2,J2,A=32+16+64=112,Cbase=224+32=256. Dense36 versus allowed24. Append j1 at S4: cells16,MAC320,cache64,scratch208,accounted784; j2 at S5: cells20,MAC336,cache80,scratch224,accounted816. Increasing-j sums are cells36,MAC656,growth32. D0 must compute real zero totals while omitting append-row and last-append records/tensors with a saved reason. Default matrixFLOPs3136; B2=6272; MHA=3456. Bits change no arithmetic or actual toy dtype.

G3 stopping after final selection means D2, processed cache length5; the final selected output is not forwarded. D3 deliberately forwards it too: S6,cells24,MAC352,cache96,totalMAC1920. These are different explicit policies, not competing time predictions. No EOS observation is claimed.

Joint upper B4,L4,T16,D8,M16,Hq4,Hkv4,F32,V32,bits32/32 gives d4,J16,A2048,Cbase8704. Dense=64*256=16384; append history17+18+19+20+21+22+23+24=164, cells64*164=10496. Prefill=64*8704+8*16384=557056+131072=688128; append=32*8704+8*10496=278528+83968=362496; total1050624,FLOPs2101248. Growth2048 per pass. Scratch prefill4*(9216+8192)=69632,last4*(576+768)=5376. Hq*d=M and J<=M establish the compatible upper work envelope; all saved planner operations remain exact integers below2^53 (signed bound below2^22), without a numerical search.

## Independent binary64 WORD worksheet

W1 rows [1,-1],[1,1]; W2 rows [1,2],[-1,1]. Inputs [1,+0],[+0,1],[1,1]. Every affine coordinate uses two products and two additions from +0; ReLU is z>0?z:+0. Tables below show products p0,p1 and partials s1=+0+p0,s2=s1+p1. No zero product may be skipped, and a negative-zero product is not a negative-zero partial when +0+(-0) is performed.

| Input / stage / output coordinate | p0,p1 | s1,s2 |
|---|---|---|
| Row0 hidden0 | 1,+0 | 1,1 |
| Row0 hidden1 | -1,+0 | -1,-1 |
| Row0 output0 after hidden[1,+0] | 1,-0 | 1,1 |
| Row0 output1 | 2,+0 | 2,2 |
| Row1 hidden0 | +0,1 | +0,1 |
| Row1 hidden1 | -0,1 | +0,1 |
| Row1 output0 after hidden[1,1] | 1,-1 | 1,+0 |
| Row1 output1 | 2,1 | 2,3 |
| Row2 hidden0 | 1,1 | 1,2 |
| Row2 hidden1 | -1,1 | -1,+0 |
| Row2 output0 after hidden[2,+0] | 2,-0 | 2,2 |
| Row2 output1 | 4,+0 | 4,4 |

Hidden-linear rows [1,-1],[1,1],[2,+0]; ReLU rows [1,+0],[1,1],[2,+0]; Y rows [1,2],[+0,3],[2,4]. One-row checksum +0->1->3; independent three-row checksum +0->1->3->3->6->8->12. All inputs, weights, affine operands/products/partials, hidden-linear/ReLU, outputs, checksum operands/partials and every copy/alias are WORD, even integral values and +0. Indices, dimensions, rows, operation counts and planner scalars are VALUE.

createToyWork must guard finite/domain rows1or3 BEFORE allocation, use private preallocated binary64 buffers, return frozen {rows,run,inspect}, recompute every row on every run and save every evidence cell. Per row8 products+8 affine adds+2ReLU decisions; two checksum additions are additional. run has no clock, native elementary functions, async operation, trace/serialization or per-unit allocation. inspect before a completed run is owned UNAVAILABLE; afterwards it returns detached immutable saved evidence without floating recomputation. Pure evaluate must make independent one/three-row capabilities, run each once, inspect once; it performs four row evaluations, no warmup/repetition or clock sample. Trial checksums384/1536 are hand expectations only, never elapsed observations.

## Subsequent source review pending

FIRST is now substantive and saved before producer reads. Next authorized text reads: FULL systems.ts,iv64.ts,timing-work.ts, FINAL F_AUTHOR_NOTES and necessary numerics/trace/decoderTrace support. Reconcile actual declaring functions and required/maximum arities, immutable module data/closures/cache, validation order, ordered integer graph, WORD copy chains, actual public metadata/frame/tensor inventories, omission texts and trace limits. The supplied target inventory79/33/432/358/29 and maximum112 must be derived manually from actual source rather than accepted from this brief. No new checks are declared by this review. Canonical/oracle/fixtures/UI/controller/tests stay outside E scope. Actual owner adoption must be evidenced; absent it, stop with precise pending binding, never invent adoption or wait.

## Completed subsequent producer reconciliation

**SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED**, limited to the three A numerical source files and their explicitly read support. This section was written AFTER the independent FIRST was saved. The complete actual `systems.ts`, `iv64.ts`, `timing-work.ts` and final `F_AUTHOR_NOTES.md` were then read as text. No program, import, parser, counter, fixture, check or test was run. A's published inventory was reviewed against actual declarations and construction sites rather than taken as executed evidence.

No concrete wrong numerical result was found in this bounded source review: the default, D0, B2, MHA endpoint, both8-bit, G3/D2 versus D3, signed upper scenario and all toy WORD worksheets above agree with the actual source graph. This is a scoped static finding, not parity, loader assurance, whole-IV64 acceptance or evidence of machine behavior. There is one unresolved dispatch/protocol discrepancy below; full adoption remains pending.

### E-01 — reconcile the promised third actual append total before full adoption

`documentation/dispatch/p15f.md:7` explicitly requires `3actualappendtotals`. Actual `src/parts/p15/model/systems.ts:137` initializes only two append reduction variables, `appendScoreCells` and `appendMAC`. Lines142–143 update only these two; line158 compares only these two to closed forms. The fields `appendBaseMAC`, `appendScoreMAC`, `appendMessageMAC` at line152 come from closed-form products, not three independent increasing-j component folds. `historySum` at line151 is also a closed-form sum, not a third actual loop fold. Cache rows/growth exist, but no third cache-growth aggregate is folded either. The final A note accurately describes TWO increasing-j aggregates and supplies no signed resolution of the dispatch's THREE wording.

Causal example, manually: default append base components are256,256 (sum512), score components32,40 (sum72), message components32,40 (sum72), row totals320,336 (sum656). Actual saved row evidence contains each term, and the final fields512/72/72 are numerically correct, but only the combined656 and cells36 are independently folded and checked. Opposite component mistakes could preserve656; the present invariants would not separately establish the three component reductions. This is missing promised evidence/clarity, NOT a demonstrated arithmetic error in the current component values.

Owner action: identify exactly which third total the dispatch intended and either require its real ordered reduction with revised public inventory, or explicitly sign the narrower two-aggregate graph before canonical/authority/UI adoption. E does not choose a third total, edit A's source, silently narrow the dispatch, or invent matching metadata. If the intended three totals are base/score/message MACs, all three need actual increasing-j reductions before being described as actual totals. If another total was intended, it likewise needs an identified source computation. Any source repair changes downstream frame/tensor/output counts and must replace the present inventory. The independent FIRST's suggestion to sum cache growth was E's interpretation, not an adopted name for the missing total; it does not settle this ambiguity.

### Guards, failures, domains and trust boundaries

`systemsState` at systems.ts:16 rejects falsey/nonobject/array/exotic-prototype input, then wrong own-key count/names including symbols. `RAW_FIELDS.map` captures every descriptor at line22 before descriptor validation; the subsequent descriptor pass verifies own DATA properties without calling getters. A separate pass checks all eleven actual-number/finite values and only then the raw-order domains. Thus a late nonfinite kvBits beats an earlier finite invalid B, and a late accessor beats earlier finite/domain issues. Domains and divisibility match FIRST exactly: integer B/L1..4,T1..16,D0..8,M2..16,Hq/Hkv1..4,F1..32,V2..32; bits8/16/32; then M%Hq, Hkv<=Hq, Hq%Hkv. Valid M/Hq is positive integral without an extra Hq<=M repair. D=-0 is preserved as a finite word in state but has VALUE zero semantics throughout planner evidence. All inactive fields still validate at D0.

`evaluateSystems` calls systemsState before checking the prefix's actual string type, ASCII initial letter and remaining ASCII alphanumeric/underscore characters. No frame or factory allocation occurs until state and prefix pass. The helper's supplied trace is a trusted structural observer; no security brand, transaction rollback or arbitrary-callback purity guarantee is claimed. Throwing reflection/Proxy traps or observer exceptions propagate. Direct helper calls may append to an existing collector, and a later failure can leave earlier frames there. The fresh root owns its own collector and exposes only root5 or known fault3. No implicit derive default exists; DEFAULT_IV64 must be passed explicitly.

Owned semantic faults retain exact source literals:

| Class/code | Message |
|---|---|
| NumericalFault / INVALID_INPUT | `state must be a plain object.` |
| NumericalFault / INVALID_INPUT | `state must have exactly B, L, T, D, M, Hq, Hkv, F, V, weightBits, kvBits as own fields.` |
| NumericalFault / INVALID_INPUT | `state.{field} must be an own data field, not an accessor.` |
| NumericalFault / NONFINITE | `state.{field} must be an actual finite number.` |
| NumericalFault / INVALID_INPUT | `{field} must be an integer from {min} to {max}.` |
| NumericalFault / INVALID_INPUT | `{field} must be exactly 8, 16 or 32.` (bits fields) |
| NumericalFault / INVALID_INPUT | `M must be divisible by Hq.` |
| NumericalFault / INVALID_INPUT | `Hkv must be no greater than Hq.` |
| NumericalFault / INVALID_INPUT | `Hq must be divisible by Hkv.` |
| NumericalFault / INVALID_INPUT | `prefix must start with an ASCII letter and contain only ASCII letters, digits or underscores.` |
| NumericalFault / UNSUPPORTED_SIZE | `IV64 count intermediates must be nonnegative safe integers.` |
| NumericalFault / NONFINITE | `rows must be an actual finite number.` |
| NumericalFault / INVALID_INPUT | `rows must be exactly 1 or 3.` |
| NumericalFault / UNAVAILABLE | `Toy evidence is unavailable before a completed run.` |

The four explicit production Error invariants are `IV64 causal counts must match the closed form.`, `IV64 ordered append totals must match the closed form.`, `IV64 toy return must equal its saved checksum word.`, and `IV64 output aliases must be unique.` They propagate rather than becoming semantic unavailable results. deriveIV64 catches only actual NumericalFault instances and returns ordered `{status:'unavailable',code,reason}`; all other thrown values retain identity. No Python error-class/loader/CLI behavior was inspected or certified.

The unchanged collector validates nonempty unique frame IDs, captures finite inputs then finite outputs in insertion order, checks its512 cap, snapshots frame6, then appends and updates its alias dictionary. Exact duplicate-ID and cap reasons are `Trace IDs must be nonempty and unique.` and `At most 512 operations are supported.` Finite messages are `{id}.inputs.{key} must be an actual finite number.` / corresponding outputs text. Snapshot preserves primitive number words including -0, detaches and freezes arrays/plain records, makes copied objects null-prototype, and rejects exotic/cyclic/sparse/nonfinite data. It does not serialize through JSON. The tensor primitive validates dimensions/axes/density/storage/finite values and copies flat words; no display precision participates in arithmetic.

### Actual ordered integer graph

The source's six parameter products are accumulated Q,K,V,O,FF1,FF2 from0; default products16,8,8,16,32,32 yield partials16,24,32,48,80,112. It separately saves V*M and L*A before their sum and byte multiplication, and metadata0 before representedBytes. The base frame separately saves L*A,M*V and their sum. Mapping is floor(h/groupWidth) in increasing h, sharing both K and V contiguously while keeping Hq score paths.

Cache growth/prefill/each performed append compute separate K and V chains B*L -> *Hkv -> *history -> *d -> *kvBytesPerScalar, then sum their elements and bytes once. At the default these K/V bytes are24/24,32/32,40/40 for histories3,4,5, and8/8 for a one-position growth metric. Growth is a per-step metric even at D0, not a claim that an append happened. The cache table has no expanded Hq copies.

Dense prefill saves B*L -> *Hq -> *T -> *T. Causal eligibility actually folds1..T, then multiplies by BLHq, and compares the separately saved T(T+1)/2 path. Prefill saves B*T*Cbase, d*denseCells twice for score/message, and two ordered additions. Each append j separately saves S=T+j, scoreCells, base/score/message components and ordered row MAC, then the actual cell and total-MAC folds identified in E-01. Its cache and scratch follow that same j before the next append. Closed append factors DT,nextD,D*nextD,/2,historySum,BLHq*historySum,B*D and component MAC products are retained. They are integer-exact; they do not supply a missing actual component fold.

Scratch saves Bq,5M,+F,+V,feature product; separately BHq,*q,*S for scores and probabilities; pair sum,total sum,*4; then representedBytes+cacheBytes before adding scratchBytes. Score scratch is ONE layer while cache is ALL layers. No hypothetical neural tensor is created. The constant format assumptions, tied weights, distinct layers, all-row readout, dense-computed versus allowed cells, omitted norm/position/bias/gating, matrix-only FLOPs, metadata0 and physical-memory/traffic limitations are all disclosed in the actual source policy/provenance strings.

D0 skips every append iteration/frame and AppendRows tensor. AppendTotals is a real computed seven-cell zero-work aggregate; cacheStages is exactly growth,prefill; ScratchLedger has only prefill. final cache/scratch fields copy prefill. No lastAppend field/table/tensor exists. Exact D0 omission text: `D=0: no appended forward pass occurred; AppendRows and last-append detail are absent. Final cache and scratch copy prefill; append aggregates are computed zero.` D>0 instead saves `No absence: every requested append pass has its saved row, cache and scratch counts.` D=-0 follows this same branch. Both distinct fixed previews remain present at D0 because they are actual declared independent work.

### Complete toy WORD and copy reconciliation

The FIRST product/partial table matches every indexed source operation. Complete term tuples are (left,right,product,previous,sum); both columns below are actual k0 then k1 operations. Rows0/1/2 refer to the three-row capability; row0 is independently recomputed in the one-row capability.

| Stage,row,coordinate | k0 tuple | k1 tuple |
|---|---|---|
| affine1,0,0 | (1,1,1,+0,1) | (+0,1,+0,1,1) |
| affine1,0,1 | (1,-1,-1,+0,-1) | (+0,1,+0,-1,-1) |
| affine1,1,0 | (+0,1,+0,+0,+0) | (1,1,1,+0,1) |
| affine1,1,1 | (+0,-1,-0,+0,+0) | (1,1,1,+0,1) |
| affine1,2,0 | (1,1,1,+0,1) | (1,1,1,1,2) |
| affine1,2,1 | (1,-1,-1,+0,-1) | (1,1,1,-1,+0) |
| affine2,0,0 | (1,1,1,+0,1) | (+0,-1,-0,1,1) |
| affine2,0,1 | (1,2,2,+0,2) | (+0,1,+0,2,2) |
| affine2,1,0 | (1,1,1,+0,1) | (1,-1,-1,1,+0) |
| affine2,1,1 | (1,2,2,+0,2) | (1,1,1,2,3) |
| affine2,2,0 | (2,1,2,+0,2) | (+0,-1,-0,2,2) |
| affine2,2,1 | (2,2,4,+0,4) | (+0,1,+0,4,4) |

In particular row1 affine1 c1/k0 has product -0 and next sum +0; row0/2 affine2 c0/k1 have product -0 but sums1/2 respectively. Row2 affine1 c1 cancels -1+1 to+0; row1 affine2 c0 cancels1+(-1) to+0. Hidden-linear and ReLU values, all Y words, and the two independent checksum chains match FIRST. A's historical FIRST sentence about a second-affine zero fold is imprecise; its final full tuple table correctly shows sums1/2, and actual source agrees with that final table.

The data path is fixed indexed X/W1 operands -> saved affine1 five-tuples -> last partial hiddenLinear -> actual >0 decision/literal+0 hidden -> indexed hidden/W2 operands -> saved affine2 five-tuples -> saved Y -> ordered saved checksum three-tuples -> scalar checksum -> run return. Both Y coordinates of a row exist before either enters its checksum. inspect copies all nine buffers/scalar via Array.from and snapshot, with no floating replay; operation counts and rows are VALUE. The pure preview compares returned/saved checksum with Object.is before projecting; it copies all saved fields into frames/tensors, then helper summary, finish inputs/outputs, primary root outputs and every actual output alias. All toy floating copies remain WORD; neither integral appearance nor display precision permits sign loss. All row/coordinate/term indices and operation counts are VALUE. Ordinary JSON stringification losing -0 is not an adopted WORD-aware capture protocol.

createToyWork checks actual finite rows then exact1or3 before allocating. Its frozen capability is {rows,run,inspect}; nine private Float64Arrays store X,W1,W2,affine1,affine2,hiddenLinear,hidden,Y,checksumFolds. completed/checksum are private scalar state. run resets completed=false/checksum=+0, overwrites every evidence cell, computes both affines with separate multiply/add expressions and all zero products, finishes checksum, then marks completed=true and returns it. There is no function call, allocation, await, clock, trace, serialization or native elementary call in run. State is not a cached answer. inspect is owned UNAVAILABLE before completion and otherwise returns a fresh detached frozen saved inspection; later runs cannot mutate earlier inspections. No mutable weight/input/storage reference escapes. Callable capability objects themselves are not JSON witnesses or security brands.

Pure evaluate calls preview(1),then preview(3), creating separate workspaces, calling each run ONCE and inspect ONCE. Four actual rows,32 products,32 affine additions,8ReLU decisions,8checksum additions are specified, plus buffer/index/control work. No trial, warmup, repetition, clock sample or timing/controller call exists in that path. This source was not invoked here. Parent controller ownership and the identity of a future real clock are outside the reviewed packet.

### Actual declaring functions, arities and direct production-check graph

Required/maximum positional arities below are read from declarations; no new named function has a default/optional/rest argument.

| Declaring path/scope | Name | Required/max |
|---|---|---|
| systems.ts | invalid | 1/1 |
| systems.ts | systemsState | 1/1 |
| systems.ts | countTensor | 5/5 |
| systems.ts | evaluateSystems | 3/3 |
| evaluateSystems closure | emit | 6/6 |
| evaluateSystems closure | cache | 2/2 |
| evaluateSystems closure | scratch | 4/4 |
| evaluateSystems closure | preview | 1/1 |
| timing-work.ts | createToyWork | 1/1 |
| createToyWork closure | run | 0/0 |
| createToyWork closure | inspect | 0/0 |
| iv64.ts | deriveIV64 | 1/1 |
| unchanged decoder.ts exact systemsTrace alias | decoderTrace | 0/0 |
| unchanged decoderTrace closure method | add | 6/6 |
| unchanged decoder.ts support used by add | invalid / numeric | 1/1 and 2/2 |
| unchanged platform/numerics.ts | NumericalFault constructor / tensor / finite / requireDense | 2/2,5/5,2/2,2/2 |
| unchanged platform/trace.ts | snapshot(value,ancestors=new Set()) | 1/2 |

systemsTrace is literally `export const systemsTrace = decoderTrace`, not a redeclaring wrapper. New compiler-only interfaces are SystemsState,SystemsEvaluation,ToyInspection,ToyWork; DecoderTrace,TensorRecord,TextResult are type imports. No new runtime class is declared. Array/object callback expressions are local traversal/projection callbacks, not public check entry points.

Direct call/check graph, NOT executed: deriveIV64 -> exact systemsTrace -> evaluateSystems -> systemsState -> structural/descriptors/finite/domain/divisibility -> snapshot; prefix check -> emit integer guard -> unchanged collector.add -> duplicate-ID guard -> numeric finite captures ->512 guard -> snapshot. cache/scratch route through emit. countTensor -> tensor -> requireDense/finite. preview -> createToyWork finite/domain -> run -> inspect completed guard -> snapshot -> Object.is return-copy invariant -> collector.add/direct tensor projection. Causal and append invariants are in ordinary production evaluateSystems. helper snapshot -> wrapper finish add -> per-alias collision refusal -> final snapshot. Known NumericalFault goes only to fault3; unknown objects propagate unchanged. No automatic self-check is invoked on import or ordinary query.

**New explicit checks/self-checks/tests/hooks/aggregates declared by E: ZERO.** The A files also declare no named explicit self-check/test/hook entry point. Their production guards/invariants above are ordinary behavior, not unrun test successes. Consequently there is no new E check inventory or -O self-check guard to certify. No canonical/authority loader or direct-check graph was read in E scope; their separate required class/code identity, owned rollback, incumbentNone, -O, CLI and parser-origin contracts remain wholly pending for their authorized reviewer.

### Runtime module closure, cache and source limits

Source import edges establish NINE runtime modules: p15/model/iv64.ts -> systems.ts -> timing-work.ts and decoder.ts; those three new files also import platform/numerics.ts and platform/trace.ts; unchanged decoder.ts imports p06/model/heads.ts,p07/model/components.ts,p07/model/ffn.ts; heads/components import numerics, FFN imports numerics/components. Trace's NumericalResult import and wrapper's p09/model/text.ts TextResult import are type-only. There is no runtime text.ts task, protected IV08/25 import, native provider or Python closure in this source graph. Only decoderTrace is called from decoder; its attention/norm/FFN tasks and the p06/p07 task functions are not IV64 computations.

Read support limits precisely: full numerics.ts and trace.ts; decoder.ts lines1–113 including import declarations, surrounding contracts, numeric/invalid, and complete decoderTrace; heads.ts lines1–35, components.ts lines1–35 and ffn.ts lines1–45 for imports/fixed module data/context. This is not a fresh full review of those unchanged task kernels. These modules contain elementary functions for other tasks; the inspected IV64 call graph invokes none of exp/sqrt/log. Fixed source constants and FFN_DEFAULTS object construction in imports are distinct from a toy run or an initialization test. Nothing was imported in this review.

No dynamic import/custom loader/filesystem resolution/cache mutation/query cache/memoization/global toy buffers appears in the new three files. RAW_FIELDS and RANGES are private constant bindings to unexported ordinary arrays (not deep-frozen), DEFAULT_IV64 is a frozen exported record, and every invocation owns its numerical work/collector. Factory buffers persist only within their capability closure. Source counts do not prove JS engine optimization, physical allocation, hardware instructions, authentic clocks or a heap bound. An arbitrary long valid prefix is not string-size bounded by this helper; root uses literal systems. A supplied collector may already contain history and is not transactional. No security hardening beyond the signed plain-data contract is inferred.

### Actual public inventory, roles, ordering and manual budgets

State11/raw order and default values match FIRST. Helper4 order is state,summary,tensors,texts; defined root5 is status,outputs,steps,tensors,texts; known fault3 is status,code,reason. Frame6 is id,label,equation,explanation,inputs,outputs (no state member). Tensor7 is id,shape,axes,dtype,values,provenance,precision. All actual tensors have float64 dtype; countTensor sets precision0, direct toy tensors retain precision8. Dtype/integer appearance does not choose evidence role.

Inspection15 order is algorithm,rows,X,W1,W2,affine1,hiddenLinear,hidden,affine2,Y,checksumFolds,checksum,productsPerRow,additionsPerRow,reluPerRow. algorithm=`iv64-mlp-ordered-fold-v1`; rows1or3 and counts8/8/2 VALUE. X length2N,W1/W2 length4, affine1/2 length20N each, hiddenLinear/hidden/Y length2N each, checksumFolds length6N, all WORD. Affine offset=((r*2+c)*2+k)*5, fields left,right,product,previous,sum; fold offset=(2*r+c)*3, fields previous,value,sum. The scalar checksum copies the final fold WORD.

Analytical summary27 ordered keys: d,J,groupWidth,parameters,weightBytes,metadataBytes,prefillKBytes,prefillVBytes,prefillCacheBytes,finalKBytes,finalVBytes,finalCacheBytes,cacheGrowthBytes,prefillDenseCells,prefillAllowedCells,appendScoreCells,baseMACPerToken,prefillMAC,appendMAC,totalMAC,matrixFLOPs,prefillScratchBytes,prefillAccountedBytes,finalScratchBytes,finalAccountedBytes,finalHistory,selectedOutputsWithoutEOS. All VALUE. Helper summary appends oneRowChecksum,threeRowChecksum WORD; root primary summary then appends frames,tensorCount VALUE. Root outputs start with these31 keys, then all actual frame output aliases in frame/key insertion order, including finish aliases. Collision refusal precedes assignment. No summary duration/rate/native placeholder exists.

Analytical frame order for prefix P: dimensions; map_h for increasing h; parameter_0..5; weights;base;cache_growth;dense;causal_i for increasing i;allowed;cache_prefill;scratch_prefill;prefill; for each j1..D append_j,cache_append_j,scratch_append_j;appendClosed;totals. Output-key counts respectively5,Hq*1,6*2,6,3,13,4,T*2,5,13,16,6,D*(9+13+16),12,27. All fields VALUE. Every input/output/prose literal was read in the actual saved source; the full ordered frame field/prose tables in final F_AUTHOR_NOTES agree with those sites.

Next comes the entire toy1 trace, then toy3. Per row r: for c0,1, a1_r_c_0,a1_r_c_1,relu_r_c; then a2_r_c_k for c0,1 and k0,1; then checksum_r_0,checksum_r_1. Each preview ends complete. Affine inputs r,c,k,left,right,previous; outputs product,sum. ReLU inputs r,c,linear,zero; output value. Checksum inputs r,c,previous,value; output sum. Complete inputs rows,returnedChecksum,productsPerRow,additionsPerRow,reluPerRow; outputs checksum,products,additions,reluDecisions,checksumAdditions. Only r/c/k/rows/counts are VALUE; every floating operand/result/zero/checksum is WORD. Root alone appends finish with all31 primary-summary outputs and inputs oneRowChecksum,threeRowChecksum,frames,tensorCount, preserving their roles. Every alias inherits its source output role.

Tensor order and shape (P=systems at root):

| Suffix after P_ | Shape / axes | Role |
|---|---|---|
| RawState | [11] / RawField | VALUE |
| HeadToGroup | [Hq] / QueryHead | VALUE |
| ParameterLedger | [6,4] / Matrix,ParameterField | VALUE |
| WeightLedger | [7] / WeightField | VALUE |
| CacheLedger | [D+2,7] / CacheStage,CacheField | VALUE |
| CausalRows | [T,3] / PromptQuery,CausalField | VALUE |
| PrefillCounts | [5] / PrefillField | VALUE |
| AppendRows, only D>0 | [D,11] / AppendPass,AppendField | VALUE |
| AppendTotals | [7] / AppendTotalField | VALUE |
| ScratchLedger | [D+1,16] / ScratchStage,ScratchField | VALUE |
| AnalyticalSummary | [27] / AnalyticalField | VALUE |

Then all toyN suffixes for N1, followed by all for N3:

| Suffix after P_toyN_ | Shape / axes | Role |
|---|---|---|
| X | [N,2] / Row,Input | WORD |
| W1 | [2,2] / Input,Hidden | WORD |
| W2 | [2,2] / Hidden,Output | WORD |
| Affine1 | [N,2,2,5] / Row,Hidden,Input,AffineField | WORD |
| HiddenLinear | [N,2] / Row,Hidden | WORD |
| Hidden | [N,2] / Row,Hidden | WORD |
| Affine2 | [N,2,2,5] / Row,Output,Hidden,AffineField | WORD |
| Y | [N,2] / Row,Output | WORD |
| ChecksumFolds | [N,2,3] / Row,Output,FoldField | WORD |
| Checksum | [1] / Scalar | WORD |
| WorkCounts | [4] / WorkCount | VALUE |

Provenances are the exact saved string arguments at these tensor sites; the final author note's complete provenance table matches source, including explicit nonallocation, fixed/untrained row-feature operands, saved five-/three-field records, dtype assumptions, omitted biases, count exclusions and deterministic-correctness-only checksum labels. No alternate expected prose or generated baseline was authored by E.

Texts29 order: rawFields,analyticalFields,parameterNames,parameterFields,weightFields,cacheStages,cacheFields,causalFields,prefillFields,appendFields,appendTotalFields,scratchFields,affineFields,foldFields,workCountFields,toyAlgorithm,toyEvidence,timingStatus,appendAbsence,architecturePolicy,axesPolicy,countPolicy,scratchPolicy,representationPolicy,generationPolicy,toyPolicy,rolePolicy,timingPolicy,validationPolicy. Array column orders match the actual ledgers; parameterNames=Q,K,V,O,FF1,FF2; affineFields=left,right,product,previous,sum; foldFields=previous,value,sum; workCountFields=products,affineAdditions,reluDecisions,checksumAdditions. Fixed values toyAlgorithm=iv64-mlp-ordered-fold-v1,toyEvidence=probe-correctness,timingStatus=NOT_MEASURED. Every policy/absence string is literal source text. No natives/nativeKinds/native witness/empty native tensor exists.

Manual inventories from actual construction sites, with NO source counter:

- Fixed analytical frames17; variable Hq+T+3D; preview frames=(12*1+1)+(12*3+1)=50. Helper additions67+Hq+T+3D; fresh root68+Hq+T+3D. Default78/79; signed maximum111/112, below512. D0 default root73. Existing supplied history still consumes collector capacity.
- Tensors11 analytical for D>0 or10 for D0, plus11+11 previews:33 or32. Analytical cells111+Hq+3T+34D, preview cells(54*1+13)+(54*3+13)=242. Total353+Hq+3T+34D: default432, signed maximum677, default D0=364. Maximum single tensor ScratchLedger[9,16] has144 cells; max dimension27/rank4, all positive and below64/4096 caps.
- Analytical frame outputs122+Hq+2T+38D; preview outputs(20*4)+(5*2)=90. Helper aliases212+Hq+2T+38D; root finish adds31 =>243+Hq+2T+38D aliases. Add primary31 =>274+Hq+2T+38D root outputs: default358, signed maximum614, default D0=282. Frames and output keys have different caps.
- Factory private cell count54N+8 over nine Float64Arrays:62/170 cells for1/3. Detached snapshots/tensors/trace copies and JS engine storage are additional; these are source cell counts, not measured heap sizes.
- Default scorecard is therefore root79/tensors33/cells432/outputs358/texts29, exactly the supplied target. Largest fresh root112. Summary29/helper,31/root primary; inspection15; frame6/tensor7/helper4/root5/fault3. These are manual source deductions, not observed runtime records.

## Exact read/write inventory, remaining gates and bounded STOP

Only changed path: `documentation/parts/p15/F_NUMERICAL_REVIEW.md`. FIRST was saved before any IV64 producer read and preserved above; later reconciliation is explicitly subsequent. No implementation, fixture, grader, check, manifest, other note or global acceptance ledger was changed.

Plaintext authority reads: FULL AGENTS.md; FULL SOL_ULTRA_MASTER_EXECUTION_ASSIGNMENT.md; FULL SUBAGENT_DISPATCH_TEMPLATE.md; FULL dispatch/p15f.md; FULL F_OWNER_DERIVATION including signature; FULL F_OWNER_PREPARATION with all addenda; FULL closed F_FIRST_PREPARATION; exact IV64 curriculum entries in plan.json and dossier/CURRICULUM_PLAN.json; dossier/CURRICULUM_REVIEW.md Part XV section; FULL dossier/NUMERICAL_TENSOR_CONTRACT.md and VALIDATION_AND_EVIDENCE_POLICY.md. Plaintext numerical review reads: FULL systems.ts,iv64.ts,timing-work.ts,FINAL F_AUTHOR_NOTES.md; FULL platform/numerics.ts,platform/trace.ts; the bounded unchanged support ranges listed above. This is the exact manual source inventory, not a repository scan or full-book audit. Targeted text searches supplied source line locations only; no source parser/counter/numerical computation ran.

Adoption evidence: final A note reports only narrow prior factory adoption for the parent's dependency. It explicitly leaves full systems/root inventory adoption pending. E has no actual later adoption evidence in scope and does not manufacture it. The signed owner contract authorizes source work; it does not itself adopt a subsequently authored inventory. E-01 needs owner resolution before a claim of full dispatch reconciliation. Canonical/oracle/public metadata binding must wait that actual adopted inventory and be reviewed by its assigned owner; E read/wrote none of canonical/oracle/fixtures/UI/controller/tests. In particular E cannot attest canonical FIRST independence, strict loaders, rollback, CLI behavior, -O coverage, verifier binding, real controller provenance, UI consumption, five exercises or source registration. Their separate protocols remain requirements, not E-reviewed facts. Parent controller must reuse this actual factory, but its source was not inspected here.

All checks UNRUN, timing NOT_MEASURED, runtime0. No projectexecution/import/discovery/AST/parser/counter/numericalscratch/NumPy/Fraction/Decimal/reference/oracle/fixturegen/check/test/TS/type/build/install/server/browser/screenshot/a11y/offline/benchmark/profile/training; no Git/goals/app messages/spawn/resume/delegation/idlepolling. Zero nested agents. No IV08/25 or Books I–III write. Source63/315/14 remains the supplied baseline; no IV64 acceptance increment, IV65 application, publication or release claim.

Remaining risks are actual engine/runtime correctness and resource behavior, all canonical/independent WORD-aware bindings and loader contracts, downstream source adoption/integration, and the E-01 ordered-total protocol decision. No executed result or passing check is implied. This bounded review is complete and stops now without waiting for other lanes.

Bounded Role E note only: **IMPLEMENTATION COMPLETE — UNVALIDATED — OWNER VALIDATION REQUIRED**. STOP.
