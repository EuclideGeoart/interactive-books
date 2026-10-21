# Packet p11a independent mathematical assurance

Status: **SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED**, for the independent derivations below only. No A/B packet source was read before this first mathematical note. Authority: complete `documentation/dispatch/p11a.md`, master directive, both chapter-authoring contracts, dossier numerical contract, exact curriculum IV-44/45, and read-only p10 `tiny_authority.forward`, `Scalar`, `Interval`, and the existing p10 kernel. No program, import, test, numerical scratch, fixture generator or browser has been executed. No nested agents or Git mutations.

## Independent IV44 derivation, before A/B inspection

The compact class order is `[97,98,512,256,257]`, active prefix length `3+merges`. Public IDs are not offsets. The default prompt `ab` at zero merges gives `[97,98]`; appending the externally supplied ID97 gives `[97,98,97]`. Absolute positions are respectively `[0,1]` and `[0,1,2]`. Novel consumed input is one ID; uncached recomputation is three rows. Cache used and entries are both zero. No training objective or target is involved.

For feature layer normalization with epsilon one, write delta=(x0-x1)/2. The exact real normalized row is `(h,-h)` with `h=delta/sqrt(1+delta^2)`. This is an independent identity, not the actual floating operation order: the finite envelope must still propagate sum, mean, centered coordinates, squares, variance, epsilon, square root and division. Let alpha=1/sqrt(5). The three default LN1 rows are `(alpha,-alpha),(-alpha,alpha),(alpha,-alpha)`. Q/K/V and output projections are fixed identity matrices; V is unrotated.

For q_i=(h_i,-h_i), independently use `R_i^T R_j=R_(j-i)` to derive the exact real unscaled dot product `2*h_i*h_j*cos(j-i)`. Divide by sqrt(2), keeping the separate physical rotation products/sums and library allowances in the computed-graph envelope. Let g=2*alpha^2/sqrt(2)>0.

At position zero the only allowed key is zero, so attention is exactly `(1,0,0)` by the algorithmic mask contract. O0=(alpha,-alpha), R1_0=(1+alpha,-alpha). Put delta0=1/2+alpha and rho0=delta0/sqrt(1+delta0^2). LN2=(rho0,-rho0); the fixed FFN gives `(rho0,0)` and final Y0=(1+alpha+rho0,-alpha). Default U selects Y's two coordinates and zero for EOS, so the row-zero real winner is a97.

At position one the allowed scores are `(-g*cos(1),g)`. Define r=exp(g*(1+cos(1))) and d=(r-1)/(r+1). Their weights are `(1/(1+r),r/(1+r))`; O1=(-alpha*d,alpha*d). The sine/cosine series gives cos(1)>0, hence r>1,d>0. R1_1=(-alpha*d,1+alpha*d), delta1=1/2+alpha*d, rho1=delta1/sqrt(1+delta1^2). The fixed FFN gives `(0,rho1)`, so Y1=(-alpha*d,1+alpha*d+rho1). Default logits are exactly these two real coordinates followed by zero; b98 is strictly highest. This is the same causal row as IV43's default, without invoking IV43's loss or gradient wrapper.

At appended position two, scores in key order are `[g*cos(2),-g*cos(1),g]`. The stable maximum is g; terms in that order are `[exp(g*(cos(2)-1)),exp(-g*(1+cos(1))),1]`. Denominator S is their left-to-right sum, and p_j=term_j/S. The exact real mixture is `(a,-a)` where `a=alpha*(p0-p1+p2)=alpha*(1-2*p1)`. Since term1<1 and the own-key term is one, p1<1/2 and a>0. R1_2=(1+a,-a), delta2=1/2+a, rho2=delta2/sqrt(1+delta2^2); LN2=(rho2,-rho2), FFN=(rho2,0), Y2=(1+a+rho2,-a). Thus the independent real default new-row winner is a97. No decimal approximation or measured probability is asserted here. Finite winners must first be checked against each implementation's actual serialized logits; the independent real winner applies only if its propagated logit intervals separate.

For nextID512 the outer stopping policy creates logical ResultIDs `[97,98,512]` and decodes `ab`. It consumes zero novel model inputs and performs zero decode rows. There is no EOS embedding gather, decode distribution or decode tensor. All raw parameters, including inactive ones and the EOS embedding, must still be validated before this branch.

For text `ab`, merges2, learned rules are `(97,98)->256` and `(256,256)->257`. The prompt is `[256]`; append256 produces `[256,256]`, decoded bytes `abab`. Retokenizing those decoded characters would give `[257]`; retaining the observed ID stream is essential. Each E256 row is `(1/2,1/2)`, LN1 is exactly zero, all attention values zero, R1 and Y are exactly `(1/2,1/2)`. Active logits are `(1/2,1/2,0,0,0)` on both rows. A common change of E256 changes both prefix calls consistently; it is not a cache reuse claim.

## Exact prefix copies require separate finite arithmetic reasoning

