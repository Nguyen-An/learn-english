import { z } from 'zod';
const text=z.string().trim().min(1);
export const grammarTopicSchema=z.object({id:text,title:text,description:text,color:z.enum(['sage','peach','blue']),order:z.number().int()});
export const ruleSchema=z.object({id:text,title:text,explanationVi:text,pattern:text.optional(),examples:z.array(z.object({text,translation:text})).min(1),pitfalls:z.array(text)});
export const grammarLessonSchema=z.object({id:text,topicId:text,title:text,englishTitle:text,description:text,level:z.enum(['A1','A2']),order:z.number().int(),objectives:z.array(text).min(1),rules:z.array(ruleSchema).min(1),notes:z.array(text)});
const common={id:text,lessonId:text,skillId:text,ruleId:text,variantGroupId:text,difficulty:z.number().int().min(1).max(3),explanationVi:text};
export const grammarQuestionSchema=z.discriminatedUnion('type',[
 z.object({...common,type:z.literal('multiple-choice'),prompt:text,options:z.array(z.object({id:text,text})).min(2),correctOptionId:text,completedSentence:text}),
 z.object({...common,type:z.literal('sentence-order'),prompt:text,translationVi:text,tokens:z.array(z.object({id:text,text})).min(2),acceptedOrders:z.array(z.array(text).min(2)).min(1),punctuation:z.enum(['.','?','!'])}),
]);
export const grammarSummarySchema=grammarLessonSchema.omit({rules:true,objectives:true,notes:true}).extend({questionCount:z.number().int().positive(),choiceCount:z.number().int().nonnegative(),orderCount:z.number().int().nonnegative(),keywords:z.array(text)});
export const practiceSetSchema=z.object({id:text,title:text,description:text,lessonIds:z.array(text).min(1)});
export type GrammarTopic=z.infer<typeof grammarTopicSchema>;
export type GrammarLesson=z.infer<typeof grammarLessonSchema>;
export type GrammarQuestion=z.infer<typeof grammarQuestionSchema>;
export type GrammarRule=z.infer<typeof ruleSchema>;
export type GrammarBank={lesson:GrammarLesson;questions:GrammarQuestion[]};
export function validateGrammar(topics:GrammarTopic[],banks:GrammarBank[]){
 const ids=new Set<string>();const prompts=new Set<string>();
 const add=(id:string)=>{if(ids.has(id))throw new Error(`Duplicate grammar ID: ${id}`);ids.add(id);};
 topics.forEach(t=>add(t.id));
 for(const {lesson,questions} of banks){
  add(lesson.id);if(!topics.some(t=>t.id===lesson.topicId))throw new Error(`Unknown grammar topic: ${lesson.id}`);
  const rules=new Set(lesson.rules.map(r=>r.id));lesson.rules.forEach(r=>add(r.id));
  if(!questions.length)throw new Error(`Empty question bank: ${lesson.id}`);
  for(const q of questions){
   add(q.id);if(q.lessonId!==lesson.id||!rules.has(q.ruleId)||!rules.has(q.skillId))throw new Error(`Broken grammar reference: ${q.id}`);
   const key=q.type+'|'+q.prompt+'|'+(q.type==='sentence-order'?q.translationVi:'');
   if(prompts.has(key))throw new Error(`Duplicate grammar prompt: ${q.id}`);prompts.add(key);
   if(q.type==='multiple-choice'){
    if(q.prompt.split('_____').length!==2)throw new Error(`Expected one blank: ${q.id}`);
    if(new Set(q.options.map(o=>o.id)).size!==q.options.length||new Set(q.options.map(o=>o.text.toLowerCase())).size!==q.options.length)throw new Error(`Duplicate options: ${q.id}`);
    const correct=q.options.find(o=>o.id===q.correctOptionId);if(!correct)throw new Error(`Missing answer: ${q.id}`);
    if(q.prompt.replace('_____',correct.text)!==q.completedSentence)throw new Error(`Invalid completed sentence: ${q.id}`);
   }else{
    const tokenIds=new Set(q.tokens.map(t=>t.id));if(tokenIds.size!==q.tokens.length)throw new Error(`Duplicate token: ${q.id}`);
    for(const order of q.acceptedOrders)if(order.length!==q.tokens.length||new Set(order).size!==tokenIds.size||order.some(id=>!tokenIds.has(id)))throw new Error(`Invalid sentence permutation: ${q.id}`);
   }
  }
 }
 for(const topic of topics)if(!banks.some(b=>b.lesson.topicId===topic.id))throw new Error(`Empty grammar topic: ${topic.id}`);
}
