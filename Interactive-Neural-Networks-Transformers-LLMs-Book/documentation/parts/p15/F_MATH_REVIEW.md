# IV64 D — independent authority FIRST

This is a bounded independent SOURCE packet under signed p15f, after the supplied
IV63 checkpoint c7ab04ce5958f025f6e76c48f495ea513d038671. Source63/315/14,
runtime0. No IV64 producer, TypeScript, or canonical implementation was read
before this FIRST record. No project code or check was executed. No A inventory
or owner adoption has been observed. Public metadata matching is PENDING.

## Independent handwritten derivation, saved before producer reads

Raw order: B,L,T,D,M,Hq,Hkv,F,V,weightBits,kvBits; defaults
1,2,3,2,4,2,1,8,8,16,16. All eleven fields are VALUE, including
D=-0. Acquire the complete record before finite/domain checks. Validate every
finite value before any domain, then all domains before M/Hq and Hq/Hkv
sharing checks, then prefix. No inactive-field exemption at D=0.

Default d=4/2=2; J=1*2=2. Layer products are Q=16,O=16,K=8,V=8,
up=32,down=32. Their ordered sum is112. Tied vocabulary storage8*4=32;
two layers224; parameters256, weight bytes256*2=512, Cbase224+32=256.
Prefill dense scores1*2*2*3*3=36; allowed triangle1*2*2*6=24.
Prefill matrix work1*3*256+2*2*36=768+144=912 MAC.
K and V each1*2*1*3*2*2=24bytes; cache48.
Prefill scratch4*[1*3*(20+8+8)+2*1*2*3*3]=4*(108+36)=576;
accounted512+48+576=1136bytes.
Append1 at S4: scores16, base256+attention64=320MAC, cache64,
scratch4*(36+16)=208, accounted784.
Append2 at S5: scores20, MAC256+80=336, cache80,
scratch4*(36+20)=224, accounted816.
Increasing-j totals: scores16+20=36; MAC320+336=656;
prefill+append912+656=1568MAC; matrix FLOPs3136.
B2 doubles work/cache/scratch but weight remains512. MHA Hkv2:
J4, layer128, parameters288, weight576, cache96->160,total1728MAC.
8-bit payload halves chosen weight/cache without changing work.
D0: empty append rows, append totals0, final cache=prefill48;
no fabricated last-append evidence. For G3 selections stop immediately after
the third selection: D=G-1=2. D3 forwards one more row, S6 adds352MAC,
cache96,total1920MAC. These are different policies, not speed evidence.

Fixed untrained MLP inputs(1,0),(0,1),(1,1), W1 rows(1,-1),(1,1),
W2 rows(1,2),(-1,1). Every coordinate starts literal+0 and folds both
products in increasing feature order. Hidden linear rows(1,-1),(1,1),(2,0);
ReLU rows(1,+0),(1,1),(2,+0); Y rows(1,2),(+0,3),(2,4).
Hidden product pairs by row: [(1,+0),(-1,+0)],[(+0,1),(-0,1)],
[(1,1),(-1,1)]. Second-layer pairs: [(1,-0),(2,+0)],
[(1,-1),(2,1)],[(2,-0),(4,+0)]. RN(+0+-0)=+0;
the negative zero products are WORD evidence, not VALUE zeros.
Checksum starts+0: one-row folds1,3 ->3; three-row folds1,3,3,6,8,12 ->12.
Per row8 products,8 additions,2ReLU decisions; checksum/control/stores extra.
No sparse shortcut; no clocks, samples, milliseconds, or measured throughput.

## Scope and stop boundary

Only oracle/p15/systems_authority.py, oracle/p15/iv64_exact.py,
fixtures/p15/iv64.json, and this note may change. Read-only reusable closure:
IV59 decoder_authority generic Graph/RN/trace plus IV54 generalization_authority.
No production/canonical imports or IV64 producer reads are authorized for this
FIRST packet. Public verify/expected/helper metadata must fail closed until
actual A inventory is explicitly adopted by the owner; no generated positive
public baseline. Pending: full binding roles, exact public keys/prose/IDs,
frame/tensor inventories, capability capture convention, and direct stateful
run/inspect evidence. Checks will be SOURCE ONLY, UNRUN.

## Bounded final — saved D source, no full adoption

The human's continuation distinguishes a terminal ENOTFOUND from a source
judgement. I resumed by reading the actual saved FIRST and authority, preserving
both. The parent has recorded the actual63 SHA and narrowly adopted the unchanged
timing-work factory for its controller dependency ONLY. That does not adopt full
systems/root metadata. No IV64 TypeScript, A inventory, canonical source, or
producer record was read in this D packet, including after continuation.

Changed paths are exactly these four, under the requested absolute Book cwd:

- `oracle/p15/systems_authority.py`: independent bounded integer ledger, both
  scalar Fraction/RN toy previews, fail-closed public boundary, explicit checks.
- `oracle/p15/iv64_exact.py`: independent strict JSON/ordered-request CLI and
  explicit CLI/parser/loader check source.
- `fixtures/p15/iv64.json`: NINE literal manual cases (seven planner, two toy),
  explicitly PRIVATE FIRST evidence; no generated positive public baseline.
- `documentation/parts/p15/F_MATH_REVIEW.md`: preserved early FIRST plus this
  final arithmetic/source inventory and pending handoff.

Only plaintext reading and authorized literal source writes/patches occurred.
No Git, goals, app messages, agents, imports, project discovery, AST/parser or
counter execution, numerical scratch, Python/Fraction/Decimal/NumPy run,
reference/oracle/fixture generator, self-check, tests, TS/typecheck/build,
install/server/browser/screenshots/a11y/offline/benchmark/profile/training.
All executable checks below remain **UNRUN**, including syntax and JSON parsing.
Text inspection corrected a nonportable stdin redirect in check source and
extended actual stdlib JSON syntax-origin handling; neither was runtime-tested.
Zero nested agents, zero spawn/resume/delegation, no idle waiting.

