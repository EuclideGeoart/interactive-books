// SOURCE ONLY — UNRUN under the FluxGeo hold.
import { describe, expect, it } from 'vitest';
import fixture from '../../../fixtures/p10/iv43.json';
import { DEFAULT_IV43, deriveIV43 } from '../../../src/parts/p10/model/iv43';
import { ALL_IDS, TINY_NUMERIC_DEFAULTS, forwardTiny, tinyParameters, tinyState, tinyTrace } from '../../../src/parts/p10/model/tiny';
import { exercisesIV43 } from '../../../src/parts/p10/IV43Lab';
import { NumericalFault } from '../../../src/platform/numerics';
import { boundaries, computedWinners, defined, enclose, exact, immutable, schema, unavailable, values, type State } from './b_support';

const fault = (call:()=>unknown,code:string) => {
  try { call(); throw new Error('Invalid numeric helper argument accepted'); }
  catch(error) { expect(error).toBeInstanceOf(NumericalFault); expect((error as NumericalFault).code).toBe(code); }
};

describe('IV43 full tiny conditional objective — UNRUN', () => {
  it('uses the 27-field five-row model and validates every inactive raw field', () => {
    exact(DEFAULT_IV43,fixture.defaultState); expect(Object.keys(DEFAULT_IV43)).toHaveLength(27);
    exact(ALL_IDS,[97,98,512,256,257]); boundaries(DEFAULT_IV43,deriveIV43); immutable(DEFAULT_IV43,deriveIV43);
    const result = defined(deriveIV43,DEFAULT_IV43); schema(result); expect(result.steps).toHaveLength(159);
    exact(Object.keys(result.steps[0].inputs),Object.keys(TINY_NUMERIC_DEFAULTS));
    exact(tinyState(DEFAULT_IV43),{text:'ab',numeric:{...TINY_NUMERIC_DEFAULTS}});
  });
  for (const example of fixture.cases) it(`handmade ${example.id}`, () => {
    const state = {...DEFAULT_IV43,...example.patch} as State, result = defined(deriveIV43,state);
    schema(result); exact(values(result,'SequenceIDs'),example.sequence); exact(values(result,'InputIDs'),example.inputIDs);
    exact(values(result,'TargetIDs'),example.targetIDs);
    expect(result.outputs.validCount).toBe(example.T); expect(result.outputs.classCount).toBe(example.V);
    expect(result.outputs.tokenizer_vocabularyItems).toBe(257+Number(state.merges));
    expect(result.outputs.byteBound).toBe(6); expect(result.outputs.tokenizer_byteBound).toBe(24);
    if ('Y' in example) exact(values(result,'Y'),example.Y);
    if ('logits' in example) exact(values(result,'Logits'),example.logits);
    if ('nextID' in example) expect(result.outputs.nextID).toBe(example.nextID);
    let ppl: number | undefined;
    if ('perplexity' in example) ppl = example.perplexity as number;
    if ('perplexityExpression' in example) {
      // Named handmade anchors only; never evaluate arbitrary fixture strings.
      if (example.perplexityExpression==='2*exp(1/2)+2') ppl=2*Math.exp(.5)+2;
      else if (example.perplexityExpression==='2*exp(1)+3') ppl=2*Math.exp(1)+3;
      else throw new Error('Unbound handmade PPL anchor');
    }
    // Predeclared 256u covers both 4-ulp libm routes; see D math note.
    if (ppl!==undefined) expect(Math.abs((result.outputs.perplexity-ppl)/ppl)).toBeLessThanOrEqual(256*2**-53);
    const du = result.tensors.find(t=>t.id==='dU')!, db = result.tensors.find(t=>t.id==='db')!;
    exact(du.shape,[2,5]); exact(db.shape,[5]);
    for (let c=example.V;c<5;c++) { expect(du.values[c]).toBe(0); expect(du.values[5+c]).toBe(0); expect(db.values[c]).toBe(0); }
  });
  for (const example of fixture.badPatches) it(`fault ${example.id}`, () => unavailable(deriveIV43({...DEFAULT_IV43,...example.patch} as State),example.code));
  it('preserves structural raw-field precedence before any Unicode/empty interpretation', () => {
    unavailable(deriveIV43({...DEFAULT_IV43,text:null,merges:NaN} as unknown as State),'INVALID_INPUT');
    unavailable(deriveIV43({...DEFAULT_IV43,e00:3,b4:NaN}),'INVALID_INPUT');
    unavailable(deriveIV43({...DEFAULT_IV43,e00:NaN,b4:5}),'NONFINITE');
    unavailable(deriveIV43({...DEFAULT_IV43,text:'\ud800',b4:NaN}),'NONFINITE');
    const mixed = {...DEFAULT_IV43,text:undefined}; let reads=0;
    Object.defineProperty(mixed,'b4',{enumerable:true,get(){reads++;throw new Error('Accessor must not run');}});
    unavailable(deriveIV43(mixed as unknown as State),'INVALID_INPUT'); expect(reads).toBe(0);
  });
  it('keeps unused EOS/inactive parameters out of every dependent numerical tensor', () => {
    const baseline = defined(deriveIV43,DEFAULT_IV43);
    const changed = defined(deriveIV43,{...DEFAULT_IV43,e20:2,e21:-2,u03:2,u13:-2,u04:-2,u14:2,b3:4,b4:-4});
    for (const id of ['X','LN1','RotatedQHeads','RotatedKHeads','Attentionprobabilities','AttentionOutput','R1','LN2','Hidden','Y','Logits','P','NLL','dLogits','dU','db']) exact(values(changed,id),values(baseline,id));
    for (const key of ['validCount','lossSum','meanNLL','perplexity']) expect(changed.outputs[key]).toBe(baseline.outputs[key]);
    expect(values(changed,'E')).not.toEqual(values(baseline,'E'));
  });
  it('strictly masks future keys and preserves computed-logit winners even when P ties', () => {
    const result = defined(deriveIV43,DEFAULT_IV43), p=values(result,'Attentionprobabilities');
    expect(p[0]).toBe(1); expect(p[1]).toBe(0);
    const tiny = fixture.cases.find(c=>c.id==='subnormal-bias-computed-winner')!;
    const tied = defined(deriveIV43,{...DEFAULT_IV43,...tiny.patch} as State);
    computedWinners(tied); expect(values(tied,'NextRows')[0]).toBe(1);
    exact(values(tied,'P'),[values(tied,'P')[0],values(tied,'P')[0],values(tied,'P')[0]]);
  });
  it('retains strictly positive tiny class probabilities and positive off-target gradients', () => {
    const sample = fixture.cases.find(c=>c.id==='tiny-positive-off-target')!;
    const result = defined(deriveIV43,{...DEFAULT_IV43,...sample.patch} as State);
    expect(values(result,'P')[1]).toBeGreaterThan(0); expect(values(result,'dLogits')[1]).toBeGreaterThan(0);
    // Exact logits [12,-12,12] imply this shifted positive term, without a unit floor.
    const term=Math.exp(-24), probability=term/(2+term);
    expect(Math.abs((values(result,'P')[1]-probability)/probability)).toBeLessThanOrEqual(64*2**-53);
  });
});

