"""IV52 complete public binder; SOURCE ONLY, all checks UNRUN.

Only independent training_authority -> old independent authorities are loaded.
Queries never invoke declared check leaves. This is conditional binary64 evidence,
not a claim that the host implements the stated RN/elementary premises.
"""
from copy import deepcopy
from pathlib import Path
import importlib.util
import json
import math
import sys

_spec = importlib.util.spec_from_file_location(
    '_iv52_independent_training', Path(__file__).resolve().with_name('training_authority.py'))
_p = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(_p)
_a, _rn = _p._a, _p._rn
Fault, require, exact = _p.Fault, _p.require, _p.exact
DEFAULT_STATE = _p.DEFAULT_STATE
PREMISES = ('separate binary64 RN-even +,-,*,/; gradual underflow; no FMA',
            'deterministic elementary results within four ULP at actual operands',
            'outward Decimal120 elementary bounds; rational Taylor sin/cos bounds',
            'beta**1 is the exact beta copy at the sole first Adam timestep')


def public_fault(error, state):
    field, stage = error.field, error.stage
    if stage == 'plain-object':
        reason = 'state must be a plain object.'
    elif stage == 'own-fields':
        reason = 'state must have exactly '+', '.join(_p.FIELDS)+' as own fields.'
    elif stage == 'string-type':
        reason = field+' must be an actual string, without coercion.'
    elif stage == 'finite-number':
        reason = field+' must be an actual finite number.'
    elif stage == 'numeric-domain':
        if field == 'merges':
            reason = 'merges must be an integer from 0 to 2.'
        elif field == 'batchSize':
            reason = 'batchSize must be 1 or 2.'
        elif field in _p.PARAMETERS[:10]:
            reason = field+' must be between -2 and 2.'
        elif field in _p.PARAMETERS[10:]:
            reason = field+' must be between -4 and 4.'
        elif field in ('beta1', 'beta2'):
            reason = field+' must be at least 0 and less than 1.'
        elif field == 'epsilon':
            reason = 'epsilon must be between 1e-8 and 1.'
        elif field == 'eta':
            reason = 'eta must be between 0 and 1.'
        else:
            reason = field+' must be numeric 0 or 1.'
    elif stage == 'utf16-bound':
        reason = field+': more than 2 UTF-16 units necessarily exceeds this 2-byte field.'
    elif stage == 'strict-surrogates':
        failure = error.__cause__
        require(isinstance(failure, UnicodeDecodeError), 'Missing native UTF-16 fault evidence.')
        offset = failure.start//2
        units = state[field].encode('utf-16-le', errors='surrogatepass')
        word = int.from_bytes(units[2*offset:2*offset+2], 'little')
        kind = 'high' if 0xD800 <= word <= 0xDBFF else 'low'
        reason = f'{field}: Unpaired {kind} surrogate at UTF-16 offset {offset}.'
    elif stage == 'utf8-bound':
        reason = field+': the actual UTF-8 encoding exceeds 2 bytes; shorten this field explicitly.'
    elif stage == 'alphabet':
        reason = field+': only raw a/b letters are supported; no trimming or normalization is performed.'
    elif stage == 'empty':
        reason = field+': provide a nonempty document; its first content piece is given.'
    elif stage == 'all-masked':
        reason = 'No selected real target has mask 1; the masked mean is undefined.'
    else:
        raise Fault('INVALID_WITNESS', 'Unknown independent semantic fault stage.')
    return dict(status='unavailable', code=error.code, reason=reason)


def texts_for(raw, active):
    return dict(docA=raw['docA'], docB=raw['docB'],
        trainingScope='Actual readout-only training of ten U weights and five biases. The old embedding, causal attention, RoPE, normalization and 2x3x2 FFN stay fixed at actual defaults. No full Transformer backpropagation is claimed.',
        tokenizerPolicy='Two actual IV51 document-helper calls reuse the full old EOS-off IV39 records with fixed corpus abab. Append exactly one explicit EOS per document; no normalization, lookup substitute or retokenization.',
        batchPolicy='Batch size 1 selects A; 2 selects A then B. Both raw documents and all four masks validate and both tokenizers run. Each selected document has its own old B=1 forward with positions restarting at zero; no arbitrary packed-mask decoder is claimed.',
        objectivePolicy='The first piece is given. Score every selected real shifted target, including EOS, with its requested 0/1 loss mask. Sum mask*NLL in A then B position order and divide once by the total included targets. Unused raw mask slots create no row.',
        gradientPolicy='Active logit derivatives are mask*(P-indicator)/N. Inactive five-class slots have structural zero gradients without invented probabilities. Contract all fifteen parameter gradients from the actual saved old Y and probabilities.',
        updatePolicy=('One simultaneous SGD update from the same old gradient vector. Unused Adam m/v stay zero and tAdam stays 0; completedUpdates becomes 1.' if raw['optimizer'] == 0 else
                      'One simultaneous Adam update from zero moments; tAdam becomes 1. Bias corrections are computed once; epsilon is outside sqrt. Eta 0 may preserve weights while moments and counters change.'),
        postPolicy='Actual old Y is independent of U/bias. Recompute finite updated affine readout, old directDistribution and factored NLL on that same Y. No second full forward or reuse of readout-dependent cache evidence; no raw bound check or clipping of updated weights.',
        numericCoherence='Public helpers validate numeric structure and finite domains, not encoder origin or objective identity. The wrapper supplies actual old Y and same-evaluation probabilities/classes/targets/masks and retains their complete witnesses.',
        lossChangePolicy='A real update can increase, decrease or preserve this masked objective. These values are computed from the supplied authored toy data, not a generated learning curve or a monotonicity promise.',
        provenance='Authored raw a/b documents, fixed authored tokenizer corpus abab, deterministic old model defaults; no random stream, external corpus, pretrained model or hidden history.',
        modelVocabulary=[f'compact row {c}: public ID {identifier}' for c, identifier in enumerate(active)])


