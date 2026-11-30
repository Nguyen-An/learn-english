// @vitest-environment jsdom
import {afterEach,describe,it,expect,vi} from 'vitest';
import {cleanup,render,screen,fireEvent} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {MemoryRouter} from 'react-router-dom';
import App from '../App';
import {ActivityRunner} from './lesson';
import {freshRun,loadLesson,resolveActivities,learningUnits,lessonSummaries,lessonCompleted,questionsOf} from './learning';
import {loadToeicUnit,loadToeicGroups} from './content';
import {selectGroups,diagnosticGroups,stageSuggestion,type ToeicResult} from './selection';
import {toeicBanks} from './fixtures';
import rawGroups from '../../content/toeic/groups.json';
import {groupSummarySchema} from './schema';
import {canAccessStage} from './access';
import {useState} from 'react';
afterEach(()=>{cleanup();vi.restoreAllMocks();});
describe('guided TOEIC access and learning',()=>{
 it('has 42 independently loaded lessons in 14 units and two stage reviews',async()=>{
  expect(lessonSummaries).toHaveLength(42);expect(learningUnits.filter(u=>!u.isStageReview)).toHaveLength(14);expect(learningUnits.filter(u=>u.isStageReview)).toHaveLength(2);
  const lessons=await Promise.all(lessonSummaries.map(l=>loadLesson(l.id)));
  for(const l of lessons){expect(l.vocabulary.length).toBeGreaterThanOrEqual(5);expect(l.vocabulary.length).toBeLessThanOrEqual(8);const practice=await resolveActivities(l.practice);const n=practice.flatMap(questionsOf).length;expect(n).toBeGreaterThanOrEqual(5);expect(n).toBeLessThanOrEqual(8);}
  expect(lessons[0].vocabulary.map(w=>w.term)).not.toEqual(lessons[21].vocabulary.map(w=>w.term));
 });
 it('rejects locked unit loads and mixed group requests before content is returned',async()=>{
  const locked=toeicBanks.find(b=>!canAccessStage(b.unit.stageId))!;
  await expect(loadToeicUnit(locked.unit.id)).rejects.toThrow('tạm khóa');
  await expect(loadToeicGroups([rawGroups[0].id,locked.groups[0].id])).rejects.toThrow('tạm khóa');
  await expect(loadLesson('missing')).rejects.toThrow('Không tìm thấy');
 });
 it('excludes locked stages even when selectors receive the entire raw bank',()=>{
  const all=rawGroups.map(g=>groupSummarySchema.parse(g));
  for(let i=0;i<10;i++)expect(selectGroups(all,60,{},new Map()).every(g=>canAccessStage(g.stageId))).toBe(true);
  expect(selectGroups(all,10,{stageId:'precision'})).toEqual([]);
  const diagnostic=diagnosticGroups(all,['foundation','building','developing','confident','precision']);expect(diagnostic).toHaveLength(4);expect(diagnostic.every(g=>canAccessStage(g.stageId))).toBe(true);
  const groups=toeicBanks.filter(b=>!canAccessStage(b.unit.stageId)).flatMap(b=>b.groups);const result:ToeicResult={groups,answers:Object.fromEntries(groups.flatMap(g=>g.questions.map(q=>[q.id,q.correctOptionId]))),mode:'timed',diagnostic:true,expired:false,elapsed:0};expect(stageSuggestion(result,['developing','confident','precision'])).toBeNull();
 });
 it.each(['/toeic/stages/developing','/toeic/stages/confident','/toeic/stages/precision','/toeic/units/speaker-intention','/toeic/practice?stage=confident'])('blocks direct locked URL %s',async(path)=>{
  render(<MemoryRouter initialEntries={[path]}><App/></MemoryRouter>);expect(await screen.findByRole('heading',{name:'Chặng này đang tạm khóa'})).toBeTruthy();expect(document.querySelector('audio')).toBeNull();
 });
 it('does not count visiting review as completion, preserves an answer across step navigation, and never writes storage',async()=>{
  const storage=vi.spyOn(Storage.prototype,'setItem');const user=userEvent.setup(),id=lessonSummaries[0].id;
  render(<MemoryRouter initialEntries={['/toeic/lessons/'+id]}><App/></MemoryRouter>);
  await screen.findByRole('heading',{name:'Từ và cụm từ cho bài này'});await user.click(screen.getByRole('button',{name:'5. Xem lại'}));expect(screen.getByText(/Bạn chưa làm đủ/)).toBeTruthy();expect(lessonCompleted(id)).toBe(false);
  await user.click(screen.getByRole('button',{name:'4. Tự luyện'}));await user.click(screen.getByRole('button',{name:/Our manager/}));
  await user.click(screen.getByRole('button',{name:'1. Chuẩn bị'}));await user.click(screen.getByRole('button',{name:'4. Tự luyện'}));expect(screen.getByRole('button',{name:/Our manager/}).getAttribute('aria-pressed')).toBe('true');expect(storage).not.toHaveBeenCalled();
  const lesson=await loadLesson(id);
  for(let i=0;i<lesson.practice.length;i++){
   const activity=lesson.practice[i];if(activity.type!=='authored')throw new Error('Expected authored practice');const answer=activity.questions[0].options.find(o=>o.id===activity.questions[0].correctOptionId)!.text;
   await user.click(screen.getByRole('button',{name:new RegExp(answer.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'))}));await user.click(screen.getByRole('button',{name:'Kiểm tra đáp án'}));await user.click(screen.getByRole('button',{name:i===lesson.practice.length-1?'Xem lại phần này':'Tình huống tiếp theo'}));
  }
  expect(await screen.findByRole('heading',{name:'Hoàn tất bài học'})).toBeTruthy();expect(lessonCompleted(id)).toBe(true);expect(storage).not.toHaveBeenCalled();
 });
 it('holds transcript and group answers until every question is answered and audio played; offers retry',async()=>{
  const l=await loadLesson('appointments-changes--old-new-time'),items=await resolveActivities(l.practice);const user=userEvent.setup();
  function Harness(){const [state,setState]=useState(freshRun);return <ActivityRunner items={items.slice(1)} state={state} onChange={setState} onFinish={()=>{}}/>;}
  render(<MemoryRouter><Harness/></MemoryRouter>);expect(screen.queryByText('Transcript và giải thích nội dung')).toBeNull();
  for(let i=0;i<3;i++){await user.click(screen.getAllByRole('button',{name:/^[A-D]\. /})[0]);if(i<2)await user.click(screen.getByRole('button',{name:'Câu tiếp theo'}));}
  const check=screen.getByRole('button',{name:'Kiểm tra nhóm câu'}) as HTMLButtonElement;expect(check.disabled).toBe(true);
  const audio=document.querySelector('audio')!;fireEvent.error(audio);expect(screen.getByRole('button',{name:'Tải lại audio'})).toBeTruthy();vi.spyOn(HTMLMediaElement.prototype,'load').mockImplementation(()=>{});await user.click(screen.getByRole('button',{name:'Tải lại audio'}));fireEvent.play(audio);expect(check.disabled).toBe(false);await user.click(check);expect(screen.getByText('Transcript và giải thích nội dung')).toBeTruthy();
 });
});
