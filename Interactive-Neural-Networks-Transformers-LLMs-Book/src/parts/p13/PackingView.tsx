import { useState } from 'preact/hooks';
import type { StepRecord } from '../../platform/numerics';
import type { DefinedTextResult } from '../p09/model/text';

function SavedColumns({ result, ids, label }: { result: DefinedTextResult; ids: string[]; label: string }) {
  const columns = ids.map(id => result.tensors.find(record => record.id === id)!);
  return <div>
    <div class="table-scroll" tabIndex={0} role="region" aria-label={label}>
      <table><caption>{label}</caption><thead><tr><th scope="col">Zero-based storage row</th>{columns.map(column => <th scope="col" key={column.id}>{column.id}</th>)}</tr></thead>
        <tbody>{columns[0].values.map((_, i) => <tr key={i}><th scope="row">{i}</th>{columns.map(column => <td key={column.id}>{String(column.values[i])}</td>)}</tr>)}</tbody>
      </table>
    </div>
    <details><summary>{label}: saved tensor metadata</summary><dl>{columns.map(column => <div key={column.id}><dt>{column.id}</dt><dd>Shape {JSON.stringify(column.shape)}; axes {column.axes.join(', ')}; dtype {column.dtype}; precision {column.precision}. {column.provenance}</dd></div>)}</dl></details>
  </div>;
}
function SavedOperation({ step, selectedStep }: { step: StepRecord; selectedStep?: StepRecord }) {
  return <article data-packing-step={step.id} aria-current={selectedStep?.id === step.id ? 'step' : undefined}>
    <h4>{step.id}: {step.label}</h4><p class="equation">{step.equation}</p><p>{step.explanation}</p>
    <div class="operation-flow">{(['inputs', 'outputs'] as const).map(side => <div key={side}><h5>Saved {side}</h5><dl>{Object.entries(step[side]).map(([key, value]) => <div key={key}><dt>{key}</dt><dd>{String(value)}</dd></div>)}</dl></div>)}</div>
  </article>;
}
export default function PackingView({ result, selectedStep }: { result: DefinedTextResult; selectedStep?: StepRecord }) {
  const [query, setQuery] = useState(3), [keyChoice, setKey] = useState(0), [prediction, setPrediction] = useState(2);
  const o = result.outputs, S = o.blockSize, key = Math.min(keyChoice, S - 1);
  const tensor = (id: string) => result.tensors.find(record => record.id === id)!;
  const values = (id: string) => tensor(id).values;
  const row = result.steps.find(step => step.id === `allowed_${query}`)!;
  const pair = result.steps.find(step => step.id === `alignment_${prediction}`)!;
  const allowed = tensor('Allowed');
  const localKeys = Array.from({ length: S }, (_, i) => i);
  return <section class="packing-view" aria-label="IV-51 saved packing, permissions and target alignment">
    <style>{`.packing-view{min-width:0}.packing-view .table-scroll{max-width:100%}.packing-view th,.packing-view td{vertical-align:top;overflow-wrap:anywhere}.packing-view select{max-width:100%}.packing-view code,.packing-view dd{overflow-wrap:anywhere}.packing-view dd{margin-left:0}.packing-view article{border-top:1px solid var(--line);padding-block:.75rem}.packing-view [aria-current=step]{border-left:3px solid currentColor;padding-left:.6rem}`}</style>
    <h3>Two documents, six physical slots</h3>
    <p>{result.texts.tokenizerPolicy}</p>
    {(['docA', 'docB'] as const).map(doc => <div key={doc} data-packing-document={doc}>
      <h4>{doc}: exact text <code>{JSON.stringify(result.texts[doc])}</code></h4>
      <p>Actual source bytes <code>{JSON.stringify(values(`${doc}_SourceBytes`))}</code>; content IDs <code>{JSON.stringify(values(`${doc}_ContentIDs`))}</code>; explicit-EOS sequence <code>{JSON.stringify(values(`${doc}_SequenceIDs`))}</code>. Strict content reconstruction <code>{JSON.stringify(result.texts[`${doc}_decoded`])}</code>.</p>
      <details><summary>{doc}: actual tokenizer rules and expansions</summary><p>Fixed corpus {JSON.stringify(result.texts[`${doc}_corpus`])}; rules {JSON.stringify(result.texts[`${doc}_ruleLabels`])}; rule expansions {JSON.stringify(result.texts[`${doc}_ruleExpansions`])}; content labels {JSON.stringify(result.texts[`${doc}_targetLabels`])}; content expansions {JSON.stringify(result.texts[`${doc}_targetExpansions`])}. {result.texts[`${doc}_trainingStop`]}</p></details>
    </div>)}
    <p>{result.texts.separatorPolicy} Active prediction classes <code data-packing-active-ids>{JSON.stringify(values('ActiveIDs'))}</code>.</p>
    <p data-packing-context-policy>{result.texts.contextPolicy}</p>
    <p>Slot shape [Chunk, Slot]=[{o.chunks}, {S}]. Read the six rows in storage order. Document IDs are 0 for docA and 1 for docB; -1 is a PAD sentinel. Global slots keep counting across chunks. Document positions restart for each document; chunk positions restart for each chunk. The saved positionID records the selected policy.</p>
    <SavedColumns result={result} label="Six saved slots, flattened from Chunk × Slot" ids={['SlotIDs', 'SlotGlobalIndices', 'SlotDocIDs', 'SlotDocPositions', 'SlotChunkIDs', 'SlotChunkPositions', 'SlotPositionIDs', 'SlotValid']} />

    <h3>Permission is a saved boolean for each query and key</h3>
    <p>A query is the slot asking for context; a key is a slot it may read. Shape [Chunk, Query, Key]={JSON.stringify(allowed.shape)}. Each row names its chunk and global query; columns name local keys in that same chunk. The word true means allowed; false means forbidden. There are no cross-chunk columns.</p>
    <div class="table-scroll" tabIndex={0} role="region" aria-label="All saved causal and document permissions">
      <table data-packing-allowed><caption>All Allowed tensor cells, with global query rows and local key columns</caption><thead><tr><th scope="col">Chunk / global query / local query</th>{localKeys.map(k => <th scope="col" key={k}>Local key {k}</th>)}</tr></thead>
        <tbody>{values('SlotGlobalIndices').map((q, i) => <tr key={i}><th scope="row">Chunk {String(values('SlotChunkIDs')[i])} / query {String(q)} / local {String(values('SlotChunkPositions')[i])}</th>{localKeys.map(k => <td key={k}>{String(allowed.values[i * S + k])}</td>)}</tr>)}</tbody>
      </table>
    </div>
    <p>{result.texts.paddingPolicy}</p>
    <div class="lab-controls">
      <label for="IV-51-query">Saved global query (inspection only)<select id="IV-51-query" value={query} onChange={event => setQuery(Number(event.currentTarget.value))}>{values('SlotGlobalIndices').map((q, i) => <option key={i} value={i}>Query {String(q)}: ID {String(values('SlotIDs')[i])}</option>)}</select></label>
      <label for="IV-51-key">Saved local key in this query's chunk<select id="IV-51-key" value={key} onChange={event => setKey(Number(event.currentTarget.value))}>{localKeys.map(k => <option key={k} value={k}>Local key {k}: global {row.inputs[`key${k}GlobalIndex`]}</option>)}</select></label>
    </div>
    <p role="status" aria-live="polite" aria-atomic="true" data-packing-cell>Saved query {query}, chunk {row.inputs.chunkID}, local key {key}, global key {row.inputs[`key${key}GlobalIndex`]}: allowed={String(allowed.values[query * S + key])}. Query valid={row.inputs.queryValid}; key valid={row.inputs[`key${key}Valid`]}; causal={row.outputs[`key${key}Causal`]}; same document={row.outputs[`key${key}SameDoc`]}; isolation gate={row.outputs[`key${key}IsolationGate`]}.</p>
    <details><summary>All saved operands and gate results for this query</summary><SavedOperation step={row} selectedStep={selectedStep} /></details>

    <h3>Five physical input → target pairs</h3>
    <p>{result.texts.targetPolicy} The input is global slot i; the target is the following slot i+1. These five rows remain visible even when excluded. A requested mask is your numeric 0/1 switch; the structural mask records validity and boundaries; the effective mask says whether this row would contribute to a later objective.</p>
    <SavedColumns result={result} label="All five saved input and target identities and positions" ids={['InputIDs', 'TargetIDs', 'InputDocIDs', 'TargetDocIDs', 'InputDocPositions', 'TargetDocPositions', 'InputChunkIDs', 'TargetChunkIDs', 'InputChunkPositions', 'TargetChunkPositions', 'InputPositionIDs', 'TargetPositionIDs']} />
    <SavedColumns result={result} label="All five saved target gates and ascending counts" ids={['RequestedMask', 'InputValid', 'TargetValid', 'SameChunk', 'SameDoc', 'IsolationGate', 'StructuralMask', 'EffectiveMask', 'TargetRows', 'ValidTargetsRunning']} />
    <label for="IV-51-prediction">Saved prediction row (inspection only)<select id="IV-51-prediction" value={prediction} onChange={event => setPrediction(Number(event.currentTarget.value))}>{values('TargetIDs').map((id, i) => <option key={i} value={i}>Row {i}: input {String(values('InputIDs')[i])} → target {String(id)}</option>)}</select></label>
    <p role="status" aria-live="polite" aria-atomic="true" data-packing-pair>Saved row {prediction}: structuralMask={pair.outputs.structuralMask}, requestedMask={pair.inputs.requestedMask}, effectiveMask={pair.outputs.effectiveMask}, target compact row={pair.outputs.targetRow}. Outside-chunk target IDs stay visible. A PAD target has row -1 metadata, which is never gathered.</p>
    <details><summary>All saved operands and products for this prediction row</summary><SavedOperation step={pair} selectedStep={selectedStep} /></details>
    <p>Inspection selectors only read this saved record. They leave inputs, trace selection and graded answers unchanged.</p>
    {selectedStep && <p data-packing-selected-step={selectedStep.id}>Selected trace operation: {selectedStep.id}. The same saved operation is marked current wherever shown here.</p>}
    <p data-packing-objective-policy>{result.texts.objectivePolicy}</p>
    <details><summary>Both complete tokenizer traces and explicit separator append steps</summary>{result.steps.filter(step => step.id.startsWith('docA_') || step.id.startsWith('docB_')).map(step => <SavedOperation key={step.id} step={step} selectedStep={selectedStep} />)}</details>
    <details><summary>Saved packing setup and final reductions</summary>{result.steps.filter(step => ['setup', 'counts', 'finish'].includes(step.id)).map(step => <SavedOperation key={step.id} step={step} selectedStep={selectedStep} />)}</details>
    <p>{result.texts.provenance} Every integer, boolean, axis, precision and provenance string is retained in the complete inspector below. Boolean tables use true/false; trace gate operands use numeric 0/1.</p>
  </section>;
}
