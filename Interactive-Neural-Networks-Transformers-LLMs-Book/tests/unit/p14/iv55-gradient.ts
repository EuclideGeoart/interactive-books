// SOURCE ONLY — actual helper packet construction; no authored import or endpoint ran.
import type { DefinedTextResult } from '../../../src/parts/p09/model/text';
import { evaluateTransfer,transferData,transferTrace } from '../../../src/parts/p14/model/transfer';
import { values } from '../p13/a_support';
export const IV55_H=2**-12;
export function actualIV55GradientPacket(record:DefinedTextResult,cohort:number,stage:number,coordinate:number){
 const key=(record.texts.cohortKeys as string[])[cohort],prefix=`${key}_stage_${stage}`;
 const weights=values(record,`${prefix}_Weights`).map(Number),gradient=values(record,`${prefix}_MathematicalGradient`).map(Number),mask=values(record,`${prefix}_Mask`).map(Number);
 const saved=values(record,'Data').map(Number),data=Array.from({length:8},(_,i)=>saved.slice(7*i,7*i+7)),dataTrace=transferTrace();
 transferData(dataTrace,'v3Data'); // Separate actual feature/target evidence, bound to the same saved central data.
 const plusWeights=[...weights],minusWeights=[...weights];plusWeights[coordinate]=weights[coordinate]+IV55_H;minusWeights[coordinate]=weights[coordinate]-IV55_H;
 const task=cohort===0?0:1,plusTrace=transferTrace(),minusTrace=transferTrace();
 const plusEvaluation=evaluateTransfer(plusWeights,data,task,mask,plusTrace,'v3Plus'),minusEvaluation=evaluateTransfer(minusWeights,data,task,mask,minusTrace,'v3Minus');
 const difference=plusEvaluation.trainHalfMSE-minusEvaluation.trainHalfMSE,denominator=2*IV55_H,central=difference/denominator;
 return {cohort,stage,coordinate,h:IV55_H,weights,data,dataSteps:dataTrace.steps,plus:{weights:plusWeights,evaluation:plusEvaluation,steps:plusTrace.steps},minus:{weights:minusWeights,evaluation:minusEvaluation,steps:minusTrace.steps},difference,denominator,central,gradient:gradient[coordinate]};
}
