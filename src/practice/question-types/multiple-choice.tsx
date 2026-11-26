import {Check} from 'lucide-react';
import type {GrammarQuestion} from '../../grammar/schema';
export function MultipleChoice({question,order,value,checked,onChange}:{question:Extract<GrammarQuestion,{type:'multiple-choice'}>;order:string[];value?:string;checked:boolean;onChange:(id:string)=>void}){
 return <div className="grammar-choices" role="group" aria-label="Chọn một đáp án">{order.map((id,i)=>{const option=question.options.find(o=>o.id===id)!;return <button type="button" key={id} disabled={checked} aria-pressed={value===id} className={'grammar-choice'+(value===id?' chosen':'')+(checked&&id===question.correctOptionId?' right':'')+(checked&&value===id&&id!==question.correctOptionId?' wrong':'')} onClick={()=>onChange(id)}><span className="choice-letter" aria-hidden="true">{String.fromCharCode(65+i)}</span><span>{option.text}</span>{checked&&id===question.correctOptionId&&<Check size={19} aria-label="Đáp án đúng"/>}</button>;})}</div>;
}
