"""IV61 canonical entry and strict JSON CLI.

Source only; ALL checks UNRUN. Closure: this file, grouped_reference.py and
readonly decoder_reference.py. Normal imports and queries run zero checks.
"""
import importlib.util
import json
import math
from pathlib import Path
import sys
from types import ModuleType


def _trusted(module, path):
    return (type(module) is ModuleType and
            Path(getattr(module, "__file__", "")).resolve() == path and
            getattr(getattr(module, "__spec__", None), "origin", None) == str(path))


def _load_reference():
    path = Path(__file__).resolve().with_name("grouped_reference.py")
    support_path = path.with_name("decoder_reference.py")
    name, support_name = "_book_iv_p15_grouped_reference", "_book_iv_p15_grouped_decoder_support"
    if name in sys.modules:
        cached = sys.modules[name]
        if not _trusted(cached, path):
            raise ImportError("IV61 reference cache has an unexpected file identity.")
        support = sys.modules.get(support_name)
        if not _trusted(support, support_path) or getattr(cached, "_support", None) is not support:
            raise ImportError("IV61 reference and support cache identities disagree.")
        return cached
    spec = importlib.util.spec_from_file_location(name, path)
    if spec is None or spec.loader is None:
        raise ImportError("Cannot load adjacent grouped_reference.py.")
    had_support = support_name in sys.modules
    module = importlib.util.module_from_spec(spec)
    sys.modules[name] = module
    try:
        spec.loader.exec_module(module)
        if sys.modules.get(name) is not module or not _trusted(module, path):
            raise ImportError("IV61 reference cache identity changed while loading.")
        support = sys.modules.get(support_name)
        if not _trusted(support, support_path) or getattr(module, "_support", None) is not support:
            raise ImportError("IV61 reference and support cache identities disagree.")
    except BaseException:
        if sys.modules.get(name) is module:
            sys.modules.pop(name)
        owned = getattr(module, "_owned_support", None)
        if (not had_support and _trusted(owned, support_path) and
                sys.modules.get(support_name) is owned):
            sys.modules.pop(support_name)
        raise
    return module


_reference = _load_reference()
NumericalFault = _reference.NumericalFault
group_state = _reference.group_state
group_trace = _reference.group_trace
evaluate_grouped = _reference.evaluate_grouped
DEFAULT_IV61 = _reference.DEFAULT_IV61
_KNOWN_CODES = ("INVALID_INPUT", "SHAPE_MISMATCH", "NONFINITE", "UNSUPPORTED_SIZE", "FULLY_MASKED_ROW", "UNAVAILABLE")


def _known(fault):
    return type(fault) is NumericalFault and fault.code in _KNOWN_CODES


