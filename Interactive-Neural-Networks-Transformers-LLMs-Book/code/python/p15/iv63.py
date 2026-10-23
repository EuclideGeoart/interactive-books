"""IV63 canonical actual producer, bound to owner-adopted A public inventory.

Producer only: no --verify, replay, RN authority or implicit checks. All UNRUN.
"""
import importlib.util
import json
import math
from pathlib import Path
import sys
from types import FunctionType, ModuleType


def _load_reference():
    name = "_book_iv63_quantization"
    path = str(Path(__file__).resolve().with_name("quantization_reference.py"))
    if name in sys.modules:
        incumbent = sys.modules[name]
        if type(incumbent) is not ModuleType:
            raise ImportError("Unknown IV63 reference cache identity.")
        namespace = incumbent.__dict__
        certificate = namespace.get("_IV63_CERTIFICATE")
        if (type(certificate) is not tuple or len(certificate) != 6
                or certificate[0] is not incumbent or certificate[1] != path
                or type(namespace.get("__file__")) is not str
                or str(Path(namespace["__file__"]).resolve()) != path
                or namespace.get("__spec__") is not certificate[5]
                or str(Path(certificate[5].origin).resolve()) != path):
            raise ImportError("Unknown or incomplete IV63 reference source.")
        for key, function, code in certificate[2]:
            owner, dot, member = key.partition(".")
            actual = namespace.get(owner)
            if dot:
                actual = actual.__dict__.get(member) if isinstance(actual, type) else None
            if (actual is not function or type(function) is not FunctionType or function.__code__ is not code
                    or str(Path(code.co_filename).resolve()) != path):
                raise ImportError("IV63 reference function identity changed.")
        for cache_name, dependency in certificate[3]:
            if cache_name not in sys.modules or sys.modules[cache_name] is not dependency:
                raise ImportError("IV63 reference dependency cache changed.")
        for key, owned_object in certificate[4]:
            if namespace.get(key) is not owned_object:
                raise ImportError("IV63 reference dependency alias changed.")
        support = namespace["_support"]
        incumbent._module_identity(support, str(Path(path).with_name("decoder_reference.py")))
        return incumbent
    spec = importlib.util.spec_from_file_location(name, path)
    if name in sys.modules:
        raise ImportError("IV63 reference identity appeared during specification creation.")
    if spec is None or spec.loader is None:
        raise ImportError("Cannot load adjacent IV63 reference.")
    staged = importlib.util.module_from_spec(spec)
    if name in sys.modules:
        raise ImportError("IV63 reference identity appeared during module creation.")
    transaction = [(name, staged)]
    staged._IV63_TRANSACTION = transaction
    sys.modules[name] = staged
    try:
        spec.loader.exec_module(staged)
        if name not in sys.modules or sys.modules[name] is not staged:
            raise ImportError("IV63 reference identity changed during loading.")
        functions = tuple((key, item, item.__code__) for key, item in staged.__dict__.items()
                          if type(item) is FunctionType and item.__module__ == name)
        functions += tuple(("_Capture." + key, staged._Capture.__dict__[key], staged._Capture.__dict__[key].__code__)
                           for key in ("__init__", "add"))
        dependencies = (("_book_iv63_generic59", staged._support),)
        aliases = tuple((key, staged.__dict__[key]) for key in
                        ("_support", "NumericalFault", "_freeze", "quantization_trace",
                         "DEFAULT_IV63", "_Capture", "_FIELDS", "_COUNT_FIELDS", "_SCALE_UNDERFLOW"))
        staged._IV63_CERTIFICATE = (staged, path, functions, dependencies, aliases, spec)
        staged._module_identity(staged, path)
        staged.__dict__.pop("_IV63_TRANSACTION", None)
        return staged
    except BaseException:
        # Roll back only identities created here that are STILL ours, in reverse.
        for cache_name, owned_object in reversed(transaction):
            if cache_name in sys.modules and sys.modules[cache_name] is owned_object:
                del sys.modules[cache_name]
        raise


_reference = _load_reference()
NumericalFault = _reference.NumericalFault
DEFAULT_IV63 = _reference.DEFAULT_IV63
quantization_state = _reference.quantization_state
quantization_trace = _reference.quantization_trace
round_ties_to_even = _reference.round_ties_to_even
evaluate_quantization = _reference.evaluate_quantization


