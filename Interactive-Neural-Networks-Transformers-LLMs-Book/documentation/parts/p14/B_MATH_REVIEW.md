# Current D2 status: complete public/V3 SOURCE; all execution UNRUN

The following117-line D FIRST log is preserved as historical independence evidence. Its pending-binding observations and old stop are superseded by the D2 completion/handoff below.

# IV56 independent mathematics and oracle FIRST

Date: 2026-10-22. Lane D; source-only work under signed `documentation/dispatch/p14b.md`.
Status: FIRST mathematics saved; implementation and explicit checks are being authored, never executed.
This worker read the signed dispatch, FULL B_SPEC_PROPOSAL, complete 213-line B_FIRST_PREPARATION and B_OWNER_DERIVATION as requested. The algebra below is rederived from the specified samples and operations. It is not a claim to have preceded Kant's paper. No new A/B implementation has been read. Earlier preparation is evidence to reconcile, not producer answers.

## Owned boundary

Only `oracle/p14/lora_authority.py`, `oracle/p14/iv56_exact.py`, `fixtures/p14/iv56.json`, and this file may be written. Readonly dependencies are `oracle/p14/transfer_authority.py` and `oracle/p13/generalization_authority.py`. No old whole-IV55 experiment, memorizer or task-check aggregator is an IV56 dependency. No canonical/NumPy/TS source or producer answer is an oracle dependency.

The signed public inventory has not yet been supplied/adopted for this lane. No final public-record comparison or V3 zero verdict may be manufactured from a provisional serialization. The numerical factor graph, strict CLI/check source and hand fixtures can be completed first; binding is a fresh owner-dispatched task after adoption.

## Independent scalar derivation

For x in TRAIN [-1,-1/2,1/2,1], phi=[max(0,x),max(0,-x)]. The sums of each feature's squares are 1+1/4=5/4. Each sample has one inactive feature, so every cross product is zero. Dividing by four SAMPLES gives H=5/16 I. The held-out features at [-3/4,-1/4,1/4,3/4] give H_valid=5/32 I. This establishes a real identity between losses, not permission to derive the actual held-out binary64 loss by division of TRAIN.

For a fixed 2x2 readout W with target T=[[1,1/2],[-1/2,1]], each sample loss is (e0^2)/2+(e1^2)/2. Thus L_train=5/32 ||W-T||_F^2 and G_W=(5/16)(W-T). PRE uses T=I. Starting W=+0 gives G0=-5/16 I. With eta=1/2, W1=5/32 I. G1=(5/16)(5/32-1)I=-135/512 I; eta G1=-135/1024 I; W2=(160+135)/1024 I=295/1024 I. A real implementation must obtain these through both PRE transitions and all three evaluations; the fractions are check expectations only.

Set q=729/1024. At the adapter origin E=W2-T=[[-q,-1/2],[1/2,-q]], hence G_W=[[-3645/16384,-5/32],[5/32,-3645/16384]]. Its Frobenius norm is nonzero. The initial TRAIN loss is 5/32*(2q^2+1/2)=3967925/16777216; the independently evaluated validation expectation is 3967925/33554432.

Let A:[r,2], B:[2,r], c=alpha/r, and W_eff=W0+c BA. With Frobenius pairing <X,Y>=sum Xoi Yoi:

    dL = <G_W,c(dB A+B dA)>
       = <c G_W A^T,dB> + <c B^T G_W,dA>.

Therefore (G_A)ki=c*(B0k*G_W0i+B1k*G_W1i) and (G_B)ok=c*(G_Wo0*Ak0+G_Wo1*Ak1). These are real-expression derivatives at stored operand words. No derivative of the discontinuous RN map is asserted. Each contraction starts +0, multiplies its two terms separately, adds in increasing coordinate order, and scales only after the sum. The source must not move c into the terms.

At initialization0, A consists of the first r identity rows and B=+0. G_A=+0, while G_B selects the corresponding G_W columns and then scales. SGD computes every eta*G and every old-delta for BOTH factors before exposing either updated factor. The old G_A never sees B_new.

For r1/alpha1, B_new=[3645/32768,-5/64]^T, A_new=[1,0]. The materialized W_new is [13085/32768,0;-5/64,295/1024]. Its first column error shrinks by 27/32; its second column error is unchanged. Both initial column squared norms are S=793585/1048576. Therefore L1/L0=((27/32)^2+1)/2=1753/2048 and L1=6955772525/34359738368. Independently evaluated held-out expectation: 6955772525/68719476736.

For r2/alpha2, c=1, A=I, B_new=-G_W/2. W_new=[13085/32768,5/64;-5/64,13085/32768]; both error columns shrink 27/32. L1/L0=729/1024, TRAIN=2892617325/17179869184, VALID=2892617325/34359738368. This equals the full IV55 first ADAPT step by algebra, without running its complete experiment.

