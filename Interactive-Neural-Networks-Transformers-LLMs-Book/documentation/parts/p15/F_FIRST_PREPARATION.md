# IV-64 — Inference Systems: Throughput and Latency

**Independent mathematical preparation — UNSIGNED — PAPER ONLY.**

2026-10-23. This paper is a proposal for the lead to reconcile and sign. It is not an adopted IV64 specification, application implementation, numerical inventory, benchmark, source-book acceptance, or release record. The supplied coordination baseline remains source60/66, 300 exercises, 14 whole Parts, runtime0; this packet does not advance it or freshly certify it.

Exclusive write: `documentation/parts/p15/F_FIRST_PREPARATION.md`, newly created with a substantive mathematical checkpoint before this completion. No app, model, canonical reference, oracle, fixture, test, registry, manifest, schema, other paper, or Git write. Only bounded text reads and this paper's text writes occurred. No source program was imported, executed, parsed, counted by a program, or used as a numerical calculator. No agents were spawned, resumed, delegated to, or nested; this packet consumes no additional agent slots. The global maximum remains FOUR, lead-dispatched only.

**Hard FluxGeo hold:** all runtime work and checks are UNRUN. No stopwatch, clock sampling/calibration, timing experiment, Python/NumPy/Fraction execution, numerical scratch, oracle/reference execution, fixture generation, test, typecheck, build, install, server, browser, screenshot, accessibility/offline audit, benchmark, profiling, or training occurred. Future-tense measurement and test designs below grant no execution authority.

## 1. Curriculum, authority, and source boundary

The exact IV64 entry agrees in `src/curriculum/plan.json` and `documentation/dossier/CURRICULUM_PLAN.json`:

| Field | Exact curriculum value |
|---|---|
| ID / Part | IV-64 / p15 |
| Title | Inference Systems: Throughput and Latency |
| Slug | `inference-systems-throughput-and-latency` |
| Prerequisites | IV-50, IV-61, IV-63 |
| Objective | Reason about prefill, decode, batching and memory-bound tradeoffs. |
| Flagship | Compute analytical resource estimates and compare separately measured toy timings. |
| Numerical boundary | No fabricated benchmark numbers or unproven speedup claims. |

The curriculum's `proposed` status does not establish implementation or acceptance. Actual IV64 application source requires the IV63 source checkpoint **and a lead signature**. Source-book acceptance and any execution require separate human FluxGeo clearance; the earlier source-writing authorization does not lift the hold. No IV62/63 producer, canonical reference, or oracle was read. No owner64 paper was read. IV63 is a curricular dependency, not an assumed implemented quantizer or adopted interface.

Read in full: root `AGENTS.md`, `documentation/SOL_ULTRA_MASTER_EXECUTION_ASSIGNMENT.md`, and `documentation/SUBAGENT_DISPATCH_TEMPLATE.md`. The present human paper-only instruction narrows their broader implementation workflow: no delegation, test authoring, integration, Git work, or changes to global decision papers in this packet. Historical dossier wave/freeze claims are proposals and history; the later master assignment and current human instruction control.

Dossier text consulted: README, master plan, architecture decisions, chapter authoring, numerical/tensor contract, validation/evidence policy, source reuse audit, preflight report, foundation assignment, curriculum review's Part XV map, and the exact IV64 curriculum entry. Their historical repository, license, worktree, API, and release statements are not fresh observations. This is not a claim to have reverified the entire dossier or all 66 chapters.

Permitted dependency evidence, read as text:

- `src/parts/p12/model/iv50.ts`, its planner/validation/probe separation, and `src/parts/p12/IV50Lab.tsx`; the IV50 mathematical worksheet and budget-reference notes were consulted in `documentation/parts/p12/B_MATH_REVIEW.md` and `B_BUDGET_PYTHON_NOTES.md` (bounded text, not a new canonical execution).
- Complete `documentation/parts/p15/C_OWNER_DERIVATION.md`, including its final signature/reconciliation that supersedes the unsigned historical paragraphs. The signed authority requires contiguous GQA sharing, separate query-head paths, no expanded cache copies, and hypothetical byte assumptions. The IV61 adoption note was consulted for context, not reproduced as IV64 authority.
- `src/parts/p15/model/iv61.ts` and relevant `grouped.ts` sections: actual raw validation, mapping, projection, attention, and logical cache policies. No IV64 inventory follows from these sources.
- Complete `src/platform/numerics.ts` and `src/platform/trace.ts`, plus the relevant read-only `decoder.ts` collector/contracts. These establish finite/error, mask, detached snapshot, shape, and bounded trace constraints. No protected kernel change is proposed.

Source-based reuse conclusions are in section 10. No guessed exports, frame/tensor/native inventory, source adoption, runtime result, current Git identity, or release status is supplied.

## 2. Begin with the question, then the vocabulary

A language model first processes a supplied prompt, then produces output one token at a time. A long prompt and a long answer stress different parts of that process. Keeping old keys and values avoids rebuilding them, but every new query still consults the available context. Batching can share the use of model weights across several sequences while also increasing the stored context and work.

A **token** is one sequence item; it is not necessarily one character or word. A **parameter** is a stored model number such as a matrix weight. A **tensor** is an array with named axes and a shape, for example `[B,T,M]` for sequence features. A **batch**, of size B, holds independent sequences processed together. This planner assumes equal lengths, every sequence active, no padding, no early termination, and no scheduling or arrival queue.

**Prefill** processes the T supplied prompt tokens. **Decode** here means an appended forward pass: feed one additional token per active sequence through the model using previously retained context. A **logit** is an unnormalized score for a possible next token. Selecting a token from logits is distinct from feeding that selected token back through the model.

