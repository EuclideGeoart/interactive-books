"""IV62 independent M3/Fraction-RN authority. SOURCE ONLY; every check UNRUN.

No IV62 producer or canonical source supplied this graph. Semantic IDs here
are private mathematical labels, never an assertion about public frame IDs.
Public binding follows the signed actual A adoption after independent FIRST.
"""
from pathlib import Path
import importlib.util
import sys


def _load_support():
    """Stage the exact two support identities; roll back only our own objects."""
    root = Path(__file__).resolve().parents[1]
    sources = (
        ('book_iv_oracle_p13_generalization_authority', root / 'p13' / 'generalization_authority.py'),
        ('book_iv_oracle_p15_decoder_authority', root / 'p15' / 'decoder_authority.py'),
    )
    created = []
    try:
        modules = []
        for name, path in sources:
            if name in sys.modules:
                module = sys.modules[name]
                location = getattr(module, '__file__', None)
                if not isinstance(location, (str, Path)) or Path(location).resolve() != path:
                    raise ImportError('IV62 support identity collision: '+name)
            else:
                spec = importlib.util.spec_from_file_location(name, path)
                if spec is None or spec.loader is None:
                    raise ImportError('IV62 support loader unavailable: '+name)
                module = importlib.util.module_from_spec(spec)
                if name in sys.modules:
                    raise ImportError('IV62 support identity appeared before staging: '+name)
                sys.modules[name] = module
                created.append((name, module))
                spec.loader.exec_module(module)
                if sys.modules.get(name) is not module:
                    raise ImportError('IV62 support identity replaced: '+name)
            modules.append(module)
        if modules[1]._GENERIC is not modules[0]:
            raise ImportError('IV62 support generic identity differs.')
        return modules[1]
    except BaseException:
        for name, module in reversed(created):
            if sys.modules.get(name) is module:
                del sys.modules[name]
        raise


_SUPPORT = _load_support()
Fault = _SUPPORT.Fault
require = _SUPPORT.require
word = _SUPPORT.word
rn = _SUPPORT.rn
bit_exact = _SUPPORT.bit_exact
FIELDS = ('topK', 'capacity', 'x00', 'x01', 'x10', 'x11', 'x20', 'x21',
          'r0', 'r1', 'r2', 'b0', 'b1', 'b2', 'e0', 'e1', 'e2')
DEFAULT_STATE = dict(zip(FIELDS, (2, 2, 1.0, 0.0, 0.0, 1.0, 1.0, 1.0,
                                1.0, 1.0, 1.0, 0.0, 0.0, 0.0, 1.0, 1.0, 1.0)))
ROUTER = ((1.0, 0.0, -1.0), (0.0, 1.0, -1.0))
W1 = (((1.0, 0.0, 1.0), (0.0, 1.0, -1.0)),
      ((1.0, 0.0, 1.0), (0.0, 1.0, -1.0)),
      ((1.0, -1.0, 1.0), (1.0, 1.0, 0.0)))
W2 = (((1.0, 0.0), (0.0, 1.0), (1.0, 1.0)),
      ((-1.0, 0.0), (0.0, 2.0), (0.5, -0.5)),
      ((0.5, 0.5), (1.0, -1.0), (0.0, 1.0)))


class InputFault(Fault):
    """Independent validation stages with adopted actual public reason literals."""
    def __init__(self, code, field, stage):
        if stage == 'plain-object':
            reason = 'state must be a plain object.'
        elif stage == 'own-fields':
            reason = 'state must have exactly '+', '.join(FIELDS)+' as own fields.'
        elif stage == 'finite-number':
            reason = 'state.'+field+' must be an actual finite number.'
        elif field == 'prefix':
            reason = 'prefix must start with an ASCII letter and contain only ASCII letters, digits or underscores.'
        elif field == 'topK':
            reason = 'topK must be an integer in {1,2}.'
        elif field == 'capacity':
            reason = 'capacity must be an integer between 0 and 3.'
        else:
            bound = 2 if field.startswith(('x', 'b')) else 1
            reason = f'{field} must be between {-bound} and {bound}.'
        super().__init__(code, reason)
        self.field, self.stage = field, stage


def raw_state(value):
    """JSON analogue only; JS prototypes/accessors need parent-owned tests."""
    if type(value) is not dict:
        raise InputFault('INVALID_INPUT', 'state', 'plain-object')
    if any(type(key) is not str for key in value) or set(value) != set(FIELDS):
        raise InputFault('INVALID_INPUT', 'state', 'own-fields')
    raw = {key: value[key] for key in FIELDS}
    for key in FIELDS:
        item = raw[key]
        if type(item) not in (int, float) or not -sys.float_info.max <= item <= sys.float_info.max:
            raise InputFault('NONFINITE', key, 'finite-number')
    for key in FIELDS:
        item = raw[key]
        low, high = ((1, 2) if key == 'topK' else (0, 3) if key == 'capacity'
                     else (-2, 2) if key.startswith(('x', 'b')) else (-1, 1))
        if not low <= item <= high:
            raise InputFault('INVALID_INPUT', key, 'numeric-domain')
        if key in FIELDS[:2] and int(item) != item:
            raise InputFault('INVALID_INPUT', key, 'integer-domain')
    return {key: int(raw[key]) if key in FIELDS[:2] else float(raw[key]) for key in FIELDS}


def prefix_argument(prefix):
    letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz'
    if (type(prefix) is not str or not prefix or prefix[0] not in letters
            or any(char not in letters+'0123456789_' for char in prefix)):
        raise InputFault('INVALID_INPUT', 'prefix', 'ASCII-identifier')
    return prefix


class MoeGraph(_SUPPORT.Graph):
    """Actual supplied native identities are separate from private graph labels."""
    def __init__(self, natives, bindings):
        require(type(natives) is list and len(natives) == 9,
                'Exactly nine actual native occurrences required.', 'NATIVE_BINDING')
        require(type(bindings) is list and len(bindings) == 9,
                'Exactly nine actual native bindings required.', 'NATIVE_BINDING')
        copied = []
        for binding in bindings:
            require(type(binding) in (tuple, list) and len(binding) == 2
                    and type(binding[0]) is str and bool(binding[0]) and binding[1] == 'exp',
                    'Each actual binding must identify an exp occurrence.', 'NATIVE_BINDING')
            copied.append((binding[0], binding[1]))
        require(len({name for name, kind in copied}) == 9, 'Repeated actual native ID.', 'NATIVE_BINDING')
        super().__init__(natives)
        self.bindings = copied

    def bind_arguments(self, arguments):
        """Bind ALL nine occurrence identities/WORD arguments before any budget."""
        require(len(arguments) == 9, 'Exactly nine saved native arguments required.', 'NATIVE_BINDING')
        for actual, (name, kind), argument in zip(self.natives, self.bindings, arguments):
            require(type(actual) is dict and list(actual) == ['id', 'kind', 'input', 'output'],
                    'Native occurrence requires ordered id/kind/input/output.', 'NATIVE_BINDING')
            require(type(actual['id']) is str and actual['id'] == name,
                    'Native occurrence identity differs.', 'NATIVE_BINDING')
            require(type(actual['kind']) is str and actual['kind'] == kind,
                    'Native occurrence kind differs.', 'NATIVE_BINDING')
            bit_exact(actual['input'], argument, name+'.input')

    def native(self, identifier, kind, argument):
        require(kind == 'exp' and self.cursor < 9 and self.cursor < len(self.natives),
                'Missing or unsupported MoE native occurrence.', 'NATIVE_BINDING')
        name, expected_kind = self.bindings[self.cursor]
        # Generic admission binds id/kind/WORD input before finite-positive/CAP4.
        output = _SUPPORT.admit_native(self.natives[self.cursor], name, expected_kind, argument)
        self.cursor += 1
        return self.save(identifier, kind, [_SUPPORT.scalar(argument)], output)


class _ReferenceGraph(_SUPPORT.Graph):
    """Private check provider only; never generates a public mutation baseline."""
    def __init__(self):
        if not __debug__:
            raise RuntimeError('IV62 explicit checks require assertions; remove -O.')
        super().__init__([])

    def native(self, identifier, kind, argument):
        if not __debug__:
            raise RuntimeError('IV62 explicit checks require assertions; remove -O.')
        require(kind == 'exp', 'IV62 has no sqrt native.', 'NATIVE_BINDING')
        output = _SUPPORT.exp_reference(argument)['reference']
        self.natives.append(dict(id=identifier, kind=kind, input=argument, output=output))
        self.cursor += 1
        return self.save(identifier, kind, [argument], output)


def _router(graph, state, prefix):
    logits, cells = [], []
    for t in range(3):
        row, details = [], []
        for e in range(3):
            stem = prefix+f'.router.t{t}.e{e}'
            p0 = graph.op(stem+'.p0', '*', state[f'x{t}0'], ROUTER[0][e])
            p1 = graph.op(stem+'.p1', '*', state[f'x{t}1'], ROUTER[1][e])
            total = graph.op(stem+'.sum', '+', p0, p1)
            scaled = graph.op(stem+'.scale', '*', total, state[f'r{e}'])
            score = graph.op(stem+'.bias', '+', scaled, state[f'b{e}'])
            row.append(score)
            details.append(dict(products=[p0, p1], total=total, scaled=scaled, score=score))
        logits.append(row); cells.append(details)
    return logits, cells


