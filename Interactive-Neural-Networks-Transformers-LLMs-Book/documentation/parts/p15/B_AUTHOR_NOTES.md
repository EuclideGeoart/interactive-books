# A60 numerical source FIRST — bounded packet, owner adoption pending

2026-10-23. Exclusive lane: `src/parts/p15/model/variants.ts`, `src/parts/p15/model/iv60.ts`, this note. Signed `documentation/dispatch/p15b.md` and FULL `B_OWNER_DERIVATION.md` govern this work; FULL closed `B_FIRST_PREPARATION.md` and the requested master/template/dossier/curriculum text were read. Reported baseline IV59 checkpoint `4e91251edf70713513fedc68576a1a5d1aa5b251`; source acceptance remains 59/66, 295 exercises, 14 whole Parts. No owner adoption or acceptance is inferred.

## Substantive FIRST saved before wrapper/inventory

`variants.ts` now contains the actual scalar computation, not a status stub. It validates the exact raw17 own data descriptors before capturing any values, captures actual finite numbers before all domain tests, checks the prefix next, constructs the entire allowed matrix and rejects every empty row before any collector addition or sqrt/exp. The helper's first successful setup frame contains all raw17 inputs/outputs; the wrapper must not prepend one. Plain/null-prototype objects only; inactive fields are validated and retained. Thirteen source/gain WORDs preserve -0; mode/key bits are VALUE.

Three actual source routes are implemented: encoder memory→Q/K/V with Tq=Tk=3; decoder query→Q/K/V with Tq=Tk=2 and key[j] AND j<=i; cross query→Q, memory→K/V with Tq=2,Tk=3 and only key[j]. Key padding never removes queries. Source origin codes and raw coordinate offsets are saved alongside both complete raw source tensors and active source copies.

Actual operation traversal is all Q, all K, all V, each row/feature ascending with product0, product1 and their direct addition; one sqrt2; all scores in i,j order including forbidden cells; all actual unchanged platform stableSoftmax rows; then all weighted products and partial sums in i,j,d order from two independent +0 output accumulators. Weights copy q/k/v into their specified slots and use literal +0 structural zeros. Every zero gain still traverses the full valid graph. Projection products, score products/dots, masks, maxima, terms, denominators, probabilities, weighted products/partials, output and native ledger are saved in rank≤4 tensors.

Native ledger exp inputs reconstruct the identical immutable score-minus-maximum subtraction used by the platform primitive; this is functional evidence, not physical interception. Exp outputs copy actual saved terms; no extra exp occurs during serialization. Forbidden cells have no shifted field/native leaf, but their scores/products remain computed. The frozen helper root uses ordered `{state,output,natives,tensors,texts}` and `output` refers to the same frozen TensorRecord object in `tensors`.

Manual source-to-contract observations: the source uses direct two-product sums, so a projection from (-0,-0) with q=1 can preserve -0; changing this to an initialized +0 fold would change the graph. A forbidden +0 probability multiplied by a negative V retains its actual -0 product. StableSoftmax's unchanged Math.max retains its +0 tie preference. No old59 task adapter or equal-length attention kernel computes IV60.

Wrapper and complete ordered actual inventory follow within this same bounded packet. Lead owns tests, public adoption, canonical/oracle/UI bindings, registry/manifests/ledger and Git. No such shared paths are owned here.

**Every check UNRUN.** Only text reads, literal source writes and manual reasoning have occurred. No project execution/import/discovery/AST/parser, numerical scratch/oracle/NumPy/Fraction/Decimal, tests/checks/TS/type/compiler/build/install/server/browser/Playwright/screenshots/a11y/offline/bench/profile/training. Zero nested agents, zero worker Git mutations, zero app-thread messages, no goal or waiting loop.

## Actual source inventory — offered for owner adoption, not yet adopted

The inventory below was derived by reading the saved TypeScript text and doing manual arithmetic only. No parser, import, counter, script, check or generated baseline was used. `p` means the caller's validated prefix; the wrapper always uses literal `variant`. `qN=Tq`, `kN=Tk`, `A` is the number of true allowed cells, `N=1+A`. Ranges are zero-based ascending. Ordered lists below describe insertion/storage order, not alphabetic order. Source spellings, case and punctuation are binding candidates only after owner adoption.

### Public entry points and record keys

Runtime exports of `variants.ts`: `variantState(value)` arity1; `variantTrace()` arity0, an exact re-export of unchanged `decoderTrace`; `evaluateVariant(value,trace,prefix)` arity3. Exported type-only interfaces: `VariantState`, `VariantEvaluation`; `DecoderNative` and `DecoderTrace` are imported types, not new runtime exports. `iv60.ts` exports `DEFAULT_IV60` and `deriveIV60(value)` arity1. No default argument, optional state merge or task59 invocation.

`variantState` returns a detached frozen null-prototype record in this exact order:

```text
mode,query00,query01,query10,query11,memory00,memory01,memory10,memory11,memory20,memory21,q,k,v,key0,key1,key2
```

`DEFAULT_IV60` is a frozen ordinary own-data object in that same order, values:

```text
2,1,+0,+0,1,1,+0,+0,1,1,1,1,1,1,1,1,1
```

All literal zeros in defaults are +0. mode integer0/1/2; ten query/memory words [-4,4]; q/k/v words [-1,1]; key bits integer0/1. Numeric -0 is permitted: source/gain WORDs retain it, choice VALUEs treat it as zero. Every descriptor and all finite validations precede domains, including inactive slots. No symbols, inherited replacement fields, extras, accessors, arrays, exotic prototypes, coercion, clamping or merge.

`evaluateVariant` frozen root keys: `state,output,natives,tensors,texts` (5). `state` is the actual frozen captured state. `output` is the actual frozen element `tensors[29]` (the 30th tensor), with strict object identity inside this helper result; the source locates it by the original output object's index before snapshotting the tensor list. No arithmetic is repeated by this alias.

