import type { TensorRecord } from '../../platform/numerics';

/** Layout only: values already belong to the authoritative numerical result. */
export function TensorView({ record }: { record: TensorRecord | undefined }) {
  if (!record) return null;
  return <figure style={{ margin: '1rem 0', minWidth: 0 }}>
    <figcaption><strong>{record.id}</strong>: {record.axes.map((axis, i) => `${axis}=${record.shape[i]}`).join(' × ')}</figcaption>
    <div class="table-scroll" tabIndex={0} role="region" aria-label={`${record.id} matrix`}>
      <table><thead><tr><th scope="col">{record.axes[0]} index</th>{Array.from({ length: record.shape[1] }, (_, column) => <th key={column} scope="col">{record.axes[1]} {column}</th>)}</tr></thead>
        <tbody>{Array.from({ length: record.shape[0] }, (_, row) => <tr key={row}><th scope="row">{row}</th>{Array.from({ length: record.shape[1] }, (_, column) => <td key={column}>{String(record.values[row * record.shape[1] + column])}</td>)}</tr>)}</tbody>
      </table>
    </div>
    <p class="source-note">{record.provenance}</p>
  </figure>;
}
