import {z} from 'zod';
import topicData from '../../content/grammar/topics.json';
import manifest from '../../content/grammar/manifest.json';
import sets from '../../content/grammar/practice-sets.json';
import {grammarTopicSchema,grammarSummarySchema,grammarLessonSchema,grammarQuestionSchema,practiceSetSchema,type GrammarBank} from './schema';
export const grammarTopics=z.array(grammarTopicSchema).parse(topicData).sort((a,b)=>a.order-b.order);
export const grammarLessons=z.array(grammarSummarySchema).parse(manifest);
export const practiceSets=z.array(practiceSetSchema).parse(sets);
const lessonFiles=import.meta.glob('../../content/grammar/lessons/*.json',{import:'default'});
const questionFiles=import.meta.glob('../../content/grammar/questions/*.json',{import:'default'});
const cache=new Map<string,Promise<GrammarBank>>();
export function loadGrammarBank(id:string):Promise<GrammarBank>{
 if(!cache.has(id)){
  const lesson=lessonFiles[`../../content/grammar/lessons/${id}.json`];
  const questions=questionFiles[`../../content/grammar/questions/${id}.json`];
  if(!lesson||!questions)return Promise.reject(new Error('Không tìm thấy bài ngữ pháp.'));
  cache.set(id,Promise.all([lesson(),questions()]).then(([l,q])=>({lesson:grammarLessonSchema.parse(l),questions:z.array(grammarQuestionSchema).parse(q)})).catch(error=>{cache.delete(id);throw error;}));
 }
 return cache.get(id)!;
}
