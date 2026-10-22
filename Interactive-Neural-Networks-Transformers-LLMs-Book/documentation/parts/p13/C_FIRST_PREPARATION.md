# IV-53 independent mathematical preparation

**UNSIGNED PREPARATION — NOT IMPLEMENTATION.** This is one bounded design paper, not a dispatch, signed architecture, application source, oracle, fixture, acceptance or runtime signoff. The first derivation below was saved before reading `C_OWNER_PREPARATION.md`; the subsequent recommendations incorporate the owner's lean refinements. The owner reports IV-52 source checkpoint `c619b6e649eeb35939acbfff2e575953a975e19a` and counts 52 chapters / 260 exercises / 12 whole Parts. That report was not independently checked with Git. It does not authorize this preparation author to implement IV-53.

Only source inspection, manual derivation and writes to this paper occurred. No authored import, test, Python/NumPy, numerical scratch program, oracle, TypeScript execution, build, install, browser, training, Git operation, shared integration or old-book write occurred. Zero nested agents. Parent owns the eventual signed architecture and dispatch.

## 1. Exact curriculum, authority and inspected evidence

IV-53 is **Checkpoints and Reproducible Resumption**, slug `checkpoints-and-reproducible-resumption`, Part XIII, prerequisites IV-52 and III-39.

- Objective: “Explain exact trainable and RNG state needed to resume.”
- Flagship: “Stop/restart toy training with optimizer moments and data iterator state.”
- Numerical boundary: “State losslessness and nondeterministic backend limitations honestly.”

Applicable authority inspected: root `AGENTS.md`, `documentation/SOL_ULTRA_MASTER_EXECUTION_ASSIGNMENT.md`, primary `documentation/ARCHITECTURE_DECISIONS.md`, dossier architecture/curriculum/review and relevant earlier training preparation. No additional nested `AGENTS.md` appeared in the documentation/source inventory. The human's exclusive one-paper, preparation-only instruction is narrower than the master implementation assignment and prevails.

Read-only source evidence: `src/parts/p13/model/training.ts`, prior `iv52.ts` and `packing.ts`; old `p10/model/tiny.ts`, `p11/model/choice.ts` and RNG source, relevant `p07` normalization/FFN/trace source and prior `p09/model/iv39.ts`. Prior helper caller/source notes were inspected; no new IV-53 application source or answer producer was read. Owner preparation was read only after the independent first save.

III-39 is **Reproducibility and Numerical Reliability**, actual slug `reproducibility-numerical-reliability`. This agrees across Book IV `src/curriculum/book-iii.json`, dossier prerequisite metadata, and the read-only sibling Book III `src/curriculum/plan.json` / `src/parts/p08/manifest.json`. Intended published prerequisite: https://interactive-machine-learning.pages.dev/chapters/reproducibility-numerical-reliability/ . This is source-confirmed route metadata, not a live URL check.

## 2. FIRST derivation: what the next update consumes

Before reading the owner paper, I identified the continuation dependencies as: fifteen trainable parameters theta, optimizer memory m/v and Adam step tAdam, completed-update count, next example selected by a saved order/cursor, RNG for future orders, and exact fixed model/tokenizer/data/configuration/dtype/operation identities. Exporting weights alone cannot determine the next Adam update or the next selected sample.

The initial derivation used ordinary uninterrupted-run relations `epoch=floor(n/2)`, `cursor=n mod 2`, with n completed single-example updates and eager order prefetch. Those are valid for that trajectory. **They must not become universal public decoder guards once independent recovery interventions are allowed.** Likewise the normal relation between the current order and current RNG is not a universal structural requirement. Section 5 resolves this without a second state type or a guard bypass.

The mathematically minimal numerical memory depends on the optimizer: plain fixed-rate SGD needs theta, while Adam additionally needs m, v and its step. Here the smallest compatible *uniform representation* retains all fifteen theta, fifteen m and fifteen v slots, tAdam and completedUpdates, matching the existing API. With a fixed optimizer, Adam tAdam=completedUpdates and SGD tAdam=0; these fields are intentionally redundant, useful for public state/progress and compatibility. Epoch and the two-item order are also partly derivable on a normal trajectory, but are explicitly retained iterator state and become independent under the declared interventions. Do not call all these fields information-theoretically independent.

