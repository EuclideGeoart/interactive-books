import type { Exercise } from '../../ui/LessonLab';
import type { DefinedTextResult } from '../p09/model/text';
import TextLessonLab from '../p09/TextLessonLab';
import { DEFAULT_IV43, deriveIV43 } from './model/iv43';
import { tinyControls } from './tinyControls';
import TinyLanguageView from './TinyLanguageView';

export function exercisesIV43(result: DefinedTextResult): Exercise[] {
  const T = result.outputs.contextLength, V = result.outputs.classCount;
  const loss = result.steps.find(step => step.id === 'loss_0')!;
  const single = T === 1;
  return [
    { id: 'causal-target-separation', prompt: 'When predicting the next piece at position t, what may enter this causal decoder before its logits are computed?',
      options: ['The later target ID, so attention can put its answer in the logits', 'Observed input IDs at positions 0 through t; the next target selects a loss only afterward', 'The predicted argmax ID instead of the observed input, because this is teacher forcing'], answer: 1,
      explanation: 'Causal attention allows keys j<=t. The later target is not an input to the forward kernel; it selects an already computed class logit/probability afterward. Teacher forcing feeds the observed sequence, not a generated argmax. Each normalization, FFN and readout is token-local. The first encoded piece is given and the final EOS continuation is scored.' },
    { id: 'full-model-compact-shapes', prompt: `The current record has T=${T} observed positions and V=${V} active classes. Which raw parameter shapes and active logit shape are correct?`,
      options: [`E[513,2], U[2,513] and logits[${T},513], because EOS has public ID512`, `E[2,2], U[2,3] and logits[${T},3], because learned pieces and EOS cannot have embeddings`, `E[5,2], U[2,5], Bias[5] and logits[${T},${V}]; only the first V readout columns are active`], answer: 2,
      explanation: `The full compact row map is a,b,EOS,ab,abab, with public IDs97,98,512,256,257. E has five two-feature rows, and raw U/Bias keep all five columns. Current V=${V} selects the active prefix without allocating by the highest public ID. Inactive parameters still validate. The wrapper never observes its last EOS as an input, but the reusable numeric kernel permits an observed EOS embedding.` },
    { id: 'live-factored-objective', prompt: single
        ? `This record has one target. loss_0 stores gap=${loss.outputs.gap}, logS=${loss.inputs.logS}, nll=${loss.outputs.nll}. Which mean objective and rule are correct?`
        : `loss_0 stores gap=${loss.outputs.gap}, logS=${loss.inputs.logS}, nll=${loss.outputs.nll}. The record has ${T} targets. Which reduction is correct?`,
      options: single ? [
        'Take minus the logarithm of a rounded printed probability, then add an epsilon to make the answer safe',
        `meanNLL=${result.outputs.meanNLL}, perplexity=${result.outputs.perplexity}: add the saved gap and logS, divide the one-target loss sum by1, then exponentiate`,
        'Exclude the final EOS, leaving meanNLL=0 and perplexity=1',
      ] : [
        'Average the class probabilities first, then take minus the logarithm of that average',
        `lossSum=${result.outputs.lossSum}, meanNLL=${result.outputs.meanNLL}, perplexity=${result.outputs.perplexity}: sum the factored target NLLs, divide by${T}, then exponentiate`,
        'Divide by the vocabulary size instead of the number of scored targets',
      ], answer: 1,
      explanation: single
        ? `The saved NLL is gap+logS=${loss.outputs.nll}. With one observed continuation the loss sum and mean are that same NLL; perplexity is exp(mean). EOS is a real scored target. The calculation never uses a rounded probability, clipping or an invented epsilon. The first encoded piece is given, so no probability is invented for it.`
        : `Each target contributes (max-targetLogit)+logS. Sum all ${T} saved NLLs in position order and divide by ${T}, including the final EOS target. The resulting mean is ${result.outputs.meanNLL} nats and perplexity is ${result.outputs.perplexity}. Averaging probabilities or dividing by V changes the objective. These are stored binary64 results, not exact transcendental values.` },
    { id: 'unused-eos-embedding', prompt: 'Keep this text, merges, U and biases fixed. Change only the two valid EOS embedding entries e20/e21. What must remain unchanged in this chapter objective?',
      options: ['Every decoder feature, class distribution, loss and readout derivative; the raw embedding metadata still changes', 'Nothing: the final EOS target must feed its embedding backward into all earlier predictions', 'The entire saved record, including the raw E tensor, must be identical'], answer: 0,
      explanation: 'The text wrapper appends EOS once at the end, then removes that last entry from observed inputIDs. EOS is scored through its U column and bias, not through an EOS input gather. Editing its unused E row therefore leaves dependent numerical outputs unchanged while its raw parameter tensor and setup operands change. Invalid unused entries still fault. A separate numeric forward call that actually observes EOS can depend on that E row.' },
    { id: 'tokenizer-transfer-limit', prompt: 'Reset the parameters, set text=ab and merges=1. Both layer norms and the attention/FFN branches become zero, but Y=(.5,.5), logits=(.5,.5,0,0), and exact-real perplexity=2exp(.5)+2. What does comparison with merges=0 establish?',
      options: ['The smaller numerical perplexity proves the Transformer learned better language', 'Zero normalized branches imply Y=0, because residual connections erase embeddings', 'The computation scores a different continuation given a different first piece; perplexities across these tokenizations do not directly measure better learning'], answer: 2,
      explanation: 'The learned ab piece gathers E row3=(.5,.5). Centering makes its normalized pair zero, but the residual paths retain the original constant embedding. The sole target is EOS, with partition 2exp(.5)+2. With no merge the model instead conditions on a and scores b then EOS. Prediction units, active vocabulary and conditioning event all change. Parameters remain hand-set and untrained; no optimizer update or full-block gradient is performed.' },
  ];
}

export default function IV43Lab() {
  return <TextLessonLab id="IV-43" title="End-to-End Tiny Language-Model Objective" initial={{ ...DEFAULT_IV43 }} controls={tinyControls} derive={deriveIV43} exercises={exercisesIV43}
    byteBound={6}
    intro={<p>Type a short sequence of a and b to follow real BPE pieces through an embedding, a causal decoder block, class probabilities and a shifted next-token objective. These are hand-set, untrained parameters. The input bound is six UTF-8 bytes and the encoded observed context must fit one to three positions; empty text has no conditional target and is UNAVAILABLE.</p>}
    textHelp="Use only raw a/b letters, at most six UTF-8 bytes. Empty text is UNAVAILABLE because there is no observed first piece. Actual BPE input context must contain one to three positions; merges can compress some strings. Nothing is trimmed, normalized or cropped. This hand-set network is untrained."
    projection={(result, step) => <TinyLanguageView result={result} selectedStep={step} />}>
    <p>Try text ab with merges0, then merges1: the observed first piece changes from a to ab. Try ababab with merges1 to inspect three positions, or merges2 to inspect two. The same six letters exceed context capacity with merges0; bbbbbb still exceeds it with merges2 because the fixed corpus learned no bb merge.</p>
    <p>All 25 real parameters remain editable and validated, including unused EOS/inactive rows. The full model map includes EOS as an ordinary possible numeric input; this chapter wrapper uses it only as its final target. Readout derivatives hold the decoder features fixed. They do not differentiate the embeddings or block and do not perform training.</p>
  </TextLessonLab>;
}