For any prior row i<N, gathers and feature-local normalization use identical operands and order in the two calls. RoPE uses the same absolute i and the same library arguments. All allowed keys j<=i have the same Q/K values and identical score operations. Future raw scores may differ and extra raw score cells are created; they must not be required to stay unchanged as whole matrices. The allowed-key maximum and exponential arguments remain identical. The larger call appends forbidden exponential terms that are exact zero. The p06 denominator adds those zeros after the same allowed terms; adding a trailing zero preserves every finite nonzero binary64 value, and preserves numerical zero modulo signed zero. Therefore stored allowed probabilities are identical; forbidden probabilities are exactly zero.

The weighted-value contraction visits the same allowed products followed by finite-value times exact-zero products. Multiplication by zero and trailing additions of zero preserve numerical values modulo signed zero. Identity output projection, same-shape residual, second normalization, fixed FFN, residual and readout then repeat identical operands/order. Consequently Y, every active logit and P in each prior row are exact numeric copies within one implementation. This is stronger than a loose oracle tolerance, but does not assert bitwise identity across JavaScript and NumPy/library implementations. Tests must compare the actual saved operands with equality and recompute differences, never replace measured differences by a forced zero. Snapshot shape/trace/provenance metadata are allowed to differ.

## Independent IV45 direct distribution and discrete winner

Use the direct real partition Z=sum(exp(z_c)) for independent probability centers `P_c=exp(z_c)/Z` and `LSE=ln(Z)`. Separately propagate the actual stable graph: computed maximum, each subtraction, each exp, left-to-right running sums, ln, LSE addition and divisions. Raw bounds [-40,40] imply positive real P_c>=exp(-80)/5. A tolerance with a unit absolute floor would wrongly accept zero for a tiny positive P; use relative local uncertainty when separated from zero. The reusable helper may receive other finite logits and must reject nonfinite intermediates rather than clip to the raw UI bounds.

For default `(1,0,0)`, Z=e+2, P=(e/Z,1/Z,1/Z), LSE=ln(Z), greedy compact0/public97. Five zero logits yield P_c=1/5 and the first compact class. For V5 z2=z3=1, others zero, the winning exact tie is compact2/public512, not the smaller public ID256. Sorting/filtering in IV46 has a different declared public-ID tie rule.

Greedy selection uses strict `>` on the actual INPUT logits, retaining the first maximum, never probabilities. For binary64 `[0,MIN_VALUE,0]`, MIN_VALUE is the exact rational 2^-1074 and is strictly greater than zero. Thus the exact winner is compact1/public98 even though the exp/division path may store three identical probabilities. Independent Decimal at precision120 cannot preserve the tiny increment in exp(MIN_VALUE); it must not be used to decide this winner. Use exact Fraction-from-binary64 input ordering. Signed zeros tie numerically and keep compact0. Neural winners likewise resolve actual serialized logits first, with ideal winners asserted only when interval-separated.

## IV45 smooth probability derivative and future V3 budget

Only smooth P is differentiated, with V and class IDs fixed: `dP_i/dz_j=P_i*(indicator(i=j)-P_j)`. With all other logits held fixed, p=P_j is logistic. For i!=j, `P_i=C*(1-p)` with 0<=C<=1. The third derivative of logistic is `p*(1-p)*(1-6*p+6*p^2)`; p*(1-p)<=1/4 and |1-6*p+6*p^2|<=1 on [0,1]. Therefore every |d^3 P_i/dz_j^3|<=1/4. Central first difference has truncation at most h^2/24 for h=2^-12, with exactly constructed dyadic interior endpoints.

Let R_plus,R_minus be certified distances from returned Decimal centers to both exact-real and computed-graph values. The actual finite probability can differ from the exact-real probability by at most 2R; use diameters, not merely R as a claimed real-curve error. Include `(2R_plus+2R_minus)/(2h)`, an analytic derivative envelope/center allowance, Number conversion, subtraction and quotient roundoff, and an outward positive budget factor. Retain the four-ulp elementary-library and nearest-binary64 premises; no execution has established those premises. Never differentiate argmax, ties, IDs, V, tokenization, ReLU kinks or generation stopping.

## Stage and owner gates

Only these eleven D-owned paths may be written: `oracle/p11/{inference_authority,iv44_decimal,iv45_decimal}.py`, `fixtures/p11/{iv44,iv45}.json`, `tests/unit/p11/{a_support.ts,iv44.test.ts,iv45.test.ts}`, `tests/unit/platform/{p11a-python-parity.test.ts,p11a-softmax-gradient.test.ts}`, and this note. Previous Parts and shared code stay read only. No E2E ownership.

This initial note is the first owner report. An adopted A ordered state/helper/root/summary/step/tensor/text/provenance/count inventory is required before final serialization. Parent agent ID is not present in the assignment context, so no `send_input` destination is currently available; no app-thread substitute will be used. Request early staged ownership transfer before context compaction: stop all writes, deliver exact NO-WRITE handoff, then lead closes this contributor before a successor owns the files.

Full final A/B/C source and all ten actual corrective questions remain pending. Runtime V0–V6, imports, discovery, oracle/fixture evaluation, tests, typecheck, builds, CLI checks, server/browser/screenshots/a11y/offline/bench/training are all UNRUN under the hard hold. No runtime acceptance or freeze is claimed.

## Bounded stage 1 source implementation (before final inventory)

