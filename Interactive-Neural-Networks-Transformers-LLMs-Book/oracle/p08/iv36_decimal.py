"""IV36 complex/relative expanded bilinear and analytic partial authority; UNRUN."""
from pathlib import Path
import json
import sys
from precision import Ball, D, bmap, emit, flatten, frequency, step, tensor, trig, validate

FIXTURE = Path(__file__).resolve().parents[2] / 'fixtures/p08/iv36.json'


def defaults():
    return json.loads(FIXTURE.read_text())['defaultState']


def expectation(state):
    bounds = lambda k: (2, 4) if k == 'D' else (1, 10000) if k == 'base' else (0, 8) if k in ('m', 'n') else (-4, 4)
    s = validate(state, defaults(), bounds, {'D', 'm', 'n'})
    width, m, n = (int(s[k].v) for k in ('D', 'm', 'n'))
    if width % 2:
        raise ValueError('SHAPE_MISMATCH: even adjacent-pair width2 or4 required')
    pairs, base = width//2, s['base']
    Q, K = [[s[f'{prefix}{d}'] for d in range(width)] for prefix in ('q', 'k')]
    steps = [step('setup', s, dict(D=width, pairs=pairs, base=base, m=m, n=n))]
    frequencies, angles, routes = [], [], []
    for route, position, vector in [('q', m, Q), ('k', n, K), ('relative', n-m, K)]:
        rotated = []
        for pair in range(pairs):
            x, y = vector[2*pair:2*pair+2]
            omega = frequency(base, pair, width)
            angle = position*omega
            sine, cosine = trig(angle)
            p0, p1, p2, p3 = x*cosine, y*sine, x*sine, y*cosine
            a, b = p0-p1, p2+p3
            rotated += [a, b]; angles.append(angle)
            if route == 'q':
                frequencies.append(omega)
            steps.append(step(f'{route}_rotate_{pair}', dict(pair=pair, position=position, base=base, D=width, x=x, y=y, exponent=-2*pair/width), dict(frequency=omega, angle=angle, cosine=cosine, sine=sine, product0=p0, product1=p1, product2=p2, product3=p3, value0=a, value1=b)))
        routes.append(rotated)
    RQ, RK, relative = routes
    independent, dq, dk = Ball(0), [], []
    root = Ball(width).sqrt()
    for pair in range(pairs):
        qx, qy = Q[2*pair:2*pair+2]
        kx, ky = K[2*pair:2*pair+2]
        sine, cosine = trig((n-m)*frequencies[pair])
        A, B = qx*kx+qy*ky, qy*kx-qx*ky
        independent += A*cosine+B*sine
        dq += [(kx*cosine-ky*sine)/root, (ky*cosine+kx*sine)/root]
        dk += [(qx*cosine+qy*sine)/root, (qy*cosine-qx*sine)/root]
    dots = []
    for prefix, q, k in [('dot', RQ, RK), ('relative_dot', Q, relative)]:
        running = Ball(0)
        for pair in range(pairs):
            q0, q1 = q[2*pair:2*pair+2]
            k0, k1 = k[2*pair:2*pair+2]
            previous = running
            p0, p1 = q0*k0, q1*k1
            pair_dot = p0+p1
            running = previous+pair_dot
            steps.append(step(f'{prefix}_{pair}', dict(pair=pair, q0=q0, q1=q1, k0=k0, k1=k1, previous=previous), dict(product0=p0, product1=p1, pairDot=pair_dot, running=running)))
        dots.append(running.centered(independent))
    totals = [Ball(0) for _ in range(4)]
    for pair in range(pairs):
        q0, q1 = Q[2*pair:2*pair+2]; k0, k1 = K[2*pair:2*pair+2]
        qr0, qr1 = RQ[2*pair:2*pair+2]; kr0, kr1 = RK[2*pair:2*pair+2]
        norms = [q0*q0+q1*q1, qr0*qr0+qr1*qr1, k0*k0+k1*k1, kr0*kr0+kr1*kr1]
        totals = [a+b for a, b in zip(totals, norms, strict=True)]
        steps.append(step(f'norm_{pair}', dict(pair=pair, q0=q0, q1=q1, k0=k0, k1=k1, qR0=qr0, qR1=qr1, kR0=kr0, kR1=kr1), dict(zip(('qBeforeSquared', 'qAfterSquared', 'kBeforeSquared', 'kAfterSquared'), norms, strict=True))))
    dot, relative_dot = dots
    qb, qa, kb, ka = totals
    summary = dict(score=dot/root, relativeScore=relative_dot/root, difference=(dot-relative_dot).centered(0), normQError=(qa-qb).centered(0), normKError=(ka-kb).centered(0))
    steps.append(step('summary', dict(dot=dot, relativeDot=relative_dot, D=width, qBeforeSquared=qb, qAfterSquared=qa, kBeforeSquared=kb, kAfterSquared=ka), summary))
    outputs = dict(dot=dot, relativeDot=relative_dot, score=summary['score'], difference=summary['difference'], relativeScore=summary['relativeScore'], normQError=summary['normQError'], normKError=summary['normKError'])
    outputs.update(bmap(dict(D=width, m=m, n=n, base=base))); outputs.update(flatten(steps))
    tensors = [tensor(name, [width], ['Feature'], vector) for name, vector in [('Q', Q), ('K', K), ('RotatedQ', RQ), ('RotatedK', RK), ('RelativeK', relative)]]
    tensors += [tensor('Frequencies', [pairs], ['Pair'], frequencies), tensor('Angles', [3, pairs], ['Route', 'Pair'], angles)]
    # Cancellation-aware V3 scale uses all underlying absolute coordinate products.
    l1 = sum((abs(a.v*b.v) for a, b in zip(RQ, RK, strict=True)), D(0))/root.v
    return dict(status='defined', outputs=outputs, steps=steps, tensors=tensors,
                analysis=dict(qPartials=dq, kPartials=dk, scoreProductL1=str(l1), realCentralTruncation=0))