No gradient, past loss, trace history, initial seed or cached Y is necessary to continue the correct transition. Original seed is experiment provenance and the input to the *deliberately wrong* RNG reset, not required restoration memory.

## 3. Smallest complete actual experiment and existing APIs

Recommend the owner's final scope: total **three** updates; baseline three, interrupted prefix k=1 or 2, decoded tail 3-k. Thus `3+k+(3-k)=6` actual optimizer calls. A split at three has no tail and is unnecessary. Keep only five raw controls: uint32 seed, split 1/2, mode 0..3, finite eta in [0,1], optimizer 0=SGD / 1=Adam. Fixed beta1=beta2=1/2, epsilon E equal to the represented binary64 default `1e-8`. No adjustable dataset, batch size, beta controls, optimizer switching or final diagnostic evaluations are needed for IV-53.

The fixed data are actual one-byte authored strings A=`a`, B=`b`, not handwritten surrogate features. Use the existing actual EOS-off tokenizer helper with corpus `abab`, merges=0; retain both complete tokenization witnesses and exactly one explicit EOS append per document. Actual sequences are [97,512] and [98,512], active compact classes [97,98,512], input length one, position zero, one target EOS and mask=1 per selected update. Every update is a real batch of one, N=1. No arbitrary packed-mask decoder or full Transformer backpropagation is claimed.

Obtain both fixed Y vectors from actual old full forwards at valid fixed defaults and retain all their evidence. Y is formed before U/bias enter the old readout, so it is independent of all fifteen trained coordinates. Repeated readout-only training can reuse these actual fixed features. A real external restart regenerates the trusted context from the same fixed model/tokenizer/data; it must not accept serialized Y as evidence of encoder origin. A pure decoder does not run either forward. In the lesson's two-branch comparison, both branches may share the same immutable, actually computed fixed context; there are only two initial old full forwards, not a claimed additional encoder call for every update.

Existing helper contracts inspected:

| Helper | Required use / limitation |
| --- | --- |
| `finiteReadout(y,theta,classIDs,trace,prefix)` | y[2], theta[15], actual compact classes; product y0*u0, product y1*u1, sum, bias last; then genuine `directDistribution`. Derived weights have finite checks, not initial editor clamps. |
| `readoutGradients(rows,classIDs,trace,prefix)` | One actual row with same-evaluation Y/P, target EOS, mask 1. Active P-indicator, mask multiplication, division by N, then all fifteen contractions in declared order. Inactive derivatives are structural zeros, never fabricated probabilities. |
| `optimizerUpdate(state,gradient,config,trace,prefix)` | Exact state fields theta/m/v/tAdam/completedUpdates; exact config eta/optimizer/beta1/beta2/epsilon. Simultaneous updates from detached old state; epsilon outside sqrt; finite/domain/counter/moment checks. |

The helpers check structure and domains, not feature provenance or whether supplied P actually belongs to the objective. The wrapper must bind those operands to the actual same-evaluation record. Never call the prior one-step IV-52 wrapper repeatedly: it initializes moments/counters anew. Never pass restored/updated theta through the old raw `tinyParameters` editor bounds. Finite derived values may legitimately exceed those initial bounds; subsequent intermediate overflow still produces the actual known numerical fault, without clipping.

## 4. Manual readout and optimizer derivation

An independent exact-real check of the old one-token source gives alpha=1/sqrt(5). Layer-normalizing embedding (1,0) gives (alpha,-alpha); single-key attention has weight one. The first residual is (1+alpha,-alpha), with mean 1/2 and centered pair (d,-d), d=1/2+alpha. Its next normalization is (r,-r), r=d/sqrt(1+d*d). The actual fixed FFN keeps the positive coordinate, giving final Y_A=(A,-alpha), A=1+alpha+r. Swapping input coordinates gives Y_B=(-alpha,A). These expressions describe exact-real mathematics, **not replacement binary64 feature constants**; the application must use actual old saved Y and its scalar associations.

At default theta, active logits for A are (A,-alpha,0), and for B (-alpha,A,0). Set Z=exp(A)+exp(-alpha)+1, p=exp(A)/Z, q=exp(-alpha)/Z, s=1/Z. Both initial exact-real EOS losses are ln Z. For sample A, the single-row gradient inventory in `TRAINABLE_KEYS` order is:

- U feature 0: (A*p, A*q, A*(s-1), 0, 0).
- U feature 1: (-alpha*p, -alpha*q, -alpha*(s-1), 0, 0).
- Bias: (p, q, s-1, 0, 0).

For B, use its actual features and probabilities (q,p,s). There is no batch-two averaging in these updates. The equality of the two *initial losses* already shows why equal loss alone cannot certify equal examples, gradients or state.

For each subsequent evaluation preserve the old scalar algorithm: per-class affine products and sum/bias order; max; shifted exp; denominator accumulated from zero in compact class order; logS; actual P. Score EOS by `gap=max-targetLogit`, then `nll=gap+logS`, not by clipped log probability or rounded LSE subtraction. If retaining the IV-52 masked/reduced loss fields, actually perform mask*nll, zero-plus-weighted loss and division by N=1; do not pretend copied fields were separate computations.

For one Adam coordinate, with beta=1/2 and t'=t+1:

m'=(1/2)m+(1/2)g; v'=(1/2)v+(1/2)(g*g);
mHat=m'/(1-(1/2)^t'); vHat=v'/(1-(1/2)^t');
delta=eta*(mHat/(sqrt(vHat)+E)); theta'=theta-delta.

The implementation must retain the helper's actual decay/product/addition, square, bias correction, root, denominator and delta associations, not algebraically fuse this notation. For t'=1,2,3, mathematical powers are 1/2,1/4,1/8 and corrections 1/2,3/4,7/8, all exactly representable dyadics. This sharply narrows the power premise; it does not establish arbitrary backend pow accuracy, nor eliminate exp/log/sqrt premises. The actual saved power results must agree with those expected dyadics under the declared operation contract.

**Omission counterexamples.** At helper level take one coordinate g=1, eta=1, t=n=1. With m=v=1 the next corrected moments are 4/3 and 4/3; with both reset to zero they are 2/3 and 2/3. The positive function f(x)=x/(sqrt(x)+E) is strictly increasing: writing x=u² gives derivative u(u+2E)/(u+E)²>0 for u>0. Thus the two exact-real deltas differ. Resetting only m changes the numerator; resetting only v changes the denominator. These demonstrate distinct necessary dependencies, without claiming they are actual default first-step moments. All are legal finite structural helper operands. Saved binary64 intermediates require their own rounding/backend evidence later.

Similarly, zero m/v with g=1 at t=n=1 versus t=n=2 gives corrected moments 2/3 versus 4/7 on the next step, so losing the Adam counter changes the correction. If a fixed-optimizer format reconstructs t from n instead, it must preserve n exactly; the current uniform format saves both. For SGD, completedUpdates chiefly determines remaining updates/progress, not its constant-rate parameter formula.

Even coarse rounding of moments is invalid for exact state restoration: m=1 and m=1+2^-52 may display identically. With beta=1/2 and g=0 their next moments are exactly 1/2 and 1/2+2^-53. Both are representable, distinct binary64 values. Immediate moment-state identity is lost even if a later parameter subtraction happens to round to the same theta. The same argument applies to v. Therefore preserve every moment bit, including inactive slots, rather than display precision or nonzero-only entries.

## 5. Iterator/RNG semantics and the resolved contract challenge

Let F(s)=(1664525*s+1013904223) mod 2^32. To generate an order, advance once and select [0,1] if the **new state's** high bit is zero, [1,0] otherwise. Initialization: epoch=0, cursor=0, generate the first order from the raw seed and save the resulting RNG. Cursor always addresses the next item of the prefetched order. After a successful update consumes cursor 1, eagerly generate another order, increment epoch and reset cursor=0, including at an epoch boundary reached by the final update. Otherwise advance cursor 0 to 1. Only order generation advances RNG. Publish the new iterator and optimizer together after successful arithmetic; a failed update must not partially consume data or RNG.

For an uninterrupted run, writing s_j=F^j(seed), after n updates:

`epoch=floor(n/2), cursor=n mod 2, rng=s_(epoch+1), order=H(rng)`.

Thus n=0,1 use the first prefetched order; n=2,3 use the second. These are independently checked **normal trajectory facts**. They are not decoder authenticity checks.

