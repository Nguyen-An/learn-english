import { z } from 'zod';
const nonempty = z.string().trim().min(1);
export const exampleSchema = z.object({ text: nonempty, translation: nonempty });
export const itemSchema = z.object({
  id: nonempty, term: nonempty, meaningVi: nonempty, partOfSpeech: nonempty,
  matchingMeaningVi: nonempty.optional(), matchingConflictGroups: z.array(nonempty).optional(),
  ipa: nonempty.optional(), examples: z.array(exampleSchema).min(2),
  collocations: z.array(exampleSchema).min(2),
});
export const questionSchema = z.object({
  id: nonempty, itemId: nonempty, type: z.literal('cloze'),
  prompt: nonempty.refine(s => s.split('_____').length === 2, 'Expected exactly one blank'),
  acceptedAnswers: z.array(nonempty).min(1), explanationVi: nonempty,
});
export const lessonSchema = z.object({
  schemaVersion: z.literal(2), id: nonempty, topicId: nonempty, title: nonempty,
  description: nonempty, level: z.enum(['A1', 'A2', 'B1']), order: z.number().int().nonnegative(),
  items: z.array(itemSchema).min(1), questions: z.array(questionSchema).min(1),
});
export const topicSchema = z.object({
  id: nonempty, title: nonempty, nameVi: nonempty, description: nonempty,
  icon: nonempty, color: z.enum(['sage', 'peach', 'blue']), level: z.enum(['A1', 'A2', 'B1']),
});
export const summarySchema = lessonSchema.omit({ items: true, questions: true }).extend({
  itemCount: z.number().int().positive(), questionCount: z.number().int().positive(),
});
export type Item = z.infer<typeof itemSchema>;
export type Question = z.infer<typeof questionSchema>;
export type Lesson = z.infer<typeof lessonSchema>;
export type Topic = z.infer<typeof topicSchema>;
export type LessonSummary = z.infer<typeof summarySchema>;

export function containsAnswer(prompt: string, answer: string) {
  const words = (text: string) => text.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}']+/gu, ' ').trim();
  return (` ${words(prompt)} `).includes(` ${words(answer)} `);
}

export function validateCurriculum(topics: Topic[], lessons: Lesson[]) {
  const ids = new Set<string>();
  const terms = new Set<string>();
  const prompts = new Set<string>();
  for (const record of [...topics, ...lessons, ...lessons.flatMap(l => [...l.items, ...l.questions])]) {
    if (ids.has(record.id)) throw new Error(`Duplicate ID: ${record.id}`);
    ids.add(record.id);
  }
  for (const lesson of lessons) {
    if (!topics.some(t => t.id === lesson.topicId)) throw new Error(`Unknown topic: ${lesson.topicId}`);
    const itemIds = new Set(lesson.items.map(w => w.id));
    for (const question of lesson.questions) {
      if (prompts.has(question.prompt)) throw new Error(`Repeated prompt: ${question.id}`);
      prompts.add(question.prompt);
      if (!itemIds.has(question.itemId)) throw new Error(`Unknown item: ${question.itemId}`);
      if (question.acceptedAnswers.some(answer => containsAnswer(question.prompt, answer))) throw new Error(`Answer leaked: ${question.id}`);
    }
    for (const item of lesson.items) {
      const term = item.term.toLowerCase().normalize('NFKC');
      if (terms.has(term)) throw new Error(`Duplicate vocabulary term: ${item.term}`);
      terms.add(term);
      const bank = lesson.questions.filter(q => q.itemId === item.id);
      if (bank.length < 4) throw new Error(`Need at least four questions: ${item.id}`);
      if (new Set(bank.map(q => q.prompt)).size !== bank.length) throw new Error(`Repeated question: ${item.id}`);
      for (const q of bank) {
        if (!q.acceptedAnswers.some(a => a.toLowerCase() === term)) throw new Error(`Missing canonical answer: ${q.id}`);
      }
    }
  }
  for (const topic of topics) {
    if (!lessons.some(l => l.topicId === topic.id)) throw new Error(`Empty topic: ${topic.id}`);
  }
}
