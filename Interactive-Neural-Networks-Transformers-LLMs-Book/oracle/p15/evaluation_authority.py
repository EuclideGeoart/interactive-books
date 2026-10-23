"""IV65 independent SIX-item FIRST; SOURCE ONLY, every check UNRUN.

No IV65 producer/TS/canonical source informed the preserved FIRST graph.
D2 metadata is transcribed after actual signed adoption; projection consumes
independently saved evidence, not producer numerical gold. All checks UNRUN.
"""
from fractions import Fraction as Q
from pathlib import Path
from types import CodeType, FunctionType, ModuleType
import importlib.util
import sys


_LOAD_OWNED = []
_SUPPORT_CERTS = []


_VALUE_CERTS = {}


def _value_identity(module):
    values = []
    for name in ('DEFAULT_STATE','_FRAME_PROSE'):
        if name not in vars(module):
            continue
        data = vars(module)[name]
        if type(data) is not dict or any(type(key) is not str for key in data):
            raise ImportError('IV65 source constant container changed.')
        entries = []
        for key,value in data.items():
            if type(value) is float:
                saved = (float,value.hex())
            elif type(value) in (int,str):
                saved = (type(value),value)
            elif type(value) is tuple and all(type(item) is str for item in value):
                saved = (tuple,value)
            else:
                raise ImportError('IV65 source constant value changed.')
            entries.append((key,saved))
        values.append((name,tuple(entries)))
    captured = tuple(values)
    if module in _VALUE_CERTS and _VALUE_CERTS[module] != captured:
        raise ImportError('IV65 pinned source constants changed.')
    _VALUE_CERTS[module] = captured


def _declarations(module, path, source):
    # Authored runtime identity validation; never executed during the source hold.
    compiled = compile(source, str(path), 'exec', dont_inherit=True)
    defaults = {'require': ('INVALID_WITNESS',), 'binary64': ('scalar',),
                'rn': (False,), 'bit_exact': ('record',), 'scalar': ('scalar',),
                'softmax': (False,), '_tensor': ('float64',),
                '_trace_exact': ('record',), '_plain': ((),),
                '_public_tensor': (False,), '_project': (False,)}
    result = []
    for code in compiled.co_consts:
        if type(code) is not CodeType or code.co_name.startswith('<'):
            continue
        declared = vars(module).get(code.co_name)
        if code.co_flags & 2:
            candidates = [(code.co_name, declared, code, None)]
        else:
            if type(declared) is not type or declared.__module__ != module.__name__:
                raise ImportError('IV65 declaring class/source mismatch.')
            result.append((code.co_name, declared, declared.__bases__, declared.__mro__))
            candidates = [(code.co_name+'.'+child.co_name, vars(declared).get(child.co_name), child, declared)
                          for child in code.co_consts if type(child) is CodeType and not child.co_name.startswith('<')]
        for identifier, function, expected, owner in candidates:
            expected_defaults = defaults.get(identifier)
            expected_kw = {'integer': False} if identifier == 'public_tensor' else None
            if identifier == 'public_tensor':
                expected_defaults = None
            if (type(function) is not FunctionType or function.__module__ != module.__name__
                    or function.__globals__ is not vars(module) or function.__code__ != expected
                    or function.__defaults__ != expected_defaults or function.__kwdefaults__ != expected_kw
                    or (expected_defaults is not None and any(type(a) is not type(b)
                        for a,b in zip(function.__defaults__,expected_defaults)))
                    or (expected_kw is not None and any(type(function.__kwdefaults__[key]) is not type(value)
                        for key,value in expected_kw.items()))):
                raise ImportError('IV65 declaring function/code/default/global mismatch: '+identifier)
            if expected.co_freevars:
                if (expected.co_freevars != ('__class__',) or function.__closure__ is None
                        or len(function.__closure__) != 1 or function.__closure__[0].cell_contents is not owner):
                    raise ImportError('IV65 declaring closure mismatch.')
            elif function.__closure__ is not None:
                raise ImportError('IV65 unexpected declaring closure.')
            pending = [function.__code__]
            while pending:
                nested = pending.pop()
                if Path(nested.co_filename).resolve() != path:
                    raise ImportError('IV65 nested declaring code path mismatch.')
                pending.extend(child for child in nested.co_consts if type(child) is CodeType)
            result.append((identifier, function, function.__code__, function.__defaults__,
                           function.__kwdefaults__, function.__closure__, function.__globals__))
    return tuple(result)


def _certificate(module, path, source):
    if type(module) is not ModuleType:
        raise ImportError('IV65 cache requires actual modules.')
    declarations = _declarations(module,path,source)
    _value_identity(module)
    return (module,path,source,tuple(vars(module).items()),declarations)


def _identity(certificate):
    module, path, source, namespace, declarations = certificate
    if (type(module) is not ModuleType or module.__name__ not in sys.modules
            or sys.modules[module.__name__] is not module
            or Path(module.__file__).resolve() != path
            or module.__spec__ is None or Path(module.__spec__.origin).resolve() != path
            or module.__spec__.loader is not module.__loader__
            or path.read_bytes() != source
            or tuple(vars(module)) != tuple(key for key, _ in namespace)
            or any(vars(module)[key] is not value for key, value in namespace)):
        raise ImportError('IV65 dependency module/path/source/namespace identity changed.')
    current = _declarations(module, path, source)
    _value_identity(module)
    if len(current) != len(declarations):
        raise ImportError('IV65 dependency declaration inventory changed.')
    for actual, saved in zip(current, declarations):
        if actual[0] != saved[0] or any(a is not b for a, b in zip(actual[1:], saved[1:])):
            raise ImportError('IV65 dependency function/code/default/global identity changed.')


def _incumbents(before, owned):
    added = dict(owned)
    for certificate in _SUPPORT_CERTS:
        _identity(certificate)
    root = Path(__file__).resolve().parents[1]
    for name, relative in (('book_iv_oracle_p13_generalization_authority','p13/generalization_authority.py'),
                           ('book_iv_oracle_p15_decoder_authority','p15/decoder_authority.py')):
        if before[name][0]:
            module = before[name][1]
            _identity(_certificate(module,(root/relative).resolve(),(root/relative).read_bytes()))
    generic = added.get('book_iv_oracle_p13_generalization_authority',before['book_iv_oracle_p13_generalization_authority'][1])
    decoder = before['book_iv_oracle_p15_decoder_authority'][1]
    if before['book_iv_oracle_p15_decoder_authority'][0]:
        _dependency_aliases(generic,decoder)
    for name, (present, incumbent) in before.items():
        expected_present = present or name in added
        expected = added[name] if name in added else incumbent
        if (name in sys.modules) != expected_present or (expected_present and sys.modules[name] is not expected):
            raise ImportError('IV65 dependency cache membership/identity changed during load.')


def _dependency_aliases(generic, decoder):
    if (type(generic) is not ModuleType or type(decoder) is not ModuleType
            or decoder.__dict__.get('_GENERIC') is not generic
            or any(decoder.__dict__.get(key) is not generic.__dict__.get(key)
                   for key in ('Fault','require','rn','word','bit_exact'))
            or generic.__dict__.get('Q') is not Q or decoder.__dict__.get('Q') is not Q
            or decoder.__dict__.get('Path') is not Path or decoder.__dict__.get('sys') is not sys
            or decoder.__dict__.get('importlib') is not importlib
            or generic.__dict__.get('math') is not sys.modules.get('math')
            or generic.__dict__.get('struct') is not sys.modules.get('struct')):
        raise ImportError('IV65 readonly dependency/alias/global identity collision.')


def _load_support():
    if _SUPPORT_CERTS:
        _support()
        return _RN,_TRACE
    root = Path(__file__).resolve().parents[1]
    plans = (
        ('book_iv_oracle_p13_generalization_authority', root/'p13/generalization_authority.py'),
        ('book_iv_oracle_p15_decoder_authority', root/'p15/decoder_authority.py'),
    )
    before = {name: (name in sys.modules, sys.modules.get(name)) for name, _ in plans}
    owned, modules = [], []
    try:
        _incumbents(before, owned)  # ALL incumbent dependencies before spec/create.
        # Validate ALL incumbents before either spec/create callback; never stamp support.
        for name, path in plans:
            present, incumbent = before[name]
            if present:
                if type(incumbent) is not ModuleType or incumbent.__name__ != name:
                    raise ImportError('IV65 foreign/None support incumbent.')
                _identity(_certificate(incumbent, path.resolve(), path.read_bytes()))
        for name, path in plans:
            path = path.resolve()
            source = path.read_bytes()
            if before[name][0]:
                module = before[name][1]
                _SUPPORT_CERTS.append(_certificate(module, path, source))
                modules.append(module)
                continue
            _incumbents(before, owned)
            spec = importlib.util.spec_from_file_location(name, path)
            _incumbents(before, owned)
            if (spec is None or spec.loader is None or spec.name != name
                    or type(spec.origin) is not str or Path(spec.origin).resolve() != path):
                raise ImportError('IV65 support spec is unavailable.')
            module = importlib.util.module_from_spec(spec)
            _incumbents(before, owned)
            if (type(module) is not ModuleType or module.__name__ != name
                    or type(vars(module).get('__file__')) is not str or Path(module.__file__).resolve() != path
                    or module.__spec__ is not spec or module.__loader__ is not spec.loader):
                raise ImportError('IV65 created support module/file/spec identity collision.')
            sys.modules[name] = module
            owned.append((name, module))
            _LOAD_OWNED.append((name, module))
            exec(compile(source, str(path), 'exec', dont_inherit=True), vars(module))
            _incumbents(before, owned)
            certificate = _certificate(module, path, source)
            _identity(certificate)
            _SUPPORT_CERTS.append(certificate)
            modules.append(module)
        if (modules[1]._GENERIC is not modules[0]
                or any(vars(modules[1]).get(key) is not vars(modules[0]).get(key)
                       for key in ('Fault', 'require', 'rn', 'word', 'bit_exact'))
                or modules[0].Q is not Q or modules[1].Q is not Q
                or modules[1].Path is not Path or modules[1].sys is not sys
                or modules[1].importlib is not importlib):
            raise ImportError('IV65 IV59-to-IV54 dependency identity differs.')
        _dependency_aliases(*modules)
        return tuple(modules)
    except BaseException:
        for name, module in reversed(owned):
            if name in sys.modules and sys.modules[name] is module:
                del sys.modules[name]
        _LOAD_OWNED.clear()
        _SUPPORT_CERTS.clear()
        raise


