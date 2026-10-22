# IV52 A FIRST — actual numerical source and complete public inventory

**SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED.** FIRST numerical save, before UI or canonical binding. Owner adoption/relay, B/D final binding, chapter acceptance, checkpoint and runtime validation are not claimed. Baseline `feature/book-iv-implementation` HEAD `a2229ed22946a998cb325cd469123c23b4c2d1cc`; source counts remain 51 chapters / 255 exercises / 12 whole Parts. Actual source was saved early, then corrected under owner review to retain the house public root and alias order. All counts below are manual source counts, not executed output.

## Ownership and reached scope

Exactly three authored paths: `src/parts/p13/model/training.ts`, `src/parts/p13/model/iv52.ts`, this note. Existing caller search covered IV51 document helper, old full forward, directDistribution and old IV43 derivatives. No old source, shared schema, registry, UI, chapter, canonical Python, oracle, fixture or test source is edited. Parent owns `tests/unit/p13/iv52-boundaries.test.ts`; it was read as source and left untouched. This stage creates no UI placeholder or exported IV52 root extension. Future UI must consume the actual saved steps/tensors/texts/summary, not private local holders or a second calculation.

Read completely before production source: applicable root AGENTS, signed `documentation/dispatch/p13b.md`, primary master execution directive, chapter-authoring and numerical/tensor contracts, exact IV52 curriculum, durable `TRAINING_PREPARATION.md` and preserved independent `B_FIRST_PREPARATION.md`. Reused source closure: p13 packing, p09 iv39/bpe/unicode/text, p10 tiny, p11 choice, p07 components/ffn, p06 heads, platform numerics/trace. Independent preparation was preserved unchanged; no current canonical producer or new oracle was consulted to derive the core.

No authored imports/discovery, test, numerical scratch, Python/NumPy/oracle/fixture generator, TS/typecheck/compiler/build/install/server/browser/Playwright/screenshot/a11y/offline/benchmark/profile/training execution. Only source reads/manual math/text edits/cheap read-only Git. No Git mutation, worktree, app message or nested agent. All sibling writes used source-only escalation in the exact authorized absolute cwd. Nested agents **0**; runtime executions **0**.

## Actual public APIs and numeric coherence

`training.ts` exports `TRAINING_DEFAULTS`, `TRAINABLE_KEYS`, types `TrainingState`, `OptimizerConfig`, `OptimizerState`, `TrainingRow`, `ReadoutGradients`, and four functions:

1. `trainingState(state: unknown): TrainingState`. Ordered return is the captured raw28 object below. This is the initial raw editor boundary only; no document tokenization/Unicode semantics occur here. Return is detached ordinary data, not an issued identity or frozen training history. The wrapper's final public record is separately detached/frozen.
2. `finiteReadout(y: number[], theta: number[], classIDs: number[], trace: ComponentTrace, prefix: string): DirectDistribution`. Guard order: prefix, y exactly2 finite entries, theta exactly15 finite entries including inactive coordinates, classIDs exact length3..5 compact prefix. No raw weight or logit clamp. Per active class c compute checked product0=y0*theta[c], product1=y1*theta[5+c], sum=product0+product1, logit=sum+theta[10+c]; add one frame. Then call unchanged old `directDistribution(logits,ids,trace,prefix+'_class')`. Return is its actual detached frozen ordered object `{classIDs,logits,max,shifted,terms,denominator,logS,lse,probabilities,nextRow,nextID,nextProbability,tensors}`. No helper-added tensors or hidden metadata. Exactly 3V+3 frames, eleven tensors. Caller must scope prefixes uniquely within its trace.
3. `readoutGradients(rows: TrainingRow[], classIDs: number[], trace: ComponentTrace, prefix: string): ReadoutGradients`. Each row exact own field order `{y,probabilities,targetID,mask}`. Guard prefix then active IDs; rows dense1..4; all row-object descriptors captured before row numeric work; per row y finite[2], probabilities finite[V], targetID finite and active, mask finite0/1; each P in [0,1] and at least one positive. Count masks from zero in row order; N0 throws UNAVAILABLE. Return exact `{validTargets,rowGradients,dU,db,gradient}`; rowGradients flat[R,5], dU flat[2,5], db[5], gradient[15], all detached/frozen. Row order is the caller's explicit document/position order. All active differences/mask products/divisions and all fifteen contractions are real computations; inactive slots have structural zero derivatives without invented P. Exactly 1+R+15 frames.
4. `optimizerUpdate(state: OptimizerState, gradient: number[], config: OptimizerConfig, trace: ComponentTrace, prefix: string): OptimizerState`. State exact own order `{theta,m,v,tAdam,completedUpdates}`; config exact own order `{eta,optimizer,beta1,beta2,epsilon}`. Prefix; capture state descriptors then config descriptors; finite vectors theta,m,v,gradient each exactly15; actual finite counters; safe integer >=0 and <MAX_SAFE_INTEGER, tAdam<=completedUpdates; v>=0; tAdam0 requires m/v0; config domain guards in config order; SGD additionally requires unused m/v0 and tAdam0. All checks precede optimizer arithmetic/trace. Return exact `{theta,m,v,tAdam,completedUpdates}`, fully detached/frozen after all coordinates succeed. All new coordinates use the same old state/gradient; neither input arrays nor moments are mutated. Exactly one common setup and fifteen coordinate frames in either optimizer. No general checkpoint schema is adopted.

All helper arrays must have ordinary Array.prototype, no extras/symbols, own dense indexed data descriptors and the exact/declared length. Structural inspection precedes reading captured entry values for each array; vector numerics are then checked in index order. Holes/accessors/exotic arrays INVALID_INPUT; wrong length SHAPE_MISMATCH; nonnumber/nonfinite numeric entries NONFINITE. Exact reasons: `LABEL must be a dense ordinary array.`, `LABEL requires N entries.` or `LABEL requires MIN to MAX entries.`, `LABEL allows only indexed data and length.`, `LABEL[I] must be an own data entry, not a hole or accessor.`, `LABEL[I] must be an actual finite number.` Prefix reason `prefix must be an actual nonempty string.` IDs reason `classIDs must be the declared compact model prefix.` Object guard reasons use the raw-boundary templates below with their label. Trace is the caller's trusted house ComponentTrace observer, not an untrusted callback schema; its exceptions propagate.

