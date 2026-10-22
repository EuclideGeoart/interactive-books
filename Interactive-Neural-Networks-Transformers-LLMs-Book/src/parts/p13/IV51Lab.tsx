import type { Exercise, NumericControl } from '../../ui/LessonLab';
import TextLessonLab from '../p09/TextLessonLab';
import type { DefinedTextResult } from '../p09/model/text';
import PackingView from './PackingView';
import { DEFAULT_IV51, deriveIV51 } from './model/iv51';

export const iv51Controls: NumericControl[] = [
  { key: 'merges', label: 'BPE merge budget for each document (fixed corpus abab)', min: 0, max: 2, step: 1,
    choices: [{ value: 0, label: '0 — byte IDs' }, { value: 1, label: '1 — learn ab as ID256' }, { value: 2, label: '2 — also learn abab as ID257' }] },
  { key: 'blockSize', label: 'Slots in each chunk', min: 3, max: 6, step: 3,
    choices: [{ value: 3, label: '3 — two independent chunks' }, { value: 6, label: '6 — one chunk' }] },
  { key: 'isolate', label: 'Document context and position policy', min: 0, max: 1, step: 1,
    choices: [{ value: 0, label: '0 — concatenate documents; chunk-local positions' }, { value: 1, label: '1 — isolate documents; document-local positions' }] },
  ...Array.from({ length: 5 }, (_, i): NumericControl => ({ key: `m${i}`, label: `Requested mask m${i} for physical prediction row ${i}`, min: 0, max: 1, step: 1, group: 'Five requested target masks',
    choices: [{ value: 0, label: '0 — exclude this row' }, { value: 1, label: '1 — include only if structurally valid' }] })),
];

export function exercisesIV51(result: DefinedTextResult): Exercise[] {
  const o = result.outputs;
  const gate = result.steps.find(step => step.id === 'allowed_3')!;
  const permitted = gate.outputs.key0Allowed === 1;
  return [
    { id: 'iv51-separator-versus-policy', prompt: 'What does appending EOS512 after each document do by itself?',
      options: ['It automatically blocks every later query from reading earlier documents', 'It adds one explicit separator token; attention isolation and target inclusion still depend on their saved gates', 'It creates PAD768 and removes the preceding content target'], answer: 1,
      explanation: 'EOS512 is an actual sequence item and can be a shifted target. It carries no automatic attention mask. The allowed record separately checks validity, causality and the selected document policy; effective target masks also check chunk boundaries and your requested switches. PAD768 only fills unused physical storage and is outside the active prediction classes.' },
    { id: 'iv51-reset-shape-and-targets', prompt: 'At reset (ab, ba, no merges, one six-slot chunk, isolation on, all requested masks 1), which storage and target count are correct?',
      options: ['Shape [2,3] and five included targets, because EOS always joins documents', 'Shape [1,6] and six included targets, because every stored slot must predict', 'Shape [1,6], IDs [97,98,512,98,97,512], effective masks [1,1,0,1,1], and four included targets'], answer: 2,
      explanation: 'Byte IDs for ab are [97,98], and ba gives [98,97]. Appending one EOS to each gives six slots in one chunk: [1,6]. Five physical pairs connect adjacent slots. Row2 is EOS from docA to the first piece of docB, so isolation excludes it. The other four pairs remain included, including each document’s preceding-content-to-EOS pair. Six stored tokens do not imply six prediction rows.' },
    { id: 'iv51-live-counts', prompt: `Current packedTokens=${o.packedTokens}, paddingSlots=${o.paddingSlots}, allowedCells=${o.allowedCells}, validTargets=${o.validTargets}. Which interpretation uses the saved counts correctly?`,
      options: ['allowedCells is the language-model loss, so every allowed key adds a loss term', `There are ${o.allowedCells} true query/key permission cells and ${o.validTargets} effective prediction rows; these count different saved objects and no objective was computed`, 'validTargets includes every requested row even when its target is PAD or in another chunk'], answer: 1,
      explanation: `Allowed cells count the actual boolean Allowed tensor, with a key axis for every query. validTargets=${o.validTargets} is the ascending sum of the five EffectiveMask entries. Requested switches can remove structurally valid pairs but cannot restore excluded pairs. packedTokens=${o.packedTokens} includes both explicit EOS markers; paddingSlots=${o.paddingSlots} counts storage only. Even validTargets=0 is valid packing metadata; a later mean objective needs a separate nonzero-denominator check.` },
    { id: 'iv51-live-boundary-gate', prompt: `Inspect saved global query3 (chunk ${gate.inputs.chunkID}) and local key0 (global ${gate.inputs.key0GlobalIndex}). The saved key0Allowed is ${gate.outputs.key0Allowed}. Which explanation matches this cell?`,
      options: [permitted ? 'Allowed: both slots are valid, the key is causal, and the selected document gate permits it' : 'Forbidden: at least one saved validity, causal or document-policy gate is false; EOS alone does not decide the cell', 'Always allowed because a lower global index overrides document isolation and chunk boundaries', 'Always forbidden because every occurrence of EOS erases all earlier context'], answer: 0,
      explanation: `The actual saved operands are queryValid=${gate.inputs.queryValid}, keyValid=${gate.inputs.key0Valid}, causal=${gate.outputs.key0Causal}, sameDoc=${gate.outputs.key0SameDoc}, isolationGate=${gate.outputs.key0IsolationGate}, allowed=${gate.outputs.key0Allowed}. The local key belongs to the query’s own chunk. At reset, query3 and global key0 are in different documents, so isolation forbids the otherwise causal cell. With chunk size3, query3’s local key0 is global3, its own valid slot. Turning isolation off with chunk size6 permits earlier-document context and changes the conditioning policy.` },
    { id: 'iv51-transfer-chunk-cut', prompt: 'Transfer: use ab / ba, one merge, chunk size3, isolation on, all requested masks1. Does the same-document b → a pair at physical row2 contribute?',
      options: ['Yes: sharing a document overrides the chunk boundary', 'No: merging ab means the original ba text must be discarded', 'No: its actual target a is visible in the record but lies in the next chunk, so the structural and effective masks are 0'], answer: 2,
      explanation: 'The saved sequence is [256,512,98,97,512,768]. Pair2 connects b at global2 to a at global3: both belong to docB, but they lie in different three-slot chunks. sameChunk=0 forces structuralMask=effectiveMask=0 even with requestedMask=1, and even if isolation is later disabled. Isolated effective masks are [1,0,0,1,0], so validTargets=2. Setting all five requested masks to0 instead gives a defined packing record with validTargets=0, without computing or inventing a mean loss.' },
  ];
}