_RN, _TRACE = _load_support()
Fault, require = _RN.Fault, _RN.require
word, rn, bit_exact = _RN.word, _RN.rn, _RN.bit_exact
FIELDS = ('p0', 'p1', 'p2', 'p3', 'p4', 'p5', 'tau', 'm', 'blend')
LABELS = (1, 0, 0, 1, 1, 0)
DEFAULT_STATE = dict(zip(FIELDS, (0.75, 0.25, 0.75, 0.25, 0.5, 0.5, 0.5, 0, 0.0)))
MAX_FINITE_INTEGER = ((1 << 53)-1) << 971


class InputFault(Fault):
    """Independent raw-stage evidence, translated only by the exact producer fault gate."""
    def __init__(self, code, field, stage):
        super().__init__(code, field+': '+stage)
        self.field, self.stage = field, stage


def _support():
    if len(_SUPPORT_CERTS) != 2:
        raise ImportError('IV65 support certificate identity missing.')
    for certificate in _SUPPORT_CERTS:
        _identity(certificate)
    _dependency_aliases(_RN,_TRACE)
    if (_TRACE._GENERIC is not _RN or _TRACE.rn is not rn or _RN.rn is not rn
            or _TRACE.Fault is not Fault or _TRACE.require is not require):
        raise ImportError('IV65 actual primitive dependency bindings changed.')
    return _TRACE


def finite_number(value, field):
    if type(value) not in (int, float) or not -MAX_FINITE_INTEGER <= value <= MAX_FINITE_INTEGER:
        raise InputFault('NONFINITE', field, 'finite-number')
    return value


def raw_state(value):
    """Python plain-data analogue; JS descriptors/prototypes remain owner work."""
    if type(value) is not dict:
        raise InputFault('INVALID_INPUT', 'state', 'plain-object')
    if any(type(key) is not str for key in value) or set(value) != set(FIELDS):
        raise InputFault('INVALID_INPUT', 'state', 'own-fields')
    raw = {key: value[key] for key in FIELDS}
    for key in FIELDS:
        finite_number(raw[key], key)
    for key in FIELDS:
        x = raw[key]
        if key == 'm':
            if not (0 <= x <= 6 and (type(x) is int or x.is_integer())):
                raise InputFault('INVALID_INPUT', key, 'integer-domain')
        elif not 0 <= x <= 1:
            raise InputFault('INVALID_INPUT', key, 'numeric-domain')
    return {key: int(raw[key]) if key == 'm' else float(raw[key]) for key in FIELDS}


def fraction(value):
    return Q(*value.as_integer_ratio())


def compare(left, right):
    a, b = fraction(left), fraction(right)
    difference = a.numerator*b.denominator-b.numerator*a.denominator
    return (difference > 0)-(difference < 0)


def _copy(graph, identifier, value):
    return graph.save(identifier, 'copy', [value], value)


def _absolute(graph, identifier, value):
    return graph.save(identifier, 'abs', [value], rn(abs(fraction(value))))


def _count(graph, identifier, previous, increment):
    return graph.save(identifier, 'integer-add', [previous, increment], previous+increment)


def _fold(graph, identifier, rows):
    sse, correct, counts, maximum, underflow = 0.0, 0, dict(TP=0, FN=0, FP=0, TN=0), 0.0, 0
    count = 0
    partials = []
    for row in rows:
        stem = identifier+f'.row{row["id"]}'
        previous = dict(n=count, sse=sse, correct=correct, **counts, maxAbsoluteResidual=maximum, squareUnderflow=underflow)
        count = _count(graph, stem+'.n', count, 1)
        sse = graph.op(stem+'.sse', '+', sse, row['square'])
        correct = _count(graph, stem+'.correct', correct, row['correct'])
        for name in counts:
            counts[name] = _count(graph, stem+'.'+name, counts[name], int(row['confusion'] == name))
        larger = compare(row['absoluteResidual'], maximum) > 0
        graph.save(stem+'.maximumDecision', 'greater', [row['absoluteResidual'], maximum], int(larger))
        maximum = _copy(graph, stem+'.maximum', row['absoluteResidual'] if larger else maximum)
        underflow = _count(graph, stem+'.underflow', underflow, row['squareUnderflow'])
        partials.append(dict(id=row['id'], square=row['square'], correctOperand=row['correct'],
                             previous=previous, next=dict(n=count, sse=sse, correct=correct, **counts,
                             maxAbsoluteResidual=maximum, squareUnderflow=underflow)))
    result = dict(ids=[row['id'] for row in rows], n=count, initialN=0, initialSSE=0.0, initialCorrect=0,
                  partials=partials, sse=sse, correct=correct, **counts, squareUnderflow=underflow)
    if rows:
        result['maxAbsoluteResidual'] = maximum
    else:
        result['maximumUnavailable'] = 'No residuals: the maximum was not computed.'
    result['savedMaximumAccumulator'] = maximum
    result['initialMaximumAccumulator'] = 0.0
    return result


def _bins(graph, identifier, rows):
    bins, aggregate, maximum, underflow = [], 0.0, 0.0, 0
    for index in (0, 1):
        stem = identifier+f'.bin{index}'
        members = []
        membership = []
        for row in rows:
            upper = int(compare(row['effectiveP'], 0.5) >= 0)
            included = graph.save(stem+f'.member{row["id"]}', 'bin-equal', [upper, index], int(upper == index))
            membership.append(dict(id=row['id'], upperBin=upper, included=included))
            if included:
                members.append(row)
        sum_p, sum_y, partials = 0.0, 0.0, []
        for row in members:
            previous_p, previous_y = sum_p, sum_y
            sum_p = graph.op(stem+f'.row{row["id"]}.sumP', '+', sum_p, row['effectiveP'])
            sum_y = graph.op(stem+f'.row{row["id"]}.sumY', '+', sum_y, row['labelOperand'])
            partials.append(dict(id=row['id'], p=row['effectiveP'], y=row['labelOperand'],
                                 previousP=previous_p, previousY=previous_y, sumP=sum_p, sumY=sum_y,
                                 previousN=len(partials), n=len(partials)+1))
        item = dict(index=index, lower=0.0 if index == 0 else 0.5,
                    upper=0.5 if index == 0 else 1.0, upperInclusive=int(index == 1),
                    membership=membership, ids=[row['id'] for row in members], n=len(members),
                    initialP=0.0, initialY=0.0, partials=partials, sumP=sum_p, sumY=sum_y,
                    previousMaximum=maximum, previousUnderflowCount=underflow)
        if members:
            divisor = float(len(members))
            mean = graph.op(stem+'.meanP', '/', sum_p, divisor)
            observed = graph.op(stem+'.observed', '/', sum_y, divisor)
            gap = graph.op(stem+'.signedGap', '-', mean, observed)
            absolute = _absolute(graph, stem+'.absoluteGap', gap)
            weight = graph.op(stem+'.weight', '/', divisor, float(len(rows)))
            contribution = graph.op(stem+'.contribution', '*', weight, absolute)
            rounded_away = int(compare(absolute, 0.0) != 0 and compare(contribution, 0.0) == 0)
            graph.save(stem+'.underflow', 'nonzero-product-zero', [absolute, weight, contribution], rounded_away)
            previous = aggregate
            aggregate = graph.op(stem+'.aggregate', '+', aggregate, contribution)
            larger = compare(absolute, maximum) > 0
            graph.save(stem+'.maximumDecision', 'greater', [absolute, maximum], int(larger))
            maximum = _copy(graph, stem+'.maximum', absolute if larger else maximum)
            underflow = _count(graph, stem+'.underflowCount', underflow, rounded_away)
            item.update(divisor=divisor, meanP=mean, observedPositiveFraction=observed,
                        signedGap=gap, absoluteGap=absolute, weight=weight, contribution=contribution,
                        contributionUnderflow=rounded_away, aggregatePrevious=previous, aggregateNext=aggregate,
                        maximumNext=maximum, underflowCountNext=underflow)
        else:
            item['unavailable'] = 'Empty bin: means, gaps, weight and contribution were not computed.'
        bins.append(item)
    result = dict(bins=bins, initialAggregate=0.0, initialMaximum=0.0,
                  savedAggregate=aggregate, savedMaximum=maximum, contributionUnderflow=underflow)
    if rows:
        result.update(aggregate=aggregate, maxAbsoluteBinGap=maximum)
    else:
        result['unavailable'] = 'Empty cohort: calibration aggregate was not computed.'
    return result


