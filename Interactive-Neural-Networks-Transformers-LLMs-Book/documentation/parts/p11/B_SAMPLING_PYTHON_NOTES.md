# Packet XI B — final canonical NumPy handoff

SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED.

IMPLEMENTATION COMPLETE — UNVALIDATED — OWNER VALIDATION REQUIRED.

The five owned sources are complete after the owner's explicit 2026-10-22
numerical-inventory adoption. This final note supersedes all earlier staging:
compute_sampling and generation_record now exist and return full records;
there are no staged bundles or unresolved wrapper adapter names. Owner/D
independent integration and the whole-Part gate remain separate. Every check
is UNRUN. No Python, authored import, numerical scratch or test discovery ran.

## Exact ownership and source reach

Existing locked worktree only, baseline c4236b4408925af783be5db66f2a5605a7482af9.
Book root:
`/media/mario-geometry/WD_SN7100_NVMe/coding-projects/interactive-books-worktrees/book-iv-development/Interactive-Neural-Networks-Transformers-LLMs-Book`.

Exactly five B paths changed:

1. `code/python/p11/sampling_reference.py`
2. `code/python/p11/generation_reference.py`
3. `code/python/p11/iv46.py`
4. `code/python/p11/iv47.py`
5. `documentation/parts/p11/B_SAMPLING_PYTHON_NOTES.md`

All sibling source writes used require_escalated with a Book IV source-only
reason. Old p11a, all previous Parts, protected IV08/25, Books I–III, shared
registries, oracle/fixture/test/teaching/UI sources, ledgers and Git remained
outside B writes. No dependencies added. Zero Git mutations, nested agents,
spawn/resume/delegation or app-thread messages. No usable parent ID was supplied;
this owned note and the final response are the owner handoff surface.

## Adoption and canonical callable surfaces

Read complete dispatch, master execution/authoring/numerical contracts, exact
curriculum46/47, owner derivations, old actual choice/Tiny/IV39/BPE/token and
head/component/FFN dependencies, all four actual new TS cores and the entire
B_AUTHOR_NOTES inventory. Final serialization began ONLY after owner adoption.
Owner subsequently adopted the ten UI exercise IDs/answer vectors; those
sources are A/C/D responsibilities, not extra canonical write scope.

- `iv46.DEFAULT_IV46`: immutable copied mapping; conventional guarded
  `derive_iv46(state)` delegates to `sampling_reference.compute_sampling`.
- `iv47.DEFAULT_IV47`: immutable copied mapping; conventional guarded
  `derive_iv47(state)` delegates to `generation_reference.generation_record`.
- Both wrappers use only explicit file-relative dependencies. No arguments use
  copied complete defaults. One JSON argument REPLACES the full state; partial
  state is invalid. `-` reads replacement JSON from stdin. Malformed JSON uses
  the unavailable triple. Queries/defaults/imports invoke no self-check.
- Python results are detached JSON-compatible dictionaries/lists. NumPy is the
  actual float64/int32 numerical storage; scalar loops preserve operation order.
  TS additionally freezes its snapshot. Python does not claim runtime freezing.
- `sampling_state` exact builtin dict/key check precedes V integer3..5, every
  z0..4 including inactive in[-40,40], then all four options in raw order.
  Raw10 order/default: V3,z0=1,z1=0,z2=0,z3=0,z4=0,temperature1,topK3,topP1,seed0.
- `sampling_options(options,V)` first checks actual finite V, integer3..5,
  BEFORE options inspection. Then exact builtin dict/four own fields, then
  temperature[.25,4], topK integer1..V, topP>0<=1, seed integer0..4294967295.
  VNaN/Infinity/bool => NONFINITE, finite2/3.5 => INVALID_INPUT even with bad
  options. Direct leaf assertions cover these cases and hostile subclasses.
- `rng_step(seed)` returns exact ordered seed,signedProduct,increment,sum,
  nextSeed,uniform,drawCount. Python integer low32 modulo/sign conversion models
  Math.imul; exact signed sum then unsigned modulo; dyadic nextSeed/2^32. The
  former staged u spelling is removed. import json is present in the sampler.
- `sample_next(logits,options,trace,prefix='sample')` checks actual nonempty
  prefix, exact builtin list/tuple or supported exact dense numeric ndarray and
  length3..5, four options/domains, then every logit finite. Exact types reject
  custom indexing/subclasses/bool/object arrays before reading their entries.
  It reuses readonly choice_reference.direct_distribution with explicit trace
  and prefix. Derived logits have NO raw slider clipping. Finite arithmetic
  guards remain; no epsilon, replacement candidate, black-box random choice,
  rounded-P sorting or external token map exists.
