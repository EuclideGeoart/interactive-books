# IV55 E independent static numerical review

2026-10-22. Exclusive owned deliverable: this file only. Basis: signed `documentation/dispatch/p14a.md`, complete `A_SPEC_PROPOSAL.md`, `A_OWNER_DERIVATION.md`, and corrected 201-line `A_FIRST_PREPARATION.md`; actual `src/parts/p14/model/{transfer,iv55}.ts` and the two parent unit-test sources. This is an early substantive checkpoint, not chapter acceptance, downstream inventory adoption, canonical/authority approval, or a teaching/UI gate.

## Early concrete source findings

The two owner-known corrections are already present in the inspected source; neither is a new unresolved finding. In `transfer.ts:227–236`, dictionary selection uses physical flat target indices `3*match+1` and `+2`, while saved prepared predictions use `2*sample` and `+1`. Selection inputs contain available source operands; computed sourceKind/sourceSample/indices/source values/predictions are step outputs and therefore acquire root aliases. In `iv55.ts:58,75,108`, gradientRowContributions counts four training rows per evaluated batch and gradientProducts separately counts sixteen coordinate-by-row multiplications. Minimal source fix for either historical issue: none remains in these inspected lines. No new numerical defect has been established at this checkpoint.

Independent re-derivation from the authored feature rows: each training feature column has squared sum `1+1/4=5/4`; divide by four to obtain H_train=5I/16. Held-out column squared sum `9/16+1/16=5/8` gives H_val=5I/32. Thus for either matrix target A and E=W-A, L_train=5||E||_F^2/32, L_val=5||E||_F^2/64, and every coordinate G_oi=5(W_oi-A_oi)/16. The actual source sums both output half-losses before averaging FOUR samples (`transfer.ts:87–119`) and contracts four training error-feature products for EACH of four coordinates (`141–154`). There is no extra /2 or /8 and no validation-gradient contribution.

PRE eta=1/2 gives residual contraction 27/32. From positive zero: p1=5/32; p2=(160+135)/1024=295/1024; p3=(9440+3645)/32768=13085/32768. The two ADAPT cross gradients at a diagonal prepared state are -5/32 and +5/32, producing +5/64 and -5/64 after one full eta=1/2 step. This follows the target rule and sample derivatives, rather than taking test literals as authority.

Manual source recount, after the two corrections above: let K=P+2U and S=K+3. Each evaluation emits 23 frames (8 forward, 8 sample losses, 2 means, 4 gradients, 1 mask); its wrapper adds 1 stats frame. Each transition emits 5 frames. Data emits 8; memorizer emits 27 (dictionary1+scans8+selections8+losses10); setup/finish2 and cohort initializations3 complete the total. Therefore frames=112+29K. Evaluation tensors10+stats1, transition tensor1, data/mask2, cohort initial3+trajectory6, memorizer8 give tensors=52+12K. The final detailed handoff below will reconcile summary/alias counts and tests against the same source.

Runtime/heavy execution=0; nested delegation/resuming/spawning/app-thread messaging=0; Git mutations=0. No authored module was imported or executed; all test sources are UNRUN. SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED.

## Completed bounded review: finding and disposition

No new numerical implementation defect was found in the inspected source. Both historical owner findings remain CLOSED, including the actual Selections tensor provenance and computed eight-output selector record; the later owner update confirms their closure. Do not redispatch those fixes.

One new, documentation-only count correction: `documentation/parts/p14/A_OWNER_INTEGRATION.md:5` calls TransferEvaluation “ninefields”, whereas the signed ordered signature and actual `transfer.ts:174` return EIGHT fields: weights, predictions, trainHalfMSE, validationHalfMSE, mathematicalGradient, effectiveGradient, mask, tensors. Minimal owner fix: change “ninefields” to “eightfields” in that integration sentence. Do not add a ninth API field. This is an adoption-note typo, not a mathematical/helper/API defect; this reviewer did not edit the owner file.

## Data, loss and all four derivatives

The exact curriculum record is `documentation/dossier/CURRICULUM_PLAN.json:970–979`: IV-55, title/slug and IV-52 prerequisite, actual tiny pretrained-by-us adaptation, held-out/memorization distinction. `transferData` constructs the signed eight x rows and seven fields directly (`transfer.ts:69–85`). The four TRAIN target pairs are (1/2,1), (1/4,1/2), (1/2,-1/4), (1,-1/2). All eight negations, sixteen max selections, sixteen PRE copies, sixteen half-scalings and sixteen ADAPT additions occur once; there is no Gram shortcut or supplied pretrained weight table.

