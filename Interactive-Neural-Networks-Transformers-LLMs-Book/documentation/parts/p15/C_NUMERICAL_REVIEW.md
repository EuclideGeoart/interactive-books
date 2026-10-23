# IV61 independent actual numerical source review — Role E

2026-10-23. Exclusive write: this document. Human supplied baseline: SOURCE60/66, 300 exercises, 14 whole Parts, actual IV60 checkpoint `1858e6ebf507d060f77bdbad7cb20c52a61182c4`; runtime0. No acceptance increment, owner adoption, Git operation or implementation write by this reviewer. Zero nested agents.

## Independent FIRST — saved before any IV61 producer/canonical/oracle read

Read fully: Book AGENTS, master assignment, dispatch template, signed p15c, full C_OWNER_DERIVATION including its final signature/corrections, and CLOSED C_FIRST_PREPARATION through its STOP. Read the exact IV61 entries in canonical and dossier curricula, numerical tensor contract and dossier validation policy. Curriculum: IV-61 / p15, Multi-Query and Grouped-Query Attention, slug multi-query-and-grouped-query-attention, prerequisites IV-29/IV-50; both Hq/Hkv vary, shared KV are not independent per-query projections. Latest signed section supersedes preparation-history statuses. No IV61 implementation, canonical, oracle, fixture, UI or test consulted before this FIRST.

Scope after FIRST: whole actual grouped.ts and iv61.ts as literal text; only necessary unchanged softmax/tensor/snapshot/generic decoderTrace definitions and actual author inventory. Any discrepancies belong here for the owner. No implementation repairs, invented binding schema, adoption or runtime evidence. All checks UNRUN under FluxGeo HOLD.

### Projection and mapping derived independently

X has rows (1,+0),(+0,1). Every projection coordinate is p0=X[i,0]*W[0,d], p1=X[i,1]*W[1,d], u=p0+p1 DIRECTLY, y=u*gain. At unit gains these yield the disclosed rows; the first row has products (W[0,d], signed zero from W[1,d]), second row the reverse. No starting +0, reassociation, gain-inside-weight, zero-work removal or bias. Q bank has two identical rows per head: (1,0),(0,1),(1,1),(1,-1). KV banks by group:

| g | K0; K1 | V0; V1 |
| --- | --- | --- |
| 0 | (1,0); (0,1) | (1,0); (0,1) |
| 1 | (1,1); (1,-1) | (2,0); (0,2) |
| 2 | (1,0); (-1,1) | (1,2); (2,-1) |
| 3 | (0,1); (1,0) | (-1,1); (1,1) |

For G=Hq/Hkv, h=gG+u uniquely with 0<=u<G; hence floor(h/G)=g, each group gets G consecutive heads, every h occurs once. BOTH K and V must use g. All eight valid pairs/maps: 1/1:[0]; 2/1:[0,0]; 2/2:[0,1]; 3/1:[0,0,0]; 3/3:[0,1,2]; 4/1:[0,0,0,0]; 4/2:[0,0,1,1]; 4/4:[0,1,2,3]. At 1/1 MHA and MQA coincide. Invalid 4/3 or 3/2 cannot be repaired by rounding.

Join J[i,h*2+d]=OHeads[h,i,d] copies each feature once. Euclidean division of the joined feature by 2 recovers h,d, proving a bijection. Source offset (h*2+i)*2+d differs from destination (i*Hq+h)*2+d. Width is 2Hq, unaffected by KV sharing. No head averaging, projection or residual is present.

### All default heads/rows — manual REAL worksheet

Use s=1/sqrt(2), r=exp(-s), t=exp(-2s), so 0<t<r<1. These denote exact reals, not evaluated binary64 words. Each dot is p0+p1; divide that result by sqrt(2). The following nine head/group paths cover all three four-head modes and all smaller valid pairs (smaller pairs select the relevant first paths).

| h,g | key0 products -> dot | key1 products -> dot | scores |
| --- | --- | --- | --- |
| 0,0 | (1,0)->1 | (0,0)->0 | (s,0) |
| 1,0 | (0,0)->0 | (0,1)->1 | (0,s) |
| 2,1 | (1,1)->2 | (1,-1)->0 | (2s,0) |
| 3,1 | (1,-1)->0 | (1,1)->2 | (0,2s) |
| 2,0 | (1,0)->1 | (0,1)->1 | (s,s) |
| 3,0 | (1,0)->1 | (0,-1)->-1 | (s,-s) |
| 1,1 | (0,1)->1 | (0,-1)->-1 | (s,-s) |
| 2,2 | (1,0)->1 | (-1,1)->0 | (s,0) |
| 3,3 | (0,-1)->-1 | (1,0)->1 | (-s,s) |

At row1 key1=1, both keys are allowed. Every denominator folds E0,E1 from +0, in order; each probability is its term divided by this folded denominator, not a positive-exponential symbolic substitute.

