# IV64 F FINAL independent mathematical/numerical SOURCE review

## Independent FIRST — saved before producer/canonical/authority/fixture reads

2026-10-23. Exclusive write: this file. Read authority so far: FULL AGENTS/master assignment/dispatch template/p15f, signed F_OWNER_DERIVATION including E-01, F_OWNER_PREPARATION and addenda, closed F_FIRST_PREPARATION, and F_OWNER_ADOPTION including E-01. No IV64 producer, canonical, authority, fixture or final producer note read before this FIRST. This is a new manual derivation after the signed papers, not a claim of independence from those papers. Literal text reads/writes only; all checks UNRUN. No Git, app messages, agents, imports, execution, numerical scratch, parser/counter, timing or validation. Source63/315/14/runtime0 is supplied coordination context, not freshly certified. No acceptance increment or IV65 application.

The complete bounded review remains pending below. FIRST makes no no-blocker claim and does not endorse adopted source inventory without reading its declarations.

### Independent analytical graph and default

For row-feature matrices Q/O each M*M, K/V each M*J, FFN M*F then F*M, d=M/Hq and J=Hkv*d. Separate increasing parameter partials at default: 16,24,32,48,80,112. Distinct layers contribute 224; tied embedding/readout contributes 32 once: 256 weights, 512 bytes at16 bits. B never multiplies these shared parameters. Cbase=224+32=256 MAC per processed token. Metadata0 is a declared fictional uniform format; it does not prove real quantization metadata vanishes.

At history S, each of K and V has B*L*Hkv*S*d elements and that many times kvBits/8 bytes. Default prefill: K12+V12 elements =>24+24=48 bytes. Final S5: K20+V20 =>40+40=80 bytes. Each append adds K8+V8=16 bytes. Cache uses Hkv; scores use Hq. Contiguous query sharing floor(h/(Hq/Hkv)) leaves every query path intact.

Default score factor B*L*Hq=4. Dense prefill4*3*3=36; allowed causal4*(1+2+3)=24. All dense score/message products, including masked ones, remain counted. Prefill base768, score72, message72 =>912 MAC. Append1 S4/cells16/base256/score32/message32/MAC320; append2 S5/cells20/base256/score40/message40/MAC336. Increasing score partials16,36 and MAC partials320,656 are the TWO actual reductions selected by E-01. Closed component totals512,72,72 independently explain656; no third component fold is promised. Total912+656=1568 MAC; matrix FLOPs3136 excludes elementary, norm, ReLU, residual, checksum, control, allocation and data movement.

Scratch(q,S)=4*[B*q*(5M+F+V)+2*B*Hq*q*S] counts an explicitly chosen one-layer list only. Default5M+F+V=36. Prefill4*(108+36)=576, accounted512+48+576=1136. Append1 scratch4*(36+16)=208, accounted784. Append2 scratch224, accounted816. None is measured physical peak, traffic or a bandwidth denominator.

B2: weights512 unchanged; cache96->160/growth32, dense72/allowed48/append72, prefill1824/append1312/total3136MAC; scratch1152/448; accounted1760/1120. MHA Hkv2: J4, parameters per layer128, total288, weight576, Cbase288, cache96->160, dense36/allowed24 unchanged, prefill1008/append720/total1728; scratch576/224, accounted1248/960. Both bits8: weights256/cache24->40/growth8; same1568MAC/scratch576/224, accounted856/520. No speed or quality claim follows.

D0: no append rows or last-append tensor; real zero aggregates, final cache48, total912MAC/1824FLOPs, final=prefill; absence needs explicit saved prose. D counts appended forward passes. G3 selections with immediate stop require D2: first selection from prefill, then two forwards, cache length5. D3 materializes the final selected token: S6/cells24/MAC352 extra, cache96/total1920. Different policies, no observed generation or EOS claim.

### All eight upper rows and bound derivation (manual)

B4,L4,T16,D8,M16,Hq4,Hkv4,F32,V32,bits32 gives d4,J16. Q/K/V/O256 each, FFN512 each =>A2048; layers8192+embedding512=8704 parameters, weight34816 bytes, Cbase8704. Score factor64, batch base34816, each score and message4*cells. Prefill dense16384/allowed8704, base557056+score65536+message65536=688128MAC. Append history sum17+18+19+20+21+22+23+24=164; cells64*164=10496. Closed append base278528+score41984+message41984=362496; total1050624MAC/2101248matrixFLOPs.

