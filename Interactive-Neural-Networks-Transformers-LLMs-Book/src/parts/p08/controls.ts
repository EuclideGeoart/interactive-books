import type { NumericControl } from '../../ui/LessonLab';
import { PERMUTATIONS, POSITION_ATTENTION_DEFAULTS, POSITION_EMBEDDING_DEFAULTS, ROPE_DEFAULTS } from './model/positions';

function controls(stage: 34 | 35 | 36): NumericControl[] {
  const defaults = stage === 34 ? POSITION_ATTENTION_DEFAULTS : stage === 35 ? POSITION_EMBEDDING_DEFAULTS : ROPE_DEFAULTS;
  return Object.keys(defaults).map(key => {
    if (key === 'permutation') return { key, label: 'Permutation: new slot → old token row', min: 0, max: 5,
      choices: PERMUTATIONS.map((pi, value) => ({ value, label: `${value}: [${pi.join(', ')}]` })) };
    if (key === 'signal') return { key, label: 'Fixed slot signals', min: 0, max: 1,
      choices: [{ value: 0, label: 'Off: all slot vectors are zero' }, { value: 1, label: 'On: (0,0), (1,0), (0,1)' }] };
    if (key === 'kind') return { key, label: 'Additive position scheme', min: 0, max: 1,
      choices: [{ value: 0, label: 'Learned: gather an editable table row (no training)' }, { value: 1, label: 'Sinusoidal: compute fixed sine/cosine pairs' }] };
    if (key === 'base') return { key, label: 'base: frequency base (1 gives repeated frequencies)', min: 1, max: 10000 };
    if (key === 'D') return { key, label: 'D: active query/key width (even widths rotate complete pairs)', min: 2, max: 4,
      choices: [{ value: 2, label: '2: one adjacent pair' }, { value: 3, label: '3: unsupported — incomplete pair' }, { value: 4, label: '4: two adjacent pairs' }] };
    if (key === 'm' || key === 'n' || /^p[0-2]$/.test(key)) return {
      key, label: key === 'm' ? 'm: query position index' : key === 'n' ? 'n: key position index' : `${key}: position index for token ${key[1]} (learned supports 0..3)`, min: 0, max: 8,
      choices: Array.from({ length: 9 }, (_, value) => ({ value, label: String(value) })),
    };
    if (stage === 34 && key.startsWith('x')) return { key, label: `X[0,${key[2]},${key[3]}]: original token feature`, min: -2, max: 2, group: 'Original token rows X' };
    if (stage === 34) return { key, label: `${key.slice(0, 2).toUpperCase()}[input ${key[2]}, output ${key[3]}]`, min: -2, max: 2, group: `${key.slice(0, 2).toUpperCase()} projection weights` };
    if (key.startsWith('x')) return { key, label: `X[token ${key[1]}, feature ${key[2]}]`, min: -4, max: 4, group: 'Token feature rows X' };
    if (key.startsWith('l')) return { key, label: `LearnedTable[position ${key[1]}, feature ${key[2]}]`, min: -4, max: 4, group: 'Learned position table (also validated in sinusoidal mode)' };
    return { key, label: `${key[0].toUpperCase()}[${key[1]}]: feature coordinate${Number(key[1]) >= 2 ? ' (inactive at D=2, still validated)' : ''}`, min: -4, max: 4, group: key.startsWith('q') ? 'Original query Q' : 'Original key K' };
  });
}
export const positionAttentionControls = controls(34);
export const positionEmbeddingControls = controls(35);
export const ropeControls = controls(36);
