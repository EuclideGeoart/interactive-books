# IV63 E independent numerical SOURCE review

2026-10-23. Sole write path: documentation/parts/p15/E_NUMERICAL_REVIEW.md. This first section was saved BEFORE reading any IV63 producer, canonical, authority, oracle, fixture, test, UI, chapter, or other IV63 review/author inventory. It derives expectations from the FULL signed E_OWNER_DERIVATION (including signature), FULL E_OWNER_PREPARATION, and FULL closed E_FIRST_PREPARATION; the latter's different default, orientation and norm proposal are not selected. AGENTS, master execution assignment, dispatch template and signed p15e were read. The supplied IV62 checkpoint is e47e764e847d9fae41f81de5eb76801ef9b4fb14; no Git verification is claimed. Source62/310/14 and runtime0 remain supplied context, not a self-awarded increment.

Only literal source reads, manual mathematics and literal prose writes are authorized. All checks UNRUN. No execution/import/discovery/parser/AST/counter/numerical scratch, Python/NumPy/Fraction/Decimal, reference/oracle/fixture execution, tests, TS/type/build/install/server/browser/screenshots/a11y/offline/benchmark/profile/training, Git/goals/app messaging or agent spawning/resuming/delegation occurred. Nested agents: zero. The lead's provisional manually transcribed counts arrived before this save; they are not adopted and will be reconciled from actual source.

## Independent FIRST derivation (saved before implementation reads)

### Selected inputs and trust boundary

W has shape [3,2], axes InputFeature,OutputFeature, stored row-major; x has shape [3], and y=xW has shape [2]. No bias. Raw12 in order: bits,mode,clip,w00,w01,w10,w11,w20,w21,x0,x1,x2. Default (2,0,2,-1,1/4,0,1/2,2,3/4,1,2,-1). bits is exactly one of 2,3,4,8; mode exactly 0 or 1; clip in [1/4,4]; six weights and three inputs in [-4,4]. All actual own-data descriptors must be acquired before any finite-value guard; ALL twelve actual-number/finite guards must precede ANY domain guard; prefix last. No defaults merge, getter, coercion, inherited field or reread. Inactive and zero groups do not excuse an invalid input. bits/mode are VALUE decisions; the other ten raw entries retain binary64 WORD signs, including -0.

### Primitive graph and bounded RNE

Q=2^bits-1 is an exact small integer. Clip c=max(-clip,min(clip,w)), selecting existing operand words. Visit global cells in row-major order, or output group0 then1 with input rows0,1,2. Starting lower=+0,upper=+0, fold min/max over the group's clipped cells, preserving min's -0 and max's +0 semantics. span=RN(upper-lower). Nonzero span yields s=RN(span/Q). Reject s==0 before any division by s, using the signed typed unavailable reason; never insert epsilon or reclassify the group as zero.

Otherwise compute zeroratio=RN((-lower)/s), roundedZero=RNE(zeroratio), zp=clamp(roundedZero,0,Q). For EACH cell compute stored scaled=RN(c/s), rounded=RNE(scaled), candidate=rounded+zp, q=clamp(candidate,0,Q), centered=q-zp, reconstructed=RN(centered*s). Integer stages are exact on this bounded alphabet. The division result is rounded before integer RNE; an ideal rational quotient is not its replacement.

RNE: n=floor(v), f=v-n; choose n below half, n+1 above half, even of the pair at exactly half. RNE(-1/2)=+0, RNE(-3/2)=-2, RNE(-5/2)=-2; RNE(1/2)=+0, RNE(3/2)=2, RNE(5/2)=2. Canonical +0 is only the integer policy. With odd zp=1, RNE(1/2)+1=1 differs from RNE(3/2)=2. Likewise RNE(-1/2)+1=1 differs from RNE(1/2)=0. No epsilon, decimal conversion or Math.round substitution.

Because the fitted interval contains zero, h=RN(upper-lower)>0 dominates |c|. For positive rounded scale, s>=h/(2Q), conservatively including gradual-underflow bins; therefore |RN(c/s)| and |zeroratio|<=2Q<=510. The public finite [-512,512] RNE bound safely contains internal quotients. All neighboring integers/parity/candidates are far below 2^53. Floor subtraction is exact near half-integer boundaries by Sterbenz; any endpoint-rounding discrepancy cannot move its fraction across 1/2. This proof excludes s==0, which is rejected first.

### All-zero, mixed-zero and signed-zero policy

span==0 means all clipped values are numerically zero because zero participates in both extrema. lower may be -0, upper is +0, span is +0. The explicit branch assigns scale1,zp0,codes0 and reconstructed+0, while preserving original/clipped words and computed fits. These are policy assignments, not divisions or arithmetic dequantizations. No fabricated zeroratio, RNE decision, scaled quotient, candidate or centered/dequantization computation may appear as if evaluated. Dense codes/reconstruction remain; omit only genuinely uncomputed arithmetic evidence with explicit reasons. Never create zero-length arithmetic tensors.

Global all-zero has one such group. Per-output all-zero has two. Mixed per-output has one policy group and one complete computed group, in output order. Raw validation still covers all entries. If a later nonzero group has span 2^-1074, s=RN(2^-1074/3)=+0; root is unavailable before dividing by scale. Earlier collector frames may be an actual partial prefix, never a completed quantizer or invented later evidence. With failure in the first group there must be no second-group calculation. The exact prefix must be established from the implementation later.

### Default: all six cells and both output features

Global Q3,lower=-1,upper=2,span3,s1,zeroratio1,roundedZero1,zp1. In row-major order:

| Quantity | Six cells |
| --- | --- |
| Original and clipped | -1,1/4,0,1/2,2,3/4 |
| Stored scaled | -1,1/4,0,1/2,2,3/4 |
| RNE and centered | -1,0,0,0,2,1 |
| Candidate and final code | 0,1,1,1,3,2 |
| Reconstructed | -1,0,0,0,2,1 |
| Total difference | 0,-1/4,0,-1/2,0,1/4 |
| Total squares | 0,1/16,0,1/4,0,1/16 |

