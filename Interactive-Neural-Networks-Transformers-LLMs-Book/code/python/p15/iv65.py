"""IV65 canonical entry: independent scalar FIRST and adopted complete public binding.

SOURCE ONLY; all checks UNRUN. No --verify, implicit self-check or producer import.
"""
import importlib.util
import json
import math
from pathlib import Path
import sys
from types import FunctionType, ModuleType


_CACHE_NAMES = ("_book_iv65_evaluation", "_book_iv65_generic59")


def _load_reference():
    name = "_book_iv65_evaluation"
    path = str(Path(__file__).resolve().with_name("evaluation_reference.py"))
    if name in sys.modules:
        incumbent = sys.modules[name]
        if type(incumbent) is not ModuleType:
            raise ImportError("Unknown IV65 reference cache identity.")
        namespace = incumbent.__dict__
        certificate = namespace.get("_IV65_CERTIFICATE")
        if (type(certificate) is not tuple or len(certificate) != 6
                or certificate[0] is not incumbent or certificate[1] != path
                or type(namespace.get("__file__")) is not str
                or str(Path(namespace["__file__"]).resolve()) != path
                or namespace.get("__spec__") is not certificate[5]
                or certificate[5] is None or type(certificate[5].origin) is not str
                or str(Path(certificate[5].origin).resolve()) != path
                or namespace.get("__name__") != name or certificate[5].name != name):
            raise ImportError("Unknown or incomplete IV65 reference source identity.")
        for key, function, code in certificate[2]:
            if (namespace.get(key) is not function or type(function) is not FunctionType
                    or function.__code__ is not code or function.__globals__ is not namespace
                    or function.__module__ != name or str(Path(code.co_filename).resolve()) != path):
                raise ImportError("IV65 declaring function or code identity changed.")
        for cache_name, dependency in certificate[3]:
            if cache_name not in sys.modules or sys.modules[cache_name] is not dependency:
                raise ImportError("IV65 reference dependency cache identity changed.")
        for key, owned_object in certificate[4]:
            if namespace.get(key) is not owned_object:
                raise ImportError("IV65 reference alias changed.")
        incumbent._module_identity(namespace["_support"], str(Path(path).with_name("decoder_reference.py")))
        return incumbent
    snapshot = tuple((key, key in sys.modules, sys.modules.get(key)) for key in _CACHE_NAMES)
    spec = importlib.util.spec_from_file_location(name, path)
    for key, present, incumbent in snapshot:
        if (key in sys.modules) != present or (present and sys.modules[key] is not incumbent):
            raise ImportError("IV65 cache changed during specification creation.")
    if spec is None or spec.loader is None:
        raise ImportError("Cannot load adjacent IV65 independent reference.")
    staged = importlib.util.module_from_spec(spec)
    for key, present, incumbent in snapshot:
        if (key in sys.modules) != present or (present and sys.modules[key] is not incumbent):
            raise ImportError("IV65 cache changed during module creation.")
    transaction = [(name, staged)]
    staged._IV65_TRANSACTION = transaction
    sys.modules[name] = staged
    try:
        spec.loader.exec_module(staged)
        if name not in sys.modules or sys.modules[name] is not staged:
            raise ImportError("IV65 reference changed during loading.")
        functions = tuple((key, item, item.__code__) for key, item in staged.__dict__.items()
                          if type(item) is FunctionType and item.__module__ == name)
        aliases = tuple((key, staged.__dict__[key]) for key in
                        ("_support", "NumericalFault", "_freeze", "reliability_trace", "DEFAULT_IV65",
                         "_FIELDS", "_LABELS", "_CACHE_NAMES",
                         "math", "sys", "importlib", "Path", "FunctionType", "ModuleType"))
        dependencies = (("_book_iv65_generic59", staged._support), ("math", staged.math),
                        ("sys", staged.sys), ("importlib.util", staged.importlib.util))
        staged._IV65_CERTIFICATE = (staged, path, functions, dependencies, aliases, spec)
        staged._module_identity(staged, path)
        staged._module_identity(staged._support, str(Path(path).with_name("decoder_reference.py")))
        staged.__dict__.pop("_IV65_TRANSACTION", None)
        return staged
    except BaseException:
        for cache_name, owned_object in reversed(transaction):
            if cache_name in sys.modules and sys.modules[cache_name] is owned_object:
                del sys.modules[cache_name]
        raise


