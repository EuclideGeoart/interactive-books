"""IV63 independent verification entry. SOURCE ONLY; ALL checks UNRUN.

Only --verify '{state,record}' / --verify - and explicit --self-check.
No numeric public baseline is generated. Whole binding follows the actual owner
adoption; explicit self-checks and all validation remain UNRUN under the hold.
"""
from pathlib import Path
from types import ModuleType
import importlib.util
import json
import sys


class JSONFault(ValueError):
    def __init__(self, reason):
        super().__init__(reason)
        self.code = 'INVALID_JSON'


def _identity(module, path):
    if (type(module) is not ModuleType
            or type(getattr(module, '__file__', None)) is not str
            or Path(module.__file__).resolve() != path
            or getattr(module, '__spec__', None) is None
            or not isinstance(module.__spec__.origin, str)
            or Path(module.__spec__.origin).resolve() != path):
        raise ImportError('IV63 resolved source identity collision.')


def _authority():
    root = Path(__file__).resolve().parents[1]
    plan = (
        ('book_iv_oracle_p13_generalization_authority', root/'p13'/'generalization_authority.py'),
        ('book_iv_oracle_p15_decoder_authority', root/'p15'/'decoder_authority.py'),
        ('book_iv_oracle_p15_quantization_authority', root/'p15'/'quantization_authority.py'),
    )
    dependencies = ((plan[1][0], '_GENERIC', plan[0][0]), (plan[2][0], '_SUPPORT', plan[1][0]))
    for name, path in plan:
        if name in sys.modules:
            _identity(sys.modules[name], path)
    for dependent, attribute, dependency in dependencies:
        if dependent in sys.modules:
            if dependency not in sys.modules or getattr(sys.modules[dependent], attribute, None) is not sys.modules[dependency]:
                raise ImportError('IV63 incumbent dependency identity collision.')
    owned = []
    try:
        for name, path in plan:
            if name not in sys.modules:
                spec = importlib.util.spec_from_file_location(name, path)
                if name in sys.modules:
                    raise ImportError('IV63 cache changed during spec creation.')
                if spec is None or spec.loader is None:
                    raise ImportError('IV63 source loader unavailable.')
                module = importlib.util.module_from_spec(spec)
                if name in sys.modules:
                    raise ImportError('IV63 cache changed during module creation.')
                if spec.loader is None:
                    raise ImportError('IV63 source loader unavailable after module creation.')
                owned.append((name, module))
                sys.modules[name] = module
                spec.loader.exec_module(module)
                _identity(module, path)
                if sys.modules.get(name) is not module:
                    raise ImportError('IV63 staged authority identity changed.')
        for name, path in plan:
            _identity(sys.modules[name], path)
        for dependent, attribute, dependency in dependencies:
            if getattr(sys.modules[dependent], attribute, None) is not sys.modules[dependency]:
                raise ImportError('IV63 loaded dependency identity collision.')
        return sys.modules[plan[2][0]]
    except BaseException:
        for name, module in reversed(owned):
            if name in sys.modules and sys.modules[name] is module:
                del sys.modules[name]
        raise


def _pairs(items):
    result = {}
    for key, value in items:
        if key in result:
            raise JSONFault('Duplicate JSON object key: '+key)
        result[key] = value
    return result


def _integer(text):
    if len(text.lstrip('-')) > 309:
        raise JSONFault('A JSON integer may contain at most 309 digits.')
    if text == '-0':
        return -0.0
    value = int(text)
    if abs(value) > ((1 << 53)-1) << 971:
        raise JSONFault('JSON number must be finite binary64.')
    return value


def _floating(text):
    if sum(char in '0123456789' for char in text) > 309:
        raise JSONFault('A JSON number may contain at most 309 digits.')
    value = float(text)
    if not -sys.float_info.max <= value <= sys.float_info.max:
        raise JSONFault('JSON number must be finite binary64.')
    return value


