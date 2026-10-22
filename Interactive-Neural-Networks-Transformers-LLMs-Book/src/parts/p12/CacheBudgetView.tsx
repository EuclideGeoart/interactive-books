import { useState } from 'preact/hooks';
import type { StepRecord } from '../../platform/numerics';
import type { DefinedTextResult } from '../p09/model/text';
import { CachePathView, CacheRows, SavedOperations, SavedTable, tokenLabel } from './CacheGrowthView';

export default function CacheBudgetView({ result, selectedStep }: { result: DefinedTextResult; selectedStep?: StepRecord }) {
  const [pathChoice, setPath] = useState('probe'), [queryChoice, setQuery] = useState(2), [keyChoice, setKey] = useState(0), [classChoice, setClass] = useState(0);
  const o = result.outputs, texts = result.texts, accepted = o.reuseAccepted === 1;
  const prefix = accepted && pathChoice === 'probe' ? 'probe' : 'prefill', cached = prefix === 'probe';
  const values = (id: string) => result.tensors.find(record => record.id === id)!.values as number[];
  const ids = values(`${prefix}_${cached ? 'AfterIDs' : 'InputIDs'}`), classes = values(`${prefix}_ClassIDs`);
  const query = cached ? 0 : Math.min(queryChoice, ids.length - 1), absolute = cached ? 2 : query;
  const keyIndex = Math.min(keyChoice, ids.length - 1), classIndex = Math.min(classChoice, classes.length - 1);
  return <section class="cache-budget-view" aria-label="IV-50 logical budget and actual invalidation probe" data-cache-budget>
    <style>{`.cache-budget-view{min-width:0}.cache-budget-view code,.cache-budget-view th,.cache-budget-view td{overflow-wrap:anywhere}.cache-budget-view td{vertical-align:top}.cache-budget-view select{max-width:100%}.cache-budget-view .table-scroll{max-width:100%}`}</style>
    <section aria-labelledby="IV-50-planner-heading" data-budget-planner>
      <h3 id="IV-50-planner-heading">Analytical budget: count a payload without allocating it</h3>
      <p>{texts.plannerScope} {texts.storagePolicy}</p>
      <p><strong>Separate from the real probe:</strong> {texts.probeScope}</p>
      <p>Here T={o.T} is the old context and Tk={o.Tk} is the next analytical length. Each batch entry contributes one independent sequence; L counts layers; each layer has Hkv heads. Each saved key has Dk features and each value has Dv features. Storage bits describe each element, with8 bits per byte.</p>
      <p class="equation" aria-label="Logical cache payload equation">K elements = B × L × Hkv × T × Dk; V elements = B × L × Hkv × T × Dv; bytes = (K elements + V elements) × bits ÷ 8.</p>
      {[
        ['PlannerPayload', 'payloadMetricNames', 'Logical old K+V payload'],
        ['PlannerToken', 'tokenMetricNames', 'Logical one-token increase'],
        ['PlannerWork', 'workMetricNames', 'Analytical next-query work'],
      ].map(([id, namesKey, label]) => {
        const record = result.tensors.find(item => item.id === id)!, names = texts[namesKey] as string[];
        return <section key={id} data-budget-vector={id}><h4>{label}</h4>
          <p>{JSON.stringify(record.shape)} · {record.axes.join(',')} · {record.dtype} · display precision {record.precision}. {record.provenance}</p>
          <SavedTable label={label} headers={['Saved metric', 'Exact stored count']}>
            {names.map((name, i) => <tr key={name} data-budget-metric={name}><th scope="row">{name}</th><td>{String(record.values[i])}</td></tr>)}
          </SavedTable>
        </section>;
      })}
      <p>{texts.workPolicy}</p>
      <p>At T=0 the old payload is zero, yet all three count vectors stay nonempty. At the maximum old T=8192, next Tk=8193 is an analytical count; it never becomes a neural tensor dimension.</p>
      <details><summary>Every saved budget multiplication, addition and division</summary><SavedOperations label="IV-50 analytical budget arithmetic" steps={result.steps.filter(step => step.id.startsWith('planner_'))} selectedStep={selectedStep} /></details>
    </section>
    <section aria-labelledby="IV-50-probe-heading" data-budget-probe>
      <h3 id="IV-50-probe-heading">Actual fixed probe: reuse, or reject before a new neural row</h3>
      <p><strong>Independent of all seven analytical controls:</strong> {texts.probeScope}</p>
      <p>Prefill observes {tokenLabel(97)}, then {tokenLabel(98)}. Its real last-row prediction is {tokenLabel(o.prefillNextID)} with stored probability={String(o.prefillNextProbability)}. The new supplied ID is {tokenLabel(o.newID)}; a prediction never replaces that observed input.</p>
      <p role="status" aria-live="polite" aria-atomic="true" data-budget-outcome={texts.attemptStatus as string}>
        Request {texts.attemptStatus}. Edit field={texts.editField}; delta used={o.deltaUsed}; actual represented target={String(o.targetValue)}; model changed={o.modelChanged}.
        {accepted ? ' The actual append succeeded and its complete neural evidence is saved.' : <> Exact fault <strong data-budget-fault-code>{texts.failureCode}</strong>: <span data-budget-fault-reason>{texts.failureReason}</span> No new neural row, Q, logits, probability or winner exists for this rejected request.</>}
      </p>
      <SavedTable label="IV-50 actual probe call work" headers={['Actual saved call', 'Query rows', 'Raw score cells']}>
        <tr><th scope="row">One actual full prefill</th><td>{o.prefillQueryRows}</td><td>{o.prefillScoreCells}</td></tr>
        <tr><th scope="row">Guarded append{accepted ? '' : ' — neural call rejected before work'}</th><td>{o.appendQueryRows}</td><td>{o.appendScoreCells}</td></tr>
        <tr><th scope="row">Actual harness total</th><td>{o.actualHarnessRows}</td><td>{o.actualHarnessScoreCells}</td></tr>
      </SavedTable>
      <p>Append neural frames={o.appendFrames}; current successful cache entries={o.cacheEntries}. These actual calls have no full-append comparison, tokenizer, benchmark or measured latency. Rejected requests keep the original two-entry prefill cache.</p>
      <CacheRows result={result} stem="prefill_Cache" label="Immutable coherent baseline captured from real prefill" />
      <CacheRows result={result} stem="attempt_" label="Detached attempted cache metadata and supplied payload" />
      <p>The attempt table is evidence of the supplied request. For edit3 its shifted positions are deliberately invalid; the table does not certify this attempt as a coherent origin0 cache. Requested prefix IDs=<code data-budget-expected-ids>{JSON.stringify(values('ProbeExpectedIDs'))}</code>, checked separately from the attempted cache IDs.</p>
      <details><summary>All26 baseline and actual requested parameters, including inactive entries</summary>
        <SavedTable label="IV-50 actual parameter identity inputs" headers={['Parameter', 'Baseline', 'Actual target']}>
          {(texts.parameterNames as string[]).map((name, i) => <tr key={name} data-budget-parameter={name}><th scope="row">{name}</th><td>{String(values('ProbeBaselineParameters')[i])}</td><td>{String(values('ProbeTargetParameters')[i])}</td></tr>)}
        </SavedTable>
      </details>
      <SavedOperations label="IV-50 actual request edit and guarded outcome" steps={result.steps.filter(step => step.id === 'probe_edit' || step.id === 'probe_outcome')} selectedStep={selectedStep} />
      <p>{texts.modelIdentityPolicy}</p><p>{texts.positionPolicy}</p>
      <details><summary>Why a tiny nonzero edit can leave the model unchanged</summary>
        <p>Binary64 stores a finite set of representable numbers. At the power of two1 the gap just below is half the gap just above. At a midpoint, ties-to-even chooses1 on either side. Thus +2^-53 rounds back to1, while -2^-53 reaches the next smaller value. A nonzero input edit can therefore preserve the actual stored parameter.</p>
        <p>{texts.roundingPolicy}</p>
        <p>Try model edit1,4 or5 with delta=1.1102230246251565e-16 (+2^-53), then -1.1102230246251565e-16 (-2^-53). Inspect the saved target and actual guard outcome. The positive edit leaves1 unchanged; the negative edit changes it. Nothing is accepted by a tolerance.</p>
      </details>
      {accepted && <>
        <CacheRows result={result} stem="probe_Before" label="Actual accepted append before snapshot" />
        <CacheRows result={result} stem="probe_After" label="Actual accepted append after snapshot" />
        <p data-budget-append-prediction>Actual append winner={tokenLabel(o.appendNextID)}, stored probability={String(o.appendNextProbability)}; actual retained-copy flag={o.retainedExact}. Every per-coordinate copy flag is saved in the append operation.</p>
        <details><summary>Actual accepted append coordinate copies</summary><SavedOperations label="IV-50 actual accepted retained copies" steps={result.steps.filter(step => step.id === 'probe_append')} selectedStep={selectedStep} /></details>
      </>}
      <div class="lab-controls">
        <label for="IV-50-path">Saved neural path (inspection only)<select id="IV-50-path" value={prefix} onChange={event => { setPath(event.currentTarget.value); setQuery(2); }}><option value="prefill">Actual full prefill</option>{accepted && <option value="probe">Accepted append — one new query</option>}</select></label>
        <label for="IV-50-query">Saved query<select id="IV-50-query" value={absolute} onChange={event => setQuery(Number(event.currentTarget.value))}>{(cached ? [2] : ids.map((_, i) => i)).map(i => <option key={i} value={i}>Absolute {i}{cached ? ' / local0' : ''}</option>)}</select></label>
        <label for="IV-50-key">Attention key<select id="IV-50-key" value={keyIndex} onChange={event => setKey(Number(event.currentTarget.value))}>{ids.map((id, i) => <option key={i} value={i}>{i}: {tokenLabel(id)}</option>)}</select></label>
        <label for="IV-50-class">Active compact class<select id="IV-50-class" value={classIndex} onChange={event => setClass(Number(event.currentTarget.value))}>{classes.map((id, i) => <option key={id} value={i}>{i}: {tokenLabel(id)}</option>)}</select></label>
      </div>
      <p role="status" aria-live="polite" aria-atomic="true">Inspecting saved {prefix}, absolute query {absolute}, key {keyIndex}, compact class {classIndex}. Inspection does not recompute a model, move the trace cursor or clear graded answers.</p>
      {selectedStep && <p data-cache-selected-step={selectedStep.id}>Selected trace operation: {selectedStep.id}. Matching saved operation rows are marked current.</p>}
      <CachePathView result={result} prefix={prefix} cached={cached} query={query} keyIndex={keyIndex} classIndex={classIndex} selectedStep={selectedStep} />
      <details><summary>Actual setup, prefill capture and harness counting</summary><SavedOperations label="IV-50 setup, capture and actual harness counts" steps={result.steps.filter(step => step.id === 'setup' || step.id === 'prefill_capture' || step.id === 'finish')} selectedStep={selectedStep} /></details>
      <details><summary>Cache trust, model identity and numerical limits</summary>
        <p>{texts.cacheTrust}</p><p>{texts.modelIdentityPolicy}</p><p>{texts.positionPolicy}</p>
        <p>The actual prefill and accepted append operands and per-coordinate retained-copy flags remain inspectable. Exact unchanged copies within one implementation are a narrower fact than independently witnessing numerical coherence. Cross-library witnesses remain conditional on their declared math-library error premise; exact-real identities do not promise universal bitwise agreement. This probe computes no cached/full comparison or difference tensors, elapsed time or trained-model quality.</p>
      </details>
    </section>
  </section>;
}
