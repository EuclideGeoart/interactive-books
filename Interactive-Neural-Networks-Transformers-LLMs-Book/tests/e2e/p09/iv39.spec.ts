import { test, expect, type Locator } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { deriveIV39 } from '../../../src/parts/p09/model/iv39';
import type { TextState } from '../../../src/parts/p09/model/text';
import { choice, clearedGrades, defined, edit, exact, exercise, frame, nativeEnd, open, openLab, picker, projection, questions, records, reset, state, tensorValues, textControl, unavailable, type QuestionSource } from './b_support';

// Deferred executable SOURCE ONLY: do not discover, import or evaluate during the human hold.
const initial = { corpus: 'abab', text: 'ababab', merges: 2, eos: 0 };
const slug = 'byte-pair-encoding-a-full-merge-trace';
const numbered = (prefix: string, n: number) => Array.from({ length: n }, (_, i) => `${prefix}_${i}`);
const step = (result: ReturnType<typeof defined>, id: string) => {
  const saved = result.steps.find(record => record.id === id); expect(saved).toBeDefined(); return saved!;
};
const values = (result: ReturnType<typeof defined>, id: string) => result.tensors.find(tensor => tensor.id === id)?.values ?? [];
test.setTimeout(300_000);

// All 37 values/axes and all 44 operation names are hand-derived from the signed default.
const defaultTensors: [string, string, number[]][] = [
  ['CorpusCodePoints', 'Scalars', [97,98,97,98]], ['CorpusUTF16Offsets', 'Scalars', [0,1,2,3]],
  ['CorpusUTF16Widths', 'Scalars', [1,1,1,1]], ['CorpusByteOffsets', 'Scalars', [0,1,2,3]],
  ['CorpusByteWidths', 'Scalars', [1,1,1,1]], ['CorpusBytes', 'Bytes', [97,98,97,98]],
  ['SourceCodePoints', 'Scalars', [97,98,97,98,97,98]], ['SourceUTF16Offsets', 'Scalars', [0,1,2,3,4,5]],
  ['SourceUTF16Widths', 'Scalars', [1,1,1,1,1,1]], ['SourceByteOffsets', 'Scalars', [0,1,2,3,4,5]],
  ['SourceByteWidths', 'Scalars', [1,1,1,1,1,1]], ['SourceBytes', 'Bytes', [97,98,97,98,97,98]],
  ['TrainInitialIDs', 'Tokens', [97,98,97,98]],
  ['TrainR0CandidateLeft', 'Candidates', [97,98]], ['TrainR0CandidateRight', 'Candidates', [98,97]],
  ['TrainR0CandidateFrequency', 'Candidates', [2,1]], ['TrainR0Before', 'Tokens', [97,98,97,98]], ['TrainR0After', 'Tokens', [256,256]],
  ['TrainR1CandidateLeft', 'Candidates', [256]], ['TrainR1CandidateRight', 'Candidates', [256]],
  ['TrainR1CandidateFrequency', 'Candidates', [1]], ['TrainR1Before', 'Tokens', [256,256]], ['TrainR1After', 'Tokens', [257]],
  ['CorpusIDs', 'Tokens', [257]], ['RuleIDs', 'Rules', [256,257]], ['RuleLeft', 'Rules', [97,256]], ['RuleRight', 'Rules', [98,256]],
  ['Rule256Bytes', 'Bytes', [97,98]], ['Rule257Bytes', 'Bytes', [97,98,97,98]], ['EncodeInitialIDs', 'Tokens', [97,98,97,98,97,98]],
  ['EncodeR0Before', 'Tokens', [97,98,97,98,97,98]], ['EncodeR0After', 'Tokens', [256,256,256]],
  ['EncodeR1Before', 'Tokens', [256,256,256]], ['EncodeR1After', 'Tokens', [257,256]], ['TargetIDs', 'Tokens', [257,256]],
  ['CorpusDecodedBytes', 'Bytes', [97,98,97,98]], ['TargetDecodedBytes', 'Bytes', [97,98,97,98,97,98]],
];
const defaultSteps = [
  'setup', ...numbered('corpus_scalar', 4), ...numbered('source_scalar', 6),
  ...numbered('train_count_0', 3), ...numbered('train_compare_0', 2), 'train_select_0', 'train_rule_0', 'train_replace_0_0', 'train_replace_0_2',
  'train_count_1_0', 'train_compare_1_0', 'train_select_1', 'train_rule_1', 'train_replace_1_0',
  'encode_replace_0_0', 'encode_replace_0_2', 'encode_replace_0_4', 'encode_replace_1_0', 'encode_replace_1_2',
  'corpus_expand_0', ...numbered('corpus_decode', 4), 'target_expand_0', 'target_expand_1', ...numbered('target_decode', 6), 'roundtrip',
];
const fixedQuestions: QuestionSource[] = [
  { id: 'learned-byte-pair', prompt: 'What does one learned BPE rule mean in this lab?', answer: 1,
    options: ['The larger ID is a more meaningful word, so it can discard spaces', 'A selected adjacent pair of current token IDs gets a new ID whose bytes are the left expansion followed by the right expansion', 'A whole Unicode character must be one token, so every merge joins two visible letters'],
    feedback: ['chooses greatest frequency and then the smallest numeric pair', 'Concatenating the two byte expansions makes the rule reversible', 'join only part of a Unicode scalar', 'nothing is dropped'] },
  { id: 'default-ranked-encoding', prompt: 'At reset (corpus abab, target ababab, two merges, EOS off), which target IDs and reconstruction are correct?', answer: 2,
    options: ['[257,257]: use the four-byte rule twice and invent two extra source bytes', '[256,256,256]: stop after rank0 and ignore the learned rank1', '[257,256]: rank0 creates three 256s; rank1 merges the first two; expand four bytes then two bytes to recover ababab'],
    feedback: ['rule256=(97,98), bytes[97,98]', 'rule257=(256,256), bytes[97,98,97,98]', 'position2 is copied', 'Strict decoding of the actual six expanded bytes gives ababab', 'append512 without adding bytes'] },
  { id: 'live-first-merge', prompt: '', options: [], answer: 1, feedback: [] },
  { id: 'overlap-count-versus-replace', prompt: 'Set corpus to aaaa and request one merge. How do the aa frequency and replacement result differ?', answer: 0,
    options: ['Frequency3; two disjoint replacements give [256,256], because counting visits positions0/1/2 but replacement consumes pairs at0/2', 'Frequency2; [256,256], because overlap must be excluded when counting as well as replacing', 'Frequency3; [256,256,256], because every counted overlap can consume the same middle byte again'],
    feedback: ['three positions:0,1,2', 'train_select_0.frequency=3', 'advances to2, consumes2/3 and finishes at4', 'consuming the same byte twice would break reconstruction'] },
  { id: 'rank-versus-longest', prompt: 'Train on bc bc ab for three merges, then encode abc with EOS off. Which numeric tie rule and target result are correct?', answer: 2,
    options: ['Use string-key order so (257,257) beats (97,98); choose any longest dictionary prefix', 'Use insertion order for ties; encode [258,99] because the later ab piece is a longest prefix', 'Use numeric tuple order so (97,98) wins round2 over (257,97)/(257,257); encode [97,256] because rank0 merges bc before the later ab rule can apply'],
    feedback: ['numeric97<257 chooses ab=(97,98), ID258', 'rank0 gives[97,256]', 'Longest-prefix lookup would choose[258,99], a different algorithm', 'one full pass per rank suffices here'] },
];
function selectionQuestion(left: number, right: number, frequency: number): QuestionSource {
  return { id: 'live-first-merge', answer: 1,
    prompt: `Current train_select_0 saves pair (${left},${right}), frequency ${frequency}. Which value and mechanism describe the first learned rule?`,
    options: [`ID 256: make ${frequency} replacements even if the counted occurrences overlap`, `ID 256 from (${left},${right}), frequency ${frequency}: choose the greatest overlapping-pair count, with numeric tuple tie-breaking, then replace only disjoint matches`, 'ID 256: choose the first encountered pair regardless of its final count or numeric tie order'],
    feedback: [`reports ID256, pair(${left},${right}) and frequency${frequency}`, 'complete final candidate table and comparison records', 'consume two on a match and advance past both', 'last-encountered aa=(97,97) beats ba/bb numerically'] };
}
function noSelectionQuestion(budget: number, bytes: number): QuestionSource {
  return { id: 'live-first-merge', answer: 1,
    prompt: budget === 0 ? `Current requestedMerges=0, corpusBytes=${bytes}. Why is there no first selection?` : `Current requestedMerges=${budget}, corpusBytes=${bytes}, actualMerges=0. Why is there no first selection?`,
    options: budget === 0 ? ['No first selection means the corpus is malformed and must be padded', 'The requested budget is 0, so training never enters a round, even if the corpus has adjacent byte pairs; the target keeps byte IDs plus only explicitly requested EOS', 'A budget of 0 still requires fabricating rule256 from the first two visible characters'] : ['Fewer than two Unicode scalars always means fewer than two byte tokens', `The valid corpus has ${bytes} initial byte token(s), fewer than two; no adjacent pair exists, so the positive budget stops early without inventing a rule`, 'The requested budget must be reached by inventing pairs and padding tokens'],
    feedback: budget === 0 ? ['Zero requested merges is a deliberate algorithm choice', 'No counting, selection, replacement or early-stop event is fabricated', `Current corpusBytes=${bytes}`, 'Both byte streams are actually decoded and compared'] : [`Here corpusBytes=${bytes}`, 'first round records a real stop and actualMerges=0', 'target uses byte fallback', 'é is one scalar but bytes[195,169]'] };
}
async function allQuestions(lab: Locator, live = selectionQuestion(97,98,2)) {
  await expect(questions(lab)).toHaveCount(5);
  expect(await questions(lab).evaluateAll(elements => elements.map(element => element.getAttribute('data-question')))).toEqual(fixedQuestions.map(q => q.id));
  expect(fixedQuestions.map(q => q.answer)).toEqual([1,2,1,0,2]);
  for (const [i, source] of fixedQuestions.entries()) await exercise(lab, i === 2 ? live : source, i);
}
async function mark(lab: Locator) {
  await questions(lab).first().getByRole('radio').nth(1).check();
  await expect(questions(lab).first().getByRole('status')).toContainText('Correct.');
}

