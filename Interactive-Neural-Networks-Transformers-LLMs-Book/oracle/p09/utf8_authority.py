"""Independent strict stdlib UTF-8 and integer vocabulary authority. SOURCE ONLY.
No canonical/NumPy/TS imports; no fixture generation. See D_MATH_REVIEW.md.
"""
import json
import math
import sys

EOS = 512
BYTE_BOUND = 32
SCALAR_ITEMS = 1112064
VOCAB = (
    (384, 'low', b'low'), (385, 'lower', b'lower'),
    (386, 'lowest', b'lowest'), (387, 'er', b'er'),
    (388, 'est', b'est'), (389, 'ing', b'ing'),
    (390, 'a', b'a'), (391, 'ab', b'ab'),
)


class Fault(ValueError):
    def __init__(self, code, message):
        super().__init__(message)
        self.code = code


def invalid(message):
    raise Fault('INVALID_INPUT', message)


def scalar(value):
    if type(value) is not int or not 0 <= value <= 0x10FFFF or 0xD800 <= value <= 0xDFFF:
        invalid('Expected a Unicode scalar, excluding surrogate values.')
    return value


def finite_number(value):
    if type(value) not in (int, float):
        return False
    try:
        return math.isfinite(value)
    except OverflowError:
        return False


def integers(values, maximum=2147483647, limit=None):
    # Python lists have no holes; exclude bool before integral numeric conversion.
    if type(values) is not list:
        invalid("Expected an actual integer array.")
    if limit is not None and len(values) > limit:
        raise Fault("UNSUPPORTED_SIZE", "Array exceeds the declared storage bound.")
    if any(type(v) not in (int, float) or not finite_number(v) or not 0 <= v <= maximum or v != int(v) for v in values):
        invalid('Expected a dense array of actual bounded integers.')
    return [int(value) for value in values]


def strict_decode(values):
    values = integers(values, 255, BYTE_BOUND)
    try:
        return bytes(values).decode('utf-8', errors='strict')
    except UnicodeDecodeError as error:
        raise Fault('INVALID_INPUT', 'Malformed UTF-8 byte stream.') from error


def text_truth(text):
    if type(text) is not str:
        invalid('Text must be a string.')
    units = sum(2 if ord(c) > 0xFFFF else 1 for c in text)
    if units > BYTE_BOUND:
        raise Fault('UNSUPPORTED_SIZE', 'At most 32 UTF-16 units and 32 UTF-8 bytes.')
    try:
        storage = text.encode('utf-8', errors='strict')
    except UnicodeEncodeError as error:
        raise Fault('INVALID_INPUT', 'Unpaired UTF-16 surrogate is invalid.') from error
    if len(storage) > BYTE_BOUND:
        raise Fault('UNSUPPORTED_SIZE', 'At most 32 UTF-8 bytes.')
    points, offsets, widths, byte_offsets, byte_widths = [], [], [], [], []
    unit_offset = byte_offset = 0
    for character in text:
        cp = scalar(ord(character))
        width = 2 if cp > 0xFFFF else 1
        byte_width = len(character.encode('utf-8', errors='strict'))
        points.append(cp); offsets.append(unit_offset); widths.append(width)
        byte_offsets.append(byte_offset); byte_widths.append(byte_width)
        unit_offset += width; byte_offset += byte_width
    return dict(text=text, units=units, points=points, offsets=offsets, widths=widths,
                bytes=list(storage), byte_offsets=byte_offsets, byte_widths=byte_widths)


def validate(state, defaults):
    if type(state) is not dict or set(state) != set(defaults):
        invalid('State must contain exactly the declared fields.')
    if type(state['text']) is not str:
        invalid('Text must be a string.')
    result = {'text': state['text']}
    for key in defaults:
        if key == 'text':
            continue
        value = state[key]
        if type(value) not in (int, float) or not finite_number(value):
            raise Fault('NONFINITE', f'{key} must be a finite number.')
        upper = 8 if key == 'vocabLimit' else 1
        if value != int(value) or not 0 <= value <= upper:
            invalid(f'{key} must be an integer from 0 to {upper}.')
        result[key] = int(value)
    truth = text_truth(result['text'])
    return result, truth


