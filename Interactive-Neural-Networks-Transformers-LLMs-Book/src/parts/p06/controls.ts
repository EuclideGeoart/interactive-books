import type { NumericControl } from '../../ui/LessonLab';
import { ATTENTION_HEAD_DEFAULTS, HEAD_DEFAULTS, OUTPUT_HEAD_DEFAULTS } from './model/heads';

function controls(defaults: Record<string, number>): NumericControl[] {
  const dimensions: Record<string, string> = { B: 'B: batches', T: 'T: active token prefix', H: 'H: attention heads', Dk: 'Dk: query/key features per head', Dv: 'Dv: value features per head' };
  const groups: Record<string, string> = { Q: 'Query projection WQ', K: 'Key projection WK', V: 'Value projection WV' };
  return Object.keys(defaults).map(key => {
    if (Object.hasOwn(dimensions, key)) {
      const max = key === 'T' ? 3 : 2;
      return { key, label: dimensions[key], min: 1, max,
        choices: Array.from({ length: max }, (_, i) => ({ value: i + 1, label: String(i + 1) })) };
    }
    if (key === 'mode') return { key, label: 'Allowed-key mask mode', min: 0, max: 3, choices: [
      { value: 0, label: 'All keys (bidirectional)' }, { value: 1, label: 'Causal: key ≤ query' },
      { value: 2, label: 'Valid keys only' }, { value: 3, label: 'Causal AND valid keys' },
    ] };
    if (key.startsWith('valid')) return { key, label: `Key ${key.slice(-1)} validity (shared across batches and heads)`, min: 0, max: 1, choices: [{ value: 1, label: 'Valid' }, { value: 0, label: 'Padding key' }] };
    if (key === 'shift') return { key, label: 'Common score shift before stable softmax', min: -10000, max: 10000 };
    if (key.startsWith('x')) return { key, label: `X[${key[1]},${key[2]},${key[3]}]: batch, token, input feature`, min: -4, max: 4, group: 'Input token rows X' };
    if (key.startsWith('wo')) return { key, label: `WO[head ${key[2]}, feature ${key[3]}, output ${key[4]}]`, min: -4, max: 4, group: 'Output projection WO' };
    const role = key[1].toUpperCase();
    return { key, label: `W${role}[input ${key[2]}, head ${key[3]}, feature ${key[4]}]`, min: -4, max: 4, group: groups[role] };
  });
}
export const headControls = controls(HEAD_DEFAULTS);
export const attentionHeadControls = controls(ATTENTION_HEAD_DEFAULTS);
export const outputHeadControls = controls(OUTPUT_HEAD_DEFAULTS);