`deriveIV60` defined frozen null-prototype root keys: `status,outputs,steps,tensors,texts` (5), with `status='defined'`. Known-fault root keys: `status,code,reason` (3), with `status='unavailable'`. Unknown exceptions rethrow unchanged. Each frame has exactly `id,label,equation,explanation,inputs,outputs` (6), no `state` field. Each tensor has exactly `id,shape,axes,dtype,values,provenance,precision` (7). Each native leaf has `id,kind,input,output` (4). State, helper nested evidence and wrapper nested evidence are frozen/detached; snapshot preserves numerical -0 rather than JSON round-tripping it. Snapshots copy data, not cross-result object identities. The collector object itself is frozen but its `outputs` and `steps` remain the unchanged factory's appendable stores.

### Origins, complete masks and all padding patterns

| mode | Q origin code/name | K/V origin code/name | Tq,Tk | Q raw offsets | K/V raw offsets | allowed rows |
|---|---|---|---|---|---|---|
| 0 | 1/memory | 1/memory | 3,3 | 5,6,7,8,9,10 | 5,6,7,8,9,10 | [key0,key1,key2], repeated 3 times |
| 1 | 0/query | 0/query | 2,2 | 1,2,3,4 | 1,2,3,4 | [key0,false]; [key0,key1] |
| 2 | 0/query | 1/memory | 2,3 | 1,2,3,4 | 5,6,7,8,9,10 | [key0,key1,key2], repeated 2 times |

Mask entries in this table mean Boolean equality `keyj===1`; choices retain numeric values in raw evidence. No query deletion or cross-stream causality. Allowed matrices are fully formed, then every row is preflighted, before setup. The exact empty-row fault has no frames/native leaves/tensors returned by the helper; a trusted pre-existing collector is unchanged, including its ID set.

The following counts apply to successful normal native evaluation, not to any hypothetical injected native or collector fault. `E`=exp leaves; `N`=sqrt+exp leaves. Encoder/cross each have 32 tensors and respectively 50/38 helper frames, 51/39 wrapper frames for every valid pattern. Decoder has 32 tensors, 28 helper frames, 29 wrapper frames for each valid pattern. Root-output key totals include summaries AND every frame-output alias.

| key0,key1,key2 | Encoder E/N/root-output keys | Decoder E/N/root-output keys | Cross E/N/root-output keys |
|---|---|---|---|
| 0,0,0 | FULLY_MASKED_ROW | FULLY_MASKED_ROW | FULLY_MASKED_ROW |
| 0,0,1 | 3/4/219 | FULLY_MASKED_ROW | 2/3/176 |
| 0,1,0 | 3/4/219 | FULLY_MASKED_ROW | 2/3/176 |
| 0,1,1 | 6/7/222 | FULLY_MASKED_ROW | 4/5/178 |
| 1,0,0 | 3/4/219 | 2/3/144 | 2/3/176 |
| 1,0,1 | 6/7/222 | 2/3/144 | 4/5/178 |
| 1,1,0 | 6/7/222 | 3/4/145 | 4/5/178 |
| 1,1,1 | 9/10/225 | 3/4/145 | 6/7/180 |

At zero gains the same table applies. Pattern membership, not just cardinality, chooses which shifted fields/native IDs appear. Decoder key2 never changes the active graph, but does change retained raw/setup/KeyValidity evidence when edited.

### Exact frame order, input/output keys and roles

Helper concatenation order is exactly:

```text
p_setup
p_project_Q_i_d             i=0..Tq-1,d=0..1
p_project_K_i_d             i=0..Tk-1,d=0..1
p_project_V_i_d             i=0..Tk-1,d=0..1
p_scale
p_score_i_j                 i=0..Tq-1,j=0..Tk-1
p_row_i                     i=0..Tq-1
p_weighted_i_j_d            i=0..Tq-1,j=0..Tk-1,d=0..1
```

Wrapper appends exactly literal `finish`, with no prefix and no earlier wrapper setup. Native leaves are not additional frames. Projection groups complete before sqrt, every score completes before any softmax row, every row completes before any weighted product. Actual frame totals derive as `2+3*Tq+4*Tk+3*Tq*Tk` for the helper, plus1 for the wrapper.

1. `p_setup`: inputs raw17 in declared order (17). Outputs raw17 followed by `B,H,Tq,Tk,D,Dk,Dv,queryOrigin,keyValueOrigin,rawInputCount` (27). Metadata values B=H=1,D=Dk=Dv=2,rawInputCount=17; lengths/origins as the mode table. Raw source/gain slots are WORD; raw choice slots and appended metadata VALUE.
2. `p_project_name_i_d`: inputs `i,d,origin,sourceOffset0,sourceOffset1,rawOffset0,rawOffset1,weightOffset0,weightOffset1,outputOffset,x0,x1,w0,w1` (14). Outputs `product0,product1,value` (3). Last four inputs and all outputs WORD; other inputs VALUE. `sourceOffset0=2*i`, `sourceOffset1=2*i+1`, raw offsets add the origin's 1(query) or5(memory), weight offsets d and2+d, outputOffset=2*i+d. Products are x0*w0 then x1*w1; value=product0+product1 with no initial zero.
3. `p_scale`: inputs `Dk` (1 VALUE, literal2); outputs `divisor` (1 WORD actual sqrt2).
4. `p_score_i_j`: inputs `i,j,queryOffset0,queryOffset1,keyOffset0,keyOffset1,q0,q1,k0,k1,divisor,allowed` (12). Outputs `product0,product1,dot,score` (4 WORD). q0,q1,k0,k1,divisor WORD; indices/offsets/allowed VALUE. Query offsets 2*i and2*i+1; key offsets 2*j and2*j+1. allowed literal1/0 copies the Boolean decision. Compute both products, their direct sum, then division by divisor; no score+0.
5. `p_row_i`: inputs begin `i,Tk`, then for every j in ascending order append `scorej,allowedj` (2+2*Tk). scorej WORD, all other inputs VALUE. Outputs begin `max`; for each j append `shiftedj` ONLY when allowed, then `termj` for EVERY j; after the j loop append `denominator`, then `probability0` through `probability(Tk-1)` in order. All outputs WORD. Output count `2+2*Tk+a_i`, where a_i is allowed keys in row i. The actual platform max, term, denominator and probability words are copied; allowed shifted arguments functionally repeat the same subtraction. No forbidden shifted field, zero placeholder or exp exists.
6. `p_weighted_i_j_d`: inputs `i,j,d,probabilityOffset,valueOffset,storageOffset,outputOffset,allowed,probability,value,previous` (11); outputs `product,sum` (2). Last three inputs and both outputs WORD, others VALUE. Offsets are i*Tk+j,2*j+d,(i*Tk+j)*2+d,2*i+d. previous=+0 at j0 separately for d0,d1, otherwise the last saved sum for this output feature. product=P*V even for forbidden cells; sum=previous+product.
7. `finish`: inputs `mode,Tq,Tk` (3 VALUE). Outputs the complete ordered primary summary described below; numeric output coordinates WORD, everything else VALUE. No recomputation.