- `generation_state` exact builtin raw33 first, text TYPE first, old26 numeric
  fields in original order, strategy0/1, four options, maxNew1..2. Thus greedy
  and eventual EOS do not bypass inactive or sampling controls.
- Raw33 order: text='a',merges,e00,e01,e10,e11,e20,e21,e30,e31,e40,e41,
  u00,u01,u02,u03,u04,u10,u11,u12,u13,u14,b0,b1,b2,b3,b4,
  strategy1,temperature1,topK3,topP1,seed0,maxNew2. The old26 defaults are copied
  exactly from Tiny, with full E[5,2],U[2,5],Bias[5].
- `generation_prompt(text,merges)` returns the actual `(prompt_record,ids)`
  canonical tuple (ids real int32). Type, merges finite/integer0..2, UTF16>6,
  strict surrogate/UTF8 byte>6, a/b alphabet, empty, actual BPE N>3 priorities.
  Manual UTF8 precheck validates only; actual readonly IV39 tokenizes once with
  corpus abab/EOSoff and supplies every saved rule/step/tensor/text. No old
  inferencePrompt cap2 bypass, crop, native codec answer or retokenization.
- `_tokenizer_rules(prompt)` reconstructs only actual saved learned rules for
  the strict reverse decoder. `generation_record(state)` directly calls Tiny
  on actual observed IDs, never derive43 loss or derive44 external append.

## Full ordered records, storage and branch evidence

IV46 root status,outputs,steps,tensors, NO texts. IV47 root additionally texts
last. Errors only status,code,reason. All steps id,label,equation,explanation,
inputs,outputs. All tensors id,shape,axes,dtype,values,provenance,precision.
The full ordered numeric/step/tensor/provenance/text schema in adopted actual
B_AUTHOR_NOTES and the four TS cores is matched, with every flattened output
retained in step/key order. No computed decimal is taken from TS or a fixture.

SampleDecision order exactly classIDs,logits,scaled,base,rankCompact,rankIDs,
topKMask,topKRunning,topKMass,topKP,nucleusCompact,nucleusIDs,nucleusBefore,
nucleusRunning,nucleusCrossed,nucleusContinue,finalMask,finalRunning,finalMass,
finalP,cdfCompact,cdfIDs,cdfBefore,cdfRunning,rng,selectedCDFIndex,sampledRow,
sampledID,sampledProbability,candidateCount,positiveCount,fallback,tensors.
Base is the full real readonly direct-distribution return, including its eleven
tensors and compact-tie greedy metadata. BaseNextID is never relabeled sampled.

Sampler step order: scale; all readonly base steps; rank; topk_mass;
topk_normalize; nucleus; final_mass; final_normalize; cdf; rng; select.
Rank uses actual computed scaled scores then ascending PUBLIC ID ties. Top-k
mass sums stored baseP in that rank order, saving all masks/actual running sums.
Nucleus visits include first crossing; p1 retains ALL topK despite rounded
prefix1. Final mass sums stored topKP again in rank order. Removed entries exact0.
CDF separately orders RETAINED entries by public ID and saves every real sum;
no forced last1. Zero-P retained entries are skipped in selection. Strict <
implements half-open intervals. Fallback is the actual defensive last-positive
policy/flag; no invented positive-fallback fixture or supplied-uniform API.
Exactly one LCG draw per sampling decision even for one candidate.

Exact39 sampler tensors in adopted order:
InputLogits,ScaledLogits,BaseClassIDs,BaseZ,BaseShifted,BaseTerms,BaseDenominator,
BaseLogS,BaseLSE,BaseP,BaseNextRow,BaseNextID,BaseNextProbability,RankCompact,
RankIDs,TopKMask,TopKRunning,TopKMass,TopKP,NucleusCompact,NucleusIDs,
NucleusBefore,NucleusRunning,NucleusCrossed,NucleusContinue,FinalMask,
FinalRunning,FinalMass,FinalP,CDFCompact,CDFIDs,CDFBefore,CDFRunning,RNGState,
RNGArithmetic,Uniform,SampledRow,SampledID,SampledProbability.
All axes/shapes/provenance follow actual adopted literals. Floating evidence
float64 precision8; IDs/maps/masks/counters int32 precision0; RNGState
[seed,nextSeed] and RNGArithmetic[signedProduct,increment,sum] are EXACT
integer-valued float64 precision0. No unsigned state narrows through int32.
Root IV46 prepends RawZ. Its first four outputs are sampledID,sampledProbability,
candidateCount,nextSeed, followed by all26 adopted summaries and trace aliases.

