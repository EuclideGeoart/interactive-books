# Part II owner manual derivations

Source-only worksheet, 2026-10-21. No numerical program, reference, oracle or test was executed. Independent subagent expectations are authored separately. This worksheet supports owner review; it is not runtime validation.

## Packet A: scalar DAG with fan-out

Let q=wx, r=q+b, s=q*q, p=r+s, e=p-y, L=e²/2. Distinct operand-slot edges q→s_left and q→s_right each have local derivative q. Thus dq receives e from r, eq from s_left, eq from s_right, totaling e(1+2q). A grouped derivative 2q is equivalent only if there is one grouped square edge. Combining a grouped 2q with two operand edges would double the square contribution.

The loss Jacobian with input order (x,w,b,y) is row J=[e(1+2q)w,e(1+2q)x,e,-e] of shape [1,4]. A scalar upstream row seed [1,1] multiplies J on the left to produce row VJP [1,4]. Its transpose is the conventional input-gradient column [4,1]. There is no non-scalar reverse seed or optimizer in this packet.

At x=2,w=1/2,b=1,y=1, q=1,r=2,s=1,p=3,e=2,L=2. Reverse propagation gives q contributions (2,2,2), cumulative (2,4,6), and gradients (x,w,b,y)=(3,12,2,-2).

Cancellation: x=2,w=-1/4,b=1,y=1 gives q=-1/2,r=1/2,s=1/4,p=3/4,e=-1/4,L=1/32. Contributions (-1/4,1/8,1/8) have cumulative (-1/4,-1/8,0). Therefore dW=dX=0 while dB=-1/4,dY=1/4. A zero accumulated derivative does not mean every incoming path was zero.

At x=2,w=0,b=0,y=1, q=0,p=0,e=-1,L=1/2. Square-edge contributions are zero; the linear contribution is -1. Hence dQ=-1,dW=-2,dX=0,dB=-1,dY=1. All these functions are polynomials and differentiable everywhere. Reset accumulators on each new backward pass; do not accumulate previous interaction runs.

## Candidate packet B: hidden vector and batch gradients

Prepared for the next bounded packet after packet A source integration. No IV-09/IV-10 implementation is counted yet.

For IV-09 use column x=[2,-1], W=[[1,1/2],[-1/2,1]], b=[1/4,5/2], v=[1/2,-1], c=1/4,y=1. z=Wx+b=[7/4,1/2]; a=ReLU(z)=z; p=v*a+c=5/8; e=-3/8; L=9/128. Both neurons are active, with a nonsymmetric W so transpose errors are detectable.

The output gradients are dV=e*a=[-21/32,-3/16], dC=-3/8. The hidden adjoint dA=e*v=[-3/16,3/8], and dZ=dA because both z entries are positive. The outer product dW=dZ*xᵀ is [[-3/8,3/16],[3/4,-3/8]], dB=dZ. The input gradient is Wᵀ*dZ=[-3/8,9/32]. The forward Jacobian dp/dx=v*W=[1,-3/4], so its transpose times e gives the same dX. Setting the second hidden bias to 1/2 makes z2=-3/2 inactive, producing p=9/8,e=1/8,L=1/128, dV=[7/32,0], dC=1/8,dZ=[1/16,0], dW=[[1/8,-1/16],[0,0]],dX=[1/16,1/32]. z=0 must retain the declared selected-zero backward rule without claiming differentiability.

For IV-10, a two-output affine map f(x)=Wx+b has Jacobian J=W with output-by-input shape [2,2]. Let W=[[1,2],[-1,1/2]], b=[1/2,-1/4], X row samples=[[1,2],[-1,1]], Y=[[0,1],[1,-1]]. Explicitly transpose W for row-batch forward evaluation. Predictions are [[11/2,-1/4],[3/2,5/4]] and residuals E=[[11/2,-5/4],[1/2,9/4]]. Per-sample loss is half the SUM over its two output coordinates, with no feature average: (509/32,85/32). Sum objective is 297/16; sample-mean objective is 297/32.