| mode h,g | maximum; shifts | E0,E1; Z=(+0+E0)+E1 | P0,P1 | key0 value products; key1 value products | O row1 |
| --- | --- | --- | --- | --- | --- |
| GQA 0,0 | s;(0,-s) | 1,r;1+r | 1/(1+r),r/(1+r) | (P0,0);(0,P1) | (1,r)/(1+r) |
| GQA 1,0 | s;(-s,0) | r,1;r+1 | r/(r+1),1/(r+1) | (P0,0);(0,P1) | (r,1)/(1+r) |
| GQA 2,1 | 2s;(0,-2s) | 1,t;1+t | 1/(1+t),t/(1+t) | (2P0,0);(0,2P1) | (2,2t)/(1+t) |
| GQA 3,1 | 2s;(-2s,0) | t,1;t+1 | t/(t+1),1/(t+1) | (2P0,0);(0,2P1) | (2t,2)/(1+t) |
| MQA 0,0 | s;(0,-s) | 1,r;1+r | 1/(1+r),r/(1+r) | (P0,0);(0,P1) | (1,r)/(1+r) |
| MQA 1,0 | s;(-s,0) | r,1;r+1 | r/(r+1),1/(r+1) | (P0,0);(0,P1) | (r,1)/(1+r) |
| MQA 2,0 | s;(0,0) | 1,1;2 | 1/2,1/2 | (P0,0);(0,P1) | (1/2,1/2) |
| MQA 3,0 | s;(0,-2s) | 1,t;1+t | 1/(1+t),t/(1+t) | (P0,0);(0,P1) | (1,t)/(1+t) |
| MHA 0,0 | s;(0,-s) | 1,r;1+r | 1/(1+r),r/(1+r) | (P0,0);(0,P1) | (1,r)/(1+r) |
| MHA 1,1 | s;(0,-2s) | 1,t;1+t | 1/(1+t),t/(1+t) | (2P0,0);(0,2P1) | (2,2t)/(1+t) |
| MHA 2,2 | s;(0,-s) | 1,r;1+r | 1/(1+r),r/(1+r) | (P0,2P0);(2P1,-P1) | (1+2r,2-r)/(1+r) |
| MHA 3,3 | s;(-2s,0) | t,1;t+1 | t/(t+1),1/(t+1) | (-P0,P0);(P1,P1) | (1-t,1+t)/(1+t) |

Every O component is ((+0+key0product)+key1product). MHA head3 second coordinate is REAL1; that simplification is not a bitwise guarantee. GQA head1 and head3 denominator order is respectively r then1 and t then1; do not infer RN order from commuted REAL denominators in the output column.

At row0, the raw/scaled pairs above still ALL exist, including forbidden key1. Allowed maxima for GQA heads0..3 are (s,0,2s,0); MQA (s,0,s,s); MHA (s,s,s,-s). All allowed shifts are zero, terms (1,+0 masked), ordered denominator ((+0+1)+0), P=(1,+0). No key1 shift or exp leaf exists. Actual value products and sums by group are: g0 (1,0)+(0,0)->(1,0); g1 (2,0)+(0,0)->(2,0); g2 (1,2)+(0,-0)->(1,2); g3 (-1,1)+(0,0)->(-1,1), each feature starting +0. The g2 masked negative-zero product is real work. GQA row0 join [1,0,1,0,2,0,2,0]; MQA [1,0,1,0,1,0,1,0]; MHA [1,0,2,0,1,2,-1,1]. Row1 joins concatenate the four row1 O vectors above in h,d order.

Wrong modulo at 4/2 maps h1 to g1 rather than g0: row0 becomes (2,0) instead of (1,0); row1 becomes (2,2t)/(1+t) instead of (r,1)/(1+r). The first coordinates respectively exceed1 and are below1. Endpoints alone cannot expose this bug.

### Masks, ordering, native arguments, signed zero and roles

Raw order: Hq,Hkv,elementBytes,q0..q3,k0..k3,v0..v3,key0,key1. Capture ALL17 own ordinary/null-prototype data descriptors before reading ALL17 values; all finite checks precede domain checks, which precede divisibility, ASCII prefix, then whole-mask preflight. Inactive gains still validate. key0=0 empties row0 for every head and must fail before collector/native/projection mutation. key1=0 leaves both rows singleton for every head: select group V0, but retain forbidden scores and masked multiplication/addition work. Prefix error precedes mask error; invalid pair precedes prefix.