The initial independent note was written before reading new A/B sources. The owner then explicitly adopted its derivations as source expectations and confirmed that absence of a parent agent ID is acceptable. Only after that first note did D inspect the new `inference.ts`, `choice.ts`, both canonical helper sources, staged canonical wrappers and B's source notes. No final A schema has yet been relayed as adopted.

Authored mathematical sources:

- `oracle/p11/inference_authority.py`: absolute-file-relative read-only p10 independent loader; exact raw validation order; an independent direct-prompt boundary; Counter/ranked BPE prompt with EOS removed; two independent tiny forwards or EOS-only prefill; expansion from actual independently learned rules; direct Decimal distribution with the inherited finite-graph intervals; exact Fraction ordering of represented direct logits; smooth P Jacobian.
- `oracle/p11/iv44_decimal.py`: default/full-replacement JSON/`-` stdin mathematical CLI and explicit `--self-check`; default position-two relative-score derivation, EOS, fixed-token/retokenization transfer, exact real prefix-center identities, validation-order and direct-prompt regressions.
- `oracle/p11/iv45_decimal.py`: the same mathematical CLI surfaces; direct partition/default/uniform/compact-tie/Fraction MIN_VALUE/tiny-positive/Jacobian/ordered-fault declarations.

These CLIs CURRENTLY RETURN INTERNAL MATHEMATICS, NOT FINAL ORDERED CHAPTER RECORDS. `--math` is optional at this stage. Neither ordinary import, no-argument query, JSON query nor stdin query invokes a declared self-check. Only explicit `--self-check` invokes that wrapper's leaf check. Once final expectation adapters exist, D2 must explicitly decide/document the no-argument and `--math` surfaces and bind V5 accordingly; do not mistake this stage's mathematical JSON for the final `status/outputs/steps/tensors[/texts]` record.

The IV44 independent default loader currently reads read-only `fixtures/p10/iv43.json` and adds nextID97. It does not import production/canonical files or parse TypeScript. Once the new fixture is adopted, D2 may switch to its literal `defaultState`. No new fixture has been serialized at this point. The current math wrapper records internal `decode=None`/empty decode positions for stopped EOS; the FINAL PUBLIC record must instead follow the owner-adopted absence policy and must not emit fabricated Decode tensors.

`prompt_mathematics` enforces actual string type, then actual finite integer merges0..2, then six UTF16 units, strict surrogate/UTF8 bytes, alphabet, empty and two-token bound. The full 28-field wrapper still checks text type, all old numeric parameters, active nextID, then text semantics. Its use of the direct helper does not change that earlier raw priority.

### Direct-helper corrections and D2 regression obligations

The owner found and directed two new-helper corrections before A adoption; D does not own A/B code. B's source was reread after its prompt correction and now places its finite/integer merges0..2 guard before UTF16 and encoding. The A prompt source initially read had no outer merge guard; the A choice source initially read accepted array subclass/prototype overrides and had no prefix guard. These are actual source findings at those reads, not a claim about their eventual final versions. Final reinspection is required after A reports the corrections.

D's IV44 independent leaf check now declares merges3/4 INVALID_INPUT, NaN+surrogate NONFINITE, NaN+overlength NONFINITE, and nonstring+NaN INVALID_INPUT. D2 must put the same assertions against the actual TS and canonical direct helpers. Also test actual text length/strict Unicode/bytes/alphabet/empty/context order, including six-byte incompatible alphabet and never-cropped three-token prompts. Old IV39's inner mergeBound4/byteBound24 evidence remains honest and read only under the new outer2/6 boundary.

D2 must exercise both `directDistribution` array operands with an Array subclass overriding/getting `map`, an ordinary array with a hostile inherited prototype, own extra `map`, numeric accessor/hole, and the descriptor-before-entries mixed fault. Reject with no inherited method/getter or prefix coercion executed. The owner prefers `Object.getPrototypeOf(values)===Array.prototype` for the two ordinary dense-array operands. Reject empty and nonstring explicit prefixes before any trace ID is appended; omission/default is valid. B's source already has actual nonempty-string prefix validation. Prefix coercion objects should record zero coercion attempts. Canonical coverage must reject list/tuple/ndarray subclasses and object/bool/ragged array dtypes while accepting actual ordinary lists/tuples and one-dimensional int/float ndarrays as declared.

### Exact future canonical per-file self-check dependency graph

ALL INVOCATIONS BELOW ARE UNRUN and are source obligations for `tests/unit/platform/p11a-python-parity.test.ts`, not permission to execute under the hold. B's disclosed nine-file IV44 and two-file IV45 raw closures are source-reviewed declarations; D has not completed a full final raw-source/MDX closure review.

Declared canonical check nodes in the union of both raw closures:

| File | Declared check | Calls another file's declared check? |
| --- | --- | --- |
| `code/python/p11/iv44.py` | `source_self_check` | No |
| `code/python/p11/inference_reference.py` | `source_self_check` | No |
| `code/python/p11/iv45.py` | `source_self_check` | No |
| `code/python/p11/choice_reference.py` | `source_self_check` | No |
| `code/python/p10/tiny_reference.py` | `source_self_check` | No |
| `code/python/p09/iv39.py` | `source_self_check` | **Yes: its loaded `_bpe.source_self_check`** |
| `code/python/p09/bpe_reference.py` | `source_self_check` | No |

