"""Independent IV56 factor RN graph. SOURCE ONLY; every execution UNRUN.

B_MATH_REVIEW.md was saved before any new A/B implementation read. This is
actual independent factor/PRE/readout arithmetic with complete owner-adopted
public/V3 projection. All checks remain explicit and UNRUN.
Closure: this file, iv56_exact.py, readonly transfer_authority.py and its single
readonly p13/generalization_authority.py module. No duplicate IEEE framework.
"""
from fractions import Fraction as Q
import importlib.util
from pathlib import Path

_TRANSFER_PATH = Path(__file__).resolve().with_name('transfer_authority.py')
_SPEC = importlib.util.spec_from_file_location('_iv56_independent_transfer', _TRANSFER_PATH)
_t = importlib.util.module_from_spec(_SPEC)
_SPEC.loader.exec_module(_t)  # Load definitions only; ZERO checks/queries on import.
_g = _t._GENERIC  # Reuse the SAME generic module/Fault/graph identity, never reload it.
Fault, SemanticFault = _t.Fault, _t.SemanticFault
SignedGraph, primitive, rn = _t.SignedGraph, _t.primitive, _t.rn
binary64, bit_exact, word = _t.binary64, _t.bit_exact, _t.word
finite, rational, require = _t.finite, _t.rational, _t.require
copied, copied_vector = _t.copied, _t.copied_vector
check_primitives = _t.check_primitives

FIELDS = ('rank', 'alpha', 'initialization', 'updates', 'eta')
DEFAULT_STATE = dict(rank=1, alpha=1, initialization=0, updates=1, eta=0.5)
H = Q(1, 4096)
PACKET_KEYS = ('stage', 'factor', 'coordinate', 'h', 'base', 'A', 'B', 'data',
               'dataSteps', 'plus', 'minus', 'difference', 'denominator', 'central', 'gradient')
MECHANISM_SCOPE = 'Independent complete IV56 factor RN mechanism; adopted public/V3 binding.'


def integer(value, low, high, field):
    if not (low <= value <= high and (type(value) is int or value.is_integer())):
        raise SemanticFault('INVALID_INPUT', field, 'integer-domain')
    return int(value)


def lora_state(value):
    """Complete JSON replacement; JS descriptors/prototypes need parent tests."""
    if type(value) is not dict:
        raise SemanticFault('INVALID_INPUT', 'state', 'plain-object')
    if any(type(key) is not str for key in value) or set(value) != set(FIELDS):
        raise SemanticFault('INVALID_INPUT', 'state', 'own-fields')
    captured = {key: value[key] for key in FIELDS}
    for field in FIELDS:  # ALL raw numbers before ANY raw domain.
        finite(captured[field], field)
    result = {}
    for field, low, high in (('rank', 1, 2), ('alpha', 1, 2),
                             ('initialization', 0, 1), ('updates', 0, 3)):
        result[field] = integer(captured[field], low, high, field)
    if not 0 <= captured['eta'] <= 2:
        raise SemanticFault('INVALID_INPUT', 'eta', 'numeric-domain')
    result['eta'] = float(captured['eta'])
    return result


def dimension(value):
    finite(value, 'rank')
    return integer(value, 1, 2, 'rank')


def shape(value, size, field):
    if type(value) is not list or len(value) != size:
        raise SemanticFault('INVALID_INPUT', field, 'dense-shape')


def capture_arrays(items):
    """All dependent shapes BEFORE any numeric leaf; no coercion or iterator."""
    for field, value, size in items:
        shape(value, size, field)
    for field, value, _ in items:
        for item in value:
            finite(item, field)


def factor_contraction(A, B, gradient, rank, scale, factor, graph, prefix):
    """Two terms from +0, then c; operands/old partials never discarded."""
    values, coordinates = [], []
    for coordinate in range(2*rank):
        row, column = divmod(coordinate, 2 if factor == 'A' else rank)
        total, terms = 0.0, []
        stem = prefix+f'.coordinate{coordinate}'
        for contracted in range(2):
            if factor == 'A':
                left, right = B[contracted*rank+row], gradient[contracted*2+column]
            else:
                left, right = gradient[2*row+contracted], A[2*column+contracted]
            product = graph.op(stem+f'.term{contracted}.product', '*', left, right)
            old = total
            total = graph.op(stem+f'.term{contracted}.sum', '+', old, product)
            terms.append(dict(index=contracted, left=left, right=right,
                              product=product, old=old, sum=total))
        scaled = graph.op(stem+'.scaled', '*', scale, total)
        coordinates.append(dict(coordinate=coordinate, row=row, column=column,
                                initial=0.0, terms=terms, contraction=total,
                                scale=scale, gradient=scaled))
        values.append(scaled)
    return dict(values=values, coordinates=coordinates)


def evaluate_lora(base_value, A_value, B_value, data_value, rank_value,
                  alpha_value, graph, prefix):
    """Own materialized numerical evidence; NOT the public thirteen-field return.

    Rank finite/domain FIRST; all array shapes, all numeric entries, alpha
    finite, alpha policy, then binary64 copies and actual ordered operations.
    Ambient coherent finite operands are permitted; no origin brand/bounds.
    """
    rank = dimension(rank_value)
    items = (('base', base_value, 4), ('A', A_value, 2*rank), ('B', B_value, 2*rank))
    for field, value, size in items:
        shape(value, size, field)
    shape(data_value, 8, 'data')
    for row in data_value:
        shape(row, 7, 'data')
    for field, value, _ in items:
        for item in value:
            finite(item, field)
    for row in data_value:
        for item in row:
            finite(item, 'data')
    finite(alpha_value, 'alpha')
    alpha = integer(alpha_value, 1, 2, 'alpha')
    base = copied_vector(graph, prefix+'.base', base_value)
    A = copied_vector(graph, prefix+'.A', A_value)
    B = copied_vector(graph, prefix+'.B', B_value)
    rows = [copied_vector(graph, prefix+f'.data{index}', row)
            for index, row in enumerate(data_value)]
    scale = graph.op(prefix+'.scale', '/', float(alpha), float(rank))
    products, deltas, weights, materialization = [], [], [], []
    for coordinate in range(4):
        output, feature = divmod(coordinate, 2)
        stem = prefix+f'.matrix{coordinate}'
        total, terms = 0.0, []
        for k in range(rank):
            left, right = B[output*rank+k], A[2*k+feature]
            term = graph.op(stem+f'.term{k}.product', '*', left, right)
            old = total
            total = graph.op(stem+f'.term{k}.sum', '+', old, term)
            terms.append(dict(index=k, B=left, A=right, product=term, old=old, sum=total))
        delta = graph.op(stem+'.delta', '*', scale, total)
        weight = graph.op(stem+'.weight', '+', base[coordinate], delta)
        materialization.append(dict(coordinate=coordinate, output=output, feature=feature,
                                    initial=0.0, terms=terms, product=total,
                                    scale=scale, delta=delta, base=base[coordinate], weight=weight))
        products.append(total)
        deltas.append(delta)
        weights.append(weight)
    # Same actual IV55 ADAPT readout of materialized W, not B(A phi).
    readout = _t.evaluate(weights, rows, 1, [1, 1, 1, 1], graph, prefix+'.readout')
    gradient = readout['mathematicalGradient']
    ca = factor_contraction(A, B, gradient, rank, scale, 'A', graph, prefix+'.gradientA')
    cb = factor_contraction(A, B, gradient, rank, scale, 'B', graph, prefix+'.gradientB')
    return dict(base=base, A=A, B=B, rank=rank, alpha=alpha, scale=scale,
                product=products, delta=deltas, weights=weights, readout=readout,
                materialization=materialization, contractionA=ca, contractionB=cb,
                gradientA=ca['values'], gradientB=cb['values'])


def lora_sgd(A_value, B_value, gradientA_value, gradientB_value, rank_value,
             eta_value, graph, prefix):
    """All A/B proposals from OLD factors, then one detached simultaneous commit."""
    rank = dimension(rank_value)
    items = (('A', A_value, 2*rank), ('B', B_value, 2*rank),
             ('gradientA', gradientA_value, 2*rank), ('gradientB', gradientB_value, 2*rank))
    capture_arrays(items)
    finite(eta_value, 'eta')
    if not 0 <= eta_value <= 2:
        raise SemanticFault('INVALID_INPUT', 'eta', 'numeric-domain')
    eta = binary64(eta_value, 'eta')
    arrays = {field: copied_vector(graph, prefix+'.'+field, value) for field, value, _ in items}
    coordinates, proposed = [], {'A': [], 'B': []}
    for factor in ('A', 'B'):
        for coordinate in range(2*rank):
            old, gradient = arrays[factor][coordinate], arrays['gradient'+factor][coordinate]
            stem = prefix+'.'+factor+str(coordinate)
            delta = graph.op(stem+'.delta', '*', eta, gradient)
            proposal = graph.op(stem+'.proposed', '-', old, delta)
            proposed[factor].append(proposal)
            coordinates.append(dict(factor=0 if factor == 'A' else 1, coordinate=coordinate,
                                    old=old, gradient=gradient, eta=eta, delta=delta, proposed=proposal))
    committed = {factor: copied_vector(graph, prefix+'.commit'+factor, proposed[factor])
                 for factor in ('A', 'B')}
    for item in coordinates:
        item['committed'] = committed['A' if item['factor'] == 0 else 'B'][item['coordinate']]
    return dict(A=committed['A'], B=committed['B'], coordinates=coordinates)