**Queries, keys, and values** are projected feature vectors. A query scores keys; normalized scores weight values. A **head** is one such attention path. Hq counts query paths, while Hkv counts stored key/value groups. **GQA** means grouped-query attention: several query heads share one K/V group. **MQA** is the Hkv=1 endpoint; ordinary multi-head attention has Hkv=Hq. Sharing K/V does not merge the query outputs or guarantee equal model quality.

A **KV cache** retains past keys and values. **Payload** counts represented data bits; **metadata** describes those bits, for example scales or zero points in a separately specified quantized format. A **byte** is eight bits. All byte values here are exact decimal integer bytes, not rounded KB, KiB, physical allocated memory, or guaranteed memory-bus traffic.

A **MAC**, one multiply-accumulate, counts one scalar product term. A conventional FLOP presentation counts two floating-point operations per MAC. Here `2*MAC` is only a named arithmetic convention; it omits many real operations. **Latency** is elapsed time for a stated unit of work; **throughput** is completed stated units divided by elapsed time. Neither is a synonym for a count of arithmetic operations.

“Memory-bound” means data movement limits a particular execution more than arithmetic capacity does. Logical payload alone cannot establish that condition. Hardware caches, reuse, kernels, precision, scheduling, and the actual execution matter. No device bottleneck, bandwidth, compute rate, or roofline time is asserted in this paper.

## 3. One small, disclosed analytical planner

### 3.1 Model and exact input domain

This is a hypothetical decoder-shaped accounting model, not a proposed production architecture or an allocated neural program. It has L distinct, identical-shaped layers; bias-free Q/K/V/O projections; an ordinary two-matrix ReLU feed-forward network; two residual additions per layer; and tied input embedding/output-readout weights. It has no normalization or positional parameters. Attention uses causal masking and stable softmax conceptually, but their non-matrix operations are excluded from the MAC subtotal.

The deliberate omissions make the arithmetic inspectable. In a real model, omitted structures must be added explicitly; its name or advertised parameter count cannot fill them in.

| Input | Unit / proposed bound | Default |
|---|---|---:|
| B | independent sequences; integer 1..4 | 1 |
| L | decoder layers; integer 1..4 | 2 |
| T | supplied prompt tokens per sequence; integer 1..16 | 3 |
| D | actual appended forward passes per sequence; integer 0..8 | 2 |
| M | model features per token; integer 2..16 | 4 |
| Hq | query heads per layer; integer 1..4 | 2 |
| Hkv | stored KV groups per layer; integer 1..4 | 1 |
| F | hidden feed-forward features; integer 1..32 | 8 |
| V | vocabulary entries; integer 2..32 | 8 |
| weightBits | hypothetical bits per weight; exactly 8, 16, or 32 | 16 |
| kvBits | hypothetical bits per cached scalar; exactly 8, 16, or 32 | 16 |

Additional constraints: Hq<=M, M divisible by Hq, Hkv<=Hq, and Hq divisible by Hkv. Define integer head width `d=M/Hq`, shared projected width `J=Hkv*d`, and group width `g=Hq/Hkv`. Query head h reads K and V group `floor(h/g)`, for zero-based h. For Hq=4,Hkv=2 the mapping is `[0,0,1,1]`; modulo would give a different architecture. At Hq=Hkv=1 the MQA/MHA endpoint descriptions coincide.

Activation accounting uses a fixed hypothetical 32 bits per scalar, `ba=4` bytes. Weight bytes per scalar `bw=weightBits/8`; cache bytes `bk=kvBits/8`. All are integer bytes, with no bit packing or byte-rounding ambiguity. The raw uniform representation in this planner has **metadata=0 bytes by explicit assumption**. This does not assert that a real quantized checkpoint needs no metadata. No scales, zero points, packing groups, rounding, clipping, conversion, reconstructed values, or quantization error are implemented or inferred.

Proposed validation follows the inspected strict house pattern: an ordinary or null-prototype plain record with exactly the declared own data fields, no accessors/extra/symbol fields; capture descriptors before values, then require all values to be actual finite numbers before domain/divisibility checks. Do not coerce numeric strings, round fractions, clamp head counts, supply missing defaults silently, or repair an invalid configuration. Use typed unavailable reasons, not fabricated counts.

D=0 is meaningful: decode outputs/steps are absent and decode work is mathematically zero. Every raw field, including kvBits, still validates when D=0; there is no inactive-value bypass. T=0 is rejected here because this lesson starts with a nonempty prompt producing logits. IV50's separate analytical T=0 case does not authorize an empty neural prefill. An independent G=0 request is outside this planner's scheduled-prefill scope. Discrete signed zero, where allowed for D, has the value zero; no bitwise signed-zero resource distinction is intended.

### 3.2 Shapes, axes, and why multiplication is legal

Let q be the number of newly processed query rows per sequence and S the available key length. Prefill has q=S=T. Appended step j has q=1 and S=T+j, for j=1..D. The token being processed contributes its own K/V before its query attends, so its own position is included.

| Quantity | Shape | Meaning |
|---|---|---|
| Shared embedding E | `[V,M]` | One parameter table, also read transposed by the output head |
| Input/residual X | `[B,q,M]` | B sequences, q new token rows, M features |
| Per-layer WQ, WO | each `[M,M]` | Query projection and joined-head output projection |
| Per-layer WK, WV | each `[M,J]` | Project once into the shared KV width |
| Per-layer W1, W2 | `[M,F]`, `[F,M]` | Expand, apply ReLU, return to M features |
| Q after split/permutation | `[B,Hq,q,d]` | Each query head retains its own vectors |
| Per-layer cached K, V | each `[B,Hkv,S,d]` | Original shared storage, not Hq expanded copies |
| Scores C, probabilities P | each `[B,Hq,q,S]` | One score/probability per query/key pair per query head |
| Head messages | `[B,Hq,q,d]` | Weighted values for every query head |
| Joined messages | `[B,q,M]` | Copy/permutation joins Hq*d=M features |
| Readout logits | `[B,q,V]` | Feature-last multiplication by E transposed |

