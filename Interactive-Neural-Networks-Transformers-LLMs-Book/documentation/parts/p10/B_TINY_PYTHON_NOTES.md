# IV43 canonical Python B2 final source handoff

SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED.

IMPLEMENTATION COMPLETE — UNVALIDATED — OWNER VALIDATION REQUIRED.

B2 adopted the owner-adopted FIRST IV43 numerical inventory after complete reads of both actual TS numerical sources and the complete A note. The final A note, including the actual five prompts/options/answers, selectors, counts and encoded-first-piece T1 correction, was then read. No numerical/schema change followed adoption. This is source inspection and manual mathematics, not observed Python/TS parity or runtime acceptance.

## Exact changed paths and ownership

Only these three files were edited, relative to the assigned absolute Book IV root `/media/mario-geometry/WD_SN7100_NVMe/coding-projects/interactive-books-worktrees/book-iv-development/Interactive-Neural-Networks-Transformers-LLMs-Book`:

- `code/python/p10/tiny_reference.py`
- `code/python/p10/iv43.py`
- `documentation/parts/p10/B_TINY_PYTHON_NOTES.md`

No other file was edited. No Git mutations, delegation, nested agents, thread/app messages, authored-module imports, discovery, tests, syntax compilation, numerical scratch, fixture generation, TS/build/install/server/browser/screenshots/a11y/training/benchmarks were executed. Python3 standard-library Path/string operations were used solely for text editing. Zero nested agents and zero runtime validation. All shell commands used the assigned absolute workdir; sibling writes used the authorized Book IV source-only escalation.

## Exact maintained display/dependency closure

Display these seven actual maintained files in this order through raw source imports:

1. `code/python/p10/iv43.py` — guarded chapter wrapper and CLI.
2. `code/python/p10/tiny_reference.py` — strict boundaries, numeric forward and text objective.
3. `code/python/p09/bpe_reference.py` — actual learned BPE.
4. `code/python/p09/token_reference.py` — actual manual UTF-8 codec and int32 records.
5. `code/python/p06/head_reference.py` — projections/layout/causal attention/output projection.
6. `code/python/p07/component_reference.py` — feature normalization/addition/float records.
7. `code/python/p07/ffn_reference.py` — genuine two-to-three-to-two ReLU FFN.

The existing closure and all file-relative loaders are preserved. NumPy and the Python standard library are the only external/runtime requirements. The unchanged FFN bare `component_reference` import is temporarily bound to the exact canonical p07 module while loading FFN; the prior sys.modules binding is restored even on a load failure. No cwd search/sys.path insertion, old p10a predictor, p07 full block, p08 private rotation, IV39 wrapper or protected IV08/IV25 import is added. The component/head/BPE/FFN fault identities remain explicitly covered by guarded error handling. The local metadata projection adds no source or runtime dependency.

## Exact callable API for lead/D

`tiny_reference.py` retains `ALL_IDS`, `PARAMETER_DEFAULTS`, `NUMERIC_DEFAULTS` and `DEFAULT_IV43`. These defaults retain the exact adopted 27-field raw order: text, merges, ten row-major E entries, ten row-major U entries, five biases. `NUMERIC_DEFAULTS` is the 26-field suffix beginning with merges.

- `numeric_parameters(state)` validates a built-in dict of all26 numeric own fields, in declared order, including inactive entries, and returns the ordered validated suffix. Raw booleans/nonnumbers/nonfinite/overflowing integers yield NONFINITE; finite domain violations yield INVALID_INPUT.
- `tiny_state(state)` validates exact raw fields and text type before all26 numeric values, returning own order `text,numeric`. It never interprets text before numeric validation.
- `tiny_trace()` creates the explicit existing component finite scalar accumulator with `.steps`, `.outputs`, `.add(...)` and the retained 512-step guard.
- `forward_tiny(numeric_state, input_ids, trace)` REQUIRES that explicit accumulator. It validates all numeric parameters before IDs and returns own order `T,V,classIDs,inputIDs,inputRows,rows,tensors`. There is no discarded implicit trace and no text/targets/stopping policy. Python accepts its retained exact built-in list/tuple or one-dimensional numeric NumPy array boundary; custom containers/indexing, boolean arrays and invalid entries are rejected before int32 narrowing. JSON parity uses lists. Empty IDs are UNAVAILABLE, length>3 is UNSUPPORTED_SIZE, and every invalid ID entry is INVALID_INPUT. Active EOS512 can be observed, including before another ID.
- Each forward row has own order `logits,max,shifted,terms,denominator,logS,lse,probabilities,nextRow,nextID,nextProbability`. Complete stable active distributions belong to numeric forward itself, completed per position before the next position's readout. No target is an operand.
- `derive43(state)` composes the complete adopted wrapper and throws declared faults. Public `iv43.derive_iv43(state)` is its guarded adapter: a successful ordinary detached JSON record, or ONLY own order `status,code,reason` on failure.
- `run(derive, defaults)` retains default/no-argument, COMPLETE JSON replacement argument, and `-` stdin paths. Neither import nor CLI/query calls a self-check.