test('IV39 default: every 44 trace frame, 37 literal tensors, scalar/text/operand/candidate/rule/scan projection — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-39', slug), result = defined(deriveIV39(initial));
  exact(await state(lab), initial); expect(Object.keys(await state(lab))).toEqual(['corpus','text','merges','eos']);
  exact([0,-0],[-0,0]); // The helper compares exact arithmetic integers, including signed zero.
  expect(Object.keys(result.outputs).slice(0,11)).toEqual(['corpusBytes','byteCount','actualMerges','tokenCount','requestedMerges','corpusTokens','eos','byteBound','vocabularyItems','corpusEqual','equal']);
  expect(result.outputs).toMatchObject({ corpusBytes:4, byteCount:6, actualMerges:2, tokenCount:2, requestedMerges:2, corpusTokens:1, eos:0, byteBound:24, vocabularyItems:259, corpusEqual:1, equal:1 });
  expect(result.steps.map(s => s.id)).toEqual(defaultSteps); expect(result.steps).toHaveLength(44);
  exact(result.tensors.map(t => [t.id,t.axes[0],t.values]), defaultTensors); expect(result.tensors).toHaveLength(37);
  exact(result.texts, {
    corpus:'abab', input:'ababab', corpusDecoded:'abab', decoded:'ababab',
    corpusLabels:['ID 257, bytes [97,98,97,98]'], corpusExpansions:['[97,98,97,98]'],
    targetLabels:['ID 257, bytes [97,98,97,98]','ID 256, bytes [97,98]'], targetExpansions:['[97,98,97,98]','[97,98]'],
    ruleLabels:['ID 256, bytes [97,98]','ID 257, bytes [97,98,97,98]'], ruleExpansions:['[97,98]','[97,98,97,98]'], trainingStop:'Requested merge budget completed.',
  });
  exact(step(result,'train_count_0_2').inputs, {rank:0,position:2,left:97,right:98,countBefore:1});
  exact(step(result,'train_count_0_2').outputs, {countAfter:2,distinctPairs:2});
  exact(step(result,'train_compare_0_1').inputs, {candidateIndex:1,left:98,right:97,frequency:1,bestLeft:97,bestRight:98,bestFrequency:2});
  exact(step(result,'train_compare_0_1').outputs, {take:0,frequencyGreater:0,frequencyEqual:0,lexSmaller:0,bestLeft:97,bestRight:98,bestFrequency:2});
  exact(step(result,'train_rule_1').inputs, {id:257,left:256,right:256,leftWidth:2,rightWidth:2,leftByte0:97,leftByte1:98,rightByte0:97,rightByte1:98});
  exact(step(result,'train_rule_1').outputs, {byteWidth:4,byte0:97,byte1:98,byte2:97,byte3:98});
  exact(step(result,'encode_replace_1_2').inputs, {rank:1,position:2,inputLength:3,left:256,right:256,newID:257,currentID:256,nextID:-1,outputLength:1});
  exact(step(result,'encode_replace_1_2').outputs, {matched:0,id:256,consumed:1,nextPosition:3,outputLength:2});
  await projection(lab,result);
  for (const [id,,expected] of defaultTensors) exact(await tensorValues(lab,id),expected);
  await expect(picker(lab)).toHaveValue('43'); exact(await frame(lab,'outputs'),{corpusTokens:1,tokenCount:2,corpusEqual:1,equal:1});
});

