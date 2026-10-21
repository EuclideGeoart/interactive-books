# Packet XI A — B2 full canonical serialization handoff

SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED.

IMPLEMENTATION COMPLETE — UNVALIDATED — OWNER VALIDATION REQUIRED.

B2 replaces the closed predecessor's staged bundles after the owner adopted A's actual ordered core inventory in `A_AUTHOR_NOTES.md`. All five owned files are now authored. This is B's manual source review only; owner/D independent integration, the UI/ten-exercise inventory and the chapter gate remain separate. No import, module execution, check, test, discovery, fixture generation, numerical scratch, compiler, browser or heavy process was run. No Git mutation, spawning, resuming, nested delegation or app-thread message occurred. No usable parent agent ID was provided, so this note and the final response are the handoff surface; no app-thread workaround was used. IV08/25 remain source-protected, not runtime-frozen.

## Exact changed paths

All paths below are relative to the single existing locked Book IV root:

`/media/mario-geometry/WD_SN7100_NVMe/coding-projects/interactive-books-worktrees/book-iv-development/Interactive-Neural-Networks-Transformers-LLMs-Book`

1. `code/python/p11/inference_reference.py`
2. `code/python/p11/choice_reference.py`
3. `code/python/p11/iv44.py`
4. `code/python/p11/iv45.py`
5. `documentation/parts/p11/B_PYTHON_NOTES.md`

No old helper, previous chapter core, TS/UI, teaching, oracle, fixture, test, shared registration or ledger source was edited. No dependencies were added. Every sibling source write used the required escalation with a Book IV source-only reason.

## Final callable and CLI surfaces

- `iv44.DEFAULT_IV44`: copied immutable default mapping with 28 raw fields. `derive_iv44(state)` is guarded and returns the full ordered chapter record or only `status,code,reason`.
- `inference_reference.inference_state(state)`: exact builtin dict/key checks, actual string type first, all26 old numeric fields in their original order, then finite/integer/active nextID. All inactive E/U/bias values validate even for stopping EOS.
- `inference_reference.prompt_bpe(text,merges)`: actual string type, finite/integer merges0..2, UTF16-unit guard, strict manual Unicode/UTF8 encoding, actual6-byte bound, a/b alphabet, nonempty and actual BPE2-token bound, in that order. Old helpers retain their actual larger bounds. The precheck only validates Unicode/bytes; IV39 supplies the saved tokenization once, including every original prompt record.
- `inference_reference.prefill_and_decode(state)` now returns the FULL IV44 record rather than an evidence bundle. It reuses actual `iv39.derive_iv39` with corpus abab/EOSoff and `tiny_reference.forward_tiny` directly. The strict inverse uses real rules reconstructed from saved tensors. `_tokenizer_rules` and `_compare_prefix` are internal names, with underscores.
- `iv45.DEFAULT_IV45`: copied immutable default mapping, ordered V,z0,z1,z2,z3,z4. `derive_iv45(state)` is guarded and returns the full ordered chapter record or only `status,code,reason`.
- `choice_reference.choice_state(state)`: exact builtin dict and all six actual finite raw values in order; V integer3..5, all five z in [-40,40] even when inactive.
- `choice_reference.direct_distribution(logits,class_ids,trace,prefix='choice')`: actual nonempty string prefix BEFORE either container. Both exact builtin list/tuple or supported exact numeric ndarray descriptors precede entries; no subclasses, coercion or bool/object arrays. Equal lengths follow both size/container checks. ALL logits become finite, then ALL IDs become finite, then active-prefix membership is checked. Thus an invalid early finite ID plus a later NaN gives NONFINITE, matching A. Derived logits have no slider restriction. Subtraction/exp/sum/log/LSE/quotient intermediates are finite-checked. Stable arithmetic uses scalar binary64 and real float64/int32 arrays.
- Direct-helper return insertion order: `classIDs,logits,max,shifted,terms,denominator,logS,lse,probabilities,nextRow,nextID,nextProbability,tensors`. Eleven full tensor records follow the exact adopted choice provenance; a custom trace prefix changes step IDs, not tensor IDs.
- `choice_reference.compute_choice(state)` now returns the FULL IV45 record. It adds actual setup/finish around the explicit supplied trace and RawZ before the eleven direct-helper tensors.

Both wrappers route no-argument defaults, a COMPLETE replacement JSON argument, and `-` stdin through their guarded derive entry point. Partial JSON is invalid rather than merged with defaults. Malformed JSON yields the unavailable error triple. The old staged `compute_iv44`/`compute_iv45` names and bundles were removed; every owned caller and deferred self-check uses the final surface. Imports and normal queries call no self-check. CLI behaviors are source-reviewed, NOT executed.

