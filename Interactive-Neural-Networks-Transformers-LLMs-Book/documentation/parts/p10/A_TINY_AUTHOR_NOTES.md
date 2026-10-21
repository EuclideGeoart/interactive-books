# IV43 Role A — FIRST actual numerical inventory

SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED.

This FIRST inventory describes the physically written `src/parts/p10/model/tiny.ts` and `src/parts/p10/model/iv43.ts`, before final UI work. It is submitted for the owner's full read/adoption and relay to B/D. No tests, discovery, authored-module imports, numerical scratch, references, Python/NumPy, TS, build, browser, fixtures, training or benchmark ran. The only Python use was stdlib text editing. Zero nested agents; no Git mutation or other-path write. UI/control/exercise files are not yet written at this checkpoint.

## Scope and dependent owners

A owns only the two numerical files, `src/parts/p10/IV43Lab.tsx`, `src/parts/p10/TinyLanguageView.tsx`, `src/parts/p10/tinyControls.ts`, and this note. B owns canonical Python matching; D owns independent authority/fixtures/unit/V3/V5 sources; C owns chapter/raw Python display; lead owns shared renderer/registry/manifests/ledger/Git. No changes to old p10a helpers/UI, other Parts, IV08/25 or Books I–III. D's independent-FIRST math note was read before production authoring. The owner settled the numeric-ID fault policy below during source review.

## Actual public API and helper closure

`tiny.ts` exports `ALL_IDS`, `TINY_NUMERIC_DEFAULTS`, `tinyParameters(state: Record<string,number>)`, `tinyState(state: unknown)`, `forwardTiny(parameters: Record<string,number>, inputIDs: number[], trace: ComponentTrace): TinyForward`, and `componentTrace` re-exported as `tinyTrace`. It exports types `TinyDistribution` and `TinyForward`. `iv43.ts` exports `DEFAULT_IV43` and `deriveIV43(state: TextState): TextResult`. No new option/framework or implicit stopping policy exists.

`tinyState` returns own keys `text,numeric`; numeric contains all 26 validated numeric fields in declared order. `forwardTiny` throws NumericalFault on invalid boundaries and appends every actual numerical step to the supplied trace. It neither reads text nor receives targets. It permits active EOS512 as observed input, including a prefix containing EOS before another observed ID. Its immutable detached return has exact own order `T,V,classIDs,inputIDs,inputRows,rows,tensors`. `rows` has T `TinyDistribution` objects, each with own order `logits,max,shifted,terms,denominator,logS,lse,probabilities,nextRow,nextID,nextProbability`. Full distributions, not only logits, are part of the actual numeric API. Trace is an explicit accumulator; callers create `tinyTrace()` and inspect that accumulator separately. No invented default trace is dropped.

Actual reused TS closure: `platform/numerics.ts` (finite/bounded/NumericalFault/tensor/unavailable), `platform/trace.ts` (snapshot), `p06/model/heads.ts` (OUTPUT_HEAD_DEFAULTS, projectHeads, attendHeads, joinHeads), `p07/model/components.ts` (componentTrace, featureNorm, sameShapeAdd), `p07/model/ffn.ts` (feedForward), `p09/model/text.ts` (EOS/integerTensor/textTrace/textResult + types), `p09/model/bpe.ts` (encodeBounded/trainBPE/encodeBPE/decodeBPEIDs and constants/types), transitively `p09/model/unicode.ts`. NO old p10a numerical import. The wrapper recomposes the actual IV39 helper pipeline with the same complete evidence; it does not independently guess token IDs or call a second discarded tokenizer.

## Exact raw state and validation precedence

`DEFAULT_IV43` order, all 27 own data fields:

```
text='ab', merges=0,
e00=1,e01=0,e10=0,e11=1,e20=0,e21=0,e30=.5,e31=.5,e40=1,e41=1,
u00=1,u01=0,u02=0,u03=0,u04=0,u10=0,u11=1,u12=0,u13=0,u14=0,
b0=0,b1=0,b2=0,b3=0,b4=0
```

`TINY_NUMERIC_DEFAULTS` is the identical ordered suffix starting at merges. There are 25 real parameters, plus merges. E and U each have ten raw entries, bounds [-2,2]; five biases have bounds [-4,4]. Merges is integer0..2. Plain or null-prototype object only; exactly those own names, no symbol/extra/missing/accessor. Inspect ALL descriptors before reading any field. Then require actual string `text`, then numeric finite/type/domain checks in declared suffix order, including every inactive parameter. No coercion or boolean acceptance. Only then interpret text. `tinyParameters` uses the exact 26-field suffix boundary and order, before validating observed IDs.

Fault inventory, exact current reasons (interpolation is literal runtime substitution):

