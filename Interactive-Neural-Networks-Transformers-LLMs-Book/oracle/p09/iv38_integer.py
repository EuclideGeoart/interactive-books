"""IV38 native-codec scalar/byte/greedy authority. SOURCE ONLY — UNRUN."""
import json
from pathlib import Path
from utf8_authority import (EOS, BYTE_BOUND, SCALAR_ITEMS, VOCAB, validate, step, encode_records,
                            append_eos, decode_records, greedy, nonempty_tensor, byte_labels,
                            byte_expansions, js_literal, result, command, self_check as codec_self_check)

DEFAULT = dict(text='lower low', vocabLimit=8, eos=0)


def expectation(state):
    state, truth = validate(state, DEFAULT)
    limit, eos = state['vocabLimit'], state['eos']
    records = [step('setup', dict(vocabLimit=limit, eos=eos), dict(utf16Units=truth['units'], scalarCount=len(truth['points']), byteBound=BYTE_BOUND, characterBase=1024, EOS=EOS))]
    records += encode_records(truth)
    character_ids = [1024+cp for cp in truth['points']]
    for i, identifier in enumerate(character_ids):
        records.append(step(f'char_token_{i}', dict(index=i, codePoint=truth['points'][i], utf16Offset=truth['offsets'][i]), dict(id=identifier)))
    append_eos(character_ids, eos, 'char', records)
    byte_ids = list(truth['bytes'])
    for i, value in enumerate(byte_ids):
        records.append(step(f'byte_token_{i}', dict(index=i, byte=value), dict(id=value)))
    append_eos(byte_ids, eos, 'byte', records)
    decisions = greedy(truth['bytes'], limit)
    subword_ids = []
    for i, decision in enumerate(decisions):
        inputs = dict(byteOffset=decision['offset'], remaining=decision['remaining'], candidateMatches=len(decision['matches']))
        for j, (identifier, width) in enumerate(decision['matches']):
            inputs[f'candidate{j}ID'] = identifier
            inputs[f'candidate{j}Width'] = width
        outputs = dict(id=decision['identifier'], byteWidth=decision['width'], nextByteOffset=decision['offset']+decision['width'])
        records.append(step(f'subword_decision_{i}', inputs, outputs))
        subword_ids.append(decision['identifier'])
    append_eos(subword_ids, eos, 'subword', records)
    character_decoded, char_truth = decode_records(character_ids, 'character', eos, limit, 'char', records)
    byte_decoded, byte_truth = decode_records(byte_ids, 'byte', eos, limit, 'byte', records)
    subword_decoded, subword_truth = decode_records(subword_ids, 'subword', eos, limit, 'subword', records)
    flags = [int(decoded == state['text']) for decoded in (character_decoded, byte_decoded, subword_decoded)]
    assert flags == [1,1,1]
    records.append(step('roundtrip', dict(originalUnits=truth['units'], characterDecodedUnits=char_truth['units'], byteDecodedUnits=byte_truth['units'], subwordDecodedUnits=subword_truth['units']),
                        dict(characterTokens=len(character_ids), byteTokens=len(byte_ids), subwordTokens=len(subword_ids), characterEqual=flags[0], byteEqual=flags[1], subwordEqual=flags[2])))
    tensors = []
    for identifier, axis, values, provenance in [
        ('CodePoints', 'Scalars', truth['points'], 'Validated source scalars, not grapheme clusters.'),
        ('Bytes', 'Bytes', truth['bytes'], 'Manual UTF-8 encoding shared by the byte and greedy encoders.'),
        ('CharacterIDs', 'CharacterTokens', character_ids, '1024 plus each scalar, followed by explicit optional EOS.'),
        ('ByteIDs', 'ByteTokens', byte_ids, 'Byte-valued IDs, followed by explicit optional EOS.'),
        ('SubwordIDs', 'SubwordTokens', subword_ids, 'Actual longest-match decisions with byte fallback and explicit optional EOS.'),
    ]:
        tensors += nonempty_tensor(identifier, axis, values, provenance)
    for identifier, _, expansion in VOCAB[:limit]:
        tensors += nonempty_tensor(f'Vocab{identifier}Bytes', 'PieceBytes', list(expansion), 'Fixed authored dictionary entry; no learned parameters.')
    character_labels = [f'{js_literal(chr(cp))} U+{cp:04X}' for cp in truth['points']]
    character_expansions = [js_literal(list(chr(cp).encode('utf-8', errors='strict'))) for cp in truth['points']]
    if eos:
        character_labels.append('EOS (explicit control)'); character_expansions.append('[]')
    lookup = {identifier: (label, list(expansion)) for identifier, label, expansion in VOCAB[:limit]}
    subword_labels = ['EOS (explicit control)' if identifier == EOS else f'byte {identifier}' if identifier <= 255 else js_literal(lookup[identifier][0]) for identifier in subword_ids]
    subword_expansions = [js_literal([] if identifier == EOS else [identifier] if identifier <= 255 else lookup[identifier][1]) for identifier in subword_ids]
    texts = dict(input=state['text'], characterDecoded=character_decoded, byteDecoded=byte_decoded, subwordDecoded=subword_decoded,
                 characterLabels=character_labels, characterExpansions=character_expansions,
                 byteLabels=byte_labels(byte_ids), byteExpansions=byte_expansions(byte_ids),
                 subwordLabels=subword_labels, subwordExpansions=subword_expansions,
                 vocabularyLabels=[js_literal(label) for _, label, _ in VOCAB[:limit]])
    outputs = dict(byteCount=len(truth['bytes']), characterTokens=len(character_ids), byteTokens=len(byte_ids), subwordTokens=len(subword_ids),
                   scalarCount=len(truth['points']), utf16Units=truth['units'], activeSubwordEntries=limit,
                   characterVocabularyItems=SCALAR_ITEMS+1, byteVocabularyItems=257, subwordVocabularyItems=257+limit, eos=eos, EOS=EOS)
    return result(outputs, records, tensors, texts)