Python results are detached ordinary JSON dictionaries/lists, following the canonical Python convention; mutable result edits cannot change raw state, defaults or another call. A's TS snapshots additionally freeze their detached records. No cross-language bitwise transcendental or runtime immutability claim is made.

## Full record ordering and evidence

IV44 root: `status,outputs,steps,tensors,texts`. IV45 root: `status,outputs,steps,tensors`, with NO invented texts. Error roots contain only `status,code,reason`. All steps insert `id,label,equation,explanation,inputs,outputs`, with no state slot. All tensors insert `id,shape,axes,dtype,values,provenance,precision`; dense row-major values retain inherited bool/int32/float64 metadata. In particular inherited Attentionallowed is actual bool, precision8; IDs/bytes/positions are int32, precision0; floating tensors are float64, precision8.

IV44 summary order: `promptTokens,newTokensConsumed,prefillWorkTokens,decodeWorkTokens,nextID,logicalResultTokenCount,newPosition,decodeExecuted,stoppedEOS,cacheUsed,cacheEntries,prefillScoreCells,decodeScoreCells,classCount,actualMerges,B,D,H,Dk,Dv,hiddenWidth,byteBound,prefillNextRow,prefillNextID,prefillNextProbability`; non-EOS only `decodeNextRow,decodeNextID,decodeNextProbability,prefixYMaxDiff,prefixLogitsMaxDiff,prefixPMaxDiff`; then `resultByteCount`; then tokenizer summaries in the order `corpusBytes,byteCount,actualMerges,tokenCount,requestedMerges,corpusTokens,eos,byteBound,vocabularyItems,corpusEqual,equal`, each prefixed tokenizer_. After these aliases come EVERY step output flattened in actual step/key order as `${step.id}_${key}`.

IV44 step order: setup; every actual IV39 step prefixed tokenizer_; class_map; every saved prefill forward step prefixed prefill_; append; stop_decision; non-EOS every saved decode forward step prefixed decode_, then complete prior-row comparisons by family Y/Logits/P and ascending row; actual result ID expansions, optional strip_eos and strict scalar decoding; finish. Every original forward operand/result, including inactive setup metadata and full class probabilities, is copied. Phase labels/prose explicitly scope generic inherited forward explanations to inference with no target/loss/gradient/cache operation.

Each comparison saves t and interleaved before0,after0,... inputs; outputs interleaved difference0,runningMax0,... then maxDifference. Running maxima span rows within one family. Differences are computed from actual saved arrays, never forced zero. Future masked raw attention scores are not compared.

Tensor order: all real IV39 tensors prefixed Tokenizer with `Prompt BPE with EOS off. ` prepended to original provenance; then the57 actual forward tensors prefixed Prefill; non-EOS Decode57 then PrefixYBefore/After/AbsDiff, PrefixLogitsBefore/After/AbsDiff, PrefixPBefore/After/AbsDiff, DecodePositions; finally PromptIDs,ResultIDs,PrefillPositions,ResultBytes. Every forward tensor's provenance begins `${phase} full-prefix inference, absolute positions 0..${T-1}; inherited kernel provenance: ` and retains the full original string. New comparison/position/result provenance matches the adopted TS literals.

The reused57 forward IDs, in order: AllClassIDs,ClassIDs,E,U,Bias,InputIDs,InputRows,X,LN1,ProjectionX,ProjectionWQ,ProjectionWK,ProjectionWV,ProjectionQConcat,ProjectionKConcat,ProjectionVConcat,ProjectionQSplit,ProjectionQHeads,ProjectionKSplit,ProjectionKHeads,ProjectionVSplit,ProjectionVHeads,RotatedQHeads,RotatedKHeads,RoPEAngles,RoPECos,RoPESin,Attentionraw,Attentionscores,Attentionallowed,Attentionlogits,Attentionprobabilities,AttentionOHeads,AttentionC,AttentionWO,AttentionOutput,R1,LN2,W1,b1,Z,Hidden,W2,b2,F,Y,Logits,Max,Shifted,Terms,Denominator,LogS,LSE,P,NextRows,NextIDs,NextProbability. All original shapes/axes/metadata survive, rather than reducing the record to prediction rows.

