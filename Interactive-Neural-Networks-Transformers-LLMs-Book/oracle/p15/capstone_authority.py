"""IV66 independent FIRST mechanisms. SOURCE ONLY; every check UNRUN.

Independent FIRST preceded all IV66 producer/canonical reads; see H_MATH_REVIEW.
D2 binds adopted source metadata separately; no IV66 canonical source is read.
"""
from copy import deepcopy
from fractions import Fraction
from pathlib import Path
from types import CodeType, FunctionType, MethodType, ModuleType
import importlib.util
import sys

FIELDS = ('text', 'merges', 'outputs', 'positionScale', 'q1', 'k1', 'v1', 'o1', 'f1',
          'q2', 'k2', 'v2', 'o2', 'f2', 'biasA', 'biasB', 'biasAB', 'biasABAB', 'biasEOS')
IDS = (97, 98, 256, 257, 512)
E = ((1.0, 0.0), (0.0, 1.0), (1.0, 1.0), (-1.0, 1.0), (0.0, 0.0))
U = ((1.0, 0.0, 1.0, -1.0, 0.0), (0.0, 1.0, 1.0, 1.0, 0.0))
DEFAULT_STATE = dict(zip(FIELDS, ('ab', 1, 2, 0.5, 1.0, 1.0, 1.0, 0.5, 0.5,
                                 1.0, 1.0, 1.0, 0.25, 0.25, 0.0, 0.0, 0.0, 0.0, 0.0)))
SEMANTIC_ONLY = 'Independent FIRST mechanism evidence; not an adopted public record or verification report.'
MAX_FINITE_INTEGER = ((1 << 53)-1) << 971
SUPPORT_SPECS = (
    ('utf8_authority', 'p09/utf8_authority.py'),
    ('bpe_authority', 'p09/bpe_authority.py'),
    ('book_iv_oracle_p09_iv39_integer', 'p09/iv39_integer.py'),
    ('book_iv_oracle_p13_generalization_authority', 'p13/generalization_authority.py'),
    ('book_iv_oracle_p15_decoder_authority', 'p15/decoder_authority.py'),
)
_DATA_NAMES = ('FIELDS', 'IDS', 'E', 'U', 'DEFAULT_STATE', 'SEMANTIC_ONLY',
               'MAX_FINITE_INTEGER', 'SUPPORT_SPECS', '_DATA_NAMES', 'COORDINATES', 'H_STEP',
               'GAIN_FIELDS', 'TOKEN_IDS', 'EMBEDDINGS', 'STAT_FIELDS', 'FRAME_FIELDS', 'HELPERS',
               'EOS', 'BYTE_BOUND', 'SCALAR_ITEMS', 'VOCAB', 'BOUND', 'DEFAULT')
_LOAD_OWNED = []
_CERTIFICATES = []
_MODULES = None


class Fault(ValueError):
    """Own harness rejection; neither readonly09 Fault nor readonly54 Fault."""
    def __init__(self, code, reason):
        super().__init__(reason)
        self.code = code


class StageFault(Fault):
    """Independent modeled input stage, never a public producer fault verdict."""
    def __init__(self, code, stage, reason):
        super().__init__(code, reason)
        self.stage = stage


def require(condition, reason, code='INVALID_WITNESS'):
    if not condition:
        raise Fault(code, reason)


def _frozen(value):
    if value is None or type(value) in (bool, int, str, bytes):
        return (type(value), value)
    if type(value) is float:
        return (float, value.hex())
    if type(value) is Fraction:
        return (Fraction, value.numerator, value.denominator)
    if type(value) in (tuple, list):
        return (type(value), tuple(_frozen(item) for item in value))
    if type(value) is dict:
        return (dict, tuple((_frozen(key), _frozen(item)) for key, item in value.items()))
    if type(value) is set and all(type(item) is str for item in value):
        return (set, tuple(sorted(value)))
    raise ImportError('IV66 unsupported source constant container.')


def _declarations(module, path, source, *, table=None, observe=False):
    """Future runtime identity guard; authored as text under the execution hold."""
    anchor = 'IV66 native compile anchor'
    compiler = compile
    filename = str(path)
    if _frozen(_declarations.__kwdefaults__) != _frozen({'table': None, 'observe': False}):
        raise ImportError('IV66 function/code/defaults/globals differ: _declarations')
    reusable = (table is not None and compiler is anchor and type(anchor) is type([].append)
                and (type(source) is bytes or type(source) is str) and type(filename) is str)
    key = (source, filename, 'exec', 0, True, -1)
    compiled = None
    if reusable:
        for target, arguments, result in table:
            if target is compiler and arguments == key:
                compiled = result
                break
    if compiled is None:
        compiled = compiler(source, filename, 'exec', dont_inherit=True)
        if reusable and type(compiled) is CodeType:
            table += ((compiler, key, compiled),)
    if observe:
        if type(anchor) is not type([].append):
            raise ImportError('IV66 provenance requires the sealed native compiler.')
        # Keep the fallback call/SAME first; ALL live checks follow the last compiler callback.
        trusted = compiled if compiler is anchor else anchor(source, filename, 'exec', dont_inherit=True)
        if type(compiled) is not CodeType or type(trusted) is not CodeType or trusted != compiled:
            raise ImportError('IV66 unproved fallback compiler product.')
        compiled = trusted
    # Same-named declarations can have different defaults in distinct source files.
    defaults = {
        ('utf8_authority.py', 'integers'): (2147483647, None),
        ('utf8_authority.py', 'decode_ids'): (0, 8),
        ('bpe_authority.py', 'decode'): (0,),
        ('generalization_authority.py', 'require'): ('INVALID_WITNESS',),
        ('generalization_authority.py', 'binary64'): ('scalar',),
        ('generalization_authority.py', 'rn'): (False,),
        ('generalization_authority.py', 'bit_exact'): ('record',),
        ('decoder_authority.py', 'scalar'): ('scalar',),
        ('decoder_authority.py', 'softmax'): (False,),
        ('decoder_authority.py', '_tensor'): ('float64',),
        ('decoder_authority.py', '_trace_exact'): ('record',),
        ('decoder_authority.py', '_plain'): ((),),
        ('capstone_authority.py', 'require'): ('INVALID_WITNESS',),
        ('iv66_exact.py', 'cli'): (None,),
    }
    keywords = {
        ('generalization_authority.py', 'public_tensor'): {'integer': False},
        ('iv66_exact.py', 'cli'): {'stdin': None},
        ('capstone_authority.py', '_declarations'): {'table': None, 'observe': False},
        ('capstone_authority.py', '_identity'): {'table': None, 'observe': False, 'layouts': None},
        ('capstone_authority.py', '_membership'): {'observe': False},
        ('capstone_authority.py', '_support'): {'table': None, 'observe': False, 'layouts': None},
        ('capstone_authority.py', '_observed_declarations'): {'layouts': None},
        ('iv66_exact.py', '_load_authority'): {'observe': False},
        ('iv66_exact.py', '_entry_identity'): {'observe': False},
    }
    declarations, checked_codes = [], ()
    for code in compiled.co_consts:
        if type(code) is not CodeType or code.co_name.startswith('<'):
            continue
        declared = vars(module).get(code.co_name)
        if code.co_flags & 2:
            candidates = [(code.co_name, declared, code, None)]
        else:
            if type(declared) is not type or declared.__module__ != module.__name__:
                raise ImportError('IV66 declaring class/source mismatch.')
            bases = {'Fault': (ValueError,), 'SemanticFault': (module.Fault,),
                     'StageFault': (module.Fault,),
                     'RequestFault': (module.Fault,), 'Graph': (object,), 'SignedGraph': (object,),
                     'PublicTrace': (object,), 'PublicGraph': (object,), 'FactoryFault': (module.Fault,)}
            if code.co_name in ('BoundGraph', '_ReferenceGraph'):
                expected_bases = (module.Graph,)
            elif code.co_name in bases:
                expected_bases = bases[code.co_name]
            else:
                raise ImportError('IV66 undeclared source class inventory.')
            if declared.__bases__ != expected_bases:
                raise ImportError('IV66 declaring class bases differ from source.')
            declarations.append((code.co_name, declared, declared.__bases__, declared.__mro__))
            candidates = [(code.co_name+'.'+child.co_name, vars(declared).get(child.co_name), child, declared)
                          for child in code.co_consts if type(child) is CodeType and not child.co_name.startswith('<')]
        for identifier, function, expected, owner in candidates:
            positional = defaults.get((path.name, identifier))
            keyword = keywords.get((path.name, identifier))
            if path.name == 'capstone_authority.py' and identifier == '_declarations':
                sentinel = ''.join(('IV66 native ', 'compile anchor'))
                if sum(type(item) is str and item == sentinel for item in expected.co_consts) != 1:
                    raise ImportError('IV66 compiler seal source differs.')
                expected = expected.replace(co_consts=tuple(
                    anchor if type(item) is str and item == sentinel else item
                    for item in expected.co_consts))
            if (type(function) is not FunctionType or function.__module__ != module.__name__
                    or function.__globals__ is not vars(module) or (checked_code := function.__code__) != expected
                    or _frozen(function.__defaults__) != _frozen(positional)
                    or _frozen(function.__kwdefaults__) != _frozen(keyword)):
                raise ImportError('IV66 function/code/defaults/globals differ: '+identifier)
            if expected.co_freevars:
                if (expected.co_freevars != ('__class__',) or function.__closure__ is None
                        or len(function.__closure__) != 1 or function.__closure__[0].cell_contents is not owner):
                    raise ImportError('IV66 declaring class closure differs.')
            elif function.__closure__ is not None:
                raise ImportError('IV66 unexpected declaring closure.')
            declarations.append((identifier, function, function.__code__, function.__defaults__,
                                 function.__kwdefaults__, function.__closure__, function.__globals__))
            if observe:
                # Later __code__ reads are audited; only the compared object is proof.
                checked_codes += ((identifier, checked_code, expected, function.__globals__),)
    if type(anchor) is str and module is sys.modules[__name__]:
        # A successful nonnative bootstrap permanently disables reuse.
        seal = compiler if type(compiler) is type([].append) else None
        function = _declarations
        sentinel = ''.join(('IV66 native ', 'compile anchor'))
        function.__code__ = function.__code__.replace(co_consts=tuple(
            seal if type(item) is str and item == sentinel else item
            for item in function.__code__.co_consts))
    declarations = tuple(declarations)
    result = declarations if table is None else (declarations, table)
    return (result, checked_codes) if observe else result


def _stdlib_bindings(module, path):
    required = {
        'utf8_authority.py': (('json', 'json', None), ('math', 'math', None), ('sys', 'sys', None)),
        'bpe_authority.py': (('Counter', 'collections', 'Counter'),),
        'iv39_integer.py': (('json', 'json', None), ('Path', 'pathlib', 'Path'), ('sys', 'sys', None)),
        'generalization_authority.py': (('Q', 'fractions', 'Fraction'), ('math', 'math', None), ('struct', 'struct', None)),
        'decoder_authority.py': (('Q', 'fractions', 'Fraction'), ('isqrt', 'math', 'isqrt'), ('Path', 'pathlib', 'Path'), ('importlib', 'importlib', None), ('sys', 'sys', None), ('decimal', '_pydecimal', None)),
        'capstone_authority.py': (('deepcopy', 'copy', 'deepcopy'), ('Fraction', 'fractions', 'Fraction'), ('Path', 'pathlib', 'Path'), ('CodeType', 'types', 'CodeType'), ('FunctionType', 'types', 'FunctionType'), ('MethodType', 'types', 'MethodType'), ('ModuleType', 'types', 'ModuleType'), ('importlib', 'importlib', None), ('sys', 'sys', None)),
        'iv66_exact.py': (('Path', 'pathlib', 'Path'), ('MethodType', 'types', 'MethodType'), ('ModuleType', 'types', 'ModuleType'), ('importlib', 'importlib', None), ('json', 'json', None), ('sys', 'sys', None)),
    }
    if path.name not in required:
        raise ImportError('IV66 unknown source dependency inventory.')
    for key, name, attribute in required[path.name]:
        library = sys.modules.get(name)
        if type(library) is not ModuleType:
            raise ImportError('IV66 missing stdlib dependency identity.')
        expected = library if attribute is None else vars(library).get(attribute)
        if expected is None or vars(module).get(key) is not expected:
            raise ImportError('IV66 source stdlib binding differs: '+key)


def _certificate(module, path):
    if (type(module) is not ModuleType or type(vars(module).get('__file__')) is not str
            or Path(module.__file__).resolve() != path):
        raise ImportError('IV66 module/path identity differs.')
    _stdlib_bindings(module, path)
    source = path.read_bytes()
    declarations = _declarations(module, path, source)
    constants = tuple((key, _frozen(vars(module)[key])) for key in _DATA_NAMES if key in vars(module))
    imports = tuple((key, value) for key, value in vars(module).items()
                    if type(value) is ModuleType or type(value) is FunctionType and value.__module__ != module.__name__
                    or type(value) is type and value.__module__ != module.__name__)
    bindings = tuple((key, value) for key, value in vars(module).items()
                     if key not in ('_AUTHORITY_CERT', '_ENTRY_CERT', '_MODULES'))
    return (module, path, source, declarations, constants, imports, bindings)


