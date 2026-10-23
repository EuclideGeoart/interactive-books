# IV63 Role F final independent mathematical SOURCE review

2026-10-23. Exclusive write: this file. Baseline supplied by human: actual IV62 commit e47e764e847d9fae41f81de5eb76801ef9b4fb14; source 62/310/14, runtime 0. No Git inspection, project execution, imports, discovery programs, parsers, counters, numerical scratch, tests or validation performed. Zero spawning, delegation, nesting or task messaging. This bounded review cannot accept IV63 or authorize IV64.

## Independent FIRST — saved before implementation reads

This section is independently reasoned from the FULL signed E_OWNER_DERIVATION.md, including its signature, before reading ANY IV63 producer, canonical, authority, inventory or fixture. It selects the OWNER row-feature model, W[3,2], x[3], not the different historical Sagan default. Remaining evidence review is pending at this first save.

Raw order is bits, mode, clip, w00, w01, w10, w11, w20, w21, x0, x1, x2. Defaults are 2,0,2,-1,1/4,0,1/2,2,3/4,1,2,-1. All 12 descriptor inspections precede every finite guard; every finite guard precedes every domain guard; prefix validation is last. The two choices are VALUE, the other ten cells WORD, including signed zero.

Global default: Q=3, lower=-1, upper=2, span=3, scale=1, zero ratio=1, zero point=1. Scaled cells (-1,1/4,0,1/2,2,3/4) round (-1,0,0,0,2,1), giving codes (0,1,1,1,3,2), reconstructed rows [[-1,0],[0,0],[2,1]]. No clipping or saturation. Weight clipping error is zero. Quantization and total residuals (0,-1/4,0,-1/2,0,1/4) have SSE=3/8 and maxAbs=1/2. Original and clipped products by output are (-1,0,-2) and (1/4,1,-3/4); partials (-1,-1,-3) and (1/4,5/4,1/2). Reconstructed products (-1,0,-2) and (0,0,-1) give outputs (-3,-1), versus original (-3,1/2). Output quantization and total residuals (0,-3/2) have SSE=9/4, maxAbs=3/2.

Per-output default: first column scale=1,zp=1; second column includes zero, span=3/4,scale=1/4,zp=0. Codes by row are [[0,1],[1,2],[3,3]] and reconstruct all numeric original weights. All six error families are numerically zero. This establishes no general WORD identity assertion for edited -0 cells.

RNE acts on an already stored binary64 quotient, BEFORE adding the integer zero point. For +/-1/2 the even answer is canonical +0; -3/2 -> -2, -5/2 -> -2, 3/2 -> 2, 5/2 -> 2. With zp=1, RNE(1/2)+1=1 but RNE(1/2+1)=2. Adding zp first changes the model.

At clip=3/4, default Wc=[[-3/4,1/4],[0,1/2],[3/4,3/4]], global scale=1/2,zp=2. Rounded scaled cells (-2,0,0,1,2,2) yield candidates (0,2,2,3,4,4), codes (0,2,2,3,3,3), Wr=[[-1,0],[0,1/2],[1/2,1/2]]. Only original w00,w20 clip; w20,w21 saturate, so these flags differ. Weight clipping residuals (1/4,0,0,0,-5/4,0): SSE=13/8,maxAbs=5/4. Quantization residuals (-1/4,-1/4,0,0,-1/4,-1/4): SSE=1/4,maxAbs=1/4. Total residuals (0,-1/4,0,0,-3/2,-1/4): SSE=19/8,maxAbs=3/2. Outputs original (-3,1/2), clipped (-3/2,1/2), reconstructed (-3/2,1/2). Output clipping and total SSE=9/4,maxAbs=3/2; quantization SSE=0. Component SSEs do not add to total SSE.

All-zero group: span==0 explicitly selects scale=1,zp=0,codes=0,Wr=+0. Preserve actual clipped/fit evidence (lower may be -0; upper +0). No quotient, RNE or arithmetic dequantization occurred; branch-specific tensors must be absent with reasons, not invented zeros. Mixed case col0=(-3/2,0,3/2),col1=all zero, per-output,bits=2: col0 scale=1,zp=2,codes=(0,2,3),Wr=(-2,0,1), final candidate 4 saturates. Col1 takes the explicit zero policy independently. With x=(1,1,1), original output0=0,reconstructed output0=-1; dequantized -2 lies outside the calibration fit.

Small scale: let m=2^-1074, positive minimum subnormal. A group of zero and m has span=m>0; RN(m/3)=0, hence UNAVAILABLE before dividing by scale. It must not become the all-zero policy. No epsilon repair is permitted. Raw/domain validation still covers every cell and prefix ordering remains intact.

Stored quotient boundary: middle weight a=1-2^-53, other nonzero weight 2, zero-inclusive global fit, Q=3. Stored s=D/2^53 with D=6004799503160661,3D=2^54-1. Exact a/s=3/2-1/(2D), less than half a binary64 ulp below 3/2, so RN(a/s)=3/2, then RNE=2. Dividing by ideal exact 2/3 instead would put a below 3/2 and choose 1. Reconstructed middle=2s and direct difference from a is (D+1)/2^54. Independent authority must simulate scale RN and quotient RN separately.

Cancellation: W=[[-1,-1/2],[1/2,1/4],[2,1]],x=(1,2,-1),bits=2,clip>=2. Original y=(-2,-1). Global Wr=[[-1,0],[0,0],[2,1]], weight SSE=9/16,yhat=(-3,-1),output SSE=1. Per-output Wr=[[-1,-1/2],[0,0],[2,1]],weight SSE=5/16,yhat=(-3,-3/2),output SSE=5/4. Better weight SSE can worsen this output because signed errors cancel differently.

