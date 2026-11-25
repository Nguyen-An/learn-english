// @vitest-environment jsdom
import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { Session } from './session';
import { lessonSchema, type Lesson } from './content-schema';
import { sessionHistory } from './quiz';
import rawLesson from '../content/vocabulary/morning-routine.json';
const bank = lessonSchema.parse(rawLesson);
const files = import.meta.glob('../content/vocabulary/*.json', { eager: true, import: 'default' });
const topicBanks = Object.values(files).map(value => lessonSchema.parse(value)).filter(l => l.topicId === 'daily-life');
function mount(mode: 'cards'|'practice', banks: Lesson[] = [bank]) {
  return render(<MemoryRouter><Session banks={banks} mode={mode} title="Daily routines" backTo="/topics/daily-life" topicId="daily-life"/></MemoryRouter>);
}
function currentQuestion() {
  const prompt = document.querySelector('.sentence')!.textContent;
  const question = bank.questions.find(q => q.prompt === prompt)!;
  return { question, item: bank.items.find(w => w.id === question.itemId)! };
}
beforeEach(() => {
  sessionHistory.questions.clear(); sessionHistory.itemCounts.clear(); sessionHistory.lastQuestion.clear();
});
afterEach(() => { cleanup(); vi.restoreAllMocks(); });
describe('practice flow', () => {
  it('scores a full quiz, retries only a wrong word with a new question, and creates a new full quiz', async () => {
    const storageSpy = vi.spyOn(Storage.prototype, 'setItem');
    const user = userEvent.setup();
    mount('practice');
    await user.click(screen.getByRole('button', { name: 'Bắt đầu luyện tập' }));
    let wrongQuestionId = '';
    let wrongItemId = '';
    for (let i=0; i<10; i++) {
      const {question, item} = currentQuestion();
      if (i===0) { wrongQuestionId=question.id; wrongItemId=item.id; }
      fireEvent.change(screen.getByLabelText('Câu trả lời của bạn'), { target: { value: i===0 ? 'wrong-answer' : item.term.toUpperCase() } });
      await user.click(screen.getByRole('button', {name:'Kiểm tra đáp án'}));
      expect((screen.getByLabelText('Câu trả lời của bạn') as HTMLInputElement).disabled).toBe(true);
      expect(screen.getByRole('status').textContent).toContain(i===0 ? 'Cùng ghi nhớ lại nhé.' : 'Chính xác!');
      await user.click(screen.getByRole('button', {name:i===9?'Xem kết quả':'Câu tiếp theo'}));
    }
    expect(screen.getByText('9/10')).toBeTruthy();
    expect(screen.getByText('Bạn đã nhập: wrong-answer')).toBeTruthy();
    await user.click(screen.getByRole('button', {name:'Luyện lại câu chưa nhớ'}));
    const retry = currentQuestion();
    expect(retry.item.id).toBe(wrongItemId);
    expect(retry.question.id).not.toBe(wrongQuestionId);
    fireEvent.change(screen.getByLabelText('Câu trả lời của bạn'), {target:{value:retry.item.term}});
    await user.click(screen.getByRole('button',{name:'Kiểm tra đáp án'}));
    await user.click(screen.getByRole('button',{name:'Xem kết quả'}));
    expect(screen.getByText('1/1')).toBeTruthy();
    await user.click(screen.getByRole('button',{name:'Làm đề mới'}));
    expect(screen.getByText('1 / 10')).toBeTruthy();
    expect(storageSpy).not.toHaveBeenCalled();
  });
  it('lets a learner choose 20 questions across a topic with a meaning hint', async () => {
    const user = userEvent.setup(); mount('practice', topicBanks);
    await user.click(screen.getByRole('radio',{name:'20 câu'}));
    await user.click(screen.getByRole('button',{name:'Bắt đầu luyện tập'}));
    expect(screen.getByText('1 / 20')).toBeTruthy();
    expect(document.querySelector('.exercise h2')).not.toBeNull();
    expect((screen.getByRole('button',{name:'Kiểm tra đáp án'}) as HTMLButtonElement).disabled).toBe(true);
  });
  it('keeps flashcard reveal, back navigation and self-assessment working', async () => {
    const user=userEvent.setup(); mount('cards');
    expect(screen.getByText('1 / 10')).toBeTruthy();
    await user.click(screen.getByRole('button',{name:'Hiện đáp án'}));
    expect(document.querySelectorAll('.exercise blockquote')).toHaveLength(2);
    await user.click(screen.getByRole('button',{name:'Nhớ rồi'}));
    expect(screen.getByText('2 / 10')).toBeTruthy();
    await user.click(screen.getByRole('button',{name:'Thẻ trước'}));
    expect(screen.getByText('1 / 10')).toBeTruthy();
    expect(screen.getByRole('button',{name:'Hiện đáp án'})).toBeTruthy();
  });
});
