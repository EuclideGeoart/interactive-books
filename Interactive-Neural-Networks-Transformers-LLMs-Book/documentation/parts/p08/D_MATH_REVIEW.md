# D independent mathematical review — Part VIII

Status: derivations authored independently from signed `documentation/dispatch/p08.md` before reading any new A/B production source or owner derivation. SOURCE ONLY — UNRUN. This note confers no runtime acceptance. D owns only the signed oracle/fixture/unit/platform-test paths and this note; no E2E/shared/other-Part edits.

## Independent IV34 derivation

Write u_i=(X+P)_i on the left and v_i=(Pi X+P)_i on the right. Pi maps NEW slots to OLD rows. Feature-last projections mean q_ic=sum_a u_ia WQ_ac, k_jc=sum_b u_jb WK_bc, and V_jd=sum_b u_jb WV_bd. Eliminating the two projected vectors gives the independent expanded polynomial

M_ab=WQ_a0 WK_b0+WQ_a1 WK_b1,
raw_ij=u_i0 M_00 u_j0+u_i0 M_01 u_j1+u_i1 M_10 u_j0+u_i1 M_11 u_j1,
s_ij=raw_ij/sqrt(2).

For all three allowed keys, divide the softmax numerator and denominator by exp(s_ij):

A_ij=1/[exp(s_i0-s_ij)+exp(s_i1-s_ij)+exp(s_i2-s_ij)],
O_id=sum_j A_ij (u_j0 WV_0d+u_j1 WV_1d).

This reciprocal authority has no production max-shift softmax dependence. Independently reconstructed trace records still expose the max, exp(s_ij-max), denominator and products required by the signed record contract. Their expected numbers must agree with the reciprocal result to high precision, not by importing protected code.

When P=0, Q'=Pi Q, K'=Pi K, V'=Pi V, so S'=Pi S Pi^T and row softmax commutes with simultaneous row/column permutation. Thus F(Pi X)=Pi F(X). Compare RightO_i to LeftO_pi(i), not LeftO_i. A fixed causal mask does not satisfy that premise unless also permuted. Slot signals are fixed to slots: generally Pi(X+P) differs from Pi X+P. Identity permutation and uniform-value/attention cases can nevertheless agree. Real identities do not require bitwise floating equality under reordered sums.

Default: a=1/sqrt(2), r=exp(a). Row0 score multipliers are (r,1,r), row1 (1,r,r), row2 (r,r,r^2). Hence O0=(2r/(2r+1),(r+1)/(2r+1)); O1 is reversed; O2=((1+r)/(2+r),(1+r)/(2+r)). Permutation4 expects rows (2,0,1).

With signal1: left=(1,0),(1,1),(1,2); right=(1,1),(2,0),(0,2). Their raw matrices are respectively ((1,1,1),(1,2,3),(1,3,5)) and ((2,2,2),(2,4,0),(2,0,4)). In particular left row2 has x-coordinate1 exactly and right row0 is uniform with x-coordinate1; y-coordinates are (r^2+2r^4)/(1+r^2+r^4) and1. Their difference is (1-r^4)/(1+r^2+r^4), strictly negative. This is an exact counterexample expression, not an observed decimal.

## Independent IV35 derivation

Learned mode is literal gather: PE_td=L_[p_t,d]; Y_td=X_td+L_[p_t,d]. Positions0..3 index sixteen stored parameters. Positions4..8 are unsupported in this mode; they do not clamp, wrap, interpolate or create rows. Validate all inactive fields first.

For sinusoidal mode, D=4 gives omega0=1 and omega1=1/sqrt(base), PE_(t,2r)=sin(p_t omega_r), PE_(t,2r+1)=cos(p_t omega_r). At base10000, omega1=1/100. At p=0, PE=(0,1,0,1) exactly; at p=1 it is (sin1,cos1,sin.01,cos.01); at p=2 substitute2,.02. Add the literal token coordinates one at a time. Learned default Y=(1,0,0,0),(1,1,0,0),(0,1,1,0). Repeated positions gather repeated rows. Base1 repeats the same sinusoidal frequency; definition beyond a training length proves no model generalization or universal uniqueness.

