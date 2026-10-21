# A — p10a numerical and lab source handoff

Baseline `99694f917fc5c8fa32b125c5e4f87d50f9c4c5b4`. Signed A scope only. Core authored and manually source-reviewed before final UI; runtime validation deferred. D's independent first derivations were read before the first production source write. This is the complete actual core inventory for lead adoption and B/D relay, not evidence of runtime parity. The lead's later logit-argmax clarification is included. No shared change is requested.

## Ownership, order and validation

Owned implementation: `src/parts/p10/model/{language,iv40,iv41,iv42}.ts`, `src/parts/p10/{IV40Lab,IV41Lab,IV42Lab,LanguageView}.tsx`, `src/parts/p10/controls.ts`, this note. No MDX, Python, oracle, fixture, test, manifest, protected-reference, earlier-Part, shared or Books I–III writes. B/D own canonical/authority/assurance sources; owner must fully read/adopt this inventory and relay it before their final record matching. UI creation follows this checkpoint.

Raw state key order (defaults are actual numbers):

- Shared parameter suffix: `e00=1,e01=0,e10=0,e11=1,u00=1,u01=0,u02=0,u10=0,u11=1,u12=0,b0=0,b1=0,b2=0`.
- IV40: `T=3,x0=97,x1=98,x2=97`, then shared suffix (17 fields).
- IV41: `s0=97,s1=98,s2=512,s3=768,m0=1,m1=1,m2=1`, then shared suffix (20 fields).
- IV42: `z00=1,z01=0,z02=0,z10=0,z11=1,z12=0,z20=0,z21=0,z22=1,y0=97,y1=98,y2=512,m0=1,m1=1,m2=1` (15 fields).

`languageState(state,defaults,stage)` rejects stages other than40/41/42 at runtime, nonplain objects, arrays, missing/extra/symbol/inherited fields, and any accessor before reading any field value. Plain null-prototype records from snapshot are supported. All own data values are actual finite numbers; no coercion. All raw slots/13 parameters are checked, including inactive ones. E/U bounds ±2, bias ±4, direct logits ±40, T integer1..3; x choices97/98; s choices97/98/512/768; y choices97/98/512; masks numeric0/1. IV41 additionally requires first token a/b, contiguous PAD tail, optional unique EOS last among nonPAD. Structural errors are INVALID_INPUT; bad types/nonfinite are NONFINITE. No valid targets yields whole-result UNAVAILABLE, no outputs/steps/tensors. No partial result or invented mean/PPL.

Root insertion order is exactly `status,outputs,steps,tensors` for defined results; `status,code,reason` for unavailable. Every StepRecord inserts `id,label,equation,explanation,inputs,outputs`; no step has state. TensorRecord order from existing tensor is `id,shape,axes,dtype,values,provenance,precision`. `languageResult` calls existing traceFrom/snapshot; detached frozen dense row-major arrays, no exposed mutable state. Float64 precision8 unless listed int32 precision0. Empty transition tensors are omitted, never padded.

Summary outputs, in order, before every step output flattened as `${step.id}_${key}` in step/output insertion order:

- IV40 `contextLength,nextID,nextProbability,conditionalNLL,likelihood,receptiveField`.
- IV41 and IV42 `validCount,lossSum,meanNLL,perplexity`.

No second output aliases or updating-lesson state. Max source step counts: IV40 45, IV41 50, IV42 47; all under existing512. These counts are manual inventory, not executed measurements.

## Actual helper API and arithmetic

`CLASS_IDS=[97,98,512]`, `CONTENT_IDS=[97,98]`, `PAD=768`, `PARAMETER_DEFAULTS`; `classRow(id)`, `contentRow(id)` reject unknown namespaces. E has exactly TWO content rows[2,2]. EOS has class2 but no input embedding; PAD has neither. `intTensor(id,shape,axes,values,provenance)` uses existing tensor validation, int32 range/integer check and precision0. `classTensors()`, `parameterTensors(s)`, `distributionTensors(rows,axis)`, `targetTensors(losses,axis)` produce the ordered records below. Empty row lists return no tensors.

