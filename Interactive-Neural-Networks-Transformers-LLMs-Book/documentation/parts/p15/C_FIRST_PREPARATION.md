# IV61 — K61 independent FIRST preparation

2026-10-23. PREPARATION ONLY. Sole owned path: `documentation/parts/p15/C_FIRST_PREPARATION.md`.

This substantive FIRST was saved before any IV61 implementation consultation. No IV60 producer or preparation paper was read or changed. No IV61 application, API, schema, registry, code, oracle, fixture or test is adopted or authored here. All computational checks are **UNRUN** under the FluxGeo M4+M5 HOLD. This is manual exact-real algebra and a future teaching proposal, not implementation completion or runtime acceptance. Zero nested agents; no Git mutation, app messaging or background work.

Human-supplied source context, not independently Git-checked here: 59/66 source-reviewed chapters, 295 exercises, 14 whole Parts; actual IV59 checkpoint `4e91251edf70713513fedc68576a1a5d1aa5b251`; IV60 unsigned independent preparation remains active. These counts do not advance because this note exists.

## Read authority and exact curriculum identity

Read the Book-root `AGENTS.md`, `documentation/SOL_ULTRA_MASTER_EXECUTION_ASSIGNMENT.md`, `documentation/SUBAGENT_DISPATCH_TEMPLATE.md`, and the numerical, teaching and validation contracts both in `documentation/` and `documentation/dossier/`. Parent/local documentation AGENTS paths attempted by literal reads were absent. Explicit human preparation-only/no-execution instructions override broader historical implementation permissions and stale two-agent wording. No goal was created and no agents were launched.

Both `documentation/dossier/CURRICULUM_PLAN.json` and canonical `src/curriculum/plan.json` state exactly:

- ID/Part: `IV-61` / `p15`.
- Title: **Multi-Query and Grouped-Query Attention**.
- Slug: `multi-query-and-grouped-query-attention`.
- Prerequisites: `IV-29`, `IV-50`.
- Objective: “Explain query-head to key/value-head mappings and memory tradeoffs.”
- Flagship: “Vary Hq/Hkv and inspect exact sharing and computed cache sizes.”
- Numerical boundary: “Hq divisible by Hkv; heads sharing K/V are not independent projections.”
- The plan entries say `proposed`; that label is not current runtime evidence.

Read-only mathematical sources before this FIRST: `documentation/parts/p06/OWNER_DERIVATIONS.md`, `documentation/parts/p06/MATH_REVIEW.md`, and `documentation/parts/p12/OWNER_DERIVATIONS.md`. Their historical adoption reports are context, not a new source review of their implementations. IV29 requires explicit head-to-feature joining without averaging; IV50 derives separate K/V logical element counts, excludes Q/weights/runtime memory, and forbids fabricated latency claims. No earlier mathematical source is edited.

## Independent mapping proof and attention equations

A head is one query path through attention. A query asks which positions to mix; a key supplies a matching vector; a value supplies the vector being mixed. Sharing K/V does not merge query paths.

Let `Hq,Hkv` be positive integers with `Hkv <= Hq` and `Hq mod Hkv = 0`. Put `n = Hq/Hkv`. For zero-based query head `h` in `0..Hq-1`, select **both** K and V using `g(h) = floor(h/n)`. Euclidean division gives exactly one `h=g*n+u`, with `0 <= u < n`. Thus group g receives the contiguous heads `g*n .. (g+1)*n-1`; there are n heads per group, every head appears once, and `0 <= g < Hkv`. This proves the intended mapping rather than an implicit repeat convention.

For Hq=4 the maps are MQA1 `[0,0,0,0]`, GQA2 `[0,0,1,1]`, MHA4 `[0,1,2,3]`. `h mod Hkv` would instead give GQA2 `[0,1,0,1]`, changing head identity. It is a different ordering unless Q and downstream output weights are also consistently relabelled. Here their labels are fixed.

Named shapes: Q `[B,Hq,T,Dk]`; K `[B,Hkv,T,Dk]`; V `[B,Hkv,T,Dv]`; raw/scaled scores and probabilities `[B,Hq,T,T]`; head outputs `[B,Hq,T,Dv]`; join `[B,T,Hq*Dv]`. The KV axis never replaces the query-head axis in scores, probabilities or outputs.

For each b,h,i,j, raw is the ordered feature sum of `Q[b,h,i,f]*K[b,g(h),j,f]`; score is raw divided by `sqrt(Dk)`. Allowed keys satisfy `j<=i` (and any explicitly composed validity mask). Maximum m is over allowed keys only; allowed exponentials are `exp(score-m)`; denominator accumulates allowed terms in ascending j from zero. P is that quotient for allowed keys and structural exact zero for forbidden keys. O accumulates `P*V[b,g(h),j,f]` in ascending j from zero. Fully masked rows are `Unavailable(FULLY_MASKED_ROW)`, never a manufactured distribution.

## Candidate data and first GQA2 derivation

Candidate only: B=1, T=2, Hq=4, Dk=Dv=2, Hkv in {1,2,4}. All data are disclosed, untrained, hand-authored toy vectors. They are not embeddings, trained projections, an adopted API or a schema. Set row0 Q equal to row1 Q explicitly, so all raw score cells are still calculated even where causality later forbids key1.

Query heads at EACH row: Q0=(1,0), Q1=(0,1), Q2=(1,1), Q3=(1,-1).

| KV group | K at key0; key1 | V at key0; key1 |
| --- | --- | --- |
| 0 | (1,0); (0,1) | (1,0); (0,1) |
| 1 | (1,1); (1,-1) | (2,0); (0,2) |
| 2 | (1,0); (-1,1) | (1,2); (2,-1) |
| 3 | (0,1); (1,0) | (-1,1); (1,1) |