The public continuation meaning of `rng` must be “generator state used to produce the NEXT fresh order.” The saved current order is separately authoritative for the current epoch. This makes the owner's interventions coherent:

| Mode | Action AFTER lossless decode of the actual normal prefix |
| --- | --- |
| 0 | Preserve every field; genuine full restoration. |
| 1 | Replace m/v with fifteen positive zeros each; keep theta, counters, iterator and RNG. |
| 2 | Replace rng with the original raw seed; keep the current prefetched order, cursor, epoch and optimizer. |
| 3 | Replace cursor with 0; keep epoch, order, RNG and all optimizer fields. |

Apply the declared transformation to a detached state, then validate it with the same structural contract. No hidden decoder bypass and no synthetic reconstructed training history. The transformed state is a legal continuation input but an intentionally incorrect recovery of the original history. **Do not enforce either `completedUpdates=2*epoch+cursor` or `order=H(rng)` as a public structural guard.** In particular mode 2 may leave a different high-bit/order pairing, and mode 3 may break the optimizer/iterator count relation. No second state type or additional consumed-count field is needed to continue this finite experiment.

At every real order-generation event, retain actual source RNG, multiplication/addition or equivalent low-word arithmetic, next RNG, chosen high bit and resulting order. In the normal trajectory current order/RNG agree; after intervention the trace explicitly explains why they can differ until the next generation. This is the exact source association to verify, rather than an invented issuance/history brand. If the owner instead wants `rng` to *always* mean “state that generated the current order,” mode 2 cannot keep its present definition; it would need another future-RNG field or regenerate the current order. That alternative adds state or changes the experiment and is unnecessary.

**Manual LCG proof.** The multiplier is odd, hence invertible modulo 2^32: F is a bijection of all 2^32 states. Exactly 2^31 output states have each high bit, so the two choices have equal preimage counts over the complete uint32 state population. This is not a claim that successive choices are independent, or that one fixed seed gives a random sample. The PRNG is pedagogical, not cryptographic. No modulo-two low-bit shuffle is substituted.

For integer arithmetic, a=1664525 and c=1013904223 satisfy c<2^32 and a+1<2^21. Therefore a*s+c < (a+1)*2^32 <2^53 for every uint32 s; both the product and sum are exact representable integers before reduction. The existing imul/low32 implementation is another exact realization of the same recurrence. Preserve unsigned RNG values as numbers/float64 precision-zero records, not signed int32 tensors that silently reinterpret the high bit.

Useful hand-derived states (no program executed):

- Seed 0: s1=1,013,904,223. The next unreduced integer is 1,687,669,940,693,298 = 392,941 * 4,294,967,296 + **1,196,435,762**. Both s1 and s2 are below 2,147,483,648, hence both orders are [0,1].
- Seed 3: s1=1,664,525*3+1,013,904,223 = **1,018,897,798**. The next unreduced integer is 1,695,981,871,120,173 = 394,876 * 4,294,967,296 + **2,365,144,877**. The first high bit is 0, the second 1, so orders are [0,1], then [1,0].

**Default recommendation, not a requirement:** seed 3 with split 1 gives baseline sample sequence A,B,B; resetting only RNG to 3 after update 1 retains the pending B, then generates the first order again, giving A,B,A. This guarantees a different sample identity at the third update, not a blanket guarantee of different loss/parameters. Seed 0 is a valuable coincidence example: the same reset at split 1 changes generator state but the first two orders coincide, so the three selected samples and all training arithmetic can remain identical. Full state comparison still sees the RNG difference.

At split 2, RNG reset cannot affect the third update's selected sample because the next order is already prefetched. Cursor reset at split 2 is literally 0-to-0 and can leave the entire state unchanged. Under SGD, moments are already zero, so mode 1 has no effect. Eta=0 can preserve default weights/losses while Adam moments, counters and iterator still evolve. Always compare actual records; never force a divergence or label an unchanged intervention a failed experiment.

## 6. Recommended ten-slot lossless array record

Adopt the owner's final array-only inventory; no extra magic slot, optional extension map, checksum or general duplicate-key parser:

| Root slot | Meaning and fixed shape |
| --- | --- |
| 0 | Format version integer 1 |
| 1 | Known fixed-model identity string |
| 2 | Known data/tokenizer identity string |
| 3 | Known operation/dtype identity string |
| 4 | Config array [optimizer, etaWord, beta1Word, beta2Word, epsilonWord], length 5 |
| 5 / 6 / 7 | thetaWords / mWords / vWords, each length 15 |
| 8 | [tAdam, completedUpdates], length 2 |
| 9 | [rng, order0, order1, cursor, epoch], length 5 |

These identities remain owner-assigned compiled revisions, not invented accepted identifiers in this paper. Model identity binds the entire fixed encoder/embedding/vocabulary map while excluding the separately saved mutable theta. Data identity must explicitly bind both raw one-byte documents, their order/indices, corpus `abab`, tokenizer algorithm/tie revision, merges=0, EOS-off content tokenization plus one explicit EOS, positions reset to zero, class prefix, target/mask and batch-one policy. **Tokenizer identity is not omitted merely because its name is folded into dataIdentity.** Operation identity binds binary64, separate scalar rounding and associations, class/gradient reduction order, optimizer formulas, and the prefetch/high-bit RNG policy. Format version describes layout/meaning; changed numerical semantics require a changed operation identity even when the layout stays version 1. Reject unknown/stale revisions without defaults or silent migration.

All 45 state floats and four floating config values use one 16-character lowercase hexadecimal IEEE-754 binary64 word each: **49 words total**. Do not forget eta/betas/epsilon while claiming lossless float storage. Beta=1/2 has word `3fe0000000000000`; the epsilon word represents the actual binary64 constant E, not the exact real rational 1/100000000. No uncomputed epsilon hex literal is invented here.

Use explicitly big-endian byte order. At the eventual JS boundary, DataView writes float64 and reads the two signed int32 halves with that same endianness; converting each half to its unsigned 32-bit bit pattern and writing eight padded hex digits produces high-then-low, sixteen digits. Python struct's explicit big-endian double and two signed 32-bit formats represent the inverse mapping. This is a proposed mechanism, not executed code/imports. Signed half h represents unsigned bits h when h>=0, otherwise h+2^32; all half values are exact integers. Decode must reconstruct bits, never numerically cast a signed word to a double.

The bit pattern has 64 bits, and each hex digit represents four bits. Fixed length therefore preserves every bit, including leading zeros. With explicit common byte order, writing and reading the same eight bytes are inverse operations; restricting to finite patterns gives `decodeFloat(encodeFloat(x))` with identical bits for every allowed x. Do not promise original JSON whitespace is preserved; the writer can produce canonical compact text while the decoder accepts equivalent whitespace.

**Negative-zero witness:** +0 is `0000000000000000`; -0 is `8000000000000000`. The latter has signed high half -2147483648 and low half 0. Ordinary numeric JSON writes both as 0, and ordinary equality treats them equal; neither is adequate for a bit-losslessness claim. Word equality, or Object.is on finite JS numbers, distinguishes them. Nonnegative v admits -0 under the numerical v<0 guard; retain its bits rather than silently normalizing it. Reject every all-ones exponent pattern, including infinities and NaNs. Display rounding never feeds restoration or comparison.

## 7. Pure decode: strict structure without invented provenance

A pure decoder takes bounded checkpoint text plus explicit expected compiled context/config, returns detached validated state or a known input fault, and does no training, model forward, RNG draw, filesystem access or history lookup. Structural validation is allowed to accept a finite fabricated history; it must not describe that as authentic training origin or guarantee future finite arithmetic.

Necessary checks, in an owner-published deterministic order:

1. Actual bounded string; exactly one valid JSON value, no trailing material, comments, trailing commas or nonstandard NaN/Infinity constants. Choose and publish a small text bound sufficient for the fixed 49 words and identity strings. No coercion or fallback state.
2. Root array length 10; every nested slot has exactly its declared string/array/scalar type and fixed length. No objects at any depth, nulls, booleans as numbers, sparse arrays or extension slots. A direct object/array API, if exposed, also needs ordinary dense arrays and own data descriptors captured before values are read; accepting text only avoids that extra public surface.
3. Exact format version and expected model/data-tokenizer/operation identities. Check config inventory and recognized optimizer; decode all four config words, finite/domain-check them, and compare expected config by bits, including fixed beta/E constants and current experiment eta/optimizer. No stale checkpoint silently changes the UI configuration.
4. Exactly fifteen words in each state vector, each exactly sixteen lowercase hex digits. Decode all values and reject nonfinite results; theta/m finite, v>=0. No initial theta editor bounds. No dropped inactive entries or default missing moments.
5. Actual finite safe integer counters; within this three-update lesson 0<=completedUpdates<=3. Fixed Adam requires tAdam=completedUpdates; fixed SGD requires tAdam=0 and zero m/v; tAdam=0 requires zero m/v. Zero tests here are numerical and allow either zero sign, while serialization remains bit preserving. Counters need room for the requested suffix; do not use floating approximate counters or signed-int32 overflow.
6. Uint32 rng in [0,4294967295], order exactly the permutation [0,1] or [1,0], cursor exactly 0/1, epoch a nonnegative safe integer with room for the requested suffix's epoch increments. These are independent domains; do not infer cursor/epoch/order from completedUpdates or RNG. For remaining r updates, the required epoch headroom is exactly floor((cursor+r)/2), since each consumed pair triggers one eager prefetch. This gives a bounded, explicit room check without inventing a historical relation.

Array-only records eliminate the duplicate-key ambiguity: JSON objects, including ones with duplicate keys at any nesting, are rejected categorically. Thus parsing an object with last-key-wins behavior cannot turn it into an accepted checkpoint array. Do not add a custom general JSON parser. Python's permissive nonstandard constants must still be explicitly rejected; JS overflowed numeric tokens become nonfinite and must fail numeric guards. Integer slots have integer *value* semantics: a standards-valid spelling such as 1.0 or 1e0 may denote the same safe integer; the writer emits ordinary decimal integers. Python must exclude booleans and range-check huge integers before float conversion. There is no numerical signed-zero promise for abstract integer counters; signed zero for actual floating state lives in words.

Catch JSON syntax failure at the parse boundary and deliberate known schema/numerical faults at their stated boundary; unknown programming errors propagate. No blanket catch turns internal defects into apparent invalid user input. Do not add hidden issuance brands, private history maps, replay-to-authenticate, numerical tolerance checksums or a digest that is claimed to prove training. This design needs no digest. If one is later requested, specify whether it covers canonical decoded data or exact text bytes, include all revisions/config/state, and call it an integrity comparison only: anyone changing the file can recompute an unauthenticated digest.

## 8. Conditional identity proof and honest comparison

Let S include every continuation field and let C be the fixed context/configuration/operation contract. A transition selects the actual current sample, derives its readout/loss/gradient, updates every optimizer coordinate, and commits the next iterator/RNG state. Under the same deterministic backend and scalar operation order this is a function T_C(S), with a corresponding actual loss/update record R_C(S).

At split k, lossless encode/decode gives S_decoded=S_prefix bit for bit for all floats and exactly for all discrete fields. Mode 0 makes no transformation. Equal states select the same sample; equal actual fixed features and theta produce the same scalar operands, distributions, NLL and gradients; equal optimizer memory/counters produce equal updated memory/weights; identical iterator rules and RNG produce equal next state. Hence both next state and numerical record agree. Induction over 3-k transitions proves suffix and final continuation-state identity. Prefix equality with baseline follows from the same initialization/transition argument. If both paths encounter the same deterministic fault, report that fault; do not replace it with a success comparison.

This theorem assumes regenerated fixed Y is identical under the declared backend; lossless checkpoint words alone do not establish that premise. Do not promise TS/Python, CPU/GPU, compiler/libm/version, fused-versus-separate arithmetic, parallel reduction or nondeterministic backend bit identity. Cross-language references require separately stated arithmetic/library evidence rather than treating agreement as an independent proof.

Compare all actual saved theta/m/v words, counters, sample identities and iterator/RNG fields, and each paired pre-update loss/gradient/update record. Match corresponding update indices across branch-specific trace prefixes; branch labels legitimately differ. The future independent public-record check must still bind all required metadata, operands, aliases, tensors and state fields before comparing corresponding numerical records. A three-field private projection is not a whole-record verdict. Present per-field equality/difference, not one loss-only or checksum-only badge. A complete no-difference result in a bad mode is legitimate.

