# Packet B independent authority — IV-32 / IV-33

Status: independent manual derivation recorded before reading packet B A/B sources. Source authoring only; no numerical calculation program, oracle, fixture generator, test, compiler, browser or build executed. Zero nested agents; zero heavy processes. Signed p07b.md supersedes draft ambiguities; exact plan32/33 identities govern. IV08/25 remain source-protected, not runtime-frozen.

## Independence and scope

Role D owns only oracle/p07/iv32_fraction.py,iv33_decimal.py; fixtures/p07/iv32.json,iv33.json; tests/unit/p07/iv32.test.ts,iv33.test.ts,b_support.ts; tests/e2e/p07/iv32.spec.ts,iv33.spec.ts,b_support.ts; this note. Before this record only signed instructions, draft manual algebra, curriculum32/33, existing packet A component APIs and p06 head APIs/test conventions were read. No packet B production/canonical imports enter either oracle. Fixtures are literal text, not generated observations. Final A/B/C and owner V3/V5 review is recorded below. The initial E2E allocation was transferred with zero writes, as recorded below.

## IV32 independent piecewise expansion

For one row (a,c), z_m=a*p_m+c*q_m+r_m, and I_m=1 if z_m>0 else0. On each region of fixed signs,
F_d=a*sum_m(I_m*p_m*v_md)+c*sum_m(I_m*q_m*v_md)+sum_m(I_m*r_m*v_md)+b_d.
This expanded polynomial, evaluated with exact Fraction inputs, is the authority; it does not compute the production hidden-then-matmul chain for its truth. Independent scalar z, max(0,z), products and ordered sums are also checked. At z=0 the activation is exactly0, but no derivative is asserted there. No b/t sum occurs. Editing a token affects only that row; editing shared parameters may affect every row, including other batches.

Default z rows (3,1,2),(2,2,0),(-1,1,-2); activated (3,1,2),(2,2,0),(0,1,0). First output products (3/2,0,1/2) and (0,-1/2,1/2), accumulated immediately from0, give (2,0). Remaining rows give (1,-1),(0,-1/2). Batch1 rows (1,-1),(0,0),(-2,3) give (1,1/2),(0,0),(0,-3/2). For input(1,-2), b1=(-1/2,1/2,-1), b2=(-1/4,1/8), z=(1/2,-3/2,2), F=(1/2,5/8). Shared f100=2 changes default F to (7/2,0),(2,-1),(0,-1/2). Zero output weights with b2=(1/4,-1/2) produce that bias, regardless of hidden activations.

## IV33 independent full-block algebra

D2 LayerNorm: delta=(a-c)/2, mean=(a+c)/2, variance=delta^2, denominator=sqrt(delta^2+epsilon), normalized=(delta,-delta)/denominator; affine each coordinate with its own gamma/beta. Decimal precision110 represents every binary64 input exactly via from_float; derived rows stay Decimal throughout.

Eliminate Q/K: C_hde=sum_f WQ_dhf*WK_ehf/sqrt(Dk); score_hij=sum_de N1_id*C_hde*N1_je. This four-term bilinear form is independent of the production projected-dot ordering. For allowed set J, P_j=1/sum_(k in J) exp(score_k-score_j), forbidden P exactly0. Shift cancels in exact real arithmetic. Choose an allowed anchor l and E_j=exp(score_j-score_l). Then head feature O_f=sum_(j in J) E_j*(sum_e N1_je*WV_ehf)/sum_j E_j. Derive attention output directly as sum_h [sum_j E_j*sum_e,f(N1_je*WV_ehf*WO_hfd)/sum_j E_j], without joining computed O or rounding N1 back to float. Record absolute weighted contributions separately, so signed cancellation never erases scale. R1=X+A, independent D2 LN2 of R1, expanded piecewise FFN, Y=R1+F. Whole block is unavailable if even one head/query lacks allowed keys; no partial output is truth.

