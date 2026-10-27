"""IV66 independent authority entry FIRST. SOURCE ONLY; ALL checks UNRUN.

Strict --verify ordered{state,record} JSON|- or --self-check only. Public
verification binds the signed actual inventory; no check executes implicitly.
"""
from pathlib import Path
from types import MethodType, ModuleType
import importlib.util
import json
import sys

_AUTHORITY_CERT = None
_ENTRY_CERT = None


def _load_authority(*, observe=False):
    global _AUTHORITY_CERT
    if _AUTHORITY_CERT is not None:
        module = _AUTHORITY_CERT[0]
        result = module._identity(_AUTHORITY_CERT, observe=True) if observe else module._identity(_AUTHORITY_CERT)
        return (module, result[1]) if observe else module
    path = Path(__file__).resolve().with_name('capstone_authority.py')
    name = 'book_iv_oracle_p15_iv66_capstone_authority'
    if name in sys.modules:
        raise ImportError('IV66 refuses an uncertified owned authority incumbent, including None.')
    source = path.read_bytes()
    spec = importlib.util.spec_from_file_location(name, path)
    if name in sys.modules:
        raise ImportError('IV66 owned authority cache changed at spec stage.')
    if (spec is None or spec.loader is None or spec.name != name
            or type(spec.origin) is not str or Path(spec.origin).resolve() != path):
        raise ImportError('IV66 owned authority spec identity differs.')
    module = importlib.util.module_from_spec(spec)
    if name in sys.modules:
        raise ImportError('IV66 owned authority cache changed at create stage.')
    if (type(module) is not ModuleType or module.__name__ != name or module.__spec__ is not spec
            or module.__loader__ is not spec.loader or type(vars(module).get('__file__')) is not str
            or Path(module.__file__).resolve() != path):
        raise ImportError('IV66 owned authority create identity differs.')
    sys.modules[name] = module
    try:
        # The owned authority has no project-import side effects: support is lazy.
        exec(compile(source, str(path), 'exec', dont_inherit=True), vars(module))
        if path.read_bytes() != source:
            raise ImportError('IV66 owned authority source changed during loading.')
        certificate = module._certificate(module, path)
        result = module._identity(certificate, observe=True) if observe else module._identity(certificate)
        _AUTHORITY_CERT = certificate
        return (module, result[1]) if observe else module
    except BaseException:
        if name in sys.modules and sys.modules[name] is module:
            del sys.modules[name]
        raise


_a = _load_authority()
Fault = _a.Fault
MAX_FINITE_INTEGER = ((1 << 53)-1) << 971
_JSON_DECODER, _JSON_ERROR = json.JSONDecoder, json.JSONDecodeError
_JSON_DECODE_METHOD, _JSON_RAW_METHOD = _JSON_DECODER.decode, _JSON_DECODER.raw_decode
_JSON_INIT_METHOD, _JSON_NEW_METHOD = _JSON_DECODER.__init__, _JSON_DECODER.__new__
_JSON_DECODE_CODE, _JSON_RAW_CODE, _JSON_INIT_CODE = _JSON_DECODE_METHOD.__code__, _JSON_RAW_METHOD.__code__, _JSON_INIT_METHOD.__code__
_JSON_SCANNER_FACTORY = json.scanner.make_scanner
_JSON_OBJECT, _JSON_ARRAY, _JSON_STRING = json.decoder.JSONObject, json.decoder.JSONArray, json.decoder.scanstring
_SYNTAX_CODES = (_JSON_DECODE_METHOD.__code__, _JSON_RAW_METHOD.__code__,
                 json.decoder.JSONObject.__code__, json.decoder.JSONArray.__code__, json.decoder.py_scanstring.__code__) + tuple(
                     code for code in json.scanner.py_make_scanner.__code__.co_consts
                     if type(code) is type(_JSON_DECODE_CODE))


class RequestFault(Fault):
    """Own exact parser/request failure, never a producer unavailable verdict."""
    def __init__(self, reason):
        super().__init__('INVALID_REQUEST', reason)


