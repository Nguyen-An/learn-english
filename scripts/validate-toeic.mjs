import {validateGuidedCourse} from './guided-course.mjs';
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {stageSchema,groupSchema,unitBankSchema,unitSummarySchema,groupSummarySchema,validateToeic} from '../src/toeic/schema.ts';
const root=path.resolve(import.meta.dirname,'..'),base=path.join(root,'content/toeic');
const read=name=>JSON.parse(fs.readFileSync(path.join(base,name),'utf8'));
const stages=read('stages.json').map(s=>stageSchema.parse(s));
const banks=fs.readdirSync(path.join(base,'units')).filter(f=>f.endsWith('.json')).map(f=>unitBankSchema.parse(read('units/'+f)));
const grammarIds=new Set(JSON.parse(fs.readFileSync(path.join(root,'content/grammar/manifest.json'))).map(l=>l.id));
validateToeic(stages,banks,grammarIds);
const summaries=read('manifest.json').map(s=>unitSummarySchema.parse(s)),groups=read('groups.json').map(s=>groupSummarySchema.parse(s));
if(banks.length!==summaries.length||banks.reduce((n,b)=>n+b.groups.length,0)!==groups.length)throw new Error('Stale TOEIC manifest');
const assets=read('audio-assets.json');const audioManifest=read('audio-manifest.json');
for(const bank of banks){
 const {unit,groups:actual}=bank;const summary=summaries.find(s=>s.id===unit.id);
 const {vocabulary,strategies,...metadata}=unit;
 const expected={...metadata,vocabularyCount:vocabulary.length,questionCount:actual.filter(g=>g.status==='ready').reduce((n,g)=>n+g.questions.length,0),groupCount:actual.filter(g=>g.status==='ready').length,parts:[...new Set(actual.filter(g=>g.status==='ready').map(g=>g.part))].sort()};
 if(JSON.stringify(expected)!==JSON.stringify(summary))throw new Error(`Stale TOEIC unit summary: ${unit.id}`);
 for(const g of actual){
  const {id,unitId,stageId,part,status,role,contextFamilyId,patternFamilies,seconds,difficulty,questions}=g;
  const expectedGroup={id,unitId,stageId,part,status,role,contextFamilyId,patternFamilies,seconds,difficulty,questionCount:questions.length,skills:[...new Set(questions.map(q=>q.skill))]};
  if(JSON.stringify(expectedGroup)!==JSON.stringify(groups.find(s=>s.id===id)))throw new Error(`Stale TOEIC group summary: ${id}`);
  if(g.status!=='ready')continue;
  if(g.image&&!fs.existsSync(path.join(root,'public',g.image.src)))throw new Error(`Missing image: ${id}`);
  if(g.audio){
   const asset=assets[id],spec=audioManifest.find(a=>a.id===id);const file=path.join(root,'public',g.audio.src);
   if(!asset||!spec||!fs.existsSync(file)||fs.statSync(file).size<1000)throw new Error(`Missing TOEIC audio: ${id}`);
   if(asset.src!==g.audio.src||JSON.stringify(asset.turns)!==JSON.stringify(g.audio.turns)||JSON.stringify(spec.turns)!==JSON.stringify(g.audio.turns))throw new Error(`Audio script mismatch: ${id}`);
   if(createHash('sha256').update(fs.readFileSync(file)).digest('hex')!==asset.sha256)throw new Error(`Audio hash mismatch: ${id}`);
   if(g.part<=2)for(const [i,o] of g.questions[0].options.entries())if(!g.audio.transcript.includes(String.fromCharCode(65+i)+'. '+o.text))throw new Error(`Spoken option order mismatch: ${id}`);
  }
 }
}
console.log(`TOEIC OK: ${stages.length} learning branches, ${banks.length} units, ${groups.reduce((n,g)=>n+g.questionCount,0)} questions, ${audioManifest.length} audio files.`);

const guided=validateGuidedCourse(read('source/guided-course.json'),banks,stages,grammarIds);
for(const l of guided.lessons)if(JSON.stringify(l)!==JSON.stringify(read('lessons/'+l.id+'.json')))throw new Error('Stale guided lesson '+l.id);
if(JSON.stringify(guided.units)!==JSON.stringify(read('learning-units.json')))throw new Error('Stale learning units');
const expectedLessons=guided.lessons.map(({id,unitId,stageId,version,order,title,objective,minutes,vocabulary,practice})=>({id,unitId,stageId,version,order,title,objective,minutes,coreWordCount:vocabulary.filter(w=>w.kind==='core').length,practiceCount:guided.count(practice)}));
if(JSON.stringify(expectedLessons)!==JSON.stringify(read('lesson-manifest.json')))throw new Error('Stale lesson manifest');
console.log(`Guided TOEIC OK: ${guided.lessons.length} lessons, ${guided.units.length} reviews.`);

for(const sourceGroup of read('source/guided-listening.json')){const expected=groupSchema.parse(sourceGroup),actual=banks.flatMap(b=>b.groups).find(g=>g.id===expected.id);if(JSON.stringify(expected)!==JSON.stringify(actual))throw new Error('Stale guided listening source '+expected.id);}