Define a=1/sqrt(2), r=exp(a)>1, A=1+r, C=1+r^2. These are exact-real symbols, not runtime words or rounded constants. For GQA2 at row1:

| h -> g | raw pair; scaled pair | allowed maximum; shifts | exponentials; ordered denominator | P; O |
| --- | --- | --- | --- | --- |
| 0 -> 0 | (1,0); (a,0) | a; (0,-a) | (1,r^-1); (0+1)+r^-1 | (r/A,1/A); (r/A,1/A) |
| 1 -> 0 | (0,1); (0,a) | a; (-a,0) | (r^-1,1); (0+r^-1)+1 | (1/A,r/A); (1/A,r/A) |
| 2 -> 1 | (2,0); (2a,0) | 2a; (0,-2a) | (1,r^-2); (0+1)+r^-2 | (r^2/C,1/C); (2r^2/C,2/C) |
| 3 -> 1 | (0,2); (0,2a) | 2a; (-2a,0) | (r^-2,1); (0+r^-2)+1 | (1/C,r^2/C); (2/C,2r^2/C) |

For example h2 dot products are `(1*1+1*1, 1*1+1*(-1))=(2,0)`. Its two value products are `(2r^2/C,0)` and `(0,2/C)`; ordered component sums from zero give `(2r^2/C,2/C)`. h0 and h1 share the same K/V but have different Q and probabilities, since r>1. Sharing K/V does not force equal outputs.

At row0 only key0 is allowed. Each allowed shift is zero, exponential one, denominator `0+1=1`, P=(1,0); outputs are `(1,0),(1,0),(2,0),(2,0)` in head order. Forbidden raw scores still exist; their exponentials do not participate. The row0 joined vector is `(1,0,1,0,2,0,2,0)`. Row1 joins to `(r/A,1/A,1/A,r/A,2r^2/C,2/C,2/C,2r^2/C)`. The full scalar worksheet and comparisons are continued below in this same sole note.

## Independent logical-cache derivation

One layer retains one Dk-key and one Dv-value per batch entry, token and KV group. K elements=`B*T*Hkv*Dk`; V elements=`B*T*Hkv*Dv`. Add, then multiply by bytes per element: **`B*T*Hkv*(Dk+Dv)*elementBytes`**. Do not add another factor two: the sum already includes both tensors. Multiple layers would sum their counts (or multiply by L only for identical dimensions), as in IV50.

For B=1,T=2,Dk=Dv=2,elementBytes=2:

| Hkv | K elements | V elements | total elements | logical bytes, one layer |
| --- | --- | --- | --- | --- |
| 1 | 4 | 4 | 8 | 16 |
| 2 | 8 | 8 | 16 | 32 |
| 4 | 16 | 16 | 32 | 64 |

These are paper storage counts under a hypothetical two-byte representation. No two-byte arithmetic, allocation, cache traffic, memory measurement or benchmark was executed. Q activations, projection weights, head outputs, joined outputs, metadata, runtime arrays/allocator and implementation duplication are excluded. The toy's eventual arithmetic authority would still need its own binary64 contract. Hkv changes what K/V are shared, not the number of Q paths. Arbitrary MHA is not losslessly compressed by this operation.

## Boundary and remaining preparation scope

All maximum candidate scalar slots must validate even when inactive: 16 Q slots, 16 K slots and 16 V slots (48 in total); the maximum four-group K/V bank is not a claim that all four groups are active or cached in MQA/GQA. Invalid dormant group2/3 data must not become accepted by choosing Hkv1/2. Input and intermediate finite checks, exact masks, explicit causality and zero/signed-zero handling remain future numerical requirements.

Only this note is writable. Remaining work in it: full dot/softmax/value-product/ordered-sum evidence for GQA2, MQA1 and MHA4 including row0; modulo counterexample; head-join proof; limitations; precisely five future concept designs; bounded read-only reconciliation with IV29/IV50 only if needed. No implementation consultation is necessary for the independent algebra. All execution remains UNRUN.

## Completed independent scalar worksheet — exact real only

The continuation below finishes the early FIRST without revising its candidate status. Indices are zero-based. The batch index is always zero. Each score is computed for both keys at both rows; equality of the two raw rows follows from the explicitly duplicated Q rows, not from skipping a masked score. Symbols A and C are scalar denominators (`A=1+r`, `C=1+r^2`); use J for the joined tensor to avoid confusing it with C.

For two features the declared dot order is `((0+q0*k0)+q1*k1)`. The complete distinct head/group dot calculations needed by all three settings are:

| h,g | key0 ordered products and sum | key1 ordered products and sum | raw pair | score pair (divide each raw by sqrt(2)) |
| --- | --- | --- | --- | --- |
| 0,0 | `(0+1*1)+0*0=1` | `(0+1*0)+0*1=0` | (1,0) | (a,0) |
| 1,0 | `(0+0*1)+1*0=0` | `(0+0*0)+1*1=1` | (0,1) | (0,a) |
| 2,1 | `(0+1*1)+1*1=2` | `(0+1*1)+1*(-1)=0` | (2,0) | (2a,0) |
| 3,1 | `(0+1*1)+(-1)*1=0` | `(0+1*1)+(-1)*(-1)=2` | (0,2) | (0,2a) |
| 2,0 | `(0+1*1)+1*0=1` | `(0+1*0)+1*1=1` | (1,1) | (a,a) |
| 3,0 | `(0+1*1)+(-1)*0=1` | `(0+1*0)+(-1)*1=-1` | (1,-1) | (a,-a) |
| 1,1 | `(0+0*1)+1*1=1` | `(0+0*1)+1*(-1)=-1` | (1,-1) | (a,-a) |
| 2,2 | `(0+1*1)+1*0=1` | `(0+1*(-1))+1*1=0` | (1,0) | (a,0) |
| 3,3 | `(0+1*0)+(-1)*1=-1` | `(0+1*1)+(-1)*0=1` | (-1,1) | (-a,a) |

