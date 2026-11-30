import {z} from 'zod';
const text=z.string().trim().min(1);
export const stageSchema=z.object({id:text,title:text,band:text,order:z.number().int(),availability:z.enum(['open','locked']).default('locked'),lockReason:text.optional(),parent:text.optional(),description:text,objectives:z.array(text).min(1)});
export const skillIds=['word-class','verb-form','prepositions','vocabulary','detail','purpose','next-action','paraphrase','inference','cross-reference','visual-detail','question-response','cohesion','time-management'] as const;
export const skillSchema=z.enum(skillIds);
export const unitSchema=z.object({id:text,stageId:text,status:z.enum(['draft','reviewed','ready']).default('draft'),title:text,description:text,order:z.number().int(),objectives:z.array(text).min(1),grammarLessonIds:z.array(text),vocabulary:z.array(z.object({term:text,meaningVi:text,example:text})).min(1),strategies:z.array(text).min(1)});
export const questionSchema=z.object({id:text,prompt:text,options:z.array(z.object({id:text,text})).min(3).max(4),correctOptionId:text,skill:skillSchema,explanationVi:text,evidence:z.array(z.object({sourceId:text,quote:text})).min(1),grammarLessonId:text.optional()});
export const groupSchema=z.object({id:text,unitId:text,stageId:text,part:z.number().int().min(1).max(7),status:z.enum(['draft','reviewed','ready']),version:z.number().int().positive(),contextFamilyId:text,patternFamilies:z.array(text).default([]),difficulty:z.number().int().min(1).max(3),role:z.enum(['lesson','checkpoint']),title:text,instructionVi:text,seconds:z.number().positive(),documents:z.array(z.object({id:text,title:text,body:text,kind:z.enum(['email','notice','schedule','invoice','message','advertisement','article','exercise','chart'])})),audio:z.object({src:text,transcript:text,translationVi:text,voiceLabel:text,turns:z.array(z.object({voice:text,text})).min(1)}).optional(),image:z.object({src:text,alt:text,description:text}).optional(),questions:z.array(questionSchema).min(1)});
export const unitBankSchema=z.object({unit:unitSchema,groups:z.array(groupSchema).min(1)});
export const groupSummarySchema=groupSchema.pick({id:true,unitId:true,stageId:true,part:true,status:true,role:true,contextFamilyId:true,patternFamilies:true,seconds:true,difficulty:true}).extend({questionCount:z.number().int().positive(),skills:z.array(skillSchema)});
export const unitSummarySchema=unitSchema.omit({vocabulary:true,strategies:true}).extend({vocabularyCount:z.number().int(),questionCount:z.number().int(),groupCount:z.number().int(),parts:z.array(z.number().int())});
export type Stage=z.infer<typeof stageSchema>;
export type UnitBank=z.infer<typeof unitBankSchema>;
export type ToeicGroup=z.infer<typeof groupSchema>;
export type ToeicQuestion=z.infer<typeof questionSchema>;
export type Skill=z.infer<typeof skillSchema>;
export type GroupSummary=z.infer<typeof groupSummarySchema>;
export type UnitSummary=z.infer<typeof unitSummarySchema>;
export function validateToeic(stages:Stage[],banks:UnitBank[],grammarIds:Set<string>){
 const ids=new Set<string>();
 const add=(id:string)=>{if(ids.has(id))throw new Error(`Duplicate TOEIC ID: ${id}`);ids.add(id);};
 stages.forEach(s=>add(s.id));
 for(const {unit,groups} of banks){
  add(unit.id);if(!stages.some(s=>s.id===unit.stageId))throw new Error(`Unknown TOEIC stage: ${unit.id}`);
  unit.grammarLessonIds.forEach(id=>{if(!grammarIds.has(id))throw new Error(`Unknown grammar lesson: ${id}`);});
  for(const g of groups){
   add(g.id);if(unit.status!=='ready'&&g.status==='ready')throw new Error(`Ready group in unpublished unit: ${g.id}`);if(g.unitId!==unit.id||g.stageId!==unit.stageId)throw new Error(`Broken TOEIC group: ${g.id}`);
   if(g.part<=4&&!g.audio)throw new Error(`Missing listening audio: ${g.id}`);
   if(g.part===1&&!g.image)throw new Error(`Missing illustration: ${g.id}`);
   if(g.part>=5&&g.documents.length===0)throw new Error(`Missing text: ${g.id}`);
   if([1,2].includes(g.part)&&g.questions.length!==1)throw new Error(`Expected 1 question: ${g.id}`);
   if([3,4].includes(g.part)&&g.questions.length!==3)throw new Error(`Expected 3 questions: ${g.id}`);
   if(g.part===6&&g.questions.length!==4)throw new Error(`Expected 4 questions: ${g.id}`);
   const sources=new Map(g.documents.map(d=>[d.id,d.body]));g.documents.forEach(d=>add(d.id));
   if(g.audio)sources.set('audio',g.audio.transcript);
   if(g.image)sources.set('image',g.image.description);
   for(const q of g.questions){
    add(q.id);const options=q.options.map(o=>o.id);if(new Set(options).size!==options.length||new Set(q.options.map(o=>o.text.toLowerCase())).size!==options.length||!options.includes(q.correctOptionId))throw new Error(`Invalid TOEIC choices: ${q.id}`);
    if(q.options.length!==(g.part===2?3:4))throw new Error(`Wrong option count: ${q.id}`);
    for(const e of q.evidence)if(!sources.get(e.sourceId)?.includes(e.quote))throw new Error(`Untraceable evidence: ${q.id}`);
    if(q.grammarLessonId&&!grammarIds.has(q.grammarLessonId))throw new Error(`Unknown remediation: ${q.id}`);
   }
  }
 }
}
