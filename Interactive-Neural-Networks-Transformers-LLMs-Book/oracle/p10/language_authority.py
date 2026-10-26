"""Independent p10a Fraction polynomials / Decimal exponential authority; UNRUN.

No production/reference imports. Time/class pairs are indexed directly from the
signed state, not from a generation/teacher-forcing recurrence. Record binding
is separate from this mathematical authority and follows the owner-adopted schema.
"""
from decimal import Decimal, localcontext, ROUND_HALF_EVEN
from fractions import Fraction
from pathlib import Path
import json
import math
import sys

D = Decimal
PUBLIC = (97, 98, 512)
PARAMETERS = ('e00', 'e01', 'e10', 'e11', 'u00', 'u01', 'u02', 'u10', 'u11', 'u12', 'b0', 'b1', 'b2')
PRECISION = 90
# Assumptions and conditioned comparison budgets were declared BEFORE execution.
UNIT = D("1.1102230246251565404236316680908203125e-16")
FACTOR = 4096


class Fault(ValueError):
    def __init__(self, code, reason):
        super().__init__(reason)
        self.code = code


def high_precision(function):
    def run(*args, **kwargs):
        with localcontext() as context:
            context.prec = PRECISION
            context.rounding = ROUND_HALF_EVEN
            return function(*args, **kwargs)
    return run


def defaults(chapter):
    path = Path(__file__).resolve().parents[2] / f'fixtures/p10/iv{chapter}.json'
    return json.loads(path.read_text(encoding='utf-8'))['defaultState']


def validate(chapter, state):
    keys = tuple(defaults(chapter))
    if type(state) is not dict or len(state) != len(keys) or set(state) != set(keys):
        raise Fault('INVALID_INPUT', 'Provide exactly the chapter own plain numeric fields.')
    for key in keys:
        value = state[key]
        if type(value) not in (int, float):
            raise Fault('NONFINITE', f'{key} must be a finite number.')
        try:
            finite = math.isfinite(value)
        except OverflowError:
            finite = False
        if not finite:
            raise Fault('NONFINITE', f'{key} must be finite and representable as binary64.')
        if key in PARAMETERS:
            bound = 4 if key.startswith('b') else 2
            allowed = -bound <= value <= bound
        elif key.startswith('z'):
            allowed = -40 <= value <= 40
        elif key == 'T':
            allowed = value in (1, 2, 3)
        elif key.startswith('x'):
            allowed = value in (97, 98)
        elif key.startswith('s'):
            allowed = value in (97, 98, 512, 768)
        elif key.startswith('y'):
            allowed = value in PUBLIC
        else:
            allowed = value in (0, 1)
        if not allowed:
            raise Fault('INVALID_INPUT', f'{key} is outside its signed domain.')
    # Preserve actual binary64 input values; rational arithmetic begins only here.
    result = {key: float(state[key]) for key in keys}
    if chapter == 41:
        slots = [int(result[f's{i}']) for i in range(4)]
        content = [v for v in slots if v != 768]
        if slots[0] not in (97, 98) or slots != content + [768] * (4-len(content)):
            raise Fault('INVALID_INPUT', 'Content must begin with a/b and PAD must be a contiguous tail.')
        if 512 in content and (content.count(512) != 1 or content[-1] != 512):
            raise Fault('INVALID_INPUT', 'An optional EOS appears once, last in the nonPAD prefix.')
    return result


def rational(value):
    return Fraction.from_float(float(value))


def decimal(value):
    if isinstance(value, Fraction):
        return D(value.numerator) / D(value.denominator)
    if type(value) is float:
        return D.from_float(value)
    return D(value)


def affine(state, public_id):
    """Exact two-term affine polynomial, independently indexed by class."""
    row = (97, 98).index(public_id)
    hidden = [rational(state[f'e{row}{k}']) for k in range(2)]
    products = [[hidden[k] * rational(state[f'u{k}{c}']) for k in range(2)] for c in range(3)]
    biases = [rational(state[f'b{c}']) for c in range(3)]
    logits = [sum(products[c], biases[c]) for c in range(3)]
    return dict(row=row, hidden=hidden, products=products, biases=biases, logits=logits)


