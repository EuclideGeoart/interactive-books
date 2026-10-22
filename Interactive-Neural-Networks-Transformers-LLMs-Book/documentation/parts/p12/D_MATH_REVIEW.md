# Part XII — D independent mathematical preflight

Status: PREIMPLEMENTATION REVIEW ONLY — OWNER CONTRACT PENDING — RUNTIME VALIDATION DEFERRED.

Owned path: `documentation/parts/p12/D_MATH_REVIEW.md` only. No implementation, oracle, fixture, test, canonical Python, MDX, registry or ledger ownership. Baseline HEAD read as `2743bd6ad0cf8cd072a8a9b286824d3c2bca4f70`; concurrent ledger edits belong to the lead. The user reports 47/66 chapters, 235 exercises, 11/15 whole Parts source-reviewed, runtime campaigns 0 and all nine p11b predecessors CLOSED. This note does not independently certify those counts or close a Part gate.

## FIRST note — independently derived before old Tiny/helper inspection

Independence checkpoint: this section was written from the human specification and primary governance/curriculum documents, before reading old Tiny/numerical helper implementation. No new p12 A/B implementation exists or is reviewed here. Later source-feasibility findings must be appended separately; they must not be misrepresented as the basis of this derivation. Owner adoption is not claimed.

The scope is exactly IV-48 (prerequisites IV-44, IV-25), IV-49 (IV-48, IV-47), and IV-50 (IV-49), with the exact dossier titles. Human preflight-only restrictions override broader historical source-authoring permission. HARD HOLD requires BOTH FluxGeo M4 and M5 completion AND explicit Book IV validation clearance. Only source reads, manual mathematics, this text edit and cheap read-only Git inspection occur here. No runtime imports, discovery, tests, numerical scratch, Python/NumPy, oracles, generators, typecheck, compiler, build, install, server, browser, screenshots, accessibility execution, offline execution, benchmark, profile or training. No Git mutation, nested agent, app message or worktree creation.

### Cache invariant and proof obligation

For a fixed model and fixed absolute positions, set

`z_j = LN1(E[id_j]); k_j = RoPE_j(z_j W_K); v_j = z_j W_V`.

A valid one-layer cache of prefix length N contains precisely those rotated `k_j` and UNROTATED `v_j`, in prefix order, for `0 <= j < N`. It does not need old Q, attention probabilities, hidden Y or logits. At append N, gather and project only the new row, rotate Q/K at absolute N, append K/V, and form scores `[1,1,1,N+1]` with allowed predicate `j <= N`. Local query index zero must not be used as the absolute causal position. All N+1 available keys are allowed; the one-row mask is still explicit.

In a full-prefix computation, each earlier first-layer normalized embedding, K and V is independent of a future token. The new full-prefix last-row Q/K/V, scores in ascending key order, allowed-key softmax and weighted V therefore equal the incremental row algebraically. Residuals, LN2, FFN and readout are row-local, so their last rows agree too. In a deeper causal decoder the argument is inductive over layers, and each layer must store its own K/V; the present toy demonstrates ONE layer only.

Equality of real expressions is not a cross-library bitwise claim. Matched scalar order and deterministic math functions should reproduce the same values (signed-zero caveat); actual componentwise subtraction, maximum absolute error and prediction equality must still be computed later, never populated with literal zero. Separate errors for K/V, attention, hidden row, logits and full-class probabilities help locate a discrepancy. Exact greedy ID equality uses strict computed logits and lowest compact index on ties; displayed rounded logits are not the comparator.

### Hand derivation: observed `ab`, then append `a`

Use default unmerged active IDs a=97, b=98; this is an explicit ID sequence, not an assertion that every merge setting tokenizes the same text into three tokens. Let `s=1/sqrt(5)`, `u=(s,-s)`, and `alpha=(u dot u)/sqrt(2)=sqrt(2)/5`. Feature LayerNorm uses population variance and epsilon 1, hence `LN(a)=u` and `LN(b)=-u`. Use adjacent-pair rotation `R_t(x,y)=(x cos t-y sin t, x sin t+y cos t)`; its source convention must be confirmed later.

At position 0: Q=K=u, V=u, score `[alpha]`, mask `[true]`, P=`[1]`, attention=`u`. Define `h(c)=(1+2*s*c)/sqrt((1+2*s*c)^2+4)`. The residual/LN2/FFN/output chain for an a row with attention `c*u` is

`R1=(1+s*c,-s*c)`, `LN2=(h(c),-h(c))`, `FFN=(h(c),0)`, `Y=(1+s*c+h(c),-s*c)`.

Thus at position 0 use c=1. With default readout the five compact logits are `[Y0,Y1,0,0,0]`; the full-class stable denominator is `exp(Y0-m)+exp(Y1-m)+3*exp(-m)`, where `m=max(Y0,Y1,0)`. This explicitly retains all three zero-logit classes. Greedy chooses a, since Y0>0>Y1.

For observed b at absolute position 1, Q=K=`-R_1 u`, V=`-u`. Against a,b the scaled scores are `[-alpha*cos(1), alpha]`. Let

`r=1/(1+exp(alpha*(1+cos(1))))`.

Then P=`[r,1-r]`, attention=`(2*r-1)*u`. Put `c_b=2*r-1` and `g_b=(2*s*c_b-1)/sqrt((2*s*c_b-1)^2+4)`. Since r<1/2, `c_b<0` and `g_b<0`:

`R1_b=(s*c_b,1-s*c_b)`, `LN2_b=(g_b,-g_b)`, `FFN_b=(0,-g_b)`, `Y_b=(s*c_b,1-s*c_b-g_b)`.

The logits are `[Y_b0,Y_b1,0,0,0]`; greedy chooses b. No sampling draw is used to determine that greedy choice.

After observed append a at absolute position 2, the issued cache is

`K=[u,-R_1 u,R_2 u]`, `V=[u,-u,u]`.

The new query is `R_2 u`. Its scaled scores, allowed mask and weights are

`S=[alpha*cos(2),-alpha*cos(1),alpha]`, `M=[true,true,true]`,

`p_j=exp(S_j-m)/sum_k exp(S_k-m)`, `m=alpha`.

These are unequal scores, including two negative cross-token scores and a positive self score. With `c=1-2*p_1`, attention is `c*u`; use the a-row chain above with this c. Since 0<p_1<1/2, 0<c<1 and Y0>0>Y1; greedy again chooses a. The first two K/V rows are copied unchanged; only the third is newly projected. Full-prefix `aba` must independently yield this same last-row expression. These exact expressions are manuscript truth, not evaluated fixtures or measured errors.

### Controls and failures that distinguish the invariant

- All-a at positions 0,1,2: at query t the scores are `alpha*cos(t-j)`, but every V is u. Since the allowed probabilities sum to one, attention is u, and the a-row downstream chain always uses c=1. Correct caching and full-prefix computation agree, yet a position bug may be invisible in the final output. Inspect scores/rotated K as well as Y; do not use all-a as the only witness.
- Wrong absolute position: for `ab` + a, resetting BOTH new Q and new K to position 0 while retaining correct old K changes the score row to `[alpha,-alpha*cos(1),alpha]`. It changes p_b and therefore the weighted V. A causal mask made from local query index zero would separately and wrongly permit only key 0.
- Unrotated keys: keeping ALL K unrotated while rotating the new query at 2 gives `[alpha*cos(2),-alpha*cos(2),alpha*cos(2)]`. Keeping only the new K unrotated instead changes its self score from alpha to `alpha*cos(2)`. Both violate the declared invariant.
- Stale embedding: change E[a] from (1,0) to (0,1) while reusing an old a row. Its required V flips from u to -u and its required K flips sign at its original position. Finite shape-correct old payload still violates the mathematical invariant.
- EOS: outer generation stopping at ID 512 is a control-flow policy. Numerically processing its default embedding (0,0) gives new Q/K/V=0, uniform attention over available keys for that query, and an ordinary residual/FFN/readout result. For later queries its zero key still enters softmax normalization; omitting that row is not equivalent to numerically appending EOS. Define whether a chosen terminal token is appended to reported context and whether it is ever forwarded.