def _entry_identity(*, observe=False):
    entry = None
    if observe:
        _, authority = _load_authority(observe=True)
    else:
        _load_authority()
    if _ENTRY_CERT is not None:
        if observe:
            _, entry = _a._identity(_ENTRY_CERT, observe=True)
        else:
            _a._identity(_ENTRY_CERT)
    if observe:
        if (_ENTRY_CERT is None or not _a._issued_observation(authority)
                or not _a._issued_observation(entry) or entry[1] is not True
                or not any(identifier == '_entry_identity' and codes[0] is _entry_identity.__code__
                           and namespace is globals() for identifier, codes, namespace in entry[3][0])):
            raise ImportError('IV66 missing or foreign owned entry observation.')
        _a._pin_observation(authority, _a, Path(_a._identity.__code__.co_filename))
        owner = sys._getframe()
        if (not _a._observation_path(authority, owner, entry)
                or not _a._observation_path(entry, owner, entry)):
            raise ImportError('IV66 disconnected owned entry observation.')
        faults = tuple(next(cls for identifier, cls, _ in authority[3][1] if identifier == name)
                       for name in ('Fault', 'StageFault', 'FactoryFault'))
        owned = _a._owned_provenance()
        return (owned[0], faults, owned[2], owned[3]), (authority, entry)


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
        raise RequestFault('JSON integer exceeds the local309-digit limit.')
    value = -0.0 if text == '-0' else int(text)
    if not -MAX_FINITE_INTEGER <= value <= MAX_FINITE_INTEGER:
        raise RequestFault('JSON integer exceeds finite binary64 scope.')
    return value


def _floating(text):
    value = float(text)
    if not -MAX_FINITE_INTEGER <= value <= MAX_FINITE_INTEGER:
        raise RequestFault('JSON number must be finite binary64.')
    return value


_JSON_HOOKS = tuple((hook, hook.__code__, hook.__globals__) for hook in (_pairs, _constant, _integer, _floating))


