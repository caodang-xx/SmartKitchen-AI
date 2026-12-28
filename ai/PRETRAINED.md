# So sánh mô hình có sẵn trên Produce96

Dùng 80 ảnh validation trong [Produce96](PRODUCE96.md), mỗi loại 8 ảnh. Bỏ bí đỏ và bông cải xanh để chỉ so các nhãn chung. Cả hai dùng CPU, ảnh RGB đệm vuông 640 px, lấy nhãn cao nhất từng khung trước khi lọc khung trùng, ngưỡng 0,25. Đếm ảnh có tên mục tiêu xuất hiện ít nhất một lần.

| Nguyên liệu | V5A | YOLO11m công khai |
|---|---:|---:|
| Bầu | 1/8 | 6/8 |
| Bắp cải | 7/8 | 8/8 |
| Cà chua | 7/8 | 6/8 |
| Cà rốt | 6/8 | 1/8 |
| Củ cải | 0/8 | 5/8 |
| Dưa chuột | 8/8 | 2/8 |
| Khoai tây | 5/8 | 8/8 |
| Mướp đắng | 0/8 | 6/8 |
| Súp lơ trắng | 8/8 | 8/8 |
| Ớt chuông | 4/8 | 5/8 |
| Tổng | 46 /80 | 55 /80 |

Ảnh chỉ có một nhãn cần tìm. Dự đoán thừa chưa bị trừ điểm. Đây không phải precision hay mAP. Chưa loại trừ ảnh từng có trong dữ liệu huấn luyện của tác giả. Điểm trước lọc có thể khác giao diện. Giữ nguyên web đến khi đo nhầm lẫn trên ảnh nhiều loại, ảnh không chứa nguyên liệu và độ trễ điện thoại.

## Chạy lại từ ai/

Dùng môi trường Produce96 thêm torch 2.16 CPU, torchvision 0.29.2, ultralytics 8.4.259. Lấy trọng số từ [Piyu12](https://huggingface.co/Piyu12/fruit-veg-yolo11m-detector) (AGPL-3.0), lưu thành fruit.pt. Mã kiểm tra SHA-256 của trọng số và từng ảnh. Không đưa trọng số vào Git.

```sh
python produce_pretrained.py /path/veg.zip /path/fruit.pt
python produce_pretrained.py /path/veg.zip /path/ingredient-v5a.onnx
python -m unittest test_scan test_produce_pretrained
```