Default N1=(1/2,-1/2),(0,0),(-1/2,1/2). Let s=exp(1/4), Z=1+s+s^2. Both heads' third-query P=(1,s,s^2)/Z; their raw Q/K signs both reverse. First-query P=(1,0,0), second=(1/2,1/2,0). Head0 O=(1/2,1/4,a), head1=-head0, a=(1-s^2)/(2Z), so A=(0,1),(0,1/2),(0,2a). R1=(3,2),(2,5/2),(-1,1+2a). Delta2=(1/2,-1/4,-1-a), variance2=(1/4,1/16,(1+a)^2), denominators=(sqrt13/2,7/4,sqrt((1+a)^2+3)). With u=1/sqrt13, v=(1+a)/sqrt((1+a)^2+3)>0, N2=(u,-u),(-1/7,1/7),(-v,v). FFN=(u,u/2),(0,-1/14),(0,-v/2); Y=(3+u,2+u/2),(2,17/7),(-1,1+2a-v/2). These are manual real expressions, not observed binary64 output.

Zero WO: A=0, R1=X, N2=N1, F=(1/2,1/4),(0,0),(0,-1/4), Y=(7/2,5/4),(2,2),(-1,3/4), so zero attention need not make Y=X. Zero W2 and b2=0: F=0, Y=R1, not generally X. Bias b2 prevents a blanket zero-W2 claim. n1gamma0=4,n1beta0=4 yields first N1=(6,-1/2), valid derived input outside raw[-4,4]; actual first A=(11/2,13/2), R1=(17/2,15/2). LN2 is again(u,-u), so first Y=(17/2+u,15/2+u/2). No clipping/revalidation is allowed. With B2,T1, changing batch1 cannot alter batch0. Causal earlier-token outputs cannot depend on future-token edits; mode0 can mix future values.

## Predeclared conditioning and budgets — never fitted

Exact: dyadic IV32 results, discrete fields/index/shape/key order, structural/forbidden zeros. Conditioned full-chain cases use epsilon1,epsilon2>=1/4 with modest parameters and fixed8192*binary64_epsilon*max(1,actual absolute contribution scale). This is an engineering allowance for this finite chain, not a universal guarantee. Tiny representable nonzero probabilities and tails require nonzero and relative-only8192eps; allowed binary64 underflow is a separate deliberately extreme case. Decimal algebraic identities use1e-80 relative for nonzero and conditioned absolute at cancellation.

Actual norm gain in infinity norm: max_d |gamma_d|*epsilon/(delta^2+epsilon)^(3/2). For each head/query/d, collapse values with WO to c_jd=sum_e,f N1_je*WV_ehf*WO_hfd. Logit-to-output gain=sum_j P_j*|c_jd-sum_k P_k*c_kd|, derived from the actual softmax Jacobian. Value gain=sum_j P_j*sum_e |sum_f WV_ehf*WO_hfd|. Bilinear score row-input gain uses actual N1 and C: sum_d |sum_e C_de*N1_je|+sum_e |sum_d N1_id*C_de| (safe even when i=j). Multiply that score gain by actual logit-to-output gain and add value gain, summing heads and taking max output coordinate. FFN gain=max_d sum_e,m(active) |W1_em*W2_md|. These measured-from-authority contributions/gains are reported by the oracle; they are not substituted with raw-input bounds. Compose G1 (LN1), GA (attention), G2 (LN2), GF (FFN): chain amplification <=(1+G2*GF)*(1+GA*G1). IV32 and fullblock zero/kink cases make no differentiability claim.

Large common shift inherits p06 absolute probability allowance128eps+8eps*(1+max actual allowed logit magnitude). Propagate absolute deltaP through the UNWEIGHTED allowed-key value/WO L1 sum, sum_j sum_e,f |N1_je*WV_ehf*WO_hfd| (the P-weighted absolute sum remains only the arithmetic/cancellation scale), then propagate only through actual LN2/FFN gains, with separate8192eps arithmetic allowance. It is not multiplied by arbitrary global input bounds. Tests inspect the actual saved operands/ordered numeric records independently of the highprecision truth, and owner V5 must compare complete ordered schemas rather than summaries.

## Final source review and outstanding checks

Final read-only review of A/B/C and owner V3/V5 completed below. No runtime acceptance/freeze is claimed. Fresh E owns browser-test source; owner reviews that source separately.

Owner review correction: the inherited translated-logit bound is absolute in probability, not relative. The Decimal authority now propagates it through unweighted allowed-key value/WO contributions, followed only by actual LN2/FFN gains. No program was executed to choose or fit this correction. Owner V5 was tightened independently and its current source was reread; final findings are below.

## Lead-approved bounded-context transfer

D acknowledged ZERO packet-B E2E file writes before transfer. tests/e2e/p07/iv32.spec.ts,iv33.spec.ts,b_support.ts transferred to fresh lead E; D will not write them. D retains independent oracles/fixtures/units/support/math review and final read-only A/B/C plus V3/V5 review. Zero nested agents; zero heavy processes.