| j | S | cells | score partial | base | score=message | MAC | MAC partial | cache bytes | scratch bytes | accounted bytes |
|---|---|---|---|---|---|---|---|---|---|---|
|1|17|1088|1088|34816|4352|43520|43520|34816|4480|74112|
|2|18|1152|2240|34816|4608|44032|87552|36864|4608|76288|
|3|19|1216|3456|34816|4864|44544|132096|38912|4736|78464|
|4|20|1280|4736|34816|5120|45056|177152|40960|4864|80640|
|5|21|1344|6080|34816|5376|45568|222720|43008|4992|82816|
|6|22|1408|7488|34816|5632|46080|268800|45056|5120|84992|
|7|23|1472|8960|34816|5888|46592|315392|47104|5248|87168|
|8|24|1536|10496|34816|6144|47104|362496|49152|5376|89344|

J<=M and Hq*d=M imply A<=2048, Cbase<=8704. Cache growth<=2048 bytes; prefill32768/final49152. Prefill scratch4*(64*144+8192)=69632, accounted137216. Append scratch<=2304+128*24=5376. Attention work2*d*B*L*Hq=2*M*B*L bounds both phases jointly, independent of head-width tradeoffs. Thus above work maxima are valid bounds, not a program search. Largest listed arithmetic result2101248<2^22<2^53. Every integer product/sum/division is exact within the selected domain; no tolerance or rounded feedback is justified.

### Four actual preview rows: full +0 affine and checksum graph

Notation p=(first product,second product), a=(+0+p0,a0+p1). W1 rows(1,-1),(1,1); W2 rows(1,2),(-1,1). All input zero words are +0. Each coordinate performs BOTH multiplies and BOTH additions. ReLU returns its input only if positive, otherwise literal+0. Products with a negative operand preserve negative zero; a +0 fold does not inherit a -0 product's sign.

| preview,row | hidden0 p/a | hidden1 p/a | ReLU | output0 p/a | output1 p/a | checksum partials |
|---|---|---|---|---|---|---|
|one,0 [1,+0]|(1,+0)/(1,1)|(-1,+0)/(-1,-1)|(1,+0)|(1,-0)/(1,1)|(2,+0)/(2,2)|1,3|
|three,0 [1,+0]|(1,+0)/(1,1)|(-1,+0)/(-1,-1)|(1,+0)|(1,-0)/(1,1)|(2,+0)/(2,2)|1,3|
|three,1 [+0,1]|(+0,1)/(+0,1)|(-0,1)/(+0,1)|(1,1)|(1,-1)/(1,+0)|(2,1)/(2,3)|3,6|
|three,2 [1,1]|(1,1)/(1,2)|(-1,1)/(-1,+0)|(2,+0)|(2,-0)/(2,2)|(4,+0)/(4,4)|8,12|

Checksums start literal+0. Row outputs(1,2),(+0,3),(2,4); one checksum3, three12. Each row8 affine products+8 affine additions+2 ReLU decisions, with checksum additions/stores/control additional. Four preview rows therefore32 products/32 affine adds/8ReLU, not a timing workload repetition. A separate128-unit trial would mathematically fold384/1536, but no clock or timing is observed or authorized here.

All toy floating operands, products, before/product/after partials, ReLU, outputs, checksums and copies are WORD even JSON integer-looking values; signs of zero matter. Planner integers, row/shape/count/choice indices are VALUE; allowed D=-0 compares as zero. Public copies must bind independently saved private values, never recompute a floating product/add/ReLU/checksum during projection. External trace numerics are WORD even integral JSON spellings; finite-binary64 bounds precede conversion. No elementary/native calls or native witness exists in this graph. No milliseconds, speedup, physical memory or full-decoder benchmark follows.

### Pending source comparison — no conclusion yet

Read full actual A3 models and final A note; both canonical files and final B2 notes; both independent files, final D2 review and manual fixture; necessary generic59/54 RN/trace/normalization/certificate declarations. Then bind ordered fields/metadata/roles/aliases/guards/D0, inspection15 and one-run capture, primitive independence and public fault gate. Review whole-binding2/mutation3 baseline-FIRST, guaranteed finite changes, WORDsign/VALUEzero, active-O/eager check guards, loaders/cache ownership/rollback and exact class/code/origin identity. Publish actual declaring functions/required-max arities/module closure/cache/direct check graph only after these reads. No UI/timing/J/I whole-harness audit is claimed.

## Bounded FINAL — actual source comparison completed

**SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED.** No concrete mathematical/numerical SOURCE blocker found in the bounded reads listed here. This is not a passing test, whole-book audit, full harness audit, timing review, source-chapter acceptance or runtime certification. FIRST above remains preserved in place. Actual signed owner adoption EXISTS in F_OWNER_ADOPTION; the historical pending-adoption sentences in A/B/D FIRST notes are superseded by that adoption and D2/B2 FINAL sections. No waiting or inferred adoption was used.

