import {expandGrammar} from './grammar-expansion.mjs';
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {grammarLessonSchema,grammarQuestionSchema,grammarTopicSchema,validateGrammar} from '../src/grammar/schema.ts';
const root=path.resolve(import.meta.dirname,'..');
const rules=(rows,id)=>rows.map(([key,title,explanationVi,pattern,en,vi,pitfall])=>({id:`${id}-${key}`,title,explanationVi,pattern,examples:[{text:en,translation:vi}],pitfalls:[pitfall]}));
const definitions=[];
function lesson(id,topicId,title,englishTitle,description,rows,notes=[]){definitions.push({id,topicId,title,englishTitle,description,level:topicId==='prepositions'&&id!=='movement-prepositions'||id==='present-be'||id==='present-simple-verbs'?'A1':'A2',order:definitions.filter(l=>l.topicId===topicId).length,objectives:[description,'Nhận biết cấu trúc và vận dụng trong câu có ngữ cảnh.'],rules:rules(rows,id),notes});}
lesson('time-prepositions','prepositions','Giới từ thời gian: in / on / at','Time prepositions','Chọn giới từ cho giờ, ngày, tháng và khoảng thời gian.',[
 ['points','At: mốc thời gian','Dùng at với giờ cụ thể và các cụm như at noon, at midnight, at night.','at + giờ / noon / midnight','We meet at six.','Chúng tôi gặp nhau lúc sáu giờ.','Không nói in six o’clock.'],
 ['days','On: ngày và ngày tháng','Dùng on với thứ, ngày tháng, ngày lễ cụ thể và buổi gắn với một ngày.','on + Monday / 8 May / Friday morning','The class is on Tuesday morning.','Lớp học diễn ra sáng thứ Ba.','In the morning nhưng on Monday morning.'],
 ['periods','In: khoảng thời gian','Dùng in với tháng, năm, mùa, thập niên và các buổi sáng, chiều, tối nói chung.','in + July / 2024 / winter / the evening','She was born in July.','Cô ấy sinh vào tháng Bảy.','At night là ngoại lệ thông dụng, không phải in night.']
],['Không thêm in/on/at trước every, last, next, this trong các cụm như every Monday, next week.','Anh–Anh thường dùng at the weekend; Anh–Mỹ thường dùng on the weekend. Các câu hỏi có liên quan sẽ nêu rõ biến thể.']);
lesson('place-prepositions','prepositions','Nơi chốn: in / on / at','Place prepositions','Phân biệt bên trong, bề mặt và địa điểm.',[
 ['inside','In: bên trong hoặc khu vực','In dùng với vật chứa, không gian, thành phố và quốc gia.','in + a box / a room / Hanoi','The keys are in my bag.','Chìa khóa trong túi tôi.','Không dùng on khi muốn nói vật nằm bên trong túi.'],
 ['surface','On: trên bề mặt','On diễn tả ở trên hoặc gắn vào bề mặt; cũng dùng với màn hình và danh sách.','on + the wall / the desk / the screen','There is a picture on the wall.','Có bức tranh trên tường.','On the wall là trên mặt tường, không phải bên trong bức tường.'],
 ['location','At: điểm hoặc địa điểm','At xem nơi chốn như một điểm hẹn, nơi hoạt động hoặc vị trí cụ thể.','at + the entrance / school / the station','Meet me at the entrance.','Gặp tôi ở lối vào.','In và at đôi khi đều đúng nhưng nhấn mạnh khác nhau; đọc ngữ cảnh và các lựa chọn.']
]);
lesson('position-prepositions','prepositions','Vị trí tương đối','Position prepositions','Diễn tả bên trên, bên dưới, đối diện và giữa các vật.',[
 ['vertical','Trên và dưới','Above/below diễn tả cao/thấp hơn một mốc; under thường là ngay dưới; over có thể là phủ hoặc bắc qua.','above / below / under / over','The shoes are under the bed.','Giày ở dưới giường.','Above không bắt buộc tiếp xúc; on thường có tiếp xúc bề mặt.'],
 ['relative','Vị trí so với vật khác','Between: giữa hai vật được nêu; next to: cạnh; behind: sau; in front of: trước; opposite: đối diện.','between A and B / next to B','The café is between two shops.','Quán nằm giữa hai cửa hàng.','Between không chỉ giới hạn ở hai trong mọi trường hợp; bài này dùng những cặp địa điểm rõ ràng.'],
 ['boundary','Bên trong và bên ngoài','Inside và outside xác định vị trí so với ranh giới hoặc vật bao quanh.','inside / outside + địa điểm','The children are inside the tent.','Bọn trẻ ở trong lều.','Outside là ngoài; không đồng nghĩa với phía trước.']
]);
lesson('movement-prepositions','prepositions','Giới từ chuyển động','Movement prepositions','Mô tả đích đến, đường đi và hướng chuyển động.',[
 ['destination','Đích đến và thay đổi vị trí','To chỉ đích đến; into: vào trong; onto: lên bề mặt; out of: ra khỏi; off: rời bề mặt.','go to / walk into / jump onto','She walked into the room.','Cô ấy đi vào phòng.','In mô tả vị trí; into nhấn mạnh chuyển động vào trong.'],
 ['path','Đường đi','Across: từ bên này sang bên kia; through: xuyên qua; along: dọc theo; around: vòng quanh; up/down: lên/xuống.','across / through / along / around','We drove through the tunnel.','Chúng tôi lái xe qua hầm.','Across a river và along a river diễn tả hai đường đi khác nhau.'],
 ['direction','Hướng chuyển động','Towards chỉ hướng về phía, không khẳng định đã tới; away from chỉ ra xa.','towards / away from + vật hoặc nơi','The child ran towards her mother.','Đứa trẻ chạy về phía mẹ.','To nhấn mạnh đích đến hơn towards.']
]);
lesson('prepositions-review','prepositions','Tổng hợp giới từ','Prepositions in context','Phân biệt thời gian, vị trí và chuyển động trong ngữ cảnh.',[
 ['time','Giới từ thời gian','Đối chiếu mốc giờ, ngày cụ thể và khoảng thời gian trước khi chọn at, on hoặc in.','at a time · on a day · in a month','We meet on Friday at noon.','Chúng tôi gặp thứ Sáu lúc trưa.','Không chọn chỉ dựa vào từ gần chỗ trống; hãy xem cả cụm thời gian.'],
 ['place','Giới từ vị trí','Xác định vật nằm trong, trên bề mặt, ở một điểm hay ở vị trí tương đối.','in / on / at / under / behind','The bag is behind the chair.','Túi ở sau ghế.','Đối diện khác với bên cạnh.'],
 ['movement','Giới từ chuyển động','Xem hành động đi vào, đi ra, đi ngang, đi dọc hay tiến về phía nào.','into / out of / across / along','They walked across the road.','Họ đi sang bên kia đường.','Không nhầm along với across.']
]);
lesson('present-be','tenses','Hiện tại đơn với be','Present simple: be','Dùng am/is/are trong câu khẳng định, phủ định và câu hỏi.',[
 ['forms','Am / is / are','I dùng am; he/she/it và danh từ số ít dùng is; you/we/they và danh từ số nhiều dùng are.','S + am/is/are + bổ ngữ','She is a teacher.','Cô ấy là giáo viên.','Không dùng is với they.'],
 ['negative','Phủ định với be','Đặt not ngay sau am/is/are. Có thể rút gọn isn’t, aren’t và I’m not.','S + am/is/are + not','They are not tired.','Họ không mệt.','Không thêm do/does trước be trong cấu trúc cơ bản này.'],
 ['questions','Câu hỏi với be','Đảo be lên trước chủ ngữ; nếu có từ hỏi thì đặt từ hỏi trước be.','(Wh-word) + am/is/are + S?','Where are the keys?','Chìa khóa ở đâu?','Câu trả lời ngắn dùng be: Yes, she is; No, they aren’t.']
]);
lesson('present-simple-verbs','tenses','Hiện tại đơn với động từ thường','Present simple: verbs','Nói về thói quen, sự thật và lịch trình.',[
 ['affirmative','Khẳng định và ngôi thứ ba','I/you/we/they dùng nguyên mẫu. He/she/it thêm s/es; phụ âm + y đổi thành ies. Have đổi thành has.','S + V / V-s/es','She studies English.','Cô ấy học tiếng Anh.','She study là sai trong câu khẳng định hiện tại đơn.'],
 ['negative','Phủ định với do/does','Dùng do not hoặc does not, sau đó là động từ nguyên mẫu.','S + don’t/doesn’t + V','He does not eat meat.','Anh ấy không ăn thịt.','Không nói doesn’t eats; dấu ngôi đã nằm ở does.'],
 ['questions','Câu hỏi và trả lời ngắn','Dùng Do với I/you/we/they; Does với he/she/it. Động từ chính giữ nguyên mẫu.','(Wh-word) + do/does + S + V?','Does she live here?','Cô ấy sống ở đây phải không?','Yes, she does; không trả lời Yes, she is cho câu hỏi này.']
]);
lesson('present-continuous','tenses','Hiện tại tiếp diễn','Present continuous','Nói về hành động đang diễn ra hoặc tình huống tạm thời.',[
 ['forming','Be + V-ing','Chọn am/is/are theo chủ ngữ rồi thêm động từ V-ing. Dùng cho việc đang xảy ra hoặc tạm thời quanh hiện tại.','S + am/is/are + V-ing','We are waiting for a taxi.','Chúng tôi đang đợi taxi.','Không bỏ be: We waiting là thiếu trợ động từ.'],
 ['spelling','Cách thêm ing','Thông thường thêm ing; nhiều động từ tận cùng e bỏ e; một số động từ ngắn gấp đôi phụ âm cuối.','write → writing; run → running; study → studying','She is making dinner.','Cô ấy đang nấu bữa tối.','Không viết writeing hoặc runing.'],
 ['negative','Phủ định','Đặt not sau am/is/are, giữ động từ V-ing.','S + am/is/are + not + V-ing','He is not sleeping.','Anh ấy không đang ngủ.','Không dùng doesn’t sleeping.'],
 ['questions','Câu hỏi','Đảo am/is/are trước chủ ngữ, giữ V-ing.','(Wh-word) + am/is/are + S + V-ing?','What are they doing?','Họ đang làm gì?','Are you listening? không phải Do you listening?']
],['Một số động từ trạng thái như know, belong, need thường không dùng tiếp diễn trong nghĩa cơ bản; xem bài phân biệt để luyện thêm.']);
lesson('past-simple','tenses','Quá khứ đơn','Past simple','Kể sự kiện và trạng thái đã kết thúc trong quá khứ.',[
 ['affirmative','Động từ quá khứ','Động từ có quy tắc thường thêm ed; động từ bất quy tắc cần học dạng riêng như go → went.','S + V-ed / V2','We visited the museum yesterday.','Chúng tôi thăm bảo tàng hôm qua.','Không dùng go khi kể sự kiện đã kết thúc hôm qua.'],
 ['be','Was / were','I/he/she/it dùng was; you/we/they dùng were. Phủ định thêm not, câu hỏi đảo was/were lên trước chủ ngữ.','S + was/were; Was/Were + S?','They were at home last night.','Tối qua họ ở nhà.','Không dùng did cùng was/were trong câu hỏi cơ bản.'],
 ['negative','Did not + nguyên mẫu','Với động từ thường, dùng didn’t và động từ nguyên mẫu cho mọi chủ ngữ.','S + didn’t + V','She did not come.','Cô ấy đã không đến.','Không nói didn’t came.'],
 ['questions','Câu hỏi với did','Dùng Did trước chủ ngữ và động từ nguyên mẫu; Wh-word đứng trước did.','(Wh-word) + did + S + V?','Where did he go?','Anh ấy đã đi đâu?','Không nói Did he went?']
]);
lesson('present-contrast','tenses','Hiện tại đơn hay tiếp diễn?','Simple or continuous?','Chọn theo ý nghĩa và ngữ cảnh, không chỉ từ dấu hiệu.',[
 ['habit','Thói quen và sự thật','Dùng hiện tại đơn cho việc lặp lại, tình trạng thường xuyên và sự thật chung.','usually / every week + hiện tại đơn','She usually walks to work.','Cô ấy thường đi bộ đi làm.','Every day thường là thói quen, nhưng vẫn cần đọc toàn bộ câu.'],
 ['now','Việc đang xảy ra','Dùng tiếp diễn cho việc đang quan sát hoặc đang diễn ra lúc nói.','am/is/are + V-ing','Look! The children are dancing.','Nhìn kìa! Bọn trẻ đang nhảy múa.','Không dùng present simple chỉ vì chủ ngữ là số nhiều.'],
 ['temporary','Tình huống tạm thời','Tiếp diễn có thể nói về tình huống trong tuần hoặc tháng này dù không diễn ra đúng giây phút nói.','this week / for now + tiếp diễn','We are staying at a hotel this week.','Tuần này chúng tôi tạm ở khách sạn.','Một mốc như this week không tự động quyết định thì; ý nghĩa tạm thời mới quan trọng.'],
 ['state','Động từ trạng thái','Know, belong, need, understand, like và think ở nghĩa ý kiến thường dùng hiện tại đơn.','S + know / like / need ...','I know the answer.','Tôi biết câu trả lời.','Một số động từ có thể dùng tiếp diễn với nghĩa khác; bài này giới hạn ở nghĩa được nêu.']
]);
lesson('comparatives','comparisons','So sánh hơn','Comparatives','So sánh hai người, vật hoặc tình huống.',[
 ['short','Tính từ ngắn + er','Nhiều tính từ một âm tiết thêm er. Một số tính từ hai âm tiết cũng có dạng er thông dụng.','A + be + adjective-er + than + B','The train is faster than the bus.','Tàu nhanh hơn xe buýt.','Không dùng more faster.'],
 ['long','More + tính từ','Nhiều tính từ dài dùng more đứng trước, không thêm er.','A + be + more + adjective + than + B','This chair is more comfortable than that one.','Ghế này thoải mái hơn ghế kia.','Không dùng comfortabler trong ngữ cảnh này.'],
 ['spelling','Thay đổi chính tả','Phụ âm + y đổi thành ier; tận cùng e thêm r; một số từ ngắn gấp đôi phụ âm.','heavy → heavier; big → bigger','This box is heavier than mine.','Hộp này nặng hơn hộp của tôi.','Không viết heavyer hoặc biger.'],
 ['structure','Than và đối tượng so sánh','Dùng than để nối với đối tượng thứ hai trong so sánh hơn.','comparative + than','A feather is lighter than a stone.','Lông vũ nhẹ hơn hòn đá.','Không dùng as thay than trong cấu trúc này.']
],['Một số từ có hơn một dạng hợp lệ, như quieter/more quiet. Câu hỏi tránh đặt hai đáp án hợp lệ cạnh nhau.']);
lesson('superlatives','comparisons','So sánh nhất','Superlatives','Chọn một đối tượng nổi bật nhất trong một nhóm.',[
 ['short','Tính từ ngắn + est','Nhiều tính từ ngắn thêm est khi so sánh một đối tượng với toàn bộ nhóm.','the + adjective-est','This is the tallest building in town.','Đây là tòa nhà cao nhất thị trấn.','Không dùng taller cho ý cao nhất cả thị trấn.'],
 ['long','Most + tính từ','Dùng most trước nhiều tính từ dài.','the most + adjective','It is the most useful tool here.','Đó là công cụ hữu ích nhất ở đây.','Không dùng more khi cần so sánh nhất.'],
 ['spelling','Chính tả với est','Phụ âm + y đổi thành iest; tận cùng e thêm st; một số từ ngắn gấp đôi phụ âm.','easy → easiest; hot → hottest','It was the hottest day.','Đó là ngày nóng nhất.','Không viết hotest hoặc easyest.'],
 ['article','The và phạm vi so sánh','Thông thường dùng the trước dạng so sánh nhất có danh từ. In thường đi với nơi/nhóm; of có thể đi với tập hợp được nêu.','the tallest in the class; the fastest of the three','He is the fastest of the three runners.','Anh ấy nhanh nhất trong ba người chạy.','Có những cấu trúc không dùng the; bài này tập trung vào dạng có phạm vi rõ.']
]);
lesson('equal-comparisons','comparisons','So sánh bằng','As ... as','Diễn đạt bằng nhau hoặc không bằng nhau về tính chất và số lượng.',[
 ['equal','As + nguyên dạng + as','Giữa hai as dùng tính từ hoặc trạng từ nguyên dạng.','as + adjective/adverb + as','She runs as fast as her friend.','Cô ấy chạy nhanh bằng bạn mình.','Không dùng as faster as.'],
 ['negative','Not as ... as','Not as ... as diễn tả mức độ kém hơn ở tính chất được nêu.','not as + adjective/adverb + as','He is not as tall as his brother.','Anh ấy không cao bằng anh trai.','Không thêm more hoặc er vào giữa hai as.'],
 ['quantity','As many / as much','As many dùng với danh từ đếm được số nhiều; as much dùng với danh từ không đếm được.','as many books as; as much time as','We have as much time as they do.','Chúng tôi có nhiều thời gian bằng họ.','Không dùng as many money.']
]);
lesson('irregular-comparisons','comparisons','So sánh bất quy tắc','Irregular comparisons','Nhớ good/bad/far và cách so sánh lượng.',[
 ['good','Good / well → better → best','Good và trạng từ well có dạng so sánh hơn better, so sánh nhất best.','good/well → better → best','She sings better than I do.','Cô ấy hát hay hơn tôi.','Không dùng gooder hoặc goodest.'],
 ['bad','Bad → worse → worst','Bad dùng worse khi so sánh hơn và worst khi so sánh nhất.','bad → worse → worst','This is the worst option.','Đây là lựa chọn tệ nhất.','Worse khác worst; không dùng badder.'],
 ['quantity','Much / many và little','Much/many → more → most. Little ở nghĩa lượng ít → less → least.','more / most; less / least','We need more information.','Chúng tôi cần thêm thông tin.','Với danh từ đếm được, fewer/fewest thường dùng cho lượng ít hơn/ít nhất; không đồng nhất mọi nghĩa của little.'],
 ['distance','Farther / further','Về khoảng cách, far có thể dùng farther/further và farthest/furthest.','far → farther/further → farthest/furthest','The station is farther away.','Nhà ga ở xa hơn.','Further còn dùng với nghĩa thêm nữa; bài này luyện nghĩa khoảng cách.']
]);
lesson('comparisons-review','comparisons','Tổng hợp so sánh','Comparisons in context','Phân biệt hơn, nhất và bằng trong cùng một lượt luyện.',[
 ['comparative','Hơn: er / more / bất quy tắc','So sánh hai đối tượng; có thể dùng er, more hoặc dạng bất quy tắc, thường đi với than.','bigger than / more useful than / better than','This house is larger than ours.','Nhà này lớn hơn nhà chúng tôi.','Không dùng đồng thời more và er.'],
 ['superlative','Nhất: est / most / bất quy tắc','So với toàn bộ nhóm; thường dùng the và phạm vi rõ ràng.','the tallest / the most useful / the best','She is the best player.','Cô ấy là người chơi giỏi nhất.','Không nhầm better với best.'],
 ['equal','Bằng: as ... as','Giữ tính từ hoặc trạng từ nguyên dạng; dùng many/much khi so sánh lượng.','as big as; not as fast as','My bike is as fast as yours.','Xe tôi nhanh bằng xe bạn.','Không thêm er vào giữa as…as.']
]);
const topics=JSON.parse(fs.readFileSync(path.join(root,'content/grammar/topics.json'))).filter(t=>['prepositions','tenses','comparisons'].includes(t.id)).map(t=>grammarTopicSchema.parse(t));
const banks=definitions.map(l=>({lesson:grammarLessonSchema.parse(l),questions:[]}));
let bank;let n=0;let o=0;
for(const raw of fs.readFileSync(path.join(root,'content/grammar/source/questions.txt'),'utf8').split('\n')){
 const line=raw.trim();if(!line)continue;
 if(line.startsWith('#')){bank=banks.find(b=>b.lesson.id===line.slice(1));if(!bank)throw new Error(`Unknown header ${line}`);n=0;o=0;continue;}
 if(!bank)throw new Error('Missing lesson header');
 const isOrder=line.startsWith('>');const fields=(isOrder?line.slice(1):line).split('|');
 if(fields.length!==5)throw new Error(`Invalid source: ${line}`);
 const rule=fields[isOrder?2:3];const ruleId=`${bank.lesson.id}-${rule}`;
 let q;
 if(!isOrder){
  const [prompt,correct,distractors,,why]=fields;const id=`${bank.lesson.id}-mc-${String(++n).padStart(2,'0')}`;
  q={id,lessonId:bank.lesson.id,skillId:ruleId,ruleId,variantGroupId:id,difficulty:bank.lesson.id.endsWith('review')?3:bank.lesson.level==='A1'?1:2,type:'multiple-choice',prompt,options:[correct,...distractors.split('/')].map((text,i)=>({id:`${id}-o${i}`,text})),correctOptionId:`${id}-o0`,completedSentence:prompt.replace('_____',correct),explanationVi:why};
 }else{
  const [sentence,translationVi,,why,flags]=fields;const id=`${bank.lesson.id}-order-${String(++o).padStart(2,'0')}`;
  const tokens=sentence.split(' / ').map((text,i)=>({id:`${id}-t${i}`,text}));const order=tokens.map(t=>t.id);const acceptedOrders=[order];
  if(flags==='front'){
   const start=['in','on','at'].includes(tokens.at(-2)?.text.toLowerCase())?tokens.length-2:tokens.length-1;
   acceptedOrders.push([...order.slice(start),...order.slice(0,start)]);
  }else if(flags.startsWith('alt='))acceptedOrders.push(flags.slice(4).split(',').map(i=>tokens[Number(i)].id));
  q={id,lessonId:bank.lesson.id,skillId:ruleId,ruleId,variantGroupId:id,difficulty:bank.lesson.id.endsWith('review')?3:bank.lesson.level==='A1'?1:2,type:'sentence-order',prompt:'Sắp xếp tất cả các mảnh để diễn đạt câu tiếng Việt.',translationVi,tokens,acceptedOrders,punctuation:['questions'].includes(rule)||sentence.startsWith('Are /')||sentence.startsWith('Is /')||sentence.startsWith('Was /')||sentence.startsWith('Where /')||sentence.startsWith('What /')||sentence.startsWith('Why /')||sentence.startsWith('Does /')||sentence.startsWith('Do /')||sentence.startsWith('Did /')?'?':'.',explanationVi:why};
 }
 bank.questions.push(grammarQuestionSchema.parse(q));
}
// Different exercise types built around the same completed sentence share a context.
const variantOverrides={
 'time-prepositions-mc-01':'weekday-simple', 'time-prepositions-mc-24':'weekday-simple', 'time-prepositions-mc-25':'weekday-simple',
 'time-prepositions-mc-03':'month-simple', 'time-prepositions-mc-22':'month-simple',
 'time-prepositions-mc-11':'day-period-simple', 'time-prepositions-mc-20':'day-period-simple',
};
for(const bank of banks)for(const q of bank.questions){
 const sentence=q.type==='multiple-choice'?q.completedSentence:q.acceptedOrders[0].map(id=>q.tokens.find(t=>t.id===id).text).join(' ');
 const normalized=sentence.toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
 q.variantGroupId=variantOverrides[q.id]?'time-'+variantOverrides[q.id]:'context-'+createHash('sha256').update(normalized).digest('hex').slice(0,16);
}
const sets=[
 {id:'foundations',title:'Nền tảng hằng ngày',description:'Giờ giấc, thói quen và cấu tạo câu với be, do, does.',lessonIds:['time-prepositions','present-be','present-simple-verbs']},
 {id:'present-choice',title:'Thói quen hay đang diễn ra?',description:'Phân biệt hiện tại đơn và hiện tại tiếp diễn.',lessonIds:['present-simple-verbs','present-continuous','present-contrast']},
 {id:'preposition-mix',title:'Giới từ trong ngữ cảnh',description:'Kết hợp thời gian, nơi chốn và chuyển động.',lessonIds:banks.filter(b=>b.lesson.topicId==='prepositions').map(b=>b.lesson.id)},
 {id:'comparison-mix',title:'Chọn cách so sánh',description:'Phân biệt so sánh hơn, nhất và bằng.',lessonIds:banks.filter(b=>b.lesson.topicId==='comparisons').map(b=>b.lesson.id)}
];
expandGrammar(banks,topics,sets);
sets.push(...JSON.parse(fs.readFileSync(path.join(root,'content/grammar/source/practice-sets.json'),'utf8')));
for(const b of banks){b.lesson=grammarLessonSchema.parse(b.lesson);b.questions=b.questions.map(q=>grammarQuestionSchema.parse(q));}
validateGrammar(topics,banks);
const write=(file,data)=>fs.writeFileSync(path.join(root,'content/grammar',file),JSON.stringify(data,null,2)+'\n');
write('topics.json',topics);
for(const b of banks){write(`lessons/${b.lesson.id}.json`,b.lesson);write(`questions/${b.lesson.id}.json`,b.questions);}
write('manifest.json',banks.map(({lesson,questions})=>{const {rules,notes,objectives,...summary}=lesson;return {...summary,questionCount:questions.length,choiceCount:questions.filter(q=>'options' in q).length,orderCount:questions.filter(q=>'tokens' in q).length,keywords:rules.map(r=>r.title)};}));
write('practice-sets.json',sets);
console.log(`Grammar generated: ${topics.length} groups, ${banks.length} lessons, ${banks.reduce((n,b)=>n+b.questions.length,0)} questions.`);