export default function IV51Lab() {
  return <TextLessonLab id="IV-51" title="Training Data, Packing and Causal Boundaries" initial={{ ...DEFAULT_IV51 }}
    textControls={[{ key: 'docA', label: 'Document A — authored toy text' }, { key: 'docB', label: 'Document B — authored toy text' }]} byteBound={2}
    controls={iv51Controls} derive={deriveIV51} exercises={exercisesIV51}
    intro={<p>Turn two short documents into six storage slots, then inspect which earlier slots each query may read and which adjacent targets would be included. Change chunk size or document isolation to see their separate boundary effects. This lab computes exact integer IDs and boolean masks; it computes no neural predictions, loss or training update.</p>}
    textHelp="Use one or two raw a/b letters per document, at most two UTF-8 bytes. Empty text is UNAVAILABLE. Spaces, case changes and other letters are rejected; nothing is trimmed, normalized or cropped. Both string types and all eight numeric fields validate before document A then B semantics. Every requested mask validates even when its pair is structurally excluded."
    projection={(result, step) => <PackingView result={result} selectedStep={step} />}>
    <p>At reset, ab and ba become [97,98,512] and [98,97,512]. Isolation gives two three-slot causal triangles: 12 allowed cells. Five adjacent physical pairs have effective masks [1,1,0,1,1], so four targets are included. Each isolated document’s first piece is given; each EOS is a real target when its preceding pair is retained.</p>
    <p>Turn isolation off while keeping chunk size6: permission count becomes21 and the EOS-to-next-document-first-piece pair is included, giving five targets. This explicitly permits earlier-document conditioning. A separator alone never guarantees isolation. With chunk size3, the reset document boundary also cuts the chunk, so that pair stays excluded under either document policy.</p>
    <p>Request one merge: the genuine old BPE calls learn ab as ID256 from fixed corpus abab. The packed IDs become [256,512,98,97,512,768]. With chunk size3 and isolation on, the b-to-a pair in docB crosses the chunk boundary and is excluded despite matching document IDs. Query and key PAD permissions are false storage policy; PAD has no prediction class. Setting all masks to0 is valid here. The next chapter must check separately whether a mean training objective has any included rows.</p>
    <p>Input edits, reset and trace navigation clear answers. The three inspection selectors only display saved cells and pairs. The complete inspector retains exact int32 and boolean values, named axes, both actual tokenizer records and provenance; no displayed value feeds a hidden computation.</p>
  </TextLessonLab>;
}
