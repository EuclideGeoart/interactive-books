# C — IV39 final teaching source handoff

IMPLEMENTATION COMPLETE — UNVALIDATED — OWNER VALIDATION REQUIRED.
SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED.
Baseline: 6f8aabe589b3258cf2defaf0e5d1fd9a8bc6b9a9, verified by read-only Git.
No C commit: Git mutations are lead-owned and were not performed.

## Exact owned and changed paths

- /media/mario-geometry/WD_SN7100_NVMe/coding-projects/interactive-books-worktrees/book-iv-development/Interactive-Neural-Networks-Transformers-LLMs-Book/src/parts/p09/chapters/byte-pair-encoding-a-full-merge-trace.mdx
- /media/mario-geometry/WD_SN7100_NVMe/coding-projects/interactive-books-worktrees/book-iv-development/Interactive-Neural-Networks-Transformers-LLMs-Book/documentation/parts/p09/C_BPE_TEACHING_NOTES.md

Only these two files were written. All writes used require_escalated with the
explicit authorized sibling-worktree source reason; every shell command used
the full assigned Book IV cwd. No shared, manifest, numerical, Python, test,
fixture, earlier-Part, protected-reference or Books I–III file was edited by C.
No Part X source was written. Lead owns whole-IX registration/gate/commit.

## Final actual-source review

Read AGENTS.md, the full SOL_ULTRA_MASTER_EXECUTION_ASSIGNMENT.md,
CHAPTER_AUTHORING.md and ENTIRE signed dispatch/p09b.md before first write.
Read subsequent signed all-k, bbaa, own-data, token-index, é and sparse-EOS
clarifications. Ponytail skill applied within the two-file teaching scope.

After owner adoption, fully read actual model/bpe.ts and model/iv39.ts and
revised A_BPE_AUTHOR_NOTES.md. Read final actual IV39Lab.tsx, bpeControls.ts
and complete BPEView.tsx; reread actual five-question array and final A handoff.
Read the lead's final BPEView sentence: six-bit payload reconstruction explicitly
multiplies the running integer by64 and adds the next payload. No schema,
selector or answer change. Fully reread final lead-owned TextLessonLab.tsx:
optional labelled textControls/default byteBound32, IV39 byteBound24, raw
text drafts, ordered numeric validation, hidden successful projections for
unavailable results, grade clearing on edit/reset/seek, and source-defined
trace/inspector/result behavior match the prose. No renderer edit by C.

Fully reread B's completed actual iv39.py and bpe_reference.py, including their
DEFERRED source_self_check declarations; read unchanged token_reference.py in
full earlier. None was imported or evaluated. Chapter function walkthroughs
match derive_iv39, bpe_state, encode_bounded, train_bpe, replace_pass,
encode_bpe, decode_bpe_ids, utf8_encode, utf8_decode and TokenTrace.result.
File-relative helper loading uses __file__. Three actual raw imports are shown
via PythonSource source={...}; they are not rewritten executable snippets.
PythonSource.astro and PrerequisiteLink.astro were source-read as dependencies.

Source binding matches the adopted COMPLETE per-rank Before/After lists and
complete final CandidateLeft/Right/Frequency columns. No per-count or
per-scan-prefix tensor is claimed. Individual countBefore/countAfter and scan
position/currentID/nextID/id/consumed/nextPosition/outputLength remain scalar
step evidence. Rule concatenation records actual leftByte/rightByte operands.
nextID=-1 explicitly means absence, never an emitted token or padding item.
All integer/tensor/provenance/text evidence remains exact; independent
narration may differ under the signed V5 policy. No parity execution occurred.

## Teaching and manual derivations

Exact chapter title Byte-Pair Encoding: A Full Merge Trace; chapterId IV-39;
prerequisites [IV-38]; zero-prop <IV39Lab client:load />. Actual mapped review
IDs: I.8 (Book II indexed quantities), III-39 (Book III reproducibility), and
IV-16/37/38. Planned IV-40 bridge uses PrerequisiteLink, which suppresses an
unavailable route. No invented external/local chapter ID or publication claim.

The chapter teaches corpus versus target, bytes/scalars/UTF16 units/tokens,
IDs and sparse namespaces, rank, frequency, overlap, numeric tuple ties,
nonoverlapping replacement, byte concatenation, named axes/shapes and exact
int32 storage. The four real controls and reset/trace behavior are explained.
The inputs are authored toy text, not measured data or a pretrained tokenizer.

Complete hand anchors, with no machine computation:

- Default corpus abab: pair increments at0/1/2; final ab2,ba1; rule256 bytes
  [97,98], corpus[256,256]; rule257 bytes[97,98,97,98], corpus[257]. Target
  ababab -> [256,256,256] -> [257,256]; both actual expanded byte streams
  are strictly decoded and only then compared. Summaries[4,6,2,2]; optional
  target EOS adds512 and one token, never corpus training bytes.
- aaaa: aa frequency3 from positions0/1/2; disjoint replacements at0/2 yield
  [256,256], two events. Frequency is not replacement count.
- abba: three tied counts choose(97,98). Discriminating bbaa: encounter order
  bb,ba,aa all1, LAST-encountered aa=(97,97) wins ->[98,98,256].
- bc bc ab: full final candidate tables each round learn bc256,bc-space257,
  ab258 and corpus[257,257,258]. Numeric97<257, not sorted string keys.
  Target abc ->[97,256]; longest-prefix [258,99] is a different algorithm.
