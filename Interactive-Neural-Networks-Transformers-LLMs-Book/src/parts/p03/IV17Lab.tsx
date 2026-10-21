import LessonLab, { type Exercise } from '../../ui/LessonLab';
import GeometryView from './GeometryView';
import { DEFAULT_IV17, deriveIV17 } from './model/iv17';

export default function IV17Lab() {
  return <LessonLab id="IV-17" title="Drag real vectors and compare three scores" initial={{ ...DEFAULT_IV17 }} derive={deriveIV17}
    controls={[{ key: 'a0', label: 'Vector A feature 0' }, { key: 'a1', label: 'Vector A feature 1' }, { key: 'b0', label: 'Vector B feature 0' }, { key: 'b1', label: 'Vector B feature 1' }].map(c => ({ ...c, min: -4, max: 4 }))}
    projection={(result, _step, _state, patchInputs) => <GeometryView result={result} patchInputs={patchInputs} />}
    exercises={(result): Exercise[] => {
      if (result.status !== 'defined') return [];
      const o = result.outputs;
      return [
        { id: 'meaning', prompt: 'What does cosine compare for nonzero vectors?', options: ['Only their lengths', 'Directions after normalizing length', 'Vocabulary IDs as ordinary numbers'], answer: 1, explanation: 'Cosine is the dot product of unit directions. Positive scaling preserves direction and cosine, while raw dot and Euclidean distance can change. A toy direction is not evidence of linguistic meaning.' },
        { id: 'dot', prompt: `For current A=[${o.a0},${o.a1}], B=[${o.b0},${o.b1}], what is their dot product?`, options: [String(o.dot), String(o.dot + 1), String(o.dot - 1)], answer: 0, explanation: `Multiply matching coordinates then add: (${o.a0})*(${o.b0})+(${o.a1})*(${o.b1})=${o.dot}. Distance instead subtracts coordinates and takes a length.` },
        { id: 'distance', prompt: 'Reset to A=[1,0], B=[1,1]. What is their Euclidean distance?', options: ['0', 'sqrt(2)', '1'], answer: 2, explanation: 'A−B=[0,−1], whose length is sqrt(0²+(−1)²)=1. sqrt(2) is the length of B from the origin, a different pair of points.' },
        { id: 'scale', prompt: 'Reset, then change A from [1,0] to [2,0]. Which prediction is correct?', options: ['Dot doubles, cosine stays 1/sqrt(2)', 'Dot and cosine both double', 'Distance must stay 1'], answer: 0, explanation: 'The dot product becomes 2. A’s new length is 2, canceling the positive scaling in cosine. Distance becomes sqrt((2−1)²+(0−1)²)=sqrt(2), so it is sensitive to length too.' },
        { id: 'zero', prompt: 'Set A=[0,0]. How should its cosine with B be reported?', options: ['Zero, because zero is orthogonal to every vector', 'Unavailable, because A has no unit direction', 'One, because A has zero distance from itself'], answer: 1, explanation: 'Normalization would require division by zero. The interface omits cosine and states why; dot and distance remain meaningful. Zero dot by itself does not establish an angle when a vector has zero length.' },
      ];
    }}><p>Try B=[0,1] (orthogonal), B=[−1,0] (opposite), and A=[0,0] (cosine unavailable). Reset restores the original vectors and clears exercise grading.</p></LessonLab>;
}
