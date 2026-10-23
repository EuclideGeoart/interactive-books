"""IV64 independent CLI — complete adopted public binding, checks UNRUN.

Only --verify ordered {state,record} JSON|- or explicit --self-check.
No arguments are usage error2; no query/import invokes a self-check.
"""
from pathlib import Path
from types import CodeType, FunctionType, ModuleType
import importlib.util
import json
import sys

_MISSING = object()
_DECLARATIONS = {}
_JSON_DECODER = json.JSONDecoder
_SYNTAX_CODES = (json.JSONDecoder.decode.__code__, json.JSONDecoder.raw_decode.__code__,
                 json.decoder.JSONObject.__code__, json.decoder.JSONArray.__code__,
                 json.decoder.py_scanstring.__code__)


def _module_file(module, path):
    if type(module) is not ModuleType:
        raise ImportError('IV64 entry cache requires an actual module.')
    filename = module.__dict__.get('__file__')
    if type(filename) not in (str, type(path)) or Path(filename).resolve() != path:
        raise ImportError('IV64 entry module real-file identity collision.')
    spec = module.__dict__.get('__spec__')
    origin = getattr(spec,'origin',None)
    own_script = module.__dict__ is globals() and module.__name__ == '__main__' and spec is None
    if not own_script and (type(origin) is not str or Path(origin).resolve() != path):
        raise ImportError('IV64 entry module specification identity collision.')


def _source_identity(module, path):
    _module_file(module, path)
    source_bytes = path.read_bytes()
    source = compile(source_bytes, str(path), 'exec', dont_inherit=True)
    declarations = []
    for code in source.co_consts:
        if type(code) is not CodeType or code.co_name.startswith('<'):
            continue
        declared = module.__dict__.get(code.co_name)
        if code.co_flags & 2:
            candidates = ((declared, code),)
        else:
            if type(declared) is not type or declared.__module__ != module.__name__:
                raise ImportError('IV64 entry declaring class identity collision: '+code.co_name)
            declarations.append((declared,declared.__bases__,declared.__mro__))
            candidates = tuple((vars(declared).get(child.co_name), child) for child in code.co_consts
                               if type(child) is CodeType and not child.co_name.startswith('<'))
        for function, expected in candidates:
            if (type(function) is not FunctionType or function.__globals__ is not module.__dict__
                    or function.__module__ != module.__name__ or function.__code__ != expected
                    or Path(function.__code__.co_filename).resolve() != path):
                raise ImportError('IV64 entry declaring function/source identity collision: '+expected.co_name)
            pending = [function.__code__]
            while pending:
                nested = pending.pop()
                if Path(nested.co_filename).resolve() != path:
                    raise ImportError('IV64 entry nested declaring code path collision.')
                pending.extend(child for child in nested.co_consts if type(child) is CodeType)
            declarations.append((function,function.__code__,function.__defaults__,function.__kwdefaults__,function.__closure__))
    certificate = tuple(declarations)
    previous = _DECLARATIONS.get(module)
    if previous is not None and (previous[0] != source_bytes or len(previous[1]) != len(certificate) or any(
            len(old) != len(new) or any(left is not right for left,right in zip(old,new))
            for old,new in zip(previous[1],certificate))):
        raise ImportError('IV64 entry pinned declaration/code identity changed.')
    _DECLARATIONS[module] = (source_bytes,certificate)


def _guard_modules(entries, expected):
    for name, path in entries:
        module = expected[name]
        if sys.modules.get(name, _MISSING) is not module:
            raise ImportError('IV64 entry incumbent identity changed: '+name)
        if module is not _MISSING:
            _module_file(module, path)
            if module.__dict__.get('__name__') != name:
                raise ImportError('IV64 entry declaring module/cache name collision.')
            _source_identity(module, path)
    generic, decoder, systems = (expected[name] for name, _ in entries)
    if decoder is not _MISSING and (generic is _MISSING or decoder.__dict__.get('_GENERIC') is not generic):
        raise ImportError('IV64 entry decoder dependency identity collision.')
    if systems is not _MISSING and (decoder is _MISSING or systems.__dict__.get('_BASE') is not decoder):
        raise ImportError('IV64 entry systems dependency identity collision.')
    for module, dependency, aliases in ((decoder,generic,('Fault','require','rn','word','bit_exact')),
                                        (systems,decoder,('Fault','word','rn','bit_exact'))):
        if module is not _MISSING:
            for alias in aliases:
                if module.__dict__.get(alias) is not dependency.__dict__.get(alias):
                    raise ImportError('IV64 entry alias dependency identity collision.')