def bind_tokenizer(w, doc, prefix):
    old = doc['oldRecord']
    for step in old['steps']:
        w.step(prefix+'_'+step['id'], step['inputs'], step['outputs'], _a.text_prose(step['id'], step['inputs']))
    w.extend_tensors(old['tensors'], prefix+'_', f'Actual {prefix} IV39 call; fixed corpus abab, EOS off. ')
    return ({prefix+'_'+key: old['outputs'][key] for key in _a.TOKENIZER_SUMMARY},
            {prefix+'_'+key: value for key, value in old['texts'].items()})


def take_full(w, prepared, j):
    """Extract only after full public shape checks; independently prove all old evidence."""
    ids = prepared['documents'][j]['inputIDs']
    T, V = len(ids), len(prepared['activeIDs'])
    count, prefix = T*T+43*T+3*T*V+4, 'forward'+'AB'[j]
    public = w.record['steps'][len(w.steps):len(w.steps)+count]
    require(len(public) == count, 'Missing complete isolated old forward.')
    saved_steps = []
    for step in public:
        require(step['id'].startswith(prefix+'_'), 'Old forward step scope/order differs.')
        saved_steps.append(dict(step, id=step['id'][len(prefix)+1:]))
    context = f'Actual isolated {prefix} at initial weights; positions restart at zero. '
    scoped = w.record['tensors'][len(w.tensors):len(w.tensors)+57]
    require(len(scoped) == 57, 'Missing all 57 isolated old tensors.')
    saved_tensors = []
    for tensor in scoped:
        require(tensor['id'].startswith(prefix+'_') and tensor['provenance'].startswith(context),
                'Old tensor scope/provenance differs.')
        saved_tensors.append(dict(tensor, id=tensor['id'][len(prefix)+1:], provenance=tensor['provenance'][len(context):]))
    w.steps.extend(public)
    w.tensors.extend(scoped)
    return dict(steps=saved_steps, tensors=saved_tensors)


def training_leaves(record, prepared):
    by_id = {step['id']: step for step in record['steps']}
    def output(identifier, key):
        require(identifier in by_id and key in by_id[identifier]['outputs'], 'Missing elementary evidence '+identifier+'.'+key)
        return by_id[identifier]['outputs'][key]
    leaves = {}
    if prepared['state']['optimizer'] == 1:
        for k, key in enumerate(_p.PARAMETERS):
            leaves['optimizer.'+key+'.root'] = output(f'optimizer_parameter_{k}', 'root')
    V = len(prepared['activeIDs'])
    for r, row in enumerate(prepared['rows']):
        prefix = f'post{"AB"[row["doc"]]}_{row["position"]}_class'
        for c in range(V):
            leaves[f'after.row{r}.distribution.term{c}'] = output(prefix+f'_exp_{c}', 'term')
        leaves[f'after.row{r}.distribution.logS'] = output(prefix+'_normalize', 'logS')
    return leaves


def bind_loss(w, identifier, row, dist, loss, previous, running):
    w.step(identifier, dict(docID=row['doc'], position=row['position'], targetID=row['targetID'],
        targetRow=row['targetRow'], mask=row['mask'], max=dist['max'], targetLogit=loss['targetLogit'],
        logS=dist['logS'], probability=loss['probability'], previousSum=previous),
        dict(gap=loss['gap'], nll=loss['nll'], weightedNLL=loss['weightedNLL'], lossSum=running),
        (f'Score document {row["doc"]}, position {row["position"]}',
         'gap=max-targetLogit; nll=gap+logS; weightedNLL=mask*nll; lossSum=previousSum+weightedNLL',
         'Keep even a masked row’s genuine distribution and NLL. Factored finite NLL avoids probability clipping and rounded LSE subtraction; accumulate A then B in position order.'))