Generation first four generatedTokens,modelCalls,workTokens,finalSeed; every
other adopted summary, actual per-call suffix, tokenizer alias and flattened
step output follows in exact order. Tensors: full actual Tokenizer region;
for each actual call Call{j} all57 forward tensors and sampling-only Call{j}Sample
all39; then adopted outer17 sampling/15 greedy tensors. No absent call/phase,
RNG/filter, loss, gradient, training or cache placeholders. Actual learned BPE
texts are copied; root decoded is the real strict decoder of retained ResultIDs.
All model tensors retain full inactive E/U/bias and complete active P/logits.

Raw model P is ALWAYS gathered at the selected compact row of the actual last
forward row, including non-greedy sampled IDs. Sampling additionally gathers
that row's actual temperature-base P and FinalP. Step decision order is model,
temperature-base,sampling; sampling-only call-summary suffix order is Sampling,
TemperatureBase,Uniform,CandidateCount,Fallback, exactly as adopted. Greedy omits
sampling probabilities/arrays/draws and preserves its actual model probability.
The decision being deterministic never overwrites that probability with1.

Loop: observed IDs<=3 before every actual call; absolute positions0..T-1, all
57 tensors/steps retained; choose last row; append exact selected public ID;
stop AFTER append in EOS1→TOKEN_BUDGET2→CONTEXT_LIMIT3 precedence. All stop
predicates saved, including superseded ones. Only continuation extends observed
prefix. Final emitted ID is pending and has no invented embedding/RoPE/Y/P row.
InitialN3 may emit logical ID4, then stop without processing T4. EOS is never
fed. Repetition allowed. ConsumedGenerated marks only actual subsequent input.
No eviction/cache/retokenization/sequence-likelihood or language-quality claim.

## Manual mathematics and counts — NOT measurements

Default46 fullP=(e,1,1)/(e+2), rank/CDF a,b,EOS. Seed0 gives1013904223,
uniform<1/3, selecting a; actual finalP comes from stored reductions, not a
substituted ideal formula. topK1 gives finalPa1 but STILL draws. V5 score tie
at compact2/3 ranks ab256 beforeEOS512, while old greedy chooses compact2.
Five equal scores/k3 retain compact[0,1,3]. MIN_VALUE/4 may round to0 and tie;
rank follows actual scaled scores. Raw +/-40/tau.25 has shifted>=-320 positive
tails; derived helper[0,-1000,-1000] truthfully permits underflow to[1,0,0].

Independent paper products:7306*m=31379031064576 and18851643*a=31379031064575,
so inverse=-18851643 mod m=4276115653. a*634785765=1056616775486625; plus c
=1056617789390848=246013*m, hence uniform0. Adding m/2 to seed yields2782269413;
odd multiplier shifts endpoint by m/2, giving2147483648/exact uniform.5.
[0,0,-1],k2,p1 yields final[.5,.5,0], RETAINED CDF[.5,1]; u.5 selects b98.
No removed EOS CDF entry. Helper[-1000,0,0],k3,p1,uniform0 skips zero a and picksb.
Both anchors and correct float64 uint32 metadata are deferred assertions.

Second default endpoint1196435762 follows1687669940693298=392941*m+1196435762.
Both first uniforms<1/3 since their triples3041712669,3589307286<m. Max seed
signedProduct=-1664525 and next1012239698. A loose64u CDF rounding allowance
is far below finite-grid gap2^-32; no fabricated fallback1 or u1 fixture.
A seed fixes a deterministic pseudorandom finite32-bit grid, not independent
continuous draws, exact empirical frequencies or quality. Near boundaries,
each language's independently validated stored path may differ; canonical
Python never injects TS probabilities or coerces actions to force equality.

Default47 prompt[97], actual inputs[97] then[97,97], emissions[97,97], logical
[97,97,97], decoded aaa; modelCalls2,workTokens3,newTokensConsumed1,draws2,
finalSeed1196435762,scoreCells5,pendingPosition2,stopTOKEN_BUDGET. Greedy same
hand path draws0/seed0. Strong EOS makes one call/no EOS gather. N3/nonEOS
stops context after one call; maxNew1 budget precedes context. Fixed learned
ID256 append preserves piece boundaries rather than merging the logical stream.

Explicit non-greedy probability assertion: all E0,bias[0,1,-1],tau2,k2,p1,
seed0,maxNew1 selects a97 although greedy prefers b98. Its raw model P is
1/(1+e+e^-1), temperature-base P=1/(1+sqrt(e)+1/sqrt(e)), final-policy
P=1/(1+sqrt(e)); these are strictly increasing. Assertions gather at selected
row, bind all actual copies and exclude sampling-only fields in greedy.