@high_precision
def distribution(logits, target=None):
    """Truth from direct exp(z)/sum(exp(z)), independent of stable recurrence.

    The Decimal domain safely evaluates exp(±40). Shifted quantities are also
    derived for serialization, but never serve as the probability authority.
    """
    z = [decimal(v) for v in logits]
    direct = [v.exp() for v in z]
    partition = sum(direct, D(0))
    probabilities = [v / partition for v in direct]
    maximum = max(z)
    shifted = [v-maximum for v in z]
    terms = [v.exp() for v in shifted]
    denominator = sum(terms, D(0))
    log_denominator = denominator.ln()
    lse = partition.ln()
    winner = max(range(3), key=lambda c: (z[c], -c))
    result = dict(logits=z, maximum=maximum, shifted=shifted, terms=terms,
                  denominator=denominator, logDenominator=log_denominator,
                  lse=lse, probabilities=probabilities, winner=winner)
    if target is not None:
        c = PUBLIC.index(target)
        result.update(target=target, targetRow=c, targetLogit=z[c],
                      targetProbability=probabilities[c], nll=-probabilities[c].ln())
    return result


@high_precision
def mathematics(chapter, state):
    """One independent row per physical position; no production control flow."""
    s = validate(chapter, state)
    if chapter == 40:
        count = int(s['T'])
        tokens = [int(s[f'x{t}']) for t in range(count)]
        rows = []
        for t in range(count):
            a = affine(s, tokens[t])
            target = tokens[t+1] if t+1 < count else None
            rows.append(dict(position=t, affine=a, distribution=distribution(a['logits'], target)))
        factors = [r['distribution']['targetProbability'] for r in rows[:-1]]
        likelihood = math_product(factors)
        nll = sum((r['distribution']['nll'] for r in rows[:-1]), D(0))
        return dict(state=s, tokens=tokens, rows=rows, likelihood=likelihood, conditionalNLL=nll)
    if chapter == 41:
        slots = [int(s[f's{i}']) for i in range(4)]
        positions = [t for t in range(3) if slots[t+1] != 768]
        effective = [int(s[f'm{t}']) if t in positions else 0 for t in range(3)]
        if sum(effective) == 0:
            raise Fault('UNAVAILABLE', 'No valid target: effective mask count is zero; mean NLL and perplexity do not exist.')
        rows = []
        for t in positions:
            a = affine(s, slots[t])
            rows.append(dict(position=t, affine=a, distribution=distribution(a['logits'], slots[t+1])))
        losses = [effective[r['position']] * r['distribution']['nll'] for r in rows]
        total = sum(losses, D(0))
        mean = total / sum(effective)
        return dict(state=s, slots=slots, positions=positions, effective=effective, rows=rows,
                    validCount=sum(effective), lossSum=total, meanNLL=mean, perplexity=mean.exp())
    rows = [dict(position=t, distribution=distribution(
        [rational(s[f'z{t}{c}']) for c in range(3)], int(s[f'y{t}']))) for t in range(3)]
    weights = [int(s[f'm{t}']) for t in range(3)]
    count = sum(weights)
    if count == 0:
        raise Fault('UNAVAILABLE', 'No valid target: effective mask count is zero; mean NLL and perplexity do not exist.')
    total = sum((weights[t] * rows[t]['distribution']['nll'] for t in range(3)), D(0))
    mean = total / count
    gradient = [[D(weights[t]) / count * (rows[t]['distribution']['probabilities'][c] -
                  int(c == rows[t]['distribution']['targetRow'])) for c in range(3)] for t in range(3)]
    return dict(state=s, rows=rows, weights=weights, validCount=count,
                lossSum=total, meanNLL=mean, perplexity=mean.exp(), gradient=gradient)


def math_product(values):
    result = D(1)
    for value in values:
        result *= value
    return result


@high_precision
def affine_partials(chapter, state):
    """Analytic parameter derivatives of conditional sum(IV40)/mean(IV41)."""
    truth = mathematics(chapter, state)
    s = truth['state']
    partials = {key: D(0) for key in PARAMETERS}
    for row in truth['rows']:
        t, a, d = row['position'], row['affine'], row['distribution']
        if 'targetRow' not in d:
            continue
        weight = D(1) if chapter == 40 else D(truth['effective'][t]) / truth['validCount']
        g = [weight * (p-int(c == d['targetRow'])) for c, p in enumerate(d['probabilities'])]
        for c in range(3):
            partials[f'b{c}'] += g[c]
            for k in range(2):
                partials[f'u{k}{c}'] += g[c] * decimal(a['hidden'][k])
                partials[f'e{a["row"]}{k}'] += g[c] * decimal(rational(s[f'u{k}{c}']))
    return partials