def without_eos(ids, eos):
    if type(eos) is not int or eos not in (0, 1):
        invalid('EOS flag must be 0 or 1.')
    ids = integers(ids, 1115135, BYTE_BOUND+1)
    if eos:
        if not ids or ids[-1] != EOS or EOS in ids[:-1]:
            invalid('Exactly one EOS must be at the required tail.')
        return ids[:-1]
    if EOS in ids:
        invalid('EOS forbidden when disabled.')
    return ids


def decode_ids(ids, kind, eos=0, vocab_limit=8):
    payload = without_eos(ids, eos)
    if kind == 'character':
        decoded = ''.join(chr(scalar(value - 1024)) for value in payload)
        text_truth(decoded)
        return decoded
    if kind == 'byte':
        return strict_decode(payload)
    if kind != 'subword' or type(vocab_limit) is not int or not 0 <= vocab_limit <= 8:
        invalid('Unknown stream or invalid vocabulary prefix.')
    entries = {identifier: expansion for identifier, _, expansion in VOCAB[:vocab_limit]}
    storage = []
    for identifier in payload:
        if 0 <= identifier <= 255:
            storage.append(identifier)
        elif identifier in entries:
            storage.extend(entries[identifier])
        else:
            invalid('Unknown or inactive subword ID.')
    return strict_decode(storage)


def greedy(storage, vocab_limit):
    data = bytes(integers(storage, 255, BYTE_BOUND))
    if type(vocab_limit) is not int or not 0 <= vocab_limit <= 8:
        invalid('Invalid vocabulary prefix.')
    decisions = []
    offset = 0
    while offset < len(data):
        matches = [(identifier, expansion) for identifier, _, expansion in VOCAB[:vocab_limit]
                   if data.startswith(expansion, offset)]
        chosen = min(matches, key=lambda pair: (-len(pair[1]), pair[0])) if matches else (data[offset], data[offset:offset+1])
        decisions.append(dict(offset=offset, remaining=len(data)-offset,
                              matches=[(identifier, len(expansion)) for identifier, expansion in matches],
                              identifier=chosen[0], width=len(chosen[1])))
        offset += len(chosen[1])
    return decisions


def payload_groups(cp):
    """Independent long division for hand-anchored payload digits (no shifts)."""
    scalar(cp)
    width = 1 if cp <= 127 else 2 if cp <= 2047 else 3 if cp <= 65535 else 4
    if width == 1:
        return [cp]
    reverse = []
    quotient = cp
    for _ in range(width-1):
        quotient, remainder = divmod(quotient, 64)
        reverse.append(128+remainder)
    return [{2: 192, 3: 224, 4: 240}[width]+quotient] + list(reversed(reverse))


def step(identifier, inputs, outputs):
    # Prose is intentionally independent; schema/math projections compare exact data.
    return dict(id=identifier, label=identifier, equation='Exact integer identity',
                explanation='Independent stdlib codec and integer derivation.', inputs=inputs, outputs=outputs)


def tensor(identifier, axis, values, provenance):
    return dict(id=identifier, shape=[len(values)], axes=[axis], dtype='int32',
                values=list(values), provenance=provenance, precision=0)


def flatten(steps):
    return {f'{s["id"]}_{key}': value for s in steps for key, value in s['outputs'].items()}


def emit(expectation, state):
    try:
        result = expectation(state)
    except Fault as error:
        result = dict(status='unavailable', code=error.code, reason=str(error))
    print(json.dumps(result, ensure_ascii=True, allow_nan=False, separators=(',', ':')))


_JSON_INT = int  # Bind the trusted built-in, not a caller-supplied converter.