## Independent counts and numerical limits

The actual private state guard accepts exact ordinary Python dicts as the JSON
analogue of the signed JS ordinary/null-prototype own-data-record boundary.
It captures all eleven fields, checks all finite binary64-range values first,
then raw-order domains, M/Hq, Hkv<=Hq, Hq/Hkv, and ASCII prefix LAST.
Direct Python ints exceeding the largest finite binary64 integer are rejected
before float conversion. Discrete D=-0 becomes VALUE0. Python cannot establish
JS descriptor/symbol/prototype behavior; direct producer tests remain pending.

The private IntegerGraph stores `id,kind,inputs,partials,output,unit`. Products
start integer1; ordered sums start integer0; quotient has exact divisibility.
Its production `save` checks every operand/partial/result is an ordinary
nonnegative int below2^53. The per-step K/V bytes and matrix work are computed
separately, then summed. Dense computed score cells and allowed causal cells
remain distinct. Each appended row is actually calculated in increasing j;
score and MAC aggregates are saved alongside separately derived closed forms.
D0 has computed empty-fold0 aggregates, final=prefill cache, an absence reason,
and no invented last-append row. All counts and role/control/index numbers are
VALUE, including integer-looking floats supplied by JSON.

The seven planner literal cases cover default/G3-selection-boundary, B2, MHA,
8-bit payload, D=-0, D3 materializing the last G3 selection, and the upper
scenario. Default complete phase anchors are saved in the fixture, including
K24+V24/cache48, first append32+32/cache64, second40+40/cache80;
MAC912,320,336, append656,total1568,FLOPs3136; scratch576,208,224;
accounted1136,784,816. B2 gives final160,total3136 with weight512 shared;
MHA gives parameters288,weight576,final160,total1728; 8-bit gives weight256,
final40,total1568 without changing actual toy dtype or arithmetic. D0 total912,
D3 total1920/cache96 differ by the disclosed last352MAC at history6.

Manual maximum proof, not an enumerator: J<=M and Hq*d=M. Thus layer weights
A<=4*M*M+2*M*F<=2048; parameters/baseMAC<=512+4*2048=8704;
weight payload<=34816. Prefill tokenMAC<=4*16*8704=557056, attentionMAC
=2*B*L*M*T*T<=131072, total688128. Append history sum<=8*16+8*9/2=164;
baseMAC<=4*8*8704=278528; attentionMAC<=2*4*4*16*164=83968;
append362496; total1050624; matrixFLOPs2101248<2^22.
At upper B4,L4,T16,D8,M16,Hq4,Hkv4,F32,V32,bits32/32: dense16384,
allowed8704,append10496 cells, cache32768->49152,growth2048bytes;
prefill scratch69632/accounted137216; last append scratch5376/accounted89344,
MAC47104 at S24. All graph intermediate products/partials also stay below2^22
under these domains. Count conventions omit non-matrix work and cannot imply
elapsed time, speedup, traffic, allocator/heap usage, or hardware bottlenecks.
The one-layer scratch expression is only the selected buffer ledger, not peak
memory. Metadata0 is fictional uniform-payload accounting, not a real-format
metadata or quantization-quality claim.

The two toy fixtures preserve every affine product and partial, including
negative-zero products, hidden linear/ReLU coordinates, Y, and checksum folds.
`toy_preview` recomputes each coordinate from literal+0 using increasing feature
product/add operations through readonly IV59 Graph and Fraction/RN primitives.
ReLU uses value>0 else literal+0. All toy inputs/weights/products/partials,
hidden values/Y/checksum/copies are float WORD, including integral-looking
values and +0. Input/shape/count indices are int VALUE. Hidden linear rows
(1,-1),(1,1),(2,+0), ReLU(1,+0),(1,1),(2,+0), outputs(1,2),(+0,3),(2,4).
Checksums3/12 have actual saved folds1,3 and1,3,3,6,8,12.
Each row has8 affine products,8 affine additions,2ReLU decisions,2checksum
additions:20 private semantic operations. One/three-row graphs have20/60,
combined80. This is an independent correctness graph, not A's trace inventory
or a claim about emitted machine instructions. Check source folds saved checksum
128times to384/1536; it does NOT simulate a timed run or certify repetitions of
A's stateful capability. No native sqrt/exp/log/clock/admission is called; there
is no `natives` public field or empty native witness. The generic Graph([])
constructor is used solely for its internal unused native cursor.

Manual source-size bound: the integer graph has23 operations before prefill,
13in its prefill phase,3cache-growth operations,15per appended row, and17after
the append loop:56+15*D operations, hence56/86/176at D0/default/D8. Both fixed
toy graphs add80, so the private packet has at most256semantic operations.
This is a handwritten count of this independent source, not an executed counter
or an A frame/tensor inventory. Only at most8small append records are allocated;
no hypothetical planner-sized neural storage or timing history is allocated.

## Actual modules, declarations, caches, and arities

Arity notation below is REQUIRED/MAX positional arguments, excluding implicit
`self`. An inherited constructor is identified explicitly. This is a manual
source inventory, not a parser/counter result. No dynamic signatures were read.

Project closure is exactly FOUR source files when entered through the CLI:

`oracle/p15/iv64_exact.py -> oracle/p15/systems_authority.py ->
oracle/p15/decoder_authority.py -> oracle/p13/generalization_authority.py`.

