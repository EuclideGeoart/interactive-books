"""Independent byte-pair mathematics; SOURCE ONLY, every assertion UNRUN.
Counter and tuple partitioning establish truth before serialization is adapted.
No canonical/NumPy imports, training execution, or generated expectations.
"""
from collections import Counter
from utf8_authority import Fault, EOS, finite_number, integers, invalid, text_truth, strict_decode

BOUND = 24
DEFAULT = dict(corpus='abab', text='ababab', merges=2, eos=0)


def truth24(text):
    if type(text) is not str:
        invalid('Expected an actual string.')
    if sum(2 if ord(c) > 65535 else 1 for c in text) > BOUND:
        raise Fault('UNSUPPORTED_SIZE', 'At most 24 UTF-16 units before decoding.')
    try:
        storage = text.encode('utf-8', errors='strict')
    except UnicodeEncodeError as error:
        raise Fault('INVALID_INPUT', 'Unpaired surrogate is invalid.') from error
    if len(storage) > BOUND:
        raise Fault('UNSUPPORTED_SIZE', 'At most 24 UTF-8 bytes.')
    return text_truth(text)


def validate(state):
    if type(state) is not dict or set(state) != set(DEFAULT):
        invalid('State must have exactly corpus, text, merges, eos.')
    if any(type(state[key]) is not str for key in ('corpus', 'text')):
        invalid('Both raw text fields must be actual strings.')
    result = dict(corpus=state['corpus'], text=state['text'])
    for key, upper in [('merges', 4), ('eos', 1)]:
        value = state[key]
        if not finite_number(value):
            raise Fault('NONFINITE', f'{key} must be an actual finite number.')
        if value != int(value) or not 0 <= value <= upper:
            invalid(f'{key} must be an integer from 0 to {upper}.')
        result[key] = int(value)
    return result, truth24(result['corpus']), truth24(result['text'])


def pair_counts(ids):
    """Adjacent windows overlap; independent combinatoric check is not a merge."""
    sequence = tuple(ids)
    counts = Counter(zip(sequence, sequence[1:]))
    assert all(n == sum(sequence[i:i+2] == pair for i in range(len(sequence)-1))
               for pair, n in counts.items())
    return counts


def replace(ids, pair, identifier):
    """Functional partition, distinct from a mutable in-place production scan.
    Each span is (old position, consumed width, emitted ID).
    """
    def partition(tail, position):
        if not tail:
            return ()
        width = 2 if tail[:2] == pair else 1
        emitted = identifier if width == 2 else tail[0]
        return ((position, width, emitted),) + partition(tail[width:], position+width)
    spans = partition(tuple(ids), 0)
    return [entry[2] for entry in spans], spans


def train(storage, budget):
    ids = integers(storage, 255, BOUND)
    if type(budget) is not int or not 0 <= budget <= 4:
        invalid('Budget must be an integer from zero to four.')
    expansions = {i: (i,) for i in range(256)}
    rules, rounds = [], []
    for rank in range(budget):
        counts = pair_counts(ids)
        if not counts:
            break
        winner = min(counts, key=lambda pair: (-counts[pair], pair))
        identifier = 256+rank
        expansion = expansions[winner[0]] + expansions[winner[1]]
        after, spans = replace(ids, winner, identifier)
        rule = dict(id=identifier, left=winner[0], right=winner[1], bytes=list(expansion))
        rounds.append(dict(before=list(ids), counts=counts, winner=winner,
                           after=list(after), spans=spans))
        rules.append(rule)
        expansions[identifier] = expansion
        ids = after
    return rules, ids, rounds


def encode(storage, rules):
    ids = integers(storage, 255, BOUND)
    expansions = validate_rules(rules)
    passes = []
    for rule in rules:
        after, spans = replace(ids, (rule['left'], rule['right']), rule['id'])
        passes.append(dict(before=list(ids), after=list(after), spans=spans))
        ids = after
    assert tuple(b for identifier in ids for b in expansions[identifier]) == tuple(storage)
    return ids, passes


