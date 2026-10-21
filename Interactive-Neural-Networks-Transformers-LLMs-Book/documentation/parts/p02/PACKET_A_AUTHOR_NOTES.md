# Packet A implementation author handoff: IV-06 and IV-07

Status: SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED. This is a bounded author source review, not owner acceptance, registration, Part completion or runtime evidence. Work is directly in the designated Book IV development checkout on feature/book-iv-implementation. No Git mutations by A. No manifest edits, shared-source edits, protected IV-08 edits or Books I–III edits by A.

## Exact new paths owned and authored by A

- src/parts/p02/model/dag.ts
- src/parts/p02/model/iv06.ts
- src/parts/p02/model/iv07.ts
- src/parts/p02/DagView.tsx
- src/parts/p02/IV06Lab.tsx
- src/parts/p02/IV07Lab.tsx
- src/parts/p02/chapters/computational-graphs-and-local-derivatives.mdx
- src/parts/p02/chapters/reverse-mode-chain-rule-and-gradient-accumulation.mdx
- code/python/p02/dag_reference.py
- code/python/p02/iv06.py
- code/python/p02/iv07.py
- documentation/parts/p02/PACKET_A_AUTHOR_NOTES.md

## Stable APIs for parent and B

- TS DEFAULT_IV06, DEFAULT_IV07 each expose exactly {x:2,w:0.5,b:1,y:1}. deriveIV06/deriveIV07 accept Record<string,number> and return the existing NumericalResult union. They reuse platform bounds/finite/tensor/unavailable; labs reuse LessonLab with existing seek/reset/edit/live announcements and exercise grading.
- Every required field must be an OWN finite number in [-100,100]. Missing/inherited fields produce NONFINITE unavailable; finite out-of-bound fields produce INVALID_INPUT. Unknown extras are ignored, including nonfinite extras. All arithmetic intermediates are finite-checked; no clipping or default filling of supplied partial state.
- Python DEFAULT_IV06/DEFAULT_IV07 and derive_iv06/derive_iv07 use the corresponding canonical four-input contract. forward_dag requires a concrete dict, rejecting inherited/missing substitutes and booleans/nonfinite/malformed numbers. Its sibling dag_reference.py is raw-imported visibly in both chapters alongside each actual lesson source.
- CLI source follows p01: python3 code/python/p02/iv06.py or iv07.py with no argument uses defaults; a single full JSON state argument replaces the state; '-' reads full JSON stdin. stdout is one full NumericalResult JSON object, allow_nan=False; invalid JSON uses INVALID_INPUT. No invocation was executed.

### Output keys and insertion order

IV-06 starts loss,prediction,q,r (the primary summary), then s,error,errorSquare,x,w,b,y, then these local factors in edge declaration order:

local_q_w, local_q_x, local_r_q, local_r_b, local_s_left, local_s_right, local_prediction_r, local_prediction_s, local_error_prediction, local_error_y, local_loss_error.

IV-07 starts EXACTLY loss,adjQ,adjW,adjX (owner-requested primary summary). It then retains the forward outputs above, except loss is already first; then all local factors. After those, for each reverse edge below, it inserts contribution_EDGE,before_EDGE,after_EDGE, in that order. It then inserts the remaining final adjoints in order adjLoss,adjError,adjPrediction,adjR,adjS,adjB,adjY (adjQ/adjW/adjX already occupy summary positions), followed by qFromR,qFromSLeft,qFromSRight,qAfterR,qAfterSLeft,qAfterSRight. TS and Python use identical output order.

Every final adjoint is named adjLoss,adjError,adjPrediction,adjR,adjS,adjQ,adjX,adjW,adjB,adjY, with values independent of insertion order. Contribution/accumulator aliases are exact projections of their declared reverse-edge values.

### Tensor IDs / shapes / named axes

Each output key itself is a scalar tensor ID [1,1], axes scalar_row,scalar_column, dtype float64, precision 8. Every step output also creates a scalar tensor named STEP_ID.OUTPUT_KEY. This includes local_EDGE.localFactor and reverse_EDGE.contribution, reverse_EDGE.accumulator, reverse_EDGE.adjSOURCE.

IV-07 additionally exposes:

- inputJacobian [1,4], axes loss_component,input_component
- seedRow [1,1], axes seed_row,loss_component, value 1
- vjpRow [1,4], axes seed_row,input_component
- inputGradient [4,1], axes input_component,column

Jacobian/VJP/column values are always [adjX,adjW,adjB,adjY], input order x,w,b,y. Logical scalar storage and explicit row-VJP/column-gradient orientation are taught in prose.

### Exact step and edge IDs

Both forward prefixes are: forward_q,forward_r,forward_s,forward_prediction,forward_error,forward_loss.

Edge declaration order: q_w,q_x,r_q,r_b,s_left,s_right,prediction_r,prediction_s,error_prediction,error_y,loss_error.

IV-06 follows the forward prefix with local_EDGE in that order. Each step has actual consumer operand inputs: {w,x}; {q,b}; {q_left,q_right}; {r,s}; {prediction,y}; or {error}, respectively. Its output is {localFactor}. q_left and q_right are reads of the SAME stored q, not independent parameters.

