"""IV34 expanded bilinear/reciprocal attention authority, never canonical imports.
All ordered records/tensors are expectations, not generated fixture files. UNRUN.
"""
from pathlib import Path
import json
import sys
from precision import Ball, D, bmap, emit, flatten, step, tensor, validate

FIXTURE = Path(__file__).resolve().parents[2] / 'fixtures/p08/iv34.json'
PERMUTATIONS = ((0, 1, 2), (0, 2, 1), (1, 0, 2), (1, 2, 0), (2, 0, 1), (2, 1, 0))


def defaults():
    return json.loads(FIXTURE.read_text())['defaultState']


def attention(s, X):
    # Literal protected state inventory; inactive stored slots are part of setup.
    child = bmap(dict(B=1, T=3, Dk=2, Dv=2,
                     x000=0, x001=0, x010=0, x011=0, x020=0, x021=0,
                     x100=1, x101=1, x110=-1, x111=0, x120=0, x121=2))
    for p in ('wq', 'wk', 'wv'):
        for a in range(2):
            for b in range(2):
                child[f'{p}{a}{b}'] = s[f'{p}{a}{b}']
    child.update(bmap(dict(mode=0, valid0=1, valid1=1, valid2=1, shift=0)))
    for t in range(3):
        for d in range(2):
            child[f'x0{t}{d}'] = X[2*t+d]
    steps = [step('setup', child, dict(B=1, T=3, D=2, Dk=2, Dv=2))]
    tensors = [tensor('X', [1, 3, 2], ['B', 'T', 'D'], X)]
    matrices = {p: [s[f'{p}{a}{b}'] for a in range(2) for b in range(2)] for p in ('wq', 'wk', 'wv')}
    for p, name in [('wq', 'WQ'), ('wk', 'WK'), ('wv', 'WV')]:
        tensors.append(tensor(name, [2, 2], ['D', 'Dv' if p == 'wv' else 'Dk'], matrices[p]))
    vectors, aliases = {}, bmap(dict(B=1, T=3, Dk=2, Dv=2))
    for name, prefix in [('Q', 'wq'), ('K', 'wk'), ('V', 'wv')]:
        target = []
        for t in range(3):
            for f in range(2):
                x0, x1 = X[2*t:2*t+2]
                w0, w1 = s[f'{prefix}0{f}'], s[f'{prefix}1{f}']
                p0, p1 = x0*w0, x1*w1
                value = p0+p1
                target.append(value)
                aliases[f'{name.lower()}0{t}{f}'] = value
                steps.append(step(f'project_{name}_0_{t}_{f}', dict(b=0, t=t, f=f, x0=x0, x1=x1, w0=w0, w1=w1), dict(product0=p0, product1=p1, value=value)))
        vectors[name] = target
        tensors.append(tensor(name, [1, 3, 2], ['B', 'T', 'Dv' if name == 'V' else 'Dk'], target))
    # Eliminate Q/K algebraically for the raw-score centers.
    M = [[sum((s[f'wq{a}{c}']*s[f'wk{b}{c}'] for c in range(2)), Ball(0)) for b in range(2)] for a in range(2)]
    raw, scores, root = [], [], Ball(2).sqrt()
    for i in range(3):
        for j in range(3):
            q0, q1 = vectors['Q'][2*i:2*i+2]
            k0, k1 = vectors['K'][2*j:2*j+2]
            p0, p1 = q0*k0, q1*k1
            expanded = sum((X[2*i+a]*M[a][b]*X[2*j+b] for a in range(2) for b in range(2)), Ball(0))
            dot = (p0+p1).centered(expanded)
            scaled = dot/root
            raw.append(dot); scores.append(scaled)
            aliases[f'raw0{i}{j}'], aliases[f'score0{i}{j}'] = dot, scaled
            steps.append(step(f'score_0_{i}_{j}', dict(b=0, i=i, j=j, Dk=2, divisor=root, q0=q0, k0=k0, q1=q1, k1=k1), dict(product0=p0, product1=p1, raw=dot, score=scaled)))
    tensors += [tensor('raw', [1, 3, 3], ['B', 'Query', 'Key'], raw), tensor('scores', [1, 3, 3], ['B', 'Query', 'Key'], scores)]
    probabilities, logits = [], []
    for i in range(3):
        row = scores[3*i:3*i+3]
        row_logits = [x+0 for x in row]
        chosen = max(row_logits, key=lambda x: x.v)
        maximum = Ball(chosen.v, max(x.e for x in row_logits))
        shifted = [x-maximum for x in row_logits]
        terms = [x.exp() for x in shifted]
        denominator = sum(terms, Ball(0))
        expected = []
        for j in range(3):
            reciprocal = 1/sum(((row[k]-row[j]).exp() for k in range(3)), Ball(0))
            stable = terms[j]/denominator
            expected.append(stable.centered(reciprocal))
        inputs = bmap(dict(b=0, i=i, mode=0, shift=0))
        inputs.update({f'score{j}': row[j] for j in range(3)})
        inputs.update(bmap({f'allowed{j}': 1 for j in range(3)}))
        outputs = dict(max=maximum, denominator=denominator)
        outputs.update({f'shifted{j}': shifted[j] for j in range(3)})
        outputs.update({f'term{j}': terms[j] for j in range(3)})
        outputs.update({f'p{j}': expected[j] for j in range(3)})
        steps.append(step(f'row_0_{i}', inputs, outputs))
        for j in range(3):
            aliases[f'p0{i}{j}'] = expected[j]
        probabilities += expected; logits += row_logits
    tensors += [tensor('allowed', [1, 3, 3], ['B', 'Query', 'Key'], [True]*9, 'bool'), tensor('logits', [1, 3, 3], ['B', 'Query', 'Key'], logits), tensor('probabilities', [1, 3, 3], ['B', 'Query', 'Key'], probabilities)]
    O = []
    for i in range(3):
        for f in range(2):
            inputs, products, running = bmap(dict(b=0, i=i, f=f)), {}, {}
            value = Ball(0)
            for j in range(3):
                p, v = probabilities[3*i+j], vectors['V'][2*j+f]
                inputs[f'p{j}'], inputs[f'v{j}'] = p, v
                products[f'product{j}'] = p*v
                value += products[f'product{j}']
                running[f'running{j}'] = value
            O.append(value); aliases[f'o0{i}{f}'] = value
            steps.append(step(f'mix_0_{i}_{f}', inputs, dict(**products, **running, value=value)))
    tensors.append(tensor('O', [1, 3, 2], ['B', 'Query', 'Dv'], O))
    aliases.update(flatten(steps))
    return dict(outputs=aliases, steps=steps, tensors=tensors), O


