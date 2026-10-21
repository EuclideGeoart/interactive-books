import LessonLab, { type Exercise } from '../../ui/LessonLab';
import ComponentsView from './ComponentsView';
import { residualControls } from './controls';
import { DEFAULT_IV30, deriveIV30 } from './model/iv30';

export default function IV30Lab() {
  return <LessonLab id="IV-30" title="Residual Connections and Gradient Paths" initial={{ ...DEFAULT_IV30 }} controls={residualControls} derive={deriveIV30}
    projection={(result, step) => <ComponentsView result={result} lesson="IV-30" selectedStep={step} />}
    exercises={(result): Exercise[] => {
      if (result.status !== 'defined') return [];
      const live = result.steps.find(step => step.id === 'residual_0_0_0')!;
      return [
        { id: 'residual-path', prompt: 'For the actual scalar probe L=sum(g×Y), what does the residual identity path contribute to dX?',
          options: ['residual×g, added to the branch VJP', 'A target minus a prediction', 'A guarantee that the total gradient stays nonzero'], answer: 0,
          explanation: 'The edited g is the fixed upstream derivative dL/dY of a linear probe. Since Skip=residual×X, its derivative contribution is residual×g. The branch contributes sum_e g_e W_de, and the two contributions add. No target, squared loss, training step or stability guarantee is implied.' },
        { id: 'shape-add', prompt: 'Can tensors [1,2,2] with axes [B,T,D] and [1,1,4] with axes [B,T,D] be added by sameShapeAdd?',
          options: ['Yes, because each has four values', 'Yes, by silently broadcasting the token axis', 'No: both the dimension sizes and the named axes must match exactly'], answer: 2,
          explanation: 'The token and feature sizes differ even though the element counts agree. sameShapeAdd rejects this with SHAPE_MISMATCH. It also rejects equal dimensions with different axis names, such as [B,D,T] versus [B,T,D]. Dense finite float64 storage is required for both operands; neither flattening nor broadcasting repairs the mismatch.' },
        { id: 'live-branch', prompt: `Using the current starting inputs, saved residual_0_0_0 has x=${live.inputs.x}, residual=${live.inputs.residual}, branch=${live.inputs.branch}. What is Y[0,0,0]?`,
          options: [String(live.outputs.value + 1), String(live.outputs.value), String(live.outputs.value - 1)], answer: 1,
          explanation: `The saved identity contribution is (${live.inputs.residual})×(${live.inputs.x})=${live.outputs.skip}. Add the actual saved branch value ${live.inputs.branch}: ${live.outputs.skip}+(${live.inputs.branch})=${live.outputs.value}. This is the sameShapeAdd output at [0,0,0], independently of the current view selectors. The earlier branch_0_0_0 record shows both XW products and the bias addition.` },
        { id: 'residual-toggle', prompt: 'Hold X,W,b,g,B,T fixed and toggle only residual. Which quantities must remain unchanged?',
          options: ['Every Y, L and dX value', 'F, dW and db; Y, L and dX may change', 'Only the gradient of the identity path'], answer: 1,
          explanation: 'F=XW+b has no residual switch. Since g is fixed, dW_de=sum_b,t X_btd g_bte and db_e=sum_b,t g_bte also contain no residual. Y gains or loses X, L gains or loses sum(g×X), and dX gains or loses g. Those changes can be zero for particular inputs, so “may change” is essential. Shared-gradient sums are not evidence of forward token mixing.' },
        { id: 'cancellation', prompt: 'Counterexample: choose W=-I (w00=w11=-1,w01=w10=0) and residual=1. What is dX for any finite edited g?',
          options: ['Exactly zero: the branch contributes -g and the identity contributes +g', 'Always g because residuals bypass every other derivative', 'Always 2g because two branches must double the gradient'], answer: 0,
          explanation: 'For W=-I, the branch VJP is -g. With residual=1, the identity VJP is +g, so the two paths cancel. In contrast W=I gives g+g=2g. A residual supplies an additional derivative path, but the learned branch can reinforce or oppose it; it does not guarantee stable gradients. Bias does not affect dX for this affine branch.' },
      ];
    }}>
    <p>Open Input token rows X, Branch weights W, Branch bias b or Upstream derivative g before editing a matrix. B, T and the residual selector stay visible. All 33 named fields are checked, including inactive batches and tokens. A valid edit starts a fresh trace and resets graded answers. The native view selectors below change only which saved coordinates you inspect.</p>
    <p>Reset gives F=(0.5,0),(0,-0.5),(0.5,-0.5), Skip=X, and Y=(1.5,0),(0,0.5),(1.5,0.5). The signed linear probe sums products 1.5,0,0,1,1.5,1 in that order, yielding L=5. This is an illustrative scalar probe, not a training loss or a probability. g=(1,2) at every active row.</p>
    <p>For each reset row, the branch VJP is (0.5,-1), the identity VJP is (1,2), and dX=(1.5,1). Shared dW has rows (2,4),(2,4), and db=(3,6). Turning the identity path off gives L=-1 and dX=(0.5,-1) per token while F,dW,db stay unchanged. No parameter update or training is performed.</p>
  </LessonLab>;
}