The CLI may also stage the two readonly support files before staging systems.
No other project module is loaded. Cache keys are exactly
`book_iv_oracle_p13_generalization_authority`,
`book_iv_oracle_p15_decoder_authority`, and
`book_iv_oracle_p15_systems_authority`. The entry itself is `__main__` when
invoked as a script, or its caller-selected import name; no additional fixed
entry cache name is claimed. Standard-library imports do not enlarge this
project closure. The readonly IV59 module physically imports its existing
stdlib Decimal support, but no Decimal/native reference/old task/check function
is invoked by IV64. IV59 PublicTrace is not called while public metadata is
pending. Both readonly project files remain untouched.

`systems_authority.py` declares:

| Function or method | Required/max |
|---|---|
| `_module_file`, `_guard_modules` | 2/2 each |
| `_support_module` | 0/0 |
| `InputFault.__init__(code,field,stage)` | 3/3 |
| `known_fault` | 1/1 |
| `_require(condition,reason,code=...)` | 2/3 |
| `_finite` | 2/2 |
| `raw_state`, `_prefix` | 1/1 each |
| `IntegerGraph.__init__` | 0/0 |
| `IntegerGraph.save(identifier,kind,inputs,partials,output,unit)` | 6/6 |
| `IntegerGraph.product`, `IntegerGraph.total` | 3/3 each |
| `IntegerGraph.quotient` | 4/4 |
| `_phase(...,dense=None)` | 9/10 |
| `_planner` | 1/1 |
| `_affine` | 4/4 |
| `toy_preview` | 1/1 |
| `mechanisms(value,prefix='systems')` | 1/2 |
| `expected_public`, `verify` | 2/2 each, always pending |
| `_expect_error(kind,action,marker=None)` | 2/3 |
| `_expect_fault`, `_subset` | 2/2 each |
| `_changed_word` | 1/1 |
| `check_primitives`, `check_raw_guards` | 0/0 each |
| `check_hand_anchors` | 1/1 |
| `check_whole_binding(state,record)` | 2/2 |
| `check_public_mutation(state,record,mutate)` | 3/3 |
| `check_pending_binding` | 0/0 |
| `check_loader_contract(load,entries)` | 2/2 |
| `check_loader_identity` | 0/0 |
| `self_check(fixture)` | 1/1 |

New production classes here are InputFault and IntegerGraph. Additional local
check-only declarations: `check_primitives.Impostor` inherits Fault constructor
2/2, `unknown(*args)` has0/unbounded; `check_pending_binding.Untouchable` inherits
object constructor0/0 and declares `__deepcopy__(memo)`1/1, plus `callback`1/1;
`check_loader_contract.Loader` inherits object constructor0/0 and declares
`exec_module(module)`1/1; its other local helpers are `restore`0/0, `clear`0/0,
`event(stage,name)`2/2, `specification(name,path)`2/2, `creation(spec)`1/1.
Every declared check-only method/helper starts with the synchronous optimized-mode
guard; classes with no new methods inherit the stated constructor.

`iv64_exact.py` declares:

| Function or method | Required/max |
|---|---|
| `_module_file`, `_guard_modules` | 2/2 each |
| `_authority_module` | 0/0 |
| `JSONFault.__init__(reason)`, `RequestFault.__init__(reason)` | 1/1 each |
| `_pairs`, `_constant`, `_integer`, `_floating` | 1/1 each |
| `read_json`, `failure`, `verify_request`, `main` | 1/1 each |
| `run` | 0/0 |
| `check_cli_contract`, `check_loader_identity` | 0/0 each |

New production classes are JSONFault and RequestFault. `read_json.wrapped`1/1
and its returned `invoke`1/1 are production parser hooks and intentionally remain
active under -O. Local check-only classes: ForeignSyntax inherits stdlib
JSONDecodeError constructor3/3; ForeignJSONFault inherits JSONFault1/1;
ForeignInputFault inherits InputFault3/3; ForeignDecoder declares constructor
0/0 positional plus arbitrary `**hooks`, and `decode(source)`1/1.
Other local check-only functions are `unknown(value)`1/1 and `forbidden(*args)`
0/unbounded, both with immediate optimized-mode guards.

Aliases are NOT new declarations: systems `Fault`, `word`, `rn`, `bit_exact`
are declared in readonly IV54. Their required/max arities are Fault constructor
2/2, word1/1, rn1/2, bit_exact2/3. The readonly exact recognized
SemanticFault constructor is3/3. CLI `Fault` is the same IV54 class by identity.
Actually used readonly IV59 Graph methods are constructor1/1, save4/4, op4/4,
relu2/2, finish0/0. Its scalar1/2, fraction1/1, negative1/1, primitive3/3 reach
readonly IV54 require2/3, binary641/2, finite2/2 and RN/word. The Fraction alias
used for RN tie anchors is the stdlib class, not a new project authority.
No old decoder, generalization, native-admission, or legacy self-check task is
used as an IV64 proof.

## Actual boundary and direct-check graph — SOURCE ONLY

`run/0 -> main/1`. Ordinary `--verify JSON|-` reads JSON, then
`verify_request/1 -> verify/2 -> expected_public/2 -> Fault(BINDING_PENDING)`.
The exact ordered envelope is `state,record`; no extras or reversed order.
Malformed envelope raises the exact local RequestFault(INVALID_REQUEST).
`failure/1` permits only exact JSONFault/INVALID_JSON, exact
RequestFault/INVALID_REQUEST, or authority `known_fault/1`; subclasses and
unknown codes escape by identity. Its diagnostic record has exactly ordered
`status,chapter,code,reason`, with status `verification-failed`, chapter `IV-64`.
This is a CLI rejection diagnostic, not an adopted producer schema/verdict.
Misuse/no args returns2. Pending/known query rejection returns1. Only the
explicit successfully completed bounded self-check would return0. Nothing was
invoked in this packet.