describe('IV43 reusable numeric kernel — UNRUN', () => {
  it('is target/text free, permits observed EOS, and enforces raw and dense-ID boundaries', () => {
    const params:Record<keyof typeof TINY_NUMERIC_DEFAULTS,number>={...TINY_NUMERIC_DEFAULTS};
    const valid = forwardTiny(params,[512,97],tinyTrace());
    exact(Object.keys(valid),['T','V','classIDs','inputIDs','inputRows','rows','tensors']);
    exact(valid.inputIDs,[512,97]); exact(valid.inputRows,[2,0]);
    exact(Object.keys(valid.rows[0]),['logits','max','shifted','terms','denominator','logS','lse','probabilities','nextRow','nextID','nextProbability']);
    fault(()=>forwardTiny(params,[],tinyTrace()),'UNAVAILABLE');
    fault(()=>forwardTiny(params,[97,98,97,98],tinyTrace()),'UNSUPPORTED_SIZE');
    for (const bad of [null,{},new Float64Array([97]),[true],['97'],[NaN],[Infinity],[97.5],[256],[257],[768],[0],[97,,98]])
      fault(()=>forwardTiny(params,bad as number[],tinyTrace()),'INVALID_INPUT');
    const accessor=[97]; let reads=0;
    Object.defineProperty(accessor,0,{get(){reads++;throw new Error('ID getter must not run');}});
    fault(()=>forwardTiny(params,accessor,tinyTrace()),'INVALID_INPUT'); expect(reads).toBe(0);
    for (const key of ['extra',Symbol('extra')]) { const ids:any=[97]; ids[key]=0; fault(()=>forwardTiny(params,ids,tinyTrace()),'INVALID_INPUT'); }
    fault(()=>tinyParameters({...params,text:'a'} as unknown as Record<string,number>),'INVALID_INPUT');
    fault(()=>forwardTiny({...params,b4:NaN},[],tinyTrace()),'NONFINITE');
    expect(Object.isFrozen(valid.rows[0].probabilities)).toBe(true);
    const trace=tinyTrace(), saved=forwardTiny(params,[97],trace), snapshot=JSON.stringify(saved);
    trace.steps[0].outputs.x0=-999; params.e00=-2;
    expect(JSON.stringify(saved)).toBe(snapshot);
  });
  it('holds the observed-ID prefix causal at fixed T and absolute positions', () => {
    const a=forwardTiny({...TINY_NUMERIC_DEFAULTS},[97,98,97],tinyTrace());
    const b=forwardTiny({...TINY_NUMERIC_DEFAULTS},[97,98,98],tinyTrace());
    for (let t=0;t<2;t++) exact(a.rows[t],b.rows[t]);
    for (const id of ['Y','LN1','LN2','AttentionOutput']) {
      const av=a.tensors.find(x=>x.id===id)!.values.slice(0,4), bv=b.tensors.find(x=>x.id===id)!.values.slice(0,4); exact(av,bv);
    }
  });
});