def mechanism(value):
    state, graph = lora_state(value), SignedGraph()
    rows = _t.transfer_data(graph)  # Actual data once, including both tasks' targets.
    pre_stages, pre_transitions, weights = [], [], [0.0, 0.0, 0.0, 0.0]
    for stage in range(3):
        saved = _t.evaluate(weights, rows, 0, [1, 1, 1, 1], graph, f'pre.stage{stage}')
        pre_stages.append(saved)
        if stage < 2:
            transition = _t.sgd(saved['weights'], saved['mathematicalGradient'],
                                saved['effectiveGradient'], saved['mask'], 0.5,
                                graph, f'pre.update{stage+1}')
            pre_transitions.append(transition)
            weights = transition['weights']
    base = copied_vector(graph, 'frozenBase', pre_stages[-1]['weights'])
    rank = state['rank']
    A, B = [], []
    for k in range(rank):
        for feature in range(2):
            selected = 1.0 if state['initialization'] == 0 and k == feature else 0.0
            A.append(graph.save(f'initial.A{2*k+feature}', 'initialization',
                                [state['initialization'], k, feature], selected))
    for coordinate in range(2*rank):
        B.append(graph.save(f'initial.B{coordinate}', 'initialization', [coordinate], 0.0))
    stages, transitions = [], []
    for stage in range(state['updates']+1):
        saved = evaluate_lora(base, A, B, rows, rank, state['alpha'], graph, f'adapt.stage{stage}')
        stages.append(saved)
        if stage < state['updates']:
            transition = lora_sgd(saved['A'], saved['B'], saved['gradientA'], saved['gradientB'],
                                  rank, state['eta'], graph, f'adapt.update{stage+1}')
            transitions.append(transition)
            A, B = transition['A'], transition['B']
    return dict(scope=MECHANISM_SCOPE, state=state, data=rows,
                pre=dict(stages=pre_stages, transitions=pre_transitions),
                base=base, stages=stages, transitions=transitions, operations=graph.operations)


def exact_loss_gradient(base, A, B, rank, alpha, rows):
    """Real expression at stored words; TRAIN and held-out evaluated separately."""
    base, A, B = list(map(rational, base)), list(map(rational, A)), list(map(rational, B))
    c = Q(alpha, rank)
    weights = [base[2*o+i]+c*sum((B[o*rank+k]*A[2*k+i] for k in range(rank)), Q(0))
               for o in range(2) for i in range(2)]
    losses, gradient = [], [Q(0) for _ in range(4)]
    for sample, row in enumerate(rows):
        features = list(map(rational, row[1:3]))
        target = list(map(rational, row[5:7]))
        errors = [sum((weights[2*o+i]*features[i] for i in range(2)), Q(0))-target[o]
                  for o in range(2)]
        losses.append(sum((error*error/2 for error in errors), Q(0)))
        if sample < 4:
            for o in range(2):
                for i in range(2):
                    gradient[2*o+i] += errors[o]*features[i]/4
    ga = [c*sum((B[o*rank+k]*gradient[2*o+i] for o in range(2)), Q(0))
          for k in range(rank) for i in range(2)]
    gb = [c*sum((gradient[2*o+i]*A[2*k+i] for i in range(2)), Q(0))
          for o in range(2) for k in range(rank)]
    return dict(train=sum(losses[:4], Q(0))/4, validation=sum(losses[4:], Q(0))/4,
                weights=weights, gradientW=gradient, gradientA=ga, gradientB=gb)


def prior_scope(value, stage, factor, coordinate):
    state = lora_state(value)
    for field, number, high in (('stage', stage, 0), ('factor', factor, 1),
                                ('coordinate', coordinate, 2*state['rank']-1)):
        finite(number, field)
        integer(number, 0, high, field)
    require(state['initialization'] == 0 and word(state['eta']) == '3fe0000000000000'
            and (state['rank'], state['alpha']) in ((1, 1), (2, 1), (2, 2)),
            'Outside PRIOR initial-factor V3 scope.', 'OUTSIDE_PRIOR_SCOPE')
    return state


def prior_mechanism(value, factor, coordinate):
    """Complete independent endpoints; explicitly NOT a public packet verdict."""
    state = prior_scope(value, 0, factor, coordinate)
    factor, coordinate = int(factor), int(coordinate)
    central = mechanism(state)
    saved = central['stages'][0]
    endpoints = {}
    for name, operation in (('plus', '+'), ('minus', '-')):
        A, B = list(saved['A']), list(saved['B'])
        selected = A if factor == 0 else B
        selected[coordinate] = primitive(operation, selected[coordinate], rn(H))
        graph = SignedGraph()
        endpoint = evaluate_lora(saved['base'], A, B, central['data'], state['rank'],
                                 state['alpha'], graph, 'v3'+name.title())
        endpoints[name] = dict(evaluation=endpoint, operations=graph.operations)
    loss = lambda key: endpoints[key]['evaluation']['readout']['reductions']['train']['mean']
    difference = primitive('-', loss('plus'), loss('minus'))
    denominator = primitive('*', 2.0, rn(H))
    derivative = primitive('/', difference, denominator)
    gradient = saved['gradientA' if factor == 0 else 'gradientB'][coordinate]
    return dict(scope='Independent endpoint evidence only; NO producer V3 verdict.',
                central=central, factor=factor, coordinate=coordinate, endpoints=endpoints,
                h=rn(H), difference=difference, denominator=denominator,
                derivative=derivative, gradient=gradient)


