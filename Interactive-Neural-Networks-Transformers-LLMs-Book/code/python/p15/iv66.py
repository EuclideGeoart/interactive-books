"""IV66 canonical entry; independent FIRST and signed actual public bindings.

All checks UNRUN. CLI: default, COMPLETE replacement JSON, stdin '-', or sole
--self-check. Queries publish the complete adopted root5 with exact local fault3 gating.
"""
import importlib.util
import json
import math
from pathlib import Path
import sys
from types import CodeType, FunctionType, MethodType, ModuleType


_CACHE_NAMES = ("_book_iv66_capstone", "_book_iv66_generic59", "_book_iv66_codec39")
_REFERENCE_CERTIFICATE = None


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


def _source_identity(module, path, name):
    """Validate REQUIRED own declarations before calling any incumbent function."""
    if type(module) is not ModuleType:
        raise ImportError("IV66 reference cache must contain an actual module.")
    namespace, spec = vars(module), vars(module).get("__spec__")
    if (namespace.get("__name__") != name or type(namespace.get("__file__")) is not str
            or Path(module.__file__).resolve() != path or spec is None or spec.name != name
            or type(spec.origin) is not str or Path(spec.origin).resolve() != path
            or namespace.get("__loader__") is not spec.loader):
        raise ImportError("IV66 reference file/spec identity mismatch.")
    _source_aliases(module, path)
    if path.name == "capstone_reference.py":
        support = namespace.get("_support")
        if type(support) is not ModuleType or sys.modules.get("_book_iv66_generic59") is not support:
            raise ImportError("IV66 requires the actual admitted support59 module alias.")
        _source_identity(support, path.with_name("decoder_reference.py"), "_book_iv66_generic59")
        if namespace.get("NumericalFault") is not vars(support).get("NumericalFault"):
            raise ImportError("IV66 fault alias must be the actual admitted support59 class.")
    elif path.name == "bpe_reference.py":
        token = namespace.get("_token")
        _source_identity(token, path.with_name("token_reference.py"), "_p09_bpe_token_reference")
        if namespace.get("NumericalFault") is not vars(token).get("NumericalFault"):
            raise ImportError("IV66 BPE fault alias must be the actual source token class.")
    elif path.name == "iv66.py":
        reference = namespace.get("_reference")
        if sys.modules.get("_book_iv66_capstone") is not reference:
            raise ImportError("IV66 entry reference alias changed.")
        _source_identity(reference, path.with_name("capstone_reference.py"), "_book_iv66_capstone")
        if (namespace.get("NumericalFault") is not vars(reference).get("NumericalFault")
                or namespace.get("CapstoneFault") is not vars(reference).get("CapstoneFault")):
            raise ImportError("IV66 entry fault aliases changed.")
    source = path.read_bytes()
    compiled = compile(source, str(path), "exec", dont_inherit=True)
    for code in compiled.co_consts:
        if type(code) is not CodeType or code.co_name.startswith("<"):
            continue
        item = namespace.get(code.co_name)
        if code.co_flags & 2:
            actual = (getattr(item, "__wrapped__", None) if path.name == "iv39.py" and code.co_name == "derive_iv39"
                      else item) if type(item) is FunctionType else None
            if (type(item) is not FunctionType or item.__module__ != module.__name__
                    or type(actual) is not FunctionType or actual.__module__ != module.__name__
                    or actual.__globals__ is not namespace or actual.__code__ != code
                    or actual.__closure__ is not None):
                raise ImportError("IV66 required reference function/source identity mismatch.")
            _source_defaults(item, path, code.co_name)
            if actual is not item:
                _source_defaults(actual, path, code.co_name)
        else:
            if type(item) is not type or item.__module__ != module.__name__:
                raise ImportError("IV66 required reference class/source identity mismatch.")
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
            }.get((path.name, code.co_name))
            if expected_base is None or len(item.__bases__) != 1 or item.__bases__[0] is not expected_base:
                raise ImportError("IV66 required class bases differ from their literal source.")
            for child in code.co_consts:
                if type(child) is CodeType and not child.co_name.startswith("<"):
                    method = vars(item).get(child.co_name)
                    if (type(method) is not FunctionType or method.__module__ != module.__name__
                            or method.__globals__ is not namespace or method.__code__ != child):
                        raise ImportError("IV66 required reference class method/source identity mismatch.")
                    if child.co_freevars == ("__class__",):
                        closure = method.__closure__
                        try:
                            declaring_class = closure[0].cell_contents if closure is not None and len(closure) == 1 else None
                        except ValueError as error:
                            raise ImportError("IV66 declaring class cell is empty.") from error
                        if declaring_class is not item:
                            raise ImportError("IV66 method class cell differs from its declaring class.")
                    elif child.co_freevars or method.__closure__ is not None:
                        raise ImportError("IV66 required method has a foreign closure.")
                    _source_defaults(method, path, child.co_name)
            if code.co_name in ("_FrozenDict", "_FrozenList"):
                aliases = (("__setitem__", "__delitem__", "clear", "pop", "popitem", "setdefault", "update", "__ior__")
                           if code.co_name == "_FrozenDict" else
                           ("__setitem__", "__delitem__", "append", "clear", "extend", "insert", "pop", "remove", "reverse", "sort", "__iadd__", "__imul__"))
                if any(vars(item).get(key) is not vars(item).get("_readonly") for key in aliases):
                    raise ImportError("IV66 required frozen-container method alias/source mismatch.")
    return module


