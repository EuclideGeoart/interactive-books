# IV55 F final independent mathematical/source review

2026-10-22. Basis: the FULL signed `documentation/dispatch/p14a.md`, full A_SPEC_PROPOSAL, A_OWNER_DERIVATION, corrected complete 201-line Ptolemy A_FIRST_PREPARATION, the owner adoption in A_OWNER_INTEGRATION and the local ADR, and the actual finished sources. Curriculum checked directly at `documentation/dossier/CURRICULUM_PLAN.json:970–981`: IV-55, **Pretraining, Fine-Tuning and Transfer**, prerequisite IV-52, actual tiny adaptation, memorization distinction and held-out evaluation. Baseline supplied by owner: whole XIII `3bd6bcd202d24bc6fe3d708eed469162b0d6c482`, branch `feature/book-iv-implementation`; F executed no Git command.

What this change does: IV55 prepares a four-weight, two-output regression readout from zero, then compares adaptation from its actual prepared state with adaptation from fresh zeros. A constructed dictionary fits the four training pairs and reuses saved unadapted predictions on four held-out misses.

**SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED.** F saved substantive independent manual mathematics and direct producer observations in this report before completing closure review. This final review inspects the completed canonical and independent bindings; it does not repeat the early Copernicus review's historical pending-FIRST disposition. No numerical source was changed. All executable checks remain **UNRUN**.

## Findings and disposition

**No new must-fix or should-fix defect found in the reviewed numerical implementation, complete canonical public projection, or independent whole-record/V3 binding.** The physical dictionary indices and gradient-row-versus-product counts are correct in the actual finished sources. No owner source repair is requested by this review.

This is a bounded mathematical/source disposition, not a runtime acceptance, chapter-count increase, protected-reference freeze, or permission to start IV56 application work before the owner's IV55 source checkpoint. The owner retains integration and gate authority.

## Independent manual mathematics

Let phi=(max(0,x),max(0,-x))^T, W:[2,2], target A phi, and E=W-A. TRAIN feature rows are (0,1),(0,1/2),(1/2,0),(1,0). Their outer products sum to diag(5/4,5/4), giving H_train=5I/16 after division by four. VALID magnitudes 3/4 and 1/4 on each ray give H_valid=5I/32. Therefore

- L_train=5||E||_F^2/32: the mean of FOUR sample losses, each the SUM of two output half-squares.
- G=E H_train=5E/16 in row-major coordinate order 00,01,10,11.
- L_valid=L_train/2 in real arithmetic for either homogeneous matrix target and any fixed W. This grid changes only magnitudes along the same two rays; it does not test a new direction, nonlinear rule or population.

The producer performs all four products/two row sums per sample, then errors, squares, halves and sample sums, then independent ordered four-sample reductions (`src/parts/p14/model/transfer.ts:87–118,122–174`). It never substitutes the Gram formula or a literal half-copy. Gradients use only TRAIN errors, with an actual error-feature product and addition for every coordinate/row, starting from +0 and dividing by four (`transfer.ts:141–154`). The final gradients are diagnostics, without another transition (`src/parts/p14/model/iv55.ts:69–89`).

For PRE, A=I and etaPre=1/2 give residual multiplier q=27/32 and W_s=(1-q^s)I. Direct recurrence yields p1=5/32; p2=(160+135)/1024=295/1024; p3=(9440+3645)/32768=13085/32768. PRE train losses are 5q^(2s)/16: at stages 0,1,2 these are 5/16, 3645/16384, 2657205/16777216. The wrapper actually starts at four positive zeros, evaluates stages 0..P, and copies its final evaluated W into prepared ADAPT (`iv55.ts:59–101`). These fractions are not producer trajectory inputs.

For prepared ADAPT let d=1-p_P. Then E=[[-d,-1/2],[1/2,-d]], G=[[-5d/16,-5/32],[5/32,-5d/16]], and L_train=5d^2/16+5/64. At default P=2, d=729/1024 and G00=G11=-3645/16384. For G00, the negative-x rows produce actual -0,-0; the positive-x terms are -729/4096 and -729/1024. Ordered accumulation from +0 ends at -3645/4096, then /4 gives -3645/16384. Thus rational zero equality alone cannot certify its saved operands and aliases.

