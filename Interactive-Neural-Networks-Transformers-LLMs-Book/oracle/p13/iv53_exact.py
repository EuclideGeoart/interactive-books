"""IV53 complete independent public authority — SOURCE ONLY, all execution UNRUN.

Owner adopted actual A FIRST/root metadata; new numeric truth stays in the
independent signed graph. Import/query invokes zero explicit check declarations.
"""
from contextlib import redirect_stdout
from copy import deepcopy
from io import StringIO
from pathlib import Path
import importlib.util
import json
import math
import sys

_spec = importlib.util.spec_from_file_location(
    '_iv53_independent_checkpoint', Path(__file__).resolve().with_name('checkpoint_authority.py'))
_c = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(_c)
Fault, require = _c.Fault, _c.require
ROOT_FIELDS = ('status', 'outputs', 'steps', 'tensors', 'texts')


def strict_json(source):
    def pairs(items):
        out = {}
        for key, value in items:
            require(key not in out, 'Duplicate JSON field: '+key, 'INVALID_INPUT')
            out[key] = value
        return out
    def constant(value):
        raise Fault('INVALID_INPUT', 'Non-JSON constant: '+value)
    def finite_float(text):
        value = float(text)
        require(math.isfinite(value), 'Nonfinite JSON number.', 'INVALID_INPUT')
        return value  # -0.0 transport is preserved; integer -0 has value semantics.
    try:
        return json.loads(source, object_pairs_hook=pairs, parse_constant=constant, parse_float=finite_float)
    except Fault:
        raise
    except (ValueError, RecursionError) as error:  # ONLY the builtin parse call.
        raise Fault('INVALID_INPUT', 'Malformed JSON.') from error


def public_fault(error):
    field, stage = error.field, error.stage
    if stage == 'plain-object':
        reason = 'state must be a plain object.'
    elif stage == 'own-fields':
        reason = 'state must have exactly '+', '.join(_c.FIELDS)+' as own fields.'
    elif stage == 'finite-number':
        reason = field+' must be an actual finite number.'
    elif field == 'seed' and stage == 'integer-domain':
        reason = 'seed must be a uint32 integer.'
    elif stage == 'numeric-domain':
        reason = dict(split='split must be numeric 1 or 2.',mode='mode must be an integer from 0 to 3.',
            eta='eta must be between 0 and 1.',optimizer='optimizer must be numeric 0 or 1.')[field]
    else:
        raise Fault('INVALID_WITNESS','Unknown independent raw fault stage.')
    return dict(status='unavailable',code=error.code,reason=reason)


def finite_witness_numbers(record):
    """Bound depth before recursive old schema checks; never overflow huge ints."""
    pending = [(record,0)]
    while pending:
        value,depth = pending.pop()
        require(depth<=64,'Witness JSON nesting exceeds 64 levels.')
        if type(value) is int:
            require(abs(value)<=(2**53-1)*2**971,'Witness integer exceeds finite binary64.')
            require(float(value)==value,'Witness integer is not exactly binary64 representable.')
        elif type(value) is float:
            require(math.isfinite(value),'Witness number must be finite.')
        elif type(value) is dict:
            require(all(type(key) is str for key in value),'Witness keys must be strings.')
            pending.extend((item,depth+1) for item in value.values())
        elif type(value) is list:
            pending.extend((item,depth+1) for item in value)
        else:
            require(type(value) in (str,bool,type(None)),'Witness must contain only plain JSON data.')


def verify_record(state, record):
    """Full public record or exact raw unavailable record; no private verdict."""
    try:
        raw = _c.raw_state(state)
    except _c.SemanticFault as error:
        _c.bit_exact(record,public_fault(error))
        return dict(status='verified-expected-fault',chapter='IV-53',code=error.code,scope='complete-unavailable-record')
    finite_witness_numbers(record)
    return _c.bind_public(raw,record)


def source_self_check():
    """Explicit deferred aggregator, outside the CLI query exception handler."""
    assert __debug__, 'Assertions must be enabled.'
    _c.source_self_check()
    check_cli_contract()


def cli(args=None):
    args = sys.argv[1:] if args is None else args
    if not args or args == ['--self-check']:
        source_self_check()
        print('IV53 independent codec/graph/public-boundary assertions complete')
        return 0
    try:
        require(len(args)==2 and args[0]=='--verify','Use --verify JSON|- or --self-check.','INVALID_INPUT')
        request = strict_json(sys.stdin.read() if args[1]=='-' else args[1])
        require(type(request) is dict and set(request)=={'state','record'},'Provide exactly state and record.','INVALID_INPUT')
        report = verify_record(request['state'],request['record'])
    except Fault as error:  # ONLY deliberate known authority faults.
        report = dict(status='verification-failed',chapter='IV-53',code=error.code,reason=str(error))
        print(json.dumps(report,ensure_ascii=True,allow_nan=False,separators=(',',':')))
        return 1
    print(json.dumps(report,ensure_ascii=True,allow_nan=False,separators=(',',':')))
    return 0