def binary_product(a, b):
    """Independently round one exact Fraction product; retain signed zero."""
    value = float(rational(a) * rational(b))
    if value == 0:
        negative = (math.copysign(1.0, a) < 0) != (math.copysign(1.0, b) < 0)
        return math.copysign(0.0, -1.0 if negative else 1.0)
    return value


def binary_add(a, b):
    """Round one exact addition, including round-to-nearest zero rules."""
    value = float(rational(a) + rational(b))
    if value == 0 and a == 0 and b == 0 and math.copysign(1.0, a) < 0 and math.copysign(1.0, b) < 0:
        return -0.0
    return value


def computed_affine_logits(state, public_id):
    row = (97, 98).index(public_id)
    return [binary_add(binary_add(
        binary_product(state[f'e{row}0'], state[f'u0{c}']),
        binary_product(state[f'e{row}1'], state[f'u1{c}'])), state[f'b{c}']) for c in range(3)]


def computed_winner(chapter, state, position):
    """Discrete truth uses actual specified binary64 logits, never rounded P."""
    if chapter == 42:
        logits = [state[f'z{position}{c}'] for c in range(3)]
    else:
        key = f'x{position}' if chapter == 40 else f's{position}'
        logits = computed_affine_logits(state, int(state[key]))
    return max(range(3), key=lambda c: (logits[c], -c))


def real(value, scale, relative=False, exact=False):
    v = decimal(value)
    error = D(0) if exact else FACTOR * UNIT * ((1+scale)*abs(v) if relative else 1+2*scale+abs(v))
    return dict(value=str(v), error=str(error))


def step(identity, inputs, outputs):
    # Independent narrative may differ; all numerical fields/order are binding.
    return dict(id=identity, label=f'Independent {identity}', equation='Signed p10a identity',
                explanation='Exact rational operands and independently indexed high-precision truth.',
                inputs=inputs, outputs=outputs)


def tensor(identity, shape, axes, values, provenance, integer=False):
    return dict(id=identity, shape=shape, axes=axes, dtype='int32' if integer else 'float64',
                values=values, provenance=provenance, precision=0 if integer else 8)


def common_tensors(chapter, s, scale):
    raw = lambda v: real(v, scale, exact=True)
    result = [tensor('ClassIDs', [3], ['Class'], list(PUBLIC),
                     'Compact prediction class c=0,1,2 maps to public ID a=97,b=98,EOS=512; PAD is excluded.', True)]
    if chapter != 42:
        result += [
            tensor('EmbeddingIDs', [2], ['Content'], [97,98], 'Embedding row r=0,1 maps only to a=97,b=98; EOS is never an active input.', True),
            tensor('E', [2,2], ['Content','Feature'], [raw(s[k]) for k in ('e00','e01','e10','e11')], 'All four editable content embedding entries; no EOS or PAD row.'),
            tensor('U', [2,3], ['Feature','Class'], [raw(s[k]) for k in ('u00','u01','u02','u10','u11','u12')], 'All six editable output weights; feature-last h[2] times U[2,3].'),
            tensor('Bias', [3], ['Class'], [raw(s[f'b{c}']) for c in range(3)], 'All three editable output biases, added after the two-product sum.'),
        ]
    return result


