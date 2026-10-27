import { useMemo, useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import { NumericalFault, unavailable, type StepRecord } from '../../platform/numerics';
import { snapshot, traceFrom } from '../../platform/trace';
import type { Exercise, NumericControl } from '../../ui/LessonLab';
import type { DefinedTextResult, TextResult, TextState } from './model/text';

interface Props {
  id: string; title: string; initial: TextState; controls: NumericControl[];
  derive: (state: TextState) => TextResult;
  exercises: (result: DefinedTextResult) => Exercise[];
  projection: (result: DefinedTextResult, selectedStep: StepRecord | undefined) => ComponentChildren;
  textControls?: { key: string; label: string }[]; byteBound?: number;
  intro?: ComponentChildren; textHelp?: string;
  children?: ComponentChildren;
  onRevision?: () => void;
  catchNumericalFaults?: boolean;
}
// Preserve the sign of saved zero in every numerical presentation.
const display = (value: unknown) => Object.is(value, -0) ? '-0' : String(value);
const draftsFrom = (state: TextState): Record<string, string> => Object.fromEntries(Object.entries(state).map(([key, value]) => [key, display(value)]));
export default function TextLessonLab({ id, title, initial, controls, derive, exercises, projection, textControls = [{ key: 'text', label: 'Input text' }], byteBound = 32, intro, textHelp, children, onRevision, catchNumericalFaults = true }: Props) {
  const [state, setState] = useState(() => snapshot(initial));
  const [drafts, setDrafts] = useState(() => draftsFrom(initial));
  const [invalid, setInvalid] = useState('');
  const [cursor, setCursor] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const result = useMemo((): TextResult => {
    if (invalid) return { status: 'unavailable', code: 'INVALID_INPUT', reason: invalid };
    try { return traceFrom(derive(state)) as TextResult; } catch (error) {
      if (catchNumericalFaults && error instanceof NumericalFault) return unavailable(error);
      throw error;
    }
  }, [state, invalid, derive, catchNumericalFaults]);
  const defined = result.status === 'defined' ? result : undefined;
  const frame = defined?.steps[cursor];
  const questions = useMemo(() => defined ? exercises(defined) : [], [defined, exercises]);
  const error = result.status === 'unavailable' ? `${result.code}: ${result.reason}` : '';
  function edit(key: string, raw: string) {
    onRevision?.();
    const next = { ...drafts, [key]: raw }; setDrafts(next); setCursor(0); setAnswers({});
    const values: TextState = Object.fromEntries(textControls.map(control => [control.key, next[control.key]]));
    for (const control of controls) {
      const numericText = next[control.key]?.trim();
      const reason = control.choices ? `${control.label}: choose an integer from ${control.min} to ${control.max}.` : control.step === 1 ? `${control.label}: enter a finite integer from ${control.min} to ${control.max}.` : `${control.label}: enter a finite number from ${control.min} to ${control.max}.`;
      if (!numericText || (control.choices && !/^(?:0|[1-9]\d*)$/.test(numericText))) { setInvalid(reason); return; }
      const value = Number(numericText);
      if (!Number.isFinite(value) || value < control.min || value > control.max || (control.step === 1 && !Number.isInteger(value)) || (control.choices && (!Number.isInteger(value) || !control.choices.some(choice => choice.value === value)))) {
        setInvalid(reason); return;
      }
      values[control.key] = value;
    }
    setInvalid(''); setState(snapshot(values));
  }
  function seek(index: number) {
    if (!defined || !Number.isInteger(index) || index < 0 || index >= defined.steps.length) return;
    setCursor(index); setAnswers({});
  }
  function reset() { onRevision?.(); setState(snapshot(initial)); setDrafts(draftsFrom(initial)); setInvalid(''); setCursor(0); setAnswers({}); }
  const hasGeneralTensorStorage = controls.some(control => !control.choices) || !!defined?.tensors.some(record => record.dtype !== 'int32' || record.shape.length !== 1);
  const ungroupedControls = controls.filter(control => !control.group);
  const controlGroups = [...new Set(controls.flatMap(control => control.group ? [control.group] : []))];
  function renderControl(control: NumericControl) {
    return <label key={control.key} for={`${id}-${control.key}`}>{control.label}
      {control.choices ? <select id={`${id}-${control.key}`} name={control.key} value={drafts[control.key]} onChange={event => edit(control.key, event.currentTarget.value)} aria-invalid={!!error} aria-describedby={error ? `${id}-error` : undefined}>
        {control.choices.map(choice => <option key={choice.value} value={choice.value}>{choice.label}</option>)}
      </select> : <input id={`${id}-${control.key}`} name={control.key} type="number" min={control.min} max={control.max} step={control.step ?? 'any'} value={drafts[control.key]} onInput={event => edit(control.key, event.currentTarget.value)} aria-invalid={!!error} aria-describedby={error ? `${id}-error` : undefined} />}
    </label>;
  }
  return <section class="lesson-lab text-lesson-lab" aria-labelledby={`${id}-lab-title`} data-lesson={id}>
    <style>{`.text-lesson-lab{min-width:0}.text-lesson-lab .text-input{display:grid;gap:.4rem;margin:1rem 0;font-weight:650}.text-lesson-lab textarea{width:100%;min-height:6rem;resize:vertical;white-space:pre-wrap;border:1px solid var(--line);border-radius:.35rem;background:var(--surface);padding:.65rem;font:1rem/1.6 ui-monospace,monospace}.text-lesson-lab .saved-text{white-space:pre-wrap;overflow-wrap:anywhere;word-break:break-word;max-width:100%}.text-lesson-lab .token-operations{margin-block:1rem}.text-lesson-lab .token-operations article{border-top:1px solid var(--line);padding-block:.75rem}.text-lesson-lab .text-metadata dd{margin-left:0;overflow-wrap:anywhere}.text-lesson-lab .trace-picker{flex:1;min-width:0}.text-lesson-lab .trace-picker label{display:block}.text-lesson-lab .trace-picker select{max-width:100%}.text-lesson-lab .answer-option{overflow-wrap:anywhere}`}</style>
    <header class="lab-heading"><div><span class="eyebrow">Compute it yourself</span><h2 id={`${id}-lab-title`}>{title}</h2></div><button type="button" onClick={reset}>Reset example</button></header>
    {intro ?? <p>Type text to recompute the complete encoding and its actual reverse decoding. Spaces, combining marks, control characters and a leading BOM are data. The codec does not trim or normalize the text it receives; the text area converts carriage returns and CRLF to line feeds before an edit reaches the lab. This tiny lab accepts at most {byteBound} UTF-8 bytes per text field and reports longer input explicitly.</p>}
    {defined && <div class="numeric-summary" aria-label="Complete results from starting inputs">{Object.entries(defined.outputs).slice(0, 4).map(([key, value]) => <div key={key}><span>{key}</span><output data-output={key}>{display(value)}</output></div>)}</div>}
    {textControls.map(control => <div key={control.key}>
      <label class="text-input" for={`${id}-${control.key}`}>{control.label} (Unicode; at most {byteBound} UTF-8 bytes)
        <textarea id={`${id}-${control.key}`} name={control.key} rows={3} value={drafts[control.key]} onInput={event => edit(control.key, event.currentTarget.value)} spellcheck={false} autoCapitalize="off" autoComplete="off" aria-invalid={!!error} aria-describedby={`${id}-${control.key}-help${error ? ` ${id}-error` : ''}`} />
      </label>
      <p id={`${id}-${control.key}-help`}>{textHelp ?? 'Empty text is valid. When edited, the text area converts carriage returns and CRLF to line feeds before the lab reads the value. The codec preserves the text it receives; longer input is reported instead of cut off. UTF-16 storage units, Unicode scalars and UTF-8 bytes count different things. The escaped input below reveals spaces and line breaks; byte tables retain every byte.'}</p>
    </div>)}
    {ungroupedControls.length > 0 && <div class="lab-controls">{ungroupedControls.map(renderControl)}</div>}
    {controlGroups.map(group => <details class="control-group" data-control-group={group} key={group}><summary>{group}</summary><div class="lab-controls">{controls.filter(control => control.group === group).map(renderControl)}</div></details>)}
    {error && <p id={`${id}-error`} role="alert">{error}</p>}
    {defined && <>
      <details class="trace-start"><summary>Exact starting inputs for this saved calculation</summary><dl class="text-metadata">{Object.entries(state).map(([key, value]) => <div key={key}><dt>{key}</dt><dd class="saved-text">{typeof value === 'string' ? JSON.stringify(value) : display(value)}</dd></div>)}</dl></details>
      <p class="sr-only" role="status" aria-live="polite" aria-atomic="true">{Object.entries(defined.outputs).slice(0, 4).map(([key, value]) => `${key} ${display(value)}`).join('. ')}. {frame?.label}. {frame?.explanation}</p>
      {frame && <div class="trace" aria-label="Calculation trace">
        <div class="trace-controls"><button type="button" disabled={cursor === 0} onClick={() => seek(cursor - 1)}>Previous step</button><div class="trace-picker"><label for={`${id}-trace`}>Calculation step</label><select id={`${id}-trace`} value={cursor} onChange={event => seek(Number(event.currentTarget.value))}>{defined.steps.map((step, i) => <option key={step.id} value={i}>{i + 1}. {step.label}</option>)}</select></div><button type="button" disabled={cursor >= defined.steps.length - 1} onClick={() => seek(cursor + 1)}>Next step</button></div>
        <h3 data-selected-step={frame.id}>{frame.label}</h3><p class="equation" aria-label={`Equation: ${frame.equation}`}>{frame.equation}</p><p>{frame.explanation}</p>
        <div class="operation-flow"><div><h4>Saved inputs</h4><dl>{Object.entries(frame.inputs).map(([key, value]) => <div key={key}><dt>{key}</dt><dd>{display(value)}</dd></div>)}</dl></div><span aria-hidden="true">→</span><div><h4>Saved outputs</h4><dl>{Object.entries(frame.outputs).map(([key, value]) => <div key={key}><dt>{key}</dt><dd>{display(value)}</dd></div>)}</dl></div></div>
      </div>}
      {projection(defined, frame)}
      <details class="tensor-inspector"><summary>{hasGeneralTensorStorage ? 'Inspect all stored values, text metadata and tensor storage' : 'Inspect all exact integers, text metadata and tensor storage'}</summary>
        <h3>Every scalar output, including flattened operation outputs</h3><dl class="text-metadata">{Object.entries(defined.outputs).map(([key, value]) => <div key={key}><dt>{key}</dt><dd>{display(value)}</dd></div>)}</dl>
        <h3>Exact text evidence from the same record</h3><dl class="text-metadata">{Object.entries(defined.texts).map(([key, value]) => <div key={key}><dt>{key}</dt><dd class="saved-text">{JSON.stringify(value)}</dd></div>)}</dl>
        <p>{hasGeneralTensorStorage ? 'These are the stored values, shown without display rounding. Each tensor names its axes, dtype and display precision. Empty arrays are omitted rather than padded.' : 'These values are exact int32 integers, with no display rounding. Each one-dimensional tensor names what its axis counts. Empty arrays have no tensor; the empty stream is shown above instead of a made-up padding token.'}</p>
        {defined.tensors.length === 0 && <p>No nonempty tensors exist for this input.</p>}
        {defined.tensors.map(record => <div key={record.id} class="tensor"><h3>{record.id}</h3><p>{record.axes.map((axis, i) => `${axis}=${record.shape[i]}`).join(' × ')} · {record.dtype} · precision {record.precision} · {record.provenance}</p><div class="table-scroll" tabIndex={0} role="region" aria-label={`${record.id} exact values`}><table><thead><tr><th scope="col">Zero-based storage index</th><th scope="col">{hasGeneralTensorStorage ? 'Stored value' : 'Exact integer'}</th></tr></thead><tbody>{record.values.map((value, i) => <tr key={i}><th scope="row">{i}</th><td>{display(value)}</td></tr>)}</tbody></table></div></div>)}
      </details>
      <section class="exercises" aria-label="Five graded exercises"><h2>Check your understanding</h2><p>Use the inputs stated in each question. Live questions use the current calculation. Each option pairs a value or conclusion with its mechanism. Editing a raw input, resetting or selecting a trace step clears graded answers; local inspection selectors preserve them.</p>{questions.map((question, i) => <fieldset key={question.id} data-question={question.id}><legend>{i + 1}. {question.prompt}</legend>{question.options.map((option, index) => <label class="answer-option" key={index}><input type="radio" name={`${id}-${question.id}`} checked={answers[question.id] === index} onChange={() => setAnswers({ ...answers, [question.id]: index })} />{option}</label>)}{answers[question.id] !== undefined && <p role="status"><strong>{answers[question.id] === question.answer ? 'Correct. ' : 'Try again. '}</strong>{question.explanation}</p>}</fieldset>)}</section>
    </>}
    {children}
  </section>;
}
