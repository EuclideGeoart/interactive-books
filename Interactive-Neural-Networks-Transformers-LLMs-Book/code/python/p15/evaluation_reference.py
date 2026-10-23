"""IV65 independent SIX-item scalar FIRST with owner-adopted public projection.

SOURCE ONLY. Every check is UNRUN. No producer/oracle import or implicit check.
"""
import importlib.util
import math
from pathlib import Path
import sys
from types import FunctionType, ModuleType


_CACHE_NAMES = ("_book_iv65_evaluation", "_book_iv65_generic59")


def _cache_snapshot():
    return tuple((name, name in sys.modules, sys.modules.get(name)) for name in _CACHE_NAMES)


def _cache_unchanged(snapshot):
    for name, present, incumbent in snapshot:
        if (name in sys.modules) != present or (present and sys.modules[name] is not incumbent):
            raise ImportError("IV65 cache membership changed before staging.")


def _module_identity(module, path):
    if type(module) is not ModuleType:
        raise ImportError("Unknown IV65 owned module identity.")
    namespace = module.__dict__
    certificate = namespace.get("_IV65_CERTIFICATE")
    if (type(certificate) is not tuple or len(certificate) != 6
            or certificate[0] is not module or certificate[1] != path
            or type(namespace.get("__file__")) is not str
            or str(Path(namespace["__file__"]).resolve()) != path
            or namespace.get("__spec__") is not certificate[5]
            or certificate[5] is None or type(certificate[5].origin) is not str
            or str(Path(certificate[5].origin).resolve()) != path
            or namespace.get("__name__") != certificate[5].name):
        raise ImportError("Unknown or incomplete IV65 source identity.")
    for key, function, code in certificate[2]:
        owner, dot, member = key.partition(".")
        actual = namespace.get(owner)
        if dot:
            actual = actual.__dict__.get(member) if isinstance(actual, type) else None
        if (actual is not function or type(function) is not FunctionType
                or function.__code__ is not code or function.__globals__ is not namespace
                or function.__module__ != namespace["__name__"]
                or str(Path(code.co_filename).resolve()) != path):
            raise ImportError("IV65 declaring function or code identity changed.")
    for name, dependency in certificate[3]:
        if name not in sys.modules or sys.modules[name] is not dependency:
            raise ImportError("IV65 dependency cache identity changed.")
    for key, dependency in certificate[4]:
        if namespace.get(key) is not dependency:
            raise ImportError("IV65 dependency alias changed.")
    return module


def _load_support():
    name = "_book_iv65_generic59"
    path = str(Path(__file__).resolve().with_name("decoder_reference.py"))
    if name in sys.modules:
        return _module_identity(sys.modules[name], path)
    snapshot = _cache_snapshot()
    spec = importlib.util.spec_from_file_location(name, path)
    _cache_unchanged(snapshot)
    if spec is None or spec.loader is None:
        raise ImportError("Cannot load adjacent IV65 generic59 support.")
    staged = importlib.util.module_from_spec(spec)
    _cache_unchanged(snapshot)
    transaction = globals().get("_IV65_TRANSACTION")
    if transaction is not None:
        transaction.append((name, staged))
    sys.modules[name] = staged
    try:
        spec.loader.exec_module(staged)
        if name not in sys.modules or sys.modules[name] is not staged:
            raise ImportError("IV65 support changed during loading.")
        functions = tuple((key, staged.__dict__[key], staged.__dict__[key].__code__)
                          for key in ("_freeze", "_prefix", "_storage", "decoder_trace", "_numeric", "_trace_entries"))
        functions += tuple((owner + "." + key, staged.__dict__[owner].__dict__[key],
                            staged.__dict__[owner].__dict__[key].__code__)
                           for owner, keys in (("NumericalFault", ("__init__",)),
                               ("_FrozenDict", ("_readonly", "__setitem__", "__delitem__", "clear", "pop", "popitem", "setdefault", "update", "__ior__")),
                               ("_FrozenList", ("_readonly", "__setitem__", "__delitem__", "append", "clear", "extend", "insert", "pop", "remove", "reverse", "sort", "__iadd__", "__imul__")),
                               ("_PublicTrace", ("__init__", "__setattr__", "__delattr__", "add"))) for key in keys)
        aliases = tuple((key, staged.__dict__[key]) for key in
                        ("np", "math", "re", "NumericalFault", "_FrozenDict", "_FrozenList", "_PublicTrace"))
        dependencies = (("numpy", staged.np), ("math", staged.math), ("re", staged.re))
        staged._IV65_CERTIFICATE = (staged, path, functions, dependencies, aliases, spec)
        return _module_identity(staged, path)
    except BaseException:
        if name in sys.modules and sys.modules[name] is staged:
            del sys.modules[name]
        raise


_support = _load_support()
NumericalFault = _support.NumericalFault
_freeze = _support._freeze
reliability_trace = _support.decoder_trace
DEFAULT_IV65 = _freeze(dict(p0=.75, p1=.25, p2=.75, p3=.25, p4=.5, p5=.5,
                           tau=.5, m=0, blend=0.0))
_FIELDS = tuple(DEFAULT_IV65)
_LABELS = (1, 0, 0, 1, 1, 0)


def reliability_state(value):
    """Capture all raw9 before finite checks, all finite before ordered domains."""
    if type(value) not in (dict, _support._FrozenDict):
        raise NumericalFault("INVALID_INPUT", "state must be a plain object.")
    keys = tuple(value)
    if (len(keys) != 9 or any(type(key) is not str for key in keys)
            or set(keys) != set(_FIELDS)):
        raise NumericalFault("INVALID_INPUT", "state must have exactly " + ", ".join(_FIELDS) + " as own fields.")
    captured = {key: value[key] for key in _FIELDS}
    for key in _FIELDS:
        item = captured[key]
        # Compare huge integers before conversion; NaN also fails this comparison.
        if (type(item) not in (int, float)
                or not -1.7976931348623157e308 <= item <= 1.7976931348623157e308):
            raise NumericalFault("NONFINITE", "state." + key + " must be an actual finite number.")
    for key in _FIELDS:
        item = captured[key]
        if key == "m":
            if not 0 <= item <= 6 or (type(item) is float and not item.is_integer()):
                raise NumericalFault("INVALID_INPUT", "m must be an integer from 0 to 6.")
        elif not 0 <= item <= 1:
            raise NumericalFault("INVALID_INPUT", key + " must be between 0 and 1.")
    return _freeze({key: int(captured[key]) if key == "m" else float(captured[key]) for key in _FIELDS})


def _finite(value):
    if not math.isfinite(value):
        raise NumericalFault("NONFINITE", "Evaluation arithmetic must remain finite.")
    return value


