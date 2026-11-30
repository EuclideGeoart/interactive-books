"""Replay ordered binary64 operations and required runtime-local copies."""

import math
import re
import struct

def un(x):
    if x == '__NEGATIVE_ZERO__':
        return -0.0
    if isinstance(x, list):
        return [un(v) for v in x]
    if isinstance(x, dict):
        return {k: un(v) for k, v in x.items()}
    return x

def word(x):
    if isinstance(x, bool) or not isinstance(x, (int, float)) or (not math.isfinite(x)):
        raise ValueError('not finite numeric')
    return struct.pack('>d', float(x))

def same(a, b, path):
    if word(a) != word(b):
        raise ValueError(f'{path}: {a!r} != {b!r}')

def jsmax(xs):
    v = float(xs[0])
    for x in xs[1:]:
        x = float(x)
        if x > v or (x == v == 0 and word(x) == word(0.0)):
            v = x
    return v

def run(r):
    byid = {s['id']: s for s in r['steps']}
    setup = byid['setup']['inputs']
    tensors = {t['id']: t for t in r['tensors']}
    positions = tensors['ComputedPositions']['values'] if 'ComputedPositions' in tensors else list(range(len(tensors['Max']['values'])))
    for compact, t in enumerate(positions):
        prefix = 'row_' + str(t)
        maximum = byid[prefix + '_max']
        normal = byid[prefix + '_normalize']
        argmax = byid[prefix + '_argmax']
        z = [maximum['inputs']['z' + str(c)] for c in range(3)]
        read = byid.get(prefix + '_logits')
        if read:
            for c in range(3):
                raw = setup['z' + str(t) + str(c)]
                same(read['inputs']['z' + str(c)], raw, prefix + ' raw input')
                same(read['outputs']['z' + str(c)], raw, prefix + ' raw output')
                same(z[c], raw, prefix + ' raw max')
        else:
            source = byid[prefix + '_input']
            row = source['outputs']['inputRow']
            expected_id = setup[('x' if 'T' in setup else 's') + str(t)]
            same(source['inputs']['publicID'], expected_id, prefix + ' input ID')
            for k in range(2):
                same(source['outputs']['h' + str(k)], setup['e' + str(row) + str(k)], prefix + ' embedding word')
            for c in range(3):
                affine = byid[prefix + '_affine_' + str(c)]
                i = affine['inputs']
                same(i['h0'], source['outputs']['h0'], prefix + ' h0')
                same(i['h1'], source['outputs']['h1'], prefix + ' h1')
                same(i['u0'], setup['u0' + str(c)], prefix + ' u0')
                same(i['u1'], setup['u1' + str(c)], prefix + ' u1')
                same(i['bias'], setup['b' + str(c)], prefix + ' bias')
                same(affine['outputs']['logit'], z[c], prefix + ' affine logit')
        same(maximum['outputs']['max'], tensors['Max']['values'][compact], prefix + ' Max tensor')
        for c in range(3):
            idx = 3 * compact + c
            node = byid[prefix + '_exp_' + str(c)]
            prob = byid[prefix + '_probability_' + str(c)]
            same(z[c], tensors['Logits']['values'][idx], prefix + ' logits')
            same(argmax['inputs']['z' + str(c)], z[c], prefix + ' argmax input')
            same(node['inputs']['logit'], z[c], prefix + ' exp logit')
            same(node['inputs']['max'], maximum['outputs']['max'], prefix + ' exp max')
            same(node['outputs']['shifted'], tensors['Shifted']['values'][idx], prefix + ' Shifted tensor')
            same(node['outputs']['term'], tensors['Terms']['values'][idx], prefix + ' Terms tensor')
            same(normal['inputs']['term' + str(c)], node['outputs']['term'], prefix + ' normalization term')
            same(prob['inputs']['term'], node['outputs']['term'], prefix + ' probability term')
            same(prob['inputs']['denominator'], normal['outputs']['denominator'], prefix + ' probability denominator')
            same(prob['outputs']['probability'], tensors['P']['values'][idx], prefix + ' P tensor')
        same(normal['inputs']['max'], maximum['outputs']['max'], prefix + ' normal max')
        for a, b in [('denominator', 'Denominator'), ('logS', 'LogS'), ('lse', 'LSE')]:
            same(normal['outputs'][a], tensors[b]['values'][compact], prefix + ' ' + b)
        winner = argmax['outputs']['nextRow']
        same(argmax['outputs']['nextProbability'], tensors['P']['values'][3 * compact + winner], prefix + ' winner probability')
        target = byid.get(prefix + '_target')
        if target:
            ti = target['inputs']
            row = ti['targetRow']
            same(ti['targetLogit'], z[row], prefix + ' target logit')
            same(ti['max'], maximum['outputs']['max'], prefix + ' target max')
            same(ti['logS'], normal['outputs']['logS'], prefix + ' target logS')
            same(ti['probability'], tensors['P']['values'][3 * compact + row], prefix + ' target probability')

    def vector(id, expected):
        actual = tensors[id]['values']
        if len(actual) != len(expected):
            raise ValueError(id + ' length')
        for j, (a, b) in enumerate(zip(actual, expected)):
            same(a, b, id + ' ' + str(j))
    vector('ClassIDs', [97, 98, 512])
    chapter = 40 if 'T' in setup else 41 if 's0' in setup else 42
    if chapter in (40, 41):
        vector('EmbeddingIDs', [97, 98])
        vector('E', [setup[k] for k in ('e00', 'e01', 'e10', 'e11')])
        vector('U', [setup[k] for k in ('u00', 'u01', 'u02', 'u10', 'u11', 'u12')])
        vector('Bias', [setup[k] for k in ('b0', 'b1', 'b2')])
        vector('InputRows', [byid['row_' + str(t) + '_input']['outputs']['inputRow'] for t in positions])
        vector('H', [byid['row_' + str(t) + '_input']['outputs']['h' + str(k)] for t in positions for k in range(2)])
        if chapter == 40:
            vector('InputIDs', [setup['x' + str(t)] for t in positions])
            vector('ReceptiveStart', positions)
            vector('ReceptiveEnd', positions)
        else:
            slots = [setup['s' + str(t)] for t in range(4)]
            vector('Slots', slots)
            vector('InputIDs', slots[:3])
            vector('TargetIDs', slots[1:])
            vector('RequestedMask', [setup['m' + str(t)] for t in range(3)])
            vector('ComputedPositions', positions)
            vector('TargetRows', [byid['row_' + str(t) + '_alignment']['outputs']['targetRow'] for t in range(3)])
            vector('IsPadding', [byid['row_' + str(t) + '_alignment']['outputs']['isPadding'] for t in range(3)])
            vector('Computed', [byid['row_' + str(t) + '_alignment']['outputs']['computed'] for t in range(3)])
            vector('EffectiveMask', [byid['row_' + str(t) + '_alignment']['outputs']['effectiveMask'] for t in range(3)])
    targets = [t for t in positions if 'row_' + str(t) + '_target' in byid]
    if targets:
        if chapter == 40:
            vector('TargetPositions', [t + 1 for t in targets])
            vector('TargetIDs', [setup['x' + str(t + 1)] for t in targets])
        if chapter == 42:
            vector('TargetIDs', [setup['y' + str(t)] for t in targets])
        if chapter != 41:
            vector('TargetRows', [byid['row_' + str(t) + '_target']['inputs']['targetRow'] for t in targets])
        for key, field, loc in [('TargetLogits', 'targetLogit', 'inputs'), ('TargetProbability', 'probability', 'inputs'), ('NLL', 'nll', 'outputs'), ('Weights', 'weight', 'inputs'), ('Contributions', 'contribution', 'outputs')]:
            vector(key, [byid['row_' + str(t) + '_target'][loc][field] for t in targets])
    if chapter == 42:
        vector('dLogits', [byid['gradient_' + str(t) + '_' + str(c)]['outputs']['gradient'] for t in range(3) for c in range(3)])
    for compact, t in enumerate(positions):
        arg = byid['row_' + str(t) + '_argmax']
        same(tensors['NextRows']['values'][compact], arg['outputs']['nextRow'], 'NextRows')
        same(tensors['NextIDs']['values'][compact], arg['outputs']['nextID'], 'NextIDs')
    if chapter == 40:
        last = byid['row_' + str(positions[-1]) + '_argmax']
        final = byid['conditional']['outputs']
        same(r['outputs']['nextID'], last['outputs']['nextID'], 'summary nextID')
        same(r['outputs']['nextProbability'], last['outputs']['nextProbability'], 'summary nextProbability')
        for k in ('conditionalNLL', 'likelihood'):
            same(r['outputs'][k], final[k], 'summary ' + k)
    else:
        final = byid['reduction']
        for k in ('validCount', 'lossSum'):
            same(r['outputs'][k], final['inputs'][k], 'summary ' + k)
        for k in ('meanNLL', 'perplexity'):
            same(r['outputs'][k], final['outputs'][k], 'summary ' + k)
    if 'm0' in setup:
        weights = tensors['Weights']['values']
        positions = tensors['ComputedPositions']['values'] if 'ComputedPositions' in tensors else [0, 1, 2]
        for compact, t in enumerate(positions):
            want = setup['m' + str(t)]
            target = byid['row_' + str(t) + '_target']
            same(target['inputs']['weight'], want, 'target weight')
            same(weights[compact], want, 'Weights copy')
            if 'ComputedPositions' in tensors:
                alignment = byid['row_' + str(t) + '_alignment']
                same(alignment['inputs']['requestedMask'], want, 'requested mask')
                same(alignment['outputs']['effectiveMask'], want, 'effective mask')
                same(tensors['RequestedMask']['values'][t], want, 'RequestedMask')
                same(tensors['EffectiveMask']['values'][t], want, 'EffectiveMask')
            for c in range(3):
                g = byid.get('gradient_' + str(t) + '_' + str(c))
                if g:
                    same(g['inputs']['weight'], want, 'gradient weight')
        if 'ComputedPositions' in tensors:
            for t in set(range(3)) - set(positions):
                alignment = byid['row_' + str(t) + '_alignment']
                same(alignment['inputs']['requestedMask'], setup['m' + str(t)], 'PAD requested')
                same(alignment['outputs']['effectiveMask'], 0.0, 'PAD effective')
                same(tensors['EffectiveMask']['values'][t], 0.0, 'PAD effective tensor')
    for st in r['steps']:
        sid = st['id']
        i = st['inputs']
        o = st['outputs']
        expected = {}
        if re.fullmatch('row_\\d+_affine_\\d+', sid):
            a, b = (float(i['h0']) * float(i['u0']), float(i['h1']) * float(i['u1']))
            total = a + b
            expected = {'product0': a, 'product1': b, 'sum': total, 'logit': total + float(i['bias'])}
        elif re.fullmatch('row_\\d+_max', sid):
            expected = {'max': jsmax([i['z0'], i['z1'], i['z2']])}
        elif re.fullmatch('row_\\d+_exp_\\d+', sid):
            expected = {'shifted': float(i['logit']) - float(i['max'])}
        elif re.fullmatch('row_\\d+_normalize', sid):
            expected = {'denominator': 0.0 + float(i['term0']) + float(i['term1']) + float(i['term2']), 'lse': float(i['max']) + float(o['logS'])}
        elif re.fullmatch('row_\\d+_probability_\\d+', sid):
            expected = {'probability': float(i['term']) / float(i['denominator'])}
        elif re.fullmatch('row_\\d+_target', sid):
            gap = float(i['max']) - float(i['targetLogit'])
            nll = gap + float(i['logS'])
            expected = {'gap': gap, 'nll': nll, 'contribution': float(i['weight']) * nll}
        elif re.fullmatch('transition_\\d+', sid):
            expected = {'likelihood': float(i['previousLikelihood']) * float(i['probability']), 'conditionalNLL': float(i['previousNLL']) + float(i['nll'])}
        elif re.fullmatch('reduce_\\d+', sid):
            expected = {'validCount': float(i['previousCount']) + float(i['weight']), 'contribution': float(i['weight']) * float(i['nll']), 'lossSum': float(i['previousLossSum']) + float(i['weight']) * float(i['nll'])}
        elif sid == 'reduction':
            expected = {'meanNLL': float(i['lossSum']) / float(i['validCount'])}
        elif re.fullmatch('gradient_\\d+_\\d+', sid):
            ind = 1 if i['c'] == i['targetRow'] else 0
            factor = float(i['weight']) / float(i['validCount'])
            diff = float(i['probability']) - ind
            expected = {'indicator': ind, 'factor': factor, 'difference': diff, 'gradient': 0.0 if i['weight'] == 0 else factor * diff}
        for k, v in expected.items():
            same(o[k], v, sid + '/' + k)
        for k, v in o.items():
            same(r['outputs'][sid + '_' + k], v, 'flattened ' + sid + '/' + k)