def _constant(text):
    raise JSONFault('Nonstandard JSON numeric constant: '+text)


_JSON_PARSE_CODES = (json.JSONDecoder.decode.__code__, json.JSONDecoder.raw_decode.__code__)
_JSON_DECODE = json.JSONDecoder(object_pairs_hook=_pairs, parse_int=_integer,
                                parse_float=_floating, parse_constant=_constant).decode


def strict_json(text):
    try:
        return _JSON_DECODE(text)
    except json.JSONDecodeError as error:
        origin = error.__traceback__
        while origin.tb_next is not None:
            origin = origin.tb_next
        if type(error) is not json.JSONDecodeError or origin.tb_frame.f_code not in _JSON_PARSE_CODES:
            raise
        raise JSONFault(str(error)) from error


def check_json_boundary():
    if not __debug__:
        raise RuntimeError('IV63 authority requires assertions enabled.')
    import struct
    assert struct.pack('>d', strict_json('-0')).hex() == '8000000000000000'
    assert struct.pack('>d', strict_json('-0.0')).hex() == '8000000000000000'
    assert strict_json('{"a":1,"b":2}') == {'a': 1, 'b': 2}
    for text in ('{"a":1,"a":2}', 'NaN', 'Infinity', '-Infinity', '1e309', '9'*310, '0.'+'1'*310):
        try:
            strict_json(text)
        except JSONFault:
            pass
        else:
            raise AssertionError('Strict JSON accepted a forbidden number or duplicate key.')
    for text in ('', '{"a":}', '[1,]', '{"a":01}'):
        try:
            strict_json(text)
        except JSONFault:
            pass
        else:
            raise AssertionError('Invalid JSON syntax admitted.')
    global _JSON_DECODE
    saved = _JSON_DECODE
    for unknown in (ValueError('foreign parser value'), json.JSONDecodeError('foreign parser JSON', '', 0),
                    MemoryError('parser resource'), KeyboardInterrupt('parser interrupt')):
        def injected(text):
            if not __debug__:
                raise RuntimeError('IV63 authority requires assertions enabled.')
            raise unknown
        try:
            _JSON_DECODE = injected
            try:
                strict_json('{}')
            except BaseException as error:
                assert error is unknown
            else:
                raise AssertionError('Foreign parser errors must retain identity.')
        finally:
            _JSON_DECODE = saved