`p09/token_reference.py`, `p06/head_reference.py`, `p07/component_reference.py` and `p07/ffn_reference.py` declare no such check. The sole nested edge is IV39 -> BPE. Tiny's check does NOT invoke old BPE. D source-inspected the declaration/call locations with text search; runtime invocation graph remains unverified.

After human clearance, the V5 harness must load wrappers from absolute `__file__`-relative paths and profile function-call filenames. Import and normal default/JSON/stdin/helper queries must leave the check log empty. Then invoke, in order: IV44 helper's `_iv39.source_self_check` (records IV39 then nested BPE), its `_tiny.source_self_check`, IV44 helper's own check, IV44 wrapper's check, IV45 helper's check, IV45 wrapper's check. Require exactly those seven resolved per-FILE names once, in that order. There are six explicit calls and one nested BPE call. Do NOT explicitly call tiny's other BPE instance: the obligation is once per FILE, not once per loaded instance. All four new p11 checks must remain leaves even after final serialization is authored.

Additional future harness obligations: run only after clearance with `-E` and assertions enabled, malicious dependency filenames in a temporary cwd, unrelated/absent/None `sys.modules['component_reference']` restoration, actual component/FFN fault/tensor identity, both codec fault families caught by IV44, actual NumPy dtypes, detachment and raw default/full-replacement/stdin/malformed input surfaces. Bind exact names/default behavior to final B source; staged `compute_iv44`/`compute_iv45` bundles are not final `derive_iv44`/`derive_iv45` parity records.

### Independent check graph at this bounded stage

Both new oracle wrappers load adjacent `inference_authority.py`; that loads only absolute `oracle/p10/tiny_authority.py`. Mathematical prompt tokenization uses the old authority's local Counter, not its optional p09 record adapter. The four currently reached declared check FILES are the two new wrappers (`source_self_check`), new inference authority (`source_self_check`) and old p10 independent authority (`self_check`). All four are leaves. A future explicit harness can call each once and profile the exact four filenames; no implicit check is permitted during import or ordinary math queries. If D2 adopts the optional independent p09 full tokenizer-record adapter, expand this graph from the ACTUAL imported files and their declared nested edges before authoring its once-per-FILE invocation plan.

Every elementary-library allowance remains conditional on the inherited nearest-basic-operation/four-ulp-lib premise. Fixed identities and true singleton zeros need separate exact-source checks; interval tolerance does not prove exact copies. D2 must retain Decimal zero-spelling detection before Number conversion, no unit absolute floor for tiny positive P, actual-logit greedy predicates for both neural calls, exact recorded comparison operands/differences/maxima, and the previously derived h²/24 real-curve V3 budget with interval diameters and exact dyadic perturbations.

## Stage 2 — owner-adopted ordered records and literal fixtures

This section supersedes the earlier stage-1 statements that final A inventory, ordered adapters and fixtures were pending. The owner explicitly adopted the FIRST actual core inventory in `A_AUTHOR_NOTES.md` after reading all four actual cores and the corrected guards. D then read that inventory and the actual IV44/45 core wrappers before writing any final fixture or ordered expectation adapter. The exact prompts/UI/exercise inventory is a later owner adoption; D's full final review of those remains for D2.

The six changed source paths in this bounded stage are exactly:

1. `oracle/p11/inference_authority.py`
2. `oracle/p11/iv44_decimal.py`
3. `oracle/p11/iv45_decimal.py`
4. `fixtures/p11/iv44.json`
5. `fixtures/p11/iv45.json`
6. `documentation/parts/p11/D_MATH_REVIEW.md`

The five D-owned unit/platform files have NOT been authored in this stage. No ownership transfers until the lead closes this contributor and explicitly dispatches D2. No E2E source was written.

`expectation44` now projects the whole adopted ordered numeric record: setup, complete independent EOS-off tokenizer evidence, class map, every prefill/optional decode forward operand/output, append/stop, all comparison operands and exact finite-copy expectations, strict expansion/scalar reverse records, finish, all flat outputs, all phase tensors with literal inherited/scoped metadata, complete tokenizer texts and actual decoded text. Numeric step records deliberately contain only `id,inputs,outputs`; D2's projection of the actual result must strip human labels/equation/explanation for ordered numerical comparison and must separately review those strings for semantic honesty. No production/canonical math is imported. The old independent p10 forward and Scalar/Interval graph are reused; the forward-only numeric adapter portion is reused as source text, with no target/loss/gradient tail, and the old independent `_numeric_tensors` metadata adapter is reused read only. Fixed projections/copies still need the separate actual-record equality assertions.

`expectation45` now projects all adopted step/input/output/root/tensor/provenance order, including actual RawZ metadata, only V active probabilities and compact-row selection. Direct winner ordering uses exact Fractions of the represented input floats, so MIN_VALUE cannot disappear into a Decimal exp or rounded P tie. The independent p10 `distribution` uses direct exp(z)/partition centers and separately propagated stable finite-graph intervals, with no library-zero shortcut.