## Independent IV36 derivation and coordinate partials

Identify (x,y) with z=x+iy. Rotation is multiplication by exp(i theta). The real Euclidean dot is Re(conj(z_q) z_k), so

Re(conj(exp(i m omega)z_q) exp(i n omega)z_k)
=Re(conj(z_q) exp(i(n-m)omega)z_k).

Let delta=(n-m)omega, A=q_x k_x+q_y k_y and B=q_y k_x-q_x k_y. Expanding gives D_pair=A cos(delta)+B sin(delta). The sign is n-minus-m. Pair derivatives are

dD/dq_x=k_x cos(delta)-k_y sin(delta),
dD/dq_y=k_y cos(delta)+k_x sin(delta),
dD/dk_x=q_x cos(delta)+q_y sin(delta),
dD/dk_y=q_y cos(delta)-q_x sin(delta).

Divide each by sqrt(D) for the score partial. Norms follow from |exp(i theta)|=1 or cancellation of cross terms in (xc-ys)^2+(xs+yc)^2. Values are not rotated by this Q/K lesson. Fixed integer positions m,n are held constant in coordinate finite differences.

Default pair0 A=1, B=7, delta=2; pair1 A=0, B=2, delta=.02. Dot=cos2+7sin2+2sin(.02), score=dot/2. Hand partials (before score division): q=(3cos2+sin2, -cos2+3sin2, 2cos.02, 2sin.02); k=(cos2+2sin2, 2cos2-sin2, sin.02, cos.02).

Same-position case m=n=0, q=(1,2,0,1), k=(3,-1,2,0): dot1, score1/2 for D4; all rotations are exact identities. Its score partials are q=(3/2,-1/2,1,0), k=(1/2,1,0,1/2). These are manually computed literal V3 authorities with no trig approximation. Nonzero-angle V3 uses the preceding independent formula and Decimal Taylor authority.

For supported D2 and D4, pair0 omega=base^0=1 and matched pair0 rotations agree. D4 adds a second pair and divides scores by2; D2 divides bysqrt2. Higher-pair frequencies generally depend on D. D2 prefix vectors therefore need not give the D4 full score, even though their first rotations agree. Negative relative angles are derived and legal; odd raw D is unsupported.

## Predeclared high-precision authority and binary64 budgets

These rules are declared before any A/B implementation read and are never fitted to observed outputs.