def _fold(rows, ids):
    """Fresh +0 and integer-zero folds; private evidence, no public metadata."""
    sse, maximum = 0.0, 0.0
    counts = dict(n=0, correct=0, TP=0, FN=0, FP=0, TN=0, squaredUnderflow=0)
    partials = []
    for identifier in ids:
        row = rows[identifier]
        before = dict(counts, SSE=sse, maxAbsoluteResidual=maximum)
        sse = _finite(sse + row["square"])
        counts["n"] += 1
        counts["correct"] += row["correct"]
        cell = ("TP" if row["prediction"] else "FN") if row["label"] else ("FP" if row["prediction"] else "TN")
        counts[cell] += 1
        counts["squaredUnderflow"] += row["squaredUnderflow"]
        if row["absoluteResidual"] > maximum:
            maximum = row["absoluteResidual"]
        partials.append(dict(id=identifier, before=before,
            operands=dict(square=row["square"], correct=row["correct"], label=row["label"],
                          prediction=row["prediction"], absoluteResidual=row["absoluteResidual"],
                          squaredUnderflow=row["squaredUnderflow"]),
            after=dict(counts, SSE=sse, maxAbsoluteResidual=maximum)))
    result = dict(counts, ids=list(ids), SSE=sse, maxAbsoluteResidual=maximum, partials=partials,
                  precisionDenominator=counts["TP"] + counts["FP"],
                  recallDenominator=counts["TP"] + counts["FN"], unavailable={})
    if counts["n"]:
        result["accuracy"] = _finite(counts["correct"] / counts["n"])
        result["brier"] = _finite(sse / counts["n"])
    else:
        result["unavailable"].update(accuracy="No retained items.", brier="No retained items.")
    for metric, denominator in (("precision", result["precisionDenominator"]), ("recall", result["recallDenominator"])):
        if denominator:
            result[metric] = _finite(counts["TP"] / denominator)
        else:
            result["unavailable"][metric] = "No predicted positives." if metric == "precision" else "No actual positives."
    return result


def _bins(rows, ids):
    bins, aggregate, maximum, underflow, contributions = [], 0.0, 0.0, 0, []
    for index in (0, 1):
        members = [identifier for identifier in ids if rows[identifier]["bin"] == index]
        sum_p, sum_y, partials = 0.0, 0.0, []
        for identifier in members:
            row = rows[identifier]
            before_p, before_y = sum_p, sum_y
            before_n = len(partials)
            sum_p = _finite(sum_p + row["effectiveP"])
            sum_y = _finite(sum_y + row["labelOperand"])
            partials.append(dict(id=identifier, beforeN=before_n, afterN=before_n + 1, beforeP=before_p, beforeY=before_y,
                p=row["effectiveP"], y=row["labelOperand"], afterP=sum_p, afterY=sum_y))
        current = dict(index=index, lower=0.0 if index == 0 else .5,
            upper=.5 if index == 0 else 1.0, upperInclusive=index,
            ids=members, n=len(members), sumP=sum_p, sumY=sum_y, partials=partials,
            initial=dict(n=0, sumP=0.0, sumY=0.0))
        if members:
            mean = _finite(sum_p / len(members))
            observed = _finite(sum_y / len(members))
            signed = _finite(mean - observed)
            absolute = abs(signed)
            weight = _finite(len(members) / len(ids))
            contribution = _finite(weight * absolute)
            rounded_underflow = int(absolute != 0.0 and contribution == 0.0)
            current.update(meanP=mean, observedPositiveFraction=observed, signedGap=signed,
                absoluteGap=absolute, weight=weight, contribution=contribution,
                contributionUnderflow=rounded_underflow)
            previous, previous_maximum, previous_underflow = aggregate, maximum, underflow
            aggregate = _finite(aggregate + contribution)
            contributions.append(dict(bin=index, before=previous, contribution=contribution, after=aggregate))
            if absolute > maximum:
                maximum = absolute
            underflow += rounded_underflow
            current.update(previousAggregate=previous, previousMaxAbsoluteBinGap=previous_maximum,
                previousContributionUnderflowCount=previous_underflow, aggregate=aggregate,
                maxAbsoluteBinGap=maximum, contributionUnderflowCount=underflow)
        else:
            current["unavailable"] = "No retained items in this probability bin; means, gaps, weight and contribution were not computed."
        bins.append(current)
    result = dict(bins=bins, contributions=contributions, aggregate=aggregate,
                  maximum=maximum, underflow=underflow)
    if ids:
        result.update(calibration=aggregate, maxAbsoluteBinGap=maximum, contributionUnderflow=underflow)
    else:
        result["unavailable"] = "No retained items; calibration aggregate and gap maximum are absent."
    return result


def _leave_one_out(rows, ids):
    if len(ids) < 2:
        return dict(unavailable="At least two retained items are needed for deletion sensitivity.")
    omissions = []
    for omitted in ids:
        retained = [identifier for identifier in ids if identifier != omitted]
        # Fresh folds reuse captured rows; neither forecast nor cutoff is changed.
        folded = _fold(rows, retained)
        omissions.append(dict(omitted=omitted, retained=retained, n=folded["n"],
            correct=folded["correct"], SSE=folded["SSE"], partials=folded["partials"],
            accuracy=folded["accuracy"], brier=folded["brier"]))
    endpoints, selections = {}, {}
    for metric in ("accuracy", "brier"):
        minimum = maximum = omissions[0]
        selections[metric] = []
        for candidate in omissions[1:]:
            before_minimum, before_maximum = minimum, maximum
            if candidate[metric] < minimum[metric]:
                minimum = candidate
            if candidate[metric] > maximum[metric]:
                maximum = candidate
            selections[metric].append(dict(omitted=candidate["omitted"], value=candidate[metric],
                beforeMinimum=before_minimum[metric], beforeMaximum=before_maximum[metric],
                afterMinimum=minimum[metric], afterMaximum=maximum[metric],
                minimumOmission=minimum["omitted"], maximumOmission=maximum["omitted"]))
        endpoints[metric] = dict(minimum=minimum[metric], minimumOmission=minimum["omitted"],
                                 maximum=maximum[metric], maximumOmission=maximum["omitted"])
    public_endpoints, public_ids, selection_states = {}, {}, []
    for omission in omissions:
        previous = dict(public_endpoints, **public_ids)
        for metric in ("accuracy", "brier"):
            for suffix, better in (("Min", True), ("Max", False)):
                key = metric + suffix
                if (key not in public_endpoints or
                        (omission[metric] < public_endpoints[key] if better else omission[metric] > public_endpoints[key])):
                    public_endpoints[key] = omission[metric]
                    public_ids[key + "Id"] = omission["omitted"]
        selection_states.append(dict(before=previous, after=dict(public_endpoints, **public_ids)))
    return dict(omissions=omissions, endpoints=endpoints, selections=selections,
                publicEndpoints=public_endpoints, publicIds=public_ids, selectionStates=selection_states)


def _first(value, prefix):
    """Independent scalar capture, with storage consumed before downstream work."""
    state = reliability_state(value)
    _support._prefix(prefix)
    exposures, effective = [], []
    for identifier, label in enumerate(_LABELS):
        base, label_operand = state["p" + str(identifier)], float(label)
        row = dict(id=identifier, label=label, labelOperand=label_operand,
                   baseP=base, exposed=int(identifier < state["m"]))
        if row["exposed"]:
            delta = _finite(label_operand - base)
            taint = _finite(state["blend"] * delta)
            probability = _finite(base + taint)
            row.update(blend=state["blend"], delta=delta, taint=taint)
        else:
            probability = base
            row["unavailable"] = "Unexposed row: delta, taint and addition branch did not run; base probability was copied."
        row["storageInput"] = probability
        effective.append(probability)
        exposures.append(row)
    stored = _support._storage(effective, 6, 1)
    # Read ALL six actual indexed words before decisions, residuals or reductions.
    consumed = [float(stored[0, identifier, 0]) for identifier in range(6)]
    rows = []
    for identifier, probability in enumerate(consumed):
        row = dict(exposures[identifier], effectiveP=probability, tau=state["tau"])
        prediction = int(probability >= state["tau"])
        residual = _finite(probability - row["labelOperand"])
        square = _finite(residual * residual)
        row.update(prediction=prediction, correct=int(prediction == row["label"]),
                   residual=residual, square=square, absoluteResidual=abs(residual),
                   squaredUnderflow=int(residual != 0.0 and square == 0.0),
                   bin=0 if probability < .5 else 1)
        rows.append(row)
    cohorts = {}
    for name, ids in (("full", list(range(6))), ("clean", list(range(state["m"], 6)))):
        cohorts[name] = dict(firstId=0 if name == "full" else state["m"], sourceCount=6,
            initial=dict(n=0, correct=0, TP=0, FN=0, FP=0, TN=0, SSE=0.0,
                maxAbsoluteResidual=0.0, squareUnderflowCount=0, calibrationSum=0.0,
                maxAbsoluteBinGap=0.0, contributionUnderflowCount=0),
            statistics=_fold(rows, ids), calibration=_bins(rows, ids), deletion=_leave_one_out(rows, ids))
    return _freeze(dict(state=state, rows=rows, cohorts=cohorts))


