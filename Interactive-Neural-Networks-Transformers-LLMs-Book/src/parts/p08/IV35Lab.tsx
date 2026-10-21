import LessonLab, { type Exercise } from '../../ui/LessonLab';
import PositionView from './PositionView';
import { positionEmbeddingControls } from './controls';
import { DEFAULT_IV35, deriveIV35 } from './model/iv35';

export default function IV35Lab() {
  return <LessonLab id="IV-35" title="Learned and Sinusoidal Position Embeddings" initial={{ ...DEFAULT_IV35 }} controls={positionEmbeddingControls} derive={deriveIV35}
    projection={(result, step) => <PositionView result={result} lesson="IV-35" selectedStep={step} />}
    exercises={(result): Exercise[] => {
      if (result.status !== 'defined') return [];
      const live = result.steps.find(record => record.id === 'add_0_0')!;
      return [
        { id: 'additive-position', prompt: 'What does an additive position embedding do to X with shape [T,D]=[3,4] in this lab?',
          options: ['Provide a [3,4] position tensor PE and add matching features, keeping Y at [3,4]', 'Append four position features, making Y have shape [3,8]', 'Replace token IDs with position IDs before every addition'], answer: 0,
          explanation: 'Each token already has four numerical features. PE supplies four positional coordinates for that same token row, and Y[t,d]=X[t,d]+PE[t,d]. This is an addition of equal shapes, not concatenation or tokenization. The position index selects or computes PE; it is not itself added as the same scalar to every feature.' },
        { id: 'sinusoidal-frequency', prompt: 'With D=4 and base=10000, what is the sinusoidal frequency for adjacent pair r=1?',
          options: ['1/10000, from using exponent −1', '100, from changing the exponent sign', '1/100, because −2r/D=−1/2'], answer: 2,
          explanation: 'The exponent is −2×1/4=−1/2. Therefore frequency=10000^(−1/2)=1/sqrt(10000)=1/100. Pair r=0 instead has exponent 0 and frequency 1. Multiply the position index by the frequency to get an angle in radians, then put sine in feature 2r and cosine in feature 2r+1. The frequency is not the angle unless the position is 1.' },
        { id: 'live-addition', prompt: `Using the current starting inputs, saved add_0_0 has token=${live.inputs.token} and position-vector coordinate=${live.inputs.position}. What value and operation produce Y[0,0]?`,
          options: [`${live.inputs.token}: keep only the token coordinate and discard PE`, `${live.outputs.value}: add saved token and PE coordinates`, `${live.inputs.position}: replace the token coordinate with PE`], answer: 1,
          explanation: `Add the actual saved coordinates: (${live.inputs.token})+(${live.inputs.position})=${live.outputs.value}. This is Y[token 0,feature 0], whichever coordinate the view selectors currently inspect. The position input in add_0_0 is already a gathered table value or a computed sinusoidal coordinate; it is not p0. Read the earlier lookup_0_0 or sinusoid_0_0 record to see its origin.` },
        { id: 'shared-table-row', prompt: 'Choose learned mode with p0=p2=1. Hold everything else fixed and edit only l10. Which output coordinates can change?',
          options: ['Y[0,0] and Y[2,0], plus Y[1,0] if p1 is also 1; other features stay unchanged', 'Only the first token can change, because a table row can be used only once', 'Every feature of every token must change'], answer: 0,
          explanation: 'l10 is LearnedTable[position 1,feature 0]. Every token whose position index is 1 gathers that same coordinate into PE[t,0], then adds its own X[t,0]. Other position rows and features are independent. If p1 is also 1, token 1 uses the edited coordinate too. Parameter sharing is a lookup rule; this lab performs no gradient update or training.' },
        { id: 'learned-boundary', prompt: 'Set p0=4 with all other fields valid. How do the two schemes handle that position?',
          options: ['Both silently wrap index 4 to learned row 0', 'Both are unavailable because every position scheme has four rows', 'Learned mode is unavailable; sinusoidal mode is defined, without proving model generalization'], answer: 2,
          explanation: 'The learned table has exactly four rows indexed 0..3. It reports UNSUPPORTED_SIZE at index 4 instead of wrapping, clamping or fabricating a row. The sinusoidal formula accepts integer positions 0..8 in this bounded lab, including 4. A formula being defined outside a training range does not show that a trained model would work well there. All stored fields, including the inactive table, must still be valid.' },
      ];
    }}>
    <p>Start with sinusoidal mode, base=10000 and position indices 0,1,2. The token rows are (1,0,0,0),(0,1,0,0),(0,0,1,0). Edit an index to change a position vector; edit an X coordinate to change the token content. The four-row learned table remains editable in its own group and is validated even while inactive. All 33 named inputs are checked before the selected scheme's position limits.</p>
    <p>At reset, the two frequencies are 1 and 1/100. Thus PE0=(0,1,0,1), PE1=(sin(1),cos(1),sin(0.01),cos(0.01)), and PE2=(sin(2),cos(2),sin(0.02),cos(0.02)). The output rows are Y0=(1,1,0,1), Y1=(sin(1),1+cos(1),sin(0.01),cos(0.01)), and Y2=(sin(2),cos(2),1+sin(0.02),cos(0.02)). These are real formulas for the reset example, with angles in radians. Each actual sine/cosine pair and every addition is saved separately in the live trace.</p>
    <p>Switch to learned mode at indices 0,1,2. The reset table rows are (0,0,0,0),(1,0,0,0),(0,1,0,0),(0,0,1,0). Gathering rows 0,1,2 gives output rows (1,0,0,0),(1,1,0,0),(0,1,1,0). You can change any table coordinate directly; the word learned means these coordinates could be parameters of a trained model, while this lab keeps training separate.</p>
    <p>Try p0=4 in both modes and observe the explicit learned-table boundary. Try base=1 in sinusoidal mode and observe that both pairs use the same frequency. Finite position vectors do not guarantee unique codes for all possible positions, and a defined formula does not establish useful long-context behavior. The next lesson keeps the query/key vector width fixed while rotating feature pairs instead of adding a position vector.</p>
  </LessonLab>;
}