def bind_readout(w, prefix, y, theta, active, dist):
    """Complete finiteReadout steps and all eleven returned distribution tensors."""
    V = len(active)
    for c in range(V):
        p0, p1, total = dist['products'][c]
        w.step(prefix+f'_readout_{c}', dict(c=c, y0=y[0], u0=theta[c], y1=y[1], u1=theta[5+c], bias=theta[10+c]),
            dict(product0=p0, product1=p1, sum=total, logit=dist['logits'][c]),
            (f'Updated readout class {c}', 'product0=y0*u0; product1=y1*u1; sum=product0+product1; logit=sum+bias',
             'Two fixed-feature products in feature order, then bias last. Derived finite weights have no initial-editor bounds.'))
    zinputs = {f'z{c}': value for c, value in enumerate(dist['logits'])}
    w.step(prefix+'_class_max', zinputs, dict(max=dist['max']),
        ('Find the maximum active computed logit', 'max=max(z0,...,z[V-1])',
         'All active computed input logits participate. The maximum stabilizes exponentiation; it is not a rounded probability.'))
    for c in range(V):
        w.step(prefix+f'_class_exp_{c}', dict(c=c, logit=dist['logits'][c], max=dist['max']),
            dict(shifted=dist['shifted'][c], term=dist['terms'][c]),
            (f'Exponentiate active class {c}', 'shifted=logit-max; term=exp(shifted)',
             'No clipping, epsilon or display rounding feeds the distribution. Underflow is retained if a derived input reaches it.'))
    w.step(prefix+'_class_normalize', dict({f'term{c}': value for c, value in enumerate(dist['terms'])}, max=dist['max']),
        dict({f'running{c}': value for c, value in enumerate(dist['running'])}, denominator=dist['denominator'], logS=dist['logS'], lse=dist['lse']),
        ('Accumulate terms and compute logsumexp', 'running starts at 0; running_c=previous+term_c; logS=ln(S); LSE=max+logS',
         'The denominator adds terms in ascending compact class order. Every actual running sum is saved.'))
    for c in range(V):
        w.step(prefix+f'_class_probability_{c}', dict(c=c, term=dist['terms'][c], denominator=dist['denominator']),
            dict(probability=dist['probabilities'][c]),
            (f'Normalize active class {c}', 'probability=term/S',
             'This stored binary64 probability is displayed without feeding its formatting back into arithmetic.'))
    w.step(prefix+'_class_argmax', zinputs, {key: dist[key] for key in ('nextRow', 'nextID', 'nextProbability')},
        ('Choose the highest computed input logit', 'strict greater-than updates the winner; exact ties retain lowest compact index',
         'Greedy choice uses the saved logits, never argmax of rounded or stored probabilities. Compact index order differs from ascending public ID order.'))
    start = len(w.tensors)
    w.integer('ClassIDs', 'Class', active, 'Active compact prefix [97,98,512,256,257]; public IDs are labels, not offsets.')
    for identifier, key, provenance in (
        ('Z', 'logits', 'Actual finite computed input logits; no derived-input clipping.'),
        ('Shifted', 'shifted', 'Z minus the saved active maximum.'),
        ('Terms', 'terms', 'Actual exp(Shifted), before normalization.')):
        w.vector(identifier, 'Class', dist[key], provenance)
    for identifier, key, provenance in (
        ('Denominator', 'denominator', 'Actual left-to-right sum of active shifted terms.'),
        ('LogS', 'logS', 'Natural logarithm of Denominator.'), ('LSE', 'lse', 'Saved max+LogS in binary64.')):
        w.vector(identifier, 'Scalar', [dist[key]], provenance)
    w.vector('P', 'Class', dist['probabilities'], 'Terms/Denominator for active classes only, without clipping or padding.')
    w.integer('NextRow', 'Decision', [dist['nextRow']], 'Lowest compact index among highest computed logits.')
    w.integer('NextID', 'Decision', [dist['nextID']], 'Public class ID gathered at NextRow.')
    w.vector('NextProbability', 'Decision', [dist['nextProbability']], 'Stored P gathered at the computed-logit winner.')
    context = f'Actual {prefix} updated readout on saved initial Y, not another encoder forward. '
    for i in range(start, len(w.tensors)):
        tensor = w.tensors[i]
        w.tensors[i] = dict(tensor, id=prefix+'_'+tensor['id'], provenance=context+tensor['provenance'])


def bind_gradients(w, prepared, old, result):
    rows, N, V = prepared['rows'], prepared['validTargets'], len(prepared['activeIDs'])
    grad = result['gradient']
    count = {f'running{r}': row['countRunning'] for r, row in enumerate(rows)}
    count['validTargets'] = N
    w.step('gradient_count', {f'mask{r}': row['mask'] for r, row in enumerate(rows)}, count,
        ('Count included gradient rows', 'N starts at 0; running_r=previous+mask_r',
         'Only actual rows, in document then position order, contribute. This repeats the wrapper count on the supplied gradient operands.'))
    for r, row in enumerate(rows):
        x = dict(r=r, targetID=row['targetID'], targetRow=row['targetRow'], mask=row['mask'], validTargets=N)
        out = {}
        for c, evidence in enumerate(grad['rowEvidence'][r]):
            out[f'active{c}'] = int(c < V)
            if c < V:
                x.update({f'probability{c}': evidence['probability'], f'indicator{c}': evidence['indicator']})
                out.update({f'difference{c}': evidence['difference'], f'masked{c}': evidence['masked']})
            out[f'gradient{c}'] = evidence['value']
        w.step(f'gradient_row_{r}', x, out,
            (f'All five logit derivatives for row {r}', 'active: difference=P-indicator; masked=mask*difference; gradient=masked/N; inactive: gradient=0',
             'Every active class operand and result is retained. Inactive slots have structural zero derivatives without invented probabilities.'))
    for k, contraction in enumerate(grad['contractions']):
        c, d = k % 5, k//5 if k < 10 else -1
        x, out = dict(k=k, c=c, d=d, active=int(c < V)), {}
        for r in range(len(rows)):
            x[f'g{r}'] = grad['rowGradients'][r][c]
            if d >= 0:
                x[f'y{r}'] = old['features'][r][d]
                out[f'product{r}'] = contraction['products'][r]
            out[f'running{r}'] = contraction['running'][r]
        out['gradient'] = contraction['gradient']
        w.step(f'gradient_parameter_{k}', x, out,
            ('Derivative '+_p.PARAMETERS[k],
             'product_r=Y[r,d]*g[r,c]; running starts at 0; running_r=previous+product_r' if d >= 0 else 'running starts at 0; running_r=previous+g[r,c]',
             'Immediately accumulate in document then position order. All fifteen parameters remain present, including inactive structural zeros.'))


