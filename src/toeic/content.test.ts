import {describe,it,expect} from 'vitest';
import {toeicBanks} from './fixtures';
import {stages,units,groupSummaries} from './content';
import {validateToeic} from './schema';
import {grammarLessons} from '../grammar/content';
import {selectGroups,diagnosticGroups,optionOrders,stageSuggestion,summarizeToeic,type ToeicResult} from './selection';
const grammarIds=new Set(grammarLessons.map(l=>l.id));
describe('TOEIC curriculum and assessment integrity',()=>{
 it('covers all branches and Parts with source evidence and valid grammar references',()=>{
  expect(stages.map(s=>units.filter(u=>u.stageId===s.id).length)).toEqual([8,8,0,0,0]);
  expect(()=>validateToeic(stages,toeicBanks,grammarIds)).not.toThrow();
  expect(new Set(groupSummaries.map(g=>g.part))).toEqual(new Set([1,2,3,4,5,6,7]));
  expect(toeicBanks.reduce((n,b)=>n+b.groups.reduce((s,g)=>s+g.questions.length,0),0)).toBe(1272);
  for(const b of toeicBanks){expect(b.unit.vocabulary.length).toBeGreaterThanOrEqual(15);expect(b.groups.some(g=>g.part<=4)).toBe(true);expect(b.groups.some(g=>g.part>=5)).toBe(true);}
 });
 it('rejects missing audio and fabricated evidence before publication',()=>{
  const bad=structuredClone(toeicBanks);const listening=bad[0].groups.find(g=>g.audio)!;delete listening.audio;
  expect(()=>validateToeic(stages,bad,grammarIds)).toThrow('Missing listening audio');
  const wrong=structuredClone(toeicBanks);wrong[0].groups[0].questions[0].evidence[0].quote='This evidence does not exist.';
  expect(()=>validateToeic(stages,wrong,grammarIds)).toThrow('Untraceable evidence');
 });
 it('preserves spoken choice order and varies the correct letter in listening',()=>{
  const listening=toeicBanks.flatMap(b=>b.groups).filter(g=>g.part<=2);const orders=optionOrders(listening);
  const positions=new Set<number>();for(const g of listening){const q=g.questions[0];expect(orders[q.id]).toEqual(q.options.map(o=>o.id));positions.add(q.options.findIndex(o=>o.id===q.correctOptionId));q.options.forEach((o,i)=>expect(g.audio!.transcript).toContain(String.fromCharCode(65+i)+'. '+o.text));}
  expect(positions.size).toBe(4);
 });
 it('keeps whole passages, excludes drafts and avoids duplicated content and patterns',()=>{
  const draft={...groupSummaries[0],id:'draft',status:'draft' as const};
  const deck=selectGroups([...groupSummaries,draft],30,{stageId:'building'},new Map());
  expect(deck.every(g=>g.status==='ready'&&g.stageId==='building')).toBe(true);
  expect(deck.reduce((n,g)=>n+g.questionCount,0)).toBeLessThanOrEqual(30);
  const keys=deck.flatMap(g=>[g.contextFamilyId,...g.patternFamilies]);expect(new Set(keys).size).toBe(keys.length);
  const single=groupSummaries.find(g=>g.part===6)!;
  expect(selectGroups([single],1,{},new Map())).toEqual([single]);
  expect(selectGroups(groupSummaries,10,{stageId:'missing'},new Map())).toEqual([]);
 });
 it('uses fresh families in subsequent practice where capacity permits',()=>{
  const history=new Map<string,number>();const first=selectGroups(groupSummaries,10,{part:5},history);const second=selectGroups(groupSummaries,10,{part:5},history);
  expect(second.every(g=>!first.some(f=>f.contextFamilyId===g.contextFamilyId))).toBe(true);
 });
 it('samples listening and reading from different checkpoint contexts at each stage',()=>{
  const selected=diagnosticGroups(groupSummaries,stages.map(s=>s.id));
  expect(selected).toHaveLength(4);expect(selected.reduce((n,g)=>n+g.questionCount,0)).toBe(12);
  expect(new Set(selected.map(g=>g.contextFamilyId)).size).toBe(selected.length);
  for(const s of stages.filter(s=>s.availability==='open')){const section=selected.filter(g=>g.stageId===s.id);expect(section.some(g=>g.part<=4)).toBe(true);expect(section.some(g=>g.part>=5)).toBe(true);}
 });
 it('reports unanswered items separately and does not suggest a stage without enough answers',()=>{
  const ids=diagnosticGroups(groupSummaries,stages.map(s=>s.id)).map(g=>g.id);
  const groups=ids.map(id=>toeicBanks.flatMap(b=>b.groups).find(g=>g.id===id)!);
  const result:ToeicResult={groups,answers:{},elapsed:10,mode:'timed',diagnostic:true,expired:false};
  expect(summarizeToeic(result).unanswered).toBe(12);expect(stageSuggestion(result,stages.map(s=>s.id))).toBeNull();
  result.answers=Object.fromEntries(groups.flatMap(g=>g.questions.map(q=>[q.id,q.correctOptionId])));
  expect(stageSuggestion(result,stages.map(s=>s.id))).toBe('building');
  expect(summarizeToeic(result).correct).toBe(12);
 });
});
