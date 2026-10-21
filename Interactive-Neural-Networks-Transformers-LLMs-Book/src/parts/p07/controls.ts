import type { NumericControl } from '../../ui/LessonLab';
import { NORM_DEFAULTS, RESIDUAL_DEFAULTS } from './model/components';

function controls(defaults: Record<string, number>): NumericControl[] {
  return Object.keys(defaults).map(key => {
    if (key === 'B' || key === 'T') {
      const max = key === 'B' ? 2 : 3;
      return { key, label: key === 'B' ? 'B: active batches' : 'T: active token prefix', min: 1, max,
        choices: Array.from({ length: max }, (_, n) => ({ value: n + 1, label: String(n + 1) })) };
    }
    if (key === 'residual') return { key, label: 'Residual identity path', min: 0, max: 1,
      choices: [{ value: 1, label: 'On: Y=X+F' }, { value: 0, label: 'Off: Y=F' }] };
    if (key === 'epsilon') return { key, label: 'epsilon: positive value inside both square roots', min: 1e-8, max: 4 };
    if (key.startsWith('x')) return { key, label: `X[${key[1]},${key[2]},${key[3]}]: batch, token, feature`, min: -4, max: 4, group: 'Input token rows X' };
    if (key.startsWith('g') && !key.startsWith('gamma')) return { key, label: `g[${key[1]},${key[2]},${key[3]}]: fixed upstream derivative`, min: -4, max: 4, group: 'Upstream derivative g' };
    if (key.startsWith('w')) return { key, label: `W[input ${key[1]}, output ${key[2]}]`, min: -4, max: 4, group: 'Branch weights W' };
    if (key.startsWith('gamma')) return { key, label: `gamma[${key.slice(-1)}]: scale for both variants`, min: -4, max: 4, group: 'Feature scales gamma' };
    if (key.startsWith('beta')) return { key, label: `beta[${key.slice(-1)}]: LN offset only`, min: -4, max: 4, group: 'LayerNorm offsets beta' };
    return { key, label: `b[${key.slice(-1)}]: shared branch bias`, min: -4, max: 4, group: 'Branch bias b' };
  });
}
export const residualControls = controls(RESIDUAL_DEFAULTS);
export const normControls = controls(NORM_DEFAULTS);
