# Part III — Agent A source handoff

IMPLEMENTATION COMPLETE — UNVALIDATED — OWNER VALIDATION REQUIRED

Only the signed A new paths were authored. No shared sources, curriculum manifests, ledger, prior Parts or Books I–III were edited. No Git mutation, execution of authored numerical code, oracle/reference invocation, test, typecheck, build, browser, server, install, numerical fixture generation or benchmark was performed. Text editing used Python stdlib only. Source reading/manual algebra is not runtime validation.

## Integration interface

Default exports: IV16Lab, IV17Lab, IV18Lab. Named models: DEFAULT_IV16/17/18 and deriveIV16/17/18(state: Record<string,number>): NumericalResult. Three exact-slug MDX chapters have plan titles/prerequisites. Each imports its actual Python file and full embedding_reference.py helper as raw text. No new dependency is requested; NumPy follows existing references.

GeometryView consumes only the defined NumericalResult and patchInputs(values). IV17Lab contextually accepts the owner's fourth LessonLab projection argument. Each drag submits both coordinates in one patch. SVG getScreenCTM inversion accounts for CSS size and preserveAspectRatio letterboxing, then y is reversed and drag coordinates explicitly bounded to [-4,4]. Capture/release/cancel/lostcapture use pointer-ID guarding; native labelled numeric controls provide a keyboard equivalent. Local responsive SVG and focusable table-scroll wrappers avoid global styles.

All state boundaries require the exact complete named fields, finite bounded real numbers and integer choices including inactive slots. No defaults are merged into external states; no ID, target or parameter is clipped at the numerical boundary. Saved steps omit state, so all histories and initial exercises remain tied to starting controls. Returned tensor arrays and step objects are detached from parameter updates.

## Stable record names for parent/B

IV16 outputs B,T,D,lookupCount and x{b}{t}{d}. Tensors ids [B,T] int32, E [3,2], X [B,T,2]. Axes B/T/D and Vocab/D. Trace IDs gather_{b}_{t}_{d}; operands include b,t,ID,row,feature,rowValue.

IV17 outputs dot,distance,normA,normB,a0,a1,b0,b1,product0,product1,difference0,difference1,cosineAvailable; cosine exists ONLY when both vectors are nonzero. Tensors A/B [2], axis D. Trace IDs coordinates,dot,norms,distance,cosine. Scaled normalization operands are in the cosine step inputs: scaleA/B, scaledA0/1,scaledB0/1,scaledNormA/B,unitA0/1,unitB0/1 plus raw norms. Owner's subnormal refinement supersedes dispatch's direct raw-length division in TS, Python and teaching. Raw dot and raw norms remain actual binary64 evaluations; no cosine clipping or acos.

IV18 first summary outputs initialLoss,finalLoss,steps,updatedRows (updatedRows counts final rows differing from initial, not number of addressed rows). Unprefixed dE00,dE01,dE10,dE11,dE20,dE21,dU0,dU1,dB,dZ{t} are INITIAL complete gradients. finalE00..finalE21,finalU0,finalU1,finalB describe the final snapshot.

IV18 tensors: initialE [3,2], initialU [1,2], ids/targets [1,T]; initial_X [1,T,2], initial_logits/probabilities [1,T]; for update k=1..steps: step{k}_dE [3,2], step{k}_dU [1,2], step{k}_dZ [1,T], step{k}_X [1,T,2], step{k}_logits/probabilities [1,T]. finalE [3,2],finalU [1,2],lossHistory [steps+1],EHistory [steps+1,3,2],UHistory [steps+1,1,2],bHistory [steps+1]. Snapshot axis starts at initial=0. Readout axes Output,D; embedding Vocab,D; batches B,T,D; snapshots Snapshot.

IV18 trace IDs: initial_position_{t},initial_loss; step{k}_scatter_{t},step{k}_gradients,step{k}_update,step{k}_position_{t},step{k}_loss. Forward outputs initial_z{t}/p{t}/BCE{t}/loss and step{k}_z{t}/p{t}/BCE{t}/loss. Scatter steps expose per-feature contributions/running row sums and old U/features; complete gradient steps prefix all gradient outputs step{k}_. Update inputs include eta,oldE00..oldE21,oldU0,oldU1,oldB and complete unprefixed gradients; outputs step{k}_e00..e21,u0,u1,b. Every update finishes gradients before changing any parameter. Prefix runningE/readoutContribution fields are operation-local; unprefixed dE/dU/dB always remain initial gradients.

