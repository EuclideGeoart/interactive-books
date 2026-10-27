// SOURCE ONLY — runtime validation deferred. These are synthetic receipt-control checks.
import { expect, it } from 'vitest';
import { admitDefinedCapture } from '../../support/iv66-admission-receipts';
import { transport } from '../p13/float_support';

it('reuses only an exact per-test wire and reruns fresh checks after admission', async () => {
  const receipts = new Map<string, string>(), submitted: string[] = [], reports: object[] = [];
  const wire = transport({ state: { word: -0 }, record: { flag: true, cells: [1, 2] } });
  const report = '{"status":"verified","frames":2}';
  const submit = async (input: string) => { submitted.push(input); return report; };
  const check = (raw: string) => { const parsed = JSON.parse(raw); expect(parsed).toEqual({ status: 'verified', frames: 2 }); reports.push(parsed); };
  await admitDefinedCapture(receipts, wire, submit, check);
  await admitDefinedCapture(receipts, wire, submit, check);
  expect(submitted).toEqual([wire]); expect(reports).toHaveLength(2); expect(reports[0]).not.toBe(reports[1]);
  expect([...receipts]).toEqual([[wire, report]]);
  // Signed zero, kind, field order and cell order cannot borrow another packet's receipt.
  for (const different of [wire.replace('-0.0', '0'), wire.replace('true', '1'),
    transport({ record: { flag: true, cells: [1, 2] }, state: { word: -0 } }), wire.replace('[1,2]', '[2,1]')]) {
    await admitDefinedCapture(receipts, different, submit, check);
  }
  expect(submitted).toHaveLength(5);
  await admitDefinedCapture(new Map(), wire, submit, check); expect(submitted).toHaveLength(6);
  const freshFailure = new Error('fresh saved-state/raw/text assertion failed');
  await expect(admitDefinedCapture(receipts, wire, submit, () => { throw freshFailure; })).rejects.toBe(freshFailure);
  expect(submitted).toHaveLength(6);
});

it('never records failed processes, invalid reports or incomplete capture assertions', async () => {
  const receipts = new Map<string, string>(), wire = '{"actual":"packet"}';
  const failure = new Error('real process/timeout failure');
  await expect(admitDefinedCapture(receipts, wire, async () => { throw failure; }, () => {})).rejects.toBe(failure);
  expect(receipts.size).toBe(0);
  await expect(admitDefinedCapture(receipts, wire, async () => 'not JSON', raw => JSON.parse(raw))).rejects.toBeInstanceOf(SyntaxError);
  expect(receipts.size).toBe(0);
  await expect(admitDefinedCapture(receipts, wire, async () => '{"status":"verified"}', () => { throw failure; })).rejects.toBe(failure);
  expect(receipts.size).toBe(0);
  let submits = 0;
  await admitDefinedCapture(receipts, wire, async () => { submits++; return '{"status":"verified"}'; }, raw => expect(JSON.parse(raw).status).toBe('verified'));
  expect(submits).toBe(1); expect(receipts.get(wire)).toBe('{"status":"verified"}');
});