def _finish(evaluated, trace):
    state, tensors, natives = evaluated["state"], evaluated["tensors"], evaluated["natives"]
    counts = tensors[25]["values"]
    summary = dict(Hq=state["Hq"], Hkv=state["Hkv"], joinedWidth=evaluated["output"]["shape"][2],
                   **dict(zip(_reference._CACHE_FIELDS, counts)), sqrtCalls=1, expCalls=len(natives)-1,
                   nativeElementaryCalls=len(natives), frames=len(trace.steps)+1, tensorCount=len(tensors))
    trace.add("finish", "Retain every query head and count the original shared cache", "output=grouped_Joined; logicalBytes=grouped_CacheCounts[3]",
              "Copy the actual joined width and saved one-layer logical counts after all numerical work. Head sharing changes the original K/V storage, while each query head retains its own output. Native/frame/tensor counts describe this source graph, not measured hardware work.",
              {key: summary[key] for key in _reference._SUMMARY_FIELDS[:9]}, summary)
    texts = dict(evaluated["texts"])
    texts.update(
        graphStages=["Basis source and fixed weight banks", "Contiguous query-head to KV-group mapping", "Project Q, then shared K, then shared V; apply gains last", "All head-specific scores", "Causal and key-valid stable probabilities", "Every weighted value product and ordered sum", "Copy every head into the join", "One-layer logical cache accounting"],
        graphTensorIds=["grouped_X", "grouped_HeadToGroup", "grouped_Q", "grouped_KCache", "grouped_VCache", "grouped_Scores", "grouped_Allowed", "grouped_Probabilities", "grouped_HeadOutputs", "grouped_Joined", "grouped_CacheCounts"],
        tracePolicy="The exact unchanged decoderTrace factory captures detached finite frame operands once, rejects duplicate or empty IDs before operands, and applies its 512-frame cap after operands. No wrapper frame precedes complete raw, prefix and whole-mask preflight. Every frame output is copied to root outputs as frameId_key; finish is last.",
        summaryPolicy="All fourteen primary summary fields are VALUE dimensions or source counts. Cache summaries copy grouped_CacheCounts; joinedWidth copies the actual Joined shape. Binary64 WORD operands/results remain in tensors, natives, frame fields and aliases, including signed zero. Helper output is the same saved Joined TensorRecord exposed in its tensor list.",
        validationPolicy="SOURCE IMPLEMENTATION ONLY. All tests, independent executable authority, canonical parity, typecheck, build, browser, accessibility and offline checks are UNRUN under the human FluxGeo hold. Source adoption and validation belong to the owner; this record is not runtime acceptance.")
    outputs = dict(summary)
    for frame in trace.steps:
        for key, value in frame["outputs"].items():
            alias = frame["id"] + "_" + key
            if alias in outputs:
                raise RuntimeError("IV61 output aliases must be unique.")
            outputs[alias] = value
    return _reference._freeze(dict(status="defined", outputs=outputs, steps=trace.steps, tensors=tensors, texts=texts))


def derive_iv61(value):
    """Exactly one original raw-state observation; no preliminary duplicate capture."""
    try:
        trace = group_trace()
        return _finish(evaluate_grouped(value, trace, "grouped"), trace)
    except NumericalFault as fault:
        if not _known(fault):
            raise
        return _reference._freeze(dict(status="unavailable", code=fault.code, reason=fault.reason))


class _ParseFault(ValueError):
    pass


def _pairs(pairs):
    result = {}
    for key, value in pairs:
        if key in result:
            raise _ParseFault("Duplicate JSON field: " + key)
        result[key] = value
    return result


def _constant(value):
    raise _ParseFault("Nonfinite JSON constant: " + value)


def _integer(source):
    if source == "-0":
        return -0.0
    if len(source.lstrip("-")) > 309:
        raise _ParseFault("JSON integer exceeds the bounded numeric domain.")
    return int(source)


def _number(source):
    value = float(source)
    if not math.isfinite(value):
        raise _ParseFault("JSON number must be finite.")
    return value


def strict_json(source):
    try:
        return json.loads(source, object_pairs_hook=_pairs, parse_constant=_constant, parse_int=_integer, parse_float=_number)
    except json.JSONDecodeError as fault:
        raise _ParseFault(str(fault)) from fault


def _trace_view(trace):
    return _reference._freeze(dict(outputs=trace.outputs, steps=trace.steps))