_reference = _load_reference()
NumericalFault = _reference.NumericalFault
DEFAULT_IV65 = _reference.DEFAULT_IV65
reliability_state = _reference.reliability_state
reliability_trace = _reference.reliability_trace
evaluate_reliability = _reference.evaluate_reliability
_KNOWN_CODES = ("INVALID_INPUT", "SHAPE_MISMATCH", "NONFINITE", "UNSUPPORTED_SIZE", "FULLY_MASKED_ROW", "UNAVAILABLE")


class _JsonInputError(ValueError):
    """Local strict-JSON admission failure only."""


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
_JSON_DECODE_ORIGINAL = _JSON_DECODE


def strict_json(text):
    try:
        return _JSON_DECODE(text)
    except (_JsonInputError, _JSON_ERROR) as error:
        if _JSON_DECODE is not _JSON_DECODE_ORIGINAL:
            raise
        origin = error.__traceback__
        while origin.tb_next is not None:
            origin = origin.tb_next
        if type(error) is _JsonInputError and origin.tb_frame.f_code in _JSON_LOCAL_CODES:
            raise NumericalFault("INVALID_INPUT", str(error)) from error
        if (type(error) is _JSON_ERROR and error.doc is text
                and origin.tb_frame.f_code in _JSON_PARSE_CODES):
            raise NumericalFault("INVALID_INPUT", "Expected one finite strict JSON value.") from error
        raise


def _fault_record(error):
    if (type(error) is not NumericalFault or type(getattr(error, "code", None)) is not str
            or error.code not in _KNOWN_CODES or type(getattr(error, "reason", None)) is not str):
        raise error
    return _reference._freeze(dict(status="unavailable", code=error.code, reason=error.reason))


def derive_iv65(value):
    """Capture before ANY callback; known faults only, full saved root5."""
    try:
        saved = _reference._first(value, "reliability")
        raw, trace = saved['state'], reliability_trace()
        trace.add('setup', 'Set up six disclosed rubric forecasts', 'raw=[p0,p1,p2,p3,p4,p5,tau,m,blend]; items=6; bins=2',
            'Capture the complete validated state before scoring. These are hand-set forecasts about fixed arithmetic candidates, not generated answers, measured model behavior or a random test sample.',
            dict(raw), dict(raw, itemCount=6, rawInputCount=9, binCount=2))
        evaluated = _reference._project(saved, trace, 'reliability')
        tensors, helper_summary = evaluated['tensors'], evaluated['summary']
        summary = {key: helper_summary[key] for key in ('fullAccuracy', 'fullBrier', 'cleanAccuracy', 'cleanBrier') if key in helper_summary}
        for key, word in helper_summary.items():
            if key not in summary:
                summary[key] = word
        summary['frames'], summary['tensorCount'] = len(trace.steps) + 1, len(tensors)
        trace.add('finish', 'Report the whole saved evaluation and its evidence limits', 'copy defined cohort summaries and descriptive deletion endpoints; omit unavailable metrics',
            'Copy the same complete saved result independently of the selected cursor. Missing clean evidence, empty bins and zero-denominator rates retain their saved reasons. Source frame/tensor counts are not hardware measurements or runtime acceptance.',
            dict(helper_summary), dict(summary))
        texts = dict(evaluated['texts'],
            summaryFields=list(summary),
            graphStages=['Validated raw forecasts', 'Disclosed exposure blend or word copy', 'Saved row decisions and squared errors', 'Full cohort fresh scoring', 'Clean cohort fresh scoring', 'Fixed two-bin calibration', 'Fresh deletion sensitivity'],
            graphTensorIds=[record['id'] for record in tensors],
            tracePolicy='reliabilityTrace is exactly the unchanged decoderTrace alias. Each actual frame captures finite operands and outputs once, snapshots detached plain data and enforces unique nonempty IDs and the512 cap. Root aliases frameId_key copy every saved frame output in frame/key order; they never recompute a metric. No StepRecord.state or invented unexecuted arithmetic is added.',
            rolePolicy='All float arithmetic operands/results/partials/copies, probability/tau/blend raw cells, labelOperand and bin boundaries are WORD. Raw/state/setup m and all item/bin/omission IDs, rubric labels, flags, counts, endpoint IDs, frames and tensorCount are VALUE. All int32 tensor cells are VALUE; Raw m alone is VALUE inside a float64 tensor. Every other float64 cell is WORD. Aliases inherit their source role; exact literal metadata and key order are binding.',
            validationPolicy='SOURCE IMPLEMENTATION ONLY. Every import, test, oracle, canonical parity, syntax/type/build, browser, accessibility and offline check is UNRUN under the human FluxGeo hold. Owner source adoption is separate from runtime validation and acceptance. No V3, native witness, timing or reliability certification is claimed.')
        outputs = dict(summary)
        for step in trace.steps:
            for key, word in step['outputs'].items():
                alias = step['id'] + '_' + key
                if alias in outputs:
                    raise RuntimeError('IV65 output aliases must be unique.')
                outputs[alias] = word
        return _reference._freeze(dict(status='defined', outputs=outputs, steps=trace.steps, tensors=tensors, texts=texts))
    except NumericalFault as error:
        return _fault_record(error)