describe('IV43 actual five corrective exercises — source assertions UNRUN',()=>{
  for (const patch of [{},{text:'a'},{merges:1},{text:'abab',merges:2},{text:'aba'},{text:'baa',merges:2,b0:.25}])
    it(`binds actual prompts, options and feedback to saved operands ${JSON.stringify(patch)}`,()=>{
      const result=defined(deriveIV43,{...DEFAULT_IV43,...patch}), questions=exercisesIV43(result);
      const T=result.outputs.contextLength,V=result.outputs.classCount,loss=result.steps.find(s=>s.id==='loss_0')!;
      exact(questions.map(q=>q.id),['causal-target-separation','full-model-compact-shapes','live-factored-objective','unused-eos-embedding','tokenizer-transfer-limit']);
      exact(questions.map(q=>q.answer),[1,2,1,0,2]);
      exact(questions[0],{id:'causal-target-separation',prompt:'When predicting the next piece at position t, what may enter this causal decoder before its logits are computed?',
        options:['The later target ID, so attention can put its answer in the logits','Observed input IDs at positions 0 through t; the next target selects a loss only afterward','The predicted argmax ID instead of the observed input, because this is teacher forcing'],answer:1,
        explanation:'Causal attention allows keys j<=t. The later target is not an input to the forward kernel; it selects an already computed class logit/probability afterward. Teacher forcing feeds the observed sequence, not a generated argmax. Each normalization, FFN and readout is token-local. The first encoded piece is given and the final EOS continuation is scored.'});
      exact(questions[1],{id:'full-model-compact-shapes',prompt:`The current record has T=${T} observed positions and V=${V} active classes. Which raw parameter shapes and active logit shape are correct?`,
        options:[`E[513,2], U[2,513] and logits[${T},513], because EOS has public ID512`,`E[2,2], U[2,3] and logits[${T},3], because learned pieces and EOS cannot have embeddings`,`E[5,2], U[2,5], Bias[5] and logits[${T},${V}]; only the first V readout columns are active`],answer:2,
        explanation:`The full compact row map is a,b,EOS,ab,abab, with public IDs97,98,512,256,257. E has five two-feature rows, and raw U/Bias keep all five columns. Current V=${V} selects the active prefix without allocating by the highest public ID. Inactive parameters still validate. The wrapper never observes its last EOS as an input, but the reusable numeric kernel permits an observed EOS embedding.`});
      exact(questions[2],T===1 ? {id:'live-factored-objective',
        prompt:`This record has one target. loss_0 stores gap=${loss.outputs.gap}, logS=${loss.inputs.logS}, nll=${loss.outputs.nll}. Which mean objective and rule are correct?`,
        options:['Take minus the logarithm of a rounded printed probability, then add an epsilon to make the answer safe',`meanNLL=${result.outputs.meanNLL}, perplexity=${result.outputs.perplexity}: add the saved gap and logS, divide the one-target loss sum by1, then exponentiate`,'Exclude the final EOS, leaving meanNLL=0 and perplexity=1'],answer:1,
        explanation:`The saved NLL is gap+logS=${loss.outputs.nll}. With one observed continuation the loss sum and mean are that same NLL; perplexity is exp(mean). EOS is a real scored target. The calculation never uses a rounded probability, clipping or an invented epsilon. The first encoded piece is given, so no probability is invented for it.`
      } : {id:'live-factored-objective',
        prompt:`loss_0 stores gap=${loss.outputs.gap}, logS=${loss.inputs.logS}, nll=${loss.outputs.nll}. The record has ${T} targets. Which reduction is correct?`,
        options:['Average the class probabilities first, then take minus the logarithm of that average',`lossSum=${result.outputs.lossSum}, meanNLL=${result.outputs.meanNLL}, perplexity=${result.outputs.perplexity}: sum the factored target NLLs, divide by${T}, then exponentiate`,'Divide by the vocabulary size instead of the number of scored targets'],answer:1,
        explanation:`Each target contributes (max-targetLogit)+logS. Sum all ${T} saved NLLs in position order and divide by ${T}, including the final EOS target. The resulting mean is ${result.outputs.meanNLL} nats and perplexity is ${result.outputs.perplexity}. Averaging probabilities or dividing by V changes the objective. These are stored binary64 results, not exact transcendental values.`});
      exact(questions[3],{id:'unused-eos-embedding',prompt:'Keep this text, merges, U and biases fixed. Change only the two valid EOS embedding entries e20/e21. What must remain unchanged in this chapter objective?',
        options:['Every decoder feature, class distribution, loss and readout derivative; the raw embedding metadata still changes','Nothing: the final EOS target must feed its embedding backward into all earlier predictions','The entire saved record, including the raw E tensor, must be identical'],answer:0,
        explanation:'The text wrapper appends EOS once at the end, then removes that last entry from observed inputIDs. EOS is scored through its U column and bias, not through an EOS input gather. Editing its unused E row therefore leaves dependent numerical outputs unchanged while its raw parameter tensor and setup operands change. Invalid unused entries still fault. A separate numeric forward call that actually observes EOS can depend on that E row.'});
      exact(questions[4],{id:'tokenizer-transfer-limit',prompt:'Reset the parameters, set text=ab and merges=1. Both layer norms and the attention/FFN branches become zero, but Y=(.5,.5), logits=(.5,.5,0,0), and exact-real perplexity=2exp(.5)+2. What does comparison with merges=0 establish?',
        options:['The smaller numerical perplexity proves the Transformer learned better language','Zero normalized branches imply Y=0, because residual connections erase embeddings','The computation scores a different continuation given a different first piece; perplexities across these tokenizations do not directly measure better learning'],answer:2,
        explanation:'The learned ab piece gathers E row3=(.5,.5). Centering makes its normalized pair zero, but the residual paths retain the original constant embedding. The sole target is EOS, with partition 2exp(.5)+2. With no merge the model instead conditions on a and scores b then EOS. Prediction units, active vocabulary and conditioning event all change. Parameters remain hand-set and untrained; no optimizer update or full-block gradient is performed.'});
      // These lock actual pedagogical bindings; independent math is in the oracle,
      // hand anchors and V3 sources, not these deliberately literal copy assertions.
    });
});


it('rejects nonzero perturbations of exact Scalar singletons — UNRUN',()=>{
  enclose(0,{value:'0',error:'0'}); enclose(-0,{value:'0',error:'0E-400'});
  for (const value of [Number.MIN_VALUE,-Number.MIN_VALUE])
    expect(()=>enclose(value,{value:'0',error:'0'})).toThrow();
  expect(()=>enclose(1+Number.EPSILON,{value:'1',error:'0'})).toThrow();
  // Positive Decimal radius is not a singleton merely because Number underflows.
  enclose(Number.MIN_VALUE,{value:'0',error:'1E-400'});
});

it('keeps every active zero-feature readout-weight derivative exactly zero — UNRUN',()=>{
  for (const merges of [0,1,2]) {
    const zero=Object.fromEntries(Object.keys(DEFAULT_IV43).filter(k=>k[0]==='e').map(k=>[k,0]));
    const result=defined(deriveIV43,{...DEFAULT_IV43,...zero,merges});
    expect(values(result,'Y').every(v=>v===0)).toBe(true);
    expect(values(result,'dU').every(v=>v===0)).toBe(true);
  }
});
