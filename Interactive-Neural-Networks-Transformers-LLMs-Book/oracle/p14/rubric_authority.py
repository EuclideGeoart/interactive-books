"""Independent IV58 mathematics and adopted public binding; checks UNRUN.

Exactly one file-relative generic RN module is reused, never its IV54 adapters,
state, data or aggregate checks. No producer/canonical/NumPy/Decimal imports.
"""
from fractions import Fraction as Q
from copy import deepcopy
import importlib.util
import math
from pathlib import Path
import sys

_GENERIC_PATH = Path(__file__).resolve().parents[1] / 'p13' / 'generalization_authority.py'
_GENERIC_NAME = '_book_iv_p13_generalization_authority'
if _GENERIC_NAME in sys.modules:
    _generic = sys.modules[_GENERIC_NAME]
    if Path(_generic.__file__).resolve() != _GENERIC_PATH:
        raise RuntimeError('Generic authority module identity collision.')
else:
    _spec = importlib.util.spec_from_file_location(_GENERIC_NAME, _GENERIC_PATH)
    _generic = importlib.util.module_from_spec(_spec)
    sys.modules[_GENERIC_NAME] = _generic
    try:
        _spec.loader.exec_module(_generic)
    except BaseException:
        del sys.modules[_GENERIC_NAME]
        raise

Fault = _generic.Fault
SemanticFault = _generic.SemanticFault
require = _generic.require
binary64 = _generic.binary64
word = _generic.word
fraction = _generic.fraction
rn = _generic.rn
primitive = _generic.primitive
bit_exact = _generic.bit_exact

FIELDS = ('scoreA00', 'scoreA01', 'scoreA10', 'scoreA11',
          'scoreB00', 'scoreB01', 'scoreB10', 'scoreB11', 'w', 'tau')
DEFAULT_STATE = dict(zip(FIELDS, (2.0, 0.0, 1.0, 2.0, 0.0, 2.0, 2.0, 1.0, 0.75, 1.25)))
ROWS = ('A0', 'A1', 'B0', 'B1')
CHAPTER = 'IV-58'


def raw_state(value):
    """JSON-carrier guard; all finite checks precede all domain checks.

    JS own descriptors/prototypes/symbols require the parent's JS guard source.
    All ten numeric copies retain float WORDS, including every admitted -0.
    """
    if type(value) is not dict:
        raise SemanticFault('INVALID_INPUT', 'state', 'plain-object')
    if any(type(key) is not str for key in value) or set(value) != set(FIELDS):
        raise SemanticFault('INVALID_INPUT', 'state', 'own-fields')
    raw = {key: value[key] for key in FIELDS}
    for key in FIELDS:
        item = raw[key]
        if type(item) not in (int, float) or (type(item) is float and not math.isfinite(item)):
            raise SemanticFault('NONFINITE', key, 'finite-number')
    for key in FIELDS[:8]:
        item = raw[key]
        if not (0 <= item <= 2 and (type(item) is int or item.is_integer())):
            raise SemanticFault('INVALID_INPUT', key, 'integer-domain')
    for key, high in (('w', 1), ('tau', 2)):
        if not 0 <= raw[key] <= high:
            raise SemanticFault('INVALID_INPUT', key, 'numeric-domain')
    return {key: float(raw[key]) for key in FIELDS}


class Graph:
    """Private mathematical evidence, not a production trace/observer adapter."""
    def __init__(self):
        self.operations = []
        self.identifiers = set()

    def save(self, identifier, kind, inputs, output):
        require(identifier not in self.identifiers, 'Duplicate independent operation.')
        self.identifiers.add(identifier)
        self.operations.append(dict(id=identifier, kind=kind, inputs=inputs, output=output))
        return output

    def op(self, identifier, kind, left, right):
        a, b = binary64(left), binary64(right)
        return self.save(identifier, kind, [a, b], primitive(kind, a, b))

    def absolute(self, identifier, value):
        a = binary64(value)
        return self.save(identifier, 'abs', [a], rn(abs(fraction(a))))

    def rank(self, identifier, left, right):
        a, b = binary64(left), binary64(right)
        return self.save(identifier, 'rank', [a, b], int(a > b)-int(a < b))

    def passes(self, identifier, score, threshold):
        a, b = binary64(score), binary64(threshold)
        return self.save(identifier, '>=', [a, b], int(a >= b))

    def category(self, first, second):
        require(type(first) is int and type(second) is int and
                first in (-1, 0, 1) and second in (-1, 0, 1), 'Rank VALUE required.')
        if first == 0 and second == 0:
            category = 0
        elif first == -second:
            category = 1
        elif first == 0 or second == 0:
            category = 2
        else:
            category = 3
        return self.save('ranks.category', 'category', [first, second], category)


def mechanisms(value):
    """Independent literal RN graph; public serialization is a separate binding."""
    state = raw_state(value)
    graph = Graph()
    w, tau = state['w'], state['tau']
    complement = graph.op('weight.complement', '-', 1.0, w)
    products, scores = [], []
    for index, row in enumerate(ROWS):
        first, second = (state[FIELDS[2*index]], state[FIELDS[2*index+1]])
        p = graph.op(row+'.product0', '*', w, first)
        q = graph.op(row+'.product1', '*', complement, second)
        products.extend((p, q))
        scores.append(graph.op(row+'.score', '+', p, q))
    means = []
    for index, response in enumerate(('A', 'B')):
        summed = graph.op(response+'.sum', '+', scores[2*index], scores[2*index+1])
        means.append(graph.op(response+'.mean', '/', summed, 2.0))
    criterion_means = []
    for response, offset in (('A', 0), ('B', 4)):
        for criterion in range(2):
            summed = graph.op(response+f'.criterion{criterion}.sum', '+',
                              state[FIELDS[offset+criterion]], state[FIELDS[offset+2+criterion]])
            criterion_means.append(graph.op(response+f'.criterion{criterion}.mean', '/', summed, 2.0))
    ranks = [graph.rank('rank.annotator0', scores[0], scores[2]),
             graph.rank('rank.annotator1', scores[1], scores[3]),
             graph.rank('rank.mean', means[0], means[1])]
    category = graph.category(ranks[0], ranks[1])
    targets = scores+means
    passes = [graph.passes('pass.'+name, score, tau)
              for name, score in zip((*ROWS, 'meanA', 'meanB'), targets)]
    criterion_difference, criterion_disagreement = [], []
    for response, offset in (('A', 0), ('B', 4)):
        for criterion in range(2):
            stem = response+f'.criterion{criterion}'
            difference = graph.op(stem+'.difference', '-', state[FIELDS[offset+criterion]],
                                  state[FIELDS[offset+2+criterion]])
            criterion_difference.append(difference)
            criterion_disagreement.append(graph.absolute(stem+'.absolute', difference))
    aggregate_difference, aggregate_disagreement = [], []
    for index, response in enumerate(('A', 'B')):
        difference = graph.op(response+'.aggregateDifference', '-', scores[2*index], scores[2*index+1])
        aggregate_difference.append(difference)
        aggregate_disagreement.append(graph.absolute(response+'.aggregateAbsolute', difference))
    gradient = []
    for index, row in enumerate(ROWS):
        gradient.append(graph.op(row+'.weightDerivative', '-',
                                 state[FIELDS[2*index]], state[FIELDS[2*index+1]]))
    for index, response in enumerate(('A', 'B')):
        summed = graph.op(response+'.derivativeSum', '+', gradient[2*index], gradient[2*index+1])
        gradient.append(graph.op(response+'.weightDerivative', '/', summed, 2.0))
    return dict(state=state, complement=complement, products=products, scores=scores,
                means=means, criterionMeans=criterion_means, ranks=ranks, passes=passes,
                criterionDifference=criterion_difference, criterionDisagreement=criterion_disagreement,
                aggregateDifference=aggregate_difference, aggregateDisagreement=aggregate_disagreement,
                weightGradient=gradient, annotatorAgreementCategory=category, operations=graph.operations)