Python derive_iv16/17/18 return corresponding outputs/tensors/step IDs with labels/provenance explaining the same operations. CLI no argument/default, full JSON replacement, '-' stdin; run entrypoint is authored but never invoked. Transcendental binary64 last bits may differ across JS/Python implementations; parent/B owns budgets.

## Hand authority and limitations

IV16 default ids [[2,0,2]], E [[1,0],[0,1],[1,1]], X [[[1,1],[1,0],[1,1]]]. Same-row parameters, detached result storage. One-hot row selection explains gather without making ID magnitude a feature.

IV17 default dot=1,distance=1,normA=1,normB=sqrt(2),cosine=1/sqrt(2) in real arithmetic. Scaling and common-quarter-turn counterexamples separate geometry from coordinates. Tiny equal subnormal components use max-coordinate scaling before unit normalization, so raw rounded hypot is not a direction divisor. Zero-vector cosine is absent, with flag0 and explained trace/UI. Stored dot may underflow independently of meaningful direction cosine.

IV18 default p=1/2,mean loss=ln2; dZ=(-1/6,1/6,-1/6); dE0=(1/6,0),dE1=(0,0),dE2=(-1/3,0); dU=(-1/6,-1/3),dB=-1/6. eta1/4 gives E0=(23/24,0),E1=(0,1),E2=(13/12,1),u=(25/24,1/12),b=-23/24. Fresh logits (73/288,23/576,73/288). MDX derives these products and the symbolic fresh mean loss without fabricated measured digits. T2 same row and opposite targets at zero logits yields +1/4,-1/4 and exact cancellation of row/classifier/bias contributions. The chapter and corrective feedback explicitly explain that this context-free shared prediction cannot fit opposite targets with zero loss: p(1-p)<=1/4 makes the optimal balanced mean loss ln2 at p=1/2, where the summed gradient is zero. This reflects conflicting data, not a scatter bug; sequence context is the next-Part bridge. Unseen rows remain equal; eta0 preserves all parameters; no occurrence divisor. Finite updated parameters are never range-clamped. Stored p-y may round/cancel at saturation before stable logit loss tails vanish; no exact-tail derivative claim.

## Deferred checks and ownership

B owns independent oracle/fixture/unit/E2E source and review; parent owns shared integration/V3/V5/parity. Intended future entrypoints are tests/unit/p03/iv16.test.ts,iv17.test.ts,iv18.test.ts; tests/e2e/p03/iv16.spec.ts,iv17.spec.ts,iv18.spec.ts and B's oracle/p03 sources. Do not run during hold. Runtime risks include JSX/MDX/type/build compatibility, all15 graded exercise behavior/reset/announcements, real pointer capture and non-square/letterboxed geometry, mobile overflow, cross-language numeric budgets and strict-state adversarial cases. No acceptance/freeze claim is made.

## Source-only interface alignment

After independent A derivation/implementation, read B's three unit sources, their support, three E2E sources, their support and MATH_REVIEW.md; read oracle entrypoint names for interface alignment only. They address the declared models, tensors, trace IDs, first-summary ordering, labels and fifteen exercise answer positions. No interface discrepancy was found in that text read. B retains independent mathematical/review ownership; this is not an executed test result or an acceptance claim. Python summaries now precede detailed outputs, matching TS first-summary order. Owner's table wrappers and ID-renumbering wording refinements are incorporated, as are subnormal scaling, complete old update operands and pointer-ID-aware lostcapture. All16 paths remain unvalidated.

## Exact A changed paths

- src/parts/p03/model/embedding.ts
- src/parts/p03/model/iv16.ts
- src/parts/p03/model/iv17.ts
- src/parts/p03/model/iv18.ts
- src/parts/p03/GeometryView.tsx
- src/parts/p03/IV16Lab.tsx
- src/parts/p03/IV17Lab.tsx
- src/parts/p03/IV18Lab.tsx
- src/parts/p03/chapters/token-ids-and-embedding-lookup-tables.mdx
- src/parts/p03/chapters/embedding-geometry-and-similarity.mdx
- src/parts/p03/chapters/how-embeddings-learn-from-gradients.mdx
- code/python/p03/embedding_reference.py
- code/python/p03/iv16.py
- code/python/p03/iv17.py
- code/python/p03/iv18.py
- documentation/parts/p03/AUTHOR_NOTES.md
