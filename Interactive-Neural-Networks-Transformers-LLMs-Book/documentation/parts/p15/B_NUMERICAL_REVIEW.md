# E60 independent numerical/source review

## FIRST — saved before IV60 implementation reads

2026-10-23. Exclusive owned path: `documentation/parts/p15/B_NUMERICAL_REVIEW.md`. Absolute Book cwd: `/media/mario-geometry/WD_SN7100_NVMe/coding-projects/interactive-books-worktrees/book-iv-development/Interactive-Neural-Networks-Transformers-LLMs-Book`. Role E60 is a bounded independent reviewer, not the architecture, inventory-adoption, implementation, test, registry, ledger or Git owner. Human-reported checkpoint `4e91251edf70713513fedc68576a1a5d1aa5b251` and 59/66 chapters, 295 exercises, 14 whole Parts are context only; no acceptance increment or Git verification is made here.

Read in full before this save: Book `AGENTS.md`, `SOL_ULTRA_MASTER_EXECUTION_ASSIGNMENT.md`, `SUBAGENT_DISPATCH_TEMPLATE.md`, signed `dispatch/p15b.md`, complete `parts/p15/B_OWNER_DERIVATION.md`, complete closed Newton `B_FIRST_PREPARATION.md`, dossier `NUMERICAL_TENSOR_CONTRACT.md`, `CHAPTER_AUTHORING.md`, `VALIDATION_AND_EVIDENCE_POLICY.md`, and the exact IV60 dossier curriculum entry (lines1044–1056). No IV60 TS, producer, canonical, authority or A author note has been read before this FIRST save. This worksheet independently rederives the signed contract; Newton's earlier withdrawn initialized projection/score sum is not reinstated.

**HARD FluxGeo HOLD: ALL checks UNRUN.** Text reads, manual arithmetic and literal writes only. No project execution/import/discovery/AST/parsing programs, numerical scratch, NumPy/Fraction/Decimal/oracle/check/test/fixture generator, TS/compiler/build/install/server/browser/Playwright/screenshots/accessibility/offline/benchmark/profile/training. Zero nested agents; zero worker Git mutations. Only this note is written, using `require_escalated` under existing human source authorization.

### Scope, shapes and independent projections

IV-60 **Encoder, Decoder and Cross-Attention Variants**, slug `encoder-decoder-and-cross-attention-variants`, prerequisites IV-59/IV-25. Objective: “Contrast bidirectional encoders, causal decoders and cross-attention.” Flagship: “Compute self- and cross-attention with distinct Q versus K/V origins.” Boundary: “Mask semantics and T_q≠T_k supported explicitly.” This compares a single hand-set attention sublayer, without norm, residual, FFN, output projection, loss, cache or training.

Write R=((1,0),(0,1)), M=((1,0),(0,1),(1,1)); all widths2, B=H=1. Encoder mode0 uses M for Q/K/V and Tq=Tk=3. Decoder mode1 uses R for Q/K/V and Tq=Tk=2, intersecting key validity with j≤i. Cross mode2 uses R for Q and M for K/V, Tq=2,Tk=3, without j≤i. Padding removes eligible keys, not query rows. Active source identity matters even when default numbers coincide.

Row-feature matrices are WQ=((q,+0),(q,q)), WK=((k,+0),(+0,k)), WV=((v,v),(+0,v)). Each gain-bearing entry copies its gain WORD, including −0. Structural zeros are literal +0, never gain×0. For x=(a,b), BOTH products are evaluated for EACH output coordinate:

| Projection coordinate | Product0 | Product1 | One direct addition |
|---|---|---|---|
| Q0 | a×q | b×q | product0+product1 |
| Q1 | a×(+0) | b×q | product0+product1 |
| K0 | a×k | b×(+0) | product0+product1 |
| K1 | a×(+0) | b×k | product0+product1 |
| V0 | a×v | b×(+0) | product0+product1 |
| V1 | a×v | b×v | product0+product1 |

Thus at gains1, R projections are Q=((1,0),(1,1)), K=((1,0),(0,1)), V=((1,1),(0,1)); M projections add Q2=(2,1), K2=(1,1), V2=(1,2). For example R0 Q=(1×1+0×1,1×0+0×1)=(1,0), V=(1×1+0×0,1×1+0×1)=(1,1). Transposing WQ or WV incorrectly gives (1,1) or (1,0), respectively. No initialized +0/bias belongs in these contractions.