def _frame(identifier, label, equation, explanation, inputs, outputs):
    return dict(id=identifier, label=label, equation=equation,
                explanation=explanation, inputs=inputs, outputs=outputs)


def _helper_binding(evidence, prefix):
    """Bind adopted metadata to saved independent operations, without arithmetic replay here."""
    events = {event['id']: event for event in evidence['operations']}
    frames = []
    event = events['weight.complement']
    frames.append(_frame(prefix+'_complement', 'Save the context-fit weight once', 'complement=1-w',
        'One actual rounded subtraction supplies every context-fit product. Do not reconstruct an ideal complement or simplify a later score.',
        dict(zip(('one', 'w'), event['inputs'])), dict(complement=event['output'])))
    for row in ROWS:
        p, q, score = (events[row+suffix] for suffix in ('.product0', '.product1', '.score'))
        frames.append(_frame(prefix+'_score_'+row, 'Combine two criterion ratings for one annotator',
            'product0=w*score0; product1=complement*score1; score=product0+product1',
            'Compute both products, including at zero weights, then add their actual saved values. A rating is an invented rubric judgment, not a probability or observed model behavior.',
            dict(w=p['inputs'][0], score0=p['inputs'][1], complement=q['inputs'][0], score1=q['inputs'][1]),
            dict(product0=p['output'], product1=q['output'], score=score['output'])))
    for response in ('A', 'B'):
        summed, mean = events[response+'.sum'], events[response+'.mean']
        frames.append(_frame(prefix+'_mean_'+response, 'Average the two saved annotator scores',
            'sum=annotator0+annotator1; mean=sum/2',
            'Each response mean divides its actual two-score sum by the literal positive two exactly once. A mean can conceal disagreement between annotators.',
            dict(annotator0=summed['inputs'][0], annotator1=summed['inputs'][1], two=mean['inputs'][1]),
            dict(sum=summed['output'], mean=mean['output'])))
    for response in ('A', 'B'):
        for criterion in range(2):
            stem = response+f'.criterion{criterion}'
            summed, mean = events[stem+'.sum'], events[stem+'.mean']
            frames.append(_frame(prefix+'_criterionMean_'+response+str(criterion),
                'Keep one criterion visible across annotators', 'sum=annotator0+annotator1; mean=sum/2',
                'Average the two raw ratings for this response and criterion. Clarity is criterion zero and context fit is criterion one; no weight is applied again.',
                dict(annotator0=summed['inputs'][0], annotator1=summed['inputs'][1], two=mean['inputs'][1]),
                dict(sum=summed['output'], mean=mean['output'])))
    for index, comparison in enumerate(('annotator0', 'annotator1', 'mean')):
        event = events['rank.'+comparison]
        frames.append(_frame(prefix+'_rank_'+str(index), 'Compare the actual saved A and B scores',
            'rank=scoreA>scoreB?1:scoreA<scoreB?-1:0',
            'Comparisons zero and one use their annotator scores; comparison two uses response means. A tie is explicit, with no epsilon, ideal-gap shortcut or tie-to-A rule.',
            dict(zip(('scoreA', 'scoreB'), event['inputs'])), dict(rank=event['output'])))
    event = events['ranks.category']
    frames.append(_frame(prefix+'_agreement', 'Distinguish ties from strict ranking agreement or reversal',
        'category=bothTie?0:oneTie?2:sameStrict?3:1',
        'Category zero means both tie; one means opposite strict orders; two means one tie and one strict order; three means the same strict order. Only the two annotator ranks enter; the mean rank is separate.',
        dict(zip(('rank0', 'rank1'), event['inputs'])), dict(annotatorAgreementCategory=event['output'])))
    for target in (*ROWS, 'meanA', 'meanB'):
        event = events['pass.'+target]
        frames.append(_frame(prefix+'_pass_'+target, 'Apply the inclusive rubric threshold',
            'pass=score>=tau?1:0',
            'Equality passes. This flag describes the chosen threshold for an authored rating matrix; it is neither a safety label nor a probability, and it has no claimed derivative.',
            dict(zip(('score', 'tau'), event['inputs'])), {'pass': event['output']}))
    for response in ('A', 'B'):
        for criterion in range(2):
            stem = response+f'.criterion{criterion}'
            difference, absolute = events[stem+'.difference'], events[stem+'.absolute']
            frames.append(_frame(prefix+'_criterionDisagreement_'+response+str(criterion),
                'Measure disagreement before combining criteria',
                'difference=annotator0-annotator1; disagreement=abs(difference)',
                'Subtract the raw annotator ratings in annotator-zero minus annotator-one order, then take the absolute value. This retains criterion-level disagreement that weighted aggregation can conceal.',
                dict(zip(('annotator0', 'annotator1'), difference['inputs'])),
                dict(difference=difference['output'], disagreement=absolute['output'])))
    for response in ('A', 'B'):
        difference, absolute = events[response+'.aggregateDifference'], events[response+'.aggregateAbsolute']
        frames.append(_frame(prefix+'_aggregateDisagreement_'+response,
            'Measure disagreement after combining criteria',
            'difference=annotator0-annotator1; disagreement=abs(difference)',
            'Use the actual saved weighted scores. Opposing criterion differences can cancel, so a small aggregate disagreement does not establish criterion agreement or annotator correctness.',
            dict(zip(('annotator0', 'annotator1'), difference['inputs'])),
            dict(difference=difference['output'], disagreement=absolute['output'])))
    for row in ROWS:
        event = events[row+'.weightDerivative']
        frames.append(_frame(prefix+'_weightGradient_'+row,
            'Differentiate the real weighted score with respect to w', 'gradient=score0-score1',
            'Hold the integer ratings fixed. This is the formal derivative of the real affine score, not a derivative of the rounded complement, score labels, ranks or threshold decisions.',
            dict(zip(('score0', 'score1'), event['inputs'])), dict(gradient=event['output'])))
    for response in ('A', 'B'):
        summed, gradient = events[response+'.derivativeSum'], events[response+'.weightDerivative']
        frames.append(_frame(prefix+'_weightGradient_mean'+response, 'Average the two formal score sensitivities',
            'sum=annotator0+annotator1; gradient=sum/2',
            'Use the actual two stored formal derivatives in response order, add, then divide by positive two. No optimizer, model update or gradient of a discrete assessment is involved.',
            dict(annotator0=summed['inputs'][0], annotator1=summed['inputs'][1], two=gradient['inputs'][1]),
            dict(sum=summed['output'], gradient=gradient['output'])))
    schemas = (
        ('Raw', [10], ['RawField'], [evidence['state'][key] for key in FIELDS],
         'Actual ten raw numeric words in scoreA00,scoreA01,scoreA10,scoreA11,scoreB00,scoreB01,scoreB10,scoreB11,w,tau order, including score negative zeros; integer admission does not normalize copies.'),
        ('Complement', [1], ['ComplementField'], [evidence['complement']],
         'Actual once-computed binary64 context-fit weight 1-w, reused by all four context-fit products.'),
        ('Products', [2, 2, 2], ['Response', 'Annotator', 'ProductField'], evidence['products'],
         'Actual product0=w*clarity then product1=complement*contextFit, in response A/B then annotator0/1 order; both products are evaluated even at zero weights.'),
        ('Scores', [2, 2], ['Response', 'Annotator'], evidence['scores'],
         'Actual saved sums product0+product1 in A0,A1,B0,B1 order; no algebraic score substitution.'),
        ('Means', [2], ['Response'], evidence['means'],
         'Actual saved two-annotator score sums divided by positive two, response A then B.'),
        ('CriterionMeans', [2, 2], ['Response', 'Criterion'], evidence['criterionMeans'],
         'Actual raw-rating sums divided by positive two in A clarity,A context fit,B clarity,B context fit order; no second weighting.'),
        ('Ranks', [3], ['Comparison'], evidence['ranks'],
         'Actual three-way rank codes for annotator0,annotator1,mean; +1 A,0 tie,-1 B, all integer VALUE roles.'),
        ('Passes', [6], ['ThresholdTarget'], evidence['passes'],
         'Actual inclusive threshold flags in A0,A1,B0,B1,meanA,meanB order; all integer VALUE roles.'),
        ('CriterionDifference', [2, 2], ['Response', 'Criterion'], evidence['criterionDifference'],
         'Actual signed raw-rating differences annotator0-annotator1 in A clarity,A context fit,B clarity,B context fit order.'),
        ('CriterionDisagreement', [2, 2], ['Response', 'Criterion'], evidence['criterionDisagreement'],
         'Actual absolute values of the four saved criterion differences in response then criterion order; abs of either signed zero is positive zero.'),
        ('AggregateDifference', [2], ['Response'], evidence['aggregateDifference'],
         'Actual signed weighted-score differences annotator0-annotator1, response A then B; criterion cancellation can reduce these differences.'),
        ('AggregateDisagreement', [2], ['Response'], evidence['aggregateDisagreement'],
         'Actual absolute values of the two saved aggregate differences, response A then B; these do not replace criterion-level disagreement.'),
        ('WeightGradient', [6], ['ScoreTarget'], evidence['weightGradient'],
         'Actual formal real w derivatives in A0,A1,B0,B1,meanA,meanB order; four raw criterion differences then two stored-gradient means, all floating WORD roles.'),
    )
    tensors = [dict(id=prefix+'_'+name, shape=shape, axes=axes,
                    dtype='int32' if name in ('Ranks', 'Passes') else 'float64', values=values,
                    provenance=provenance, precision=0 if name in ('Ranks', 'Passes') else 8)
               for name, shape, axes, values, provenance in schemas]
    helper = {key: evidence[key] for key in (
        'state', 'complement', 'products', 'scores', 'means', 'criterionMeans', 'ranks', 'passes',
        'criterionDifference', 'criterionDisagreement', 'aggregateDifference', 'aggregateDisagreement', 'weightGradient')}
    helper['tensors'] = tensors
    return helper, frames