One full fine step at eta=1/2 gives W=[[13085/32768,5/64],[-5/64,13085/32768]] at P=2. Since every residual is multiplied by q, train loss is (3967925/16777216)(729/1024)=2892617325/17179869184. Fresh fine1 gives [[5/32,5/64],[-5/64,5/32]], train loss (25/64)(729/1024)=18225/65536. Diagonal prepared fine1 leaves the cross residual contribution 5/64 unchanged, yielding train loss 3279279725/17179869184. The full-versus-diagonal difference is (5/64)(1-729/1024)=1475/65536. Their selected exact held-out means are half. These agree with the actual hand fixture (`fixtures/p14/iv55.json:6–25`) and independent contractions, without using a calculator or executing either producer.

## OLD WORD, simultaneous updates and lookup provenance

The TS SGD boundary captures all four old coordinates, all mathematical/effective gradients and the mask before computing. For every coordinate it computes delta=eta*effective and proposed=old-delta; a disabled commit selects OLD, not proposed or a new zero. It publishes the completed four-entry next state only after the proposal loop (`transfer.ts:177–199`). Canonical `_sgd` separately builds every proposal before the conditional committed list (`code/python/p14/transfer_reference.py:214–247`); the independent ledger does the same (`oracle/p14/transfer_authority.py:168–193`).

Concrete sign case: frozen old=-0, mathematical=+1, effective=+0, enabled=0, eta=-0 gives delta=-0 and proposed=+0, but committed=-0. Frozen old=-3/4 similarly remains -3/4 despite a nonzero mathematical gradient. This distinguishes the required old-word copy from committing a proposal or resetting weights. TS `Object.is` and canonical packed-word comparison also reject disabled effective=-0 when +0 is required. Eta=-0 itself is retained. Eta +/-0 does not suppress requested loops, evaluations or proposal arithmetic.

The dictionary stores actual [x,target0,target1] rows, shape [4,3]. Hits must index flat positions 3*match+1 and 3*match+2; misses must index the SAME sample's final-PRE saved prediction at 2*sample and 2*sample+1. These are the actual source operations (`transfer.ts:207–245`; `transfer_reference.py:250–278`; `transfer_authority.py:196–229,766–803`), and matchedDictionary inputs exist only for hits. TS and canonical scan all four keys without early exit; the independent mechanism computes all comparisons before first-match selection and reconstructs the public scan's ordered match history. The first match wins for duplicate keys.

Copied train targets subtract from themselves, producing actual zero loss. On a held-out magnitude t the unadapted prepared prediction has sample loss t^2(d^2+1/4)/2. Averaging the four misses gives 5d^2/32+5/128, or 3967925/33554432 at P=2. It is independent of U and eta because the fallback is saved PRE, not final ADAPT. There are 32 comparisons, eight pair selections, four hits/four misses and 12 extra numeric dictionary slots plus four retained prepared weights. No new neural forward, gradient or SGD batch is claimed.

## Actual record order and manual count reconciliation

The TS root is exactly status,outputs,steps,tensors,texts; known faults have status,code,reason. Steps retain six ordered fields; tensors seven. The first four summaries are fineTunedValidationLoss,freshValidationLoss,memorizerValidationLoss,trainableAdaptParameters. The wrapper then appends each step-output alias once in actual step/key order (`iv55.ts:123–144`). Canonical projection reproduces this order from its retained scalar evidence (`code/python/p14/iv55.py:386–622`), and independent expectation projects its own ledger (`transfer_authority.py:606–944`).

I recounted the actual groups independently. One evaluation has 8 forwards+8 losses+2 means+4 gradients+1 mask=23 frames, ten tensors and 48+56+10+36+4=154 output aliases. Stats adds one frame/one tensor/four aliases per state. One transition adds five frames/one tensor/16 aliases. Memorizer contributes 27 frames/eight tensors/206 aliases. Setup/data/three cohort initializations/memorizer/finish together contribute 40 fixed frames and 354 fixed aliases.

For K=P+2U and S=K+3:

| Quantity | Manual formula | Default K=4 | Maximum K=9 |
|---|---|---:|---:|
| Frames | 24S+5K+40=112+29K | 228 | 373 |
| Tensors | 11S+K+19=52+12K | 100 | 160 |
| Step-output aliases | 158S+16K+354=828+174K | 1524 | 2394 |
| All outputs | 76 summaries+aliases=904+174K | 1600 | 2470 |
| Text keys | 35 | 35 | 35 |

Thus the actual maximum is below 512 frames. Every fixed tensor and stage-dependent tensor has axes <=64 and cells <=4096; no global tensor-count cap is invented. Neural work is 8S forwards, 32S forward products, 16S row sums, S gradient batches, 4S training-row contributions and 16S coordinate-by-row gradient products. There are K optimizer batches, 4K proposal records and 4P+2UM enabled commits for M=4 or 2. Three final gradient batches are diagnostic. Loss arithmetic covers 8(S+1) samples, including the separate memorizer; dictionary losses do not become neural forwards. These are analytical source counts, not measured execution results (`iv55.ts:72–114`; fixture line35).

## Trust boundaries, precedence and signed WORD/VALUE binding

Raw TS input requires an ordinary/null-prototype record, exactly the four own named data descriptors, captures all descriptors before numeric consumption, then checks ALL four finite actual numbers before ANY policy domain. Thus an accessor on eta beats an earlier NaN without invoking the accessor; with structurally valid input, preUpdates=4 and eta=NaN yields NONFINITE before the preUpdates domain failure. Domain order is P,U,scope,eta; eta still validates at U=0 (`transfer.ts:19–57`). Unknown reflection errors propagate through the public catch, which handles only NumericalFault (`iv55.ts:142–144`).

Helper array shapes/descriptors are captured before number consumption. Evaluate checks weights/data/task/mask numerics before task/mask policies. SGD checks all numeric inputs before mask/eta domains and effective-word coherence. There is no private provenance brand or observer authentication. Arbitrary structurally valid finite ambient weights/data remain allowed; numerical coherence is caller-owned. Factory trace guards finite values, unique IDs and 512 frames; trusted observer exceptions propagate (`transfer.ts:30–66,122–126,177–186,202–205`).

Canonical raw validation excludes Python bools and checks all finite types before policy domains, including arbitrarily large integer domains before float conversion (`transfer_reference.py:27–57`). Independent own55 raw validation has the same order and exact expected public reasons (`transfer_authority.py:47–63,869–892`). JS-only prototypes/accessors/reflection traps are correctly left to actual TS test sources rather than pretended JSON transport.

The generic comparator checks ordered fields/arrays recursively. Expected Python floats prescribe signed binary64 WORD roles; expected ints prescribe abstract VALUE roles and exclude bool (`oracle/p13/generalization_authority.py:149–165`). Actual zero or integer-valued floating quantities do not change roles just because of their numeric value. Data, weights, predictions, losses, gradients, constants/divisors, initial accumulators, partials, copied sources, eta, deltas/proposals/commits are WORD roles. Raw P/U/scope, counts/indices/selectors are VALUE roles under the recorded owner clarification. Int32 Mask/AdaptMask/Matches use precision0; other tensors use float64/precision8 with explicit mixed VALUE positions: Update column3, Stats positions2/3, Comparisons columns2/3/4, Selections columns0..4. Source-value columns remain WORD, even at zero.

## Complete central and endpoint binding BEFORE V3 zero

The actual parent packet builder copies central W/G/mask and the actual central Data[8,7], uses THAT data for both evaluateTransfer endpoints, and separately obtains a fresh transferData v3Data trace (`tests/unit/p14/iv55-gradient.ts:6–15`). It retains exact packet-key order, endpoint weights, FULL eight-field evaluation returns, all ten tensors, and fresh 23-frame endpoint traces. A packet derived from the canonical central record still obtains its actual endpoint evaluations from the TS helper; this is correctly a TS endpoint binding against either independently verified central producer.

