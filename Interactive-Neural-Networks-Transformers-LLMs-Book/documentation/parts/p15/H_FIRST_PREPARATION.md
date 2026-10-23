# IV-66 first preparation — Role K — UNSIGNED

## Status and boundary

This is an independent preparation paper for future IV-66 only. It is not a signed model, schema, implementation assignment, source gate, acceptance, fixture or output report. The human-supplied baseline remains checkpoint 61/66, 305 exercises, 14 whole Parts; IV-62 source gate is pending. No count changes follow from this paper. Only the owner, after the IV-65 checkpoint, may choose and sign the actual capstone model.

The sole writable artifact is this file. Book cwd is `/media/mario-geometry/WD_SN7100_NVMe/coding-projects/interactive-books-worktrees/book-iv-development/Interactive-Neural-Networks-Transformers-LLMs-Book`; commands retain the original workspace cwd and use absolute paths. No nested spawning, resuming, delegation, app-thread messaging, goals or Git. Zero nested agents. Plain-text reads, manual mathematics and literal prose writes only. ALL checks UNRUN under the FluxGeo hold, including imports, discovery programs, parsers, counters, numerical scratch, references/oracles, fixtures, tests, NumPy/Fraction/Decimal, type/build/install/server/browser/screenshots/accessibility/offline/benchmark/profile/training.

This first substantive save precedes broad implementation reading. Later sections will reconcile the proposal against actual readonly sources; unresolved interfaces must remain explicit rather than becoming invented adopted APIs.

## Exact curriculum and authority

`documentation/dossier/CURRICULUM_PLAN.json`, the matching dossier curriculum review, and `src/curriculum/plan.json` specify:

- ID/Part: IV-66 / p15, Modern LLM Architectures.
- Title: **From Text to Output: Full-Stack LLM Capstone**.
- Slug: `from-text-to-output-full-stack-llm-capstone`.
- Direct prerequisites, in plan order: IV-59, IV-60, IV-61, IV-62, IV-63, IV-64, IV-65.
- Learning objective: “Trace text → bytes/BPE → embeddings → positioned block → logits → decode.”
- Flagship: “One integrated, editable, offline-capable numerical execution trace.”
- Numerical boundary: “Toy model clearly labeled; no hidden API/model call or invented output.”

Read in full: Book `AGENTS.md`, `documentation/SOL_ULTRA_MASTER_EXECUTION_ASSIGNMENT.md`, `documentation/SUBAGENT_DISPATCH_TEMPLATE.md`, `documentation/NUMERICAL_TENSOR_CONTRACT.md`, and `documentation/VALIDATION_AND_EVIDENCE_POLICY.md`. The present narrower human instruction overrides their broader execution/delegation/Git permissions. Historical dossier proposals do not establish runtime acceptance. Neither this paper nor another unsigned future paper can settle an owner decision.

## Smallest complete candidate

Use a disclosed hand-set, tiny decoder-only model with finite binary64 parameters, an actual reversible UTF-8 byte/BPE tokenizer, a public-ID mapping, embedding lookup plus explicit position addition, an actual pre-norm causal decoder block, a real output projection, deterministic greedy selection, append/stop semantics, and byte-based decoding. One request is one authoritative derived record. Every equation/table/graph/speech/replay projection must consume its numbers. No prerecorded completion, corpus-dependent story, downloaded weights, remote model, training demonstration or quality score is needed.

A minimal candidate is one batch, width two, one attention head and one block, with a very small disclosed public vocabulary and at most two generated tokens. Prompt bounds, generated IDs, special-token policy, cache dimensions and scalar evidence budgets must be reconciled with actual source contracts below before any future signature. More prerequisites do not require enabling every architecture in this one capstone: explain where encoder/cross attention, GQA, MoE, quantization, resource estimates and evaluation would change the selected chain; never label an unimplemented branch computed.

The complete proposed flow is:

1. Reject invalid Unicode, invalid primitive types and bounds before allocating model/evidence arrays; tokenize valid text without normalization and show bytes, merge order and ID origins.
2. Map each tokenizer public ID to an explicitly disclosed embedding row. Reject an unmapped token; never use ID modulo vocabulary size or silently substitute an unknown row.
3. Look up each embedding and add its absolute-position vector. Show row-feature shapes and identify every public ID separately from a compact model row index.
4. Execute actual feature-axis normalization, Q/K/V projections, scaled causal attention, output projection, residual, second normalization, FFN and second residual in a declared scalar order. Zero matrices may simplify a hand case, but the operations must still be executed and disclosed.
5. Project the last valid decoder row through the actual head, inspect each candidate logit, then choose the maximum raw logit with a signed tie policy. Rounded probabilities must never choose the token.
6. Append the selected public ID, distinguish EOS from printable bytes, update or explicitly invalidate cache state, enforce a bounded stop rule, and decode the actual accumulated IDs. The string result is downstream of the numeric computation, not a separate lookup answer.

A cache mode must cache the K/V produced from the same positioned and normalized block inputs as the uncached path. A token feature or a previous vocabulary-only logit state is not a complete block cache. If no semantically exact existing cache can do this, keep uncached generation as the baseline and identify a future block-cache extension as an owner blocker; do not splice an unrelated cache into the model.

## Initial mathematical anchor, before implementation reconciliation

A useful symbolic anchor starts from one prompt byte `a` (decimal 97), with embedding row `[1,0]` and position zero `[0,0]`. Select an explicitly disclosed positive epsilon and normalization convention. Choose Q=K=0 and a nonzero value/output path, so every allowed attention score is zero and the single-token attention probability is exactly one. This produces a nontrivial value contribution rather than a fake text-to-ID lookup. With two positions, the same zero-score causal attention gives `[1,0]` then `[1/2,1/2]`; the second output must depend on both actual value rows. A zero FFN is permissible for the hand case only if the real FFN still runs and is inspectable.

The later reconciliation must pin a source-compatible normalization epsilon, all weights/head values, operation order and independently derived logits, then work an appended token and an EOS/tie variant. This paragraph is a derivation plan, not a computed output claim. No decimal approximation or native transcendental result has been executed.

## Completion obligations and pending signature

A useful final paper must state exact prompt/vocabulary/sequence and frame limits; native sqrt/exp call order and counts; shape/value/word/copy/evidence limits; successful and early-fault trace behavior; real kernel reuse versus mathematical mismatch; a complete hand-derived text-to-output case; EOS/tie/Unicode/cached/uncached corner cases; disjoint future ownership; and required owner-run checks, ALL UNRUN.