Actual parser syntax is normalized to owned JSONFault ONLY if exact stdlib
JSONDecodeError, outside a failing hook, with the actual source object and a
terminal stdlib decoder/object/array/string syntax-origin code object.
Duplicate keys/nonstandard constants and lexical numeric bounds are deliberately
owned JSONFaults. Integer digits are capped locally at309; no interpreter-wide
limit changes. Integer -0 and floating -0.0 preserve negative WORD zero on input.
Overlarge integers and exponent overflow reject before any public binding.
Unrelated JSONDecodeError, ValueError, resource failures and subclass objects
escape unchanged. Parser-hook exceptions are marked before rethrow, so an
otherwise identical JSONDecodeError from a hook cannot masquerade as syntax.

`main(['--self-check'])` begins an immediate `if not __debug__: raise RuntimeError`
BEFORE fixture I/O or captures. It reads the literal fixture then calls:

1. `systems.self_check/1 -> check_primitives/0` (WORD/VALUE zero separation,
   RN ties/subnormal, finite distinct mantissa-bit mutation including maximum
   magnitudes, unknown/subclass gates and unknown primitive identity).
2. `-> check_raw_guards/0` (complete boundary/precedence, D0 inactive-field
   validation, GQA mapping and toy row guards).
3. `-> check_hand_anchors/1 -> _subset/2` (all nine cases, complete affine
   product/partial WORDs, operation counts and independent append equalities).
4. `-> check_pending_binding/0 -> check_whole_binding/2 and
   check_public_mutation/3`: ACTUAL supplied baseline via verify comes FIRST,
   before copy/traversal/roles/callback. Pending faults therefore touch no
   candidate. Mutation checks cannot mistake BINDING_PENDING for rejection of
   an admitted baseline. No generated positive public baseline exists.
5. `-> systems.check_loader_identity/0 -> check_loader_contract/2`.
6. Back in CLI main: `check_cli_contract/0` exercises both literal/stdin request
   paths, usage2, exact envelopes, known pending diagnostics, parse bounds,
   duplicate/syntax cases, all four failing parser-hook kinds, foreign decoder,
   unknown/resource/subclass identity and absence of implicit self-check calls.
7. `-> CLI.check_loader_identity/0 -> systems.check_loader_contract/2` for the
   full three cached support/authority entries.

`_expect_error/2..3` and `_expect_fault/2` are eager synchronous check helpers.
EVERY new check-only entry/helper/hook/method/aggregate has its own first-statement
optimized-mode guard, including mutation, cloning, loader callbacks and local
hooks. None is a generator. Production raw/require/RN/mechanisms/parser/query
paths contain no assertion dependence and stay active under -O. No grader is
duplicated; actual chapter grade/public binding remains pending.

Both new loaders guard ALL incumbent presence/None/real-file/dependency identities
before spec callbacks, recheck all entries after spec and module creation BEFORE
staging, validate the created module's real file, and recheck after execution.
They stage dependencies in order; decoder._GENERIC and systems._BASE must have
exact cache identity. BaseException rollback removes only owned entries still
pointing to the exact staged objects, in reverse order. It preserves incumbent,
replaced, deleted and explicit-None entries. Check source covers cached collisions,
dependency mismatch, post-spec/post-creation current-slot and dependency changes,
invalid specs, unknown MemoryError/KeyboardInterrupt/SystemExit at each loader
stage, replacement/deletion/None preservation on rollback, and successful reuse.
No such loader or check was run here.

## Full binding still pending — precise STOP

The following require an actual A inventory AND explicit owner adoption of the
FULL systems/root surface. Narrow factory adoption does not settle them:

- Exact public systemsState/evaluateSystems/default/root/capture shapes and all
  keys/literals/reasons/order; complete root outputs and every collision-checked
  frame-output alias; root/helper/expected/captured-fault/report binding forms.
- Exact frame6/tensor7 inventories, IDs, labels, equations, explanations, roles,
  axes/shapes/dtypes/provenance/precision, integer metrics, WORD copies and all
  alias paths; default/D0 omission reasons and whole trace/tensor budgets.
- Exact createToyWork inspect capture convention; detached immutable saved
  evidence, unavailable-before-run, run/inspect repeat behavior, private-buffer
  and no-clock/no-allocation source tests. Callable capabilities are never JSON
  numerical witnesses. Parent controller/stateful timing tests remain parent-owned.
- Full valid and stopped-fault helper/root binding against supplied ACTUAL records,
  exact class/code gates before stopped evidence, and complete role-based
  adversarial mutation inventory with baseline-first admission. The finite-word
  mutation primitive is authored; public role/path discovery is intentionally
  absent until adopted metadata exists.
- The actual root7/expected4/helper4/captured-fault4/rejection4 binding inventory,
  full unknown-exception/optimized-mode cases against that adopted surface, and
  all source-level canonical/producer parity review. No public success verdict,
  fake zero-native witness, timing evidence, or metadata guess substitutes for it.

No shared/protected-source repair is requested. The next D binding packet must
start from this saved FIRST, the eventual complete A inventory and actual owner
adoption, without discarding the independent graph/fixtures. No IV64 acceptance
increment, no IV65 application, no timing/benchmark claim. Supplied progress stays
source63/315/14,runtime0; Part XV remains IN_PROGRESS.

Bounded static source inspection only: **SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED**.
All checks UNRUN. Public whole binding PENDING. **STOP.**

**IMPLEMENTATION COMPLETE — UNVALIDATED — OWNER VALIDATION REQUIRED**

This completion tag applies ONLY to the bounded D independent FIRST packet.

## D2 binding FIRST — 2026-10-23, saved before A producer reads

Predecessor Bacon is human-reported COMPLETE+CLOSED. This packet preserves the
entire independent FIRST above and its nine literal fixtures. FULL signed
F_OWNER_DERIVATION and F_OWNER_ADOPTION have now actually been read; adoption
supersedes the earlier pending-public-metadata stop, not the independent math.
No canonical IV64 source has been read or imported. No code has been executed.