Thus helper frame-output aliases number `H=28+8*Tq+12*Tk+10*Tq*Tk+A`: encoder178+A; decoder108+A; cross140+A. Helper frame-input entries total600/334/462 for encoder/decoder/cross respectively; wrapper adds3. These are hand counts of the actual key lists above, not measurements.

### Primary root outputs, aliases and exact totals

The primary summary keys are exactly:

```text
mode,queryOrigin,keyValueOrigin,Tq,Tk,allowedPairs,outputRows,outputFeatures,sqrtCalls,expCalls,nativeElementaryCalls,frames,tensorCount,
output00,output01,output10,output11[,output20,output21 in encoder only]
```

The first13 are VALUE: mode/codes/lengths copy state/setup or actual tensor shapes; allowedPairs=expCalls=A; outputRows=Tq,outputFeatures=2,sqrtCalls=1,expCalls=A,nativeElementaryCalls=N,frames=51/29/39 by mode0/1/2,tensorCount=32. The next2*Tq keys copy output tensor WORDs at offset2*i+d unchanged; no rounded display input or real-ratio shortcut. Summary count S=13+2*Tq:19 encoder,17 decoder/cross.

Root `outputs` order is the complete primary summary first, then for EVERY frame in exact frame order and EVERY output key in that frame's insertion order append literal `frameId_key`. This includes `variant_setup_` aliases of all27 setup outputs, every projection/score/row/weighted output, the scale output and all `finish_` summary aliases. Nothing is silently overwritten: collision throws ordinary Error. The unchanged collector's `outputs` contains helper aliases H; after finish it contains H+S aliases, with no primary summary. Wrapper root outputs adds S independent primary entries, so total H+2*S: encoder216+A, decoder142+A,cross174+A. Full-mask defaults are225/145/180 keys. Alias roles exactly inherit each source output's VALUE/WORD role, including raw choice aliases versus raw numerical aliases.

Copies that must be bound individually by an independent verifier include: raw13→state/setup inputs/setup outputs/Raw/source tensors/projection operands; gain→every specified weight slot/projection operand; projection result→Q/K/V and all score/value operands; sqrt leaf→scale output/Divisor/every score divisor/NativeArguments; score→Scores/row operands; actual max→row output/Maxima/allowed native arguments; term→row output/Terms/native output; denominator→row output/Denominators and actual probability divisions; probability→row output/Probabilities/each weighted operand; product→weighted output/WeightedProducts; partial→weighted output/WeightedPartials/next previous; final partial→Output/primary coordinates/finish coordinates; every frame output→collector alias/root alias; each native leaf→NativeArguments/NativeKinds/native texts. WORD equality covers every numerical copy separately. VALUE roles do not authorize deleting or ignoring their fields.

### Complete ordered tensor inventory and exact provenance

Every ID is `p_` plus the suffix in this table; root uses `variant_`. `F8` means dtype literal `float64`, precision literal8; `I0` means `int32`, precision0; `B0` means `bool`, precision0. No tensor is omitted for any valid padding/gain combination. Literal axis names and order are shown verbatim. `N=1+A` is the actual native ledger length. Shape substitution by the earlier mode table gives every concrete mode shape; only the last two tensors' first dimensions vary with padding.

