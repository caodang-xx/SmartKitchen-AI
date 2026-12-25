# SmartKitchen · Tuần 4

Để dùng tài khoản và tủ lạnh, chạy cả hai terminal trong phần Phát triển trên Windows. Nếu đã cài tuần trước, cài lại requirements.txt và khởi động lại API. Mở địa chỉ Vite → Tủ lạnh → Tạo tài khoản mới. Thêm lô nguyên liệu, số lượng, đơn vị và hạn trên nhãn. Nút gợi ý chuyển tên nguyên liệu có trong bộ công thức sang bộ lọc. Danh sách đã lưu và lựa chọn trên trang chủ vẫn thuộc trình duyệt.

Nếu không cấu hình DATABASE_URL, tài khoản và kho nằm trong backend/kitchen.db (SQLite). Khi cấu hình PostgreSQL, chạy seed.py, sau đó khởi động API để tạo bảng kitchen_users, kitchen_sessions và inventory. Dữ liệu SQLite không tự chuyển sang PostgreSQL. Phiên đăng nhập có hạn 7 ngày. Khi triển khai HTTPS đặt COOKIE_SECURE=1. Bản phát triển chưa có xác minh email hay giới hạn tần suất đăng nhập.

## Bản xem ngoại tuyến

XEM-NGAY.html chỉ hỗ trợ công thức và bộ lọc, không hỗ trợ tài khoản hay tủ lạnh.

Lọc thời gian → Cách nấu → Bắt đầu nấu → Bước tiếp theo. Đóng bằng X hoặc Esc để giữ bộ lọc. Nếu đã dùng PostgreSQL, nhập lại dữ liệu mẫu để nhận các bước mới.

Mở XEM-NGAY.html để chạy bản đóng gói ngoại tuyến. Chọn trứng, cà chua, mở Cách nấu rồi đổi khẩu phần. Lượng trứng làm tròn lên. Định lượng tham khảo cho 2 người, gia vị tùy khẩu vị. Bộ lọc mới chỉ xét loại nguyên liệu. Demo gốc 10 món nằm ở index.html.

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

## Làm việc qua GitHub

Nếu chưa clone:

```powershell
git clone -b feat/auth-inventory https://github.com/caodang-xx/SmartKitchen-AI.git
cd SmartKitchen-AI
```

Nếu đã clone, chạy tại thư mục repo sau khi lưu thay đổi đang làm:

```powershell
git fetch origin
git switch feat/auth-inventory
git pull --ff-only
```

Mở thư mục repo trong Codex Desktop. Các bước tiếp theo làm trên nhánh riêng, commit, push và tạo pull request để xem lại trước khi merge vào main.

