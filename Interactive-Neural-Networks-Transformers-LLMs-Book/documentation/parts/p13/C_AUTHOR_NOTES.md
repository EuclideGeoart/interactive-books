# IV53 numerical author FIRST — source only

Mechanics FIRST saved after signed p13c and checkpoint c619b6e649eeb35939acbfff2e575953a975e19a. checkpoint.ts is substantive actual source; iv53.ts wrapper inventory is not yet published/adopted. Parent must adopt before downstream final bindings. No UI ownership, source gate, registration, Git mutation, runtime acceptance or freeze. All execution UNRUN. Source52/260/12 unchanged. IV08/25 source-protected, NOT runtime-frozen. Zero nested agents.

## Actual helper API and exact continuation contract

`MAX_CHECKPOINT_TEXT=8192`, measured in UTF-16 CODE UNITS (`text.length`), before JSON.parse, including malformed/non-BMP input. No UTF8 conversion. `CHECKPOINT_IDENTITIES` has own model,data,operation strings, exactly:

- model: `iv53:tiny-b1-d2-h1-ffn3-default-encoder-v1`
- data: `iv53:a,b:abab-bpe-lex-v1:merges0:eos-off+512:position0:classes97,98,512:target512:mask1:b1-v1`
- operation: `iv53:binary64-separate-rn:class-ascending:gradient-feature-order:adam-half-eps1e-8:lcg32-highbit-eager-prefetch-v1`

These are compiled revision labels, not hashes/authentication. The model fixes actual old tiny defaults (B1,D2,H1, normalization epsilon1, identity projections, position0 RoPE, real FFN width3); U/bias are separately mutable. Data identity binds actual old BPE tokenizer/corpus/tie revision, doc index/order, EOS, positions, class prefix, target/mask and B1. No external Y is accepted by the decoder.

Exports: `CheckpointState extends OptimizerState` with nine fields in exact order theta,m,v,tAdam,completedUpdates,rng,order,cursor,epoch. `checkpointState(value:unknown,optimizer:number,remaining=0):CheckpointState`; `encodeCheckpoint(value:unknown,config:OptimizerConfig,trace:ComponentTrace)`; `decodeCheckpoint(text:unknown,config:OptimizerConfig,trace:ComponentTrace,remaining=0)`. Trace is trusted house observer; its errors propagate. Helpers throw known NumericalFault directly; unknown reflection/parse/programming errors propagate. Only actual SyntaxError is caught immediately around JSON.parse.

checkpointState guard order: actual finite optimizer,remaining; optimizer0/1 and integer remaining0..3; actual plain/nullproto state; exact nine-own-key set/no symbols/extras; capture ALL nine own DATA descriptors before any descriptor.value capture. Then capture all dense ordinary arrays theta15,m15,v15,order2 with exact lengths/indexed-data-only/all descriptors before array values; then all their numeric entries in vector order; then finite tAdam,completedUpdates,rng,cursor,epoch. Domains: tAdam/completed/epoch integer0..3; completed+remaining<=3; v>=0; Adam tAdam=completed; zero tAdam or SGD requires numerically zero m/v; SGD tAdam0; rng uint32; order exact [0,1] or [1,0]; cursor0/1; epoch+floor((cursor+remaining)/2)<=3. Zero signs are preserved for floats, including v=-0. Integer fields have value semantics. No completed=2epoch+cursor or order=highbit(rng) decoder guard. Legal state is not authenticated history. No brand/registry/randomness/time.

Malformed object/array/word/domain faults INVALID_INPUT. Nonnumeric/nonfinite numeric operands/decoded floats NONFINITE. No coercion. Plain/nullproto input accepted; subclasses/accessors/holes/symbol/extras rejected. Reflection exceptions remain unknown. Object key insertion order is immaterial at input; returned order is prescribed. State result detached/frozen via snapshot. Derived theta has NO old raw editor bounds. remaining/counters leave explicit bounded chapter headroom; no safe-counter overflow.

Config exact own fields eta,optimizer,beta1,beta2,epsilon, all descriptors first; ALL finite before domains; eta[0,1],optimizer0/1,beta1=beta2=.5,epsilon Object.is represented1e-8. Encoded config slots order differs intentionally: optimizer,etaWord,beta1Word,beta2Word,epsilonWord. Config match uses optimizer numeric equality and Object.is for all four finite floats, including eta signed zero. No silent migration/defaults.

## Actual serializer layout and evidence

Standard JSON array ONLY, exactly ten positions:
`[1,modelIdentity,dataIdentity,operationIdentity,[optimizer,etaWord,beta1Word,beta2Word,epsilonWord],thetaWords15,mWords15,vWords15,[tAdam,completedUpdates],[rng,order0,order1,cursor,epoch]]`.

