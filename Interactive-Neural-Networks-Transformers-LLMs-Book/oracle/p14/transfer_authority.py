"""Independent IV55 mechanisms; SOURCE ONLY, every execution/check UNRUN.

FIRST math is in A_MATH_REVIEW.md, saved before new producer/canonical reads.
Project closure: this file, adjacent iv55_exact.py, READ-ONLY generic p13 source.
No old54 task function, canonical/NumPy, TS parser or producer answer is used.
Internal mechanism evidence is NOT the producer's public TextResult schema.
"""
from fractions import Fraction as Q
import importlib.util
import math
from pathlib import Path

_GENERIC_PATH = Path(__file__).resolve().parents[1] / 'p13' / 'generalization_authority.py'
_SPEC = importlib.util.spec_from_file_location('_iv55_generic_rn', _GENERIC_PATH)
_GENERIC = importlib.util.module_from_spec(_SPEC)
_SPEC.loader.exec_module(_GENERIC)  # Definition loading only; no implicit checks.
SignedGraph = _GENERIC.SignedGraph
primitive, rn = _GENERIC.primitive, _GENERIC.rn
binary64, bit_exact = _GENERIC.binary64, _GENERIC.bit_exact
word = _GENERIC.word
Fault, SemanticFault = _GENERIC.Fault, _GENERIC.SemanticFault
check_primitives = _GENERIC.check_primitives

FIELDS = ('preUpdates', 'updates', 'scope', 'eta')
DEFAULT_STATE = dict(preUpdates=2, updates=1, scope=0, eta=0.5)
H = Q(1, 4096)
MECHANISM_SCOPE = "Independent IV55 primitive evidence; public verdict requires complete binding."
PACKET_KEYS = ('cohort', 'stage', 'coordinate', 'h', 'weights', 'data', 'dataSteps',
               'plus', 'minus', 'difference', 'denominator', 'central', 'gradient')


def require(condition, reason, code='INVALID_WITNESS'):
    if not condition:
        raise Fault(code, reason)


def finite(value, field):
    if type(value) not in (int, float) or (type(value) is float and not math.isfinite(value)):
        raise SemanticFault('NONFINITE', field, 'finite-number')
    return value


def rational(value):
    return Q(*binary64(value).as_integer_ratio())


def raw_state(value):
    """JSON analogue only; JS descriptor/prototype guards remain parent test work."""
    if type(value) is not dict:
        raise SemanticFault('INVALID_INPUT', 'state', 'plain-object')
    if any(type(key) is not str for key in value) or set(value) != set(FIELDS):
        raise SemanticFault('INVALID_INPUT', 'state', 'own-fields')
    captured = {key: value[key] for key in FIELDS}
    for key in FIELDS:  # All finite checks BEFORE any domain/conversion.
        finite(captured[key], key)
    for key, high in (('preUpdates', 3), ('updates', 3), ('scope', 1)):
        number = captured[key]
        if not (0 <= number <= high and (type(number) is int or number.is_integer())):
            raise SemanticFault('INVALID_INPUT', key, 'integer-domain')
    if not 0 <= captured['eta'] <= 2:
        raise SemanticFault('INVALID_INPUT', 'eta', 'numeric-domain')
    return dict(preUpdates=int(captured['preUpdates']), updates=int(captured['updates']),
                scope=int(captured['scope']), eta=float(captured['eta']))


def vector(value, size, field):
    require(type(value) is list and len(value) == size, field+': dense list shape required.')
    for item in value:
        finite(item, field)
    return [binary64(item, field) for item in value]


def data_matrix(value):
    require(type(value) is list and len(value) == 8, 'data: eight rows required.')
    for row in value:
        require(type(row) is list and len(row) == 7, 'data: seven columns required.')
    for row in value:
        for item in row:
            finite(item, 'data')
    return [[binary64(item, 'data') for item in row] for row in value]


def mask_vector(value):
    captured = vector(value, 4, 'mask')
    require(all(item in (0, 1) for item in captured), 'mask: numeric 0/1 selectors required.')
    return [int(item) for item in captured]


def copied(graph, prefix, value):
    value = binary64(value)
    return graph.save(prefix, 'copy', [value], value)


def copied_vector(graph, prefix, values):
    return [copied(graph, prefix+f'.{index}', item) for index, item in enumerate(values)]


def transfer_data(graph):
    """Own eight rows: x, phi+, phi-, PRE0/1, ADAPT0/1; actual construction."""
    rows = []
    for index, x in enumerate((-1.0, -0.5, 0.5, 1.0, -0.75, -0.25, 0.25, 0.75)):
        prefix = f'data.{index}'
        negated = graph.save(prefix+'.negated', 'negate', [x], rn(-rational(x)))
        plus, minus = graph.relu(prefix+'.plus', x), graph.relu(prefix+'.minus', negated)
        pre0, pre1 = copied(graph, prefix+'.pre0', plus), copied(graph, prefix+'.pre1', minus)
        scaled_minus = graph.op(prefix+'.scaledMinus', '*', 0.5, minus)
        adapt0 = graph.op(prefix+'.adapt0', '+', plus, scaled_minus)
        scaled_plus = graph.op(prefix+'.scaledPlus', '*', -0.5, plus)
        adapt1 = graph.op(prefix+'.adapt1', '+', scaled_plus, minus)
        rows.append([x, plus, minus, pre0, pre1, adapt0, adapt1])
    return rows


def loss_pair(graph, prefix, prediction, targets):
    components = []
    for output in range(2):
        stem = prefix+f'.output{output}'
        error = graph.op(stem+'.error', '-', prediction[output], targets[output])
        square = graph.op(stem+'.square', '*', error, error)
        half = graph.op(stem+'.half', '/', square, 2.0)
        components.append(dict(prediction=prediction[output], target=targets[output],
                               error=error, square=square, divisor=2.0, half=half))
    total = graph.op(prefix+'.sampleLoss', '+', components[0]['half'], components[1]['half'])
    return dict(components=components, sampleLoss=total)


def loss_means(graph, prefix, samples):
    return dict(train=graph.mean(prefix+'.train', [sample['loss']['sampleLoss'] for sample in samples[:4]]),
                validation=graph.mean(prefix+'.validation', [sample['loss']['sampleLoss'] for sample in samples[4:]]))


def evaluate(weights_value, data_value, task, mask_value, graph, prefix):
    """Independent ordered matrix evaluation; ambient coherent finite data allowed."""
    weights, rows = vector(weights_value, 4, 'weights'), data_matrix(data_value)
    mask = mask_vector(mask_value)
    finite(task, 'task')
    require(task in (0, 1), 'task: PRE=0 or ADAPT=1 required.')
    target_start = 3 if task == 0 else 5
    samples, predictions = [], []
    for index, row in enumerate(rows):
        stem = prefix+f'.sample{index}'
        products = [graph.op(stem+f'.product{coordinate}', '*', weights[coordinate], row[1+coordinate % 2])
                    for coordinate in range(4)]
        prediction = [graph.op(stem+f'.prediction{output}', '+', products[2*output], products[2*output+1])
                      for output in range(2)]
        loss = loss_pair(graph, stem, prediction, row[target_start:target_start+2])
        predictions.extend(prediction)
        samples.append(dict(index=index, features=list(row[1:3]), products=products,
                            prediction=prediction, loss=loss))
    reductions = loss_means(graph, prefix, samples)
    contractions = []
    for coordinate in range(4):
        stem = prefix+f'.gradient{coordinate}'
        output, feature = divmod(coordinate, 2)
        products = [graph.op(stem+f'.product{index}', '*', samples[index]['loss']['components'][output]['error'],
                             rows[index][feature+1]) for index in range(4)]
        contractions.append(graph.mean(stem, products))
    mathematical = [item['mean'] for item in contractions]
    effective = [graph.save(prefix+f'.effective{coordinate}', 'select',
                            [mask[coordinate], mathematical[coordinate], 0.0],
                            mathematical[coordinate] if mask[coordinate] else 0.0)
                 for coordinate in range(4)]
    return dict(weights=list(weights), predictions=predictions, samples=samples,
                reductions=reductions, contractions=contractions,
                mathematicalGradient=mathematical, effectiveGradient=effective, mask=mask)


def sgd(weights_value, mathematical_value, effective_value, mask_value, eta_value, graph, prefix):
    """Every proposal uses OLD W; frozen commits copy OLD WORD, including -0."""
    weights = vector(weights_value, 4, 'weights')
    mathematical = vector(mathematical_value, 4, 'mathematicalGradient')
    effective = vector(effective_value, 4, 'effectiveGradient')
    mask = mask_vector(mask_value)
    eta = binary64(eta_value, "eta")
    require(0 <= eta <= 2, "eta must be between 0 and 2.", "INVALID_INPUT")
    bit_exact(effective, [mathematical[i] if mask[i] else 0.0 for i in range(4)], 'effectiveGradient')
    proposals, coordinates = [], []
    for coordinate in range(4):
        stem = prefix+f'.coordinate{coordinate}'
        delta = graph.op(stem+'.delta', '*', eta, effective[coordinate])
        proposed = graph.op(stem+'.proposed', '-', weights[coordinate], delta)
        proposals.append(proposed)
        coordinates.append(dict(coordinate=coordinate, enabled=mask[coordinate], old=weights[coordinate],
                                mathematical=mathematical[coordinate], effective=effective[coordinate],
                                eta=eta, delta=delta, proposed=proposed))
    committed = []
    for coordinate in range(4):
        value = proposals[coordinate] if mask[coordinate] else weights[coordinate]
        value = graph.save(prefix+f'.commit{coordinate}', 'select',
                           [mask[coordinate], proposals[coordinate], weights[coordinate]], value)
        coordinates[coordinate]['committed'] = value
        committed.append(value)
    return dict(weights=committed, coordinates=coordinates)