The independent verifier first binds the ENTIRE actual central root before even packet schema inspection (`transfer_authority.py:947–974`). It then enforces PRIOR scope, extracts already verified central tensors, converts true floating central copies to binary64 before comparison, binds actual packet W/data/G and mask identity, and binds the separate actual feature trace (`:975–994`). This conversion prevents central JSON integer 0 from turning a floating copy into a VALUE comparison that could accept packet -0.

Both endpoint objects must have exactly weights,evaluation,steps, with the actual +/-h perturbation and full helper return/metadata/prose/operands/ordered trace bound against independent RN evaluation using the same central data/task/mask (`:995–1006`). Only then does it independently compute and WORD-bind plus.trainHalfMSE-minus.trainHalfMSE, 2.0*h and their quotient. Exact distinctness, the real quadratic identity and the separate central-versus-gradient WORD condition precede the zero-budget report (`:1007–1024`). A damaged central root plus null packet therefore fails central verification first; endpoint scalar agreement alone cannot obtain a verdict.

My manual scoped proof uses eta=+1/2, PRE stages0..P and prepared/fresh ADAPT stages0..min(1,U), enabled coordinates only, h=2^-12:

1. PRE old state s lies on 2^(-5s). First prepared ADAPT uses old n=max(5P,1), fresh uses n=1: TRAIN adaptation targets include quarters. Error products/sums then fit on 2^(-n-1), gradient products on 2^(-n-2), four-term gradient numerator <2^(n+5), /4 and eta=1/2 give delta grid 2^(-n-5). OLD subtraction numerator <2^(n+6), at most 21 bits for n<=15. Hence the actual selected update primitives are exact. Fresh fine1 is on 2^-6, NOT 2^-5.
2. Prepared fine1 has grid exponent max(5P+5,6)<=20. Max selected |W| is p4=1-531441/1048576=517135/1048576<1/2. Endpoint addition/subtraction uses h=256*2^-20; both endpoints are distinct, exact, and bounded by 517391/1048576<1/2.
3. All central/endpoint W*phi and error values lie on 2^-22; |error|<2 gives numerator <2^23. Squares have numerator <2^46 on 2^-44; halves lie on 2^-45; two-half sums have numerator <2^47; each ordered four-sample partial and mean numerator is <2^49, with mean on 2^-47. All operations fit below 53 significant bits.
4. Gradient diagnostics, including fine1, have product grid 2^-24, product numerator <2^25 and four-term numerator <2^27. Endpoint objective difference numerator is <2^50 on 2^-47; dividing by positive 2h=2^-11 only rescales its exponent. No overflow/subnormal or fitted tolerance is needed in this scope.
5. L(W+tE_i)=L(W)+tG_i+(5/32)t^2, so the two exact endpoint means differ by 2hG_i. PRE off-diagonal mathematical gradients accumulate to +0; their symmetric endpoint means have identical positive words, subtraction +0 and division by positive 2h gives +0. Inactive endpoint products may still be -0 and remain separately WORD-bound.

This proves scoped numeric truncation/rounding/residual zero conditionally on the now-inspected complete bindings, without asserting an executed V3 pass. Arbitrary eta and ADAPT stages>=2 receive full primitive RN binding, without widened zero budgets. Later transitions do not mutate saved earlier states in any of the three implementations. `scoped_state` enforces these exclusions (`transfer_authority.py:268–280`).

## Canonical two-file and independent three-file closures; CLI/check boundaries

Canonical project closure is exactly `code/python/p14/iv55.py` plus adjacent `transfer_reference.py`, loaded relative to __file__ (`iv55.py:8–25`). NumPy supplies array storage; Python floats execute the scalar products/sums/losses/gradients in the adopted order, without BLAS reduction (`transfer_reference.py:98–196,290–319`). Canonical public projection retains actual numerical evidence rather than reparsing TS or importing the authority.

Canonical noargs uses a copy of DEFAULT_IV55; one JSON argument is a FULL replacement; '-' reads stdin. Duplicate keys/non-JSON constants reject, literal -0 survives, valid overflowing exponent values reach numeric validation. Known query faults print JSON/exit0; usage count returns2. The ValueError parse catch surrounds strict_json alone; unknown semantic/resource errors and explicit --self-check failures escape (`iv55.py:625–669,898–899`). Its aggregate explicitly calls eight terminal checks (`:237–248`), never during import/ordinary queries; nested sentinel helpers are not extra terminal declarations. Actual unknown-semantic and parser-resource escape source exists at `:810–895`.