def _preflight_dependencies():
    root = Path(__file__).resolve().parent
    for name, path in (("_book_iv66_generic59", root / "decoder_reference.py"),
                       ("_book_iv66_codec39", root.parent / "p09" / "iv39.py")):
        if name not in sys.modules:
            continue
        module = _source_identity(sys.modules[name], path, name)
        if name == "_book_iv66_codec39":
            bpe = _source_identity(module._bpe, root.parent / "p09" / "bpe_reference.py", "_p09_bpe_reference")
            token = _source_identity(bpe._token, root.parent / "p09" / "token_reference.py", "_p09_bpe_token_reference")
            wrapped = module.derive_iv39
            actual = wrapped.__wrapped__
            codes = tuple(code for code in token.guarded.__code__.co_consts if type(code) is CodeType)
            if (bpe.NumericalFault is not token.NumericalFault or wrapped.__globals__ is not vars(token)
                    or wrapped.__code__ not in codes or wrapped.__closure__ is None
                    or len(wrapped.__closure__) != 1 or wrapped.__closure__[0].cell_contents is not actual):
                raise ImportError("IV66 old39 wrapper/calculation/child identity mismatch.")


def _load_reference():
    global _REFERENCE_CERTIFICATE
    name, path = _CACHE_NAMES[0], Path(__file__).resolve().with_name("capstone_reference.py")
    if _REFERENCE_CERTIFICATE is not None:
        module = _REFERENCE_CERTIFICATE[0]
        if name not in sys.modules or sys.modules[name] is not module:
            raise ImportError("IV66 warm reference cache identity changed.")
        _source_identity(module, path, name)
        module._identity(_REFERENCE_CERTIFICATE)
        module._dependencies_identity()
        return module
    if name in sys.modules:
        module = _source_identity(sys.modules[name], path, name)
        module._dependencies_identity()
        certificate = module._certificate(module, path)
        _REFERENCE_CERTIFICATE = certificate
        return module
    snapshot = tuple((key, key in sys.modules, sys.modules.get(key)) for key in _CACHE_NAMES)
    _preflight_dependencies()
    for key, present, incumbent in snapshot:
        if (key in sys.modules) != present or (present and sys.modules[key] is not incumbent):
            raise ImportError("IV66 cache changed during planned dependency admission.")
    spec = importlib.util.spec_from_file_location(name, str(path))
    for key, present, incumbent in snapshot:
        if (key in sys.modules) != present or (present and sys.modules[key] is not incumbent):
            raise ImportError("IV66 cache changed during reference specification creation.")
    if (spec is None or spec.loader is None or spec.name != name or type(spec.origin) is not str
            or Path(spec.origin).resolve() != path):
        raise ImportError("IV66 adjacent reference specification unavailable.")
    module = importlib.util.module_from_spec(spec)
    for key, present, incumbent in snapshot:
        if (key in sys.modules) != present or (present and sys.modules[key] is not incumbent):
            raise ImportError("IV66 cache changed during reference module creation.")
    if (type(module) is not ModuleType or module.__spec__ is not spec
            or module.__name__ != name or type(vars(module).get("__file__")) is not str
            or Path(module.__file__).resolve() != path):
        raise ImportError("IV66 created reference identity mismatch.")
    owned = [(name, module)]
    module._IV66_TRANSACTION = owned
    sys.modules[name] = module
    try:
        spec.loader.exec_module(module)
        module._membership(snapshot, owned)
        _source_identity(module, path, name)
        module._dependencies_identity()
        module.__dict__.pop("_IV66_TRANSACTION", None)
        certificate = module._certificate(module, path)
        _REFERENCE_CERTIFICATE = certificate
        return module
    except BaseException:
        for key, dependency in reversed(owned):
            if key in sys.modules and sys.modules[key] is dependency:
                del sys.modules[key]
        raise


_reference = _load_reference()
NumericalFault = _reference.NumericalFault
CapstoneFault = _reference.CapstoneFault
DEFAULT_IV66 = _reference.DEFAULT_IV66
capstone_state = _reference.capstone_state
capstone_trace = _reference.capstone_trace
evaluate_capstone = _reference.evaluate_capstone
_KNOWN_CODES = ("INVALID_INPUT", "NONFINITE", "UNSUPPORTED_SIZE", "UNAVAILABLE")


class _JsonInputError(ValueError):
    """Local strict transport fault, never a foreign parser/resource exception."""


def _integer(token):
    digits = token[1:] if token.startswith("-") else token
    if len(digits) > 309:
        raise _JsonInputError("JSON integer exceeds the local 309-digit limit.")
    return _real(token)