def memorize(data_value, prepared_predictions_value, graph, prefix):
    rows = data_matrix(data_value)
    prepared = vector(prepared_predictions_value, 16, 'preparedPredictions')
    dictionary = [[copied(graph, prefix+f'.key{index}', rows[index][0]),
                   *copied_vector(graph, prefix+f'.targets{index}', rows[index][5:7])]
                  for index in range(4)]
    keys = [row[0] for row in dictionary]
    samples, predictions, matches = [], [], []
    for index, row in enumerate(rows):
        stem = prefix+f'.sample{index}'
        comparisons = [graph.save(stem+f'.compare{key}', '==', [row[0], keys[key]],
                                  int(row[0] == keys[key])) for key in range(4)]
        match = next((key for key in range(4) if comparisons[key]), -1)
        graph.save(stem+'.match', 'first-match', list(comparisons), match)
        prepared_pair = prepared[2*index:2*index+2]
        inputs = dict(sample=index, match=match, preparedPair=list(prepared_pair))
        if match >= 0:
            source = dictionary[match][1:3]
            inputs['matchedTargets'] = list(source)
            source_indices = [3*match+1, 3*match+2]
        else:
            source = prepared_pair
            source_indices = [2*index, 2*index+1]
        selection = dict(inputs=inputs, outputs=dict(sourceKind=0 if match >= 0 else 1,
                         sourceSample=match if match >= 0 else index,
                         sourceIndices=source_indices, sourceValues=list(source)))
        prediction = copied_vector(graph, stem+'.prediction', source)
        loss = loss_pair(graph, stem, prediction, row[5:7])
        samples.append(dict(index=index, x=row[0], keys=list(keys), comparisons=comparisons,
                            match=match, selection=selection, prediction=prediction, loss=loss))
        predictions.extend(prediction)
        matches.append(match)
    return dict(matchDictionary=dictionary, predictions=predictions, matches=matches,
                samples=samples, reductions=loss_means(graph, prefix, samples))


def cohort(weights, rows, task, mask, updates, eta, graph, prefix):
    stages, transitions = [], []
    for stage in range(updates+1):
        evaluated = evaluate(weights, rows, task, mask, graph, prefix+f'.stage{stage}')
        stages.append(evaluated)
        if stage < updates:
            moved = sgd(weights, evaluated['mathematicalGradient'], evaluated['effectiveGradient'],
                        mask, eta, graph, prefix+f'.update{stage}')
            transitions.append(moved)
            weights = moved['weights']
    return dict(task=task, mask=list(mask), stages=stages, transitions=transitions)


def mechanism(value):
    """No checks run here; this independently computes internal primitive evidence."""
    state, graph = raw_state(value), SignedGraph()
    rows = transfer_data(graph)
    pre = cohort([0.0, 0.0, 0.0, 0.0], rows, 0, [1, 1, 1, 1],
                 state['preUpdates'], 0.5, graph, 'pre')
    prepared_weights = copied_vector(graph, 'preparedInitial', pre['stages'][-1]['weights'])
    adapt_mask = [1, 1, 1, 1] if state['scope'] == 0 else [1, 0, 0, 1]
    prepared = cohort(prepared_weights, rows, 1, adapt_mask, state['updates'], state['eta'], graph, 'prepared')
    fresh = cohort([0.0, 0.0, 0.0, 0.0], rows, 1, adapt_mask, state['updates'], state['eta'], graph, 'fresh')
    lookup = memorize(rows, pre['stages'][-1]['predictions'], graph, 'memorizer')
    return dict(scope=MECHANISM_SCOPE, state=state, data=rows, pre=pre, prepared=prepared,
                fresh=fresh, memorizer=lookup, operations=graph.operations)


def exact_quadratic(weights, task):
    """Exact-real fixed-data check, never a replacement for primitive evaluation."""
    require(type(task) is int and task in (0, 1), 'Exact task selector required.')
    target = (Q(1), Q(0), Q(0), Q(1)) if task == 0 else (Q(1), Q(1, 2), Q(-1, 2), Q(1))
    residuals = [rational(weight)-entry for weight, entry in zip(vector(weights, 4, 'weights'), target)]
    return Q(5, 32)*sum((item*item for item in residuals), Q(0)), [Q(5, 16)*item for item in residuals]


def scoped_state(value, cohort_index, stage, coordinate):
    """Predeclared V3 selection only; arbitrary eta/later ADAPT are excluded."""
    state = raw_state(value)
    require(rational(state['eta']) == Q(1, 2), 'Prior V3 requires eta=+0.5.', 'OUTSIDE_PRIOR_SCOPE')
    require(type(cohort_index) is int and cohort_index in (0, 1, 2), 'Cohort must be integer 0/1/2.')
    limit = state['preUpdates'] if cohort_index == 0 else min(1, state['updates'])
    require(type(stage) is int and 0 <= stage <= limit, 'Stage outside PRIOR V3.', 'OUTSIDE_PRIOR_SCOPE')
    require(type(coordinate) is int and 0 <= coordinate < 4, 'Coordinate must be integer 0..3.')
    require(cohort_index == 0 or state['scope'] == 0 or coordinate in (0, 3),
            'Disabled coordinate outside PRIOR V3.', 'OUTSIDE_PRIOR_SCOPE')
    evidence = mechanism(state)
    selected = evidence[('pre', 'prepared', 'fresh')[cohort_index]]
    return evidence, selected, selected['stages'][stage]


def prior_endpoint_evidence(value, cohort_index, stage, coordinate):
    """Independent internal evidence ONLY; NEVER producer packet/verification."""
    evidence, selected, saved = scoped_state(value, cohort_index, stage, coordinate)
    graph, endpoints = SignedGraph(), {}
    for name, kind in (('plus', '+'), ('minus', '-')):
        weights = copied_vector(graph, name+'.copy', saved['weights'])
        weights[coordinate] = graph.op(name+'.perturb', kind, weights[coordinate], rn(H))
        endpoints[name] = evaluate(weights, evidence['data'], selected['task'], selected['mask'], graph, name)
    difference = graph.op('central.difference', '-', endpoints['plus']['reductions']['train']['mean'],
                          endpoints['minus']['reductions']['train']['mean'])
    denominator = graph.op('central.denominator', '*', 2.0, rn(H))
    central = graph.op('central.divide', '/', difference, denominator)
    return dict(scope=MECHANISM_SCOPE, cohort=cohort_index, stage=stage, coordinate=coordinate, h=rn(H),
                weights=list(saved['weights']), data=[list(row) for row in evidence['data']],
                plus=endpoints['plus'], minus=endpoints['minus'], difference=difference,
                denominator=denominator, central=central,
                gradient=saved['mathematicalGradient'][coordinate], operations=graph.operations)


def check_raw_guards():
    """Own55 raw semantics, explicitly called only; no old54 raw checks."""
    assert __debug__, 'Assertions must be enabled.'
    for state, code, field in (
        (None, 'INVALID_INPUT', 'state'), ({}, 'INVALID_INPUT', 'state'),
        (dict(DEFAULT_STATE, extra=0), 'INVALID_INPUT', 'state'),
        (dict(DEFAULT_STATE, preUpdates=True), 'NONFINITE', 'preUpdates'),
        (dict(DEFAULT_STATE, eta=False), 'NONFINITE', 'eta'),
        (dict(DEFAULT_STATE, preUpdates=4, eta='bad'), 'NONFINITE', 'eta'),
        (dict(DEFAULT_STATE, preUpdates=-1, scope=float('nan')), 'NONFINITE', 'scope'),
        (dict(DEFAULT_STATE, preUpdates=10**1000), 'INVALID_INPUT', 'preUpdates'),
        (dict(DEFAULT_STATE, updates=0.5), 'INVALID_INPUT', 'updates'),
        (dict(DEFAULT_STATE, scope=2), 'INVALID_INPUT', 'scope'),
        (dict(DEFAULT_STATE, updates=0, eta=10**1000), 'INVALID_INPUT', 'eta'),
        (dict(DEFAULT_STATE, eta=-0.1), 'INVALID_INPUT', 'eta')):
        try:
            raw_state(state)
        except SemanticFault as error:
            assert (error.code, error.field) == (code, field)
        else:
            raise AssertionError('Invalid IV55 raw input accepted.')
    bit_exact(raw_state(dict(DEFAULT_STATE, eta=-0.0))['eta'], -0.0)
    assert raw_state(dict(preUpdates=3.0, updates=-0.0, scope=1.0, eta=2)) == dict(
        preUpdates=3, updates=0, scope=1, eta=2.0)


