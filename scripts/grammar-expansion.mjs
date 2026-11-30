import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
const base=path.resolve(import.meta.dirname,'../content/grammar');
const read=name=>JSON.parse(fs.readFileSync(path.join(base,name),'utf8'));
// Sources are editorial data. Square brackets mark the answer; pipes separate distractors.
export function expandGrammar(banks,topics,sets){
 const packs=fs.readdirSync(path.join(base,'source/expansion')).filter(f=>f.endsWith('.json')).sort().map(f=>read('source/expansion/'+f));
 for(const pack of packs){
  if(!topics.some(t=>t.id===pack.topic.id))topics.push(pack.topic);
  else Object.assign(topics.find(t=>t.id===pack.topic.id),pack.topic);
  for(const [order,source] of pack.lessons.entries()){
   const lesson={id:source.id,topicId:pack.topic.id,title:source.title,englishTitle:source.englishTitle,description:source.description,level:source.level??pack.level,order:source.order??order,objectives:source.objectives??[source.description,'Chọn cấu trúc phù hợp và nhận ra lỗi thường gặp.'],rules:[],notes:source.notes??[],prerequisiteLessonIds:source.prerequisites??[]};
   const questions=[];
   for(const [ri,r] of source.rules.entries()){
    const ruleId=`${source.id}-r${ri+1}`;
    const rows=r.items.map((item,index)=>{
     const data=typeof item==='string'?null:item;
     if(data&&(!data.id||!data.explanation||![1,2,3].includes(data.difficulty)||!data.formats?.length||data.formats.some(f=>!['multiple-choice','sentence-choice','sentence-order','error-correction'].includes(f))))throw new Error(`Incomplete editorial metadata: ${source.id}`);
     const [marked,translation,...alternatives]=data?[data.marked,data.translation,...data.distractors]:item.split('|');
     const match=marked.match(/\[([^\]]+)\]/);if(!match||marked.match(/\[[^\]]+\]/g)?.length!==1||alternatives.length<1)throw new Error(`Invalid editorial row: ${source.id}`);
     return {...data,id:data?.id??`r${ri+1}-q${index+1}`,prompt:marked.replace(match[0],'_____'),correct:match[1],sentence:marked.replace(match[0],match[1]),translation,alternatives};
    });
    lesson.rules.push({id:ruleId,title:r.title,explanationVi:r.explanation,pattern:r.pattern,examples:rows.slice(0,2).map(row=>({text:row.sentence,translation:row.translation})),pitfalls:[r.pitfall]});
    for(const [qi,row] of rows.entries()){
     const prefix=`${source.id}-${row.id}`;
     const formats=row.formats??['multiple-choice','sentence-choice','sentence-order','error-correction'];
     const group=row.contextGroupId??'context-'+createHash('sha256').update(row.sentence.toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim()).digest('hex').slice(0,16);
     const common={lessonId:source.id,skillId:ruleId,ruleId,variantGroupId:group,difficulty:row.difficulty??2,contextVi:row.contextVi,explanationVi:row.explanation??`${r.explanation} Trong câu này dùng “${row.correct}”. ${r.pitfall}`};
     const options=[row.correct,...row.alternatives].map((text,i)=>({id:`${prefix}-o${i}`,text}));
     if(formats.includes('multiple-choice'))questions.push({...common,id:prefix+'-mc',type:'multiple-choice',prompt:row.prompt,options,correctOptionId:options[0].id,completedSentence:row.sentence});
     if(formats.includes('sentence-choice'))questions.push({...common,id:prefix+'-choice',type:'sentence-choice',prompt:`Chọn câu đúng để diễn đạt: ${row.translation}`,options:[row.sentence,...row.alternatives.map(a=>row.prompt.replace('_____',a))].map((text,i)=>({id:`${prefix}-s${i}`,text})),correctOptionId:`${prefix}-s0`,completedSentence:row.sentence});
     const punctuation=row.sentence.slice(-1);if(!'.?!'.includes(punctuation))throw new Error(`Missing punctuation: ${prefix}`);
     // Keep movable adverbials inside a phrase so only declared valid orders are required.
     const [before,after]=row.prompt.slice(0,-1).split('_____');
     const parts=row.tokens??[before.trim(),row.correct,after.trim()].filter(Boolean);
     if(formats.includes('sentence-order')&&parts.length>=2){
      const tokens=parts.map((text,i)=>({id:`${prefix}-t${i}`,text}));
      questions.push({...common,id:prefix+'-order',type:'sentence-order',prompt:'Sắp xếp các cụm để diễn đạt câu tiếng Việt.',translationVi:row.translation,tokens,acceptedOrders:row.acceptedTokenOrders?row.acceptedTokenOrders.map(order=>order.map(i=>tokens[i]?.id)):[tokens.map(t=>t.id)],punctuation});
     }
     const segments=[{id:prefix+'-before',text:row.prompt.split('_____')[0]},{id:prefix+'-error',text:row.alternatives[0]},{id:prefix+'-after',text:row.prompt.split('_____')[1]}].filter(s=>s.text.length);
     if(formats.includes('error-correction'))questions.push({...common,id:prefix+'-error',type:'error-correction',prompt:`Tìm và sửa một phần sai: ${row.prompt.replace('_____',row.alternatives[0])}`,segments,errorSegmentId:prefix+'-error',options,correctOptionId:options[0].id,completedSentence:row.sentence});
    }
   }
   for(const [i,extra] of (source.extras??[]).entries()){
    const id=`${source.id}-extra${i+1}`,rule=lesson.rules[extra.rule];
    if(!rule)throw new Error(`Explicit rule required: ${id}`);
    const common={id,lessonId:source.id,skillId:rule.id,ruleId:rule.id,variantGroupId:id,difficulty:2,explanationVi:extra.explanation};
    if(extra.type==='dialogue'){
     const options=[extra.answer,...extra.distractors].map((text,j)=>({id:id+'-o'+j,text}));
     questions.push({...common,type:'dialogue',prompt:extra.prompt,context:extra.context,options,correctOptionId:options[0].id,completedSentence:extra.answer});
    }else if(extra.type==='pair-match'){
     questions.push({...common,type:'pair-match',prompt:extra.prompt,pairs:extra.pairs.map(([left,right],j)=>({id:id+'-p'+j,left,right}))});
    }else{
     const tokens=extra.target.split(' / ').map((text,j)=>({id:id+'-t'+j,text}));
     questions.push({...common,type:'sentence-transform',prompt:extra.prompt,sourceText:extra.source,translationVi:extra.translation,tokens,acceptedOrders:[tokens.map(t=>t.id)],punctuation:extra.punctuation??'.'});
    }
   }
   banks.push({lesson,questions});
  }
  sets.push({id:pack.topic.id+'-mix',title:'Tổng hợp: '+pack.topic.title,description:pack.topic.description,lessonIds:pack.lessons.map(l=>l.id)});
 }
 return {banks,topics,sets};
}
