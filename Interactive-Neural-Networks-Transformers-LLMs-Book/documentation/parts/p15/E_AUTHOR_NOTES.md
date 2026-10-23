# IV63 Role A — actual numerical source and source inventory

Scope: only src/parts/p15/model/quantization.ts, src/parts/p15/model/iv63.ts, and this note. Signed p15e / E_OWNER_DERIVATION, dated 2026-10-23 after owner-reported IV62 checkpoint e47e764e847d9fae41f81de5eb76801ef9b4fb14, govern. No Git inspection was performed by this worker. Source62/310/14 and runtime0 are supplied context, not newly verified counters. No acceptance increment is authorized.

## Independent FIRST saved before implementation-source reading

The selected model is x:[3] times row-feature W:[3,2], with InputFeature then OutputFeature axes, no bias. Raw order is bits,mode,clip,w00,w01,w10,w11,w20,w21,x0,x1,x2. Default W=[[-1,1/4],[0,1/2],[2,3/4]], x=[1,2,-1], bits2, mode0, clip2. This is the owner's default, not the independent Sagan column-weight default.

For Q=3, clipping leaves default W unchanged. Global calibration includes +0 and gives lower=-1, upper=2, span=3, scale=1, zero ratio=1, rounded zero=1, zero point=1. Actual scaled values in row-major order are [-1,1/4,0,1/2,2,3/4]; nearest-even integers [-1,0,0,0,2,1] precede adding the zero point. Codes are [0,1,1,1,3,2] and reconstructed W=[[-1,0],[0,0],[2,1]]. Every default clipping/saturation flag is zero. Weight total differences [0,-1/4,0,-1/2,0,1/4] have squares [0,1/16,0,1/4,0,1/16], SSE=3/8, maxAbs=1/2.

Original output0 products [-1,0,-2], partials [-1,-1,-3]; output1 products [1/4,1,-3/4], partials [1/4,5/4,1/2]. Clipped output is the same numerical pair [-3,1/2]. Reconstructed output [-3,-1] gives direct total output differences [0,-3/2], SSE=9/4, maxAbs=3/2. All these small dyadic intermediates are exact binary64 conditional mathematical anchors, not executed results.

Per-output default calibration instead uses scale/zero-point (1,1) and (1/4,0). It reconstructs all default numerical weights exactly. Numeric zero SSE does not guarantee unchanged WORD signs after edited -0. With W=[[-1,-1/2],[1/2,1/4],[2,1]], default x, global weightSSE=9/16/outputSSE=1, per-output weightSSE=5/16/outputSSE=5/4: particular output error need not improve with weight SSE.

A genuine zero-span group assigns policy scale1/zeroPoint0/code0/reconstructed+0. It must not claim to have divided, rounded quotients, or multiplied a centered code. A positive span with rounded scale0 throws the signed UNAVAILABLE reason before division by that scale. Actual nonzero stored quotients are rounded before integer RNE; ideal rational RNE cannot replace that boundary. At middle weight 1-2^-53 with span2/Q3, stored scale D/2^53 (D=6004799503160661) makes the division round to1.5, then integerRNE2; the ideal rational quotient would choose1.

Implementation reach: new Part-local quantizer and IV63 wrapper only; existing decoderTrace, NumericalFault/finite/tensor and snapshot contracts remain read-only. Owner separately owns callers/UI/registry/tests; canonical/oracle owners must wait for actual-source inventory adoption. No shared API modification or public binding is inferred in this FIRST section.

All checks UNRUN. Plain source reads, manual arithmetic and literal writes only; no execution/import/discovery/AST/parser/counter/numerical scratch/NumPy/Fraction/Decimal/reference/oracle/fixture generation/tests/typecheck/build/install/server/browser/a11y/offline/benchmark/profile/training/Git/goals/app messages/agents. Native elementary-call count0; agents spawned/resumed/delegated/nested0. Actual implementation and exact inventory are to follow in this same note before bounded STOP; no owner adoption is claimed.

## Actual source FIRST completed — inventory awaiting owner adoption

Both actual numerical files are now authored. This inventory was written afterward from literal source and manual expansion, without executing or importing either file. It is an author handoff, not owner adoption or a source checkpoint. The lead's provisional counts were independently reconciled by expanding the actual source below; no provisional transcription is treated as authority. No IV64 application or chapter/Part/exercise increment follows.

### Declaring functions, arities, exports and result envelopes

New function declarations in quantization.ts, in source order: private invalid(reason)/1; exported roundTiesToEven(value)/1; exported quantizationState(value)/1; private integers(id,shape,axes,values,provenance)/5; private affine(weights,x,trace,prefix,path)/5; private errors(reference,actual,shape,axes,trace,prefix)/6; exported evaluateQuantization(value,trace,prefix)/3. iv63.ts declares exported deriveIV63(value)/1. These are eight new function declarations, four exported declarations plus four private declarations. The fifth exported callable is quantizationTrace/0, an EXACT reference alias `export const quantizationTrace = decoderTrace`, not a wrapper or a second collector. No new classes. QuantizationState and QuantizationEvaluation are type-only interfaces.

DEFAULT_IV63 is the frozen raw12 object in order bits,mode,clip,w00,w01,w10,w11,w20,w21,x0,x1,x2 with literal values 2,0,2,-1,0.25,0,0.5,2,0.75,1,2,-1. There is no default argument/merge in either public evaluator. deriveIV63(value)/1 always evaluates the supplied replacement value, creating a fresh trace with prefix `quantization`.

Successful quantizationState returns a detached frozen null-prototype raw12 record in that order. Successful helper returns Object.freeze of exactly four own fields in order state,output,tensors,texts. It snapshots state,tensors,texts FIRST and then selects output from that saved tensors array, so output===the saved p_reconstructed_Y TensorRecord in tensors. Its zero-based position is tensors.length-37 (all six error families follow it). Freezing the helper outer object preserves this alias. A whole-object snapshot before selection would duplicate that alias; the actual code explicitly avoids this. No natives field.

