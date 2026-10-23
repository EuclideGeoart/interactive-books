"""IV64 canonical independent producer with signed complete public binding.

No verifier, implicit self-check or timer. All executable checks remain UNRUN.
"""
import importlib.util
import json
import math
from pathlib import Path
import sys
from types import FunctionType, ModuleType


def _load_reference():
    name = "_book_iv64_systems"
    path = str(Path(__file__).resolve().with_name("systems_reference.py"))
    if name in sys.modules:
        incumbent = sys.modules[name]
        if type(incumbent) is not ModuleType:
            raise ImportError("Unknown IV64 reference cache identity.")
        namespace = incumbent.__dict__
        certificate = namespace.get("_IV64_CERTIFICATE")
        if (type(certificate) is not tuple or len(certificate) != 6
                or certificate[0] is not incumbent or certificate[1] != path
                or type(namespace.get("__file__")) is not str
                or str(Path(namespace["__file__"]).resolve()) != path
                or namespace.get("__spec__") is not certificate[5]
                or type(certificate[5].origin) is not str
                or str(Path(certificate[5].origin).resolve()) != path):
            raise ImportError("Unknown or incomplete IV64 reference source.")
        for key, function, code in certificate[2]:
            owner, dot, member = key.partition(".")
            actual = namespace.get(owner)
            if dot:
                actual = actual.__dict__.get(member) if isinstance(actual, type) else None
            if (actual is not function or type(function) is not FunctionType or function.__code__ is not code
                    or str(Path(code.co_filename).resolve()) != path):
                raise ImportError("IV64 reference function identity changed.")
        for cache_name, dependency in certificate[3]:
            if cache_name not in sys.modules or sys.modules[cache_name] is not dependency:
                raise ImportError("IV64 reference dependency cache changed.")
        for key, owned_object in certificate[4]:
            if namespace.get(key) is not owned_object:
                raise ImportError("IV64 reference alias changed.")
        incumbent._module_identity(namespace["_support"], str(Path(path).with_name("decoder_reference.py")))
        return incumbent
    spec = importlib.util.spec_from_file_location(name, path)
    if name in sys.modules:
        raise ImportError("IV64 reference appeared during specification creation.")
    if spec is None or spec.loader is None:
        raise ImportError("Cannot load adjacent IV64 reference.")
    staged = importlib.util.module_from_spec(spec)
    if name in sys.modules:
        raise ImportError("IV64 reference appeared during module creation.")
    transaction = [(name, staged)]
    staged._IV64_TRANSACTION = transaction
    sys.modules[name] = staged
    try:
        spec.loader.exec_module(staged)
        if name not in sys.modules or sys.modules[name] is not staged:
            raise ImportError("IV64 reference changed during loading.")
        functions = tuple((key, item, item.__code__) for key, item in staged.__dict__.items()
                          if type(item) is FunctionType and item.__module__ == name)
        functions += tuple(("_Capture." + key, staged._Capture.__dict__[key], staged._Capture.__dict__[key].__code__)
                           for key in ("__init__", "add"))
        aliases = tuple((key, staged.__dict__[key]) for key in
                        ("_support", "NumericalFault", "_freeze", "systems_trace", "DEFAULT_IV64",
                         "_Capture", "_FIELDS", "_BOUNDS", "_COUNT_METADATA", "_PARAMETER_NAMES", "_TEXTS"))
        staged._IV64_CERTIFICATE = (staged, path, functions,
                                   (("_book_iv64_generic59", staged._support),), aliases, spec)
        staged._module_identity(staged, path)
        staged.__dict__.pop("_IV64_TRANSACTION", None)
        return staged
    except BaseException:
        for cache_name, owned_object in reversed(transaction):
            if cache_name in sys.modules and sys.modules[cache_name] is owned_object:
                del sys.modules[cache_name]
        raise