# Exact prose adopted by manual inspection AFTER independent numerical FIRST.
# No producer parser/evaluator or canonical dependency is used at runtime.
PUBLIC_STEPS = {
    'setup': (
        'Freeze an actual prepared readout and learn additive factors',
        'W_eff=W0+(alpha/r)*BA; A:[r,2]; B:[2,r]; trainable=4r; full=4; PRE updates=2 at eta0.5',
        'First really prepare W0 from zero. Then optimize only the factors of an additive update. Editing any raw field restarts this complete declared experiment. The structural bound describes the exact-real factorization, while the saved effective matrix follows explicit binary64 operations.'),
    'preInitial': (
        'Start actual PRE at positive-zero weights', 'weights=[+0,+0,+0,+0]',
        'These authored zeros start the feature-copy target task. The next three evaluations and two full-coordinate transitions actually construct the frozen base; no prepared fraction is inserted.'),
    'preStats': (
        'Save the actual PRE state and its diagnostic status',
        'diagnosticOnly=(stage==2); hasNextUpdate=(stage<2); losses belong to this evaluated W',
        'Stage zero precedes updates. Stages one and two follow complete simultaneous full-coordinate updates. Retain the final PRE gradient without a third step; its evaluated weights become the frozen adapter base.'),
    'adaptInitial': (
        'Copy the actual PRE2 base and initialize both factors',
        'base=copy(final evaluated PRE weights); A=initialization0?first r identity rows:positive zeros; B=positive zeros',
        'The four base entries are copied exactly and stay frozen for every adapter stage. Initialization chooses actual factor words and shapes. Identity-row A permits B to learn immediately; both-zero factors stall through the real bilinear chain rule.'),
    'materialize': (
        'Materialize one effective readout coordinate',
        'scale=alpha/rank once before coordinate0; term_k=B[o,k]*A[k,i]; sum starts at +0 and adds term_k in increasing k; product=sum; delta=scale*product; weight=base+delta',
        'Multiply each old factor pair separately, then add in rank order from floating positive zero. Scale the completed contraction and add the frozen base entry. The readout will use this saved matrix, so no alternative factor-forward expression can change the rounding order. The base is copied, never optimized.'),
    'gradientA': (
        'Apply the chain rule to one A coordinate',
        'term_o=B[o,k]*G_W[o,i]; sum starts at +0 and adds output0 then output1; contraction=sum; gradient=scale*contraction',
        'Changing A changes the effective matrix through the same old B. Contract the two saved readout derivatives with that B column, then scale once after the sum. These are real-expression derivatives evaluated at the saved words, not derivatives of the rounding map. A zero B makes this contraction zero.'),
    'gradientB': (
        'Apply the chain rule to one B coordinate',
        'term_i=G_W[o,i]*A[k,i]; sum starts at +0 and adds feature0 then feature1; contraction=sum; gradient=scale*contraction',
        'Changing B changes the effective matrix through the same old A. Multiply the saved readout derivatives by that A row, add both terms, and only then apply scale. No A proposal has been made. When both old factors are zero, both factor gradients vanish even though the readout derivative can be nonzero.'),
    'adaptStats': (
        'Save one complete adapter state and whether another step follows',
        'diagnosticOnly=(stage==requestedUpdates); hasNextUpdate=(stage<requestedUpdates); losses and both gradients belong to the saved factor pair',
        'Only actual evaluated states enter the trajectory. Stage zero already has a materialized matrix, eight forwards, two losses and both factor gradients. Final-stage gradients are diagnostic only. Even a stalled or zero-rate run retains all requested arithmetic and states.'),
    'factorCoordinate': (
        'Propose one factor coordinate from the unchanged old state',
        'delta=eta*gradient; proposed=old-delta; committed=proposed at the later simultaneous factor commit',
        'All A proposals precede all B proposals, but neither factor is published until both are complete. Every multiplication and subtraction takes place even for eta positive or negative zero. W0 has no optimizer proposal; gradients are supplied from one coherent old evaluation.'),
    'factorCommit': (
        'Publish both complete factor proposals together',
        'nextA=[all proposed A coordinates]; nextB=[all proposed B coordinates]; publish the pair simultaneously',
        'One optimizer step commits this pair. Neither gradient used an updated factor. The next stage rematerializes the effective matrix and performs a complete new evaluation. The final requested stage has diagnostics and no additional commit.'),
    'finish': (
        'Report the actual final adapter losses and honest parameter counts',
        'report saved final losses; factor trainables=4r versus full4; frozen base4 remains stored; structural exact-real rank bound=r',
        'Compare actual evaluated losses, not fitted curves. Rank one saves no trainable coordinates in this toy and rank two uses more; the frozen base remains stored. Structural rank concerns the real factorization and does not certify rounded-matrix rank. Counts describe source work, not measured time, memory or LLM performance.'),
}
PUBLIC_TENSORS = {
    'Data': (['Sample', 'DataField'], 'Actual once-prepared readonly55 data in texts.dataFields order; training rows0..3, held-out rows4..7.'),
    'preInitial': (['Output', 'Feature'], 'Actual PRE initialization: four authored floating positive zeros.'),
    'preStats': (['StageField'], 'Actual PRE losses,diagnosticOnly,hasNextUpdate in texts.stageFields order; final two entries are integer VALUE selectors.'),
    'preMetrics': (['Stage', 'Dataset'], 'Actual PRE stages0,1,2; training then independently evaluated held-out loss.'),
    'preWeights': (['Stage', 'Coordinate'], 'Actual PRE evaluated weights in row-major 00,01,10,11 order; two real updates separate the three states.'),
    'FrozenBase': (['Output', 'Feature'], 'Exact floating-word copy of final evaluated pre_stage_2_Weights; retained and never proposed during adapter SGD.'),
    'initialA': (['Rank', 'Feature'], 'Actual first r identity rows for initialization0, or floating positive zeros for initialization1.'),
    'initialB': (['Output', 'Rank'], 'Actual floating positive-zero B for either initialization; no randomness.'),
    'Base': (['Output', 'Feature'], 'Exact floating-word copy of the frozen base supplied to this evaluation; no base optimizer proposal.'),
    'A': (['Rank', 'Feature'], 'Detached actual old A factor in rank-major then feature order.'),
    'B': (['Output', 'Rank'], 'Detached actual old B factor in output-major then rank order.'),
    'ProductRows': (['Output', 'Feature', 'Rank', 'ContractionField'], 'Actual product,oldSum,sum for BA; coordinate-major, increasing rank; every accumulator starts at floating positive zero.'),
    'Product': (['Output', 'Feature'], 'Actual separately rounded BA entries after their ordered contractions; no numerical rank certificate.'),
    'Delta': (['Output', 'Feature'], 'Actual scale times completed BA entries; structural exact-real rank(cBA)<=r does not certify the exact rank of these rounded words.'),
    'Weights': (['Output', 'Feature'], 'Actual base+delta entries, materialized before the unchanged IV55 ADAPT evaluation.'),
    'GradientRowsA': (['Rank', 'Feature', 'Output', 'ContractionField'], 'Actual product,oldSum,sum for B-transpose times the same saved G_W; output0 then output1; scale applied only after each contraction.'),
    'GradientRowsB': (['Output', 'Rank', 'Feature', 'ContractionField'], 'Actual product,oldSum,sum for the same saved G_W times A-transpose; feature0 then feature1; scale applied only after each contraction.'),
    'GradientA': (['Rank', 'Feature'], 'Actual scale*(B-transpose G_W), computed entirely from old factors and saved materialized readout errors.'),
    'GradientB': (['Output', 'Rank'], 'Actual scale*(G_W A-transpose), computed entirely from the same old factors and readout errors.'),
    'adaptStats': (['StageField'], 'Actual adapter losses,diagnosticOnly,hasNextUpdate in texts.stageFields order; final two entries are integer VALUE selectors.'),
    'UpdateA': (['Rank', 'Feature', 'FactorUpdateField'], 'Actual old,gradient,delta,proposed,committed for every A coordinate; committed copies the proposal published with all B proposals.'),
    'UpdateB': (['Output', 'Rank', 'FactorUpdateField'], 'Actual old,gradient,delta,proposed,committed for every B coordinate; all gradients belong to the same old A/B pair.'),
    'adaptMetrics': (['Stage', 'Dataset'], 'Only actual adapter stages0..updates; independent training and held-out losses.'),
    'stageA': (['Stage', 'Rank', 'Feature'], 'Exact copies of evaluated A at each actual adapter stage, including final diagnostic state.'),
    'stageB': (['Stage', 'Output', 'Rank'], 'Exact copies of evaluated B at each actual adapter stage; both factor histories reflect simultaneous commits.'),
    'adaptWeights': (['Stage', 'Coordinate'], 'Actual rematerialized effective readout at each stage in row-major 00,01,10,11 order.'),
}