Successful deriveIV63 returns snapshot of exactly five fields in order status,outputs,steps,tensors,texts; status is `defined`. Typed fault is exactly three fields status,code,reason; status `unavailable`. Only NumericalFault is captured; unknown errors retain identity and escape. No empty native tensor or zero-size tensor is created. A frame has exactly id,label,equation,explanation,inputs,outputs in that order (no state field). A tensor has exactly id,shape,axes,dtype,values,provenance,precision in that order. Snapshot objects have null prototypes and frozen detached children; arrays are frozen ordinary dense arrays. The outer helper is an ordinary frozen object. Neither public function returns the original caller record.

### Raw boundary, guard order, exact reasons and fault cutoff

Raw12 order is bits,mode,clip,w00,w01,w10,w11,w20,w21,x0,x1,x2. The ordinary Object.prototype or null prototype is required. Arrays, other prototypes, primitives and null are rejected. Reflect.ownKeys requires exactly those twelve keys and no symbols/extra/missing fields; input property order and enumerability are not restricted. ALL twelve descriptors are acquired, then inspected in raw order for own data values, before ANY numeric value guard. No getter is invoked; descriptor.value is captured once per field. ALL actual finite-number guards in raw order precede ANY numeric domain guard. Domains then run in raw order, including every weight and input even in zero groups. Finally evaluateQuantization checks the prefix type and ASCII syntax, before any trace frame. quantizationState has no prefix parameter. External proxy/collector exceptions are not disguised as NumericalFault.

Exact selected failures (interpolations use the names above):

- INVALID_INPUT: `state must be a plain object.`
- INVALID_INPUT: `state must have exactly bits, mode, clip, w00, w01, w10, w11, w20, w21, x0, x1, x2 as own fields.`
- INVALID_INPUT: `state.${field} must be an own data field, not an accessor.`
- NONFINITE: `state.${field} must be finite.` (unchanged platform finite requires typeof number AND Number.isFinite; numeric strings, booleans, bigint, boxed numbers and NaN/Infinity fail without coercion).
- INVALID_INPUT: `bits must be an integer in {2,3,4,8}.`
- INVALID_INPUT: `mode must be an integer in {0,1}.`
- INVALID_INPUT: `clip must be between 0.25 and 4.`
- INVALID_INPUT: `${field} must be between -4 and 4.` for all six weights and three x fields.
- INVALID_INPUT: `prefix must start with an ASCII letter and contain only ASCII letters, digits or underscores.` No newline, Unicode letter, empty prefix or coercion.
- RNE finite BEFORE domain: NONFINITE `roundTiesToEven input must be finite.`; INVALID_INPUT `roundTiesToEven input must be between -512 and 512.` Zero result is assigned canonical integer +0; operands are not canonicalized.
- UNAVAILABLE: `A nonzero calibration span produced a zero scale; choose a larger span or fewer bits.` This occurs AFTER the actual scale frame records rounded scale0, but BEFORE zero-point/cell division by that scale.
- Additional finite labels, in actual operation locations: calibration span, calibration scale, zero-point quotient, weight quotient, reconstructed weight, affine product, affine partial, error difference, error square, error SSE. Their NONFINITE reasons are `${label} must be finite.` They guard actual intermediates and do not reject finite gradual underflow.
- Private integer projection: INVALID_INPUT `${id} requires int32 integers.` after unchanged tensor shape/density/finite validation. No bitwise coercion or numeric conversion.
- Unchanged decoderTrace: INVALID_INPUT `Trace IDs must be nonempty and unique.` BEFORE operands; then its numeric/2 guard gives NONFINITE `${id}.inputs.${key} must be an actual finite number.` or `${id}.outputs.${key} must be an actual finite number.`; then UNSUPPORTED_SIZE `At most 512 operations are supported.` AFTER inputs then outputs are captured. Successful capture snapshots a frame, appends it, records its ID, and copies each output into trace.outputs as id_key. No frames are preallocated.
- Root collision guard: plain Error `IV63 output aliases must be unique.` before overwriting any primary summary/alias; unknown errors escape.

Unchanged tensor/5 source guards: rank1..4 and equal unique named-axis count (`${id}: name each of 1–4 axes uniquely.` / `${id}: each axis needs a unique name.`); dense dimensions/axes/values (`${label} must be dense; index ${i} is missing.`); each dimension1..64 and <=4096 cells (`${id}: dimensions 1–64 and at most 4096 elements required.`); exact storage length (`${id}: storage does not match dimensions.`); actual finite cell words (`${id}[${i}] must be finite.`). The authored shapes are all fixed, nonempty and well inside these bounds. Snapshot source errors remain TypeError, not unavailable: `Trace values must be finite, plain JSON data.`, `Cyclic trace state is unsupported.`, `Copy typed arrays to plain arrays before tracing.`, `Sparse trace arrays are unsupported.`

No collector callback precedes full raw/prefix preflight. The helper propagates faults and a caller with its trusted collector can inspect an actual partial prefix. Root faults discard the local collector and return only fault3, never a defined partial result. With a fresh ordinary collector, positive-span scale0 leaves 15 frames in global mode; 12 if per-output group0 fails; 22 if group1 fails after a completed nonzero group0, or 21 if group0 was a completed zero group. The failing group's fit/span/scale frames exist, but no failing-group zero-point/cell/count, whole-tensor count, affine/error or finish frame follows. These cutoff counts are manual source expansions, UNRUN.

### Frame IDs, exact input/output key order and computation order

Notation used only in this note: p is the actual supplied prefix; g is group index; gp means `${p}_g${g}`. Global members are [0,1,2,3,4,5]; per-output group0 [0,2,4], then group1 [1,3,5]. `cell=2*i+j`. Symbols p/g/i/j/cell are literal-template substitutions, not additional fields. G is number of groups, H number of nonzero groups, M number of cells in nonzero groups.

Frame sequence is exactly the following. Lists give ordered keys, not unordered sets. Every listed output gets a root alias in the same visit/key order.