def _loo(graph, identifier, rows):
    if len(rows) < 2:
        return dict(unavailable='Fewer than two cohort members: no nonempty deletion distribution.')
    omissions = []
    for omitted in rows:
        stem = identifier+f'.omit{omitted["id"]}'
        remaining = [row for row in rows if row['id'] != omitted['id']]
        # Each omission starts an independent +0 fold, even when totals are exact.
        fold = _fold(graph, stem, remaining)
        divisor = float(fold['n'])
        accuracy = graph.op(stem+'.accuracy', '/', float(fold['correct']), divisor)
        brier = graph.op(stem+'.brier', '/', fold['sse'], divisor)
        omissions.append(dict(omitted=omitted['id'], fold=fold, divisor=divisor, accuracy=accuracy, brier=brier))
    endpoints, selections = {}, []
    for metric in ('accuracy', 'brier'):
        for side in ('min', 'max'):
            chosen = omissions[0]
            for candidate in omissions[1:]:
                comparison = compare(candidate[metric], chosen[metric])
                improve = comparison < 0 if side == 'min' else comparison > 0
                graph.save(identifier+f'.{metric}.{side}.omit{candidate["omitted"]}', 'strict-improvement',
                           [candidate[metric], chosen[metric]], int(improve))
                selections.append(dict(metric=metric, side=side, candidate=candidate['omitted'],
                                       previous=chosen['omitted'], improved=int(improve)))
                if improve:
                    chosen = candidate
            endpoints[metric+side.title()] = dict(omitted=chosen['omitted'],
                value=_copy(graph, identifier+'.'+metric+side, chosen[metric]))
    # Save the adopted interleaved endpoint state BEFORE public serialization.
    saved, saved_ids, endpoint_steps = {}, {}, []
    for omission in omissions:
        previous, previous_ids = dict(saved), dict(saved_ids)
        for metric in ('accuracy', 'brier'):
            for side in ('min', 'max'):
                key = metric+side.title()
                delta = compare(omission[metric], saved[key]) if key in saved else 0
                if key not in saved or (delta < 0 if side == 'min' else delta > 0):
                    saved[key] = _copy(graph, identifier+'.interleaved.'+str(omission['omitted'])+'.'+key, omission[metric])
                    saved_ids[key+'Id'] = omission['omitted']
        endpoint_steps.append(dict(previous=previous, previousIds=previous_ids,
                                   next=dict(saved), nextIds=dict(saved_ids)))
    return dict(omissions=omissions, selections=selections, endpoints=endpoints, endpointSteps=endpoint_steps)


def _cohort(graph, identifier, rows):
    fold = _fold(graph, identifier+'.fold', rows)
    metrics, unavailable = {}, {}
    if rows:
        divisor = float(fold['n'])
        metrics['accuracy'] = graph.op(identifier+'.accuracy', '/', float(fold['correct']), divisor)
        metrics['brier'] = graph.op(identifier+'.brier', '/', fold['sse'], divisor)
    else:
        unavailable['accuracy'] = unavailable['brier'] = 'No cohort members.'
    denominators = dict(precision=_count(graph, identifier+'.precisionDenominator', fold['TP'], fold['FP']),
                        recall=_count(graph, identifier+'.recallDenominator', fold['TP'], fold['FN']))
    for metric, denominator in denominators.items():
        if denominator > 0:
            metrics[metric] = graph.op(identifier+'.'+metric, '/', float(fold['TP']), float(denominator))
        else:
            unavailable[metric] = 'No predicted positives.' if metric == 'precision' else 'No actual positives.'
    return dict(fold=fold, denominators=denominators, metrics=metrics, unavailable=unavailable,
                calibration=_bins(graph, identifier+'.calibration', rows), loo=_loo(graph, identifier+'.loo', rows))


def independent_evaluation(value):
    support = _support()
    raw = raw_state(value)
    graph = support.Graph([])  # Generic constructor only; zero native occurrences or native calls.
    captured = []
    for index, label in enumerate(LABELS):
        stem, base = f'row{index}', raw[f'p{index}']
        operand = float(label)
        exposed = graph.save(stem+'.exposed', 'integer-less', [index, raw['m']], int(index < raw['m']))
        row = dict(id=index, label=label, labelOperand=operand, baseP=base, exposed=exposed)
        if exposed:
            delta = graph.op(stem+'.delta', '-', operand, base)
            taint = graph.op(stem+'.taint', '*', raw['blend'], delta)
            effective = graph.op(stem+'.effective', '+', base, taint)
            row.update(delta=delta, taint=taint, effectiveP=effective)
        else:
            row.update(effectiveP=_copy(graph, stem+'.effective', base),
                       exposureUnavailable='Unexposed: delta, taint and add did not run.')
        captured.append(row)
    rows = []
    for row in captured:  # ALL six effective probabilities exist before any scoring decision.
        stem, effective, operand = f'row{row["id"]}', row['effectiveP'], row['labelOperand']
        prediction = graph.save(stem+'.prediction', 'greater-equal', [effective, raw['tau']], int(compare(effective, raw['tau']) >= 0))
        correct = graph.save(stem+'.correct', 'integer-equal', [prediction, row['label']], int(prediction == row['label']))
        residual = graph.op(stem+'.residual', '-', effective, operand)
        square = graph.op(stem+'.square', '*', residual, residual)
        absolute = _absolute(graph, stem+'.absoluteResidual', residual)
        underflow = int(compare(residual, 0.0) != 0 and compare(square, 0.0) == 0)
        graph.save(stem+'.underflow', 'nonzero-square-zero', [residual, square], underflow)
        confusion = ('TP' if prediction else 'FN') if row['label'] else ('FP' if prediction else 'TN')
        row.update(prediction=prediction, correct=correct, residual=residual, square=square,
                   absoluteResidual=absolute, squareUnderflow=underflow, confusion=confusion,
                   bin=int(compare(effective, 0.5) >= 0))
        rows.append(row)
    full = _cohort(graph, 'full', rows)
    clean = _cohort(graph, 'clean', [row for row in rows if not row['exposed']])
    graph.finish()
    return dict(state=raw, rows=rows, full=full, clean=clean, operations=graph.operations)



def check_primitives():
    if not __debug__:
        raise RuntimeError('IV65 explicit checks require assertions; remove -O.')
    support = _support()
    graph = support.Graph([])
    assert word(graph.op('cancel', '+', 0.75, -0.75)) == '0000000000000000'
    assert word(graph.op('zeroSub', '-', -0.0, 0.0)) == '8000000000000000'
    assert word(graph.op('zeroMul', '*', -0.0, -0.0)) == '0000000000000000'
    tiny = rn(Q(1, 1 << 1074))
    assert word(graph.op('tinySquare', '*', tiny, tiny)) == '0000000000000000'
    assert compare(-0.0, 0.0) == 0 and compare(tiny, 0.0) > 0
    assert word(rn(Q(1)+Q(1, 1 << 53))) == word(1.0)
    assert word(rn(Q(1)+Q(3, 1 << 53))) == '3ff0000000000002'
    graph.finish()


def check_raw_guards():
    if not __debug__:
        raise RuntimeError('IV65 explicit checks require assertions; remove -O.')
    cases = [(dict(DEFAULT_STATE, p0=2.0, blend=float('inf')), 'NONFINITE', 'blend', 'finite-number'),
             (dict(DEFAULT_STATE, p0=2.0, p5=True), 'NONFINITE', 'p5', 'finite-number'),
             (dict(DEFAULT_STATE, p0=2.0, m=7), 'INVALID_INPUT', 'p0', 'numeric-domain'),
             (dict(DEFAULT_STATE, m=0.5), 'INVALID_INPUT', 'm', 'integer-domain'),
             (dict(DEFAULT_STATE, p0=1 << 2048), 'NONFINITE', 'p0', 'finite-number'),
             ({}, 'INVALID_INPUT', 'state', 'own-fields'),
             ([], 'INVALID_INPUT', 'state', 'plain-object')]
    for value, code, field, stage in cases:
        try:
            raw_state(value)
        except InputFault as error:
            assert type(error) is InputFault and (error.code, error.field, error.stage) == (code, field, stage)
        else:
            raise AssertionError('IV65 invalid raw input was admitted.')
    captured = raw_state(dict(DEFAULT_STATE, p1=-0.0, m=-0.0))
    assert type(captured['m']) is int and captured['m'] == 0
    assert word(captured['p1']) == '8000000000000000'