def _real(token):
    value = float(token)
    if not math.isfinite(value):
        raise _JsonInputError("JSON numbers must be finite binary64 values.")
    return value


def _constant(token):
    raise _JsonInputError("Non-JSON numeric constant: " + token)


def _object(pairs):
    result = {}
    for key, value in pairs:
        if key in result:
            raise _JsonInputError("Duplicate JSON object field: " + key)
        result[key] = value
    return result


_JSON_DECODER, _JSON_ERROR = json.JSONDecoder, json.JSONDecodeError
_JSON_DECODE_METHOD, _JSON_RAW_METHOD = _JSON_DECODER.decode, _JSON_DECODER.raw_decode
_JSON_PARSE_CODES = (_JSON_DECODE_METHOD.__code__, _JSON_RAW_METHOD.__code__,
    json.decoder.JSONObject.__code__, json.decoder.JSONArray.__code__, json.decoder.py_scanstring.__code__)
_JSON_HOOKS = (_integer, _real, _constant, _object)
_JSON_LOCAL_CODES = tuple(function.__code__ for function in _JSON_HOOKS)


def strict_json(source):
    """Admit only this actual invocation's original parser/hook faults."""
    admitted_error = None
    if type(source) is not str:
        admitted_error = CapstoneFault("INVALID_INPUT", "JSON source must be an actual string.")
        raise admitted_error
    hook_error = None

    def wrapped(callback):
        def invoke(value):
            nonlocal hook_error
            try:
                return callback(value)
            except BaseException as error:
                hook_error = (error, callback)
                raise
        return invoke

    decoder = json.JSONDecoder(parse_int=wrapped(_integer), parse_float=wrapped(_real),
        parse_constant=wrapped(_constant), object_pairs_hook=wrapped(_object))
    decode = decoder.decode
    raw = decoder.raw_decode if type(decoder) is _JSON_DECODER else None
    try:
        return decode(source)
    except (_JsonInputError, _JSON_ERROR) as error:
        original = (json.JSONDecoder is _JSON_DECODER and type(decoder) is _JSON_DECODER
            and type(decode) is MethodType and decode.__self__ is decoder and decode.__func__ is _JSON_DECODE_METHOD
            and type(raw) is MethodType and raw.__self__ is decoder and raw.__func__ is _JSON_RAW_METHOD)
        if (not original or any(actual is not saved or actual.__code__ is not code
                for actual, saved, code in zip((_integer, _real, _constant, _object), _JSON_HOOKS, _JSON_LOCAL_CODES))):
            raise
        tail = error.__traceback__
        while tail.tb_next is not None:
            tail = tail.tb_next
        if (type(error) is _JsonInputError and hook_error is not None and hook_error[0] is error
                and any(hook_error[1] is function for function in _JSON_HOOKS)
                and tail.tb_frame.f_code in _JSON_LOCAL_CODES):
            admitted_error = CapstoneFault("INVALID_INPUT", str(error))
            raise admitted_error from error
        if (type(error) is _JSON_ERROR and error.doc is source
                and (hook_error is None or hook_error[0] is not error)
                and tail.tb_frame.f_code in _JSON_PARSE_CODES):
            admitted_error = CapstoneFault("INVALID_INPUT", "Expected one finite strict JSON value.")
            raise admitted_error from error
        raise


_STRICT_JSON_CODE = strict_json.__code__


def _fault_record(error):
    if type(error) is not CapstoneFault:
        raise error
    fields = vars(error)
    code, reason = fields.get("code"), fields.get("reason")
    if type(code) is not str or code not in _KNOWN_CODES or type(reason) is not str or not reason:
        raise error
    return _reference._freeze(dict(status="unavailable", code=code, reason=reason))


def derive_iv66(value):
    """Complete adopted root5; only exact locally modeled faults normalize."""
    try:
        trace = capstone_trace()
        evaluated = evaluate_capstone(value, trace, "capstone")
        outputs = dict(evaluated["summary"])
        for frame in trace.steps:
            for key, word in frame["outputs"].items():
                alias = frame["id"] + "_" + key
                if alias in outputs:
                    raise RuntimeError("IV66 output aliases must be unique.")
                outputs[alias] = word
        return _reference._freeze(dict(status="defined", outputs=outputs, steps=trace.steps,
            tensors=evaluated["tensors"], texts=evaluated["texts"]))
    except CapstoneFault as error:
        return _fault_record(error)


def run():
    args = sys.argv[1:]
    if args == ["--self-check"]:
        source_self_check()
        print("IV66 explicit source checks completed; owner validation remains separate.")
        return 0
    if len(args) > 1 or (args and args[0].startswith("--")):
        print("Usage: iv66.py [JSON|-|--self-check]", file=sys.stderr)
        return 2
    # Foreign I/O failures are outside modeled parser/producer fault handling.
    source = sys.stdin.read() if args == ["-"] else None
    try:
        value = dict(DEFAULT_IV66) if not args else strict_json(source if args[0] == "-" else args[0])
    except CapstoneFault as error:
        # Only the immediate CURRENT parser invocation may admit a transport fault.
        invocation = error.__traceback__.tb_next
        if (invocation is None or invocation.tb_frame.f_code is not _STRICT_JSON_CODE
                or invocation.tb_frame.f_locals.get("admitted_error") is not error):
            raise
        result = _fault_record(error)
    else:
        result = derive_iv66(value)
    print(json.dumps(result, allow_nan=False))
    return 0


