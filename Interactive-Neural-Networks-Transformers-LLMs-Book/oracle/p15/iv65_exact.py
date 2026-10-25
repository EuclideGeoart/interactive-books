"""IV65 independent authority entry; SOURCE ONLY, all checks UNRUN.

Only --verify ordered {state,record} JSON|- or explicit --self-check.
Queries invoke zero self-checks. Complete public binding follows signed A
adoption; no harness failure is a verified producer fault. All checks UNRUN.
"""
from copy import deepcopy
from contextlib import redirect_stdout
from io import StringIO
from pathlib import Path
from types import CodeType, FunctionType, MethodType, ModuleType
import importlib.util
import json
import sys


_AUTHORITY_CERT = None
_ENTRY_CERTS = []


_VALUE_CERTS = {}


def _value_identity(module):
    values = []
    for name in ('DEFAULT_STATE','_FRAME_PROSE'):
        if name not in vars(module):
            continue
        data = vars(module)[name]
        if type(data) is not dict or any(type(key) is not str for key in data):
            raise ImportError('IV65 source constant container changed.')
        entries = []
        for key,value in data.items():
            if type(value) is float:
                saved = (float,value.hex())
            elif type(value) in (int,str):
                saved = (type(value),value)
            elif type(value) is tuple and all(type(item) is str for item in value):
                saved = (tuple,value)
            else:
                raise ImportError('IV65 source constant value changed.')
            entries.append((key,saved))
        values.append((name,tuple(entries)))
    captured = tuple(values)
    if module in _VALUE_CERTS and _VALUE_CERTS[module] != captured:
        raise ImportError('IV65 pinned source constants changed.')
    _VALUE_CERTS[module] = captured


def _declarations(module, path, source):
    # Authored runtime identity validation; never executed during the source hold.
    compiled = compile(source, str(path), 'exec', dont_inherit=True)
    defaults = {'require': ('INVALID_WITNESS',), 'binary64': ('scalar',),
                'rn': (False,), 'bit_exact': ('record',), 'scalar': ('scalar',),
                'softmax': (False,), '_tensor': ('float64',),
                '_trace_exact': ('record',), '_plain': ((),),
                '_public_tensor': (False,), '_project': (False,), 'cli': (None,)}
    result = []
    for code in compiled.co_consts:
        if type(code) is not CodeType or code.co_name.startswith('<'):
            continue
        declared = vars(module).get(code.co_name)
        if code.co_flags & 2:
            candidates = [(code.co_name, declared, code, None)]
        else:
            if type(declared) is not type or declared.__module__ != module.__name__:
                raise ImportError('IV65 declaring class/source mismatch.')
            result.append((code.co_name, declared, declared.__bases__, declared.__mro__))
            candidates = [(code.co_name+'.'+child.co_name, vars(declared).get(child.co_name), child, declared)
                          for child in code.co_consts if type(child) is CodeType and not child.co_name.startswith('<')]
        for identifier, function, expected, owner in candidates:
            expected_defaults = defaults.get(identifier)
            expected_kw = {'integer': False} if identifier == 'public_tensor' else None
            if identifier == 'cli':
                expected_kw = dict(verify=module.verify_record, check=module.source_self_check, stdin=None)
            if identifier == 'public_tensor':
                expected_defaults = None
            if (type(function) is not FunctionType or function.__module__ != module.__name__
                    or function.__globals__ is not vars(module) or function.__code__ != expected
                    or function.__defaults__ != expected_defaults or function.__kwdefaults__ != expected_kw
                    or (expected_defaults is not None and any(type(a) is not type(b)
                        for a,b in zip(function.__defaults__,expected_defaults)))
                    or (expected_kw is not None and any(type(function.__kwdefaults__[key]) is not type(value)
                        for key,value in expected_kw.items()))):
                raise ImportError('IV65 declaring function/code/default/global mismatch: '+identifier)
            if expected.co_freevars:
                if (expected.co_freevars != ('__class__',) or function.__closure__ is None
                        or len(function.__closure__) != 1 or function.__closure__[0].cell_contents is not owner):
                    raise ImportError('IV65 declaring closure mismatch.')
            elif function.__closure__ is not None:
                raise ImportError('IV65 unexpected declaring closure.')
            pending = [function.__code__]
            while pending:
                nested = pending.pop()
                if Path(nested.co_filename).resolve() != path:
                    raise ImportError('IV65 nested declaring code path mismatch.')
                pending.extend(child for child in nested.co_consts if type(child) is CodeType)
            result.append((identifier, function, function.__code__, function.__defaults__,
                           function.__kwdefaults__, function.__closure__, function.__globals__))
    return tuple(result)


