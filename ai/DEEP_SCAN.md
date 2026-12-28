# Quét chuyên sâu tùy chọn

Dùng [trọng số Piyu12](https://huggingface.co/Piyu12/fruit-veg-yolo11m-detector) theo [PRETRAINED](PRETRAINED.md). Kiểm tra nghĩa vụ AGPL-3.0 trước khi phân phối. Không đưa trọng số lên Git. Dùng thêm onnx 1.24.0. Trong frontend, chạy sau khi cài phụ thuộc và chuẩn bị trọng số cục bộ.

```sh
VITE_BROWSER_AI=1 VITE_DEEP_SCAN=1 npm run build
python ../ai/export_deep.py /path/fruit.pt /tmp/deep.onnx
node pack-deep.mjs /tmp/deep.onnx
node --test tests/*.test.mjs tests/scan51.mjs
```

Giữ bước đóng gói V3, V5A và ORT WASM vào dist/ai. Dùng localhost hoặc HTTPS. Nếu thiếu tài nguyên hay giới hạn host dưới 16.000.000 byte mỗi tệp, bỏ VITE_DEEP_SCAN khi build. Đặt cache theo ETag để tránh tải lại. Worker chỉ tải khi bấm nút. Trình duyệt xác minh SHA-256 trước suy luận. Gợi ý từ 0,25 chỉ vào danh sách chờ, bỏ tên trùng. Không tự lưu. Kết quả [DUAL48](DUAL48.md) là thử nghiệm CPU trước lọc khung, không đại diện độ chính xác giao diện.

Chromium 390×844, ảnh Vegetable Images/validation/Bitter_Gourd/1073.jpg. Kiểm tra không tải deep.onnx trước khi bấm, hiện Mướp đắng với 0 dòng đã chọn, bấm gợi ý để thêm một dòng. Trả dữ liệu hỏng cho phần đầu tiên rồi quét lại, kiểm tra thông báo và dòng cũ còn nguyên. Chưa đo RAM và tốc độ điện thoại thật.

[YOLO11l FoodSeg103](https://huggingface.co/arunapb/yolo11l-food-segmentation) có nhãn trứng, tôm, cá, thịt lợn. Đây là mô hình phân đoạn. Cần đánh giá ảnh sống riêng, kiểm tra giấy phép và bộ giải mã trước khi tích hợp.
