"""IV60 strict canonical entry with owner-adopted complete public records.

No checks run implicitly. All execution, including this entry, remains UNRUN.
The complete same-folder project closure is this entry, variants_reference.py,
and readonly decoder_reference.py; NumPy is an external storage dependency.
"""
import importlib.util
import json
from pathlib import Path
import sys


def _load_reference():
    path = Path(__file__).resolve().with_name("variants_reference.py")
    name = "_book_iv_p15_variants_reference"
    if name in sys.modules:
        module = sys.modules[name]
        if Path(module.__file__).resolve() != path:
            raise ImportError("IV60 reference module identity collision.")
        return module
    spec = importlib.util.spec_from_file_location(name, path)
    if spec is None or spec.loader is None:
        raise ImportError("IV60 reference loader unavailable.")
    module = importlib.util.module_from_spec(spec)
    sys.modules[name] = module
    try:
        spec.loader.exec_module(module)
    except BaseException:
        if sys.modules.get(name) is module:
            del sys.modules[name]
        raise
    return module


_reference = _load_reference()
NumericalFault = _reference.NumericalFault
DEFAULT_IV60 = _reference.DEFAULT_IV60
variant_state = _reference.variant_state
variant_trace = _reference.variant_trace
evaluate_variant = _reference.evaluate_variant
derive_iv60 = _reference.derive_iv60


def run():
    """Strict zero arguments; derive the complete default record."""
    return derive_iv60(DEFAULT_IV60)


def _pairs(items):
    result = {}
    for key, value in items:
        if key in result:
            raise NumericalFault("INVALID_INPUT", "Duplicate JSON field: " + key)
        result[key] = value
    return result


def _integer(token):
    digits = token[1:] if token.startswith("-") else token
    if len(digits) > 309:
        raise NumericalFault("INVALID_INPUT", "JSON integers are limited locally to 309 digits.")
    return -0.0 if token == "-0" else int(token)


def _float(token):
    value = float(token)
    if not _reference.math.isfinite(value):
        raise NumericalFault("NONFINITE", "JSON numbers must be finite.")
    return value


def _constant(token):
    raise NumericalFault("NONFINITE", "JSON numbers must be finite: " + token)


def _parse(text):
    try:
        return json.loads(text, object_pairs_hook=_pairs, parse_int=_integer,
                          parse_float=_float, parse_constant=_constant)
    except json.JSONDecodeError as error:
        raise NumericalFault("INVALID_INPUT", "Expected one complete JSON state.") from error


def _fault_record(fault):
    return _reference._fault_record(fault)


def _dispatch_cli(arguments, reader):
    option = arguments[0] if len(arguments) == 1 else ""
    unknown_option = (option.startswith("-") and option not in ("-", "--self-check", "-Infinity")
                      and (len(option) < 2 or option[1] not in "0123456789"))
    if len(arguments) > 1 or unknown_option:
        return 2, "usage: iv60.py [COMPLETE_JSON_STATE | - | --self-check]"
    if arguments == ["--self-check"]:
        check_self()
        return 0, "Explicit IV60 checks completed."
    try:
        if not arguments:
            return 0, run()
        text = reader() if arguments[0] == "-" else arguments[0]
        return 0, derive_iv60(_parse(text))
    except NumericalFault as fault:
        return 0, _fault_record(fault)


def _cli(arguments, stdin, stdout, stderr):
    status, record = _dispatch_cli(arguments, stdin.read)
    if status == 2:
        stderr.write(record + "\n")
    else:
        stdout.write(json.dumps(record, ensure_ascii=False, allow_nan=False) + "\n")
    return status