class _JsonInputError(ValueError):
    """Only local parser admission failures are declared known errors."""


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


_JSON_PARSE_CODES = (json.JSONDecoder.decode.__code__, json.JSONDecoder.raw_decode.__code__)
_JSON_DECODE = json.JSONDecoder(parse_int=_integer, parse_float=_real,
                                parse_constant=_constant, object_pairs_hook=_object).decode


def strict_json(text):
    try:
        return _JSON_DECODE(text)
    except _JsonInputError as error:
        if type(error) is not _JsonInputError:
            raise
        raise NumericalFault("INVALID_INPUT", str(error)) from error
    except json.JSONDecodeError as error:
        # Only errors raised by the captured ACTUAL parser are syntax faults.
        origin = error.__traceback__
        while origin.tb_next is not None:
            origin = origin.tb_next
        if type(error) is not json.JSONDecodeError or origin.tb_frame.f_code not in _JSON_PARSE_CODES:
            raise
        raise NumericalFault("INVALID_INPUT", "Expected one finite strict JSON value.") from error


def _fault_record(error):
    if type(error) is not NumericalFault:
        raise error
    return _reference._freeze(dict(status="unavailable", code=error.code, reason=error.reason))


def derive_iv63(value):
    """Full replacement input; complete adopted root or owned unavailable3."""
    try:
        trace = quantization_trace()
        evaluated = evaluate_quantization(value, trace, "quantization")
        state, tensors = evaluated["state"], evaluated["tensors"]
        code_max, groups = trace.steps[0]["outputs"]["Q"], trace.steps[0]["outputs"]["groups"]
        indexed = {tensor["id"]: tensor for tensor in tensors}
        counts = indexed["quantization_Counts"]["values"]
        summary = dict(bits=state["bits"], mode=state["mode"], inputFeatures=3, outputFeatures=2,
                       groups=groups, codeMax=code_max, clipped=counts[0], saturated=counts[1],
                       lowEndpoint=counts[2], highEndpoint=counts[3], zeroPointCode=counts[4],
                       expCalls=0, sqrtCalls=0, nativeElementaryCalls=0,
                       frames=len(trace.steps) + 1, tensorCount=len(tensors))
        trace.add("finish", "Save the actual quantizer source graph counts", "output=quantization_reconstructed_Y; counts=quantization_Counts; nativeElementaryCalls=0",
                  "Copy the saved whole-tensor decisions and source graph sizes after all three actual affine paths and all six direct error reductions. Source counts do not measure hardware speed, storage or model quality.",
                  dict(bits=state["bits"], mode=state["mode"], groups=groups, codeMax=code_max), summary)
        texts = dict(evaluated["texts"])
        texts.update(
            tracePolicy="Exact unchanged decoderTrace alias. Empty/duplicate IDs fail before finite operands; the 512-frame cap follows operand capture. Frames are detached finite six-field snapshots. Full raw/domain/prefix preflight precedes the first frame; a positive-span zero-scale fault retains only the actual collector prefix. Every saved frame output is copied to root outputs as frameId_key.",
            summaryPolicy="All sixteen primary summary fields and their finish aliases use VALUE choices, dimensions, decisions or source counts. Raw tensor fields0,1 use VALUE and fields2..11 WORD. Other floating operands/results/copies use WORD including -0; explicitly structural integers use VALUE. Helper output is the very same saved reconstructed_Y TensorRecord in its tensors list. No natives field or empty-native tensor.",
            validationPolicy="SOURCE IMPLEMENTATION ONLY. All checks UNRUN under the human FluxGeo hold: imports, numerical references/oracles, fixture generation, tests, typecheck, build, browser, accessibility, offline and performance. Source inventory requires owner adoption; runtime validation and chapter acceptance remain pending.",
        )
        outputs = dict(summary)
        for step in trace.steps:
            for key, entry in step["outputs"].items():
                alias = step["id"] + "_" + key
                if alias in outputs:
                    raise RuntimeError("IV63 output aliases must be unique.")
                outputs[alias] = entry
        return _reference._freeze(dict(status="defined", outputs=outputs, steps=trace.steps, tensors=tensors, texts=texts))
    except NumericalFault as error:
        return _fault_record(error)


