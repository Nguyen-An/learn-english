import {grammarLessonSchema,grammarQuestionSchema,type GrammarBank} from './schema';
const lessons=import.meta.glob('../../content/grammar/lessons/*.json',{eager:true,import:'default'});
const questions=import.meta.glob('../../content/grammar/questions/*.json',{eager:true,import:'default'});
// Test fixture only; production content uses lazy imports from content.ts.
export const grammarBanks:GrammarBank[]=Object.entries(lessons).map(([path,value])=>({lesson:grammarLessonSchema.parse(value),questions:(questions[path.replace('/lessons/','/questions/')] as unknown[]).map(q=>grammarQuestionSchema.parse(q))}));
