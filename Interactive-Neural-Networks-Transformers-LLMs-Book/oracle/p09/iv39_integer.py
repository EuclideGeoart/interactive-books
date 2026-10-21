"""IV39 independent native-codec/Counter authority. SOURCE ONLY — ALL UNRUN.
Serialization binds the owner's adopted FIRST inventory, never production math.
No production/NumPy imports and no generated fixtures.
"""
import json
from pathlib import Path
import sys
from bpe_authority import (DEFAULT, BOUND, mathematical_state, self_check as math_self_check,
                           boundary_self_check, truth24)
from utf8_authority import (Fault, EOS, step, encode_records, nonempty_tensor, js_literal,
                            result, digits, utf16_units)


def scalar_records(truth, prefix):
    records = []
    for i, cp in enumerate(truth['points']):
        offset, width = truth['byte_offsets'][i], truth['byte_widths'][i]
        inputs = dict(scalarIndex=i, byteOffset=offset, byteWidth=width)
        inputs.update({f'byte{j}': value for j,value in enumerate(truth['bytes'][offset:offset+width])})
        outputs = {}
        for j, value in enumerate(digits(cp, width)):
            outputs[f'payload{j}'] = value
            outputs[f'accumulator{j}'] = cp // 64**(width-1-j)
        units = utf16_units(cp)
        outputs.update(codePoint=cp, utf16Width=len(units))
        outputs.update({f'unit{j}': value for j,value in enumerate(units)})
        records.append(step(f'{prefix}_decode_{i}', inputs, outputs))
    return records