def run():
    """Zero arguments: process argv selects default, full JSON, stdin or check."""
    args = sys.argv[1:]
    if args == ["--self-check"]:
        source_self_check()
        print("IV63 explicit source checks completed.")
        return 0
    if len(args) > 1 or (args and args[0].startswith("--")):
        print("Usage: iv63.py [JSON|-|--self-check]", file=sys.stderr)
        return 2
    try:
        value = dict(DEFAULT_IV63) if not args else strict_json(sys.stdin.read() if args[0] == "-" else args[0])
        result = derive_iv63(value)
    except NumericalFault as error:
        result = _fault_record(error)
    print(json.dumps(result, allow_nan=False))
    return 0


def check_parser():
    if not __debug__:
        raise RuntimeError("Explicit IV63 parser check refuses optimized Python (-O).")
    import struct
    for spelling in ("-0", "-0.0", "-0e0"):
        assert struct.pack(">d", strict_json(spelling)) == struct.pack(">d", -0.0)
    assert strict_json("1" + "0" * 308) == 1e308
    assert strict_json('{"bits":2}') == {"bits": 2.0}
    for source in ("1" + "0" * 309, "9" * 309, "1e309", "NaN", "Infinity", "-Infinity",
                   '{"a":1,"a":2}', '{"a":{"z":0,"z":1}}', "{} {}", "", '{"a":01}'):
        try:
            strict_json(source)
        except NumericalFault as error:
            assert type(error) is NumericalFault and error.code == "INVALID_INPUT"
        else:
            raise AssertionError("Expected local strict JSON fault.")
    global _JSON_DECODE
    saved = _JSON_DECODE
    for unknown in (ValueError("foreign value"), json.JSONDecodeError("foreign JSON", "", 0),
                    MemoryError("resource"), KeyboardInterrupt("interrupt")):
        def injected(text):
            if not __debug__:
                raise RuntimeError("Explicit IV63 parser hook refuses optimized Python (-O).")
            raise unknown
        try:
            _JSON_DECODE = injected
            try:
                strict_json("{}")
            except BaseException as error:
                assert error is unknown
            else:
                raise AssertionError("Unknown parser failures must retain identity.")
        finally:
            _JSON_DECODE = saved


def check_cli():
    if not __debug__:
        raise RuntimeError("Explicit IV63 CLI check refuses optimized Python (-O).")
    import contextlib
    import io
    global derive_iv63
    saved_derive, saved_argv, saved_stdin = derive_iv63, sys.argv, sys.stdin
    seen = []

    def producer(value):
        if not __debug__:
            raise RuntimeError("Explicit IV63 CLI producer hook refuses optimized Python (-O).")
        seen.append(value)
        return dict(status="unavailable", code="INVALID_INPUT", reason="CLI plumbing check only")

    try:
        derive_iv63 = producer
        for args, source, expected in (([], "", dict(DEFAULT_IV63)),
                                        (["{}"], "", {}), (["-"], '{"bits":2}', {"bits": 2.0})):
            sys.argv, sys.stdin = ["iv63.py"] + args, io.StringIO(source)
            output = io.StringIO()
            with contextlib.redirect_stdout(output):
                assert run() == 0
            assert seen[-1] == expected
            assert json.loads(output.getvalue())["reason"] == "CLI plumbing check only"
        for args in (["--verify"], ["{}", "{}"], ["--unknown"]):
            sys.argv = ["iv63.py"] + args
            with contextlib.redirect_stderr(io.StringIO()):
                assert run() == 2
        for args in (["NaN"], ['{"bits":2,"bits":4}']):
            sys.argv = ["iv63.py"] + args
            with contextlib.redirect_stdout(io.StringIO()):
                assert run() == 0
        unknown = ValueError("foreign producer value")

        def foreign(value):
            if not __debug__:
                raise RuntimeError("Explicit IV63 CLI foreign hook refuses optimized Python (-O).")
            raise unknown

        derive_iv63, sys.argv = foreign, ["iv63.py", "{}"]
        try:
            run()
        except ValueError as error:
            assert error is unknown
        else:
            raise AssertionError("Unknown CLI failure must escape unchanged.")
    finally:
        derive_iv63, sys.argv, sys.stdin = saved_derive, saved_argv, saved_stdin
    # Actual semantic and default paths, without the plumbing hook.
    assert derive_iv63({})["status"] == "unavailable"
    assert derive_iv63(dict(DEFAULT_IV63))["status"] == "defined"
    for args, source in (([], ""), (["-"], json.dumps(dict(DEFAULT_IV63))),
                         ([json.dumps(dict(DEFAULT_IV63))], ""), (["{}"], ""), (["NaN"], "")):
        output = io.StringIO()
        try:
            sys.argv, sys.stdin = ["iv63.py"] + args, io.StringIO(source)
            with contextlib.redirect_stdout(output):
                assert run() == 0
            actual = json.loads(output.getvalue())
            assert actual["status"] == ("unavailable" if args in (["{}"], ["NaN"]) else "defined")
        finally:
            sys.argv, sys.stdin = saved_argv, saved_stdin


