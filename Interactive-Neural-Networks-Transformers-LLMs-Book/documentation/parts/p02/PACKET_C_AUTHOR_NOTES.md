# Packet C — A author notes

API STABLE FOR OWNER PARITY AUTHORING: numerical/Python fields, all three labs, projections and all three novice chapters are authored. SOURCE ONLY; no reference, test, calculation program, typecheck, build or browser has run.

A physical ownership: new model/{iv11,iv12,iv13,optimizer}.ts, IV11Lab.tsx, IV12Lab.tsx, IV13Lab.tsx, DiagnosticPlot.tsx, OptimizerView.tsx; three signed chapter slugs; code/python/p02/{iv11,iv12,iv13,optimizer_reference}.py; this note only. No shared/manifests/Git mutations. Existing vector-layer.ts helpers are imported read-only. Canonical exported TS DEFAULT_IV11/12/13 and deriveIV11/12/13; Python DEFAULT_IV11/12/13, derive_iv11/12/13. CLI default, full JSON argument, or '-' JSON stdin; incomplete/extra fields rejected. Keep optimizer_reference.py beside lesson files. Each chapter raw-imports its actual Python and that helper.

## Numerical interface

IV11 inputs theta,y,mode,epsilon. First four outputs analyticGradient,selectedH,loss,selectedComparisonValid. baseline then sweep_0... in descending h order (16 decimal powers plus selected h if distinct). Each row: h,thetaPlus,thetaMinus,lossPlus,lossMinus,stepResolved,activationBoundary,comparisonValid,selected; central exists only when resolved; absResidual only when comparisonValid=1; truncationMagnitude only quartic. Selected fields additionally prefixed selected + capitalized row key (selectedCentral, selectedAbsResidual, selectedStepResolved, selectedActivationBoundary, selectedTruncationMagnitude etc). Raw unprefixed sweep aggregates are last-value diagnostics; never use them for selected summary. Tensors sweepH [n,1] and smoothResiduals [valid_n,2] (omitted if no valid rows), named axes. No zero placeholders for absent estimates/residuals. ReLU y=0 at theta=0 has differentiable composed loss but the conservative diagnostic labels underlying activation boundary. No acceptance/pass threshold.

IV12 inputs w,eta,batchSize,order,steps. IV13 inputs w,eta,method,beta,beta1,beta2,epsilon,steps. Both first four outputs finalW,finalLoss,initialLoss,totalLossChange; per-update lossChange remains separate. initial then update_1..N. No step.state: controls are explicitly starting inputs; selecting a frame does not resume history. IV12 rows record currentW, sampleId0 (and sampleId1 only batch2), sample{0,1}{Selected,Prediction,Error,Loss,Gradient}, batchGradientSum,divisor,gradient,batchLossSum,batchLoss,delta,parameterChange,nextW,fullLossBefore,fullLossAfter,lossChange. delta=eta*g is the amount SUBTRACTED; parameterChange=-delta. Tensors dataset [2,2],path [N+1,3] columns update/w/fullLoss,selectedSamples [N,batchSize],sampleHistory [N,2,5] selected/prediction/error/loss/gradient.

IV13 rows record update,currentW,gradient,oldVelocity,oldM,oldV,oldT; momentum retainedVelocity,velocity; Adam gradientSquare,retainedM,newM,retainedV,newV,m,v,t,beta1Power,beta2Power,correction1,correction2,mHat,vHat,rootVHat,denominator; both velocity,m,v,t,delta,parameterChange,nextW,fullLossBefore,fullLossAfter,lossChange. Old memory appears in inputs AND outputs. t is the Adam timestep; inactive Adam t/m/v remain zero in momentum mode, and update counts either method. Tensors path [N+1,3],optimizerMemory [N+1,4] columns t/velocity/m/v. Epsilon outside sqrt; multiply eta*mHat before dividing denominator.

Starting bounds apply only at input validation. Finite updated w or perturbations beyond editor bounds remain actual values with finite checks and no clipping. Invalid required own fields, extra fields, noninteger choices, nonfinite data or bounds violations return unavailable.

## Manual authorities

IV11 theta1,y0,h1/8: theta±h=9/8,7/8, losses6561/8192,2401/8192; central65/32,analytic2,residual1/32. Exact quartic central=g+2theta*h². ReLU theta0,y1 central=-1/2+h/4; left/right derivatives0,-1. Lost perturbations omit central and residual.

IV12 F=(5w²-2w+1)/4=(5/4)(w-1/5)²+1/5; minimum w1/5,F1/5. Default full-batch first g=-1/2,w1/8,F53/256. SGD sample0 w1/4,F13/64 then sample1 w0,F1/4. Full batch eta1 reaches w1/2,F5/16, an increase. IV13 momentum first velocity1,w7/8,F49/128; second velocity11/8,w45/64,F2025/8192. Adam first m=v1/2,mHat=vHat1,denom9/8,delta1/9,w8/9,F32/81. Momentum eta1,beta1/2: first w0,F0, next gradient0 but velocity1/2 yields w-1/2,F1/8.

## Owner integration / deferred work

Owner owns Part manifest registration and global parity source. B owns independent oracle/fixtures/unit/E2E sources. Runtime, Python parity, numerical residual envelopes, MDX compilation and browser/accessibility remain deferred under hard hold. No files from prior chapters changed.

## UI contract now authored

Controls use IDs IV-11-{theta,y,mode,epsilon}; IV-12-{w,eta,batchSize,order,steps}; IV-13-{w,eta,method,beta,beta1,beta2,epsilon,steps}. w label is exactly "Starting parameter w". Other labels live in each Lab controls array. Existing shared Reset example, Previous step, Next step, Calculation step retain their names. No state resume frames supplied. Plots only map stored records to coordinates.

