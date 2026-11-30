import {assertStageAccess,canAccessStage,unitStage} from './access';
import {z} from 'zod';
import rawStages from '../../content/toeic/stages.json';
import rawUnits from '../../content/toeic/manifest.json';
import rawGroups from '../../content/toeic/groups.json';
import {stageSchema,unitSummarySchema,groupSummarySchema,unitBankSchema,type UnitBank} from './schema';
export const stages=z.array(stageSchema).parse(rawStages).sort((a,b)=>a.order-b.order);
export const units=z.array(unitSummarySchema).parse(rawUnits).filter(u=>u.status==='ready'&&canAccessStage(u.stageId));
export const groupSummaries=z.array(groupSummarySchema).parse(rawGroups).filter(g=>g.status==='ready'&&canAccessStage(g.stageId));
const files=import.meta.glob('../../content/toeic/units/*.json',{import:'default'});
const cache=new Map<string,Promise<UnitBank>>();
export function loadToeicUnit(id:string):Promise<UnitBank>{
 const stageId=unitStage(id);if(!stageId)return Promise.reject(new Error('Không tìm thấy cụm học TOEIC.'));
 try{assertStageAccess(stageId);}catch(error){return Promise.reject(error);}
 if(!cache.has(id)){
  const file=files[`../../content/toeic/units/${id}.json`];if(!file)return Promise.reject(new Error('Không tìm thấy cụm học TOEIC.'));
  cache.set(id,file().then(value=>unitBankSchema.parse(value)).catch(error=>{cache.delete(id);throw error;}));
 }
 return cache.get(id)!;
}
export async function loadToeicGroups(ids:string[]){
 for(const id of ids){const summary=rawGroups.find(g=>g.id===id);if(!summary)throw new Error('Không tìm thấy nhóm bài đã chọn.');assertStageAccess(summary.stageId);}
 const wanted=new Set(ids);const unitIds=[...new Set(groupSummaries.filter(g=>wanted.has(g.id)).map(g=>g.unitId))];
 const banks=await Promise.all(unitIds.map(loadToeicUnit));const groups=banks.flatMap(b=>b.groups).filter(g=>g.status==='ready'&&wanted.has(g.id));
 return ids.map(id=>{const group=groups.find(g=>g.id===id);if(!group)throw new Error('Không tìm thấy nhóm bài đã chọn.');return group;});
}
export const skills={ 'word-class':'Từ loại','verb-form':'Dạng động từ',prepositions:'Giới từ',vocabulary:'Từ vựng',detail:'Thông tin chi tiết',purpose:'Mục đích','next-action':'Hành động tiếp theo',paraphrase:'Diễn đạt tương đương',inference:'Suy luận','cross-reference':'Đối chiếu tài liệu','visual-detail':'Thông tin hình ảnh','question-response':'Hỏi và đáp',cohesion:'Liên kết đoạn','time-management':'Quản lý thời gian'};
export const parts=['Mô tả hình','Hỏi – đáp','Hội thoại','Bài nói','Hoàn thành câu','Hoàn thành đoạn','Đọc hiểu'];
