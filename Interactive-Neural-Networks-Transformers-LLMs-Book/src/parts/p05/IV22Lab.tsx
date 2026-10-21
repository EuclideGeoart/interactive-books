import LessonLab, { type Exercise } from '../../ui/LessonLab';
import AttentionView from './AttentionView';
import { projectionControls } from './controls';
import { DEFAULT_IV22, deriveIV22 } from './model/iv22';

export default function IV22Lab() {
  return <LessonLab id="IV-22" title="Compute separate query, key and value projections" initial={{ ...DEFAULT_IV22 }} controls={projectionControls} derive={deriveIV22}
    projection={(result, step, _state, patchInputs) => <AttentionView result={result} lesson="IV-22" selectedStep={step} patchInputs={patchInputs} />}
    exercises={(result): Exercise[] => {
      if (result.status !== 'defined') return [];
      const o = result.outputs, coordinate = result.steps.find(step => step.id === 'project_Q_0_0_0')!;
      return [
        { id: 'roles', prompt: 'What are Q, K and V in this lab?', options: ['Three probabilities learned by the controls', 'Three linear projections of the same input rows, using separate weight matrices', 'Three copies that must always equal X'], answer: 1, explanation: 'A projection is a weighted recombination of input features. Q uses WQ, K uses WK and V uses WV. They equal X at the two-feature identity default, but the nonsymmetric example gives different outputs. The weights are hand-set; editing them is not training.' },
        { id: 'shapes', prompt: 'For the current controls, which shapes are correct?', options: [`Q [B,T,Dk]=[${o.B},${o.T},${o.Dk}], V [B,T,Dv]=[${o.B},${o.T},${o.Dv}]`, 'Q always has shape [T,T], with no batch axis', 'Q, K and V must always have exactly two output features'], answer: 0, explanation: `The actual tensors have B=${o.B} independent batches and T=${o.T} token rows each. Query/key rows have Dk=${o.Dk} features; value rows have Dv=${o.Dv}. D=2 counts input features and stays fixed. Taking one output column still keeps both input-feature rows of the weight matrix.` },
        { id: 'live-coordinate', prompt: `Use the current operands: what is Q[0,0,0] = (${coordinate.inputs.x0} × ${coordinate.inputs.w0}) + (${coordinate.inputs.x1} × ${coordinate.inputs.w1})?`, options: [String(o.q000 + 1), String(o.q000 - 1), String(o.q000)], answer: 2, explanation: `The two products are ${coordinate.outputs.product0} and ${coordinate.outputs.product1}; their sum is ${coordinate.outputs.value}. The first index selects batch 0, the second token 0, and the last output feature 0. The table, alias q000 and trace all expose that same stored result.` },
        { id: 'separate-weights', prompt: 'Change only WV while holding X, WQ, WK and all dimensions fixed. Which projected tensor can change?', options: ['Only Q', 'Only V', 'All three must change'], answer: 1, explanation: 'V=XWV depends on WV; Q=XWQ and K=XWK do not. A particular edit can still leave V unchanged, for example if the edited weight multiplies a zero input, but it cannot change Q or K. This separation later lets value content differ from the features used for query-key comparisons.' },
        { id: 'transpose', prompt: 'Transfer to row x=[1,0] and nonsymmetric WQ=[[1,2],[0,1]]. What is the query row xWQ?', options: ['[1,0]', '[3,1]', '[1,2]'], answer: 2, explanation: 'Output 0 is 1×1+0×0=1; output 1 is 1×2+0×1=2. Using WQ times the column [1,0]ᵀ would give [1,0]ᵀ, a different convention. To represent this same map with column vectors, transpose the weights: q_column=WQᵀx_column. Identity weights hide that distinction, so use the nonsymmetric example button to inspect it.' },
      ];
    }}>
    <p>Start with identity weights: Q=K=V=X when both output widths are two. Load the nonsymmetric example to obtain Q=[[1,2],[0,1],[1,3]], K=[[0,1],[1,0],[1,1]], V=[[1,−1],[2,0],[3,−1]]. Follow both products in each output coordinate, not just the final matrix.</p>
    <p>Try B=2 and switch the batch inspector. Then try T=1, Dk=1 or Dv=1: inactive stored coordinates remain validated, while active shapes and calculations shrink. All weights are editable, but no optimization step occurs. IV-23 uses Q and K to compute scores; V is reserved for later value mixing.</p>
  </LessonLab>;
}