def _authority_module():
    root = Path(__file__).resolve().parents[1]
    entries = (('book_iv_oracle_p13_generalization_authority', root/'p13'/'generalization_authority.py'),
               ('book_iv_oracle_p15_decoder_authority', root/'p15'/'decoder_authority.py'),
               ('book_iv_oracle_p15_systems_authority', root/'p15'/'systems_authority.py'))
    expected = {name: sys.modules.get(name, _MISSING) for name, _ in entries}
    owned = []
    try:
        _guard_modules(entries, expected)
        for name, path in entries:
            if expected[name] is not _MISSING:
                continue
            spec = importlib.util.spec_from_file_location(name, path)
            _guard_modules(entries, expected)
            if (spec is None or getattr(spec,'loader',None) is None or getattr(spec,'name',None) != name
                    or type(getattr(spec,'origin',None)) is not str or Path(spec.origin).resolve() != path):
                raise ImportError('IV64 entry specification identity collision.')
            module = importlib.util.module_from_spec(spec)
            _guard_modules(entries, expected)
            _module_file(module, path)
            sys.modules[name] = module
            owned.append((name, module))
            expected[name] = module
            spec.loader.exec_module(module)
            _guard_modules(entries, expected)
        return expected[entries[-1][0]]
    except BaseException:
        for name, module in reversed(owned):
            if sys.modules.get(name, _MISSING) is module:
                del sys.modules[name]
            _DECLARATIONS.pop(module,None)
        raise


AUTHORITY = _authority_module()
Fault = AUTHORITY.Fault


class JSONFault(Fault):
    def __init__(self, reason):
        super().__init__('INVALID_JSON', reason)


class RequestFault(Fault):
    def __init__(self, reason):
        super().__init__('INVALID_REQUEST', reason)


def _pairs(items):
    result = {}
    for key, value in items:
        if key in result:
            raise JSONFault('Duplicate JSON object key '+key)
        result[key] = value
    return result


def _constant(token):
    raise JSONFault('Nonstandard JSON numeric token '+token)


def _integer(token):
    digits = token[1:] if token.startswith('-') else token
    if len(digits) > 309:
        raise JSONFault('JSON integer exceeds the local 309-digit bound.')
    if token == '-0':
        return -0.0
    value = int(token)
    if not -AUTHORITY.MAX_FINITE_INTEGER <= value <= AUTHORITY.MAX_FINITE_INTEGER:
        raise JSONFault('JSON integer exceeds finite binary64 scope.')
    return value


def _floating(token):
    value = float(token)
    if not -sys.float_info.max <= value <= sys.float_info.max:
        raise JSONFault('JSON number must be finite.')
    return value


def read_json(source):
    if type(source) is not str:
        raise JSONFault('JSON source must be an actual string.')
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
    try:
        return decoder.decode(source)
    except json.JSONDecodeError as error:
        if type(decoder) is not _JSON_DECODER or type(error) is not json.JSONDecodeError or error is hook_error:
            raise
        tail = error.__traceback__
        while tail.tb_next is not None:
            tail = tail.tb_next
        if tail.tb_frame.f_code not in _SYNTAX_CODES or error.doc is not source:
            raise
        raise JSONFault(str(error)) from error


def failure(error):
    # Gate exact class AND known code before reading evidence or projecting diagnostics.
    owned_json = type(error) is JSONFault and type(error.code) is str and error.code == 'INVALID_JSON'
    owned_request = type(error) is RequestFault and type(error.code) is str and error.code == 'INVALID_REQUEST'
    if not (owned_json or owned_request or AUTHORITY.known_fault(error)):
        raise error
    return dict(status='verification-failed', chapter='IV-64', code=error.code, reason=str(error))