49 actual float words: four config plus45 state, not45 total. Each exactly16 lowercase hex digits, big-endian binary64. Actual DataView setFloat64/getInt32 in encode; decode parseInt halfwords/setUint32/getFloat64. Signed high/low evidence is int32; unsigned RNG never silently becomes int32. +0 word0000000000000000 versus -0 word8000000000000000; all finite patterns retained. Integer JSON 1.0/1e0 has value semantics. No nested object accepted; object duplicate-key ambiguity cannot produce an accepted state. Nonfinite decoded words reject. Original whitespace need not survive.

Encode exact return order `{text,stateWords,configWords,bits}`. Decode exact return order `{state,stateWords,configWords,bits}`. stateWords is theta0..14,m0..14,v0..14; configWords is eta,beta1,beta2,epsilon. bits row order is config four THEN state45; each row signed high,low. Legal public bit tensor [49,2], axes Word,Half, int32 precision0; never flattened axis98/90. Helpers snapshot all returned ordinary finite arrays.

Encode guard order configState then checkpointState then conversions; text bound after actual JSON.stringify. Decode guard order string/type+UTF16 bound; narrow parse; dense root10, config5, vectors15 each, counters2, iterator5; exact version/model/data/operation identities; expected config guards; finite serialized optimizer; all config word syntax then all state word syntax; four actual config decodes+exact config match;45 actual state decodes; full structural state validation with remaining; only then publish decode frames/return. Objects/type mismatches anywhere are rejected by slot/word/numeric guards. Pure decoder does no encoder forward/RNG/update/history lookup/re-encode.

Actual trace16 encode +16 decode: PHASE_config first, then PHASE_parameter_0..14. Config input encode `{optimizer,eta,beta1,beta2,epsilon}`, output interleaved etaHigh,etaLow,beta1High,beta1Low,beta2High,beta2Low,epsilonHigh,epsilonLow. Decode reverses inputs/outputs: input optimizer then interleaved signed halves, output eta,beta1,beta2,epsilon. Parameter encode inputs `{k,theta,m,v}`, outputs thetaHigh,thetaLow,mHigh,mLow,vHigh,vLow; decode input k followed same six halves, output theta,m,v. Full six-field house steps `{id,label,equation,explanation,inputs,outputs}`; actual literals are in helper source. All49 conversions are genuine; grouping never drops actual operands. No canonical re-encode generates fictitious additional trace.

## Boundary source supplied by parent

Read tests/unit/p13/iv53-boundaries.test.ts as source only, UNRUN. Conventional wrapper must export DEFAULT_IV53,deriveIV53; exact raw-five default order seed0,split1,mode0,eta.1,optimizer1. All own descriptors BEFORE capture, then all five finite checks BEFORE ANY finite domain: seed-1 plus optimizerNaN and split3 plus eta-string produce NONFINITE. Unknown ownKeys exceptions propagate. Parent owns tests, architecture/adoption/relays/integration/Git.

FIRST mechanics stage is ready for owner review. Wrapper/complete final frame/tensor/text/alias inventory follows in this same bounded author role; no binding freeze or invented final source count is claimed at this stage. Earlier commentary's 496/389 was a manual design count, NOT a final source count or runtime measurement. No runtime/testing/import/discovery/numerical scratch occurred. Exclusive authorized writes remain checkpoint.ts,iv53.ts,C_AUTHOR_NOTES.md.

## Owner codec adoption and bounded source completion

Owner source-inspected the entire helper and adopted its mechanics for coordination, with one requested reconciliation: BOTH text-cap branches now throw UNSUPPORTED_SIZE, keeping exact reason `checkpoint text exceeds 8192 UTF-16 code units.` This supersedes the earlier blanket INVALID_INPUT description only for that size limit. Parent published checkpoint-helpers.test.ts source against the actual API; all UNRUN. Structural headroom intentionally accepts epoch3,cursor0,completed1,remaining1 and rejects remaining2. No history-authenticity guard was added.

Actual iv53.ts is now saved, exports ONLY DEFAULT_IV53 and deriveIV53(value:unknown):TextResult. Exact defaults seed0,split1,mode0,eta.1,optimizer1, frozen and ordered. Raw guard captures ALL five descriptors, THEN values, THEN ALL five finite checks, THEN domains in raw order. Plain/nullproto, exact key set, no accessors/symbols/extras/subclasses. Domains seeduint32, split1/2,modeinteger0..3,eta[0,1],optimizer0/1. Known NumericalFault converts to frozen `{status,code,reason}`; unknown errors propagate. No authored import/model execution has occurred.

Whole wrapper inventory below is actual saved source, ready for parent review/adoption; NOT binding-frozen or a source gate. No downstream agent was messaged and no ancestor/app-route wait occurred. Parent owns relaying the durable note.

## Complete actual wrapper FIRST inventory — ready for adoption, not frozen

Parent independently read the complete wrapper and recounted **496 frames,389 tensors,67 initial summaries,49 texts,3 actual RNG draws**, invariant across all valid split/mode/optimizer controls. This matches this author's bounded manual source recount below. These are exact counts of the saved source loops, NOT executed measurements or a runtime result. The requested initial_state correction now computes both normalCountRelation and normalOrderRelation from the actual initial fields/high bit, rather than literal1; counter outputs also read actual initial fields. No frames or keys changed. Parent has not yet relayed/adopted this completed inventory at this save.

