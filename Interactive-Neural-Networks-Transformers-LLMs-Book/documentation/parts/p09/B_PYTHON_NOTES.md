# Part IX B — canonical Python source handoff

IMPLEMENTATION COMPLETE — UNVALIDATED — OWNER VALIDATION REQUIRED

SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED

Baseline fc57dc546b1433978e2ce05dd97ba44da300c83e; no B commit or Git mutation. This is the bounded IV37/38 Python packet, not completion of Part IX or the 15-Part/66-chapter book. IV39 and Part X remain outside this packet.

## Exact authored files and entry points

Only these four paths were written, all beneath the explicitly authorized Book IV development root:

- `code/python/p09/token_reference.py`: immutable defaults/fixed dictionary; raw-state and numeric/array boundaries; explicit UTF-8 encoder/decoder; three token inverse paths; greedy encoder; ordered trace/tensor/text serialization; CLI JSON boundary.
- `code/python/p09/iv37.py`: `DEFAULT_IV37`, `derive_iv37(state)`, executable CLI. Real scalar/byte/ID encoding and actual byte-ID reconstruction.
- `code/python/p09/iv38.py`: `DEFAULT_IV38`, `derive_iv38(state)`, executable CLI. Real character, byte and greedy-piece streams, three actual decoders and comparison.
- `documentation/parts/p09/B_PYTHON_NOTES.md`: this final handoff.

No shared, prior-Part, other-Book, fixture, oracle, test, manifest, configuration or dependency file was changed by B. The two MDX chapters already import these exact wrapper/helper paths as raw source; no caller edit was needed within B ownership. D/E retain assurance/test ownership.

## Authority and final source comparison

Read AGENTS.md, the primary master assignment, CHAPTER_AUTHORING.md, signed dispatch/p09a.md and the final textual-record ADR completely. Started the mathematical helper from the signed contract. Waited for A's actual core/inventory and explicit OWNER ADOPTION before final serialization binding. Read the latest entire A_AUTHOR_NOTES, including both five-question inventories, then fully reread all four final TS numerical files (`text.ts`, `unicode.ts`, `iv37.ts`, `iv38.ts`) against all three Python sources. This was text inspection only.

No remaining numerical/schema/provenance/order mismatch was found by source inspection. Defined roots are ordered `status,outputs,steps,tensors,texts`; unavailable roots contain only `status,code,reason`. Step keys are `id,label,equation,explanation,inputs,outputs`. Summary aliases precede every flattened step output in actual step order, including separately prepared source-encoding records. Numeric payload/accumulator/UTF16-unit fields and candidate fields follow A's exact adopted insertion order. No partial state is attached to a step. Tensor key order, identifiers, axes, values, provenance and precision match the adopted TS records: actual int32 storage, precision **0**, one dimension, omit empties. Existing floating-point contracts were not touched.

IV37 tensor order: CodePoints, UTF16Offsets, Bytes, TokenIDs, DecodedBytes. Text order: input, decoded, byteLabels, byteExpansions. IV38 order: CodePoints, Bytes, CharacterIDs, ByteIDs, SubwordIDs, then active Vocab384Bytes..Vocab391Bytes in prefix order. IV38 has no decoded-byte tensors. Text order: input, characterDecoded, byteDecoded, subwordDecoded, characterLabels, characterExpansions, byteLabels, byteExpansions, subwordLabels, subwordExpansions, vocabularyLabels. Actual JSON metadata uses compact separators and unescaped Unicode scalar literals, matching JSON.stringify labels rather than ASCII-escaping them.

## Boundaries, storage and actual reconstruction

Raw states accept exact dict/immutable mapping-proxy state objects with every named field and no extras. Raw string type is checked first; all numeric types/finite/integer domains follow in signed field order. Bool is rejected. Unknown chapter numbers explicitly fail; IV39 requires a separately authorized extension. Unicode semantics then check UTF16 units >32 before surrogates, and all scalar validity before the actual UTF8 byte bound. Known faults discard the whole result.

All byte/ID/offset/codepoint storage is actual dense NumPy int32 arrays. Scalar shifts, masks, additions, payload accumulation and namespace arithmetic use Python integers. Array boundaries check actual dense 1D numeric containers and every finite, integral, in-range value BEFORE conversion. Integral-valued entries such as 3.0 are accepted, matching JS Number.isInteger. Bool, fractional/nonfinite values, None, ragged/masked/object arrays and out-of-range values are rejected. Byte arrays are bounded to32, externally decoded ID arrays to33. Empty arrays are valid.