test('IV39 every exact option of all five questions, mechanism feedback and live saved selection after a seek/reset — UNRUN', async ({ page }) => {
  const lab = await openLab(page,'IV-39',slug); await allQuestions(lab);
  for (const sample of [
    {corpus:'bbaa',text:'bbaa',merges:1,left:97,right:97,count:1},
    {corpus:'猫',text:'猫',merges:1,left:140,right:171,count:1},
    {corpus:'é',text:'é',merges:4,left:195,right:169,count:1},
  ]) {
    await edit(lab,{corpus:sample.corpus,text:sample.text,merges:sample.merges}); await clearedGrades(lab); await expect(picker(lab)).toHaveValue('0');
    await projection(lab,deriveIV39({corpus:sample.corpus,text:sample.text,merges:sample.merges,eos:0}),false);
    const live = selectionQuestion(sample.left,sample.right,sample.count); await exercise(lab,live,2);
    await nativeEnd(picker(lab),String((await picker(lab).locator('option').count())-1)); await clearedGrades(lab);
    await exercise(lab,live,2);
  }
  await reset(lab,initial); await allQuestions(lab);
});

test('IV39 EOS adds only real target emit/strip: 46 frames and the same 37 tensor IDs; budgets 3/4 add one stop — UNRUN', async ({ page }) => {
  const lab = await openLab(page,'IV-39',slug);
  for (const merges of [2,3,4]) for (const eos of [0,1]) {
    const next = {...initial,merges,eos}; await edit(lab,next);
    const result = await projection(lab,deriveIV39(next));
    expect(result.steps).toHaveLength(44 + (merges > 2 ? 1 : 0) + 2*eos);
    expect(result.tensors.map(t => t.id)).toEqual(defaultTensors.map(([id])=>id));
    const expectedSteps = defaultSteps.flatMap(id => [
      ...(id === 'encode_replace_0_0' && merges > 2 ? ['train_stop'] : []),
      ...(id === 'corpus_expand_0' && eos ? ['target_eos'] : []),
      ...(id === 'target_decode_0' && eos ? ['target_strip_eos'] : []), id,
    ]);
    expect(result.steps.map(s=>s.id)).toEqual(expectedSteps);
    exact(values(result,'TargetIDs'),eos ? [257,256,512] : [257,256]); exact(values(result,'CorpusIDs'),[257]);
    for (const [id,,literal] of defaultTensors) exact(values(result,id),id === 'TargetIDs' && eos ? [257,256,512] : literal);
    if (merges > 2) exact(step(result,'train_stop').inputs,{rank:2,length:1,requestedMerges:merges});
    if (eos) {
      exact(step(result,'target_eos').inputs,{index:2,eos:1}); exact(step(result,'target_strip_eos').inputs,{index:2,id:512});
      await expect(lab.locator('[data-token-stream="target"] tbody tr').last().locator('th,td')).toHaveText(['2','512','ID 512: EOS (explicit control), bytes []','[]']);
    }
    expect(result.texts.corpusDecoded).toBe('abab'); expect(result.texts.decoded).toBe('ababab');
  }
});