| # | suffix | shape | axes | dtype/precision | value role |
|---|---|---|---|---|---|
| 1 | Raw | [17] | [RawField] | F8 | offsets0,14,15,16 VALUE; offsets1..13 WORD |
| 2 | Query | [1,2,2] | [B,QueryPosition,D] | F8 | WORD |
| 3 | Memory | [1,3,2] | [B,MemoryPosition,D] | F8 | WORD |
| 4 | KeyValidity | [3] | [KeySlot] | I0 | VALUE |
| 5 | SourceOrigins | [2] | [SourceRole] | I0 | VALUE |
| 6 | QuerySource | [1,Tq,2] | [B,Tq,D] | F8 | WORD |
| 7 | KeyValueSource | [1,Tk,2] | [B,Tk,D] | F8 | WORD |
| 8 | QuerySourceOffsets | [Tq,2] | [Tq,D] | I0 | VALUE |
| 9 | KeyValueSourceOffsets | [Tk,2] | [Tk,D] | I0 | VALUE |
| 10 | WQ | [2,2] | [D,Dk] | F8 | gain WORD copies/literal +0 |
| 11 | WK | [2,2] | [D,Dk] | F8 | gain WORD copies/literal +0 |
| 12 | WV | [2,2] | [D,Dv] | F8 | gain WORD copies/literal +0 |
| 13 | QProducts | [Tq,2,2] | [Tq,Dk,InputFeature] | F8 | WORD |
| 14 | KProducts | [Tk,2,2] | [Tk,Dk,InputFeature] | F8 | WORD |
| 15 | VProducts | [Tk,2,2] | [Tk,Dv,InputFeature] | F8 | WORD |
| 16 | Q | [1,1,Tq,2] | [B,H,Tq,Dk] | F8 | WORD |
| 17 | K | [1,1,Tk,2] | [B,H,Tk,Dk] | F8 | WORD |
| 18 | V | [1,1,Tk,2] | [B,H,Tk,Dv] | F8 | WORD |
| 19 | Divisor | [1] | [Scalar] | F8 | WORD |
| 20 | ScoreProducts | [Tq,Tk,2] | [Tq,Tk,Dk] | F8 | WORD |
| 21 | Dots | [1,1,Tq,Tk] | [B,H,Tq,Tk] | F8 | WORD |
| 22 | Scores | [1,1,Tq,Tk] | [B,H,Tq,Tk] | F8 | WORD |
| 23 | Allowed | [1,1,Tq,Tk] | [B,H,Tq,Tk] | B0 | Boolean VALUE |
| 24 | Maxima | [1,1,Tq] | [B,H,Tq] | F8 | WORD |
| 25 | Terms | [1,1,Tq,Tk] | [B,H,Tq,Tk] | F8 | WORD; forbidden literal +0 |
| 26 | Denominators | [1,1,Tq] | [B,H,Tq] | F8 | WORD |
| 27 | Probabilities | [1,1,Tq,Tk] | [B,H,Tq,Tk] | F8 | WORD; forbidden +0 |
| 28 | WeightedProducts | [Tq,Tk,2] | [Tq,Tk,Dv] | F8 | WORD, including masked -0 |
| 29 | WeightedPartials | [Tq,Tk,2] | [Tq,Tk,Dv] | F8 | WORD |
| 30 | Output | [1,1,Tq,2] | [B,H,Tq,Dv] | F8 | WORD |
| 31 | NativeArguments | [N,2] | [Native,NativeField] | F8 | WORD inputs/outputs |
| 32 | NativeKinds | [N] | [Native] | I0 | VALUE sqrt0/exp1 |

Product storage is `(row*2+d)*2+inputFeature`; score/dot/term/P storage `i*Tk+j`; score product storage `(i*Tk+j)*2+feature`; weighted product/partial storage `(i*Tk+j)*2+d`; output storage `2*i+d`; native storage `2*occurrence+field`, field0=input,field1=output. The four-dimensional Q/K/V/output shapes express one actual head; no fake reshape/permutation is performed. Literal +0 weight offsets: WQ[1],WK[1],WK[2],WV[2]. Gain copies: WQ[0,2,3]←q; WK[0,3]←k; WV[0,1,3]←v. No gain-times-zero structural weights.

These are the exact provenance strings, one per numbered tensor above:

```text
1: Captured raw17 in texts.rawFields order. mode/key0/key1/key2 are VALUE; thirteen source/gain fields are binary64 WORD, including -0.
2: Unchanged raw query00,query01,query10,query11 words, including when inactive in encoder mode.
3: Unchanged raw memory00,memory01,memory10,memory11,memory20,memory21 words, including when inactive in decoder mode.
4: Captured positional key bits for the selected K/V origin; key2 is validated but inactive in decoder mode. VALUE.
5: Q-source then K/V-source codes: query=0,memory=1. VALUE; equal numbers do not merge origins.
6: Q source WORD copies: memory in encoder mode, query in decoder/cross modes.
7: K/V source WORD copies: query in decoder mode, memory in encoder/cross modes.
8: Raw17 VALUE offsets for each Q-source coordinate, in row-major order.
9: Raw17 VALUE offsets for each K/V-source coordinate, in row-major order.
10: Row-feature WQ=[[q,+0],[q,q]]: gain slots copy q WORD; structural zero is literal +0.
11: Row-feature WK=[[k,+0],[+0,k]]: gain slots copy k WORD; structural zeros are literal +0.
12: Row-feature WV=[[v,v],[+0,v]]: gain slots copy v WORD; structural zero is literal +0.
13: Actual Q projection product0,product1 for each query row/output feature; direct sum without an initial +0.
14: Actual K projection product0,product1 for each key row/output feature; direct sum without an initial +0.
15: Actual V projection product0,product1 for each key row/output feature; direct sum without an initial +0.
16: Actual Q direct sums from the declared Q origin; singleton batch/head axes require no permutation.
17: Actual K direct sums from the declared K/V origin; source row j uses offset 2*j+d.
18: Actual V direct sums from the declared K/V origin; every row remains computed under padding.
19: Actual single sqrt(2) output WORD, copied into every score division and the native ledger.
20: Actual score product0,product1 for every query/key pair, including forbidden pairs.
21: Direct product0+product1 WORD at offset i*Tk+j, without an initial +0.
22: Actual dot/divisor WORD for every query/key pair, including forbidden pairs; no shift or -Infinity sentinel.
23: Boolean key eligibility: key[j] AND (mode!=decoder OR j<=i). Keys only; query rows are retained.
24: Actual platform Math.max of allowed scores, including +0 preference on mixed-zero ties.
25: Actual platform exp outputs at allowed positions; forbidden positions are literal +0 with no exp call.
26: Actual platform Tk-ordered term sums from literal +0, copied without reassociation.
27: Actual platform term/denominator at every position; forbidden probabilities are +0.
28: Every actual P[i,j]*V[j,d] WORD at (i*Tk+j)*2+d; masked products can be -0.
29: Actual updated sum after every product, with independent +0-initialized feature accumulators; traversal i,j,d.
30: Final saved +0-initialized, ascending-key weighted sums; no output projection, bias, residual or normalization.
31: Ordered actual native input,output WORD copies. Exp inputs functionally reconstruct the identical subtraction; exp outputs are actual platform terms. No extra native call in serialization.
32: VALUE native kind codes in occurrence order: sqrt=0,exp=1; bind texts.nativeIds and texts.nativeKinds.
```

