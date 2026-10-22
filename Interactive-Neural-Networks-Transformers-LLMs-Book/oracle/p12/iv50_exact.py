"""IV50 exact planner and independent public witness; SOURCE ONLY, UNRUN.

FIRST mathematics predates new A/B reads (B_MATH_REVIEW.md). Only the old
independent cache authority is loaded; no producer/canonical module is imported.
"""
from fractions import Fraction
from pathlib import Path
import importlib.util
import json
import math
import sys

_spec = importlib.util.spec_from_file_location(
    '_iv50_independent_cache', Path(__file__).resolve().with_name('cache_authority.py'))
_a = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(_a)
Fault, require, exact, precision = _a.Fault, _a.require, _a.exact, _a.precision

FIELDS = ('B', 'L', 'Hkv', 'T', 'Dk', 'Dv', 'bits', 'editKind', 'delta')
DEFAULT_STATE = dict(B=1, L=1, Hkv=1, T=2, Dk=2, Dv=2, bits=64, editKind=0, delta=0.5)
PARAMETERS = dict(
    merges=0, e00=1, e01=0, e10=0, e11=1, e20=0, e21=0,
    e30=0.5, e31=0.5, e40=1, e41=1,
    u00=1, u01=0, u02=0, u03=0, u04=0,
    u10=0, u11=1, u12=0, u13=0, u14=0,
    b0=0, b1=0, b2=0, b3=0, b4=0)
MODEL_FAULT = ('UNAVAILABLE', 'CACHE_MODEL_MISMATCH: all 26 numeric parameters must agree under numeric ===.')
PREFIX_FAULT = ('UNAVAILABLE', 'CACHE_PREFIX_MISMATCH: the requested ordered prefix must equal cache.ids.')
POSITION_FAULT = ('INVALID_INPUT', 'CACHE_POSITION_MISMATCH: positions must be exact ordered integers 0..N-1.')


def raw_state(state):
    """JSON analogue of the descriptor-first exact-nine-field raw boundary.

    JSON cannot carry JS descriptors/prototypes/symbols; their actual checks
    remain a TS source/test obligation. No int conversion precedes validation.
    """
    if type(state) is not dict:
        raise Fault('INVALID_INPUT', 'Provide a plain object with exactly the nine IV50 data fields.')
    if any(type(key) is not str for key in state) or set(state) != set(FIELDS):
        raise Fault('INVALID_INPUT', 'Provide every IV50 own field and no extra or symbol fields.')
    raw = {}
    limits = dict(B=(1, 4), L=(1, 64), Hkv=(1, 32), T=(0, 8192), Dk=(1, 256), Dv=(1, 256))
    for key in FIELDS:
        value = state[key]
        if type(value) not in (int, float):
            raise Fault('NONFINITE', key+' must be finite.')
        if type(value) is float and not math.isfinite(value):
            raise Fault('NONFINITE', key+' must be finite.')
        if key in limits:
            low, high = limits[key]
            if (type(value) is float and not value.is_integer()) or not low <= value <= high:
                raise Fault('INVALID_INPUT', f'{key} must be an integer from {low} to {high}.')
        elif key == 'bits':
            if value not in (8, 16, 32, 64):
                raise Fault('INVALID_INPUT', 'bits must be one of 8, 16, 32, 64.')
        elif key == 'editKind':
            if (type(value) is float and not value.is_integer()) or not 0 <= value <= 5:
                raise Fault('INVALID_INPUT', 'editKind must be an integer from 0 to 5.')
        elif not -1 <= value <= 1:
            raise Fault('INVALID_INPUT', 'delta must be between -1 and 1, including when inactive.')
        # Domain bounds precede conversion: arbitrary-size built-in ints are
        # finite out-of-domain inputs, not overflowing binary64 conversions.
        raw[key] = float(value)
    return raw


def planner(raw):
    """Integer/Fraction truth, bounded scalar work; never allocate by T/B/H/L."""
    B, L, H, T, Dk, Dv, bits = (int(raw[key]) for key in FIELDS[:7])
    factor = B*L*H
    keys, values = factor*T*Dk, factor*T*Dv
    elements = keys+values
    payload_bits = elements*bits
    payload_bytes = Fraction(payload_bits, 8)
    per_token = Fraction(factor*(Dk+Dv)*bits, 8)
    next_bytes = payload_bytes+per_token
    Tk = T+1
    return dict(batchLayers=B*L, factor=factor, oldHeadRows=factor*T,
                KElements=keys, VElements=values,
                payloadElements=elements, payloadBits=payload_bits, payloadBytes=int(payload_bytes),
                featureWidth=Dk+Dv, elementsPerToken=factor*(Dk+Dv),
                bitsPerToken=factor*(Dk+Dv)*bits, bytesPerToken=int(per_token),
                nextPayloadBytes=int(next_bytes), nextPayloadBits=int(next_bytes)*8,
                Tk=Tk, nextSquare=Tk*Tk,
                cachedScoreCells=factor*Tk, fullScoreCells=factor*Tk*Tk,
                cachedProjectedHeadRows=factor, fullProjectedHeadRows=factor*Tk)


