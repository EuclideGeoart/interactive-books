import LessonLab, { type Exercise, type NumericControl } from '../../ui/LessonLab';
import { DEFAULT_IV16, deriveIV16 } from './model/iv16';
import { VOCABULARY } from './model/embedding';

export default function IV16Lab() {
  const controls: NumericControl[] = [
    ...[0, 1, 2].flatMap(r => [0, 1].map(d => ({ key: `e${r}${d}`, label: `E row ${r} (${VOCABULARY[r]}), feature ${d}`, min: -4, max: 4 }))),
    { key: 'B', label: 'Batch size B', min: 1, max: 2, choices: [1, 2].map(value => ({ value, label: String(value) })) },
    { key: 'T', label: 'Positions per sequence T', min: 1, max: 3, choices: [1, 2, 3].map(value => ({ value, label: String(value) })) },
    ...[0, 1].flatMap(b => [0, 1, 2].map(t => ({ key: `i${b}${t}`, label: `ID at batch ${b}, position ${t} (validated even if inactive)`, min: 0, max: 2, choices: VOCABULARY.map((word, value) => ({ value, label: `${value}: ${word}` })) }))),
  ];
  return <LessonLab id="IV-16" title="Select actual embedding rows" initial={{ ...DEFAULT_IV16 }} controls={controls} derive={deriveIV16}
    projection={result => {
      const E = result.tensors.find(t => t.id === 'E')!, X = result.tensors.find(t => t.id === 'X')!, ids = result.tensors.find(t => t.id === 'ids')!;
      return <>
        <div class="table-scroll" tabIndex={0} role="region" aria-label="Vocabulary and embedding parameter values"><table><caption>Fixed illustrative vocabulary and editable E [Vocab=3,D=2]</caption><thead><tr><th>ID</th><th>Vocabulary entry</th><th>Feature 0</th><th>Feature 1</th></tr></thead><tbody>{VOCABULARY.map((word, r) => <tr key={word}><th scope="row">{r}</th><td>{word}</td><td>{String(E.values[r * 2])}</td><td>{String(E.values[r * 2 + 1])}</td></tr>)}</tbody></table></div>
        <div class="table-scroll" tabIndex={0} role="region" aria-label="Selected sequence and retrieved features"><table><caption>Selected sequence: IDs [{ids.shape.join(',')}] → X [{X.shape.join(',')}], feature-last</caption><thead><tr><th>Batch</th><th>Position</th><th>ID / entry</th><th>Retrieved feature 0</th><th>Retrieved feature 1</th></tr></thead><tbody>{ids.values.map((id, n) => <tr key={n}><td>{Math.floor(n / result.outputs.T)}</td><td>{n % result.outputs.T}</td><th scope="row">{String(id)} / {VOCABULARY[Number(id)]}</th><td>{String(X.values[n * 2])}</td><td>{String(X.values[n * 2 + 1])}</td></tr>)}</tbody></table></div>
        <p>Each table cell is read from the same derived tensors as the trace. Output copies do not become additional trainable parameter rows.</p>
      </>;
    }} exercises={(result): Exercise[] => {
      if (result.status !== 'defined') return [];
      const o = result.outputs;
      return [
        { id: 'index', prompt: 'What does ID 2 do in an embedding lookup?', options: ['Multiply every feature by two', 'Select row 2 of E', 'Create two new rows'], answer: 1, explanation: 'IDs are discrete addresses. ID 2 selects the sun row because this illustrative mapping assigns sun to 2; the number is never a feature multiplier.' },
        { id: 'shape', prompt: `The current B=${o.B}, T=${o.T}, D=2. What is the shape of X?`, options: [`[${o.B},${o.T},2]`, `[3,${o.T},${o.B}]`, '[3,2] regardless of B and T'], answer: 0, explanation: 'Every batch member has T positions and every position retrieves two features. The three vocabulary rows determine E, not the batch axis of X.' },
        { id: 'coordinate', prompt: 'Read the current first retrieved feature X[0,0,0]. Which value is it?', options: [String(o.x000 + 1), String(o.x000 - 1), String(o.x000)], answer: 2, explanation: `The trace gather_0_0_0 selects the current i00 row and feature 0, giving ${o.x000}. It copies that cell, rather than multiplying the row by its ID.` },
        { id: 'shared', prompt: 'Reset. Change only E row 2 feature 0 from 1 to 2. What changes in the active sequence?', options: ['Only the first sun occurrence changes', 'Both sun occurrences retrieve [2,1]; oak stays [1,0]', 'All three vocabulary rows change'], answer: 1, explanation: 'The default IDs [2,0,2] use the same row 2 twice. Editing that one parameter row changes both selected positions on recomputation. Distinct output storage does not imply distinct parameters.' },
        { id: 'invalid', prompt: 'A sequence supplies ID 3 to this three-row table. What is the correct response?', options: ['Reject the input', 'Wrap it around to row 0', 'Interpolate between rows 1 and 2'], answer: 0, explanation: 'Legal addresses are integers 0,1,2. ID 3 is outside E. Guessing a replacement silently changes the data and hides the mistake; fractional IDs are invalid for the same indexing reason.' },
      ];
    }}><p>Reset to [sun,oak,sun]. Edit the sun row, then switch B to 2 to expose a second sequence. All six ID controls are validated even when their positions are inactive.</p></LessonLab>;
}