K/V storage across L layers is the sum of L such rank-four cache pairs. A compact mathematical `[L,B,Hkv,S,d]` notation is not a request to construct a rank-five platform TensorRecord: the inspected platform accepts only rank 1..4, dimensions 1..64, and at most 4096 cells per tensor. Planner dimensions never allocate these arrays. Only small metric records would be needed later.

A projection multiplies an M-feature row by `[M,J]`, yielding J features. Each score contracts d query/key features. Each weighted-value coordinate sums S probability/value products. Head sharing changes the source group used in those contractions, not the Hq score axis. No implicit transpose or broadcast is hidden.

### 3.3 Parameters and represented weight bytes

For one layer the parameter count is

`A = M*M + M*J + M*J + M*M + M*F + F*M`

`  = 2*M*M + 2*M*J + 2*M*F` scalar weights.

The first two square terms are Q/O; the two M*J terms are K/V; the two M*F terms are the feed-forward pair. The embedding/readout table is tied, so it is stored once:

`Pweights = V*M + L*A` parameters;

`weightPayloadBytes = Pweights*bw`; `weightMetadataBytes = 0` under this raw representation assumption.

B does not multiply the weights: sequences share them. L does multiply A: layers do not share their matrices. An untied output table would add V*M parameters; this paper does not silently count that different architecture. Embedding lookup still entails data access even though it contributes no MAC to this convention.

### 3.4 Cache, causal eligibility, and dense computed score cells

At available length S:

`K elements = B*L*Hkv*S*d`; `V elements = B*L*Hkv*S*d`;

`KV elements = 2*B*L*Hkv*S*d`; `KV bytes = KV elements*bk`.

One appended step adds `2*B*L*Hkv*d*bk` bytes across the batch. Count K and V once each; do not add another factor of two after their sum. Prefill cache length is T; final cache length is T+D.

For each prefill query i, causal keys are j<=i, so row lengths are 1,2,...,T. Pairing the first and last lengths gives `T*(T+1)/2` allowed pairs per head. The disclosed dense algorithm nevertheless computes the whole raw score square, masks future positions, and uses dense probability-times-V multiplication including zero masked products:

`prefillDenseCells = B*L*Hq*T*T`;

`prefillAllowedCells = B*L*Hq*T*(T+1)/2`.

Those are work/eligibility totals across all layers, not simultaneously resident cells. At appended step j, the new final query sees S=T+j keys, so computed and allowed cells coincide:

`stepCells(j) = B*L*Hq*(T+j)`;

`decodeCells = B*L*Hq*(D*T + D*(D+1)/2)`.

This planner has no padding or fully masked rows. Any future numerical attention implementation must preserve the house allowed-mask convention, exact masked zero probabilities, and FULLY_MASKED_ROW rejection. It must not use an empty-row repair to retain attractive counts.

### 3.5 MACs, conventional FLOPs, and omitted work

Readout is computed for **every processed query row**, including all prefill rows. This explicit teaching convention matters: some generation implementations need only the last prompt row's readout. Define

`Cbase = L*A + M*V` MACs per processed token in one sequence.

One score dot product uses d MACs and the associated dense weighted-value contraction uses d more per score cell. Therefore

`prefillMAC = B*T*Cbase + 2*d*prefillDenseCells`;

`decodeMAC = B*D*Cbase + 2*d*decodeCells`;

`totalMAC = prefillMAC + decodeMAC`.

The conventional count `2*totalMAC` is labeled **matrix FLOPs only**. No claim about fused hardware instructions is made. Initialization of a length-d sum from +0 actually has d multiplications and d additions in a literal scalar loop; another implementation may use d-1 additions. That distinction does not change this declared MAC convention.

Excluded from the MAC subtotal: embedding gathers; score scaling and its square root; mask work; max, subtraction, exponential, softmax normalization/division; ReLU comparisons; residual additions; copying, cache indexing/writes, readout selection/sampling, allocation, trace/validation, tokenization, and scheduler/UI work. Norms, positional operations, gated/MoE layers, training and gradients are absent from the model entirely. A matrix-operation estimate is not total hardware work.

### 3.6 Explicit activation ledger and memory limits

To avoid presenting KV alone as “the model's memory,” disclose this **accounted working-set scenario**. Weights stay shared, all layers' current K/V caches stay retained, and one layer's listed scratch arrays are retained together. No scratch reuse savings are assumed within this list:

| Hypothetical live scratch | Elements |
|---|---:|
| X/residual, Q, joined head messages, attention projection, feed-forward output | `5*B*q*M` |
| Feed-forward hidden values | `B*q*F` |
| Logits for every processed row | `B*q*V` |
| Raw scores and probabilities, separate arrays for one layer | `2*B*Hq*q*S` |

K/V are written into the separately counted cache; no second projected K/V buffer is included. Intermediate scratch from all L layers is not retained. Thus

`scratchBytes(q,S) = 4*[B*q*(5*M+F+V) + 2*B*Hq*q*S]`;

`accountedBytes(q,S) = weightPayloadBytes + 0 metadata + KVbytes(S) + scratchBytes(q,S)`.

This is an explicit collection of hypothetical arrays, not a verified allocation schedule, a universal upper/lower bound, or measured peak resident memory. Temporaries introduced by a backend could add storage; a fused implementation could avoid several listed arrays. Exclusions include input token-ID buffers, mask buffers (causal eligibility is treated as implicit), selection buffers, software objects/headers, pointers, alignment, allocator reservation, temporary library workspace, expanded K/V copies, duplicated immutable traces/inspectors, runtime/JIT/code memory, device copies, and operating-system memory. These exclusions are not zero-byte claims about a real program.

