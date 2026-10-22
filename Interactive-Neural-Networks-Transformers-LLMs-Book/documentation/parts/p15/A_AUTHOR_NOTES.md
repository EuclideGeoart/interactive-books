# Role A — IV59 numerical source and actual ordered inventory

IMPLEMENTATION COMPLETE — UNVALIDATED — OWNER VALIDATION REQUIRED

This is completion of Role A's bounded numerical packet only, before owner adoption or chapter integration. The substantive actual numerical FIRST was saved in `src/parts/p15/model/decoder.ts` before writing the wrapper. The complete wrapper is `src/parts/p15/model/iv59.ts`. This note is the third and final owned path. Role A read instruction/curriculum documents, existing read-only numerical kernels, platform contracts, existing p09/p14 result/guard/snapshot patterns, and its own saved sources. No UI, MDX, test, canonical, oracle, fixture, registry, ledger or Git index was read for implementation or changed. Only the three owned paths were written. No Books I–III edits. Zero nested agents, no Git mutations, no app messaging. Progress used native `send_input` to the authorized owner target.

All checks UNRUN. No project execution, import, discovery, AST, parser, test, numerical scratch, NumPy, oracle, fixture generation, TypeScript, compiler, build, install, browser, server, benchmark, profile or training was run. Python3 was used only for one literal source-text replacement. Counts below were obtained by manual inspection of actual source loops, not execution. This note makes no source acceptance increment: accepted source remains 58/66 chapters, 290 exercises, 14/15 whole Parts until the owner's independent adoption/integration gate.

Exact curriculum: IV-59, **Decoder-Only Transformer Anatomy**, slug `decoder-only-transformer-anatomy`, prerequisites IV-43 and IV-47. Objective: locate embeddings, repeated blocks, output head and causal decoding. The architecture describes this authored bounded toy only. The owner's concrete choices, including defaults and matrices, are owner choices within the human authorization, not human/dossier-specified model data. J's adopted paper supplies the independent real worksheet; actual-source/schema review remains separate.

## Public API and ordered return keys

There are no existing callers of the newly named Part15 functions in the read source. No old API or protected numerical footprint was changed. Parent owns new lesson/UI/tests/canonical/oracle/registry callers and adoption. The public signatures are:

```ts
decoderState(value: unknown): DecoderState
decoderTrace(): DecoderTrace
decoderBlock(featuresValue: unknown, gainsValue: unknown, trace: DecoderTrace, prefix: string): DecoderBlockEvaluation
evaluateDecoder(value: unknown, trace: DecoderTrace, prefix: string): DecoderEvaluation
deriveIV59(value: unknown): TextResult
```

`decoder.ts` also exports the type-only interfaces `DecoderState`, `DecoderGains`, `DecoderNative`, `DecoderTrace`, `DecoderBlockEvaluation`, `DecoderEvaluation`. `iv59.ts` exports `DEFAULT_IV59` and `deriveIV59`; the helper functions remain exported from `decoder.ts` without redundant wrapper re-exports.

Ordered raw16 / `DecoderState` keys:

```text
token0, token1, positionScale,
q1, k1, v1, o1, f1,
q2, k2, v2, o2, f2,
biasA, biasB, biasEOS
```

`DEFAULT_IV59` has that insertion order and exact values:

```text
97,97,0.5, 1,1,1,0.5,0.5, 1,0.5,1,0.25,0.25, 0,0,0
```

Every written zero constant is literal positive zero. The default object is frozen. A call never merges partial defaults.

* `decoderState` returns a detached frozen record in raw16 order. Platform `snapshot` uses a null-prototype record, preserving all admitted numeric words.
* `decoderTrace` returns a frozen observer container with ordered keys `outputs,steps,add`. The collector's `outputs` and `steps` stay mutable while collecting; every appended frame is already a detached frozen snapshot. This is structurally sufficient for both the old HeadTrace and ComponentTrace. No older copying trace factory is called.
* `decoderBlock` returns a detached frozen record with ordered keys `features,gains,output,natives,tensors,texts`. `features` is the fresh flat 2T-word input capture. `gains` keys are `q,k,v,o,f`. `output` is the actual `[1,T,2]` TensorRecord also present as the 45th tensor, copied by snapshot without numeric changes. `natives` is the ordered array described below.
* `evaluateDecoder` returns a detached frozen record with ordered keys `state,features,block1,block2,logits,probabilities,argmaxIndices,argmaxIds,selectedProbabilities,nextTokenId,nextTokenProbability,natives,tensors,texts`. Arrays are flat row-major; `logits` and `probabilities` each have six words, the three selection arrays have two entries. `features` is the actual four-word embedding-plus-position result. `block1`/`block2` have the full block-helper schema, including their own ledgers/tensors/texts. The next-token summaries copy position **1** only.
* Every native entry has ordered keys `id,kind,input,output`; kind is string `sqrt` or `exp`. Inputs and outputs are actual binary64 words, including possible zero-sign differences in exp arguments.
* `deriveIV59` returns a frozen defined `TextResult` with ordered keys `status,outputs,steps,tensors,texts`, or frozen `{status:'unavailable',code,reason}` for a known `NumericalFault`. The defined root does not have a top-level `natives` field: the complete ledger is publicly exposed through tensors and texts. Unknown reflection, observer, snapshot, resource and programmer errors escape by identity. The wrapper uses fixed prefix `decoder`.