def check_hand_anchors(fixture):
    if not __debug__:
        raise RuntimeError('IV65 explicit checks require assertions; remove -O.')
    assert fixture['chapter'] == 'IV-65' and fixture['table'] == 'signed-six-item'
    anchors = fixture['independentAdversarialAnchors']
    assert anchors['freshFold']['omit0FreshSSE'] == '2^-53' and anchors['freshFold']['roundedTotalMinusRow'] == '0'
    assert anchors['contributionUnderflow']['absoluteGapWord'] == '0000000000000001'
    assert anchors['emptyCleanInitializer']['savedMaximumAccumulatorWord'] == '0000000000000000'
    assert anchors['defaultInventory'] == dict(frames=137,tensors=46,cells=283,outputs=715,texts=64,
        provenance='Manual enumeration of adopted construction terms, never a generated positive record.')
    for case in fixture['cases']:
        evidence = independent_evaluation(case['state'])
        for cohort_name, expected in case['cohorts'].items():
            cohort = evidence[cohort_name]
            for key, value in expected['counts'].items():
                assert cohort['fold'][key] == value
            for metric, rational in expected['metrics'].items():
                bit_exact(cohort['metrics'][metric], rn(Q(rational)), case['id']+'.'+cohort_name+'.'+metric)
            for metric in expected['absentMetrics']:
                assert metric not in cohort['metrics'] and cohort['unavailable'][metric]
            if 'calibration' in expected:
                bit_exact(cohort['calibration']['aggregate'], rn(Q(expected['calibration'])))
            if 'looAbsent' in expected:
                assert 'omissions' not in cohort['loo'] and cohort['loo']['unavailable']
            if 'calibrationAbsent' in expected:
                assert 'aggregate' not in cohort['calibration'] and cohort['calibration']['unavailable']
                assert 'maxAbsoluteBinGap' not in cohort['calibration']
                assert 'maxAbsoluteResidual' not in cohort['fold']
            for index in expected.get('emptyBins', []):
                item = cohort['calibration']['bins'][index]
                assert item['n'] == 0 and item['sumP'] == item['sumY'] == 0.0 and item['unavailable']
                assert not any(key in item for key in ('meanP','observedPositiveFraction','signedGap','absoluteGap','weight','contribution'))
            for key, (omitted, rational) in expected.get('loo', {}).items():
                endpoint = cohort['loo']['endpoints'][key]
                assert endpoint['omitted'] == omitted
                bit_exact(endpoint['value'], rn(Q(rational)))
        for probe in case['rowWords']:
            assert word(evidence['rows'][probe['id']][probe['field']]) == probe['word']
    baseline = independent_evaluation(DEFAULT_STATE)
    assert [word(row['square']) for row in baseline['rows']] == [word(rn(Q(x))) for x in ('1/16','1/16','9/16','9/16','1/4','1/4')]
    assert [part['next']['sse'] for part in baseline['full']['fold']['partials']] == [rn(Q(x)) for x in ('1/16','1/8','11/16','5/4','3/2','7/4')]
    for cohort_name in ('full', 'clean'):
        cohort = baseline[cohort_name]
        low, high = cohort['calibration']['bins']
        assert low['ids'] == [1,3] and high['ids'] == [0,2,4,5]
        assert low['sumP'] == 0.5 and low['sumY'] == 1.0
        assert high['sumP'] == 2.5 and high['sumY'] == 2.0
        expected_gap = _TRACE.primitive('+', _TRACE.primitive('*', rn(Q(1,3)), 0.25),
                                       _TRACE.primitive('*', rn(Q(2,3)), 0.125))
        bit_exact(cohort['calibration']['aggregate'], expected_gap)
        for omission, correct, sse in zip(cohort['loo']['omissions'], (2,2,3,3,2,3), (27,27,19,19,24,24)):
            assert omission['fold']['correct'] == correct
            bit_exact(omission['fold']['sse'], rn(Q(sse,16)))
        anchors = {'accuracyMin': (0,Q(2,5)), 'accuracyMax': (2,Q(3,5)),
                   'brierMin': (2,Q(19,80)), 'brierMax': (0,Q(27,80))}
        for key, (omitted, value) in anchors.items():
            assert cohort['loo']['endpoints'][key]['omitted'] == omitted
            bit_exact(cohort['loo']['endpoints'][key]['value'], rn(value))
    signed = independent_evaluation(dict(DEFAULT_STATE, p1=-0.0))
    exposed = independent_evaluation(dict(DEFAULT_STATE, p1=-0.0, m=2))
    assert word(signed['rows'][1]['effectiveP']) == '8000000000000000'
    assert word(signed['rows'][1]['residual']) == '8000000000000000'
    assert word(exposed['rows'][1]['effectiveP']) == '0000000000000000'
    assert 'delta' not in signed['rows'][1] and 'delta' in exposed['rows'][1]
    assert 'natives' not in baseline

    # Literal dyadic counterexample: full1 loses two quarter-ULP squares; omit0 retains them.
    small = rn(Q(1, 1 << 27))
    fresh = independent_evaluation(dict(p0=0.0, p1=small, p2=small, p3=1.0, p4=1.0,
                                      p5=0.0, tau=0.5, m=0, blend=0.0))
    bit_exact(fresh['full']['fold']['sse'], 1.0)
    bit_exact(fresh['full']['loo']['omissions'][0]['fold']['sse'], rn(Q(1, 1 << 53)))
    assert fresh['full']['loo']['omissions'][0]['fold']['sse'] != _TRACE.primitive('-', 1.0, 1.0)
    tiny = rn(Q(1, 1 << 1074))
    boundary = independent_evaluation(dict(p0=1.0, p1=tiny, p2=1.0, p3=1.0, p4=1.0,
                                         p5=1.0, tau=0.5, m=0, blend=0.0))
    low = boundary['full']['calibration']['bins'][0]
    bit_exact(low['absoluteGap'], tiny)
    bit_exact(low['contribution'], 0.0)
    assert low['contributionUnderflow'] == boundary['full']['calibration']['contributionUnderflow'] == 1
    perfect_except_tiny = independent_evaluation(dict(p0=1.0, p1=tiny, p2=0.0, p3=1.0, p4=1.0,
                                                    p5=0.0, tau=0.5, m=0, blend=0.0))
    bit_exact(perfect_except_tiny['full']['fold']['maxAbsoluteResidual'], tiny)
    bit_exact(perfect_except_tiny['full']['metrics']['brier'], 0.0)
    assert perfect_except_tiny['full']['fold']['squareUnderflow'] == 1
    for threshold in (0.0, 1.0):
        changed = independent_evaluation(dict(DEFAULT_STATE, tau=threshold))
        bit_exact(changed['full']['metrics']['brier'], baseline['full']['metrics']['brier'])
        bit_exact(changed['full']['calibration']['aggregate'], baseline['full']['calibration']['aggregate'])


# Adopted literal metadata only; numerical answers remain the independent FIRST graph.
_FRAME_PROSE = {
 'setup': ('Set up six disclosed rubric forecasts', 'raw=[p0,p1,p2,p3,p4,p5,tau,m,blend]; items=6; bins=2', 'Capture the complete validated state before scoring. These are hand-set forecasts about fixed arithmetic candidates, not generated answers, measured model behavior or a random test sample.'),
 'raw': ('Capture the complete evaluation state', 'raw=[p0,p1,p2,p3,p4,p5,tau,m,blend]', 'All nine fields have passed descriptors, finite checks and domains before this record or any exposure branch. Preserve eight float words; m is a normalized discrete count.'),
 'exposure': ('Expose answer-key blend for item {id}', 'delta=labelOperand-baseP; taint=blend*delta; effectiveP=baseP+taint', 'Three separate finite binary64 primitives execute in this order. Do not skip zero blend, copy the label at blend1, reassociate or contract the operations.'),
 'copy': ('Copy unexposed forecast for item {id}', 'effectiveP=baseP WORD copy', 'The exposure branch is absent. No delta, taint or exposure-addition result is manufactured, including at blend0.'),
 'row': ('Score saved forecast for item {id}', 'prediction=(effectiveP>=tau); correct=(prediction===label); residual=effectiveP-labelOperand; square=residual*residual; absoluteResidual=abs(residual); bin=(effectiveP<0.5?0:1)', 'Use represented inclusive threshold ties and fixed probability bins. A nonzero residual with rounded square0 remains visible through its underflow flag; no epsilon or display rounding is used.'),
 'start': ('{title}: fresh accumulators', 'integer counts=0; SSE=+0; maxima=+0; calibrationSum=+0', 'Start independent reductions from literal zeros. Empty cohorts retain these real count/sum initializers but have no means, rates, calibration score or deletion endpoints.'),
 'fold': ('{title}: retain item {id}', 'n=previousN+1; correct=previousCorrect+rowCorrect; increment one confusion cell; SSE=previousSSE+square; maxAbs=strict maximum', 'Visit retained original IDs ascending. Counts are exact integer VALUE; the SSE addition and maximum copy retain actual WORDs. No excluded item contributes.'),
 'metrics': ('{title}: available score divisions', 'predictedPositive=TP+FP; actualPositive=TP+FN; accuracy=correct/n; brier=SSE/n; precision=TP/predictedPositive; recall=TP/actualPositive, only for positive denominators', 'Omit each undefined division independently and save its specific reason. A defined zero is retained; no null, NaN, epsilon denominator or fake score fills an absent metric.'),
 'binStart': ('{title}: initialize probability bin {bin}', 'binCount=0; sumP=+0; sumY=+0', 'Bins are fixed class1 probability intervals, independent of the decision cutoff. The exact half belongs to the upper bin; start fresh ordered sums even when the bin is empty.'),
 'binFold': ('{title}: bin {bin} retains item {id}', 'n=previousN+1; sumP=previousSumP+effectiveP; sumY=previousSumY+labelOperand', 'Use the captured effective probability and floating label operand in ascending original ID order. These are two separate additions from their own fresh +0 folds.'),
 'binFinish': ('{title}: score occupied bin {bin}', 'meanP=sumP/binN; observedFraction=sumY/binN; signedGap=meanP-observedFraction; absoluteGap=abs(signedGap); weight=binN/cohortN; contribution=weight*absoluteGap; aggregate=previousAggregate+contribution', 'Each division, subtraction, absolute value, multiplication and aggregate addition saves its actual operands/results in this order. Fold occupied bins low then high; retain gap maxima and rounded-contribution underflow evidence.'),
 'binEmpty': ('{title}: empty bin {bin}', 'copy actual count and sum initializers; omit all bin means and contribution', 'No bin members means no mean, observed fraction, gap, weight or contribution. No aggregate addition executes for this bin and no empty-shape member/metric tensor is created.'),
 'calibration': ('{title}: saved calibration evidence', 'copy final occupied-bin fold and maximum only when n>0', 'A zero rounded aggregate is separate from maximum gap and underflow evidence. Empty cohorts have no calibration score, even though their initialized fold/counts remain saved.'),
 'looFold': ('{title}: omit {omitted}, retain {id}', 'n=previousN+1; correct=previousCorrect+rowCorrect; SSE=previousSSE+square', 'A fresh +0 SSE and integer correctness fold visits all other retained IDs ascending. Reuse fixed captured squares/decisions; never subtract from a rounded total, refit or change the threshold.'),
 'looMetrics': ('{title}: scores omitting {omitted}', 'accuracy=correct/n; brier=SSE/n', 'Divide the final fresh retained sums by their positive n-1 count. These words are the actual candidates for the descriptive endpoint comparisons.'),
 'looSelect': ('{title}: compare omission {omitted} endpoints', 'first candidate initializes all endpoints; later replace only on strict improvement', 'Compare actual saved score words in increasing omission-ID order. Exact ties retain the first original omission ID; endpoint values copy saved candidates without a new division.'),
 'looUnavailable': ('{title}: deletion distribution unavailable', 'omissionCount=0; no deletion score or endpoint exists', 'For zero or one retained item, removing an item cannot leave a nonempty scoring cohort. No deletion division, endpoint copy or empty-shape deletion tensor is created.'),
 'finish': ('Report the whole saved evaluation and its evidence limits', 'copy defined cohort summaries and descriptive deletion endpoints; omit unavailable metrics', 'Copy the same complete saved result independently of the selected cursor. Missing clean evidence, empty bins and zero-denominator rates retain their saved reasons. Source frame/tensor counts are not hardware measurements or runtime acceptance.'),
}


