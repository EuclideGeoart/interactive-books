"""IV51 complete ordered integer/bool public authority; SOURCE ONLY, UNRUN.

Independent mathematics precedes new A/B reads. Serialization binds the A2
inventory explicitly adopted by the human lead; never parses/imports a producer.
No query invokes a declared check leaf. All exact public copies are mandatory.
"""
from copy import deepcopy
from pathlib import Path
import importlib.util
import json
import sys

_spec = importlib.util.spec_from_file_location(
    '_iv51_independent_packing', Path(__file__).resolve().with_name('packing_authority.py'))
_p = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(_p)
_a = _p._a
Fault, require, exact = _p.Fault, _p.require, _p.exact
DEFAULT_STATE = _p.DEFAULT_STATE


def bind_public(m, record):
    """Bind all six step fields, ordered keys, aliases, tensors and texts."""
    _a.public_record_shape(record)
    require(len(record['steps']) <= 102 and len(record['tensors']) <= 128,
            'Complete IV51 record exceeds signed source caps.')
    w = _a.PublicWitness(record)
    raw, docs, active = m['state'], m['documents'], m['activeIDs']
    S, C, V = raw['blockSize'], 6 // raw['blockSize'], len(active)
    texts = dict(
        docA=raw['docA'], docB=raw['docB'],
        tokenizerPolicy='Two genuine IV39 calls, each with fixed corpus abab, requested merges and EOS off; both complete records are retained under docA_/docB_. No normalization, cropping or retokenization.',
        separatorPolicy='Append exactly one explicit EOS512 after each content stream. EOS is a real shifted target and does not itself forbid attention. PAD768 is physical storage only, outside the active classes.',
        contextPolicy=('Isolation: allow only valid causal keys in the same chunk and document; positionID is document-local. Each document first piece is given.' if raw['isolate'] else
                       'Concatenation: allow valid causal keys in the same chunk, including earlier documents; positionID is chunk-local. Within-chunk EOS to next-document first-piece targets may be included.'),
        targetPolicy='Five physical pairs i to i+1 are always retained. Cross-chunk, PAD and (when isolated) cross-document pairs are structurally masked; requested masks can only remove rows. targetRow -1 is metadata and is never gathered.',
        paddingPolicy='PAD query and key permissions are all false storage policy. No softmax is called; incorrectly querying such a row would meet the old FULLY_MASKED_ROW condition.',
        objectivePolicy='Integer packing and boolean permissions only: no neural forward, probabilities, NLL, objective, gradients, optimizer or training is computed. All-zero masks give a valid packing record with validTargets=0; IV52 must separately reject an undefined all-masked mean.',
        provenance='Authored toy documents; fixed authored corpus abab. Exact int32 arithmetic and boolean predicates, no random stream or external corpus.',
        modelVocabulary=[f'compact row {row}: public ID {identifier}' for row, identifier in enumerate(active)])
    w.step('setup', {key: raw[key] for key in _p.FIELDS[2:]},
           dict(slots=6, chunks=C, classCount=V, byteBound=2, tokenizerCalls=2, EOS=512, PAD=768),
           ('Declare the two-document packing policy',
            'slots=6; C=6/S; V=3+merges; two EOS-off tokenizers then two explicit EOS markers',
            'Validate all ten own data fields, both string types and all eight numeric domains before docA then docB Unicode/domain semantics. The tokenizer full-byte vocabulary differs from the restricted active classes.'))
    tokenizer_summary = {}
    for d, doc in enumerate(docs):
        prefix = _p.FIELDS[d]
        summary, old_texts = _p.bind_old_tokenizer(w, doc, prefix)
        tokenizer_summary.update(summary)
        texts.update(old_texts)
        n = len(doc['contentIDs'])
        w.step(prefix+'_append_eos', dict(docID=d, contentTokens=n, tokenizerEOS=0),
               dict(eosPosition=n, eosID=512, sequenceTokens=n+1),
               (prefix+': append one explicit document separator', 'sequenceIDs=[...actual EOS-off TargetIDs,512]',
                'The content IDs come from the genuine old tokenizer. Its EOS flag was zero; this separate append creates exactly one separator without retokenizing.'))
    w.tensor('ActiveIDs', [V], ['Class'], active,
             'Restricted prediction-class public IDs; PAD excluded; not the full tokenizer vocabulary.', 'int32', 0)
    for d, doc in enumerate(docs):
        prefix = _p.FIELDS[d]
        for suffix, axis, values, provenance in (
            ('ContentIDs', 'ContentPosition', doc['contentIDs'], 'Actual old EOS-off TargetIDs, copied without lookup or retokenization.'),
            ('SequenceIDs', 'DocumentPosition', doc['sequenceIDs'], 'Actual content IDs followed by exactly one explicit EOS512.')):
            w.tensor(prefix+'_'+suffix, [len(values)], [axis], values, provenance, 'int32', 0)
    slot_fields = (('SlotIDs', 'id'), ('SlotGlobalIndices', 'globalIndex'), ('SlotDocIDs', 'docID'),
                   ('SlotDocPositions', 'docPosition'), ('SlotChunkIDs', 'chunkID'),
                   ('SlotChunkPositions', 'chunkPosition'), ('SlotPositionIDs', 'positionID'), ('SlotValid', 'valid'))
    for i, slot in enumerate(m['slots']):
        outputs = {key: slot[key] for key in ('id', 'docID', 'docPosition', 'chunkID', 'chunkPosition', 'positionID')}
        outputs['valid'] = int(slot['valid'])
        w.step(f'slot_{i}', dict(globalIndex=i, packedTokens=m['packedTokens'], blockSize=S, isolate=raw['isolate']), outputs,
               (f'Store physical slot {i}',
                'chunkID=floor(i/S); chunkPosition=i%S; positionID=valid?(isolate?docPosition:chunkPosition):-1',
                'Copy the complete concatenated document streams in row-major order, then fill only the physical tail with PAD. Document and position sentinels -1 never name a token or a gather row.'))
    for identifier, field in slot_fields:
        w.tensor(identifier, [C, S], ['Chunk', 'Slot'], [slot[field] for slot in m['slots']],
                 'Six physical slots, row-major; actual document/chunk identities and declared position policy.',
                 'bool' if field == 'valid' else 'int32', 0)
    for q, (query, gates) in enumerate(zip(m['slots'], m['allowedGates'])):
        inputs = dict(globalQuery=q, chunkID=query['chunkID'], queryPosition=query['chunkPosition'],
                      queryID=query['id'], queryDocID=query['docID'], queryValid=int(query['valid']), isolate=raw['isolate'])
        outputs = {}
        for k, gate in enumerate(gates):
            inputs.update({f'key{k}GlobalIndex': gate['globalKey'], f'key{k}Position': gate['keyPosition'],
                           f'key{k}ID': gate['keyID'], f'key{k}DocID': gate['keyDocID'], f'key{k}Valid': int(gate['keyValid'])})
            outputs.update({f'key{k}Causal': int(gate['causal']), f'key{k}SameDoc': int(gate['sameDoc']),
                            f'key{k}IsolationGate': int(gate['isolationGate']), f'key{k}Allowed': int(gate['allowed'])})
        outputs.update(rowAllowed=sum(m['allowed'][q]), allowedRunning=m['allowedRunning'][q])
        w.step(f'allowed_{q}', inputs, outputs,
               (f'Save every key gate for global query {q}',
                'allowed=qValid AND kValid AND (localKey<=localQuery) AND (!isolate OR sameDoc)',
                'One grouped row retains all S local key operands and results, including future, cross-document and PAD failures. Chunk membership is fixed by construction; no key outside this chunk is inspected.'))
    w.tensor('Allowed', [C, S, S], ['Chunk', 'Query', 'Key'], [bit for row in m['allowed'] for bit in row],
             'Actual conjunction of both validity flags, local causality and the declared document gate. No attention probabilities computed.', 'bool', 0)
    identity_fields = (('ID', 'id'), ('DocID', 'docID'), ('DocPosition', 'docPosition'),
                       ('ChunkID', 'chunkID'), ('ChunkPosition', 'chunkPosition'), ('PositionID', 'positionID'))
    result_fields = ('inputValid', 'targetValid', 'sameChunk', 'sameDoc', 'isolationGate',
                     'structuralMask', 'effectiveMask', 'targetRow', 'validTargetsRunning')
    for i, row in enumerate(m['alignment']):
        inputs = dict(row=i, inputGlobalIndex=i, targetGlobalIndex=i+1,
                      isolate=raw['isolate'], requestedMask=row['requestedMask'])
        for suffix, field in identity_fields:
            inputs['input'+suffix], inputs['target'+suffix] = row['input'][field], row['target'][field]
        outputs = {key: int(row[key]) for key in result_fields}
        w.step(f'alignment_{i}', inputs, outputs,
               (f'Align physical input {i} with target {i+1}',
                'structural=inputValid*targetValid*sameChunk*isolationGate; effective=requestedMask*structural; running+=effective',
                'Keep the actual outside-chunk or cross-document target ID visible even when excluded. EOS can be a real target. PAD has targetRow -1 metadata, never a gather. Requested masks cannot restore a structurally excluded pair.'))
    alignment_provenance = 'All five physical shifted pairs, including excluded rows; copied saved operands and exact gate products.'
    for suffix, field in identity_fields:
        for prefix, side in (('Input', 'input'), ('Target', 'target')):
            w.tensor(prefix+suffix+'s', [5], ['PredictionRow'], [row[side][field] for row in m['alignment']],
                     alignment_provenance, 'int32', 0)
    w.tensor('RequestedMask', [5], ['PredictionRow'], [row['requestedMask'] for row in m['alignment']],
             alignment_provenance, 'int32', 0)
    for field in result_fields:
        identifier = 'TargetRows' if field == 'targetRow' else field[0].upper()+field[1:]
        w.tensor(identifier, [5], ['PredictionRow'], [row[field] for row in m['alignment']], alignment_provenance,
                 'int32' if field in ('targetRow', 'validTargetsRunning') else 'bool', 0)
    counts = {key: m[key] for key in ('packedTokens', 'paddingSlots', 'allowedCells', 'validTargets')}
    w.step('counts', dict(docASequenceTokens=len(docs[0]['sequenceIDs']), docBSequenceTokens=len(docs[1]['sequenceIDs']),
                          physicalSlots=6, predictionRows=5), counts,
           ('Finish the actual ascending-order integer reductions',
            'packedTokens=len(Asequence)+len(Bsequence); paddingSlots=6-packedTokens; allowedCells=sum(Allowed); validTargets=sum(EffectiveMask)',
            'Both sums accumulate actual saved cell/row results in row-major or ascending prediction-row order. validTargets is a metadata count, not a computed objective.'))
    w.step('finish', dict(tokenizerFrames=sum(len(doc['oldRecord']['steps']) for doc in docs),
                          tokenizerTensors=sum(len(doc['oldRecord']['tensors']) for doc in docs)),
           dict(tokenizerCalls=2, appendedEOS=2, neuralCalls=0, objectiveComputed=0),
           ('Retain every old record and disclose the computation boundary',
            'tokenizerCalls=2; appendedEOS=2; neuralCalls=0; objectiveComputed=0',
            'All tensors and six-field steps from both actual old tokenizers remain inspectable with unique scopes; no issuance history, hidden state, prediction or training claim exists.'))
    summary = dict(counts, merges=raw['merges'], blockSize=S, isolate=raw['isolate'], chunks=C,
                   classCount=V, byteBound=2, physicalSlots=6, predictionRows=5,
                   tokenizerCalls=2, appendedEOS=2, neuralCalls=0, objectiveComputed=0,
                   docAContentTokens=len(docs[0]['contentIDs']), docBContentTokens=len(docs[1]['contentIDs']),
                   frames=len(w.steps), tensorCount=len(w.tensors), **tokenizer_summary)
    w.finish(summary, texts)
    return dict(status='verified', chapter='IV-51', scope='complete-ordered-public-record',
                frames=len(w.steps), tensors=len(w.tensors))