def _certificate(module, path, source):
    if type(module) is not ModuleType:
        raise ImportError('IV65 cache requires actual modules.')
    declarations = _declarations(module,path,source)
    _value_identity(module)
    return (module,path,source,tuple(vars(module).items()),declarations)


def _identity(certificate):
    module, path, source, namespace, declarations = certificate
    if (type(module) is not ModuleType or module.__name__ not in sys.modules
            or sys.modules[module.__name__] is not module
            or Path(module.__file__).resolve() != path
            or not ((vars(module) is globals() and module.__name__ == '__main__'
                     and module.__spec__ is None and path == Path(__file__).resolve())
                    or (module.__spec__ is not None and Path(module.__spec__.origin).resolve() == path
                        and module.__spec__.loader is module.__loader__))
            or path.read_bytes() != source
            or tuple(vars(module)) != tuple(key for key, _ in namespace)
            or any(vars(module)[key] is not value for key, value in namespace)):
        raise ImportError('IV65 dependency module/path/source/namespace identity changed.')
    current = _declarations(module, path, source)
    _value_identity(module)
    if len(current) != len(declarations):
        raise ImportError('IV65 dependency declaration inventory changed.')
    for actual, saved in zip(current, declarations):
        if actual[0] != saved[0] or any(a is not b for a, b in zip(actual[1:], saved[1:])):
            raise ImportError('IV65 dependency function/code/default/global identity changed.')


def _membership(before, owned):
    added = dict(owned)
    root = Path(__file__).resolve().parents[1]
    support = {}
    for name, relative in (('book_iv_oracle_p13_generalization_authority','p13/generalization_authority.py'),
                           ('book_iv_oracle_p15_decoder_authority','p15/decoder_authority.py')):
        present, module = before[name]
        module = added.get(name,module)
        if present or name in added:
            if type(module) is not ModuleType or module.__name__ != name:
                raise ImportError('IV65 None/foreign readonly incumbent.')
            path = (root/relative).resolve()
            _identity(_certificate(module,path,path.read_bytes()))
            support[name] = module
    decoder = support.get('book_iv_oracle_p15_decoder_authority')
    generic = support.get('book_iv_oracle_p13_generalization_authority')
    if decoder is not None and (generic is None or decoder.__dict__.get('_GENERIC') is not generic
            or any(decoder.__dict__.get(key) is not generic.__dict__.get(key)
                   for key in ('Fault','require','rn','word','bit_exact'))):
        raise ImportError('IV65 readonly dependency alias collision before loader stage.')
    for name, (present, incumbent) in before.items():
        expected_present = present or name in added
        expected = added[name] if name in added else incumbent
        if (name in sys.modules) != expected_present or (expected_present and sys.modules[name] is not expected):
            raise ImportError('IV65 cache changed at spec/create/execute stage.')


