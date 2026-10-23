# IV62 independent numerical source review — Role E

## Independent FIRST saved before implementation reads

2026-10-23. This substantive FIRST is derived manually from the signed final OWNER SIGNATURE in `D_OWNER_DERIVATION.md`, complete p15d/master/template, both closed preparation papers, and the exact dossier IV-62 entry plus numerical/evidence contracts. No IV62 implementation, author inventory, canonical reference, oracle, fixture or test has been read at this checkpoint. Only this file is owned. Final signature supersedes historical unsigned sentences. The selected model is owner M=3/raw17, not FIRST's different M=2/nine-field model.

Exact chapter: IV-62, Mixture-of-Experts Routing, `mixture-of-experts-routing`, prerequisite IV-33. Objective: compute router scores, top-k dispatch and gated expert outputs; route a small token batch to actual toy MLPs with explicit overflow/ties/lost-token policy. This review neither adopts source nor increments source acceptance: supplied baseline remains 61/66, 305 exercises, 14 whole Parts; supplied IV61 checkpoint `f38df78036afcde78c8537f52de94ad732ef05bf` is not independently Git-verified.

The only authorized edit reaches this review. Implementation, callers, tests, fixtures, exports, shared helpers, UI, canonical/oracle, curriculum, ledgers and Git remain outside write ownership. Parent owns integration/adoption/final mathematics. All checks UNRUN; source text reading and literal document writes only. No project execution/import/discovery/parser/AST/counter/numerical scratch, no validation, no nested agents/messages/goals/waits.

### Independent arithmetic and default anchor

Let K=topK, A=accepted assignments, q=exp(-1), d=1+q in exact real mathematics. For token (x,y), expand router products before postprojection gain and final bias: e0=(x*1+y*0)*r0+b0; e1=(x*0+y*1)*r1+b1; e2=(x*(-1)+y*(-1))*r2+b2. Direct two-product sum is mandatory, including zero products. Default scores are (1,0,-1), (0,1,-1), (1,1,-2). Full shifted terms are (1,q,exp(-2)), (q,1,exp(-2)), (1,1,exp(-3)); rank orders are (0,1,2),(1,0,2),(0,1,2). Full P then rank-ordered selected-P sum then division is the native contract; cancelling full denominators gives only a real worksheet identity. Top-2 gates are (1/d,q/d),(1/d,q/d),(1/2,1/2).

For E0/E1 the three actual hidden affine coordinates are ((x*1+y*0)+0), ((x*0+y*1)+0), ((x*1+y*(-1))+0). Thus default hidden rows are (1,0,1),(0,1,0),(1,1,0), after ReLU. E0 outputs use three products from +0, then bias: (((0+h0*1)+h1*0)+h2*1)+0 and (((0+h0*0)+h1*1)+h2*1)+0. These yield (2,1),(0,1),(1,1). E1 uses (((0+h0*(-1))+h1*0)+h2*(1/2))+0 and (((0+h0*0)+h1*2)+h2*(-1/2))+0, yielding (-1/2,-1/2),(0,2),(-1,2). The third coordinate is meaningful even when some actual products are zero.

E2 hidden coordinates are ReLU((x*1+y*1)+0), ReLU((x*(-1)+y*1)+0), ReLU((x*1+y*0)+0). Its output folds are (((0+h0*(1/2))+h1*1)+h2*0)+0 and (((0+h0*(1/2))+h1*(-1))+h2*1)+0. Default-token counterfactual E2 values are (1/2,3/2),(3/2,-1/2),(1,2); E2 is unselected in default and these are hand calculations, not claimed execution.

At K=2,C=2: visits t0/e0 slot0, t0/e1 slot0, t1/e1 slot1, t1/e0 slot1, t2/e0 DROP, t2/e1 DROP. A=4, selected=6, dropped=2, counts=(2,2,0), fully lost=1. Real outputs are Y0=((2-q/2)/d,(1-q/2)/d), Y1=(0,(2+q)/d), Y2=(0,0). This follows from individual signed contributions, not M=2 gold. C=3 admits both t2 routes and gives Y2=(0,3/2) through cancellation of 1/2 and -1/2 in coordinate0.

### Capacity branches, partial loss, ties and zero work

For default routing: K1/C0 A0, C1 A2/counts(1,1,0), C2 or C3 A3/counts(2,1,0); outputs at C1 are (2,1),(0,2),(0,0), and C2/3 restore t2=(1,1). K2/C0 A0; C1 A2/counts(1,1,0) and only t0 survives; C2 A4 as above; C3 A6/counts(3,3,0). For arbitrary routing, A=sum_e min(C,n_e), where n_e counts selected assignments to e and sum n_e=3K, each n_e<=3. C3 always admits every assignment; C0 never admits one. C1: K1 A in {1,2,3}, K2 A in {2,3}. C2: K1 A in {2,3}, K2 A in {4,5,6}. No extra MLP for dropped/unselected pairs.

Changing only r2=-1 makes default scores (1,0,1),(0,1,1),(1,1,2). Selected pairs (0,2),(1,2),(2,0). Visits first four admit, counts then (1,1,2); final t2/e2 drops and t2/e0 takes slot1. A5/dropped1, final counts(2,1,2), no fully lost token, one partial token. Surviving e0 gate is q/d, so Y2=(q/d,q/d). First two real outputs become (5/4,5/4) and ((3*q/2)/d,(2-q/2)/d), from equal gates for t0 and (1/d,q/d) for t1 respectively. Replacing Y2 by (1,1) would silently renormalize after loss.