test('IV39 default and rank-counterexample budgets 0..4 retain complete literal rank lists and numeric candidate order — UNRUN', async ({ page }) => {
  const lab = await openLab(page,'IV-39',slug);
  const targetDefaults = [[97,98,97,98,97,98],[256,256,256],[257,256],[257,256],[257,256]];
  const corpusDefaults = [[97,98,97,98],[256,256],[257],[257],[257]];
  const rankCorpus = [[98,99,32,98,99,32,97,98],[256,32,256,32,97,98],[257,257,97,98],[257,257,258],[259,258]];
  const candidateTables = [
    [[32,32,97,98,99],[97,98,98,99,32],[1,1,1,2,2]],
    [[32,32,97,256],[97,256,98,32],[1,1,1,2]],
    [[97,257,257],[98,97,257],[1,1,1]],
    [[257,257],[257,258],[1,1]],
  ];
  for (let merges=0;merges<=4;merges++) {
    await edit(lab,{...initial,merges}); const base = await projection(lab,deriveIV39({...initial,merges}),false);
    exact(values(base,'TargetIDs'),targetDefaults[merges]); exact(values(base,'CorpusIDs'),corpusDefaults[merges]);
    expect(base.outputs.actualMerges).toBe(Math.min(merges,2)); expect(base.steps.filter(s=>s.id==='train_stop')).toHaveLength(merges>2?1:0);
    const next = {corpus:'bc bc ab',text:'abc',merges,eos:0}; await edit(lab,next);
    const result = await projection(lab,deriveIV39(next),false);
    exact(values(result,'CorpusIDs'),rankCorpus[merges]); exact(values(result,'TargetIDs'),merges ? [97,256] : [97,98,99]);
    expect(result.outputs.actualMerges).toBe(merges); expect(result.steps.some(s=>s.id==='train_stop')).toBe(false);
    for (let rank=0;rank<merges;rank++) {
      exact(values(result,`TrainR${rank}Before`),rankCorpus[rank]); exact(values(result,`TrainR${rank}After`),rankCorpus[rank+1]);
      for (const [column,index] of [['Left',0],['Right',1],['Frequency',2]] as const) exact(values(result,`TrainR${rank}Candidate${column}`),candidateTables[rank][index]);
      exact(values(result,`EncodeR${rank}Before`),rank ? [97,256] : [97,98,99]); exact(values(result,`EncodeR${rank}After`),[97,256]);
    }
    if (merges>=3) {
      exact(step(result,'train_select_2').outputs,{id:258,left:97,right:98,frequency:1});
      exact(values(result,'Rule258Bytes'),[97,98]);
      expect(values(result,'TargetIDs')).not.toEqual([258,99]);
      exact(step(result,'encode_replace_0_1').outputs,{matched:1,id:256,consumed:2,nextPosition:3,outputLength:2});
      await exercise(lab,fixedQuestions[4],4);
    }
    if (merges===4) {
      exact(step(result,'train_select_3').outputs,{id:259,left:257,right:257,frequency:1});
      exact(values(result,'Rule259Bytes'),[98,99,32,98,99,32]);
    }
  }
});

test('IV39 overlap counts3 versus two disjoint replacements; abba and last-encounter bbaa numeric ties — UNRUN', async ({ page }) => {
  const lab = await openLab(page,'IV-39',slug);
  for (const sample of [
    {corpus:'aaaa',left:97,right:97,count:3,ids:[256,256],candidates:[[97],[97],[3]]},
    {corpus:'abba',left:97,right:98,count:1,ids:[256,98,97],candidates:[[97,98,98],[98,97,98],[1,1,1]]},
    {corpus:'bbaa',left:97,right:97,count:1,ids:[98,98,256],candidates:[[97,98,98],[97,97,98],[1,1,1]]},
  ]) {
    const next = {corpus:sample.corpus,text:sample.corpus,merges:1,eos:0}; await edit(lab,next);
    const result = await projection(lab,deriveIV39(next));
    exact(step(result,'train_select_0').outputs,{id:256,left:sample.left,right:sample.right,frequency:sample.count});
    exact(values(result,'CorpusIDs'),sample.ids); exact(values(result,'TargetIDs'),sample.ids);
    for (const [column,i] of [['Left',0],['Right',1],['Frequency',2]] as const) exact(values(result,`TrainR0Candidate${column}`),sample.candidates[i]);
    await exercise(lab,selectionQuestion(sample.left,sample.right,sample.count),2);
    if (sample.corpus==='aaaa') {
      exact(result.steps.filter(s=>s.id.startsWith('train_count_0_')).map(s=>[s.inputs.position,s.inputs.countBefore,s.outputs.countAfter]),[[0,0,1],[1,1,2],[2,2,3]]);
      for (const stage of ['train','encode']) exact(result.steps.filter(s=>s.id.startsWith(`${stage}_replace_0_`)).map(s=>[s.inputs.position,s.outputs.matched,s.outputs.id,s.outputs.consumed,s.outputs.nextPosition]),[[0,1,256,2,2],[2,1,256,2,4]]);
      await expect(lab.locator('[data-scan="train_replace_0_1"]')).toHaveCount(0); await exercise(lab,fixedQuestions[3],3);
    }
    if (sample.corpus==='bbaa') {
      exact(result.steps.filter(s=>s.id.startsWith('train_count_0_')).map(s=>[s.inputs.left,s.inputs.right]),[[98,98],[98,97],[97,97]]);
      exact(step(result,'train_compare_0_0').outputs,{take:1,frequencyGreater:1,frequencyEqual:0,lexSmaller:0,bestLeft:97,bestRight:97,bestFrequency:1});
      expect(values(result,'CorpusIDs')).not.toEqual([256,97,97]);
    }
  }
});