- Bad raw container: INVALID_INPUT, `Provide a plain object with exactly the named data fields.`
- Raw missing/extra/symbol: INVALID_INPUT, `Provide every own field and no extra or symbol fields, including inactive parameters.`
- Raw accessor/missing descriptor: INVALID_INPUT, `{key} must be an own data field, not an accessor.`
- Nonstring text: INVALID_INPUT, `text must be an actual string, without coercion.`
- Any nonnumber/nonfinite numeric parameter: NONFINITE, `{key} must be finite.` BigInt/bool/string are not converted.
- Finite invalid merges: INVALID_INPUT, `merges must be an integer from 0 to 2.`
- Finite out-of-bound E/U/bias: INVALID_INPUT, `{key} must be between {min} and {max}.`
- Nonarray inputIDs: INVALID_INPUT, `inputIDs must be an actual dense array.`
- Empty numeric context: UNAVAILABLE, `Numeric forward requires at least one observed input token.`
- Numeric context >3: UNSUPPORTED_SIZE, `Numeric inputIDs must contain at most 3 observed tokens.`
- ID array extras/symbols: INVALID_INPUT, `inputIDs may have only dense indexed entries and length.`
- ID hole/accessor: INVALID_INPUT, `inputIDs[{t}] must be an own data entry, not a hole or accessor.`
- Every invalid ID entry (bool/string/NaN/Inf/noninteger/inactive): INVALID_INPUT, `inputIDs[{t}] must be an active public model ID.`
- Text >6 UTF16 units: UNSUPPORTED_SIZE, `text: more than 6 UTF-16 units exceeds the 6-byte model input bound.` BEFORE Unicode/alphabet semantics.
- Within6 units, strict old UTF8 encoding validates all surrogates first. INVALID_INPUT reasons retained: `Unpaired high surrogate at UTF-16 offset {offset}.` / `Unpaired low surrogate at UTF-16 offset {offset}.`
- Actual bytes >6: UNSUPPORTED_SIZE, `text: the actual UTF-8 encoding exceeds 6 bytes.` BEFORE alphabet.
- Unsupported byte/alphabet: UNAVAILABLE, `This toy model supports only raw a and b letters; no normalization, unknown token or truncation is applied.`
- Empty text: UNAVAILABLE, `Empty text has no observed first token and no conditional target.` AFTER all raw numeric validation.
- Actual BPE context >3: UNSUPPORTED_SIZE, `The actual BPE sequence exceeds 3 observed input positions; change text or merges explicitly.`
- Defensive round-trip mismatch: INVALID_INPUT, `Actual BPE reconstructions did not equal both original strings.`
- Defensive inactive target: INVALID_INPUT, `Every shifted target must be an active model class.`

Old BPE/helper/tensor/trace faults propagate unchanged. Numeric intermediate finite guards are retained. Numeric kernel faults throw; wrapper faults become the complete immutable `{status,code,reason}` envelope, with no outputs/steps/tensors/texts. `textTrace` guards int32 operands; componentTrace guards every scalar finite and the 512-step ceiling. No partial successful data escapes a fault.

Manual boundary examples, NOT executed: ababab,k0 -> T6 size fault; k1 -> [256,256,256,512],T3,V4; k2 -> [257,256,512],T2,V5. bbbbbb,k2 still T6 size fault. Seven UTF16 units (even with a malformed surrogate) fault size first. Two foxes have4 units/8 bytes, fault size before alphabet. Three é have3 units/6 bytes, alphabet UNAVAILABLE. An unpaired surrogate within6 units is INVALID_INPUT. Empty+invalid inactive numeric parameter reports the numeric fault first.

## Root, summaries and metadata order

Defined wrapper own order is exactly `status,outputs,steps,tensors,texts`, from `textResult`, then recursively detached/frozen by `snapshot`. Every nested record/array is copied; result cannot alias caller state, helper tensors or the mutable trace accumulator. Numerical result tensors have exact own order `id,shape,axes,dtype,values,provenance,precision`. Steps have `id,label,equation,explanation,inputs,outputs`; no state/string operands.

First 28 scalar summary keys in exact order:

```
validCount,lossSum,meanNLL,perplexity,
classCount,actualMerges,contextLength,B,D,H,Dk,Dv,hiddenWidth,byteBound,
nextRow,nextID,nextProbability,
tokenizer_corpusBytes,tokenizer_byteCount,tokenizer_actualMerges,
tokenizer_tokenCount,tokenizer_requestedMerges,tokenizer_corpusTokens,
tokenizer_eos,tokenizer_byteBound,tokenizer_vocabularyItems,
tokenizer_corpusEqual,tokenizer_equal
```

Then append EVERY step output in actual step/output insertion order, key `{step.id}_{outputKey}`. No truncation. Outer byteBound=6; deliberately retained old helper `tokenizer_byteBound=24`, tokenizer setup mergeBound=4. Outer validation restricts merges<=2 and bytes<=6 before valid helper results are published. Retain helper facts rather than falsifying old helper constants. `classCount=3+k` is distinct from `tokenizer_vocabularyItems=257+k`. Next metadata describes the final row's computed-logit winner, NOT a teacher-forcing input or generation run.

Texts exact own order:

1. `input` raw text; `decoded` actual strict reconstructed target text.
2. `objective`: `Conditional continuation through EOS given the first encoded piece; no probability for that first piece.`
3. `gradientScope`: `Analytic readout U/bias derivatives with decoder features fixed; no embedding/full-block gradient, optimizer update or training.`
4. `modelVocabulary`: [`0: a / ID97`,`1: b / ID98`,`2: EOS / ID512`,`3: ab / ID256`,`4: abab / ID257`]. This is the FULL model row map, not five active probabilities.
5. Prefixed actual IV39 text fields: `tokenizer_corpus,tokenizer_input,tokenizer_corpusDecoded,tokenizer_decoded,tokenizer_corpusLabels,tokenizer_corpusExpansions,tokenizer_targetLabels,tokenizer_targetExpansions,tokenizer_ruleLabels,tokenizer_ruleExpansions,tokenizer_trainingStop`.

