# IV63 Role D independent FIRST — 2026-10-23

Signed authority: FULL E_OWNER_DERIVATION.md including its 2026-10-23 signature after ACTUAL62 e47e764e847d9fae41f81de5eb76801ef9b4fb14. Scope is only the four Role D paths. This FIRST was saved before reading ANY IV63 producer/canonical source or metadata inventory. Owner's row-feature W:[3,2], x:[3], raw12 and default apply; the closed Sagan paper's different default does not.

## Independent mechanism and manual anchors FIRST

Use exact rationals of stored binary64 operands; round EVERY primitive to binary64 RN-even before its consumer. Calibration span -> RN division by Q -> stored scale -> RN division of each clipped value -> integer RNE -> integer zero-point addition -> clamp -> RN reconstruction. Applying integer RNE to an unrounded Fraction quotient is wrong. No exp, sqrt, native admission, NumPy, old task kernel, TS parser or native floating arithmetic gold is needed. Generic Graph/primitive/RN and trace semantics may be read from readonly IV59, which loads readonly IV54 pure RN support.

Default row-major W=(-1,1/4,0,1/2,2,3/4), x=(1,2,-1), Q=3: lower=-1, upper=2, span=3, scale=1, zero ratio=1, zp=1. Stored scaled values equal W; integer RNE=(-1,0,0,0,2,1), candidates/codes=(0,1,1,1,3,2), reconstructed=(-1,0,0,0,2,1). No clipping or strict saturation. Original/clipped output=(-3,1/2); reconstructed=(-3,-1). Original products by output=(-1,0,-2)/(1/4,1,-3/4), partials=(-1,-1,-3)/(1/4,5/4,1/2). Reconstructed products=(-1,0,-2)/(0,0,-1), partials=(-1,-1,-3)/(0,0,-1). Weight clipping SSE=0; quantization/total differences=(0,-1/4,0,-1/2,0,1/4), squares=(0,1/16,0,1/4,0,1/16), partial SSE=(0,1/16,1/16,5/16,5/16,3/8), maxAbs=1/2. Output total/quantization difference=(0,-3/2), SSE=9/4, maxAbs=3/2. Negative zero products still require WORD comparisons even where this numeric worksheet prints 0.

Per-output default: group indices (0,2,4)/(1,3,5), scales=(1,1/4), zp=(1,0), codes row-major=(0,1,1,2,3,3). All six numeric weights reconstruct exactly; all three outputs=(-3,1/2). This is numeric equality, not a signed-zero WORD identity theorem.

Fresh clipping anchor, same default but clip=3/4, global: clipped=(-3/4,1/4,0,1/2,3/4,3/4); lower=-3/4, upper=3/4, span=3/2, scale=1/2, zero ratio=3/2, zp=2. Scaled=(-3/2,1/2,0,1,3/2,3/2); RNE=(-2,0,0,1,2,2); candidates=(0,2,2,3,4,4); codes=(0,2,2,3,3,3); reconstructed=(-1,0,0,1/2,1/2,1/2). Clipping flags=(1,0,0,0,1,0), saturation flags=(0,0,0,0,1,1). Clipping/quantization/total weight differences=(1/4,0,0,0,-5/4,0)/(-1/4,-1/4,0,0,-1/4,-1/4)/(0,-1/4,0,0,-3/2,-1/4); SSE=(13/8,1/4,19/8), maxAbs=(5/4,1/4,3/2). Fresh original/clipped/reconstructed outputs=(-3,1/2)/(-3/2,1/2)/(-3/2,1/2). Output clipping/quantization/total differences=(3/2,0)/(0,0)/(3/2,0); SSE=(9/4,0,9/4). The nonzero weight quantization errors cancel in this particular output. No SSE decomposition is inferred.

