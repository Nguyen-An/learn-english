import type {GrammarQuestion} from '../grammar/schema';
import {normalize} from '../learning';
export type PracticeAnswer={optionId?:string;tokenIds?:string[]};
export function orderText(q:Extract<GrammarQuestion,{type:'sentence-order'}>,ids:string[]){return ids.map(id=>q.tokens.find(t=>t.id===id)?.text??'').join(' ').replace(/\s+([,;:])/g,'$1');}
export function correctText(q:GrammarQuestion){return q.type==='multiple-choice'?q.completedSentence:orderText(q,q.acceptedOrders[0])+q.punctuation;}
export function answerText(q:GrammarQuestion,answer:PracticeAnswer){return q.type==='multiple-choice'?q.options.find(o=>o.id===answer.optionId)?.text??'':orderText(q,answer.tokenIds??[]);}
export function canGrade(q:GrammarQuestion,answer:PracticeAnswer){return q.type==='multiple-choice'?q.options.some(o=>o.id===answer.optionId):(answer.tokenIds?.length===q.tokens.length&&new Set(answer.tokenIds).size===q.tokens.length&&answer.tokenIds.every(id=>q.tokens.some(t=>t.id===id)));}
export function gradeQuestion(q:GrammarQuestion,answer:PracticeAnswer){
 if(!canGrade(q,answer))return false;
 if(q.type==='multiple-choice')return q.correctOptionId===answer.optionId;
 // Identical words can exchange physical tiles without becoming a different sentence.
 const actual=normalize(orderText(q,answer.tokenIds!));
 return q.acceptedOrders.some(order=>normalize(orderText(q,order))===actual);
}