def verify_request(request):
    _entry_identity()
    if type(request) is not dict or list(request) != ['state', 'record']:
        raise RequestFault('Provide exactly ordered {state,record}.')
    return AUTHORITY.verify(request['state'], request['record'])


def main(argv):
    if argv == ['--self-check']:
        if not __debug__:
            raise RuntimeError('IV64 explicit checks require assertions; remove -O.')
        fixture = Path(__file__).resolve().parents[2]/'fixtures'/'p15'/'iv64.json'
        AUTHORITY.self_check(read_json(fixture.read_text(encoding='utf-8')))
        check_cli_contract()
        check_loader_identity()
        check_declaring_identity()
        check_optimized()
        print('IV64 explicit independent checks complete; actual producer capture campaign remains separate; no timing or chapter acceptance.')
        return 0
    if len(argv) != 2 or argv[0] != '--verify':
        print('Usage: iv64_exact.py --verify JSON|- | --self-check', file=sys.stderr)
        return 2
    try:
        source = sys.stdin.read() if argv[1] == '-' else argv[1]
        report = verify_request(read_json(source))
    except Fault as error:
        report = failure(error)
        print(json.dumps(report, allow_nan=False))
        return 1
    print(json.dumps(report, allow_nan=False))
    return 0


def run():
    return main(sys.argv[1:])


def _entry_identity():
    module = sys.modules.get(__name__)
    if type(module) is not ModuleType or module.__dict__ is not globals():
        raise ImportError('IV64 entry declaring module identity changed.')
    _source_identity(module,Path(__file__).resolve())