for (const branch of [
  {name:'zero budget with adjacent corpus',corpus:'abab',merges:0,bytes:4},
  {name:'zero budget with empty corpus',corpus:'',merges:0,bytes:0},
  {name:'empty corpus positive budget',corpus:'',merges:4,bytes:0},
  {name:'one-byte corpus positive budget',corpus:'a',merges:4,bytes:1},
]) test(`IV39 ${branch.name}: every no-rule live option, byte fallback and real stop distinction — UNRUN`, async ({ page }) => {
  const lab = await openLab(page,'IV-39',slug);
  for (const eos of [0,1]) {
    const next = {corpus:branch.corpus,text:'猫',merges:branch.merges,eos}; await edit(lab,next);
    const result = await projection(lab,deriveIV39(next));
    expect(result.outputs).toMatchObject({corpusBytes:branch.bytes,byteCount:3,actualMerges:0,tokenCount:3+eos,vocabularyItems:257});
    exact(values(result,'TargetIDs'),eos ? [231,140,171,512] : [231,140,171]);
    expect(result.steps.filter(s=>s.id==='train_stop')).toHaveLength(branch.merges===0?0:1);
    expect(result.steps.some(s=>/^train_(count|compare|select|rule|replace)_|^encode_replace_/.test(s.id))).toBe(false);
    expect(result.tensors.some(t=>/^Rule|^TrainR|^EncodeR/.test(t.id))).toBe(false);
    await expect(lab.locator('[data-no-training]')).toContainText(branch.merges===0?'Zero merges were requested':'fewer than two byte tokens');
    await allQuestions(lab,noSelectionQuestion(branch.merges,branch.bytes));
    await picker(lab).selectOption('1'); await clearedGrades(lab); await exercise(lab,noSelectionQuestion(branch.merges,branch.bytes),2);
  }
  await reset(lab,initial); await exercise(lab,selectionQuestion(97,98,2),2);
});

for (const corpus of ['', 'abab']) for (const eos of [0,1]) test(`IV39 empty target, ${corpus?'learned':'empty'} corpus and EOS=${eos}: omit only empty tensors, no fictional target scan — UNRUN`, async ({ page }) => {
  const lab = await openLab(page,'IV-39',slug), next = {corpus,text:'',merges:2,eos}; await edit(lab,next);
  const result = await projection(lab,deriveIV39(next));
  expect(result.outputs).toMatchObject({byteCount:0,tokenCount:eos,actualMerges:corpus?2:0,equal:1,corpusEqual:1});
  exact(values(result,'TargetIDs'),eos?[512]:[]); expect(result.texts.input).toBe(''); expect(result.texts.decoded).toBe('');
  exact(result.texts.targetLabels,eos?['ID 512: EOS (explicit control), bytes []']:[]); exact(result.texts.targetExpansions,eos?['[]']:[]);
  expect(result.tensors.filter(t=>/^Source|^Encode|^TargetDecoded/.test(t.id))).toHaveLength(0);
  expect(result.steps.filter(s=>/^source_scalar_|^encode_replace_|^target_expand_|^target_decode_/.test(s.id))).toHaveLength(0);
  if (corpus) {
    expect(result.steps).toHaveLength(25+2*eos); expect(result.tensors).toHaveLength(24+eos);
    await expect(lab.locator('[data-bpe-pass="encode-0"]')).toContainText('target list is empty');
    await expect(lab.locator('[data-snapshot="EncodeR1After"]')).toHaveText('[]');
    await allQuestions(lab);
  } else {
    expect(result.steps.map(s=>s.id)).toEqual(eos?['setup','train_stop','target_eos','target_strip_eos','roundtrip']:['setup','train_stop','roundtrip']);
    expect(result.tensors.map(t=>t.id)).toEqual(eos?['TargetIDs']:[]); await allQuestions(lab,noSelectionQuestion(2,0));
  }
  await edit(lab,{text:'é'}); await expect(picker(lab)).toHaveValue('0'); await clearedGrades(lab);
  await projection(lab,deriveIV39({...next,text:'é'}),false);
});

const unicodeSamples = [
  {name:'precomposed',text:'é',bytes:[195,169],points:[233],units:1},
  {name:'combining',text:'e\u0301',bytes:[101,204,129],points:[101,769],units:2},
  {name:'fox',text:'🦊',bytes:[240,159,166,138],points:[129418],units:2},
  {name:'cat',text:'猫',bytes:[231,140,171],points:[29483],units:1},
  {name:'ZWJ',text:'👩\u200d💻',bytes:[240,159,145,169,226,128,141,240,159,146,187],points:[128105,8205,128187],units:5},
  {name:'whitespace',text:' \t\n ',bytes:[32,9,10,32],points:[32,9,10,32],units:4},
  {name:'NUL',text:'\u0000',bytes:[0],points:[0],units:1},
  {name:'leading BOM',text:'\ufeffA',bytes:[239,187,191,65],points:[65279,65],units:2},
  {name:'literal EOS',text:'<eos>',bytes:[60,101,111,115,62],points:[60,101,111,115,62],units:5},
  {name:'noncharacters',text:'\uffff\u{10ffff}',bytes:[239,191,191,244,143,191,191],points:[65535,1114111],units:3},
];
for (const sample of unicodeSamples) test(`IV39 ${sample.name}: preserve both raw strings and real inverse bytes with budget0/4, EOS off/on — UNRUN`, async ({ page }) => {
  const lab = await openLab(page,'IV-39',slug);
  for (const merges of [0,4]) for (const eos of [0,1]) {
    const next = {corpus:sample.text,text:sample.text,merges,eos}; await edit(lab,next);
    const result = await projection(lab,deriveIV39(next),false); exact(await state(lab),next);
    for (const key of ['corpus','text'] as const) await expect(textControl(lab,key)).toHaveValue(sample.text);
    for (const id of ['CorpusBytes','SourceBytes','CorpusDecodedBytes','TargetDecodedBytes']) exact(values(result,id),sample.bytes);
    for (const id of ['CorpusCodePoints','SourceCodePoints']) exact(values(result,id),sample.points);
    expect(result.outputs).toMatchObject({corpusBytes:sample.bytes.length,byteCount:sample.bytes.length,setup_corpusUnits:sample.units,setup_utf16Units:sample.units,setup_corpusScalars:sample.points.length,setup_scalarCount:sample.points.length});
    for (const key of ['corpus','input','corpusDecoded','decoded']) expect(result.texts[key]).toBe(sample.text);
    if (merges===0) { exact(values(result,'CorpusIDs'),sample.bytes); exact(values(result,'TargetIDs'),[...sample.bytes,...(eos?[512]:[])]); }
    if (sample.name==='literal EOS') expect(values(result,'TargetIDs').filter(id=>id===512)).toHaveLength(eos);
    if (sample.name==='NUL') {
      exact(values(result,'CorpusIDs'),[0]); exact(values(result,'TargetIDs'),eos?[0,512]:[0]);
      expect(result.outputs.actualMerges).toBe(0); expect(result.outputs.byteCount).toBe(1);
    }
  }
});