Do not inspect nonexistent/future IV-63–65 producers. Their plan entries are prerequisite intent only. Do not alter an implementation, schema, manifest, exercise, counter, ledger, protected Book or kernel. Stop when this bounded preparation is useful and the pending decisions are precise.

## Early handoff state

FIRST saved as substantive prose. Source reconciliation and final bounded budgets remain within this paper only. No numerical result, runtime behavior, passing check, model capability, measured timing, offline success or training outcome is asserted.

## Source reconciliation — completed by plain-text reading only

The opening sections preserve the early FIRST boundary. The concrete candidate below supersedes their unpinned epsilon/embedding/head choices. It remains UNSIGNED. No IV-63–65 producer was sought, read, assumed present or used. Their exact curriculum entries were read as prerequisites, not implementation evidence. No unsigned future paper is needed as authority.

Actual source reads establish the following interfaces and limits. Paths here are Book-relative.

| Actual readonly source | What can be reused exactly | What it does not provide |
| --- | --- | --- |
| `src/parts/p09/model/{text,unicode,bpe,iv39}.ts` | EOS=512; strict scalar UTF-8; actual BPE pair counts/rank rules; `deriveIV39(state)`; `decodeBPEIDs(ids,rules,eos,prefix,trace)` | A neural vocabulary for all Unicode; BPE byte IDs alone do not supply embeddings |
| `src/parts/p10/model/tiny.ts` | `ALL_IDS=[97,98,512,256,257]`; compact active prefix; explicit lookup and two-product readout order | Its `forwardTiny(parameters,inputIDs,trace)` is a different model: epsilon1, fixed identity projections, RoPE and a nonzero FFN, not the IV59 block |
| `src/parts/p11/model/generation.ts` | Existing semantics: tokenize once, append actual IDs, EOS before budget before context, terminal pending tail, no retokenization | `generationRecord` closes over `forwardTiny`; it cannot accept an arbitrary IV59 forward callback |
| `src/parts/p11/model/choice.ts` | Actual strict-logit compact-index tie rule; `directDistribution(logits,classIDs,trace,prefix)` on exactly the 3..5 compact prefix | It additionally executes log(S) and retains logS/LSE. Reusing it while claiming sqrt/exp-only evidence would be false |
| `src/parts/p12/model/cache.ts` | Cache trust principles; absolute append position; copy-before/after evidence; `compareValues` only where its numeric comparison semantics suffice | `prefillCache` and `appendCached` are specific to `tiny-kv-v1`: epsilon1, rotated K, unrotated V, identity gains/FFN and tiny parameters. Their conservative model comparison uses numeric ===, which treats signed zeros equally |
| `src/parts/p15/model/decoder.ts` | `decoderBlock(featuresValue,gainsValue,trace,prefix)`4; one to three two-feature rows; gains q,k,v,o,f in [-1,1]; epsilon1/4; actual pre-norm block; `decoderTrace()`0 | `evaluateDecoder(value,trace,prefix)`3 fixes TWO observed rows, TWO blocks, three IDs and E/U. It recommends but never appends; cropping/relabeling it is not a one-query cache |
| `src/parts/p06/model/heads.ts` | `projectHeads`, `joinHeads`; explicit products, head split/permutation, output folds | `attendHeads` has one T for both query and key lengths; a cached new query cannot be implemented by calling it with T1 and pretending its key axis has length2 |
| `src/parts/p07/model/{components,ffn}.ts` | `featureNorm`, `sameShapeAdd`, `feedForward`; exact feature normalization/residual/width-three FFN arithmetic | No tokenization, generation policy or general rectangular cache attention |
| `src/platform/{numerics,trace}.ts` | Actual TensorRecord/StepRecord/NumericalResult, finite checks, snapshot, rank1..4/dim1..64/4096-element bounds, 512-frame guard | No aggregate record-memory limit; `snapshot` is not a sanitizer for hostile source objects, and generic `unavailable` would swallow unknown errors |

The exact decoder helper return is `{features,gains,output,natives,tensors,texts}`. Its collector exposes `{outputs,steps,add}` and each frame has exactly `{id,label,equation,explanation,inputs,outputs}`. Numerical operands are finite numbers; strings belong in the same record's `texts`, not StepRecord operands. Use trusted internal structural adapters to prefix a collector, without introducing a public arbitrary callback input.

The proposed composition may call the real `decoderBlock` unchanged on captured positioned features. It needs a narrow new text-to-feature wrapper and a last-row output head/generation wrapper. That is future implementation work, not an API this paper claims exists. Reuse the existing two-product/sum/bias-last head arithmetic semantically; it currently lives inside `evaluateDecoder`, not in an exported generic head. Owner may extract an exact helper later or author a small local counterpart, with corresponding source/canonical/independent bindings. Do not edit protected old code merely to make this paper fit.

A compatible incremental cache additionally needs a new local one-query rectangular block path, sharing the exact existing normalization/projection/join/FFN/residual kernels where their axes agree. Only its Q×cached-K, allowed-key softmax and P×cached-V contractions need new scalar loops. No new adopted name, revision string, object schema or file API is specified here. If the owner instead signs the old RoPE model after65, its existing genuine cache becomes reusable, but this worksheet and all native/frame budgets must be rederived for that different chain. Neither alternative is already selected.

Source-evidence context also read: `documentation/ARCHITECTURE_DECISIONS.md`; the exact IV66 dossier row/review; the full dossier prerequisite map; actual `code/python/p15/iv59.py` ordinary entry/strict codec and the first scalar/capture sections of `decoder_reference.py`; `oracle/p15/iv59_exact.py` ordinary strict-JSON/verification interface; the generic scalar/native sections of `decoder_authority.py`; and `tests/unit/p13/float_support.ts`. These were text reads, never imports or executions. The older `A_NUMERICAL_REVIEW.md` actual IV59 inventory was consulted after the source reads as corroborating historical review, not as a substitute for independent derivation or a new acceptance gate. Its old pending-adoption statements are historical; this paper does not upgrade or downgrade IV59.

## Concrete candidate for the owner's later decision

### Model, input bounds and actual chain

All choices in this section are this paper's proposed constants, not adopted APIs or user-selected model parameters.