def _gates(graph, logits, top_k, prefix):
    headers = []
    for t in range(3):
        stem = prefix+f'.softmax.t{t}'
        maximum = logits[t][0]
        for e in (1, 2):
            maximum = graph.maximum(stem+f'.max{e}', maximum, logits[t][e])
        shifts = []
        for e in range(3):
            shift = graph.op(stem+f'.shift{e}', '-', logits[t][e], maximum)
            shifts.append(shift)
        headers.append((maximum, shifts))
    if isinstance(graph, MoeGraph):
        graph.bind_arguments([shift for maximum, shifts in headers for shift in shifts])
    rows = []
    for t, (maximum, shifts) in enumerate(headers):
        stem = prefix+f'.softmax.t{t}'
        terms = [graph.native(stem+f'.exp{e}', 'exp', shifts[e]) for e in range(3)]
        denominator = graph.sum(stem+'.denominator', terms)
        require(denominator['total'] > 0, 'Full denominator must be positive.')
        probabilities = [graph.op(stem+f'.p{e}', '/', terms[e], denominator['total']) for e in range(3)]
        # Compare computed logits directly; negation/sort keys are unnecessary.
        ranking = []
        for e in range(3):
            at = 0
            while at < len(ranking) and not logits[t][e] > logits[t][ranking[at]]:
                at += 1
            ranking.insert(at, e)
        selected = ranking[:top_k]
        selected_p = [probabilities[e] for e in selected]
        selected_sum = graph.sum(stem+'.selectedSum', selected_p)
        require(selected_sum['total'] > 0, 'Selected denominator must be positive.')
        gates = [graph.op(stem+f'.gate{r}', '/', p, selected_sum['total']) for r, p in enumerate(selected_p)]
        rows.append(dict(maximum=maximum, shifts=shifts, terms=terms, denominator=denominator,
                         probabilities=probabilities, ranking=ranking, selected=selected,
                         selectedP=selected_p, selectedSum=selected_sum, gates=gates))
    return rows


def _expert(graph, state, t, rank, e, slot, prefix):
    stem = prefix+f'.expert.t{t}.r{rank}.e{e}'
    hidden, hidden_cells = [], []
    for m in range(3):
        p0 = graph.op(stem+f'.h{m}.p0', '*', state[f'x{t}0'], W1[e][0][m])
        p1 = graph.op(stem+f'.h{m}.p1', '*', state[f'x{t}1'], W1[e][1][m])
        total = graph.op(stem+f'.h{m}.sum', '+', p0, p1)
        z = graph.op(stem+f'.h{m}.bias', '+', total, 0.0)
        h = graph.relu(stem+f'.h{m}.relu', z)
        hidden.append(h); hidden_cells.append(dict(products=[p0, p1], total=total, z=z, h=h))
    output, gained, output_cells = [], [], []
    for d in range(2):
        products, partials, total = [], [], 0.0
        for m in range(3):
            p = graph.op(stem+f'.d{d}.p{m}', '*', hidden[m], W2[e][m][d])
            total = graph.op(stem+f'.d{d}.add{m}', '+', total, p)
            products.append(p); partials.append(total)
        f = graph.op(stem+f'.d{d}.bias', '+', total, 0.0)
        output.append(f)
        output_cells.append(dict(products=products, partials=partials, output=f))
    for d in range(2):
        gained.append(graph.op(stem+f'.d{d}.gain', '*', output[d], state[f'e{e}']))
    return dict(token=t, rank=rank, expert=e, slot=slot, localToken=0, sourceOffset=2*t,
                input=[state[f'x{t}0'], state[f'x{t}1']], hiddenCells=hidden_cells,
                hidden=hidden, outputCells=output_cells, output=output, gained=gained)


def _evaluate(state, graph, prefix):
    logits, router = _router(graph, state, prefix)
    rows = _gates(graph, logits, state['topK'], prefix)
    counts, dispatch, experts, masses = [0, 0, 0], [], [], []
    for t, row in enumerate(rows):
        kept, lost = 0.0, 0.0
        for rank, e in enumerate(row['selected']):
            before = counts[e]
            accepted = before < state['capacity']
            slot = before if accepted else -1
            kept_before, lost_before = kept, lost
            if accepted:
                kept = graph.op(prefix+f'.dispatch.t{t}.r{rank}.kept', '+', kept, row['gates'][rank])
            else:
                lost = graph.op(prefix+f'.dispatch.t{t}.r{rank}.lost', '+', lost, row['gates'][rank])
            invocation = None
            if accepted:
                counts[e] += 1
                invocation = _expert(graph, state, t, rank, e, slot, prefix)
                experts.append(invocation)
            dispatch.append(dict(token=t, rank=rank, expert=e, before=before, admitted=accepted,
                                 slot=slot, after=counts[e], keptBefore=kept_before,
                                 lostBefore=lost_before, kept=kept, lost=lost, invocation=invocation))
        masses.append((kept, lost))
    output, token_rows = [], []
    for t, row in enumerate(rows):
        assignments = dispatch[t*state['topK']:(t+1)*state['topK']]
        kept, lost = [], []
        for rank, assignment in enumerate(assignments):
            (kept if assignment['admitted'] else lost).append(row['gates'][rank])
        # Copy dispatch's saved RN folds; projection must not recreate this work.
        kept_mass = dict(total=masses[t][0])
        lost_mass = dict(total=masses[t][1])
        values, contributions, partials = [], [], []
        for d in range(2):
            total, messages, folds = 0.0, [], []
            for rank, assignment in enumerate(assignments):
                stem = prefix+f'.combine.t{t}.d{d}.r{rank}'
                message = (graph.op(stem+'.message', '*', row['gates'][rank], assignment['invocation']['gained'][d])
                           if assignment['admitted'] else 0.0)
                total = graph.op(stem+'.add', '+', total, message)
                messages.append(message); folds.append(total)
            values.append(total); contributions.append(messages); partials.append(folds)
        output.extend(values)
        token_rows.append(dict(kept=kept_mass, lost=lost_mass, fullyLost=not kept,
                               partial=bool(kept) and bool(lost), contributions=contributions,
                               partials=partials, values=values))
    graph.finish()
    return dict(state=state, logits=logits, router=router, rows=rows, counts=counts,
                dispatch=dispatch, experts=experts, tokens=token_rows, output=output,
                natives=graph.natives, operations=graph.operations)


def independent_model(value, natives, bindings, prefix='moe'):
    """Private numeric evidence only; this function cannot verify public records."""
    state = raw_state(value)
    prefix_argument(prefix)
    return _evaluate(state, MoeGraph(natives, bindings), prefix)


def _at(value, path):
    if not __debug__:
        raise RuntimeError('IV62 explicit checks require assertions; remove -O.')
    for key in path:
        value = value[key]
    return value


def _replace(value, path, replacement):
    if not __debug__:
        raise RuntimeError('IV62 explicit checks require assertions; remove -O.')
    parent = _at(value, path[:-1])
    parent[path[-1]] = replacement


def _nodes(value, path=()):
    """Eager traversal: calling a check never returns a deferred generator."""
    if not __debug__:
        raise RuntimeError('IV62 explicit checks require assertions; remove -O.')
    result = [(path, value)]
    if type(value) is dict:
        for key, child in value.items():
            result.extend(_nodes(child, path+(key,)))
    elif type(value) is list:
        for index, child in enumerate(value):
            result.extend(_nodes(child, path+(index,)))
    return result


def _different_number(value):
    if not __debug__:
        raise RuntimeError('IV62 explicit checks require assertions; remove -O.')
    # Unlike +1, this changes even the largest finite binary64 or a tiny number.
    return 1.0 if value == 0 else 0.0


def check_public_mutation(state, record, mutate):
    """Supplied actual baseline FIRST; private reference graphs are forbidden."""
    if not __debug__:
        raise RuntimeError('IV62 explicit checks require assertions; remove -O.')
    verify(state, record)
    require(callable(mutate), 'Mutation callback must be callable.')
    from copy import deepcopy
    changed = deepcopy(record)
    mutate(changed)
    try:
        verify(state, changed)
    except Fault:
        return
    raise AssertionError('Changed public record was admitted.')