All lengths, cell counts, parameters, MACs and bytes are exact integers at these bounds. A conservative manual envelope is A<=2048, Pweights<=8704, weight bytes<=34816, final S<=24, cache elements<=12288 and cache bytes<=49152. Prefill dense cells<=16384, decode cells<=10496, total matrix MACs<=1695744, and matrix FLOPs<=3391488. These inequalities intentionally need not be jointly attainable. They follow from J<=M<=16 and the separate input maxima; no enumerator or count program was used. The largest scratch expression is at most `4*[4*16*(80+32+32)+2*4*4*16*24] = 86016` bytes, a loose bound combining q<=16 and S<=24. The corresponding accounted sum is at most 34816+49152+86016=169984 bytes. Every product is far below binary64's exact-integer limit 2^53. A future implementation must still reject any unsafe integer intermediate if bounds change. Display precision zero must not round inputs or stand in for integer validation; no bitwise/int32 coercion is needed.

## 4. Hand default and three changed cases

These are manual accounting worksheets, not program outputs or measurements. Defaults are intentionally small enough to reconstruct with ordinary multiplication. Writing the factors exposes a missing layer/batch/head multiplier or an extra factor of two; a calculator-generated answer alone would hide that error.

### 4.1 Default: B1, L2, T3, D2, M4, Hq2, Hkv1, F8, V8

Here d=4/2=2, J=1*2=2. Per layer, Q/O together have 2*4*4=32 weights; K/V together have 2*4*2=16; FFN has 2*4*8=64. Therefore A=112. Tied embeddings have 8*4=32 parameters, giving Pweights=32+2*112=256. At two bytes per weight the payload is **512 bytes**, metadata **0 assumed bytes**.

Prefill K=1*2*1*3*2=12 elements, V=12, combined=24 elements=**48 bytes**. Each append adds 2*1*2*1*2=8 elements=**16 bytes**. After two passes, S=5 and cache=**80 bytes**.

The cross-layer/query-head factor is B*L*Hq=4. Prefill dense cells=4*3*3=**36**; allowed cells=4*(1+2+3)=**24**. Append lengths 4 and 5 give **16 and 20 cells**, total **36**. A one-layer prefill score array has B*Hq*T*T=18 cells; the 36-cell cross-layer total must not be used for each live score buffer.

Cbase=2*112+4*8=256 MACs. Prefill=3*256+2*2*36=768+144=**912 MACs**. Append steps cost 256+4*16=**320**, then 256+4*20=**336**, total **656 MACs**. Combined=**1568 MACs**, or **3136 conventional matrix FLOPs**. No milliseconds follow from these integers.

Prefill scratch=4*[3*(20+8+8)+2*2*3*3]=4*(108+36)=**576 bytes**. Accounted prefill bytes=512+48+576=**1136**. Last-append scratch=4*[(20+8+8)+2*2*5]=**224 bytes**; accounted last-append bytes=512+80+224=**816**. First-append scratch=208, cache=64, accounted bytes=784. The largest of these disclosed phase snapshots is 1136 bytes; no physical-peak claim follows.

### 4.2 Change only B from 1 to 2

Weights remain 256 parameters / **512 bytes**. Prefill cache doubles to **96 bytes**, final cache to **160**, growth to **32 bytes per step across both sequences**. Dense prefill cells=**72**, allowed=**48**, decode cells=**72**.

Prefill MACs=2*3*256+4*72=1536+288=**1824**. Decode=2*2*256+4*72=1024+288=**1312**. Total=**3136 MACs**, matrix FLOPs=**6272**. Scratch doubles to **1152 bytes** at prefill and **448** at the last append. Accounted bytes become **1760** at prefill and **1120** at the last append.

One batch step now processes two new token rows, not one. The model weights are amortized across more sequences in the logical model, but twice the token work does not establish twice the elapsed time, twice the throughput, or unchanged per-request latency. Arrival/queueing latency is outside this equal-active-batch model.

### 4.3 Change only Hkv from 1 to 2: the MHA endpoint

Hq=2 still, so d=2 and now J=4. A=32+32+64=**128**; Pweights=32+2*128=**288**; weight payload=**576 bytes**. Prefill/final cache become **96/160 bytes**, growth **32 bytes** per appended pass. Query heads did not change, so dense/allowed prefill cells remain **36/24**, decode cells **36**.

Cbase=2*128+32=288. Prefill=3*288+144=**1008 MACs**; decode=2*288+144=**720**; total=**1728 MACs**, matrix FLOPs=**3456**. Scratch is unchanged at **576/224 bytes**. Accounted prefill/last-append bytes are **1248/960**.

Default GQA halves this model's KV payload relative to this MHA case, but it does not halve score cells or total MACs. It also changes projection structure; this is not proof that arbitrary MHA weights can be compressed losslessly or that a trained model's quality is preserved.

### 4.4 Change only weightBits and kvBits from 16 to 8

Parameters, shapes, cells and MACs stay at the default values. Hypothetical weight payload becomes **256 bytes**, metadata remains **0 by assumption**; prefill/final KV become **24/40 bytes**, growth **8 bytes** per step. Activation bits remain 32: scratch stays **576/224 bytes**. Accounted prefill/last-append bytes are **856/520**.

This edits a representation assumption only. There are no quantized values, no measured reconstruction error, no packed checkpoint, and no demonstrated 8-bit execution. Do not copy this row into a quantization-quality or performance claim.

## 5. The output-token off-by-one, fully explicit