def public_texts(state):
    return dict(
        trainingScope='A fixed two-feature neural regression readout predicts two numbers. First train all four readout coordinates on PRE, then freeze that actual prepared base and train only two adapter factors on ADAPT. There is no bias, token probability, Transformer or historical pretrained checkpoint.',
        shapePolicy='For one sample phi=[max(0,x),max(0,-x)]^T:[2,1]. W0:[2,2], A:[r,2], B:[2,r], BA:[2,2], scale=alpha/r and W_eff=W0+scale*BA:[2,2]. Prediction=W_eff phi:[2,1]. Batch feature rows F:[4,2] require F W_eff^T:[4,2]. AB has shape[r,r] and is a different multiplication.',
        dataPolicy='Prepare the accepted IV55 data once: training inputs [-1,-0.5,0.5,1] and held-out inputs [-0.75,-0.25,0.25,0.75]. PRE copies the two ReLU features; ADAPT targets T phi with T=[[1,0.5],[-0.5,1]]. All eight features and both target pairs are saved; validation never supplies a gradient.',
        preparationPolicy='Start PRE at four floating positive-zero weights, evaluate stages0,1,2, and actually perform two full-coordinate simultaneous updates at eta=0.5 using the unchanged IV55 helpers. Copy its final evaluated weights into W0. No discarded full IV55 experiment, fresh adaptation cohort or lookup is computed here.',
        initializationPolicy=('Initialization zero copies the first r identity rows into A and positive zeros into B. Initial BA is zero and G_A is zero, but the actual identity-row A lets B receive nonzero gradients. This deterministic direction choice is not a random initialization.' if state['initialization'] == 0 else 'Initialization one copies positive zeros into BOTH A and B. The actual chain rule then gives both factor gradients zero despite a nonzero readout gradient. Every requested operation is still performed: this is a real stalled branch, not a fabricated curve.'),
        materializationPolicy='For each effective coordinate in row-major order, multiply B[o,k]*A[k,i] separately and add in increasing k from floating positive zero. Scale the completed sum, then add the frozen base entry. Only then call the actual ADAPT readout helper. W0 phi+scale*B(A phi) is not substituted because its rounding order differs.',
        objectivePolicy='Each sample saves two predictions, errors=prediction-target, separate error squares, each square divided by two, and the sum of those two half-losses. Each dataset adds its four saved sample losses in order from positive zero and divides by four. The denominator counts samples, not eight scalar outputs; both dataset means are computed independently.',
        gradientPolicy='The accepted readout helper computes every G_W[o,i] by four ordered training error*feature products, a reduction from positive zero, and division by four. G_A=scale*(B^T G_W) and G_B=scale*(G_W A^T) each use two separate products, an ordered reduction from positive zero, and scaling AFTER the contraction. All use the SAME OLD A, B, materialized W_eff and saved errors. They are derivatives of the underlying real expression at stored words, not derivatives of the rounding map.',
        updatePolicy='For every A coordinate then every B coordinate, compute delta=eta*gradient and proposed=old-delta using one coherent old evaluation. Publish the two complete proposals simultaneously. W0 is never proposed. Stages0..updates are all evaluated; final gradients are diagnostic only. Eta positive or negative zero still performs all multiplications, subtractions, commits and evaluations.',
        rankPolicy='structuralRankBound=r bounds the exact-real factorized expression scale*BA at the stored factor values. Separately rounded materialized entries can have a different exact algebraic rank. No numerical rank, SVD, tolerance or floating determinant certificate is reported.',
        rankCounterexample='Separate arithmetic limit, not a trajectory point: epsilon=2^-27, A=[1,1+epsilon], B=A^T and scale1 have exact-real rank1. Rounded BA stores bottom-right 1+2epsilon after losing epsilon squared. The exact determinant of those stored entries is -2^-54, while a naive rounded two-product determinant is positive zero. Neither a factor count nor that floating zero certifies rounded-matrix rank.',
        parameterPolicy='Full fine-tuning trains four readout coordinates. The adapter trains 4r: rank1 has four, EQUAL to full fine-tuning; rank2 has eight, MORE. Four frozen base coordinates remain stored, giving 4+4r base-and-factor coordinates before materialized matrices, gradients, optimizer records and trace storage. This toy demonstrates no trainable-count saving.',
        analyticalCounts='Separate analytical example only: a 4096 by 4096 readout has 16777216 full trainables; rank8 factors have 65536, a ratio of256. The frozen base still exists. These scalar counts are not measured bytes, memory, elapsed time, speed, quality or hardware evidence.',
        scalePolicy='Changing rank with alpha fixed changes scale=alpha/r as well as available directions. With identity-row A and zero B, the first effective step contains scale squared. Rank2/alpha2 has scale1 and matches the first full IV55 adaptation step; rank2/alpha1 has scale0.5 and one quarter of that effective step. Rank1 initially changes only its selected feature column. These finite-step outcomes are not a universal rank-quality ordering.',
        evaluationPolicy='Held-out inputs change magnitude on the same two feature rays. In exact real arithmetic their feature Gram matrix is half the training one, so held-out loss is half training loss for any fixed readout and these targets. Both means are still evaluated independently in binary64. This grid does not test new directions, nonlinear rules or population generalization.',
        numericPolicy='Every numeric primitive is a separate finite binary64 operation with round-to-nearest ties-to-even; no fused multiply-add or reordered contraction. Constants, accumulator zeros, data, factor and base copies, products, sums, scales and proposals preserve floating words including negative zero. Display precision never feeds computation.',
        diagnosticPolicy='A prior zero centered-difference budget is scoped ONLY to initial adapter stage0, initialization0, eta=positive0.5, h=2^-12, rank1/alpha1 or rank2/alpha1 or2, after whole central and complete endpoint binding. Every A and B coordinate participates. Initial A endpoint factor words differ while losses coincide because B stays zero; B endpoint losses differ. Rank1/alpha2, both-zero, other eta and later stages receive no exact finite-difference verdict here.',
        computePolicy='Work fields count this source algorithm: once-only data preparation, actual readout evaluations and ordered losses, readout and factor-gradient contractions, materialization and simultaneous coordinate proposals. Final diagnostics add arithmetic but no optimizer steps. scaleDivisions includes the wrapper coefficient and one coefficient per adapter evaluation. These counts do not measure runtime or storage bytes.',
        provenance='Self-authored fixed inputs and target rules; actual two-step PRE from positive zeros using readonly IV55 mechanisms; exact final-PRE base copies; deterministic identity-row or both-zero factors; all ADAPT points result from actual saved proposals and complete evaluations. No hand-derived expected fraction is an implementation input.',
        rawFields=['rank', 'alpha', 'initialization', 'updates', 'eta'],
        parameterKeys=['W00', 'W01', 'W10', 'W11'], cohortKeys=['pre', 'adapt'],
        cohortLabels=['Actual pretraining from zero', 'Adapter on the actual frozen PRE2 base'],
        taskKeys=['PRE', 'ADAPT'], factorKeys=['A', 'B'],
        initializationLabels=['Identity rows in A; positive-zero B', 'Both factors positive zero: stalled'],
        dataFields=['x', 'phiPlus', 'phiMinus', 'preTarget0', 'preTarget1', 'adaptTarget0', 'adaptTarget1'],
        sampleKeys=['train0', 'train1', 'train2', 'train3', 'validation0', 'validation1', 'validation2', 'validation3'],
        forwardFields=['product00', 'product01', 'product10', 'product11', 'prediction0', 'prediction1'],
        lossFields=['target0', 'target1', 'error0', 'error1', 'square0', 'square1', 'half0', 'half1', 'sampleLoss'],
        datasetKeys=['training', 'validation'], reductionFields=['loss', 'oldSum', 'sum'],
        gradientRowFields=['error', 'feature', 'contribution', 'oldSum', 'sum'],
        preUpdateFields=['old', 'mathematical', 'effective', 'enabled', 'delta', 'proposed', 'committed'],
        contractionFields=['product', 'oldSum', 'sum'],
        factorUpdateFields=['old', 'gradient', 'delta', 'proposed', 'committed'],
        stageFields=['trainHalfMSE', 'validationHalfMSE', 'diagnosticOnly', 'hasNextUpdate'],
        integerValuePolicy='All masks are int32 with precision0. Mixed float tables use integer VALUE roles only for pre Update.enabled and every Stats.diagnosticOnly/hasNextUpdate. Rank, alpha, initialization, requested-update counts, indices, dimensions and work counts are VALUE roles; eta, scale, losses, data, arithmetic constants and all copied factor/base words are WORD roles. Pure floating tables retain every zero sign.',
    )


def public_frame(family, identifier, inputs, outputs):
    label, equation, explanation = PUBLIC_STEPS[family]
    return dict(id=identifier, label=label, equation=equation, explanation=explanation,
                inputs=inputs, outputs=outputs)


def public_tensor(family, identifier, shape, values):
    axes, provenance = PUBLIC_TENSORS[family]
    # All new tables are WORD tables except the final two Stats selectors.
    values = [int(item) if family in ('preStats', 'adaptStats') and index >= 2
              else binary64(item) for index, item in enumerate(values)]
    return dict(id=identifier, shape=list(shape), axes=list(axes), dtype='float64',
                values=values, provenance=provenance, precision=8)


def public_lora(evidence, rows, prefix):
    """Own factor evidence -> adopted thirteen-field return and full fresh trace."""
    rank, steps = evidence['rank'], []
    for item in evidence['materialization']:
        coordinate = item['coordinate']
        inputs = dict(coordinate=coordinate, output=item['output'], feature=item['feature'],
                      rank=rank, alpha=evidence['alpha'], scale=evidence['scale'],
                      base=item['base'], initialSum=0.0)
        outputs = dict(scale=evidence['scale']) if coordinate == 0 else {}
        for term in item['terms']:
            k = term['index']
            inputs.update({f'b{k}': term['B'], f'a{k}': term['A']})
            outputs.update({f'product{k}': term['product'], f'sum{k}': term['sum']})
        outputs.update(product=item['product'], delta=item['delta'], weight=item['weight'])
        steps.append(public_frame('materialize', f'{prefix}_materialize_{coordinate}', inputs, outputs))
    readout, readout_steps = _t.public_evaluation(evidence['readout'], rows, 1, prefix+'_readout')
    steps.extend(readout_steps)
    contraction_rows = {}
    for factor in ('A', 'B'):
        records = []
        for item in evidence['contraction'+factor]['coordinates']:
            coordinate = item['coordinate']
            if factor == 'A':
                inputs = dict(coordinate=coordinate, k=item['row'], feature=item['column'],
                              scale=item['scale'], initialSum=0.0)
            else:
                inputs = dict(coordinate=coordinate, output=item['row'], k=item['column'],
                              scale=item['scale'], initialSum=0.0)
            outputs = {}
            for term in item['terms']:
                index = term['index']
                left, right = ('b', 'g') if factor == 'A' else ('g', 'a')
                inputs.update({left+str(index): term['left'], right+str(index): term['right']})
                outputs.update({f'product{index}': term['product'], f'sum{index}': term['sum']})
                records.extend([term['product'], term['old'], term['sum']])
            outputs.update(contraction=item['contraction'], gradient=item['gradient'])
            steps.append(public_frame('gradient'+factor, f'{prefix}_gradient{factor}_{coordinate}', inputs, outputs))
        contraction_rows[factor] = records
    product_rows = [term[key] for item in evidence['materialization'] for term in item['terms']
                    for key in ('product', 'old', 'sum')]
    tensors = [
        public_tensor('Base', prefix+'_Base', [2, 2], evidence['base']),
        public_tensor('A', prefix+'_A', [rank, 2], evidence['A']),
        public_tensor('B', prefix+'_B', [2, rank], evidence['B']),
        public_tensor('ProductRows', prefix+'_ProductRows', [2, 2, rank, 3], product_rows),
        public_tensor('Product', prefix+'_Product', [2, 2], evidence['product']),
        public_tensor('Delta', prefix+'_Delta', [2, 2], evidence['delta']),
        public_tensor('Weights', prefix+'_Weights', [2, 2], evidence['weights']),
        *readout['tensors'],
        public_tensor('GradientRowsA', prefix+'_GradientRowsA', [rank, 2, 2, 3], contraction_rows['A']),
        public_tensor('GradientRowsB', prefix+'_GradientRowsB', [2, rank, 2, 3], contraction_rows['B']),
        public_tensor('GradientA', prefix+'_GradientA', [rank, 2], evidence['gradientA']),
        public_tensor('GradientB', prefix+'_GradientB', [2, rank], evidence['gradientB']),
    ]
    result = {key: list(evidence[key]) for key in ('base', 'A', 'B')}
    result.update(rank=rank, alpha=evidence['alpha'], scale=evidence['scale'])
    result.update({key: list(evidence[key]) for key in ('product', 'delta', 'weights')})
    result.update(readout=readout, gradientA=list(evidence['gradientA']),
                  gradientB=list(evidence['gradientB']), tensors=tensors)
    return result, steps


