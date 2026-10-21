import type { NumericControl } from '../../ui/LessonLab';
import { tinyControls } from '../p10/tinyControls';

export const inferenceControls: NumericControl[] = [...tinyControls, {
  key: 'nextID', label: 'Externally supplied next public token ID (not a model prediction)', min: 97, max: 512, step: 1,
  choices: [
    { value: 97, label: 'a — ID97; active with every merge budget' },
    { value: 98, label: 'b — ID98; active with every merge budget' },
    { value: 512, label: 'EOS — ID512; always active; logical stop, no second forward call' },
    { value: 256, label: 'ab — ID256; inactive at merges0, requires merges1 or2' },
    { value: 257, label: 'abab — ID257; inactive at merges0/1, requires merges2' },
  ],
}];
const labels = ['a / ID97', 'b / ID98', 'EOS / ID512', 'ab / ID256', 'abab / ID257'];
export const choiceControls: NumericControl[] = [
  { key: 'V', label: 'Active class count V (compact prefix)', min: 3, max: 5, step: 1, choices: [
    { value: 3, label: '3 — a, b, EOS' }, { value: 4, label: '4 — a, b, EOS, ab' }, { value: 5, label: '5 — a, b, EOS, ab, abab' },
  ] },
  ...labels.map((label, c) => ({ key: `z${c}`, label: `Raw logit z${c} — ${label}${c >= 3 ? ` (active only when V>=${c + 1})` : ' (always active)'}`, min: -40, max: 40 })),
];