def run():
    """Zero arguments; argv selects defaults, full replacement JSON, stdin/check."""
    args = sys.argv[1:]
    if args == ["--self-check"]:
        source_self_check()
        print("IV65 explicit source checks completed; owner validation remains separate.")
        return 0
    if len(args) > 1 or (args and args[0].startswith("--")):
        print("Usage: iv65.py [JSON|-|--self-check]", file=sys.stderr)
        return 2
    try:
        value = dict(DEFAULT_IV65) if not args else strict_json(sys.stdin.read() if args[0] == "-" else args[0])
        result = derive_iv65(value)
    except NumericalFault as error:
        result = _fault_record(error)
    print(json.dumps(result, allow_nan=False))
    return 0


def check_parser():
    if not __debug__:
        raise RuntimeError("Explicit IV65 parser check refuses optimized Python (-O).")
    assert math.copysign(1., strict_json("-0")) == -1.
    assert math.copysign(1., strict_json("-0.0")) == -1.
    assert strict_json("1" + "0" * 308) == 1e308
    for text in ("1" + "0" * 309, "9" * 309, "1e309", "NaN", "Infinity", "-Infinity",
                 '{"m":0,"m":1}', '{"p0":0,"p\\u0030":1}', "{} {}", "[1,]", "", "01"):
        try:
            strict_json(text)
        except NumericalFault as error:
            assert type(error) is NumericalFault and error.code == "INVALID_INPUT"
        else:
            raise AssertionError("Strict JSON must reject this text.")
    original = globals()["_JSON_DECODE"]
    try:
        original("{")
    except _JSON_ERROR as error:
        replayed_syntax = error
    else:
        raise AssertionError("The original decoder must reject incomplete JSON.")
    try:
        original("NaN")
    except _JsonInputError as error:
        replayed_local = error
    else:
        raise AssertionError("The original decoder must reject nonstandard constants.")
    unknowns = (ValueError("parser implementation"), MemoryError("parser resource"),
                _JsonInputError("foreign local error"), _JSON_ERROR("foreign JSON error", "x", 0),
                replayed_syntax, replayed_local)

    def foreign(text):
        if not __debug__:
            raise RuntimeError("Explicit IV65 parser-origin hook refuses optimized Python (-O).")
        raise unknown

    try:
        globals()["_JSON_DECODE"] = foreign
        for unknown in unknowns:
            try:
                strict_json("{}")
            except BaseException as error:
                assert error is unknown
            else:
                raise AssertionError("Unknown parser-origin objects must escape unchanged.")
    finally:
        globals()["_JSON_DECODE"] = original


