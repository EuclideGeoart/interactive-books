"""IV54 independent authority CLI. SOURCE ONLY, every execution UNRUN.

Strict --verify {state,record} and --gradient {state,record,packet}; no producer imports,
check discovery or implicit query checks. Whole binding uses independent
Fraction/RN mechanisms and the owner-adopted complete FIRST inventory.
"""
from copy import deepcopy
from contextlib import redirect_stdout
from io import StringIO
from pathlib import Path
import importlib.util
import json
import math
import sys

_spec = importlib.util.spec_from_file_location(
    '_iv54_independent_generalization', Path(__file__).resolve().with_name('generalization_authority.py'))
_g = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(_g)
Fault, require = _g.Fault, _g.require


def strict_json(source):
    def pairs(items):
        result = {}
        for key, value in items:
            require(key not in result, 'Duplicate JSON field: '+key, 'INVALID_INPUT')
            result[key] = value
        return result
    def constant(value):
        raise Fault('INVALID_INPUT', 'Non-JSON constant: '+value)
    def finite_float(text):
        value = float(text)
        require(math.isfinite(value), 'Nonfinite JSON number.', 'INVALID_INPUT')
        return value  # In particular, retain transported -0.0.
    try:
        return json.loads(source, object_pairs_hook=pairs, parse_constant=constant, parse_float=finite_float, parse_int=lambda text: -0.0 if text == "-0" else int(text))
    except Fault:
        raise
    except (ValueError, RecursionError) as error:  # ONLY builtin JSON parsing.
        raise Fault('INVALID_INPUT', 'Malformed JSON.') from error


def public_fault(error):
    if error.stage == 'plain-object' and error.field == 'state':
        reason = 'state must be a plain object.'
    elif error.stage == 'own-fields' and error.field == 'state':
        reason = 'state must have exactly capacity, updates, corrupt, eta as own fields.'
    elif error.stage == 'finite-number' and error.field in _g.FIELDS:
        reason = error.field+' must be an actual finite number.'
    elif error.stage == 'integer-domain' and error.field in ('capacity','corrupt'):
        reason = error.field+' must be numeric 0 or 1.'
    elif error.stage == 'integer-domain' and error.field == 'updates':
        reason = 'updates must be an integer from 0 to 3.'
    elif error.stage == 'numeric-domain' and error.field == 'eta':
        reason = 'eta must be between 0 and 2.'
    else:
        raise Fault('INVALID_WITNESS', 'Unknown independent public raw-fault stage.')
    return dict(status='unavailable', code=error.code, reason=reason)


def finite_witness_numbers(record):
    """Reject malformed/nonfinite JSON witnesses before recursive binding."""
    pending = [(record,0)]
    while pending:
        value, depth = pending.pop()
        require(depth <= 64, 'Witness JSON nesting exceeds 64 levels.')
        if type(value) is int:
            _g.binary64(value, 'witness')
        elif type(value) is float:
            require(math.isfinite(value), 'Witness number must be finite.')
        elif type(value) is dict:
            require(all(type(key) is str for key in value), 'Witness keys must be strings.')
            pending.extend((item,depth+1) for item in value.values())
        elif type(value) is list:
            pending.extend((item,depth+1) for item in value)
        else:
            require(type(value) in (str,bool,type(None)), 'Witness must be plain JSON data.')


def verify_record(state, record):
    """Exact complete unavailable record, or owner-adopted full defined binding."""
    try:
        raw = _g.raw_state(state)
    except _g.SemanticFault as error:
        _g.bit_exact(record,public_fault(error))
        return dict(status='verified-expected-fault', chapter='IV-54', code=error.code,
                    scope='complete-unavailable-record')
    finite_witness_numbers(record)
    return _g.bind_public(raw,record)


def verify_gradient(state, record, packet):
    # The authority binds the full central root before inspecting packet contents.
    return _g.verify_central_record(state,record,packet)