def _identity(certificate, *, table=None, observe=False, layouts=None):
    issuer = sys._getframe() if observe else None
    module, path, source, declarations, constants, imports, bindings = certificate
    name = module.__name__
    direct = name == '__main__' and module.__spec__ is None and path.name == 'iv66_exact.py'
    if (name not in sys.modules or sys.modules[name] is not module
            or (not direct and (module.__spec__ is None or module.__spec__.name != name
                or type(module.__spec__.origin) is not str or Path(module.__spec__.origin).resolve() != path
                or module.__loader__ is not module.__spec__.loader))
            or type(vars(module).get('__file__')) is not str or Path(module.__file__).resolve() != path
            or path.read_bytes() != source):
        raise ImportError('IV66 module/cache/spec/file/source identity changed.')
    _stdlib_bindings(module, path)
    if _frozen(_identity.__kwdefaults__) != _frozen({'table': None, 'observe': False, 'layouts': None}):
        raise ImportError('IV66 function/code/defaults/globals differ: _identity')
    if observe:
        result, checked = _declarations(module, path, source, table=table, observe=True)
        if table is None:
            current = result
        else:
            current, table = result
    elif table is None:
        current = _declarations(module, path, source)
    else:
        current, table = _declarations(module, path, source, table=table)
    if (any(key not in vars(module) for key, _ in constants) or len(current) != len(declarations)
            or any(a[0] != b[0] or any(x is not y for x, y in zip(a[1:], b[1:]))
                   for a, b in zip(current, declarations))
            or constants != tuple((key, _frozen(vars(module)[key])) for key, _ in constants)
            or any(vars(module).get(key) is not value for key, value in imports)
            or tuple(key for key in vars(module) if key not in ('_AUTHORITY_CERT', '_ENTRY_CERT', '_MODULES')) != tuple(key for key, _ in bindings)
            or any(vars(module).get(key) is not value for key, value in bindings)):
        raise ImportError('IV66 declaring function/class/constant/import identity changed.')
    result = None if table is None else (None, table)
    if observe:
        # The issuer frame, not a certificate or a tuple's shape, authenticates this output.
        observation = (issuer,
                       type(path) is type(Path()) and type(__file__) is str
                       and path == Path(__file__).with_name('iv66_exact.py'),
                       path.name)
        if layouts is None:
            observed = _observed_declarations(current, checked)
        else:
            observed, layouts = _observed_declarations(current, checked, layouts=layouts)
        observation += (observed,)
        result = (result, observation)
        return result if layouts is None else (result, layouts)
    return result


def _aliases(modules):
    u = modules.get('utf8_authority')
    b = modules.get('bpe_authority')
    i = modules.get('book_iv_oracle_p09_iv39_integer')
    g = modules.get('book_iv_oracle_p13_generalization_authority')
    d = modules.get('book_iv_oracle_p15_decoder_authority')
    if b is not None and (u is None or any(vars(b).get(key) is not vars(u).get(key)
            for key in ('Fault', 'EOS', 'finite_number', 'integers', 'invalid', 'text_truth', 'strict_decode'))):
        raise ImportError('IV66 BPE readonly dependency aliases differ.')
    if i is not None and (u is None or b is None
            or any(vars(i).get(key) is not vars(b).get(key)
                   for key in ('DEFAULT', 'BOUND', 'mathematical_state', 'boundary_self_check', 'truth24'))
            or vars(i).get('math_self_check') is not vars(b).get('self_check')
            or any(vars(i).get(key) is not vars(u).get(key)
                   for key in ('Fault', 'EOS', 'step', 'encode_records', 'nonempty_tensor', 'js_literal', 'result', 'digits', 'utf16_units'))):
        raise ImportError('IV66 integer readonly dependency aliases differ.')
    if d is not None and (g is None or vars(d).get('_GENERIC') is not g
            or any(vars(d).get(key) is not vars(g).get(key) for key in ('Fault', 'require', 'rn', 'word', 'bit_exact'))):
        raise ImportError('IV66 decoder readonly dependency aliases differ.')
    if u is not None and g is not None and u.Fault is g.Fault:
        raise ImportError('IV66 distinct09/54 fault identities were conflated.')


def _membership(before, owned, certificates, *, observe=False):
    observations = ()
    expected = dict(owned)
    modules = {}
    for name, relative in SUPPORT_SPECS:
        present, incumbent = before[name]
        exists = present or name in expected
        value = expected.get(name, incumbent)
        if (name in sys.modules) != exists or exists and sys.modules[name] is not value:
            raise ImportError('IV66 cache changed across a loader stage.')
        if exists:
            if type(value) is not ModuleType or value.__name__ != name:
                raise ImportError('IV66 None/foreign readonly incumbent.')
            if name not in certificates or certificates[name][0] is not value:
                raise ImportError('IV66 missing pinned prestage source certificate.')
            if observe:
                _, observation = _identity(certificates[name], observe=True)
                _pin_observation(observation, value, Path(_membership.__code__.co_filename).parent.parent/relative)
                observations += (observation,)
            else:
                _identity(certificates[name])
            modules[name] = value
    _aliases(modules)
    if observe:
        return observations


def _support(*, table=None, observe=False, layouts=None):
    global _MODULES
    observations = ()
    if _frozen(_support.__kwdefaults__) != _frozen({'table': None, 'observe': False, 'layouts': None}):
        raise ImportError('IV66 function/code/defaults/globals differ: _support')
    if _MODULES is not None:
        if (type(_MODULES) is not dict or list(_MODULES) != [name for name, _ in SUPPORT_SPECS]
                or len(_CERTIFICATES) != len(SUPPORT_SPECS)
                or any(certificate[0] is not _MODULES[name] for certificate, (name, _) in zip(_CERTIFICATES, SUPPORT_SPECS))):
            raise ImportError('IV66 cached support inventory changed.')
        targets = tuple((_MODULES[name], Path(_support.__code__.co_filename).parent.parent/relative)
                        for name, relative in SUPPORT_SPECS) if observe else ()
        for index, certificate in enumerate(_CERTIFICATES):
            if observe:
                if layouts is None:
                    result, observation = _identity(certificate, table=table, observe=True)
                else:
                    (result, observation), layouts = _identity(certificate, table=table, observe=True, layouts=layouts)
                if index >= len(targets):
                    raise ImportError('IV66 observed support membership changed.')
                _pin_observation(observation, *targets[index])
                observations += (observation,)
                if table is not None:
                    _, table = result
            elif table is None:
                _identity(certificate)
            else:
                _, table = _identity(certificate, table=table)
        _aliases(_MODULES)
        result = _MODULES if table is None else (_MODULES, table)
        result = (result, observations) if observe else result
        return result if layouts is None else (result, layouts)
    root = Path(__file__).resolve().parents[1]
    before = {name: (name in sys.modules, sys.modules.get(name)) for name, _ in SUPPORT_SPECS}
    owned = []
    # Validate ALL existing readonly incumbents before staging ANY dependency.
    certificates = {name: _certificate(before[name][1], (root/relative).resolve())
                    for name, relative in SUPPORT_SPECS if before[name][0]}
    try:
        observations = _membership(before, owned, certificates, observe=observe)
        for name, relative in SUPPORT_SPECS:
            if before[name][0]:
                continue
            path = (root/relative).resolve()
            source = path.read_bytes()
            observations = _membership(before, owned, certificates, observe=observe)
            spec = importlib.util.spec_from_file_location(name, path)
            observations = _membership(before, owned, certificates, observe=observe)
            if (spec is None or spec.loader is None or spec.name != name
                    or type(spec.origin) is not str or Path(spec.origin).resolve() != path):
                raise ImportError('IV66 support spec identity differs.')
            module = importlib.util.module_from_spec(spec)
            observations = _membership(before, owned, certificates, observe=observe)
            if (type(module) is not ModuleType or module.__name__ != name or module.__spec__ is not spec
                    or module.__loader__ is not spec.loader or type(vars(module).get('__file__')) is not str
                    or Path(module.__file__).resolve() != path):
                raise ImportError('IV66 support create identity differs.')
            sys.modules[name] = module
            owned.append((name, module))
            _LOAD_OWNED.append((name, module))
            # Execute the captured source, avoiding an unrelated bytecode cache.
            exec(compile(source, str(path), 'exec', dont_inherit=True), vars(module))
            if path.read_bytes() != source:
                raise ImportError('IV66 support source changed during loading.')
            certificates[name] = _certificate(module, path)
            observations = _membership(before, owned, certificates, observe=observe)
        modules = {name: sys.modules[name] for name, _ in SUPPORT_SPECS}
        _aliases(modules)
        _CERTIFICATES.extend(certificates[name] for name, _ in SUPPORT_SPECS)
        _MODULES = modules
        result = modules if table is None else (modules, table)
        result = (result, observations) if observe else result
        return result if layouts is None else (result, layouts)
    except BaseException:
        for name, module in reversed(owned):
            if name in sys.modules and sys.modules[name] is module:
                del sys.modules[name]
        for item in owned:
            if item in _LOAD_OWNED:
                _LOAD_OWNED.remove(item)
        raise


def source_inventory():
    modules = _support()
    root = Path(__file__).resolve().parents[1]
    return [dict(slot=name, path=str((root/relative).resolve()), module=modules[name])
            for name, relative in SUPPORT_SPECS]


def _number(value, field):
    if type(value) not in (int, float) or not -MAX_FINITE_INTEGER <= value <= MAX_FINITE_INTEGER:
        raise StageFault('NONFINITE', 'finite', 'state.'+field+' must be an actual finite number.')
    return float(value)


def raw_state(value):
    if type(value) is not dict:
        raise StageFault('INVALID_INPUT', 'raw-object', 'state must be a plain object.')
    if any(type(key) is not str for key in value) or set(value) != set(FIELDS):
        raise StageFault('INVALID_INPUT', 'raw-fields', 'state must have exactly '+', '.join(FIELDS)+' as own fields.')
    raw = {key: value[key] for key in FIELDS}
    if type(raw['text']) is not str:
        raise StageFault('INVALID_INPUT', 'text-type', 'text must be an actual string, without coercion.')
    numbers = {key: _number(raw[key], key) for key in FIELDS[1:]}
    for key in FIELDS[1:]:
        number = numbers[key]
        low, high = (0, 2) if key == 'merges' else (1, 2) if key == 'outputs' else (0, 1) if key == 'positionScale' else (-2, 2) if key.startswith('bias') else (-1, 1)
        if not low <= number <= high or key in ('merges', 'outputs') and not number.is_integer():
            reason = (key+' must be an integer from '+str(low)+' to 2.' if key in ('merges', 'outputs')
                      else key+' must be between '+str(low)+' and '+str(high)+'.')
            raise StageFault('INVALID_INPUT', 'domain', reason)
    if sum(2 if ord(char) > 65535 else 1 for char in raw['text']) > 2:
        raise StageFault('UNSUPPORTED_SIZE', 'outer-utf16', 'text must contain at most 2 UTF-16 units before strict UTF-8 encoding.')
    return {key: raw['text'] if key == 'text' else int(numbers[key]) if key in ('merges', 'outputs') else numbers[key] for key in FIELDS}


def _scope(prefix):
    letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz'
    if (type(prefix) is not str or not prefix or prefix[0] not in letters
            or any(char not in letters+'0123456789_' for char in prefix)):
        raise StageFault('INVALID_INPUT', 'prefix', 'prefix must start with an ASCII letter and contain only ASCII letters, digits or underscores.')


def _prepare(value):
    _owned, _origins = _owned_provenance(), ()
    state = raw_state(value)
    modules, _origins = _support(observe=True)
    integer = modules['book_iv_oracle_p09_iv39_integer']
    codec = modules['utf8_authority']
    bpe = modules['bpe_authority']
    try:
        # ONCE; all numeric expectations below come from independent integer truth.
        text = state['text'].encode('utf-16-le', errors='surrogatepass').decode('utf-16-le', errors='surrogatepass')
        tokenizer = integer.expectation(dict(corpus='abab', text=text, merges=state['merges'], eos=0))
    except codec.Fault as error:
        if _invocation_rejection(error) != 'codec':
            raise
        units = state['text'].encode('utf-16-le', errors='surrogatepass')
        offset = 0
        while offset < len(units)//2:
            unit = units[2*offset] + 256*units[2*offset+1]
            if 55296 <= unit <= 57343:
                kind = 'high' if unit <= 56319 else 'low'
                raise StageFault('INVALID_INPUT', 'tokenizer-unicode',
                                 f'Unpaired {kind} surrogate at UTF-16 offset {offset}.') from error
            offset += 1
        raise
    tensors = {item['id']: item['values'] for item in tokenizer['tensors']}
    storage = list(tensors.get('SourceBytes', []))
    if len(storage) > 2:
        raise StageFault('UNSUPPORTED_SIZE', 'actual-byte-size', 'The actual prompt UTF-8 encoding exceeds 2 bytes.')
    if any(byte not in (97, 98) for byte in storage):
        raise StageFault('UNAVAILABLE', 'model-alphabet', 'This hand-set capstone supports only actual a/b UTF-8 bytes.')
    if not storage:
        raise StageFault('UNAVAILABLE', 'model-empty', 'A nonempty prompt is required for the first observed row.')
    active = [True, True, state['merges'] >= 1, state['merges'] >= 2, True]
    ids = list(tensors.get('TargetIDs', []))
    if not 1 <= len(ids) <= 2:
        raise StageFault('UNSUPPORTED_SIZE', 'prompt-size', 'The actual prompt must have 1 or 2 BPE token IDs.')
    if any(identifier not in IDS or not active[IDS.index(identifier)] or identifier == 512 for identifier in ids):
        raise StageFault('UNAVAILABLE', 'prompt-ids', 'Every observed BPE ID must be active and have a disclosed embedding row.')
    rules = [dict(id=identifier, left=tensors['RuleLeft'][rank], right=tensors['RuleRight'][rank],
                  bytes=list(tensors[f'Rule{identifier}Bytes'])) for rank, identifier in enumerate(tensors.get('RuleIDs', []))]
    return dict(state=state, tokenizer=tokenizer, bytes=storage, ids=ids, rules=rules, active=active)


def prepare(value, prefix):
    prepared = _prepare(value)
    _scope(prefix)  # Last input guard; no external collector was exposed.
    return prepared