def check_loader():
    if not __debug__:
        raise RuntimeError("Explicit IV63 loader check refuses optimized Python (-O).")
    name = "_book_iv63_quantization"
    original = sys.modules[name]
    support_name = "_book_iv63_generic59"
    support = sys.modules[support_name]
    saved_spec, saved_create = importlib.util.spec_from_file_location, importlib.util.module_from_spec
    try:
        assert _load_reference() is original
        for incumbent in (None, object(), ModuleType(name)):
            sys.modules[name] = incumbent
            try:
                _load_reference()
            except ImportError:
                assert sys.modules[name] is incumbent
            else:
                raise AssertionError("Unknown/preexisting cache value must be preserved.")
        sys.modules[name] = original
        for incumbent in (None, object()):
            sys.modules[support_name] = incumbent
            try:
                _load_reference()
            except ImportError:
                assert sys.modules[support_name] is incumbent
            else:
                raise AssertionError("Dependency replacement must not be adopted.")
        sys.modules[support_name] = support
        del sys.modules[name]

        def appearing_spec(cache_name, path):
            if not __debug__:
                raise RuntimeError("Explicit IV63 loader spec hook refuses optimized Python (-O).")
            sys.modules[name] = None
            return saved_spec(cache_name, path)

        importlib.util.spec_from_file_location = appearing_spec
        try:
            _load_reference()
        except ImportError:
            assert name in sys.modules and sys.modules[name] is None
        else:
            raise AssertionError("Creation-phase incumbent must prevent staging.")
        importlib.util.spec_from_file_location = saved_spec
        del sys.modules[name]

        def appearing_module(spec):
            if not __debug__:
                raise RuntimeError("Explicit IV63 loader creation hook refuses optimized Python (-O).")
            module = saved_create(spec)
            sys.modules[name] = None
            return module

        importlib.util.module_from_spec = appearing_module
        try:
            _load_reference()
        except ImportError:
            assert name in sys.modules and sys.modules[name] is None
        else:
            raise AssertionError("Module creation incumbent must prevent staging.")
        importlib.util.module_from_spec = saved_create
        del sys.modules[name]
        # These hooks model our transaction only; no foreign identity is removed.
        for disposition in ("owned", "none", "replacement", "deleted", "preexisting", "root_none", "root_deleted"):
            for unknown in (ValueError("load value"), json.JSONDecodeError("load JSON", "", 0),
                            MemoryError("load resource"), KeyboardInterrupt("load interrupt")):
                sys.modules.pop(name, None)
                if disposition == "preexisting":
                    sys.modules[support_name] = support
                else:
                    sys.modules.pop(support_name, None)
                replacement = object()

                class FailingLoader:
                    def create_module(self, spec):
                        if not __debug__:
                            raise RuntimeError("Explicit IV63 failure creation hook refuses optimized Python (-O).")
                        return None

                    def exec_module(self, module):
                        if not __debug__:
                            raise RuntimeError("Explicit IV63 failure execution hook refuses optimized Python (-O).")
                        if disposition != "preexisting":
                            child = ModuleType(support_name)
                            module._IV63_TRANSACTION.append((support_name, child))
                            sys.modules[support_name] = child
                            if disposition == "none":
                                sys.modules[support_name] = None
                            elif disposition == "replacement":
                                sys.modules[support_name] = replacement
                            elif disposition == "deleted":
                                del sys.modules[support_name]
                        if disposition == "root_none":
                            sys.modules[name] = None
                        elif disposition == "root_deleted":
                            del sys.modules[name]
                        raise unknown

                def failing_spec(cache_name, path):
                    if not __debug__:
                        raise RuntimeError("Explicit IV63 failure spec hook refuses optimized Python (-O).")
                    return saved_spec(cache_name, path, loader=FailingLoader())

                importlib.util.spec_from_file_location = failing_spec
                try:
                    _load_reference()
                except BaseException as error:
                    assert error is unknown
                    if disposition == "root_none":
                        assert name in sys.modules and sys.modules[name] is None
                    else:
                        assert name not in sys.modules
                    if disposition == "none":
                        assert support_name in sys.modules and sys.modules[support_name] is None
                    elif disposition == "replacement":
                        assert sys.modules[support_name] is replacement
                    elif disposition == "preexisting":
                        assert sys.modules[support_name] is support
                    else:
                        assert support_name not in sys.modules
                else:
                    raise AssertionError("Owned transaction must preserve unknown exception identity.")
    finally:
        importlib.util.spec_from_file_location, importlib.util.module_from_spec = saved_spec, saved_create
        sys.modules[name], sys.modules[support_name] = original, support


