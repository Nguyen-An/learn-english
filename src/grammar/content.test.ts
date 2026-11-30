import {describe,it,expect} from 'vitest';
import {grammarBanks as banks} from './fixtures';
import {grammarTopics,grammarLessons,practiceSets,loadGrammarBank} from './content';
import {validateGrammar} from './schema';
import {gradeQuestion,correctText} from '../practice/grading';
describe('grammar curriculum',()=>{
 it('includes the foundation, communication and extension curriculum',()=>{
  expect(grammarTopics).toHaveLength(15);expect(banks).toHaveLength(77);
  expect(()=>validateGrammar(grammarTopics,banks)).not.toThrow();
  expect(banks.filter(b=>b.lesson.level==='B1').length).toBeGreaterThan(10);
  for(const topic of grammarTopics)expect(banks.some(b=>b.lesson.topicId===topic.id)).toBe(true);
  for(const bank of banks){expect(bank.questions.length).toBeGreaterThanOrEqual(40);
   if(bank.lesson.prerequisiteLessonIds.length||bank.questions.some(q=>q.type==='sentence-choice')){expect(bank.questions.length).toBeGreaterThanOrEqual(60);expect(new Set(bank.questions.map(q=>q.variantGroupId)).size).toBeGreaterThanOrEqual(18);}
   for(const rule of bank.lesson.rules)expect(bank.questions.some(q=>q.ruleId===rule.id)).toBe(true);
   for(const id of bank.lesson.prerequisiteLessonIds)expect(banks.some(b=>b.lesson.id===id)).toBe(true);
  }
 });
 it('accepts all canonical answers and declared sentence alternatives without placeholders',()=>{
  for(const {questions} of banks)for(const q of questions){
   expect(q.explanationVi).not.toMatch(/undefined|\{\{/);
   expect(correctText(q)).not.toContain('_____');
   if('options' in q){
    expect(gradeQuestion(q,{optionId:q.correctOptionId,...(q.type==='error-correction'?{segmentId:q.errorSegmentId}:{})})).toBe(true);
    for(const option of q.options.filter(o=>o.id!==q.correctOptionId))expect(gradeQuestion(q,{optionId:option.id,...(q.type==='error-correction'?{segmentId:q.errorSegmentId}:{})})).toBe(false);
   }else if('tokens' in q){for(const order of q.acceptedOrders)expect(gradeQuestion(q,{tokenIds:order})).toBe(true);}
   else expect(gradeQuestion(q,{pairs:Object.fromEntries(q.pairs.map(p=>[p.id,p.id]))})).toBe(true);
  }
 });
 it('keeps the manifest and curated sets valid',()=>{
  expect(grammarLessons).toHaveLength(banks.length);
  for(const {lesson,questions} of banks){const summary=grammarLessons.find(l=>l.id===lesson.id)!;expect(summary.title).toBe(lesson.title);expect(summary.questionCount).toBe(questions.length);}
  for(const set of practiceSets)for(const id of set.lessonIds)expect(banks.some(b=>b.lesson.id===id)).toBe(true);
 });
 it('loads content on demand and rejects missing references and broken permutations',async()=>{
  expect((await loadGrammarBank('time-prepositions')).questions).toHaveLength(40);
  await expect(loadGrammarBank('missing')).rejects.toThrow();
  const broken=structuredClone(banks);broken[0].questions[0].ruleId='missing';expect(()=>validateGrammar(grammarTopics,broken)).toThrow('reference');
  const brokenOrder=structuredClone(banks);const q=brokenOrder[0].questions.find(q=>q.type==='sentence-order')!;
  if(q.type==='sentence-order')q.acceptedOrders[0]=q.acceptedOrders[0].slice(1);
  expect(()=>validateGrammar(grammarTopics,brokenOrder)).toThrow('permutation');
 });
});
