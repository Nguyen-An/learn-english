// @vitest-environment jsdom
import {afterEach,describe,it,expect} from 'vitest';
import {cleanup,render,screen,within} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {MemoryRouter} from 'react-router-dom';
import {grammarBanks} from '../grammar/fixtures';
import {GrammarSession} from './session';
import {gradeQuestion,canGrade} from './grading';
import type {GrammarQuestion} from '../grammar/schema';
const types=['sentence-choice','dialogue','error-correction','pair-match','sentence-transform'] as const;
afterEach(cleanup);
describe('additional touch exercises',()=>{
 it.each(types)('completes a %s exercise through the shared session',async type=>{
  const original=grammarBanks.find(b=>b.questions.some(q=>q.type===type))!;
  const question=original.questions.find(q=>q.type===type)!;
  const user=userEvent.setup();
  render(<MemoryRouter><GrammarSession banks={[{...original,questions:[question]}]} title="Bài mẫu" backTo="/grammar"/></MemoryRouter>);
  await user.click(screen.getByRole('button',{name:'Bắt đầu luyện'}));
  const submit=screen.getByRole('button',{name:'Kiểm tra'}) as HTMLButtonElement;
  expect(submit.disabled).toBe(true);
  if('options' in question){
   if(question.type==='error-correction'){
    const segments=within(screen.getByRole('group',{name:'Chọn phần sai'}));
    await user.click(segments.getAllByRole('button').find(b=>b.textContent===question.segments.find(s=>s.id===question.errorSegmentId)!.text)!);
   }
   const answer=question.options.find(o=>o.id===question.correctOptionId)!;
   await user.click(within(screen.getByRole('group',{name:'Chọn một đáp án'})).getAllByRole('button').find(b=>b.textContent?.slice(1)===answer.text)!);
  }else if('tokens' in question){
   for(const id of question.acceptedOrders[0])await user.click(within(screen.getByRole('group',{name:'Các mảnh để chọn'})).getAllByRole('button').find(b=>b.textContent===question.tokens.find(t=>t.id===id)!.text&&!b.hasAttribute('disabled'))!);
  }else{
   for(const pair of question.pairs){
    await user.click(within(screen.getByRole('group',{name:'Vế trái'})).getAllByRole('button').find(b=>b.textContent?.includes(pair.left))!);
    await user.click(within(screen.getByRole('group',{name:'Vế phải'})).getAllByRole('button').find(b=>b.textContent?.startsWith(pair.right))!);
   }
  }
  await user.click(submit);
  expect(screen.getAllByRole('status').some(el=>el.textContent?.includes('Chính xác!'))).toBe(true);
  await user.click(screen.getByRole('button',{name:'Xem kết quả'}));expect(screen.getByText('1/1')).toBeTruthy();
 });
 it('requires the erroneous segment as well as the replacement',()=>{
  const q=grammarBanks.flatMap(b=>b.questions).find(q=>q.type==='error-correction')!;
  if(q.type!=='error-correction')throw new Error('Missing fixture');
  expect(canGrade(q,{optionId:q.correctOptionId})).toBe(false);
  expect(gradeQuestion(q,{optionId:q.correctOptionId,segmentId:q.segments.find(s=>s.id!==q.errorSegmentId)!.id})).toBe(false);
 });
 it('rejects partial, duplicated, foreign and wrongly matched pairs',()=>{
  const q=grammarBanks.flatMap(b=>b.questions).find(q=>q.type==='pair-match') as Extract<GrammarQuestion,{type:'pair-match'}>;
  const correct=Object.fromEntries(q.pairs.map(p=>[p.id,p.id]));
  expect(gradeQuestion(q,{pairs:correct})).toBe(true);
  expect(canGrade(q,{pairs:{[q.pairs[0].id]:q.pairs[0].id}})).toBe(false);
  expect(canGrade(q,{pairs:Object.fromEntries(q.pairs.map(p=>[p.id,q.pairs[0].id]))})).toBe(false);
  expect(canGrade(q,{pairs:{...correct,unknown:'unknown'}})).toBe(false);
  expect(gradeQuestion(q,{pairs:{...correct,[q.pairs[0].id]:q.pairs[1].id,[q.pairs[1].id]:q.pairs[0].id}})).toBe(false);
 });
});
