"""IV37 independent strict-stdlib UTF-8 integer authority. SOURCE ONLY — UNRUN."""
import json
from pathlib import Path
from utf8_authority import (EOS, BYTE_BOUND, validate, step, encode_records, append_eos,
                            decode_records, nonempty_tensor, byte_labels, byte_expansions,
                            result, command, self_check as codec_self_check)

DEFAULT = dict(text='Aé🦊', eos=0)


def expectation(state):
    state, truth = validate(state, DEFAULT)
    eos = state['eos']
    records = [step('setup', dict(eos=eos), dict(utf16Units=truth['units'], scalarCount=len(truth['points']), byteBound=BYTE_BOUND, EOS=EOS))]
    records += encode_records(truth)
    ids = list(truth['bytes'])
    for i, value in enumerate(ids):
        records.append(step(f'byte_token_{i}', dict(index=i, byte=value), dict(id=value)))
    append_eos(ids, eos, 'byte', records)
    decoded, reverse = decode_records(ids, 'byte', eos, 0, 'byte', records)
    equal = int(decoded == state['text'])
    assert equal == 1
    records.append(step('roundtrip', dict(originalUnits=truth['units'], decodedUnits=reverse['units'], decodedByteCount=len(reverse['bytes'])), dict(tokenCount=len(ids), equal=equal)))
    tensors = []
    for identifier, axis, values, provenance in [
        ('CodePoints', 'Scalars', truth['points'], 'Validated Unicode scalars in source order.'),
        ('UTF16Offsets', 'Scalars', truth['offsets'], 'Zero-based source UTF-16 offset for each scalar.'),
        ('Bytes', 'Bytes', truth['bytes'], 'Manual UTF-8 encoding in source byte order.'),
        ('TokenIDs', 'Tokens', ids, 'Declared byte IDs, with explicit optional EOS tail.'),
        ('DecodedBytes', 'Bytes', reverse['bytes'], 'Actual ID expansions passed into the strict UTF-8 decoder.'),
    ]:
        tensors += nonempty_tensor(identifier, axis, values, provenance)
    outputs = dict(utf16Units=truth['units'], scalarCount=len(truth['points']), byteCount=len(truth['bytes']), tokenCount=len(ids), eos=eos, EOS=EOS)
    return result(outputs, records, tensors, dict(input=state['text'], decoded=decoded, byteLabels=byte_labels(ids), byteExpansions=byte_expansions(ids)))


def self_check():
    codec_self_check()
    fixture = json.loads((Path(__file__).resolve().parents[2] / 'fixtures/p09/iv37.json').read_text(encoding='utf-8'))
    assert fixture['defaultState'] == DEFAULT
    for case in fixture['cases']:
        state = DEFAULT | case['patch']
        actual = expectation(state)
        assert actual['texts']['input'] == state['text'] == actual['texts']['decoded']
        storage = {t['id']: t['values'] for t in actual['tensors']}
        for key, name in [('codePoints', 'CodePoints'), ('utf16Offsets', 'UTF16Offsets'), ('bytes', 'Bytes'), ('ids', 'TokenIDs')]:
            if key in case:
                assert storage.get(name, []) == case[key], case['id']
        if 'summary' in case:
            assert [actual['outputs'][key] for key in ('utf16Units','scalarCount','byteCount','tokenCount')] == case['summary'], case['id']
        assert len(actual['steps']) <= 512
        for t in actual['tensors']:
            assert t['dtype'] == 'int32' and t['precision'] == 0 and 0 < t['shape'][0] <= 64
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
