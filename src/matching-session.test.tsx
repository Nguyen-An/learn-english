// @vitest-environment jsdom
import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { MatchingSession } from './matching-session';
import { matchingMeaning, matchingHistory } from './matching';
import { lessonSchema, type Item, type Lesson } from './content-schema';
import raw from '../content/vocabulary/morning-routine.json';
const bank=lessonSchema.parse(raw);
const topicBanks=Object.values(import.meta.glob('../content/vocabulary/*.json',{eager:true,import:'default'})).map(l=>lessonSchema.parse(l)).filter(l=>l.topicId==='daily-life');
function mount(banks:Lesson[]=[bank]){render(<MemoryRouter><MatchingSession banks={banks} title="Morning routine" backTo="/lessons/morning-routine" topicId="daily-life"/></MemoryRouter>);}
const termButton=(item:Item)=>screen.getByRole('button',{name:`Tiếng Anh: ${item.term}`});
const meaningButton=(item:Item)=>screen.getByRole('button',{name:`Nghĩa tiếng Việt: ${matchingMeaning(item)}`});
function remainingItems(){return bank.items.filter(item=>screen.queryByRole('button',{name:`Tiếng Anh: ${item.term}`}));}
beforeEach(()=>{matchingHistory.clear();});
afterEach(()=>{cleanup();vi.restoreAllMocks();});
describe('matching session',()=>{
  it('supports switching selections, reverse selection, locking pairs and keyboard input',async()=>{
    const user=userEvent.setup();mount();
    await user.click(screen.getByRole('button',{name:'Bắt đầu ghép từ'}));
    const [a,b]=remainingItems();
    await user.click(termButton(a));
    expect(termButton(a).getAttribute('aria-pressed')).toBe('true');
    await user.click(termButton(b));
    expect(termButton(a).getAttribute('aria-pressed')).toBe('false');
    await user.click(meaningButton(b));
    expect(screen.getByRole('button',{name:`Tiếng Anh: ${b.term} — đã ghép`}).hasAttribute('disabled')).toBe(true);
    meaningButton(a).focus();await user.keyboard('[Space]');
    termButton(a).focus();await user.keyboard('[Enter]');
    expect(screen.getByRole('status').textContent).toContain('2/5 cặp');
    expect(document.querySelectorAll('.matching-cell')).toHaveLength(10);
    expect(screen.queryByRole('button',{name:'Lượt tiếp theo'})).toBeNull();
  });
  it('completes all rounds, records first-try results, retries only mistaken words and starts a new full session',async()=>{
    const user=userEvent.setup();const storage=vi.spyOn(Storage.prototype,'setItem');mount();
    await user.click(screen.getByRole('button',{name:'Bắt đầu ghép từ'}));
    const [a,b]=remainingItems();
    await user.click(termButton(a));await user.click(meaningButton(b));
    expect(document.querySelectorAll('.is-incorrect')).toHaveLength(2);
    expect(screen.getByRole('status').textContent).toContain('Lần ghép nhầm trong lượt: 1');
    async function completeRound(){
      for(const item of remainingItems()) {await user.click(termButton(item));await user.click(meaningButton(item));}
    }
    await completeRound();
    expect(screen.getByText('Lượt 1 / 2')).toBeTruthy();
    expect(document.querySelectorAll('.is-matched')).toHaveLength(10);
    await user.click(screen.getByRole('button',{name:'Lượt tiếp theo'}));
    await completeRound();await user.click(screen.getByRole('button',{name:'Xem kết quả'}));
    expect(screen.getByRole('heading',{name:'Hoàn thành 10 cặp!'})).toBeTruthy();
    expect(screen.getByText('8/10')).toBeTruthy();
    const wrongRows=document.querySelectorAll('.wrong-list > div');
    expect(wrongRows).toHaveLength(2);
    expect([...wrongRows].map(el=>el.querySelector('strong')!.textContent).sort()).toEqual([a.term,b.term].sort());
    await user.click(screen.getByRole('button',{name:'Luyện lại từ đã nhầm'}));
    expect(remainingItems().map(w=>w.id).sort()).toEqual([a.id,b.id].sort());
    await completeRound();await user.click(screen.getByRole('button',{name:'Xem kết quả'}));
    expect(screen.getByText('2/2')).toBeTruthy();
    await user.click(screen.getByRole('button',{name:'Chơi lượt mới'}));
    expect(screen.getByText('Đã ghép 0 / 10 cặp')).toBeTruthy();
    expect(storage).not.toHaveBeenCalled();
  });
  it('lets a learner choose 20 pairs for a whole topic',async()=>{
    const user=userEvent.setup();mount(topicBanks);
    await user.click(screen.getByRole('radio',{name:'20 cặp'}));
    await user.click(screen.getByRole('button',{name:'Bắt đầu ghép từ'}));
    expect(screen.getByText('Đã ghép 0 / 20 cặp')).toBeTruthy();
    expect(document.querySelectorAll('.matching-cell')).toHaveLength(10);
  });
});