def check_mechanisms(fixture):
    """Own matrix/data/SGD/lookup and hand anchors; no generated fixture record."""
    assert __debug__, 'Assertions must be enabled.'
    def fraction_pair(pair):
        assert type(pair) is list and len(pair) == 2
        assert all(type(item) is int for item in pair) and pair[1] > 0
        return Q(*pair)
    def fractions(values):
        return [rational(item) for item in values]
    evidence = mechanism(DEFAULT_STATE)
    rows, pre = evidence['data'], evidence['pre']
    assert [row[0] for row in rows] == [-1.0, -0.5, 0.5, 1.0, -0.75, -0.25, 0.25, 0.75]
    for index, row in enumerate(rows):
        x = rational(row[0])
        assert fractions(row[1:5]) == [max(Q(0), x), max(Q(0), -x)]*2
        assert rational(row[5]) == rational(row[1])+Q(1, 2)*rational(row[2])
        assert rational(row[6]) == -Q(1, 2)*rational(row[1])+rational(row[2])
        if index < 4:
            assert fractions(row[5:7]) == [fraction_pair(item) for item in fixture['adaptTrainTargets'][index]]
    for first, gram_key in ((0, 'train'), (4, 'validation')):
        for feature in (1, 2):
            assert sum((rational(row[feature])**2 for row in rows[first:first+4]), Q(0))/4 == fraction_pair(fixture['gram'][gram_key])
        assert all(rational(row[1])*rational(row[2]) == 0 for row in rows[first:first+4])
    prepared = evidence['prepared']['stages']
    fresh = evidence['fresh']['stages']
    for index, saved in enumerate(pre['stages']):
        diagonal = fraction_pair(fixture['preDiagonal'][index])
        assert fractions(saved['weights']) == [diagonal, Q(0), Q(0), diagonal]
        assert rational(saved['reductions']['train']['mean']) == fraction_pair(fixture['preTrainLoss'][index])
    pre3 = mechanism(dict(DEFAULT_STATE, preUpdates=3))['pre']['stages'][-1]
    assert rational(pre3['weights'][0]) == fraction_pair(fixture['preDiagonal'][3])
    assert fractions(prepared[0]['mathematicalGradient']) == [fraction_pair(item) for item in fixture['preparedP2Gradient']]
    for saved, anchor in ((prepared[1], 'preparedP2FullFirstWeights'), (fresh[1], 'freshFullFirstWeights')):
        assert fractions(saved['weights']) == [fraction_pair(item) for item in fixture[anchor]]
    losses = fixture['losses']
    for saved, split, key in (
        (prepared[0], 'train', 'preparedP2StartTrain'),
        (prepared[0], 'validation', 'preparedP2StartValidation'),
        (prepared[1], 'train', 'preparedP2FullFirstTrain'),
        (prepared[1], 'validation', 'preparedP2FullFirstValidation'),
        (fresh[0], 'train', 'freshStartTrain'), (fresh[1], 'train', 'freshFullFirstTrain')):
        assert rational(saved['reductions'][split]['mean']) == fraction_pair(losses[key])
    diagonal = mechanism(dict(DEFAULT_STATE, scope=1))
    assert rational(diagonal['prepared']['stages'][1]['reductions']['train']['mean']) == fraction_pair(losses['preparedP2DiagonalFirstTrain'])
    assert rational(diagonal['fresh']['stages'][1]['reductions']['train']['mean']) == fraction_pair(losses['freshDiagonalFirstTrain'])
    difference = (rational(diagonal['prepared']['stages'][1]['reductions']['train']['mean'])
                  - rational(prepared[1]['reductions']['train']['mean']))
    assert difference == fraction_pair(losses['fullDiagonalFirstTrainDifference'])
    lookup = evidence['memorizer']
    check_lookup_sources(lookup)
    assert lookup['matches'] == fixture['memorizer']['matches']
    assert sum(len(item['comparisons']) for item in lookup['samples']) == fixture['memorizer']['comparisons']
    assert sum(item >= 0 for item in lookup['matches']) == fixture['memorizer']['matchCount']
    assert sum(item < 0 for item in lookup['matches']) == fixture['memorizer']['fallbackCount']
    assert sum(len(row) for row in lookup['matchDictionary']) == fixture['memorizer']['extraNumericSlots']
    for split, key in (('train', 'memorizerTrain'), ('validation', 'memorizerValidation')):
        assert rational(lookup['reductions'][split]['mean']) == fraction_pair(losses[key])
    bit_exact(lookup['reductions']['train']['mean'], 0.0)
    for index in range(4, 8):
        bit_exact(lookup['predictions'][2*index:2*index+2], pre['stages'][-1]['predictions'][2*index:2*index+2])
    # Duplicate-key ambient input still scans all keys and chooses first match.
    duplicate = [list(row) for row in rows]
    duplicate[1][0] = duplicate[0][0]
    duplicate[1][5:7] = [7.0, 8.0]
    duplicate_lookup = memorize(duplicate, pre['stages'][-1]['predictions'], SignedGraph(), 'duplicate')
    assert duplicate_lookup['matches'][:2] == [0, 0]
    assert duplicate_lookup['samples'][1]['comparisons'] == [1, 1, 0, 0]
    bit_exact(duplicate_lookup['predictions'][2:4], duplicate[0][5:7])
    # Nonzero AND negative-zero frozen OLD words, with nonzero mathematical G.
    old, gradient, mask = [0.25, -0.0, -0.75, 0.5], [1.0, 2.0, 3.0, 4.0], [1, 0, 0, 1]
    moved = sgd(old, gradient, [1.0, 0.0, 0.0, 4.0], mask, -0.0, SignedGraph(), 'frozen')
    bit_exact(moved['weights'][1], -0.0)
    bit_exact(moved['weights'][2], -0.75)
    bit_exact(moved['coordinates'][1]['effective'], 0.0)
    bit_exact(moved['coordinates'][1]['delta'], -0.0)
    bit_exact(moved['coordinates'][1]['proposed'], 0.0)
    assert moved['coordinates'][2]['mathematical'] == 3.0
    for eta in (0.0, -0.0):
        zero_step = mechanism(dict(DEFAULT_STATE, updates=3, eta=eta))
        for cohort_name in ('prepared', 'fresh'):
            saved = zero_step[cohort_name]
            assert len(saved['stages']) == 4 and len(saved['transitions']) == 3
            for item in saved['transitions']:
                for coordinate in item['coordinates']:
                    bit_exact(coordinate['eta'], eta)
    no_updates = mechanism(dict(DEFAULT_STATE, preUpdates=0, updates=0))
    for cohort_name in ('pre', 'prepared', 'fresh'):
        assert len(no_updates[cohort_name]['stages']) == 1
        assert no_updates[cohort_name]['transitions'] == []
    bit_exact(no_updates['prepared']['stages'][0]['weights'], [0.0, 0.0, 0.0, 0.0])
    bit_exact(no_updates['fresh']['stages'][0]['weights'], [0.0, 0.0, 0.0, 0.0])
    for saved in pre['stages']+prepared+fresh:
        bit_exact(saved['reductions']['train']['initial'], 0.0)
        bit_exact(saved['reductions']['validation']['initial'], 0.0)
        for contraction in saved['contractions']:
            bit_exact(contraction['initial'], 0.0)
    for value, key in ((0.0, 'positiveZero'), (-0.0, 'negativeZero'), (0.5, 'half'),
                       (rn(Q(5, 32)), 'fiveOver32'), (rn(Q(5, 64)), 'fiveOver64'),
                       (rn(Q(-5, 64)), 'minusFiveOver64')):
        assert word(value) == fixture["words"][key]


def check_prior_scope():
    """Future exhaustive scoped mechanism check; NOT actual producer V3 binding."""
    assert __debug__, 'Assertions must be enabled.'
    for pre_updates in range(4):
        for updates in range(4):
            for scope in (0, 1):
                raw = dict(preUpdates=pre_updates, updates=updates, scope=scope, eta=0.5)
                for cohort_index in (0, 1, 2):
                    limit = pre_updates if cohort_index == 0 else min(1, updates)
                    for stage in range(limit+1):
                        coordinates = range(4) if cohort_index == 0 or scope == 0 else (0, 3)
                        for coordinate in coordinates:
                            packet = prior_endpoint_evidence(raw, cohort_index, stage, coordinate)
                            task = 0 if cohort_index == 0 else 1
                            loss, gradient = exact_quadratic(packet['weights'], task)
                            assert abs(rational(packet['weights'][coordinate])) <= Q(517135, 1048576)
                            plus = packet['plus']['weights'][coordinate]
                            minus = packet['minus']['weights'][coordinate]
                            assert rational(plus)-rational(minus) == 2*H
                            assert rational(plus) == rational(packet['weights'][coordinate])+H
                            assert rational(minus) == rational(packet['weights'][coordinate])-H
                            for name in ('plus', 'minus'):
                                endpoint = packet[name]
                                exact_loss, exact_gradient = exact_quadratic(endpoint['weights'], task)
                                assert rational(endpoint['reductions']['train']['mean']) == exact_loss
                                assert rational(endpoint['reductions']['validation']['mean']) == exact_loss/2
                                assert [rational(item) for item in endpoint['mathematicalGradient']] == exact_gradient
                                for sample in endpoint['samples']:
                                    for component in sample['loss']['components']:
                                        assert rational(component['error']).denominator <= 2**22
                                        assert abs(rational(component['error'])) < 2
                                        assert rational(component['square']).numerator.bit_length() <= 46
                                assert rational(endpoint['reductions']['train']['mean']).numerator.bit_length() <= 49
                            assert rational(packet['difference']).numerator.bit_length() <= 50
                            assert rational(packet['denominator']) == 2*H
                            assert rational(packet['central']) == gradient[coordinate]
                            assert rational(packet['gradient']) == gradient[coordinate]
                            bit_exact(packet['central'], packet['gradient'])  # Separate WORD condition.
                            assert loss >= 0
    for raw, cohort_index, stage, coordinate in (
        (dict(DEFAULT_STATE, eta=0.25), 0, 0, 0),
        (dict(DEFAULT_STATE, updates=3), 1, 2, 0),
        (dict(DEFAULT_STATE, scope=1), 2, 1, 1),
        (dict(DEFAULT_STATE, updates=0), 2, 1, 0)):
        try:
            scoped_state(raw, cohort_index, stage, coordinate)
        except Fault as error:
            assert error.code == 'OUTSIDE_PRIOR_SCOPE'
        else:
            raise AssertionError('PRIOR V3 scope was widened.')