Their string/list constructions are the actual IV39 constructions: corpus abab; reconstructed strings from decodeBPEIDs; labels `ID {id}, bytes {JSON expansion}` or `ID 512: EOS (explicit control), bytes []`; expansions JSON byte arrays; rule labels identical non-EOS format. Empty rule lists remain empty STRING lists, without empty numeric tensors. TrainingStop is `Zero merges requested: no training round or pair selection occurs.` for k0, otherwise `Requested merge budget completed.` for the fixed corpus (the original defensive early-stop branch is retained).

## Complete ordered step inventory

All loops below are increasing/left-to-right. `I` and `O` list own input/output key order. Inherited literal labels/equations/explanations are retained from the named source helper; the complete literal definitions are read in those read-only sources. Every float/bool/index operand in a StepRecord is an actual finite NUMBER; raw strings live only in texts/starting-input UI. Bool flags use numeric0/1 inside steps. Tensor allowed uses true/false.

1. `setup`: I=all26 numeric raw fields. O=`utf16Units,byteBound,eos,corpusUnits`.
2. ALL tokenizer steps, each with ID `tokenizer_{originalID}`, with original operands/results/literal prose unaltered:
   - `setup`: I=`requestedMerges,eos`; O=`corpusUnits,corpusScalars,utf16Units,scalarCount,byteBound,mergeBase,mergeBound,EOS`.
   - `corpus_scalar_i` then `source_scalar_i` for each scalar. I=`scalarIndex,utf16Offset,utf16Width,codePoint,unit0[,unit1]`; O=`byteOffset,byteWidth,payload0..,byte0..`. Accepted model inputs are ASCII, so one payload/byte per scalar.
   - For each training rank r: all `train_count_r_position` (I=`rank,position,left,right,countBefore`; O=`countAfter,distinctPairs`), all `train_compare_r_candidateIndex` in numeric tuple order (I=`candidateIndex,left,right,frequency,bestLeft,bestRight,bestFrequency`; O=`take,frequencyGreater,frequencyEqual,lexSmaller,bestLeft,bestRight,bestFrequency`), `train_select_r` (I=`rank,currentLength,candidateCount`; O=`id,left,right,frequency`), `train_rule_r` (I=`id,left,right,leftWidth,rightWidth,leftByte0..,rightByte0..`; O=`byteWidth,byte0..`), all `train_replace_r_position` scans.
   - `train_replace` and later `encode_replace`: I=`rank,position,inputLength,left,right,newID,currentID,nextID,outputLength`; O=`matched,id,consumed,nextPosition,outputLength`. Positions are actual scans, matches consume2; no overlap or hidden step is dropped. Original -1 nextID is a documented absence sentinel.
   - For each learned rank, all `encode_replace_r_position`; then `target_eos` (I=`index,eos`; O=`id`).
   - `corpus_expand_i` (I=`index,id`; O=`byteOffset,byteWidth,byte0..`), then `corpus_decode_i`; then `target_expand_i`, `target_strip_eos` (I=`index,id`; O=`stripped`), then `target_decode_i`.
   - UTF8 decode I=`scalarIndex,byteOffset,byteWidth,byte0..`; O interleaves `payloadj,accumulatorj` for each byte, then `codePoint,utf16Width,unit0[..]`. All accepted text is one-byte ASCII; learned piece expansion is still fully traced before reconstruction.
   - `roundtrip`: I=`corpusOriginalUnits,corpusDecodedUnits,corpusDecodedByteCount,originalUnits,decodedUnits,decodedByteCount`; O=`corpusTokens,tokenCount,corpusEqual,equal`.
   - Fixed corpus k<=2 never invokes `train_stop`; generic helper's defensive step remains unchanged if its boundary were ever reused elsewhere.