def check_parser():
    if not __debug__:
        raise RuntimeError("Explicit IV66 parser check refuses optimized Python (-O).")
    from contextlib import redirect_stdout
    from io import StringIO
    original_argv = sys.argv
    for text in ("-0", "-0.0", "-0e0"):
        assert math.copysign(1., strict_json(text)) == -1.
    assert strict_json("1" + "0" * 308) == 1e308
    for text in ("1" + "0" * 309, "9" * 309, "1e309", "NaN", "Infinity", "-Infinity",
                 '{"x":0,"x":1}', '{"x":{"m":0,"m":1}}', '{"p0":0,"p\\u0030":1}', "{} {}", "[1,]", "", "01", None, 0):
        try:
            strict_json(text)
        except NumericalFault as error:
            assert type(error) is CapstoneFault and error.code == "INVALID_INPUT"
        else:
            raise AssertionError("Strict transport must reject invalid input.")
    original_factory, original_integer, original_real = json.JSONDecoder, globals()["_integer"], globals()["_real"]
    original_decode = _JSON_DECODER().decode
    source = "{"
    try:
        original_decode(source)
    except _JSON_ERROR as error:
        replay_syntax = error
    else:
        raise AssertionError("Original decoder must reject incomplete JSON.")
    try:
        _constant("NaN")
    except _JsonInputError as error:
        replay_local = error
    else:
        raise AssertionError("Original hook must reject nonstandard constants.")

    try:
        strict_json("NaN")
    except CapstoneFault as error:
        replay_capstone = error
    else:
        raise AssertionError("Capture a genuine earlier admitted parser fault.")

    def foreign(value):
        if not __debug__:
            raise RuntimeError("Explicit IV66 parser-replay hook refuses optimized Python (-O).")
        raise unknown

    def factory(**options):
        if not __debug__:
            raise RuntimeError("Explicit IV66 decoder-factory hook refuses optimized Python (-O).")
        decoder = original_factory(**options)
        decoder.decode = foreign
        return decoder

    def foreign_factory(**options):
        if not __debug__:
            raise RuntimeError("Explicit IV66 foreign-factory replay hook refuses optimized Python (-O).")
        raise unknown

    unknowns = (ValueError("parser implementation"), MemoryError("parser resource"), _JsonInputError("foreign local"),
                _JSON_ERROR("foreign syntax", "x", 0), replay_syntax, replay_local, replay_capstone)
    try:
        for unknown in unknowns:
            for target in ("factory", "decode", "integer", "real"):
                if target in ("factory", "decode"):
                    json.JSONDecoder = foreign_factory if target == "factory" else factory
                    text = source
                elif target == "integer":
                    globals()["_integer"] = foreign
                    text = "1"
                else:
                    globals()["_real"] = foreign
                    text = "1"  # Original integer hook calls the replaced real hook.
                try:
                    try:
                        strict_json(text)
                    except BaseException as error:
                        assert error is unknown
                    else:
                        raise AssertionError("Unknown/replayed parser objects must escape unchanged.")
                    sys.argv = ["iv66.py", text]
                    output = StringIO()
                    try:
                        with redirect_stdout(output):
                            run()
                    except BaseException as error:
                        assert error is unknown and output.getvalue() == ""
                    else:
                        raise AssertionError("Ordinary CLI must preserve parser-phase replay identity with no stdout.")
                finally:
                    json.JSONDecoder = original_factory
                    globals()["_integer"], globals()["_real"] = original_integer, original_real
    finally:
        sys.argv = original_argv
        json.JSONDecoder = original_factory
        globals()["_integer"], globals()["_real"] = original_integer, original_real


