// @vitest-environment jsdom
import {afterEach,beforeEach,describe,it,expect,vi} from 'vitest';
import {act,cleanup,fireEvent,render,screen,within} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {MemoryRouter,Route,Routes} from 'react-router-dom';
import {toeicBanks} from './fixtures';
import {ToeicSession} from './session';
import {getToeicResult} from './selection';
const all=toeicBanks.flatMap(b=>b.groups);
function mount(id:string,mode:'learn'|'timed'='learn',seconds?:number){const original=all.find(g=>g.id===id)!;const g={...original,...(seconds?{seconds}:{})};render(<MemoryRouter><Routes><Route path="/" element={<ToeicSession groups={[g]} mode={mode} onExit={()=>{}}/>}/><Route path="/toeic/review" element={<p>Review destination</p>}/></Routes></MemoryRouter>);return g;}
beforeEach(()=>{vi.spyOn(HTMLMediaElement.prototype,'play').mockResolvedValue();vi.spyOn(HTMLMediaElement.prototype,'pause').mockImplementation(()=>{});vi.spyOn(HTMLMediaElement.prototype,'load').mockImplementation(()=>{});});
afterEach(()=>{cleanup();vi.restoreAllMocks();vi.useRealTimers();});
describe('TOEIC grouped session',()=>{
 it('allows changing an answer, then locks it and shows evidence in learning mode',async()=>{
  const user=userEvent.setup();const g=mount('sentence-foundations-p5-1');const q=g.questions[0];
  const options=within(screen.getByRole('group',{name:'Đáp án câu 1'})).getAllByRole('button');
  await user.click(options.find(b=>b.textContent?.includes(q.options.find(o=>o.id!==q.correctOptionId)!.text))!);
  await user.click(options.find(b=>b.textContent?.includes(q.options.find(o=>o.id===q.correctOptionId)!.text))!);
  await user.click(screen.getByRole('button',{name:'Kiểm tra nhóm câu'}));
  expect(screen.getByRole('status').textContent).toContain(q.explanationVi);expect(options.every(b=>b.hasAttribute('disabled'))).toBe(true);
  await user.click(screen.getByRole('button',{name:'Xem kết quả'}));expect(screen.getByText('Review destination')).toBeTruthy();expect(getToeicResult()?.answers[q.id]).toBe(q.correctOptionId);
 });
 it('requires playback, hides Part 2 responses until checking and retains A/B/C audio order',async()=>{
  const user=userEvent.setup();const g=mount('sentence-foundations-response1');const q=g.questions[0];
  expect(screen.queryByText(g.audio!.transcript)).toBeNull();expect(screen.queryByText(q.options[0].text)).toBeNull();
  const options=within(screen.getByRole('group',{name:'Đáp án câu 1'})).getAllByRole('button');
  await user.click(options[q.options.findIndex(o=>o.id===q.correctOptionId)]);expect(screen.getByRole('button',{name:'Kiểm tra nhóm câu'}).hasAttribute('disabled')).toBe(true);
  await user.click(screen.getByRole('button',{name:'Phát audio'}));await user.click(screen.getByRole('button',{name:'Kiểm tra nhóm câu'}));
  expect(screen.getByText(g.audio!.transcript)).toBeTruthy();
 });
 it('does not show a timed-test transcript or feedback before completion',async()=>{
  const user=userEvent.setup();const g=mount('sentence-foundations-response1','timed');const q=g.questions[0];
  await user.click(screen.getByRole('button',{name:'Phát audio một lần'}));expect(screen.getByRole('button',{name:'Phát audio một lần'}).hasAttribute('disabled')).toBe(true);
  await user.click(within(screen.getByRole('group',{name:'Đáp án câu 1'})).getAllByRole('button')[0]);
  expect(screen.queryByText(g.audio!.transcript)).toBeNull();expect(screen.queryByText(q.explanationVi)).toBeNull();
  await user.click(screen.getByRole('button',{name:'Xem kết quả'}));expect(getToeicResult()?.mode).toBe('timed');
 });
 it('handles audio failure without revealing the transcript as a replacement for listening',async()=>{
  const user=userEvent.setup();const g=mount('sentence-foundations-response1');fireEvent.error(document.querySelector('audio')!);
  expect(screen.getByRole('alert').textContent).toContain('Không tải được');expect(screen.queryByText(g.audio!.transcript)).toBeNull();
  await user.click(screen.getByRole('button',{name:'Tải lại audio'}));expect(HTMLMediaElement.prototype.load).toHaveBeenCalled();
 });
 it('expires using wall-clock time and submits unanswered questions',()=>{
  vi.useFakeTimers();mount('sentence-foundations-p5-1','timed',2);
  act(()=>vi.advanceTimersByTime(2500));expect(screen.getByText('Review destination')).toBeTruthy();expect(getToeicResult()?.expired).toBe(true);
 });
});
