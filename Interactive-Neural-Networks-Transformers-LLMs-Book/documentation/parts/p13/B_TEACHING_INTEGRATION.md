# IV52 teaching and quiz integration — early findings

**SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED.** Bounded fresh source-only assignment; no chapter acceptance. Accepted baseline remains **51 chapters / 255 exercises / 12 whole Parts**. All execution and authored checks **UNRUN** under the FluxGeo hold.

Exclusive writes: `tests/unit/p13/iv52-exercises.test.ts` and this note. UI, MDX, numerical cores, Python, oracle, shared sources and ledgers remain read-only. No Git, old Books, nested delegation, browser or app messages.

Early actual-source findings: `exercisesIV52(result)` is a factory taking the real defined result, not an array. It publishes exactly five IDs with answers `[1,0,1,0,2]`; Q3 binds the whole saved batch and Q4 reads `optimizer_setup` (SGD/Adam crossed with eta=0/>0). Q1/Q2/Q5 explicitly name scope/reset/transfer. All 26 numeric controls are exported; the two text controls are wrapper props, and TrainingView has three independent inspection selectors. Tests must use real `deriveIV52` and this factory; no synthetic result or mock UI.

Parent issue carried from the required `B_FINAL_SOURCE_AUDIT.md`: F2 is reported OPEN there—canonical inherited old-forward prose differs from the mandatory TS/independent public binder. This packet has not yet independently inspected that Python repair state and must not claim F2 fixed. F1's duplicate browser locator is reported closed in source. These are prior audit findings, not execution evidence or permission to edit other paths.

Complete MDX/manual algebra, raw Python closure and real prerequisite-map review is in progress; the final inventory below will identify the bounded evidence and concrete remaining issues before NO-WRITE handoff.

## Completed bounded H source review

**IMPLEMENTATION COMPLETE — UNVALIDATED — OWNER VALIDATION REQUIRED.** **SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED** applies to this teaching/quiz integration scope only. No whole-chapter source gate, acceptance, freeze or release is granted.

Read applicable root AGENTS and checked the actual src/tests/documentation ancestry for more scoped instructions; none was present in the inspected directories. Read signed `documentation/dispatch/p13b.md`, primary master, chapter-authoring and tensor contracts, exact curriculum52, owner preparation and independent FIRST paper. Read complete actual `IV52Lab.tsx`, `TrainingView.tsx`, the complete 374-line MDX in bounded slices (including rereading truncated math/optimizer gaps), both complete TS training cores, the actual `TextLessonLab.tsx`, and required B_UI_NOTES/B_TEACHING_NOTES/B_FINAL_SOURCE_AUDIT. Earlier pending stages in those notes are historical; their final handoffs determine their reported scope.

Additional bounded source reads covered the actual accepted packing helper, tiny defaults/forward/FFN/readout and directDistribution, existing p13 unit conventions, real prerequisite resolver/maps/path builder, and the eleven canonical files' imports/loaders/check declarations. These reads establish teaching/source bindings; this packet does not claim a fresh complete numerical or public-binder audit of all inherited Python bodies, independent authorities, owner endpoint packets or browser source.

### Beginner manuscript requirements, independently reviewed