- Standard library only: Fraction for exact finite input rationals and Machin's pi bounds; Decimal precision96 for irrational centers. No NumPy, mpmath, production imports, authored-module evaluation during this assignment, fixture generation or measured decimal claims.
- Pi interval: pi=16 atan(1/5)-4 atan(1/239). Alternating rational series with100 and32 terms bracket each arctangent by its partial sum and the next signed term. Interval width is below1e-138. Range reduction chooses the nearest integer multiple of pi/2; all raw/derived trig arguments have |angle|<=8. The reduced argument has |z|<1. A mistaken adjacent quadrant near a boundary still yields the same sine/cosine within the enclosed reduction error; returned quadrant/remainder are internally checked.
- Use80 Taylor terms at |z|<1. Omitted sine term <=1/161!, cosine <=1/160!, both <1e-284. Decimal term recurrences have fewer than1000 rounded operations with every intermediate magnitude<=8. Conservatively enclose reduction, recurrences and summation by1e-88 absolute for nonzero angles. sin0=0, cos0=1 are exact. Decimal sqrt/exp/division centers carry a relative1e-88 authority allowance. Exact non-dyadic rational conversion also carries relative1e-88. Rational zeros remain exact.
- Binary64 arithmetic model: u=2^-53, smallest subnormal eta=2^-1074. Each elementary +/-/*// operation is enclosed by propagated operand radii plus2u times the magnitude of its exact local result, plus eta when nonzero. Cancellation uses operand radii, never max(1,|answer|). Exact representable rational operations on exact operands have radius0; multiplication by exact0 is exact0. sqrt/pow/exp/sin/cos require a predeclared <=4-ulp elementary-library assumption; use8u times magnitude plus eta and derivative propagation (trig Lipschitz1, exp exponential bound). This is an explicit future portability condition, not a claim about every JS libm.
- Absolute uncertainty is computed forward from exact inputs through the signed operation DAG, independently of actual production values. Algebraically eliminated/reciprocal centers use the larger propagated path enclosure. True real norm/equivariance residual centers are0 with that propagated cancellation budget; no fabricated binary64 zero. Exact structural zeros/integers/masks/gathers are checked exactly. Nonzero tiny output cases additionally require sign and relative agreement; a global absolute floor would conceal a zero substitution and is prohibited. Tiny fixtures use normal magnitudes around2^-40, safely above underflow.
- V3 central coordinate differences have real truncation0 because the score is affine in each q/k coordinate at fixed integer m,n and base. Use h=2^-8,2^-12,2^-16 at interior bounded coordinates. Score evaluation radii E_plus,E_minus give quotient roundoff <=(E_plus+E_minus)/(2h), plus subtraction/division rounding and analytic derivative radius. No position perturbation, no odd-D probe, no empirical tolerance fitting. For the literal zero-angle D4 fixture, all chosen values/h and score operations are dyadic, so the manual partials are exact; a conservative8u cancellation allowance covers the final quotient. Nonzero-angle tests carry the predeclared per-evaluation forward budget divided by h.

## Scope and deferred source gate

Required authored sources: three literal JSON fixtures; independent Fraction/Decimal authorities and common high-precision enclosure support under oracle/p08; unit schemas/validation/identity/tiny/trace/tensor coverage under tests/unit/p08; actual canonical Python V5 across every ordered numeric record and tensor; manual-coordinate V3 source; this note. No E2E writes. No test/typecheck/compiler/build/install/server/browser/a11y/numerical/oracle/reference/scratch execution. No Git mutation, no shared files, no nested agents.

Final read-only A/B/C, all fifteen actual exercise answers, and OWNER_DERIVATIONS review is recorded below. Lead retains the Part gate and runtime acceptance authority.

## Completed D source inventory and future entry points

IMPLEMENTATION COMPLETE — UNVALIDATED — OWNER VALIDATION REQUIRED

SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED

Exactly14 D-owned files:

1. `oracle/p08/precision.py`
2. `oracle/p08/iv34_decimal.py`
3. `oracle/p08/iv35_decimal.py`
4. `oracle/p08/iv36_decimal.py`
5. `fixtures/p08/iv34.json`
6. `fixtures/p08/iv35.json`
7. `fixtures/p08/iv36.json`
8. `tests/unit/p08/support.ts`
9. `tests/unit/p08/iv34.test.ts`
10. `tests/unit/p08/iv35.test.ts`
11. `tests/unit/p08/iv36.test.ts`
12. `tests/unit/platform/p08-python-parity.test.ts`
13. `tests/unit/platform/p08-rope-gradient.test.ts`
14. `documentation/parts/p08/D_MATH_REVIEW.md`

Oracle manifest/registration/E2E/ledger/Git remain separately owned. The oracles import only their independent stdlib support, not canonical/production modules or prior oracles. Noarg CLI is a bounded assert-based V2 self-check at96-digit context, including rational pi and Taylor identities, literal fixtures, hand results and rejected inputs; one complete JSON argument emits ordered expectations with Decimal-string centers and predeclared forward radii. Neither path was invoked. No oracle writes fixture/evidence files.

The handwritten fixtures contain9/8/13 supported cases for34/35/36, plus explicit malformed/unsupported patches. Unit sources additionally cover every named raw field, own-key/prototype/symbol validation, missing/nonfinite/extra inputs, integer/bounds, null-prototype acceptance, canonical key reordering, saved-storage detachment and inactive-field precedence. Every supported case has complete ordered step-input/output, output-alias and tensor expectations; schemas preserve dtype, axes, dimensions, precision and boolean masks. No step attaches partial state. IV34's two real protected child sources remain unchanged and are separately compared for full37step/provenance cloning.

V5 invokes the actual canonical `code/python/p08/iv34.py`, `iv35.py`, `iv36.py` sources and compares both Python and TS to the independent authority at every ordered numeric record/alias and tensor value. Noarg V2 versus JSON V5 has deliberately distinct behavior. Narrative label text may differ between Python and TS; numeric field order/schema and nonempty explanatory metadata are checked. Tiny unmasked P is strictly positive and compared relatively at every stored probability location, including aliases and reused mix inputs. Tiny vectors/norms use scale-propagated errors, without a universal absolute floor; exact structural zeros/flags/gathers remain exact. Numeric equality intentionally identifies +0 with -0 across JSON, without relaxing boolean masks or shapes.

V3 fixes integer positions and perturbates only one vector coordinate at a time. The manual zero-angle dyadic fixture has score1/2 and q/k score partials (3/2,-1/2,1,0)/(1/2,1,0,1/2). The finite-difference score is affine in that coordinate, so real central truncation is0 for every declared h. Nonzero-angle, D2, negative-relative, cancellation and tiny-coordinate cases use independently derived relative-bilinear partials. The source roundoff bound uses BOTH the actual dot's absolute product sum and the four-product rotation envelopes (not just |L+|+|L-|):

L1=sum_pairs(|dot.product0|+|dot.product1|),
R1=sum_pairs[(sum_four|Q_rotation.products|)(sum_four|K_rotation.products|)],
E=8192*epsilon*(L1+R1)/sqrt(D).

The fixed multiplier is declared before execution for at most2 pairs,4 rotation products+2 additions per route/pair,2 coordinate dot products+pair/running additions, bounded angles, power/angle rounding and the stated4ulp libm premise. It is deliberately conservative and scales to zero with a truly zero operand, preserving tiny cases. Central difference uses (E_plus+E_minus)/(2h), explicit subtraction/division rounding and the independent partial enclosure. This is future acceptance source under stated platform assumptions, not measured coverage or a universal correctly-rounded JS claim.

## Final independent full-source review

After the independent derivation above was saved, read all nine stable A sources in full: positions/iv34/iv35/iv36, controls, PositionView, and all three actual labs; then A_AUTHOR_NOTES. Read all four B sources and B_PYTHON_NOTES in full. Read all three complete C MDX chapters and C_TEACHING_NOTES in full. Read OWNER_DERIVATIONS in full only after independent derivation. Large first read batches were truncated; their omitted files were reread in bounded complete reads before this conclusion.

No numerical or teaching source blocker found in the reviewed A/B/C source. This is a static finding only. Exact20/33/12 defaults, all stored inactive inputs, semantic fault precedence, finite records, summary/alias order,93/19-or25/14-or8 step inventories,31/5/7 tensor inventories, dtypes, integer indices and precision8 align with the signed packet. IV34 composes actual unmodified protected attention in unmasked mode and retains each child setup. Canonical Python uses file-relative protected loading with saved/restored legacy module bindings, shaped NumPy arrays and explicit Python-float arithmetic. Vectors, signals, permutation direction, relative-angle sign and adjacent pair conventions align across sources.

The teaching review independently recomputed the displayed real algebra by hand: IV34 all score/probability/value rows and full fixed-signal exponential quotients; IV35 both frequencies, all gathers/offsets and additions; IV36 four-product rotations, both dot routes, real default cos2+7sin2+2sin(.02), norm totals6/14 and the complex/transpose n-minus-m proof. Norm and equivariance identities are never used to force production residual0. D2/D4 both use first frequency1; the added pair and differing divisor explain possible full-score differences. Learned position4, base1, negative derived angle, causal mask caveat and non-generalization limits are explicit.

Each chapter displays its actual maintained Python wrapper and position helper. IV34 also displays all three actual reused p05 wrapper/attention/value sources. The read-only view consumes saved records/tensors and changes only selectors, with no alternative numerical implementation. Controls expose all65 stored scalar fields and deliberate odd-D/unsupported learned choices; exercise live coordinates remain fixed despite view selection. Source structure includes native controls, labels, groups, saved full-value tables and live status text, but no browser/accessibility execution or rendered behavior is claimed.

## Fifteen actual exercise answers

Read every actual prompt, all three options, answer index and corrective explanation in the final stable lab files, including the final value-plus-operation live wording. These indices are copied from inspected actual source and independently checked mathematically, not invented answer arrays.

| Chapter | Actual IDs in source order | Correct zero-based indices | Fixed saved live coordinate |
|---|---|---|---|
| IV34 | equivariance-meaning; permutation-gather; live-difference; slot-signal-edit; causal-mask-premise | [1,2,0,2,1] | compare_0_1; Difference[0,0,1] |
| IV35 | additive-position; sinusoidal-frequency; live-addition; shared-table-row; learned-boundary | [0,2,1,0,2] | add_0_0; Y[0,0] |
| IV36 | rotary-pairs; relative-sign; live-rotation; common-position-shift; width-counterexample | [2,0,1,2,0] | q_rotate_0; RotatedQ[0] |

The actual live correct options state respectively: current difference + “subtract saved expected from saved right”; current value + “add saved token and PE coordinates”; current value0 + “subtract saved product1 from product0”. Distractors cite saved operands but propose wrong mechanisms, so coincident numeric operands do not create two correct value-and-operation answers. All three MDX exercise outlines match these actual questions. Immediate grading/reset/hydration remains unexecuted.

## Resolved assurance-source findings and deferred risks

Owner review identified five assurance issues, all addressed as text: exact Decimal u/eta initialization; huge-Python-int finite-boundary overflow conversion to NONFINITE; misleading signalDifference00 fixture label renamed signalDifference01; noarg V2 self-checks instead of unasserted JSON dumping; and literal vector equality using arithmetic equality so valid -0 is not rejected as different from0. The original hand-counterexample exponent simplification was corrected before production inspection: its y difference is (1-r^4)/(1+r^2+r^4). None of these corrections was run.

All future checks remain UNRUN: syntax/import evaluation, tests, typechecks/compilers/builds, dependency/install compatibility, every oracle/self-check/reference/NumPy computation and numerical assertion, fixture expectation/budget accuracy, libm/power/trig portability including the4ulp premise, high-precision/underflow enclosure correctness, canonical loader isolation/concurrency, every V3/V5 case, all15 runtime grading behaviors, MDX/raw-source resolution, UI/hydration/trace/edit/reset, keyboard/screen-reader/a11y behavior, browser/screenshots/layout, links/registration, offline/root/subpath integration, training/benchmarks/profiling and the full-book regression campaign. No protected-book hash/integrity audit is claimed by D. IV08/25 remain source-protected, not runtime-frozen.

Counts:14 D-owned files,3 independent lesson authorities+1 support,3 handwritten fixtures,5 test entry files+1 test support,15 actual answers independently reviewed. Zero executed tests/oracles/imports/numerical programs;0 heavy/validation executions;0 nested spawning/resuming/delegation;0 Git mutations. All shell calls used the exact Book IV root, all sibling writes require_escalated, all edits stayed in D ownership. No E2E/shared/prior-Part/other-Book writes, dependency or license changes.

Final no-write handoff: D source authoring and the independent A/B/C/owner/15-answer review are complete. Lead owns any supplementary review reconciliation, source gate, manifest/integration and eventual authorized validation. No further writes after final handoff.

## Lead reconciliation after D closure — supplementary F audit

F Hooke identified a concrete portability-proof defect: the representable-rational shortcut also zeroed the error of lib=True sqrt(4), although the declared premise only bounds library error by4ulp. Lead added `not lib` to that shortcut and authored precision self-checks requiring exact rational arithmetic radius0 but sqrt(4) center2 with positive library radius. No oracle or test was executed. Source real zero-angle score/partials remain exact; their exact machine/dyadic assertions are separate stronger target-runtime acceptance conditions. V3 now explicitly asserts Math.sqrt(4)===2 before those literal checks, rather than deriving that property from4ulp. Full production-DAG parity uses the retained square-root uncertainty. This is a source correction, not a measured failure or tolerance fitted after execution. F final reread pending.