- One batch, one causal head, one pre-norm block: B=H=1, D=Dk=Dv=2, FFN hidden width M=3. No dropout, sampling, optimizer, loss or final extra norm.
- Reuse `decoderBlock` with its existing epsilon=1/4, gamma=[1,1], beta=[0,0], WQ=qI, WK=kI, WV=vI, WO=oI, and its existing width-three W1/W2 construction. All zero/off-diagonal/inactive computations remain real operations.
- Fixed compact storage IDs `[97,98,512,256,257]`. Active V=3+merges, merges integer0..2. EOS public ID512 maps to compact row2; it does not allocate 513 embedding rows. PAD768 and character/subword-comparison IDs are outside this model.
- Fixed hand-set embedding rows, in that storage order: `[3/4,0]`, `[0,3/4]`, `[0,0]`, `[3/4,0]`, `[3/4,0]`. Duplicate vectors are disclosed; different IDs can have equal embeddings and different byte expansions. The model is not trained.
- Fixed U:[2,5] with rows `[1,0,0,0,0]`, `[0,1,0,0,0]`. Five editable bias words in [-2,2], including inactive columns. Actual readout for active c is product0=y0*U[0,c], product1=y1*U[1,c], sum=product0+product1, logit=sum+bias[c], without reassociation.
- Position P_t=[+0,t*s], s in [0,1], t absolute0 or1. Compute multiplication then actual feature addition; pass E[id]+P to the block. Never reset the second input's absolute position to0 in cache mode.
- Editable controls: exact prompt text; merges0..2; position scale; five gains; five biases; maxNew integer1..2; and an owner-approved uncached/cached/comparison mode if its implementation is signed. This paper does not freeze field names, key order, root summary names or a raw-state schema.
- Default worksheet: prompt `ab`, merges1, s=3/4, gains(q,k,v,o,f)=(+0,+0,1,5/8,+0), biases all +0, maxNew2. Other admissible gain edits make Q/K and FFN effects nonzero; the default alone is not their only coverage.
- Prompt policy: exact nonempty a/b text, at most4 actual UTF-8 bytes, at most ONE actual BPE token after encoding with real rules from fixed disclosed corpus `abab`. Tokenizer is not rerun after emission. The single-token prompt bound is deliberate, visible and enforced, not truncation. Example admissible prompt/merge pairs include a/0, b/0, ab/1 and abab/2. Empty text has no observed row and is unavailable; two unmerged prompt IDs exceed this candidate's cap even though older helpers support more.
- At most two model decisions. Observed lengths are1 then2; final logical IDs length2 or3. The final emitted ID is pending logical output, never an invented third neural row. Result byte bound is12: prompt<=4 plus two pieces each<=4, below the decoder's actual24-byte bound.

Tokenization calls the actual `deriveIV39({corpus:'abab',text,merges,eos:0})` and retains its complete record; its merge-fitting work is real disclosed BPE construction, not language-model training or a new corpus experiment. The wrapper applies its tighter prompt bound and a/b domain without normalization/UNK/coercion. Capture string type, all numeric types/finiteness and all numeric domains before Unicode/domain work; the later owner must sign the exact precedence of outer size versus tokenizer diagnostics. Reuse old helpers without silently changing their standalone precedence.

For each actual call, gather the current observed IDs into E, compute P and feature additions, execute the complete decoder block, then compute only the LAST row's head. Its stable distribution uses actual finite logits: select max; save each logit-minus-max; exp each active class; start denominator at literal +0 and immediately add terms in compact class order; divide each term by the final denominator. No ln, sin, cos, pow, framework model call or target lookup is required by this candidate. Strict-greater logit scan retains the first compact row on ties. Map the chosen row back to its public ID, append once, then choose EOS before maxNew before next-context bound2. A continuing non-EOS ID becomes the next observed input; terminal IDs are never embedded, projected, cached or scored.

Reverse-decode the actual final IDs with the SAME learned rules and numeric eos flag matching an actual unique tail EOS. Decode expansions then strict UTF-8; do not copy the prompt or concatenate token-label strings to manufacture the answer. Whole decoded text and generated-suffix interpretation must be labeled separately. The authoritative record contains both original text and actual decoded text, exact IDs/bytes, all block/head records, native evidence and stop state.

### Genuine cache obligations

Cache only internally constructed K/V of this SAME block after first normalization and projections. Here K is unrotated because added positions already entered the normalized features; V is the corresponding projected V. Shapes are K:[1,1,N,2] and V:[1,1,N,2], N=1 after prefill and N=2 only after a continuing token was consumed. Save observed public IDs and absolute positions0..N-1. Do not cache the terminal emitted tail, old Q, head probabilities or pretend output rows.

For the second decision, compute only the new positioned input and its n1/Q/K/V; copy old K/V without arithmetic and append one new K/V pair. Evaluate a genuine [B,H,Tq,Tk]=[1,1,1,2] attention row with `keyAbsolutePosition<=queryAbsolutePosition=1`, two-product scores /sqrt(2), stable allowed-key normalization and ordered two-key weighted sums. Then execute unchanged join/output, residual1, n2, all FFN coordinates, residual2 and the same last-row head. This is the same model, not cache-specific weights or epsilon. Previous norm/FFN/head rows are not recomputed.

Uncached comparison separately executes the real two-position `decoderBlock` from the actual prefix. Bind complete K/V, new attention output, Y, logits and probabilities, plus selected IDs and every retained-copy word. Six numeric families K,V,attention,Y,logits,P match the useful old comparison scope. A zero error is an observed result to establish later, never a filled expected tensor. Mathematical causality gives equivalence; native-library occurrences may differ across calls/languages. Each path must be independently admitted from its own leaves. Within a single saved path every copy remains exact; cross-path numerical comparison needs a reasoned bound and a decision-margin argument, not a blanket same-word promise.

Cache invalidation includes any prompt/rule map/embedding/position/gain/head/bias/mode change. Because this candidate's evidence preserves signed-zero words, conservative identity should compare all captured numerical WORDs, not reuse old cache numeric === unexamined. There is no learner-editable raw K/V payload and no claim structural metadata proves arbitrary finite K/V coherent. Bad supplied helper caches, if the owner exposes such an API, require a signed trust precondition and explicit fault tests; do not add a hidden authenticity brand. UI edits discard the old derived cache and create a fresh captured run. Unknown errors/observer failures preserve identity and escape; only known NumericalFault becomes an unavailable result.