def public_factor_update(evidence, oldA, oldB, rank, prefix):
    steps, records = [], {'A': [], 'B': []}
    for item in evidence['coordinates']:
        name = 'A' if item['factor'] == 0 else 'B'
        inputs = {key: item[key] for key in ('factor', 'coordinate', 'old', 'gradient', 'eta')}
        outputs = {key: item[key] for key in ('delta', 'proposed', 'committed')}
        steps.append(public_frame('factorCoordinate', f"{prefix}_{name}_{item['coordinate']}", inputs, outputs))
        records[name].extend(item[key] for key in ('old', 'gradient', 'delta', 'proposed', 'committed'))
    inputs = _t.numbered('oldA', oldA)
    inputs.update(_t.numbered('oldB', oldB))
    outputs = _t.numbered('A', evidence['A'])
    outputs.update(_t.numbered('B', evidence['B']))
    steps.append(public_frame('factorCommit', prefix+'_commit', inputs, outputs))
    return steps, [public_tensor('UpdateA', prefix+'_UpdateA', [rank, 2, 5], records['A']),
                   public_tensor('UpdateB', prefix+'_UpdateB', [2, rank, 5], records['B'])]


def public_work(evidence):
    state = evidence['state']
    rank, updates = state['rank'], state['updates']
    adapter_stages = len(evidence['stages'])
    stage_count = len(evidence['pre']['stages'])+adapter_stages
    samples, contractions = 8*stage_count, 4*rank*adapter_stages
    return dict(
        featureMaps=8, featureNegations=8, featureMaxSelections=16,
        preTargetCopies=16, adaptTargetScalings=16, adaptTargetAdditions=16,
        preparedWeightCopies=4, pretrainingStages=3, adapterStages=adapter_stages, stageCount=stage_count,
        forwardSampleEvaluations=samples, forwardProducts=4*samples, forwardSums=2*samples,
        readoutGradientBatches=stage_count, readoutGradientContractions=4*stage_count,
        gradientRowContributions=4*stage_count, readoutGradientProducts=16*stage_count,
        readoutGradientAdditions=16*stage_count, readoutGradientDivisions=4*stage_count,
        preOptimizerBatches=2, preCoordinateUpdates=8,
        adapterEvaluations=adapter_stages, scaleDivisions=1+adapter_stages,
        materializationProducts=4*rank*adapter_stages, materializationAdditions=4*rank*adapter_stages,
        materializationScalings=4*adapter_stages, baseAdditions=4*adapter_stages,
        factorGradientContractions=contractions, factorGradientProducts=2*contractions,
        factorGradientAdditions=2*contractions, factorGradientScalings=contractions,
        adapterOptimizerBatches=updates, factorCoordinateUpdates=4*rank*updates,
        factorUpdateProducts=4*rank*updates, factorUpdateSubtractions=4*rank*updates,
        finalDiagnosticBatches=2, lossSampleEvaluations=samples, lossComponentErrors=2*samples,
        lossSquares=2*samples, lossHalfDivisions=2*samples, lossOutputSums=samples,
        orderedLossAdditions=samples, datasetMeanDivisions=2*stage_count)


def expected_fault(error):
    if error.stage == 'plain-object':
        reason = 'state must be a plain object.'
    elif error.stage == 'own-fields':
        reason = 'state must have exactly rank, alpha, initialization, updates, eta as own fields.'
    elif error.stage == 'finite-number':
        reason = error.field+' must be an actual finite number.'
    elif error.field in ('rank', 'alpha') and error.stage == 'integer-domain':
        reason = error.field+' must be an integer 1 or 2.'
    elif error.field == 'initialization' and error.stage == 'integer-domain':
        reason = 'initialization must be numeric 0 or 1.'
    elif error.field == 'updates' and error.stage == 'integer-domain':
        reason = 'updates must be an integer from 0 to 3.'
    elif error.field == 'eta' and error.stage == 'numeric-domain':
        reason = 'eta must be between 0 and 2.'
    else:
        raise error
    return dict(status='unavailable', code=error.code, reason=reason)


def expected_public(value):
    """Complete adopted IV56 projection from independent PRE/factor evidence."""
    try:
        state = lora_state(value)
    except SemanticFault as error:
        return expected_fault(error)
    evidence = mechanism(state)
    rows, base = evidence['data'], evidence['base']
    rank, alpha, updates = state['rank'], state['alpha'], state['updates']
    scale = primitive('/', float(alpha), float(rank))
    trainable = 4*rank
    setup = dict(adapterTrainableParameters=trainable, fullFineTuneParameters=4,
                 frozenBaseParameters=4, storedBaseAndFactors=4+trainable, structuralRankBound=rank,
                 scale=scale, fixedFeatures=2, outputsPerSample=2, trainSamples=4,
                 validationSamples=4, preUpdates=2, preEta=0.5)
    steps = [public_frame('setup', 'setup', dict(state), setup), *_t.public_data(rows, 'data')]
    tensors = [public_tensor('Data', 'Data', [8, 7], [item for row in rows for item in row])]
    steps.append(public_frame('preInitial', 'pre_initial', _t.numbered('source', [0.0]*4),
                              _t.numbered('weight', [0.0]*4)))
    tensors.append(public_tensor('preInitial', 'pre_InitialWeights', [2, 2], [0.0]*4))
    metrics, trajectory = [], []
    for stage, saved in enumerate(evidence['pre']['stages']):
        prefix = f'pre_stage_{stage}'
        evaluation, evaluated_steps = _t.public_evaluation(saved, rows, 0, prefix)
        steps.extend(evaluated_steps)
        train, validation = evaluation['trainHalfMSE'], evaluation['validationHalfMSE']
        diagnostic, following = int(stage == 2), int(stage < 2)
        tensors.extend(evaluation['tensors'])
        tensors.append(public_tensor('preStats', prefix+'_Stats', [4],
                                     [train, validation, diagnostic, following]))
        metrics.extend([train, validation])
        trajectory.extend(saved['weights'])
        inputs = dict(task=0, stage=stage, requestedUpdates=2)
        inputs.update(_t.numbered('weight', saved['weights']))
        inputs.update(trainHalfMSE=train, validationHalfMSE=validation)
        outputs = dict(trainHalfMSE=train, validationHalfMSE=validation,
                       diagnosticOnly=diagnostic, hasNextUpdate=following)
        steps.append(public_frame('preStats', prefix+'_stats', inputs, outputs))
        if following:
            update_steps, update_tensors = _t.public_update(evidence['pre']['transitions'][stage],
                                                           f'pre_update_{stage+1}')
            steps.extend(update_steps)
            tensors.extend(update_tensors)
    tensors.extend([public_tensor('preMetrics', 'pre_StageMetrics', [3, 2], metrics),
                    public_tensor('preWeights', 'pre_StageWeights', [3, 4], trajectory)])
    first, final = evidence['stages'][0], evidence['stages'][-1]
    inputs = dict(rank=rank, alpha=alpha, initialization=state['initialization'], scale=scale)
    inputs.update(_t.numbered('base', base))
    outputs = _t.numbered('base', base)
    outputs.update(_t.numbered('A', first['A']))
    outputs.update(_t.numbered('B', first['B']))
    steps.append(public_frame('adaptInitial', 'adapt_initial', inputs, outputs))
    tensors.extend([public_tensor('FrozenBase', 'FrozenBase', [2, 2], base),
                    public_tensor('initialA', 'adapt_InitialA', [rank, 2], first['A']),
                    public_tensor('initialB', 'adapt_InitialB', [2, rank], first['B'])])
    metrics, As, Bs, weights = [], [], [], []
    for stage, saved in enumerate(evidence['stages']):
        prefix = f'adapt_stage_{stage}'
        evaluation, evaluated_steps = public_lora(saved, rows, prefix)
        steps.extend(evaluated_steps)
        train, validation = evaluation['readout']['trainHalfMSE'], evaluation['readout']['validationHalfMSE']
        diagnostic, following = int(stage == updates), int(stage < updates)
        tensors.extend(evaluation['tensors'])
        tensors.append(public_tensor('adaptStats', prefix+'_Stats', [4],
                                     [train, validation, diagnostic, following]))
        metrics.extend([train, validation])
        As.extend(saved['A'])
        Bs.extend(saved['B'])
        weights.extend(saved['weights'])
        inputs = dict(stage=stage, requestedUpdates=updates, rank=rank, alpha=alpha,
                      initialization=state['initialization'], eta=state['eta'], scale=saved['scale'],
                      trainHalfMSE=train, validationHalfMSE=validation)
        outputs = dict(trainHalfMSE=train, validationHalfMSE=validation,
                       diagnosticOnly=diagnostic, hasNextUpdate=following)
        steps.append(public_frame('adaptStats', prefix+'_stats', inputs, outputs))
        if following:
            update_steps, update_tensors = public_factor_update(evidence['transitions'][stage],
                                                                saved['A'], saved['B'], rank,
                                                                f'adapt_update_{stage+1}')
            steps.extend(update_steps)
            tensors.extend(update_tensors)
    count = len(evidence['stages'])
    tensors.extend([public_tensor('adaptMetrics', 'adapt_StageMetrics', [count, 2], metrics),
                    public_tensor('stageA', 'adapt_StageA', [count, rank, 2], As),
                    public_tensor('stageB', 'adapt_StageB', [count, 2, rank], Bs),
                    public_tensor('adaptWeights', 'adapt_StageWeights', [count, 4], weights)])
    def mean(saved, split):
        return saved['reductions'][split]['mean']
    final_metrics = dict(adaptValidationLoss=mean(final['readout'], 'validation'),
                         adaptTrainLoss=mean(final['readout'], 'train'),
                         adapterTrainableParameters=trainable, structuralRankBound=rank)
    work = public_work(evidence)
    inputs = dict(state, scale=scale)
    inputs.update(final_metrics)
    inputs.update(work)
    steps.append(public_frame('finish', 'finish', inputs, dict(final_metrics, **work)))
    outputs = dict(final_metrics)
    outputs.update(state)
    outputs.update(scale=scale)
    outputs.update({key: setup[key] for key in ('fullFineTuneParameters', 'frozenBaseParameters',
                    'storedBaseAndFactors', 'fixedFeatures', 'outputsPerSample', 'trainSamples',
                    'validationSamples', 'preUpdates', 'preEta')})
    prepared = evidence['pre']['stages'][-1]
    outputs.update(pretrainingTrainLoss=mean(prepared, 'train'),
                   pretrainingValidationLoss=mean(prepared, 'validation'),
                   adaptInitialTrainLoss=mean(first['readout'], 'train'),
                   adaptInitialValidationLoss=mean(first['readout'], 'validation'))
    outputs.update(_t.numbered('baseWeight', base))
    outputs.update(_t.numbered('adaptWeight', final['weights']))
    outputs.update(work)
    outputs.update(frames=len(steps), tensorCount=len(tensors))
    for step in steps:
        for key, item in step['outputs'].items():
            alias = step['id']+'_'+key
            require(alias not in outputs, 'Independent IV56 public alias collision.')
            outputs[alias] = item
    return dict(status='defined', outputs=outputs, steps=steps, tensors=tensors, texts=public_texts(state))