C0 must still validate raw17/prefix, compute all nine logits and nine exp leaves, full probabilities, rankings, selected gates, admission decisions and rank-ordered policy-zero combines. It invokes zero experts and creates no fictitious expert hidden tensors. A zero expert postgain does not save expert work: admitted MLP, all coordinates/products/biases, then gain. Zero output does not prove a token was lost. All-zero input with zero biases produces zero actual MLP outputs in this model; the M=2 paper's biased nonzero example is inapplicable.

Exact ties use lower expert ID. All router gains/biases zero choose 0 for K1, (0,1) for K2 regardless of expert outputs. Signed zeros compare equal for ranking but floating copies retain WORD signs. ReLU Math.max(+0,z) maps -0 to +0. Hidden products/direct sum/bias and all three output products remain actual operations; output accumulation starts +0 and output bias is last. Do not infer sign from real shortform cancellation: for example h0*(-1) at h0=+0 is -0, while +0+(-0) is +0; postgain -0 can turn a positive coordinate into -0 before the combine fold.

### Independent bounds and synthetic native boundary

|projection|<=4, |score|<=6, shifts in [-12,0]. Real exponential terms are <=1, hence real denominator<=3. This exact-real ceiling is not an admissible native ceiling under CAP4: an admitted exp at a tiny negative argument may exceed 1. A deliberately loose bound uses each admitted term <33/32 (far wider than four binary64 ulps near 1), then the three correctly rounded positive additions remain <4. The max-shift term is exact +1. Positive addition cannot produce a sum below a summand; probabilities and selected normalized gates are <=1 and positive. No native exp<=1 restriction follows. Hidden bounds E0/E1 <=(2,2,4), E2 <=(4,4,2); expert coordinates have conservative absolute bound8, postgain magnitude<=1 and two rank contributions have conservative absolute bound16 without assuming rounded gate sum1.

Independent synthetic boundary, not a real libm observation: choose all X=0, all r=0, b=(0,epsilon,0), epsilon=min positive binary64 subnormal. Computed logits (0,epsilon,0), shifts (-epsilon,+0,-epsilon), ranking (1,0,2). Supply admitted functional witnesses exp(-epsilon)=1+2^-51 and exp(+0)=1. The first denominator sum is 2+2^-51, exactly representable; adding the third term gives 3+2^-50, exactly representable. Thus denominator>3. Saved P0=P2=RN((1+2^-51)/(3+2^-50)) and P1=RN(1/(3+2^-50)); the exact quotient separation exceeds two ulps near 1/3, so P0>P1 remains after rounding. K1 still selects e1 and its selected gate P1/P1 is 1. Sorting P would violate the contract; rejecting denominator>3 or term>1 would also violate native admission. This is future synthetic evidence to author/run only in the parent's authorized lane after hold clearance.

### Pending immediately after FIRST

Read complete actual `moe.ts`, `iv62.ts`, `D_AUTHOR_NOTES.md` and the necessary read-only feedForward/lower helpers/stableSoftmax/decoderTrace/snapshot source. Independently derive actual variable frame/tensor/native counts and exact input/output/text/alias/WORD-VALUE inventory; inspect trust-boundary failure order and unknown exceptions. No actual-source verdict exists at this FIRST checkpoint.

FIRST arithmetic correction before implementation reads: in the r2=-1 case, t1 scores (0,1,1) tie e1/e2 at the maximum. Their gates are (1/2,1/2), giving Y1=((0+3/2)/2,(2-1/2)/2)=(3/4,3/4). The preceding FIRST sentence's q-based t1 expression is withdrawn; Y0=(5/4,5/4) and Y2=(q/d,q/d) remain correct. This correction is manual and precedes any IV62 implementation/notes read.

## Actual source review completed after independent FIRST

**SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED.** Bounded no-blocker judgment for the actual TypeScript numerical producer, wrapper and the read-only numerical/trace primitives inspected below. No IV62 source acceptance, canonical/oracle correctness, whole-chapter completion or runtime acceptance follows. The owner adoption was read only after FIRST and after the actual producer/author inventory. Its mathematical model and adopted counts agree with the independent derivations here. No canonical/oracle/fixture/test implementation was read; the parent's reported provisional test scenarios are not evidence that any check ran.

### Exact inspected source and boundary

Full actual files read as plain source text: `src/parts/p15/model/moe.ts`, `src/parts/p15/model/iv62.ts`, `documentation/parts/p15/D_AUTHOR_NOTES.md`, `documentation/parts/p15/D_OWNER_ADOPTION.md`, `src/parts/p07/model/ffn.ts`, `src/platform/numerics.ts`, `src/platform/trace.ts`. Relevant source portions read: `src/parts/p15/model/decoder.ts` through its generic decoderTrace/numeric contracts (and surrounding declarations through the first block implementation); `src/parts/p07/model/components.ts` through ComponentTrace and surrounding declarations. No lower numerical function beyond feedForward/finite/bounded/tensor/stableSoftmax is called by this MoE path; ComponentTrace is structural typing, not a call to componentTrace, featureNorm, sameShapeAdd or a whole IV33 task. Read full root AGENTS, full master assignment/template/p15d, full signed owner derivation including final signature, full owner preparation and closed independent FIRST preparation. Read exact dossier IV62 curriculum/Part XV review and relevant ownership/reuse/architecture text plus full numerical tensor/evidence contracts. Named source/doc ancestor AGENTS paths were absent; no automated file discovery was used. Historical dossier baseline statements were not reverified.

