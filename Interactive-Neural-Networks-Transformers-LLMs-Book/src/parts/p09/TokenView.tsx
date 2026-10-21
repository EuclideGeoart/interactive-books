import type { StepRecord } from '../../platform/numerics';
import type { DefinedTextResult } from './model/text';

interface Props { result: DefinedTextResult; lesson: 'IV-37' | 'IV-38'; selectedStep?: StepRecord }
export default function TokenView({ result, lesson, selectedStep }: Props) {
  const texts = result.texts;
  const records = (prefix: string) => result.steps.filter(step => step.id.startsWith(prefix));
  const list = (key: string): string[] => Array.isArray(texts[key]) ? texts[key] as string[] : [];
  function operations(title: string, steps: StepRecord[]) {
    return <details class="token-operations"><summary>{title} ({steps.length} saved operations)</summary>{steps.length === 0 ? <p>No operation is needed for this empty stage.</p> : steps.map(step => <article key={step.id} data-operation={step.id} aria-current={selectedStep?.id === step.id ? 'step' : undefined}><h4>{step.id}: {step.label}</h4><p class="equation">{step.equation}</p><p>{step.explanation}</p><div class="table-scroll" tabIndex={0} role="region" aria-label={`${step.id} saved operands`}><table><thead><tr><th scope="col">Side</th><th scope="col">Saved field</th><th scope="col">Exact integer</th></tr></thead><tbody>{(['inputs', 'outputs'] as const).flatMap(side => Object.entries(step[side]).map(([key, value]) => <tr key={`${side}-${key}`}><th scope="row">{side}</th><td>{key}</td><td>{String(value)}</td></tr>))}</tbody></table></div></article>)}</details>;
  }
  function stream(name: string, tensorID: string, key: string, decodedKey: string) {
    const ids = result.tensors.find(record => record.id === tensorID)?.values ?? [], labels = list(`${key}Labels`), expansions = list(`${key}Expansions`);
    return <section data-token-stream={key}><h3>{name}: every ID and byte expansion</h3><p>Exact reconstructed text: <output class="saved-text" data-decoded={decodedKey}>{JSON.stringify(texts[decodedKey])}</output>. JSON quotes mark string boundaries; an empty string is <code>""</code>. EOS has an empty expansion and contributes no text.</p>
      {ids.length === 0 ? <p>Empty stream: zero token IDs, zero expansions, no padding.</p> : <div class="table-scroll" tabIndex={0} role="region" aria-label={`${name} IDs and expansions`}><table><thead><tr><th scope="col">Token index (zero based)</th><th scope="col">Actual ID</th><th scope="col">Model-saved piece label</th><th scope="col">UTF-8 byte expansion (decimal)</th></tr></thead><tbody>{ids.map((id, i) => <tr key={i}><th scope="row">{i}</th><td>{String(id)}</td><td>{labels[i]}</td><td>{expansions[i]}</td></tr>)}</tbody></table></div>}
    </section>;
  }
  return <section aria-label={`${lesson} complete token computation`}>
    <h3>From exact text to reversible IDs</h3><p>Original input, escaped: <output class="saved-text" data-text="input">{JSON.stringify(texts.input)}</output>. Every table and reverse-decoding result below comes from this same saved computation. A token is one vocabulary item identified by an integer; a tensor is an array of numbers with a named shape.</p>
    <p>Unicode scalars name code points. A grapheme is a perceived text unit that can contain several scalars, such as an accented letter built with a combining mark or an emoji joined by a zero-width joiner. This lab counts scalars and does not implement grapheme segmentation. An ID’s numeric size says nothing about semantic distance.</p>
    <h3>Every scalar’s real UTF-16 position and UTF-8 expansion</h3>
    {records('source_scalar_').length === 0 ? <p>The input is empty: no scalar, offset or byte exists to inspect.</p> : <div class="table-scroll" tabIndex={0} role="region" aria-label="Unicode scalar positions and byte expansions"><table><thead><tr><th scope="col">Scalar index</th><th scope="col">Code point (decimal)</th><th scope="col">UTF-16 offset</th><th scope="col">UTF-16 width</th><th scope="col">Byte offset</th><th scope="col">Byte width</th><th scope="col">Actual bytes</th></tr></thead><tbody>{records('source_scalar_').map(step => <tr key={step.id}><th scope="row">{String(step.inputs.scalarIndex)}</th><td>{String(step.inputs.codePoint)}</td><td>{String(step.inputs.utf16Offset)}</td><td>{String(step.inputs.utf16Width)}</td><td>{String(step.outputs.byteOffset)}</td><td>{String(step.outputs.byteWidth)}</td><td>{Object.entries(step.outputs).filter(([key]) => /^byte\d+$/.test(key)).map(([, value]) => String(value)).join(', ')}</td></tr>)}</tbody></table></div>}
    <p>A UTF-8 byte has eight bits. Continuation bytes start with binary 10, leaving six payload bits: values 0..63. Therefore moving to the next payload group multiplies the previous accumulator by 64. Lead prefixes 0, 110, 1110 and 11110 identify widths 1, 2, 3 and 4; they are removed before reconstruction. Inspect the saved payload and accumulator fields for every scalar below.</p>
    {operations('Every scalar encoding, including payload groups and UTF-16 units', records('source_scalar_'))}
    {lesson === 'IV-37' ? <>
      {stream('Byte vocabulary', 'TokenIDs', 'byte', 'decoded')}
      <p>Bytes 0..255 use IDs 0..255 by declaration. The optional EOS item is ID 512; IDs 256..259 are reserved for later BPE and 384..391 for the separate toy subword dictionary. Literal <code>{'<eos>'}</code> remains ordinary text. An invalid ID, illegal EOS position or malformed byte sequence makes the whole computation unavailable.</p>
      {operations('Every byte-to-ID lookup and optional EOS append', result.steps.filter(step => /^byte_token_|^byte_eos$/.test(step.id)))}
      {operations('Every ID expansion and optional EOS strip', result.steps.filter(step => /^byte_expand_|^byte_strip_eos$/.test(step.id)))}
      {operations('Every strict byte-to-Unicode reconstruction', records('byte_decode_'))}
    </> : <>
      {stream('Character / scalar vocabulary', 'CharacterIDs', 'character', 'characterDecoded')}
      {stream('Byte vocabulary', 'ByteIDs', 'byte', 'byteDecoded')}
      {stream('Greedy subwords with byte fallback', 'SubwordIDs', 'subword', 'subwordDecoded')}
      <h3>Vocabulary size and sequence length measure different things</h3>
      <div class="table-scroll" tabIndex={0} role="region" aria-label="Vocabulary and current token counts"><table><thead><tr><th scope="col">Scheme</th><th scope="col">Possible vocabulary items, including reserved EOS</th><th scope="col">Tokens for this input, including EOS only if enabled</th></tr></thead><tbody><tr><th scope="row">Unicode scalar</th><td>{String(result.outputs.characterVocabularyItems)}</td><td>{String(result.outputs.characterTokens)}</td></tr><tr><th scope="row">Byte</th><td>{String(result.outputs.byteVocabularyItems)}</td><td>{String(result.outputs.byteTokens)}</td></tr><tr><th scope="row">Greedy subword plus bytes</th><td>{String(result.outputs.subwordVocabularyItems)}</td><td>{String(result.outputs.subwordTokens)}</td></tr></tbody></table></div>
      <p>There are 1,112,064 legal Unicode scalars: 0x110000 code points minus 0x800 surrogate code points. Character IDs add 1024 to each scalar, leaving unused holes; this is an algorithmic comparison vocabulary, with no million-row embedding matrix allocated. The byte scheme needs 256 possible bytes. The greedy scheme adds the active dictionary entries to those bytes. Each also reserves one EOS item.</p>
      <h3>The actual active fixed dictionary</h3>
      {result.outputs.activeSubwordEntries === 0 ? <p>No subword entry is active. Every source byte falls back to its byte ID.</p> : <div class="table-scroll" tabIndex={0} role="region" aria-label="Active fixed subword dictionary"><table><thead><tr><th scope="col">Entry ID</th><th scope="col">Saved piece label</th><th scope="col">Actual byte expansion</th></tr></thead><tbody>{result.tensors.filter(record => record.id.startsWith('Vocab')).map((record, i) => <tr key={record.id}><th scope="row">{record.id.slice(5, -5)}</th><td>{list('vocabularyLabels')[i]}</td><td>{record.values.map(String).join(', ')}</td></tr>)}</tbody></table></div>}
      <p>At each byte offset, examine only active entries. Save every actual matching candidate, choose the longest byte expansion, break equal-length subword ties by lower ID, and advance by its byte width. A matching one-byte entry such as “a” is still a dictionary token. If none matches, emit the current byte ID and advance by one. No word splitting or whitespace deletion occurs.</p>
      {operations('Every character-ID mapping and optional EOS append', result.steps.filter(step => /^char_token_|^char_eos$/.test(step.id)))}
      {operations('Every byte-ID mapping and optional EOS append', result.steps.filter(step => /^byte_token_|^byte_eos$/.test(step.id)))}
      {operations('Every greedy candidate list, actual choice and optional EOS append', result.steps.filter(step => /^subword_decision_|^subword_eos$/.test(step.id)))}
      {operations('Every character-ID inverse and optional EOS strip', result.steps.filter(step => /^char_inverse_|^char_strip_eos$/.test(step.id)))}
      {operations('Every byte-ID expansion and optional EOS strip', result.steps.filter(step => /^byte_expand_|^byte_strip_eos$/.test(step.id)))}
      {operations('Every byte-stream strict UTF-8 reconstruction', records('byte_decode_'))}
      {operations('Every subword expansion and optional EOS strip', result.steps.filter(step => /^subword_expand_|^subword_strip_eos$/.test(step.id)))}
      {operations('Every subword-stream strict UTF-8 reconstruction', records('subword_decode_'))}
      <p>Try “猫”: one scalar needs three UTF-8 bytes and, with this ASCII dictionary, three fallback subword tokens. A fallback byte need not be valid text on its own; the decoder concatenates all expansions before strict UTF-8 decoding. A larger fixed dictionary is not a claim about model quality, speed or the best tokenization for every language. This greedy dictionary lookup differs from the ranked pair-merge algorithm introduced in IV-39.</p>
    </>}
    {operations('Actual roundtrip equality and counts after reconstruction', result.steps.filter(step => step.id === 'roundtrip'))}
    <p>Zero bytes does not mean a hidden zero byte: empty text has empty content streams. Enabling EOS adds one token to each stream but no text. U+0000 is different: it is an actual scalar encoded as byte 0. U+FEFF is ordinary data here. Noncharacters such as U+FFFF are valid scalars; surrogate code points are not.</p>
    <p>“é” uses scalar 233 and bytes [195,169]. “e” plus a combining acute uses two scalars and bytes [101,204,129]. They can look alike while remaining different input. The lab preserves this distinction, performs no normalization, and reports malformed surrogate input instead of silently inserting a replacement character.</p>
  </section>;
}