def _load_authority():
    global _AUTHORITY_CERT
    if _AUTHORITY_CERT is not None:
        _identity(_AUTHORITY_CERT)
        module = _AUTHORITY_CERT[0]
        module._support()
        return module
    path = Path(__file__).resolve().with_name('evaluation_authority.py')
    name = 'book_iv_oracle_p15_iv65_evaluation_authority'
    names = (name, 'book_iv_oracle_p13_generalization_authority', 'book_iv_oracle_p15_decoder_authority')
    before = {key: (key in sys.modules, sys.modules.get(key)) for key in names}
    if before[name][0]:
        raise ImportError('IV65 refuses an uncertified authority incumbent, including None.')
    _membership(before, [])
    owned = []
    try:
        source = path.read_bytes()
        _membership(before, owned)
        spec = importlib.util.spec_from_file_location(name, path)
        _membership(before, owned)
        if (spec is None or spec.loader is None or spec.name != name
                or type(spec.origin) is not str or Path(spec.origin).resolve() != path):
            raise ImportError('IV65 authority spec is unavailable.')
        module = importlib.util.module_from_spec(spec)
        _membership(before, owned)
        if (type(module) is not ModuleType or module.__name__ != name
                or type(vars(module).get('__file__')) is not str or Path(module.__file__).resolve() != path
                or module.__spec__ is not spec or module.__loader__ is not spec.loader):
            raise ImportError('IV65 created authority module/file/spec identity collision.')
        sys.modules[name] = module
        owned.append((name, module))
        exec(compile(source, str(path), 'exec', dont_inherit=True), vars(module))
        owned.extend(module._LOAD_OWNED)
        _membership(before, owned)
        certificate = _certificate(module, path, source)
        _identity(certificate)
        module._support()
        _AUTHORITY_CERT = certificate
        return module
    except BaseException:
        if owned:
            parent = owned[0][1]
            for key, child in vars(parent).get('_LOAD_OWNED', []):
                if key in before and not before[key][0] and not any(key == item[0] for item in owned):
                    owned.append((key, child))
        for key, child in reversed(owned):
            if not before[key][0] and key in sys.modules and sys.modules[key] is child:
                del sys.modules[key]
        raise


_a = _load_authority()
Fault, require = _a.Fault, _a.require
MAX_FINITE_INTEGER = ((1 << 53)-1) << 971
_JSON_DECODER, _JSON_ERROR = json.JSONDecoder, json.JSONDecodeError
_JSON_DECODE_METHOD, _JSON_RAW_METHOD = _JSON_DECODER.decode, _JSON_DECODER.raw_decode
_SYNTAX_CODES = (json.JSONDecoder.decode.__code__, json.JSONDecoder.raw_decode.__code__,
                 json.decoder.JSONObject.__code__, json.decoder.JSONArray.__code__, json.decoder.py_scanstring.__code__)


class RequestFault(Fault):
    """This harness's parsing/request error; never modeled as a producer fault."""
    def __init__(self, reason):
        super().__init__('INVALID_REQUEST', reason)


def _pairs(items):
    result = {}
    for key, value in items:
        if key in result:
            raise RequestFault('Duplicate JSON field: '+key)
        result[key] = value
    return result


def _constant(text):
    raise RequestFault('Non-JSON constant: '+text)


def _integer(text):
    digits = text[1:] if text.startswith('-') else text
    if len(digits) > 309:
        raise RequestFault('JSON integer exceeds the local 309-digit limit.')
    value = -0.0 if text == '-0' else int(text)
    if not -MAX_FINITE_INTEGER <= value <= MAX_FINITE_INTEGER:
        raise RequestFault('JSON integer exceeds finite binary64 scope.')
    return value


def _floating(text):
    value = float(text)
    if not -MAX_FINITE_INTEGER <= value <= MAX_FINITE_INTEGER:
        raise RequestFault('JSON number must be finite binary64.')
    return value


def strict_json(source):
    _entry_identity()
    if type(source) is not str:
        raise RequestFault('JSON source must be a string.')
    hook_error = None
    def wrapped(callback):
        def invoke(value):
            nonlocal hook_error
            try:
                return callback(value)
            except BaseException as error:
                hook_error = error
                raise
        return invoke
    decoder = json.JSONDecoder(object_pairs_hook=wrapped(_pairs), parse_constant=wrapped(_constant),
                               parse_int=wrapped(_integer), parse_float=wrapped(_floating))
    decode = decoder.decode
    raw_decode = decoder.raw_decode if type(decoder) is _JSON_DECODER else None
    try:
        return decode(source)
    except _JSON_ERROR as error:
        if (json.JSONDecoder is not _JSON_DECODER or type(decoder) is not _JSON_DECODER
                or type(decode) is not MethodType or decode.__self__ is not decoder
                or decode.__func__ is not _JSON_DECODE_METHOD
                or type(raw_decode) is not MethodType or raw_decode.__self__ is not decoder
                or raw_decode.__func__ is not _JSON_RAW_METHOD
                or type(error) is not _JSON_ERROR or error is hook_error):
            raise
        tail = error.__traceback__
        while tail.tb_next is not None:
            tail = tail.tb_next
        if tail.tb_frame.f_code not in _SYNTAX_CODES or error.doc is not source:
            raise
        raise RequestFault('Malformed JSON.') from error