After FIRST, read in full as plaintext: systems.ts, iv64.ts, timing-work.ts; FINAL F_AUTHOR_NOTES; systems_reference.py and iv64.py; FINAL F_PYTHON_NOTES; systems_authority.py and iv64_exact.py; the entire preserved FIRST plus D2 FINAL F_MATH_REVIEW; literal fixtures/p15/iv64.json. Read the exact IV64 plan and dossier entry and dossier Part XV review, numerical/tensor and evidence contracts. Necessary support reads covered TS snapshot/tensor/finite/decoderTrace, the three transitive TS import declarations/constants, canonical generic59 fault/frozen containers/prefix/actual collector/numeric normalization/indexed storage, and independent generic59 Graph/scalar/primitive/trace/request/normalization plus generic54 Fault/SemanticFault/require/binary64/word/Fraction/RN/bit_exact. These were new source reads, not reliance on old task success or prior task proofs. Generic old decoder/attention/generalization tasks and self-checks are not invoked by the IV64 proof graph. Owner integration and ledger were consulted only for scoped registration/status context; H/G/J/I implementations and large harnesses were not audited by this packet. No UI/controller audit is claimed.

### Independent mechanism and copy comparison

All default products/partials/units and changed-case calculations in FIRST match the actual sources and manual fixture. All eight upper rows follow the formulas and table in FIRST; the fixture contains aggregate/last-row anchors rather than claiming eight executed observations. Bounds use J<=M and Hq*d=M, not an enumerator. D0 retains actual computed zeros and prefill copies and omits AppendRows; exact absence wording appears identically in A, canonical and authority. Dense-computed36 versus causal-allowed24, B2 shared weights, MHA's unchanged query score factor, 8-bit payload-only accounting and G3/D2 versus D3 all remain distinct. No count is promoted to physical memory, traffic, quality, timing or speedup.

A source uses a literal +0 before each of the two feature-ordered multiply/add terms. Private nine-buffer factory state is allocated only after rows passes finite and 1-or-3 admission. run clears completed, recomputes and stores every affine/relu/Y/fold cell on every invocation, then sets completed and returns the saved checksum; no numerical answer cache. No call, array/string allocation, trace, clock, callback, async or elementary function occurs in run. inspect refuses before completion with owned UNAVAILABLE; afterward it copies saved buffers/scalars through snapshot. It does not recalculate floating evidence. The frozen capability is {rows,run,inspect}; detached inspection15 is {algorithm,rows,X,W1,W2,affine1,hiddenLinear,hidden,affine2,Y,checksumFolds,checksum,productsPerRow,additionsPerRow,reluPerRow}. Algorithm is iv64-mlp-ordered-fold-v1. Products/additions/ReLU counts8/8/2 are VALUE; other floating inspection fields are WORD. Pure helper performs one actual one-row run and one actual three-row run. A stateful capability is not serialized as numerical evidence.

Canonical _first saves independent scalar/int planner, added integer partials and both toy runs before any public projection/callback. The two tiny ordinary NumPy Y arrays have shapes(1,1,2)/(1,3,2); ALL eight indexed words are converted to ordinary output operands before checksumming/projection. Storage is therefore actually consumed; its hook check changes Y and checksum. Its callback scheduling is after full capture, not a claim of A instruction interception. _inspection and projections copy saved floating evidence; additional public integer partials are computed in private _planner_details beforehand, not recovered from rounded totals. Existing collector prefixes and actual partial failures remain. Unknown storage/observer/items exceptions retain identity.

Independent public capture is _capture_counts -> IntegerGraph.product/total/quotient/save, with exact ordinary integer operand/partial/result admission below2^53. It saves every public intermediate and ordered field before literal metadata projection. The original FIRST _planner remains separate, with the equivalent private Q,O,K,V term arrangement; adopted public order Q,K,V,O,FF1,FF2 is saved in the added capture. No canonical import, TS parser, generated public numeric baseline or producer arithmetic supplies expected values. Every public factor, component and partial can be derived from the independent integer graph; signed E-01 permits exactly TWO append reductions, while base/score/message component totals are closed forms.

The independent toy graph reaches IV59 primitive: scalar finite/exact-word admission, Fraction of the input words, exact rational operation, signed-zero rule, then IV54 integer RN. RN chooses binade/significand using integer comparisons, nearest-even quotient/remainder, gradual subnormal rounding and carry; overflow is typed. Multiplication sign is operand-sign XOR; addition cancellation is +0 except two negative zeros. Thus +0*(-1)=-0, +0+(-0)=+0, 1+(-1)=+0. ReLU is x if x>0 else literal+0. The full four-row product/partial/fold worksheet in FIRST therefore supports the actual independent source, including every negative-zero product. No native elementary value or empty native witness is admitted. Existing Decimal/isqrt native-reference declarations are physically present in readonly59 but unreachable in this bounded IV64 mechanism.

