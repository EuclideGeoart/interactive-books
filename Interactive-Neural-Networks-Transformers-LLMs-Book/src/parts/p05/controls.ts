import type { NumericControl } from '../../ui/LessonLab';

export const projectionControls: NumericControl[] = [
  { key: 'B', label: 'Active batches B', min: 1, max: 2, choices: [1, 2].map(value => ({ value, label: String(value) })) },
  { key: 'T', label: 'Active token prefix T in each batch', min: 1, max: 3, choices: [1, 2, 3].map(value => ({ value, label: String(value) })) },
  { key: 'Dk', label: 'Query/key output features Dk', min: 1, max: 2, choices: [1, 2].map(value => ({ value, label: String(value) })) },
  { key: 'Dv', label: 'Value output features Dv', min: 1, max: 2, choices: [1, 2].map(value => ({ value, label: String(value) })) },
  ...[0, 1].flatMap(b => [0, 1, 2].flatMap(t => [0, 1].map(d => ({ key: `x${b}${t}${d}`, label: `X[batch ${b}, token ${t}, feature ${d}] (stored slot)`, min: -4, max: 4 })))),
  ...['q', 'k', 'v'].flatMap(role => [0, 1].flatMap(d => [0, 1].map(f => ({ key: `w${role}${d}${f}`, label: `W${role.toUpperCase()}[input ${d}, output ${f}] (stored slot)`, min: -4, max: 4 })))),
];
export const attentionControls: NumericControl[] = [
  ...projectionControls,
  { key: 'mode', label: 'Allowed-key mask mode', min: 0, max: 3, choices: [
    { value: 0, label: 'Bidirectional: all keys' }, { value: 1, label: 'Causal: key ≤ query' },
    { value: 2, label: 'Padding keys only' }, { value: 3, label: 'Causal + padding keys' },
  ] },
  ...[0, 1, 2].map(j => ({ key: `valid${j}`, label: `Key ${j} validity (shared across batches)`, min: 0, max: 1, choices: [{ value: 1, label: 'Valid key' }, { value: 0, label: 'Padding key' }] })),
  { key: 'shift', label: 'Common scalar score translation (all keys)', min: -10000, max: 10000 },
];