An expression containing a zero here is an exact-real product. It does not assert a binary64 sign bit for the resulting zero. Scaling zero gives real zero. Scaling 2 gives `2/sqrt(2)=2a`.

### Row1 GQA2: all four query heads

Both keys are allowed. The maximum/shift/exponential/denominator table in the early FIRST is complete; here it is expanded to keep every stage and both probabilities explicit:

| h,g | s0,s1 | m | allowed shifts s0-m,s1-m | E0,E1 | ordered Z | P0,P1 |
| --- | --- | --- | --- | --- | --- | --- |
| 0,0 | a,0 | a | 0,-a | 1,r^-1 | `(0+1)+r^-1` | r/A,1/A |
| 1,0 | 0,a | a | -a,0 | r^-1,1 | `(0+r^-1)+1` | 1/A,r/A |
| 2,1 | 2a,0 | 2a | 0,-2a | 1,r^-2 | `(0+1)+r^-2` | r^2/C,1/C |
| 3,1 | 0,2a | 2a | -2a,0 | r^-2,1 | `(0+r^-2)+1` | 1/C,r^2/C |

For example `1/(1+r^-1)=r/(1+r)` and `r^-1/(1+r^-1)=1/(1+r)`. Multiplying numerator and denominator by r proves the first row; multiplying by r^2 proves the analogous C forms. This algebra is separate from any eventual floating-point evaluation. Since `exp(0)=1`, every nonempty row has Z at least one in stable exact-real form.

Value products below list **both component multiplications** for each key. Output order is `((0+key0_product)+key1_product)` per feature.

| h,g | key0 product P0*V0 | key1 product P1*V1 | ordered output sums | O at row1 |
| --- | --- | --- | --- | --- |
| 0,0 | `((r/A)*1,(r/A)*0)=(r/A,0)` | `((1/A)*0,(1/A)*1)=(0,1/A)` | `((0+r/A)+0,(0+0)+1/A)` | (r/A,1/A) |
| 1,0 | `((1/A)*1,(1/A)*0)=(1/A,0)` | `((r/A)*0,(r/A)*1)=(0,r/A)` | `((0+1/A)+0,(0+0)+r/A)` | (1/A,r/A) |
| 2,1 | `((r^2/C)*2,(r^2/C)*0)=(2r^2/C,0)` | `((1/C)*0,(1/C)*2)=(0,2/C)` | `((0+2r^2/C)+0,(0+0)+2/C)` | (2r^2/C,2/C) |
| 3,1 | `((1/C)*2,(1/C)*0)=(2/C,0)` | `((r^2/C)*0,(r^2/C)*2)=(0,2r^2/C)` | `((0+2/C)+0,(0+0)+2r^2/C)` | (2/C,2r^2/C) |

Heads0/1 share group0 yet have reversed probabilities. Heads2/3 share group1 yet also reverse their probabilities. Their query vectors remain distinct. Every P row sums to one, but O for group1 has component sum two because its values are (2,0) and (0,2). An attention output is a value mixture, not itself a normalized probability vector.

### Row1 MQA1 comparison: every head uses group0

Only the K/V selection changes; all four query vectors and their head labels stay fixed. Heads0/1 coincide with their GQA2 calculations; their full entries are retained here so the comparison does not conceal any stage.

| h,g | raw | s0,s1 | m | allowed shifts | E0,E1 | ordered Z | P0,P1 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 0,0 | (1,0) | a,0 | a | 0,-a | 1,r^-1 | `(0+1)+r^-1` | r/A,1/A |
| 1,0 | (0,1) | 0,a | a | -a,0 | r^-1,1 | `(0+r^-1)+1` | 1/A,r/A |
| 2,0 | (1,1) | a,a | a | 0,0 | 1,1 | `(0+1)+1=2` | 1/2,1/2 |
| 3,0 | (1,-1) | a,-a | a | 0,-2a | 1,r^-2 | `(0+1)+r^-2` | r^2/C,1/C |

| h,g | key0 product | key1 product | ordered output sums | O at row1 |
| --- | --- | --- | --- | --- |
| 0,0 | `((r/A)*1,(r/A)*0)=(r/A,0)` | `((1/A)*0,(1/A)*1)=(0,1/A)` | `((0+r/A)+0,(0+0)+1/A)` | (r/A,1/A) |
| 1,0 | `((1/A)*1,(1/A)*0)=(1/A,0)` | `((r/A)*0,(r/A)*1)=(0,r/A)` | `((0+1/A)+0,(0+0)+r/A)` | (1/A,r/A) |
| 2,0 | `((1/2)*1,(1/2)*0)=(1/2,0)` | `((1/2)*0,(1/2)*1)=(0,1/2)` | `((0+1/2)+0,(0+0)+1/2)` | (1/2,1/2) |
| 3,0 | `((r^2/C)*1,(r^2/C)*0)=(r^2/C,0)` | `((1/C)*0,(1/C)*1)=(0,1/C)` | `((0+r^2/C)+0,(0+0)+1/C)` | (r^2/C,1/C) |