### Complete three-mode exact-real default worksheet

Let s=1/√2, r=exp(−s), t=exp(−2s). These symbols denote REAL values; t=r² and ratio simplifications below are not floating-point substitutions. Scores use two products then one direct sum then division by the one actual sqrt2 leaf. All valid-state score cells exist, including forbidden decoder(0,1).

| Query row | Ordered dots across memory keys | Scores | Maximum | Exp terms | Denominator, key order from +0 |
|---|---|---|---|---|---|
| M0 or R0 | (1×1+0×0,1×0+0×1,1×1+0×1)=(1,0,1) | (s,0,s) | s | (1,r,1) | A=((+0+1)+r)+1=2+r |
| M1 or R1 | (1×1+1×0,1×0+1×1,1×1+1×1)=(1,1,2) | (s,s,2s) | 2s | (r,r,1) | B=((+0+r)+r)+1=1+2r |
| M2 | (2×1+1×0,2×0+1×1,2×1+1×1)=(2,1,3) | (2s,s,3s) | 3s | (r,t,1) | C=((+0+r)+t)+1=1+r+t |

Allowed shifts are (0,−s,0), (−s,−s,0), (−s,−2s,0), respectively. Divide EVERY term by its row denominator first. Each table entry below is a two-coordinate product Pij×Vj, retained before output accumulation:

| Row | key0 product pair | key1 product pair | key2 product pair | Output, real simplification only |
|---|---|---|---|---|
| row0 | (1/A,1/A) | (0,r/A) | (1/A,2/A) | (2/A,(3+r)/A) |
| row1 | (r/B,r/B) | (0,r/B) | (1/B,2/B) | ((r+1)/B,(2r+2)/B) |
| row2 | (r/C,r/C) | (0,t/C) | (1/C,2/C) | ((r+1)/C,(r+t+2)/C) |

For each coordinate the machine output follows ((+0+product0)+product1)+product2, not one division of a simplified numerator. Encoder consists of all three rows. Cross consists of the first two rows, Q origin R rather than M, with all six pairs allowed. In particular Pcross[0,2]=1/A>0 although 2>0. This proves why cross cannot inherit decoder causality.

Decoder uses query keys only. Row0 dots=(1×1+0×0,1×0+0×1)=(1,0), scores=(s,0), allowed=(true,false), max=s. Only shift0=0 is evaluated; terms=(1,+0), denominator=(+0+1)+0=1, P=(1,+0). Product pairs=(1,1),(0,0); output=(1,1) after both keys. Row1 dots=(1×1+1×0,1×0+1×1)=(1,1), scores=(s,s), both allowed, max=s, shifts=(0,0), terms=(1,1), denominator2, P=(1/2,1/2). Product pairs=(1/2,1/2),(0,1/2); output=(1/2,1). These are both rows of the decoder, not a full decoder network.

### Padding, origin edits and zero counterexamples

With key=(1,0,1), encoder/cross row0 P=(1/2,+0,1/2), output=(1,3/2). Their row1 has terms=(r,+0,1), denominator1+r, output=(1,(r+2)/(r+1)); encoder row2 gives the same real output. All query rows remain. Decoder uses only key0 and outputs (1,1) at both rows, despite retained key2=1.

With ONLY key2 valid, encoder/cross P=(+0,+0,1), output=(1,2) at EVERY retained query. Decoder has no allowed key and must fail before all arithmetic/trace/native work. With key=(0,1,1), decoder row0 is empty although row1 has a key; cross row0 remains valid, terms=(+0,r,1), output=(1/(1+r),(r+2)/(1+r)). No uniform or zero-output fallback repairs the undefined row.

Edit ONLY M2 to (2,1): cross Q stays fixed, K2=(2,1), V2=(2,3). Row0 scores=(s,0,2s), terms=(r,t,1), denominatorC, output=((r+2)/C,(r+t+3)/C). Row1 scores=(s,s,3s), terms=(t,t,1), denominatorF=1+2t, output=((t+2)/F,(2t+3)/F). Decoder numeric results stay fixed when validation succeeds; encoder Q2 becomes (3,1). Edit ONLY R1 to (1,1): cross row0 stays fixed; cross row1 Q=(2,1) gives the encoder row2 result above; encoder stays numerically fixed. Decoder row0 stays (1,1); row1 scores=(2s,3s), terms=(r,1), V=((1,1),(1,2)), output=(1,(r+2)/(r+1)). Inactive edits change retained state evidence, so unchanged numeric output does not imply whole-record equality.