## Guard order and exact errors

Raw record boundary: plain `Object.prototype` or null prototype, never array; exact own string-key set; capture all 16 descriptors in raw order; check each is an own data descriptor; read/check actual finite numbers in raw order; only then check domains in raw order. Property enumeration order of the supplied object does not change capture order. Nonenumerable data fields are accepted; getters/setters are rejected without invocation. Symbols, missing fields, extras, exotic objects, booleans, boxed numbers, strings, NaN and infinities are rejected. Reflection traps are not caught or retried.

Domains: token0/token1 are actual integer members `{97,98,512}`; positionScale `[0,1]`; q1..f2 `[-1,1]`; biasA/biasB/biasEOS `[-2,2]`. `-0` is admitted on all fourteen nontoken raw coordinates. Numeric tokens are VALUE identities; neither token admits `-0`.

Public block order: validate the **complete features boundary** (structure, all finite words, all feature bounds), then complete gain boundary (all descriptors, all finite numbers, all five gain domains), then prefix. Features must be an ordinary Array with `Array.prototype`, length 2,4,6, every canonical index and length as own data properties, no holes/accessors/symbols/extra own fields. Frozen ordinary arrays are accepted. Capture is fresh and each word must lie in `[-16,16]`. Gains are exact plain/null-prototype own-data `{q,k,v,o,f}`, each finite then within `[-1,1]`. `evaluateDecoder` completes the full raw boundary before prefix; the wrapper captures the caller once, then evaluates its already captured frozen plain-data state. Prefix: ASCII letter first, ASCII letters/digits/underscore thereafter. No newline, Unicode letter or punctuation is accepted.

Exact boundary error templates (substitute actual key/index/min/max; code precedes text):

```text
INVALID_INPUT: state must be a plain object.
INVALID_INPUT: state must have exactly token0, token1, positionScale, q1, k1, v1, o1, f1, q2, k2, v2, o2, f2, biasA, biasB, biasEOS as own fields.
INVALID_INPUT: state.<key> must be an own data field, not an accessor.
NONFINITE: state.<key> must be an actual finite number.
INVALID_INPUT: <token-key> must be an integer token ID in {97,98,512}.
INVALID_INPUT: <raw-key> must be between <min> and <max>.
INVALID_INPUT: features must be an ordinary dense array.
INVALID_INPUT: features must contain only own data cells and length.
INVALID_INPUT: features must contain 2, 4 or 6 words for B=1,T=1..3,D=2.
INVALID_INPUT: features must have every dense index and no extra own fields or symbols.
INVALID_INPUT: features[<i>] must be an own data cell.
NONFINITE: features[<i>] must be an actual finite number.
INVALID_INPUT: features[<i>] must be between -16 and 16.
INVALID_INPUT: gains must be a plain object.
INVALID_INPUT: gains must have exactly q, k, v, o, f as own fields.
INVALID_INPUT: gains.<key> must be an own data field, not an accessor.
NONFINITE: gains.<key> must be an actual finite number.
INVALID_INPUT: gains.<key> must be between -1 and 1.
INVALID_INPUT: prefix must start with an ASCII letter and contain only ASCII letters, digits or underscores.
INVALID_INPUT: Trace IDs must be nonempty and unique.
NONFINITE: <id>.inputs.<key> must be an actual finite number.
NONFINITE: <id>.outputs.<key> must be an actual finite number.
UNSUPPORTED_SIZE: At most 512 operations are supported.
```

A normal sparse features array hits the exact-key-count error before the missing-cell fallback. Accessor rejection precedes length/domain; features bounds precede gain reflection; gain finite failure precedes gain domains; all raw finite failures precede any raw domain. Prefix errors occur after all operand guards. `decoderTrace.add` checks ID type/nonempty/uniqueness **before** reading input/output entries, captures both numeric records once via `Object.entries`, then checks capacity, then snapshots/appends and saves aliases. The 513th valid-ID call still captures/validates its operands before the capacity failure. Unknown accessors on trusted observer operand records can throw and escape; that observer API is not a new branded trust boundary. Literal metadata is included in snapshot and any snapshot TypeError escapes. The wrapper's collision check throws ordinary `Error('IV59 output aliases must be unique.')`, which escapes rather than becoming an unavailable record.

The unchanged numerical primitives retain their own finite/shape failure behavior and exact error messages. No wrapper catches an unknown error as `UNAVAILABLE`. No purported Python behavior is inferred from TS: the canonical/oracle workers own their independent boundaries.

## Actual computation and call graph

Imports with runtime use: platform `finite,NumericalFault,tensor,snapshot`; p06 `projectHeads,attendHeads,joinHeads,OUTPUT_HEAD_DEFAULTS`; p07 `featureNorm,sameShapeAdd,feedForward,FFN_PARAMETERS`. The wrapper's p09 `TextResult` import is **type only**, so no tokenization/distribution routine executes through it. There is no `directDistribution`, log, sin or cos.