Inspection flattening, toy projection, analytical projection, root finish and every alias copy use saved floats only. All toy operands/products/partials/linear/ReLU/Y/fold/checksum/return/summary/tensor/alias copies are WORD even integer-looking. Planner/count/shape/index/metadata/choice/WorkCounts are VALUE; D=-0 has VALUE-zero semantics. External systemsTrace operands are explicitly converted to WORD by generic59 _trace_calls even for integer JSON tokens. IV59 _trace_exact checks finite binary64 bounds BEFORE converting an integer spelling to float, then uses unchanged IV54 bit_exact. The ordinary IV54 exact-integer admission is not relaxed. The large literal1000000000000000100 intentionally binds its JS binary64 word; no tolerance is used.

### Ordered public boundary, metadata and errors

Raw11 order/default/domain matches FIRST exactly. A captures all descriptors before descriptor-data tests, all descriptor checks before finite admission, ALL finite values before ANY domain, then M%Hq, Hkv<=Hq, Hq%Hkv, and finally ASCII prefix. Python's exact dict/frozen-dict guard is the JSON analogue; it does not claim to exercise JS symbols/accessors/proxies. Huge direct Python ints are bounded before conversion. No default merging, coercion, repair or D0 inactive-field bypass.

Matched literal construction sites for root5/fault3, helper4(state,summary,tensors,texts), frame6(id,label,equation,explanation,inputs,outputs), tensor7(id,shape,axes,dtype,values,provenance,precision), summary27+two WORD checksums (+frames,tensorCount at root), inspection15 and texts29. Frame/key order, labels/equations/explanations, tensor order/shapes/axes/dtype/provenance/precision, policy strings, raw/analytical/column arrays, omissions and known error reason templates agree in the read sources. Count tensors and WorkCounts use float64/precision0; all other toy tensors use float64/precision8, regardless of numeric integrality. Root outputs begin primary31 then every actual frame-output alias; collisions throw instead of overwrite. No native/timing numeric fields occur.

Frame order is dimensions, maps, six parameters, weights, base, cache_growth, dense, causal rows, allowed, cache_prefill, scratch_prefill, prefill, each append/cache/scratch triple, appendClosed, totals, complete toy1, complete toy3, root-only finish. Toy row order is a1 terms/ReLU per hidden coordinate, a2 terms per output coordinate, then checksum coordinates. Alias roles inherit their exact saved output roles. Analytical tensor order is RawState,HeadToGroup,ParameterLedger,WeightLedger,CacheLedger,CausalRows,PrefillCounts,optional AppendRows,AppendTotals,ScratchLedger,AnalyticalSummary; then toy1 and toy3 X,W1,W2,Affine1,HiddenLinear,Hidden,Affine2,Y,ChecksumFolds,Checksum,WorkCounts. Texts29 order is rawFields,analyticalFields,parameterNames,parameterFields,weightFields,cacheStages,cacheFields,causalFields,prefillFields,appendFields,appendTotalFields,scratchFields,affineFields,foldFields,workCountFields,toyAlgorithm,toyEvidence,timingStatus,appendAbsence,architecturePolicy,axesPolicy,countPolicy,scratchPolicy,representationPolicy,generationPolicy,toyPolicy,rolePolicy,timingPolicy,validationPolicy.

Exact selector keysets alone dispatch: DEFAULT_IV64{helper}; systemsState{helper,value}; evaluateSystems{helper,value,prefix}; systemsTrace{helper,calls}; createToyWork{helper,rows}. Selector property order is unrestricted; malformed/extra/unknown selectors enter raw root validation. Helper state/default records, full result+collector, full trace snapshot and modeled {error[,trace]} are complete bindings. Factory capture is {rows,checksum,inspection} AFTER one completed run; no callable is serialized and this capture alone proves no stateful lifecycle property.

Read direct regression SOURCE for factory lifecycle only via its scoped final D2 description; the actual parent iv64-timing.test.ts file was not independently audited here. Before-run inspect, subsequent runs/detachment/private-buffer properties have direct A source reasoning, while executable lifecycle evidence remains parent-owned and UNRUN. No claim to have run or independently fully reviewed those tests is made.

The generic trace preserves JS canonical numeric-key order, once-captured/frozen reuse, __proto__ alias omission, collision-last-assignment, duplicate-ID before operands and finite admission before512cap. Canonical uses trusted .items once; independent JSON witness support uses ordinary JSON-representable entries. Snapshot/tensor house bounds remain unchanged. These trusted structural observers are not security brands against arbitrary in-process mutation.

### D-PUBLIC-1 corrected gate — no outstanding blocker here

Actual systems_authority._public_fault now distinguishes public producer faults from oracle/harness rejection. BEFORE any reason conversion, fault dictionary, stopped trace snapshot or verdict, it admits only exact InputFault with a modeled exact string code/stage/field combination, or exact generic Fault with INVALID_INPUT/NONFINITE/UNSUPPORTED_SIZE. Wrong classes/subclasses/codes, unmodeled SemanticFault and inconsistent InputFault fields/stages rethrow the SAME object. In particular generic INVALID_REQUEST/INVALID_WITNESS/ZERO_DIVISOR rethrow before projection; general known_fault remains broader for CLI rejection only.

