# Part III owner independent derivations and local architecture decision

SOURCE AUTHORING ONLY — no numerical program or validation executed. Baseline d384b3f88a4d0940932869943b0daee1182c3f15. Owner retains integration and mathematical decisions.

## Gather and axes

E has three distinct parameter rows and two coordinates. For IDs [2,0,2], selecting rows produces [[1,1],[1,0],[1,1]], shape[1,3,2]. In mathematical notation the single vector is a column; here each token stores its transposed feature row. Batch/position axes preserve order. One-hot selection S[3,3]=[[0,0,1],[1,0,0],[0,0,1]] gives X=S E. Therefore dE=S^T dX; the two occurrences of row2 are summed. No derivative of a discrete ID is defined.

## Geometry

A=(1,0), B=(1,1): dot1, squared lengths1,2, distance1, cosine1/sqrt2. Scale B by2: dot2, norm2sqrt2, cosineunchanged, distance sqrt5. Rotate both by90degrees: A'=(0,1),B'=(-1,1),dot1,distance1,coordinateschange. If A=0 there is no cosine denominator; neither an orthogonal claim nor a zero cosine is justified. Tiny nonzero vector lengths should not be multiplied into an underflowed denominator: normalize components separately before their dot. Raw dot may underflow while the normalized result remains1; show the actual stored arithmetic, not idealized replacement values.

## Classifier: independent per-row sensitivity

For each t, the binary logit is z_t=u E[id_t]^T+b. The mean stable logistic loss has derivative delta_t=(sigma(z_t)-y_t)/T. For row r, dE[r,d]=u_d sum_t 1(id_t=r)*delta_t; dU_d=sum_t delta_t E[id_t,d], dB=sum_t delta_t. This can be derived by independent indicator sums rather than cloning a reverse-loop implementation.

At IDs[2,0,2], E rows(1,0),(0,1),(1,1), u=(1,0),b=-1,y=(1,0,1), each z0 and p1/2. Loss ln2; delta=(-1/6,1/6,-1/6). Row2 total delta=-1/3, row0=1/6,row1=0. Thus dE=[(1/6,0),(0,0),(-1/3,0)], dU=(-1/6,-1/3),dB=-1/6.

One simultaneous eta1/4 step gives E0=(23/24,0),E1=(0,1),E2=(13/12,1),u=(25/24,1/12),b=-23/24. The two row2 logits are 325/288+24/288-276/288=73/288; row0 is575/576-552/576=23/576. Fresh mean loss is [2 log(1+exp(-73/288))+log(1+exp(23/576))]/3. This expression is an exact specification, not a measured decimal or universal descent guarantee. T2, identical ID2, targets(1,0), logit0 gives delta(-1/4,1/4), every parameter sum0; mean loss ln2. Eta0 leaves parameters exactly unchanged, and all unseen rows remain unchanged for any step absent explicit regularization.

## Shared UI patch decision

The specified two-coordinate drag must change the actual model once, preserving the same trust boundary and state reset as native numeric edits. Add only an optional fourth argument to LessonLab.projection: patchInputs(values). Existing three-argument consumers remain unchanged. The callback accepts known editable numeric fields, validates the COMPLETE draft through the same existing edit path, then recomputes the actual numerical record and resets trace/exercise grading. No second numerical state, synthetic DOM events, visualization-owned math engine or new dependency. An authored IV17 browser regression covers coupled coordinates, draft bounds, trace reset, actual values and keyboard equivalence; it will not execute during the hold. Genuine architecture choice resolved locally under the active lead-owner authorization and model exemption.

Owner adversarial boundary refinement: for vector (MIN_VALUE,MIN_VALUE), raw binary64 hypot rounds to MIN_VALUE, so naive component/raw-norm division yields(1,1), whose self-dot2 is not a faithful cosine. Scaled normalization evaluates max(abs components)=MIN_VALUE, scaled(1,1), scaled length sqrt2, and unit(1/sqrt2,1/sqrt2); self-dot is near1 under the ordinary short-contraction budget. Raw norm remains the actual rounded representable length. Both normalized and raw arithmetic must be shown distinctly, and no clipping can repair an incorrect normalization. This conclusion is manual reasoning about IEEE754 rounding, not numerical execution.

Independent oracle review finding: the intended post-update saturation example starts E0=(4,4),u=(4,-4),b=-4,T1,y1, logit-4 and residual g=sigma(-4)-1 in(-1,-.98). With eta1/4 the next logit is -(65/4)g-4<12.25, so it cannot justify an assertion>50. With explicit eta1, the next parameters are E0=(4-4g,4+4g),u=(4-4g,-4-4g),b=-4-g, yielding z'=-65g-4 in(59.7,61). This has a real nonzero positive-label derivative while binary64 stored probability can round1. Requested oracle example eta1; no execution or invented decimal.