def _tensor(identifier, shape, axes, values, provenance, dtype="float64"):
    """Internal adopted tensor7: copy saved words; no numeric computation."""
    return dict(id=identifier, shape=list(shape), axes=list(axes), dtype=dtype,
                values=list(values), provenance=provenance, precision=0 if dtype == "int32" else 8)


def _counts(record):
    return {key: record[source] for key, source in (
        ("n", "n"), ("correct", "correct"), ("TP", "TP"), ("FN", "FN"),
        ("FP", "FP"), ("TN", "TN"), ("SSE", "SSE"),
        ("maxAbsoluteResidual", "maxAbsoluteResidual"), ("squareUnderflowCount", "squaredUnderflow"))}


def _project(saved, trace, prefix):
    """Functional projection AFTER full private capture, not instruction interception."""
    state, rows = saved["state"], saved["rows"]
    summary = {}
    texts = dict(
        rawFields=list(_FIELDS),
        prompts=['2+2', '2+3', '3+3', '3+4', '4+4', '4+5'],
        candidates=['4', '6', '7', '7', '8', '10'],
        correctAnswers=['4', '5', '6', '7', '8', '9'],
        rubric='For every item, the supplied candidate must equal the exact correct integer for the disclosed addition.',
        rowWordFields=['baseP', 'labelOperand', 'effectiveP', 'tau', 'residual', 'square', 'absoluteResidual'],
        rowDecisionFields=['id', 'label', 'exposed', 'prediction', 'correct', 'squareUnderflow', 'bin'],
        exposureFields=['labelOperand', 'delta', 'taint', 'effectiveP'],
        countFields=['n', 'correct', 'TP', 'FN', 'FP', 'TN', 'predictedPositive', 'actualPositive', 'squareUnderflowCount', 'contributionUnderflowCount'],
        statisticFields=['SSE', 'maxAbsoluteResidual'], binSumFields=['sumP', 'sumY'],
        binMetricFields=['meanP', 'observedFraction', 'signedGap', 'absoluteGap', 'weight', 'contribution'],
        calibrationFields=['calibrationGap', 'maxAbsoluteBinGap'],
        looScoreFields=['SSE', 'accuracy', 'brier'], looCountFields=['n', 'correct'],
        endpointFields=['accuracyMin', 'accuracyMax', 'brierMin', 'brierMax'],
        cohortOrder=['full', 'clean'], binLabels=['[0,0.5)', '[0.5,1]'],
        inputPolicy='Exact own-data raw9 on a plain/null-prototype record: acquire all descriptors, inspect all descriptors, check all finite numbers, check domains in raw order, then ASCII prefix. No coercion, default merging, clipping, accessor execution or inactive-blend bypass. Only m is VALUE and normalizes either zero sign to integer0.',
        exposurePolicy='Exposure means original id<m in fictional preparation material. Exposed rows separately subtract labelOperand-baseP, multiply blend*delta, then add baseP+taint, even at blend0 or1. Unexposed rows copy the base word and omit all three branch results with a saved reason.',
        metricPolicy='FULL IDs0..5 and CLEAN IDs m..5 reuse the same captured rows. Fresh ascending-ID +0 SSE folds and integer counts precede accuracy=correct/n and one-probability binary Brier=SSE/n. Precision=TP/(TP+FP); recall=TP/(TP+FN). Omit every zero-denominator metric with its saved availability reason.',
        calibrationPolicy='Fixed class1 bins [0,0.5),[0.5,1], independent of tau. Fresh ascending-ID +0 sumP and sumY; separately divide each by bin count, subtract actual means, take abs, divide bin count by cohort count, multiply weight*absoluteGap, then fold occupied contributions in low/high order from +0. Empty-bin means and products do not exist.',
        deletionPolicy='For n>=2 omit each retained original ID ascending, freshly fold the other captured squares and correctness ascending, then divide by n-1. Never subtract an omitted square from a rounded total or alter forecasts. Strict endpoint improvements preserve the first omission ID on ties; endpoint words copy actual saved scores. These are descriptive deletion ranges, not confidence intervals.',
        zeroPolicy='All float inputs, label operands, arithmetic, partials, metrics, boundaries and copies are WORD including -0. IDs, labels, exposure/prediction/correct/bin/underflow flags and counts are VALUE. abs(-0)=+0. Exposed blend0 need not preserve a base -0; unexposed copies do. Display precision never changes comparisons or arithmetic.',
        underflowPolicy='A nonzero residual whose square rounds to zero retains its residual, absolute residual and flag. Occupied-bin weight and absolute gap whose product rounds to zero retain the gap and contribution-underflow flag. Preserve maxima and counts; rounded Brier0 or calibration0 does not certify exact identity or reliability.',
        provenance='Six self-authored arithmetic prompt/candidate/rubric items and hand-set class1 forecasts. No generated answer, model call, training, IID sample, real overlap detector or measured benchmark. Cleaning changes cohort membership, not a causal estimate of contamination.',
        limitsPolicy='No elementary native, clock, numerical derivative, training, fitting or random draw. Scores describe this curated table only. Calibration, accuracy, forecast error and population reliability are different questions. All runtime validation remains deferred under the FluxGeo hold.')
    trace.add(prefix + '_raw', 'Capture the complete evaluation state', 'raw=[p0,p1,p2,p3,p4,p5,tau,m,blend]',
        'All nine fields have passed descriptors, finite checks and domains before this record or any exposure branch. Preserve eight float words; m is a normalized discrete count.',
        dict(state), dict(state))
    for row in rows:
        identifier = row['id']
        if row['exposed']:
            texts[f'row{identifier}ExposureAvailability'] = 'Defined: id<m; subtraction, multiplication and addition all executed.'
            trace.add(f'{prefix}_exposure_{identifier}', f'Expose answer-key blend for item {identifier}', 'delta=labelOperand-baseP; taint=blend*delta; effectiveP=baseP+taint',
                'Three separate finite binary64 primitives execute in this order. Do not skip zero blend, copy the label at blend1, reassociate or contract the operations.',
                {key: row[key] for key in ('id', 'labelOperand', 'baseP', 'blend')},
                {key: row[key] for key in ('delta', 'taint', 'effectiveP')})
        else:
            texts[f'row{identifier}ExposureAvailability'] = 'Unavailable: id>=m; delta, taint and exposure addition did not execute. effectiveP copies baseP WORD.'
            trace.add(f'{prefix}_copy_{identifier}', f'Copy unexposed forecast for item {identifier}', 'effectiveP=baseP WORD copy',
                'The exposure branch is absent. No delta, taint or exposure-addition result is manufactured, including at blend0.',
                dict(id=identifier, baseP=row['baseP']), dict(effectiveP=row['effectiveP']))
        trace.add(f'{prefix}_row_{identifier}', f'Score saved forecast for item {identifier}', 'prediction=(effectiveP>=tau); correct=(prediction===label); residual=effectiveP-labelOperand; square=residual*residual; absoluteResidual=abs(residual); bin=(effectiveP<0.5?0:1)',
            'Use represented inclusive threshold ties and fixed probability bins. A nonzero residual with rounded square0 remains visible through its underflow flag; no epsilon or display rounding is used.',
            {key: row[key] for key in ('id', 'label', 'labelOperand', 'effectiveP', 'tau')},
            dict(prediction=row['prediction'], correct=row['correct'], residual=row['residual'], square=row['square'],
                 absoluteResidual=row['absoluteResidual'], squareUnderflow=row['squaredUnderflow'], bin=row['bin']))
    tensors = [
        _tensor(prefix + '_Raw', [9], ['RawField'], list(state.values()), 'Captured raw9 in declared order; m is VALUE, all other cells WORD.'),
        _tensor(prefix + '_Labels', [6], ['Item'], _LABELS, 'Fixed disclosed rubric labels in original ID order0..5.', 'int32'),
        _tensor(prefix + '_Rows', [6, 7], ['Item', 'RowWordField'], [row[key] for row in rows for key in texts['rowWordFields']], 'Actual saved baseP,labelOperand,effectiveP,tau,residual,square,absoluteResidual words per original item.'),
        _tensor(prefix + '_RowDecisions', [6, 7], ['Item', 'RowDecisionField'], [row[source] for row in rows for source in ('id', 'label', 'exposed', 'prediction', 'correct', 'squaredUnderflow', 'bin')], 'Actual id,label,exposed,prediction,correct,squareUnderflow,bin VALUE fields per original item.', 'int32'),
    ]
    if state['m'] > 0:
        tensors.append(_tensor(prefix + '_Exposure', [state['m'], 4], ['ExposedItem', 'ExposureField'],
            [row[key] for row in rows if row['exposed'] for key in texts['exposureFields']], 'Actually executed labelOperand,delta,taint,effectiveP words for exposed IDs0..m-1 only.'))
    texts['exposureTensorAvailability'] = 'Defined: exposed branch words exist for IDs0..m-1.' if state['m'] > 0 else 'Unavailable: m=0; no exposure branch or exposure tensor exists.'
    for cohort in ('full', 'clean'):
        captured = saved['cohorts'][cohort]
        stats, calibration, deletion = captured['statistics'], captured['calibration'], captured['deletion']
        ids, n = stats['ids'], stats['n']
        stem, title = prefix + '_' + cohort, 'Full cohort' if cohort == 'full' else 'Clean cohort'
        texts[cohort + 'MemberIds'] = [str(identifier) for identifier in ids]
        texts[cohort + 'MembershipAvailability'] = 'Defined: retained original IDs in ascending order.' if n > 0 else 'Unavailable: no clean items remain; member tensor is omitted.'
        trace.add(stem + '_start', title + ': fresh accumulators', 'integer counts=0; SSE=+0; maxima=+0; calibrationSum=+0',
            'Start independent reductions from literal zeros. Empty cohorts retain these real count/sum initializers but have no means, rates, calibration score or deletion endpoints.',
            dict(firstId=captured['firstId'], sourceCount=captured['sourceCount']), dict(captured['initial']))
        for partial in stats['partials']:
            identifier, before, operand = partial['id'], partial['before'], partial['operands']
            trace.add(f'{stem}_fold_{identifier}', f'{title}: retain item {identifier}', 'n=previousN+1; correct=previousCorrect+rowCorrect; increment one confusion cell; SSE=previousSSE+square; maxAbs=strict maximum',
                'Visit retained original IDs ascending. Counts are exact integer VALUE; the SSE addition and maximum copy retain actual WORDs. No excluded item contributes.',
                dict(id=identifier, label=operand['label'], prediction=operand['prediction'], rowCorrect=operand['correct'], square=operand['square'], absoluteResidual=operand['absoluteResidual'], squareUnderflow=operand['squaredUnderflow'],
                     previousN=before['n'], previousCorrect=before['correct'], previousTP=before['TP'], previousFN=before['FN'], previousFP=before['FP'], previousTN=before['TN'], previousSSE=before['SSE'], previousMaxAbsoluteResidual=before['maxAbsoluteResidual'], previousSquareUnderflowCount=before['squaredUnderflow']),
                _counts(partial['after']))
        metrics = {key: stats[key] for key in ('accuracy', 'brier', 'precision', 'recall') if key in stats}
        texts[cohort + 'AccuracyAvailability'] = 'Defined: correct/n with n>0.' if n > 0 else 'Unavailable: n=0; accuracy has no denominator.'
        texts[cohort + 'BrierAvailability'] = 'Defined: SSE/n with n>0.' if n > 0 else 'Unavailable: n=0; Brier has no denominator.'
        texts[cohort + 'PrecisionAvailability'] = 'Defined: TP/(TP+FP) with predictedPositive>0.' if stats['precisionDenominator'] > 0 else 'Unavailable: TP+FP=0; there are no predicted positives.'
        texts[cohort + 'RecallAvailability'] = 'Defined: TP/(TP+FN) with actualPositive>0.' if stats['recallDenominator'] > 0 else 'Unavailable: TP+FN=0; there are no actual positives.'
        trace.add(stem + '_metrics', title + ': available score divisions', 'predictedPositive=TP+FP; actualPositive=TP+FN; accuracy=correct/n; brier=SSE/n; precision=TP/predictedPositive; recall=TP/actualPositive, only for positive denominators',
            'Omit each undefined division independently and save its specific reason. A defined zero is retained; no null, NaN, epsilon denominator or fake score fills an absent metric.',
            {key: stats[key] for key in ('n', 'correct', 'TP', 'FN', 'FP', 'TN', 'SSE')},
            dict(predictedPositive=stats['precisionDenominator'], actualPositive=stats['recallDenominator'], **metrics))
        bin_tensors = []
        for current in calibration['bins']:
            index, bin_n = current['index'], current['n']
            bin_stem = f'{stem}_bin{index}'
            texts[f'{cohort}Bin{index}MemberIds'] = [str(identifier) for identifier in current['ids']]
            trace.add(bin_stem + '_start', f'{title}: initialize probability bin {index}', 'binCount=0; sumP=+0; sumY=+0',
                'Bins are fixed class1 probability intervals, independent of the decision cutoff. The exact half belongs to the upper bin; start fresh ordered sums even when the bin is empty.',
                dict(bin=index, lower=current['lower'], upper=current['upper'], upperInclusive=current['upperInclusive']), dict(current['initial']))
            for partial in current['partials']:
                trace.add(f"{bin_stem}_fold_{partial['id']}", f"{title}: bin {index} retains item {partial['id']}", 'n=previousN+1; sumP=previousSumP+effectiveP; sumY=previousSumY+labelOperand',
                    'Use the captured effective probability and floating label operand in ascending original ID order. These are two separate additions from their own fresh +0 folds.',
                    dict(id=partial['id'], previousN=partial['beforeN'], previousSumP=partial['beforeP'], effectiveP=partial['p'], previousSumY=partial['beforeY'], labelOperand=partial['y']),
                    dict(n=partial['afterN'], sumP=partial['afterP'], sumY=partial['afterY']))
            bin_tensors.extend([
                _tensor(bin_stem + '_Count', [1], ['Count'], [bin_n], 'Actual retained bin count, including a real empty-bin zero.', 'int32'),
                _tensor(bin_stem + '_Sums', [2], ['BinSumField'], [current['sumP'], current['sumY']], 'Fresh ascending-ID +0 sumP,sumY; empty-bin sums retain their actual +0 initializers.')])
            if bin_n > 0:
                bin_metrics = dict(meanP=current['meanP'], observedFraction=current['observedPositiveFraction'], signedGap=current['signedGap'], absoluteGap=current['absoluteGap'], weight=current['weight'], contribution=current['contribution'])
                trace.add(bin_stem + '_finish', f'{title}: score occupied bin {index}', 'meanP=sumP/binN; observedFraction=sumY/binN; signedGap=meanP-observedFraction; absoluteGap=abs(signedGap); weight=binN/cohortN; contribution=weight*absoluteGap; aggregate=previousAggregate+contribution',
                    'Each division, subtraction, absolute value, multiplication and aggregate addition saves its actual operands/results in this order. Fold occupied bins low then high; retain gap maxima and rounded-contribution underflow evidence.',
                    dict(binN=bin_n, cohortN=n, sumP=current['sumP'], sumY=current['sumY'], previousAggregate=current['previousAggregate'], previousMaxAbsoluteBinGap=current['previousMaxAbsoluteBinGap'], previousContributionUnderflowCount=current['previousContributionUnderflowCount']),
                    dict(bin_metrics, contributionUnderflow=current['contributionUnderflow'], aggregate=current['aggregate'], maxAbsoluteBinGap=current['maxAbsoluteBinGap'], contributionUnderflowCount=current['contributionUnderflowCount']))
                bin_tensors.extend([
                    _tensor(bin_stem + '_MemberIds', [bin_n], ['BinItem'], current['ids'], 'Retained original IDs in this occupied bin, ascending.', 'int32'),
                    _tensor(bin_stem + '_Metrics', [6], ['BinMetricField'], list(bin_metrics.values()), 'Actual meanP,observedFraction,signedGap,absoluteGap,weight,contribution words; no algebraic reassociation.')])
                texts[f'{cohort}Bin{index}Availability'] = 'Defined: binN>0; both means, signed/absolute gap, weight and contribution exist.'
            else:
                trace.add(bin_stem + '_finish', f'{title}: empty bin {index}', 'copy actual count and sum initializers; omit all bin means and contribution',
                    'No bin members means no mean, observed fraction, gap, weight or contribution. No aggregate addition executes for this bin and no empty-shape member/metric tensor is created.',
                    dict(binN=bin_n, cohortN=n, sumP=current['sumP'], sumY=current['sumY']), dict(n=bin_n, sumP=current['sumP'], sumY=current['sumY']))
                texts[f'{cohort}Bin{index}Availability'] = 'Unavailable: binN=0; member tensor, means, observed fraction, signed/absolute gap, weight and contribution are omitted; no aggregate term executed.'
        calibration_outputs = dict(calibrationGap=calibration['aggregate'], maxAbsoluteBinGap=calibration['maximum'], contributionUnderflowCount=calibration['underflow']) if n > 0 else dict(contributionUnderflowCount=calibration['underflow'])
        trace.add(stem + '_calibration', title + ': saved calibration evidence', 'copy final occupied-bin fold and maximum only when n>0',
            'A zero rounded aggregate is separate from maximum gap and underflow evidence. Empty cohorts have no calibration score, even though their initialized fold/counts remain saved.',
            dict(n=n, aggregate=calibration['aggregate'], maxAbsoluteBinGap=calibration['maximum'], contributionUnderflowCount=calibration['underflow']), calibration_outputs)
        texts[cohort + 'CalibrationAvailability'] = 'Defined: separately rounded occupied-bin weight/product/fold.' if n > 0 else 'Unavailable: n=0; no calibration score or maximum-gap metric exists.'
        loo_tensors, endpoints, endpoint_ids = [], {}, {}
        if n >= 2:
            endpoints, endpoint_ids = deletion['publicEndpoints'], deletion['publicIds']
            for omission, selection in zip(deletion['omissions'], deletion['selectionStates']):
                omitted = omission['omitted']
                for partial in omission['partials']:
                    before = partial['before']
                    trace.add(f"{stem}_loo_{omitted}_fold_{partial['id']}", f"{title}: omit {omitted}, retain {partial['id']}", 'n=previousN+1; correct=previousCorrect+rowCorrect; SSE=previousSSE+square',
                        'A fresh +0 SSE and integer correctness fold visits all other retained IDs ascending. Reuse fixed captured squares/decisions; never subtract from a rounded total, refit or change the threshold.',
                        dict(omittedId=omitted, id=partial['id'], previousN=before['n'], previousCorrect=before['correct'], previousSSE=before['SSE'], rowCorrect=partial['operands']['correct'], square=partial['operands']['square']),
                        {key: partial['after'][key] for key in ('n', 'correct', 'SSE')})
                trace.add(f'{stem}_loo_{omitted}_metrics', f'{title}: scores omitting {omitted}', 'accuracy=correct/n; brier=SSE/n',
                    'Divide the final fresh retained sums by their positive n-1 count. These words are the actual candidates for the descriptive endpoint comparisons.',
                    dict(omittedId=omitted, n=omission['n'], correct=omission['correct'], SSE=omission['SSE']),
                    dict(accuracy=omission['accuracy'], brier=omission['brier']))
                trace.add(f'{stem}_loo_{omitted}_select', f'{title}: compare omission {omitted} endpoints', 'first candidate initializes all endpoints; later replace only on strict improvement',
                    'Compare actual saved score words in increasing omission-ID order. Exact ties retain the first original omission ID; endpoint values copy saved candidates without a new division.',
                    dict(omittedId=omitted, accuracy=omission['accuracy'], brier=omission['brier'], **selection['before']), dict(selection['after']))
            loo_tensors.extend([
                _tensor(stem + '_OmissionIds', [n], ['Omission'], [o['omitted'] for o in deletion['omissions']], 'All omitted original IDs in ascending order.', 'int32'),
                _tensor(stem + '_LooScores', [n, 3], ['Omission', 'LooScoreField'], [o[key] for o in deletion['omissions'] for key in ('SSE', 'accuracy', 'brier')], 'Actual fresh retained SSE,accuracy,brier words for each omission, in omission-ID order.'),
                _tensor(stem + '_LooCounts', [n, 2], ['Omission', 'LooCountField'], [o[key] for o in deletion['omissions'] for key in ('n', 'correct')], 'Actual retained n,correct integer folds for every omission.', 'int32'),
                _tensor(stem + '_Endpoints', [4], ['Endpoint'], list(endpoints.values()), 'Copied actual accuracyMin,accuracyMax,brierMin,brierMax words; descriptive deletion sensitivity only.'),
                _tensor(stem + '_EndpointIds', [4], ['Endpoint'], list(endpoint_ids.values()), 'First original omission ID attaining each accuracyMin,accuracyMax,brierMin,brierMax endpoint.', 'int32')])
            texts[cohort + 'LooAvailability'] = 'Defined: n>=2; fresh folds for every omission and strict first-ID endpoint selection.'
        else:
            trace.add(stem + '_looUnavailable', title + ': deletion distribution unavailable', 'omissionCount=0; no deletion score or endpoint exists',
                'For zero or one retained item, removing an item cannot leave a nonempty scoring cohort. No deletion division, endpoint copy or empty-shape deletion tensor is created.', dict(n=n), dict(omissionCount=0))
            texts[cohort + 'LooAvailability'] = 'Unavailable: n=0; no items exist to omit.' if n == 0 else 'Unavailable: n=1; deletion leaves no scoring items.'
        counts = dict(n=n, correct=stats['correct'], TP=stats['TP'], FN=stats['FN'], FP=stats['FP'], TN=stats['TN'], predictedPositive=stats['precisionDenominator'], actualPositive=stats['recallDenominator'], squareUnderflowCount=stats['squaredUnderflow'], contributionUnderflowCount=calibration['underflow'])
        if n > 0:
            tensors.append(_tensor(stem + '_MemberIds', [n], ['CohortItem'], ids, 'Retained original IDs in ascending order; full0..5 or clean m..5.', 'int32'))
        tensors.extend([
            _tensor(stem + '_Counts', [10], ['CountField'], list(counts.values()), 'Actual n,correct,TP,FN,FP,TN,predictedPositive,actualPositive,squareUnderflowCount,contributionUnderflowCount VALUE fields.', 'int32'),
            _tensor(stem + '_Statistics', [2], ['StatisticField'], [stats['SSE'], stats['maxAbsoluteResidual']], 'Actual ordered SSE and maxAbsoluteResidual accumulator words; empty-cohort values are literal +0 initializers, not means.')])
        for key, word in metrics.items():
            tensors.append(_tensor(stem + '_' + key, [1], ['Metric'], [word], f'Actual saved {key} division word; this tensor exists only with a positive denominator.'))
        tensors.extend(bin_tensors)
        if n > 0:
            tensors.append(_tensor(stem + '_Calibration', [2], ['CalibrationField'], [calibration['aggregate'], calibration['maximum']], 'Actual final occupied-bin contribution fold and maximum absolute gap words; no empty-cohort placeholder.'))
        tensors.extend(loo_tensors)
        for key, word in (('Count', n), ('Correct', stats['correct']), ('TP', stats['TP']), ('FN', stats['FN']), ('FP', stats['FP']), ('TN', stats['TN']), ('PredictedPositive', stats['precisionDenominator']), ('ActualPositive', stats['recallDenominator']), ('SSE', stats['SSE']), ('MaxAbsoluteResidual', stats['maxAbsoluteResidual']), ('SquareUnderflowCount', stats['squaredUnderflow']), ('ContributionUnderflowCount', calibration['underflow'])):
            summary[cohort + key] = word
        for key, word in metrics.items():
            summary[cohort + key[0].upper() + key[1:]] = word
        if n > 0:
            summary[cohort + 'CalibrationGap'] = calibration['aggregate']
            summary[cohort + 'MaxAbsoluteBinGap'] = calibration['maximum']
        for key, word in list(endpoints.items()) + list(endpoint_ids.items()):
            summary[cohort + key[0].upper() + key[1:]] = word
    return _freeze(dict(state=state, summary=summary, tensors=tensors, texts=texts))