def check_loader_identity():
    if not __debug__:
        raise RuntimeError('IV63 authority requires assertions enabled.')
    root = Path(__file__).resolve().parents[1]
    names = ('book_iv_oracle_p13_generalization_authority',
             'book_iv_oracle_p15_decoder_authority', 'book_iv_oracle_p15_quantization_authority')
    paths = (root/'p13'/'generalization_authority.py', root/'p15'/'decoder_authority.py',
             root/'p15'/'quantization_authority.py')
    before = {name: sys.modules[name] for name in names if name in sys.modules}
    original_spec = importlib.util.spec_from_file_location

    def forbidden_stage(name, path):
        if not __debug__:
            raise RuntimeError('IV63 authority requires assertions enabled.')
        raise AssertionError('All cache guards must run before staging.')

    try:
        for name in names:
            for incumbent in (None, ModuleType('wrong_source')):
                sys.modules[name] = incumbent
                importlib.util.spec_from_file_location = forbidden_stage
                try:
                    _authority()
                except ImportError:
                    assert sys.modules[name] is incumbent
                else:
                    raise AssertionError('Invalid authority incumbent admitted.')
                finally:
                    importlib.util.spec_from_file_location = original_spec
                    for key in names:
                        if key in before:
                            sys.modules[key] = before[key]
                        else:
                            sys.modules.pop(key, None)
    finally:
        importlib.util.spec_from_file_location = original_spec
        for name in names:
            if name in before:
                sys.modules[name] = before[name]
            else:
                sys.modules.pop(name, None)

    class UnknownLoad(BaseException):
        pass

    sentinel = UnknownLoad('unknown resource identity')
    for failed_index in (0, 1, 2):
        for disposition in ('owned', 'none', 'replacement', 'deleted'):
            replacement, staged = ModuleType('replacement'), []

            class ProbeLoader:
                def create_module(self, spec):
                    if not __debug__:
                        raise RuntimeError('IV63 authority requires assertions enabled.')
                    return None

                def exec_module(self, module):
                    if not __debug__:
                        raise RuntimeError('IV63 authority requires assertions enabled.')
                    index = len(staged)
                    staged.append((module.__name__, module))
                    module.__file__ = str(paths[index])
                    if index > 0:
                        setattr(module, '_GENERIC' if index == 1 else '_SUPPORT', sys.modules[names[index-1]])
                    if index == failed_index:
                        if disposition == 'none':
                            sys.modules[module.__name__] = None
                        elif disposition == 'replacement':
                            sys.modules[module.__name__] = replacement
                        elif disposition == 'deleted':
                            del sys.modules[module.__name__]
                        raise sentinel

            def probe_spec(name, path):
                if not __debug__:
                    raise RuntimeError('IV63 authority requires assertions enabled.')
                return importlib.util.spec_from_loader(name, ProbeLoader(), origin=str(path))

            try:
                for name in names:
                    sys.modules.pop(name, None)
                importlib.util.spec_from_file_location = probe_spec
                try:
                    _authority()
                except BaseException as error:
                    assert error is sentinel
                else:
                    raise AssertionError('Unknown authority load failure swallowed.')
                for index, (name, module) in enumerate(staged):
                    if index == failed_index and disposition in ('none', 'replacement'):
                        assert name in sys.modules
                        assert sys.modules[name] is (None if disposition == 'none' else replacement)
                    else:
                        assert name not in sys.modules
            finally:
                importlib.util.spec_from_file_location = original_spec
                for name in names:
                    if name in before:
                        sys.modules[name] = before[name]
                    else:
                        sys.modules.pop(name, None)


def run():
    arguments = sys.argv[1:]
    if arguments == ['--self-check']:
        if not __debug__:
            raise RuntimeError('IV63 authority requires assertions enabled.')
        authority = _authority()
        fixture = strict_json((Path(__file__).resolve().parents[2]/'fixtures'/'p15'/'iv63.json').read_text(encoding='utf-8'))
        # Explicit checks and loader/resource errors are outside the query catch.
        check_json_boundary()
        check_loader_identity()
        root = Path(__file__).resolve().parents[1]
        authority.check_cache_stages(_authority,
            ('book_iv_oracle_p13_generalization_authority', 'book_iv_oracle_p15_decoder_authority', 'book_iv_oracle_p15_quantization_authority'),
            (root/'p13'/'generalization_authority.py', root/'p15'/'decoder_authority.py', root/'p15'/'quantization_authority.py'))
        check_optimized_production()
        authority.self_check(fixture)
        print(json.dumps(dict(status='self-check-complete', chapter='IV-63',
                              scope='authored-mechanisms-and-binding-checks', publicBinding='OWNER_ADOPTED_COMPLETE_SOURCE_BINDING'),
                         allow_nan=False, separators=(',', ':')))
        return 0
    if len(arguments) != 2 or arguments[0] != '--verify' or arguments[1].startswith('--'):
        print("Usage: iv63_exact.py --verify '{\"state\":...,\"record\":...}' | --verify - | --self-check", file=sys.stderr)
        return 2
    authority = _authority()  # Identity/import/resource failures must escape unchanged.
    try:
        text = sys.stdin.read() if arguments[1] == '-' else arguments[1]
        payload = strict_json(text)
        if type(payload) is not dict or list(payload) != ['state', 'record']:
            raise JSONFault('Verification requires exactly ordered state,record fields.')
        report = authority.verify(payload['state'], payload['record'])
    except (JSONFault, authority.Fault) as error:
        if isinstance(error, JSONFault):
            if type(error) is not JSONFault:
                raise
        elif (type(error) not in (authority.Fault, authority._SUPPORT._GENERIC.SemanticFault)
              or error.code not in ('INVALID_INPUT', 'NONFINITE', 'UNAVAILABLE', 'UNSUPPORTED_SIZE', 'INVALID_WITNESS')):
            raise
        code = error.code
        print(json.dumps(dict(status='verification-failed', chapter='IV-63', code=code, reason=str(error)),
                         allow_nan=False, separators=(',', ':')))
        return 1
    print(json.dumps(report, allow_nan=False, separators=(',', ':')))
    return 0