### Full public root and ordered summaries/aliases

Defined root EXACT ordered keys `{status,outputs,steps,tensors,texts}`; status='defined'. Unavailable EXACT `{status,code,reason}`; no partial data. The wrapper snapshots the whole root, detached/frozen at every nested array/object. No raw/forwards/states/packets/gradients extra root, hidden result property, issuance object, registry or alias-only private projection. Public helper result objects are separate APIs, not wrapper extensions.

outputs EXACT first67 summary keys:

`seed,split,mode,eta,optimizer,totalUpdates,realUpdates,baselineUpdates,prefixUpdates,resumeUpdates,tokenizerCalls,appendedEOS,fullForwardCalls,readoutCalls,classCount,trainableParameters,validTargets,checkpointSlots,stateWords,configWords,totalWords,checkpointCharacters,checkpointLimit,encodeFrames,decodeFrames,rngDraws,roundtripEqual,thetaEqual,mEqual,vEqual,countersEqual,rngEqual,orderEqual,cursorEqual,epochEqual,stateEqual,trajectoryEqual,baselineCompleted,resumedCompleted,baselineTAdam,resumedTAdam,baselineLossBefore3,resumedLossBefore3,frames,tensorCount`, THEN docA followed docB each prefix `_` + `corpusBytes,byteCount,actualMerges,tokenCount,requestedMerges,corpusTokens,eos,byteBound,vocabularyItems,corpusEqual,equal`.

The first list has45 keys, followed by22 genuine old tokenizer summaries. Alias inventory is EXACTLY one `${step.id}_${outputKey}` per actual output field, in actual step order then output-object insertion order, appended AFTER all67 summaries by unchanged textResult. No old pre-expanded aliases are copied into summaries; no input aliases, collisions, fabricated recomputations or omitted no-op aliases. Actual step-output schemas are below; these specify every alias. Snapshot preserves property order. Initial old inner tokenizer byteBound24/eos0 remains honest, not rewritten to an invented helper bound.

Final source output sizes: frames496,tensorCount389, checkpointSlots10,stateWords45,configWords4,totalWords49,encodeFrames16,decodeFrames16,rngDraws3,realUpdates6,readoutCalls6,baselineUpdates3,prefixUpdates=split,resumeUpdates=3-split. Both final completedUpdates3; tAdam3 for Adam or0 SGD. checkpointCharacters uses actual encoded UTF16 text.length. LossBefore3 summaries are the corresponding third-row PRE-update losses, not final-theta evaluations. Equality summaries reduce actual saved flags; no bad mode is forced different.

### Exact frame order and prefix grammar

Every step EXACT six ordered fields `{id,label,equation,explanation,inputs,outputs}`; full literal label/equation/explanation are in actual source, not generated from a proxy expression. Scalar booleans become numeric0/1. No state extension.

Overall order:

1. `setup`.
2. All17 `docA_` old tokenizer frames, then `docA_append_eos`; all17 `docB_` old frames, then `docB_append_eos`.
3. All57 `forwardA_` genuine old full-forward steps, then all57 `forwardB_` steps.
4. `initial_rng`, `initial_state`.
5. baseline updates P=`baseline_1,baseline_2,baseline_3`.
6. interrupted prefix updates P=`prefix_1` through `prefix_split`.
7. `encode_config`, `encode_parameter_0..14`; `decode_config`, `decode_parameter_0..14`.
8. `recovery`.
9. resumed suffix updates P=`resume_(split+1)` through `resume_3`.
10. `compare_parameter_0..14`, `compare_fields`, `compare_update_1..3`, `finish`.

For EACH actual update prefix P, exact step order:
`P_select`; `P_readout_0..2`; `P_class_max`; `P_class_exp_0..2`; `P_class_normalize`; `P_class_probability_0..2`; `P_class_argmax`; `P_loss`; `P_gradient_count`; `P_gradient_row_0`; `P_gradient_parameter_0..14`; `P_optimizer_setup`; `P_optimizer_parameter_0..14`; optional actual `P_rng` ONLY on cursor wrap; `P_advance`.

There are exactly TWO wrap draws after shared initialization, one per branch's whole three-update trajectory. Baseline draw always baseline_2_rng. Interrupted draw is prefix_2_rng if split2, resume_2_rng if split1/mode0..2, resume_3_rng if split1/mode3. No invented draw on non-wrap updates or copy of initialization to pretend another random call.

### All new frame input/output keys, in actual order