def evaluate_reliability(value, trace, prefix):
    """Compute once independently, then expose saved words through trusted callbacks."""
    return _project(_first(value, prefix), trace, prefix)



def check_mechanism():
    if not __debug__:
        raise RuntimeError("Explicit IV65 mechanism check refuses optimized Python (-O).")
    result = _first(dict(DEFAULT_IV65), "first")
    rows, full = result["rows"], result["cohorts"]["full"]
    assert [r["residual"] for r in rows] == [-.25, .25, .75, -.75, -.5, .5]
    assert [r["square"] for r in rows] == [.0625, .0625, .5625, .5625, .25, .25]
    stats = full["statistics"]
    assert [p["after"]["SSE"] for p in stats["partials"]] == [.0625, .125, .6875, 1.25, 1.5, 1.75]
    assert (stats["TP"], stats["FN"], stats["FP"], stats["TN"], stats["correct"]) == (2, 1, 2, 1, 3)
    assert (stats["accuracy"], stats["brier"], stats["precision"], stats["recall"]) == (.5, 7 / 24, .5, 2 / 3)
    assert result["cohorts"]["clean"]["statistics"] == full["statistics"]
    assert result["cohorts"]["clean"]["calibration"] == full["calibration"]
    assert result["cohorts"]["clean"]["deletion"] == full["deletion"]
    lower, upper = full["calibration"]["bins"]
    assert (lower["ids"], lower["sumP"], lower["sumY"], lower["signedGap"]) == ([1, 3], .5, 1., -.25)
    assert (upper["ids"], upper["sumP"], upper["sumY"], upper["signedGap"]) == ([0, 2, 4, 5], 2.5, 2., .125)
    assert full["calibration"]["calibration"] == (2 / 6) * .25 + (4 / 6) * .125
    deletion = full["deletion"]
    assert [o["SSE"] for o in deletion["omissions"]] == [1.6875, 1.6875, 1.1875, 1.1875, 1.5, 1.5]
    assert deletion["endpoints"]["accuracy"] == dict(minimum=2 / 5, minimumOmission=0, maximum=3 / 5, maximumOmission=2)
    assert deletion["endpoints"]["brier"] == dict(minimum=19 / 80, minimumOmission=2, maximum=27 / 80, maximumOmission=0)
    changed = _first(dict(DEFAULT_IV65, m=4, blend=1), "changed")["cohorts"]
    assert changed["full"]["statistics"]["accuracy"] == 5 / 6
    assert changed["full"]["statistics"]["brier"] == 1 / 12
    assert changed["clean"]["statistics"]["brier"] == .25
    assert changed["clean"]["deletion"]["endpoints"]["accuracy"]["minimum"] == 0.
    assert changed["clean"]["deletion"]["endpoints"]["accuracy"]["maximum"] == 1.
    selected = _first(dict(DEFAULT_IV65, m=2), "selected")["cohorts"]["clean"]["statistics"]
    assert (selected["accuracy"], selected["brier"]) == (.25, 13 / 32)
    singleton = _first(dict(DEFAULT_IV65, m=5), "singleton")["cohorts"]["clean"]
    assert singleton["statistics"]["precision"] == 0.
    assert "recall" not in singleton["statistics"] and "recall" in singleton["statistics"]["unavailable"]
    assert "omissions" not in singleton["deletion"]
    empty = _first(dict(DEFAULT_IV65, m=6, blend=1), "empty")["cohorts"]["clean"]
    assert empty["statistics"]["n"] == 0 and empty["statistics"]["SSE"] == 0.
    assert "brier" not in empty["statistics"] and "calibration" not in empty["calibration"]
    assert "omissions" not in empty["deletion"]
    half = dict(DEFAULT_IV65)
    for key in _FIELDS[:6]:
        half[key] = .5
    constant = _first(half, "half")["cohorts"]["full"]
    assert constant["statistics"]["accuracy"] == .5 and constant["statistics"]["brier"] == .25
    assert constant["calibration"]["calibration"] == 0.
    assert "meanP" not in constant["calibration"]["bins"][0]
    for key in _FIELDS[:6]:
        half[key] = .75
    constant = _first(half, "threequarters")["cohorts"]["full"]
    assert constant["statistics"]["accuracy"] == .5 and constant["statistics"]["brier"] == 5 / 16
    assert constant["calibration"]["calibration"] == .25
    low = _first(dict(DEFAULT_IV65, tau=0), "low")["cohorts"]["full"]
    high = _first(dict(DEFAULT_IV65, tau=1), "high")["cohorts"]["full"]
    assert low["statistics"]["recall"] == 1. and high["statistics"]["recall"] == 0.
    assert "precision" not in high["statistics"]
    assert low["statistics"]["brier"] == high["statistics"]["brier"] == stats["brier"]
    assert low["calibration"] == high["calibration"] == full["calibration"]


