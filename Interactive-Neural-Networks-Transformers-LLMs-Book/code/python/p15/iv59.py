"""IV59 adopted full-root canonical entrypoint; all checks UNRUN.

No implicit checks. Project closure: this file + adjacent decoder_reference.py.
"""
import importlib.util
import json
import math
from pathlib import Path
import sys

_spec = importlib.util.spec_from_file_location(
    "_p15_iv59_decoder_reference", Path(__file__).resolve().with_name("decoder_reference.py"))
if _spec is None or _spec.loader is None:
    raise ImportError("Cannot load adjacent decoder_reference.py")
_reference = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(_reference)

DEFAULT_IV59 = _reference.DEFAULT_IV59
NumericalFault = _reference.NumericalFault
decoder_state = _reference.decoder_state
decoder_trace = _reference.decoder_trace
decoder_block = _reference.decoder_block
evaluate_decoder = _reference.evaluate_decoder


def derive_iv59(value):
    try:
        state = decoder_state(value)
        trace = decoder_trace()
        trace.add("setup", "Capture the complete two-block decoder toy",
                  "X0=E[observedIds]+P; Y1=block1(X0); Y2=block2(Y1); logits=Y2*U+bias; probabilities=stableClassSoftmax(logits)",
                  "Sixteen actual finite inputs are captured before domains. Both observed positions traverse both pre-norm blocks, every width-three FFN coordinate and the same three-class readout. These owner-authored parameters are hand-set; no training or generation step is hidden.",
                  dict(state), dict(state, B=1, T=2, D=2, H=1, Dk=2, Dv=2, M=3, Vocab=3, blockCount=2, rawInputCount=16))
        evaluated = evaluate_decoder(state, trace, "decoder")
        summary = dict(nextTokenId=evaluated["nextTokenId"], nextTokenProbability=evaluated["nextTokenProbability"],
                       blockCount=2, observedPositions=2, featureWidth=2, hiddenWidth=3, vocabularySize=3,
                       sqrtCalls=sum(leaf["kind"] == "sqrt" for leaf in evaluated["natives"]),
                       expCalls=sum(leaf["kind"] == "exp" for leaf in evaluated["natives"]),
                       nativeElementaryCalls=len(evaluated["natives"]), frames=len(trace.steps)+1, tensorCount=len(evaluated["tensors"]))
        trace.add("finish", "Recommend from the last observed position",
                  "nextTokenId=argmaxIds[1]; nextTokenProbability=selectedProbabilities[1]",
                  "Copy the selected ID and probability from position one, after both actual blocks. Position zero remains inspectable. Counts describe the declared source graph; they measure neither hardware work nor training, and no token is appended.",
                  dict(lastPosition=1, index=evaluated["argmaxIndices"][1], tokenId=evaluated["argmaxIds"][1], probability=evaluated["selectedProbabilities"][1]), summary)
        texts = dict(evaluated["texts"],
            graphStages=["Observed token IDs", "Embedding lookup", "Absolute position addition", "Pre-norm causal block 1", "Pre-norm causal block 2", "Three-class readout", "Stable class probabilities", "Last-row greedy recommendation"],
            graphTensorIds=["decoder_TokenIds", "decoder_Embeddings", "decoder_Features", "decoder_block1_Output", "decoder_block2_Output", "decoder_Logits", "decoder_Probabilities", "decoder_ArgmaxIds"],
            block1NativeIds=evaluated["block1"]["texts"]["nativeIds"], block1NativeKinds=evaluated["block1"]["texts"]["nativeKinds"],
            block2NativeIds=evaluated["block2"]["texts"]["nativeIds"], block2NativeKinds=evaluated["block2"]["texts"]["nativeKinds"],
            tracePolicy="Every actual primitive frame is retained with prefixed block IDs and unchanged kernel label, equation, explanation and operand-key order. The local factory captures finite inputs/outputs once, checks nonempty unique IDs before operands and the 512 cap after operands, then freezes detached frames. Every frame output appears as frameId_key in root outputs; no alias recomputes arithmetic.",
            summaryPolicy="nextTokenId is the last observed row selected token ID (VALUE); nextTokenProbability is its unchanged actual probability word. All other primary summaries are integer VALUE source counts. Root nativeIds/nativeKinds bind decoder_NativeArguments input/output rows and decoder_NativeKinds codes; block native tensors/texts bind the identical occurrences again.",
            validationPolicy="SOURCE IMPLEMENTATION ONLY. All tests, independent executable authority, canonical parity, typecheck, build, browser, accessibility and offline checks are UNRUN under the human FluxGeo hold. Source adoption and validation belong to the owner; this record is not runtime acceptance.")
        outputs = dict(summary)
        for step in trace.steps:
            for key, entry in step["outputs"].items():
                alias = step["id"] + "_" + key
                if alias in outputs:
                    raise RuntimeError("IV59 output aliases must be unique.")
                outputs[alias] = entry
        return _reference._freeze(dict(status="defined", outputs=outputs, steps=trace.steps, tensors=evaluated["tensors"], texts=texts))
    except NumericalFault as fault:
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
    # Raw16 cannot admit an integer this large; avoid interpreter digit limits.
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
        return json.loads(source, object_pairs_hook=_pairs, parse_constant=_constant,
                          parse_int=_integer, parse_float=_number)
    except json.JSONDecodeError as fault:
        raise _ParseFault(str(fault)) from fault