- setup in `{seed,split,mode,eta,optimizer}`; out `{totalUpdates,realUpdates,tokenizerCalls,appendedEOS,fullForwardCalls,classCount,trainableParameters,beta1,beta2,epsilon}`.
- D_append_eos in `{docID,contentTokens,tokenizerEOS}`; out `{eosPosition,eosID,sequenceTokens}`. The helper already performed exactly this append; no second append is done.
- Every RNG frame in `{rng,multiplier,increment,modulus,highDivisor}`; out `{product,sum,next,bit,order0,order1}`. Actual product=1664525*rng, increment1013904223, sum=product+increment, modulus4294967296, next=sum%modulus, bit=floor(next/2147483648). All integers exact below2^53: multiplier+1<2^21, so product+increment<(multiplier+1)*2^32<2^53. No bitwise signed RNG overflow.
- initial_state in `{seed,rng,order0,order1}`; out `{tAdam,completedUpdates,cursor,epoch,normalCountRelation,normalOrderRelation}`. Both relation flags now actual numeric comparisons; initialHighBit=floor(actualrng/2147483648).
- P_select in `{completedUpdates,rng,order0,order1,cursor,epoch}`; out `{docID,inputID,targetID,targetRow,mask,position,validTargets}`. docID=actual order[cursor]; input97/98, target512,row2,mask1,position0,N1, sourced from actual document sequence/class prefix.
- P_readout_c in `{c,y0,u0,y1,u1,bias}`; out `{product0,product1,sum,logit}`. Actual accepted finiteReadout: feature0 product, feature1 product, sum, bias last; current theta finite, never raw editor clamps.
- P_class_max in `z0,z1,z2`; out `{max}`. P_class_exp_c in `{c,logit,max}`; out `{shifted,term}`. P_class_normalize in `{term0,term1,term2,max}`; out `{running0,running1,running2,denominator,logS,lse}`. P_class_probability_c in `{c,term,denominator}`; out `{probability}`. P_class_argmax in `{z0,z1,z2}`; out `{nextRow,nextID,nextProbability}`. These are literal unchanged directDistribution steps. Actual maximum, exp of shifts, ascending sum from0, log, saved max+logS, probability division and strict computed-logit greedy tie are ALL retained.
- P_loss in `{docID,position,targetID,targetRow,mask,max,targetLogit,logS,probability,previousSum,validTargets}`; out `{gap,nll,weightedNLL,lossSum,meanNLL}`. previousSum0; compute gap=max-targetLogit; nll=gap+logS; weightedNLL=mask*nll; lossSum=0+weightedNLL; meanNLL=lossSum/1. Every mask/add/divide is actually performed. No clipping/log(probability)/rounded LSE subtraction.
- P_gradient_count in `{mask0}`; out `{running0,validTargets}`. P_gradient_row_0 in `{r,targetID,targetRow,mask,validTargets,probability0,indicator0,probability1,indicator1,probability2,indicator2}`; out for c0,1,2 each `{activec,differencec,maskedc,gradientc}`, then c3,4 each `{activec,gradientc}`. Active P-indicator, mask product and /N are actual operations; inactive zero derivatives create no inactive probabilities.
- P_gradient_parameter_k U k0..9 in `{k,c,d,active,g0,y0}`; out `{product0,running0,gradient}`. Bias k10..14 in `{k,c,d,active,g0}`; out `{running0,gradient}`. All15 contractions retained, including actual zero products and sums. Parameter order u00..u04,u10..u14,b0..b4.
- P_optimizer_setup in `{eta,optimizer,beta1,beta2,epsilon,tAdam,completedUpdates}`; out `{completedNew,tNew}`, then Adam ONLY `{oneMinusBeta1,oneMinusBeta2,power1,power2,correction1,correction2}`. Exactly the accepted actual powers and bias corrections, not algebraic substitutions. SGD adds none of those Adam arithmetic fields.
- P_optimizer_parameter_k in `{k,theta,gradient,eta,mOld,vOld}`; Adam appends `{beta1,beta2,oneMinusBeta1,oneMinusBeta2,correction1,correction2,epsilon,tNew}`. SGD out `{mNew,vNew,delta,thetaNew}`. Adam out EXACT `{mDecay,mProduct,mNew,square,vDecay,vProduct,vNew,mHat,vHat,root,denominator,normalized,delta,thetaNew}`. Actual order: decay/product/sum for m; square then decay/product/sum for v; corrections; sqrt; +epsilon OUTSIDE sqrt; normalized=mHat/denominator; delta=eta*normalized; oldtheta-delta. Inputs old arrays never mutated. All15 updates simultaneous.
- P_advance in `{cursor,epoch,rng,order0,order1,completedNew,tNew}`; out `{cursorIncrement,wraps,cursor,epoch,rng,order0,order1,completedUpdates,tAdam,highBit,normalCount,normalCountRelation,normalOrderRelation}`. highBit=floor(newrng/2147483648); normalCount=2*newepoch+newcursor. Compare actual fields; relation0 after an intervention is legal. Eager draw appears before this commit frame, with all its own operands retained. Failure never publishes a partially consumed numerical result.
- encode/decode16+16 schemas are in the actual codec inventory above, unchanged.
- recovery in `{mode,seed,decodedRNG,decodedCursor}`; out `{resetMoments,resetFutureRNG,resetCursor,rng,cursor,epoch,tAdam,completedUpdates}`. The actual unmodified prefix/decoded state and checkpoint text are retained independently. Mode1 resets only m/v to positive zero, mode2 only rng,mode3 onlycursor; no epoch/counter/order repair.
- compare_parameter_k in `{k}`, then for key theta,m,v each `{prefixKEY,decodedKEY,baselineKEY,resumedKEY}` (lowercase KEY concatenation, e.g.prefixtheta). Outputs per same key `{roundtripKEY,KEYEqual}`, e.g.roundtriptheta,thetaEqual. Each flag actual Object.is on finite values, distinguishing signed zero. Roundtrip and final flags separate.
- compare_fields: fields f in `[tAdam,completedUpdates,rng,order0,order1,cursor,epoch]`. Inputs per f `{prefix_f,decoded_f,baseline_f,resumed_f}`; outputs per f `{roundtrip_f,equal_f}`. Integer value equality, not signed floating representation. All seven discrete coordinates retained.
- compare_update_i in `{baselineSample,resumedSample,baselineLoss,resumedLoss}`, then for k0..14 `{baselineGradientK,resumedGradientK,baselinethetaK,resumedthetaK,baselinemK,resumedmK,baselinevK,resumedvK}`, then per discrete f `{baseline_f,resumed_f}`. Outputs `{sampleEqual,lossEqual}`, then per k `{gradientK,thetaK,mK,vK}`, then `equal_f` for all7 fields. sample compares doc indices, loss/gradient/45statecoordinates use Object.is, integer fields use exact numeric equality. Pair actual corresponding global update indices, not mismatched branch labels. All real losses/gradients/poststate values are retained as operands, not just flags. 3 frames contain every actual comparison; no tensor axis derives from the large scalar-key count.
- finish in `{tokenizerFrames,forwardFrames,split,mode}`; out `{realUpdates,readoutCalls,rngDraws,roundtripEqual,thetaEqual,mEqual,vEqual,stateEqual,trajectoryEqual,baselineCompleted,resumedCompleted}`. Each aggregate is computed from actual successful loops/saved equality flags. No final-theta readout/loss is executed.

