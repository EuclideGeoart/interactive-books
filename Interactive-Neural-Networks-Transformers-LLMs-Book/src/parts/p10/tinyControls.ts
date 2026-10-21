import type { NumericControl } from '../../ui/LessonLab';
import { TINY_NUMERIC_DEFAULTS } from './model/tiny';

const names = ['a', 'b', 'EOS', 'ab', 'abab'];
export const tinyControls: NumericControl[] = [
  { key: 'merges', label: 'Learned BPE merges from fixed corpus abab', min: 0, max: 2, step: 1, choices: [
    { value: 0, label: '0 — byte pieces; 3 active model classes' },
    { value: 1, label: '1 — add ab (ID256); 4 active model classes' },
    { value: 2, label: '2 — add abab (ID257); 5 active model classes' },
  ] },
  ...Object.keys(TINY_NUMERIC_DEFAULTS).filter(key => key !== 'merges').map(key => ({
    key,
    label: key[0] === 'e' ? `E[${key[1]},${key[2]}] — ${names[Number(key[1])]} embedding` : key[0] === 'u' ? `U[${key[1]},${key[2]}] — feature ${key[1]} to ${names[Number(key[2])]}` : `Bias[${key[1]}] — ${names[Number(key[1])]}`,
    min: key[0] === 'b' ? -4 : -2, max: key[0] === 'b' ? 4 : 2,
    group: key[0] === 'e' ? 'Full embedding E [5,2]' : key[0] === 'u' ? 'Full readout U [2,5]' : 'Full readout biases [5]',
  })),
];