_reference = _load_reference()
NumericalFault = _reference.NumericalFault
DEFAULT_IV64 = _reference.DEFAULT_IV64
systems_state = _reference.systems_state
systems_trace = _reference.systems_trace
evaluate_systems = _reference.evaluate_systems
toy_inspection = _reference.toy_inspection
_KNOWN_CODES = ("INVALID_INPUT", "SHAPE_MISMATCH", "NONFINITE", "UNSUPPORTED_SIZE", "FULLY_MASKED_ROW", "UNAVAILABLE")


class _JsonInputError(ValueError):
    """Local parser admission failure only."""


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


_JSON_ERROR = json.JSONDecodeError
_JSON_PARSE_CODES = (json.JSONDecoder.decode.__code__, json.JSONDecoder.raw_decode.__code__)
_JSON_LOCAL_CODES = (_integer.__code__, _real.__code__, _constant.__code__, _object.__code__)
_JSON_DECODE = json.JSONDecoder(parse_int=_integer, parse_float=_real,
                                parse_constant=_constant, object_pairs_hook=_object).decode


def strict_json(text):
    try:
        return _JSON_DECODE(text)
    except (_JsonInputError, _JSON_ERROR) as error:
        origin = error.__traceback__
        while origin.tb_next is not None:
            origin = origin.tb_next
        if type(error) is _JsonInputError and origin.tb_frame.f_code in _JSON_LOCAL_CODES:
            raise NumericalFault("INVALID_INPUT", str(error)) from error
        if type(error) is _JSON_ERROR and origin.tb_frame.f_code in _JSON_PARSE_CODES:
            raise NumericalFault("INVALID_INPUT", "Expected one finite strict JSON value.") from error
        raise


def _fault_record(error):
    if (type(error) is not NumericalFault or type(error.code) is not str
            or error.code not in _KNOWN_CODES or type(error.reason) is not str):
        raise error
    return _reference._freeze(dict(status="unavailable", code=error.code, reason=error.reason))


def derive_iv64(value):
    """Complete adopted root, with every actual frame-output alias retained."""
    try:
        trace = systems_trace()
        evaluated = evaluate_systems(value, trace, "systems")
        tensors, texts = evaluated["tensors"], evaluated["texts"]
        summary = dict(evaluated["summary"], frames=len(trace.steps) + 1, tensorCount=len(tensors))
        trace.add("finish", "Retain resource counts and real untimed toy correctness separately",
            "summary=copied saved analytical counts and toy checksums; frames=helperFrames+1; tensorCount=saved tensors length",
            "All eleven raw fields and the prefix passed before any frame. Analytical integers describe the disclosed hypothetical model. Toy checksum words come from two independent actual one-run previews. No clock, duration, throughput, native elementary function or runtime validation is implied.",
            dict(oneRowChecksum=evaluated["summary"]["oneRowChecksum"], threeRowChecksum=evaluated["summary"]["threeRowChecksum"],
                 frames=summary["frames"], tensorCount=summary["tensorCount"]), summary)
        outputs = dict(summary)
        for step in trace.steps:
            for key, item in step["outputs"].items():
                alias = step["id"] + "_" + key
                if alias in outputs:
                    raise RuntimeError("IV64 output aliases must be unique.")
                outputs[alias] = item
        return _reference._freeze(dict(status="defined", outputs=outputs, steps=trace.steps, tensors=tensors, texts=texts))
    except NumericalFault as error:
        return _fault_record(error)


def run():
    """Zero arguments: process argv chooses default, replacement JSON, stdin/check."""
    args = sys.argv[1:]
    if args == ["--self-check"]:
        source_self_check()
        print("IV64 explicit source checks completed; runtime acceptance is separate.")
        return 0
    if len(args) > 1 or (args and args[0].startswith("--")):
        print("Usage: iv64.py [JSON|-|--self-check]", file=sys.stderr)
        return 2
    try:
        value = dict(DEFAULT_IV64) if not args else strict_json(sys.stdin.read() if args[0] == "-" else args[0])
        result = derive_iv64(value)
    except NumericalFault as error:
        result = _fault_record(error)
    print(json.dumps(result, allow_nan=False))
    return 0