| Requirement | Actual evidence and conclusion |
| --- | --- |
| Gentle problem and real inputs | Opens with scoring versus actual parameter replacement before equations; authored a/b documents and abab corpus are identified. Learning objective/title/prerequisites match curriculum52. One actual zero-prop IV52Lab client island follows the objective. |
| Vocabulary, symbols and shapes | Defines parameter, logit, softmax, target, NLL/nats, gradient, optimizer, reduction, tensor, embedding, attention, norm, FFN, RoPE, SGD/Adam, residual, sqrt/exp/ln/abs and moment correction. j/t/d/c, Tj/V/R/N, U/b/Y and theta/eta/m/v/betas/epsilon are explained. Scalar d/A versus index/document labels and later reused R/G budget symbols are explicitly disambiguated. Shapes use genuine [1,Tj,2], squeezed [Tj,2], U[2,5], b[5], active [Tj,V], dLogits[R,5] and optimizer[15]; feature multiplication and bias broadcast are justified. |
| Worked arithmetic | Starts from embedding (1,0), mean1/2, variance1/4, normalization epsilon1, alpha/d/r/A, genuine zero-angle RoPE and 2x3x2 FFN with computed third unit. Gives both real EOS targets, p/q/s, all fifteen exact-real gradients and simultaneous SGD coordinates, actual Adam operation order/intermediates and b2 worked update. No fabricated binary64 decimal or curve. |
| Actual interaction | Names both text controls, all five numeric groups, native labels/selectors, actual defaults, fresh-one-step-on-edit, invalid/unavailable behavior, trace navigation/reset and complete saved evidence. Reset's mounted local-selector limitation is disclosed. Three inspection selectors index saved storage and never enter the exercise factory. |
| Why the math works | Derives stable gap+logS NLL, mask*(P-indicator)/N and ordered feature contractions. Explains simultaneous updates and fixed-Y dependency boundary; post loss genuinely recomputes readout/distribution on saved Y. Two selected documents mean two isolated B=1 forwards, not a packed B=2 decoder. |
| Actual Python | Eleven actual raw imports pair with eleven PythonSource panels; detailed four-stage scalar/NumPy-storage guide, full-record entry, complete raw28 replacement/stdin examples and explicit deferred check leaves. Module loading and querying are distinguished from invoking validation. File-relative loader/temporary FFN binding is explained; no oracle supplies production answers. |
| Misconceptions and boundaries | Includes unequal-length symbolic and concrete 1/12 weighting counterexamples; actual admissible overshoot with finite bias below raw bound; no monotonicity promise. Distinguishes loss masking from attention, unused masks from real rows, inactive zeros from probabilities, N0 from objective0, raw bounds from finite derived state, eta0 weights from Adam state and fixed arrays from certified encoder origin. Conditional V3 premises and narrow domain remain explicit/unverified. |
| Five graded cases | Sole factory has IDs readout-only/reset-hand-case/live-masked-mean/live-optimizer-state/transfer-loss-increase (each prefixed iv52-), answers [1,0,1,0,2], three distinct options and explanatory feedback. Q1 intuitive scope; Q2 reset shape/count arithmetic; Q3 actual saved sum/N arithmetic; Q4 current optimizer/eta prediction/state; Q5 transfer counterexample. This matches the required 1 intuition + 2 arithmetic/shape + 1 interpretation + 1 transfer. No duplicate graded set exists in MDX. |
| Recap, prerequisites, bridge | Five concrete takeaways and IV53 checkpoint/state bridge. Actual II/III maps and resolver are read; route availability/network/rendering remain unverified. IV08 remains the manual full-backprop reference. Neither IV08 nor IV25 is claimed runtime-frozen. |

No new confirmed teaching, five-question answer, symbol/shape or control mismatch was found in this bounded independent review. This conclusion is manual source review, not a compiler, render, numerical, oracle, parity or browser pass.

### Independent manual mathematics

Normalization of (1,0) gives alpha=1/sqrt5 from (1/2)/sqrt(5/4). The singleton attention residual is (1+alpha,-alpha); recentering gives (d,-d), d=1/2+alpha. LN2 yields (r,-r), r=d/sqrt(1+d²); the genuine three-unit FFN retains (r,0,0), giving Ya=(A,-alpha), A=1+alpha+r. The b case swaps coordinates. Default active logits are (A,-alpha,0)/(-alpha,A,0), so each EOS loss and their N2 mean is ln Z, Z=exp A+exp(-alpha)+1.

With p=exp A/Z, q=exp(-alpha)/Z, s=1/Z, gradient rows are (p,q,s-1)/2 and (q,p,s-1)/2. Contracting Ya/Yb gives G=(Ap-alpha q)/2, H=(Aq-alpha p)/2, K=(A-alpha)(s-1)/2, J=(p+q)/2; all fifteen gradients are [G,H,K,0,0,H,G,K,0,0,J,J,s-1,0,0]. All table entries and the chapter's three updated default logits follow by substituting thetaNew=theta-g/10. These are exact-real identities. The authored test binds actual saved intermediates/shapes/targets and their copy identities without pretending that independently simplified real expressions are binary64 fixtures or fitting a tolerance.

