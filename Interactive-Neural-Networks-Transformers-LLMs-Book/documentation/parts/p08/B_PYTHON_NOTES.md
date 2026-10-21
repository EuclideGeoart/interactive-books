# Part VIII B — canonical Python source handoff

IMPLEMENTATION COMPLETE — UNVALIDATED — OWNER VALIDATION REQUIRED

SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED

## Exact ownership and authored inventory

Five files only, all in the authorized Book IV development worktree:

- `code/python/p08/position_reference.py` — exact defaults, strict full-state validation, shaped/detached tensor boundary, finite ordered trace records, CLI JSON boundary, file-relative protected p05 loader and known-fault adapter.
- `code/python/p08/iv34.py` — `DEFAULT_IV34`, `derive_iv34(state)`, executable CLI; actual two-path attention composition and permuted output comparison.
- `code/python/p08/iv35.py` — `DEFAULT_IV35`, `derive_iv35(state)`, executable CLI; actual learned gathers or sinusoidal pairs followed by scalar token additions.
- `code/python/p08/iv36.py` — `DEFAULT_IV36`, `derive_iv36(state)`, executable CLI; actual adjacent-pair rotations, separate relative-key path, both dot products and squared-norm evidence.
- `documentation/parts/p08/B_PYTHON_NOTES.md` — this handoff.

Count: four executable Python sources, three chapter entry points, one note; five authored files. No placeholders, dependency additions, shared edits, prior-Part writes or other-Book reads/writes. No test/fixture/oracle ownership assumed; D owns independent assurance. Raw wrappers and the full helper are meaningful educational source, with shaped NumPy storage and explicit Python-float arithmetic rather than a second attention implementation.

## Signed contracts and static findings

Read `AGENTS.md`, the master execution assignment and signed `documentation/dispatch/p08.md` completely. Incorporated the owner's pre-authoring correction: supported D=2 and D=4 both have first-pair frequency `base**0=1`; matched first-pair rotations agree. D=4 adds a second pair and divides scores by 2 instead of sqrt(2). Higher-pair frequencies in general depend on D. No algorithm/schema deviation.

After the independent source derivations, fully cross-read A's current `src/parts/p08/model/positions.ts`, `iv34.ts`, `iv35.ts` and `iv36.ts`. No signed numerical source discrepancy found. This is static inspection, not a runtime parity result. The review covered ordered defaults, all inactive scalar checks before semantic rejection, output key insertion order, ordered step identifiers and input/output keys, tensor identifiers/order/shapes/axes/dtypes/precision, and explicit arithmetic grouping. Educational labels/prose are explanatory and need not be textually identical across languages.

| Entry | Stored fields | Steps for supported states | Tensors |
| --- | --- | --- | --- |
| IV-34 | 20 | 93 | 31 |
| IV-35 | 33 | 19 sinusoidal / 25 learned | 5 |
| IV-36 | 12 | 14 at D=4 / 8 at D=2 | 7 |

These inventories are source counts, not observed execution results. Every result begins with the signed summary aliases and then contains every flattened step output. No partial outputs/steps/tensors escape a known numerical fault. Every saved numerical record is finite; tensors use dense detached lists with precision 8, float64 except explicit int32 indices and preserved child boolean masks. No partial lesson state is attached to a step.

IV-34 packs a complete canonical 33-field child state from p05 defaults, fixes unmasked mode/validity/shift and dimensions, and replaces active token/weight fields. It calls unchanged `derive_iv25`, retains all 37 steps per child including setup, prefixes every child record, and clones tensor metadata without changing provenance or precision. Derived inputs remain within p05's [-4,4] boundary. Child unavailable code/reason becomes the same outer unavailable result; unexpected programming/import errors are not fabricated into a numerical success.

The helper resolves only sibling p05 paths from its own `__file__`. It temporarily binds both `attention_reference` and `value_reference` while loading the original IV-25 wrapper, so `value_reference` sees exactly that file-loaded attention module. A `finally` restores any previous module bindings, including the originally absent case. No working-directory assumption or another Book import is introduced. Each p08 wrapper also loads its own helper from `__file__`, supporting absolute-script execution or file-based import from arbitrary cwd. This intended import behavior has not been executed.