The planner's D always counts actual appended forward passes per sequence. A forward pass through the final prompt token already produces logits for the first output token. For G>=1 requested outputs, if selection stops immediately after the Gth output and no EOS/early stopping intervenes:

| Event | Token selected | Token newly processed by a forward pass | Cached length |
|---|---|---|---:|
| Prefill supplied prompt | output 1, from final prompt logits | T prompt tokens | T |
| Appended pass 1 | output 2 | output 1 | T+1 |
| Appended pass j | output j+1 | output j | T+j |
| Stop after selecting output G | output G already selected | no final extra pass | T+G-1 |

Thus **D=G-1**, and final cache excludes the last selected output token. The default D=2 supports G=3 selections: prompt length 3, pass lengths 4 then 5, final cache length 5, 80 bytes, total 1568 MACs.

For G=2, use D=1: final cache length 4, 64 bytes, total 912+320=**1232 MACs**. For G=1, D=0: no appended forward pass, cache length 3, 48 bytes, total **912 MACs**. Those are compute counts, not zero or nonzero measured time predictions.

A caller that explicitly materializes all G selected outputs into cache follows a different policy, **D=G**. For G=3 it processes an additional row at S=6: 24 score cells, 256+4*24=**352 more MACs**, final cache **96 bytes**, total **1920 MACs**. It also produces logits beyond the requested answer. That extra work must be named, not smuggled into a “three generated tokens” comparison. Prompt/output selection, sampling costs and cache materialization are different units.

## 6. Counterexamples and what the estimates cannot establish

1. **Allowed is not computed.** At default prefill, causal eligibility has 24 cells but the disclosed dense computation has 36. Replacing 36 by 24 advertises an optimization not specified here. A triangular/fused algorithm would need a different explicit work/memory model and its own evidence.
2. **Shared KV is not fewer query paths.** Hkv1 versus Hkv2 leaves Hq2 and every score/output path intact. Substituting Hkv for Hq in score cells is wrong. Conversely, duplicating KV into Hq copies would defeat the cache-storage assumption.
3. **KV bytes are not all memory.** The default final cache is 80 bytes while weights alone are 512 and the last-append scratch scenario is 224. “The model uses 80 bytes” would be false even within this simplified ledger.
4. **Half the bit count is not half the runtime.** The 8-bit row changes no actual arithmetic, allocation, or neural representation. Activation bytes and omitted overhead do not halve. No quantization-speed or accuracy statement is available.
5. **More batch work can accompany better throughput or worse latency.** The B2 worksheet doubles rows and scratch/cache but leaves weights shared. It does not resolve real scheduling, queueing, utilization, or bandwidth. No speedup follows from its count ratio.
6. **Caching does not make decode constant in context.** Default step lengths 4 and 5 have 16 and 20 score cells, and 320 versus 336 matrix MACs. Cache growth and new-query context work remain. These are analytical differences, not observed latency increments.
7. **A readout convention changes totals.** Computing logits only for the final prompt row would save (T-1)*M*V=2*32=64 default prefill MACs, giving 848 rather than 912 and 1504 total. That is a different declared algorithm; it cannot silently replace the all-row convention in a comparison.
8. **Invalid dimensions have no rounded surrogate.** M5/Hq2, Hq3/Hkv2, Hkv>Hq, a fractional D, T0, nonfinite values, and unsupported 3-bit storage are unavailable, not auto-corrected examples. An invalid kvBits remains invalid when D=0.
9. **Logical bytes are not hardware traffic.** Weights may be reused or cached, layouts can pad, and kernels can fuse. Counting a stored tensor once does not prove it crosses a device boundary once per token. No bandwidth denominator or physical allocation guarantee is available.
10. **A toy timing cannot identify planner milliseconds.** The future probe below has a different architecture, dimensions and purpose. Multiplying its measured time by a planner MAC ratio would be an unproven extrapolation.

No roofline scenario is included: assumed rates would add a second hypothetical model without resolving any clock observation. A later optional treatment must disclose byte-traffic assumptions, bandwidth in bytes/second, compute capacity in consistently defined MACs/second or FLOPs/second, and label all rates assumed, never measured. It must not equate payload with traffic.

## 7. Bounded SOURCE design for a future real user-triggered measurement

### 7.1 Honest initial state and scope

Initial visible and stored state is **NOT MEASURED**. There are no elapsed-time, throughput, or speedup numeric fields, including no zero/dash-formatted numeric sentinel. Merely opening a lesson, changing a control, deriving planner counts, mounting a component, importing a module, or running an oracle must not start measurement or even sample a clock.

Only a later explicit local “Measure fixed toy work” action, after the separate human clearance, may begin this design. No benchmark file, controller, UI, or implementation was authored here. This is a bounded specification for later source, not an executable timing demonstration now.

Use authentic tiny neural work with hand-set, untrained weights. Do not time an empty loop, predetermined delay, checksum constant, planner integer arithmetic, or pretend calibration. The probe is deliberately independent of all planner dimensions and hypothetical bit choices. Its times would describe the exact local JavaScript work defined below, including call/loop overhead; they would not be transformer prefill/decode, text generation, production LLM quality, or device peak performance.

### 7.2 Fixed neural algorithm and returned checksum

Use a bias-free two-layer MLP (matrix, ReLU, matrix) with row-feature storage. It is a small neural network, not attention or a KV-cache decoder:

`W1 = [[1,-1],[1,1]] : [2,2]`;

`W2 = [[1,2],[-1,1]] : [2,2]`.

Preset **one row** has X=[[1,0]], shape [1,2]. Preset **three rows** has X=[[1,0],[0,1],[1,1]], shape [3,2]. Both use the same eight scalar parameters. Rows are independent samples, not sequential autoregressive tokens. Call these row/batch probe presets, never measured prefill/decode presets.