def check_cli_contract():
    if not __debug__:
        raise RuntimeError('IV64 explicit checks require assertions; remove -O.')
    import contextlib
    import io
    assert AUTHORITY.word(read_json('-0')) == '8000000000000000'
    assert AUTHORITY.word(read_json('-0.0')) == '8000000000000000'
    assert read_json('1') == 1 and read_json('1.0') == 1.0
    assert read_json(str(AUTHORITY.MAX_FINITE_INTEGER)) == AUTHORITY.MAX_FINITE_INTEGER
    for source in ('{"a":1,"a":2}', 'NaN', 'Infinity', '-Infinity', '1e9999', '9'*5000,
                   str(AUTHORITY.MAX_FINITE_INTEGER+1), '{', '[1,]', '{} trailing'):
        error = AUTHORITY._expect_error(JSONFault, lambda: read_json(source))
        assert error.code == 'INVALID_JSON'
    class ForeignSyntax(json.JSONDecodeError):
        pass
    class ForeignJSONFault(JSONFault):
        pass
    class ForeignInputFault(AUTHORITY.InputFault):
        pass
    markers = (ValueError('unknown parser value'), MemoryError('unknown parser resource'),
               json.JSONDecodeError('unknown hook syntax', '{}', 0),
               ForeignSyntax('unknown syntax subclass', '{}', 0),
               ForeignJSONFault('unknown JSON fault subclass'),
               ForeignInputFault('NONFINITE', 'unknown', 'subclass'),
               Fault('UNKNOWN_CODE', 'unknown authority code'))
    def unknown(value):
        if not __debug__:
            raise RuntimeError('IV64 explicit checks require assertions; remove -O.')
        raise marker
    for hook_name, source in (('_pairs', '{}'), ('_integer', '1'), ('_floating', '1.0'), ('_constant', 'NaN')):
        original = globals()[hook_name]
        try:
            globals()[hook_name] = unknown
            for marker in markers:
                AUTHORITY._expect_error(type(marker), lambda: read_json(source), marker)
                with contextlib.redirect_stdout(io.StringIO()):
                    AUTHORITY._expect_error(type(marker), lambda: main(['--verify', source]), marker)
        finally:
            globals()[hook_name] = original
    for marker in markers[4:]:
        AUTHORITY._expect_error(type(marker), lambda: failure(marker), marker)
    class ForeignDecoder:
        def __init__(self, **hooks):
            if not __debug__:
                raise RuntimeError('IV64 explicit checks require assertions; remove -O.')
        def decode(self, source):
            if not __debug__:
                raise RuntimeError('IV64 explicit checks require assertions; remove -O.')
            raise marker
    original_decoder = json.JSONDecoder
    try:
        json.JSONDecoder = ForeignDecoder
        for marker in (json.JSONDecodeError('foreign decode syntax', '{}', 0), MemoryError('foreign decode resource')):
            AUTHORITY._expect_error(type(marker), lambda: read_json('{}'), marker)
    finally:
        json.JSONDecoder = original_decoder
    for request in ({}, [], dict(record={}, state={}), dict(state={}, record={}, extra=0)):
        AUTHORITY._expect_error(RequestFault, lambda: verify_request(request))
    with contextlib.redirect_stderr(io.StringIO()):
        for args in ([], ['--verify'], ['--unknown', '{}'], ['--self-check', '{}'], ['{}']):
            assert main(args) == 2
    marker = RuntimeError('IV64 no implicit checks')
    original_check, original_verify = AUTHORITY.self_check, AUTHORITY.verify
    def forbidden(*args):
        if not __debug__:
            raise RuntimeError('IV64 explicit checks require assertions; remove -O.')
        raise marker
    try:
        AUTHORITY.self_check = forbidden
        literal = '{"state":{"helper":"DEFAULT_IV64"},"record":{"B":1,"L":2,"T":3,"D":2,"M":4,"Hq":2,"Hkv":1,"F":8,"V":8,"weightBits":16,"kvBits":16}}'
        output = io.StringIO()
        with contextlib.redirect_stdout(output):
            assert main(['--verify',literal]) == 0
        assert list(read_json(output.getvalue())) == ['status','chapter','scope','helper']
        original_stdin = sys.stdin
        try:
            sys.stdin = io.StringIO(literal)
            with contextlib.redirect_stdout(io.StringIO()):
                assert main(['--verify','-']) == 0
        finally:
            sys.stdin = original_stdin
        literal_fault = '{"state":[],"record":{"status":"unavailable","code":"INVALID_INPUT","reason":"state must be a plain object."}}'
        with contextlib.redirect_stdout(io.StringIO()):
            assert main(['--verify',literal_fault]) == 0
        for calls, reason in ((1,'Trace calls must be a list.'),
                ([dict(label='',id='bad',equation='',explanation='',inputs={},outputs={})],
                 'Each trace call requires ordered id,label,equation,explanation,inputs,outputs.')):
            request = dict(state=dict(helper='systemsTrace',calls=calls),
                record=dict(error=dict(code='INVALID_REQUEST',reason=reason),trace=dict(outputs={},steps=[])))
            output = io.StringIO()
            with contextlib.redirect_stdout(output):
                assert main(['--verify',json.dumps(request,allow_nan=False)]) == 1
            report = read_json(output.getvalue())
            assert list(report) == ['status','chapter','code','reason']
            assert report['status'] == 'verification-failed' and report['code'] == 'INVALID_REQUEST'
        for source in ('{"state":{},"record":{}}', '{'):
            output = io.StringIO()
            with contextlib.redirect_stdout(output):
                assert main(['--verify', source]) == 1
            report = read_json(output.getvalue())
            assert list(report) == ['status', 'chapter', 'code', 'reason']
            assert report['code'] == ('INVALID_JSON' if source == '{' else 'INVALID_WITNESS')
        output = io.StringIO()
        original_stdin = sys.stdin
        try:
            sys.stdin = io.StringIO('{"state":{},"record":{}}')
            with contextlib.redirect_stdout(output):
                assert main(['--verify', '-']) == 1
        finally:
            sys.stdin = original_stdin
        AUTHORITY.verify = forbidden
        AUTHORITY._expect_error(RuntimeError, lambda: main(['--verify', '{"state":{},"record":{}}']), marker)
        AUTHORITY._expect_error(RuntimeError, lambda: main(['--self-check']), marker)
    finally:
        AUTHORITY.self_check, AUTHORITY.verify = original_check, original_verify