Mixed zero/saturation anchor W rows=(-3/2,0),(0,0),(3/2,0), x=(1,1,1), per-output: first group lower=-3/2,upper=3/2,span=3,scale=1,zp=2; scaled=(-3/2,0,3/2), RNE=(-2,0,2), candidates=(0,2,4), codes=(0,2,3), reconstructed=(-2,0,1). Second group span=0: explicit scale=1,zp=0,codes=0,reconstructed=+0, NO divided ratio/scaled values/rounding/dequantization arithmetic. Original/clipped output=(0,0), reconstructed=(-1,0), weight SSE=1/2,maxAbs=1/2; output SSE=1,maxAbs=1. Endpoint occupancy differs from strict saturation. Lower reconstructed endpoint -2 lies outside fit [-3/2,3/2].

Cancellation matrix W rows=(-1,-1/2),(1/2,1/4),(2,1), x=(1,2,-1), clip=2: original=(-2,-1). Global reconstructed=(-3,-1), weight SSE=9/16, output SSE=1; per-output reconstructed=(-3,-3/2), weight SSE=5/16, output SSE=5/4. Smaller weight SSE can worsen a particular output. x all zero makes output SSE zero despite changed weights.

Let u=2^-1074. Positive span=u at bits=2 yields RN(u/3)=+0: typed UNAVAILABLE before ANY divide by scale, not the zero-group convention. A distinct underflow-of-error-square anchor uses W rows=(0,0),(u,0),(6u,0), global Q3: span=6u, scale=2u>0; stored middle quotient=1/2 -> integer0, last quotient=3 -> integer3. Reconstructed middle=+0; direct middle residual=-u survives, square RN(u^2)=+0, underflow flag=1, SSE=+0 but maxAbs=u. With x=(0,1,0), the same residual and square-underflow occur in output0. All-zero groups instead remain valid policy outputs. For edited raw -0: clipped stays -0; lower=min(+0,-0)=-0, upper=+0, span=+0; policy reconstruction=+0, so VALUE equality does not imply WORD equality.

Negative RNE anchors: (-5/2,-3/2,-1/2,1/2,3/2,5/2)->(-2,-2,0,0,2,2). RNE(1/2)+zp1=1 differs from RNE(1/2+1)=2.

Stored-scale boundary: D=6004799503160661, 3D=2^54-1. W rows=(0,0),(1-2^-53,0),(2,0), x=(0,1,0), global bits2/clip2. Stored scale=D/2^53. Exact quotient=(2^53-1)/D=3/2-1/(2D); D>2^52 makes RN quotient=3/2, then integer RNE=2. Ideal scale 2/3 would choose1. Last stored quotient RN(2/s)=3 and RN(3s)=2. Codes row-major=(0,0,2,0,3,0), middle reconstruction=2s, direct output difference=(D+1)/2^54. These are manual symbolic identities, not executed outputs.

## D2 correction and final adoption boundary

The complete predecessor four files and note were read before ANY D2 producer/canonical read. The independent FIRST section above and arithmetic graph were preserved. Substantive production-O and loader corrections were saved before reading actual A: ordinary loader/identity/finite/scalar/fraction/raw/RNE/graph/affine/error/mechanisms/verify/parser/run paths no longer refuse optimization. Only CHECK-only functions, local hooks and aggregates have immediate synchronous if-not-__debug__ RuntimeError before assertions, captured-cell access, traversal, callbacks or mutation. No check function is a generator; eager traversal helpers return lists. require remains active under -O in unchanged support. Import and query invoke zero explicit checks.

Then read FULL E_OWNER_ADOPTION.md and actual final src/parts/p15/model/quantization.ts, iv63.ts and complete E_AUTHOR_NOTES.md. Adoption explicitly governs final reasons, metadata, prose, ordering, roles, omissions, output alias and scale-fault-prefix semantics. No IV63 canonical source was read at any point. Historical FIRST stopping instructions have been fulfilled and superseded by the actual final adoption; no unresolved adoption switch or provisional public path remains.