Occurrence order: once-captured state; all Q h,i,d, then all K g,i,d, then all V g,i,d projections; one sqrt(2); all raw/scaled scores h,i,j; all softmax rows h,i with allowed exp j ascending; all weighted contractions h,i,j,d starting separate +0 accumulators; final indexed join i,h,d. No Hq-expanded KV cache, repeated group projection or callback-driven reread. Native leaves: one sqrt then Hq*(2+key1) exp, total 1+Hq*(2+key1), independent of Hkv. key1=1 totals 4,7,10,13 for Hq1..4; key1=0 totals 3,5,7,9. Active Q,K coords abs<=1, V<=2, direct dots abs<=2. Under admitted sqrt2>1, scores within [-2,2], allowed shifts within [-4,0], inside generic exp domain. Reconstructed exp operands must use immutable saved operands and returned actual terms; this is a functional witness, no physical libm interception/word parity claim.

WORD: gain offsets3..14, computed arithmetic including computed zeros, saved native inputs/outputs and every numerical copy. VALUE: choice offsets0,1,2,15,16, indices/dimensions/map/counts/structural masks and forbidden literal+0 slots. A computed value equal to an integer is still WORD. Static constants need their declared context; do not coerce computed -0 to structural +0. q0=-0 makes both coordinates of Qh0 -0, with key0 direct dot (-0)+(-0)=-0; initializing that dot at +0 erases the sign. q2=-0 in GQA gives row1 scores (-0,+0), unchanged Math.max must select +0, reconstructed exp arguments (-0,+0). exp outputs are +1 under the prescribed authority. Trace/native/tensor/text copies and output alias equality require later full actual binding.

### Storage versus representation

NK=4Hkv, NV=4Hkv, total8Hkv for B1,T2,Dk=Dv2; add K and V once, then multiply analytical elementBytes. By Hkv1..4, logical elements are8,16,24,32; bytes at2 are16,32,48,64; at4 are32,64,96,128; at8 are64,128,192,256. Hkv3 occurs only at3/3. Q activation4Hq, bank weights, evidence copies, scores/output/metadata/overhead/traffic are excluded. All actual cache/scalar arithmetic remains binary64 at every byte choice. No FP16 cast, quantization, measured memory or speed, quality guarantee or arbitrary-MHA compression follows. No V3 derivative applies to this forward-only task.

FIRST saved. Subsequent actual-source audit and precise remaining bindings follow below; no guessed public frame/tensor inventory has been adopted.

## Final role reconciliation — supersedes FIRST literal-zero ambiguity

The human/owner clarified the final actual A schema after the independent FIRST: **EVERY float64 tensor cell is WORD except Raw's five choice offsets0,1,2,15,16.** This explicitly supersedes FIRST's phrase assigning VALUE to “structural masks and forbidden literal+0 slots” wherever that phrase could mean numeric float64 zero cells. It does NOT authorize accepting a negative-zero replacement for a required positive-zero word.

In particular, masked Terms and Probabilities are literal **+0 WORD**, and all their numeric frame/weighted-input/root-alias copies must preserve +0; -0 must be rejected there. Fixed float64 X/WQBank/WKBank/WVBank constants, including every zero, are WORD; structural bank zeros are +0 WORD. Their selected projection scalar inputs are WORD too. Computed projection/score/product/partial zeros retain their actually computed sign and remain WORD, even if their real value or displayed value is zero. Allowed, HeadToGroup, AllowedCoordinates, CacheCounts and NativeKinds are int32 VALUE cells; they do not weaken float64 zero matching. NativeArguments input2 is also WORD, while sqrt-frame input Dk is VALUE2. Raw choices are the only float64-cell VALUE exceptions. Frame indices/dimensions/decisions/counts remain VALUE; every numerical arithmetic output and its aliases remain WORD. This is a correction to this review's earlier role wording, not a requested implementation repair.

## Actual-source audit and evidence boundary

**SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED** applies ONLY to the complete literal source of `src/parts/p15/model/grouped.ts` (lines1–194) and `src/parts/p15/model/iv61.ts` (lines1–47), and the necessary unchanged definitions described here. These are text/manual deductions, not executed observations. The complete replacement `C_AUTHOR_NOTES.md` was read, with its tool-truncated middle recovered by one bounded text excerpt. The final note was reconciled AFTER my own source arithmetic above and below, not used to choose the formulas. It states owner adoption pending; no adoption document was sought, invented or written here. No canonical61/oracle61/fixture/UI/test source was read. No waiting loop occurred.

Necessary support inspected as text: platform `finite`, NumericalFault, tensor and stableSoftmax definitions in `src/platform/numerics.ts`; `snapshot` in `src/platform/trace.ts`; generic DecoderNative/DecoderTrace types and `decoderTrace` plus its numeric validation in `src/parts/p15/model/decoder.ts`; TextResult type in `src/parts/p09/model/text.ts`. Some adjacent support source was visible in bounded reads; no old decoder/block/attention task was invoked or used as IV61 proof. No old head kernel was expanded. Neither absence of protected changes elsewhere nor branch/tree state was Git-verified by this lane; this role wrote only its assigned report.

### Actual guards, capture and failure precedence