def check_parser():
    if not __debug__:
        raise RuntimeError("Explicit IV64 parser check refuses optimized Python (-O).")
    import struct
    for source in ("-0", "-0.0", "-0e0"):
        assert struct.pack(">d", strict_json(source)) == struct.pack(">d", -0.0)
    assert strict_json("1" + "0" * 308) == 1e308
    assert strict_json('{"D":-0}') == {"D": -0.0}
    for source in ("1" + "0" * 309, "9" * 309, "1e309", "NaN", "Infinity", "-Infinity",
                   '{"B":1,"B":2}', '{"a":{"x":0,"x":1}}', "{} {}", "", '{"B":01}'):
        try:
            strict_json(source)
        except NumericalFault as error:
            assert type(error) is NumericalFault and error.code == "INVALID_INPUT"
        else:
            raise AssertionError("Local strict JSON admission must reject this input.")
    global _JSON_DECODE
    original = _JSON_DECODE

    class JsonSubtype(_JSON_ERROR):
        pass

    class LocalSubtype(_JsonInputError):
        pass

    for unknown in (ValueError("foreign value"), _JSON_ERROR("foreign syntax", "", 0),
                    _JsonInputError("foreign local-shaped error"), JsonSubtype("subtype", "", 0),
                    LocalSubtype("subtype"), MemoryError("resource"), KeyboardInterrupt("interrupt")):
        def injected(text):
            if not __debug__:
                raise RuntimeError("Explicit IV64 parser hook refuses optimized Python (-O).")
            raise unknown

        try:
            _JSON_DECODE = injected
            try:
                strict_json("{}")
            except BaseException as error:
                assert error is unknown
            else:
                raise AssertionError("Foreign parser error or subtype must retain identity.")
        finally:
            _JSON_DECODE = original


def check_faults():
    if not __debug__:
        raise RuntimeError("Explicit IV64 fault check refuses optimized Python (-O).")
    global evaluate_systems
    original = evaluate_systems

    class FaultSubtype(NumericalFault):
        pass

    for unknown in (NumericalFault("FOREIGN", "unknown code"), FaultSubtype("INVALID_INPUT", "subtype"),
                    ValueError("programmer"), MemoryError("resource"), KeyboardInterrupt("interrupt")):
        def foreign(value, trace, prefix):
            if not __debug__:
                raise RuntimeError("Explicit IV64 fault hook refuses optimized Python (-O).")
            raise unknown

        try:
            evaluate_systems = foreign
            try:
                derive_iv64(dict(DEFAULT_IV64))
            except BaseException as error:
                assert error is unknown
            else:
                raise AssertionError("Unknown code/class must escape before public conversion.")
        finally:
            evaluate_systems = original
    defined = derive_iv64(dict(DEFAULT_IV64))
    assert tuple(defined) == ("status", "outputs", "steps", "tensors", "texts") and defined["status"] == "defined"
    assert derive_iv64({})["code"] == "INVALID_INPUT"
    assert derive_iv64(dict(DEFAULT_IV64, B=0, kvBits=float("nan")))["code"] == "NONFINITE"


