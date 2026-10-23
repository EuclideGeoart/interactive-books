"""IV62 canonical actual producer: strict input and owner-adopted public binding.

Actual native scalar producer, not an RN oracle or verifier. Checks UNRUN.
"""
import importlib.util
import json
import math
from pathlib import Path
import sys
from types import ModuleType


def _load_reference():
    name = "_book_iv62_mechanism"
    path = str(Path(__file__).with_name("moe_reference.py").resolve())
    incumbent = sys.modules.get(name)
    if name in sys.modules:
        if (type(incumbent) is not ModuleType
                or incumbent.__dict__.get("_IV62_OWNED_PATH") != path
                or type(incumbent.__dict__.get("__file__")) is not str
                or str(Path(incumbent.__dict__["__file__"]).resolve()) != path
                or incumbent.__dict__.get("_IV62_LOAD_COMPLETE") is not True):
            raise ImportError("Refusing unknown or incomplete IV62 reference identity.")
        return incumbent
    spec = importlib.util.spec_from_file_location(name, path)
    if spec is None or spec.loader is None:
        raise ImportError("Cannot load owned IV62 reference source.")
    staged = importlib.util.module_from_spec(spec)
    if name in sys.modules:
        raise ImportError("IV62 reference identity appeared before staging.")
    staged._IV62_OWNED_PATH = path
    transaction = [(name, staged)]
    staged._IV62_TRANSACTION = transaction
    sys.modules[name] = staged
    try:
        spec.loader.exec_module(staged)
        if sys.modules.get(name) is not staged:
            raise ImportError("IV62 reference identity replaced during loading.")
        staged._IV62_LOAD_COMPLETE = True
        staged.__dict__.pop("_IV62_TRANSACTION", None)
    except BaseException:
        for owned_name, owned_object in reversed(transaction):
            if sys.modules.get(owned_name) is owned_object:
                del sys.modules[owned_name]
        raise
    return staged


_reference = _load_reference()
DEFAULT_IV62 = _reference.DEFAULT_IV62
NumericalFault = _reference.NumericalFault


class InputMisuse(ValueError):
    """CLI argument misuse; JSON parse faults use NumericalFault instead."""


class _JsonInputError(ValueError):
    """Local parser admission failure, converted at the JSON boundary only."""


def _integer(token):
    # Local limit only; never change Python's global integer conversion policy.
    digits = token[1:] if token.startswith("-") else token
    if len(digits) > 309:
        raise _JsonInputError("JSON integer exceeds the local 309-digit limit.")
    number = float(token)
    if not math.isfinite(number):
        raise _JsonInputError("JSON numbers must be finite binary64 values.")
    return number  # float('-0') retains the WORD sign; choices later use VALUE.


def _real(token):
    number = float(token)
    if not math.isfinite(number):
        raise _JsonInputError("JSON numbers must be finite binary64 values.")
    return number


def _constant(token):
    raise _JsonInputError("Non-JSON numeric constant: " + token)


def _object(pairs):
    value = {}
    for key, item in pairs:
        if key in value:
            raise _JsonInputError("Duplicate JSON object field: " + key)
        value[key] = item
    return value


def _parse(text):
    try:
        return json.loads(text, parse_int=_integer, parse_float=_real,
                          parse_constant=_constant, object_pairs_hook=_object)
    except (json.JSONDecodeError, _JsonInputError) as error:
        # Only local syntax/admission errors are known; unknown failures escape.
        raise NumericalFault("INVALID_INPUT", "Expected one finite strict JSON value.") from error