Causal example: _BASE._trace_calls rejects non-list calls or wrong ordered call6 with Fault(INVALID_REQUEST). expected_public catches Fault, immediately calls _public_fault, which raises that same marker before trace.snapshot; verify cannot return a helper success. CLI catches it at the broader owned rejection gate, prints rejection4 and returns1. Literal fixture harnessRejections stores both forged captured records; check_public_contracts requires their rejection, and NoProjection plus rejected_calls hooks require identity escape from both expected_public and verify for all three nonpublic codes. CLI check source independently requires exit1/verification-failed/INVALID_REQUEST. Genuine trace duplicate-ID/operand-nonfinite/cap errors retain complete actual stopped history (1/1/512 frames in the authored regressions). No schema, numerical count or readonly generic change was needed. These causal conclusions are SOURCE reasoning only; all regressions UNRUN.

### Baseline admission, ordinary production and explicit checks

check_whole_binding(state,record)/2 calls verify on the SUPPLIED ACTUAL record first, then obtains expected roles and traverses. check_public_mutation(state,record,mutate)/3 verifies BEFORE deepcopy, traversal, role selection or callback. The whole hook visits scalars and containers, rejects missing/extra/reordered fields, toggles finite WORD mantissa bit0 (guaranteed distinct, exponent unchanged even at maximum magnitude), separately flips WORD-zero sign and separately admits VALUE-zero sign. Mutation rejection must be exact known INVALID_WITNESS; unrelated faults cannot count as success. The untouchable-record hook guards the order. Neither hook manufactures a numeric public candidate from expected_public.

check_actual_packets requires exactly thirteen actual supplied positive root/helper captures and checks labels/settings/presets after whole admission. It is deliberately not silently called by self_check with generated or incomplete positives. This actual capture campaign is outstanding and UNRUN; its absence is not represented as passing coverage.

All new named explicit checks, assertion helpers, nested hooks/methods and aggregates have an immediate synchronous if-not-__debug__ RuntimeError before work/capture/assertion/mutation; _leaves is eager, not a deferred generator. Production require/raw/verify/parser/loading paths use active guards under -O, with ZERO implicit check invocation on ordinary import/helper/query/derive/run. The independent explicit --self-check guard precedes fixture I/O. Its check_optimized contains authored child-source reconstruction of check declarations and ordinary verify admission/rejection; no subprocess was launched. Grading/admission remains full ordered binding before any success report.

Canonical strict parsing preserves -0, applies the local309-digit bound and finite binary64 requirement, rejects duplicate fields at every depth/nonstandard constants/trailing syntax, and converts only exact local parser faults with terminal pinned hook code or exact JSONDecodeError with actual decoder origin. Independent parsing uses hook-error identity, exact real decoder class, actual source object and pinned terminal syntax code before syntax normalization. Local JSONFault/RequestFault exact class+string known code and general authority exact known faults alone become CLI rejection diagnostics; foreign/subtype/unknown/resource objects escape unchanged. Ordinary canonical default/full-replacement/stdin/known-fault JSON paths exit0, misuse2, explicit checks only. Independent CLI only --verify ordered {state,record} JSON|- or explicit --self-check: complete root report7, expected-root-fault4, helper-success4, modeled captured-helper-fault4 after whole binding; rejection4 exits1, misuse2. No canonical verifier or new CLI mode.

### Module/cache/source identity and rollback

TS runtime source closure9: iv64,systems,timing-work,platform/numerics,platform/trace,p15/decoder,p06/heads,p07/components,p07/ffn. TextResult is type-only. No custom TS cache/loader, automatic evaluation or global toy workspace; each factory owns its buffers and completed/checksum scalars. Imported old kernels are not called. The direct numerical path only uses the exact decoderTrace alias and house snapshot/tensor support.

Canonical project closure3: iv64.py -> systems_reference.py -> readonly decoder_reference.py. Cache keys _book_iv64_systems and _book_iv64_generic59; entry is __main__ or legitimate caller-chosen import name. No oracle/RN/TS/timer import. Reference loader pins actual module/resolved file/spec-origin, every local function object and code/filename, _Capture methods, dependencies and metadata/default/helper aliases. Warm entry revalidates generic identity. Generic certificate pins reached _freeze/_prefix/_storage/decoder_trace/_numeric/_trace_entries, NumericalFault constructor, frozen mutator aliases/_readonly and _PublicTrace methods, plus NumPy/math/re dependencies and exact support aliases. These are bounded source identity mechanisms, not universal interpreter attestation.