For r2/alpha1, c=1/2. B_new=[3645/65536,5/128;-5/128,3645/65536], but the effective delta has another c. W_new=[41405/131072,5/256;-5/256,41405/131072]. Both error columns shrink by 123/128. L1/L0=15129/16384, TRAIN=60030737325/274877906944, VALID=60030737325/549755813888. The first effective update is one quarter of the c1 step, since it contains c twice. A rank edit at fixed alpha changes scale as well as capacity.

For initialization1, A=B=+0. Every BA product and both factor contractions are zero although G_W above is nonzero. A/B remain zero for every simultaneous vanilla SGD transition, including eta=+0 or -0. This is an actual selected branch, not an omitted gradient. The expected zero word after each actual arithmetic operation must be established by RN primitives; equality to the real integer zero cannot establish its sign.

## Rank and counts: separate mathematical assertions

Over exact reals at the stored factors, rank(c BA)<=r. Entrywise RN can change the exact rank of the STORED materialized entries. With epsilon=2^-27, A=[1,1+epsilon], B=A^T, c1, the exact bottom right is 1+2epsilon+epsilon^2. RN drops epsilon^2=2^-54, below half an ulp at 1. The exact determinant of the rounded matrix is -2^-54, whereas a separately rounded naive determinant is +0. This is a separate arithmetic counterexample, never a claimed point in the default trajectory. No SVD, determinant tolerance or numeric-rank certificate is required.

Full adaptation trains 2*2=4 coordinates. Factors train r*(2+2)=4r: r1 EQUALS four, r2 EXCEEDS it with eight. Frozen base stores four more; saved materializations and trace add storage. The analytical 4096x4096/r8 example gives 16777216 versus 65536 trainables, ratio256; it is not a timing, byte, memory, quality or safety result.

## PRIOR V3 proof, before any zero verdict

Scope is stage0, initialization0, eta WORD positive 1/2, h=2^-12, and (rank,alpha)=(1,1),(2,1),(2,2), with any raw U0..3. All A and B coordinates must be checked. Other cases and all later stages have RN record evidence only; no exact FD claim.

For an A coordinate, B remains zero at both endpoints. Losses coincide but parameter words differ. For a B coordinate (o,k), A's kth row selects feature k, so W_eff changes only entry(o,k) by +/-c h. The single-coordinate real objective is quadratic, and Lplus-Lminus=2h*c*G_Wok exactly. Thus central real derivative is the initial analytic factor gradient. This real cancellation alone is not a floating-point proof.

Prepared base words lie on grid2^-10. Central/A-endpoint materialization has zero BA; B endpoints have a single +/-2^-12 product, scale c in {1,1/2}, and W on grid2^-13 with abs entry<1/2. Features grid2^-2, targets grid2^-3. Predictions/errors grid2^-15 with abs error<2. Error numerators have <16 bits; squared numerators <32 bits on grid2^-30; halves grid2^-31. Two outputs and four ordered sample sums have <35-bit numerators; mean grid2^-33. Endpoint subtraction needs <36 bits; dividing by 2h=2^-11 only shifts a binary exponent. Every intermediate is normal or exact zero and uses fewer than 53 significand bits.

The actual G_W error-feature products are on grid2^-17 with <18-bit numerators; four sums <20 bits, mean on grid2^-19. Endpoint A is on grid2^-12 with abs<2, and endpoint B is zero or a single +/-2^-12. Each two-term factor contraction lies on grid2^-31 with <34-bit numerator, then c scaling gives grid2^-32 with the same bound. This covers endpoint diagnostic gradients too. PRE's finite dyadic sequence is independently checked using its actual readout/SGD primitives. Induction over these actual operations, with exact operands, establishes exact representability; no fitted tolerance is introduced.

The IEEE WORD proof is distinct. Central zeros have word0000000000000000; +/-h have words3f30000000000000/bf30000000000000. Identity A endpoints have words3ff0010000000000 and3feffe0000000000 around3ff0000000000000. All endpoints are distinct and ordered around the center. On A, contractions starting +0 yield +0; equal positive losses subtract to +0; division by positive2h yields +0. On B, abs(c*G_W)>=5/64, so abs(loss difference)>=5/131072>0 and endpoint LOSS words differ. Flat A intentionally has identical LOSS words.

## Obligations before public/V3 binding