def check_lookup_sources(lookup):
    """Own physical-source checks from the early owner correction, all UNRUN."""
    assert __debug__, 'Assertions must be enabled.'
    assert len(lookup['matchDictionary']) == 4
    assert all(len(row) == 3 for row in lookup['matchDictionary'])
    flat_dictionary = [value for row in lookup['matchDictionary'] for value in row]
    for sample in lookup['samples']:
        index, match = sample['index'], sample['match']
        selection = sample['selection']
        inputs, outputs = selection['inputs'], selection['outputs']
        assert inputs['sample'] == index and inputs['match'] == match
        assert all(key not in inputs for key in ('sourceKind', 'sourceSample', 'sourceIndices', 'sourceValues'))
        assert outputs['sourceKind'] == (0 if match >= 0 else 1)
        assert outputs['sourceSample'] == (match if match >= 0 else index)
        if match >= 0:
            assert outputs['sourceIndices'] == [3*match+1, 3*match+2]
            bit_exact(inputs['matchedTargets'], lookup['matchDictionary'][match][1:3])
            bit_exact(outputs['sourceValues'], [flat_dictionary[position] for position in outputs['sourceIndices']])
        else:
            assert 'matchedTargets' not in inputs
            assert outputs['sourceIndices'] == [2*index, 2*index+1]
            bit_exact(outputs['sourceValues'], inputs['preparedPair'])
        bit_exact(sample['prediction'], outputs['sourceValues'])


# Adopted public literals; arithmetic below projects ONLY the independent ledger.
STEP_TEXT = {
    'setup': (
        'Set up a small transfer experiment with two output numbers',
        'W:[2,2]; phi:[2,1]; prediction=W phi:[2,1]; PRE eta=0.5; ADAPT eta=eta; scope0:4 enabled, scope1:2 enabled',
        'Pretraining first learns one numeric target rule. Fine-tuning then changes the desired outputs and updates either all readout entries or just the diagonal. A fresh run supplies a comparison with the same adaptation data and optimizer. These are fixed features with a learned readout, not language-model token probabilities.'),
    'data': (
        'Prepare the two fixed features and both target pairs',
        'negatedX=-x; phiPlus=max(0,x); phiMinus=max(0,negatedX); preTarget0=phiPlus; preTarget1=phiMinus; scaledMinus=0.5*phiMinus; adaptTarget0=phiPlus+scaledMinus; scaledPlus=-0.5*phiPlus; adaptTarget1=scaledPlus+phiMinus',
        'A feature is a number supplied to the readout. These ReLU features keep the positive and negative parts of the input separate. Pretraining asks for the features themselves; adaptation changes the desired two outputs. The first four authored inputs train the readout and the last four only evaluate it. Features and targets are prepared once.'),
    'forward': (
        'Read out two numbers from the same fixed feature column',
        'product00=w00*phiPlus; product01=w01*phiMinus; product10=w10*phiPlus; product11=w11*phiMinus; prediction0=product00+product01; prediction1=product10+product11',
        'W has two output rows and two feature columns. Multiplying W:[2,2] by phi:[2,1] gives a two-number column. All four products and both sums are performed, including zero products. Every sample in this evaluation uses these same four weights, with no bias or softmax.'),
    'loss': (
        'Measure the two output errors for one sample',
        'error0=prediction0-target0; error1=prediction1-target1; square0=error0*error0; square1=error1*error1; half0=square0/2; half1=square1/2; sampleLoss=half0+half1',
        'Each output is a scalar regression value, so its signed error is a difference of numbers. Squaring makes either error direction costly. Add the two half-losses to obtain one sample loss; the later average counts four samples, not eight output coordinates.'),
    'mean': (
        'Average four saved sample losses in their original order',
        'sum starts at +0; sum0=initialSum+loss0; sum1=sum0+loss1; sum2=sum1+loss2; sum3=sum2+loss3; mean=sum3/4',
        'Dataset zero is training; dataset one is held-out validation. Both means are computed independently from their saved sample losses. Validation never contributes a gradient. This ordered average does not divide each output error by eight.'),
    'gradient': (
        'Differentiate one readout coordinate using training errors',
        'contribution_j=error_j*feature_j; sum starts at +0 and adds contributions in training-row order; mathematical=sum3/4',
        'A gradient says how the training mean changes when one weight changes slightly. For this linear readout, a weight changes its output in proportion to its feature, giving error times feature. Average the four training contributions. Compute every coordinate even when adaptation will freeze it; final-stage gradients are observations, not extra updates.'),
    'mask': (
        'Choose which derivatives the optimizer may use',
        'effective_i=enabled_i==1?mathematical_i:+0',
        'The mathematical derivative describes the loss even for a frozen weight. The effective derivative is the optimizer input: retain that derivative for an enabled weight and select positive zero otherwise. This is a conditional choice, not multiplication by a mask.'),
    'coordinate': (
        'Propose one weight change from the same old state',
        'delta=eta*effective; proposed=old-delta; committed=enabled==1?proposed:old',
        'Subtracting a positive gradient lowers a weight; subtracting a negative one raises it. Every coordinate gets a real multiplication and subtraction, including frozen coordinates. A frozen weight keeps its exact old value and zero sign. All proposals use the unchanged old weights and saved gradients.'),
    'commit': (
        'Publish all four proposed coordinates together',
        'nextWeights=[committed0,committed1,committed2,committed3]',
        'This simultaneous publication completes one optimizer step. No coordinate update changes a gradient used for another coordinate. A later stage evaluates the resulting weights again; its final diagnostic gradient causes no additional step.'),
    'dictionary': (
        'Copy four training keys and their two desired outputs',
        'dictionary_j=[trainX_j,adaptTarget0_j,adaptTarget1_j], j=0..3',
        'This explicit lookup stores four keys and eight target values, twelve extra numeric slots. It is a constructed counterexample, not a neural network trained by gradient descent. Its fallback will reuse the already saved prepared predictions.'),
    'scan': (
        'Compare this input with every stored training key',
        'match starts at -1; for key0..3: equal=(x==keyX); match=(oldMatch==-1 and equal==1)?keyIndex:oldMatch',
        'Perform all four equality comparisons even after finding a match. Keep the first matching index; minus one means none. The fixed eight inputs have four training matches and four held-out misses. If a caller supplies duplicate coherent keys, the first match still wins.'),
    'select': (
        "Copy a matched target pair or this sample's saved prepared pair",
        'sourceKind=match==-1?1:0; sourceSample=match==-1?sample:match; sourceIndex0=match==-1?2*sample:3*match+1; sourceIndex1=sourceIndex0+1; source0=match==-1?prepared0:matchedDictionary0; source1=match==-1?prepared1:matchedDictionary1; prediction0=source0; prediction1=source1',
        'Source zero is the dictionary target pair at the first matching training index: in the stored [4,3] dictionary, flat positions 3*match+1 and 3*match+2 skip its x key. Source one is the saved prepared-network prediction at this same sample, at flat positions 2*sample and 2*sample+1 before adaptation. Copy both output values without another neural forward. A perfect lookup fit on training keys says nothing about the missing inputs.'),
    'initialZero': (
        'Start this cohort from positive-zero weights',
        'weights=[sourceWeight0,sourceWeight1,sourceWeight2,sourceWeight3]; enabled=mask',
        'All four source weights are positive zero. PRE will learn the feature-copy task; the fresh comparison learns ADAPT directly. Neither start uses hand-set pretrained weights.'),
    'initialPrepared': (
        'Copy the actual prepared readout into adaptation',
        'weights=[sourceWeight0,sourceWeight1,sourceWeight2,sourceWeight3]; enabled=mask',
        'These source weights are the genuinely evaluated final PRE weights. Copy every value exactly before any adaptation. The two target columns now change to ADAPT while inputs, fixed features and the squared-error loss form stay the same.'),
    'stats': (
        'Save this evaluated state and whether an update follows',
        'diagnosticOnly=(stage==requestedUpdates); hasNextUpdate=(stage<requestedUpdates); losses belong to this same saved W',
        'Stage zero is evaluated before any step. Each later point follows a real simultaneous update and a fresh eight-sample evaluation. At the final requested stage, retain all four gradients for inspection but perform no additional optimizer step. Only actual evaluated points appear in the trajectory.'),
    'finish': (
        'Compare the final adaptation results and the lookup counterexample',
        'report actual final losses and completed work; final diagnostics add no optimizer steps; dictionary comparisons add no neural forwards',
        'Prepared and fresh losses measure the same ADAPT rule after the same number of adaptation steps. The dictionary can obtain zero training error by copying labels while keeping unadapted predictions on held-out misses. Counts describe this small algorithm, not elapsed time, memory bytes or a general benefit of pretraining.'),
}

