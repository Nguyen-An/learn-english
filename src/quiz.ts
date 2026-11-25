import type { Item, Question, Lesson } from './content-schema';
import { shuffle } from './learning';
export type QuizEntry = { item: Item; question: Question; lessonId: string; lessonTitle: string };
export type QuizHistory = { questions: Map<string, Set<string>>; itemCounts: Map<string, number>; lastQuestion: Map<string, string> };
export function createHistory(): QuizHistory { return { questions: new Map(), itemCounts: new Map(), lastQuestion: new Map() }; }
// Lives only as long as this tab. Reloading clears all selection history.
export const sessionHistory = createHistory();
export function createQuiz(banks: Lesson[], requestedCount: number, history: QuizHistory = sessionHistory, onlyItemIds?: string[]): QuizEntry[] {
  if (!Number.isInteger(requestedCount) || requestedCount <= 0) throw new Error('Invalid question count');
  const allowed = onlyItemIds ? new Set(onlyItemIds) : undefined;
  const groups = shuffle(banks.map(bank => ({
    bank,
    items: shuffle(bank.items.filter(w => !allowed || allowed.has(w.id)))
      .sort((a, b) => (history.itemCounts.get(a.id) ?? 0) - (history.itemCounts.get(b.id) ?? 0)),
  }))).filter(group => group.items.length > 0);
  const chosen: { item: Item; bank: Lesson }[] = [];
  // Round-robin by lesson gives topic quizzes balanced coverage.
  while (chosen.length < requestedCount && groups.some(g => g.items.length > 0)) {
    for (const group of groups) {
      const item = group.items.shift();
      if (item) chosen.push({ item, bank: group.bank });
      if (chosen.length === requestedCount) break;
    }
  }
  return shuffle(chosen.map(({ item, bank }) => {
    const candidates = bank.questions.filter(q => q.itemId === item.id);
    if (!candidates.length) throw new Error(`No questions for ${item.id}`);
    let seen = history.questions.get(item.id) ?? new Set<string>();
    let unused = candidates.filter(q => !seen.has(q.id));
    if (!unused.length) {
      seen = new Set();
      unused = candidates.filter(q => q.id !== history.lastQuestion.get(item.id));
      if (!unused.length) unused = candidates;
    }
    const question = shuffle(unused)[0];
    seen.add(question.id);
    history.questions.set(item.id, seen);
    history.lastQuestion.set(item.id, question.id);
    history.itemCounts.set(item.id, (history.itemCounts.get(item.id) ?? 0) + 1);
    return { item, question, lessonId: bank.id, lessonTitle: bank.title };
  }));
}
