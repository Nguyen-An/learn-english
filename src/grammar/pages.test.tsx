// @vitest-environment jsdom
import {afterEach,describe,it,expect} from 'vitest';
import {cleanup,render,screen} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {MemoryRouter} from 'react-router-dom';
import App from '../App';
afterEach(cleanup);
describe('grammar navigation',()=>{
 it('finds a lesson without accents and opens theory and practice by route',async()=>{
  const user=userEvent.setup();render(<MemoryRouter initialEntries={['/grammar']}><App/></MemoryRouter>);
  await user.type(screen.getByRole('textbox',{name:'Tìm bài ngữ pháp'}),'hien tai don voi be');
  await user.click(screen.getByRole('link',{name:/Hiện tại đơn với be Present simple/}));
  expect(await screen.findByRole('heading',{name:'Hiện tại đơn với be'})).toBeTruthy();
  expect(screen.getByText('Am / is / are')).toBeTruthy();await user.click(screen.getByRole('link',{name:'Luyện tập'}));
  expect(await screen.findByRole('button',{name:'Bắt đầu luyện'})).toBeTruthy();
 });
 it('opens quick practice and supports switching the selected set',async()=>{
  const user=userEvent.setup();render(<MemoryRouter initialEntries={['/practice']}><App/></MemoryRouter>);
  expect(await screen.findByRole('button',{name:'Bắt đầu luyện'})).toBeTruthy();
  await user.selectOptions(screen.getByRole('combobox',{name:'Chọn bộ luyện nhanh'}),'set-comparison-mix');
  expect(await screen.findByText('Chọn cách so sánh · 200 câu hỏi')).toBeTruthy();
 });
 it('shows matching and vocabulary routes alongside grammar',async()=>{
  render(<MemoryRouter initialEntries={['/lessons/morning-routine']}><App/></MemoryRouter>);
  expect(await screen.findByRole('link',{name:'Ghép từ & nghĩa'})).toBeTruthy();
  expect(screen.getByRole('link',{name:'Luyện điền từ'})).toBeTruthy();
 });
});