def distribution_steps(chapter, row, s, scale):
    t, d = row['position'], row['distribution']
    r = lambda v: real(v, scale)
    p = lambda v: real(v, scale, relative=True)
    raw = lambda v: real(v, scale, exact=True)
    steps = []
    prefix = f'row_{t}'
    if chapter != 42:
        a = row['affine']
        public_id = int(s[f'{"x" if chapter == 40 else "s"}{t}'])
        h0, h1 = a['hidden']
        steps.append(step(f'{prefix}_input', dict(t=t, publicID=public_id),
                          dict(inputRow=a['row'], receptiveStart=t, receptiveEnd=t, h0=raw(h0), h1=raw(h1))))
        for c in range(3):
            product0, product1 = a['products'][c]
            steps.append(step(f'{prefix}_affine_{c}',
                              dict(c=c,h0=raw(h0),h1=raw(h1),u0=raw(s[f'u0{c}']),u1=raw(s[f'u1{c}']),bias=raw(s[f'b{c}'])),
                              dict(product0=p(product0),product1=p(product1),sum=r(product0+product1),logit=r(a['logits'][c]))))
    else:
        z = {f'z{c}':raw(s[f'z{t}{c}']) for c in range(3)}
        steps.append(step(f'{prefix}_logits', dict(t=t,**z), dict(z)))
    steps.append(step(f'{prefix}_max', {f'z{c}':r(d['logits'][c]) for c in range(3)},dict(max=r(d['maximum']))))
    for c in range(3):
        steps.append(step(f'{prefix}_exp_{c}',dict(c=c,logit=r(d['logits'][c]),max=r(d['maximum'])),
                          dict(shifted=r(d['shifted'][c]),term=p(d['terms'][c]))))
    steps.append(step(f'{prefix}_normalize',dict(term0=p(d['terms'][0]),term1=p(d['terms'][1]),term2=p(d['terms'][2]),max=r(d['maximum'])),
                      dict(denominator=p(d['denominator']),logS=r(d['logDenominator']),lse=r(d['lse']))))
    for c in range(3):
        steps.append(step(f'{prefix}_probability_{c}',dict(c=c,term=p(d['terms'][c]),denominator=p(d['denominator'])),
                          dict(probability=p(d['probabilities'][c]))))
    winner = computed_winner(chapter,s,t)
    d['winner'] = winner
    steps.append(step(f'{prefix}_argmax',{f'z{c}':r(d['logits'][c]) for c in range(3)},
                      dict(nextRow=winner,nextID=PUBLIC[winner],nextProbability=p(d['probabilities'][winner]))))
    return steps


def loss_step(row, weight, scale):
    d, t = row['distribution'], row['position']
    r = lambda v: real(v, scale)
    p = lambda v: real(v, scale, relative=True)
    return step(f'row_{t}_target', dict(targetID=d['target'],targetRow=d['targetRow'],targetLogit=r(d['targetLogit']),
                max=r(d['maximum']),logS=r(d['logDenominator']),probability=p(d['targetProbability']),weight=weight),
                dict(gap=r(d['maximum']-d['targetLogit']),nll=r(d['nll']),contribution=r(weight*d['nll']) if weight else 0))


def distribution_tensors(rows, axis, scale):
    n = len(rows)
    r = lambda v: real(v, scale)
    p = lambda v: real(v, scale, relative=True)
    ds = [row['distribution'] for row in rows]
    return [
        tensor('Logits',[n,3],[axis,'Class'],[r(z) for d in ds for z in d['logits']], 'Actual pre-softmax logits in compact a,b,EOS class order.'),
        tensor('Shifted',[n,3],[axis,'Class'],[r(z) for d in ds for z in d['shifted']], "Each saved logit minus that row's maximum."),
        tensor('Terms',[n,3],[axis,'Class'],[p(z) for d in ds for z in d['terms']], 'exp(Shifted), from the shared stableSoftmax; no masked classes.'),
        tensor('Max',[n],[axis],[r(d['maximum']) for d in ds], 'Maximum of the three logits for each computed row.'),
        tensor('Denominator',[n],[axis],[p(d['denominator']) for d in ds], 'Left-to-right sum from zero of the three shifted exponential terms.'),
        tensor('LogS',[n],[axis],[r(d['logDenominator']) for d in ds], 'Natural log of the shifted exponential denominator.'),
        tensor('LSE',[n],[axis],[r(d['lse']) for d in ds], 'Saved max+LogS; not subtracted from a target logit to compute NLL.'),
        tensor('P',[n,3],[axis,'Class'],[p(z) for d in ds for z in d['probabilities']], 'Terms/Denominator, actual binary64 probabilities before display rounding.'),
        tensor('NextRows',[n],[axis],[d['winner'] for d in ds], 'Argmax computed logit; exact logit ties choose the lowest row a,b,EOS.',True),
        tensor('NextIDs',[n],[axis],[PUBLIC[d['winner']] for d in ds], 'Public prediction IDs mapped from NextRows; these are not teacher-forced inputs.',True),
    ]


