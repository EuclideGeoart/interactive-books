import LessonLab, { type Exercise, type NumericControl } from '../../ui/LessonLab';
import DiagnosticPlot from './DiagnosticPlot';
import { DEFAULT_IV11, deriveIV11 } from './model/iv11';

const controls: NumericControl[] = [
  { key: 'theta', label: 'Parameter theta', min: -10, max: 10 },
  { key: 'y', label: 'Target y', min: -10, max: 10 },
  { key: 'mode', label: 'Loss mode', min: 0, max: 1, choices: [{ value: 0, label: 'Smooth quartic: prediction theta squared' }, { value: 1, label: 'ReLU: prediction max(0, theta)' }] },
  { key: 'epsilon', label: 'Perturbation epsilon (h)', min: 1e-16, max: 1 },
];

export default function IV11Lab() {
  return <LessonLab id="IV-11" title="Compare an analytical gradient with actual perturbed losses" initial={{ ...DEFAULT_IV11 }} controls={controls} derive={deriveIV11}
    projection={result => <DiagnosticPlot result={result} />}
    exercises={(result): Exercise[] => {
      if (result.status !== 'defined') return [];
      const o = result.outputs;
      return [
        { id: 'independent', prompt: 'What does a central finite difference compare?', options: ['Two independently recomputed losses at theta+h and theta−h', 'Two copies of the analytical gradient', 'The loss before and after a training update'], answer: 0, explanation: 'Central differences estimate a local loss slope from fresh forward evaluations. The analytical rule comes from differentiation. Agreement between independent calculations can reveal mistakes, but does not certify every input.' },
        { id: 'plus-loss', prompt: `At the displayed selected h=${o.selectedH}, what is the freshly computed plus loss?`, options: [String(o.selectedLossPlus + 1), String(o.selectedLossPlus), String(o.selectedLossPlus + 2)], answer: 1, explanation: `Evaluate the declared prediction at theta+h=${o.selectedThetaPlus}, subtract y and square that error, then divide by two: L_plus=${o.selectedLossPlus}. Do not reuse the baseline loss or clamp the perturbed parameter.` },
        { id: 'analytic', prompt: 'What value does the analytical backward rule produce for the current starting inputs?', options: [String(o.analyticGradient + 1), String(o.analyticGradient - 1), String(o.analyticGradient)], answer: 2, explanation: `The rule gives ${o.analyticGradient}: 2*theta*(theta²-y) for the quartic; (ReLU(theta)-y) times the selected ReLU slope for the other mode. At theta=0 the chosen activation slope 0 is a convention, while the smooth-comparison diagnostic separately marks the boundary.` },
        { id: 'smaller-h', prompt: 'If you keep making h smaller, must the computed absolute residual decrease?', options: ['Yes: every smaller h is a more accurate binary64 check', 'No: subtracting nearly equal losses and lost perturbations can spoil the estimate', 'Yes, because the loss becomes zero'], answer: 1, explanation: 'For the quartic the exact truncation term shrinks like h², but finite-precision subtraction has its own error. If theta+h or theta−h equals theta in storage, the row is unresolved and its estimate/residual is omitted. An ideal U shape is not assumed.' },
        { id: 'kink', prompt: 'Set ReLU mode, theta=0, y=1. What does the checker do?', options: ['Accept central near −1/2 as the unique derivative', 'Accept the selected backward value 0 because the software chose it', 'Label the activation boundary and omit an accepted residual comparison'], answer: 2, explanation: 'Left and right derivatives are 0 and −1. Central tends to −1/2, which does not resolve their disagreement. For y=0 the composed loss is differentiable at zero, but this deliberately conservative diagnostic still flags the underlying ReLU boundary.' },
      ];
    }}><p>The default h=1/8 reproduces the hand calculation exactly. Edit h to select its actual sweep row, or choose ReLU with theta=0,y=1 to inspect a boundary. Seek through the saved perturbations; Reset example restores the complete smooth example. There is no pass/fail threshold.</p></LessonLab>;
}
