import LessonLab, { type Exercise } from '../../ui/LessonLab';
import PositionView from './PositionView';
import { positionAttentionControls } from './controls';
import { DEFAULT_IV34, deriveIV34 } from './model/iv34';

export default function IV34Lab() {
  return <LessonLab id="IV-34" title="Why Position Matters to Attention" initial={{ ...DEFAULT_IV34 }} controls={positionAttentionControls} derive={deriveIV34}
    projection={(result, step) => <PositionView result={result} lesson="IV-34" selectedStep={step} />}
    exercises={(result): Exercise[] => {
      if (result.status !== 'defined') return [];
      const live = result.steps.find(record => record.id === 'compare_0_1')!;
      return [
        { id: 'equivariance-meaning', prompt: 'What does permutation equivariance mean for unmasked attention with no positional signal?',
          options: ['Each output stays at its original row number after tokens move', 'Reordering the input rows reorders the output rows in the same way', 'Every output is the same vector for every token'], answer: 1,
          explanation: 'A permutation rearranges rows. Equivariance means F(pi X)=pi F(X): the output follows the token rearrangement. It does not say that the table stays unchanged, and different tokens may have different outputs. This is a real-arithmetic identity for shared projections and unmasked attention; reordering a binary64 running sum can leave a rounding residual.' },
        { id: 'permutation-gather', prompt: 'For permutation 4, pi=[2,0,1] maps each new slot to an old row. Which left-output row is Expected at new slot 0?',
          options: ['Left row 0, because the new slot is 0', 'Left row 1, by treating pi as an old-to-new map', 'Left row 2, keeping its two feature coordinates together'], answer: 2,
          explanation: 'Read pi[0]=2 directly. Expected[0,0,d]=LeftO[0,2,d] for d=0,1. The next new slots gather old rows 0 and 1. Only the token/query row is rearranged; a feature coordinate is not permuted into another feature. Comparing RightO at new slot 0 with LeftO at unchanged row 0 would test a different statement.' },
        { id: 'live-difference', prompt: `Using the current starting inputs, saved compare_0_1 has right=${live.inputs.right} and expected=${live.inputs.expected}. What value and operation produce Difference[0,0,1]?`,
          options: [`${live.outputs.difference}: subtract saved expected from saved right`, `${live.inputs.right}: copy saved right without comparing corresponding rows`, `${live.inputs.expected}: copy the gathered left value without subtracting`], answer: 0,
          explanation: `The saved subtraction is right−expected: (${live.inputs.right})−(${live.inputs.expected})=${live.outputs.difference}. Expected comes from the left row named by compare_0_1.sourceIndex=${live.inputs.sourceIndex}. This is the actual Difference tensor coordinate [batch 0,new slot 0,feature 1], irrespective of the view selectors. A stored small residual is retained rather than replaced with an ideal zero.` },
        { id: 'slot-signal-edit', prompt: 'Keep tokens, weights and permutation fixed, then turn the fixed slot signals on. What can happen to the corresponding-output comparison?',
          options: ['Every permutation must now give a nonzero difference', 'Every output simply increases by 1', 'The comparison can change because slot signals stay in place, but special cases can still agree'], answer: 2,
          explanation: 'The right input is pi X+P, while permuting the entire left input would give pi X+pi P. Fixed slot signals generally make those different inputs. Projections, scores, softmax probabilities and weighted values are all recomputed; attention is not a coordinatewise add-one operation. Identity permutations, ignored signals or suitable uniform-attention cases can still agree, so a nonzero difference is not guaranteed for every setting.' },
        { id: 'causal-mask-premise', prompt: 'Does the same arbitrary-permutation proof apply if we keep a causal key≤query mask fixed while reordering tokens?',
          options: ['Yes: the mask never affects permutation equivariance', 'No: the permission matrix must also be permuted for that proof', 'Yes, provided we compare outputs at unchanged row numbers'], answer: 1,
          explanation: 'The proof rearranges both query and key axes of the score/probability matrix. A fixed triangular causal mask generally allows different token pairs after an arbitrary rearrangement, so it does not satisfy the same premise. Permuting the mask with both axes restores the corresponding permission relation. This lab deliberately calls protected IV-25 twice in unmasked mode, with every key allowed.' },
      ];
    }}>
    <p>Begin with slot signals off and permutation 4, which moves old rows 2,0,1 into new slots 0,1,2. Read RightO alongside Expected: the comparison follows corresponding rows. Edit any token coordinate or any of the three projection matrices to recompute both full attention calls. All 20 controls are validated; token features and weights each stay in [−2,2]. The view selectors inspect saved coordinates and leave the inputs unchanged.</p>
    <p>For the reset inputs and identity projections, Q=K=V=X. Write a=1/sqrt(2) and r=exp(a). The three unmasked score rows are (a,0,a), (0,a,a), (a,a,2a). Their real softmax rows are (r,1,r)/(2r+1), (1,r,r)/(2r+1), and (1,1,r)/(2+r). Weighted sums give O0=(2r/(2r+1),(r+1)/(2r+1)), O1=((r+1)/(2r+1),2r/(2r+1)), and O2=((1+r)/(2+r),(1+r)/(2+r)). Permutation 4 expects these output rows in order O2,O0,O1. These are exact real formulas; the tables show stored binary64 results from the current inputs.</p>
    <p>Now turn the fixed slot signals on without changing anything else. Left receives (1,0),(1,1),(1,2); Right receives (1,1),(2,0),(0,2). Right query 0 has scores (2a,2a,2a), so its uniform weighted output is (1,1) in real arithmetic. Its expected partner is left query 2, whose scores are (a,3a,5a). That left output has second coordinate (exp(3a)+2exp(5a))/(exp(a)+exp(3a)+exp(5a)), strictly greater than 1 because exp(5a)&gt;exp(a). The saved compare_0_1 subtraction exposes the actual disagreement. This counterexample uses fixed slot signals and identity projections; other edits must be read from the recomputed records.</p>
    <p>Reordering information and losing information are different issues. Unmasked attention without position follows a rearrangement consistently, but that alone does not give it an absolute slot label. The next chapter constructs additive position vectors more systematically. These hand-set parameters are an inspectable example; no training or language understanding is demonstrated.</p>
  </LessonLab>;
}
