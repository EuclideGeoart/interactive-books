"""IV66 independent scalar/codec FIRST with signed actual public bindings.

SOURCE ONLY: every check UNRUN. Ordinary queries invoke no explicit checks.
The signed two-block model is computed privately before any public observer.
NumPy is ordinary indexed storage, never a contraction or arithmetic backend.
"""
import importlib.util
import math
from pathlib import Path
import sys
from types import CodeType, FunctionType, ModuleType


_CACHE_NAMES = ("_book_iv66_capstone", "_book_iv66_generic59", "_book_iv66_codec39")
_SOURCE_CERTIFICATES = {}


def _membership(snapshot, owned):
    additions = dict(owned)
    for name, present, incumbent in snapshot:
        expected_present = present or name in additions
        expected = additions[name] if name in additions else incumbent
        if (name in sys.modules) != expected_present or (expected_present and sys.modules[name] is not expected):
            raise ImportError("IV66 cache membership changed before or during loading.")


def _source_defaults(function, path, name):
    # shortcut: literal six-file defaults; update this inventory if declarations change.
    expected = {
        ("decoder_reference.py", "_two_products"): (None, 2),
        ("decoder_reference.py", "_softmax"): (True,),
        ("decoder_reference.py", "_accumulate_rows"): (None,),
        ("decoder_reference.py", "_tensor"): ("float64",),
        ("token_reference.py", "int_array"): (0, 2147483647, "integer array", 32),
        ("token_reference.py", "utf8_encode"): ("source", None),
        ("token_reference.py", "utf8_decode"): ("utf8", None),
        ("token_reference.py", "decode_byte_ids"): ("byte", None),
        ("token_reference.py", "decode_subword_ids"): ("subword", None),
        ("token_reference.py", "decode_character_ids"): ("char", None),
        ("bpe_reference.py", "dense_data"): (True,),
    }.get((path.name, name))
    actual = function.__defaults__
    if type(actual) is not type(expected) or function.__kwdefaults__ is not None:
        raise ImportError("IV66 declaring defaults/keyword defaults differ from source.")
    if expected is not None and (len(actual) != len(expected) or any(
            type(value) is not type(literal) or
            (value.hex() != literal.hex() if type(value) is float else value != literal)
            for value, literal in zip(actual, expected))):
        raise ImportError("IV66 declaring default types/values differ from source.")


def _source_aliases(module, path):
    imports = {
        "decoder_reference.py": (("math", "math", None), ("re", "re", None),
            ("MappingProxyType", "types", "MappingProxyType"), ("np", "numpy", None)),
        "token_reference.py": (("argparse", "argparse", None), ("wraps", "functools", "wraps"),
            ("json", "json", None), ("math", "math", None), ("sys", "sys", None),
            ("MappingProxyType", "types", "MappingProxyType"), ("np", "numpy", None)),
        "bpe_reference.py": (("importlib", "importlib", None), ("Path", "pathlib", "Path"),
            ("MappingProxyType", "types", "MappingProxyType"), ("np", "numpy", None)),
        "iv39.py": (("importlib", "importlib", None), ("Path", "pathlib", "Path")),
        "capstone_reference.py": (("importlib", "importlib", None), ("math", "math", None),
            ("Path", "pathlib", "Path"), ("sys", "sys", None), ("CodeType", "types", "CodeType"),
            ("FunctionType", "types", "FunctionType"), ("ModuleType", "types", "ModuleType")),
        "iv66.py": (("importlib", "importlib", None), ("json", "json", None), ("math", "math", None),
            ("Path", "pathlib", "Path"), ("sys", "sys", None), ("CodeType", "types", "CodeType"),
            ("FunctionType", "types", "FunctionType"), ("MethodType", "types", "MethodType"),
            ("ModuleType", "types", "ModuleType")),
    }
    for alias, origin, member in imports[path.name]:
        dependency = sys.modules.get(origin)
        if type(dependency) is not ModuleType or vars(dependency).get("__name__") != origin:
            raise ImportError("IV66 external dependency origin is unavailable or foreign.")
        expected = dependency if member is None else vars(dependency).get(member)
        if expected is None or vars(module).get(alias) is not expected:
            raise ImportError("IV66 imported alias differs from its actual dependency origin.")
        if alias == "importlib" and ("importlib.util" not in sys.modules
                or vars(dependency).get("util") is not sys.modules["importlib.util"]):
            raise ImportError("IV66 importlib.util dependency origin changed.")


def _certificate(module, path):
    """Bind actual source, functions, class methods and complete local namespace.

    This is an ordinary source-identity guard, not an explicit numerical check.
    Certificates live ONLY in owned66 modules; readonly modules are not stamped.
    """
    if type(module) is not ModuleType:
        raise ImportError("IV66 requires actual source modules, including on warm reuse.")
    namespace = vars(module)
    spec = namespace.get("__spec__")
    if (type(namespace.get("__file__")) is not str or Path(module.__file__).resolve() != path
            or spec is None or type(spec.origin) is not str or Path(spec.origin).resolve() != path
            or namespace.get("__name__") != spec.name or namespace.get("__loader__") is not spec.loader):
        raise ImportError("IV66 module/file/spec source identity mismatch.")
    _source_aliases(module, path)
    if path.name == "capstone_reference.py":
        support = namespace.get("_support")
        if (type(support) is not ModuleType or support.__name__ != "_book_iv66_generic59"
                or sys.modules.get("_book_iv66_generic59") is not support):
            raise ImportError("IV66 requires the actual admitted support59 module alias.")
        _certificate(support, path.with_name("decoder_reference.py"))
        if namespace.get("NumericalFault") is not vars(support).get("NumericalFault"):
            raise ImportError("IV66 fault alias must be the actual admitted support59 class.")
    elif path.name == "bpe_reference.py":
        token = namespace.get("_token")
        _certificate(token, path.with_name("token_reference.py"))
        if namespace.get("NumericalFault") is not vars(token).get("NumericalFault"):
            raise ImportError("IV66 BPE fault alias must be the actual source token class.")
    elif path.name == "iv66.py":
        reference = namespace.get("_reference")
        if sys.modules.get("_book_iv66_capstone") is not reference:
            raise ImportError("IV66 entry reference alias changed.")
        _certificate(reference, path.with_name("capstone_reference.py"))
        if (namespace.get("NumericalFault") is not vars(reference).get("NumericalFault")
                or namespace.get("CapstoneFault") is not vars(reference).get("CapstoneFault")):
            raise ImportError("IV66 entry fault aliases changed.")
    source = path.read_bytes()
    compiled = compile(source, str(path), "exec", dont_inherit=True)
    codes = {code.co_name: code for code in compiled.co_consts if type(code) is CodeType}
    declarations, classes = [], []
    # SOURCE declarations are required even if missing or replaced by foreign code.
    for name, code in codes.items():
        if name.startswith("<"):
            continue
        item = namespace.get(name)
        if code.co_flags & 2:
            if type(item) is not FunctionType or item.__module__ != module.__name__:
                raise ImportError("IV66 required source function is missing or foreign.")
            actual = getattr(item, "__wrapped__", None) if path.name == "iv39.py" and name == "derive_iv39" else item
            if (type(actual) is not FunctionType or actual.__code__ != code
                    or actual.__globals__ is not namespace or actual.__module__ != module.__name__
                    or actual.__closure__ is not None
                    or Path(actual.__code__.co_filename).resolve() != path):
                raise ImportError("IV66 declaring function does not match its actual source.")
            for function in (item,) if actual is item else (item, actual):
                _source_defaults(function, path, name)
                declarations.append((function, function.__code__, function.__globals__, function.__defaults__,
                    function.__kwdefaults__, function.__closure__,
                    None if function.__closure__ is None else tuple(cell.cell_contents for cell in function.__closure__),
                    function.__module__, function.__name__, function.__qualname__))
        else:
            if type(item) is not type or item.__module__ != module.__name__:
                raise ImportError("IV66 required source class is missing or foreign.")
            expected_base = {
                ("decoder_reference.py", "NumericalFault"): Exception,
                ("decoder_reference.py", "_FrozenDict"): dict,
                ("decoder_reference.py", "_FrozenList"): list,
                ("decoder_reference.py", "_MechanismTrace"): object,
                ("decoder_reference.py", "_PublicTrace"): object,
                ("token_reference.py", "NumericalFault"): ValueError,
                ("token_reference.py", "TokenTrace"): object,
                ("capstone_reference.py", "CapstoneFault"): namespace.get("NumericalFault"),
                ("iv66.py", "_JsonInputError"): ValueError,
            }.get((path.name, name))
            if expected_base is None or len(item.__bases__) != 1 or item.__bases__[0] is not expected_base:
                raise ImportError("IV66 required class bases differ from their literal source.")
            methods = {child.co_name: child for child in code.co_consts
                       if type(child) is CodeType and not child.co_name.startswith("<")}
            for key, expected in methods.items():
                method = vars(item).get(key)
                if (type(method) is not FunctionType or method.__code__ != expected
                        or method.__globals__ is not namespace or method.__module__ != module.__name__):
                    raise ImportError("IV66 required class method is missing or foreign.")
                if expected.co_freevars == ("__class__",):
                    closure = method.__closure__
                    try:
                        declaring_class = closure[0].cell_contents if closure is not None and len(closure) == 1 else None
                    except ValueError as error:
                        raise ImportError("IV66 declaring class cell is empty.") from error
                    if declaring_class is not item:
                        raise ImportError("IV66 method class cell differs from its declaring class.")
                elif expected.co_freevars or method.__closure__ is not None:
                    raise ImportError("IV66 required method has a foreign closure.")
                _source_defaults(method, path, expected.co_name)
                declarations.append((method, method.__code__, method.__globals__, method.__defaults__,
                    method.__kwdefaults__, method.__closure__,
                    None if method.__closure__ is None else tuple(cell.cell_contents for cell in method.__closure__),
                    method.__module__, method.__name__, method.__qualname__))
            if name in ("_FrozenDict", "_FrozenList"):
                aliases = (("__setitem__", "__delitem__", "clear", "pop", "popitem", "setdefault", "update", "__ior__")
                           if name == "_FrozenDict" else
                           ("__setitem__", "__delitem__", "append", "clear", "extend", "insert", "pop", "remove", "reverse", "sort", "__iadd__", "__imul__"))
                if any(vars(item).get(key) is not vars(item).get("_readonly") for key in aliases):
                    raise ImportError("IV66 frozen-container method aliases changed.")
            classes.append((item, item.__bases__, tuple(vars(item).items())))
    return (module, path, source, tuple(namespace.items()), tuple(declarations), spec, tuple(classes))