Authority reads include full AGENTS/master/template/signed p15e, owner derivation INCLUDING SIGNATURE, owner preparation, CLOSED independent E_FIRST_PREPARATION, exact IV63/59 current and dossier curriculum records, p15 dossier review and VIII.1 prerequisite mapping, current p15 ownership, full numerical/evidence contracts, relevant literal IV59/54 generic support and actual unchanged TS trace. Earlier dossier freeze/wave gates grant no runtime acceptance. No old-book source was changed. An initially requested top-level prerequisite mapping did not exist; the preserved mapping is documentation/dossier/PREREQUISITES_VERIFIED.json.

Writes ONLY: oracle/p15/quantization_authority.py, oracle/p15/iv63_exact.py, fixtures/p15/iv63.json, documentation/parts/p15/E_MATH_REVIEW.md. All sibling writes used require_escalated under the existing human authorization, in the exact absolute Book cwd. No canonical-root edits, Git, goals, app-thread messages, agents, spawning, resuming, delegation, nesting or idle waits.

## Final arithmetic, public binding and numeric roles

Production query graph: run/0 -> _authority/0 outside the query catch -> strict_json/1 and exact ordered state,record envelope -> verify/2 -> _expected_public/1. For a root or evaluator, _evaluate/3 performs raw and prefix guards before mechanisms/1. That graph independently rounds each primitive, computes fresh original/clipped/reconstructed affine paths and six direct error families, or retains its exact stopped evidence. _projection/3 serializes saved evidence and adopted literal metadata only; _root_projection/2 adds finish/summary/aliases only on complete success. verify compares the ENTIRE ordered result before returning any report. No native/provider/replay/backend-brand bypass exists.

Helper recognition is exact recognized-name PLUS exact keyset; selector field order is unrestricted. Unknown/missing/extra selector fields, including raw12+helper, route to raw root guards. Five names: DEFAULT_IV63, quantizationState, roundTiesToEven, evaluateQuantization, quantizationTrace. State/default raw12 and RNE scalar are complete records. RNE result is integer VALUE, including zero sign acceptance. Successful evaluation requires ordered result,trace with result state,output,tensors,texts and trace outputs,steps. PublicTrace is the unchanged IV59 generic collector. Trace calls use its exact ordered frame6 schema, Object.entries ordering, proto behavior, complete partial collector and error precedence. External trace operands are WORD even with integer-looking spellings; ONLY this selector uses unchanged IV59 _trace_exact normalization. Root/evaluator use strict bit_exact, with expected roles from adopted schema, never the supplied Python type.

WORD: ten nonchoice raw values and all copies, all raw weights/input, clipped weights, fit seeds/partials/lower/upper/span/scale, unary/quotient operands, reconstruction, affine operands/products/partials/Y, direct residual/square/abs/SSE/max and copies/aliases. VALUE: choices, dimensions, group/cell/axis indices, Q, integer floor/RNE/zp/candidate/code/centered/decisions/counts, all int32 cells and all16 root summaries/finish copies. Mixed Raw[0:2] VALUE, rest WORD. Fixed floating +0 and zero-policy scale1/reconstructed+0 remain WORD. Every expected float is explicitly carried as float even when integer-valued; strict root word guards are not weakened for external integer spellings.

Complete tensor7 metadata/provenance/order and frame6 metadata/prose/operand-key order are bound by the adopted projection literals. Output is the same reconstructed_Y tensor object selected before error tensors and located at tensors[-37]; serialized output and its tensor copy are each compared. State copies, trace outputs, root aliases, all dimensions/precision/dtypes/axes, omission reasons and complete helper20/root23 texts bind. A zero group omits exactly ZeroPointOperands,RoundedZero,Scaled,IntegerStages and saves four reasons in order; no fake quotient/round/dequantization or empty tensor is authored. Every nonzero group preserves its separate RN scale and RN quotient before integer RNE. Raw all-finite precedes every domain; prefix last; zero groups never skip x validation. Direct Python huge ints are finite-binary64 bounded before conversion. Python plain dict is only the JSON analogue of JS descriptor/prototype/accessor/symbol behavior; that JS behavior requires owner validation.