# Shape/axis/provenance roles come from the adopted physical tables, not dtype guesses.
TENSOR_TEXT = {
    'Weights': ([2, 2], ['Output', 'Feature'], 'Detached actual same-state W, row-major 00,01,10,11; arbitrary finite represented weights are permitted.'),
    'Predictions': ([8, 2], ['Sample', 'Output'], 'Actual two-output predictions from all four products and both sums per sample, with the same W for all eight rows.'),
    'Forward': ([8, 6], ['Sample', 'ForwardField'], 'Actual product00,product01,product10,product11,prediction0,prediction1; no zero-product shortcut.'),
    'Loss': ([8, 9], ['Sample', 'LossField'], 'Actual target0,target1,error0,error1,square0,square1,half0,half1,sampleLoss in sample order; each sample loss sums both output half-losses.'),
    'Reductions': ([2, 4, 3], ['Dataset', 'DatasetSample', 'ReductionField'], 'Actual saved loss, oldSum, sum for each ordered four-sample reduction, training then validation, each initialized at floating positive zero.'),
    'Means': ([2], ['Dataset'], 'Actual independent training and validation means; each divides its own ordered four-sample sum by floating four.'),
    'GradientRows': ([4, 4, 5], ['Coordinate', 'TrainSample', 'GradientRowField'], 'Actual error,feature,contribution,oldSum,sum in coordinate-major then training-row order; each contraction starts at floating positive zero.'),
    'MathematicalGradient': ([2, 2], ['Output', 'Feature'], 'All four actual derivatives of the current training objective; the final cohort stage is diagnostic only.'),
    'EffectiveGradient': ([2, 2], ['Output', 'Feature'], 'Actual conditional mathematical-gradient or floating-positive-zero selection, in row-major W order.'),
    'Mask': ([2, 2], ['Output', 'Feature'], 'Actual numeric zero-or-one selectors in row-major W order; integer values select effective gradients, never rescale features.'),
    'Update': ([4, 7], ['Coordinate', 'UpdateField'], 'Actual old,mathematical,effective,enabled,delta,proposed,committed; enabled is an integer VALUE in this mixed float table. Frozen commits copy the old word, including nonzero values and negative zero.'),
    'Dictionary': ([4, 3], ['TrainKey', 'DictionaryField'], 'Actual copied training x,adaptTarget0,adaptTarget1; four keys plus eight target values, twelve extra numeric slots.'),
    'Comparisons': ([8, 4, 5], ['Sample', 'TrainKey', 'ComparisonField'], 'Actual x,keyX,equal,oldMatch,match for all 32 comparisons; equal and both match columns are integer VALUE positions in this mixed float table.'),
    'Selections': ([8, 9], ['Sample', 'SelectionField'], 'Actual match,sourceKind,sourceSample,sourceIndex0,sourceIndex1,source0,source1,prediction0,prediction1; first five columns are integer VALUE positions. Source zero indexes target columns at 3*match+1 and 3*match+2 in the flat stored Dictionary:[4,3]; source one indexes 2*sample and 2*sample+1 in the flat saved prepared Predictions:[8,2].'),
    'SelectedPredictions': ([8, 2], ['Sample', 'Output'], 'Actual selected two-output values; no new neural forward, gradient or optimizer step.'),
    'Matches': ([8], ['Sample'], 'Actual first matching training-key index or minus one for every sample; fixed data gives four matches and four misses.'),
    'Data': ([8, 7], ['Sample', 'DataField'], 'Actual once-prepared authored inputs, features and both target pairs in texts.dataFields order; first four training, last four validation.'),
    'AdaptMask': ([2, 2], ['Output', 'Feature'], 'Actual scope-dependent ADAPT selectors in row-major W order; PRE always enables all four coordinates.'),
    'InitialWeights': ([2, 2], ['Output', 'Feature'], 'Actual cohort initialization: PRE/fresh copy authored positive zeros; prepared ADAPT copies the saved final-PRE weight words.'),
    'Stats': ([4], ['StageField'], 'Actual training mean,validation mean,diagnosticOnly,hasNextUpdate in texts.stageFields order; last two positions are integer VALUE selectors.'),
    'StageMetrics': (None, ['Stage', 'Dataset'], 'Only actual cohort stages zero through its requested update count; training then independently computed validation mean.'),
    'StageWeights': (None, ['Stage', 'Coordinate'], 'Only actual evaluated cohort weights in row-major 00,01,10,11 order; final weights have a real final evaluation.'),
}


def numbered(prefix, values):
    return {prefix+str(index): item for index, item in enumerate(values)}


def frame(family, identifier, inputs, outputs):
    label, equation, explanation = STEP_TEXT[family]
    return dict(id=identifier, label=label, equation=equation, explanation=explanation,
                inputs=inputs, outputs=outputs)


def public_tensor(family, identifier, values, shape=None):
    fixed_shape, axes, provenance = TENSOR_TEXT[family]
    integer = family in ('Mask', 'AdaptMask', 'Matches')
    return dict(id=identifier, shape=list(fixed_shape if shape is None else shape), axes=list(axes),
                dtype='int32' if integer else 'float64', values=list(values),
                provenance=provenance, precision=0 if integer else 8)


def public_data(rows, prefix):
    steps = []
    for index, row in enumerate(rows):
        x, plus, minus, pre0, pre1, adapt0, adapt1 = row
        inputs = dict(sample=index, training=int(index < 4), x=x, positiveZero=0.0,
                      positiveHalf=0.5, negativeHalf=-0.5)
        outputs = dict(negatedX=rn(-rational(x)), phiPlus=plus, phiMinus=minus,
                       preTarget0=pre0, preTarget1=pre1,
                       scaledMinus=primitive('*', 0.5, minus), adaptTarget0=adapt0,
                       scaledPlus=primitive('*', -0.5, plus), adaptTarget1=adapt1)
        steps.append(frame('data', f'{prefix}_{index}', inputs, outputs))
    return steps


def public_losses(evidence, task, prefix):
    steps, loss_rows, reduction_rows = [], [], []
    for sample in evidence['samples']:
        index, loss = sample['index'], sample['loss']
        first, second = loss['components']
        inputs = dict(sample=index, task=task, prediction0=first['prediction'],
                      prediction1=second['prediction'], target0=first['target'],
                      target1=second['target'], divisor=2.0)
        outputs = dict(error0=first['error'], error1=second['error'],
                       square0=first['square'], square1=second['square'],
                       half0=first['half'], half1=second['half'], sampleLoss=loss['sampleLoss'])
        steps.append(frame('loss', f'{prefix}_loss_{index}', inputs, outputs))
        loss_rows.extend([first['target'], second['target'], *outputs.values()])
    means = []
    for dataset, split in enumerate(('train', 'validation')):
        reduction = evidence['reductions'][split]
        inputs = dict(dataset=dataset, initialSum=0.0, divisor=4.0)
        inputs.update(numbered('loss', reduction['values']))
        outputs = numbered('sum', reduction['partials'])
        outputs['mean'] = reduction['mean']
        steps.append(frame('mean', f'{prefix}_mean_{dataset}', inputs, outputs))
        old = 0.0
        for loss, partial in zip(reduction['values'], reduction['partials']):
            reduction_rows.extend([loss, old, partial])
            old = partial
        means.append(reduction['mean'])
    tensors = [public_tensor('Loss', prefix+'_Loss', loss_rows),
               public_tensor('Reductions', prefix+'_Reductions', reduction_rows),
               public_tensor('Means', prefix+'_Means', means)]
    return steps, tensors


def public_evaluation(evidence, rows, task, prefix):
    weights = evidence['weights']
    steps, forward_rows = [], []
    for sample in evidence['samples']:
        index = sample['index']
        inputs = dict(sample=index, x=rows[index][0], phiPlus=rows[index][1], phiMinus=rows[index][2])
        inputs.update(zip(('w00', 'w01', 'w10', 'w11'), weights))
        outputs = dict(zip(('product00', 'product01', 'product10', 'product11', 'prediction0', 'prediction1'),
                           sample['products']+sample['prediction']))
        steps.append(frame('forward', f'{prefix}_forward_{index}', inputs, outputs))
        forward_rows.extend(outputs.values())
    loss_steps, loss_tensors = public_losses(evidence, task, prefix)
    steps.extend(loss_steps)
    gradient_rows = []
    for coordinate, contraction in enumerate(evidence['contractions']):
        output, feature = divmod(coordinate, 2)
        inputs = dict(coordinate=coordinate, output=output, feature=feature, initialSum=0.0, divisor=4.0)
        outputs, old = {}, 0.0
        for sample, (contribution, partial) in enumerate(zip(contraction['values'], contraction['partials'])):
            error = evidence['samples'][sample]['loss']['components'][output]['error']
            feature_value = rows[sample][feature+1]
            inputs.update({f'error{sample}': error, f'feature{sample}': feature_value})
            outputs.update({f'contribution{sample}': contribution, f'sum{sample}': partial})
            gradient_rows.extend([error, feature_value, contribution, old, partial])
            old = partial
        outputs['mathematical'] = contraction['mean']
        steps.append(frame('gradient', f'{prefix}_gradient_{coordinate}', inputs, outputs))
    inputs, outputs = dict(positiveZero=0.0), {}
    for coordinate in range(4):
        inputs.update({f'mathematical{coordinate}': evidence['mathematicalGradient'][coordinate],
                       f'enabled{coordinate}': evidence['mask'][coordinate]})
        outputs[f'effective{coordinate}'] = evidence['effectiveGradient'][coordinate]
    steps.append(frame('mask', prefix+'_mask', inputs, outputs))
    tensors = [public_tensor('Weights', prefix+'_Weights', weights),
               public_tensor('Predictions', prefix+'_Predictions', evidence['predictions']),
               public_tensor('Forward', prefix+'_Forward', forward_rows), *loss_tensors,
               public_tensor('GradientRows', prefix+'_GradientRows', gradient_rows),
               public_tensor('MathematicalGradient', prefix+'_MathematicalGradient', evidence['mathematicalGradient']),
               public_tensor('EffectiveGradient', prefix+'_EffectiveGradient', evidence['effectiveGradient']),
               public_tensor('Mask', prefix+'_Mask', evidence['mask'])]
    result = dict(weights=list(weights), predictions=list(evidence['predictions']),
                  trainHalfMSE=evidence['reductions']['train']['mean'],
                  validationHalfMSE=evidence['reductions']['validation']['mean'],
                  mathematicalGradient=list(evidence['mathematicalGradient']),
                  effectiveGradient=list(evidence['effectiveGradient']), mask=list(evidence['mask']), tensors=tensors)
    return result, steps


