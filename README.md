# English Notes

Website ôn từ vựng theo chủ đề, dùng React + TypeScript + Vite. Không backend, không tài khoản, không ghi dữ liệu người học vào cookie, localStorage hay IndexedDB. Nội dung và lịch sử chọn câu chỉ được giữ trong bộ nhớ tab; tải lại sẽ xóa lượt luyện và lịch sử này.

## Chạy và kiểm tra

Yêu cầu Node.js >= 22.18.

```sh
npm install
npm run dev
npm test
npm run build
```

`npm run build` kiểm tra toàn bộ nội dung trước khi kiểm tra TypeScript và build. Bộ kiểm thử bao gồm dữ liệu, chấm đáp án, phân bổ câu, hạn chế lặp và luồng thao tác trên DOM.

Upload `dist/` lên hosting tĩnh. Cloudflare Pages: build command `npm run build`, output `dist`. `public/_redirects` hỗ trợ SPA fallback; với hosting khác, cấu hình các đường dẫn ứng dụng trả về `index.html`.

## Nội dung hiện có

- 18 chủ đề, 50 mục từ/chủ đề: **900 từ/cụm từ không trùng nhau**.
- Mỗi chủ đề gồm 5 bài, 10 mục/bài: **90 bài học**.
- Mỗi mục có nghĩa tiếng Việt, loại từ, 2 cách dùng song ngữ và 2 ví dụ: **1.800 ví dụ**.
- Mỗi mục có 4 biến thể bài điền từ: **3.600 câu hỏi**, không có đề tiếng Anh trùng nguyên văn.
- Phiên âm được giữ lại cho các mục đã có từ bản đầu; các mục còn lại không tự bịa phiên âm. Chưa có âm thanh.
- Nhãn A1/A2 là mức định hướng cho chủ đề, không phải phân loại CEFR đã được kiểm định riêng cho từng mục.

Câu được tạo từ **hai cách dùng biên soạn cho mỗi mục**, kết hợp với các mẫu câu theo chủ đề. Bốn biến thể câu hỏi không đồng nghĩa với bốn ngữ cảnh được biên soạn độc lập. Các kiểm tra tự động bảo đảm cấu trúc, tham chiếu, số lượng, trùng lặp và việc lộ đáp án; không thay thế rà soát ngôn ngữ. Có thể sửa từng câu JSON để bổ sung ngữ cảnh độc lập theo thời gian.

## Cách tạo đề

- Theo bài: 10 câu, mỗi mục từ một câu.
- Theo chủ đề: chọn 10, 20 hoặc 30 câu, phân bổ đều qua 5 bài.
- Khi tạo lại đề trong cùng tab, ưu tiên từ ít xuất hiện và câu chưa được chọn của từng từ.
- Khi đã dùng hết biến thể của một từ, bắt đầu vòng mới và tránh lặp câu cuối của vòng trước.
- Luyện lại câu sai chỉ lấy các mục sai, ưu tiên biến thể khác.
- Có gợi ý tiếng Việt để xác định nghĩa và từ cần luyện. Chấm đáp án bỏ qua hoa/thường, khoảng trắng thừa và một số biến thể ký tự; chấp nhận biến thể chính tả được khai báo.
- Tải lại tab xóa lịch sử tạm. Không thể bảo đảm tránh lặp giữa các lần truy cập độc lập.

## Cấu trúc nội dung

```text
content/
  topics.json                Danh sách chủ đề
  manifest.json              Thông tin bài và số lượng để tải trang chủ nhẹ
  vocabulary/*.json          Một file cho mỗi bài, schemaVersion: 2
  source/
    curriculum.txt           Nguồn biên soạn gọn theo chủ đề và bài
    pronunciations.json      Những phiên âm đã có
scripts/
  generate-content.mjs       Tạo JSON tĩnh từ nguồn biên soạn
  validate-content.mjs       Kiểm tra JSON và manifest
src/
  content-schema.ts          Schema và quy tắc kiểm tra dùng chung
  content.ts                 Manifest và bộ tải bài theo yêu cầu
  quiz.ts                    Tạo đề và lịch sử chọn câu trong bộ nhớ
  session.tsx                Học bằng thẻ, luyện tập, kết quả
```

