import { useState } from 'preact/hooks';
import type { StepRecord } from '../../platform/numerics';
import type { DefinedTextResult } from '../p09/model/text';
import { CacheComparisons, CachePathView, CachePolicy, CacheRows, SavedOperations, SavedTable, tokenLabel } from './CacheGrowthView';

export default function CacheCompareView({ result, selectedStep }: { result: DefinedTextResult; selectedStep?: StepRecord }) {
  const [pathChoice, setPath] = useState('cached'), [queryChoice, setQuery] = useState(result.outputs.absoluteAppendPosition), [keyChoice, setKey] = useState(0), [classChoice, setClass] = useState(0);
  const o = result.outputs, executed = o.comparisonAvailable === 1;
  const prefix = executed ? pathChoice : 'prefill', cached = prefix === 'cached';
  const values = (id: string) => result.tensors.find(record => record.id === id)!.values as number[];
  const promptIDs = values('PromptIDs'), resultIDs = values('ResultIDs'), ids = values(`${prefix}_${cached ? 'AfterIDs' : 'InputIDs'}`);
  const classIDs = values(`${prefix}_ClassIDs`), query = cached ? 0 : Math.min(queryChoice, ids.length - 1);
  const j = Math.min(keyChoice, ids.length - 1), c = Math.min(classChoice, classIDs.length - 1), absolute = cached ? o.absoluteAppendPosition : query;
  return <section class="cache-view" aria-label="IV-49 real cached and full paths">
    <style>{`.cache-view{min-width:0}.cache-view code,.cache-view th,.cache-view td{overflow-wrap:anywhere}.cache-view td{vertical-align:top}.cache-view select{max-width:100%}.cache-view .table-scroll{max-width:100%}`}</style>
    <h3>One actual prefill, then a controlled observed append</h3>
    <p>Exact input <code>{JSON.stringify(result.texts.input)}</code> encoded once as <code data-cache-prompt-ids>{JSON.stringify(promptIDs)}</code>. Supplied observed ID={tokenLabel(o.nextID)}. Logical result <code data-cache-result-ids>{JSON.stringify(resultIDs)}</code>; strict reconstruction <code data-cache-decoded>{JSON.stringify(result.texts.decoded)}</code>, bytes <code>{JSON.stringify(values('ResultBytes'))}</code>.</p>
    <p>{result.texts.nextIDSource} Prefill predicts {tokenLabel(o.prefillNextID)}, stored probability={String(o.prefillNextProbability)}. That prediction is never substituted for your supplied ID.</p>
    <SavedTable label="IV-49 actual neural work" headers={['Actual saved call', 'Neural query rows', 'Raw score cells']}>
      <tr><th scope="row">Shared full prefill</th><td>{o.prefillQueryRows}</td><td>{o.prefillScoreCells}</td></tr>
      <tr><th scope="row">Cached append{executed ? '' : ' — absent on EOS'}</th><td>{o.cachedNewQueryRows}</td><td>{o.cachedScoreCells}</td></tr>
      <tr><th scope="row">Independent full append{executed ? '' : ' — absent on EOS'}</th><td>{o.fullNewQueryRows}</td><td>{o.fullScoreCells}</td></tr>
      <tr><th scope="row">Actual harness total</th><td>{o.actualHarnessRows}</td><td>{o.actualHarnessScoreCells}</td></tr>
    </SavedTable>
    <p>Cold logical path rows={o.coldCachedRows} cached / {o.coldFullRows} full. They share prefill and cannot be added as actual harness work. The toy counts query rows and raw score cells, including full-call future scores; they measure no latency. Cached attention still reads the whole available prefix.</p>
    {!executed && <p role="status" data-cache-eos-stop="true">EOS stopped after one prefill and logical append/strict decoding. Cache entries remain {o.cacheEntries}. No cached append, full append, EOS neural row, retained-copy comparison, append prediction or comparison magnitude exists. Only the real prefill can be inspected.</p>}
    <div class="lab-controls">
      <label for="IV-49-path">Saved neural path (inspection only)<select id="IV-49-path" value={prefix} onChange={event => { setPath(event.currentTarget.value); setQuery(o.absoluteAppendPosition); }}><option value="prefill">Shared full prefill</option>{executed && <><option value="cached">Cached — genuine new query only</option><option value="uncached">Full — independent extended-prefix call</option></>}</select></label>
      <label for="IV-49-query">Saved query<select id="IV-49-query" value={absolute} onChange={event => setQuery(Number(event.currentTarget.value))}>{(cached ? [absolute] : ids.map((_, i) => i)).map(i => <option key={i} value={i}>Absolute {i}{cached ? ' / local0' : ''}</option>)}</select></label>
      <label for="IV-49-key">Attention key<select id="IV-49-key" value={j} onChange={event => setKey(Number(event.currentTarget.value))}>{ids.map((id, i) => <option key={i} value={i}>{i}: {tokenLabel(id)}</option>)}</select></label>
      <label for="IV-49-class">Active compact class<select id="IV-49-class" value={c} onChange={event => setClass(Number(event.currentTarget.value))}>{classIDs.map((id, i) => <option key={id} value={i}>{i}: {tokenLabel(id)}</option>)}</select></label>
    </div>
    <p role="status" aria-live="polite" aria-atomic="true">Inspecting {prefix}, absolute query {absolute}, key {j}, compact class {c}. Inspection only reads the saved record; it leaves the trace cursor and graded answers unchanged.</p>
    {selectedStep && <p data-cache-selected-step={selectedStep.id}>Selected trace operation: {selectedStep.id}. Matching arithmetic rows are marked current.</p>}
    <CacheRows result={result} stem="prefill_Cache" label="Coherent cache captured from the actual shared prefill" />
    <details><summary>Actual prefill capture operands</summary><SavedOperations label="IV-49 real prefill capture" steps={result.steps.filter(step => step.id === 'prefill_capture')} selectedStep={selectedStep} /></details>
    {executed && <>
      <CacheRows result={result} stem="cached_Before" label="Detached cache before actual append" />
      <CacheRows result={result} stem="cached_After" label="Actual cache after one new row" />
      <details><summary>Actual append and unchanged-copy operands</summary><SavedOperations label="IV-49 actual retained copies" steps={result.steps.filter(step => step.id === 'cached_append')} selectedStep={selectedStep} /></details>
    </>}
    <CachePathView result={result} prefix={prefix} cached={cached} query={query} keyIndex={j} classIndex={c} selectedStep={selectedStep} />
    {executed && <>
      <p data-cache-predictions>Actual cached winner {tokenLabel(o.cachedNextID)}, probability={String(o.cachedNextProbability)}; full winner {tokenLabel(o.fullNextID)}, probability={String(o.fullNextProbability)}. Computed ID agreement={o.predictionsEqual === 1 ? 'true' : 'false'}; exact retained-copy flag={o.retainedExact}. ID agreement alone cannot certify numeric equivalence.</p>
      <CacheComparisons result={result} selectedStep={selectedStep} />
    </>}
    <details><summary>Actual BPE, append/stop decision and strict reverse decoding</summary><p>Fixed corpus={JSON.stringify(result.texts.tokenizer_corpus)}. Rules={JSON.stringify(result.texts.tokenizer_ruleLabels)}. Expansions={JSON.stringify(result.texts.tokenizer_ruleExpansions)}. Prompt labels={JSON.stringify(result.texts.tokenizer_targetLabels)}. {result.texts.tokenizer_trainingStop}</p>
      <p>{result.texts.stopPolicy} Reverse decoding uses the same learned rules on the retained IDs, without retokenizing across their boundaries.</p>
      <SavedOperations label="IV-49 tokenizer, logical append and actual decoder" steps={result.steps.filter(step => step.id.startsWith('tokenizer_') || step.id === 'append_decision' || step.id.startsWith('result_') || step.id === 'prediction_comparison' || step.id === 'finish')} selectedStep={selectedStep} />
    </details>
    <CachePolicy result={result} />
  </section>;
}