def check_cli_contract():
    """Explicit terminal declaration; no generated training record or producer."""
    assert __debug__, 'Assertions must be enabled.'
    fixture = strict_json((Path(__file__).resolve().parents[2]/'fixtures/p13/iv53.json').read_text(encoding='utf-8'))
    for source in fixture['invalidQueryJSON']:
        with redirect_stdout(StringIO()):
            assert cli(['--verify',source])==1
    request = dict(state=_c.DEFAULT_STATE,record=dict(status='defined',outputs={},steps=[],tensors=[],texts={}))
    output = StringIO()
    with redirect_stdout(output):
        assert cli(['--verify',json.dumps(request)])==1
    assert strict_json(output.getvalue())['code']=='INVALID_WITNESS'
    assert _c.word(strict_json('-0.0'))=='8000000000000000'
    for case in fixture['rawFaults']:
        state = deepcopy(_c.DEFAULT_STATE)
        state.update(case['change'])
        record = dict(status='unavailable',code=case['code'],reason=case['reason'])
        assert verify_record(state,record)['status']=='verified-expected-fault'
        for key in ('code','reason'):
            bad = dict(record)
            bad[key] += '!'
            try:
                verify_record(state,bad)
            except Fault:
                pass
            else:
                raise AssertionError('Incorrect unavailable record accepted.')
    for value in (float('inf'),float('nan'),10**400,2**53+1):
        try:
            finite_witness_numbers([value])
        except Fault:
            pass
        else:
            raise AssertionError('Unsafe witness number accepted.')
    nested = 0
    for _ in range(65):
        nested = [nested]
    try:
        finite_witness_numbers(nested)
    except Fault:
        pass
    else:
        raise AssertionError('Excessive witness nesting accepted.')
    # These sentinels prove declared leaves are explicit, not query callbacks.
    original = globals()['source_self_check']
    def sentinel():
        raise AssertionError('Explicit IV53 leaf must escape')
    globals()['source_self_check'] = sentinel
    try:
        for args in ([],['--self-check']):
            try:
                cli(args)
            except AssertionError as error:
                assert str(error)=='Explicit IV53 leaf must escape'
            else:
                raise AssertionError('Explicit leaf failure swallowed.')
        with redirect_stdout(StringIO()):
            assert cli(['--verify',json.dumps(request)])==1
    finally:
        globals()['source_self_check'] = original
    original_verify = globals()['verify_record']
    def unexpected(state,record):
        raise ValueError('Unexpected backend bug must escape')
    globals()['verify_record'] = unexpected
    try:
        try:
            cli(['--verify',json.dumps(request)])
        except ValueError as error:
            assert str(error)=='Unexpected backend bug must escape'
        else:
            raise AssertionError('Unknown backend error swallowed.')
    finally:
        globals()['verify_record'] = original_verify


def check_record_mutations(state, record):
    """Explicit PARAMETERIZED hook: caller supplies one actual producer record.

    Never invoked by import/query/noargs checks. Call separately for each TS or
    canonical producer BEFORE comparing their metadata; no cross-libm word test.
    """
    assert __debug__, 'Assertions must be enabled.'
    assert verify_record(state,record)['status']=='verified'
    def reject(candidate):
        try:
            verify_record(state,candidate)
        except Fault:
            return
        raise AssertionError('Mutated complete public record was accepted.')
    # Every step field, not just numeric outputs or a private projection.
    for i,step in enumerate(record['steps']):
        for key in ('id','label','equation','explanation'):
            changed = deepcopy(record)
            changed['steps'][i][key] += '!'
            reject(changed)
        for key in ('inputs','outputs'):
            for operand in step[key]:
                changed = deepcopy(record)
                value = step[key][operand]
                changed['steps'][i][key][operand] = 0.0 if value != 0 else 1.0
                reject(changed)
    # All ordered summary/alias values and every root text entry are required.
    for key in record['outputs']:
        changed = deepcopy(record)
        changed['outputs'][key] = 0.0 if record['outputs'][key] != 0 else 1.0
        reject(changed)
    for key,value in record['texts'].items():
        changed = deepcopy(record)
        changed['texts'][key] = value+'!' if type(value) is str else value+['!']
        reject(changed)
    for i,tensor in enumerate(record['tensors']):
        for key in tensor:
            changed = deepcopy(record)
            del changed['tensors'][i][key]
            reject(changed)
        changed = deepcopy(record)
        value = tensor['values'][0]
        changed['tensors'][i]['values'][0] = not value if tensor['dtype']=='bool' else (0.0 if value != 0 else 1.0)
        reject(changed)
        changed = deepcopy(record)
        changed['tensors'][i]['provenance'] += '!'
        reject(changed)
    for key in ROOT_FIELDS:
        changed = deepcopy(record)
        del changed[key]
        reject(changed)
    # The loss accumulator initializer is a floating +0 operand, not an integer slot.
    changed = deepcopy(record)
    loss_step = next(step for step in changed['steps'] if step['id'].endswith('_loss'))
    assert _c.word(loss_step['inputs']['previousSum']) == _c.word(0.0)
    loss_step['inputs']['previousSum'] = -0.0
    reject(changed)
    # Float word copies: flipping only zero's sign must be detected at new edges.
    for i,step in enumerate(record['steps']):
        if step['id'].startswith(('docA_','docB_','forwardA_','forwardB_')):
            continue  # Old integer/value-origin scope is explicitly separate.
        for key,value in step['outputs'].items():
            if type(value) is float and value==0:
                changed = deepcopy(record)
                changed['steps'][i]['outputs'][key] = -0.0 if _c.word(value)==_c.word(0.0) else 0.0
                reject(changed)
                break


if __name__ == '__main__':
    sys.exit(cli())
