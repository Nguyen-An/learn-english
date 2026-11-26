import fs from 'node:fs';
import path from 'node:path';
import { lessonSchema, topicSchema, validateCurriculum } from '../src/content-schema.ts';
const root = path.resolve(import.meta.dirname, '..');
const source = fs.readFileSync(path.join(root, 'content/source/curriculum.txt'), 'utf8');
const matching = JSON.parse(fs.readFileSync(path.join(root, 'content/source/matching.json'), 'utf8'));
const pronunciations = JSON.parse(fs.readFileSync(path.join(root, 'content/source/pronunciations.json'), 'utf8'));
// Frames surround authored, bilingual collocations; no server or runtime text generation is used.
const frames = {
  routine: ['I usually {a}.|Tôi thường {a}.', 'I try to {b}.|Tôi cố gắng {b}.', 'As part of my daily life, I need to {a}.|Trong sinh hoạt hằng ngày, tôi cần {a}.', 'When I have enough time, I {b}.|Khi có đủ thời gian, tôi {b}.', 'Could you help me {a}?|Bạn có thể giúp tôi {a} không?', 'Today, I plan to {b}.|Hôm nay tôi định {b}.'],
  people: ['I would like to {a}.|Tôi muốn {a}.', 'I plan to {b}.|Tôi định {b}.', 'This week, I want to {a}.|Tuần này tôi muốn {a}.', 'It would be nice to {b}.|Sẽ thật tốt nếu {b}.', 'Can you help me {a}?|Bạn có thể giúp tôi {a} không?', 'We have decided to {b}.|Chúng tôi đã quyết định {b}.'],
  cooking: ['I want to {a}.|Tôi muốn {a}.', 'We need to {b}.|Chúng ta cần {b}.', 'For this meal, I need to {a}.|Để làm bữa này, tôi cần {a}.', 'The next step is to {b}.|Bước tiếp theo là {b}.', 'Could you help me {a}?|Bạn có thể giúp tôi {a} không?', 'Before serving the food, remember to {b}.|Trước khi dọn đồ ăn, nhớ {b}.'],
  restaurant: ['I would like to {a}.|Tôi muốn {a}.', 'We can {b}.|Chúng ta có thể {b}.', 'At this restaurant, I want to {a}.|Ở nhà hàng này, tôi muốn {a}.', 'Before we finish our meal, I need to {b}.|Trước khi kết thúc bữa ăn, tôi cần {b}.', 'Could you help me {a}?|Bạn có thể giúp tôi {a} không?', 'Next time we eat out, we should {b}.|Lần sau đi ăn ngoài, chúng ta nên {b}.'],
  home: ['I need to {a}.|Tôi cần {a}.', 'We plan to {b}.|Chúng ta định {b}.', 'While looking after our home, we need to {a}.|Khi chăm sóc nhà cửa, chúng ta cần {a}.', 'Could you {b}?|Bạn có thể {b} không?', 'Please remember to {a}.|Xin nhớ {a}.', 'This weekend, we have time to {b}.|Cuối tuần này, chúng ta có thời gian {b}.'],
  shopping: ['I want to {a}.|Tôi muốn {a}.', 'I need to {b}.|Tôi cần {b}.', 'While shopping, I plan to {a}.|Khi mua sắm, tôi định {a}.', 'Before paying, I should {b}.|Trước khi trả tiền, tôi nên {b}.', 'Could you help me {a}?|Bạn có thể giúp tôi {a} không?', 'Next time, I will {b}.|Lần sau tôi sẽ {b}.'],
  health: ['I need to {a}.|Tôi cần {a}.', 'I would like to {b}.|Tôi muốn {b}.', 'When discussing my health, I want to {a}.|Khi nói về sức khỏe, tôi muốn {a}.', 'Could you help me {b}?|Bạn có thể giúp tôi {b} không?', 'I think I should {a}.|Tôi nghĩ tôi nên {a}.', 'At my next visit, I will ask how to {b}.|Lần tới, tôi sẽ hỏi cách {b}.'],
  body: ['I need to {a}.|Tôi cần {a}.', 'I try to {b}.|Tôi cố gắng {b}.', 'During this activity, I need to {a}.|Trong hoạt động này, tôi cần {a}.', 'Could you show me how to {b}?|Bạn có thể chỉ tôi cách {b} không?', 'I am learning how to {a}.|Tôi đang học cách {a}.', 'It may be necessary to {b}.|Có thể cần {b}.'],
};
frames.description=frames.people;frames.feelings=frames.people;frames.opinions=frames.people;
frames.work=['I need to {a}.|Tôi cần {a}.','We plan to {b}.|Chúng ta định {b}.','During the working day, I need to {a}.|Trong ngày làm việc, tôi cần {a}.','Could you help me {b}?|Bạn có thể giúp tôi {b} không?','Before the next meeting, I want to {a}.|Trước cuộc họp tới, tôi muốn {a}.','Our team has decided to {b}.|Nhóm chúng tôi đã quyết định {b}.'];
frames.study=['I want to {a}.|Tôi muốn {a}.','I am learning to {b}.|Tôi đang học cách {b}.','To prepare for class, I need to {a}.|Để chuẩn bị cho lớp, tôi cần {a}.','Could you show me how to {b}?|Bạn có thể chỉ tôi cách {b} không?','During this study session, I will {a}.|Trong buổi học này, tôi sẽ {a}.','Before studying again, I plan to {b}.|Trước lần học tới, tôi định {b}.'];
frames.travel=['I need to {a}.|Tôi cần {a}.','I would like to {b}.|Tôi muốn {b}.','On this trip, I need to {a}.|Trong chuyến đi này, tôi cần {a}.','Could you help me {b}?|Bạn có thể giúp tôi {b} không?','Before continuing my journey, I want to {a}.|Trước khi đi tiếp, tôi muốn {a}.','Next time I travel, I will {b}.|Lần sau đi du lịch, tôi sẽ {b}.'];
frames.transport=['I need to {a}.|Tôi cần {a}.','I plan to {b}.|Tôi định {b}.','For this journey, I need to {a}.|Cho hành trình này, tôi cần {a}.','Could you help me {b}?|Bạn có thể giúp tôi {b} không?','Before setting off, I want to {a}.|Trước khi khởi hành, tôi muốn {a}.','Next time, I will {b}.|Lần sau tôi sẽ {b}.'];
frames.places=['I want to {a}.|Tôi muốn {a}.','I need to {b}.|Tôi cần {b}.','While exploring the town, I plan to {a}.|Khi khám phá thị trấn, tôi định {a}.','Could you help me {b}?|Bạn có thể giúp tôi {b} không?','Before heading home, I want to {a}.|Trước khi về nhà, tôi muốn {a}.','Tomorrow, I will {b}.|Ngày mai tôi sẽ {b}.'];
frames.services=frames.places;
frames.technology=['I need to {a}.|Tôi cần {a}.','I am learning to {b}.|Tôi đang học cách {b}.','While using this device, I need to {a}.|Khi dùng thiết bị này, tôi cần {a}.','Could you show me how to {b}?|Bạn có thể chỉ tôi cách {b} không?','The instructions explain how to {a}.|Hướng dẫn giải thích cách {a}.','Before finishing, remember to {b}.|Trước khi kết thúc, nhớ {b}.'];
frames.hobbies=['I like to {a}.|Tôi thích {a}.','I want to {b}.|Tôi muốn {b}.','In my free time, I like to {a}.|Lúc rảnh, tôi thích {a}.','This weekend, I plan to {b}.|Cuối tuần này tôi định {b}.','Could you show me how to {a}?|Bạn có thể chỉ tôi cách {a} không?','With my friends, I would like to {b}.|Cùng bạn bè, tôi muốn {b}.'];
frames.sports=['I want to {a}.|Tôi muốn {a}.','I am learning to {b}.|Tôi đang học cách {b}.','At our next practice, I want to {a}.|Ở buổi tập tới, tôi muốn {a}.','Could you show me how to {b}?|Bạn có thể chỉ tôi cách {b} không?','Our instructor suggested that we {a}.|Người hướng dẫn gợi ý chúng ta {a}.','This weekend, we plan to {b}.|Cuối tuần này, chúng ta định {b}.'];
frames.weather=['I want to {a}.|Tôi muốn {a}.','I need to {b}.|Tôi cần {b}.','Before making outdoor plans, I want to {a}.|Trước khi lên kế hoạch ngoài trời, tôi muốn {a}.','Could you help me {b}?|Bạn có thể giúp tôi {b} không?','When the weather changes, I try to {a}.|Khi thời tiết đổi, tôi cố gắng {a}.','This year, I plan to {b}.|Năm nay tôi định {b}.'];
frames.nature=['I like to {a}.|Tôi thích {a}.','We need to {b}.|Chúng ta cần {b}.','When spending time outdoors, I want to {a}.|Khi ở ngoài trời, tôi muốn {a}.','Our guide explained how to {b}.|Hướng dẫn viên giải thích cách {b}.','With my family, I plan to {a}.|Cùng gia đình, tôi định {a}.','In the future, we hope to {b}.|Trong tương lai, chúng tôi hy vọng {b}.'];
frames.time=['I need to {a}.|Tôi cần {a}.','I plan to {b}.|Tôi định {b}.','When arranging my day, I need to {a}.|Khi sắp xếp ngày của mình, tôi cần {a}.','Could you help me {b}?|Bạn có thể giúp tôi {b} không?','Before confirming the details, I want to {a}.|Trước khi xác nhận chi tiết, tôi muốn {a}.','Next time, I will {b}.|Lần sau tôi sẽ {b}.'];
// Explicit tags take precedence over lesson-level categories for mixed lessons.
const overrides = {
  interested:'adjective', favourite:'adjective', surprised:'adjective', confused:'adjective', curious:'adjective', unsure:'adjective', certain:'adjective', satisfied:'adjective', ready:'adjective', sleepy:'adjective', delayed:'adjective', closed:'adjective', busy:'adjective', convenient:'adjective', noisy:'adjective', available:'adjective',
  vegetarian:'adjective', vegan:'adjective', tight:'adjective', loose:'adjective', faulty:'adjective', 'in stock':'phrase', 'on time':'adverb phrase', 'out of office':'phrase',
  hydrated:'adjective', healthy:'adjective', renewable:'adjective', 'eco-friendly':'adjective',
  'in advance':'adverb phrase', 'at the moment':'adverb phrase','for a while':'adverb phrase','right away':'adverb phrase','every other day':'adverb phrase','from time to time':'adverb phrase',
  soon:'adverb', later:'adverb', early:'adverb', late:'adverb', 'next to':'preposition','in front of':'preposition',opposite:'preposition',between:'preposition',behind:'preposition',nearby:'adverb','on foot':'adverb phrase',
  'appointment only':'phrase','no entry':'phrase', 'looking forward to':'phrase', "can't stand":'verb phrase',"don't mind":'verb phrase', 'keen on':'adjective phrase', 'fond of':'adjective phrase',
  'go straight':'verb phrase','turn left':'verb phrase','turn right':'verb phrase',
};
const alternatives = {'fridge':['refrigerator'], 'lorry':['truck'], 'petrol':['gasoline'], 'pavement':['sidewalk'], 'underground':['subway'], 'trainers':['sneakers'], 'trousers':['pants'], 'postcode':['postal code','zip code'], 'connecting flight':['connection'], 'take out the rubbish':['take out the trash'], 'lift':['elevator'], 'yoghurt':['yogurt'], 'neighbour':['neighbor'], 'favourite':['favorite'], 'practise':['practice'], 'apologize':['apologise'], 'memorize':['memorise'], 'summarize':['summarise'], 'shopping centre':['shopping center'], 'community centre':['community center'], 'recycling centre':['recycling center'], 'theatre':['theater'], 'colour':['color'], 'eco-friendly':['eco friendly'], 'T-shirt':['t shirt','t-shirt']};
const topics=[],lessons=[];let topic,lesson,pack;
const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
for (const [lineNumber,raw] of source.split('\n').entries()) {
  const line=raw.trim(); if(!line)continue;
  const parts=line.split('|');
  if(line.startsWith('@')) {
    const [id,title,nameVi,icon,color,level]=parts;
    topic={id:id.slice(1),title,nameVi,icon,color,level,description:`Từ vựng và cách dùng trong chủ đề ${nameVi.toLocaleLowerCase('vi')}.`};topics.push(topic);continue;
  }
  if(line.startsWith('#')) {
    const [id,title,description,pos,p]=parts;pack=p;
    lesson={schemaVersion:2,id:id.slice(1),topicId:topic.id,title,description,level:topic.level,order:lessons.filter(l=>l.topicId===topic.id).length,items:[],questions:[],sourcePos:pos};lessons.push(lesson);continue;
  }
  if(parts.length!==4 || !lesson || !frames[pack]) throw new Error(`Invalid source line ${lineNumber+1}`);
  const [term,meaningVi,en,vi]=parts;
  const usages=en.split(';'),translations=vi.split(';');
  if(usages.length!==2||translations.length!==2||usages.some(s=>s.split('@').length!==2)) throw new Error(`Expected two marked usages: ${term}`);
  const id=`${lesson.id}-${slug(term)}`;
  const fill=(f,lang,blank=false)=>f.replace(/\{([ab])\}/g,(_,key)=>{
    const i=key==='a'?0:1;
    return (lang==='en'?usages[i]:translations[i]).replace('@',blank?'_____':lang==='en'?term:meaningVi);
  });
  const examples=frames[pack].slice(0,2).map(f=>{const[e,v]=f.split('|');return {text:fill(e,'en'),translation:fill(v,'vi')};});
  const collocations=usages.map((u,i)=>({text:u.replace('@',term),translation:translations[i].replace('@',meaningVi)}));
  let partOfSpeech=overrides[term]??(lesson.sourcePos==='mixed'?(usages[0].startsWith('@')?(term.includes(' ')?'verb phrase':'verb'):'noun'):lesson.sourcePos);
  if(lesson.id==='morning-routine'&&['wake up','get up','get dressed','make the bed'].includes(term))partOfSpeech='verb phrase';
  lesson.items.push({id,term,meaningVi,partOfSpeech,...(matching[id]??{}),...(pronunciations[term]?{ipa:pronunciations[term]}:{}),examples,collocations});
  frames[pack].slice(2).forEach((f,i)=>{const[e,v]=f.split('|');lesson.questions.push({id:`${id}-q${i+1}`,itemId:id,type:'cloze',prompt:fill(e,'en',true),acceptedAnswers:[term,...(alternatives[term]??[]).filter((a,i,all)=>a.toLowerCase()!==term.toLowerCase()&&all.findIndex(b=>b.toLowerCase()===a.toLowerCase())===i)],explanationVi:fill(v,'vi')});});
}
const knownIds = new Set(lessons.flatMap(l => l.items.map(w => w.id)));
for (const id of Object.keys(matching)) if (!knownIds.has(id)) throw new Error(`Unknown matching metadata item: ${id}`);
for(const l of lessons)delete l.sourcePos;
const parsedTopics=topics.map(t=>topicSchema.parse(t));const parsedLessons=lessons.map(l=>lessonSchema.parse(l));
validateCurriculum(parsedTopics,parsedLessons);
for(const topic of parsedTopics){const list=parsedLessons.filter(l=>l.topicId===topic.id);if(list.reduce((n,l)=>n+l.items.length,0)<50)throw new Error(`Expected at least 50 terms: ${topic.id}`);}
const directory=path.join(root,'content/vocabulary');fs.mkdirSync(directory,{recursive:true});
// Only generated lesson JSONs live in this directory. Validate everything before replacing them.
for(const name of fs.readdirSync(directory))if(name.endsWith('.json'))fs.unlinkSync(path.join(directory,name));
const write=(file,value)=>fs.writeFileSync(path.join(root,file),JSON.stringify(value,null,2)+'\n');
write('content/topics.json',parsedTopics);
for(const l of parsedLessons)write(`content/vocabulary/${l.id}.json`,l);
write('content/manifest.json',parsedLessons.map(({items,questions,...rest})=>({...rest,itemCount:items.length,questionCount:questions.length})));
console.log(`Generated ${topics.length} topics, ${lessons.length} lessons, ${lessons.reduce((n,l)=>n+l.items.length,0)} terms, ${lessons.reduce((n,l)=>n+l.questions.length,0)} questions.`);
