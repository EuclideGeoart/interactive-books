# Packet XI A: actual source inventory

SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED.

Core inventory published before final UI. Owner adoption and relay to B/D are required before their final record matching. These are manual source counts, not executed measurements. All runtime checks, imports, module discovery, numerical scratch, fixtures generation, typecheck, build, browser, accessibility scans and benchmarks are UNRUN. No Git mutation or nested agent was used. Only the ten A-owned paths are writable by A. Old kernels and renderers remain read-only; IV08/25 are source-protected, not runtime-frozen.

## Actual exports and raw schemas

- `model/inference.ts`: `INFERENCE_DEFAULTS`; `inferenceState(state: unknown): {text:string,numeric:Record<string,number>,nextID:number}`; `inferencePrompt(text:string,merges:number): {ids:number[],rules:BPERule[],result:DefinedTextResult}`. Prompt return is detached/frozen with existing snapshot. State validation returns fresh scalar data.
- `model/iv44.ts`: `DEFAULT_IV44=INFERENCE_DEFAULTS`; `deriveIV44(state:TextState):TextResult`.
- `model/choice.ts`: `CHOICE_IDS`, `CHOICE_DEFAULTS`, `choiceState(state:unknown):Record<string,number>`, `DirectDistribution`, `directDistribution(logits:number[],classIDs:number[],trace:ComponentTrace,prefix='choice'):DirectDistribution`, `choiceTrace` (existing componentTrace).
- `model/iv45.ts`: `DEFAULT_IV45=CHOICE_DEFAULTS`; `deriveIV45(state:Record<string,number>):NumericalResult`.

IV44's 28 raw keys, insertion and numeric validation order:
`text, merges, e00,e01,e10,e11,e20,e21,e30,e31,e40,e41, u00,u01,u02,u03,u04,u10,u11,u12,u13,u14, b0,b1,b2,b3,b4, nextID`.
Default text is `ab`, merges0, E rows `(1,0),(0,1),(0,0),(.5,.5),(1,1)`, U row0 `(1,0,0,0,0)`, row1 `(0,1,0,0,0)`, every bias0, nextID97. Full raw E/U/Bias remain metadata, including inactive rows/columns.

IV44 validates the exact own plain/null-prototype record, complete key set, then all descriptors (no getter execution). It uses old tinyState for actual string type FIRST and all 26 old numeric slots (merges then25 parameters), then finite nextID, integer and active-prefix membership. Bad numeric types/NaN/infinity are NONFINITE; finite out-of-domain/inactive values INVALID_INPUT. Merges is integer0..2; E/U in [-2,2], biases [-4,4]. EOS never bypasses raw validation. Text semantics run only afterward.

Owner direct-helper correction: inferencePrompt independently checks actual string type, then finite merges, then integer merges0..2, THEN UTF16units<=6, old IV39 strict Unicode/UTF8 semantics, actual source bytes<=6, alphabet a/b, nonempty, actual prompt ID count<=2. Thus direct merges3/4 cannot widen to the old helper's mergeBound4; nonstring+NaN gives INVALID_INPUT, NaN+surrogate or NaN+overlength gives NONFINITE. No earlier helper source was edited.

IV45's six raw keys are exactly `V,z0,z1,z2,z3,z4`, defaults `3,1,0,0,0,0`. Same exact-object/key/descriptor rules; V actual finite integer3..5, then ALL five z actual finite [-40,40], including inactive slots. Numeric type/nonfinite NONFINITE; finite domain INVALID_INPUT.

Direct distribution first validates actual nonempty string prefix (no coercion). It checks BOTH actual arrays, ordinary Array.prototype only, length3..5, indexed-only own keys, all indexed data descriptors before reading entries. No subclass/prototype override or getter/hole/extra/symbol property is accepted. Then equal lengths, finite logits and class IDs, exact active prefix of `[97,98,512,256,257]`. Invalid dense container/ID/prefix is INVALID_INPUT; unsupported active length UNSUPPORTED_SIZE; unequal valid lengths SHAPE_MISMATCH; nonfinite entries/intermediates NONFINITE. Derived logits have NO [-40,40] clipping/bound. A finite subtraction/LSE overflow still faults. No inherited custom map dispatch is possible after the prototype/key guards.

DirectDistribution return order is `classIDs,logits,max,shifted,terms,denominator,logS,lse,probabilities,nextRow,nextID,nextProbability,tensors`. All return arrays/tensors are detached frozen snapshots. Trace is supplied explicitly and records all actual operations; helper does not create a hidden second trace.

## Root records and arithmetic