`distribution(logits,prefix,trace)` requires an actual length3 array before .length and uses existing stableSoftmax (dense finite check). Its return order is `logits,max,shifted,terms,denominator,logS,lse,probabilities,nextRow,nextID,nextProbability`. Max shift is z-m; exp terms and denominator come from shared stableSoftmax, denominator accumulates from0 left to right, logS=ln(S), LSE=m+logS. Argmax compares actual COMPUTED LOGITS with strict `>` from class0, exact logit ties lowest class. Selected probability is the actual stored P even if rounded P values appear tied. Thus literal logits[0,Number.MIN_VALUE,0] select b, not a.

`affineDistribution(s,t,publicID,prefix,trace)` returns that distribution followed by `inputRow,h`. First it gathers the observed a/b row, computes both h0*u0 and h1*u1 independently, adds products, then adds bias for every class. No target is passed to this helper. `targetLoss(row,targetID,weight,prefix,trace)` separately checks numeric weight0/1, gathers target only after distribution, computes gap=m-z_y, nll=gap+logS, contribution=weight*nll. Return order `targetID,targetRow,targetLogit,probability,gap,nll,weight,contribution`. It never takes log(P) or subtracts rounded LSE and z_y.

`reduceLoss(losses,trace)` accumulates actual computed rows in order, count+=weight and lossSum+=contribution; count0 throws UNAVAILABLE before division. Return order `validCount,lossSum,meanNLL,perplexity`, mean=lossSum/count, PPL=exp(mean). `languageTrace` reexports existing componentTrace; all finite step operands/results checked there. `languageResult(summary,trace,tensors)` and `languageUnavailable(error)` return immutable snapshots. Exported types: DefinedLanguageResult, Distribution, AffineDistribution, TargetLoss. Chapter exports DEFAULT_IV40/41/42 and deriveIV40/41/42.

Bounds: affine |z|≤12, NLL≤24+ln3; IV42 |z|≤40, NLL≤80+ln3. All declared-domain PPL values are finite. At extreme logit separation a tiny target NLL can round to zero because S rounds to1; off-target probabilities stay nonzero within this domain. Arbitrary floating shifts need not preserve representable differences. These are precision limits, not clipping. Analytic gradient is not independent validation.

## Complete ordered steps: keys and conditional presence

Each list names actual own input/output keys in insertion order. Prefix is `row_t`, t ascending. Class loops c=0,1,2. Numeric constants and selected indices are actual finite numbers. Narrative strings are maintained directly in source; adapters must preserve source numerical/metadata order rather than reinterpret them.

Common affine sequence (IV40, computed IV41):

| ID | Inputs | Outputs |
| --- | --- | --- |
| row_t_input | t,publicID | inputRow,receptiveStart,receptiveEnd,h0,h1 |
| row_t_affine_c (each c) | c,h0,h1,u0,u1,bias | product0,product1,sum,logit |

Common distribution sequence (after affine, or IV42 direct logits):

| ID | Inputs | Outputs |
| --- | --- | --- |
| row_t_max | z0,z1,z2 | max |
| row_t_exp_c (each c) | c,logit,max | shifted,term |
| row_t_normalize | term0,term1,term2,max | denominator,logS,lse |
| row_t_probability_c (each c) | c,term,denominator | probability |
| row_t_argmax | z0,z1,z2 | nextRow,nextID,nextProbability |
| row_t_target (when observed nonPAD target exists) | targetID,targetRow,targetLogit,max,logS,probability,weight | gap,nll,contribution |

IV40 actual total order: setup; for each t affine+distribution, then target and transition_t only if t<T-1; conditional. Target lookup occurs after that row's logits/probabilities; future token edits cannot alter those logits. Final distribution has no observed target, so no final-row NLL is fabricated.

| ID | Inputs | Outputs |
| --- | --- | --- |
| setup | complete IV40 s in raw order | contextLength,transitionCount,receptiveField |
| transition_t | t,previousLikelihood,probability,previousNLL,nll | likelihood,conditionalNLL |
| conditional | transitionCount | likelihood,conditionalNLL |

IV41 actual total order: setup; for each physical t0..2, affine+distribution+target IF target is nonPAD, then row_t_alignment; after all physical rows, reduce_k for each compact computed row k; reduction. Only structural PAD sentinel is examined to decide whether to compute a row; target class/loss never enters the affine. A PAD row has only alignment; NO fake probability or NLL. Manually masked nonPAD rows have all real computations before weight0 reduction.