def source_self_check():
    if not __debug__:
        raise RuntimeError("Explicit IV59 self-check refuses optimized Python (-O).")
    _reference.check_mechanism()
    _reference.check_public()
    check_root()
    check_boundaries()
    check_cli()


def run():
    """Zero Python arguments; process argv selects default/JSON/stdin/check."""
    args = sys.argv[1:]
    if args == ["--self-check"]:
        source_self_check()
        print("IV59 canonical explicit self-checks completed; independent owner admission is separate.")
        return 0
    if len(args) > 1 or (args and args[0].startswith("--")):
        print("Usage: iv59.py [JSON|-|--self-check]", file=sys.stderr)
        return 2
    if not args:
        value = dict(DEFAULT_IV59)
    else:
        source = sys.stdin.read() if args[0] == "-" else args[0]
        try:
            value = strict_json(source)
        except _ParseFault as fault:
            print(json.dumps(dict(status="unavailable", code="INVALID_INPUT", reason=str(fault)), allow_nan=False))
            return 0
    print(json.dumps(derive_iv59(value), allow_nan=False))
    return 0


# Explicit check definitions follow; ordinary imports/queries never call them.


def check_boundaries():
    if not __debug__:
        raise RuntimeError("Explicit boundary self-check refuses optimized Python (-O).")
    import struct

    def fault(operation, code, *args):
        try:
            operation(*args)
        except NumericalFault as caught:
            assert caught.code == code
        else:
            raise AssertionError("Expected " + code)

    default = dict(DEFAULT_IV59)
    for value in (None, [], True, {}, dict(default, extra=1),
                  dict(default, token1=97.5), dict(default, token0=0),
                  dict(default, positionScale=-0.5), dict(default, q1=2),
                  dict(default, biasA=3), dict(default, q2=10**400)):
        fault(decoder_state, "INVALID_INPUT", value)
    for value in (dict(default, token0=True), dict(default, token1="97"),
                  dict(default, q1=float("nan")), dict(default, biasEOS=float("inf"))):
        fault(decoder_state, "NONFINITE", value)
    for value, code, reason in (
        (dict(default, token0=0, biasEOS=float("inf")), "NONFINITE", "state.biasEOS must be an actual finite number."),
        (dict(default, q1=2, biasA="0"), "NONFINITE", "state.biasA must be an actual finite number."),
        (dict(default, q1=10**400), "INVALID_INPUT", "q1 must be between -1 and 1.")):
        result = derive_iv59(value)
        assert tuple(result) == ("status", "code", "reason")
        assert result == dict(status="unavailable", code=code, reason=reason)
    class Record(dict):
        def __getitem__(self, key):
            raise AssertionError("Custom access must not run.")
    fault(decoder_state, "INVALID_INPUT", Record(default))
    state = decoder_state(dict(default, q1=-0.0, biasA=-0.0))
    assert struct.pack(">d", state["q1"]) == struct.pack(">d", -0.0)
    assert struct.pack(">d", state["biasA"]) == struct.pack(">d", -0.0)
    gains = dict(q=1, k=1, v=1, o=1, f=1)
    for features in ([], [1], [1, 2, 3], [1]*8, (1, 2)):
        fault(decoder_block, "INVALID_INPUT", features, gains, decoder_trace(), "block")
    for features in ([17, 0], [10**400, 0]):
        fault(decoder_block, "INVALID_INPUT", features, gains, decoder_trace(), "block")
    for bad in ({}, dict(gains, k=2), dict(gains, extra=0)):
        fault(decoder_block, "INVALID_INPUT", [1, 0], bad, decoder_trace(), "block")
    for features in ([True, 0], [float("nan"), 0], [0, float("inf")]):
        fault(decoder_block, "NONFINITE", features, gains, decoder_trace(), "block")
    for bad in (dict(gains, q=True), dict(gains, f=float("inf"))):
        fault(decoder_block, "NONFINITE", [1, 0], bad, decoder_trace(), "block")
    # Exact built-ins reject Python accessor analogues without evaluating them.
    class FeatureList(list):
        def __iter__(self):
            raise AssertionError("Custom list access must not run.")
    class Accessors:
        @property
        def token0(self):
            raise AssertionError("Descriptor must not run.")
    fault(decoder_state, "INVALID_INPUT", Accessors())
    fault(decoder_block, "INVALID_INPUT", FeatureList([1, 0]), gains, decoder_trace(), "block")
    fault(decoder_block, "INVALID_INPUT", [17, 0], Accessors(), decoder_trace(), "bad-prefix")
    fault(decoder_block, "NONFINITE", [0, float("inf")], Accessors(), decoder_trace(), "bad-prefix")
    fault(decoder_block, "NONFINITE", [1, 0], dict(gains, q=2, f=False), decoder_trace(), "bad-prefix")
    fault(decoder_block, "INVALID_INPUT", [1, 0], dict(gains, q=2), decoder_trace(), "bad-prefix")
    for prefix in ("", "1block", "é", "a-b", "a\n", None):
        fault(decoder_block, "INVALID_INPUT", [1, 0], gains, decoder_trace(), prefix)
        fault(evaluate_decoder, "INVALID_INPUT", default, decoder_trace(), prefix)
    assert tuple(decoder_block([1, 0], gains, decoder_trace(), "block")) == ("features", "gains", "output", "natives", "tensors", "texts")
    assert derive_iv59(default)["status"] == "defined"
    assert derive_iv59({})["code"] == "INVALID_INPUT"
    trace = decoder_trace()
    trace.add("same", "label", "equation", "explanation", dict(x=1.0), dict(y=2.0))
    fault(trace.add, "INVALID_INPUT", "same", "label", "equation", "explanation", dict(x=1.0), dict(y=2.0))
    for i in range(511):
        trace.add("frame" + str(i), "label", "equation", "explanation", dict(x=1.0), dict(y=2.0))
    fault(trace.add, "UNSUPPORTED_SIZE", "full", "label", "equation", "explanation", dict(x=1.0), dict(y=2.0))
    assert len(trace.steps) == 512
    # Trusted observer getters are captured once; duplicate-ID and full-cap precedence differ.
    marker = RuntimeError("observer sentinel")
    class Observed:
        def __init__(self):
            self.reads = 0
        def items(self):
            self.reads += 1
            return [("x", -0.0)]
    class Throwing:
        def items(self):
            raise marker
    observed = Observed()
    fresh = decoder_trace()
    fresh.add("once", "label", "equation", "explanation", observed, dict(y=1.0))
    assert observed.reads == 1
    assert struct.pack(">d", fresh.steps[0]["inputs"]["x"]) == struct.pack(">d", -0.0)
    fault(fresh.add, "INVALID_INPUT", "once", "label", "equation", "explanation", Throwing(), {})
    fault(trace.add, "NONFINITE", "fullFinite", "label", "equation", "explanation", dict(x=float("nan")), {})
    for observer in (fresh, trace):
        try:
            observer.add("explode", "label", "equation", "explanation", Throwing(), {})
        except RuntimeError as caught:
            assert caught is marker
        else:
            raise AssertionError("Observer error must escape before capacity.")
    for value in (10**400, -(10**400)):
        fault(fresh.add, "NONFINITE", "hugeInput", "label", "equation", "explanation", dict(x=value), {})
        fault(fresh.add, "NONFINITE", "hugeOutput", "label", "equation", "explanation", {}, dict(y=value))
        fault(trace.add, "NONFINITE", "hugeBeforeCap", "label", "equation", "explanation", dict(x=value), {})
    fresh.add("finiteInteger", "label", "equation", "explanation", dict(x=10**300, z=-0.0), dict(y=-(10**300), count=2))
    assert type(fresh.steps[-1]["inputs"]["x"]) is float
    assert math.isfinite(fresh.steps[-1]["inputs"]["x"])
    assert fresh.steps[-1]["outputs"]["count"] == 2
    assert struct.pack(">d", fresh.steps[-1]["inputs"]["z"]) == struct.pack(">d", -0.0)
    try:
        fresh.steps = []
    except TypeError:
        pass
    else:
        raise AssertionError("Observer container must be immutable.")
    saved = globals()["evaluate_decoder"]
    try:
        for marker in (MemoryError("resource"), RuntimeError("unknown"), TypeError("programmer")):
            def explode(value, trace, prefix):
                raise marker
            globals()["evaluate_decoder"] = explode
            try:
                derive_iv59(default)
            except BaseException as caught:
                assert caught is marker
            else:
                raise AssertionError("Unknown failure must escape identity.")
    finally:
        globals()["evaluate_decoder"] = saved