Squared underflow: W=[[-1,t],[0,0],[2,0]],t=2^-600,x=(1,0,0),global bits=2,clip=2. Scale=1,zp=1; t rounds to code1 and reconstructs +0. Weight and output total/quantization residual -t is nonzero, absolute t is retained, but RN(t*t)=RN(2^-1200)=+0. SSE can be zero while maxAbs=t and square-underflow flag=1. This is neither exact agreement nor an all-zero calibration group.

There are THREE independent complete affine paths: original, clipped, reconstructed. Each visits output0 then output1, input0,1,2, including zero products, and starts each sum at literal +0. There are SIX directly computed difference/reduction families: three weight and three output; total residual is a fresh subtraction. Every float operand, product, partial and copied zero is WORD; structural integers/flags/counts are VALUE. SSE and maxAbs have squared/original units respectively; no sqrt, native elementary call, FMA, BLAS or tolerance is authorized. Native calls must be zero on every successful/fault path. Counts and fault prefixes will be manually audited from actual source, never obtained by executing a counter.

## Actual-source review checkpoint

Pending at FIRST save: complete source binding, current owner adoption, canonical/authority closures, callback/storage ordering, cache transactions, explicit check graph, optimization guards, literal fixtures and fault prefixes. No historical FIRST-pending claim is a conclusion about the current final sources. All checks UNRUN.

## Early actual-source blocker F-IDENTITY-1 — foreign Fault subtype captured internally

OPEN at this save. Exact source: oracle/p15/quantization_authority.py:920–947, especially except Fault at line941 and code-only admission at942. The entry E-CLI-1 repair does not reach this earlier conversion.

Manual path, NOT an executed probe: an injected mechanisms/1 (or _evaluate/3) raises a saved exception object whose class is a foreign subclass of the actual authority Fault, code INVALID_INPUT, message `foreign`. With valid DEFAULT_STATE, _expected_public -> _evaluate -> mechanisms raises that object; the internal catch accepts its code and constructs ordered {status:'unavailable',code:'INVALID_INPUT',reason:'foreign'}. verify(DEFAULT_STATE, that exact three-field record) then compares equal and returns verified-expected-fault. The foreign exception never reaches run's exact-class guard and its identity is lost. The same issue can affect a captured-helper envelope. This contradicts the signed unknown-programmer/resource/class identity escape policy; it is distinct from numeric correctness.

The minimum owner repair is an internal exact known-class AND known-code gate, retaining the deliberately owned StoppedQuantization class for the real scale-underflow branch along with actual generic Fault/SemanticFault, while rethrowing foreign subclasses unchanged. Any authored regression must have immediate synchronous -O refusal and remain UNRUN. Role F edits no implementation or tests. Parent E-CLI-1 parser/catch repair was reread as saved source and is separately source-resolved; no runtime result is claimed.

## FINAL disposition — supersedes the earlier pending/open checkpoints

**SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED.** This status applies ONLY to this bounded mathematical/numerical source review. No remaining concrete source blocker was found in the inspected scope after the parent repairs below. It is not chapter acceptance, runtime agreement, a successful import, a passing check or permission for IV64.

F-IDENTITY-1 is SOURCE-RESOLVED after bounded reread of the parent's actual saved oracle/p15/quantization_authority.py:920–999. The internal catch at941–947 now requires exact type in (Fault, actual _SUPPORT._GENERIC.SemanticFault, owned StoppedQuantization) AND one of INVALID_INPUT, NONFINITE, UNAVAILABLE, UNSUPPORTED_SIZE. A foreign subclass takes bare raise before public record construction. check_protocol's new local ForeignFault has no own methods; guarded foreign(value)/1 raises the saved marker. Its root and evaluate-helper paths require the SAME marker to escape before record comparison, restoring mechanisms in finally. These statements supersede the earlier OPEN entry; the regression is authored source, UNRUN.

Parent E-CLI-1 is also SOURCE-RESOLVED after reread of the actual saved oracle/p15/iv63_exact.py:110–166 and272–314, and the final E_MATH_REVIEW appendices. The USED parser is the captured bound JSONDecoder.decode in _JSON_DECODE, constructed with _pairs/_integer/_floating/_constant; _JSON_PARSE_CODES retains actual decode/raw_decode code objects. strict_json catches exact JSONDecodeError only when its terminal raising frame has one of those captured code identities, then raises owned JSONFault. Foreign JSONDecodeError/ValueError/resources/interruption propagate. Local numeric/duplicate hooks already raise JSONFault directly. run's catch permits exact JSONFault, or exact actual generic Fault/SemanticFault with INVALID_INPUT, NONFINITE, UNAVAILABLE, UNSUPPORTED_SIZE, INVALID_WITNESS. Unknown subclasses/codes bare-reraise. _authority runs outside that query catch; self-check/fixture work also stays outside. New check_json_boundary.injected(text)/1 immediately refuses -O, preserves the four supplied foreign identities, and restores the bound decoder in finally. No new ordinary callable or aggregate/terminal edge was introduced by either repair. All checks UNRUN.