def derive_iv62(value):
    """One full-replacement state; no implicit checking or fabricated schema."""
    try:
        trace = _reference.moe_trace()
        evaluated = _reference.evaluate_moe(value, trace, "moe")
        state, tensors, natives = (evaluated[key] for key in ("state", "tensors", "natives"))
        counts = next(record["values"] for record in tensors if record["id"] == "moe_Counts")
        summary = dict(topK=state["topK"], capacity=state["capacity"], tokens=3, experts=3, hiddenWidth=3,
                       selectedAssignments=counts[0], acceptedAssignments=counts[1], droppedAssignments=counts[2],
                       fullyLostTokens=counts[3], partiallyDroppedTokens=counts[4], expCalls=len(natives), sqrtCalls=0,
                       nativeElementaryCalls=len(natives), frames=len(trace.steps)+1, tensorCount=len(tensors))
        trace.add("finish", "Retain every original token and disclose routing losses",
                  "output=moe_Y; counts=moe_Counts; no post-drop redistribution",
                  "Copy the saved dispatch counts after all router, admitted expert and combine work. A fully lost token has no admitted assignment; a zero output can also be real expert cancellation. Source graph counts are not measured hardware performance.",
                  {key: summary[key] for key in tuple(summary)[:10]}, summary)
        texts = dict(evaluated["texts"])
        texts.update(
            graphStages=["Fixed router and full meaningful M3 expert banks", "All nine router logits", "Full stable three-expert probabilities", "Computed-logit ranking and pre-drop selected gates", "Token/rank first-come per-expert capacity", "Only admitted actual M3 expert invocations", "Expert post-output gains", "Original-token feature/rank gated combine and explicit drop messages"],
            graphTensorIds=["moe_X", "moe_RouterWeights", "moe_Logits", "moe_Probabilities", "moe_Ranking", "moe_SelectedExperts", "moe_Gates", "moe_Admitted", "moe_Slots", "moe_Loads", "moe_KeptMass", "moe_LostMass", "moe_GatedContributions", "moe_Y", "moe_Counts"],
            tracePolicy="Exact unchanged decoderTrace factory alias: detached finite frame operands captured once; empty/duplicate IDs rejected before operands; 512-frame cap after operands. No frame precedes full raw/domain/prefix preflight. All numerical frames precede finish. Every frame output is copied to root outputs as frameId_key.",
            summaryPolicy="All fifteen primary summary fields use VALUE dimensions, choices or source counts. Dispatch counts copy moe_Counts; nine native exp and zero sqrt occur even at capacity zero. All other floating operands/results/copies use WORD including -0, except explicitly structural integers. Helper output is the same saved Y TensorRecord in its tensor list.",
            validationPolicy="SOURCE IMPLEMENTATION ONLY. Tests, independent authority, canonical parity, typecheck, build, browser, accessibility and offline checks are UNRUN under the human FluxGeo hold. Owner adoption and validation are pending; no runtime acceptance or freeze is claimed.")
        outputs = dict(summary)
        for frame in trace.steps:
            for key, item in frame["outputs"].items():
                alias = frame["id"] + "_" + key
                if alias in outputs:
                    raise RuntimeError("IV62 output aliases must be unique.")
                outputs[alias] = item
        return _reference._freeze(dict(status="defined", outputs=outputs, steps=trace.steps, tensors=tensors, texts=texts))
    except NumericalFault as error:
        if type(error) is not NumericalFault:
            raise
        return _fault_record(error)


def _fault_record(error):
    if type(error) is not NumericalFault:
        raise error
    return _reference._freeze(dict(status="unavailable", code=error.code, reason=error.reason))


def check_parser():
    if not __debug__:
        raise RuntimeError("Explicit IV62 parser check refuses optimized Python (-O).")
    import struct
    assert struct.pack(">d", _parse("-0")) == struct.pack(">d", -0.0)
    assert struct.pack(">d", _parse("-0.0")) == struct.pack(">d", -0.0)
    assert _parse("1" + "0" * 308) == 1e308
    assert _parse('{"topK":1}') == {"topK": 1.0}
    for text in ("1" + "0" * 309, "9" * 309, "1e309", "NaN", "Infinity", "-Infinity",
                 '{"a":1,"a":2}', "{} {}", "", '{"a":01}'):
        try:
            _parse(text)
        except NumericalFault as error:
            assert type(error) is NumericalFault and error.code == "INVALID_INPUT"
        else:
            raise AssertionError("Malformed/nonfinite JSON must be a known fault.")
    try:
        _reference.moe_state(_parse('{"topK":1}'))
    except NumericalFault as error:
        assert type(error) is NumericalFault and error.code == "INVALID_INPUT"
    else:
        raise AssertionError("Partial JSON must not merge defaults.")