## Complete known-fault binding

StoppedQuantization(Fault).__init__/1 saves the independent evidence after its graph records positive span and actual scale+0, before zero-ratio/cell arithmetic. Earlier completed groups remain present; the failing group retains its own fitted words and zero scale. _evaluate projects exactly that retained prefix, then rethrows the SAME owned fault. No arithmetic replay, fabricated Y/storage, outputs/errors or successful helper tensors/texts is created after the stop. Unknown collector/programmer/resource BaseException retains identity, including during stopped-prefix flush.

| Failure position | Frames | Aliases | Last frame |
| --- | ---: | ---: | --- |
| Global group0 | 15 | 29 | p_g0_scale |
| Per-output group0 | 12 | 23 | p_g0_scale |
| Group1 after completed nonzero group0 | 22 | 71 | p_g1_scale |
| Group1 after completed zero group0 | 21 | 56 | p_g1_scale |

Each final scale frame has inputs group,span,Q and outputs scale:+0. Complete preceding input/clipping/fit/span and earlier group policy or quantization/count frames bind. No empty/partial-prefix alternative exists. Captured evaluate/trace faults require ordered error,trace (error code,reason and full trace outputs,steps); state/RNE faults omit trace. Root faults require exactly unavailable status,code,reason, without trace. Known scale reason is the adopted literal SCALE_UNDERFLOW. Guard/fault codes/reasons are actual A literals, replacing predecessor private guard wording.

## CLI and exact reports

run/0 reads argv only: --verify followed by one complete JSON text, --verify - reading stdin, or explicit --self-check. No args/unknown flags/malformed layouts/extra arguments return2. No canonical/default-output mode exists. Local strict JSON rejects duplicate keys, NaN/Infinity, nonfinite numbers, integer spellings over309 digits and floating spellings over309 numeric digits including exponent digits; it preserves integer -0 as float -0.0. No global JSON integer/context settings change.

After complete binding, reports are exactly ordered:

- root7: status=verified,chapter=IV-63,scope=complete-ordered-public-record,frames,tensors,outputs,texts.
- root fault4: status=verified-expected-fault,chapter,scope=complete-unavailable-record,code.
- helper4: status=verified-helper,chapter,scope=complete-ordered-public-helper,helper.
- captured helper fault4: status=verified-expected-helper-fault,chapter,scope=complete-captured-helper-fault,code.
- rejection4/exit1: status=verification-failed,chapter,code,reason.

Successful query returns0. JSON/declared Fault query errors return1. Loader/identity/resource/programmer/unknown BaseException errors escape; loader work, fixture reading and explicit checks are outside the query catch. The explicit --self-check branch refuses -O before loader or fixture access; ordinary run/query paths remain active. Explicit self-check report describes authored check scope, never runtime acceptance. No import/query automatically runs checks.

## Actual loader identities and rollback

Entry prestages IV54 -> IV59 -> IV63 helper; helper stages only IV54 -> IV59. Cache keys are book_iv_oracle_p13_generalization_authority, book_iv_oracle_p15_decoder_authority, book_iv_oracle_p15_quantization_authority. BOTH loaders first inspect ALL present modules (including cached None) with exact ModuleType/resolved __file__/resolved __spec__.origin, then incumbent dependency identities (_GENERIC/_SUPPORT) before ANY staging.

At EACH absent-key stage: spec creation -> membership guard -> explicit None-spec/None-loader refusal -> module_from_spec -> IMMEDIATE membership guard -> loader availability guard -> own exact new module -> insert -> exec -> actual file/spec/cache identity check. Successful dependency identities recheck afterward. Spec/create callbacks cannot overwrite a None/object incumbent. On ANY BaseException, owned entries are visited in reverse and removed ONLY if the key still points to that exact owned module. Preexisting entries, replacement objects, None and deletions survive; no rollback restores or overwrites them. Original unknown exception is rethrown unchanged. No downloaded/discovered module or brand distinction exists. Source probes cover invalid incumbents before staging, spec/create interference at every stage, absent spec/loader, unknown spec/create/exec failure and owned/None/replacement/deleted dispositions. They remain UNRUN.