The helpers validate numeric structure/domain, **not provenance or full semantic coherence**. In particular a finite y cannot prove encoder origin, and P bounds do not prove softmax identity or certify a normalized probability vector. For an actual gradient the caller must supply the actual P from the same Y/theta/classes evaluation as its loss, same targets/masks/order and fixed Y independent of theta. The wrapper satisfies this by taking y and P directly from the same saved full forward and retaining all its witness tensors/frames; post uses that same y with the actual new theta. No brand, private history, issued-record requirement, tolerance-based authentication or cache is introduced. A standalone helper calculation is a numeric calculation; it does not certify training-data/model provenance. Future53/54 must recompute genuine encoder Y and carry their own public model/data identity; they may use finite derived theta beyond initial editor bounds.

Helper-specific remaining fault literals: `rows[R].targetID must be an active class ID.`; `rows[R].mask must be numeric 0 or 1.`; `rows[R].probabilities must be nonnegative probabilities at most 1 with at least one positive entry.`; `KEY must be a nonnegative safe counter with room for one update.`; `tAdam cannot exceed completedUpdates.`; `Every second moment v must be nonnegative.`; `Zero Adam steps require zero m and v.`; `SGD requires unused zero Adam moments and tAdam=0.` All INVALID_INPUT. Nonpositive Adam bias correction: UNAVAILABLE `Adam bias corrections must be positive.` Every new arithmetic finite guard calls platform finite, NONFINITE `LABEL must be finite.` Unknown exceptions are never converted at these new helpers.

`iv52.ts` exports only `DEFAULT_IV52=TRAINING_DEFAULTS` and `deriveIV52(state: TextState): TextResult`. Local loss/forward holder types are private. The owner-requested cleanup removes public raw/documents/forwards/losses/gradient/optimizer/post roots and unused duplicate forward aliases/post holders; there is no shared schema expansion.

## Exact raw28, defaults and fault precedence

Default/validation/captured return order:

`docA='a',docB='b',merges=0,batchSize=2,u00=1,u01=0,u02=0,u03=0,u04=0,u10=0,u11=1,u12=0,u13=0,u14=0,b0=0,b1=0,b2=0,b3=0,b4=0,eta=.1,optimizer=0,beta1=.9,beta2=.999,epsilon=1e-8,mA0=1,mA1=1,mB0=1,mB1=1`.

TRAINABLE_KEYS exact theta/gradient/moment order `u00,u01,u02,u03,u04,u10,u11,u12,u13,u14,b0,b1,b2,b3,b4`. Parameter identity is explicit membership; batchSize/beta fields cannot be classified as biases by first letter. Signed zero is accepted wherever numeric zero is allowed.

1. Require actual plain/null-prototype nonarray object: INVALID_INPUT `state must be a plain object.`
2. Reflect.ownKeys exact set/count, no extras/symbols/missing: INVALID_INPUT `state must have exactly docA, docB, merges, batchSize, u00, u01, u02, u03, u04, u10, u11, u12, u13, u14, b0, b1, b2, b3, b4, eta, optimizer, beta1, beta2, epsilon, mA0, mA1, mB0, mB1 as own fields.`
3. All descriptors in default order must be own data descriptors: INVALID_INPUT `state.KEY must be an own data field, not an accessor.` Capture descriptors first; only after all28 succeed read descriptor.value into a fresh default-ordered object. No original state[key] read. Caller insertion order/nonenumerability is irrelevant. Original Proxy.get traps are avoided; platform reflection traps can throw and those unknown errors propagate.
4. docA then docB actual string types before any number: INVALID_INPUT `KEY must be an actual string, without coercion.`
5. All26 numbers in default order before either document's semantics, including unselected B, unused masks and inactive classes/Adam controls. Nonnumber/NaN/infinity: NONFINITE `KEY must be an actual finite number.` For EACH finite field, its own domain is checked before advancing. Finite huge values fail domain, not an accidental float conversion. Domains/reasons: merges integer0..2 `merges must be an integer from 0 to 2.`; batchSize1/2 `batchSize must be 1 or 2.`; U[-2,2] `KEY must be between -2 and 2.`; bias[-4,4] `KEY must be between -4 and 4.`; eta[0,1] `eta must be between 0 and 1.`; optimizer/four masks numeric0/1 `KEY must be numeric 0 or 1.`; beta1/beta2[0,1), excluding1 `KEY must be at least 0 and less than 1.`; epsilon[1e-8,1] `epsilon must be between 1e-8 and 1.` All finite domain faults INVALID_INPUT.
6. Complete actual `tokenizePackingDocument(docA,merges,'docA')`, then B even at batch1. Unchanged IV51 helper order: field/string/merge checks; UTF16 length>2 UNSUPPORTED_SIZE `FIELD: more than 2 UTF-16 units necessarily exceeds this 2-byte field.`; actual old IV39 with corpus abab/eos0; strict all-surrogate scan before byte-size; actual saved SourceBytes.length>2 UNSUPPORTED_SIZE `FIELD: the actual UTF-8 encoding exceeds 2 bytes; shorten this field explicitly.`; alphabet UNAVAILABLE `FIELD: only raw a/b letters are supported; no trimming or normalization is performed.`; empty UNAVAILABLE `FIELD: provide a nonempty document; its first content piece is given.` Old malformed-surrogate reason retains `FIELD: Unpaired high surrogate at UTF-16 offset I.` / low counterpart, INVALID_INPUT. Outer>2 precedes malformed inner strings; valid supplementary/three-byte scalars reach actual-byte failure; valid é reaches alphabet failure. No truncation/normalization.
7. Select actual rows and count masks. N0 UNAVAILABLE `No selected real target has mask 1; the masked mean is undefined.` after both actual tokenizers, before any old forward, gradient/update or counter advance. An unused A1 or unselected B mask cannot rescue N0. This failure returns only the unavailable root, no partial trace/objective/zero mean/PPL1/state.
8. N>0: every selected document gets a real old full forward even if all its rows have mask0. New target consistency guard INVALID_INPUT `Every shifted target must be an active model class.` Impossible under validated current helper outputs; no fallback lookup. New final source cap UNSUPPORTED_SIZE `IV52 supports at most 441 complete trace frames.` Old trace.add cap512 remains unchanged.

New wrapper catch is **only instanceof NumericalFault**, then snapshot(unavailable(error)); every unknown escaping error propagates. Old IV39's historical catch-all remains read-only and is explicitly inherited; a new wrapper cannot retroactively recover unknowns it already converted. No stronger old-helper exception guarantee is claimed.

## Public root, exact summary/alias order and text inventory

Defined root EXACT order `{status:'defined',outputs,steps,tensors,texts}`. Unavailable EXACT `{status:'unavailable',code,reason}`. No other root keys. All nested plain snapshots are detached/deep frozen by snapshot; typed arrays never enter the record. The wrapper returns the house TextResult. Public helper return objects above are separate APIs, not extra IV52 roots.

outputs has exactly45 initial summary keys, in this order:

`meanNLLBefore,meanNLLAfter,validTargets,completedUpdates,lossSumBefore,lossSumAfter,lossChange,merges,batchSize,classCount,byteBound,tokenizerCalls,appendedEOS,fullForwardCalls,postReadoutRows,predictionRows,trainableParameters,fixedEncoder,tAdam,frames,tensorCount,docAContentTokens,docBContentTokens`, then docA followed by docB, each prefix `_` plus `corpusBytes,byteCount,actualMerges,tokenCount,requestedMerges,corpusTokens,eos,byteBound,vocabularyItems,corpusEqual,equal`.

Then append **every** saved step output once, in step order and that output object's insertion order, as `${step.id}_${key}`. No input aliases, private projection or precopied old aliases in summary. This fixes the owner-found first-save alias-order defect; only eleven old summaries per document are copied before textResult. Old inner byteBound remains24 and eos0, outer byteBound2; both full tokenizer reconstructions/actual merge counts are preserved. Aliases are exact copies of saved numerical outputs, not recomputation. Different step/document/phase scopes cannot overwrite one another. Root first four summaries remain meanBefore,meanAfter,N,completedUpdates.

texts EXACT base13 order: `docA,docB,trainingScope,tokenizerPolicy,batchPolicy,objectivePolicy,gradientPolicy,updatePolicy,postPolicy,numericCoherence,lossChangePolicy,provenance,modelVocabulary`. Then docA followed docB each prefix `_` plus eleven untouched old keys `corpus,input,corpusDecoded,decoded,corpusLabels,corpusExpansions,targetLabels,targetExpansions,ruleLabels,ruleExpansions,trainingStop`. Total35 entries. All are strings except modelVocabulary and the six old label/expansion keys per doc, which are string arrays. modelVocabulary actual class order `compact row C: public ID ID`. docA/B retain exact raw strings; old corpus/input/reconstructions/JSON-byte-expansion labels come from actual tokenizer records. Only updatePolicy branches (literal SGD/Adam prose in iv52.ts); other new policy prose is unconditional, including batch1/2 explanation. Old trainingStop is zero-merges text or completed-budget text; fixed abab at <=2 never stops early. Old prose/shape/provenance literals are retained, not reauthored from summary values.

## Complete ordered frame and key inventory

Notation: `D`=docA/docB, `F`=forwardA/forwardB, `P`=postA_t/postB_t. `L` raw ASCII byte length1..2, `T` real content-token count1..2 after actual BPE, `V=3+merges`, `R=sum selected T`. Numbered indices ascend unless the old nonoverlapping scan actually skips a consumed position. Every public step has exact fields `{id,label,equation,explanation,inputs,outputs}`, no state. All scalar boolean evidence is numeric0/1. Literal old label/equation/explanation fields are copied unchanged, only scoped id changes. Tensor provenance scoping is specified below.

Overall actual order:

1. setup.
2. All actual D=docA tokenizer frames, docA_append_eos; then all docB frames, docB_append_eos.
3. count.
4. Entire F=forwardA initial full forward, then forwardB only at batch2. Mask0 selected docs still included.
5. All F_loss_t in A then B position order; before_mean.
6. gradient_count; gradient_row_0..R-1; gradient_parameter_0..14.
7. optimizer_setup; optimizer_parameter_0..14.
8. For every selected row in A/B-position order: P_readout_c for active c, P_class_max, P_class_exp_c, P_class_normalize, P_class_probability_c, P_class_argmax, P_loss.
9. after_mean; finish. Tensor saving emits no extra arithmetic frames.

New outer keys, ordered (braces preserve insertion order):

- setup in all26 numeric raw fields in default order; out `{byteBound,tokenizerCalls,appendedEOS,classCount,trainableParameters,fixedEncoder}`.
- D_append_eos in `{docID,contentTokens,tokenizerEOS}`; out `{eosPosition,eosID,sequenceTokens}`. Records the helper's one actual append; no second append operation.
- count in `{batchSize}`, then for each actual r `{docIDr,positionr,inputIDr,targetIDr,targetRowr,maskr}`; out `running0..R-1,predictionRows,validTargets`. Count starts0 and adds actual masks; no unused slot rows.
- F_loss_t and P_loss in `{docID,position,targetID,targetRow,mask,max,targetLogit,logS,probability,previousSum}`; out `{gap,nll,weightedNLL,lossSum}`. gap=max-targetLogit; nll=gap+logS; weightedNLL=mask*nll; lossSum=previousSum+weightedNLL. Separate before/after running sums start0. Every real row retains actual target probability even when its loss mask0; no clipping or log(probability) substitution.
- before_mean in `{lossSumBefore,validTargets}`; out `{meanNLLBefore}`. One division, not a mean of document means.
- gradient_count in `mask0..R-1`; out `running0..R-1,validTargets`. This helper actually recomputes the denominator from its own supplied masks, with an explicit frame rather than pretending no arithmetic happened.
- gradient_row_r in `{r,targetID,targetRow,mask,validTargets}`, then for each ACTIVE c `{probabilityc,indicatorc}`. Out for EVERY c=0..4 first `activec`, then if active `{differencec,maskedc,gradientc}` else only `gradientc=0`. No inactive Pc/difference is fabricated. difference=P-indicator; masked=mask*difference; gradient=masked/N.
- gradient_parameter_k for U k<10 in `{k,c,d,active}`, then for each r `{gr,yr}`; out interleaved `{productr,runningr}` per row, then `gradient`. product=Y[r,d]*g[r,c], immediate sum from0. For bias k10..14, d=-1 metadata, in `{k,c,d,active}`, then `g0..R-1`; out `running0..R-1,gradient`, direct additions from0 without invented feature products. All15 frames including inactive coordinates.
- optimizer_setup in `{eta,optimizer,beta1,beta2,epsilon,tAdam,completedUpdates}`; out `{completedNew,tNew}`. Adam appends `{oneMinusBeta1,oneMinusBeta2,power1,power2,correction1,correction2}` in that order. Each complement/power/correction computed ONCE. SGD computes none of that Adam arithmetic.
- optimizer_parameter_k in `{k,theta,gradient,eta,mOld,vOld}`. Adam appends `{beta1,beta2,oneMinusBeta1,oneMinusBeta2,correction1,correction2,epsilon,tNew}`. SGD out `{mNew,vNew,delta,thetaNew}` with m/v0, delta=eta*g then thetaNew=old-delta. Adam out EXACT `{mDecay,mProduct,mNew,square,vDecay,vProduct,vNew,mHat,vHat,root,denominator,normalized,delta,thetaNew}`. Reassigning existing mNew/vNew keys does not reorder them. Actual order mDecay=beta1*mOld, mProduct=(1-beta1)*g, mNew=sum; square=g*g; vDecay=beta2*vOld; vProduct=(1-beta2)*square; vNew=sum; mHat=mNew/correction1; vHat=vNew/correction2; root=sqrt(vHat); denominator=root+epsilon; normalized=mHat/denominator; delta=eta*normalized; thetaNew=old-delta. No algebraic first-step simplification replaces the saved computations.
- P_readout_c in `{c,y0,u0,y1,u1,bias}`; out `{product0,product1,sum,logit}`; feature0 product then feature1 product, sum, bias last. Finite new weights are not revalidated through raw old bounds.
- P_class_max in `z0..V-1`; out `{max}`. P_class_exp_c in `{c,logit,max}`; out `{shifted,term}`. P_class_normalize in `term0..V-1,max`; out `running0..V-1,denominator,logS,lse`. Running denominator starts0 in compact class order. P_class_probability_c in `{c,term,denominator}`; out `{probability}`. P_class_argmax in `z0..V-1`; out `{nextRow,nextID,nextProbability}`. All are unchanged actual directDistribution steps; maximum/greedy prediction never becomes training data. No raw [-40,40] clamp.
- after_mean in `{lossSumAfter,validTargets,meanNLLBefore}`; out `{meanNLLAfter,lossChange}`.
- finish in `{tokenizerFrames,forwardFrames,predictionRows,optimizer}`; out `{tokenizerCalls,appendedEOS,fullForwardCalls,postReadoutRows,validTargets,completedUpdates,tAdam}`. postReadoutRows counts actual successful finiteReadout calls. Counters are measured by these bounded loops, not another fabricated full forward.