For unequal lengths, tokenMean=(muA+2muB)/3 and documentMean=(muA+muB)/2, hence documentMean-tokenMean=(muA-muB)/6. All U0/bias(1,0,0,0,0), A=a/B=aa makes losses ln(e+2),ln(e+2)-1,ln(e+2); the means differ by +1/12. The actual Q3 and its corrective feedback use the total token denominator, never the inspected row or document count.

For transfer, two included rows share Ya, with target frequencies (1/2,0,1/2). A unit SGD step changes logits by -C(P-f), C=1+A²+alpha², so centered xNew=1-C(Pa-PE)/2 and wNew=-4-3CPb/2. Alpha>4/9, d>17/18 imply r>2/3 and A>19/9; C>2291/405>11/2. e>65/24>27/10 gives e³(e²-7)>3, equivalent to Pa-PE>3/4. Thus xNew<-17/16. Since sinh1>1, 2cosh(17/16)-2cosh1>1/8>exp(-4). Taking ln after adding positive exp(wNew) proves LAfter>LBefore. Bias b1New=-4-Pb<-4 is valid finite derived state. The question, MDX and source-only assertions agree; no numerical verdict has been observed.

First Adam from zero has mNew=(1-beta1)g/vNew=(1-beta2)g², corrected mHat=g/vHat=g² in exact reals, giving thetaNew=theta-eta*g/(abs(g)+epsilon). The saved implementation retains unsimplified moment/correction/root operations. SGD leaves unused m/v/tAdam0; both methods complete one available update, Adam tAdam1 even at eta0. N0 has no update. Every new coordinate uses the same old gradient.

The narrow conditional V3 section states h=2^-12, u=2^-53, R=8192u, G=32768u and M3*h²/6+2R/h+G, with explicit fixed-feature one-byte/N2/V3-or5/default-other-coordinates domain, exact endpoints and separate RN-even/gradual-underflow/no-FMA/four-ULP elementary premises. This packet neither widens that domain to the separately noted multi-boundary local check nor certifies its floating-point/library assumptions.

### Actual Python closure and genuine prerequisite bindings

Exactly eleven distinct raw source paths in panel/import order:

1. code/python/p13/iv52.py
2. code/python/p13/training_reference.py
3. code/python/p13/packing_reference.py
4. code/python/p09/iv39.py
5. code/python/p09/bpe_reference.py
6. code/python/p09/token_reference.py
7. code/python/p10/tiny_reference.py
8. code/python/p07/component_reference.py
9. code/python/p07/ffn_reference.py
10. code/python/p06/head_reference.py
11. code/python/p11/choice_reference.py

Actual loader edges are iv52→training→packing/tiny/choice, packing→iv39→bpe→token, tiny→component/ffn/head/bpe; FFN's bare component import is temporarily bound/restored by tiny. NumPy and stdlib are external. Eight named check declarations are three new plus packing/iv39/bpe/tiny/choice; inherited iv39→bpe is the declared nested check edge. Eleven files can yield multiple module instances. These are text inspections, with zero import/discovery/query/check execution.

Read actual `PrerequisiteLink.astro`, registry.ts, paths.mjs and local book-ii/book-iii maps. Default Book II origin https://interactive-math-foundations.pages.dev/ resolves II.9→matrix-vector, III.7→partial-derivatives, III.8→gradient-directional-derivatives, III.14→numerical-differentiation, VIII.3→error-propagation-conditioning. Default Book III origin https://interactive-machine-learning.pages.dev/ resolves III-05→parameters-loss-optimization, III-16→softmax-regression, III-04→training-validation-testing. Paths are /chapters/<slug>/ and configured origins are supported. No old Book was opened; no web request or link-health claim. Local planned IV53 is rendered as planned until owner availability is registered.

### Test source delivered

`tests/unit/p13/iv52-exercises.test.ts` imports the actual exported `exercisesIV52(result)` factory, `iv52Controls`, DEFAULT_IV52 and deriveIV52, with real defined-result narrowing. Existing Vitest and node:fs are used; no new framework/dependency, subprocess, mock, synthetic record, DOM render or synthetic UI is introduced. Tests are future executable source only; none of these imports or assertions was evaluated.

