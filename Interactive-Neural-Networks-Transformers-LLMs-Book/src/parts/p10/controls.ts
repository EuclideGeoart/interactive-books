import type { NumericControl } from '../../ui/LessonLab';
import { PARAMETER_DEFAULTS } from './model/language';

const contentChoices = [{ value: 97, label: 'a — public ID 97' }, { value: 98, label: 'b — public ID 98' }];
const classChoices = [...contentChoices, { value: 512, label: 'EOS — public ID 512' }];
const slotChoices = [...classChoices, { value: 768, label: 'PAD — storage sentinel 768' }];
const maskChoices = [{ value: 0, label: '0 — exclude from sum and count' }, { value: 1, label: '1 — include this target' }];
export const parameterControls: NumericControl[] = Object.keys(PARAMETER_DEFAULTS).map(key => ({
  key,
  label: key[0] === 'e' ? `E[${key[1]},${key[2]}] — ${key[1] === '0' ? 'a' : 'b'} content embedding` : key[0] === 'u' ? `U[${key[1]},${key[2]}] — feature to class weight` : `Bias[${key[1]}] — compact class ${key[1]}`,
  min: key[0] === 'b' ? -4 : -2, max: key[0] === 'b' ? 4 : 2,
  group: key[0] === 'e' ? 'Content embedding E [2,2]' : key[0] === 'u' ? 'Output weights U [2,3]' : 'Output biases [3]',
}));
export const iv40Controls: NumericControl[] = [
  { key: 'T', label: 'Observed context length T', min: 1, max: 3, step: 1, choices: [{ value: 1, label: '1 — no observed transition' }, { value: 2, label: '2 — one observed transition' }, { value: 3, label: '3 — two observed transitions' }] },
  ...[0, 1, 2].map(t => ({ key: `x${t}`, label: `Observed token x${t} (validated even when inactive)`, min: 97, max: 98, choices: contentChoices })),
  ...parameterControls,
];
export const iv41Controls: NumericControl[] = [
  ...[0, 1, 2, 3].map(t => ({ key: `s${t}`, label: `Physical slot s${t}`, min: 97, max: 768, choices: slotChoices })),
  ...[0, 1, 2].map(t => ({ key: `m${t}`, label: `Requested target mask m${t} (row ${t})`, min: 0, max: 1, choices: maskChoices })),
  ...parameterControls,
];
export const iv42Controls: NumericControl[] = [
  ...[0, 1, 2].flatMap(t => [0, 1, 2].map(c => ({ key: `z${t}${c}`, label: `Logit z[${t},${c}] — ${['a', 'b', 'EOS'][c]}`, min: -40, max: 40, group: `Direct logits row ${t}` }))),
  ...[0, 1, 2].map(t => ({ key: `y${t}`, label: `Observed target y${t}`, min: 97, max: 512, choices: classChoices })),
  ...[0, 1, 2].map(t => ({ key: `m${t}`, label: `Requested target mask m${t} (row ${t})`, min: 0, max: 1, choices: maskChoices })),
];
