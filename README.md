# SmartKitchen · Hôm nay ăn gì?

[Huấn luyện tiếp trên 7.917 ảnh · YOLO26s v3](ai/V3.md) · [Kết quả v2](ai/v2-validation.json)

Chọn nguyên liệu đang có để tìm món Việt phù hợp, xem còn thiếu gì và đưa nguyên liệu cần mua vào danh sách đi chợ. Nhánh `feat/camera-meal-ui` tích hợp camera, thực đơn và tủ lạnh.

## Thử camera và lập thực đơn

- **Xem ngay** bằng cách tải [XEM-NGAY.html](XEM-NGAY.html) rồi mở trong trình duyệt. Bạn có thể chọn ảnh làm mẫu để nhập tay, thử xếp 1, 3 hoặc 7 ngày, xem công thức động và gộp danh sách đi chợ. Camera trực tiếp cần trình duyệt cho phép. Bản ngoại tuyến không gửi ảnh, không chạy YOLO.
- **Dùng AI** bằng bản web và FastAPI theo [hướng dẫn Windows](#phát-triển-trên-windows). Mở Tủ lạnh để tạo tài khoản. Chọn Quét nguyên liệu, mở camera hoặc tải JPG, PNG, WebP tối đa 24 MB. Ảnh được vẽ lại thành JPEG cạnh dài tối đa 1.600 px. Chỉ nút Nhận diện mới gửi ảnh tới API. Trên điện thoại dùng HTTPS hoặc chọn tệp có sẵn.
- **Kiểm tra trước khi lưu.** Điểm phần trăm là độ tin cậy cao nhất cho tên này trong ảnh. Gợi ý dưới 50% có lời nhắc kiểm tra, đây là quy ước hiển thị. Sửa tên, bỏ dòng sai, thêm nguyên liệu bị sót rồi nhập lượng và đơn vị. Camera không suy ra cân nặng. Khi AI không khả dụng vẫn có thể nhập tay.
- **Mở Thực đơn.** Chọn số ngày, số người, tiền mua thêm cho cả lịch, thời gian nấu mỗi món, số lần lặp và nguyên liệu muốn tránh. Bản khách ghép từng ngày từ lượng nhập rõ ràng, chưa đảm bảo tối ưu toàn lịch. Tài khoản dùng CP-SAT với các lô đã lưu trên máy chủ. Mỗi ngày có một món. Món đã lưu được ưu tiên khi đồng chi phí nếu bật tùy chọn.
- **Đi chợ và nấu.** Nút Thêm vào Đi chợ thay nhóm nguyên liệu của lịch trước, giữ mục thêm riêng. Thực đơn và danh sách của tài khoản được giữ khi tải lại cùng thẻ, xóa khi đăng xuất. Mở một món để xem từng bước. Chỉ nút Xác nhận trừ kho sau bước Kiểm tra kho mới thay đổi tủ lạnh. Khi sửa kho hoặc đổi ngày, lập lại lịch để cập nhật số lượng.

## Tuần 7 · Nhận diện 30 loại nguyên liệu với YOLO26

[**Mở notebook bằng Google Colab**](https://colab.research.google.com/github/caodang-xx/SmartKitchen-AI/blob/feat/ingredient-v3/ai/SmartKitchen-YOLO26.ipynb) · [Hướng dẫn và giới hạn](ai/COLAB.md) · [Số ảnh theo lớp](ai/expanded-report.json)

Bộ public-v2 gồm 2.658 ảnh với 22.468 khung. Đã kiểm tra quy trình khôi phục trên tập nhỏ. Đã hoàn thành 50 vòng trên GPU T4, mAP50 xác thực đạt 51,16%. Xem [so sánh 30 lớp v2 và v3](ai/V3.md).

## Tuần 6 · Chuẩn bị dữ liệu nhận diện

[Hướng dẫn gán nhãn và xuất bộ YOLO](ai/README.md) · [Thống kê bộ mẫu](ai/sample-report.json)

Bộ public-v1 có 1.787 ảnh và 14.186 khung cho 10 lớp. [Dựng dữ liệu và chạy YOLO](ai/PUBLIC.md) · [Thống kê từng lớp](ai/public-report.json). Đã thử huấn luyện trên CPU. Chưa tích hợp nhận diện vào web. Bộ 14 ảnh mẫu vẫn chạy riêng.

## Xem thử trong một phút

Mở `XEM-NGAY.html` bằng Chrome hoặc Edge. Nếu đang xem trên GitHub, chọn **Download raw file** rồi mở tệp vừa tải. Toàn bộ ảnh, phông chữ và 20 công thức có sẵn trong tệp. Bản cũ ở `index.html` được giữ để so sánh.

1. Chọn **Trứng** và **Cà chua** rồi bấm **Tìm món**. Món trứng xào cà chua có đủ các loại nguyên liệu. Thêm hành lá để có thêm trứng chiên hành và canh trứng cà chua.
2. Lọc theo loại món, thời gian hoặc chọn **Chỉ món đủ nguyên liệu**. Ô tìm kiếm nhận cả tên không dấu và tên thường gọi như “thịt heo”.
3. Mở công thức, đổi khẩu phần từ 2 thành 4 người và chọn **Bắt đầu nấu** để xem từng bước. Dùng Esc để quay lại mà vẫn giữ bộ lọc.
4. Bấm trái tim để lưu món. Mở một món còn thiếu nguyên liệu rồi thêm vào danh sách **Đi chợ**. Đánh dấu và xóa các mục đã mua. Lựa chọn nguyên liệu, món yêu thích và danh sách mua được lưu ở trình duyệt khi bộ nhớ cục bộ khả dụng.

## Gợi ý theo lượng đang có và ngân sách

1. Chọn **Trứng** và **Cà chua**, bấm **Tìm món**. Mở **Điều chỉnh lượng đang có** và nhập 6 quả trứng, 250 g cà chua. Trên bản có tài khoản, có thể lấy lượng từ **Tủ lạnh → Gợi ý**. Sau khi sửa kho hoặc qua ngày mới hãy lấy lại dữ liệu.
2. Chọn **Trứng xào cà chua** và đổi thành 4 người. Công thức cần 6 quả trứng và 400 g cà chua. Còn thiếu 150 g cà chua, tương đương 3.000 đồng theo giá giả lập 20.000 đồng/kg. Thử thêm vào **Đi chợ**.
3. Đóng công thức và vào **Bộ lọc**. Nhập 2999 để loại món trên, 3000 để giữ lại. Có thể lọc thời gian và loại trừ nhiều nguyên liệu theo tên được liệt kê. Bộ lọc không kiểm tra dị ứng hoặc thành phần ẩn.

Mỗi món được tính riêng. Xếp theo số nguyên liệu thiếu, tiền mua thêm rồi thời gian nấu khi có lựa chọn hoặc ngân sách. Lượng thiếu bằng phần nhu cầu vượt quá lượng còn sử dụng được. Trứng làm tròn lên. Tên đã chọn nhưng chưa nhập lượng được tạm tính là đủ. Định lượng chỉ áp dụng trong lần tìm hiện tại, tải lại sẽ giữ tên nhưng xóa lượng. Không quy đổi bó, củ, hộp sang gam. Khi có giới hạn chi, loại món không thể tính tổng do thiếu giá hoặc sai đơn vị.

Giá ở `frontend/src/planner.ts` là số giả lập để kiểm thử, không phải giá thị trường. Chưa tính gia vị, quy cách đóng gói hay chia tồn kho giữa nhiều món. Danh sách mua lưu lượng tại lúc bấm thêm và thay các dòng cùng món khi thêm lại. Không tự trừ kho. Chạy `node --experimental-strip-types --test tests/*.test.mjs` trong frontend để kiểm tra các quy tắc.

Ảnh minh họa món Việt trong `frontend/public/food` được tạo bằng AI, chỉ dùng cho giao diện. Dùng ảnh nguyên liệu tươi để nhận diện. Ảnh món đã nấu có thể cho gợi ý sai.

## Nấu theo hoạt hình

Mở **Trứng xào cà chua → Bắt đầu nấu**. Bước đầu minh họa cách thái cà chua rồi đánh trứng. Bước hai là xào cà chua. Bước cuối lần lượt rót trứng, đảo chín và nêm. Với món **Canh bí đỏ nấu tôm**, thử xoay ngang điện thoại để xem hình bên trái và hướng dẫn bên phải.

- Các cảnh trong một bước tự lặp. Bạn quyết định khi nào sang bước mới. Vạch màu cam cho biết tiến độ cảnh minh họa, không phải đồng hồ canh thời gian nấu.
- Dùng các nút dưới hình để tạm dừng, phát tiếp, xem lại từ đầu bước hoặc chuyển cảnh. Khi thiết bị bật giảm chuyển động, hình bắt đầu ở trạng thái tĩnh.
- Mục **Quay lại** trở về bước trước. Từ bước đầu chọn **Công thức** để xem lại định lượng. Nút **Hoàn thành** chỉ kết thúc hướng dẫn và chưa trừ nguyên liệu trong tủ.

### Tạo hoạt hình từ công thức

Cuộn xuống cuối danh sách món và bấm **Tạo hoạt hình từ công thức**. Dùng ví dụ bò xào hành tây (6 bước, 9 cảnh) hoặc dán tối đa 5.000 ký tự tiếng Việt. Mỗi bước nên bắt đầu bằng động từ, nêu rõ nguyên liệu, cách nhau bằng dấu chấm, chấm phẩy hoặc xuống dòng. Kiểm tra các cảnh dự kiến rồi bấm **Xem hoạt hình**. Bản thử không ghi vào kho công thức.

Món mới từ API hoặc dữ liệu đóng gói dùng cùng bộ phân tích khi chọn **Bắt đầu nấu**. Trong `frontend/src/cooking/`, `compiler.ts` chuẩn hóa tiếng Việt, nhận diện cụm từ dài trước, ghép thao tác với nguyên liệu và theo dõi những gì đã có trong chảo hoặc nồi. `storyboard.ts` chỉ ưu tiên kịch bản đã biên soạn khi tên và lời hướng dẫn của món cũ khớp. Giữ nguyên lời hướng dẫn gốc trên màn hình.

Bản này sử dụng quy tắc, chạy cục bộ. Các cụm chưa hiểu có thể bị bỏ qua hoặc ghép sai. Bước thiếu cảnh vẫn hiện chữ. Ví dụ nướng và hấp chưa có chuyển động riêng. Nếu thêm nguyên liệu mới, cần bổ sung tên trong compiler, kiểu Food và hình SVG trong Food.tsx. Hãy rà soát lại hoạt hình trước khi phát hành món mới.

Từ thư mục frontend, dùng Node.js 22.12+ hoặc 24 để kiểm tra bộ phân tích.

```powershell
node --experimental-strip-types --test tests/compiler.test.mjs
```

Các hình được vẽ bằng SVG và chuyển động bằng CSS. Mã và hình có sẵn trong bản mở nhanh, không cần tải video hay gọi dịch vụ AI khi nấu.

## Tủ lạnh và tài khoản

Bản mở nhanh chỉ cho chọn loại nguyên liệu trong tủ trên máy. Muốn quản lý từng lô theo tài khoản, hãy chạy bản web cùng API như bên dưới.

Để dùng tài khoản và tủ lạnh, chạy cả hai terminal trong phần Phát triển trên Windows. Nếu đã cài tuần trước, cài lại requirements.txt và khởi động lại API. Mở địa chỉ Vite → Tủ lạnh → Tạo tài khoản mới. Thêm lô nguyên liệu, số lượng, đơn vị và hạn trên nhãn. Nút gợi ý chuyển tên nguyên liệu có trong bộ công thức sang bộ lọc. Danh sách đã lưu và lựa chọn trên trang chủ vẫn thuộc trình duyệt.

Nếu không cấu hình DATABASE_URL, tài khoản và kho nằm trong backend/kitchen.db (SQLite). Khi cấu hình PostgreSQL, chạy seed.py, sau đó khởi động API để tạo bảng kitchen_users, kitchen_sessions và inventory. Dữ liệu SQLite không tự chuyển sang PostgreSQL. Phiên đăng nhập có hạn 7 ngày. Khi triển khai HTTPS đặt COOKIE_SECURE=1. Bản phát triển chưa có xác minh email hay giới hạn tần suất đăng nhập.

## PostgreSQL tùy chọn

Sau khi cài thư viện backend như bên dưới, trong terminal backend đặt biến môi trường DATABASE_URL trỏ tới database PostgreSQL riêng cho bản demo. Không đưa thông tin kết nối lên Git. Chạy `.\.venv\Scripts\python.exe seed.py` trước khi bật uvicorn trong cùng terminal. Lệnh tạo bảng nếu chưa có và đồng bộ lại công thức mẫu trùng tên trong một giao dịch. Khi không đặt biến, API đọc JSON. GET /api/recipes cung cấp công thức. Giao diện chuyển sang dữ liệu đóng gói khi không truy cập được API.

```mermaid
erDiagram
  ingredients ||--o{ aliases : has
  ingredients ||--o{ recipe_items : appears_in
  recipes ||--|{ recipe_items : contains
```

## Phát triển trên Windows


Mở thư mục chứa tệp này trong Codex. Dùng Node.js 22.12+ hoặc 24 và Python 3.12. Mở hai PowerShell tại thư mục này.

### 1. API

```powershell
cd backend
py -3.12 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000
```

**Tùy chọn nhận diện AI bằng CPU.** Dừng uvicorn nếu đang chạy. Tải bản `best.pt` ngoài cùng từ thư mục riêng `MyDrive/SmartKitchen/v3-yolo26s-e10-b8` về Downloads. Từ PowerShell của backend chạy các lệnh sau. Nếu lưu tệp ở vị trí khác, sửa biến KITCHEN_WEIGHTS tương ứng.

```powershell
.\.venv\Scripts\python.exe -m pip install torch==2.10.0 torchvision==0.25.0 --index-url https://download.pytorch.org/whl/cpu
.\.venv\Scripts\python.exe -m pip install -r requirements-photo.txt
$env:KITCHEN_WEIGHTS = "$HOME\Downloads\best.pt"
.\.venv\Scripts\python.exe -m uvicorn app.main:app --port 8000 --workers 1
```

Không cần GPU. Ảnh đầu tiên phải chờ nạp mô hình. Nếu thiếu tệp hoặc mã SHA-256 không khớp, API từ chối nhận diện, các chức năng khác vẫn hoạt động.

### 2. Giao diện

```powershell
cd frontend
npm ci
npm run dev
```

Mở URL do Vite hiển thị (thường http://localhost:5173). Kiểm tra /api/health qua cùng cổng. Dữ liệu 100 món nằm trong frontend/src/dishes.json. Xem thuật toán lọc trong frontend/src/main.tsx. Chạy npm run build từ frontend để kiểm tra TypeScript và đóng gói.

Để cập nhật tệp mở nhanh sau khi chỉnh sửa, chạy từ `frontend` theo thứ tự sau.

```powershell
npm run build
npm run build:offline
```

## Làm việc qua GitHub

Nếu chưa clone:

```powershell
git clone -b feat/camera-meal-ui https://github.com/caodang-xx/SmartKitchen-AI.git
cd SmartKitchen-AI
```

Nếu đã clone, chạy tại thư mục repo sau khi lưu thay đổi đang làm:

```powershell
git fetch origin
git switch feat/camera-meal-ui
git pull --ff-only
```

Mở thư mục repo trong Codex Desktop. Các bước tiếp theo làm trên nhánh riêng, commit, push và tạo pull request để xem lại trước khi merge vào main.

### Kiểm tra tài khoản và tủ lạnh

Dùng Python 3.12 từ thư mục backend trong môi trường ảo. Chạy `python -m pip install -r requirements-test.txt` rồi `python -m unittest -v test_inventory`. Mặc định bộ kiểm thử dùng tệp SQLite tạm. Để thử PostgreSQL, đặt TEST_DATABASE_URL trỏ tới cơ sở dữ liệu kiểm thử có quyền tạo schema. Mỗi ca tạo một schema riêng và dọn sau khi chạy. Không cần cấu hình DATABASE_URL cho bộ kiểm thử.

### Xác nhận đã nấu qua API

Sau khi đăng nhập, gửi JSON với header `X-Kitchen: 1` tới `POST /api/cook/preview`. Ví dụ người dùng muốn trừ 2 quả trứng.

```json
{"dish":"Trứng chiên","items":[{"name":"Trứng","amount":2,"unit":"quả"}]}
```

Xem trước trả về các lô dự kiến dùng (`used`) và lượng thiếu (`missing`). Ưu tiên hạn gần nhất, bỏ qua lô đã quá hạn theo ngày Việt Nam, dùng lô không ghi hạn sau cùng. Không tự quy đổi đơn vị. Nếu mua thêm ngoài kho, chỉ gửi lượng thực sự lấy từ kho.

Sau khi người dùng đồng ý, thêm trường `request_id` là UUID mới cho lần nấu đó, gửi `POST /api/cook`. Nếu mất mạng, gửi lại đúng mã và nội dung. Máy chủ kiểm tra lại lượng hiện có trong giao dịch. Nếu thiếu, trả 409 cùng `detail.missing` và giữ nguyên toàn bộ kho. Nếu cùng mã nhưng khác nội dung, trả 409. Dùng `GET /api/cook/history` để xem tối đa 50 lần gần đây của tài khoản.

### Lập thực đơn nhiều ngày qua API

Sau khi đăng nhập, gửi POST `/api/meal-plans` cùng cookie phiên, `X-Kitchen: 1` và JSON sau.

```json
{"days":3,"people":2,"prioritize_expiry":true,"budget":100000,"max_minutes":30,"max_repeats":1,"avoid":["thịt heo"]}
```

Mỗi ngày một món, bắt đầu hôm nay theo giờ Việt Nam. Chọn 1, 3 hoặc 7 ngày, 1–20 người. `max_repeats` tính cả lần đầu, mặc định mỗi món xuất hiện tối đa một lần. Bộ lọc loại nguyên liệu theo tên chuẩn trong công thức, chưa kiểm tra thành phần phụ hay dị ứng.

CP-SAT chọn một món mỗi ngày. Ví dụ, nếu ngày mai và ngày kia cần tổng cộng 6 quả trứng thì trứng hết hạn hôm nay không thể bù vào 6 quả đó. Với mỗi nguyên liệu, tính phần thiếu từ từng ngày đến cuối lịch, lấy mức thiếu lớn nhất và tối thiểu bằng 0. Giả định mua một lần và hàng mua thêm dùng được đến hết lịch. Ưu tiên ít loại thiếu giá nhất rồi giảm tiền mua thêm. Khi đặt ngân sách cả kỳ, chỉ nhận phương án tính được đủ giá. Giá mẫu theo đồng mỗi gam hoặc mỗi quả trứng, chưa tính gia vị. Làm tròn lên mỗi món.

- `meals` ghi lượng cần, các lô dự định dùng theo hạn gần nhất và lượng cần mua. `shopping` gộp phần thiếu. `estimated_vnd` là null nếu cần mua hàng chưa có giá.
- `prioritize_expiry` mặc định tắt. Khi bật và chi phí cùng số loại thiếu giá bằng nhau, ưu tiên dùng hết nhiều loại nguyên liệu sắp hết hạn nhất trong kỳ, sau đó mới xét món yêu thích. Mỗi loại chỉ được tính một lần nếu dùng hết các lô đến hạn đúng ngày hoặc sớm hơn.
- `expiring_unused` luôn liệt kê những lô dự kiến còn dư khi đến hạn trong kỳ, xếp theo hạn gần nhất. Ví dụ, có 3 quả trứng hết hạn hôm nay và món hôm nay cần 2 quả thì `remaining` bằng 1. Lô đã bỏ qua không xuất hiện ở đây.
- `ignored_lot_ids` gồm lô đã hết hạn trước hôm nay hoặc khác đơn vị. Lô có hạn hôm nay vẫn dùng được hôm nay.
- `optimal=false` nghĩa là có phương án hợp lệ nhưng chưa chứng minh rẻ nhất. HTTP 409 khi không thể đáp ứng, 503 khi hết thời gian mà chưa tìm được lịch.
- Xem lịch không giữ chỗ hay trừ kho. Khi kho thay đổi, tạo lại lịch. Xác nhận nấu qua API riêng.

Chạy từ thư mục backend bằng Python 3.12 với `python -m pip install -r requirements-test.txt` rồi `python -m unittest -v test_inventory`. Khởi động bằng `python -m uvicorn app.main:app`. Giao diện gọi API này khi người dùng đã đăng nhập.

### Kiểm tra kết quả nhận diện trước khi thêm vào kho

POST `/api/detections/review` dùng cookie đăng nhập và header `X-Kitchen: 1`. Ví dụ đầu vào mô phỏng theo thứ tự lớp v3, đánh số từ 0.

```json
{"model_sha256":"7cf7784af76d173b7f29712723aba1da505dde089cb8e594d5dd0f82ca126854","detections":[{"class_id":0,"confidence":0.91}]}
```

API nhận tối đa 300 khung sau xử lý, không nhận ảnh. Mã trọng số do bên gửi khai báo để chọn bảng nhãn, không xác thực nguồn dự đoán. Mã chưa hỗ trợ trả 409. Khi triển khai cần kèm ai/v3-validation.json và ai/v3-report.json ở gốc repo.

Mỗi loại chỉ có một gợi ý. top_confidence là điểm cao nhất trong ảnh, validation_ap50_percent là điểm của cả lớp trên tập xác thực. Không quy số khung thành số lượng. Người dùng bỏ nhãn sai, chỉnh tên, điền lượng và đơn vị rồi xác nhận một lần qua POST `/api/inventory/import`. Gửi `request_id` dạng UUID và `items` gồm 1–60 lô. Gửi lại đúng mã và nội dung không nhập trùng.

### Ảnh và món yêu thích

Các API sau dùng cookie đăng nhập và X-Kitchen: 1.

- GET /api/favorites trả về tên món của tài khoản. PUT /api/favorites với `{"dish":"Trứng xào cà chua","favorite":true}` để lưu, đổi thành false để bỏ.
- POST /api/meal-plans nhận thêm `"personalize":true`. Khi số loại thiếu giá và tiền mua thêm bằng nhau, ưu tiên nhiều bữa có món yêu thích hơn. Mặc định tắt.
- POST /api/detections/photo nhận trực tiếp byte JPEG hoặc PNG với Content-Type tương ứng, tối đa 6 MiB và 16 triệu điểm ảnh. Không gửi multipart. Trả về cùng cấu trúc với /api/detections/review. Chưa có trọng số hoặc máy đang bận sẽ trả 503. Cho phép nhập tay khi lỗi.

Để thử riêng bằng CPU, từ backend cài `python -m pip install -r requirements-photo.txt`, đặt KITCHEN_WEIGHTS trỏ tới best.pt xuất cuối của v3 trên máy chủ rồi chạy `python -m uvicorn app.main:app --workers 1`. Chỉ dùng trọng số tin cậy khớp mã trong ai/v3-validation.json. Không đưa tệp này lên Git. Không tự tải trọng số khi khởi động. Cần đo RAM thực tế trước khi chọn nơi chạy. Đã thử v3 trên CPU với ảnh minh họa của dự án, không chấm tập test.

## AI trực tiếp trong trình duyệt

[Bản web SmartKitchen AI Kaodang](https://smartkitchen-ai-kaodang.kao-dang-7986.chatgpt.site) dùng chế độ khách, không cần tài khoản hay dịch vụ AI tính phí. Chọn Quét nguyên liệu, tải ảnh hoặc chụp rồi nhấn Nhận diện. Ảnh được xử lý trong Web Worker trên máy. Lần đầu tải khoảng 30 MB, nên dùng Wi-Fi. Thiết bị cần hỗ trợ WebAssembly SIMD và OffscreenCanvas. Nếu chạy lỗi, nhập tay. Không có cơ chế gửi ảnh dự phòng.

V5.1 cho chọn V3 mặc định (30 loại) hoặc V5A (39 loại). Mỗi lượt chỉ tải mô hình đã chọn. Số trên khung ứng với dòng nguyên liệu. Kiểm tra lại số vật nhìn thấy, nhất là khi bị che. Chỉ trứng được điền sẵn số quả, người dùng chỉnh trước khi tìm món trong kho 100 công thức.

Trên 684 ảnh val gốc public-v2, so 17 loại chung với công thức tại ngưỡng 0,25, F1 micro nhận diện sự có mặt tăng từ 64,82% lên 68,63%. Xem ai/evaluation/browser51.json. Dùng ONNX Runtime CPU với Pillow trước lọc khung, chưa đo mAP hoặc độ chính xác đếm. Có 544 ảnh cùng nhóm tủ lạnh nên cần kiểm tra thêm ở bếp Việt.

### Chuẩn bị dữ liệu V6

Trong ai chạy python build_v4.py rồi python prepare_v6.py với 4 ZIP nguồn trong work/downloads. Script yêu cầu đường dẫn work/v6-review chưa tồn tại để tránh ghi đè. Đối chiếu report.json với ai/v6-review-report.json. Xem manifest.json cho ảnh mới và patches.json cho nhãn bổ sung của ảnh train cũ. Tệp patches chứa cả nhãn cũ, không nối thêm lần nữa. Chưa dùng để train. Cần duyệt từng ảnh, phân biệt thịt sống với món chín, kiểm tra thiếu nhãn và quyền sử dụng, đặc biệt 2.zip theo V3.md. Không phát hành ảnh nguồn.

### Dựng bản tĩnh từ thư mục gốc với Bash

Cần Python 3.12, PyTorch CPU, thư viện backend/requirements-photo.txt và onnx==1.19.1. Đặt KITCHEN_WEIGHTS trỏ đến best.pt v3 đã xác minh trong thư mục riêng có quyền ghi. Ultralytics ghi bản xuất tạm cạnh tệp gốc.

```bash
python ai/browser_export.py /tmp/ingredient-v3.onnx
python ai/browser_export.py /tmp/ingredient-v5a.onnx ai/work/v5a.pt
npm install --prefix /tmp/ort onnxruntime-web@1.22.0
cd frontend
npm ci
bash browser-build.sh /tmp/ingredient-v3.onnx /tmp/ort/node_modules/onnxruntime-web /tmp/ingredient-v5a.onnx
```

Phục vụ dist qua HTTPS tại gốc tên miền, kèm giấy phép ONNX Runtime, Ultralytics và phông chữ. Mô hình ONNX có thể tải xuống từ website, không đưa best.pt hay dữ liệu riêng vào dist. Bản npm run build mặc định vẫn dùng FastAPI. Bản HTML mở nhanh dùng nhập tay.

### Kho 100 món Việt

Trong frontend chạy `npm ci` rồi `npm run dev`. Tìm thử “kho qua” hoặc “dau que”. Mục Đi chợ lưu số tiền thực trả trong trình duyệt khách hoặc phiên đăng nhập. Giá nguyên liệu là giả lập. Bản tĩnh dùng thực đơn khách. Chức năng ưu tiên hạn dùng cần API, tài khoản và dữ liệu kho. Khi dùng PostgreSQL, chạy lại backend/seed.py với DATABASE_URL của môi trường phát triển. XEM-NGAY.html trong Git là bản cũ. Để tạo lại, chạy `npm run build` rồi `npm run build:offline`.

Mỗi mã trong frontend/src/cooking/actions.json mô tả một bước. Ví dụ `stuff01` dùng thao tác nhồi và hai nguyên liệu ở vị trí 0, 1 trong items. Khi sửa thứ tự nguyên liệu hay nội dung bước, kiểm tra lại mã. Với món không có mã, ứng dụng phân tích động từ từ văn bản. Kiểm tra bằng `node --test tests/*.mjs` trong frontend và `python -m unittest -q` trong backend.

### Tủ lạnh trên bản web tĩnh

Mở Tủ lạnh, thêm từng lô theo gam hoặc quả trứng, có thể bỏ trống hạn dùng. Camera chỉ thêm sau khi xác nhận. Bấm Tìm món từ tủ lạnh để áp dụng vào bộ lọc. Thực đơn khách tự dùng các lô đã lưu theo hạn sớm nhất trước, kể cả khi bộ lọc món đang trống. Ngày hết hạn vẫn được tính. Lịch chỉ mô phỏng, chưa trừ tồn thực tế. Sửa hoặc xóa lô sau khi dùng. Dữ liệu nằm trong localStorage của trình duyệt, không đồng bộ giữa thiết bị và mất khi xóa dữ liệu trang.

### Trình diễn và sao lưu tủ lạnh

- [Báo cáo và kịch bản 7 phút](docs/BAO-CAO.md). Tải [7 trang trình chiếu](docs/Trinh-bay.html) và mở bằng trình duyệt, dùng phím trái và phải. Có thể in ngang thành PDF.
- Cuối trang web có liên kết tải SmartKitchen-offline.html. Lưu tệp trước khi mất mạng. Bản này dùng nhập tay. Nếu mở từ máy khác, hãy sao lưu tủ trên máy cũ trước.
- Trong Tủ lạnh, chọn Sao lưu và khôi phục, tải JSON và giữ riêng. Trên máy đích chọn tệp, xem trước và chỉ xác nhận khi muốn thay toàn bộ tủ. Nên sao lưu tủ đích trước. Dữ liệu chi tiêu và yêu thích không đi kèm.
- Sau bước nấu cuối, chọn Kiểm tra kho. Khi thiếu nguyên liệu, nhập phần đã mua vào tủ trước khi xác nhận. Định lượng lẻ được làm tròn lên theo đơn vị lưu kho. Kiểm tra lại thực đơn sau khi lượng tồn thay đổi.
- Tạo lại HTML từ frontend bằng npm ci, npm run build và npm run build:offline. Dùng phiên bản tạo mới thay cho XEM-NGAY.html cũ trong repo.