def check_faults():
    if not __debug__:
        raise RuntimeError("Explicit IV65 fault check refuses optimized Python (-O).")
    for value in ({}, [], dict(DEFAULT_IV65, m=.5), dict(DEFAULT_IV65, p5=float("nan"))):
        record = derive_iv65(value)
        assert tuple(record) == ("status", "code", "reason") and record["status"] == "unavailable"
    for value in (DEFAULT_IV65, reliability_state(DEFAULT_IV65)):
        assert derive_iv65(value)['status'] == 'defined'
        assert evaluate_reliability(value, reliability_trace(), 'frozen')['summary']['fullAccuracy'] == .5
    original = _reference._project

    class Subtype(NumericalFault):
        pass

    def failing(saved, trace, prefix):
        if not __debug__:
            raise RuntimeError("Explicit IV65 producer-fault hook refuses optimized Python (-O).")
        raise unknown

    modeled = NumericalFault("INVALID_INPUT", "exact modeled fault")
    assert _fault_record(modeled) == dict(status="unavailable", code="INVALID_INPUT", reason="exact modeled fault")
    missing = NumericalFault("INVALID_INPUT", "missing reason")
    del missing.reason
    unknowns = (missing, NumericalFault(0, "invalid code type"), NumericalFault("UNKNOWN", "not modeled"), NumericalFault("INVALID_INPUT", 0),
                Subtype("INVALID_INPUT", "subtype"), RuntimeError("programming"), MemoryError("resource"))
    try:
        _reference._project = failing
        for unknown in unknowns:
            try:
                derive_iv65(dict(DEFAULT_IV65))
            except BaseException as error:
                assert error is unknown
            else:
                raise AssertionError("Unknown producer objects must escape unchanged.")
    finally:
        _reference._project = original


def check_cli():
    if not __debug__:
        raise RuntimeError("Explicit IV65 CLI check refuses optimized Python (-O).")
    from contextlib import redirect_stderr, redirect_stdout
    from io import StringIO
    original_argv, original_stdin = sys.argv, sys.stdin
    original_derive, original_checks = globals()["derive_iv65"], globals()["source_self_check"]
    received, checked = [], []

    def capture(value):
        if not __debug__:
            raise RuntimeError("Explicit IV65 CLI capture hook refuses optimized Python (-O).")
        received.append(value)
        return dict(status="unavailable", code="UNAVAILABLE", reason="Explicit CLI harness only.")

    def explicit():
        if not __debug__:
            raise RuntimeError("Explicit IV65 CLI self-check hook refuses optimized Python (-O).")
        checked.append(True)

    try:
        globals()["derive_iv65"], globals()["source_self_check"] = capture, explicit
        for args, stdin, expected in (([], "", dict(DEFAULT_IV65)), (["{}"], "", {}),
                                       (["-"], '{"p0":-0}', dict(p0=-0.0))):
            sys.argv, sys.stdin = ["iv65.py"] + args, StringIO(stdin)
            output, errors = StringIO(), StringIO()
            with redirect_stdout(output), redirect_stderr(errors):
                assert run() == 0
            assert received[-1] == expected and checked == [] and errors.getvalue() == ""
        assert math.copysign(1., received[-1]["p0"]) == -1.
        before = len(received)
        for args in (["--verify"], ["--self-check", "{}"], ["{}", "{}"], ["--unknown"]):
            sys.argv = ["iv65.py"] + args
            with redirect_stdout(StringIO()), redirect_stderr(StringIO()):
                assert run() == 2
            assert len(received) == before and checked == []
        for text in ("NaN", '{"m":0,"m":1}'):
            sys.argv = ["iv65.py", text]
            output = StringIO()
            with redirect_stdout(output):
                assert run() == 0
            assert strict_json(output.getvalue())["code"] == "INVALID_INPUT" and len(received) == before
        globals()["derive_iv65"] = original_derive
        sys.argv = ["iv65.py", "{}"]
        output = StringIO()
        with redirect_stdout(output):
            assert run() == 0
        assert strict_json(output.getvalue())["code"] == "INVALID_INPUT"
        sys.argv = ["iv65.py", "--self-check"]
        with redirect_stdout(StringIO()):
            assert run() == 0
        assert checked == [True]
        for args, stdin in (([], ""), ([json.dumps(dict(DEFAULT_IV65))], ""), (["-"], json.dumps(dict(DEFAULT_IV65)))):
            sys.argv, sys.stdin = ["iv65.py"] + args, StringIO(stdin)
            output = StringIO()
            with redirect_stdout(output):
                assert run() == 0
            published = strict_json(output.getvalue())
            assert published['status'] == 'defined' and published['outputs']['frames'] == 137
            assert published['outputs']['tensorCount'] == 46 and len(published['outputs']) == 715
        assert checked == [True]
    finally:
        sys.argv, sys.stdin = original_argv, original_stdin
        globals()["derive_iv65"], globals()["source_self_check"] = original_derive, original_checks