```text
deriveIV59 -> decoderState -> ownNumbers -> numeric; snapshot
           -> decoderTrace; setup
           -> evaluateDecoder -> decoderState; scope
                              -> four actual embedding additions
                              -> decoderBlock(block1 actual features)
                              -> decoderBlock(block2 actual block1 output words)
                              -> six actual readout affine coordinates
                              -> each token: max, three exp, three ordered sums,
                                             three divisions, actual-logit argmax
                              -> tensor/native serialization; snapshot
           -> finish; alias copies; snapshot

decoderBlock -> featureWords; ownNumbers(gains); domains; scope
             -> normalize LN1 -> unchanged featureNorm for each position
             -> unchanged projectHeads -> splitHeads three times
             -> unchanged attendHeads -> stableSoftmax once per query
             -> unchanged joinHeads
             -> residual -> unchanged sameShapeAdd; trace each actual result
             -> normalize LN2 -> unchanged featureNorm for each position
             -> unchanged feedForward (all M=3 hidden coordinates)
             -> residual -> unchanged sameShapeAdd; trace each actual result
             -> tensor/native serialization; snapshot
```

Each norm has epsilon `1/4`, gamma `[1,1]`, beta `[+0,+0]`. Block matrices in feature-last row storage are WQ=`[q,+0,+0,q]`, WK=`[k,+0,+0,k]`, WV=`[v,+0,+0,v]`, WO=`[o,+0,+0,o]`. These are **copies**, not four gain-times-identity multiplications; off-diagonal slots are literal +0 even for negative or negative-zero gain. Actual active projections compute both products plus sum. All inactive slots from the 54-key old attention state are initialized to literal +0 before setting dimensions, mode1, validity1, gain diagonals and actual LN1 active features. No old head-state raw bound is re-applied to derived features.

FFN W1 row-major `[1,0,0,0,1,0]`; b1 `[0,0,0]`; W2 `[f,0,0,f,0,0]`; b2 `[0,0]`. Every affine product, bias addition, ReLU and output running sum executes, including third-coordinate zero products and zero gains. `feedForward`'s `prefix` controls frames; its returned tensor IDs are renamed without changing any other metadata.

All pairwise QK dots, including forbidden future cells, are computed before masking. Scores divide by one actual sqrt(2) per block. Causal `j<=i` rows keep only allowed exp terms; masked terms/probabilities are exact +0 and still participate in actual weighted-V zero products. Reshape, head permutation and head concatenation copy each indexed word and preserve their original frame metadata. WO sums start from +0 and immediately add each product. Both residuals use the unchanged exact named-shape addition, with actual results copied into trace rather than adding twice. LN2 consumes actual R1; block2 consumes actual Y1 separately for each position, even repeated IDs.

E=`[1,0,0,1,0,0]` for vocabulary IDs `[97,98,512]`, labels `[a,b,EOS]`. Position rows `[+0,+0]`, `[+0,positionScale]`. Each lookup copy is added to its actual position coordinate. Both observed IDs, including observed EOS, are inputs. U=`[1,0,0,0,1,0]`; each readout coordinate computes two products, their sum, then bias last. All six logits are computed before the class loop. For each token select max by initializing from logit0 and replacing on strict greater; this retains the actual first maximum word, including its zero sign. Save three direct exp arguments/outputs, sum terms from +0 in ascending class order, divide, then strict-greater argmax the **actual logits**. Tied logits retain smallest actual ID because IDs are ascending. No distribution helper that adds log is used. No append, trained text, sampling, loss or gradient exists.

## Ordered frames and every operand/output key pattern

Notation: `p` is evaluation prefix; `b` is a block prefix (`p_block1`, then `p_block2`); `t,i,j=0..T-1`, `d,f=0,1`, `m=0,1,2`. All loops are ascending. Every frame has ordered keys `id,label,equation,explanation,inputs,outputs`; no `state` field is manufactured. Labels/equations/explanations are the literal strings at the declaring source lines, including unchanged kernel metadata. The adapter changes the frame ID only. Norm labels use the actual supplied local prefix `0_<t>`; FFN labels are unchanged old labels; residual labels contain the actual fully prefixed tensor ID.

Within a block, the **full emission order** and ordered record keys are:

| Frame ID pattern | Loop/order | inputs in insertion order | outputs in insertion order |
|---|---|---|---|
| `b_n1_0_t_statistics` | each t, followed immediately by its two feature frames | x0,x1,epsilon | sum,mean,centered0,centered1,square0,square1,squareSum,variance,variancePlusEpsilon,denominator |
| `b_n1_0_t_feature_d` | d | d,source,denominator,gamma,beta | normalized,scaled,value |
| `b_attn_setup` | once, **retained** | exact 54-key attention state below | B,T,D,H,Dk,Dv |
| `b_attn_project_Q_0_t_0_f` | all t,f for Q, then K, then V | b,t,h,f,x0,x1,w0,w1 | product0,product1,value |
| `b_attn_project_K_0_t_0_f` | as above | same | same |
| `b_attn_project_V_0_t_0_f` | as above | same | same |
| `b_attn_reshape_Q` | Q reshape then every Q permutation; then K, then V | B,T,H,F,features,elements | elements |
| `b_attn_permute_Q_0_0_t_f` | t,f | b,h,t,f,feature,sourceOffset,destinationOffset,sourceValue | value |
| `b_attn_reshape_K` | after Q permutations | B,T,H,F,features,elements | elements |
| `b_attn_permute_K_0_0_t_f` | t,f | b,h,t,f,feature,sourceOffset,destinationOffset,sourceValue | value |
| `b_attn_reshape_V` | after K permutations | B,T,H,F,features,elements | elements |
| `b_attn_permute_V_0_0_t_f` | t,f | b,h,t,f,feature,sourceOffset,destinationOffset,sourceValue | value |
| `b_attn_score_0_0_i_j` | all i,j, including j>i | b,h,i,j,Dk,divisor,q0,k0,q1,k1 | product0,product1,raw,score |
| `b_attn_row_0_0_i` | i after all scores | b,h,i,mode,shift; score0..score(T-1); allowed0..allowed(T-1) | max,denominator; shifted0..shifted(i); term0..term(T-1); p0..p(T-1) |
| `b_attn_head_mix_0_0_i_f` | i,f after all rows | b,h,i,f; p0,v0,p1,v1,.. | product0..product(T-1); running0..running(T-1); value |
| `b_attn_concat_0_t_0_f` | t,f after all head mixes | b,t,h,f,concatFeature,sourceOffset,destinationOffset,sourceValue | value |
| `b_attn_output_0_t_d` | t,d after all concat copies | b,t,d,c0,w0,c1,w1 | product0,product1,running0,running1,value |
| `b_r1_0_t_d` | t,d | b,t,d,skip,branch | value |
| `b_n2_0_t_statistics` | each t followed immediately by two features | x0,x1,epsilon | same ten norm statistics |
| `b_n2_0_t_feature_d` | d | d,source,denominator,gamma,beta | normalized,scaled,value |
| `b_ffn_hidden_0_t_m` | all t,m | b,t,m,x0,x1,w0,w1,bias | product0,product1,sum,preactivation |
| `b_ffn_relu_0_t_m` | all t,m, after all hidden affine frames | b,t,m,preactivation | activation |
| `b_ffn_output_0_t_d` | all t,d | b,t,d,h0,w0,h1,w1,h2,w2,bias | product0,product1,product2,running0,running1,running2,sum,value |
| `b_r2_0_t_d` | t,d | b,t,d,skip,branch | value |

The exact 54-key `b_attn_setup.inputs` order is inherited from `OUTPUT_HEAD_DEFAULTS` and explicitly populated in actual code:

```text
B,T,H,Dk,Dv,
x000,x001,x010,x011,x020,x021,x100,x101,x110,x111,x120,x121,
wq000,wq001,wq010,wq011,wq100,wq101,wq110,wq111,
wk000,wk001,wk010,wk011,wk100,wk101,wk110,wk111,
wv000,wv001,wv010,wv011,wv100,wv101,wv110,wv111,
mode,valid0,valid1,valid2,shift,
wo000,wo001,wo010,wo011,wo100,wo101,wo110,wo111
```

`evaluateDecoder` emission order: four `p_embedding_t_d` frames in t,d order; complete block1 sequence; complete block2 sequence; six `p_readout_t_c` frames in t,c order; then for t=0 followed by t=1, the complete class sequence below. No extra helper setup/finish/native frame is invented.

| Frame | inputs in insertion order | outputs in insertion order |
|---|---|---|
| `p_embedding_t_d` | t,d,tokenId,row,embedding,position | feature |
| `p_readout_t_c` | t,c,x0,x1,u0,u1,bias | product0,product1,sum,logit |
| `p_classMax_t` | logit0,logit1,logit2 | max |
| `p_classExp_t_c`, c=0,1,2 | logit,max | shifted,term |
| `p_classSum_t_c`, c=0,1,2 | previous,term | sum |
| `p_classProbability_t_c`, c=0,1,2 | term,denominator | probability |
| `p_argmax_t` | logit0,logit1,logit2,probability0,probability1,probability2 | index,tokenId,probability |

`deriveIV59` prepends `setup` and appends `finish`. `setup.inputs` are raw16; `setup.outputs` are raw16 then `B,T,D,H,Dk,Dv,M,Vocab,blockCount,rawInputCount`. `finish.inputs` are `lastPosition,index,tokenId,probability`; `finish.outputs` are the exact twelve primary summary keys below. Helper frame prefixes are fixed to `decoder` at this root.

## Tensor inventory: exact order, IDs, dimensions, axes and dtype

Every TensorRecord has ordered metadata keys `id,shape,axes,dtype,values,provenance,precision`. Default float64 precision is 8, int32 precision is 0. Values are detached frozen ordinary flat arrays. Axes and provenance strings are **literal metadata** from the actual declaring source; old attention/FFN provenance is unchanged when only IDs are prefixed. No display-rounded value becomes an operand. `b_attn_allowed` is bool with precision **8**, inherited unchanged from its old tensor declaration; all other non-int tensors are float64. Only the explicitly noted integer tensors/cells use VALUE.

Each block has these **47 tensors in exact order**:

| Ordinal | ID suffix after `b_` | shape | axes | dtype / notes |
|---|---|---|---|---|
| 1 | Features | [1,T,2] | B,T,D | float64; captured actual features |
| 2 | Gains | [5] | Gain | float64; q,k,v,o,f |
| 3 | n1_Gamma | [2] | D | float64 |
| 4 | n1_Beta | [2] | D | float64 |
| 5 | n1_Statistics | [1,T,10] | B,T,NormStatistic | float64; ten norm fields in declared order |
| 6 | n1_Centered | [1,T,2] | B,T,D | float64 |
| 7 | n1_Normalized | [1,T,2] | B,T,D | float64 |
| 8 | n1_Output | [1,T,2] | B,T,D | float64 |
| 9 | attn_X | [1,T,2] | B,T,D | float64; actual LN1 output copies |
| 10 | attn_WQ | [2,2] | D,QueryFeature | float64 |
| 11 | attn_WK | [2,2] | D,KeyFeature | float64 |
| 12 | attn_WV | [2,2] | D,ValueFeature | float64 |
| 13 | attn_QConcat | [1,T,2] | B,T,QueryFeature | float64 |
| 14 | attn_KConcat | [1,T,2] | B,T,KeyFeature | float64 |
| 15 | attn_VConcat | [1,T,2] | B,T,ValueFeature | float64 |
| 16 | attn_QSplit | [1,T,1,2] | B,T,H,Dk | float64 |
| 17 | attn_QHeads | [1,1,T,2] | B,H,T,Dk | float64 |
| 18 | attn_KSplit | [1,T,1,2] | B,T,H,Dk | float64 |
| 19 | attn_KHeads | [1,1,T,2] | B,H,T,Dk | float64 |
| 20 | attn_VSplit | [1,T,1,2] | B,T,H,Dv | float64 |
| 21 | attn_VHeads | [1,1,T,2] | B,H,T,Dv | float64 |
| 22 | attn_raw | [1,1,T,T] | B,H,Query,Key | float64 |
| 23 | attn_scores | [1,1,T,T] | B,H,Query,Key | float64 |
| 24 | attn_allowed | [1,1,T,T] | B,H,Query,Key | bool precision8 |
| 25 | attn_logits | [1,1,T,T] | B,H,Query,Key | float64; actual score plus literal +0 |
| 26 | attn_probabilities | [1,1,T,T] | B,H,Query,Key | float64; forbidden +0 |
| 27 | attn_OHeads | [1,1,T,2] | B,H,Query,Dv | float64 |
| 28 | attn_C | [1,T,2] | B,T,JoinedValue | float64 |
| 29 | attn_WO | [2,2] | JoinedValue,D | float64 |
| 30 | attn_Y | [1,T,2] | B,T,D | float64; actual attention branch |
| 31 | R1 | [1,T,2] | B,T,D | float64; actual first residual |
| 32 | n2_Gamma | [2] | D | float64 |
| 33 | n2_Beta | [2] | D | float64 |
| 34 | n2_Statistics | [1,T,10] | B,T,NormStatistic | float64 |
| 35 | n2_Centered | [1,T,2] | B,T,D | float64 |
| 36 | n2_Normalized | [1,T,2] | B,T,D | float64 |
| 37 | n2_Output | [1,T,2] | B,T,D | float64 |
| 38 | ffn_W1 | [2,3] | D,HiddenFeature | float64 |
| 39 | ffn_b1 | [3] | HiddenFeature | float64 |
| 40 | ffn_Z | [1,T,3] | B,T,HiddenFeature | float64 |
| 41 | ffn_Hidden | [1,T,3] | B,T,HiddenFeature | float64 |
| 42 | ffn_W2 | [3,2] | HiddenFeature,D | float64 |
| 43 | ffn_b2 | [2] | D | float64 |
| 44 | ffn_F | [1,T,2] | B,T,D | float64; actual FFN branch |
| 45 | Output | [1,T,2] | B,T,D | float64; final residual, also helper.output |
| 46 | NativeArguments | [N,2] | Native,NativeField | float64; input,output |
| 47 | NativeKinds | [N] | Native | int32; sqrt0,exp1 |

Here `N=2T+1+T(T+1)/2`, hence N=4,8,13 for T=1,2,3. `b` denotes block prefix literally, not batch index; frame `b` operands are actual numeric zero.

Evaluation/root tensor order has no extra wrapper-only tensors:

1. `p_Raw` [16], axes RawField, float64; first two cells integer token VALUE and remaining fourteen WORD.
2. `p_TokenIds` [1,2], B,T, int32.
3. `p_VocabularyIds` [3], Vocab, int32.
4. `p_E` [3,2], Vocab,D, float64.
5. `p_Positions` [1,2,2], B,T,D, float64.
6. `p_Embeddings` [1,2,2], B,T,D, float64.
7. `p_Features` [1,2,2], B,T,D, float64.
8. Complete 47 tensors of `p_block1` in the above order.
9. Complete 47 tensors of `p_block2` in the above order.
10. `p_U` [2,3], D,Vocab, float64.
11. `p_Bias` [3], Vocab, float64.
12. `p_Readout` [1,2,3,4], B,T,Vocab,ReadoutField, float64; fields product0,product1,sum,logit.
13. `p_Logits` [1,2,3], B,T,Vocab, float64.
14. `p_ClassMaxima` [1,2], B,T, float64.
15. `p_ClassShifted` [1,2,3], B,T,Vocab, float64.
16. `p_ClassTerms` [1,2,3], B,T,Vocab, float64.
17. `p_ClassDenominators` [1,2], B,T, float64.
18. `p_Probabilities` [1,2,3], B,T,Vocab, float64.
19. `p_ArgmaxIndices` [1,2], B,T, int32.
20. `p_ArgmaxIds` [1,2], B,T, int32.
21. `p_SelectedProbabilities` [1,2], B,T, float64.
22. `p_NativeArguments` [22,2], Native,NativeField, float64.
23. `p_NativeKinds` [22], Native, int32.