| ID | Inputs | Outputs |
| --- | --- | --- |
| setup | complete IV41 s in raw order | physicalSlots,physicalRows,classCount,receptiveField |
| row_t_alignment | t,inputID,targetID,requestedMask | targetRow,isPadding,computed,effectiveMask |
| reduce_k | k,weight,nll,previousCount,previousLossSum | validCount,contribution,lossSum |
| reduction | validCount,lossSum | meanNLL,perplexity |

IV42 actual total order: setup; for each t0..2 row_t_logits+distribution+target; reduce_0/1/2; reduction; gradient_t_c in row-major t,c order.

| ID | Inputs | Outputs |
| --- | --- | --- |
| setup | complete IV42 s in raw order | rowCount,classCount |
| row_t_logits | t,z0,z1,z2 | z0,z1,z2 |
| reduce_k/reduction | same keys as IV41 | same keys as IV41 |
| gradient_t_c | t,c,weight,validCount,probability,targetRow | indicator,factor,difference,gradient |

indicator=1(c==targetRow), factor=weight/count, difference=P-indicator, gradient=factor*difference; weight0 explicitly returns positive numeric0, never a rounded nonzero or signed-zero accident. No gradients are computed when the complete result is unavailable.

## Complete ordered tensor inventory and exact provenance

Common ClassIDs record first in every chapter; parameter records follow only in IV40/41. Dtype is F=float64 precision8 or I=int32 precision0. Exact provenance text is quoted below. N is number of computed rows; axis A is Position/ComputedRow/Row as specified per chapter.

| ID | Shape; axes; dtype | Exact provenance |
| --- | --- | --- |
| ClassIDs | [3]; Class; I | Compact prediction class c=0,1,2 maps to public ID a=97,b=98,EOS=512; PAD is excluded. |
| EmbeddingIDs | [2]; Content; I | Embedding row r=0,1 maps only to a=97,b=98; EOS is never an active input. |
| E | [2,2]; Content,Feature; F | All four editable content embedding entries; no EOS or PAD row. |
| U | [2,3]; Feature,Class; F | All six editable output weights; feature-last h[2] times U[2,3]. |
| Bias | [3]; Class; F | All three editable output biases, added after the two-product sum. |

Common distribution block, in this exact order:

| ID | Shape; axes; dtype | Exact provenance |
| --- | --- | --- |
| Logits | [N,3]; A,Class; F | Actual pre-softmax logits in compact a,b,EOS class order. |
| Shifted | [N,3]; A,Class; F | Each saved logit minus that row's maximum. |
| Terms | [N,3]; A,Class; F | exp(Shifted), from the shared stableSoftmax; no masked classes. |
| Max | [N]; A; F | Maximum of the three logits for each computed row. |
| Denominator | [N]; A; F | Left-to-right sum from zero of the three shifted exponential terms. |
| LogS | [N]; A; F | Natural log of the shifted exponential denominator. |
| LSE | [N]; A; F | Saved max+LogS; not subtracted from a target logit to compute NLL. |
| P | [N,3]; A,Class; F | Terms/Denominator, actual binary64 probabilities before display rounding. |
| NextRows | [N]; A; I | Argmax computed logit; exact logit ties choose the lowest row a,b,EOS. |
| NextIDs | [N]; A; I | Public prediction IDs mapped from NextRows; these are not teacher-forced inputs. |

Common target block, in exact order, N=targeted rows and A=Transition/ComputedRow/Row:

| ID | Shape; axes; dtype | Exact provenance |
| --- | --- | --- |
| TargetLogits | [N]; A; F | Actual logit gathered at the compact target class, after the causal prediction. |
| TargetProbability | [N]; A; F | Actual saved probability gathered for a non-PAD target; never used as a rounded NLL input. |
| NLL | [N]; A; F | Factored (max-targetLogit)+LogS in natural-log units, including manually masked computed rows. |
| Weights | [N]; A; I | Effective numeric 0/1 weights of computed target rows only. |
| Contributions | [N]; A; F | Weight*NLL; manual mask zero is a real weighted zero, not an uncomputed PAD loss. |

IV40 exact tensor order: ClassIDs,EmbeddingIDs,E,U,Bias, then five rows below, then common distribution block with N=T/A=Position, then TargetPositions/TargetIDs/TargetRows below and common target block with N=T-1/A=Transition only when T>1. T1 omits that entire transition block.