D2 will extend the private ledger before serializing public metadata: ordered
public factors and partial sums must be saved independently, including the
producer's distinct Q,K,V,O,up,down parameter order, phase cache folds, append
folds, and both complete toy inspections. Only then may literal A metadata bind
root5/fault3/helper4/full trace/summary/aliases/inspection15. The one-run factory
capture is rows/checksum/inspection, never the callable capability. Supplied
actual baseline admission precedes every traversal/copy/role/callback.

The current loaders check paths and dependency membership only. D2 must add
source/code/function/module/cache identity certificates and reject changed or
lookalike declarations, preserving legitimate preexisting readonly modules and
owned reverse rollback. This is a source-contract check, not hardware attestation.
Parser normalization remains actual-origin-only; exact owned class plus known
code must precede diagnostics or stopped-evidence projection. All new named
check entries/hooks retain immediate synchronous optimized-mode guards.

Scope remains exactly systems_authority.py, iv64_exact.py, iv64.json and this
note. Every check is UNRUN; no timing, acceptance increment, IV65, Git, app
message, goals or delegation. The final inventory will describe actual authored
code and precise limits, replacing the historical pending inventory above.

## D2 FINAL binding — saved source, all validation UNRUN

This section supersedes the historical FIRST-only pending-public-inventory STOP
above. The independent FIRST derivation, seven planner fixtures and two toy
fixtures remain intact. Actual A systems.ts, iv64.ts, timing-work.ts and its
published inventory were read only AFTER that saved FIRST and actual signed
F_OWNER_ADOPTION. No canonical IV64 implementation was read or imported.
The supplied predecessor Bacon closure and actual63 SHA remain human/owner
coordination evidence, not a fresh Git observation. Current source63/315/14,
runtime0 is unchanged. This bounded packet does not accept IV64 or open IV65.

Changed files are EXACTLY:

- oracle/p15/systems_authority.py
- oracle/p15/iv64_exact.py
- fixtures/p15/iv64.json
- documentation/parts/p15/F_MATH_REVIEW.md

All writes used the authorized absolute sibling Book root and escalation. No
relocation or write to canonical source, readonly IV59/54, protected IV08/25,
Books I–III, parent timing/tests/UI, registry or any other path occurred.
No project import, execution, discovery, AST/parser/counter, numerical scratch,
Fraction/Decimal/NumPy calculation, reference/oracle/fixture generation, test,
syntax/JSON validation, TS/typecheck/build/install/server/browser/screenshot,
a11y/offline/benchmark/profile/training was run. Source certificates, parser
hooks and the subprocess optimized-mode campaign below are authored code ONLY;
none was invoked. No clocks, native elementary functions or timing evidence.
No Git, goals, app messages, spawning/resuming/delegation or idle polling.
Zero nested agents. Only plaintext reads, manual mathematics and literal edits.

### E-01 adopted without a schema change

FULL signed E-01 addenda in BOTH F_OWNER_DERIVATION and F_OWNER_ADOPTION were
actually read. There are TWO increasing-j aggregates: score cells and total
matrix MAC. Each row separately saves base, score and message MAC components;
closed-form component totals are computed independently. There is no third
increasing-j component fold or cache-growth fold. No field, schema or count was
added to the adopted producer inventory. The default rows retain
256+32+32=320 and 256+40+40=336, actual MAC fold320,656, score fold16,36;
closed components512,72,72, ordered partial584 and final656. Binding compares
every component, factor and partial, not only656.

### D-PUBLIC-1 — corrected before this final STOP

The parent's concrete finding was valid: the old _public_fault reused general
known_fault and could turn harness INVALID_REQUEST into a forged captured helper
success. The saved correction separates the gates. General known_fault remains
broader for CLI rejection; public conversion accepts ONLY exact InputFault with
a modeled code/stage/field combination, or the exact readonly generic Fault for
trace INVALID_INPUT/NONFINITE/UNSUPPORTED_SIZE. No generic SemanticFault is
needed as a producer return in this bounded fixed graph; an independent RN
failure remains a rejection. Foreign classes, subtypes, unknown codes and
nonpublic INVALID_REQUEST/INVALID_WITNESS/ZERO_DIVISOR escape as the SAME object
BEFORE str conversion, stopped trace snapshot, fault dictionary or verdict.
Known codes themselves must be actual strings.

Two literal harnessRejections preserve forged records for calls=1 and wrong
ordered call6. check_public_contracts verifies that neither can be admitted.
Its NoProjection snapshot hook must never be touched by each injected exact
Fault marker with INVALID_REQUEST/INVALID_WITNESS/ZERO_DIVISOR; both
expected_public and verify must rethrow that exact marker. Invalid InputFault
stage/code/field combinations and an unmodeled SemanticFault also escape.
CLI source separately requires exit1/verification-failed/INVALID_REQUEST for
both malformed harness inputs, never exit0/verified-expected-helper-fault.
Ordinary duplicate/nonfinite/cap trace failures remain modeled: regression
source retains the entire prior collector (one/one/512 frames respectively),
including the first negative-zero output. ALL these regressions are UNRUN.

### Saved independent arithmetic before literal metadata

The original IntegerGraph/_planner and Fraction/RN toy_preview were retained.
_capture_counts extends independent integer evidence with every actual public
factor/intermediate and ordered partial before metadata serialization. It saves
Q,K,V,O,FF1,FF2 products/partials16,24,32,48,80,112 (the original private FIRST's
different equivalent Q,O,K,V term arrangement remains historical private proof).
It separately saves both K/V factor chains, dense/causal actual and closed
counts, all scratch partials, each MAC component/partial, both actual append
folds and closed components. This is an independent exact integer ledger, not a
TS parser/import, canonical gold or replay of rounded output totals.