def strict_json(source):
    _entry_identity()
    admitted_error = None
    if type(source) is not str:
        admitted_error = RequestFault('JSON source must be a string.')
        raise admitted_error
    hook_event = None
    decoder = decode = raw_decode = None
    def wrapped(callback):
        def invoke(value):
            nonlocal hook_event
            try:
                return callback(value)
            except BaseException as error:
                # Capture this actual hook traceback before any outer rethrow.
                hook_event = (error, callback, error.__traceback__, invoke.__code__)
                raise
        return invoke
    hooks = tuple(wrapped(callback) for callback, _, _ in _JSON_HOOKS)
    library_before = (json.JSONDecoder is _JSON_DECODER and _JSON_DECODER.__init__ is _JSON_INIT_METHOD
                      and _JSON_DECODER.__new__ is _JSON_NEW_METHOD and json.scanner.make_scanner is _JSON_SCANNER_FACTORY
                      and json.decoder.JSONDecodeError is _JSON_ERROR and json.JSONDecodeError is _JSON_ERROR
                      and json.decoder.JSONObject is _JSON_OBJECT and json.decoder.JSONArray is _JSON_ARRAY
                      and json.decoder.scanstring is _JSON_STRING)
    def original_invocation():
        return (library_before and json.JSONDecoder is _JSON_DECODER and type(decoder) is _JSON_DECODER
                and json.decoder.JSONDecodeError is _JSON_ERROR and json.JSONDecodeError is _JSON_ERROR
                and json.decoder.JSONObject is _JSON_OBJECT and json.decoder.JSONArray is _JSON_ARRAY and json.decoder.scanstring is _JSON_STRING
                and decoder.parse_object is _JSON_OBJECT and decoder.parse_array is _JSON_ARRAY and decoder.parse_string is _JSON_STRING
                and _JSON_DECODER.__init__ is _JSON_INIT_METHOD and _JSON_INIT_METHOD.__code__ is _JSON_INIT_CODE
                and _JSON_DECODER.__new__ is _JSON_NEW_METHOD and json.scanner.make_scanner is _JSON_SCANNER_FACTORY
                and type(decode) is MethodType and decode.__self__ is decoder and decode.__func__ is _JSON_DECODE_METHOD
                and _JSON_DECODE_METHOD.__code__ is _JSON_DECODE_CODE
                and type(raw_decode) is MethodType and raw_decode.__self__ is decoder and raw_decode.__func__ is _JSON_RAW_METHOD
                and _JSON_RAW_METHOD.__code__ is _JSON_RAW_CODE
                and decoder.object_pairs_hook is hooks[0] and decoder.parse_constant is hooks[1]
                and decoder.parse_int is hooks[2] and decoder.parse_float is hooks[3]
                and all(callback.__code__ is code and callback.__globals__ is namespace
                        for callback, code, namespace in _JSON_HOOKS)
                and (_pairs, _constant, _integer, _floating) == tuple(item[0] for item in _JSON_HOOKS))
    try:
        # Constructor failures are part of this invocation gate as well.
        decoder = json.JSONDecoder(object_pairs_hook=hooks[0], parse_constant=hooks[1], parse_int=hooks[2], parse_float=hooks[3])
        decode = decoder.decode
        raw_decode = decoder.raw_decode if type(decoder) is _JSON_DECODER else None
        return decode(source)
    except RequestFault as error:
        if type(error) is not RequestFault or not original_invocation() or hook_event is None or hook_event[0] is not error:
            raise
        _, callback, hook_traceback, invoke_code = hook_event
        pinned = next((item for item in _JSON_HOOKS if item[0] is callback), None)
        # A genuine old object retains extra traceback nodes. Only this fresh
        # invoke -> original-hook raise may become a local transport diagnostic.
        if (pinned is None or hook_traceback is None or hook_traceback.tb_frame.f_code is not invoke_code
                or hook_traceback.tb_frame.f_locals.get('callback') is not callback
                or hook_traceback.tb_next is None or hook_traceback.tb_next.tb_frame.f_code is not pinned[1]
                or hook_traceback.tb_next.tb_next is not None):
            raise
        admitted_error = error
        raise
    except _JSON_ERROR as error:
        if (type(error) is not _JSON_ERROR or not original_invocation()
                or hook_event is not None and hook_event[0] is error or error.doc is not source):
            raise
        tail = error.__traceback__.tb_next
        if tail is None:
            raise
        while tail is not None:
            if tail.tb_frame.f_code not in _SYNTAX_CODES:
                raise
            tail = tail.tb_next
        admitted_error = RequestFault('Malformed JSON.')
        raise admitted_error from error


def _request(value):
    if type(value) is not dict or list(value) != ['state', 'record']:
        raise RequestFault('Provide exactly ordered state, record.')
    return value


def verify_record(state, record):
    _owned, _origins = (), ()
    _owned, _origins = _entry_identity(observe=True)
    return _a.verify(state, record)  # Full independent binding precedes every report.


def check_whole_binding(state, record):
    if not __debug__:
        raise RuntimeError('IV66 explicit checks require assertions; remove -O.')
    _owned, _origins = (), ()
    _owned, _origins = _entry_identity(observe=True)
    return _a.check_whole_binding(state, record)


def check_public_mutation(state, record, mutate):
    if not __debug__:
        raise RuntimeError('IV66 explicit checks require assertions; remove -O.')
    _owned, _origins = (), ()
    _owned, _origins = _entry_identity(observe=True)
    return _a.check_public_mutation(state, record, mutate)


def source_inventory():
    _entry_identity()
    return [*_a.source_inventory(),
            dict(slot=_a.__name__, path=str(Path(_a.__file__).resolve()), module=_a),
            dict(slot=__name__, path=str(Path(__file__).resolve()), module=sys.modules[__name__])]


