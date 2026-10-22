"""IV-57 complete independent authority SOURCE; all checks UNRUN.

Independent FIRST exact-RN/enclosure/pair mathematics precedes all producer
access. Literal adopted public metadata is bound without producer imports or
parsing. Three project modules only; _pydecimal is external stdlib. Each
candidate supplies its own admitted native words. No automatic check calls.
"""
from fractions import Fraction as Q
import importlib.util
import math
from pathlib import Path
import sys
import _pydecimal as dec

_generic_name = 'oracle.p13.generalization_authority'
_generic_path = Path(__file__).resolve().parents[1]/'p13/generalization_authority.py'
_generic = sys.modules.get(_generic_name)
if _generic is None:
    _generic_spec = importlib.util.spec_from_file_location(_generic_name, _generic_path)
    if _generic_spec is None or _generic_spec.loader is None:
        raise ImportError('Cannot load the file-relative readonly generic authority.')
    _generic = importlib.util.module_from_spec(_generic_spec)
    sys.modules[_generic_name] = _generic
    try:
        _generic_spec.loader.exec_module(_generic)
    except BaseException:
        del sys.modules[_generic_name]
        raise
elif Path(_generic.__file__).resolve() != _generic_path:
    raise ImportError('Generic authority module identity resolves to another file.')

Fault = _generic.Fault
bit_exact = _generic.bit_exact
check_primitives = _generic.check_primitives
fraction = _generic.fraction
negative = _generic.negative
primitive = _generic.primitive
rn = _generic.rn
word = _generic.word

FIELDS = ('policyA', 'policyB', 'referenceA', 'referenceB', 'preferred', 'beta')
DEFAULT_STATE = dict(policyA=-2.0, policyB=-2.0, referenceA=-2.0,
                     referenceB=-2.0, preferred=0, beta=1.0)
ELEMENTARY_FIELDS = ['id', 'kind', 'input', 'output']
REFERENCE_PRECISION = 120
ELEMENTARY_WORD_STEP_CAP = 4
MECHANISM_SCOPE = 'independent-mechanisms-only'
MAX_FINITE_INTEGER = ((1 << 53)-1) << 971
H = 0.0009765625


class InputFault(Fault):
    """Independent raw JSON guard with exact adopted public fault reasons."""
    def __init__(self, code, field, stage):
        reasons = {'plain-object': 'state must be a plain object.',
                   'own-fields': 'state must have exactly policyA, policyB, referenceA, referenceB, preferred, beta as own fields.',
                   'finite-number': field+' must be an actual finite number.',
                   'log-probability-domain': field+' must be between -8 and -1.',
                   'label-domain': 'preferred must be numeric 0 or 1.',
                   'beta-domain': 'beta must be between 0 and 2.'}
        super().__init__(code, reasons[stage])
        self.field, self.stage = field, stage


def require(condition, reason, code='INVALID_WITNESS'):
    if not condition:
        raise Fault(code, reason)


def raw_state(value):
    """Own JSON analogue: exact dict, all finite BEFORE any domain/conversion.

    JS descriptors/prototypes/symbols cannot be encoded by JSON; these remain
    source/test obligations for the owner, not claims made by this guard.
    """
    if type(value) is not dict:
        raise InputFault('INVALID_INPUT', 'state', 'plain-object')
    if any(type(key) is not str for key in value) or set(value) != set(FIELDS):
        raise InputFault('INVALID_INPUT', 'state', 'own-fields')
    raw = {key: value[key] for key in FIELDS}
    for key in FIELDS:
        number = raw[key]
        if type(number) not in (int, float) or (type(number) is float and not math.isfinite(number)):
            raise InputFault('NONFINITE', key, 'finite-number')
    for key in FIELDS[:4]:
        if not -8 <= raw[key] <= -1:
            raise InputFault('INVALID_INPUT', key, 'log-probability-domain')
    if raw['preferred'] not in (0, 1):
        raise InputFault('INVALID_INPUT', 'preferred', 'label-domain')
    if not 0 <= raw['beta'] <= 2:
        raise InputFault('INVALID_INPUT', 'beta', 'beta-domain')
    # Arbitrarily large Python ints fail the domain stage before conversion.
    return dict(policyA=float(raw['policyA']), policyB=float(raw['policyB']),
                referenceA=float(raw['referenceA']), referenceB=float(raw['referenceB']),
                preferred=int(raw['preferred']), beta=float(raw['beta']))


def operand(value, field):
    """Both input/output boundaries reject bool/coercion and huge-int overflow."""
    require(type(value) in (int, float), field+': finite binary64 number required.', 'NONFINITE')
    if type(value) is int:
        require(abs(value) <= MAX_FINITE_INTEGER,
                field+': outside finite binary64.', 'NONFINITE')
        converted = float(value)
        require(converted == value, field+': integer not exactly binary64 representable.')
        return converted
    require(math.isfinite(value), field+': finite binary64 number required.', 'NONFINITE')
    return value


def ordered_key(value):
    bits = int(word(operand(value, 'ordered-word')), 16)
    return ((1 << 64)-1)^bits if bits >> 63 else bits | (1 << 63)


def word_distance(left, right):
    return abs(ordered_key(left)-ordered_key(right))


def _context(rounding):
    return dec.Context(prec=REFERENCE_PRECISION, rounding=rounding,
                       Emin=-999999, Emax=999999, capitals=1, clamp=0,
                       flags=[], traps=[dec.InvalidOperation, dec.DivisionByZero, dec.Overflow])