### Both complete old tokenizer traces

For EACH document prefix D_, actual old order:

`setup`; `corpus_scalar_0..3`; `source_scalar_0..L-1`; for rank r0..merges-1 all `train_count_r_p` adjacent positions, `train_compare_r_j` sorted candidates, `train_select_r`, `train_rule_r`, `train_replace_r_p` actual disjoint scans; then all `encode_replace_r_p` by rank; `corpus_expand_0..Nc-1`; `corpus_decode_0..3`; `target_expand_0..T-1`; `target_decode_0..L-1`; `roundtrip`. Fixed abab has no train_stop at merges<=2. Old eos0 emits no target_eos/strip_eos. The separate D_append_eos follows this entire record.

Complete old tokenizer scalar keys:

- setup in `{requestedMerges,eos}`; out `{corpusUnits,corpusScalars,utf16Units,scalarCount,byteBound,mergeBase,mergeBound,EOS}`.
- corpus/source_scalar_i accepted ASCII in `{scalarIndex,utf16Offset,utf16Width,codePoint,unit0}`; out `{byteOffset,byteWidth,payload0,byte0}`. No accepted IV52 defined record has multibyte/supplementary scalar keys; such outer inputs fail before publication.
- train_count_r_p in `{rank,position,left,right,countBefore}`; out `{countAfter,distinctPairs}`.
- train_compare_r_j in `{candidateIndex,left,right,frequency,bestLeft,bestRight,bestFrequency}`; out `{take,frequencyGreater,frequencyEqual,lexSmaller,bestLeft,bestRight,bestFrequency}`.
- train_select_r in `{rank,currentLength,candidateCount}`; out `{id,left,right,frequency}`.
- train_rule_r in `{id,left,right,leftWidth,rightWidth}`, then `leftByte0..` then `rightByte0..`; out `{byteWidth}`, then `byte0..` actual expansion. Rank0 two single bytes, rank1 two two-byte operands; complete expansions retained.
- train/encode_replace_r_p in `{rank,position,inputLength,left,right,newID,currentID,nextID,outputLength}`; out `{matched,id,consumed,nextPosition,outputLength}`. Actual skipped positions remain skipped; no fake contiguous scan. nextID=-1 is metadata for no next token.
- corpus/target_expand_i in `{index,id}`; out `{byteOffset,byteWidth}`, then all actual `bytej` (including four bytes for merged corpus ID257).
- corpus/target_decode_i accepted ASCII in `{scalarIndex,byteOffset,byteWidth,byte0}`; out `{payload0,accumulator0,codePoint,utf16Width,unit0}`.
- roundtrip in `{corpusOriginalUnits,corpusDecodedUnits,corpusDecodedByteCount,originalUnits,decodedUnits,decodedByteCount}`; out `{corpusTokens,tokenCount,corpusEqual,equal}`.

Rank0 actual fixed-corpus rule (97,98)->256 bytes[97,98]; rank1 (256,256)->257 bytes[97,98,97,98]. Active prefix includes learned257 at merges2 even though no two-byte document emits it. No hand lookup replaces old tokenization; both actual old records independently learn the fixed corpus. Their full-byte vocabulary size257+merges differs from V=3+merges.

### Every selected old full-forward trace

For F_ and T=1..2, B=H=1,Dk=Dv=2, old order BEFORE applying F_:

`input_t` all t; `ln1_t_statistics` then `ln1_t_feature_0,1` for each t; `heads_setup`; all `heads_project_Q_0_t_0_f`, then K, then V (t then f0,1); for Q,K,V each `heads_reshape_ID`, then `heads_permute_ID_0_0_t_f`; all `rope_Q_t`, then all `rope_K_t`; all `heads_score_0_0_i_j` in query/key order; all `heads_row_0_0_i`; all `heads_head_mix_0_0_i_f`; all `heads_concat_0_t_0_f`; all `heads_output_0_t_d`; all `residual1_t_d`; `ln2_t_statistics` then `ln2_t_feature_0,1` per t; all `ffn_hidden_0_t_m` m0..2; all `ffn_relu_0_t_m`; all `ffn_output_0_t_d`; all `residual2_t_d`; for each t all `readout_t_c`, `class_t_max`, all `class_t_exp_c`, `class_t_normalize`, all `class_t_probability_c`, `class_t_argmax`. No target lookup/loss is invented inside this old kernel; wrapper F_loss_t comes later.

All old full-forward scalar keys:

- input_t in `{t,inputID}`; out `{inputRow,x0,x1}`.
- ln1/ln2_t_statistics in `{x0,x1,epsilon}`; out `{sum,mean,centered0,centered1,square0,square1,squareSum,variance,variancePlusEpsilon,denominator}`. Actual population variance/epsilon1. ln1/ln2_t_feature_d in `{d,source,denominator,gamma,beta}`; out `{normalized,scaled,value}`.
- heads_setup in EXACT54 keys: `B,T,H,Dk,Dv,x000,x001,x010,x011,x020,x021,x100,x101,x110,x111,x120,x121,wq000,wq001,wq010,wq011,wq100,wq101,wq110,wq111,wk000,wk001,wk010,wk011,wk100,wk101,wk110,wk111,wv000,wv001,wv010,wv011,wv100,wv101,wv110,wv111,mode,valid0,valid1,valid2,shift,wo000,wo001,wo010,wo011,wo100,wo101,wo110,wo111`; out `{B,T,D,H,Dk,Dv}`. Existing defaults plus tiny's actual overrides, no omitted inactive setup fields. X active entries are actual LN1. B/H1, mode1, shift0; Q/K/V/WO active identity2.
- heads_project_ID_0_t_0_f in `{b,t,h,f,x0,x1,w0,w1}`; out `{product0,product1,value}`.
- heads_reshape_ID in `{B,T,H,F,features,elements}`; out `{elements}`. heads_permute_ID_0_0_t_f in `{b,h,t,f,feature,sourceOffset,destinationOffset,sourceValue}`; out `{value}`. Reshape then declared axes[0,2,1,3] permutation, no hidden head conversion.
- rope_ID_t in `{t,x0,x1,base,exponent}`; out `{frequency,angle,cos,sin,product0,product1,product2,product3,rotated0,rotated1}`. Q/K only, angle=t, no additive position embedding, V unchanged. Position0 rotation identity in exact math; source still saves actual sin/cos/products.
- heads_score_0_0_i_j in `{b,h,i,j,Dk,divisor,q0,k0,q1,k1}`; out `{product0,product1,raw,score}`. Includes future cells before the mask; divisor=sqrt2.
- heads_row_0_0_i in `{b,h,i,mode,shift}`, then `score0..T-1`, then `allowed0..T-1`; out `{max,denominator}`, then `shiftedj` ONLY j<=i, then every `term0..T-1`, then every `p0..T-1`. Forbidden terms/P exactly0; no invented forbidden shifted value. The old stableSoftmax loops sum actual terms from0 in key order.
- heads_head_mix_0_0_i_f in `{b,h,i,f}`, then for every j `{pj,vj}`; out all `product0..T-1`, then all `running0..T-1`, then `value`. Each product is computed then immediately summed, even forbidden zero*V. Object key grouping does not change actual arithmetic order.
- heads_concat_0_t_0_f in `{b,t,h,f,concatFeature,sourceOffset,destinationOffset,sourceValue}`; out `{value}`.
- heads_output_0_t_d in `{b,t,d}`, then joined c0,1 each `{cc,wc}`; out `{product0,product1,running0,running1,value}`.
- residual1_t_d / residual2_t_d in `{t,d,left,right}`; out `{value}`. Same named shapes, no broadcasting.
- ffn_hidden_0_t_m in `{b,t,m,x0,x1,w0,w1,bias}`; out `{product0,product1,sum,preactivation}`. ffn_relu_0_t_m in `{b,t,m,preactivation}`; out `{activation}`. ffn_output_0_t_d in `{b,t,d,h0,w0,h1,w1,h2,w2,bias}`; out `{product0,product1,product2,running0,running1,running2,sum,value}`. Actual three hidden coordinates, with the computed zero third unit retained. No fake 2x2 FFN.
- readout_t_c in `{t,c,y0,u0,y1,u1,bias}`; out `{product0,product1,sum,logit}`.
- class_t_max in `z0..V-1`; out `{max}`. class_t_exp_c in `{t,c,logit,max}`; out `{shifted,term}`. class_t_normalize in `term0..V-1,max`; out `running0..V-1,denominator,logS,lse`. class_t_probability_c in `{t,c,term,denominator}`; out `{probability}`. class_t_argmax in `z0..V-1`; out `{nextRow,nextID,nextProbability}`. Computed-logit exact ties keep smallest compact class; predictions remain inspectable evidence, never teacher-forcing inputs.

## Complete ordered tensors, metadata and provenance

Every tensor EXACT keys `{id,shape,axes,dtype,values,provenance,precision}`. Ordinary flat row-major values, named axes as listed, no omitted tensor. Integers use precision0; float64 precision8. The old attention bool mask retains its actual precision8, not a relabelled int32 presentation. All old metadata/provenance literals remain unchanged after adding only their specified scope prefix. There is no tensor-count128 cap.

Actual global order: docA old tensors then docA_ContentIDs/SequenceIDs; docB old tensors then docB_ContentIDs/SequenceIDs; ActiveIDs; six row-metadata tensors; all forwardA tensors then forwardB if selected; all post distribution tensors in selected row order; seven Before phase tensors then seven After; dLogits,dU,db,Gradient; four Before optimizer tensors then four After; UAfter,BiasAfter. No unselected B neural tensor exists.

### Old tokenizer tensors for each D

All dtype int32, precision0. Prefix IDs `D_`; provenance EXACT `Actual D IV39 call; fixed corpus abab, EOS off. ` + original old provenance. Old array/shape/axis/value/precision untouched.

1. CorpusCodePoints,CorpusUTF16Offsets,CorpusUTF16Widths,CorpusByteOffsets,CorpusByteWidths:[4],Scalars; CorpusBytes:[4],Bytes.
2. SourceCodePoints,SourceUTF16Offsets,SourceUTF16Widths,SourceByteOffsets,SourceByteWidths:[L],Scalars; SourceBytes:[L],Bytes.
3. TrainInitialIDs:[4],Tokens.
4. For each rank r: TrainRrCandidateLeft,TrainRrCandidateRight,TrainRrCandidateFrequency:[Kr],Candidates; TrainRrBefore:[current corpus length],Tokens; TrainRrAfter:[new corpus length],Tokens. K0=2,4->2 tokens; K1=1,2->1.
5. CorpusIDs:[Nc],Tokens, Nc=4/2/1 for merges0/1/2.
6. Only at merges>0: RuleIDs,RuleLeft,RuleRight:[merges],Rules; Rule256Bytes:[2],Bytes; Rule257Bytes:[4],Bytes only merges2. No fake empty rule tensors at merges0.
7. EncodeInitialIDs:[L],Tokens; each rank EncodeRrBefore,EncodeRrAfter:[actual stream length],Tokens; TargetIDs:[T],Tokens.
8. CorpusDecodedBytes:[4],Bytes; TargetDecodedBytes:[L],Bytes.

Provenance meanings are the original integerTensor literal declarations in iv39/bpe: validated exact codepoints/UTF16 offsets and widths/UTF8 offsets and widths/manual bytes; initial corpus IDs; sorted real candidate columns; complete before/after replacement passes; final corpus IDs; ranked rule IDs/operands/byte expansions; initial/final target IDs; actual bytes passed through strict reconstructions. No tokenizer metadata is replaced with a made-up two-byte internal bound.

