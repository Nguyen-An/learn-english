import type {GrammarBank,GrammarQuestion,GrammarRule} from '../grammar/schema';
import {shuffle} from '../learning';
export type PracticeMode='mixed'|GrammarQuestion['type'];
export const modeLabels:Record<PracticeMode,string>={mixed:'Kết hợp','multiple-choice':'Chọn đáp án','sentence-order':'Xếp câu','sentence-choice':'Chọn câu đúng',dialogue:'Hội thoại','error-correction':'Tìm và sửa lỗi','pair-match':'Ghép vế câu','sentence-transform':'Biến đổi câu'};
export type PracticeEntry={question:GrammarQuestion;rule:GrammarRule;lessonTitle:string;repeated:boolean;optionOrder:string[];tokenOrder:string[]};
export const grammarHistory=new Map<string,number>();
export const grammarContextHistory=new Map<string,number>();
const isOrder=(q:GrammarQuestion)=>'tokens' in q;
export function questionCapacity(banks:GrammarBank[],mode:PracticeMode){return new Set(banks.flatMap(b=>b.questions).filter(q=>mode==='mixed'||q.type===mode).map(q=>q.variantGroupId)).size;}
export function createGrammarQuiz(banks:GrammarBank[],count:number,mode:PracticeMode,history:Map<string,number>=grammarHistory,filter?:{skillIds:string[];previousIds:string[]}):PracticeEntry[]{
 if(!Number.isInteger(count)||count<1)throw new Error('Invalid grammar count');
 const pool=shuffle(banks.flatMap(bank=>bank.questions.filter(q=>(mode==='mixed'||q.type===mode)&&(!filter||filter.skillIds.includes(q.skillId))).map(question=>({question,rule:bank.lesson.rules.find(r=>r.id===question.ruleId)!,lessonTitle:bank.lesson.title}))));
 const previousGroups=new Set(banks.flatMap(b=>b.questions).filter(q=>filter?.previousIds.includes(q.id)).map(q=>q.variantGroupId));
 const target=Math.min(count,new Set(pool.map(e=>e.question.variantGroupId)).size);
 const wantedOrder=mode==='mixed'?Math.round(target*.3):mode==='sentence-order'?target:0;
 const types=shuffle([...Array.from({length:wantedOrder},()=> 'sentence-order'),...Array.from({length:target-wantedOrder},()=> 'multiple-choice')]);
 const selected:PracticeEntry[]=[];const groups=new Set<string>();const bankCounts=new Map<string,number>();const skillCounts=new Map<string,number>();const typeCounts=new Map<string,number>();const difficultyCounts=new Map<number,number>();
 for(const [position,type] of types.entries()){
  let available=pool.filter(e=>!groups.has(e.question.variantGroupId));
  const requiredSkill=filter?.skillIds[position];
  if(requiredSkill&&available.some(e=>e.question.skillId===requiredSkill))available=available.filter(e=>e.question.skillId===requiredSkill);
  const fresh=filter?available.filter(e=>!previousGroups.has(e.question.variantGroupId)):available;
  const source=fresh.length?fresh:available;
  const preferred=source.filter(e=>type==='sentence-order'?isOrder(e.question):!isOrder(e.question));
  const candidates=preferred.length?preferred:source;
  candidates.sort((a,b)=>{
   const qa=a.question,qb=b.question;
   return Number(previousGroups.has(qa.variantGroupId))-Number(previousGroups.has(qb.variantGroupId))
    ||(bankCounts.get(qa.lessonId)??0)-(bankCounts.get(qb.lessonId)??0)
    ||(history===grammarHistory?(grammarContextHistory.get(qa.variantGroupId)??0)-(grammarContextHistory.get(qb.variantGroupId)??0):0)
    ||(history.get(qa.id)??0)-(history.get(qb.id)??0)
    ||(mode==='mixed'?(typeCounts.get(qa.type)??0)-(typeCounts.get(qb.type)??0):0)
    ||(skillCounts.get(qa.skillId)??0)-(skillCounts.get(qb.skillId)??0)
    ||((difficultyCounts.get(qa.difficulty)??0)/(qa.difficulty===3?1:2))-((difficultyCounts.get(qb.difficulty)??0)/(qb.difficulty===3?1:2))
;
  });
  const entry=candidates[0];if(!entry)break;const q=entry.question;
  groups.add(q.variantGroupId);bankCounts.set(q.lessonId,(bankCounts.get(q.lessonId)??0)+1);skillCounts.set(q.skillId,(skillCounts.get(q.skillId)??0)+1);
  typeCounts.set(q.type,(typeCounts.get(q.type)??0)+1);difficultyCounts.set(q.difficulty,(difficultyCounts.get(q.difficulty)??0)+1);
  selected.push({...entry,repeated:previousGroups.has(q.variantGroupId),optionOrder:'options' in q?shuffle(q.options.map(o=>o.id)):q.type==='pair-match'?shuffle(q.pairs.map(p=>p.id)):[],tokenOrder:'tokens' in q?shuffle(q.tokens.map(t=>t.id)):[]});
  history.set(q.id,(history.get(q.id)??0)+1);
  if(history===grammarHistory)grammarContextHistory.set(q.variantGroupId,(grammarContextHistory.get(q.variantGroupId)??0)+1);
 }
 return shuffle(selected);
}