def verify_record(state, record):
    """One whole-record verdict, or exact complete expected-fault verification."""
    try:
        m = _p.mathematics(state)
    except _p.SemanticFault as error:
        exact(record, _p.public_fault(error, state))
        return dict(status='verified-expected-fault', chapter='IV-51', code=error.code,
                    scope='complete-unavailable-record')
    return bind_public(m, record)


def source_self_check():
    """Explicit deferred CLI leaf; failures escape the query error handler."""
    assert __debug__, 'Assertions must be enabled.'
    _p.source_self_check()
    fixture = _a._rn.strict_json((Path(__file__).resolve().parents[2] /
                                 'fixtures/p13/iv51.json').read_text(encoding='utf-8'))
    for case in fixture['publicFaults']:
        state = DEFAULT_STATE | case['patch']
        report = verify_record(state, dict(status='unavailable', code=case['code'], reason=case['reason']))
        assert report['status'] == 'verified-expected-fault'
        try:
            verify_record(state, dict(status='unavailable', code=case['code'], reason=case['reason']+' changed'))
        except Fault:
            pass
        else:
            raise AssertionError('Mutated expected-fault prose accepted.')
    for source in fixture['invalidJSON']:
        try:
            _a._rn.strict_json(source)
        except (Fault, ValueError):
            pass
        else:
            raise AssertionError('Invalid JSON accepted.')