def expectation(state):
    bounds = lambda key: (0, 5) if key == 'permutation' else (0, 1) if key == 'signal' else (-2, 2)
    s = validate(state, defaults(), bounds, {'permutation', 'signal'})
    permutation, signal = int(s['permutation'].v), int(s['signal'].v)
    pi = PERMUTATIONS[permutation]
    X = [s[f'x0{t}{d}'] for t in range(3) for d in range(2)]
    P = [Ball(int(signal == 1 and (t, d) in ((1, 0), (2, 1)))) for t in range(3) for d in range(2)]
    steps = [step('setup', s, dict(B=1, T=3, D=2, permutation=permutation, signal=signal))]
    inputs = []
    for name in ('left', 'right'):
        assembled = []
        for t in range(3):
            for d in range(2):
                source = t if name == 'left' else pi[t]
                token, sig = X[2*source+d], P[2*t+d]
                value = token+sig
                assembled.append(value)
                steps.append(step(f'{name}_input_{t}_{d}', dict(t=t, d=d, sourceIndex=source, token=token, signal=sig), dict(value=value)))
        inputs.append(assembled)
    children = [attention(s, x) for x in inputs]
    tensors = [tensor('RawX', [1, 3, 2], ['B', 'T', 'D'], X), tensor('SlotSignals', [1, 3, 2], ['B', 'T', 'D'], P), tensor('Permutation', [3], ['NewSlot'], [Ball(i) for i in pi], 'int32')]
    aliases = {}
    for prefix, (child, _) in zip(('left', 'right'), children, strict=True):
        for st in child['steps']:
            steps.append(dict(st, id=f'{prefix}_{st["id"]}'))
        aliases.update({f'{prefix}_{k}': v for k, v in child['outputs'].items()})
        tensors += [dict(t, id=f'{prefix.title()}{t["id"]}') for t in child['tensors']]
    expected, differences = [], []
    for t in range(3):
        for d in range(2):
            right, wanted = children[1][1][2*t+d], children[0][1][2*pi[t]+d]
            difference = right-wanted
            if signal == 0 or permutation == 0:
                difference = difference.centered(0)
            expected.append(wanted); differences.append(difference)
            steps.append(step(f'compare_{t}_{d}', dict(t=t, d=d, sourceIndex=pi[t], right=right, expected=wanted), dict(difference=difference)))
    maximum = Ball(max(abs(x.v) for x in differences), max(x.e for x in differences))
    outputs = dict(maxAbsDifference=maximum)
    outputs.update({f'difference{t}{d}': differences[2*t+d] for t in range(3) for d in range(2)})
    outputs.update(bmap(dict(B=1, T=3, D=2, permutation=permutation, signal=signal)))
    outputs.update(aliases); outputs.update(flatten(steps))
    tensors += [tensor('Expected', [1, 3, 2], ['B', 'T', 'D'], expected), tensor('Difference', [1, 3, 2], ['B', 'T', 'D'], differences)]
    return dict(status='defined', outputs=outputs, steps=steps, tensors=tensors)



def self_check():
    fixture = json.loads(FIXTURE.read_text())
    r = (D(1)/D(2).sqrt()).exp()
    hand = [2*r/(2*r+1), (r+1)/(2*r+1), (r+1)/(2*r+1), 2*r/(2*r+1), (1+r)/(2+r), (1+r)/(2+r)]
    baseline = expectation(defaults())
    get = lambda result, name: next(t['values'] for t in result['tensors'] if t['id'] == name)
    for actual, truth in zip(get(baseline, 'LeftO'), hand, strict=True):
        assert abs(actual.v-truth) < D('1e-86')*abs(truth)
    signaled = expectation(defaults() | {'signal': 1})
    truth = (1-r**4)/(1+r*r+r**4)
    assert abs(signaled['outputs']['difference01'].v-truth) < D('1e-86')*abs(truth)
    assert truth < 0
    for case in fixture['cases']:
        result = expectation(defaults() | case['patch'])
        assert len(result['steps']) == 93 and len(result['tensors']) == 31
        for name in ('LeftO', 'RightO', 'LeftX', 'RightX'):
            if name in case:
                assert [x.v for x in get(result, name)] == [Ball(x).v for x in case[name]]
        for name in ('Leftprobabilities', 'Rightprobabilities'):
            assert all(x.v > 0 for x in get(result, name))
    for permutation in range(6):
        result = expectation(defaults() | {'permutation': permutation})
        assert all(x.v == 0 for x in get(result, 'Difference'))
    for patch in fixture['badPatches']:
        try:
            expectation(defaults() | patch)
        except ValueError:
            pass
        else:
            raise AssertionError(patch)


if __name__ == '__main__':
    from precision import checked
    if len(sys.argv) > 1:
        emit(expectation, json.loads(sys.argv[1]))
    else:
        checked(self_check, 34)
