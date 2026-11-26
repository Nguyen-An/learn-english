import fs from 'node:fs';import path from 'node:path';import {grammarLessonSchema,grammarQuestionSchema,grammarTopicSchema,grammarSummarySchema,practiceSetSchema,validateGrammar} from '../src/grammar/schema.ts';
const base=path.resolve(import.meta.dirname,'../content/grammar');const read=f=>JSON.parse(fs.readFileSync(path.join(base,f),'utf8'));
const topics=read('topics.json').map(t=>grammarTopicSchema.parse(t));
const summaries=read('manifest.json').map(l=>grammarSummarySchema.parse(l));
const names=fs.readdirSync(path.join(base,'lessons')).filter(f=>f.endsWith('.json'));
const questionNames=fs.readdirSync(path.join(base,'questions')).filter(f=>f.endsWith('.json'));
if(names.length!==questionNames.length||names.some(f=>!questionNames.includes(f)))throw new Error('Mismatched grammar lesson/question files');
const banks=names.map(f=>({lesson:grammarLessonSchema.parse(read('lessons/'+f)),questions:read('questions/'+f).map(q=>grammarQuestionSchema.parse(q))}));
validateGrammar(topics,banks);if(banks.length!==summaries.length)throw new Error('Stale grammar manifest');
for(const {lesson,questions} of banks){const {objectives,rules,notes,...metadata}=lesson;const expected={...metadata,questionCount:questions.length,choiceCount:questions.filter(q=>q.type==='multiple-choice').length,orderCount:questions.filter(q=>q.type==='sentence-order').length,keywords:rules.map(r=>r.title)};if(JSON.stringify(expected)!==JSON.stringify(summaries.find(s=>s.id===lesson.id)))throw new Error(`Stale grammar summary: ${lesson.id}`);}
const sets=read('practice-sets.json').map(s=>practiceSetSchema.parse(s));if(new Set(sets.map(s=>s.id)).size!==sets.length)throw new Error('Duplicate practice set');
for(const set of sets)for(const id of set.lessonIds)if(!banks.some(b=>b.lesson.id===id))throw new Error(`Unknown practice set lesson: ${id}`);
console.log(`Grammar OK: ${topics.length} groups, ${banks.length} lessons, ${banks.reduce((n,b)=>n+b.questions.length,0)} questions.`);