def bind_optimizer(w, raw, update):
    adam, setup = raw['optimizer'] == 1, update['setup']
    out = dict(completedNew=1, tNew=update['tAdam'])
    if adam:
        out.update({key: setup[old] for key, old in (
            ('oneMinusBeta1', 'oneMinusBeta1'), ('oneMinusBeta2', 'oneMinusBeta2'),
            ('power1', 'beta1Power'), ('power2', 'beta2Power'), ('correction1', 'correction1'), ('correction2', 'correction2'))})
    w.step('optimizer_setup', dict({key: raw[key] for key in ('eta', 'optimizer', 'beta1', 'beta2', 'epsilon')}, tAdam=0, completedUpdates=0), out,
        ('Compute the common optimizer arithmetic once',
         'completedNew=completedUpdates+1; tNew=tAdam+1; oneMinusBeta=1-beta; power=beta**tNew; correction=1-power' if adam else 'completedNew=completedUpdates+1; tNew=0',
         'Global completed updates and Adam-only steps are distinct. Every coordinate below uses the same old state and gradient.'))
    for k, item in enumerate(update['coordinates']):
        x = dict(k=k, theta=raw[_p.PARAMETERS[k]], gradient=item['gradient'], eta=raw['eta'], mOld=0, vOld=0)
        if adam:
            x.update(beta1=raw['beta1'], beta2=raw['beta2'], oneMinusBeta1=setup['oneMinusBeta1'], oneMinusBeta2=setup['oneMinusBeta2'],
                     correction1=setup['correction1'], correction2=setup['correction2'], epsilon=raw['epsilon'], tNew=1)
            out = {key: item[old] for key, old in (
                ('mDecay', 'decayM'), ('mProduct', 'newMPart'), ('mNew', 'mNew'), ('square', 'square'),
                ('vDecay', 'decayV'), ('vProduct', 'newVPart'), ('vNew', 'vNew'), ('mHat', 'mHat'), ('vHat', 'vHat'),
                ('root', 'root'), ('denominator', 'denominator'), ('normalized', 'normalized'))}
        else:
            out = dict(mNew=0, vNew=0)
        out.update(delta=item['delta'], thetaNew=item['value'])
        w.step(f'optimizer_parameter_{k}', x, out,
            ('Simultaneously update '+_p.PARAMETERS[k],
             'mDecay=beta1*mOld; mProduct=(1-beta1)*g; mNew=mDecay+mProduct; square=g*g; vDecay=beta2*vOld; vProduct=(1-beta2)*square; vNew=vDecay+vProduct; mHat=mNew/correction1; vHat=vNew/correction2; root=sqrt(vHat); denominator=root+epsilon; normalized=mHat/denominator; delta=eta*normalized; thetaNew=theta-delta' if adam else 'delta=eta*g; thetaNew=theta-delta; mNew=vNew=0',
             'The old arrays are never mutated. A complete new state is published only after every finite calculation succeeds; epsilon is outside sqrt.'))