| ID template | inputs keys in order | outputs keys in order |
| --- | --- | --- |
| p_inputs | raw12 order | Q,groups |
| p_clip_cell, cell0..5 | cell,original,clip | clipped,clippedFlag |
| gp_fit_cell, members order | group,cell,previousLower,previousUpper,clipped | lower,upper |
| gp_span | group,lower,upper | span,zeroGroup |
| gp_zero_policy, ZERO group only | group,lower,upper,span | scale,zeroPoint |
| gp_scale, NONZERO group only | group,span,Q | scale |
| gp_zero_point, NONZERO only after positive scale | group,lower,scale,Q | negativeLower,zeroRatio,roundedZero,zeroPoint |
| gp_policy_cell, ZERO members order | group,cell,clipped | code,reconstructed,saturated,lowEndpoint,highEndpoint,zeroPointCode |
| gp_quantize_cell, NONZERO members order | group,cell,clipped,scale,zeroPoint,Q | scaled,rounded,candidate,code,centered,reconstructed,saturated,lowEndpoint,highEndpoint,zeroPointCode |
| gp_counts, after its last cell | group,cells | clipped,saturated,lowEndpoint,highEndpoint,zeroPointCode |
| p_counts, after all groups | cells,groups | clipped,saturated,lowEndpoint,highEndpoint,zeroPointCode |
| p_path_i_j, path original then clipped then reconstructed; each j0 then1, each i0,1,2 | inputFeature,outputFeature,x,weight,previous | product,partial |
| ep_cell, error prefixes ep below, cells increasing | cell,reference,actual,previousSSE,previousMaxAbs | difference,square,absolute,squaredUnderflow,sse,maxAbs |
| finish, ROOT ONLY after all helper computation | bits,mode,groups,codeMax | sixteen summary keys below |

No placeholder scale/zero-point/nonzero-cell frames are emitted for zero groups. A zero group still emits real fit/span, assigned zero-policy and per-cell policy frames plus its actual decision-count frame. For nonzero cells, scaled=RN(clipped/scale), RNE(scaled) precedes candidate=rounded+zeroPoint, code integer clamp, centered=code-zeroPoint, reconstructed=RN(centered*scale). Q=2**bits-1 is a small exact VALUE. Fit lower/upper start +0 independently, preserve lower -0, and span is their actual subtraction. RNE uses floor, actual fraction=value-floor, comparisons with exactly0.5 and floor parity; no Math.round/epsilon/string/near-tie rule. Floor/fraction are internal decisions, not extra claimed tensor/frame fields. Ratios are bounded by510 under signed positive-scale proof and public RNE supports512.

Error prefixes in order: p_weight_clipping(original,clipped), p_weight_quantization(clipped,reconstructed), p_weight_total(original,reconstructed), p_output_clipping(originalY,clippedY), p_output_quantization(clippedY,reconstructedY), p_output_total(originalY,reconstructedY). First three visit weight cells0..5; last three output coordinates0,1. Each family computes its OWN direct subtraction/square/absolute/flag/SSE/maxAbs. Every affine product runs even with zero x/weight; every affine accumulator starts literal+0. Products and partials are stored row-major although evaluated j-major then i-major.

Primary root outputs, exactly16 in order: bits,mode,inputFeatures,outputFeatures,groups,codeMax,clipped,saturated,lowEndpoint,highEndpoint,zeroPointCode,expCalls,sqrtCalls,nativeElementaryCalls,frames,tensorCount. Dimensions are3,2; first-frame Q/groups are copied (not recomputed for summary); counts copy p_Counts; the three native counts are assigned0; frames=helper frame length+1 for finish; tensorCount=tensors.length. Output keys then append `${frame.id}_${outputKey}` for EVERY frame output including finish's sixteen copies. No inputs become aliases. No native cache/provider/output exists.

### Tensor order, shapes, axes, dtypes, precision and exact provenance

Every floating record is float64/precision8, every integer record int32/precision0. `F`/`I` below mean exactly those pairs. Values are ordinary dense numeric arrays. Axis spellings/case are exact. Raw is mixed roles despite float64 dtype: only its first two entries VALUE, the other ten WORD. All integer records are VALUE. All other floating tensor values are WORD, including policy constants and copies.

Initial six records in order (all IDs use p_):

| Suffix | Shape | Axes | Type | Exact provenance |
| --- | --- | --- | --- | --- |
| Raw | [12] | [RawField] | F | Captured raw12 in declared order: bits,mode VALUE; clip,all six weights,all three inputs WORD including -0. |
| X | [3] | [InputFeature] | F | Actual captured x0,x1,x2 words; one row-feature input, no bias. |
| WOriginal | [3,2] | [InputFeature,OutputFeature] | F | All six captured original weight words in w00,w01,w10,w11,w20,w21 row-major order; explicit transpose of column-weight notation. |
| WClipped | [3,2] | [InputFeature,OutputFeature] | F | Actual max(-clip,min(clip,w)) selections before calibration; original W remains unchanged. |
| ClipFlags | [3,2] | [InputFeature,OutputFeature] | I | Strict original<-clip or original>clip decisions; endpoints equal to clip are not clipped. |
| CellGroups | [3,2] | [InputFeature,OutputFeature] | I | Global mode maps all cells to group0; per-output mode maps output feature j to group j. |

Then each complete group's records in group order. N is6 globally or3 per output. IDs use gp_:

| Suffix | Shape | Axes | Type | Presence / exact provenance |
| --- | --- | --- | --- | --- |
| Members | [N] | [GroupCell] | I | Always. Actual row-major weight-cell indices in this calibration group, in fit and quantization visit order. |
| FitOperands | [N+1] | [FitOperand] | F | Always. Literal +0 followed by the actual clipped group words used by both ordered fit folds. |
| FitPartials | [N,2] | [GroupCell,FitBound] | F | Always. Actual lower,upper after each group member; retain lower -0 and upper +0 as produced. |
| Calibration | [4] | [CalibrationField] | F | Always. Saved lower,upper,span,scale WORDs. For a zero group scale=1 is an explicit assigned policy, not a division result. |
| ZeroGroup | [1] | [Scalar] | I | Always. Decision 1 for span==0, otherwise 0; this does not classify a positive-span zero-scale fault as a zero group. |
| ZeroPoint | [1] | [Scalar] | I | Always. Saved integer zero point; assigned 0 for a zero group, otherwise clamped actual RNE((-lower)/scale). |
| ZeroPointOperands | [2] | [ZeroPointOperand] | F | NONZERO only. Actual unary -lower and stored (-lower)/scale operands; no ideal rational quotient substitution. |
| RoundedZero | [1] | [Scalar] | I | NONZERO only. Actual nearest-even integer decision on the stored zero-point quotient, before clamping. |
| Scaled | [N] | [GroupCell] | F | NONZERO only. Actual clipped/scale binary64 quotient for each listed group member, before integer RNE. |
| IntegerStages | [N,4] | [GroupCell,IntegerStage] | I | NONZERO only. Actual rounded,candidate,code,centered integer decisions for each listed group member; RNE precedes zero-point addition. |
| Counts | [5] | [CountField] | I | Always, after optional arithmetic. Independently accumulated group counts: clipped,saturated,lowEndpoint,highEndpoint,zeroPointCode; occupancy does not imply saturation. |

