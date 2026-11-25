import { z } from 'zod';
import rawTopics from '../content/topics.json';
import rawManifest from '../content/manifest.json';
import { topicSchema, summarySchema, lessonSchema } from './content-schema';
export type { Item, Question, Lesson, Topic, LessonSummary } from './content-schema';
export const topics = z.array(topicSchema).parse(rawTopics);
export const lessons = z.array(summarySchema).parse(rawManifest);
const files = import.meta.glob('../content/vocabulary/*.json', { import: 'default' });
const pending = new Map<string, Promise<import('./content-schema').Lesson>>();
// Cache content only, in tab memory. No user data is persisted.
export function loadLesson(id: string) {
  if (!pending.has(id)) {
    const loader = files[`../content/vocabulary/${id}.json`];
    if (!loader) return Promise.reject(new Error('Không tìm thấy bài học.'));
    pending.set(id, loader().then(value => lessonSchema.parse(value)).catch(error => {
      pending.delete(id);
      throw error;
    }));
  }
  return pending.get(id)!;
}
export const curriculumStats = {
  items: lessons.reduce((sum, l) => sum + l.itemCount, 0),
  questions: lessons.reduce((sum, l) => sum + l.questionCount, 0),
};