### Both exact old tokenizer/full-forward witnesses

All old step labels/equations/explanations/operand and output field order and all old tensor metadata/provenance are copied unchanged. Only outer step/tensor IDs and specified provenance prefixes change. Existing B_AUTHOR_NOTES.md sections `Both complete old tokenizer traces`, `Every selected old full-forward trace`, and `All57 old full-forward tensors` record the full accepted old operand inventories; those immutable IV52 checkpoint sections remain the literal source authority together with actual old helpers, not a replacement toy formula.

For EACH D=docA/docB with fixed corpus abab,one-byte source,merges0,eos0: actual17 steps `setup,corpus_scalar_0..3,source_scalar_0,corpus_expand_0..3,corpus_decode_0..3,target_expand_0,target_decode_0,roundtrip`. No rule frames/tensors exist at merges0; no target_eos/strip_eos invented. Source0 codepoint is97 or98; old UTF8/manual reconstruction evidence fully retained. D_append_eos follows this complete record.

Actual F=forwardA/B old57-step order, all indices fixed t=i=j=b=h0 unless specified: input_0; ln1_0_statistics,ln1_0_feature_0,1; heads_setup; heads_project_Q/K/V_0_0_0_f f0,1; each Q,K,V heads_reshape_ID then heads_permute_ID_0_0_0_f f0,1; rope_Q_0,rope_K_0; heads_score_0_0_0_0; heads_row_0_0_0; heads_head_mix_0_0_0_f f0,1; heads_concat_0_0_0_f f0,1; heads_output_0_0_d d0,1; residual1_0_d; ln2_0_statistics,ln2_0_feature_0,1; ffn_hidden_0_0_m m0..2; ffn_relu_0_0_m; ffn_output_0_0_d; residual2_0_d; readout_0_c c0..2; class_0_max; class_0_exp_c; class_0_normalize; class_0_probability_c; class_0_argmax. Actual helper prose distinguishes old t field in distribution steps from current readout helper's no-t steps. Canonical must bind adopted old_forward_prose against these actual old literals; never copy a semantically similar mismatched prose variant.

### Complete ordered tensors and exact metadata/provenance

Every tensor EXACT own order `{id,shape,axes,dtype,values,provenance,precision}`. Ordinary flat row-major arrays. Default float64 precision8; integer tensors int32 precision0; actual old allowed bool precision8. NO tensor-count128 cap. All axes<=49 here, all cells<=4096; all complete snapshots. Signed bit halves are int32, RNG is float64/precision0. No unsigned value silently stored as int32.

Global tensor order:

1. docA18 old tensors,docA_ContentIDs,docA_SequenceIDs; docB18 old tensors,docB_ContentIDs,docB_SequenceIDs; ActiveIDs.
2. All57 forwardA tensors, then all57 forwardB tensors.
3. Initial state7.
4. For baseline updates in order: P_Before state7; P current readout11; P_Loss; P_dLogits,P_dU,P_db,P_Gradient; P_After state7. After all3, BaselineFinal state7.
5. Same groups for prefix1..split; Prefix state7; Decoded state7; Recovered state7.
6. Same update groups for resumed suffix; ResumedFinal state7.
7. CheckpointBits,DecodedBits; RoundtripCoordinatesEqual,FinalCoordinatesEqual,RoundtripFieldsEqual,FinalFieldsEqual; TrajectorySampleLossEqual,TrajectoryGradientEqual,TrajectoryThetaEqual,TrajectoryMEqual,TrajectoryVEqual,TrajectoryFieldsEqual.

Each D old18 names in exact order:
CorpusCodePoints,CorpusUTF16Offsets,CorpusUTF16Widths,CorpusByteOffsets,CorpusByteWidths:[4],Scalars; CorpusBytes:[4],Bytes; SourceCodePoints,SourceUTF16Offsets,SourceUTF16Widths,SourceByteOffsets,SourceByteWidths:[1],Scalars; SourceBytes:[1],Bytes; TrainInitialIDs:[4],Tokens; CorpusIDs:[4],Tokens; EncodeInitialIDs:[1],Tokens; TargetIDs:[1],Tokens; CorpusDecodedBytes:[4],Bytes; TargetDecodedBytes:[1],Bytes. All int32/precision0. IDs D_NAME; provenance EXACT `Actual D IV39 call; fixed corpus abab, EOS off. ` + original old provenance. ContentIDs:[1],ContentPosition and SequenceIDs:[2],DocumentPosition int32/precision0 with exact respective provenance `Actual old EOS-off TargetIDs, copied without lookup or retokenization.` / `Actual content IDs followed by exactly one explicit EOS512.` ActiveIDs:[3],Class int32/precision0 with `Restricted active prediction classes, not the full tokenizer vocabulary; public IDs are labels.`

Each F old57 tensors, T1,V3,B=H1 (same order/metadata as accepted IV52):
AllClassIDs[5]/ModelRow,int32;ClassIDs[3]/Class,int32;E[5,2]/ModelRow,D;U[2,5]/D,ModelRow;Bias[5]/ModelRow;InputIDs[1]/Position,int32;InputRows[1]/Position,int32;X,LN1[1,1,2]/B,T,D;ProjectionX[1,1,2]/B,T,D;ProjectionWQ[2,2]/D,QueryFeature;ProjectionWK[2,2]/D,KeyFeature;ProjectionWV[2,2]/D,ValueFeature;ProjectionQConcat[1,1,2]/B,T,QueryFeature;ProjectionKConcat[1,1,2]/B,T,KeyFeature;ProjectionVConcat[1,1,2]/B,T,ValueFeature;ProjectionQSplit[1,1,1,2]/B,T,H,Dk;ProjectionQHeads[1,1,1,2]/B,H,T,Dk;ProjectionKSplit/KHeads same respective metadata;ProjectionVSplit[1,1,1,2]/B,T,H,Dv;ProjectionVHeads[1,1,1,2]/B,H,T,Dv;RotatedQHeads,RotatedKHeads[1,1,1,2]/B,H,T,Dk;RoPEAngles,RoPECos,RoPESin[1]/Position;Attentionraw,Attentionscores,Attentionallowed,Attentionlogits,Attentionprobabilities[1,1,1,1]/B,H,Query,Key (allowed bool);AttentionOHeads[1,1,1,2]/B,H,Query,Dv;AttentionC[1,1,2]/B,T,JoinedValue;AttentionWO[2,2]/JoinedValue,D;AttentionOutput[1,1,2]/B,T,D;R1,LN2[1,1,2]/B,T,D;W1[2,3]/D,HiddenFeature;b1[3]/HiddenFeature;Z,Hidden[1,1,3]/B,T,HiddenFeature;W2[3,2]/HiddenFeature,D;b2[2]/D;F[1,1,2]/B,T,D;Y[1,1,2]/B,T,D;Logits[1,3]/Position,Class;Max[1]/Position;Shifted,Terms[1,3]/Position,Class;Denominator,LogS,LSE[1]/Position;P[1,3]/Position,Class;NextRows,NextIDs[1]/Position,int32;NextProbability[1]/Position.

IDs F_NAME; provenance EXACT `Actual isolated F at initial weights; positions restart at zero. ` + original full old provenance, including tiny's actual LN1 projection/unrotated, actual rotated Q/K/unrotated V, and AttentionOHeads/identity2 WO suffixes. Nothing is renamed numerically or rewritten from ideal Y. Real third hidden unit and all initial readout tensors remain present.

Each state7 group S is EXACT:

- S_Theta[15]/Parameter,float64/8: `Detached actual continuation parameters in TRAINABLE_KEYS order; finite derived values have no raw editor clamp.`
- S_M[15]/Parameter,float64/8: `Detached actual first moments, preserving all finite bits including signed zero.`
- S_V[15]/Parameter,float64/8: `Detached actual nonnegative second moments; numerical nonnegativity admits signed zero.`
- S_Counters[2]/Counter,int32/0: `Ordered Adam-only tAdam, global completedUpdates; bounded integer value semantics.`
- S_RNG[1]/RNGState,float64/0: `Exact uint32 future generator state stored as float64, never overflowed into signed int32.`
- S_Order[2]/OrderPosition,int32/0: `Actual independently authoritative current prefetched two-item order.`
- S_Position[2]/IteratorField,int32/0: `Ordered cursor,epoch; structural state does not certify relation to completedUpdates.`

S traversal is Initial; each baseline P_Before,P_After;BaselineFinal;each prefix P_Before,P_After;Prefix;Decoded;Recovered;each resume P_Before,P_After;ResumedFinal. Eighteen state groups total. All nine continuation fields are thus available at every actual boundary, including before/after each update, original prefix, genuine decoded and changed recovery.

Each P current readout11 is unchanged actual directDistribution: ClassIDs[3]/Class,int32/0;Z,Shifted,Terms[3]/Class,float64/8;Denominator,LogS,LSE[1]/Scalar,float64/8;P[3]/Class,float64/8;NextRow,NextID[1]/Decision,int32/0;NextProbability[1]/Decision,float64/8. IDs P_NAME; provenance EXACT `Actual P current readout on saved initial Y, not another encoder forward. ` + old original provenance. Associated class steps P_class_*; tensor IDs have no extra class scope. All actual logit/P/max/exp/denominator/logS/LSE/winner evidence retained, independent of target scoring.

Each P_Loss:[9],LossField,float64/8, exact order texts.lossFields `[max,targetLogit,logS,probability,gap,nll,weightedNLL,lossSum,meanNLL]`; provenance `Actual same-evaluation pre-update loss fields in texts.lossFields order; every mask/add/division is performed.` P_dLogits:[1,5],PredictionRow,ModelRow,float64/8, provenance `Actual same-evaluation mask*(P-indicator)/N; inactive structural zeros, no fabricated inactive P.` P_dU:[2,5],D,ModelRow,float64/8, provenance `Actual fixed Y products accumulated from zero in the accepted helper order.` P_db:[5],ModelRow,float64/8, provenance `Actual same-evaluation logit derivatives accumulated from zero.` P_Gradient:[15],Parameter,float64/8, provenance `All fifteen analytic current-theta readout-only derivatives in TRAINABLE_KEYS order.`

CheckpointBits and DecodedBits:[49,2],Word,Half,int32/0, provenance `All49 actual big-endian binary64 conversions: four config then theta15,m15,v15; signed int32 high/low halves, no flattened oversized axis.` Same row mapping as texts.bitWordOrder. These preserve all actual original/decoded evidence, including negative-zero half -2147483648.

Remaining10 tensors all int32/precision0 equality flags, and exact provenance:

- RoundtripCoordinatesEqual:[3,15],StateVector,Parameter — `Object.is equality for prefix versus decoded theta,m,v, in that vector order.`
- FinalCoordinatesEqual:[3,15],StateVector,Parameter — `Object.is equality for actual baseline versus resumed final theta,m,v, in that vector order.`
- RoundtripFieldsEqual:[7],ContinuationField — `Exact numeric equality for prefix versus decoded fields in texts.comparisonFields order.`
- FinalFieldsEqual:[7],ContinuationField — `Exact numeric equality for baseline versus resumed fields in texts.comparisonFields order.`
- TrajectorySampleLossEqual:[3,2],Update,Comparison — `Per update: actual sample identity, then Object.is pre-update loss equality.`
- TrajectoryGradientEqual,TrajectoryThetaEqual,TrajectoryMEqual,TrajectoryVEqual:[3,15],Update,Parameter — `Object.is comparison of corresponding actual baseline/interrupted update records; no tolerance or display rounding.`
- TrajectoryFieldsEqual:[3,7],Update,ContinuationField — `Per-update exact numeric field comparisons in texts.comparisonFields order.`

### All49 texts, in exact order

Base24: `docA,docB,trainingScope,tokenizerPolicy,objectivePolicy,optimizerPolicy,iteratorPolicy,recoveryPolicy,checkpointPolicy,numericCoherence,backendPolicy,powerPremise,provenance,modelVocabulary,parameterKeys,stateFields,checkpointSlots,configFields,lossFields,comparisonFields,bitWordOrder,modelIdentity,dataIdentity,operationIdentity`. Actual literal policy strings are exactly those saved in iv53.ts, fixed across raw modes/optimizer; no authority should replace them with equivalent wording. Arrays are modelVocabulary,parameterKeys,stateFields,checkpointSlots,configFields,lossFields,comparisonFields,bitWordOrder; others strings. Vocabulary actual active order `[97,98,512]`; parameter keys15; state field descriptors9; checkpoint slot names10; config slot names5; loss fields9; discrete comparisons7; bit labels49 (config four then theta/m/v each15).