No final diagnostics are needed. The six genuine pre-update NLLs already demonstrate actual training work. Clearly label them as the loss **before their associated update**, not the loss of final theta after update three. Because samples change, successive selected-example NLLs are not a monotonic curve of one fixed evaluation objective.

## 9. Trace budget, curriculum completeness and handoff

The owner's baseline count is consistent with the inspected helper loops: finiteReadout at V=3 has 3V+3=12 frames; one-row readoutGradients has 1+1+15=17; optimizerUpdate has 1+15=16. One selection and one loss frame give 47 per actual update, six updates give 282. The previously source-recounted old-forward formula F(T,V)=T²+43T+3TV+4 gives F(1,3)=57, hence two old forwards=114. Together with the owner's two one-byte tokenizer premise of 34 frames, base evidence=148 and subtotal=430. The exact 17-per-tokenizer count is an owner/prior-count premise here, not an independently executed or fully rederived tokenizer count.

Encode fifteen grouped parameter frames and decode fifteen grouped frames. Each parameter frame can retain the actual theta/m/v values and all three signed high/low pairs; the checkpoint/word strings live in text evidence, consistent with numeric-only StepRecord fields. All 45 state scalars are encoded/decoded; grouping does not skip operations. Include the four config words too, grouped with actual config validation/encoding evidence. Subtotal 430+30=460 leaves **52** frame slots up to the platform ceiling 512, or 51 if the owner requires strictly fewer than 512. Setup, two explicit EOS records, initial state creation, all actual RNG events, four config conversions, checkpoint validation, optional single fault transformation, complete comparisons and finish must fit in those slots. There are at most four order-generation events across the two three-update paths. Do not call 460 a final source count or omit operations to meet it. Omit all optional final readout diagnostics; exact source inventory must be recounted after dispatch. A flattened 90-half vector would exceed the 64-axis limit; use separate [15,2] high/low tensors per state vector, or equivalent small named storage.

Minimum complete lesson: explain weights versus optimizer memory versus next-example state; show the actual stop/serialized words/decode/resume path; expose the loss's timing and one real update; compare full state and honest coincidence cases; distinguish losslessness, deterministic resumption and authenticity/backend limits. Five exercise topics can cover these same computations without another toy engine: checkpoint vocabulary, fifteen-plus-moment inventory, a shown high-bit/order or cursor calculation, the actual mode comparison, and a signed-zero/backend transfer question. This is a teaching outline, not authored exercises or UI implementation.

**Necessary contract changes / decisions for the owner:**

1. Adopt three total updates and split 1/2, five raw controls, fixed beta=1/2/E; six real updates and no final diagnostics are sufficient for the exact curriculum.
2. Remove both normal-history relations from public structural guards; preserve independently witnessed normal relations and exact per-generation source association. Define RNG as next-generation state. Decode first, then explicitly transform and structurally validate fault modes. The owner's appended resolution satisfies this challenge.
3. Adopt exactly the ten-slot array inventory above; bind tokenizer semantics in dataIdentity and dtype/operation/prefetch semantics in operationIdentity. Save all 49 float words, not just the 45 state words; preserve signed zero and finite derived weights.
4. Seed 3 is a better illustrative default for a split-1 RNG error; retain seed 0 as a precise partial-coincidence counterexample. This is an optional teaching default, not a new control or required divergence claim.
5. Publish final raw/schema/error/record inventories and actual frame count only after owner architecture/dispatch. The signed architecture must retain pure structural decode, complete evidence binding and same-backend conditional identity, without implying authentic origin or any runtime pass.

**SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED**, scoped only to this preparation paper and its manual/source reasoning. Runtime campaigns executed: **0**. No IV-53 application implementation, authored imports/tests/oracles, signed architecture, registry changes or Git integration by this author. Unknown runtime issues, final exact record/frame inventory, elementary-library premises and TS/Python parity remain unvalidated.

**NO-WRITE HANDOFF STOP.** Exclusive changed path: `documentation/parts/p13/C_FIRST_PREPARATION.md`. Zero nested delegation. No further writes or next-chapter implementation by this author; parent must close this slot before assigning the next four authors.