def check_cli():
    if not __debug__:
        raise RuntimeError("Explicit IV64 CLI check refuses optimized Python (-O).")
    import contextlib
    import io
    global derive_iv64, source_self_check
    saved_derive, saved_check, saved_argv, saved_stdin = derive_iv64, source_self_check, sys.argv, sys.stdin
    seen, checked = [], []

    def producer(value):
        if not __debug__:
            raise RuntimeError("Explicit IV64 CLI producer hook refuses optimized Python (-O).")
        seen.append(value)
        return dict(status="unavailable", code="UNAVAILABLE", reason="CLI plumbing only")

    def aggregate():
        if not __debug__:
            raise RuntimeError("Explicit IV64 CLI aggregate hook refuses optimized Python (-O).")
        checked.append(True)

    def foreign(value):
        if not __debug__:
            raise RuntimeError("Explicit IV64 CLI failure hook refuses optimized Python (-O).")
        raise unknown

    try:
        derive_iv64, source_self_check = producer, aggregate
        for args, source, expected in (([], "", dict(DEFAULT_IV64)), (["{}"], "", {}),
                                      (["-"], '{"D":0}', {"D": 0.0})):
            sys.argv, sys.stdin = ["iv64.py"] + args, io.StringIO(source)
            output = io.StringIO()
            with contextlib.redirect_stdout(output):
                assert run() == 0
            assert seen[-1] == expected and checked == []
            assert json.loads(output.getvalue())["reason"] == "CLI plumbing only"
        sys.argv = ["iv64.py", "--self-check"]
        with contextlib.redirect_stdout(io.StringIO()):
            assert run() == 0
        assert checked == [True]
        for args in (["--verify"], ["--unknown"], ["{}", "{}"], ["--self-check", "{}"]):
            sys.argv = ["iv64.py"] + args
            with contextlib.redirect_stderr(io.StringIO()):
                assert run() == 2
        for args in (["NaN"], ['{"B":1,"B":2}']):
            sys.argv = ["iv64.py"] + args
            output = io.StringIO()
            with contextlib.redirect_stdout(output):
                assert run() == 0
            assert json.loads(output.getvalue())["code"] == "INVALID_INPUT"
        unknown = ValueError("foreign CLI producer")
        derive_iv64, sys.argv = foreign, ["iv64.py", "{}"]
        try:
            run()
        except BaseException as error:
            assert error is unknown
        else:
            raise AssertionError("Unknown CLI producer failure must retain identity.")
        derive_iv64 = saved_derive
        default_json = json.dumps(dict(DEFAULT_IV64))
        for args, source, code in (([], "", None), ([default_json], "", None),
                                   (["-"], default_json, None), (["{}"], "", "INVALID_INPUT"),
                                   (["NaN"], "", "INVALID_INPUT")):
            sys.argv, sys.stdin = ["iv64.py"] + args, io.StringIO(source)
            output = io.StringIO()
            with contextlib.redirect_stdout(output):
                assert run() == 0
            result = json.loads(output.getvalue())
            if code is None:
                assert tuple(result) == ("status", "outputs", "steps", "tensors", "texts") and result["status"] == "defined"
                assert result["outputs"]["totalMAC"] == 1568 and result["outputs"]["frames"] == 79
            else:
                assert tuple(result) == ("status", "code", "reason") and result["code"] == code
    finally:
        derive_iv64, source_self_check, sys.argv, sys.stdin = saved_derive, saved_check, saved_argv, saved_stdin