def _texts(evidence):
    labels = ['both tie', 'opposite strict orders', 'one tie and one strict order', 'same strict order']
    return dict(
        prompt='Suggest a short break',
        responseLabels=['A', 'B'],
        responseTexts=['Stretch your arms for a moment', 'Look away from your screen for a moment'],
        annotatorLabels=['Fictional annotator 0', 'Fictional annotator 1'],
        criterionLabels=['Clarity', 'Context fit'],
        contextPolicy='The prompt and both responses are authored examples shared with IV57. Eight editable integer ratings belong to two fictional annotators and two invented criteria. They are not observed model outputs, human-study data, probabilities or validated safety labels.',
        inputPolicy='Provide exactly ten own data fields on an ordinary or null-prototype object. Check all descriptors, then all ten actual finite numbers, then all eight integer score domains [0,2], w in [0,1] and tau in [0,2], in raw order. No coercion, clipping, accessors, partial defaults or skipped zero-weight criteria. Every numeric raw copy retains its word, including score, w and tau negative zeros.',
        shapePolicy='Raw ratings use response A/B, annotator0/1, criterion clarity/contextFit row-major order. Products are [Response=2,Annotator=2,ProductField=2]; weighted scores [Response=2,Annotator=2]; response means [Response=2]; criterion tables [Response=2,Criterion=2]. Three comparisons are annotator0,annotator1,mean. Six threshold and score-sensitivity targets are A0,A1,B0,B1,meanA,meanB. No token, batch, model or parameter axis is implied.',
        scorePolicy='Save complement=1-w once. For A0,A1,B0,B1, compute product0=w*score0, product1=complement*score1, then score=product0+product1, in that order. Both products execute at w zero or one. Reuse the actual complement and products; do not simplify a row or renormalize the weights.',
        meanPolicy='For A then B, add the two saved annotator scores and divide by positive two. Next, for A clarity,A context fit,B clarity,B context fit, add the two raw annotator ratings and divide by positive two. These criterion means are unweighted views of the same matrix; no second weighting or hidden mean is applied.',
        rankPolicy='Compare the actual stored A and B operands for annotator0,annotator1 and the response means: +1 means A higher,0 tie,-1 B higher. No epsilon or ideal-score gap replaces the comparison. Agreement category0 means both tie,1 opposite strict orders,2 one tie and one strict order,3 the same strict order. Only the two annotator ranks define that category; the mean rank remains separate.',
        thresholdPolicy='The six flags compare actual A0,A1,B0,B1,meanA,meanB scores against tau with inclusive >=. Equality passes. They describe this chosen rubric threshold, not truth, calibrated confidence or safety. No pass counts or rates are computed, and ranks and thresholds have no claimed derivative.',
        disagreementPolicy='For each response and criterion subtract raw annotator1 from raw annotator0, then take the absolute value. Separately subtract their saved weighted scores, then take that absolute value. Criterion differences can cancel during aggregation: a small aggregate disagreement need not mean agreement on clarity or context fit, and neither measure identifies a correct annotator.',
        gradientPolicy='Hold all eight rating words fixed. Four formal derivatives of the real affine scores with respect to w are score0-score1 in A0,A1,B0,B1 order. Add each response pair of saved derivatives and divide by positive two for meanA and meanB. These six sensitivities are not derivatives of binary64 rounding, integer rating choices, tau, ranks, pass flags or absolute-value kinks. No optimizer or model update is performed.',
        zeroPolicy='All ten raw numbers, state fields, operands and copies use WORD comparison, including score negative zero admitted by integer VALUE membership. Arithmetic keeps its actual signs: 1-(-0) gives positive one, multiplication and division can preserve negative zero, opposite-zero addition gives positive zero, and abs gives positive zero. Rank codes, flags, categories, counts and indices use VALUE. Display rounding or ordinary JSON conversion of -0 to0 cannot establish a word-preserving capture.',
        numericPolicy='Each stated arithmetic primitive is a separate finite binary64 round-to-nearest ties-to-even operation, with no contraction or reassociation. Save actual inputs and outputs once on both sides of each factory frame. Observers are trusted structurally, not branded. There are no exp, log, native elementary-function admission tolerances, hidden model calls or sampled observations. Display precision never feeds computation.',
        boundsPolicy='With admitted ratings0,1,2, the actual rounded complement lies in [0,1] and exact w+complement lies in [1-2^-54,1+2^-54], which rounds to1. Multiplication by2 is exact here, so monotonicity bounds every actual weighted score and mean in [0,2]. Criterion means lie in {0,0.5,1,1.5,2}, and disagreement magnitudes are at most2. These are bounds, not permission to replace literal operations or clamp an output.',
        counterexamplePolicy='For unchanged default ratings, let u=2^-55 and w=1/8+3u. The saved complement is7/8-4u, and actual A1 is15/8-8u, whereas simplifying to RN(2-w) gives15/8. At w=1/2-2^-54, the complement rounds to1/2: annotator0 ranks B, annotator1 ties and both means round to5/4. Real formulas alone therefore cannot determine binary64 ranks near a tie.',
        diagnosticPolicy='The prior score-only centered-difference claim is restricted to exactly all ten default raw words, w=3/4 and h=2^-10, for all six targets A0,A1,B0,B1,meanA,meanB together. Verify the whole actual central record first, then complete fresh v3Plus/v3Minus helper records, traces, tensors, nine unchanged raw words, actual endpoints and quotients before a zero verdict. Plus A1 fails tau while minus and central A1 pass, central at equality. This is a score sensitivity, never a decision gradient or a zero-budget claim for other states.',
        computePolicy='Counts describe the declared scalar graph, three rank decisions, one agreement classification and six threshold comparisons. Frames include setup and finish, and tensorCount includes every pure-helper tensor. There is no total tensor-count cap, native call, model run or optimizer step. Snapshot and alias storage copies are not arithmetic work or hardware measurements. No pass count is hidden in the interface.',
        limitsPolicy='The IV57 training objective and this rubric proxy are different quantities: rubric ratings are neither log-probabilities nor losses. A lower objective does not imply higher rubric scores or safer behavior. Changing weights can reverse a ranking without changing response text; choosing weights or thresholds after viewing examples can overfit this proxy, as in III35. Two invented responses and annotators are no held-out population, empirical agreement study or alignment guarantee. Mathematical record consistency does not authenticate physical execution or rubric validity.',
        provenance='Self-authored fixed prompt, two benign responses, fictional annotators, clarity/context-fit criteria and editable integer scores. The chapter evaluates a transparent rubric and its limits without running a model, measuring behavior, training or certifying safety. Runtime validation remains deferred under the FluxGeo hold.',
        rawFields=list(FIELDS), responseKeys=['A', 'B'], annotatorKeys=['0', '1'],
        criterionKeys=['clarity', 'contextFit'], productFields=['product0', 'product1'],
        comparisonKeys=['annotator0', 'annotator1', 'mean'],
        thresholdTargetKeys=[*ROWS, 'meanA', 'meanB'], scoreTargetKeys=[*ROWS, 'meanA', 'meanB'],
        rankLabels=['B (-1)', 'Tie (0)', 'A (+1)'], agreementCategoryLabels=labels,
        rankResults=[{1: 'A', -1: 'B', 0: 'tie'}[rank] for rank in evidence['ranks']],
        agreementCategory=labels[evidence['annotatorAgreementCategory']],
        passResults=['pass' if flag == 1 else 'fail' for flag in evidence['passes']],
        integerValuePolicy='Only rubric_Ranks and rubric_Passes use int32 precision0; all other tensors use float64 precision8 and every numeric cell is WORD, including all ten rubric_Raw cells. In trace operands, rank0/rank1 and finish rank/savedAgreementCategory are VALUE; every other helper input is WORD. Trace rank, pass, category, setup counts and finish work-count outputs are VALUE; all raw, arithmetic, gradient and mean-summary outputs are WORD. The four primary summaries are WORD,WORD,VALUE,VALUE. Aliases retain their source roles. Exact ordered keys, IDs, labels, equations, explanations, axes, provenance and text require structured/string equality.')