The two grouped 47-tensor entries make total **115**, not 23. Every actual block/root tensor ID is prefixed, including the old kernels' X,Y,F and the preserved attention setup frame. No empty native tensor exists at admitted T.

## Native occurrences and exact copy bindings

For a general block prefix b, ledger order is:

```text
b_n1_0_0_sqrt, ..., b_n1_0_(T-1)_sqrt
b_attn_sqrt
b_attn_exp_0_0_0_0
b_attn_exp_0_0_1_0, b_attn_exp_0_0_1_1             (if T>=2)
b_attn_exp_0_0_2_0, b_attn_exp_0_0_2_1, b_attn_exp_0_0_2_2 (if T=3)
b_n2_0_0_sqrt, ..., b_n2_0_(T-1)_sqrt
```

The complete fixed-root ordered IDs and kinds are **exactly**:

```text
 0 decoder_block1_n1_0_0_sqrt       sqrt
 1 decoder_block1_n1_0_1_sqrt       sqrt
 2 decoder_block1_attn_sqrt         sqrt
 3 decoder_block1_attn_exp_0_0_0_0  exp
 4 decoder_block1_attn_exp_0_0_1_0  exp
 5 decoder_block1_attn_exp_0_0_1_1  exp
 6 decoder_block1_n2_0_0_sqrt       sqrt
 7 decoder_block1_n2_0_1_sqrt       sqrt
 8 decoder_block2_n1_0_0_sqrt       sqrt
 9 decoder_block2_n1_0_1_sqrt       sqrt
10 decoder_block2_attn_sqrt         sqrt
11 decoder_block2_attn_exp_0_0_0_0  exp
12 decoder_block2_attn_exp_0_0_1_0  exp
13 decoder_block2_attn_exp_0_0_1_1  exp
14 decoder_block2_n2_0_0_sqrt       sqrt
15 decoder_block2_n2_0_1_sqrt       sqrt
16 decoder_readout_exp_0_0         exp
17 decoder_readout_exp_0_1         exp
18 decoder_readout_exp_0_2         exp
19 decoder_readout_exp_1_0         exp
20 decoder_readout_exp_1_1         exp
21 decoder_readout_exp_1_2         exp
```

For another evaluation prefix replace only `decoder` with p. Each block helper's `natives`/NativeArguments/NativeKinds/texts contains its own eight entries in local occurrence order; the evaluation has block1's eight, block2's eight, then the six readout entries. These are copies of the same occurrences, not extra native evaluations.

* Norm sqrt input is `b_n{1|2}_0_t_statistics.outputs.variancePlusEpsilon`; output is its `denominator`. Both appear in the appropriate NormStatistics row (columns 8,9). The exact saved denominator is copied to both norm-feature frame inputs, then used for actual divisions. The native record copies those saved words directly from the returned statistics. Every normalized/scaled/value copy in frames/tensors/downstream consumers must bind as WORD.
* Attention sqrt input is actual `Dk=2`; output is `divisor` from the first actual score frame. The adapter records that occurrence only when observing `score_0_0_0_0`; every other score frame's divisor must copy that same word. There is one actual `Math.sqrt(Dk)` before all scores, not one per score.
* Attention exp `(i,j)` exists iff j<=i. Input is row-frame `shiftedj`, output is `termj`. The old stableSoftmax computed exp on its own actual finite `rowLogits[j]-max`; after returning, unchanged attendHeads repeats **the identical subtraction of immutable operands** to expose shiftedj. This deterministically reconstructs the same argument WORD, but it is functional argument reconstruction, **not physical instruction interception**. The inputs also bind to `attn_logits[i,j]`, row max and source score+shift operations. No forbidden shifted field/native leaf is invented; forbidden termj and pj are literal +0. All returned probabilities, mix products/running sums and tensor copies bind the admitted actual terms and denominator.
* Readout exp input is the local variable saved directly at `Math.exp(argument)` and exposed as classExp `shifted`; output is classExp `term`. Those words bind ClassShifted,ClassTerms and root native rows. Class sum frames bind each term and previous running sum, final ClassDenominators binds the last sum, class probability divisions bind that final denominator. Argmax probability copies the selected class word into its frame, arrays, SelectedProbabilities, last-row helper summary, finish and root summary/aliases.
* `texts.nativeIds`, `texts.nativeKinds`, NativeKinds and NativeArguments row positions are joint identity/kind/input/output binding. Native codes use VALUE; arguments/outputs use WORD. IDs/kind strings are exact strings. Norm and attention divisor copies in all frames/tensors/aliases are required, not merely the ledger row. The root block-native text aliases preserve the corresponding block texts. Serialization uses array/object copies and `tensor`/`snapshot`, never sqrt/exp or numerical reconstruction.

Declared future native authority is the owner's independent sqrt Fraction/isqrt bracket and exp RN120 outward-neighbor isolation, positive finite result and <=4 ordered word steps from isolated RN-even, within sqrt argument [1/4,4096] and exp argument [-256,0]. That is a future admission policy, not observed libm parity. Both actual TS and canonical records must be independently admitted; one cannot impose exact words between records that use different admitted native outputs. No arbitrary final-output tolerance replaces exact arithmetic/copy checks within each admitted record.

## Aliases, numeric roles and manually enumerated counts

The root primary `outputs` keys, in order, are:

```text
nextTokenId,nextTokenProbability,blockCount,observedPositions,featureWidth,hiddenWidth,vocabularySize,sqrtCalls,expCalls,nativeElementaryCalls,frames,tensorCount
```

Only nextTokenProbability is WORD. All other primary fields are VALUE identities/counts. Source count values are blockCount2,observedPositions2,featureWidth2,hiddenWidth3,vocabularySize3,sqrtCalls10,expCalls12,nativeElementaryCalls22,frames198,tensorCount115. The selected ID/probability always come from the current actual record, never a default fixture.

Every actual `step.outputs` pair creates exactly `outputs[step.id + '_' + key]` after these twelve summaries, in step order and output-key order. Thus `setup_<raw-key>`, `decoder_embedding_t_d_feature`, every fully prefixed primitive-frame output alias and `finish_<summary-key>` exist. No aliases for frame **inputs**, old internal `projected.aliases`/`attended.aliases`/`joined.aliases`/`ff.aliases` or discarded hypothetical frames are exported. The trace factory's `outputs` contains the same ordered step-output aliases for frames observed so far; the root rebuilds aliases from saved steps with a collision check and never recomputes a number.

All real operands/results and copies are WORD, even finite integral-looking weights/features/epsilon and negative zeros. VALUE roles are token IDs, vocabulary/class/row/feature/head offsets and indices, shape dimensions/counts, causal allowed decisions, mode/validity selectors, native kind codes and summary counts. `shift=+0`, affine weights/biases, constant epsilon/divisors when used arithmetically, all gain words and raw copies are WORD. The root Raw tensor's token cells are the stated mixed exception; bool masks are exact boolean equality, not numeric tolerance. In steps, setup's raw token fields are VALUE; its other raw fields WORD; dimensions/counts VALUE. At attention setup, dimension/mode/validity fields are VALUE, features/weights/shift WORD. In reshape/permutation/concat frames, index/count fields are VALUE while sourceValue/value are WORD. Norm feature `d`, score/mix/projection/output b,h,t,i,j,f,d,m fields are VALUE; actual divisor/q/k/v/probability operands and arithmetic outputs WORD. Row allowedj fields are VALUE; row scores, shift, max, denominator and all numeric outputs WORD. Embedding t,d,tokenId,row are VALUE; embedding,position,feature WORD. Readout t,c VALUE, other operands/results WORD. Argmax index/tokenId VALUE, probability WORD. Finish lastPosition,index,tokenId VALUE, probability WORD. Aliases inherit their source roles. Structured metadata, text arrays and literal prose require exact ordered/string equality.

Manual source counts (not executed observations):

* Block frames: norm1 3T + projection/setup/splits `(4+12T)` + scores/rows/mix `(T²+3T)` + concat/WO `4T` + residual1 `2T` + norm2 `3T` + FFN `8T` + residual2 `2T` = `T²+37T+4`: 42,82,124 for T1,2,3. No native-only frames are added.
* Block frame-output aliases: `9+107T+10T²+T(T+1)/2`: 127,266,426. This counts literal output-key families including only allowed shifted fields.
* Fixed evaluation: four embeddings + two 82-frame blocks + six readout coordinates + 22 class frames = **196 frames**, **592 step-output aliases**, **115 tensors** containing **640 stored cells** (the owner independently corroborated this manual source count), **22 natives** (10sqrt,12exp).
* Fixed wrapper: setup +196+finish = **198 frames**; setup26 + helper592 + finish12 = **630 step-output aliases**; twelve primary summaries precede them, giving **642 root output keys**. All successful admitted inputs retain the same frame/tensor/native family counts, including zero gains or EOS inputs. The public T1..3 block counts vary as explicitly shown. The 512 collector limit is still enforced if a caller reuses a collector across extra calls.

## Ordered helper and root texts

The **literal string values** are the policy strings in the saved numerical FIRST/wrapper source; they are part of the exact output, including punctuation and case, not a prose summary that can be substituted by another producer. No text is formatted from rounded values, and no policy runs numeric work. The following supplies the complete insertion order and all list values; prose keys identify the exact literal declarations in `decoder.ts`/`iv59.ts` to bind verbatim during owner adoption. This avoids pretending that this explanatory note is an additional source of executable metadata.

Block-helper texts, in order (10 keys):

```text
nativeIds              ordered native IDs for this actual block, as above
nativeKinds            corresponding ordered sqrt/exp strings
nativeFields           [input,output]
gainFields             [q,k,v,o,f]
normStatisticFields    [sum,mean,centered0,centered1,square0,square1,squareSum,variance,variancePlusEpsilon,denominator]
featurePolicy          decoderBlock literal: feature shape/per-position boundary
kernelPolicy           decoderBlock literal: unchanged kernels, explicit inactive slots, all coordinates
nativePolicy           decoderBlock literal: native order, functional old-attention reconstruction, no native serialization
zeroPolicy             decoderBlock literal: WORD features/gains/copies and literal +0 matrix slots
limitsPolicy           decoderBlock literal: forward-only scope, feature/gain bounds, fixed norm/FFN
```

Evaluation texts, in order (16 keys):