Giao diện chỉ tải nội dung các bài cần mở. Với luyện cả chủ đề, tải các bài thuộc chủ đề đó. Kết quả build chia nội dung thành các tệp riêng.

### Chỉnh trực tiếp JSON

Mỗi bài có `items` và `questions` riêng. Mỗi câu hỏi tham chiếu `itemId`; trường `prompt` có đúng một `_____`. `acceptedAnswers` chứa từ chuẩn và những đáp án thay thế thực sự hợp lệ. `explanationVi` là bản dịch câu đã điền.

Sau khi sửa hoặc thêm bài, cập nhật `content/manifest.json` tương ứng, rồi chạy:

```sh
npm run content:check
npm test
npm run build
```

Giữ ID của mục từ và câu hỏi ổn định khi chỉnh cách diễn đạt. Hiện chỉ dùng câu hỏi `cloze`.

### Biên soạn qua nguồn gọn

`curriculum.txt` có định dạng:

```text
@topic-id|English title|Tên tiếng Việt|sun|sage|A1
#lesson-id|Lesson title|Tên bài|noun|routine
term|nghĩa tiếng Việt|action with @;another action with @|cách dùng với @;cách dùng khác với @
```

`@` trong dòng mục từ là vị trí thay từ hoặc nghĩa tiếng Việt. Có thể dùng bản dịch hoàn chỉnh không có `@` nếu thay trực tiếp tạo tiếng Việt thiếu tự nhiên. Hai cách dùng tiếng Anh phải có đúng một `@` mỗi cách. Các kiểu câu theo chủ đề nằm trong `scripts/generate-content.mjs`.

```sh
npm run content:generate
npm run content:check
npm test
```

**Lệnh generate sẽ tạo lại toàn bộ `content/vocabulary/*.json`, `topics.json` và `manifest.json`.** Hãy chỉnh nguồn biên soạn nếu dùng quy trình này; thay đổi chỉ có trong JSON sẽ bị ghi đè. Khi biên tập ngân hàng JSON độc lập, không chạy generate lại nếu chưa đưa những thay đổi đó vào nguồn.

Nguồn hiện có tối thiểu 50 mục/chủ đề. Có thể thêm bài và mục về sau; không có giới hạn 50 trong giao diện hoặc thuật toán tạo đề. Khi tăng quy mô, cập nhật các kiểm thử số lượng của bản nội dung tương ứng.

## Ghép từ & nghĩa

Chế độ ghép cặp có ở trang bài học và trang chủ đề:

- `/lessons/:lessonId/matching`: mặc định 10 cặp.
- `/topics/:topicId/matching`: chọn 10 hoặc 20 cặp, lấy đều giữa các bài và ưu tiên từ chưa xuất hiện trong tab.
- Mỗi lượt tối đa 5 cặp, hai cột xáo trộn riêng. Chạm một ô rồi chạm ô ở cột còn lại; chọn lại trong cùng cột để đổi hoặc bỏ chọn. Dùng Tab, Enter và Space khi học bằng bàn phím.
- Cặp đúng giữ nguyên vị trí và được khóa. Cặp sai chỉ đánh dấu hai ô vừa chọn, cho thử lại ngay, không tự lộ đáp án.
- Chuyển lượt bằng nút khi đã ghép hết. Không có giới hạn thời gian.
- Kết quả gồm số cặp đúng ngay lần đầu và tổng số lần ghép nhầm. Cả hai mục từ liên quan trong một lần ghép nhầm được tính là cần luyện lại, dù sau đó ghép đúng.
- Luyện lại chỉ lấy những từ đã nhầm; “Chơi lượt mới” trở lại số cặp đã chọn ban đầu.

Để tránh đáp án mơ hồ, bộ tạo lượt tách các mục có nghĩa trùng/đồng nghĩa được khai báo sang lượt khác; không bỏ mất mục nào. Vì vậy một số lượt có thể ít hơn 5 cặp.

Thông tin dành riêng cho chế độ này trong mỗi mục JSON:

```json
{
  "matchingMeaningVi": "nghĩa ngắn dành cho ô ghép, không bắt buộc",
  "matchingConflictGroups": ["nhom-tu-co-nghia-de-nham"]
}
```

