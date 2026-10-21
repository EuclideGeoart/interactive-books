# Packet B — A implementation handoff (IV09–10)

Status: SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED. Both chapters, models, references, labs and this bounded author source review are complete. Independent B review and parent integration remain separate. Source-only resource hold applies. No runtime checks, Python, numerical programs, tests, typechecks/builds, browsers, installs or Git mutations executed by A. No independent assurance claim: B and parent own that review.

## Stable integration APIs

TS: src/parts/p02/model/iv09.ts exports DEFAULT_IV09 and deriveIV09; iv10.ts exports DEFAULT_IV10 and deriveIV10. Each derive accepts Record<string,number> and returns platform NumericalResult. Defaults are frozen scalar records; labs pass detached spreads. Helper vector-layer.ts owns only local fixedState/layerTrace. No edits to existing references/shared UI/manifests.

Python: code/python/p02/iv09.py exports DEFAULT_IV09, derive_iv09; iv10.py exports DEFAULT_IV10, derive_iv10. Both use new sibling layer_reference.py. Owner may later invoke each file with defaults, one complete JSON object argument, or '-' for complete JSON stdin. CLI emits one NumericalResult JSON; no framework/BLAS/autodiff dependency. NumPy arrays carry actual column/batch/gradient storage; explicit binary64 scalar contraction order matches TS. Python step labels/explanations are terse equations; numeric records (IDs, inputs/outputs, tensors) are intended to match TS. No program was run.

State IV09 EXACTLY 12 fields: x0,x1,w00,w01,w10,w11,b0,b1,v0,v1,c,y. IV10 EXACTLY 19 fields: x00,x01,x10,x11,w00,w01,w10,w11,b0,b1,y00,y01,y10,y11,reduction,g0,g1,v0,v1. All required OWN finite scalars [-20,20]. Missing/inherited required fields => NONFINITE; out-of-bounds => INVALID_INPUT. Non-object/array state => INVALID_INPUT. Extra own fields => SHAPE_MISMATCH (fixed shape, owner explicitly approved). Python mirrors object/key/numeric checks, rejects booleans. IV10 reduction must be integer 0=sum or 1=sample mean. No partial-state default filling, coercion, clipping or dimension selectors.

First four scalar output keys: IV09 loss,prediction,dX0,dX1; IV10 loss,reductionFactor,vjp0,jvp0. Both retain all input scalar fields and all operation output fields. No numerical decisions moved to JSX.

## IV09 record contract

Steps, in exact order: forward_hidden_0,relu_0,forward_hidden_1,relu_1,forward_prediction,forward_loss,reverse_hidden_0,outer_00,outer_01,reverse_hidden_1,outer_10,outer_11,input_0,jacobian_0,input_1,jacobian_1.

Important scalar outputs: z{h}Product0,z{h}Product1,z{h}Dot,z{h}; a{h},slope{h}; predictionProduct0,predictionProduct1,predictionDot,prediction,error,errorSquare,loss,dC; dV{h},dA{h},dZ{h},dB{h}; dW{h}{d}; dX{d}From0,dX{d}From1,dX{d}; jacobian{d}From0,jacobian{d}From1,jacobian{d},dX{d}ViaJacobian. h,d in 0,1. Each trace stores actual named multiplication operands and resulting products/sums. Input paths accumulate neuron 0 then neuron 1.

Tensor order/axes: x[2,1](input,column), W[2,2](hidden,input), WTranspose[2,2](input,hidden), b/z/a/slopes[2,1](hidden,column), v/dV[1,2](readout,hidden), dA/dZ[2,1](hidden,column), dW[2,2](hidden,input), dB[2,1](hidden,column), dXContributions[2,2](input,hidden), dX[2,1](input,column), outputJacobian[1,2](prediction,input), lossSeed[1,1](seed_row,prediction). All float64, precision 8, row-major flat values, named provenance. WTranspose is a genuine distinct transpose. Scalar dC/error remain in outputs/trace rather than separate tensor records.

