import {describe,it,expect} from 'vitest';
import {grammarBanks} from './fixtures';
import {normalize} from '../learning';
import {correctText,gradeQuestion} from '../practice/grading';
describe('foundation editorial regressions',()=>{
 it('has at least 36 context groups in the five priority lessons',()=>{
  for(const id of ['some-any','demonstratives','few-little','articles-the-zero','word-order']){
   const bank=grammarBanks.find(b=>b.lesson.id===id)!;
   expect(new Set(bank.questions.map(q=>q.variantGroupId)).size).toBeGreaterThanOrEqual(36);
  }
 });
 it('does not offer an adjective reading of open as an incorrect answer',()=>{
  const bank=grammarBanks.find(b=>b.lesson.id==='present-simple-verbs')!;const q=bank.questions.find(q=>q.id==='present-simple-verbs-mc-17')!;
  expect(q.prompt).toContain('open its doors');
 });
 it('tests the intended contrasts with context rather than only a/an or number',()=>{
  const some=grammarBanks.find(b=>b.lesson.id==='some-any')!;
  for(const q of some.questions.filter(q=>q.type==='multiple-choice')){if(q.type!=='multiple-choice')continue;expect(q.options.map(o=>o.text)).toContain('some');expect(q.options.map(o=>o.text)).toContain('any');expect(q.contextVi).toBeTruthy();}
  const demos=grammarBanks.find(b=>b.lesson.id==='demonstratives')!;
  for(const q of demos.questions.filter(q=>q.type==='multiple-choice')){if(q.type!=='multiple-choice')continue;expect(q.options.map(o=>o.text.toLowerCase()).sort()).toEqual(['that','these','this','those']);}
 });
 it('maps a negative transformation and short answer to the relevant rule',()=>{
  for(const [id,extra,rule] of [['have-has','extra2','r2'],['yes-no-questions','extra1','r2'],['yes-no-questions','extra2','r1'],['subject-object-pronouns','extra1','r2']]){
   const q=grammarBanks.find(b=>b.lesson.id===id)!.questions.find(q=>q.id===id+'-'+extra)!;expect(q.ruleId).toBe(id+'-'+rule);
  }
 });
 it('accepts an authored fronted time phrase in the word-order lesson',()=>{
  const q=grammarBanks.find(b=>b.lesson.id==='word-order')!.questions.find(q=>q.id==='word-order-review-1-order')!;
  if(q.type!=='sentence-order')throw new Error('Missing ordering fixture');
  expect(q.acceptedOrders).toHaveLength(2);expect(gradeQuestion(q,{tokenIds:q.acceptedOrders[1]})).toBe(true);
 });
 it('keeps generated ordering answers consistent with the matching completion context',()=>{
  for(const bank of grammarBanks)for(const q of bank.questions.filter(q=>q.type==='sentence-order')){
   const mc=bank.questions.find(other=>other.type==='multiple-choice'&&other.variantGroupId===q.variantGroupId);
   if(mc&&mc.type==='multiple-choice')expect(normalize(correctText(q))).toBe(normalize(mc.completedSentence));
  }
 });
});
