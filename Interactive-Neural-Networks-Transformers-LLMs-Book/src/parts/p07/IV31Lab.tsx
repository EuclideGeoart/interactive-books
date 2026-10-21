import LessonLab, { type Exercise } from '../../ui/LessonLab';
import ComponentsView from './ComponentsView';
import { normControls } from './controls';
import { DEFAULT_IV31, deriveIV31 } from './model/iv31';

export default function IV31Lab() {
  return <LessonLab id="IV-31" title="Layer Normalization and RMS Normalization" initial={{ ...DEFAULT_IV31 }} controls={normControls} derive={deriveIV31}
    projection={(result, step) => <ComponentsView result={result} lesson="IV-31" selectedStep={step} />}
    exercises={(result): Exercise[] => {
      if (result.status !== 'defined') return [];
      const live = result.steps.find(step => step.id === 'ln_0_0_feature_0')!;
      return [
        { id: 'feature-axis', prompt: 'For X[B,T,2], which values contribute to the statistics for batch b, token t?',
          options: ['All tokens in that batch', 'Only X[b,t,0] and X[b,t,1]', 'Every value in all active batches'], answer: 1,
          explanation: 'Both variants normalize the two features of one token at a time. B and T identify independent rows and never enter a token’s mean, population variance or mean square. Gamma and beta are shared per-feature parameters; this sharing does not mix the row statistics.' },
        { id: 'population-variance', prompt: 'For the specific row (3,1), what is the population variance used by this LayerNorm before epsilon is added?',
          options: ['2, by dividing squared deviations by D-1', '0, because centered features sum to zero', '1: mean=2, squared deviations=(1,1), then divide their sum by D=2'], answer: 2,
          explanation: 'Mean=(3+1)/2=2. Centering gives (1,-1); squaring gives (1,1). Population variance is (1+1)/2=1. The equivalent two-feature identity is (3-1)²/4=1. Dividing by D-1 would compute sample variance, which this kernel does not use. Epsilon is added later, inside sqrt(variance+epsilon).' },
        { id: 'live-ln', prompt: `Using the current starting inputs, saved ln_0_0_feature_0 has source=${live.inputs.source}, denominator=${live.inputs.denominator}, gamma=${live.inputs.gamma}, beta=${live.inputs.beta}. What is LN[0,0,0]?`,
          options: [String(live.outputs.value), String(live.outputs.value + 1), String(live.outputs.value - 1)], answer: 0,
          explanation: `The actual saved centered source divided by its denominator gives ${live.outputs.normalized}. Multiplying by gamma=${live.inputs.gamma} gives ${live.outputs.scaled}; adding beta=${live.inputs.beta} gives ${live.outputs.value}. The selected output is always [0,0,0] for this question, independently of view selectors. See ln_0_0_statistics for the actual mean, deviations, squares and population variance that produced this denominator.` },
        { id: 'beta-edit', prompt: 'Hold X,gamma,epsilon,B,T fixed and edit only beta0. What changes?',
          options: ['Both variants add beta0 to every feature', 'RMS recomputes a new mean and subtracts beta0', 'Only feature 0 of LN changes; all RMS outputs and all statistics remain unchanged'], answer: 2,
          explanation: 'LN_d=gamma_d×centered_d/sqrt(variance+epsilon)+beta_d. Here RMS_d=gamma_d×X_d/sqrt(meanSquare+epsilon), the standard scale-only form with no beta. The complete kernel boundary validates both beta entries even for RMS, but RMS never uses them. A beta0 edit affects LN feature 0 in each active row and cannot alter feature 1 or either variant’s statistics.' },
        { id: 'constant-row', prompt: 'Counterexample: for row (2,2), gamma=(1,1), beta=(0,0), epsilon=3, which outputs are correct?',
          options: ['Both variants give (0,0) because both subtract the mean', 'LN=(0,0), while RMS=(2/sqrt(7),2/sqrt(7))', 'LN and RMS both give (1,1) because normalization always makes unit variance'], answer: 1,
          explanation: 'LN mean=2, centered=(0,0), population variance=0 and denominator=sqrt(3), so LN=(0,0), or beta for a general offset. RMS does not center: meanSquare=(4+4)/2=4 and denominator=sqrt(4+3)=sqrt(7), leaving two nonzero features. Even preaffine LN variance is variance/(variance+epsilon), generally below 1, and gamma/beta may change output statistics further. Positive epsilon breaks exact positive scale invariance.' },
      ];
    }}>
    <p>Open Input token rows X, Feature scales gamma or LayerNorm offsets beta before editing their entries. B, T and epsilon remain visible. Both variants always recompute from the same starting inputs; native view selectors inspect saved rows without changing them. All 19 fields are validated, including inactive X and beta even though scale-only RMS never applies beta.</p>
    <p>Reset uses rows (3,1),(2,2),(-1,1), gamma=(1,1), beta=(0,0), epsilon=3. LN means are 2,2,0; population variances are 1,0,1; denominators are 2,sqrt(3),2; outputs are (0.5,-0.5),(0,0),(-0.5,0.5). Mean and variance use only the two features of each row, with no token or batch mixing.</p>
    <p>RMS mean squares are 5,4,1, with denominators sqrt(8),sqrt(7),2. Outputs are (3/sqrt(8),1/sqrt(8)),(2/sqrt(7),2/sqrt(7)),(-0.5,0.5). These symbolic forms describe the exact real formulas; the tables display actual stored binary64 values. RMS has neither mean subtraction nor beta addition. Epsilon=3 is deliberately hand-friendly, not a recommended production hyperparameter; smaller positive values down to 1e-8 are editable.</p>
  </LessonLab>;
}