D_ContentIDs:[T],ContentPosition and D_SequenceIDs:[T+1],DocumentPosition int32 precision0. Literal provenance respectively `Actual old EOS-off TargetIDs, copied without lookup or retokenization.` and `Actual content IDs followed by exactly one explicit EOS512.` Each appears immediately after its D tokenizer group. ActiveIDs:[V],Class int32 precision0, provenance `Restricted active prediction classes, not the full tokenizer vocabulary; public IDs are labels.`

RowDocIDs,RowPositions,InputIDs,TargetIDs,TargetRows,RequestedMask:[R],PredictionRow int32 precision0 in that order. Common literal provenance `Selected real shifted rows in document then ascending position order; no padding or unselected document rows.` DocIDs0/1, positions restart0, targets actual sequence[1:], RequestedMask numeric0/1. No EOS input row is added; EOS is the last target, first piece given.

### All57 old full-forward tensors for each selected F

Prefix IDs `F_`; provenance EXACT `Actual isolated F at initial weights; positions restart at zero. ` + old tensor provenance. All dtype float64 precision8 EXCEPT six int32 precision0 ID/row tensors and the one bool precision8 permission tensor marked below. B=H1; T actual1..2. Old local tensor order:

1. AllClassIDs:[5],ModelRow int32; ClassIDs:[V],Class int32; E:[5,2],ModelRow,D; U:[2,5],D,ModelRow; Bias:[5],ModelRow; InputIDs:[T],Position int32; InputRows:[T],Position int32.
2. X,LN1:[1,T,2],B,T,D.
3. ProjectionX:[1,T,2],B,T,D; ProjectionWQ:[2,2],D,QueryFeature; ProjectionWK:[2,2],D,KeyFeature; ProjectionWV:[2,2],D,ValueFeature; ProjectionQConcat:[1,T,2],B,T,QueryFeature; ProjectionKConcat:[1,T,2],B,T,KeyFeature; ProjectionVConcat:[1,T,2],B,T,ValueFeature.
4. ProjectionQSplit:[1,T,1,2],B,T,H,Dk; ProjectionQHeads:[1,1,T,2],B,H,T,Dk; ProjectionKSplit/KHeads same respective shapes/axes; ProjectionVSplit:[1,T,1,2],B,T,H,Dv; ProjectionVHeads:[1,1,T,2],B,H,T,Dv. Q pair then K pair then V pair.
5. RotatedQHeads,RotatedKHeads:[1,1,T,2],B,H,T,Dk; RoPEAngles,RoPECos,RoPESin:[T],Position.
6. Attentionraw,Attentionscores,Attentionallowed,Attentionlogits,Attentionprobabilities:[1,1,T,T],B,H,Query,Key. Attentionallowed bool, exact true iff key<=query. AttentionOHeads:[1,1,T,2],B,H,Query,Dv.
7. AttentionC:[1,T,2],B,T,JoinedValue; AttentionWO:[2,2],JoinedValue,D; AttentionOutput:[1,T,2],B,T,D.
8. R1,LN2:[1,T,2],B,T,D.
9. W1:[2,3],D,HiddenFeature; b1:[3],HiddenFeature; Z,Hidden:[1,T,3],B,T,HiddenFeature; W2:[3,2],HiddenFeature,D; b2:[2],D; F:[1,T,2],B,T,D.
10. Y:[1,T,2],B,T,D.
11. Logits:[T,V],Position,Class; Max:[T],Position; Shifted,Terms:[T,V],Position,Class; Denominator,LogS,LSE:[T],Position; P:[T,V],Position,Class; NextRows,NextIDs:[T],Position int32; NextProbability:[T],Position.

Old provenance remains the source literal per tensor: complete compact row map/active prefix; validated hand-set initial E/U/bias including inactive slots; actual observed IDs/gather rows; actual embedding X and LN1; actual active projection matrices/concat features; declared reshape/permutation; actual Q/K rotations and angle/cos/sin; causal mask and scores/allowed-key distribution/mixing; declared head concat/identity WO; identical-shape residual R1; LN2; actual 2x3 W1, all three preactivations/ReLUs including zero, 3x2 W2 and F; identical-shape final Y; full active readout/distribution and computed-logit winner. Tiny's own provenance suffixes are also preserved: projections say source LN1/unrotated Q/K; attention says Q/K rotated and V projected; joined tensors identify AttentionOHeads and identity2 WO. The outer wrapper prepends scope, never rewrites these literals or replaces them with model-origin claims the helper cannot establish.

### All eleven old directDistribution tensors for every P

Prefix IDs `P_`; provenance EXACT `Actual P updated readout on saved initial Y, not another encoder forward. ` + unchanged old provenance. Order: ClassIDs:[V],Class int32/precision0; Z:[V],Class; Shifted:[V],Class; Terms:[V],Class; Denominator:[1],Scalar; LogS:[1],Scalar; LSE:[1],Scalar; P:[V],Class; NextRow:[1],Decision int32/precision0; NextID:[1],Decision int32/precision0; NextProbability:[1],Decision. Others float64 precision8. These are actual returned directDistribution tensors, no added fake class/target probability. Original provenance distinguishes finite computed logits/no clipping, max shift, actual exp terms, ordered denominator, ln denominator, saved max+logS, actual P, lowest compact winner, public winner ID and its actual probability. The associated step prefix is `P_class_` while affine steps are `P_readout_`; tensor IDs are exactly P_ClassIDs/P_Z/etc, not another nested `class` tensor scope.

### Remaining new float and optimizer tensors

1. BeforeMax,BeforeTargetLogits,BeforeTargetProbability,BeforeGap,BeforeNLL,BeforeWeightedNLL,BeforeLossRunning; then After equivalents. All [R],PredictionRow float64 precision8; common literal provenance `Actual saved phase-specific target/loss operands and ascending masked reduction; no display rounding.` Values are copied saved rows, including mask0 actual NLL/P. Full class logits/P remain in F_/P_ tensors, not padded to five invented classes.
2. dLogits:[R,5],PredictionRow,ModelRow; dU:[2,5],D,ModelRow; db:[5],ModelRow; Gradient:[15],Parameter. Float64 precision8. Literal provenance respectively `Active mask*(P-indicator)/N from actual initial distributions; inactive structural zeros, no inactive P.`, `Immediate document/position-ascending sums of actual fixed Y times dLogits.`, `Document/position-ascending sums of actual dLogits, including inactive zeros.`, `Ordered u00..u04,u10..u14,b0..b4 analytic readout-only gradient.`
3. ThetaBefore,MBefore,VBefore:[15],Parameter float64 precision8; CountersBefore:[2],Counter int32 precision0. Then ThetaAfter,MAfter,VAfter,CountersAfter, same respective metadata. Literal provenance `Detached simultaneous optimizer parameters in TRAINABLE_KEYS order.`, `Actual first moments; unused SGD moments are zero.`, `Actual nonnegative second moments; unused SGD moments are zero.`, `Ordered Adam-only tAdam, global completedUpdates; no update on an unavailable objective.` Initial moments/counters0; SGD after counters[0,1], Adam[1,1]. Eta0 does not suppress completed updates/Adam moment calculation.
4. UAfter:[2,5],D,ModelRow float64 precision8 provenance `Actual updated finite readout matrix; no raw-editor clamp.`; BiasAfter:[5],ModelRow float64 precision8 provenance `Actual updated finite biases; may exceed initial raw bounds.` Exact stored slices of ThetaAfter, not another update or raw revalidation.