IV-35 validates the entire learned table even in sinusoidal mode and base even in learned mode. A learned position 4..8 yields `UNSUPPORTED_SIZE`; no wrapping/clamping or invented table rows. Base=1 remains supported. All six sinusoidal pairs (or twelve lookups) precede all twelve additions.

IV-36 validates q2/q3/k2/k3 at D=2 before rejecting any odd width. It saves all Q rotations, all K rotations, all relative rotations at signed n-m, both complete pairwise dot paths, pair norms, then summary. Products and pair sums precede ascending running sums. Norm squares are explicit separate products; no fused/vector norm or dot reduction. Python saves the same repeated pure frequency value into the frequency tensor on each route; TS retains the Q-route copy. This does not change the signed arithmetic or tensor values. Real invariants never force a rounded residual to zero.

## Hand expressions used in wrapper comments

These are source derivations, not calculated serialized outputs or generated fixtures:

- IV-34: with a=1/sqrt(2), r=exp(a), unmasked row 0 is `(2r/(2r+1),(1+r)/(2r+1))`, row 1 reverses the coordinates, row 2 is `((1+r)/(2+r),(1+r)/(2+r))`. Permutation 4 compares with rows 2,0,1. With slot signals enabled, right row 0 is uniform and yields `(1,1)`; expected left row 2's second coordinate is `(exp(3a)+2exp(5a))/(exp(a)+exp(3a)+exp(5a))>1`. This establishes a concrete real counterexample while preserving exceptional cases such as identity permutation. Arbitrary permutation equivariance requires unmasked attention or a correspondingly permuted mask.
- IV-35: default frequencies are 1 and 1/100; position zero gives `(0,1,0,1)`. The comments show all default PE and Y rows as exact sine/cosine expressions. Learned defaults give `(1,0,0,0),(1,1,0,0),(0,1,1,0)`. Defined sinusoidal extension is not evidence of model generalization or injectivity.
- IV-36: one pair gives `(q0*k0+q1*k1)*cos(delta)+(q1*k0-q0*k1)*sin(delta)` at delta=(n-m)*omega. Defaults give `cos(2)+7*sin(2)+2*sin(.02)`, score divided by 2. Orthogonal rotations preserve real squared norms; actual rounding errors remain in records. The standard mechanism rotates Q/K, not V.

## Deferred owner verification and remaining risks

Each CLI accepts no argument for defaults, a complete replacement JSON object as its one argument, or `-` for stdin JSON. Malformed JSON and invalid inputs return unavailable; no command was invoked. Future owner validation must establish executable syntax/imports, installed NumPy compatibility, CLI default/JSON/stdin behavior and isolation of the legacy import bindings from pre-existing module names. The protected p05 helper/value/wrapper files must remain available at their sibling paths when distributing these examples. The temporary import-name bridge is intended for the serial CLI/reference usage; concurrent imports in unrelated Python threads have not been checked.

D's intended parity entry point is `tests/unit/platform/p08-python-parity.test.ts`; analytical RoPE assurance belongs to `tests/unit/platform/p08-rope-gradient.test.ts`, with D-owned p08 oracle/fixture/unit sources. Their correctness, execution and complete edge-case coverage are outside this source packet's runtime evidence. Later checks should cover all permutations, signals and nonidentity projections; learned/sinusoidal modes, repeated positions, unsupported/inactive fields and base=1; both RoPE widths, odd-width rejection, negative relative angle, common shifts, cancellation/tiny cases and the invariant first-pair frequency. Cross-language libm/power rounding and changed summation order under token permutations require the declared finite binary64 budgets, never an assumption of bitwise real identities.

Unrun: every authored module import/evaluation, tests, typechecks, builds, compilers, installs, servers, browsers, screenshots, accessibility scans, numerical Python/NumPy, references/oracles, scratch calculations, fixture generation, training, benchmarks and profiling. No runtime pass, freeze, release or acceptance claimed. No shared fix requested on this static review.

Final no-write handoff: B has finished its five-file source packet and will make no further writes. Zero nested spawning/resuming/delegation; zero heavy executions; zero Git mutations. Cheap source reads and read-only Git inspection only.