WHOLE actual central record first: exact ordered raw/root/fault/step/tensor schemas, all text, all operands/results, all PRE/stage/SGD evidence, aliases and detached WORD copies. Integer selectors/counts use VALUE; all floating data/constants/accumulators/scale/eta use WORD including -0. No numeric tolerance can waive metadata or order. Only then check scope and the signed fifteen-field packet (stage,factor,coordinate,h,base,A,B,data,dataSteps,plus,minus,difference,denominator,central,gradient), the fresh data feature trace, both complete thirteen-field helper returns and nested eight-field readouts, unchanged operands, actual perturbed words, real/WORD FD identities, and finally a zero verdict. Mutation hooks must first verify SUPPLIED successful producer input, never replace it with an authority-generated baseline. Paired failures must establish central-before-packet precedence.

The factor graph and hand fixture do not settle producer tensor IDs, prose, public alias keys, final frame counts or complete public serialization. Those require owner adoption of A's finished inventory. No active writer's partial file will be read; this lane must finish bounded FIRST and stop when adoption is unavailable.

Runtime/heavy/validation executions: 0. Nested agents/messages/delegations: 0. Git mutations: 0.

## Saved numerical FIRST and exact dependency/check inventory

SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED.
IMPLEMENTATION COMPLETE — UNVALIDATED — OWNER VALIDATION REQUIRED **for this bounded independent numerical FIRST only**. IV56 whole-public and V3 authority implementation is NOT complete.

Actual own numerical source now exists in `oracle/p14/lora_authority.py`. It captures the raw five-field replacement; runs actual readonly55 data and three PRE evaluations/two SGD transitions; freezes a detached final base; initializes both supported factor branches; materializes each BA term from +0; scales/adds the frozen base; calls the actual independent55 ADAPT readout; contracts both old-factor gradients; computes all factor proposals before committing; and retains every stage/final diagnostic. TRAIN and held-out means each come from their actual four losses. Arbitrary later values use the same Fraction/RN primitives without a zero-FD assertion. No new A/B producer/canonical source was read.

Independent APIs and their roles:

- `lora_state` / `loraState`: ordered raw rank,alpha,initialization,updates,eta; default1,1,0,1,+.5.
- `evaluate_lora` / `evaluateLora`: rank-first shape/numeric guards and complete independent factor numerical evidence. The internal evidence fields are base,A,B,rank,alpha,scale,product,delta,weights,readout,materialization,contractionA,contractionB,gradientA,gradientB. These FIFTEEN internal evidence fields are deliberately NOT advertised as the producer's THIRTEEN-field serialized helper. `materialization` records coordinate/output/feature/+0, every k/B/A/product/old/sum, final product/c/delta/base/weight. Each contraction records coordinate/row/column/+0, both indexed left/right/product/old/sum terms, final contraction/c/gradient. The producer's exact thirteen-field return/all tensor metadata awaits adoption.
- `lora_sgd` / `loraSGD`: own factor SGD evidence A,B,coordinates; each coordinate retains integer factor/coordinate, floating old/gradient/eta/delta/proposed/committed. All A then B proposals precede all commits. This internal evidence is not the producer's `{A,B,tensors}` serializer.
- `mechanism`: complete raw/data/PRE/base/adapter-stage/transition/primitive evidence; not a public TextResult alias. `DEFAULT_IV56` aliases this module's DEFAULT_STATE; no `deriveIV56` alias falsely claims producer serialization.
- `exact_loss_gradient`: trusted-saved-operand real Fraction expression, with independently summed TRAIN/held-out objectives and chain-rule gradients. Used only in explicit scoped/hand checks; it never replaces the materialized RN readout.
- `prior_scope`/`prior_mechanism`: initial-only independent full endpoint graphs; h2^-12, every A/B coordinate, same central data/base/alpha, real derivative plus separate WORD proof. The returned evidence explicitly disclaims a producer V3 verdict and has no zero-budget report fields.
- `expected_public`, `verify_public_record`, `verify_gradient_packet`: fail closed with known `SOURCE_BINDING_PENDING`. No root/fault/prose/metadata serialization or complete signed packet binding has been invented. Central verification is called before packet access.

Exact numerical guard order in THIS independent FIRST (producer reason text not yet adopted):