Separately q=0 or k=0 makes real scores tie: all-valid encoder/cross P=(1/3,1/3,1/3), real output=(2/3,4/3); decoder remains (1,1),(1/2,1). v=0 preserves all Q/K/score/softmax work and makes real outputs zero. No valid-mask path may skip operations because a gain is zero. Exact signs still follow individual operations.

Signed-zero anchor: x=(−0,−0), q=1 makes Q0 products (−0,−0), direct sum −0. Inserting an initial +0 changes the result to +0. A −0 gain must remain −0 in gain slots; replacing structural +0 by gain×0 is also wrong. Cross M1=(0,−1), key=(1,0,1), v=1 has forbidden second-coordinate product (+0)×(−1)=−0; saving +0 there would falsify the arithmetic even if its initialized output sum later becomes +0. Masked terms/probabilities are +0; arithmetic products are not mask sentinels. Stable maximum must use unchanged Math.max semantics, including +0 preference over −0 ties.

### Guards, traversal, offsets and independent native obligations

Exact raw17 order: mode; query00,query01,query10,query11; memory00,memory01,memory10,memory11,memory20,memory21; q,k,v; key0,key1,key2. Defaults2; (1,0,0,1); (1,0,0,1,1,1); (1,1,1); (1,1,1). Plain/null-prototype exact own records only; all17 ordinary DATA descriptors before any capture; all17 finite number values before ANY domain test. Reject missing/extra/symbol/inherited/getter fields without invoking getters. Mode integer0..2; ten features in[−4,4]; three gains in[−1,1]; key bits integer0/1, including inactive slots. Mode/key −0 compare by VALUE; thirteen features/gains retain WORDs.

Then validate prefix (ASCII letter, then ASCII letters/digits/underscore), then build/preflight the full allowed matrix BEFORE any collector addition/projection/sqrt/exp. Empty-row code FULLY_MASKED_ROW, exact reason `This query has no allowed keys; no probability distribution exists.` A pre-populated trusted collector must retain outputs/frames/ID state. Example: inactive memory NaN in decoder wins over invalid mode/domain/mask; valid raw plus prefix `1bad` plus an empty mask must report prefix failure first.

After preflight: setup; ALL Q rows then ALL K rows then ALL V rows, each row ascending, coordinate0 then1, product0 then1 then direct sum. One sqrt2. ALL scores in i,j order. ALL softmax rows ascending i; exp only allowed j ascending. Denominator starts +0, visits ALL Tk terms. Every probability is term/denominator. Outputs traverse i,j,d, with separate +0 sums per (i,d); ALL weighted products and partial sums saved. Source/output offset2*i+d; score offseti*Tk+j; weighted product/partial offset(i*Tk+j)*2+d. Q=[1,1,Tq,2], K/V=[1,1,Tk,2], scores/P/mask=[1,1,Tq,Tk], output=[1,1,Tq,2]; rank3 weighted storage[Tq,Tk,2], never unsupported rank5.

Conceptual native totals at default valid masks: encoder1sqrt+9exp=10, decoder1sqrt+3exp=4, cross1sqrt+6exp=7. With n memory keys, encoder1+3n, cross1+2n; valid decoder requires key0=1 and totals1+(2+key1). Empty preflight has zero native leaves. These are manual graph expectations, NOT an actual-source frame/tensor/text/alias inventory or observed calls.

Native bound derivation: |Q0|≤8, |Q1|≤4, |K0|,|K1|≤4; score products≤32 and16, |dot|≤48. Exactly representable endpoints plus RN monotonicity preserve these bounds. Admitted sqrt2>1 even at four ordered positive WORD steps from isolated reference (sqrt2>5/4, far above1). Therefore |score|≤48 and each allowed score−max lies in[−96,0], within unchanged exp scope[−256,0]; sqrt2 lies in unchanged sqrt scope[1/4,4096]. Native outputs must be positive finite, within cap4 of the isolated reference, with exp(±0)=exact+1. Every occurrence binds its own ID/kind/argument WORD; repeated arguments remain separate leaves. Replay each backend with its OWN actual admitted leaves, exact RN elementary arithmetic and ALL copies; no TS/Python native-WORD equality or V3 derivative claim follows.