def _identity(certificate):
    module, path, source, namespace, declarations, spec, classes = certificate
    if (type(module) is not ModuleType or path.read_bytes() != source
            or type(vars(module).get("__file__")) is not str or Path(module.__file__).resolve() != path
            or module.__spec__ is not spec or spec is None or type(spec.origin) is not str
            or Path(spec.origin).resolve() != path or module.__loader__ is not spec.loader
            or module.__name__ != spec.name or tuple(vars(module)) != tuple(key for key, _ in namespace)
            or any(vars(module)[key] is not value for key, value in namespace)):
        raise ImportError("IV66 saved module/source/namespace identity changed.")
    _source_aliases(module, path)
    for cls, bases, attributes in classes:
        if (cls.__bases__ != bases or set(vars(cls)) != {key for key, _ in attributes}
                or any(vars(cls)[key] is not value for key, value in attributes)):
            raise ImportError("IV66 saved class/method identity changed.")
    for function, code, namespace, defaults, kwdefaults, closure, cells, module_name, name, qualname in declarations:
        if (function.__code__ is not code or function.__globals__ is not namespace
                or function.__module__ != module_name or function.__name__ != name or function.__qualname__ != qualname
                or function.__defaults__ is not defaults or function.__kwdefaults__ is not kwdefaults
                or function.__closure__ is not closure
                or (closure is not None and any(cell.cell_contents is not value for cell, value in zip(closure, cells)))):
            raise ImportError("IV66 saved declaring function/code identity changed.")
    return module


def _load_source(name, path, transaction):
    snapshot = tuple((key, key in sys.modules, sys.modules.get(key)) for key in _CACHE_NAMES)
    if name in sys.modules:
        incumbent = sys.modules[name]
        certificate = _SOURCE_CERTIFICATES.get(incumbent) if type(incumbent) is ModuleType else None
        if certificate is None:
            certificate = _certificate(incumbent, path)
            _SOURCE_CERTIFICATES[incumbent] = certificate
        _membership(snapshot, [])
        return _identity(certificate)
    spec = importlib.util.spec_from_file_location(name, str(path))
    _membership(snapshot, [])
    if (spec is None or spec.loader is None or spec.name != name or type(spec.origin) is not str
            or Path(spec.origin).resolve() != path):
        raise ImportError("IV66 adjacent source specification is unavailable.")
    staged = importlib.util.module_from_spec(spec)
    _membership(snapshot, [])
    if (type(staged) is not ModuleType or staged.__spec__ is not spec or staged.__name__ != name
            or type(vars(staged).get("__file__")) is not str or Path(staged.__file__).resolve() != path):
        raise ImportError("IV66 created source identity mismatch.")
    sys.modules[name] = staged
    transaction.append((name, staged))
    try:
        spec.loader.exec_module(staged)
        _membership(snapshot, [(name, staged)])
        certificate = _certificate(staged, path)
        _SOURCE_CERTIFICATES[staged] = certificate
        return _identity(certificate)
    except BaseException:
        if name in sys.modules and sys.modules[name] is staged:
            del sys.modules[name]
        raise


def _load_dependencies():
    transaction = globals().get("_IV66_TRANSACTION")
    transaction = [] if transaction is None else transaction
    start = len(transaction)
    try:
        root = Path(__file__).resolve().parent
        before = tuple((key, key in sys.modules, sys.modules.get(key)) for key in _CACHE_NAMES)
        # Reject ALL known-bad incumbents BEFORE any dependency spec/create/execute.
        for name, path in (("_book_iv66_generic59", root / "decoder_reference.py"),
                           ("_book_iv66_codec39", root.parent / "p09" / "iv39.py")):
            if name in sys.modules:
                incumbent = sys.modules[name]
                certificate = _SOURCE_CERTIFICATES.get(incumbent) if type(incumbent) is ModuleType else None
                if certificate is None:
                    certificate = _certificate(incumbent, path)
                    _SOURCE_CERTIFICATES[incumbent] = certificate
                _identity(certificate)
                if name == "_book_iv66_codec39":
                    bpe, token = incumbent._bpe, incumbent._bpe._token
                    for child, child_path in ((bpe, root.parent / "p09" / "bpe_reference.py"),
                                              (token, root.parent / "p09" / "token_reference.py")):
                        child_certificate = _SOURCE_CERTIFICATES.get(child)
                        if child_certificate is None:
                            child_certificate = _certificate(child, child_path)
                            _SOURCE_CERTIFICATES[child] = child_certificate
                        _identity(child_certificate)
                    _codec_identity(incumbent, bpe, token)
        _membership(before, [])
        support = _load_source("_book_iv66_generic59", root / "decoder_reference.py", transaction)
        codec = _load_source("_book_iv66_codec39", root.parent / "p09" / "iv39.py", transaction)
        # Old39 deliberately creates these two REAL child modules without caching them.
        bpe, token = codec._bpe, codec._bpe._token
        for module, path in ((bpe, root.parent / "p09" / "bpe_reference.py"),
                             (token, root.parent / "p09" / "token_reference.py")):
            certificate = _SOURCE_CERTIFICATES.get(module)
            if certificate is None:
                certificate = _certificate(module, path)
                _SOURCE_CERTIFICATES[module] = certificate
            _identity(certificate)
        _codec_identity(codec, bpe, token)
        return support, codec, bpe, token
    except BaseException:
        for name, module in reversed(transaction[start:]):
            if name in sys.modules and sys.modules[name] is module:
                del sys.modules[name]
        raise


def _codec_identity(codec, bpe, token):
    wrapped = codec.derive_iv39
    actual = getattr(wrapped, "__wrapped__", None)
    wrapper_codes = tuple(code for code in token.guarded.__code__.co_consts if type(code) is CodeType)
    if (codec._bpe is not bpe or bpe._token is not token or bpe.NumericalFault is not token.NumericalFault
            or type(wrapped) is not FunctionType or type(actual) is not FunctionType
            or actual.__globals__ is not vars(codec) or wrapped.__globals__ is not vars(token)
            or actual.__module__ != codec.__name__ or wrapped.__module__ != codec.__name__
            or wrapped.__code__ not in wrapper_codes or wrapped.__closure__ is None
            or len(wrapped.__closure__) != 1 or wrapped.__closure__[0].cell_contents is not actual):
        raise ImportError("IV66 requires genuine wraps-preserved readonly39 calculation identity.")


_support, _codec, _bpe, _token = _load_dependencies()
NumericalFault = _support.NumericalFault
_freeze = _support._freeze
capstone_trace = _support.decoder_trace
DEFAULT_IV66 = _freeze(dict(text="ab", merges=1, outputs=2, positionScale=.5,
    q1=1., k1=1., v1=1., o1=.5, f1=.5, q2=1., k2=1., v2=1., o2=.25, f2=.25,
    biasA=0., biasB=0., biasAB=0., biasABAB=0., biasEOS=0.))
_FIELDS = tuple(DEFAULT_IV66)
_IDS = (97, 98, 256, 257, 512)
_EMBEDDING = ((1., 0.), (0., 1.), (1., 1.), (-1., 1.), (0., 0.))
_READOUT = (1., 0., 1., -1., 0., 0., 1., 1., 1., 0.)
_BIASES = ("biasA", "biasB", "biasAB", "biasABAB", "biasEOS")


class CapstoneFault(NumericalFault):
    """Only locally modeled raw/preparation faults become public unavailable."""
    def __init__(self, code, reason):
        super().__init__(code, reason)


def _dependencies_identity():
    for certificate in _SOURCE_CERTIFICATES.values():
        _identity(certificate)
    if ("_book_iv66_generic59" not in sys.modules or sys.modules["_book_iv66_generic59"] is not _support
            or "_book_iv66_codec39" not in sys.modules or sys.modules["_book_iv66_codec39"] is not _codec):
        raise ImportError("IV66 dependency cache identity changed.")
    _codec_identity(_codec, _bpe, _token)


def capstone_state(value):
    """Raw19 only; exact same-support frozen dict, ALL finite before domains."""
    if type(value) not in (dict, _support._FrozenDict):
        raise CapstoneFault("INVALID_INPUT", "state must be a plain object.")
    keys = tuple(value)
    if (len(keys) != len(_FIELDS) or any(type(key) is not str for key in keys)
            or set(keys) != set(_FIELDS)):
        raise CapstoneFault("INVALID_INPUT", "state must have exactly " + ", ".join(_FIELDS) + " as own fields.")
    captured = {key: value[key] for key in _FIELDS}
    if type(captured["text"]) is not str:
        raise CapstoneFault("INVALID_INPUT", "text must be an actual string, without coercion.")
    for key in _FIELDS[1:]:
        item = captured[key]
        if (type(item) not in (int, float)
                or not -1.7976931348623157e308 <= item <= 1.7976931348623157e308):
            raise CapstoneFault("NONFINITE", "state." + key + " must be an actual finite number.")
    for key in _FIELDS[1:]:
        item = captured[key]
        if key in ("merges", "outputs"):
            lower, upper = (0, 2) if key == "merges" else (1, 2)
            if not lower <= item <= upper or (type(item) is float and not item.is_integer()):
                raise CapstoneFault("INVALID_INPUT", f"{key} must be an integer from {lower} to {upper}.")
        else:
            lower, upper = (0, 1) if key == "positionScale" else (-2, 2) if key.startswith("bias") else (-1, 1)
            if not lower <= item <= upper:
                raise CapstoneFault("INVALID_INPUT", f"{key} must be between {lower} and {upper}.")
    if _token.utf16_length(captured["text"]) > 2:
        raise CapstoneFault("UNSUPPORTED_SIZE", "text must contain at most 2 UTF-16 units before strict UTF-8 encoding.")
    return _freeze({key: captured[key] if key == "text" else int(captured[key]) if key in ("merges", "outputs")
                    else float(captured[key]) for key in _FIELDS})