Head2 is uniform because its two dot scores tie, not because MQA requires uniform attention. MQA has one KV group, not one query head. Head3 is nonuniform although it shares K/V with the uniform head2.

### Row1 MHA4 comparison: query head h uses group h

| h,g | raw | s0,s1 | m | allowed shifts | E0,E1 | ordered Z | P0,P1 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 0,0 | (1,0) | a,0 | a | 0,-a | 1,r^-1 | `(0+1)+r^-1` | r/A,1/A |
| 1,1 | (1,-1) | a,-a | a | 0,-2a | 1,r^-2 | `(0+1)+r^-2` | r^2/C,1/C |
| 2,2 | (1,0) | a,0 | a | 0,-a | 1,r^-1 | `(0+1)+r^-1` | r/A,1/A |
| 3,3 | (-1,1) | -a,a | a | -2a,0 | r^-2,1 | `(0+r^-2)+1` | 1/C,r^2/C |

| h,g | key0 product | key1 product | ordered output sums | O at row1 |
| --- | --- | --- | --- | --- |
| 0,0 | `((r/A)*1,(r/A)*0)=(r/A,0)` | `((1/A)*0,(1/A)*1)=(0,1/A)` | `((0+r/A)+0,(0+0)+1/A)` | (r/A,1/A) |
| 1,1 | `((r^2/C)*2,(r^2/C)*0)=(2r^2/C,0)` | `((1/C)*0,(1/C)*2)=(0,2/C)` | `((0+2r^2/C)+0,(0+0)+2/C)` | (2r^2/C,2/C) |
| 2,2 | `((r/A)*1,(r/A)*2)=(r/A,2r/A)` | `((1/A)*2,(1/A)*(-1))=(2/A,-1/A)` | `((0+r/A)+2/A,(0+2r/A)+(-1/A))` | ((r+2)/A,(2r-1)/A) |
| 3,3 | `((1/C)*(-1),(1/C)*1)=(-1/C,1/C)` | `((r^2/C)*1,(r^2/C)*1)=(r^2/C,r^2/C)` | `((0+(-1/C))+r^2/C,(0+1/C)+r^2/C)` | ((r^2-1)/C,1) |

The final second coordinate is `(1+r^2)/C=1`, by exact algebra. Negative value products survive in the calculation even when the final coordinate is positive. Heads0/2 have equal probabilities in this MHA example but different outputs because their values differ; equal attention maps do not establish equal messages or independent statistical behavior.

### Row0 causality: every score cell retained, only key0 normalized

The allowed mask is `(true,false)` for EACH head, independently of Hkv. This table explicitly retains all raw/scaled score pairs. m is the maximum over the singleton allowed set, including when the forbidden score is larger.

| mode | h,g | raw key0,key1 | scaled key0,key1 | allowed m |
| --- | --- | --- | --- | --- |
| GQA2 | 0,0 | 1,0 | a,0 | a |
| GQA2 | 1,0 | 0,1 | 0,a | 0 |
| GQA2 | 2,1 | 2,0 | 2a,0 | 2a |
| GQA2 | 3,1 | 0,2 | 0,2a | 0 |
| MQA1 | 0,0 | 1,0 | a,0 | a |
| MQA1 | 1,0 | 0,1 | 0,a | 0 |
| MQA1 | 2,0 | 1,1 | a,a | a |
| MQA1 | 3,0 | 1,-1 | a,-a | a |
| MHA4 | 0,0 | 1,0 | a,0 | a |
| MHA4 | 1,1 | 1,-1 | a,-a | a |
| MHA4 | 2,2 | 1,0 | a,0 | a |
| MHA4 | 3,3 | -1,1 | -a,a | -a |

For EVERY row of this table: allowed shift=`s0-m=0`; allowed exponential=`exp(0)=1`; ordered allowed denominator=`0+1=1`; P0=`1/1=1`; P1 is structural exact zero. There is **no allowed shift or evaluated exponential for key1**. An optional full-width exponential-contribution display may show `(1,0)` only if zero is labelled “masked, not exponentiated.” No fictitious `exp(forbidden score)=0` identity is used. In particular row0 MHA head3 has m=-a, not +a.

All row0 value products and sums, including the zero terms, are:

| mode | h,g | key0 product `1*V0` | key1 product `0*V1` | ordered sums and O |
| --- | --- | --- | --- | --- |
| GQA2 | 0,0 | (1*1,1*0)=(1,0) | (0*0,0*1)=(0,0) | ((0+1)+0,(0+0)+0)=(1,0) |
| GQA2 | 1,0 | (1*1,1*0)=(1,0) | (0*0,0*1)=(0,0) | ((0+1)+0,(0+0)+0)=(1,0) |
| GQA2 | 2,1 | (1*2,1*0)=(2,0) | (0*0,0*2)=(0,0) | ((0+2)+0,(0+0)+0)=(2,0) |
| GQA2 | 3,1 | (1*2,1*0)=(2,0) | (0*0,0*2)=(0,0) | ((0+2)+0,(0+0)+0)=(2,0) |
| MQA1 | 0,0 | (1*1,1*0)=(1,0) | (0*0,0*1)=(0,0) | ((0+1)+0,(0+0)+0)=(1,0) |
| MQA1 | 1,0 | (1*1,1*0)=(1,0) | (0*0,0*1)=(0,0) | ((0+1)+0,(0+0)+0)=(1,0) |
| MQA1 | 2,0 | (1*1,1*0)=(1,0) | (0*0,0*1)=(0,0) | ((0+1)+0,(0+0)+0)=(1,0) |
| MQA1 | 3,0 | (1*1,1*0)=(1,0) | (0*0,0*1)=(0,0) | ((0+1)+0,(0+0)+0)=(1,0) |
| MHA4 | 0,0 | (1*1,1*0)=(1,0) | (0*0,0*1)=(0,0) | ((0+1)+0,(0+0)+0)=(1,0) |
| MHA4 | 1,1 | (1*2,1*0)=(2,0) | (0*0,0*2)=(0,0) | ((0+2)+0,(0+0)+0)=(2,0) |
| MHA4 | 2,2 | (1*1,1*2)=(1,2) | (0*2,0*(-1))=(0,0) | ((0+1)+0,(0+2)+0)=(1,2) |
| MHA4 | 3,3 | (1*(-1),1*1)=(-1,1) | (0*1,0*1)=(0,0) | ((0+(-1))+0,(0+1)+0)=(-1,1) |