Canonical closure3 and independent closure4 are signed owner obligations, not independently inspected in this lane. No60Python/oracle reads or execution is authorized here. Generic-only reuse must never substitute old59 task execution as new proof. Full public binding requires the owner's adopted actual A inventory; no guessed frame counts, metadata, namespaces, aliases, text strings or key order will be supplied from this mathematical paper.

## Bounded source reconciliation — pending at FIRST save

Next permitted work: read complete actual `src/parts/p15/model/variants.ts`, `iv60.ts`, A-owned `B_AUTHOR_NOTES.md` if present, and necessary read-only platform softmax/trace plus59 collector context. Report concrete path/line findings and manually derived actual inventory only from those sources. No implementation repairs belong to E60. Owner adoption and remaining producer/canonical/oracle/UI/test/whole-root evidence stay with the lead. No waiting loop for concurrent authors.

## Completed bounded actual-source review

**SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED**, limited to the two IV60 model sources and the A inventory as read. FIRST above was saved before these reads. The earlier pending-at-FIRST paragraph is historical; this section completes that bounded review. A's final closing section at `B_AUTHOR_NOTES.md:414–451` was also read after the human confirmed A60 COMPLETE+CLOSED. The human reports owner FULL source/note review and matching independent totals; owner actual adoption and all final IV60 reviews remain separate. This note neither adopts the public schema nor accepts chapter60.

Full actual text read after FIRST: `src/parts/p15/model/variants.ts` (lines1–204), `src/parts/p15/model/iv60.ts` (1–48), and A-owned `documentation/parts/p15/B_AUTHOR_NOTES.md` (1–451, including final closure). Necessary readonly context: platform `numerics.ts` finite/tensor/stableSoftmax, `trace.ts` snapshot, and the `DecoderNative`/`DecoderTrace` declarations plus `numeric`/`decoderTrace` collector in `decoder.ts`. Surrounding old59 definitions seen in the bounded collector range were not used as IV60 numerical proof. No60Python/canonical/oracle source was read, imported or executed; no tests/fixtures/UI/other-book source was reviewed or edited.

### Findings and source anchors

**No concrete numerical/source-contract blocker or owner code repair was identified in these two model files.** This is a manual source conclusion with the limits below, not a syntax/type verdict, executed static check or whole-chapter acceptance. There is no numerical blocker to send via another channel; this owned note is the lead handoff.

