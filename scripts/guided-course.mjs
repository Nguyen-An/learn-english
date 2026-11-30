import fs from 'node:fs';
import path from 'node:path';
import {learningLessonSchema,learningUnitSchema} from '../src/toeic/learning-schema.ts';
export function validateGuidedCourse(source,banks,stages,grammarIds){
 const units=source.units.map(u=>learningUnitSchema.parse(u)),lessons=source.lessons.map(l=>learningLessonSchema.parse(l));
 const groups=new Map(banks.flatMap(b=>b.groups).map(g=>[g.id,g]));
 const fail=message=>{throw new Error('Guided TOEIC: '+message);};
 const ids=new Set();for(const item of [...units,...lessons]){if(ids.has(item.id))fail('Duplicate '+item.id);ids.add(item.id);if(!stages.some(s=>s.id===item.stageId&&s.availability==='open'))fail('Locked stage '+item.id);}
 const count=activities=>activities.reduce((n,a)=>n+(a.type==='authored'?a.questions.length:groups.get(a.groupId)?.questions.length??0),0);
 const families=activities=>activities.map(a=>a.type==='authored'?a.contextFamilyId:groups.get(a.groupId)?.contextFamilyId);
 function activitiesCheck(activities){for(const a of activities){if(a.type==='reference'){const g=groups.get(a.groupId);if(!g||g.status!=='ready'||!stages.some(s=>s.id===g.stageId&&s.availability==='open'))fail('Unavailable reference '+a.groupId);}else for(const q of a.questions){if(new Set(q.options.map(o=>o.id)).size!==q.options.length||!q.options.some(o=>o.id===q.correctOptionId))fail('Invalid answer '+q.id);if(!a.source.includes(q.evidence))fail('Evidence missing '+q.id);}}}
 for(const u of units){if(u.isStageReview?u.lessonIds.length!==0:u.lessonIds.length!==3)fail('Lesson count '+u.id);for(const id of u.lessonIds){if(!lessons.some(l=>l.id===id&&l.unitId===u.id&&l.stageId===u.stageId))fail('Missing lesson '+id);}activitiesCheck(u.review);if(count(u.review)<6||count(u.review)>15)fail('Review size '+u.id);const taught=lessons.filter(l=>l.unitId===u.id).flatMap(l=>families([...l.guided,...l.practice]));if(families(u.review).some(f=>taught.includes(f)))fail('Review repeats taught context '+u.id);}
 for(const l of lessons){if(!units.some(u=>u.id===l.unitId&&u.lessonIds.includes(l.id)))fail('Orphan '+l.id);if(l.vocabulary.length<5||l.vocabulary.length>8)fail('Vocabulary size '+l.id);if(l.grammarLessonIds.some(id=>!grammarIds.has(id)))fail('Unknown grammar '+l.id);activitiesCheck([...l.guided,...l.practice]);if(count(l.guided)<2||count(l.guided)>3||count(l.practice)<5||count(l.practice)>8)fail('Practice size '+l.id);if(families(l.guided).some(f=>families(l.practice).includes(f)))fail('Guided/practice overlap '+l.id);
  for(const w of l.vocabulary){if(!w.example.toLowerCase().includes(w.term.toLowerCase()))fail('Missing word example '+w.term);for(const id of w.sourceIds){const text=id.startsWith('example-')?l.examples[Number(id.slice(8))-1]?.text:[...l.guided,...l.practice].find(a=>a.id===id&&a.type==='authored')?.solution;if(!text||!text.toLowerCase().includes(w.term.toLowerCase()))fail('Missing vocabulary context '+l.id+' '+w.term);}if(w.kind==='review'&&!lessons.some(x=>x.id===w.introducedIn&&x.vocabulary.some(v=>v.term.toLowerCase()===w.term.toLowerCase())))fail('Missing word origin '+w.term);}
 }
 return {units,lessons,count};
}
export function generateGuidedCourse(base,banks,stages,grammarIds){
 const source=JSON.parse(fs.readFileSync(path.join(base,'source/guided-course.json'),'utf8'));
 const {units,lessons,count}=validateGuidedCourse(source,banks,stages,grammarIds);
 const write=(p,data)=>fs.writeFileSync(path.join(base,p),JSON.stringify(data,null,2)+'\n');
 fs.mkdirSync(path.join(base,'lessons'),{recursive:true});
 for(const l of lessons)write('lessons/'+l.id+'.json',l);
 write('lesson-manifest.json',lessons.map(({id,unitId,stageId,version,order,title,objective,minutes,vocabulary,practice})=>({id,unitId,stageId,version,order,title,objective,minutes,coreWordCount:vocabulary.filter(w=>w.kind==='core').length,practiceCount:count(practice)})));
 write('learning-units.json',units);
 for(const u of units){const bank=banks.find(b=>b.unit.id===u.id);if(!bank)throw new Error('Unknown unit '+u.id);const words=new Map(lessons.filter(l=>l.unitId===u.id).flatMap(l=>l.vocabulary).map(w=>[w.term.toLowerCase(),{term:w.term,meaningVi:w.meaningVi,example:w.example}]));Object.assign(bank.unit,{title:u.title,description:u.description,order:u.order,objectives:[u.objective,'Tự luyện rồi xem lại lời giải và bằng chứng.'],...(words.size?{vocabulary:[...words.values()]}:{})});}
}