Producer source is literal authority for exact frame labels/equations/explanations, tensor provenance and policy strings. The complete actual literal inventory in A's final notes was read and manually matched against those literal definitions, including inherited FFN strings; this review publishes independently checked order/shape/role/copy/count grammar below. A's historical pending-wrapper sentence is superseded by its actual final inventory. This lane does not manufacture a second metadata implementation or edit the adopted source.

### Actual graph and operation-order findings

The actual router loops first compute all nine (token,expert) logits. Both products are finite-checked, directly added, multiplied by the raw per-expert router gain, and biased last. Fixed router row storage is `[1,+0,-1,+0,1,-1]` with [D,Expert] axes. Full stableSoftmax is called on three separate dense length3 rows; its term map invokes exp in expert order, and its denominator reduce starts +0. The caller saves actual maximum, terms, denominator and P, repeats only identical subtraction for functional argument witnesses, and guards positive finite denominator/terms/probabilities. There is no exp<=1, denominator<=3 or selected-only softmax substitution. No additional exp/sqrt/log is hidden in the actual projection code.

The direct `row[a]>row[b]` / `<` comparator ranks saved computed logits; exact equality returns a-b. Thus the synthetic FIRST example keeps e1 top even when admitted P0>P1. Selection consists of distinct IDs from [0,1,2], and each selected full-P is folded in rank order from +0 before any gate division. The full ranking/selected probabilities/sum/gates remain distinct saved values. K1 uses the actual P/P division, not the original winning full-P. Equal selected probabilities give equal half gates for the default t2 and r2=-1 tied pairs, without assuming every other rounded gate pair sums exactly1.

Dispatch resets loads, visits token then rank, increments only admitted loads, and records -1 for a rejected slot. Each dispatch updates only its own kept OR lost mass fold. Per-token loss flags come from accepted counts, not zero Y. Immediately after an accepted dispatch, context names the original token/rank/expert/slot/sourceOffset=2*t, while unchanged FFN frames use local b=0,t=0. The full fixed 17-parameter M3 bank plus B=T=1 and [1,1,2] float64 input are passed to lower feedForward. There is no call to ffnState/deriveIV33, extra expert, zero-capacity shortcut or fabricated rejected-expert tensor.

The actual expert matrices match the signed M3 banks, including E2's second hidden unit and all meaningful third coordinates. FeedForward executes all three hidden two-product/direct-sum/bias operations, all three ReLUs, then both three-product output folds with +0 initialization and bias last. All zero products survive as operations. Output field insertion order groups the three products before the running values; numerical evaluation interleaves product0/running0, product1/running1, product2/running2, then bias. These are separate order contracts. The actual final F word is multiplied by raw e[expert] after this complete MLP. Zero gain therefore leaves accepted work and counts intact.

All dispatch/invocation work completes before combine. Combine order is original t, feature d, rank; it uses saved postgain output times original pre-drop gate, then addition from +0. Dropped branches contain a literal +0 message and addition with no expertOutput field and no nonexistent expert multiplication. GatedContributions layout is `[B,T,Rank,D]`, offset `2*(t*K+rank)+d`, even though frame traversal is t/d/rank. Y layout is original t/d. These distinct layouts agree through explicit indexing; no reroute/residual/post-drop gate redistribution occurs.

Detached lower tensor records change only IDs; their values, shape, axes, dtype, precision and provenance are copied. The helper snapshots state,natives,tensors,texts and selects `saved.tensors[tensors.indexOf(output)]` for output, so output is the same actual saved Y object in the list, zero-based position32+10A. No second independently computed Y exists. The wrapper summary is appended after the helper as final `finish`, then all saved frame outputs become root aliases; root itself contains no extra helper state/output/native object.

### Complete public containers and frame grammar

Public call arities: moeState1, moeTrace0 (exact `decoderTrace` reference alias), evaluateMoe3, deriveIV621; DEFAULT_IV62 is the frozen ordered17 default object. Private A helpers invalid1, positive2, integers5. There is no new explicit check/hook/CLI, selector protocol or automatic evaluation in these two producer modules. The owner's independent-harness selector/report protocol is external to these APIs and was not reviewed as an implementation here.

Ordered raw/default fields: `topK,capacity,x00,x01,x10,x11,x20,x21,r0,r1,r2,b0,b1,b2,e0,e1,e2`, defaults `2,2,1,+0,+0,1,1,1,1,1,1,+0,+0,+0,1,1,1`. State is detached/frozen null-prototype; topK/capacity VALUE, remaining15 WORD.