For each zero group, the FOUR optional arithmetic tensors above are ABSENT, never placeholders or zero-dimensional tensors. Dense original/clipped/codes/reconstruction/group/decision evidence is retained. uncomputed has four reasons in suffix order ZeroPointOperands,RoundedZero,Scaled,IntegerStages, exact template `${gp}_${suffix}: omitted because this all-zero group assigns policy values without the corresponding arithmetic.` Mixed per-output records omit only the zero group's four tensors; nonzero group arithmetic remains complete.

Next four whole-tensor records, IDs p_:

| Suffix | Shape | Axes | Type | Exact provenance |
| --- | --- | --- | --- | --- |
| Codes | [3,2] | [InputFeature,OutputFeature] | I | Actual code integers restored to original row-major weight order; ordinary int32 records, not packed b-bit allocations. |
| WReconstructed | [3,2] | [InputFeature,OutputFeature] | F | Actual centered*scale words for nonzero groups; explicit policy +0 for zero groups, restored to original weight order. |
| CodeFlags | [3,2,4] | [InputFeature,OutputFeature,CodeDecision] | I | Per-cell saturated,lowEndpoint,highEndpoint,zeroPointCode flags; zero policy assigns 0,1,0,1. |
| Counts | [5] | [CountField] | I | Actual whole-tensor counts independently accumulated from cell decisions: clipped,saturated,lowEndpoint,highEndpoint,zeroPointCode. |

Then three affine blocks in original,clipped,reconstructed order, each these three records using p_path_:

| Suffix | Shape | Axes | Type | Exact provenance |
| --- | --- | --- | --- | --- |
| Products | [3,2] | [InputFeature,OutputFeature] | F | Actual x_i*weight_ij products, stored row-major; computation visits output feature then input feature. |
| Partials | [3,2] | [InputFeature,OutputFeature] | F | Actual running binary64 sums after each product; each output starts from literal +0. |
| Y | [2] | [OutputFeature] | F | Actual independently accumulated xW output for this path; no bias, FMA, reassociation or error-based reconstruction. |

Then six error blocks in prefix order listed in the frame inventory, six tensors each. Weight shape S=[3,2], axes A=[InputFeature,OutputFeature], L=6; output S=[2], A=[OutputFeature], L=2. IDs use ep_:

| Suffix | Shape | Axes | Type | Exact provenance |
| --- | --- | --- | --- | --- |
| Difference | S | A | F | Actual direct actual-reference binary64 differences, preserving signed zero; not a sum of rounded component differences. |
| Squares | S | A | F | Actual difference*difference binary64 products; zero squares can conceal nonzero residuals. |
| Absolute | S | A | F | Actual Math.abs of each saved difference, in the original weight or output units. |
| SquaredUnderflow | S | A | I | Flag 1 exactly when difference!=0 and its actual rounded square==0; otherwise 0. |
| ReductionPartials | [L,2] | [ErrorCell,ReductionField] | F | Actual running SSE,maxAbs after each cell in row-major weight or increasing output-feature order, from literal +0,+0. |
| Summary | [2] | [ReductionField] | F | Saved SSE,maxAbs; SSE has squared weight/output units and maxAbs has the original corresponding units. No square root or relative-error denominator. |

No serializer performs numerical replay. All tensors copy actual saved values; ordinal metadata and explicit constants are literal. The helper's selected output is p_reconstructed_Y, not any difference or summary. Root retains the same tensor order/content through snapshot; root does not expose a separate output TensorRecord object.

### Exact scale-zero partial-prefix expansion

The lead confirmed the direction of retaining the actual scale0 frame for later canonical/independent helper-fault binding. This is limited to the fault-prefix direction; it does not adopt the full public source/inventory or define a new captured-helper-fault envelope. The helper throws, so no helper4 return/tensor list/texts is fabricated. The caller's unchanged trusted collector alone retains frames and corresponding output aliases; root returns fault3 with no steps. Every case starts p_inputs, p_clip_0,p_clip_1,p_clip_2,p_clip_3,p_clip_4,p_clip_5 (seven frames). Exact continuations:

1. Global group0 scale underflow: p_g0_fit_0,p_g0_fit_1,p_g0_fit_2,p_g0_fit_3,p_g0_fit_4,p_g0_fit_5,p_g0_span,p_g0_scale. Total15 frames. Final inputs group,span,Q; final outputs scale=+0. No p_g0_zero_point or cell/group/global-count/affine/error/finish follows.
2. Per-output group0 scale underflow: p_g0_fit_0,p_g0_fit_2,p_g0_fit_4,p_g0_span,p_g0_scale. Total12 frames, same final ordered keys and absence.
3. Per-output group1 fails after a nonzero group0: p_g0_fit_0,p_g0_fit_2,p_g0_fit_4,p_g0_span,p_g0_scale,p_g0_zero_point,p_g0_quantize_0,p_g0_quantize_2,p_g0_quantize_4,p_g0_counts, then p_g1_fit_1,p_g1_fit_3,p_g1_fit_5,p_g1_span,p_g1_scale. Total22 frames. Group0 is complete; no group1 zero-point/cell/count or whole-tensor/affine/error/finish follows.
4. Per-output group1 fails after a zero group0: p_g0_fit_0,p_g0_fit_2,p_g0_fit_4,p_g0_span,p_g0_zero_policy,p_g0_policy_0,p_g0_policy_2,p_g0_policy_4,p_g0_counts, then p_g1_fit_1,p_g1_fit_3,p_g1_fit_5,p_g1_span,p_g1_scale. Total21 frames. The preceding zero group has no fictitious scale-division/zero-point/cell arithmetic frames; group1 is a genuine nonzero-span failure.