**Neural winner protocol for D2:** every winner predicate in IV44 is encoded as `{"winner":{"position":t,"kind":"row"|"id"|"probability","separated":c_or_minus1,"phase":"Prefill"|"Decode"}}`. Resolve it using that phase's ACTUAL `ClassIDs`, `Logits`, and `P` tensors, strict `>` over logits and first compact tie. Assert the independent ideal winner only if separated>=0. Apply this to root summaries, flattened step outputs, step operands/outputs and integer/probability tensor values. The phase is essential because both calls have position zero. IV45 direct winners are exact ordinary integer expectations, and `nextProbability` is the graph envelope for that exact input winner.

**Prefix comparison protocol for D2:** expected difference/running-max/tensor cells are literal numeric zero because the separately derived same-implementation finite proof establishes exact copies. This is a mathematical relational expectation, not fabricated observed data. V5 MUST independently assert actual PrefillY/Logits/P equal the actual saved prior Decode rows, that comparison inputs equal those saved operands, and that every difference, running max and summary is recomputed from them. Comparing only interval-enclosed operands and a reported zero is insufficient. Signed zeros are numerically equivalent. Do not compare future raw scores or whole unequal-shape phase metadata.

Manual counts were corrected before fixture serialization: default IV44 **318 steps / 146 tensors**, EOS **142 / 79**, global bound **390 / 165**; the extra four corpus-ID expansion steps are distinct from four scalar-decoding steps. Forward count is F(T,V)=T²+43T+3TV+4; each phase has57 tensors. IV45 has2V+5 steps, default11/max15, exactly12 tensors. These are adopted manual source counts, not executed observations. The literal fixtures include exact default/EOS counts, retained-ID transfer, ten-result-byte boundary, every active vocabulary size, constant/zero rows, subnormal bias, fractional nonidentity readout, invalid/mixed-priority inputs, direct ties/MIN_VALUE/negative-MIN_VALUE/signed zero/thin-positive tails, and dyadic smooth-case IDs. No long computed numeric payload was generated or pasted as an observed result.

### Final CLI behavior and no-argument runner guard

The owner inspected `scripts/run-oracles.mjs` and confirmed it invokes `python -E script` with no command extras. It remained read only. Both new wrappers now handle NO ARGUMENTS or explicit `--self-check` by invoking their own declared leaf assertion function ONCE and printing respectively `IV44 independent assertions complete` / `IV45 independent assertions complete`. Those assertion modes sit OUTSIDE JSON query fault handling, so an unexpected Fault/ValueError/AssertionError cannot be converted into an exit-zero unavailable JSON record and falsely satisfy the runner. The full-record/fixture assertions are part of that leaf function. None was executed.

One complete JSON argument or `-` stdin returns the full ordered independent expectation with no implicit self-check. Optional `--math` returns the internal mathematical bundle (and by itself uses mathematical defaults). Import and all normal queries call no check. New IV44 defaults now come from the own literal `fixtures/p11/iv44.json`, not the older IV43 fixture. D2 must author explicit no-arg completion/fault-propagation, JSON/stdin equivalence, malformed/full-replacement and profiling regressions against these actual surfaces. A manifest extra argument cannot supply missing coverage.

### Updated independent dependency/check graph after full-record binding

The earlier four-file stage-1 graph now expands for IV44 full-record queries. Actual source closure is new IV44 wrapper -> adjacent inference authority -> absolute old p10 independent tiny authority; the full tokenizer-record adapter additionally loads absolute `oracle/p09/utf8_authority.py`, `bpe_authority.py`, `iv39_integer.py` with temporary bare-name registration/restoration. IV45 imports only new wrapper/authority/old p10; the optional tokenizer adapter is not called in IV45. No canonical or TS source supplies arithmetic, and no module was imported now.

New IV44/IV45 wrapper `source_self_check`, new inference authority `source_self_check`, and old p10 `self_check` remain leaf declarations. Existing independent IV39 `self_check` calls the BPE authority's `self_check` (aliased `math_self_check`) AND `boundary_self_check`; both are distinct declared functions in the SAME BPE FILE and neither calls another check. Old independent UTF8 `self_check` is a separate leaf. Therefore a future independent harness should record resolved **(file,function)** pairs, invoke the two new wrapper checks, new authority check, old p10 check, old independent IV39 check, and old UTF8 check explicitly once each, and let the IV39 check reach the two BPE functions once each. Do not separately call those two BPE declarations again. There are six explicit roots and two existing nested function calls; the BPE FILE appears twice for its two distinct functions, deliberately. This independent function-level graph is separate from the canonical seven-FILE graph above, whose single BPE declaration is reached only once via canonical IV39. Restore absent/None/unrelated bare bindings exactly in future loader tests. No imported/queried code should trigger any of these declarations implicitly.

### Actual source corrections and remaining final review

D reread the corrected TS prompt and choice guard lines after the owner requests. The TS prompt now checks string type, finite/integer merges0..2, then text semantics. The TS direct choice now requires ordinary Array.prototype, rejects indexed accessors/holes/extras, checks both descriptor sets before entries, and validates an actual nonempty string prefix. The canonical prompt guard was also reread after its correction. These source findings are closed in implementation text; their actual hostile-container/order/prefix regressions remain required in D2's test SOURCE and remain UNRUN.