def _root_binding(evidence):
    helper, frames = _helper_binding(evidence, 'rubric')
    raw = evidence['state']
    setup = _frame('setup', 'Set up two authored responses and a fictional rating matrix',
        'raw=[scoreA00,scoreA01,scoreA10,scoreA11,scoreB00,scoreB01,scoreB10,scoreB11,w,tau]; responses=2; annotators=2; criteria=2',
        'The same short-break prompt and responses as IV57 receive invented clarity and context-fit ratings from two fictional annotators. Keep every raw numeric word, then evaluate the rubric without running or updating a model.',
        dict(raw), dict(raw, responseCount=2, annotatorCount=2, criterionCount=2, rawInputCount=10))
    summaries = dict(meanScoreA=evidence['means'][0], meanScoreB=evidence['means'][1],
                     meanRank=evidence['ranks'][2], annotatorAgreementCategory=evidence['annotatorAgreementCategory'])
    work = dict(complementSubtractions=1, scoreMultiplications=8, scoreAdditions=4,
        responseMeanAdditions=2, responseMeanDivisions=2, criterionMeanAdditions=4, criterionMeanDivisions=4,
        rankDecisions=3, agreementClassifications=1, thresholdComparisons=6,
        criterionDifferenceSubtractions=4, criterionAbsoluteValues=4, aggregateDifferenceSubtractions=2,
        aggregateAbsoluteValues=2, weightGradientSubtractions=4, meanGradientAdditions=2, meanGradientDivisions=2,
        nativeElementaryCalls=0, modelRuns=0, optimizerSteps=0, frames=35, tensorCount=13)
    finish = _frame('finish', 'Report saved response means, mean rank and annotator ranking category',
        'meanScoreA=means[0]; meanScoreB=means[1]; meanRank=ranks[2]; annotatorAgreementCategory=savedAgreementCategory',
        'All four summaries copy the complete saved evaluation. A mean rank is separate from agreement between the two annotators. Source counts describe the declared calculation, not measurements of hardware, reliability, training or safety.',
        dict(meanA=evidence['means'][0], meanB=evidence['means'][1], rank=evidence['ranks'][2],
             savedAgreementCategory=evidence['annotatorAgreementCategory']), dict(summaries, **work))
    steps = [setup, *frames, finish]
    outputs = dict(summaries)
    for step in steps:
        for key, value in step['outputs'].items():
            alias = step['id']+'_'+key
            require(alias not in outputs, 'Independent alias collision.')
            outputs[alias] = value
    return dict(status='defined', outputs=outputs, steps=steps, tensors=helper['tensors'], texts=_texts(evidence))