def target_tensors(rows, weights, axis, scale):
    n = len(rows)
    r = lambda v: real(v, scale)
    p = lambda v: real(v, scale, relative=True)
    ds = [row['distribution'] for row in rows]
    return [
        tensor('TargetLogits',[n],[axis],[r(d['targetLogit']) for d in ds], 'Actual logit gathered at the compact target class, after the causal prediction.'),
        tensor('TargetProbability',[n],[axis],[p(d['targetProbability']) for d in ds], 'Actual saved probability gathered for a non-PAD target; never used as a rounded NLL input.'),
        tensor('NLL',[n],[axis],[r(d['nll']) for d in ds], 'Factored (max-targetLogit)+LogS in natural-log units, including manually masked computed rows.'),
        tensor('Weights',[n],[axis],weights, 'Effective numeric 0/1 weights of computed target rows only.',True),
        tensor('Contributions',[n],[axis],[r(w*d['nll']) if w else 0 for w,d in zip(weights,ds,strict=True)], 'Weight*NLL; manual mask zero is a real weighted zero, not an uncomputed PAD loss.'),
    ]


def reduction_steps(rows, weights, truth, scale):
    r = lambda v: real(v, scale)
    terms = [w*row['distribution']['nll'] for w,row in zip(weights,rows,strict=True)]
    result = []
    for k,row in enumerate(rows):
        result.append(step(f'reduce_{k}',dict(k=k,weight=weights[k],nll=r(row['distribution']['nll']),
                           previousCount=sum(weights[:k]),previousLossSum=r(sum(terms[:k],D(0))) if any(weights[:k]) else 0),
                           dict(validCount=sum(weights[:k+1]),contribution=r(terms[k]) if weights[k] else 0,lossSum=r(sum(terms[:k+1],D(0))) if any(weights[:k+1]) else 0)))
    result.append(step('reduction',dict(validCount=truth['validCount'],lossSum=r(truth['lossSum'])),
                       dict(meanNLL=r(truth['meanNLL']),perplexity=real(truth['perplexity'],scale,relative=True))))
    return result