def check_loader():
    if not __debug__:
        raise RuntimeError("Explicit IV64 loader check refuses optimized Python (-O).")
    name, support_name = "_book_iv64_systems", "_book_iv64_generic59"
    original, support = sys.modules[name], sys.modules[support_name]
    saved_state, saved_state_code = original.systems_state, original.systems_state.__code__
    saved_capture, saved_capture_code = original._Capture.add, original._Capture.add.__code__
    saved_inspect, saved_inspect_code = original.toy_inspection, original.toy_inspection.__code__
    saved_numeric, saved_file, saved_spec = support._numeric, support.__file__, support.__spec__
    saved_fields = original._FIELDS
    saved_texts = original._TEXTS

    def foreign(*args):
        if not __debug__:
            raise RuntimeError("Explicit IV64 foreign code hook refuses optimized Python (-O).")
        raise AssertionError("Foreign function must never execute.")

    try:
        assert _load_reference() is original and original._load_support() is support
        for key, loader, incumbent in ((name, _load_reference, original),
                                        (support_name, original._load_support, support)):
            for unknown in (None, object(), ModuleType(key)):
                sys.modules[key] = unknown
                try:
                    loader()
                except ImportError:
                    assert key in sys.modules and sys.modules[key] is unknown
                else:
                    raise AssertionError("All unknown incumbents, including None, must be preserved.")
                finally:
                    sys.modules[key] = incumbent
        for replacement in (None, ModuleType(support_name)):
            sys.modules[support_name] = replacement
            try:
                _load_reference()
            except ImportError:
                assert sys.modules[support_name] is replacement
            else:
                raise AssertionError("Warm entry must validate the actual dependency cache.")
            finally:
                sys.modules[support_name] = support
        del sys.modules[support_name]
        try:
            _load_reference()
        except ImportError:
            assert support_name not in sys.modules
        else:
            raise AssertionError("A deleted warm dependency cannot silently reload.")
        finally:
            sys.modules[support_name] = support
        original.systems_state = foreign
        try:
            _load_reference()
        except ImportError:
            pass
        else:
            raise AssertionError("Actual declaring function must match.")
        original.systems_state = saved_state
        original.toy_inspection = foreign
        try:
            _load_reference()
        except ImportError:
            pass
        else:
            raise AssertionError("New inspection declaration must match its certificate.")
        original.toy_inspection = saved_inspect
        saved_inspect.__code__ = foreign.__code__
        try:
            _load_reference()
        except ImportError:
            pass
        else:
            raise AssertionError("Inspection code identity must match even on the same function.")
        saved_inspect.__code__ = saved_inspect_code
        saved_state.__code__ = foreign.__code__
        try:
            _load_reference()
        except ImportError:
            pass
        else:
            raise AssertionError("The same function with different code must fail identity.")
        saved_state.__code__ = saved_state_code
        original._Capture.add = foreign
        try:
            _load_reference()
        except ImportError:
            pass
        else:
            raise AssertionError("Private capture class method must match.")
        original._Capture.add = saved_capture
        saved_capture.__code__ = foreign.__code__
        try:
            _load_reference()
        except ImportError:
            pass
        else:
            raise AssertionError("Private capture method code must match.")
        saved_capture.__code__ = saved_capture_code
        support._numeric = foreign
        try:
            _load_reference()
        except ImportError:
            pass
        else:
            raise AssertionError("Reachable readonly generic function must match.")
        support._numeric = saved_numeric
        support.__file__ = str(Path(saved_file).with_name("iv64.py"))
        try:
            _load_reference()
        except ImportError:
            pass
        else:
            raise AssertionError("Resolved actual support source path must match.")
        support.__file__ = saved_file
        support.__spec__ = None
        try:
            _load_reference()
        except ImportError:
            pass
        else:
            raise AssertionError("Actual support specification must match.")
        support.__spec__ = saved_spec
        original._FIELDS = tuple(reversed(saved_fields))
        try:
            _load_reference()
        except ImportError:
            pass
        else:
            raise AssertionError("Captured dependency aliases must match.")
        original._FIELDS = saved_fields
        original._TEXTS = dict(saved_texts)
        try:
            _load_reference()
        except ImportError:
            pass
        else:
            raise AssertionError("Adopted metadata aliases must retain their actual identity.")
    finally:
        original.systems_state, saved_state.__code__ = saved_state, saved_state_code
        original._Capture.add, saved_capture.__code__ = saved_capture, saved_capture_code
        original._FIELDS = saved_fields
        original._TEXTS = saved_texts
        original.toy_inspection, saved_inspect.__code__ = saved_inspect, saved_inspect_code
        support._numeric, support.__file__, support.__spec__ = saved_numeric, saved_file, saved_spec
        sys.modules[name], sys.modules[support_name] = original, support