1. Raw: exact built-in dict and exact five own string keys (`INVALID_INPUT/state/plain-object` or `own-fields`); finite checks rank,alpha,initialization,updates,eta (`NONFINITE/<field>/finite-number`); domains rank1..2,alpha1..2,initialization0..1,updates0..3 (`INVALID_INPUT/<field>/integer-domain`); eta[0,2] (`INVALID_INPUT/eta/numeric-domain`); eta floating copy. Every integer selector uses VALUE, so signed-zero initialization/updates normalize to integer0. Eta retains WORD.
2. Evaluation: rank actual finite, then integer1..2; base[4],A[2r],B[2r],data[8],each row[7] shapes (`INVALID_INPUT/<field>/dense-shape`); finite values in base,A,B,data row-major, then alpha; alpha1..2 policy; copied binary64 operands; c computed by RN division; all materialization/readout/factor operations. Python exact lists/dicts are the JSON-side analogue; JS prototypes/accessors/symbols/descriptors remain parent boundary-test work.
3. SGD: rank finite/domain; A,B,gradientA,gradientB all shapes; numbers across those four arrays, then eta finite; eta[0,2] policy; copied old values; every eta-gradient/proposal; all commits. The generic RN overflow is `NONFINITE/primitive/binary64-overflow`. Ambient finite coherent inputs have no learned-state bounds or origin brand. Prefix/graph are trusted structural inputs, with unknown observer/program errors escaping unchanged.

Exact four-file PROJECT closure and module identities (standard library excluded from this count):

1. NEW `/media/mario-geometry/WD_SN7100_NVMe/coding-projects/interactive-books-worktrees/book-iv-development/Interactive-Neural-Networks-Transformers-LLMs-Book/oracle/p14/iv56_exact.py`; entry script or caller-loaded module; imports file2 under `_iv56_independent_lora` using its own resolved file parent.
2. NEW `/media/mario-geometry/WD_SN7100_NVMe/coding-projects/interactive-books-worktrees/book-iv-development/Interactive-Neural-Networks-Transformers-LLMs-Book/oracle/p14/lora_authority.py`; imports file3 under `_iv56_independent_transfer` file-relative; reuses its existing `_GENERIC` object as `_g`.
3. READONLY `/media/mario-geometry/WD_SN7100_NVMe/coding-projects/interactive-books-worktrees/book-iv-development/Interactive-Neural-Networks-Transformers-LLMs-Book/oracle/p14/transfer_authority.py`; loads file4 once under `_iv55_generic_rn`; only data/evaluate/sgd/copied/rational/validation/primitives and readout public projection definitions are used. `public_evaluation` yields the accepted complete eight-field readout, its ten tensors and23 frames. Its full experiment, memorizer and task check aggregators are NOT called. Reading old `iv55_exact.py` for strict-CLI/mutation conventions did not make it an execution dependency.
4. READONLY `/media/mario-geometry/WD_SN7100_NVMe/coding-projects/interactive-books-worktrees/book-iv-development/Interactive-Neural-Networks-Transformers-LLMs-Book/oracle/p13/generalization_authority.py`; RN primitives/SignedGraph/Fault/word/ordered comparator only. The sole old54 check edge is its explicit `check_primitives`. No old54 dataset/evaluation/experiment/public/task check is called. Four-file closure has no producer/canonical/NumPy/TS parser dependency.

`iv56_exact.py:source_self_check` explicitly declares, in order: own `check_source_identity`; generic alias `_a.check_primitives` (same identity as `_a._t._GENERIC.check_primitives`); own56 `check_raw_guards`, `check_helper_guards`, `check_hand_anchors`, `check_stall_and_words`, `check_rank_counterexample`, `check_prior_mechanisms`; then own CLI `check_cli_contract`. Identity assertions require same module/Fault/graph/check objects and all three mathematical aliases. Each check is SOURCE ONLY and UNRUN. Parameterized `check_record_mutations(state,actual_record)` and `check_v3_mutations(state,actual_record,actual_packet)` are separate; they verify SUPPLIED successful actual input BEFORE attacks and currently fail closed at the unadopted binder. General mutations cover every ordered field, leaf, container, prose/metadata and coordinated output+alias; record signed-zero attacks take roles from an expected projection only AFTER actual verification. V3 known scalar/copy WORD slots and paired central/schema reasons are authored. Complete nested endpoint tensor/step WORD roles remain part of the owner-adopted binder task, not completed coverage.

Strict CLI SOURCE supports `--verify JSON|-`, `--gradient JSON|-`, and explicit noargs/`--self-check`. Queries parse exact envelope fields and call ZERO check functions. Known query Faults emit failure JSON/exit1; bad usage exits2; unknown semantic/program/observer errors propagate. Explicit self-check remains outside query catch. Duplicate keys/NaN/Infinity/overflowed JSON numbers are known parse faults; signed integer literal -0 retains a negative-zero float. The parser's narrow catch surrounds JSON parsing only. All actual complete record/gradient requests currently return SOURCE_BINDING_PENDING/exit1, never success. Transport-injection tests use named sentinels only and do not substitute authority producer answers. The pending-state expectations and CLI text must be updated when a fresh worker finishes real bindings.