def source_self_check():
    """Explicit deferred aggregator; outside the query exception catch."""
    assert __debug__, 'Assertions must be enabled.'
    fixture = strict_json((Path(__file__).resolve().parents[2]/'fixtures/p13/iv54.json').read_text(encoding='utf-8'))
    _g.check_primitives()
    _g.check_raw_guards()
    _g.check_hand_anchors(fixture)
    check_cli_contract()
    # Actual-producer mutation hooks require caller-supplied records/packets.
    # They are never replaced by authority-generated public fixtures here.


def cli(args=None, *, verify=verify_record, gradient=verify_gradient, check=source_self_check, stdin=None):
    """Noargs/--self-check are explicit checks; either query calls ZERO checks."""
    args = sys.argv[1:] if args is None else args
    if not args or args == ['--self-check']:
        check()  # Assertions/programming/known check failures all propagate.
        print('IV54 independent source checks complete')
        return 0
    try:
        require(len(args) == 2 and args[0] in ('--verify','--gradient'),
                'Use --verify JSON|- or --gradient JSON|- or --self-check.', 'INVALID_INPUT')
        source = (sys.stdin.read() if stdin is None else stdin()) if args[1] == '-' else args[1]
        request = strict_json(source)
        fields = {'state','record'} if args[0] == '--verify' else {'state','record','packet'}
        require(type(request) is dict and set(request) == fields,
                'Provide exactly '+('state and record.' if args[0] == '--verify' else 'state, record and packet.'), 'INVALID_INPUT')
        report = verify(request['state'],request['record']) if args[0] == '--verify' else gradient(request['state'],request['record'],request['packet'])
    except Fault as error:  # ONLY deliberately declared authority/query failures.
        print(json.dumps(dict(status='verification-failed', chapter='IV-54', code=error.code,
                              reason=str(error)),ensure_ascii=True,allow_nan=False,separators=(',',':')))
        return 1
    print(json.dumps(report,ensure_ascii=True,allow_nan=False,separators=(',',':')))
    return 0


def check_cli_contract():
    """Terminal declaration: injected query/check/stdin, no producer or discovery."""
    assert __debug__, 'Assertions must be enabled.'
    calls = []
    def unexpected_check():
        raise AssertionError('Query must call zero check functions.')
    def query(state,record):
        calls.append(('verify',state,record))
        return dict(status='query-hook')
    def gradient(state,record,packet):
        calls.append(('gradient',state,record,packet))
        return dict(status='gradient-hook')
    for mode, source, status in (
        ('--verify','{"state":{"eta":-0.0},"record":{}}','query-hook'),
        ('--gradient','{"state":{"eta":-0.0},"record":{},"packet":{}}','gradient-hook')):
        for argument in ('-',source):
            output = StringIO()
            with redirect_stdout(output):
                assert cli([mode,argument],verify=query,gradient=gradient,check=unexpected_check,
                           stdin=lambda:source) == 0
            assert _g.word(calls[-1][1]['eta']) == _g.word(-0.0)
            assert json.loads(output.getvalue()) == dict(status=status)
    assert len(calls) == 4
    for source in ('{"state":{},"state":{},"record":{}}', '{"state":NaN,"record":{}}',
                   '{"state":1e999,"record":{}}', '{', '[]', '{"state":{},"record":{},"extra":0}',
                   '{"record":{}}'):
        with redirect_stdout(StringIO()):
            assert cli(['--verify',source],verify=query,gradient=gradient,check=unexpected_check) == 1
    for source in ('{"state":{},"record":{}}','{"state":{},"record":{},"packet":{},"extra":0}'):
        with redirect_stdout(StringIO()):
            assert cli(['--gradient',source],verify=query,gradient=gradient,check=unexpected_check) == 1
    assert len(calls) == 4
    for args in (['-'],['--verify'],['--gradient'],['--unknown','{}']):
        with redirect_stdout(StringIO()):
            assert cli(args,verify=query,gradient=gradient,check=unexpected_check) == 1
    assert len(calls) == 4
    def programming_error(*args):
        raise RuntimeError('Sentinel unknown backend error')
    for mode, source in (('--verify','{"state":{},"record":{}}'),
                         ('--gradient','{"state":{},"record":{},"packet":{}}')):
        try:
            cli([mode,source],verify=programming_error,gradient=programming_error,check=unexpected_check)
        except RuntimeError as error:
            assert str(error) == 'Sentinel unknown backend error'
        else:
            raise AssertionError('Unknown backend errors must propagate.')
    explicit = []
    def explicit_check():
        explicit.append('check')
    for args in ([],['--self-check']):
        with redirect_stdout(StringIO()):
            assert cli(args,verify=programming_error,gradient=programming_error,check=explicit_check) == 0
    assert explicit == ['check','check']
    def check_failure():
        raise Fault('CHECK_SENTINEL','Explicit checks stay outside query catch.')
    for args in ([],['--self-check']):
        try:
            cli(args,verify=query,gradient=gradient,check=check_failure)
        except Fault as error:
            assert error.code == 'CHECK_SENTINEL'
        else:
            raise AssertionError('Explicit check faults must propagate.')
    # No implicit default fill: only DEFAULT_STATE itself supplies the raw four.
    for state in (None,[],{},True,dict(_g.DEFAULT_STATE,extra=0),
                  dict(_g.DEFAULT_STATE,capacity=True),dict(_g.DEFAULT_STATE,updates='bad'),
                  dict(_g.DEFAULT_STATE,corrupt=None),dict(_g.DEFAULT_STATE,eta='bad'),
                  dict(_g.DEFAULT_STATE,capacity=2),dict(_g.DEFAULT_STATE,updates=0.5),
                  dict(_g.DEFAULT_STATE,updates=4),dict(_g.DEFAULT_STATE,corrupt=2),
                  dict(_g.DEFAULT_STATE,eta=2.1),dict(_g.DEFAULT_STATE,eta=-0.1),
                  dict(_g.DEFAULT_STATE,capacity=2,eta='bad')):
        try:
            _g.raw_state(state)
        except _g.SemanticFault as error:
            record = public_fault(error)
        else:
            raise AssertionError('Fault case unexpectedly accepted.')
        assert verify_record(state,record)['status'] == 'verified-expected-fault'
        for mutated in (dict(record,reason=record['reason']+' changed'),
                        dict(record,extra=0),dict(reversed(list(record.items())))):
            _rejected(lambda:verify_record(state,mutated))
    assert _g.word(strict_json('-0')) == _g.word(-0.0)


