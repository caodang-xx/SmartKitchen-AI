# Thử gợi ý bổ sung trên 48 ảnh validation

Dùng nguồn và giấy phép [Produce96](PRODUCE96.md), môi trường [PRETRAINED](PRETRAINED.md). Chọn theo SHA-256 đường dẫn, bỏ ảnh trùng mã băm với Produce96. Chưa loại hết cảnh gần trùng hay ảnh từng dùng để train. Mỗi loại 4 ảnh. Chỉ xét 10 tên chung, ngưỡng 0,25 trước lọc khung. Hai loại ngoài nhóm là bí đỏ và bông cải xanh.

| Cách chạy | Có tên mục tiêu /40 | Có tên khác /41 | Có gợi ý trên ảnh ngoài nhóm /8 |
|---|---:|---:|---:|
| V5A |22|6|1|
| YOLO11m |26|6|2|
| Bổ sung để xác nhận |30|10|3|
| Chỉ bổ sung khi thiếu kết quả trong 10 tên |28|8|3|

Chỉ bổ sung bầu, củ cải, mướp đắng và khoai tây theo thử nghiệm trước. Trong 12 gợi ý mới có 8 tên khớp. Cột tên khác bỏ ảnh số 21, 23, 30–32, 43, 45 sau khi xem ảnh thu nhỏ vì nền hoặc vật thể khác. Cột cuối vẫn tính cả 8 ảnh ngoài nhóm. Một ảnh có thể vừa đúng vừa thừa. Đây là chỉ báo, không phải mAP hoặc precision. Phương án khi trống được phân tích sau khi xem một phần kết quả, cần thử lại trên dữ liệu mới.

Trung vị CPU mỗi lượt V5A 284 ms, YOLO11m 1495 ms, chưa kể tải và xử lý ảnh. Giữ web hiện tại. Nên thử nút tìm thêm khi người dùng thấy thiếu, không tự thêm nguyên liệu. Cần đo trên điện thoại và kiểm tra giấy phép trước phát hành.

Chạy trong ai/ hoặc dùng trực tiếp dual48.jsonl để tổng hợp.

```sh
python dual_scan.py /path/veg.zip /path/ingredient-v5a.onnx /path/fruit.pt > run.jsonl
python dual_summary.py < run.jsonl
python -m unittest test_scan test_produce_pretrained test_dual_scan
```
