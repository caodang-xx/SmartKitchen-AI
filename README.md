# SmartKitchen · Hôm nay ăn gì?

Chọn nguyên liệu đang có để tìm món Việt phù hợp, xem còn thiếu gì và đưa nguyên liệu cần mua vào danh sách đi chợ. Nhánh `feat/cooking-animation` kế thừa phần tài khoản và tủ lạnh ở tuần 4.

## Xem thử trong một phút

Mở `XEM-NGAY.html` bằng Chrome hoặc Edge. Nếu đang xem trên GitHub, chọn **Download raw file** rồi mở tệp vừa tải. Toàn bộ ảnh, phông chữ và 20 công thức có sẵn trong tệp. Bản cũ ở `index.html` được giữ để so sánh.

1. Chọn **Trứng** và **Cà chua** rồi bấm **Tìm món**. Món trứng xào cà chua có đủ các loại nguyên liệu. Thêm hành lá để có thêm trứng chiên hành và canh trứng cà chua.
2. Lọc theo loại món, thời gian hoặc chọn **Chỉ món đủ nguyên liệu**. Ô tìm kiếm nhận cả tên không dấu và tên thường gọi như “thịt heo”.
3. Mở công thức, đổi khẩu phần từ 2 thành 4 người và chọn **Bắt đầu nấu** để xem từng bước. Dùng Esc để quay lại mà vẫn giữ bộ lọc.
4. Bấm trái tim để lưu món. Mở một món còn thiếu nguyên liệu rồi thêm vào danh sách **Đi chợ**. Đánh dấu và xóa các mục đã mua. Lựa chọn nguyên liệu, món yêu thích và danh sách mua được lưu ở trình duyệt khi bộ nhớ cục bộ khả dụng.

Gợi ý ưu tiên số loại còn thiếu ít nhất, sau đó đến thời gian nấu. Hiện tại chỉ so khớp tên, chưa trừ lượng tồn hoặc tính giá. Định lượng trong công thức thay đổi theo số người, trứng làm tròn lên từng quả. Ảnh minh họa món Việt trong `frontend/public/food` được tạo bằng AI, chỉ dùng cho giao diện. Phần nhận diện nguyên liệu bằng camera chưa tích hợp.

## Nấu theo hoạt hình

Mở **Trứng xào cà chua → Bắt đầu nấu**. Bước đầu minh họa cách thái cà chua rồi đánh trứng. Bước hai là xào cà chua. Bước cuối lần lượt rót trứng, đảo chín và nêm. Với món **Canh bí đỏ nấu tôm**, thử xoay ngang điện thoại để xem hình bên trái và hướng dẫn bên phải.

- Các cảnh trong một bước tự lặp. Bạn quyết định khi nào sang bước mới. Vạch màu cam cho biết tiến độ cảnh minh họa, không phải đồng hồ canh thời gian nấu.
- Dùng các nút dưới hình để tạm dừng, phát tiếp, xem lại từ đầu bước hoặc chuyển cảnh. Khi thiết bị bật giảm chuyển động, hình bắt đầu ở trạng thái tĩnh.
- Mục **Quay lại** trở về bước trước. Từ bước đầu chọn **Công thức** để xem lại định lượng. Nút **Hoàn thành** chỉ kết thúc hướng dẫn và chưa trừ nguyên liệu trong tủ.

### Cập nhật hoạt hình khi thêm món

Trong `frontend/src/cooking/storyboard.ts`, thêm tên món cùng một mảng cảnh cho mỗi câu hướng dẫn ở `frontend/src/dishes.json`. Mỗi cảnh gồm thao tác, nhãn tiếng Việt và nguyên liệu. Giữ cùng thứ tự các câu, chạy lại hai lệnh build bên dưới rồi kiểm tra từng bước. Khi công thức từ API khác bản đi kèm, ứng dụng vẫn hiển thị lời hướng dẫn và bỏ qua hoạt hình để tránh minh họa sai.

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

### 2. Giao diện

```powershell
cd frontend
npm ci
npm run dev
```

Mở URL do Vite hiển thị (thường http://localhost:5173). Kiểm tra /api/health qua cùng cổng. Dữ liệu 20 món nằm trong frontend/src/dishes.json. Xem thuật toán lọc trong frontend/src/main.tsx. Chạy npm run build từ frontend để kiểm tra TypeScript và đóng gói.

Để cập nhật tệp mở nhanh sau khi chỉnh sửa, chạy từ `frontend` theo thứ tự sau.

```powershell
npm run build
npm run build:offline
```

## Làm việc qua GitHub

Nếu chưa clone:

```powershell
git clone -b feat/cooking-animation https://github.com/caodang-xx/SmartKitchen-AI.git
cd SmartKitchen-AI
```

Nếu đã clone, chạy tại thư mục repo sau khi lưu thay đổi đang làm:

```powershell
git fetch origin
git switch feat/cooking-animation
git pull --ff-only
```

Mở thư mục repo trong Codex Desktop. Các bước tiếp theo làm trên nhánh riêng, commit, push và tạo pull request để xem lại trước khi merge vào main.
