import LessonLab, { type Exercise } from '../../ui/LessonLab';
import PositionView from './PositionView';
import { ropeControls } from './controls';
import { DEFAULT_IV36, deriveIV36 } from './model/iv36';

export default function IV36Lab() {
  return <LessonLab id="IV-36" title="Rotary Position Embeddings (RoPE)" initial={{ ...DEFAULT_IV36 }} controls={ropeControls} derive={deriveIV36}
    projection={(result, step) => <PositionView result={result} lesson="IV-36" selectedStep={step} />}
    exercises={(result): Exercise[] => {
      if (result.status !== 'defined') return [];
      const live = result.steps.find(record => record.id === 'q_rotate_0')!;
      return [
        { id: 'rotary-pairs', prompt: 'Which operation is the standard RoPE mechanism shown here?',
          options: ['Add the same position index to every value-vector feature', 'Rotate each scalar separately without a feature partner', 'Rotate adjacent pairs of query/key features by position-dependent angles'], answer: 2,
          explanation: 'Features (0,1) form one two-coordinate pair; at D=4, features (2,3) form a second. Each pair uses its position times its frequency as an angle in radians. This lesson rotates Q and K, leaving V unrotated in the standard mechanism shown. Rotation changes coordinates while preserving real length; a single unpaired scalar cannot use this two-dimensional rotation rule.' },
        { id: 'relative-sign', prompt: 'For m=1 and n=3, what signed relative position rotates the original K in dot(R_m q,R_n k)=dot(q,R_(n−m) k)?',
          options: ['2, from n−m=3−1', '−2, from reversing the order to m−n', '4, from adding m+n'], answer: 0,
          explanation: 'Move the query rotation across the dot product using its transpose: R_m^T R_n=R_(n−m). Therefore the relative position is 3−1=2. For pair 0 the frequency is 1, so its relative angle is 2 radians. At reset D=4 and base=10000, pair 1 has frequency 1/100 and relative angle 0.02. Reversing m and n changes the sine term\'s sign and generally changes the result.' },
        { id: 'live-rotation', prompt: `Using the current starting inputs, saved q_rotate_0 has product0=${live.outputs.product0} and product1=${live.outputs.product1}. What value and operation produce RotatedQ[0]?`,
          options: [`${live.outputs.product0}: use x×cos(angle) alone and omit the cross term`, `${live.outputs.value0}: subtract saved product1 from product0`, `${live.outputs.product1}: use y×sin(angle) alone and omit x×cos(angle)`], answer: 1,
          explanation: `The rotation's first coordinate subtracts the saved products: (${live.outputs.product0})−(${live.outputs.product1})=${live.outputs.value0}. Those products are x×cos(angle) and y×sin(angle), with x=${live.inputs.x}, y=${live.inputs.y}, angle=${live.outputs.angle}. This question always uses pair 0, first feature RotatedQ[0], independently of the view selector. The second coordinate instead adds the saved x×sin(angle) and y×cos(angle) products.` },
        { id: 'common-position-shift', prompt: 'Hold Q,K,D,base fixed and add the same integer shift to m and n, keeping both positions in 0..8. What does the real dot-product identity predict?',
          options: ['The dot must increase because both position indices increase', 'Both rotated vectors must keep all their coordinates unchanged', 'The real dot stays the same because n−m is unchanged; stored rounding residuals may differ'], answer: 2,
          explanation: 'The common shift cancels: (n+c)−(m+c)=n−m. Hence dot(q,R_((n−m)×frequency) k) is unchanged in real arithmetic, although each separately rotated vector can change. Trigonometric evaluation and binary64 summation may yield slightly different stored residuals. Norm preservation also concerns length, not individual coordinates. This does not predict that greater relative distance always lowers a score.' },
        { id: 'width-counterexample', prompt: 'Hold q0,q1,k0,k1,base,m,n fixed and switch from D=2 to D=4. Which statement is correct?',
          options: ['Pair 0 rotations agree because its frequency is 1 in both widths; D=4 adds a second pair and changes score scaling', 'Pair 0 must change because every frequency changes with D', 'The full scores must agree because the first pair agrees'], answer: 0,
          explanation: 'For pair r=0, exponent=−2×0/D=0 and frequency=base^0=1 for both D=2 and D=4. Matched first-pair inputs therefore use the same rotation operations. D=4 additionally uses q2,q3,k2,k3 and divides its full dot by sqrt(4)=2 rather than sqrt(2); its full score may differ even though pair 0 agrees. Higher-pair frequencies generally depend on D. Inactive coordinates are still validated at D=2, and D=3 is rejected because it leaves an incomplete pair.' },
      ];
    }}>
    <p>Start with D=4, base=10000, query position m=1 and key position n=3. Q=(1,2,0,1) and K=(3,−1,2,0). Edit any coordinate, index or base to create a new calculation. All 12 fields are checked, including the second pair when D=2. Choosing D=3 intentionally shows the incomplete-pair error, with no partial numerical output.</p>
    <p>The reset pair frequencies are 1 and 1/100. Q uses angles 1 and 0.01 radians; K uses 3 and 0.03; the relative route uses 2 and 0.02. For any pair (x,y), multiply to get x×cos(angle), y×sin(angle), x×sin(angle), y×cos(angle). The new first coordinate subtracts the first two products; the new second coordinate adds the last two. The saved rotation records show these four products and two results for every route.</p>
    <p>To understand the relative identity, write q=(a,b), k=(c,d), and delta=(n−m)×frequency for one pair. Expanding the rotation gives (ac+bd)cos(delta)+(bc−ad)sin(delta). At reset, pair 0 has ac+bd=1 and bc−ad=7; pair 1 has ac+bd=0 and bc−ad=2. The full real dot is cos(2)+7sin(2)+2sin(0.02), and the scaled score is that expression divided by 2. This is a symbolic derivation of the reset example, not a serialized observation or a substitute for the actual two dot-product traces.</p>
    <p>Squared norm means the sum of squared feature coordinates. At reset the original Q total is (1²+2²)+(0²+1²)=6, and K's is (3²+(−1)²)+(2²+0²)=14. Rotations preserve those totals in real arithmetic because cosine²+sine²=1 and the cross terms cancel. The tables retain the actual before/after totals and their computed residuals; they do not replace small floating-point errors with exact zero.</p>
    <p>Try n&lt;m to inspect a negative relative angle, or m=n to compare with the original real dot. A common valid shift preserves the real relative dot, while changing individual coordinates. Pair 0 has frequency 1 for either supported width; D=4 adds a second pair and changes the score divisor. RoPE supplies a relative-position structure, not a guarantee that similarity decreases with distance, that every coordinate stays fixed, or that a trained model generalizes to unseen lengths.</p>
  </LessonLab>;
}