def check_guards_and_words():
    if not __debug__:
        raise RuntimeError("Explicit IV65 guard/WORD check refuses optimized Python (-O).")
    frozen_state = reliability_state(DEFAULT_IV65)
    assert type(DEFAULT_IV65) is _support._FrozenDict and type(frozen_state) is _support._FrozenDict
    assert _first(DEFAULT_IV65, "default") == _first(dict(DEFAULT_IV65), "ordinary")
    assert _first(frozen_state, "detached") == _first(DEFAULT_IV65, "default")

    class DictSubtype(dict):
        pass

    class SupportSubtype(_support._FrozenDict):
        pass

    class ForeignFrozen(dict):
        pass

    for foreign in (DictSubtype(DEFAULT_IV65), SupportSubtype(DEFAULT_IV65), ForeignFrozen(DEFAULT_IV65)):
        try:
            reliability_state(foreign)
        except NumericalFault as error:
            assert type(error) is NumericalFault and error.code == "INVALID_INPUT"
        else:
            raise AssertionError("Only exact dict and this support module's exact frozen dict are admitted.")
    for state in (dict(DEFAULT_IV65, p0=2, blend=float("inf")),
                  dict(DEFAULT_IV65, p0=2, m=True), dict(DEFAULT_IV65, p0=2, p5=10**1000)):
        try:
            _first(state, "bad-prefix")
        except NumericalFault as error:
            assert type(error) is NumericalFault and error.code == "NONFINITE"
        else:
            raise AssertionError("Every finite check must precede every domain and prefix.")
    for state in ({}, dict(DEFAULT_IV65, extra=0), dict(DEFAULT_IV65, p0=2, m=.5),
                  dict(DEFAULT_IV65, m=.5), dict(DEFAULT_IV65, blend=-.1)):
        try:
            _first(state, "bad-prefix")
        except NumericalFault as error:
            assert error.code == "INVALID_INPUT"
            assert "prefix" not in error.reason
        else:
            raise AssertionError("Invalid raw input must precede the prefix.")
    try:
        _first(dict(DEFAULT_IV65), "é")
    except NumericalFault as error:
        assert error.code == "INVALID_INPUT" and "prefix" in error.reason
    else:
        raise AssertionError("Prefix is ASCII only.")
    zero = _first(dict(DEFAULT_IV65, p1=-0.0, tau=-0.0, m=-0.0), "zero")
    assert type(zero["state"]["m"]) is int and zero["state"]["m"] == 0
    for value in (zero["state"]["p1"], zero["state"]["tau"], zero["rows"][1]["effectiveP"], zero["rows"][1]["residual"]):
        assert math.copysign(1., value) == -1.
    assert zero["rows"][1]["prediction"] == 1
    assert math.copysign(1., zero["rows"][1]["square"]) == 1.
    exposed = _first(dict(DEFAULT_IV65, p1=-0.0, m=2, blend=0.0), "exposed")
    assert math.copysign(1., exposed["rows"][1]["effectiveP"]) == 1.
    tiny = _first(dict(DEFAULT_IV65, p1=5e-324), "tiny")["rows"][1]
    assert tiny["residual"] != 0. and tiny["square"] == 0. and tiny["squaredUnderflow"] == 1
    for row in zero["rows"]:
        assert "delta" not in row and "taint" not in row and "unavailable" in row
    try:
        zero["rows"][0]["square"] = 3.
    except TypeError:
        pass
    else:
        raise AssertionError("Saved evidence must be detached frozen data.")