@high_precision
def expectation(chapter, state):
    truth = mathematics(chapter,state)
    s, rows = truth['state'], truth['rows']
    scale = max((abs(v) for row in rows for v in row['distribution']['logits']),default=D(0))
    r = lambda v: real(v,scale)
    p = lambda v: real(v,scale,relative=True)
    raw = lambda v: real(v,scale,exact=True)
    inputs = {key:(raw(value) if key in PARAMETERS or key.startswith('z') else int(value)) for key,value in s.items()}
    tensors = common_tensors(chapter,s,scale)
    if chapter == 40:
        n, tokens = int(s['T']), truth['tokens']
        steps = [step('setup',inputs,dict(contextLength=n,transitionCount=n-1,receptiveField=1))]
        targeted = rows[:-1]
        factors = [row['distribution']['targetProbability'] for row in targeted]
        losses = [row['distribution']['nll'] for row in targeted]
        for t,row in enumerate(rows):
            steps += distribution_steps(chapter,row,s,scale)
            if t+1 < n:
                steps.append(loss_step(row,1,scale))
                steps.append(step(f'transition_{t}',dict(t=t,previousLikelihood=p(math_product(factors[:t])),
                    probability=p(factors[t]),previousNLL=r(sum(losses[:t],D(0))) if t else 0,nll=r(losses[t])),
                    dict(likelihood=p(math_product(factors[:t+1])),conditionalNLL=r(sum(losses[:t+1],D(0))))))
        steps.append(step('conditional',dict(transitionCount=n-1),
                          dict(likelihood=p(truth['likelihood']) if n>1 else 1,conditionalNLL=r(truth['conditionalNLL']) if n>1 else 0)))
        last = rows[-1]['distribution']
        summary = dict(contextLength=n,nextID=PUBLIC[last['winner']],nextProbability=p(last['probabilities'][last['winner']]),
                       conditionalNLL=r(truth['conditionalNLL']) if n>1 else 0,likelihood=p(truth['likelihood']) if n>1 else 1,receptiveField=1)
        tensors += [
            tensor('InputIDs',[n],['Position'],tokens,'Observed active prefix; the first token is given, not assigned a model probability.',True),
            tensor('InputRows',[n],['Position'],[row['affine']['row'] for row in rows],'Compact a/b embedding row for each observed current token.',True),
            tensor('ReceptiveStart',[n],['Position'],list(range(n)),'Inclusive receptive-field start; only the current position is read.',True),
            tensor('ReceptiveEnd',[n],['Position'],list(range(n)),'Inclusive receptive-field end, equal to the current position.',True),
            tensor('H',[n,2],['Position','Feature'],[raw(v) for row in rows for v in row['affine']['hidden']],'Actual E row gathered from the current observed token only.'),
        ] + distribution_tensors(rows,'Position',scale)
        if n>1:
            tensors += [
                tensor('TargetPositions',[n-1],['Transition'],list(range(1,n)),'Observed next-token position selected only after each causal distribution.',True),
                tensor('TargetIDs',[n-1],['Transition'],tokens[1:],'Observed continuation IDs x1 through x(T-1); x0 is given.',True),
                tensor('TargetRows',[n-1],['Transition'],[PUBLIC.index(v) for v in tokens[1:]],'Compact prediction class for each observed next target.',True),
            ] + target_tensors(targeted,[1]*(n-1),'Transition',scale)
    elif chapter == 41:
        slots, positions, effective = truth['slots'], truth['positions'], truth['effective']
        k = len(positions)
        requested = [int(s[f'm{t}']) for t in range(3)]
        target_ids = slots[1:]
        target_rows = [PUBLIC.index(v) if v != 768 else -1 for v in target_ids]
        computed = [int(t in positions) for t in range(3)]
        steps = [step('setup',inputs,dict(physicalSlots=4,physicalRows=3,classCount=3,receptiveField=1))]
        by_position = {row['position']:row for row in rows}
        for t in range(3):
            if t in by_position:
                steps += distribution_steps(chapter,by_position[t],s,scale)
                steps.append(loss_step(by_position[t],requested[t],scale))
            steps.append(step(f'row_{t}_alignment',dict(t=t,inputID=slots[t],targetID=slots[t+1],requestedMask=requested[t]),
                              dict(targetRow=target_rows[t],isPadding=1-computed[t],computed=computed[t],effectiveMask=effective[t])))
        weights = [effective[t] for t in positions]
        steps += reduction_steps(rows,weights,truth,scale)
        summary = dict(validCount=truth['validCount'],lossSum=r(truth['lossSum']),meanNLL=r(truth['meanNLL']),perplexity=p(truth['perplexity']))
        tensors += [
            tensor('Slots',[4],['PhysicalSlot'],slots,'All four physical storage slots, including the untrimmed PAD tail.',True),
            tensor('InputIDs',[3],['PhysicalRow'],slots[:3],'Physical row t reads actual slot s[t], not a previous argmax.',True),
            tensor('TargetIDs',[3],['PhysicalRow'],target_ids,'Physical row t targets s[t+1]; PAD768 remains visible storage metadata.',True),
            tensor('TargetRows',[3],['PhysicalRow'],target_rows,'Compact target class for non-PAD rows; -1 marks PAD and is never gathered.',True),
            tensor('RequestedMask',[3],['PhysicalRow'],requested,'All three learner-requested numeric 0/1 masks, before structural PAD exclusion.',True),
            tensor('IsPadding',[3],['PhysicalRow'],[1-v for v in computed],'1 exactly when the physical row targets PAD768.',True),
            tensor('Computed',[3],['PhysicalRow'],computed,'1 for a real non-PAD target, including a manually masked row; 0 for uncomputed PAD.',True),
            tensor('EffectiveMask',[3],['PhysicalRow'],effective,'Requested mask for a computed row; zero for PAD. Both numerator and denominator use this mask.',True),
            tensor('ComputedPositions',[k],['ComputedRow'],positions,'Explicit compact computed-row index to physical row t map; no fake PAD numeric rows.',True),
            tensor('InputRows',[k],['ComputedRow'],[row['affine']['row'] for row in rows],'Compact a/b embedding rows for computed positions only.',True),
            tensor('H',[k,2],['ComputedRow','Feature'],[raw(v) for row in rows for v in row['affine']['hidden']],'Current observed input embeddings for computed positions only; no EOS or PAD embedding.'),
        ] + distribution_tensors(rows,'ComputedRow',scale) + target_tensors(rows,weights,'ComputedRow',scale)
    else:
        weights = truth['weights']
        steps = [step('setup',inputs,dict(rowCount=3,classCount=3))]
        for row in rows:
            steps += distribution_steps(chapter,row,s,scale)
            steps.append(loss_step(row,weights[row['position']],scale))
        steps += reduction_steps(rows,weights,truth,scale)
        gradient_values = []
        for t,row in enumerate(rows):
            d = row['distribution']
            for c in range(3):
                indicator = int(c == d['targetRow'])
                factor = D(weights[t])/truth['validCount']
                difference = d['probabilities'][c]-indicator
                value = truth['gradient'][t][c]
                gradient = 0 if weights[t] == 0 else r(value) if indicator else p(value)
                gradient_values.append(gradient)
                steps.append(step(f'gradient_{t}_{c}',dict(t=t,c=c,weight=weights[t],validCount=truth['validCount'],
                    probability=p(d['probabilities'][c]),targetRow=d['targetRow']),
                    dict(indicator=indicator,factor=p(factor) if weights[t] else 0,
                         difference=r(difference) if indicator else p(difference),gradient=gradient)))
        summary = dict(validCount=truth['validCount'],lossSum=r(truth['lossSum']),meanNLL=r(truth['meanNLL']),perplexity=p(truth['perplexity']))
        tensors += [
            tensor('TargetIDs',[3],['Row'],[int(s[f'y{t}']) for t in range(3)],'Observed public target IDs for the three direct-logit rows; no PAD.',True),
            tensor('TargetRows',[3],['Row'],[row['distribution']['targetRow'] for row in rows],'Public targets mapped explicitly to compact class rows 0,1,2.',True),
        ] + distribution_tensors(rows,'Row',scale) + target_tensors(rows,weights,'Row',scale) + [
            tensor('dLogits',[3,3],['Row','Class'],gradient_values,'Analytic weighted-mean NLL derivative (weight/count)*(P-oneHot); exact zero on masked rows, no parameter update.')]
    outputs = dict(summary)
    outputs.update({f'{record["id"]}_{key}':value for record in steps for key,value in record['outputs'].items()})
    return dict(status='defined',outputs=outputs,steps=steps,tensors=tensors)


