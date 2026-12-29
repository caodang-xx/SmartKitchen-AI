# Core20 và Core13 · chọn dữ liệu cho V10

Đã đo V5A trên 1.095 ảnh public-v4/val ở ngưỡng 0,25. Đơn vị là sự có mặt của tên trên ảnh trước lọc khung. Precision = TP/(TP+FP), recall = TP/(TP+FN). Đây là số liệu sàng lọc của V5A. Chưa train V10, chưa đánh giá test. Không so trực tiếp với 684 ảnh public-v2/val của Core5.

Core20 yêu cầu 200 ảnh train gốc và 20 ảnh val có nhãn. Core13 yêu cầu thêm 30 lần dự đoán và precision từ 85%. Cột Nhóm đếm nhóm nguồn trong phần train cân bằng của Core20. Nhiều ảnh cùng video có thể rất giống nhau.

|Nguyên liệu|Train Core20|Nhóm|Val có nhãn|TP|FP|FN|Precision|Recall|Core13|
|---|---:|---:|---:|---:|---:|---:|---:|---:|---|
|Trứng|219|96|131|119|11|12|91.5%|90.8%|Có|
|Cà chua|438|83|474|463|12|11|97.5%|97.7%|Có|
|Cà rốt|409|198|242|197|19|45|91.2%|81.4%|Có|
|Khoai tây|314|116|180|164|15|16|91.6%|91.1%|Có|
|Dưa chuột|315|103|190|162|10|28|94.2%|85.3%|Có|
|Bắp cải|221|12|183|111|26|72|81.0%|60.7%|—|
|Chanh|310|106|298|274|32|24|89.5%|91.9%|Có|
|Cà tím|274|45|328|237|21|91|91.9%|72.3%|Có|
|Ớt chuông|234|201|117|78|8|39|90.7%|66.7%|Có|
|Ớt|226|92|233|202|77|31|72.4%|86.7%|—|
|Đậu cô ve|438|79|383|48|2|335|96.0%|12.5%|Có|
|Súp lơ trắng|307|94|137|117|7|20|94.4%|85.4%|Có|
|Hành lá|219|5|164|15|1|149|93.8%|9.1%|—|
|Rau mùi|221|7|133|13|1|120|92.9%|9.8%|—|
|Bí đỏ|239|7|241|184|9|57|95.3%|76.3%|Có|
|Bầu|220|7|173|31|2|142|93.9%|17.9%|Có|
|Mướp đắng|219|5|218|39|1|179|97.5%|17.9%|Có|
|Đu đủ xanh|224|4|185|20|3|165|87.0%|10.8%|—|
|Củ cải|219|4|47|9|8|38|52.9%|19.1%|—|
|Củ dền|219|5|24|0|0|24|Không dự đoán|0.0%|—|

## Tái lập

Từ ai, dùng môi trường dựng public-v4 cùng scipy 1.17.0 và onnxruntime. Chỉ chạy khi chưa có thư mục đầu ra. Kho dữ liệu gốc và Core5 được giữ riêng.

```sh
python build_v4.py
python core20_eval.py /path/to/ingredient-v5a.onnx
python core20.py
python -m unittest test_core20 test_precision_core
```

Cấu hình balanced.yaml trong mỗi thư mục work/core20 và work/core13 dùng danh sách train cân bằng. data.yaml trong thư mục làm việc dùng toàn bộ ảnh đã lọc. Trong mỗi ZIP phát hành riêng, data.yaml chỉ trỏ tới ảnh cân bằng. ID giữa hai bộ khác nhau, luôn dùng tên lớp từ đúng YAML.

Giữ ảnh nhiều nhãn nguyên vẹn và chỉ giữ khung thuộc danh mục. Giảm chênh lệch số ảnh bằng tối ưu nguyên trên tổ hợp nhãn, sau đó bổ sung nhóm chụp ít xuất hiện với giới hạn 438 ảnh/lớp. Core20 có 1.679 ảnh train, Core13 có 1.345. Mỗi bộ giữ toàn bộ 1.095 ảnh val để đo cả báo nhầm. Không dùng các ảnh này để train. Khi đánh giá mô hình mới cần thêm ảnh bếp độc lập vì đã dùng val để chọn lớp.

Thịt bò, tôm, tỏi và gừng thiếu ảnh train. Hành tây, nấm và bông cải xanh thiếu ảnh val. Không dùng ảnh nhân bản để bù. Chi tiết mọi lớp xem core20-val.json và v4-report.json. Nguồn và điều kiện sử dụng trong PUBLIC.md, V3.md, V4.md.