def _fault_record(error):
    field, stage = error.field, error.stage
    if stage == 'plain-object':
        reason = 'state must be a plain object.'
    elif stage == 'own-fields':
        reason = 'state must have exactly '+', '.join(FIELDS)+' as own fields.'
    elif stage == 'finite-number':
        reason = field+' must be an actual finite number.'
    elif stage == 'integer-domain':
        reason = field+' must be an integer between 0 and 2.'
    elif stage == 'numeric-domain':
        reason = field+' must be between 0 and '+('1.' if field == 'w' else '2.')
    else:
        raise error
    return dict(status='unavailable', code=error.code, reason=reason)


def verify_record(state, record):
    try:
        evidence = mechanisms(state)
    except SemanticFault as error:
        expected = _fault_record(error)
        bit_exact(record, expected)
        return dict(status='verified-expected-fault', chapter=CHAPTER,
                    scope='complete-unavailable-record', code=error.code)
    expected = _root_binding(evidence)
    bit_exact(record, expected)
    return dict(status='verified', chapter=CHAPTER, scope='complete-ordered-public-record',
                frames=35, tensors=13, outputs=99, texts=36)


def _ordered(value, keys, path):
    require(type(value) is dict and list(value) == list(keys), path+': ordered fields differ.')


def _prove_default_weight(center, plus, minus, differences, denominator, central):
    """Independent PRIOR affine/representability proof; no check node or fitted budget."""
    h = Q(1, 1024)
    for evidence in (center, plus, minus):
        for event in evidence['operations']:
            kind = event['kind']
            if kind not in ('+', '-', '*', '/'):
                continue
            a, b = map(fraction, event['inputs'])
            if kind == '+':
                exact = a+b
            elif kind == '-':
                exact = a-b
            elif kind == '*':
                exact = a*b
            else:
                exact = a/b
            require(fraction(event['output']) == exact, 'Default graph operation is not exactly representable.')
    real_targets = []
    for evidence in (plus, minus):
        state = evidence['state']
        w = fraction(state['w'])
        require(w == Q(3, 4)+(h if evidence is plus else -h), 'Real endpoint differs.')
        scores = [w*fraction(state[FIELDS[2*i]])+(1-w)*fraction(state[FIELDS[2*i+1]]) for i in range(4)]
        targets = scores+[(scores[0]+scores[1])/2, (scores[2]+scores[3])/2]
        require(list(map(fraction, evidence['scores']+evidence['means'])) == targets,
                'Actual endpoint targets differ from the real affine graph.')
        real_targets.append(targets)
    slopes = [fraction(center['state'][FIELDS[2*i]])-fraction(center['state'][FIELDS[2*i+1]]) for i in range(4)]
    slopes += [(slopes[0]+slopes[1])/2, (slopes[2]+slopes[3])/2]
    require(slopes == [Q(2), Q(-1), Q(-2), Q(1), Q(1, 2), Q(-1, 2)], 'Prior slopes differ.')
    require(fraction(denominator) == 2*h, 'Actual denominator is not exact positive 2h.')
    for index in range(6):
        exact_difference = real_targets[0][index]-real_targets[1][index]
        require(fraction(differences[index]) == exact_difference, 'Endpoint subtraction rounded.')
        require(exact_difference/(2*h) == slopes[index], 'Real affine centered identity differs.')
        require(fraction(central[index]) == exact_difference/(2*h), 'Actual quotient rounded.')
        bit_exact(central[index], center['weightGradient'][index], 'six-target gradient identity')


