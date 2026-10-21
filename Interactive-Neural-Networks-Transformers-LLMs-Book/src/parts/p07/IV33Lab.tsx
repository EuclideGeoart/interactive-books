import LessonLab, { type Exercise } from '../../ui/LessonLab';
import { blockControls } from './b_controls';
import BlockView from './BlockView';
import { DEFAULT_IV33, deriveIV33 } from './model/iv33';

export default function IV33Lab() {
  return <LessonLab id="IV-33" title="A Complete Transformer Block" initial={{ ...DEFAULT_IV33 }} controls={blockControls} derive={deriveIV33}
    projection={(result, step) => <BlockView result={result} selectedStep={step} />}
    exercises={(result): Exercise[] => {
      if (result.status !== 'defined') return [];
      const live = result.steps.find(step => step.id === 'r2_0_0_0')!;
      return [
        { id: 'pre-norm-order', prompt: 'Which order describes this pre-norm transformer block? LN means layer normalization, MHA multi-head attention, and FFN feed-forward network.',
          options: ['MHA(X), then FFN, then one normalization after both branches', 'LN1(X), MHA, R1=X+A, LN2(R1), FFN, Y=R1+F', 'Average all heads and all tokens, then add X twice'], answer: 1,
          explanation: 'Pre-norm places a separate normalization before each branch: attention receives N1=LN1(X), and the FFN receives N2=LN2(R1). The first skip retains original X and the second retains R1. Both residuals are always on and require the same [B,T,2] dimensions and B,T,D axes. M=3 counts FFN hidden features; H counts separate attention heads. No post-normalization or head average is inserted.' },
        { id: 'first-residual', prompt: 'For the fixed default first token, X[0,0,:]=(3,1) and the complete attention branch gives A[0,0,:]=(0,1). What is R1 before LN2?',
          options: ['(0,1): normalization discards the skip', '(1.5,1): residual means average the two paths', '(3,2): add corresponding features, (3+0,1+1)'], answer: 2,
          explanation: 'The actual first residual helper adds X and A at identical coordinates, with no averaging or broadcasting. Feature 0 is 3+0=3; feature 1 is 1+1=2. LN2 subsequently normalizes (3,2) using its own epsilon, gamma and beta. It does not change which two vectors were added in R1, and LN1’s output N1 is not the first skip.' },
        { id: 'live-block', prompt: `Use the current starting inputs and saved r2_0_0_0: skip=${live.inputs.skip}, branch=${live.inputs.branch}. What is Y[0,0,0]?`,
          options: [`${live.outputs.value}: the saved same-coordinate skip plus FFN branch`, 'Normalize the sum again to add an unlisted post-norm stage', 'Average the skip and branch instead of adding them'], answer: 0,
          explanation: `The saved second residual reads skip=R1[0,0,0]=${live.inputs.skip} and branch=F[0,0,0]=${live.inputs.branch}, and stores their actual sum ${live.outputs.value}. The FFN branch was computed from N2=LN2(R1), with every hidden affine, ReLU, product, running sum and output bias recorded earlier. The second skip is R1, not X or N2. This question always uses [0,0,0], independently of all view selectors. No further normalization or output softmax is applied.` },
        { id: 'zero-wo', prompt: 'Hold all other inputs fixed and set every active WO entry to zero. Which statement is always valid for a defined block result?',
          options: ['The full block is the identity Y=X, regardless of the FFN', 'Q,K,V and every probability become zero because WO controls the attention scores', 'The attention output A is zero and R1=X, but the FFN can still change final Y'], answer: 2,
          explanation: 'WO acts after the actual per-head weighted values are concatenated. Zero WO makes every output product zero; it does not change Q,K,V, score masks or probabilities. Thus A=0 and R1=X. The remaining path is Y=X+FFN(LN2(X)), which can differ from X. For the default first row (3,1), LN2(X)=(0.5,-0.5) and the default FFN gives (0.5,0.25), so the exact real final row would be (3.5,1.25). A fully masked query still makes the block unavailable before WO; zero weights do not create a missing probability distribution.' },
        { id: 'zero-ffn', prompt: 'Counterexample check: set every W2 entry and both b2 entries to zero while retaining a defined attention computation. What follows?',
          options: ['Y=X for every attention branch because the FFN output is zero', 'F=0, so Y=R1; this can still differ from X because R1=X+A', 'Setting only W1 to zero would also guarantee F=0 for every choice of biases'], answer: 1,
          explanation: 'Zero W2 kills every hidden-to-output product and zero b2 removes the final bias, proving F=0. The second residual therefore gives Y=R1. Nonzero attention may still make R1 differ from X: the default first residual is (3,2), whereas X=(3,1). Zero W1 alone is insufficient because positive b1 can create nonzero hidden activations that W2 transmits, and nonzero b2 can create output even when every hidden activation vanishes. State the actual conditions on weights and biases rather than claiming that any zero-weight edit makes the full block an identity.' },
      ];
    }}>
    <p>B,T,H,Dk,Dv, mask mode, key validity, common score shift and both positive epsilons remain visible. Open native groups for X, WQ/WK/WV/WO, the four FFN parameter groups, or LN1/LN2 scales and offsets. All 81 fields are editable and validated, including inactive slots. D=2 output features and M=3 hidden features are fixed; M is distinct from H attention heads.</p>
    <p>The default is a causal pre-norm decoder block. Pre-norm places layer normalization before each branch; the original X bypasses the attention branch and R1 bypasses the FFN branch. The stage flow and expandable attention, normalization and FFN views all read the same saved computation. A fully masked query makes the entire block unavailable, including the final output.</p>
    <details><summary>Hand-derived complete default: all three token rows</summary>
      <p>These exact real expressions are manual mathematics, distinct from the saved binary64 values in the tables. Both epsilons are 3, both gamma vectors are (1,1), and both beta vectors are (0,0). LN1 gives N1=(1/2,-1/2),(0,0),(-1/2,1/2). With H=2 and Dk=Dv=1, head 0 projects the first feature and head 1 the second for Q,K,V.</p>
      <p>Head 0 query/key coordinates are (1/2,0,-1/2), giving scaled score rows (1/4,0,-1/4),(0,0,0),(-1/4,0,1/4). Head 1 negates both Q and K, so each score product is unchanged and its probability map coincides. Causality gives allowed probability rows (1,0,0),(1/2,1/2,0),(1,s,s²)/(1+s+s²), where s=exp(1/4). Each head is still computed separately.</p>
      <p>Head 0 values are (1/2,0,-1/2). Weighted sums are 1×1/2=1/2; (1/2)×(1/2)+(1/2)×0=1/4; and (1/2+0×s-(1/2)×s²)/(1+s+s²)=a, where a=(1-s²)/(2(1+s+s²)). Head 1 gives the negatives. Concatenation produces C=(1/2,-1/2),(1/4,-1/4),(a,-a). WO rows (1,1),(1,-1) yield A=(0,1),(0,1/2),(0,2a).</p>
      <p>The first residual is R1=(3,2),(2,5/2),(-1,1+2a). LN2 has means 5/2,9/4,a; centered rows (1/2,-1/2),(-1/4,1/4),(-1-a,1+a); population variances 1/4,1/16,(1+a)²; denominators sqrt(13)/2,7/4,sqrt((1+a)²+3). Therefore N2=(u,-u),(-1/7,1/7),(-v,v), where u=1/sqrt(13) and v=(1+a)/sqrt((1+a)²+3). Since -1/2&lt;a&lt;1/2, v is positive.</p>
      <p>The FFN preactivations are (u,-u,2u),(-1/7,1/7,-2/7),(-v,v,-2v). ReLU gives (u,0,2u),(0,1/7,0),(0,v,0). W2 then gives F=(u/2+0+2u/4,0+0+2u/4)=(u,u/2), (0,-1/14), (0,-v/2), with zero biases. Finally Y=(3+u,2+u/2),(2,17/7),(-1,1+2a-v/2). Different projections need not produce different probability maps: the sign-reversed default Q/K heads are an explicit counterexample.</p>
    </details>
  </LessonLab>;
}