## Complete final declarations and arities

Arities count declared positional parameters EXCLUDING self; defaults are noted. This inventory was manually read from final source text, never imported/introspected/parsed.

quantization_authority.py ordinary declarations:

- _identity/2, _support_module/0, finite_number/2, scalar/2 (path default), fraction/1, raw_state/1, round_ties_to_even/1.
- QuantizationGraph(_SUPPORT.Graph): __init__/0, minimum/3, negate/2, absolute/2, integer_round/2. It calls inherited save/4, op/4, maximum/3, finish/0. Inherited native/3 is NEVER called.
- affine/4, error_family/4, mechanisms/1, verify/2.
- StoppedQuantization(Fault): __init__/1, storing evidence; no additional methods.
- _decisions/2, _counts/2, _texts/2, _projection/3, _root_projection/2, _evaluate/3, _expected_public/1.

quantization_authority.py CHECK-only declarations, all immediately refuse -O:

- _at/2, _replace/3, _number_cells/2 (path default), different_finite_word/1, _assert_rejected/2, _nodes/2 (path default).
- check_public_mutation/3, check_whole_binding/2, _expect_fault/3 (reason default), _expect_numeric/3.
- check_hand_anchors/1, check_rounding/1, check_stored_scale_boundary/0, check_zero_and_roles/0, check_raw_guards/0, check_loader_identity/0, self_check/1.
- check_protocol/0, check_complete_prefixes/1, check_projection_inventory/1, check_collector_identity/1, check_cache_stages/3.
- Local named hooks: check_hand_anchors.invoke_case/0; check_rounding.invoke_rounding/0; check_raw_guards.finite_before_domain/0,bad_shape/0; check_loader_identity.forbidden_stage/2,probe_spec/2 and ProbeLoader.create_module/1,exec_module/1; check_collector_identity.Collector.add/6; check_cache_stages.disturb/0,probe_spec/2 and ProbeLoader.create_module/1,exec_module/1. Local UnknownLoad, UnknownCollector and UnknownStage inherit BaseException without new constructors.

iv63_exact.py ordinary declarations: JSONFault(ValueError).__init__/1; _identity/2, _authority/0, _pairs/1, _integer/1, _floating/1, _constant/1, strict_json/1, run/0. CHECK-only declarations: check_json_boundary/0, check_loader_identity/0, check_optimized_production/0. Local check_loader_identity hooks forbidden_stage/2,probe_spec/2 and ProbeLoader.create_module/1,exec_module/1 immediately refuse -O; local UnknownLoad has no new constructor. The optimized regression's literal subprocess script introduces no project declarations.

Imported aliases, NOT new declarations: Fault/2, require/3 (code default), rn/2 (negative_zero default), word/1, bit_exact/3 (path default), _tensor/6 (dtype default). IV59 generic PublicTrace has __init__/0, add/6, snapshot/0; invoked generic helpers _prefix/1,_captured/2,_trace_calls/2,_trace_exact/3 (path default),_entries/1,_trace_number/2,_frame/6,_plain/2 (ancestors default), plus scalar/2,fraction/1,negative/1,primitive/3. IV54 supports these through binary64/2,finite/2,word/1,rn/2,power_two/1,nearest_even/2,bit_exact/3,require/3 and Fault/SemanticFault. These readonly definitions are unchanged; no old task kernel/verifier/check is called.

## Direct explicit check graph and supplied-baseline boundary

--self-check -> strict fixture load -> entry check_json_boundary -> entry check_loader_identity -> helper check_cache_stages(entry _authority, all3 keys) -> entry check_optimized_production -> helper self_check(fixture).

Helper self_check calls, in order:

1. check_hand_anchors -> mechanisms + _at/_expect_numeric for nine handwritten successes; _expect_fault/invoke_case for four stopped-scale faults.
2. check_rounding -> integer RNE ties/endpoints/zero and invalid-input invoke_rounding/_expect_fault.
3. check_stored_scale_boundary -> D identity, exact stored scale word, exact pre-RN rational, RN quotient1.5, code2 and direct residual.
4. check_zero_and_roles -> both modes/all bits, all6 W/clipped and all3 x -0, explicit policy omissions, signed quotient/fraction, distinct finite-word changes and separate WORD/VALUE-zero comparisons.
5. check_raw_guards -> all-finite-before-domain, huge ints, zero weights not skipping x, shape/missing/extra fields.
6. check_protocol -> literal manually specified RNE/state/trace witnesses, selector exact-keyset fallback and report shapes. No generated whole numerical public baseline.
7. check_complete_prefixes -> all four retained stopped graphs, exact frame/alias counts and ordered IDs, final ordered scale frame, no later paths/errors, complete expected captured envelope.
8. check_projection_inventory -> independent fixture evidence projected to metadata, formula counts, exact four branch omissions, output identity and root envelope/text counts. This is a projection invariant check, NEVER a successful public baseline generated for verify.
9. check_collector_identity -> completed graph and all4 stopped graphs -> _evaluate with a failing named Collector.add hook; same unknown BaseException must escape.
10. check_loader_identity -> invalid incumbents/no-staging and exec failure ownership probes; then check_cache_stages(helper _support_module, first2 keys) -> spec/create interference/None specs/loaders/unknown identity and rollback probes.

Entry check_optimized_production authors subprocess SOURCE for -O ordinary import/strict JSON/RNE/mechanisms/require/verify/CLI and immediate check refusal. It does not use asserts inside its optimized probe; outer normal checks inspect exit statuses. It runs only when a human later authorizes explicit self-check, NEVER at import/query. Every check listed here is UNRUN.

Public check_whole_binding(state,record)/2 and check_public_mutation(state,record,mutate)/3 are OWNER-SUPPLIED ACTUAL-baseline hooks, separate from self_check. Each first calls verify(state,record), BEFORE cloning, traversal, role access or callback. Whole binding mutates every supplied numeric cell with XOR of the least significand bit, guaranteeing a different finite word AND numeric value; separately flips each expected floating zero WORD and accepts structural VALUE zero sign. Scalar RNE is VALUE. It also removes/reorders containers and alters literal strings, covering tensors, frames, metadata, aliases, omissions and full fault prefixes. Mutation hook deep-copies only AFTER baseline admission and propagates unknown callback/programmer exceptions. No canonical/reference/task generates a numeric public baseline and no generated root is passed as successful public verification evidence.

## Exact closure, manual sizes and source limits

Project-source closure is exactly four files: oracle/p15/iv63_exact.py -> oracle/p15/quantization_authority.py -> readonly oracle/p15/decoder_authority.py -> readonly oracle/p13/generalization_authority.py. Fixture JSON and this note are data/prose, not modules. Stdlib includes fractions, pathlib, types, importlib.util, sys, json, struct and check-only copy/subprocess; readonly IV59 also defines _pydecimal/isqrt support, which IV63 does NOT invoke. No NumPy, TS parser, exp/sqrt/native reference/admission, old59/54 kernel/verifier/check, native floating arithmetic gold, tolerance, ideal-quotient shortcut or producer output authority.

Manual successful-public size formulas: G groups,H nonzero groups,M cells in nonzero groups. Helper frames62+3G+H; root63+3G+H; tensors55+7G+4H; tensor cells302+12G+3H+5M; helper aliases247+9G+3H+4M; root outputs279+9G+3H+4M; helper/root texts20/23. Default root67/tensors66/cells347/outputs315/texts23. Globalzero66/62/314/288/23; per-outputbothnonzero71/77/362/327/23; mixed70/73/344/312/23; bothzero69/69/326/297/23. These are manual source expansions, NOT executed counters. Private FIRST ledger totals remain 181+G+5H+6M:223 globalnonzero,182 globalzero,229 bothnonzero,206 mixed,183 bothzero. No runtime measurement is inferred.