def public_update(evidence, prefix):
    steps, values = [], []
    for coordinate in evidence['coordinates']:
        index = coordinate['coordinate']
        inputs = dict(coordinate=index, old=coordinate['old'], mathematical=coordinate['mathematical'],
                      effective=coordinate['effective'], enabled=coordinate['enabled'], eta=coordinate['eta'])
        outputs = {key: coordinate[key] for key in ('delta', 'proposed', 'committed')}
        steps.append(frame('coordinate', f'{prefix}_coordinate_{index}', inputs, outputs))
        values.extend(coordinate[key] for key in ('old', 'mathematical', 'effective', 'enabled', 'delta', 'proposed', 'committed'))
    steps.append(frame('commit', prefix+'_commit',
                       numbered('old', [item['old'] for item in evidence['coordinates']]),
                       numbered('weight', evidence['weights'])))
    return steps, [public_tensor('Update', prefix+'_Update', values)]


def public_cohort(evidence, rows, cohort_index, key, eta):
    stages, mask, task = evidence['stages'], evidence['mask'], evidence['task']
    requested = len(stages)-1
    initial = stages[0]['weights']
    inputs = dict(cohort=cohort_index, task=task, requestedUpdates=requested, eta=eta)
    inputs.update(numbered('sourceWeight', initial))
    inputs.update(numbered('mask', mask))
    outputs = numbered('weight', initial)
    outputs.update(numbered('enabled', mask))
    steps = [frame('initialPrepared' if cohort_index == 1 else 'initialZero', key+'_initial', inputs, outputs)]
    tensors = [public_tensor('InitialWeights', key+'_InitialWeights', initial)]
    metrics, stage_weights = [], []
    for stage, saved in enumerate(stages):
        prefix = f'{key}_stage_{stage}'
        evaluation, evaluated_steps = public_evaluation(saved, rows, task, prefix)
        steps.extend(evaluated_steps)
        train, validation = evaluation['trainHalfMSE'], evaluation['validationHalfMSE']
        diagnostic, following = int(stage == requested), int(stage < requested)
        tensors.extend(evaluation['tensors'])
        tensors.append(public_tensor('Stats', prefix+'_Stats', [train, validation, diagnostic, following]))
        metrics.extend([train, validation])
        stage_weights.extend(saved['weights'])
        inputs = dict(cohort=cohort_index, task=task, stage=stage, requestedUpdates=requested)
        inputs.update(numbered('weight', saved['weights']))
        inputs.update(trainHalfMSE=train, validationHalfMSE=validation)
        outputs = dict(trainHalfMSE=train, validationHalfMSE=validation,
                       diagnosticOnly=diagnostic, hasNextUpdate=following)
        steps.append(frame('stats', prefix+'_stats', inputs, outputs))
        if following:
            update_steps, update_tensors = public_update(evidence['transitions'][stage], f'{key}_update_{stage+1}')
            steps.extend(update_steps)
            tensors.extend(update_tensors)
    tensors.extend([public_tensor('StageMetrics', key+'_StageMetrics', metrics, [requested+1, 2]),
                    public_tensor('StageWeights', key+'_StageWeights', stage_weights, [requested+1, 4])])
    return steps, tensors


def public_memorizer(evidence, prefix):
    inputs, outputs = {}, {}
    for index, row in enumerate(evidence['matchDictionary']):
        inputs.update({f'dataX{index}': row[0], f'dataTarget{index}_0': row[1], f'dataTarget{index}_1': row[2]})
        outputs.update({f'key{index}': row[0], f'target{index}_0': row[1], f'target{index}_1': row[2]})
    steps = [frame('dictionary', prefix+'_dictionary', inputs, outputs)]
    comparison_rows, selection_rows = [], []
    for sample in evidence['samples']:
        index = sample['index']
        inputs = dict(sample=index, x=sample['x'], noMatch=-1)
        outputs, old = {}, -1
        for key, equal in enumerate(sample['comparisons']):
            match = key if old == -1 and equal == 1 else old
            inputs[f'key{key}'] = sample['keys'][key]
            outputs.update({f'equal{key}': equal, f'match{key}': match})
            comparison_rows.extend([sample['x'], sample['keys'][key], equal, old, match])
            old = match
        steps.append(frame('scan', f'{prefix}_scan_{index}', inputs, outputs))
        selection = sample['selection']
        source, selected = selection['inputs'], selection['outputs']
        inputs = dict(sample=index, match=sample['match'], prepared0=source['preparedPair'][0],
                      prepared1=source['preparedPair'][1])
        if sample['match'] >= 0:
            inputs.update(matchedDictionary0=source['matchedTargets'][0], matchedDictionary1=source['matchedTargets'][1])
        outputs = dict(sourceKind=selected['sourceKind'], sourceSample=selected['sourceSample'],
                       sourceIndex0=selected['sourceIndices'][0], sourceIndex1=selected['sourceIndices'][1],
                       source0=selected['sourceValues'][0], source1=selected['sourceValues'][1],
                       prediction0=sample['prediction'][0], prediction1=sample['prediction'][1])
        steps.append(frame('select', f'{prefix}_select_{index}', inputs, outputs))
        selection_rows.extend([sample['match'], *outputs.values()])
    loss_steps, loss_tensors = public_losses(evidence, 1, prefix)
    steps.extend(loss_steps)
    tensors = [public_tensor('Dictionary', prefix+'_Dictionary', [item for row in evidence['matchDictionary'] for item in row]),
               public_tensor('Comparisons', prefix+'_Comparisons', comparison_rows),
               public_tensor('Selections', prefix+'_Selections', selection_rows),
               public_tensor('SelectedPredictions', prefix+'_Predictions', evidence['predictions']),
               public_tensor('Matches', prefix+'_Matches', evidence['matches']), *loss_tensors]
    return steps, tensors