def validate_rules(rules):
    if type(rules) is not list:
        invalid('Rules must be an actual list.')
    if len(rules) > 4:
        raise Fault('UNSUPPORTED_SIZE', 'At most four rules.')
    expansions = {i: (i,) for i in range(256)}
    seen = set()
    for rank, rule in enumerate(rules):
        if type(rule) is not dict or set(rule) != {'id', 'left', 'right', 'bytes'}:
            invalid('Each rule must contain its exact declared fields.')
        fields = integers([rule['id'], rule['left'], rule['right']], 259)
        identifier, left, right = fields
        if identifier != 256+rank or left not in expansions or right not in expansions:
            invalid('Rule IDs must be sequential and operands must precede them.')
        if (left, right) in seen:
            invalid('A pair cannot be defined twice.')
        expansion = expansions[left] + expansions[right]
        if len(expansion) > BOUND:
            raise Fault('UNSUPPORTED_SIZE', 'Rule expansion exceeds 24 bytes.')
        if integers(rule['bytes'], 255, BOUND) != list(expansion):
            invalid('Saved expansion must exactly concatenate its operands.')
        expansions[identifier] = expansion
        seen.add((left, right))
    return expansions


def decode(ids, rules, eos=0):
    expansions = validate_rules(rules)
    if type(eos) is not int or eos not in (0, 1):
        invalid('EOS flag must be zero or one.')
    payload = integers(ids, 512, BOUND+1)
    if eos:
        if not payload or payload[-1] != EOS or EOS in payload[:-1]:
            invalid('Exactly one EOS must be the required final ID.')
        payload = payload[:-1]
    elif EOS in payload:
        invalid('EOS forbidden when disabled.')
    if any(identifier not in expansions for identifier in payload):
        invalid('Unknown namespace or inactive merge ID.')
    storage = [b for identifier in payload for b in expansions[identifier]]
    if len(storage) > BOUND:
        raise Fault('UNSUPPORTED_SIZE', 'Decoded stream exceeds 24 bytes.')
    return strict_decode(storage), storage


def mathematical_state(state):
    state, corpus, target = validate(state)
    rules, corpus_ids, rounds = train(corpus['bytes'], state['merges'])
    ids, passes = encode(target['bytes'], rules)
    if state['eos']:
        ids.append(EOS)
    corpus_decoded, corpus_bytes = decode(corpus_ids, rules)
    target_decoded, target_bytes = decode(ids, rules, state['eos'])
    assert corpus_bytes == corpus['bytes'] and corpus_decoded == state['corpus']
    assert target_bytes == target['bytes'] and target_decoded == state['text']
    return dict(state=state, corpus=corpus, target=target, rules=rules,
                corpus_ids=corpus_ids, ids=ids, rounds=rounds, passes=passes,
                corpus_decoded=corpus_decoded, target_decoded=target_decoded,
                corpus_decoded_bytes=corpus_bytes, target_decoded_bytes=target_bytes)


def self_check():
    default = mathematical_state(DEFAULT)
    assert default['corpus_ids'] == [257] and default['ids'] == [257, 256]
    assert [r['bytes'] for r in default['rules']] == [[97,98], [97,98,97,98]]
    overlap = mathematical_state(DEFAULT | dict(corpus='aaaa', text='aaaa', merges=1))
    assert overlap['rounds'][0]['counts'][(97,97)] == 3
    assert overlap['ids'] == [256,256]
    assert sum(width == 2 for _,width,_ in overlap['rounds'][0]['spans']) == 2
    for corpus, pair, final in [('abba', (97,98), [256,98,97]),
                                ('bbaa', (97,97), [98,98,256])]:
        actual = mathematical_state(DEFAULT | dict(corpus=corpus, merges=1))
        assert actual['rounds'][0]['winner'] == pair
        assert actual['corpus_ids'] == final
    counter = mathematical_state(DEFAULT | dict(corpus='bc bc ab', text='abc', merges=4))
    assert [(r['left'],r['right']) for r in counter['rules']] == [(98,99),(256,32),(97,98),(257,257)]
    assert counter['ids'] == [97,256] and counter['corpus_ids'] == [259,258]
    assert counter['ids'] != [258,99]
    for budget in range(5):
        for eos in (0,1):
            for corpus in ('', 'a', 'abab', 'aaaa', 'bbaa', 'bc bc ab'):
                for text in ('', '\0', '\ufeffA', 'é', 'e\u0301', '猫', ' LOW low ', '<eos>', '🦊'*6):
                    actual = mathematical_state(dict(corpus=corpus,text=text,merges=budget,eos=eos))
                    assert len(actual['rules']) <= budget
                    assert decode(actual['ids'], actual['rules'], eos)[0] == text
                    assert actual['corpus_decoded'] == corpus
    for bad in [None, {}, [True], [1.5], [10**1000], [-1], [260], [384], [513], [256]]:
        try:
            decode(bad, [])
        except Fault:
            pass
        else:
            raise AssertionError(bad)