Real float64/int32/bool NumPy arrays remain the internal canonical storage. `_float_tensor` validates actual float64 dtype and shape before serializing. Public forward and wrapper records are recursively detached ordinary JSON containers; TypeScript additionally freezes its own snapshots. Python return values no longer expose provisional backend-only arrays or a trace alias as extra public own fields. Deferred mutation checks exercise detachment. No Python runtime-frozen claim is made.

## Adopted ordered schema

Successful root own order is `status,outputs,steps,tensors,texts`. First28 summary keys are exactly:

```
validCount,lossSum,meanNLL,perplexity,
classCount,actualMerges,contextLength,B,D,H,Dk,Dv,hiddenWidth,byteBound,
nextRow,nextID,nextProbability,
tokenizer_corpusBytes,tokenizer_byteCount,tokenizer_actualMerges,
tokenizer_tokenCount,tokenizer_requestedMerges,tokenizer_corpusTokens,
tokenizer_eos,tokenizer_byteBound,tokenizer_vocabularyItems,
tokenizer_corpusEqual,tokenizer_equal
```

Every actual step output then flattens as `{step.id}_{outputKey}` in step/own-output order, without truncation. Outer bound6/merges<=2 is explicit; reused tokenizer byteBound24 and setup mergeBound4 are retained facts about nested helper limits, never falsified as6/2.

Text own order is `input,decoded,objective,gradientScope,modelVocabulary`, then all actual IV39 text fields prefixed `tokenizer_` in adopted order. Objective/gradientScope/full-five-row modelVocabulary literals match A. Tokenizer labels/expansions derive from actual saved IDs/rules and strict reconstructions; they do not copy source text as a decoded answer. Empty k0 rule metadata stays empty string lists, never padded tensors. Tokenizer step IDs use `tokenizer_`; tensor IDs use `Tokenizer`.

Step own order remains `id,label,equation,explanation,inputs,outputs`. Scalar inputs/outputs are actual finite numbers, with no raw state/string placeholders. All adopted step IDs and ordered numeric I/O fields are supplied. Inherited p06/p07 teaching wording remains mathematically truthful and may differ, as allowed by dispatch. Crucial source ordering:

- Setup(all26 numeric inputs), all actual tokenizer steps, class_map, all input gathers, LN1, heads projection/layout, Q then K RoPE, heads scores/masked rows/mixes/join, first residual, LN2, FFN all hidden affines then all ReLUs then all output affines, second residual.
- For EACH t, all active readout classes then class max/exp/normalize/probability/argmax; only after ALL forward rows come target_lookup/loss pairs.
- All reductions and reduction summary, all gradient_t_c, readout_gradient_d_c, bias_gradient_c, finish.
- Readout-gradient outputs INTERLEAVE `product0,running0,product1,running1,...,gradient`; no grouping all products ahead of their running sums. Head/FFN output families retain their actual helper own-field order.

Tensor own order is `id,shape,axes,dtype,values,provenance,precision`. Literal provenance differences in old p06/p07 helpers are projected LOCALLY from adopted TS source into `_PROJECTION_PROVENANCE`, `_ATTENTION_PROVENANCE`, `_JOIN_PROVENANCE` and `_FFN_PROVENANCE`. No numeric storage/operand or old helper is changed. Original projection arrays remain separate from rotated Q/K actually consumed by attention, and provenance names those real arguments.

All tokenizer tensors precede the exact57 numeric forward tensors: AllClassIDs, ClassIDs, full E[5,2], full U[2,5], full Bias[5], InputIDs, InputRows, X, LN1; Projection-prefixed13; RotatedQHeads/RotatedKHeads/RoPEAngles/RoPECos/RoPESin; Attentionraw/scores/allowed/logits/probabilities/OHeads; AttentionC/AttentionWO/AttentionOutput; R1/LN2; W1/b1/Z/Hidden/W2/b2/F; Y; Logits/Max/Shifted/Terms/Denominator/LogS/LSE/P/NextRows/NextIDs/NextProbability. Normalization statistics remain complete numeric steps rather than extra tensors.

Then exactly ten wrapper tensors: SequenceIDs[T+1], TargetIDs[T], TargetRows[T], TargetLogits[T], TargetProbability[T], TargetGap[T], NLL[T], dLogits[T,V], dU[2,5], db[5]. dU/db match FULL raw parameter shapes; inactive columns are documented structural zero dependencies. Active P[T,V] has no fictitious inactive probabilities. Every integer tensor retains int32/precision0; inherited Attentionallowed retains bool/precision8; all floating tensors are float64/precision8. Named axes/provenance match the adopted inventory in A's note and actual sources.

## Manual math/count review, never evaluated

