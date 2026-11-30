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

Hiện có **15 nhóm, 77 bài và 5.112 bài tập**, gồm 15 bài ban đầu và 62 bài mở rộng. Các nhóm mới: danh từ/mạo từ, đại từ/sở hữu, từ chỉ định/số lượng, cấu trúc câu, câu hỏi, modal verbs, tính từ/trạng từ, liên từ, dạng động từ, điều kiện, bị động và mệnh đề quan hệ. Nhóm thì có thêm going to, will, quá khứ tiếp diễn, hiện tại hoàn thành và bài phân biệt.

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

**Số bài tập khác với số ngữ cảnh độc lập.** Mỗi bài mới có khoảng 72–75 bài tập, từ 18 ngữ cảnh trở lên; một ngữ cảnh có thể được luyện bằng điền từ, chọn câu, xếp câu và sửa lỗi. Chúng dùng cùng `variantGroupId`, không xuất hiện chung trong một đề. Không coi 4 dạng của cùng câu là 4 ngữ cảnh mới. Các bài cũ vẫn có 40 câu/bài. Dạng hội thoại, ghép vế và biến đổi câu được thêm có chọn lọc ở các bài phù hợp, không có ở mọi bài.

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

Dấu ngoặc vuông đánh dấu đáp án; hai trường cuối là đáp án nhiễu. Generator tạo bốn dạng cùng ngữ cảnh: điền từ, chọn câu đúng, xếp cụm và tìm/sửa lỗi. Hai item đầu của quy tắc làm ví dụ song ngữ. Chỉ sử dụng dấu ngoặc vuông cho đúng một đáp án; dấu `|` là phân cách, không dùng trong nội dung câu. Câu tiếng Anh kết thúc bằng `.`, `?` hoặc `!`.

`extras` được viết riêng cho hội thoại, ghép vế và biến đổi câu. Biến đổi dùng `target` với các cụm ngăn bởi ` / `; có câu nguồn, bản dịch, yêu cầu và giải thích. Khi có nhiều cách xếp hợp lệ, khai báo đầy đủ `acceptedOrders` hoặc giữ các thành phần dễ di chuyển trong cùng một cụm. ID mảnh riêng biệt bảo đảm xử lý được từ lặp; bộ chấm chấp nhận việc đổi chỗ hai mảnh có nội dung giống nhau.

Mỗi bài tập xuất bản có `id`, `lessonId`, `skillId`, `ruleId`, `variantGroupId`, `difficulty`, `explanationVi`. `skillId` hiện trùng `ruleId`. Trong manifest, `choiceCount` bao gồm các dạng chọn đáp án và sửa lỗi; `orderCount` bao gồm xếp và biến đổi; `questionCount` còn bao gồm ghép cặp.

Nguồn 15 bài cũ vẫn ở `source/questions.txt`: dòng `#lesson-id` mở một bài; câu điền dùng `prompt|đáp án|nhiễu/nhiễu|rule|giải thích`; dòng xếp câu bắt đầu `>` và có dạng `>I / am / a student|Tôi là học sinh.|forms|I dùng am.|`. Cột cuối có thể là `front` hoặc `alt=1,0,2,3` để khai báo thứ tự thay thế.

### Chất lượng và kiểm tra trước deploy

Validator kiểm tra schema, ID, tham chiếu quy tắc, kiến thức tiên quyết và chu trình, đáp án, phần sai cần sửa, cặp ghép, hoán vị mảnh, số câu trong manifest và bộ luyện. Tests chấm tất cả đáp án chuẩn, từ chối đáp án sai, kiểm tra chọn đề và thao tác từng dạng bài.

Khi biên tập phải kiểm tra câu tự nhiên, bản dịch, quy tắc, đáp án nhiễu và khả năng có nhiều đáp án hợp lệ. Không đưa hai đáp án đều đúng cạnh nhau, như `who/that` trong nhiều mệnh đề xác định hoặc `to V/V-ing` sau like. Các kiểm tra tự động không thay thế thẩm định của giáo viên; bộ nội dung này chưa được giáo viên độc lập thẩm định.

`npm run build` chạy kiểm tra nội dung, toàn bộ tests, TypeScript và Vite. Cloudflare dùng lệnh này sẽ chặn build lỗi. Workflow `.github/workflows/ci.yml` kiểm tra push vào main và pull request bằng Node.js 24. Thay đổi local chỉ lên website sau khi push vào nhánh production và Cloudflare deploy thành công.