Fixed scope: six row-feature weights, three inputs, two outputs; bits2/3/4/8, mode0/1, clip[1/4,4], W/x[-4,4], public RNE[-512,512], quotient proof<=510, zero elementary-native calls. No packed storage, hardware speed/RAM claim, quantized transformer, model-quality theorem, sqrt/norm/relative denominator, training, benchmark or optional framework. No shared fix is requested by this bounded source inspection. Owner must integrate and validate actual TS/canonical parity and supplied-baseline mutation hooks after FluxGeo clearance. This packet does not certify other lanes, JS runtime objects, imports, syntax or any executed result.

SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED applies to this bounded textual/manual review only; the owner chapter source gate remains pending. All checks UNRUN: imports/cache/CLI/optimized probes, JSON/AST/parser/runtime discovery/counters, numerical scratch/Fraction/Decimal/NumPy/reference/oracle/fixture generation, checks/assertions/tests, TS/type/build/install/server/browser/screenshots/a11y/offline/benchmark/profile/training. Git/protected-tree integrity was not inspected. No source acceptance, chapter/exercise/Part increment or IV64 application; supplied source62/310/14 and runtime0 unchanged. Agents/spawn/resume/delegation/nesting/messages/goals0.

Bounded D2 packet saved and STOP. Completion tag applies ONLY to these four source files and their unvalidated authoring, never chapter acceptance or whole Book IV completion.

IMPLEMENTATION COMPLETE — UNVALIDATED — OWNER VALIDATION REQUIRED

## Parent E-CLI-1 source repair after D2 CLOSED

The parent found that the entry query catch classified every JSONDecodeError, including foreign parser/verifier exceptions, as declared JSON failure. The entry now captures the actual JSONDecoder decode/raw_decode code identities; strict_json converts ONLY actual parser-origin syntax errors to exact owned JSONFault and preserves foreign exception identity. run catches exact JSONFault or the actual generic Fault/SemanticFault classes with the five declared quantization/witness codes; unknown classes/codes escape. check_json_boundary retains real malformed-syntax rejection and adds its named injected(text)/1 hook with an immediate -O guard for foreign ValueError/JSONDecodeError/resource/interrupt identity. No terminal/aggregate dispatch edge, numerical graph, public metadata, report keys or ordinary-O policy changed. New parser constants hold actual decoder/code identities, not a numeric cache. This appendix supersedes the preceding historical direct-json.loads description. All checks UNRUN; final F/I bounded reread required.

## Parent F-IDENTITY-1 source repair after D2 CLOSED

Independent final reviewer F found the internal _expected_public catch accepted foreign Fault subclasses by code before they could reach the repaired CLI boundary. Parent adds exact actual Fault/SemanticFault/owned StoppedQuantization class plus declared-code admission at that internal conversion, preserving the real stopped-prefix branch. check_protocol now has a guarded foreign(value)/1 hook and local ForeignFault subtype; its saved marker must escape both root and evaluator verification before record comparison. No ordinary function arity, terminal edge, scalar graph or public metadata changes. All checks UNRUN; F/I bounded saved-source reread required.

## Parent F-IDENTITY-2 stopped-subtype pre-projection guard

The parent extends the same exact-known-class rule to _evaluate's earlier StoppedQuantization handler: a foreign stopped subtype must bare-reraise BEFORE reading evidence or calling projection. Otherwise malformed foreign evidence could replace its identity with a KeyError before the later exact-class gate. Existing check_protocol foreign/1 now loops over ForeignFault and ForeignStopped({}), both classes without own methods, and tests root/evaluator identity before projection/comparison. This deliberately empty foreign evidence is not a public numerical baseline. No new callable arity or terminal edge, numerical computation, report or schema change. All checks UNRUN; fresh bounded independent F2 source review plus I harness reread required.
