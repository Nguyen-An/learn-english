// @vitest-environment jsdom
import {afterEach,describe,it,expect} from 'vitest';
import {cleanup,render,screen} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {MemoryRouter} from 'react-router-dom';
import App from '../App';
afterEach(cleanup);
describe('TOEIC navigation and setup',()=>{
 it('opens all score branches and a unit with vocabulary and foundation links',async()=>{
  const user=userEvent.setup();render(<MemoryRouter initialEntries={['/toeic']}><App/></MemoryRouter>);
  expect(await screen.findByRole('heading',{name:'Lộ trình TOEIC'})).toBeTruthy();
  await user.click(screen.getByRole('link',{name:/CHẶNG 1 Nền tảng/}));
  expect(await screen.findByRole('heading',{name:'Nền tảng → 350'})).toBeTruthy();
  await user.click(screen.getByRole('link',{name:/Nhận diện cấu tạo câu/}));
  expect(await screen.findByRole('heading',{name:'Từ và cụm từ trọng tâm'})).toBeTruthy();
  expect(screen.getByRole('link',{name:/Trật tự từ trong câu/})).toBeTruthy();
  expect(screen.getByRole('link',{name:'Học và luyện cụm này'})).toBeTruthy();
 });
 it('filters a Part and starts a whole text-completion group',async()=>{
  const user=userEvent.setup();render(<MemoryRouter initialEntries={['/toeic/parts/6']}><App/></MemoryRouter>);
  expect(await screen.findByRole('combobox',{name:'Part TOEIC'})).toHaveProperty('value','6');
  await user.click(screen.getByRole('button',{name:'Bắt đầu lượt TOEIC'}));
  expect(await screen.findByRole('heading',{name:'Part 6: Hoàn thành đoạn'})).toBeTruthy();
  const questions=screen.getAllByRole('group',{name:/Đáp án câu/});expect(questions.length).toBeGreaterThanOrEqual(4);expect(questions.length%4).toBe(0);
 });
 it('shows a recoverable message when no session result exists after a fresh load',async()=>{
  render(<MemoryRouter initialEntries={['/toeic/review']}><App/></MemoryRouter>);
  expect(await screen.findByRole('heading',{name:'Chưa có kết quả trong phiên này'})).toBeTruthy();
  expect(screen.getByRole('link',{name:'Chọn bài luyện'})).toBeTruthy();
 });
});