_CODEC_FAULTS = frozenset(
    ("tokenize", "INVALID_INPUT", f"Unpaired {kind} surrogate at UTF-16 offset {offset}.")
    for kind in ("high", "low") for offset in (0, 1))

def _codec_call(stage, function, *args):
    try:
        return function(*args)
    except _token.NumericalFault as error:
        # Exact old fault only. Subtypes and unknown/resource failures retain identity.
        if (type(error) is not _token.NumericalFault or type(vars(error).get("code")) is not str
                or vars(error)["code"] != "INVALID_INPUT"
                or type(error.args) is not tuple or len(error.args) != 1 or type(error.args[0]) is not str
                or (stage, error.code, error.args[0]) not in _CODEC_FAULTS):
            raise
        raise CapstoneFault(error.code, error.args[0]) from error


def _prepare(value, prefix):
    state = capstone_state(value)
    # Match JS UTF-16 pairs while retaining lone surrogates for the strict codec fault.
    text = state["text"].encode("utf-16-le", errors="surrogatepass").decode("utf-16-le", errors="surrogatepass")
    tokenizer = _codec_call("tokenize", _codec.derive_iv39.__wrapped__, dict(corpus="abab", text=text, merges=state["merges"], eos=0))
    records = {record["id"]: record for record in tokenizer["tensors"]}

    def values(identifier):
        if identifier not in records:
            raise RuntimeError(f"IV39 did not retain required tensor {identifier}.")
        return list(records[identifier]["values"])

    source = [] if tokenizer["outputs"]["byteCount"] == 0 else values("SourceBytes")
    if len(source) > 2:
        raise CapstoneFault("UNSUPPORTED_SIZE", "The actual prompt UTF-8 encoding exceeds 2 bytes.")
    if any(byte not in (97, 98) for byte in source):
        raise CapstoneFault("UNAVAILABLE", "This hand-set capstone supports only actual a/b UTF-8 bytes.")
    if not source:
        raise CapstoneFault("UNAVAILABLE", "A nonempty prompt is required for the first observed row.")
    ids = values("TargetIDs")
    active = [True, True, state["merges"] >= 1, state["merges"] == 2, True]
    if not 1 <= len(ids) <= 2:
        raise CapstoneFault("UNSUPPORTED_SIZE", "The actual prompt must have 1 or 2 BPE token IDs.")
    if any(identifier == 512 or identifier not in _IDS or not active[_IDS.index(identifier)] for identifier in ids):
        raise CapstoneFault("UNAVAILABLE", "Every observed BPE ID must be active and have a disclosed embedding row.")
    rules = []
    if state["merges"]:
        for rank, identifier in enumerate(values("RuleIDs")):
            rules.append(dict(id=identifier, left=values("RuleLeft")[rank],
                right=values("RuleRight")[rank], bytes=values(f"Rule{identifier}Bytes")))
    if (type(prefix) is not str or not prefix or prefix[0] not in "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz"
            or any(char not in "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_" for char in prefix)):
        raise CapstoneFault("INVALID_INPUT", "prefix must start with an ASCII letter and contain only ASCII letters, digits or underscores.")
    return dict(state=state, tokenizer=tokenizer, sourceBytes=source, promptIDs=ids, rules=rules, active=active)