def verify_gradient(state, record, packet):
    """Whole actual central verification is FIRST, even before packet/null/scope."""
    report = verify_record(state, record)
    require(report['status'] == 'verified', 'A complete defined central record is required.')
    center = mechanisms(state)
    require(all(word(center['state'][key]) == word(DEFAULT_STATE[key]) for key in FIELDS),
            'V3 requires all ten exact default raw words.', 'INVALID_SCOPE')
    _ordered(packet, ('h', 'state', 'plus', 'minus', 'difference', 'denominator', 'central', 'gradient'), 'packet')
    bit_exact(packet['h'], rn(Q(1, 1024)), 'packet.h')
    bit_exact(packet['state'], center['state'], 'packet.state')
    raw = {key: binary64(value) for key, value in zip(FIELDS, record['tensors'][0]['values'])}
    bit_exact(packet['state'], raw, 'packet.state actual central Raw copy')
    endpoints = []
    actual_targets = []
    for side, kind, prefix in (('plus', '+', 'v3Plus'), ('minus', '-', 'v3Minus')):
        endpoint = packet[side]
        _ordered(endpoint, ('state', 'evaluation', 'steps'), 'packet.'+side)
        endpoint_state = dict(raw)
        endpoint_state['w'] = primitive(kind, raw['w'], packet['h'])
        bit_exact(endpoint['state'], endpoint_state, 'packet.'+side+'.state actual w+/-h and nine copies')
        evidence = mechanisms(endpoint_state)
        helper, steps = _helper_binding(evidence, prefix)
        bit_exact(endpoint['evaluation'], helper, 'packet.'+side+'.evaluation')
        bit_exact(endpoint['steps'], steps, 'packet.'+side+'.steps')
        bit_exact(endpoint['evaluation']['state'], endpoint_state, 'endpoint helper state copy')
        endpoints.append(evidence)
        actual_targets.append([binary64(value) for value in endpoint['evaluation']['scores']+endpoint['evaluation']['means']])
    differences = [primitive('-', a, b) for a, b in zip(*actual_targets)]
    denominator = primitive('*', 2.0, packet['h'])
    central = [primitive('/', value, denominator) for value in differences]
    bit_exact(packet['difference'], differences, 'packet.difference all six actual endpoint differences')
    bit_exact(packet['denominator'], denominator, 'packet.denominator')
    bit_exact(packet['central'], central, 'packet.central all six actual quotients')
    gradient = [binary64(value) for value in record['tensors'][12]['values']]
    bit_exact(packet['gradient'], gradient, 'packet.gradient actual central WeightGradient copy')
    bit_exact(gradient, center['weightGradient'], 'actual central formal gradients')
    require([packet['plus']['evaluation']['passes'][1], packet['minus']['evaluation']['passes'][1],
             record['tensors'][7]['values'][1]] == [0, 1, 1], 'Required A1 threshold crossing differs.')
    _prove_default_weight(center, endpoints[0], endpoints[1], differences, denominator, central)
    bit_exact(packet['central'], packet['gradient'], 'actual quotient/gradient six-target identities')
    return dict(status='verified-gradient', chapter=CHAPTER, scope='complete-central-and-endpoint-records',
                parameter='w', targets=6, truncation=0, rounding=0, residual=0)


def _exact(actual, expected):
    """Hand rational anchors are mechanism checks, never a public verifier."""
    if type(expected) is list:
        assert type(actual) is list and len(actual) == len(expected)
        for item, target in zip(actual, expected):
            _exact(item, target)
    elif type(expected) is str:
        target = Q(expected)
        assert type(actual) is float and fraction(actual) == target
        assert word(actual) == word(rn(target))
    else:
        assert type(expected) is int and type(actual) is int and actual == expected


def _hand_state(replacement):
    state = dict(DEFAULT_STATE)
    for key, value in replacement.items():
        exact = Q(value)
        state[key] = rn(exact)
        assert fraction(state[key]) == exact
    return state


def check_hand_anchors(fixture):
    assert fixture['chapter'] == CHAPTER and fixture['rawFields'] == list(FIELDS)
    assert [word(DEFAULT_STATE[key]) for key in FIELDS] == fixture['defaultWords']
    for case in fixture['handCases']:
        evidence = mechanisms(_hand_state(case['replace']))
        for key, expected in case['expected'].items():
            _exact(evidence[key], expected)
        assert all(0 <= score <= 2 for score in evidence['scores']+evidence['means'])
        bit_exact([evidence['state'][key] for key in FIELDS],
                  [raw_state(_hand_state(case['replace']))[key] for key in FIELDS])


def check_rounded_cases(fixture):
    first, second = fixture['roundedCases']
    first_state = _hand_state({'w': first['w']})
    evidence = mechanisms(first_state)
    alternate = primitive('-', 2.0, first_state['w'])
    assert word(first_state['w']) == first['wWord']
    assert word(evidence['complement']) == first['complementWord']
    assert word(evidence['scores'][1]) == first['scoreA1Word']
    assert word(alternate) == first['simplifiedWord']
    assert word(evidence['scores'][1]) != word(alternate)
    second_state = _hand_state({'w': second['w']})
    evidence = mechanisms(second_state)
    assert word(second_state['w']) == second['wWord']
    for key, expected in second['expected'].items():
        _exact(evidence[key], expected)
    assert [word(score) for score in evidence['scores']] == second['scoreWords']
    # Actual stored scores produce one strict/one tie and a tied mean.
    assert evidence['ranks'] == [-1, 0, 0] and evidence['annotatorAgreementCategory'] == 2


def check_raw_guards():
    def rejected(value, code, field, stage):
        try:
            raw_state(value)
        except SemanticFault as error:
            assert (error.code, error.field, error.stage) == (code, field, stage)
        else:
            raise AssertionError('Invalid input admitted.')
    rejected(None, 'INVALID_INPUT', 'state', 'plain-object')
    class Subclass(dict):
        pass
    rejected(Subclass(DEFAULT_STATE), 'INVALID_INPUT', 'state', 'plain-object')
    rejected({key: value for key, value in DEFAULT_STATE.items() if key != 'tau'},
             'INVALID_INPUT', 'state', 'own-fields')
    rejected(dict(DEFAULT_STATE, extra=0), 'INVALID_INPUT', 'state', 'own-fields')
    for key in FIELDS:
        for value in (True, '0', None, math.inf, -math.inf, math.nan):
            rejected(dict(DEFAULT_STATE, **{key: value}), 'NONFINITE', key, 'finite-number')
        high = 1 if key == 'w' else 2
        stage = 'integer-domain' if key in FIELDS[:8] else 'numeric-domain'
        for value in (-1, high+1, 10**1000):
            rejected(dict(DEFAULT_STATE, **{key: value}), 'INVALID_INPUT', key, stage)
    for key in FIELDS[:8]:
        rejected(dict(DEFAULT_STATE, **{key: 0.5}), 'INVALID_INPUT', key, 'integer-domain')
    rejected(dict(DEFAULT_STATE, scoreA00=3, tau=math.nan), 'NONFINITE', 'tau', 'finite-number')
    rejected(dict(DEFAULT_STATE, w=0, scoreA00=3), 'INVALID_INPUT', 'scoreA00', 'integer-domain')
    rejected(dict(DEFAULT_STATE, w=1, scoreA01=3), 'INVALID_INPUT', 'scoreA01', 'integer-domain')
    for key in FIELDS:
        evidence = mechanisms(dict(DEFAULT_STATE, **{key: -0.0}))
        assert type(evidence['state'][key]) is float and word(evidence['state'][key]) == '8000000000000000'
    evidence = mechanisms(dict(DEFAULT_STATE, scoreA00=-0.0))
    assert word(evidence['products'][0]) == '8000000000000000'
    assert word(evidence['scores'][0]) == '0000000000000000'
    assert word(Graph().absolute('negativeZero', -0.0)) == '0000000000000000'
    # Same strict in either direction and one tie/one strict in either direction.
    for first, second, expected in ((0, 0, 0), (1, -1, 1), (-1, 1, 1),
                                    (0, 1, 2), (-1, 0, 2), (1, 1, 3), (-1, -1, 3)):
        assert Graph().category(first, second) == expected