def check_boundaries():
    """Parser, finite/domain order, inactive gains, exact faults and preflight isolation."""
    if not __debug__:
        raise RuntimeError("Explicit IV61 boundary check refuses optimized Python (-O).")
    assert _reference._word(strict_json("-0")) == _reference._word(-0.0)
    assert _reference._word(strict_json("-0.0")) == _reference._word(-0.0)
    assert len(str(strict_json("1"*309))) == 309
    for source in ('{"q0":1,"q0":2}', '{"a":{"x":1,"x":2}}', "NaN", "Infinity", "-Infinity", "1e999", "1"*310):
        try:
            strict_json(source)
        except _ParseFault:
            pass
        else:
            raise AssertionError("Malformed JSON was accepted.")
    for value, expected_code, expected_reason in (
            ({}, "INVALID_INPUT", "state must have exactly " + ", ".join(_reference._FIELDS) + " as own fields."),
            (dict(DEFAULT_IV61, Hq=0, v3=float("nan")), "NONFINITE", "state.v3 must be an actual finite number."),
            (dict(DEFAULT_IV61, Hq=3, Hkv=2), "INVALID_INPUT", "Hq must be divisible by Hkv, with Hkv no greater than Hq."),
            (dict(DEFAULT_IV61, Hq=1, Hkv=1, q3=2), "INVALID_INPUT", "q3 must be between -1 and 1."),
            (dict(DEFAULT_IV61, key0=True), "NONFINITE", "state.key0 must be an actual finite number."),
            (dict(DEFAULT_IV61, k3=10**310), "NONFINITE", "state.k3 must be an actual finite number.")):
        result = derive_iv61(value)
        assert tuple(result) == ("status", "code", "reason")
        assert result == dict(status="unavailable", code=expected_code, reason=expected_reason)
    trace = group_trace()
    trace.add("prior", "Prior", "x=x", "Saved before a rejected evaluation.", dict(x=-0.0), dict(x=-0.0))
    before = _trace_view(trace)
    for value, prefix, code in ((dict(DEFAULT_IV61, Hq=3, Hkv=2, key0=0), "!", "INVALID_INPUT"),
                                (dict(DEFAULT_IV61, key0=0), "!", "INVALID_INPUT"),
                                (dict(DEFAULT_IV61, key0=0), "masked", "FULLY_MASKED_ROW")):
        try:
            evaluate_grouped(value, trace, prefix)
        except NumericalFault as fault:
            assert fault.code == code
        else:
            raise AssertionError("Invalid preflight was accepted.")
        assert _trace_view(trace) == before
    assert group_state(dict(DEFAULT_IV61, key0=-0.0))["key0"] == 0
    assert _reference._word(group_state(dict(DEFAULT_IV61, key0=-0.0))["key0"]) == _reference._word(-0.0)