Ordered helper keys `state,output,natives,tensors,texts`; defined root `status,outputs,steps,tensors,texts`; unavailable root `status,code,reason`; frame `id,label,equation,explanation,inputs,outputs`; tensor `id,shape,axes,dtype,values,provenance,precision`; native `id,kind,input,output`. Root status is defined/unavailable as appropriate. No frame state key. Primary root outputs and finish outputs have exact order `topK,capacity,tokens,experts,hiddenWidth,selectedAssignments,acceptedAssignments,droppedAssignments,fullyLostTokens,partiallyDroppedTokens,expCalls,sqrtCalls,nativeElementaryCalls,frames,tensorCount`; all15 VALUE. Finish inputs are exactly the first10. Counts supply the five dispatch totals; frames includes finish, tensorCount includes accepted invocation tensors.

Let p be prefix (`moe` in wrapper), c=`${p}_t${t}_r${rank}_e${expert}_s${slot}` for an accepted visit. All numeric fields not listed as VALUE in this table are WORD, even integer-spelled fixed floats or zeros. Comma-separated field lists preserve actual insertion order.

| Frame family / multiplicity | Ordered input keys | Ordered output keys | VALUE keys |
|---|---|---|---|
| `${p}_router_${t}_${expert}` /9, all before row work | t,expert,x0,x1,w0,w1,gain,bias | product0,product1,sum,scaled,logit | input t,expert |
| `${p}_softmax_${t}` /3 | t,logit0,logit1,logit2 | max,shifted0,term0,shifted1,term1,shifted2,term2,denominator,probability0,probability1,probability2 | input t |
| `${p}_rank_${t}` /3 | t,logit0,logit1,logit2 | expert0,expert1,expert2 | input t; all outputs |
| `${p}_selectedSum_${t}_${rank}` /3K | t,rank,expert,previous,probability | sum | input t,rank,expert |
| `${p}_gate_${t}_${rank}` /3K | t,rank,expert,probability,selectedSum | gate | input t,rank,expert |
| `${p}_dispatch_${t}_${rank}` /3K | t,rank,expert,capacity,countBefore,gate,keptBefore,lostBefore | admitted,slot,countAfter,keptMass,lostMass | first5 inputs; first3 outputs |
| `${c}_context` /A | originalToken,rank,expert,slot,sourceOffset,localB,localT,x0,x1 | localX0,localX1 | first7 inputs |
| `${c}_ffn_hidden_0_0_${m}` /3A | b,t,m,x0,x1,w0,w1,bias | product0,product1,sum,preactivation | input b,t,m |
| `${c}_ffn_relu_0_0_${m}` /3A | b,t,m,preactivation | activation | input b,t,m |
| `${c}_ffn_output_0_0_${d}` /2A | b,t,d,h0,w0,h1,w1,h2,w2,bias | product0,product1,product2,running0,running1,running2,sum,value | input b,t,d |
| `${c}_gain_${d}` /2A | t,rank,expert,slot,d,value,gain | scaled | first5 inputs |
| `${p}_combine_${t}_${d}_${rank}`, accepted /2A | t,rank,expert,d,admitted,gate,expertOutput,previous | contribution,value | first5 inputs |
| same combine ID grammar, dropped /2(3K-A) | t,rank,expert,d,admitted,previous | contribution,value | first5 inputs |
| finish /1, wrapper only | first10 summary fields above | all15 summary fields above | all inputs/outputs |

Within each t row: softmax, rank, all K selectedSum frames, all K gate frames; then next t. Only after all row groups, dispatch t/rank interleaves each admitted subtree: context, hidden m0..2, ReLU m0..2, output d0..1, gain d0..1. Only after every dispatch subtree: combine t/d/rank, then finish. Literal labels/equations/explanations match actual source and A's final literal table, including local `[0,0,m]`/`[0,0,d]` FFN labels and distinct admitted/drop combine prose. No assumed zero-work frame is inserted.

### Complete tensor metadata and WORD/VALUE inventory

The following is the actual ordered tensor grammar. F means float64/precision8, I means int32/precision0. Every F value is WORD except Raw indices0,1; every I value is VALUE. Every shape dimension and precision is VALUE. All arrays are dense ordinary arrays, then detached/frozen by snapshot. Shapes remain nonempty even when A=0. Exact provenance strings were checked against actual source and A's complete provenance table; each is a single string, not a nested object.

| Fixed order before invocation insertion | `${p}_` suffix | Shape / axes | Type |
|---:|---|---|---|
| 1 | Raw | [17] / RawField | F, mixed roles |
| 2 | X | [1,3,2] / B,T,D | F |
| 3 | RouterWeights | [2,3] / D,Expert | F |
| 4 | RouterGains | [3] / Expert | F |
| 5 | RouterBiases | [3] / Expert | F |
| 6 | ExpertGains | [3] / Expert | F |
| 7 | ExpertW1 | [3,2,3] / Expert,D,HiddenFeature | F |
| 8 | ExpertB1 | [3,3] / Expert,HiddenFeature | F |
| 9 | ExpertW2 | [3,3,2] / Expert,HiddenFeature,D | F |
| 10 | ExpertB2 | [3,2] / Expert,D | F |
| 11 | RouterStages | [1,3,3,5] / B,T,Expert,RouterField | F |
| 12 | Logits | [1,3,3] / B,T,Expert | F |
| 13 | Maxima | [3] / T | F |
| 14 | Shifted | [1,3,3] / B,T,Expert | F |
| 15 | Terms | [1,3,3] / B,T,Expert | F |
| 16 | Denominators | [3] / T | F |
| 17 | Probabilities | [1,3,3] / B,T,Expert | F |
| 18 | Ranking | [3,3] / T,Rank | I |
| 19 | SelectedExperts | [3,K] / T,Rank | I |
| 20 | SelectedProbabilities | [3,K] / T,Rank | F |
| 21 | SelectedSums | [3] / T | F |
| 22 | Gates | [3,K] / T,Rank | F |
| 23 | Admitted | [3,K] / T,Rank | I |
| 24 | Slots | [3,K] / T,Rank | I |