def check_storage_and_capture():
    if not __debug__:
        raise RuntimeError("Explicit IV65 storage/publication check refuses optimized Python (-O).")
    original = _support._storage
    events = []

    class Storage:
        def __getitem__(self, index):
            if not __debug__:
                raise RuntimeError("Explicit IV65 storage hook refuses optimized Python (-O).")
            events.append(index)
            # Deliberately distinct ordinary words prove downstream storage consumption.
            return (1., 0., 0., 1., 1., 0.)[index[1]]

    def storage(values, rows, cols):
        if not __debug__:
            raise RuntimeError("Explicit IV65 storage factory refuses optimized Python (-O).")
        assert rows == 6 and cols == 1 and list(values) == [.75, .25, .75, .25, .5, .5]
        return Storage()

    try:
        _support._storage = storage
        result = _first(dict(DEFAULT_IV65), "storage")
        assert events == [(0, identifier, 0) for identifier in range(6)]
        assert result["cohorts"]["full"]["statistics"]["accuracy"] == 1.
        assert result["cohorts"]["full"]["statistics"]["brier"] == 0.
    finally:
        _support._storage = original
    events.clear()
    value = dict(DEFAULT_IV65)
    collector = reliability_trace()
    unknown = MemoryError("callback identity")

    class Observer:
        def add(self, identifier, label, equation, explanation, inputs, outputs):
            if not __debug__:
                raise RuntimeError("Explicit IV65 observer hook refuses optimized Python (-O).")
            assert events[:6] == [(0, identifier, 0) for identifier in range(6)]
            events.append(identifier)
            value['p0'] = 0.0
            collector.add(identifier, label, equation, explanation, inputs, outputs)

    try:
        _support._storage = storage
        result = evaluate_reliability(value, Observer(), "capture")
        assert result['state']['p0'] == .75 and value['p0'] == 0.
        assert result['summary']['fullAccuracy'] == 1. and result['summary']['fullBrier'] == 0.
        assert len(events) == 141 and events[6] == 'capture_raw'
    finally:
        _support._storage = original
    saved = _first(dict(DEFAULT_IV65), 'copy')
    original_finite = globals()['_finite']

    def forbidden(value):
        if not __debug__:
            raise RuntimeError("Explicit IV65 no-recompute hook refuses optimized Python (-O).")
        raise AssertionError("Projection must copy saved floats, not recompute them.")

    class FailingObserver:
        def add(self, identifier, label, equation, explanation, inputs, outputs):
            if not __debug__:
                raise RuntimeError("Explicit IV65 callback identity hook refuses optimized Python (-O).")
            raise unknown

    try:
        globals()['_finite'] = forbidden
        copied = _project(saved, reliability_trace(), 'copy')
        assert copied['summary']['fullBrier'] == saved['cohorts']['full']['statistics']['brier']
    finally:
        globals()['_finite'] = original_finite
    for unknown in (MemoryError('callback'), RuntimeError('programmer'), NumericalFault('UNKNOWN', 'observer')):
        try:
            evaluate_reliability(dict(DEFAULT_IV65), FailingObserver(), 'callback')
        except BaseException as error:
            assert error is unknown
        else:
            raise AssertionError('Trusted callback failures must escape unchanged.')
    for value, prefix in (({}, 'valid'), (dict(DEFAULT_IV65), 'bad-prefix')):
        trace = reliability_trace()
        try:
            evaluate_reliability(value, trace, prefix)
        except NumericalFault:
            assert trace.steps == [] and trace.outputs == {}
        else:
            raise AssertionError('Guards must precede every callback.')