The owner has adopted the actual ten Lab questions, but D has not independently read/reviewed them. D2 must read both actual Labs, views, controls, final canonical sources, both MDX chapters/raw source closure, and shared integration source read only, then independently check all prompts/options/zero-based answers/live branches. Owner-reported targets to VERIFY, not blindly accept: IV44 IDs `prefill-meaning`, `live-novel-versus-work`, `live-position-and-score-cells`, `external-choice-and-causality`, `fixed-token-boundary-transfer`, answers[0,2,1,0,1]; IV45 IDs `logit-probability-greedy`, `live-active-storage-shapes`, `live-stable-normalization`, `live-logit-tie-rule`, `minimum-positive-logit-transfer`, answers[1,2,0,2,1]. Verify actual selectors IV44 phase/position/key/class and IV45 class, live EOS/non-EOS/tied/unique branches, grade clearing on raw/reset/trace, preserved grades for independent view selection, and valid-shape clamping. Those are source obligations, not verified browser behavior.

## STAGED NO-WRITE HANDOFF — D TO OWNER / FRESH D2

**IMPLEMENTATION COMPLETE — UNVALIDATED — OWNER VALIDATION REQUIRED**, for the bounded three-authority/two-fixture/one-note stage ONLY. **SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED.** The chapter source gate is not complete; owner baseline remains43/66 until the full source gate is closed.

D is stopping writes before context compaction. Lead must close this contributor before assigning its ownership to fresh D2. D2 must author/finish ONLY the five D-owned unit/platform sources (`tests/unit/p11/a_support.ts`, `iv44.test.ts`, `iv45.test.ts`; `tests/unit/platform/p11a-python-parity.test.ts`, `p11a-softmax-gradient.test.ts`) plus any explicitly transferred bounded repairs to these six files, and perform the full independent final A/B/C/ten-exercise/shared-source review. No tests were preauthored in this stage. No browser/E2E ownership. Exact V3 proof, self-check graphs, CLI surfaces and comparison protocols are above; implementation assertions, type availability, interval-domain availability, library premises and parity all remain unverified.

All runtime checks are **UNRUN**: imports/modules/tests/discovery/Python/oracle/numerical scratch/fixture generation/TS/typecheck/build/install/server/browser/Playwright/screenshots/a11y/offline/bench/profile/training. Only source/manual math/text editing and cheap Git reads were used. Zero nested agents, zero spawn/resume/delegation/app-thread messages, zero Git mutations, no old-source writes, no release/push/merge/deploy. The temporary text-assembly fragment is not part of the source handoff. Shared registration, architecture, independent integration review, ledger, Git and later execution stay with the lead.

**NO-WRITE: D has stopped all source writes. Owner may close this contributor and transfer the exact staged scope.**

## D2 final assurance-source completion and independent source review

**SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED.**

**IMPLEMENTATION COMPLETE — UNVALIDATED — OWNER VALIDATION REQUIRED.**

The lead closed D1 before transferring the same eleven-path D ownership to this fresh D2. This section supersedes the earlier statements that the five assurance sources and final A/B/C/ten-question review were pending. D2 authored the five remaining sources and this note only; the three inherited authorities and two literal fixtures needed no source repair after the final comparison. No production, canonical, teaching, shared, E, F, previous-Part or old-book file was written. No Git mutation or delegation occurred.

Exact D2 changed paths:

- `tests/unit/p11/a_support.ts`
- `tests/unit/p11/iv44.test.ts`
- `tests/unit/p11/iv45.test.ts`
- `tests/unit/platform/p11a-python-parity.test.ts`
- `tests/unit/platform/p11a-softmax-gradient.test.ts`
- `documentation/parts/p11/D_MATH_REVIEW.md`

### Actual source inventory and assurance bindings

Read the entire dispatch, governing master/authoring/numerical contracts, exact curriculum entries, complete current D derivation, all three authorities/two fixtures, all ten final A files, all five final B files and all three final C files. Read the existing tiny forward/independent arithmetic/serializer and relevant tokenizer/trace/renderer source, the final owner oracle manifest, and the F audit read only. The independent mathematical derivation was already established before A/B inspection in D1; D2 bound expectations to the final owner-adopted records without importing or evaluating them.

Manual literal-source inventory: IV44 has **13 valid cases,25 bad patches,7 direct-prompt bad cases**; IV45 has **15 valid cases,11 bad patches**. Combined: **28 valid/36 bad patches**, plus the seven direct-prompt cases. These are authored JSON entries, not discovered or executed tests. V3 selects the three literal smooth-case IDs. No test discovery count or measured numerical payload is asserted.

`a_support.ts` compares full ordered numeric projections, preserving exact root/key order and every step input/output key, full tensor dtype/axes/precision/provenance/value order, text evidence and flattened aliases. Human step records separately require the complete six keys and nonempty label/equation/explanation; prose wording is reviewed semantically and is not required to be byte-identical across languages. Decimal zero-radius spelling is inspected before Number conversion and uses exact equality, including signed-zero equivalence. Positive underflowed radii remain on the non-singleton path; tiny positive centers use relative local bounds, with no unit absolute floor. Negative declarations require exact-zero expectations to reject MIN_VALUE and tiny-positive expectations to reject zero.