Every new public-count ledger operation stores exact inputs, partials and result
before projection. Its manual ledger size is94+2*T+35*D: default170, D0/T3=100,
upper406. Products/sums are binary64-exact integers below2^22 under the signed
bounds, checked by production IntegerGraph.save against2^53 and authored upper
fixtures. The original FIRST private graph bound56+15*D remains unchanged.
Both fixed toy graphs add80 primitive records (20 per row across four preview
rows). Thus a full new public capture has at most486 private semantic records.
These are handwritten source counts, not an executed counter or CPU instruction
inventory. Mapping/loop/index/shape/source-count operations are separate.

_inspection only flattens saved FIRST operands/products/partials/hidden/Y and
checksum folds into inspection15. It performs no floating product, sum, ReLU or
checksum replay. _toy_projection/_projection/_texts copy those saved numbers and
literal adopted metadata. Only integer dimension/index/operation/source-count
work occurs during serialization. No planner-sized neural tensor, clock,
warmup, repeated timed work or native witness exists.

Manual default and upper worksheets in the FIRST still apply. The fixture now
also has12 complete ordered default frame-output anchors (six parameters,
prefill cache/scratch/MAC, two append rows and appendClosed), eleven literal
public boundary/trace examples and the two forged harness rejections. These are
handwritten examples, not generated actual producer baselines. The large trace
integer spelling1000000000000000100 deliberately rounds to the corresponding JS
binary64 word; normalization checks finite scope BEFORE float conversion.
No IV54 comparator or RN rule was weakened.

### Exact adopted public boundary and inventories

Whole ordered binding covers root5/fault3/helper4/frame6/tensor7/inspection15,
all31 root primary outputs (29 helper summary fields plus frames/tensorCount),
every actual frame alias, all29 texts, all tensor provenance/axes/shape/dtype/
precision and all absence/assumption/error prose. No optional or partial witness.
Exact strings and ordered keys are literal in the owned source, transcribed
from actual adopted A source after independent numerical capture was saved.

Only exact recognized selector keysets dispatch; selector property order itself
is unrestricted. Extra/missing/unknown helpers and raw11-plus-helper route to
ordinary raw validation. DEFAULT_IV64 returns raw11; systemsState returns raw11
or {error}; evaluateSystems returns {result:{state,summary,tensors,texts},trace}
or modeled {error,trace}; systemsTrace returns the full {outputs,steps} collector
or modeled {error,trace}. Its harness call6 shape errors are CLI rejections as
corrected above. createToyWork capture is EXACT {rows,checksum,inspection} AFTER
one completed unit, not the callable factory capability; factory guard faults
have {error}. No new CLI mode or public API was introduced.

External trace numeric operands are WORD, including integer-looking spellings.
Readonly IV59 _trace_calls/PublicTrace/_entries/_plain/_trace_exact preserve
numeric-key ordering, detached collection, legacy __proto__ alias omission,
collision-last-assignment and finite-before-cap; actual partial collectors are
compared in full. Production type/class/code gates precede stopped evidence.
All other toy floating operands/products/partials/zeros/hidden/Y/checksum and
copies are WORD. Planner/shape/index/count/metadata/WorkCounts are VALUE,
including D=-0. Prefix remains last after every raw domain/sharing guard.

Root success has exact ordered7 status,chapter,scope,frames,tensors,outputs,texts;
status verified/scope complete-ordered-public-record. Expected root fault has
ordered4 status,chapter,scope,code; verified-expected-fault /
complete-unavailable-record. Helper success has ordered4 status,chapter,scope,
helper; verified-helper / complete-ordered-public-helper. Captured modeled
helper fault has ordered4 status,chapter,scope,code;
verified-expected-helper-fault / complete-captured-helper-fault. CLI rejection
has ordered4 status,chapter,code,reason; verification-failed, chapter IV-64,
exit1. Unknown object identities escape rather than becoming any such record.
Misuse/no arguments is exit2. Valid bound root/helper or expected modeled fault
is exit0, after complete binding. An explicit self-check completion is separate
from actual producer-capture validation and chapter acceptance.

Manual adopted bounds: helper67+Hq+T+3D/root68+Hq+T+3D frames;
tensors33 for D>0,32 for D0; tensor cells353+Hq+3T+34D;
root aliases243+Hq+2T+38D; root outputs274+Hq+2T+38D; texts29.
Default root79/33/432cells/358outputs; upper112/33/677/614;
D0 default73/32/364/282. Largest tensor144 cells, dimension27, rank4.
D0 omits AppendRows/last-append detail, keeps zero append aggregates and copies
prefill final cache/scratch with the exact absence reason. Both real fixed
correctness previews remain present. Counts are not allocations or timings.

### Actual declaring functions and required/max arities

This is a manual inventory of the SAVED source, excluding implicit self. No
signature introspection, AST or source counter was run. Aliases are not new
declarations. Unbounded means actual *args or **kwargs, not an optional API.

systems_authority.py production declarations:

| Declaration | Required/max positional |
|---|---|
| _module_file, _source_identity, _guard_modules | 2/2 each |
| _support_module | 0/0 |
| InputFault.__init__ | 3/3 |
| known_fault | 1/1 |
| _require | 2/3 |
| _finite | 2/2 |
| raw_state, _prefix | 1/1 each |
| IntegerGraph.__init__ | 0/0 |
| IntegerGraph.save | 6/6 |
| IntegerGraph.product, IntegerGraph.total | 3/3 each |
| IntegerGraph.quotient | 4/4 |
| _phase | 9/10 |
| _planner | 1/1 |
| _affine | 4/4 |
| toy_preview | 1/1 |
| mechanisms | 1/2 |
| _capture_counts | 1/1 |
| _capture_counts.multiply/add/divide | 2/2 each |
| _capture_counts.capture | 4/4 |
| _capture_counts.cache | 2/2 |
| _capture_counts.scratch | 4/4 |
| _inspection | 1/1 |
| _tensor | 6/6 |
| _texts | 2/2 |
| _toy_projection | 3/3 |
| _projection | 5/5 |
| _helper_selector, _public_fault | 1/1 each |
| expected_public, verify | 2/2 each |

