import type { ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import type { StepRecord, TensorRecord } from '../../platform/numerics';
import type { Exercise, NumericControl } from '../../ui/LessonLab';
import TextLessonLab from '../p09/TextLessonLab';
import type { DefinedTextResult } from '../p09/model/text';
import { DEFAULT_IV64, deriveIV64 } from './model/iv64';
import { createToyTiming, type TimingState, type ToyTiming } from './model/toy-timing';

export const iv64Controls: NumericControl[] = [
  { key: 'B', label: 'Independent sequences (B)', min: 1, max: 4, step: 1 },
  { key: 'L', label: 'Distinct decoder layers (L)', min: 1, max: 4, step: 1 },
  { key: 'T', label: 'Prompt tokens per sequence (T)', min: 1, max: 16, step: 1 },
  { key: 'D', label: 'Appended forward passes (D; zero allowed)', min: 0, max: 8, step: 1 },
  { key: 'M', label: 'Model features (M; divisible by Hq)', min: 2, max: 16, step: 1 },
  { key: 'Hq', label: 'Query heads (Hq; divisible by Hkv)', min: 1, max: 4, step: 1 },
  { key: 'Hkv', label: 'Stored K/V groups (Hkv; no greater than Hq)', min: 1, max: 4, step: 1 },
  { key: 'F', label: 'Ordinary FFN hidden features (F)', min: 1, max: 32, step: 1 },
  { key: 'V', label: 'Vocabulary entries (V)', min: 2, max: 32, step: 1 },
  ...['weightBits', 'kvBits'].map(key => ({ key,
    label: key === 'weightBits' ? 'Hypothetical weight payload (weightBits)' : 'Hypothetical cached scalar payload (kvBits)',
    min: 8, max: 32, step: 1, choices: [8, 16, 32].map(value => ({ value, label: `${value} bits per scalar` })) })),
];
const show = (value: number | boolean) => Object.is(value, -0) ? '-0' : String(value);
const tensorAt = (result: DefinedTextResult, suffix: string) => result.tensors.find(record => record.id === `systems_${suffix}`)!;
const words = (result: DefinedTextResult, suffix: string) => tensorAt(result, suffix).values as number[];
const list = (result: DefinedTextResult, key: string) => result.texts[key] as string[];

export function exercisesIV64(result: DefinedTextResult): Exercise[] {
  const rawFields = list(result, 'rawFields'), raw = words(result, 'RawState');
  const savedRaw = Object.fromEntries(rawFields.map((field, index) => [field, raw[index]]));
  const summary = result.outputs;
  const answer = savedRaw.D === 0 ? 0 : savedRaw.Hkv < savedRaw.Hq ? 1 : 2;
  const current = rawFields.map(field => `${field}=${show(savedRaw[field])}`).join(', ');
  const evidence = `Saved analytical summary: ${list(result, 'analyticalFields').map(field => `${field}=${show(summary[field])}`).join('; ')}. Byte fields count bytes, cell fields count score cells, MAC fields count matrix product terms, and matrixFLOPs uses the declared two-per-MAC convention. ${result.texts.appendAbsence}`;
  const corrections = [
    'D is zero: no appended forward pass occurred. The saved final cache equals prefill, the append aggregates are computed zero, and AppendRows is absent. Head sharing may still exist, but it does not create an unperformed pass.',
    'D is positive and Hkv is smaller than Hq: performed appended passes retain shared K/V groups. The cache uses Hkv while every Hq query path still contributes scores; sharing is not a claim that query heads vanished.',
    'D is positive and Hkv equals Hq: performed appended passes use one stored K/V group per query head. This includes the one-head endpoint. The saved values do not establish elapsed time or a quality comparison.',
  ];
  return [
    { id: 'iv64-counts-versus-time', prompt: 'What evidence does the pure planner establish before any explicit local timing action?',
      options: ['Declared logical byte counts and matrix-operation counts, plus separate deterministic toy correctness', 'Measured transformer latency, because a MAC can be converted directly to milliseconds', 'Production model quality, because the tiny MLP checksum is correct'], answer: 0,
      explanation: 'Option 1 is correct. A byte ledger and a MAC subtotal describe disclosed assumptions. A saved toy checksum checks that toy computation. Neither samples a clock. The separate panel starts NOT_MEASURED with no numeric duration/rate/checksum placeholders; a synthetic clock remains harness evidence even if its numbers look plausible.' },
    { id: 'iv64-dense-allowed-shape', prompt: 'Fixed default B1,L2,T3,D2,M4,Hq2,Hkv1,F8,V8,bits16/16: what are dense computed / causal-allowed prefill cells across layers, and the score shape for ONE layer?',
      options: ['24 / 36 cells; [1,1,3,3], because Hkv counts score paths', '36 / 24 cells; [1,2,3,3] with axes [B,Hq,query,key]', '24 / 24 cells; [2,1,2,3,3], because masking skips the forbidden products'], answer: 1,
      explanation: 'Option 2 is correct. Dense cells=1*2*2*3*3=36; allowed cells=1*2*2*(1+2+3)=24. Each layer has [B,Hq,T,T]=[1,2,3,3]; L contributes to totals, not a fifth live tensor axis. The declared dense algorithm computes future scores and zero-masked weighted-value products. Hkv controls K/V storage, while Hq controls score paths.' },
    { id: 'iv64-batch-shared-weights', prompt: 'Fixed default worksheet: change only B from 1 to 2. What happens to weight payload, final KV payload and total matrix MACs?',
      options: ['Weights 1024 bytes; final KV 160 bytes; total 3136 MACs', 'Weights 512 bytes; final KV 80 bytes; total 1568 MACs', 'Weights 512 bytes; final KV 160 bytes; total 3136 MACs'], answer: 2,
      explanation: 'Option 3 is correct. Both sequences use the same 256 parameters, so weight payload remains 512 bytes. Separate histories double final KV from80 to160 bytes, and two sequences double matrix work from1568 to3136 MACs. Scratch also doubles. This count change establishes neither doubled elapsed time nor a throughput improvement; scheduling and actual execution remain outside the worksheet.' },
    { id: 'iv64-g3-d2-selection', prompt: 'Fixed default architecture and T=3: request G=3 output selections, no EOS, and stop immediately after the third selection. Which appended-pass policy matches?',
      options: ['D=2, final history5, KV80 bytes, total1568 MACs', 'D=3, final history6, KV96 bytes, total1920 MACs', 'D=0, because selecting output tokens means no token ever needs a later forward pass'], answer: 0,
      explanation: 'Option 1 is correct. Prefill selects output1; forwarding output1 selects output2; forwarding output2 selects output3, then selection stops. Only two appended passes occurred. D3 would additionally forward output3, adding352 MACs and16 cache bytes to produce logits beyond the request. D0 supports the first selection only under this policy. Selection count and cache materialization count are different units.' },
    { id: 'iv64-current-whole-planner', prompt: `Current WHOLE saved planner: ${current}. ${evidence} Which branch describes this actual record? Trace selection does not change this question.`,
      options: ['No appended forward pass: final cache copies prefill and append work is a real zero aggregate; no AppendRows', 'Performed appended passes with shared K/V: Hkv < Hq, with every query-head score path retained', 'Performed appended passes with one K/V group per query head: Hkv = Hq, with every query-head score path retained'], answer,
      explanation: `${corrections[answer]} ${evidence} These are the complete current saved numbers, including the absence policy, not default constants or selected-frame outputs. Weight/cache bit assumptions do not quantize the real binary64 toy. None of these branches measures latency or proves a speedup.` },
  ];
}

function SavedTable({ label, headers, children }: { label: string; headers: string[]; children: ComponentChildren }) {
  return <div class="table-scroll" tabIndex={0} role="region" aria-label={label}><table><caption>{label}</caption><thead><tr>{headers.map(header => <th scope="col" key={header}>{header}</th>)}</tr></thead><tbody>{children}</tbody></table></div>;
}
function SavedTensor({ record }: { record: TensorRecord }) {
  return <article data-iv64-tensor={record.id} data-iv64-shape={JSON.stringify(record.shape)} data-iv64-axes={JSON.stringify(record.axes)} data-iv64-dtype={record.dtype} data-iv64-precision={record.precision}>
    <h4>{record.id}</h4><p>Shape [{record.shape.join(', ')}] · axes [{record.axes.join(', ')}] · {record.dtype} · declared display precision {record.precision}</p><p data-iv64-provenance>{record.provenance}</p>
    <SavedTable label={`${record.id}: every saved cell in row-major storage order`} headers={['Storage index (zero-based)', 'Saved value']}>
      {record.values.map((value, index) => <tr key={index}><th scope="row">{index}</th><td data-iv64-cell={`${record.id}:${index}`} data-storage-index={index}>{show(value)}</td></tr>)}
    </SavedTable>
  </article>;
}
function SavedLedger({ result, suffix, fields, rows, label }: { result: DefinedTextResult; suffix: string; fields: string; rows: string[]; label: string }) {
  const columns = list(result, fields), values = words(result, suffix);
  return <SavedTable label={label} headers={['Saved row', ...columns]}>
    {rows.map((row, index) => <tr key={row} data-iv64-ledger-row={`${suffix}:${index}`}><th scope="row">{row}</th>{columns.map((field, column) => <td key={field} data-iv64-ledger-cell={`${suffix}:${index}:${field}`}>{show(values[index * columns.length + column])}</td>)}</tr>)}
  </SavedTable>;
}
function SavedOperations({ steps, selectedStep }: { steps: StepRecord[]; selectedStep: StepRecord | undefined }) {
  return <>{steps.map(step => <article key={step.id} data-iv64-step={step.id} aria-current={selectedStep?.id === step.id ? 'step' : undefined}>
    <h4 data-iv64-step-label>{step.label}</h4><p><code>{step.id}</code>{selectedStep?.id === step.id ? ' — selected saved step' : ''}</p>
    <p class="equation" data-iv64-step-equation aria-label={`Equation: ${step.equation}`}>{step.equation}</p><p data-iv64-step-explanation>{step.explanation}</p>
    <div class="operation-flow">{(['inputs', 'outputs'] as const).map(side => <div key={side}><h5>Saved {side}</h5><dl>{Object.entries(step[side]).map(([key, value]) => <div key={key}><dt>{key}</dt><dd data-iv64-operand={`${step.id}:${side}:${key}`}>{show(value)}</dd></div>)}</dl></div>)}</div>
  </article>)}</>;
}

function SeparateTimingPanel({ state, controller, measure }: { state: Readonly<TimingState>; controller: ToyTiming; measure: (rows: 1 | 3) => Promise<void> }) {
  return <section class="iv64-timing" aria-label="Separate explicit local fixed-MLP timing" data-iv64-timing>
    <h3>Separate local timing of the fixed MLP</h3>
    <p>Measure one complete one-row or three-row MLP batch per work unit. These are independent sample rows, not generated tokens. Planner controls do not change this fixed binary64 workload. Opening the lesson and editing or seeking do not measure it.</p>
    <p role="status" aria-live="polite" aria-atomic="true" data-iv64-timing-status>{state.status}. Settings revision {state.revision}.{state.selectedRows !== undefined && <> Selected action: {state.selectedRows}-row batch.</>}{state.reason && <> {state.reason}</>}</p>
    <div class="iv64-timing-actions"><button type="button" data-iv64-measure="1" disabled={state.status === 'RUNNING'} onClick={() => measure(1)}>Measure one-row MLP</button><button type="button" data-iv64-measure="3" disabled={state.status === 'RUNNING'} onClick={() => measure(3)}>Measure three-row MLP</button><button type="button" data-iv64-cancel disabled={state.status !== 'RUNNING'} onClick={() => controller.cancel()}>Cancel measurement</button></div>
    <p>Each accepted action prepares buffers, runs two untimed warmup units, then three trials of128 units. The interval includes real MLP arithmetic, saved-buffer stores, loop/call work and checksum folding. It excludes setup, validation, rendering and yields. A synchronous128-unit trial finishes before cancellation is observed at the next yield. Equal clock endpoints mean insufficient resolution; no automatic retry or larger trial is used.</p>
    {state.reports.filter(report => report.revision === state.revision).map(report => <article key={report.rows} data-iv64-timing-report={report.rows}>
      <h4>{report.rows}-row MLP: {state.status === 'COMPLETE' && state.selectedRows === report.rows ? 'current completed action' : 'prior completed observation at this same settings revision'}</h4>
      <p data-iv64-timing-identity>Algorithm {report.algorithm}; complete batch rows {report.rows}; revision {report.revision}; provenance {report.provenance}. {report.provenance === 'SYNTHETIC_HARNESS' ? 'Synthetic harness evidence: these are not real local clock observations.' : 'Local browser clock path; descriptive provenance is not hardware attestation.'}</p>
      <SavedTable label={`${report.rows}-row MLP: all three admitted trials, six clock endpoints and checksums`} headers={['Trial (zero-based)', 'Begin (ms)', 'End (ms)', 'Duration (ms / 128 complete batches)', 'Actual trial checksum']}>
        {report.trials.map((trial, index) => <tr key={index} data-iv64-timing-trial={`${report.rows}:${index}`}><th scope="row">{index}</th>{(['beginMs', 'endMs', 'durationMs', 'checksum'] as const).map(field => <td key={field} data-iv64-timing-trial-field={`${report.rows}:${index}:${field}`}>{show(trial[field])}</td>)}</tr>)}
      </SavedTable>
      <SavedTable label={`${report.rows}-row MLP: admitted aggregate and exact work identity`} headers={['Report field / unit', 'Saved value']}>
        {(['medianMs', 'unitsPerSecond', 'rowEvaluationsPerSecond', 'amortizedMsPerUnit', 'unitsPerTrial', 'warmupUnits', 'trialCount', 'totalUnits', 'totalRowEvaluations'] as const).map(field => <tr key={field}><th scope="row">{field}</th><td data-iv64-timing-field={`${report.rows}:${field}`}>{show(report[field])}</td></tr>)}
      </SavedTable>
      <p>medianMs is the median duration for128 complete chosen batches. unitsPerSecond counts those batches/s; rowEvaluationsPerSecond counts independent rows/s. amortizedMsPerUnit is median/128 in ms/batch, not a directly observed request latency. totalUnits includes warmups. This local toy observation does not measure a transformer, tokens/s, a server, hardware peak, model quality or planner memory-boundness. No count-to-ms fit or speedup is inferred.</p>
    </article>)}
    <p>Every raw edit or Reset invalidates active work and drops both reports, including invalid drafts. Seeking, opening evidence and grading preserve the timing revision. Only complete observations at the current revision appear; earlier complete reports retained during another action are labeled prior. No numeric measurement placeholder exists before completion.</p>
  </section>;
}

function SystemsView({ result, selectedStep, timing, controller, measure }: { result: DefinedTextResult; selectedStep: StepRecord | undefined; timing: Readonly<TimingState>; controller: ToyTiming; measure: (rows: 1 | 3) => Promise<void> }) {
  const summary = result.outputs, rawFields = list(result, 'rawFields'), raw = words(result, 'RawState');
  const cacheStages = list(result, 'cacheStages'), appendStages = cacheStages.slice(2);
  return <section class="iv64-view" aria-label="IV-64 complete saved analytical and toy evidence" data-iv64-root>
    <p class="sr-only" role="status" aria-live="polite" aria-atomic="true" data-iv64-live>Whole saved planner: weights {summary.weightBytes} bytes; prefill/final cache {summary.prefillCacheBytes}/{summary.finalCacheBytes} bytes; dense/allowed cells {summary.prefillDenseCells}/{summary.prefillAllowedCells}; prefill/append/total MAC {summary.prefillMAC}/{summary.appendMAC}/{summary.totalMAC}. {result.texts.appendAbsence}
      {selectedStep && <> Selected saved step {selectedStep.id}. {selectedStep.label}. Equation: {selectedStep.equation}. {selectedStep.explanation} Inputs: {Object.entries(selectedStep.inputs).map(([key, value]) => `${key}=${show(value)}`).join('; ')}. Outputs: {Object.entries(selectedStep.outputs).map(([key, value]) => `${key}=${show(value)}`).join('; ')}.</>}
    </p>
    <h3>Current whole planner: counts before clocks</h3>
    <p>These values come from the complete saved root. The trace picker above highlights an actual saved operation; it does not replace the whole totals. Use Previous/Next or the keyboard-selectable step menu, then open the complete frame fallback to inspect every input and output in that selected operation.</p>
    <SavedTable label="Every saved analytical summary count; units follow each named field" headers={['Saved field', 'Saved integer']}>
      {list(result, 'analyticalFields').map(field => <tr key={field}><th scope="row">{field}</th><td data-iv64-summary={field}>{show(summary[field])}</td></tr>)}
    </SavedTable>
    <p>{result.texts.architecturePolicy}</p><p>{result.texts.axesPolicy}</p><p>{result.texts.countPolicy}</p>
    <h3>Saved parameter graph and represented weights</h3>
    <p>d is features per query head (M/Hq); J is the shared K/V projected width (Hkv*d); groupWidth is query heads per stored K/V group (Hq/Hkv). The saved dimensions frame retains these divisions and the assumed bytes per scalar.</p>
    <p>The six rows count Q,K,V,O,FF1,FF2 per layer; their saved partial column exposes the ordered sum. Shared embedding/readout is stored once. These scalar ledgers do not allocate the hypothetical matrices.</p>
    <SavedLedger result={result} suffix="ParameterLedger" fields="parameterFields" rows={list(result, 'parameterNames')} label="All six per-layer parameter products and ordered partial sums" />
    <SavedLedger result={result} suffix="WeightLedger" fields="weightFields" rows={['shared weights']} label="Tied embedding, distinct layers and hypothetical represented bytes" />
    <SavedTable label="Every query head and its saved contiguous K/V sharing group" headers={['Query head (zero-based)', 'Original K/V group']}>
      {words(result, 'HeadToGroup').map((group, index) => <tr key={index}><th scope="row">{index}</th><td data-iv64-head={index}>{show(group)}</td></tr>)}
    </SavedTable><p>{result.texts.representationPolicy}</p>
    <h3>Prefill, cache growth and every performed append</h3>
    <SavedLedger result={result} suffix="CacheLedger" fields="cacheFields" rows={cacheStages} label="Separate K and V: one-position growth, prefill and every actual planned append" />
    <SavedLedger result={result} suffix="CausalRows" fields="causalFields" rows={Array.from({ length: tensorAt(result, 'CausalRows').shape[0] }, (_, index) => `query ${index}`)} label="Every prefill query: allowed-key count and saved causal partial" />
    <SavedLedger result={result} suffix="PrefillCounts" fields="prefillFields" rows={['prefill']} label="Dense computed versus causal-allowed prefill; work, scratch and accounted bytes" />
    <p data-iv64-absence>{result.texts.appendAbsence}</p>
    {appendStages.length > 0 && <SavedLedger result={result} suffix="AppendRows" fields="appendFields" rows={appendStages} label="Every performed append pass, including its own K/V and both increasing-j aggregates" />}
    <SavedLedger result={result} suffix="AppendTotals" fields="appendTotalFields" rows={['append aggregate']} label="Two actual append folds plus closed-form score and MAC component totals" />
    <p>The actual increasing-j folds are score cells and total MACs. Base, score and message MAC components are saved for each row and as closed-form totals; they are not three additional loop-fold reductions. At D=0 the aggregate is computed zero; no append or last-append row is invented.</p><p>{result.texts.generationPolicy}</p>
    <h3>Declared scratch: each saved factor and sum</h3><p>{result.texts.scratchPolicy}</p>
    <SavedLedger result={result} suffix="ScratchLedger" fields="scratchFields" rows={cacheStages.slice(1)} label="One-layer scratch at prefill and every performed append, with weights-plus-cache and accounted sums" />
    <h3>Two actual, untimed MLP previews</h3><p>{result.texts.toyPolicy}</p><p>{result.texts.rolePolicy}</p>
    <p>In each affine table, the final axis is [{list(result, 'affineFields').join(', ')}]; checksum folds use [{list(result, 'foldFields').join(', ')}]. Each coordinate starts at literal +0 and executes both products/additions, including zero products. HiddenLinear precedes ReLU; Y then feeds the saved row-major checksum. The following tables copy every saved word without rounding or another computation. WorkCounts fields are [{list(result, 'workCountFields').join(', ')}].</p>
    {([1, 3] as const).map(rows => <details key={rows} data-iv64-preview={rows}><summary>Complete {rows}-row preview: X, W1, W2, every affine term, ReLU, Y and checksum</summary>
      <p>Algorithm {result.texts.toyAlgorithm}; evidence {result.texts.toyEvidence}; saved checksum {show(summary[rows === 1 ? 'oneRowChecksum' : 'threeRowChecksum'])}. This is correctness evidence from one untimed run, not a timing observation.</p>
      <p>Open “Complete tensor fallback” below for these exact storage IDs: {result.tensors.filter(record => record.id.startsWith(`systems_toy${rows}_`)).map(record => record.id).join(', ')}. Each appears once there with all seven fields and every cell. The complete frame fallback also contains every ordered product/addition, both ReLU decisions per row and each checksum fold.</p>
      {result.tensors.filter(record => record.id.startsWith(`systems_toy${rows}_`)).map(record => <SavedTable key={record.id} label={`${record.id}: complete preview words; shape [${record.shape.join(', ')}], axes [${record.axes.join(', ')}]`} headers={['Storage index (zero-based)', 'Saved word or count']}>
        {record.values.map((value, index) => <tr key={index}><th scope="row">{index}</th><td data-iv64-preview-cell={`${record.id}:${index}`}>{show(value)}</td></tr>)}
      </SavedTable>)}
    </details>)}
    <p>Pure-record timingStatus={result.texts.timingStatus} describes this clock-free numerical record even after a separate action below; local reports never enter its tensors, frames or canonical witness.</p><p>{result.texts.timingPolicy}</p>
    <SeparateTimingPanel state={timing} controller={controller} measure={measure} />
    <details data-iv64-raw><summary>All eleven current saved controls in capture order</summary>
      <SavedTable label="Complete saved raw11; every control including inactive D0 fields" headers={['Field', 'Saved value']}>
        {rawFields.map((field, index) => <tr key={field}><th scope="row">{field}</th><td data-iv64-raw-field={field}>{show(raw[index])}</td></tr>)}
      </SavedTable>
    </details>
    <details data-iv64-storage><summary>Complete tensor fallback: all seven fields and every cell ({result.tensors.length} tensors)</summary>
      <p>All tensors are included once here. Shape and axes locate flattened storage. VALUE counts and indices remain distinct from WORD toy operands/results, including -0. Declared display precision does not alter the shown saved values. No table is truncated and no hypothetical-size neural array is allocated.</p>
      {result.tensors.map(record => <SavedTensor key={record.id} record={record} />)}
    </details>
    <details data-iv64-operations><summary>Complete frame fallback: every field of every saved operation ({result.steps.length} frames)</summary>
      <p>Each frame retains id, label, equation, explanation, complete inputs and complete outputs. All frames remain visible in this disclosure; the selected frame is marked in text and with aria-current. Read operands in their saved insertion order; these values are never recomputed here.</p><SavedOperations steps={result.steps} selectedStep={selectedStep} />
    </details>
    <p>Open the house “Inspect all stored values, text metadata and tensor storage” disclosure after this view for every root output/alias and all29 text fields, including the full policy and column-name arrays. Nothing is limited to the four headline outputs.</p><p>{result.texts.validationPolicy}</p>
  </section>;
}

export default function IV64Lab() {
  const mounted = useRef(true);
  const [timing, setTiming] = useState<Readonly<TimingState>>();
  const [controller] = useState(() => createToyTiming(state => { if (mounted.current) setTiming(state); }));
  useEffect(() => () => { mounted.current = false; controller.dispose(); }, [controller]);
  async function measure(rows: 1 | 3): Promise<void> {
    try { await controller.start(rows); }
    catch (error) {
      if (mounted.current) setTiming(controller.getState());
      throw error;
    }
  }
  return <TextLessonLab id="IV-64" title="Count a disclosed decoder, inspect a real tiny MLP" initial={{ ...DEFAULT_IV64 }} controls={iv64Controls} derive={deriveIV64} exercises={exercisesIV64} textControls={[]} onRevision={() => controller.invalidate()}
    intro={<><p>A prompt is processed first; each later appended pass processes one more token per sequence. Change eleven whole-number settings to inspect shared weights, retained K/V, dense versus allowed score pairs and every counted matrix term. Bytes and MACs describe this hypothetical model; they do not supply milliseconds.</p><p>Nine fields accept integers in their labeled ranges; weight/cache menus select 8, 16 or 32 bits. M must be divisible by Hq, Hq must be divisible by Hkv, and Hkv must be no greater than Hq. Invalid drafts withhold the evidence, timing buttons and grading; correct them or Reset. The real one/three-row MLP previews always stay binary64 and use hand-set weights.</p><p>Edits and Reset clear answers and invalidate timing even if the draft is invalid. Trace selection clears answers but preserves measurement revision; disclosure and grading preserve both. All saved evidence remains available through named, keyboard-focusable scrolling tables. Timing starts only from an explicit Measure button below, never from mount, edits, derive or seek.</p></>}
    projection={(result, selectedStep) => <SystemsView result={result} selectedStep={selectedStep} timing={timing ?? controller.getState()} controller={controller} measure={measure} />}>
    <style>{`.lesson-lab[data-lesson="IV-64"]{min-width:0}.lesson-lab[data-lesson="IV-64"] .lab-controls label{min-width:0}.lesson-lab[data-lesson="IV-64"] .lab-controls input,.lesson-lab[data-lesson="IV-64"] select{width:100%;min-width:0;min-height:44px}.lesson-lab[data-lesson="IV-64"] button,.lesson-lab[data-lesson="IV-64"] summary,.lesson-lab[data-lesson="IV-64"] .answer-option{min-height:44px}.lesson-lab[data-lesson="IV-64"] .equation{white-space:pre-wrap;overflow-wrap:anywhere}.lesson-lab[data-lesson="IV-64"] .text-metadata div{min-width:0}.lesson-lab[data-lesson="IV-64"] .table-scroll:focus-visible{outline:3px solid var(--focus);outline-offset:3px}.iv64-view{min-width:0}.iv64-view h3{margin-top:2rem}.iv64-view article{border-top:1px solid var(--line);padding-block:.75rem}.iv64-view caption{text-align:left;padding:.6rem;font-weight:650;color:var(--teal)}.iv64-view th,.iv64-view td{vertical-align:top}.iv64-view th,.iv64-view p,.iv64-view h4,.iv64-view dd,.iv64-view summary{overflow-wrap:anywhere}.iv64-view .operation-flow{grid-template-columns:repeat(2,minmax(0,1fr));align-items:start}.iv64-view .operation-flow dl>div{flex-wrap:wrap}.iv64-view [aria-current=step]{border-left:3px solid var(--teal);padding-left:.65rem}.iv64-view .iv64-timing-actions{display:flex;flex-wrap:wrap;gap:.7rem}.iv64-view .iv64-timing{border-top:2px solid var(--line);margin-top:2rem}@media(max-width:540px){.iv64-view .operation-flow{grid-template-columns:1fr}.lesson-lab[data-lesson="IV-64"] .lab-controls{grid-template-columns:1fr}.iv64-view .iv64-timing-actions button{width:100%}}@media(prefers-reduced-motion:reduce){.lesson-lab[data-lesson="IV-64"] *{animation:none;transition:none;scroll-behavior:auto}}`}</style>
    <p>Five corrective questions follow the saved evidence. The first checks evidence vocabulary, the next three name fixed worksheets, and the fifth uses the current whole planner. Runtime, timing, browser and accessibility checks remain UNRUN.</p>
  </TextLessonLab>;
}