Independent project closure is exactly `oracle/p14/iv55_exact.py`, adjacent `transfer_authority.py`, and read-only `oracle/p13/generalization_authority.py` (`iv55_exact.py:17–20`; `transfer_authority.py:8–22`). Generic source imports only fractions/math/struct and has no implicit check entry point. Only generic SignedGraph/RN/binary64/word/bit_exact/faults/check_primitives are reused; no old54 data, mechanisms, raw/public binding or hand-fixture check is called. A hand JSON fixture is separate data, not a fourth executable source or a generated answer record.

Independent --verify requires exactly {state,record}, --gradient exactly {state,record,packet}. Both argument and stdin query paths call zero checks; known declared faults emit verification-failed/exit1, usage exits2, success exits0. Noargs/--self-check deliberately dispatches the explicit aggregate OUTSIDE the query catch. Its built-in JSON parse boundary additionally classifies parse-depth failures; this differs from canonical parser-resource policy and does not enclose semantic verification. Unknown semantic ValueError/RuntimeError/TypeError/AssertionError still propagate (`iv55_exact.py:24–99,110–188`).

The independent explicit graph has eight declaring-function entries: own CLI source_self_check; generic check_primitives; own55 check_raw_guards; check_mechanisms and its check_lookup_sources; check_prior_scope; check_public_schema; own CLI check_cli_contract. Actual-producer mutation hooks require supplied inputs and are separate from imports, ordinary queries and the aggregate (`iv55_exact.py:56–66,269–333`). They verify the actual record/packet before attacks; independent projection is used only for role selection, not as a replacement successful producer fixture.

## Actual test-source coverage and limits

Read the actual fixture and all five numerical/helper/boundary/gradient source files under tests/unit/p14 plus `tests/unit/platform/p14a-python-parity.test.ts`, including its newly saved closure/check-graph and unknown-boundary blocks through original line201 (now line203 after the owner follow-up). This was text inspection only. Existing shared test helpers were read, never imported or changed.

- Hand/loop/ambient/frozen-word sources cover actual PRE/fine/fresh arithmetic, simultaneous proposals, nonzero/-0 freezing, overflow, raw shape/finite/domain precedence, eta +/-0 and diagnostic accounting (`transfer-helpers.test.ts:7–78`; `iv55.test.ts:8–62`; `iv55-boundaries.test.ts:6–28`).
- Each actual TS and canonical root receives an independent complete verdict before metadata/parity comparison (`p14a-python-parity.test.ts:12–26`). Negative-zero-preserving structuredClone/transport is actually used; the older lossy JSON clone and integer-only comparator are not used by this lane (`tests/unit/p13/float_support.ts:1–14`). Actual +0 initializer and -0 gradient-product mutations target real expected words (`p14a-python-parity.test.ts:28–35`).
- Actual V3 source checks endpoint distinctness and obtains the whole-central/full-endpoint authority verdict BEFORE its numeric zero assertion (`iv55-gradient.test.ts:10–17`). Parity mutations cover full endpoint returns/traces/tensors, central copies, invalid scope and central-root-first precedence; parameterized hooks receive actual producers/TS endpoints (`p14a-python-parity.test.ts:39–59`).
- Closure/query/self-check/error-boundary source checks inspect actual declaring functions and project files, including the generic-only edge and separation of parameterized hooks (`p14a-python-parity.test.ts:74–203`). These are authored future checks; F ran neither profiling nor any assertion.

Coverage limit: the explicit actual-TS V3 matrix uses U=3, with the parity packet at default U=1; exhaustive U=0..3 scope iteration is in the independent mechanism check. This review does not claim an executed exhaustive actual-packet campaign over every U. Full actual-root source coverage does include every P/U/scope. I found no distinct U=0/2 producer or packet branch defect requiring an additional source fix.

Compilation, runtime/parity/CLI/self-check/mutation results, UI rendering, accessibility, offline behavior, performance, and full chapter pedagogy were not checked by execution. No test pass, syntax/type pass, full-project integrity result or new chapter acceptance is implied. IV08/25 remain source-protected, not runtime-frozen; Books I–III, old kernels and shared sources were not written.

