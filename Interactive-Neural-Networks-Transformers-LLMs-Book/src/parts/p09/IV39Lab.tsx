import type { Exercise } from '../../ui/LessonLab';
import TextLessonLab from './TextLessonLab';
import BPEView from './BPEView';
import { bpeTextControls, iv39Controls } from './bpeControls';
import { DEFAULT_IV39, deriveIV39 } from './model/iv39';
import type { DefinedTextResult } from './model/text';

export function exercisesIV39(result: DefinedTextResult): Exercise[] {
  const first = result.steps.find(step => step.id === 'train_select_0');
  const zeroBudget = result.outputs.requestedMerges === 0;
  return [
    { id: 'learned-byte-pair', prompt: 'What does one learned BPE rule mean in this lab?',
      options: ['The larger ID is a more meaningful word, so it can discard spaces', 'A selected adjacent pair of current token IDs gets a new ID whose bytes are the left expansion followed by the right expansion', 'A whole Unicode character must be one token, so every merge joins two visible letters'], answer: 1,
      explanation: 'BPE means byte-pair encoding here. Start with IDs 0..255 for actual UTF-8 bytes. Training counts adjacent current-ID pairs, chooses greatest frequency and then the smallest numeric pair, and assigns ID256+rank. Concatenating the two byte expansions makes the rule reversible. A pair can cross a word boundary or join only part of a Unicode scalar; IDs do not measure meaning and nothing is dropped.' },
    { id: 'default-ranked-encoding', prompt: 'At reset (corpus abab, target ababab, two merges, EOS off), which target IDs and reconstruction are correct?',
      options: ['[257,257]: use the four-byte rule twice and invent two extra source bytes', '[256,256,256]: stop after rank0 and ignore the learned rank1', '[257,256]: rank0 creates three 256s; rank1 merges the first two; expand four bytes then two bytes to recover ababab'], answer: 2,
      explanation: 'Corpus pairs (97,98):2 and (98,97):1 give rule256=(97,98), bytes[97,98], and corpus[256,256]. The next pair has frequency1 and gives rule257=(256,256), bytes[97,98,97,98]. Target bytes[97,98,97,98,97,98] become[256,256,256] at rank0, then[257,256] at rank1. Current-token positions0 and1 are consumed together, position2 is copied. Strict decoding of the actual six expanded bytes gives ababab. The two tokens use rules of different byte widths; EOS on would append512 without adding bytes.' },
    { id: 'live-first-merge', prompt: first ? `Current train_select_0 saves pair (${first.outputs.left},${first.outputs.right}), frequency ${first.outputs.frequency}. Which value and mechanism describe the first learned rule?` : zeroBudget ? `Current requestedMerges=${result.outputs.requestedMerges}, corpusBytes=${result.outputs.corpusBytes}. Why is there no first selection?` : `Current requestedMerges=${result.outputs.requestedMerges}, corpusBytes=${result.outputs.corpusBytes}, actualMerges=${result.outputs.actualMerges}. Why is there no first selection?`,
      options: first ? [
        `ID ${first.outputs.id}: make ${first.outputs.frequency} replacements even if the counted occurrences overlap`,
        `ID ${first.outputs.id} from (${first.outputs.left},${first.outputs.right}), frequency ${first.outputs.frequency}: choose the greatest overlapping-pair count, with numeric tuple tie-breaking, then replace only disjoint matches`,
        `ID ${first.outputs.id}: choose the first encountered pair regardless of its final count or numeric tie order`,
      ] : zeroBudget ? [
        'No first selection means the corpus is malformed and must be padded',
        'The requested budget is 0, so training never enters a round, even if the corpus has adjacent byte pairs; the target keeps byte IDs plus only explicitly requested EOS',
        'A budget of 0 still requires fabricating rule256 from the first two visible characters',
      ] : [
        'Fewer than two Unicode scalars always means fewer than two byte tokens',
        `The valid corpus has ${result.outputs.corpusBytes} initial byte token(s), fewer than two; no adjacent pair exists, so the positive budget stops early without inventing a rule`,
        'The requested budget must be reached by inventing pairs and padding tokens',
      ], answer: 1,
      explanation: first ? `The saved selection, not a character-count guess, reports ID${first.outputs.id}, pair(${first.outputs.left},${first.outputs.right}) and frequency${first.outputs.frequency}. Inspect the complete final candidate table and comparison records. Counts include overlap; replacement scans use current-token position, consume two on a match and advance past both. For bbaa, all three counts are1 and last-encountered aa=(97,97) beats ba/bb numerically.` : zeroBudget ? `Zero requested merges is a deliberate algorithm choice, not a short-corpus diagnosis. No counting, selection, replacement or early-stop event is fabricated. Current corpusBytes=${result.outputs.corpusBytes}; target byteCount=${result.outputs.byteCount}, actualMerges=0, target tokenCount=${result.outputs.tokenCount} including explicit EOS only if enabled. Both byte streams are actually decoded and compared.` : `A training pair needs two adjacent current byte tokens. Here corpusBytes=${result.outputs.corpusBytes}, so the first round records a real stop and actualMerges=0. Empty or one-byte corpus remains valid and the target uses byte fallback. This is about bytes, not visible characters: é is one scalar but bytes[195,169], so with a positive budget it can learn rule256 and only then stop.` },
    { id: 'overlap-count-versus-replace', prompt: 'Set corpus to aaaa and request one merge. How do the aa frequency and replacement result differ?',
      options: ['Frequency3; two disjoint replacements give [256,256], because counting visits positions0/1/2 but replacement consumes pairs at0/2', 'Frequency2; [256,256], because overlap must be excluded when counting as well as replacing', 'Frequency3; [256,256,256], because every counted overlap can consume the same middle byte again'], answer: 0,
      explanation: 'The four current byte IDs are[97,97,97,97]. Adjacent pairs start at three positions:0,1,2. All are counted, so train_select_0.frequency=3. Nonoverlapping replacement at current-token position0 consumes indices0/1, advances to2, consumes2/3 and finishes at4. Two output IDs each expand to[97,97], giving exactly four bytes. Frequency and number of replacements are different quantities; consuming the same byte twice would break reconstruction.' },
    { id: 'rank-versus-longest', prompt: 'Train on bc bc ab for three merges, then encode abc with EOS off. Which numeric tie rule and target result are correct?',
      options: ['Use string-key order so (257,257) beats (97,98); choose any longest dictionary prefix', 'Use insertion order for ties; encode [258,99] because the later ab piece is a longest prefix', 'Use numeric tuple order so (97,98) wins round2 over (257,97)/(257,257); encode [97,256] because rank0 merges bc before the later ab rule can apply'], answer: 2,
      explanation: 'Round0 chooses bc=(98,99), frequency2, over tied c-space=(99,32): ID256 bytes[98,99]. Round1 chooses(256,32), frequency2: ID257 bytes[98,99,32]. Round2 has three frequency1 candidates; numeric97<257 chooses ab=(97,98), ID258. Target abc starts[97,98,99]; rank0 gives[97,256]. Later ranks have no matching adjacent pair, so[97,256] remains. Longest-prefix lookup would choose[258,99], a different algorithm. Later rules emit new higher IDs and cannot recreate an earlier rule\'s lower-ID operands, which is why one full pass per rank suffices here.' },
  ];
}
export default function IV39Lab() {
  return <TextLessonLab id="IV-39" title="Byte-Pair Encoding: A Full Merge Trace" initial={{ ...DEFAULT_IV39 }} textControls={bpeTextControls} byteBound={24} controls={iv39Controls} derive={deriveIV39} exercises={exercisesIV39}
    projection={(result, selectedStep) => <BPEView result={result} selectedStep={selectedStep} />}>
    <p>At reset, the authored corpus abab has four bytes[97,98,97,98]. The most frequent pair(97,98) occurs twice and becomes ID256 with bytes[97,98], so the training list becomes[256,256]. Recount that current list: its one pair(256,256) has frequency1 and becomes ID257 with bytes[97,98,97,98]. The corpus ends[257].</p>
    <p>The separate target ababab has six bytes. Apply learned rank0 to get[256,256,256], then rank1 to get[257,256]. Reverse expansion joins four actual bytes and two actual bytes; strict UTF-8 reconstruction yields ababab. Enabling EOS adds target ID512 only after both passes, with an empty byte expansion. Corpus training never uses EOS.</p>
    <p>Try corpus aaaa with one merge: overlapping aa counts3, but only two disjoint replacements occur. Try bbaa: all three pairs count1, yet last-encountered aa wins because its numeric tuple(97,97) is smaller than(98,97) and(98,98). Then try corpus bc bc ab, target abc, three merges: target[97,256] shows why ranked application differs from longest-prefix lookup.</p>
    <p>Try an empty corpus, a one-byte corpus and requested merges0 separately. A zero budget skips training; a positive budget with fewer than two byte tokens stops early. One scalar need not mean one byte: corpus é and target é with four requested merges learn ID256=(195,169), leave both streams[256], and stop at one actual merge. Every field preserves case, spaces, line breaks, BOM and combining marks; each is bounded at24 UTF-8 bytes.</p>
    <p>This is a small deterministic byte-stream tokenizer, not a trained language model or an accuracy/speed benchmark. Vocabulary items, token count, byte count and Unicode scalar count are distinct. The next Part uses token IDs as inputs and targets for a language-model objective; merging IDs alone does not learn predictions.</p>
  </TextLessonLab>;
}