Independent closure4: iv64_exact.py -> systems_authority.py -> readonly decoder_authority.py -> readonly p13/generalization_authority.py. Fixed caches book_iv_oracle_p13_generalization_authority, book_iv_oracle_p15_decoder_authority, book_iv_oracle_p15_systems_authority; entry caller name/__main__ is separate. The authored optimized child uses iv64_optimized_entry for the SAME entry source. _DECLARATIONS is a private source/function/code/default/kwdefault/closure/class/base/MRO identity cache, not numerical gold. Actual source-byte compilation/certificate establishment is future production code, never an action performed in this review. It compares actual declaring module globals/__module__, nested code/path equality and later pinned identities, rejecting copied namespaces/fresh same-code functions/changed code. Generic aliases _GENERIC/_BASE/Fault/require/RN/word/comparator match actual dependency objects. Own real __main__ entry may lack a spec; cached supports have no such exception.

Both new Python loader pairs inspect ALL relevant incumbents, including None, BEFORE loader callbacks; recheck membership after spec and after module creation BEFORE staging, and after execution. Independent loaders also validate spec name/loader/origin and created real-file/spec identity. Canonical staged source is pinned after execution with exact spec object/origin. BaseException rollback traverses only newly owned objects in reverse and deletes only still-identical cache entries; preexisting/replaced/None/deleted entries and original exception objects remain. The independent certificate cache removes failed owned entries; authored loader checks restore their saved certificate state. No loader, compilation, import discovery or rollback check was executed.

### Actual declarations and required/maximum positional arities

Manual source declaration inventory; no introspection/parser/counter. All arities exclude implicit self for methods. Slash notation is required/max; * means unbounded positional arguments. Aliases are identified separately; no new function/class/check is declared by this review document.

| TS declaring module/scope | Functions | Required/max |
|---|---|---|
| systems.ts | invalid, systemsState, preview (evaluateSystems local) | each1/1 |
| systems.ts | countTensor |5/5|
| systems.ts | evaluateSystems |3/3|
| evaluateSystems locals | emit; cache; scratch |6/6;2/2;4/4|
| timing-work.ts | createToyWork |1/1|
| createToyWork locals | run, inspect |each0/0|
| iv64.ts | deriveIV64 |1/1|
| readonly decoder.ts alias | systemsTrace IS decoderTrace; returned add |0/0;6/6|
| readonly house | NumericalFault constructor; tensor; snapshot |2/2;5/5;1/2|

A declares no new runtime class. SystemsState/SystemsEvaluation/ToyInspection/ToyWork and the imported record/result interfaces are types. Factory closure contains nine private arrays and completed/checksum; no private clock, hidden memoized answer or provider.

| Canonical declaring module | Production declarations | Required/max |
|---|---|---|
| systems_reference.py | _module_identity |2/2|
| same | _load_support |0/0|
| same | systems_state, _inspection, toy_inspection |each1/1|
| same | _Capture.__init__; _Capture.add |0/0;3/3 (unbound1/1;4/4)|
| same | _product, _sum |each3/3|
| same | _quotient, _scratch, _affine, _save_count, _scratch_details |each4/4|
| same | _cache |5/5|
| same | _planner, _toy, _first, _cache_details, _planner_details |each2/2|
| same | _tensor; _count_binding; _preview_binding; evaluate_systems |6/6;3/3;4/4;3/3|
| iv64.py | _load_reference; run |each0/0|
| same | _integer, _real, _constant, _object, strict_json, _fault_record, derive_iv64 |each1/1|