A hand count of all tensor cells, including Boolean/int cells, is `45+14*Tq+16*Tk+11*Tq*Tk+3*N`. For valid encoder n=1/2/3 memory keys it is246/255/264; cross n=1/2/3 gives196/202/208; decoder key1=0/1 gives158/161 independently of key2. These are source-derived counts, never claimed observed runtime totals.

### Exact frame label/equation/explanation literals

Templates below expand only the indicated decimal indices/name; ordinary punctuation, spacing and case are exact source strings. No mask/gain-dependent prose substitution occurs inside a frame.

```text
p_setup
label: Capture both sources after complete mask preflight
equation: Q=Xq*WQ; K=Xkv*WK; V=Xkv*WV; S=Q*K^T/sqrt(2); P=allowedSoftmax(S); O=P*V
explanation: All seventeen finite raw fields and their domains, then the ASCII prefix and every allowed row, are checked before this first frame. One attention sublayer is compared; padding excludes keys only and never removes a query.

p_project_name_i_d                 name=Q/K/V
label: ${name} row ${i}, feature ${d}: two products then their direct sum
equation: product0=x0*w0; product1=x1*w1; value=product0+product1
explanation: Source offsets address the selected origin; raw offsets address the complete raw17 record. Weight offsets address row-feature storage. There is no initial +0, bias, fused operation or zero-gain bypass.

p_scale
label: Compute the single key-width divisor
equation: divisor=sqrt(Dk)
explanation: One actual sqrt(2) is reused by every score division, including forbidden score cells.

p_score_i_j
label: Query ${i}, key ${j}: compute the finite score even when forbidden
equation: product0=q0*k0; product1=q1*k1; dot=product0+product1; score=dot/divisor
explanation: Both key-width coordinates contribute in order. The Boolean eligibility decision controls softmax, not whether this score is calculated. Division has no added shift or +0 stage.

p_row_i
label: Query ${i}: allowed-only stable softmax in key order
equation: max=Math.max(allowed scores); term[j]=allowed[j]?exp(score[j]-max):+0; denominator=fold(+0,terms); probability[j]=term[j]/denominator
explanation: The unchanged platform primitive prefers +0 on a mixed signed-zero maximum tie, exponentiates only allowed keys, adds all Tk terms from +0 and divides every term. Allowed shifted witnesses repeat its identical immutable subtraction; no extra exp is evaluated and forbidden shifts are absent.

p_weighted_i_j_d
label: Query ${i}, key ${j}, value feature ${d}: product then running sum
equation: product=probability*value; sum=previous+product
explanation: Each output feature starts at literal +0 and visits every key in ascending order. A forbidden +0 probability still multiplies its actual value, so a negative value can produce a saved -0 product. No slot is skipped.

finish
label: Read the saved attention output for every query
equation: output[i,d]=saved weighted sum after the last key; output length=Tq
explanation: Copy each actual output word and source-graph count after the complete sublayer. Source origin codes are query=0,memory=1. Counts describe this declared computation, not hardware timing, a full architecture or learned capability.
```

### Native IDs, occurrence order and evidence limitations

Every valid helper/native list starts with `{id:p_sqrt,kind:'sqrt',input:2,output:actual divisor}`. Then exactly one `{id:p_exp_i_j,kind:'exp',input:actual saved score-minus-max subtraction,output:actual platform term}` for each allowed pair in ascending i,j order. No forbidden leaf, deduplication, zero-gain bypass, extra native re-evaluation, class/readout/native-log/loss leaf exists. NativeArguments and NativeKinds store that same ordered ledger; texts bind IDs and kind names separately. The sqrt argument literal2 is a WORD native operand even though the frame's Dk metadata is VALUE.

Full-valid exact ID sequences, with prefix `p_` on every token:

```text
encoder: sqrt,exp_0_0,exp_0_1,exp_0_2,exp_1_0,exp_1_1,exp_1_2,exp_2_0,exp_2_1,exp_2_2
decoder: sqrt,exp_0_0,exp_1_0,exp_1_1
cross:   sqrt,exp_0_0,exp_0_1,exp_0_2,exp_1_0,exp_1_1,exp_1_2
```

For EVERY padding pattern, remove exactly those exp_i_j whose current K/V keyj bit is0; additionally decoder never has exp_0_1 or any j2 leaf. Keep surviving order, including equal-argument occurrences as distinct identities. The earlier eight-pattern table gives every resulting cardinality. sqrt always survives a valid mask. Invalid all-row preflight has no native leaf at all.

This source CAPTURES its own actual native leaves; it does not certify their accuracy against another backend. The independent authority must separately admit each leaf by exact ID/kind/input WORD, unchanged sqrt domain[1/4,4096] or exp[-256,0], positive finite output within4 ordered positive WORD steps of an isolated reference, and exp(±0)=exact+1, THEN replay every elementary RN operation and every copy with that same producer's leaves. Actual graph bounds |score|≤48 and shifted∈[-96,0] fit the unchanged scope under the admission premise. No cross-backend exact-native equality or V3 differentiated claim is made. Own-leaf CAP4 admission, all-copy replay and unknown-error tests remain UNRUN owner validation obligations.

### Complete ordered texts inventory and literal values

Helper texts has22 ordered keys; wrapper texts preserves those22 first and appends5, giving27. Arrays are ordinary frozen arrays; no omitted empty array. Neither padding nor a gain changes text key order, policy strings, mode/source labels or inactive-field lists. Padding changes only nativeIds/nativeKinds values through the exact ordered native subsequence defined above.

Keys1..13, in order:

```text
1 rawFields = ['mode','query00','query01','query10','query11','memory00','memory01','memory10','memory11','memory20','memory21','q','k','v','key0','key1','key2']
2 modeNames = ['Encoder self-attention','Decoder causal self-attention','Cross-attention']
3 modeName = modeNames[mode]
4 sourceNames = ['query','memory']
5 sourceRoles = ['Q','K/V']
6 querySource = mode0:'memory'; mode1:'query'; mode2:'query'
7 keyValueSource = mode0:'memory'; mode1:'query'; mode2:'memory'
8 inactiveFields = mode0:['query00','query01','query10','query11']; mode1:['memory00','memory01','memory10','memory11','memory20','memory21','key2']; mode2:[]
9 nativeIds = exact native id sequence (with full prefix) from the previous section
10 nativeKinds = ['sqrt',then exactly A copies of 'exp']
11 nativeFields = ['input','output']
12 projectionProductFields = ['product0','product1']
13 scoreProductFields = ['product0','product1']
```

Keys14..22 and exact string values:

```text
14 scopePolicy
One hand-set attention sublayer with B=H=1 and D=Dk=Dv=2. No complete encoder/decoder block, output projection, residual, normalization, FFN, loss, training, generation or cache is computed.

15 sourcePolicy
Encoder Q/K/V use all three memory rows. Decoder Q/K/V use both query rows. Cross Q uses both query rows and K/V use all three memory rows. Numeric equality never changes source identity; all inactive raw fields remain editable, captured and validated.

16 maskPolicy
key0/key1/key2 are key-position validity for the selected K/V source. Encoder/cross allow each valid memory key for every query. Decoder intersects query-key validity with j<=i; key2 is inactive. Padding never deletes query rows. An empty row faults before any frame, projection or native call.

17 arithmeticPolicy
Compute all Q, then K, then V in row/feature order with two products and one direct sum. Compute one sqrt(2), all scores in i,j order, all softmax rows in i order, then every weighted product and partial sum in i,j,d order. Score division has no added +0. Output accumulators start +0 separately for each feature.

18 softmaxPolicy
The unchanged platform stableSoftmax computes allowed-only Math.max with +0 tie preference, actual allowed exp terms, forbidden literal +0 terms, a Tk-ordered denominator starting +0 and every term/denominator probability. Forbidden finite scores remain saved; forbidden shifts and native occurrences are absent.

19 nativePolicy
Occurrence order is one sqrt(2), then exp for allowed i,j pairs in row/key order. Each exp input repeats the same subtraction of the immutable score and actual maximum used by stableSoftmax: a functional witness, not physical call interception. Each exp output copies the actual term; serialization performs no extra exp.

20 wordPolicy
Thirteen raw source/gain fields, their source and weight copies, every arithmetic result and native argument/output use binary64 WORD including -0. mode, key bits, dimensions, origins, offsets, counts and native kind codes use VALUE; mask tensors use Boolean VALUE. Gain slots copy words directly and structural weight zeros are literal +0. Forbidden terms/probabilities are +0; weighted products retain their computed signs.

21 storagePolicy
All storage is row-major. Active source/output offset is 2*row+d, score offset is i*Tk+j, projection product offset is (row*2+d)*2+inputFeature and weighted product/partial offset is (i*Tk+j)*2+d. Raw offsets identify the separate raw17 origins. All tensors have at most four axes.

22 inactivePolicy (mode0)
The four query controls are inactive numerically but still captured and validated. Padded memory rows remain Q rows.

22 inactivePolicy (mode1)
The six memory controls and key2 are inactive numerically but still captured and validated. key0 must be valid because query row0 cannot use a future key.

22 inactivePolicy (mode2)
Both source streams and all three key bits are active. A memory key j>i remains eligible when its key bit is valid; no causal rule is applied across streams.
```

Root-only appended values (literal wrapper prefix is `variant`):

```text
23 graphStages = ['Raw query rows','Raw memory rows','Selected Q source','Selected K/V source','Q projection','K projection','V projection','Every finite score','Allowed key mask','Stable attention probabilities','Weighted-value output']
24 graphTensorIds = ['variant_Query','variant_Memory','variant_QuerySource','variant_KeyValueSource','variant_Q','variant_K','variant_V','variant_Scores','variant_Allowed','variant_Probabilities','variant_Output']

25 tracePolicy
No wrapper frame precedes raw/prefix/all-row mask preflight. The first helper setup frame carries all raw17 fields. The unchanged decoderTrace factory captures finite operands once, checks nonempty unique IDs before operands and the 512 cap after operands, then saves detached frozen six-field frames. Every frame output appears as frameId_key in root outputs, without recomputing arithmetic.

26 summaryPolicy
mode, origins, dimensions, allowed-pair/native/frame/tensor counts and output sizes are VALUE. output00,output01 and later row coordinates are unchanged output WORD copies. All frame-output aliases retain their source VALUE or WORD role. Origin codes are query=0,memory=1; native kind codes are sqrt=0,exp=1.

27 validationPolicy
SOURCE IMPLEMENTATION ONLY. All tests, independent executable authority, canonical parity, typecheck, build, browser, accessibility and offline checks are UNRUN under the human FluxGeo hold. Public inventory adoption and validation belong to the owner; this record is not runtime acceptance.
```

### Guard order, exact errors and trusted collector semantics

`variantState` first validates ordinary/null prototype and exact own-key set; then obtains all17 descriptors and rejects any missing/accessor descriptor in declared order; then captures/finite-checks all17 descriptor values in declared order; ONLY THEN runs domain tests in that same order. Thus e.g an unused memory NaN beats an out-of-domain mode, and an accessor in any later raw field beats an earlier field's nonfinite value. The value record is never reread through getters. All descriptors may be non-writable/frozen; frozen defaults and null-prototype snapshots remain acceptable. Property enumeration order of the supplied object need not match RAW_FIELDS; capture/output order does.

`evaluateVariant` then checks prefix, builds the complete Boolean matrix, preflights every row in ascending i, then calls setup. All input/domain/prefix/mask faults happen before ANY trace access/addition or native call. No assertion that an unknown reflective Proxy trap or observer exception is a known NumericalFault. No numerical shortcut repairs an invalid row.

Exact local guard messages and codes:

```text
INVALID_INPUT: state must be a plain object.
INVALID_INPUT: state must have exactly mode, query00, query01, query10, query11, memory00, memory01, memory10, memory11, memory20, memory21, q, k, v, key0, key1, key2 as own fields.
INVALID_INPUT: state.${field} must be an own data field, not an accessor.
NONFINITE: state.${field} must be an actual finite number.
INVALID_INPUT: mode must be an integer in {0,1,2}.
INVALID_INPUT: ${key} must be an integer in {0,1}.                         key=key0/key1/key2
INVALID_INPUT: ${field} must be between -4 and 4.                         field=each of ten source fields
INVALID_INPUT: ${field} must be between -1 and 1.                         field=q/k/v
INVALID_INPUT: prefix must start with an ASCII letter and contain only ASCII letters, digits or underscores.
FULLY_MASKED_ROW: This query has no allowed keys; no probability distribution exists.
INVALID_INPUT: attention divisor must be positive.
INVALID_INPUT: softmax denominator must be positive.
INVALID_INPUT: allowed softmax terms must be positive.
```

The `${...}` placeholders above are exact source interpolation templates, not literal dollar/braces in emitted errors. Prefix is nonempty ASCII `[A-Za-z][A-Za-z0-9_]*`, checked without coercion; invalid raw/domain beats invalid prefix, invalid prefix beats empty mask. No default prefix is provided by the helper.

Local arithmetic `finite` throws NONFINITE with literal `${label} must be finite.` for these labels, in actual operation families:

```text
projection product0
projection product1
projection direct sum
attention divisor
score product0
score product1
score direct sum
scaled score
softmax maximum
softmax term
shifted logit
attention probability
weighted value product
weighted output sum
```

`stableSoftmax` is unchanged, and its relevant inherited exact errors remain:

```text
SHAPE_MISMATCH: A boolean allowed mask must match 1–64 logits.
SHAPE_MISMATCH: logits must be dense; index ${i} is missing.
NONFINITE: logit ${i} must be finite.
SHAPE_MISMATCH: allowed mask must be dense; index ${i} is missing.
INVALID_INPUT: Every mask entry must be boolean.
FULLY_MASKED_ROW: This query has no allowed keys; no probability distribution exists.
NONFINITE: shifted logit must be finite.
NONFINITE: softmax denominator must be finite.
```

The helper builds valid dense row/mask arrays itself; structural softmax faults are not newly exposed raw input shapes. Actual stableSoftmax checks denominator finiteness inside the primitive; the helper checks positivity, actual term finiteness/positivity, probability finiteness and max finiteness. Allowed native exp outputs cannot underflow for the admitted graph bounds; the positive-term guard remains present.

Unchanged `decoderTrace` is the only collector factory; its runtime export is reused by identity. It checks ID type/nonempty/uniqueness before capturing inputs/outputs, checks each actual finite numeric operand once via Object.entries (inputs before outputs), checks cap512 after capture, constructs the detached frozen frame, then appends/updates aliases. It does not append a partial failing frame or register its ID before successful capture/cap/snapshot. Its trusted structural observer contract is unchanged; arbitrary user-provided trace implementations are not hardened by this helper. Exact collector errors:

```text
INVALID_INPUT: Trace IDs must be nonempty and unique.
NONFINITE: ${id}.inputs.${key} must be an actual finite number.
NONFINITE: ${id}.outputs.${key} must be an actual finite number.
UNSUPPORTED_SIZE: At most 512 operations are supported.
```

A caller-supplied pre-populated collector has no blanket rollback for a later projection/native/observer failure; it retains its previously successful frames under the same house semantics. The stronger all-row mask failure case is special because no addition has occurred. Reusing a successful prefix on the same collector gives a duplicate setup-ID error before projections; a distinct valid prefix appends its ordinary whole sequence subject to the same cap. No worker modified any collector code.

The wrapper's only ordinary Error literal is `IV60 output aliases must be unique.`; it is rethrown, not converted to a fault. Wrapper catches ONLY the shared NumericalFault identity, returning its exact code/message in the three-field frozen fault result. Other errors, including native/observer/reflective exceptions, preserve identity.

All tensors call unchanged platform `tensor`; public validated shapes are bounded, dense and rank≤4, so the generic shape/axis errors are source-internal invariants rather than alternate user input routes. The inherited exact tensor guard templates are retained, with `id` the full tensor ID:

```text
SHAPE_MISMATCH: ${id}: name each of 1–4 axes uniquely.
SHAPE_MISMATCH: ${id} dimensions must be dense; index ${i} is missing.
SHAPE_MISMATCH: ${id} axes must be dense; index ${i} is missing.
SHAPE_MISMATCH: ${id}: each axis needs a unique name.
UNSUPPORTED_SIZE: ${id}: dimensions 1–64 and at most 4096 elements required.
SHAPE_MISMATCH: ${id}: storage does not match dimensions.
SHAPE_MISMATCH: ${id} values must be dense; index ${i} is missing.
NONFINITE: ${id}[${i}] must be finite.
```

Inherited snapshot TypeErrors, also unknown errors to the wrapper, are exactly `Trace values must be finite, plain JSON data.`, `Cyclic trace state is unsupported.`, `Copy typed arrays to plain arrays before tracing.`, `Sparse trace arrays are unsupported.` The new sources use only finite numbers, booleans, strings, dense ordinary arrays and plain records; snapshots neither serialize with JSON nor normalize -0. No newly authored root/fault/trace/tensor/native type or shared error adapter was introduced.

## Manual findings from the authored computation

These are manual source observations and exact-real arithmetic, not test/oracle results or native-WORD assertions. The independent closed FIRST remains the separate derivation; no old task59 result is used as new proof.

At unit gains the actual weight literals give query Q rows(1,0),(1,1), memory Q rows(1,0),(1,1),(2,1); query K rows(1,0),(0,1), V rows(1,1),(0,1); memory K rows(1,0),(0,1),(1,1), V rows(1,1),(0,1),(1,2). Each structural-zero multiplication is still performed. With s=1/sqrt2,r=exp(-s),t=exp(-2s) as REAL notation, cross scores are[[s,0,s],[s,s,2s]], encoder adds row[2s,s,3s], and decoder scores are[[s,0],[s,s]] with mask[[true,false],[true,true]].