def check_loader():
    if not __debug__:
        raise RuntimeError("Explicit IV65 loader identity check refuses optimized Python (-O).")
    name, support_name = _CACHE_NAMES
    original, support = sys.modules[name], sys.modules[support_name]
    state, code = original.reliability_state, original.reliability_state.__code__
    saved_file, saved_spec, saved_fields = original.__file__, original.__spec__, original._FIELDS
    saved_storage = support._storage

    def foreign(value):
        if not __debug__:
            raise RuntimeError("Explicit IV65 foreign-source hook refuses optimized Python (-O).")
        raise AssertionError("Foreign source must not run.")

    try:
        assert _load_reference() is original and original._load_support() is support
        for target, loader, owned in ((name, _load_reference, original), (support_name, original._load_support, support)):
            for unknown in (None, object(), ModuleType(target)):
                sys.modules[target] = unknown
                try:
                    loader()
                except ImportError:
                    assert target in sys.modules and sys.modules[target] is unknown
                else:
                    raise AssertionError("Unknown incumbents, including None, must be preserved.")
                finally:
                    sys.modules[target] = owned
        for target in (name, support_name):
            saved = sys.modules.pop(target)
            try:
                if target == support_name:
                    try:
                        _load_reference()
                    except ImportError:
                        assert target not in sys.modules
                    else:
                        raise AssertionError("Deleted warm dependency must not silently reload.")
            finally:
                sys.modules[target] = saved
        original.reliability_state = foreign
        try:
            _load_reference()
        except ImportError:
            pass
        else:
            raise AssertionError("Declaring function replacement must be rejected.")
        original.reliability_state = state
        state.__code__ = foreign.__code__
        try:
            _load_reference()
        except ImportError:
            pass
        else:
            raise AssertionError("Declaring code replacement must be rejected.")
        state.__code__ = code
        for field, replacement in (("__file__", __file__), ("__spec__", None), ("_FIELDS", ())):
            saved = original.__dict__[field]
            original.__dict__[field] = replacement
            try:
                _load_reference()
            except ImportError:
                pass
            else:
                raise AssertionError("Source path, specification and field identity must be retained.")
            finally:
                original.__dict__[field] = saved
        support._storage = foreign
        try:
            _load_reference()
        except ImportError:
            pass
        else:
            raise AssertionError("Support declaring function must retain identity.")
    finally:
        original.reliability_state, state.__code__ = state, code
        original.__file__, original.__spec__, original._FIELDS = saved_file, saved_spec, saved_fields
        support._storage = saved_storage
        sys.modules[name], sys.modules[support_name] = original, support