def check_loader_staging():
    if not __debug__:
        raise RuntimeError("Explicit IV64 staging check refuses optimized Python (-O).")
    name, support_name = "_book_iv64_systems", "_book_iv64_generic59"
    original, support = sys.modules[name], sys.modules[support_name]
    saved_spec, saved_create = importlib.util.spec_from_file_location, importlib.util.module_from_spec

    def appearing_spec(cache_name, path):
        if not __debug__:
            raise RuntimeError("Explicit IV64 specification hook refuses optimized Python (-O).")
        spec = saved_spec(cache_name, path)
        sys.modules[target] = None
        return spec

    def appearing_create(spec):
        if not __debug__:
            raise RuntimeError("Explicit IV64 creation hook refuses optimized Python (-O).")
        module = saved_create(spec)
        sys.modules[target] = None
        return module

    try:
        for target, loader in ((name, _load_reference), (support_name, original._load_support)):
            for phase in ("spec", "creation"):
                sys.modules.pop(target, None)
                importlib.util.spec_from_file_location = appearing_spec if phase == "spec" else saved_spec
                importlib.util.module_from_spec = appearing_create if phase == "creation" else saved_create
                try:
                    loader()
                except ImportError:
                    assert target in sys.modules and sys.modules[target] is None
                else:
                    raise AssertionError("Prestage incumbents must be preserved after BOTH phases.")
                finally:
                    importlib.util.spec_from_file_location, importlib.util.module_from_spec = saved_spec, saved_create
                    sys.modules[name], sys.modules[support_name] = original, support
    finally:
        importlib.util.spec_from_file_location, importlib.util.module_from_spec = saved_spec, saved_create
        sys.modules[name], sys.modules[support_name] = original, support


def check_loader_rollback():
    if not __debug__:
        raise RuntimeError("Explicit IV64 rollback check refuses optimized Python (-O).")
    name, support_name = "_book_iv64_systems", "_book_iv64_generic59"
    original, support = sys.modules[name], sys.modules[support_name]
    saved_spec = importlib.util.spec_from_file_location
    replacement, unknown = object(), MemoryError("IV64 loader resource identity")

    class FailingLoader:
        def __init__(self, actual):
            if not __debug__:
                raise RuntimeError("Explicit IV64 loader wrapper refuses optimized Python (-O).")
            self.actual = actual

        def create_module(self, spec):
            if not __debug__:
                raise RuntimeError("Explicit IV64 loader creation hook refuses optimized Python (-O).")
            return self.actual.create_module(spec)

        def exec_module(self, module):
            if not __debug__:
                raise RuntimeError("Explicit IV64 loader execution hook refuses optimized Python (-O).")
            self.actual.exec_module(module)
            if mutation == "replace":
                sys.modules[target] = replacement
            elif mutation == "none":
                sys.modules[target] = None
            elif mutation == "delete":
                sys.modules.pop(target, None)
            raise unknown

    def failing_spec(cache_name, path):
        if not __debug__:
            raise RuntimeError("Explicit IV64 failing-spec hook refuses optimized Python (-O).")
        spec = saved_spec(cache_name, path)
        if cache_name == target:
            spec.loader = FailingLoader(spec.loader)
        return spec

    try:
        for target, loader in ((name, _load_reference), (support_name, original._load_support)):
            for mutation in ("keep", "replace", "none", "delete"):
                for preexisting in (False, True) if target == name else (False,):
                    sys.modules.pop(target, None)
                    if target == name:
                        sys.modules.pop(support_name, None)
                        if preexisting:
                            sys.modules[support_name] = support
                    importlib.util.spec_from_file_location = failing_spec
                    try:
                        loader()
                    except BaseException as error:
                        assert error is unknown
                    else:
                        raise AssertionError("Unknown loader failure must escape unchanged.")
                    finally:
                        importlib.util.spec_from_file_location = saved_spec
                    if mutation == "replace":
                        assert sys.modules[target] is replacement
                    elif mutation == "none":
                        assert target in sys.modules and sys.modules[target] is None
                    else:
                        assert target not in sys.modules
                    if target == name:
                        if preexisting:
                            assert sys.modules[support_name] is support
                        else:
                            assert support_name not in sys.modules
                    sys.modules[name], sys.modules[support_name] = original, support
        sys.modules.pop(name, None)
        sys.modules.pop(support_name, None)
        cold = _load_reference()
        assert cold is sys.modules[name] and cold is not original
        assert cold._support is sys.modules[support_name] and cold._support is not support
        assert cold._first(dict(cold.DEFAULT_IV64), "cold")["three"]["checksum"] == 12
        cold_trace = cold.systems_trace()
        cold_result = cold.evaluate_systems(dict(cold.DEFAULT_IV64), cold_trace, "cold")
        assert len(cold_trace.steps) == 78 and len(cold_result["tensors"]) == 33
        assert cold.toy_inspection(3)["checksum"] == 12
    finally:
        importlib.util.spec_from_file_location = saved_spec
        sys.modules[name], sys.modules[support_name] = original, support


