# Part VIII owner independent derivations

SOURCE ONLY — no numerical execution. Contract dispatch/p08.md follows exact curriculum34–36 and preserves IV08/25 source only protection.

For permutation matrix S with one1 perrow/column, shared projections yieldQ'=SQ,K'=SK,V'=SV;score'=S score S^T. Unmasked row softmax obeyssoftmax(S score S^T)=S P S^T;henceP'V'=S PV. A fixedcausal mask cannotgenerallystayunchangedunderarbitraryS. WithslotvectorsA fixed in place, SX+A neednot equalS(X+A);constant/effectivelyignored signals oruniformattention canstillagree. Summation order changes underkeypermutation, so storedbinary64 differences arecomputed, notforced0.

For defaultX(1,0),(0,1),(1,1),identityprojections,leta=1/sqrt2,r=exp(a). Firstunmaskedscore(a,0,a):P(r,1,r)/(2r+1),output(2r/(2r+1),(1+r)/(2r+1));secondrow coordinate reverse;thirdscores(a,a,2a)→P(1,1,r)/(2+r),output((1+r)/(2+r),same). Perm4 mapsnewrows2,0,1. Fixedslotaddedleft(1,0),(1,1),(1,2),right(1,1),(2,0),(0,2). Rightquery0scores(2a,2a,2a)uniform→(1,1);expectedLeftquery2scores(a,3a,5a),outputfirst1,second(exp(3a)+2exp(5a))/(exp(a)+exp(3a)+exp(5a)),strictly>1sinceexp(5a)>exp(a). Therefore actualfirstcomparedsecondcoordinate differs in realarithmetic. This handcounterexample needs nofabricateddecimal.

SinusoidD4:omega0=1,omega1=base^-1/2. Atp0PE(0,1,0,1);p1/2 formulasdispatch. Learnedgather strictlyrowindex0..3; a larger validrawposition isunavailableinlearnedmode. Bothmechanisms addfeaturecoordinatesnotmultiplytokenIDs. Base1 collapses frequencies, notanerror; periodictrig isnotproofof generalizationorinjectiveallpositions.

Foroneadjacentpairq=(a,b),k=(c,d),R_m^TR_n=R_(n-m);dot=(ac+bd)cos(delta)+(bc-ad)sin(delta),delta=(n-m)*omega. Atdefaultpair0(ac+bd)=1,(bc-ad)=7;pair1=0,2,delta2and.02 respectively. Normpreservation followsR^TR=I,notroundingsuppression. Independentcoordinatepartials ofrelative dot: dq0=c*cos(delta)-d*sin(delta),dq1=c*sin(delta)+d*cos(delta);partials onk analogousR_-delta q. Coordinatecentraldifference realtruncation0 becauseqcoordinate enterslinearly; roundoff/h remains. Anglederivative if used isomega[-A sin(delta)+B cos(delta)] withthirdderivative boundedomega^3(|A|+|B|), centralerror≤h²bound/6; positioninteger UI isnotcontinuousgradientdomain. Tests mayusecoordinatepartialswhileintegerpositionsheldfixed.

Architecture resolved locally: fixedbounded widths/T and existing protected unmaskedattention reuse keeptrace≤512; no shared cap/source modification. Sinusoidal/RoPE useD4 toshowtwo frequencies, evenD2alsoexplicit forRoPE. New feature mechanics do not claim toextend pretrainedmodels orlongcontext support.

Owner correction before authoring: for supportedD2/4, r0frequency=base^0=1 inboth. Theirfirstpairrotations exactlyuse sameoperations atmatchedinputs/positions. D4addssecondpair andscoredivisor2 versusD2sqrt2, sofullscoremaydiffer. GeneralhigherpairfrequenciesdependD; do not claim pair0does. Signeddispatchcorrected andallrolesnotified.

SupplementaryF proof correction: sqrt4exactrealcenter does notimplyzero machineuncertainty underonly4ulp. Librarycalls nowbypass exact-rational zero-radiusshortcut; exactordinaryarithmetic keepsit. Precisionassertsources distinguishthese. ExactdyadicV3fixture additionallyrequiresfuture targetMath.sqrt4===2, explicitlytestedbeforeliteralpartials. No execution.