IV44 text order: input,decoded,nextIDSource,stopPolicy,cachePolicy,modelVocabulary, then tokenizer_corpus,tokenizer_input,tokenizer_corpusDecoded,tokenizer_decoded,tokenizer_corpusLabels,tokenizer_corpusExpansions,tokenizer_targetLabels,tokenizer_targetExpansions,tokenizer_ruleLabels,tokenizer_ruleExpansions,tokenizer_trainingStop. Actual tokenizer arrays/strings are copied unchanged; root decoded comes from the actual appended ID stream. The three policy strings and all five vocabulary labels match A.

IV45 summary: `nextID,nextProbability,classCount,logsumexp,nextRow,max,denominator,logS,rawLogitCount`, then all flattened step outputs in order. Steps: setup,choice_max,choice_exp_c ascending,choice_normalize,choice_probability_c ascending,choice_argmax,finish. All running sums are retained. The winner uses strict greater-than on computed logits, retaining lowest compact index for ties; public-ID sorting or rounded-P argmax is never substituted.

IV45 tensors exactly12: RawZ,ClassIDs,Z,Shifted,Terms,Denominator,LogS,LSE,P,NextRow,NextID,NextProbability. RawZ is all five validated raw logits; active vectors have exactly V entries; no inactive P or padding. All axes/dtypes/precision/provenance literals follow actual choice.ts/iv45.ts.

## Manual record counts and mathematical findings — NOT measurements

- Default IV44:318 steps,146 tensors. Prompt IV39 contributes20 steps: setup1 + corpus scalar encoding4 + source scalar encoding2 + corpus ID expansions4 + corpus scalar decoding4 + target ID expansions2 + target scalar decoding2 + roundtrip1. The four corpus expansion steps are DISTINCT from four scalar decoding steps. Forward formula F(T,V)=T²+43T+3TV+4 gives112+169 at T2/T3,V3. Add6 comparison rows,6 reverse steps and5 outer steps:20+112+169+6+6+5=318. Tensors18+57+57+9+1+4=146.
- Default stopping EOS:142 steps,79 tensors:20+112+5 inverse+5 outer;18+57+4. No decode/comparison record, prediction, placeholder probability or EOS embedding gather is invented.
- Source bounds: prompt<=55, prefill<=124, decode<=187, reverse<=13, comparison<=6, outer5: total<=390<512; tensors<=37+114+9+1+4=165. No evidence truncation.
- IV45:2V+5 steps,11 at default V3 and15 at V5; exactly12 tensors. The helper alone has2V+3 steps and11 tensors.

Default prompt[97,98] appends the external97 ->[97,98,97], strict result aba, absolute positions[0,1] then[0,1,2], first four summary values2,1,2,3. CacheUsed/cacheEntries remain0; non-EOS recomputes N+1 rows with only one novel ID. EOS512 yields logical[97,98,512], strict ab and first four2,0,2,0.

The readonly causal kernel's prior Y/logits/P are compared with all actual operands. Let alpha=1/sqrt5,g=2alpha²/sqrt2. Appended a at absolute position2 has relative scaled scores[g*cos2,-g*cos1,g], shifted terms[exp(g*(cos2-1)),exp(-g*(cos1+1)),1], and values giving a=alpha*(1-2p1)>0. Then delta=.5+a,rho=delta/sqrt(delta²+1),Y=(1+a+rho,-a), explaining the ideal-real new winnera97. Prefill's last default row predictsb98. This explanatory algebra does not simplify the actual scalar product order or supply fabricated decimals.

With merges2, prompt ab gives[256]; append256 preserves[256,256] ->abab. Fresh tokenization of abab would[257]; production never retokenizes appended IDs. Constant embeddings(.5,.5) give Y(.5,.5), logits(.5,.5,0,0,0). All-zero E/bias gives uniform class distributions; inactive values still validate.

IV45 default P=(e,1,1)/(e+2), LSE=ln(e+2), winnera97. V5 z2=z3=1 selects compact2/EOS512 although public256 is numerically smaller. MIN_VALUE at z1 can selectb98 while all stored P round to thirds. [-40,40,-40] has positive thin tails. Translation invariance is subject to finite precision; no display rounding feeds arithmetic. These are manual mathematical/source expectations and deferred assertion targets, not observed runtime values.

## Exact raw-display/load closure — unchanged

IV44 nine actual files (preserve relative directories):

1. `code/python/p11/iv44.py`
2. `code/python/p11/inference_reference.py`
3. `code/python/p10/tiny_reference.py`
4. `code/python/p09/iv39.py`
5. `code/python/p09/bpe_reference.py`
6. `code/python/p09/token_reference.py`
7. `code/python/p06/head_reference.py`
8. `code/python/p07/component_reference.py`
9. `code/python/p07/ffn_reference.py`