def check_record_mutations(state, record):
    """Parent may explicitly supply a full record later; no producer import here."""
    require(verify_record(state, record)['status'] == 'verified', 'Mutation probe needs a defined record.')
    paths = [('outputs', 'packedTokens'), ('outputs', 'setup_slots'),
             ('steps', 0, 'label'), ('steps', 0, 'equation'), ('steps', 0, 'explanation'),
             ('steps', 0, 'inputs', 'merges'), ('steps', 0, 'outputs', 'slots'),
             ('steps', 1, 'label'), ('steps', 1, 'equation'), ('steps', 1, 'explanation'),
             ('tensors', 0, 'provenance'), ('tensors', 0, 'precision'), ('tensors', 0, 'values', 0),
             ('tensors', 0, 'shape', 0), ('tensors', 0, 'axes', 0), ('tensors', 0, 'dtype'),
             ('texts', 'tokenizerPolicy'), ('texts', 'modelVocabulary', 0), ('texts', 'docA_trainingStop')]
    for path in paths:
        changed = deepcopy(record)
        target = changed
        for key in path[:-1]:
            target = target[key]
        value = target[path[-1]]
        target[path[-1]] = value+' changed' if type(value) is str else value+1
        try:
            verify_record(state, changed)
        except Fault:
            pass
        else:
            raise AssertionError('Mutated complete-record field accepted: '+repr(path))
    for key in ('outputs', 'texts'):
        changed = deepcopy(record)
        changed[key] = dict(reversed(list(changed[key].items())))
        try:
            verify_record(state, changed)
        except Fault:
            pass
        else:
            raise AssertionError('Mutated ordered root member accepted: '+key)


def cli(args=None):
    args = sys.argv[1:] if args is None else args
    if not args or args == ['--self-check']:
        # This leaf is deliberately outside every query exception handler.
        source_self_check()
        print('IV51 independent assertions complete')
        return 0
    try:
        require(len(args) == 2 and args[0] == '--verify', 'Use --verify JSON|- or --self-check.', 'INVALID_INPUT')
        request = _a._rn.strict_json(sys.stdin.read() if args[1] == '-' else args[1])
        require(type(request) is dict and set(request) == {'state', 'record'},
                'Provide exactly state and record.', 'INVALID_INPUT')
        report = verify_record(request['state'], request['record'])
    except (Fault, ValueError, TypeError, OverflowError, KeyError, IndexError, AttributeError) as error:
        report = dict(status='verification-failed', chapter='IV-51',
                      code=error.code if isinstance(error, Fault) else 'INVALID_INPUT', reason=str(error))
        print(json.dumps(report, allow_nan=False, ensure_ascii=True, separators=(',', ':')))
        return 1
    print(json.dumps(report, allow_nan=False, ensure_ascii=True, separators=(',', ':')))
    return 0


if __name__ == '__main__':
    sys.exit(cli())