def source_self_check():
    if not __debug__:
        raise RuntimeError("Explicit IV64 entry aggregate refuses optimized Python (-O).")
    _reference.source_self_check()
    check_root()
    check_parser()
    check_faults()
    check_cli()
    check_loader()
    check_loader_staging()
    check_loader_rollback()


def check_root():
    if not __debug__:
        raise RuntimeError("Explicit IV64 root/copy check refuses optimized Python (-O).")
    global systems_trace
    result = derive_iv64(dict(DEFAULT_IV64))
    assert tuple(result) == ("status", "outputs", "steps", "tensors", "texts") and result["status"] == "defined"
    assert (len(result["steps"]), len(result["tensors"]), len(result["outputs"]), len(result["texts"])) == (79, 33, 358, 29)
    finish = result["steps"][-1]
    assert finish["id"] == "finish"
    assert finish["label"] == "Retain resource counts and real untimed toy correctness separately"
    assert tuple(finish["inputs"]) == ("oneRowChecksum", "threeRowChecksum", "frames", "tensorCount")
    assert tuple(result["outputs"])[:31] == tuple(finish["outputs"])
    assert finish["outputs"]["frames"] == 79 and finish["outputs"]["tensorCount"] == 33
    for key, item in finish["outputs"].items():
        _reference._check_words(result["outputs"][key], item)
    expected_aliases = []
    for frame in result["steps"]:
        for key, item in frame["outputs"].items():
            alias = frame["id"] + "_" + key
            expected_aliases.append(alias)
            _reference._check_words(result["outputs"][alias], item)
    assert tuple(result["outputs"])[31:] == tuple(expected_aliases)
    again = derive_iv64(dict(DEFAULT_IV64))
    _reference._check_words(result, again)
    assert result is not again and result["steps"] is not again["steps"]
    for field in ("outputs", "steps", "tensors", "texts"):
        assert result[field] is not again[field]
    for target, key in ((result["outputs"], "totalMAC"), (finish["outputs"], "oneRowChecksum"),
                        (result["tensors"][0]["values"], 0), (result["texts"]["rawFields"], 0)):
        try:
            target[key] = 9
        except TypeError:
            pass
        else:
            raise AssertionError("All root/copy families must remain immutable.")
    for state, frames, tensors, outputs in ((dict(DEFAULT_IV64, D=-0.0), 73, 32, 282),
        (dict(B=4, L=4, T=16, D=8, M=16, Hq=4, Hkv=4, F=32, V=32, weightBits=32, kvBits=32), 112, 33, 614)):
        edge = derive_iv64(state)
        assert (len(edge["steps"]), len(edge["tensors"]), len(edge["outputs"])) == (frames, tensors, outputs)
        assert edge["outputs"]["frames"] == frames and edge["outputs"]["tensorCount"] == tensors
    assert toy_inspection is _reference.toy_inspection
    assert systems_state is _reference.systems_state and systems_trace is _reference.systems_trace
    assert evaluate_systems is _reference.evaluate_systems and DEFAULT_IV64 is _reference.DEFAULT_IV64
    # A deliberately supplied collector can collide; refuse rather than overwrite.
    ordinary_trace = systems_trace

    def colliding_trace():
        if not __debug__:
            raise RuntimeError("Explicit IV64 collision hook refuses optimized Python (-O).")
        trace = ordinary_trace()
        trace.add("systems", "l", "e", "x", {}, dict(dimensions_d=99))
        return trace

    try:
        systems_trace = colliding_trace
        try:
            derive_iv64(dict(DEFAULT_IV64))
        except RuntimeError as error:
            assert str(error) == "IV64 output aliases must be unique."
        else:
            raise AssertionError("Root aliases must not overwrite one another.")
    finally:
        systems_trace = ordinary_trace


if __name__ == "__main__":
    raise SystemExit(run())