Manual signed default: z=a=[7/4,1/2], p=5/8,e=-3/8,L=9/128; dV=[-21/32,-3/16],dC=-3/8; dA=dZ=[-3/16,3/8]; dW=[[-3/8,3/16],[3/4,-3/8]],dB=dZ; dX=[-3/8,9/32]. Input contributions: coordinate0=(-3/16,-3/16), coordinate1=(-3/32,3/8). Prediction Jacobian [1,-3/4]. b1=0.5: z1=-3/2, p=9/8,e=1/8,L=1/128,dZ=[1/16,0],dW=[[1/8,-1/16],[0,0]],dX=[1/16,1/32]. b1=2 gives z1=0 and chosen slope0; do not describe the selected backward row as a classical Jacobian at a kink.

## IV10 record contract

Steps: transpose_weights,broadcast_bias; then sample 0 and 1 each forward_{s}0,forward_{s}1,sample_loss_{s},sample_outer_{s}00,sample_outer_{s}01,sample_outer_{s}10,sample_outer_{s}11; reduce_loss; reduce_weight_00,reduce_weight_01,reduce_bias_0,reduce_weight_10,reduce_weight_11,reduce_bias_1; input_00,input_01,input_10,input_11; vjp_0,vjp_1,jvp_0,jvp_1.

Important scalar outputs: wRow00,wRow01,wRow10,wRow11; broadcastBias{s}{o}; p{s}{o}Product0/Product1/Dot,p{s}{o},e{s}{o}; errorSquare{s}{o},sampleLoss{s}; sampleDW{s}{o}{d}; reductionFactor,lossSum,loss; sumDW{o}{d},dW{o}{d}; sumDB{o},dB{o}; dX{s}{d}From0/From1,sumDX{s}{d},dX{s}{d}; vjp{d}From0/From1,vjp{d}; jvp{o}From0/From1,jvp{o}.

Tensor order/axes: X[2,2](sample,input), W[2,2](output,input), WRow[2,2](input,output), b[2,1](output,column), broadcastBias/Y/P/E[2,2](sample,output), sampleLosses[2,1](sample,column), perSampleDW[2,2,2](sample,output,input), perSampleDB[2,2](sample,output), sumDW/dW[2,2](output,input), dB[2,1](output,column), sumDX/dX[2,2](sample,input), J[2,2](output,input), g[1,2](seed_row,output), vjp[1,2](seed_row,input), vjpColumn[2,1](input,column), v[2,1](input,column), jvp[2,1](output,column). All float64, precision8. Named bias broadcast and actual W transpose precede contraction. General g/v demonstrations do not enter E, loss or parameter gradients.

Manual signed default: P=[[11/2,-1/4],[3/2,5/4]],E=[[11/2,-5/4],[1/2,9/4]],sampleLosses=[509/32,85/32],lossSum=297/16,lossMean=297/32. Raw perSampleDW=[[[11/2,11],[-5/4,-5/2]],[[-1/2,1/2],[-9/4,9/4]]]. sumDW=[[5,23/2],[-7/2,-1/4]],meanDW=[[5/2,23/4],[-7/4,-1/8]]. sumDB=[6,1],meanDB=[3,1/2]. sumDX=[[27/4,83/8],[-7/4,17/8]],meanDX halves every component. gJ=[-1,3],Jv=[-3/2,-1]. Loss half-square uses an output SUM, never a feature mean. Objective factor1 or1/2 is applied once after sample accumulation and once to each input row. Raw sample quantities and general demos do not depend on reduction.

## UI and assurance handoff

New IV09Lab.tsx/IV10Lab.tsx reuse LessonLab native labels, reset/seek/edit trace reset, live announcements and five corrective exercises each. New LayerView.tsx formats existing stored tensor records only; no gradient/forward arithmetic in presentation. Tensor table data-output selectors are tensor_ID_FLATINDEX, distinct from summary selectors and unique within each lab. Inspector has no data-output duplication. Tables say they show the completed trace, while selected operation displays its own saved operands.