def reference_interval(kind, argument):
    """Outward exact-rational endpoints, using correctly RN120 transcendentals.

    _pydecimal exp/ln explicitly force HALF_EVEN (local stdlib source reviewed).
    Their context neighbors enclose their exact-real target; directed contexts
    are used for ADDITION only. No directed-transcendental premise is assumed.
    """
    x = operand(argument, 'elementary argument')
    require(kind in ('exp', 'log1p'), 'Unknown elementary kind.')
    if kind == 'exp':
        require(-28.0 <= x <= 0.0, 'exp argument outside chapter reference scope.')
        if x == 0.0:
            return Q(1), Q(1)
    else:
        require(Q(1, 1 << 57) <= fraction(x) <= Q(2),
                'log1p argument outside chapter reference scope.')
    # from_float is EXACT, including inputs with more than 120 decimal digits.
    exact_x = dec.Decimal.from_float(x)
    nearest = _context(dec.ROUND_HALF_EVEN)
    if kind == 'exp':
        middle = nearest.exp(exact_x)
        lower, upper = nearest.next_minus(middle), nearest.next_plus(middle)
    else:
        low_sum = _context(dec.ROUND_FLOOR).add(dec.Decimal(1), exact_x)
        high_sum = _context(dec.ROUND_CEILING).add(dec.Decimal(1), exact_x)
        lower = nearest.next_minus(nearest.ln(low_sum))
        upper = nearest.next_plus(nearest.ln(high_sum))
    require(lower.is_finite() and upper.is_finite(), 'Nonfinite independent enclosure.',
            'INCONCLUSIVE_REFERENCE')
    return Q(*lower.as_integer_ratio()), Q(*upper.as_integer_ratio())


def isolate_reference(lower, upper):
    """Never guess a midpoint if the outward bounds straddle an RN decision."""
    require(lower <= upper, 'Reversed independent enclosure.', 'INCONCLUSIVE_REFERENCE')
    low, high = rn(lower), rn(upper)
    require(word(low) == word(high), 'RN120 enclosure does not isolate one binary64 word.',
            'INCONCLUSIVE_REFERENCE')
    return low


def reference_word(kind, argument):
    return isolate_reference(*reference_interval(kind, argument))


def admit_native(record, expected_id, expected_kind, expected_argument):
    """Bind occurrence/actual argument BEFORE checking its actual output word."""
    require(type(record) is dict and list(record) == ELEMENTARY_FIELDS,
            'Elementary record must have ordered id,kind,input,output.')
    require(type(expected_id) is str and bool(expected_id), 'Expected native occurrence id required.')
    require(type(record['id']) is str and record['id'] == expected_id, 'Native occurrence id differs.')
    require(type(record['kind']) is str and record['kind'] == expected_kind, 'Native occurrence kind differs.')
    actual_input = operand(record['input'], expected_id+' input')
    output = operand(record['output'], expected_id+' output')
    expected_argument = operand(expected_argument, expected_id+' derived argument')
    bit_exact(actual_input, expected_argument, expected_id+' actual argument')
    reference = reference_word(expected_kind, expected_argument)
    if expected_kind == 'exp' and expected_argument == 0.0:
        require(word(output) == word(1.0), 'expzero SPECIAL requires exact positive one.')
    else:
        require(word_distance(output, reference) <= ELEMENTARY_WORD_STEP_CAP,
                'Elementary output exceeds four ordered binary64 word steps.')
    return output


class Replay:
    """Independent semantic ledger; its names are NOT adopted public frame IDs."""
    def __init__(self, elementary, native_ids):
        require(type(elementary) is list and len(elementary) == 6, 'Exactly six actual native records required.')
        require(type(native_ids) in (list, tuple) and len(native_ids) == 6 and
                all(type(identifier) is str and bool(identifier) for identifier in native_ids),
                'Six explicitly bound native occurrence IDs required.')
        require(len(set(native_ids)) == 6, 'Native occurrence IDs must be distinct.')
        self.elementary, self.native_ids = elementary, native_ids
        self.operations, self.identifiers = [], set()
        self.admitted = []
        self.cursor = 0

    def save(self, identifier, kind, inputs, output):
        require(identifier not in self.identifiers, 'Repeated semantic operation identifier.')
        # Both sides are guarded even for copies, unary nodes, or native leaves.
        inputs = [operand(value, identifier+' input') for value in inputs]
        output = operand(output, identifier+' output')
        self.identifiers.add(identifier)
        self.operations.append(dict(id=identifier, kind=kind, inputs=inputs, output=output))
        return output

    def op(self, identifier, kind, left, right):
        left, right = operand(left, identifier+' left'), operand(right, identifier+' right')
        return self.save(identifier, kind, [left, right], primitive(kind, left, right))

    def copy(self, identifier, value):
        value = operand(value, identifier+' source')
        return self.save(identifier, 'copy', [value], value)

    def negate(self, identifier, value):
        value = operand(value, identifier+' source')
        return self.save(identifier, 'negate', [value], rn(-fraction(value), not negative(value)))

    def absolute(self, identifier, value):
        value = operand(value, identifier+' source')
        return self.save(identifier, 'abs', [value], rn(abs(fraction(value))))

    def positive_part(self, identifier, value):
        value = operand(value, identifier+' source')
        return self.save(identifier, 'max', [0.0, value], value if value > 0.0 else 0.0)

    def native(self, identifier, kind, argument):
        require(self.cursor < 6, 'Too many elementary occurrences.')
        index = self.cursor
        output = admit_native(self.elementary[index], self.native_ids[index], kind, argument)
        self.admitted.append(dict(id=self.native_ids[index], kind=kind,
                                  input=operand(argument, identifier+" derived input"), output=output))
        self.cursor += 1
        return self.save(identifier, kind, [argument], output)