After Slots, each accepted c inserts exactly: Context [7]/ContextField I; Input [1,1,2]/B,T,D F; ffn_W1 [2,3]/D,HiddenFeature F; ffn_b1 [3]/HiddenFeature F; ffn_Z [1,1,3]/B,T,HiddenFeature F; ffn_Hidden [1,1,3]/B,T,HiddenFeature F; ffn_W2 [3,2]/HiddenFeature,D F; ffn_b2 [2]/D F; ffn_F [1,1,2]/B,T,D F; PostGain [1,1,2]/B,T,D F. IDs are `${c}_Context`, `${c}_Input`, `${c}_ffn_W1`, `${c}_ffn_b1`, `${c}_ffn_Z`, `${c}_ffn_Hidden`, `${c}_ffn_W2`, `${c}_ffn_b2`, `${c}_ffn_F`, `${c}_PostGain` in that order. There is no block for a rejected or unselected assignment. Context's seven VALUE cells name originalToken,rank,expert,slot,sourceOffset,localB,localT.

| Fixed tail order, actual ordinal adds10A | `${p}_` suffix | Shape / axes | Type |
|---:|---|---|---|
| 25 | Loads | [3] / Expert | I |
| 26 | TokenAccepted | [3] / T | I |
| 27 | TokenDropped | [3] / T | I |
| 28 | FullyLost | [3] / T | I |
| 29 | PartiallyDropped | [3] / T | I |
| 30 | KeptMass | [3] / T | F |
| 31 | LostMass | [3] / T | F |
| 32 | GatedContributions | [1,3,K,2] / B,T,Rank,D | F |
| 33 | Y | [1,3,2] / B,T,D | F |
| 34 | Counts | [5] / CountField | I |
| 35 | NativeArguments | [9,2] / Native,NativeField | F |
| 36 | NativeKinds | [9] / Native | I |

Full fixed banks: ExpertW1 rows e0/e1 `[1,+0,1,+0,1,-1]`, e2 `[1,-1,1,1,1,+0]`; ExpertW2 e0 `[1,+0,+0,1,1,1]`, e1 `[-1,+0,+0,2,1/2,-1/2]`, e2 `[1/2,1/2,1,-1,+0,1]`. ExpertB1 has9 literal +0 cells and ExpertB2 has6. All are visible at C0, not only for active experts. Invocation lower bank states have ordered B,T then the17 FFN parameter names already published in actual A source; all biases remain last operations.

### Independent derivation of all variable counts

These totals come from the actual loop bodies and field lists above, not a parser/counter or a rerun of A. Routing contributes9 frames; row work contributes3*(2+2K); dispatch3K; each accepted subtree1+3+3+2+2=11; combine6K. Thus helper frames15+15K+11A and root frames16+15K+11A. Per accepted subtree the ten tensors contain7+2+6+3+3+3+6+2+2+2=36 values. Fixed tensors contain247+21K values by shape products. Structural tensor-shape entries independently sum68 for fixed tensors and22 per accepted subtree.

For frame outputs: router9*5=45, row softmax3*11=33, rank3*3=9; selectedSum/gate/dispatch/combine contribute3K+3K+15K+12K=33K; accepted context/hidden/ReLU/output/gain contribute2+12+3+16+2=35 each. Hence helper aliases87+33K+35A; finish adds15; root adds15 primary summary fields as well. For inputs, rejected combine has6 fields while accepted has8: this adds4A inputs beyond the all-drop shape. Pre-finish inputs are96+90K+83A, and finish adds10.

| Inventory | Manual total | VALUE | WORD |
|---|---|---|---|
| helper frames | 15+15K+11A | structural count | — |
| root frames | 16+15K+11A | structural count | — |
| tensor records | 36+10A (I=11+A, F=25+9A) | — | — |
| tensor values only | 247+21K+36A | 40+9K+7A | 207+12K+29A |
| tensor shape numeric entries | 68+22A | all | 0 |
| tensor precision numeric entries | 36+10A | all | 0 |
| all tensor numeric occurrences, including shapes/precision | 351+21K+68A | 144+9K+39A | 207+12K+29A |
| helper trace output aliases | 87+33K+35A | 9+9K | 78+24K+35A |
| root frame input numeric occurrences | 106+90K+83A | 34+63K+41A | 72+27K+42A |
| root frame output numeric occurrences | 102+33K+35A | 24+9K | 78+24K+35A |
| complete root outputs, primary15 + aliases | 117+33K+35A | 39+9K | 78+24K+35A |
| helper native records | 9, with18 numeric cells | 0 | 18 |
| helper text keys/string leaves | 19 / (65+A) | no numeric leaves | no numeric leaves |
| root text keys/string leaves | 24 / (91+A) | no numeric leaves | no numeric leaves |