@high_precision
def self_check(chapter):
    """No-argument owner-only assertions; NEVER executed on import/query."""
    fixture = json.loads((Path(__file__).resolve().parents[2] / f'fixtures/p10/iv{chapter}.json').read_text(encoding='utf-8'))
    base = defaults(chapter)
    baseline = mathematics(chapter,base)
    e, three = D(1).exp(), D(3)
    Z, S = e+2, 1+2/e
    eps = D('1e-85')
    if chapter == 40:
        assert abs(baseline['likelihood']-1/(Z*Z)) < eps
        assert abs(baseline['conditionalNLL']-2*Z.ln()) < eps
        one = mathematics(40,base | {'T':1})
        assert one['likelihood'] == 1 and one['conditionalNLL'] == 0
        assert affine(base,97)['logits'] == [Fraction(1),Fraction(0),Fraction(0)]
        tiny = base | {'T':1,'e00':0,'e01':0,'b1':float.fromhex('0x0.0000000000001p-1022')}
        assert computed_winner(40,tiny,0) == 1
    elif chapter == 41:
        assert baseline['positions'] == [0,1] and baseline['validCount'] == 2
        assert abs(baseline['meanNLL']-Z.ln()) < eps
        assert abs(baseline['perplexity']-Z) < eps
        masked = mathematics(41,base | {'m0':0})
        assert len(masked['rows']) == 2 and masked['validCount'] == 1
        derivatives = affine_partials(41,base | {'m1':0})
        assert derivatives['e10'] == 0 and derivatives['e11'] == 0
    else:
        assert abs(baseline['meanNLL']-S.ln()) < eps
        assert abs(baseline['perplexity']-S) < eps
        zero = mathematics(42,base | {'z00':0,'z11':0,'z22':0})
        assert abs(zero['meanNLL']-three.ln()) < eps and abs(zero['perplexity']-3) < eps
        for t in range(3):
            for c in range(3):
                hand = (e/Z-1)/3 if t == c else 1/(3*Z)
                assert abs(baseline['gradient'][t][c]-hand) < eps
        tiny = base | {'z00':0,'z01':float.fromhex('0x0.0000000000001p-1022'),'z02':0}
        assert computed_winner(42,tiny,0) == 1
    for case in fixture['cases']:
        state = base | case['patch']
        truth = mathematics(chapter,state)
        record = expectation(chapter,state)
        assert list(record) == ['status','outputs','steps','tensors']
        assert len(record['steps']) == (15*int(state['T']) if chapter == 40 else 5+15*len(truth['rows']) if chapter == 41 else 47)
        assert len(record['tensors']) == (20 if chapter == 40 and state['T'] == 1 else 28 if chapter == 40 else 31 if chapter == 41 else 19)
        if 'logits' in case:
            actual = [float(v) for row in truth['rows'] for v in row['distribution']['logits']]
            assert actual == case['logits'], case['id']
        if 'nextID' in case:
            last = truth['rows'][-1]['position']
            assert PUBLIC[computed_winner(chapter,state,last)] == case['nextID']
        for t in record['tensors']:
            assert list(t) == ['id','shape','axes','dtype','values','provenance','precision']
            assert math.prod(t['shape']) == len(t['values'])
    for case in fixture['badPatches']:
        try:
            mathematics(chapter,base | case['patch'])
        except Fault as error:
            assert error.code == case['code'], (case,error.code)
        else:
            raise AssertionError(case)
    # Ordered mixed-invalid raw-field precedence is part of the adopted schema.
    first = 'T' if chapter == 40 else 's0' if chapter == 41 else 'z00'
    early_bad = 0 if chapter == 40 else 999 if chapter == 41 else 41
    late = 'b2' if chapter != 42 else 'm2'
    for patch,code in [({first:early_bad,late:float('nan')},'INVALID_INPUT'),({first:float('nan'),late:999},'NONFINITE')]:
        try:
            mathematics(chapter,base | patch)
        except Fault as error:
            assert error.code == code
        else:
            raise AssertionError(patch)
    for key in base:
        for invalid in [True,None,'1',10**1000,float('nan'),float('inf')]:
            try:
                mathematics(chapter,base | {key:invalid})
            except Fault as error:
                assert error.code == 'NONFINITE'
            else:
                raise AssertionError(key)
    # Public math entries establish their own precision even under hostile caller context.
    expected_partials = affine_partials(chapter,base) if chapter != 42 else None
    if chapter != 42:
        q, r = 1/Z, e/Z
        hand_e = [r,q-1,q-1,r] if chapter == 40 else [r/2,(q-1)/2,q/2,r/2]
        assert all(abs(expected_partials[key]-value) < eps for key,value in zip(("e00","e01","e10","e11"),hand_e,strict=True))
    with localcontext() as context:
        context.prec = 7
        low_context = mathematics(chapter,base)
        d = distribution([0,0,0],97)
        assert len(str(d['nll'])) > 70
        assert low_context['rows'][0]['distribution']['probabilities'] == baseline['rows'][0]['distribution']['probabilities']
        if chapter != 42:
            assert affine_partials(chapter,base) == expected_partials
    assert math.copysign(1,binary_product(-0.0,1.0)) == -1
    assert math.copysign(1,binary_add(-0.0,-0.0)) == -1
    assert binary_add(-0.0,0.0) == 0


