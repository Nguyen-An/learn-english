import {generateGuidedCourse} from './guided-course.mjs';
import fs from 'node:fs';
import path from 'node:path';
import {unitBankSchema,stageSchema,groupSchema,validateToeic} from '../src/toeic/schema.ts';
const base=path.resolve(import.meta.dirname,'../content/toeic');
const read=p=>JSON.parse(fs.readFileSync(path.join(base,p),'utf8'));
const write=(p,data)=>fs.writeFileSync(path.join(base,p),JSON.stringify(data,null,2)+'\n');
const stages=read('stages.json').map(s=>stageSchema.parse(s));
const patterns=read('source/sentence-patterns.json'),words=read('source/word-bank.json'),completionTemplates=read('source/text-completion.json');
const indirectResponses=read('source/indirect-responses.json');
const source=read('source/curriculum.json');const illustrations=read('source/illustrations.json');
const extraVocab={office:'work-communication',service:'special-requests',travel:'at-the-airport',commerce:'products-and-returns',operations:'office-tools',recruitment:'training'};
const rotate=(list,offset)=>[...list.slice(offset),...list.slice(0,offset)];
const choices=(id,answer,wrong,count=4)=>[answer,...[...new Set(wrong)].filter(x=>x!==answer).slice(0,count-1)].map((text,i)=>({id:id+'-o'+i,text}));
const fallbacks=['A different department','An earlier arrangement','A payment issue','A future training course','A request for equipment'];
const question=(id,facts,index,sourceId)=>{
 const f=facts[index];const options=choices(id,f.answer,[...facts.filter((_,i)=>i!==index).map(f=>f.answer),...fallbacks]);
 const skill=/why|purpose/i.test(f.prompt)?'purpose':/next|first|should.*do/i.test(f.prompt)?'next-action':/infer|imply|implied|concluded|suggested/i.test(f.prompt)?'inference':'detail';
 return {id,prompt:f.prompt,options,correctOptionId:options[0].id,skill,explanationVi:f.explanationVi,evidence:[{sourceId,quote:f.quote}]};
};
const banks=[];
for(const [index,s] of source.entries()){
 const stageIndex=stages.findIndex(st=>st.id===s.stageId);const advanced=stageIndex>=3;const [place,audience,problem,arrangement,action,deadline]=s.talk;
 const legacy=JSON.parse(fs.readFileSync(path.resolve(base,'../vocabulary',extraVocab[s.topic]+'.json'),'utf8')).items;
 const vocabulary=[...words[s.topic].map(([term,meaningVi,example])=>({term,meaningVi,example})),...legacy.slice(0,10).map(w=>({term:w.term,meaningVi:w.meaningVi,example:w.examples[0].text}))].filter((w,i,a)=>a.findIndex(x=>x.term===w.term)===i);
 const unit={id:s.id,stageId:s.stageId,status:s.status??'draft',title:s.title,description:'Từ vựng, kiến thức liên quan và bài nghe/đọc: '+s.title.toLocaleLowerCase('vi')+'.',order:index,objectives:['Vận dụng nghe và đọc theo chủ đề: '+s.title+'.','Tìm bằng chứng cho đáp án trong văn bản hoặc audio.','Nhận ra cách diễn đạt tương đương và phân tích lựa chọn sai.'],grammarLessonIds:s.grammarLessonIds,vocabulary,strategies:stageIndex<2?['Xác định câu hỏi đang hỏi người, nơi, thời gian hay lý do.','Đọc hoặc nghe cả ý; không chọn chỉ vì gặp lại một từ.','Sau khi trả lời, đối chiếu bằng chứng và mở lại bài nền tảng liên quan.']:['Phân biệt thông tin ban đầu với thông tin đã cập nhật.','Suy luận phải dựa vào bằng chứng; không thêm giả định bên ngoài.','Khi nhiều tài liệu, kiểm tra mốc thời gian và mã tham chiếu trước khi kết luận.']};
 const groups=[];
 const group=(suffix,part,documents,questions,opts={})=>{
  const g={id:s.id+'-'+suffix,unitId:s.id,stageId:s.stageId,part,status:s.status??'draft',version:s.version??1,contextFamilyId:s.id+'-'+suffix,difficulty:stageIndex<1?1:advanced?3:2,role:'lesson',title:s.title+' · Part '+part,instructionVi:part<=4?'Nghe nội dung rồi chọn đáp án phù hợp.':part===6?'Đọc toàn bộ đoạn, chọn từ hoặc câu phù hợp cho từng chỗ trống.':'Đọc thông tin và chọn đáp án dựa trên bằng chứng.',seconds:part<=4?120:part===5?35:part===6?180:240,documents,questions,...opts};groups.push(g);return g;
 };
 const illustration=illustrations.find(i=>i.unitId===s.id);
 if(illustration){
  const id=s.id+'-picture',options=rotate(choices(id,illustration.description,illustration.distractors),index%4);const spoken=options.map((o,i)=>String.fromCharCode(65+i)+'. '+o.text).join(' ');
  group('picture',1,[],[{id:id+'-q',prompt:'Choose the description that matches the illustration.',options,correctOptionId:options.find(o=>o.text===illustration.description).id,skill:'visual-detail',explanationVi:'Đối chiếu người, đồ vật và vị trí nhìn thấy trong hình; không tự suy đoán hành động ngoài hình.',evidence:[{sourceId:'image',quote:illustration.description}]}],{image:{src:illustration.src,alt:'Hình minh họa cho bài luyện mô tả',description:illustration.description},audio:{src:'/toeic/audio/'+id+'.mp3',transcript:spoken,translationVi:'Đáp án mô tả đúng chi tiết có thể quan sát trong hình.',voiceLabel:'Giọng tổng hợp Anh–Mỹ',turns:[{voice:'en-US-JennyNeural',text:spoken}]},seconds:60});
 }
 // Grammar families are shared across units so a quiz never repeats the same template.
 for(const [pi,p] of patterns[s.stageId].entries()){
  const [marked,...rest]=p;const [w1,w2,w3,skill,grammarLessonId,why]=rest;
  const text=marked.replaceAll('{place}',place),answer=text.match(/\[([^\]]+)\]/)[1],prompt=text.replace('['+answer+']','_____');
  const id=s.id+'-p5-'+(pi+1),docId=id+'-text';const options=choices(id,answer,[w1,w2,w3]);
  group('p5-'+(pi+1),5,[{id:docId,title:'Workplace sentence',kind:'exercise',body:prompt}],[{id:id+'-q',prompt:'Choose the best completion.',options,correctOptionId:options[0].id,skill,explanationVi:why,evidence:[{sourceId:docId,quote:prompt}],...(grammarLessonId?{grammarLessonId}:{})}],{contextFamilyId:'p5-'+s.stageId+'-'+pi,seconds:stageIndex<2?50:30});
 }
 // A complete text-completion group; all blanks remain attached to the same document.
 const p6id=s.id+'-p6-text';
 const template=completionTemplates[s.stageId][index%completionTemplates[s.stageId].length];
 const p6body=template.body.replaceAll('{place}',place);
 const p6qs=template.questions.map(([answer,w1,w2,w3,skill,why,quote],i)=>{const id=s.id+'-p6-q'+(i+1),options=choices(id,answer,[w1,w2,w3]);return {id,prompt:'Complete blank '+(i+1)+'.',options,correctOptionId:options[0].id,skill,explanationVi:why,evidence:[{sourceId:p6id,quote}]};});
 group('p6',6,[{id:p6id,title:template.title,body:p6body,kind:'notice'}],p6qs,{contextFamilyId:'p6-'+template.id,seconds:180});
 const readingId=s.id+'-reading-text';const readingDoc={id:readingId,title:s.reading.split('\n')[0],body:s.reading,kind:index%3===0?'notice':'email'};
 const readingQs=s.readingFacts.map((_,i)=>question(s.id+'-reading-q'+(i+1),s.readingFacts,i,readingId));
 if(['paraphrase-basics','advanced-paraphrase'].includes(s.id))readingQs[0].skill='paraphrase';
 // Single-passage groups vary between 2 and 3 questions to support whole-group budgets.
 group('reading',7,[readingDoc],index%4===0?readingQs.slice(0,2):readingQs);
 const multiId=s.id+'-multi';const ref='REF-'+String(index+1).padStart(3,'0');const contact='coordination'+(index+1)+'@example.com';
 const multiA={...readingDoc,id:multiId+'-a'};
 const multiB={id:multiId+'-b',kind:'message',title:'Follow-up request',body:`Regarding the information above, please record our enquiry under ${ref}. We need written confirmation of the current arrangements before we notify our colleagues. Please reply to ${contact}; our old email address is no longer monitored. A telephone message alone will not be sufficient.`};
 const multiC={id:multiId+'-c',kind:'email',title:'Coordinator response',body:`Reference: ${ref}\nThank you for your enquiry. We will send written confirmation to ${contact} by 4 p.m. tomorrow. There is no charge for this confirmation. If it has not arrived by then, contact our coordination desk and quote ${ref}. Please do not submit a new enquiry, as that would create a duplicate record.`};
 const simpleMulti=stageIndex<2;
 if(simpleMulti)multiB.body=`Reply about the notice above. Reference: ${ref}. Please send written confirmation to ${contact} by 4 p.m. tomorrow. Do not use our old email address. Thank you.`;
 const crossFacts=simpleMulti?[s.readingFacts[0],{prompt:'Where should confirmation be sent?',answer:contact,quote:contact,explanationVi:'Địa chỉ nhận mới được ghi rõ trong thư trả lời.'},{prompt:'What is the reference number?',answer:ref,quote:ref,explanationVi:'Mã tham chiếu nằm trong thư trả lời.'},{prompt:'When is confirmation requested?',answer:'By 4 p.m. tomorrow',quote:'by 4 p.m. tomorrow',explanationVi:'Thư trả lời yêu cầu xác nhận trước 4 giờ chiều ngày mai.'},{prompt:'What should not be used?',answer:'The old email address',quote:'Do not use our old email address',explanationVi:'Không sử dụng địa chỉ email cũ.'}]:[s.readingFacts[0],{prompt:'Which address should receive the confirmation?',answer:contact,quote:contact,explanationVi:'Tin nhắn cung cấp địa chỉ mới và email trả lời xác nhận sẽ dùng địa chỉ đó.'},{prompt:'What should the recipient do if confirmation is late?',answer:'Contact the desk using the existing reference',quote:'contact our coordination desk',explanationVi:'Dùng mã đã có để hỏi lại, không gửi yêu cầu mới.'},{prompt:'What can be concluded from the two follow-up documents?',answer:'A written response will be sent to the updated address',quote:'written confirmation',explanationVi:'Tin nhắn yêu cầu trả lời bằng văn bản tới địa chỉ mới; email phản hồi chấp nhận cả hai yêu cầu.'},{prompt:'Why should a new enquiry not be submitted?',answer:'It would create a duplicate record',quote:'duplicate record',explanationVi:'Email cuối yêu cầu giữ cùng hồ sơ và mã tham chiếu.'}];
 const crossQs=crossFacts.map((f,i)=>{const sourceId=i===0?multiA.id:simpleMulti?multiB.id:i===1?multiB.id:multiC.id;const q=question(multiId+'-q'+(i+1),crossFacts,i,sourceId);if(!simpleMulti&&(i===1||i===3)){q.skill='cross-reference';q.evidence=[{sourceId:multiB.id,quote:i===1?contact:'written confirmation'},{sourceId:multiC.id,quote:i===1?contact:'written confirmation'}];}return q;});
 group('multi',7,simpleMulti?[multiA,multiB]:[multiA,multiB,multiC],crossQs,{contextFamilyId:s.id+'-reading',patternFamilies:['follow-up-confirmation'],seconds:advanced?300:360});
 groups.find(g=>g.id===s.id+'-reading').contextFamilyId=s.id+'-reading';
 let turns=s.conversation.map((text,i)=>({voice:i%2?'en-US-GuyNeural':'en-US-JennyNeural',text}));
 let transcript=turns.map((t,i)=>`Speaker ${i%2+1}: ${t.text}`).join('\n');
 const dialogueQs=s.conversationFacts.map((_,i)=>question(s.id+'-dialogue-q'+(i+1),s.conversationFacts,i,'audio'));
 const dialogue=group('dialogue',3,[],dialogueQs,{audio:{src:'/toeic/audio/'+s.id+'-dialogue.mp3',transcript,translationVi:s.conversationFacts.map(f=>f.explanationVi).join(' '),voiceLabel:'Giọng tổng hợp Anh–Mỹ, hai người nói',turns},seconds:150});
 if(s.id==='audio-charts'){
  const chart={id:s.id+'-chart',kind:'chart',title:'Room capacity and availability',body:'Cedar | 20 seats | Available all morning\nBirch | 30 seats | Available from noon\nMaple | 25 seats | Available from 9 a.m.'};
  dialogue.documents=[chart];dialogue.questions[1].skill='cross-reference';dialogue.questions[1].evidence.push({sourceId:chart.id,quote:'Birch | 30 seats | Available from noon'});dialogue.questions[2].skill='cross-reference';dialogue.questions[2].evidence.push({sourceId:chart.id,quote:'Maple | 25 seats'});
 }
 // Part 2 is a question plus three spoken responses. Response text stays hidden until feedback.
 for(let i=0;i<2;i++){
  const f=s.conversationFacts[i];const id=s.id+'-response'+(i+1);const other=i===0?'The office is closed on public holidays.':'Please leave your coat by the door.';
  const authored=indirectResponses[s.id]?.[i];
  const answer=authored?.[1]??(f.answer.endsWith('.')?f.answer:f.answer+'.');const responses=authored?[answer,authored[2],authored[3]]:[answer,other,i===0?'Yes, I have already sent it.':'I have not ordered lunch yet.'];
  // Avoid yes/no response ambiguity: use explicit information questions, not the passage question verbatim.
  const prompt=authored?.[0]??f.prompt;
  const options=rotate(responses.map((text,j)=>({id:id+'-o'+j,text})),(index+i)%3);
  const spoken=[prompt,...options.map((o,j)=>String.fromCharCode(65+j)+'. '+o.text)].join(' ');
  group('response'+(i+1),2,[],[{id:id+'-q',prompt:'Choose the most relevant response to the recorded question.',options,correctOptionId:options.find(o=>o.text===answer).id,skill:'question-response',explanationVi:authored?.[4]??f.explanationVi,evidence:[{sourceId:'audio',quote:answer}]}],{contextFamilyId:s.id+'-dialogue',audio:{src:'/toeic/audio/'+id+'.mp3',transcript:spoken,translationVi:f.explanationVi,voiceLabel:'Giọng tổng hợp Anh–Mỹ',turns:[{voice:'en-US-JennyNeural',text:spoken}]},seconds:60});
 }
 dialogue.contextFamilyId=s.id+'-dialogue';
 if(s.id==='audio-charts')for(const g of groups)if(['reading','multi','dialogue','response1','response2'].some(suffix=>g.id===s.id+'-'+suffix))g.contextFamilyId=s.id+'-capacity-case';
 const talkText=`Attention ${audience} at ${place}. ${problem}. ${arrangement}. Please ${action}. You should do this ${deadline}. This message updates the previous arrangement; other instructions remain unchanged.`;
 const talkFacts=[{prompt:'Who is this announcement intended for?',answer:audience,quote:audience,explanationVi:'Đối tượng được nêu ở đầu thông báo.'},{prompt:'What is the revised arrangement?',answer:arrangement,quote:arrangement,explanationVi:'Đây là phương án mới; cần phân biệt với vấn đề dẫn đến thay đổi.'},{prompt:'What should listeners do?',answer:action,quote:action,explanationVi:`Hành động yêu cầu là “${action}”; mốc thực hiện: ${deadline}.`}];
 group('talk',4,[],talkFacts.map((_,i)=>question(s.id+'-talk-q'+(i+1),talkFacts,i,'audio')),{role:'checkpoint',audio:{src:'/toeic/audio/'+s.id+'-talk.mp3',transcript:talkText,translationVi:'Thông báo mới: '+arrangement+'. Yêu cầu: '+action+'. Thời điểm: '+deadline+'.',voiceLabel:advanced?'Giọng tổng hợp Anh–Anh':'Giọng tổng hợp Anh–Mỹ',turns:[{voice:advanced?'en-GB-SoniaNeural':'en-US-GuyNeural',text:talkText}]},seconds:150});
 const checkpointTextId=s.id+'-checkpoint-text';
 group('checkpoint-reading',7,[{id:checkpointTextId,title:'Updated arrangements',kind:'notice',body:talkText}],talkFacts.map((_,i)=>{const q=question(s.id+'-checkpoint-q'+(i+1),talkFacts,i,checkpointTextId);return q;}),{role:'checkpoint',contextFamilyId:s.id+'-talk',seconds:150});
 banks.push(unitBankSchema.parse({unit,groups}));
}
for(const group of read('source/guided-listening.json')){const parsed=groupSchema.parse(group);const bank=banks.find(b=>b.unit.id===parsed.unitId);if(!bank)throw new Error('Unknown listening unit '+parsed.unitId);bank.groups.push(parsed);}
generateGuidedCourse(base,banks,stages,new Set(JSON.parse(fs.readFileSync(path.resolve(base,'../grammar/manifest.json'))).map(l=>l.id)));
validateToeic(stages,banks,new Set(JSON.parse(fs.readFileSync(path.resolve(base,'../grammar/manifest.json'))).map(l=>l.id)));
for(const bank of banks)write('units/'+bank.unit.id+'.json',bank);
write('manifest.json',banks.map(({unit,groups})=>{const {vocabulary,strategies,...summary}=unit;return {...summary,vocabularyCount:vocabulary.length,questionCount:groups.filter(g=>g.status==='ready').reduce((n,g)=>n+g.questions.length,0),groupCount:groups.filter(g=>g.status==='ready').length,parts:[...new Set(groups.filter(g=>g.status==='ready').map(g=>g.part))].sort()};}));
write('groups.json',banks.flatMap(b=>b.groups.map(({id,unitId,stageId,part,status,role,contextFamilyId,patternFamilies,seconds,difficulty,questions})=>({id,unitId,stageId,part,status,role,contextFamilyId,patternFamilies,seconds,difficulty,questionCount:questions.length,skills:[...new Set(questions.map(q=>q.skill))]}))));
write('audio-manifest.json',banks.flatMap(b=>b.groups.filter(g=>g.audio&&g.status==='ready').map(g=>({id:g.id,src:g.audio.src,turns:g.audio.turns,stageId:g.stageId}))));
console.log(`TOEIC generated: ${banks.length} units, ${banks.reduce((n,b)=>n+b.groups.reduce((v,g)=>v+g.questions.length,0),0)} questions.`);