All clipping and saturation flags are zero. Weight total SSE=3/8,maxAbs=1/2. Clipping differences/SSE/maxAbs are zero; quantization differences equal total differences in this unchanged-clipping case. Codes at endpoints are occupancy, not evidence of saturation.

For original AND independently computed clipped output0: products (-1,0,-2), partials (-1,-1,-3), output -3. Output1: products (1/4,1,-3/4), partials (1/4,5/4,1/2), output1/2. Reconstructed output0 has the same numeric products/partials; output1 products (0,0,-1), partials (0,0,-1), output -1. Thus original=(-3,1/2),clipped=(-3,1/2),reconstructed=(-3,-1); clipping output difference=(0,0), quantization and total output differences=(0,-3/2), SSE9/4,maxAbs3/2. Every zero product still occurs, and its floating sign must be preserved in saved operands/products even where +0 accumulation erases it.

Per-output: col0=(-1,0,2) has s1,zp1,codes(0,1,3). Col1=(1/4,1/2,3/4) fits [0,3/4],span3/4,s1/4,zeroratio=-0,roundedZero+0,zp0,codes(1,2,3). All six numeric weights and outputs reconstruct exactly; all six error-family reductions are numeric zero. This does not prove all WORDs survive edited negative zeros.

### Meaningful clipping AND strict saturation, dyadic fixture

Use W rows [(-2,0),(0,0),(2,0)], x=(1,1,1), bits2,mode1,clip3/2. Col0 is clipped to (-3/2,0,3/2); col1 remains a policy zero group. Col0 fit[-3/2,3/2],span3,s1,zeroratio3/2,zp2. Scaled(-3/2,0,3/2),RNE(-2,0,2),candidates(0,2,4),codes(0,2,3),centered(-2,0,1),reconstructed(-2,0,1). Two strict clipping flags; one high saturation. Endpoint occupancy across all six cells: low4/high1; zp occupancy4. Reconstructed -2 lies below calibration -3/2; this is allowed by integer zero-point rounding.

Original output0 products(-2,0,2),partials(-2,-2,0),output0. Clipped products(-3/2,0,3/2),partials(-3/2,-3/2,0),output0. Reconstructed products(-2,0,1),partials(-2,-2,-1),output-1. Output1 is independently computed zero in all three paths. Nonzero weight differences in input-row order: clipping(+1/2,0,-1/2), quantization(-1/2,0,-1/2), total(0,0,-1). Weight SSEs=1/2,1/2,1 and maxima=1/2,1/2,1. Output differences clipping(0,0),quantization(-1,0),total(-1,0); SSEs0,1,1 and maxima0,1,1. This separates all three families, clipping from saturation, and each reference output. No total difference or SSE may be manufactured by combining rounded component summaries.

### Cancellation intervention, not the owner default

W rows [(-1,-1/2),(1/2,1/4),(2,1)], x=(1,2,-1),bits2,clip>=2. Original=(-2,-1). Global s1,zp1 reconstructs rows[(-1,0),(0,0),(2,1)],giving(-3,-1),weight SSE9/16,output SSE1. Per-output s=(1,1/2),zp=(1,1) reconstructs[(-1,-1/2),(0,0),(2,1)],giving(-3,-3/2),weight SSE5/16,output SSE5/4. Global output1 errors cancel: (1/2)*1+(-1/4)*2=0; per-output removes only the first. Lower weight SSE can worsen a current output. x=(0,0,0) makes all output errors zero despite changed weights.

### Stored-RN code-boundary anchor

W rows[(0,0),(1-2^-53,0),(2,0)],x=(0,1,0),bits2,mode0,clip>=2. Ideal s*=2/3 yields exact middle quotient3/2-3*2^-54,below half,code1. Actual stored s=D/2^53,D=6004799503160661,3D=2^54-1. The exact quotient using this stored scale is3/2-1/(2D). Since D>2^52, its gap below3/2 is less than the binary64 half-spacing2^-53. RN division therefore returns exactly3/2; integer RNE returns2. Last RN(2/s)=3; RN(3*s)=2 because the exact product2-2^-53 is a midpoint resolved toward even2. Actual codes row-major(0,0,2,0,3,0),middle reconstruction2s,output(2s,0). Direct nonzero difference=(D+1)/2^54,exactly representable. An ideal Fraction-only quantizer gives the wrong machine code here. All statements are manual symbolic comparisons, not executed results.

### Squared-error underflow anchor and reduction order

Let t=2^-600, W rows[(-1,t),(0,0),(2,0)],x=(1,0,0),bits2,mode0,clip2. Fit still[-1,2],s1,zp1. Only changed weight is t -> reconstructed+0; its total and quantization residual is -t, a finite nonzero binary64 value. Its exact square2^-1200 rounds to+0. All other residuals are numeric zero. Weight total/quantization SSE=0 but maxAbs=t and the nonzero-residual/square-zero flag is1. Original output(-1,t),clipped same,reconstructed(-1,0); corresponding output residual(0,-t),SSE0,maxAbs=t,underflow flag1. Clipping families have no nonzero residual and no square-underflow flag. Numeric SSE0 neither proves no error nor WORD identity.

Each of the three affine paths must run output0 then1, input0 then1 then2, separately rounding every product and every +0-started addition, without FMA/reassociation. All six difference families (three weights, three outputs) independently subtract their declared operands. Per family: compute each square and absolute value, fold SSE in cell order from+0, fold maxAbs from+0, and flag exactly diff!=0 && square==0. SSE units are squared weight or squared output; maxAbs keeps original units. No sqrt, norm, relative division, hidden tolerance, native elementary call or model-quality inference belongs to this selected graph.

### Source-review obligations pending actual reads