test('IV39 cat partial-scalar rule and é one-scalar/two-byte real first selection preserve full decoder accumulators — UNRUN', async ({ page }) => {
  const lab = await openLab(page,'IV-39',slug);
  for (const sample of [
    {corpus:'猫',text:'猫',merges:1,eos:0,ids:[231,256],left:140,right:171,rule:[140,171]},
    {corpus:'é',text:'é',merges:4,eos:0,ids:[256],left:195,right:169,rule:[195,169]},
  ]) {
    const next = {corpus:sample.corpus,text:sample.text,merges:sample.merges,eos:sample.eos}; await edit(lab,next);
    const result = await projection(lab,deriveIV39(next));
    exact(values(result,'CorpusIDs'),sample.ids); exact(values(result,'TargetIDs'),sample.ids); exact(values(result,'Rule256Bytes'),sample.rule);
    exact(step(result,'train_select_0').outputs,{id:256,left:sample.left,right:sample.right,frequency:1});
    expect(result.texts.ruleLabels).toEqual([`ID 256, bytes ${JSON.stringify(sample.rule)}`]);
    for (const prefix of ['corpus','target']) exact(step(result,`${prefix}_decode_0`).outputs,sample.corpus==='猫'
      ? {payload0:7,accumulator0:7,payload1:12,accumulator1:460,payload2:43,accumulator2:29483,codePoint:29483,utf16Width:1,unit0:29483}
      : {payload0:3,accumulator0:3,payload1:41,accumulator1:233,codePoint:233,utf16Width:1,unit0:233});
    if (sample.corpus==='é') {
      expect(result.outputs).toMatchObject({corpusBytes:2,byteCount:2,actualMerges:1,tokenCount:1});
      exact(step(result,'train_stop').inputs,{rank:1,length:1,requestedMerges:4});
    }
    await exercise(lab,selectionQuestion(sample.left,sample.right,1),2);
  }
});

for (const field of ['corpus','text'] as const) test(`IV39 ${field} 24-byte boundary, 25 units, seven/nine foxes, surrogate errors and fresh recovery — UNRUN`, async ({ page }) => {
  const lab = await openLab(page,'IV-39',slug);
  for (const sample of [
    {valid:'a'.repeat(24),invalid:'a'.repeat(25),reason:`${field}: more than 24 UTF-16 units`},
    {valid:'🦊'.repeat(6),invalid:'🦊'.repeat(7),reason:`${field}: the actual UTF-8 encoding exceeds 24 bytes`},
    {valid:'🦊'.repeat(6),invalid:'🦊'.repeat(9),reason:`${field}: the actual UTF-8 encoding exceeds 24 bytes`},
  ]) {
    const next = {...initial,[field]:sample.valid,merges:0,eos:1}; await edit(lab,next);
    const result = await projection(lab,deriveIV39(next),false);
    expect(result.outputs[field==='corpus'?'corpusBytes':'byteCount']).toBe(24);
    if (field==='text') expect(result.outputs.tokenCount).toBe(25);
    await picker(lab).selectOption('1'); await mark(lab);
    await edit(lab,{[field]:sample.invalid}); await unavailable(lab,`UNSUPPORTED_SIZE: ${sample.reason}`);
    await expect(textControl(lab,field)).toHaveValue(sample.invalid);
    await expect(lab.getByRole('alert')).not.toContainText('32'); expect(await textControl(lab,field).getAttribute('maxlength')).toBeNull();
    await edit(lab,{[field]:sample.valid}); await expect(picker(lab)).toHaveValue('0'); await clearedGrades(lab);
    for (const key of ['corpus','text'] as const) await expect(textControl(lab,key)).toHaveAttribute('aria-invalid','false');
    exact(await state(lab),next); await projection(lab,deriveIV39(next),false);
  }
  for (const unit of [0xd800,0xdc00]) {
    await reset(lab,initial); await picker(lab).selectOption('2'); await mark(lab);
    // Put a genuinely unpaired UTF-16 unit in the native field, without transport replacement.
    await textControl(lab,field).evaluate((element,code)=>{
      (element as HTMLTextAreaElement).value=String.fromCharCode(code); element.dispatchEvent(new Event('input',{bubbles:true}));
    },unit);
    await unavailable(lab,unit===0xd800?'INVALID_INPUT: Unpaired high surrogate':'INVALID_INPUT: Unpaired low surrogate');
    expect(await textControl(lab,field).evaluate(element=>(element as HTMLTextAreaElement).value.charCodeAt(0))).toBe(unit);
    await edit(lab,{[field]:'é'}); await expect(picker(lab)).toHaveValue('0'); await clearedGrades(lab);
    await projection(lab,deriveIV39({...initial,[field]:'é'}),false);
  }
  await reset(lab,initial); await projection(lab,deriveIV39(initial),false);
});

test('IV39 both full 24-byte fields for every actual k=0..4 obey conditional trace caps and preserve every scan — UNRUN', async ({ page }) => {
  const lab = await openLab(page,'IV-39',slug), text='abcdefghijklmnopqrstuvwx';
  for (let merges=0;merges<=4;merges++) {
    const next={corpus:text,text,merges,eos:1}; await edit(lab,next);
    const result=await projection(lab,deriveIV39(next),false);
    expect(result.outputs).toMatchObject({corpusBytes:24,byteCount:24,actualMerges:merges,requestedMerges:merges,corpusEqual:1,equal:1});
    expect(result.steps.length).toBeLessThanOrEqual([149,243,334,422,507][merges]);
    expect(result.tensors.every(t=>t.values.length<=25)).toBe(true);
    expect(result.texts.corpusDecoded).toBe(text); expect(result.texts.decoded).toBe(text);
    await expect(lab.locator('[data-scan]')).toHaveCount(result.steps.filter(s=>/^(train|encode)_replace_/.test(s.id)).length);
  }
});

