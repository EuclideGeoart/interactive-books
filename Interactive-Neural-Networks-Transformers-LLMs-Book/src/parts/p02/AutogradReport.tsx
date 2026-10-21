import { useEffect, useRef, useState } from 'preact/hooks';
import type { NumericalResult } from '../../platform/numerics';
import { compareIV14Report, IV14_REPORT_ATOL, IV14_REPORT_MAX_BYTES, IV14_REPORT_RTOL, parseIV14Report, type IV14Report } from './model/iv14-report';

type Defined = Extract<NumericalResult, { status: 'defined' }>;
interface ImportState { result: Defined; inputs: Record<string, number>; report?: IV14Report; error?: string; loading?: boolean }
export default function AutogradReport({ result, state }: { result: Defined; state: Record<string, number> }) {
  const [imported, setImported] = useState<ImportState>();
  const latest = useRef(result), request = useRef(0);
  latest.current = result;
  useEffect(() => () => { request.current += 1; }, []);
  // Bind during render, not just in an effect: no frame may mix old/new calculations.
  const bound = imported?.result === result && Object.keys(state).length === Object.keys(imported.inputs).length && Object.entries(state).every(([key, value]) => imported.inputs[key] === value) ? imported : undefined;
  const rows = bound?.report ? compareIV14Report(bound.report, result) : [];
  async function read(file: File | undefined) {
    const serial = ++request.current;
    const inputs = { ...state }, calculation = result;
    if (!file) { setImported(undefined); return; }
    setImported({ result: calculation, inputs, loading: true });
    try {
      if (file.size > IV14_REPORT_MAX_BYTES) throw new Error('File exceeds 64 KiB. Export a smaller complete JSON report; do not truncate it.');
      const text = await file.text();
      // Discard a read that completed after Reset, editing, or a newer selection.
      if (latest.current !== calculation || request.current !== serial) return;
      const report = parseIV14Report(text, inputs);
      setImported({ result: calculation, inputs, report });
    } catch (error) {
      if (latest.current !== calculation || request.current !== serial) return;
      setImported({ result: calculation, inputs, error: error instanceof Error ? error.message : 'Could not read the local file. Export and choose a complete JSON report again.' });
    }
  }
  return <section aria-labelledby="IV-14-report-title" class="autograd-report">
    <h3 id="IV-14-report-title">Optional framework report</h3>
    <p>No framework runs in this page. Choose a local JSON report only after a separate optional Torch run. Producer metadata is a claim supplied by the file, not proof of execution.</p>
    <label for="IV-14-report-file">Import Torch JSON report (maximum 64 KiB)</label>
    <input id="IV-14-report-file" type="file" accept=".json,application/json" aria-describedby="IV-14-report-help" onChange={event => { const file = event.currentTarget.files?.[0]; event.currentTarget.value = ''; void read(file); }} />
    <p id="IV-14-report-help">The complete twelve inputs must match exactly. Editing any input or using Reset example clears the comparison, even if you later restore the same numbers. Reimport to compare again. The file stays local to this page.</p>
    <button type="button" onClick={() => { ++request.current; setImported(undefined); }}>Clear imported report</button>
    <p role="status" aria-live="polite" data-framework-status={bound?.report ? 'IMPORTED' : 'NOT RUN'}><strong>{bound?.report ? 'IMPORTED' : 'NOT RUN'}</strong>{bound?.loading ? ' — Reading local file; no comparison yet.' : bound?.report ? ' — Schema and exact input binding checked; producer claim remains unauthenticated.' : ' — No current framework comparison is available.'}</p>
    {bound?.error && <p role="alert">Report rejected: {bound.error} No imported values are shown.</p>}
    {bound?.report && <>
      <p>Producer claims {bound.report.producer.library} {bound.report.producer.version}, float64, one backward pass. This page cannot authenticate that claim.</p>
      <p>For nonzero manual values, budget = {IV14_REPORT_ATOL} + {IV14_REPORT_RTOL} × max(|manual|, |imported|): 128 binary64 epsilons in each term for a few dozen scalar operations in this conditioned toy. This is illustrative, not a universal bound near cancellation or kinks. An exactly zero manual value requires imported zero (±0 equal), so even a tiny nonzero imported value is a visible mismatch. Investigate alternative arithmetic rather than inferring a bug or acceptance automatically. Agreement proves neither execution nor general correctness.</p>
      <p role="status">{rows.some(row => !row.agrees) ? 'NUMERICAL MISMATCH — inspect the differing rows and calculation conventions.' : 'All displayed rows are within this comparison budget.'}</p>
      <div class="table-scroll" tabIndex={0} role="region" aria-label="Manual and imported values with absolute residuals"><table>
        <caption>Actual imported values alongside the unchanged manual record</caption>
        <thead><tr><th scope="col">Quantity</th><th scope="col">Manual</th><th scope="col">Imported</th><th scope="col">Absolute residual</th><th scope="col">Budget</th><th scope="col">Comparison</th></tr></thead>
        <tbody>{rows.map(row => <tr key={row.name}><th scope="row">{row.name}</th><td>{String(row.manual)}</td><td>{String(row.imported)}</td><td>{String(row.residual)}</td><td>{String(row.budget)}</td><td>{row.agrees ? 'Within budget' : 'MISMATCH'}</td></tr>)}</tbody>
      </table></div>
    </>}
  </section>;
}