def command(expectation, self_check):
    if len(sys.argv) == 1:
        if not __debug__:
            raise RuntimeError('Assertions must remain enabled; use Python -E without -O.')
        self_check()
        print('Independent p09a assert self-checks complete.')
    elif len(sys.argv) == 2:
        class ParseFault(ValueError):
            """Only faults owned by the local JSON hooks."""


        def _integer(token):
            if token == '-0':
                return -0.0
            try:
                return _JSON_INT(token)
            except ValueError as error:
                if type(error) is not ValueError:
                    raise
                raise ParseFault("JSON integer exceeds the interpreter's conversion capacity.") from error


        def _constant(token):
            raise ParseFault(f'Nonstandard JSON constant: {token}.')


        def _pairs(pairs):
            result = {}
            for key, value in pairs:
                if key in result:
                    raise ParseFault(f'Duplicate JSON object key: {key!r}.')
                result[key] = value
            return result

        try:
            state = json.loads(sys.argv[1], parse_int=_integer, parse_constant=_constant, object_pairs_hook=_pairs)
        except (json.JSONDecodeError, ParseFault) as error:
            result = dict(status='unavailable', code='INVALID_INPUT', reason=str(error))
        else:
            return emit(expectation, state)
        print(json.dumps(result, ensure_ascii=True, allow_nan=False, separators=(',', ':')))
    else:
        raise SystemExit('Use no arguments for asserts or exactly one JSON state argument.')


def self_check():
    anchors = [(0, [0]), (65, [65]), (127, [127]), (128, [194,128]),
               (233, [195,169]), (2047, [223,191]), (2048, [224,160,128]),
               (29483, [231,140,171]), (65535, [239,191,191]),
               (65536, [240,144,128,128]), (129418, [240,159,166,138]),
               (1114111, [244,143,191,191])]
    for cp, storage in anchors:
        assert payload_groups(cp) == storage
        assert list(chr(cp).encode('utf-8', errors='strict')) == storage
        assert strict_decode(storage) == chr(cp)
    assert strict_decode([]) == ''
    assert strict_decode([239,187,191,0]) == '\ufeff\0'
    assert text_truth('Aé🦊')['offsets'] == [0,1,2]
    assert text_truth('👩\u200d💻')['bytes'] == [240,159,145,169,226,128,141,240,159,146,187]
    assert text_truth('🦊'*8)['units'] == 16
    assert decode_ids([512], 'byte', 1) == ''
    assert decode_ids([60,101,111,115,62], 'byte') == '<eos>'
    for bad in [[128], [192,128], [193,191], [224,128,128], [240,128,128,128],
                [237,160,128], [244,144,128,128], [245,128,128,128], [255],
                [195], [226,130], [240,159,166], [195,65], [0,True], [None], [-1], [256], [10**1000]]:
        try:
            strict_decode(bad)
        except Fault as error:
            assert error.code == 'INVALID_INPUT'
        else:
            raise AssertionError(bad)
    for state, code in [({'text':'\ud800','eos':0},'INVALID_INPUT'),
                        ({'text':'\udfff','eos':0},'INVALID_INPUT'),
                        ({'text':'a'*33+'\ud800','eos':0},'UNSUPPORTED_SIZE'),
                        ({'text':'🦊'*9,'eos':0},'UNSUPPORTED_SIZE'),
                        ({'text':'x','eos':True},'NONFINITE'),
                        ({'text':'x','eos':10**1000},'NONFINITE')]:
        try:
            validate(state, {'text':'','eos':0})
        except Fault as error:
            assert error.code == code
        else:
            raise AssertionError(state)
    for ids, kind, eos, limit in [([512], 'byte', 0, 8), ([], 'byte', 1, 8),
                                ([512,65], 'byte', 1, 8), ([512,512], 'byte', 1, 8),
                                ([256], 'byte', 0, 8), ([384], 'subword', 0, 0),
                                ([392], 'subword', 0, 8), ([56320], 'character', 0, 8),
                                ([1115136], 'character', 0, 8)]:
        try:
            decode_ids(ids, kind, eos, limit)
        except Fault:
            pass
        else:
            raise AssertionError((ids,kind,eos,limit))
    for limit in range(9):
        ids = [d['identifier'] for d in greedy(list(b'lower low'), limit)]
        assert ids == ([108,111,119,101,114,32,108,111,119] if limit == 0 else
                       [384,101,114,32,384] if limit == 1 else [385,32,384])
        assert decode_ids(ids, 'subword', 0, limit) == 'lower low'



# Serialization adapters bind the published inventory; values above remain native
# codec truth. No production code is imported or called to obtain expectations.
def utf16_units(cp):
    scalar(cp)
    if cp <= 0xFFFF:
        return [cp]
    high, low = divmod(cp-65536, 1024)
    return [55296+high, 56320+low]