The original mathematical chain is preserved: population LN epsilon1; identity Q/K/V and explicit WO; frequency1 Q/K-only RoPE; causal allowed j<=i, finite raw forbidden scores and exact zero masked probabilities; two same-shape residuals; true fixed M3 ReLU FFN; active U/bias scalar readout; stable gap+logS NLL; mean denominatorT; conditional readout gradients only. All raw inactive parameters still validate. Old helpers and p10a/Books I–III/IV08/IV25 remain untouched.

Default alpha=1/sqrt5, r=exp((2alpha²/sqrt2)(1+cos1)), d=(r-1)/(r+1). With delta0=.5+alpha, delta1=.5+alpha*d and rho_i=delta_i/sqrt(delta_i²+1), Y rows are `(1+alpha+rho0,-alpha)` and `(-alpha*d,1+alpha*d+rho1)`. The preserved deferred helper self-check compares these manual expressions; no decimal values were guessed or generated.

Transfers: ab,k1 has Y(.5,.5), logits(.5,.5,0,0), exact-real PPL2exp(.5)+2; abab,k2 has Y(1,1), logits(1,1,0,0,0), PPL2exp1+3. Text a,k0 is also a valid one-target case (first encoded piece, not necessarily merged). Zero E/bias gives Y0/uniform1/V/meanlnV/PPLV/dU0. Changing an unobserved EOS embedding changes raw metadata, not the wrapper's dependent features/loss/readout derivatives. Fixed-ID causal-prefix invariance does not imply BPE character-prefix invariance.

By hand from actual loops, forward steps=T²+43T+3TV+4; defaultT2,V3 is112. Wrapper extra default25 and tokenizer default22 give159. General total excluding tokenizer=T²+46T+4TV+3V+8, and the conservative tokenizer<=57 yields total<=287<512. Tensor counts: tokenizer18/29/37 at k0/1/2 plus forward57 plus wrapper10 =85/96/104. These are handwritten source counts, not observations. Deferred assertions encode these counts without having run.

## Deferred owner/D entry points and risks

After separate human clearance only, D/lead should invoke all declared checks explicitly once, without import/query side effects:

- `iv43._helper.source_self_check()` (same helper implementation as `tiny_reference.source_self_check()`): dependency path/FFN binding identities; full raw/key/dtype guards; exact forward/row metadata/counts; default analytic attention/features; real BPE streams; empty/bad-ID/EOS boundaries; fixed-ID causality; detachment.
- `iv43.source_self_check()`: exact root/first28/all-flat summaries/text order; default159/85, transfer96/104; nested24/4 limits; full raw-gradient shapes and inactive zeros; interleaved contractions; unmerged one-target, transfer/uniform/unused parameters and complete fault envelopes.
- `iv43._helper._bpe.source_self_check()`: retained BPE helper declaration, independently invoked; neither new check silently runs it or the other new check.

For forward adapters, use `trace=helper.tiny_trace(); forward=helper.forward_tiny(dict(helper.NUMERIC_DEFAULTS), input_ids, trace)` and read `trace.steps` separately. Get Y/Logits/P/full raw arrays from forward tensors, or row distributions from `forward['rows']`; provisional top-level backend keys are gone. Complete wrapper adapters bind `iv43.derive_iv43(dict(iv43.DEFAULT_IV43))`. CLI state is full replacement, not a patch. Future subprocess tests must cover malicious cwd and preexisting sys.modules component binding/restoration. All remain UNRUN.

Other owned D source entry points remain `tests/unit/p10/iv43.test.ts`, `tests/unit/platform/p10b-python-parity.test.ts`, `tests/unit/platform/p10b-readout-gradient.test.ts` and `oracle/p10/{tiny_authority,iv43_decimal}.py`; E browser source is `tests/e2e/p10/iv43.spec.ts`. B2 did not derive schema from tests/oracles or execute/read their authored numerical logic. D retains independent authority and must review complete ordered records/provenance, fault envelopes, floating/libm enclosures, computed-logit ties/subnormal bias, causality and smooth readout-only finite differences. Existing self-check tolerances are developer anchors, not independent error certificates.

Final source inspection found no remaining core-math/schema adoption blocker in these three files. Actual import/CLI/helper identities, NumPy behavior, Python syntax/runtime, complete TS/Python/independent parity, finite-difference tolerances, UI/source display, browser/a11y/offline/build behavior and all V0–V6 acceptance remain deferred. No check is called passing; no reference is called runtime-frozen. Lead owns final C/A/D/E/renderer/five-answer gate, manifests/registry/ledger and Git integration.

## FINAL NO-WRITE handoff

NO-WRITE: B2 bounded source work is complete. No further writes are planned. Lead must close B2 before transferring these three paths. Remaining work belongs to lead/D/E: review this final actual API/source/metadata binding, complete cross-source assurance and Part X integration, and later obtain separate human authorization before any execution. Zero nested agents, zero heavy execution, zero Git mutations. SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED.