def verify_public_record(value, actual_record):
    expected = expected_public(value)
    bit_exact(actual_record, expected, 'record')
    if expected['status'] == 'unavailable':
        return dict(status='verified-expected-fault', chapter='IV-56',
                    scope='complete-unavailable-record', code=expected['code'])
    return dict(status='verified', chapter='IV-56', scope='complete-ordered-public-record',
                frames=len(expected['steps']), tensors=len(expected['tensors']),
                outputs=len(expected['outputs']), texts=len(expected['texts']))


def expected_gradient_packet(value, actual_record, packet):
    """WHOLE supplied central FIRST; complete role projection for binding/attacks."""
    report = verify_public_record(value, actual_record)
    require(report['status'] == 'verified', 'A defined whole central record is required for V3.')
    require(type(packet) is dict and tuple(packet) == PACKET_KEYS, 'V3 ordered packet fields differ.')
    state = prior_scope(value, packet['stage'], packet['factor'], packet['coordinate'])
    factor, coordinate = int(packet['factor']), int(packet['coordinate'])
    bit_exact(packet['h'], rn(H), 'packet.h')
    tensors = {item['id']: item for item in actual_record['tensors']}
    # JSON integer spellings never weaken EXPECTED floating-copy WORD roles.
    base, A, B, ga, gb = [[binary64(item) for item in tensors['adapt_stage_0_'+suffix]['values']]
                         for suffix in ('Base', 'A', 'B', 'GradientA', 'GradientB')]
    data = [binary64(item) for item in tensors['Data']['values']]
    rows = [data[7*i:7*i+7] for i in range(8)]
    saved = mechanism(state)['stages'][0]
    for key, actual in (('base', base), ('A', A), ('B', B), ('gradientA', ga), ('gradientB', gb)):
        bit_exact(actual, saved[key], 'central.'+key)
    bit_exact(saved['scale'], binary64(actual_record['outputs']['scale']), 'central.scale')
    fresh_rows = _t.transfer_data(SignedGraph())
    bit_exact(rows, fresh_rows, 'central.data')
    expected = dict(stage=0, factor=factor, coordinate=coordinate, h=rn(H),
                    base=base, A=A, B=B, data=rows, dataSteps=_t.public_data(fresh_rows, 'v3Data'))
    for name, operation, prefix in (('plus', '+', 'v3Plus'), ('minus', '-', 'v3Minus')):
        a, b = list(A), list(B)
        selected = a if factor == 0 else b
        selected[coordinate] = primitive(operation, selected[coordinate], rn(H))
        internal = evaluate_lora(base, a, b, rows, state['rank'], state['alpha'], SignedGraph(), prefix)
        evaluation, steps = public_lora(internal, rows, prefix)
        expected[name] = dict(A=a, B=b, evaluation=evaluation, steps=steps)
    # Bind the actual endpoint TRAIN objectives before any FD arithmetic.
    for key in ('base', 'A', 'B', 'data', 'dataSteps', 'plus', 'minus'):
        bit_exact(packet[key], expected[key], 'packet.'+key)
    plus = binary64(packet['plus']['evaluation']['readout']['trainHalfMSE'])
    minus = binary64(packet['minus']['evaluation']['readout']['trainHalfMSE'])
    difference = primitive('-', plus, minus)
    denominator = primitive('*', 2.0, binary64(packet['h']))
    expected.update(difference=difference, denominator=denominator,
                    central=primitive('/', difference, denominator), gradient=(ga if factor == 0 else gb)[coordinate])
    return expected


def ordered_word(value):
    bits = int(word(value), 16)
    return bits ^ (0xffffffffffffffff if bits & 0x8000000000000000 else 0x8000000000000000)


def verify_gradient_packet(value, actual_record, packet):
    expected = expected_gradient_packet(value, actual_record, packet)
    bit_exact(packet, expected, 'packet')
    factor, coordinate = expected['factor'], expected['coordinate']
    selected = 'A' if factor == 0 else 'B'
    center = expected[selected][coordinate]
    plus, minus = [expected[name][selected][coordinate] for name in ('plus', 'minus')]
    require(rational(plus) == rational(center)+H and rational(minus) == rational(center)-H,
            'V3 parameters must be exact central +/- h.')
    require(ordered_word(minus) < ordered_word(center) < ordered_word(plus),
            'V3 parameter endpoint words must be distinct and ordered.')
    losses = [expected[name]['evaluation']['readout']['trainHalfMSE'] for name in ('plus', 'minus')]
    if factor == 0:
        bit_exact(losses[0], losses[1], 'flat A TRAIN losses intentionally coincide')
    else:
        require(word(losses[0]) != word(losses[1]), 'Nonflat B TRAIN loss endpoint words must differ.')
    state = lora_state(value)
    exact = exact_loss_gradient(expected['base'], expected['A'], expected['B'], state['rank'], state['alpha'], expected['data'])
    require(rational(expected['central']) == exact['gradient'+selected][coordinate]
            == rational(expected['gradient']), 'Scoped exact-real factor derivative identity failed.')
    bit_exact(expected['central'], expected['gradient'], 'PRIOR scoped zero WORD condition')
    # LAST: prior <36-bit endpoint/<34-bit gradient proof applies only in this scope.
    return dict(status='verified-gradient', chapter='IV-56', scope='complete-central-and-endpoint-records',
                stage=0, factor=factor, coordinate=coordinate, truncation=0, rounding=0, residual=0)


# Mathematical API spellings only: evidence returns are not producer serializers.
loraState, evaluateLora, loraSGD = lora_state, evaluate_lora, lora_sgd
DEFAULT_IV56 = DEFAULT_STATE


def expect_semantic(query, code, field, stage):
    try:
        query()
    except SemanticFault as error:
        assert (error.code, error.field, error.stage) == (code, field, stage)
    else:
        raise AssertionError('Expected semantic guard did not fire: '+field+'/'+stage)


def check_raw_guards():
    """Own56 guards, including paired errors that distinguish precedence."""
    assert __debug__, 'Assertions must be enabled.'
    expect_semantic(lambda: lora_state(None), 'INVALID_INPUT', 'state', 'plain-object')
    expect_semantic(lambda: lora_state({}), 'INVALID_INPUT', 'state', 'own-fields')
    for field in FIELDS:
        for invalid in (True, None, '1', float('nan'), float('inf')):
            expect_semantic(lambda: lora_state(dict(DEFAULT_STATE, **{field: invalid})),
                            'NONFINITE', field, 'finite-number')
    for field, invalid in (('rank', 0), ('alpha', 3), ('initialization', 2), ('updates', 4)):
        expect_semantic(lambda: lora_state(dict(DEFAULT_STATE, **{field: invalid})),
                        'INVALID_INPUT', field, 'integer-domain')
    for eta in (-1, 3):
        expect_semantic(lambda: lora_state(dict(DEFAULT_STATE, eta=eta)),
                        'INVALID_INPUT', 'eta', 'numeric-domain')
    expect_semantic(lambda: lora_state(dict(DEFAULT_STATE, rank=0, eta=float('nan'))),
                    'NONFINITE', 'eta', 'finite-number')
    expect_semantic(lambda: lora_state(dict(DEFAULT_STATE, alpha=0, updates=float('inf'))),
                    'NONFINITE', 'updates', 'finite-number')
    for eta in (0.0, -0.0):
        bit_exact(lora_state(dict(DEFAULT_STATE, eta=eta))['eta'], eta)
    assert lora_state(dict(DEFAULT_STATE, rank=2.0, alpha=2.0))['rank'] == 2