## Independent hand worksheet — no executed arithmetic

All following values are manual rational/analytic expectations for the proposed model. They are not recorded producer results. RN means a separate correctly rounded binary64 primitive operation, not an executed reference. The exact-real worksheet and its conditional binary64 discussion are deliberately distinct.

### Bytes and actual BPE

Corpus `abab` has bytes/initial IDs `[97,98,97,98]`. Adjacent pairs are (97,98) twice and (98,97) once. Rank0 selects (97,98), assigns ID256 and expands it to `[97,98]`. Nonoverlapping replacement gives corpus IDs `[256,256]`. With one merge, target `ab` bytes `[97,98]` become `[256]`; EOS is OFF. Thus the prompt is an actually learned merge piece, not a preset ID disguised as text.

If merges2, next-round pair (256,256) occurs once; ID257 expands to `[97,98,97,98]`. For a separate numeric-pair tie example, `aba` yields (97,98) and (98,97) once each: numeric tuple order picks (97,98), independent of string sorting. `aaaa` counts three overlapping aa occurrences but replaces only two disjoint pairs. These latter two cases concern the existing BPE helper, not a new editable corpus control in IV66.

### First actual observed row

ID256 maps to compact row3. E[3]=[3/4,0], P0=[0,0], X0=[3/4,0]. Feature normalization computes, in order:

- sum3/4; mean3/8; centered `[3/8,-3/8]`;
- squares `[9/64,9/64]`; squareSum18/64; variance9/64;
- variance+epsilon=25/64; sqrt=5/8;
- normalized/affine result `[3/5,-3/5]` with gamma1 and beta0.

Q=K=[0,0], V=[3/5,-3/5]. The raw dot is0 and scaling still evaluates sqrt(2) and divides0 by it. The only allowed exp is exp(0)=1, denominator1, attention probability1. WO=(5/8)I gives `[3/8,-3/8]`. First residual is R1=[9/8,-3/8].

Second normalization is real work: mean3/8, centered `[3/4,-3/4]`, variance9/16, variance+epsilon13/16, denominator sqrt(13)/4, normalized `[3/sqrt(13),-3/sqrt(13)]`. W1 yields these two numbers and a genuine third0; ReLU gives `[3/sqrt(13),0,0]`. f=0 makes W2 all zero, but each of its three products, ordered additions and biases still executes. FFN output is[0,0], so Y0=[9/8,-3/8].

At V4 the four logits are `[9/8,-3/8,0,0]`. Their shifted values are `[0,-3/2,-9/8,-9/8]`; terms are `[1,exp(-3/2),exp(-9/8),exp(-9/8)]`, with two DISTINCT equal-argument native occurrences. Ordered denominator is `(((+0+1)+exp(-3/2))+exp(-9/8))+exp(-9/8)`. Each probability is its term divided by that saved denominator; no decimal value is invented. Strict-logit winner is compact0/public97. Append97, not a label or probability. Since maxNew2 and no EOS, continue with observed IDs `[256,97]`.

### Second decision and decoded output

At absolute position1, the newly consumed ID97 has embedding `[3/4,0]`; P1=[0,3/4], so X1=[3/4,3/4]. Its mean3/4 gives centered zeros, variance0, sqrt(epsilon)=1/2 and n1=[0,0]. Its new Q/K/V are all zero. Old V0 is retained `[3/5,-3/5]`; Q1 sees both absolute keys0 and1. Both allowed scores are0, exp terms1, denominator2, probabilities `[1/2,1/2]`. The weighted value is `[3/10,-3/10]`, and WO yields `[3/16,-3/16]`. Hence R1_1=[15/16,9/16].

Second norm: mean3/4, centered `[3/16,-3/16]`, variance9/256, variance+epsilon73/256, denominator sqrt(73)/16, normalized `[3/sqrt(73),-3/sqrt(73)]`. The actual width-three zero-output FFN again runs; Y1=[15/16,9/16]. Last-row logits are `[15/16,9/16,0,0]`; shifted values `[0,-3/8,-15/16,-15/16]`. Terms are `[1,exp(-3/8),exp(-15/16),exp(-15/16)]` in that order. The winner is again97, with a strict runner-up margin3/8. Append97 and stop for the two-token budget.

Final logical IDs are `[256,97,97]`. Actual expansion concatenates `[97,98]`, `[97]`, `[97]`, giving bytes `[97,98,97,97]`; strict decoder reconstructs the expected string **`abaa`**. The last97 is pending and receives no neural/cache row. In cache mode, consumed IDs/cache positions are `[256,97]` / `[0,1]`, and K/V contain two rows; in uncached mode no reused K/V is claimed. The complete second full-prefix block's earlier row equals its causal first-call counterpart in real arithmetic, whereas the last row is the one just derived. This is a paper expectation, not a claimed observed completion.

### Binary64 qualification and native occurrence ledger

For the conditional RN case, sqrt(25/64)=5/8 and sqrt(1/4)=1/2 are exact representable native results, while RN(3/5) is not3/5. Its error is `-1/(5*2^53)`; multiplying that stored value by5/8 gives exact `3/8-2^-56`, whose nearest binary64 value is3/8. Thus the attention projection/residual dyadics above can still be derived under correctly rounded sqrt and exp(0)=+1. Likewise halving RN(3/5) then multiplying by5/8 gives `3/16-2^-57`, which rounds to3/16. No claim that all real rationals are binary-exact is needed. The nontrivial LN2 square roots remain native leaves even though f=0 makes their eventual FFN contribution zero.

Under the broader existing four-word native admission, do not force sqrt(25/64) to5/8 merely because its mathematical result is dyadic. A four-word perturbation there is at most2^-51; denominator remains greater than1/2. For centered magnitude3/8, the division's perturbation is bounded by `(3/8)*2^-51/((5/8)*(1/2))`, plus its RN rounding; multiplying by5/8 and adding the residual leave a very conservative last-logit error below2^-40 for this worksheet. At the new equal-feature row the numerator is exactly0, so denominator perturbation cannot create a nonzero n1. Allowed attention exp(0) must be exact+1, hence the weights1 and1/2 remain exact. LN2 results are finite and are multiplied by literal zero; their native perturbations do not reach the readout. Both decisions' positive margins, at least3/8, dominate two such logit errors. This is a manually reasoned margin, requiring later independent primitive/native admission rather than a general tolerance declaration.

