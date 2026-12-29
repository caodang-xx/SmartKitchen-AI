# Bộ 5 nguyên liệu ưu tiên precision

Đã dựng lại public-v4 theo mã băm gốc từ 8 tệp nguồn. V5A dùng lại tập này và lặp lại một số ảnh khi train. Đếm mỗi ảnh gốc một lần cho từng nhãn hiện diện. Chính sách này dùng thống kê [train](v4-report.json) và [V5A trên 684 ảnh public-v2/val](evaluation/browser51.json), ngưỡng 0,25 trước lọc khung. Đơn vị là tên nguyên liệu trên ảnh. Không phải precision theo khung hay độ chính xác của mô hình mới.

Điều kiện thử nghiệm do người triển khai chọn gồm ít nhất 200 ảnh train, 30 ảnh validation có nhãn, 30 dự đoán, precision từ 85% và recall từ 40%. Thiếu số liệu thì tạm để ngoài. Xem [quyết định cho từng nhãn](precision-core.json). Có 22 lớp chưa đo trong báo cáo này. Không kết luận chúng kém.

| ID mới | Tên | Train gốc | Đúng | Nhầm | Bỏ sót | Precision | Recall | Nhóm train sau cân bằng |
|---|---|---:|---:|---:|---:|---:|---:|---:|
|0|Trứng|219|119|11|12|91,54%|90,84%|96|
|1|Cà chua|2639|94|10|5|90,38%|94,95%|98|
|2|Cà rốt|1939|73|10|24|87,95%|75,26%|144|
|3|Dưa chuột|1303|83|9|9|90,22%|90,22%|164|
|4|Cà tím|1056|45|3|48|93,75%|48,39%|58|

Precision gộp 414/457, recall gộp 414/512. Cà tím thường bị bỏ sót. Tập chọn lớp đã được dùng để ra quyết định nên cần đánh giá thêm bằng ảnh độc lập trước khi phát hành.

## Dựng lại

Chạy từ ai với môi trường dựng dữ liệu v4. Nếu đã có work/public-v4, bỏ lệnh dựng lại. Công cụ không ghi đè thư mục precision-core có sẵn.

```sh
python build_v4.py
python precision_core.py --export
python precision_balance.py
python -m unittest test_precision_core
```

- work/precision-core/data.yaml dùng 4.813 ảnh train có ít nhất một nhãn giữ lại. Xóa khung ngoài danh mục, giữ vị trí các khung hợp lệ. ID mới khác ID của web.
- work/precision-core/balanced.yaml dùng 675 ảnh train, mỗi lớp xuất hiện trên 219 ảnh. Ảnh nhiều nhãn chỉ lưu một lần. Chọn từ lớp ít ảnh nhất, ưu tiên nhóm ít được chọn. Số khung và bối cảnh vẫn khác nhau. Không gán trọng số V5A trực tiếp cho đầu ra 5 lớp.
- Cả hai dùng cùng 1.095 ảnh val của v4, gồm 350 ảnh nền sau lọc. Không trùng nhóm train với val. Không chấm test. Xem [thống kê](precision-summary.json).
- Khi so hai bản, cố định khởi tạo, seed, kích thước ảnh và số bước cập nhật. Báo cả precision và recall từng lớp. Không tự động thay thế mô hình trên web.

Giấy phép, nguồn ảnh và quy tắc tách nhóm xem [PUBLIC](PUBLIC.md), [V3](V3.md), [V4](V4.md).