def check_loader_support():
    if not __debug__:
        raise RuntimeError("Explicit IV63 support-loader check refuses optimized Python (-O).")
    name, support_name = "_book_iv63_quantization", "_book_iv63_generic59"
    original, support = sys.modules[name], sys.modules[support_name]
    saved_spec, saved_create = importlib.util.spec_from_file_location, importlib.util.module_from_spec
    saved_capture, saved_capture_code = original._Capture.add, original._Capture.add.__code__
    saved_numeric, saved_file = support._numeric, support.__file__

    def foreign_method(self, stage, inputs, outputs):
        if not __debug__:
            raise RuntimeError("Explicit IV63 code-identity hook refuses optimized Python (-O).")
        raise AssertionError("A substituted capture method must never be invoked.")

    try:
        original._Capture.add = foreign_method
        try:
            _load_reference()
        except ImportError:
            pass
        else:
            raise AssertionError("Class method identities belong to the cache certificate.")
        original._Capture.add = saved_capture
        saved_capture.__code__ = foreign_method.__code__
        try:
            _load_reference()
        except ImportError:
            pass
        else:
            raise AssertionError("The same function with replaced code must be rejected.")
        saved_capture.__code__ = saved_capture_code
        support._numeric = foreign_method
        try:
            _load_reference()
        except ImportError:
            pass
        else:
            raise AssertionError("Reachable generic trace functions are code-certified.")
        support._numeric = saved_numeric
        support.__file__ = str(Path(saved_file).with_name("iv63.py"))
        try:
            _load_reference()
        except ImportError:
            pass
        else:
            raise AssertionError("Resolved actual source file identity must match.")
        support.__file__ = saved_file
        for phase in ("spec", "creation"):
            sys.modules.pop(support_name, None)

            def appearing_spec(cache_name, path):
                if not __debug__:
                    raise RuntimeError("Explicit IV63 support spec hook refuses optimized Python (-O).")
                result = saved_spec(cache_name, path)
                sys.modules[support_name] = None
                return result

            def appearing_module(spec):
                if not __debug__:
                    raise RuntimeError("Explicit IV63 support creation hook refuses optimized Python (-O).")
                result = saved_create(spec)
                sys.modules[support_name] = None
                return result

            if phase == "spec":
                importlib.util.spec_from_file_location = appearing_spec
            else:
                importlib.util.module_from_spec = appearing_module
            try:
                original._load_support()
            except ImportError:
                assert support_name in sys.modules and sys.modules[support_name] is None
            else:
                raise AssertionError("Support-loader incumbents must not be overwritten.")
            importlib.util.spec_from_file_location, importlib.util.module_from_spec = saved_spec, saved_create
        sys.modules.pop(name, None)
        sys.modules.pop(support_name, None)
        cold = _load_reference()
        assert cold is sys.modules[name] and cold is not original
        assert cold._support is sys.modules[support_name] and cold._support is not support
        assert cold.evaluate_quantization(dict(cold.DEFAULT_IV63), cold.quantization_trace(), "cold")["output"]["values"] == [-3, -1]
    finally:
        original._Capture.add = saved_capture
        saved_capture.__code__ = saved_capture_code
        support._numeric, support.__file__ = saved_numeric, saved_file
        importlib.util.spec_from_file_location, importlib.util.module_from_spec = saved_spec, saved_create
        sys.modules[name], sys.modules[support_name] = original, support