## Final read-only source gate

SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED.

Actual A source reviewed: model/ffn.ts,iv32.ts,block.ts,iv33.ts; IV32Lab.tsx,IV33Lab.tsx,FfnView.tsx,BlockView.tsx,b_controls.ts. Actual B source reviewed: code/python/p07/ffn_reference.py,block_reference.py,iv32.py,iv33.py, with the final direct-helper validation-order correction reread. Actual C source reviewed in full: chapters/position-wise-feed-forward-networks.mdx and a-complete-transformer-block.mdx. These paths are under the exact absolute root in this note. No production source was imported/evaluated. FFN_DEFAULTS now explicitly carries Readonly<Record<string,number>> so dynamically inherited B/T/X callers retain numeric typing; this is source inspection, not compiler evidence.

The signed numeric sequence and complete serialization are matched in the TS/Python source:31/81 original field keys;8/48 tensors;25/136 default steps;49/364 maxima; all pre/h/f aliases; final output aliases first; all trace-flattened numeric records; no partial step.state. All hidden affines precede all ReLU records. Every output product is immediately accumulated in ascending index order, and bias is last. Block LN1/LN2 use actual existing featureNorm and both residuals use sameShapeAdd. Child attention executes actual unchanged p06 projection/attention/join helpers with activeX replaced by savedN1; only child setup is omitted, all22 child tensors/other steps remain with exact prefixes and bool mask preserved. DerivedN1=[6,-1/2] is explicitly tested without a raw-bound revalidation. Python catches the specific distinct _head.NumericalFault and rethrows component NumericalFault with preserved code/reason; any FULLY_MASKED_ROW makes the entire guarded block unavailable. Direct Python feed_forward now validates dimensions then every17parameter via.get before the tensor, matching TS failure precedence for missing/nonfinite known fields.

Views use saved records and indices only. BlockView passes stripped saved attention names to HeadView with its unique IV-33-attention namespace; the whole result still supplies B/T/H/Dk/Dv. Its local X/Y are N1/A. FfnView reads X in32 and N2 in33. Native controls cover every31/81 scalar including inactive fields; selectors change only view, and live exercise coordinates remain [0,0,0]. Teaching contains the complete default FFN products and full3-token block chain, defines local acronyms and every axis, distinguishes exact real expressions from saved binary64, displays raw maintained Python wrappers/helpers, and gives the zero-WO/zero-FFN/bias counterexamples with their assumptions. Table captions and labelled focusable scroll regions are present in source; no rendered accessibility check occurred.

All ten actual exercise return arrays and C outlines were compared directly. Zero-based correct option sequence is [1,2,0,2,1] in BOTH chapters:

| Chapter / actual ID | Correct reasoning | Index |
| --- | --- | --- |
|32 token-wise|Same shared17parameters, separate token computations|1|
|32 ffn-shapes|Hidden[B,T,3], output[B,T,2]|2|
|32 live-ffn|Savedffn_output_0_0_0 final running sum plus bias; default2|0|
|32 token-edit|Only edited row can change; token0 does not readx010|2|
|32 equal-outputs|W2=0 ANDb2=0 gives equalzero outputs for distinct inputs|1|
|33 pre-norm-order|LN1/MHA/X+A/LN2/FFN/R1+F with independent norms/skips|1|
|33 first-residual|Default(3,1)+(0,1)=(3,2)|2|
|33 live-block|Savedr2_0_0_0 skip+branch; default3+1/sqrt13|0|
|33 zero-wo|A=0,R1=X, yet FFN can changeY; defaultfirstY=(7/2,5/4)|2|
|33 zero-ffn|W2=0 ANDb2=0 givesF=0,Y=R1, possiblydifferentfromX|1|

Owner V3 read: tests/unit/platform/p07b-ffn-gradient.test.ts. Manual independent partials are(5/8,-1/8,0,1/4) for g=(1,-1/2), and(1/8,-3/8,0,-1) for g=(-1/2,2), matching both hard-coded arrays. All h=2^-8,2^-12,2^-16 perturbations explicitly compare both activation patterns to the initial one; initial|Z|>=1 excludes kinks. The probe is linear in each input coordinate within that region, so real central truncation is0. Fixed256eps*max(1,|Lplus|+|Lminus|)/h is predeclared roundoff source, not an observed pass.