Read as text: FULL Book AGENTS, master execution assignment, subagent template, signed dispatch p15e, signed E_OWNER_DERIVATION INCLUDING SIGNATURE, full E_OWNER_PREPARATION and CLOSED E_FIRST_PREPARATION; actual E_OWNER_ADOPTION and final A inventory E_AUTHOR_NOTES; FULL current quantization.ts/iv63.ts, canonical quantization_reference.py/iv63.py, authority quantization_authority.py/iv63_exact.py, fixtures/p15/iv63.json; FULL final B2 E_PYTHON_NOTES and D2 E_MATH_REVIEW including both saved repair appendices. Relevant actual readonly support was inspected at the invoked generic declarations: TS decoderTrace, finite/tensor/snapshot, canonical generic59 freeze/prefix/trace/storage, independent generic59 Graph/primitive/trace and generic54 RN/WORD/comparator. Actual import declarations establish the TS transitive closure. Current and dossier IV59/IV63 curriculum records, p15 curriculum review/ownership, VIII.1 prerequisite identity, and current/dossier numerical and evidence contracts were read. Their historical implementation/freeze rules do not override the human hold or the signed p15e.

Curricular identity agrees: IV-63, Quantization and Numerical Approximation, quantization-and-numerical-approximation; prerequisites IV-59 and Book II VIII.1 Floating-point representation. Objective is quantizing small weights and measuring reconstructed output error. This review did not probe prerequisite URLs or audit the active C2 MDX/teaching lane, UI, graders, registry or later J scope.

## Actual mathematics and complete adopted public binding

TS quantization.ts:27–49 captures every descriptor before finite checks, and all finite checks before raw-order domains. Reflect.ownKeys includes nonenumerable keys and symbols in exact-field admission; descriptor values, not getters or later raw rereads, supply the captures. Prefix syntax is checked only after the state. Python uses exact built-in dict/owned frozen-dict data as its declared flat-data analogue, rejects bool/custom subclasses, and bounds huge ints before conversion. Independent raw_state accepts plain dict, not an arbitrary Mapping. No zero/inactive group skips raw x or W validation. Python does not establish JS proxy/accessor/prototype behavior; that remains an owner execution obligation.

RNE finite-before-domain, [-512,512], exact represented-half decisions, negative parity and canonical integer zero agree across all three mathematical sources. Positive scale bounds the internal stored ratios by510 from the signed zero-inclusive-fit proof. TS/canonical floor-fraction decisions agree with independent exact-rational RNE of the already RN-stored quotient; the authority does not RNE the unrounded quotient. Q, candidate, code and centered operations remain small exact integers. The FIRST anchors are consistent with the actual loops and nine literal fixture success cases, including the stored quotient boundary, clip3/4, mixed zero/saturation and cancellation cases. No ideal half-step guarantee or empirical quality claim is inferred.

For squared underflow, the actual literal fixture uses a second valid hand anchor in addition to this review's FIRST t=2^-600 example: m=2^-1074, W rows (0,0),(m,0),(6m,0), x=(0,1,0), global Q3. Span6m, stored scale2m, middle quotient1/2 -> code0, final quotient3 -> code3 and final reconstruction6m. Only middle residual -m survives; its square rounds+0. Weight/output total SSE=0, maxAbs=m and underflow flags1. JSON spellings 5e-324,1e-323,3e-323 encode m,2m,6m respectively under binary64 parsing; they are stored-input spellings, not exact-decimal arithmetic gold. All nine fixture cases and four fault cases were read as literal data; no generator/reference was invoked.

Three independent affine paths have eighteen products and eighteen additions in total, all zero products included, output feature before input feature, each starting literal +0. Six direct error families have24 independent subtractions,24 squares,24 SSE additions and24 max folds. Total residuals are fresh subtractions, and total SSE is not a component-SSE sum. Clip3/4 explicitly demonstrates nonzero weight quantization error with zero output quantization error. Cancellation disproves a general per-channel output-improvement claim. Float underflow, negative zero and integer choice zero are separate phenomena.

Successful envelopes and order are exactly:

- quantizationState: detached raw12. DEFAULT_IV63: frozen raw12 in declared order. roundTiesToEven: integer VALUE. quantizationTrace: the EXACT decoderTrace callable alias, no wrapper.
- evaluateQuantization: state,output,tensors,texts. Output is the SAME saved reconstructed_Y TensorRecord at tensors[-37], selected AFTER the snapshot that independently detaches repeated objects. Canonical selects from saved tensors too; independent projection retains that object before the36 error tensors. Serialized copies of output and its tensor-list occurrence are each bound.
- deriveIV63: status,outputs,steps,tensors,texts, status defined. Known root failure: status,code,reason, status unavailable, no partial success payload.
- Frame: id,label,equation,explanation,inputs,outputs. Tensor: id,shape,axes,dtype,values,provenance,precision. Float64/precision8 and int32/precision0 are metadata for ordinary dense arrays; no packed b-bit buffer or empty native tensor exists.

Frame order/key binding (p is supplied prefix, gp=p_gN):

| Frame family | Ordered inputs | Ordered outputs |
| --- | --- | --- |
| p_inputs | raw12 | Q,groups |
| p_clip_cell, cell0..5 | cell,original,clip | clipped,clippedFlag |
| gp_fit_cell, declared members | group,cell,previousLower,previousUpper,clipped | lower,upper |
| gp_span | group,lower,upper | span,zeroGroup |
| gp_zero_policy, zero only | group,lower,upper,span | scale,zeroPoint |
| gp_scale, nonzero only | group,span,Q | scale |
| gp_zero_point, positive scale only | group,lower,scale,Q | negativeLower,zeroRatio,roundedZero,zeroPoint |
| gp_policy_cell, zero only | group,cell,clipped | code,reconstructed,saturated,lowEndpoint,highEndpoint,zeroPointCode |
| gp_quantize_cell, nonzero only | group,cell,clipped,scale,zeroPoint,Q | scaled,rounded,candidate,code,centered,reconstructed,saturated,lowEndpoint,highEndpoint,zeroPointCode |
| gp_counts | group,cells | clipped,saturated,lowEndpoint,highEndpoint,zeroPointCode |
| p_counts | cells,groups | same five counts |
| p_path_i_j | inputFeature,outputFeature,x,weight,previous | product,partial |
| p_space_family_cell | cell,reference,actual,previousSSE,previousMaxAbs | difference,square,absolute,squaredUnderflow,sse,maxAbs |
| finish, root only | bits,mode,groups,codeMax | primary16 below |