def check_loading():
    """Ownership-scoped own/dependency rollback; never delete a replacement incumbent."""
    if not __debug__:
        raise RuntimeError("Explicit IV61 loading check refuses optimized Python (-O).")
    from importlib.machinery import ModuleSpec
    from unittest.mock import patch
    name, support_name = "_book_iv_p15_grouped_reference", "_book_iv_p15_grouped_decoder_support"
    path = Path(__file__).resolve().with_name("grouped_reference.py")
    support_path = path.with_name("decoder_reference.py")
    original = {key: sys.modules[key] for key in (name, support_name) if key in sys.modules}
    old_owned = getattr(_reference, "_owned_support", None)
    had_owned = hasattr(_reference, "_owned_support")
    sentinel = RuntimeError("loader sentinel")
    replacement = ModuleType("unexpected replacement")
    owned = ModuleType(support_name)
    owned.__file__ = str(support_path)
    owned.__spec__ = ModuleSpec(support_name, None, origin=str(support_path))
    class LoadHook:
        def __init__(self, target, replace_own, replace_dependency):
            if not __debug__:
                raise RuntimeError("Explicit IV61 load-hook constructor refuses optimized Python (-O).")
            self.target, self.replace_own, self.replace_dependency = target, replace_own, replace_dependency
        def create_module(self, spec):
            if not __debug__:
                raise RuntimeError("Explicit IV61 loader creation hook refuses optimized Python (-O).")
            return None
        def exec_module(self, module):
            if not __debug__:
                raise RuntimeError("Explicit IV61 loader execution hook refuses optimized Python (-O).")
            if self.target == name:
                if support_name not in sys.modules:
                    module._owned_support = owned
                    sys.modules[support_name] = owned
                if self.replace_dependency:
                    sys.modules[support_name] = replacement
            if self.replace_own:
                sys.modules[self.target] = replacement
            raise sentinel
    try:
        for key, loader in ((name, _load_reference), (support_name, _reference._load_support)):
            for incumbent in (None, replacement):
                sys.modules[key] = incumbent
                try:
                    loader()
                except ImportError:
                    assert sys.modules[key] is incumbent
                else:
                    raise AssertionError("Unexpected cache incumbent was accepted.")
        for target, loader, location in ((name, _load_reference, path), (support_name, _reference._load_support, support_path)):
            for replace_own in (False, True):
                for replace_dependency in (False, True):
                    for dependency_mode in ("absent", "trusted", "none"):
                        sys.modules.pop(name, None)
                        sys.modules.pop(support_name, None)
                        if target == name and dependency_mode != "absent":
                            sys.modules[support_name] = _reference._support if dependency_mode == "trusted" else None
                        spec = ModuleSpec(target, LoadHook(target, replace_own, replace_dependency), origin=str(location))
                        with patch.object(importlib.util, "spec_from_file_location", return_value=spec):
                            try:
                                loader()
                            except RuntimeError as fault:
                                assert fault is sentinel
                            else:
                                raise AssertionError("Unknown loader failure was hidden.")
                        if replace_own:
                            assert sys.modules[target] is replacement
                        else:
                            assert target not in sys.modules
                        if target == name:
                            if replace_dependency:
                                assert sys.modules[support_name] is replacement
                            elif dependency_mode == "trusted":
                                assert sys.modules[support_name] is _reference._support
                            elif dependency_mode == "none":
                                assert support_name in sys.modules and sys.modules[support_name] is None
                            else:
                                assert support_name not in sys.modules
    finally:
        for key in (name, support_name):
            sys.modules.pop(key, None)
        sys.modules.update(original)
        if had_owned:
            _reference._owned_support = old_owned
        elif hasattr(_reference, "_owned_support"):
            del _reference._owned_support
    assert _load_reference() is _reference
    assert _reference._load_support() is _reference._support
    assert group_trace is _reference._support.decoder_trace
    assert {Path(__file__).resolve(), Path(_reference.__file__).resolve(), Path(_reference._support.__file__).resolve()} == {
        path.with_name("iv61.py"), path, support_path}


def check_unknown():
    """Unknown code/subclass/programmer faults preserve exact identity on every public path."""
    if not __debug__:
        raise RuntimeError("Explicit IV61 unknown check refuses optimized Python (-O).")
    from unittest.mock import patch
    class UnknownNumericalFault(NumericalFault):
        pass
    for sentinel in (RuntimeError("unknown sentinel"), NumericalFault("UNKNOWN", "unknown code"), UnknownNumericalFault("INVALID_INPUT", "unknown class")):
        with patch.object(_reference, "_capture_state", side_effect=sentinel):
            for public in (derive_iv61, group_state):
                try:
                    public(dict(DEFAULT_IV61))
                except BaseException as fault:
                    assert fault is sentinel
                else:
                    raise AssertionError("Unknown exception identity was lost.")
            try:
                evaluate_grouped(dict(DEFAULT_IV61), group_trace(), "unknown")
            except BaseException as fault:
                assert fault is sentinel
            else:
                raise AssertionError("Helper swallowed unknown exception.")