def check_whole_binding(state, record):
    """No baseline generation, traversal, deepcopy or callback before verify."""
    if not __debug__:
        raise RuntimeError('IV62 explicit checks require assertions; remove -O.')
    verify(state, record)
    roles = dict(public_roles(state, record))
    from copy import deepcopy
    word_zero, value_zero = None, None
    for path, value in _nodes(record):
        if type(value) is dict:
            for key in value:
                def remove(changed, path=path, key=key):
                    if not __debug__:
                        raise RuntimeError('IV62 explicit checks require assertions; remove -O.')
                    _at(changed, path).pop(key)
                check_public_mutation(state, record, remove)
            def extra(changed, path=path):
                if not __debug__:
                    raise RuntimeError('IV62 explicit checks require assertions; remove -O.')
                node = _at(changed, path)
                key = '__iv62_extra__'
                while key in node:
                    key += '_'
                node[key] = 0
            check_public_mutation(state, record, extra)
            if len(value) > 1:
                def reorder(changed, path=path):
                    if not __debug__:
                        raise RuntimeError('IV62 explicit checks require assertions; remove -O.')
                    node = _at(changed, path)
                    items = list(node.items())
                    node.clear(); node.update(reversed(items))
                check_public_mutation(state, record, reorder)
        elif type(value) is list:
            def resize(changed, path=path):
                if not __debug__:
                    raise RuntimeError('IV62 explicit checks require assertions; remove -O.')
                node = _at(changed, path)
                if node:
                    node.pop()
                else:
                    node.append(0)
            check_public_mutation(state, record, resize)
        elif type(value) in (int, float):
            require(path in roles and roles[path] in ('WORD', 'VALUE'), 'Missing adopted numeric role.')
            replacement = _different_number(value)
            assert replacement != value
            check_public_mutation(state, record, lambda changed, path=path, replacement=replacement: _replace(changed, path, replacement))
            if value == 0:
                if roles[path] == 'WORD' and word_zero is None:
                    word_zero = path
                if roles[path] == 'VALUE' and value_zero is None:
                    value_zero = path
        elif type(value) is bool:
            check_public_mutation(state, record, lambda changed, path=path, value=value: _replace(changed, path, not value))
        elif type(value) is str:
            check_public_mutation(state, record, lambda changed, path=path, value=value: _replace(changed, path, value+' changed'))
        elif value is None:
            check_public_mutation(state, record, lambda changed, path=path: _replace(changed, path, False))
    if word_zero is not None:
        flipped = 0.0 if _SUPPORT.negative(_at(record, word_zero)) else -0.0
        check_public_mutation(state, record, lambda changed: _replace(changed, word_zero, flipped))
    if value_zero is not None:
        changed = deepcopy(record)
        _replace(changed, value_zero, -0.0)
        verify(state, changed)


def _expect_fault(code, operation):
    if not __debug__:
        raise RuntimeError('IV62 explicit checks require assertions; remove -O.')
    try:
        operation()
    except Fault as error:
        assert error.code == code, (error.code, code)
        return error
    raise AssertionError('Expected '+code)


def _mechanism(value):
    """Private mechanism evidence, never a public record or mutation baseline."""
    if not __debug__:
        raise RuntimeError('IV62 explicit checks require assertions; remove -O.')
    return _evaluate(raw_state(value), _ReferenceGraph(), 'private')


def check_rounding():
    if not __debug__:
        raise RuntimeError('IV62 explicit checks require assertions; remove -O.')
    q = _SUPPORT.Q
    assert word(rn(q(1, 1 << 1075))) == '0000000000000000'
    assert word(rn(-q(1, 1 << 1075))) == '8000000000000000'
    assert word(rn(q(3, 1 << 1075))) == '0000000000000002'
    assert word(_SUPPORT.primitive('+', -0.0, -0.0)) == '8000000000000000'
    assert word(_SUPPORT.primitive('+', -0.0, 0.0)) == '0000000000000000'
    assert word(_SUPPORT.primitive('*', 0.0, -1.0)) == '8000000000000000'
    assert word(_SUPPORT.primitive('-', 1.0, 1.0)) == '0000000000000000'
    graph = _ReferenceGraph()
    assert word(graph.maximum('max', -0.0, 0.0)) == '0000000000000000'
    assert word(graph.relu('relu', -0.0)) == '0000000000000000'


def check_validation():
    if not __debug__:
        raise RuntimeError('IV62 explicit checks require assertions; remove -O.')
    _expect_fault('INVALID_INPUT', lambda: raw_state([]))
    _expect_fault('INVALID_INPUT', lambda: raw_state(dict(DEFAULT_STATE, extra=0)))
    error = _expect_fault('NONFINITE', lambda: raw_state(dict(DEFAULT_STATE, topK=0, e2=float('inf'))))
    assert error.field == 'e2' and error.stage == 'finite-number'
    error = _expect_fault('NONFINITE', lambda: raw_state(dict(DEFAULT_STATE, capacity=0, x00=False)))
    assert error.field == 'x00'
    error = _expect_fault('INVALID_INPUT', lambda: raw_state(dict(DEFAULT_STATE, capacity=0, e2=2)))
    assert error.field == 'e2'
    error = _expect_fault('NONFINITE', lambda: raw_state(dict(DEFAULT_STATE, x00=10**400)))
    assert error.field == 'x00'
    _expect_fault('INVALID_INPUT', lambda: raw_state(dict(DEFAULT_STATE, topK=1.5)))
    _expect_fault('INVALID_INPUT', lambda: prefix_argument('bad-prefix'))
    _expect_fault('INVALID_INPUT', lambda: prefix_argument('é'))
    state = raw_state(dict(DEFAULT_STATE, capacity=-0.0, x01=-0.0))
    assert type(state['capacity']) is int and state['capacity'] == 0
    assert word(state['x01']) == '8000000000000000'
    assert list(raw_state(dict(reversed(list(DEFAULT_STATE.items()))))) == list(FIELDS)


def check_experts():
    if not __debug__:
        raise RuntimeError('IV62 explicit checks require assertions; remove -O.')
    hidden = (([1.0, 0.0, 1.0], [0.0, 1.0, 0.0], [1.0, 1.0, 0.0]),
              ([1.0, 0.0, 1.0], [0.0, 1.0, 0.0], [1.0, 1.0, 0.0]),
              ([1.0, 0.0, 1.0], [1.0, 1.0, 0.0], [2.0, 0.0, 1.0]))
    outputs = (([2.0, 1.0], [0.0, 1.0], [1.0, 1.0]),
               ([-0.5, -0.5], [0.0, 2.0], [-1.0, 2.0]),
               ([0.5, 1.5], [1.5, -0.5], [1.0, 2.0]))
    for e in range(3):
        for t in range(3):
            evidence = _expert(_ReferenceGraph(), DEFAULT_STATE, t, 0, e, 0, 'counterfactual')
            bit_exact(evidence['hidden'], hidden[e][t])
            bit_exact(evidence['output'], outputs[e][t])
            bit_exact(evidence['gained'], outputs[e][t])
            assert all(len(cell['products']) == 3 and len(cell['partials']) == 3 for cell in evidence['outputCells'])
            assert evidence['localToken'] == 0 and evidence['sourceOffset'] == 2*t


def check_routing():
    if not __debug__:
        raise RuntimeError('IV62 explicit checks require assertions; remove -O.')
    for k in (1, 2):
        for capacity in (0, 1, 2, 3):
            result = _mechanism(dict(DEFAULT_STATE, topK=k, capacity=capacity))
            assert len(result['natives']) == 9
            assert all(item['kind'] == 'exp' for item in result['natives'])
            assert len(result['dispatch']) == 3*k
            assert sum(result['counts']) == len(result['experts'])
            assert all(count <= capacity for count in result['counts'])
            assert all(len(set(row['selected'])) == k for row in result['rows'])
            if capacity == 0:
                assert result['experts'] == [] and result['counts'] == [0, 0, 0]
                assert all(row['fullyLost'] for row in result['tokens'])
                assert all(word(value) == '0000000000000000' for value in result['output'])
            if k == 1:
                assert all(word(row['gates'][0]) == word(1.0) for row in result['rows'])
    default = _mechanism(DEFAULT_STATE)
    assert default['logits'] == [[1, 0, -1], [0, 1, -1], [1, 1, -2]]
    assert [row['selected'] for row in default['rows']] == [[0, 1], [1, 0], [0, 1]]
    assert [item['slot'] for item in default['dispatch']] == [0, 0, 1, 1, -1, -1]
    assert default['counts'] == [2, 2, 0] and len(default['experts']) == 4
    assert [row['fullyLost'] for row in default['tokens']] == [False, False, True]
    full = _mechanism(dict(DEFAULT_STATE, capacity=3))
    bit_exact(full['output'][4:], [0.0, 1.5])
    top_one = _mechanism(dict(DEFAULT_STATE, topK=1, capacity=1))
    bit_exact(top_one['output'], [2.0, 1.0, 0.0, 2.0, 0.0, 0.0])
    partial = _mechanism(dict(DEFAULT_STATE, r2=-1.0))
    assert [row['selected'] for row in partial['rows']] == [[0, 2], [1, 2], [2, 0]]
    assert partial['counts'] == [2, 1, 2]
    assert [item['slot'] for item in partial['dispatch']] == [0, 0, 0, 1, -1, 1]
    assert partial['tokens'][2]['partial'] and not partial['tokens'][2]['fullyLost']
    survivor = partial['rows'][2]['gates'][1]
    bit_exact(partial['output'][4:], [survivor, survivor])
    zero_gain = _mechanism(dict(DEFAULT_STATE, e0=0.0, e1=0.0, e2=0.0))
    assert len(zero_gain['experts']) == 4
    assert not zero_gain['tokens'][0]['fullyLost'] and zero_gain['output'][:2] == [0, 0]
    tie = _mechanism(dict(DEFAULT_STATE, r0=0.0, r1=0.0, r2=0.0, capacity=3))
    assert all(row['ranking'] == [0, 1, 2] for row in tie['rows'])
    assert all(row['gates'] == [0.5, 0.5] for row in tie['rows'])
    tiny = rn(_SUPPORT.Q(1, 1 << 1074))
    trap = _mechanism(dict(DEFAULT_STATE, topK=1, capacity=3, r0=0.0, r1=0.0,
                           r2=0.0, b1=tiny, b2=-1.0))
    for row in trap['rows']:
        assert row['ranking'][0] == 1
        bit_exact(row['probabilities'][0], row['probabilities'][1])