| ID | Shape; axes; dtype | Exact provenance |
| --- | --- | --- |
| InputIDs | [T]; Position; I | Observed active prefix; the first token is given, not assigned a model probability. |
| InputRows | [T]; Position; I | Compact a/b embedding row for each observed current token. |
| ReceptiveStart | [T]; Position; I | Inclusive receptive-field start; only the current position is read. |
| ReceptiveEnd | [T]; Position; I | Inclusive receptive-field end, equal to the current position. |
| H | [T,2]; Position,Feature; F | Actual E row gathered from the current observed token only. |
| TargetPositions | [T-1]; Transition; I | Observed next-token position selected only after each causal distribution. |
| TargetIDs | [T-1]; Transition; I | Observed continuation IDs x1 through x(T-1); x0 is given. |
| TargetRows | [T-1]; Transition; I | Compact prediction class for each observed next target. |

IV41 exact tensor order: ClassIDs,EmbeddingIDs,E,U,Bias, then all eleven records below, then common distribution block N=K/A=ComputedRow, then common target block N=K/A=ComputedRow. K counts real nonPAD targets including manually masked rows; validCount counts their effective weights. A defined result implies K>=1. Physical TargetRows and compact NLL deliberately have different axes.

| ID | Shape; axes; dtype | Exact provenance |
| --- | --- | --- |
| Slots | [4]; PhysicalSlot; I | All four physical storage slots, including the untrimmed PAD tail. |
| InputIDs | [3]; PhysicalRow; I | Physical row t reads actual slot s[t], not a previous argmax. |
| TargetIDs | [3]; PhysicalRow; I | Physical row t targets s[t+1]; PAD768 remains visible storage metadata. |
| TargetRows | [3]; PhysicalRow; I | Compact target class for non-PAD rows; -1 marks PAD and is never gathered. |
| RequestedMask | [3]; PhysicalRow; I | All three learner-requested numeric 0/1 masks, before structural PAD exclusion. |
| IsPadding | [3]; PhysicalRow; I | 1 exactly when the physical row targets PAD768. |
| Computed | [3]; PhysicalRow; I | 1 for a real non-PAD target, including a manually masked row; 0 for uncomputed PAD. |
| EffectiveMask | [3]; PhysicalRow; I | Requested mask for a computed row; zero for PAD. Both numerator and denominator use this mask. |
| ComputedPositions | [K]; ComputedRow; I | Explicit compact computed-row index to physical row t map; no fake PAD numeric rows. |
| InputRows | [K]; ComputedRow; I | Compact a/b embedding rows for computed positions only. |
| H | [K,2]; ComputedRow,Feature; F | Current observed input embeddings for computed positions only; no EOS or PAD embedding. |

IV42 exact tensor order: ClassIDs, TargetIDs, TargetRows, common distribution block N=3/A=Row, common target block N=3/A=Row, dLogits. Weights is the raw requested/effective mask since PAD is disallowed; no redundant RequestedMask tensor.

| ID | Shape; axes; dtype | Exact provenance |
| --- | --- | --- |
| TargetIDs | [3]; Row; I | Observed public target IDs for the three direct-logit rows; no PAD. |
| TargetRows | [3]; Row; I | Public targets mapped explicitly to compact class rows 0,1,2. |
| dLogits | [3,3]; Row,Class; F | Analytic weighted-mean NLL derivative (weight/count)*(P-oneHot); exact zero on masked rows, no parameter update. |

## Manual anchors and deferred assurance

Let e=exp(1), Z=e+2, q=1/Z, r=e/Z, S=1+2/e. IV40 default aba has a,b,a logit rows[1,0,0],[0,1,0],[1,0,0], final prediction97 with r; continuation q*q and conditionalNLL lnZ+lnZ. T1 gives1/0 without scoring x0. IV41 a,b,EOS,PAD computes rows0/1 only, each NLLlnZ; count2,sum2lnZ,meanlnZ,PPLZ. Row0 argmaxa differs from actual next inputb. IV42 diagonal unit logits give per-row lnS, count3,sum3lnS,meanlnS,PPLS; derivatives diagonal(r-1)/3, offdiagonal q/3. Masked row derivative is exactly0. Uniform logits give ln3/PPL3 for any target. Only one active row divides by1. All-ignored IV41/42 is UNAVAILABLE.

D-owned later source cases must include T1, inactive invalid fields/accessors, actual logit near ties including Number.MIN_VALUE, future-target causality, fixed one-token field, EOS/PAD alignment, physical versus computed row mapping, manual mask zero, all ignored, extreme/direct shifted logits, full order/provenance/precision/immutability parity, analytic gradients away from discrete edits. B/D/E will supply their own signed source; A has no test write authority.

