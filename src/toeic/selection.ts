import {canAccessStage} from './access';
import {shuffle} from '../learning';
import type {GroupSummary,ToeicGroup,Skill} from './schema';
export type ToeicFilter={stageId?:string;unitId?:string;part?:number;skill?:Skill;role?:'lesson'|'checkpoint'|'all'};
export const toeicHistory=new Map<string,number>();
export function filterGroups(groups:GroupSummary[],filter:ToeicFilter){return groups.filter(g=>g.status==='ready'&&canAccessStage(g.stageId)&&(!filter.stageId||g.stageId===filter.stageId)&&(!filter.unitId||g.unitId===filter.unitId)&&(!filter.part||g.part===filter.part)&&(!filter.skill||g.skills.includes(filter.skill))&&(!filter.role||filter.role==='all'||g.role===filter.role));}
export function selectGroups(groups:GroupSummary[],budget:number,filter:ToeicFilter={},history=toeicHistory){
 if(!Number.isInteger(budget)||budget<1)throw new Error('Invalid TOEIC question budget');
 const keys=(g:GroupSummary)=>[g.contextFamilyId,...(g.patternFamilies??[])];
 const pool=shuffle(filterGroups(groups,filter));const selected:GroupSummary[]=[];const families=new Set<string>();const parts=new Map<number,number>();const stageCounts=new Map<string,number>();let count=0;
 while(pool.length){
  const eligible=pool.filter(g=>keys(g).every(key=>!families.has(key))&&g.questionCount<=budget-count);
  if(!eligible.length)break;
  eligible.sort((a,b)=>(history.get(a.contextFamilyId)??0)-(history.get(b.contextFamilyId)??0)||(parts.get(a.part)??0)-(parts.get(b.part)??0)||(stageCounts.get(a.stageId)??0)-(stageCounts.get(b.stageId)??0));
  const next=eligible[0];selected.push(next);keys(next).forEach(key=>families.add(key));count+=next.questionCount;parts.set(next.part,(parts.get(next.part)??0)+next.questionCount);stageCounts.set(next.stageId,(stageCounts.get(next.stageId)??0)+next.questionCount);pool.splice(pool.indexOf(next),1);
 }
 // Preserve a whole passage even when the chosen budget is smaller than its question group.
 if(!selected.length){const first=pool.filter(g=>keys(g).every(key=>!families.has(key))).sort((a,b)=>a.questionCount-b.questionCount)[0];if(first)selected.push(first);}
 selected.forEach(g=>history.set(g.contextFamilyId,(history.get(g.contextFamilyId)??0)+1));
 return selected;
}
export function diagnosticGroups(groups:GroupSummary[],stageIds:string[]){
 const selected:GroupSummary[]=[];const seen=new Set<string>();
 for(const id of stageIds.filter(canAccessStage)){
  const pool=shuffle(groups.filter(g=>g.stageId===id&&g.status==='ready'&&canAccessStage(g.stageId)&&g.role==='checkpoint')).sort((a,b)=>(toeicHistory.get(a.contextFamilyId)??0)-(toeicHistory.get(b.contextFamilyId)??0));
  for(const listening of [true,false]){const next=pool.find(g=>(g.part<=4)===listening&&!seen.has(g.contextFamilyId));if(next){selected.push(next);seen.add(next.contextFamilyId);toeicHistory.set(next.contextFamilyId,(toeicHistory.get(next.contextFamilyId)??0)+1);}}
 }
 return selected;
}
export function optionOrders(groups:ToeicGroup[]){return Object.fromEntries(groups.flatMap(g=>g.questions.map(q=>[q.id,g.part<=2?q.options.map(o=>o.id):shuffle(q.options.map(o=>o.id))])));}
export type ToeicResult={groups:ToeicGroup[];answers:Record<string,string>;elapsed:number;mode:'learn'|'timed';diagnostic:boolean;expired:boolean};
let lastResult:ToeicResult|null=null;
export function saveToeicResult(value:ToeicResult){lastResult=value;}
export function getToeicResult(){return lastResult;}
export function summarizeToeic(result:ToeicResult){
 const rows=result.groups.flatMap(g=>g.questions.map(q=>({group:g,question:q,answer:result.answers[q.id],correct:result.answers[q.id]===q.correctOptionId})));
 const bySkill=Object.fromEntries([...new Set(rows.map(r=>r.question.skill))].map(skill=>{const values=rows.filter(r=>r.question.skill===skill);return [skill,{correct:values.filter(r=>r.correct).length,total:values.length}];}));
 const byPart=Object.fromEntries([...new Set(rows.map(r=>r.group.part))].map(part=>{const values=rows.filter(r=>r.group.part===part);return [part,{correct:values.filter(r=>r.correct).length,total:values.length}];}));
 return {rows,bySkill,byPart,correct:rows.filter(r=>r.correct).length,total:rows.length,unanswered:rows.filter(r=>!r.answer).length};
}
export function stageSuggestion(result:ToeicResult,stageIds:string[]){
 if(!result.diagnostic)return null;
 const rows=summarizeToeic(result).rows.filter(r=>canAccessStage(r.group.stageId));
 stageIds=stageIds.filter(canAccessStage);
 for(const id of stageIds.filter(canAccessStage)){const entries=rows.filter(r=>r.group.stageId===id);if(entries.filter(r=>r.answer&&r.group.part<=4).length<3||entries.filter(r=>r.answer&&r.group.part>=5).length<3)return null;const listening=entries.filter(r=>r.group.part<=4),reading=entries.filter(r=>r.group.part>=5);if([listening,reading].some(a=>a.filter(r=>r.correct).length/a.length<.7))return id;}
 return stageIds.at(-1)??null;
}