systems_authority.py explicit check declarations:

| Declaration | Required/max positional |
|---|---|
| _expect_error | 2/3 |
| _expect_fault, _subset | 2/2 each |
| _changed_word | 1/1 |
| check_primitives, check_raw_guards | 0/0 each |
| check_hand_anchors | 1/1 |
| check_whole_binding | 2/2 |
| check_whole_binding.reverse_fields | 1/1 |
| check_public_mutation | 3/3 |
| check_baseline_first | 0/0 |
| check_baseline_first.callback | 1/1 |
| check_loader_contract | 2/2 |
| check_loader_contract.restore/clear | 0/0 each |
| check_loader_contract.event/specification | 2/2 each |
| check_loader_contract.creation | 1/1 |
| check_loader_identity, check_declaring_identity | 0/0 each |
| self_check | 1/1 |
| _leaves | 1/2 |
| _at | 2/2 |
| _replace | 3/3 |
| check_public_contracts, check_actual_packets | 1/1 each |
| check_public_contracts.broken | 0/0 |
| check_public_contracts.rejected_calls | 2/2 |
| check_primitives.unknown | 0/unbounded positional |

New production classes are InputFault and IntegerGraph. Local check classes:
Impostor inherits readonly Fault constructor2/2; Untouchable inherits object0/0
and declares __deepcopy__1/1; Loader inherits object0/0 and declares exec_module
1/1; ForeignInput inherits InputFault3/3; NoProjection inherits readonly
PublicTrace constructor0/0 and declares snapshot0/0. Every newly declared named
check helper/hook/method has its own immediate synchronous optimized-mode guard.
No check helper is a generator. Inline anonymous callbacks execute only after
their guarded explicit entry; they are not hidden query/import checks.

iv64_exact.py declarations:

| Declaration | Required/max positional |
|---|---|
| _module_file, _source_identity, _guard_modules | 2/2 each |
| _authority_module | 0/0 |
| JSONFault.__init__, RequestFault.__init__ | 1/1 each |
| _pairs, _constant, _integer, _floating | 1/1 each |
| read_json | 1/1 |
| read_json.wrapped, read_json.wrapped.invoke | 1/1 each |
| failure, verify_request, main | 1/1 each |
| run, _entry_identity | 0/0 each |
| check_cli_contract, check_loader_identity | 0/0 each |
| check_declaring_identity, check_optimized | 0/0 each |
| check_cli_contract.unknown | 1/1 |
| check_cli_contract.forbidden | 0/unbounded positional |

New production classes here are JSONFault and RequestFault. Local check classes:
ForeignSyntax inherits JSONDecodeError3/3; ForeignJSONFault inherits JSONFault1/1;
ForeignInputFault inherits InputFault3/3; ForeignDecoder declares __init__0/0
positional plus arbitrary keyword hooks, and decode1/1. Their newly declared
methods/hooks start with the immediate optimized-mode guard. Parser wrapped/
invoke are production hooks, intentionally active under -O. The authored child
-O source uses loops and anonymous closure cells, with no additional named
checker declaration or project source module.

Readonly aliases/reuse: Fault is declared in IV54 (constructor2/2), word1/1,
rn1/2, bit_exact2/3, SemanticFault3/3. IV59 Graph constructor1/1/save4/4/op4/4/
relu2/2/finish0/0, primitive3/3, scalar1/2, fraction1/1 and negative1/1 reuse
IV54 require2/3, binary641/2, finite2/2 and RN. IV59 PublicTrace constructor0/0,
add6/6,snapshot0/0; _trace_calls2/2,_trace_number2/2,_trace_exact2/3,_entries1/1,
_plain1/2,_frame6/6. No old decoder/generalization task, elementary reference,
native admission or legacy self-check is used as an IV64 proof.

### Actual source certificates, closure and caches

Project closure remains FOUR files:

iv64_exact.py -> systems_authority.py -> readonly decoder_authority.py ->
readonly p13/generalization_authority.py.

Fixed sys.modules keys are book_iv_oracle_p13_generalization_authority,
book_iv_oracle_p15_decoder_authority and book_iv_oracle_p15_systems_authority.
The entry uses __main__ for script use or its legitimate caller-selected module
name. The authored -O child uses caller name iv64_optimized_entry for that SAME
entry file; this does not add a fifth project source module. Stdlib imports,
including IV59's unused existing Decimal support, do not enlarge the project
closure. No Decimal/native/old task is called. There are no canonical imports.

Both owned loaders validate ALL cache incumbents including explicit None before
any spec callback, again after spec and module creation, and after execution.
They check actual ModuleType, cache/module name, resolved __file__/spec origin,
spec name/loader, dependency membership AND every required Fault/require/RN/word/
comparator alias by identity. A fresh module's real file/spec is checked BEFORE
staging. Legitimate preexisting readonly modules are reused without rewriting.

_source_identity compiles actual source bytes ONLY when later authorized code
runs; no compilation happened here. It compares each declared top-level function
and each declared class method with the corresponding source code object,
including nested code equality and every nested declaring real-file path.
Actual functions must have that module's globals and declaring __module__.
Then _DECLARATIONS pins source bytes, actual function/code/default/kwdefault/
closure object identities and class/base/MRO identities for that module.
Subsequent source, function or code changes and copied-file lookalike module
namespaces reject. This exceeds a __file__/_GENERIC/_BASE membership check;
it is source-contract identity validation, not a process/security/hardware
attestation against arbitrary interpreter mutation.