@_p.precision
def bind_public(prepared, record):
    _a.public_record_shape(record)
    require(len(record['steps']) <= 441, 'Complete IV52 frame cap exceeded.')
    w = _a.PublicWitness(record)
    raw, docs, active, rows = (prepared[key] for key in ('state', 'documents', 'activeIDs', 'rows'))
    V, R, N = len(active), len(rows), prepared['validTargets']
    texts, summaries = texts_for(raw, active), {}
    w.step('setup', {key: raw[key] for key in _p.FIELDS[2:]},
        dict(byteBound=2, tokenizerCalls=2, appendedEOS=2, classCount=V, trainableParameters=15, fixedEncoder=1),
        ('Declare actual isolated readout-only training', 'two EOS-off tokenizers; one EOS/doc; selected inputs=sequence[:-1]; targets=sequence[1:]; train U[2,5] and bias[5]',
         'All own descriptors precede captured value reads; both string types and every numeric domain precede A then B text semantics. Initial bounds are separate from finite derived weights.'))
    for j, doc in enumerate(docs):
        prefix, n = _p.FIELDS[j], len(doc['contentIDs'])
        summary, old_texts = bind_tokenizer(w, doc, prefix)
        summaries.update(summary)
        texts.update(old_texts)
        w.step(prefix+'_append_eos', dict(docID=j, contentTokens=n, tokenizerEOS=0), dict(eosPosition=n, eosID=512, sequenceTokens=n+1),
            (prefix+': append exactly one EOS', 'sequenceIDs=[...actual EOS-off TargetIDs,512]',
             'The helper returned these genuine content IDs and this one appended EOS. This frame records that actual append; no second append is performed.'))
        w.integer(prefix+'_ContentIDs', 'ContentPosition', doc['contentIDs'], 'Actual old EOS-off TargetIDs, copied without lookup or retokenization.')
        w.integer(prefix+'_SequenceIDs', 'DocumentPosition', doc['sequenceIDs'], 'Actual content IDs followed by exactly one explicit EOS512.')
    w.integer('ActiveIDs', 'Class', active, 'Restricted active prediction classes, not the full tokenizer vocabulary; public IDs are labels.')
    x, out = dict(batchSize=raw['batchSize']), {}
    for r, row in enumerate(rows):
        x.update({key+str(r): row[field] for key, field in (
            ('docID', 'doc'), ('position', 'position'), ('inputID', 'inputID'), ('targetID', 'targetID'), ('targetRow', 'targetRow'), ('mask', 'mask'))})
        out[f'running{r}'] = row['countRunning']
    out.update(predictionRows=R, validTargets=N)
    w.step('count', x, out,
        ('Count selected real target masks before neural work', 'N starts at 0; visit selected docs A then B and positions ascending; running_r=previous+mask_r',
         'Both documents were tokenized already. Unselected B and unused mask slots create no neural row or denominator term. N=0 is unavailable before any full forward or update.'))
    for identifier, key in (('RowDocIDs', 'doc'), ('RowPositions', 'position'), ('InputIDs', 'inputID'), ('TargetIDs', 'targetID'), ('TargetRows', 'targetRow'), ('RequestedMask', 'mask')):
        w.integer(identifier, 'PredictionRow', [row[key] for row in rows], 'Selected real shifted rows in document then ascending position order; no padding or unselected document rows.')
    fulls = [take_full(w, prepared, j) for j in range(int(raw['batchSize']))]
    old = _p.verify_old_forwards(prepared, fulls, w.libraries)
    graph = _p.Graph(training_leaves(record, prepared), old['memo'])
    result = _p.training_graph(prepared, old['features'], old['before'], graph)
    for r, row in enumerate(rows):
        bind_loss(w, f'forward{"AB"[row["doc"]]}_loss_{row["position"]}', row, old['before'][r], result['beforeLosses'][r],
                  0 if r == 0 else result['beforeReduction']['running'][r-1], result['beforeReduction']['running'][r])
    before, after = result['beforeReduction'], result['afterReduction']
    w.step('before_mean', dict(lossSumBefore=before['sum'], validTargets=N), dict(meanNLLBefore=before['mean']),
        ('Reduce the genuine masked objective before the update', 'meanNLLBefore=lossSumBefore/validTargets',
         'One total token denominator, not a mean of document means. Every selected document was fully evaluated even when all its rows have mask zero.'))
    bind_gradients(w, prepared, old, result)
    update = result['update']
    bind_optimizer(w, raw, update)
    for r, row in enumerate(rows):
        prefix = f'post{"AB"[row["doc"]]}_{row["position"]}'
        bind_readout(w, prefix, old['features'][r], update['theta'], active, result['after'][r])
        bind_loss(w, prefix+'_loss', row, result['after'][r], result['afterLosses'][r],
                  0 if r == 0 else after['running'][r-1], after['running'][r])
    change = _rn.sub(after['mean'], before['mean'])
    w.step('after_mean', dict(lossSumAfter=after['sum'], validTargets=N, meanNLLBefore=before['mean']),
        dict(meanNLLAfter=after['mean'], lossChange=change),
        ('Reduce the genuine masked objective after the update', 'meanNLLAfter=lossSumAfter/validTargets; lossChange=meanNLLAfter-meanNLLBefore',
         'The actual new parameters supply every updated logit. A positive lossChange is a valid result; no decrease is forced.'))
    for phase in ('Before', 'After'):
        losses, reduction = result[phase.lower()+'Losses'], result[phase.lower()+'Reduction']
        for suffix, key in (('Max', 'max'), ('TargetLogits', 'targetLogit'), ('TargetProbability', 'probability'), ('Gap', 'gap'),
                            ('NLL', 'nll'), ('WeightedNLL', 'weightedNLL'), ('LossRunning', None)):
            w.vector(phase+suffix, 'PredictionRow', reduction['running'] if key is None else [row[key] for row in losses],
                     'Actual saved phase-specific target/loss operands and ascending masked reduction; no display rounding.')
    grad = result['gradient']
    w.tensor('dLogits', [R, 5], ['PredictionRow', 'ModelRow'], [v for row in grad['rowGradients'] for v in row], 'Active mask*(P-indicator)/N from actual initial distributions; inactive structural zeros, no inactive P.')
    w.tensor('dU', [2, 5], ['D', 'ModelRow'], grad['values'][:10], 'Immediate document/position-ascending sums of actual fixed Y times dLogits.')
    w.vector('db', 'ModelRow', grad['db'], 'Document/position-ascending sums of actual dLogits, including inactive zeros.')
    w.vector('Gradient', 'Parameter', grad['values'], 'Ordered u00..u04,u10..u14,b0..b4 analytic readout-only gradient.')
    for phase in ('Before', 'After'):
        theta, m, v, counters = ([raw[key] for key in _p.PARAMETERS], [0]*15, [0]*15, [0, 0]) if phase == 'Before' else (update['theta'], update['m'], update['v'], [update['tAdam'], 1])
        for identifier, values, provenance in (
            ('Theta', theta, 'Detached simultaneous optimizer parameters in TRAINABLE_KEYS order.'),
            ('M', m, 'Actual first moments; unused SGD moments are zero.'),
            ('V', v, 'Actual nonnegative second moments; unused SGD moments are zero.')):
            w.vector(identifier+phase, 'Parameter', values, provenance)
        w.integer('Counters'+phase, 'Counter', counters, 'Ordered Adam-only tAdam, global completedUpdates; no update on an unavailable objective.')
    w.tensor('UAfter', [2, 5], ['D', 'ModelRow'], update['theta'][:10], 'Actual updated finite readout matrix; no raw-editor clamp.')
    w.vector('BiasAfter', 'ModelRow', update['theta'][10:], 'Actual updated finite biases; may exceed initial raw bounds.')
    tokenizer_frames = sum(len(doc['oldRecord']['steps']) for doc in docs)
    forward_frames = sum(len(saved['steps']) for saved in fulls)
    w.step('finish', dict(tokenizerFrames=tokenizer_frames, forwardFrames=forward_frames, predictionRows=R, optimizer=raw['optimizer']),
        dict(tokenizerCalls=2, appendedEOS=2, fullForwardCalls=len(fulls), postReadoutRows=R, validTargets=N, completedUpdates=1, tAdam=update['tAdam']),
        ('Disclose actual calls and state counters', 'fullForwardCalls=batchSize; postReadoutRows=predictionRows; completedUpdates=1',
         'Both complete tokenizer records, every selected full forward and every updated direct distribution are preserved. No hidden cache, fabricated inactive probability, full-model gradient or second full-forward claim.'))
    summary = dict(meanNLLBefore=before['mean'], meanNLLAfter=after['mean'], validTargets=N, completedUpdates=1,
        lossSumBefore=before['sum'], lossSumAfter=after['sum'], lossChange=change, merges=raw['merges'], batchSize=raw['batchSize'], classCount=V,
        byteBound=2, tokenizerCalls=2, appendedEOS=2, fullForwardCalls=len(fulls), postReadoutRows=R, predictionRows=R, trainableParameters=15,
        fixedEncoder=1, tAdam=update['tAdam'], frames=len(w.steps), tensorCount=len(w.tensors),
        docAContentTokens=len(docs[0]['contentIDs']), docBContentTokens=len(docs[1]['contentIDs']), **summaries)
    require(len(summary) == 45 and len(texts) == 35, 'Public summary/text inventory differs.')
    require(len(w.steps) == tokenizer_frames+forward_frames+R*(3*V+6)+39, 'Complete frame formula differs.')
    require(len(w.tensors) == sum(len(doc['oldRecord']['tensors']) for doc in docs)+57*len(fulls)+11*R+39, 'Complete tensor formula differs.')
    w.finish(summary, texts)
    return dict(status='verified', chapter='IV-52', scope='complete-ordered-public-record',
                frames=len(w.steps), tensors=len(w.tensors), conditionalPremises=list(PREMISES))