def check_helper_guards():
    assert __debug__, 'Assertions must be enabled.'
    rows = _t.transfer_data(SignedGraph())
    base, A, B = [0.0]*4, [1.0, 0.0], [0.0, 0.0]
    def query(base_arg=base, a_arg=A, b_arg=B, data_arg=rows, rank=1, alpha=1):
        return evaluate_lora(base_arg, a_arg, b_arg, data_arg, rank, alpha, SignedGraph(), 'guard')
    # Rank selector wins even over malformed arrays/nonfinite alpha.
    expect_semantic(lambda: query(base_arg=None, rank=0, alpha=float('nan')),
                    'INVALID_INPUT', 'rank', 'integer-domain')
    expect_semantic(lambda: query(base_arg=None, rank=float('nan')),
                    'NONFINITE', 'rank', 'finite-number')
    expect_semantic(lambda: query(base_arg=[float('nan')]*4, a_arg=[]),
                    'INVALID_INPUT', 'A', 'dense-shape')
    expect_semantic(lambda: query(base_arg=[float('nan')]*4, data_arg=[[]]*8),
                    'INVALID_INPUT', 'data', 'dense-shape')
    expect_semantic(lambda: query(b_arg=[float('nan'), 0.0], alpha=3),
                    'NONFINITE', 'B', 'finite-number')
    expect_semantic(lambda: query(data_arg=None), 'INVALID_INPUT', 'data', 'dense-shape')
    expect_semantic(lambda: query(alpha=float('nan')), 'NONFINITE', 'alpha', 'finite-number')
    expect_semantic(lambda: query(alpha=3), 'INVALID_INPUT', 'alpha', 'integer-domain')
    def update(a=A, b=B, ga=B, gb=B, rank=1, eta=0.5):
        return lora_sgd(a, b, ga, gb, rank, eta, SignedGraph(), 'guard')
    expect_semantic(lambda: update(a=None, rank=3, eta=float('nan')),
                    'INVALID_INPUT', 'rank', 'integer-domain')
    expect_semantic(lambda: update(a=[float('nan'), 0.0], gb=[]),
                    'INVALID_INPUT', 'gradientB', 'dense-shape')
    expect_semantic(lambda: update(gb=[float('nan'), 0.0], eta=3),
                    'NONFINITE', 'gradientB', 'finite-number')
    expect_semantic(lambda: update(eta=3), 'INVALID_INPUT', 'eta', 'numeric-domain')
    # A finite operand can overflow during the ACTUAL materialization operation.
    expect_semantic(lambda: query(a_arg=[1e308, 0.0], b_arg=[1e308, 0.0]),
                    'NONFINITE', 'primitive', 'binary64-overflow')
    for error_type in (RuntimeError, ValueError, TypeError, AssertionError):
        class Observer:
            def save(self, *unused):
                raise error_type('Unknown observer failure')
        try:
            evaluate_lora(base, A, B, rows, 1, 1, Observer(), 'unknown')
        except error_type as error:
            assert str(error) == 'Unknown observer failure'
        else:
            raise AssertionError('Observer failure was swallowed.')


def check_hand_anchors(fixture):
    """Use manual fractions as expectations, never as mechanism inputs."""
    assert __debug__, 'Assertions must be enabled.'
    q = lambda pair: Q(*pair)
    for case in fixture['first']:
        state = dict(DEFAULT_STATE, rank=case['rank'], alpha=case['alpha'])
        evidence = mechanism(state)
        start, end = evidence['stages']
        assert len(evidence['pre']['stages']) == 3 and len(evidence['pre']['transitions']) == 2
        for index, saved in enumerate(evidence['pre']['stages']):
            assert rational(saved['weights'][0]) == q(fixture['preDiagonal'][index])
            assert rational(saved['weights'][3]) == q(fixture['preDiagonal'][index])
            assert list(map(rational, saved['weights'][1:3])) == [Q(0), Q(0)]
            assert rational(saved['reductions']['train']['mean']) == q(fixture['preTrainLoss'][index])
            assert rational(saved['reductions']['validation']['mean']) == q(fixture['preValidationLoss'][index])
        assert list(map(rational, evidence['base'])) == list(map(q, fixture['base']))
        assert list(map(rational, start['readout']['mathematicalGradient'])) == list(map(q, fixture['initialGradientW']))
        assert list(map(rational, start['gradientB'])) == list(map(q, case['gradientB']))
        assert all(word(number) == fixture['words']['positiveZero'] for number in start['gradientA'])
        assert rational(start['scale']) == q(case['scale'])
        for name in ('A', 'B', 'delta', 'weights'):
            assert list(map(rational, end[name])) == list(map(q, case[name]))
        for split, key in (('train', 'trainLoss'), ('validation', 'validationLoss')):
            actual = rational(end['readout']['reductions'][split]['mean'])
            assert actual == q(case[key])
        assert rational(start['readout']['reductions']['train']['mean']) == q(fixture['initialTrainLoss'])
        assert rational(start['readout']['reductions']['validation']['mean']) == q(fixture['initialValidationLoss'])
        assert q(case['trainLoss'])/q(fixture['initialTrainLoss']) == q(case['trainLossRatio'])
        # Actual dyadic first states: compare all real-expression contractions too.
        for saved in (start, end):
            exact = exact_loss_gradient(saved['base'], saved['A'], saved['B'], case['rank'],
                                        case['alpha'], evidence['data'])
            for factor in ('A', 'B'):
                assert list(map(rational, saved['gradient'+factor])) == exact['gradient'+factor]
        transition = evidence['transitions'][0]
        bit_exact(transition['A'], start['A'], 'simultaneous first A')
        assert transition['A'] is not start['A'] and transition['B'] is not start['B']
        bit_exact(end['base'], evidence['base'], 'frozen base')
        # Reuse accepted IV55 serializers only on the actual readout evidence.
        readout, steps = _t.public_evaluation(end['readout'], evidence['data'], 1, 'readout')
        assert tuple(readout) == ('weights', 'predictions', 'trainHalfMSE', 'validationHalfMSE',
                                  'mathematicalGradient', 'effectiveGradient', 'mask', 'tensors')
        assert len(readout['tensors']) == 10 and len(steps) == 23
    counts = fixture['counts']
    assert counts['full'] == 2*2 == counts['frozenBase']
    assert counts['rank1Factors'] == 1*(2+2) == counts['full']
    assert counts['rank2Factors'] == 2*(2+2) > counts['full']
    assert counts['analyticalFull'] == counts['analyticalWidth']**2
    assert counts['analyticalFactors'] == 2*counts['analyticalWidth']*counts['analyticalRank']
    assert counts['analyticalFull'] == counts['analyticalRatio']*counts['analyticalFactors']


def check_stall_and_words():
    assert __debug__, 'Assertions must be enabled.'
    for rank in (1, 2):
        for alpha in (1, 2):
            for eta in (0.5, 0.0, -0.0):
                evidence = mechanism(dict(DEFAULT_STATE, rank=rank, alpha=alpha,
                                          initialization=1, updates=3, eta=eta))
                assert len(evidence['stages']) == 4 and len(evidence['transitions']) == 3
                for saved in evidence['stages']:
                    assert any(value != 0 for value in saved['readout']['mathematicalGradient'])
                    for name in ('A', 'B', 'gradientA', 'gradientB'):
                        assert all(word(value) == '0000000000000000' for value in saved[name])
                    bit_exact(saved['weights'], evidence['base'], 'both-zero frozen materialization')
    graph = SignedGraph()
    result = lora_sgd([-0.0, 0.0], [0.0, -0.0], [1.0, -1.0], [1.0, -1.0],
                      1, -0.0, graph, 'negativeZeroEta')
    assert [word(item['delta']) for item in result['coordinates']] == [
        '8000000000000000', '0000000000000000', '8000000000000000', '0000000000000000']
    # Scaling after contraction matters even for allowed c2 under underflow.
    tiny = rn(Q(1, 1 << 1074))
    contraction = factor_contraction([1.0, 0.0], [tiny, 0.0], [0.5, 0.0, 0.0, 0.0],
                                     1, 2.0, 'A', SignedGraph(), 'postScale')
    assert word(contraction['values'][0]) == '0000000000000000'
    moved_scale = primitive('*', primitive('*', 2.0, tiny), 0.5)
    assert word(moved_scale) == '0000000000000001'


def check_rank_counterexample(fixture):
    assert __debug__, 'Assertions must be enabled.'
    epsilon = Q(*fixture['rankCounterexample']['epsilon'])
    factors = [rn(Q(1)), rn(Q(1)+epsilon)]
    rows = _t.transfer_data(SignedGraph())
    actual = evaluate_lora([0.0]*4, factors, factors, rows, 1, 1,
                           SignedGraph(), 'separateRankCounterexample')
    rounded = actual['delta']
    bit_exact(rounded, [primitive('*', left, right) for left in factors for right in factors])
    assert rational(rounded[3]) == Q(1)+2*epsilon
    exact_stored_det = rational(rounded[0])*rational(rounded[3])-rational(rounded[1])*rational(rounded[2])
    assert exact_stored_det == Q(*fixture['rankCounterexample']['exactRoundedDeterminant']) == -epsilon**2
    exact_ideal_det = Q(1)*(Q(1)+epsilon)**2-(Q(1)+epsilon)**2
    assert exact_ideal_det == 0 and exact_stored_det != 0
    naive = primitive('-', primitive('*', rounded[0], rounded[3]),
                       primitive('*', rounded[1], rounded[2]))
    assert word(naive) == fixture['rankCounterexample']['naiveRoundedDeterminantWord']