Canonical new production classes: _Capture, and _JsonInputError(ValueError) with no declared method (inherited built-in exception constructor). NumericalFault2/2 is an exact readonly59 class alias. Entry DEFAULT_IV64/systems_state/systems_trace/evaluate_systems/toy_inspection are exact reference aliases, not redeclarations. Reference _freeze1/1 and systems_trace0/0 are readonly59 aliases. Generic59 reachable declarations: _freeze1/1,_prefix1/1,_storage3/3,decoder_trace0/0,_numeric2/2,_trace_entries1/1; NumericalFault.__init__2/2; _PublicTrace.__init__0/0,__setattr__2/2,__delattr__1/1,add6/6. Frozen container mutators alias their _readonly0/* plus arbitrary keywords.

Canonical explicit check declarations, each0/0 unless stated:

- systems_reference.py: check_mechanism,check_guards,check_storage_and_public,check_inspection,check_public,check_once_capture,check_trace,source_self_check; _check_words2/2.
- iv64.py: check_parser,check_faults,check_cli,check_loader,check_loader_staging,check_loader_rollback,check_root,source_self_check.
- check_storage_and_public locals: Stored.__init__2/2,Stored.__getitem__1/1,storage3/3,Observer.add0/*,failed_storage3/3.
- check_once_capture locals: forbidden0/*,toy2/2,first2/2,Observer.add0/*,FailingObserver.add0/*.
- check_trace locals: Items.items0/0,BrokenItems.items0/0.
- Entry check_parser.injected1/1; check_faults.foreign3/3; check_cli.producer1/1,aggregate0/0,foreign1/1; check_loader.foreign0/*; check_loader_staging.appearing_spec2/2,appearing_create1/1; check_loader_rollback.FailingLoader.__init__/create_module/exec_module each1/1,failing_spec2/2; check_root.colliding_trace0/0.
- Check-only JsonSubtype/LocalSubtype/FaultSubtype inherit their existing exception constructors and declare no methods. All listed new check functions/methods begin with their own synchronous optimized-mode guard.

| Independent declaring module | Production declarations | Required/max |
|---|---|---|
| systems_authority.py | _module_file,_source_identity,_guard_modules |each2/2|
| same | _support_module |0/0|
| same | InputFault.__init__; known_fault; _require; _finite |3/3;1/1;2/3;2/2|
| same | raw_state,_prefix,_planner,toy_preview,_capture_counts,_inspection,_helper_selector,_public_fault |each1/1|
| same | IntegerGraph.__init__/save/product/total/quotient |0/0;6/6;3/3;3/3;4/4|
| same | _phase; _affine; mechanisms |9/10;4/4;1/2|
| _capture_counts locals | multiply,add,divide; capture; cache; scratch |each2/2;4/4;2/2;4/4|
| systems_authority.py | _tensor; _texts; _toy_projection; _projection |6/6;2/2;3/3;5/5|
| same | expected_public,verify |each2/2|
| iv64_exact.py | _module_file,_source_identity,_guard_modules |each2/2|
| same | _authority_module,_entry_identity,run |each0/0|
| same | JSONFault.__init__,RequestFault.__init__ |each1/1|
| same | _pairs,_constant,_integer,_floating,read_json,failure,verify_request,main |each1/1|
| read_json locals | wrapped,invoke |each1/1, production parser hooks|

Independent new production classes are InputFault(Fault),IntegerGraph,JSONFault(Fault),RequestFault(Fault). Readonly Fault2/2,word1/1,rn1/2,bit_exact2/3 are exact generic54 declarations; SemanticFault3/3 is recognized for CLI rejection only. Reached readonly59 Graph constructor1/1,save4/4,op4/4,relu2/2,finish0/0; primitive3/3,scalar1/2,fraction1/1,negative1/1. Reached generic54 require2/3,finite2/2,binary641/2,word1/1,rn1/2,power_two1/1,nearest_even2/2,bit_exact2/3. Fraction Q/struct are standard-library arithmetic/storage mechanisms, not another project authority. Readonly59 PublicTrace constructor0/0,add6/6,snapshot0/0,_trace_calls2/2,_trace_number2/2,_trace_exact2/3,_entries1/1,_plain1/2,_frame6/6.

Independent explicit checks and named local hooks:

- systems_authority.py: _expect_error2/3,_expect_fault2/2,_subset2/2,_changed_word1/1,_leaves1/2,_at2/2,_replace3/3; check_primitives0/0,check_raw_guards0/0,check_hand_anchors1/1,check_whole_binding2/2,check_public_mutation3/3,check_baseline_first0/0,check_loader_contract2/2,check_loader_identity0/0,check_declaring_identity0/0,self_check1/1,check_public_contracts1/1,check_actual_packets1/1.
- check_primitives.unknown0/*; check_whole_binding.reverse_fields1/1; check_baseline_first.Untouchable.__deepcopy__1/1,callback1/1; check_loader_contract.restore/clear each0/0,event/specification each2/2,creation1/1,Loader.exec_module1/1; check_public_contracts.broken0/0,rejected_calls2/2,NoProjection.snapshot0/0. Check-only Impostor/ForeignInput inherit Fault2/2/InputFault3/3; Untouchable/Loader inherit object constructor0/0; NoProjection inherits PublicTrace constructor0/0.
- iv64_exact.py: check_cli_contract,check_loader_identity,check_declaring_identity,check_optimized each0/0. check_cli_contract.unknown1/1,forbidden0/*; ForeignDecoder.__init__0/0 positional plus arbitrary keyword hooks,decode1/1. Check-only ForeignSyntax/ForeignJSONFault/ForeignInputFault inherit JSONDecodeError3/3,JSONFault1/1,InputFault3/3. All named checks/methods/hooks start with the immediate synchronous guard. Anonymous lambdas and child-source loops do not add a named API or project module.

### Direct check graphs — declarations only, everything UNRUN

Canonical explicit argv --self-check -> iv64.source_self_check0 -> reference.source_self_check0 -> check_mechanism0,check_guards0,check_storage_and_public0,check_inspection0,check_public0,check_once_capture0,check_trace0. Then entry aggregate calls check_root0,check_parser0,check_faults0,check_cli0,check_loader0,check_loader_staging0,check_loader_rollback0. Public/inspection/root/trace checks reach _check_words2. No readonly old decoder self-check is called. Ordinary CLI default/JSON/stdin/derive/helper/inspection paths contain no checks.

Independent explicit main(['--self-check']) -> immediate -O refusal -> fixture read -> authority.self_check1 -> check_primitives0,check_raw_guards0,check_hand_anchors1,check_baseline_first0,check_public_contracts1,check_loader_identity0,check_declaring_identity0. Primitive/guard/hand/public checks use eager _expect_error/_expect_fault/_subset; baseline-first reaches whole2/mutation3. Loader checks use check_loader_contract2. Back in entry: check_cli_contract0,check_loader_identity0,check_declaring_identity0,check_optimized0. Ordinary request path is run0 -> main1 -> read_json1 -> verify_request1 -> _entry_identity0 -> authority.verify2 -> expected_public2 -> private independent capture -> projection -> readonly _trace_exact -> report. No ordinary branch calls a checker. check_actual_packets1 -> each required ACTUAL packet -> whole2 -> mutation3 is a separate explicit future campaign, never a generated self-check baseline. Direct factory lifecycle/timer/UI tests and later I harness belong to their respective owners.

### Manual inventory proof and limits

Analytical fixed frame sites contribute17, maps Hq, causal rows T and append/cache/scratch triples3D. Each toy row contributes4 a1 +2ReLU +4a2 +2checksum=12 frames; four preview rows give48 plus two complete frames=50. Helper17+50+Hq+T+3D=67+Hq+T+3D; root adds finish =>68+Hq+T+3D. Default78/79; D0default72/73; upper111/112, below512. Prior supplied history still consumes the collector's same512 limit and may leave partial history on failure.

Analytical fixed output aliases122, maps Hq, causal2T, each append triple38D. Preview row20 numeric outputs *4 plus two complete frames5 each=90. Helper aliases212+Hq+2T+38D; root adds finish31 =>243+Hq+2T+38D, plus primary31 =>root outputs274+Hq+2T+38D. Default296 helper aliases/327 root aliases/358 root outputs; D0default220/251/282; upper552/583/614. Frame cap is not a root key cap.

Analytical tensors contribute111+Hq+3T+34D cells; each toy has54*N+13, so both add242 =>353+Hq+3T+34D total cells. D>0 has11 analytical+22toy=33 tensors; D0 omits AppendRows =>32. Default432cells, D0default364, upper677. Largest tensor ScratchLedger[9,16]=144 cells; maximum dimension27, maximum rank4, all dimensions positive<=64 and each tensor<=4096 cells. All29 texts remain. Thus requested default inventory is79/33/432/358/29, upper112/33/677/614/29. Factory private storage54*N+8 cells gives62/170 in nine buffers, plus ordinary copies/objects; no physical heap claim.

Canonical original scalar operation capture109+Hq+17D follows42 fixed pre-loop planner operations,17 per append,19 after loop, plus48 toy capture records across four rows; default145, D0default111, upper249. Saved analytical detail frame records are17+Hq+T+3D, separate from those operation tuples. Independent original IntegerGraph56+15D plus80 toy primitive records yields maximum256 private semantic records. Added public integer capture94+2T+35D gives170 default/100 D0default/406 upper; plus80 toy records gives486 maximum. These are manually derived source records, not executed counts, timing units or hardware instruction counts. Selected arithmetic results are below2^22 and therefore exact below2^53.

### Precise remaining owner work and terminal STOP

No concrete bounded math/source blocker remains from this comparison; D-PUBLIC-1 is SOURCE-ADDRESSED by the actual saved gate and regression declarations. Actual independent/canonical/TS positive capture and full ordered mutation campaign, syntax/import/parser/certificate/rollback/-O execution and all runtime parity remain UNRUN. Parent owns full D2 registration/protocol/ledger review, I harness, H/G/J completion, timer/controller/lifecycle/UI/browser/offline gates and any resulting integration repairs. This F paper neither audits those whole files nor certifies their completion. Owner must use this review within the full IV64 source gate; no acceptance increment or IV65 application follows from this bounded result.

Only documentation/parts/p15/F_FINAL_MATH_REVIEW.md was written. No implementation/test/shared/fixture/source-certificate edits; no Git/goals/app messages/agents/spawn/resume/delegation/idlepolling; zero nested agents. No project execution/import/discovery/AST/parser/counter/numerical scratch/NumPy/Fraction/Decimal/reference/oracle/fixture generation/check/test/TS/type/build/install/server/browser/screenshots/a11y/offline/timing/benchmark/profile/training. All checks UNRUN; no milliseconds or benchmark observations; runtime0. Previous IV63/protected08/25/Books I–III received no writes from this packet; their repository integrity was not freshly Git-certified here.

**IMPLEMENTATION COMPLETE — UNVALIDATED — OWNER VALIDATION REQUIRED**

Completion applies ONLY to this bounded F independent math review. **STOP.**