`grouped.ts:22` implements exact ordinary/null-prototype own-field capture; `:24` includes symbol/nonenumerable own keys in the set check. `:26` saves all descriptor objects before the descriptor validation pass; `:31` reads finite numbers from those saved descriptor values, never via original-property getters. Every finite check completes before the ordered domain loop at `:36`. All inactive gains participate. `:46` applies cross-field constraints only after every domain check; `:47` returns a frozen detached captured state. Key0=0 is legal for groupState alone but makes evaluateGrouped unavailable. Key1=-0 is VALUE-zero and follows the key1=0 branch without changing the captured Raw word. Negative-zero Hq/Hkv fail their positive domain.

`evaluateGrouped` captures the original state once at `:55`, validates ASCII prefix at `:56`, and preflights the mask at `:58` BEFORE first collector call at `:69`, projections at `:86` or sqrt at `:89`. For every potential successful state, every h,i row has a valid key; on the first impossible row it throws the exact inherited FULLY_MASKED_ROW message, with no collector mutation. Constructing an empty wrapper collector at `iv61.ts:16` introduces no trace frame. Invalid dormant/nonfinite gain wins over a dimension-domain error; bad descriptor wins over finite checking; all domains win over divisibility; divisibility wins over prefix; prefix wins over mask. Within each pass declared raw order determines the error. No clamping/coercion/default merge or missing-field repair occurs.

Actual error literals/grammars were reconciled against A's full inventory: `state must be a plain object.`; exact own raw17 field list; `state.${field} must be an own data field, not an accessor.`; NONFINITE `state.${field} must be an actual finite number.`; integer1..4, byte2/4/8, gain[-1,1], keybit0/1 domain messages; `Hq must be divisible by Hkv, with Hkv no greater than Hq.`; ASCII-prefix message; and `This query has no allowed keys; no probability distribution exists.`. Stage finite labels for projection products/sum/gain, sqrt, score products/dot/score, shifted score and weighted product/sum match actual arithmetic sites. No count computation can overflow in the small admitted domain.

The exact generic factory alias at `grouped.ts:49` preserves decoderTrace identity and arity0. `decoder.ts:85` returns ordered outputs,steps,add; duplicate/empty ID fails before operands, inputs then outputs are captured once, and the512 cap applies after operand capture. Frames are detached frozen six-key records. Preflight failures preserve an existing collector. Append failures after valid preflight may preserve prior appended work: no transactional rollback is promised. Structural trust of a supplied trace observer is retained; it is not a new untrusted callback API. `iv61.ts:44` catches only NumericalFault into exact status,code,reason; ordinary alias/snapshot/reflection programmer errors propagate. These limits match A's inventory rather than being hidden by a generic unavailable catch.

### Actual numerical order and branch coverage

Fixed bank words at `grouped.ts:17`–`:20` match the independent matrices, including all four matrices per bank and literal+0 zeros. `:68` uses floor(h/(Hq/Hkv)); score lookup `:97` and weighted lookup `:125` both use that same g. The contiguous proof and wrong-modulo counterexample in FIRST therefore apply directly, including the odd3/1 and3/3 branches.

Projection loops `:75` have n,i,d order, two separate products, direct addition and gain last at `:77`–`:78`. Calls `:86`–`:88` compute all active Q then all active K then all active V once. Only q uses Hq; shared k/v use Hkv. The actual basis arithmetic is retained at every gain, including zero. Q/K/V array lengths respectively4Hq,4Hkv,4Hkv; no expanded per-query KV storage is constructed.

One Math.sqrt(2) at `:89` feeds every `dot/divisor` at `:99`. Scores iterate all h,i,j at `:95`, even forbidden cells. Each has two products and one DIRECT sum, preserving the q0=-0 witness. Softmax begins only at `:106` after every score is saved. The unchanged primitive (`numerics.ts:59`) validates both logits, takes Math.max over allowed candidates, computes allowed exponentials in ascending key order, and reduces terms from +0 including masked+0. It returns term/denominator at each position; a masked+0 divided by the finite positive denominator remains +0. Row-output equation shorthand does not create a masked exp or a negative-infinity surrogate. No forbidden shifted/native placeholder appears in the saved data.

Each exp input witness at `grouped.ts:111` repeats precisely the unchanged primitive's score-minus-max subtraction on immutable scalar operands; its output at `:113` is the actual returned term. No exp is called by this witness or serialization. This supports conditional numerical authority/copy binding, not physical interception, hardware attestation or native word parity. At q2=-0, Math.max(+0,-0) behavior is preserved; there is no first-element max shortcut losing the positive-zero tie preference.

Weighted loops `:122`–`:132` run h,i,j,d with two literal+0 accumulators. Every probability*originalSharedV and previous+product executes, including masked negative-zero products; no early mask/gain bypass is present. Each j1 partial becomes HeadOutputs in h,i,d order. `:135`–`:140` joins in i,h,d using different source/destination offsets, retaining all 2Hq features without arithmetic on the copied word. This implements the bijection in FIRST, rather than an invalid plain reshape. Cache computation `:142`–`:147` adds K/V exactly once, then multiplies bytes; Q and dense-score counts are separate.

