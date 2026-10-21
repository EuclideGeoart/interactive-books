import type { NumericControl } from '../../ui/LessonLab';
import { tinyControls } from '../p10/tinyControls';
import { choiceControls } from './a_controls';

const filterControls: NumericControl[] = [
  { key: 'temperature', label: 'Temperature τ — divide logits before filtering', min: .25, max: 4 },
  { key: 'topK', label: 'Top-k retained rank count (integer; must not exceed active V)', min: 1, max: 5, step: 1 },
  { key: 'topP', label: 'Nucleus threshold p (strictly positive; p=1 retains every top-k entry)', min: Number.MIN_VALUE, max: 1 },
  { key: 'seed', label: 'Initial unsigned 32-bit LCG seed (integer)', min: 0, max: 4294967295, step: 1 },
];
export const samplingControls: NumericControl[] = [...choiceControls, ...filterControls];
export const generationControls: NumericControl[] = [...tinyControls,
  { key: 'strategy', label: 'Next-token decision strategy', min: 0, max: 1, step: 1, choices: [
    { value: 0, label: 'Greedy — computed unscaled logits; zero RNG draws' },
    { value: 1, label: 'Sampling — temperature, top-k, top-p; one LCG draw per emission' },
  ] },
  ...filterControls,
  { key: 'maxNew', label: 'Maximum new emitted IDs (integer; EOS and context can stop earlier)', min: 1, max: 2, step: 1 },
];