def finite_witness_numbers(value):
    """Reject non-binary64 supplied witnesses without overflowing old guards."""
    if type(value) is int:
        require(abs(value) <= (2**53-1)*2**971, "Witness integer exceeds finite binary64.")
        require(float(value) == value, "Witness integer is not exactly binary64 representable.")
    elif type(value) is float:
        require(math.isfinite(value), "Witness number must be finite.")
    elif type(value) is dict:
        for item in value.values():
            finite_witness_numbers(item)
    elif type(value) is list:
        for item in value:
            finite_witness_numbers(item)


def verify_record(state, record):
    try:
        prepared = _p.prepare(state)
    except _p.SemanticFault as error:
        exact(record, public_fault(error, state))
        return dict(status='verified-expected-fault', chapter='IV-52', code=error.code, scope='complete-unavailable-record')
    finite_witness_numbers(record)
    return bind_public(prepared, record)


def strict_json(source):
    def pairs(items):
        result = {}
        for key, value in items:
            require(key not in result, 'Duplicate JSON object field: '+key, 'INVALID_INPUT')
            result[key] = value
        return result
    def constant(value):
        raise Fault('INVALID_INPUT', 'Non-JSON numeric constant: '+value)
    def finite_float(value):
        number = float(value)
        require(math.isfinite(number), 'Nonfinite parsed JSON number.', 'INVALID_INPUT')
        return number
    try:
        return json.loads(source, object_pairs_hook=pairs, parse_constant=constant,
                          parse_float=finite_float, parse_int=_rn._json_integer)
    except Fault:
        raise
    except ValueError as error:
        raise Fault('INVALID_INPUT', 'Malformed JSON: '+str(error)) from error


def source_self_check():
    """Explicit deferred leaves only; failures deliberately escape CLI query catch."""
    assert __debug__, 'Assertions must be enabled.'
    _p.source_self_check()
    _p.check_analytic_anchors()
    check_public_contract()


def cli(args=None):
    args = sys.argv[1:] if args is None else args
    if not args or args == ['--self-check']:
        source_self_check()
        print('IV52 independent assertions complete')
        return 0
    try:
        require(len(args) == 2 and args[0] == '--verify', 'Use --verify JSON|- or --self-check.', 'INVALID_INPUT')
        request = strict_json(sys.stdin.read() if args[1] == '-' else args[1])
        require(type(request) is dict and set(request) == {'state', 'record'}, 'Provide exactly state and record.', 'INVALID_INPUT')
        report = verify_record(request['state'], request['record'])
    except Fault as error:
        report = dict(status='verification-failed', chapter='IV-52', code=error.code, reason=str(error))
        print(json.dumps(report, allow_nan=False, ensure_ascii=True, separators=(',', ':')))
        return 1
    print(json.dumps(report, allow_nan=False, ensure_ascii=True, separators=(',', ':')))
    return 0


def central_fulls(prepared, record):
    """Use only after verify_record: retain complete old step/tensor witnesses."""
    fulls = []
    for j in range(int(prepared['state']['batchSize'])):
        prefix = 'forward'+'AB'[j]
        context = f'Actual isolated {prefix} at initial weights; positions restart at zero. '
        fulls.append(dict(
            steps=[dict(step, id=step['id'][len(prefix)+1:]) for step in record['steps']
                   if step['id'].startswith(prefix+'_') and not step['id'].startswith(prefix+'_loss_')],
            tensors=[dict(tensor, id=tensor['id'][len(prefix)+1:], provenance=tensor['provenance'][len(context):])
                     for tensor in record['tensors'] if tensor['id'].startswith(prefix+'_')]))
    return fulls