Default uncached native order, with distinct occurrence identities even when values repeat:

1. First block: n1 sqrt(25/64); attention sqrt(2); attention exp(0); n2 sqrt(13/16).
2. First head: exp(0), exp(-3/2), exp(-9/8), exp(-9/8).
3. Second full block: n1 sqrt(25/64), n1 sqrt(1/4); attention sqrt(2); row0 exp(0); row1 exp(0), exp(0); n2 sqrt(13/16), n2 sqrt(73/256).
4. Second head: exp(0), exp(-3/8), exp(-15/16), exp(-15/16).

Thus default uncached has8 sqrt and12 exp, total20. Default cached second block instead has only n1 sqrt(1/4), attention sqrt(2), two exp(0), n2 sqrt(73/256): complete cached generation6 sqrt and11 exp, total17. Shared-prefill comparison runs prefill once, both distinct second paths, and both heads:11 sqrt and18 exp, total29 at V4. These are manual candidate counts, not captures. Attention exp-argument fields in the old block are functional reconstructions from immutable score/max operands, not instrumented physical call interception; the new head can capture its own arguments directly.

## Exact bounded budgets for this candidate

Counts below are paper formulas for this candidate or manually read actual old kernels. They are neither a source counter result nor an adopted IV66 schema. A later source inventory must reconcile the actual authored record before signature; adding a field/frame/native changes its budget. Never drop existing primitive frames to make a cap appear satisfied.

### Kernel and whole-run frame/native counts

From the actual decoder loops, for T positions:

- Block frames `4+37T+T*T`: n1 3T; projection/setup/split/permutation `4+12T`; scores T*T; softmax rows T; mixes2T; join/output4T; residual1 2T; n2 3T; FFN8T; residual2 2T. T1=42, T2=82, T3=124.
- Exactly47 block tensors: Features/Gains2, each normalization6, projection13, attention6, joined3, R1 1, FFN7, final Output1, native tensors2.
- Block sqrt count `2T+1`; allowed exp count `T(T+1)/2`. Natives in that exact stage order. T1 gives3+1; T2 gives5+3. Zero gain does not reduce counts.
- Block frame outputs are `(21T*T+215T+18)/2`: T1=127, T2=266. Of those, exactly9 dimension/reshape outputs are VALUE and the rest, respectively118/257, are arithmetic/copy WORDs.
- Block tensor scalar cells are `(13T*T+159T+98)/2`: T1=135, T2=234. Arithmetic WORD cells are `5T*T+77T+48`:130/222. Remaining VALUE cells are the bool mask T*T plus native kind codes `2T+1+T(T+1)/2`:5/12. Boolean values stay booleans, not numeric stand-ins.

For each candidate last-row head, V actual readouts plus1 max+V exp+V immediate sum+V division+1 strict-logit selection give `4V+2` frames, V exp and no other natives. E/P handling uses exactly2T frames, one actual feature addition per coordinate, retaining its lookup/position operands. Reserve exactly TWO transition frames per decision: one cache disposition/capture/append, one decision/logical append/stop record. Cache-mode capture/append is placed before consuming its K/V where required; uncached disposition records zero reuse and no fabricated cache payload. One setup and one finish frame complete the wrapper.

Actual reused `deriveIV39` frame counts for successful ONE-token prompts can be hand counted. Let L be a/b byte length; corpus length4. Base is11+2L+finalCorpusTokenCount, plus merge-training frames and actual target replacement scans. Corpus training adds9 frames for rank0 and5 for rank1. Therefore:

| merges | Successful prompt | Tokenizer frames |
| --- | --- | ---: |
| 0 | a or b | 17 |
| 1 | a or b / ab | 25 / 27 |
| 2 | a or b / ab / abab | 30 / 32 / 37 |

Final reverse decoding has `(1+G-e)` expansion frames, e EOS-strip frames and B ASCII-scalar reconstruction frames: `1+G+B`, where G is emitted IDs and e is0/1. With G<=2 and B<=12 this is at most15, including a real EOS strip when appropriate.

A full-prefix model decision at lengthT uses `8+39T+T*T+4V` frames including E/P, complete block, head and both transitions. At T1 this is48+4V; T2 is90+4V. The compatible incremental second block uses43 primitive frames: n1 3, projection16, scores2, softmax1, mix2, join/output4, residual1 2, n2 3, FFN8, residual2 2. With its two E/P frames, head and two transitions, that decision is49+4V.

| Candidate run | Model rows processed | sqrt | exp | Maximum total frames, including tokenizer, decoding, setup/finish |
| --- | --- | ---: | ---: | ---: |
| One decision | 1 | 3 | 1+V | 117 |
| Two uncached decisions | 1+2 | 8 | 4+2V | 232 |
| Two cached decisions | 1+1 | 6 | 3+2V | 191 |
| Shared-prefill comparison, both second paths | 1+1+2 | 11 | 6+3V | 308 |

The maxima use V5, tokenizer37 and the largest decoded byte length; e.g. prompt abab/merges2 and two actual257 emissions reach12 bytes. They are attainable for the proposed bias/gain controls by making bias257=2, other biases=-2 and o=f=0. Comparison includes exactly seven extra frames: six full coordinate comparison families and one decision comparison. Its actual model rows are4, not the sum of two separately charged cold-prefill paths. It runs at most32 distinct native occurrences:11 sqrt+21 exp. All earlier-fault/early-EOS records have only their genuine prefix of work.

For the default ab/merges1 worksheet: tokenizer27; uncached calls64+106; final decode7; setup/finish2, yielding **206 frames**. Compatible cached calls64+65 instead give **165 frames**. Shared-prefill comparison64+65+106+7 plus27+7+2 gives **278 frames**. These are hand counts for the declared future composition, not observed frame totals.

### Shape, role, copy and storage ceilings

These are explicit proposed admission ceilings, not assertions that the current platform already enforces aggregate limits.