def check_native_admission():
    if not __debug__:
        raise RuntimeError('IV62 explicit checks require assertions; remove -O.')
    import struct
    bindings = [(f'actual{i}', 'exp') for i in range(9)]
    reference = _SUPPORT.exp_reference(-1.0)['reference']
    def neighbor(offset):
        if not __debug__:
            raise RuntimeError('IV62 explicit checks require assertions; remove -O.')
        bits = int(word(reference), 16)+offset
        return struct.unpack('>d', bits.to_bytes(8, 'big'))[0]
    def call(first):
        if not __debug__:
            raise RuntimeError('IV62 explicit checks require assertions; remove -O.')
        natives = [dict(id=name, kind=kind, input=-1.0, output=reference) for name, kind in bindings]
        natives[0] = first
        return MoeGraph(natives, bindings).native('private.exp', 'exp', -1.0)
    good = dict(id='actual0', kind='exp', input=-1.0, output=reference)
    assert call(dict(good, output=neighbor(4))) == neighbor(4)
    _expect_fault('NATIVE_OUTPUT', lambda: call(dict(good, output=neighbor(5))))
    _expect_fault('NATIVE_OUTPUT', lambda: call(dict(good, output=0.0)))
    _expect_fault('NATIVE_BINDING', lambda: call(dict(good, id='wrong', output=float('nan'))))
    _expect_fault('NATIVE_BINDING', lambda: call(dict(good, kind='sqrt', output=float('nan'))))
    _expect_fault('INVALID_WITNESS', lambda: call(dict(good, input=0.0, output=float('nan'))))
    zero_natives = [dict(id=name, kind=kind, input=-0.0, output=1.0) for name, kind in bindings]
    graph = MoeGraph(zero_natives, bindings)
    assert graph.native('private.zero', 'exp', -0.0) == 1.0
    _expect_fault('INVALID_WITNESS', lambda: MoeGraph(zero_natives, bindings).native('private.sign', 'exp', 0.0))
    zero_natives[0]['output'] = struct.unpack('>d', ((1 << 62)-(1 << 52)+1).to_bytes(8, 'big'))[0]
    _expect_fault('NATIVE_OUTPUT', lambda: MoeGraph(zero_natives, bindings).native('private.notone', 'exp', -0.0))
    _expect_fault('NATIVE_BINDING', lambda: MoeGraph([], bindings))


def check_loader_identity():
    if not __debug__:
        raise RuntimeError('IV62 explicit checks require assertions; remove -O.')
    names = ('book_iv_oracle_p13_generalization_authority', 'book_iv_oracle_p15_decoder_authority')
    missing = object()
    originals = {name: sys.modules.get(name, missing) for name in names}
    saved_spec = importlib.util.spec_from_file_location
    marker = RuntimeError('IV62 loader marker')
    replacement = object()
    mode = 'rollback'
    class Loader:
        def __init__(self, name):
            if not __debug__:
                raise RuntimeError('IV62 explicit checks require assertions; remove -O.')
            self.name = name
        def create_module(self, spec):
            if not __debug__:
                raise RuntimeError('IV62 explicit checks require assertions; remove -O.')
            if mode == 'prestage' and self.name == target and phase.startswith('create'):
                sys.modules[self.name] = incumbent
                if phase == 'create-raise':
                    raise marker
            return None
        def exec_module(self, module):
            if not __debug__:
                raise RuntimeError('IV62 explicit checks require assertions; remove -O.')
            if self.name == names[1]:
                if mode == 'replacement':
                    sys.modules[self.name] = replacement
                raise marker
    def staged_spec(name, path):
        if not __debug__:
            raise RuntimeError('IV62 explicit checks require assertions; remove -O.')
        spec = saved_spec(name, path)
        spec.loader = Loader(name)
        if mode == 'prestage' and name == target and phase.startswith('spec'):
            sys.modules[name] = incumbent
            if phase == 'spec-raise':
                raise marker
        return spec
    try:
        sys.modules[names[0]] = None
        try:
            _load_support()
        except ImportError:
            pass
        else:
            raise AssertionError('Unknown cached identity admitted.')
        assert sys.modules[names[0]] is None
        importlib.util.spec_from_file_location = staged_spec
        for mode in ('rollback', 'replacement', 'reused'):
            for name in names:
                sys.modules.pop(name, None)
            if mode == 'reused':
                sys.modules[names[0]] = _SUPPORT._GENERIC
            try:
                _load_support()
            except RuntimeError as error:
                assert error is marker
            else:
                raise AssertionError('Unknown loader exception swallowed.')
            if mode == 'reused':
                assert sys.modules[names[0]] is _SUPPORT._GENERIC
            else:
                assert names[0] not in sys.modules
            if mode == 'replacement':
                assert sys.modules[names[1]] is replacement
            else:
                assert names[1] not in sys.modules
        mode = 'prestage'
        for target in names:
            for incumbent in (None, replacement):
                for phase in ('spec', 'create', 'spec-raise', 'create-raise'):
                    for name in names:
                        sys.modules.pop(name, None)
                    try:
                        _load_support()
                    except ImportError as error:
                        assert not phase.endswith('-raise')
                        assert 'appeared before staging' in str(error)
                    except RuntimeError as error:
                        assert phase.endswith('-raise') and error is marker
                    else:
                        raise AssertionError('Prestage incumbent overwritten.')
                    assert target in sys.modules and sys.modules[target] is incumbent
                    assert all(name == target or name not in sys.modules for name in names)
    finally:
        importlib.util.spec_from_file_location = saved_spec
        for name, module in originals.items():
            if module is missing:
                sys.modules.pop(name, None)
            else:
                sys.modules[name] = module


def check_baseline_order():
    if not __debug__:
        raise RuntimeError('IV62 explicit checks require assertions; remove -O.')
    touched = []
    class NotCopied:
        def __deepcopy__(self, memo):
            if not __debug__:
                raise RuntimeError('IV62 explicit checks require assertions; remove -O.')
            touched.append('copy')
            raise AssertionError('Rejected baseline was copied.')
    record = dict(invalidProbe=NotCopied())
    for operation in (lambda: check_whole_binding(DEFAULT_STATE, record),
                      lambda: check_public_mutation(DEFAULT_STATE, record, lambda changed: touched.append('callback'))):
        try:
            operation()
        except Fault:
            pass
        else:
            raise AssertionError('Invalid baseline was admitted.')
    assert touched == []


def self_check():
    """Explicit authored checks; actual full numeric baselines are owner-supplied."""
    if not __debug__:
        raise RuntimeError('IV62 explicit checks require assertions; remove -O.')
    check_rounding()
    check_validation()
    check_finite_precedence()
    check_numeric_roles()
    check_experts()
    check_routing()
    check_native_admission()
    check_loader_identity()
    check_baseline_order()
    check_adopted_protocol()


def check_finite_precedence():
    """Parent correction: huge Python ints fail finite stage before ALL domains."""
    if not __debug__:
        raise RuntimeError('IV62 explicit checks require assertions; remove -O.')
    for huge in (10**400, -(10**400)):
        for field in FIELDS:
            state = dict(DEFAULT_STATE, topK=0, capacity=0)
            state[field] = huge
            error = _expect_fault('NONFINITE', lambda state=state: raw_state(state))
            assert error.field == field and error.stage == 'finite-number'
    for edge in (sys.float_info.max, -sys.float_info.max):
        error = _expect_fault('INVALID_INPUT', lambda edge=edge: raw_state(dict(DEFAULT_STATE, x00=edge)))
        assert error.field == 'x00' and error.stage == 'numeric-domain'
    state = raw_state(dict(DEFAULT_STATE, topK=1.0, capacity=-0.0, x00=-0.0))
    assert state['topK'] == 1 and type(state['topK']) is int
    assert state['capacity'] == 0 and type(state['capacity']) is int
    assert word(state['x00']) == '8000000000000000'


def check_numeric_roles():
    if not __debug__:
        raise RuntimeError('IV62 explicit checks require assertions; remove -O.')
    values = (0.0, -0.0, 1.0, -1.0, sys.float_info.max, -sys.float_info.max,
              rn(_SUPPORT.Q(1, 1 << 1074)))
    for value in values:
        replacement = _different_number(value)
        assert replacement != value and -sys.float_info.max <= replacement <= sys.float_info.max
    bit_exact(-0.0, 0)  # Explicit VALUE role, separately from WORD sign mutation.
    bit_exact(1, 1.0)   # Integer spelling does not make a floating role VALUE.
    _expect_fault('INVALID_WITNESS', lambda: bit_exact(-0.0, 0.0))
    _expect_fault('INVALID_WITNESS', lambda: bit_exact(0, -0.0))