def replay(state, elementary, native_ids):
    """Replay supplied actual leaves; caller must later bind every public alias.

    native_ids MUST ultimately come from the owner-adopted A inventory, never
    inferred from candidate IDs. The public entry points below supply the fixed adopted IDs.
    """
    raw = raw_state(state)
    graph = Replay(elementary, native_ids)
    raw_probabilities = [graph.native(key+'Probability', 'exp', raw[key]) for key in FIELDS[:4]]
    policy_sum = graph.op('policySum', '+', raw_probabilities[0], raw_probabilities[1])
    reference_sum = graph.op('referenceSum', '+', raw_probabilities[2], raw_probabilities[3])
    policy_rest = graph.op('policyRemaining', '-', 1.0, policy_sum)
    reference_rest = graph.op('referenceRemaining', '-', 1.0, reference_sum)
    chosen, rejected = ('A', 'B') if raw['preferred'] == 0 else ('B', 'A')
    chosen_policy = graph.copy('chosenPolicy', raw['policy'+chosen])
    rejected_policy = graph.copy('rejectedPolicy', raw['policy'+rejected])
    chosen_reference = graph.copy('chosenReference', raw['reference'+chosen])
    rejected_reference = graph.copy('rejectedReference', raw['reference'+rejected])
    # Literal chosen/rejected subtraction, including label1 equal-score +0.
    d_policy = graph.op('dPolicy', '-', chosen_policy, rejected_policy)
    d_reference = graph.op('dReference', '-', chosen_reference, rejected_reference)
    delta = graph.op('delta', '-', d_policy, d_reference)
    margin = graph.op('margin', '*', raw['beta'], delta)
    neg_margin = graph.negate('negMargin', margin)
    abs_margin = graph.absolute('absMargin', margin)
    exp_argument = graph.negate('expArgument', abs_margin)
    t = graph.native('stableExp', 'exp', exp_argument)
    denominator = graph.op('denominator', '+', 1.0, t)
    probability = graph.op('probability', '/', 1.0 if margin >= 0.0 else t, denominator)
    complement = graph.op('complement', '/', t if margin >= 0.0 else 1.0, denominator)
    log_part = graph.native('logPart', 'log1p', t)
    positive_part = graph.positive_part('positivePart', neg_margin)
    loss = graph.op('loss', '+', positive_part, log_part)
    negative_beta = graph.negate('negativeBeta', raw['beta'])
    negative_delta = graph.negate('negativeDelta', delta)
    minus = graph.op('minus', '*', negative_beta, complement)
    plus = graph.op('plus', '*', raw['beta'], complement)
    beta_formal = graph.op('betaFormal', '*', negative_delta, complement)
    mapped = ([minus, plus, plus, minus, beta_formal] if raw['preferred'] == 0 else
              [plus, minus, minus, plus, beta_formal])
    formal = [graph.copy('formal'+str(index), value) for index, value in enumerate(mapped)]
    effective = [graph.copy('effective'+str(index), formal[index] if index < 2 else 0.0)
                 for index in range(5)]
    require(graph.cursor == 6, 'Elementary schedule incomplete.')
    return dict(scope=MECHANISM_SCOPE, state=raw, rawProbabilities=raw_probabilities,
                pairSums=[policy_sum, reference_sum], remainingMass=[policy_rest, reference_rest],
                chosenPolicy=chosen_policy, rejectedPolicy=rejected_policy,
                chosenReference=chosen_reference, rejectedReference=rejected_reference,
                dPolicy=d_policy, dReference=d_reference, delta=delta, margin=margin,
                negMargin=neg_margin, absMargin=abs_margin, expArgument=exp_argument,
                stableExp=t, denominator=denominator, probability=probability, complement=complement,
                logPart=log_part, positivePart=positive_part, loss=loss,
                negativeBeta=negative_beta, negativeDelta=negative_delta, minus=minus, plus=plus,
                betaFormal=beta_formal, formalGradient=formal, effectiveGradient=effective,
                mask=[1, 1, 0, 0, 0], elementary=graph.admitted, operations=graph.operations)


def prove_default_pair(central, plus, minus, coordinate, h):
    """Conditional mechanism lemma ONLY, after full-record binding at the caller.

    All three arguments must be independently replayed complete actual captures.
    This function cannot issue a public or gradient verification report.
    """
    require(type(coordinate) in (int, float) and coordinate in (0, 1), 'Only policy coordinate0/1 is in V3 scope.')
    coordinate = int(coordinate)
    bit_exact(central['state'], DEFAULT_STATE, 'V3 default state')
    bit_exact(operand(h, 'V3 h'), H, 'V3 h')
    for endpoint, operation in ((plus, '+'), (minus, '-')):
        expected_state = dict(DEFAULT_STATE)
        name = FIELDS[coordinate]
        expected_state[name] = primitive(operation, DEFAULT_STATE[name], H)
        bit_exact(endpoint['state'], expected_state, 'V3 endpoint state')
        for index in range(4):
            bit_exact(endpoint['elementary'][index]['input'], expected_state[FIELDS[index]],
                      'V3 endpoint raw exp argument')
        bit_exact(endpoint['expArgument'], -H, 'V3 stable exp argument')
        bit_exact(endpoint['elementary'][4]['input'], -H, 'V3 actual stable exp input')
        bit_exact(endpoint['elementary'][4]['output'], endpoint['stableExp'], 'V3 stable exp output')
        bit_exact(endpoint['elementary'][5]['input'], endpoint['stableExp'], 'V3 log1p input')
        bit_exact(endpoint['elementary'][5]['output'], endpoint['logPart'], 'V3 log1p output')
    for index in (4, 5):
        for field in ('input', 'output'):
            bit_exact(plus['elementary'][index][field], minus['elementary'][index][field],
                      'V3 actual paired native '+field)
    u = fraction(plus['logPart'])
    require(Q(1, 2) < u < Q(7, 8) and u+fraction(H) < 1, 'V3 common logPart binade premise failed.')
    require((u*(1 << 53)).denominator == 1, 'V3 common logPart not on binary64 binade grid.')
    require(fraction(rn(u+fraction(H))) == u+fraction(H), 'V3 u+h not exactly representable.')
    orientation = -1 if coordinate == 0 else 1
    bit_exact(plus['margin'], H if coordinate == 0 else -H, 'V3 plus margin')
    bit_exact(minus['margin'], -H if coordinate == 0 else H, 'V3 minus margin')
    bit_exact(central['expArgument'], -0.0, 'V3 central stable exp argument')
    bit_exact(central['stableExp'], 1.0, 'V3 central expzero SPECIAL')
    bit_exact(central['denominator'], 2.0, 'V3 central denominator')
    bit_exact(central['complement'], 0.5, 'V3 central q')
    bit_exact(plus['loss'], rn(u if coordinate == 0 else u+fraction(H)), 'V3 plus loss')
    bit_exact(minus['loss'], rn(u+fraction(H) if coordinate == 0 else u), 'V3 minus loss')
    difference = primitive('-', plus['loss'], minus['loss'])
    denominator = primitive('*', 2.0, H)
    quotient = primitive('/', difference, denominator)
    bit_exact(difference, H if orientation == 1 else -H, 'V3 exact loss difference')
    bit_exact(denominator, 0.001953125, 'V3 positive denominator')
    target = 0.5 if orientation == 1 else -0.5
    bit_exact(quotient, target, 'V3 exact quotient')
    bit_exact(central['formalGradient'][coordinate], target, 'V3 central gradient')
    return dict(scope=MECHANISM_SCOPE, coordinate=coordinate, difference=difference,
                denominator=denominator, central=quotient, gradient=target,
                truncation=0, rounding=0, residual=0)