### Pure trust boundary — recommendation pending owner signature

Prefer a pure top-level derive that rebuilds a fresh internal cache for each learner state, with immutable detached snapshots. The app accepts model/token/position controls, never raw learner K/V. A constructor establishes coherence for empty/prefilled caches; the internal append pipeline preserves it. A public plain-data helper may validate own finite rectangular arrays, supported dimensions, prefix order, absolute positions and model/kernel identity. It must say clearly that these checks do NOT prove numeric K/V provenance.

A frozen forged cache with the right metadata and wrong finite values is indistinguishable from an issued payload to a validator that does not recompute old work or consult trusted issuance state. Freezing prevents mutation, not forgery. A hash of metadata (or a payload checksum) proves neither correct projections nor trusted origin. Avoid WeakSets/brands/history masquerading as pure mathematical authority. State the cache invariant as an input precondition for external helper callers, structurally validate external data, and independently witness-check constructor/append output later. If a public API must certify arbitrary supplied numeric caches, it must recompute old rows and disclose that extra work; that is a different cost contract.

A full raw-parameter/kernel revision identity may deliberately reject readout-only or inactive-row changes. Label that conservative reuse POLICY. In this one-layer fixed block, U and bias do not determine K/V; unused E rows do not change existing cached rows. For deeper layers, parameters upstream of that layer's K/V can matter. Minimum mathematical dependency and chosen operational policy must be taught separately.

### Curriculum manuscript and bounded trace questions

IV-48: from empty metadata N=0, take actual observed active-ID prefixes of lengths 1,2,3, EOS stopping OFF. No zero-length TensorRecords: empty-before state has metadata only. Each step displays old unchanged K/V, new gathered/normalized/projected row, absolute rotation, append, new query/mask/probabilities and output. Do not substitute teacher-forced full-prefix output cropping for a true append.

IV-49: the smallest likely complete flagship is a controlled observed append to a prefill of length 1 or 2, with independently computed cached/full-prefix predictions on each evaluated context and a toggle selecting a real saved path. The owner must resolve how this meets IV-47 token/logit/seed/stopping/context expectations: an external observed token is not a generated selection, and displaying a seed that no selected path consumes is misleading. A compact genuine generation rollout can instead compare both paths on the same shared realized contexts, feed the selected ID to both, share the same recorded random draw when sampling, and stop without forwarding an over-cap/terminal row. Do not add numerical arithmetic modes.

Before source inspection, the supplied full-prefix bound gives F(1,5)=63, F(2,5)=124, F(3,5)=187, with 57 tensors per invocation. Keeping full results for lengths 1+2+3 already costs 374 frames before cached work. A one-prefill plus one-append comparison may fit below 512 without cropping; exact G(Tk,V), frame assembly and snapshot tensor totals must be derived from the real helper stages first. Do not sign a three-comparison whole-rollout budget from this provisional bound.

IV-50: payload bytes are `B*L*Hkv*T*(Dk+Dv)*bits/8`, K+V only, excluding Q/weights/allocator/object metadata. Assume rectangular contiguous logical storage. Bits 8/16/32/64 describe a storage scenario, not actual quantized execution; toy arrays remain float64. Maximum scalar count is `4*64*32*8192*512 = 2^35`; multiplying by bits gives at most `2^41`, then dividing by 8 gives `2^38 = 274877906944` bytes. All are below `2^53`; integer counts belong in float64 precision-0 records, not int32 or bitwise-coerced values. Do not allocate the analytical payload. Toy T<=3 and analytical T<=8192 are separate controls.

For MHA assume Hq=Hkv and identify the multiplication factor B*L*Hkv. If T is OLD prefix length, next full-prefix attention materializes `(T+1)^2` score cells per batch/layer/head, versus `T+1` for a cached query. New-row projections are T+1 versus 1. Cached attention still reads ALL T+1 keys/values; neither its arithmetic nor its bandwidth becomes constant-time. These are primitive-specific analytical counts, not FLOPs unless every multiply/add convention is fixed, and never measured latency/speedup. GQA mapping belongs to IV-61.

Open owner choices at this first checkpoint: public helper coherence precondition versus certification; conservative full-model identity fields; exact IV-49 observed-append versus generated-rollout semantics; terminal token context treatment; mask absolute offset; prefill source and trace inclusion; exact G and total frame/tensor budget; error precedence. No owner adoption, p12 dispatch signature or Part completion is claimed.

## D0B correction — 2026-10-22 — appended before old helper inspection

The predecessor Copernicus is CLOSED after its reported terminal DNS error. Its original FIRST note above is preserved verbatim as provenance; the following correction supersedes its active-class claims. D0B owns only this review path. This is a bounded source/manual-math preflight continuation, not owner adoption or a Part gate.

**Correct the active vocabulary first:** default `merges=0` has active V=3 and ordered active IDs `[97,98,512]` (a, b, EOS). Full E/U/bias storage for five possible rows does NOT mean five active classes. For any default hand-derived row above the compact logits are `[Y0,Y1,0]`, with `m=max(Y0,Y1,0)` and stable denominator `exp(Y0-m)+exp(Y1-m)+exp(-m)`: exactly ONE zero-logit class. For b substitute `Y_b0,Y_b1`. Thus all three default next-token distributions and any V-dependent trace arithmetic must use V=3; `[Y0,Y1,0,0,0]` and `3*exp(-m)` in FIRST are erroneous for this default. The K/V, attention and downstream Y expressions are unaffected, as are the strict greedy choices a/b/a. Five-class distributions apply only when the active vocabulary actually contains five classes.

The FIRST note's F(1,5), F(2,5), F(3,5) are provisional V=5 bounds, not default V=3 counts. D0B will distinguish general bounds from default arithmetic in the appended source-feasibility review. No source helper has yet been inspected for this continuation; no values have been executed or fixtures generated.

## D0B source-feasibility feedback — 2026-10-22

**SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED.** Bounded review of old sources and the signed owner contract only. Required `documentation/dispatch/p12a.md` and `documentation/parts/p12/OWNER_DERIVATIONS.md` were read completely after the independent FIRST/correction; the master directive, master plan, tensor contract, authoring standard and exact IV-48/49 curriculum entries were also read. The owner's local ruling resolves FIRST's former architecture questions; this note neither duplicates that dispatch nor claims a new owner adoption. No new A/B implementation was inspected. The broader future D authority assignment does not expand D0B's exclusive one-file scope.

Cheap read-only Git confirms HEAD `2743bd6ad0cf8cd072a8a9b286824d3c2bca4f70`, branch `feature/book-iv-implementation`, and the existing worktree lock. No Git mutation occurred.

### Actual old public surface and reuse limits