B owns tests/unit/p02/iv09.test.ts,iv10.test.ts; tests/e2e/p02/iv09.spec.ts,iv10.spec.ts; oracle/p02/iv09_fraction.py,iv10_fraction.py; fixtures/p02/iv09.json,iv10.json and independent review. Parent owns registration, both manifests, global V3/V5 source and Git. A has authored no assurance-file substitutes and has run nothing.

## Complete A-owned new-file inventory

- src/parts/p02/model/vector-layer.ts
- src/parts/p02/model/iv09.ts
- src/parts/p02/model/iv10.ts
- src/parts/p02/LayerView.tsx
- src/parts/p02/IV09Lab.tsx
- src/parts/p02/IV10Lab.tsx
- src/parts/p02/chapters/backpropagation-through-a-multi-neuron-layer.mdx
- src/parts/p02/chapters/jacobians-vjps-and-batch-gradients.mdx
- code/python/p02/layer_reference.py
- code/python/p02/iv09.py
- code/python/p02/iv10.py
- documentation/parts/p02/PACKET_B_AUTHOR_NOTES.md

## Final bounded source closure

Both exact curriculum titles/prerequisites/objectives are covered. IV09 teaches scalar-seed readout backward, local ReLU gates, complete outer-product cells, both accumulated input paths, distinct W/WTranspose and the prediction-Jacobian route. IV10 teaches distinct Jv/gJ/transposed gradient, named row-batch conversion and bias broadcast, complete four-cell forward arithmetic, two full raw sample outer products, shared bias/weight accumulation and once-only sum/mean scaling including input rows. Counterexamples address inactive/kink/zero seeds and the independence of general demonstrations from objective gradients.

Both chapters show the real raw-imported lesson NumPy source and the actual raw-imported helper source. They include dimension ledgers, vocabulary before formulas, complete signed hand examples, editable explorations, boundaries, recap and bridges. Shell whitespace word counts are 1649 and 1704 respectively, including equations/frontmatter; they are a source-size observation, not a pedagogical runtime check. Each lab provides five corrective graded exercises; at least two use the current result rather than fixed answer text. The IV09 inactive-exercise prompt is now 'Which result follows?' per owner feedback. PythonSource receives only its supported source prop in both chapters. No scalar API, tensor ID or trace ID changed after the stable handoff.

Lightweight final reading confirmed both Python raw imports, helper visibility, prerequisite IDs, unique tensor-prefixed table selectors versus primary output keys, fixed state cardinalities, raw-versus-reduced records and deferred status wording. Cheap Git inspection reports all twelve A-owned files new/untracked on feature/book-iv-implementation at prior source checkpoint 70506516a5aa598042087a28caeacdff0a013f7c; parent owns staging/commits. The independent B oracle, fixtures and tests were not substituted or edited by A. Protected previous packet/IV08/shared/manifests/Books I–III were not edited by A.

Remaining validation risks: no typecheck/MDX compilation, Python execution, TS/Python numeric-record parity, independent oracle execution, numerical derivative check, browser interaction/keyboard/a11y or viewport inspection has run. Python step narrative metadata is intentionally terser than the TS UI; parity should compare numerical records rather than English labels/explanations. Algebraically equivalent IV09 reverse/Jacobian routes can differ in low binary64 bits for nondyadic edits; use reasoned tolerance for those comparisons and exclude kinks/crossings from finite differences. Parent must register the two MDX files and Python oracle entries in its owned manifests; no route availability is claimed before integration. B performs its final independent read of both stable lessons and all ten exercises. Heavy campaigns executed by A: 0. Source readiness is not runtime acceptance.

IMPLEMENTATION COMPLETE — UNVALIDATED — OWNER VALIDATION REQUIRED