The CLI also checks its own actual registered entry module/source declarations
at verify_request; only its own real __main__ namespace may lack an import spec.
No arbitrary cached support module gets that exception. Each loader catches
BaseException only to remove owned staged entries in reverse, and only when the
cache still points to that exact owned object. Replaced/deleted/None/preexisting
entries remain. Owned identity certificates are removed on failure; loader
checks restore both sys.modules and their original private certificate cache.
Unknown resource/loader exceptions retain the original object.

Authored check coverage includes every incumbent None/wrong file, all spec/
creation current/future/dependency slot changes, malformed None/name/origin/
loader specs, malformed created modules, MemoryError/KeyboardInterrupt/SystemExit
at each loader stage, replacement/deletion/None preservation on rollback,
successful reuse, copied same-path namespaces, same-code replacement function
and changed code objects. Readonly generics were not rewritten.

### Direct query/check graph and precise remaining limits

Ordinary run0 -> main1 -> read_json1 -> verify_request1 -> _entry_identity0 ->
verify2 -> expected_public2 -> independent capture -> complete projection ->
IV59 _trace_exact -> adopted verdict. No import/helper/require/query/verify path
invokes a check. Production guards remain active under -O. read_json normalizes
ONLY exact stdlib syntax with the actual source object, pinned real decoder
class and terminal stdlib syntax-origin code, excluding failed hooks. Local
309-digit bound, -0, finite-before-conversion, duplicates/constants and unknown/
subtype/resource identity handling remain active. CLI failure has its broader
exact-class/known-code gate, distinct from corrected modeled public conversion.

Explicit main(['--self-check']) first refuses -O BEFORE fixture I/O/capture,
then reads the literal fixture and calls systems.self_check1:

1. check_primitives0 -> eager _expect_fault/_expect_error, finite WORD mutations,
   signed zeros, RN tie/subnormal anchors, exact class/code and resource identity.
2. check_raw_guards0 -> raw11 domains/order, D0 inactive checks, sharing, prefix,
   huge-int finite boundary and toy row guards.
3. check_hand_anchors1 -> _subset2 -> all preserved seven planner/two toy cases,
   complete products/partials/checksum words and independent closed equalities.
4. check_baseline_first0 -> whole2/mutation3 with an untouchable supplied record;
   verify fails before copy/traversal/roles/callback.
5. check_public_contracts1 -> literal adopted examples, D-PUBLIC-1 forged harness
   rejections/identity-before-projection hooks, private extended capture anchors,
   trace finite-before-cap and complete stopped collector checks.
6. check_loader_identity0 -> check_loader_contract2, then
   check_declaring_identity0 -> actual source/function/code identity adversaries.
7. CLI check_cli_contract0 -> actual-origin parser hooks, syntax/duplicates/
   bounds, exact envelopes, valid literal/stdin helper and expected fault,
   malformed harness exit1, misuse2, unknown/subtype/resource identities and
   no implicit self-check; then CLI loader/declaration checks.
8. check_optimized0 is authored subprocess SOURCE: child -O loads the same four
   files, reconstructs every new named explicit checker and nested hook/method
   with inert arguments/closure cells, and requires the immediate RuntimeError
   before work. Ordinary literal helper verification and rejection stay active;
   explicit --self-check must refuse before fixture I/O. No child was launched.

Separate check_whole_binding2 and check_public_mutation3 require an ACTUAL
supplied baseline FIRST. They never call expected_public to manufacture their
positive input. After admission, the whole check traverses every scalar and
container, mutates each WORD with a guaranteed distinct finite mantissa-bit
word (including maximum magnitudes/signs), separately flips WORD zero signs,
accepts VALUE zero signs, and rejects missing/extra/reordered fields. Mutation
callbacks run only after baseline admission and deep copy. Faults counted as
mutation rejections must be exact known INVALID_WITNESS, not an unrelated fault.

check_actual_packets1 requires exactly13 labeled ACTUAL supplied positive
captures: default/D0/upper/B2/MHA/8bit/D3 roots plus DEFAULT_IV64, systemsState,
evaluateSystems, systemsTrace, and one-run toy1/toy3 helpers. It validates each
whole baseline and each label's real root settings/helper/preset, refusing a
fault packet masquerading as positive coverage. This aggregate is deliberately
NOT silently called with partial/generated positives by self_check. Actual
producer packets were not supplied or generated in D2; the campaign is UNRUN.

The parent-owned iv64-timing.test.ts actual source has separate factory lifecycle
checks (before-run inspect rejection, actual run/checksum and negative-zero
product, frozen detached inspection, next run/fresh inspection identity). D2
read that source but changed or executed none of it. A one-run JSON inspection
is arithmetic/copy evidence and cannot prove stateful private-buffer behavior,
allocation-free execution, genuine clock provenance or elapsed time. Direct
producer lifecycle/controller tests, full actual-capture parity, canonical/UI
integration and owner validation remain separate and UNRUN. No shared-source
repair or schema change is requested by this D2 packet.

Bounded static source inspection: **SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED**.
All syntax, parser, certificate, oracle, mutation, optimized-mode, canonical,
TS, UI and timing checks remain **UNRUN**. Parent must review the saved
D-PUBLIC-1 correction and the actual final sources before validation. No IV64
acceptance increment; no IV65 application; no timing claim. **STOP.**

**IMPLEMENTATION COMPLETE — UNVALIDATED — OWNER VALIDATION REQUIRED**

This completion tag applies ONLY to this bounded D2 independent binding packet.