Cross allowed terms are[1,r,1] then[r,r,1], with actual ordered-denominator structures `((+0+1)+r)+1` and `((+0+r)+r)+1`. The real output rows simplify to[2/(2+r),(3+r)/(2+r)] and[(r+1)/(2*r+1),(2*r+2)/(2*r+1)]. Encoder adds terms[r,t,1] and real output[(r+1)/(r+t+1),(r+t+2)/(r+t+1)]. Decoder output is[(1,1),(1/2,1)]. The source does NOT compute these simplified ratios, t as r*r, or scores as multiples of a rounded reciprocal; it saves actual native leaves and ordered products/sums.

The loop routing shows why query-row1-only edits preserve decoder/cross output0, while changing memory row2 can change cross output0 even though2>0. Unused source edits still change raw/setup/tensor evidence even if active numerical results stay unchanged. Decoder key0=0 fails before all projections/native calls irrespective of key1/key2 or zero gains. Encoder/cross with only key2 valid retain all query rows and compute every score/product; at default gains their real output rows select memory V2=(1,2). With key=(1,0,1), default cross row0 has terms[1,+0,1], probabilities[1/2,+0,1/2] and real output(1,3/2).

Zero q or k keeps the valid graph and makes real allowed scores tie; padding still excludes forbidden positions. Zero v keeps projections/softmax/native calls and every weighted product/partial, with actual signed zeros rather than forced real-zero replacements. Source(-0,-0),q=1 gives projection Q0 products(-0,-0), direct sum-0; an initial+0 would erase it. A valid forbidden key with V=-1 gives a computed +0*(-1)=-0 weighted product. The unchanged Math.max policy remains +0-preferential on mixed-zero allowed ties.

No unresolved concrete deviation from signed raw/mask/order/axes/direct-sum/native-capture requirements was identified in this bounded manual inspection. This is not an executed static checker, syntax/type verdict, independent acceptance or runtime review.

## Precise remaining work and bounded STOP

This lane's complete source and actual inventory are saved. Owner adoption of this candidate public inventory is still REQUIRED before other lanes finalize canonical/oracle/UI serialization. Parent adoption is NOT assumed. Lead must inspect the source, choose/adopt or correct exact metadata/counts/roles, and communicate the adopted schema to fresh bounded binding workers; this worker does not send app-thread messages, poll for adoption, delegate or continue into shared work.

Remaining work outside this exclusive lane:

1. Owner review/adoption of these actual APIs, frame/tensor/text/native inventories, literals, copies and error precedence; no source-acceptance counter change here.
2. Canonical producer bindings and strict zeroarg/default/fullreplacement/stdin/explicit-self-check CLI source against the adopted inventory. Exact resolved project closure3: new `code/python/p15/iv60.py`, new `variants_reference.py`, readonly `decoder_reference.py` generic fault/capture/freeze/prefix/collector/NumPy storage only; no old59 task/block/head/attention/check proof. Ordinary import/query must run zero implicit checks.
3. Independent oracle public binder/verify/explicit-check source and complete supplied-baseline-FIRST hooks, all copies/partial evidence, adversarial mutations, native CAP4 admission followed by exact RN replay with EACH producer's own leaves. Closure4: new `oracle/p15/iv60_exact.py`, new `variants_authority.py`, readonly `decoder_authority.py` generic support, readonly `oracle/p13/generalization_authority.py` generic RN support. No canonical/TS/NumPy import, old59 task adapter as60proof, native sqrt/exp oracle authority, generated public baseline or V3 forward-only differentiation claim. Unknown errors, duplicate/nonfinite/-0/integer/prefix/collector/cap512/CLI/-O refusal/direct-call graph obligations remain explicit.
4. Fresh UI binding and teaching adoption: actual TextLessonLab/inspector, 4choices+13numeric controls with mode-aware inactive notices, saved numerical graph/full-evidence fallback, exactly5 actual corrective graders, complete beginner lesson and THREE FULL raw Python panels in dependency order readonly support→new variants helper→new IV60 entry. No UI/MDX/Python/exercise source was written by this lane.
5. Lead-owned test source, fixtures/manifest/registry/curriculum/lesson integration, documentation/ledger adoption, independent final review and local Git checkpoint before IV61 application. Protected old kernels/IV59/IV08/IV25 and BooksI–III remain outside this worker's write set. No Git state, shared path, accepted count, registry, fixture or test was written here.
6. After separate human FluxGeo clearance only: actual import/syntax/closure/codegraph/guards/native admission/RN/all-copy/CLI/mutation/exercise checks, canonical↔TS parity, typecheck/build, browser/14-state/a11y/offline and whole-book validation. Every one remains UNRUN; no worker-provided expected-pass statement substitutes for evidence.

Exclusive changed paths, all written using `require_escalated` under explicit human source authorization in the one absolute Book cwd:

- `src/parts/p15/model/variants.ts`
- `src/parts/p15/model/iv60.ts`
- `documentation/parts/p15/B_AUTHOR_NOTES.md`

Known risks: no syntax/import/type/runtime/native/canonical/oracle/DOM verification has run; manual inventories/counts/literal transcriptions need owner review; leaf accuracy/CAP4/RN-copy proof is unestablished; collector trust and functional exp-argument reconstruction are deliberately inherited/disclosed. Source counts remain59/66,295exercises,14wholeParts. No license/publication/freeze/release/runtime-acceptance claim.

**ALL checks UNRUN. Zero nested agents; zero worker Git mutations; zero app-thread messages; zero waiting loops; no goal. STOP — bounded A60 model packet only.**

**IMPLEMENTATION COMPLETE — UNVALIDATED — OWNER VALIDATION REQUIRED**