Projection selectors: IV11 sweep_{rowIndex}_{thetaPlus,thetaMinus,lossPlus,lossMinus,central,absResidual,truncationMagnitude}; absent entries are text, selected row says "selected h" and aria-current. IV12/13 trace_currentW and trace_nextW (only when applicable), path_{time}_{w,loss}, and trace_update_{n}_{quantity}. Primary data-output appears only in shared LessonLab; projection prefixes prevent collisions. All plot values have full numeric table alternatives; zero residuals use separately labeled square markers, unavailable actual comparisons omitted from plots with explicit table explanations (theoretical quartic crosses can remain).

Exercise IDs/order: IV11 independent,plus-loss,analytic,smaller-h,kink (answers 0,1,2,1,2). IV12 batch,gradient,move,order,overshoot (1,0,2,0,1). IV13 memory,first-memory,first-move,restart,zero-gradient (2,0,1,2,1). Arithmetic questions derive from current starting-path records; edits clear existing answers through LessonLab.

Grid detail: both TS Number(`1e-${k}`) and Python float(f'1e-{k}') parse the decimal sweep literals. They do not separately exponentiate 10. Adam powers remain the declared language power operations; later owner V5 budget must handle their reasoned numerical difference, not relax diagnostic row flags.

Owner plot review refinement: IV11 overlays stored theoretical quartic truncation magnitudes as crosses with actual residual circles, using one positive-log range covering both series. Zero lane distinguishes residual squares from truncation crosses. Theory remains shown at unresolved steps, while unavailable actual comparisons are omitted. ReLU has no quartic series. Decimal-h theory numbers are binary64 evaluations of the real-arithmetic identity, not claims of exact represented values.

## Final source review and exact A handoff

SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED

IMPLEMENTATION COMPLETE — UNVALIDATED — OWNER VALIDATION REQUIRED

All 17 A-owned NEW files authored:

- src/parts/p02/model/iv11.ts
- src/parts/p02/model/iv12.ts
- src/parts/p02/model/iv13.ts
- src/parts/p02/model/optimizer.ts
- src/parts/p02/IV11Lab.tsx
- src/parts/p02/IV12Lab.tsx
- src/parts/p02/IV13Lab.tsx
- src/parts/p02/DiagnosticPlot.tsx
- src/parts/p02/OptimizerView.tsx
- src/parts/p02/chapters/gradient-checking-and-kinks.mdx
- src/parts/p02/chapters/gradient-descent-sgd-and-mini-batches.mdx
- src/parts/p02/chapters/momentum-adam-and-optimizer-state.mdx
- code/python/p02/iv11.py
- code/python/p02/iv12.py
- code/python/p02/iv13.py
- code/python/p02/optimizer_reference.py
- documentation/parts/p02/PACKET_C_AUTHOR_NOTES.md

Manual source review covered input own-field/bounds/integer checks, formula order, finite output boundaries, named tensor dimensions, no updated-state resume, selected-vs-complete-trace semantics, exact default hand arithmetic and linked raw Python/helper source. Each chapter includes its own motivating story, definitions, full derivation, editable hand example, counterexample, precision boundaries, recap and next-topic bridge. Five graded corrective exercises per lab, with two arithmetic questions on the actual starting-path numbers. Approximate source word counts including equations/frontmatter: IV11 1427, IV12 1499, IV13 1577; no boilerplate padding or duplicate prose template.

Owner manual source findings resolved:

1. IV12/13 totalLossChange is distinct from last-step lossChange in both languages.
2. IV11 selectedComparisonValid stays tied to selected h; all selected optional fields explicitly prefixed. Default h1/8 is independent of final unresolved sweep row.
3. IV13 oldVelocity/oldM/oldV/oldT are trace inputs as well as outputs.
4. Repaired iv11.py result/tensor block after a text-edit error; manually reread its definition and return. No py_compile or execution.
5. Decimal parsing produces the same sweep h inputs in both languages; no independent power-of-ten rounding path.
6. Actual residual circles and theoretical truncation crosses share positive-log scale. Zero lane is explicitly separate; unavailable actual comparisons have no marker, while theoretical quartic crosses may remain.
7. ReLU boundary language does not falsely make the y0 composed loss nondifferentiable. Baseline, endpoints and crossings trigger the conservative policy.
8. IV12 minimum w1/5,F1/5, overshoot and sample-order effects retained; corrected “nonlinear state updates” wording to “parameter updates” because these particular per-sample maps are affine.
9. IV13 includes exact default momentum history, first Adam step and second-step square-root expression, plus eta1 momentum loss-increase example. No rational-only later Adam claim.

Owner/B intended integration entry points: register the three plan-exact slugs; use deriveIV11/12/13 and derive_iv11/12/13 in global parity source; independent oracle/p02/{iv11_fraction,iv12_fraction,iv13_decimal}.py and B's fixtures/p02/iv11–13.json; unit and E2E paths tests/{unit,e2e}/p02/iv11–13.{test,spec}.ts. These B files are not A-authored and none has been executed by A. Owner alone integrates/manifests/commits. A made NO Git mutations and created no worktree/repository.

Open validation risks: MDX/TS/Python parsing and types are source-reviewed only; browser rendering, mobile/theme/keyboard/SVG contrast/long numeric label fit, replay/reset event handling, reference/parity/oracle agreement, tiny-step diagnostics across engines and later-Adam power/sqrt tolerances require owner validation after clearance. Epsilon sweep parity is ill-conditioned and must preserve row flags, not hide disagreements behind widened residual tolerances. Source-only no-execution campaign count: 0. No framework result, measured performance, passing tests or runtime readiness is claimed.
