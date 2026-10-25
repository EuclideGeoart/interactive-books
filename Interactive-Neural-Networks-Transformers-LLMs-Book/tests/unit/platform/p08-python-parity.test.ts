// Actual canonical NumPy references and independent stdlib authority. SOURCE ONLY — UNRUN.
import { describe, expect, it } from 'vitest';
import { spawnSync } from 'node:child_process';
import { compare, entries, numeric, schema, unavailable, authority, type State } from '../p08/support';

function canonical(chapter: number, state: State) {
  const run = spawnSync(process.env.BOOK_PYTHON || 'python3', ['-E', `code/python/p08/iv${chapter}.py`, JSON.stringify(state)], { encoding: 'utf8', maxBuffer: 4 * 1024 * 1024 });
  expect(run.error).toBeUndefined(); expect(run.status, run.stderr).toBe(0); return JSON.parse(run.stdout);
}
function parity(entry: typeof entries[number], patch: Partial<State>) {
  const state = {...entry.defaults,...(patch as State)}, ts = entry.derive(state), python = canonical(entry.chapter,state), expected = authority(entry.chapter,state);
  expect(ts.status).toBe(expected.status); expect(python.status).toBe(expected.status);
  if (ts.status === 'unavailable') {
    unavailable(ts,expected.code); unavailable(python,expected.code); return;
  }
  expect(expected.status).toBe('defined'); schema(entry.chapter,state,ts); schema(entry.chapter,state,python);
  // Both languages must satisfy the independently predeclared enclosure at EVERY
  // ordered scalar input/output/alias and dense tensor value, with exact metadata.
  compare(numeric(ts),numeric(expected)); compare(numeric(python),numeric(expected));
  expect(python.steps.map((s: any) => Object.keys(s))).toEqual(ts.steps.map(s => Object.keys(s)));
  expect(python.tensors.map((t: any) => Object.keys(t))).toEqual(ts.tensors.map(t => Object.keys(t)));
}

describe('Part VIII V5 complete ordered canonical Python/TS records — UNRUN', () => {
  for (const entry of entries) {
    for (const example of entry.fixture.cases) it(`IV${entry.chapter} ${example.id}`, () => parity(entry,example.patch));
    for (const [i,patch] of entry.fixture.badPatches.entries()) it(`IV${entry.chapter} invalid ${i}`, () => parity(entry,patch));
  }
  for (let permutation=0;permutation<6;permutation++) for (const signal of [0,1]) it(`IV34 permutation${permutation} signal${signal}`, () => parity(entries[0],{permutation,signal}));
  for (const patch of [{kind:0,p0:4},{kind:0,p2:8},{kind:0,p0:8,l33:NaN},{l33:Infinity},{kind:0,base:0}]) it(`IV35 unavailable ${JSON.stringify(patch)}`, () => parity(entries[1],patch));
  for (const patch of [{D:3},{D:3,k3:NaN},{D:2,q3:5},{D:2,k2:Infinity}]) it(`IV36 unavailable ${JSON.stringify(patch)}`, () => parity(entries[2],patch));
  it('inactive D2 coordinates change setup only while all saved fields remain validated', () => parity(entries[2],{D:2,q2:-4,q3:4,k2:-4,k3:4}));
  it('learned unused parameters remain present and are actually stored', () => parity(entries[1],{kind:0,p0:3,p1:3,p2:3,l00:-4,l33:0.5}));
});