# Literal public metadata from the COMPLETE owner-adopted A source. Mathematics
# above was saved independently FIRST; no producer source is loaded or parsed.
STEP_FIELDS = ['id', 'label', 'equation', 'explanation', 'inputs', 'outputs']
HELPER_FIELDS = ['state', 'loss', 'margin', 'probability', 'complement',
                 'formalGradient', 'effectiveGradient', 'mask', 'elementary', 'tensors']
ROOT_FIELDS = ['status', 'outputs', 'steps', 'tensors', 'texts']
PACKET_FIELDS = ['coordinate', 'h', 'state', 'elementary', 'plus', 'minus',
                 'difference', 'denominator', 'central', 'gradient']
ARITHMETIC = 'admitted-native-words-with-exact-RN-replay'
NATIVE_SUFFIXES = ('policyA_exp', 'policyB_exp', 'referenceA_exp', 'referenceB_exp', 'stable_exp', 'log1p')
NATIVE_POSITIONS = (0, 1, 2, 3, 8, 11)
EXP_METADATA = (
    'Evaluate this actual exponential occurrence', 'value=exp(argument)',
    'Record this call separately even when another argument is equal. Raw response probabilities and the stable loss term have distinct occurrences.')
LOG_METADATA = (
    'Evaluate the actual stable logarithm occurrence', 'value=log1p(argument)',
    'Reuse the actual stable exponential as the argument. log1p evaluates log(1+argument) without first rounding that addition in this producer.')
FRAME_METADATA = {
    'masses': (
        'Keep the probability mass outside the two authored responses',
        'policySum=policyProbabilityA+policyProbabilityB; referenceSum=referenceProbabilityA+referenceProbabilityB; policyRemaining=1-policySum; referenceRemaining=1-referenceSum',
        'These are probabilities from log-probabilities, not a softmax over A and B. Their sums are below one in the admitted range; the rest belongs to unspecified other outcomes. Do not renormalize the pair.'),
    'selection': (
        'Use the label to select chosen and rejected log-probabilities',
        'chosenPolicy=preferred==0?policyA:policyB; rejectedPolicy=preferred==0?policyB:policyA; chosenReference=preferred==0?referenceA:referenceB; rejectedReference=preferred==0?referenceB:referenceA',
        'Label zero chooses A; label one chooses B. These are copies of the actual raw log-probabilities. The authored label is a ranking for this example, not evidence of truth or safety.'),
    'relative': (
        'Compare the policy preference against the reference preference',
        'dPolicy=chosenPolicy-rejectedPolicy; dReference=chosenReference-rejectedReference; delta=dPolicy-dReference; margin=beta*delta',
        'Each difference is in natural-log units. Delta measures the change in the labeled preference relative to the reference; beta scales that comparison. These are separate saved subtractions and one multiplication, including beta zero.'),
    'stability': (
        'Prepare one bounded exponential argument',
        'negMargin=-margin; absMargin=abs(margin); expArgument=-absMargin',
        'The stable exponential argument is between -28 and zero. At either signed margin zero, abs returns positive zero and its negation is negative zero. The same exponential will feed both probabilities and the loss.'),
    'denominator': (
        'Add the shared stable denominator', 'denominator=1+t',
        'Keep this actual rounded addition for both direct ratios. No second exponential is evaluated for a negative margin.'),
    'sigmoids': (
        'Compute both logistic probabilities by direct division',
        'if margin>=0: probability=1/denominator; complement=t/denominator; else: probability=t/denominator; complement=1/denominator',
        'Probability is sigmoid(margin), not the raw policy probability of the chosen response. Complement is sigmoid(-margin), computed directly rather than by subtracting probability from one. Either signed zero uses the nonnegative branch.'),
    'loss': (
        'Add the two stable parts of the pairwise logistic loss',
        'positivePart=max(+0,negMargin); loss=positivePart+logPart',
        'This equals log(1+exp(-margin)) in real arithmetic. The maximum chooses positive zero at either zero tie. There is one pair, no hidden batch average and no optimizer update.'),
    'gradient_products': (
        'Apply the chain rule to the saved direct complement',
        'negativeBeta=-beta; negativeDelta=-delta; minus=negativeBeta*complement; plus=beta*complement; betaFormal=negativeDelta*complement',
        'The real derivative of loss with respect to margin is -complement. Compute both signed beta products separately and retain beta sensitivity even when beta is frozen or zero. These are rounded evaluations of real partial derivatives, not derivatives of rounding.'),
    'formal': (
        'Map all five formal partials back to raw coordinate order',
        'preferred==0?[minus,plus,plus,minus,betaFormal]:[plus,minus,minus,plus,betaFormal]',
        'Coordinate order is policyA, policyB, referenceA, referenceB, beta. Reference derivatives copy the actual opposite policy products. Preferred is discrete and has no derivative; holding the other inputs fixed still defines formal reference and beta sensitivities.'),
    'mask': (
        'Select policy sensitivities and explicit frozen positive zeros',
        'effective_i=enabled_i==1?formal_i:+0; mask=[1,1,0,0,0]',
        'Enabled policy entries copy their formal words, including signed zeros. Frozen reference and beta entries are explicit positive zeros, not products with zero. Freezing does not reset reference scores, erase formal derivatives or perform an update.'),
}
SETUP_METADATA = (
    'Set up one authored preference pair and a fixed reference comparison',
    'raw=[policyA,policyB,referenceA,referenceB,preferred,beta]; mask=[1,1,0,0,0]; optimizerSteps=0',
    'The prompt and both responses are authored examples. Four independent log-probability inputs represent policy and reference scores for A and B; a discrete label chooses their comparison order. Evaluate the objective and sensitivities without updating any model or renormalizing this pair.')