# Adopted metadata projection: only saved independent RN operands are copied.
HELPERS = {
    'DEFAULT_IV62': {'helper'},
    'moeState': {'helper', 'value'},
    'evaluateMoe': {'helper', 'value', 'prefix'},
    'moeTrace': {'helper', 'calls'},
}
SUMMARY_FIELDS = ('topK', 'capacity', 'tokens', 'experts', 'hiddenWidth',
                  'selectedAssignments', 'acceptedAssignments', 'droppedAssignments',
                  'fullyLostTokens', 'partiallyDroppedTokens', 'expCalls', 'sqrtCalls',
                  'nativeElementaryCalls', 'frames', 'tensorCount')


def _keys(value, names, path):
    require(type(value) is dict and list(value) == list(names), path+': ordered fields differ.')


def _selector(state):
    if type(state) is not dict or type(state.get('helper')) is not str:
        return None
    name = state['helper']
    return name if name in HELPERS and set(state) == HELPERS[name] else None


def _bindings(prefix):
    return [(prefix+f'_exp_{t}_{e}', 'exp') for t in range(3) for e in range(3)]


def _root_natives(record, prefix):
    _keys(record, ('status', 'outputs', 'steps', 'tensors', 'texts'), 'record')
    require(type(record['tensors']) is list and type(record['texts']) is dict,
            'Complete root tensors/texts required.', 'NATIVE_BINDING')
    texts = record['texts']
    names, kinds = texts.get('nativeIds'), texts.get('nativeKinds')
    require(type(names) is list and type(kinds) is list and len(names) == len(kinds) == 9,
            'Exactly nine native identities required.', 'NATIVE_BINDING')
    matches = [item for item in record['tensors'] if type(item) is dict and item.get('id') == prefix+'_NativeArguments']
    require(len(matches) == 1 and 'values' in matches[0],
            'Exactly one native argument table required.', 'NATIVE_BINDING')
    values = matches[0]['values']
    require(type(values) is list and len(values) == 18, 'Native table shape differs.', 'NATIVE_BINDING')
    return [dict(id=names[i], kind=kinds[i], input=values[2*i], output=values[2*i+1]) for i in range(9)]


def _helper_texts(prefix, evidence, natives):
    return dict(
        rawFields=list(FIELDS), routerFields=['product0', 'product1', 'sum', 'scaled', 'logit'],
        contextFields=['originalToken', 'rank', 'expert', 'slot', 'sourceOffset', 'localB', 'localT'],
        countFields=['selectedAssignments', 'acceptedAssignments', 'droppedAssignments', 'fullyLostTokens', 'partiallyDroppedTokens'],
        nativeIds=[item['id'] for item in natives], nativeKinds=['exp']*9,
        nativeFields=['input', 'output'],
        invocationPrefixes=[prefix+f"_t{v['token']}_r{v['rank']}_e{v['expert']}_s{v['slot']}" for v in evidence['experts']],
        inputPolicy='Exact raw17 own data fields on a plain/null-prototype object: all descriptors, then all finite actual numbers, then domains in raw order, then ASCII prefix. Validate unused values even at capacity zero; no coercion, clamp, default merge or getter call.',
        architecturePolicy='Isolated hand-set MoE branch B1,T3,D2,E3,M3. Router has two products, direct sum, per-expert gain, bias last. Full stable three-expert softmax precedes top-k. Each admitted assignment alone calls the unchanged lower p07 feedForward with B1,T1 and the complete M3 bank.',
        routingPolicy='Rank actual computed logits descending and exact ties by lowest expert ID. Fold selected full probabilities from +0 in rank order, then divide each by that completed sum before capacity. No sorting rounded probabilities or selected-only softmax substitution.',
        capacityPolicy='Reset expert loads each evaluation; visit token then rank. Admit if that expert load is below capacity, allocate its old count as slot and increment only on admission. No reroute, fallback, implicit residual or post-drop redistribution. Fully lost means no admitted assignment, not merely a zero vector.',
        invocationPolicy='Only accepted invocations have Context, Input, detached namespaced unchanged W1,b1,Z,Hidden,W2,b2,F tensors and PostGain. Prefix records original token/rank/expert/slot; unchanged FFN frames use local b=0,t=0. No unselected or dropped hidden/output tensor is fabricated.',
        combinePolicy='Complete every admitted M3 affine/ReLU/affine before multiplying expert post-output gain. For each original token and feature start +0 and fold selected ranks: admitted gate times saved postgain output, dropped literal +0 message, then addition. Keep and lost gate masses are separate +0 rank folds.',
        nativePolicy='Exactly nine actual stableSoftmax exp calls in token/expert order at every valid capacity, including zero; no sqrt/log. Returned max/terms/denominator/probabilities are actual helper values. Argument witnesses repeat identical immutable-operand subtractions; no physical interception and no native call during projection or serialization.',
        nativeAdmissionPolicy='Future independent admission binds each native ID/kind/WORD input before positive finite output and CAP4 distance from independent RN-even exp, argument [-256,0]; exp(0) must be exact +1. Actual router shifts lie in [-12,0]. This declared policy is not executed evidence or a libm WORD-parity claim.',
        zeroPolicy='Every floating operand, intermediate and copy retains binary64 WORD including -0. Only raw topK/capacity and explicit dimensions, IDs, indices, decisions, slots, loads and source counts use VALUE. Structural drop contributions and accumulator initializers are literal +0. ReLU uses unchanged Math.max(+0,z).',
        limitsPolicy='Untrained fixed toy; forward only. No attention, residual, load-balancing loss, gradients, training, sampling, model API, measured speed or quality claim. Capacity counts assignments, not features; discarded signed messages can remove cancellation. All runtime validation remains deferred.',
        provenance='Signed IV62 owner-selected meaningful M3/raw17 model, distinct from the independent preparation paper M2 candidate. Hand-set banks, no external dataset or model.',
    )


def _invocation_projection(invocation, state, prefix, trace):
    t, rank, e, slot = (invocation[key] for key in ('token', 'rank', 'expert', 'slot'))
    c = prefix+f'_t{t}_r{rank}_e{e}_s{slot}'
    x0, x1 = invocation['input']
    trace.add(c+'_context', f'Dispatch original token {t}, rank {rank} to expert {e}, slot {slot}',
              'localX[0,0,0]=X[sourceOffset]; localX[0,0,1]=X[sourceOffset+1]',
              'Original token/rank/expert/slot identify this invocation. The unchanged feedForward uses a separate local batch 0 and local token 0; its local t is never the original token index.',
              dict(originalToken=t, rank=rank, expert=e, slot=slot, sourceOffset=invocation['sourceOffset'], localB=0, localT=0, x0=x0, x1=x1),
              dict(localX0=x0, localX1=x1))
    for m, cell in enumerate(invocation['hiddenCells']):
        trace.add(c+f'_ffn_hidden_0_0_{m}', f'Hidden affine [0,0,{m}]',
                  'product0=x0*w0; product1=x1*w1; sum=product0+product1; preactivation=sum+bias',
                  'The same W1 and b1 apply separately to each token. Add bias after the two input products; no token sum occurs.',
                  dict(b=0, t=0, m=m, x0=x0, x1=x1, w0=W1[e][0][m], w1=W1[e][1][m], bias=0.0),
                  dict(product0=cell['products'][0], product1=cell['products'][1], sum=cell['total'], preactivation=cell['z']))
    for m, cell in enumerate(invocation['hiddenCells']):
        trace.add(c+f'_ffn_relu_0_0_{m}', f'ReLU [0,0,{m}]', 'activation=max(0,preactivation)',
                  'ReLU means rectified linear unit: keep a positive value and replace a nonpositive value with zero, including zero itself.',
                  dict(b=0, t=0, m=m, preactivation=cell['z']), dict(activation=cell['h']))
    h0, h1, h2 = invocation['hidden']
    for d, cell in enumerate(invocation['outputCells']):
        p0, p1, p2 = cell['products']; a0, a1, a2 = cell['partials']
        trace.add(c+f'_ffn_output_0_0_{d}', f'FFN output [0,0,{d}]',
                  'product_m=h_m*w_m; running starts at 0; running_m=previous+product_m; sum=running2; value=sum+bias',
                  'Multiply then immediately accumulate hidden features in ascending order 0,1,2. Add b2 last. Output may be signed; there is no softmax or residual inside the FFN.',
                  dict(b=0, t=0, d=d, h0=h0, w0=W2[e][0][d], h1=h1, w1=W2[e][1][d], h2=h2, w2=W2[e][2][d], bias=0.0),
                  dict(product0=p0, product1=p1, product2=p2, running0=a0, running1=a1, running2=a2, sum=a2, value=cell['output']))
    for d in range(2):
        trace.add(c+f'_gain_{d}', f'Post-output expert gain at original token {t}, rank {rank}, feature {d}', 'scaled=value*gain',
                  'Multiply the actual completed M3 expert output by its gain after all hidden/output products, ReLUs and biases. A zero gain still follows a full admitted expert invocation.',
                  dict(t=t, rank=rank, expert=e, slot=slot, d=d, value=invocation['output'][d], gain=state[f'e{e}']),
                  dict(scaled=invocation['gained'][d]))
    tensor = _SUPPORT._tensor
    return [
        tensor(c+'_Context', [7], ['ContextField'], [t, rank, e, slot, invocation['sourceOffset'], 0, 0], 'Original token,rank,expert,slot,sourceOffset,localB,localT in that order; local B/T indices are 0, not original token IDs.', 'int32'),
        tensor(c+'_Input', [1, 1, 2], ['B', 'T', 'D'], invocation['input'], 'Exact original token feature words copied to local B=1,T=1,D=2; context records the original token, rank, expert and admitted slot.'),
        tensor(c+'_ffn_W1', [2, 3], ['D', 'HiddenFeature'], [v for row in W1[e] for v in row], 'Shared input-to-hidden weights, f1{d}{m}; M=3 hidden features.'),
        tensor(c+'_ffn_b1', [3], ['HiddenFeature'], [0.0]*3, 'Shared hidden bias, added after the two products.'),
        tensor(c+'_ffn_Z', [1, 1, 3], ['B', 'T', 'HiddenFeature'], [cell['z'] for cell in invocation['hiddenCells']], 'Hidden preactivations X W1+b1; no batch or token mixing.'),
        tensor(c+'_ffn_Hidden', [1, 1, 3], ['B', 'T', 'HiddenFeature'], invocation['hidden'], 'ReLU(Z)=max(0,Z), before the second affine layer.'),
        tensor(c+'_ffn_W2', [3, 2], ['HiddenFeature', 'D'], [v for row in W2[e] for v in row], 'Shared hidden-to-output weights, f2{m}{d}.'),
        tensor(c+'_ffn_b2', [2], ['D'], [0.0]*2, 'Shared output bias, added after all three running sums.'),
        tensor(c+'_ffn_F', [1, 1, 2], ['B', 'T', 'D'], invocation['output'], 'ReLU(X W1+b1) W2+b2, independently per token with shared parameters.'),
        tensor(c+'_PostGain', [1, 1, 2], ['B', 'T', 'D'], invocation['gained'], 'Actual completed expert F words multiplied by the selected expert post-output gain; no gain moved into weights or before ReLU.'),
    ]