def finite_witness_numbers(record):
    pending = [(record, 0)]
    while pending:
        value, depth = pending.pop()
        require(depth <= 64, 'Witness nesting exceeds 64 levels.')
        if type(value) in (int, float):
            require(-MAX_FINITE_INTEGER <= value <= MAX_FINITE_INTEGER, 'Witness number must be finite binary64.')
        elif type(value) is dict:
            require(all(type(key) is str for key in value), 'Witness keys must be strings.')
            pending.extend((item, depth+1) for item in value.values())
        elif type(value) is list:
            pending.extend((item, depth+1) for item in value)
        else:
            require(type(value) in (str, bool, type(None)), 'Witness must be plain JSON data.')


def verify_record(state, record):
    _entry_identity()
    authority = _load_authority()
    return authority.verify(state, record)



def _check_changed_word(value):
    if not __debug__:
        raise RuntimeError('IV65 explicit checks require assertions; remove -O.')
    require(type(value) in (int, float) and -MAX_FINITE_INTEGER <= value <= MAX_FINITE_INTEGER,
            'WORD mutation requires a finite captured number.')
    number = float(value)
    changed = 1.0 if number == 0 else 0.0
    assert _a.word(number) != _a.word(changed)
    return changed


def check_public_mutation(state, record, mutate):
    if not __debug__:
        raise RuntimeError('IV65 explicit checks require assertions; remove -O.')
    verify_record(state, record)  # Baseline FIRST, before clone/traverse/callback.
    changed = deepcopy(record)
    mutate(changed)
    try:
        verify_record(state, changed)
    except Fault as error:
        if type(error) is not Fault or error.code != 'INVALID_WITNESS':
            raise
        return
    raise AssertionError('IV65 altered actual public witness was admitted.')


def _check_leaves(value, path):
    if not __debug__:
        raise RuntimeError('IV65 explicit checks require assertions; remove -O.')
    leaves = []
    if type(value) is dict:
        for key,item in value.items():
            leaves.extend(_check_leaves(item,path+(key,)))
    elif type(value) is list:
        for index,item in enumerate(value):
            leaves.extend(_check_leaves(item,path+(index,)))
    leaves.append((path,value))
    return leaves


def _check_replace(record, path, value):
    if not __debug__:
        raise RuntimeError('IV65 explicit checks require assertions; remove -O.')
    parent = record
    for key in path[:-1]:
        parent = parent[key]
    parent[path[-1]] = value


def check_whole_binding(state, record):
    if not __debug__:
        raise RuntimeError('IV65 explicit checks require assertions; remove -O.')
    report = verify_record(state,record)  # Before expected traversal or any callback.
    expected, helper, fault = _a.expected_public(state)
    for path,value in _check_leaves(expected,()):
        if type(value) is dict:
            replacement = dict(value, unadopted=0)
        elif type(value) is list:
            replacement = list(value)+[None]
        elif value is None:
            replacement = 0
        elif type(value) in (int,float):
            replacement = _check_changed_word(value) if type(value) is float else (1 if value == 0 else 0)
        elif type(value) is str:
            replacement = value+'!'
        elif type(value) is bool:
            replacement = not value
        else:
            continue
        if not path:
            continue
        def mutate(clone):
            if not __debug__:
                raise RuntimeError('IV65 explicit checks require assertions; remove -O.')
            _check_replace(clone,path,replacement)
        check_public_mutation(state,record,mutate)
        if type(value) is float and value == 0.0:
            replacement = -value
            check_public_mutation(state,record,mutate)
        if type(value) is int and value == 0:
            changed = deepcopy(record)
            _check_replace(changed,path,-0.0)
            _a.bit_exact(verify_record(state,changed),report)
    # Missing/additional/reordered fields and array members are independently bound.
    if type(record) is dict and record:
        def drop(clone):
            if not __debug__:
                raise RuntimeError('IV65 explicit checks require assertions; remove -O.')
            del clone[next(iter(clone))]
        check_public_mutation(state,record,drop)
        def reorder(clone):
            if not __debug__:
                raise RuntimeError('IV65 explicit checks require assertions; remove -O.')
            pairs = list(clone.items())
            clone.clear()
            clone.update(reversed(pairs))
        if len(record) > 1:
            check_public_mutation(state,record,reorder)
        def extra(clone):
            if not __debug__:
                raise RuntimeError('IV65 explicit checks require assertions; remove -O.')
            clone['unadopted'] = 0
        check_public_mutation(state,record,extra)

    return report


