# SmartKitchen 15

Dùng Python 3.11+ và Node.js 24. Chạy từ thư mục release15.

```sh
python restore.py
node check.mjs
node combined-test.mjs
node engine.mjs
python -m http.server 8080 --bind 127.0.0.1 --directory dist
```

Mở http://127.0.0.1:8080/?demo=1 để thử tủ mẫu. Dùng [trang HTTPS](https://smartkitchen-ai-kaodang.kao-dang-7986.chatgpt.site/?demo=1) khi thử camera điện thoại.

Git lưu các mô-đun và kiểm thử. restore.py tải phần còn thiếu từ website và đối chiếu SHA-256 cho 95 tệp. Cần bản 15 còn được phục vụ trên host hoặc một bản sao dist đã xác minh. Không đưa dist đã tải vào Git. Đã thử khôi phục từ bản sao cục bộ.

Kiểm thử gồm 100 công thức, thực đơn, hạn dùng, tồn kho, hẹn giờ, 7 tình huống phối hợp mô hình và suy luận WASM trên khung xám. engine.mjs giả lập Canvas với RGBA 640×640, không đo camera hay độ chính xác.

Trước khi công bố độ chính xác, cố định ngưỡng và so sánh trên ảnh bếp có nhãn độc lập. Kiểm tra quyền camera, đổi ảnh, quét, sửa nhãn và cập nhật tủ trên Android và iOS. Không lưu ảnh cá nhân trong repo.