Members are [0,1,2,3,4,5] globally, or [0,2,4] then [1,3,5] per output. Paths are original,clipped,reconstructed; j0 then1 and i0,1,2. Error blocks are weight_clipping,weight_quantization,weight_total,output_clipping,output_quantization,output_total, with increasing cell index. All frame IDs/labels/equations/explanations and ordered operands were compared as literal source against the adopted A inventory and both projections; no parser generated that comparison.

Tensor order/shapes/axes, with I denoting int32/0 and all others float64/8:

| Block | Ordered suffixes and shapes/axes |
| --- | --- |
| Initial six | Raw[12]/RawField; X[3]/InputFeature; WOriginal,WClipped,I ClipFlags,I CellGroups each[3,2]/InputFeature,OutputFeature |
| Each group with N members | I Members[N]/GroupCell; FitOperands[N+1]/FitOperand; FitPartials[N,2]/GroupCell,FitBound; Calibration[4]/CalibrationField; I ZeroGroup[1],I ZeroPoint[1]/Scalar; optional extras below; I Counts[5]/CountField |
| Nonzero group extras | ZeroPointOperands[2]/ZeroPointOperand; I RoundedZero[1]/Scalar; Scaled[N]/GroupCell; I IntegerStages[N,4]/GroupCell,IntegerStage |
| Whole tensor | I Codes[3,2]; WReconstructed[3,2]; I CodeFlags[3,2,4]/InputFeature,OutputFeature,CodeDecision; I Counts[5]/CountField |
| Each affine path | Products,Partials[3,2]/InputFeature,OutputFeature; Y[2]/OutputFeature |
| Each error block | Difference,Squares,Absolute,I SquaredUnderflow in weight[3,2]/InputFeature,OutputFeature or output[2]/OutputFeature; ReductionPartials[L,2]/ErrorCell,ReductionField; Summary[2]/ReductionField, L6 or2 |

Zero groups omit EXACTLY ZeroPointOperands,RoundedZero,Scaled,IntegerStages. Each omitted ID has its exact saved reason, in group/suffix order; no fake arithmetic or zero-length tensor fills the gap. A mixed group record omits only its zero group's extras. Fit operands retain the actual +0 seed and clipped words. Actual provenance strings, dtype/precision, axes/case, order and all copies bind through the complete expected record.

Helper20 text keys in order: rawFields,weightFields,modeNames,fitBoundFields,calibrationFields,zeroPointOperandFields,integerStageFields,codeDecisionFields,countFields,affinePaths,errorFamilies,reductionFields,groupPolicies,uncomputed,rawPolicy,roundingPolicy,zeroPolicy,arithmeticPolicy,errorPolicy,limitsPolicy. Root appends tracePolicy,summaryPolicy,validationPolicy. Policy and omission prose matches actual source templates. Root primary16 order: bits,mode,inputFeatures,outputFeatures,groups,codeMax,clipped,saturated,lowEndpoint,highEndpoint,zeroPointCode,expCalls,sqrtCalls,nativeElementaryCalls,frames,tensorCount. Then EVERY frame output, including finish copies, is appended as frameId_key in traversal order; collision refuses overwrite. No input-only operand becomes an alias.

WORD roles cover all ten nonchoice raw fields and every copy; every floating fit bound/seed/span/scale/unary/quotient/reconstruction; all x/W products/partials/Y; each error reference/actual/difference/square/abs/SSE/max/seed and aliases, even integer-looking values. VALUE roles cover bits/mode, dimensions/groups/member/cell indices, Q, floor/RNE/zp/candidate/code/centered, all flags/counts, every int32 cell and primary16/finish copies. Raw is mixed despite float64 dtype: first2 VALUE, remaining10 WORD. Expected schema determines role; supplied numeric type does not.

Lower min(+0,-0) can be -0; upper max(+0,-0) is +0. Unary -lower and scaled division can preserve -0; integer RNE zero is canonical+0. Zero-policy scale1/reconstructed+0 remain floating WORDs. abs legitimately yields+0. No blanket zero-sign normalization appears. External quantizationTrace uses readonly59 _trace_calls/_trace_exact ONLY for declared trace integer-spelling normalization; root/evaluator retain strict bit_exact expected roles. Complete trace numeric key ordering and ordinary-object __proto__ alias omission are inherited, not approximated by a second trace engine.

Independent verify/2 builds the entire expected record and compares it BEFORE report values. Recognized helper names require exact keysets, not selector insertion order; missing/extra/unknown selectors fall through to raw-root guards. Successful evaluate witness is exactly result,trace (trace outputs,steps); state/RNE faults use error only; evaluate/trace faults use error,trace with the complete actual stopped collector. No optional/empty-prefix alternative or native brand bypass exists. Reports bind exactly root7, expected-root-fault4, helper4, captured-helper-fault4, rejection4 as owner adopted. No generated numerical producer baseline is supplied as positive public verification evidence.