def check_actual_records(packets):
    if not __debug__:
        raise RuntimeError('IV65 explicit checks require assertions; remove -O.')
    assert type(packets) is list and packets, 'Supply actual baseline packets.'
    for packet in packets:
        check_whole_binding(packet['state'],packet['record'])


def source_self_check():
    if not __debug__:
        raise RuntimeError('IV65 explicit checks require assertions; remove -O.')
    authority = _load_authority()
    fixture = strict_json((Path(__file__).resolve().parents[2]/'fixtures/p15/iv65.json').read_text(encoding='utf-8'))
    authority.check_primitives()
    authority.check_raw_guards()
    authority.check_hand_anchors(fixture)
    check_json_contract()
    check_parser_identity()
    check_declaring_identity()
    check_cli_contract()
    check_cache_contract()
    check_public_contracts()


def cli(args=None, *, verify=verify_record, check=source_self_check, stdin=None):
    args = sys.argv[1:] if args is None else args
    if args == ['--self-check']:
        if not __debug__:
            raise RuntimeError('IV65 explicit checks require assertions; remove -O.')
        _entry_identity()
        check()
        print('IV65 explicit source checks complete.')
        return 0
    _entry_identity()
    if len(args) != 2 or args[0] != '--verify':
        print('Use --verify JSON|- or --self-check.', file=sys.stderr)
        return 2
    try:
        source = (sys.stdin.read() if stdin is None else stdin()) if args[1] == '-' else args[1]
        request = strict_json(source)
        if type(request) is not dict or list(request) != ['state', 'record']:
            raise RequestFault('Provide exactly ordered state, record.')
        report = verify(request['state'], request['record'])
    except Fault as error:
        if not ((type(error) is RequestFault and error.code == 'INVALID_REQUEST')
                or (type(error) is Fault and error.code in ('INVALID_WITNESS', 'INVALID_REQUEST'))):
            raise
        print(json.dumps(dict(status='verification-failed', chapter='IV-65', code=error.code,
                              reason=str(error)), ensure_ascii=True, allow_nan=False, separators=(',', ':')))
        return 1
    print(json.dumps(report, ensure_ascii=True, allow_nan=False, separators=(',', ':')))
    return 0


def check_json_contract():
    if not __debug__:
        raise RuntimeError('IV65 explicit checks require assertions; remove -O.')
    for source in ('{"x":1,"x":2}', 'NaN', 'Infinity', '-Infinity', '1e999', '1'+'0'*309, '{'):
        try:
            strict_json(source)
        except RequestFault as error:
            assert type(error) is RequestFault and error.code == 'INVALID_REQUEST'
        else:
            raise AssertionError('IV65 strict parser admitted an invalid source.')
    zero = strict_json('{"minus":-0,"floatMinus":-0.0,"plus":0}')
    assert _a.word(zero['minus']) == _a.word(zero['floatMinus']) == '8000000000000000'
    assert type(zero['plus']) is int and zero['plus'] == 0
    assert type(strict_json('1'+'0'*308)) is int
    try:
        finite_witness_numbers(1 << 2048)
    except Fault as error:
        assert type(error) is Fault and error.code == 'INVALID_WITNESS'
    else:
        raise AssertionError('IV65 oversized direct integer was admitted.')
    assert _check_changed_word(0.0) == 1.0 and _check_changed_word(-0.0) == 1.0
    assert _check_changed_word(float(MAX_FINITE_INTEGER)) == 0.0