def check_optimized_production():
    if not __debug__:
        raise RuntimeError('IV63 authority requires assertions enabled.')
    import subprocess
    entry = str(Path(__file__).resolve())
    script = r'''
import importlib.util, sys
spec = importlib.util.spec_from_file_location('iv63_optimized_entry', sys.argv[1])
entry = importlib.util.module_from_spec(spec)
spec.loader.exec_module(entry)
authority = entry._authority()
if entry.strict_json('-0') != 0 or authority.word(entry.strict_json('-0')) != '8000000000000000':
    raise RuntimeError('Optimized JSON lost signed zero.')
if authority.round_ties_to_even(1.5) != 2:
    raise RuntimeError('Optimized ordinary RNE unavailable.')
if authority.verify({'helper':'roundTiesToEven','value':1.5}, 2)['status'] != 'verified-helper':
    raise RuntimeError('Optimized verification unavailable.')
try:
    authority.verify({'helper':'roundTiesToEven','value':1.5}, 3)
except authority.Fault:
    pass
else:
    raise RuntimeError('Optimized verification lost active require.')
evidence = authority.mechanisms(authority.DEFAULT_STATE)
if evidence['codes'] != [0,1,1,1,3,2]:
    raise RuntimeError('Optimized FIRST arithmetic unavailable.')
for function, args in (
    (authority.check_whole_binding, (None, None)),
    (authority.check_public_mutation, (None, None, None)),
    (authority._number_cells, (None,)),
    (authority._nodes, (None,)),
    (authority.self_check, (None,)),
    (authority.check_complete_prefixes, (None,)),
    (authority.check_projection_inventory, (None,)),
    (authority.check_collector_identity, (None,)),
    (authority.check_cache_stages, (None, None, None)),
    (authority.check_loader_identity, ()),
    (entry.check_json_boundary, ()),
    (entry.check_loader_identity, ()),
    (entry.check_optimized_production, ()),
):
    try:
        function(*args)
    except RuntimeError as error:
        if str(error) != 'IV63 authority requires assertions enabled.':
            raise
    else:
        raise RuntimeError('Explicit check did not refuse optimization immediately.')
'''
    result = subprocess.run([sys.executable, '-O', '-B', '-c', script, entry], capture_output=True, text=True)
    assert result.returncode == 0, result.stderr
    for arguments, code in (
            ([], 2), (['--unknown'], 2), (['--verify'], 2),
            (['--verify', '{"state":{"helper":"roundTiesToEven","value":1.5},"record":2}'], 0),
            (['--verify', '{"state":{"helper":"roundTiesToEven","value":1.5},"record":3}'], 1),
            (['--verify', '{"state":null,"record":{"status":"unavailable","code":"INVALID_INPUT","reason":"state must be a plain object."}}'], 0),
            (['--verify', '{"state":NaN,"record":null}'], 1)):
        result = subprocess.run([sys.executable, '-O', '-B', entry, *arguments], capture_output=True, text=True)
        assert result.returncode == code, result.stderr
        if code == 1:
            assert list(strict_json(result.stdout)) == ['status', 'chapter', 'code', 'reason']
            assert strict_json(result.stdout)['status'] == 'verification-failed'


if __name__ == '__main__':
    raise SystemExit(run())