def check_root():
    """Canonical public invariants; independent D alone owns admission."""
    if not __debug__:
        raise RuntimeError("Explicit IV61 root check refuses optimized Python (-O).")
    from unittest.mock import patch
    original = _reference._capture_state
    seen = []
    def capture(value):
        if not __debug__:
            raise RuntimeError("Explicit IV61 once-capture hook refuses optimized Python (-O).")
        seen.append(value)
        return original(value)
    state = dict(DEFAULT_IV61, q0=-0.0, q2=-0.0)
    with patch.object(_reference, "_capture_state", side_effect=capture):
        record = derive_iv61(state)
    assert seen == [state] and seen[0] is state
    assert tuple(record) == ("status", "outputs", "steps", "tensors", "texts")
    assert tuple(record["outputs"])[:14] == _reference._SUMMARY_FIELDS
    assert len(record["steps"]) == 111 and len(record["outputs"]) == 371
    assert len(record["tensors"]) == 28 and len(record["texts"]) == 20
    assert record["steps"][-1]["id"] == "finish"
    assert tuple(record["steps"][-1]["outputs"]) == _reference._SUMMARY_FIELDS
    assert record["outputs"]["frames"] == len(record["steps"])
    for frame in record["steps"]:
        for key, value in frame["outputs"].items():
            assert _reference._word(record["outputs"][frame["id"]+"_"+key]) == _reference._word(value)
    for source, arguments in ((0, ()), (1, (dict(DEFAULT_IV61), dict(DEFAULT_IV61)))):
        try:
            derive_iv61(*arguments)
        except TypeError:
            pass
        else:
            raise AssertionError("derive_iv61 must have one argument.")


def source_self_check():
    """Explicit aggregate; no query/import path invokes this or a child implicitly."""
    if not __debug__:
        raise RuntimeError("Explicit IV61 aggregate check refuses optimized Python (-O).")
    _reference.check_mechanism()
    _reference.check_captures()
    _reference.check_public()
    check_boundaries()
    check_loading()
    check_unknown()
    check_root()
    check_cli()
    check_trace_protocol()
    check_probes()




def run():
    """Zero Python arguments: default/noargs, full JSON replacement, stdin or explicit checks."""
    args = sys.argv[1:]
    if args == ["--self-check"]:
        source_self_check()
        return 0
    if len(args) > 1 or (args and args[0].startswith("--")):
        print("Usage: iv61.py [JSON|-|--self-check]", file=sys.stderr)
        return 2
    if not args:
        value = dict(DEFAULT_IV61)
    else:
        try:
            value = strict_json(sys.stdin.read() if args[0] == "-" else args[0])
        except _ParseFault as fault:
            if type(fault) is not _ParseFault:
                raise
            print(json.dumps(dict(status="unavailable", code="INVALID_INPUT", reason=str(fault)), allow_nan=False))
            return 0
    print(json.dumps(derive_iv61(value), allow_nan=False))
    return 0


def check_cli():
    """Direct real CLI default/replacement/stdin/known faults; unsupported modes are misuse."""
    if not __debug__:
        raise RuntimeError("Explicit IV61 CLI check refuses optimized Python (-O).")
    from contextlib import redirect_stdout, redirect_stderr
    from io import StringIO
    from unittest.mock import patch
    for args, stdin, status in ((["--unknown"], "", 2), (["{}", "{}"], "", 2),
            (["--verify"], "", 2), (["--verify", "{}"], "", 2),
            (["{}"], "", 0), (["-"], "{}", 0), (["NaN"], "", 0),
            (['{"Hq":1,"Hq":2}'], "", 0)):
        output, errors = StringIO(), StringIO()
        with patch.object(sys, "argv", ["iv61.py"] + args), patch.object(sys, "stdin", StringIO(stdin)):
            with redirect_stdout(output), redirect_stderr(errors):
                assert run() == status
        if status == 2:
            assert not output.getvalue() and errors.getvalue().startswith("Usage:")
        else:
            result = strict_json(output.getvalue())
            assert tuple(result) == ("status", "code", "reason")
            assert result["status"] == "unavailable" and result["code"] == "INVALID_INPUT"
            assert not errors.getvalue()
    for args, stdin in (([], ""), ([json.dumps(dict(DEFAULT_IV61))], ""), (["-"], json.dumps(dict(DEFAULT_IV61)))):
        output = StringIO()
        with patch.object(sys, "argv", ["iv61.py"]+args), patch.object(sys, "stdin", StringIO(stdin)), redirect_stdout(output):
            assert run() == 0
        result = strict_json(output.getvalue())
        assert tuple(result) == ("status","outputs","steps","tensors","texts")
        assert result["status"] == "defined" and result["outputs"]["frames"] == 111
    sentinel = RuntimeError("CLI unknown sentinel")
    with patch.object(sys, "argv", ["iv61.py"]), patch.object(_reference, "_capture_state", side_effect=sentinel):
        try:
            run()
        except RuntimeError as fault:
            assert fault is sentinel
        else:
            raise AssertionError("CLI hid an unknown query exception.")
    try:
        run([])
    except TypeError:
        pass
    else:
        raise AssertionError("run must have zero Python arguments.")