def check_root():
    if not __debug__:
        raise RuntimeError("Explicit IV63 root check refuses optimized Python (-O).")
    import struct
    default = dict(DEFAULT_IV63)
    zero = dict(default, **{key: -0.0 for key in _reference._FIELDS[3:9]})
    for value, frames, tensors, outputs in ((default, 67, 66, 315), (zero, 66, 62, 288),
            (dict(default, mode=1), 71, 77, 327),
            (dict(default, mode=1, w01=0.0, w11=0.0, w21=0.0), 70, 73, 312),
            (dict(zero, mode=1), 69, 69, 297)):
        result = derive_iv63(value)
        assert list(result) == ["status", "outputs", "steps", "tensors", "texts"] and result["status"] == "defined"
        assert len(result["steps"]) == frames and len(result["tensors"]) == tensors and len(result["outputs"]) == outputs
        assert len(result["texts"]) == 23
        summary_keys = ["bits", "mode", "inputFeatures", "outputFeatures", "groups", "codeMax", "clipped", "saturated", "lowEndpoint", "highEndpoint", "zeroPointCode", "expCalls", "sqrtCalls", "nativeElementaryCalls", "frames", "tensorCount"]
        assert list(result["outputs"])[:16] == summary_keys
        assert result["steps"][-1]["id"] == "finish" and list(result["steps"][-1]["outputs"]) == summary_keys
        aliases = [step["id"] + "_" + key for step in result["steps"] for key in step["outputs"]]
        assert list(result["outputs"])[16:] == aliases
        for step in result["steps"]:
            for key, entry in step["outputs"].items():
                assert struct.pack(">d", result["outputs"][step["id"] + "_" + key]) == struct.pack(">d", entry)
        assert result["outputs"]["frames"] == frames and result["outputs"]["tensorCount"] == tensors
        assert [result["outputs"][key] for key in ("expCalls", "sqrtCalls", "nativeElementaryCalls")] == [0, 0, 0]
        assert "natives" not in result
    result = derive_iv63(default)
    indexed = {tensor["id"]: tensor for tensor in result["tensors"]}
    assert indexed["quantization_reconstructed_Y"]["values"] == [-3, -1]
    assert indexed["quantization_weight_total_Summary"]["values"] == [0.375, 0.5]
    assert indexed["quantization_output_total_Summary"]["values"] == [2.25, 1.5]
    tiny = float.fromhex("0x0.0000000000001p-1022")
    for value, code, reason in (({}, "INVALID_INPUT", "state must have exactly bits, mode, clip, w00, w01, w10, w11, w20, w21, x0, x1, x2 as own fields."),
            (dict(default, bits=0, x2=True), "NONFINITE", "state.x2 must be finite."),
            (dict(zero, w20=tiny), "UNAVAILABLE", _reference._SCALE_UNDERFLOW)):
        result = derive_iv63(value)
        assert list(result) == ["status", "code", "reason"] and result == dict(status="unavailable", code=code, reason=reason)


def source_self_check():
    if not __debug__:
        raise RuntimeError("Explicit IV63 aggregate refuses optimized Python (-O).")
    _reference.check_mechanism()
    _reference.check_guards()
    _reference.check_public()
    _reference.check_trace()
    _reference.check_capture_storage_callbacks()
    _reference.check_fault_prefixes()
    check_root()
    check_parser()
    check_cli()
    check_loader()
    check_loader_support()


if __name__ == "__main__":
    raise SystemExit(run())