def _helper_projection(evidence, prefix, trace):
    state, rows = evidence['state'], evidence['rows']
    k = state['topK']
    for t, cells in enumerate(evidence['router']):
        for e, cell in enumerate(cells):
            trace.add(prefix+f'_router_{t}_{e}', f'Router at token {t}, expert {e}',
                      'product0=x0*w0; product1=x1*w1; sum=product0+product1; scaled=sum*gain; logit=scaled+bias',
                      'Compute both feature products, add them directly, multiply this expert router gain, then add its bias last. Zero coefficients and capacity zero do not skip work.',
                      dict(t=t, expert=e, x0=state[f'x{t}0'], x1=state[f'x{t}1'], w0=ROUTER[0][e], w1=ROUTER[1][e], gain=state[f'r{e}'], bias=state[f'b{e}']),
                      dict(product0=cell['products'][0], product1=cell['products'][1], sum=cell['total'], scaled=cell['scaled'], logit=cell['score']))
    for t, row in enumerate(rows):
        logits = evidence['logits'][t]
        inputs = dict(t=t, logit0=logits[0], logit1=logits[1], logit2=logits[2])
        shifts, terms, probabilities = row['shifts'], row['terms'], row['probabilities']
        trace.add(prefix+f'_softmax_{t}', f'Full three-expert stable softmax at token {t}',
                  'max=Math.max(logits); term_e=exp(logit_e-max); denominator=((+0+term0)+term1)+term2; probability_e=term_e/denominator',
                  'The unchanged stableSoftmax computes all three native exponentials before top-k or capacity. Saved shifts reconstruct its arguments from identical immutable operands; this is a functional witness, not physical interception.',
                  inputs, dict(max=row['maximum'], shifted0=shifts[0], term0=terms[0], shifted1=shifts[1], term1=terms[1], shifted2=shifts[2], term2=terms[2], denominator=row['denominator']['total'], probability0=probabilities[0], probability1=probabilities[1], probability2=probabilities[2]))
        trace.add(prefix+f'_rank_{t}', f'Rank actual computed logits at token {t}',
                  'descending computed logit; exact ties ascending expert ID',
                  'Compare saved finite logits directly with greater/less. Rounded probabilities and display decimals never choose an expert.',
                  inputs, dict(expert0=row['ranking'][0], expert1=row['ranking'][1], expert2=row['ranking'][2]))
        for rank, e in enumerate(row['selected']):
            previous = row['selectedSum']['initial'] if rank == 0 else row['selectedSum']['partials'][rank-1]
            trace.add(prefix+f'_selectedSum_{t}_{rank}', f'Selected-probability fold at token {t}, rank {rank}', 'sum=previous+probability',
                      'Start from literal +0 and add selected full-softmax probabilities in rank order before any admission decision.',
                      dict(t=t, rank=rank, expert=e, previous=previous, probability=row['selectedP'][rank]),
                      dict(sum=row['selectedSum']['partials'][rank]))
        for rank, e in enumerate(row['selected']):
            trace.add(prefix+f'_gate_{t}_{rank}', f'Pre-drop gate at token {t}, rank {rank}', 'gate=probability/selectedSum',
                      'Divide the saved selected probability by the completed selected-probability sum. Do not replace this operation with a selected-only softmax or renormalize after drops.',
                      dict(t=t, rank=rank, expert=e, probability=row['selectedP'][rank], selectedSum=row['selectedSum']['total']), dict(gate=row['gates'][rank]))
    invocation_tensors = []
    for assignment in evidence['dispatch']:
        t, rank, e = (assignment[key] for key in ('token', 'rank', 'expert'))
        trace.add(prefix+f'_dispatch_{t}_{rank}', f'Admission at token {t}, rank {rank}, expert {e}',
                  'admitted=countBefore<capacity; slot=admitted?countBefore:-1; increment only admitted expert; fold kept or lost gate separately',
                  'Visit tokens then ranks. Capacity counts assignments per expert; rejection does not increment load, reroute, add a residual or redistribute a gate.',
                  dict(t=t, rank=rank, expert=e, capacity=state['capacity'], countBefore=assignment['before'], gate=rows[t]['gates'][rank], keptBefore=assignment['keptBefore'], lostBefore=assignment['lostBefore']),
                  dict(admitted=int(assignment['admitted']), slot=assignment['slot'], countAfter=assignment['after'], keptMass=assignment['kept'], lostMass=assignment['lost']))
        if assignment['admitted']:
            invocation_tensors.extend(_invocation_projection(assignment['invocation'], state, prefix, trace))
    for t, token in enumerate(evidence['tokens']):
        for d in range(2):
            for rank in range(k):
                assignment = evidence['dispatch'][t*k+rank]
                e = assignment['expert']
                previous = 0.0 if rank == 0 else token['partials'][d][rank-1]
                inputs = dict(t=t, rank=rank, expert=e, d=d, admitted=int(assignment['admitted']))
                if assignment['admitted']:
                    label = f'Combine token {t}, feature {d}, rank {rank}'
                    equation = 'contribution=gate*expertOutput; value=previous+contribution'
                    explanation = 'Use the original pre-drop gate and the saved postgain output of this admitted invocation. Start each output coordinate at +0 and fold ranks in order.'
                    inputs.update(gate=rows[t]['gates'][rank], expertOutput=assignment['invocation']['gained'][d], previous=previous)
                else:
                    label = f'Dropped contribution at token {t}, feature {d}, rank {rank}'
                    equation = 'contribution=+0 (drop policy); value=previous+contribution'
                    explanation = 'This literal +0 is a dropped message policy, not a computed expert output. No MLP or multiplication by an unevaluated expert result occurs.'
                    inputs['previous'] = previous
                trace.add(prefix+f'_combine_{t}_{d}_{rank}', label, equation, explanation, inputs,
                          dict(contribution=token['contributions'][d][rank], value=token['partials'][d][rank]))
    natives = [dict(id=prefix+f'_exp_{t}_{e}', kind='exp', input=rows[t]['shifts'][e], output=rows[t]['terms'][e]) for t in range(3) for e in range(3)]
    accepted = [sum(int(a['admitted']) for a in evidence['dispatch'][t*k:(t+1)*k]) for t in range(3)]
    dropped = [k-value for value in accepted]
    lost_flags = [int(token['fullyLost']) for token in evidence['tokens']]
    partial_flags = [int(token['partial']) for token in evidence['tokens']]
    counts = [3*k, len(evidence['experts']), sum(dropped), sum(lost_flags), sum(partial_flags)]
    tensor = _SUPPORT._tensor
    tensors = [
        tensor(prefix+'_Raw', [17], ['RawField'], [state[key] for key in FIELDS], 'Captured raw17 in rawFields order; topK/capacity are VALUE, all other raw cells WORD including -0.'),
        tensor(prefix+'_X', [1, 3, 2], ['B', 'T', 'D'], [state[f'x{t}{d}'] for t in range(3) for d in range(2)], 'Six actual raw input feature words in original token order; no lookup or token reordering.'),
        tensor(prefix+'_RouterWeights', [2, 3], ['D', 'Expert'], [v for row in ROUTER for v in row], 'Fixed row-feature router matrix [[1,+0,-1],[+0,1,-1]]; gains are applied after both products and their direct sum.'),
        tensor(prefix+'_RouterGains', [3], ['Expert'], [state[f'r{e}'] for e in range(3)], 'Actual r0,r1,r2 postprojection gain words.'),
        tensor(prefix+'_RouterBiases', [3], ['Expert'], [state[f'b{e}'] for e in range(3)], 'Actual b0,b1,b2 words, added after router gain.'),
        tensor(prefix+'_ExpertGains', [3], ['Expert'], [state[f'e{e}'] for e in range(3)], 'Actual e0,e1,e2 post-output gain words, including unused experts.'),
        tensor(prefix+'_ExpertW1', [3, 2, 3], ['Expert', 'D', 'HiddenFeature'], [v for bank in W1 for row in bank for v in row], 'All three fixed meaningful M3 expert W1 banks in row-feature storage, including unselected experts.'),
        tensor(prefix+'_ExpertB1', [3, 3], ['Expert', 'HiddenFeature'], [0.0]*9, 'All three fixed hidden bias banks; every coordinate is literal +0 and is added last.'),
        tensor(prefix+'_ExpertW2', [3, 3, 2], ['Expert', 'HiddenFeature', 'D'], [v for bank in W2 for row in bank for v in row], 'All three fixed output banks; all three hidden products and ordered running sums remain real work.'),
        tensor(prefix+'_ExpertB2', [3, 2], ['Expert', 'D'], [0.0]*6, 'All three fixed output bias banks, literal +0 added after three products and running sums.'),
        tensor(prefix+'_RouterStages', [1, 3, 3, 5], ['B', 'T', 'Expert', 'RouterField'], [v for cells in evidence['router'] for cell in cells for v in cell['products']+[cell['total'], cell['scaled'], cell['score']]], 'Actual product0,product1,sum,scaled,logit in token/expert order.'),
        tensor(prefix+'_Logits', [1, 3, 3], ['B', 'T', 'Expert'], [v for row in evidence['logits'] for v in row], 'Actual computed finite router logits; these words alone determine expert ranking.'),
        tensor(prefix+'_Maxima', [3], ['T'], [row['maximum'] for row in rows], 'Actual Math.max-selected full-row maxima, including its +0 preference.'),
        tensor(prefix+'_Shifted', [1, 3, 3], ['B', 'T', 'Expert'], [v for row in rows for v in row['shifts']], 'Functional native-argument witnesses: the identical immutable logit-minus-max subtraction used by unchanged stableSoftmax, without another exp.'),
        tensor(prefix+'_Terms', [1, 3, 3], ['B', 'T', 'Expert'], [v for row in rows for v in row['terms']], 'All nine actual native exp outputs, including capacity zero.'),
        tensor(prefix+'_Denominators', [3], ['T'], [row['denominator']['total'] for row in rows], 'Actual stableSoftmax denominators from +0 then term0,term1,term2 in expert order.'),
        tensor(prefix+'_Probabilities', [1, 3, 3], ['B', 'T', 'Expert'], [v for row in rows for v in row['probabilities']], 'Full three-expert probabilities before top-k selection or capacity.'),
        tensor(prefix+'_Ranking', [3, 3], ['T', 'Rank'], [v for row in rows for v in row['ranking']], 'All expert IDs sorted by descending actual computed logits and exact lower-ID ties.', 'int32'),
        tensor(prefix+'_SelectedExperts', [3, k], ['T', 'Rank'], [v for row in rows for v in row['selected']], 'First topK distinct expert IDs from each full computed-logit ranking.', 'int32'),
        tensor(prefix+'_SelectedProbabilities', [3, k], ['T', 'Rank'], [v for row in rows for v in row['selectedP']], 'Unchanged selected full-softmax probability words in token/rank order.'),
        tensor(prefix+'_SelectedSums', [3], ['T'], [row['selectedSum']['total'] for row in rows], 'Completed +0 rank folds over selected full probabilities, before admission.'),
        tensor(prefix+'_Gates', [3, k], ['T', 'Rank'], [v for row in rows for v in row['gates']], 'Actual selected probability divided by selected sum before capacity; never renormalized after drops.'),
        tensor(prefix+'_Admitted', [3, k], ['T', 'Rank'], [int(a['admitted']) for a in evidence['dispatch']], '1 if this token/rank assignment was admitted, 0 if capacity dropped it; not an expert-output value.', 'int32'),
        tensor(prefix+'_Slots', [3, k], ['T', 'Rank'], [a['slot'] for a in evidence['dispatch']], 'Per-expert zero-based admitted slot; -1 means dropped and allocates no slot.', 'int32'),
    ]+invocation_tensors+[
        tensor(prefix+'_Loads', [3], ['Expert'], evidence['counts'], 'Final per-expert admitted assignment counts, reset for every evaluation.', 'int32'),
        tensor(prefix+'_TokenAccepted', [3], ['T'], accepted, 'Number of admitted assignments for each original token.', 'int32'),
        tensor(prefix+'_TokenDropped', [3], ['T'], dropped, 'Number of dropped selected assignments for each original token.', 'int32'),
        tensor(prefix+'_FullyLost', [3], ['T'], lost_flags, '1 exactly when no assignment was admitted for this token; zero output alone does not establish loss.', 'int32'),
        tensor(prefix+'_PartiallyDropped', [3], ['T'], partial_flags, '1 exactly when some but not all selected assignments were dropped.', 'int32'),
        tensor(prefix+'_KeptMass', [3], ['T'], [token['kept']['total'] for token in evidence['tokens']], 'Independent +0 rank fold of admitted pre-drop gates; not computed as one minus lost mass.'),
        tensor(prefix+'_LostMass', [3], ['T'], [token['lost']['total'] for token in evidence['tokens']], 'Independent +0 rank fold of dropped pre-drop gates; not a quality, norm or probability of failure.'),
        tensor(prefix+'_GatedContributions', [1, 3, k, 2], ['B', 'T', 'Rank', 'D'], [token['contributions'][d][rank] for token in evidence['tokens'] for rank in range(k) for d in range(2)], 'Admitted gate times saved postgain output; dropped cells are literal +0 policy messages, not computed expert outputs.'),
        tensor(prefix+'_Y', [1, 3, 2], ['B', 'T', 'D'], evidence['output'], 'Actual per-original-token branch output, +0 then rank-ordered admitted gated messages and explicit dropped-policy +0 additions. No residual or fallback.'),
        tensor(prefix+'_Counts', [5], ['CountField'], counts, 'Selected assignments,accepted assignments,dropped assignments,fully lost tokens,partially dropped tokens in that order.', 'int32'),
        tensor(prefix+'_NativeArguments', [9, 2], ['Native', 'NativeField'], [v for item in natives for v in (item['input'], item['output'])], 'Actual exp argument functional witnesses and actual exp outputs in token/expert occurrence order; no native call during serialization.'),
        tensor(prefix+'_NativeKinds', [9], ['Native'], [1]*9, 'Native kind code exp=1 for all nine occurrences; no sqrt occurs.', 'int32'),
    ]
    return dict(state=state, output=tensors[32+10*len(evidence['experts'])], natives=natives,
                tensors=tensors, texts=_helper_texts(prefix, evidence, natives))