For each row in order, compute each hidden coordinate by two explicit products and their direct sum in increasing input-feature order. Apply ReLU as value if value>0, otherwise literal +0. Then compute each output coordinate by its two explicit products and direct sum in increasing hidden-feature order. Fold both output coordinates into an initialized +0 checksum in row-major order. Read inputs and weights from the fixed arrays; execute the multiplications and additions, rather than substituting the hand-derived result. Allocate/validate the fixed inputs and reusable two-element hidden/output scratch buffers before the timed interval. Overwrite scratch on each row; do not mutate parameters or keep a growing output history.

| Input row | X*W1 | ReLU hidden | Hidden*W2 | Checksum contribution |
|---|---|---|---|---:|
| [1,0] | [1,-1] | [1,0] | [1,2] | 3 |
| [0,1] | [1,1] | [1,1] | [0,3] | 3 |
| [1,1] | [2,0] | [2,0] | [2,4] | 6 |

For example row [0,1] gives hidden [0*1+1*1, max(0,0*(-1)+1*1)]=[1,1], then output [1*1+1*(-1),1*2+1*1]=[0,3]. Each row uses eight MACs under the same convention: two 2-by-2 products. The one-row work unit returns checksum **3**, uses **8 MACs** and two ReLU decisions; the three-row unit returns checksum **12**, uses **24 MACs** and six ReLU decisions. Checksum additions and control work are additional, disclosed operations. All worksheet operands/results are small binary64-exact integers; no transcendental oracle or precision tolerance is needed for these anchors.

A work unit means one complete neural batch from the chosen preset. A measured trial repeats it exactly R=128 times, summing returned checksums after each call, so expected trial checksums are **384** or **1536**. The preset identity, constants, loop/reduction order, input rows, row count, R, and algorithm version form the work identity. The measurement must actually consume and return the checksum and verify it outside timing. This helps catch skipped work; it is not proof about compiler optimization or hardware instruction execution.

### 7.3 Warmup, trials, caps, and clock boundaries

The entire future run has exactly **two untimed work-unit warmups**, each checksum-checked, followed by exactly **three trials**, each R=128 work units. No adaptive calibration, repeated clock-resolution probing, automatic retries, growth of R, long-running loop, or background continuation. Total maximum is 2+3*128=**386 work units**, or **386/1158 row evaluations** for one/three-row presets. A trial completes at most 128/384 row evaluations. Fixed caps provide a small educational observation; they do not guarantee statistically stable timing or sufficient clock resolution.

After input/support validation, scratch preparation and warmups, each trial does exactly this:

1. Establish a current run identity and unchanged input revision; initialize the trial checksum before timing.
2. Obtain a beginning sample from a supported local monotonic elapsed-time clock, in milliseconds. A future implementation may use the platform's `performance.now` only here, never now or during mount/calibration. Require an actual finite, nonnegative numeric sample.
3. Immediately execute the synchronous loop of exactly 128 neural work units and fold their returned checksums. No await, rendering, UI announcement, trace snapshot, tensor inspector, serialization, timer delay, or event-loop yield inside this interval.
4. Immediately obtain the ending sample from the same clock source. The interval includes the loop, neural arithmetic, scratch accesses, calls, and checksum accumulation. Validation, result publication, and any yield are outside it. It does not include setup/warmup/rendering, and it is not a single-request network/server latency.
5. Validate the ending sample, compute end-begin once, verify the returned checksum, then recheck run identity/revision/cancellation. Only then may this trial be admitted.

All numerical operations needed by the fixed network are bounded and finite by construction, but exceptions must still fail the candidate run. Timing cannot suppress correctness failures. The two warmups are real untimed neural calls, not a declaration that JIT compilation or caches have reached steady state.

### 7.4 Failure, cancellation, support and stale parameters

A future controller must use explicit disjoint states: NOT MEASURED, RUNNING, COMPLETE, CANCELLED, STALE, and UNAVAILABLE with reasons. Only COMPLETE contains admitted positive-duration timing data. These are proposed local measurement states, not new platform fault codes or an adopted public API.

| Condition | Required policy |
|---|---|
| No supported monotonic local clock, absent capability, nonnumeric/nonfinite/negative sample | UNAVAILABLE; no substitute Date/wall clock, invented sample or numeric fallback |
| End sample earlier than begin | Clock failure; discard run, no absolute-value repair |
| Equal samples | BELOW CLOCK RESOLUTION; publish that reason, no zero-millisecond result, infinite rate, epsilon, or automatically increased work |
| Neural exception, checksum mismatch, or nonfinite arithmetic | Fail run; no partial aggregate or canned checksum repair; preserve diagnostic identity/reason |
| Clock exception | Fail run as clock support failure; never promote earlier trials into a complete run |
| Cancellation/unmount/new run | Invalidate nonce; discard candidate; no later completion may overwrite cancellation |
| Relevant input revision changes | STALE/discard; never attach an old result to new parameters |
| Any of three trials fails | No published aggregate; explain incomplete run, require another explicit user action |

Yield to the event loop between warmups/trials so an explicit cancel or edit can be observed. Check cancellation before each warmup/trial and after its bounded synchronous work and yield; a running synchronous trial completes before cancellation can be observed. No worker, server, or unbounded background execution is needed. An unavailable clock or below-resolution result is a legitimate educational outcome at the fixed cap.

One run at a time: a second action invalidates/cancels the old nonce, not overlapping loops. Any planner edit or probe-preset edit increments a comparison revision, clears current timing fields and invalidates an in-flight candidate. Planner edits still do not change probe work; clearing prevents old contextual comparisons being shown as fresh. Inputs are snapshotted at the explicit action. Changing only a read-only selected explanation need not invalidate work. No historical timing storage is needed for the smallest design.