Partial collector output-alias counts, manually from the ordered frame outputs: global29; first per-output23; group1-after-nonzero71; group1-after-zero56. Derivation: first seven frames give14 aliases; each fit gives2, span2, scale1 (global14+12+2+1=29; first per-output14+6+2+1=23). A complete nonzero first group contributes6+2+1+4+30+5=48, a zero first group6+2+2+18+5=33; the second failing group adds6+2+1=9. Thus14+48+9=71 or14+33+9=56. No numerical execution or counter program was used.

### Frame prose literals (templates copied from actual source)

For every frame below the exact input/output keys and order are in the preceding frame table. This section supplies label / equation / explanation; substitutions use the actual source variable names. No extra frame kind or operation schema is implied.

p_inputs:
- label: `Capture all twelve validated raw controls`
- equation: `Q=2**bits-1; groups=(mode==0?1:2)`
- explanation: `All own data descriptors, then all finite operands, then all domains and finally the ASCII prefix were checked before this first frame. Weights use InputFeature,OutputFeature row storage.`

p_clip_cell:
- label: `Clip weight cell ${cell}`
- equation: `clipped=max(-clip,min(clip,original)); clippedFlag=(original<-clip||original>clip)`
- explanation: `Compare the original operand with the strict symmetric bounds. Equality is not clipping; preserve the original and selected clipped WORD including -0.`

gp_fit_cell:
- label: `Group ${group}: include cell ${cell} in calibration`
- equation: `lower=min(previousLower,clipped); upper=max(previousUpper,clipped)`
- explanation: `Both fit bounds start at literal +0 and visit group cells in input/row-major order. The lower bound can retain -0 while the upper is +0.`

gp_span:
- label: `Group ${group}: classify the actual span`
- equation: `span=upper-lower; zeroGroup=(span==0)`
- explanation: `Including zero makes span zero exactly for a clipped all-zero group. A positive span whose scale underflows is a different branch.`

gp_zero_policy:
- label: `Group ${group}: assign the explicit all-zero convention`
- equation: `policy: scale=1; zeroPoint=0`
- explanation: `These are assigned policy values, not a division or integer-rounding result. Uncomputed arithmetic tensors are omitted with saved reasons.`

gp_scale:
- label: `Group ${group}: divide the nonzero span by Q`
- equation: `scale=span/Q`
- explanation: `This is the actual stored binary64 quotient. If it is zero the computation becomes unavailable before any division by this scale; no epsilon or minimum-scale repair is allowed.`

gp_zero_point:
- label: `Group ${group}: round the stored zero-point quotient`
- equation: `negativeLower=-lower; zeroRatio=negativeLower/scale; roundedZero=RNE(zeroRatio); zeroPoint=max(0,min(Q,roundedZero))`
- explanation: `Integer nearest-even acts on the stored binary64 division result. Zero point and rounding decisions are small exact integers; the operand WORD signs are retained.`

gp_policy_cell:
- label: `Group ${group}: assign zero policy at cell ${cell}`
- equation: `policy: code=0; reconstructed=+0; saturated=0; lowEndpoint=1; highEndpoint=0; zeroPointCode=1`
- explanation: `The clipped cell is numerically zero. Code, reconstruction and decisions are assigned by the explicit policy; no scaled quotient, rounded integer, centered subtraction or dequantization product is claimed.`

gp_quantize_cell:
- label: `Group ${group}: quantize cell ${cell} using its stored quotient`
- equation: `scaled=clipped/scale; rounded=RNE(scaled); candidate=rounded+zeroPoint; code=max(0,min(Q,candidate)); centered=code-zeroPoint; reconstructed=centered*scale`
- explanation: `Round before adding the zero point, including negative halfway values. Strict candidate saturation differs from code endpoint occupancy. Reconstruction is this actual binary64 product.`

gp_counts:
- label: `Group ${group}: save the five decision counts`
- equation: `counts=sum(each actual cell decision in this group)`
- explanation: `Each decision is counted from its actual current cell; clipping, strict saturation and endpoint/zero-point occupancy remain distinct.`

p_counts:
- label: `Save whole-tensor decision counts`
- equation: `counts=sum(each actual cell decision across groups)`
- explanation: `These exact source decisions describe this quantizer, not measured hardware or model quality.`

p_path_i_j:
- label: `${path}: input ${i} contributes to output ${j}`
- equation: `product=x*weight; partial=previous+product`
- explanation: `Compute this binary64 product, then add to the saved running sum. Visit output features 0,1 and input features 0,1,2; include every zero product.`

ep_cell:
- label: `Error cell ${cell}: direct difference and independent reductions`
- equation: `difference=actual-reference; square=difference*difference; SSE=previousSSE+square; maxAbs=max(previousMaxAbs,abs(difference))`
- explanation: `Retain the original signed residual even if its square underflows. Every error family has its own subtraction, square, ordered +0 SSE fold and +0 maximum fold; no component sums manufacture total error.`

finish:
- label: `Save the actual quantizer source graph counts`
- equation: `output=quantization_reconstructed_Y; counts=quantization_Counts; nativeElementaryCalls=0`
- explanation: `Copy the saved whole-tensor decisions and source graph sizes after all three actual affine paths and all six direct error reductions. Source counts do not measure hardware speed, storage or model quality.`

### Text field order and exact values

Helper20/root23 keys in order. All arrays contain strings, not computed numeric answers.