3. `class_map`: I=`actualMerges,vocabularyItems`; O=`classCount,id0..id(V-1)`.
4. `input_t` for all t: I=`t,inputID`; O=`inputRow,x0,x1`.
5. LN1 for all t, `ln1_t_statistics`: I=`x0,x1,epsilon`; O=`sum,mean,centered0,centered1,square0,square1,squareSum,variance,variancePlusEpsilon,denominator`; then `ln1_t_feature_d` for d0,1: I=`d,source,denominator,gamma,beta`; O=`normalized,scaled,value`.
6. `heads_setup` (projectHeads): I is COMPLETE OUTPUT_HEAD_DEFAULTS insertion order, overridden B1,T,H1,Dk2,Dv2,mode1,shift0, active identity Q/K/V/WO and active x0td=LN1. No old raw-state validator clips derived inputs. O=`B,T,D,H,Dk,Dv`. Fixed inactive helper defaults are disclosed, not editable raw fields.
7. `heads_project_Q_0_t_0_f` all t/f, then K, then V: I=`b,t,h,f,x0,x1,w0,w1`; O=`product0,product1,value`.
8. For Q then K then V: `heads_reshape_ID` I=`B,T,H,F,features,elements`; O=`elements`; then `heads_permute_ID_0_0_t_f` all t/f: I=`b,h,t,f,feature,sourceOffset,destinationOffset,sourceValue`; O=`value`.
9. `rope_Q_t` all t, then `rope_K_t` all t: I=`t,x0,x1,base,exponent`; O=`frequency,angle,cos,sin,product0,product1,product2,product3,rotated0,rotated1`. frequency=10000^0; angle=t*frequency; products in order x0*cos,x1*sin,x0*sin,x1*cos; final subtract/add. V is unrotated.
10. `heads_score_0_0_i_j` all i/j: I=`b,h,i,j,Dk,divisor,q0,k0,q1,k1`; O=`product0,product1,raw,score`.
11. `heads_row_0_0_i` all i: I=`b,h,i,mode,shift,score0..score(T-1),allowed0..allowed(T-1)`; O=`max,denominator,shifted{allowed j}...,term0..term(T-1),p0..p(T-1)`. No shifted sentinel for forbidden j; actual finite raw/score/logit still saved. Forbidden probabilities/terms exactly0. Max excludes forbidden keys.
12. `heads_head_mix_0_0_i_f` all i/f: I=`b,h,i,f,p0,v0,p1,v1,..`; O=`product0..product(T-1),running0..running(T-1),value`. Each product immediately accumulates, including zero-times-future-V.
13. `heads_concat_0_t_0_f` all t/f: I=`b,t,h,f,concatFeature,sourceOffset,destinationOffset,sourceValue`; O=`value`.
14. `heads_output_0_t_d` all t/d: I=`b,t,d,c0,w0,c1,w1`; O=`product0,product1,running0,running1,value`. Active WO explicitly identity, not old default.
15. `residual1_t_d` all t/d: I=`t,d,left,right`; O=`value`. sameShapeAdd R1=X+AttentionOutput, no broadcast.
16. LN2 same exact families/field order as LN1, prefix `ln2_t`, source R1.
17. ALL FFN hidden affine for t then m0..2: `ffn_hidden_0_t_m`, I=`b,t,m,x0,x1,w0,w1,bias`; O=`product0,product1,sum,preactivation`.
18. ALL FFN ReLU t/m: `ffn_relu_0_t_m`, I=`b,t,m,preactivation`; O=`activation`.
19. ALL FFN output t/d: `ffn_output_0_t_d`, I=`b,t,d,h0,w0,h1,w1,h2,w2,bias`; O=`product0,product1,product2,running0,running1,running2,sum,value`. Actual third hidden coordinate comes from real fixed zero weights/bias; it is not storage padding. W1=[[1,0,0],[0,1,0]],W2=[[1,0],[0,1],[0,0]], biases0.
20. `residual2_t_d` all t/d: I=`t,d,left,right`; O=`value`. Y=R1+F.
21. For EACH t, complete that class row before the next t:
   - `readout_t_c` all active c: I=`t,c,y0,u0,y1,u1,bias`; O=`product0,product1,sum,logit`.
   - `class_t_max`: I=`z0..z(V-1)`; O=`max`.
   - `class_t_exp_c`: I=`t,c,logit,max`; O=`shifted,term`.
   - `class_t_normalize`: I=`term0..term(V-1),max`; O=`running0..running(V-1),denominator,logS,lse`.
   - `class_t_probability_c`: I=`t,c,term,denominator`; O=`probability`.
   - `class_t_argmax`: I=`z0..z(V-1)`; O=`nextRow,nextID,nextProbability`.
22. For each t: `target_lookup_t`, I=`t,targetID,V`; O=`targetRow`; then `loss_t`, I=`t,targetID,targetRow,max,targetLogit,logS,probability`; O=`gap,nll`. Target indices are assigned only after forward distributions exist.
23. `reduce_t`: I=`t,previousLossSum,nll`; O=`lossSum`, for all t; then `reduction`: I=`T,lossSum`; O=`validCount,lossSum,meanNLL,perplexity`.
24. `gradient_t_c` all t/c: I=`t,c,targetRow,probability,T`; O=`indicator,difference,gradient`.
25. `readout_gradient_d_c` d0 then d1, active c: I=`d,c,y0,g0,y1,g1,..`; O INTERLEAVES `product0,running0,product1,running1,..`, then `gradient`. The y0/y1 here mean token-position features for fixed d, not feature-axis names.
26. `bias_gradient_c` active c: I=`c,g0..g(T-1)`; O=`running0..running(T-1),gradient`.
27. `finish`: I=`contextLength,classCount`; O=`validCount,lossSum,meanNLL,perplexity`.

## Complete ordered tensor inventory and provenance rules

Every tensor uses actual dense row-major storage. Unless explicitly int32/bool below, dtype=float64/precision8. Every integerTensor is int32/precision0. The inherited allowed mask is bool/precision8 (retain actual helper metadata; do not silently rewrite it to integer/precision0). No empty numeric array is padded into a tensor.

First ALL tokenizer tensors in unchanged IV39 order with literal ID prefix `Tokenizer`, and unchanged helper shape/axis/dtype/precision/provenance:

- For Corpus then Source: CodePoints/UTF16Offsets/UTF16Widths/ByteOffsets/ByteWidths [scalarCount], axis Scalars, then Bytes [byteCount], axis Bytes. Twelve int32 tensors.
- TrainInitialIDs [4], Tokens.
- For each training rank: TrainRrCandidateLeft/Right/Frequency [candidateCount], Candidates, then TrainRrBefore and TrainRrAfter, Tokens.
- CorpusIDs, Tokens; then (when nonempty rules) RuleIDs/RuleLeft/RuleRight, Rules; then Rule256Bytes/Rule257Bytes as applicable, Bytes.
- EncodeInitialIDs, Tokens; for each rank EncodeRrBefore/After, Tokens; TargetIDs (includes EOS), Tokens.
- CorpusDecodedBytes then TargetDecodedBytes, Bytes.