| Source / exact public names | Source-grounded contract relevant to XII |
| --- | --- |
| `src/parts/p10/model/tiny.ts:8–47`: `ALL_IDS`, `TINY_NUMERIC_DEFAULTS`, `tinyParameters(state: Record<string, number>)`, `tinyState(state: unknown)` | `ALL_IDS=[97,98,512,256,257]`; all 26 numeric controls validate, including inactive rows. Exact plain/null-prototype own data fields, no extras/symbols/accessors. merges integer 0..2; E/U in [-2,2], bias in [-4,4]. `tinyState` adds actual string text. Descriptor/field errors are INVALID_INPUT; actual nonnumeric/nonfinite scalar values reach NONFINITE; finite domain errors INVALID_INPUT. |
| `tiny.ts:67–73,117–212`: `TinyDistribution`, `TinyForward`, `forwardTiny(parameters,inputIDs,trace)`, `tinyTrace` (alias of `componentTrace`) | `TinyForward` returns T,V,classIDs,inputIDs,inputRows,rows,tensors as a detached frozen snapshot. Full observed-ID computation, active EOS allowed, T=1..3, V=3+merges. Empty IDs UNAVAILABLE; >3 UNSUPPORTED_SIZE; malformed/inactive ID entries INVALID_INPUT. Input array prototype is not checked here: the new prefill boundary must supply that missing ordinary-array guard. No prefix argument or cache mode exists. `ownData`, `inputRows`, `distribution`, and the nested `rotate` are PRIVATE, not importable helpers. |
| `src/parts/p11/model/inference.ts:8–43`: `INFERENCE_DEFAULTS`, `inferenceState(state: unknown)`, `inferencePrompt(text: string,merges: number)` | Raw IV-44/49 state is exactly 28 fields: text + 26 numeric + nextID. State validates model and nextID before prompt semantics. Prompt guards actual string and merges, outer 6 UTF-16 units, real EOS-off BPE/UTF-8 byte bound 6, raw a/b alphabet, nonempty, then actual token count <=2. Oversize is UNSUPPORTED_SIZE; alphabet/empty UNAVAILABLE; tokenizer failures propagate. Returns detached ids,rules,result. Preserve these caps and precedence. |
| `src/parts/p11/model/choice.ts:41–98`: `DirectDistribution`, `directDistribution(logits: number[],classIDs: number[],trace: ComponentTrace,prefix='choice')`, `choiceTrace` | Prefix must be a nonempty actual string; ordinary dense own-data arrays of length 3..5, matching lengths and the exact active compact ID prefix. Bad descriptors/prototype/map INVALID_INPUT, length outside 3..5 UNSUPPORTED_SIZE, unequal lengths SHAPE_MISMATCH, nonfinite numbers/intermediates NONFINITE. Derived logits have no editable [-40,40] clipping. Saves actual max/exp/left-to-right sum/logS/LSE/P and strict computed-logit argmax; ties keep the lowest COMPACT index. Return includes tensors and all named scalar/vector distribution fields. |
| `src/parts/p11/model/sampling.ts:9–22`: `ownDataFields(state: unknown,names: string[])` | Public exact plain/null-prototype own-data-field reader; usable for cache object fields. It is not an array validator or numeric-coherence certificate. Its INVALID_INPUT guards do not replace a complete four-array descriptor/density/shape pass. |
| `src/parts/p11/model/generation.ts:22–37`: `generationPrompt(text: string,merges: number)` | Existing public prompt helper with the separate actual 1..3-token cap required for IV-48. It returns ids,rules,result. IV-49 retains `inferencePrompt`'s 1..2 cap; neither helper is loosened. `sampleNext(logits,options,trace,prefix='sample')` and `rngStep(seed)` are exported from sampling.ts, but IV-49 consumes neither. |

Public row helpers are `featureNorm(kind,prefix,x,gamma,beta,epsilon,trace)` and `sameShapeAdd(id,left,right)` from p07 components; `feedForward(s,input,trace,prefix='ffn')`; and `projectHeads(s,trace)` from p06 heads. Preserve their finite checks, exact named-axis addition and real hidden width 3, including zero-weight terms. `projectHeads` consumes an already prepared numeric state; its setup label is not a new untrusted-input validator. `stableSoftmax(logits,allowed)` is public in platform/numerics.ts, with exact forbidden zeros and FULLY_MASKED_ROW rejection. `tensor` requires positive axes (1..64, at most 4096 elements per record); `integerTensor` omits empty arrays rather than emitting empty tensors. `snapshot` detaches/freezes validated data; it is not a descriptor-safe replacement for validating hostile input first. `tinyTrace` admits finite floating operands; `textTrace` admits int32 operands only, so neural steps need the former.

`attendHeads(s,projected,trace)` at heads.ts:127–193 indexes queries AND keys with the same T and builds [B,H,T,T]. Its causal predicate is j<=local i. It cannot express Tq=1,Tk=N+1. `joinHeads` has the coupled old return type. Follow the signed ruling: a small new rectangular one-query attention plus explicit identity WO, not cropped old results or a forged old return. The old full path remains read-only. Capture actual `RotatedKHeads` and `ProjectionVHeads`; `ProjectionKHeads` is UNROTATED and would be the wrong cache source.

### Guard precedence and trust consequences

The signed API is `appendCached(parameters,expectedPrefixIDs,cache,newID,trace,prefix='cache')`; `emptyCache(parameters)` and `prefillCache(parameters,inputIDs,trace,prefix='prefill')` are NEW required public helpers, not existing old exports. Exact new returns and serialization await A's first inventory.

Preserve the signed order before any new neural arithmetic: nonempty trace prefix → target tinyParameters → exact cache own plain fields/data descriptors/fixed revision → old cache.parameters tinyParameters → ALL four ordinary-array descriptors/extras/symbols/density/shapes (N0..3, K/V length2N) → entries (old-active finite integer IDs, positions exactly j, finite K/V) → separate dense expectedPrefixIDs length0..3 active in TARGET → newID finite actual number, then target-active integer → full-26 model identity → ordered requested-prefix identity → N>=3 size rejection. Position N is derived only after the ordered prefixes agree; there is no query-position argument.

The cache has only revision,parameters,ids,positions,keys,values; K is rotated, V unrotated, flat K/V lengths 2N. No old Q/logits/output belong in cache. Compare all 26 validated numeric values using the signed numeric `===` policy, so signed zeros are equivalent. Readout-only/inactive-E invalidation is conservative operational policy, not a claim those parameters mathematically determine old K/V.

| Collision / consequence | Required outcome or fix |
| --- | --- |
| Bad old position, even with a changed model | INVALID_INPUT with literal CACHE_POSITION_MISMATCH first. Explicitly check position type/integer/equality; generic `finite` alone would give the wrong NONFINITE outcome for a NaN position. |
| Bad old ID versus bad scalar newID | Old ID array entries, including NaN/bools, are INVALID_INPUT; scalar nonnumeric/nonfinite newID is NONFINITE. Do not accidentally unify these distinct signed guards. |
| Invalid expected-prefix target ID or invalid newID plus model change | Target membership failure precedes model mismatch. Old cache IDs are checked against OLD parameters, not prematurely against the target vocabulary. |
| Valid N=3 cache with changed parameters or a wrong requested prefix | UNAVAILABLE/CACHE_MODEL_MISMATCH precedes UNAVAILABLE/CACHE_PREFIX_MISMATCH; either precedes the final UNSUPPORTED_SIZE when its earlier condition applies. |
| Testing cache.ids against itself | Cannot detect a changed requested context. Use mandatory independently supplied expectedPrefixIDs, sourced by the wrapper from actual requested/verified observed IDs. |