Then D=docA followed docB, each prefix `_` plus all eleven actual old texts in old order:
`corpus,input,corpusDecoded,decoded,corpusLabels,corpusExpansions,targetLabels,targetExpansions,ruleLabels,ruleExpansions,trainingStop`. Six label/expansion fields are arrays, others strings. Actual corpus/input and strict reconstructions kept; zero-merge stop and empty rule arrays kept exactly, without inventing rule tensors.

Then appended three keys `checkpointJSON` (string,actual unmodified saved prefix checkpoint), `checkpointWords` (array45,theta thenm thenv), `checkpointConfigWords` (array4,eta,beta1,beta2,epsilon). No decoded-JSON reserialization, UI placeholder or private state root. Decoded values/bits are genuine tensor/step operands above. Decoder text-only surface avoids an extra parsed-object API.

### Actual complete final frame/tensor recount and consequences

Frames: old tokenizer34+old full forward114=148. Setup1+explicit EOS2+initial RNG1+initial_state1=5, subtotal153. Each of SIX actual updates has select1+readout12+loss1+gradient17+optimizer16+advance1=48, total288. TWO actual wrap RNG frames add2:443. Actual config+state encode16 and decode16 add32:475. Recovery1:476. Coordinate comparisons15:491. Discrete fields1:492. Corresponding-update comparisons3:495. Finish1: **496**, below actual platform final cap512. All splits/modes/optimizers reach this same count; no-op/eta0/SGD rows and moments/counters are preserved. No final diagnostics or pruning/truncation.

Tensors: two*(18old tokenizer+2outer ID)=40;ActiveIDs1;two*57fullforward=114 =>155. Eighteen complete state groups*7=126 =>281. Six*(11actualreadout+1loss+4gradient)=96 =>377. Two actual49x2 bit tensors=>379. Complete ten equality tensors=> **389**. No global tensor-count cap applies. All axes/cells meet house limits. This is source review/manual arithmetic only; actual runtime outputs still UNRUN.

Exact same-backend identity uses full prefix roundtrip plus deterministic transition induction; no cross-language/library guarantee. The explicit dyadic power premise at t1..3 remains for later independent validation, together with exp/log/sqrt and same-operation backend assumptions. Signed-zero float state is preserved and compared; abstract integer counters/RNG/order use integer value semantics. Full canonical/public authority binding must include every ordered root field/summary/alias/step key/prose/tensor metadata/value/text, not a small private projection.

Seed0 remains default. Manual preparation's exact LCG states seed0→1013904223→1196435762 both highbit0 show mode2/split1 can preserve all three selected samples and weight arithmetic while final RNG differs. Seed3→1018897798→2365144877 gives baseline A,B,B versus reset-future-RNG A,B,A; this promises a sample-identity difference, not forced weight/loss divergence. Mode3/split2 resets0to0; SGD mode1 resets already-zero moments. No fake failure is manufactured in these coincidences.

## Bounded source review, parent handoff and stop

SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED. IMPLEMENTATION COMPLETE — UNVALIDATED — OWNER VALIDATION REQUIRED, scoped ONLY to this numerical author role. Parent owns final adoption/binding freeze, UI/manuscript/exercises, canonical/independent public binding, test source, integration/registry/source gate, Git and later authorized runtime validation. Parent test sources iv53-boundaries.test.ts and checkpoint-helpers.test.ts were read as text; no imports/assertions/checks executed. No architecture change beyond signed semantics was needed; no shared extension requested. Public counts/signatures/ordered inventory above are durable and ready for owner relay. Do not wait for app/ancestor messages or downstream bindings.

Exclusive changed paths: `src/parts/p13/model/checkpoint.ts`, `src/parts/p13/model/iv53.ts`, `documentation/parts/p13/C_AUTHOR_NOTES.md`. All writes used authorized BookIVsource-only require_escalated and absolute Book root cwd. No other source/note/old Book/old kernel/shared registry writes. No Git commands/mutations. Zero nested agents/delegation. All authored imports/discovery/tests/assertions/Python/NumPy/numerical scratch/oracles/fixture generation/TS/compiler/build/install/server/browser/Playwright/screenshots/a11y/offline/benchmark/profile/training executions **0**. No next54 implementation. Source52/260/12 unchanged; IV08/25 source-protected, NOT runtime-frozen.

Risks retained: runtime/type/build/parity/public-binder/library/renderer acceptance unrun under FluxGeo hold; parent must adopt and bind this actual inventory before freezing it for consumers. No runtime correctness, backend-bit portability or serializer-origin authenticity claim. No omitted required numerical model work is known from this bounded source review.

**NO-WRITE HANDOFF STOP.** This author stops writing now; parent may review/adopt/relay and close the role. No idle wait for binding work; further source correction requires a fresh bounded parent instruction.