Execution ledger: tests/discovery/imports/authored-module evaluation/Python/NumPy/oracles/references/scratch/fixture generation/compiler/TScheck/build/install/server/browser/Playwright/screenshots/a11y/training/bench/profile **0**. Nested spawn/resume/delegation **0**. Git mutations **0**. Source text edits and reads only; branch baseline unchanged by A. No runtime-pass, acceptance or freeze claim.

## Owner adoption and final UI source review

Lead explicitly FULL-read and adopted the complete core plus this entire inventory before B/D final matching. Binding core is unchanged after adoption. Owner manual counts: IV40=15T steps (default45 steps/28 tensors, T1=15/20); IV41=5+15K steps (default35 steps/31 tensors, max50); IV42=47 steps/19 tensors. Those are source inventory counts, not runtime results.

Final UI uses existing LessonLab, componentTrace, tensor and traceFrom/snapshot. LanguageView does only record selection, row-major indexing, string formatting and table projection. Its row selector is independent of the trace selector; the current operation marker is explicitly conditional on a rendered matching row. The token label map is typed Record<number,string>. Native selects/input/reset, semantic column/row headers, keyboard-focusable scroll regions, saved operands/results, aria-live current inspection and shared full-precision inspector are authored; no rendering/accessibility claim is made. Fixed feedback explains each mistake, and each live branch reads the same saved result as the tables.

Owner independently read all actual prompts/options/explanations and reported correct zero-based indices IV40[1,2,1,0,2], IV41[1,2,1,2,0], IV42[1,0,1,2,1]. The final IV41 changed example was corrected: s2=a alone gives[a,b,a,PAD], changes row1's target and leaves row2 uncomputed; then s3=b creates the third computed row a→b. No schema change.

## Stable selectors and complete actual exercise binding

All selectors below are authored SOURCE, not observed browser results. J is IV-40/IV-41/IV-42. Root `[data-lesson="J"]`; controls `#J-key` with matching `name=key`; trace `#J-trace`; independent view row `#J-language-row`, class `#J-language-class`. Reset is the root-scoped button named `Reset example`; trace buttons `Previous step`/`Next step`. Each question's three radios share `name="J-questionID"`; their option order is0,1,2, so the exact source selector for answer i is root-scoped `input[name="J-questionID"]` followed by `.nth(i)` in deferred E2E. No unique radio id or value attribute is promised. Fieldset legend is the actual prompt prefixed by its ordinal by LessonLab; feedback is its role=status paragraph. Edits reset answers; changing view selectors does not alter numerical state. Invalid/unavailable result displays root-scoped role=alert and suppresses numeric projections/exercises.

Controls in raw-state order:

- IV40: `#IV-40-T` choices1/2/3; `#IV-40-x0`,x1,x2 choices97/98, then all13 parameter inputs.
- IV41: `#IV-41-s0`,s1,s2,s3 choices97/98/512/768; `#IV-41-m0`,m1,m2 choices0/1, then all13 parameter inputs.
- IV42: `#IV-42-z00`,z01,z02,z10,z11,z12,z20,z21,z22; `#IV-42-y0`,y1,y2 choices97/98/512; `#IV-42-m0`,m1,m2 choices0/1.
- Parameter input keys in both affine labs: e00,e01,e10,e11,u00,u01,u02,u10,u11,u12,b0,b1,b2. Their closed-by-default details groups use exact data-control-group labels `Content embedding E [2,2]`, `Output weights U [2,3]`, `Output biases [3]`. Direct logit groups: `Direct logits row 0`,1,2. Open a group before deferred UI editing; numerical state validates all groups even when closed.
- First four summary output selectors: IV40 `[data-output="contextLength"]`,nextID,nextProbability,conditionalNLL; IV41/42 validCount,lossSum,meanNLL,perplexity. Root scoping prevents cross-lab ambiguity.
- Saved table operation rows `[data-step="row_t_affine_c"]`, `[data-step="row_t_target"]`, `[data-step="row_t_alignment"]`, `[data-step="row_t_argmax"]`, `[data-step="gradient_t_c"]`, `[data-step="reduce_k"]`, `[data-step="reduction"]` where actually rendered for the selected physical row/class. Active matching saved operation uses aria-current=true. Trace options always contain all saved steps. PAD view uses `[data-language-uncomputed="true"]`; it has no probability/NLL table row. Tensor inspector has summary `Inspect tensor shapes and full precision` and full-record headings equal to tensor IDs.