`CACHE_MODEL_MISMATCH` and `CACHE_PREFIX_MISMATCH` belong in the reason under code UNAVAILABLE; `CACHE_POSITION_MISMATCH` belongs in the reason under INVALID_INPUT. They are not additions to platform `FaultCode`. Other exact new reason spellings/ordered fields remain A-inventory work; this review does not invent them.

Finite shape-correct forged K/V remains outside the coherence precondition even after all guards pass. Full-26 identity and ordered-prefix matching do not prove numeric provenance; freezing/checksums cannot supply it. Constructors establish, and append preserves, coherence for issued records. Each top-level derive builds its own cache internally from validated controls. The app never accepts raw K/V. Certifying arbitrary finite forgery would require old recomputation or trusted history and is excluded by the signed cost/purity contract.

### Scalar order and the two comparisons

`tiny.ts:151–163` confirms FIRST's rotation convention: x0*cos−x1*sin, x0*sin+x1*cos at absolute radians t. Reuse one-row LN/projection/FFN helpers without dropping identity/zero arithmetic. The new WO coordinates must start running=0, then multiply and immediately accumulate both joined features in their original order (heads.ts:207–218). Readout must retain explicit product0=y0*u0, product1=y1*u1, sum=product0+product1, logit=sum+bias with separate finite checks (tiny.ts:76–83). `directDistribution` supplies the later stable distribution, not the missing readout products. No closed-form manuscript simplification replaces these runtime primitives.

IV-48 default observed `aba` means true empty metadata → one → two → three cache entries, using actual EOS-off BPE IDs at each setting. Save actual before/after caches and only the new query at each append. Run ONE independent final full-prefix reference, retaining all its rows. For earlier full rows, the old kernel additionally computes forbidden future raw scores and multiplies their exact zero probabilities by finite V. Those trailing zero contributions can affect signed zero only when the allowed primitive operands/order otherwise match within one deterministic implementation. Compare each cached attention/Y/logit/P row against its corresponding full row, and final K/V against full K/V; do not claim whole attention shapes or forbidden raw scores match. Compute actual subtraction/abs/running maxima. Cross-library equality remains conditional enclosure work, not universal exact equality.

IV-49 defaults to controlled OBSERVED `ab` + ID97 using exactly the old 28-field validation and two-token prompt cap. ONE shared real prefill retains its full57/F evidence and one actual capture step; do not forward it again to build the cache. Non-EOS then computes one genuine cached new row and one independently recomputed full prefix of length N+1. The compared last query allows all Tk=N+1 keys on both paths; identical scalar order is feasible without trailing masked-future products. Save actual deltas and strict-logit decisions truthfully. An inspection-only toggle selects those already computed saved paths and adds no model arithmetic mode or seed control. The bridge to IV-47 is that a generator feeds its selected ID into this primitive; IV-49 itself does not generate that observed choice.

EOS512 is logical append plus strict reverse decoding only: retain prefill cache length N, no new cache row, no cached append NN, no full-append NN and no phantom comparison tensors. Numeric helper append may still process EOS as an observed input outside this wrapper policy. Decode the retained ID stream with actual learned rules, without retokenization. Non-EOS actual harness neural rows are N+1+(N+1)=2N+2; EOS rows are N. The two cold logical alternatives share the prefill and must not be added as actual harness work. No measured speedup follows from row/score counts.

### Retained old evidence and conditional new budgets

Manual source counting gives exactly 57 tensors for every actual full `forwardTiny` invocation: initial metadata/model/input7 + X/LN1 2 + projection13 + rotation5 + attention6 + join3 + R1/LN2 2 + FFN7 + Y1 + readout11. Preserve all, including raw forbidden scores and projected unrotated Q/K.

The full trace count is `F(T,V)=T*T+43*T+3*T*V+4`: gather T; LN1 3T; projection/reshape/permutation 4+12T; RoPE 2T; attention T*T+3T; join4T; first residual2T; LN2 3T; FFN8T; second residual2T; readout/distribution (3V+3)T. Default active V=3 gives F(1,3)=57, F(2,3)=112, F(3,3)=169. The distinct five-class upper cases remain 63,124,187; the number 57 at T1/V3 is a frame count coincidentally equal to the full tensor count.

The signed NEW candidate is `G(Tk,V)<=Tk+3V+55`, maximum73. Its exact ordered default/max count is NOT established until A publishes actual new numerical source/inventory. Signed whole bounds are IV-48: growth<=216 + F(3,5)187 + BPE55 + outer20 =478; IV-49: F(2,5)+F(3,5)=311 + capture1 + G73 + BPE55 + outer25 =465. Both stay below480 and the hard512 cap conditionally on complete stage accounting. IV-49 outer25 must include the real decoder and comparison/wrapper evidence; do not add an uncounted decoder later. Record every delta/running maximum while grouping scalar families; never crop old full57/F evidence or hide neural work. A's actual ordered helper/raw/root/summary/step/key/tensor/text/provenance inventory and manually counted default/max frames/tensors must precede UI and final canonical/authority binding. No new tensor total or adopted schema is claimed here.

IV-50's earlier analytical memory derivation remains prospective and does not grant a packet gate: float64 precision0 scalar counts below2^53, never int32/bitwise counts or an allocated8192-axis payload; K+V only, hypothetical bit-width storage and no latency claim.

### Bounded NO-WRITE handoff

D0B completed the active-V correction first and the old-source feasibility review against the signed local owner ruling. Sole changed path: `documentation/parts/p12/D_MATH_REVIEW.md`. FIRST provenance is retained above. No new A/B production source was read; no implementation, independent authority, fixture or test source was authored in this slot. Exact new A counts/schema and later full implementation/authority review remain pending their designated owners. No new architecture decision, owner adoption, Part gate, runtime pass, freeze or release is declared.

All authored-module imports, discovery, tests, numerical scratch, Python/NumPy, oracles, fixture generation, TS/typecheck/compiler/build/install/server/browser/Playwright/screenshots/a11y/offline/bench/profile/training: **UNRUN**. No agents spawned/resumed/delegated, zero nested agents, no ancestor/app messages, no new worktrees or Git mutations. HARD HOLD remains until BOTH FluxGeo M4+M5 completion AND explicit Book IV validation clearance. **D0B is NO-WRITE after final text/Git readback; lead closes this predecessor before fresh authority ownership.**

## D1 FIRST checkpoint — independent graph before new A/B reads — 2026-10-22

Fresh D1 follows CLOSED D0/D0B. Exclusive stage: `oracle/p12/{cache_authority,iv48_decimal,iv49_decimal}.py`, `fixtures/p12/{iv48,iv49}.json`, and this note. The original FIRST, explicit V3 correction and D0B feasibility sections above are preserved. The signed dispatch/owner derivations, applicable root AGENTS, master directive/plan, numerical/authoring contracts and exact curriculum48/49 were read. No new A/B source has been read at this checkpoint. Runtime0; no nested agents, app messages, worktrees or Git mutations.

Independent recurrence from the signed specification: for independently tokenized observed prefix I, let x=E[I[N]], n=LN(x), q=k=n projected through the literal identity matrices and rotated at absolute N, v=n through its literal identity projection without rotation. Old cache row j is independently reconstructed as R_j LN(E[I[j]]) and LN(E[I[j]]), respectively; unverified cache claims are never the authority. Preserve each old K/V element exactly inside one saved implementation, then append the witnessed new pair. Compute each q·K[j] with two separately rounded products and a rounded add; divide by witnessed sqrt(2). Every available j<=N is allowed. Max-shift exp, left-to-right denominator and weighted-V sums feed the literal WO identity products/sums, two residuals, second population LN, full hidden3 FFN and active readout/distribution. No old Q or output is required. This independently defines a rectangular new-row graph before serialization names exist.