The nine independent default paths in FIRST cover every h,g selected by the eight valid pairs. All key0=1/key1=0 cases keep both queries and all heads, yield each selected group's V0 over the reals, retain both score cells and all weighted products, and simply omit row1 key1 exp/shift fields. Both choices with key0=0 fail before numerical work. All three byte choices affect captured raw/size evidence only. Twelve finite gains, including dormant gains, cannot alter loop/schema inventories; active gains change the actual arithmetic at their specified projection stage. No fixture decimal or binary64 closed-form equality was inferred from the REAL table.

Bounds are independent of Hq/Hkv: the basis projections select fixed coordinates before multiplying gains, Q/K abs<=1 and V abs<=2; direct score products abs<=1 and dots abs<=2. Admitted sqrt2>1 gives score abs<=2; RN subtraction stays in [-4,0] after allowed maximum selection. Stable exp0 supplies an exact +1 term; the folded denominator is positive. Its exact-real ceiling is2, while a conservative ceiling under the CAP4 admitted-word model is strictly below3; see the owner/F2 erratum below. Exp arguments lie well inside the generic [-256,0] domain, with no exponential overflow/underflow in this bounded range. P abs<=1; each weighted product abs<=2 and each two-term partial abs<=4, so there is no missed ordinary finite-intermediate hazard in the admitted input box. Finite guards remain in source and malformed/adversarial native behavior is not claimed validated.

### Complete tensor/axis/cell audit from the actual list

Let H=Hq, K=Hkv, c=key1 for defined evaluations, A=H(2+c) allowed exp cells, N=1+A native leaves. The table below was derived directly from `grouped.ts:149`–`:178`. F=float64/precision8, I=int32/precision0. These are display precisions; all actual arithmetic stays binary64. IDs are the supplied prefix plus underscore/suffix, with literal grouped in the wrapper. Every tensor has ordered keys id,shape,axes,dtype,values,provenance,precision. All dimensions are positive, ranks1–4, distinct axis names; the largest single tensor has64 cells and the largest axis length is17. All stay within unchanged tensor limits1..64/4096 (`numerics.ts:30`).

| # | Suffix | Shape | Axes in order | Type/cells |
| --- | --- | --- | --- | --- |
| 1 | Raw | [17] | RawField | F/17; five choices VALUE, twelve gains WORD |
| 2 | X | [1,2,2] | B,T,Din | F/4 |
| 3 | WQBank | [4,2,2] | QueryHeadBank,Din,Dk | F/16 |
| 4 | WKBank | [4,2,2] | KVGroupBank,Din,Dk | F/16 |
| 5 | WVBank | [4,2,2] | KVGroupBank,Din,Dv | F/16 |
| 6 | HeadToGroup | [H] | Hq | I/H |
| 7 | QProjection | [H,2,2,4] | Hq,Tq,Dk,ProjectionField | F/16H |
| 8 | KProjection | [K,2,2,4] | Hkv,Tk,Dk,ProjectionField | F/16K |
| 9 | VProjection | [K,2,2,4] | Hkv,Tk,Dv,ProjectionField | F/16K |
| 10 | Q | [1,H,2,2] | B,Hq,Tq,Dk | F/4H |
| 11 | KCache | [1,K,2,2] | B,Hkv,Tk,Dk | F/4K |
| 12 | VCache | [1,K,2,2] | B,Hkv,Tk,Dv | F/4K |
| 13 | ScoreEvidence | [H,2,2,3] | Hq,Tq,Tk,ScoreField | F/12H |
| 14 | Scores | [1,H,2,2] | B,Hq,Tq,Tk | F/4H |
| 15 | Allowed | [1,H,2,2] | B,Hq,Tq,Tk | I/4H |
| 16 | RowMaxima | [1,H,2] | B,Hq,Tq | F/2H |
| 17 | AllowedCoordinates | [A,3] | AllowedCell,IndexField | I/3A |
| 18 | Shifted | [A] | AllowedCell | F/A |
| 19 | Terms | [1,H,2,2] | B,Hq,Tq,Tk | F/4H |
| 20 | Denominators | [1,H,2] | B,Hq,Tq | F/2H |
| 21 | Probabilities | [1,H,2,2] | B,Hq,Tq,Tk | F/4H |
| 22 | WeightedProducts | [H,2,2,2] | Hq,Tq,Tk,Dv | F/8H |
| 23 | WeightedPartials | [H,2,2,2] | Hq,Tq,Tk,Dv | F/8H |
| 24 | HeadOutputs | [1,H,2,2] | B,Hq,Tq,Dv | F/4H |
| 25 | Joined | [1,2,2H] | B,Tq,JoinedFeature | F/4H |
| 26 | CacheCounts | [6] | CacheField | I/6 |
| 27 | NativeArguments | [N,2] | Native,NativeField | F/2N |
| 28 | NativeKinds | [N] | Native | I/N |