def check_public():
    if not __debug__:
        raise RuntimeError("Explicit IV65 public check refuses optimized Python (-O).")
    trace = reliability_trace()
    result = evaluate_reliability(DEFAULT_IV65, trace, 'public')
    assert reliability_trace is _support.decoder_trace
    assert tuple(result) == ('state', 'summary', 'tensors', 'texts')
    assert len(trace.steps) == 135 and len(result['tensors']) == 46 and len(result['texts']) == 58
    assert sum(len(t['values']) for t in result['tensors']) == 283
    assert list(result['summary'])[:12] == ['fullCount', 'fullCorrect', 'fullTP', 'fullFN', 'fullFP', 'fullTN', 'fullPredictedPositive', 'fullActualPositive', 'fullSSE', 'fullMaxAbsoluteResidual', 'fullSquareUnderflowCount', 'fullContributionUnderflowCount']
    assert trace.steps[0]['id'] == 'public_raw'
    assert [step['id'] for step in trace.steps[1:5]] == ['public_copy_0', 'public_row_0', 'public_copy_1', 'public_row_1']
    by_id = {step['id']: step for step in trace.steps}
    assert by_id['public_full_fold_3']['inputs']['previousSSE'] == .6875
    assert by_id['public_full_fold_3']['outputs']['SSE'] == 1.25
    assert by_id['public_full_bin0_fold_3']['inputs']['previousN'] == 1
    assert by_id['public_full_bin0_fold_3']['outputs'] == dict(n=2, sumP=.5, sumY=1.)
    first_selection = by_id['public_full_loo_0_select']
    assert tuple(first_selection['inputs']) == ('omittedId', 'accuracy', 'brier')
    assert first_selection['outputs'] == dict(accuracyMin=2/5, accuracyMax=2/5, brierMin=27/80, brierMax=27/80, accuracyMinId=0, accuracyMaxId=0, brierMinId=0, brierMaxId=0)
    assert by_id['public_full_loo_1_select']['inputs']['accuracyMinId'] == 0
    assert by_id['public_full_loo_2_select']['outputs']['brierMinId'] == 2
    assert tuple(result['tensors'][0]) == ('id', 'shape', 'axes', 'dtype', 'values', 'provenance', 'precision')
    assert result['tensors'][2]['shape'] == [6, 7]
    assert result['tensors'][2]['values'][:7] == [.75, 1., .75, .5, -.25, .0625, .25]
    assert result['tensors'][3]['values'][:7] == [0, 1, 0, 1, 1, 0, 1]
    for tensor in result['tensors']:
        assert tensor['precision'] == (0 if tensor['dtype'] == 'int32' else 8)
        assert 1 <= len(tensor['shape']) <= 2 and max(tensor['shape']) <= 10
        assert len(tensor['values']) <= 42 and all(d > 0 for d in tensor['shape'])
    assert result['texts']['prompts'] == ['2+2', '2+3', '3+3', '3+4', '4+4', '4+5']
    assert result['texts']['candidates'] == ['4', '6', '7', '7', '8', '10']
    assert result['texts']['correctAnswers'] == ['4', '5', '6', '7', '8', '9']
    assert result['texts']['fullBin0MemberIds'] == ['1', '3']
    for step in trace.steps:
        assert tuple(step) == ('id', 'label', 'equation', 'explanation', 'inputs', 'outputs')
        for key, word in step['outputs'].items():
            actual = trace.outputs[step['id'] + '_' + key]
            assert actual == word and math.copysign(1., actual) == math.copysign(1., word)
    for m, frames in ((0, 135), (1, 121), (2, 109), (3, 99), (4, 91), (5, 84), (6, 82)):
        current_trace = reliability_trace()
        current = evaluate_reliability(dict(DEFAULT_IV65, m=m), current_trace, 'edge')
        assert len(current_trace.steps) == frames
        if m == 1:
            assert len(current['tensors']) == 47
        if m >= 5:
            assert 'cleanAccuracyMin' not in current['summary']
            assert not any(t['id'].startswith('edge_clean_Loo') for t in current['tensors'])
        if m == 5:
            assert current['summary']['cleanPrecision'] == 0. and 'cleanRecall' not in current['summary']
        if m == 6:
            assert current['texts']['cleanMemberIds'] == []
            assert 'cleanAccuracy' not in current['summary'] and 'cleanCalibrationGap' not in current['summary']
            assert 'n=0' in current['texts']['cleanBrierAvailability']
    high = evaluate_reliability(dict(DEFAULT_IV65, tau=1), reliability_trace(), 'high')
    assert 'fullPrecision' not in high['summary'] and high['summary']['fullRecall'] == 0.
    half = dict(DEFAULT_IV65, **{key: .5 for key in _FIELDS[:6]})
    half_result = evaluate_reliability(half, reliability_trace(), 'half')
    assert half_result['summary']['fullCalibrationGap'] == 0.
    assert not any(t['id'] == 'half_full_bin0_Metrics' for t in half_result['tensors'])
    zero_trace = reliability_trace()
    zero = evaluate_reliability(dict(DEFAULT_IV65, p1=-0., tau=-0., m=-0.), zero_trace, 'zero')
    zero_row = next(step for step in zero_trace.steps if step['id'] == 'zero_row_1')
    assert math.copysign(1., zero_row['inputs']['effectiveP']) == -1.
    assert math.copysign(1., zero_row['outputs']['residual']) == -1.
    assert math.copysign(1., zero_row['outputs']['square']) == 1.
    assert zero['tensors'][0]['values'][7] == 0 and type(zero['state']['m']) is int
    tiny = dict(DEFAULT_IV65, p0=1., p1=5e-324, p2=.5, p3=1., p4=1., p5=.5)
    tiny_trace = reliability_trace()
    tiny_result = evaluate_reliability(tiny, tiny_trace, 'tiny')
    lower = next(step for step in tiny_trace.steps if step['id'] == 'tiny_full_bin0_finish')
    assert lower['outputs']['absoluteGap'] == 5e-324 and lower['outputs']['contribution'] == 0.
    assert lower['outputs']['contributionUnderflow'] == 1
    assert tiny_result['summary']['fullSquareUnderflowCount'] == 1
    assert tiny_result['summary']['fullContributionUnderflowCount'] == 1
    try:
        result['tensors'][2]['values'][0] = 0.
    except TypeError:
        pass
    else:
        raise AssertionError('Public tensor words must be frozen detached copies.')


