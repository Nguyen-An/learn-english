import {z} from 'zod';
import rawUnits from '../../content/toeic/learning-units.json';
import rawLessons from '../../content/toeic/lesson-manifest.json';
import {learningUnitSchema,learningLessonSchema,learningLessonSummarySchema,type LearningActivity,type LearningLesson,type LearningQuestion} from './learning-schema';
import {assertStageAccess,canAccessStage} from './access';
import {loadToeicGroups} from './content';
import type {ToeicGroup} from './schema';
export const learningUnits=z.array(learningUnitSchema).parse(rawUnits).filter(u=>canAccessStage(u.stageId));
export const lessonSummaries=z.array(learningLessonSummarySchema).parse(rawLessons).filter(l=>canAccessStage(l.stageId));
const files=import.meta.glob('../../content/toeic/lessons/*.json',{import:'default'});
const cache=new Map<string,Promise<LearningLesson>>();
export function loadLesson(id:string){const summary=rawLessons.find(l=>l.id===id);if(!summary)return Promise.reject(new Error('Không tìm thấy bài học.'));try{assertStageAccess(summary.stageId);}catch(e){return Promise.reject(e);}if(!cache.has(id)){const file=files[`../../content/toeic/lessons/${id}.json`];if(!file)return Promise.reject(new Error('Không tìm thấy nội dung bài học.'));cache.set(id,file().then(l=>learningLessonSchema.parse(l)).catch(e=>{cache.delete(id);throw e;}));}return cache.get(id)!;}
export type ResolvedActivity={activity:LearningActivity;group?:ToeicGroup};
export async function resolveActivities(activities:LearningActivity[]):Promise<ResolvedActivity[]>{const ids=activities.flatMap(a=>a.type==='reference'?[a.groupId]:[]);const groups=await loadToeicGroups(ids);return activities.map(activity=>({activity,group:activity.type==='reference'?groups.find(g=>g.id===activity.groupId):undefined}));}
export type RunState={index:number;question:number;answers:Record<string,string>;checked:string[];played:string[];orders:Record<string,string[]>};
export type LessonState={step:number;guided:RunState;practice:RunState;complete:boolean};
export const freshRun=():RunState=>({index:0,question:0,answers:{},checked:[],played:[],orders:{}});
const sessions=new Map<string,LessonState>();
export function lessonState(key:string):LessonState{if(!sessions.has(key))sessions.set(key,{step:0,guided:freshRun(),practice:freshRun(),complete:false});return sessions.get(key)!;}
export function saveLessonState(key:string,state:LessonState){sessions.set(key,state);}
export function lessonCompleted(id:string){const l=lessonSummaries.find(l=>l.id===id);return l?!!sessions.get(l.id+'@'+l.version)?.complete:false;}
export const questionsOf=({activity,group}:ResolvedActivity):Array<LearningQuestion|ToeicGroup['questions'][number]>=>group?.questions??(activity.type==='authored'?activity.questions:[]);
export function runComplete(items:ResolvedActivity[],state:RunState){return items.length>0&&items.every(item=>state.checked.includes(item.activity.id)&&questionsOf(item).every(q=>!!state.answers[q.id]));}
export function shuffled<T>(items:T[]){const copy=[...items];for(let i=copy.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[copy[i],copy[j]]=[copy[j],copy[i]];}return copy;}