def _root_projection(evaluation, trace):
    state, tensors = evaluation['state'], evaluation['tensors']
    counts = tensors[-3]['values']
    summary = dict(zip(SUMMARY_FIELDS, (state['topK'], state['capacity'], 3, 3, 3,
                       *counts, 9, 0, 9, len(trace.steps)+1, len(tensors))))
    trace.add('finish', 'Retain every original token and disclose routing losses',
              'output=moe_Y; counts=moe_Counts; no post-drop redistribution',
              'Copy the saved dispatch counts after all router, admitted expert and combine work. A fully lost token has no admitted assignment; a zero output can also be real expert cancellation. Source graph counts are not measured hardware performance.',
              {key: summary[key] for key in SUMMARY_FIELDS[:10]}, summary)
    texts = dict(evaluation['texts'])
    texts.update(
        graphStages=['Fixed router and full meaningful M3 expert banks', 'All nine router logits', 'Full stable three-expert probabilities', 'Computed-logit ranking and pre-drop selected gates', 'Token/rank first-come per-expert capacity', 'Only admitted actual M3 expert invocations', 'Expert post-output gains', 'Original-token feature/rank gated combine and explicit drop messages'],
        graphTensorIds=['moe_X', 'moe_RouterWeights', 'moe_Logits', 'moe_Probabilities', 'moe_Ranking', 'moe_SelectedExperts', 'moe_Gates', 'moe_Admitted', 'moe_Slots', 'moe_Loads', 'moe_KeptMass', 'moe_LostMass', 'moe_GatedContributions', 'moe_Y', 'moe_Counts'],
        tracePolicy='Exact unchanged decoderTrace factory alias: detached finite frame operands captured once; empty/duplicate IDs rejected before operands; 512-frame cap after operands. No frame precedes full raw/domain/prefix preflight. All numerical frames precede finish. Every frame output is copied to root outputs as frameId_key.',
        summaryPolicy='All fifteen primary summary fields use VALUE dimensions, choices or source counts. Dispatch counts copy moe_Counts; nine native exp and zero sqrt occur even at capacity zero. All other floating operands/results/copies use WORD including -0, except explicitly structural integers. Helper output is the same saved Y TensorRecord in its tensor list.',
        validationPolicy='SOURCE IMPLEMENTATION ONLY. Tests, independent authority, canonical parity, typecheck, build, browser, accessibility and offline checks are UNRUN under the human FluxGeo hold. Owner adoption and validation are pending; no runtime acceptance or freeze is claimed.',
    )
    outputs = dict(summary)
    for frame in trace.steps:
        for key, value in frame['outputs'].items():
            alias = frame['id']+'_'+key
            if alias in outputs:
                raise RuntimeError('IV62 output aliases must be unique.')
            outputs[alias] = value
    return dict(status='defined', outputs=outputs, steps=trace.steps, tensors=tensors, texts=texts)


