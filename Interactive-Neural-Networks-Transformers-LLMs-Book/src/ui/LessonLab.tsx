import { useMemo, useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import { unavailable, type NumericalResult, type StepRecord } from '../platform/numerics';
import { snapshot, traceFrom } from '../platform/trace';
export interface Exercise { id: string; prompt: string; options: string[]; answer: number; explanation: string }
export interface NumericControl { key: string; label: string; min: number; max: number; step?: number; group?: string; choices?: {value:number;label:string}[] }
interface Props {
  id: string; title: string; initial: Record<string, number>; controls: NumericControl[];
  derive: (state: Record<string, number>) => NumericalResult;
  exercises: (result: NumericalResult, state: Record<string, number>) => Exercise[];
  projection?: (result: Extract<NumericalResult,{status:'defined'}>, step: StepRecord | undefined, state: Record<string,number>, patchInputs: (values: Record<string,number>) => void) => ComponentChildren;
  /** Optional short version shown first. With it, the full calculation starts closed behind one disclosure; exercises stay visible. */
  quick?: (result: Extract<NumericalResult,{status:'defined'}> | undefined, state: Record<string,number>, patchInputs: (values: Record<string,number>) => void) => ComponentChildren;
  children?: ComponentChildren;
}
const draftsFrom = (state: Record<string, number>) => Object.fromEntries(Object.entries(state).map(([k,v]) => [k,String(v)]));
export function LessonLab({id,title,initial,controls,derive,exercises,projection,quick,children}: Props) {
  const [state,setState] = useState(() => snapshot(initial));
  const [drafts,setDrafts] = useState(() => draftsFrom(initial));
  const [invalid,setInvalid] = useState('');
  const [cursor,setCursor] = useState(0);
  const [answers,setAnswers] = useState<Record<string,number>>({});
  const result = useMemo(() => { try { return traceFrom(derive(state)); } catch (error) { return unavailable(error); } },[state,derive]);
  const defined = !invalid && result.status === 'defined' ? result : undefined;
  const errorDescription = invalid || result.status === 'unavailable' ? `${id}-error` : undefined;
  const frame = defined?.steps[Math.min(cursor,defined.steps.length-1)];
  const showsUpdatedState = !!frame?.state && Object.entries(state).some(([key,value]) => frame.state![key] !== value);
  const questions = useMemo(() => defined ? exercises(defined,state) : [],[defined,state,exercises]);
  function editMany(patch: Record<string,string>) {
    const next = {...drafts,...patch}; setDrafts(next); setAnswers({});
    const values: Record<string,number> = {};
    for (const control of controls) {
      const text = next[control.key]?.trim(); const value = text ? Number(text) : NaN;
      if (!Number.isFinite(value) || value < control.min || value > control.max || (control.choices && !control.choices.some(choice => choice.value === value))) {
        setInvalid(control.choices ? `${control.label}: choose ${control.choices.map(choice => choice.label).join(' or ')}.` : `${control.label}: enter a finite number from ${control.min} to ${control.max}.`); return;
      }
      values[control.key] = value;
    }
    setInvalid(''); setState(snapshot({...state,...frame?.state,...values})); setCursor(0);
  }
  function edit(key: string, raw: string) { editMany({[key]:raw}); }
  function patchInputs(values: Record<string,number>) {
    for (const [key,value] of Object.entries(values)) {
      if (!controls.some(control => control.key === key) || typeof value !== 'number' || !Number.isFinite(value)) {
        setInvalid('Interactive edits must name editable inputs and provide finite numbers.'); setAnswers({}); return;
      }
    }
    // A pointer gesture changes both coordinates in one validated state transition.
    editMany(Object.fromEntries(Object.entries(values).map(([key,value]) => [key,String(value)])));
  }
  function seek(index: number) {
    if (!defined) return;
    const next = Math.max(0,Math.min(defined.steps.length-1,index)); setCursor(next);
    setDrafts(draftsFrom(defined.steps[next]?.state || state)); setAnswers({});
  }
  function reset() { setState(snapshot(initial)); setDrafts(draftsFrom(initial)); setCursor(0); setInvalid(''); setAnswers({}); }
  const ungroupedControls = controls.filter(control => !control.group);
  const controlGroups = [...new Set(controls.flatMap(control => control.group ? [control.group] : []))];
  function renderControl(control: NumericControl) {
    return (<label key={control.key} for={`${id}-${control.key}`}>
      {control.label}{control.choices ? <select id={`${id}-${control.key}`} name={control.key} value={drafts[control.key]} onChange={event => edit(control.key,event.currentTarget.value)} aria-invalid={!!errorDescription} aria-describedby={errorDescription}>{control.choices.map(choice=><option key={choice.value} value={choice.value}>{choice.label}</option>)}</select> : <input id={`${id}-${control.key}`} name={control.key} type="number" min={control.min} max={control.max} step={control.step ?? 'any'} value={drafts[control.key]} onInput={event => edit(control.key,event.currentTarget.value)} aria-invalid={!!errorDescription} aria-describedby={errorDescription}/>}
    </label>);
  }
  const full = <>
    <p>These controls recompute the actual example. Trace navigation shows saved calculation steps; editing starts a new trace from the displayed inputs.</p>
    {defined && <>
      <h3>Complete results from this trace’s starting inputs</h3>{showsUpdatedState && <p>The controls show the selected saved state. The results below summarize the complete calculation from its starting inputs; edit a control to begin a new calculation from the displayed state.</p>}<details class="trace-start"><summary>Starting inputs for these results</summary><dl>{Object.entries(state).map(([key,value]) => <div key={key}><dt>{key}</dt><dd>{String(value)}</dd></div>)}</dl></details><div class="numeric-summary" aria-label="Complete results from starting inputs">{Object.entries(defined.outputs).slice(0,4).map(([key,value]) => <div key={key}><span>{key}</span><output data-output={key}>{String(value)}</output></div>)}</div>
    </>}
    {ungroupedControls.length > 0 && <div class="lab-controls">{ungroupedControls.map(renderControl)}</div>}
    {controlGroups.map(group => <details class="control-group" data-control-group={group} key={group}>
      <summary>{group}</summary><div class="lab-controls">{controls.filter(control => control.group === group).map(renderControl)}</div>
    </details>)}
    {invalid ? <p role="alert" id={`${id}-error`}>{invalid}</p> : result.status === 'unavailable' ? <p role="alert" id={`${id}-error`}><strong>{result.code}</strong>: {result.reason}</p> : null}
    {defined && <>
      <p class="sr-only" role="status" aria-live="polite" aria-atomic="true">{Object.entries(defined.outputs).slice(0,4).map(([key,value]) => `${key} ${value}`).join('. ')}. {frame ? `${frame.label}. ${frame.explanation}. ${Object.entries(frame.outputs).map(([k,v]) => `${k} ${v}`).join('. ')}` : 'Computation updated.'}</p>
      {frame && <div class="trace" aria-label="Calculation trace">
        <div class="trace-controls"><button type="button" disabled={cursor === 0} onClick={() => seek(cursor-1)}>Previous step</button><div class="trace-picker"><label for={`${id}-trace`}>Calculation step</label><select id={`${id}-trace`} value={cursor} onChange={e => seek(Number(e.currentTarget.value))}>{defined.steps.map((s,i) => <option value={i} key={s.id}>{i+1}. {s.label}</option>)}</select></div><button type="button" disabled={cursor >= defined.steps.length-1} onClick={() => seek(cursor+1)}>Next step</button></div>
        <h3>{frame.label}</h3><p class="equation" aria-label={`Equation: ${frame.equation}`}>{frame.equation}</p><p>{frame.explanation}</p>
        <div class="operation-flow"><div><h4>Inputs</h4><dl>{Object.entries(frame.inputs).map(([key,value]) => <div key={key}><dt>{key}</dt><dd>{String(value)}</dd></div>)}</dl></div><span aria-hidden="true">→</span><div><h4>Outputs</h4><dl>{Object.entries(frame.outputs).map(([key,value]) => <div key={key}><dt>{key}</dt><dd>{String(value)}</dd></div>)}</dl></div></div>
      </div>}
      {projection?.(defined,frame,state,patchInputs)}
      <details class="tensor-inspector"><summary>Inspect tensor shapes and full precision</summary><h3>All computed outputs</h3><dl>{Object.entries(defined.outputs).map(([key,value]) => <div key={key}><dt>{key}</dt><dd>{String(value)}</dd></div>)}</dl><p>Values below are stored binary64 numbers, shown without display rounding. Axes specify what each dimension counts; flattened storage is in row-major order.</p>{defined.tensors.map(t => <div key={t.id} class="tensor"><h3>{t.id}</h3><p>{t.axes.map((axis,i) => `${axis}=${t.shape[i]}`).join(' × ')} · {t.dtype} · display precision {t.precision} · {t.provenance}</p><div class="table-scroll" tabIndex={0} role="region" aria-label={`${t.id} numerical values`}><table><thead><tr><th scope="col">Storage index</th><th scope="col">Value</th></tr></thead><tbody>{t.values.map((v,i) => <tr key={i}><th scope="row">{i}</th><td>{String(v)}</td></tr>)}</tbody></table></div></div>)}</details>
    </>}
    {children}
  </>;
  return <section class="lesson-lab" aria-labelledby={`${id}-lab-title`} data-lesson={id}>
    <header class="lab-heading"><div><span class="eyebrow">{quick ? 'Try it yourself' : 'Compute it yourself'}</span><h2 id={`${id}-lab-title`}>{title}</h2></div><button type="button" onClick={reset}>Reset example</button></header>
    {quick ? <>{quick(defined,state,patchInputs)}<details class="full-calculation" data-full-calculation><summary>Open the full calculation</summary>{full}</details></> : full}
    {showsUpdatedState && <p>Return to the first step to answer exercises about this trace’s starting inputs. <button type="button" onClick={() => seek(0)}>Return to starting inputs</button></p>}
    {!showsUpdatedState && questions.length > 0 && <section class="exercises" aria-label="Five graded exercises"><h2>Check your understanding</h2><p>Work from the starting inputs shown above. Each answer includes the reasoning; editing the example resets your answers.</p>{questions.map((q,i) => <fieldset key={q.id}><legend>{i+1}. {q.prompt}</legend>{q.options.map((option,index) => <label class="answer-option" key={index}><input type="radio" name={`${id}-${q.id}`} checked={answers[q.id] === index} onChange={() => setAnswers({...answers,[q.id]:index})}/>{option}</label>)}{answers[q.id] !== undefined && <p role="status"><strong>{answers[q.id] === q.answer ? 'Correct. ' : 'Try again. '}</strong>{q.explanation}</p>}</fieldset>)}</section>}
  </section>;
}
export default LessonLab;