| Reviewed obligation | Actual source anchor and manual finding |
|---|---|
| Exact raw17 and every inactive slot | `variants.ts:16–43`: exact own-key set, ordinary/null prototype, all descriptors obtained and verified as data before value reads; complete finite-number pass before domain pass. Domain iteration is declared raw order. No default merge/coercion/clamp. Source/gain words survive capture/snapshot; choice −0 has zero VALUE. |
| Guard precedence and no mask-side effects | `variants.ts:50–61`: state then ASCII prefix then full rectangular allowed matrix then all-row preflight, before the first `trace.add` and before every projection/native. The FULLY_MASKED_ROW code and house reason match exactly. `iv60.ts:15` creates a collector but adds no wrapper frame before preflight. |
| Actual distinct source origins | `variants.ts:52,58,62–65,82–84`: mode0 memory/memory, mode1 query/query, mode2 query/memory; true Tq/Tk3/3,2/2,2/3. Query raw offsets begin1; memory offsets begin5. The first two default numeric rows coincide without merging their identities. |
| Padding and masks | `variants.ts:53–56`: key equality1, plus j≤i only in mode1. Decoder has no j2 loop. No query deletion; every query and every active K/V projection remains. Mode0 inactive query and mode1 inactive memory/key2 remain validated/captured. |
| Gain WORD versus structural +0 | `variants.ts:66`: WQ offsets0,2,3 copy q; WK offsets0,3 copy k; WV offsets0,1,3 copy v. Structural zeros at WQ1,WK1,WK2,WV2 are literal0. No gain×0 constructor or truthy default. |
| Projection/score operation graph | `variants.ts:69–100`: projection row/feature loops evaluate product0, product1, direct sum; ALL Q then ALL K then ALL V; one sqrt; ALL i,j score pairs evaluate two products/direct sum/division. No initialized zero, bias, fused contraction, rounded reciprocal multiplication, score+0 or mask skip. |
| Unchanged stableSoftmax | `variants.ts:103–129`, `numerics.ts:59–71`: every finite row uses the same primitive, allowed-only Math.max and exp, forbidden literal +0, all-Tk denominator reduce from +0 and every term/denominator. Math.max supplies the required mixed-zero tie preference. No forbidden shifted field or native leaf is added. |
| Actual native leaves | `variants.ts:85–89,110–116,180–181`: actual sqrt result and actual returned exp terms are retained. Exp arguments repeat the identical immutable score−max subtraction, as explicitly disclosed in frame and policy text; they are functional witnesses, not physical interception. No serialization exp call, no deduplication of repeated arguments. |
| Weighted graph and rectangular offsets | `variants.ts:131–143`: i,j,d order; separate +0 sums per query/feature; every key including forbidden positions contributes a multiplication and addition. Probability offset i*Tk+j, value offset2*j+d, product/partial offset(i*Tk+j)*2+d, output offset2*i+d. Push order matches these offsets. No equal-T assumption remains. |
| Tensors and exact metadata | `variants.ts:145–181`, `numerics.ts:30–41`: all32 tensors are dense and rank≤4. Score axes B,H,Tq,Tk; weighted axes Tq,Tk,Dv; Q/K feature Dk, V/output Dv. Allowed is initially validated numeric0/1 then explicitly stored as bool values/precision0; integer records use int32/precision0; other tensors float64/precision8. |
| Full helper result and output identity | `variants.ts:202–203`: snapshot of the complete tensor list, then helper root ordered state,output,natives,tensors,texts. `output` selects the same saved element at index29; it is not separately recomputed/snapshotted. State/natives/tensors/texts are frozen detached data; the helper outer root is Object.freeze. |
| Wrapper copies, aliases and frozen roots | `iv60.ts:16–43`: actual helper evidence supplies the summary; each coordinate copies the saved output WORD; finish is appended after the complete graph; all frame outputs become aliases in order. Entire defined root goes through snapshot. `trace.ts:3–17` preserves numerical −0 and freezes nested arrays/null-prototype records. |
| Faults and unknown identities | `iv60.ts:44–46`: only the shared NumericalFault identity becomes frozen status/code/reason. Reflective/native/other unknown exceptions rethrow unchanged. The alias-collision Error at line40 is also rethrown, not relabeled unavailable. |
| Collector compatibility | `variants.ts:4`, `decoder.ts:85–96`: exact re-export of unchanged collector; ID rejection precedes finite operand capture, input capture precedes output capture, cap512 follows operands, snapshot precedes append/ID registration. No collector repair or new rollback promise. |

Manual precedence examples agree with source: a late accessor beats an earlier nonfinite raw value because descriptor validation finishes first; an inactive decoder memory NaN beats mode=3 because finite validation finishes before domains; an inactive key2=2 in decoder is still INVALID_INPUT; valid raw with prefix `1bad` and empty allowed rows fails the prefix first. After valid raw/prefix, decoder key=(0,1,1) fails on query0 with the exact house reason before any collector access/addition or sqrt/exp. A populated trusted collector therefore retains its prior frames, aliases and ID set on this failure. No broad transactional rollback is claimed for later arithmetic/observer/cap failures.

The independent signed-zero examples in FIRST follow the actual direct additions. An additional discriminating tie example is cross query row0=(−0,−0), memory row1=(0,−1), other fields default: Q0=(−0,−0); K0=(1,+0), K1=(+0,−1), K2=(1,1); row scores=(−0,+0,−0). Math.max returns +0, so allowed shift0 is −0 and shift1 is +0. A strict-first maximum selecting −0 would change the first exp argument WORD to +0 while preserving real values and exp outputs. This is why own native argument WORDs and actual maximum copies must be bound, not just probabilities or counts. No such fixture was executed.

### Independent manual actual inventory reconciliation

These totals were rederived by hand from actual loops/key lists/tensor shapes, without a parser/count program or execution. They agree with the final A note. They describe successful normal computation, not injected backend/collector faults. Let A be the number of true allowed pairs and N=1+A. Mode order throughout is0 encoder,1 decoder,2 cross.