def _captured(error, trace):
    record = dict(error=dict(code=error.code, reason=str(error)))
    if trace is not None:
        record['trace'] = trace.snapshot()
    return record


def _expected_public(state, record):
    helper = _selector(state)
    if helper == 'DEFAULT_IV62':
        return raw_state(DEFAULT_STATE), helper, None
    trace = _SUPPORT.PublicTrace()
    if helper == 'moeTrace':
        try:
            _SUPPORT._trace_calls(state['calls'], trace)
        except Fault as error:
            if error.code not in ('INVALID_INPUT', 'NONFINITE', 'UNSUPPORTED_SIZE'):
                raise
            return _captured(error, trace), helper, error.code
        return trace.snapshot(), helper, None
    value = state['value'] if helper is not None else state
    try:
        captured = raw_state(value)
        if helper == 'evaluateMoe':
            prefix_argument(state['prefix'])
    except InputFault as error:
        if helper is not None:
            return _captured(error, trace if helper == 'evaluateMoe' else None), helper, error.code
        return dict(status='unavailable', code=error.code, reason=str(error)), None, error.code
    if helper == 'moeState':
        return captured, helper, None
    prefix = state['prefix'] if helper == 'evaluateMoe' else 'moe'
    if helper == 'evaluateMoe':
        _keys(record, ('result', 'trace'), 'helper envelope')
        result = record['result']
        _keys(result, ('state', 'output', 'natives', 'tensors', 'texts'), 'helper result')
        natives = result['natives']
    else:
        natives = _root_natives(record, prefix)
    evidence = _evaluate(captured, MoeGraph(natives, _bindings(prefix)), prefix)
    evaluation = _helper_projection(evidence, prefix, trace)
    if helper == 'evaluateMoe':
        return dict(result=evaluation, trace=trace.snapshot()), helper, None
    return _root_projection(evaluation, trace), None, None


def _bound_public(state, record):
    expected, helper, fault = _expected_public(state, record)
    if helper == 'moeTrace':
        _SUPPORT._trace_exact(record, expected)
    else:
        bit_exact(record, expected)
    return expected, helper, fault


def verify(state, record):
    """Admit natives, then bind every ordered leaf before returning a report."""
    expected, helper, fault = _bound_public(state, record)
    if helper is not None:
        if fault is not None:
            return dict(status='verified-expected-helper-fault', chapter='IV-62', scope='complete-captured-helper-fault', code=fault)
        return dict(status='verified-helper', chapter='IV-62', scope='complete-ordered-public-helper', helper=helper)
    if fault is not None:
        return dict(status='verified-expected-fault', chapter='IV-62', scope='complete-unavailable-record', code=fault)
    return dict(status='verified', chapter='IV-62', scope='complete-ordered-public-record',
                frames=len(record['steps']), tensors=len(record['tensors']), outputs=len(record['outputs']), texts=len(record['texts']))


def _numeric_roles(value, path=()):
    """Roles come from adopted expected operands, never supplied integer types."""
    result = []
    if type(value) in (int, float):
        result.append((path, 'WORD' if type(value) is float else 'VALUE'))
    elif type(value) is dict:
        for key, child in value.items():
            result.extend(_numeric_roles(child, path+(key,)))
    elif type(value) is list:
        for index, child in enumerate(value):
            result.extend(_numeric_roles(child, path+(index,)))
    return result


def public_roles(state, record):
    """Ordinary query: complete verification precedes returning adopted roles."""
    expected, helper, fault = _bound_public(state, record)
    return _numeric_roles(expected)


def check_adopted_protocol():
    """Literal state/fault/trace cases; never manufacture a public numeric baseline."""
    if not __debug__:
        raise RuntimeError('IV62 explicit checks require assertions; remove -O.')
    reordered = dict(reversed(list(DEFAULT_STATE.items())))
    for name, selector in (
            ('DEFAULT_IV62', dict(helper='DEFAULT_IV62')),
            ('moeState', dict(helper='moeState', value=reordered))):
        report = verify(selector, dict(DEFAULT_STATE))
        assert report == dict(status='verified-helper', chapter='IV-62', scope='complete-ordered-public-helper', helper=name)
        assert list(report) == ['status', 'chapter', 'scope', 'helper']
    bad = dict(DEFAULT_STATE, topK=0, e2=float('inf'))
    fault = dict(code='NONFINITE', reason='state.e2 must be an actual finite number.')
    for name in ('moeState', 'evaluateMoe'):
        selector = dict(helper=name, value=bad)
        record = dict(error=fault)
        if name == 'evaluateMoe':
            selector['prefix'] = 'invalid-prefix'
            record['trace'] = dict(outputs={}, steps=[])
        report = verify(selector, record)
        assert report == dict(status='verified-expected-helper-fault', chapter='IV-62', scope='complete-captured-helper-fault', code='NONFINITE')
        assert list(report) == ['status', 'chapter', 'scope', 'code']
    prefix_fault = dict(error=dict(code='INVALID_INPUT', reason='prefix must start with an ASCII letter and contain only ASCII letters, digits or underscores.'), trace=dict(outputs={}, steps=[]))
    assert verify(dict(helper='evaluateMoe', value=DEFAULT_STATE, prefix='a-b'), prefix_fault)['code'] == 'INVALID_INPUT'
    missing = dict(status='unavailable', code='INVALID_INPUT', reason='state must have exactly '+', '.join(FIELDS)+' as own fields.')
    for value in ({}, dict(helper='moeState'), dict(DEFAULT_STATE, helper='moeState'), dict(helper='DEFAULT_IV62', extra=0)):
        assert verify(value, missing)['status'] == 'verified-expected-fault'
    _expect_fault('INVALID_WITNESS', lambda: verify(dict(helper='moeState', value=bad), dict(error=dict(fault), extra=0)))
    call = dict(id='a', label='label', equation='equation', explanation='explanation', inputs={'2': -0.0, '0': 1, 'x': 2}, outputs={'v': -0.0})
    frame = dict(id='a', label='label', equation='equation', explanation='explanation', inputs={'0': 1.0, '2': -0.0, 'x': 2.0}, outputs={'v': -0.0})
    trace_record = dict(outputs={'a_v': -0.0}, steps=[frame])
    selector = dict(helper='moeTrace', calls=[call])
    assert verify(selector, trace_record)['helper'] == 'moeTrace'
    roles = dict(public_roles(selector, trace_record))
    assert roles[('steps', 0, 'inputs', '0')] == 'WORD'
    assert roles[('outputs', 'a_v')] == 'WORD'
    changed = dict(outputs={'a_v': 0.0}, steps=[frame])
    _expect_fault('INVALID_WITNESS', lambda: verify(selector, changed))
    duplicate = dict(error=dict(code='INVALID_INPUT', reason='Trace IDs must be nonempty and unique.'), trace=trace_record)
    assert verify(dict(helper='moeTrace', calls=[call, dict(call, inputs=None)]), duplicate)['code'] == 'INVALID_INPUT'
    # Only the numeric __proto__ alias is omitted; the captured frame is complete.
    proto_call = dict(id='__proto', label='p', equation='e', explanation='x', inputs={}, outputs={'_': 1})
    proto_frame = dict(proto_call, outputs={'_': 1.0})
    assert verify(dict(helper='moeTrace', calls=[proto_call]), dict(outputs={}, steps=[proto_frame]))['helper'] == 'moeTrace'
    tiny = rn(_SUPPORT.Q(1, 1 << 1074))
    state = dict(DEFAULT_STATE, topK=1, capacity=0, r0=0.0, r1=0.0, r2=0.0, b1=tiny)
    two_steps = float.fromhex('0x1.0000000000002p+0')
    leaves = [dict(id=name, kind=kind, input=(-tiny if i % 3 != 1 else 0.0), output=(two_steps if i % 3 != 1 else 1.0)) for i, (name, kind) in enumerate(_bindings('trap'))]
    evidence = independent_model(state, leaves, _bindings('trap'), 'trap')
    assert len(evidence['natives']) == 9 and evidence['experts'] == []
    for row in evidence['rows']:
        assert row['denominator']['total'] == float.fromhex('0x1.8000000000002p+1')
        assert 3 < row['denominator']['total'] < 4
        assert row['probabilities'][0] > row['probabilities'][1]
        assert row['selected'] == [1]
    wrong = [dict(leaf) for leaf in leaves]
    wrong[0]['output'] = float('nan'); wrong[8]['id'] = 'wrong'
    _expect_fault('NATIVE_BINDING', lambda: independent_model(state, wrong, _bindings('trap'), 'trap'))
