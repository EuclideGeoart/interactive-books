"""IV51 independent exact packing mathematics; SOURCE ONLY, entirely UNRUN.

Boole the 2nd's saved FIRST predates new A/B reads. D2 preserves that paper.
Native strict codecs and the old independent Counter BPE establish truth;
no canonical/producer import, TS parser, NumPy or neural computation is used.
Internal semantic faults identify field/stage, not adopted public fault prose.
Final public binding in iv51_exact.py follows explicit owner adoption of A2.
"""
from itertools import accumulate
from pathlib import Path
import importlib.util
import math

_spec = importlib.util.spec_from_file_location(
    '_p13_readonly_independent_cache',
    Path(__file__).resolve().parents[1] / 'p12/cache_authority.py')
_a = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(_a)
Fault, require, exact = _a.Fault, _a.require, _a.exact
EOS, PAD = 512, 768
PUBLIC = (97, 98, EOS, 256, 257)
FIELDS = ('docA', 'docB', 'merges', 'blockSize', 'isolate', 'm0', 'm1', 'm2', 'm3', 'm4')
DEFAULT_STATE = dict(docA='ab', docB='ba', merges=0, blockSize=6,
                     isolate=1, m0=1, m1=1, m2=1, m3=1, m4=1)


class SemanticFault(Fault):
    """Independent predicate witness; its prose is NOT a public reason binding."""
    def __init__(self, code, field, stage):
        super().__init__(code, field+': '+stage)
        self.field, self.stage = field, stage


def raw_state(state):
    """Exact builtins are the JSON analogue of descriptor-first raw validation.

    JSON has no accessors/prototypes/symbols. Those require parent-owned TS
    boundary sources; never claim their validation from a JSON oracle query.
    Both string types precede every numeric domain and all document semantics.
    """
    if type(state) is not dict:
        raise SemanticFault('INVALID_INPUT', 'state', 'plain-object')
    if any(type(key) is not str for key in state) or set(state) != set(FIELDS):
        raise SemanticFault('INVALID_INPUT', 'state', 'own-fields')
    for key in FIELDS[:2]:
        if type(state[key]) is not str:
            raise SemanticFault('INVALID_INPUT', key, 'string-type')
    raw = {key: state[key] for key in FIELDS[:2]}
    for key in FIELDS[2:]:
        value = state[key]
        if type(value) not in (int, float) or (type(value) is float and not math.isfinite(value)):
            raise SemanticFault('NONFINITE', key, 'finite-number')
        allowed = (0, 1, 2) if key == 'merges' else (3, 6) if key == 'blockSize' else (0, 1)
        # Compare before conversion: finite arbitrary-size ints fail the domain.
        if value not in allowed:
            raise SemanticFault('INVALID_INPUT', key, 'numeric-domain')
        raw[key] = int(value)
    return raw


def document_truth(text, merges, field):
    """Raw-validated private inputs: outer units, strict codec, bytes, alphabet, empty."""
    units = text.encode('utf-16-le', errors='surrogatepass')
    if len(units) // 2 > 2:
        raise SemanticFault('UNSUPPORTED_SIZE', field, 'utf16-bound')
    try:
        # A JSON spelling of a valid surrogate pair has the same UTF-16 words
        # as its scalar spelling. Native decoding preserves that JS distinction.
        decoded = units.decode('utf-16-le', errors='strict')
        storage = decoded.encode('utf-8', errors='strict')
    except (UnicodeDecodeError, UnicodeEncodeError) as error:
        raise SemanticFault('INVALID_INPUT', field, 'strict-surrogates') from error
    if len(storage) > 2:
        raise SemanticFault('UNSUPPORTED_SIZE', field, 'utf8-bound')
    if any(byte not in (97, 98) for byte in storage):
        raise SemanticFault('UNAVAILABLE', field, 'alphabet')
    if not storage:
        raise SemanticFault('UNAVAILABLE', field, 'empty')
    # This old independent loader uses native strict codec + Counter/functional
    # partitions, restoring every temporarily occupied bare sys.modules name.
    _, record = _a._old.tokenizer_record(dict(text=text, merges=merges))
    content = list(_a._rn.tensor_values(record, 'TargetIDs'))
    exact(_a._rn.tensor_values(record, 'SourceBytes'), list(storage), field+'.native-bytes')
    require(all(identifier in PUBLIC[:3+merges] and identifier != EOS for identifier in content),
            'Old independent EOS-off tokenizer emitted an inactive/control ID.')
    require(len(content) in (1, 2), 'Two-byte nonempty document must have one or two content IDs.')
    return dict(text=text, bytes=list(storage), contentIDs=content,
                sequenceIDs=content+[EOS], oldRecord=record)