## Final exact manual counts and reachable branches

Let L_D=1..2 raw bytes, T_D actual content tokens (T=L except raw ab becomes1 at merges>=1), selectedDocs=batchSize, R=sum selected T, V=3+merges. Both document tokenizers always run. From the actual old loops, per-document tokenizer frames B_D are:

- merges0: `14+3*L_D` (one-byte17, two-byte20).
- merges1: `21+2*L_D+2*T_D` (one-byte25, ab27, other two-byte29).
- merges2: `25+2*L_D+3*T_D` (one-byte30, ab32, other two-byte35).

Old full forward exact `F(T,V)=T*T+43*T+3*T*V+4`: gather T; LN1 3T; head setup/three reshapes4; projections+permutations12T; Q/K RoPE2T; scoresT²; key softmax/value mixing3T; concat/WO4T; residual1 2T; LN2 3T; three hidden affines/three ReLUs/two FFN outputs8T; residual2 2T; readout/class distribution3TV+3T. No tensor creation adds frames. The complete final IV52 frame formula is

`B_A+B_B + sum_selected F(T_D,V) + R*(3*V+6) + 39`.

The R term includes post readout/distribution (3V+3), before loss1, gradient row1, after loss1. Constant39 includes setup1 + explicitEOS2 + wrapper count1 + before mean1 + gradient count1 + parameter contractions15 + optimizer setup1 + coordinate updates15 + after mean1 + finish1. Thus **39+3R** is all the actual new framing outside post distributions. This replaces the provisional partial426 argument; no old operation is dropped to fit the cap. SGD and Adam have identical frame counts; Adam saves more arithmetic keys within its same sixteen frames.

Default one-byte merges0 batch2: `34+114+30+39=217` frames. Default batch1: `34+57+15+39=145`. Reachable maximum at A=aa/B=bb, merges2,batch2,N>0: `70+248+84+39=441`, strictly below512 by71. The full source checks >441 before publishing. The maximum is tight because both tokenizer35 and forward124 and two-row post counts are simultaneously reached by these non-ab documents. Mask edits with N>0, optimizer toggle, raw finite readout changes and eta0 do not change the frame count; N0 returns unavailable before all neural work rather than a shortened defined record.

Actual tensor counts: each old tokenizer has Q=18/29/37 at merges0/1/2 (independent of valid document length because optional rule groups depend on merge count and no content array is empty). Every selected old forward has57; each post distribution11; new fixed groups39. Therefore

`tensorCount=2*Q + 57*selectedDocs + 11*R + 39`.

The new39 split is document content/sequence4 + ActiveIDs1 + row metadata6 + phase losses14 + gradients4 + optimizer before/after8 + UAfter/BiasAfter2. Default batch2 **211** tensors, default batch1 **143**, reachable maximum **271**. There is deliberately no artificial128 cap. Dtypes by formula: int32 `2Q+13+6*selectedDocs+3R`, bool `selectedDocs`, float64 `26+50*selectedDocs+8R`; e.g. default67/2/142 sum211, max111/2/158 sum271. Largest axis15, largest tensor20 cells (dLogits[4,5]); old ranks<=4, old forward tensors<=10 cells, no axis>64/cells>4096.

Summaries EXACT45 (23 new + eleven per tokenizer); texts EXACT35 (13 base + eleven per tokenizer); roots EXACT5 defined /3 unavailable. All alias keys are determined by the complete ordered step/key inventory above. For additional manual cardinality cross-check, old tokenizer alias counts at valid L/T are `60+12L` for merges0, `93+10L+7T` for merges1, `114+10L+12T` for merges2. Each old full forward's alias count is `9+137T+8TV+10T*T+T*(T+1)/2`. New aliases outside old tokenizer/full-forward traces are `(10V+52)*R+102` for SGD, or the same with constant258 for Adam (extra156 actual moment/setup outputs). Hence whole outputs count is45 + both tokenizer alias counts + selected old-forward alias counts + that new alias count. Defaults: **817** SGD / **973** Adam. Max-length merges2 batch2: **1683** SGD / **1839** Adam. These are manual counts of actual object keys, never fabricated serialized output, generated decimals or a passing assertion.

Reachable branch inventory:

- merges0 gives actual byte content and classes[97,98,512]. merges1 adds actual class256 and actual ab replacement. merges2 adds actual class257; the second target pass still scans retained short streams even when it cannot match257. All classes compute real probabilities, including unseen but active learned pieces. Inactive raw coordinates remain validated and have structural zero derivatives.
- batch1 retains both full tokenizer records/old texts and document content/sequence tensors, selects A only, omits all B forward/post/neural-loss rows. batch2 evaluates A then B. Each old forward is independent B1 with positions0..T-1; no invented batch2 old tensor axis or packed permission implementation.
- T1 uses only mask slot0. T2 uses slots0,1. All raw slots validate first; unused slots never add targets. Unequal lengths use one total token denominator, never an average of document means. N0 unavailable cannot be rescued by unselected B/unused A1.
- For N>0, mask0 rows and even wholly mask0 selected documents retain all genuine old forward/readout/NLL/post computations; only weighted loss and analytic gradients are masked. Mask is a loss mask, not an attention mask. No fully masked attention call is manufactured; old causal row always has itself.
- SGD after moments all0, tAdam0, completed1; Adam after actual moments/tAdam1/completed1. Eta0 can leave theta/logits/loss numerically unchanged while completed counter advances and Adam moments may change. No strict loss/state divergence is forced on a degenerate example.
- Initial U/bias editor limits do not constrain finite derived weights. All fifteen updates occur before any post logits. All derived products/sums/divisions/powers/square roots have finite checks; arithmetic failure publishes no partial new state/result. Readout helper never calls forwardTiny with updated theta.
- Loss decrease/equality/increase are all honest possible outcomes. Computed-logit winners are retained but never become observed training IDs, targets or gradients. No PPL computation, full-encoder derivative, random shuffling/checkpoint/generalization implementation, or fabricated curve is included in IV52.