def probe_policy(raw):
    """Compute target with independent exact-Fraction RN, then test identity.

    The asymmetry around1 follows adjacent binades, not a tolerance. There is
    no nonzero-delta shortcut and no call to old validate(chapter=50).
    """
    target = dict(PARAMETERS)
    expected, positions = [97, 98], [0, 1]
    kind = int(raw['editKind'])
    field = {1: 'e00', 4: 'u00', 5: 'e40'}.get(kind)
    if field is not None:
        target[field] = _a.add(1, raw['delta'])
    elif kind == 2:
        expected = [98, 97]
    elif kind == 3:
        positions = [1, 2]
    changed = any(target[key] != PARAMETERS[key] for key in PARAMETERS)
    # Signed API order: position validity precedes model and ordered prefix.
    fault = None
    if positions != [0, 1]:
        fault = POSITION_FAULT
    elif changed:
        fault = MODEL_FAULT
    elif expected != [97, 98]:
        fault = PREFIX_FAULT
    return dict(parameters=target, expectedPrefixIDs=expected, positions=positions,
                modelChanged=int(changed), reuseAccepted=int(fault is None), fault=fault)


def _assert_fault(action, code, reason=None):
    try:
        action()
    except Fault as error:
        assert error.code == code
        if reason is not None:
            assert str(error) == reason
    else:
        raise AssertionError('Expected independent fault '+code)


