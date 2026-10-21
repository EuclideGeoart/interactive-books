import type { NumericControl } from '../../ui/LessonLab';

export const bpeTextControls = [{ key: 'corpus', label: 'Training corpus' }, { key: 'text', label: 'Input text' }];
export const iv39Controls: NumericControl[] = [
  { key: 'merges', label: 'Requested learned merges (maximum budget)', min: 0, max: 4, step: 1,
    choices: [
      { value: 0, label: '0 — byte fallback, no training rounds' }, { value: 1, label: '1 — at most one learned rule' },
      { value: 2, label: '2 — at most two learned rules' }, { value: 3, label: '3 — at most three learned rules' }, { value: 4, label: '4 — at most four learned rules' },
    ] },
  { key: 'eos', label: 'Append explicit end-of-sequence (EOS) to target only', min: 0, max: 1, step: 1,
    choices: [{ value: 0, label: 'Off — content IDs only' }, { value: 1, label: 'On — append reserved ID 512 after all ranks' }] },
];