def check_parser_identity():
    if not __debug__:
        raise RuntimeError('IV65 explicit checks require assertions; remove -O.')
    original = json.JSONDecoder
    source, mode = '1', 'hook'
    markers = (json.JSONDecodeError('foreign syntax',source,0),ValueError('hook value'),
               MemoryError('hook resource'),KeyboardInterrupt('hook interrupt'),RequestFault('exact hook fault'))
    for marker in markers:
        def hook(value):
            if not __debug__:
                raise RuntimeError('IV65 explicit checks require assertions; remove -O.')
            raise marker
        def factory(**options):
            if not __debug__:
                raise RuntimeError('IV65 explicit checks require assertions; remove -O.')
            if mode == 'hook':
                options['parse_int'] = hook
            decoder = _JSON_DECODER(**options)
            if mode == 'decode':
                decoder.decode = hook
            return decoder
        try:
            json.JSONDecoder = factory
            try:
                strict_json(source)
            except BaseException as error:
                assert error is marker
            else:
                raise AssertionError('IV65 swallowed a parser hook failure.')
        finally:
            json.JSONDecoder = original
    for source, mode in (('{', 'decode'), ('[1', 'hook')):
        try:
            _JSON_DECODER().decode(source)
        except _JSON_ERROR as error:
            marker = error
        else:
            raise AssertionError('The original decoder must reject the replay source.')
        try:
            json.JSONDecoder = factory
            try:
                strict_json(source)
            except BaseException as error:
                assert error is marker
            else:
                raise AssertionError('Earlier real syntax exceptions must escape unchanged.')
        finally:
            json.JSONDecoder = original
    marker = json.JSONDecodeError('foreign decoder syntax',source,0)
    class ForeignDecoder:
        def __init__(self, **options):
            if not __debug__:
                raise RuntimeError('IV65 explicit checks require assertions; remove -O.')
        def decode(self, value):
            if not __debug__:
                raise RuntimeError('IV65 explicit checks require assertions; remove -O.')
            raise marker
    try:
        json.JSONDecoder = ForeignDecoder
        try:
            strict_json(source)
        except BaseException as error:
            assert error is marker
        else:
            raise AssertionError('IV65 translated foreign decoder syntax.')
    finally:
        json.JSONDecoder = original


def check_declaring_identity():
    if not __debug__:
        raise RuntimeError('IV65 explicit checks require assertions; remove -O.')
    _entry_identity()
    authority = _load_authority()
    # Legitimate readonly incumbents need no D-owned stamp or unique certificate attribute.
    for certificate in authority._SUPPORT_CERTS:
        module,path,source,namespace,declarations = certificate
        authority._identity(authority._certificate(module,path,source))
        assert tuple(vars(module).items()) == namespace
    for certificate in (_ENTRY_CERTS[0],_AUTHORITY_CERT,*authority._SUPPORT_CERTS):
        module,path,source,namespace,declarations = certificate
        clone = ModuleType(module.__name__)
        vars(clone).update(vars(module))
        try:
            _certificate(clone,path,source)
        except ImportError as error:
            assert type(error) is ImportError
        else:
            raise AssertionError('IV65 foreign declaring globals were admitted.')


def check_cli_contract():
    if not __debug__:
        raise RuntimeError('IV65 explicit checks require assertions; remove -O.')
    calls, output = [], StringIO()
    marker = RuntimeError('same unknown query object')
    def query(state, record):
        if not __debug__:
            raise RuntimeError('IV65 explicit checks require assertions; remove -O.')
        calls.append(('query', state, record))
        return dict(status='injected-query-only')
    def checks():
        if not __debug__:
            raise RuntimeError('IV65 explicit checks require assertions; remove -O.')
        calls.append(('check',))
    def reading():
        if not __debug__:
            raise RuntimeError('IV65 explicit checks require assertions; remove -O.')
        calls.append(('stdin',))
        return '{"state":{},"record":{}}'
    def unknown(state, record):
        if not __debug__:
            raise RuntimeError('IV65 explicit checks require assertions; remove -O.')
        raise marker
    with redirect_stdout(output):
        assert cli(['--verify','{"state":{},"record":{}}'], verify=query, check=checks) == 0
        assert calls == [('query', {}, {})]
        calls.clear()
        assert cli(['--verify','-'], verify=query, check=checks, stdin=reading) == 0
        assert calls == [('stdin',), ('query', {}, {})]
        calls.clear()
        assert cli(['--verify','{"record":{},"state":{}}'], verify=query, check=checks) == 1
        assert not calls
        assert cli(['--self-check'], verify=query, check=checks) == 0 and calls == [('check',)]
        try:
            cli(['--verify','{"state":{},"record":{}}'], verify=unknown, check=checks)
        except RuntimeError as error:
            assert error is marker
        else:
            raise AssertionError('IV65 swallowed an unknown query error.')
    # Noargs is usage, not an implicit check. stderr is retained for owner inspection.
    assert cli([], verify=query, check=checks) == 2


