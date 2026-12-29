# SmartKitchen AI · Kế hoạch triển khai và hướng dẫn Codex

**Đích đến** — Một người dùng điện thoại có thể chọn nguyên liệu hoặc chụp ảnh, xác nhận số lượng, nhập số người ăn và ngân sách, rồi chọn món Việt phù hợp. Ứng dụng giải thích còn thiếu gì, cần mua bao nhiêu và cập nhật kho sau khi nấu.

**Điểm xuất phát** — Bản v0.1 trong `index.html` có 10 món, 10 nguyên liệu, xếp theo số loại còn thiếu rồi thời gian nấu. Chưa tính khối lượng và chưa có mô hình AI. Giữ bản này làm mốc so sánh. Kế hoạch 12 tuần dưới đây là dự kiến cho một người, có thể đổi theo hạn nộp.

## 1. Quy ước làm việc với Codex

- **Mọi công việc tạo, sửa và đánh giá frontend web đều dùng GPT-6.3 Astra với mức suy luận cao nhất có sẵn (Extra High nếu có).** Trước khi làm giao diện, kiểm tra model đang chạy. Nếu không xác định được, yêu cầu người dùng kiểm tra bộ chọn model. Nếu đang dùng model khác, tạm dừng riêng phần frontend để người dùng chuyển model. Không tự thay model. Tệp này ghi yêu cầu, không tự đổi cài đặt ứng dụng. Không cần gọi API Astra mỗi khi người dùng mở website.
- Đầu mỗi phiên đọc tình trạng Git và mã hiện có. Làm mốc người dùng yêu cầu. Nếu chưa chỉ rõ mốc, bắt đầu từ mục chưa hoàn thành đầu tiên. Không ghi đè thay đổi đang làm dở.
- GitHub là nguồn mã chính. Làm mỗi mốc trên nhánh feat/*, commit và đẩy lên GitHub, tạo pull request (draft nếu còn dở). Giữ main ổn định, chỉ merge khi người dùng chấp nhận. Không cần đóng gói ZIP mỗi tuần. Nếu mốc trước chưa được merge, tạo nhánh mốc mới từ nhánh đang phát triển để giữ đủ thay đổi. Khi xong, tóm tắt file đã đổi, cách chạy, kết quả thực tế và phần chưa kiểm tra. Chỉ đánh dấu hoàn thành khi đạt tiêu chí. Cập nhật tiến độ ngay trong tệp này.
- Giải thích bằng tiếng Việt để sinh viên có thể tự trình bày thuật toán. Giữ khóa truy cập, chuỗi kết nối thật, ảnh cá nhân và dữ liệu huấn luyện lớn ngoài Git. Chỉ ghi tên biến và giá trị mẫu trong `.env.example`.

## 2. Bắt đầu ngay trên Windows

**Nếu chưa tải repo**, mở PowerShell ở thư mục muốn lưu và chạy lần lượt:

```powershell
git clone https://github.com/caodang-xx/SmartKitchen-AI.git
cd SmartKitchen-AI
git status
Start-Process .\index.html
```

**Nếu đã clone**, mở PowerShell trong thư mục dự án, chạy `git status`. Khi đang ở main và không có thay đổi dở dang, chạy `git pull --ff-only`. Nếu chỉ có bản ZIP, clone sang thư mục khác để dùng Git và giữ lại bản cũ.

1. Mở thư mục SmartKitchen-AI trong ứng dụng desktop dưới dạng dự án cục bộ. Kiểm tra có README.md, AGENTS.md và index.html.
2. Mở cùng thư mục bằng VS Code nếu muốn sửa tay. Đặt trình duyệt bên cạnh cửa sổ code. Bản HTML hiện tại chỉ cần lưu rồi tải lại trang.
3. Chọn Trứng + Cà chua. Dự kiến có 1 món đủ nguyên liệu. Thêm Hành lá sẽ có 3 món. Ghi lại kết quả để đối chiếu sau khi chuyển sang React.
4. Kiểm tra `git --version`, `node --version`, `npm --version`, `py --version`. Chuẩn bị Node.js LTS và Python 3.12 cho bước sau. Docker có thể để đến lúc đóng gói.
5. Trong Codex, chọn model theo mục 1 rồi gửi yêu cầu đầu tiên dưới đây.

> Đọc AGENTS.md và README.md. Làm tuần 1 trên nhánh feat/foundation. Giữ nguyên demo gốc. Chạy bản mới ở localhost, kiểm tra giao diện cùng API và đưa mình đường dẫn để xem. Giải thích từng thay đổi. Commit và đẩy lên nhánh làm việc, tạo pull request để xem lại. Chưa deploy.

## 3. Lộ trình và điều kiện hoàn thành

| Mốc | Việc thực hiện theo thứ tự | Đủ điều kiện chuyển bước khi |
|---|---|---|
| [x] Tuần 1 · Nền tảng | Tạo frontend React + TypeScript + Vite + Tailwind và backend FastAPI. Thêm GET /api/health, proxy /api cho Vite, hướng dẫn khởi động. Ảnh thật chưa thu thập, chuyển sang tuần 2. | Mở được trang đầu, thấy phản hồi API và bản HTML cũ vẫn chạy. |
| [ ] Tuần 2 · Dữ liệu | Chuẩn hóa 20 công thức cho 2 người, thiết kế ERD, tạo PostgreSQL, migration và lệnh nhập dữ liệu mẫu. | Nhập lại không trùng, tìm “thịt heo” ra “thịt lợn”, đổi được khẩu phần. |
| [ ] Tuần 3 · Giao diện | Làm trọn luồng chọn nguyên liệu → danh sách → chi tiết → quay lại. Dùng dữ liệu mẫu trước, đưa bản xem thử lên web khi sẵn sàng. | Chạy được trên điện thoại lẫn máy tính, giữ bộ lọc khi quay lại và đạt ví dụ mục 2. |
| [ ] Tuần 4 · Tủ lạnh | Tạo phiên đăng nhập và kho riêng, thêm/sửa/xóa từng lô, lượng, đơn vị và hạn do người dùng nhập. | Tải lại vẫn còn dữ liệu, tài khoản khác không thấy kho của nhau. |
| [ ] Tuần 5 · Gợi ý | Tính phần thiếu theo khẩu phần, lọc ngân sách, thời gian và nguyên liệu tránh. Xếp hạng, giải thích lý do, tạo danh sách mua. | Mỗi món hiển thị rõ lượng còn thiếu, chi phí ước tính và dữ liệu giá chưa có. |
| [ ] Tuần 6 · Dữ liệu ảnh | Chọn 10 lớp, gán nhãn khung bao, kiểm tra ảnh trùng, nguồn và quyền sử dụng. Chia theo buổi chụp. | Có thống kê từng lớp và 3 tập độc lập. |
| [ ] Tuần 7 · Huấn luyện | Huấn luyện YOLO nhỏ bằng Colab hoặc GPU sẵn có. Ghi cấu hình, lỗi thường gặp, phiên bản dữ liệu và trọng số. | Có kết quả đo trên ảnh chưa dùng khi huấn luyện và ảnh minh họa dự đoán sai. |
| [ ] Tuần 8 · Tích hợp AI | Chụp hoặc tải ảnh, nhận kết quả, sửa nhãn, nhập lượng, xác nhận rồi mới lưu kho. | Từ điện thoại chọn được món sau khi chụp. Nhập tay vẫn hoạt động nếu AI lỗi. |
| [ ] Tuần 9 · Thực đơn | Dùng OR-Tools CP-SAT. Làm 1 ngày rồi 3 ngày, sau đó 7 ngày. Gộp danh sách đi chợ, trừ kho sau khi nấu. | Hai món không dùng trùng lượng tồn, tổng chi phí hợp lệ và báo rõ nếu không có phương án. |
| [ ] Tuần 10 · Cá nhân hóa | Thu phản hồi tự nguyện, so sánh thuật toán cơ sở với xếp hạng mới. Bổ sung yêu thích và lịch sử. | Có bảng so sánh trên cùng tình huống và ghi rõ số người tham gia. |
| [ ] Tuần 11 · Vận hành | Triển khai web, đo RAM và độ trễ, kiểm tra khôi phục dữ liệu và trải nghiệm ngoài mạng nhà. | Người khác dùng được đường dẫn HTTPS khi máy lập trình đã tắt. |
| [ ] Tuần 12 · Bảo vệ | Chốt phiên bản, hoàn thiện báo cáo, slide, hướng dẫn cài, video và bản demo dự phòng. | Từ bản clone mới có thể chạy theo README và diễn thử trọn luồng. |

**Nếu thiếu thời gian** — Giữ 20–50 món chuẩn hóa, 10 lớp ảnh, gợi ý một bữa và danh sách đi chợ. Hoàn thành triển khai và đánh giá trước khi mở rộng lên 200 món, 30 lớp, thực đơn tuần, PWA ngoại tuyến hay chatbot.

## 4. Thiết kế frontend với GPT-6.3 Astra

**Câu lệnh cho tuần 3** sau khi đã chọn đúng model:

> Đọc mục 4 trong AGENTS.md. Thiết kế trang “Hôm nay ăn gì?” bằng React và TypeScript, ưu tiên điện thoại. Dùng dữ liệu món Việt của dự án. Cho mình xem bản chạy thật và kiểm tra ở 360, 768, 1440 px. Giữ các tương tác có ích của bản HTML. Giải thích thay đổi bằng tiếng Việt.

- Trang đầu cho chọn nguyên liệu ngay, có tìm kiếm, nút chụp ảnh khi đã tích hợp và tùy chọn nhập tay. Hiển thị số người, thời gian và số tiền có thể mua thêm.
- Điện thoại dùng thanh điều hướng Bếp nhà / Tủ lạnh / Thực đơn / Đi chợ. Máy tính đặt bộ lọc bên trái, món bên phải. Nền kem, chữ xanh đậm, ảnh đúng món có quyền sử dụng. Không dùng ảnh bịa cho món chưa có ảnh.
- Mỗi món cho biết thời gian, khẩu phần, nguyên liệu thiếu và chi phí. Cho đổi khẩu phần trong chi tiết. Khi bấm “Đã nấu”, hiển thị lượng sắp trừ để xác nhận.
- Có trạng thái chờ, kho trống, không có món phù hợp, giá chưa biết, mất mạng, camera bị từ chối và nhận diện sai. Hỗ trợ bàn phím, nhãn rõ ràng và không chỉ dùng màu để báo trạng thái.
- Mở trang ở 3 độ rộng, thử thêm/bỏ nguyên liệu, quay lại, thay số người và tải lại. So sánh phần mã thay đổi trong Codex trước khi gộp nhánh.

## 5. Cấu trúc kỹ thuật và dữ liệu

| Thư mục dự kiến | Trách nhiệm |
|---|---|
| frontend/ | Trang, thành phần giao diện, gọi API, xử lý ảnh trước khi gửi |
| backend/app/ | API, phân quyền, nghiệp vụ, truy vấn PostgreSQL và migration |
| ai/ | Nhận diện, đánh giá, xếp hạng và tối ưu |
| data/ | Công thức, tên đồng nghĩa, giá mẫu, nguồn và ngày cập nhật |
| docs/ | ERD, sơ đồ luồng, báo cáo thí nghiệm và kịch bản demo |

**Cơ sở dữ liệu** — users, preferences và restrictions lưu hồ sơ. ingredients, aliases và prices lưu tên chuẩn, cách gọi khác, đơn vị và giá theo ngày. inventory lưu từng lô theo người dùng. recipes, recipe_ingredients và recipe_steps lưu khẩu phần gốc, định lượng và cách nấu. Bổ sung cooking_history, ratings, meal_plans, meal_plan_items, shopping_lists và shopping_items theo nhu cầu.

**API theo thứ tự** — GET /api/health → GET /api/recipes → GET, POST, PATCH, DELETE cho kho /api/inventory → POST /api/recommend → POST /api/detect → POST /api/meal-plans → POST /api/cook. Mỗi thao tác kho phải gắn với người đăng nhập. Khi xác nhận đã nấu, trừ kho và ghi lịch sử trong cùng giao dịch, dùng mã yêu cầu để tránh trừ hai lần.

### Cách chạy bản tuần 1

Quy ước backend có `requirements.txt` và `app/main.py` với đối tượng `app`. Mở hai terminal PowerShell từ thư mục gốc. Các lệnh này chưa áp dụng cho bản HTML v0.1.

**Terminal 1 · API**

```powershell
cd backend
py -3.12 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000
```

**Terminal 2 · Web**

```powershell
cd frontend
npm install
npm run dev
```

Mở địa chỉ Local do Vite in ra. Xem API tại http://127.0.0.1:8000/docs. Khi trang mở nhưng không có dữ liệu, kiểm tra http://127.0.0.1:8000/api/health rồi kiểm tra proxy. Dừng từng tiến trình bằng Ctrl+C.

## 6. Thuật toán và cách chứng minh kết quả

1. **Khẩu phần.** Lượng cần = lượng gốc × số người ăn / khẩu phần gốc. Gộp cùng nguyên liệu về g, ml hoặc đơn vị đếm. Không tự đổi bó ra gram khi thiếu hệ số. Lượng thiếu = max(0, lượng cần − tồn dùng được).
2. **Ví dụ đối chiếu.** Món cho 2 người cần 200 g cà chua. Nấu cho 4 người cần 400 g. Kho còn 250 g, cần mua 150 g. Với giá giả lập 20.000 đ/kg, chi phí mua lẻ là 3.000 đ. Nếu bán theo gói thì làm tròn lên theo gói trước khi tính tiền. Thiếu giá thì ghi chưa rõ, không coi là 0 đồng.
3. **Xếp hạng.** Lọc điều kiện bắt buộc trước. Với thành phần chưa rõ, không gắn nhãn an toàn cho người dị ứng. Chuẩn hóa mỗi tiêu chí từ 0 đến 1, điểm cao hơn là tốt hơn. Thử 35% đủ nguyên liệu, 20% tiết kiệm, 15% khẩu vị, 15% tận dụng đồ cần dùng sớm, 10% thời gian, 5% đa dạng. Khi thiếu tiêu chí tùy chọn, chuẩn hóa lại trọng số còn lại. So với bản v0.1 bằng tỷ lệ món được người dùng chấp nhận trong 5 gợi ý đầu. Ghi rõ cách xử lý khi có dưới 5 món.
4. **Ảnh.** Bắt đầu với trứng, cà chua, cà rốt, khoai tây, hành tây, tỏi, dưa chuột, bắp cải, ngô và chanh. Chia 70/20/10 theo nhóm ảnh, chỉ tăng cường tập train. Điều chỉnh ngưỡng trên validation, giữ test cho đánh giá cuối. Báo cáo precision, recall, mAP@50, mAP@50–95 từng lớp và độ trễ trên thiết bị cụ thể. Ảnh chỉ gợi ý tên, người dùng xác nhận khối lượng.
5. **Lập kế hoạch.** Mỗi bữa chọn món từ danh sách hợp lệ. Với từng nguyên liệu, tổng nhu cầu không vượt tồn cộng lượng mua. Giới hạn chi phí và số lần lặp. Ưu tiên giảm tiền mua thêm, sau đó giảm đồ dư. Nếu không có lời giải, nêu điều kiện có thể thay đổi và để người dùng quyết định.

## 7. Đưa lên mạng và duy trì

1. **GitHub.** Xem `git status` và `git diff`, chọn đúng file cần commit, đẩy nhánh rồi tạo pull request. Xem lại bản chạy và gộp vào main khi đạt yêu cầu. Gắn thẻ bản ổn định để có đường quay lại.
2. **Neon.** Tạo PostgreSQL cho bản demo. Đưa DATABASE_URL vào biến môi trường của backend. Tạo migration, chạy trên dữ liệu thử rồi mới áp dụng cho bản dùng chung. Không đưa chuỗi kết nối vào frontend.
3. **Render.** Dùng một Web Service kết nối repo. Chuẩn bị Dockerfile nhiều giai đoạn, build frontend bằng npm ci và npm run build, chép dist vào ảnh chạy FastAPI. Phục vụ /api trước rồi mới đến các file React. Cấu hình Uvicorn lắng nghe 0.0.0.0 và cổng PORT do host cấp. Đặt đường kiểm tra /api/health.
4. **Ảnh và AI.** Xử lý xong thì xóa ảnh tạm theo mặc định. Nếu cần lưu lâu dài, dùng kho đối tượng có phân quyền. Đo RAM và độ trễ mô hình trước khi thuê máy. Nếu vượt tài nguyên, giữ nhập tay và tách dịch vụ nhận diện hoặc thử mô hình nhẹ trên trình duyệt.
5. **Nghiệm thu.** Gửi URL HTTPS cho người thử. Dùng điện thoại qua 4G, kiểm tra đăng nhập, camera, lưu kho, gợi ý, nấu và tải lại. Xác nhận dữ liệu còn sau lần triển khai mới. Đo cả lần mở đầu sau khi dịch vụ nghỉ.
6. **Duy trì.** Mỗi tuần xem lỗi API, dung lượng, hạn mức và chi phí. Sao lưu trước khi đổi schema và định kỳ thử khôi phục sang database riêng. Nếu bản mới lỗi, quay lại bản ứng dụng ổn định tương thích với schema. Kiểm tra giá và giới hạn trước khi bật gói trả phí. Không cần mua tên miền để demo.

## 8. Bàn giao và bảo vệ

- [ ] README có hướng dẫn chạy từ máy mới, biến môi trường mẫu, phiên bản phụ thuộc và cách tải trọng số.
- [ ] Repo có mã nguồn, migration, dữ liệu mẫu, giấy phép dữ liệu, lịch sử thay đổi và bản phát hành.
- [ ] Báo cáo gồm bài toán, nghiên cứu liên quan, thiết kế, phương pháp, thực nghiệm, hạn chế và hướng phát triển. Ghi riêng mục tiêu và số đo thực tế.
- [ ] Demo 7 phút. Chụp ảnh → sửa một nhãn → nhập khẩu phần → giới hạn ngân sách → xem lý do chọn món → tạo danh sách mua → xác nhận đã nấu → xem kho giảm. Chuẩn bị video và ảnh mẫu nếu mất mạng.

**Câu lệnh tiếp tục phiên sau**

> Đọc AGENTS.md, kiểm tra nhánh và thay đổi hiện có. Tóm tắt mốc đã đạt, làm mốc chưa hoàn thành tiếp theo, chỉ rõ cách mình xem kết quả trên máy và cập nhật tiến độ sau khi hoàn tất.

**Tài liệu tham khảo** · [Chọn model OpenAI](https://developers.openai.com/api/docs/guides/model-selection) · [Ứng dụng Windows](https://learn.chatgpt.com/docs/windows/windows-app) · [Render FastAPI](https://render.com/docs/deploy-fastapi) · [Giới hạn Render Free](https://render.com/docs/free) · [Neon](https://neon.com/pricing)

Tuần 2 đang triển khai. Đã build React, có 20 món và khẩu phần. Còn chạy seed hai lần trên PostgreSQL và kiểm tra dữ liệu, tương tác trình duyệt.

Tuần 3 đã build giao diện hướng dẫn từng bước và lọc thời gian. Chưa xác minh tương tác trên trình duyệt.

Quy trình từ tuần 3: lưu trực tiếp trên GitHub. Bản gộp tuần 1–3 nằm trên nhánh feat/foundation; PostgreSQL và tương tác tuần 3 còn cần xác minh. Mốc tiếp theo: tuần 4, tài khoản và tủ lạnh.

Tuần 4 · feat/auth-inventory dựa trên feat/foundation. Đã build frontend, có API tài khoản và CRUD theo lô, SQLite mặc định hoặc PostgreSQL. Còn xác minh đăng nhập, phân tách hai tài khoản và lưu sau tải lại trên cả hai cơ sở dữ liệu.

### Giao diện sau tuần 4 · feat/kitchen-redesign

- Nhánh dựa trên feat/auth-inventory. Đã làm lại trang chọn nguyên liệu, danh sách món Việt, chi tiết, chỉ dẫn nấu, yêu thích và danh sách mua. Có hỗ trợ giảm chuyển động. Ảnh minh họa AI tách biệt với dữ liệu huấn luyện.
- Đã chạy build và build:offline. Kiểm tra XEM-NGAY.html bằng Chromium ở 360, 768 và 1440 px. Trứng + Cà chua cho 1 món đủ loại nguyên liệu, thêm Hành lá cho 3 món. Đã thử tìm “thit heo”, lọc, đổi khẩu phần, mở hướng dẫn, quay lại, tải lại, lưu món và xóa mục đã mua.
- Chưa kiểm tra trên thiết bị thật hoặc triển khai công khai. Còn xác minh phần tài khoản, dữ liệu và phân quyền của tuần 4. Gợi ý và danh sách mua mới so khớp theo loại. Phần định lượng, tiền mua thêm và giới hạn ngân sách thuộc tuần 5.

### Hướng dẫn nấu hoạt hình · feat/cooking-animation

- Kế thừa feat/kitchen-redesign. Trong `frontend/src/cooking/`, 22 kiểu thao tác được sắp thành 131 cảnh cho 56 bước của 20 món. Mỗi bước lặp tại chỗ và có nút điều khiển. Giữ nguyên văn bản, dữ liệu, API và số bước của mỗi món.
- Đã chạy TypeScript, build Vite và build:offline. Chromium 360 px đã đi qua toàn bộ các bước của bản mở nhanh ở chế độ giảm chuyển động. Đã kiểm tra phát, tạm dừng, tự đổi cảnh trong bước, phát lại, quay về công thức và đóng bằng Esc với món trứng xào cà chua.
- Đã chạy Vite với FastAPI, nhận 20 công thức qua API và thử món canh bí đỏ nấu tôm ở 390 × 844, 844 × 390, 768 × 900 và 1440 × 900 px. Chưa thử trên thiết bị thật. Giữ nguyên các đầu việc còn lại của tuần 4 và 5.

### Ghép cảnh tự động · feat/recipe-animations

- Nhánh kế thừa feat/cooking-animation. Công thức mới hoặc đổi hướng dẫn dùng bộ quy tắc tiếng Việt trong compiler.ts. Giữ 20 kịch bản gốc khi khớp nội dung. Cuối danh sách có chỗ dán công thức thử mà không lưu dữ liệu.
- Đã chạy 5 kiểm thử Node, build, build:offline, đi qua 131 cảnh gốc và thử ô nhập ở 360 và 900 px. Kiểm tra món mới cùng món sửa hướng dẫn bằng phản hồi API mô phỏng trên bản build.
- Chưa dùng mô hình học máy. Chưa đánh giá độ chính xác trên tập công thức lớn. Kiểm tra thủ công những câu ghép, tên nguyên liệu lạ và thao tác chưa hỗ trợ trước khi mở rộng bộ món.

### Tuần 5 · feat/portion-planner

- Kế thừa feat/recipe-animations. Đã ghép định lượng theo khẩu phần, cộng lô còn hạn, lọc thời gian, ngân sách và tên nguyên liệu cần tránh, xếp hạng và danh sách đi chợ theo từng món. Giá giả lập. Chọn tên mà chưa nhập lượng được tạm tính là đủ. Cần lấy lại gợi ý sau khi sửa tủ.
- Đã chạy 8 kiểm thử Node, build, build:offline và thử trình duyệt 360, 1280 px. FastAPI + SQLite tạm ở 390 px đã cộng hai lô 100 và 150 g, loại lô hết hạn, cho kết quả thiếu 150 g cà chua khi nấu cho 4 người. Chưa thử PostgreSQL, thiết bị thật, phân tách hai tài khoản hoặc phân bổ tồn giữa nhiều món.

### Tuần 6 · feat/ingredient-dataset

- Thêm ai/dataset.py, công cụ vẽ khung cục bộ, kiểm tra dữ liệu, xuất YOLO và trang rà soát. Ảnh thật và bản xuất giữ ngoài Git. Danh mục mẫu dùng thông tin giấy phép từ Openverse, cần đối chiếu nguồn trước khi phân phối lại.
- 14 ảnh mẫu, 74 khung, 13 nhóm theo người đăng. Train 10 ảnh, val 3, test 1. Chỉ dùng cho kiểm tra quy trình. Đã chạy 4 kiểm thử Python và thử vẽ khung, hoàn tác, tải và khôi phục nhãn trên Chromium.
- Chưa chốt tuần 6. Cần thêm ảnh độc lập cho các lớp còn thiếu ở val/test, rà soát ảnh gần trùng, kiểm tra quyền và cố định bộ đánh giá trước khi huấn luyện tuần 7. Chưa có trọng số hoặc số đo mAP.

### Dữ liệu public-v1 và lần huấn luyện thử · feat/detection-data

- Kế thừa feat/ingredient-dataset. Đã dựng lại hai lần với cùng danh mục 1.787 ảnh, 14.186 khung. Train 1.275, val 365, test 147. Cả ba có đủ 10 lớp. Đã xác minh từng ảnh và nhãn, chạy 10 kiểm thử Python. Xem ai/PUBLIC.md, ai/public-report.json và ai/pilot-results.json.
- Đã chạy YOLO11n trên CPU 3 epoch ở 160 px, val mAP50 12,68% và mAP50–95 6,69%. Đã xuất 6 ví dụ bỏ sót cục bộ. Không dùng test chọn mô hình. Chưa tích hợp vào web.
- Còn mở phần kiểm tra độc lập theo buổi chụp và quyền từng ảnh. Nhiều khung video cùng ngày, thiếu ảnh tỏi và hành tây. Ưu tiên thêm ảnh bếp Việt, rà soát nhãn và chốt dữ liệu trước lần huấn luyện đầy đủ. Không đưa ảnh, nhãn gốc hoặc trọng số lên Git.

### Tuần 7 · feat/colab-yolo26

- Kế thừa feat/detection-data. Ưu tiên chi phí vận hành 0 đồng, huấn luyện trên Colab Free, không bật dịch vụ trả phí. Xem ai/COLAB.md. Chưa triển khai hosting.
- Đã dựng và xác minh public-v2 hai lần, 30 lớp, 2.658 ảnh, 22.468 khung, không đổi public-v1. 14 kiểm thử đạt. Việc mở rộng nhãn chỉ áp dụng cho bộ dữ liệu công khai, chưa mở rộng trình gán nhãn hay tích hợp camera.
- Thử YOLO26s trên CPU với 8 ảnh train và 8 ảnh val, đã khôi phục sau vòng 1, hoàn thành vòng 2. Đã kiểm tra cấu trúc notebook và phần biểu đồ. Chưa xác minh Drive thật, GPU Colab hoặc chất lượng sau 50 vòng. Giữ test cho lần đánh giá cuối. Cần bổ sung ảnh độc lập cho lớp ít mẫu trước khi kết luận.

### Tuần 7 · feat/ingredient-v3

- V2 hoàn thành trên Colab Free T4. Xem ai/v2-validation.json và ai/V3.md. Trọng số ở Drive, không đưa lên Git.
- Dựng v3, xác minh 7.917 ảnh và 110.037 khung. Đã đối chiếu từng mục v2, chỉ thêm ảnh train. 17 kiểm thử đạt, thử chạy tiếp bằng mô hình nhỏ trên CPU qua hai vòng có ngắt. Giữ test riêng, chưa xác nhận chất lượng v3.

### Kiểm thử API kho · feat/inventory-checks

- Nối tiếp feat/ingredient-v3. Ba kiểm thử SQLite đạt với hai tài khoản, đăng nhập lại, thêm/sửa/xóa, sắp xếp hạn, tên đồng nghĩa và dữ liệu sai. Chưa kiểm tra trực tiếp từ giao diện.
- Môi trường cục bộ không cho mở socket PostgreSQL. Kiểm tra kết quả workflow Inventory API trên GitHub trước khi xác nhận PostgreSQL. Ưu tiên tiếp theo là trừ kho theo lượng thực nấu, tránh trừ lặp và dùng lô gần hết hạn trước.

### Trừ kho · feat/cook-inventory

- Nối tiếp feat/inventory-checks. Thêm API xem trước, xác nhận bằng UUID và đọc lịch sử. Kho và lịch sử thay đổi trong một giao dịch. Xem README.md.
- Kiểm tra SQLite trên dữ liệu tạm gồm dùng nhiều lô, hạn dùng, gửi lại, thiếu hàng, tách lịch sử hai tài khoản và yêu cầu đồng thời. Còn xác minh PostgreSQL và nối giao diện xác nhận với API.

### Lập thực đơn · feat/meal-plans

- Nối tiếp feat/cook-inventory. POST /api/meal-plans dùng CP-SAT cho 1, 3, 7 ngày, một món mỗi ngày. Gộp lượng thiếu, xét hạn dùng từng ngày, giữ nguyên kho. Xem README.md.
- 10 kiểm thử đạt trên SQLite và bộ lập lịch. Đối chiếu thêm 100 tình huống 3 ngày với cách liệt kê hết phương án, chi phí đều khớp. Còn xác minh PostgreSQL, đồng bộ giá mẫu và nối giao diện.

### Xác nhận nấu trên PostgreSQL · feat/postgres-plans

- Tái hiện lỗi trừ hai lần khi gửi lại cùng UUID trên PostgreSQL 16.2. Dùng INSERT ... ON CONFLICT DO NOTHING RETURNING để chỉ trừ khi vừa tạo được bản ghi mới.
- 11/11 kiểm thử đạt trên từng hệ SQLite và PostgreSQL 16.2 cục bộ. Thử nạp dữ liệu hai lần vào schema riêng, so sánh công thức với JSON, lập lịch ba ngày, nhập kho theo danh sách mua rồi xác nhận từng món hai lần. Kho hết đúng lượng, lịch sử có ba lần nấu. Chưa chạy trên dịch vụ hosting.

### Kết quả v3 · feat/v3-validation

- Đã đối chiếu summary.json, state.json và 10 dòng results.csv trên Drive. Xem ai/V3.md và ai/v3-validation.json. mAP50 đạt 58,68%, mAP50–95 đạt 44,03%. Có 16 lớp tăng, 12 giảm và 2 giữ nguyên so với v2.
- Đề xuất thử v3 có người xác nhận. Chưa thay trọng số, chưa chấm test. Ưu tiên rà soát đậu cô ve, ớt và thu thêm ảnh bếp Việt.

### Kiểm tra nhãn nhận diện · feat/detection-review

- POST /api/detections/review nhận đầu ra mô phỏng hoặc dự đoán đã xử lý đúng bảng nhãn v3. Không lưu ảnh, không tự trừ hoặc thêm kho. Đã đối chiếu 30 ID với ingredients.EXPANDED.
- 12 kiểm thử đạt trên mỗi hệ SQLite và PostgreSQL cục bộ. Chưa thử ảnh thật, chưa nối giao diện. Mô hình hiện tại giữ nguyên.

### Ảnh và cá nhân hóa · feat/photo-preferences

- API đọc JPEG/PNG và chạy bộ nhận diện tùy chọn trên CPU. Không đặt KITCHEN_WEIGHTS theo mặc định. Món yêu thích theo tài khoản, chỉ ưu tiên khi bật personalize và đồng hạng chi phí.
- 15/15 kiểm thử đạt trên mỗi hệ SQLite và PostgreSQL. Thử giải mã JPEG với mô hình giả lập, thiếu tệp, ảnh lỗi và giới hạn dung lượng. Cần thử best.pt thật, nối frontend, đo tài nguyên, triển khai và đánh giá người dùng trước khi chốt báo cáo.

### Giao diện camera và thực đơn · feat/camera-meal-ui

- Từ feat/photo-preferences. Camera chỉ bật sau thao tác chủ động, có xem trước, tải tệp, sửa tên, nhập lượng và xác nhận nhập nhiều lô trong một giao dịch. Thực đơn có bộ lọc, liên kết hoạt hình, Đi chợ và xác nhận trừ kho. Bản HTML mở nhanh hỗ trợ ảnh tham chiếu, nhập tay và lịch khách.
- Đã build TypeScript, Vite và HTML ngoại tuyến. Đạt 12 kiểm thử frontend, 16 kiểm thử backend trên mỗi hệ SQLite và PostgreSQL. Thử Chromium 360, 768, 1440 px với luồng camera mô phỏng, cùng một lượt tải ảnh minh họa trên giao diện 390 px qua CPU và trọng số v3 đã đối chiếu SHA-256. Có gợi ý sai, không dùng điểm dự đoán làm số lượng.
- Chưa thử camera vật lý hoặc triển khai hosting. Không đưa trọng số vào Git, không chấm test và chưa thay mô hình mặc định. Xem README.md để bật nhận diện trên máy chủ riêng.

### feat/browser-yolo · AI trên thiết bị

- Dùng VITE_BROWSER_AI=1 cho bản khách. Trình duyệt tải ONNX và WASM khi nhấn Nhận diện. Trọng số gốc và bản xuất không commit vào GitHub.
- Chromium thử ảnh minh họa 2-0.webp với YOLO26s v3, gợi ý cà chua và ớt chuông. Đã thử bỏ nhãn sai, nhập 400 g cà chua, lập lịch 3 ngày. Chỉ quan sát GET tài nguyên cục bộ, không gửi ảnh. Chưa thử điện thoại vật lý hay đánh giá lại mAP.

### feat/ai-recovery
- Tự thử suy luận trên luồng chính nếu worker không chạy được. Tách lỗi tải mô hình, WebAssembly và ảnh. Đã thử cả hai đường trong Chromium. Cua chưa thuộc 30 lớp. Cần xem ảnh, quyền sử dụng và nhãn trước khi nhập dữ liệu mới.

### feat/ingredient-v4
- SmartKitchen-v4.ipynb dùng YOLO26s v3, 20 vòng batch 8, 39 lớp. Chỉ dùng GPU miễn phí. Xem ai/V4.md.
- Đã dựng và xác minh 9.906 ảnh, 155.390 khung, 19 kiểm thử đạt. Bổ sung 1.578 ảnh train và 411 ảnh val theo video. Chuối xanh chỉ có 5 ảnh val. Chưa xác nhận huấn luyện, chưa chấm test, chưa thay web.

### feat/ingredient-v5-data
- Đã sàng lọc bằng CPU trên kho v4, 134 ảnh ứng viên cần duyệt, 21 kiểm thử đạt. Xem ai/V5.md và ai/v5-audit.json. Ba nguồn Roboflow mới ở bước khảo sát. Chưa huấn luyện v5, không tác động Colab v4.

### feat/ingredient-v5
- V5A thử cân bằng 39 lớp với 9.351 lượt trên 8.500 ảnh train mỗi vòng. Đã xác minh lịch trên CPU. Chưa xác nhận kết quả GPU. Xem ai/V5.md. Không dùng dữ liệu Roboflow chưa tải.

### feat/expiry-planning
- API thực đơn có tùy chọn prioritize_expiry và danh sách expiring_unused. Ưu tiên chi phí trước hạn dùng, rồi sở thích. Đạt 20 kiểm thử backend SQLite. Chưa kiểm tra PostgreSQL hoặc nối lên giao diện web.

### 27/12/2026 · Kho món Việt

- Nhánh feat/vietnamese-recipes kế thừa feat/expiry-planning. Có 50 món, 27 nguyên liệu chính, 109 bước mới kèm chỉ dẫn hình động. Tìm theo tên vùng miền, xem chi tiêu 7 ngày trong Đi chợ. Ưu tiên hạn dùng cần backend và tài khoản.
- Đã kiểm tra 22 bài Python, 13 bài Node, build với VITE_BROWSER_AI=1. Trên Chrome thử tìm kho qua và mở bước nhồi nhân. Chưa thử camera điện thoại thật hoặc đồng bộ PostgreSQL trong đợt này. Giữ nguyên AI v3.

### 27/12/2026 · Tủ lạnh trên trình duyệt
- feat/local-fridge kế thừa feat/vietnamese-recipes. Bản tĩnh hỗ trợ lưu lô trên thiết bị và lập thực đơn theo hạn. Đã chạy 15 kiểm thử frontend và build bật AI. Chưa kiểm tra thiết bị thật. Không thay backend hoặc trọng số.

### 27/12/2026 · 100 món Việt
- Nhánh feat/100-mon-viet tiếp nối feat/local-fridge. 100 công thức cho 2 người, 33 nguyên liệu chính, 177 bước mới. Đã kiểm tra 22 bài backend, 17 bài frontend và build bật AI trình duyệt. Giữ mô hình v3. Giá giả lập. Chưa thử nấu thực tế hoặc kiểm tra camera trên điện thoại trong đợt này.

### 27/12/2026 · feat/recipe-ai-eval
- V5A đã hoàn tất 8 vòng Colab Free. Xem ai/SCAN.md và ai/evaluation cho kết quả trên hai tập val, đối chứng YOLO11m và thử ngưỡng. 27 kiểm thử AI đạt. Không chạy lại khi đã có kết quả, giữ v3 trên web. Chưa thêm lớp mới hoặc chấm test.

### 27/12/2026 · feat/scan-v51-v6
- Web v5.1 đã phát hành, V3 mặc định và V5A tùy chọn. Đã kiểm tra SHA cả hai ONNX công khai, thử ảnh 3 trứng trên Chrome bản xem trước, đạt 20 bài frontend và 30 bài AI.
- V6 có 207 ảnh mới và 96 ảnh train cần duyệt nhãn bổ sung. Chưa duyệt, chưa train. Xem ai/v6-review-report.json và README.md.
- Sàng lọc ảnh thu nhỏ V6 bằng mắt, 54 ảnh cần xem kỹ, 235 tạm giữ, 14 loại do nghi đã chế biến. Chạy python screen_v6.py trong ai sau prepare_v6.py để tạo inspect.json. Chưa duyệt quyền ảnh hoặc khung.
- V6 pilot 41 lớp. Dựng thành công 8528 ảnh train và 1102 val. Nguồn extra2 xem V3.md. Chỉ 7 ảnh val mới, chưa chạy Colab, chưa thay web.
- Compare-v6.ipynb chỉ đánh giá khi đã có summary.json. Đo chênh lệch điểm phần trăm trên 1095 ảnh val chung. Chưa có kết quả V6 được xác minh.
- feat/expiry-shopping · Web khách ưu tiên lô sắp hết hạn trong lịch khi cùng chi phí và sao chép các mục chưa mua. 21 kiểm thử frontend đạt, VITE_BROWSER_AI=1 npm run build thành công.
- feat/local-cook-backup · Trừ kho khách sau xác nhận, sao lưu và khôi phục tủ, bản ngoại tuyến, đo CPU, kiểm tra sở thích, báo cáo và trình chiếu trong docs. 26 frontend, 22 backend và 32 AI đạt. Chrome đã kiểm tra luồng thiếu kho. Chưa xác nhận điện thoại, video demo mới, khảo sát người thật hoặc kết quả V6.
- feat/kaggle-v6 · SmartKitchen-Kaggle-V6.ipynb dùng Input riêng tư, kiểm SHA V5A, xuất ZIP. Đã kiểm tra cú pháp và 32 bài AI cục bộ, chưa xác nhận GPU Kaggle.

- feat/scan-review · Thử lọc gợi ý theo hai mức trên nhánh riêng. Chạy node --test frontend/tests/scanReview.test.mjs với Node 24. Chưa đổi trọng số hoặc triển khai. Điểm V8.1 trên Colab không đại diện V3/V5A trên trình duyệt.

- feat/produce96 · PR #33 tại d5626c7 đã build VITE_BROWSER_AI=1, 30 kiểm thử Node đạt. Chromium kiểm tra 4 tình huống mô phỏng và ảnh cà chua thật trên V3 và V5A. Bộ validation và kết quả CPU tại ai/PRODUCE96.md. Chưa thử camera vật lý.

- feat/pretrained-produce · So sánh CPU trên 80 ảnh validation tại ai/PRETRAINED.md. V5A 46/80, YOLO11m 55/80 trước lọc khung. 6 kiểm thử đạt. Chưa đổi web.

- feat/dual48 · ai/DUAL48.md thử CPU 48 ảnh. Tăng tên đúng và tên thừa. Giữ web hiện tại.

- feat/deep-scan · ai/DEEP_SCAN.md. Build và 21 kiểm thử Node đạt. Chromium xác nhận trên ảnh thật và khi tệp lỗi. Chưa phát hành.

- feat/release-scan · V5A mặc định. Chia mô hình sâu thành 6 phần. 32 kiểm thử đạt. Chromium kiểm tra luồng ảnh đến nấu ăn. Cập nhật báo cáo và trình chiếu.

- feat/precision-core · ai/PRECISION.md. Đã lọc và kiểm tra tập 5 lớp, 675 ảnh cân bằng và 1.095 val. Đạt 5 kiểm thử. Chưa train, chưa đổi web.

- feat/core20 · ai/CORE20.md. Đo V5A trên 1.095 ảnh val. Core20 và Core13 đã xuất riêng. 8 kiểm thử đạt. Chưa train V10, chưa thay web.

- feat/v10-core20 · Notebook ai/SmartKitchen-v10.ipynb cho Core20 trên Colab Free. Đã kiểm tra cú pháp và ZIP. Chưa xác nhận huấn luyện.