def check_faults_and_binding():
    if not __debug__:
        raise RuntimeError("Explicit IV66 fault/root-binding check refuses optimized Python (-O).")
    for value in ({}, [], dict(DEFAULT_IV66, q1=True), dict(DEFAULT_IV66, outputs=0)):
        result = derive_iv66(value)
        assert tuple(result) == ("status", "code", "reason") and result["status"] == "unavailable"
    result = derive_iv66(DEFAULT_IV66)
    assert tuple(result) == ("status", "outputs", "steps", "tensors", "texts")
    assert result["status"] == "defined" and len(result["steps"]) == 317
    assert len(result["outputs"]) == 1309 and len(result["tensors"]) == 257 and len(result["texts"]) == 80
    outputs = result["outputs"]
    keys = list(outputs)[:22]
    assert keys == result["texts"]["summaryFields"]
    aliases = [frame["id"] + "_" + key for frame in result["steps"] for key in frame["outputs"]]
    assert list(outputs)[22:] == aliases and len(aliases) == len(set(aliases))
    import struct
    for frame in result["steps"]:
        for key, value in frame["outputs"].items():
            assert struct.pack(">d", outputs[frame["id"] + "_" + key]) == struct.pack(">d", value)
    bounded = derive_iv66(dict(DEFAULT_IV66, text="aa", merges=2))
    assert bounded["status"] == "defined" and len(bounded["outputs"]) <= 2106
    assert bounded["outputs"]["nativeElementaryCalls"] == 67
    original = _reference._project

    class FaultSubtype(CapstoneFault):
        pass

    def failing(saved, trace, prefix):
        if not __debug__:
            raise RuntimeError("Explicit IV66 producer-fault hook refuses optimized Python (-O).")
        raise unknown

    modeled = CapstoneFault("UNAVAILABLE", "exact known fault")
    assert _fault_record(modeled) == dict(status="unavailable", code="UNAVAILABLE", reason="exact known fault")
    missing = CapstoneFault("INVALID_INPUT", "missing reason")
    del missing.reason
    inherited = CapstoneFault("UNAVAILABLE", "missing own code")
    del inherited.code
    try:
        _reference._project = failing
        for unknown in (missing, inherited, CapstoneFault(0, "bad code type"), CapstoneFault("UNKNOWN", "bad code"),
                        CapstoneFault("INVALID_INPUT", 0), CapstoneFault("INVALID_INPUT", ""),
                        FaultSubtype("UNAVAILABLE", "subtype"), NumericalFault("INVALID_INPUT", "generic59 kernel/provider fault"),
                        _reference._token.NumericalFault("INVALID_INPUT", "Unpaired high surrogate at UTF-16 offset 0."),
                        MemoryError("resource"), AssertionError("programmer")):
            try:
                derive_iv66(DEFAULT_IV66)
            except BaseException as error:
                assert error is unknown
            else:
                raise AssertionError("Unknown/generic/subtype producer objects must escape SAME.")
        unknown = modeled
        assert derive_iv66(DEFAULT_IV66) == dict(status="unavailable", code="UNAVAILABLE", reason="exact known fault")
    finally:
        _reference._project = original
    for text, code, reason in (
        ("", "UNAVAILABLE", "A nonempty prompt is required for the first observed row."),
        ("é", "UNAVAILABLE", "This hand-set capstone supports only actual a/b UTF-8 bytes."),
        ("éa", "UNSUPPORTED_SIZE", "The actual prompt UTF-8 encoding exceeds 2 bytes."),
        ("aaa", "UNSUPPORTED_SIZE", "text must contain at most 2 UTF-16 units before strict UTF-8 encoding."),
        ("\ud800", "INVALID_INPUT", "Unpaired high surrogate at UTF-16 offset 0.")):
        assert derive_iv66(dict(DEFAULT_IV66, text=text)) == dict(status="unavailable", code=code, reason=reason)


def check_ordinary_paths():
    if not __debug__:
        raise RuntimeError("Explicit IV66 ordinary-path separation check refuses optimized Python (-O).")
    from contextlib import redirect_stdout
    from io import StringIO
    entry_hooks = {name: value for name, value in globals().items() if name.startswith("check_") or name == "source_self_check"}
    helper_hooks = {name: value for name, value in vars(_reference).items() if name.startswith("check_") or name == "source_self_check"}
    original_argv = sys.argv

    def forbidden(*args, **kwargs):
        if not __debug__:
            raise RuntimeError("Explicit IV66 zero-implicit-check hook refuses optimized Python (-O).")
        raise AssertionError("Ordinary production must invoke zero explicit checks.")

    try:
        globals().update({name: forbidden for name in entry_hooks})
        vars(_reference).update({name: forbidden for name in helper_hooks})
        state = capstone_state(DEFAULT_IV66)
        assert len(state) == 19
        trace = capstone_trace()
        assert evaluate_capstone(state, trace, "ordinary")["summary"]["frames"] == 317
        assert derive_iv66(state)["status"] == "defined"
        assert derive_iv66({})["status"] == "unavailable"
        assert strict_json("-0") == 0
        sys.argv = ["iv66.py"]
        with redirect_stdout(StringIO()):
            assert run() == 0
    finally:
        globals().update(entry_hooks)
        vars(_reference).update(helper_hooks)
        sys.argv = original_argv