## Source-derived count graph and actual fault cutoffs

G=groups, H=nonzero groups, M=cells in nonzero groups. Global M=6H; per-output M=3H. Manual expansion only:

- Helper frames62+3G+H; root63+3G+H. Base62=input1+clip6+fit6+cell6+whole-count1+affine18+error24. Each group adds span,scale-or-policy,count; each nonzero group adds zero_point.
- Tensors55+7G+4H: base initial6+whole4+affine9+error36, seven common per group, four extras per nonzero group.
- Tensor cells302+12G+3H+5M. Initial39+common-group24+whole41+affine42+errors156=302; variable group metadata12G and arithmetic extras3H+5M.
- Helper aliases247+9G+3H+4M. Root outputs add16 primaries+16 finish aliases:279+9G+3H+4M.
- Helper/root texts20/23, omissions4(G-H); RNE calls H+M, floating divisions2H+M, multiplications42+M. Native elementary calls0 on every path, not merely default.

| Complete success, fresh collector | G,H,M | Helper/root frames | Tensors | Tensor cells | Helper aliases/root outputs | Root texts |
| --- | --- | --- | --- | --- | --- | --- |
| Default/global nonzero | 1,1,6 | 66/67 | 66 | 347 | 283/315 | 23 |
| Global zero | 1,0,0 | 65/66 | 62 | 314 | 256/288 | 23 |
| Per-output both nonzero | 2,2,6 | 70/71 | 77 | 362 | 295/327 | 23 |
| Per-output mixed | 2,1,3 | 69/70 | 73 | 344 | 280/312 | 23 |
| Per-output both zero | 2,0,0 | 68/69 | 69 | 326 | 265/297 | 23 |

Independent private ledger has181+G+5H+6M operations: negative-clip1+clip12+fit12=25, spansG, five per nonzero zero-point/scale graph, six per nonzero cell, affine36, errors120. Thus223/182/229/206/183 in table order. Canonical's saved private operations map one-for-one to helper frames after final binding, not the earlier historical FIRST private-count formula. No actual counter was run.

Every scale fault begins p_inputs and p_clip_0..5:7 frames,14 aliases. Failing-group fit/span/scale gives6*2+2+1=15 aliases globally,3*2+2+1=9 per output. Complete first nonzero group gives10 frames/48 aliases; complete first zero group9/33. Therefore:

| Actual known scale fault | Complete helper prefix frames/aliases | Ending tail |
| --- | --- | --- |
| Global group0 | 15/29 | fit0..5,span,scale |
| Per-output group0 | 12/23 | fit0,2,4,span,scale |
| Group1 after complete nonzero group0 | 22/71 | group0 fully ends counts; group1 fit1,3,5,span,scale |
| Group1 after complete zero group0 | 21/56 | group0 policy/counts; group1 fit1,3,5,span,scale |

Final frame has inputs group,span,Q and outputs scale:+0. The scale0 frame exists BEFORE the typed throw. No failing zero_point/cell/count, whole-count, affine/error/finish or successful helper4 follows. Root is only unavailable3. Exact reason: `A nonzero calibration span produced a zero scale; choose a larger span or fewer bits.` No NumPy storage/Y or later arithmetic is fabricated on this path.

## Actual callback/storage order, production-O and cache closure

Canonical success: all raw/prefix guards -> private clipping/calibration/quantization -> three scalar affine paths -> generic59 _storage(reconstructedY,1,2) -> consume stored[0,0,0] and stored[0,0,1] as ordinary floats -> all six error families -> frozen private record -> complete saved frame projection -> complete saved helper/tensor/text projection -> flush supplied trace.add callbacks -> return saved helper. The actual public Y and output-error operands consume indexed storage. NumPy is neither a contraction nor decorative check-only storage. The projections copy saved floats; structural layout arithmetic is not floating replay.

TS interleaves collector calls with arithmetic. Canonical explicitly flushes after complete capture/storage/projection. Thus a trusted callback can abort canonical flushing after private work has finished, or mutate its original input without altering saved state. This intentional timing distinction is disclosed; custom callback side effects are not asserted identical to TS interleaving. On the sole internally owned scale fault canonical checks exact NumericalFault AND capture.fault object identity, projects the retained prefix, flushes it, then bare-rethrows the SAME object. An unknown callback exception can abort that flush and escape unchanged. Independent StoppedQuantization retains its exact evidence, projects the same cutoff and rethrows; the repaired internal class gate preserves foreign errors.

All ordinary loaders, require guards, state/RNE primitives, arithmetic, projections, JSON, derive/run/verify remain active under -O. EVERY own explicit check/aggregate/named hook starts synchronous if-not-__debug__ RuntimeError before assertions, traversal, captured-cell access, copying or mutation. _number_cells/_nodes return eager lists, not deferred generators. No checks run at import/default/query. No old59/54 task or check is used as IV63 proof. The authored subprocess -O source is reachable only through explicit check_optimized_production; it was not launched.

Project closures:

- TS static runtime module closure8: model/iv63.ts -> model/quantization.ts -> model/decoder.ts; platform/numerics.ts, platform/trace.ts; readonly p06/model/heads.ts, p07/model/components.ts,p07/model/ffn.ts via decoder imports. Only decoderTrace is called from that decoder module. TextResult/TensorRecord/DecoderTrace are erased type imports. Mathematical calls are fresh trace, state/RNE/scalar loops, affine/errors, finite/tensor/snapshot, not decoder/attention/FFN tasks.
- Canonical project closure3: code/python/p15/iv63.py -> quantization_reference.py -> readonly decoder_reference.py. NumPy is a third-party support dependency; only generic fault/freeze/prefix/trace/indexed storage is invoked. Stdlib ordinary imports: importlib.util,math,pathlib,sys,types,json; checks additionally struct,contextlib,io.
- Independent project closure4: oracle/p15/iv63_exact.py -> quantization_authority.py -> readonly decoder_authority.py -> readonly oracle/p13/generalization_authority.py. Fixture/prose are not modules. Generic Graph/RN/primitive/trace/comparison only; no old task, NumPy, exp/sqrt/native admission. Stdlib fractions,pathlib,types,importlib.util,sys,json,struct plus check-only copy/subprocess. Readonly59 also imports _pydecimal/isqrt for unused definitions; IV63 invokes neither.

No mathematical-result cache, memoized native provider, fixture gold cache or stored successful public baseline exists. TS owns fresh per-call arrays/trace bookkeeping. Python custom module caches are separate from numerical authority:

- Canonical keys _book_iv63_quantization,_book_iv63_generic59. Six-element certificates retain actual module/path, function object AND __code__/resolved co_filename, dependency cache identities, exact aliases and spec object/origin. Support also retains actual NumPy cache/alias; helper covers own declared functions, _Capture methods, actual support/class/default/field/count/scale-fault objects. Actual generic trace/frozen/fault methods are certified. Reuse rechecks the support dependency, not only a completed flag.
- Independent keys book_iv_oracle_p13_generalization_authority,book_iv_oracle_p15_decoder_authority,book_iv_oracle_p15_quantization_authority. Entry validates ALL incumbents first by exact ModuleType/resolved file/spec origin and dependency object identity (_GENERIC/_SUPPORT); helper validates first2. This is actual path/module/dependency identity, not the canonical function-code certificate policy.
- Both new loader families inspect membership before spec, after spec and immediately after module creation BEFORE staging. Existing None is an incumbent. Owned stage lists are unwound in reverse on BaseException, deleting only keys still containing the exact staged object. Preexisting support, replacements, None and deletions survive. Unknown exception identity is rethrown; readonly loaders are unchanged. This is an ownership guard, not a claim of protection against arbitrary hostile interpreter mutation.

Both strict JSON boundaries reject nested duplicates/nonfinite values, preserve -0 and bound local integer tokens at309 digits without global settings. Canonical parses all numeric tokens to finite float (integer admission before conversion); authority retains integer tokens except -0 and caps floating numeric digits too. Canonical run/0 selects noargs default, one full JSON replacement, '-' stdin or explicit --self-check; misuse2, known unavailable3 JSON0, unknown identity escapes. Authority run/0 ONLY --verify one ordered state,record JSON or '-', or explicit --self-check; misuse2, successful bound report0, known rejection4/exit1. The two tools intentionally have different producer/verifier responsibilities.

## Full declaring-function and arity inventory from literal final source

Arity is declared positional parameters; methods exclude receiver. Defaults are stated. No introspection, AST, bytecode walk or counter supplied this inventory. Aliases and classes without own methods are named separately.

| Declaring source/scope | Actual own declarations |
| --- | --- |
| quantization.ts | invalid/1; roundTiesToEven/1; quantizationState/1; integers/5; affine/5; errors/6; evaluateQuantization/3 |
| iv63.ts | deriveIV63/1. DEFAULT_IV63 constant; quantizationTrace/0 is exact imported decoderTrace alias, no new declaration. No new TS class; two type-only interfaces |
| quantization_reference.py ordinary | _module_identity/2; _load_support/0; _finite/2; quantization_state/1; _round_details/1; round_ties_to_even/1; _minimum/2; _maximum/2; _affine/4; _error_family/4; _capture_quantization/3 (2 required,capture=None); evaluate_quantization/3; _project_frames/2; _flush/2; _tensor/6 (5 required,dtype default); _project_success/2 |
| _Capture | __init__/0; add/3 |
| quantization_reference.py explicit checks | check_mechanism/0; check_guards/0; check_public/0; check_trace/0; check_capture_storage_callbacks/0; check_fault_prefixes/0 |
| check_trace locals | UnknownItems.items/0 |
| check_capture_storage_callbacks locals | storage/3; errors/4; project/2; Observer.add/6; FailingObserver.add/6 |
| check_fault_prefixes locals | capture/3 (2 required,private=None); no_storage/3; FailingObserver.add/6 |
| iv63.py ordinary | _load_reference/0; _integer/1; _real/1; _constant/1; _object/1; strict_json/1; _fault_record/1; derive_iv63/1; run/0 |
| iv63.py explicit checks | check_parser/0; check_cli/0; check_loader/0; check_loader_support/0; check_root/0; source_self_check/0 |
| check_parser locals | injected/1 |
| check_cli locals | producer/1; foreign/1 |
| check_loader locals | appearing_spec/2; appearing_module/1; failing_spec/2; FailingLoader.create_module/1,exec_module/1 |
| check_loader_support locals | foreign_method/4 (ordinary hook including explicit self; bound call3); appearing_spec/2; appearing_module/1 |
| quantization_authority.py ordinary | _identity/2; _support_module/0; finite_number/2; scalar/2 (path default); fraction/1; raw_state/1; round_ties_to_even/1; affine/4; error_family/4; mechanisms/1; verify/2; _decisions/2; _counts/2; _texts/2; _projection/3; _root_projection/2; _evaluate/3; _expected_public/1 |
| QuantizationGraph | __init__/0; minimum/3; negate/2; absolute/2; integer_round/2. Inherited invoked save/4,op/4,maximum/3,finish/0; native/3 NEVER invoked |
| StoppedQuantization | __init__/1, saves evidence |
| quantization_authority.py check-only declarations | _at/2; _replace/3; _number_cells/2 (path default); different_finite_word/1; _assert_rejected/2; check_public_mutation/3; check_whole_binding/2; _expect_fault/3 (reason default); _expect_numeric/3; check_hand_anchors/1; check_rounding/1; check_stored_scale_boundary/0; check_zero_and_roles/0; check_raw_guards/0; check_loader_identity/0; self_check/1; _nodes/2 (path default); check_protocol/0; check_complete_prefixes/1; check_projection_inventory/1; check_collector_identity/1; check_cache_stages/3 |
| authority check locals | check_hand_anchors.invoke_case/0; check_rounding.invoke_rounding/0; check_raw_guards.finite_before_domain/0,bad_shape/0; check_loader_identity.forbidden_stage/2,probe_spec/2,ProbeLoader.create_module/1,exec_module/1; check_protocol.foreign/1; check_collector_identity.Collector.add/6; check_cache_stages.disturb/0,probe_spec/2,ProbeLoader.create_module/1,exec_module/1 |
| iv63_exact.py ordinary | JSONFault.__init__/1; _identity/2; _authority/0; _pairs/1; _integer/1; _floating/1; _constant/1; strict_json/1; run/0 |
| iv63_exact.py check-only | check_json_boundary/0; check_loader_identity/0; check_optimized_production/0 |
| exact-entry check locals | check_json_boundary.injected/1; check_loader_identity.forbidden_stage/2,probe_spec/2,ProbeLoader.create_module/1,exec_module/1 |