For each output, d[(prediction-target)^2/2]/d prediction=error. Since prediction_o=W_o0*phiPlus+W_o1*phiMinus, the four TRAIN derivatives are respectively sum(error0*phiPlus)/4, sum(error0*phiMinus)/4, sum(error1*phiPlus)/4, sum(error1*phiMinus)/4. `evaluateTransfer` performs exactly these four coordinate-major contractions from separate +0 accumulators and preserves every row error/feature/product/oldSum/sum in GradientRows. Losses use all eight rows; gradients use only rows0..3. All four forward products and two output sums are explicitly retained for every sample (`129–137`).

At default prepared stage0, d=729/1024. The two diagonal G values are -5d/16=-3645/16384; G01=-5/32 and G10=+5/32. In G00's actual row order, the first two contributions are -0, then -729/4096 and -729/1024. Starting from +0, the first -0 addition produces +0; the nonzero terms sum to -3645/4096 before /4. The individual -0 products must still be word-bound. The same scalar primitive schedule supplies the diagnostics at the final stage; no extra optimizer call follows them.

For default prepared ADAPT, d^2=531441/1048576 and d^2+1/4=793585/1048576. Consequently initial train loss is 3967925/16777216, held-out 3967925/33554432. PRE stage1 train loss is 5*(27/32)^2/16=3645/16384; stage2 is 5*531441/(16*1048576)=2657205/16777216. These values were re-derived from features and the update recurrence, not canonical source answers.

One full fine step leaves diagonal residual -19683/32768 and cross residuals -27/64,+27/64. Since 19683^2=387420489 and 729*262144=191102976, train loss is 5*(387420489+191102976)/17179869184=2892617325/17179869184. Diagonal-only freezes the old cross weights, giving 5*(387420489+268435456)/17179869184=3279279725/17179869184. Fresh full fine1 has train loss (5/16)*(729/1024+729/4096)=18225/65536; fresh diagonal gives (5/16)*(729/1024+1/4)=4925/16384. Each corresponding exact-real held-out mean is half. The later arbitrary-eta path still computes both datasets independently, not by halving a stored mean.

## Guard, trust, freezing and cohort review

- `transfer.ts:19–57`: raw state requires a plain/null-prototype record with exactly the four named own DATA descriptors. All descriptors are collected before descriptor values are consumed; all four numeric-finite checks precede any integer/range/choice domain check. Nonnumeric/nonfinite is NONFINITE; structural defects and finite domain defects are INVALID_INPUT. Eta is validated even for updates0, and snapshot preserves eta=-0. No coercion/default filling exists.
- `transfer.ts:30–46,122–126,177–186,202–205`: helper arrays must be dense ordinary arrays of exact length, without extra/symbol keys, holes or accessors. Wrong length is SHAPE_MISMATCH; exotic/index-descriptor defects are INVALID_INPUT. Prefix validation comes first. Array descriptor capture/shape checks precede numeric consumption; all numeric arguments precede task/mask/eta policy domains. SGD validates mask, eta, then Object.is equality of every supplied effective entry with enabled?mathematical:+0. Ambient weights/gradients and structurally finite data are not constrained to raw-control bounds or authenticated origins; caller coherence is a precondition.
- `transfer.ts:59–66`: the observer is structural and trusted. The factory checks finite operands, unique/nonempty IDs and its 512-frame cap, then snapshots each six-field step. Helpers validate their own prefix/data and call add; there is no private issuance/registry guard. `iv55.ts:142–144` catches only NumericalFault; unknown reflection/program errors propagate. No generic catch manufactures a defined record.
- `transfer.ts:177–199`: each of four coordinates performs delta=eta*effective and proposed=old-delta using the unchanged old arrays. Enabled entries commit proposed; disabled entries copy OLD WORD, including nonzero and -0. All proposals are computed before the new array is returned. In particular a frozen old -0 may have proposed +0 but must retain committed -0. Positive or negative zero eta does not skip requested proposals/evaluations.
- `iv55.ts:60–102`: PRE has P+1 real evaluations and P transitions at fixed .5/full mask. Prepared ADAPT copies final PRE W; fresh ADAPT copies four positive zeros. Both ADAPT cohorts evaluate U+1 states with exactly U transitions and the same objective/mask/eta. P0 genuinely yields identical starts; U0 retains both initial ADAPT evaluations. Each of the three cohorts has one diagnostic-only endpoint. Saved first/final evaluations are detached snapshots, and later steps rebind arrays rather than mutate earlier states.
- `platform/trace.ts:3–18` and `platform/numerics.ts:30–43` were read only: actual returned snapshots detach/freeze nested arrays/objects without changing number words; actual tensors copy values, validate shapes/finite values, and use seven ordered fields. No shared-source edit was needed. Python bool/huge-integer semantics remain canonical/authority lane obligations, not claimed reviewed by this TS-only pass.