def public_texts(state):
    return {
        'trainingScope': 'A tiny neural regression readout maps two fixed ReLU features to two scalar outputs. W has four learned entries and no bias. Unlike IV52 text cross-entropy, the loss here measures squared numeric errors; neither hidden features nor a Transformer are trained.',
        'shapePolicy': 'For one sample phi=[max(0,x),max(0,-x)]^T:[2,1], W:[2,2], prediction=W phi:[2,1]. Flat W order is 00,01,10,11. With feature rows F:[4,2], batch outputs are F W^T:[4,2]; the transpose explicitly converts column-vector mathematics to row samples.',
        'dataPolicy': 'Eight authored nonzero inputs: training [-1,-0.5,0.5,1], held-out [-0.75,-0.25,0.25,0.75]. Features are computed once. PRE targets copy the features; ADAPT targets are T phi with T=[[1,0.5],[-0.5,1]], computed by two half-scalings and two additions. No random sample or unseen test set is implied.',
        'preparationPolicy': 'PRE starts at four positive-zero weights and really performs preUpdates full-coordinate steps at fixed learning rate 0.5. Save every evaluated stage from zero through preUpdates. Prepared adaptation copies the final PRE weights exactly; fresh adaptation starts at four positive zeros.',
        'adaptationPolicy': 'Both adaptation cohorts use the ADAPT training targets, the same requested updates, learning rate eta and scope. Scope zero enables all four entries; scope one enables only W00 and W11. Inputs, features and loss form stay the same while the target rule changes. Compare actual evaluated states, not fitted curves or ideal optima.',
        'zeroPolicy': 'With preUpdates zero, no pretraining has occurred and prepared and fresh starts coincide. With updates zero, both adaptation starts are still evaluated but neither is updated. Eta zero, including negative zero, keeps every requested step and evaluation; multiplication and subtraction still take place.',
        'objectivePolicy': 'For each sample compute both predictions, error_o=prediction_o-target_o, square_o=error_o*error_o, half_o=square_o/2, then sampleLoss=half_0+half_1. Each dataset mean adds its four saved sample losses from positive zero in row order and divides by four. This averages samples after summing the two output half-losses; it does not divide by eight.',
        'gradientPolicy': 'For each W[o,i], sum the four training products error[o]*phi[i] from positive zero in row order, then divide by four. All four mathematical derivatives belong to the same saved W and objective. Validation never supplies gradients. Each cohort has a final diagnostic gradient with no additional update.',
        'updatePolicy': 'Select effective_i=enabled_i?mathematical_i:+0. Compute delta=eta*effective and proposed=old-delta for all four coordinates; commit proposed for enabled entries and the exact old word for frozen entries. Publish all four together. Frozen means preserve the old value, including a nonzero value or negative zero; it never means reset to zero.',
        'memorizerPolicy': "The dictionary copies four training x keys and their eight ADAPT target scalars: twelve extra numeric slots, in addition to the four retained prepared weights. For every input compare all four keys, keeping the first match. Copy a matching target pair or, on a miss, that same sample's saved final-PRE predictions. Compute its losses independently. This constructed lookup is not another neural forward or an SGD-trained network.",
        'evaluationPolicy': 'The four held-out inputs have different magnitudes on the same two feature rays. For either homogeneous matrix target and any fixed W, real-arithmetic validation mean equals half the training mean because their feature Gram matrices are 5I/32 and 5I/16. Both means are still computed independently; arbitrary represented arithmetic can round. This grid does not test new directions, nonlinear rules or a population.',
        'transferLimits': 'A prepared start can help this adaptation experiment, but this is not a universal transfer benefit. The dictionary fits the four training pairs exactly while retaining unadapted prepared predictions at all four held-out inputs. Perfect training fit alone therefore does not guarantee even this limited held-out performance. These numbers cannot establish LLM cognition, safety or alignment.',
        'computePolicy': 'Counts describe actual feature preparation, network evaluations, ordered loss and gradient arithmetic, stored-coordinate proposals and enabled commits. Each gradient batch uses four training rows, counted by gradientRowContributions, and performs sixteen coordinate-by-row multiplications, counted by gradientProducts. Final diagnostics count as gradient work but not optimizer steps. Dictionary comparisons and copies are separate. Counts are not measured seconds, bytes, throughput or hardware savings.',
        'numericPolicy': 'Separate finite binary64 additions, subtractions, multiplications and divisions use round-to-nearest ties-to-even, with no fused multiply-add or reordered contraction. Fixed max and comparisons have explicit operands. Raw eta, copied values, products, sums, deltas and proposals retain zero signs; displayed rounding never feeds computation.',
        'diagnosticPolicy': 'For eta=positive 0.5, centered differences with h=2^-12 have an exact arithmetic identity only at PRE stages0..preUpdates and prepared/fresh ADAPT stages0..min(1,updates), on enabled coordinates. The first fresh ADAPT state after a step needs the 2^-6 weight grid; the largest selected grid exponent is20. The objective is quadratic in W because features stay fixed. Later ADAPT states and arbitrary eta need complete rounding analysis; zero signs require their own word comparison.',
        'provenance': 'Inputs and both target rules are authored examples. Each calculation starts from declared positive-zero weights, actually prepares the PRE state through its requested updates, and copies that state for adaptation. The dictionary is explicitly constructed from training labels; no historical pretrained checkpoint or measured training run is supplied.',
        'rawFields': ['preUpdates', 'updates', 'scope', 'eta'],
        'parameterKeys': ['W00', 'W01', 'W10', 'W11'],
        'cohortKeys': ['pre', 'adapt', 'fresh'],
        'cohortLabels': ['Pretraining from zero', 'Prepared start: no pretraining steps' if state['preUpdates'] == 0 else 'Adaptation from actual pretraining', 'Adaptation from fresh zero weights'],
        'taskKeys': ['PRE', 'ADAPT'],
        'dataFields': ['x', 'phiPlus', 'phiMinus', 'preTarget0', 'preTarget1', 'adaptTarget0', 'adaptTarget1'],
        'sampleKeys': ['train0', 'train1', 'train2', 'train3', 'validation0', 'validation1', 'validation2', 'validation3'],
        'forwardFields': ['product00', 'product01', 'product10', 'product11', 'prediction0', 'prediction1'],
        'lossFields': ['target0', 'target1', 'error0', 'error1', 'square0', 'square1', 'half0', 'half1', 'sampleLoss'],
        'datasetKeys': ['training', 'validation'],
        'reductionFields': ['loss', 'oldSum', 'sum'],
        'gradientRowFields': ['error', 'feature', 'contribution', 'oldSum', 'sum'],
        'updateFields': ['old', 'mathematical', 'effective', 'enabled', 'delta', 'proposed', 'committed'],
        'stageFields': ['trainHalfMSE', 'validationHalfMSE', 'diagnosticOnly', 'hasNextUpdate'],
        'dictionaryFields': ['x', 'adaptTarget0', 'adaptTarget1'],
        'comparisonFields': ['x', 'keyX', 'equal', 'oldMatch', 'match'],
        'selectionFields': ['match', 'sourceKind', 'sourceSample', 'sourceIndex0', 'sourceIndex1', 'source0', 'source1', 'prediction0', 'prediction1'],
        'predictionSources': ['dictionary target pair', 'same-sample saved prepared prediction pair'],
        'integerValuePolicy': 'Mixed float64 tables retain integer values at Update.enabled, Stats.diagnosticOnly/hasNextUpdate, Comparisons.equal/oldMatch/match, and Selections.match/sourceKind/sourceSample/sourceIndex0/sourceIndex1. Masks and matches have int32 dtype and precision zero. These integer selectors and indices are not rounded floating measurements.',
    }


def public_work(evidence):
    state = evidence['state']
    p, u = state['preUpdates'], state['updates']
    k, s = p+2*u, p+2*u+3
    loss_samples = 8*(s+1)
    matches = evidence['memorizer']['matches']
    return dict(
        featureMaps=8, featureNegations=8, featureMaxSelections=16,
        preTargetCopies=16, adaptTargetScalings=16, adaptTargetAdditions=16,
        preparedWeightCopies=4, pretrainingStages=p+1, preparedAdaptStages=u+1, freshAdaptStages=u+1,
        stageCount=s, forwardSampleEvaluations=8*s, forwardProducts=32*s, forwardSums=16*s,
        gradientBatches=s, gradientContractions=4*s, gradientRowContributions=4*s, gradientProducts=16*s,
        optimizerBatches=k, usedForUpdateRows=4*k, storedCoordinateUpdateRecords=4*k,
        enabledCoordinateUpdates=4*p+2*u*sum(evidence['prepared']['mask']), finalDiagnosticBatches=3,
        lossSampleEvaluations=loss_samples, lossComponentErrors=2*loss_samples,
        lossSquares=2*loss_samples, lossHalfDivisions=2*loss_samples,
        lossOutputSums=loss_samples, orderedLossAdditions=loss_samples, datasetMeanDivisions=2*(s+1),
        memorizerComparisons=32, memorizerSelections=8,
        memorizerMatches=sum(match != -1 for match in matches), memorizerMisses=sum(match == -1 for match in matches),
        dictionaryExtraSlots=12, retainedPreparedWeights=4,
        memorizerForwardEvaluations=0, memorizerGradientBatches=0, memorizerOptimizerBatches=0)


def expected_fault(error):
    if error.stage == 'plain-object':
        reason = 'state must be a plain object.'
    elif error.stage == 'own-fields':
        reason = 'state must have exactly preUpdates, updates, scope, eta as own fields.'
    elif error.stage == 'finite-number':
        reason = error.field+' must be an actual finite number.'
    elif error.field in ('preUpdates', 'updates') and error.stage == 'integer-domain':
        reason = error.field+' must be an integer from 0 to 3.'
    elif error.field == 'scope' and error.stage == 'integer-domain':
        reason = 'scope must be numeric 0 or 1.'
    elif error.field == 'eta' and error.stage == 'numeric-domain':
        reason = 'eta must be between 0 and 2.'
    else:
        raise error
    return dict(status='unavailable', code=error.code, reason=reason)


def expected_public(value):
    """Complete adopted schema from independent evidence, never a producer call."""
    try:
        state = raw_state(value)
    except SemanticFault as error:
        return expected_fault(error)  # Only raw known faults; programming errors escape.
    evidence = mechanism(state)
    rows, mask = evidence['data'], evidence['prepared']['mask']
    trainable = sum(mask)
    setup = dict(storedParameters=4, trainableAdaptParameters=trainable,
                 fixedFeatures=2, outputsPerSample=2, trainSamples=4, validationSamples=4, preEta=0.5)
    steps = [frame('setup', 'setup', dict(state), setup), *public_data(rows, 'data')]
    tensors = [public_tensor('Data', 'Data', [item for row in rows for item in row]),
               public_tensor('AdaptMask', 'AdaptMask', mask)]
    for cohort_index, name, key, eta in ((0, 'pre', 'pre', 0.5),
                                        (1, 'prepared', 'adapt', state['eta']),
                                        (2, 'fresh', 'fresh', state['eta'])):
        cohort_steps, cohort_tensors = public_cohort(evidence[name], rows, cohort_index, key, eta)
        steps.extend(cohort_steps)
        tensors.extend(cohort_tensors)
    lookup = evidence['memorizer']
    lookup_steps, lookup_tensors = public_memorizer(lookup, 'memorizer')
    steps.extend(lookup_steps)
    tensors.extend(lookup_tensors)
    pre = evidence['pre']['stages'][-1]
    adapt, fresh = evidence['prepared']['stages'], evidence['fresh']['stages']
    def mean(saved, split):
        return saved['reductions'][split]['mean']
    metrics = dict(fineTunedValidationLoss=mean(adapt[-1], 'validation'),
                   freshValidationLoss=mean(fresh[-1], 'validation'),
                   memorizerValidationLoss=mean(lookup, 'validation'),
                   fineTunedTrainLoss=mean(adapt[-1], 'train'), freshTrainLoss=mean(fresh[-1], 'train'),
                   memorizerTrainLoss=mean(lookup, 'train'))
    work = public_work(evidence)
    finish_inputs = dict(state)
    finish_inputs.update(trainableAdaptParameters=trainable)
    finish_inputs.update(metrics)
    finish_inputs.update(work)
    steps.append(frame('finish', 'finish', finish_inputs, dict(metrics, **work)))
    outputs = {key: metrics[key] for key in ('fineTunedValidationLoss', 'freshValidationLoss', 'memorizerValidationLoss')}
    outputs['trainableAdaptParameters'] = trainable
    outputs.update(state)
    outputs.update({key: setup[key] for key in ('storedParameters', 'fixedFeatures', 'outputsPerSample', 'trainSamples', 'validationSamples', 'preEta')})
    outputs.update(pretrainingTrainLoss=mean(pre, 'train'), pretrainingValidationLoss=mean(pre, 'validation'),
                   preparedInitialTrainLoss=mean(adapt[0], 'train'), preparedInitialValidationLoss=mean(adapt[0], 'validation'),
                   freshInitialTrainLoss=mean(fresh[0], 'train'), freshInitialValidationLoss=mean(fresh[0], 'validation'),
                   fineTunedTrainLoss=metrics['fineTunedTrainLoss'], freshTrainLoss=metrics['freshTrainLoss'],
                   memorizerTrainLoss=metrics['memorizerTrainLoss'])
    for prefix, saved in (('preWeight', pre), ('fineWeight', adapt[-1]), ('freshWeight', fresh[-1])):
        outputs.update(numbered(prefix, saved['weights']))
    outputs.update(work)
    outputs.update(frames=len(steps), tensorCount=len(tensors))
    for step in steps:
        for key, item in step['outputs'].items():
            alias = step['id']+'_'+key
            require(alias not in outputs, 'Independent public alias collision.')
            outputs[alias] = item
    return dict(status='defined', outputs=outputs, steps=steps, tensors=tensors, texts=public_texts(state))