Sampler2V+13 steps: V3=19,V5=23. IV46 adds setup/finish:21default/25max,
forty root tensors. Default47:17 tokenizer + F1V3 57 + F2V3 112 + two sampler
19 + final decoder6 + outer6=236steps. Tensors18+114+78+17=227. Greedy198/147.
Global source step bound F2V5+F3V5=124+187=311 plus sampler46+prompt55+reverse18
+outer6=436<476<480<512. Prompt with two merges has14 training steps, <=4
corpus encodes+6 source encodes+12 target scans+5 corpus inverse+3 target
expansions+6 target scalar decodes+setup/roundtrip2=52<=55. Final reverse<=4
ID expansion/strip steps+14 scalar bytes=18. No hidden/truncated operation.

## Actual raw-display and loader closure

IV46 EXACT THREE files:

1. code/python/p11/iv46.py
2. code/python/p11/sampling_reference.py
3. code/python/p11/choice_reference.py (readonly)

IV47 EXACT ELEVEN files:

1. code/python/p11/iv47.py
2. code/python/p11/generation_reference.py
3. code/python/p11/sampling_reference.py
4. code/python/p11/choice_reference.py (readonly)
5. code/python/p10/tiny_reference.py (readonly)
6. code/python/p09/iv39.py (readonly)
7. code/python/p09/bpe_reference.py (readonly)
8. code/python/p09/token_reference.py (readonly)
9. code/python/p06/head_reference.py (readonly)
10. code/python/p07/component_reference.py (readonly)
11. code/python/p07/ffn_reference.py (readonly)

Loader graph: iv46→adjacent sampling→adjacent choice; iv47→adjacent generation
→adjacent sampling, p10/Tiny and p09/IV39. Tiny→component,FFN,head,BPE;
IV39→BPE; each BPE→adjacent token. All actual paths derive from __file__, no
cwd/sys.path lookup or old inference import. The readonly Tiny loader's
canonical component binding/restoration for FFN stays unchanged. NumPy is the
only external runtime dependency, all remaining imports standard library.

Generation guarded catches BOTH loaded codec identities (Tiny's BPE and
separately loaded IV39/BPE), the loaded sampling/choice fault class, and the
neural component/head/FFN family, plus arithmetic overflow/floating exceptions.
The explicit leaf assertions exercise every declared fault family when later
called; no class identity is guessed from a different loaded module instance.

## Exact deferred self-check graph — ALL UNRUN

EIGHT FILES each declare one source_self_check: new sampling_reference,
generation_reference,iv46,iv47; old choice_reference,tiny_reference,iv39,
bpe_reference. Token/head/component/FFN declare none. New four checks are LEAVES;
old choice/Tiny are leaves. Only old nested edge: IV39 check→its BPE check.

After explicit human execution clearance, load iv46 and iv47 by their absolute
files. Let sampling=iv46._helper, generation=iv47._helper. SEVEN explicit calls:

1. generation._iv39.source_self_check() — reaches readonly BPE check ONCE.
2. generation._tiny.source_self_check().
3. sampling._choice.source_self_check().
4. sampling.source_self_check().
5. generation.source_self_check().
6. iv46.source_self_check().
7. iv47.source_self_check().

Count by resolved declaring (file,function); duplicate loaded codec/sampler
instances do not justify duplicate check calls. Do NOT call another BPE check.
No import, normal derive/default/JSON/stdin query or new check body calls any
other source_self_check. Assertions require __debug__. They are canonical
source regressions, NOT independent mathematical oracle authority. D owns
conditional-witness verification, negative mutations, fixture/path margins,
V5/CLI/hostile-loader harnesses and independent full-source integration review.

## Final manual source review and NO-WRITE handoff

Reread all four final owned Python sources as TEXT against adopted actual TS
order/names/provenance/texts. All raw inactive fields validate; V-before-options
and text/numeric/Unicode priorities remain intact. Guard catches cover distinct
loaded families. Full records retain all actual evidence; json import/uniform
key reach, wrapper adapters and no-implicit-check routing were inspected.
No runtime assertion, syntax/compiler check or import was attempted.

B stops ALL writes now before any context compaction. This is the exact
NO-WRITE handoff. Lead must CLOSE this predecessor before assigning these same
five files to fresh B2 for any follow-up; no self-renewal or overlapping owner.
Current B has no known outstanding implementation adapter. Remaining work is
owner/D independent review/conditional-witness and full UI/teaching gate,
shared registration/ledger/Git (owner only), then later authorized validation.
The owner may relay canonical names/three-eleven raw closure/eight-file check
graph to C/D/E. No app workaround was used.

ALL checks UNRUN: imports/modules, tests/discovery, Python/NumPy/numerical scratch,
oracles/fixtures generation, V0–V6, TS/typecheck/compiler/build/install/server,
browser/Playwright/screenshots/a11y/offline, bench/profile/training. IV08/25
remain source-protected, NOT runtime-frozen. No test pass, numerical acceptance,
freeze, release, push, merge, deployment or licensing claim. Zero nested agents.