## Lookup counterexample and held-out limit

`transfer.ts:202–247` copies four x keys and eight ADAPT target scalars. Every sample scans ALL four keys, retaining first match or -1; no early break or neural call is hidden. Matching prediction words copy dictionary target words; misses copy this same sample's saved final-PRE prediction words. The wrapper passes `pre.final.predictions`, not adapted/fresh predictions. Actual errors/squares/halves/sample sums and two ordered means are computed again for the selected outputs.

For each fixed TRAIN key the copied nonzero target pair subtracts itself, giving +0 error/loss by the actual operations. On a held-out magnitude t, the two squared residuals sum to t^2*(d^2+1/4), so sample half-loss is t^2*(d^2+1/4)/2. Two magnitudes3/4 and two1/4 yield held-out mean [2*(9/32)+2*(1/32)]*(d^2+1/4)/4=5*(d^2+1/4)/32, the unadapted prepared ADAPT held-out mean. This is a finite lookup counterexample with 12 extra numeric slots and four already retained W entries, not a trained network, measured memory saving or population theorem.

The exact-real network identity L_val=L_train/2 follows from H_val=H_train/2 for ANY fixed W and either homogeneous matrix target. The dictionary is not one fixed homogeneous W, so its training zero does not force validation zero. Both grids stay on the SAME two feature rays and only change magnitude. `iv55.ts:14–29` explicitly discloses fixed hidden features, scalar regression versus IV52 cross-entropy, authored data, no universal transfer benefit and no cognition/safety/alignment result. This review does not certify final teaching/UI completeness.

## Independent complete count reconciliation

All counts here are manual algebra from actual source, not executed output or provisional paper estimates. Put P=preUpdates, U=updates, K=P+2U, S=K+3; 0<=K<=9. Let t be 4 for full ADAPT scope and 2 for diagonal scope.

| Actual work | Derived count |
| --- | --- |
| PRE / prepared ADAPT / fresh ADAPT stages | P+1 / U+1 / U+1 |
| Network sample forwards / forward products / row sums | 8S / 32S / 16S |
| Gradient batches / coordinate contractions / contributing TRAIN rows / coordinate-row products | S / 4S / 4S / 16S |
| Optimizer batches / TRAIN rows used for updates / stored-coordinate proposal records | K / 4K / 4K |
| Enabled coordinate commits / final diagnostic batches | 4P+2Ut / 3 |
| All loss samples, including dictionary | 8(S+1) |
| Component errors / squares / half-divisions, each | 16(S+1) |
| Two-output sample sums / ordered dataset accumulator additions, each | 8(S+1) |
| Dataset mean divisions | 2(S+1) |
| Dictionary comparisons / pair selections / fixed-data matches / misses | 32 / 8 / 4 / 4 |
| Extra dictionary numeric slots / retained prepared W entries | 12 / 4 |
| Additional dictionary neural forwards / gradient batches / optimizer batches | 0 / 0 / 0 |

The 39 work keys at `iv55.ts:104–115` agree with this inventory and the once-only data preparation above. No frozen-coordinate mathematical work or final diagnostic work is dropped; no lookup comparison is miscounted as a neural forward. There is no claim of elapsed seconds, bytes or hardware performance.

Frame recount: each evaluation contributes 23 (8 forward+8 loss+2 means+4 gradients+1 mask), stats adds1, each update adds5. Constant frames are setup1+data8+cohort initials3+memorizer27+finish1=40. Thus total 40+24S+5K=112+29K. Tensor recount: each stage has evaluation10+stats1; updates add K; data/mask2+cohort initials3+six trajectory tensors+memorizer8=19 constant tensors. Thus 19+11S+K=52+12K.

Summary count: first four keys4+raw4+fixed constants6+PRE losses2+initial losses4+final train losses3+three W vectors12+work39+frames/tensorCount2=76. `iv55.ts:136–139` adds every step output exactly once in step/key order and rejects collisions. Alias counts:

| Step family | Output aliases |
| --- | --- |
| setup | 7 |
| eight data preparations | 72 |
| three cohort initializations | 24 |
| each saved stage: forward48+loss56+means10+gradients36+mask4+stats4 | 158S |
| each update: coordinates12+commit4 | 16K |
| dictionary12+scans64+selections64+losses56+means10 | 206 |
| finish: six losses+39 work keys | 45 |

Hence aliases=354+158S+16K=828+174K and total root outputs=76+aliases=904+174K. Actual texts has 35 entries (`iv55.ts:14–48`), not 35 prose strings: several entries are ordered string arrays. Defined root order is status,outputs,steps,tensors,texts; unavailable is status,code,reason. Step order remains id,label,equation,explanation,inputs,outputs; tensor order id,shape,axes,dtype,values,provenance,precision. Masks/matches are int32 precision0; other tensors are float64 precision8, with mixed selector/index positions explicitly identified in texts/provenance.

| Controls | K / S | Frames | Tensors | Summary keys | Aliases | Total output keys | Text entries |
| --- | --- | --- | --- | --- | --- | --- | --- |
| P0,U0 | 0 / 3 | 112 | 52 | 76 | 828 | 904 | 35 |
| Default P2,U1 | 4 / 7 | 228 | 100 | 76 | 1524 | 1600 | 35 |
| Maximum P3,U3 | 9 / 12 | 373 | 160 | 76 | 2394 | 2470 | 35 |

Maximum frame count373 is below512. Largest individual tensor has 160 cells (Comparisons:[8,4,5]); largest axis is9 (Loss/Selection fields). All axes remain <=64 and all individual tensors <=4096 cells. There is no tensor-count cap. Counts do not establish a runtime result or replace A's complete ordered FIRST inventory and owner adoption.

## Corrected PRIOR V3 proof and actual packet source

I read `tests/unit/p14/iv55-gradient.ts` (16 lines), `iv55-gradient.test.ts` (19 lines), and the narrow `A_OWNER_INTEGRATION.md` update after the owner's scope extension. Builder lines8–9 copy the actual central W4, G4, mask4 and Data56 values into separate arrays/8x7 rows. Numeric Number copies of actual numeric entries retain -0. The packet selects the copied central coordinate gradient; it does not substitute an analytic gradient or an endpoint gradient.

Builder lines10–15 retain a separate actual transferData trace under v3Data, while BOTH endpoints evaluate the copied central data using fresh observers/prefixes v3Plus/v3Minus and the same task/mask. Plus/minus each retain actual perturbed W, the ENTIRE eight-field evaluateTransfer return (including every tensor), and full endpoint steps. Only one copied coordinate is perturbed by +/-2^-12. Difference, denominator=2h and central are actual scalar operations. Ordered packet fields exactly match the signed fourteen-key contract: cohort,stage,coordinate,h,weights,data,dataSteps,plus,minus,difference,denominator,central,gradient; each endpoint has weights,evaluation,steps. The separate data trace must be bound to central data by the future authority; it is evidence, not an authenticity token.

Test lines10–16 use eta=+.5, P0..3, both scopes, all PRE stages, and only ADAPT stages0/1, with PRE full coordinates and ADAPT enabled coordinates. U=3 intentionally leaves later real states present while checking their saved initial/first-step states; it does not claim a direct exhaustive V3 sweep for every U. Distinctness/exact h displacement checks precede the --gradient authority call; the numeric central==gradient zero comparison follows the verified-gradient report. The CLI must still verify the whole central public root and all packet/endpoint copy/word/metadata/arithmetic evidence before issuing that report. This review covers producer packet/test source, not the yet-pending authority binder. The exact comparator uses numeric equality; signed-word equivalence remains the authority's separate obligation.

Independent proof reconciliation with the actual primitive schedule: PRE old stage s may use lattice n=5s. First prepared ADAPT must use n=max(5P,1); fresh must use n=1, because its TRAIN targets include quarters. Train errors then lie on 2^(-n-1); error-feature products on 2^(-n-2); four-term sum,/4,*.5 and old-minus-delta yield next lattice 2^(-n-5). Consequently first ADAPT grid is 2^(-max(5P+5,6)), fresh 2^-6, selected common grid2^-20. A fresh n=0/next2^-5 argument is invalid and is not used here.

