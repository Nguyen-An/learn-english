import { z } from 'zod';
const text=z.string().trim().min(1);
export const grammarTopicSchema=z.object({id:text,title:text,description:text,color:z.enum(['sage','peach','blue']),order:z.number().int(),stage:z.enum(['foundation','communication','extension']).default('foundation')});
export const ruleSchema=z.object({id:text,title:text,explanationVi:text,pattern:text.optional(),examples:z.array(z.object({text,translation:text})).min(1),pitfalls:z.array(text)});
export const grammarLessonSchema=z.object({id:text,topicId:text,title:text,englishTitle:text,description:text,level:z.enum(['A1','A2','B1']),order:z.number().int(),objectives:z.array(text).min(1),rules:z.array(ruleSchema).min(1),notes:z.array(text),prerequisiteLessonIds:z.array(text).default([])});
const option=z.object({id:text,text});
const ordering={translationVi:text,tokens:z.array(option).min(2),acceptedOrders:z.array(z.array(text).min(2)).min(1),punctuation:z.enum(['.','?','!'])};
const common={id:text,lessonId:text,skillId:text,ruleId:text,variantGroupId:text,contextVi:text.optional(),difficulty:z.number().int().min(1).max(3),explanationVi:text};
export const grammarQuestionSchema=z.discriminatedUnion('type',[
 z.object({...common,type:z.literal('multiple-choice'),prompt:text,options:z.array(z.object({id:text,text})).min(2),correctOptionId:text,completedSentence:text}),
 z.object({...common,type:z.literal('sentence-order'),prompt:text,...ordering}),
 z.object({...common,type:z.literal('sentence-choice'),prompt:text,options:z.array(option).min(2),correctOptionId:text,completedSentence:text}),
 z.object({...common,type:z.literal('dialogue'),prompt:text,context:text,options:z.array(option).min(2),correctOptionId:text,completedSentence:text}),
 z.object({...common,type:z.literal('error-correction'),prompt:text,segments:z.array(z.object({id:text,text:z.string().min(1)})).min(2),errorSegmentId:text,options:z.array(option).min(2),correctOptionId:text,completedSentence:text}),
 z.object({...common,type:z.literal('sentence-transform'),prompt:text,sourceText:text,...ordering}),
 z.object({...common,type:z.literal('pair-match'),prompt:text,pairs:z.array(z.object({id:text,left:text,right:text})).min(2)}),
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
  for(const prerequisite of lesson.prerequisiteLessonIds)if(prerequisite===lesson.id||!banks.some(b=>b.lesson.id===prerequisite))throw new Error(`Invalid prerequisite: ${lesson.id}`);
  if(!questions.length)throw new Error(`Empty question bank: ${lesson.id}`);
  for(const q of questions){
   add(q.id);if(q.lessonId!==lesson.id||!rules.has(q.ruleId)||!rules.has(q.skillId))throw new Error(`Broken grammar reference: ${q.id}`);
   const key=lesson.id+'|'+q.type+'|'+q.prompt+'|'+('translationVi' in q?q.translationVi:'')+'|'+('context' in q?q.context:'');
   if(prompts.has(key))throw new Error(`Duplicate grammar prompt: ${q.id}`);prompts.add(key);
   if('options' in q){
    if(q.type==='multiple-choice'&&q.prompt.split('_____').length!==2)throw new Error(`Expected one blank: ${q.id}`);
    if(new Set(q.options.map(o=>o.id)).size!==q.options.length||new Set(q.options.map(o=>o.text.toLowerCase())).size!==q.options.length)throw new Error(`Duplicate options: ${q.id}`);
    const correct=q.options.find(o=>o.id===q.correctOptionId);if(!correct)throw new Error(`Missing answer: ${q.id}`);
    if(q.type==='multiple-choice'&&q.prompt.replace('_____',correct.text)!==q.completedSentence)throw new Error(`Invalid completed sentence: ${q.id}`);
    if((q.type==='sentence-choice'||q.type==='dialogue')&&correct.text!==q.completedSentence)throw new Error(`Invalid choice answer: ${q.id}`);
    if(q.type==='error-correction'){
     const segments=new Set(q.segments.map(s=>s.id));
     if(segments.size!==q.segments.length||!segments.has(q.errorSegmentId))throw new Error(`Invalid error segment: ${q.id}`);
     if(q.segments.map(s=>s.id===q.errorSegmentId?correct.text:s.text).join('')!==q.completedSentence)throw new Error(`Invalid correction: ${q.id}`);
    }
   }else if('tokens' in q){
    const tokenIds=new Set(q.tokens.map(t=>t.id));if(tokenIds.size!==q.tokens.length)throw new Error(`Duplicate token: ${q.id}`);
    for(const order of q.acceptedOrders)if(order.length!==q.tokens.length||new Set(order).size!==tokenIds.size||order.some(id=>!tokenIds.has(id)))throw new Error(`Invalid sentence permutation: ${q.id}`);
   }else{
    if(new Set(q.pairs.map(p=>p.id)).size!==q.pairs.length||new Set(q.pairs.map(p=>p.left)).size!==q.pairs.length||new Set(q.pairs.map(p=>p.right)).size!==q.pairs.length)throw new Error(`Duplicate matching pair: ${q.id}`);
   }
  }
 }
 const visited=new Set<string>();const visiting=new Set<string>();
 const visit=(id:string)=>{if(visiting.has(id))throw new Error(`Cyclic prerequisites: ${id}`);if(visited.has(id))return;visiting.add(id);for(const prerequisite of banks.find(b=>b.lesson.id===id)!.lesson.prerequisiteLessonIds)visit(prerequisite);visiting.delete(id);visited.add(id);};
 banks.forEach(b=>visit(b.lesson.id));
 for(const topic of topics)if(!banks.some(b=>b.lesson.topicId===topic.id))throw new Error(`Empty grammar topic: ${topic.id}`);
}