def check_cli():
    if not __debug__:
        raise RuntimeError("Explicit IV66 CLI check refuses optimized Python (-O).")
    from contextlib import redirect_stderr, redirect_stdout
    from io import StringIO
    original_argv, original_stdin = sys.argv, sys.stdin
    original_derive, original_checks = globals()["derive_iv66"], globals()["source_self_check"]
    received, checked = [], []

    def capture(value):
        if not __debug__:
            raise RuntimeError("Explicit IV66 CLI capture hook refuses optimized Python (-O).")
        received.append(value)
        return dict(status="unavailable", code="UNAVAILABLE", reason="Explicit CLI harness only.")

    def explicit():
        if not __debug__:
            raise RuntimeError("Explicit IV66 CLI check hook refuses optimized Python (-O).")
        checked.append(True)

    try:
        globals()["derive_iv66"], globals()["source_self_check"] = capture, explicit
        for args, stdin, expected in (([], "", dict(DEFAULT_IV66)), (["{}"], "", {}),
                                       (["-"], '{"q1":-0}', dict(q1=-0.0))):
            sys.argv, sys.stdin = ["iv66.py"] + args, StringIO(stdin)
            output, errors = StringIO(), StringIO()
            with redirect_stdout(output), redirect_stderr(errors):
                assert run() == 0
            assert received[-1] == expected and checked == [] and errors.getvalue() == ""
        assert math.copysign(1., received[-1]["q1"]) == -1.
        before = len(received)
        for args in (["--verify"], ["--self-check", "{}"], ["{}", "{}"], ["--unknown"]):
            sys.argv = ["iv66.py"] + args
            with redirect_stdout(StringIO()), redirect_stderr(StringIO()):
                assert run() == 2
            assert len(received) == before and checked == []
        for text in ("NaN", '{"q1":0,"q1":1}', "{", "{} {}"):
            sys.argv = ["iv66.py", text]
            output = StringIO()
            with redirect_stdout(output):
                assert run() == 0
            assert strict_json(output.getvalue())["code"] == "INVALID_INPUT" and len(received) == before
        globals()["derive_iv66"] = original_derive
        sys.argv = ["iv66.py", "{}"]
        output = StringIO()
        with redirect_stdout(output):
            assert run() == 0
        assert strict_json(output.getvalue())["code"] == "INVALID_INPUT"
        sys.argv = ["iv66.py"]
        output = StringIO()
        with redirect_stdout(output):
            assert run() == 0
        published = strict_json(output.getvalue())
        assert published["status"] == "defined" and len(published["steps"]) == 317
        assert published["texts"]["decoded"] == "ababab"
        try:
            strict_json("NaN")
        except CapstoneFault as error:
            replayed_input = error
        else:
            raise AssertionError("Capture a genuine earlier parser fault.")

        class Reader:
            def read(self):
                if not __debug__:
                    raise RuntimeError("Explicit IV66 foreign-input hook refuses optimized Python (-O).")
                raise replayed_input

        sys.argv, sys.stdin = ["iv66.py", "-"], Reader()
        try:
            run()
        except BaseException as error:
            assert error is replayed_input
        else:
            raise AssertionError("A foreign reader's earlier modeled fault must escape SAME.")
        sys.stdin = original_stdin
        sys.argv = ["iv66.py", "--self-check"]
        with redirect_stdout(StringIO()):
            assert run() == 0
        assert checked == [True]
    finally:
        sys.argv, sys.stdin = original_argv, original_stdin
        globals()["derive_iv66"], globals()["source_self_check"] = original_derive, original_checks


