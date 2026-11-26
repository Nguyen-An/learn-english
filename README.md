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