def endpoint_leaves(endpoint, label, V):
    require(type(endpoint) is dict and list(endpoint) == ['theta', 'loss', 'rows'], 'V3 endpoint inventory/order differs.')
    require(type(endpoint['theta']) is list and len(endpoint['theta']) == 15, 'V3 theta must have fifteen entries.')
    for value in endpoint['theta']:
        _p._tiny.number(value, 'V3 theta')
    _p._tiny.number(endpoint['loss'], 'V3 endpoint loss')
    require(type(endpoint['rows']) is list and len(endpoint['rows']) == 2, 'V3 requires two complete actual readout rows.')
    leaves = {}
    for r, row in enumerate(endpoint['rows']):
        require(type(row) is dict and list(row) == ['steps', 'tensors'], 'V3 row inventory/order differs.')
        # Validate every six-field step and tensor field before reading leaves.
        _a.public_record_shape(dict(status='defined', outputs={}, steps=row['steps'], tensors=row['tensors'], texts={}))
        require(len(row['steps']) == 3*V+3 and len(row['tensors']) == 11, 'V3 complete readout row inventory differs.')
        by_id = {step['id']: step for step in row['steps']}
        prefix = f'v3_{label}_{r}_class'
        for c in range(V):
            identifier = prefix+f'_exp_{c}'
            require(identifier in by_id and 'term' in by_id[identifier]['outputs'], 'Missing V3 exp evidence.')
            leaves[f'{label}.row{r}.distribution.term{c}'] = by_id[identifier]['outputs']['term']
        identifier = prefix+'_normalize'
        require(identifier in by_id and 'logS' in by_id[identifier]['outputs'], 'Missing V3 log evidence.')
        leaves[f'{label}.row{r}.distribution.logS'] = by_id[identifier]['outputs']['logS']
    return leaves


@_p.precision
def verify_v3_record(state, record, packet):
    """Whole central record plus exact-bound actual endpoint/analytic V3 packet.

    Packet is documented in B_MATH_REVIEW.md. No checks/producer import here.
    The endpoint helper slices get no whole-central-record verification claim.
    """
    report = verify_record(state, record)
    require(report['status'] == 'verified', 'V3 requires a defined fully bound central record.')
    require(type(packet) is dict and list(packet) == ['coordinate', 'analyticGradient', 'minus', 'plus'],
            'V3 packet inventory/order differs.')
    finite_witness_numbers(packet)
    coordinate = packet['coordinate']
    require(type(coordinate) is str and coordinate in _p.PARAMETERS, 'V3 coordinate must name a readout parameter.')
    k = _p.PARAMETERS.index(coordinate)
    prepared = _p.prepare(state)
    fulls = central_fulls(prepared, record)
    old = _p.verify_old_forwards(prepared, fulls)
    theta = _rn.tensor_values(record, 'ThetaBefore')
    analytic = _rn.tensor_values(record, 'Gradient')[k]
    exact(packet['analyticGradient'], analytic, 'V3 central analytic-gradient exact copy')
    leaves = {}
    for label, sign in (('minus', -1), ('plus', 1)):
        endpoint = packet[label]
        leaves[label] = endpoint_leaves(endpoint, label, len(prepared['activeIDs']))
        expected_theta = list(theta)
        expected_theta[k] = _rn.rn(_rn.fraction(theta[k])+sign*_p.H)
        exact(endpoint['theta'], expected_theta, 'V3 actual endpoint theta')
        graph = _p.Graph(leaves[label], old['memo'])
        loss, distributions = _p.fixed_objective_graph(prepared, old['features'], expected_theta, graph, label)
        graph.finish()
        exact(endpoint['loss'], loss, 'V3 actual endpoint loss exact copy')
        for r, (row, dist) in enumerate(zip(endpoint['rows'], distributions)):
            helper = dict(status='defined', outputs={}, steps=row['steps'], tensors=row['tensors'], texts={})
            w = _a.PublicWitness(helper)
            bind_readout(w, f'v3_{label}_{r}', old['features'][r], expected_theta, prepared['activeIDs'], dist)
            exact(row, dict(steps=w.steps, tensors=w.tensors), 'V3 complete endpoint helper evidence')
    certificate = _p.verify_v3(state, fulls, coordinate, leaves, packet['analyticGradient'])
    return dict(status='verified', chapter='IV-52', scope='conditional-fixed-feature-V3-with-complete-central-record',
                coordinate=coordinate, endpointLosses=[packet['minus']['loss'], packet['plus']['loss']],
                analyticGradient=analytic, conditionalPremises=list(PREMISES),
                evidence={key: str(value) for key, value in certificate.items() if key != 'scope'})