Every ID, exact prompt, option order and correct index follows. Template placeholders are literal source expressions from the labs; they are filled exclusively from saved records, without a second numerical derivation. Feedback is the full maintained `explanation` next to each source question (owner reviewed all fifteen); the short corrective focus below identifies what it teaches.

### IV40 — exercisesIV40

1. ID `observed-current-token`; answer1. Prompt: `At position t, which token may this one-token causal conditional use to predict the next token?`
   - 0 `The later target x(t+1), because it is already printed in the worked example`
   - 1 `The observed current token x(t), which is already in the prefix`
   - 2 `Every token in the visible sequence, including tokens after t`
   Feedback explains observed current versus future target, restricted one-token field versus full causal Transformer, and scoring only after prediction.
2. ID `compact-class-shapes`; answer2. Prompt: `Prediction IDs are a=97, b=98, EOS=512. With two features and current inputs restricted to a/b, which shapes and maps are correct?`
   - 0 `E[513,2] and U[2,513], because public ID512 requires all lower IDs as class rows`
   - 1 `E[3,2] and U[2,4], because EOS needs an input row and PAD is a prediction class`
   - 2 `E[2,2] for a/b input rows and U[2,3] for compact a/b/EOS classes 0/1/2`
   Feedback walks through contracted feature width, public namespaces, EOS target class without EOS input and no PAD class.
3. ID `live-conditional-product`; answer1 in BOTH branches. `empty=result.outputs.contextLength===1`; `first` is saved transition_0.
   - Empty prompt: `Current contextLength=${result.outputs.contextLength}, likelihood=${result.outputs.likelihood}, conditionalNLL=${result.outputs.conditionalNLL}. Why can this happen while nextProbability=${result.outputs.nextProbability} is less than or equal to1?`
   - Empty options0 `The model has empirically predicted its first token perfectly`;1 `There are no observed transitions: the empty conditional product is1 and loss sum0; the next-token distribution still exists`;2 `All three next-token class probabilities must equal1`.
   - Nonempty prompt: `Current transition_0 has previousLikelihood=${first!.inputs.previousLikelihood}, target probability=${first!.inputs.probability}, previousNLL=${first!.inputs.previousNLL}, nll=${first!.inputs.nll}. Which saved result and rule are correct?`
   - Nonempty options0 `Add target probabilities and multiply NLLs, because both are sequence totals`;1 `likelihood=${first!.outputs.likelihood}, conditionalNLL=${first!.outputs.conditionalNLL}: multiply conditional probabilities and add the corresponding NLLs`;2 `Insert a probability for x0 as though the model had a beginning-of-sequence input`.
   Feedback uses actual saved operands/results; T1 branch explains empty identities and no empirical success, nonempty branch explains product/additive NLL and the reset two-factor hand anchor. To expose both branches select T1 and T3; no extra question is added.
4. ID `future-target-edit`; answer0. Prompt: `Set T=3 and hold all parameters fixed. If only x2 changes between a and b, which earlier values are guaranteed unchanged?`
   - 0 `Both row0 and row1 logits; row1 target probability/NLL may change because its next observed target is x2`
   - 1 `Row1 NLL must stay fixed because its logits stay fixed`
   - 2 `Row1 logits must change because they must know which target is correct`
   Feedback distinguishes unchanged causal operands from changed target gather; tied class losses may still agree. Row2 can change because x2 is its current input.
5. ID `one-token-counterexample`; answer2. Prompt: `At T=3, change x0 while keeping x2 and every parameter fixed. What can the final next-token prediction demonstrate about longer context?`
   - 0 `Its unchanged final logits prove earlier words never matter in real language`
   - 1 `Its final logits must change because the whole prefix is displayed`
   - 2 `Its final logits stay fixed because this model reads only x2; this is a limitation of the toy, not a theorem about language`
   Feedback identifies the actual E gather, absence of longer context, potentially changed earlier losses and no learning from input edits.

### IV41 — exercisesIV41