1. rawFields: [bits,mode,clip,w00,w01,w10,w11,w20,w21,x0,x1,x2].
2. weightFields: [w00,w01,w10,w11,w20,w21].
3. modeNames: [perTensor,perOutputChannel].
4. fitBoundFields: [lower,upper].
5. calibrationFields: [lower,upper,span,scale].
6. zeroPointOperandFields: [negativeLower,zeroRatio].
7. integerStageFields: [rounded,candidate,code,centered].
8. codeDecisionFields: [saturated,lowEndpoint,highEndpoint,zeroPointCode].
9. countFields: [clipped,saturated,lowEndpoint,highEndpoint,zeroPointCode].
10. affinePaths: [original,clipped,reconstructed].
11. errorFamilies: [clipping,quantization,total].
12. reductionFields: [sse,maxAbs].
13. groupPolicies: one of these exact templates per group in group order: `${gp}: all-zero policy; scale=1, zeroPoint=0, codes=0, reconstructed=+0 assigned; no scale division, zero-point division/RNE, cell division/RNE or arithmetic dequantization executed.` OR `${gp}: nonzero calibration; actual span/Q, (-lower)/scale, integer nearest-even then zero-point clamp; every cell divides by the stored scale, rounds before adding zeroPoint, clamps, centers and multiplies.`
14. uncomputed: empty for all-nonzero groups; four strings per zero group in group/suffix order with the exact omission template above. An empty string array is permitted, never an empty tensor.
15. rawPolicy: `Exactly twelve own data descriptors are captured before all finite guards, all finite guards before any domains, then prefix last; no coercion, getters, merge or reread. bits/mode are VALUE; all ten remaining raw floats and their copies are WORD including -0.`
16. roundingPolicy: `Actual stored binary64 quotient first; nearest represented integer with exact ties to even, including negative halves; integer zero canonical +0. Never Math.round, epsilon, decimal preprocessing or RNE(scaled+zeroPoint). Public RNE input bound [-512,512].`
17. zeroPolicy: `Zero span assigns scale1,zeroPoint0,codes0,reconstructed+0 without fictitious division/RNE/dequantization arithmetic. Per-group absent tensors and reasons are saved in uncomputed. A nonzero span producing scale0 throws UNAVAILABLE before division by that scale.`
18. arithmeticPolicy: `All floating arithmetic is separately binary64 RN-even with gradual underflow. Three complete affine paths independently compute every product then ordered +0 accumulation; all cell/feature orders and WORD signs are retained. No native elementary calls.`
19. errorPolicy: `Three direct weight differences and three direct output differences each own their squares, absolutes, underflow flags and ordered SSE/maxAbs reductions. SSE uses squared units, maxAbs original units. No sqrt, relative norm, tolerance or inferred total from components; SSE0 is numeric zero, not WORD identity.`
20. limitsPolicy: `Isolated authored weight-only affine xW toy, not a quantized transformer, training run, integer hardware kernel or packed allocation. No speed, RAM, latency, throughput, quality, perplexity or deployment claim. No model/API/download or hidden computation.`
21. tracePolicy, root only: `Exact unchanged decoderTrace alias. Empty/duplicate IDs fail before finite operands; the 512-frame cap follows operand capture. Frames are detached finite six-field snapshots. Full raw/domain/prefix preflight precedes the first frame; a positive-span zero-scale fault retains only the actual collector prefix. Every saved frame output is copied to root outputs as frameId_key.`
22. summaryPolicy, root only: `All sixteen primary summary fields and their finish aliases use VALUE choices, dimensions, decisions or source counts. Raw tensor fields0,1 use VALUE and fields2..11 WORD. Other floating operands/results/copies use WORD including -0; explicitly structural integers use VALUE. Helper output is the very same saved reconstructed_Y TensorRecord in its tensors list. No natives field or empty-native tensor.`
23. validationPolicy, root only: `SOURCE IMPLEMENTATION ONLY. All checks UNRUN under the human FluxGeo hold: imports, numerical references/oracles, fixture generation, tests, typecheck, build, browser, accessibility, offline and performance. Source inventory requires owner adoption; runtime validation and chapter acceptance remain pending.`

### Complete WORD/VALUE and copy policy

VALUE: bits/mode everywhere (mode -0 compares as choice0 without forced float-word rewrite); Q/codeMax, dimensions/groups/cells/group/indices/axis ordinals; RNE's floor/parity/rounded integer result, roundedZero, zeroPoint, candidate, code, centered; zeroGroup/clipping/saturation/occupancy/squaredUnderflow flags; all decision/source counts; every int32 tensor cell; all sixteen root summary fields and finish output/input fields. Labels/metadata/string arrays are literal exact text rather than float comparisons. Internal integer addressing and count accumulation remain small exact VALUE arithmetic.

WORD: all ten non-choice raw fields, state copies, p_Raw entries2..11, all six original/clipped/reconstructed weights and their copies into fit/matvec/error records; all three x values and repeated affine operands; clipped bounds, previousLower/previousUpper, lower/upper/span/scale/negativeLower/zeroRatio/scaled; reconstructed floating values even when numerically integer; affine previous/product/partial/output; error reference/actual/difference/square/absolute/previousSSE/previousMaxAbs/sse/maxAbs. Every copy into tensor storage, trace inputs/outputs, trace.outputs, root frame-output aliases, snapshot records and output Y preserves that role and float word. The helper state and root summary may have distinct zero-sign comparison roles for mode; ten raw floating fields never lose WORD status merely because a numerical value is an integer.

Literal floating +0 seeds in both fit bounds, each affine running accumulator, SSE/maxAbs folds and FitOperands[0] are WORD. A lower fit bound may become -0 through Math.min; upper Math.max preserves +0. Unary negativeLower may be -0 when lower is +0. Quotient -0 remains a WORD; RNE result0 is canonical VALUE +0. Zero policy scale1 and reconstructed+0 are assigned WORD values, while policy zeroPoint/code/flags are VALUE. Nonzero centered integer0 multiplied by positive scale produces the actual floating reconstruction; no blanket sign normalization follows. Math.abs legitimately produces +0. Difference square underflow is flagged from the nonzero residual even when its square and SSE are +0. Numeric zero SSE never proves WORD identity.

Counts are computed separately for each group AND the whole tensor from actual current per-cell flags; whole counts do not reuse sums of group tensor records. Saturation means candidate<0||candidate>Q, occupancy code==0/Q, zero-point occupancy code==zeroPoint; they are not inferred from one another. Default global counts are manually [0,0,1,1,3], per-output default [0,0,1,2,1]. All-zero counts [0,0,6,0,6] are ordinary policy decisions; no unavailable computation is reported as a successful zero count result.

### Manual actual source counts and branch inventory — no counter execution