Fixture `fixtures/p14/iv56.json` contains hand fractions/WORDs/integers only: PRE diagonals/losses, frozen base, initial readout gradient/losses, all three first factor/effective matrices and both dataset losses, trainable counts, scoped endpoint words and the separate rounded-rank counterexample. No public output or tensor/frame inventory has been generated. The rank counterexample check uses THIS actual ambient independent helper's returned delta, then exact rational determinant of its rounded entries, separately from naive RN determinant.

## Adoption observation and next-owner handoff

A single bounded read of the published `B_OWNER_INTEGRATION.md` found explicit narrow helper adoption ONLY: it states final public wrapper/key/tensor/text/count inventory has NOT been published/adopted and final authority serialization remains withheld. No A/B source was read. Do not resume this worker, message other threads, poll, or read active writers' partial files. A fresh owner-dispatched worker must finish the public binder after the final inventory is explicitly adopted, retaining this independent numerical graph/derivation.

Required next work: complete ordered defined/unavailable public projection and all aliases/texts/tensor metadata; map the complete thirteen-field helper with accepted nested eight-field readout and every tensor; bind WHOLE supplied central FIRST; bind exact signed fifteen-field packet, dataSteps, complete two endpoints/steps/copies; prove separate real/WORD identity with scoped zero LAST; complete ALL nested endpoint WORD-role mutation attacks/paired reasons; replace SOURCE_BINDING_PENDING and its explicit CLI tests only when that code actually exists. Parent owns actual packet builder, unit/integration/browser tests, adoption/registry/ledgers/Git. No IV57 or other write is authorized for lane D. No shared/protected changes requested.

Changed paths, absolute:

- `/media/mario-geometry/WD_SN7100_NVMe/coding-projects/interactive-books-worktrees/book-iv-development/Interactive-Neural-Networks-Transformers-LLMs-Book/oracle/p14/lora_authority.py`
- `/media/mario-geometry/WD_SN7100_NVMe/coding-projects/interactive-books-worktrees/book-iv-development/Interactive-Neural-Networks-Transformers-LLMs-Book/oracle/p14/iv56_exact.py`
- `/media/mario-geometry/WD_SN7100_NVMe/coding-projects/interactive-books-worktrees/book-iv-development/Interactive-Neural-Networks-Transformers-LLMs-Book/fixtures/p14/iv56.json`
- `/media/mario-geometry/WD_SN7100_NVMe/coding-projects/interactive-books-worktrees/book-iv-development/Interactive-Neural-Networks-Transformers-LLMs-Book/documentation/parts/p14/B_MATH_REVIEW.md`

No authored import, module discovery, assertion, test, numerical scratch/oracle/fixture generation, TS/typecheck/compiler/build/install/server/browser/benchmark/profile/training execution occurred. Stdlib Python was used ONLY for literal source text editing. No AST parsing or math evaluation. Runtime/heavy/validation0; nested/resume/spawn/delegation/messages0; Git mutations0. Readonly55/generic/shared/kernel sources and Books I–III were not written. IV08/25 remain source-protected, not runtime-frozen. Acceptance stays55/66,275 exercises,13/15 whole Parts; no IV56 acceptance claimed.

Skipped/deferred: every executable check and all final public/V3 bindings. Risk: FIRST sources have not been imported/compiled/run; whole-record authority verification is intentionally unavailable pending adoption and fresh source completion.

NO-WRITE HANDOFF — STOP.

## D2 completion after actual numerical FIRST adoption

Date: 2026-10-22. Fresh D2 owns the same FOUR paths, following Popper D COMPLETE+CLOSED. The entire historical117-line handoff, complete independent factor graph/CLI/check source and hand fixture were read first. The full signed dispatch, proposal,213-line preparation, owner derivation, owner integration, actual complete `model/lora.ts`/`model/iv56.ts` and333-line author inventory were read as bounded text. The actual parent26-line `tests/unit/p14/iv56-gradient.ts` builder was read only after independent FIRST. No active A2/B2/E partial implementation was used. The owner explicitly adopted A's current complete numerical inventory before these bindings; the historical pending observations above are superseded.

SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED.
IMPLEMENTATION COMPLETE — UNVALIDATED — OWNER VALIDATION REQUIRED.
These labels apply to this D2 four-file SOURCE scope. No IV56 source gate, runtime result or chapter-count increase is claimed.

### Actual completed public projection

`lora_authority.py:expected_public` now projects the whole ordered root from its OWN56 factor graph and actual readonly55 data/PRE/readout/SGD evidence. It does not call the old55 whole experiment, `public_cohort`, memorizer, canonical source, NumPy, TS evaluator/parser or producer. Exact new prose literals were adopted by manual inspection after independent FIRST. Readonly55 `public_data`, `public_evaluation`, and `public_update` retain the old feature/readout/update metadata. IV56's NEW `pre_initial`, PRE Stats and PRE trajectory/root metadata are separately projected; no whole-cohort substitution occurs.