def check_trace_protocol():
    """Direct generic collector copies, canonical indices, once capture and typed failures."""
    if not __debug__:
        raise RuntimeError("Explicit IV61 trace protocol check refuses optimized Python (-O).")
    trace = group_trace()
    trace.add("_", "Alias", "x=x", "__proto__ assignment is omitted.", {}, {"proto__":1.0})
    assert "__proto__" not in trace.outputs
    trace.add("a", "First", "x=x", "First alias.", {"2":2, "0":-0.0, "01":1}, {"b_c":-0.0})
    trace.add("a_b", "Second", "x=x", "Overwrite same alias.", {}, {"c":1.0})
    assert tuple(trace.steps[1]["inputs"]) == ("0", "2", "01")
    assert trace.outputs["a_b_c"] == 1.0
    before = _trace_view(trace)
    try:
        trace.add("a", "Duplicate", "x=x", "Reject before nonfinite operands.", {"x":True}, {})
    except NumericalFault as fault:
        assert fault.code == "INVALID_INPUT" and fault.reason == "Trace IDs must be nonempty and unique."
    else:
        raise AssertionError("Duplicate trace ID was accepted.")
    assert _trace_view(trace) == before
    class Items:
        def __init__(self):
            if not __debug__:
                raise RuntimeError("Explicit IV61 items constructor refuses optimized Python (-O).")
            self.calls = 0
        def items(self):
            if not __debug__:
                raise RuntimeError("Explicit IV61 items capture hook refuses optimized Python (-O).")
            self.calls += 1
            return [("x", -0.0)]
    values = Items()
    trace.add("once", "Once", "x=x", "Read trusted items once.", values, {})
    assert values.calls == 1 and _reference._word(trace.steps[-1]["inputs"]["x"]) == _reference._word(-0.0)


def check_probes():
    """Real canonical declarations/aliases and failure inside the first real aggregate check."""
    if not __debug__:
        raise RuntimeError("Explicit IV61 source probes refuse optimized Python (-O).")
    from unittest.mock import patch
    for function, arity in ((group_state,1), (group_trace,0), (evaluate_grouped,3), (derive_iv61,1), (run,0),
                            (_reference._scalar_graph,2), (_reference._Capture.__init__,1)):
        assert function.__code__.co_argcount == arity
    assert group_state is _reference.group_state and evaluate_grouped is _reference.evaluate_grouped
    assert DEFAULT_IV61 is _reference.DEFAULT_IV61
    assert group_trace is _reference._support.decoder_trace
    assert Path(group_state.__code__.co_filename).resolve() == Path(_reference.__file__).resolve()
    assert Path(derive_iv61.__code__.co_filename).resolve() == Path(__file__).resolve()
    sentinel = RuntimeError("inside-real-first-check")
    first_code = _reference.check_mechanism.__code__
    with patch.object(_reference, "_scalar_graph", side_effect=sentinel):
        for entry in (_reference.check_mechanism, source_self_check):
            try:
                entry()
            except RuntimeError as fault:
                assert fault is sentinel
            else:
                raise AssertionError("Real first-check error did not escape.")
        with patch.object(sys, "argv", ["iv61.py", "--self-check"]):
            try:
                run()
            except RuntimeError as fault:
                assert fault is sentinel
            else:
                raise AssertionError("CLI hid real first-check failure.")
    assert _reference.check_mechanism.__code__ is first_code


if __name__ == "__main__":
    raise SystemExit(run())