Definitions: G=1 global or2 per-output; H=number of NONZERO groups; M=number of cells in nonzero groups. Global H1 implies M6, global H0 implies M0; per-output M=3H. These formulas apply only to successful COMPLETE helper/root records with a fresh empty collector. Existing collector prefixes contribute their own frames/aliases and can hit duplicate-ID/cap guards; no arbitrary reused-collector size is claimed. Fault3 has no complete helper tensors/texts/output record.

- Helper frames =62+3G+H; root frames =63+3G+H. Base62 is input1+clipping6+fit6+cell6+whole-count1+affine18+error24. Each group adds span1, scale-or-policy1, group-count1; each nonzero group adds zero-point1. Zero cells replace quantize frames one-for-one by policy frames.
- Tensors =55+7G+4H. Base55 is initial6+post-group4+affine9+error36. Each group has seven common tensors; only nonzero groups have four arithmetic tensors. Float tensors44+3G+2H; integer tensors11+4G+2H.
- Tensor scalar cells =302+12G+3H+5M. Initial six total39. A group of N members has common4N+12 cells (Members N, FitOperands N+1, FitPartials2N, Calibration4, ZeroGroup1, ZeroPoint1, Counts5); its four nonzero extras add5N+3. All groups together have N-sum6, so common24+12G plus extras3H+5M. Post-group cells41=6+6+24+5. Affine cells42=3*(6+6+2). Error cells156=3*(6+6+6+6+12+2)+3*(2+2+2+2+4+2). Thus39+24+41+42+156=302 plus variable terms.
- Helper output aliases =247+9G+3H+4M. Inputs frame2, clipping12, fit12, span2G, zero policies2(G-H), nonzero scales H, zero-points4H, zero-cell policy outputs6(6-M), nonzero-cell outputs10M, group-count5G, whole-count5, affine36, error144. Root outputs =279+9G+3H+4M: add16 primary summary entries plus16 finish aliases. Output ordering is the sixteen primaries then the full frame/output traversal; each frame-output value is copied once into that traversal.
- Helper texts20/root texts23, regardless of branch. groupPolicies has G strings; uncomputed has4(G-H) strings. Root/helper public envelope sizes5/4; fault3; frame6; tensor7. No natives return field.
- Actual RNE calls =H+M (one per nonzero-group zero quotient and nonzero cell). Floating divisions =2H+M (scale, zero ratio, cells). Floating multiplications =42+M (18 affine products +24 error squares +M reconstructions). These are manually read source-graph counts, not timing/instruction measurements. No scale/cell division, RNE or centered-product reconstruction occurs for zero groups. Exp/sqrt/log/native elementary calls are0 in EVERY branch.

| Successful case | G,H,M | Helper frames | Root frames | Tensors | Tensor cells | Helper aliases | Root outputs | Helper/root texts |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Default / global nonzero | 1,1,6 | 66 | 67 | 66 | 347 | 283 | 315 | 20/23 |
| Global all zero | 1,0,0 | 65 | 66 | 62 | 314 | 256 | 288 | 20/23 |
| Per-output both nonzero | 2,2,6 | 70 | 71 | 77 | 362 | 295 | 327 | 20/23 |
| Per-output mixed | 2,1,3 | 69 | 70 | 73 | 344 | 280 | 312 | 20/23 |
| Per-output both zero | 2,0,0 | 68 | 69 | 69 | 326 | 265 | 297 | 20/23 |

All rows were expanded manually from the final literal source, not produced by an import/AST/parser/counter/script. Max complete root frames71 is below the unchanged512 cap. Maximum tensor rank3; max dimension12 for Raw; maximum single tensor cells24 for CodeFlags or a global IntegerStages record. No generated fixture, automated enumeration, source hash or execution result is asserted.

### Manual mathematical anchors carried into final source review

The independent FIRST worksheet above remains the default authority anchor: global scale1/zp1, Wr=[[-1,0],[0,0],[2,1]], original/clipped y=[-3,1/2], reconstructed y=[-3,-1], weight total SSE3/8/maxAbs1/2 and output total SSE9/4/maxAbs3/2. Clipping-family differences, squares, SSE/maxAbs are numerically0 here; quantization and total families happen to agree numerically because clipping is inactive on these operands, but the source genuinely computes them separately. Per-output defaults restore the numerical original W/output with zero weight/output SSE. All stated defaults are conditional small-dyadic arithmetic, not observed runtime output.

Halfway integer anchors: RNE(-2.5)=-2, RNE(-1.5)=-2, RNE(-0.5)=+0, RNE(0.5)=+0, RNE(1.5)=2, RNE(2.5)=2. With zp1, RNE(0.5)+1=1 differs from RNE(0.5+1)=2. Public RNE validates actual finite number before [-512,512]; quotient -0 is retained as a WORD while its integer result is VALUE0.

Cancellation intervention and stored-scale counterexample are in the independent FIRST section and signed owner derivation. No exact-real Fraction code is substituted for the actual stored-scale/division path. In the dyadic saturation example per-output W=[[-3/2,0],[0,0],[3/2,0]], clip>=3/2, bits2, x=[1,1,1], nonzero-column scale1/zp2 gives codes0,2,3 and Wr=-2,0,1, including candidate4 clipped to3; original output0/reconstructed-1. The other column is explicit zero policy. Whole counts manually [0,1,4,1,4]. Reconstruction below the calibration lower endpoint is permitted by this affine zero-point policy; this example is not input clipping. No extra endpoint tensors or endpoint-native computations were invented.

For a positive minimum-subnormal span and Q3, actual span/Q rounds+0 and is unavailable before zero-point division, not all-zero policy. Positive subnormal scales remain valid finite scales. Every nonzero error residual remains saved even when its square rounds+0; its SquaredUnderflow flag is1. No epsilon, minimum-scale repair, zero-sign blanket normalization or relative denominator disguises such boundaries. All these anchors remain UNRUN.

### Actual static import closure, invoked call graph, caches and check graph

The literal static runtime import closure from iv63.ts comprises eight source modules, manually traced through import declarations:

1. src/parts/p15/model/iv63.ts.
2. src/parts/p15/model/quantization.ts.
3. src/parts/p15/model/decoder.ts (ONLY decoderTrace is invoked by this packet).
4. src/platform/numerics.ts (NumericalFault, finite, tensor).
5. src/platform/trace.ts (snapshot).
6. src/parts/p06/model/heads.ts, imported by unchanged decoder.
7. src/parts/p07/model/components.ts, imported by unchanged decoder and ffn.
8. src/parts/p07/model/ffn.ts, imported by unchanged decoder.