_JsonInputError has no own methods. Authority's local UnknownLoad/UnknownCollector/UnknownStage/ForeignFault and entry UnknownLoad have no own methods. NumericalFault/_freeze/quantization_trace and exposed entry math functions are identical imported objects, not redeclarations. Authority aliases Fault/2,require/3,rn/2,word/1,bit_exact/3,_tensor/6 retain readonly declarations/defaults. Invoked readonly trace declarations: canonical decoder_trace/0,_numeric/2,_trace_entries/1,_storage/3,_prefix/1,_freeze/1 and _PublicTrace.__init__/0,__setattr__/2,__delattr__/1,add/6; independent PublicTrace.__init__/0,add/6,snapshot/0,_trace_calls/2,_trace_exact/3,_captured/2,_entries/1,_plain/2,_frame/6,_trace_number/2; scalar/2,fraction/1,negative/1,primitive/3 and generic54 finite/2,binary64/2,power_two/1,nearest_even/2,rn/2,word/1,bit_exact/3,require/3. TS snapshot declares2 parameters (ancestors default); finite/2,tensor/5,NumericalFault constructor/2,decoderTrace/0,collector.add/6 are the invoked house declarations.

Own production comprehensions/generator-expression sites are bounded copying/addressing/certificate assembly, not hidden check entry points: canonical certificates; raw/final-state comprehensions; W/x/indexed Y copies; saved frame output and tensor/group/fit/stage/flag/reduction projections; entry tensor index; independent raw-state/member copies, graph evidence/projection arrays, root count lookup. Check expression sites live inside already guarded enclosing checks. Exact code retention in canonical certificates retains nested code constants too; compiler comprehension lowering varies by Python version, and no compiler output or code-object enumeration is claimed. No new generator-function check, lambda check hook or deferred callable factory was found. Readonly generic lambda sorting and generic declaration imports are not new IV63 checks.

## Actual direct check graph; every node remains UNRUN

Canonical source_self_check/0 has exactly these ordered direct targets:

1. helper.check_mechanism -> scalar graph/RNE/three affines/six errors/consumed storage; default,channel,negative ties,zero/mixed,saturation,clipping,cancellation,stored quotient,scale0,residual-square0 anchors.
2. helper.check_guards -> all raw/RNE guards, huge ints, finite-before-domain/domain-before-prefix, every raw field, invalid prefix before observer access.
3. helper.check_public -> five complete helper branch sizes/order, output object identity, omissions, metadata, aliases, immutable/detached state and signed-zero copies.
4. helper.check_trace -> exact alias, generic numeric-key ordering, snapshots, ID/finite/cap precedence,__proto__, unknown mapping exception identity.
5. helper.check_capture_storage_callbacks -> storage/errors/project/Observer hooks; indexed-Y words become output error operands, six errors/projection precede callbacks, mutation isolation and unknown callback/resource/interrupt escape.
6. helper.check_fault_prefixes -> saved capture/no-storage/FailingObserver hooks;15/29,12/23,22/71,21/56, final scale+0, original owned fault identity and aborting foreign callback.
7. entry.check_root -> five complete root sizes, primary16/finish/alias order, native0, manual default summaries and unavailable3.
8. entry.check_parser -> local309,finite,duplicates,-0,actual syntax and guarded injected foreign parser identities.
9. entry.check_cli -> guarded plumbing producer/foreign hooks for argv/stdin/status and identity, then actual default/JSON/stdin/fault producer paths after restoration.
10. entry.check_loader -> guarded spec/create/failure-loader hooks, incumbents/dependency replacement, ownership-scoped cleanup across None/replaced/deleted/preexisting and foreign BaseException identities.
11. entry.check_loader_support -> class/function-code/file/dependency identity, guarded support spec/create races, cold actual helper/support load and restoration.