def _rejected(query):
    try:
        query()
    except Fault:
        return
    raise AssertionError('Intended mutation was accepted.')


def check_record_mutations(state, record):
    """PARAMETERIZED ACTUAL producer record only; author/source hook, UNRUN.

    Caller obtains record from deriveIV54 or canonical CLI; this module never
    imports/calls either producer and never substitutes expected_public output.
    """
    assert __debug__, 'Assertions must be enabled.'
    verify_record(state,record)
    require(record.get('status') == 'defined', 'Mutation hook requires a defined actual producer record.')
    paths = [('status',),('outputs','observedTrainHalfMSE'),('outputs','frames'),
             ('outputs','initial_theta0'),('outputs','data_0_phiPlus'),
             ('steps',0,'label'),('steps',0,'equation'),('steps',0,'explanation'),
             ('tensors',0,'id'),('tensors',0,'shape',0),('tensors',0,'axes',0),
             ('tensors',0,'dtype'),('tensors',0,'values',1),('tensors',0,'provenance'),('tensors',0,'precision'),
             ('texts','diagnosticPolicy'),('texts','rawFields',0)]
    # Every mean/gradient accumulator is a floating +0 WORD role, not int VALUE.
    for index, step in enumerate(record['steps']):
        for field in ('initialSum','zero','positiveZero','frozenZero'):
            if field in step['inputs']:
                paths.append(('steps',index,'inputs',field))
    for path in paths:
        mutated = deepcopy(record)
        parent = mutated
        for key in path[:-1]:
            parent = parent[key]
        value = parent[path[-1]]
        parent[path[-1]] = -0.0 if type(value) in (int,float) and value == 0 else (
            value+' changed' if type(value) is str else True)
        _rejected(lambda:verify_record(state,mutated))
    for field in ('outputs','texts'):
        mutated = deepcopy(record)
        mutated[field] = dict(reversed(list(mutated[field].items())))
        _rejected(lambda:verify_record(state,mutated))
    for field in ('steps','tensors'):
        mutated = deepcopy(record)
        mutated[field].pop()
        _rejected(lambda:verify_record(state,mutated))
        mutated = deepcopy(record)
        mutated[field].reverse()
        _rejected(lambda:verify_record(state,mutated))
    for step in record['steps']:
        if step['outputs']:
            mutated = deepcopy(record)
            del mutated['outputs'][step['id']+'_'+next(iter(step['outputs']))]
            _rejected(lambda:verify_record(state,mutated))
    mutated = deepcopy(record)
    mutated['extra'] = 0
    _rejected(lambda:verify_record(state,mutated))
    return dict(status='record-mutations-rejected', scope='parameterized-actual-producer-record')