def verify_public_record(value, actual_record):
    expected = expected_public(value)
    bit_exact(actual_record, expected, 'record')
    if expected['status'] == 'unavailable':
        return dict(status='verified-expected-fault', chapter='IV-55',
                    scope='complete-unavailable-record', code=expected['code'])
    return dict(status='verified', chapter='IV-55', scope='complete-ordered-public-record',
                frames=len(expected['steps']), tensors=len(expected['tensors']),
                outputs=len(expected['outputs']), texts=len(expected['texts']))


def integer_value(value, low, high, label):
    require(type(value) in (int, float) and low <= value <= high
            and (type(value) is int or value.is_integer()), label+': integer VALUE outside domain.')
    return int(value)


def verify_gradient_packet(value, actual_record, packet):
    """WHOLE central first, actual copy/trace/return identities next, scoped zero last."""
    central_report = verify_public_record(value, actual_record)
    require(central_report['status'] == 'verified', 'A defined whole central record is required for V3.')
    require(type(packet) is dict and tuple(packet) == PACKET_KEYS, 'V3 ordered packet fields differ.')
    cohort_index = integer_value(packet['cohort'], 0, 2, 'cohort')
    stage = integer_value(packet['stage'], 0, 3, 'stage')
    coordinate = integer_value(packet['coordinate'], 0, 3, 'coordinate')
    # This call enforces the PRIOR domain, never arbitrary eta/later ADAPT.
    evidence, selected, saved = scoped_state(value, cohort_index, stage, coordinate)
    bit_exact(packet['h'], rn(H), 'packet.h')
    key = ('pre', 'adapt', 'fresh')[cohort_index]
    prefix = f'{key}_stage_{stage}'
    tensors = {tensor['id']: tensor for tensor in actual_record['tensors']}
    # Central JSON may spell true floating zero as integer 0: normalize EXPECTED
    # copies to binary64 before comparison so -0 cannot exploit an integer role.
    weights = [binary64(item) for item in tensors[prefix+'_Weights']['values']]
    gradient = [binary64(item) for item in tensors[prefix+'_MathematicalGradient']['values']]
    central_data = [binary64(item) for item in tensors['Data']['values']]
    rows = [central_data[7*index:7*index+7] for index in range(8)]
    mask = [int(item) for item in tensors[prefix+'_Mask']['values']]
    bit_exact(weights, saved['weights'], 'central.weights')
    bit_exact(gradient, saved['mathematicalGradient'], 'central.gradient')
    bit_exact(rows, evidence['data'], 'central.data')
    bit_exact(mask, selected['mask'], 'central.mask')
    bit_exact(packet['weights'], weights, 'packet.weights')
    bit_exact(packet['data'], rows, 'packet.data')
    bit_exact(packet['gradient'], gradient[coordinate], 'packet.gradient')
    fresh_rows = transfer_data(SignedGraph())
    bit_exact(fresh_rows, rows, 'fresh-feature-data identity')
    bit_exact(packet['dataSteps'], public_data(fresh_rows, 'v3Data'), 'packet.dataSteps')
    for name, operation, endpoint_prefix in (('plus', '+', 'v3Plus'), ('minus', '-', 'v3Minus')):
        endpoint = packet[name]
        require(type(endpoint) is dict and tuple(endpoint) == ('weights', 'evaluation', 'steps'),
                'packet.'+name+': complete ordered endpoint required.')
        perturbed = list(weights)
        perturbed[coordinate] = primitive(operation, weights[coordinate], rn(H))
        bit_exact(endpoint['weights'], perturbed, 'packet.'+name+'.weights')
        # Both endpoints consume the SAME central data and mask, after their WORD
        # identities have bound; no substituted authority fixture or private root.
        internal = evaluate(perturbed, rows, selected['task'], mask, SignedGraph(), endpoint_prefix)
        evaluation, steps = public_evaluation(internal, rows, selected['task'], endpoint_prefix)
        bit_exact(endpoint, dict(weights=perturbed, evaluation=evaluation, steps=steps), 'packet.'+name)
    plus = packet['plus']['evaluation']['trainHalfMSE']
    minus = packet['minus']['evaluation']['trainHalfMSE']
    difference = primitive('-', plus, minus)
    denominator = primitive('*', 2.0, binary64(packet['h']))
    central = primitive('/', difference, denominator)
    bit_exact(packet['difference'], difference, 'packet.difference')
    bit_exact(packet['denominator'], denominator, 'packet.denominator')
    bit_exact(packet['central'], central, 'packet.central')
    require(rational(packet['plus']['weights'][coordinate]) == rational(weights[coordinate])+H
            and rational(packet['minus']['weights'][coordinate]) == rational(weights[coordinate])-H,
            'V3 endpoints must be distinct exact central +/- h.')
    _, exact_gradient = exact_quadratic(weights, selected['task'])
    require(rational(central) == exact_gradient[coordinate] == rational(gradient[coordinate]),
            'Scoped exact quadratic identity failed.')
    bit_exact(central, gradient[coordinate], 'PRIOR scoped zero WORD condition')
    return dict(status='verified-gradient', chapter='IV-55', scope='complete-central-and-endpoint-records',
                cohort=cohort_index, stage=stage, coordinate=coordinate,
                truncation=0, rounding=0, residual=0)


def check_public_schema(fixture):
    """Explicit own55 projection/role checks; never an actual-producer verdict."""
    assert __debug__, 'Assertions must be enabled.'
    inventory = fixture['publicInventory']
    for p in range(4):
        for u in range(4):
            for scope in (0, 1):
                for eta in (0.0, -0.0, 0.1, 0.5, 2.0, rn(Q(1, 2**1074))):
                    state = dict(preUpdates=p, updates=u, scope=scope, eta=eta)
                    expected = expected_public(state)
                    k = p+2*u
                    assert tuple(expected) == ('status', 'outputs', 'steps', 'tensors', 'texts')
                    assert len(expected['steps']) == inventory['frames'][0]+inventory['frames'][1]*k
                    assert len(expected['tensors']) == inventory['tensors'][0]+inventory['tensors'][1]*k
                    assert len(expected['outputs']) == inventory['outputs'][0]+inventory['outputs'][1]*k
                    assert len(expected['texts']) == inventory['texts']
                    assert len(expected['outputs'])-sum(len(step['outputs']) for step in expected['steps']) == inventory['summaries']
                    assert len({step['id'] for step in expected['steps']}) == len(expected['steps'])
                    for step in expected['steps']:
                        assert tuple(step) == ('id', 'label', 'equation', 'explanation', 'inputs', 'outputs')
                        for key, item in step['outputs'].items():
                            bit_exact(expected['outputs'][step['id']+'_'+key], item)
                    for tensor in expected['tensors']:
                        assert tuple(tensor) == ('id', 'shape', 'axes', 'dtype', 'values', 'provenance', 'precision')
                        assert len(tensor['shape']) == len(tensor['axes']) <= 4
                        size = 1
                        for dimension in tensor['shape']:
                            assert 1 <= dimension <= 64
                            size *= dimension
                        assert size == len(tensor['values']) <= 4096
                    bit_exact(expected['outputs']['eta'], eta)
    # These explicit role checks are independent of numeric values equal to zero.
    for actual, expected in ((-0.0, 0.0), (0, -0.0), (True, 0), (True, 0.0)):
        try:
            bit_exact(actual, expected)
        except Fault:
            pass
        else:
            raise AssertionError('WORD/bool mutation accepted.')
    bit_exact(-0.0, 0)  # Abstract integer VALUE deliberately ignores zero sign.
    for state, code, reason in (
        (None, 'INVALID_INPUT', 'state must be a plain object.'),
        ({}, 'INVALID_INPUT', 'state must have exactly preUpdates, updates, scope, eta as own fields.'),
        (dict(DEFAULT_STATE, preUpdates=4, eta=True), 'NONFINITE', 'eta must be an actual finite number.'),
        (dict(DEFAULT_STATE, preUpdates=10**1000), 'INVALID_INPUT', 'preUpdates must be an integer from 0 to 3.'),
        (dict(DEFAULT_STATE, updates=0.5), 'INVALID_INPUT', 'updates must be an integer from 0 to 3.'),
        (dict(DEFAULT_STATE, scope=2), 'INVALID_INPUT', 'scope must be numeric 0 or 1.'),
        (dict(DEFAULT_STATE, updates=0, eta=-1), 'INVALID_INPUT', 'eta must be between 0 and 2.')):
        bit_exact(expected_public(state), dict(status='unavailable', code=code, reason=reason))