def check_exact_operations(operations):
    """No tolerance: inductive exactness of every RN arithmetic operation."""
    for operation in operations:
        kind = operation['kind']
        if kind in ('+', '-', '*', '/'):
            left, right = map(rational, operation['inputs'])
            if kind == '+':
                exact = left+right
            elif kind == '-':
                exact = left-right
            elif kind == '*':
                exact = left*right
            else:
                exact = left/right
            assert rational(operation['output']) == exact, operation['id']


def check_prior_mechanisms(fixture):
    """Independent mathematical/check source only, never a producer V3 verdict."""
    assert __debug__, 'Assertions must be enabled.'
    bit_exact(rn(H), rn(Q(*fixture['prior']['h'])))
    for rank, alpha in fixture['prior']['rankAlpha']:
        for updates in (0, 3):
            state = dict(DEFAULT_STATE, rank=rank, alpha=alpha, updates=updates)
            for factor in (0, 1):
                for coordinate in range(2*rank):
                    witness = prior_mechanism(state, factor, coordinate)
                    saved = witness['central']['stages'][0]
                    selected = 'A' if factor == 0 else 'B'
                    central_value = saved[selected][coordinate]
                    expected_words = ('onePlusH', 'oneMinusH') if central_value == 1.0 else ('zeroPlusH', 'zeroMinusH')
                    exact = exact_loss_gradient(saved['base'], saved['A'], saved['B'], rank, alpha,
                                                witness['central']['data'])
                    assert rational(witness['derivative']) == exact['gradient'+selected][coordinate]
                    bit_exact(witness['derivative'], witness['gradient'], 'independent PRIOR WORD identity')
                    prefix_scope = ('data.', 'pre.', 'frozenBase.', 'initial.', 'adapt.stage0.')
                    check_exact_operations([op for op in witness['central']['operations']
                                            if op['id'].startswith(prefix_scope)])
                    losses = []
                    for name, word_key, sign in zip(('plus', 'minus'), expected_words, (1, -1)):
                        endpoint = witness['endpoints'][name]
                        evaluation = endpoint['evaluation']
                        actual = evaluation[selected][coordinate]
                        assert word(actual) == fixture['words'][word_key]
                        assert rational(actual) == rational(central_value)+sign*H
                        bit_exact(evaluation['base'], saved['base'])
                        other = 'B' if factor == 0 else 'A'
                        bit_exact(evaluation[other], saved[other])
                        check_exact_operations(endpoint['operations'])
                        endpoint_exact = exact_loss_gradient(evaluation['base'], evaluation['A'], evaluation['B'],
                                                            rank, alpha, witness['central']['data'])
                        for split in ('train', 'validation'):
                            assert rational(evaluation['readout']['reductions'][split]['mean']) == endpoint_exact[split]
                        for f in ('A', 'B'):
                            assert list(map(rational, evaluation['gradient'+f])) == endpoint_exact['gradient'+f]
                        losses.append(evaluation['readout']['reductions']['train']['mean'])
                    if factor == 0:
                        bit_exact(losses[0], losses[1], 'flat A losses intentionally coincide')
                        assert word(witness['derivative']) == fixture['words']['positiveZero']
                    else:
                        assert word(losses[0]) != word(losses[1])
    for changed in (dict(DEFAULT_STATE, alpha=2), dict(DEFAULT_STATE, initialization=1),
                    dict(DEFAULT_STATE, eta=-0.0), dict(DEFAULT_STATE, eta=0.25)):
        try:
            prior_scope(changed, 0, 0, 0)
        except Fault as error:
            assert error.code == 'OUTSIDE_PRIOR_SCOPE'
        else:
            raise AssertionError('Out-of-scope FD cohort accepted.')
    expect_semantic(lambda: prior_scope(DEFAULT_STATE, 1, 0, 0),
                    'INVALID_INPUT', 'stage', 'integer-domain')


def check_public_schema(fixture):
    """Own projection/guard invariants; no generated public fixture or producer."""
    assert __debug__, 'Assertions must be enabled.'
    for rank in (1, 2):
        for alpha in (1, 2):
            for initialization in (0, 1):
                for updates in (0, 1, 2, 3):
                    for eta in (0.5, 0.0, -0.0, 2.0):
                        state = dict(DEFAULT_STATE, rank=rank, alpha=alpha,
                                     initialization=initialization, updates=updates, eta=eta)
                        record = expected_public(state)
                        assert tuple(record) == ('status', 'outputs', 'steps', 'tensors', 'texts')
                        assert len(record['steps']) == 122+4*rank+updates*(29+8*rank)
                        assert len(record['tensors']) == 68+24*updates
                        assert len(record['outputs']) == 892+36*rank+updates*(171+48*rank)
                        assert len(record['texts']) == 38
                        assert sum(type(item) is str for item in record['texts'].values()) == 20
                        assert sum(type(item) is list for item in record['texts'].values()) == 18
                        assert len(public_work(mechanism(state))) == 43
                        aliases = []
                        for step in record['steps']:
                            assert tuple(step) == ('id', 'label', 'equation', 'explanation', 'inputs', 'outputs')
                            for key, item in step['outputs'].items():
                                alias = step['id']+'_'+key
                                aliases.append(alias)
                                bit_exact(record['outputs'][alias], item, 'alias.'+alias)
                        assert len(aliases) == len(set(aliases))
                        assert list(record['outputs'])[76:] == aliases
                        for tensor in record['tensors']:
                            assert tuple(tensor) == ('id', 'shape', 'axes', 'dtype', 'values', 'provenance', 'precision')
                            assert len(tensor['shape']) == len(tensor['axes'])
                            assert all(0 < axis <= 64 for axis in tensor['shape'])
                            assert len(tensor['values']) <= 4096
                            if tensor['id'].endswith('_Mask'):
                                assert tensor['dtype'] == 'int32' and tensor['precision'] == 0
                                assert all(type(item) is int for item in tensor['values'])
                            elif tensor['id'].endswith('_Stats'):
                                assert [type(item) for item in tensor['values']] == [float, float, int, int]
                            elif tensor['id'].startswith('pre_update_') and tensor['id'].endswith('_Update'):
                                assert all(type(item) is (int if index % 7 == 3 else float)
                                           for index, item in enumerate(tensor['values']))
                            else:
                                assert all(type(item) is float for item in tensor['values'])
                        for stage in range(updates+1):
                            identifier = f'adapt_stage_{stage}_materialize_0'
                            first = next(step for step in record['steps'] if step['id'] == identifier)
                            assert next(iter(first['outputs'])) == 'scale'
                            bit_exact(first['outputs']['scale'], primitive('/', float(alpha), float(rank)))
    # Explicitly author known faults and ALL-finite-before-domain precedence.
    cases = [(None, 'INVALID_INPUT', 'state must be a plain object.'),
             ({}, 'INVALID_INPUT', 'state must have exactly rank, alpha, initialization, updates, eta as own fields.'),
             (dict(DEFAULT_STATE, rank=0), 'INVALID_INPUT', 'rank must be an integer 1 or 2.'),
             (dict(DEFAULT_STATE, alpha=3), 'INVALID_INPUT', 'alpha must be an integer 1 or 2.'),
             (dict(DEFAULT_STATE, initialization=2), 'INVALID_INPUT', 'initialization must be numeric 0 or 1.'),
             (dict(DEFAULT_STATE, updates=4), 'INVALID_INPUT', 'updates must be an integer from 0 to 3.'),
             (dict(DEFAULT_STATE, eta=-1), 'INVALID_INPUT', 'eta must be between 0 and 2.'),
             (dict(DEFAULT_STATE, rank=0, eta=float('nan')), 'NONFINITE', 'eta must be an actual finite number.')]
    for value, code, reason in cases:
        bit_exact(expected_public(value), dict(status='unavailable', code=code, reason=reason))
    # Full endpoint projection is independently checked; these are not actual-input hooks.
    for rank, alpha in fixture['prior']['rankAlpha']:
        evidence = mechanism(dict(DEFAULT_STATE, rank=rank, alpha=alpha, updates=0))
        for factor in (0, 1):
            for coordinate in range(2*rank):
                witness = prior_mechanism(evidence['state'], factor, coordinate)
                for name, prefix in (('plus', 'v3Plus'), ('minus', 'v3Minus')):
                    result, steps = public_lora(witness['endpoints'][name]['evaluation'], evidence['data'], prefix)
                    assert tuple(result) == ('base', 'A', 'B', 'rank', 'alpha', 'scale', 'product',
                                             'delta', 'weights', 'readout', 'gradientA', 'gradientB', 'tensors')
                    assert tuple(result['readout']) == ('weights', 'predictions', 'trainHalfMSE',
                            'validationHalfMSE', 'mathematicalGradient', 'effectiveGradient', 'mask', 'tensors')
                    assert len(result['tensors']) == 21 and len(result['readout']['tensors']) == 10
                    assert len(steps) == 27+4*rank
                    assert sum(len(step['outputs']) for step in steps) == 167+32*rank
                    assert steps[0]['outputs']['scale'] == result['scale']
    default = fixture['publicInventory']['default']
    assert default == dict(frames=163, tensors=92, outputs=1147)
    assert fixture['publicInventory']['maximum'] == dict(frames=265, tensors=140, outputs=1765)