Defined root5, known raw-fault root3, ordered step6, tensor7,38texts (20strings/18arrays),76summaries,43WORK fields and every ordered once-only step-output alias are bound. Every numerical primitive/copy comes from the independent mechanism. The thirteen-field helper projection includes its actual nested eight-field readout, all ten readout tensors twice where actually exposed and all21 combined tensors. Full helper traces include every materialization, readout and factor-gradient frame; simultaneous factor updates retain every proposal and commit copy.

The FIRST `materialize_0` output is `scale`, retained once per adapter evaluation, with the exact adopted equation. Alloutputs=`892+36r+U(171+48r)`; frames=`122+4r+U(29+8r)`; tensors=`68+24U`. Default163/92/1147 and maximum265/140/1765 are MANUAL source inventories, never measured outputs. Earlier1145/1761 figures are superseded. The fixture adds only that literal hand inventory; it contains no manufactured full public record or endpoint packet.

WORD roles: eta/scale/preEta; all actual data/features/targets/base/factors/predictions/errors/losses/gradient products/partials/constants/zero accumulators/proposals/commits; all exposed copies and their aliases. Integer VALUE: raw rank/alpha/init/U, dimensions/indices/counts/WORK/flags, all masks (int32/precision0). Mixed float tables use VALUE only for PRE Update column3 enabled and Stats final2 selectors; everything else remains WORD, including identity entries and +/-0. Root aliases inherit the originating step output role. Python float EXPECTED roles drive binary64 comparison; no tolerance or integer-spelling escape exists.

### Actual V3 binding and prior zero LAST

`expected_gradient_packet` calls full supplied-central verification BEFORE inspecting even the packet schema. Only then it accepts the exact signed15 keys in order, stage0/init0/etaWORDpositive.5, rank1alpha1 or rank2alpha1/2, and hWORD2^-12. Any central U0..3 is permitted. Later stages/rank1alpha2/bothzero/othereta do not receive a zero verdict. Known scope faults are nonzero CLI failures; whole public RN record verification remains available for those other cases.

Central base/A/B/data and BOTH factor-gradient copies are extracted from the verified ACTUAL tensors, normalized to binary64 even if JSON spells their zero as integer0, and independently checked against stage0 evidence. Scale is bound to the checked central root and independent helper. Fresh independent55 feature construction supplies full `v3Data` frames and is WORD-bound to the SAME central data that both actual endpoint helpers consume.

Each plus/minus endpoint is exact ordered `{A,B,evaluation,steps}`. Independently constructed perturbations change only the selected coordinate, keep all other factors/base/data/controls unchanged, run the independent full materialized helper, and project the complete13/8-field returns/all21+10tensors/allfreshv3Plus/v3Minus steps/prose/operands/results/metadata/copies. The whole endpoint binds BEFORE extracting its supplied actual TRAIN loss for FD arithmetic. Difference, positive2h denominator, quotient and selected central gradient all bind by WORD.

Exact rational +/-h parameter identities and monotone ordered-word keys prove distinct ordered PARAMETER endpoints. Flat A TRAIN losses intentionally coincide; B TRAIN loss words must differ. The real Fraction derivative is independently recomputed at the checked central operands; its exact equality with the bound quotient/gradient precedes a SEPARATE WORD condition. The prior <36-bit endpoint/<34-bit gradient representability proof above supplies the scoped rounding argument. Only after all these obligations does `verify_gradient_packet` return `verified-gradient`, scope `complete-central-and-endpoint-records`, truncation/rounding/residual0. There is no later-stage or other-case zero claim. The separate rounded-rank counterexample, RN evidence, same-old contractions and prior proof are preserved.

JSON binding checks content, order and words. It cannot establish in-memory array identity/freeze properties after transport; parent-owned producer/helper tests retain responsibility for detached/frozen JS object identities. No origin brand is introduced.

### Exact project closure and declaration identities

The executable project closure is still exactly FOUR files; fixture JSON is input data, not a fifth module. All imports are definitions-only and file-relative. No import/check/query was executed in this session.