Neural winner predicates read their explicit Prefill/Decode phase, actual position's saved Logits/P and ClassIDs. Strict greater-than with first compact tie binds every actual winner, step/tensor/summary probability copy and root/flattened value. Independent ideal winners are required only when the propagated intervals separate them. The exact Fraction-based direct IV45 winner remains an ordinary independent integer expectation, including MIN_VALUE, negative MIN_VALUE and compact EOS512-before256 ties. No probability argmax or Decimal exp tie supplies that discrete authority.

For both actual implementations, `schema` checks every prior Y/Logits/P coordinate against the corresponding saved source tensors, comparison operands, computed absolute differences, family-wide running maxima, difference tensors and summary. Exact projection/reshape/permutation/identity-WO/FFN copies, third hidden zeros, masked zeros and LN identity-affine outputs have separate equality guards. Literal constant/zero Y/logit anchors and exact uniform probabilities apply to TS and canonical records, not only envelopes. Inactive dependency checks compare the dependent fields within each implementation while retaining edited raw metadata.

### F follow-up findings addressed in D source

**F-P11-2:** the direct prompt regression now selects inherited `setup.inputs.requestedMerges===2` and explicitly requires `setup.outputs.mergeBound===4`; the helper's inner `byteBound===24` is also retained. No old tokenizer field was invented or changed. This closes the selector mismatch in source.

**F-P11-3:** `distributionAliases` now binds, in each neural phase, every readout logit to Logits, every actual class maximum to the selected actual input logit and Max, every exp input/output to saved Z/Shifted/Terms, every normalization operand/running sum/Denominator/LogS/LSE, and every probability operand/output to stored P. It also binds direct RawZ's active prefix to Z, the choice maximum/exp/normalize/probability records, winner tensors, selected P and all direct summaries/finish operands. No transcendental function is reevaluated in these copy checks. Existing flat-output, phase-winner and prefix equality guards remain.

The deferred negative regression clones each actual TS/canonical record, perturbs a nonwinning P tensor copy by one relative binary64 epsilon and first requires the SAME independent envelope comparison. Schema must then reject the broken saved-copy identity. IV44 specifically chooses last Decode row/class1 at `promptTokens*classCount+1` (default index7); it does not touch an earlier prefix row or the selected winner's P. IV45 uses class1/index1. Thus the neural regression isolates the newly added probability-step/tensor alias guard rather than merely retesting prefix copies. No tolerance was widened.

**F-P11-1:** all five formerly missing D sources now exist. The F audit is independently owned and D does not self-close its overall assurance/integration gate; the lead's fresh F2 review of the actual final five sources remains required. No chapter registration or increase from the owner's43-chapter baseline is claimed here.

### Deferred V5 and explicit CLI/check graphs

All 28 valid and36 bad-patch records are bound to TS/canonical/independent results. Additional source declarations cover every raw field's missing/type/descriptor/domain cases, exact own/null-prototype TS state, hostile getters/prototypes/maps/subclasses and prefix coercion with no effects, mixed numeric-before-Unicode/EOS precedence, direct outer merge limits, both codec-fault families, real int32/float64 NumPy arrays and accepted numeric dtypes, rejected bool/object/ragged/subclass arrays, immutable TS snapshots and detached Python data. Absolute file loaders are exercised against malicious cwd module names, and absent/None/unrelated component and independent-tokenizer bindings must restore exactly.

Canonical profiling declares exactly **seven resolved FILE checks**, reached by **six explicit calls plus the one existing IV39 -> BPE call**, in B2's published order. There is no explicit duplicate BPE call. Normal imports/default/full-JSON/stdin/helper queries must leave the check log empty.

Independent profiling instead declares **seven files/eight (resolved filename,function-name) checks**: new IV44, new IV45, new authority; old tiny; old independent IV39; old BPE self_check AND boundary_self_check; old UTF8 self_check. Six explicit roots call the new three, tiny, IV39 and UTF8. IV39 alone supplies the two nested BPE functions. The old tiny check runs through the existing `precision` decorator to supply its intended private Decimal context. No-argument and explicit --self-check wrapper modes are separately profiled as one leaf invocation each. Import and normal full-record/JSON/stdin/--math queries, including default --math, call no declared check.

The existing owner runner still supplies `-E` and no extra arguments; both inherited new oracle wrappers run their leaf assertions outside JSON fault handling in that mode. Deferred negative child-process declarations inject Fault, ValueError and AssertionError into each wrapper's assertion function in both no-argument and explicit modes; nonzero exit/no JSON success is required. CLI sources also compare complete replacement argument/stdin records, canonical defaults, independent math queries and malformed/partial/container inputs. All child-process declarations use -E with assertions required, and none was launched now.

### V3 source proof and limits