def self_check():
    if not __debug__:
        raise RuntimeError("Explicit IV62 aggregate check refuses optimized Python (-O).")
    _reference.check_private()
    _reference.check_storage()
    _reference.check_public()
    _reference.check_trace()
    check_parser()
    check_root()
    check_cli()
    check_loaders()
    return {"status": "checked", "chapter": "IV-62", "scope": "canonical-actual-producer"}


def run():
    """Strict zero-argument process-argv entry; import performs no checks."""
    arguments = sys.argv[1:]
    try:
        if arguments == ["--self-check"]:
            if not __debug__:
                raise RuntimeError("Explicit IV62 CLI check refuses optimized Python (-O).")
            result = self_check()
        else:
            if len(arguments) > 1 or (arguments and arguments[0].startswith("--")):
                raise InputMisuse("Usage: iv62.py [JSON | - | --self-check]")
            try:
                if not arguments:
                    value = DEFAULT_IV62
                elif arguments == ["-"]:
                    value = _parse(sys.stdin.read())
                else:
                    value = _parse(arguments[0])
                result = derive_iv62(value)
            except NumericalFault as error:
                if type(error) is not NumericalFault:
                    raise
                result = _fault_record(error)
    except InputMisuse as error:
        print(str(error), file=sys.stderr)
        return 2
    print(json.dumps(result, allow_nan=False, separators=(",", ":")))
    return 0




def check_root():
    if not __debug__:
        raise RuntimeError("Explicit IV62 root check refuses optimized Python (-O).")
    import struct
    def word(value):
        if not __debug__:
            raise RuntimeError("Explicit IV62 root WORD helper refuses optimized Python (-O).")
        return struct.pack(">d", value)
    for patch in ({}, {"capacity": 0}, {"capacity": 3}, {"topK": 1}, {"r2": -1.0},
                  {"capacity": -0.0, "x01": -0.0}, {"e0": 0.0, "e1": 0.0}):
        raw = dict(DEFAULT_IV62, **patch)
        result = derive_iv62(raw)
        assert tuple(result) == ("status", "outputs", "steps", "tensors", "texts")
        assert result["status"] == "defined"
        outputs = result["outputs"]
        K, A = outputs["topK"], outputs["acceptedAssignments"]
        assert len(result["steps"]) == outputs["frames"] == 16+15*K+11*A
        assert len(result["tensors"]) == outputs["tensorCount"] == 36+10*A
        assert len(outputs) == 117+33*K+35*A and len(result["texts"]) == 24
        primary = ("topK", "capacity", "tokens", "experts", "hiddenWidth", "selectedAssignments", "acceptedAssignments", "droppedAssignments", "fullyLostTokens", "partiallyDroppedTokens", "expCalls", "sqrtCalls", "nativeElementaryCalls", "frames", "tensorCount")
        assert tuple(outputs)[:15] == primary
        finish = result["steps"][-1]
        assert finish["id"] == "finish" and tuple(finish["inputs"]) == primary[:10] and tuple(finish["outputs"]) == primary
        assert outputs["expCalls"] == outputs["nativeElementaryCalls"] == 9 and outputs["sqrtCalls"] == 0
        aliases = []
        for frame in result["steps"]:
            for key, value in frame["outputs"].items():
                alias = frame["id"]+"_"+key
                aliases.append(alias)
                assert word(value) == word(outputs[alias])
        assert tuple(outputs)[15:] == tuple(aliases)
        counts = next(t["values"] for t in result["tensors"] if t["id"] == "moe_Counts")
        assert [outputs[key] for key in primary[5:10]] == counts
        raw["x00"] = -2.0
        assert next(t["values"][2] for t in result["tensors"] if t["id"] == "moe_Raw") == 1.0
        try:
            result["outputs"]["topK"] = 99
        except TypeError:
            pass
        else:
            raise AssertionError("Root must be detached and frozen.")
    for raw, reason in (({}, "state must have exactly " + ", ".join(DEFAULT_IV62) + " as own fields."),
                        (dict(DEFAULT_IV62, capacity=4), "capacity must be an integer between 0 and 3."),
                        (dict(DEFAULT_IV62, e2=2), "e2 must be between -1 and 1.")):
        assert derive_iv62(raw) == {"status": "unavailable", "code": "INVALID_INPUT", "reason": reason}
    assert derive_iv62(dict(DEFAULT_IV62, topK=0, e2=10**400)) == {
        "status": "unavailable", "code": "NONFINITE", "reason": "state.e2 must be an actual finite number."}
    actual_exp = _reference.math.exp
    marker = RuntimeError("Unknown root native sentinel")
    def fail(argument):
        if not __debug__:
            raise RuntimeError("Explicit IV62 root-failure hook refuses optimized Python (-O).")
        raise marker
    try:
        _reference.math.exp = fail
        try:
            derive_iv62(DEFAULT_IV62)
        except RuntimeError as error:
            assert error is marker
        else:
            raise AssertionError("Root must preserve unknown native identity.")
    finally:
        _reference.math.exp = actual_exp