| Quantity | Proposed hard bound / exact rule |
| --- | --- |
| Root retained trace | **512 frames absolute**, candidate maximum308; no separate uncounted successful trace hidden outside that root |
| Model dimensions | B1,H1,D2,Dk2,Dv2,M3,V3..5; observed T1..2; logical result IDs<=3 |
| Full attention / incremental attention | [1,1,T,T] with T<=2 / [1,1,1,2]; bool masks, true=allowed |
| Feature/norm/residual/output | [1,T,2]; norm statistic [1,T,10]; local cached new row has T1 and a separate absolute position1 |
| Learned tensors | E[5,2], U[2,5], Bias[5], W1[2,3], hidden[1,T,3], W2[3,2]; active head[1,1,V] and readout[1,1,V,4] |
| Cache | At most2 K rows and2 V rows: each [1,1,N,2], each<=4 WORDs; no third pending row |
| Native ledger | <=32 occurrences; global arguments/results[Native,2] has<=64 WORD cells; kind codes[Native] <=32 VALUE cells; zero entries omit nonempty tensor rather than fabricate one |
| Other evidence tensors | Rank<=4, each dimension<=64; this candidate's individual tensors<=64 scalar cells; <=256 tensors and <=4096 total tensor scalar cells, counting repeated copies |
| Text | Prompt<=4 UTF-8 bytes, fixed corpus4, output<=12; <=256 text keys, each string<=4096 UTF-16 units, each string-list<=512 entries, total text payload<=262144 UTF-16 units; reject extension beyond budget rather than silently omit evidence |
| Frame scalar maps | <=64 inputs and<=64 outputs EACH; actual old projection setup has54 inputs and fits; numeric keys must remain unique/order-bound |
| Root scalar outputs | <=64 declared primary summaries plus every frame output alias, hence<=32832 numeric entries at the512 cap |
| Numeric evidence | Frame inputs/outputs<=65536 scalar occurrences, tensors<=4096, root outputs<=32832; combined ceiling **102464** occurrences in these three numeric containers, including copied occurrences; shape/precision metadata bound separately by256 tensors × (rank4+precision1)=1280 VALUE entries |
| WORD roles | Every raw real-valued parameter, feature, arithmetic intermediate/result, native input/result, logit/probability and any copy/permutation thereof; preserve allowed -0 |
| VALUE roles | IDs, compact row indices, dimensions, positions, merge counts/ranks/frequencies, flags, masks, native kind codes, frame/tensor/work counts; integer-domain raw fields retain separate WORD copies if source capture preserves their -0 |
| Arithmetic discrepancy budget | **0 WORD steps after native admission**, exact declared RN order; **0 VALUE discrepancies**; no blanket whole-output absolute/relative allowance |
| Copy discrepancy budget | **0 WORD steps**, including retained K/V, tensor flatten/permutation, head gather, native-ledger duplicates and frame-to-root aliases; no recomputing natives while copying |
| Native allowance | Each positive finite sqrt/exp output separately within **4 ordered binary64 words** of isolated RN reference; exp(±0) exactly+1; sqrt argument[1/4,4096], exp argument[-256,0]. These are inherited policy domains, not measured errors |

The actual block already bounds input features [-16,16] and gains [-1,1]. Candidate positioned features are inside[0,7/4]. With the source review's conservative admitted-normalized-coordinate bound<2, projected values<2, at most two weighted terms<4, residual magnitude<6, FFN magnitude<2, final features<8 and bias<=2 give head logits inside[-10,10], so head shifts stay above-20. Attention score/shift and norm arguments also fit the inherited wider native domains. The future independent author must prove the rounded/admitted version of these bounds and reject inconclusive cases; do not widen a domain or tolerance to rescue a failed case.

The storage ceilings are intentionally separate from exact kernel counts. They leave space for complete wrapper/tokenizer/cache/comparison evidence without pretending a nonexistent IV66 producer already has an exact field inventory. Before signature, the owner must obtain the actual source's complete ordered key/tensor/frame/alias/text/known-fault inventory, reconcile these budgets, and either retain the proposed ceilings or explicitly revise this unsigned model. No metadata may be silently skipped to fit them. Current foundation rank/dimension/element/trace limits remain unchanged.

## EOS, tie, Unicode and cache counterexamples

| Case | Independently expected semantics; future required observation |
| --- | --- |
| Immediate EOS | Default first logits are9/8,-3/8,0,0. Set only biasEOS=2: EOS wins first call. Result IDs[256,512], decoded bytes[97,98], expected text ab. No EOS embedding, second call, new cache row or comparison tensors |
| EOS coincides with budget | Set only biasEOS=1 in the default two-decision worksheet: first97 beats1 by1/8; second EOS1 beats15/16 by1/16. Result[256,97,512] decodes aba. Stop reason EOS, even though G=2 also reaches maxNew |
| Equal logits | With o=f=0,s=0, choose biases[-3/4,0,0,0,0]. First row logits are all0 for active V4, so compact0/public97 wins. This is exact raw-logit tie selection, not rounding P |
| Compact tie differs from public-ID tie | Same zero-branch row, set biasA=-2,biasB=0,biasEOS=1,bias256=1. EOS512 at compact2 wins over ID256 at compact3. Reusing a lowest-public-ID sampling/filter comparator would change the model |
| Stored probabilities hide a winner | A standalone literal logit corner [0,MIN_VALUE,0] selects compact1, although exp/normalized P can tie after rounding. This is an old head/helper boundary test, not a claim these exact logits are reachable from candidate controls |
| Valid Unicode outside tiny vocabulary | é encodes[195,169]; e+combining acute encodes[101,204,129]; they remain different. Fox U+1F98A encodes[240,159,166,138]. All are valid text for the strict codec but unavailable to this a/b neural model. No normalization/replacement/UNK or modulo embedding lookup |
| Malformed Unicode | Lone high or low surrogate rejects before any model/native work under the signed wrapper precedence. Valid emoji is not malformed merely because its byte IDs lack embedding rows |
| UTF-8 piece boundary | BPE pieces may split one Unicode scalar; concatenate all expanded bytes BEFORE decoding. Helper input byte195 alone is truncated; [195,169] decodes é. This tests the reusable codec outside the capstone's a/b domain |
| Special token spelling | Literal <eos> is ordinary text, not ID512; this model rejects its unsupported bytes. EOS must come from an actual selected public ID, unique at tail |
| Cached absolute position | The default newly consumed a is at position1, becomes[3/4,3/4] and has V1=0. Reusing local position0 gives[3/4,0] and V1=[3/5,-3/5], changing last-row features/logits. A metadata-only cache test misses this |
| Cached mask offset | At absolute query1, keys0 and1 are both allowed. Applying local query0's mask would remove key1; that changes the default attention from1/2,1/2 to1,0 and changes output |
| Causal independence | In the full two-row call, editing only the later token/position cannot change the earlier row's permitted max/exp/attention output. Its future score cells and forbidden zero products still exist and must be retained |
| Invalidation/copy | Change a gain, bias, merges, source text, position scale or relevant signed-zero word: rebuild the candidate run/cache. Mutating a finite stored K/V copy must fail complete evidence binding even if the chosen ID happens to stay unchanged |
| Pending tail | Budget stop after the second a leaves logical length3 but observed/cache length2. An extra forward/EOS gather/cache write is false work, not eager completion |
| Trace boundary/fault order | Collector empty/duplicate ID rejects before operand capture; nonfinite operands precede the512 capacity fault; valid513th add rejects with exactly512 saved frames. A partial helper capture retains only actual prior frames. A root known fault is the whole unavailable record, not stale successful output |