Per-sample W gradients are [[11/2,11],[-5/4,-5/2]] and [[-1/2,1/2],[-9/4,9/4]]. Summing gives [[5,23/2],[-7/2,-1/4]]; averaging samples gives [[5/2,23/4],[-7/4,-1/8]]. Bias gradients sum to [6,1], average [3,1/2]. For sum loss, input gradient rows are E@W=[[27/4,83/8],[-7/4,17/8]]; sample-mean halves each row. A single-sample row reverse seed g=[1,2] gives VJP g@J=[-1,3], while a column forward direction v=[1/2,-1] gives J@v=[-3/2,-1]. Different multiplication sides and shapes prevent a mistaken interchangeable “Jacobian-vector” label.

## Candidate packet C: diagnostics and optimizer state

IV-11 can expose central differences for a smooth quartic loss L(theta)=(theta²-y)²/2 and a separate ReLU half-square. For the quartic, L'(theta)=2theta(theta²-y); exact central differencing adds 2theta*h². At theta=1,y=0,h=1/8, L+=6561/8192,L-=2401/8192, central=65/32 versus analytic2, residual1/32. This exact truncation term permits an independent check of an actual epsilon sweep; binary64 residuals need not draw an ideal U-shaped curve. At ReLU theta=0,y=1, the loss has left derivative0,right derivative-1; the central quotient tends to -1/2, not a unique derivative. Intervals touching/crossing zero must be flagged, and perturbations rounding back to theta must be marked unresolved rather than accepted.

IV-12 candidate dataset: x=(1,2),y=(1,0), scalar predictor wx. Full objective is the sample mean of half-squares: F(w)=((w-1)²+4w²)/4=(5w²-2w+1)/4, gradient(5w-1)/2, optimum1/5. At w=0,F=1/4. A full-batch step eta1/4 uses gradient-1/2 and gives w=1/8,F=53/256. A sample0 SGD step uses gradient-1, gives w=1/4,F=13/64. Then sample1 uses gradient4w=1, returns to w=0,F=1/4. Reversing sample order changes the trajectory. Full-batch eta1 instead gives w=1/2,F=5/16, an increase. Each displayed loss must be freshly evaluated on the full authored dataset; sample loss and dataset loss require separate labels.

IV-13 candidate objective F(w)=w²/2, gradientw. Classic momentum v'=beta*v+g, w'=w-eta*v'; no dampening or Nesterov. With w1,v0,beta1/2,eta1/8: v'=1,w'=7/8,F'=49/128; next v'=11/8,w'=45/64,F'=2025/8192. Standard Adam has m'=beta1*m+(1-beta1)g, v'=beta2*v+(1-beta2)g²; corrections use timestep t'=t+1; denominator sqrt(vhat)+epsilon (epsilon OUTSIDE square root), no AMSGrad or decoupled decay here. At zero initial moments,t0,beta1=beta2=1/2,eta=epsilon=1/8,w1: m'=v'=1/2,mhat=vhat=1, denominator9/8, step1/9,w'=8/9,F'=32/81. Subsequent Adam steps generally require independently controlled Decimal square roots. Distinguish optimizer memory from model parameters and reset both together.

## Candidate packet D: optional framework and pathologies

IV-14 must not display invented framework numbers. The core manual/NumPy experience remains complete offline; an optional real PyTorch script can emit input-bound JSON for an explicit user import. Default framework status is NOT RUN. Validate the exact state identity, expected parameter names/shapes, finite values and actual producer metadata before comparing. Imported numbers are external supporting evidence, not proof of the manual reference or this application's acceptance. No PyTorch dependency belongs in the browser runtime or mandatory NumPy requirements.

IV-15 candidate scalar depth chain: h0=x, h_l=w_l*h_(l-1), distinct parameters initialized to a common alpha. At x1,y0,depth3,alpha1/2: activations(1,1/2,1/4,1/8), residual1/8,data loss1/128. Each distinct parameter gradient is1/32 (do not confuse this with a tied-weight summed derivative); input gradient1/64; parameter-gradient Euclidean norm sqrt(3)/32. With coupled L2 lambda1/4, penalty(lambda/2)*sum(w_l²)=3/32,total objective13/128,each total gradient5/32. A larger depth or magnitude changes real chain products; activation slopes must be included for optional tanh/ReLU, including the selected-zero ReLU rule.