def _known_rejection(error):
    if type(error) is not RequestFault:
        return _a._invocation_rejection(error) == 'witness'
    tail = error.__traceback__
    if tail is None:
        return False
    while tail.tb_next is not None:
        tail = tail.tb_next
    if type(error) is not RequestFault or error.code != 'INVALID_REQUEST':
        return False
    invocation = error.__traceback__
    while invocation is not None and invocation.tb_frame.f_code is not strict_json.__code__:
        invocation = invocation.tb_next
    if invocation is not None and invocation.tb_frame.f_locals.get('admitted_error') is not error:
        return False
    reason, origin = str(error), tail.tb_frame.f_code
    if origin in tuple(item[1] for item in _JSON_HOOKS) and invocation is None:
        return False
    return ((origin is _pairs.__code__ and reason.startswith('Duplicate JSON field: '))
            or (origin is _constant.__code__ and reason in ('Non-JSON constant: NaN', 'Non-JSON constant: Infinity', 'Non-JSON constant: -Infinity'))
            or (origin is _integer.__code__ and reason in ('JSON integer exceeds the local309-digit limit.', 'JSON integer exceeds finite binary64 scope.'))
            or (origin is _floating.__code__ and reason == 'JSON number must be finite binary64.')
            or (origin is strict_json.__code__ and reason in ('JSON source must be a string.', 'Malformed JSON.'))
            or (origin is _request.__code__ and reason == 'Provide exactly ordered state, record.'))


def cli(args=None, *, stdin=None):
    args = sys.argv[1:] if args is None else args
    if args == ['--self-check']:
        if not __debug__:
            raise RuntimeError('IV66 explicit checks require assertions; remove -O.')
        _entry_identity()
        source_self_check()  # Outside all query-fault catches; no partial success.
        print('IV66 explicit source checks complete; actual-record hooks require supplied captures.')
        return 0
    _owned, _origins = (), ()
    _owned, _origins = _entry_identity(observe=True)
    if type(args) is not list or len(args) != 2 or args[0] != '--verify' or any(type(arg) is not str for arg in args):
        print('Use --verify JSON|- or --self-check.', file=sys.stderr)
        return 2
    # Foreign I/O callbacks are outside every known transport/witness catch.
    source = (sys.stdin.read() if stdin is None else stdin()) if args[1] == '-' else args[1]
    phase = 'parse'
    try:
        request = _request(strict_json(source))
        phase = 'verify'
        report = verify_record(request['state'], request['record'])
    except ValueError as error:
        # A foreign parser cannot borrow an earlier genuine witness rejection.
        if phase == 'parse' and type(error) is not RequestFault:
            raise
        if phase == 'verify' and type(error) is RequestFault:
            raise
        if not _known_rejection(error):
            raise
        code, _, reason = _a._fault_fields(error)
        print(json.dumps(dict(status='verification-failed', chapter='IV-66', code=code, reason=reason),
                         ensure_ascii=True, allow_nan=False, separators=(',', ':')))
        return 1
    print(json.dumps(report, ensure_ascii=True, allow_nan=False, separators=(',', ':')))
    return 0


def check_json_contract():
    if not __debug__:
        raise RuntimeError('IV66 explicit checks require assertions; remove -O.')
    _entry_identity()
    for source in ('{"a":1,"a":2}', '{"a":{"b":1,"b":2}}', 'NaN', 'Infinity', '-Infinity',
                   '1e309', '9'*310, '{', '[] trailing', '[1,]'):
        try:
            strict_json(source)
        except RequestFault as error:
            assert type(error) is RequestFault and error.code == 'INVALID_REQUEST' and _known_rejection(error)
        else:
            raise AssertionError('Malformed/duplicate/nonfinite JSON admitted.')
    decoder = _a._support()['book_iv_oracle_p15_decoder_authority']
    for source in ('-0', '-0.0', '-0e0'):
        assert decoder.word(strict_json(source)) == '8000000000000000'
    assert strict_json('{"x":"  ab  ","y":1}') == {'x': '  ab  ', 'y': 1}
    for value in ({}, {'record': {}, 'state': {}}, {'state': {}, 'record': {}, 'extra': 0}):
        try:
            _request(value)
        except RequestFault as error:
            assert _known_rejection(error)
        else:
            raise AssertionError('Unordered/extra request fields admitted.')