1. NEW `/media/mario-geometry/WD_SN7100_NVMe/coding-projects/interactive-books-worktrees/book-iv-development/Interactive-Neural-Networks-Transformers-LLMs-Book/oracle/p14/iv56_exact.py`. Entry or caller-loaded module. Loads file2 as `_iv56_independent_lora` via its resolved adjacent path.
2. NEW `/media/mario-geometry/WD_SN7100_NVMe/coding-projects/interactive-books-worktrees/book-iv-development/Interactive-Neural-Networks-Transformers-LLMs-Book/oracle/p14/lora_authority.py`. Loads file3 as `_iv56_independent_transfer`; retains that module's `_GENERIC` as `_g` without loading a duplicate.
3. READONLY `/media/mario-geometry/WD_SN7100_NVMe/coding-projects/interactive-books-worktrees/book-iv-development/Interactive-Neural-Networks-Transformers-LLMs-Book/oracle/p14/transfer_authority.py`. Loads file4 as `_iv55_generic_rn`. Used functions: `transfer_data`, `evaluate`, `sgd`, `copied`, `copied_vector`, `rational`, `finite`, `require`, `vector`, `data_matrix`, `mask_vector`, `loss_pair`, `loss_means`, `numbered`, `public_data`, `public_evaluation`, `public_losses`, `public_update`, `frame`, `public_tensor`. The last two consume that readonly module's own accepted STEP_TEXT/TENSOR_TEXT. Its old whole55/cohort/memorizer/taskcheck functions are never invoked by this lane.
4. READONLY `/media/mario-geometry/WD_SN7100_NVMe/coding-projects/interactive-books-worktrees/book-iv-development/Interactive-Neural-Networks-Transformers-LLMs-Book/oracle/p13/generalization_authority.py`. Provides the SAME `Fault`, `SemanticFault`, `SignedGraph`, RN arithmetic/copy/word/ordered-comparison primitives. Generic `check_primitives` is its sole check edge. No old54 task function or task check aggregator is called.

All top-level function declarations in OWN `lora_authority.py` (aliases excluded):

```text
integer, lora_state, dimension, shape, capture_arrays, factor_contraction,
evaluate_lora, lora_sgd, mechanism, exact_loss_gradient, prior_scope,
prior_mechanism, public_texts, public_frame, public_tensor, public_lora,
public_factor_update, public_work, expected_fault, expected_public,
verify_public_record, expected_gradient_packet, ordered_word,
verify_gradient_packet, expect_semantic, check_raw_guards, check_helper_guards,
check_hand_anchors, check_stall_and_words, check_rank_counterexample,
check_exact_operations, check_prior_mechanisms, check_public_schema
```

All top-level function declarations in OWN `iv56_exact.py`:

```text
strict_json, verify_record, verify_gradient, source_self_check,
check_source_identity, emit, failed, cli, rejection, check_cli_contract,
nodes, at, replaced, check_tree_mutations, check_zero_words,
check_record_mutations, check_coordinated_copies, check_v3_mutations
```

`strict_json`'s local parser callbacks are `pairs`, `constant`, `finite_float`, plus its signed-integer-zero parse lambda. Its narrow JSON parse catch ends before semantic query execution. Unknown semantic/resource errors outside that parser boundary propagate, including ValueError/TypeError/AssertionError/RuntimeError/MemoryError/OSError/RecursionError; only deliberately declared Fault is caught by normal CLI queries.

`loraState is lora_state`, `evaluateLora is evaluate_lora`, `loraSGD is lora_sgd`; these mathematical aliases retain internal independent evidence returns. `public_lora` is the explicit adopted13-field serializer, not an altered mathematical alias. `DEFAULT_IV56 is DEFAULT_STATE`; no misleading producer `deriveIV56` alias. Shared identity requirements: `_a._t._GENERIC is _a._g`; SignedGraph/Fault/check_primitives are identical through `_a`, `_a._t`, `_a._g`; `check_primitives.__module__` is the generic module, all own56 checks/binders are declared by `_a`, and actual-input mutation hooks by the CLI module. These are authored assertions, UNRUN.

### Normal queries, explicit checks, supplied-input hooks — separate

Normal `--verify {state,record}` -> `verify_record` -> `verify_public_record` -> `expected_public` -> own `mechanism`/projection -> ordered comparator. Normal `--gradient {state,record,packet}` -> `verify_gradient` -> `verify_gradient_packet` -> `expected_gradient_packet` -> WHOLE central path first -> scope/copy/data/fullendpoint binding -> FD/real/WORD/prior verdict. Both query paths call ZERO check functions. `--verify` also accepts a correctly bound expected unavailable root. Verified queries exit0; known query failures JSON/exit1; malformed usage exit2. Full replacement JSON and stdin are supported. Noargs and `--self-check` explicitly invoke checks OUTSIDE the query catch.

Explicit `source_self_check` call order:

```text
strict_json(hand fixture)
check_source_identity                             [own CLI]
_a.check_primitives                               [same readonly generic54 declaration]
_a.check_raw_guards                               [own56]
_a.check_helper_guards                            [own56]
_a.check_hand_anchors(fixture)                     [own56]
_a.check_stall_and_words                          [own56]
_a.check_rank_counterexample(fixture)              [own56 actual ambient helper delta]
_a.check_prior_mechanisms(fixture)                 [own56]
  -> check_exact_operations(central PRE/data/stage0 and both endpoints)
_a.check_public_schema(fixture)                   [own56 complete projected inventories/roles]
check_cli_contract                                [own CLI transport/fault/error isolation]
```

