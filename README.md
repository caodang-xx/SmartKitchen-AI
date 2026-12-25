# SmartKitchen AI

Đồ án gợi ý món Việt theo nguyên liệu trong bếp.

## Chạy bản thử trên Windows

1. Trên GitHub chọn **Code → Download ZIP**. Nếu đã có Git, có thể dùng `git clone https://github.com/caodang-xx/SmartKitchen-AI.git`.
2. Giải nén ZIP và mở **index.html** bằng Chrome hoặc Edge. Không cần máy chủ.
3. Chọn **Trứng** và **Cà chua**. Kết quả dự kiến có một món đủ nguyên liệu là trứng xào cà chua. Thêm **Hành lá** để có thêm trứng chiên hành và canh trứng cà chua.

## Phạm vi v0.1

10 món, 10 loại nguyên liệu. Chỉ hiển thị món trùng ít nhất một nguyên liệu, ưu tiên ít loại còn thiếu nhất rồi đến thời gian nấu ngắn nhất. Đây là thuật toán cơ sở để so sánh với mô hình đề xuất sau này. Chưa tính khối lượng, chưa lưu lựa chọn khi tải lại trang và chưa dùng AI.

## Mốc tiếp theo

- Thu thập 20 công thức gia đình với số người ăn, định lượng, đơn vị và thời gian nấu.
- Tách dữ liệu công thức, xây giao diện React và API FastAPI tính lượng còn thiếu theo khẩu phần.
- Đưa bản thử lên web, thu phản hồi về 5 gợi ý đầu tiên.
- Huấn luyện nhận diện ảnh riêng và cho người dùng sửa kết quả trước khi đề xuất món.