def check_cli():
    if not __debug__:
        raise RuntimeError("Explicit CLI self-check refuses optimized Python (-O).")
    import contextlib
    import io

    import struct
    for literal in ("-0", "-0.0"):
        parsed = strict_json(literal)
        assert type(parsed) is float and struct.pack(">d", parsed) == struct.pack(">d", -0.0)
    parsed = strict_json('{"q1":-0}')
    assert struct.pack(">d", parsed["q1"]) == struct.pack(">d", -0.0)
    for literal in ("1e999", "-1e999", "NaN", "Infinity", "-Infinity", "{", '{"x":{"a":1,"a":2}}', "9"*5000):
        try:
            strict_json(literal)
        except _ParseFault:
            pass
        else:
            raise AssertionError("Expected actual known parse carrier.")

    saved_argv, saved_stdin = sys.argv, sys.stdin
    saved_check, saved_parser, saved_derive = source_self_check, strict_json, derive_iv59

    def invoke(args, stdin=""):
        sys.argv, sys.stdin = ["iv59.py", *args], io.StringIO(stdin)
        output, error = io.StringIO(), io.StringIO()
        with contextlib.redirect_stdout(output), contextlib.redirect_stderr(error):
            code = run()
        return code, output.getvalue(), error.getvalue()

    def forbidden():
        raise AssertionError("Ordinary query ran a check.")

    try:
        globals()["source_self_check"] = forbidden
        for args, stdin in (([], ""), ([json.dumps(dict(DEFAULT_IV59))], ""),
                            (["-"], json.dumps(dict(DEFAULT_IV59)))):
            code, output, error = invoke(args, stdin)
            assert code == 0 and not error
            assert json.loads(output)["status"] == "defined"
        for source in ("{", "{}", "null", "true", '{"token0":97,"token0":98}',
                       '{"q1":NaN}', '{"q1":Infinity}', '{"q1":1e999}', "9"*5000):
            code, output, error = invoke([source])
            assert code == 0 and not error and json.loads(output)["code"] == "INVALID_INPUT"
        for args in (["--unknown"], ["{}", "{}"], ["--self-check", "{}"]):
            code, output, error = invoke(args)
            assert code == 2 and not output and "Usage:" in error
        received = []
        def query(value):
            received.append(value)
            return dict(status="unavailable", code="SENTINEL", reason="test capture")
        globals()["derive_iv59"] = query
        code, output, error = invoke(["{}"])
        assert code == 0 and not error and received == [{}]
        # The explicit check branch must propagate failures, outside parse catch.
        marker = RuntimeError("explicit check sentinel")
        def failed_check():
            raise marker
        globals()["source_self_check"] = failed_check
        try:
            invoke(["--self-check"])
        except RuntimeError as caught:
            assert caught is marker
        else:
            raise AssertionError("Explicit check error was swallowed.")
        for marker in (MemoryError("parse resource"), RuntimeError("parse unknown"),
                       ValueError("parse unknown value"), json.JSONDecodeError("injected outside actual parser", "", 0)):
            def failed_parser(source):
                raise marker
            globals()["strict_json"] = failed_parser
            try:
                invoke(["{}"])
            except BaseException as caught:
                assert caught is marker
            else:
                raise AssertionError("Unknown parser failure was swallowed.")
    finally:
        sys.argv, sys.stdin = saved_argv, saved_stdin
        globals()["source_self_check"], globals()["strict_json"], globals()["derive_iv59"] = saved_check, saved_parser, saved_derive