def mathematics(state):
    """Exact semantic evidence, explicitly not a complete public verification."""
    raw = raw_state(state)
    # Preserve fault priority and the two separate old independent records.
    docs = [document_truth(raw[key], raw['merges'], key) for key in FIELDS[:2]]
    active = list(PUBLIC[:3+raw['merges']])
    real = [(identifier, doc, position) for doc, source in enumerate(docs)
            for position, identifier in enumerate(source['sequenceIDs'])]
    S, isolated = raw['blockSize'], raw['isolate'] == 1
    slots = []
    for i in range(6):
        valid = i < len(real)
        identifier, doc, position = real[i] if valid else (PAD, -1, -1)
        chunk, local = divmod(i, S)
        slots.append(dict(globalIndex=i, id=identifier, docID=doc, docPosition=position,
                          chunkID=chunk, chunkPosition=local, valid=valid,
                          positionID=(position if isolated else local) if valid else -1))
    gates = []
    for query in slots:
        row = []
        for key in slots[query['chunkID']*S:(query['chunkID']+1)*S]:
            causal = key['chunkPosition'] <= query['chunkPosition']
            same_doc = query['docID'] == key['docID']
            isolation_gate = not isolated or same_doc
            permit = query['valid'] and key['valid'] and causal and isolation_gate
            row.append(dict(globalKey=key['globalIndex'], keyPosition=key['chunkPosition'],
                            keyID=key['id'], keyDocID=key['docID'], keyValid=key['valid'],
                            causal=causal, sameDoc=same_doc, isolationGate=isolation_gate,
                            allowed=permit))
        gates.append(row)
    permissions = [[cell['allowed'] for cell in row] for row in gates]
    allowed_running = list(accumulate(sum(row) for row in permissions))
    alignment = []
    running = 0
    for i, (left, right) in enumerate(zip(slots, slots[1:])):
        same_chunk, same_doc = left['chunkID'] == right['chunkID'], left['docID'] == right['docID']
        isolation_gate = not isolated or same_doc
        structural = left['valid'] and right['valid'] and same_chunk and isolation_gate
        requested = raw[f'm{i}']
        effective = bool(requested) and structural
        running += int(effective)
        alignment.append(dict(row=i, input=left, target=right, requestedMask=requested,
                              inputValid=left['valid'], targetValid=right['valid'],
                              sameChunk=same_chunk, sameDoc=same_doc, isolationGate=isolation_gate,
                              structuralMask=structural, effectiveMask=effective,
                              targetRow=active.index(right['id']) if right['valid'] else -1,
                              validTargetsRunning=running))
    return dict(scope='independent-semantic-evidence-only', state=raw, documents=docs,
                activeIDs=active, slots=slots, allowedGates=gates, allowed=permissions,
                allowedRunning=allowed_running, alignment=alignment,
                packedTokens=len(real), paddingSlots=6-len(real),
                allowedCells=allowed_running[-1], validTargets=running)


def bind_old_tokenizer(witness, document, prefix):
    """Complete old six-field steps/tensors; caller still owns final root binding.

    Never accept the old three-field private projection as the public contract.
    All labels/equations/explanations come from the reviewed old metadata table.
    No new A ordering/prose is adopted by this helper.
    """
    record = document['oldRecord']
    for step in record['steps']:
        witness.step(prefix+'_'+step['id'], step['inputs'], step['outputs'],
                     _a.text_prose(step['id'], step['inputs']))
    witness.extend_tensors(record['tensors'], prefix+'_',
                           'Actual '+prefix+' IV39 call; fixed corpus abab, EOS off. ')
    # Keep all old summaries and texts, not a narrowed projection claim.
    summary_names = _a.TOKENIZER_SUMMARY
    return ({prefix+'_'+key: record['outputs'][key] for key in summary_names},
            {prefix+'_'+key: value for key, value in record['texts'].items()})