def digits(cp, width):
    if width == 1:
        return [cp]
    return [cp // (64 ** (width-1))] + [(cp // (64 ** power)) % 64 for power in range(width-2, -1, -1)]


def encode_records(truth):
    records = []
    for i, cp in enumerate(truth['points']):
        offset, width = truth['byte_offsets'][i], truth['byte_widths'][i]
        units = utf16_units(cp)
        inputs = dict(scalarIndex=i, utf16Offset=truth['offsets'][i], utf16Width=len(units), codePoint=cp, unit0=units[0])
        if len(units) == 2:
            inputs['unit1'] = units[1]
        outputs = dict(byteOffset=offset, byteWidth=width)
        outputs.update({f'payload{j}': value for j, value in enumerate(digits(cp, width))})
        outputs.update({f'byte{j}': value for j, value in enumerate(truth['bytes'][offset:offset+width])})
        records.append(step(f'source_scalar_{i}', inputs, outputs))
    return records


def append_eos(ids, eos, prefix, records):
    if eos:
        records.append(step(f'{prefix}_eos', dict(index=len(ids), eos=eos), dict(id=EOS)))
        ids.append(EOS)


def decode_records(ids, kind, eos, limit, prefix, records):
    decoded = decode_ids(ids, kind, eos, limit)
    truth = text_truth(decoded)
    payload = without_eos(ids, eos)
    if kind == 'character':
        for i, identifier in enumerate(payload):
            cp = scalar(identifier-1024)
            units = utf16_units(cp)
            outputs = dict(codePoint=cp, utf16Width=len(units))
            outputs.update({f'unit{j}': value for j, value in enumerate(units)})
            records.append(step(f'{prefix}_inverse_{i}', dict(index=i, id=identifier), outputs))
    else:
        expansions = {identifier: list(storage) for identifier, _, storage in VOCAB[:limit]}
        offset = 0
        for i, identifier in enumerate(payload):
            storage = [identifier] if identifier <= 255 else expansions[identifier]
            outputs = dict(byteOffset=offset, byteWidth=len(storage))
            outputs.update({f'byte{j}': value for j, value in enumerate(storage)})
            records.append(step(f'{prefix}_expand_{i}', dict(index=i, id=identifier), outputs))
            offset += len(storage)
    if eos:
        records.append(step(f'{prefix}_strip_eos', dict(index=len(ids)-1, id=EOS), dict(stripped=1)))
    if kind != 'character':
        for i, cp in enumerate(truth['points']):
            offset, width = truth['byte_offsets'][i], truth['byte_widths'][i]
            inputs = dict(scalarIndex=i, byteOffset=offset, byteWidth=width)
            inputs.update({f'byte{j}': value for j, value in enumerate(truth['bytes'][offset:offset+width])})
            outputs = {}
            payloads = digits(cp, width)
            for j, value in enumerate(payloads):
                outputs[f'payload{j}'] = value
                # Native codec already established cp; prefixes are integer quotients.
                outputs[f'accumulator{j}'] = cp // (64 ** (width-1-j))
            units = utf16_units(cp)
            outputs.update(dict(codePoint=cp, utf16Width=len(units)))
            outputs.update({f'unit{j}': value for j, value in enumerate(units)})
            records.append(step(f'{prefix}_decode_{i}', inputs, outputs))
    return decoded, truth


def js_literal(value):
    return json.dumps(value, ensure_ascii=False, separators=(',', ':'))


def byte_labels(ids):
    return ['EOS (explicit control)' if identifier == EOS else f'byte {identifier}' for identifier in ids]


def byte_expansions(ids):
    return [js_literal([] if identifier == EOS else [identifier]) for identifier in ids]


def result(outputs, records, tensors, texts):
    outputs.update(flatten(records))
    return dict(status='defined', outputs=outputs, steps=records, tensors=tensors, texts=texts)


def nonempty_tensor(identifier, axis, values, provenance):
    if not values:
        return []
    return [tensor(identifier, axis, values, provenance)]

def expectation(state):
    if type(state) is not dict or set(state) != {'text'}:
        invalid('Provide exactly one text field for the Unicode helper query.')
    return text_truth(state['text'])


if __name__ == '__main__':
    command(expectation, self_check)