IV-07 follows the forward prefix with seed_loss, then reverse_EDGE in this exact order:

loss_error,error_prediction,error_y,prediction_r,prediction_s,r_b,r_q,s_left,s_right,q_w,q_x.

seed_loss outputs {adjLoss:1,adjQ:0}; all other accumulators initialize to zero in the actual model. Each reverse step has inputs {downstreamAdjoint,localFactor,prior} and outputs {contribution,accumulator,adjSOURCE}. The actual equation is adjSOURCE += adjTARGET * local_EDGE. q_w/q_x occur only after all three contributions to q have arrived. No step/update parameter or hidden autograd exists.

### Selectors and live interaction

- data-lesson is IV-06 / IV-07. Controls: Input x, Weight w, Bias b, Target y; all bounded [-100,100]. Existing LessonLab owns Calculation step, Previous step, Next step, Reset example, invalid alerts and numeric aria-live status.
- Primary summary data-output keys are unique: IV-06 loss,prediction,q,r; IV-07 loss,adjQ,adjW,adjX.
- DagView node table uses node_NODE, and reverse final-adjoint table uses final_adjSOURCE (owner correction; avoids duplicate primary adjoint selectors).
- Local factor table uses local_EDGE; reverse table uses contribution_EDGE and after_EDGE. Scalar inspector has no conflicting data-output attributes.
- SVG has exactly one data-node=q and separate data-edge=s_left / data-edge=s_right. Inspect operand edge is a labelled native selector for edge ID; data-edge-detail=EDGE reports the actual selected factor and (IV-07) contribution/prior/after values.
- SVG direction reverses for IV-07. Step selection highlights the corresponding edge and table row; both tables derive from the same model record. Graph adjoints are explicitly final totals, while selected trace outputs and reverse table retain intermediate accumulation. The graph description and keyboard-scrollable tables supply text equivalents.
- Exercise answer indices: IV-06 [0,1,2,1,1]; IV-07 [2,0,1,1,1]. The current-value questions derive options and explanations from the actual result. Shared grading clears answers on edits and step seeks.

## Manual mathematics inspected

Defaults q=1,r=2,s=1,p=3,e=2,L=2. Local factors dq/dw=2,dq/dx=1/2, addition factors 1, target factor -1, each square-slot factor 1, half-square factor 2. Reverse adjError=adjPrediction=adjR=adjS=2. q contributions 2,2,2; running sums 2,4,6; adjQ=6,adjW=12,adjX=3,adjB=2,adjY=-2.

Cancellation x=2,w=-1/4,b=1,y=1 gives q=-1/2,r=1/2,s=1/4,p=3/4,e=-1/4,L=1/32. q contributions -1/4,+1/8,+1/8; sums -1/4,-1/8,0. adjW=adjX=0 but adjB=-1/4,adjY=1/4. This is smooth cancellation, not a nondifferentiable point or zero loss.

Zero-q x=2,w=0,b=0,y=1 gives q=r=s=p=0,e=-1,L=1/2. Square factors/contributions vanish while linear contribution persists: adjQ=-1,adjW=-2,adjX=0,adjB=-1,adjY=1.

Separate substitution e=(wx)^2+wx+b-y and L=e²/2 gives adjQ=e(2q+1), adjW=e(2q+1)x, adjX=e(2q+1)w, adjB=e, adjY=-e. Bias or target edits leave q and its square local factors fixed but alter error and total loss sensitivities. All derivations were manual; no scratch numerical/reference execution occurred.

## Pedagogy, review and integration boundary

Both distinct substantial chapters define vocabulary and symbols in context, give complete forward/reverse hand arithmetic, explain the tied operand slots, expose actual Python and helper raw source, discuss floating-point versus exact dyadic hand values, and finish with recap/prerequisite links/bridge. IV-06 focuses on operation-local sensitivities and dependency interpretation; IV-07 on reverse products/sums, accumulator order, cancellation and VJP orientation. Each lab has five meaningful corrective exercises, with current-number arithmetic and an edge-case transfer question. Prose prerequisite labels match actual registry subjects; CLI examples use this host's python3 spelling.

A manually read its model sources and B's independent unit/E2E source for API/selectors after those expectations existed. No assertions were executed. B owns the fixture/oracle/unit/E2E paths and adversarial closure; parent owns all registration, manifest, shared-source/parity integration and commits. No request for shared changes remains from A. No chapter or Part completion count was changed or claimed by A.

Unexecuted: typechecks, compilation/builds, tests, NumPy/independent oracles, numerical checks, fixture generators, browsers/screenshots/scans, servers, installs, training, benchmarks and profiling. Source-only risks remain TS/MDX compilation, actual graph/table layout and marker rendering, browser focus/live announcements, executable Python/API parity, and integration/registration behavior. No runtime pass, timing or rendering claim is made.

IMPLEMENTATION COMPLETE — UNVALIDATED — OWNER VALIDATION REQUIRED.