Coupled L2 and decoupled decay coincide for plain SGD at the same coefficient, but generally differ with adaptive state. At Adam's first step from zero moments, normalization reduces to g/(abs(g)+epsilon), independently of the nonunit beta choices. For each default weight w1/2,eta=epsilon1/8,lambda1/4,data gradient1/32, coupled gradient5/32: coupled first-Adam weight becomes 1/2-5/72=31/72. Decoupled first-AdamW weight becomes 1/2-1/40-1/64=147/320. These are declared first-step variants, not an unexplained generic weight-decay equivalence. Any new loss must be recomputed from the actual new full parameter vector.

### Additional packet C counterexamples and stability algebra

Complete the dataset square: F(w)=(5/4)(w-1/5)²+1/5. Thus the best possible full loss is1/5; the incompatible targets cannot both be fitted by one scalar w. Full-batch update obeys w_next-1/5=(1-5eta/2)(w-1/5), so this particular quadratic contracts for0<eta<4/5. This is a specific toy-objective threshold, not a neural-network guarantee.

At eta1/4, cyclic sample0 then sample1 has updates w1=(3/4)w0+1/4, then w2=(1-4eta)w1=0. Reverse order ends each pair at1/4. The deterministic order is visible and does not establish stochastic sampling guarantees.

Momentum memory counterexample: F(w)=w²/2, initial w1,velocity0,beta1/2,eta1. Step1 g1,velocity1,w_next0,F0. Step2 current g0 but velocity_next1/2, so w_next=-1/2,F1/8. A zero current gradient does not erase optimizer memory; the second update leaves the minimum. These are hand calculations, not executed optimization.

ReLU-composition nuance: at theta0,y0 the half-square of ReLU is differentiable with derivative0 even though ReLU itself has a kink. The diagnostic deliberately flags the activation boundary conservatively; at theta0,y1 the loss itself has different one-sided derivatives0,-1. Do not claim all ReLU-loss compositions are nondifferentiable at every activation-zero state.

## Packet D independent depth/regularization cases

Default linear distinct-weight chain w=(1/2,1/2,1/2),x1,y0: p1/8,e1/8,L_data1/128,each data dW1/32,dX1/64. For alpha2,depth3 the path is(1,2,4,8),error8,L32,each dW32,dX64. For alpha2,depth8: p256,L32768,each dW32768,dX65536. These are scalar-chain products, not universal claims about vector-network initialization.

A zero-weight case requires division-free gradients: linear w=(0,1/2,1/2),x1,y1 gives p0,e-1,L1/2; dW=(-1/4,0,0),dX0. The gradient for the zero weight can be nonzero. A formula p/w_i is invalid at zero and must not replace the product of the other weights.

For default lambda1/4, penalty3/32,total objective13/128,each total gradient5/32. Plain SGD coupled L2 and matching shrinkage coincide algebraically; the first adaptive step differs. With eta=epsilon1/8, default coupled-Adam first weight31/72 versus first AdamW147/320. At depth1, weight1/2,x1,y0: dataL1/8,data dW1/2,penalty1/32,total5/32,totalgrad5/8. First coupled-Adam weight19/48; first AdamW123/320. All are hand arithmetic, no model execution.

IV14 report trust boundary: a report must match the current complete twelve-field input state before any comparison renders. Async file reading must not briefly display an old report against new manual values; an effect-only reset is insufficient unless rendering also guards the bound state/calculation identity. Reset semantics must be explicit. Synthetic test reports remain test data, never preloaded or called actual framework evidence. A producer string/version is an imported claim; the manual numerical record remains immutable and independent of uploaded values.

First-step floating-point refinement: sqrt(g²)=abs(g) is exact over reals, but a stored square or half-gradient may underflow. For consistency with IV13, IV15's first adaptive variants explicitly evaluate zero-start moments/corrections using beta1=beta2=1/2 in the same multiplication/division order. The hand fractions above remain unchanged at the canonical dyadic values. This requires no multi-step optimizer engine and avoids claiming a symbolic shortcut is bitwise equivalent at every representable input.