A thrown exception must not strand RUNNING state. Use a fail-closed cleanup path; keep diagnostic failure separate from finite numerical records. Unknown errors are not silently converted into an apparently completed measurement. No progress percentage or remaining-time estimate is fabricated.

### 7.5 What may be reported after a successful real run

Retain all three actual positive durations and the verified work identity/checksums; disclose that this is one local observation with no production or statistical guarantee. With three trials the middle sorted duration is the median. Report it in milliseconds for **128 work units**, plus optionally:

`work units/second = 128*1000 / medianTrialMs`;

`row evaluations/second = rowsPerUnit*128*1000 / medianTrialMs`.

Rates require finite positive results as well; a nonrepresentable rate must be withheld, not shown as infinity. Label a duration divided by 128 as an amortized work-unit duration, not directly observed per-request latency. The three-row batch contains three independent rows per unit; it is not three generated output tokens. No token/second, time-to-first-token, inter-token latency, or server latency claim is supported by this probe.

The analytical table and local timing panel may be compared educationally as **different kinds of evidence**: the first explains declared resource scaling, the second exposes a real local elapsed observation for its own fixed workload. They must not share an unlabeled speedup ratio, fitted milliseconds-per-MAC constant, or assertion that a planner scenario was run. A preset-to-preset timing comparison must disclose both work identities and differing row counts; raw trial-duration ratios are not a same-work speedup claim.

## 8. Typed evidence separation and future tests — all UNRUN

Three distinct authorities are required. The following are proposed semantic record categories, not claims about existing source types:

| Category / proposed discriminator | Admissible contents | What it cannot certify |
|---|---|---|
| `analytical-counts` | Validated planner state, integer parameters/bytes/cells/MACs, assumptions | Any elapsed time, allocator usage, actual traffic, quality or speed |
| `probe-correctness` | Fixed algorithm identity, input/output/checksum anchors, deterministic operation convention | That the neural work was timed or a local clock was observed |
| `local-measurement` | Explicit user-run identity/revision, real clock origin, admitted trials/checksums, positive durations | Production performance, quality, trusted hardware execution or mathematical proof of time |
| `synthetic-harness` | Explicitly injected clock samples and expected state-machine outcomes | Real timing data or publishable benchmark observations |

Only a real local clock path after the explicit action can create `local-measurement`. A test injection must produce `synthetic-harness`, even if its numeric fields resemble a successful trial. No cast, serialization helper, fixture, mathematical oracle, import side effect, or public baseline may promote it. Counts and checksum expectations belong in deterministic mathematical evidence; measured observations stay separate from the pure planner/root numerical trace. This also avoids pretending that a nondeterministic elapsed time is reproducible oracle truth.

Future source tests, after separate implementation authorization, should cover:

- All manual cases above, integer/unit identities, divisibility, invalid shape/domain/nonfinite values, D0, unsupported bits and inactive-value rejection; correct G-to-D boundary and final cache/work.
- The probe's three hand-derived output rows, preset checksums 3/12, trial checksums 384/1536, scratch reuse, immutable parameters, exact row/batch unit labels, and the fixed work cap.
- Initial/import/mount/edit behavior contains no clock access or autostart; no measurement fields exist before a successful admitted real run.
- Injected clock samples, explicitly **synthetic harness only**: e.g. begin 10/end 13 exercises a positive three-millisecond harness interval; equal values exercise resolution failure; descending, negative, nonfinite, unsupported and throwing clocks exercise rejection. These values are test inputs, never observations or benchmark data.
- Synthetic cancellation, exception, checksum mismatch, unmount, stale revision and overlapping-run cases cannot publish COMPLETE or overwrite a later state. Failure of any one trial withholds aggregate; no auto-retry/calibration or fabricated fallback occurs.
- Future real-action integration must verify actual clock begin/end placement and state wiring. An independent mathematical oracle can validate counts/checksums and rejection logic, but **CANNOT attest the truth of elapsed time**. Source inspection alone cannot establish that a runtime timing came from an authentic observation.

No test source file, harness, measurement controller, benchmark, reference, or oracle was authored in this packet. All such tests and real measurement runs remain **UNRUN**.

## 9. Five future graded concept designs

These are teaching designs, not implemented graders or adopted question IDs. A future lesson must derive live questions from the saved current whole planner record, not from a selected replay cursor or a duplicated formula in presentation code. Exactly five questions, with immediate reasoning and unambiguous units:

1. **Vocabulary / evidence.** Ask which statement the current resource worksheet establishes: “logical bytes and declared operation counts,” “measured latency,” or “production quality.” Correct: the first. Feedback explains why NOT MEASURED has no numeric timing placeholder and why a checksum is correctness evidence rather than clock evidence.
2. **Current arithmetic / cache sharing.** At the default, ask for final KV bytes and excluded categories. Correct: 2*1*2*1*5*2*2=80 bytes, excluding weights and scratch; show K40+V40. A live variant uses the saved state. Explain an extra factor of two or an Hq-for-Hkv substitution rather than merely marking it wrong.
3. **Shape and work distinction.** Ask for default prefill dense/allowed score totals and a per-layer score shape. Correct: 36/24 cells across layers, each layer `[1,2,3,3]`. Feedback explains the causal triangle, dense masked work, and why the layer axis must not be silently multiplied into a simultaneously live buffer.
4. **Edit prediction / batching.** Change only B1 to B2 and ask which quantities change. Correct: weights remain 512 bytes; final cache becomes 160; total MACs 3136. Elapsed time remains unknown. Feedback distinguishes two processed rows per batch step from one batch step, and refuses a throughput claim from counts.
5. **Transfer / generation boundary.** Request G=3 outputs and stop after final selection. Ask whether D=2/cache80/total1568 or D=3/cache96/total1920 matches this policy. Correct: the former; the latter explicitly processes the final selected token into cache. Feedback walks through first output from prefill, then the two appended passes. An adversarial follow-up asks whether synthetic clock samples or an 8-bit assumption prove real speedup: neither does.