All these names are prefixed without aliases or provenance rewrites. Their prose is exactly the integerTensor provenance in iv43.ts and reused bpe.ts, including numeric candidate order, actual ranked snapshots and expansion bytes. At k0 there are no candidate/rank/rule tensors. Accepted text is nonempty so Corpus/Source/codepoint/decoded tensors exist. No helper evidence is discarded.

Next numeric forward tensors, exact ordered 57 tensors (dimensions use validated T,V):

1. AllClassIDs[5], ModelRow, int32: full a,b,EOS,ab,abab row map.
2. ClassIDs[V], Class, int32: active prefix.
3. E[5,2], ModelRow/D: all ten validated embeddings, including EOS/inactive learned rows.
4. U[2,5], D/ModelRow: all ten raw weights, active prefix only in logits.
5. Bias[5], ModelRow: all validated biases.
6. InputIDs[T], Position, int32: observed active IDs, EOS allowed numerically.
7. InputRows[T], Position, int32: compact gather map.
8. X[1,T,2], B/T/D: actual embedding gather.
9. LN1[1,T,2], B/T/D: feature population variance, gamma1/beta0/epsilon1.
10–22. Projected helper tensors in exact order X,WQ,WK,WV,QConcat,KConcat,VConcat,QSplit,QHeads,KSplit,KHeads,VSplit,VHeads, EVERY ID prefixed Projection. Shapes/axes from projectHeads: X[1,T,2] B/T/D; WQ/WK[2,2] D/QueryFeature or KeyFeature; WV[2,2] D/ValueFeature; Q/K/VConcat[1,T,2] B/T/QueryFeature,KeyFeature,ValueFeature; Q/KSplit[1,T,1,2] B/T/H/Dk and VSplit B/T/H/Dv; Q/KHeads[1,1,T,2] B/H/T/Dk, VHeads B/H/T/Dv.
23–27. RotatedQHeads[1,1,T,2] B/H/T/Dk; RotatedKHeads same; RoPEAngles[T],RoPECos[T],RoPESin[T], Position.
28–33. Attentionraw,Attentionscores,Attentionallowed,Attentionlogits,Attentionprobabilities [1,1,T,T], B/H/Query/Key; AttentionOHeads[1,1,T,2],B/H/Query/Dv. Attentionallowed is bool/precision8; all others float64/precision8.
34–36. AttentionC[1,T,2], B/T/JoinedValue; AttentionWO[2,2],JoinedValue/D; AttentionOutput[1,T,2], B/T/D.
37–38. R1[1,T,2],B/T/D; LN2[1,T,2],B/T/D.
39–45. FFN unchanged helper tensor order W1[2,3] D/HiddenFeature; b1[3] HiddenFeature; Z[1,T,3] B/T/HiddenFeature; Hidden same; W2[3,2] HiddenFeature/D; b2[2] D; F[1,T,2] B/T/D.
46. Y[1,T,2],B/T/D, actual second residual.
47–57. Logits[T,V] Position/Class; Max[T] Position; Shifted[T,V]; Terms[T,V]; Denominator[T]; LogS[T]; LSE[T]; P[T,V]; NextRows[T] int32; NextIDs[T] int32; NextProbability[T]. All T,V tensors use Position/Class and all T tensors Position.

Literal provenance transformations (part of exact parity, not interchangeable explanatory paraphrases):

- Projection records: original helper provenance + ` Source is LN1; ProjectionQHeads and ProjectionKHeads are unrotated.`
- Attention records: original helper provenance + ` QHeads=RotatedQHeads; KHeads=RotatedKHeads; VHeads=ProjectionVHeads.` This explicitly names the ACTUAL attention arguments, including raw scores, mask and value mix. Original Q/K tensors are never overwritten/aliased as rotated evidence.
- Join records: original helper provenance + ` Source is AttentionOHeads; active WO is explicitly identity2.` ID Y becomes AttentionOutput; C/WO get Attention prefix.
- R1 from sameShapeAdd: `Exact named-shape addition of X and AttentionOutput; no broadcasting.`
- Y from sameShapeAdd: `Exact named-shape addition of R1 and F; no broadcasting.`
- RotatedQHeads: `Actual RoPE(ProjectionQHeads) supplied as attendHeads QHeads; original projection is retained separately.` K analogue changes Q to K.
- All other newly constructed literal provenance strings are preserved in the two authored numerical sources, with no computed/source-dependent prose replacement. Normalization statistics and intermediate normalized/scaled coordinates live in the complete numeric steps, not extra invented tensor arrays.

Finally wrapper appends these ten tensors in exact order:

1. SequenceIDs[T+1],Sequence,int32: actual BPE+EOS, first piece given.
2. TargetIDs[T],Position,int32: shifted sequence[1:].
3. TargetRows[T],Position,int32: active compact target classes.
4. TargetLogits[T],Position.
5. TargetProbability[T],Position.
6. TargetGap[T],Position.
7. NLL[T],Position.
8. dLogits[T,V],Position/Class: (P-oneHot)/T.
9. dU[2,5],D/ModelRow: derivative matching the FULL raw U parameter shape. Active columns are real contractions; inactive columns are structural zero dependencies, NOT extra active classes or fabricated probabilities.
10. db[5],ModelRow: full raw bias shape with the same inactive-zero meaning.