Nếu không có `matchingMeaningVi`, dùng nguyên `meaningVi`. Giữ nguyên dấu tiếng Việt; không tự cắt ngắn nghĩa. Các mục chia sẻ một nhóm xung đột không xuất hiện chung trong một lượt. Những nghĩa trùng nguyên văn hoặc có thành phần nghĩa trùng nhau qua dấu phẩy, chấm phẩy hoặc gạch chéo cũng được tách tự động.

Khi dùng quy trình generate, biên tập các trường này tại `content/source/matching.json`, khóa là ID mục từ. Generator kiểm tra ID tồn tại và ghi metadata vào JSON bài học. `src/matching.ts` xử lý chọn từ, chia lượt và trạng thái ghép; `src/matching-session.tsx` là giao diện. Dữ liệu lựa chọn và kết quả chỉ nằm trong bộ nhớ tab.

## Ngữ pháp và luyện tổng hợp

Hiện có **15 nhóm, 77 bài và 5.042 bài tập**, gồm 15 bài ban đầu và 62 bài mở rộng. Các nhóm mới: danh từ/mạo từ, đại từ/sở hữu, từ chỉ định/số lượng, cấu trúc câu, câu hỏi, modal verbs, tính từ/trạng từ, liên từ, dạng động từ, điều kiện, bị động và mệnh đề quan hệ. Nhóm thì có thêm going to, will, quá khứ tiếp diễn, hiện tại hoàn thành và bài phân biệt.

Nội dung được tổ chức theo Nền tảng, Giao tiếp, Mở rộng, có bộ lọc A1/A2/B1 và tìm kiếm không dấu. Trình độ là định hướng biên soạn, không phải chứng nhận CEFR. Bài có liên kết kiến thức nên biết trước nhưng không khóa người học. Có 27 bộ luyện tổng hợp, gồm theo nhóm và theo tình huống như gia đình, mua sắm, kể chuyện, quy định và kế hoạch cuối tuần.

- `/grammar`: nhóm kiến thức, bộ lọc và tìm bài.
- `/grammar/topics/:topicId`: danh sách bài và luyện cả nhóm.
- `/grammar/lessons/:lessonId`: mục tiêu, quy tắc, ví dụ song ngữ và lỗi thường gặp.
- `/grammar/lessons/:lessonId/practice`: luyện một bài.
- `/grammar/topics/:topicId/practice`: luyện kết hợp các bài trong nhóm.
- `/practice`: chọn bộ luyện tổng hợp hoặc một bài cụ thể.

Giữ nguyên các đường dẫn từ vựng và ghép từ/nghĩa. Không cần backend. Màn hình ngữ pháp và JSON từng bài được tải khi cần; không đưa toàn bộ ngân hàng vào bundle ban đầu. Kết quả và lịch sử chọn câu chỉ nằm trong bộ nhớ tab, mất khi tải lại trang.

### Bảy dạng luyện tập

| Mã | Thao tác |
| --- | --- |
| `multiple-choice` | Chọn đáp án cho một chỗ trống. |
| `sentence-order` | Chạm các cụm để xếp câu; có bỏ mảnh, hoàn tác, xóa hết. |
| `sentence-choice` | Chọn câu đúng để diễn đạt một ý tiếng Việt. |
| `dialogue` | Đọc hội thoại và chọn lời đáp phù hợp. |
| `error-correction` | Chọn phần sai rồi chọn cách sửa; phải đúng cả hai bước. |
| `pair-match` | Chạm vế trái rồi vế phải để ghép; có thể đổi hoặc xóa cặp. |
| `sentence-transform` | Đọc câu nguồn và yêu cầu, xếp các cụm thành câu mới. |

Không bắt buộc kéo thả, gõ bàn phím hoặc hover. Người học được đổi đáp án trước khi Kiểm tra; sau đó câu được khóa và hiện đáp án, giải thích, quy tắc. Kết quả gom lỗi theo điểm kiến thức, cho xem lại và luyện lại trong phiên. Ghép cặp hiện toàn bộ đáp án đúng sau khi chấm; không có AI tự đoán các cách diễn đạt khác.

Có lựa chọn 5/10/15/20 câu khi ngân hàng đủ ngữ cảnh, đồng thời hiện lựa chọn tối đa thực tế nếu ít hơn 20. Lượt mặc định 10 câu. Chỉ những dạng có nội dung trong phạm vi đã chọn mới xuất hiện.