IV45 two actual files: `code/python/p11/iv45.py`, `code/python/p11/choice_reference.py`. External runtime dependency is NumPy; all other imports are standard library. No TS parsing/import, fixture consumption or full NN import just for the five-ID literal map.

Loader graph: iv44 -> adjacent inference_reference -> p10/tiny_reference and p09/iv39; tiny -> p07/component, p07/ffn, p06/head, p09/bpe; iv39 -> adjacent bpe; each bpe -> adjacent token. All paths derive from __file__, with no cwd/sys.path fallback. The unchanged tiny helper temporarily binds its actual component module for the unchanged FFN import and restores any former sys.modules binding in finally. Both separately loaded codec/fault identities are caught by the new IV44 guarded boundary. iv45 -> adjacent choice_reference only.

## Exact future self-check graph — ALL UNRUN

Seven FILES declare source_self_check across the union of closures: p11/inference_reference, p11/choice_reference, p11/iv44, p11/iv45, p10/tiny_reference, p09/iv39, p09/bpe_reference. Token, head, component and FFN declare no check. Only existing nested edge: iv39.source_self_check -> its _bpe.source_self_check. Tiny and all four new p11 checks invoke no other file's self-check.

After explicit human resource clearance, load iv44 once by absolute file path; its `_helper` is inference. Load iv45 similarly; its `_helper` is choice. Six explicit calls, exactly once each:

1. `inference._iv39.source_self_check()` — existing nested call checks the BPE FILE once.
2. `inference._tiny.source_self_check()`.
3. `inference.source_self_check()`.
4. `iv44.source_self_check()`.
5. `choice.source_self_check()`.
6. `iv45.source_self_check()`.

Do NOT explicitly invoke another BPE instance's check. Duplicated loader instances do not imply extra check calls. This checks seven files from six explicit calls plus the ONE existing nested call. No harness was created or executed. New helper/wrapper assertions cover raw/hostile/helper precedence, NumPy storage, full schema/count/order, EOS absence, no-retokenization, ties/thin probabilities, finite intermediates and detachment. CLI default/full-JSON/stdin/malformed-input, cwd/module restoration and full independent parity remain owner/D future harness obligations. Assertions require __debug__ and must not be treated as independent oracle authority.

## B2 bounded final source review

Owner follow-up reports reading the actual full wrappers, inference state/prompt/comparison/assembly and full choice tensors/compute_choice, with ordered numeric/provenance/text bindings aligned and no blocker found so far. This records the owner feedback without claiming a final independent integration or chapter gate. B2 then reread the actual assembly, direct-helper boundary, tensor ordering, guarded derive and CLI routing, and self-check declarations as text; no additional source defect was identified in that bounded review. No Python source change was needed in this follow-up. All execution remains UNRUN.

Stable private references for C: `_tokenizer_rules(tokenized)` reconstructs real rules from saved tokenizer tensors; `_compare_prefix(prefill, decode, trace, tensors)` appends actual comparison steps/tensors and returns ordered maxima. Both remain in inference_reference.py with the leading underscore; no rename is planned. The nine-file44/two-file45 closure and seven-file/six-explicit-call-plus-existing-nested-BPE self-check graph remain unchanged. B2 has no usable parent agent ID for send_input; the owner can relay these final names to C directly.

## NO-WRITE FINAL HANDOFF

B2 stops writes with all five owned files complete. Owner may close B2 and bind the final conventional derives/full records into D's independent ordered records and C's final teaching inventory. At B2's handoff, C's earlier walkthrough spelling still required a reread. The owner subsequently read final C after close and confirmed `_tokenizer_rules`/`_compare_prefix` now match these actual Python names and complete-record behavior. Do not infer the pending UI/ten-exercise inventory or a chapter gate from B completion. Shared integration, registration, independent integration review, ledger and Git remain owner-only.

ALL checks UNRUN: Python imports/modules/metadata introspection, source_self_check declarations, CLI default/full JSON/stdin, independent oracle/fixture generation, V0–V6, tests/discovery, TS/typecheck/build/install/server, browser/Playwright/screenshots/a11y/offline, benchmarks/profiling/training. Only source inspection, manual mathematics and text edits were performed. No runtime validation or release readiness is claimed; no push/merge/deploy/license or Git mutation occurred. Zero nested agents.