def check_root():
    """Explicit whole-root shape/alias/native/selection checks; UNRUN source."""
    if not __debug__:
        raise RuntimeError("Explicit root self-check refuses optimized Python (-O).")
    import struct

    def words(values):
        return [struct.pack(">d", value) for value in values]

    default = dict(DEFAULT_IV59)
    for state in (default, dict(default, o1=0.0, f1=0.0, o2=0.0, f2=0.0),
                  dict(default, token0=512, token1=98, positionScale=-0.0, q1=-0.0, biasEOS=-0.0)):
        root = derive_iv59(state)
        assert tuple(root) == ("status", "outputs", "steps", "tensors", "texts")
        assert root["status"] == "defined"
        assert (len(root["steps"]), len(root["tensors"]), len(root["outputs"]), len(root["texts"])) == (198, 115, 642, 25)
        assert sum(len(record["values"]) for record in root["tensors"]) == 640
        summary_keys = ("nextTokenId", "nextTokenProbability", "blockCount", "observedPositions", "featureWidth", "hiddenWidth", "vocabularySize",
                        "sqrtCalls", "expCalls", "nativeElementaryCalls", "frames", "tensorCount")
        assert tuple(root["outputs"])[:12] == summary_keys
        assert list(root["outputs"].values())[2:12] == [2, 2, 2, 3, 3, 10, 12, 22, 198, 115]
        frames = {frame["id"]: frame for frame in root["steps"]}
        table = {record["id"]: record for record in root["tensors"]}
        expected_aliases = []
        for frame in root["steps"]:
            assert tuple(frame) == ("id", "label", "equation", "explanation", "inputs", "outputs")
            for key, value in frame["outputs"].items():
                alias = frame["id"] + "_" + key
                expected_aliases.append(alias)
                assert words([value]) == words([root["outputs"][alias]])
        assert tuple(root["outputs"])[12:] == tuple(expected_aliases)
        assert tuple(frames["setup"]["inputs"]) == tuple(DEFAULT_IV59)
        assert tuple(frames["setup"]["outputs"]) == tuple(DEFAULT_IV59) + ("B", "T", "D", "H", "Dk", "Dv", "M", "Vocab", "blockCount", "rawInputCount")
        assert tuple(frames["finish"]["outputs"]) == summary_keys
        assert tuple(root["texts"])[16:] == ("graphStages", "graphTensorIds", "block1NativeIds", "block1NativeKinds", "block2NativeIds", "block2NativeKinds", "tracePolicy", "summaryPolicy", "validationPolicy")
        assert words(table["decoder_Raw"]["values"][2:]) == words([state[key] for key in tuple(DEFAULT_IV59)[2:]])
        assert table["decoder_Raw"]["values"][:2] == [state["token0"], state["token1"]]
        assert words(table["decoder_block2_Features"]["values"]) == words(table["decoder_block1_Output"]["values"])
        for t in range(2):
            for c in range(3):
                readout = frames[f"decoder_readout_{t}_{c}"]["outputs"]
                assert words(table["decoder_Readout"]["values"][4*(3*t+c):4*(3*t+c)+4]) == words(readout.values())
                assert words([table["decoder_Logits"]["values"][3*t+c]]) == words([readout["logit"]])
                assert words([table["decoder_Probabilities"]["values"][3*t+c]]) == words([frames[f"decoder_classProbability_{t}_{c}"]["outputs"]["probability"]])
            selected = frames[f"decoder_argmax_{t}"]["outputs"]
            assert selected["index"] == table["decoder_ArgmaxIndices"]["values"][t]
            assert selected["tokenId"] == table["decoder_ArgmaxIds"]["values"][t]
            assert words([selected["probability"]]) == words([table["decoder_SelectedProbabilities"]["values"][t]])
            assert words([selected["probability"]]) == words([table["decoder_Probabilities"]["values"][3*t+selected["index"]]])
        assert root["outputs"]["nextTokenId"] == frames["finish"]["inputs"]["tokenId"] == table["decoder_ArgmaxIds"]["values"][1]
        assert words([root["outputs"]["nextTokenProbability"]]) == words([frames["finish"]["inputs"]["probability"]]) == words([table["decoder_SelectedProbabilities"]["values"][1]])
        arguments = table["decoder_NativeArguments"]["values"]
        natives = [dict(id=identifier, kind=kind, input=arguments[2*i], output=arguments[2*i+1])
                   for i, (identifier, kind) in enumerate(zip(root["texts"]["nativeIds"], root["texts"]["nativeKinds"]))]
        _reference._check_native_copies(natives, root["tensors"], root["texts"], frames, "decoder")
        for layer, start in ((1, 0), (2, 8)):
            p = f"decoder_block{layer}"
            assert root["texts"][f"block{layer}NativeIds"] == root["texts"]["nativeIds"][start:start+8]
            assert root["texts"][f"block{layer}NativeKinds"] == root["texts"]["nativeKinds"][start:start+8]
            assert words(table[p + "_NativeArguments"]["values"]) == words(arguments[2*start:2*(start+8)])
        # JSON projection must retain -0 words and ordered fields, without native calls.
        decoded = strict_json(json.dumps(root, allow_nan=False))
        assert tuple(decoded) == tuple(root)
        assert words(decoded["tensors"][0]["values"][2:]) == words(root["tensors"][0]["values"][2:])
    # Different native backends need independent whole-record admission later.
    saved = _reference.check_mechanism, _reference.check_public, globals()["check_root"], globals()["check_boundaries"], globals()["check_cli"]
    def forbidden():
        raise AssertionError("Ordinary query ran an explicit check.")
    try:
        _reference.check_mechanism = _reference.check_public = forbidden
        globals()["check_root"] = globals()["check_boundaries"] = globals()["check_cli"] = forbidden
        assert derive_iv59(DEFAULT_IV59)["status"] == "defined"
    finally:
        _reference.check_mechanism, _reference.check_public, globals()["check_root"], globals()["check_boundaries"], globals()["check_cli"] = saved


if __name__ == "__main__":
    raise SystemExit(run())
