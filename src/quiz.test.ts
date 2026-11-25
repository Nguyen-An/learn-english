import { describe, it, expect } from 'vitest';
import { createQuiz, createHistory } from './quiz';
import { lessonSchema } from './content-schema';
const files = import.meta.glob('../content/vocabulary/*.json', { eager: true, import: 'default' });
const banks = Object.values(files).map(value => lessonSchema.parse(value)).filter(l => l.topicId === 'daily-life');
describe('randomized quizzes', () => {
  it('balances a topic across lessons without repeating words', () => {
    for (const count of [10, 20, 30]) {
      const quiz = createQuiz(banks, count, createHistory());
      expect(quiz).toHaveLength(count);
      expect(new Set(quiz.map(q => q.item.id)).size).toBe(count);
      for (const bank of banks) expect(quiz.filter(q => q.lessonId === bank.id)).toHaveLength(count / banks.length);
    }
  });
  it('uses all four variants before repeating and avoids a cycle-boundary repeat', () => {
    const history = createHistory();
    const byItem = new Map<string, string[]>();
    for (let round = 0; round < 5; round++) {
      for (const entry of createQuiz([banks[0]], 10, history)) {
        const values = byItem.get(entry.item.id) ?? [];
        values.push(entry.question.id); byItem.set(entry.item.id, values);
      }
    }
    for (const values of byItem.values()) {
      expect(new Set(values.slice(0, 4)).size).toBe(4);
      expect(values[3]).not.toBe(values[4]);
    }
  });
  it('covers unseen words before returning to old ones on topic quizzes', () => {
    const history = createHistory();
    const entries = Array.from({ length: 5 }, () => createQuiz(banks, 10, history)).flat();
    expect(new Set(entries.map(q => q.item.id)).size).toBe(50);
  });
  it('retries only incorrect words using new variants', () => {
    const history = createHistory();
    const initial = createQuiz(banks, 20, history);
    const wrong = initial.slice(0, 3);
    const retry = createQuiz(banks, wrong.length, history, wrong.map(q => q.item.id));
    expect(retry.map(q => q.item.id).sort()).toEqual(wrong.map(q => q.item.id).sort());
    for (const entry of retry) expect(entry.question.id).not.toBe(wrong.find(q => q.item.id === entry.item.id)!.question.id);
  });
  it('caps the quiz at available words and never mutates lesson content', () => {
    const snapshot = JSON.stringify(banks);
    expect(createQuiz([banks[0]], 30, createHistory())).toHaveLength(10);
    expect(JSON.stringify(banks)).toBe(snapshot);
    expect(() => createQuiz(banks, 0, createHistory())).toThrow();
    expect(createQuiz(banks, 10, createHistory(), [])).toEqual([]);
  });
});