## Actual trace count proof, by hand only

Numeric forward = heads(T²+19T+4) + LN1/LN2(6T) + residuals(4T) + FFN(8T) + RoPE(2T) + input gathers(T) + readout(TV) + class rows((3+2V)T) = **T²+43T+3TV+4**. At T3,V5 it is187; default T2,V3 is112. These are source counts, never measurements.

Wrapper adds target lookup+loss2T, reduce T+1, dLogits TV, readout-gradient2V+bias-gradientV, setup/class_map/finish3. Total excluding tokenizer = **T²+46T+4TV+3V+8**. Default extra25 (4+3+6+9+3), hence with default tokenizer22 steps the exact default source count is **159**.

Accepted tokenizer upper bound57: encode corpus4+source<=6 gives10; fixed training two rounds uses9+5=14 (count3/1,compare2/1,select1each,rule1each,replace2/1); target rank passes<=12; decoded corpus+target content expansions<=4+3=7; strict decoders<=4+6=10; emit/stripEOS2; setup/roundtrip2. Some maxima cannot coincide;57 is a safe upper bound. Therefore global actual source plan <=9+138+60+15+8+57=**287<512**, without truncating any evidence. No extra forward setup was added. Shared componentTrace/textTrace guards remain intact.

## Mathematical source review and required deferred assurance

Default alpha=1/sqrt5; ratio r=exp((2alpha²/sqrt2)(1+cos1)); d=(r-1)/(r+1). Y rows are (1+alpha+rho0,-alpha),(-alpha*d,1+alpha*d+rho1), with rho_i defined in dispatch/owner/D note. These give actual default active logits, class partitions, conditional losses and readout contractions already independently derived by owner/D; no guessed decimals.

Merged ab,k1 has Y(.5,.5), active logits(.5,.5,0,0), EOS-target exact-real PPL=2exp(.5)+2. abab,k2 has Y(1,1), active logits(1,1,0,0,0), exact-real PPL=2exp1+3. Cross-tokenizer PPL comparison does not establish better learning. All E/bias zero -> Y0, active uniform1/V, meanlnV/PPLV, dU0. Default unused EOS E-row edits change raw metadata but not dependent features/loss. Invalid unused entries still fault.

Exact-real |LN feature|<1, |attention branch|<1, |R1|<3, |FFN|<1, |Y|<4, |logit|<=20, NLL<=40+ln5. Floating sqrt/trig/exp/log/rounding uncertainty needs D's conditional enclosures and future runtime evidence. Causality assertions use fixed numeric IDs/positions/parameters; earlier Y/logits/P cannot depend on later IDs, while forbidden raw scores may change. BPE character edits may resegment earlier pieces.

D-owned future sources must bind the exact full numeric API/ordered metadata, default159/upper287, empty/bad-ID policies, observed EOS numeric input, full raw-gradient shapes/inactive zeros, all boundary examples above, frozen detached records, computed-logit ties/subnormal bias, fixed-ID causality and smooth readout-only V3. No derivative through BPE, argmax, E, block or ReLU cusp is claimed. Owner authorizes all future execution separately after FluxGeo M4/M5 clearance.

FIRST INVENTORY READY FOR OWNER REVIEW/ADOPTION AND RELAY B/D. Final controls, selectors and exactly five actual exercise inventories will be appended after adoption; none are asserted implemented at this checkpoint.

## Owner adoption and final source checkpoint

The owner fully read/adopted the FIRST inventory and both numerical sources before A wrote final UI. The owner then fully read all actual controls, view and exactly five exercise option/feedback arrays. No numeric schema change followed adoption. The numeric files retain the adopted core. Final source status: SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED. This records source inspection, not runtime acceptance or a frozen reference.

Manual tensor count agrees with the owner: unchanged tokenizer18/29/37 at k0/1/2, plus numeric-forward57 and wrapper10 gives **85/96/104** total nonempty tensors, respectively. Counts apply to every defined state in each k branch because corpus fixed/target nonempty; no empty rule tensors at k0. These are hand-counts from actual source, not evaluated outputs.

Final six changed paths, relative to the explicitly assigned Book IV root:

- `src/parts/p10/model/tiny.ts`
- `src/parts/p10/model/iv43.ts`
- `src/parts/p10/IV43Lab.tsx`
- `src/parts/p10/TinyLanguageView.tsx`
- `src/parts/p10/tinyControls.ts`
- `documentation/parts/p10/A_TINY_AUTHOR_NOTES.md`

## Actual controls and selector inventory

`tinyControls` contains26 numeric controls in raw suffix order: merges, E row-major e00,e01,e10,e11,e20,e21,e30,e31,e40,e41, U row-major u00..u04,u10..u14, then b0..b4. Native numeric field IDs are `IV-43-{key}`, names exactly the raw keys. Each E/U field accepts finite [-2,2], each bias finite [-4,4], step any. Every group validates even when closed or inactive.

Ungrouped native select `IV-43-merges`, exact label `Learned BPE merges from fixed corpus abab`, choices in value order:

- 0: `0 — byte pieces; 3 active model classes`
- 1: `1 — add ab (ID256); 4 active model classes`
- 2: `2 — add abab (ID257); 5 active model classes`

Three disclosures in exact order: `Full embedding E [5,2]`, `Full readout U [2,5]`, `Full readout biases [5]`. Parameter labels are generated literally from key coordinates and full row names [a,b,EOS,ab,abab]: `E[r,d] — {name} embedding`; `U[d,c] — feature d to {name}`; `Bias[c] — {name}`.

Native text area `IV-43-text`, name text; `byteBound={6}`; its label is `Input text (exact Unicode; at most 6 UTF-8 bytes)`. Exact custom textHelp:

`Use only raw a/b letters, at most six UTF-8 bytes. Empty text is UNAVAILABLE because there is no observed first piece. Actual BPE input context must contain one to three positions; merges can compress some strings. Nothing is trimmed, normalized or cropped. This hand-set network is untrained.`

Intro explicitly presents real BPE→decoder→shifted loss, hand-set/untrained parameters, six UTF8 bytes, one-to-three actual BPE context and empty-UNAVAILABLE. Shared native reset label `Reset example`; errors `IV-43-error`; trace picker `IV-43-trace`, previous/next controls and complete inspector all come from lead-owned TextLessonLab. Input edits preserve raw drafts, invalidate all groups, hide stale defined results/exercises and clear grades/cursor. Reset restores all27 defaults and clears grades/cursor; trace seeking changes selected saved operation and clears grades. No shared file was edited by A.

TinyLanguageView has exactly THREE independent native inspection selectors:

1. `IV-43-tiny-position`, label `Observed position / attention query to inspect`; option values0..T-1, text `{i} — {tokenName} (ID{publicID})`.
2. `IV-43-tiny-key`, label `Attention key position to inspect`; same position options.
3. `IV-43-tiny-class`, label `Active compact readout class to inspect`; option values0..V-1, text `{c} — {tokenName} (ID{publicID})`.

All initialize0. Their local stored choices are displayed clamped by `Math.min(choice,T-1)` / `Math.min(choice,V-1)` after shape shrink. These independent view choices can persist across raw reset/trace seeking and later growth; there is no assumption of remount or selector reset. They neither alter raw model inputs nor recompute numerics, clear grades, or drive the global trace cursor. They only index saved tensors/steps. Their live status announces position/key/class; global selected trace is separately announced and matching operations marked aria-current.

Stable view bindings: `data-tiny-position` on sequence rows; `data-tiny-stage` on X/LN1/AttentionOutput/R1/LN2/F/Y rows; `data-tiny-key` on attention rows; `data-tiny-class` on active readout rows; `data-tiny-loss` on selected loss paragraph; `data-tiny-gradient-class` on all five raw-gradient rows; `data-tiny-selected-step` on selected global-step paragraph; `data-step` on saved-operation rows. Global question fieldsets use `data-question`; their native radio names are `IV-43-{exerciseID}`.

View tables use saved scalar strings without display rounding and scoped row/column headers inside keyboard-focusable scroll regions. It exposes original/rotated Q/K, selected query/key trig/products, unrotated V, exact bool mask, raw/scaled scores, causal probabilities, full FFN hidden/preactivation/output arithmetic, both residuals/norms, active readout and stable class row, shifted targets/loss/reduction, and full raw-shaped readout derivatives. All other tensors/provenance/axes/dtypes/precision remain in the complete shared inspector. It displays original helper24/mergeBound4 versus outer6/merges2 honestly. No second numerical engine or generated prediction feedback is in JSX.

## Exactly five actual corrective exercises — literal prompts/options/answers

All fields below refer to the implemented `exercisesIV43(result)` and source templates, not proposed questions. The record is defined; T=result.outputs.contextLength, V=result.outputs.classCount, loss=result.steps.find(id='loss_0'), and single=(T===1). Placeholders are literal interpolation of saved scalar values. IDs/order are stable, exactly five. Zero-based answer sequence is **[1,2,1,0,2]**. Actual explanations are implemented with immediate corrective feedback; neither success nor misconception feedback is fabricated from view-only selectors.

### 1. causal-target-separation — answer1

Prompt: `When predicting the next piece at position t, what may enter this causal decoder before its logits are computed?`

Options in exact zero-based order:

0. `The later target ID, so attention can put its answer in the logits`
1. `Observed input IDs at positions 0 through t; the next target selects a loss only afterward`
2. `The predicted argmax ID instead of the observed input, because this is teacher forcing`

Correction: allowed keys are j<=t; later target selects a precomputed class; teacher forcing uses observed inputs. Norm/FFN/readout are token-local, first piece given, final EOS scored. No live branch.

### 2. full-model-compact-shapes — answer2

Live prompt: `The current record has T=${T} observed positions and V=${V} active classes. Which raw parameter shapes and active logit shape are correct?`

Options:

0. `E[513,2], U[2,513] and logits[${T},513], because EOS has public ID512`
1. `E[2,2], U[2,3] and logits[${T},3], because learned pieces and EOS cannot have embeddings`
2. `E[5,2], U[2,5], Bias[5] and logits[${T},${V}]; only the first V readout columns are active`

Correction: full map a,b,EOS,ab,abab names sparse public IDs; raw five-row/column storage is fixed, active prefix V changes; inactive parameters still validate. Numeric observed EOS has an embedding, even though wrapper excludes its tail. T and V live-substitute on every defined input edit; no separate answer branch.