## Independent hand anchors and source obligations

Preserved independent paper establishes exact-real alpha=1/sqrt5, d=1/2+alpha, r=d/sqrt(1+d²), A=1+alpha+r, actual one-byte Y_a=(A,-alpha),Y_b=(-alpha,A). The source uses the actual 2x3x2 FFN (computed zero third unit), no additive position embedding, Q/K RoPE at position0, and both population feature normalizations with epsilon1. These Y are independent of U/bias for every valid current document, not just the anchor.

At default V3 set Z=expA+exp(-alpha)+1, p=expA/Z,q=exp(-alpha)/Z,s=1/Z. Before mean is exactly lnZ in real arithmetic. dU row0 `((A*p-alpha*q)/2,(A*q-alpha*p)/2,(A-alpha)*(s-1)/2,0,0)`; row1 swaps first two; db `((p+q)/2,(p+q)/2,s-1,0,0)`. SGD uses theta-.1*g. First Adam still computes all actual powers/moments/corrections; real-arithmetic simplification theta-eta*g/(abs(g)+epsilon) is explanatory only and never replaces trace operations. No decimal IEEE fixture is invented from these expressions.

Independent nonmonotonic case (parent-owned source test) A=a,B=aa,merges0,batch2,mA0=mB0=1,mB1=0,unused mA1=1, all U0,bias[1,-4,-1,0,0],eta1SGD. Both included rows have the same actual first-position Y_a and targets EOS/a. With C=1+A²+alpha²>11/2 and D=P_a-P_EOS>3/4, centered updated logit x'=1-CD/2<-17/16, so the exact-real objective rises by the preserved paper proof. Also b1New=-4-P_b<-4: the new source's finite-only post path is necessary. B's masked second row is still fully evaluated. Owner independently adopted the feature/proof reconciliation; binary64 witness/parity remains a separate unrun D obligation, not an inferred runtime test pass.

Gradient-check sources must freeze actual features/classes/tokenizer/targets/masks and vary one finite U/bias only. Mathematical extensions may cross initial raw editor bounds; no raw revalidation on finite-difference endpoints. One-byte |Y|<3 gives conservative M3=27/4 for U and1/4 bias; central truncation M3*h²/6 plus independently declared evaluation/analytic/endpoint/subtraction/division roundoff. Neither this helper nor the producer invents R, tolerance, libm guarantees or a finite-difference verdict. Do not differentiate BPE/argmax/optimizer/masks/ReLU. Independent D authority, full public witness and parent parity/test sources must cover the entire five-field root including prose/metadata/aliases, not a private three-field projection.

## FIRST boundary and bounded static review handoff

The **complete actual numerical FIRST inventory is saved above**, after both owner public-gate fixes and cleanup, before UI or B/D canonical final binding. Owner must review/adopt this corrected five-field root, summary/alias order, helper guards/coherence preconditions and all complete inventories, then relay to B/D. No app-message workaround was used. Parent route is the normal handoff plus this durable progress note. No final UI exercise binding or source-count increment is authorized by this save.

Bounded static review checks: all28 initial descriptors captured before raw values; both string types/all26 numerics before A/B semantics; both old tokenizers retained; N0 before neural calls; one actual initial full forward per selected doc; all active class operands and inactive zero derivatives; all15 real parameter contractions; all15 simultaneous updates with actual Adam setup/state; derived finite post computation from genuine Y; old kernel/numerics/Books I–III unmodified by this author; root/summary/alias repairs applied; exact217/441 frame and211/271 tensor counts reconciled manually. These are source/math review observations, not passing tests.

Remaining owner work: adopt/relay FIRST to B/D; independently bind full canonical/oracle/fixture/unit/V3/V5 source; review pure-helper guards on restored inputs; complete chapter source review; close this A before any transfer; only then dispatch fresh A2 UI ownership with actual numerical inventory. No53 implementation before52 checkpoint; noXIV before wholeXIII. IV08/25 remain source-protected, not runtime-frozen. Release/deploy/push/merge/training/runtime acceptance remain unauthorized.

## Final bounded core handoff — NO-WRITE HANDOFF STOP

**IMPLEMENTATION COMPLETE — UNVALIDATED — OWNER VALIDATION REQUIRED.** This statement covers only the assigned numerical-core stage and complete FIRST inventory, not IV52 UI/chapter acceptance. **SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED.**

Changed owned paths, exactly:

- `src/parts/p13/model/training.ts`
- `src/parts/p13/model/iv52.ts`
- `documentation/parts/p13/B_AUTHOR_NOTES.md`

Exact cwd/root: `/media/mario-geometry/WD_SN7100_NVMe/coding-projects/interactive-books-worktrees/book-iv-development/Interactive-Neural-Networks-Transformers-LLMs-Book`. Branch `feature/book-iv-implementation`; final cheap read-only HEAD still `a2229ed22946a998cb325cd469123c23b4c2d1cc`. These three files are new/untracked; this author made no Git mutation or checkpoint. Other concurrently authored paths remain outside this role and were not edited.

The owner has fully read both corrected cores and published helper/raw/exact-five-field-root/45-summary/35-text/entire-old-and-new-step-key/tensor/provenance inventories, declared both public gate fixes CLOSED IN SOURCE and current math source-sound. The final count/formula section now completes FIRST. Owner, B and D independently agree default217/max441 frames, default211/max271 tensors, default batch1 tensors143. The source-based final formulas are explicitly stated above; no number here is an executed observation. Owner subsequently reported source-written boundary/helper/gradient tests and D's independent source audit of the owner h/R/G V3 proof; all remain UNRUN, and those are owner reports rather than this author's independent runtime evidence.

Cheap read-only Git no-index whitespace inspections of the three saved files emitted no whitespace diagnostics; the two source-file calls returned normal no-index difference status1 (new files), not a test result. The final note append is prose only. No authored import/discovery/numeric/test/typecheck/compiler/build/browser/training execution occurred. No UI or test duplicate was written, no old numerical/kernel/IV51/Book I–III source was changed by this author, and no app-message workaround was used. Nested agents **0**. Runtime/training validation **0**.

The owner may now adopt/relay the complete FIRST, close A, and only after CLOSED transfer UI ownership to fresh A2 and final canonical binding to B2. This author makes **no more writes** and requests no new model change. There is no implicit leaf/check execution at import or query. No53 implementation before52 checkpoint, noXIV before wholeXIII commit. Remaining practical risks are wholly unexecuted TS/Python/oracle/test/V3/V5/runtime integration and the explicitly published helper coherence/library-rounding preconditions; neither producer source review nor old protected-source status implies runtime freeze.

**NO-WRITE HANDOFF STOP. Owner closes this A before ownership transfer.**