The helper frame concatenation is setup; all project_Q_i_d; all project_K_i_d; all project_V_i_d; scale; all score_i_j; all row_i; all weighted_i_j_d. Wrapper adds only `finish`. Frame count is `2+3*Tq+4*Tk+3*Tq*Tk` helper, plus1 wrapper. Projection frames output3 words, score frames4, weighted frames2; row_i outputs `2+2*Tk+a_i` words with shiftedj only for allowed j. Setup outputs27, scale1. Thus helper output aliases H=`28+8*Tq+12*Tk+10*Tq*Tk+A`. Summary S=`13+2*Tq` keys, with13 VALUE metadata and2*Tq WORD output copies. Wrapper outputs contain primary S, all helper H aliases, and finish S aliases: H+2*S. This includes the deliberately duplicated finish copies; counting only primary outputs or dropping aliases is incomplete.

| Successful default mode | Tq,Tk | Helper / wrapper frames | Tensors | Helper / root text keys | Tensor cells | Helper aliases H / collector aliases after finish | Root output keys | Native leaves |
|---|---|---|---|---|---|---|---|---|
| 0 encoder | 3,3 | 50 / 51 | 32 | 22 / 27 | 264 | 187 / 206 | 225 | 10=1sqrt+9exp |
| 1 decoder | 2,2 | 28 / 29 | 32 | 22 / 27 | 161 | 111 / 128 | 145 | 4=1sqrt+3exp |
| 2 cross | 2,3 | 38 / 39 | 32 | 22 / 27 | 208 | 146 / 163 | 180 | 7=1sqrt+6exp |

Frame input entries total `18+30*Tq+56*Tk+36*Tq*Tk`: helper600/334/462; wrapper603/337/465. Tensor cells total `45+14*Tq+16*Tk+11*Tq*Tk+3*N`, counting float/int/bool cells alike. With n valid memory keys, encoder A=3n, N=1+3n, cells237+9n, root outputs216+3n; cross A=2n,N=1+2n,cells190+6n,outputs174+2n. Valid decoder requires key0=1: A=2+key1,N=3+key1,cells158+3*key1,outputs144+key1. Frames/tensor/text-key counts do not shrink with padding or zero gains.

| key0,key1,key2 | Encoder N / cells / root outputs | Decoder N / cells / root outputs | Cross N / cells / root outputs |
|---|---|---|---|
| 0,0,0 | FULLY_MASKED_ROW | FULLY_MASKED_ROW | FULLY_MASKED_ROW |
| 0,0,1 | 4 / 246 / 219 | FULLY_MASKED_ROW | 3 / 196 / 176 |
| 0,1,0 | 4 / 246 / 219 | FULLY_MASKED_ROW | 3 / 196 / 176 |
| 0,1,1 | 7 / 255 / 222 | FULLY_MASKED_ROW | 5 / 202 / 178 |
| 1,0,0 | 4 / 246 / 219 | 3 / 158 / 144 | 3 / 196 / 176 |
| 1,0,1 | 7 / 255 / 222 | 3 / 158 / 144 | 5 / 202 / 178 |
| 1,1,0 | 7 / 255 / 222 | 4 / 161 / 145 | 5 / 202 / 178 |
| 1,1,1 | 10 / 264 / 225 | 4 / 161 / 145 | 7 / 208 / 180 |

All32 actual tensor positions, exact shape/axes/dtype/precision/provenance and value-role assignments were compared with A's table at `B_AUTHOR_NOTES.md:118–192` against `variants.ts:149–181`; no discrepancy was found. Ordered suffixes are Raw,Query,Memory,KeyValidity,SourceOrigins,QuerySource,KeyValueSource,QuerySourceOffsets,KeyValueSourceOffsets,WQ,WK,WV,QProducts,KProducts,VProducts,Q,K,V,Divisor,ScoreProducts,Dots,Scores,Allowed,Maxima,Terms,Denominators,Probabilities,WeightedProducts,WeightedPartials,Output,NativeArguments,NativeKinds. Every ID has the validated caller prefix plus underscore; wrapper uses `variant`. The output alias is index29. Only native tensor dimensions change with mask cardinality; equal cardinality with different key membership still changes native IDs, shifted fields, and values.

Native order is prefix_sqrt then prefix_exp_i_j for allowed pairs in ascending i,j. All32 tensor provenance strings, frame label/equation/explanation templates,22 helper text keys plus5 appended wrapper keys, mode-specific origin/inactive lists, graph-stage/graph-ID arrays, standard ordered root5/fault3/frame6/tensor7/native4 keys and local/inherited error messages were read against their actual declarations and A's final inventory. No source-literal/count mismatch was identified. This note does not replace the full literal inventory: the lead must adopt the actual source-backed A note before downstream serialization. Generic p suffix notation above describes templates, not additional literal public IDs.