## Numerical authority, codec and evidence obligations

The actual old canonical/independent codec sources distinguish transport from mathematical authority. `float_support.ts` uses structuredClone for copies and emits `-0.0` for negative zero; JSON stringify/parse cloning would erase that word. Existing independent strict JSON rejects nested duplicate keys, NaN/Infinity/-Infinity, malformed/trailing documents, finite-double overflow, integer tokens longer than309 digits, and integers beyond finite binary64 scope. It preserves integer-spelled -0 as -0.0 and decimal/exponent negative zero through floating parsing. Boolean is not a numerical WORD. It does not change the global interpreter digit limit.

The future IV66 codec must bind lexical integer and floating spellings by their declared WORD/VALUE roles. An integer-looking JSON spelling in a WORD field must represent its binary64 value, not become a new exact-integer mathematical operand. Reject unsupported request fields/selectors and complete-replacement states; do not merge partial JSON with defaults. Preserve exact original text without trimming and preserve numeric object/key order where required by the public inventory, including ECMAScript canonical integer-index ordering. JS prototype-key/alias behavior and exact tensor/frame/metadata order must be signed from actual source; do not copy an old __proto__ quirk into a new schema by assumption.

Future native authority may reuse only exact generic RN/signed-zero/word/native-provider mechanisms, with honestly declared file/module closures. Existing `decoder_authority.py` uses exact rational isqrt enclosure for sqrt, RN120 _pydecimal exp with neighboring decimal values, separate endpoint-RN isolation, then a four-word admission bound. This paper has not run any of those facilities. An inconclusive reference bracket or an out-of-domain leaf fails closed. Exp(0) is exact+1. Every call occurrence has its own id/kind/input/output, even repeated zero arguments; input binding precedes output allowance. No whole-output tolerance can replace replay of exact rounded primitives with those admitted leaves.

The independent IV66 derivation must start from the future signed mathematical spec and this hand worksheet, not translate the producer. It must bind the SAME supplied complete actual root/helper/partial-fault record first, including root statuses, ordered keys, every numeric role, all text, shapes/axes/dtypes/precision/provenance, every six-field frame, native ledgers and copies. Only after whole-record admission may tests clone/mutate it, run hook probes, compare projections or inspect a subrecord. A generated replacement baseline cannot validate the supplied actual record. TS and canonical captures each need their own native leaves; a TS-leaf witness must not be imposed on Python as supposed bitwise libm parity.

Canonical Python should retain scalar operation order and use NumPy only for honest indexed storage where the signed source does so; no BLAS contraction/reduction can silently replace it. Loader closure, cache identity/collision and rollback must be exact file-relative mechanisms, not cwd discovery. Ordinary import/query/default/state/forward/CLI paths must execute zero explicit checks. Explicit checks belong outside query fault catches and must refuse optimized Python where assertions supply their force. Unknown assertion/programmer/resource/native/observer errors must escape unchanged. No actual IV66 closure, CLI name, checker selector, report schema or callable arity is invented here; the owner signs those after source FIRST/inventory.

## Teaching and offline completeness

A complete capstone needs the whole chain above in one saved computation, not a diagram linking unrelated chapter demos. The first screen should show actual prompt, current IDs, a labeled hand-set model, last-row selection, actual decoded text, and a useful edit such as biasEOS or position scale. Explain bytes, public IDs versus compact rows, features, position, normalization, query/key/value, residual, FFN, logits, greedy selection, cache and EOS at first use. Progressively open the full tensors and per-coordinate primitive trace without inventing rows for the terminal tail. Editing/seek/reset must clear grading against stale state, and equations/tables/graph/inspector/announcements must consume the same frozen record. Replay is manual and immutable.

Five future graded exercises can use: distinguish ID512 from storage row2; derive ab→ID256 from actual BPE; compute `[3/4,3/4]` at the appended absolute position; predict the biasEOS=1 two-decision stop; and explain why old RoPE K/V or local-position0 cache changes the model. Feedback should carry the arithmetic or counterexample, with at least one question bound to the actual selected record. These are suggestions, not authored exercises and not a305→310 count change.

One-block computation covers the capstone objective without claiming to execute every predecessor architecture. Teach contrasts: IV60 encoder/cross-attention would change allowed axes and information access; IV61 grouped sharing changes head maps; IV62 routing changes the FFN path; IV63 quantization would change the arithmetic/word authority; IV64 distinguishes analytical counts from actual timings; IV65 limits what a tiny disclosed run says about reliability. Their eventual actual interfaces are owner-owned pending facts. Do not label estimated work as measured throughput, native counts as hardware instructions, or this string as model quality.

Future offline delivery must bundle the actual TS computation, hand-set constants, tokenizer/rules/code panels and all local assets with the existing app/PWA policy. No credential, API call, runtime model download, remote font/math fetch or service endpoint may be needed after the specified installation/reload boundary. Canonical Python source is displayed as source; offline browser generation runs the same TS chain, not Python-in-browser unless separately signed. Offline behavior, cache install/reload/upgrade, root/subpath assets and fallback remain UNRUN. No server/browser/network request was used to prepare this paper.

## Future ownership and exact blockers before any signature