def _check_cli_case(arguments, stdin=""):
    if not __debug__:
        raise RuntimeError("Explicit IV62 CLI-case check refuses optimized Python (-O).")
    import io
    old_argv, old_in, old_out, old_err = sys.argv, sys.stdin, sys.stdout, sys.stderr
    stdout, stderr = io.StringIO(), io.StringIO()
    try:
        sys.argv, sys.stdin, sys.stdout, sys.stderr = [__file__, *arguments], io.StringIO(stdin), stdout, stderr
        status = run()
        return status, stdout.getvalue(), stderr.getvalue()
    finally:
        sys.argv, sys.stdin, sys.stdout, sys.stderr = old_argv, old_in, old_out, old_err


def check_cli():
    if not __debug__:
        raise RuntimeError("Explicit IV62 CLI check refuses optimized Python (-O).")
    status, text, errors = _check_cli_case([])
    assert status == 0 and errors == "" and _parse(text)["status"] == "defined"
    status, text, errors = _check_cli_case(["-"], json.dumps(dict(DEFAULT_IV62, capacity=0)))
    record = _parse(text)
    assert status == 0 and errors == "" and record["outputs"]["acceptedAssignments"] == 0
    for arguments in (["{}"], ["NaN"], ['{"topK":1}'], ["9"*309], ['{"x":1,"x":2}']):
        status, text, errors = _check_cli_case(arguments)
        assert status == 0 and errors == "" and tuple(_parse(text)) == ("status", "code", "reason")
        assert _parse(text)["status"] == "unavailable"
    status, text, errors = _check_cli_case([json.dumps(dict(DEFAULT_IV62, topK=1, capacity=3))])
    assert status == 0 and errors == "" and _parse(text)["outputs"]["topK"] == 1
    for arguments in (["--verify"], ["--stdin"], ["--unknown"], ["{}", "{}"], ["--self-check", "extra"]):
        status, text, errors = _check_cli_case(arguments)
        assert status == 2 and text == "" and errors.startswith("Usage: iv62.py ")
    original = globals()["derive_iv62"]
    marker = RuntimeError("Unknown CLI sentinel")
    def fail(value):
        if not __debug__:
            raise RuntimeError("Explicit IV62 CLI-failure hook refuses optimized Python (-O).")
        raise marker
    try:
        globals()["derive_iv62"] = fail
        try:
            _check_cli_case([])
        except RuntimeError as error:
            assert error is marker
        else:
            raise AssertionError("CLI must not relabel an unknown failure.")
    finally:
        globals()["derive_iv62"] = original
    original_parse = json.loads
    def failed_parse(*args, **kwargs):
        if not __debug__:
            raise RuntimeError("Explicit IV62 parser-failure hook refuses optimized Python (-O).")
        raise marker
    try:
        json.loads = failed_parse
        try:
            _parse("{}")
        except RuntimeError as error:
            assert error is marker
        else:
            raise AssertionError("Parser must preserve unknown exception identity.")
    finally:
        json.loads = original_parse