def check_loader_identity():
    if not __debug__:
        raise RuntimeError('IV64 explicit checks require assertions; remove -O.')
    root = Path(__file__).resolve().parents[1]
    AUTHORITY.check_loader_contract(_authority_module, (
        ('book_iv_oracle_p13_generalization_authority', root/'p13'/'generalization_authority.py'),
        ('book_iv_oracle_p15_decoder_authority', root/'p15'/'decoder_authority.py'),
        ('book_iv_oracle_p15_systems_authority', root/'p15'/'systems_authority.py')))


def check_declaring_identity():
    if not __debug__:
        raise RuntimeError('IV64 explicit checks require assertions; remove -O.')
    _entry_identity()
    AUTHORITY.check_declaring_identity()
    path = Path(AUTHORITY.__file__).resolve()
    _source_identity(AUTHORITY,path)
    original, code = AUTHORITY.verify, AUTHORITY.verify.__code__
    try:
        AUTHORITY.verify = FunctionType(code,AUTHORITY.__dict__,original.__name__,original.__defaults__,original.__closure__)
        AUTHORITY._expect_error(ImportError,lambda: _source_identity(AUTHORITY,path))
        AUTHORITY.verify = original
        original.__code__ = AUTHORITY.known_fault.__code__
        AUTHORITY._expect_error(ImportError,lambda: _source_identity(AUTHORITY,path))
    finally:
        AUTHORITY.verify = original
        original.__code__ = code
    _source_identity(AUTHORITY,path)


def check_optimized():
    if not __debug__:
        raise RuntimeError('IV64 explicit checks require assertions; remove -O.')
    import subprocess
    source = r'''
import importlib.util, sys, types
spec = importlib.util.spec_from_file_location('iv64_optimized_entry',sys.argv[1])
entry = importlib.util.module_from_spec(spec)
sys.modules[spec.name] = entry
spec.loader.exec_module(entry)
explicit = {'_expect_error','_expect_fault','_subset','_changed_word','_leaves','_at','_replace','self_check'}
for module in (entry,entry.AUTHORITY):
    stack = [value.__code__ for name,value in vars(module).items()
             if type(value) is types.FunctionType and (name.startswith('check_') or name in explicit)]
    while stack:
        code = stack.pop()
        stack.extend(child for child in code.co_consts if type(child) is types.CodeType)
        if not code.co_flags & 2 or code.co_name.startswith('<'):
            continue
        cell = (lambda value: lambda: value)(None).__closure__[0]
        function = types.FunctionType(code,vars(module),closure=tuple(cell for _ in code.co_freevars))
        try:
            function(*([None]*code.co_argcount),**{name:None for name in code.co_varnames[code.co_argcount:code.co_argcount+code.co_kwonlyargcount]})
        except RuntimeError as error:
            if str(error) != 'IV64 explicit checks require assertions; remove -O.':
                raise
        else:
            raise RuntimeError('An explicit check did work under -O: '+code.co_qualname)
request = {'state':{'helper':'DEFAULT_IV64'},'record':{'B':1,'L':2,'T':3,'D':2,'M':4,'Hq':2,'Hkv':1,'F':8,'V':8,'weightBits':16,'kvBits':16}}
if entry.verify_request(request)['status'] != 'verified-helper':
    raise RuntimeError('Ordinary helper verification did not remain active under -O.')
try:
    entry.AUTHORITY.verify(request['state'],{})
except entry.Fault as error:
    if type(error) is not entry.Fault or error.code != 'INVALID_WITNESS':
        raise
else:
    raise RuntimeError('Ordinary verification lost its runtime checks under -O.')
try:
    entry.main(['--self-check'])
except RuntimeError as error:
    if str(error) != 'IV64 explicit checks require assertions; remove -O.':
        raise
else:
    raise RuntimeError('Self-check did not refuse -O before fixture I/O.')
'''
    result = subprocess.run([sys.executable,'-O','-c',source,str(Path(__file__).resolve())],capture_output=True,text=True,check=False)
    assert result.returncode == 0, result.stderr


if __name__ == '__main__':
    raise SystemExit(run())