def _texts():
    return dict(
        rawFields=list(FIELDS), prompts=['2+2','2+3','3+3','3+4','4+4','4+5'],
        candidates=['4','6','7','7','8','10'], correctAnswers=['4','5','6','7','8','9'],
        rubric='For every item, the supplied candidate must equal the exact correct integer for the disclosed addition.',
        rowWordFields=['baseP','labelOperand','effectiveP','tau','residual','square','absoluteResidual'],
        rowDecisionFields=['id','label','exposed','prediction','correct','squareUnderflow','bin'],
        exposureFields=['labelOperand','delta','taint','effectiveP'],
        countFields=['n','correct','TP','FN','FP','TN','predictedPositive','actualPositive','squareUnderflowCount','contributionUnderflowCount'],
        statisticFields=['SSE','maxAbsoluteResidual'], binSumFields=['sumP','sumY'],
        binMetricFields=['meanP','observedFraction','signedGap','absoluteGap','weight','contribution'],
        calibrationFields=['calibrationGap','maxAbsoluteBinGap'], looScoreFields=['SSE','accuracy','brier'],
        looCountFields=['n','correct'], endpointFields=['accuracyMin','accuracyMax','brierMin','brierMax'],
        cohortOrder=['full','clean'], binLabels=['[0,0.5)','[0.5,1]'],
        inputPolicy='Exact own-data raw9 on a plain/null-prototype record: acquire all descriptors, inspect all descriptors, check all finite numbers, check domains in raw order, then ASCII prefix. No coercion, default merging, clipping, accessor execution or inactive-blend bypass. Only m is VALUE and normalizes either zero sign to integer0.',
        exposurePolicy='Exposure means original id<m in fictional preparation material. Exposed rows separately subtract labelOperand-baseP, multiply blend*delta, then add baseP+taint, even at blend0 or1. Unexposed rows copy the base word and omit all three branch results with a saved reason.',
        metricPolicy='FULL IDs0..5 and CLEAN IDs m..5 reuse the same captured rows. Fresh ascending-ID +0 SSE folds and integer counts precede accuracy=correct/n and one-probability binary Brier=SSE/n. Precision=TP/(TP+FP); recall=TP/(TP+FN). Omit every zero-denominator metric with its saved availability reason.',
        calibrationPolicy='Fixed class1 bins [0,0.5),[0.5,1], independent of tau. Fresh ascending-ID +0 sumP and sumY; separately divide each by bin count, subtract actual means, take abs, divide bin count by cohort count, multiply weight*absoluteGap, then fold occupied contributions in low/high order from +0. Empty-bin means and products do not exist.',
        deletionPolicy='For n>=2 omit each retained original ID ascending, freshly fold the other captured squares and correctness ascending, then divide by n-1. Never subtract an omitted square from a rounded total or alter forecasts. Strict endpoint improvements preserve the first omission ID on ties; endpoint words copy actual saved scores. These are descriptive deletion ranges, not confidence intervals.',
        zeroPolicy='All float inputs, label operands, arithmetic, partials, metrics, boundaries and copies are WORD including -0. IDs, labels, exposure/prediction/correct/bin/underflow flags and counts are VALUE. abs(-0)=+0. Exposed blend0 need not preserve a base -0; unexposed copies do. Display precision never changes comparisons or arithmetic.',
        underflowPolicy='A nonzero residual whose square rounds to zero retains its residual, absolute residual and flag. Occupied-bin weight and absolute gap whose product rounds to zero retain the gap and contribution-underflow flag. Preserve maxima and counts; rounded Brier0 or calibration0 does not certify exact identity or reliability.',
        provenance='Six self-authored arithmetic prompt/candidate/rubric items and hand-set class1 forecasts. No generated answer, model call, training, IID sample, real overlap detector or measured benchmark. Cleaning changes cohort membership, not a causal estimate of contamination.',
        limitsPolicy='No elementary native, clock, numerical derivative, training, fitting or random draw. Scores describe this curated table only. Calibration, accuracy, forecast error and population reliability are different questions. All runtime validation remains deferred under the FluxGeo hold.')


def _emit(trace, kind, identifier, inputs, outputs, **names):
    label, equation, explanation = _FRAME_PROSE[kind]
    trace.add(identifier, label.format(**names), equation, explanation, inputs, outputs)


def _public_tensor(identifier, shape, axes, values, provenance, integer=False):
    return dict(id=identifier, shape=list(shape), axes=list(axes), dtype='int32' if integer else 'float64',
                values=list(values), provenance=provenance, precision=0 if integer else 8)


def _fold_words(fold):
    return dict(n=fold['n'], correct=fold['correct'], TP=fold['TP'], FN=fold['FN'], FP=fold['FP'], TN=fold['TN'],
                SSE=fold['sse'], maxAbsoluteResidual=fold['savedMaximumAccumulator'], squareUnderflowCount=fold['squareUnderflow'])


def _partial_words(part):
    return dict(n=part['n'], correct=part['correct'], TP=part['TP'], FN=part['FN'], FP=part['FP'], TN=part['TN'],
                SSE=part['sse'], maxAbsoluteResidual=part['maxAbsoluteResidual'], squareUnderflowCount=part['squareUnderflow'])