def _forward(state, observed, active, graph, prefix):
    if type(graph) is PublicGraph:
        graph.bind_forward(len(observed), active)
    modules = _support()
    decoder = modules['book_iv_oracle_p15_decoder_authority']
    embeddings, positions, features = [], [], []
    for t, identifier in enumerate(observed):
        row = IDS.index(identifier)
        for d in range(2):
            embedding = E[row][d]
            position = 0.0 if d == 0 else graph.op(prefix+f'.position{t}', '*', float(t), state['positionScale'])
            feature = graph.op(prefix+f'.feature{t}_{d}', '+', embedding, position)
            embeddings.append(embedding); positions.append(position); features.append(feature)
    blocks = []
    current = features
    for index in (1, 2):
        gains = {key: state[key+str(index)] for key in ('q', 'k', 'v', 'o', 'f')}
        # Preserve the real readonly guard before BOTH block calls.
        captured, captured_gains = decoder.block_arguments(list(current), gains, 'IndependentBlock')
        evidence = decoder.block(graph, prefix+f'.block{index}', captured, captured_gains)
        blocks.append(evidence)
        current = evidence['output']
    bias = [state[key] for key in FIELDS[-5:]]
    logits, cells = [], []
    for t in range(len(observed)):
        row = []
        for c in range(5):
            stem = prefix+f'.head{t}_{c}'
            p0 = graph.op(stem+'.product0', '*', current[2*t], U[0][c])
            p1 = graph.op(stem+'.product1', '*', current[2*t+1], U[1][c])
            total = graph.op(stem+'.sum', '+', p0, p1)
            logit = graph.op(stem+'.bias', '+', total, bias[c])
            row.append(logit)
            cells.append(dict(products=[p0, p1], total=total, logit=logit))
        logits.append(row)
    # ALL5 logits at ALL positions precede head native admissions.
    distributions = [decoder.softmax(graph, prefix+f'.softmax{t}', row, list(active)) for t, row in enumerate(logits)]
    candidates = [c for c in range(5) if active[c]]
    selected = candidates[0]
    comparisons = []
    for c in candidates[1:]:
        take = logits[-1][c] > logits[-1][selected]
        comparisons.append(dict(candidate=c, previous=selected, take=take))
        if take:
            selected = c
    return dict(observed=list(observed), embeddings=embeddings, positions=positions, features=features,
                block1=blocks[0], block2=blocks[1], headCells=cells, logits=logits, distributions=distributions,
                candidates=candidates, comparisons=comparisons, selectedClass=selected, selectedID=IDS[selected],
                selectedLogit=logits[-1][selected], selectedProbability=distributions[-1]['probabilities'][selected])


def _run(prepared, graph):
    state, active = prepared['state'], prepared['active']
    logical = list(prepared['ids'])
    forwards, transitions, selected = [], [], []
    for decision in range(state['outputs']):
        before = list(logical)
        forward = _forward(state, before, active, graph, f'independent.forward{decision}')
        forwards.append(forward)
        identifier = forward['selectedID']
        selected.append(identifier)
        logical.append(identifier)
        stop = 'eos' if identifier == 512 else 'budget' if decision+1 == state['outputs'] else 'continue-full-recompute'
        transitions.append(dict(before=before, selectedID=identifier, after=list(logical), stop=stop,
                                observedCount=len(before), logicalCount=len(logical)))
        if stop != 'continue-full-recompute':
            break
    modules = _support()
    # Final independent expansion + native strict UTF8 decode ONCE.
    decoded, storage = modules['bpe_authority'].decode(logical, prepared['rules'], int(selected[-1] == 512))
    graph.finish()
    return dict(scope=SEMANTIC_ONLY, state=state, tokenizer=prepared['tokenizer'], active=list(active),
                promptIDs=list(prepared['ids']), rules=prepared['rules'], forwards=forwards,
                transitions=transitions, selectedIDs=selected, logicalIDs=logical,
                bytes=storage, decoded=decoded, stop=transitions[-1]['stop'],
                natives=graph.natives, operations=graph.operations)


def mechanisms(state, natives):
    prepared = _prepare(state)
    decoder = _support()['book_iv_oracle_p15_decoder_authority']
    # Names here are independent semantic occurrences, never guessed TS IDs.
    return _run(prepared, decoder.Graph(natives))


def verify(state, record):
    # Only the full signed binding may produce a public verdict.
    _owned, _origins = _owned_provenance(), ()
    return _verify_adopted(state, record)


def check_raw_guards():
    if not __debug__:
        raise RuntimeError('IV66 explicit checks require assertions; remove -O.')
    for patch, code, stage in (({'q1': 2, 'biasEOS': True}, 'NONFINITE', 'finite'),
                               ({'merges': 3}, 'INVALID_INPUT', 'domain'),
                               ({'biasABAB': 3}, 'INVALID_INPUT', 'domain'),
                               ({'q1': 10**1000}, 'NONFINITE', 'finite'),
                               ({'text': 'aaa'}, 'UNSUPPORTED_SIZE', 'outer-utf16')):
        try:
            raw_state(DEFAULT_STATE | patch)
        except StageFault as error:
            assert type(error) is StageFault and error.code == code and error.stage == stage
        else:
            raise AssertionError('Invalid raw state admitted.')
    raw = raw_state(DEFAULT_STATE | dict(merges=-0.0, outputs=1.0, q1=-0.0))
    decoder = _support()['book_iv_oracle_p15_decoder_authority']
    assert type(raw['merges']) is int and raw['merges'] == 0
    assert decoder.word(raw['q1']) == '8000000000000000'
    assert raw_state(DEFAULT_STATE | dict(text=''))['text'] == ''
    assert raw_state(DEFAULT_STATE | dict(text='é'))['text'] == 'é'


def check_integer_anchors(fixture):
    if not __debug__:
        raise RuntimeError('IV66 explicit checks require assertions; remove -O.')
    assert fixture['chapter'] == 'IV-66'
    modules = _support()
    integer = modules['book_iv_oracle_p09_iv39_integer']
    for case in fixture['tokenizerCases']:
        prepared = _prepare(DEFAULT_STATE | dict(text=case['text'], merges=case['merges']))
        assert prepared['ids'] == case['ids']
        assert len(prepared['tokenizer']['steps']) == case['frames']
        assert prepared['rules'] == fixture['rules'][:case['merges']]
    tie = modules['bpe_authority'].train([97, 98, 97], 1)
    assert tie[0][0]['left'] == 97 and tie[0][0]['right'] == 98
    overlap = modules['bpe_authority'].train([97, 97, 97, 97], 1)
    assert overlap[2][0]['counts'][(97, 97)] == 3 and overlap[1] == [256, 256]
    for case in fixture['semanticRejects']:
        try:
            _prepare(DEFAULT_STATE | case['patch'])
        except StageFault as error:
            assert type(error) is StageFault and error.code == case['code']
        else:
            raise AssertionError('Invalid semantic input admitted.')
    assert integer.Fault is modules['utf8_authority'].Fault
    assert integer.Fault is not modules['book_iv_oracle_p13_generalization_authority'].Fault


def check_hand_anchors(fixture):
    if not __debug__:
        raise RuntimeError('IV66 explicit checks require assertions; remove -O.')
    decoder = _support()['book_iv_oracle_p15_decoder_authority']
    decoder.bit_exact(fixture['defaultState'], raw_state(DEFAULT_STATE))
    for case in fixture['zeroOutputCases']:
        prepared = _prepare(DEFAULT_STATE | case['patch'])
        # Isolated reference leaves ONLY for explicit semantic self-checks.
        # This is never serialized or offered as a positive public witness.
        evidence = _run(prepared, decoder._ReferenceGraph())
        assert evidence['selectedIDs'] == case['selectedIDs']
        assert evidence['logicalIDs'] == case['logicalIDs']
        assert evidence['bytes'] == case['bytes'] and evidence['decoded'] == case['decoded']
        assert evidence['stop'] == case['stop'] and len(evidence['forwards']) == case['forwards']
        for forward, expected in zip(evidence['forwards'], case['lastLogits']):
            decoder.bit_exact(forward['logits'][-1], [float(value) for value in expected])
            decoder.bit_exact(forward['block1']['output'], forward['features'])
            decoder.bit_exact(forward['block2']['input'], forward['block1']['output'])
            decoder.bit_exact(forward['block2']['output'], forward['features'])
            if prepared['state']['merges'] == 1:
                assert all(soft['shifted'][3] is None for soft in forward['distributions'])
        decoder.bit_exact(mechanisms(prepared['state'], evidence['natives']), evidence)
    default = _run(_prepare(DEFAULT_STATE), decoder._ReferenceGraph())
    assert default['selectedIDs'] == [256, 256]
    assert default['logicalIDs'] == [256, 256, 256] and default['decoded'] == 'ababab'
    assert len(default['natives']) == 36
    assert sum(leaf['kind'] == 'sqrt' for leaf in default['natives']) == 16
    assert sum(leaf['kind'] == 'exp' for leaf in default['natives']) == 20
    for forward in default['forwards']:
        decoder.bit_exact(forward['block2']['input'], forward['block1']['output'])
    decoder.bit_exact(mechanisms(DEFAULT_STATE, default['natives']), default)
    first_graph = decoder._ReferenceGraph()
    first = _forward(raw_state(DEFAULT_STATE), [256], [True, True, True, False, True], first_graph, 'independent.first')
    first_graph.finish()
    assert [(leaf['kind'], leaf['input']) for leaf in first_graph.natives] == [
        ('sqrt', 0.25), ('sqrt', 2.0), ('exp', 0.0), ('sqrt', 0.25),
        ('sqrt', 0.25), ('sqrt', 2.0), ('exp', 0.0), ('sqrt', 0.25),
        ('exp', -1.0), ('exp', -1.0), ('exp', 0.0), ('exp', -2.0)]
    decoder.bit_exact(first['features'], [1.0, 1.0])
    decoder.bit_exact(first['block2']['output'], [1.0, 1.0])
    decoder.bit_exact(first['logits'][-1], [1.0, 1.0, 2.0, 0.0, 0.0])
    assert first['selectedID'] == 256
    assert first['distributions'][0]['shifted'] == [-1.0, -1.0, 0.0, None, -2.0]


def check_native_contract():
    if not __debug__:
        raise RuntimeError('IV66 explicit checks require assertions; remove -O.')
    _owned, _origins = _owned_provenance(), ()
    modules, _origins = _support(observe=True)
    decoder = modules['book_iv_oracle_p15_decoder_authority']
    decoder.check_primitives()
    decoder.check_native_references()
    leaf = dict(id='independent.native', kind='exp', input=-0.0, output=1.0)
    assert decoder.admit_native(leaf, 'independent.native', 'exp', -0.0) == 1.0
    for patch in ({'id': 'wrong'}, {'kind': 'sqrt'}, {'input': 0.0}, {'output': 1.0000000000000002}):
        try:
            decoder.admit_native(leaf | patch, 'independent.native', 'exp', -0.0)
        except decoder.Fault as error:
            assert type(error) is decoder.Fault and error.code in ('NATIVE_BINDING', 'NATIVE_OUTPUT', 'INVALID_WITNESS')
            if _invocation_rejection(error) != 'witness':
                raise
        else:
            raise AssertionError('Native ID/kind/input/exact-exp-zero mutation admitted.')


# D2 metadata follows signed H_OWNER_ADOPTION; FIRST arithmetic above is retained.
class PublicGraph:
    """Lazy independent Graph receiver with causal actual occurrence names."""
    def __init__(self, natives, prefix):
        self.decoder = _support()['book_iv_oracle_p15_decoder_authority']
        self.decoder.Graph.__init__(self, natives)
        self.prefix, self.bindings, self.forward_index = prefix, [], 0

    def __getattr__(self, name):
        if name not in ('save', 'op', 'relu', 'maximum', 'sum', 'finish'):
            raise AttributeError(name)
        return MethodType(getattr(self.decoder.Graph, name), self)

    def bind_forward(self, count, active):
        prefix = self.prefix+f'_forward{self.forward_index}'
        self.bindings.extend(self.decoder._native_names(prefix+'_block1', count))
        self.bindings.extend(self.decoder._native_names(prefix+'_block2', count))
        self.bindings.extend((prefix+f'_head_exp_{t}_{c}', 'exp')
                             for t in range(count) for c in range(5) if active[c])
        self.forward_index += 1

    def native(self, identifier, kind, argument):
        require(self.cursor < len(self.bindings), 'Unexpected causal native occurrence.')
        public_id, public_kind = self.bindings[self.cursor]
        require(kind == public_kind, 'Causal native kind differs.')
        require(self.cursor < len(self.natives), 'Missing causal native occurrence.')
        leaf = self.natives[self.cursor]
        _keys(leaf, ('id', 'kind', 'input', 'output'), 'native')
        require(type(leaf['id']) is str and leaf['id'] == public_id, 'Causal native ID differs.')
        require(type(leaf['kind']) is str and leaf['kind'] == kind, 'Causal native kind differs.')
        _compare(leaf['input'], float(argument), 'native.input')
        value = leaf['output']
        require(type(value) in (int, float) and -MAX_FINITE_INTEGER <= value <= MAX_FINITE_INTEGER, 'Finite native output WORD required.')
        bound = dict(id=public_id, kind=kind, input=float(leaf['input']), output=float(value))
        output = self.decoder.admit_native(bound, public_id, kind, argument)
        self.natives[self.cursor] = dict(id=public_id, kind=kind, input=float(argument), output=output)
        self.cursor += 1
        return self.save(identifier, kind, [float(argument)], output)