@precision
def source_self_check():
    """Explicit deferred leaf; imports and --verify queries never call it.

    No producer record is manufactured. Complete neural witness verification
    takes an actual supplied record through verify_record, separately.
    """
    assert __debug__, 'Deferred assertion checks require no -O.'
    fixture = _a._rn.strict_json((Path(__file__).resolve().parents[2] / 'fixtures/p12/iv50.json').read_text())
    exact(fixture['defaultState'], DEFAULT_STATE)
    assert tuple(PARAMETERS) == _a.NUMERIC and len(PARAMETERS) == 26
    assert fixture['sourceCounts'] == dict(acceptedFrames=177, acceptedTensors=138,
                                         rejectedFrames=120, rejectedTensors=71, beforeAppendFrames=118)
    assert fixture['finalBinding'] == 'complete-ordered-numeric-record; authored UNRUN'
    for case in fixture['plannerCases']:
        raw = raw_state(DEFAULT_STATE | case['patch'])
        result = planner(raw)
        assert [result[key] for key in fixture['plannerOrder']] == case['counts'], case['id']
        assert all(type(value) is int and 0 <= value < 2**53 for value in result.values())
        if 'nextPayloadBits' in case:
            assert result['nextPayloadBytes']*8 == case['nextPayloadBits']
    for case in fixture['editCases']:
        result = probe_policy(raw_state(DEFAULT_STATE | dict(editKind=case['editKind'])))
        assert result['reuseAccepted'] == case['reuseAccepted'], case['id']
        assert result['modelChanged'] == case['modelChanged']
        fault = result['fault'] or ('', '')
        assert list(fault) == [case['code'], case['reason']]
    fields = {1: 'e00', 4: 'u00', 5: 'e40'}
    for kind in fixture['roundedEditKinds']:
        for case in fixture['roundedEditCases']:
            raw = raw_state(DEFAULT_STATE | dict(editKind=kind, delta=case['delta']))
            result = probe_policy(raw)
            assert result['parameters'][fields[kind]] == case['target'], case['id']
            assert result['reuseAccepted'] == case['reuseAccepted'], case['id']
            assert result['modelChanged'] == 1-case['reuseAccepted']
            assert result['fault'] == (None if case['reuseAccepted'] else MODEL_FAULT)
    # The manuscript endpoints are exact powers of two, not generated decimals.
    assert Fraction.from_float(1.1102230246251565e-16) == Fraction(1, 2**53)
    assert Fraction.from_float(-5.551115123125783e-17) == -Fraction(1, 2**54)
    assert Fraction.from_float(2.220446049250313e-16) == Fraction(1, 2**52)
    assert Fraction.from_float(-1.1102230246251565e-16) == -Fraction(1, 2**53)
    assert Fraction.from_float(5e-324) == Fraction(1, 2**1074)
    # Inactive numeric edits do not alter the model; every delta still validates.
    for kind, accepted in [(0, 1), (2, 0), (3, 0)]:
        for delta in [-1, 0, 1, 5e-324, -5e-324]:
            result = probe_policy(raw_state(DEFAULT_STATE | dict(editKind=kind, delta=delta)))
            assert result['modelChanged'] == 0 and result['reuseAccepted'] == accepted
    for case in fixture['badPatches']:
        _assert_fault(lambda: raw_state(DEFAULT_STATE | case['patch']), case['code'], case.get('reason'))
    for key in FIELDS:
        for value in [float('nan'), float('inf'), -float('inf'), True, None, '1']:
            _assert_fault(lambda: raw_state(DEFAULT_STATE | {key: value}), 'NONFINITE')
        missing = {name: value for name, value in DEFAULT_STATE.items() if name != key}
        _assert_fault(lambda: raw_state(missing), 'INVALID_INPUT')
    for state in [None, [], DEFAULT_STATE | dict(extra=1), dict(B=1)]:
        _assert_fault(lambda: raw_state(state), 'INVALID_INPUT')
    class HostileDict(dict):
        def __getitem__(self, key):
            raise AssertionError('Custom mapping read')
    class Coercion:
        def __float__(self):
            raise AssertionError('Scalar coercion')
    _assert_fault(lambda: raw_state(HostileDict(DEFAULT_STATE)), 'INVALID_INPUT')
    _assert_fault(lambda: raw_state(DEFAULT_STATE | dict(delta=Coercion())), 'NONFINITE')
    _assert_fault(lambda: raw_state(DEFAULT_STATE | {1: 1}), 'INVALID_INPUT')
    # All own-field checks precede numeric entry checks; huge finite Python ints
    # fail domain before conversion/isfinite and cannot enter the exact planner.
    _assert_fault(lambda: raw_state(DEFAULT_STATE | dict(extra=0, B=None)), 'INVALID_INPUT')
    for key in FIELDS:
        _assert_fault(lambda: raw_state(DEFAULT_STATE | {key: 10**1000}), 'INVALID_INPUT')
        _assert_fault(lambda: raw_state(DEFAULT_STATE | {key: -(10**1000)}), 'INVALID_INPUT')
    _assert_fault(lambda: raw_state(DEFAULT_STATE | dict(editKind=0, delta=float('inf'))), 'NONFINITE')
    for source in ['{"B":1,"B":2}', '{"x":NaN}', '{"x":Infinity}', '{"x":-Infinity}']:
        _assert_fault(lambda: _a._rn.strict_json(source), 'INVALID_INPUT')
    # Fault binding covers actual raw faults, not the valid probe's expected
    # invalidation (which remains a defined complete planner+prefill record).
    bad = DEFAULT_STATE | dict(B=0)
    try:
        raw_state(bad)
    except Fault as error:
        saved = dict(status='unavailable', code=error.code, reason=str(error))
        report = verify_record(bad, saved)
        assert report['status'] == 'verified-expected-fault'
        _assert_fault(lambda: verify_record(bad, dict(saved, reason='forged')), 'INVALID_WITNESS')
        _assert_fault(lambda: verify_record(bad, dict(saved, extra=0)), 'INVALID_WITNESS')


@precision
def verify_record(state, record):
    """Exact unavailable binding or complete conditional public witness."""
    try:
        raw = raw_state(state)
    except Fault as error:
        exact(record, dict(status='unavailable', code=error.code, reason=str(error)))
        return dict(status='verified-expected-fault', chapter='IV-50', code=error.code,
                    scope='complete-unavailable-record')
    return bind_public(raw, record)