The last three are ordinary transitive module dependencies of the required exact alias, NOT quantization kernels or called tasks. No project module was actually imported/executed. `import type { TextResult } from '../../p09/model/text'` and TensorRecord/DecoderTrace types are erased type references, not additional runtime numerical dependencies. Numerics imports none; trace's NumericalResult import is type-only; heads/components depend on numerics and ffn also on components. There is no dynamic import, module discovery, AST parsing, TS extraction, Python provider or runtime loader authored here. Static source closure is distinct from mathematical call closure.

Actual call graph:

- deriveIV63/1 -> quantizationTrace alias -> decoderTrace/0 (fresh collector); evaluateQuantization/3; collector.add/6 finish; snapshot. Root aliases are saved scalar copies with a collision guard.
- evaluateQuantization/3 -> quantizationState/1 -> finite/2 and snapshot; preflight prefix; actual clip/fit/scalar quantization loops; roundTiesToEven/1 -> finite/2 and private invalid/1; integers/5 -> tensor/5 and integer-domain guard; affine/5 three times; errors/6 six times; final snapshot and alias selection. Scalar Math.floor/min/max/abs are specified deterministic decisions/operations, not native exp/sqrt/log leaves.
- affine/5 -> finite/2, trusted collector.add/6, tensor/5. errors/6 -> finite/2, Math.abs/max, trusted collector.add/6, tensor/5 and integers/5.
- Unchanged decoderTrace/0's add/6 -> private invalid/1, private numeric/2 for each input then output, snapshot. Unchanged tensor/5 -> private requireDense/2 and finite/2. NumericalFault constructor has2 parameters. snapshot declares2 parameters with only value required (ancestors has a default); it is recursively called for finite plain-data copies. Arity descriptions are read from declarations, never introspected with Function.length.
- No decoderBlock/evaluateDecoder, attention, featureNorm, FFN, stableSoftmax, exp/sqrt/log, canonical producer, independent verifier, old task checker or check hook is called as IV63 computation.

Caches: NONE authored. No memoization, native-result cache, stored public baseline, fixture cache, replay provider, global numeric state or hidden mutable quantizer cache. Each evaluation owns its arrays, counts, policies and immutable copies. The unchanged trace owns fresh outputs/steps and a fresh Set of used IDs; snapshot owns temporary ancestor Sets for cycle rejection. Those are per-call bookkeeping, not cached numerical authority. Source modules/default constants follow normal language import semantics; no custom loader/module-cache manipulation is implemented.

Named new check/test/helper-hook entry points: ZERO. Public math helpers are not self-checks. Ordinary runtime guards remain active without assertions or a test invocation; no check runs on import or query. This Role A packet adds no tests, fixtures, oracle or Python file under its exclusive three-file scope. Required independent test/authority and canonical work belong to the separately dispatched owner lanes, after ACTUAL final source adoption. The signed intended canonical closure is newiv63.py -> newquantization_reference.py -> read-only decoder_reference.py; intended independent closure newiv63_exact.py -> newquantization_authority.py -> read-only decoder_authority.py -> read-only generalization_authority.py. These other files were neither read nor authored by Role A and their implementations/entry-point contracts are NOT certified by this note. No generated public baseline or guessed verifier/helper-fault binding is supplied.

### Source scope, limitations, pending work and bounded STOP

Exact writes in this packet: src/parts/p15/model/quantization.ts; src/parts/p15/model/iv63.ts; documentation/parts/p15/E_AUTHOR_NOTES.md. The initial FIRST note preceded implementation-source reading; actual computation preceded wrapper and inventory. Existing new-helper callers were searched as plain source text before implementation; no prior matches were returned in the scoped Part/test sources. No caller/test/fixture/config/export barrel or shared file was edited. Owner integrates actual UI/canonical/independent bindings and tests after adopting this concrete source, rather than this worker guessing them. No UI/Python/tests/shared write was made. No external service or source was used.

Fixed bounds are exactly six row-feature weights, three input features, two output features, the four bit choices and the two grouping choices. This is a complete tiny scalar weight-quantization/affine/error computation. It has no generic tensor API, model importer, model quality measurement, packed allocation, decoder/generation/training adaptation, hardware benchmark, norm/sqrt/relative-error metric, zero-point-family selector or clipping-off switch. Symmetric clip at the chosen positive threshold is always applied as signed. The source does not compute optional exact-real endpoint-bound/norm analyses from the unsigned preparation, nor fabricate their tensors. No additional feature, dependency or abstraction was added.

Owner action required: adopt/revise the complete actual source and this literal inventory, obtain independent full numerical/public-binding review, integrate authorized consumers, then validate only after explicit human FluxGeo release. Source counts and hand anchors do not prove compilation, Python/TS WORD parity, independent oracle behavior, callback/fault serialization, UI/a11y/offline integrity or runtime acceptance. No owner adoption/full source review is claimed here; the only lead confirmation recorded is the intentional actual scale0 partial-prefix direction. There is no mathematical blocker known from this author's bounded manual inspection; unexecuted implementation risk remains.

All checks UNRUN, including numerical scratch, project imports/runtime discovery, AST/parser/introspection/counters, NumPy/Fraction/Decimal programs, canonical/independent references, fixture generation, assertions/self-checks, tests, TS/typecheck, build/install/server, browser/screenshots/accessibility/offline, benchmarking/profiling/training, source-hash checks and Git. Only literal source/prose reads, manual arithmetic and literal writes/patches were used. Native elementary calls executed0; project numerical runs0; Git/goals/app-thread messages/agents spawned/resumed/delegated/nested0. Global lead concurrency and supplied baseline hashes/counters were not independently queried. No acceptance/source-chapter increment, commit, IV64 application, publication or release was made.

Bounded packet complete; STOP after saving this inventory. No wait for adoption, no guessed downstream binding, no agent messaging or further work packet.

**IMPLEMENTATION COMPLETE — UNVALIDATED — OWNER VALIDATION REQUIRED**
