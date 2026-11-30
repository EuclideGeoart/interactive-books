"""Bind an actual runtime record to an independent scenario and word replay."""

import importlib.util
from pathlib import Path
spec = importlib.util.spec_from_file_location('words', Path(__file__).with_name('words.py'))
w = importlib.util.module_from_spec(spec)
spec.loader.exec_module(w)

def run(r, state):

    def chk(a, b, where):
        w.same(a, b, where)

    def arr(a, b, where):
        if len(a) != len(b):
            raise ValueError(where + ' length')
        for j, (x, y) in enumerate(zip(a, b)):
            chk(x, y, where + str(j))
    if r.get('status') != 'defined':
        raise ValueError('not defined')
    steps = r['steps']
    ids = [x['id'] for x in steps]
    if len(set(ids)) != len(ids):
        raise ValueError('duplicate step')
    d = {s['id']: s for s in steps}
    setup = d['setup']['inputs']
    if len(setup) != len(state) or set(setup) != set(state):
        raise ValueError('state keys')
    for k in state:
        chk(setup[k], state[k], 'scenario ' + k)
    c = 40 if 'T' in state else 41 if 's0' in state else 42
    if c == 40:
        positions = list(range(int(state['T'])))
    elif c == 41:
        positions = [t for t in range(3) if state['s' + str(t + 1)] != 768]
    else:
        positions = [0, 1, 2]
    targets = [t for t in positions if c != 40 or t < state['T'] - 1]
    order = ['setup']
    for t in range(int(state['T']) if c == 40 else 3):
        p = 'row_' + str(t)
        if t in positions:
            order += [p + '_logits'] if c == 42 else [p + '_input'] + [p + '_affine_' + str(k) for k in range(3)]
            order += [p + '_max'] + [p + '_exp_' + str(k) for k in range(3)] + [p + '_normalize'] + [p + '_probability_' + str(k) for k in range(3)] + [p + '_argmax']
            if t in targets:
                order += [p + '_target']
            if c == 40 and t in targets:
                order += ['transition_' + str(t)]
        if c == 41:
            order += [p + '_alignment']
    if c == 40:
        order += ['conditional']
    else:
        order += ['reduce_' + str(k) for k in range(len(targets))] + ['reduction']
        if c == 42:
            order += ['gradient_' + str(t) + '_' + str(k) for t in range(3) for k in range(3)]
    if ids != order:
        raise ValueError('step identities/order')
    tensors = {t['id']: t for t in r['tensors']}
    if len(tensors) != len(r['tensors']):
        raise ValueError('duplicate tensor')
    if c == 41:
        arr(tensors['ComputedPositions']['values'], positions, 'computed positions')
    for t in range(int(state['T']) if c == 40 else 3):
        p = 'row_' + str(t)
        if c == 41:
            a = d[p + '_alignment']
            i = a['inputs']
            o = a['outputs']
            inp = state['s' + str(t)]
            target = state['s' + str(t + 1)]
            mask = state['m' + str(t)]
            pad = int(target == 768)
            for key, v in [('t', t), ('inputID', inp), ('targetID', target), ('requestedMask', mask)]:
                chk(i[key], v, p + ' ' + key)
            for key, v in [('targetRow', -1 if pad else [97, 98, 512].index(target)), ('isPadding', pad), ('computed', 1 - pad), ('effectiveMask', 0.0 if pad else mask)]:
                chk(o[key], v, p + ' ' + key)
        if t not in positions:
            continue
        if c != 42:
            ins = d[p + '_input']
            public = state[('x' if c == 40 else 's') + str(t)]
            chk(ins['inputs']['t'], t, p + ' t')
            chk(ins['inputs']['publicID'], public, p + ' public')
            chk(ins['outputs']['inputRow'], [97, 98].index(public), p + ' row')
            chk(ins['outputs']['receptiveStart'], t, p + ' receptiveStart')
            chk(ins['outputs']['receptiveEnd'], t, p + ' receptiveEnd')
        else:
            chk(d[p + '_logits']['inputs']['t'], t, p + ' t')
        for k in range(3):
            if c != 42:
                chk(d[p + '_affine_' + str(k)]['inputs']['c'], k, p + ' affine index')
            chk(d[p + '_exp_' + str(k)]['inputs']['c'], k, p + ' exp index')
            chk(d[p + '_probability_' + str(k)]['inputs']['c'], k, p + ' probability index')
        z = [d[p + '_max']['inputs']['z' + str(k)] for k in range(3)]
        win = max(range(3), key=lambda k: z[k])
        arg = d[p + '_argmax']['outputs']
        chk(arg['nextRow'], win, p + ' winner')
        chk(arg['nextID'], [97, 98, 512][win], p + ' nextID')
        if t in targets:
            ins = d[p + '_target']['inputs']
            target = state[('x' if c == 40 else 's' if c == 41 else 'y') + str(t + 1 if c in (40, 41) else t)]
            chk(ins['targetID'], target, p + ' targetID')
            chk(ins['targetRow'], [97, 98, 512].index(target), p + ' targetRow')
            chk(ins['weight'], 1 if c == 40 else state['m' + str(t)], p + ' weight')
    if c == 40:
        prevp, prevn = (1.0, 0.0)
        for t in targets:
            ins = d['transition_' + str(t)]['inputs']
            out = d['transition_' + str(t)]['outputs']
            target = d['row_' + str(t) + '_target']
            for key, v in [('t', t), ('previousLikelihood', prevp), ('previousNLL', prevn), ('probability', target['inputs']['probability']), ('nll', target['outputs']['nll'])]:
                chk(ins[key], v, 'transition ' + str(t) + ' ' + key)
            prevp, prevn = (out['likelihood'], out['conditionalNLL'])
        final = d['conditional']
        chk(final['inputs']['transitionCount'], len(targets), 'transitionCount')
        chk(final['outputs']['likelihood'], prevp, 'final likelihood')
        chk(final['outputs']['conditionalNLL'], prevn, 'final nll')
    else:
        count, total = (0.0, 0.0)
        for k, t in enumerate(targets):
            node = d['reduce_' + str(k)]
            i = node['inputs']
            o = node['outputs']
            target = d['row_' + str(t) + '_target']
            for key, v in [('k', k), ('weight', target['inputs']['weight']), ('nll', target['outputs']['nll']), ('previousCount', count), ('previousLossSum', total)]:
                chk(i[key], v, 'reduction ' + str(k) + ' ' + key)
            count, total = (o['validCount'], o['lossSum'])
        chk(d['reduction']['inputs']['validCount'], count, 'final count')
        chk(d['reduction']['inputs']['lossSum'], total, 'final loss')
        if c == 42:
            for t in range(3):
                target = d['row_' + str(t) + '_target']['inputs']
                for k in range(3):
                    i = d['gradient_' + str(t) + '_' + str(k)]['inputs']
                    prob = d['row_' + str(t) + '_probability_' + str(k)]['outputs']['probability']
                    for key, v in [('t', t), ('c', k), ('weight', state['m' + str(t)]), ('validCount', count), ('probability', prob), ('targetRow', target['targetRow'])]:
                        chk(i[key], v, 'gradient ' + str(t) + '/' + str(k) + ' ' + key)
    w.run(r)