From the recurrence p4=1-531441/1048576=517135/1048576<1/2 bounds selected W. Adding/subtracting h=256*2^-20 yields distinct exact endpoints; largest magnitude is 517391/1048576<1/2. Features are fixed, so no ReLU input kink is perturbed. Forward/error values fit 2^-22, |error|<2 gives numerator<2^23; squares have numerator<2^46 on 2^-44; halves use2^-45; two-output addition <2^47 and four-sample accumulation <2^49; mean lies on2^-47 with numerator<2^49. Subtracting endpoint means needs <2^50; dividing by positive2h=2^-11 is exact exponent rescaling. Diagnostic gradient products/sums fit <2^25/<2^27 on the conservative corresponding lattices. All are strictly below53 significant bits and normal-range; no hidden reassociation/FMA exists in the inspected expressions.

The quadratic coordinate identity L(W+tE_i)=L(W)+tG_i+(5/32)t^2 therefore gives central=G with zero truncation and numeric rounding residual ONLY on the signed scope, conditional on complete actual witness binding. PRE off-diagonal zero gradients accumulate to +0; equal positive endpoint loss words subtract to +0 and positive denominator preserves it. Inactive products and copied/frozen words may separately be -0 and must be word-checked. Arbitrary eta and ADAPT stages>=2 get complete primitive-RN evidence, never an enlarged zero budget. This is a prior manual proof review, not an executed V3 verdict.

## Parent tests read as source only

- `tests/unit/p14/iv55-boundaries.test.ts` (28 lines): actual four defaults/order/freeze, null/plain/frozen/nonenumerable data records, bad structure and missing/symbol/accessor fields, nonnumeric/nonfinite values, finite-before-domain precedence, bounds, no-work/zero/subnormal inputs, unknown reflection propagation and caller immutability. These expectations match the inspected guards.
- `tests/unit/p14/transfer-helpers.test.ts` (67 lines): actual data rules, correct two-output loss normalization/four derivatives, PRE and prepared/fresh/diagonal hand anchors, arbitrary nonzero/-0 frozen words, fixed dictionary fallback, trusted observer failure, dense/accessor/finite/domain/effective-word guards and real intermediate overflow. These expectations agree with the manual derivations above.
- `tests/unit/p14/iv55.test.ts` (42 lines, saved during this review): actual initial-to-final trajectories, PRE->ADAPT word copies, P0 prepared/fresh agreement, U0 endpoint behavior, eta+0/-0 retained work, separate row/product counters, physical lookup source indices and absent fabricated match operands on misses, and diagonal derivatives. No new contradiction was found.
- `tests/unit/platform/p14a-python-parity.test.ts` (33 lines): EACH actual TS/canonical record is sent to the authority before metadata/order comparison; source covers every P/U/scope combination at eta.5 and additional bounded rate cases. Complete unavailable records and metadata/order/prose/alias mutations are present. Actual initializer +0->-0 and default ADAPT G00 contribution0 -0->+0 mutations target real source words. The latter is mathematically -0, as derived above. `tests/unit/p13/float_support.ts` uses structuredClone and explicit -0.0 transport, preserving those signs; the imported old a_support supplies launch/defined/path helpers only here, not its lossy JSON clone or integer-only exact comparator.

All those authored imports, helpers, assertions, subprocesses and model/endpoint computations are UNRUN. No test framework/TypeScript/Python/NumPy/compiler/browser was invoked. Source tests depending on complete canonical/authority serialization are authored future coverage; their presence does not certify those downstream implementations. No new executable test, fixture, oracle or feature was authored by E.

## Final bounded handoff

Changed path, and the ONLY path written by this reviewer:
`/media/mario-geometry/WD_SN7100_NVMe/coding-projects/interactive-books-worktrees/book-iv-development/Interactive-Neural-Networks-Transformers-LLMs-Book/documentation/parts/p14/A_E_NUMERICAL_REVIEW.md`.

Disposition: bounded mathematical/source review complete; no new numerical implementation defect found; both prior fixes CLOSED. Owner has one documentation-only “ninefields”->“eightfields” correction above. No model/shared/protected/BooksI–III source was changed. A's complete FIRST inventory and owner full-root adoption remain separate and pending; this deliverable does not adopt them, accept IV55, authorize IV56 application work, or approve final canonical/authority/teaching/UI integration. Generic54 RN reuse and its three-file independent/two-file canonical closures remain the signed responsibilities, not independently certified by this lane.

SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED.
IMPLEMENTATION COMPLETE — UNVALIDATED — OWNER VALIDATION REQUIRED (this bounded review deliverable only).
Runtime/heavy execution=0; nested delegation/resuming/spawning/app-thread messaging=0; Git mutations=0. No Git command was needed in this lane. IV08/25 remain source-protected, not runtime-frozen. No new human runtime approval was requested or inferred.
NO-WRITE HANDOFF STOP.
