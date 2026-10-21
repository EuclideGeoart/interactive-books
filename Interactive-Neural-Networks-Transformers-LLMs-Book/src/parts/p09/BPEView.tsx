import type { StepRecord } from '../../platform/numerics';
import type { DefinedTextResult } from './model/text';

interface Props { result: DefinedTextResult; selectedStep?: StepRecord }
export default function BPEView({ result, selectedStep }: Props) {
  const { texts, outputs, steps, tensors } = result;
  const values = (id: string) => tensors.find(tensor => tensor.id === id)?.values ?? [];
  const list = (key: string): string[] => Array.isArray(texts[key]) ? texts[key] as string[] : [];
  const records = (prefix: string) => steps.filter(step => step.id.startsWith(prefix));
  const selections = records('train_select_');
  function operations(title: string, saved: StepRecord[]) {
    return <details class="token-operations"><summary>{title} ({saved.length} saved operations)</summary>{saved.length === 0 ? <p>No operation is needed for this stage; no padding or fabricated decision is inserted.</p> : saved.map(step => <article key={step.id} data-operation={step.id} aria-current={selectedStep?.id === step.id ? 'step' : undefined}>
      <h4>{step.id}: {step.label}</h4><p class="equation">{step.equation}</p><p>{step.explanation}</p>
      <dl class="text-metadata">{(['inputs', 'outputs'] as const).flatMap(side => Object.entries(step[side]).map(([key, value]) => <div key={`${side}-${key}`}><dt>{side}.{key}</dt><dd>{String(value)}</dd></div>))}</dl>
    </article>)}</details>;
  }
  function scans(stage: 'train' | 'encode', rank: number) {
    const saved = records(`${stage}_replace_${rank}_`), stem = `${stage === 'train' ? 'Train' : 'Encode'}R${rank}`;
    return <section data-bpe-pass={`${stage}-${rank}`}><h4>{stage === 'train' ? 'Training replacement' : 'Target rank application'}: rank {rank}</h4>
      <p>Complete current-token list before: <output data-snapshot={`${stem}Before`}>{JSON.stringify(values(`${stem}Before`))}</output>. After: <output data-snapshot={`${stem}After`}>{JSON.stringify(values(`${stem}After`))}</output>.</p>
      {saved.length === 0 ? <p>The target list is empty: this rank has no position to visit.</p> : <div class="table-scroll" tabIndex={0} role="region" aria-label={`${stage} rank ${rank} current-token scan`}><table><thead><tr><th scope="col">Position in this pass input</th><th scope="col">Current ID</th><th scope="col">Next ID (−1 means absent)</th><th scope="col">Matched (1/0)</th><th scope="col">Emitted ID</th><th scope="col">Consumed tokens</th><th scope="col">Next position</th><th scope="col">Emitted prefix length</th></tr></thead><tbody>{saved.map(step => <tr key={step.id} data-scan={step.id} aria-current={selectedStep?.id === step.id ? 'step' : undefined}><th scope="row">{String(step.inputs.position)}</th><td>{String(step.inputs.currentID)}</td><td>{String(step.inputs.nextID)}</td><td>{String(step.outputs.matched)}</td><td>{String(step.outputs.id)}</td><td>{String(step.outputs.consumed)}</td><td>{String(step.outputs.nextPosition)}</td><td>{String(step.outputs.outputLength)}</td></tr>)}</tbody></table></div>}
    </section>;
  }
  function decodedStream(name: string, prefix: 'corpus' | 'target', tensorID: string, decodedKey: string) {
    const ids = values(tensorID), labels = list(`${prefix}Labels`), expansions = list(`${prefix}Expansions`);
    return <section data-token-stream={prefix}><h3>{name}: real IDs, expansions and strict reconstruction</h3>
      <p>Actual reconstructed text: <output class="saved-text" data-decoded={decodedKey}>{JSON.stringify(texts[decodedKey])}</output>. Actual expanded byte stream: <output data-expanded-bytes={prefix}>{JSON.stringify(values(prefix === 'corpus' ? 'CorpusDecodedBytes' : 'TargetDecodedBytes'))}</output>.</p>
      {ids.length === 0 ? <p>Empty stream: zero content tokens, zero byte expansions, decoded text <code>""</code>. No padding token exists.</p> : <div class="table-scroll" tabIndex={0} role="region" aria-label={`${name} actual IDs and byte expansions`}><table><thead><tr><th scope="col">Token index</th><th scope="col">Actual ID</th><th scope="col">Saved ID and JSON-byte label</th><th scope="col">Exact byte expansion</th></tr></thead><tbody>{ids.map((id, i) => <tr key={i}><th scope="row">{i}</th><td>{String(id)}</td><td>{labels[i]}</td><td>{expansions[i]}</td></tr>)}</tbody></table></div>}
    </section>;
  }
  return <section aria-label="IV-39 complete learned byte-pair computation">
    <h3>Learn a byte vocabulary, then reuse its ranked rules</h3>
    <p>The training corpus is the text used to choose rules; the separate input text is what those rules encode. A token is a vocabulary item named by an integer ID. A byte is an integer0..255; UTF-8 stores one Unicode scalar in one to four bytes. A scalar is a code point, while a visible character can contain several scalars. This lab starts from bytes, so one visible character can already provide a pair to merge.</p>
    <p>Exact corpus: <output class="saved-text" data-text="corpus">{JSON.stringify(texts.corpus)}</output>. Exact target: <output class="saved-text" data-text="input">{JSON.stringify(texts.input)}</output>. JSON quotes show boundaries and escapes reveal line breaks or control characters. The streams preserve case, whitespace, combining marks and a leading BOM.</p>
    <p>Corpus bytes: <output data-source-bytes="corpus">{JSON.stringify(values('CorpusBytes'))}</output>. Target bytes: <output data-source-bytes="target">{JSON.stringify(values('SourceBytes'))}</output>. Initial training IDs: <output>{JSON.stringify(values('TrainInitialIDs'))}</output>. Initial target IDs: <output>{JSON.stringify(values('EncodeInitialIDs'))}</output>. Initially each byte ID equals its byte value; later token IDs can cover several bytes.</p>
    {operations('Every corpus scalar encoding, payload and UTF-16 position', records('corpus_scalar_'))}
    {operations('Every target scalar encoding, payload and UTF-16 position', records('source_scalar_'))}
    <p>UTF-16 offsets count storage units, not bytes or perceived characters. UTF-8 continuation bytes start with binary10 and contain six payload bits. The saved scalar encodings show each payload and actual byte; reverse decoding removes prefixes and combines six-bit payloads by multiplying the running integer by 64 and adding the next payload. A leading BOM and noncharacters are valid data; unpaired surrogates or malformed UTF-8 produce an unavailable result instead of replacement guesses.</p>
    <h3>Every real training round and final pair count</h3>
    <p data-training-stop>{texts.trainingStop} Requested budget: {String(outputs.requestedMerges)}; actual learned rules: {String(outputs.actualMerges)}. Recount the current list from scratch each round. Count every adjacent occurrence, including overlaps. Select greatest final frequency; equal counts use the smaller numeric left ID, then smaller numeric right ID. Frequency1 is enough to merge.</p>
    {selections.length === 0 ? <p data-no-training>{outputs.requestedMerges === 0 ? 'Zero merges were requested, so there is no training round even when byte pairs exist.' : 'The valid corpus has fewer than two byte tokens, so a positive budget cannot create a first pair. This is not a scalar-count rule: é has two bytes and can learn a merge.'}</p> : selections.map(selection => {
      const rank = selection.inputs.rank, stem = `TrainR${rank}Candidate`, left = values(`${stem}Left`), right = values(`${stem}Right`), frequency = values(`${stem}Frequency`);
      return <section key={selection.id} data-training-round={rank}><h4>Round {rank}: ID {String(selection.outputs.id)} for pair ({String(selection.outputs.left)},{String(selection.outputs.right)}), frequency {String(selection.outputs.frequency)}</h4>
        <div class="table-scroll" tabIndex={0} role="region" aria-label={`Training round ${rank} complete final pair counts`}><table><thead><tr><th scope="col">Numeric sorted candidate index</th><th scope="col">Left ID</th><th scope="col">Right ID</th><th scope="col">Overlapping frequency</th></tr></thead><tbody>{left.map((id, i) => <tr key={i} data-candidate={`${rank}-${i}`}><th scope="row">{i}</th><td>{String(id)}</td><td>{String(right[i])}</td><td>{String(frequency[i])}</td></tr>)}</tbody></table></div>
        {operations(`Round ${rank}: every overlapping count increment`, records(`train_count_${rank}_`))}
        {operations(`Round ${rank}: every final-frequency comparison and actual selection`, [...records(`train_compare_${rank}_`), selection])}
        {operations(`Round ${rank}: concatenate both saved byte operands`, steps.filter(step => step.id === `train_rule_${rank}`))}
        {scans('train', rank)}
      </section>;
    })}
    {operations('Actual early stop, when a requested round has no pair', steps.filter(step => step.id === 'train_stop'))}
    <p>Counting moves by one current token, so aaaa has three aa occurrences. Replacement moves by two after a match, so only positions0 and2 are consumed as disjoint pairs, giving[256,256]. Positions are zero-based indices in the list at the start of that pass, not byte offsets: an ID can already cover several original bytes. The nextID sentinel−1 means no next token; it is never emitted, padded or decoded. Comparison best IDs−1 similarly mean no prior candidate.</p>
    <h3>The complete learned rule table</h3>
    {values('RuleIDs').length === 0 ? <p>No rule exists. All target content uses actual byte fallback IDs.</p> : <div class="table-scroll" tabIndex={0} role="region" aria-label="Learned rules in ascending rank"><table><thead><tr><th scope="col">Rank</th><th scope="col">New ID</th><th scope="col">Left ID</th><th scope="col">Right ID</th><th scope="col">Saved piece label</th><th scope="col">Actual concatenated bytes</th></tr></thead><tbody>{values('RuleIDs').map((id, rank) => <tr key={rank} data-rule={rank}><th scope="row">{rank}</th><td>{String(id)}</td><td>{String(values('RuleLeft')[rank])}</td><td>{String(values('RuleRight')[rank])}</td><td>{list('ruleLabels')[rank]}</td><td>{list('ruleExpansions')[rank]}</td></tr>)}</tbody></table></div>}
    <p>Rank is the order in which a rule was learned, starting at0. Its new ID is256+rank. Concatenating its left and right byte expansions defines its inverse. Operands are bytes or earlier rules, so the dependency chain cannot cycle. A byte piece can end inside a multibyte scalar; its honest label is its ID plus JSON bytes, not a guessed character. Only a complete concatenated byte stream is strictly decoded.</p>
    <p>Possible vocabulary items: <output data-vocabulary-items>{String(outputs.vocabularyItems)}</output> =256 byte items +{String(outputs.actualMerges)} learned items +1 reserved EOS. This counts possible items, not highestID+1: EOS has name512 and leaves unused numeric gaps. Public token names are not automatically dense embedding row indices. A later language model must declare its map from these IDs to compact rows; this lab allocates no embedding table. Current target tokenCount={String(outputs.tokenCount)} is a separate quantity, including EOS only when enabled.</p>
    <h3>Apply learned ranks to the separate target</h3>
    <p>Start from the target byte IDs. Apply rank0 everywhere with disjoint left-to-right replacements, then rank1, and so on. Even a rank with no matches performs the real saved copies. Target pair frequency and longest dictionary prefix do not choose the next piece.</p>
    {selections.length === 0 ? <p>No learned rank can be applied. The target keeps its byte IDs before optional EOS.</p> : selections.map(selection => <div key={selection.id}>{scans('encode', selection.inputs.rank)}</div>)}
    {operations('Append target EOS only after all ranked passes', steps.filter(step => step.id === 'target_eos'))}
    <p>Why one ascending pass per rank works here: a later rule emits a new higher ID, so it cannot manufacture an earlier rule’s lower-ID operand. Replacing two tokens with one also leaves a new token between untouched neighbors; it does not delete the entire gap and join them. Consequently a later pass cannot create a newly eligible earlier-rank pair. This argument uses this lab’s declared byte-stream rules.</p>
    {decodedStream('Training corpus', 'corpus', 'CorpusIDs', 'corpusDecoded')}
    {operations('Every actual corpus ID expansion', records('corpus_expand_'))}
    {operations('Every strict corpus byte-to-scalar reconstruction', records('corpus_decode_'))}
    {decodedStream('Target text', 'target', 'TargetIDs', 'decoded')}
    {operations('Every actual target ID expansion and explicit EOS removal', steps.filter(step => /^target_expand_|^target_strip_eos$/.test(step.id)))}
    {operations('Every strict target byte-to-scalar reconstruction', records('target_decode_'))}
    {operations('Compare both real reconstructions and count final IDs', steps.filter(step => step.id === 'roundtrip'))}
    <p>Both inverse computations expand real IDs to bytes, strictly rebuild scalars, and only then compare with the starting strings. They never copy the input into the decoded field. Empty corpus is valid and learns no rules; empty target has[] content IDs, or[512] with EOS. EOS emits no bytes. U+0000 is different: it is a real scalar and byte0. Literal <code>{'<eos>'}</code> is ordinary text.</p>
    <p>Two traps to try: bbaa gives three tied pairs, yet aa=(97,97), encountered last, wins numerically over ba/bb. For corpus bc bc ab with three merges, round2 picks(97,98) over(257,97)/(257,257) because97&lt;257 numerically. Target abc still becomes[97,256]: rank0 already joined bc, so the later ab rule cannot apply. Longest-prefix lookup would give[258,99], a different method.</p>
    <p>This authored toy uses at most24 bytes per field and four merges. It preserves exact text without normalization or word splitting and claims no production vocabulary quality, compression guarantee, learned prediction accuracy or measured speed. A tensor here is simply a saved one-dimensional array of exact integers with a named axis. The inspector retains complete source descriptors, per-rank lists, candidate columns and decoder evidence; empty arrays are omitted rather than padded.</p>
  </section>;
}
