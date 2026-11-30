import {z} from 'zod';
const text=z.string().trim().min(1);
export const learningQuestionSchema=z.object({id:text,prompt:text,options:z.array(z.object({id:text,text,explanationVi:text})).min(2).max(4),correctOptionId:text,explanationVi:text,hintVi:text,evidence:text});
export const learningActivitySchema=z.discriminatedUnion('type',[
 z.object({id:text,type:z.literal('authored'),title:text,source:text,translationVi:text,solution:text,contextFamilyId:text,questions:z.array(learningQuestionSchema).min(1)}),
 z.object({id:text,type:z.literal('reference'),title:text,groupId:text,instructionVi:text,hintVi:text}),
]);
export const lessonWordSchema=z.object({term:text,meaningVi:text,example:text,kind:z.enum(['core','review','extension']),sourceIds:z.array(text).min(1),introducedIn:text.optional()});
export const learningLessonSchema=z.object({id:text,unitId:text,stageId:text,version:z.number().int().positive(),order:z.number().int(),title:text,objective:text,minutes:z.number().int().positive(),grammarLessonIds:z.array(text),vocabulary:z.array(lessonWordSchema).min(1),explanation:z.array(text).min(1),pattern:text,examples:z.array(z.object({text,translationVi:text,noteVi:text,parts:z.array(z.object({text,role:text})).optional()})).min(2),guided:z.array(learningActivitySchema).min(1),practice:z.array(learningActivitySchema).min(1)});
export const learningLessonSummarySchema=learningLessonSchema.pick({id:true,unitId:true,stageId:true,version:true,order:true,title:true,objective:true,minutes:true}).extend({coreWordCount:z.number().int().nonnegative(),practiceCount:z.number().int().positive()});
export const learningUnitSchema=z.object({id:text,stageId:text,title:text,description:text,order:z.number().int(),isStageReview:z.boolean(),objective:text,lessonIds:z.array(text),review:z.array(learningActivitySchema).min(1)});
export type LearningActivity=z.infer<typeof learningActivitySchema>;
export type LearningLesson=z.infer<typeof learningLessonSchema>;
export type LearningUnit=z.infer<typeof learningUnitSchema>;
export type LearningQuestion=z.infer<typeof learningQuestionSchema>;
export type LessonWord=z.infer<typeof lessonWordSchema>;