Each WORD copy obligation remains distinct: raw source/gain→captured state/setup/Raw/origin tensors; gain→each weight slot→projection operands; saved projection products/sums→product tensors/Q/K/V→score/value inputs; own sqrt→scale/Divisor/score operands/native tensor; score→Scores/row inputs; max→row/Maxima/functional exp arguments; actual native terms→row/Terms/native ledger; denominator→row/Denominators/probability calculation; probability→row/Probabilities/weighted operands; product→frame/WeightedProducts; partial→frame/WeightedPartials/next previous; final partial→Output/primary summary/finish; every frame output→collector/root alias; every native occurrence→argument/output tensor,kind codes,text IDs/kinds. Structural +0 weights and masked +0 terms/probabilities also require exact signs. VALUE fields retain their exact membership/order and mathematical values; VALUE is not permission to omit metadata. All these obligations are present as source evidence, not established replay proof.

### Remaining owner work, limits and bounded STOP

The human's final steering confirms A60 complete/closed and owner independently matching32 tensors,27 root texts,wrapper frames51/29/39,default cells264/161/208,outputs225/145/180,natives10/4/7. E60's independent source counts agree. No E60 source repair is requested. Owner actual inventory adoption is still the prerequisite to fresh final bindings; owner acceptance remains pending all final reviews. Do not increment59/66,295 exercises,14 whole Parts from this note.

Remaining precisely outside E60 ownership:

1. Lead adopts the complete actual source/note inventory, including exact public literals/namespaces, all keys/copy roles, guards and frozen evidence shapes. Final canonical/oracle/UI bindings must use that adopted inventory; changes after these reads need fresh bounded review.
2. Canonical final bindings/strict CLI and exact resolved project closure3 (new IV60 entry,new variants reference,readonly59 generic support only); independent final bindings/strict verifier/explicit-check source and closure4 (new IV60 entry,new variants authority,readonly59 generic authority,readonlyp13 generic RN support). E60 made NO60Python/oracle read or closure/direct-call claim. No old59 task/check/adapter result can serve as IV60 proof; ordinary imports/queries must execute zero implicit checks.
3. Independently admit EACH actual backend's OWN sqrt/exp occurrences with exact ID/kind/input WORD, unchanged reference scopes and positive-finite cap4; exp(±0)=exact+1. Then exact RN replay of the complete new elementary graph AND all copies/partial evidence against each producer separately. Repeated equal native arguments stay distinct. FIRST's [−96,0] bound supports unchanged exp scope, not a claim any backend satisfies admission. Whole-root mutation, frozen/detached-copy, descriptor/finite/domain/inactive/prefix/mask, populated collector/duplicate-ID/cap, unknown-error identity and CLI guards remain unexecuted owner evidence obligations. No cross-backend exact libm equality or V3 derivative claim.
4. Fresh UI/teaching binding against adopted saved evidence, house inspector/full trace fallback,4 choice+13 numeric controls with inactive notices, exactly5 actual corrective graders and THREE FULL canonical panels support→variants→entry; lead-owned tests/fixtures/manifests/registry/ledger/integration/final review/Git checkpoint. None was inspected or changed by this lane.
5. All imports/syntax/closure/codegraph/numerical/native/RN/copy/CLI/tests/parity/type/build/browser/accessibility/offline/whole-book validation remain UNRUN until separately authorized human FluxGeo clearance. Manual reading supplies no runtime pass or chapter acceptance.

Exclusive changed path: `documentation/parts/p15/B_NUMERICAL_REVIEW.md`, written only in the absolute locked sibling Book cwd with `require_escalated` under human source authorization. No implementation/test/fixture/oracle/canonical/protected-source/other-book/Git/registry/manifest/ledger write. No goal, nested delegation/spawn/resume, app-thread message, waiting loop or follow-on task.

Known risks: all execution is unvalidated; manual literal/count reconciliation can miss defects; native accuracy and whole-record RN/copy proof remain unestablished; collector structural trust and functional exp-argument reconstruction are explicit existing premises. Whole IV60 acceptance/publication/freeze is not conferred.

**ALL checks UNRUN. Zero nested agents; zero worker Git mutations. STOP — bounded E60 independent review packet complete.**

**IMPLEMENTATION COMPLETE — UNVALIDATED — OWNER VALIDATION REQUIRED**