def check_loader_identity():
    if not __debug__:
        raise RuntimeError("Explicit IV66 loader-identity check refuses optimized Python (-O).")
    names = _CACHE_NAMES
    modules = tuple(sys.modules[name] for name in names)
    saved_certificate = globals()["_REFERENCE_CERTIFICATE"]
    assert _load_reference() is _reference
    _reference._dependencies_identity()
    try:
        for name, original in zip(names, modules):
            for unknown in (None, object(), ModuleType(name)):
                sys.modules[name] = unknown
                try:
                    _load_reference()
                except ImportError:
                    assert name in sys.modules and sys.modules[name] is unknown
                else:
                    raise AssertionError("Unknown warm slots, including None, must reject.")
                finally:
                    sys.modules[name] = original
            sys.modules.pop(name)
            try:
                _load_reference()
            except ImportError:
                assert name not in sys.modules
            else:
                raise AssertionError("Deleted warm source must not silently reload.")
            finally:
                sys.modules[name] = original
        # Bootstrap validation must also require declarations BEFORE a new certificate.
        function = _reference._first
        namespace = tuple(vars(_reference).items())
        original_module = function.__module__
        try:
            globals()["_REFERENCE_CERTIFICATE"] = None
            for missing in (False, True):
                if missing:
                    del _reference._first
                else:
                    function.__module__ = "foreign"
                try:
                    _load_reference()
                except ImportError:
                    pass
                else:
                    raise AssertionError("Foreign/missing source declaration must reject before sealing.")
                finally:
                    function.__module__ = original_module
                    vars(_reference).clear()
                    vars(_reference).update(namespace)
        finally:
            globals()["_REFERENCE_CERTIFICATE"] = saved_certificate
        constructor = _reference.CapstoneFault.__init__
        try:
            _reference.CapstoneFault.__init__ = _JsonInputError.__init__
            try:
                _source_identity(_reference, Path(_reference.__file__).resolve(), _reference.__name__)
            except ImportError:
                pass
            else:
                raise AssertionError("The new local fault constructor must match REQUIRED compiled source.")
        finally:
            _reference.CapstoneFault.__init__ = constructor
        original_spec, original_create = importlib.util.spec_from_file_location, importlib.util.module_from_spec
        called = []

        def forbidden_spec(name, path):
            if not __debug__:
                raise RuntimeError("Explicit IV66 cold-incumbent no-spec hook refuses optimized Python (-O).")
            called.append(name)
            raise AssertionError("Cold incumbent rejection must precede ANY new specification.")

        def forbidden_create(spec):
            if not __debug__:
                raise RuntimeError("Explicit IV66 cold-incumbent no-create hook refuses optimized Python (-O).")
            called.append(spec.name)
            raise AssertionError("Cold incumbent rejection must precede ANY new module creation.")

        support, codec, bpe, token = _reference._support, _reference._codec, _reference._bpe, _reference._token
        cases = (
            (support, support.NumericalFault, "__bases__", (ValueError,)),
            (token, token.NumericalFault, "__bases__", (Exception,)),
            (_reference, _reference.CapstoneFault, "__bases__", (type("ForeignNumericalFault", (support.NumericalFault,), {}),)),
            (_reference, _reference, "NumericalFault", token.NumericalFault),
            (bpe, bpe, "NumericalFault", support.NumericalFault),
            (support, support.NumericalFault.__init__.__closure__[0], "cell_contents", token.NumericalFault),
            (token, token.NumericalFault.__init__.__closure__[0], "cell_contents", support.NumericalFault),
            (_reference, _reference.CapstoneFault.__init__.__closure__[0], "cell_contents", support.NumericalFault),
            (_reference, _reference._first, "__defaults__", (None,)),
            (_reference, _reference.CapstoneFault.__init__, "__kwdefaults__", {}),
            (support, support._two_products, "__defaults__", (None, 1)),
            (support, support._softmax, "__defaults__", (False,)),
            (support, support._two_products, "__defaults__", (None, True)),
            (support, support.decoder_trace, "__kwdefaults__", {}),
            (support, support.NumericalFault.__init__, "__defaults__", (None,)),
            (codec, codec.derive_iv39, "__defaults__", (None,)),
            (codec, codec.derive_iv39.__wrapped__, "__kwdefaults__", {}),
            (bpe, bpe.dense_data, "__defaults__", (1,)),
            (token, token.int_array, "__defaults__", (0., 2147483647, "integer array", 32)),
        )
        cases += tuple((module, module, alias, object()) for module, aliases in (
            (_reference, ("importlib", "math", "Path", "sys", "CodeType", "FunctionType", "ModuleType")),
            (support, ("np", "math", "re", "MappingProxyType")),
            (codec, ("importlib", "Path")),
            (bpe, ("importlib", "Path", "MappingProxyType", "np")),
            (token, ("argparse", "wraps", "json", "math", "sys", "MappingProxyType", "np"))) for alias in aliases)
        try:
            for module, subject, attribute, changed in cases:
                original = getattr(subject, attribute)
                try:
                    globals()["_REFERENCE_CERTIFICATE"] = None
                    if module is not _reference:
                        sys.modules.pop(_CACHE_NAMES[0])
                    setattr(subject, attribute, changed)
                    importlib.util.spec_from_file_location, importlib.util.module_from_spec = forbidden_spec, forbidden_create
                    try:
                        _load_reference()
                    except ImportError:
                        assert called == [] and getattr(subject, attribute) is changed
                        assert all(name in sys.modules and sys.modules[name] is incumbent
                            for name, incumbent in zip(_CACHE_NAMES[1:], modules[1:]))
                        if module is _reference:
                            assert sys.modules[_CACHE_NAMES[0]] is _reference
                        else:
                            assert _CACHE_NAMES[0] not in sys.modules
                    else:
                        raise AssertionError("Cold defaults/keyword defaults/foreign dependency must reject with incumbent retained.")
                finally:
                    setattr(subject, attribute, original)
                    importlib.util.spec_from_file_location, importlib.util.module_from_spec = original_spec, original_create
                    for name, incumbent in zip(_CACHE_NAMES, modules):
                        sys.modules[name] = incumbent
                    globals()["_REFERENCE_CERTIFICATE"] = saved_certificate
        finally:
            importlib.util.spec_from_file_location, importlib.util.module_from_spec = original_spec, original_create
        codec = _reference._codec
        assert codec.derive_iv39.__wrapped__.__globals__ is vars(codec)
        assert codec.derive_iv39.__globals__ is vars(_reference._token)
        assert codec._bpe is _reference._bpe and codec._bpe._token is _reference._token
        # Uncached children are bound by object/source, never their incidental name slot.
        child_name = _reference._token.__name__
        present, incumbent = child_name in sys.modules, sys.modules.get(child_name)
        try:
            sys.modules[child_name] = None
            _reference._dependencies_identity()
        finally:
            if present:
                sys.modules[child_name] = incumbent
            else:
                sys.modules.pop(child_name, None)
    finally:
        for name, module in zip(names, modules):
            sys.modules[name] = module
        globals()["_REFERENCE_CERTIFICATE"] = saved_certificate