**Số bài tập khác với số ngữ cảnh độc lập.** Số bài tập tùy dạng phù hợp, không ép mọi câu nguồn thành bốn bài tập. Năm bài ưu tiên (`some-any`, `demonstratives`, `few-little`, `articles-the-zero`, `word-order`) có 36–37 nhóm ngữ cảnh/bài; các bài mở rộng khác giữ từ 18 ngữ cảnh trở lên; một ngữ cảnh có thể được luyện bằng điền từ, chọn câu, xếp câu và sửa lỗi. Chúng dùng cùng `variantGroupId`, không xuất hiện chung trong một đề. Không coi 4 dạng của cùng câu là 4 ngữ cảnh mới. Các bài cũ vẫn có 40 câu/bài. Dạng hội thoại, ghép vế và biến đổi câu được thêm có chọn lọc ở các bài phù hợp, không có ở mọi bài.

Bộ chọn đề phân bổ theo bài, điểm kiến thức, dạng bài và độ khó; ưu tiên câu/ngữ cảnh chưa chọn trong tab. Đề kết hợp giữ khoảng 30% bài xếp/biến đổi câu khi đủ dữ liệu. Luyện lại ưu tiên ngữ cảnh khác thuộc điểm kiến thức làm sai; nếu không còn ngữ cảnh mới thì đánh dấu lặp. Không bảo đảm tránh lặp giữa những lần đóng/mở website.

### Nguồn biên soạn và tạo JSON

```text
content/grammar/
  topics.json
  manifest.json
  lessons/*.json
  questions/*.json
  practice-sets.json
  source/questions.txt          Nguồn câu hỏi 15 bài ban đầu
  source/expansion/*.json       Nguồn lý thuyết và câu hỏi 62 bài mới
  source/practice-sets.json     Bộ luyện theo tình huống
scripts/generate-grammar.mjs    Entry point tạo toàn bộ nội dung
scripts/grammar-expansion.mjs   Chuyển nguồn mở rộng sang các dạng bài
scripts/validate-grammar.mjs    Kiểm tra JSON, manifest và bộ luyện
src/grammar/                   Schema, loader và màn hình
src/practice/                  Chọn đề, chấm bài và bảy dạng giao diện
```

**Generate ghi đè JSON xuất bản.** Sửa nguồn tương ứng trước rồi chạy:

```sh
npm run grammar:generate
npm run grammar:check
npm run build
```

Nguồn mở rộng có `topic`, `level`, `lessons`. Mỗi bài có ID, tiêu đề, mô tả, quy tắc, tùy chọn `prerequisites`, `notes`, `extras`. Mỗi quy tắc có giải thích, công thức, lỗi thường gặp và `items`. Ví dụ một dòng item:

```text
She enjoys [reading] novels.|Cô ấy thích đọc tiểu thuyết.|to read|reads
```

Dấu ngoặc vuông đánh dấu đáp án; các trường cuối là đáp án nhiễu. Định dạng chuỗi được giữ cho dữ liệu cũ. Các bài nền tảng dùng item dạng object với `id`, `marked`, `translation`, `distractors`, `contextVi`, `explanation`, `difficulty`, `formats`; có thể thêm `contextGroupId`, `tokens`, `acceptedTokenOrders`. Chỉ tạo các dạng được khai báo trong `formats`, đặc biệt không biến một câu khác nghĩa nhưng đúng ngữ pháp thành bài tìm lỗi. Hai item đầu của quy tắc làm ví dụ song ngữ. Chỉ sử dụng dấu ngoặc vuông cho đúng một đáp án; dấu `|` là phân cách, không dùng trong nội dung câu. Câu tiếng Anh kết thúc bằng `.`, `?` hoặc `!`.

`extras` được viết riêng cho hội thoại, ghép vế và biến đổi câu. Biến đổi dùng `target` với các cụm ngăn bởi ` / `; có câu nguồn, bản dịch, yêu cầu và giải thích. Khi có nhiều cách xếp hợp lệ, khai báo đầy đủ `acceptedOrders` hoặc giữ các thành phần dễ di chuyển trong cùng một cụm. ID mảnh riêng biệt bảo đảm xử lý được từ lặp; bộ chấm chấp nhận việc đổi chỗ hai mảnh có nội dung giống nhau.