All F cells have the WORD rule stated in final reconciliation. Equal Tq/Tk lengths do not collapse their names. Rank4 projection/score/weighted evidence omits the singleton B only; its field axes describe actual saved products/results. No Hkv axis replaces Hq in query-specific tensors. CacheCounts does not count banks/evidence. The three banks remain full regardless of active H/K. AllowedCoordinates has h,i,j triples in allowed h,i,j order and no sqrt row. NativeKinds gives sqrt0 then exp1; NativeArguments interleaves input,output. All28 provenance literals in final A note were manually matched to actual tensor construction, including the functional-witness, masked-zero, byte-assumption and omission-of-B disclosures; no provenance repair identified.

### Frames, aliases, root schemas, exact source counts

Actual frame order is map(H), Qprojection(4H), Kprojection(4K), Vprojection(4K), sqrt(1), scores(4H), rows(2H), weighted(8H), join(4H), cache(1); wrapper finish adds1. Thus helper frames=23H+8K+2, root=23H+8K+3. Even maximum4/4 root127 is under512 with a fresh collector. Existing external frames consume their own budget; there is no hidden cap reset.

Ordered input/output schemas, directly reconciled with trace.add sites:

| Frame family | Inputs | Outputs |
| --- | --- | --- |
| p_map_h | h,Hq,Hkv,groupWidth | group |
| p_q/k/v_n_i_d | n,i,d,x0,x1,w0,w1,gain | product0,product1,unscaled,value |
| p_sqrt | Dk | divisor |
| p_score_h_i_j | h,g,i,j,q0,q1,k0,k1,Dk,divisor | product0,product1,dot,score |
| p_row_h_i | h,g,i,score0,score1,allowed0,allowed1 | max,shifted0,[shifted1],term0,term1,denominator,probability0,probability1 |
| p_weighted_h_i_j_d | h,g,i,j,d,probability,value,previous | product,sum |
| p_join_i_h_d | i,h,d,sourceOffset,destinationOffset,value | value |
| p_cache | B,Tq,Tk,Hq,Hkv,Dk,Dv,elementBytes | keyElements,valueElements,totalElements,logicalBytes,queryElements,scoreCells |
| finish | Hq,Hkv,joinedWidth,keyElements,valueElements,totalElements,logicalBytes,queryElements,scoreCells | fourteen summary fields below |

The slash in projection family above abbreviates three distinct IDs, not a literal slash. shifted1 exists only for i1,c1; shifted0 always exists in defined evaluations. Every frame has exactly id,label,equation,explanation,inputs,outputs. Map/cache/finish fields are VALUE. Projection indices n,i,d VALUE and other operands/results WORD; sqrt Dk VALUE, divisor WORD; score indices h,g,i,j and Dk VALUE, other scalars WORD; row indices/allowed flags VALUE, scores and all outputs WORD, INCLUDING masked numeric zeros; weighted indices VALUE and other operands/results WORD; join indices/offsets VALUE, value WORD.

Exact primary root outputs in order: Hq,Hkv,joinedWidth,keyElements,valueElements,totalElements,logicalBytes,queryElements,scoreCells,sqrtCalls,expCalls,nativeElementaryCalls,frames,tensorCount. All14 VALUE, copied/count-derived as actual wrapper `iv61.ts:19`–`:27` states. Root aliases then enumerate each saved frame's output keys in frame/key insertion order as `${step.id}_${key}`, including finish's14 aliases. They inherit each output's WORD/VALUE role. Family prefixes and bounded index tuples make aliases distinct; none equals a primary name. The guard at `iv61.ts:39` remains an ordinary Error if that invariant is broken.

My independent field arithmetic: map H; projection16H+32K; sqrt1; scores16H; row outputs12H+A=(14+c)H; weighted16H; join4H; cache6. Helper aliases=(67+c)H+32K+7; root aliases add14; root output keys add another14, giving35+(67+c)H+32K. Tensor cell sum is75 fixed (17+4+48+6), plus77H,40K,4A,3N; substituting N=1+A gives78+77H+40K+7A. Helper/root texts15/20, tensors28. These formulas were derived from the literal source before consulting final A inventory; the final A tables agree.

| H/K | Root frames | N for c0/c1 | Tensor cells c0/c1 | Root output keys c0/c1 |
| --- | --- | --- | --- | --- |
| 1/1 | 34 | 3/4 | 209/216 | 134/135 |
| 2/1 | 57 | 5/7 | 300/314 | 201/203 |
| 2/2 | 65 | 5/7 | 340/354 | 233/235 |
| 3/1 | 80 | 7/10 | 391/412 | 268/271 |
| 3/3 | 96 | 7/10 | 471/492 | 332/335 |
| 4/1 | 103 | 9/13 | 482/510 | 335/339 |
| 4/2 | 111 | 9/13 | 522/550 | 367/371 |
| 4/4 | 127 | 9/13 | 602/630 | 431/435 |

