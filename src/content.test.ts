import { describe, it, expect } from 'vitest';
import { lessons as manifest, topics, loadLesson } from './content';
import { lessonSchema, validateCurriculum, containsAnswer, type Lesson } from './content-schema';
import { isCorrect } from './learning';
const files = import.meta.glob('../content/vocabulary/*.json', { eager: true, import: 'default' });
export const banks: Lesson[] = Object.values(files).map(value => lessonSchema.parse(value));
describe('curriculum', () => {
  it('contains the requested topic sizes with complete question banks', () => {
    expect(topics).toHaveLength(18);
    expect(banks).toHaveLength(90);
    expect(() => validateCurriculum(topics, banks)).not.toThrow();
    for (const topic of topics) {
      const list = banks.filter(l => l.topicId === topic.id);
      expect(list).toHaveLength(5);
      expect(list.reduce((n, l) => n + l.items.length, 0)).toBe(50);
      for (const lesson of list) {
        expect(lesson.items).toHaveLength(10);
        expect(lesson.questions).toHaveLength(40);
      }
    }
  });
  it('has no duplicate terms, unresolved placeholders or incomplete translations', () => {
    const terms = banks.flatMap(l => l.items.map(w => w.term.toLowerCase()));
    expect(new Set(terms).size).toBe(900);
    for (const bank of banks) {
      for (const item of bank.items) {
        expect(new Set(item.examples.map(e => e.text)).size).toBeGreaterThanOrEqual(2);
        for (const example of [...item.examples, ...item.collocations]) {
          expect(example.text).not.toMatch(/[@{}]|undefined/);
          expect(example.translation).not.toMatch(/[@{}]|undefined/);
        }
        for (const question of bank.questions.filter(q => q.itemId === item.id)) {
          expect(question.prompt.split('_____')).toHaveLength(2);
          expect(containsAnswer(question.prompt, item.term)).toBe(false);
          expect(isCorrect(item.term, question.acceptedAnswers)).toBe(true);
          expect(question.explanationVi).not.toMatch(/[@{}]|undefined/);
        }
      }
    }
  });
  it('keeps manifest metadata in sync with content', () => {
    expect(manifest).toHaveLength(banks.length);
    for (const bank of banks) {
      const { items, questions, ...metadata } = bank;
      expect(manifest.find(l => l.id === bank.id)).toEqual({ ...metadata, itemCount: items.length, questionCount: questions.length });
    }
  });
  it('loads individual lessons and can reject unknown paths', async () => {
    const bank = await loadLesson('morning-routine');
    expect(bank.items).toHaveLength(10);
    expect(await loadLesson('morning-routine')).toBe(bank);
    await expect(loadLesson('does-not-exist')).rejects.toThrow();
  });
  it('rejects broken references and duplicate IDs', () => {
    const invalid = structuredClone(banks);
    invalid[0].questions[0].itemId = 'missing';
    expect(() => validateCurriculum(topics, invalid)).toThrow('Unknown item');
    const duplicate = structuredClone(banks);
    duplicate[0].items[1].id = duplicate[0].items[0].id;
    expect(() => validateCurriculum(topics, duplicate)).toThrow('Duplicate ID');
  });
});