```text
nativeIds              all actual 22 ordered native IDs for p
nativeKinds            corresponding sqrt/exp strings
nativeFields           [input,output]
rawFields              exact raw16 names in declared order
vocabularyLabels       [a,b,EOS]
gainFields             [q,k,v,o,f]
normStatisticFields    ten fields above
readoutFields          [product0,product1,sum,logit]
inputPolicy            evaluateDecoder literal: exact raw guard/domain/prefix contract
architecturePolicy     evaluateDecoder literal: two actual feature blocks
headPolicy             evaluateDecoder literal: ordered affine/class softmax/argmax, last row
nativePolicy           evaluateDecoder literal: both block ledgers then direct readout leaves
numericPolicy          evaluateDecoder literal: binary64 order and WORD/VALUE roles
nativeAdmissionPolicy  evaluateDecoder literal: future isolated-reference leaf policy, no validation claim
limitsPolicy           evaluateDecoder literal: owner toy limits and resource hold
provenance             evaluateDecoder literal: owner-chosen data within human authorization
```

The root preserves all 16 evaluation text entries and then appends nine more (25 total), in this order:

```text
graphStages = [Observed token IDs,Embedding lookup,Absolute position addition,Pre-norm causal block 1,Pre-norm causal block 2,Three-class readout,Stable class probabilities,Last-row greedy recommendation]
graphTensorIds = [decoder_TokenIds,decoder_Embeddings,decoder_Features,decoder_block1_Output,decoder_block2_Output,decoder_Logits,decoder_Probabilities,decoder_ArgmaxIds]
block1NativeIds = unchanged copies of evaluated.block1.texts.nativeIds
block1NativeKinds = unchanged copies of evaluated.block1.texts.nativeKinds
block2NativeIds = unchanged copies of evaluated.block2.texts.nativeIds
block2NativeKinds = unchanged copies of evaluated.block2.texts.nativeKinds
tracePolicy = exact deriveIV59 literal describing unchanged frame metadata, once-capture factory and output aliases
summaryPolicy = exact deriveIV59 literal describing last-row summary and native copy binding
validationPolicy = exact deriveIV59 literal stating source-only, all checks UNRUN and owner adoption
```

There are no other text keys, dynamic prose labels, source excerpts, tokenized/generated strings or native-result formatting. Each block's text policy set remains inside that helper; root block text aliases add **only** native IDs/kinds, not an invented flattened policy merge. Full literal labels/equations/explanations/provenance/text values should be copied from these saved declarations after actual-source adoption; exact equality must include them rather than accepting this note's descriptions as replacements.

## Manual anchors, limits and owner handoff

The owner's J-reviewed default exact-real chain is retained as a worksheet only: N(d)=d/sqrt(d²+1), u=1/sqrt2,v=1/sqrt5, first attention mixture z=(u+r*v)/(1+r), r=exp(sqrt2/5-v); later real quantities follow the signed owner derivation. This source never replaces the actual featureNorm graph with N(d), simplified diagonal contractions, exact-real sums or canned defaults. The real default recommendations are IDs97,97, but runtime actual words/probabilities remain unvalidated and must be admitted from the actual record.

The simpler hand anchor changes only o1=f1=o2=f2=0 at all other defaults. All stages still run. Actual residual outputs equal the nonnegative dyadic input X0 for this case, giving logits `[1,0,0]` and `[1,1/2,0]`, both ID97. Real stable distributions are `[1,e^-1,e^-1]/(1+e^-1+e^-1)` and `[1,e^-1/2,e^-1]/(1+e^-1/2+e^-1)`. Executable arithmetic must retain native terms and each ordered denominator addition, not simplify equal terms to multiplication. This anchor is not a proof that arbitrary signed-zero gains/features can be algebraically erased or that upstream attention/norm/FFN was bypassed.

The public block is reusable for the later bounded T1..3 capstone boundary; it does not register IV66 or implement five-token embeddings/readout, BPE, cache, generation or training. Two blocks are depth, not two generated tokens/updates. Observed EOS is an ordinary explicit input row here. Every width-three FFN coordinate is real despite the third W1 column and W2 row being zero. Distinct feature rows for repeated IDs survive at the second block boundary. Position addition is disclosed and differs from IV43 RoPE. There is no V3 differentiated claim, no measured performance and no output tolerance replacing native admission and exact scalar/copy reproduction.

Parent owns all schema adoption, independent actual-source review, integration, UI/MDX/exercises, tests, registry, shared fixes, ledgers and commits. No shared fix is requested by this bounded implementation. The intended future authority/canonical entry sources are the independently authored `oracle/p15/decoder_authority.py`, `oracle/p15/iv59_exact.py`, `code/python/p15/decoder_reference.py`, `code/python/p15/iv59.py`; **none was read or executed by Role A**. Parent-authored boundary tests and later whole-root/native metadata/copy tests must be run only after human clearance. Runtime compatibility, exact independently admitted native/scalar graph, typechecking, UI wiring, accessibility, offline behavior and all tests remain UNRUN.

The owner relayed independent E's final read of both actual TS sources and unchanged kernels: no concrete source blocker, with independently matching frame/tensor/native/output counts. This is a relayed static-source review, not executable validation or final chapter adoption. Source-file literal labels, equations, explanations, provenance and policy strings remain the metadata authority; they need not be duplicated as a second prose authority in this inventory. No code fix was requested.

Bounded STOP: both numerical source files and complete actual inventory are saved; no waiting for adoption or starting a new packet. Zero nested agents. IMPLEMENTATION COMPLETE — UNVALIDATED — OWNER VALIDATION REQUIRED.