The precision/shape rows count numeric occurrences, not semantic tensor values; output identity is not counted as an extra tensor. Frame output aliases deliberately duplicate output words in another container; they are not new arithmetic. Helper state separately has2 VALUE/15 WORD cells, as above. No role is inferred from a Python integer spelling or from float64 dtype alone.

| Default X/router unless stated | K | C | A | helper/root frames | tensors | tensor values | root outputs |
|---|---:|---:|---:|---|---:|---:|---:|
| default | 1 | 0 | 0 | 30/31 | 36 | 268 | 150 |
| default | 1 | 1 | 2 | 52/53 | 56 | 340 | 220 |
| default | 1 | 2 or3 | 3 | 63/64 | 66 | 376 | 255 |
| default | 2 | 0 | 0 | 45/46 | 36 | 289 | 183 |
| default | 2 | 1 | 2 | 67/68 | 56 | 361 | 253 |
| default | 2 | 2 | 4 | 89/90 | 76 | 433 | 323 |
| default | 2 | 3 | 6 | 111/112 | 96 | 505 | 393 |
| only r2=-1 | 2 | 1 | 3 | 78/79 | 66 | 397 | 288 |
| only r2=-1 | 2 | 2 | 5 | 100/101 | 86 | 469 | 358 |
| only r2=-1 | 1 | 1..3 | 3 | 63/64 | 66 | 376 | 255 |

For arbitrary valid routing, the FIRST formula A=sum min(C,n_e) determines every capacity branch. K1/C1 A1..3; K1/C2 A2..3; K2/C1 A2..3; K2/C2 A4..6; C0 A0; C3 A3K. Extremes are feasible: choose common router winner for n=(3,0,0), default gives selected counts(3,3,0), and tokens (1,1),(-2,1),(1,-2) at r=b-default give pairs(0,1),(1,2),(0,2), counts(2,2,2). The latter makes K2/C2 A6. Zero expert gains change none of these counts. All successful states have9 exp/0 sqrt and at most112 root frames, below512; helper calls into a pre-populated collector can still reach its generic cap.

### Complete texts, aliases, native leaves and saved-copy review

Helper text keys in actual insertion order are `rawFields,routerFields,contextFields,countFields,nativeIds,nativeKinds,nativeFields,invocationPrefixes,inputPolicy,architecturePolicy,routingPolicy,capacityPolicy,invocationPolicy,combinePolicy,nativePolicy,nativeAdmissionPolicy,zeroPolicy,limitsPolicy,provenance`. First8 are string arrays, remaining11 are scalar strings. Array lengths are17,5,7,5,9,9,2,A, totaling54+A string cells; scalar strings make65+A leaves. rawFields is the exact raw17 order; routerFields is product0,product1,sum,scaled,logit; contextFields is originalToken,rank,expert,slot,sourceOffset,localB,localT; countFields is selectedAssignments,acceptedAssignments,droppedAssignments,fullyLostTokens,partiallyDroppedTokens; nativeFields is input,output. nativeIds/nativeKinds follow occurrence order, and invocationPrefixes follows admitted t/rank order, empty at C0. No array includes invented missing invocations or numeric leaves.

Root spreads these19 and appends exactly `graphStages,graphTensorIds,tracePolicy,summaryPolicy,validationPolicy`: two arrays (8 and15 strings) then three scalar strings. Root has10 array-valued keys and14 scalar strings,91+A leaves. graphStages runs fixed banks, router logits, full probabilities, ranking/gates, capacity, accepted MLPs, postgain, combine; graphTensorIds is exactly `moe_X,moe_RouterWeights,moe_Logits,moe_Probabilities,moe_Ranking,moe_SelectedExperts,moe_Gates,moe_Admitted,moe_Slots,moe_Loads,moe_KeptMass,moe_LostMass,moe_GatedContributions,moe_Y,moe_Counts`. It is an intentional graph projection, not a claim to list every tensor. Exact policy/provenance literals agree with actual source/A's final text table, including the native functional-witness caveat, future admission wording, WORD zeros, source-only validation and owner adoption pending. There is no dynamic math hidden in text generation.

Exactly9 native records have IDs `${p}_exp_${t}_${expert}`, kind exp, ordered t0/e0,e1,e2, t1/e0,e1,e2, t2/e0,e1,e2. Inputs and outputs are WORD, including integer-looking +0/+1 and input -0. The actual ledger output is the actual stableSoftmax term. Its input is the repeated finite immutable logit-minus-max subtraction, not a physical Math.exp interception. NativeArguments row n holds [input,output] for n=3*t+expert; NativeKinds has9 VALUE ones. Texts bind exact IDs and kinds. The helper ledger has no duplicate exp, sqrt or other native. Nine actual exp calls are a successful-evaluation count; an exception during a native row can abort before9, without returning a success record.

Actual record-copy relations were inspected end to end:

- Raw descriptors feed detached state, Raw, X/routerGains/routerBiases/expertGains. Router trace operands copy those same raw words and fixed RouterWeights. Full fixed expert banks and every accepted lower W1/b1/W2/b2 reflect the signed matrices, not gains moved into constants. Inactive raw fields remain captured and validated.
- Router five outputs copy to RouterStages; logits copy to Logits and row softmax/rank inputs. Softmax max/shift/term/denominator/probability copy to their named tensors. Shift/term copy again to native input/output and NativeArguments, with ID/kind names in texts. Saved probabilities indexed by ranked expert copy to SelectedProbabilities and selectedSum/gate inputs; previous selected sum chains from +0, final sum to SelectedSums and every gate denominator. No copied native argument is re-exponentiated.
- Rank outputs copy to Ranking, its firstK to SelectedExperts and contextual expert IDs. Gate copies to Gates, dispatch input and accepted combine input. Dispatch before/after load and slot copy to Loads/Slots, decision to Admitted, separate mass fold endpoints to KeptMass/LostMass. TokenAccepted, TokenDropped, FullyLost, PartiallyDropped and Counts are structural count/decision derivations, not floating-output tests. Counts copies to finish/summary.
- Original X[sourceOffset+0/1] copies to context x inputs, localX outputs, Input and lower hidden x operands. Original-token context is distinct from local b/t. Each hidden preactivation copies to Z and ReLU input; activation copies to Hidden and output h inputs. Output running2 and sum are the same word before bias; final biased value copies to F, gain.value, then gain.scaled to PostGain and accepted combine.expertOutput. Detached lower tensor IDs are namespaced without modifying the original helper records. Lower private aliases pre000..2,h000..2,f000..1 are not extra public scalar aliases or tensors.
- Combine contribution copies to GatedContributions at its explicit t/rank/d offset. Its previous chains from +0 per feature or the preceding rank's saved value; final rank value copies to Y. A rejected contribution is a literal +0 policy cell, not a fake expert value. Helper output identity is Y in the saved tensor array; root contains the copied complete tensor array, not a separate output object.
- Every frame output copies to `${frame.id}_${key}` in collector outputs. The wrapper independently iterates saved steps in frame order and output-key order, adds exactly that alias after the15 primary outputs, and includes finish aliases. There are no input aliases or extra lower-FFN aliases. Root summary is not reconstructed from a displayed or cursor-selected frame. Collision throws ordinary Error `IV62 output aliases must be unique.`; actual fixed grammar/prefix moe gives disjoint alias families.

All arrows above inherit the contextual role: WORD for floating data/constants/operations/copies, VALUE for explicitly structural quantities. In particular Raw topK/capacity are VALUE despite float64 storage, drop contribution +0 is WORD despite being structural policy, and integer-spelled weights/native words are WORD. The signed-zero rule is preservation through actual primitives, not a claim that every addition preserves an operand sign: +0+(-0) gives +0; -0+-0 gives -0; Math.max(+0,-0) gives +0; bias +0 can change a zero sum's sign; a negative-zero expert gain can create a saved -0 PostGain/contribution that the +0 combine fold turns into +0. These are actual ordered arithmetic consequences and remain visible at their respective leaves. If every selected assignment drops, both Y coordinates are +0 through literal +0 additions.

### Trust boundary, proxy guards, failure precedence and collector

Raw guard accepts ordinary/null-prototype nonarray objects only, exactly17 own named fields (including nonenumerable data fields). Missing/extra/symbol/inherited-only forms reject; numeric strings/booleans/boxed numbers fail primitive finite-number validation. Reflect.ownKeys is captured once; all17 descriptors are obtained in raw order before descriptor validation; every descriptor must contain own value, so no raw getter executes. All descriptor validation precedes the all-finite pass, all17 finite checks precede domains, and all domains precede prefix/trace/native work. Thus an accessor anywhere beats ordinary finite/domain faults; a later nonfinite beats earlier topK/domain invalidity. Because descriptor acquisition itself completes first, an unknown throwing reflection/proxy trap propagates immediately, including if an earlier captured descriptor would subsequently be invalid. The guard does not promise to avoid Proxy traps; it avoids reading accessor-backed raw values.

Exact local reasons: INVALID_INPUT `state must be a plain object.`; wrong key set `state must have exactly topK, capacity, x00, x01, x10, x11, x20, x21, r0, r1, r2, b0, b1, b2, e0, e1, e2 as own fields.`; descriptor `state.${field} must be an own data field, not an accessor.`; NONFINITE `state.${field} must be an actual finite number.`. Domains: topK integer1/2 with `topK must be an integer in {1,2}.`; capacity integer0..3 with `capacity must be an integer between 0 and 3.`; x/b bound2, r/e bound1 with `${field} must be between ${-bound} and ${bound}.`. Prefix reason is `prefix must start with an ASCII letter and contain only ASCII letters, digits or underscores.`; empty/nonstring/nonASCII/punctuation/newline fail. Capacity -0 is accepted as VALUE zero, no WORD floating field is normalized. All raw values validate even unused e2, C0, zero router gain and zero expert gain.

Arithmetic guards preserve NONFINITE `${label} must be finite.`; positive guards first call finite, then INVALID_INPUT `${label} must be positive.`. Local labels reviewed: router product0/product1/sum/scaled/logit, router denominator, router shifted logit, router exp term, router probability, selected probability sum, selected gate, kept gate mass/lost gate mass, expert postgain, gated contribution, MoE combine/MoE dropped combine. Full softmax computes all3 term calls before its denominator finite check and the caller's positive guards; on a returning invalid stand-in the fault precedence follows actual operation order, not a new admission checker. Tensor dense/axis/element/size guards and all12 lower-FFN finite labels remain unchanged and were inspected in full actual source. Generic mask/shape/unsupported-size faults are inherited; internally constructed valid shapes do not invent a new reachable fully-masked route.