def check_prior_default(fixture):
    """PRIOR six-score theorem, not an actual record/V3 acceptance hook."""
    proof = fixture['priorDefaultWeight']
    h = rn(Q(proof['h']))
    assert fraction(h) == Q(1, 1024)
    center = mechanisms(DEFAULT_STATE)
    endpoints = []
    for side, kind in (('plus', '+'), ('minus', '-')):
        state = dict(center['state'])
        state['w'] = primitive(kind, state['w'], h)
        endpoint = mechanisms(state)
        assert all(word(endpoint['state'][key]) == word(center['state'][key])
                   for key in FIELDS if key != 'w')
        assert word(endpoint['state']['w']) == word(rn(Q(proof[side]['w'])))
        for key, expected in proof[side]['expected'].items():
            _exact(endpoint[key], expected)
        endpoints.append(endpoint)
    plus, minus = endpoints
    plus_targets, minus_targets = plus['scores']+plus['means'], minus['scores']+minus['means']
    differences = [primitive('-', a, b) for a, b in zip(plus_targets, minus_targets)]
    denominator = primitive('*', 2.0, h)
    assert denominator > 0
    central = [primitive('/', value, denominator) for value in differences]
    _exact(differences, proof['difference'])
    _exact(denominator, proof['denominator'])
    _exact(central, proof['central'])
    _exact(center['weightGradient'], proof['gradient'])
    bit_exact(central, center['weightGradient'])
    assert [plus['passes'][1], minus['passes'][1], center['passes'][1]] == proof['a1PassPlusMinusCenter']
    for evidence in (center, plus, minus):
        for event in evidence['operations']:
            kind = event['kind']
            if kind not in ('+', '-', '*', '/'):
                continue
            a, b = (fraction(value) for value in event['inputs'])
            if kind == '+':
                exact = a+b
            elif kind == '-':
                exact = a-b
            elif kind == '*':
                exact = a*b
            else:
                exact = a/b
            assert fraction(event['output']) == exact
    # The exact real affine target has the same endpoint values; truncation is zero.
    for evidence in (plus, minus):
        state = evidence['state']
        w = fraction(state['w'])
        real_scores = [w*fraction(state[FIELDS[2*i]])+(1-w)*fraction(state[FIELDS[2*i+1]])
                       for i in range(4)]
        real_targets = real_scores+[(real_scores[0]+real_scores[1])/2,
                                   (real_scores[2]+real_scores[3])/2]
        assert [fraction(value) for value in evidence['scores']+evidence['means']] == real_targets
    assert [fraction(value) for value in differences] == [a-b for a, b in
            zip(map(fraction, plus_targets), map(fraction, minus_targets))]
    assert all(fraction(value) == fraction(diff)/fraction(denominator)
               for value, diff in zip(central, differences))


def check_fault_anchors(fixture):
    """Independent hand-authored complete unavailable records, no successful baseline."""
    for case in fixture['faultCases']:
        state = case['state'] if 'state' in case else dict(DEFAULT_STATE, **case['replace'])
        report = verify_record(state, case['record'])
        assert report == dict(status='verified-expected-fault', chapter=CHAPTER,
                              scope='complete-unavailable-record', code=case['record']['code'])
        for key in ('status', 'code', 'reason'):
            changed = dict(case['record'])
            changed[key] += ' changed'
            _rejected(lambda: verify_record(state, changed))


def check_first(fixture):
    """Explicit entry only; ordinary imports/helpers/queries never invoke checks."""
    if not __debug__:
        raise AssertionError('Assertions must be enabled.')
    _generic.check_primitives()
    check_raw_guards()
    check_hand_anchors(fixture)
    check_rounded_cases(fixture)
    check_prior_default(fixture)
    check_fault_anchors(fixture)


def _rejected(call):
    try:
        call()
    except Fault as error:
        return error
    raise AssertionError('Isolated meaningful mutation admitted.')


def _edit_copy(baseline, path, value):
    changed = deepcopy(baseline)
    parent = changed
    for key in path[:-1]:
        parent = parent[key]
    parent[path[-1]] = value
    return changed


def _reject_edit(query, baseline, path, value):
    return _rejected(lambda: query(_edit_copy(baseline, path, value)))


def check_record_mutations(state, record):
    """Supplied COMPLETE actual baseline FIRST; isolated changes, no universal claim."""
    report = verify_record(state, record)
    if not __debug__:
        raise AssertionError('Assertions must be enabled.')
    query = lambda candidate: verify_record(state, candidate)
    _rejected(lambda: query(dict(record, extra=0)))
    _rejected(lambda: query(dict(reversed(list(record.items())))))
    for key in record:
        _rejected(lambda key=key: query({name: value for name, value in record.items() if name != key}))
    if report['status'] == 'verified-expected-fault':
        for key in ('status', 'code', 'reason'):
            _reject_edit(query, record, (key,), record[key]+' changed')
        return
    for key, value in record['outputs'].items():
        _reject_edit(query, record, ('outputs', key), primitive('+', value, 1.0))
    _reject_edit(query, record, ('outputs',), dict(reversed(list(record['outputs'].items()))))
    _reject_edit(query, record, ('steps',), record['steps'][:-1])
    _reject_edit(query, record, ('steps',), list(reversed(record['steps'])))
    for index, step in enumerate(record['steps']):
        for key in ('id', 'label', 'equation', 'explanation'):
            _reject_edit(query, record, ('steps', index, key), step[key]+' changed')
        for side in ('inputs', 'outputs'):
            for key, value in step[side].items():
                _reject_edit(query, record, ('steps', index, side, key), primitive('+', value, 1.0))
    _reject_edit(query, record, ('tensors',), record['tensors'][:-1])
    _reject_edit(query, record, ('tensors',), list(reversed(record['tensors'])))
    for index, tensor in enumerate(record['tensors']):
        for key in ('id', 'dtype', 'provenance'):
            _reject_edit(query, record, ('tensors', index, key), tensor[key]+' changed')
        _reject_edit(query, record, ('tensors', index, 'precision'), tensor['precision']+1)
        _reject_edit(query, record, ('tensors', index, 'axes', 0), tensor['axes'][0]+' changed')
        _reject_edit(query, record, ('tensors', index, 'shape', 0), tensor['shape'][0]+1)
        for cell, value in enumerate(tensor['values']):
            _reject_edit(query, record, ('tensors', index, 'values', cell), primitive('+', value, 1.0))
    for key, value in record['texts'].items():
        replacement = value+' changed' if type(value) is str else [*value, 'changed']
        _reject_edit(query, record, ('texts', key), replacement)
    _reject_edit(query, record, ('texts',), dict(reversed(list(record['texts'].items()))))
    # Every raw score/w/tau copy remains WORD even if carried by an integer spelling.
    for index, key in enumerate(FIELDS):
        changed_word = primitive('*', -1.0, record['steps'][0]['inputs'][key])
        for path in (('steps', 0, 'inputs', key), ('steps', 0, 'outputs', key),
                     ('outputs', 'setup_'+key), ('tensors', 0, 'values', index)):
            _reject_edit(query, record, path, changed_word)
    # Explicit role map: signed zero changes in VALUE decisions/counts may pass.
    value_paths = [('outputs', 'meanRank'), ('outputs', 'annotatorAgreementCategory')]
    for index, step in enumerate(record['steps']):
        identifier = step['id']
        for key in step['inputs']:
            if identifier == 'rubric_agreement' or (identifier == 'finish' and key in ('rank', 'savedAgreementCategory')):
                value_paths.append(('steps', index, 'inputs', key))
        for key in step['outputs']:
            is_value = ((identifier == 'setup' and key not in FIELDS) or
                        identifier.startswith(('rubric_rank_', 'rubric_pass_')) or identifier == 'rubric_agreement' or
                        (identifier == 'finish' and key not in ('meanScoreA', 'meanScoreB')))
            if is_value:
                value_paths.extend((('steps', index, 'outputs', key), ('outputs', identifier+'_'+key)))
    for index in (6, 7):
        value_paths.extend(('tensors', index, 'values', cell) for cell in range(len(record['tensors'][index]['values'])))
    for path in value_paths:
        value = record
        for key in path:
            value = value[key]
        if value == 0:
            assert query(_edit_copy(record, path, -0.0))['status'] == 'verified'