def cli(args=None):
    args = sys.argv[1:] if args is None else args
    if not args or args == ['--self-check']:
        # This explicit leaf is deliberately OUTSIDE every query fault catch.
        source_self_check()
        print('IV50 independent assertions complete')
        return 0
    try:
        require(len(args) == 2 and args[0] == '--verify',
                'Use --verify JSON|- or --self-check.', 'INVALID_INPUT')
        request = _a._rn.strict_json(sys.stdin.read() if args[1] == '-' else args[1])
        require(type(request) is dict and set(request) == {'state', 'record'},
                'Provide exactly state and record.', 'INVALID_INPUT')
        report = verify_record(request['state'], request['record'])
    except (Fault, ValueError, TypeError, OverflowError, KeyError, IndexError, AttributeError) as error:
        report = dict(status='verification-failed', chapter='IV-50',
                      code=error.code if isinstance(error, Fault) else 'INVALID_INPUT', reason=str(error))
        print(json.dumps(report, allow_nan=False, ensure_ascii=True, separators=(',', ':')))
        return 1
    print(json.dumps(report, allow_nan=False, ensure_ascii=True, separators=(',', ':')))
    return 0


@precision
def bind_public(raw, record):
    """Bind the lead-adopted complete public schema, not a numeric projection.

    Metadata literals follow the frozen A source. Integer/Fraction planner and
    edit predicates above supply truth; only the older independent witnesses
    supply neural authority. Rejected attempt metadata is not a valid cache.
    """
    _a.public_record_shape(record)
    require(len(record['steps']) <= 512, 'Public trace exceeds the hard cap.')
    w = _a.PublicWitness(record)
    p, policy = planner(raw), probe_policy(raw)
    probe_dimensions = dict(probeB=1, probeL=1, probeHkv=1, probeN=2,
                            probeDk=2, probeDv=2, probeBits=64, probeClassCount=3, newID=97)
    w.step('setup', dict(raw), probe_dimensions,
           ('Separate a logical budget from a fixed actual invalidation probe',
            'planner inputs never set neural dimensions; probe B=L=Hkv=1,N=2,Dk=Dv=2,bits=64,V=3,newID=97',
            'All nine raw fields, including inactive delta, validate before any calculation. The probe uses default26 untrained parameters and already observed IDs[97,98], without a tokenizer or full-append reference.'))
    payload_names = ['batchLayers', 'factor', 'oldHeadRows', 'KElements', 'VElements', 'payloadElements', 'payloadBits', 'payloadBytes']
    token_names = ['featureWidth', 'elementsPerToken', 'bitsPerToken', 'bytesPerToken', 'nextPayloadBytes', 'nextPayloadBits']
    work_names = ['Tk', 'nextSquare', 'cachedScoreCells', 'fullScoreCells', 'cachedProjectedHeadRows', 'fullProjectedHeadRows']
    w.step('planner_payload', {key: raw[key] for key in FIELDS[:7]} | dict(bitsPerByte=8),
           {key: p[key] for key in payload_names},
           ('Count logical old K and V payload only',
            'batchLayers=B*L; factor=batchLayers*Hkv; oldHeadRows=factor*T; KElements=oldHeadRows*Dk; VElements=oldHeadRows*Dv; payloadElements=KElements+VElements; payloadBits=payloadElements*bits; payloadBytes=payloadBits/8',
            'Analytical integer counts only. No planner-sized neural array is allocated. Q, weights, metadata, heap and allocator overhead are excluded.'))
    w.step('planner_token', dict(factor=p['factor'], Dk=raw['Dk'], Dv=raw['Dv'], bits=raw['bits'], payloadBytes=p['payloadBytes'], bitsPerByte=8),
           {key: p[key] for key in token_names},
           ('Add one logical token without allocating it',
            'featureWidth=Dk+Dv; elementsPerToken=factor*featureWidth; bitsPerToken=elementsPerToken*bits; bytesPerToken=bitsPerToken/8; nextPayloadBytes=payloadBytes+bytesPerToken; nextPayloadBits=nextPayloadBytes*8',
            'T is the old analytical context. Even at T=8192 the analytical next length8193 does not enlarge the fixed two-token neural probe.'))
    w.step('planner_work', dict(T=raw['T'], oneNewToken=1, factor=p['factor']),
           {key: p[key] for key in work_names},
           ('Count next-query score cells and projected head rows',
            'Tk=T+1; nextSquare=Tk*Tk; cachedScoreCells=factor*Tk; fullScoreCells=factor*nextSquare; cachedProjectedHeadRows=factor; fullProjectedHeadRows=factor*Tk',
            'Hq=Hkv simple MHA. One projected head row is the pair of K/V projected vectors for one head and token, not a distinct input embedding or a FLOP count. A cached query still reads all available keys and values; these are not timings or speedups.'))
    for identifier, axis, names, provenance in [
        ('PlannerPayload', 'PayloadMetric', payload_names, 'Analytical payload metrics in payloadMetricNames order; exact integer binary64, never int32; no payload allocation.'),
        ('PlannerToken', 'TokenMetric', token_names, 'Analytical one-token metrics in tokenMetricNames order; hypothetical bits do not mutate the actual float64 probe.'),
        ('PlannerWork', 'WorkMetric', work_names, 'Analytical MHA work metrics in workMetricNames order; score cells and paired K/V head rows, not latency or FLOPs.')
    ]:
        w.tensor(identifier, [len(names)], [axis], [p[key] for key in names], provenance, 'float64', precision=0)
    prefill, before = _a.bind_prefill(w, PARAMETERS, [97, 98])
    target = policy['parameters']
    field = {1: 'e00', 4: 'u00', 5: 'e40'}.get(int(raw['editKind']), '')
    delta_used, target_value = int(bool(field)), target[field] if field else 1
    expected = policy['expectedPrefixIDs']
    attempt = dict(before, positions=list(policy['positions']))
    changed, accepted = policy['modelChanged'], policy['reuseAccepted']
    w.step('probe_edit', dict(editKind=raw['editKind'], delta=raw['delta'], baseValue=1),
           dict(deltaUsed=delta_used, targetValue=target_value, modelChanged=changed,
                expectedID0=expected[0], expectedID1=expected[1],
                attemptPosition0=attempt['positions'][0], attemptPosition1=attempt['positions'][1]),
           ('Prepare a detached request while preserving the coherent baseline',
            'edit1:e00=1+delta; edit2:expected=[98,97]; edit3:attempt.positions=[1,2]; edit4:u00=1+delta; edit5:e40=1+delta; otherwise unchanged; modelChanged=any actual target!==baseline',
            'The actual represented addition decides model identity, including ties-to-even and subnormal deltas. No tolerance or nonzero-delta heuristic is used. The original prefill cache is immutable; the attempt is never repaired or rebuilt at a changed origin.'))
    w.tensor('ProbeBaselineParameters', [26], ['Parameter'], list(PARAMETERS.values()),
             'All26 default prefill parameters in parameterNames order; baseline is independent of planner dimensions.')
    w.tensor('ProbeTargetParameters', [26], ['Parameter'], list(target.values()),
             'Actual represented requested parameters in parameterNames order, including inactive fields.')
    w.integer('ProbeExpectedIDs', 'RequestedPosition', expected,
              'Independently requested ordered prefix, distinct from the attempted cache IDs.')
    # Attempt positions may intentionally be invalid. Bind them as attempted
    # metadata without feeding that failed cache into the independent NN graph.
    _a.cache_tensors(w, attempt, 'attempt_')
    before_frames, before_tensors = len(w.steps), len(w.tensors)
    predictions = {}
    if accepted:
        appended = _a.bind_append(w, target, attempt, 97, 'probe')
        distribution = appended['distribution']
        predictions = dict(retainedExact=1, appendNextRow=distribution['nextRow'],
                           appendNextID=distribution['nextID'], appendNextProbability=distribution['nextProbability'])
    append_frames = len(w.steps)-before_frames
    require(append_frames == (57 if accepted else 0), 'Actual append frame inventory differs.')
    require(len(w.tensors)-before_tensors == (67 if accepted else 0), 'Actual append tensor inventory differs.')
    append_rows, append_cells, cache_entries = accepted, 3*accepted, 2+accepted
    outcome = dict(reuseAccepted=accepted, appendFrames=append_frames, appendQueryRows=append_rows,
                   appendScoreCells=append_cells, cacheEntries=cache_entries, **predictions)
    w.step('probe_outcome', dict(editKind=raw['editKind'], modelChanged=changed, beforeAppendFrames=before_frames), outcome,
           ('Save the actual guarded append outcome',
            'reuseAccepted=(actual append returned); rejected attempt emits zero neural frames/tensors; accepted attempt keeps every actual output',
            'Only the three exact declared cache code/reason pairs are captured. Unknown errors propagate. On rejection append predictions, retained-copy flags and probe neural tensors are absent, not filled with zeros.'))
    harness_rows, harness_cells = 2+append_rows, 4+append_cells
    w.step('finish', dict(prefillQueryRows=2, appendQueryRows=append_rows, prefillScoreCells=4, appendScoreCells=append_cells),
           dict(actualHarnessRows=harness_rows, actualHarnessScoreCells=harness_cells),
           ('Count actual probe calls separately from analytical work',
            'actualHarnessRows=2+appendQueryRows; actualHarnessScoreCells=4+appendScoreCells',
            'The actual harness has one two-row prefill and optionally one new-row append. Analytical T, layers, heads, widths and storage bits never change those calls. No elapsed time, measured speedup or quantizer is present.'))
    outputs = dict(payloadBytes=p['payloadBytes'], nextPayloadBytes=p['nextPayloadBytes'],
                   bytesPerToken=p['bytesPerToken'], reuseAccepted=accepted)
    outputs.update(raw)
    for key in ('batchLayers', 'factor', 'oldHeadRows', 'KElements', 'VElements', 'payloadElements', 'payloadBits',
                'featureWidth', 'elementsPerToken', 'bitsPerToken', 'nextPayloadBits', 'Tk', 'nextSquare',
                'cachedScoreCells', 'fullScoreCells', 'cachedProjectedHeadRows', 'fullProjectedHeadRows'):
        outputs[key] = p[key]
    outputs.update(probe_dimensions)
    outputs.update(deltaUsed=delta_used, targetValue=target_value, modelChanged=changed,
                   prefillQueryRows=2, appendQueryRows=append_rows, prefillScoreCells=4, appendScoreCells=append_cells,
                   actualHarnessRows=harness_rows, actualHarnessScoreCells=harness_cells,
                   cacheEntries=cache_entries, appendFrames=append_frames,
                   prefillNextRow=prefill['row'], prefillNextID=prefill['id'], prefillNextProbability=prefill['greedyProbability'])
    outputs.update(predictions)
    failure_code, failure_reason = policy['fault'] or ('', '')
    texts = dict(
        plannerScope='Logical K+V storage only; excludes queries, weights, metadata, heap and allocator overhead. No planner-sized allocation occurs.',
        storagePolicy='8/16/32/64 bits are hypothetical logical storage scenarios. The actual probe remains float64; no quantizer or dtype mutation is implemented.',
        workPolicy='Hq=Hkv simple MHA. A projected head row is the pair of K/V vectors for one head and token, not distinct input embeddings or FLOPs. IV61 introduces GQA. Cached attention still reads all available keys and values, so longer contexts increase work and bandwidth; no latency or speedup is measured.',
        probeScope='Independent actual probe: B=L=Hkv=1, old N=2, Dk=Dv=2, bits64, merges0, default26 untrained parameters, observed IDs[97,98], supplied newID97. Analytical dimensions never feed neural arrays.',
        editField=field or 'none', attemptStatus='accepted' if accepted else 'rejected', failureCode=failure_code, failureReason=failure_reason,
        modelIdentityPolicy='All26 numeric parameters must agree under numeric ===; signed zeros are equivalent. Actual readout-only or inactive embedding edits invalidate under this conservative policy even though they do not change old K/V mathematically in this one-layer toy.',
        positionPolicy='Origin0 only: positions must be exact ordered integers0..N-1 and expectedPrefixIDs must separately match cache.ids. A changed origin is rejected, never silently repaired.',
        roundingPolicy='At1 the spacing upward is2^-52 and downward2^-53. RN ties-even leaves1 unchanged for represented delta in[-2^-54,+2^-53], including both endpoints, signed zeros and +/-Number.MIN_VALUE. +2^-52 and -2^-53 change the target. Compare the actual represented1+delta, never a tolerance or merely delta!=0.',
        cacheTrust='The probe constructs its own coherent prefill and preserves that immutable baseline. Shape/finite/model/prefix checks cannot certify arbitrary externally supplied K/V; external helper coherence remains a precondition.',
        payloadMetricNames=payload_names, tokenMetricNames=token_names, workMetricNames=work_names,
        parameterNames=list(PARAMETERS))
    w.finish(outputs, texts)
    require(len(w.steps) == (177 if accepted else 120), 'Complete IV50 frame count differs.')
    require(len(w.tensors) == (138 if accepted else 71), 'Complete IV50 tensor count differs.')
    return dict(status='verified', chapter='IV-50', scope='complete-ordered-numeric-record',
                modelCalls=1+accepted, stepCount=len(w.steps), tensorCount=len(w.tensors),
                reuseAccepted=accepted, appendQueryRows=append_rows,
                branchConditioning='Entire record independently witnessed at its actual saved operands under deterministic all-library4ulp. Planner and RN edit predicates are exact. Rejected attempts have no new NN evidence. No universal cross-language bit equality or measured latency is imposed.')


if __name__ == '__main__':
    sys.exit(cli())