## Owner follow-up: actual updated acceptance sources reread

After the initial final save, the owner explicitly reported three text-only acceptance-source changes. F directly reread the changed actual blocks; this addendum supersedes their earlier coverage descriptions. The disposition remains no new numerical/source defect and ALL execution UNRUN.

1. **Exact central-first rejection precedence.** `oracle/p14/iv55_exact.py:306–323` now damages the supplied ACTUAL central `steps[0].label`, pairs it with a null packet, and requires exactly `record.steps[0].label: literal differs.`. The paired valid-central/null-packet case requires exactly `V3 ordered packet fields differ.`. The parent platform source matches both exact reasons (`tests/unit/platform/p14a-python-parity.test.ts:44–45`). Manual trace through ordered `bit_exact` reaches the changed step label only after preceding central fields agree; only a valid whole root reaches the packet-shape check. These paired diagnostics specifically distinguish full central binding from packet-schema failure, rather than merely observing that both calls reject. The mutation hook continues to receive the actual caller record; no independent generated success record is substituted.

2. **Full-scope arbitrary-rate RN binding.** `p14a-python-parity.test.ts:24` adds actual TS AND canonical whole-root verification at P=3,U=3,scope=0,eta=.1. Through `actuals` each producer independently receives complete ordered public/RN verification before cross-language metadata comparison. The rate is the binary64 representation of decimal 0.1, not an exact real 1/10 input. Later ADAPT states remain outside the zero-budget V3 claim; this case exercises full-coordinate primitive rounding evidence, including the cross coordinates that diagonal scope freezes.

3. **Coherent duplicate-key TS helper case.** `tests/unit/p14/transfer-helpers.test.ts:39–49` copies the ENTIRE training row0 into row1, preserving feature/target coherence. For both samples, keys0 and1 match; the scan retains index0 through key3 and exposes all eight interleaved comparison/match outputs. Expected matches are [0,0,2,3,-1,-1,-1,-1], and both selected dictionary targets use physical flat offsets1/2 with sourceSample0. This is the actual ambient-helper duplicate policy, without incorrectly applying the fixed-grid Gram identity to the modified data.

These source additions close the specifically reported acceptance-evidence gaps at text-review level. They change neither the producer mathematics nor the declared two-file canonical/three-file independent closure, prior V3 scope, or runtime hold. No additional repair is requested by F.

## Owner follow-up: shared exercise instruction copy

The owner reported closure of G P3 through one copy-only shared TextLessonLab paragraph, with raw draft, mathematics, state and quiz behavior unchanged. F read the actual paragraph at `src/parts/p09/TextLessonLab.tsx:94`: fixed questions use stated inputs, live questions use the current calculation, raw edits/reset/trace selection clear answers, and local inspection preserves answers. The actual IV55 browser-question scenario asserts the new instruction at `tests/e2e/p14/iv55.spec.ts:194–196`; this was a text read, not browser or assertion execution.

This is owner-authorized shared integration context. F made no shared edit and did not expand into a shared-state or whole-browser audit. The owner's reported single-occurrence search and unchanged-state scope are recorded as owner evidence, not an independently executed behavioral result. This copy update introduces no mathematical finding in F's bounded review and changes none of its deferred-validation status.

## Bounded owned handoff

Only changed path (absolute):

`/media/mario-geometry/WD_SN7100_NVMe/coding-projects/interactive-books-worktrees/book-iv-development/Interactive-Neural-Networks-Transformers-LLMs-Book/documentation/parts/p14/A_F_FINAL_REVIEW.md`

No source repairs or shared changes requested. Owner integrates this review locally and owns the IV55 source checkpoint. All checks **UNRUN**. Runtime/heavy execution=0; nested delegation/resuming/spawning/app-thread messaging=0; Git commands=0; Git mutations=0.

**IMPLEMENTATION COMPLETE — UNVALIDATED — OWNER VALIDATION REQUIRED** applies only to this bounded review document. **SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED. NO-WRITE HANDOFF STOP.**