IV44 defined root insertion order `status,outputs,steps,tensors,texts`; IV45 `status,outputs,steps,tensors` (NO texts). Both unavailable roots `status,code,reason`, no partial record. Existing snapshot deep-detaches/freezes plain arrays/objects. No step has `state`. Steps insert `id,label,equation,explanation,inputs,outputs`; tensors insert `id,shape,axes,dtype,values,provenance,precision`. Storage is dense row-major; F=float64 precision8, I=int32 precision0; inherited attention allowed is bool precision8 (the old helper's actual metadata).

IV44 summary output order:
`promptTokens,newTokensConsumed,prefillWorkTokens,decodeWorkTokens,nextID,logicalResultTokenCount,newPosition,decodeExecuted,stoppedEOS,cacheUsed,cacheEntries,prefillScoreCells,decodeScoreCells,classCount,actualMerges,B,D,H,Dk,Dv,hiddenWidth,byteBound,prefillNextRow,prefillNextID,prefillNextProbability`, then ONLY non-EOS `decodeNextRow,decodeNextID,decodeNextProbability,prefixYMaxDiff,prefixLogitsMaxDiff,prefixPMaxDiff`, then `resultByteCount`, then tokenizer summaries prefixed `tokenizer_` in order `corpusBytes,byteCount,actualMerges,tokenCount,requestedMerges,corpusTokens,eos,byteBound,vocabularyItems,corpusEqual,equal`. Finally every step's outputs flattened in step order and within-step key order as `${step.id}_${key}`. No loss/gradient or absent-decode scalar is fabricated.

N is actual prompt length1..2, V=3+merges. Tokenize ONCE using actual deriveIV39 fixed corpus abab and eos0. Recover actual BPERules from RuleIDs/RuleLeft/RuleRight/Rule{ID}Bytes. Prefill calls forwardTiny directly, with absolute positions0..N-1. ResultIDs append exact externally chosen nextID. If EOS512: stoppedEOS1, newTokensConsumed0, decodeExecuted0, decodeWorkTokens0, no second neural call, no Decode tensor, no EOS input gather. The logical result still has N+1 IDs. Otherwise second forwardTiny receives exact ResultIDs at positions0..N, consumes one novel ID, recomputes N+1 rows. CacheUsed/cacheEntries are always0. Score-cell work N² and (N+1)² or0. NewPosition=N is the append slot; EOS does not process it. Final strict decodeBPEIDs uses the real learned rules and eos=stoppedEOS; it reconstructs actual bytes/text, with no retokenization or normalization.

Prior-row comparisons read actual saved Y, Logits and P from both calls. For each complete prior row and coordinate, compute finite subtraction, abs and running maximum. Inputs save both operands, outputs each difference/runningMax. Signed zeros compare equivalently. Raw future attention scores are not compared; neither are unrelated metadata. EOS has no comparisons or placeholder comparison tensors.

IV45 summary output order `nextID,nextProbability,classCount,logsumexp,nextRow,max,denominator,logS,rawLogitCount`, then all trace.outputs in step/key order. Stable arithmetic: max active logit; each shift=z-max, term=exp(shift); denominator from0 left-to-right; logS=ln(S); lse=max+logS; P=term/S. Winner starts0 and changes only on strict greater computed input logit. Exact ties use lowest COMPACT index. Public ID mapping follows afterward. No rounded/stored-P argmax. No targets/seed/sampling/training/gradient.

## Ordered IV44 steps (all retained)

Top-level sequence:
1. `setup`: inputs numeric26 in raw order then nextID; outputs utf16Units,byteBound,promptTokenBound.
2. Every actual IV39 prompt step prefixed `tokenizer_`, in original order, inputs/outputs unchanged.
3. `class_map`: inputs actualMerges,vocabularyItems; output classCount.
4. All real prefill forward steps prefixed `prefill_` (below).
5. `append`: inputs promptTokens,nextID; output logicalResultTokenCount.
6. `stop_decision`: inputs nextID,EOS,promptTokens; outputs stoppedEOS,decodeExecuted,newTokensConsumed,decodeWorkTokens,newPosition,cacheUsed,cacheEntries.
7. Non-EOS ONLY: all real decode forward steps `decode_`; then `compare_Y_t` for t ascending, `compare_Logits_t`, `compare_P_t`. Each comparison inputs t,before0,after0,...; outputs difference0,runningMax0,...,maxDifference. The max continues across rows within its tensor family, not across families.
8. Real reverse steps `result_expand_i` (one per non-EOS content ID), optional `result_strip_eos`, then `result_decode_i` (one per actual Unicode scalar).
9. `finish`: inputs promptTokens,nextID,stoppedEOS; outputs promptTokens,newTokensConsumed,prefillWorkTokens,decodeWorkTokens,resultByteCount.

IV39 inherited prompt steps, original order (corpus abab length4, target raw length L): setup; corpus_scalar_i; source_scalar_i; for each train rank r: train_count_r_position, train_compare_r_candidate, train_select_r, train_rule_r, train_replace_r_position; encode_replace_r_position in rank order; corpus_expand_i, corpus_decode_i; target_expand_i,target_decode_i; roundtrip. EOSoff produces no target_eos/strip. No train_stop occurs with this fixed corpus and at most2 merges. Zero merges has no train/encode replacement steps. All original int operands, expander payloads, strict decoder accumulators and helper bounds survive unchanged. Existing larger inner bounds24bytes/4merges are facts about the reused helper, not chapter limits6/2.

Each phase's forward order (p=phase prefix, t/feature/class loops ascending exactly as source):
- p_input_t: inputRow,x0,x1.
- p_ln1_t_statistics (sum,mean,centered0,centered1,square0,square1,squareSum,variance,variancePlusEpsilon,denominator); p_ln1_t_feature_d (normalized,scaled,value), d0,1, per t.
- p_heads_setup; p_heads_project_Q_0_t_0_f then K then V (product0,product1,value; f0,1).
- p_heads_reshape_Q (elements), p_heads_permute_Q_0_0_t_f(value), then same K then V.
- p_rope_Q_t then p_rope_K_t: frequency,angle,cos,sin,product0,product1,product2,product3,rotated0,rotated1.
- p_heads_score_0_0_i_j: product0,product1,raw,score for every i,j (including future cells).
- p_heads_row_0_0_i: max,denominator,shifted_j only for allowed j,term_j for all j,p_j for all j. Allowed booleans saved as numeric0/1 in step inputs; tensor has real bools.
- p_heads_head_mix_0_0_i_f: product_j all j, running_j all j, value; f0,1.
- p_heads_concat_0_t_0_f: value copied with source/destination offsets.
- p_heads_output_0_t_d: product0,product1,running0,running1,value.
- p_residual1_t_d: value.
- p_ln2_t_statistics/features exactly as LN1.
- p_ffn_hidden_0_t_m: product0,product1,sum,preactivation (m0..2); all hidden steps precede all p_ffn_relu_0_t_m(activation); then p_ffn_output_0_t_d(product0,product1,product2,running0,running1,running2,sum,value).
- p_residual2_t_d: value.
- For each t: p_readout_t_c(product0,product1,sum,logit) all c; p_class_t_max(max); p_class_t_exp_c(shifted,term) all c; p_class_t_normalize(running0..runningV-1,denominator,logS,lse); p_class_t_probability_c(probability) all c; p_class_t_argmax(nextRow,nextID,nextProbability).

Every original numerical step input is copied verbatim from forwardTiny/component/heads/FFN source, with all source indices, operands and real inactive setup metadata intact. The wrapper explicitly scopes inherited training-oriented prose as generic kernel context: it calls no target/loss/gradient. Phase tensor provenance states the actual full-prefix call and absolute positions before retaining inherited provenance. Trace labels identify Prefill/Decode.

## Ordered tensors and provenance

All original PromptBPE evidence is retained with `Tokenizer` prefix and provenance `Prompt BPE with EOS off. ` followed by the exact inherited provenance. Order:
- For Corpus then Source, six I vectors: CodePoints(Scalars), UTF16Offsets(Scalars), UTF16Widths(Scalars), ByteOffsets(Scalars), ByteWidths(Scalars), Bytes(Bytes).
- TrainInitialIDs(Tokens); for each training rank: TrainRrCandidateLeft/Right/Frequency(Candidates), TrainRrBefore/After(Tokens).
- CorpusIDs(Tokens), then nonempty RuleIDs/RuleLeft/RuleRight(Rules), then Rule{ID}Bytes(Bytes) by rank.
- EncodeInitialIDs(Tokens); each rank EncodeRrBefore/After(Tokens); TargetIDs(Tokens); CorpusDecodedBytes(Bytes); TargetDecodedBytes(Bytes).
All are I with shape [actual length]; no empty rule/candidate tensor is invented. This is18 tokenizer tensors at reset,37 at two merges. Shapes/axes/values/dtype/precision copied unchanged.

Each phase contains exactly57 tensors in this exact order, each ID prefixed Prefill or Decode (T=N or N+1):

| # | Original ID | Shape; axes; type | Provenance meaning (original full string retained) |
|---|---|---|---|
| 1 | AllClassIDs | [5]; ModelRow; I | Complete compact public map |
| 2 | ClassIDs | [V]; Class; I | Active prefix |
| 3 | E | [5,2]; ModelRow,D; F | All ten validated embeddings |
| 4 | U | [2,5]; D,ModelRow; F | All ten validated readout weights |
| 5 | Bias | [5]; ModelRow; F | All five validated biases |
| 6 | InputIDs | [T]; Position; I | Actual IDs consumed in this call |
| 7 | InputRows | [T]; Position; I | Actual compact embedding gathers |
| 8–9 | X,LN1 | [1,T,2]; B,T,D; F | Gathered embedding, feature-only population LN |
| 10 | ProjectionX | [1,T,2]; B,T,D; F | LN1 used as projection input |
| 11–13 | ProjectionWQ,ProjectionWK,ProjectionWV | [2,2]; D,QueryFeature / D,KeyFeature / D,ValueFeature; F | Identity Q/K/V, actual packed storage |
| 14–16 | ProjectionQConcat,ProjectionKConcat,ProjectionVConcat | [1,T,2]; B,T,QueryFeature / KeyFeature / ValueFeature; F | Actual unrotated projection products |
| 17–18 | ProjectionQSplit,ProjectionQHeads | [1,T,1,2] B,T,H,Dk; [1,1,T,2] B,H,T,Dk; F | Declared reshape/permutation |
| 19–20 | ProjectionKSplit,ProjectionKHeads | as Q; F | Same explicit storage conversions for K |
| 21–22 | ProjectionVSplit,ProjectionVHeads | same with Dv; F | Unrotated values |
| 23–24 | RotatedQHeads,RotatedKHeads | [1,1,T,2]; B,H,T,Dk; F | Actual absolute-position RoPE |
| 25–27 | RoPEAngles,RoPECos,RoPESin | [T]; Position; F | Actual angles, cosines and sines |
| 28–29 | Attentionraw,Attentionscores | [1,1,T,T]; B,H,Query,Key; F | Actual rotated dot products and /sqrt2 |
| 30 | Attentionallowed | [1,1,T,T]; B,H,Query,Key; bool precision8 | j<=i causal mask |
| 31–32 | Attentionlogits,Attentionprobabilities | [1,1,T,T]; B,H,Query,Key; F | Actual score+shift, allowed-key softmax with exact masked0 |
| 33 | AttentionOHeads | [1,1,T,2]; B,H,Query,Dv; F | Actual probability/value sums |
| 34 | AttentionC | [1,T,2]; B,T,JoinedValue; F | Explicit token-major join |
| 35 | AttentionWO | [2,2]; JoinedValue,D; F | Explicit identity output projection |
| 36 | AttentionOutput | [1,T,2]; B,T,D; F | Actual joined output |
| 37–38 | R1,LN2 | [1,T,2]; B,T,D; F | Same-shape first residual, feature-only LN |
| 39 | W1 | [2,3]; D,HiddenFeature; F | Fixed M3 FFN input weights |
| 40 | b1 | [3]; HiddenFeature; F | Fixed zero hidden biases |
| 41–42 | Z,Hidden | [1,T,3]; B,T,HiddenFeature; F | All actual preactivations and ReLU values |
| 43 | W2 | [3,2]; HiddenFeature,D; F | Actual fixed FFN output weights |
| 44 | b2 | [2]; D; F | Fixed zero output bias |
| 45 | F | [1,T,2]; B,T,D; F | Actual per-token FFN |
| 46 | Y | [1,T,2]; B,T,D; F | Actual second residual |
| 47 | Logits | [T,V]; Position,Class; F | Y times active U columns, then bias |
| 48 | Max | [T]; Position; F | Actual class maximum |
| 49–50 | Shifted,Terms | [T,V]; Position,Class; F | Saved shifts and exponentials |
| 51–53 | Denominator,LogS,LSE | [T]; Position; F | Left-to-right partition and stable log partition |
| 54 | P | [T,V]; Position,Class; F | Real active probabilities only |
| 55–56 | NextRows,NextIDs | [T]; Position; I | Actual computed-logit winner and public map |
| 57 | NextProbability | [T]; Position; F | Saved P at winner |

Root tensor order AFTER all tokenizer and Prefill tensors:
- Non-EOS: Decode57; PrefixYBefore/After/AbsDiff [N,2] PriorPosition,D F; PrefixLogitsBefore/After/AbsDiff [N,V] PriorPosition,Class F; PrefixPBefore/After/AbsDiff same; DecodePositions [N+1] Position I.
- Always final PromptIDs [N] PromptPosition I; ResultIDs [N+1] LogicalPosition I; PrefillPositions [N] Position I; ResultBytes [actual bytes] Bytes I.
Comparison provenance identifies actual saved prefill rows, first N saved extended rows and actual abs subtraction. Position provenance identifies actual processed absolute positions. ResultIDs provenance says stopping EOS is logical control only. ResultBytes provenance says strict actual expansion. No cache tensor or absent-decode tensor exists.

IV44 texts insertion order `input,decoded,nextIDSource,stopPolicy,cachePolicy,modelVocabulary`, then every real tokenizer text prefixed tokenizer_ in original order `corpus,input,corpusDecoded,decoded,corpusLabels,corpusExpansions,targetLabels,targetExpansions,ruleLabels,ruleExpansions,trainingStop`. Arrays/strings are copied, not regenerated from guessed labels. ModelVocabulary has all five explicit active-merge conditions. NextIDSource explicitly external, StopPolicy no second EOS call, CachePolicy uncached full prefix. Root decoded comes from strict reverse decoding of ResultIDs, tokenizer_decoded from the original prompt.

IV45 steps: setup; choice_max; choice_exp_c all c; choice_normalize; choice_probability_c all c; choice_argmax; finish. Setup inputs V,z0..4 outputs classCount,rawLogitCount; max inputs z0..V-1 output max; exp inputs c,logit,max outputs shifted,term; normalize inputs term0..V-1,max outputs running0..V-1,denominator,logS,lse; probability inputs c,term,denominator output probability; argmax inputs z0..V-1 outputs nextRow,nextID,nextProbability; finish input nextRow outputs nextID,nextProbability. Helper prefix replaces `choice` literally when supplied. It never adds setup/finish itself.

IV45 tensors exactly12, order: RawZ [5] ModelRow F (all validated raw metadata), ClassIDs [V] Class I, Z [V] Class F (actual computed inputs), Shifted [V] Class F, Terms [V] Class F, Denominator [1] Scalar F, LogS [1] Scalar F, LSE [1] Scalar F, P [V] Class F, NextRow [1] Decision I, NextID [1] Decision I, NextProbability [1] Decision F. Exact provenance strings live in choice.ts/iv45.ts and are the serialization source. No inactive P/terms, invented text or rounded arithmetic.

## Manual count proof and mathematical anchors

Forward F(T,V)=T²+43T+3TV+4: gather T; both LNs6T; projection6T; head permutations6T; RoPE2T; attention rowsT; mixing2T; join2T; output2T; residuals4T; FFN8T; class distribution3TV+3T; score T²; heads setup1+three reshapes3. Thus default F(2,3)=112 and F(3,3)=169; max F(2,5)=124,F(3,5)=187. Every forward has57 tensor records.

IMPORTANT count correction: default EOS-off IV39 prompt contributes TWENTY, not16 steps: setup1 + corpus UTF8 encode4 + source UTF8 encode2 + corpus ID expansions4 + corpus strict scalar decoding4 + target ID expansions2 + target strict scalar decoding2 + roundtrip1 =20. Corpus expansion and scalar decoding are distinct real saved steps. Default reverse adds result expansions3 + scalar decoding3=6. Prior comparisons3 families*2 rows=6. Outer setup,class_map,append,stop_decision,finish=5. Default global20+112+169+6+6+5=318 steps. Default tensor count18+57+57+9+1+4=146. These are source counts, not observed execution.

EOS default nextID512: prompt20 + prefill112 + reverse (expand2+strip1+decode2)=5 + outer5 =142 steps; tensors18+57+4=79. No decode/comparison region exists. Logical IDs[97,98,512], reconstructed ab. Default non-EOS IDs[97,98,97], decoded aba; first four outputs2,1,2,3. EOS first four2,0,2,0.

Conservative bound: PromptBPE<=55 steps (setup1, encoding<=10, fixed two-round training<=14, encoding passes<=12, corpus expand/decode<=8, prompt expand/decode<=8, roundtrip1 gives<=54, hence55 safely). Last prompt expand<=2 and target decode<=6 because accepted N<=2 and L<=6. Final result IDs<=3 and bytes<=10 => strict reverse<=13. Prior comparisons<=6; outer5; full total<=55+124+187+13+6+5=390<416<512. No evidence is cropped. Tensor count at two merges is37 tokenizer tensors; total with both calls <=37+114+9+1+4=165.

Default mathematical anchor: let alpha=1/sqrt5, g=2alpha²/sqrt2. The prefill final row equals IV43's real default row1 and predicts b98. Appended a uses absolute position2: relative scaled scores [g cos2,-g cos1,g]; shifted terms [exp(g(cos2-1)),exp(-g(cos1+1)),1], normalized left-to-right. Values (alpha,-alpha),(-alpha,alpha),(alpha,-alpha) produce a=alpha*(p0-p1+p2)=alpha*(1-2p1)>0. R1=(1+a,-a), delta=.5+a, rho=delta/sqrt(delta²+1), LN2=(rho,-rho), FFN=(rho,0), Y=(1+a+rho,-a), highest class a97. These ideal-real identities explain the saved operation chain; source preserves the kernel's explicit products/order rather than simplifying its numerical arithmetic. No invented decimal values.

Transfer: text ab, merges2 gives actual PromptIDs[256]. Appending256 yields ResultIDs[256,256], decoded abab; independently retokenizing abab would give[257], but this computation never does so. Constant embeddings(.5,.5) produce zero normalized branches and Y(.5,.5) in both rows; V5 logits(.5,.5,0,0,0). All E zero and all biases zero give actual Y/logits zero and class-uniform P; raw unused parameters still validate.

IV45 default e=exp1, Z=e+2 gives P(e,1,1)/Z, a97, LSE=lnZ. V5 all-zero logits gives1/5 each and a97 by compact tie. V5 z2=z3=1 others0 gives EOS512 (compact2), even though public256 is numerically smaller. Raw [0,Number.MIN_VALUE,0] gives b98 despite stored probabilities rounding to thirds. Raw [-40,40,-40] retains small positive tail probabilities. Translation invariance has finite-precision caveats; no probability rounding feeds selection. Argmax/ID/V are not differentiated.

## UI and exercise inventory

Owner adopted the full core inventory and relayed it for B/D binding before final UI. Owner subsequently read both views, controls and all ten actual questions; independent D review remains required. No shared change is requested. Existing p09 TextLessonLab and generic numeric LessonLab already provide controls, trace, full precision, feedback and native semantics. All runtime/browser validation remains deferred.

## Final actual UI inventory (owner source-reviewed)

The ten A-owned files now exist: model/inference.ts, model/choice.ts, model/iv44.ts, model/iv45.ts, IV44Lab.tsx, IV45Lab.tsx, PrefillView.tsx, ChoiceView.tsx, a_controls.ts, and this note, all under the assigned p11 source/documentation paths. No shared/kernel/renderer/old chapter modification is requested. B/D serialization and C teaching bind the adopted core schema; independent integration and registration remain owner work.

`inferenceControls` reuses old tinyControls in their original order (merges, all25 E/U/Bias), then nextID LAST in validation order. The five exact nextID choice labels:
- 97: `a — ID97; active with every merge budget`
- 98: `b — ID98; active with every merge budget`
- 512: `EOS — ID512; always active; logical stop, no second forward call`
- 256: `ab — ID256; inactive at merges0, requires merges1 or2`
- 257: `abab — ID257; inactive at merges0/1, requires merges2`

Shared rendering places ungrouped controls (merges,nextID) before expandable groups E/U/Bias, while validation still checks all old numeric slots before nextID. A native selected inactive piece produces the actual model error rather than silently changing the ID or merges. Prompt textarea byteBound6, explicit empty UNAVAILABLE/raw a/b/help text, custom inference intro. TextLessonLab supplies starting-input evidence, complete first-four summary, saved trace, full numeric/text/tensor inspector and grading. Labels and bounds are actual controls, not decorative values.

`choiceControls` order V,z0,z1,z2,z3,z4. V choices3/4/5 identify exact active prefix. Each raw z is [-40,40], labels identify public ID and learned-slot activation condition. Numeric LessonLab supplies trace, first-four summary, full precision and grading; no text field. Both labs export `exercisesIV44` / `exercisesIV45` for deferred source tests. The latter returns [] for an unavailable record; it does not create unavailable exercises.

PrefillView indexes existing tensors/steps only. No NN/BPE/normalization/softmax/argmax is reimplemented in JSX. Phase/query/key/class selectors choose actual saved call/rows; all row-major offset arithmetic is storage indexing. It displays actual prompt/result IDs, strict reconstructed text/bytes, externally chosen ID versus real model predictions, counted work/cache metadata, consumed IDs/gathers/positions, both features at each residual/LN/FFN stage, Q/K actual rotations, causal scores/masks/P/unrotated values, all3 hidden coordinates, active readout/class partition, complete actual prior-row comparisons, all tokenizer/reverse operations and full inherited tensor evidence. Selected trace operation marks matching visible operation rows only, without pretending to drive the independent selectors. EOS has only Prefill as a phase option, no Decode subtree and no comparison region; its stop paragraph explicitly states that absent work was not computed. Native labels/selects, semantic captions/headers, keyboard-focusable scroll regions and live inspection status are authored, not browser-verified.

ChoiceView reads saved RawZ/Z/Shifted/Terms/P and steps. It displays all five raw rows while marking inactive slots as `Not computed` / `No probability`, selected active class only, actual full denominator running terms, logS/LSE and the saved computed-logit winner. It does not round/recompute/select a second distribution. Owner wording correction is in actual source: `No epsilon, clipping or display rounding is fed back into P; binary64 arithmetic still rounds.` MIN_VALUE, positive tails, compact-vs-public-ID tie ordering and floating translation caveats remain explicit.

UI state behavior: phase/position/key/class inspection use independent useState and persist while their projection stays mounted. Each render clamps indices to actual current dimensions; if a formerly selected Decode is absent, it falls back to Prefill without fabricating data. A later non-EOS result can restore the stored Decode preference. Reset restores raw lesson inputs/cursor/grades, not necessarily these independent preferences. Raw invalid/unavailable results suppress/unmount the projection and exercises; remount resets its local preferences. View selections preserve answers. Raw edits (including invalid drafts), reset and trace seek clear grades. Numeric LessonLab can retain its internal cursor while a draft is invalid, but hides the derived projection; a valid edit resets cursor0. Neither lab uses a timer or claims real cache latency.

## Actual selectors for deferred E/browser source

Root `[data-lesson="IV-44"]` / `[data-lesson="IV-45"]`. Input/choice IDs `#IV-44-text`, `#IV-44-merges`, `#IV-44-nextID`, `#IV-44-e00` through actual E/U/Bias keys; numeric `#IV-45-V`, `#IV-45-z0`..`#IV-45-z4`. Controls have matching name=key. Both roots have button `Reset example`, trace select `#IV-44-trace` / `#IV-45-trace`, buttons `Previous step` / `Next step`, unavailable role=alert, live selected trace narration, outputs `[data-output="summaryKey"]` for FIRST FOUR only. IV44 first-four promptTokens,newTokensConsumed,prefillWorkTokens,decodeWorkTokens; IV45 nextID,nextProbability,classCount,logsumexp. Other scalars are in projection/inspector, not promised as data-output.

IV44 view controls `#IV-44-phase` (values Prefill, Decode only if executed), `#IV-44-position`, `#IV-44-key`, `#IV-44-class` (numeric compact/position values). View region aria-label `IV-44 actual prefill and single-token decode`; phase subtree `[data-prefill-phase="Prefill"]` or Decode; rows `[data-prefill-position="t"]`, `[data-prefill-stage="X|LN1|AttentionOutput|R1|LN2|F|Y"]`, `[data-prefill-key="j"]`, `[data-prefill-class="c"]`. Matching selected row uses aria-current=true. Evidence `[data-prefill-prompt-ids]`, `[data-prefill-result-ids]`, `[data-prefill-decoded]`, `[data-prefill-selected-step="actualID"]`. EOS stop `[data-prefill-eos-stop="true"]`; comparison section `[data-prefill-comparison="true"]` only non-EOS. No separate Decode-P data hook is promised; actual saved tensor headings identify full tensors.

IV45 view select `#IV-45-class`; region aria-label `IV-45 actual direct logits and greedy decision`; `[data-choice-winner]`; `[data-choice-class="0"]`..`"4"` raw table rows; selected active row aria-current=true; `[data-choice-selected-step="actualID"]`. Saved operation rows in BOTH views `[data-step="actualID"]` only when included in current inspection; matching selected trace row aria-current=true.

Exercises: IV44 fieldsets `[data-question="questionID"]` supplied by TextLessonLab; generic numeric LessonLab has NO data-question attribute, so IV45 uses its fieldset/legend or radio name. For BOTH, radios are root-scoped `input[name="IV-44-questionID"]` / `input[name="IV-45-questionID"]`; nth(0/1/2) follows actual option order. No unique radio ID/value attribute is promised. Feedback is fieldset role=status text beginning `Correct. ` or `Try again. ` followed by full explanatory feedback. View status paragraphs are separate and must not be confused with grading feedback.

## Complete actual exercise inventory

All interpolation names below are literal source expressions from `o=result.outputs`, `winnerExp` or `values`. They are not invented measured defaults. All three options preserve source order; answers are ZERO-BASED. Feedback is fully authored in the two Lab sources and explains the mechanism after either correct or incorrect answers.

IV44 answers [0,2,1,0,1]:

1. ID `prefill-meaning`; answer0. Prompt: `What does prefill mean in this walkthrough?`
   - 0 `Process every token of the original prompt before considering the externally supplied continuation ID`
   - 1 `Train the model on the prompt until its loss becomes zero`
   - 2 `Create a K/V cache and skip the original prompt computation`
   Feedback uses actual promptTokens and names embedding/causal attention/final features/logits/P, fixed parameters, zero cache and no training. Supplied continuation belongs to the later append decision.

2. ID `live-novel-versus-work`; answer2. Prompt: `The current record has promptTokens=${o.promptTokens}, nextID=${o.nextID}, stoppedEOS=${o.stoppedEOS}. Which novel-input count and total token-row work agree with the saved calls?`
   - EOS option0 `One novel input enters a second forward call, because the logical result gained one ID`
   - EOS option1 `Prefill and decode both process ${o.promptTokens} rows; EOS must have a zero-filled decoder result`
   - EOS option2 `newTokensConsumed=${o.newTokensConsumed}, prefillWorkTokens=${o.prefillWorkTokens}, decodeWorkTokens=${o.decodeWorkTokens}: EOS stops without a second call`
   - Non-EOS option0 `Every recomputed row is a novel token, so newTokensConsumed equals the complete extended context length`
   - Non-EOS option1 `A single novel ID means only one token row is computed in the second call, because an invisible cache is used`
   - Non-EOS option2 `newTokensConsumed=${o.newTokensConsumed}, prefillWorkTokens=${o.prefillWorkTokens}, decodeWorkTokens=${o.decodeWorkTokens}: one new ID, full extended-prefix recomputation`
   Feedback EOS distinguishes logicalResultTokenCount from actual work and states no Decode tensor/probability/EOS gather to zero-fill; non-EOS explains retaining N IDs, appending1, recomputing N+1, reset work2/3 and no measured latency claim. To expose EOS branch change nextID512; default exposes non-EOS.

3. ID `live-position-and-score-cells`; answer1. EOS prompt: `Current prompt length N=${o.promptTokens}; prefillScoreCells=${o.prefillScoreCells}, decodeScoreCells=${o.decodeScoreCells}. What positions and work are actually present on EOS?`
   Non-EOS prompt: `Current prompt length N=${o.promptTokens}; appended slot newPosition=${o.newPosition}. Which absolute positions and score-cell counts match the saved forward calls?`
   - EOS option0 `EOS gets a fresh position0 and a one-cell attention call`
   - EOS option1 `Only prefill positions0..${o.promptTokens - 1} are processed, with ${o.prefillScoreCells} score cells; no decode positions or score cells are computed`
   - EOS option2 `The final marker must be processed at position N and its decode tensors hidden afterward`
   - Non-EOS option0 `The appended token resets to position0; the previous prompt is discarded`
   - Non-EOS option1 `Prefill positions0..${o.promptTokens - 1}; decode positions0..${o.newPosition}; prefill score cells=${o.prefillScoreCells}, decode score cells=${o.decodeScoreCells}`
   - Non-EOS option2 `Every token uses position0 because causal masking alone supplies absolute positions`
   Feedback EOS explains N² and the unprocessed logical append slot N, absent DecodePositions; non-EOS explains preserved absolute positions and N²/(N+1)² raw score work, including actual future raw cells whose P is masked0. Change nextID512 for EOS; merges1/textab gives N1, default N2.

4. ID `external-choice-and-causality`; answer0. Prompt: `The prefill last-row model prediction is public ID${o.prefillNextID}; your supplied nextID is ${o.nextID}. ` followed by EOS `Which statement respects this stopped result?` or non-EOS `Which statement respects the actual saved prefix comparisons?`
   - EOS option0 `The supplied EOS is an external stop decision; the prefill prediction remains real, and no decode prediction or comparison exists`
   - Non-EOS option0 `The supplied ID is external; actual prior-row Y/logit/P comparisons are computed from the two saved calls, with maxima ${o.prefixYMaxDiff}, ${o.prefixLogitsMaxDiff}, ${o.prefixPMaxDiff}`
   - Both option1 `The lab must replace your nextID with the prefill argmax so the append counts are meaningful`
   - Both option2 `The entire saved result, including future raw score cells and changed metadata, must be identical after any continuation`
   Feedback EOS says external stop need not equal model argmax, no invented comparison; non-EOS specifies fixed IDs/positions/parameters, actual compared operands, no forced zeros and no whole-record/raw-future-score invariant. Branch is actual stoppedEOS; no absent-decode value is interpolated on EOS.

5. ID `fixed-token-boundary-transfer`; answer1. Prompt: `Set text=ab, merges=2 and nextID=256 (ab). The actual prompt encodes as [256]. What logical result and reconstructed text should this lab retain?`
   - 0 `[257], decoded abab, because appending characters must rerun BPE across the boundary`
   - 1 `[256,256], decoded abab, because append preserves IDs and reverse decoding uses the actual learned rules`
   - 2 `[256,512], decoded ab, because every appended learned piece is secretly converted to EOS`
   Feedback names actual learned256=ab/257=abab, retains [256,256], strict actual expansion, separate hypothetical fresh tokenization[257], different retained positions/work. This is a transfer question with fixed stated edits, not a fabricated claim about every current state.

IV45 answers [1,2,0,2,1]:

1. ID `logit-probability-greedy`; answer1. Prompt: `Which statement distinguishes a logit, a softmax probability and greedy selection?`
   - 0 `A logit is already a probability, so normalize only its printed digits and sample randomly`
   - 1 `A logit is a score; stable softmax normalizes active scores into probabilities; greedy chooses the highest computed input logit`
   - 2 `Greedy training changes the logits until one stored probability becomes exactly1`
   Feedback explains real input scores, saved max/exp/normalization, computed-logit/compact tie choice, no sampling/training/seed/format feedback.

2. ID `live-active-storage-shapes`; answer2. Prompt: `V=${o.classCount} active classes are selected from five validated raw logits. Which shapes describe this actual record?`
   - 0 `RawZ[513] and P[513], because the EOS label is public ID512`
   - 1 `RawZ[5] and P[5] with made-up zero probabilities in every inactive slot`
   - 2 `RawZ[5], ClassIDs[${o.classCount}], Z[${o.classCount}] and P[${o.classCount}]; inactive logits remain raw metadata only`
   Feedback gives exact compact order, current V, all five raw validations and no allocated public-ID offsets or inactive P. V3,4,5 give actual live shape branches through interpolation.

3. ID `live-stable-normalization`; answer0. WinnerExp is ACTUAL saved `choice_exp_${o.nextRow}`. Prompt: `The saved winning-class exponentiation uses logit=${winnerExp.inputs.logit}, max=${winnerExp.inputs.max}, shifted=${winnerExp.outputs.shifted}, term=${winnerExp.outputs.term}. Which denominator and probability mechanism match this record?`
   - 0 `Sum all active shifted terms left to right to S=${o.denominator}, then divide the saved winning term by S to obtain ${o.nextProbability}; LSE=max+logS=${o.logsumexp}`
   - 1 `Exponentiate the raw logit, round its displayed probability, then add an epsilon to the denominator`
   - 2 `Divide the winning logit by the number of active classes; exponentials and the other logits are unnecessary`
   Feedback identifies actual normalize running sums, S/logS/P/LSE, all active classes, no display rounding as arithmetic input while binary64 itself rounds. No recomputed math in question generation.

4. ID `live-logit-tie-rule`; answer2. Prompt starts `Current active computed logits are ${JSON.stringify(values('Z'))}. `, then tied `At least two classes share the highest computed logit.` or unique `There is one highest computed input logit.`, then ` Which greedy decision and tie rule agree with the saved result?`
   - 0 `Sort ties by ascending public ID, so ID256 must beat ID512 whenever their logits tie`
   - 1 `Choose the first probability whose printed decimal equals the largest printed decimal, regardless of distinct logits`
   - 2 `Choose compact row${o.nextRow}, public ID${o.nextID}, by the computed logits; exact logit ties retain the smallest compact index`
   Feedback uses actual selected row/ID/P. Tied branch says strict-greater scan retains the first maximum; unique branch says larger computed logit wins even when stored/printed P appears tied. Both explain V5 z2=z3=1 =>EOS512 beforeab256, and distinguish future filter sorting. Branch detects equality of another already-saved Z entry with the already-saved max; it does not compute a new distribution/argmax. Reset unique; V3/allZ0 tied; V5 z2=z3=1 demonstrates public-ID counterexample.

5. ID `minimum-positive-logit-transfer`; answer1. Prompt: `At V3 set z0=0, z1=5e-324 (Number.MIN_VALUE) and z2=0. Stored softmax probabilities can all round to1/3. Which ID must greedy choose?`
   - 0 `a97, because the stored probabilities look tied and compact0 comes first`
   - 1 `b98, because its actual positive computed input logit is greater than the two exact zeros`
   - 2 `EOS512, because any subnormal input is converted into a stop marker`
   Feedback explains positive MIN_VALUE>0, possible equal rounded binary64 thirds, saved input-logit decision row1/ID98, and rejects clipping/zero replacement/P argmax/EOS conversion. This fixed transfer exercise is separate from the actual live input state.

## Bounded final NO-WRITE handoff

A has stopped writes after completing all ten assigned files. Zero nested agents, zero app-thread messages, zero Git mutations. `send_input` could not route using symbolic parent (no concrete parent agent ID was supplied); this file and the final response are the handoff, with no app workaround. Owner must close this author before assigning its slot/ownership to a fresh agent.

Actual source findings resolved: (1) prompt helper independently enforces text-type -> finite/integer merges0..2 -> Unicode/byte/alphabet/context order; (2) direct distribution rejects exotic array prototypes and invalid/coercive prefixes; (3) IV39's separate corpus expansion4 plus scalar decode4 establish20 default tokenizer steps, yielding318/146 global default and142/79 EOS; (4) binary64 wording distinguishes arithmetic rounding from display feedback. No old read-only kernel blocked the assignment, and no old core was edited.

Owner has source-read/adopted the ordered core and ten questions; independent D final whole-record/math/answer review, B matching, C final teaching bindings, fresh E browser-test SOURCE, shared registration and integration remain pending owner coordination. No anticipated core schema changes are requested. IV45 manual steps2V+5 =11 default/15 max, tensors12. IV44 conservative steps390 and tensors165 maximum; all are hand-counted source bounds, never executed measurements.

ALL execution checks UNRUN: V0–V6, tests/discovery/imports, Python/NumPy/oracles/fixture generators/numerical scratch, TypeScript/typecheck/build/install/server, browser/Playwright/screenshots/accessibility/offline scans, benchmarks/training. UI behavior, renderer compatibility, numerical parity and full independent correctness remain unvalidated. No passed/runtime-validated/frozen/release-ready claim is made.

SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED.