def _project(evidence, prefix, trace, root=False):
    """Pure saved-evidence projection: no floating metric or fold is evaluated here."""
    state, rows = evidence['state'], evidence['rows']
    texts, tensors, summary = _texts(), [], {}
    if root:
        _emit(trace, 'setup', 'setup', dict(state), dict(state, itemCount=6, rawInputCount=9, binCount=2))
    _emit(trace, 'raw', prefix+'_raw', dict(state), dict(state))
    for row in rows:
        i = row['id']
        if row['exposed']:
            texts[f'row{i}ExposureAvailability'] = 'Defined: id<m; subtraction, multiplication and addition all executed.'
            _emit(trace, 'exposure', f'{prefix}_exposure_{i}', dict(id=i, labelOperand=row['labelOperand'], baseP=row['baseP'], blend=state['blend']),
                  {key: row[key] for key in ('delta','taint','effectiveP')}, id=i)
        else:
            texts[f'row{i}ExposureAvailability'] = 'Unavailable: id>=m; delta, taint and exposure addition did not execute. effectiveP copies baseP WORD.'
            _emit(trace, 'copy', f'{prefix}_copy_{i}', dict(id=i, baseP=row['baseP']), dict(effectiveP=row['effectiveP']), id=i)
        _emit(trace, 'row', f'{prefix}_row_{i}', dict(id=i, label=row['label'], labelOperand=row['labelOperand'], effectiveP=row['effectiveP'], tau=state['tau']),
              {key: row[key] for key in ('prediction','correct','residual','square','absoluteResidual','squareUnderflow','bin')}, id=i)
    tensors.extend([
        _public_tensor(prefix+'_Raw', [9], ['RawField'], state.values(), 'Captured raw9 in declared order; m is VALUE, all other cells WORD.'),
        _public_tensor(prefix+'_Labels', [6], ['Item'], LABELS, 'Fixed disclosed rubric labels in original ID order0..5.', True),
        _public_tensor(prefix+'_Rows', [6,7], ['Item','RowWordField'], [value for row in rows for value in (row['baseP'],row['labelOperand'],row['effectiveP'],state['tau'],row['residual'],row['square'],row['absoluteResidual'])], 'Actual saved baseP,labelOperand,effectiveP,tau,residual,square,absoluteResidual words per original item.'),
        _public_tensor(prefix+'_RowDecisions', [6,7], ['Item','RowDecisionField'], [row[key] for row in rows for key in texts['rowDecisionFields']], 'Actual id,label,exposed,prediction,correct,squareUnderflow,bin VALUE fields per original item.', True)])
    if state['m']:
        tensors.append(_public_tensor(prefix+'_Exposure', [state['m'],4], ['ExposedItem','ExposureField'], [row[key] for row in rows if row['exposed'] for key in texts['exposureFields']], 'Actually executed labelOperand,delta,taint,effectiveP words for exposed IDs0..m-1 only.'))
    texts['exposureTensorAvailability'] = 'Defined: exposed branch words exist for IDs0..m-1.' if state['m'] else 'Unavailable: m=0; no exposure branch or exposure tensor exists.'
    for name in ('full','clean'):
        cohort, stem, title = evidence[name], prefix+'_'+name, 'Full cohort' if name == 'full' else 'Clean cohort'
        fold, bins, loo = cohort['fold'], cohort['calibration'], cohort['loo']
        n, ids, metrics = fold['n'], fold['ids'], cohort['metrics']
        texts[name+'MemberIds'] = [str(i) for i in ids]
        texts[name+'MembershipAvailability'] = 'Defined: retained original IDs in ascending order.' if n else 'Unavailable: no clean items remain; member tensor is omitted.'
        _emit(trace, 'start', stem+'_start', dict(firstId=0 if name == 'full' else state['m'], sourceCount=6),
              dict(n=0,correct=0,TP=0,FN=0,FP=0,TN=0,SSE=fold['initialSSE'],maxAbsoluteResidual=fold['initialMaximumAccumulator'],squareUnderflowCount=0,
                   calibrationSum=bins['initialAggregate'],maxAbsoluteBinGap=bins['initialMaximum'],contributionUnderflowCount=0), title=title)
        for part in fold['partials']:
            row, old = rows[part['id']], part['previous']
            inputs = dict(id=row['id'],label=row['label'],prediction=row['prediction'],rowCorrect=row['correct'],square=row['square'],absoluteResidual=row['absoluteResidual'],squareUnderflow=row['squareUnderflow'])
            inputs.update({'previous'+key[0].upper()+key[1:]: value for key,value in _partial_words(old).items()})
            _emit(trace, 'fold', stem+'_fold_'+str(row['id']), inputs, _partial_words(part['next']), title=title, id=row['id'])
        predicted, actual = cohort['denominators']['precision'], cohort['denominators']['recall']
        for metric, good, bad in (
            ('accuracy','Defined: correct/n with n>0.','Unavailable: n=0; accuracy has no denominator.'),
            ('brier','Defined: SSE/n with n>0.','Unavailable: n=0; Brier has no denominator.'),
            ('precision','Defined: TP/(TP+FP) with predictedPositive>0.','Unavailable: TP+FP=0; there are no predicted positives.'),
            ('recall','Defined: TP/(TP+FN) with actualPositive>0.','Unavailable: TP+FN=0; there are no actual positives.')):
            texts[name+metric.title()+'Availability'] = good if metric in metrics else bad
        _emit(trace, 'metrics', stem+'_metrics', {key: value for key,value in _fold_words(fold).items() if key in ('n','correct','TP','FN','FP','TN','SSE')}, dict(predictedPositive=predicted,actualPositive=actual,**metrics), title=title)
        bin_tensors = []
        for item in bins['bins']:
            b, bn, bs = item['index'], item['n'], stem+'_bin'+str(item['index'])
            texts[f'{name}Bin{b}MemberIds'] = [str(i) for i in item['ids']]
            _emit(trace,'binStart',bs+'_start',dict(bin=b,lower=item['lower'],upper=item['upper'],upperInclusive=item['upperInclusive']), dict(n=0,sumP=item['initialP'],sumY=item['initialY']),title=title,bin=b)
            for part in item['partials']:
                _emit(trace,'binFold',bs+'_fold_'+str(part['id']),dict(id=part['id'],previousN=part['previousN'],previousSumP=part['previousP'],effectiveP=part['p'],previousSumY=part['previousY'],labelOperand=part['y']),dict(n=part['n'],sumP=part['sumP'],sumY=part['sumY']),title=title,bin=b,id=part['id'])
            bin_tensors.extend([
                _public_tensor(bs+'_Count',[1],['Count'],[bn],'Actual retained bin count, including a real empty-bin zero.',True),
                _public_tensor(bs+'_Sums',[2],['BinSumField'],[item['sumP'],item['sumY']],'Fresh ascending-ID +0 sumP,sumY; empty-bin sums retain their actual +0 initializers.')])
            inputs = dict(binN=bn,cohortN=n,sumP=item['sumP'],sumY=item['sumY'])
            if bn:
                inputs.update(previousAggregate=item['aggregatePrevious'],previousMaxAbsoluteBinGap=item['previousMaximum'],previousContributionUnderflowCount=item['previousUnderflowCount'])
                values = dict(meanP=item['meanP'],observedFraction=item['observedPositiveFraction'],signedGap=item['signedGap'],absoluteGap=item['absoluteGap'],weight=item['weight'],contribution=item['contribution'],contributionUnderflow=item['contributionUnderflow'],aggregate=item['aggregateNext'],maxAbsoluteBinGap=item['maximumNext'],contributionUnderflowCount=item['underflowCountNext'])
                _emit(trace,'binFinish',bs+'_finish',inputs,values,title=title,bin=b)
                bin_tensors.extend([
                    _public_tensor(bs+'_MemberIds',[bn],['BinItem'],item['ids'],'Retained original IDs in this occupied bin, ascending.',True),
                    _public_tensor(bs+'_Metrics',[6],['BinMetricField'],[values[key] for key in texts['binMetricFields']],'Actual meanP,observedFraction,signedGap,absoluteGap,weight,contribution words; no algebraic reassociation.')])
                texts[f'{name}Bin{b}Availability'] = 'Defined: binN>0; both means, signed/absolute gap, weight and contribution exist.'
            else:
                _emit(trace,'binEmpty',bs+'_finish',inputs,dict(n=bn,sumP=item['sumP'],sumY=item['sumY']),title=title,bin=b)
                texts[f'{name}Bin{b}Availability'] = 'Unavailable: binN=0; member tensor, means, observed fraction, signed/absolute gap, weight and contribution are omitted; no aggregate term executed.'
        calibration = dict(calibrationGap=bins['aggregate'],maxAbsoluteBinGap=bins['maxAbsoluteBinGap'],contributionUnderflowCount=bins['contributionUnderflow']) if n else dict(contributionUnderflowCount=bins['contributionUnderflow'])
        _emit(trace,'calibration',stem+'_calibration',dict(n=n,aggregate=bins['savedAggregate'],maxAbsoluteBinGap=bins['savedMaximum'],contributionUnderflowCount=bins['contributionUnderflow']),calibration,title=title)
        texts[name+'CalibrationAvailability'] = 'Defined: separately rounded occupied-bin weight/product/fold.' if n else 'Unavailable: n=0; no calibration score or maximum-gap metric exists.'
        endpoints, endpoint_ids, loo_tensors = {}, {}, []
        if n >= 2:
            for omission, selection in zip(loo['omissions'],loo['endpointSteps']):
                omitted, retained = omission['omitted'], omission['fold']
                for part in retained['partials']:
                    old, new = part['previous'], part['next']
                    _emit(trace,'looFold',f'{stem}_loo_{omitted}_fold_{part["id"]}',dict(omittedId=omitted,id=part['id'],previousN=old['n'],previousCorrect=old['correct'],previousSSE=old['sse'],rowCorrect=part['correctOperand'],square=part['square']),dict(n=new['n'],correct=new['correct'],SSE=new['sse']),title=title,omitted=omitted,id=part['id'])
                _emit(trace,'looMetrics',f'{stem}_loo_{omitted}_metrics',dict(omittedId=omitted,n=retained['n'],correct=retained['correct'],SSE=retained['sse']),dict(accuracy=omission['accuracy'],brier=omission['brier']),title=title,omitted=omitted)
                endpoints, endpoint_ids = selection['next'], selection['nextIds']
                _emit(trace,'looSelect',f'{stem}_loo_{omitted}_select',dict(omittedId=omitted,accuracy=omission['accuracy'],brier=omission['brier'],**selection['previous'],**selection['previousIds']),dict(**endpoints,**endpoint_ids),title=title,omitted=omitted)
            loo_tensors = [
                _public_tensor(stem+'_OmissionIds',[n],['Omission'],[o['omitted'] for o in loo['omissions']],'All omitted original IDs in ascending order.',True),
                _public_tensor(stem+'_LooScores',[n,3],['Omission','LooScoreField'],[v for o in loo['omissions'] for v in (o['fold']['sse'],o['accuracy'],o['brier'])],'Actual fresh retained SSE,accuracy,brier words for each omission, in omission-ID order.'),
                _public_tensor(stem+'_LooCounts',[n,2],['Omission','LooCountField'],[v for o in loo['omissions'] for v in (o['fold']['n'],o['fold']['correct'])],'Actual retained n,correct integer folds for every omission.',True),
                _public_tensor(stem+'_Endpoints',[4],['Endpoint'],endpoints.values(),'Copied actual accuracyMin,accuracyMax,brierMin,brierMax words; descriptive deletion sensitivity only.'),
                _public_tensor(stem+'_EndpointIds',[4],['Endpoint'],endpoint_ids.values(),'First original omission ID attaining each accuracyMin,accuracyMax,brierMin,brierMax endpoint.',True)]
            texts[name+'LooAvailability'] = 'Defined: n>=2; fresh folds for every omission and strict first-ID endpoint selection.'
        else:
            _emit(trace,'looUnavailable',stem+'_looUnavailable',dict(n=n),dict(omissionCount=0),title=title)
            texts[name+'LooAvailability'] = 'Unavailable: n=0; no items exist to omit.' if n == 0 else 'Unavailable: n=1; deletion leaves no scoring items.'
        if n:
            tensors.append(_public_tensor(stem+'_MemberIds',[n],['CohortItem'],ids,'Retained original IDs in ascending order; full0..5 or clean m..5.',True))
        counts = dict(n=n,correct=fold['correct'],TP=fold['TP'],FN=fold['FN'],FP=fold['FP'],TN=fold['TN'],predictedPositive=predicted,actualPositive=actual,squareUnderflowCount=fold['squareUnderflow'],contributionUnderflowCount=bins['contributionUnderflow'])
        tensors.extend([
            _public_tensor(stem+'_Counts',[10],['CountField'],counts.values(),'Actual n,correct,TP,FN,FP,TN,predictedPositive,actualPositive,squareUnderflowCount,contributionUnderflowCount VALUE fields.',True),
            _public_tensor(stem+'_Statistics',[2],['StatisticField'],[fold['sse'],fold['savedMaximumAccumulator']],'Actual ordered SSE and maxAbsoluteResidual accumulator words; empty-cohort values are literal +0 initializers, not means.')])
        for key, value in metrics.items():
            tensors.append(_public_tensor(stem+'_'+key,[1],['Metric'],[value],f'Actual saved {key} division word; this tensor exists only with a positive denominator.'))
        tensors.extend(bin_tensors)
        if n:
            tensors.append(_public_tensor(stem+'_Calibration',[2],['CalibrationField'],[bins['aggregate'],bins['maxAbsoluteBinGap']],'Actual final occupied-bin contribution fold and maximum absolute gap words; no empty-cohort placeholder.'))
        tensors.extend(loo_tensors)
        ordered = dict(Count=n,Correct=fold['correct'],TP=fold['TP'],FN=fold['FN'],FP=fold['FP'],TN=fold['TN'],PredictedPositive=predicted,ActualPositive=actual,SSE=fold['sse'],MaxAbsoluteResidual=fold['savedMaximumAccumulator'],SquareUnderflowCount=fold['squareUnderflow'],ContributionUnderflowCount=bins['contributionUnderflow'])
        summary.update({name+key: value for key,value in ordered.items()})
        summary.update({name+key[0].upper()+key[1:]: value for key,value in metrics.items()})
        if n:
            summary[name+'CalibrationGap'], summary[name+'MaxAbsoluteBinGap'] = bins['aggregate'], bins['maxAbsoluteBinGap']
        summary.update({name+key[0].upper()+key[1:]: value for key,value in endpoints.items()})
        summary.update({name+key[0].upper()+key[1:]: value for key,value in endpoint_ids.items()})
    if not root:
        return dict(state=dict(state),summary=summary,tensors=tensors,texts=texts)
    primary = {key:summary[key] for key in ('fullAccuracy','fullBrier','cleanAccuracy','cleanBrier') if key in summary}
    primary.update({key:value for key,value in summary.items() if key not in primary})
    primary.update(frames=len(trace.steps)+1,tensorCount=len(tensors))
    _emit(trace,'finish','finish',dict(summary),dict(primary))
    texts.update(
        summaryFields=list(primary),
        graphStages=['Validated raw forecasts','Disclosed exposure blend or word copy','Saved row decisions and squared errors','Full cohort fresh scoring','Clean cohort fresh scoring','Fixed two-bin calibration','Fresh deletion sensitivity'],
        graphTensorIds=[record['id'] for record in tensors],
        tracePolicy='reliabilityTrace is exactly the unchanged decoderTrace alias. Each actual frame captures finite operands and outputs once, snapshots detached plain data and enforces unique nonempty IDs and the512 cap. Root aliases frameId_key copy every saved frame output in frame/key order; they never recompute a metric. No StepRecord.state or invented unexecuted arithmetic is added.',
        rolePolicy='All float arithmetic operands/results/partials/copies, probability/tau/blend raw cells, labelOperand and bin boundaries are WORD. Raw/state/setup m and all item/bin/omission IDs, rubric labels, flags, counts, endpoint IDs, frames and tensorCount are VALUE. All int32 tensor cells are VALUE; Raw m alone is VALUE inside a float64 tensor. Every other float64 cell is WORD. Aliases inherit their source role; exact literal metadata and key order are binding.',
        validationPolicy='SOURCE IMPLEMENTATION ONLY. Every import, test, oracle, canonical parity, syntax/type/build, browser, accessibility and offline check is UNRUN under the human FluxGeo hold. Owner source adoption is separate from runtime validation and acceptance. No V3, native witness, timing or reliability certification is claimed.')
    outputs = dict(primary)
    for step in trace.steps:
        for key,value in step['outputs'].items():
            alias = step['id']+'_'+key
            if alias in outputs:
                raise RuntimeError('IV65 output aliases must be unique.')
            outputs[alias] = value
    return dict(status='defined',outputs=outputs,steps=list(trace.steps),tensors=tensors,texts=texts)