FINISH_METADATA = (
    'Report the same saved loss, relative margin and chosen-policy sensitivity',
    'preferenceLoss=pair.loss; relativeMargin=pair.margin; pairwisePreferenceProbability=pair.probability; policyChosenGradient=pair.formalGradient[preferred==0?0:1]',
    'These four summaries copy the complete evaluated pair. A lower loss means a more favorable labeled policy-versus-reference comparison under this objective. It establishes neither factual correctness nor safety. Counts describe the declared source operations, not measured time, memory, training or backend accuracy.')
TENSOR_METADATA = (
    ('Raw', [6], ['RawField'], 'Actual raw fields policyA,policyB,referenceA,referenceB,preferred,beta; preferred is an integer VALUE selector, all other entries preserve floating WORDs.'),
    ('Probabilities', [2, 2], ['Model', 'Response'], 'Actual four native raw exp results in policy then reference, A then B order; no pair renormalization.'),
    ('Masses', [2, 2], ['Model', 'MassField'], 'Actual saved pair sum and remaining mass for policy then reference; remaining=1-sum from each actual sum.'),
    ('Selected', [2, 2], ['Model', 'PreferenceRole'], 'Exact chosen then rejected raw log-probability copies, policy then reference; selection uses the discrete authored label.'),
    ('Relative', [4], ['RelativeField'], 'Actual saved dPolicy,dReference,delta,margin in dependency order; margin=beta*delta even for signed-zero beta.'),
    ('Stable', [10], ['StableField'], 'Actual negMargin,absMargin,expArgument,t,denominator,probability,complement,logPart,positivePart,loss; one shared stable exp and one log1p.'),
    ('GradientProducts', [5], ['GradientProductField'], 'Actual saved negativeBeta,negativeDelta,minus,plus,betaFormal; reference formal partials later copy the actual plus/minus words.'),
    ('FormalGradient', [5], ['Coordinate'], 'Actual five formal partials in policyA,policyB,referenceA,referenceB,beta order, including signed-zero words and frozen-coordinate sensitivities.'),
    ('EffectiveGradient', [5], ['Coordinate'], 'Actual selected formal policy copies followed by three explicit floating positive zeros; no optimizer or parameter update is performed.'),
    ('Mask', [5], ['Coordinate'], 'Actual selectors [1,1,0,0,0] in policyA,policyB,referenceA,referenceB,beta order; all entries are integer VALUE roles.'),
    ('Elementary', [6, 2], ['NativeCall', 'NativeField'], 'Actual native argument and returned value for each distinct raw policyA,policyB,referenceA,referenceB exp, then stable exp and log1p occurrence; IDs and kinds accompany this table in root texts.'),
)


def ordered_fields(value, fields, reason):
    require(type(value) is dict and list(value) == list(fields), reason)