The new V3 source checks every active probability partial for both actual TS and canonical implementations at the three literal dyadic interior states, with exact +/-h endpoints and h=2^-12. It uses the earlier independent smooth Jacobian, h²/24 truncation, **2R endpoint diameters**, **2R analytic allowance**, Decimal/Number conversion allowances, subtraction/quotient roundoff and outward positive-budget inflation. Inactive-score checks use each implementation's own baseline. Argmax, IDs, class count, ties and stopping are never differentiated. Nearest basic operations, gradual underflow, no reassociation/FMA and the inherited four-ulp library premises remain conditional and UNVERIFIED. No library zero-radius shortcut was introduced.

### Final independent A/B/C and actual ten-question review

Read both complete actual Labs, every prompt/three options/correct answer/full feedback, and all live branches. Findings:

| Chapter | Actual ID | Zero-based answer | Independent source conclusion |
| --- | --- | --- | --- |
|44|prefill-meaning|0|Every original prompt ID enters fixed-parameter prefill; training/cache alternatives are false.|
|44|live-novel-versus-work|2|Non-EOS counts1,N,N+1; EOS0,N,0. Logical growth does not imply an EOS neural input. Both option/feedback branches are honest.|
|44|live-position-and-score-cells|1|Non-EOS positions0..N-1 then0..N, cellsN²/(N+1)²; EOS only prefill with absent DecodePositions. Both branches match actual records.|
|44|external-choice-and-causality|0|External nextID remains separate from actual prefill prediction; non-EOS comparisons bind actual operands and EOS invents no comparison/prediction. All future raw metadata equality is correctly rejected.|
|44|fixed-token-boundary-transfer|1|Retain[256,256] ->abab. Fresh[257] is a different tokenization, never substituted.|
|45|logit-probability-greedy|1|Actual score, stable active distribution, strict-input-logit decision; no sample/training/printed-digit feedback.|
|45|live-active-storage-shapes|2|RawZ[5],ClassIDs/Z/P[V], no public-ID-sized allocation or inactive P padding.|
|45|live-stable-normalization|0|Reads saved winning exponentiation and running terms, term/S and max+logS; independent inspector does not choose the exercise operands.|
|45|live-logit-tie-rule|2|Both actual unique/tied prompt and feedback branches agree with computed-logit compact tie selection, including EOS512 before256.|
|45|minimum-positive-logit-transfer|1|Positive represented MIN_VALUE beats exact zeros despite equal stored thirds; no clipping/EOS conversion.|

Confirmed answer vectors44[0,2,1,0,1],45[1,2,0,2,1]. Unit sources bind these IDs/answers/live evidence without substituting a new question inventory. Both chapters teach definitions/shapes, complete real default/intermediate derivations, transfer/limits/recap and the actual five questions. IV44's full appended-position2 derivation, fixed-token transfer and EOS absence match the actual code. IV45's direct partition/compact tie/thin-positive/MIN_VALUE/finite-translation caveats match the actual helper. Maintained raw Python panels have the actual nine-file IV44/two-file IV45 closure; final underscore spellings `_tokenizer_rules`/`_compare_prefix` and the canonical derives are aligned. No new production/canonical/teaching mismatch was found in this bounded independent source review.

The actual selectors are44 phase/position/key/class and45 class. Views only index saved records, clamp to actual shapes and conditionally omit absent Decode. Shared renderer inspection confirms independent view changes preserve grades; raw edits/reset/trace clear grades. Invalid drafts suppress successful projections. Reset restores inputs/trace/grades while independent view preferences can persist if mounted. No browser behavior is asserted.

### Read-only E source review and remaining owner gate

Read all four final E-owned sources, including both complete specs and the source handoff. Their **14 literal scenario declarations (seven per chapter)** bind the actual selectors, complete DOM evidence, native labels/scroll regions, grade lifecycle/clamps, EOS absence, fixed-token transfer, raw Unicode/parameter precedence, exact MIN_VALUE, actual ten exercises and nine/two raw Python panels. No new selector/record binding defect was identified in this bounded read-only review. These are DOM/model consistency declarations, not independent numerical authority or browser evidence. No E or F file was edited.

Manual record expectations remain IV44 default318 steps/146 tensors, EOS142/79, bound390/165; IV45 2V+5 steps (11/15 atV3/V5),12 tensors. These are source derivations, not measured counts. The lead still owns fresh F2 assurance review, independent integration/registration, ledger, Git and all later execution. IV08/25 remain SOURCE-PROTECTED, NOT RUNTIME-FROZEN.

**ALL execution checks UNRUN:** authored imports/modules/discovery; Python/NumPy/oracles/self-check/CLI/parity/numerical scratch/fixture generation; unit/V0–V6/finite differences; TS/typecheck/build/install/server; browser/Playwright/screenshots/a11y/offline/visual; benchmark/profile/training. No pass, timing, runtime validation, freeze or release-readiness claim. Only source reads/manual math/text editing and permitted read-only inspection were used. Zero nested agents/spawn/resume/delegation/app-thread messages/Git mutations; no release/push/merge/deploy. A concrete parent ID was not available, so send_input was not routed; the lead receives this note/final response without an app-thread workaround.

**FINAL NO-WRITE HANDOFF — D2 stops writes now.** All five remaining assurance sources and the final independent review are authored. Lead may close D2 and route fresh F2 review using these exact files. D2 does not self-renew ownership or resume writing after closure/compaction.