The schema source checks rank/alpha/init/U/eta branches, all root/step/tensor field orders, aliases after76summaries, actual scale output, mask dtype/precision, mixed WORD/VALUE fields,13/8helper fields,21/10tensors, helper output counts, actual public/fault reasons, and current manual count formulas. CLI source checks include injected successful transport, signedzero preservation, strict envelopes/parse failures, knownfault1/usage2, unknown semantic/resource error propagation and explicitcheck failures escaping the query catch. Sentinel transport checks do NOT stand in for producer mathematical baselines. All are UNRUN.

Parameterized hooks are separate from `source_self_check`:

- `check_record_mutations(state, actual_record)` first verifies the SUPPLIED successful actual producer root. It attacks every supplied leaf/container/schema/prose/metadata/order, every true WORDzero, every coordinated step-output plus root-alias change, and simultaneous false changes of all equal WORD copies. Expected projection is used only to locate WORD-role attacks AFTER actual success, never as the actual input baseline.
- `check_v3_mutations(state, actual_record, actual_packet)` first verifies BOTH SUPPLIED successful actual central and actual packet, then calls the record hook. It attacks the complete supplied packet tree, all nested helper/readout tensors/steps/copies/metadata/text/order, every WORDzero in BOTH endpoints (not just outer scalars), coordinated false copy values, and central+endpoint factor-copy attacks. It also verifies an otherwise identical central with true +0 WORDs spelled JSON integer0, then attacks all endpoint WORDzero roles again to prove no role weakening. Flat A parameter words remain distinct even though its valid TRAIN losses coincide.
- Paired precedence: bad central `steps[0].label` + nullpacket must yield exactly `record.steps[0].label: literal differs.`; valid whole central + nullpacket must yield exactly `V3 ordered packet fields differ.` The hooks assert the differing diagnostics.

The parent must later supply BOTH actual producer records (TS and canonical) and their actual successful packets to these SAME parameterized hooks. This lane has not run either producer, generated their records, substituted a self-authored baseline for their actual inputs, or claimed their parity. All hooks remain UNRUN under the hold.

### Final four-path handoff and stop

Changed paths, absolute and exclusively owned:

- `/media/mario-geometry/WD_SN7100_NVMe/coding-projects/interactive-books-worktrees/book-iv-development/Interactive-Neural-Networks-Transformers-LLMs-Book/oracle/p14/lora_authority.py`
- `/media/mario-geometry/WD_SN7100_NVMe/coding-projects/interactive-books-worktrees/book-iv-development/Interactive-Neural-Networks-Transformers-LLMs-Book/oracle/p14/iv56_exact.py`
- `/media/mario-geometry/WD_SN7100_NVMe/coding-projects/interactive-books-worktrees/book-iv-development/Interactive-Neural-Networks-Transformers-LLMs-Book/fixtures/p14/iv56.json`
- `/media/mario-geometry/WD_SN7100_NVMe/coding-projects/interactive-books-worktrees/book-iv-development/Interactive-Neural-Networks-Transformers-LLMs-Book/documentation/parts/p14/B_MATH_REVIEW.md`

All four are untracked source in the existing authorized worktree; the owner retains their Git integration. Scope includes actual implementation, meaningful explicit check source and actual-input adversarial hooks. No shared/protected/old55/generic/canonical/producer/UI/registry/ledger source was written. No shared fix or new architectural decision is requested. Owner owns math adoption, fresh independent source review, actual-input integration, source gate and later human-authorized runtime validation. Accepted55/66 chapters,275 exercises,13/15wholeParts remains unchanged. IV08/25 are source-protected, NOT runtime-frozen; BooksI–III immutable.

Executed authored imports/discovery/assertions/tests/Python-oracle/numerical-scratch/fixture-generation/TS/compiler/typecheck/build/install/server/browser/Playwright/screenshots/a11y/offline/benchmark/profile/training:0. Stdlib Python was used ONLY to edit literal source/JSON/document text, without project imports/AST/math evaluation. No idle waiting/polling. Nested delegation/resume/spawn/app-thread messaging/sendback:0. Git mutations:0. Reads and manual review are not executed tests. No producer/canonical dependency, fabricated full public fixture or executed check is hidden in this handoff.

Skipped: ALL runtime/import/compile/parity validation under the human FluxGeo hold. Risk: the complete source and hooks have never run and need owner review plus later authorized validation with actual TS/canonical records.

NO-WRITE HANDOFF — STOP.