Mỗi bài tập xuất bản có `id`, `lessonId`, `skillId`, `ruleId`, `variantGroupId`, `difficulty`, `explanationVi`. `skillId` hiện trùng `ruleId`. Trong manifest, `choiceCount` bao gồm các dạng chọn đáp án và sửa lỗi; `orderCount` bao gồm xếp và biến đổi; `questionCount` còn bao gồm ghép cặp.

Nguồn 15 bài cũ vẫn ở `source/questions.txt`: dòng `#lesson-id` mở một bài; câu điền dùng `prompt|đáp án|nhiễu/nhiễu|rule|giải thích`; dòng xếp câu bắt đầu `>` và có dạng `>I / am / a student|Tôi là học sinh.|forms|I dùng am.|`. Cột cuối có thể là `front` hoặc `alt=1,0,2,3` để khai báo thứ tự thay thế.

### Chất lượng và kiểm tra trước deploy

Validator kiểm tra schema, ID, tham chiếu quy tắc, kiến thức tiên quyết và chu trình, đáp án, phần sai cần sửa, cặp ghép, hoán vị mảnh, số câu trong manifest và bộ luyện. Tests chấm tất cả đáp án chuẩn, từ chối đáp án sai, kiểm tra chọn đề và thao tác từng dạng bài.

Khi biên tập phải kiểm tra câu tự nhiên, bản dịch, quy tắc, đáp án nhiễu và khả năng có nhiều đáp án hợp lệ. Không đưa hai đáp án đều đúng cạnh nhau, như `who/that` trong nhiều mệnh đề xác định hoặc `to V/V-ing` sau like. Các kiểm tra tự động không thay thế thẩm định của giáo viên; bộ nội dung này chưa được giáo viên độc lập thẩm định.

`npm run build` chạy kiểm tra nội dung, toàn bộ tests, TypeScript và Vite. Cloudflare dùng lệnh này sẽ chặn build lỗi. Workflow `.github/workflows/ci.yml` kiểm tra push vào main và pull request bằng Node.js 24. Thay đổi local chỉ lên website sau khi push vào nhánh production và Cloudflare deploy thành công.


## Lộ trình TOEIC Listening & Reading

Mở `/toeic`. Có **36 cụm học, 1.257 bài tập, 150 file nghe MP3 tĩnh (khoảng 41 phút), 6 hình minh họa**. Nội dung tự biên soạn, audio tổng hợp; không phải đề ETS hoặc nội dung đã được hiệu chuẩn điểm. Cần tiếp tục thẩm định biên tập độc lập trước khi xem là một khóa luyện thi được kiểm chứng.

| Chặng | Số cụm |
| --- | --- |
| Nền tảng → 350 | 8 |
| 350 → 500 | 8 |
| 500 → 650 | 8 |
| 650 → 800 | 6 |
| 800+ | 6 |

Trang chủ hiển thị bốn chặng chính; chặng 650+ có hai nhánh. Các mốc là mục tiêu tổ chức nội dung, không phải kết luận điểm hiện tại. Không khóa bài, không tài khoản, không backend. Từ vựng mỗi cụm kết hợp từ chuyên dùng tự biên soạn với các mục từ hiện có, có ví dụ. Các liên kết ngữ pháp đưa về bài nền tảng thay vì sao chép lý thuyết.

### Màn hình và cách sử dụng

- `/toeic`: chọn chặng hoặc cách luyện.
- `/toeic/stages/:stageId`: mục tiêu và danh sách cụm.
- `/toeic/units/:unitId`: từ vựng, chiến lược, kiến thức nền liên quan, bài luyện và vận dụng.
- `/toeic/parts/:partId`: luyện theo Part 1–7.
- `/toeic/practice`: lọc chặng, Part, kỹ năng, nguồn bài và số câu mong muốn.
- `/toeic/practice?diagnostic=1`: mỗi nhánh lấy một nhóm nghe và một nhóm đọc khác ngữ cảnh, khoảng 30 câu toàn lộ trình. Có thể giới hạn một chặng.
- `/toeic/review`: kết quả gần nhất trong bộ nhớ; tải lại trang sẽ mất.