| Future owner | Required bounded responsibility; no present delegation |
| --- | --- |
| Lead/integrator only, after65 checkpoint | Select/sign model and controls, arithmetic/tie/stop/validation precedence, complete interface/closure/native/budget contract; adopt actual source FIRST inventory; resolve shared registration/renderer/PWA needs, count changes and source gate |
| Later disjoint numerical producer author | Only lead-assigned p15 helper/wrapper source; same real lookup/position/block/head/append/decode and compatible cache if signed; publish actual full inventory before canonical/authority final binding |
| Later disjoint canonical author | Exact signed scalar chain, full honest displayed source closure, strict parser/fault/entry/check separation and original evidence capture; no invented parity result |
| Later independent math/evidence author | Independent spec-first primitive/native/whole-record authority, compact literal expected cases, mutation/copy/cache/codec/fault coverage; no producer-created expectation as mathematical authority |
| Later disjoint lesson/UI/test author | Substantial beginner explanation and actual-record interaction, five exercises, accessibility/replay/error/offline test source; owner resolves any shared changes |

These are responsibilities for possible later lead packets, not spawned/resumed/delegated agents. The human's max-four active lead-only cap includes completed-but-open agents; this paper has used zero nested agents and zero app-thread messages.

Required decisions still OPEN:

1. **After65 model choice:** the owner alone chooses one block versus the existing two-block IV59 wrapper versus the older RoPE tiny model. This candidate's one-block shape is sufficient for the exact curricular chain; it does not silently replace either old architecture. Changing the choice invalidates these derived counts/worksheet.
2. **Cache implementation:** sign the new compatible rectangular one-query path described here, or explicitly choose the existing RoPE model and rederive. Reusing p12's cache with IV59 epsilon/positions is blocked by real semantic mismatch. Do not claim a cached flagship until the actual compatible source exists.
3. **Head ownership:** current IV59 head is not exported; choose an exact narrow reuse/extraction/local head with canonical/authority evidence, including whether logS is intentionally omitted. Calling directDistribution adds log and changes both native and metadata budgets.
4. **Actual public inventory:** field/key order, aliases, text/provenance, all frame/tensor types and native occurrences must come from future actual source and owner adoption; the paper's caps are not that inventory. Pin numeric-role distinctions and signed-zero model identity explicitly.
5. **Trust/precedence/codec:** sign complete raw descriptor/finite/domain/Unicode/size/prefix precedence, cache coherence boundary, partial helper fault envelopes, unknown-error identity and strict transport. Reusing generic swallowing catches or JSON cloning is unacceptable.
6. **Prerequisite closure:** IV62 remains source-gate pending and IV63–65 producer facts are unknown here. After65 inspect their actually signed contracts and identify any necessary capstone contrast/integration, with no inferred API from an unsigned preparation note.
7. **Offline/rendered validation:** no current evidence establishes any machine/runtime behavior. Only the human's later FluxGeo clearance and owner validation can discharge it; a paper signature would still not be runtime acceptance.

## Required later checks — ALL UNRUN

No command is requested or authorized by this list. Owner entrypoint names and command argv must be supplied only when the relevant actual source exists and machine work is authorized.

- V0: full raw descriptor/array/type/finite/domain/shape/axis validation, all inactive controls, budget guards, exact known-fault precedence, whole result/partial helper capture; frame512/513 and alias collisions; native count/order and aggregate storage admission.
- V1: literal manual BPE worksheet, two decoder decisions and actual decoded bytes/text, distinct native occurrences, EOS immediate/second-budget case, compact/public tie, positional/cache-mask counterexamples, zero/nonzero gains and nonidentity head weights in helper tests where signed/reachable.
- V2: native-admitted exact primitive replay and whole actual root/helper/known-fault binding FIRST; finite numeric/native/key/text/shape/provenance/copy mutations must fail; separate same-record retained-copy guards, signed-zero/WORD/VALUE/codec edge cases, inconclusive-reference refusal. No tolerance fitting.
- V3: **not applicable to this forward-only capstone's claims**; no gradient/training claim needs a pretend derivative pass. If later owner adds learning, reopen its mathematical/ownership scope and separate derivative validity contract.
- V4/V5: independent supporting framework checks only if useful; canonical scalar/TS same-spec evidence, with own native admission and conditional margin decisions, rather than blanket native-word equality. Actual loader/code/profile/ordinary-route zero-check and optimized-check behavior require explicit later execution.
- V6: actual editor changes propagate through the same numbers/text/trace/grade/announcement; invalid drafts withhold success; reset/seek/replay immutable; keyboard/touch/table/formula containment, focus, reduced motion, mobile/desktop × both themes; real screenshot review and accessibility behavior.
- Whole app: source ownership/manifest/exact prerequisite availability, root and `/neural-networks/` builds/crawl/assets, installed/reloaded offline behavior and fallback, PWA scope/upgrade; no runtime download/network model. No protected old-book/reference regression claim without the owner's actual later evidence.
- No benchmark/profile/training numbers are needed for the capstone. If someone later measures performance, it is a separate authorized campaign with real provenance; counts in this paper cannot serve as substitute timings or speedups.

## Bounded STOP and paper handoff

Preparation is complete at this useful boundary. The sole authored path is `documentation/parts/p15/H_FIRST_PREPARATION.md`. No implementation, schema, source count, exercise count, whole-Part count, producer/canonical/oracle/fixture/test/manifest/global ledger or other file was authored. No model was signed or selected on the owner's behalf. The supplied checkpoint remains61/66,305 exercises,14 whole Parts with IV62 current source gate pending; no Git re-verification was performed or claimed.

ALL checks UNRUN. Only plain-text source reads, manual derivations and literal writes were performed. Zero project execution/import/discovery programs/AST/parsers/counters/numerical scratch/reference-oracle/fixture generation/tests/NumPy/Fraction/Decimal/type/build/install/server/browser/screenshots/accessibility/offline/benchmark/profile/training. Zero nested spawning/resuming/delegation, app-thread messages, goals or Git. No idle waiting or background work remains.

Skipped: implementation and all execution/validation, as explicitly required. Risk: the future owner must choose/sign the model after65, implement the incompatible cache/head gaps correctly, adopt its actual inventory and validate the conditional numerical/offline claims before any acceptance.

**IMPLEMENTATION COMPLETE — UNVALIDATED — OWNER VALIDATION REQUIRED** applies to this preparation paper ONLY.

Static preparation disposition: **SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED**, limited to this paper's bounded plain-text reconciliation. This is no implementation/source-gate adoption or runtime check result. Required final paper-only handoff:

**IMPLEMENTATION COMPLETE — UNVALIDATED — OWNER VALIDATION REQUIRED**