def check_cli_contract():
    if not __debug__:
        raise RuntimeError('IV66 explicit checks require assertions; remove -O.')
    from contextlib import redirect_stdout, redirect_stderr
    from io import StringIO
    for args in ([], ['--verify'], ['{}'], ['--self-check', '{}']):
        sink = StringIO()
        with redirect_stderr(sink):
            assert cli(args) == 2
        assert sink.getvalue() == 'Use --verify JSON|- or --self-check.\n'
    for args, reader in ((['--verify', '{"state":{},"record":{}}'], None),
                         (['--verify', '-'], lambda: '{"state":{},"record":{}}'),
                         (['--verify', '{"record":{},"state":{}}'], None)):
        sink = StringIO()
        with redirect_stdout(sink):
            assert cli(args, stdin=reader) == 1
        report = strict_json(sink.getvalue())
        assert list(report) == ['status', 'chapter', 'code', 'reason']
        assert report['status'] == 'verification-failed' and report['chapter'] == 'IV-66'
    marker = RuntimeError('own stdin marker')
    def reader():
        if not __debug__:
            raise RuntimeError('IV66 explicit checks require assertions; remove -O.')
        raise marker
    try:
        cli(['--verify', '-'], stdin=reader)
    except RuntimeError as error:
        assert error is marker
    else:
        raise AssertionError('Unknown input-reader error swallowed.')


def check_cache_contract():
    if not __debug__:
        raise RuntimeError('IV66 explicit checks require assertions; remove -O.')
    _entry_identity()
    modules = _a._support()
    assert _a._support() is modules
    assert len(source_inventory()) == 7
    for name, _ in _a.SUPPORT_SPECS:
        module = sys.modules[name]
        try:
            sys.modules[name] = None
            try:
                _a._support()
            except ImportError:
                assert name in sys.modules and sys.modules[name] is None
            else:
                raise AssertionError('Occupied None support slot admitted.')
        finally:
            sys.modules[name] = module
    _a._support()
    assert modules['utf8_authority'].Fault is not modules['book_iv_oracle_p13_generalization_authority'].Fault


def check_first_sources():
    if not __debug__:
        raise RuntimeError('IV66 explicit checks require assertions; remove -O.')
    _entry_identity()
    fixture = strict_json((Path(__file__).resolve().parents[2]/'fixtures/p15/iv66.json').read_text(encoding='utf-8'))
    _a.check_raw_guards()
    _a.check_integer_anchors(fixture)
    _a.check_hand_anchors(fixture)
    _a.check_native_contract()
    _a.check_adopted_codec(fixture)
    _a.check_public_contract(fixture)
    _a.check_factory_boundaries()
    _a.check_invocation_provenance()
    _a.check_fault_identity()
    check_json_contract()
    check_json_replays()
    check_cli_contract()
    check_cache_contract()


def source_self_check():
    if not __debug__:
        raise RuntimeError('IV66 explicit checks require assertions; remove -O.')
    # Private semantic/literal checks never manufacture a whole positive baseline.
    check_first_sources()
    check_source_identity()