### 3. live-factored-objective — answer1 in BOTH live branches

When T===1, exact prompt:

`This record has one target. loss_0 stores gap=${loss.outputs.gap}, logS=${loss.inputs.logS}, nll=${loss.outputs.nll}. Which mean objective and rule are correct?`

Exact T1 options:

0. `Take minus the logarithm of a rounded printed probability, then add an epsilon to make the answer safe`
1. `meanNLL=${result.outputs.meanNLL}, perplexity=${result.outputs.perplexity}: add the saved gap and logS, divide the one-target loss sum by1, then exponentiate`
2. `Exclude the final EOS, leaving meanNLL=0 and perplexity=1`

T1 correction uses actual gap+logS/nll; one target makes loss sum/mean identical; EOS is real. Feedback says the first ENCODED piece is given, covering unmerged text='a' as well as merged text='ab'. No rounded probability/clipping/epsilon. A final wording correction from 'merged' to 'encoded' prevents an over-specific explanation in this branch; numeric schema unchanged.

When T>1, exact prompt:

`loss_0 stores gap=${loss.outputs.gap}, logS=${loss.inputs.logS}, nll=${loss.outputs.nll}. The record has ${T} targets. Which reduction is correct?`

Exact multiple-target options:

0. `Average the class probabilities first, then take minus the logarithm of that average`
1. `lossSum=${result.outputs.lossSum}, meanNLL=${result.outputs.meanNLL}, perplexity=${result.outputs.perplexity}: sum the factored target NLLs, divide by${T}, then exponentiate`
2. `Divide by the vocabulary size instead of the number of scored targets`

Correction uses every saved target's factored NLL, sum in position order, actual denominatorT, EOS included, PPL exp(actual mean), binary64 rather than exact-transcendental claim. View selectors never change the source row: this question always binds saved loss_0 and the complete objective. No unavailable branch emits questions because TextLessonLab hides them for whole-unavailable results.

### 4. unused-eos-embedding — answer0

Prompt: `Keep this text, merges, U and biases fixed. Change only the two valid EOS embedding entries e20/e21. What must remain unchanged in this chapter objective?`

Options:

0. `Every decoder feature, class distribution, loss and readout derivative; the raw embedding metadata still changes`
1. `Nothing: the final EOS target must feed its embedding backward into all earlier predictions`
2. `The entire saved record, including the raw E tensor, must be identical`

Correction: final EOS is excluded from observed inputs, selected as output class through its U/bias. Changing its E row changes raw E/setup, not dependent computation. Invalid inactive entries still fault. A numeric kernel call that OBSERVES EOS can depend on it. No live answer branch; valid across every defined text wrapper state.

### 5. tokenizer-transfer-limit — answer2

Prompt: `Reset the parameters, set text=ab and merges=1. Both layer norms and the attention/FFN branches become zero, but Y=(.5,.5), logits=(.5,.5,0,0), and exact-real perplexity=2exp(.5)+2. What does comparison with merges=0 establish?`

Options:

0. `The smaller numerical perplexity proves the Transformer learned better language`
1. `Zero normalized branches imply Y=0, because residual connections erase embeddings`
2. `The computation scores a different continuation given a different first piece; perplexities across these tokenizations do not directly measure better learning`

Correction: actual ab row3=(.5,.5) centers to zero but residual retains it; sole target EOS gives the stated partition. No-merge instead conditions on a and scores b then EOS. Vocabulary, prediction units and conditioning event change; parameters remain hand-set/untrained. This is an explicit reset/transfer scenario, not an assertion about arbitrary current edited weights. No live answer branch.

## FINAL NO-WRITE handoff

IMPLEMENTATION COMPLETE — UNVALIDATED — OWNER VALIDATION REQUIRED.

All six A-owned files are physically authored. FIRST numerical inventory was owner-adopted before UI. The only final UI copy adjustment clarifies 'encoded first piece' in the T1 feedback; it does not change IDs/options/answers or any mathematical/schema behavior. No model/schema changes are requested. No additional A writes are planned after this final handoff; lead must close this contributor before transferring ownership. Zero nested agents, zero Git mutations, zero execution of validation.

Owner still integrates registration/manifests/ledger/Git and B/D/C/fresh-E source closure. Intended owner-deferred entry points include D `tests/unit/p10/iv43.test.ts`, `tests/unit/platform/p10b-python-parity.test.ts`, `tests/unit/platform/p10b-readout-gradient.test.ts`, independent `oracle/p10/{tiny_authority,iv43_decimal}.py`, B `code/python/p10/{tiny_reference,iv43}.py`, and E `tests/e2e/p10/iv43.spec.ts`. These are other contributors' files, not an A claim that they ran or are finished. Owner/D must review final source and every actual exercise including live T1/T>1 variants; E must bind actual selector-persistence behavior.

Unrun risks: TS/Preact typing and execution, Python/TS/independent ordered parity, platform libm/rounding assumptions and readout finite differences, actual numeric/trace/tensor assertions, draft/invalid/reset/grade/seek interaction, keyboard/touch/a11y/visual themes/viewports, browser/offline/build/production behavior. All remain deferred under the hard hold. Source review cannot certify those runtime behaviors. No release/freeze/publication/training claim.
