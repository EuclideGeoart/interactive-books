import LessonLab, { type Exercise } from '../../ui/LessonLab';
import AttentionView from './AttentionView';
import { projectionControls } from './controls';
import { DEFAULT_IV23, deriveIV23 } from './model/iv23';

export default function IV23Lab() {
  return <LessonLab id="IV-23" title="Inspect every dot product and its feature-width scaling" initial={{ ...DEFAULT_IV23 }} controls={projectionControls} derive={deriveIV23}
    projection={(result, step, _state, patchInputs) => <AttentionView result={result} lesson="IV-23" selectedStep={step} patchInputs={patchInputs} />}
    exercises={(result): Exercise[] => {
      if (result.status !== 'defined') return [];
      const o = result.outputs, first = result.steps.find(step => step.id === 'score_0_0_0')!;
      return [
        { id: 'meaning', prompt: 'What does one query-key dot product compute?', options: ['A probability that must lie between 0 and 1', 'A sum of products of matching query/key features, before scaling', 'A sum of value-vector coordinates'], answer: 1, explanation: 'Each query feature multiplies the corresponding key feature; then those feature products are added. Matching signs give positive contributions and opposite signs give negative ones. A dot product measures weighted agreement in these coordinates, not learned meaning or a probability. This lesson does not apply softmax.' },
        { id: 'divisor', prompt: 'With T=3, Dk=2 and Dv=1, what divides each raw score?', options: ['sqrt(2)', 'sqrt(3)', '1'], answer: 0, explanation: 'The sum runs over Dk query/key features, so the prescribed divisor is sqrt(Dk)=sqrt(2). T counts keys and queries; Dv counts later value features. Neither determines this divisor. Claims that dot-product variance equals Dk require additional assumptions such as independent, zero-mean unit-variance features.' },
        { id: 'live-score', prompt: `For current batch 0, query 0, key 0, raw=${first.outputs.raw} and divisor=${first.inputs.divisor}. What is the scaled score?`, options: [String(o.score000 - 1), String(o.score000), String(o.score000 + 1)], answer: 1, explanation: `The stored feature contribution${o.Dk === 2 ? 's are ' + first.outputs.product0 + ' and ' + first.outputs.product1 : ' is ' + first.outputs.product0}. The raw dot product is ${first.outputs.raw}; dividing by ${first.inputs.divisor} gives ${first.outputs.score}. At Dk=1 there is exactly one contribution and the divisor is 1. Scaling is not probability normalization.` },
        { id: 'identical-keys', prompt: 'Suppose two active key rows in the same batch are identical. For a fixed query, what must happen before masking?', options: ['They receive different scores because their token indices differ', 'Their scores must be 1/2', 'They receive equal raw and scaled scores, even if their value rows differ'], answer: 2, explanation: 'The same query multiplies the same feature numbers in each identical key, producing identical products, sums and divisors. Token index does not add a term in this model. Value rows are not operands in scoring. Later masks may treat the positions differently, so equal scores alone do not guarantee equal final probabilities.' },
        { id: 'zero-query', prompt: 'Counterexample: one query row is all zeros but the keys are nonzero. What are its scores?', options: ['Every raw and scaled score is zero; no probabilities have been computed here', 'One score must be positive because the keys are nonzero', 'The scores are automatically a uniform probability distribution'], answer: 0, explanation: 'Each feature contribution is 0×key=0. Their sum and its division by sqrt(Dk)>0 are zero. The row of zeros does not sum to one and is not a probability distribution. IV-24 will turn equal allowed scores into equal probabilities; a mask can restrict the allowed set.' },
      ];
    }}>
    <p>Reset gives raw rows [[1,0,1],[0,1,1],[1,1,2]] and every scaled entry is its raw value divided by sqrt(2). Select query 2 to inspect the two separate feature products behind each comparison. Choose another batch to inspect its own keys; batches never compare with one another.</p>
    <p>Try Dk=1, load the nonsymmetric example, make two key rows identical by editing X, or set a query to zero with suitable inputs. Negative scores are valid. Changing Dv or WV does not change scores when X, WQ, WK and Dk stay fixed. Scaling controls magnitude; IV-24 adds masks and probability normalization.</p>
  </LessonLab>;
}