def boundary_self_check():
    """Deferred helper boundaries; exact builtins exclude custom getters/indexing."""
    def fails(call, code='INVALID_INPUT'):
        try:
            call()
        except Fault as error:
            assert error.code == code, (error.code, code)
        else:
            raise AssertionError('Invalid boundary accepted')
    rule = dict(id=256,left=97,right=98,bytes=[97,98])
    for rules in [None, [dict(rule, id=257)], [dict(rule, left=256)],
                  [dict(rule, right=257)], [dict(rule, bytes=[97])],
                  [dict(rule, extra=0)], [dict(rule, left=True)],
                  [rule, dict(id=257,left=97,right=98,bytes=[97,98])],
                  [dict(rule, id=384)], [dict(rule, left=10**1000)]]:
        fails(lambda: decode([], rules))
    fails(lambda: decode([], [rule]*5), 'UNSUPPORTED_SIZE')
    for ids,eos in [([],1),([512],0),([512,65],1),([65,512,512],1)]:
        fails(lambda: decode(ids, [], eos))
    for eos in (True, -1, 2, 10**1000):
        fails(lambda: decode([], [], eos))
    fails(lambda: decode([97]*26, []), 'UNSUPPORTED_SIZE')
    fails(lambda: decode([256]*13, [rule]), 'UNSUPPORTED_SIZE')
    for malformed in ([128],[192,128],[237,160,128],[244,144,128,128],[195]):
        fails(lambda: decode(malformed, []))
    assert decode([239,187,191,0], [])[0] == '\ufeff\0'
    assert decode([512], [], 1) == ('', [])
    assert decode([65.0], []) == ('A', [65])
    for key in DEFAULT:
        missing = DEFAULT.copy()
        del missing[key]
        fails(lambda: validate(missing))
    for key in ('corpus','text'):
        for bad in (None, True, 7, [], {}):
            fails(lambda: validate(DEFAULT | {key:bad}))
        fails(lambda: validate(DEFAULT | {key:'a'*25}), 'UNSUPPORTED_SIZE')
        fails(lambda: validate(DEFAULT | {key:'🦊'*7}), 'UNSUPPORTED_SIZE')
        fails(lambda: validate(DEFAULT | {key:'\ud800'}))
    for key in ('merges','eos'):
        for bad in (True, None, '1', float('inf'), float('nan'), 10**1000):
            fails(lambda: validate(DEFAULT | {key:bad}), 'NONFINITE')
    fails(lambda: validate(DEFAULT | dict(corpus='\ud800', eos=True)), 'NONFINITE')
    fails(lambda: validate(DEFAULT | dict(corpus='a'*25+'\ud800')), 'UNSUPPORTED_SIZE')
    fails(lambda: validate(DEFAULT | dict(corpus='\ud800', text='a'*25)))
    fails(lambda: validate(DEFAULT | dict(corpus='🦊'*7, text='\ud800')), 'UNSUPPORTED_SIZE')
    class TrappedList(list):
        def __getitem__(self, key):
            raise AssertionError('Getter-like index must not run')
    class TrappedDict(dict):
        def __getitem__(self, key):
            raise AssertionError('Getter-like field must not run')
    fails(lambda: decode(TrappedList([65]), []))
    fails(lambda: decode([], [TrappedDict(rule)]))
    fails(lambda: validate(TrappedDict(DEFAULT)))


if __name__ == '__main__':
    # Both owned entry paths expose the same no-arg asserts / one-JSON query.
    from iv39_integer import main
    main()