**Học và hiểu:** nghe lại, thay đáp án trước khi chấm; giải thích và transcript mở sau khi kiểm tra cả nhóm. **Kiểm tra có thời gian:** audio phát một lần mỗi nhóm, giữ đáp án nhưng chưa hiện lời giải; kết thúc hoặc hết giờ mới xem kết quả. Bộ luyện dài hiện hỗ trợ tới 60 câu theo nhóm nguồn và thời gian gợi ý; chưa cung cấp mô phỏng chuẩn 200 câu với lịch phát Listening và hai phần 45/75 phút.

Bộ gợi ý nơi bắt đầu dùng ngưỡng luyện tập nội bộ 70% trên từng kỹ năng nghe/đọc ở mỗi chặng. Không gợi ý nếu chưa đủ tối thiểu ba câu đã trả lời cho mỗi kỹ năng cần xét; không quy đổi tỷ lệ đúng thành điểm TOEIC. Kết quả tách câu chưa trả lời, tổng hợp theo Part/kỹ năng, dẫn chứng và liên kết ôn thêm. Khi luyện lại một kỹ năng từ kết quả chỉ có một chặng, bộ lọc giữ chặng đó.

Part 1 dùng **hình minh họa dạng vector**, không phải ảnh chụp đề thi. Part 2 và Part 1 giữ nguyên thứ tự A/B/C(/D) của audio, không xáo độc lập như bài đọc; chữ của phương án chỉ mở sau khi chấm. Bài kết hợp audio và bảng sức chứa yêu cầu đối chiếu cả hai nguồn. Audio có các giọng tổng hợp Anh–Mỹ và Anh–Anh, không gọi dịch vụ TTS khi người dùng mở website.

### Chọn bài và tính đa dạng

Mỗi nhóm giữ nguyên đoạn đọc/audio cùng các câu hỏi. Ngân sách 5/10/20/30/60 câu được điều chỉnh để không cắt nhóm. Nhóm ít nhất có thể lớn hơn ngân sách nếu toàn bộ ngân hàng chỉ có nhóm dài hơn. Không lấy nhiều nhóm cùng `contextFamilyId` hoặc `patternFamilies` trong một lượt. Lịch sử ưu tiên nhóm mới chỉ ở bộ nhớ tab.

Số bài tập không đồng nghĩa số tình huống độc lập: các mẫu Part 5 được tái sử dụng giữa các cụm như luyện xoắn ốc; Part 6 có 10 mẫu văn bản theo chặng; một tình huống có thể có bản nghe và bản đọc hoặc nhiều tài liệu. Các mẫu gần nhau chia sẻ họ để không xuất hiện cùng một đề. Trường hợp ngân hàng lọc quá hẹp, lượt luyện có thể ít câu hơn yêu cầu.

### Dữ liệu và công cụ biên soạn

```text
content/toeic/
  stages.json
  manifest.json
  groups.json
  units/*.json
  audio-manifest.json
  audio-assets.json
  source/curriculum.json
  source/sentence-patterns.json
  source/text-completion.json
  source/indirect-responses.json
  source/word-bank.json
  source/illustrations.json
public/toeic/audio/*.mp3
public/toeic/images/*.svg
src/toeic/                 Schema, lazy loader, chọn nhóm, màn hình và chấm bài
scripts/generate-toeic.mjs
scripts/generate-toeic-audio.py
scripts/validate-toeic.mjs
```

```sh
npm run toeic:generate
npm run toeic:check
npm run build
```

Nguồn cụm học có `status` (`draft`, `reviewed`, `ready`) và `version`. Thiếu trạng thái thì mặc định bản nháp; chỉ cụm/nhóm `ready` xuất hiện trong app. `ready` là lựa chọn xuất bản của người biên tập, không phải chứng nhận ngôn ngữ do script tạo. Nguồn có văn bản, các lượt hội thoại, câu hỏi, đáp án, trích dẫn và giải thích; file JSON xuất bản được generator ghi đè. Không chỉnh trực tiếp output rồi chạy generate.

Mỗi câu hỏi có kỹ năng và bằng chứng là trích đoạn có thật trong tài liệu hoặc transcript. Part 6 có đủ bốn câu gắn cùng đoạn; Part 3/4 có ba câu mỗi audio. Giải thích của câu điền cần nêu cấu trúc, còn câu đọc/nghe cần chỉ rõ chi tiết hoặc phép suy luận. Khi sửa nguồn phải xem lại đáp án nhiễu và trường hợp có hơn một cách hiểu.