def _storage_handoff(values):
    stored = _support._storage(values, len(values) // 2, 2)
    consumed = [float(stored[0, t, d]) for t in range(len(values) // 2) for d in range(2)]
    return dict(input=list(values), storage=stored, consumed=consumed)


def _forward(state, ids, active, prefix):
    embedding, positions, features, coordinates = [], [], [], []
    for t, identifier in enumerate(ids):
        row = _IDS.index(identifier)
        for d in range(2):
            looked_up = _EMBEDDING[row][d]
            position = 0.0 if d == 0 else _support._finite(float(t) * state["positionScale"], "absolute position product")
            value = _support._finite(looked_up + position, "embedding plus position")
            embedding.append(looked_up)
            positions.append(position)
            features.append(value)
            coordinates.append(dict(t=t, d=d, id=identifier, row=row, embedding=looked_up,
                position=position, positionScale=state["positionScale"], value=value))
    before1 = _storage_handoff(features)
    block1_trace = capstone_trace()
    block1 = _support.decoder_block(before1["consumed"], {key: state[key + "1"] for key in ("q", "k", "v", "o", "f")}, block1_trace, prefix + "_block1")
    before2 = _storage_handoff(block1["output"]["values"])
    block2_trace = capstone_trace()
    block2 = _support.decoder_block(before2["consumed"], {key: state[key + "2"] for key in ("q", "k", "v", "o", "f")}, block2_trace, prefix + "_block2")
    capture = _support._MechanismTrace()
    bias = [state[key] for key in _BIASES]
    # All positions/all five columns FIRST, including inactive columns and zeros.
    logits = _support._two_products(block2["output"]["values"], list(_READOUT), capture, prefix + "_readout", bias, 5)
    distributions, probabilities = [], []
    for t in range(len(ids)):
        row = logits[5*t:5*t+5]
        distribution = _support._softmax(row, active, capture, f"{prefix}_class_row_{t}", positive_zero=True)
        probabilities.extend(distribution)
        distributions.append(dict(logits=list(row), probabilities=list(distribution)))
    row, distribution = logits[-5:], probabilities[-5:]
    best, candidates = None, []
    for index, identifier in enumerate(_IDS):
        before = best
        take = bool(active[index] and (best is None or row[index] > row[best]))
        if take:
            best = index
        candidates.append(dict(index=index, id=identifier, active=active[index], logit=row[index],
            probability=distribution[index], before=-1 if before is None else before, take=int(take), after=best))
    selected = dict(index=best, id=_IDS[best], logit=row[best], probability=distribution[best])
    head_ids = {f"{prefix}_class_row_{t}_exp_{c}": f"{prefix}_head_exp_{t}_{c}"
                for t in range(len(ids)) for c in range(5) if active[c]}
    natives = [*block1["natives"], *block2["natives"],
        *[dict(id=head_ids[leaf["id"]], kind=leaf["kind"], input=leaf["input"], output=leaf["output"]) for leaf in capture.native]]
    return dict(ids=list(ids), embedding=embedding, positions=positions, features=features,
        coordinates=coordinates, beforeBlock1=before1, block1=block1, block1Steps=list(block1_trace.steps),
        beforeBlock2=before2, block2=block2, block2Steps=list(block2_trace.steps),
        U=list(_READOUT), bias=bias, logits=logits, probabilities=probabilities, distributions=distributions,
        captures=list(capture.steps), candidates=candidates, selected=selected, natives=natives)


def _first(value, prefix):
    """Independent complete private capture, before public metadata projection."""
    prepared = _prepare(value, prefix)
    state, logical = prepared["state"], list(prepared["promptIDs"])
    forwards, transitions, natives = [], [], []
    for decision in range(state["outputs"]):
        forward = _forward(state, logical, prepared["active"], f"{prefix}_forward{decision}")
        forwards.append(forward)
        natives.extend(forward["natives"])
        before = list(logical)
        identifier = forward["selected"]["id"]
        logical.append(identifier)
        stop = "EOS" if identifier == 512 else "budget" if decision + 1 == state["outputs"] else "continue-full-recompute"
        transitions.append(dict(decision=decision, beforeIDs=before, afterIDs=list(logical), selected=dict(forward["selected"]),
            beforeCount=len(before), afterCount=len(logical), disposition=stop))
        if stop != "continue-full-recompute":
            break
    decode_trace = _token.TokenTrace()
    decoded = _bpe.decode_bpe_ids(logical, prepared["rules"], int(logical[-1] == 512), prefix + "_decode", decode_trace)
    return dict(prepared=prepared, state=state, forwards=forwards, transitions=transitions,
        logicalIDs=logical, natives=natives, decodeSteps=list(decode_trace.steps),
        decodedBytes=decoded["bytes"].tolist(), decoded=decoded["decoded"])


def _project(saved, trace, prefix):
    """Copy only saved scalar/codec evidence; finish snapshots before callbacks."""
    prepared, state = saved["prepared"], saved["state"]
    tokenizer, ids, allowed = prepared["tokenizer"], prepared["promptIDs"], prepared["active"]
    work, tensors, texts = capstone_trace(), [], {}
    active_indices = [c for c in range(5) if allowed[c]]
    A = len(active_indices)
    raw = {key: state[key] for key in _FIELDS[1:]}
    bias = [state[key] for key in _BIASES]
    work.add(prefix + "_setup", "Capture the bounded text-to-output computation", "one actual BPE preparation; each decision=lookup+position+block1+block2+all-position head; final real ID decode",
        "The hand-set, untrained model uses full uncached recomputation. Two blocks are not two generated tokens. No hidden service, learned answer table or compatible KV cache is present.",
        dict(utf16Units=_token.utf16_length(state["text"]), merges=state["merges"], outputs=state["outputs"]),
        dict(rawInputCount=19, numericInputCount=18, promptTokens=len(ids), activeClasses=A, requestedOutputs=state["outputs"]))
    work.add(prefix + "_raw", "Retain all eighteen captured numeric controls", "rawNumeric=raw19 without text",
        "The two counts are VALUE; every other numeric field is a binary64 WORD, including admitted signed zero. Original text is retained separately without normalization.", raw, raw)
    vocab = {}
    for c, identifier in enumerate(_IDS):
        vocab[f"id{c}"], vocab[f"allowed{c}"] = identifier, int(allowed[c])
    embedding_table = [word for row in _EMBEDDING for word in row]
    vocab.update({f"e{i}": word for i, word in enumerate(embedding_table)})
    vocab.update({f"u{i}": word for i, word in enumerate(_READOUT)})
    vocab.update({f"bias{c}": word for c, word in enumerate(bias)})
    work.add(prefix + "_vocabulary", "Declare ascending public classes and hand-set tables", "IDs=[97,98,256,257,512]; E[Vocab,D]; U[D,Vocab]; active97,98,512 plus learned merge IDs",
        "Public token IDs are distinct from compact class rows. Every class logit is computed, but inactive merge classes are neither exponentiated nor eligible for greedy selection.", vocab,
        dict(vocabularySize=5, featureWidth=2, hiddenWidth=3, blockCount=2, activeCount=A))
    tensors.extend([
        _support._tensor(prefix + "_Raw", [18], ["RawNumericField"], list(raw.values()), "Raw order excluding text; merges/outputs cells VALUE, remaining sixteen cells WORD including -0."),
        _support._tensor(prefix + "_VocabularyIds", [5], ["Vocab"], _IDS, "Ascending public IDs and exact greedy tie order: 97,98,256,257,512.", "int32"),
        _support._tensor(prefix + "_ActiveMask", [5], ["Vocab"], allowed, "True means active; merge IDs require their actual learned rank.", "bool"),
        _support._tensor(prefix + "_ActiveIndices", [A], ["ActiveClass"], active_indices, "Compact class indices of active public IDs, in full class order; maps sparse shifted-argument columns.", "int32"),
        _support._tensor(prefix + "_E", [5, 2], ["Vocab", "D"], embedding_table, "Hand-set embedding rows [1,0],[0,1],[1,1],[-1,1],[+0,+0]."),
        _support._tensor(prefix + "_U", [2, 5], ["D", "Vocab"], _READOUT, "Hand-set feature-last readout rows [1,0,1,-1,0] and [0,1,1,1,0]."),
        _support._tensor(prefix + "_Bias", [5], ["Vocab"], bias, "Captured biasA,biasB,biasAB,biasABAB,biasEOS words; inactive columns retain their real biases."),
    ])
    for frame in tokenizer["steps"]:
        work.add(prefix + "_tokenizer_" + frame["id"], frame["label"], frame["equation"], frame["explanation"], frame["inputs"], frame["outputs"])
    work.add(prefix + "_tokenizer_outputs", "Copy the whole actual tokenizer output record", "copy every actual IV39 primary summary and frame-output alias",
        "This is a copy of the one saved tokenizer result, including all byte/BPE/roundtrip evidence. No encoder, training pass or decoder is replayed for this projection.", {}, tokenizer["outputs"])
    tensors.extend(dict(record, id=prefix + "_tokenizer_" + record["id"]) for record in tokenizer["tensors"])
    texts.update({prefix + "_tokenizer_" + key: entry for key, entry in tokenizer["texts"].items()})
    selected_ids, dispositions = [], []
    for decision, forward in enumerate(saved["forwards"]):
        f, T = f"{prefix}_forward{decision}", len(forward["ids"])
        for coordinate in forward["coordinates"]:
            t, d = coordinate["t"], coordinate["d"]
            work.add(f"{f}_feature_{t}_{d}", f"Position {t}, feature {d}: actual lookup and position", "position=d=0?+0:t*positionScale; feature=embedding+position",
                "Look up the actual observed public ID, multiply its absolute position by the captured scale for feature one, then add each position coordinate once before block1. A generated terminal tail has no feature row.",
                dict(t=t, d=d, tokenId=coordinate["id"], row=coordinate["row"], embedding=coordinate["embedding"], positionScale=coordinate["positionScale"]),
                dict(position=coordinate["position"], feature=coordinate["value"]))
        for key in ("block1Steps", "block2Steps"):
            for frame in forward[key]:
                work.add(frame["id"], frame["label"], frame["equation"], frame["explanation"], frame["inputs"], frame["outputs"])
        tensors.extend([
            _support._tensor(f + "_ObservedIds", [T], ["T"], forward["ids"], "Actual complete prefix forwarded at this decision; no EOS or final pending tail is forwarded.", "int32"),
            _support._tensor(f + "_Positions", [1, T, 2], ["B", "T", "D"], forward["positions"], "Actual absolute P_t=[+0,t*positionScale] words before the first block only."),
            _support._tensor(f + "_Embeddings", [1, T, 2], ["B", "T", "D"], forward["embedding"], "Actual indexed embedding word copies in observed-position order."),
            _support._tensor(f + "_Features", [1, T, 2], ["B", "T", "D"], forward["features"], "Actual coordinate-wise E+P words, passed unchanged to block1."),
            *forward["block1"]["tensors"], *forward["block2"]["tensors"],
        ])
        for block in ("block1", "block2"):
            texts.update({f + "_" + block + "_" + key: entry for key, entry in forward[block]["texts"].items()})
        captures = {identifier: (before, after) for identifier, before, after in forward["captures"]}
        readout = []
        for t in range(T):
            for c in range(5):
                before, after = captures[f"{f}_readout_{t}_{c}"]
                work.add(f"{f}_readout_{t}_{c}", f"Readout at position {t}, class {c}", "product0=x0*u0; product1=x1*u1; sum=product0+product1; logit=sum+bias",
                    "Compute every class at every observed position, including zero products and inactive merge columns. Bias is added last; there is no reassociation or fused contraction.",
                    dict(t=t, c=c, tokenId=_IDS[c], x0=before["x0"], x1=before["x1"], u0=before["w0"], u1=before["w1"], bias=before["bias"]),
                    dict(product0=after["product0"], product1=after["product1"], sum=after["sum"], logit=after["value"]))
                readout.extend((after["product0"], after["product1"], after["sum"], after["value"]))
        maxima, shifted, terms, partials, denominators = [], [], [], [], []
        for t in range(T):
            before, after = captures[f"{f}_class_row_{t}"]
            inputs = dict(t=t)
            inputs.update({f"logit{c}": before[f"logit{c}"] for c in range(5)})
            inputs.update({f"allowed{c}": before[f"allowed{c}"] for c in range(5)})
            outputs = dict(max=after["max"])
            outputs.update({f"shifted{c}": after[f"shifted{c}"] for c in active_indices})
            outputs.update({f"term{c}": after[f"term{c}"] for c in range(5)})
            outputs.update({f"partial{c}": after[f"running{c}"] for c in range(5)})
            outputs["denominator"] = after["denominator"]
            outputs.update({f"p{c}": after[f"p{c}"] for c in range(5)})
            work.add(f"{f}_softmax_{t}", f"Active-class softmax at observed position {t}", "max=Math.max(allowed logits); term=allowed?exp(logit-max):+0; denominator=ordered +0 fold over all five terms; p=term/denominator",
                "The unchanged stableSoftmax supplies the actual terms, denominator and five divisions. Shifted arguments and denominator partials repeat the same immutable-operand operations for functional evidence, as in IV59 attention. Inactive classes have no shifted field or native occurrence; their terms and probabilities are policy +0.", inputs, outputs)
            maxima.append(after["max"])
            shifted.extend(after[f"shifted{c}"] for c in active_indices)
            terms.extend(after[f"term{c}"] for c in range(5))
            partials.extend(after[f"running{c}"] for c in range(5))
            denominators.append(after["denominator"])
        tensors.extend([
            _support._tensor(f + "_Readout", [1, T, 5, 4], ["B", "T", "Vocab", "ReadoutField"], readout, "Actual product0,product1,sum,logit at every position and all five classes."),
            _support._tensor(f + "_Logits", [1, T, 5], ["B", "T", "Vocab"], forward["logits"], "All actual logits, including inactive merge columns; only active last-row logits select."),
            _support._tensor(f + "_ClassMaxima", [1, T], ["B", "T"], maxima, "Actual Math.max over allowed logits; mixed signed zeros prefer +0."),
            _support._tensor(f + "_ClassShifted", [1, T, A], ["B", "T", "ActiveClass"], shifted, "Only executed allowed-class exp arguments, in position/ActiveIndices order; no fabricated inactive argument."),
            _support._tensor(f + "_ClassTerms", [1, T, 5], ["B", "T", "Vocab"], terms, "Actual allowed exp outputs and literal inactive +0 policy terms."),
            _support._tensor(f + "_ClassPartials", [1, T, 5], ["B", "T", "Vocab"], partials, "Functional reconstruction of identical ordered +0 term folds, including inactive zero terms; no native recomputation."),
            _support._tensor(f + "_ClassDenominators", [1, T], ["B", "T"], denominators, "Actual final ordered denominator supplied by stableSoftmax."),
            _support._tensor(f + "_Probabilities", [1, T, 5], ["B", "T", "Vocab"], forward["probabilities"], "Actual five term/denominator divisions, including inactive exact zero probabilities."),
        ])
        selected = forward["selected"]
        candidates = dict(position=T - 1)
        for candidate in forward["candidates"]:
            c = candidate["index"]
            candidates[f"logit{c}"], candidates[f"allowed{c}"], candidates[f"p{c}"] = candidate["logit"], int(candidate["active"]), candidate["probability"]
        selection = dict(index=selected["index"], tokenId=selected["id"], logit=selected["logit"], probability=selected["probability"])
        work.add(f + "_select", "Choose the actual last-row active logit maximum", "strict greater scan over ascending active public IDs; retain first on exact tie",
            "Rounded probabilities never choose the token. Inactive logits remain visible candidates with allowed=0. The chosen probability is copied from the saved actual distribution.", candidates, selection)
        transition = saved["transitions"][decision]
        selected_ids.append(selected["id"])
        eos, budget = int(transition["disposition"] == "EOS"), int(transition["disposition"] == "budget")
        before = dict(beforeCount=transition["beforeCount"], selectedId=selected["id"], requestedOutputs=state["outputs"])
        before.update({f"id{i}": identifier for i, identifier in enumerate(transition["beforeIDs"])})
        after = dict(afterCount=transition["afterCount"], decisions=len(selected_ids), eos=eos, budget=budget, continueForward=int(transition["disposition"] == "continue-full-recompute"))
        after.update({f"id{i}": identifier for i, identifier in enumerate(transition["afterIDs"])})
        disposition = ("EOS: stop before forwarding the selected control ID; it emits no bytes." if eos else
            "Budget: stop before forwarding the final pending selected ID." if budget else
            "Continue: append this actual ID without retokenization, then recompute the full observed prefix uncached.")
        dispositions.append(disposition)
        work.add(f + "_disposition", "Append the actual selected ID and decide whether another forward exists", "logicalAfter=observedBefore+[selectedId]; stop=EOS before budget; continue only when neither", disposition, before, after)
        tensors.extend([
            _support._tensor(f + "_Selection", [4], ["SelectionField"], list(selection.values()), "Actual selected class index and public ID are VALUE; selected logit and probability are unchanged WORD copies."),
            _support._tensor(f + "_AfterIds", [len(transition["afterIDs"])], ["LogicalToken"], transition["afterIDs"], "Actual complete logical IDs after this decision, including its unforwarded tail; EOS can occur only at the final tail.", "int32"),
        ])
    for frame in saved["decodeSteps"]:
        work.add(frame["id"], frame["label"], frame["equation"], frame["explanation"], frame["inputs"], frame["outputs"])
    logical, natives = saved["logicalIDs"], saved["natives"]
    tensors.extend([
        _support._tensor(prefix + "_LogicalIds", [len(logical)], ["LogicalToken"], logical, "Actual prompt plus actual selected IDs, passed once to final real BPE decoding.", "int32"),
        _support._tensor(prefix + "_SelectedIds", [len(selected_ids)], ["Decision"], selected_ids, "Actual selected public IDs in generation order, including tail EOS if selected.", "int32"),
        _support._tensor(prefix + "_DecodedBytes", [len(saved["decodedBytes"])], ["Bytes"], saved["decodedBytes"], "Actual concatenated BPE ID expansions passed to strict UTF-8 decoding, not copied from original text.", "int32"),
    ])
    native_tensor_ids = []
    for chunk, offset in enumerate(range(0, len(natives), 64)):
        leaves = natives[offset:offset + 64]
        argument_id, kind_id = f"{prefix}_NativeArguments{chunk}", f"{prefix}_NativeKinds{chunk}"
        native_tensor_ids.extend((argument_id, kind_id))
        tensors.extend([
            _support._tensor(argument_id, [len(leaves), 2], ["Native", "NativeField"], [word for leaf in leaves for word in (leaf["input"], leaf["output"])], "Contiguous global native input/output WORD copies, chunks of at most64 in nativeIds order; no native evaluation while serializing."),
            _support._tensor(kind_id, [len(leaves)], ["Native"], [0 if leaf["kind"] == "sqrt" else 1 for leaf in leaves], "Aligned VALUE native kind codes: sqrt=0, exp=1; global occurrence offset is64 times the chunk index.", "int32"),
        ])
    summary = dict(promptTokens=len(ids), decisions=len(selected_ids), forwardPasses=len(saved["forwards"]), observedTokens=T,
        logicalTokens=len(logical), decodedBytes=len(saved["decodedBytes"]), decodedUnits=_token.utf16_length(saved["decoded"]),
        eos=eos, budgetReached=budget, lastTokenId=selected["id"], lastClassIndex=selected["index"], lastLogit=selected["logit"], lastProbability=selected["probability"],
        activeClasses=A, blockCount=2, featureWidth=2, hiddenWidth=3,
        sqrtCalls=sum(leaf["kind"] == "sqrt" for leaf in natives), expCalls=sum(leaf["kind"] == "exp" for leaf in natives), nativeElementaryCalls=len(natives), frames=len(work.steps) + 1, tensorCount=len(tensors))
    work.add(prefix + "_finish", "Retain the actual decoded output and complete source counts", "copy last selection, stop disposition, actual decoded byte/unit counts and saved evidence sizes",
        "The final selected tail is decoded but never forwarded. These are source-graph counts, not measured timing, quality or hardware instruction counts. Every copied frame is retained; nothing is truncated to fit the512 limit.",
        dict(index=selected["index"], tokenId=selected["id"], logit=selected["logit"], probability=selected["probability"], decodedBytes=summary["decodedBytes"], decodedUnits=summary["decodedUnits"]), summary)
    texts.update(dict(
        input=state["text"], decoded=saved["decoded"], corpus="abab", stopReason="EOS" if eos else "budget", dispositions=dispositions,
        rawFields=list(_FIELDS), rawNumericFields=list(_FIELDS[1:]), vocabularyLabels=["a", "b", "ab", "abab", "EOS"],
        gainFields=["q", "k", "v", "o", "f"], readoutFields=["product0", "product1", "sum", "logit"], selectionFields=["index", "tokenId", "logit", "probability"],
        nativeIds=[leaf["id"] for leaf in natives], nativeKinds=[leaf["kind"] for leaf in natives], nativeFields=["input", "output"], nativeTensorIds=native_tensor_ids,
        summaryFields=list(summary),
        inputPolicy="Exact raw19 own-data plain/null-prototype record. Acquire all descriptors, inspect all, text type, all18 finite numbers, raw-order domains, outer UTF16<=2; one actual strict evaluateIV39 BPE/codec record; actual bytes<=2 before a/b alphabet, nonempty and active1..2 observed IDs; ASCII prefix last. Counts normalize -0 to +0; remaining16 numeric words preserve -0. No trimming, normalization, coercion, partial defaults or truncation.",
        architecturePolicy="Hand-set untrained E5/U5 in ascending public-ID order. Each actual forward gathers all observed IDs, adds absolute position once, then calls unchanged IV59 decoderBlock twice. Block2 consumes real block1 output words. D2,H1,Dk2,Dv2,M3,epsilon1/4. Compute all five logits and active-class distributions at every observed position.",
        headPolicy="Two separate products, direct sum and bias last for each class. Unchanged stableSoftmax uses Math.max over allowed classes, allowed-only shifted exp, literal +0 inactive terms, an ordered +0 fold over all five terms and five divisions. ClassShifted contains only active occurrences. Last-row greedy compares actual logits with strict greater over ascending active IDs, so lowest active public ID wins exact ties.",
        generationPolicy="One or two decisions unless EOS stops sooner. Append actual public ID without retokenization. Recompute full prefix only for a remaining decision. EOS wins stop precedence and is never forwarded; the final budget tail is never forwarded. Final decodeBPEIDs expands the actual complete logical stream once and strictly reconstructs its bytes. No cached engine or generated-string lookup exists.",
        nativePolicy="Forward order: complete block1 ledger, complete block2 ledger, head exp in position/active-class order. Native IDs/kinds/arguments/results and all block duplicates are retained. Shifted arguments and softmax partials are same-immutable-operand functional reconstructions, never physical instruction attestation. Serialization performs no sqrt/exp. Global native tensors use contiguous chunks<=64 to retain up to67 occurrences without violating platform dimensions.",
        nativeAdmissionPolicy="Future independent authority must bind each occurrence ID/kind/input WORD before admitting its own positive finite sqrt or exp output within four ordered binary64 words of isolated RN-even reference; sqrt input[1/4,4096], exp input[-256,0], exp(+0/-0)=+1 exactly. TS and canonical admit their own leaves; no bitwise cross-libm parity or whole-output tolerance is assumed.",
        rolePolicy="WORD: all sixteen real raw fields, E/U/bias/gains/features/positions, float arithmetic/native/logit/probability/partial results and their copies. VALUE: merges,outputs,public IDs,class/position/feature indices,dimensions,masks,flags,bytes,UTF16/scalars,rule counts/ranks,source counts. Raw float tensor cells0,1 alone are VALUE. Selection cells0,1 VALUE; cells2,3 WORD. All other float64 cells WORD, all int32/bool cells VALUE. Frame aliases inherit original roles; inactive floating policy zeros remain WORD.",
        copyPolicy="All computation and codec/scalar/native evidence is completed and snapshotted privately before publishing any external frame. Each callback receives only frozen detached six-field frames. Every tokenizer frame/tensor/text is copied once under prefix_tokenizer, and its whole actual output record is copied in one frame. All block tensors/texts survive with unique forward/block prefixes. No StepRecord.state or hidden state field is used.",
        emptyPolicy="Successful prompts/decisions/native/decoded-byte families are nonempty. At merges0, actual tokenizer rule/candidate/pass families are absent exactly as in IV39: no zero-size tensor or padding row is invented. Inactive head shifted/native occurrences are absent by policy, while full logits/terms/probabilities remain present. EOS has no byte/feature/native row.",
        closurePolicy="Static TS closure: iv66,capstone,decoder,p09 iv39/bpe/text/unicode,p06 heads,p07 components/ffn,platform numerics/trace. No loader, module cache, compatible KV cache, network, API framework, dependency change, RNG, log, sin, cos, timer, optimizer, gradient or training path is added.",
        limitsPolicy="Prompt UTF16<=2 and actual a/b bytes1..2; merges0..2; outputs1..2; forwarded T<=3; logical IDs<=4; decoded bytes<=10. Full real block and codec work stays under512 frames by the manual source-family proof in H_AUTHOR_NOTES. The older one-block/cache paper is a different model. IV60-65 variants, quantization, timings and evaluation are not computed in this run.",
        validationPolicy="SOURCE IMPLEMENTATION ONLY. All checks/imports/parsers/counters/numerical programs/tests/type/build/browser/accessibility/offline checks are UNRUN under the FluxGeo hold. Actual owner adoption and independent full-record/source/native validation remain pending. The owner-provided strict evaluateIV39 entry preserves unknown codec exceptions; only exact known stage/class/code/reason faults normalize.",
        provenance="Owner-selected IV66 hand-set toy composed from unchanged real IV39 BPE/strict codecs and two unchanged IV59 blocks; no external model, training dataset or learned capability claim.",
    ))
    evaluated = _freeze(dict(state=state, summary=summary, natives=natives, tensors=tensors, texts=texts))
    frames = _freeze(work.steps)
    for frame in frames:
        trace.add(frame["id"], frame["label"], frame["equation"], frame["explanation"], frame["inputs"], frame["outputs"])
    return evaluated

def evaluate_capstone(value, trace, prefix):
    saved = _first(value, prefix)
    return _project(saved, trace, prefix)


def check_hand_anchors():
    if not __debug__:
        raise RuntimeError("Explicit IV66 hand-anchor check refuses optimized Python (-O).")
    zero = dict(DEFAULT_IV66, o1=0., f1=0., o2=0., f2=0.)
    saved = _first(zero, "zero")
    assert saved["prepared"]["promptIDs"] == [256]
    assert [(rule["id"], rule["left"], rule["right"], rule["bytes"]) for rule in saved["prepared"]["rules"]] == [(256, 97, 98, [97, 98])]
    assert [item["selected"]["id"] for item in saved["forwards"]] == [256, 256]
    assert saved["forwards"][0]["logits"] == [1., 1., 2., 0., 0.]
    assert saved["forwards"][1]["logits"] == [1., 1., 2., 0., 0., 1., 1.5, 2.5, .5, 0.]
    assert saved["logicalIDs"] == [256, 256, 256] and saved["decodedBytes"] == [97, 98, 97, 98, 97, 98]
    assert saved["decoded"] == "ababab" and saved["transitions"][-1]["disposition"] == "budget"
    assert len(saved["forwards"]) == 2 and len(saved["forwards"][-1]["ids"]) == 2
    eos = _first(dict(zero, outputs=1, biasAB=-2., biasEOS=2.), "eos")
    assert eos["logicalIDs"] == [256, 512] and eos["decoded"] == "ab"
    assert len(eos["forwards"]) == 1 and eos["transitions"][-1]["disposition"] == "EOS"
    masked = dict(zero, outputs=1, biasAB=-2., biasABAB=2.)
    assert _first(masked, "masked")["logicalIDs"] == [256, 97]
    assert _first(dict(masked, merges=2), "active")["logicalIDs"] == [256, 257]
    default = _first(DEFAULT_IV66, "default")
    assert default["forwards"][0]["logits"] == [1., 1., 2., 0., 0.]
    assert default["logicalIDs"] == [256, 256, 256] and default["decoded"] == "ababab"
    assert len(default["natives"]) == 36
    assert [item["kind"] for item in default["natives"]].count("sqrt") == 16
    for state, expected in ((dict(zero, text="aa", merges=0), 20), (dict(zero, text="aa", merges=1), 29),
                            (dict(zero, text="aa", merges=2), 35), (dict(zero, text="ab", merges=1), 27),
                            (dict(zero, text="ab", merges=2), 32)):
        assert len(_prepare(state, "budget")["tokenizer"]["steps"]) == expected
    for text in ("aa", "ba", "bb"):
        worst = _first(dict(DEFAULT_IV66, text=text, merges=2), "worst")
        assert len(worst["prepared"]["tokenizer"]["steps"]) == 35
        assert [len(item["ids"]) for item in worst["forwards"]] == [2, 3]
        assert len(worst["natives"]) == 67


def check_guards_and_codec():
    if not __debug__:
        raise RuntimeError("Explicit IV66 guard/codec check refuses optimized Python (-O).")
    import struct
    assert type(capstone_state(DEFAULT_IV66)) is _support._FrozenDict
    signed = capstone_state(dict(DEFAULT_IV66, merges=-0.0, q1=-0.0, biasABAB=-0.0))
    assert type(signed["merges"]) is int and signed["merges"] == 0
    assert struct.pack(">d", signed["q1"]) == struct.pack(">d", -0.0)
    assert struct.pack(">d", signed["biasABAB"]) == struct.pack(">d", -0.0)
    for value, code in (({}, "INVALID_INPUT"), ([], "INVALID_INPUT"),
            (dict(DEFAULT_IV66, text=0, q1=float("nan")), "INVALID_INPUT"),
            (dict(DEFAULT_IV66, merges=4, biasEOS=float("nan")), "NONFINITE"),
            (dict(DEFAULT_IV66, q1=10**1000), "NONFINITE"),
            (dict(DEFAULT_IV66, q1=True), "NONFINITE"),
            (dict(DEFAULT_IV66, outputs=0), "INVALID_INPUT"),
            (dict(DEFAULT_IV66, merges=.5), "INVALID_INPUT"),
            (dict(DEFAULT_IV66, biasABAB=3), "INVALID_INPUT"),
            (dict(DEFAULT_IV66, text="aaa"), "UNSUPPORTED_SIZE")):
        try:
            capstone_state(value)
        except NumericalFault as error:
            assert type(error) is CapstoneFault and error.code == code
        else:
            raise AssertionError("Invalid raw state must reject.")
    # Raw admission is separate from semantic codec/model admission.
    for text, code in (("", "UNAVAILABLE"), ("é", "UNAVAILABLE"), ("éa", "UNSUPPORTED_SIZE"),
                       ("\ufeff", "UNSUPPORTED_SIZE"), ("🦊", "UNSUPPORTED_SIZE"), ("\ud800", "INVALID_INPUT")):
        capstone_state(dict(DEFAULT_IV66, text=text))
        try:
            _prepare(dict(DEFAULT_IV66, text=text), "invalid-prefix!")
        except NumericalFault as error:
            assert type(error) is CapstoneFault and error.code == code
        else:
            raise AssertionError("Semantic fault must precede helper-prefix fault.")
    try:
        _prepare(DEFAULT_IV66, "invalid-prefix!")
    except NumericalFault as error:
        assert error.code == "INVALID_INPUT" and "prefix" in error.reason
    else:
        raise AssertionError("Prefix must reject after valid semantic capture.")
    trace = _token.TokenTrace()
    assert _codec_call("decode", _bpe.decode_bpe_ids, [195, 169], [], 0, "unicode", trace)["decoded"] == "é"
    try:
        _codec_call("decode", _bpe.decode_bpe_ids, [195], [], 0, "truncated", _token.TokenTrace())
    except _token.NumericalFault as error:
        assert type(error) is _token.NumericalFault and error.code == "INVALID_INPUT"
    else:
        raise AssertionError("Piece boundary cannot invent a missing continuation byte.")

    class CodecSubtype(_token.NumericalFault):
        pass

    def failing():
        if not __debug__:
            raise RuntimeError("Explicit IV66 codec-fault hook refuses optimized Python (-O).")
        raise unknown

    for unknown in (CodecSubtype("INVALID_INPUT", "subtype"), _token.NumericalFault("UNKNOWN", "unknown"),
                    _token.NumericalFault("INVALID_INPUT", 0), _token.NumericalFault("INVALID_INPUT", "unknown reason"), MemoryError("resource"), AssertionError("programmer")):
        try:
            _codec_call("tokenize", failing)
        except BaseException as error:
            assert error is unknown
        else:
            raise AssertionError("Unknown codec object must retain identity.")
    unknown = _token.NumericalFault("INVALID_INPUT", "Unpaired high surrogate at UTF-16 offset 0.")
    try:
        _codec_call("tokenize", failing)
    except NumericalFault as error:
        assert type(error) is CapstoneFault and error.reason == "Unpaired high surrogate at UTF-16 offset 0." and error.__cause__ is unknown
    else:
        raise AssertionError("Exact codec fault must map into canonical class.")


def check_storage_and_capture():
    if not __debug__:
        raise RuntimeError("Explicit IV66 storage/capture check refuses optimized Python (-O).")
    import struct
    original = _support._storage
    calls, reads = [], []

    class Storage:
        def __init__(self, actual, ordinal):
            if not __debug__:
                raise RuntimeError("Explicit IV66 storage wrapper refuses optimized Python (-O).")
            self.actual, self.ordinal = actual, ordinal

        def __getitem__(self, index):
            if not __debug__:
                raise RuntimeError("Explicit IV66 indexed-storage hook refuses optimized Python (-O).")
            reads.append((self.ordinal, index))
            # Ordinary handoff0 and handoff2 are the two REQUIRED consumption boundaries.
            return self.actual[index] + .125 if self.ordinal in (0, 2) else self.actual[index]

    def storage(values, rows, cols):
        if not __debug__:
            raise RuntimeError("Explicit IV66 storage hook refuses optimized Python (-O).")
        ordinal = len(calls)
        calls.append((list(values), rows, cols))
        return Storage(original(values, rows, cols), ordinal)

    try:
        _support._storage = storage
        forward = _forward(capstone_state(DEFAULT_IV66), [256], [True, True, True, False, True], "storage")
        assert forward["beforeBlock1"]["consumed"] == [1.125, 1.125]
        assert forward["block1"]["features"] == [1.125, 1.125]
        assert forward["beforeBlock2"]["consumed"] == [1.25, 1.25]
        assert forward["block2"]["features"] == [1.25, 1.25]
        assert forward["logits"] == [1.25, 1.25, 2.5, 0., 0.]
        assert [(ordinal, index) for ordinal, index in reads if ordinal in (0, 2)] == [
            (0, (0, 0, 0)), (0, (0, 0, 1)), (2, (0, 0, 0)), (2, (0, 0, 1))]
        assert len(calls) == 4  # Two handoffs plus unchanged59's two output storage arrays.
    finally:
        _support._storage = original
    saved = _first(DEFAULT_IV66, "capture")
    for forward in saved["forwards"]:
        for handoff, block in ((forward["beforeBlock1"], forward["block1"]), (forward["beforeBlock2"], forward["block2"])):
            assert [struct.pack(">d", word) for word in handoff["consumed"]] == [struct.pack(">d", word) for word in block["features"]]
            assert type(handoff["storage"]) is _support.np.ndarray
        assert forward["beforeBlock2"]["input"] == list(forward["block1"]["output"]["values"])
    assert len({leaf["id"] for leaf in saved["natives"]}) == len(saved["natives"])
    assert all(leaf["output"] == 1. for leaf in saved["natives"] if leaf["kind"] == "exp" and leaf["input"] == 0.)
    first_head = saved["forwards"][0]["natives"][-4:]
    assert [leaf["input"] for leaf in first_head] == [-1., -1., 0., -2.]
    assert first_head[0]["id"] != first_head[1]["id"]
    signed_max = _support._MechanismTrace()
    _support._softmax([-0.0, 0.0, -1.0, 0.0, -2.0], [True, True, True, False, True], signed_max, "signed_max")
    assert struct.pack(">d", signed_max.steps[0][2]["max"]) == struct.pack(">d", 0.0)
    assert struct.pack(">d", signed_max.native[0]["input"]) == struct.pack(">d", -0.0)
    assert "shifted3" not in signed_max.steps[0][2]


def check_public_binding():
    if not __debug__:
        raise RuntimeError("Explicit IV66 public-binding check refuses optimized Python (-O).")
    import struct
    trace = capstone_trace()
    trace.add("existing", "Existing", "copy", "Keep existing evidence.", {}, {"value": -0.0})
    result = evaluate_capstone(DEFAULT_IV66, trace, "public")
    assert tuple(result) == ("state", "summary", "natives", "tensors", "texts")
    assert tuple(result["state"]) == _FIELDS and capstone_trace is _support.decoder_trace
    summary = result["summary"]
    assert tuple(summary) == ("promptTokens", "decisions", "forwardPasses", "observedTokens", "logicalTokens", "decodedBytes", "decodedUnits", "eos", "budgetReached", "lastTokenId", "lastClassIndex", "lastLogit", "lastProbability", "activeClasses", "blockCount", "featureWidth", "hiddenWidth", "sqrtCalls", "expCalls", "nativeElementaryCalls", "frames", "tensorCount")
    assert [summary[key] for key in ("frames", "tensorCount", "nativeElementaryCalls", "sqrtCalls", "expCalls")] == [317, 257, 36, 16, 20]
    assert len(trace.steps) == 318 and len(result["texts"]) == 80
    assert sum(len(record["values"]) for record in result["tensors"]) == 1157
    assert result["texts"]["decoded"] == "ababab" and summary["lastTokenId"] == 256
    assert list(trace.outputs)[:1] == ["existing_value"]
    assert trace.steps[1]["id"] == "public_setup" and trace.steps[-1]["id"] == "public_finish"
    assert tuple(trace.steps[1]) == ("id", "label", "equation", "explanation", "inputs", "outputs")
    records = {record["id"]: record for record in result["tensors"]}
    assert records["public_LogicalIds"]["values"] == [256, 256, 256]
    assert records["public_SelectedIds"]["values"] == [256, 256]
    assert records["public_ActiveMask"]["values"] == [True, True, True, False, True]
    assert records["public_ActiveMask"]["precision"] == 8
    assert records["public_ActiveIndices"]["values"] == [0, 1, 2, 4]
    assert records["public_forward0_ClassShifted"]["shape"] == [1, 1, 4]
    head = [leaf for leaf in result["natives"] if leaf["id"].startswith("public_forward0_head_")]
    assert [leaf["id"] for leaf in head] == [f"public_forward0_head_exp_0_{c}" for c in (0, 1, 2, 4)]
    assert [leaf["input"] for leaf in head] == [-1., -1., 0., -2.]
    for chunk, offset in enumerate(range(0, len(result["natives"]), 64)):
        copied = records[f"public_NativeArguments{chunk}"]["values"]
        words = [word for leaf in result["natives"][offset:offset + 64] for word in (leaf["input"], leaf["output"])]
        assert [struct.pack(">d", word) for word in copied] == [struct.pack(">d", word) for word in words]
    for decision in (0, 1):
        first = records[f"public_forward{decision}_block1_Output"]["values"]
        second = records[f"public_forward{decision}_block2_Features"]["values"]
        assert [struct.pack(">d", word) for word in first] == [struct.pack(">d", word) for word in second]
    before = tuple(trace.steps)
    for invalid in (dict(DEFAULT_IV66, text=""), dict(DEFAULT_IV66, text="é")):
        try:
            evaluate_capstone(invalid, trace, "public")
        except CapstoneFault as error:
            assert type(error) is CapstoneFault and error.code == "UNAVAILABLE"
        else:
            raise AssertionError("Invalid preflight must not publish.")
        assert tuple(trace.steps) == before
    for prefix in ("A\n", "A\r", "A\u2028", "A!", "0A", "", None):
        try:
            evaluate_capstone(DEFAULT_IV66, trace, prefix)
        except CapstoneFault as error:
            assert type(error) is CapstoneFault and "prefix" in error.reason
        else:
            raise AssertionError("Every forbidden prefix must reject before publication.")
        assert tuple(trace.steps) == before
    for patch in (dict(outputs=1), dict(outputs=1, biasAB=-2., biasEOS=2.), dict(text="aa", merges=2)):
        collector = capstone_trace()
        bounded = evaluate_capstone(dict(DEFAULT_IV66, **patch), collector, "bounded")
        counts = bounded["summary"]
        assert len(collector.steps) == counts["frames"] <= 510
        assert len(bounded["tensors"]) == counts["tensorCount"] <= 267
        assert sum(len(record["values"]) for record in bounded["tensors"]) <= 1809
        assert len(bounded["texts"]) <= 80 and len(bounded["natives"]) <= 67
        assert all(max(record["shape"]) <= 64 and len(record["values"]) <= 4096 for record in bounded["tensors"])
        if patch.get("text") == "aa":
            assert counts["nativeElementaryCalls"] == 67
            by_id = {record["id"]: record for record in bounded["tensors"]}
            assert by_id["bounded_NativeArguments0"]["shape"] == [64, 2]
            assert by_id["bounded_NativeArguments1"]["shape"] == [3, 2]
        if patch.get("biasEOS") == 2.:
            assert counts["eos"] == 1 and counts["budgetReached"] == 0 and counts["forwardPasses"] == 1
    signed = evaluate_capstone(dict(DEFAULT_IV66, outputs=1, q1=-0.0, biasABAB=-0.0), capstone_trace(), "signed")
    raw = next(record for record in signed["tensors"] if record["id"] == "signed_Raw")
    assert struct.pack(">d", raw["values"][3]) == struct.pack(">d", -0.0)
    assert struct.pack(">d", raw["values"][16]) == struct.pack(">d", -0.0)
    try:
        result["tensors"][0]["values"][0] = 99
    except TypeError:
        pass
    else:
        raise AssertionError("Published result must be detached and frozen.")


def check_projection_capture():
    if not __debug__:
        raise RuntimeError("Explicit IV66 saved-projection check refuses optimized Python (-O).")
    import inspect
    saved = _first(DEFAULT_IV66, "capture")
    original = (math.sqrt, math.exp, _support._two_products, _support._softmax, _support._storage,
                _support.decoder_block, _codec.derive_iv39.__wrapped__, _bpe.decode_bpe_ids)

    def forbidden(*args, **kwargs):
        if not __debug__:
            raise RuntimeError("Explicit IV66 no-recomputation hook refuses optimized Python (-O).")
        raise AssertionError("Public projection cannot perform arithmetic/native/codec/storage work.")

    source = inspect.getsource(_project)
    for spelling in ("math.sqrt(", "math.exp(", "float(", "_finite(", "_two_products(", "_softmax(", "_storage(", "decoder_block(", "decode_bpe_ids("):
        assert spelling not in source
    try:
        math.sqrt = math.exp = _support._two_products = _support._softmax = _support._storage = forbidden
        _support.decoder_block = _codec.derive_iv39.__wrapped__ = _bpe.decode_bpe_ids = forbidden
        collector = capstone_trace()
        result = _project(saved, collector, "capture")
        assert result["summary"]["frames"] == 317 and result["texts"]["decoded"] == saved["decoded"]
    finally:
        (math.sqrt, math.exp, _support._two_products, _support._softmax, _support._storage,
         _support.decoder_block, _codec.derive_iv39.__wrapped__, _bpe.decode_bpe_ids) = original
    expected_steps, expected_tensors = list(collector.steps), result["tensors"]
    unknown = MemoryError("External callback must retain identity.")

    class Observer:
        def __init__(self, stop):
            if not __debug__:
                raise RuntimeError("Explicit IV66 observer wrapper refuses optimized Python (-O).")
            self.trace, self.stop = capstone_trace(), stop

        def add(self, identifier, label, equation, explanation, inputs, outputs):
            if not __debug__:
                raise RuntimeError("Explicit IV66 publication hook refuses optimized Python (-O).")
            # All scalar/codec/native work AND public snapshots must already exist.
            if not self.trace.steps:
                saved["decoded"] = "changed after private snapshots"
                saved["natives"][0] = dict(saved["natives"][0], output=123.)
                saved["forwards"][0]["features"][0] = 123.
            if self.stop is not None and len(self.trace.steps) == self.stop:
                raise unknown
            assert type(inputs) is _support._FrozenDict and type(outputs) is _support._FrozenDict
            self.trace.add(identifier, label, equation, explanation, inputs, outputs)

    observer = Observer(None)
    result2 = _project(saved, observer, "capture")
    assert observer.trace.steps == expected_steps and result2["tensors"] == expected_tensors
    assert result2["texts"]["decoded"] == "ababab"
    # Fresh capture: the prior observer deliberately changed private test-owned data.
    saved = _first(DEFAULT_IV66, "capture")
    observer = Observer(3)
    try:
        _project(saved, observer, "capture")
    except BaseException as error:
        assert error is unknown and observer.trace.steps == expected_steps[:3]
    else:
        raise AssertionError("Observer failure must preserve only its complete prior prefix.")
    collector = capstone_trace()
    collector.add("capture_raw", "Collision", "copy", "Existing frame.", {}, {})
    try:
        evaluate_capstone(DEFAULT_IV66, collector, "capture")
    except NumericalFault as error:
        assert type(error) is NumericalFault and error.code == "INVALID_INPUT"
        assert [frame["id"] for frame in collector.steps] == ["capture_raw", "capture_setup"]
    else:
        raise AssertionError("Generic collector fault must escape after its genuine prefix.")

def source_self_check():
    if not __debug__:
        raise RuntimeError("Explicit IV66 reference checks refuse optimized Python (-O).")
    check_hand_anchors()
    check_guards_and_codec()
    check_storage_and_capture()
    check_public_binding()
    check_projection_capture()
    check_source_identity()
    check_loader_preflight()
    check_once_capture()


def check_source_identity():
    if not __debug__:
        raise RuntimeError("Explicit IV66 source-inventory check refuses optimized Python (-O).")
    original = _support.decoder_trace
    saved_method = _support._MechanismTrace.add
    saved_alias = _support._FrozenDict.__setitem__
    saved_namespace = tuple(vars(_support).items())
    path = Path(__file__).resolve().with_name("decoder_reference.py")

    def foreign():
        if not __debug__:
            raise RuntimeError("Explicit IV66 foreign-declaration hook refuses optimized Python (-O).")
        raise AssertionError("Foreign declaration must never run.")

    foreign.__module__ = "foreign"
    try:
        for missing in (False, True):
            if missing:
                del _support.decoder_trace
            else:
                _support.decoder_trace = foreign
            try:
                _certificate(_support, path)
            except ImportError:
                pass
            else:
                raise AssertionError("Missing/foreign SOURCE declaration must reject.")
            finally:
                _support.decoder_trace = original
        # Only genuine39 may use a foreign-declaring wraps-preserved wrapper.
        foreign.__module__, foreign.__wrapped__ = _support.__name__, original
        _support.decoder_trace = foreign
        try:
            _certificate(_support, path)
        except ImportError:
            pass
        else:
            raise AssertionError("Unrelated functions must not gain the intentional39 wrapper exception.")
        finally:
            _support.decoder_trace = original
            foreign.__module__ = "foreign"
            del foreign.__wrapped__
        for missing in (False, True):
            if missing:
                del _support._MechanismTrace.add
            else:
                _support._MechanismTrace.add = foreign
            try:
                _certificate(_support, path)
            except ImportError:
                pass
            else:
                raise AssertionError("Missing/foreign source class method must reject.")
            finally:
                _support._MechanismTrace.add = saved_method
        del _support._FrozenDict.__setitem__
        try:
            _certificate(_support, path)
        except ImportError:
            pass
        else:
            raise AssertionError("Missing declared freeze alias must reject.")
        finally:
            _support._FrozenDict.__setitem__ = saved_alias
        _codec_identity(_codec, _bpe, _token)
        assert _codec.derive_iv39.__wrapped__.__globals__ is vars(_codec)
        assert _codec.derive_iv39.__globals__ is vars(_token)
        assert Path(_codec.derive_iv39.__wrapped__.__code__.co_filename).resolve() == Path(_codec.__file__).resolve()
        assert Path(_codec.derive_iv39.__code__.co_filename).resolve() == Path(_token.__file__).resolve()
    finally:
        _support.decoder_trace = original
        _support._MechanismTrace.add = saved_method
        _support._FrozenDict.__setitem__ = saved_alias
        vars(_support).clear()
        vars(_support).update(saved_namespace)


def check_loader_preflight():
    if not __debug__:
        raise RuntimeError("Explicit IV66 dependency preflight check refuses optimized Python (-O).")
    original_spec, original_create = importlib.util.spec_from_file_location, importlib.util.module_from_spec
    support_name, codec_name = _CACHE_NAMES[1:]
    original_support, original_codec = sys.modules[support_name], sys.modules[codec_name]
    called = []

    def forbidden_spec(name, path):
        if not __debug__:
            raise RuntimeError("Explicit IV66 no-spec hook refuses optimized Python (-O).")
        called.append(name)
        raise AssertionError("No specification may run before ALL incumbents are admitted.")

    def forbidden_create(spec):
        if not __debug__:
            raise RuntimeError("Explicit IV66 no-create hook refuses optimized Python (-O).")
        called.append(spec.name)
        raise AssertionError("No module may be created before ALL incumbents are admitted.")

    try:
        for target, absent in ((support_name, codec_name), (codec_name, support_name)):
            for unknown in (None, object(), ModuleType(target)):
                sys.modules.pop(absent, None)
                sys.modules[target] = unknown
                importlib.util.spec_from_file_location = forbidden_spec
                importlib.util.module_from_spec = forbidden_create
                try:
                    _load_dependencies()
                except ImportError:
                    assert target in sys.modules and sys.modules[target] is unknown and called == []
                    assert absent not in sys.modules
                else:
                    raise AssertionError("Bad incumbent must reject before any dependency spec/create.")
                finally:
                    importlib.util.spec_from_file_location, importlib.util.module_from_spec = original_spec, original_create
                    sys.modules[support_name], sys.modules[codec_name] = original_support, original_codec
        cases = (
            (_support, _support.NumericalFault, "__bases__", (ValueError,)),
            (_token, _token.NumericalFault, "__bases__", (Exception,)),
            (_support, _support.NumericalFault.__init__.__closure__[0], "cell_contents", _token.NumericalFault),
            (_token, _token.NumericalFault.__init__.__closure__[0], "cell_contents", _support.NumericalFault),
            (_bpe, _bpe, "NumericalFault", _support.NumericalFault),
            (_support, _support._two_products, "__defaults__", (None, 1)),
            (_support, _support._softmax, "__defaults__", (False,)),
            (_support, _support._two_products, "__defaults__", (None, 2.)),
            (_support, _support.decoder_trace, "__defaults__", (None,)),
            (_support, _support.NumericalFault.__init__, "__defaults__", (None,)),
            (_support, _support._softmax, "__kwdefaults__", {}),
            (_codec, _codec.derive_iv39, "__defaults__", (None,)),
            (_codec, _codec.derive_iv39.__wrapped__, "__kwdefaults__", {"state": None}),
            (_bpe, _bpe.dense_data, "__defaults__", (1,)),
            (_token, _token.int_array, "__defaults__", (False, 2147483647, "integer array", 32)),
            (_token, _token.utf8_encode, "__kwdefaults__", {}),
        )
        cases += tuple((module, module, alias, object()) for module, aliases in (
            (_support, ("np", "math", "re", "MappingProxyType")),
            (_codec, ("importlib", "Path")),
            (_bpe, ("importlib", "Path", "MappingProxyType", "np")),
            (_token, ("argparse", "wraps", "json", "math", "sys", "MappingProxyType", "np"))) for alias in aliases)
        certificates = dict(_SOURCE_CERTIFICATES)
        for module, subject, attribute, changed in cases:
            target, absent = ((support_name, codec_name) if module is _support else (codec_name, support_name))
            incumbent = sys.modules[target]
            original = getattr(subject, attribute)
            try:
                _SOURCE_CERTIFICATES.clear()  # Cold admission must not trust a prior seal.
                sys.modules.pop(absent, None)
                setattr(subject, attribute, changed)
                importlib.util.spec_from_file_location, importlib.util.module_from_spec = forbidden_spec, forbidden_create
                try:
                    _load_dependencies()
                except ImportError:
                    assert called == [] and sys.modules[target] is incumbent and absent not in sys.modules
                    assert getattr(subject, attribute) is changed
                else:
                    raise AssertionError("Cold source defaults/keyword defaults/dependency aliases must reject before staging.")
            finally:
                setattr(subject, attribute, original)
                importlib.util.spec_from_file_location, importlib.util.module_from_spec = original_spec, original_create
                sys.modules[support_name], sys.modules[codec_name] = original_support, original_codec
                _SOURCE_CERTIFICATES.clear()
                _SOURCE_CERTIFICATES.update(certificates)
    finally:
        importlib.util.spec_from_file_location, importlib.util.module_from_spec = original_spec, original_create
        sys.modules[support_name], sys.modules[codec_name] = original_support, original_codec



def check_once_capture():
    if not __debug__:
        raise RuntimeError("Explicit IV66 once-capture check refuses optimized Python (-O).")
    original_calculation = _codec.derive_iv39.__wrapped__
    original_decode = _bpe.decode_bpe_ids
    calls = []

    def calculation(state):
        if not __debug__:
            raise RuntimeError("Explicit IV66 genuine39 capture hook refuses optimized Python (-O).")
        calls.append("tokenize")
        return original_calculation(state)

    def decode(ids, rules, eos, prefix, trace):
        if not __debug__:
            raise RuntimeError("Explicit IV66 final-decode capture hook refuses optimized Python (-O).")
        calls.append("final-decode")
        return original_decode(ids, rules, eos, prefix, trace)

    try:
        _codec.derive_iv39.__wrapped__ = calculation
        # The original39 body also resolves this decoder for its TWO real roundtrips.
        _bpe.decode_bpe_ids = decode
        saved = _first(DEFAULT_IV66, "once")
        assert calls == ["tokenize", "final-decode", "final-decode", "final-decode"]
        assert saved["decoded"] == "ababab" and len(saved["forwards"]) == 2
        assert [step["disposition"] for step in saved["transitions"]] == ["continue-full-recompute", "budget"]
    finally:
        _codec.derive_iv39.__wrapped__ = original_calculation
        _bpe.decode_bpe_ids = original_decode
