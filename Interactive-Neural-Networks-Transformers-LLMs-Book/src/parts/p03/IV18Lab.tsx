import LessonLab, { type Exercise, type NumericControl } from '../../ui/LessonLab';
import { DEFAULT_IV18, deriveIV18 } from './model/iv18';
import { VOCABULARY } from './model/embedding';

export default function IV18Lab() {
  const controls: NumericControl[] = [
    ...[0, 1, 2].flatMap(r => [0, 1].map(d => ({ key: `e${r}${d}`, label: `Starting E row ${r} (${VOCABULARY[r]}), feature ${d}`, min: -4, max: 4 }))),
    { key: 'T', label: 'Active position count T', min: 1, max: 3, choices: [1, 2, 3].map(value => ({ value, label: String(value) })) },
    ...[0, 1, 2].flatMap(t => [
      { key: `i${t}`, label: `Position ${t} ID (validated even if inactive)`, min: 0, max: 2, choices: VOCABULARY.map((word, value) => ({ value, label: `${value}: ${word}` })) },
      { key: `y${t}`, label: `Position ${t} binary target (validated even if inactive)`, min: 0, max: 1, choices: [0, 1].map(value => ({ value, label: String(value) })) },
    ]),
    ...[{ key: 'u0', label: 'Starting classifier u0' }, { key: 'u1', label: 'Starting classifier u1' }, { key: 'b', label: 'Starting classifier bias b' }].map(c => ({ ...c, min: -4, max: 4 })),
    { key: 'eta', label: 'Learning rate eta', min: 0, max: 1 },
    { key: 'steps', label: 'Number of simultaneous SGD steps', min: 1, max: 3, choices: [1, 2, 3].map(value => ({ value, label: String(value) })) },
  ];
  return <LessonLab id="IV-18" title="Learn actual lookup rows by scatter-ADD" initial={{ ...DEFAULT_IV18 }} controls={controls} derive={deriveIV18}
    projection={result => {
      const o = result.outputs, initialE = result.tensors.find(t => t.id === 'initialE')!, finalE = result.tensors.find(t => t.id === 'finalE')!, losses = result.tensors.find(t => t.id === 'lossHistory')!;
      return <>
        <p>Initial mean loss: {String(o.initialLoss)}. Final mean loss: {String(o.finalLoss)} after {o.steps} actual simultaneous updates. {o.updatedRows} embedding rows differ from their initial values. All histories start from the controls above; trace navigation does not restart training.</p>
        <div class="table-scroll" tabIndex={0} role="region" aria-label="Initial and final embeddings with initial gradients"><table><caption>Embedding parameters: initial, initial gradient, actual final</caption><thead><tr><th>Vocabulary row</th><th>Feature</th><th>Initial E</th><th>Initial dE</th><th>Final E</th></tr></thead><tbody>{VOCABULARY.flatMap((word, r) => [0, 1].map(d => <tr key={`${r}${d}`}><th scope="row">{r}: {word}</th><td>{d}</td><td>{String(initialE.values[2 * r + d])}</td><td>{String(o[`dE${r}${d}`])}</td><td>{String(finalE.values[2 * r + d])}</td></tr>))}</tbody></table></div>
        <p>Initial classifier gradients dU=[{String(o.dU0)},{String(o.dU1)}], dB={String(o.dB)}. Final classifier row u=[{String(o.finalU0)},{String(o.finalU1)}], bias={String(o.finalB)}.</p>
        <div class="table-scroll" tabIndex={0} role="region" aria-label="Actual mean loss history"><table><caption>Fresh loss at every actual parameter snapshot</caption><thead><tr><th>Snapshot</th><th>Mean BCE from logits</th></tr></thead><tbody>{losses.values.map((v, k) => <tr key={k}><th scope="row">{k === 0 ? 'Initial' : `After update ${k}`}</th><td>{String(v)}</td></tr>)}</tbody></table></div>
        <p>The selected trace shows one calculation within this full history. Initial gradient columns always describe the starting state. Finite updated weights can leave [−4,4]; they stay unclamped in the history.</p>
      </>;
    }} exercises={(result): Exercise[] => {
      if (result.status !== 'defined') return [];
      const o = result.outputs;
      return [
        { id: 'route', prompt: 'What receives a derivative through a lookup?', options: ['The selected embedding parameters, with repeated uses added', 'The integer ID, treated as a real coordinate', 'Every row regardless of the selected IDs'], answer: 0, explanation: 'An ID is a discrete routing choice. The differentiable parameters are the selected row coordinates. Multiple uses of one parameter send contributions to the same gradient cell.' },
        { id: 'live-gradient', prompt: 'Read the initial-gradient column. What is the current initial dE20?', options: [String(o.dE20 + 1), String(o.dE20), String(o.dE20 - 1)], answer: 1, explanation: `The complete initial scatter sum for row 2, feature 0 is ${o.dE20}. Add every active position whose ID is 2, each contributing ((p−y)/T)*u0 from the same old snapshot.` },
        { id: 'update', prompt: 'Reset. With E20=1, dE20=−1/3 and eta=1/4, what is the updated E20?', options: ['11/12', '2/3', '13/12'], answer: 2, explanation: 'SGD subtracts eta times the gradient: 1−(1/4)(−1/3)=1+1/12=13/12. Negative gradient means the descent step increases this coordinate. Dividing again by the two occurrences would give the wrong objective derivative.' },
        { id: 'unseen', prompt: 'Reset. Which prediction follows when only the number of steps changes from 1 to 3?', options: ['River row 1 stays [0,1] because no active ID selects it', 'River must change because the classifier changes', 'Every step starts from the original E so the final result repeats step 1'], answer: 0, explanation: 'Every new forward pass uses updated parameters, but active IDs remain [2,0,2]. No path touches row 1, so its data gradient is exactly zero on each step. This example has no regularization or other update for unseen rows.' },
        { id: 'cancel', prompt: 'Use T=2, both IDs=2, targets 0 and 1, and reset-like parameters giving both logits zero. What happens?', options: ['The last occurrence overwrites the first gradient', 'Opposite contributions cancel for the shared row and classifier', 'The gradient doubles regardless of targets'], answer: 1, explanation: 'Both probabilities are 1/2, so dZ values are +1/4 and −1/4. Both positions have the same h and old u. Their dE, dU and dB contributions cancel before the simultaneous update. The same row and classifier must give both positions the same prediction, so opposite targets cannot both have zero loss. At p=1/2, mean loss is ln2 and the summed gradient is zero: conflicting data, not a scatter-ADD bug. Sequence context comes in the next Part.' },
      ];
    }}><p>Try eta=0 to keep every parameter unchanged, then compare one and three steps. Use the cancellation setup from exercise 5. The classifier is a tiny binary predictor per position, not a language model.</p></LessonLab>;
}