test('IV39 all raw fields stay drafts: eager numeric validation precedes either Unicode field and hides all stale success — UNRUN', async ({ page }) => {
  const lab=await openLab(page,'IV-39',slug);
  for (const key of ['merges','eos']) {
    const field=choice(lab,key), maximum=key==='merges'?4:1;
    expect(await field.locator('option').evaluateAll(elements=>elements.map(element=>(element as HTMLOptionElement).value))).toEqual(Array.from({length:maximum+1},(_,i)=>String(i)));
    for (const raw of ['', '-1', '0.5', '01', '1e0', '+1', 'NaN', 'Infinity', String(maximum+1)]) {
      await reset(lab,initial); await picker(lab).selectOption('1'); await mark(lab);
      await field.evaluate((element,value)=>(element as HTMLSelectElement).add(new Option('Invalid test choice',value)),raw);
      await field.selectOption(raw); await unavailable(lab,'INVALID_INPUT:'); await expect(field).toHaveValue(raw);
      const label=key==='merges'?'Requested learned merges (maximum budget)':'Append explicit end-of-sequence (EOS) to target only';
      await expect(lab.getByRole('alert')).toHaveText(`INVALID_INPUT: ${label}: choose an integer from 0 to ${maximum}.`);
      // A text edit and an edit to the OTHER numeric field must still validate this invalid draft.
      await edit(lab,{corpus:'bbaa',text:'é'}); await choice(lab,key==='merges'?'eos':'merges').selectOption(key==='merges'?'1':'3');
      await unavailable(lab,`INVALID_INPUT: ${label}`); await expect(textControl(lab,'corpus')).toHaveValue('bbaa'); await expect(textControl(lab,'text')).toHaveValue('é');
      await textControl(lab,'corpus').evaluate(element=>{
        (element as HTMLTextAreaElement).value=String.fromCharCode(0xd800); element.dispatchEvent(new Event('input',{bubbles:true}));
      });
      await unavailable(lab,`INVALID_INPUT: ${label}`);
      await field.selectOption(String(initial[key as 'merges'|'eos']));
      await unavailable(lab,'INVALID_INPUT: Unpaired high surrogate');
      await field.locator('option').filter({hasText:'Invalid test choice'}).evaluateAll(elements=>elements.forEach(element=>element.remove()));
      await edit(lab,{corpus:'bbaa'}); await expect(picker(lab)).toHaveValue('0'); await clearedGrades(lab);
      exact(await state(lab),{corpus:'bbaa',text:'é',merges:key==='merges'?2:3,eos:key==='merges'?1:0});
    }
  }
  // Corpus Unicode semantics precede target; correcting corpus exposes the still-invalid target.
  await reset(lab,initial);
  for (const key of ['text','corpus'] as const) await textControl(lab,key).evaluate((element,unit)=>{
    (element as HTMLTextAreaElement).value=String.fromCharCode(unit); element.dispatchEvent(new Event('input',{bubbles:true}));
  },key==='corpus'?0xd800:0xdc00);
  await unavailable(lab,'Unpaired high surrogate'); await edit(lab,{corpus:'abab'}); await unavailable(lab,'Unpaired low surrogate');
  await reset(lab,initial); await projection(lab,deriveIV39(initial),false);
});

test('IV39 both text and both numeric edits, all seek directions and reset clear grades/cursor without altering saved state — UNRUN', async ({ page }) => {
  const lab=await openLab(page,'IV-39',slug);
  for (const patch of [{corpus:'bbaa'},{text:'猫'},{merges:0},{eos:1}] as TextState[]) {
    await reset(lab,initial); await picker(lab).selectOption('3'); await allQuestions(lab);
    await edit(lab,patch); await clearedGrades(lab); await expect(picker(lab)).toHaveValue('0');
    exact(await state(lab),{...initial,...patch}); await projection(lab,deriveIV39({...initial,...patch}),false);
  }
  await reset(lab,initial); const before=await records(lab), savedState=await state(lab);
  const livePrompt=await questions(lab).nth(2).locator('legend').textContent();
  await mark(lab); await nativeEnd(picker(lab),'43'); await clearedGrades(lab);
  await expect(lab.getByRole('button',{name:'Next step',exact:true})).toBeDisabled();
  exact(await records(lab),before); exact(await state(lab),savedState);
  await expect(questions(lab).nth(2).locator('legend')).toHaveText(livePrompt!);
  await mark(lab); await picker(lab).press('Home'); await picker(lab).press('Enter'); await clearedGrades(lab);
  await expect(picker(lab)).toHaveValue('0'); await expect(lab.getByRole('button',{name:'Previous step',exact:true})).toBeDisabled();
  await mark(lab); await lab.getByRole('button',{name:'Next step',exact:true}).focus();
  await lab.getByRole('button',{name:'Next step',exact:true}).press('Enter'); await clearedGrades(lab); await expect(picker(lab)).toHaveValue('1');
  await mark(lab); await lab.getByRole('button',{name:'Previous step',exact:true}).click(); await clearedGrades(lab); await expect(picker(lab)).toHaveValue('0');
  await mark(lab); await picker(lab).selectOption('17'); await clearedGrades(lab);
  await mark(lab); await reset(lab,initial); exact(await records(lab),before);
  await edit(lab,{corpus:'',text:'',merges:0,eos:1}); await mark(lab); await reset(lab,initial);
});