def check_public_contracts():
    if not __debug__:
        raise RuntimeError('IV65 explicit checks require assertions; remove -O.')
    calls = []
    marker = RuntimeError('baseline must precede clone or traversal')
    class Unreadable(dict):
        def __iter__(self):
            if not __debug__:
                raise RuntimeError('IV65 explicit checks require assertions; remove -O.')
            raise marker
        def __deepcopy__(self, memo):
            if not __debug__:
                raise RuntimeError('IV65 explicit checks require assertions; remove -O.')
            raise marker
    record = Unreadable()
    def mutate(clone):
        if not __debug__:
            raise RuntimeError('IV65 explicit checks require assertions; remove -O.')
        calls.append(clone)
    # No synthesized positive public record: invalid baselines must stop callback admission.
    for operation in (verify_record,check_whole_binding):
        try:
            operation({}, record)
        except Fault as error:
            assert type(error) is Fault and error.code == 'INVALID_WITNESS'
        else:
            raise AssertionError('IV65 incomplete actual baseline admitted.')
    try:
        check_public_mutation({}, record, mutate)
    except Fault as error:
        assert type(error) is Fault and error.code == 'INVALID_WITNESS'
    else:
        raise AssertionError('IV65 mutation bypassed baseline verification.')
    assert not calls
    _a.check_public_guards()


def check_cache_contract():
    if not __debug__:
        raise RuntimeError('IV65 explicit checks require assertions; remove -O.')
    authority = _load_authority()
    assert authority is _a and authority._TRACE._GENERIC is authority._RN
    certificates = [_AUTHORITY_CERT, *authority._SUPPORT_CERTS]
    for certificate in certificates:
        module, path, source, namespace, declarations = certificate
        validator = _identity if module is authority else authority._identity
        try:
            validator((module, path, source+b' ', namespace, declarations))
        except ImportError as error:
            assert type(error) is ImportError
        else:
            raise AssertionError('IV65 mismatched source certificate was admitted.')
        # Class records pin bases/MRO; function records pin code/defaults/closure/globals.
        class_index = function_index = None
        for index, declaration in enumerate(declarations):
            if type(declaration[1]) is type and class_index is None:
                class_index = index
            elif type(declaration[1]) is FunctionType and function_index is None:
                function_index = index
        assert class_index is not None and function_index is not None
        for declaration_index, length, fields in ((class_index, 4, (2,3)),
                                                  (function_index, 7, (2,3,4,5,6))):
            declaration = declarations[declaration_index]
            assert len(declaration) == length
            for field in fields:
                altered = list(declaration)
                altered[field] = check_cache_contract.__code__ if length == 7 and field == 2 else object()
                changed = (*declarations[:declaration_index], tuple(altered), *declarations[declaration_index+1:])
                try:
                    validator((module,path,source,namespace,changed))
                except ImportError as error:
                    assert type(error) is ImportError
                else:
                    raise AssertionError('IV65 declaring certificate field mismatch admitted.')
        aliases = tuple((key,object() if key == 'rn' else value) for key,value in namespace)
        if any(key == 'rn' for key,value in namespace):
            try:
                validator((module,path,source,aliases,declarations))
            except ImportError as error:
                assert type(error) is ImportError
            else:
                raise AssertionError('IV65 saved alias identity mismatch admitted.')
        name = module.__name__
        saved = sys.modules[name]
        try:
            sys.modules[name] = None
            try:
                _load_authority()
            except ImportError as error:
                assert type(error) is ImportError
            else:
                raise AssertionError('IV65 None cache incumbent was admitted.')
            assert name in sys.modules and sys.modules[name] is None
        finally:
            sys.modules[name] = saved
    assert _load_authority() is authority


def _entry_identity():
    if len(_ENTRY_CERTS) != 1:
        raise ImportError('IV65 entry certificate identity missing.')
    _identity(_ENTRY_CERTS[0])


_ENTRY_CERTS.append(_certificate(sys.modules[__name__], Path(__file__).resolve(), Path(__file__).read_bytes()))
if __name__ == '__main__':
    raise SystemExit(cli())
