import LessonLab, { type Exercise } from '../../ui/LessonLab';
import { ffnControls } from './b_controls';
import FfnView from './FfnView';
import { DEFAULT_IV32, deriveIV32 } from './model/iv32';

export default function IV32Lab() {
  return <LessonLab id="IV-32" title="Position-Wise Feed-Forward Networks" initial={{ ...DEFAULT_IV32 }} controls={ffnControls} derive={deriveIV32}
    projection={(result, step) => <FfnView result={result} lesson="IV-32" selectedStep={step} />}
    exercises={(result): Exercise[] => {
      if (result.status !== 'defined') return [];
      const live = result.steps.find(step => step.id === 'ffn_output_0_0_0')!;
      return [
        { id: 'token-wise', prompt: 'What does position-wise mean in this feed-forward network (FFN)?',
          options: ['Each token receives its own unrelated weight matrices', 'Each token is transformed separately using the same W1,b1,W2,b2', 'All token vectors are averaged before the hidden layer'], answer: 1,
          explanation: 'For each batch b and token t, the two input features enter W1 and b1, then ReLU, then W2 and b2. The same 17 scalar parameters are reused for every row. No other token appears in this row’s calculation. A shared parameter edit can affect multiple rows; sharing parameters does not mix those rows during the forward calculation.' },
        { id: 'ffn-shapes', prompt: 'X has shape [B,T,2]. W1 is [2,3] and W2 is [3,2]. What are the hidden and final shapes?',
          options: ['Hidden [B,3,T], final [B,2,T], because multiplication must swap tokens and features', 'Hidden [B,T,2], final [B,T,3], because W2 expands the features', 'Hidden [B,T,3], final [B,T,2]; the feature axes match at each multiplication'], answer: 2,
          explanation: 'The first multiplication contracts X’s last width 2 with W1’s first width 2, leaving 3 hidden features for each original batch/token. The three-entry b1 is shared over rows and added explicitly. ReLU keeps that shape. Multiplication by W2 contracts the hidden width 3 and leaves output width 2, with b2 added last. M=3 counts hidden features; it is unrelated to attention head count H.' },
        { id: 'live-ffn', prompt: `Use the current starting inputs and saved ffn_output_0_0_0. Its three products are ${live.outputs.product0}, ${live.outputs.product1}, ${live.outputs.product2}; running sums are ${live.outputs.running0}, ${live.outputs.running1}, ${live.outputs.running2}; bias=${live.inputs.bias}. What is F[0,0,0]?`,
          options: [`${live.outputs.value}: the last running sum plus the saved output bias`, 'Use only the largest hidden activation, ignoring W2 and b2', 'Apply softmax across token rows instead of the second affine layer'], answer: 0,
          explanation: `The actual saved computation multiplies h0=${live.inputs.h0} by w0=${live.inputs.w0}, then adds that product to zero, giving ${live.outputs.running0}. It multiplies h1=${live.inputs.h1} by w1=${live.inputs.w1} and immediately accumulates to ${live.outputs.running1}; then h2=${live.inputs.h2} times w2=${live.inputs.w2} gives the final prebias sum ${live.outputs.sum}. Adding b2[0]=${live.inputs.bias} gives ${live.outputs.value}. This question always uses batch 0, token 0, output 0, independently of the view selectors. There is no hidden average or output softmax.` },
        { id: 'token-edit', prompt: 'With T≥2, hold every shared parameter and every other input fixed. Edit only x010 (batch 0, token 1, feature 0). What can happen?',
          options: ['Every token must change because the weights are shared', 'W1 changes automatically to compensate for the edited input', 'Only the FFN output row for batch 0, token 1 can change; F[0,0,:] stays fixed'], answer: 2,
          explanation: 'The token-1 affine operations read x010 and x011; token 0 reads x000 and x001. No sum over tokens appears in either affine layer, and ReLU acts on one coordinate at a time. Therefore other rows remain unchanged. Even the edited token’s output may stay unchanged when the altered hidden contribution is inactive or later given zero weight. Input edits do not train or update any parameter.' },
        { id: 'equal-outputs', prompt: 'Set every W2 entry and both b2 entries to zero. What does equality of outputs tell you about different input token rows?',
          options: ['Equal FFN outputs prove that the input rows were equal', 'Every output is zero even for distinct inputs, so output equality does not prove input equality', 'ReLU must recover the original inputs because all outputs are equal'], answer: 1,
          explanation: 'Every hidden activation is multiplied by zero in the second layer, and the output bias is also zero, so all F rows are exactly zero regardless of their inputs or first-layer activations. If b2 were nonzero, those rows would instead equal the shared b2. ReLU can also discard distinctions by mapping different nonpositive preactivations to zero. A shared nonlinear map need not be one-to-one.' },
      ];
    }}>
    <p>Open Input token rows X or one of the FFN weight/bias groups to edit it. B and T remain visible; D=2 and M=3 are fixed. All 31 stored fields are validated, including inactive token rows. The native selectors inspect saved token paths without changing the calculation.</p>
    <p>At reset the input rows are (3,1),(2,2),(-1,1). W1 maps them to preactivations (3,1,2),(2,2,0),(-1,1,-2). ReLU produces (3,1,2),(2,2,0),(0,1,0). W2 and b2 then give F=(2,0),(1,-1),(0,-0.5). These exact arithmetic values describe the reset example; the tables display the current saved values after edits.</p>
    <p>For the first row, output 0 has products 1.5,0,0.5 and running sums 1.5,1.5,2, followed by bias 0. Output 1 has products 0,-0.5,0.5 and running sums 0,-0.5,0, followed by bias 0. The saved tables expose the same sequence for your current inputs. There is no residual addition, training, dropout or output probability distribution inside this FFN.</p>
  </LessonLab>;
}
