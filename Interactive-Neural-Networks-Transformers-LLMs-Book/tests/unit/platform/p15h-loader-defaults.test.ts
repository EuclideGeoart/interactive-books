// SOURCE ONLY — imports, canonical captures, subprocesses and assertions UNRUN.
import { expect, it } from 'vitest';
import { ROOT, launch } from '../p13/a_support';

const setup = String.raw`
import importlib.util, json, sys
from pathlib import Path
sys.dont_write_bytecode = True
root = Path(sys.argv[1]).resolve()
def need(condition, message='IV66 source defaults regression'):
    if not condition:
        raise AssertionError(message)
def load(name, relative):
    path = root / relative
    spec = importlib.util.spec_from_file_location(name, path)
    module = importlib.util.module_from_spec(spec)
    sys.modules[name] = module
    spec.loader.exec_module(module)
    return module
c = load('_iv66_defaults_canonical', 'code/python/p15/iv66.py')
d = load('_iv66_defaults_independent', 'oracle/p15/iv66_exact.py')
a = d._a
need(a._MODULES is None and not a._CERTIFICATES)
need(all(name not in sys.modules for name, _ in a.SUPPORT_SPECS), 'Support must start genuinely cold.')
raw = dict(c.DEFAULT_IV66, text='🦊')
# Canonical records are frozen containers; public admission consumes their JSON wire.
record = d.strict_json(json.dumps(c.derive_iv66(raw), allow_nan=False))
need(record == dict(status='unavailable', code='UNSUPPORTED_SIZE',
                    reason='The actual prompt UTF-8 encoding exceeds 2 bytes.'))
report = dict(status='verified-expected-fault', chapter='IV-66',
              scope='complete-unavailable-record', code='UNSUPPORTED_SIZE')
`;

function probe(body: string) {
  const result = launch(['-B', '-c', setup + body, ROOT]);
  expect(result.error).toBeUndefined();
  expect(result.signal).toBeNull();
  expect(result.status, result.stderr).toBe(0);
  expect(result.stderr).toBe('');
}

it('admits the actual canonical emoji record through clean cold support with distinct scalar defaults — UNRUN', () => {
  probe(String.raw`
need(d.verify_record(raw, record) == report)
modules = a._support()
need(list(modules) == [name for name, _ in a.SUPPORT_SPECS])
need(len(a._CERTIFICATES) == len(a.SUPPORT_SPECS))
need(modules['utf8_authority'].scalar.__defaults__ is None)
need(modules['book_iv_oracle_p15_decoder_authority'].scalar.__defaults__ == ('scalar',))
need(a._support() is modules)
need(d.verify_record(raw, record) == report)
`);
}, 600_000);

it('rejects wrong source defaults before certifying genuine readonly incumbents, including both scalar declarations — UNRUN', () => {
  probe(String.raw`
# Load genuine sources without granting any support certificates first.
modules = {name: load(name, 'oracle/' + relative) for name, relative in a.SUPPORT_SPECS}
u = modules['utf8_authority']
b = modules['bpe_authority']
i = modules['book_iv_oracle_p09_iv39_integer']
g = modules['book_iv_oracle_p13_generalization_authority']
decoder = modules['book_iv_oracle_p15_decoder_authority']
# Literal mutations follow declarations, never an expectation copied from live defaults.
cases = (
    (u.scalar, 'scalar', '__defaults__', ('scalar',)),
    (u.scalar, 'scalar', '__kwdefaults__', {'path': 'scalar'}),
    (b.decode, 'decode', '__defaults__', (1,)),
    (i.expectation, 'expectation', '__defaults__', (None,)),
    (g.rn, 'rn', '__defaults__', (0,)),
    (g.public_tensor, 'public_tensor', '__kwdefaults__', {'integer': 0}),
    (decoder.scalar, 'scalar', '__defaults__', None),
    (decoder.scalar, 'scalar', '__defaults__', ('wrong',)),
    (decoder.softmax, 'softmax', '__defaults__', (0,)),
    (a.require, 'require', '__defaults__', ('INVALID_INPUT',)),
    (d.cli, 'cli', '__defaults__', ()),
    (d.cli, 'cli', '__kwdefaults__', {'stdin': False}),
)
for function, identifier, attribute, replacement in cases:
    original = getattr(function, attribute)
    try:
        setattr(function, attribute, replacement)
        try:
            d.verify_record(raw, record)
        except ImportError as error:
            need(str(error) == 'IV66 function/code/defaults/globals differ: ' + identifier)
        else:
            raise AssertionError('Wrong source defaults were admitted: ' + identifier)
        need(a._MODULES is None and not a._CERTIFICATES)
        need(all(sys.modules[name] is module for name, module in modules.items()))
    finally:
        setattr(function, attribute, original)
need(d.verify_record(raw, record) == report)
`);
}, 600_000);
