import { describe,it,expect } from 'vitest';
import { spawnSync } from 'node:child_process';
import fixture from '../../../fixtures/p02/iv09.json';
import { deriveIV14 } from '../../../src/parts/p02/model/iv14';
import { parseIV14Report,compareIV14Report } from '../../../src/parts/p02/model/iv14-report';

// Source only under the resource hold. After explicit human clearance, opt in
// separately. Not requested => visibly skipped; requested but absent => failure
// marked UNAVAILABLE, never a substitute synthetic report or automatic install.
const optional=process.env.BOOK_IV_OPTIONAL_TORCH==='yes'?describe:describe.skip;
optional('OPTIONAL V4 real Torch report — requires explicit owner opt-in',()=>{
  for(const example of fixture.cases)it(example.id,()=>{
    const state={...fixture.defaultState,...example.patch};
    const run=spawnSync(process.env.BOOK_PYTHON || 'python3',['-E','code/python/p02/iv14_torch.py',JSON.stringify(state)],{encoding:'utf8'});
    expect(run.error).toBeUndefined();expect(run.status,run.stderr).toBe(0);
    const payload=JSON.parse(run.stdout);
    if(payload.status==='unavailable')throw new Error(`OPTIONAL TORCH UNAVAILABLE — V4 not completed: ${payload.reason}`);
    expect(payload.producer.version).not.toBe('SYNTHETIC-NOT-EXECUTED');
    const report=parseIV14Report(run.stdout,state);
    const rows=compareIV14Report(report,deriveIV14(state));
    expect(rows).toHaveLength(13);
    expect(rows.filter(row=>!row.agrees)).toEqual([]);
  });
});
