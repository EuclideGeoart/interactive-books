# IV56 owner unsigned reconciliation and rank semantics

2026-10-22 mathematicalpreparationONLY afterwholeXIII3bd6bcd; IV55sourceimplementationactive, no56applicationbefore55sourcecheckpoint. OwnerFULLreadKant213lineindependentFIRSTafteritscomplete/CLOSEDhandoff. FullchainruleG_A=cB^TG_W,G_B=cG_WA^T, sameoldfactorupdate/firstzeroG_A/nonzeroG_B, allthreefirststatematrices/lossratios/analyticcounts andinitial-onlyexactV3proposal agree bymanualderivation. Thispaper doesNOTadopt56implementationorfinalsourcecounts, norconferanyruntimeapproval.

Atbasew295/1024andG_W=[[-3645/16384,-5/32],[5/32,-3645/16384]], rank1alpha1A=[1,0],B0 learnsfirstcolumnatfirsteta.5step. Rank2alpha2A=I/B0 givesexactly55'sfullfirstfineupdate. Rank2alpha1hasc.5andfirsteffectiveWstepc²=1/4ofthec1step; itsupdateddiag41405/131072/offdiag±5/256 matchFIRST. Rankeditwithfixedalpha isnotpurecapacitycomparison. Withm=n2,r1trainable4equalsfull4,r2trainable8exceedsfull4; frozenbase4stillstored. General4096/4096/r8 mn16777216vsfactor65536 gives256trainablecountratio, notbytes/time/speed/qualityevidence.

## Representation issue to settle before56signature

Structuralrank(delta)=rank(cBA)<=r is an EXACT-REALfactorizationidentity atstoredfactorvalues. Separatelyroundedmaterializedmatrixentries neednotretainthat exactrank; naivefloatingdeterminantcanalsomaskthechange. No future56UI/oracle maycallthematerializedbinary64matrixexactrank1merelybecauseitsfactorcountisr1, orclaimanexactzero floatingdeterminantprovesrank.

Independentownerhandcounterexample (no numericalexecution): takeepsilon=2^-27, A=[1,1+epsilon],B=[1,1+epsilon]^T,c1. ExactBA=[1,1+epsilon;1+epsilon,1+2epsilon+epsilon²], exactrank1. Binary64separateproductsroundbottomrightto1+2epsilon becauseepsilon²=2^-54 isbelowhalfULP2^-53at1. Otherentriesareexact. TheexactdeterminantofTHOSEstoredroundedentriesis−epsilon²=−2^-54, nonzero (rank2). Butnaivebinary64 a*d−b*c roundsoffdiagproducttoSAMEdandreturnsexact+0. ThisdoesnotsaythecurrentdefaultLoRAtrajectoryrealizestheseeditedfactors;itisaseparatelynamedarithmeticcounterexample/limit, notacurvepoint.

Proposedownerlocalresolutionlater: name structuralrankboundofthefactorizedidealupdate; showactualRNmaterializedupdate/output/statewithoutpretendingexactalgebraicrank. Optionallyteachthissmallhandcounterexampleprogressively, andoracle/testsourceassertexactFractiondetofstoredwordsseparatelyfromthenativefloatdet, withactualsourcecallsONLYafterhumanvalidationclearance. No newSVD/library/approximate-rankframework/thresholdneeded. Revisitif56actualpubliccontractcomputes/displaysrank; requireexplicitnumeric-vs-algebraicmeaning. CompleteactualpublicrecordRNwitnessandscopedinitialV3proofstillrequired.

Allnumericcalculationsabovearemanualderivations, notrunmeasurements. Allauthoredimports/tests/NumPy/oracles/TS/build/browser/heavyexecution0. BooksI–III/protectedreferencesunchanged, no publication/main/push/deploy/license. KantFIRSTcontinuesunsigneduntilowner55sourcecheckpointand56architectureadoption.

## Additional owner hand intermediates after55 checkpoint

Actual55 checkpoint ae98fe87e747e39e136cc0d1d68dddd61ee4ec96 precedes56 implementation. Signed p14b now adopts the proposal subject its explicit source/representation/V3 boundaries. All following arithmetic is manual, never a host calculation or producer result.

At rank1/alpha1/initialization0/eta1/2, column0 residual contracts by q=27/32 and column1 stays unchanged on the first transition. Equal initial column squared norms S0=793585/1048576 give L1=L0(1+q²)/2=L0*1753/2048=6955772525/34359738368; held-out real mean6955772525/68719476736. The numerator is3967925*(1700+53)=6745472500+210300025=6955772525. This checks both output components, not only the learned column.

At rank2/alpha1, c=.5 and the first effective step has residual123/128, so L1=L0*15129/16384=60030737325/274877906944; held-out real mean60030737325/549755813888. Numerator3967925*(15000+129)=59518875000+511862325=60030737325. Rank2/alpha2 instead matches55 fullfine1 loss2892617325/17179869184.

The actual allowed rank1/alpha2 branch has c2 and first B=[3645/16384,-5/32]^T, A=[1,0]. Its materialized W=[6005/8192,0,-5/16,295/1024]. Only column0 moves, with residual multiplier3/8. Thus L1=L0*(1+9/64)/2=L0*73/128. This branch is OUTSIDE the initial exact-FD signed scope; a useful hand anchor does not widen that prior verdict.

Default adapter stage1 has G_W=[-98415/524288,-5/32,+135/1024,-3645/16384]. Its A0 contraction uses two OLD B operands: (3645/32768)*(-98415/524288)+(-5/64)*(135/1024)=(-358722675-176947200)/17179869184=-535669875/17179869184. A1 contraction is -18225/1048576+18225/1048576=+0, while G_B is[-98415/524288,+135/1024]^T because A remains[1,0] after the first transition. This is a concrete diagnostic showing G_A can become nonzero after its initially zero branch. At a second eta.5 transition both A/B proposals MUST use those same OLD factors: A0 becomes1+535669875/34359738368, B0=215055/1048576, B1=-295/2048; computing a B gradient from the already updated A would be a different algorithm. No later-stage zeroFD budget is inferred.

The rounded-rank counterexample can be tested through the ACTUAL ambient evaluateLora helper with zero base, epsilon2^-27, rank1/alpha1, A=[1,1+epsilon], B=A^T. Its actual product words should be[1,1+epsilon,1+epsilon,1+2epsilon]. Scaling those exact stored words by2^27 gives integer entries whose exact BigInt determinant numerator is -1 on denominator2^54; meanwhile the ordinary rounded two-product subtraction is+0. These future assertions must consume the returned materialized entries, not a separately invented current trace. They are source expectations only; no calculation was executed.