def source_self_check():
    """Deferred explicit leaf; no old/new declared check leaf is called here."""
    assert __debug__, 'Assertions must be enabled.'
    fixture = _a._rn.strict_json((Path(__file__).resolve().parents[2] /
                                 'fixtures/p13/iv51.json').read_text(encoding='utf-8'))
    exact(fixture['defaultState'], DEFAULT_STATE)
    for case in fixture['packingCases']:
        m = mathematics(DEFAULT_STATE | case['patch'])
        actual = dict(slotIDs=[slot['id'] for slot in m['slots']],
                      docIDs=[slot['docID'] for slot in m['slots']],
                      docPositions=[slot['docPosition'] for slot in m['slots']],
                      positionIDs=[slot['positionID'] for slot in m['slots']],
                      targetRows=[row['targetRow'] for row in m['alignment']],
                      effective=[int(row['effectiveMask']) for row in m['alignment']],
                      allowedCells=m['allowedCells'], validTargets=m['validTargets'])
        for key, value in case['expect'].items():
            exact(actual[key], value, case['id']+'.'+key)
        if 'allowedRows' in case:
            exact([''.join(str(int(bit)) for bit in row) for row in m['allowed']],
                  case['allowedRows'], case['id']+'.allowedRows')
        for row in m['alignment']:
            assert row['effectiveMask'] <= row['structuralMask']
            assert row['structuralMask'] <= row['sameChunk']
        for i, slot in enumerate(m['slots']):
            if not slot['valid']:
                assert slot['id'] == PAD and slot['positionID'] == -1
                assert not any(m['allowed'][i])
        # Every single requested bit can only remove its saved structural bit.
        for i in range(5):
            masked = mathematics(DEFAULT_STATE | case['patch'] | {f'm{i}': 0})
            assert masked['validTargets'] == m['validTargets']-int(m['alignment'][i]['effectiveMask'])
    for case in fixture['semanticFaults']:
        try:
            mathematics(DEFAULT_STATE | case['patch'])
        except SemanticFault as error:
            exact([error.code, error.field, error.stage], case['expect'], case['id'])
        else:
            raise AssertionError('Expected semantic fault: '+case['id'])
    for key in FIELDS[2:]:
        for value in (True, None, '1', [], {}, float('nan'), float('inf'), -float('inf')):
            try:
                raw_state(DEFAULT_STATE | {key: value})
            except SemanticFault as error:
                assert (error.code, error.field, error.stage) == ('NONFINITE', key, 'finite-number')
            else:
                raise AssertionError('Non-numeric/nonfinite value accepted: '+key)
        try:
            raw_state(DEFAULT_STATE | {key: 10**1000})
        except SemanticFault as error:
            assert error.code == 'INVALID_INPUT' and error.field == key
        else:
            raise AssertionError('Huge finite integer accepted: '+key)
    for key in FIELDS:
        missing = dict(DEFAULT_STATE)
        del missing[key]
        try:
            raw_state(missing)
        except SemanticFault as error:
            assert error.stage == 'own-fields'
        else:
            raise AssertionError('Missing field accepted: '+key)
    # Getter-like dict subclasses must be rejected without invoking __getitem__.
    class TrappedDict(dict):
        def __getitem__(self, key):
            raise AssertionError('Trapped getter must not run.')
    try:
        raw_state(TrappedDict(DEFAULT_STATE))
    except SemanticFault as error:
        assert error.stage == 'plain-object'
    else:
        raise AssertionError('Dict subclass accepted.')


def public_fault(error, state):
    """Owner-adopted A2 reason literals; native codec still decides the fault."""
    field, stage = error.field, error.stage
    if stage == 'plain-object':
        reason = 'state must be a plain object.'
    elif stage == 'own-fields':
        reason = 'state must have exactly docA, docB, merges, blockSize, isolate, m0, m1, m2, m3, m4 as own fields.'
    elif stage == 'string-type':
        reason = field+' must be an actual string, without coercion.'
    elif stage == 'finite-number':
        reason = field+' must be an actual finite number.'
    elif stage == 'numeric-domain':
        reason = ('merges must be an integer from 0 to 2.' if field == 'merges' else
                  'blockSize must be 3 or 6.' if field == 'blockSize' else
                  field+' must be numeric 0 or 1.')
    elif stage == 'utf16-bound':
        reason = field+': more than 2 UTF-16 units necessarily exceeds this 2-byte field.'
    elif stage == 'strict-surrogates':
        # Native UTF-16 diagnostics locate the first malformed code unit. This
        # only formats the adopted message; no second surrogate parser decides it.
        failure = error.__cause__
        require(isinstance(failure, UnicodeDecodeError), 'Missing native UTF-16 fault evidence.')
        offset = failure.start // 2
        units = state[field].encode('utf-16-le', errors='surrogatepass')
        word = int.from_bytes(units[2*offset:2*offset+2], 'little')
        kind = 'high' if 0xD800 <= word <= 0xDBFF else 'low'
        reason = f'{field}: Unpaired {kind} surrogate at UTF-16 offset {offset}.'
    elif stage == 'utf8-bound':
        reason = field+': the actual UTF-8 encoding exceeds 2 bytes; shorten this field explicitly.'
    elif stage == 'alphabet':
        reason = field+': only raw a/b letters are supported; no trimming or normalization is performed.'
    elif stage == 'empty':
        reason = field+': provide a nonempty document; its first content piece is given.'
    else:
        raise Fault('INVALID_WITNESS', 'Unknown independent semantic fault stage.')
    return dict(status='unavailable', code=error.code, reason=reason)
