import type {GrammarQuestion} from '../grammar/schema';
import {normalize} from '../learning';
export type PracticeAnswer={optionId?:string;tokenIds?:string[];segmentId?:string;pairs?:Record<string,string>};
export type OrderingQuestion=Extract<GrammarQuestion,{type:'sentence-order'|'sentence-transform'}>;
export function orderText(q:OrderingQuestion,ids:string[]){return ids.map(id=>q.tokens.find(t=>t.id===id)?.text??'').join(' ').replace(/\s+([,;:])/g,'$1');}
export function correctText(q:GrammarQuestion):string{
 if('options' in q)return q.completedSentence;
 if('tokens' in q)return orderText(q,q.acceptedOrders[0])+q.punctuation;
 return q.pairs.map(p=>`${p.left} ${p.right}`).join('\n');
}
export function answerText(q:GrammarQuestion,answer:PracticeAnswer):string{
 if('options' in q){const option=q.options.find(o=>o.id===answer.optionId)?.text??'';return q.type==='error-correction'?`${q.segments.find(s=>s.id===answer.segmentId)?.text??''} → ${option}`:option;}
 if('tokens' in q)return orderText(q,answer.tokenIds??[]);
 return q.pairs.map(p=>`${p.left} → ${q.pairs.find(r=>r.id===answer.pairs?.[p.id])?.right??'Chưa ghép'}`).join('\n');
}
export function canGrade(q:GrammarQuestion,answer:PracticeAnswer):boolean{
 if('options' in q)return q.options.some(o=>o.id===answer.optionId)&&(q.type!=='error-correction'||q.segments.some(s=>s.id===answer.segmentId));
 if('tokens' in q)return answer.tokenIds?.length===q.tokens.length&&new Set(answer.tokenIds).size===q.tokens.length&&answer.tokenIds.every(id=>q.tokens.some(t=>t.id===id));
 const pairs=answer.pairs??{};return Object.keys(pairs).length===q.pairs.length&&new Set(Object.values(pairs)).size===q.pairs.length&&q.pairs.every(p=>q.pairs.some(r=>r.id===pairs[p.id]));
}
export function gradeQuestion(q:GrammarQuestion,answer:PracticeAnswer):boolean{
 if(!canGrade(q,answer))return false;
 if('options' in q)return q.correctOptionId===answer.optionId&&(q.type!=='error-correction'||q.errorSegmentId===answer.segmentId);
 if('tokens' in q){
  const actual=normalize(orderText(q,answer.tokenIds!));
  return q.acceptedOrders.some(order=>normalize(orderText(q,order))===actual);
 }
 return q.pairs.every(p=>answer.pairs?.[p.id]===p.id);
}