These zero-products are mathematical contributions from finite V. A future implementation may skip forbidden multiplications but must still validate the supplied V entries, preserve the declared structural zeros and never use `0*NaN` to hide invalid input. A saved arithmetic trace must describe the actual chosen implementation order rather than fabricate skipped operations.

### Head join: all outputs retained in query-head order

For each b,i, perform the explicit axis move `[B,Hq,T,Dv] -> [B,T,Hq,Dv]`, then join the adjacent head/feature axes. The defining copy is

`J[b,i,h*Dv+f] = OHeads[b,h,i,f]`.

It never adds or averages heads, never substitutes g(h) for h, and never divides the joined width by the sharing ratio. Since `0<=f<Dv`, Euclidean division of c by Dv uniquely recovers `h=floor(c/Dv)`, `f=c mod Dv`. This proves the join is bijective for each token. Source flat offset is `((b*Hq+h)*T+i)*Dv+f`; destination offset is `(b*T+i)*(Hq*Dv)+h*Dv+f`. A reshape alone cannot implement this axis move.

For the candidate all three joined tensors have `[1,2,8]`, with rows:

| mode | row0 J | row1 J |
| --- | --- | --- |
| GQA2 | (1,0,1,0,2,0,2,0) | (r/A,1/A,1/A,r/A,2r^2/C,2/C,2/C,2r^2/C) |
| MQA1 | (1,0,1,0,1,0,1,0) | (r/A,1/A,1/A,r/A,1/2,1/2,r^2/C,1/C) |
| MHA4 | (1,0,2,0,1,2,-1,1) | (r/A,1/A,2r^2/C,2/C,(r+2)/A,(2r-1)/A,(r^2-1)/C,1) |

If a later authorized lesson also supplies an output matrix, its shape must be `[8,Dout]`; `Y[b,i,d]` is the ordered sum from zero over c=0..7 of `J[b,i,c]*WO[c,d]`. No WO values were supplied for this candidate, so no numerical Y, output projection schema, identity WO or extra normalization is invented here. The fully specified output is OHeads and its joined J. WO may mix signed coordinates and cannot be presented as a probability normalization.

### Explicit wrong-modulo counterexample

For GQA2, correct h1 belongs to group0 because `floor(1/2)=0`. Modulo would assign group1 because `1 mod 2=1`. Keep the actual Q1=(0,1) and all output-head labels fixed.

- Correct row1 raw=(0,1), scores=(0,a), P=(1/A,r/A), values from group0, O=(1/A,r/A), with component sum one.
- Wrong row1 raw=(1,-1), scores=(a,-a), m=a, shifts=(0,-2a), exponentials=(1,r^-2), Z=`(0+1)+r^-2`, P=(r^2/C,1/C). Products are `(2r^2/C,0)` and `(0,2/C)`; ordered O=(2r^2/C,2/C), with component sum two.
- Already at row0 the correct output is (1,0), whereas modulo gives (2,0), despite both probability rows being (1,0). Probability agreement alone cannot establish correct grouping.

The different component sums prove inequality without decimals or runtime assumptions. Modulo is not wrong for every conceivable labelled architecture; it is wrong for this **specified contiguous mapping with unchanged head labels**. It coincides with the correct map at the endpoints Hkv1 and Hkv4, so checking only MQA/MHA endpoints would miss the GQA2 error.

## Logical cache, work and equivalence limitations

Under equal scalar byte width for K and V, count actual tensor entries before bytes:

`NK = B*T*Hkv*Dk`, `NV = B*T*Hkv*Dv`,
`cacheBytes = (NK+NV)*elementBytes = B*T*Hkv*(Dk+Dv)*elementBytes`.

If Dk=Dv=d, algebra permits `2*B*T*Hkv*d*elementBytes`; that two REPLACES the equal-width sum and must never be multiplied into `(Dk+Dv)` a second time. If widths differ, the sum remains necessary. With different K/V storage widths, count `NK*keyBytes + NV*valueBytes` instead; the present candidate fixes both at two and does not introduce such a control.

For the candidate, K/V shapes are `[1,Hkv,2,2]` each; NK=NV=`1*2*Hkv*2=4*Hkv`; total elements=`8*Hkv`; logical bytes=`16*Hkv`. Thus 16/32/64 bytes follow in that order, with GQA2 half and MQA1 one quarter of MHA4's one-layer logical payload at fixed B,T,Dk,Dv and representation. These are exact count ratios under stated assumptions, not measured memory reductions. Per newly stored token the analogous logical increments would be 8/16/32 bytes. The actual candidate still has T=2; no append implementation is proposed.

