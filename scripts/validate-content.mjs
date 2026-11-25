import fs from 'node:fs';
import path from 'node:path';
import { topicSchema, lessonSchema, summarySchema, validateCurriculum } from '../src/content-schema.ts';
const base=path.resolve(import.meta.dirname,'../content');
const read=name=>JSON.parse(fs.readFileSync(path.join(base,name),'utf8'));
const topics=read('topics.json').map(t=>topicSchema.parse(t));
const summaries=read('manifest.json').map(s=>summarySchema.parse(s));
const lessons=fs.readdirSync(path.join(base,'vocabulary')).filter(f=>f.endsWith('.json')).map(f=>lessonSchema.parse(read(`vocabulary/${f}`)));
validateCurriculum(topics,lessons);
if(lessons.length!==summaries.length)throw new Error('Stale manifest: lesson count mismatch');
for(const lesson of lessons){
  const summary=summaries.find(s=>s.id===lesson.id);
  const {items,questions,...metadata}=lesson;
  if(!summary||JSON.stringify(summary)!==JSON.stringify({...metadata,itemCount:items.length,questionCount:questions.length}))throw new Error(`Stale manifest: ${lesson.id}`);
}
console.log(`Content OK: ${topics.length} topics, ${lessons.length} lessons, ${lessons.reduce((s,l)=>s+l.items.length,0)} terms, ${lessons.reduce((s,l)=>s+l.questions.length,0)} questions.`);