Tạo lại audio là bước biên soạn riêng, không chạy trong CI/build:

```sh
python3 -m pip install edge-tts==7.4.1 imageio-ffmpeg==0.8.2
python3 scripts/generate-toeic-audio.py
```

Công cụ này cần mạng và thư viện Python, ghi MP3 24 kHz mono cùng checksum và kịch bản tương ứng. App và CI chỉ đọc asset tĩnh, không cần Python hoặc kết nối dịch vụ giọng nói. Chỉ tái tạo clip đổi kịch bản/giọng/tốc độ. Sau khi đổi audio phải commit cả file và metadata; không coi checksum là thay thế việc nghe kiểm tra phát âm.

Validator chặn thiếu asset, audio không khớp kịch bản hoặc checksum, thứ tự lựa chọn nghe sai, dẫn chứng không có trong nguồn, ID trùng, liên kết hỏng và manifest cũ. Tests kiểm tra trạng thái xuất bản, nguyên nhóm, chống trùng họ, diagnostic, timer, lỗi media và luồng màn hình. `npm run build` bao gồm toàn bộ các kiểm tra này.

## TOEIC: hai chặng học có hướng dẫn

Hiện mở **Nền tảng → 350** và **350 → 500**: 14 cụm, mỗi cụm 3 bài nhỏ, tổng **42 bài**, kèm 14 bài ôn cụm và 2 bài ôn cuối chặng. Các chặng từ 500 trở lên tạm khóa trong điều hướng, bộ tải nội dung, đường dẫn trực tiếp và bộ chọn đề. Đây là trạng thái sản phẩm, không phải cơ chế bảo mật tài liệu tĩnh.

Mỗi bài có 5 bước: Chuẩn bị → Hiểu nhanh → Thử có hướng dẫn → Tự luyện → Xem lại. Từ/cụm từ được chọn riêng theo ngữ cảnh; mục đã giới thiệu được ghi rõ và thu gọn. Bài có 2 câu hướng dẫn và 5–8 câu tự luyện. Phần chuẩn bị/hướng dẫn có thể bỏ qua; chỉ tính hoàn tất sau khi trả lời và kiểm tra đủ phần tự luyện, không bắt buộc đạt tỷ lệ đúng. Tiến độ và câu trả lời giữ trong bộ nhớ tab, mất khi tải lại trang.

Bài ôn dùng tình huống khác với bài học trong cùng cụm. Bài nghe/đọc giữ nguyên nhóm; giải thích và transcript chỉ mở sau khi trả lời đủ nhóm. Có 15 audio hỏi–đáp ngắn mới dành cho bài nền tảng, ngoài các hội thoại và bài nói đã có. Hình Part 1 là hình minh họa, không phải ảnh đề thi. Luyện ngẫu nhiên theo Part/kỹ năng nằm ở mục “Luyện thêm”; bài có hướng dẫn dùng bộ câu đã biên tập cố định và đảo vị trí đáp án văn bản, không đảo lựa chọn được đọc trong audio.

Nguồn biên tập chính:

- `content/toeic/source/guided-course.json`: lý thuyết, từ vựng, bài tập theo mục tiêu, nguồn tham chiếu và bài ôn.
- `content/toeic/source/guided-listening.json`: 15 câu hỏi–đáp cùng thứ tự lựa chọn, transcript và lời giải.
- `npm run toeic:generate`: tạo lại bài JSON, chỉ mục và danh sách audio. Khi đổi lời thoại, chạy công cụ tạo audio trước khi kiểm tra/build.
- `npm run toeic:check`: kiểm tra schema, số câu, tham chiếu từ vựng, ngữ cảnh không lặp giữa học/ôn, nội dung sinh đồng bộ nguồn và các file audio.

Thêm nội dung vào chặng khóa không tự mở chặng đó. Chỉ đổi `availability` trong `content/toeic/stages.json` sau khi biên tập và kiểm tra nội dung tương ứng. Các mốc điểm là mục tiêu học tập nội bộ, không phải dự đoán điểm thi hay phân loại đã hiệu chuẩn.