def check_loaders():
    """Explicit real owned-loader transactions, with no support source mutation."""
    if not __debug__:
        raise RuntimeError("Explicit IV62 loader check refuses optimized Python (-O).")
    helper, support = "_book_iv62_mechanism", "_book_iv62_generic59"
    absent = object()
    originals = {name: sys.modules.get(name, absent) for name in (helper, support)}
    spec_factory = importlib.util.spec_from_file_location
    marker = RuntimeError("Original unknown loader sentinel")
    helper_path = str(Path(__file__).with_name("moe_reference.py").resolve())
    support_path = str(Path(__file__).with_name("decoder_reference.py").resolve())
    def restore():
        if not __debug__:
            raise RuntimeError("Explicit IV62 cache-restore helper refuses optimized Python (-O).")
        for name, incumbent in originals.items():
            if incumbent is absent:
                sys.modules.pop(name, None)
            else:
                sys.modules[name] = incumbent
    def expect_unknown(call):
        if not __debug__:
            raise RuntimeError("Explicit IV62 loader-fault helper refuses optimized Python (-O).")
        try:
            call()
        except RuntimeError as error:
            assert error is marker
        else:
            raise AssertionError("Original load failure must escape unchanged.")
    def intercepted_factory(name, path, *args, **kwargs):
        if not __debug__:
            raise RuntimeError("Explicit IV62 loader-spec hook refuses optimized Python (-O).")
        spec = spec_factory(name, path, *args, **kwargs)
        wrapped = spec.loader
        class Loader:
            def create_module(self, module_spec):
                if not __debug__:
                    raise RuntimeError("Explicit IV62 module hook refuses optimized Python (-O).")
                created = wrapped.create_module(module_spec)
                if name == appeared:
                    sys.modules[name] = None
                return created
            def exec_module(self, staged):
                if not __debug__:
                    raise RuntimeError("Explicit IV62 load hook refuses optimized Python (-O).")
                wrapped.exec_module(staged)
                if name == fail_at:
                    if replacement_key is not None:
                        if replacement is absent:
                            sys.modules.pop(replacement_key, None)
                        else:
                            sys.modules[replacement_key] = replacement
                    if unknown_failure:
                        raise marker
        spec.loader = Loader()
        return spec
    def load_support():
        if not __debug__:
            raise RuntimeError("Explicit IV62 support-load helper refuses optimized Python (-O).")
        return _reference._load_owned(support, Path(support_path))
    try:
        assert _load_reference() is _reference
        assert _reference._load_owned(support, Path(support_path)) is _reference._support
        for name, expected_path, loader in (
                (helper, helper_path, _load_reference),
                (support, support_path, load_support)):
            forged = ModuleType(name)
            forged.__dict__.update(_IV62_OWNED_PATH=expected_path, _IV62_LOAD_COMPLETE=True, __file__=str(Path(expected_path).with_name("wrong.py")))
            sys.modules[name] = forged
            try:
                loader()
            except ImportError:
                assert sys.modules[name] is forged
            else:
                raise AssertionError("Markers cannot override actual source identity.")
            for incumbent in (None, ModuleType(name)):
                sys.modules[name] = incumbent
                try:
                    loader()
                except ImportError:
                    assert sys.modules[name] is incumbent
                else:
                    raise AssertionError("Unknown/incomplete incumbents must survive refusal.")
            restore()
        # Relative spelling of the correct actual path resolves to the same source.
        valid = _reference
        actual_file = valid.__dict__["__file__"]
        try:
            valid.__dict__["__file__"] = str(Path(helper_path).parent / ".." / "p15" / "moe_reference.py")
            assert _load_reference() is valid
        finally:
            valid.__dict__["__file__"] = actual_file
        valid_support = _reference._support
        actual_file = valid_support.__dict__["__file__"]
        try:
            valid_support.__dict__["__file__"] = str(Path(support_path).parent / ".." / "p15" / "decoder_reference.py")
            assert load_support() is valid_support
        finally:
            valid_support.__dict__["__file__"] = actual_file
        # Actual-file resolution failures escape, leaving the cached object intact.
        real_path, support_real_path = Path, _reference.Path
        def failed_path(value):
            if not __debug__:
                raise RuntimeError("Explicit IV62 path-failure hook refuses optimized Python (-O).")
            if value == fault_path:
                raise marker
            return real_path(value)
        try:
            fault_path = helper_path
            globals()["Path"] = failed_path
            expect_unknown(_load_reference)
            assert sys.modules[helper] is valid
            globals()["Path"] = real_path
            fault_path = support_path
            _reference.Path = failed_path
            expect_unknown(load_support)
            assert sys.modules[support] is valid_support
        finally:
            globals()["Path"], _reference.Path = real_path, support_real_path
        importlib.util.spec_from_file_location = intercepted_factory
        appeared = None
        replacement_key, replacement, unknown_failure = None, absent, True
        fail_at = helper
        # Preexisting valid support must survive a later newly staged helper failure.
        sys.modules.pop(helper, None)
        expect_unknown(_load_reference)
        assert helper not in sys.modules and sys.modules[support] is originals[support]
        # Register support before it runs: aggregate rollback sees it even on failure.
        for fail_at in (support, helper):
            sys.modules.pop(helper, None)
            sys.modules.pop(support, None)
            expect_unknown(_load_reference)
            assert helper not in sys.modules and support not in sys.modules
        # Replacements, None and deletion are never removed or overwritten by cleanup.
        for fail_at in (support, helper):
            for replacement_key in (support, helper):
                for replacement in (ModuleType("replacement"), None, absent):
                    sys.modules.pop(helper, None)
                    sys.modules.pop(support, None)
                    expect_unknown(_load_reference)
                    if replacement is absent:
                        assert replacement_key not in sys.modules
                    else:
                        assert replacement_key in sys.modules and sys.modules[replacement_key] is replacement
                    other = support if replacement_key == helper else helper
                    assert other not in sys.modules
        # Successful execution with changed identity fails separately, retaining replacement.
        unknown_failure = False
        for fail_at in (support, helper):
            replacement_key = fail_at
            for replacement in (ModuleType("replacement"), None, absent):
                sys.modules.pop(helper, None)
                sys.modules.pop(support, None)
                try:
                    _load_reference()
                except ImportError:
                    if replacement is absent:
                        assert replacement_key not in sys.modules
                    else:
                        assert sys.modules[replacement_key] is replacement
                else:
                    raise AssertionError("Successful load identity replacement must be detected.")
        for appeared in (helper, support):
            sys.modules.pop(helper, None)
            sys.modules.pop(support, None)
            try:
                _load_reference()
            except ImportError:
                assert appeared in sys.modules and sys.modules[appeared] is None
                assert (support if appeared == helper else helper) not in sys.modules
            else:
                raise AssertionError("An incumbent installed during spec creation must be preserved.")
    finally:
        importlib.util.spec_from_file_location = spec_factory
        restore()


if __name__ == "__main__":
    raise SystemExit(run())