1. ID `teacher-input-not-argmax`; answer1. Prompt: `At reset a,b,EOS,PAD, row0 predicts a. Which input is used for row1 under teacher forcing?`
   - 0 `Predicted a, because a previous argmax always becomes the next input`
   - 1 `Observed b from physical slot s1, even though the preceding prediction was a`
   - 2 `EOS, because predicting a token consumes both the current and next slots`
   Feedback gives actual s0→s1 and s1→s2 alignment and distinguishes inference feedback from teacher-forced observed inputs.
2. ID `shifted-default-rows`; answer2. Prompt: `For physical slots [a,b,EOS,PAD] and requested masks [1,1,1], which alignment and denominator are correct?`
   - 0 `Three scored rows a→b, b→EOS, EOS→PAD; count3 because every requested mask is1`
   - 1 `Only a→b is scored; EOS is a stop symbol so b→EOS cannot be a target`
   - 2 `a→b and b→EOS are computed and counted; EOS→PAD is uncomputed, so count2`
   Feedback explains EOS as class2, PAD sentinel -1 never gathered, computed0/effective0 and the default count2/meanlnZ/PPLZ hand calculation.
3. ID `live-manual-mask`; answer1 in BOTH branches. `first` is row_0_target; `masked=first.inputs.weight===0`. Prompt template:
   `Current physical row0 targets public ID${first.inputs.targetID} with probability=${first.inputs.probability}, NLL=${first.outputs.nll}, weight=${first.inputs.weight}, contribution=${first.outputs.contribution}. ${masked ? 'Why is this still a computed row?' : \`What enters the current weighted objective with validCount=${result.outputs.validCount}?\`}`
   - Masked options0 `Mask0 turns its target into PAD, so the saved probability and NLL must be fictitious zeros`;1 `Its nonPAD target still has the actual NLL ${first.outputs.nll}; manual weight0 gives contribution ${first.outputs.contribution} and no count increment`;2 `It must still increment count because a probability was computed`.
   - Active options0 `The loss is divided by all three physical rows, regardless of the effective masks`;1 `Its actual contribution ${first.outputs.contribution} enters the sum and its weight1 enters the count; the current mean is ${result.outputs.meanNLL}`;2 `A probability is a correct-class prediction count, so add the argmax ID to the loss`.
   Feedback reads actual ComputedPositions, distinguishes true-but-excluded loss from absent PAD loss and explains count removal. Reset and set m0=0 while m1=1 to expose the masked branch; all ignored instead suppresses the whole question set with UNAVAILABLE.
4. ID `storage-topology-error`; answer2. Prompt: `Which four-slot edit must be rejected before numerical computation, and why?`
   - 0 `[a,b,PAD,PAD], because every sequence must contain EOS`
   - 1 `[a,b,a,EOS], because EOS can never be a prediction target`
   - 2 `[a,EOS,b,PAD], because content b occurs after EOS instead of EOS being the last nonPAD token`
   Feedback checks optional unique-last EOS, contiguous PAD and required first content token, explains the two valid alternatives and no silent reorder/trim.
5. ID `all-ignored-counterexample`; answer0. Prompt: `At reset keep the slots unchanged, set m0=m1=0 and leave m2=1. What is the complete objective?`
   - 0 `UNAVAILABLE: rows0/1 have real but excluded losses, and row2 targets PAD, so effective count is0`
   - 1 `Mean NLL0 and perplexity1, because an empty objective is a perfect prediction`
   - 2 `The PAD row rescues count1 because its requested mask remains1`
   Feedback explains effective[0,0,0], no PAD gather, no division by0 or fabricated tensors, and why IV40's conditional empty product differs from this undefined average.

### IV42 — exercisesIV42

1. ID `nll-and-perplexity-units`; answer1. Prompt: `What do negative log likelihood (NLL) and perplexity measure in this lab?`
   - 0 `NLL is a count of correct argmax predictions; perplexity is that count times the vocabulary size`
   - 1 `NLL is -ln of the target probability in nats; perplexity is exp of the mean over effective target rows`
   - 2 `NLL is the largest raw logit; perplexity is an arithmetic mean of inverse probabilities`
   Feedback explains nats, one-hot cross-entropy=NLL, sum/count/one exponentiation and tokenizer-dependent prediction units rather than accuracy.