def self_check():
    fixture = json.loads(FIXTURE.read_text())
    baseline = expectation(defaults())
    s2, c2 = trig(Ball(2)); s02, _ = trig(Ball(1)/50)
    hand = c2.v+7*s2.v+2*s02.v
    assert abs(baseline['outputs']['dot'].v-hand) < D('1e-86')*abs(hand)
    manual = expectation(defaults() | fixture['manualV3']['patch'])
    assert manual['outputs']['score'].v == Ball(fixture['manualV3']['score']).v
    for key, label in [('qPartials', 'qPartials'), ('kPartials', 'kPartials')]:
        assert [x.v for x in manual['analysis'][key]] == [Ball(x).v for x in fixture['manualV3'][label]]
    for case in fixture['cases']:
        state = defaults() | case['patch']
        result = expectation(state)
        assert len(result['steps']) == (14 if state['D'] == 4 else 8)
        assert len(result['tensors']) == 7
        for name in ('RotatedQ', 'RotatedK', 'RelativeK'):
            if name in case:
                actual = next(t['values'] for t in result['tensors'] if t['id'] == name)
                assert [x.v for x in actual] == [Ball(x).v for x in case[name]]
        for key in ('dot', 'score', 'relativeDot'):
            if key in case:
                assert abs(result['outputs'][key].v-Ball(case[key]).v) <= D('1e-86')*abs(Ball(case[key]).v)
        assert result['outputs']['difference'].v == 0
        assert result['outputs']['normQError'].v == 0 and result['outputs']['normKError'].v == 0
    shifted = expectation(defaults() | {'m': 3, 'n': 5})
    assert baseline['outputs']['dot'].v == shifted['outputs']['dot'].v
    for patch in fixture['badPatches']+fixture['shapePatches']:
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
        checked(self_check, 36)