Q retains `[1,4,2,2]`, 16 activation scalars in the two-row forward example, independent of Hkv. It is excluded from the KV cache. Weights, scores, P, OHeads, J, readouts, cache metadata, object/array overhead, allocator reservations, temporary repeated K/V, alignment, layers beyond this one and cache traffic are also excluded. A hypothetical two-byte payload does not mean the arrays of an eventual JavaScript/NumPy implementation occupy two bytes per entry or that its operations have two-byte numerical error. No quantizer, cast, allocator, resident-memory observation or system measurement exists in this preparation.

The dense full-score tensor still has `B*Hq*T*T=1*4*2*2=16` cells, not `B*Hkv*T*T`. There are three causally allowed query/key pairs per head, hence 12 allowed cells and four forbidden cells; the candidate still computes all 16 raw score cells. A hypothetical one-query attention over two stored keys would have `B*Hq*2=8` scores. These are mathematical cell counts, not timings or hardware instructions. Sharing K/V alone does not remove query-specific score/value paths. No latency, bandwidth, kernel efficiency or speedup follows from the payload ratio.

Exact relation to MHA is limited: given a particular grouped model, define expanded per-query-head keys and values by `Kexpanded[h]=K[g(h)]`, `Vexpanded[h]=V[g(h)]`. For unchanged Q/mask/WO, each indexed dot, probability and value sum is identical in exact real arithmetic. This is an MHA-shaped representation with tied/repeated K/V, which may waste physical storage if materialized. It does not prove arbitrary independently parameterized MHA can be mapped back without changing outputs. To represent arbitrary MHA tensors by literal grouping, all original heads within each proposed group would have to share the same K AND V; averaging unequal vectors does not satisfy that condition. Accidental matching outputs for a particular Q are a weaker condition and do not establish model equivalence.

Our supplied group bank is intentionally different across groups. Switching Hkv selects group0 only, then groups0/1, then all four, with the specified mapping. It therefore changes which key/value vectors heads1/2/3 use; different joined rows are expected. This comparison demonstrates an architectural restriction and logical storage tradeoff, not a lossless compression procedure, equal model quality, learned behavior or production LLM capability. A changed mapping/head configuration would require a newly coherent cache; an old cache cannot silently be relabelled as valid for the changed model.

## Owner steering incorporated — bounded future dimensions, still unsigned

The owner clarified during this preparation that the exact flagship requires varying **both** Hq and Hkv. The Hq=4 worked fixture above is retained unchanged; it cannot by itself be the eventual complete interaction. Recommend future bounded Hq=1..4 and Hkv=1..4, with the mandatory integer conditions `Hkv<=Hq` and `Hq mod Hkv=0`. This is an unsigned mathematical recommendation, not an adopted public field/control/validation schema.

| Hq | valid Hkv | exact head-to-group maps, in the same order |
| --- | --- | --- |
| 1 | 1 | [0] |
| 2 | 1,2 | [0,0]; [0,1] |
| 3 | 1,3 | [0,0,0]; [0,1,2] |
| 4 | 1,2,4 | [0,0,0,0]; [0,0,1,1]; [0,1,2,3] |

Thus 3/1 and 3/3 are valid; an odd query-head count is not inherently invalid. 4/3 is invalid because four is not divisible by three; 3/2 is likewise invalid. Do not round a nonintegral group width or silently drop/duplicate heads. At Hq1/Hkv1 the MQA and MHA endpoint descriptions coincide.

For these future dimension choices retain the maximum candidate bank with four query heads and four KV groups, both token rows and both features. All **48** scalar slots must validate on every input, including Q head3 when Hq3 and KV group3 when Hkv3 (and every other inactive slot). Active Q has shape `[1,Hq,2,2]`, active K/V `[1,Hkv,2,2]`, P `[1,Hq,2,2]`, OHeads `[1,Hq,2,2]`, and J `[1,2,2*Hq]`. Hq3/Hkv1 therefore has THREE output-head paths and six joined features, despite a single KV group. These shapes are mathematical notation, not an adopted record layout.

The owner also requests future analytical scalar storage choices of **2, 4 or 8 bytes**, while arithmetic remains **binary64**. These choices change the paper payload count only. They do not quantize K/V, change any Q/K/V value or arithmetic precision, allocate the hypothetical payload, measure allocator memory, measure cache traffic or establish latency. For B1,T2,Dk=Dv2 the count is `8*Hkv*elementBytes`:

| Hkv | at 2 bytes/scalar | at 4 bytes/scalar | at 8 bytes/scalar |
| --- | --- | --- | --- |
| 1 | 16 | 32 | 64 |
| 2 | 32 | 64 | 128 |
| 3 | 48 | 96 | 192 |
| 4 | 64 | 128 | 256 |

Each entry is one-layer logical bytes. Hkv3 is available only with Hq3 in the recommended bounded domain. At fixed Hkv, changing Hq changes Q activation and output shapes but not this cache payload formula; this does not imply constant runtime work. At fixed Hq the logical cache fraction relative to its MHA endpoint is Hkv/Hq under identical other assumptions (for example 3/1 versus 3/3 gives 16 versus 48 bytes at two bytes/scalar).

## Numerical hazards and scope limits for later ownership

These are paper requirements and counterexamples, not authored or executed validation:

- **Empty allowed set:** apply the causal predicate to absolute query/key positions. With this two-row self-attention fixture, row0 has one key and row1 two; adding any future validity mask can create an empty intersection. Return `Unavailable(FULLY_MASKED_ROW)` for such a row; do not return uniform P, zero output, NaN or silently unmask a key. A causal query is permitted to attend to itself (`j<=i`), not only earlier keys (`j<i`). A cached new row must use its absolute position, not automatically local index zero.
- **Ordinary zeros:** a zero query or all-zero keys are legal finite inputs. They produce tied allowed scores and a uniform distribution over the nonempty allowed set. Zero values produce zero mixtures; they do not imply absent heads or invalid masks. Sharing K/V never requires distinct numeric Q vectors: the default four are distinct, while an edit may make two equal without merging their query-head identities.
- **Signed zero:** this exact-real worksheet identifies +0 and -0. It does not certify bitwise signs, reciprocals of zero or serialized word patterns. A future implementation must distinguish structural probability zeros from allowed exponential underflow and must specify any signed-zero copy/assertion policy separately. No epsilon is allowed to turn a forbidden zero into positive mass. Zero or signed-zero head counts are invalid; cache counts at analytical T=0 can be zero without constructing a forbidden zero-axis tensor. T=0 is not a new input in the present T2 candidate.
- **Maximum-bank validation:** changing Hq, Hkv or a disclosure/selector must not hide a nonfinite or out-of-domain inactive scalar. Check all 16 Q, 16 K and 16 V bank entries, including forbidden positions and inactive groups/heads. Future editable bounds and trust-boundary shape/container checks still require owner decisions; this note adopts no new error API or failure precedence. Dense rectangular finite inputs and supported integer dimensions remain mandatory under the existing numerical contract.
- **Finite intermediates:** finite inputs alone do not prevent dot-product, scaling, subtraction, value-product or sum overflow. A forbidden raw score still belongs to the promised fully computed score tensor and must not hide invalid arithmetic. `0*NaN` and `0*infinity` cannot be used as a masking shortcut. Validate V even if its current probability is zero. A nonempty stable row has an exact-real maximum term one, a positive Z and nonpositive allowed shifts; finite-word arithmetic and subtraction of extreme finite scores still need explicit later review. Allowed exponential underflow is a numerical event, not proof of a causal mask.
- **Order and proof limits:** each worksheet sum declares its order from zero; algebraic simplification is an independent exact-real authority, not a claim that binary64 words equal these expressions. No libm result, runtime decimals, tolerance, precision calibration or bitwise parity is asserted. All V0/V1/V2/V4/V5/V6 executions are UNRUN. **V3 is not applicable to this forward-attention/cache-arithmetic-only scope**: there is no loss, derivative, parameter update or training operation. No gradient check was run; future training would need separate authority.

The candidate is useful as supplied. Keep GQA2 as the opening worked case: only groups0/1 are active, the two shared-query pairs disagree, and their value mixtures visibly differ in scale. Introduce a=1/sqrt(2) only after displaying one concrete two-product dot score; introduce r as a shorthand for its exponential before the compact ratio tables. Copying Q across rows simplifies the row0 explanation while preserving full forbidden score cells. Reveal groups2/3 when comparing the MHA endpoint; their signed values and distinct keys catch mistakes that basis-only values could hide. Do not simplify all KV groups into identical copies, which would erase the important wrong-mapping counterexample. The full table belongs in progressive explanation rather than an unexplained first-view formula wall. This is a teaching recommendation only, not a UI design adoption.

## Precisely five future graded concept designs

These five designs meet the proposed one-vocabulary/two-shape-or-arithmetic/one-edit-prediction/one-transfer pattern. They specify reasoning for future authoring; no questions, answers, IDs, live selectors or grading interfaces are implemented or registered.

1. **Vocabulary — one KV group does not mean one query head.** Prompt: “For Hq3/Hkv1, how many query paths and KV groups exist?” Options: A, three query paths and one KV group; B, one query path and one KV group; C, three query paths and three KV groups. Correct: **A**. Feedback: each h retains its own Q and output; only K/V are shared. B incorrectly merges queries; C describes the MHA3 endpoint rather than MQA. Define “group” as one K sequence plus its matching V sequence, not a collection of tokens.

2. **Shapes and divisibility — odd head counts can be legal.** Prompt: “With B1,T2,Dk=Dv2, which proposed setting and joined shape are legal?” Options: A, Hq4/Hkv3 with J `[1,2,8]`; B, Hq3/Hkv3 with J `[1,2,6]`; C, Hq3/Hkv1 with J `[1,2,2]`. Correct: **B**. Feedback: Hq3/Hkv3 maps [0,1,2]; both Q and K/V have `[1,3,2,2]`, and three value-head pairs give six joined features. A fails divisibility even though its proposed joined width happens to be eight. C has legal head counts but its joined width must be six; the KV-head count does not determine the number of output heads. Explicitly contrast valid 3/1 and 3/3 with invalid 4/3.

3. **Arithmetic from the worked GQA2 numbers — add K and V once.** Prompt: “For B1,T2,Hkv2,Dk=Dv2, how many logical cache bytes at two bytes per scalar, then at four?” Options: A, 16 then 32; B, 32 then 64; C, 64 then 128. Correct: **B**. Work: K has `1*2*2*2=8` scalars, V another eight; `(8+8)*2=32`, then `(8+8)*4=64`. A omits one payload; C adds an extra factor two after already counting K and V. Feedback must say these are analytical logical counts and that binary64 arithmetic, actual allocation and cache traffic were not changed or measured. The proposed live version should use the actually selected valid dimensions and byte assumption, rather than a canned claim about a benchmark.