def check_trace():
    if not __debug__:
        raise RuntimeError("Explicit IV65 trace check refuses optimized Python (-O).")
    trace = reliability_trace()
    before, after = dict(x=-0.), dict(y=5e-324)
    trace.add('first', 'label', 'equation', 'explanation', before, after)
    before['x'], after['y'] = 1., 1.
    assert math.copysign(1., trace.steps[0]['inputs']['x']) == -1.
    assert trace.outputs['first_y'] == 5e-324
    for identifier, inputs, outputs, code in (
            ('first', {}, {}, 'INVALID_INPUT'), ('', {}, {}, 'INVALID_INPUT'),
            ('bad', dict(x=True), {}, 'NONFINITE'), ('bad', {}, dict(x=float('nan')), 'NONFINITE')):
        try:
            trace.add(identifier, 'l', 'e', 'x', inputs, outputs)
        except NumericalFault as error:
            assert type(error) is NumericalFault and error.code == code and len(trace.steps) == 1
        else:
            raise AssertionError('Trace admission must reject this boundary.')
    for identifier in range(1, 512):
        trace.add('frame' + str(identifier), 'l', 'e', 'x', {}, {})
    try:
        trace.add('overflow', 'l', 'e', 'x', {}, {})
    except NumericalFault as error:
        assert error.code == 'UNSUPPORTED_SIZE' and len(trace.steps) == 512
    else:
        raise AssertionError('The existing trace cap must remain active.')


def source_self_check():
    if not __debug__:
        raise RuntimeError("Explicit IV65 reference checks refuse optimized Python (-O).")
    check_mechanism()
    check_guards_and_words()
    check_storage_and_capture()
    check_public()
    check_trace()