def check_v3_mutations(state, record, packet):
    """Supplied complete actual central AND packet verify before any mutation."""
    verify_gradient(state, record, packet)
    if not __debug__:
        raise AssertionError('Assertions must be enabled.')
    check_record_mutations(state, record)
    query = lambda candidate: verify_gradient(state, record, candidate)
    _rejected(lambda: query(None))
    _rejected(lambda: query(dict(packet, extra=0)))
    _rejected(lambda: query(dict(reversed(list(packet.items())))))
    for key in packet:
        _rejected(lambda key=key: query({name: value for name, value in packet.items() if name != key}))
    for key in ('h', 'denominator'):
        _reject_edit(query, packet, (key,), primitive('*', packet[key], 2.0))
    for key in ('difference', 'central', 'gradient'):
        for index, value in enumerate(packet[key]):
            _reject_edit(query, packet, (key, index), primitive('+', value, 1.0))
    for key in FIELDS:
        _reject_edit(query, packet, ('state', key), primitive('*', -1.0, packet['state'][key]))
    for side in ('plus', 'minus'):
        endpoint = packet[side]
        _reject_edit(query, packet, (side,), dict(endpoint, extra=0))
        _reject_edit(query, packet, (side,), dict(reversed(list(endpoint.items()))))
        for key in endpoint:
            _reject_edit(query, packet, (side,), {name: value for name, value in endpoint.items() if name != key})
        helper = endpoint['evaluation']
        _reject_edit(query, packet, (side, 'evaluation'), dict(helper, extra=0))
        _reject_edit(query, packet, (side, 'evaluation'), dict(reversed(list(helper.items()))))
        for key in helper:
            _reject_edit(query, packet, (side, 'evaluation'), {name: value for name, value in helper.items() if name != key})
        for key in FIELDS:
            for path in ((side, 'state', key), (side, 'evaluation', 'state', key)):
                _reject_edit(query, packet, path, primitive('*', -1.0, endpoint['state'][key]))
        _reject_edit(query, packet, (side, 'evaluation', 'complement'), 0.25)
        for key in ('products', 'scores', 'means', 'criterionMeans', 'ranks', 'passes', 'criterionDifference',
                    'criterionDisagreement', 'aggregateDifference', 'aggregateDisagreement', 'weightGradient'):
            for index, value in enumerate(helper[key]):
                _reject_edit(query, packet, (side, 'evaluation', key, index), primitive('+', value, 1.0))
        _reject_edit(query, packet, (side, 'evaluation', 'tensors'), helper['tensors'][:-1])
        for index, tensor in enumerate(helper['tensors']):
            for key in ('id', 'dtype', 'provenance'):
                _reject_edit(query, packet, (side, 'evaluation', 'tensors', index, key), tensor[key]+' changed')
            _reject_edit(query, packet, (side, 'evaluation', 'tensors', index, 'precision'), tensor['precision']+1)
            _reject_edit(query, packet, (side, 'evaluation', 'tensors', index, 'shape', 0), tensor['shape'][0]+1)
            _reject_edit(query, packet, (side, 'evaluation', 'tensors', index, 'axes', 0), tensor['axes'][0]+' changed')
            for cell, value in enumerate(tensor['values']):
                _reject_edit(query, packet, (side, 'evaluation', 'tensors', index, 'values', cell), primitive('+', value, 1.0))
        for index, key in enumerate(FIELDS):
            _reject_edit(query, packet, (side, 'evaluation', 'tensors', 0, 'values', index),
                         primitive('*', -1.0, endpoint['state'][key]))
        _reject_edit(query, packet, (side, 'steps'), endpoint['steps'][:-1])
        _reject_edit(query, packet, (side, 'steps'), list(reversed(endpoint['steps'])))
        for index, step in enumerate(endpoint['steps']):
            for key in ('id', 'label', 'equation', 'explanation'):
                _reject_edit(query, packet, (side, 'steps', index, key), step[key]+' changed')
            for group in ('inputs', 'outputs'):
                for key, value in step[group].items():
                    _reject_edit(query, packet, (side, 'steps', index, group, key), primitive('+', value, 1.0))
        for index, flag in enumerate(helper['passes']):
            if flag == 0:
                assert query(_edit_copy(packet, (side, 'evaluation', 'passes', index), -0.0))['status'] == 'verified-gradient'
    bad_record = _edit_copy(record, ('steps', 0, 'label'), record['steps'][0]['label']+' changed')
    central_error = _rejected(lambda: verify_gradient(state, bad_record, None))
    packet_error = _rejected(lambda: verify_gradient(state, record, None))
    assert 'record.steps[0].label' in str(central_error)
    assert str(central_error) != str(packet_error)