Review all declarations/arities/closures, actual guards and precedence, copy/detachment boundaries, root/fault/helper ordering, frame/tensor/text metadata and aliases, WORD versus VALUE roles (mixed raw's first two entries only VALUE), branch-specific omission, every saved tensor/cell, counts for all G/H/M branches, and exact scale-underflow collector prefix. Record concrete paths/lines for blockers without repairing implementation. Existing readonly trace/platform support may be inspected as text. No canonical/oracle/fixtures/tests/UI/MDX read is required or used. A final inventory, if available, receives one bounded reconciliation; without actual owner adoption, publish manual source inventory and stop. No acceptance increment, IV64 work or waiting.

FIRST saved; implementation comparison not yet performed. All checks UNRUN.

## Independent actual-source reconciliation

The FULL actual src/parts/p15/model/quantization.ts and src/parts/p15/model/iv63.ts were read as literal text only AFTER the preceding FIRST was saved. Relevant readonly support was read: src/platform/numerics.ts, src/platform/trace.ts, src/parts/p15/model/decoder.ts imports/interfaces/numeric helper and complete decoderTrace, plus the type-only TextResult definition in src/parts/p09/model/text.ts (the displayed file also contained its other helpers; none was executed). No IV63 Python producer, authority, oracle, fixture, test, UI or MDX source was read. E_AUTHOR_NOTES was first read only after deriving the source inventory below manually from the actual TS; that read currently ended after its tensor/provenance inventory. A single bounded final reconciliation is reserved below, with no waiting.

Exact curriculum identity was independently read in src/curriculum/plan.json:1088 and documentation/dossier/CURRICULUM_PLAN.json:1088: IV-63, p15, Quantization and Numerical Approximation, quantization-and-numerical-approximation, prerequisites IV-59 and VIII.1, objective 'Quantize small weight tensors and measure reconstructed output error.', interaction 'Change bit width and per-tensor/per-channel scaling.', boundary 'Clipping, zero point, saturation, rounding and error measured independently.' The IV-59 records and dossier curriculum-review p15 rows were inspected too. src/curriculum/book-ii.json:152 and dossier PREREQUISITES_VERIFIED:154 identify VIII.1 as Book II Floating-point representation, slug floating-point-representation, with its recorded house URL. No URL was opened. Relevant dossier ownership/source-authoring references were text searched, not programmatically parsed; dossier files are actually under documentation/dossier, not all at documentation root. Missing initially guessed document paths were corrected by reading the existing MASTER_PLAN path statement, not by project discovery or execution. Current AND dossier numerical/tensor contracts and validation/evidence policies were read fully; historical freeze/validation gates do not override the signed source-only authorization. No whole-dossier, external prerequisite implementation, curriculum registration or deployment acceptance is claimed.

### Source verdict and explicit pending gate

No concrete numerical implementation blocker was found in the inspected TS helper/wrapper and relevant readonly support. The actual primitive order, all-zero/mixed-zero policy, positive-span scale-underflow cutoff, negative RNE/odd-zp rule, stored-division RNE boundary, three independent affine paths and six independently reduced error families agree with the signed mathematics and FIRST anchors. This is a bounded manual SOURCE verdict. It does not establish runtime correctness, parity, a completed public binding, chapter acceptance or owner adoption. Source references below are to the literal files as read; no Git/hash/freshness check was executed.

A actual complete final inventory and an explicit owner adoption of its full metadata/roles/errors remain distinct requirements. Neither the lead's provisional message nor this independent review supplies that adoption. Canonical/authority matching must remain fail-closed until the owner adopts actual source. No implementation repair is made by E.

### Declaring functions, arities and callable closure

| Actual declaring file:line | Declaration | Arity / scope |
| --- | --- | --- |
| src/parts/p15/model/quantization.ts:17 | invalid(reason) | 1, private; throws NumericalFault INVALID_INPUT |
| quantization.ts:19 | roundTiesToEven(value) | 1, exported; finite then [-512,512], bounded floor/fraction/parity decision |
| quantization.ts:27 | quantizationState(value) | 1, exported; complete raw boundary, detached snapshot |
| quantization.ts:54 | integers(id,shape,axes,values,provenance) | 5, private; tensor first, then int32 decision validation/type/precision |
| quantization.ts:61 | affine(weights,x,trace,prefix,path) | 5, private; two outputs, three actual products/additions each |
| quantization.ts:83 | errors(reference,actual,shape,axes,trace,prefix) | 6, private; own subtraction/square/absolute/flag/reductions per cell |
| quantization.ts:106 | evaluateQuantization(value,trace,prefix) | 3, exported; no default/merge, complete selected graph |
| src/parts/p15/model/iv63.ts:12 | deriveIV63(value) | 1, exported; fresh collector and fixed prefix quantization, root/fault snapshots |
| quantization.ts:52, declaring function decoder.ts:85 | quantizationTrace = decoderTrace | 0, exported EXACT reference alias; no newly declared collector/wrapper |

There are eight new function declarations in the two inspected producer files: four private and four exported declarations. The exported alias is a fifth callable export, not a ninth function declaration. Two exported type-only interfaces are QuantizationState and QuantizationEvaluation. DEFAULT_IV63 at iv63.ts:6 is a frozen raw12 constant, not a callable. This review adds no functions, classes, schemas, tests or executable declarations.

Actual numeric call reach: deriveIV63 -> quantizationTrace/decoderTrace and evaluateQuantization -> quantizationState, roundTiesToEven, private integers/affine/errors -> unchanged finite/2, tensor/5, snapshot (one required argument; its declared second ancestors argument defaults to a fresh Set), NumericalFault constructor/2, and trace.add/6. decoderTrace.add uses its same-file numeric/2 and invalid/1 plus snapshot; tensor uses its same-file requireDense/2 and finite. Frame collector aliases and tensor projection do not rerun quantization or affines. No old decoder evaluation/block/task kernel, attention, normalization, FFN, training, exp/sqrt/native-provider function is called as part of IV63's numerical graph.

The literal import surface is broader than the numeric call reach: quantization imports numerics, trace and decoder; iv63 imports numerics, trace and quantization, with TextResult imported type-only from p09 text. decoder's existing imports include p06 heads and p07 components/ffn. These imports were read as source; no import was performed, and this review does NOT certify their whole transitive module-initialization graph. The signed canonical three-file and independent four-file Python closures are requirements, not inspected Python closures or checked implementations here.

Cache/ownership: no new memoization, cross-call output cache, native cache/provider, RNG, storage backend or module loader. Each derive creates a fresh collector; each evaluator allocates fresh arrays/counters and snapshots. decoderTrace owns fresh outputs/steps/ids per call; ids is a uniqueness Set, not a numeric result cache. Its outer object is frozen, while collector outputs and steps remain mutable during collection. Stored frames and final snapshots are detached/frozen. Snapshot tracks ancestors for cycles, not a reusable identity cache; repeated objects are independently copied. Global field-name arrays are private literals, not exported numeric state. No cache-discovery, module identity or Python loader check was executed or inferred.

### Guard graph, reasons and error precedence

At quantization.ts:27: plain ordinary/null-prototype non-array object -> exact Reflect.ownKeys raw12 set -> acquire ALL twelve descriptors -> verify ALL are own data descriptors in raw order -> capture ALL twelve through finite in raw order -> apply ALL domains in raw order -> detached frozen state. evaluateQuantization:107 then checks actual string/ASCII prefix BEFORE its first callback/frame. A bad accessor late in the record outranks an early nonfinite value; an invalid finite bits/mode/clip outranks no later nonfinite value because ALL finite guards precede ANY domain. A nonfinite x2 still fails for W all zero. Numeric strings/booleans/bigints/boxed values are not coerced. Input enumeration order and non-enumerable data fields do not change raw output order. Getters are not invoked by value acquisition. Arbitrary proxy/collector exceptions are not promised to be sanitized.

Exact source failures, all UNRUN:

| Origin | Code / exact reason |
| --- | --- |
| State structure | INVALID_INPUT / state must be a plain object. |
| State keys | INVALID_INPUT / state must have exactly bits, mode, clip, w00, w01, w10, w11, w20, w21, x0, x1, x2 as own fields. |
| Descriptor | INVALID_INPUT / state.${field} must be an own data field, not an accessor. |
| Raw finite | NONFINITE / state.${field} must be finite. |
| bits | INVALID_INPUT / bits must be an integer in {2,3,4,8}. |
| mode | INVALID_INPUT / mode must be an integer in {0,1}. |
| clip | INVALID_INPUT / clip must be between 0.25 and 4. |
| Each weight/input | INVALID_INPUT / ${field} must be between -4 and 4. |
| Prefix | INVALID_INPUT / prefix must start with an ASCII letter and contain only ASCII letters, digits or underscores. |
| RNE finite then range | NONFINITE / roundTiesToEven input must be finite.; then INVALID_INPUT / roundTiesToEven input must be between -512 and 512. |
| Nonzero scale0, quantization.ts:163 | UNAVAILABLE / A nonzero calibration span produced a zero scale; choose a larger span or fewer bits. |
| Private integers after tensor checks | INVALID_INPUT / ${id} requires int32 integers. |
| Root alias collision, iv63.ts:34 | Plain Error / IV63 output aliases must be unique. |

Intermediates carry actual finite checks labeled calibration span, calibration scale, zero-point quotient, weight quotient, reconstructed weight, affine product, affine partial, error difference, error square, error SSE, each giving NONFINITE '${label} must be finite.' Underflow is allowed when finite, except the expressly rejected positive-span scale0. Abs/max/min choose finite results from finite inputs; integer decisions/counts are bounded. Given clip<=4 and Q<=255, a loose scale<=8 and |centered|<=255 bound gives reconstructed magnitude<=2040 and affine magnitude<=24480, so no uncontrolled overflow path is hidden by omitting a redundant finite guard on min/max/abs or exact small integers. These are conservative manual bounds, not measured extrema.

Unchanged decoderTrace:85 gives empty/nonstring/duplicate ID INVALID_INPUT 'Trace IDs must be nonempty and unique.' BEFORE capturing operands. Then ordered input entries, then output entries pass numeric/2, giving NONFINITE '${id}.inputs.${key} must be an actual finite number.' or corresponding outputs reason. Only AFTER capture it enforces 512 with UNSUPPORTED_SIZE 'At most 512 operations are supported.' It snapshots frame6, appends, records ID, then copies each captured output to trace.outputs as id_key. No new collector or altered precedence. The actual successful IV63 root maximum is71 frames, far below512. Generated IDs are distinct across groups/cells/paths/families/finish; no frame/alias collision was found manually.

Unchanged tensor verifies rank1..4/axis count/dense shape and axes/unique nonempty axis strings/positive integer dimensions<=64/at most4096 cells/exact dense values length/finite cells before copying arrays. Reasons include '${id}: name each of 1–4 axes uniquely.', '${id}: each axis needs a unique name.', '${label} must be dense; index ${i} is missing.', '${id}: dimensions 1–64 and at most 4096 elements required.', '${id}: storage does not match dimensions.', '${id}[${i}] must be finite.' Snapshot's invalid-data/cycle/exotic-container/sparse-array failures remain TypeError, with actual reasons 'Trace values must be finite, plain JSON data.', 'Cyclic trace state is unsupported.', 'Copy typed arrays to plain arrays before tracing.', 'Sparse trace arrays are unsupported.' Unknown non-NumericalFault errors retain identity through derive's rethrow; NumericalFault alone becomes the frozen fault3.

### Ordered envelopes and copy/alias review

quantizationState returns the detached frozen null-prototype raw12 in signed order; captured words survive snapshot unchanged. mode=-0 is valid VALUE0 and can remain -0 in captured storage; bits=-0 is invalid. All ten actual float controls remain WORD, not normalized zeros.

Helper success is exactly ordered {state,output,tensors,texts}, no natives. At quantization.ts:250 snapshot({state,tensors,texts}) detaches/freezes first; :252 selects output from saved.tensors at the previously saved reconstructed_Y index. Hence helper.output is the SAME saved reconstructed_Y TensorRecord in helper.tensors. There are36 later error tensors, so its zero-based position is tensors.length-37. No caller-owned raw/array aliases are returned. This deliberate post-snapshot selection is necessary because snapshot does not preserve arbitrary repeated-object identity.

Root success at iv63.ts:37 is exactly ordered {status,outputs,steps,tensors,texts}, status defined; fault at :39 exactly {status,code,reason}, status unavailable. It snapshots the complete saved record. The root has numeric outputs, not a separate output TensorRecord field; helper identity is not a promised extra root field. Frame schema is exactly {id,label,equation,explanation,inputs,outputs}, six fields with no optional state emitted. Tensor schema exactly {id,shape,axes,dtype,values,provenance,precision}, seven fields. Float tensors have dtype float64/precision8; integer tensors are checked then relabeled int32/precision0. All values are ordinary dense arrays, no packed code buffer, typed-array alias, zero-length placeholder or empty native tensor.

### Complete manual frame and alias inventory

Notation: p is the caller's valid prefix (root uses quantization), gp=p_g${group}, cell=2*i+j. Global members [0,1,2,3,4,5]; per-output group0 [0,2,4], then group1 [1,3,5]. Frame labels/equations/explanations were read in full at the cited source sites; none is a fabricated computation. The ordered operand table below records every numeric field; literal prose remains at those inspected sites rather than becoming a second authority.

| Ordered frame family / source site | Inputs in exact key order | Outputs in exact key order |
| --- | --- | --- |
| p_inputs, quantization.ts:113 | bits,mode,clip,w00,w01,w10,w11,w20,w21,x0,x1,x2 | Q,groups |
| p_clip_${cell}, cell0..5, :119 | cell,original,clip | clipped,clippedFlag |
| For each group: gp_fit_${cell}, members order, :140 | group,cell,previousLower,previousUpper,clipped | lower,upper |
| gp_span, :145 | group,lower,upper | span,zeroGroup |
| ZERO ONLY gp_zero_policy, :155 | group,lower,upper,span | scale,zeroPoint |
| NONZERO ONLY gp_scale, :160 | group,span,Q | scale |
| NONZERO positive-scale ONLY gp_zero_point, :166 | group,lower,scale,Q | negativeLower,zeroRatio,roundedZero,zeroPoint |
| ZERO ONLY gp_policy_${cell}, :180 | group,cell,clipped | code,reconstructed,saturated,lowEndpoint,highEndpoint,zeroPointCode |
| NONZERO ONLY gp_quantize_${cell}, :189 | group,cell,clipped,scale,zeroPoint,Q | scaled,rounded,candidate,code,centered,reconstructed,saturated,lowEndpoint,highEndpoint,zeroPointCode |
| gp_counts after that group's cells, :214 | group,cells | clipped,saturated,lowEndpoint,highEndpoint,zeroPointCode |
| p_counts after all groups, :224 | cells,groups | clipped,saturated,lowEndpoint,highEndpoint,zeroPointCode |
| p_${path}_${i}_${j}, :70; path original,clipped,reconstructed; j0,1 then i0,1,2 | inputFeature,outputFeature,x,weight,previous | product,partial |
| ${ep}_${cell}, :92; six error prefixes below | cell,reference,actual,previousSSE,previousMaxAbs | difference,square,absolute,squaredUnderflow,sse,maxAbs |
| ROOT ONLY finish, iv63.ts:22 | bits,mode,groups,codeMax | all sixteen summary fields below |

Error-prefix order at quantization.ts:230 is p_weight_clipping, p_weight_quantization, p_weight_total (each cells0..5), then p_output_clipping, p_output_quantization, p_output_total (each cells0,1). References/actuals are original/clipped, clipped/reconstructed, original/reconstructed in BOTH categories. Products and running sums are evaluated output-major but stored row-major. Zero products and zero differences still execute all applicable affine/error operations.

Root primary numeric outputs in exact order: bits,mode,inputFeatures,outputFeatures,groups,codeMax,clipped,saturated,lowEndpoint,highEndpoint,zeroPointCode,expCalls,sqrtCalls,nativeElementaryCalls,frames,tensorCount. They copy saved state, first-frame Q/groups and whole Counts, literal dimensions3/2, native counts0/0/0, and actual collector/tensor lengths. The finish frame repeats precisely those sixteen fields. The root then adds EVERY frame output as ${frame.id}_${key} in frame/key order, including finish aliases; it never aliases frame inputs. Root primary fields and finish copies are all VALUE. No empty natives metadata field or synthetic native result.

### Complete tensor inventory, cell geometry and source provenance

F below means float64/precision8; I means int32/precision0. Except mixed Raw, all F cells have WORD roles (even fixed +0/scale1, extrema, residuals and saved copies); all I cells have VALUE roles. Shapes/axes are exact source spellings. Provenance strings were independently read at the cited source sites and compared with actual computations; the semantic provenance is summarized here without claiming additional fields/operations.

Initial six tensors, p_ prefix, at quantization.ts:123:

| Suffix | Shape / exact axes | Type / cells | Actual provenance |
| --- | --- | --- | --- |
| Raw | [12] / RawField | F /12; entries0,1 VALUE,2..11 WORD | Captured signed-order raw12 |
| X | [3] / InputFeature | F /3 | All three captured x words |
| WOriginal | [3,2] / InputFeature,OutputFeature | F /6 | All six original words, row-major; explicit column-weight transpose relation |
| WClipped | [3,2] / InputFeature,OutputFeature | F /6 | Actual min/max selections, preserving original separately |
| ClipFlags | [3,2] / InputFeature,OutputFeature | I /6 | Strict bound comparisons, equality not clipping |
| CellGroups | [3,2] / InputFeature,OutputFeature | I /6 | Global0 or output column index |

For EACH group in order, gp_ prefix, N=6 global or3 per-output; actual insertion order at quantization.ts:204:

| Suffix | Shape / exact axes | Type / cells | Presence / provenance |
| --- | --- | --- | --- |
| Members | [N] / GroupCell | I /N | Always; actual cell indices in visit order |
| FitOperands | [N+1] / FitOperand | F /N+1 | Always; literal+0 then clipped member words |
| FitPartials | [N,2] / GroupCell,FitBound | F /2N | Always; actual lower,upper after every member |
| Calibration | [4] / CalibrationField | F /4 | Always; lower,upper,span,scale; zero scale1 explicitly assigned |
| ZeroGroup | [1] / Scalar | I /1 | Always; span==0 decision |
| ZeroPoint | [1] / Scalar | I /1 | Always; assigned0 or actual clamped RNE decision |
| ZeroPointOperands | [2] / ZeroPointOperand | F /2 | NONZERO only; negativeLower,stored zeroRatio |
| RoundedZero | [1] / Scalar | I /1 | NONZERO only; RNE before clamp |
| Scaled | [N] / GroupCell | F /N | NONZERO only; each actual stored clipped/scale |
| IntegerStages | [N,4] / GroupCell,IntegerStage | I /4N | NONZERO only; rounded,candidate,code,centered |
| Counts | [5] / CountField | I /5 | Always; independently accumulated clipped,saturated,lowEndpoint,highEndpoint,zeroPointCode |

Each ZERO group omits exactly ZeroPointOperands,RoundedZero,Scaled,IntegerStages, in that order in texts.uncomputed, using '${gp}_${suffix}: omitted because this all-zero group assigns policy values without the corresponding arithmetic.' No policy branch claims scaled division/RNE/centered subtraction/dequantization multiplication. Raw/clipped fits, codes, reconstruction and counts remain dense. Mixed mode removes only the zero group's four arithmetic records. Positive-span scale0 instead aborts before that failing group's tensor block is appended; no completed helper/tensor inventory is returned.

Next whole tensors at :218, p_ prefix:

| Suffix | Shape / exact axes | Type / cells | Actual provenance |
| --- | --- | --- | --- |
| Codes | [3,2] / InputFeature,OutputFeature | I /6 | Codes restored to original row-major cells, ordinary int32 |
| WReconstructed | [3,2] / InputFeature,OutputFeature | F /6 | Actual products for nonzero groups; assigned+0 for zero groups |
| CodeFlags | [3,2,4] / InputFeature,OutputFeature,CodeDecision | I /24 | saturated,lowEndpoint,highEndpoint,zeroPointCode per cell |
| Counts | [5] / CountField | I /5 | Actual independently accumulated whole decisions |

Three complete affine tensor blocks follow in path original,clipped,reconstructed order, p_${path}_ prefix, :77:

| Suffix | Shape / exact axes | Type / cells | Actual provenance |
| --- | --- | --- | --- |
| Products | [3,2] / InputFeature,OutputFeature | F /6 | All six products, row-major storage / output-major execution |
| Partials | [3,2] / InputFeature,OutputFeature | F /6 | All six ordered running sums, literal+0 at each output start |
| Y | [2] / OutputFeature | F /2 | Each path's own two accumulated outputs; reconstructed_Y is helper.output |

Six error blocks follow in the prefix order above, :97. Weight S=[3,2], A=InputFeature,OutputFeature, L=6; output S=[2], A=OutputFeature, L=2:

| Suffix | Shape / exact axes | Type / cells | Actual provenance |
| --- | --- | --- | --- |
| Difference | S / A | F /L | Direct actual-reference, not component combination |
| Squares | S / A | F /L | Actual rounded residual squares |
| Absolute | S / A | F /L | Actual Math.abs residuals in original units |
| SquaredUnderflow | S / A | I /L | diff!=0 && square==0, exactly |
| ReductionPartials | [L,2] / ErrorCell,ReductionField | F /2L | Ordered SSE,maxAbs after each cell, +0,+0 starts |
| Summary | [2] / ReductionField | F /2 | Saved SSE,maxAbs, squared/original units respectively |

No reconstruction, output, residual, SSE or summary is regenerated during serialization. This fixed complete table accounts for every tensor and cell, including all originals/copies/policy constants and all six error families. There are no native, tolerance, norm, relative-error, integer-hardware, packed-memory or training tensors.

### Exhaustive numeric role review

VALUE numeric field names: raw bits/mode; Q,groups,group,cell,cells,inputFeature,outputFeature; zeroGroup,zeroPoint,roundedZero,rounded,candidate,code,centered; clippedFlag,saturated,lowEndpoint,highEndpoint,zeroPointCode,squaredUnderflow; five decision counts; all16 primary/finish summary fields. Integer tensor cells, shape dimensions and all structural indices/counts are VALUE. In particular mode -0 compares as VALUE0. No whole-raw-tensor VALUE exemption is allowed.

WORD numeric roles: clip, all six original/clipped/reconstructed weight operands, all three x values and copies; previousLower,previousUpper,lower,upper,span,scale,negativeLower,zeroRatio,scaled; previous/product/partial; reference,actual,difference,square,absolute,previousSSE,previousMaxAbs,sse,maxAbs; every corresponding float tensor cell and output alias. Scale1 and reconstructed+0 on zero-policy frames remain WORD despite being assigned literals; integer code0 is VALUE. Float fit +0 and lower -0, zeroRatio -0, product -0, direct signed differences and all underflowed products retain their source word. Root aliases inherit each originating frame output's role, including zero_policy_scale WORD versus zero_policy_zeroPoint VALUE. Strings/prose/schema keys/axis labels are exact structural metadata, not floating comparisons. Public canonical/authority role binding is pending adoption and not authored here.

### Independent manual counts and branch reconciliation

Define G=number of groups, H=number of nonzero groups, M=number of cells in nonzero groups. Successful global: G1,H0/M0 or H1/M6. Successful per-output: G2,H0/M0,H1/M3,H2/M6. Underflow failures are NOT successful branches of these formulas.

Frame expansion: inputs1 + clipping6 + fits6 + spansG + zero-policy/scaleG + extra nonzero zero-pointH + all policy/quantized cells6 + group countsG + whole counts1 + affine18 + error24 = helper62+3G+H; root adds finish1 =>63+3G+H.

Tensor expansion: initial6 + each group's7 mandatory/4 nonzero + whole4 + affine9 + errors36 =55+7G+4H. Initial cells39; whole41; affine42; errors3*(6*6+2)+3*(6*2+2)=156; group mandatory cells sum(4N+12)=24+12G; optional arithmetic cells sum_nonzero(3+5N)=3H+5M. Total302+12G+3H+5M. This is a literal geometry expansion, no counter/program.

Helper output-alias expansion: inputs2 + clips12 + fits12 + spans2G + zero policy2(G-H) + nonzero scale/zero-point5H + cell outputs6*(6-M)+10M + group counts5G + whole counts5 + affine36 + error144 =247+9G+3H+4M. Root primary16 and finish aliases16 add32 =>279+9G+3H+4M. Helper texts20, root texts23 in every successful branch.

| Successful branch | G,H,M | Helper / root frames | Tensors | Tensor cells | Helper aliases / root outputs | Helper / root texts |
| --- | --- | --- | --- | --- | --- | --- |
| Default/global nonzero | 1,1,6 | 66 /67 | 66 | 347 | 283 /315 | 20 /23 |
| Global zero | 1,0,0 | 65 /66 | 62 | 314 | 256 /288 | 20 /23 |
| Per-output both nonzero | 2,2,6 | 70 /71 | 77 | 362 | 295 /327 | 20 /23 |
| Per-output mixed, either zero group | 2,1,3 | 69 /70 | 73 | 344 | 280 /312 | 20 /23 |
| Per-output both zero | 2,0,0 | 68 /69 | 69 | 326 | 265 /297 | 20 /23 |

These independent manual formulas and successful branch values match the lead's provisional transcription. The match is source reasoning, not execution or adoption. All native elementary/exp/sqrt counts are0 for every branch.

### Scale-underflow prefix: actual evidence only

At :159 the actual positive span/Q is computed and finite-checked; :160 records scale0; :163 throws the signed UNAVAILABLE BEFORE zero-point division. With an unchanged fresh trusted collector the exact retained prefixes are:

| Failing group scenario | Frames retained | Output aliases retained | Last frame / exclusions |
| --- | --- | --- | --- |
| Global group0 | 15 | 29 | p_g0_scale; no zero-point/cell/group-count/whole-count/affine/error/finish follows |
| Per-output group0 | 12 | 23 | p_g0_scale; group1 never begins |
| Per-output group1 after completed zero group0 | 21 | 56 | p_g1_scale; group0 policy evidence remains actual |
| Per-output group1 after completed nonzero group0 | 22 | 71 | p_g1_scale; group0 arithmetic evidence remains actual |

Derivation: pre-group inputs+clips=7frames/14aliases. A failing N-cell group adds N fit frames plus span and scale, with 2N+3 aliases. A completed zero N3 group adds9frames/33aliases; a completed nonzero N3 group adds10frames/48aliases. No helper result is returned. The root's local collector is not exposed on failure: it returns only fault3. Six initial tensors and any earlier group's records may have been constructed privately, but no returned partial tensors/texts/summary/finish are invented. Raw invalidity and bad prefix instead stop with zero frames. A custom collector may have its own prior contents or throw earlier; those fresh-collector numbers are not claimed for arbitrary observer behavior.

### Saved text fields and provenance limit

Helper's exact20 text keys in order at :238: rawFields,weightFields,modeNames,fitBoundFields,calibrationFields,zeroPointOperandFields,integerStageFields,codeDecisionFields,countFields,affinePaths,errorFamilies,reductionFields,groupPolicies,uncomputed,rawPolicy,roundingPolicy,zeroPolicy,arithmeticPolicy,errorPolicy,limitsPolicy. Root appends tracePolicy,summaryPolicy,validationPolicy in that order. All are saved strings/string arrays, not numeric replay.

Field-array contents in order: rawFields=raw12; weightFields=w00,w01,w10,w11,w20,w21; modeNames=perTensor,perOutputChannel; fitBoundFields=lower,upper; calibrationFields=lower,upper,span,scale; zeroPointOperandFields=negativeLower,zeroRatio; integerStageFields=rounded,candidate,code,centered; codeDecisionFields=saturated,lowEndpoint,highEndpoint,zeroPointCode; countFields=clipped,saturated,lowEndpoint,highEndpoint,zeroPointCode; affinePaths=original,clipped,reconstructed; errorFamilies=clipping,quantization,total; reductionFields=sse,maxAbs. groupPolicies has exactlyG actual branch explanations; uncomputed has exactly4(G-H) strings in group/omitted-suffix order. Full policy prose was read against the actual raw/primitive/branch/error/copy graph and discloses unrun checks and no performance/quality claim. It is not a validation result.

### Review/check graph and limits

This worker added documentation only. There is no E-authored checker, test hook, assertion, callback, Python -O guard, loader or public schema to claim. The reviewed runtime guard graph is the raw/finite/domain/prefix graph above -> initial trace/clip -> fit/span -> policy OR scale -> scale0 fault OR stored quotient/RNE/clamp/cell products -> decision counts -> original/clipped/reconstructed independent affines -> six own error reductions -> snapshot helper with output alias -> root summary/finish/alias-collision guard/snapshot. NumericalFault alone takes fault3; other exceptions escape. Each new arithmetic branch/loop belongs to that source graph and remains unexecuted. Canonical/authority immediate -O guards, complete binding checks, mutation checks, module cache/transaction cleanup, strict CLI and NumPy storage consumption are OUTSIDE this TS review, not silently certified by it.

No concrete blocker path/line is reported because none was found in this bounded inspected numerical source. Pending gates are concrete: complete final author inventory and explicit owner adoption under E_OWNER_DERIVATION's Raw trust boundary and Ownership sections; then canonical/authority whole-binding/roles matching and independent later validation. No parity/assertion/self-check/TS type/build/browser/offline/a11y evidence exists here. The original closed Sagan paper's alternative default, clipping interval and sqrt/relative-norm candidates were not substituted. Existing Books I–III and IV08/25 remain untouched, and their integrity was not checked with Git.

## One bounded final-inventory reconciliation and STOP

A's completed E_AUTHOR_NOTES became available during this bounded review. It was reread once for final reconciliation, including its completed partial-prefix, exact frame-prose, text, WORD/VALUE, count, closure/cache/check-graph and STOP sections. The tool truncated parts of that read; only the missing literal ranges were recovered, with no status polling or waiting. Both actual TS files were also reread in full (the truncated combined display was completed by bounded source ranges). The final source retained the numerical graph, metadata/key order, roles, omissions, copy/alias behavior and guard/error order inventoried above. A's exact frame/provenance/text literals agree with their actual source sites. No mismatch or concrete numerical blocker was found.

This supersedes the earlier time-local statement that the complete author inventory was pending: the completed author inventory IS NOW inspected and reconciled. Explicit OWNER ADOPTION is STILL PENDING. A's own final section explicitly disclaims owner adoption, and the bounded signed-owner text inspection still shows the requirement for actual inventory adoption before canonical/authority matching; it does not contain adoption of this completed inventory. The lead's provisional transcription likewise is not adoption. No whole public binding is guessed here. There is no need to wait or reread either file again in this packet.

The three exact transitive-import declarations in p06 heads, p07 components and p07 ffn were additionally read as text to close the literal static import inventory. The full reachable static runtime source-module closure from iv63 is eight modules: src/parts/p15/model/iv63.ts; src/parts/p15/model/quantization.ts; src/parts/p15/model/decoder.ts; src/platform/numerics.ts; src/platform/trace.ts; src/parts/p06/model/heads.ts; src/parts/p07/model/components.ts; src/parts/p07/model/ffn.ts. heads/components import numerics; ffn imports numerics and components; numerics imports none; trace's NumericalResult dependency is type-only. p09 TextResult, TensorRecord, StepRecord and DecoderTrace references do not add runtime modules. This closes the SOURCE import list, not an executed module-loading/initialization proof or a review of every old task. The invoked numeric call closure and its declaring arities remain the narrower list above; old task kernels are not called.

Additional manually reconciled actual-source quantities: F tensors44+3G+2H and I tensors11+4G+2H, totaling55+7G+4H. RNE calls H+M; floating divisions2H+M (nonzero scale and zero ratio plus nonzero cells); explicit floating products42+M (18 affine products,24 error squares,M reconstructions). These exclude exact structural integer addressing/count arithmetic. Zero groups contribute no scale/zero-ratio/cell divisions, no RNE and no arithmetic dequantization products. All native exp/sqrt/log/elementary calls0. Maximum tensor rank3, maximum dimension12, maximum single tensor24 cells. None is an executed counter or hardware measurement. Default whole counts are global[0,0,1,1,3], per-output[0,0,1,2,1]; all-zero counts[0,0,6,0,6]. Successful helper/alias formulas assume a fresh empty trusted collector; an existing prefix remains its own evidence and may encounter duplicate-ID/cap guards. A's counts match the independent expansions and all four actual scale0 cutoff prefixes above.

All raw descriptors are inspected before any finite guard; all finite guards precede every domain, so a later nonfinite raw value takes precedence over an earlier invalid-but-finite choice/domain. Prefix remains last. No numerical fault, native input, scaled quotient or helper-fault public envelope is invented for an uncomputed branch. This review's underflow-of-squared-error anchor is additional manual evidence: SSE0/maxAbs=t/flag1 is consistent with the actual difference/square/abs/reduction code, not an observed test output.

Final bounded source status: **SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED**, applying ONLY to this independent numerical review of the actual TS helper/wrapper and relevant readonly support. Sole written path remains documentation/parts/p15/E_NUMERICAL_REVIEW.md. This review introduced zero executable declarations; the inspected producer declares eight new functions plus one exact existing-function alias, documented above. No implementation repair, shared write, canonical/oracle/fixture/test/UI/MDX write or read required for their validation, Git operation, acceptance increment, IV64 application, publication or release was performed.

Unresolved risks: explicit owner adoption of the reconciled actual source inventory; downstream canonical/authority whole-binding/WORD-role/fault-prefix/loader/CLI correctness; TypeScript compilation and actual binary64 behavior; later independently authorized numerical/parity/UI/offline/a11y validation. None is claimed passing. No source hash/freshness evidence or protected-book Git-integrity result is asserted. Future edits require a new bounded source review; this report applies to the literal source read here.

ALL checks UNRUN. Project execution/import/discovery/AST/parser/counter/numerical scratch/NumPy/Fraction/Decimal/references/oracles/fixture generation/tests/TS/type/build/install/server/browser/screenshots/a11y/offline/benchmark/profile/training: zero. Git/goals/app-thread messaging/spawn/resume/delegation/nesting: zero. Zero nested agents. No idle wait. STOP at the absent-adoption gate.

**IMPLEMENTATION COMPLETE — UNVALIDATED — OWNER VALIDATION REQUIRED**

The completion tag applies only to this saved bounded review packet; all checks remain UNRUN, owner adoption and validation remain pending, and no acceptance increment is made.