_JSON_INT = int  # Bind the trusted built-in, not a caller-supplied converter.


def main(chapter):
    if len(sys.argv) == 1:
        assert __debug__, 'Use Python -E without -O for authority self-checks.'
        self_check(chapter)
        print(f'IV{chapter} independent authority assertions complete')
        return
    class ParseFault(ValueError):
        """Only faults owned by the local JSON hooks."""


    def _integer(token):
        if token == '-0':
            return -0.0
        try:
            return _JSON_INT(token)
        except ValueError as error:
            if type(error) is not ValueError:
                raise
            raise ParseFault("JSON integer exceeds the interpreter's conversion capacity.") from error


    def _constant(token):
        raise ParseFault(f'Nonstandard JSON constant: {token}.')


    def _pairs(pairs):
        result = {}
        for key, value in pairs:
            if key in result:
                raise ParseFault(f'Duplicate JSON object key: {key!r}.')
            result[key] = value
        return result

    try:
        if len(sys.argv) != 2:
            raise Fault('INVALID_INPUT','Use no arguments for self-checks or one complete JSON state (or - for stdin).')
        raw = sys.stdin.read() if sys.argv[1] == '-' else sys.argv[1]
        try:
            state = json.loads(raw, parse_int=_integer, parse_constant=_constant, object_pairs_hook=_pairs)
        except (json.JSONDecodeError, ParseFault) as error:
            result = dict(status='unavailable',code='INVALID_INPUT',reason=str(error))
        else:
            result = expectation(chapter,state)
    except Fault as error:
        result = dict(status='unavailable',code=error.code,reason=str(error))
    print(json.dumps(result,allow_nan=False,separators=(',',':')))