These are manual source counts, not program counts, executable evidence, expected binary64 fixture words or acceptance increments. Hq/Hkv and key branches account for all discrete inventory changes. elementBytes and all gains cannot change these schemas/counts; key0=0 has no defined result.

Helper key order is state,output,natives,tensors,texts. groupState/default order is raw17. Native record order id,kind,input,output matches actual push literals. Defined wrapper order status,outputs,steps,tensors,texts; unavailable status,code,reason. Wrapper exposes no separate state/output/natives key. `grouped.ts:192` snapshot-detaches state/native/tensor/text data; `:193` explicitly selects its output from the SAVED tensor array, preserving helper.output===that saved Joined record. This is an identity claim within one returned helper object, not across independent snapshots. Wrapper `iv61.ts:42` independently detaches/freeze-copies outputs,frames,tensors,texts.

### Complete native and copy/word reconciliation

Native0 is p_sqrt(kind sqrt,input2 WORD,saved divisor WORD). In each h, the exp IDs are p_exp_h_0_0,p_exp_h_1_0, and only c1 p_exp_h_1_1, in this order. There is no p_exp_h_0_1. N=1+H(2+c) is independent of K and byte choice. No Math.sqrt/exp occurs in tensor/text/root serialization. Helper natives contain all four ordered fields; wrapper retains the full ledger through native tensors and text arrays.

For allowed-cell ordinal e, native ordinal e+1 binds Shifted[e], native.input, NativeArguments[2(e+1)], row.outputs.shiftedj and its alias to the saved score-minus-max subtraction. Output binds native.output, NativeArguments[2(e+1)+1], Terms[(h*2+i)*2+j], row.outputs.termj and alias. The divisor binds sqrt output/alias, NativeArguments[1], helper native0.output, and each4H score.inputs.divisor. Root has4H+3 named divisor-word locations. Native input2 WORD and frame Dk VALUE2 are deliberately different comparison contexts.

All numerical copy chains were traced to source, not only the natives:

- Raw gains/state -> active projection gains; dormant gain state/Raw retained without projection. X/bank tensors -> selected scalar projection x/w words, with literal+0 enforced. Each projection product/unscaled/value -> matching four-field evidence coordinate -> frame output/alias; value also -> Q/KCache/VCache, then all relevant score or weighted input copies.
- Scores and all ScoreEvidence fields -> respective frame output/alias; scaled scores -> row inputs even when forbidden. HeadToGroup VALUE -> map output/alias and g fields of both key/value paths. Each selected maximum -> RowMaxima,row output/alias, then exact shifted witness subtraction. Terms,denominators,P -> corresponding tensor, row output/alias; each P then appears in both d weighted inputs. Forbidden Terms/P and their numeric copies are +0 WORD, NOT absent and NOT VALUE-zero.
- VCache word -> every mapped head/query weighted.inputs.value. Weighted product -> Products/frame output/alias; sum -> Partials/frame output/alias. Each j0 partial becomes that feature's j1 previous input; each independent j0 previous input is literal+0 WORD. This remains true for masked j1. Each j1 partial -> HeadOutputs -> join input AND output -> Joined destination -> join alias. No unrelated equal numeric values are presumed copies.
- Cache six VALUE fields -> CacheCounts -> finish inputs/outputs/root primary/finish aliases; grouped_cache aliases persist. joinedWidth copies actual Joined.shape[2]. The helper output is the same saved Joined record. Every arithmetic frame output gets a collector alias and wrapper root alias with its exact word. Snapshot copies numbers directly (`trace.ts:5`), not via JSON stringify/rounding, preserving computed -0.

Potential mutations that future authority must reject include +0->-0 at masked terms/P/fixed bank cells; a forbidden shifted field/native addition; signed-zero normalization in a projection or direct dot; one changed repeated divisor/exp copy; j0 previous/sign mutation; wrong source/destination join; group lookup changed only for K or V; wrong extra factor2 in bytes; swapped Hq/Hkv axis; hidden dormant nonfinite gain; and changed field order/text metadata. This is a manual coverage requirement, not an executed mutation test or newly authored test source.

### Prose and storage disclosures reconciled

I matched all actual frame labels/equations/explanations and the final A literal inventory to their operations, including its explicit cache.inputs.Tq between B and Tk. All seven helper policy strings and five wrapper additions match the actual source. The ordered helper text keys are rawFields,projectionFields,scoreFields,allowedCoordinateFields,cacheFields,nativeIds,nativeKinds,nativeFields,mappingPolicy,projectionPolicy,attentionPolicy,nativePolicy,zeroPolicy,cachePolicy,limitsPolicy; root appends graphStages,graphTensorIds,tracePolicy,summaryPolicy,validationPolicy. Field arrays match the evidence layouts; graphTensorIds names existing saved tensors in the pedagogical stage order. The graphStages array is an explanatory roadmap (basis/banks first), not a claim that tensor constructors run before map frames. No missing or invented tensor/native/alias is required by those prose strings.