2. ID `default-factored-loss`; answer0. Prompt: `At reset each target has the maximum logit1 and the other two logits0. Put S=1+2/exp(1). Which mean NLL and perplexity are correct?`
   - 0 `Mean NLL=ln(S), perplexity=S; the stable target gap is0 and each row contributes ln(S)`
   - 1 `Mean NLL=ln(exp(1)+2), perplexity=exp(1)+2, because the target logit is never subtracted`
   - 2 `Mean NLL=3ln(S), perplexity=S³, because three rows require the summed loss as the mean`
   Feedback works through max shift, terms, S, gap0, sum3lnS/count3 and saved LSE versus factored NLL. No rounded P enters the logarithm.
3. ID `live-logit-gradient`; answer1 in BOTH branches. `gradient` is gradient_0_0; `loss` row_0_target; `masked=gradient.inputs.weight===0`. Prompt template:
   `Current row0/class0: probability=${gradient.inputs.probability}, target class=${gradient.inputs.targetRow}, indicator=${gradient.outputs.indicator}, weight=${gradient.inputs.weight}, effective count=${gradient.inputs.validCount}. ${masked ? 'Why is the saved derivative exactly0?' : 'Which derivative and scaling match the saved mean-loss record?'}`
   - Masked options0 `The masked row has no probability distribution or target loss at all`;1 `The actual row NLL is ${loss.outputs.nll}, but factor weight/count=${gradient.outputs.factor} is0, so its saved derivative is ${gradient.outputs.gradient}`;2 `Its derivative is1/count because every stored row must affect the objective`.
   - Active options0 `Use probability minus the public target ID, without dividing by the effective count`;1 `factor=${gradient.outputs.factor}, difference=${gradient.outputs.difference}, derivative=${gradient.outputs.gradient}: weight/count times (P-oneHot)`;2 `Divide by the fixed physical length3 even when only one mask is active`.
   Feedback uses actual NLL/contribution/factor/difference/gradient, identifies target class versus public ID, exact masked zero, Row/Class shape and absence of update or independent validation. Reset and m0=0 exposes the masked branch; retaining only m0=1 exercises count1 and different target choices exercise one-hot0/1 branches.
4. ID `common-shift-transfer`; answer2. Prompt: `Add the same constant to all three logits within one row, keeping targets and masks fixed and staying in bounds. What should the mathematics predict?`
   - 0 `Probability must increase because each raw score increased`
   - 1 `NLL changes by that constant because LSE changes`
   - 2 `Probabilities, factored NLL and mean-loss derivatives are unchanged in real arithmetic; floating shifts can round away tiny differences`
   Feedback derives exponential-factor cancellation, max/target-gap cancellation, LSE shift, fixed-mask derivative, representability limits and logit-based argmax despite apparent rounded probability ties.
5. ID `one-active-target-counterexample`; answer1. Prompt: `Set every logit to0 and masks to [0,1,0], keeping any allowed targets. Which denominator, loss and perplexity follow?`
   - 0 `Count3, mean ln(3)/3, perplexity exp(ln(3)/3), because all three rows were computed`
   - 1 `Count1, mean ln(3), perplexity3; the excluded rows still have uniform probabilities and exactly zero gradients`
   - 2 `Count1, mean0, perplexity1, because the target can be chosen arbitrarily`
   Feedback derives three terms1, denominator3, P1/3/NLLln3 for every target, weighted count1, correct middle-row gradient scaling, exact zero other gradients and all-masks0 UNAVAILABLE.

## Final bounded A handoff

IMPLEMENTATION COMPLETE — UNVALIDATED — OWNER VALIDATION REQUIRED.

A-owned source review status: SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED. Lead/D final integration acceptance remains their responsibility; no runtime acceptance/freeze. Actual changed paths are exactly the ten signed A files listed above. Core remains the adopted ordered schema. No shared fix outstanding. C must bind final actual lab/controls/exercise text; D must complete independent canonical/authority/metadata/all15 source review; fresh E must author deferred UI source against these selectors including the lead-owned scope=col inspector-header change and prior-reference regression. No A assurance/test files are permitted or written.

Known untested risks: compilation/types, canonical and independent full-record parity, libm conditioning assumptions, native UI interactions and layout/a11y/trace behavior. No runtime evidence exists. B/D's final source matching and C/E's final binding are not claimed complete by A. No module imports/evaluation, tests/discovery, numerical Python/oracles/references/scratch/generation, TScheck/build/install/server/browser/screenshots/a11y/training/bench/profile executed. Nested agents0, heavy/runtime commands0, Git mutations0. No further A writes after the closing handoff; lead closes A before successor ownership. **NO FURTHER WRITES.**
