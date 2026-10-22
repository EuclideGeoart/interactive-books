// SOURCE ONLY — packet builder for future independent verification; never run during the hold.
import type { DefinedTextResult } from '../../../src/parts/p09/model/text';
import { evaluateGeneralization,generalizationData,generalizationTrace } from '../../../src/parts/p13/model/generalization';
import { values } from './a_support';
export const IV54_H=2**-12;
export function actualIV54GradientPacket(record:DefinedTextResult,stage:number,coordinate:number){
  const theta=values(record,`stage_${stage}_Theta`).map(Number),gradient=values(record,`stage_${stage}_MathematicalGradient`).map(Number),dataTrace=generalizationTrace();
  // Endpoints consume copies of the already saved central Data tensor.
  const savedData=values(record,'Data').map(Number),data=Array.from({length:8},(_,i)=>savedData.slice(5*i,5*i+5));
  generalizationData(record.outputs.corrupt,dataTrace,'v3Data'); // Separate actual feature evidence, bound to those same copies.
  const plusTheta=[...theta],minusTheta=[...theta];plusTheta[coordinate]=theta[coordinate]+IV54_H;minusTheta[coordinate]=theta[coordinate]-IV54_H;
  const plusTrace=generalizationTrace(),minusTrace=generalizationTrace();
  const plusEvaluation=evaluateGeneralization(plusTheta,data,record.outputs.capacity,plusTrace,'v3Plus'),minusEvaluation=evaluateGeneralization(minusTheta,data,record.outputs.capacity,minusTrace,'v3Minus');
  const difference=plusEvaluation.observedTrainHalfMSE-minusEvaluation.observedTrainHalfMSE,denominator=2*IV54_H,central=difference/denominator;
  return {stage,coordinate,h:IV54_H,theta,data,dataSteps:dataTrace.steps,plus:{theta:plusTheta,evaluation:plusEvaluation,steps:plusTrace.steps},minus:{theta:minusTheta,evaluation:minusEvaluation,steps:minusTrace.steps},difference,denominator,central,gradient:gradient[coordinate]};
}