The owner's huge-integer correction is incorporated in both the shared numeric boundary and `_vocabulary`: potentially overflowing finiteness conversion is guarded. `_vocabulary` reuses that boundary and maps all failures to its required public INVALID_INPUT semantics. Numeric raw-state failures retain NONFINITE/INVALID_INPUT precedence.

UTF8 is explicit lead/payload/continuation arithmetic. Decode validates lead range, continuation range, truncation, shortest form, surrogate exclusion and maximum scalar before appending chr(actualDecodedScalar). Character inverse subtracts1024 from actual IDs and validates the scalar. Byte/piece decoders concatenate actual expansions before UTF8 decode. The source input is used only for the final comparison, never copied as a decoded answer. U+0000, U+FEFF, U+FFFF and U+10FFFF survive; normalization, trimming, replacement and BOM stripping are absent. Python's native scalar string representation is used; valid JSON-escaped supplementary pairs parse to the same scalar, while explicit surrogate-valued Python strings remain invalid. Grapheme segmentation is not claimed.

EOS512 is flag-only, exactly once at the tail iff enabled. Literal `<eos>` stays ordinary data. Unknown, wrong-namespace, inactive dictionary and illegal EOS IDs fail. Greedy matching evaluates the active ordered prefix, saves every actual matching candidate, picks longest BYTE expansion then lowest ID, and uses actual byte fallback only when no entry matches. The one-byte active entry `a` beats fallback. Dictionary pieces are fixed authored data, not trained BPE or model weights.

## Hand anchors and source counts

These are manually established source identities, not executed outputs or generated fixtures:

- IV37 A/é/fox: codepoints65,233,129418; offsets0,1,2; UTF16units4; bytes65,195,169,240,159,166,138. Fox high/low D83E/DD8A give62*1024+394+65536=129418. Payloads0,31,38,10 accumulate0,31,2022,129418. é payloads3,41 accumulate3,233.
- IV38 lower low: nine scalars/bytes, greedy385,32,384 at prefix8; prefix1 gives384,101,114,32,384; prefix0 gives all nine bytes. 猫 is scalar29483, character ID30507 and fallback bytes231,140,171. Vocabulary item counts with reserved EOS are1112065,257,257+limit, with no dense matrix allocation.
- Let N=scalars, B=source bytes, S=greedy content pieces, e=eos. IV37 has2N+2B+2+2e steps (default22/24). IV38 has5N+2B+2S+2+6e (default71/77), bounded by296 because N<=B<=32 and S<=B. These are source counts, not observed execution.
- Empty eos0 gives zero counters, actual empty decoded strings, no source/ID tensors and only setup/roundtrip. IV38 still includes its active fixed-vocabulary tensors. Empty eos1 adds only actual EOS ID tensors/emits/strips, never fake source bytes or padding. No ratios/division on empty streams.

## Deferred owner checks and no-write handoff

Both wrappers resolve token_reference.py from __file__ through a file-relative loader, without cwd or sys.path assumptions. Each CLI accepts no argument for defaults, one complete replacement JSON object, or `-` for stdin JSON. All three CLI paths, file-based loading from arbitrary cwd, NumPy dtype behavior, executable syntax and cross-language parity remain UNRUN. Keep the helper beside the wrappers when distributing the reference.

Intended later assurance entry points are D's `tests/unit/platform/p09a-python-parity.test.ts`, p09 unit sources, `oracle/p09/utf8_authority.py`, `iv37_integer.py`, `iv38_integer.py` and literal fixtures. B read the parity source for API coverage but did not run it or generate expectations. D's native strict-codec truth is independent of these explicit shifts/accumulators. No native-codec crosscheck was added to production; it is optional. V3 finite differences are N/A for these discrete algorithms. There is no runtime pass, acceptance, freeze, release or publication claim.

All validation UNRUN: module imports/evaluation; tests; Python/NumPy/reference/oracle/scratch calculations; fixture generation; typechecks/compilers/builds; installs/servers; browser/Playwright/screenshots/a11y; training/benchmarks/profiling. Only text editing/source reads and cheap read-only Git inspection were performed. Every shell command explicitly used the full authorized workdir; sibling writes used require_escalated.

Final no-write handoff: B's four-file packet is complete and B will make no further writes. **0 nested spawning/resuming/delegation; 0 heavy executions; 0 Git mutations.** No shared fix requested; remaining risk is unexecuted syntax/import/CLI/NumPy/parity validation, reserved to the owner after clearance.