Provenance/policy consistently says original K/V caches contain4K words EACH, while physical audit tensor copies and banks exist outside that logical payload. Byte choice2/4/8 is analytical, never an actual cast; values and all arithmetic remain binary64. Changing Hkv can change outputs and is not lossless arbitrary-MHA compression. Q/score counts do not shrink to Hkv; every query head keeps a score/P/output path. Single-head MHA/MQA coincidence is explicit. No output projection/residual/FFN, generation/training, quantization, learned quality, resident-memory measurement or speedup is claimed. The source graph's native/frame/tensor counts are not hardware work measurements. V3 has no derivative/loss task in this scope.

## Final findings, exact remaining bindings and bounded STOP

**No implementation repair identified** in the complete grouped.ts/iv61.ts scope and the necessary unchanged support definitions inspected. Actual math/order/mapping/masks/native operands/partial guards/trace/tensor axes/copies/storage/aliases/counts/prose agree with the signed specification and independent manual derivation. The FIRST zero-role ambiguity is explicitly superseded above; structural numeric+0 WORD enforcement is mandatory in future bindings. This is a source review result, with no executed correctness claim.

Final A inventory is now complete and reconciled with the actual two-file source. Full owner adoption and downstream public bindings are not established by this report: A's final note states adoption pending, and this lane has no ownership of adoption or those files. Failclosed remaining bindings belong to the parent/other lanes: sign/adopt exact ordered helper/root/frame/tensor/text/role/error inventory; canonical and oracle independently bind their own arithmetic to actual admitted native leaves, every tensor/frame/alias copy and the explicit cache Tq field; supplied complete actual baseline FIRST plus guaranteed-distinct finite mutations and optimized-mode refusal for every new explicit checker/hook/aggregate; canonical/oracle declared closures and raw panels; UI/chapter all17 controls, all28 tensors/native/frame fallback, exactly5 real corrective graders including the current-whole-root/cursor-independent item; parent-owned test SOURCE, registry/manifests/ledgers/integration/final gate/checkpoint. No schema/adoption or acceptance of those unread lanes is inferred. No worker implementation write, nested delegation, app-thread message or wait follows this STOP.

Changed by this role: only `documentation/parts/p15/C_NUMERICAL_REVIEW.md`. ALL checks UNRUN: project execution/import/discovery/AST/parser/count/numerical programs, references/oracles/fixtures, tests/checks/types/build/install/server/browser/screenshots/a11y/offline/benchmark/profile/training. No Git inspection/mutation or goals. Human-supplied SOURCE60/66,300 exercises,14 whole Parts and IV60 checkpoint1858e6ebf507d060f77bdbad7cb20c52a61182c4 remain unchanged by this role; runtime0. No protected source write.

**SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED** for the exact read scope above. **Zero nested agents. Bounded STOP before compaction; no idle loop/background promise.**

**IMPLEMENTATION COMPLETE — UNVALIDATED — OWNER VALIDATION REQUIRED**


## Owner/F mathematical-bound erratum — 2026-10-23, source only

Original E claim 'at most2 under statednativeauthority' is superseded: <=2 applies to exact real exponentials. CAP4 independently admits a nonzero-negative argument's exp output up to4positivewordstepsfromcorrectRN, evenifabove1nearzero. LeadandindependentF manuallyreconciled epsilon=2^-1074, q1=epsilon atdefaults: row1scores(+0,epsilon), shifts(-epsilon,+0); correctRNexp(-epsilon)=1. A supplied nonzeroshift output1+2^-51 is2wordstepsabove1, withinCAP4; exp0exact1; ordereddenominator2+2^-51>2. No nativebudgetchange. Real<=2 cannotbeused asadmitted-wordcap.

Conservative <3 remainsvalid: exact exp at nonpositiveshift <=1, correctlyroundedreference<=1; four upward stepsfrom1are1+2^-50, andatleastone maxshift0 hasexact+1. Two-termpositivefold <3. RNadditionofnonnegatives ismonotoneandnotbeloweachterm, hence eachroundedP<=1; finiteweightedbounds unchanged. This ismanualconditionaladmissionproof, notactualplatformbehavior/runtimeexample. Parentauthoredcontrolled-backendtestSOURCE in iv61.test.ts; wholeindependentadmissionFIRST,bothnativecopies/allRNmustverifybeforeassertions. OriginalE remainsCLOSED; ownerevidenceclarification/F2boundedrereadmustnotbecalleda newfullEreview. AllchecksUNRUN.
