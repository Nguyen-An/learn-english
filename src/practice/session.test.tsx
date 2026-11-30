// @vitest-environment jsdom
import {afterEach,beforeEach,describe,it,expect,vi} from 'vitest';
import {cleanup,render,screen,within} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {MemoryRouter} from 'react-router-dom';
import {grammarBanks} from '../grammar/fixtures';
import {GrammarSession} from './session';
import {grammarHistory,grammarContextHistory} from './selection';
const bank=grammarBanks.find(b=>b.lesson.id==='time-prepositions')!;
function mount(){render(<MemoryRouter><GrammarSession banks={[bank]} title="Giới từ thời gian" backTo="/grammar/lessons/time-prepositions"/></MemoryRouter>);}
beforeEach(()=>{grammarHistory.clear();grammarContextHistory.clear();});afterEach(()=>{cleanup();vi.restoreAllMocks();});
describe('grammar practice interface',()=>{
 it('lets learners change choices, checks once, shows explanations and retries wrong skills',async()=>{
  const user=userEvent.setup();const storage=vi.spyOn(Storage.prototype,'setItem');mount();
  await user.click(screen.getByRole('radio',{name:'Chọn đáp án'}));await user.click(screen.getByRole('radio',{name:'5 câu'}));await user.click(screen.getByRole('button',{name:'Bắt đầu luyện'}));
  const previous:string[]=[];let wrongSkill='';
  for(let i=0;i<5;i++){
   const prompt=document.querySelector('.grammar-exercise h2')!.textContent;const q=bank.questions.find(q=>q.type==='multiple-choice'&&q.prompt===prompt)!;if(q.type!=='multiple-choice')throw new Error('Expected choice');
   previous.push(q.id);if(i===0)wrongSkill=q.skillId;
   const group=screen.getByRole('group',{name:'Chọn một đáp án'});const options=within(group).getAllByRole('button');const answer=q.options.find(o=>o.id===(i===0?q.options.find(o=>o.id!==q.correctOptionId)!.id:q.correctOptionId))!;
   await user.click(options.find(b=>b.textContent?.slice(1)===answer.text)!);
   if(i===1){const other=options.find(b=>b.textContent?.slice(1)!==answer.text)!;await user.click(other);await user.click(options.find(b=>b.textContent?.slice(1)===answer.text)!);}
   await user.click(screen.getByRole('button',{name:'Kiểm tra'}));
   expect(screen.getByRole('status').textContent).toContain(i===0?'Cùng xem lại':'Chính xác');
   expect(screen.getByRole('status').textContent).toContain(q.explanationVi);
   expect(options.every(b=>b.hasAttribute('disabled'))).toBe(true);
   await user.click(screen.getByRole('button',{name:i===4?'Xem kết quả':'Câu tiếp theo'}));
  }
  expect(screen.getByText('4/5')).toBeTruthy();await user.click(screen.getByRole('button',{name:'Luyện lại phần đã sai'}));
  const prompt=document.querySelector('.grammar-exercise h2')!.textContent;const retried=bank.questions.find(q=>q.type==='multiple-choice'&&q.prompt===prompt)!;
  expect(retried.skillId).toBe(wrongSkill);expect(previous).not.toContain(retried.id);expect(storage).not.toHaveBeenCalled();
 });
 it('supports touch sentence ordering, undo, clearing and feedback',async()=>{
  const user=userEvent.setup();mount();await user.click(screen.getByRole('radio',{name:'Xếp câu'}));await user.click(screen.getByRole('radio',{name:'5 câu'}));await user.click(screen.getByRole('button',{name:'Bắt đầu luyện'}));
  const translation=document.querySelector('.order-translation')!.textContent;const q=bank.questions.find(q=>q.type==='sentence-order'&&q.translationVi===translation)!;if(q.type!=='sentence-order')throw new Error('Expected order');
  expect((screen.getByRole('button',{name:'Kiểm tra'}) as HTMLButtonElement).disabled).toBe(true);
  const first=within(screen.getByRole('group',{name:'Các mảnh để chọn'})).getAllByRole('button')[0];await user.click(first);await user.click(screen.getByRole('button',{name:'Hoàn tác'}));expect(document.querySelectorAll('.word-tile.placed')).toHaveLength(0);
  await user.click(first);await user.click(screen.getByRole('button',{name:'Xóa hết'}));
  for(const id of q.acceptedOrders[0]){const text=q.tokens.find(t=>t.id===id)!.text;const button=within(screen.getByRole('group',{name:'Các mảnh để chọn'})).getAllByRole('button').find(b=>b.textContent===text&&!b.hasAttribute('disabled'))!;await user.click(button);}
  await user.click(screen.getByRole('button',{name:'Kiểm tra'}));expect(screen.getByRole('status').textContent).toContain('Chính xác');expect((screen.getByRole('button',{name:'Xóa hết'}) as HTMLButtonElement).disabled).toBe(true);
 });
});
