import type { NumericControl } from '../../ui/LessonLab';

const eosControl: NumericControl = {
  key: 'eos', label: 'Append explicit end-of-sequence (EOS)', min: 0, max: 1, step: 1,
  choices: [{ value: 0, label: 'Off — text tokens only' }, { value: 1, label: 'On — append reserved ID 512' }],
};
export const iv37Controls: NumericControl[] = [eosControl];
export const iv38Controls: NumericControl[] = [
  { key: 'vocabLimit', label: 'Active prefix of the fixed subword dictionary', min: 0, max: 8, step: 1,
    choices: [
      { value: 0, label: '0 — byte fallback only' }, { value: 1, label: '1 — low' },
      { value: 2, label: '2 — through lower' }, { value: 3, label: '3 — through lowest' },
      { value: 4, label: '4 — through er' }, { value: 5, label: '5 — through est' },
      { value: 6, label: '6 — through ing' }, { value: 7, label: '7 — through a' }, { value: 8, label: '8 — through ab' },
    ] }, eosControl,
];