4. **Edit prediction — shared K/V, separately editable Q.** At the Hq4/Hkv2 hand fixture, change only row1 Q1 from (0,1) to (1,0), keeping K/V and Q0 fixed. Prompt: “What happens to row1 head1?” Options: A, its output remains (1/A,r/A) because K/V are shared; B, its scores become (a,0), P and O become (r/A,1/A), matching head0 at that row; C, it is reassigned to group1. Correct: **B**. Feedback derives the new two dot products (1,0), uses the unchanged group0 values and normalizes exactly as the worksheet. Q edits can change a mixture without changing grouping or logical cache size. Equal numeric Q vectors are allowed; this prediction does not assert a real model's operational cache-reuse policy.

5. **Transfer/counterexample — expose modulo and the compression misconception.** Prompt: “Can `h mod Hkv` replace the contiguous map for the fixed Hq4/Hkv2 head labels without changing this result?” Options: A, no: head1 switches from group0 to group1 and even its row0 output changes from (1,0) to (2,0); B, yes: both maps use each KV group twice; C, yes: fewer KV heads always losslessly compress MHA. Correct: **A**. Feedback follows `floor(1/2)=0` versus `1 mod 2=1`, then the causal singleton mixture. Balanced group counts are insufficient; coordinate identity matters. Row1's output sums one versus two provide an independent symbolic witness. C also confuses architectural sharing with a guarantee of preserving arbitrary MHA outputs or model quality.

## Beginner vocabulary, links and bounded reconciliation

A **tensor** is an array with named axes; a shape lists each axis length in order. A **batch entry** is one sequence, a **token position** indexes a row within it, and a **feature** is one scalar coordinate of a vector. A **query head** is one query-specific matching-and-mixture path, a **KV group** supplies the key and value sequences shared by selected paths, a **score** is a scaled dot product, and a **probability** is the nonnegative normalized weight over allowed keys for one query. A **causal mask** prevents using later positions. **Concatenation/join** copies head features side by side. A **KV cache** retains previous keys and values for reuse; a **logical payload** counts just those numeric entries under an explicit storage assumption. A **byte** is eight bits. “Independent projection” means a separate parameterized projection path, never a claim of statistical independence. This candidate supplies already projected hand vectors and contains no weights or evidence of learning.

The future lesson should point back to actual prerequisite IDs `IV-29` and `IV-50`, using the existing prerequisite-link mechanism rather than inventing URLs. Source-navigation links for this preparation are [IV29: Head Concatenation and Output Projection](../../../src/parts/p06/chapters/head-concatenation-and-output-projection.mdx) and [IV50: KV Cache Memory, Latency and Invalidation](../../../src/parts/p12/chapters/kv-cache-memory-latency-and-invalidation.mdx). The corresponding mathematical owner sources are [Part VI owner derivations](../p06/OWNER_DERIVATIONS.md) and [Part XII owner derivations](../p12/OWNER_DERIVATIONS.md). The exact plan is [canonical curriculum](../../../src/curriculum/plan.json); historical proposed teaching and evidence standards are [chapter authoring](../../dossier/CHAPTER_AUTHORING.md) and [validation policy](../../dossier/VALIDATION_AND_EVIDENCE_POLICY.md). These are local source links, not claims of published route availability or network verification.

After the substantive FIRST was saved, the only additional old-source consultation was a bounded literal text read of lines1–85 of those exact IV29/IV50 MDX files. No imports were followed or evaluated. Reconciliation confirms:

- IV29 explicitly copies `c=h*Dv+f` after moving the head axis and then multiplies an independently supplied WO. Its H<=2 implementation bound does not authorize treating its old helper as a four-head GQA kernel. This preparation neither imports it nor extends it.
- IV50 explicitly adds K/V elements before bytes, labels its planner hypothetical, leaves the real probe in float64 and validates inactive delta. It expressly assumes Hq=Hkv for its score-work formula and warns against carrying that formula unchanged into GQA. Here storage scales with Hkv while query-specific score cells scale with Hq. The IV50 reset's 64 logical bytes at EIGHT bytes per scalar is consistent with this note's MQA1 16 bytes at TWO; they are different storage assumptions, not contradictory measurements.
- Neither excerpt supplied an IV61 implementation or changed the independent arithmetic above. The excerpts confirm the prerequisite paths and teaching conventions only; no whole-source/whole-chapter review is claimed. No IV60 source or paper was consulted.

`SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED` describes only the narrow read-only contract/excerpt reconciliation just stated. The IV61 proposal remains **UNSIGNED — PREPARATION ONLY**; no owner adoption, registration, chapter acceptance or implementation completion is implied. Future systems discussion can bridge to planned IV64, **Inference Systems: Throughput and Latency**, for separately measured questions; no live future-chapter route is asserted here.

## Final bounded handoff — STOP

The early FIRST's remaining preparation items are completed above, including the owner's varying-Hq and analytical-byte-width clarification. Changed path by this role: **only `documentation/parts/p15/C_FIRST_PREPARATION.md` (new)**. All sibling-worktree writes were requested with `require_escalated` under the explicit human source-write authorization and were literal here-document writes. No temporary file, application/code/schema/registry/oracle/fixture/test source, other paper or shared file was written.

All automated/computational checks **UNRUN**: project execution/import/discovery/AST/parsing programs, numerical scratch/NumPy/reference/oracle execution, fixture generation, unit/integration/parity/gradient checks, TypeScript/typecheck, build/installation, browser/server, screenshots/accessibility/offline checks, benchmark/profiling/training. V3 is not applicable to this forward/cache-only mathematics; its execution is likewise absent. No Git inspection or mutation, app messaging, goal creation, nested delegation or background job occurred. Runtime acceptance and validation evidence remain absent; publication, model-quality, compression and measured memory/speed claims are unauthorized.

**Zero nested agents. Preparation delivered without waiting for adoption. STOP.**