`moeTrace === decoderTrace` by exact alias. Its frozen factory result contains mutable outputs and steps accumulators; each added frame is detached/deep-frozen, and helper/root saved records are detached/frozen. Do not misstate the live collector arrays/maps as deeply frozen. add first rejects nonstring/empty/duplicate ID with INVALID_INPUT `Trace IDs must be nonempty and unique.` before touching operands. It captures inputs then outputs with Object.entries once per mapping and finite primitive-number validation `${id}.inputs.${key}` / `${id}.outputs.${key}`; a bad operand reason is `${label} must be an actual finite number.`. Only after capture does existing length>=512 raise UNSUPPORTED_SIZE `At most 512 operations are supported.`. Success snapshots the six-key frame, appends it, records ID and aliases. Prior successful frames remain on a subsequent failure; no rollback is promised. Trusted collector identity and the order of operand capture/cap checks are preserved. All standard MoE/FFN fields use non-index string keys; generic external trace mappings retain the actual JavaScript Object.entries ordering contract, not an invented insertion-only promise.

derive catches only NumericalFault and snapshots exactly status/code/reason. Unknown thrown objects/markers/Error/TypeError from reflection, native or trusted trace observer escape as the identical thrown value. There is no broad unavailable fallback and no transaction guarantee for trusted observers that mutate global behavior. The helper directly propagates faults. Platform snapshot retains its exact cycle/exotic/sparse/nonfinite TypeErrors; it preserves WORD numeric primitives and performs no serialization round-trip or implicit -0 conversion. No fault code expansion or protected helper edit is needed for this producer.

### Final mathematical boundary judgment and precise pending work

The synthetic FIRST construction uses b2=+0 (rather than the separate signed-owner b2=-1 rounded-equality example). At all-zero X/r and b1=epsilon, scores (0,epsilon,0) and two equal negative shifts are exactly the operands needed for the parent's future witness. With a=2^-51, term order is (1+a,1,1+a), denominator ((+0+(1+a))+1)+(1+a)=3+2a=3+2^-50. At magnitude2 the spacing is2^-51, so the intermediate2+a is exactly representable; the final3+2a is also exactly representable. Near1/3 spacing is2^-54. The exact probability difference a/(3+2a) is greater than2^-53 (two such spacings); independent rounding errors cannot reverse/equalize those quotients. Therefore saved P0>P1 is consistent with admitted stand-ins while computed-logit e1 stays first. Exp(-epsilon)'s stand-in differs from the correctly rounded1 by two positive ulps, within CAP4; exp(+0) remains exact+1. This is a controlled synthetic admission example, never an assertion that any actual libm produced it. No source guard incorrectly rejects it for crossing1 or3. The conservative <4 denominator bound, positive selected sums, |expert|<=8 and |two-rank Y|<=16 remain sufficient; no native equality-to-real or exact rounded gate-sum claim is needed.

No numerical source blocker found within this bounded review. This judgment covers actual TS computation/order, mathematical default/r2/C0/tie/zero/bounds, source inventory/copies/roles, trust boundary and generic collector behavior. It does not certify canonical/authority/helper-selector implementations, fixtures/test assertions, UI/teaching source, source hashes, type compatibility, compilation, runtime finite/parity behavior, native admission implementation or whole-chapter adoption. Those are outside this lane or UNRUN. The saved FIRST t1 partial-case arithmetic slip is explicitly corrected before implementation reads above; final correct r2=-1,C2 anchor is Y=((5/4,5/4),(3/4,3/4),(q/d,q/d)) over reals.

Pending with parent: later F/final independent mathematical review and full public bindings; native/WORD/VALUE/whole-root mutation validation; actual source-test review/execution only under authorization; canonical/oracle review in their own bounded lanes; UI/teaching/integration/curriculum/adoption/source gate/checkpoint and Git. Parent's provisional root-admission/default/r2/C0/zero/synthetic tests are acknowledged as source-only. Review worker has no remaining implementation or test edit. No IV63 work opened.

**Exact saved path (sole edit):** `/media/mario-geometry/WD_SN7100_NVMe/coding-projects/interactive-books-worktrees/book-iv-development/Interactive-Neural-Networks-Transformers-LLMs-Book/documentation/parts/p15/D_NUMERICAL_REVIEW.md`.

**ALL checks UNRUN.** V0–V6, imports/project discovery/AST/parsers/programmatic counts, source signatures, project references/oracles/numerical scratch/Fraction/Decimal/NumPy, tests/typecheck/lint/build/install/server/browser/screenshots/a11y/offline/benchmarks/profile/training and all Git inspections/mutations remain unrun. Plain text source reads/literal review writes/manual derivation only. Runtime campaigns0; nested agents/delegation/resumes/app-thread messages/goals0; idle waits0. No canonical/oracle62 source read. Books I–III, IV08/25 and existing kernels/read-only support were not edited; protected-tree equality was not checked. Source acceptance stays61/66,305 exercises,14 whole Parts until the parent's gate; IV08/25 source-protected, not runtime frozen.

**STOP — ROLE E BOUNDED NUMERICAL SOURCE REVIEW COMPLETE — OWNER FINAL GATE PENDING.** No continuation, waiting, delegation or acceptance increment is scheduled. **SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED.**