def check_loader_staging():
    if not __debug__:
        raise RuntimeError("Explicit IV65 prestage check refuses optimized Python (-O).")
    name, support_name = _CACHE_NAMES
    original, support = sys.modules[name], sys.modules[support_name]
    saved_spec, saved_create = importlib.util.spec_from_file_location, importlib.util.module_from_spec

    def appearing_spec(cache_name, path):
        if not __debug__:
            raise RuntimeError("Explicit IV65 specification hook refuses optimized Python (-O).")
        result = saved_spec(cache_name, path)
        sys.modules[target] = None
        return result

    def appearing_create(spec):
        if not __debug__:
            raise RuntimeError("Explicit IV65 creation hook refuses optimized Python (-O).")
        result = saved_create(spec)
        sys.modules[target] = None
        return result

    try:
        for loaded, loader in ((name, _load_reference), (support_name, original._load_support)):
            for target in _CACHE_NAMES:
                for phase in ("spec", "create"):
                    sys.modules.pop(loaded, None)
                    if target != loaded:
                        sys.modules.pop(target, None)
                    importlib.util.spec_from_file_location = appearing_spec if phase == "spec" else saved_spec
                    importlib.util.module_from_spec = appearing_create if phase == "create" else saved_create
                    try:
                        loader()
                    except ImportError:
                        assert target in sys.modules and sys.modules[target] is None
                    else:
                        raise AssertionError("Both stages must preserve all newly appearing incumbents.")
                    finally:
                        importlib.util.spec_from_file_location, importlib.util.module_from_spec = saved_spec, saved_create
                        sys.modules[name], sys.modules[support_name] = original, support
    finally:
        importlib.util.spec_from_file_location, importlib.util.module_from_spec = saved_spec, saved_create
        sys.modules[name], sys.modules[support_name] = original, support


def check_loader_rollback():
    if not __debug__:
        raise RuntimeError("Explicit IV65 rollback check refuses optimized Python (-O).")
    name, support_name = _CACHE_NAMES
    original, support = sys.modules[name], sys.modules[support_name]
    saved_spec = importlib.util.spec_from_file_location
    replacement, unknown = object(), MemoryError("IV65 loader identity")

    class FailingLoader:
        def __init__(self, actual):
            if not __debug__:
                raise RuntimeError("Explicit IV65 loader wrapper refuses optimized Python (-O).")
            self.actual = actual

        def create_module(self, spec):
            if not __debug__:
                raise RuntimeError("Explicit IV65 loader creation hook refuses optimized Python (-O).")
            return self.actual.create_module(spec)

        def exec_module(self, module):
            if not __debug__:
                raise RuntimeError("Explicit IV65 loader execution hook refuses optimized Python (-O).")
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
            raise RuntimeError("Explicit IV65 failing-spec hook refuses optimized Python (-O).")
        spec = saved_spec(cache_name, path)
        if cache_name == target:
            spec.loader = FailingLoader(spec.loader)
        return spec

    try:
        for target, loader in ((name, _load_reference), (support_name, original._load_support)):
            for mutation in ("keep", "replace", "none", "delete"):
                for preexisting in ((False, True) if target == name else (False,)):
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
                        raise AssertionError("Unknown BaseException must escape unchanged.")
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
        assert cold._first(dict(cold.DEFAULT_IV65), "cold")["cohorts"]["full"]["statistics"]["SSE"] == 1.75
    finally:
        importlib.util.spec_from_file_location = saved_spec
        sys.modules[name], sys.modules[support_name] = original, support