class ModeledInputFault(Fault):
    """Exact declared producer boundary, separate from oracle/harness rejection."""
    def __init__(self, code, reason, stage):
        super().__init__(code, reason)
        self.stage = stage


def _producer_fault(error):
    if type(error) is InputFault:
        code, field, stage = error.code, error.field, error.stage
        if stage == 'plain-object' and code == 'INVALID_INPUT' and field == 'state':
            return ModeledInputFault(code, 'state must be a plain object.', stage)
        if stage == 'own-fields' and code == 'INVALID_INPUT' and field == 'state':
            return ModeledInputFault(code, 'state must have exactly p0, p1, p2, p3, p4, p5, tau, m, blend as own fields.', stage)
        if field in FIELDS:
            if stage == 'finite-number' and code == 'NONFINITE':
                return ModeledInputFault(code, 'state.'+field+' must be an actual finite number.', stage)
            if stage == 'numeric-domain' and code == 'INVALID_INPUT' and field != 'm':
                return ModeledInputFault(code, field+' must be between 0 and 1.', stage)
            if stage == 'integer-domain' and code == 'INVALID_INPUT' and field == 'm':
                return ModeledInputFault(code, 'm must be an integer from 0 to 6.', stage)
    if type(error) is ModeledInputFault:
        valid = ((error.stage == 'prefix' and error.code == 'INVALID_INPUT'
                  and error.args == ('prefix must start with an ASCII letter and contain only ASCII letters, digits or underscores.',))
                 or (error.stage == 'trace-id' and error.code == 'INVALID_INPUT'
                     and error.args == ('Trace IDs must be nonempty and unique.',))
                 or (error.stage == 'trace-limit' and error.code == 'UNSUPPORTED_SIZE'
                     and error.args == ('At most 512 operations are supported.',))
                 or (error.stage == 'trace-number' and error.code == 'NONFINITE'
                     and len(error.args) == 1 and type(error.args[0]) is str
                     and error.args[0].endswith(' must be an actual finite number.')
                     and ('.inputs.' in error.args[0] or '.outputs.' in error.args[0])))
        if valid:
            return error
    raise error  # SAME unknown/subtype/resource/oracle fault, before str or projection.