- Corpus/target 猫, budget1: [231,140,171], tie chooses(140,171)->256,
  IDs[231,256]. Rule bytes[140,171] are invalid UTF8 alone; full expansion
  [231,140,171] yields payload7,12,43 ->29483=U+732B and actual 猫.
- Corpus/target é, budget4,eos0: one scalar but bytes[195,169], a REAL first
  selection(195,169)->256, bothIDs[256], summaries[2,2,1,1], then early stop.
  The no-first-selection branch depends on BYTE tokens, not scalar count.

Replacement position/consumed/nextPosition index the CURRENT pass input TOKEN
list, not original bytes. At default target rank1, current position2 is the
third token and begins at original byte4; it is copied with consumed1,next3.
One-pass rank proof retains the replacement token between untouched neighbors
and uses fresh higher IDs, so later ranks cannot recreate earlier-ID pairs.
Reversibility is proved separately by concatenation-preserving replacement.

Empty corpus, one-byte corpus, zero budget and empty target are distinct.
No fake first merge, padding or inferred EOS; []/[512] empty target is valid.
A byte piece need not decode alone: concatenate every expansion, then STRICT
UTF8-decode. Preserve spaces/case/NUL/BOM/combining forms; no normalization,
word splitting, unknown deletion or replacement-character guess. Raw/numeric
validation precedes corpus then target Unicode/size semantics; 24 bytes per
field. Own-data array/object boundary is described; no old-helper alteration.
No quality, compression guarantee or measured-speed claim.

VocabularyItems=257+k counts possible items, NOT highestID+1. Default259
possible items coexist with EOS name512 and unused ID gaps. Later LM sources
must declare public-ID-to-compact-row mapping; no automatic513-row assumption,
embedding implementation or allocation in IV39.

## Five ACTUAL graded question outlines, final matched source

The MDX outlines were added only AFTER reading the actual IV39Lab array.
Exact IDs/order and zero-based answer indices: [1,2,1,0,2].

| Actual ID | Answer index | Correct mechanism and corrected distractors |
| --- | --- | --- |
| learned-byte-pair | 1 | Adjacent current IDs receive a new name with left+right byte expansion; higher ID does not imply meaning/permission to drop spaces; pieces need not be whole visible letters. |
| default-ranked-encoding | 2 | [257,256] expands4+2 bytes; [257,257] invents2 bytes; [256,256,256] skips rank1. |
| live-first-merge | 1 | All THREE actual live branches below; value and mechanism together, never cursor-based or scalar-count guesses. |
| overlap-count-versus-replace | 0 | aa count3, two replacements ->[256,256]; count2 excludes legitimate overlaps; three256s duplicate bytes. |
| rank-versus-longest | 2 | Numeric97<257 and target[97,256]; string keys/insertion order and longest-prefix[258,99] violate the declared policies. |

live-first-merge uses actual result.steps.find(id==='train_select_0'), independent
of the inspected trace cursor. Existing selection branch reads its actual
id/left/right/frequency (default256,97,98,2), chooses greatest overlapping
frequency/numeric tuple and replaces only disjoint pairs. Corrects overlap-as-
replacement-count and first-encountered shortcuts, including bbaa.

No-selection + requestedMerges===0: budget skips training even when byte pairs
exist. No count/replacement/stop is fabricated; target byte IDs plus explicit
EOS only. Corrects malformed/padding and fabricated-first-rule distractors.

No-selection + positive budget: initial corpusBytes<2, one real early stop,
actualMerges0, target byte fallback; never invent pairs to fill a budget.
Corrects the false less-than-two-scalars criterion: é has two bytes and uses
its REAL selection branch with positive budget, only afterward stopping.
The displayed fixed reset/overlap/rank question inputs are distinguished from
the one live-result question. Feedback and grade clearing match actual source.

## All-k conditional trace bound and deferred risk

Manual signed proof for ACTUAL k=0..4: source scalar encoders<=48;
training count/compare/select/replace<=70k-3k(k-1)/2; explicit rule byte
concatenation<=k; target scans<=24k; both expansion/scalar decoders<=96-k;
setup/final2, optional EOS emit/strip2, terminal stop<=1. Total
<=149+94k-3k(k-1)/2, caps[149,243,334,422,507], max507<512.
The decoder shorthand92 applies ONLY k4, never uniformly to smaller k.
Complete per-rank tensors attach evidence without extra operation records.

No remaining C teaching/math/source-contract blocker found in this bounded
manual source review. D/lead own the independent final packet gate; C does not
claim their acceptance. Intended deferred checks belong to D/lead (independent
integer/native UTF8 authority, literal fixtures, unit/V5 parity) and E (browser
source), not new C tests. Imports, MDX compilation, hydration, interaction,
layout, keyboard/a11y and executable parity remain UNRUN and unvalidated.
No feature beyond the assigned chapter and note was implemented.

ZERO tests/discovery/imports/evaluation, numericalPython/NumPy/oracle/reference/
scratchmath/fixturegeneration/training/bench/profile, TSchecks/compiler/build/
install/server/browser/Playwright/screenshots/a11y. Only source inspection,
manual derivations, text edits and cheap read-only Git. Zero nested agents,
zero heavy executions, zero Git mutations. No app-ancestor messages or nested
delegation. IV08/25 untouched and source-protected, NOT runtime-frozen.

NO FURTHER WRITES.