test('IV39 native keyboard for both text/numeric/radio/trace controls, focusable responsive scroll regions, three exact raw Python files — UNRUN', async ({ page }) => {
  const lab=await openLab(page,'IV-39',slug);
  for (const [key,value] of [['corpus','猫'],['text','é']] as const) {
    const field=textControl(lab,key);
    expect(await field.evaluate(element=>element.tagName)).toBe('TEXTAREA'); expect(await field.getAttribute('maxlength')).toBeNull();
    await expect(field).toHaveAttribute('name',key); await expect(field).toHaveAttribute('id',`IV-39-${key}`);
    await field.focus(); await field.press('ControlOrMeta+A'); await page.keyboard.insertText(value);
    await expect(field).toBeFocused(); await expect(field).toHaveValue(value);
  }
  await expect(choice(lab,'merges')).toHaveAccessibleName('Requested learned merges (maximum budget)');
  await expect(choice(lab,'eos')).toHaveAccessibleName('Append explicit end-of-sequence (EOS) to target only');
  await nativeEnd(choice(lab,'merges'),'4'); await choice(lab,'merges').press('Home'); await choice(lab,'merges').press('Enter');
  await expect(choice(lab,'merges')).toHaveValue('0'); await nativeEnd(choice(lab,'eos'),'1');
  const radio=questions(lab).first().getByRole('radio').nth(1); await radio.focus(); await radio.press('Space');
  await expect(radio).toBeChecked(); await expect(questions(lab).first().getByRole('status')).toContainText('Correct.');
  await nativeEnd(picker(lab),String((await picker(lab).locator('option').count())-1)); await clearedGrades(lab);
  await picker(lab).press('Home'); await picker(lab).press('Enter'); await expect(picker(lab)).toHaveValue('0');
  await reset(lab,initial); await projection(lab,deriveIV39(initial),false);
  for (const disclosure of await lab.locator('details').all()) await open(disclosure);
  const wrappers=lab.locator('.table-scroll'), names=await wrappers.evaluateAll(elements=>elements.map(element=>element.getAttribute('aria-label')));
  expect(names.length).toBeGreaterThan(0); expect(new Set(names).size).toBe(names.length);
  for (const wrapper of await wrappers.all()) {
    await expect(wrapper).toHaveAttribute('role','region'); await expect(wrapper).toHaveAttribute('tabindex','0');
    await expect(wrapper).toHaveAccessibleName(/\S/); await expect(wrapper.getByRole('table')).toHaveCount(1);
    await wrapper.focus(); await expect(wrapper).toBeFocused();
    await expect(wrapper.locator('thead th:not([scope="col"]), tbody th:not([scope="row"])')).toHaveCount(0);
  }
  for (const [width,height] of [[390,844],[820,1180],[1440,900]]) {
    await page.setViewportSize({width,height}); expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
    for (const wrapper of await wrappers.all()) {
      const box=await wrapper.boundingBox(); expect(box).not.toBeNull(); expect(box!.width).toBeGreaterThan(0); expect(box!.width).toBeLessThanOrEqual(width);
    }
    if (width===390) {
      const wide=lab.getByRole('region',{name:'train rank 0 current-token scan',exact:true});
      expect(await wide.evaluate(element=>element.scrollWidth>element.clientWidth)).toBe(true);
      await wide.evaluate(element=>{element.scrollLeft=0;}); await wide.focus(); await wide.press('ArrowRight');
      await expect.poll(()=>wide.evaluate(element=>element.scrollLeft)).toBeGreaterThan(0);
    }
  }
  const sources=page.locator('details.python-source'); await expect(sources).toHaveCount(3);
  for (const [i,filename] of ['iv39.py','bpe_reference.py','token_reference.py'].entries()) {
    const disclosure=sources.nth(i); await open(disclosure);
    const raw=await readFile(new URL(`../../../code/python/p09/${filename}`,import.meta.url),'utf8');
    expect(await disclosure.locator('pre code').textContent()).toBe(raw);
    const pre=disclosure.locator('pre'); await expect(pre).toHaveAttribute('tabindex','0'); await pre.focus(); await expect(pre).toBeFocused();
  }
});

// Same-file regression only: do not reuse the IV39 view projection for the earlier chapters.
for (const previous of [
  {id:'IV-37',slug:'from-unicode-text-to-token-ids',initial:{text:'Aé🦊',eos:0},keys:['text','eos']},
  {id:'IV-38',slug:'subwords-and-vocabulary-trade-offs',initial:{text:'lower low',vocabLimit:8,eos:0},keys:['text','vocabLimit','eos']},
]) test(`${previous.id} optional renderer extension retains one 32-byte text field and original edited/reset state order — UNRUN`,async({page})=>{
  const lab=await openLab(page,previous.id,previous.slug), field=lab.getByRole('textbox',{name:'Input text (exact Unicode; at most 32 UTF-8 bytes)',exact:true});
  await expect(lab.getByRole('textbox')).toHaveCount(1); await expect(lab.locator('textarea[name="corpus"]')).toHaveCount(0);
  await expect(field).toHaveAttribute('id',`${previous.id}-text`); await expect(field).toHaveAttribute('aria-describedby',`${previous.id}-text-help`);
  expect(await field.getAttribute('maxlength')).toBeNull();
  exact(await state(lab),previous.initial); expect(Object.keys(await state(lab))).toEqual(previous.keys);
  await expect(choice(lab,'eos')).toHaveAccessibleName('Append explicit end-of-sequence (EOS)');
  if(previous.id==='IV-38') await expect(choice(lab,'vocabLimit')).toHaveAccessibleName('Active prefix of the fixed subword dictionary');
  await field.fill(' \ufeffe\u0301\u0000'); await choice(lab,'eos').selectOption('1');
  const changed=await state(lab); expect(Object.keys(changed)).toEqual(previous.keys); expect(changed.text).toBe(' \ufeffe\u0301\u0000'); expect(changed.eos).toBe(1);
  await lab.getByRole('button',{name:'Reset example',exact:true}).click();
  exact(await state(lab),previous.initial); await expect(field).toHaveValue(previous.initial.text); await expect(picker(lab)).toHaveValue('0');
});