Coverage: eight real raw configurations pin five IDs/[1,0,1,0,2]/three distinct nonempty options and feedback. Four optimizer/eta rows bind exact saved setup/counters and branch-specific option/feedback, moment behavior, epsilon placement, eta0 preservation and completed updates. Reset binds two EOS sequences, Y[1,1,2]/U[2,5]/Hidden[1,1,3], actual saved intermediate/readout copies and equal two-row losses. Unequal lengths and whole selected masked B bind saved sum/N/current prompt, all real rows, retained positive NLL, zero weighted/gradient contribution, A-only absence of B neural tensors and N0 unavailability. Transfer binds actual loss-direction assertion, b1<-4, retained masked row, call counts and fixed Q1/Q2/Q5 wording across edits. Numeric controls pin all26 ordered keys/labels/min/max, categorical values/integer steps, open beta upper endpoint, epsilon minimum, all five group names and selected inactive-field rejection. The real wrapper source binds both textControls, byteBound2, generic labelled/named textarea template, actual factory/derive/projection props, defined-only questions, corrective feedback and three local inspection selectors. MDX has one actual lab and no duplicate graded definitions.

The full26 numeric keys are merges,batchSize,u00,u01,u02,u03,u04,u10,u11,u12,u13,u14,b0,b1,b2,b3,b4,eta,optimizer,beta1,beta2,epsilon,mA0,mA1,mB0,mB1. Textarea names are docA/docB, supplied by IV52Lab and rendered only by TextLessonLab; TrainingView owns inspection selects, not either textarea. No configuration, exports, caller, fixture or production change is required for this additional owner-runnable test file.

### Concrete parent handoff and remaining issues

The required F audit's F2 finding is real prior evidence, but its repair state changed during this read: actual `iv52.py` now calls `training_reference.old_forward_prose(step)` at the initial-forward copy site, and the updated B_PYTHON_NOTES has a G F2 early repair publication correcting the old overclaim. A bounded read confirms the repair hook and local metadata mapping exist without expanding imports/eleven-file closure. **Do not report F2 still wholly unimplemented, and do not mark it closed from this H review.** Parent/fresh final reviewer must read the complete final G publication and compare every metadata family/full public binder after G closes. This is outside H's exclusive teaching/test scope. F1 remains reported closed-in-source by the required final audit; H did not rerun/re-audit browser source.

Parent still owns final endpoint/V5 publication audit and chapter integration/checkpoint. Those files were not audited by H; no claim is made that the F audit's earlier missing-publication state remains current. Preserve the manuscript's narrower V3 domain versus the separately documented local multi-boundary case. No confirmed new teaching/quiz defect requires an unauthorized UI/MDX/core fix. Parent may adopt this test source after review; execution remains prohibited until explicit human clearance.

## Exact final handoff — NO-WRITE HANDOFF STOP

Changed paths, exactly TWO, under `/media/mario-geometry/WD_SN7100_NVMe/coding-projects/interactive-books-worktrees/book-iv-development/Interactive-Neural-Networks-Transformers-LLMs-Book`:

- tests/unit/p13/iv52-exercises.test.ts
- documentation/parts/p13/B_TEACHING_INTEGRATION.md

Every sibling-source read/write after initial skill loading used source-only require_escalated with an absolute workdir. Only bounded static reads, manual algebra and literal text writes occurred. The two owned files were manually reread; no parser/linter/whitespace checker was executed. No UI/MDX/core/Python/oracle/fixtures/registry/ledger/earlier-Part/protected source edits. No Git operation, old Book access, worktree, nested delegation or app message. Nested agents0; Git0; authored execution0.

All imports/discovery/tests/assertions/Python/NumPy/oracles/finite differences/fixtures/TS/typecheck/build/install/browser/screenshots/accessibility/offline/training checks remain **UNRUN**. Accepted **51/255/12 unchanged**. IV08/IV25 remain **source-protected, not runtime-frozen**. Runtime integration, numerical/library premises and actual rendered/accessibility/link behavior remain unverified.

The durable note and final response are the parent handoff; no task-message workaround is authorized. Parent must close H before ownership transfer. **NO-WRITE HANDOFF STOP.**