def self_check():
    codec_self_check()
    fixture = json.loads((Path(__file__).resolve().parents[2] / 'fixtures/p09/iv38.json').read_text(encoding='utf-8'))
    assert fixture['defaultState'] == DEFAULT
    assert [(v['id'],v['piece'],v['bytes']) for v in fixture['vocabulary']] == [(identifier,label,list(expansion)) for identifier,label,expansion in VOCAB]
    for case in fixture['cases']:
        state = DEFAULT | case['patch']
        actual = expectation(state)
        assert all(actual['texts'][key] == state['text'] for key in ('input','characterDecoded','byteDecoded','subwordDecoded'))
        storage = {t['id']:t['values'] for t in actual['tensors']}
        for key, name in [('characterIDs','CharacterIDs'),('bytes','Bytes'),('subwordIDs','SubwordIDs')]:
            if key in case:
                assert storage.get(name, []) == case[key], case['id']
        if 'summary' in case:
            assert [actual['outputs'][key] for key in ('byteCount','characterTokens','byteTokens','subwordTokens')] == case['summary'], case['id']
        assert len(actual['steps']) <= 512
    # Literal prefix matrix includes owner's independent lowest correction.
    for limit in range(9):
        for text, expected in [('lowest', [108,111,119,101,115,116] if limit == 0 else [384,101,115,116] if limit < 3 else [386]),
                               ('ab', [97,98] if limit < 7 else [390,98] if limit == 7 else [391])]:
            actual = expectation(DEFAULT | dict(text=text, vocabLimit=limit))
            assert next(t['values'] for t in actual['tensors'] if t['id'] == 'SubwordIDs') == expected
    from utf8_authority import Fault
    for case in fixture['badPatches']:
        try:
            expectation(DEFAULT | case['patch'])
        except Fault as error:
            assert error.code == case['code']
        else:
            raise AssertionError(case)


if __name__ == '__main__':
    command(expectation, self_check)