Owner V5 read: tests/unit/platform/p07b-python-parity.test.ts and final OWNER_DERIVATIONS.md append. It compares every ordered numeric output/step-input/step-output/tensor descriptor/value and absence of state.32's dyadic cases are exact.33's conditioned cases use fixed8192eps with norm epsilon/gamma bounds, actual matrix column sums, actual Q/K/V magnitudes and bilinear/softmax/WO/FFN gain envelopes. The initial shift propagation issue was corrected before execution: arithmetic base8192eps*chain and inherited absolute deltaP*unweighted actual value/WO L1 shiftGain are separate; upstream LN1/score records do not acquire downstream shift allowance. Saved downstream norm-statistic/FFN envelopes use actual N2 centered features, epsilon/gamma and W1/W2 columns. All storedP locations are classified: semantic aliases, flattened rowp outputs, actual rowoutputs, head-mixinputp and the probability tensor. P=0 is strict; tiny nonzeroP must stay nonzero and uses relative-only comparison. The owner separately derives the conditional normal-positive relative shift allowance from logP gradientL1<=2; subnormal/allowed-underflow cases are separate. These are conservative engineering allowances on authored conditioned cases, not a universal rounding proof. No fitted tolerance or numerical execution occurred.

D unit source restores a synthetic omitted child setup ONLY for the existing independent p06 headContract checker: every actual child arithmetic record is consumed unchanged. It checks every B/T/H/Dk/Dv/mode, exact aliases/schema/operands/results, all48 tensors, masks and retained queries, causal/batch independence, actual derived helper boundaries, all literal cases, all stored tinyP locations and an allowed-underflow counterexample. H1,Dk=Dv2 compares attention against protected IV25 at matchedN1, with no changes to that source. The Decimal-string bridge now accepts oneJSONstate and serializes independent expectation; noarg retains self_check for owner oracle inventory. Booleans remain booleans; derived Decimal rows remain highprecision until final test comparison. IV32 detachedTrace uses the actual three-argument signature with{x000:1}; IV25 input keys usex0td and its probability tensor ID isprobabilities.

No unresolved core mathematical discrepancy found in the final read. No shared-source fix requested from D. Owner retains integration, oracle inventory/manifest registration, E source review and later actual V0–V6 evidence. No test-source count is reported as a passing test count.

## Final D inventory and explicit unexecuted work

Exact source root: /media/mario-geometry/WD_SN7100_NVMe/coding-projects/interactive-books-worktrees/book-iv-development/Interactive-Neural-Networks-Transformers-LLMs-Book.

D wrote exactly oracle/p07/iv32_fraction.py; oracle/p07/iv33_decimal.py; fixtures/p07/iv32.json; fixtures/p07/iv33.json; tests/unit/p07/iv32.test.ts; tests/unit/p07/iv33.test.ts; tests/unit/p07/b_support.ts; documentation/parts/p07/B_MATH_REVIEW.md. E2E ownership transfer was acknowledged at ZERO D writes; no E file is a D deliverable. No shared/manifests/old-Part/other-Book files, Git index or commit were written by D. Existing concurrent owner/other-role edits are preserved.

Caveats: ReLU nondifferentiability at0; deliberately bounded D2/M3 teaching model; epsilon3 is pedagogical; finite-precision cancellation/large shifts/tiny normal versus subnormal/underflow distinctions; engineering budgets limited to conditioned cases, not universal. Source review cannot establish imports, type compatibility, numerical parity, rendered interactivity or accessibility. Protected IV08/25 were not modified and remain source-protected, not runtime-frozen.

Unexecuted: tests, V3 differences, V5 Python parity, TypeScript/typecheck/compilation/build, servers, browsers/Playwright/screenshots/a11y, installs, numerical Python/NumPy/Torch, both independent oracles/self_checks/CLI bridge, canonical references, scratch calculation programs, fixture generation, training/profiling/benchmarks. No validation is authorized until the human confirms both FluxGeoM4/M5 completion and explicitly clears BookIVvalidation. All Python used during authoring was stdlib TEXT editing only, with no authored imports/evaluation.

Nested agents:0. Heavy processes:0. Git mutations:0. D packetB E2E writes:0.

IMPLEMENTATION COMPLETE — UNVALIDATED — OWNER VALIDATION REQUIRED