Two distinct obligations follow. Decimal120 closed-form truth uses relative angles and the antisymmetric two-feature LN identity; an actual primitive witness uses exact Fraction RN-even on validated saved binary64 operands, gradual underflow, and NO FMA. A library sqrt/exp/log/sin/cos result is conditional on all-library4ulp, checked at that actual saved argument against independent Decimal120/rational Taylor bounds. Matching an ideal algebraic identity never licenses forcing a primitive result or a comparison delta to zero. Independently validate BOTH saved comparison operands first, then RN-subtract those actual values, take abs, and update the actual running maximum. Python replay floats are not universal TS truth.

Default V=3: a=1/sqrt5, g=sqrt2/5; ab+a final scores g[cos2,-cos1,1], values [u,-u,u], h=(1+exp(g(cos2-1))-exp(-g(1+cos1)))/(1+exp(g(cos2-1))+exp(-g(1+cos1))). Y=(1+a*h+r,-a*h), r=(.5+a*h)/sqrt(1+(.5+a*h)^2). Active logits [Y0,Y1,0]; strict winner97 is separated at this anchor. Equal values all-a can hide a position error in attention/Y but cannot hide wrong K/scores. Numeric EOS helper is a real zero-embedding neural row; outer49 EOS is logical append/decode with NO new-row/full-append/comparison evidence.

Guard graph is ordered, before NN arithmetic: prefix -> target26 -> cache exact descriptors/revision -> old26 -> ALL four array descriptors/density/lengths -> old entries and absolute positions -> expected target-active prefix -> scalar newID finite then active -> full26 identity -> ordered prefix -> capacity. Descriptor/prototype/accessor/symbol cases are JS-boundary assurance work; JSON cannot express them and this authority must not pretend it can. Old ID/position bool or NaN is INVALID_INPUT (positions carry CACHE_POSITION_MISMATCH); scalar newID bool/nonfinite is NONFINITE. Conservative model mismatch includes readout/inactive E; numeric signed-zero equality is intentional. Finite forged K/V passes structural checks without becoming coherent: produced cache witness must instead check EVERY K/V against independent reconstruction/prior verified rows.

Scope reaches three authority sources, two handwritten fixture files and this note only; D2 owns later unit/V5 assurance. Final ordered root/summary/step six-field/tensor/text/provenance/alias bindings and exact G counts require owner-adopted A inventory. Until that inventory exists, a verifier must fail closed rather than claim complete ordered record coverage. No auto-adoption or source gate is made here.

## D1 authority/math/hand-fixture stage — bounded terminal relay — 2026-10-22

**SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED.** D1's independent FIRST checkpoint above was saved before reading any new A/B numerical source. Afterwards D1 read cache.ts, both actual IV48/49 wrappers, the ENTIRE published A_AUTHOR_NOTES and the owner's final numerical-inventory adoption. No canonical B numerical implementation was read or imported. The owner has NOW ADOPTED A1's full numerical inventory and A1 is CLOSED. There is no inventory/permission blocker to the next binding stage. D1 stops at the expressly requested authority/math/fixtures boundary before context compaction; fresh D2 must finish the public adapter after this slot is CLOSED.

### Exact six changed paths

- `oracle/p12/cache_authority.py`
- `oracle/p12/iv48_decimal.py`
- `oracle/p12/iv49_decimal.py`
- `fixtures/p12/iv48.json`
- `fixtures/p12/iv49.json`
- `documentation/parts/p12/D_MATH_REVIEW.md`

All writes used the authorized source-only sibling-worktree escalation, with the full absolute ROOT as command working directory. No other file was written. Old independent authorities, old canonical/numerical kernels, IV08/25 and Books I–III remain untouched by D1. Baseline cheap read-only Git HEAD remains `2743bd6ad0cf8cd072a8a9b286824d3c2bca4f70`. These six paths are untracked at this baseline (including the inherited review note); Git diff alone therefore does not cover their contents. Source reads/whitespace searches, not execution or discovery, were used for readback. No Git mutation occurred.

### Actual authority source graph

File-relative import closure: each wrapper -> this `cache_authority.py` -> read-only `oracle/p11/sampling_authority.py` -> read-only `inference_authority.py` -> read-only `oracle/p10/tiny_authority.py`; the latter's old independent tokenizer loader is retained only within the earlier authorities. No production/canonical/TS-parsing import. Import declarations perform no self-check calls.

- `validate(chapter,state)` enforces exact27/28 fields, text type, full numeric26, scalar nextID49, then the independently learned EOS-off prompt through old independent `_rn.prompt` (three tokens) or `_old.prompt_mathematics` (two). BPE is fixed-corpus Counter/ranked partition authority, not production BPE.
- `append_guard` -> prefix -> target numeric26 -> `cache_input` -> all four JSON array structures/lengths -> old-model active IDs -> exact positions -> finite K/V -> independently supplied target-active expected prefix -> scalar newID -> full26 model identity -> ordered prefix -> capacity. `active_ids` tests type/membership directly, avoiding `math.isfinite(10**1000)` overflow; position validation uses exact j comparison after type, likewise returning the signed CACHE_POSITION_MISMATCH fault. Scalar newID continues through old overflow-safe `_tiny.number` and yields NONFINITE. Full JS descriptors/prototypes/accessors/symbols/holes remain D3 unit-assurance obligations; JSON cannot encode them.
- `Graph` -> `norm_graph`, literal `projection_graph`, absolute `rotation_graph`, one-query scores, `distribution_graph`, weighted-V products and immediate sums, explicit identity WO, both residuals, LN2, full hidden3 FFN, active readout/distribution. This graph independently defines every primitive and its operands; its node IDs are PRIVATE authority identifiers, not A's public step IDs.
- `Graph(real)` propagates old independent Fraction/Decimal120 intervals. `closed_form_row` separately uses the antisymmetric two-feature LN identity and relative-angle cosine to derive exact-real score/attention/Y/readout truth for editable E/U/bias. It does not derive truth by replaying rotated operands.
- `Graph(witness)` rounds every basic operation with old independent exact Fraction RN-even including gradual underflow/no FMA. Elementary leaves alone come from supplied evidence. `library` -> `elementary_bounds` -> Decimal120 sqrt/exp/ln or exact rational alternating Taylor sin/cos -> explicit four-ulp allowance, with NO fitted epsilon or zero escape. A per-actual-record `(function, exact actual operand)` memo enforces deterministic library copies. The owner's same Python-math-function premise is feasible here; records from different implementations use separate memos.
- `verify_old_forward` validates all six public step fields, then the complete old independent F-frame/57-tensor witness through `_rn.verify_forward`, and additionally tightens EVERY actual sqrt/exp/log/sin/cos primitive to this stage's four-ulp check at its actual saved argument. It never crops the full reference.
- `_verified_prefill` establishes cache provenance by binding EVERY K/V coordinate to fully verified old RotatedKHeads/ProjectionVHeads, plus exact IDs, parameters, revision and absolute positions. `_verify_append` is INTERNAL and receives ONLY that prior verified cache or a prior verified growth result. It checks all produced nodes and full before/after cache values. A finite external forged cache accepted by `append_guard` is still outside its coherence precondition and never earns a public provenance report.
- `verify_growth_evidence` reconstructs the independently tokenized prefix from EMPTY, validates each real new row, validates ONE full final-prefix forward, then `_comparison` computes actual RN cached-full deltas/abs/running maxima from both VALIDATED source operands. `verify_decode_evidence` validates ONE full prefill/capture lineage, then nonEOS new row/full append and comparisons, or requires absent append/full/comparison evidence on EOS. It reports actual cached/full greedy IDs and equality, without imposing a universal matching ID.
- CompareAttention now binds `result['mixed']` / full **AttentionOHeads**, the adopted pre-WO sources. Post-WO `result['attention']` / full **AttentionOutput** remain separately witnessed inside each complete graph. Identity WO does not license swapping provenance contracts.
- `public_steps` requires ALL ordered `{id,label,equation,explanation,inputs,outputs}` fields before private numerical projection; numeric bool rejects. `public_record_shape` requires standard ordered root/tensor fields, rank1..4, unique named axes, finite values/actual boolean masks, bounded int32 and nonempty provenance. These are structural checks, not completed public numeric binding.