Begin the future explanation with the small default and first-use vocabulary, then reveal formulas and changed cases. Reset/edit should clear graded answers. Invalid state must withhold grading based on invented current numbers. Tables, spoken explanations, precision labels and inspectors must share the same saved deterministic record. Keyboard, focus, touch, contrast, reduced motion and overflow requirements remain necessary future source concerns, with no accessibility execution claim now.

The learner should leave able to count a cache, distinguish Hq from Hkv, state which matrix operations were counted, explain prefill versus appended work, and refuse a speed claim from an unmeasured estimate. IV65's evaluation/reliability questions can then build on the distinction between a numerical calculation, a local observation, and evidence for a broader claim; no unpublished route is invented here.

## 10. Reuse recommendations grounded in actual read source

- **IV50 separation is the right starting principle.** Its planner computes logical storage/work integers independently of its fixed real cache-reuse probe. Its hypothetical bits never cast the actual binary64 probe. Reuse that conceptual separation, strict inactive-value validation, explicit exclusions and failed-result absence. Do not reuse its MHA Hkv score multiplier for GQA, its much larger planner bounds, or its cache probe as an already-timed workload. It has no measured elapsed-time authority to inherit.
- **IV61 supplies sharing semantics, not a ready decoder.** The signed C owner derivation and actual grouped source retain all query heads, project K/V groups once, use the same contiguous group for K and V, distinguish score axes from cache axes, and disclose that byte choices do not quantize values. Reuse those truths. Its fixed B1/T2/DkDv2 toy has no output projection, FFN, generation or timing; the planner's fuller architecture is a new disclosed analytical model, not an inventory extracted from IV61.
- **Use existing numerical error/snapshot conventions for deterministic math.** `finite`, `NumericalFault`, stable allowed-mask behavior, and `snapshot` are actual read source. The platform rejects fully masked rows, sparse/exotic/cyclic snapshots and oversized/rank-five tensors. A planner needs a few small scalar metric records, not expanded hypothetical tensors or platform cap changes. No request to modify protected/shared kernels follows.
- **Do not put a clock into the pure derive/trace path.** The actual traces describe bounded finite semantic operands, with immutable detached history. A local timing observation has action/cancellation/staleness/support semantics beyond a deterministic mathematical oracle. Keep its proposed state separately typed; no proposed measurement type is presented as a current exported interface.
- **Use a separately specified tiny probe unless a later owner has a better source-grounded choice.** The MLP above needs no decoder adapter, tokenizer, model download, native sqrt/exp inventory, quantizer or calibrated delay. If the owner instead selects an existing traced cache helper, that requires a new exact workload/cost/checksum review; its trace/allocation cost cannot be quietly excluded while timing the wrapper. No guessed helper composition or new public API is prescribed here.
- **Canonical/oracle independence remains future work.** A future canonical implementation must derive from a signed specification; an independent authority can prove counts and deterministic checksum algebra. Neither producer/native agreement nor an injected clock makes elapsed-time data mathematically authoritative. No IV62/63 source proposal is treated as implementation, and none was read.

## 11. Precise owner decisions and bounded handoff

Before any IV64 application authoring, the lead must record an actual IV63 source checkpoint and sign/reconcile this independent paper. Decisions to settle explicitly:

1. Adopt or revise the small architecture: tied embeddings, distinct layers, d=M/Hq, GQA mapping, ordinary two-matrix FFN, residuals, omitted norm/position/bias/gating parameters, and all-row prefill readout. Any revision requires recomputing affected hand worksheets before binding source expectations.
2. Adopt or revise the eleven raw planner fields, bounds, strict validation, D-as-appended-passes definition, G>=1 stopping policy, integer precision, raw representation metadata=0 assumption, separate fixed 32-bit activation assumption, and no planner-sized allocation.
3. Adopt the dense-computed versus causal-allowed distinction and the MAC/FLOP exclusions, plus the expressly hypothetical one-layer scratch ledger. Do not call it physical peak memory or hardware traffic.
4. Select the actual future neural probe and its separate typed evidence boundary. This paper proposes the fixed MLP/two presets with verified hand checksums, two untimed warmups, three 128-unit trials, no calibration, explicit action only, complete cancellation/staleness/support/failure policy. A transformer-specific replacement needs its own bounded algorithm and hand checksum; no current timing exists to preserve.
5. Decide the actual later source ownership/interface from the signed contract and first numerical source. Only then derive any exact root/helper/frame/tensor/native inventory and canonical/oracle/test binding. This paper supplies no guessed inventory and requests no shared/protected repair.
6. Obtain the separate human FluxGeo M4/M5 completion confirmation and execution clearance before **any** source-book acceptance or runtime work. Lead signature, source completion, a lock, an oracle, or this paper cannot provide that clearance. Publication, licensing, merge/push and release remain separate authority matters.

Changed path: only `documentation/parts/p15/F_FIRST_PREPARATION.md`. A substantive first checkpoint was saved, then completed in place. No other file was authored or edited; no Git operation occurred. This paper establishes manual preparation only and leaves every implementation/test/UI/reference/oracle action to its later authorized owner.

**All checks UNRUN; timing NOT MEASURED; runtime0. Zero nested agents; zero spawn/resume/delegation. UNSIGNED — OWNER DECISIONS REQUIRED. STOP.**