def check_loader_staging():
    if not __debug__:
        raise RuntimeError("Explicit IV66 loader-staging check refuses optimized Python (-O).")
    original_spec, original_create = importlib.util.spec_from_file_location, importlib.util.module_from_spec
    modules = tuple(sys.modules[name] for name in _CACHE_NAMES)
    certificate = globals()["_REFERENCE_CERTIFICATE"]

    def appearing_spec(name, path):
        if not __debug__:
            raise RuntimeError("Explicit IV66 specification-stage hook refuses optimized Python (-O).")
        result = original_spec(name, path)
        sys.modules[target] = None
        return result

    def appearing_create(spec):
        if not __debug__:
            raise RuntimeError("Explicit IV66 module-create hook refuses optimized Python (-O).")
        result = original_create(spec)
        sys.modules[target] = None
        return result

    try:
        for target in _CACHE_NAMES:
            for phase in ("spec", "create"):
                for name in _CACHE_NAMES:
                    sys.modules.pop(name, None)
                globals()["_REFERENCE_CERTIFICATE"] = None
                importlib.util.spec_from_file_location = appearing_spec if phase == "spec" else original_spec
                importlib.util.module_from_spec = appearing_create if phase == "create" else original_create
                try:
                    _load_reference()
                except ImportError:
                    assert target in sys.modules and sys.modules[target] is None
                    assert all(name == target or name not in sys.modules for name in _CACHE_NAMES)
                else:
                    raise AssertionError("New None incumbents at BOTH prestage phases must survive rejection.")
                finally:
                    importlib.util.spec_from_file_location, importlib.util.module_from_spec = original_spec, original_create
                    for name, module in zip(_CACHE_NAMES, modules):
                        sys.modules[name] = module
                    globals()["_REFERENCE_CERTIFICATE"] = certificate
    finally:
        importlib.util.spec_from_file_location, importlib.util.module_from_spec = original_spec, original_create
        for name, module in zip(_CACHE_NAMES, modules):
            sys.modules[name] = module
        globals()["_REFERENCE_CERTIFICATE"] = certificate


def check_loader_rollback():
    if not __debug__:
        raise RuntimeError("Explicit IV66 loader-rollback check refuses optimized Python (-O).")
    modules = tuple(sys.modules[name] for name in _CACHE_NAMES)
    certificate, original_spec = globals()["_REFERENCE_CERTIFICATE"], importlib.util.spec_from_file_location
    replacement, unknown = object(), MemoryError("IV66 owned loading failure")

    class FailingLoader:
        def __init__(self, actual):
            if not __debug__:
                raise RuntimeError("Explicit IV66 rollback loader wrapper refuses optimized Python (-O).")
            self.actual = actual

        def create_module(self, spec):
            if not __debug__:
                raise RuntimeError("Explicit IV66 rollback-create hook refuses optimized Python (-O).")
            return self.actual.create_module(spec)

        def exec_module(self, module):
            if not __debug__:
                raise RuntimeError("Explicit IV66 rollback-execute hook refuses optimized Python (-O).")
            self.actual.exec_module(module)
            if mutation == "replace":
                sys.modules[target] = replacement
            elif mutation == "none":
                sys.modules[target] = None
            elif mutation == "delete":
                sys.modules.pop(target, None)
            raise unknown

    def failing_spec(name, path):
        if not __debug__:
            raise RuntimeError("Explicit IV66 rollback-spec hook refuses optimized Python (-O).")
        spec = original_spec(name, path)
        if name == target:
            spec.loader = FailingLoader(spec.loader)
        return spec

    try:
        for target in _CACHE_NAMES:
            for mutation in ("keep", "replace", "none", "delete"):
                for name in _CACHE_NAMES:
                    sys.modules.pop(name, None)
                globals()["_REFERENCE_CERTIFICATE"] = None
                importlib.util.spec_from_file_location = failing_spec
                try:
                    _load_reference()
                except BaseException as error:
                    assert error is unknown
                else:
                    raise AssertionError("BaseException must escape and unwind owned cache entries.")
                finally:
                    importlib.util.spec_from_file_location = original_spec
                for name in _CACHE_NAMES:
                    if name == target and mutation == "replace":
                        assert sys.modules[name] is replacement
                    elif name == target and mutation == "none":
                        assert name in sys.modules and sys.modules[name] is None
                    else:
                        assert name not in sys.modules
                for name, module in zip(_CACHE_NAMES, modules):
                    sys.modules[name] = module
                globals()["_REFERENCE_CERTIFICATE"] = certificate
    finally:
        importlib.util.spec_from_file_location = original_spec
        for name, module in zip(_CACHE_NAMES, modules):
            sys.modules[name] = module
        globals()["_REFERENCE_CERTIFICATE"] = certificate


def source_self_check():
    if not __debug__:
        raise RuntimeError("Explicit IV66 checks refuse optimized Python (-O).")
    _reference.source_self_check()
    check_parser()
    check_faults_and_binding()
    check_ordinary_paths()
    check_cli()
    check_loader_identity()
    check_loader_staging()
    check_loader_rollback()


if __name__ == "__main__":
    raise SystemExit(run())