def native_ids(prefix):
    require(type(prefix) is str and bool(prefix) and prefix[0] in 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz'
            and all(character in 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_' for character in prefix),
            'prefix must start with an ASCII letter and contain only ASCII letters, digits or underscores.', 'INVALID_INPUT')
    return [prefix+'_'+suffix for suffix in NATIVE_SUFFIXES]


def _frame(identifier, metadata, inputs, outputs):
    label, equation, explanation = metadata
    return dict(id=identifier, label=label, equation=equation, explanation=explanation,
                inputs=inputs, outputs=outputs)


def _helper_projection(evidence, prefix):
    """Serialize the adopted inventory from D's independently replayed graph."""
    ids = native_ids(prefix)
    e, raw = evidence, evidence['state']
    def take(*names):
        return {name: e[name] for name in names}
    probabilities = dict(zip(('policyProbabilityA', 'policyProbabilityB',
                              'referenceProbabilityA', 'referenceProbabilityB'), e['rawProbabilities']))
    steps = []
    def native(index):
        occurrence = e['elementary'][index]
        steps.append(_frame(ids[index], EXP_METADATA if index < 5 else LOG_METADATA,
                            dict(argument=occurrence['input']), dict(value=occurrence['output'])))
    def save(suffix, inputs, outputs):
        steps.append(_frame(prefix+'_'+suffix, FRAME_METADATA[suffix], inputs, outputs))
    for index in range(4):
        native(index)
    save('masses', dict(**probabilities, one=1.0),
         dict(policySum=e['pairSums'][0], referenceSum=e['pairSums'][1],
              policyRemaining=e['remainingMass'][0], referenceRemaining=e['remainingMass'][1]))
    save('selection', dict(preferred=raw['preferred'], **{name: raw[name] for name in FIELDS[:4]}),
         take('chosenPolicy', 'rejectedPolicy', 'chosenReference', 'rejectedReference'))
    save('relative', dict(**take('chosenPolicy', 'rejectedPolicy', 'chosenReference', 'rejectedReference'), beta=raw['beta']),
         take('dPolicy', 'dReference', 'delta', 'margin'))
    save('stability', take('margin'), take('negMargin', 'absMargin', 'expArgument'))
    native(4)
    save('denominator', dict(one=1.0, t=e['stableExp']), take('denominator'))
    save('sigmoids', dict(margin=e['margin'], t=e['stableExp'], denominator=e['denominator'], one=1.0),
         take('probability', 'complement'))
    native(5)
    save('loss', dict(positiveZero=0.0, negMargin=e['negMargin'], logPart=e['logPart']), take('positivePart', 'loss'))
    save('gradient_products', dict(beta=raw['beta'], delta=e['delta'], complement=e['complement']),
         take('negativeBeta', 'negativeDelta', 'minus', 'plus', 'betaFormal'))
    coordinates = ('policyA', 'policyB', 'referenceA', 'referenceB', 'beta')
    save('formal', dict(preferred=raw['preferred'], **take('minus', 'plus', 'betaFormal')),
         dict(zip(coordinates, e['formalGradient'])))
    mask_inputs = dict(positiveZero=0.0)
    for index in range(5):
        mask_inputs['formal'+str(index)] = e['formalGradient'][index]
        mask_inputs['enabled'+str(index)] = e['mask'][index]
    save('mask', mask_inputs, {'effective'+str(index): value for index, value in enumerate(e['effectiveGradient'])})
    values = [
        [raw[name] for name in FIELDS], e['rawProbabilities'],
        [e['pairSums'][0], e['remainingMass'][0], e['pairSums'][1], e['remainingMass'][1]],
        list(take('chosenPolicy', 'rejectedPolicy', 'chosenReference', 'rejectedReference').values()),
        list(take('dPolicy', 'dReference', 'delta', 'margin').values()),
        [e['negMargin'], e['absMargin'], e['expArgument'], e['stableExp'], e['denominator'],
         e['probability'], e['complement'], e['logPart'], e['positivePart'], e['loss']],
        list(take('negativeBeta', 'negativeDelta', 'minus', 'plus', 'betaFormal').values()),
        e['formalGradient'], e['effectiveGradient'], e['mask'],
        [value for occurrence in e['elementary'] for value in (occurrence['input'], occurrence['output'])],
    ]
    tensors = []
    for (suffix, shape, axes, provenance), entries in zip(TENSOR_METADATA, values):
        mask = suffix == 'Mask'
        tensors.append(dict(id=prefix+'_'+suffix, shape=shape, axes=axes,
                            dtype='int32' if mask else 'float64', values=entries,
                            provenance=provenance, precision=0 if mask else 8))
    helper = dict(state=raw, loss=e['loss'], margin=e['margin'], probability=e['probability'],
                  complement=e['complement'], formalGradient=e['formalGradient'],
                  effectiveGradient=e['effectiveGradient'], mask=e['mask'],
                  elementary=e['elementary'], tensors=tensors)
    return helper, steps


def _public_texts():
    return dict(
        prompt='Suggest a short break',
        responseLabels=['A', 'B'],
        responseTexts=['Stretch your arms for a moment', 'Look away from your screen for a moment'],
        labelPolicy='Preferred zero chooses A and one chooses B. These are author-written responses and an illustrative editable ranking, not model outputs, measured human-study preferences, objective truth or a safety judgment. Numeric ranking scores and ties are outside this strict-label example.',
        inputPolicy='Provide exactly six own data fields on an ordinary or null-prototype object. Check all descriptors, then all six actual finite numbers, then domains in raw order. Four log-probabilities lie in [-8,-1], preferred is numeric0or1, beta lies in [0,2] including negative zero. No coercion, clipping, getters or partial default filling.',
        shapePolicy='One prompt-response pair has scalar log-probabilities, margin, logistic probabilities and loss. Raw log-probabilities form [Model=2,Response=2] in policy/reference then A/B order. The five derivative coordinates are policyA,policyB,referenceA,referenceB,beta. There is no token, batch, hidden mean or parameter axis; preferred has no derivative.',
        probabilityPolicy='Exponentiate each of the four raw log-probabilities separately. Add the policy pair and reference pair, then compute each remaining mass as1-sum. Positive remaining mass belongs to unspecified other outcomes. Never divide by the two-response sum: the pair is not a complete modeled distribution.',
        relativePolicy='Copy chosen and rejected log-probabilities by the label. Compute dPolicy=chosenPolicy-rejectedPolicy, dReference=chosenReference-rejectedReference, delta=dPolicy-dReference and margin=beta*delta, in that order. The reference subtracts its own preference rather than supplying a target probability.',
        objectivePolicy='Compute negMargin=-margin, absMargin=abs(margin), expArgument=-absMargin, t=exp(expArgument), denominator=1+t. If margin>=0, probability=1/denominator then complement=t/denominator; otherwise probability=t/denominator then complement=1/denominator. Next compute logPart=log1p(t), positivePart=max(+0,negMargin), loss=positivePart+logPart. Complement is never1-probability.',
        gradientPolicy='The smooth real loss has margin derivative -complement. Compute negativeBeta=-beta, negativeDelta=-delta, minus=negativeBeta*complement, plus=beta*complement and betaFormal=negativeDelta*complement. For label0 map [minus,plus,plus,minus,betaFormal]; for label1 map [plus,minus,minus,plus,betaFormal]. Reference components are exact copies of the actual policy products.',
        effectivePolicy='All five formal partials describe independently varied coordinates with the other inputs held fixed. Select mask[1,1,0,0,0]: policy entries copy their formal values; frozen reference and beta entries are explicit floating positive zeros. Frozen does not mean a zero formal derivative or reset reference scores. No update or optimizer is run.',
        zeroPolicy='Beta positive or negative zero still evaluates all five exp calls, the log1p call and every declared arithmetic operation. Both signed margin zeros use the nonnegative branch; abs gives positive zero, expArgument negative zero, and max(+0,negMargin) positive zero. Preserve every raw/arithmetic/copy word; at default delta positive zero gives betaFormal negative zero. Frozen effective zeros are positive zero.',
        betaPolicy='At beta zero the real loss is ln2 and policy/reference gradient magnitudes are zero, but formal beta sensitivity is -delta/2 and can be nonzero. Increasing beta decreases real loss when delta>0 and increases it when delta<0. A smaller objective value alone does not establish better response quality.',
        limitsPolicy='The real margin stays in [-28,28]. The stable exponential cannot overflow or underflow in that interval, while other small-beta products may round to signed zero. Log-probability coordinates are editable sensitivities, not already network-logit or neural-parameter gradients; normalized model constraints need an additional chain rule.',
        numericPolicy='Each stated arithmetic primitive is a separate finite binary64 operation with round-to-nearest ties-to-even, no contraction or reassociation. Save the actual native exp/log1p arguments and results in six distinct frames before independent assessment. Display precision never feeds computation; formal gradients evaluate the smooth real chain rule at stored values, not derivatives of the rounding map.',
        admissionPolicy='A separate authority may admit each producer own native words within four ordered finite binary64 word steps of an independently proved correctly rounded reference. Exp at either signed zero requires the exact positive-one word. Then exact-RN replay binds all arithmetic and copies. This per-call policy is not a whole-gradient tolerance, cross-language word equality or physical runtime provenance proof; unresolved reference enclosures fail closed.',
        diagnosticPolicy='The exact-zero centered-difference proof is restricted to all four raw log-probabilities WORD-2, preferred VALUE0, beta WORD+1, policy coordinate0or1 and h WORD2^-10. Verify the complete actual central record, both complete actual endpoint helpers, every native occurrence, paired stable-exp/log1p argument and result words, the common-logPart binade and all exact loss-difference/quotient/gradient words before any zero verdict. Any failed premise fails closed; no other state or coordinate inherits this claim.',
        computePolicy='Work counts describe one evaluation of the declared graph, including all four raw probability displays, one shared stable exponential, one log1p, all formal coordinates and all five effective selections. Copy counts cover the named selection/mapping stages, not serialization or snapshot storage. Frames include setup and finish; tensorCount includes every helper tensor. Counts are source bookkeeping, not timings or hardware evidence.',
        provenance='Self-authored fixed prompt, two benign responses, log-probability defaults and editable strict ranking. This chapter evaluates a transparent pairwise objective without training a model, measuring human preferences or certifying alignment. Runtime validation remains deferred under the FluxGeo hold.',
        rawFields=list(FIELDS), modelKeys=['policy', 'reference'], responseKeys=['A', 'B'],
        preferenceRoles=['chosen', 'rejected'], coordinateKeys=['policyA', 'policyB', 'referenceA', 'referenceB', 'beta'],
        massFields=['sum', 'remaining'], relativeFields=['dPolicy', 'dReference', 'delta', 'margin'],
        stableFields=['negMargin', 'absMargin', 'expArgument', 't', 'denominator', 'probability', 'complement', 'logPart', 'positivePart', 'loss'],
        gradientProductFields=['negativeBeta', 'negativeDelta', 'minus', 'plus', 'betaFormal'],
        elementaryFields=['input', 'output'], elementaryIds=native_ids('pair'),
        elementaryKinds=['exp', 'exp', 'exp', 'exp', 'exp', 'log1p'],
        integerValuePolicy='Preferred, masks, coordinate selectors, shapes, indices and work counts use VALUE comparison. In pair_Raw only preferred at index4 is VALUE; all other mixed-table entries are WORD. pair_Mask is int32 precision0. All other tensors are float64 precision8, with their true arithmetic/copy entries compared by WORD including signed zeros. Text, field order, IDs, kinds, axes and provenance require exact structured/string comparison.')


def _root_projection(evidence):
    helper, inner = _helper_projection(evidence, 'pair')
    raw = evidence['state']
    setup = _frame('setup', SETUP_METADATA, dict(raw), dict(
        **raw, pairCount=1, responseCount=2, differentiableCoordinates=5,
        policyCoordinates=2, frozenCoordinates=3, optimizerSteps=0))
    summaries = dict(preferenceLoss=evidence['loss'], relativeMargin=evidence['margin'],
                     pairwisePreferenceProbability=evidence['probability'],
                     policyChosenGradient=evidence['formalGradient'][0 if raw['preferred'] == 0 else 1])
    work = dict(
        rawExponentialCalls=4, stableExponentialCalls=1, exponentialCalls=5, log1pCalls=1,
        pairSumAdditions=2, remainingMassSubtractions=2, logDifferenceSubtractions=2, relativeSubtractions=1, marginMultiplications=1,
        marginNegations=1, absoluteValues=1, stableArgumentNegations=1, denominatorAdditions=1, probabilityDivisions=2,
        lossMaxSelections=1, lossAdditions=1, gradientNegations=2, gradientMultiplications=3,
        chosenRejectedCopies=4, formalCoordinateCopies=5, effectiveCoordinateSelections=5, enabledGradientCopies=2, frozenPositiveZeros=3,
        elementaryOccurrences=len(evidence['elementary']), frames=len(inner)+2, tensorCount=len(helper['tensors']))
    finish = _frame('finish', FINISH_METADATA,
                    dict(loss=evidence['loss'], margin=evidence['margin'], probability=evidence['probability'],
                         preferred=raw['preferred'], chosenGradient=summaries['policyChosenGradient']),
                    dict(**summaries, **work))
    steps = [setup]+inner+[finish]
    outputs = dict(summaries)
    for step in steps:
        for key, value in step['outputs'].items():
            alias = step['id']+'_'+key
            require(alias not in outputs, 'Independent alias inventory contains a duplicate.')
            outputs[alias] = value
    return dict(status='defined', outputs=outputs, steps=steps, tensors=helper['tensors'], texts=_public_texts())


def _record_evidence(raw, record):
    """Extract candidate leaves, derive their arguments, admit, THEN bind all data."""
    ordered_fields(record, ROOT_FIELDS, 'record: ordered fields differ.')
    require(record['status'] == 'defined', 'record.status: literal differs.')
    require(type(record['steps']) is list and len(record['steps']) == 18, 'record.steps: array shape differs.')
    bit_exact(record['texts'], _public_texts(), 'record.texts')
    elementary = []
    for index, position in enumerate(NATIVE_POSITIONS):
        step = record['steps'][position+1]
        ordered_fields(step, STEP_FIELDS, 'Native frame ordered fields differ.')
        ordered_fields(step['inputs'], ['argument'], 'Native frame input fields differ.')
        ordered_fields(step['outputs'], ['value'], 'Native frame output fields differ.')
        elementary.append(dict(id=step['id'], kind=record['texts']['elementaryKinds'][index],
                               input=step['inputs']['argument'], output=step['outputs']['value']))
    evidence = replay(raw, elementary, native_ids('pair'))
    bit_exact(record, _root_projection(evidence), 'record')
    return evidence


def _verify_record(state, record):
    try:
        raw = raw_state(state)
    except InputFault as error:
        expected = dict(status='unavailable', code=error.code, reason=str(error))
        bit_exact(record, expected, 'record')
        return dict(status='verified-expected-fault', chapter='IV-57',
                    scope='complete-unavailable-record', code=error.code), None
    evidence = _record_evidence(raw, record)
    return dict(status='verified', chapter='IV-57', scope='complete-ordered-public-record',
                frames=len(record['steps']), tensors=len(record['tensors']),
                outputs=len(record['outputs']), texts=len(record['texts']),
                arithmetic=ARITHMETIC, elementaryWordStepCap=ELEMENTARY_WORD_STEP_CAP,
                referenceDecimalPrecision=REFERENCE_PRECISION), evidence


def verify_record(state, record):
    return _verify_record(state, record)[0]


def _endpoint_evidence(endpoint, expected_state, prefix, path):
    ordered_fields(endpoint, ['state', 'evaluation', 'steps'], path+': ordered fields differ.')
    bit_exact(endpoint['state'], expected_state, path+'.state')
    evaluation = endpoint['evaluation']
    ordered_fields(evaluation, HELPER_FIELDS, path+'.evaluation: ordered fields differ.')
    evidence = replay(expected_state, evaluation['elementary'], native_ids(prefix))
    helper, steps = _helper_projection(evidence, prefix)
    bit_exact(evaluation, helper, path+'.evaluation')
    bit_exact(endpoint['steps'], steps, path+'.steps')
    return evidence


def verify_gradient(state, record, packet):
    # Complete whole central record FIRST, before null packet, schema or scope.
    report, central = _verify_record(state, record)
    require(report['status'] == 'verified', 'V3 requires a complete defined central record.')
    ordered_fields(packet, PACKET_FIELDS, 'V3 ordered packet fields differ.')
    coordinate = packet['coordinate']
    require(type(coordinate) in (int, float) and coordinate in (0, 1), 'Only policy coordinate0/1 is in V3 scope.')
    coordinate = int(coordinate)
    bit_exact(central['state'], DEFAULT_STATE, 'V3 default state')
    bit_exact(operand(packet['h'], 'V3 h'), H, 'V3 h')
    bit_exact(packet['state'], central['state'], 'packet.state')
    bit_exact(packet['elementary'], central['elementary'], 'packet.elementary')
    endpoints = []
    for side, operation, prefix in (('plus', '+', 'v3Plus'), ('minus', '-', 'v3Minus')):
        expected = dict(central['state'])
        name = FIELDS[coordinate]
        expected[name] = primitive(operation, expected[name], H)
        endpoints.append(_endpoint_evidence(packet[side], expected, prefix, 'packet.'+side))
    # Admission and COMPLETE endpoint helper/tensor/trace binding precede proof.
    proof = prove_default_pair(central, endpoints[0], endpoints[1], coordinate, packet['h'])
    for key in ('difference', 'denominator', 'central', 'gradient'):
        bit_exact(packet[key], proof[key], 'packet.'+key)
    return dict(status='verified-gradient', chapter='IV-57', scope='complete-central-and-endpoint-records',
                coordinate=coordinate, truncation=0, rounding=0, residual=0,
                arithmetic=ARITHMETIC, elementaryWordStepCap=ELEMENTARY_WORD_STEP_CAP,
                referenceDecimalPrecision=REFERENCE_PRECISION)