def check_public_root():
    if not __debug__:
        raise RuntimeError("Explicit IV65 root check refuses optimized Python (-O).")
    result = derive_iv65(DEFAULT_IV65)
    assert tuple(result) == ('status', 'outputs', 'steps', 'tensors', 'texts')
    assert result['status'] == 'defined'
    assert (len(result['steps']), len(result['tensors']), len(result['outputs']), len(result['texts'])) == (137, 46, 715, 64)
    assert sum(len(tensor['values']) for tensor in result['tensors']) == 283
    outputs, steps = result['outputs'], result['steps']
    assert list(outputs)[:4] == ['fullAccuracy', 'fullBrier', 'cleanAccuracy', 'cleanBrier']
    assert (outputs['fullAccuracy'], outputs['fullBrier'], outputs['fullRecall']) == (.5, 7/24, 2/3)
    assert steps[0]['id'] == 'setup' and steps[-1]['id'] == 'finish'
    assert list(steps[0]['outputs'])[-3:] == ['itemCount', 'rawInputCount', 'binCount']
    assert list(steps[-1]['outputs']) == result['texts']['summaryFields']
    assert list(steps[-1]['inputs'])[:2] == ['fullCount', 'fullCorrect']
    expected_keys = list(result['texts']['summaryFields'])
    for step in steps:
        for key, word in step['outputs'].items():
            alias = step['id'] + '_' + key
            expected_keys.append(alias)
            assert outputs[alias] == word and math.copysign(1., outputs[alias]) == math.copysign(1., word)
    assert list(outputs) == expected_keys
    assert result['texts']['graphTensorIds'] == [tensor['id'] for tensor in result['tensors']]
    assert list(result['texts'])[-6:] == ['summaryFields', 'graphStages', 'graphTensorIds', 'tracePolicy', 'rolePolicy', 'validationPolicy']
    assert len(result['texts']['graphStages']) == 7
    for m, frame_count in ((0, 137), (1, 123), (2, 111), (3, 101), (4, 93), (5, 86), (6, 84)):
        edge = derive_iv65(dict(DEFAULT_IV65, m=m))
        assert len(edge['steps']) == edge['outputs']['frames'] == frame_count
        assert len(edge['tensors']) == edge['outputs']['tensorCount']
        assert len(edge['texts']) == 64
        if m == 6:
            assert 'cleanAccuracy' not in edge['outputs'] and 'finish_cleanBrier' not in edge['outputs']
            assert 'n=0' in edge['texts']['cleanBrierAvailability']
    changed = derive_iv65(dict(DEFAULT_IV65, m=4, blend=1))
    assert (changed['outputs']['fullAccuracy'], changed['outputs']['fullBrier']) == (5/6, 1/12)
    assert (changed['outputs']['cleanAccuracyMin'], changed['outputs']['cleanAccuracyMax']) == (0., 1.)
    zero = derive_iv65(dict(DEFAULT_IV65, p1=-0., tau=-0., m=-0.))
    for key in ('setup_p1', 'setup_tau', 'reliability_raw_p1', 'reliability_copy_1_effectiveP', 'reliability_row_1_residual'):
        assert math.copysign(1., zero['outputs'][key]) == -1.
    assert type(zero['outputs']['setup_m']) is int
    try:
        result['steps'][0]['inputs']['p0'] = 0.
    except TypeError:
        pass
    else:
        raise AssertionError('Root frames must be detached frozen records.')


def check_once_capture():
    if not __debug__:
        raise RuntimeError("Explicit IV65 once-capture check refuses optimized Python (-O).")
    original_first, original_factory = _reference._first, globals()['reliability_trace']
    first_calls, callbacks = [], []
    value = dict(DEFAULT_IV65)
    collector = reliability_trace()

    def first(raw, prefix):
        if not __debug__:
            raise RuntimeError("Explicit IV65 root capture hook refuses optimized Python (-O).")
        first_calls.append(raw)
        return original_first(raw, prefix)

    class Observer:
        def add(self, identifier, label, equation, explanation, inputs, outputs):
            if not __debug__:
                raise RuntimeError("Explicit IV65 root observer hook refuses optimized Python (-O).")
            assert first_calls == [value]
            callbacks.append(identifier)
            value['p0'] = 0.
            collector.add(identifier, label, equation, explanation, inputs, outputs)

        @property
        def steps(self):
            if not __debug__:
                raise RuntimeError("Explicit IV65 root steps hook refuses optimized Python (-O).")
            return collector.steps

    def factory():
        if not __debug__:
            raise RuntimeError("Explicit IV65 root factory hook refuses optimized Python (-O).")
        assert first_calls == [value]
        return Observer()

    try:
        _reference._first, globals()['reliability_trace'] = first, factory
        result = derive_iv65(value)
        assert len(first_calls) == 1 and len(callbacks) == 137
        assert callbacks[0] == 'setup' and callbacks[-1] == 'finish'
        assert result['outputs']['setup_p0'] == .75 and result['outputs']['fullAccuracy'] == .5
        assert value['p0'] == 0.
    finally:
        _reference._first, globals()['reliability_trace'] = original_first, original_factory


def source_self_check():
    if not __debug__:
        raise RuntimeError("Explicit IV65 source checks refuse optimized Python (-O).")
    _reference.source_self_check()
    check_parser()
    check_faults()
    check_public_root()
    check_once_capture()
    check_cli()
    check_loader()
    check_loader_staging()
    check_loader_rollback()


if __name__ == "__main__":
    raise SystemExit(run())
