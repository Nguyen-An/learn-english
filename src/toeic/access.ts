import rawStages from '../../content/toeic/stages.json';
import rawUnits from '../../content/toeic/manifest.json';
import {stageSchema} from './schema';
export const stageCatalog=rawStages.map(stage=>stageSchema.parse(stage)).sort((a,b)=>a.order-b.order);
export const canAccessStage=(id:string)=>stageCatalog.some(s=>s.id===id&&s.availability==='open');
export const openStageIds=()=>stageCatalog.filter(s=>canAccessStage(s.id)).map(s=>s.id);
export function unitStage(id:string){return rawUnits.find(u=>u.id===id)?.stageId;}
export class LockedStageError extends Error{
 constructor(public stageId:string){super('Chặng này đang tạm khóa. Hãy học trong hai chặng đầu.');this.name='LockedStageError';}
}
export function assertStageAccess(stageId:string){if(!canAccessStage(stageId))throw new LockedStageError(stageId);}