def expectation(state):
    truth = mathematical_state(state)
    s, corpus, source = truth['state'], truth['corpus'], truth['target']
    rules, rounds = truth['rules'], truth['rounds']
    records = [step('setup', dict(requestedMerges=s['merges'], eos=s['eos']),
                    dict(corpusUnits=corpus['units'], corpusScalars=len(corpus['points']),
                         utf16Units=source['units'], scalarCount=len(source['points']),
                         byteBound=BOUND, mergeBase=256, mergeBound=4, EOS=EOS))]
    for prefix, field in [('corpus',corpus), ('source',source)]:
        for record in encode_records(field):
            record['id'] = record['id'].replace('source_', f'{prefix}_', 1)
            records.append(record)
    tensors = []
    def save(identifier, axis, values, provenance):
        tensors.extend(nonempty_tensor(identifier, axis, list(values), provenance))
    for stem, field in [('Corpus',corpus), ('Source',source)]:
        for suffix, axis, values, provenance in [
            ('CodePoints','Scalars',field['points'],'Validated Unicode scalars in exact input order.'),
            ('UTF16Offsets','Scalars',field['offsets'],'Zero-based UTF-16 storage offset for each scalar.'),
            ('UTF16Widths','Scalars',field['widths'],'UTF-16 storage units consumed by each scalar.'),
            ('ByteOffsets','Scalars',field['byte_offsets'],'Zero-based UTF-8 byte offset for each scalar.'),
            ('ByteWidths','Scalars',field['byte_widths'],'Actual UTF-8 bytes emitted by each scalar.'),
            ('Bytes','Bytes',field['bytes'],'Manual UTF-8 encoding in source order, preserving all data.'),
        ]:
            save(stem+suffix, axis, values, provenance)
    def save_ids(identifier, values, provenance):
        save(identifier, 'Tokens', values, provenance)
    def pass_records(stage, rank, rule, saved):
        before, after, spans = saved['before'], saved['after'], saved['spans']
        stem = f'{"Train" if stage == "train" else "Encode"}R{rank}'
        save_ids(stem+'Before', before, 'Complete current token list before this nonoverlapping left-to-right pass.')
        for output_index, (position, consumed, identifier) in enumerate(spans):
            records.append(step(f'{stage}_replace_{rank}_{position}',
                dict(rank=rank, position=position, inputLength=len(before), left=rule['left'],
                     right=rule['right'], newID=rule['id'], currentID=before[position],
                     nextID=before[position+1] if position+1 < len(before) else -1,
                     outputLength=output_index),
                dict(matched=int(consumed == 2), id=identifier, consumed=consumed,
                     nextPosition=position+consumed, outputLength=output_index+1)))
        save_ids(stem+'After', after, 'Complete actual output token list after this rank; no padding or truncation.')
    save_ids('TrainInitialIDs', corpus['bytes'], 'Initial training byte IDs, one ID for each actual corpus byte.')
    expansions = {i:[i] for i in range(256)}
    for rank, saved in enumerate(rounds):
        before, counts, rule = saved['before'], saved['counts'], rules[rank]
        # Prefix cardinalities supply every increment independently of a mutable counter.
        pairs = list(zip(before,before[1:]))
        for position, pair in enumerate(pairs):
            count_before = sum(previous == pair for previous in pairs[:position])
            records.append(step(f'train_count_{rank}_{position}',
                dict(rank=rank,position=position,left=pair[0],right=pair[1],countBefore=count_before),
                dict(countAfter=count_before+1,distinctPairs=len(set(pairs[:position+1])))))
        candidates = sorted(counts)
        for suffix, values, provenance in [
            ('Left',[p[0] for p in candidates],'Numeric tuple order: left ID, then right ID; aligned candidate columns.'),
            ('Right',[p[1] for p in candidates],'Right ID in the same sorted candidate order.'),
            ('Frequency',[counts[p] for p in candidates],'Actual adjacent-pair frequency, including overlapping occurrences.'),
        ]:
            save(f'TrainR{rank}Candidate{suffix}', 'Candidates', values, provenance)
        for j, pair in enumerate(candidates):
            previous = min(candidates[:j],key=lambda p:(-counts[p],p)) if j else None
            best = min(candidates[:j+1],key=lambda p:(-counts[p],p))
            previous_frequency = counts[previous] if previous is not None else 0
            records.append(step(f'train_compare_{rank}_{j}',
                dict(candidateIndex=j,left=pair[0],right=pair[1],frequency=counts[pair],
                     bestLeft=previous[0] if previous else -1,bestRight=previous[1] if previous else -1,
                     bestFrequency=previous_frequency),
                dict(take=int(best == pair),frequencyGreater=int(counts[pair]>previous_frequency),
                     frequencyEqual=int(counts[pair]==previous_frequency),
                     lexSmaller=int(previous is not None and pair < previous),
                     bestLeft=best[0],bestRight=best[1],bestFrequency=counts[best])))
        pair = saved['winner']
        records.append(step(f'train_select_{rank}',dict(rank=rank,currentLength=len(before),candidateCount=len(candidates)),
                            dict(id=rule['id'],left=pair[0],right=pair[1],frequency=counts[pair])))
        left, right = expansions[pair[0]], expansions[pair[1]]
        inputs = dict(id=rule['id'],left=pair[0],right=pair[1],leftWidth=len(left),rightWidth=len(right))
        inputs.update({f'leftByte{j}':v for j,v in enumerate(left)})
        inputs.update({f'rightByte{j}':v for j,v in enumerate(right)})
        outputs = dict(byteWidth=len(rule['bytes']))
        outputs.update({f'byte{j}':v for j,v in enumerate(rule['bytes'])})
        records.append(step(f'train_rule_{rank}',inputs,outputs))
        expansions[rule['id']] = list(rule['bytes'])
        pass_records('train',rank,rule,saved)
    if len(rules) < s['merges']:
        records.append(step('train_stop',dict(rank=len(rules),length=len(truth['corpus_ids']),requestedMerges=s['merges']),dict(actualMerges=len(rules))))
    save_ids('CorpusIDs',truth['corpus_ids'],'Final learned corpus token IDs; corpus training never contains EOS.')
    for identifier, key, provenance in [
        ('RuleIDs','id','Learned IDs in ascending rank, ID=256+rank.'),
        ('RuleLeft','left','Left operand ID for each learned rank.'),
        ('RuleRight','right','Right operand ID for each learned rank.'),
    ]:
        save(identifier,'Rules',[rule[key] for rule in rules],provenance)
    for rule in rules:
        save(f'Rule{rule["id"]}Bytes','Bytes',rule['bytes'],'Actual concatenated operand bytes; the piece alone need not be valid UTF-8.')
    save_ids('EncodeInitialIDs',source['bytes'],'Initial target byte IDs before any ranked application.')
    for rank, saved in enumerate(truth['passes']):
        pass_records('encode',rank,rules[rank],saved)
    ids = truth['ids']
    if s['eos']:
        records.append(step('target_eos',dict(index=len(ids)-1,eos=s['eos']),dict(id=EOS)))
    save_ids('TargetIDs',ids,'Final target token IDs after all learned ranks, then optional unique EOS tail.')
    def decode_records(prefix, token_ids, decoded, eos):
        offset = 0
        content = token_ids[:-1] if eos else token_ids
        for i, identifier in enumerate(content):
            storage = expansions[identifier]
            outputs = dict(byteOffset=offset,byteWidth=len(storage))
            outputs.update({f'byte{j}':v for j,v in enumerate(storage)})
            records.append(step(f'{prefix}_expand_{i}',dict(index=i,id=identifier),outputs))
            offset += len(storage)
        if eos:
            records.append(step(f'{prefix}_strip_eos',dict(index=len(token_ids)-1,id=EOS),dict(stripped=1)))
        records.extend(scalar_records(truth24(decoded),prefix))
    decode_records('corpus',truth['corpus_ids'],truth['corpus_decoded'],0)
    decode_records('target',ids,truth['target_decoded'],s['eos'])
    corpus_equal = int(truth['corpus_decoded'] == s['corpus'])
    equal = int(truth['target_decoded'] == s['text'])
    records.append(step('roundtrip',
        dict(corpusOriginalUnits=corpus['units'],corpusDecodedUnits=truth24(truth['corpus_decoded'])['units'],
             corpusDecodedByteCount=len(truth['corpus_decoded_bytes']),originalUnits=source['units'],
             decodedUnits=truth24(truth['target_decoded'])['units'],decodedByteCount=len(truth['target_decoded_bytes'])),
        dict(corpusTokens=len(truth['corpus_ids']),tokenCount=len(ids),corpusEqual=corpus_equal,equal=equal)))
    save('CorpusDecodedBytes','Bytes',truth['corpus_decoded_bytes'],'Actual final corpus ID expansions passed to strict UTF-8 decoding.')
    save('TargetDecodedBytes','Bytes',truth['target_decoded_bytes'],'Actual final target ID expansions passed to strict UTF-8 decoding.')
    def labels(token_ids):
        return ['ID 512: EOS (explicit control), bytes []' if i == EOS else f'ID {i}, bytes {js_literal(expansions[i])}' for i in token_ids]
    def expansion_labels(token_ids):
        return [js_literal([] if i == EOS else expansions[i]) for i in token_ids]
    rule_ids = [rule['id'] for rule in rules]
    texts = dict(corpus=s['corpus'],input=s['text'],corpusDecoded=truth['corpus_decoded'],decoded=truth['target_decoded'],
        corpusLabels=labels(truth['corpus_ids']),corpusExpansions=expansion_labels(truth['corpus_ids']),
        targetLabels=labels(ids),targetExpansions=expansion_labels(ids),ruleLabels=labels(rule_ids),ruleExpansions=expansion_labels(rule_ids),
        trainingStop='Zero merges requested: no training round or pair selection occurs.' if s['merges'] == 0 else
          'Stopped early: fewer than two current training tokens remain.' if len(rules) < s['merges'] else 'Requested merge budget completed.')
    outputs = dict(corpusBytes=len(corpus['bytes']),byteCount=len(source['bytes']),actualMerges=len(rules),tokenCount=len(ids),
                   requestedMerges=s['merges'],corpusTokens=len(truth['corpus_ids']),eos=s['eos'],byteBound=BOUND,
                   vocabularyItems=257+len(rules),corpusEqual=corpus_equal,equal=equal)
    assert len(records) <= 149+94*len(rules)-3*len(rules)*(len(rules)-1)//2 <= 507
    return result(outputs,records,tensors,texts)