### Actual CLI and declared leaf checks — authored, UNRUN

Entry points are `oracle/p12/iv48_decimal.py` and `oracle/p12/iv49_decimal.py`, file-relative and independent of process cwd. Each has exactly one declared `source_self_check` leaf. No leaf invokes any other declared self-check; ordinary numerical/query functions are not assertion leaves. `cache_authority.py` itself declares no implicit self-check/CLI run.

| Arguments | Actual saved source behavior |
| --- | --- |
| none OR `--self-check` | `cli` invokes that wrapper's assert leaf OUTSIDE all JSON-fault handling; unexpected faults/assertion failures remain nonzero. No import/query triggers it. |
| `--math` OR `--math JSON` OR `--math -` | Independent manuscript graph/closed-form query; encoded Scalar envelopes/Decimal strings; clearly `scope=manuscript-math-only`. No checks invoked. |
| `--verify JSON` OR `--verify -` | Strict duplicate-key/non-JSON-constant rejecting parser; EXACT fields `{state,record}`. Independently invalid state plus matching complete unavailable record yields `verified-expected-fault`. Broken record yields `verification-failed`, nonzero. |
| defined-record `--verify` at THIS boundary | Explicit nonzero `verification-failed`, code **P12_ORDERED_BINDING_PENDING**. Owner inventory IS adopted; the fresh D2 PUBLIC adapter remains to be authored. There is NO successful `verified/complete-ordered-numeric-record` path yet. |

IV48 leaf source covers default activeV3 analytic anchors, independent relative-angle truth versus explicit new-row graph, all-a downstream hiding, handwritten cases/invalid raw states, RN-even/subnormal anchors, a literal zero-input conditional-library witness, produced K mutation rejection, honest finite-forgery precondition, huge-int/boolean/NaN/string IDs/positions, a NONZERO actual comparison delta, duplicate keys and non-JSON constants. IV49 leaf source covers prompt/result/decoder/work cases and EOS absence, actual learned-rule no-retokenization, raw guard precedence including inactive parameters before EOS, model/prefix/position/newID/shape collisions, huge integers, signed-zero identity and final capacity precedence. These checks are SOURCE ONLY, not passing evidence. Complete public-record mutation matrices and unit/V5 are fresh D2/D3 work.

### Hand fixtures and adopted counts

Both JSON fixtures are handwritten, with literal defaults, case patches, symbolic default truth/guard/control facts and explicitly owner-adopted source-count anchors. No evaluated floating outputs were generated. Default48 aba and default49 ab+a have activeV3. Included cases: one token; all-a; learned ab/abab; six raw bytes with actual learned IDs; editable nonidentity E/U/bias; exact low compact tie; strict Unicode/UTF16/byte/domain order; nextID type/domain precedence; EOS logical absence; and learned decoding without retokenization. Numeric-helper EOS and JS-only descriptor/alias mutations remain explicitly listed assurance obligations.

Owner-adopted source counts, not observations: full F(T,V)=T²+43T+3TV+4 and57 tensors; default T1/2/3 frames57/112/169; V5 frames63/124/187. New G(Tk,V)=Tk+3V+45,63 tensors with empty-before,67 otherwise. Manual append recount: gather1+LN1 3+projection16+RoPE2+append1+scoresTk+row1+mix2+concat1+WO2+residual1 1+LN2 3+FFN8+residual2 1+readoutV+directDistribution(2V+3).

Literal fixture source-count anchors: IV48 default371/306; attainable textababaa/merges2 gives431/325; safe bound439/325. IV49 default375/236; EOS141/82; attainable textababab/merges2/nextID257 gives442/255; same prompt EOS gives181/101; safe nonEOS453/255. The leaf checks do not assert public counts yet because no public record adapter exists at this stage. D2 must bind these to actual ordered full records; do not reinterpret them as executed outputs.

### Fresh D2 precise next work — ownership only AFTER D1 CLOSED

Read this complete note, signed dispatch, current owner adoption, ENTIRE A_AUTHOR_NOTES, and actual read-only cache.ts/iv48.ts/iv49.ts. Bind `verify_record` to the existing independent stage graph and old full witness, replacing the deliberate defined-record failure ONLY after exhaustive ordered public coverage exists. Do NOT create another production math oracle or import canonical code. Internal graph-node order/leaf keys are not the public A schema; write an explicit fixed-graph adapter.

Required remaining binding: adopted setup/raw metadata, actual tokenizer full integer record/text closure, growth or prefill/capture lineage, exact append public frame operands/outputs, helper-return cache copies, complete old scoped F/57 evidence, all six comparisons and five tensor families each, actual predictionsEqual, work counts, exact root summary insertion order and EVERY flattened `stepID_key`, exact tensor IDs/order/shapes/axes/dtypes/precision/provenance, exact texts, and absent EOS-only regions. Every public step retains all six fields. Adopted indexed keys are **beforeID0/afterK0/cached0/delta0**, not beforeID_0 etc. IV49 finish label is **Count actual harness work and distinguish overlapping cold logical paths**. ChoiceP is [V] Class, Logits [1,V] Position,Class. CompareAttention is pre-WO AttentionOHeads. No A model schema changes without an owner-resolved concrete finding.

Keep the CLI `{state,record}` and check-leaf behavior, duplicate-key/numeric-bool rejection, actual-operand RN comparisons and per-actual-record conditional elementary memo. Bind BOTH canonical and TS records independently later; do not compare Python floats directly to TS as universal truth. Add a successful report ONLY with `status=verified` and `scope=complete-ordered-numeric-record` after the full record is actually checked. Unit/V5/guard/copy/mutation/check-graph assurance is a separate fresh D3 assignment as the owner directs; NO unit/V5/browser file was touched by D1. A2 UI/questions are pending; do not invent their identifiers or answers.

### Exact NO-WRITE terminal state

**D1 AUTHORITY/MATH/HAND-FIXTURE STAGE COMPLETE — NO-WRITE after final source/Git readback.** The final public ordered binder is deliberately NOT complete. No owner source gate, registration, whole Part completion, runtime pass, freeze or release is claimed. Lead must CLOSE D1 before fresh D2 acquires any of these six files. No routable ancestor ID exists: this note/final is the lead relay; no app message was sent.