def check_public_contract():
    """Explicit handwritten fault/parser/CLI contract leaf; UNRUN."""
    assert __debug__, 'Assertions must be enabled.'
    fixture = strict_json((Path(__file__).resolve().parents[2]/'fixtures/p13/iv52.json').read_text(encoding='utf-8'))
    for case in fixture['publicFaults']:
        state = DEFAULT_STATE | case['patch']
        expected = dict(status='unavailable', code=case['code'], reason=case['reason'])
        assert verify_record(state, expected)['status'] == 'verified-expected-fault'
        for changed in (dict(expected, reason=expected['reason']+' changed'), dict(expected, extra=0),
                        dict(reversed(list(expected.items())))):
            try:
                verify_record(state, changed)
            except Fault:
                pass
            else:
                raise AssertionError('Mutated expected-fault record accepted: '+case['id'])
    for state, reason in ((None, 'state must be a plain object.'),
                          ({}, 'state must have exactly '+', '.join(_p.FIELDS)+' as own fields.')):
        assert verify_record(state, dict(status='unavailable', code='INVALID_INPUT', reason=reason))['status'] == 'verified-expected-fault'
    for source in fixture['invalidJSON']+fixture['additionalInvalidJSON'][:1]:
        try:
            strict_json(source)
        except Fault:
            pass
        else:
            raise AssertionError('Invalid JSON accepted.')
    # Preserve the raw finite-huge-int fault rather than converting it to float.
    state = DEFAULT_STATE | {'u00': 10**400}
    assert verify_record(state, dict(status='unavailable', code='INVALID_INPUT', reason='u00 must be between -2 and 2.'))['status'] == 'verified-expected-fault'
    from contextlib import redirect_stdout
    from io import StringIO
    for source in fixture['invalidJSON']+fixture['additionalInvalidJSON']:
        with redirect_stdout(StringIO()):
            assert cli(['--verify', source]) == 1
    stream = StringIO()
    with redirect_stdout(stream):
        status = cli(["--verify", "9"*5000])
    rejection = strict_json(stream.getvalue())
    assert status == 1 and rejection["status"] == "verification-failed"
    assert rejection["code"] == "INVALID_INPUT"

    # Only explicit noarg/--self-check invokes the selected assertion leaf, and
    # its failures escape even though query Faults have a handler.
    original = globals()['source_self_check']
    def sentinel():
        raise AssertionError('Explicit IV52 check failure')
    globals()['source_self_check'] = sentinel
    try:
        for args in ([], ['--self-check']):
            try:
                cli(args)
            except AssertionError as error:
                assert str(error) == 'Explicit IV52 check failure'
            else:
                raise AssertionError('Explicit check failure was swallowed.')
        state = DEFAULT_STATE | {'beta1': 1}
        fault = dict(status='unavailable', code='INVALID_INPUT', reason='beta1 must be at least 0 and less than 1.')
        with redirect_stdout(StringIO()):
            assert cli(['--verify', json.dumps(dict(state=state, record=fault))]) == 0
    finally:
        globals()['source_self_check'] = original
    # Unexpected new computation errors must propagate, not become a verdict.
    original_prepare = _p.prepare
    def unexpected(state):
        raise ValueError('Unexpected IV52 sentinel')
    _p.prepare = unexpected
    try:
        try:
            cli(['--verify', json.dumps(dict(state=DEFAULT_STATE, record={}))])
        except ValueError as error:
            assert str(error) == 'Unexpected IV52 sentinel'
        else:
            raise AssertionError('Unexpected error was swallowed.')
    finally:
        _p.prepare = original_prepare


def check_record_mutations(state, record):
    """Parent-supplied complete actual record only; explicit deferred leaf."""
    assert verify_record(state, record)['status'] == 'verified'
    fixture = strict_json((Path(__file__).resolve().parents[2]/'fixtures/p13/iv52.json').read_text(encoding='utf-8'))
    def rejects(changed):
        try:
            verify_record(state, changed)
        except Fault:
            return
        raise AssertionError('Mutated complete public record accepted.')
    for path in fixture['publicMutationPaths']:
        changed, target = deepcopy(record), None
        target = changed
        for key in path[:-1]:
            target = target[key]
        value = target[path[-1]]
        target[path[-1]] = value+' changed' if type(value) is str else value+1
        rejects(changed)
    for key in ('outputs', 'texts'):
        changed = deepcopy(record)
        changed[key] = dict(reversed(list(changed[key].items())))
        rejects(changed)
    for key in ('steps', 'tensors'):
        changed = deepcopy(record)
        changed[key] = list(reversed(changed[key]))
        rejects(changed)
    rejects({key: deepcopy(record[key]) for key in ('status', 'outputs', 'steps')})
    # Exact copies are mandatory even when the perturbation is far below an
    # elementary tolerance: witness values themselves are not approximate copies.
    for identifier in ('BeforeNLL', 'AfterNLL', 'Gradient', 'ThetaAfter'):
        changed = deepcopy(record)
        tensor = next(item for item in changed['tensors'] if item['id'] == identifier)
        tensor['values'][0] = math.nextafter(tensor['values'][0], math.inf)
        rejects(changed)
    for case in fixture['sourceInventories']:
        if all(state[key] == (DEFAULT_STATE | case['patch'])[key] for key in _p.FIELDS):
            assert len(record['steps']) == case['frames'] and len(record['tensors']) == case['tensors']
            assert len(record['texts']) == case['textKeys']
            if 'outputKeys' in case:
                assert len(record['outputs']) == case['outputKeys']


def check_v3_mutations(state, record, packet):
    """Parent-supplied real endpoint packet only; explicit deferred leaf."""
    assert verify_v3_record(state, record, packet)['status'] == 'verified'
    paths = [('analyticGradient',), ('minus', 'loss'), ('plus', 'loss'),
             ('minus', 'theta', 0), ('minus', 'rows', 0, 'steps', 0, 'explanation'),
             ('plus', 'rows', 1, 'tensors', 0, 'provenance')]
    for path in paths:
        changed = deepcopy(packet)
        target = changed
        for key in path[:-1]:
            target = target[key]
        value = target[path[-1]]
        target[path[-1]] = value+' changed' if type(value) is str else math.nextafter(value, math.inf)
        try:
            verify_v3_record(state, record, changed)
        except Fault:
            pass
        else:
            raise AssertionError('V3 exact endpoint/analytic copy mutation accepted: '+repr(path))


if __name__ == '__main__':
    sys.exit(cli())
