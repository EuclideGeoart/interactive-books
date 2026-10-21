import type { NumericControl } from '../../ui/LessonLab';
import { outputHeadControls } from '../p06/controls';
import { normControls } from './controls';
import { FFN_PARAMETERS } from './model/ffn';

const parameterControls: NumericControl[] = Object.keys(FFN_PARAMETERS).map(key => {
  if (key.startsWith('fb')) return { key, label: `b${key[2]}[${key[3]}]: shared ${key[2] === '1' ? 'hidden' : 'output'} bias`, min: -4, max: 4, group: `FFN bias b${key[2]}` };
  return { key, label: key[1] === '1' ? `W1[input ${key[2]}, hidden ${key[3]}]` : `W2[hidden ${key[2]}, output ${key[3]}]`, min: -4, max: 4, group: `FFN weights W${key[1]}` };
});
export const ffnControls: NumericControl[] = [...normControls.filter(control => control.key === 'B' || control.key === 'T' || control.key.startsWith('x')), ...parameterControls];
export const blockControls: NumericControl[] = [
  ...outputHeadControls, ...parameterControls,
  ...(['n1', 'n2'] as const).flatMap(stage => {
    const name = stage === 'n1' ? 'LN1' : 'LN2';
    return [
      ...['gamma0', 'gamma1', 'beta0', 'beta1'].map(key => ({ key: `${stage}${key}`, label: `${name} ${key.startsWith('gamma') ? 'gamma scale' : 'beta offset'}[${key.slice(-1)}]`, min: -4, max: 4, group: `${name} feature scales and offsets` })),
      { key: `${stage}epsilon`, label: `${name} epsilon: positive value inside the square root`, min: 1e-8, max: 4 },
    ];
  }),
];