Runtime0. ZERO authored module imports, discovery, tests, numerical scratch, Python/NumPy/oracles, fixture generation, TS/typecheck/compiler/build/install/server/browser/Playwright/screenshots/a11y/offline/bench/profile/training. Zero nested spawn/resume/delegation, zero new worktrees, zero Git mutations, no old-book/kernel writes. Human max FOUR direct lead-owned slots respected; D1 used this one slot only. HARD HOLD remains until BOTH FluxGeo M4+M5 completion AND explicit Book IV validation clearance.

IMPLEMENTATION COMPLETE — UNVALIDATED — OWNER VALIDATION REQUIRED

## D2 public binding interface — early D3 source relay — 2026-10-22

D1 Mencius is CLOSED NO-WRITE; fresh D2 owns exactly the same SIX authority/fixture/note paths. No inventory blocker remains. D3 Galileo owns only its separate four unit/platform sources plus A_TEST_SOURCE_REVIEW; zero overlap or messaging. D2's public interface remains `cache_authority.verify_record(chapter, state, record)` and the file-relative wrapper CLIs `iv48_decimal.py` / `iv49_decimal.py`, `--verify JSON|-` with EXACT `{state,record}`. A successful complete binding will return `status=verified, scope=complete-ordered-numeric-record`; unavailable inputs use `verified-expected-fault`; broken evidence raises Fault for direct callers and is nonzero `verification-failed` at the CLI.

Final intended assertion graph is wrapper `source_self_check` (one leaf per wrapper, no other declared leaf calls) -> ordinary authority functions, including the public `check_record_mutations(chapter,state,record)` helper for D3's independently derived TS and canonical records. No query/import invokes assertion leaves. D3 may call that helper directly for exhaustive recursive public leaf mutations plus structural/order/removal/extra-field checks; the helper first requires the original record to verify. The verifier reads actual library leaves only, uses D1 Graph for new-row RN expectations and the old independent complete F/57 witness for full calls, and checks exact metadata/prose and every alias. This paragraph publishes the interface early; implementation is in progress and remains UNRUN.

D2 current declared self-check graph confirmed from owner/D3's independent recount: **8 declaring files / 9 functions, 7 explicit + 2 nested**, keyed by `(file,function)`, not just filename. Explicit leaves: p12 iv48_decimal.source_self_check, p12 iv49_decimal.source_self_check, p11 sampling_authority.source_self_check, p11 inference_authority.source_self_check, p10 tiny_authority.self_check, p09 utf8_authority.self_check, p09 iv39_integer.self_check. The last invokes the two distinct bpe_authority.self_check and bpe_authority.boundary_self_check functions. `cache_authority.py` declares NO self-check leaf. Its new ordinary `check_record_mutations(chapter,state,record)` helper belongs to D3's independent assurance calls; imports, `--verify` and `--math` do not call it or any declared leaf. Canonical's separately owned **8 files / 8 functions, 7 explicit + 1 nested** graph is a different inventory, not substituted here. No source was executed for this publication.

D2 binding is now authored in the saved authority: `verify_record` calls `bind_public`, whose explicit `bind_growth` / `bind_decode` adapters finish the full six-field ordered public record, tensor metadata, texts and every flattened alias. There is no remaining defined-record P12_ORDERED_BINDING_PENDING branch. `--math` remains explicitly manuscript-only. Raw unavailable records now require the EXACT actual source reason as well as code/order; this replaces D1's former merely-nonempty reason check. Public raw validation retains type/numeric/UTF16/surrogate/byte/alphabet/empty/actual-token-cap precedence with native-codec truth and old independent Counter tokenization. Helper coherence precondition and D3's JS descriptor tests remain distinct.

The ordinary public mutation helper is implemented and exported as announced. Each wrapper's sole declared `source_self_check` calls it on an independently invalid raw-state/fault-record anchor; D3 supplies its own real defined TS/canonical records for the same helper or its separately authored targeted matrices. The helper adds no declared assertion leaf. Complete actual import/check graph and entry points remain the 8-file/9-function graph above; source queries call no declared checks. All of this is SOURCE ONLY and UNRUN; final source readback is still in progress.

## D2 FINAL complete public-witness binding — NO-WRITE handoff — 2026-10-22

**SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED.** The complete adopted IV48/49 public binder is authored. D1's historical pending-stage descriptions above document its CLOSED boundary; they are superseded here. No `P12_ORDERED_BINDING_PENDING` remains in the current authority or fixtures. This is D2 source completion, not the lead's packet gate, an executed verifier success, reference freeze or release.

### Exact SIX changed paths and baseline

1. `oracle/p12/cache_authority.py`
2. `oracle/p12/iv48_decimal.py`
3. `oracle/p12/iv49_decimal.py`
4. `fixtures/p12/iv48.json`
5. `fixtures/p12/iv49.json`
6. `documentation/parts/p12/D_MATH_REVIEW.md`

All writes were authorized source-only escalations into these exact paths in the existing locked ROOT. Every command had the full absolute workdir. HEAD remains `2743bd6ad0cf8cd072a8a9b286824d3c2bca4f70`, branch feature/book-iv-implementation; the existing Book IV worktree lock was read back. These six files remain untracked at that baseline, so ordinary tracked Git diff is not their content review. Their contents were read as text and scoped whitespace/import/pending-guard searches were inspected. No compiler, parser, source import or test was used as a syntax check. No Git mutation occurred; there is no D2 commit SHA. Previous independent authorities, all production numerical models, old kernels/IV08/25 and Books I–III were read only.

### Final actual public function graph

`verify_record(chapter,state,record)` → `validate` ONCE → exact unavailable `{status,code,reason}` binding OR `bind_public(chapter,validatedRaw,tokens,record)` → `public_record_shape` → `PublicWitness` → the appropriate explicit fixed wrapper adapter → inherited `Witness.finish`. Finish checks the WHOLE ordered root, meaningful summary prefix, EVERY flattened `stepID_key`, every ordered six-field step, all tensors and complete texts before any successful report. No numeric three-field step projection can substitute for a public record.

`validate` independently checks exact27/28 fields, raw string, all26 finite/domains, nextID49, UTF16 length, all surrogate pairs/offsets, native strict UTF8 bytes, byte cap, raw a/b, nonempty and actual token cap in signed order. It uses old independent `_tiny.number` / Counter tokenization, not canonical raw helpers. Actual source fault reasons are declared metadata and are bound exactly; low-surrogate/after-ASCII handwritten fixtures exercise the added reason/offset branches. This final raw adapter supersedes D1's old `_rn.prompt` / `_old.prompt_mathematics` delegation description; those old files remain unchanged. No normalization, crop or retokenization of an accepted observed sequence is introduced.

IV48 `bind_growth` → exact setup → `bind_tokenizer` → independently empty cache → `bind_append` for each actual observed ID + growth_count → ONE `bind_full(reference)` → six `bind_comparison` calls → four growth integer tensors / finish → ordered summary/text/alias finish. IV49 `bind_decode` → setup/tokenizer → `bind_prefill` (ONE complete full call + actual capture) → append_decision → NON-EOS ONLY `bind_append(cached)` + separate `bind_full(uncached)` + six comparisons + prediction_comparison → actual independent learned-rule `bind_reverse` → three final integer tensors / finish → ordered summary/text/alias finish. EOS requires the whole cached/uncached/comparison/prediction regions and corresponding root keys to be ABSENT; it retains the prefill and terminal logical ID/strict strip/decode.