def check_cli():
    _reference._explicit_checks_only()
    import io
    _require = _reference._require
    _expect_fault = _reference._expect_fault
    _expect_fault("INVALID_INPUT", lambda: _parse('{"q":1,"q":2}'))
    _expect_fault("NONFINITE", lambda: _parse('{"q":NaN}'))
    _expect_fault("NONFINITE", lambda: _parse('{"q":Infinity}'))
    _expect_fault("NONFINITE", lambda: _parse('-Infinity'))
    _expect_fault("NONFINITE", lambda: _parse('{"q":1e309}'))
    _expect_fault("INVALID_INPUT", lambda: _parse("1"*310))
    _expect_fault("INVALID_INPUT", lambda: _parse('{} {}'))
    _expect_fault("INVALID_INPUT", lambda: _parse('[] trailing'))
    _require(_reference._word(_parse('-0')) == _reference._word(-0.0), "JSON integer -0 erased.")
    _require(_reference._word(_parse('-0.0')) == _reference._word(-0.0), "JSON float -0 erased.")
    _require(type(_parse('1'*309)) is int, "309-digit local integer rejected.")
    for arguments in (("--unknown",), ("-x",), ("{}", "{}"), ("--self-check", "{}")):
        stdout, stderr = io.StringIO(), io.StringIO()
        _require(_cli(list(arguments), io.StringIO(), stdout, stderr) == 2, "CLI misuse must exit2.")
        _require(not stdout.getvalue() and bool(stderr.getvalue()), "CLI misuse output channel wrong.")
    digit_limit = sys.get_int_max_str_digits() if hasattr(sys, "get_int_max_str_digits") else None
    _parse('1'*309)
    _require((sys.get_int_max_str_digits() if hasattr(sys, "get_int_max_str_digits") else None) == digit_limit,
             "Parser changed a process-wide digit policy.")
    original_self = check_self
    def hidden_check():
        raise AssertionError("Ordinary query invoked explicit checks.")
    globals()["check_self"] = hidden_check
    try:
        _require(run()["status"] == "defined" and derive_iv60({})["status"] == "unavailable",
                 "Ordinary query/fault behavior changed.")
    finally:
        globals()["check_self"] = original_self
    complete = json.dumps(dict(DEFAULT_IV60, q=0, query00=-0.0))
    for arguments, incoming, state in (([], "", DEFAULT_IV60), ([complete], "", _parse(complete)),
                                       (["-"], complete, _parse(complete))):
        stdout, stderr = io.StringIO(), io.StringIO()
        _require(_cli(arguments, io.StringIO(incoming), stdout, stderr) == 0, "Valid CLI must exit0.")
        _require(not stderr.getvalue(), "Valid CLI wrote stderr.")
        actual = _parse(stdout.getvalue())
        _reference._same(actual, derive_iv60(state))
        _require(tuple(actual) == ("status", "outputs", "steps", "tensors", "texts"), "CLI root schema changed.")
    _require(_reference._word(_parse(complete)["query00"]) == _reference._word(-0.0), "CLI input -0 lost.")
    for text, code in (('{}', "INVALID_INPUT"), ('{"q":1,"q":2}', "INVALID_INPUT"),
                       ('{"q":1e309}', "NONFINITE"), ('1'*310, "INVALID_INPUT"),
                       ('1'*309, "INVALID_INPUT"), ('-0', "INVALID_INPUT"),
                       ('{"q":NaN}', "NONFINITE"), ('-Infinity', "NONFINITE"), ('{} {}', "INVALID_INPUT"),
                       (json.dumps(dict(DEFAULT_IV60, mode=1, key0=0)), "FULLY_MASKED_ROW")):
        stdout, stderr = io.StringIO(), io.StringIO()
        _require(_cli([text], io.StringIO(), stdout, stderr) == 0, "Known JSON/semantic fault must exit0.")
        actual = _parse(stdout.getvalue())
        _require(not stderr.getvalue() and tuple(actual) == ("status", "code", "reason") and
                 actual["status"] == "unavailable" and actual["code"] == code, "Actual fault JSON changed.")
    original_derive, marker = derive_iv60, MemoryError("Resource identity")
    try:
        def fail(value):
            raise marker
        globals()["derive_iv60"] = fail
        try:
            _dispatch_cli([complete], lambda: "")
        except MemoryError as error:
            _require(error is marker, "Resource exception identity changed.")
        else:
            raise AssertionError("Resource error swallowed.")
    finally:
        globals()["derive_iv60"] = original_derive
    try:
        run(DEFAULT_IV60)
    except TypeError:
        pass
    else:
        raise AssertionError("run accepted an argument.")
    _require(_load_reference() is _reference, "Reference loader identity changed.")
    _require(Path(_reference.__file__).resolve() == Path(__file__).resolve().with_name("variants_reference.py"),
             "Reference escaped same-folder closure.")
    _require(NumericalFault is _reference._support.NumericalFault, "Entry fault identity changed.")
    _require(sys.modules.get("_book_iv_p15_variants_reference") is _reference, "Reference cached key changed.")
    for name in ("variant_state", "variant_trace", "evaluate_variant", "derive_iv60"):
        function = globals()[name]
        _require(function is getattr(_reference, name) and function.__code__ is getattr(_reference, name).__code__,
                 "Entry public code identity changed.")
    for function, arity in ((_load_reference, 0), (run, 0), (_pairs, 1), (_integer, 1), (_float, 1),
                             (_constant, 1), (_parse, 1), (_fault_record, 1), (_dispatch_cli, 2), (_cli, 4),
                             (check_cli, 0), (check_self, 0)):
        _require(function.__module__ == __name__ and function.__code__.co_argcount == arity and
                 Path(function.__code__.co_filename).resolve() == Path(__file__).resolve(),
                 "Entry declaration/code identity changed.")


def check_self():
    _reference._explicit_checks_only()
    _reference.check_mechanism()
    _reference.check_boundaries()
    _reference.check_closure()
    _reference.check_public_binding()
    _reference.check_copies()
    _reference.check_capture_callbacks()
    check_cli()


if __name__ == "__main__":
    raise SystemExit(_cli(sys.argv[1:], sys.stdin, sys.stdout, sys.stderr))
