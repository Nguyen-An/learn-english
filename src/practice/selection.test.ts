import {describe,it,expect} from 'vitest';
import {grammarBanks as banks} from '../grammar/fixtures';
import {createGrammarQuiz,questionCapacity,grammarHistory,grammarContextHistory} from './selection';
import {gradeQuestion} from './grading';
const topic=banks.filter(b=>b.lesson.topicId==='prepositions');
describe('grammar question selection',()=>{
 it('balances lessons and question types and does not mutate content',()=>{
  const snapshot=JSON.stringify(topic);const quiz=createGrammarQuiz(topic,20,'mixed',new Map());
  expect(quiz).toHaveLength(20);expect(quiz.filter(e=>e.question.type==='sentence-order')).toHaveLength(6);
  for(const bank of topic)expect(quiz.filter(e=>e.question.lessonId===bank.lesson.id)).toHaveLength(4);
  expect(new Set(quiz.map(e=>e.question.variantGroupId)).size).toBe(20);
  expect(JSON.stringify(topic)).toBe(snapshot);
 });
 it('uses unseen questions in repeated single-format sessions where available',()=>{
  const history=new Map<string,number>();const first=createGrammarQuiz([topic[0]],10,'multiple-choice',history);const second=createGrammarQuiz([topic[0]],10,'multiple-choice',history);
  expect(second.every(e=>!first.some(f=>f.question.id===e.question.id))).toBe(true);
  expect(questionCapacity([topic[0]],'sentence-order')).toBe(10);
  expect(createGrammarQuiz([topic[0]],20,'sentence-order',new Map())).toHaveLength(10);
 });
 it('avoids near variants in the same quiz and falls back to available types',()=>{
  const bank=structuredClone(topic[0]);bank.questions=bank.questions.slice(0,3);bank.questions[1].variantGroupId=bank.questions[0].variantGroupId;
  const quiz=createGrammarQuiz([bank],10,'mixed',new Map());expect(quiz).toHaveLength(2);expect(new Set(quiz.map(e=>e.question.variantGroupId)).size).toBe(2);
  expect(()=>createGrammarQuiz(topic,0,'mixed')).toThrow();
 });
 it('retries wrong skills with fresh questions and marks unavoidable repeats',()=>{
  const bank=topic[0];const first=createGrammarQuiz([bank],5,'mixed',new Map());const wrong=first.slice(0,2);
  const retry=createGrammarQuiz([bank],2,'mixed',new Map(),{skillIds:[...new Set(wrong.map(e=>e.question.skillId))],previousIds:first.map(e=>e.question.id)});
  expect(retry).toHaveLength(2);expect(retry.every(e=>wrong.some(w=>w.question.skillId===e.question.skillId))).toBe(true);expect(retry.every(e=>!first.some(f=>f.question.id===e.question.id))).toBe(true);
  const tiny={...bank,questions:[bank.questions[0]]};const repeated=createGrammarQuiz([tiny],1,'multiple-choice',new Map(),{skillIds:[tiny.questions[0].skillId],previousIds:[tiny.questions[0].id]});expect(repeated[0].repeated).toBe(true);
 });
 it('avoids contexts across exercise formats and marks a reused context on retry',()=>{
  grammarHistory.clear();grammarContextHistory.clear();
  const bank=banks.find(b=>b.lesson.id==='noun-plurals')!;
  const first=createGrammarQuiz([bank],5,'multiple-choice');const second=createGrammarQuiz([bank],5,'sentence-choice');
  expect(second.every(e=>!first.some(f=>f.question.variantGroupId===e.question.variantGroupId))).toBe(true);
  const q=bank.questions.find(q=>q.type==='multiple-choice')!;
  const variant=bank.questions.find(v=>v.type==='sentence-choice'&&v.variantGroupId===q.variantGroupId)!;
  const retry=createGrammarQuiz([{...bank,questions:[q,variant]}],1,'sentence-choice',new Map(),{skillIds:[q.skillId],previousIds:[q.id]});
  expect(retry[0].repeated).toBe(true);
 });
 it('handles repeated identical words and rejects incomplete or duplicate-token submissions',()=>{
  const q={id:'q',lessonId:'l',skillId:'s',ruleId:'r',variantGroupId:'v',difficulty:1,type:'sentence-order' as const,prompt:'Order',translationVi:'Tôi thấy con mèo và con chó.',tokens:[{id:'a',text:'I saw'},{id:'b',text:'the'},{id:'c',text:'cat and'},{id:'d',text:'the'},{id:'e',text:'dog'}],acceptedOrders:[['a','b','c','d','e']],punctuation:'.' as const,explanationVi:'Two identical articles.'};
  expect(gradeQuestion(q,{tokenIds:['a','d','c','b','e']})).toBe(true);
  expect(gradeQuestion(q,{tokenIds:['a','b','c','b','e']})).toBe(false);
  expect(gradeQuestion(q,{tokenIds:['a','b']})).toBe(false);
 });
});