No canonical target calls a sibling explicit check. No imported generic task checker is an edge. Temporary hooks delegate only to saved production functions or deliberately raise their supplied exception.

Independent entry run --self-check: immediate branch -O refusal -> authority load + strict fixture read -> entry.check_json_boundary -> entry.check_loader_identity -> authority.check_cache_stages(entry _authority,three keys/paths) -> entry.check_optimized_production -> authority.self_check(fixture). Helper self_check ordered direct targets:

1. check_hand_anchors -> nine literal success mechanisms/_at/_expect_numeric and four fault mechanisms/_expect_fault/invoke_case.
2. check_rounding -> stored-value RNE,invalid invoke_rounding/_expect_fault.
3. check_stored_scale_boundary -> exact D/stored-scale/pre-RN quotient,stored1.5/code2,direct residual.
4. check_zero_and_roles -> modes/bits,all W/clipped/x signs,zero omissions,signed quotient/fraction,distinct finite-word changes,WORD versus VALUE0.
5. check_raw_guards -> finite-first,huge ints,zero weights still validating x,shape/missing/extra.
6. check_protocol -> literal RNE/state/trace/report/selector cases; saved guarded foreign/1 root/helper identity regression AFTER parent repair, restoring in finally.
7. check_complete_prefixes -> all four stopped graphs,exact complete ordered IDs/aliases/scale WORD/no later path,complete captured fault envelopes.
8. check_projection_inventory -> independent evidence projection,formula sizes,four omissions/output identity/root shape. This invariant check is not a generated positive public verification baseline.
9. check_collector_identity -> default and four stopped states via _evaluate with guarded failing Collector.add; same supplied BaseException escapes.
10. check_loader_identity -> invalid incumbents and guarded exec rollback cases.
11. check_cache_stages(helper _support_module,first2 keys/paths) -> guarded spec/create interference,absent spec/loader and all owned/None/replacement/deleted unknown dispositions.

check_optimized_production's literal subprocess source covers ordinary -O JSON/RNE/mechanisms/require/verify/CLI and immediate check refusals with explicit if/raise inside its optimized child. The outer check's subprocess calls and every assertion are UNRUN. Source-only review does not infer child exit status.

Supplied-baseline hooks are SEPARATE from this aggregate: check_whole_binding(state,record)/2 and check_public_mutation(state,record,mutate)/3 immediately guard -O then call verify on the ACTUAL supplied baseline BEFORE deepcopy, traversal, role access or callback. Mutation callback runs on a copy only after complete baseline admission. Whole binding first changes each numeric word with least-significand-bit XOR: exponent is unchanged, so finite stays finite; the changed bit changes numeric value too, including either zero to a signed minimum subnormal. It then separately flips expected floating WORD zero signs (must reject), accepts structural VALUE0 signs, and mutates strings/container presence/order. Scalar RNE remains VALUE. No unknown callback is caught by the mutation hook. No baseline generation or self-verification of a produced numerical root substitutes for these owner-supplied hooks.

## Bounded stop and remaining owner obligations

Only documentation/parts/p15/E_FINAL_MATH_REVIEW.md was written, by literal require_escalated writes under existing human authorization in the absolute Book cwd. Early FIRST predates ANY63 producer/canonical/authority/fixture read. No implementation/test/shared/curriculum/registry/UI file was edited. Parent independently owns both source repairs and full integration; this reviewer only reread them. Historical pending statements in A/B FIRST notes describe closed predecessors; actual owner adoption and final B2/D2 bindings are present and reviewed. C2 remains the separately owned MDX/teaching packet; J owns later UI review.

Bounded source judgement: no remaining concrete mathematical/numerical/public-binding blocker found after E-CLI-1 and F-IDENTITY-1 saved repairs. Native elementary calls0. No guarantee of syntax/importability, Python/TS WORD parity, callback behavior, cache rollback, JSON provenance, compiled output, supplied-baseline mutation execution, browser/a11y/offline behavior or performance is claimed. Actual owner validation remains necessary after explicit human FluxGeo M4/M5 clearance.

Source limits: exactly6 row-feature weights,3 inputs,2 outputs,4 bit choices,2 grouping modes,always-on symmetric clip[1/4,4],W/x[-4,4],RNE[-512,512],separate SSE/maxAbs. No bias,activation quantization,packed storage,quantized transformer,native low-bit kernel,training,model download/API,hardware timing/RAM/speedup,model-quality theorem,norm/sqrt/relative-error denominator or optional framework was added or reviewed. Reused collectors can encounter actual duplicate-ID/cap failure after private canonical capture; fresh-record counts do not describe arbitrary incumbent collector sizes.

ALL checks UNRUN: project execution/import/discovery,AST/parser/introspection/counters,numerical scratch,NumPy/Fraction/Decimal programs,references/oracles/fixturegen,assertions/self-checks/unit/E2E tests,TS/typecheck/build/install/server,browser/screenshots/a11y/offline,benchmark/profile/training. No Git/hash/protected-tree integrity inspection was performed; supplied checkpoint/source62/310/14/runtime0 remain supplied context. No goals,app-thread messaging,agents/spawning/resuming/delegation/nesting,idle waiting,acceptance increment,IV64 application,commit,push,publication,release or license action. Global lead concurrency was not inspected; this reviewer created zero agents.

This bounded review is complete and STOPPED. No remaining packet work or idle wait is implied. Completion applies ONLY to this one review document.

**IMPLEMENTATION COMPLETE — UNVALIDATED — OWNER VALIDATION REQUIRED**