def check_json_replays():
    if not __debug__:
        raise RuntimeError('IV66 explicit checks require assertions; remove -O.')
    _entry_identity()
    prior_request = prior_syntax = prior_envelope = None
    try:
        strict_json('NaN')
    except RequestFault as error:
        prior_request = error
    document = '{"x":NaN,}'
    try:
        _JSON_DECODER().decode(document)
    except _JSON_ERROR as error:
        prior_syntax = error
    try:
        _request({})
    except RequestFault as error:
        prior_envelope = error
    assert prior_request is not None and prior_syntax is not None and prior_envelope is not None
    assert prior_syntax.doc is document
    for marker in (prior_request, prior_syntax):
        for mode in ('factory', 'decode', 'parse-hook'):
            saved_factory, saved_decode, saved_scanner = json.JSONDecoder, _JSON_DECODER.decode, json.scanner.make_scanner
            def replay(*args, **kwargs):
                if not __debug__:
                    raise RuntimeError('IV66 explicit checks require assertions; remove -O.')
                raise marker
            def scanner(context):
                if not __debug__:
                    raise RuntimeError('IV66 explicit checks require assertions; remove -O.')
                context.parse_constant = replay
                return saved_scanner(context)
            try:
                if mode == 'factory':
                    json.JSONDecoder = replay
                elif mode == 'decode':
                    _JSON_DECODER.decode = replay
                else:
                    json.scanner.make_scanner = scanner
                try:
                    strict_json(document)
                except BaseException as error:
                    assert error is marker
                    assert not _known_rejection(error)
                else:
                    raise AssertionError('Prior genuine parser object was converted or accepted.')
            finally:
                json.JSONDecoder, _JSON_DECODER.decode, json.scanner.make_scanner = saved_factory, saved_decode, saved_scanner
    def reader():
        if not __debug__:
            raise RuntimeError('IV66 explicit checks require assertions; remove -O.')
        raise prior_envelope
    try:
        cli(['--verify', '-'], stdin=reader)
    except BaseException as error:
        assert error is prior_envelope
    else:
        raise AssertionError('A prior genuine request fault from foreign stdin was converted.')
    # Saved real witness objects must not become parser-phase rejection reports.
    from contextlib import redirect_stdout
    from io import StringIO
    try:
        verify_record({'helper': 'DEFAULT_IV66'}, {})
    except Fault as error:
        prior_witness = error
    else:
        raise AssertionError('Capture a genuine earlier whole-helper witness rejection.')
    decoder = _a._support()['book_iv_oracle_p15_decoder_authority']
    try:
        decoder.admit_native(dict(id='old', kind='exp', input=0.0, output=2.0), 'old', 'exp', 0.0)
    except decoder.Fault as error:
        prior_native = error
    else:
        raise AssertionError('Capture a genuine earlier native witness rejection.')
    for marker in (prior_witness, prior_native):
        for mode in ('factory', 'decode', 'parse-hook'):
            saved_factory, saved_scanner = json.JSONDecoder, json.scanner.make_scanner
            def witness_replay(*args, **kwargs):
                if not __debug__:
                    raise RuntimeError('IV66 explicit checks require assertions; remove -O.')
                raise marker
            def witness_factory(**options):
                if not __debug__:
                    raise RuntimeError('IV66 explicit checks require assertions; remove -O.')
                instance = saved_factory(**options)
                instance.decode = witness_replay
                return instance
            def witness_scanner(context):
                if not __debug__:
                    raise RuntimeError('IV66 explicit checks require assertions; remove -O.')
                context.parse_constant = witness_replay
                return saved_scanner(context)
            sink = StringIO()
            try:
                if mode == 'factory':
                    json.JSONDecoder = witness_replay
                elif mode == 'decode':
                    json.JSONDecoder = witness_factory
                else:
                    json.scanner.make_scanner = witness_scanner
                try:
                    with redirect_stdout(sink):
                        cli(['--verify', document])
                except BaseException as error:
                    assert error is marker and sink.getvalue() == ''
                else:
                    raise AssertionError('A foreign parser replayed a witness fault as a current rejection.')
            finally:
                json.JSONDecoder, json.scanner.make_scanner = saved_factory, saved_scanner
    _entry_identity()


def check_source_identity():
    if not __debug__:
        raise RuntimeError('IV66 explicit checks require assertions; remove -O.')
    _entry_identity()
    inventory = source_inventory()
    assert len(inventory) == 7
    assert [item['slot'] for item in inventory[:5]] == [name for name, _ in _a.SUPPORT_SPECS]
    for item in inventory:
        module = item['module']
        assert sys.modules[item['slot']] is module
        assert Path(module.__file__).resolve() == Path(item['path'])
    # A source-declaring function replacement cannot satisfy a pinned certificate.
    original = _a.raw_state
    def replacement(value):
        if not __debug__:
            raise RuntimeError('IV66 explicit checks require assertions; remove -O.')
        return value
    try:
        _a.raw_state = replacement
        try:
            _entry_identity()
        except ImportError:
            pass
        else:
            raise AssertionError('Foreign declaring code/globals accepted.')
    finally:
        _a.raw_state = original
    _entry_identity()


_ENTRY_CERT = _a._certificate(sys.modules[__name__], Path(__file__).resolve())

if __name__ == '__main__':
    raise SystemExit(cli())