def _codec_prose(frame):
    """Actual strict39 literals; independent09 supplies INTEGER truth only."""
    identifier, inputs = frame['id'], frame['inputs']
    if identifier == 'setup':
        return ('Declare learned byte-pair encoding and both exact inputs',
                'byte IDs=0..255; learned ID=256+rank; EOS=512; each text field<=24 UTF-8 bytes',
                'Validate every raw field before corpus then target Unicode semantics. Train on the corpus byte stream including spaces; encode the separate target using learned ranks. No normalization, word splitting, inferred EOS or pretrained vocabulary is used.')
    if identifier.startswith(('corpus_scalar_', 'source_scalar_')):
        i, cp = inputs['scalarIndex'], inputs['codePoint']
        return (f'Encode scalar {i}: U+{cp:04X}',
                'supplementary cp=(high−55296)*1024+(low−56320)+65536; split cp into payload groups; add UTF-8 prefix bits',
                'A continuation byte has prefix 10 and six payload bits (base 64). Lead prefixes are 0, 110, 1110 or 11110. UTF-16 offsets count storage units, not perceived characters. No normalization or BOM stripping occurs.')
    if identifier.startswith(('train_replace_', 'encode_replace_')):
        stage = identifier.split('_', 1)[0]
        return (f"{stage}: rank {inputs['rank']}, current-token position {inputs['position']}",
                'matched=(currentID=left and nextID=right); emit matched?newID:currentID; consumed=matched?2:1; nextPosition=position+consumed',
                'Positions index the current token list, not original bytes. A match consumes two tokens and emits one; a nonmatch copies one token. Advancing past both matched operands prevents overlapping replacements. The complete pass snapshots and position/consumed/nextPosition retain every scan; nextID -1 means no next token, never a token or padding item.')
    if identifier.startswith('train_count_'):
        return (f"Count round {inputs['rank']} pair at current-token position {inputs['position']}",
                'frequency(left,right)=previous frequency+1; next counting position=position+1',
                'Count every adjacent occurrence, including overlaps. The table starts empty each round. In aaaa, aa occurs at positions 0, 1 and 2 even though replacement will consume only two disjoint pairs.')
    if identifier.startswith('train_compare_'):
        rank = identifier.split('_')[2]
        return (f"Compare round {rank} candidate {inputs['candidateIndex']}",
                'take=first candidate or greater frequency or (equal frequency and numerically smaller (left,right))',
                'Compare integer IDs, left first and then right, not string keys or encounter order. Candidate columns use numeric tuple order. The first comparison uses best IDs -1 and frequency 0 as an explicit empty-best sentinel.')
    if identifier.startswith('train_select_'):
        return (f"Select round {inputs['rank']} winning pair", 'newID=256+rank; select greatest frequency, then smallest numeric pair',
                'Frequency 1 is eligible. Requested merges are a budget; actual merges stop early only when no adjacent pair remains.')
    if identifier.startswith('train_rule_'):
        return ('Build rule '+identifier.split('_')[2]+' byte expansion', 'new bytes=left bytes followed by right bytes',
                'Both operands are bytes or earlier merge IDs. Their complete concatenation defines the new ID and cannot create a cycle. A piece may end inside a UTF-8 scalar, so its label uses ID and exact JSON bytes.')
    if identifier == 'train_stop':
        return ('Stop: fewer than two training tokens remain', 'length<2 means no adjacent pair exists',
                'This is one real early stop, not a fabricated merge. A zero requested budget does not enter training at all.')
    if '_expand_' in identifier:
        prefix = identifier.rsplit('_expand_', 1)[0]
        return (f"{prefix}: expand ID at token {inputs['index']}", 'ID → validated byte expansion',
                'Byte IDs expand to their own byte; learned IDs expand to their validated concatenated bytes. Concatenate every expansion before strict UTF-8 decoding; no replacement-character guess or input copy is used.')
    if identifier.endswith('_strip_eos'):
        prefix = identifier[:-10]
        return (prefix+': strip explicit tail EOS', 'EOS emits no text bytes',
                'The decoder has validated the unique required tail marker. Its empty expansion is a control convention, not a lost source character.')
    if '_decode_' in identifier:
        return (f"Decode UTF-8 scalar {inputs['scalarIndex']}",
                'accumulator=previous*64+payload; reconstruct UTF-16 units from the validated scalar',
                'Remove lead/continuation prefixes, combine payloads in byte order, reject non-shortest encodings and invalid scalars, then append actual reconstructed units. U+FEFF and noncharacters are preserved.')
    if identifier == 'roundtrip':
        return ('Compare both actual strict reconstructions with the original strings',
                'corpusEqual=(corpusDecoded===corpus); equal=(targetDecoded===text)',
                'Expand real corpus and target IDs separately, concatenate real bytes, strictly reconstruct Unicode scalars, and only then compare strings. Empty content reconstructs the empty string; optional target EOS emits no bytes.')
    raise Fault('INVALID_WITNESS', 'Unbound strict39 frame family: '+identifier)


def _tokenizer_projection(tokenizer):
    frames = []
    for frame in tokenizer['steps']:
        label, equation, explanation = _codec_prose(frame)
        frames.append(dict(id=frame['id'], label=label, equation=equation, explanation=explanation,
                           inputs=dict(frame['inputs']), outputs=dict(frame['outputs'])))
    return dict(status='defined', outputs=dict(tokenizer['outputs']), steps=frames,
                tensors=deepcopy(tokenizer['tensors']), texts=deepcopy(tokenizer['texts']))


def _decode_projection(evidence, prefix):
    """Expansion and strict reconstruction already proved by _run, not a producer."""
    modules = _support()
    ids, storage, decoded = evidence['logicalIDs'], evidence['bytes'], evidence['decoded']
    expansions = {identifier: [identifier] for identifier in (97, 98)}
    expansions.update((rule['id'], list(rule['bytes'])) for rule in evidence['rules'])
    eos = int(evidence['selectedIDs'][-1] == 512)
    content = ids[:-1] if eos else ids
    frames, offset = [], 0
    for i, identifier in enumerate(content):
        piece = expansions[identifier]
        outputs = dict(byteOffset=offset, byteWidth=len(piece))
        outputs.update((f'byte{j}', value) for j, value in enumerate(piece))
        frames.append(dict(id=prefix+f'_expand_{i}', inputs=dict(index=i, id=identifier), outputs=outputs))
        offset += len(piece)
    require(offset == len(storage), 'Final expansion width differs.')
    if eos:
        frames.append(dict(id=prefix+'_strip_eos', inputs=dict(index=len(ids)-1, id=512), outputs=dict(stripped=1)))
    # Native codec established decoded text; integer quotient records independently
    # reconstruct each scalar instead of replaying the producer byte accumulator.
    truth = modules['bpe_authority'].truth24(decoded)
    frames.extend(modules['book_iv_oracle_p09_iv39_integer'].scalar_records(truth, prefix))
    for frame in frames:
        label, equation, explanation = _codec_prose(frame)
        frame.update(label=label, equation=equation, explanation=explanation)
    return [dict(id=frame['id'], label=frame['label'], equation=frame['equation'],
                 explanation=frame['explanation'], inputs=frame['inputs'], outputs=frame['outputs']) for frame in frames]


def check_adopted_codec(fixture):
    if not __debug__:
        raise RuntimeError('IV66 explicit checks require assertions; remove -O.')
    for case in fixture['tokenizerCases']:
        prepared = _prepare(DEFAULT_STATE | dict(text=case['text'], merges=case['merges']))
        projected = _tokenizer_projection(prepared['tokenizer'])
        assert len(projected['steps']) == case['frames']
        assert projected['steps'][0]['label'] == 'Declare learned byte-pair encoding and both exact inputs'
        assert projected['steps'][-1]['equation'] == 'corpusEqual=(corpusDecoded===corpus); equal=(targetDecoded===text)'
        assert all(list(frame) == ['id', 'label', 'equation', 'explanation', 'inputs', 'outputs'] for frame in projected['steps'])
        assert all(frame['label'] != 'Independent integer operation' for frame in projected['steps'])


def _own_texts(evidence, dispositions, native_tensor_ids, summary):
    return dict(
        input=evidence['state']['text'], decoded=evidence['decoded'], corpus='abab',
        stopReason='EOS' if evidence['stop'] == 'eos' else 'budget', dispositions=dispositions,
        rawFields=list(FIELDS), rawNumericFields=list(FIELDS[1:]), vocabularyLabels=['a', 'b', 'ab', 'abab', 'EOS'],
        gainFields=['q', 'k', 'v', 'o', 'f'], readoutFields=['product0', 'product1', 'sum', 'logit'],
        selectionFields=['index', 'tokenId', 'logit', 'probability'],
        nativeIds=[leaf['id'] for leaf in evidence['natives']], nativeKinds=[leaf['kind'] for leaf in evidence['natives']],
        nativeFields=['input', 'output'], nativeTensorIds=native_tensor_ids, summaryFields=list(summary),
        inputPolicy='Exact raw19 own-data plain/null-prototype record. Acquire all descriptors, inspect all, text type, all18 finite numbers, raw-order domains, outer UTF16<=2; one actual strict evaluateIV39 BPE/codec record; actual bytes<=2 before a/b alphabet, nonempty and active1..2 observed IDs; ASCII prefix last. Counts normalize -0 to +0; remaining16 numeric words preserve -0. No trimming, normalization, coercion, partial defaults or truncation.',
        architecturePolicy='Hand-set untrained E5/U5 in ascending public-ID order. Each actual forward gathers all observed IDs, adds absolute position once, then calls unchanged IV59 decoderBlock twice. Block2 consumes real block1 output words. D2,H1,Dk2,Dv2,M3,epsilon1/4. Compute all five logits and active-class distributions at every observed position.',
        headPolicy='Two separate products, direct sum and bias last for each class. Unchanged stableSoftmax uses Math.max over allowed classes, allowed-only shifted exp, literal +0 inactive terms, an ordered +0 fold over all five terms and five divisions. ClassShifted contains only active occurrences. Last-row greedy compares actual logits with strict greater over ascending active IDs, so lowest active public ID wins exact ties.',
        generationPolicy='One or two decisions unless EOS stops sooner. Append actual public ID without retokenization. Recompute full prefix only for a remaining decision. EOS wins stop precedence and is never forwarded; the final budget tail is never forwarded. Final decodeBPEIDs expands the actual complete logical stream once and strictly reconstructs its bytes. No cached engine or generated-string lookup exists.',
        nativePolicy='Forward order: complete block1 ledger, complete block2 ledger, head exp in position/active-class order. Native IDs/kinds/arguments/results and all block duplicates are retained. Shifted arguments and softmax partials are same-immutable-operand functional reconstructions, never physical instruction attestation. Serialization performs no sqrt/exp. Global native tensors use contiguous chunks<=64 to retain up to67 occurrences without violating platform dimensions.',
        nativeAdmissionPolicy='Future independent authority must bind each occurrence ID/kind/input WORD before admitting its own positive finite sqrt or exp output within four ordered binary64 words of isolated RN-even reference; sqrt input[1/4,4096], exp input[-256,0], exp(+0/-0)=+1 exactly. TS and canonical admit their own leaves; no bitwise cross-libm parity or whole-output tolerance is assumed.',
        rolePolicy='WORD: all sixteen real raw fields, E/U/bias/gains/features/positions, float arithmetic/native/logit/probability/partial results and their copies. VALUE: merges,outputs,public IDs,class/position/feature indices,dimensions,masks,flags,bytes,UTF16/scalars,rule counts/ranks,source counts. Raw float tensor cells0,1 alone are VALUE. Selection cells0,1 VALUE; cells2,3 WORD. All other float64 cells WORD, all int32/bool cells VALUE. Frame aliases inherit original roles; inactive floating policy zeros remain WORD.',
        copyPolicy='All computation and codec/scalar/native evidence is completed and snapshotted privately before publishing any external frame. Each callback receives only frozen detached six-field frames. Every tokenizer frame/tensor/text is copied once under prefix_tokenizer, and its whole actual output record is copied in one frame. All block tensors/texts survive with unique forward/block prefixes. No StepRecord.state or hidden state field is used.',
        emptyPolicy='Successful prompts/decisions/native/decoded-byte families are nonempty. At merges0, actual tokenizer rule/candidate/pass families are absent exactly as in IV39: no zero-size tensor or padding row is invented. Inactive head shifted/native occurrences are absent by policy, while full logits/terms/probabilities remain present. EOS has no byte/feature/native row.',
        closurePolicy='Static TS closure: iv66,capstone,decoder,p09 iv39/bpe/text/unicode,p06 heads,p07 components/ffn,platform numerics/trace. No loader, module cache, compatible KV cache, network, API framework, dependency change, RNG, log, sin, cos, timer, optimizer, gradient or training path is added.',
        limitsPolicy='Prompt UTF16<=2 and actual a/b bytes1..2; merges0..2; outputs1..2; forwarded T<=3; logical IDs<=4; decoded bytes<=10. Full real block and codec work stays under512 frames by the manual source-family proof in H_AUTHOR_NOTES. The older one-block/cache paper is a different model. IV60-65 variants, quantization, timings and evaluation are not computed in this run.',
        validationPolicy='SOURCE IMPLEMENTATION ONLY. All checks/imports/parsers/counters/numerical programs/tests/type/build/browser/accessibility/offline checks are UNRUN under the FluxGeo hold. Actual owner adoption and independent full-record/source/native validation remain pending. The owner-provided strict evaluateIV39 entry preserves unknown codec exceptions; only exact known stage/class/code/reason faults normalize.',
        provenance='Owner-selected IV66 hand-set toy composed from unchanged real IV39 BPE/strict codecs and two unchanged IV59 blocks; no external model, training dataset or learned capability claim.')


