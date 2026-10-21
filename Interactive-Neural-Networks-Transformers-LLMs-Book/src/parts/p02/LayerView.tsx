import type { NumericalResult } from '../../platform/numerics';

type Defined = Extract<NumericalResult, { status: 'defined' }>;
export default function LayerView({ result, ids, label }: { result: Defined; ids: string[]; label: string }) {
  return <details open><summary>{label}</summary><p>These tables summarize the completed calculation from the starting inputs. The selected operation above shows its own stored operands and results. Table selectors use a tensor_ prefix, separate from the four primary summary outputs.</p>
    {ids.map(id => {
      const t = result.tensors.find(item => item.id === id)!;
      const columns = t.shape[t.shape.length - 1];
      const rows = t.values.length / columns;
      return <div key={id} class="tensor"><h3>{id}</h3><p>{t.axes.map((axis, i) => `${axis}=${t.shape[i]}`).join(' × ')}. {t.provenance}</p>
        <div class="table-scroll" tabIndex={0} role="region" aria-label={`${label}: ${id}`}><table><caption>{id}: named coordinates, stored binary64 values</caption><thead><tr><th scope="col">{t.axes.slice(0, -1).join(' / ')}</th>{Array.from({ length: columns }, (_, column) => <th scope="col" key={column}>{t.axes[t.axes.length - 1]} {column}</th>)}</tr></thead>
          <tbody>{Array.from({ length: rows }, (_, row) => <tr key={row}><th scope="row">{t.shape.length === 3 ? `${Math.floor(row / t.shape[1])} / ${row % t.shape[1]}` : row}</th>{Array.from({ length: columns }, (_, column) => {
            const index = row * columns + column;
            return <td key={column}><output data-output={`tensor_${id}_${index}`}>{String(t.values[index])}</output></td>;
          })}</tr>)}</tbody></table></div>
      </div>;
    })}
  </details>;
}
