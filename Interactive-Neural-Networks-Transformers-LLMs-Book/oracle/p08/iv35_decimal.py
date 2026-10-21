"""IV35 literal gather and independent rational-pi/Taylor authority; UNRUN."""
from pathlib import Path
import json
import sys
from precision import Ball, bmap, emit, flatten, frequency, step, tensor, trig, validate

FIXTURE = Path(__file__).resolve().parents[2] / 'fixtures/p08/iv35.json'


def defaults():
    return json.loads(FIXTURE.read_text())['defaultState']


def expectation(state):
    bounds = lambda k: (0, 1) if k == 'kind' else (1, 10000) if k == 'base' else (0, 8) if k in ('p0', 'p1', 'p2') else (-4, 4)
    s = validate(state, defaults(), bounds, {'kind', 'p0', 'p1', 'p2'})
    kind, base = int(s['kind'].v), s['base']
    positions = [int(s[f'p{t}'].v) for t in range(3)]
    if kind == 0 and max(positions) > 3:
        raise ValueError('UNSUPPORTED_SIZE: learned positions0..3 only; no extrapolation')
    X = [s[f'x{t}{d}'] for t in range(3) for d in range(4)]
    table = [s[f'l{p}{d}'] for p in range(4) for d in range(4)]
    steps = [step('setup', s, dict(T=3, D=4, kind=kind, tableRows=4, base=base))]
    PE = []
    if kind:
        for t, position in enumerate(positions):
            for pair in range(2):
                omega = frequency(base, pair, 4)
                angle = position*omega
                sine, cosine = trig(angle)
                PE += [sine, cosine]
                steps.append(step(f'sinusoid_{t}_{pair}', dict(t=t, pair=pair, position=position, base=base, exponent=-pair/2), dict(frequency=omega, angle=angle, sine=sine, cosine=cosine)))
    else:
        for t, position in enumerate(positions):
            for d in range(4):
                offset = 4*position+d
                source = table[offset]
                PE.append(source)
                steps.append(step(f'lookup_{t}_{d}', dict(t=t, d=d, position=position, offset=offset, source=source), dict(value=source)))
    Y, y_aliases, pe_aliases = [], {}, {}
    for t in range(3):
        for d in range(4):
            offset = 4*t+d
            token, position = X[offset], PE[offset]
            value = token+position
            Y.append(value); y_aliases[f'y{t}{d}'] = value; pe_aliases[f'pe{t}{d}'] = position
            steps.append(step(f'add_{t}_{d}', dict(t=t, d=d, token=token, position=position), dict(value=value)))
    outputs = dict(**y_aliases, **bmap(dict(T=3, D=4, kind=kind, base=base)), **pe_aliases)
    outputs.update(flatten(steps))
    tensors = [tensor('X', [3, 4], ['T', 'D'], X), tensor('LearnedTable', [4, 4], ['Position', 'D'], table), tensor('Positions', [3], ['T'], [Ball(p) for p in positions], 'int32'), tensor('PE', [3, 4], ['T', 'D'], PE), tensor('Y', [3, 4], ['T', 'D'], Y)]
    return dict(status='defined', outputs=outputs, steps=steps, tensors=tensors)



def self_check():
    fixture = json.loads(FIXTURE.read_text())
    for case in fixture['cases']:
        result = expectation(defaults() | case['patch'])
        assert len(result['steps']) == (19 if (defaults() | case['patch'])['kind'] else 25)
        assert len(result['tensors']) == 5
        get = lambda name: next(t['values'] for t in result['tensors'] if t['id'] == name)
        for name in ('PE', 'Y'):
            if name in case:
                assert [x.v for x in get(name)] == [Ball(x).v for x in case[name]]
        if 'firstY' in case:
            assert [x.v for x in get('Y')[:4]] == [Ball(x).v for x in case['firstY']]
        if case['id'] == 'base1':
            for t in range(3):
                assert get('PE')[4*t].v == get('PE')[4*t+2].v
                assert get('PE')[4*t+1].v == get('PE')[4*t+3].v
    baseline = expectation(defaults())
    assert [x.v for x in baseline['tensors'][3]['values'][:4]] == [0, 1, 0, 1]
    for patch in fixture['badPatches']+fixture['unsupportedPatches']:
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
        checked(self_check, 35)