def _prefix(value):
    if (type(value) is not str or not value or value[0] not in 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz'
            or any(c not in 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_' for c in value)):
        raise ModeledInputFault('INVALID_INPUT', 'prefix must start with an ASCII letter and contain only ASCII letters, digits or underscores.', 'prefix')
    return value


def _trace_plain(value, ancestors):
    if value is None or type(value) in (str,bool):
        return value
    if type(value) in (int,float):
        if not -MAX_FINITE_INTEGER <= value <= MAX_FINITE_INTEGER:
            raise TypeError('Trace values must be finite, plain JSON data.')
        return float(_TRACE._trace_number(value,'trace metadata'))
    if type(value) not in (dict,list):
        raise TypeError('Copy typed arrays to plain arrays before tracing.')
    if any(value is previous for previous in ancestors):
        raise TypeError('Cyclic trace state is unsupported.')
    following = ancestors+(value,)
    if type(value) is list:
        return [_trace_plain(item,following) for item in value]
    return {key:_trace_plain(item,following) for key,item in _TRACE._entries(value)}


def _trace_add(trace, call):
    try:
        identifier = call['id']
        require(type(identifier) is str and identifier and identifier not in trace.ids,
                'Trace IDs must be nonempty and unique.','INVALID_INPUT')
        captured = []
        for side in ('inputs','outputs'):
            captured.append({key:float(_TRACE._trace_number(value,identifier+'.'+side+'.'+key))
                             for key,value in _TRACE._entries(call[side])})
        require(len(trace.steps) < 512,'At most 512 operations are supported.','UNSUPPORTED_SIZE')
        # Snapshot metadata only AFTER ID, all operands and size; no partial frame on failure.
        metadata = [_trace_plain(call[key],()) for key in ('label','equation','explanation')]
        trace.add(identifier,*metadata,*captured)
    except Fault as error:
        if type(error) is not Fault:
            raise
        reason = error.args[0] if len(error.args) == 1 else None
        if error.code == 'INVALID_INPUT' and reason == 'Trace IDs must be nonempty and unique.':
            raise ModeledInputFault(error.code, reason, 'trace-id') from error
        if error.code == 'UNSUPPORTED_SIZE' and reason == 'At most 512 operations are supported.':
            raise ModeledInputFault(error.code, reason, 'trace-limit') from error
        if (error.code == 'NONFINITE' and type(reason) is str
                and reason.endswith(' must be an actual finite number.')
                and ('.inputs.' in reason or '.outputs.' in reason)):
            raise ModeledInputFault(error.code, reason, 'trace-number') from error
        raise


def _helper_selector(state):
    if type(state) is not dict or type(state.get('helper')) is not str:
        return None
    name = state['helper']
    fields = {'DEFAULT_IV65': {'helper'}, 'reliabilityState': {'helper','value'},
              'evaluateReliability': {'helper','value','prefix'}, 'reliabilityTrace': {'helper','calls'}}
    return name if name in fields and set(state) == fields[name] else None


def expected_public(state):
    """Guard/model fault identity BEFORE any numerical capture or public projection."""
    _support()
    helper = _helper_selector(state)
    trace = _TRACE.PublicTrace()
    try:
        if helper == 'DEFAULT_IV65':
            return dict(DEFAULT_STATE), helper, None
        if helper == 'reliabilityTrace':
            calls = state['calls']
            require(type(calls) is list, 'reliabilityTrace calls must be an array.', 'INVALID_REQUEST')
            for call in calls:
                require(type(call) is dict and list(call) == ['id','label','equation','explanation','inputs','outputs'],
                        'Each trace call requires exactly ordered id,label,equation,explanation,inputs,outputs.', 'INVALID_REQUEST')
                _trace_add(trace, call)
            return trace.snapshot(), helper, None
        raw = raw_state(state['value'] if helper else state)
        if helper == 'reliabilityState':
            return raw, helper, None
        prefix = _prefix(state['prefix']) if helper == 'evaluateReliability' else 'reliability'
        evidence = independent_evaluation(raw)
        result = _project(evidence, prefix, trace, helper is None)
        return (dict(result=result, trace=trace.snapshot()) if helper else result), helper, None
    except BaseException as error:
        fault = _producer_fault(error)
        # Only the exact modeled producer gate above permits captured-fault projection.
        payload = dict(code=fault.code, reason=fault.args[0])
        if helper:
            captured = dict(error=payload)
            if helper in ('evaluateReliability','reliabilityTrace'):
                captured['trace'] = trace.snapshot()
            return captured, helper, fault.code
        return dict(status='unavailable', **payload), None, fault.code


def verify(state, record):
    expected, helper, fault = expected_public(state)
    # IV59 bounded finite integer-spelling WORD normalization; IV54 remains unchanged.
    _TRACE._trace_exact(record, expected)
    if helper:
        if fault:
            return dict(status='verified-expected-helper-fault',chapter='IV-65',scope='complete-captured-helper-fault',code=fault)
        return dict(status='verified-helper',chapter='IV-65',scope='complete-ordered-public-helper',helper=helper)
    if fault:
        return dict(status='verified-expected-fault',chapter='IV-65',scope='complete-unavailable-record',code=fault)
    return dict(status='verified',chapter='IV-65',scope='complete-ordered-public-record',
                frames=len(record['steps']),tensors=len(record['tensors']),outputs=len(record['outputs']),texts=len(record['texts']))


def check_public_guards():
    if not __debug__:
        raise RuntimeError('IV65 explicit checks require assertions; remove -O.')
    # No generated positive public record; later campaigns require actual supplied baselines.
    for state,name in (({'helper':'DEFAULT_IV65'},'DEFAULT_IV65'),
                       ({'value':{},'helper':'reliabilityState'},'reliabilityState'),
                       ({'prefix':'p','helper':'evaluateReliability','value':{}},'evaluateReliability'),
                       ({'calls':[],'helper':'reliabilityTrace'},'reliabilityTrace'),
                       ({'helper':'reliabilityTrace','calls':[],'extra':0},None),
                       (dict(DEFAULT_STATE,helper='DEFAULT_IV65'),None)):
        assert _helper_selector(state) == name
    for value,code,field,stage,reason in (
        ({},'INVALID_INPUT','state','own-fields','state must have exactly p0, p1, p2, p3, p4, p5, tau, m, blend as own fields.'),
        ([],'INVALID_INPUT','state','plain-object','state must be a plain object.'),
        (dict(DEFAULT_STATE,p0=2**53+1),'INVALID_INPUT','p0','numeric-domain','p0 must be between 0 and 1.'),
        (dict(DEFAULT_STATE,p0=2.0,blend=float('inf')),'NONFINITE','blend','finite-number','state.blend must be an actual finite number.'),
        (dict(DEFAULT_STATE,m=0.5),'INVALID_INPUT','m','integer-domain','m must be an integer from 0 to 6.')):
        try:
            raw_state(value)
        except InputFault as error:
            assert (error.code,error.field,error.stage) == (code,field,stage)
            modeled = _producer_fault(error)
            assert type(modeled) is ModeledInputFault and (modeled.code,modeled.args[0]) == (code,reason)
        else:
            raise AssertionError('IV65 raw fault stage disappeared.')
    class Subtype(InputFault):
        pass
    markers = (Fault('INVALID_WITNESS','oracle'),Fault('INVALID_REQUEST','harness'),Fault('NONFINITE','not a producer class'),
               InputFault('UNKNOWN','p0','finite-number'),Subtype('NONFINITE','p0','finite-number'),
               ModeledInputFault('UNKNOWN','unknown','trace-limit'),MemoryError('resource'),KeyboardInterrupt('interrupt'))
    for marker in markers:
        try:
            _producer_fault(marker)
        except BaseException as error:
            assert error is marker
        else:
            raise AssertionError('IV65 captured a nonproducer failure.')
    for code,reason,stage in (('INVALID_INPUT','Trace IDs must be nonempty and unique.','trace-id'),
                              ('UNSUPPORTED_SIZE','At most 512 operations are supported.','trace-limit'),
                              ('NONFINITE','kept.outputs.x must be an actual finite number.','trace-number')):
        marker = ModeledInputFault(code,reason,stage)
        assert _producer_fault(marker) is marker
    trace = _TRACE.PublicTrace()
    try:
        _trace_add(trace,dict(id='',label='invalid',equation='',explanation='',inputs={'x':float('inf')},outputs={}))
    except ModeledInputFault as error:
        assert error.stage == 'trace-id' and not trace.steps and not trace.outputs
    else:
        raise AssertionError('IV65 invalid ID did not precede numeric capture.')
    try:
        _trace_add(trace,dict(id='bad',label='invalid',equation='',explanation='',inputs={'x':float('inf')},outputs={}))
    except ModeledInputFault as error:
        assert error.stage == 'trace-number' and error.args == ('bad.inputs.x must be an actual finite number.',)
        assert not trace.steps and not trace.outputs
    else:
        raise AssertionError('IV65 nonfinite trace operand admitted.')
    for calls in (None,[{}],[dict(label='x',id='x',equation='',explanation='',inputs={},outputs={})]):
        try:
            expected_public(dict(helper='reliabilityTrace',calls=calls))
        except Fault as error:
            assert type(error) is Fault and error.code == 'INVALID_REQUEST'
        else:
            raise AssertionError('IV65 malformed trace request became producer-fault success.')
    # Empty initializer evidence exists privately, independently of any public record.
    empty = independent_evaluation(dict(DEFAULT_STATE,m=6))['clean']
    assert 'maxAbsoluteResidual' not in empty['fold'] and empty['fold']['maximumUnavailable']
    assert word(empty['fold']['savedMaximumAccumulator']) == '0000000000000000'
    assert word(empty['calibration']['savedMaximum']) == '0000000000000000'
    assert 'aggregate' not in empty['calibration'] and 'omissions' not in empty['loo']