def _public_projection(evidence, prefix):
    """Project independently proved evidence; never a positive witness generator."""
    decoder = _support()['book_iv_oracle_p15_decoder_authority']
    trace = decoder.PublicTrace()
    state, active, natives = evidence['state'], evidence['active'], evidence['natives']
    active_indices = [c for c in range(5) if active[c]]
    bias = [state[key] for key in FIELDS[-5:]]
    raw = {key: state[key] for key in FIELDS[1:]}
    trace.add(prefix+'_setup', 'Capture the bounded text-to-output computation',
              'one actual BPE preparation; each decision=lookup+position+block1+block2+all-position head; final real ID decode',
              'The hand-set, untrained model uses full uncached recomputation. Two blocks are not two generated tokens. No hidden service, learned answer table or compatible KV cache is present.',
              dict(utf16Units=len(state['text'].encode('utf-16-le', errors='surrogatepass'))//2, merges=state['merges'], outputs=state['outputs']),
              dict(rawInputCount=19, numericInputCount=18, promptTokens=len(evidence['promptIDs']), activeClasses=len(active_indices), requestedOutputs=state['outputs']))
    trace.add(prefix+'_raw', 'Retain all eighteen captured numeric controls', 'rawNumeric=raw19 without text',
              'The two counts are VALUE; every other numeric field is a binary64 WORD, including admitted signed zero. Original text is retained separately without normalization.', raw, raw)
    vocabulary = {}
    for c, identifier in enumerate(IDS):
        vocabulary[f'id{c}'] = identifier; vocabulary[f'allowed{c}'] = int(active[c])
    vocabulary.update((f'e{i}', word) for i, word in enumerate(word for row in E for word in row))
    vocabulary.update((f'u{i}', word) for i, word in enumerate(word for row in U for word in row))
    vocabulary.update((f'bias{c}', word) for c, word in enumerate(bias))
    trace.add(prefix+'_vocabulary', 'Declare ascending public classes and hand-set tables',
              'IDs=[97,98,256,257,512]; E[Vocab,D]; U[D,Vocab]; active97,98,512 plus learned merge IDs',
              'Public token IDs are distinct from compact class rows. Every class logit is computed, but inactive merge classes are neither exponentiated nor eligible for greedy selection.', vocabulary,
              dict(vocabularySize=5, featureWidth=2, hiddenWidth=3, blockCount=2, activeCount=len(active_indices)))
    tensors = [
        decoder._tensor(prefix+'_Raw', [18], ['RawNumericField'], list(raw.values()), 'Raw order excluding text; merges/outputs cells VALUE, remaining sixteen cells WORD including -0.'),
        decoder._tensor(prefix+'_VocabularyIds', [5], ['Vocab'], IDS, 'Ascending public IDs and exact greedy tie order: 97,98,256,257,512.', 'int32'),
        decoder._tensor(prefix+'_ActiveMask', [5], ['Vocab'], active, 'True means active; merge IDs require their actual learned rank.', 'bool'),
        decoder._tensor(prefix+'_ActiveIndices', [len(active_indices)], ['ActiveClass'], active_indices, 'Compact class indices of active public IDs, in full class order; maps sparse shifted-argument columns.', 'int32'),
        decoder._tensor(prefix+'_E', [5, 2], ['Vocab', 'D'], [word for row in E for word in row], 'Hand-set embedding rows [1,0],[0,1],[1,1],[-1,1],[+0,+0].'),
        decoder._tensor(prefix+'_U', [2, 5], ['D', 'Vocab'], [word for row in U for word in row], 'Hand-set feature-last readout rows [1,0,1,-1,0] and [0,1,1,1,0].'),
        decoder._tensor(prefix+'_Bias', [5], ['Vocab'], bias, 'Captured biasA,biasB,biasAB,biasABAB,biasEOS words; inactive columns retain their real biases.'),
    ]
    tokenizer = _tokenizer_projection(evidence['tokenizer'])
    for frame in tokenizer['steps']:
        trace.add(prefix+'_tokenizer_'+frame['id'], frame['label'], frame['equation'], frame['explanation'], frame['inputs'], frame['outputs'])
    trace.add(prefix+'_tokenizer_outputs', 'Copy the whole actual tokenizer output record',
              'copy every actual IV39 primary summary and frame-output alias',
              'This is a copy of the one saved tokenizer result, including all byte/BPE/roundtrip evidence. No encoder, training pass or decoder is replayed for this projection.', {}, tokenizer['outputs'])
    tensors.extend(dict(record, id=prefix+'_tokenizer_'+record['id']) for record in tokenizer['tensors'])
    texts = {prefix+'_tokenizer_'+key: value for key, value in tokenizer['texts'].items()}
    cursor, dispositions = 0, []
    for decision, forward in enumerate(evidence['forwards']):
        f = prefix+f'_forward{decision}'
        observed, count = forward['observed'], len(forward['observed'])
        for t, identifier in enumerate(observed):
            row = IDS.index(identifier)
            for d in range(2):
                trace.add(f+f'_feature_{t}_{d}', f'Position {t}, feature {d}: actual lookup and position',
                          'position=d=0?+0:t*positionScale; feature=embedding+position',
                          'Look up the actual observed public ID, multiply its absolute position by the captured scale for feature one, then add each position coordinate once before block1. A generated terminal tail has no feature row.',
                          dict(t=t, d=d, tokenId=identifier, row=row, embedding=forward['embeddings'][2*t+d], positionScale=state['positionScale']),
                          dict(position=forward['positions'][2*t+d], feature=forward['features'][2*t+d]))
        blocks = []
        for index in (1, 2):
            length = 2*count+1+count*(count+1)//2
            block_natives = natives[cursor:cursor+length]
            blocks.append(decoder._block_projection(forward[f'block{index}'], f+f'_block{index}', block_natives, trace))
            cursor += length
        tensors.extend([
            decoder._tensor(f+'_ObservedIds', [count], ['T'], observed, 'Actual complete prefix forwarded at this decision; no EOS or final pending tail is forwarded.', 'int32'),
            decoder._tensor(f+'_Positions', [1, count, 2], ['B', 'T', 'D'], forward['positions'], 'Actual absolute P_t=[+0,t*positionScale] words before the first block only.'),
            decoder._tensor(f+'_Embeddings', [1, count, 2], ['B', 'T', 'D'], forward['embeddings'], 'Actual indexed embedding word copies in observed-position order.'),
            decoder._tensor(f+'_Features', [1, count, 2], ['B', 'T', 'D'], forward['features'], 'Actual coordinate-wise E+P words, passed unchanged to block1.'),
            *blocks[0]['tensors'], *blocks[1]['tensors'],
        ])
        for index, block in enumerate(blocks, 1):
            texts.update((f+f'_block{index}_'+key, value) for key, value in block['texts'].items())
        for t in range(count):
            for c in range(5):
                cell = forward['headCells'][5*t+c]
                trace.add(f+f'_readout_{t}_{c}', f'Readout at position {t}, class {c}',
                          'product0=x0*u0; product1=x1*u1; sum=product0+product1; logit=sum+bias',
                          'Compute every class at every observed position, including zero products and inactive merge columns. Bias is added last; there is no reassociation or fused contraction.',
                          dict(t=t, c=c, tokenId=IDS[c], x0=forward['block2']['output'][2*t], x1=forward['block2']['output'][2*t+1], u0=U[0][c], u1=U[1][c], bias=bias[c]),
                          dict(product0=cell['products'][0], product1=cell['products'][1], sum=cell['total'], logit=cell['logit']))
        for t, distribution in enumerate(forward['distributions']):
            inputs = dict(t=t)
            inputs.update((f'logit{c}', value) for c, value in enumerate(forward['logits'][t]))
            inputs.update((f'allowed{c}', int(flag)) for c, flag in enumerate(active))
            outputs = dict(max=distribution['maximum'])
            outputs.update((f'shifted{c}', distribution['shifted'][c]) for c in active_indices)
            outputs.update((f'term{c}', value) for c, value in enumerate(distribution['terms']))
            outputs.update((f'partial{c}', value) for c, value in enumerate(distribution['reduction']['partials']))
            outputs['denominator'] = distribution['reduction']['total']
            outputs.update((f'p{c}', value) for c, value in enumerate(distribution['probabilities']))
            trace.add(f+f'_softmax_{t}', f'Active-class softmax at observed position {t}',
                      'max=Math.max(allowed logits); term=allowed?exp(logit-max):+0; denominator=ordered +0 fold over all five terms; p=term/denominator',
                      'The unchanged stableSoftmax supplies the actual terms, denominator and five divisions. Shifted arguments and denominator partials repeat the same immutable-operand operations for functional evidence, as in IV59 attention. Inactive classes have no shifted field or native occurrence; their terms and probabilities are policy +0.', inputs, outputs)
        readout = [word for cell in forward['headCells'] for word in (*cell['products'], cell['total'], cell['logit'])]
        distributions = forward['distributions']
        tensors.extend([
            decoder._tensor(f+'_Readout', [1, count, 5, 4], ['B', 'T', 'Vocab', 'ReadoutField'], readout, 'Actual product0,product1,sum,logit at every position and all five classes.'),
            decoder._tensor(f+'_Logits', [1, count, 5], ['B', 'T', 'Vocab'], [word for row in forward['logits'] for word in row], 'All actual logits, including inactive merge columns; only active last-row logits select.'),
            decoder._tensor(f+'_ClassMaxima', [1, count], ['B', 'T'], [row['maximum'] for row in distributions], 'Actual Math.max over allowed logits; mixed signed zeros prefer +0.'),
            decoder._tensor(f+'_ClassShifted', [1, count, len(active_indices)], ['B', 'T', 'ActiveClass'], [row['shifted'][c] for row in distributions for c in active_indices], 'Only executed allowed-class exp arguments, in position/ActiveIndices order; no fabricated inactive argument.'),
            decoder._tensor(f+'_ClassTerms', [1, count, 5], ['B', 'T', 'Vocab'], [word for row in distributions for word in row['terms']], 'Actual allowed exp outputs and literal inactive +0 policy terms.'),
            decoder._tensor(f+'_ClassPartials', [1, count, 5], ['B', 'T', 'Vocab'], [word for row in distributions for word in row['reduction']['partials']], 'Functional reconstruction of identical ordered +0 term folds, including inactive zero terms; no native recomputation.'),
            decoder._tensor(f+'_ClassDenominators', [1, count], ['B', 'T'], [row['reduction']['total'] for row in distributions], 'Actual final ordered denominator supplied by stableSoftmax.'),
            decoder._tensor(f+'_Probabilities', [1, count, 5], ['B', 'T', 'Vocab'], [word for row in distributions for word in row['probabilities']], 'Actual five term/denominator divisions, including inactive exact zero probabilities.'),
        ])
        cursor += count*len(active_indices)
        candidates = dict(position=count-1)
        for c in range(5):
            candidates[f'logit{c}'] = forward['logits'][-1][c]
            candidates[f'allowed{c}'] = int(active[c]); candidates[f'p{c}'] = distributions[-1]['probabilities'][c]
        selection = dict(index=forward['selectedClass'], tokenId=forward['selectedID'], logit=forward['selectedLogit'], probability=forward['selectedProbability'])
        trace.add(f+'_select', 'Choose the actual last-row active logit maximum',
                  'strict greater scan over ascending active public IDs; retain first on exact tie',
                  'Rounded probabilities never choose the token. Inactive logits remain visible candidates with allowed=0. The chosen probability is copied from the saved actual distribution.', candidates, selection)
        transition = evidence['transitions'][decision]
        eos, budget = int(transition['stop'] == 'eos'), int(transition['stop'] == 'budget')
        before = dict(beforeCount=count, selectedId=forward['selectedID'], requestedOutputs=state['outputs'])
        before.update((f'id{i}', identifier) for i, identifier in enumerate(observed))
        after = dict(afterCount=len(transition['after']), decisions=decision+1, eos=eos, budget=budget, continueForward=int(not eos and not budget))
        after.update((f'id{i}', identifier) for i, identifier in enumerate(transition['after']))
        disposition = ('EOS: stop before forwarding the selected control ID; it emits no bytes.' if eos else
                       'Budget: stop before forwarding the final pending selected ID.' if budget else
                       'Continue: append this actual ID without retokenization, then recompute the full observed prefix uncached.')
        dispositions.append(disposition)
        trace.add(f+'_disposition', 'Append the actual selected ID and decide whether another forward exists',
                  'logicalAfter=observedBefore+[selectedId]; stop=EOS before budget; continue only when neither', disposition, before, after)
        tensors.extend([
            decoder._tensor(f+'_Selection', [4], ['SelectionField'], list(selection.values()), 'Actual selected class index and public ID are VALUE; selected logit and probability are unchanged WORD copies.'),
            decoder._tensor(f+'_AfterIds', [len(transition['after'])], ['LogicalToken'], transition['after'], 'Actual complete logical IDs after this decision, including its unforwarded tail; EOS can occur only at the final tail.', 'int32'),
        ])
    require(cursor == len(natives), 'Projection native copies do not cover the causal ledger.')
    for frame in _decode_projection(evidence, prefix+'_decode'):
        trace.add(frame['id'], frame['label'], frame['equation'], frame['explanation'], frame['inputs'], frame['outputs'])
    tensors.extend([
        decoder._tensor(prefix+'_LogicalIds', [len(evidence['logicalIDs'])], ['LogicalToken'], evidence['logicalIDs'], 'Actual prompt plus actual selected IDs, passed once to final real BPE decoding.', 'int32'),
        decoder._tensor(prefix+'_SelectedIds', [len(evidence['selectedIDs'])], ['Decision'], evidence['selectedIDs'], 'Actual selected public IDs in generation order, including tail EOS if selected.', 'int32'),
        decoder._tensor(prefix+'_DecodedBytes', [len(evidence['bytes'])], ['Bytes'], evidence['bytes'], 'Actual concatenated BPE ID expansions passed to strict UTF-8 decoding, not copied from original text.', 'int32'),
    ])
    native_tensor_ids = []
    for offset in range(0, len(natives), 64):
        chunk = offset//64; leaves = natives[offset:offset+64]
        argument_id, kind_id = prefix+f'_NativeArguments{chunk}', prefix+f'_NativeKinds{chunk}'
        native_tensor_ids.extend((argument_id, kind_id))
        tensors.extend([
            decoder._tensor(argument_id, [len(leaves), 2], ['Native', 'NativeField'], [word for leaf in leaves for word in (leaf['input'], leaf['output'])], 'Contiguous global native input/output WORD copies, chunks of at most64 in nativeIds order; no native evaluation while serializing.'),
            decoder._tensor(kind_id, [len(leaves)], ['Native'], [0 if leaf['kind'] == 'sqrt' else 1 for leaf in leaves], 'Aligned VALUE native kind codes: sqrt=0, exp=1; global occurrence offset is64 times the chunk index.', 'int32'),
        ])
    last = evidence['forwards'][-1]
    summary = dict(promptTokens=len(evidence['promptIDs']), decisions=len(evidence['selectedIDs']), forwardPasses=len(evidence['forwards']),
                   observedTokens=len(last['observed']), logicalTokens=len(evidence['logicalIDs']), decodedBytes=len(evidence['bytes']),
                   decodedUnits=len(evidence['decoded'].encode('utf-16-le', errors='surrogatepass'))//2,
                   eos=int(evidence['stop'] == 'eos'), budgetReached=int(evidence['stop'] == 'budget'),
                   lastTokenId=last['selectedID'], lastClassIndex=last['selectedClass'], lastLogit=last['selectedLogit'], lastProbability=last['selectedProbability'],
                   activeClasses=len(active_indices), blockCount=2, featureWidth=2, hiddenWidth=3,
                   sqrtCalls=sum(leaf['kind'] == 'sqrt' for leaf in natives), expCalls=sum(leaf['kind'] == 'exp' for leaf in natives),
                   nativeElementaryCalls=len(natives), frames=len(trace.steps)+1, tensorCount=len(tensors))
    trace.add(prefix+'_finish', 'Retain the actual decoded output and complete source counts',
              'copy last selection, stop disposition, actual decoded byte/unit counts and saved evidence sizes',
              'The final selected tail is decoded but never forwarded. These are source-graph counts, not measured timing, quality or hardware instruction counts. Every copied frame is retained; nothing is truncated to fit the512 limit.',
              dict(index=last['selectedClass'], tokenId=last['selectedID'], logit=last['selectedLogit'], probability=last['selectedProbability'], decodedBytes=summary['decodedBytes'], decodedUnits=summary['decodedUnits']), summary)
    texts.update(_own_texts(evidence, dispositions, native_tensor_ids, summary))
    return dict(state=state, summary=summary, natives=natives, tensors=tensors, texts=texts), trace


class FactoryFault(Fault):
    """Modeled unchanged decoderTrace fault, separate from raw CapstoneFault."""
    def __init__(self, code, reason):
        super().__init__(code, reason)


def _keys(value, names, path):
    require(type(value) is dict and list(value) == list(names), path+': ordered fields differ.')


def _compare(actual, expected, path):
    """Expected roles are assigned by source, never by incoming numeric spelling."""
    table, stack, layouts = (), (), ()
    _owned, _origins = _owned_provenance(), ()
    while True:
        if type(expected) is dict:
            _keys(actual, expected, path)
            stack += ((actual, path, expected.items().__iter__(), True),)
        elif type(expected) in (list, tuple):
            require(type(actual) is list and len(actual) == len(expected), path+': array shape differs.')
            stack += ((actual, path, enumerate(expected), False),)
        elif type(expected) is float:
            require(type(actual) in (int, float) and -MAX_FINITE_INTEGER <= actual <= MAX_FINITE_INTEGER,
                    path+': finite WORD required.')
            ((modules, table), _origins), layouts = _support(table=table, observe=True, layouts=layouts)
            decoder = modules['book_iv_oracle_p15_decoder_authority']
            require(decoder.word(float(actual)) == decoder.word(expected), path+': binary64 WORD differs.')
        elif type(expected) is int:
            require(type(actual) in (int, float) and actual == expected, path+': VALUE differs.')
        elif type(expected) is str:
            require(type(actual) is str and actual.encode('utf-16-le', errors='surrogatepass') == expected.encode('utf-16-le', errors='surrogatepass'), path+': text differs.')
        else:
            require(type(actual) is type(expected) and actual == expected, path+': literal differs.')
        while stack:
            parent, parent_path, children, object_fields = stack[-1]
            try:
                item = children.__next__()
            except StopIteration:
                stack = stack[:-1]
                continue
            key, expected = item
            actual = parent[key]
            path = parent_path+'.'+key if object_fields else parent_path+f'[{key}]'
            break
        else:
            return


def _native_ledger(record, prefix):
    _keys(record, ('status', 'outputs', 'steps', 'tensors', 'texts'), 'root')
    require(type(record['tensors']) is list and type(record['texts']) is dict, 'Whole tensor/text record required.')
    texts = record['texts']
    require('nativeIds' in texts and 'nativeKinds' in texts, 'Missing native identity texts.')
    names, kinds = texts['nativeIds'], texts['nativeKinds']
    require(type(names) is list and type(kinds) is list and 1 <= len(names) <= 67 and len(names) == len(kinds), 'Complete native identities required.')
    result = []
    for offset in range(0, len(names), 64):
        identifier = prefix+f'_NativeArguments{offset//64}'
        matches = [tensor for tensor in record['tensors'] if type(tensor) is dict and tensor.get('id') == identifier]
        require(len(matches) == 1 and 'values' in matches[0], 'Exactly one actual native chunk required.')
        values, count = matches[0]['values'], min(64, len(names)-offset)
        require(type(values) is list and len(values) == 2*count, 'Native chunk storage differs.')
        result.extend(dict(id=names[offset+i], kind=kinds[offset+i], input=values[2*i], output=values[2*i+1]) for i in range(count))
    return result


def _fault_fields(error):
    # Exact-class admission precedes this helper; readonly class dispatch stays mutable.
    storage = BaseException.__dict__['__dict__'].__get__(error)
    args = BaseException.args.__get__(error)
    if (type(storage) is not dict or any(type(key) is not str for key in storage)
            or type(args) is not tuple or len(args) != 1 or type(args[0]) is not str):
        return None
    code, stage = dict.get(storage, 'code'), dict.get(storage, 'stage')
    if type(code) is not str or stage is not None and type(stage) is not str:
        return None
    return code, stage, args[0]


def _stage_known(error):
    fields = _fault_fields(error) if type(error) is StageFault else None
    if fields is None or type(fields[1]) is not str:
        return False
    tail = BaseException.__traceback__.__get__(error)
    if tail is None:
        return False
    while tail.tb_next is not None:
        tail = tail.tb_next
    code, stage, reason = fields
    origin = tail.tb_frame.f_code
    if origin is _number.__code__:
        return stage == 'finite' and code == 'NONFINITE' and reason in ['state.'+key+' must be an actual finite number.' for key in FIELDS[1:]]
    if origin is raw_state.__code__:
        reasons = {
            'raw-object': ('INVALID_INPUT', ['state must be a plain object.']),
            'raw-fields': ('INVALID_INPUT', ['state must have exactly '+', '.join(FIELDS)+' as own fields.']),
            'text-type': ('INVALID_INPUT', ['text must be an actual string, without coercion.']),
            'outer-utf16': ('UNSUPPORTED_SIZE', ['text must contain at most 2 UTF-16 units before strict UTF-8 encoding.']),
            'domain': ('INVALID_INPUT', ['merges must be an integer from 0 to 2.', 'outputs must be an integer from 1 to 2.', 'positionScale must be between 0 and 1.']
                       + [key+' must be between -1 and 1.' for key in FIELDS[4:14]]
                       + [key+' must be between -2 and 2.' for key in FIELDS[-5:]]),
        }
        return stage in reasons and code == reasons[stage][0] and reason in reasons[stage][1]
    if origin is _scope.__code__:
        return stage == 'prefix' and code == 'INVALID_INPUT' and reason == 'prefix must start with an ASCII letter and contain only ASCII letters, digits or underscores.'
    if origin is _prepare.__code__:
        reasons = {
            'tokenizer-unicode': ('INVALID_INPUT', [f'Unpaired {kind} surrogate at UTF-16 offset {offset}.' for offset in (0, 1) for kind in ('high', 'low')]),
            'actual-byte-size': ('UNSUPPORTED_SIZE', ['The actual prompt UTF-8 encoding exceeds 2 bytes.']),
            'model-alphabet': ('UNAVAILABLE', ['This hand-set capstone supports only actual a/b UTF-8 bytes.']),
            'model-empty': ('UNAVAILABLE', ['A nonempty prompt is required for the first observed row.']),
            'prompt-size': ('UNSUPPORTED_SIZE', ['The actual prompt must have 1 or 2 BPE token IDs.']),
            'prompt-ids': ('UNAVAILABLE', ['Every observed BPE ID must be active and have a disclosed embedding row.']),
        }
        return stage in reasons and code == reasons[stage][0] and reason in reasons[stage][1]
    return False


def _collector_call(trace, call):
    decoder = _support()['book_iv_oracle_p15_decoder_authority']
    identifier = call['id']
    if type(identifier) is not str or not identifier or identifier in trace.ids:
        raise FactoryFault('INVALID_INPUT', 'Trace IDs must be nonempty and unique.')
    operands = []
    for side in ('inputs', 'outputs'):
        captured = {}
        for key, value in decoder._entries(call[side]):
            if type(value) not in (int, float) or not -MAX_FINITE_INTEGER <= value <= MAX_FINITE_INTEGER:
                raise FactoryFault('NONFINITE', identifier+'.'+side+'.'+key+' must be an actual finite number.')
            captured[key] = float(value)
        operands.append(captured)
    if len(trace.steps) >= 512:
        raise FactoryFault('UNSUPPORTED_SIZE', 'At most 512 operations are supported.')
    # Generic snapshot/type/resource errors escape, outside modeled fault capture.
    trace.add(identifier, _trace_data(call['label'], ()), _trace_data(call['equation'], ()), _trace_data(call['explanation'], ()), *operands)


def _factory_known(error):
    if type(error) is not FactoryFault:
        return False
    fields = _fault_fields(error)
    if fields is None:
        return False
    tail = BaseException.__traceback__.__get__(error)
    if tail is None:
        return False
    while tail.tb_next is not None:
        tail = tail.tb_next
    if tail.tb_frame.f_code is not _collector_call.__code__:
        return False
    code, _, reason = fields
    return ((code == 'INVALID_INPUT' and reason == 'Trace IDs must be nonempty and unique.')
            or (code == 'UNSUPPORTED_SIZE' and reason == 'At most 512 operations are supported.')
            or (code == 'NONFINITE' and reason.endswith(' must be an actual finite number.')))


def _public_expected(state, record):
    _owned, _origins = _owned_provenance(), ()
    helpers = {'DEFAULT_IV66': {'helper'}, 'capstoneState': {'helper', 'value'},
               'evaluateCapstone': {'helper', 'value', 'prefix'}, 'capstoneTrace': {'helper', 'calls'}}
    helper = state.get('helper') if type(state) is dict else None
    if type(helper) is not str or helper not in helpers or set(state) != helpers[helper]:
        helper = None
    if helper == 'DEFAULT_IV66':
        return raw_state(DEFAULT_STATE), helper, None
    modules, _origins = _support(observe=True)
    decoder = modules['book_iv_oracle_p15_decoder_authority']
    if helper == 'capstoneTrace':
        calls = state['calls']
        require(type(calls) is list, 'Trace calls must be a list.', 'INVALID_REQUEST')
        for call in calls:
            require(type(call) is dict and list(call) == ['id', 'label', 'equation', 'explanation', 'inputs', 'outputs'],
                    'Each trace call requires ordered id,label,equation,explanation,inputs,outputs.', 'INVALID_REQUEST')
        trace = decoder.PublicTrace()
        try:
            for call in calls:
                _collector_call(trace, call)
        except FactoryFault as error:
            if _invocation_rejection(error) != 'factory':
                raise
            code, _, reason = _fault_fields(error)
            return dict(error=dict(code=code, reason=reason), trace=trace.snapshot()), helper, code
        return trace.snapshot(), helper, None
    value = state['value'] if helper is not None else state
    prefix = state['prefix'] if helper == 'evaluateCapstone' else 'capstone'
    # This catch covers ONLY modeled raw/preparation guards. Native, projection,
    # internal-kernel, harness and unknown failures can never become producer faults.
    try:
        prepared = raw_state(value) if helper == 'capstoneState' else prepare(value, prefix)
    except StageFault as error:
        if _invocation_rejection(error) != 'stage':
            raise
        code, _, reason = _fault_fields(error)
        if helper is None:
            return dict(status='unavailable', code=code, reason=reason), None, code
        captured = dict(error=dict(code=code, reason=reason))
        if helper == 'evaluateCapstone':
            captured['trace'] = dict(outputs={}, steps=[])
        return captured, helper, code
    if helper == 'capstoneState':
        return prepared, helper, None
    if helper == 'evaluateCapstone':
        _keys(record, ('result', 'trace'), 'helper envelope')
        _keys(record['result'], ('state', 'summary', 'natives', 'tensors', 'texts'), 'helper result')
        natives = record['result']['natives']
        require(type(natives) is list and 1 <= len(natives) <= 67, 'Complete helper native ledger required.')
    else:
        natives = _native_ledger(record, prefix)
    evidence = _run(prepared, PublicGraph(natives, prefix))
    evaluation, trace = _public_projection(evidence, prefix)
    if helper is not None:
        return dict(result=evaluation, trace=trace.snapshot()), helper, None
    outputs = dict(evaluation['summary'])
    for frame in trace.steps:
        for key, value in frame['outputs'].items():
            alias = frame['id']+'_'+key
            if alias in outputs:
                raise RuntimeError('IV66 output aliases must be unique.')
            outputs[alias] = value
    return dict(status='defined', outputs=outputs, steps=trace.steps, tensors=evaluation['tensors'], texts=evaluation['texts']), None, None


def _verify_adopted(state, record):
    expected, helper, fault = _public_expected(state, record)
    _compare(record, expected, 'record')
    if helper is not None:
        if fault is not None:
            return dict(status='verified-expected-helper-fault', chapter='IV-66', scope='complete-captured-helper-fault', code=fault)
        return dict(status='verified-helper', chapter='IV-66', scope='complete-ordered-public-helper', helper=helper)
    if fault is not None:
        return dict(status='verified-expected-fault', chapter='IV-66', scope='complete-unavailable-record', code=fault)
    return dict(status='verified', chapter='IV-66', scope='complete-ordered-public-record',
                frames=len(record['steps']), tensors=len(record['tensors']), outputs=len(record['outputs']), texts=len(record['texts']))


def _nested_codes(code):
    return (code,) + tuple(child for value in code.co_consts if type(value) is CodeType
                          for child in _nested_codes(value))


def _instructions(code):
    data = code.co_code
    return tuple((offset, data[offset], data[offset+1])
                 for offset in range(0, len(data), 2) if data[offset] != 0)


def _call_sites(code):
    # Derive opcode identities from genuine OWNED code, never a mutable dis/opcode service.
    call = _instructions((lambda: require()).__code__)[-2][1]
    spread = _instructions((lambda values: require(*values)).__code__)[-2][1]
    global_load = _instructions((lambda: require).__code__)[-2][1]
    local_load = _instructions((lambda value: value).__code__)[-2][1]
    free_load = _instructions((lambda value: lambda: value)(None).__code__)[-2][1]
    attribute = _instructions((lambda value: value._edge).__code__)[-2][1]
    method_instruction = _instructions((lambda value: value._edge()).__code__)[2]
    method, method_shift = method_instruction[1], method_instruction[2]
    positions, instructions, sites = tuple(code.co_positions()), _instructions(code), ()
    # No truncated name operands can become proof (the semantic inventory fits one byte).
    if len(code.co_names) > 128:
        return sites
    heads = {}
    children = tuple((child, tuple(child.co_positions())) for child in code.co_consts if type(child) is CodeType)
    for offset, operation, argument in instructions:
        position = positions[offset//2]
        start, end, left, right = position
        if None in position:
            continue
        key = start, left
        global_head, head = heads.get(key, (False, ()))
        if operation == global_load:
            heads[key] = True, (code.co_names[argument >> 1],)
        elif operation in (local_load, free_load):
            heads[key] = False, ()
        elif operation in (attribute, method):
            shift = method_shift if operation == method else 0
            heads[key] = global_head, head + (code.co_names[argument >> shift],)
        if operation not in (call, spread):
            continue
        nested = tuple(child for child, child_positions in children
                       if any(None not in p and (start, left) <= (p[0], p[2])
                              and (p[1], p[3]) <= (end, right) for p in child_positions))
        following = offset+2
        while following < len(code.co_code) and code.co_code[following] == 0:
            following += 2
        sites += tuple((where, global_head, head, nested) for where in range(offset, following, 2))
        heads[key] = False, ()  # A computed callee needs a separate admission.
    return sites


def _captured_bindings(namespace):
    bindings = ()
    for name, value in namespace.items():
        if type(name) is not str:
            continue
        if type(value) is FunctionType:
            bindings += ((name, None, ((value.__code__, value.__globals__),)),)
        elif type(value) is ModuleType:
            bindings += ((name, vars(value), ()),)
        elif type(value) is type:
            methods = tuple((key, member.__code__, member.__globals__)
                            for key, member in vars(value).items() if type(member) is FunctionType)
            bindings += ((name, None, tuple((code, declaring) for key, code, declaring in methods
                                           if key in ('__init__', '__new__'))),)
            bindings += tuple((name+'.'+key, None, ((code, declaring),)) for key, code, declaring in methods)
    return namespace, bindings


def _observed_declarations(declarations, checked_codes, *, layouts=None):
    definitions = tuple((identifier, _nested_codes(actual), namespace)
                        for identifier, actual, _, namespace in checked_codes)
    namespace = None if not definitions else definitions[0][2]
    classes = tuple((item[0], item[1], namespace) for item in declarations if len(item) == 4)
    dispatch = ()
    for _, actual_root, expected_root, namespace in checked_codes:
        for actual, expected in zip(_nested_codes(actual_root), _nested_codes(expected_root)):
            sites = None
            if layouts is not None:
                sites = next((value for code, value in layouts if code is expected), None)
            if sites is None:
                sites = _call_sites(expected)
                if layouts is not None:
                    layouts += ((expected, sites),)
            dispatch += ((actual, namespace, sites),)
    result = definitions, classes, dispatch, _captured_bindings(namespace)
    return result if layouts is None else (result, layouts)


def _invocation_roots():
    return (verify, _prepare, _public_expected, _compare, check_public_mutation,
            check_whole_binding, check_invalid_actual_baseline, check_factory_boundaries,
            check_native_contract)


def _owned_provenance():
    # These dispatch references, unlike arbitrary module contents, are in the owned-code TCB.
    functions = (_number, raw_state, _scope, _prepare, prepare, _forward, _run, mechanisms,
                 verify, require, _codec_prose, _tokenizer_projection, _decode_projection,
                 _own_texts, _public_projection, _keys, _compare, _native_ledger,
                 _collector_call, _public_expected, _verify_adopted, _at, _replace, _trace_data,
                 PublicGraph.__init__, PublicGraph.__getattr__, PublicGraph.bind_forward,
                 PublicGraph.native, check_public_mutation, check_whole_binding,
                 check_invalid_actual_baseline, check_factory_boundaries, check_native_contract)
    return (tuple((code, function.__globals__) for function in functions
                  for code in _nested_codes(function.__code__)), (Fault, StageFault, FactoryFault),
            tuple((code, function.__globals__, _call_sites(code)) for function in functions
                  for code in _nested_codes(function.__code__)), _captured_bindings(globals()))


def _matches(frame, pairs):
    return any(frame.f_code is code and frame.f_globals is namespace for code, namespace in pairs)


def _dispatch_edge(parent, offset, child, sources, owned):
    # Both OWNED and readonly parents need a proved CALL site and exact callee Code/globals.
    metadata = owned[2] + tuple(item for source in sources for item in source[3][2])
    bindings = (owned[3],) + tuple(source[3][3] for source in sources)
    site = next((item for code, namespace, sites in reversed(metadata)
                 if parent.f_code is code and parent.f_globals is namespace
                 for item in sites if item[0] == offset), None)
    if site is None:
        return False
    _, global_head, head, nested = site
    if any(child.f_code is code for code in nested) and child.f_globals is parent.f_globals:
        return True
    if not head:
        return False
    candidates = ()
    if global_head:
        captured = next((items for namespace, items in reversed(bindings) if namespace is parent.f_globals), ())
        dotted = '.'.join(head)
        candidates = next((pairs for name, _, pairs in captured if name == dotted), ())
        if not candidates and len(head) > 1:
            module = next((namespace for name, namespace, _ in captured if name == head[0]), None)
            imported = next((items for namespace, items in reversed(bindings) if namespace is module), ())
            candidates = next((pairs for name, _, pairs in imported if name == '.'.join(head[1:])), ())
    else:
        # Local module/graph receivers resolve ONLY to actually admitted declarations.
        candidates = tuple((codes[0], namespace) for source in sources
                           for identifier, codes, namespace in source[3][0]
                           if identifier == head[-1] or identifier.endswith('.'+head[-1])
                           or identifier in (head[-1]+'.__init__', head[-1]+'.__new__'))
        candidates += tuple((code, namespace) for code, namespace in owned[0]
                            if code.co_name == head[-1])
    return _matches(child, candidates)


def _definition_pairs(observation):
    return tuple((code, namespace) for _, codes, namespace in observation[3][0] for code in codes)


def _issued_observation(observation):
    if (type(observation) is not tuple or len(observation) != 4
            or type(observation[0]) is not type((value for value in ()).gi_frame)):
        return False
    issuer = observation[0]
    return (issuer.f_code is _identity.__code__ and issuer.f_globals is globals()
            and issuer.f_locals.get('observation') is observation)


def _pin_observation(observation, module, path):
    if not _issued_observation(observation):
        raise ImportError('IV66 foreign provenance issuer.')
    local = observation[0].f_locals
    if (local.get('module') is not module or type(local.get('path')) is not type(path)
            or local['path'] != path
            or any(namespace is not vars(module) for _, _, namespace in observation[3][0])):
        raise ImportError('IV66 observed source target differs.')


def _observation_path(observation, owner, entry):
    if not _issued_observation(observation):
        return False
    frame = observation[0].f_back
    guards = tuple((function.__code__, function.__globals__) for function in (_support, _membership))
    entry_guards = () if entry is None else tuple(
        (codes[0], namespace) for identifier, codes, namespace in entry[3][0]
        if identifier in ('_entry_identity', '_load_authority'))
    while frame is not None and frame is not owner:
        if not _matches(frame, guards + entry_guards):
            return False
        frame = frame.f_back
    return frame is owner


def _entry_observation(frame):
    # Treat the handle as untrusted until its actual owned issuer and transfer path agree.
    observations = frame.f_locals.get('_origins')
    if type(observations) is tuple:
        for observation in observations:
            if (_issued_observation(observation) and observation[1] is True
                    and any(identifier in ('cli', 'verify_record', 'check_whole_binding', 'check_public_mutation')
                            and frame.f_code is codes[0] and frame.f_globals is namespace
                            for identifier, codes, namespace in observation[3][0])
                    and _observation_path(observation, frame, observation)):
                return observation
    return None


def _invocation_rejection(error):
    """Return a rejection role only for this connected, source-admitted invocation."""
    # Unknown exceptions may trap ordinary attribute access, including __traceback__.
    tail, frames, offsets = BaseException.__traceback__.__get__(error), (), ()
    while tail is not None:
        frame = tail.tb_frame
        if frames and frame.f_back is not frames[-1]:
            return False
        frames += (frame,)
        offsets += (tail.tb_lasti,)
        tail = tail.tb_next
    if not frames:
        return False
    caller = sys._getframe().f_back
    while caller is not None and caller is not frames[0]:
        caller = caller.f_back
    if caller is None:
        return False
    outer, outer_offsets = (), ()
    caller = caller.f_back
    while caller is not None:
        outer = (caller,) + outer
        outer_offsets = (caller.f_lasti,) + outer_offsets
        caller = caller.f_back
    chain = outer + frames
    offsets = outer_offsets + offsets
    roots = tuple((function.__code__, function.__globals__) for function in _invocation_roots())
    guards = tuple((function.__code__, function.__globals__) for function in
                   (_identity, _declarations, _certificate, _support, _membership,
                    _aliases, _stdlib_bindings, _frozen))
    # A callback cannot turn any in-progress admission into a semantic rejection.
    if any(_matches(frame, guards) for frame in chain):
        return False
    boundary, entry = None, None
    for index, frame in enumerate(chain):
        candidate = _entry_observation(frame)
        if _matches(frame, roots) or candidate is not None:
            boundary, entry = index, candidate
            break
    if boundary is None:
        return False
    owned = chain[boundary].f_locals.get('_owned')
    if (type(owned) is not tuple or len(owned) != 4 or type(owned[0]) is not tuple
            or type(owned[1]) is not tuple or len(owned[1]) != 3):
        return False
    pairs, faults = owned[:2]
    sources = ()
    if entry is not None:
        pairs += _definition_pairs(entry)
    for index in range(boundary, len(chain)):
        frame = chain[index]
        if any(_matches(frame, tuple((codes[0], namespace) for identifier, codes, namespace in source[3][0]
                                     if identifier in ('_entry_identity', '_load_authority')))
               for source in sources + (() if entry is None else (entry,)) if source[1] is True):
            return False
        if not _matches(frame, pairs):
            return False
        if index > boundary and not _dispatch_edge(chain[index-1], offsets[index-1], frame, sources, owned):
            return False
        owner_entry = _entry_observation(frame)
        if _matches(frame, roots) or owner_entry is not None:
            observations = frame.f_locals.get('_origins')
            if type(observations) is not tuple:
                return False
            for observation in observations:
                if not _observation_path(observation, frame, owner_entry):
                    return False
                sources += (observation,)
                pairs += _definition_pairs(observation)
    if not (any(type(error) is fault for fault in faults) or any(
            identifier == 'Fault' and type(error) is cls
            for observation in sources if observation[2] in ('utf8_authority.py', 'generalization_authority.py')
            for identifier, cls, _ in observation[3][1])):
        return False
    fields = _fault_fields(error)
    if fields is None:
        return False
    code, _, reason = fields
    origin = frames[-1]
    if type(error) is faults[0]:
        return ('witness' if code in ('INVALID_WITNESS', 'INVALID_REQUEST')
                and origin.f_code is require.__code__ and origin.f_globals is globals() else False)
    if type(error) is faults[1]:
        return 'stage' if _stage_known(error) else False
    if type(error) is faults[2]:
        return 'factory' if _factory_known(error) else False
    for observation in sources:
        definitions, classes = observation[3][:2]
        if not any(identifier == 'Fault' and type(error) is cls for identifier, cls, _ in classes):
            continue
        if observation[2] == 'utf8_authority.py':
            return ('codec' if code == 'INVALID_INPUT' and reason == 'Unpaired surrogate is invalid.' and any(
                other[2] == 'bpe_authority.py' and any(
                    identifier == 'truth24' and origin.f_code is codes[0] and origin.f_globals is namespace
                    for identifier, codes, namespace in other[3][0]) for other in sources) else False)
        if observation[2] != 'generalization_authority.py':
            continue
        terminal = any(identifier == 'require' and origin.f_code is codes[0] and origin.f_globals is namespace
                       for identifier, codes, namespace in definitions)
        native = any(other[2] == 'decoder_authority.py' and any(
            identifier in ('admit_native', 'Graph.__init__', 'Graph.finish')
            and any(frame.f_code is codes[0] and frame.f_globals is namespace for frame in frames)
            for identifier, codes, namespace in other[3][0]) for other in sources)
        return ('witness' if terminal and native and code in
                ('INVALID_WITNESS', 'NATIVE_BINDING', 'NATIVE_OUTPUT', 'INCONCLUSIVE_REFERENCE', 'REFERENCE_DOMAIN') else False)
    return False


def witness_rejection(error):
    """Legacy candidate-origin predicate only; never authority to convert or suppress."""
    modules = _MODULES
    decoder = None if modules is None else modules['book_iv_oracle_p15_decoder_authority']
    if type(error) is not Fault and (decoder is None or type(error) is not decoder.Fault):
        return False  # Unknown/subtype/resource errors cause no loading or conversion.
    tail, codes = error.__traceback__, []
    while tail is not None:
        codes.append(tail.tb_frame.f_code); tail = tail.tb_next
    if not codes:
        return False
    if type(error) is Fault:
        return error.code in ('INVALID_WITNESS', 'INVALID_REQUEST') and codes[-1] is require.__code__
    return (type(error) is decoder.Fault and codes[-1] is decoder.require.__code__
            and error.code in ('INVALID_WITNESS', 'NATIVE_BINDING', 'NATIVE_OUTPUT', 'INCONCLUSIVE_REFERENCE', 'REFERENCE_DOMAIN')
            and any(code in codes for code in (decoder.admit_native.__code__, decoder.Graph.__init__.__code__, decoder.Graph.finish.__code__)))


def _at(value, path):
    for key in path:
        value = value[key]
    return value


def _replace(value, path, replacement):
    _at(value, path[:-1])[path[-1]] = replacement


def check_public_mutation(state, record, mutate):
    if not __debug__:
        raise RuntimeError('IV66 explicit checks require assertions; remove -O.')
    _owned, _origins = _owned_provenance(), ()
    verify(state, record)  # Supplied ACTUAL baseline before clone/traversal/callback1.
    changed = deepcopy(record)
    mutate(changed)
    try:
        verify(state, changed)
    except BaseException as error:
        if _invocation_rejection(error) != 'witness':
            raise
        return
    raise AssertionError('IV66 changed actual record was admitted.')


def check_whole_binding(state, record):
    if not __debug__:
        raise RuntimeError('IV66 explicit checks require assertions; remove -O.')
    _owned, _origins = _owned_provenance(), ()
    report = verify(state, record)  # ENTIRE supplied actual record FIRST.
    expected, helper, fault = _public_expected(state, record)
    for key in expected:
        check_public_mutation(state, record, lambda clone: clone.pop(key))
    check_public_mutation(state, record, lambda clone: clone.update(__extra_field__=0))
    probes, value_zero, word_zero, public_paths = [((), expected)], None, None, []
    while probes:
        path, value = probes.pop()
        if type(value) is dict:
            if len(value) > 1:
                changed = dict(reversed(list(value.items())))
                if path:
                    clone = deepcopy(record); _replace(clone, path, changed)
                else:
                    clone = changed
                try:
                    _compare(clone, expected, 'record')
                except Fault as error:
                    if _invocation_rejection(error) != 'witness':
                        raise
                else:
                    raise AssertionError('Ordered object mutation admitted.')
            probes.extend((path+(key,), child) for key, child in value.items())
            continue
        if type(value) is list:
            if value:
                clone = deepcopy(record); _replace(clone, path, _at(clone, path)[:-1])
                try:
                    _compare(clone, expected, 'record')
                except Fault as error:
                    if _invocation_rejection(error) != 'witness':
                        raise
                else:
                    raise AssertionError('Array truncation admitted.')
            probes.extend((path+(index,), child) for index, child in enumerate(value))
            continue
        if type(value) is float:
            replacement = 0.0 if value != 0 else 1.0  # Finite, guaranteed a different WORD.
            if value == 0 and word_zero is None:
                word_zero = path
        elif type(value) is int:
            replacement = 0 if value != 0 else 1
            if value == 0 and value_zero is None:
                value_zero = path
        elif type(value) is bool:
            replacement = not value
        elif type(value) is str:
            replacement = value+' changed'
        else:
            continue
        clone = deepcopy(record); _replace(clone, path, replacement)
        try:
            _compare(clone, expected, 'record')
        except Fault as error:
            if _invocation_rejection(error) != 'witness':
                raise
        else:
            raise AssertionError('A whole-record leaf mutation was admitted.')
        # One real whole-verifier probe for each numerical/metadata surface.
        surface = tuple(key for key in path if type(key) is str)
        if len(public_paths) < 32 and not any(previous[0] == surface for previous in public_paths):
            public_paths.append((surface, path, replacement))
    for _, path, replacement in public_paths:
        check_public_mutation(state, record, lambda clone: _replace(clone, path, replacement))
    if value_zero is not None:
        clone = deepcopy(record); _replace(clone, value_zero, -0.0)
        verify(state, clone)  # VALUE zero accepts the other spelling/sign.
    if word_zero is not None:
        decoder = _support()['book_iv_oracle_p15_decoder_authority']
        flipped = 0.0 if decoder.negative(_at(expected, word_zero)) else -0.0
        check_public_mutation(state, record, lambda clone: _replace(clone, word_zero, flipped))
    if helper is None and fault is None:
        paths = [('outputs', 'lastLogit'), ('outputs', 'lastProbability'), ('texts', 'nativeIds', 0), ('steps', 0, 'label')]
        for index, tensor in enumerate(expected['tensors']):
            if tensor['id'] in ('capstone_NativeArguments0', 'capstone_forward0_block1_NativeArguments', 'capstone_forward0_Logits', 'capstone_Raw'):
                paths.append(('tensors', index, 'values', 0))
        for path in paths:
            value = _at(expected, path)
            replacement = value+' changed' if type(value) is str else 0.0 if value != 0 else 1.0
            check_public_mutation(state, record, lambda clone: _replace(clone, path, replacement))
    elif helper == 'evaluateCapstone' and fault is None:
        for field in ('id', 'kind', 'input', 'output'):
            path = ('result', 'natives', 0, field)
            value = _at(expected, path)
            replacement = value+' changed' if type(value) is str else 0.0 if value != 0 else 1.0
            check_public_mutation(state, record, lambda clone: _replace(clone, path, replacement))
    if helper is None and fault is None and state == DEFAULT_STATE:
        assert (report['frames'], report['tensors'], report['outputs'], report['texts']) == (317, 257, 1309, 80)
        assert sum(len(tensor['values']) for tensor in record['tensors']) == 1157
        assert len(record['texts']['nativeIds']) == 36
    return report


def check_invalid_actual_baseline():
    if not __debug__:
        raise RuntimeError('IV66 explicit checks require assertions; remove -O.')
    _owned, _origins = _owned_provenance(), ()
    touched = []
    for mutation in (False, True):
        try:
            if mutation:
                check_public_mutation({}, {}, lambda clone: touched.append(clone))
            else:
                check_whole_binding({}, {})
        except Fault as error:
            if _invocation_rejection(error) != 'witness':
                raise
        else:
            raise AssertionError('Invalid actual baseline was accepted.')
    assert touched == []


def check_public_contract(fixture):
    if not __debug__:
        raise RuntimeError('IV66 explicit checks require assertions; remove -O.')
    assert verify({'helper': 'DEFAULT_IV66'}, fixture['defaultState'])['status'] == 'verified-helper'
    for case in fixture['publicFaultCases']:
        result = verify(DEFAULT_STATE | case['patch'], dict(status='unavailable', code=case['code'], reason=case['reason']))
        assert result == dict(status='verified-expected-fault', chapter='IV-66', scope='complete-unavailable-record', code=case['code'])
    calls = [dict(id='same', label='one', equation='one', explanation='one', inputs={'2': 2, '1': -0.0}, outputs={'0': -0.0})]
    expected = dict(outputs={'same_0': -0.0}, steps=[dict(id='same', label='one', equation='one', explanation='one', inputs={'1': -0.0, '2': 2.0}, outputs={'0': -0.0})])
    assert verify({'helper': 'capstoneTrace', 'calls': calls}, expected)['status'] == 'verified-helper'
    captured = dict(error=dict(code='INVALID_INPUT', reason='Trace IDs must be nonempty and unique.'), trace=expected)
    assert verify({'helper': 'capstoneTrace', 'calls': calls+calls}, captured)['status'] == 'verified-expected-helper-fault'
    assert verify({'helper': 'capstoneState', 'value': DEFAULT_STATE | {'text': ''}}, fixture['defaultState'] | {'text': ''})['status'] == 'verified-helper'
    check_invalid_actual_baseline()


def _trace_data(value, ancestors):
    """JSON-number spellings enter the unchanged snapshot as JS binary64."""
    if value is None or type(value) in (str, bool):
        return value
    if type(value) in (int, float):
        if not -MAX_FINITE_INTEGER <= value <= MAX_FINITE_INTEGER:
            raise TypeError('Trace values must be finite, plain JSON data.')
        return float(value)
    if type(value) not in (dict, list):
        raise TypeError('Copy typed arrays to plain arrays before tracing.')
    if any(value is ancestor for ancestor in ancestors):
        raise TypeError('Cyclic trace state is unsupported.')
    if type(value) is list:
        return [_trace_data(item, ancestors+(value,)) for item in value]
    decoder = _support()['book_iv_oracle_p15_decoder_authority']
    return {key: _trace_data(item, ancestors+(value,)) for key, item in decoder._entries(value)}


def check_factory_boundaries():
    if not __debug__:
        raise RuntimeError('IV66 explicit checks require assertions; remove -O.')
    _owned, _origins = _owned_provenance(), ()
    modules, _origins = _support(observe=True)
    decoder = modules['book_iv_oracle_p15_decoder_authority']
    trace = decoder.PublicTrace()
    _collector_call(trace, dict(id='_', label=100000000000000000001, equation='e', explanation='x', inputs={'4294967295': 7, '2': -0.0, '1': 100000000000000000001}, outputs={'proto__': 1}))
    assert list(trace.steps[0]['inputs']) == ['1', '2', '4294967295']
    assert decoder.word(trace.steps[0]['inputs']['1']) == decoder.word(1e20)
    assert decoder.word(trace.steps[0]['label']) == decoder.word(1e20)
    assert trace.outputs == {}  # Actual legacy numeric __proto__ assignment is ignored.
    for identifier, outputs in (('a_b', {'c': 2}), ('a', {'b_c': 3})):
        _collector_call(trace, dict(id=identifier, label='l', equation='e', explanation='x', inputs={}, outputs=outputs))
    assert trace.outputs == {'a_b_c': 3.0}
    full = decoder.PublicTrace()
    for index in range(512):
        _collector_call(full, dict(id=f'cell{index}', label='l', equation='e', explanation='x', inputs={}, outputs={'x': 0}))
    for identifier, value, code in (('cell0', True, 'INVALID_INPUT'), ('extra', True, 'NONFINITE'), ('extra', 0, 'UNSUPPORTED_SIZE')):
        try:
            _collector_call(full, dict(id=identifier, label='l', equation='e', explanation='x', inputs={'x': value}, outputs={}))
        except FactoryFault as error:
            if _invocation_rejection(error) != 'factory':
                raise
            assert _factory_known(error) and error.code == code
        else:
            raise AssertionError('Stopped collector guard was bypassed.')
        assert len(full.steps) == 512 and len(full.outputs) == 512
    # These are local role checks, never an invented positive whole-record baseline.
    _compare(-0.0, 0, 'VALUE')
    try:
        _compare(-0.0, 0.0, 'WORD')
    except Fault as error:
        if _invocation_rejection(error) != 'witness':
            raise
    else:
        raise AssertionError('WORD zero sign was erased.')


def check_invocation_provenance():
    if not __debug__:
        raise RuntimeError('IV66 explicit checks require assertions; remove -O.')
    modules = _support()
    generic = modules['book_iv_oracle_p13_generalization_authority']
    saved_pack = generic.struct.pack
    assert verify(dict(helper='capstoneState', value=DEFAULT_STATE | dict(q1=True)),
                  dict(error=dict(code='NONFINITE', reason='state.q1 must be an actual finite number.'))
                  )['status'] == 'verified-expected-helper-fault'
    assert verify(dict(helper='evaluateCapstone', value=DEFAULT_STATE | dict(text='\ud800'), prefix='Actual'),
                  dict(error=dict(code='INVALID_INPUT', reason='Unpaired high surrogate at UTF-16 offset 0.'),
                       trace=dict(outputs={}, steps=[])))['status'] == 'verified-expected-helper-fault'
    call = dict(id='proof', label='label', equation='equation', explanation='explanation', inputs={}, outputs={})
    assert verify(dict(helper='capstoneTrace', calls=[call, call]),
                  dict(error=dict(code='INVALID_INPUT', reason='Trace IDs must be nonempty and unique.'),
                       trace=dict(outputs={}, steps=[call])))['status'] == 'verified-expected-helper-fault'
    try:
        require(False, 'prior candidate')
    except Fault as error:
        prior = error
        assert witness_rejection(error) and not _invocation_rejection(error)
    try:
        _compare(-0.0, 0.0, 'WORD')
    except Fault as error:
        assert _invocation_rejection(error) == 'witness'
    else:
        raise AssertionError('WORD rejection disappeared.')
    for replay in (True, False):
        observed = []
        def foreign_pack(*args, **kwargs):
            if not __debug__:
                raise RuntimeError('IV66 explicit checks require assertions; remove -O.')
            generic.struct.pack = saved_pack
            try:
                if replay:
                    raise prior
                _compare(0.0, 1.0, 'foreign genuine-helper reentry')
            except Fault as error:
                observed.append(error)
                raise
        generic.struct.pack = foreign_pack
        try:
            _compare(0.0, 0.0, 'WORD')
        except Fault as error:
            assert len(observed) == 1 and observed[0] is error and not _invocation_rejection(error)
            if replay:
                assert error is prior
        else:
            raise AssertionError('Foreign dependency failure disappeared.')
        finally:
            generic.struct.pack = saved_pack
    # A genuine helper can replace a native leaf without an intervening foreign frame.
    generic.struct.pack = verify
    try:
        _compare(0.0, 0.0, 'WORD')
    except Fault as error:
        assert not _invocation_rejection(error)
    else:
        raise AssertionError('Native-to-helper reentry disappeared.')
    finally:
        generic.struct.pack = saved_pack


def check_fault_identity():
    if not __debug__:
        raise RuntimeError('IV66 explicit checks require assertions; remove -O.')
    modules = _support()
    assert modules['utf8_authority'].Fault is not modules['book_iv_oracle_p13_generalization_authority'].Fault
    assert Fault is not modules['utf8_authority'].Fault and Fault is not modules['book_iv_oracle_p13_generalization_authority'].Fault
    for marker in (MemoryError('resource'), RuntimeError('programmer'), AssertionError('harness'),
                   StageFault('NONFINITE', 'finite', 'state.biasEOS must be an actual finite number.'),
                   FactoryFault('INVALID_INPUT', 'Trace IDs must be nonempty and unique.')):
        try:
            raise marker
        except BaseException as error:
            assert error is marker and not witness_rejection(error)
            if type(error) is StageFault:
                assert not _stage_known(error)
            if type(error) is FactoryFault:
                assert not _factory_known(error)


# No reusable compiler exists until the initial, unmemorized own-source check succeeds.
_declarations(sys.modules[__name__], Path(__file__).resolve(), Path(__file__).resolve().read_bytes())