def check_v3_mutations(state, record, packet):
    """PARAMETERIZED ACTUAL packet only; complete copied helper evidence, UNRUN."""
    assert __debug__, 'Assertions must be enabled.'
    verify_gradient(state,record,packet)
    # Central root must reject BEFORE even inspecting an invalid packet.
    bad_record = deepcopy(record)
    bad_record['texts']['diagnosticPolicy'] += ' changed'
    _rejected(lambda:verify_gradient(state,bad_record,None))
    paths = [('stage',),('coordinate',),('h',),('theta',0),('data',0,0),
             ('dataSteps',0,'inputs','zero'),('dataSteps',0,'outputs','phiPlus'),
             ('dataSteps',0,'label'),('dataSteps',0,'equation'),('dataSteps',0,'explanation'),
             ('difference',),('denominator',),('central',),('gradient',)]
    for endpoint in ('plus','minus'):
        paths.extend([(endpoint,'theta',int(packet['coordinate'])),
                      (endpoint,'evaluation','theta',int(packet['coordinate'])),
                      (endpoint,'evaluation','predictions',0),
                      (endpoint,'evaluation','observedTrainHalfMSE'),
                      (endpoint,'evaluation','cleanTrainHalfMSE'),
                      (endpoint,'evaluation','validationHalfMSE'),
                      (endpoint,'evaluation','mathematicalGradient',0),
                      (endpoint,'evaluation','effectiveGradient',0),
                      (endpoint,'evaluation','mask',0),
                      (endpoint,'evaluation','omissionMeans',0),
                      (endpoint,'evaluation','omissionRange',0),
                      (endpoint,'evaluation','tensors',0,'provenance'),
                      (endpoint,'evaluation','tensors',0,'precision'),
                      (endpoint,'evaluation','tensors',0,'values',0)])
        for index, step in enumerate(packet[endpoint]['steps']):
            if 'initialSum' in step['inputs']:
                paths.append((endpoint,'steps',index,'inputs','initialSum'))
        for field in ('label','equation','explanation'):
            paths.append((endpoint,'steps',0,field))
    for path in paths:
        mutated = deepcopy(packet)
        parent = mutated
        for key in path[:-1]:
            parent = parent[key]
        value = parent[path[-1]]
        # Zero -> -0 is a sign-only mutation except discrete roles, which use bool.
        discrete = path in (('stage',),('coordinate',)) or 'mask' in path
        parent[path[-1]] = True if discrete else (
            value+' changed' if type(value) is str else (-0.0 if value == 0 else 0.0))
        _rejected(lambda:verify_gradient(state,record,mutated))
    mutated = dict(reversed(list(deepcopy(packet).items())))
    _rejected(lambda:verify_gradient(state,record,mutated))
    for endpoint in ('plus','minus'):
        mutated = deepcopy(packet)
        mutated[endpoint]['steps'].pop()
        _rejected(lambda:verify_gradient(state,record,mutated))
        mutated = deepcopy(packet)
        del mutated[endpoint]['evaluation']['tensors']
        _rejected(lambda:verify_gradient(state,record,mutated))
    mutated = deepcopy(packet)
    mutated['dataSteps'].pop()
    _rejected(lambda:verify_gradient(state,record,mutated))
    return dict(status='v3-mutations-rejected', scope='parameterized-actual-producer-packet')


if __name__ == '__main__':
    raise SystemExit(cli())