`bind_append` extracts ONLY named elementary leaves from actual evidence, then runs the already independent D1 `Graph` / `new_row_graph`; its basic operations use exact Fraction RN-even, gradual underflow and no FMA. Its explicit adapter binds every actual primitive operand/output, copied reshape/permutation, absolute position, Q/K rotation once, ALL retained K/V, explicit mask, all mix/WO/residual/LN/hidden3FFN/readout/distribution terms, every label/equation/explanation, tensor and provenance. Indexed names are beforeID0/afterK0/cached0/delta0, with no inserted underscores. ChoiceP is [V] Class, Logits [1,V] Position,Class. Metadata is declared from adopted actual sources; no equation/TS parser or generic numerical interpreter obtains mathematical expectations.

`bind_full` unscopes and verifies ALL F frames and 57 tensors using the old independent complete graph and per-primitive RN witness, then tightens EVERY actual elementary leaf to D1's four-ulp premise at the actual saved operand. The same per-record deterministic library memo spans every cached/full path and every repeated sqrt/exp/log/sin/cos call. There is no zero-input library shortcut or widened radius. All six comparison operands are independently verified BEFORE actual RN subtraction/abs/running-max binding. CompareAttention is pre-WO mixed/AttentionOHeads. Old full-prefix K/V also equal the verified prior cache exactly within that implementation; no universal Python-versus-TS float or greedy-ID equality is imposed. Actual greedy predicates use verified computed logits, lowest compact ties; predictionsEqual reports the actual two decisions.

`bind_tokenizer` retains the old independent native-codec/Counter FULL integer record/tensors/texts, binds TargetIDs/SourceBytes/learned rules to the independently reconstructed prefix, and declares the exact actual tokenizer step prose. `bind_reverse` uses those independently derived learned expansions and native strict-codec scalar records; no production or canonical decoder is imported. A finite external forged K/V payload still satisfies only the documented helper coherence precondition, never a provenance report. Produced public cache coordinates must instead match the independently reconstructed or previously verified rows in full.

Manual count contracts remain unchanged: G=Tk+3V+45 with63/67 tensors; full F=T²+43T+3TV+4 and57 tensors. Explicit public assembly preserves defaults IV48 371/306, IV49 375/236, EOS141/82; safe bounds439/325 and453/255, attainable431/325 for ababaa/merges2 and442/255 for ababab/merges2/nextID257; corresponding maximum EOS181/101. These are manually adopted source counts and deferred assertions, not observed outputs. Fixtures remain handwritten states/integer/symbolic anchors; no fixture was generated.

### Stable CLI / helper for D3 and owner relay

Both file-relative wrapper CLIs retain:

- no args OR `--self-check`: invoke ONLY the wrapper's declared `source_self_check` outside the JSON-fault catch; failed assertions/faults remain nonzero;
- `--verify JSON` OR `--verify -`: exact `{state,record}`, strict duplicate-key/non-JSON-constant parser; successful complete actual record returns `status=verified, scope=complete-ordered-numeric-record`; independently invalid state plus exact fault record returns `verified-expected-fault, scope=complete-unavailable-record`; broken evidence prints `verification-failed` and exits nonzero;
- `--math [JSON|-]`: explicitly `manuscript-math-only`, never a public witness report;
- imports/ordinary queries: ZERO declared self-check calls.

Exported ordinary assertion utility `check_record_mutations(chapter,state,record)` first verifies its caller-supplied real baseline and then recursively authors one-at-a-time numeric-nextafter, numeric-bool, string/bool, missing/extra/reordered dictionary and list/shape mutations through the public verifier. It does not generate reference records or import a producer. Wrappers use it on exact independent fault anchors; D3 can use it or its independently authored targeted matrices on complete actual TS and canonical outputs separately. Exhaustive whole-record mutation replay repeats numerical verification and remains a deferred owner resource cost, not a run performed here. The authority checks every expected field/copy; mutations are never dismissed merely because their values remain inside a continuous enclosure.

### Final declared import/check inventory — unchanged

Project import closure: each p12 wrapper → adjacent cache_authority → p11/sampling_authority → p11/inference_authority → p10/tiny_authority; the independent tokenizer loads only p09/iv39_integer, bpe_authority and utf8_authority via the retained file-relative loader. Thus each wrapper has8 project source paths; the two-wrapper packet has9 unique paths. Standard-library modules are not project source panels. No production/canonical/NumPy/TS parser import exists.

DECLARED SELF-CHECK graph: **8 declaring files / 9 distinct (file,function) entries; 7 explicit + 2 nested**:

| Declaring file | Function | Dispatch relationship |
| --- | --- | --- |
| oracle/p12/iv48_decimal.py | source_self_check | explicit leaf; no declared check calls |
| oracle/p12/iv49_decimal.py | source_self_check | explicit leaf; no declared check calls |
| oracle/p11/sampling_authority.py | source_self_check | explicit leaf |
| oracle/p11/inference_authority.py | source_self_check | explicit leaf |
| oracle/p10/tiny_authority.py | self_check | explicit leaf |
| oracle/p09/utf8_authority.py | self_check | explicit leaf |
| oracle/p09/iv39_integer.py | self_check | explicit; invokes the following TWO distinct functions |
| oracle/p09/bpe_authority.py | self_check | nested through iv39's math_self_check alias |
| oracle/p09/bpe_authority.py | boundary_self_check | separately nested through iv39 |

`cache_authority.py` declares NO self-check leaf. Ordinary graph/binder/assertion utilities do not add an entry to this declared graph. D3's once-per-(file,function) harness must count both BPE functions distinctly and avoid rerunning them after iv39 already invokes them. Canonical's separately owned8-files/8-functions,7-explicit+1-nested inventory is different. Owner reports B3 complete/CLOSED/source-adopted; its FINAL note was read: actual cache_growth/cached_vs_full/_raw_state/cache_prompt/chapter_record flows,11 raw files per chapter/12 unique packet, strict duplicate/non-JSON-constant parser, and no query checks replace stale staging guidance. No canonical source supplied mathematical truth to this verifier.

### Exact terminal relay

A2's appended final UI/ten-question inventory was read, and the lead reports adoption; historical A1 UI-pending statements are superseded. D2's exclusive authority binding does not substitute for D3's independent final actual UI/exercise/unit/V5 review, C2's final actual-flow MDX binding, E browser source, fresh F stable-core interval audit or the lead's integration gate. No unrelated source ownership is assumed. There is no unresolved inventory/permission blocker in D2 and no staged public adapter left to author.

**D2 FINAL PUBLIC-WITNESS BINDING COMPLETE — NO-WRITE after final text readback.** Lead must CLOSE D2 before granting a fresh writer any of these six paths. Parent has no routable ancestor ID: this note/final is the bounded lead relay; zero app messages were sent. ZERO nested spawn/resume/delegation, ZERO new worktrees, ZERO Git mutations. Human global max FOUR direct lead-owned agents respected; this is one slot.

Runtime0. ALL authored-module imports, test discovery/tests, numerical scratch, Python/NumPy/oracles, fixture generation, TS/typecheck/compiler/build/install/server/browser/Playwright/screenshots/a11y/offline/bench/profile/training remain **UNRUN**. Syntax/import linkage, mathematical witness execution, mutation coverage, canonical/TS separate verification and all runtime behavior remain unvalidated risks. HARD HOLD remains until BOTH FluxGeo M4+M5 completion AND explicit Book IV validation clearance. No runtime pass/freeze/release or book-progress increment is claimed; accepted baseline remains47/66 chapters,235 exercises,11/15 whole Parts.

IMPLEMENTATION COMPLETE — UNVALIDATED — OWNER VALIDATION REQUIRED