def self_check():
    assert __debug__, 'Assertions must be enabled: use Python -E without -O.'
    math_self_check()
    boundary_self_check()
    fixture = json.loads((Path(__file__).resolve().parents[2] / 'fixtures/p09/iv39.json').read_text(encoding='utf-8'))
    assert fixture['defaultState'] == DEFAULT
    for case in fixture['cases']:
        state = DEFAULT | case['patch']
        actual = expectation(state)
        values = {t['id']:t['values'] for t in actual['tensors']}
        if "stepCount" in case:
            assert len(actual["steps"]) == case["stepCount"]
        if "tensorCount" in case:
            assert len(actual["tensors"]) == case["tensorCount"]
        for key, name in [('corpusBytes','CorpusBytes'),('bytes','SourceBytes'),('corpusIDs','CorpusIDs'),('ids','TargetIDs')]:
            if key in case:
                assert values.get(name,[]) == case[key], case['id']
        if 'summary' in case:
            assert list(actual['outputs'].values())[:4] == case['summary'], case['id']
        if 'rules' in case:
            assert list(zip(values.get('RuleLeft',[]),values.get('RuleRight',[]))) == [tuple(p) for p in case['rules']], case['id']
        if 'expansions' in case:
            assert [values[f'Rule{256+r}Bytes'] for r in range(len(case['expansions']))] == case['expansions']
        for r, saved in enumerate(case.get('rounds',[])):
            assert values[f'TrainR{r}Before'] == saved['before']
            assert values[f'TrainR{r}After'] == saved['after']
            assert list(zip(values[f'TrainR{r}CandidateLeft'],values[f'TrainR{r}CandidateRight'],values[f'TrainR{r}CandidateFrequency'])) == [tuple(p) for p in saved['pairs']]
        for r, ids in enumerate(case.get('passes',[])):
            assert values.get(f'EncodeR{r}After',[]) == ids
        assert actual['texts']['decoded'] == state['text']
        assert actual['texts']['corpusDecoded'] == state['corpus']
    for case in fixture['badPatches']:
        try:
            expectation(DEFAULT | case['patch'])
        except Fault as error:
            assert error.code == case['code']
        else:
            raise AssertionError(case)
    for merges in range(5):
        for corpus in ('','a','abab','bc bc ab','a'*24,'abcdefghijklmnopqrstuvwx'):
            for eos in (0,1):
                actual = expectation(dict(corpus=corpus,text='abcdefghijklmnopqrstuvwx',merges=merges,eos=eos))
                k = actual['outputs']['actualMerges']
                assert len(actual['steps']) <= fixture['allKStepCaps'][k] <= 507


def main():
    if len(sys.argv) == 1:
        self_check()
        print('Independent p09b assert self-checks complete.')
    elif len(sys.argv) == 2:
        try:
            actual = expectation(json.loads(sys.argv[1]))
        except Fault as error:
            actual = dict(status='unavailable',code=error.code,reason=str(error))
        print(json.dumps(actual,ensure_ascii=True,allow_nan=False,separators=(',',':')))
    else:
        raise SystemExit('Use no arguments for asserts or exactly one JSON state argument.')


if __name__ == '__main__':
    main()
