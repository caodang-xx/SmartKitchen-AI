# SmartKitchen · Dữ liệu ảnh nguyên liệu

Mục tiêu của tuần 6 là tạo dữ liệu phát hiện đối tượng. Mỗi vật nhìn thấy được đánh dấu bằng một khung. Xem [bộ public-v1 và cách huấn luyện](PUBLIC.md). Phần dưới dùng cho bộ mẫu nhỏ và ảnh tự chụp.

## Thử trên Windows

Mở PowerShell trong thư mục gốc của repo, sau khi lưu những thay đổi đang làm.

```powershell
git fetch origin
git switch feat/detection-data
cd ai
py -3.12 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe dataset.py sample
Start-Process .\work\demo\review.html
```

Lần đầu cần mạng. Nếu bị ngắt, chạy lại để tải tiếp. Khi đã có thư mục kết quả, dùng `dataset.py sample --out demo-v2` để tạo phiên bản mới. Không ghi đè bản trước.

## Giới hạn bộ mẫu

14 ảnh, 74 khung gán thủ công. Tập train có 10 ảnh, val có 3, test có 1. Với ảnh công khai không biết buổi chụp, nhóm theo người đăng để giảm khả năng trùng giữa các tập. Chỉ dùng để kiểm tra quy trình. Không dùng để kết luận chất lượng mô hình. Một số vật bị che, cắt khỏi khung hoặc có khuyết tật. Cần rà soát lại trước khi dùng cho huấn luyện thực tế.

| ID | Lớp | Khung train | Khung val | Khung test |
|---|---|---:|---:|---:|
|0|Trứng|12|0|0|
|1|Cà chua|10|0|0|
|2|Cà rốt|9|3|0|
|3|Khoai tây|3|0|0|
|4|Hành tây|20|2|0|
|5|Tỏi|2|7|0|
|6|Dưa chuột|1|0|0|
|7|Bắp cải|1|0|0|
|8|Ngô|1|0|2|
|9|Chanh|1|0|0|

[Danh mục mẫu](sample.json) có mã Openverse trong tên tệp, trang gốc, người đăng, đường dẫn ảnh, thông tin CC0 do Openverse cung cấp, mã kiểm tra SHA-256 và khung bao. Chưa xác minh độc lập quyền từng ảnh. Kiểm tra trang gốc trước khi phân phối lại. Repo chỉ lưu danh mục và nhãn. Nếu đường dẫn bên ngoài thay đổi, công cụ dừng khi nội dung khác bản đã gán nhãn.

## Thêm ảnh tự chụp

1. Tạo `work/photos/buoi-01` trong thư mục ai. Mỗi buổi chụp dùng một thư mục riêng. Giữ các ảnh liên tiếp hoặc ảnh chụp cùng nhóm vật trên cùng nền trong một buổi. Dùng JPG, PNG hoặc WebP. Tránh mặt người và thông tin cá nhân.
2. Chạy `.\.venv\Scripts\python.exe dataset.py label buoi-01`. Trình duyệt mở trang cục bộ. Chọn lớp, kéo khung vừa sát phần nhìn thấy của mỗi vật, riêng từng quả, củ hoặc bắp. Bỏ ảnh quá mờ hoặc quá khó phân biệt. Với trứng ưu tiên quả nguyên vỏ, với ngô ưu tiên bắp, với bắp cải khoanh phần bắp.
3. Điền nguồn và quyền sử dụng. Bấm **Tải labels.json** rồi lưu đúng tên trong thư mục ảnh. Có thể làm dở và chạy lại lệnh label để tiếp tục từ tệp đã lưu. Thay ảnh sau khi gán nhãn sẽ cần vẽ lại.
4. Lặp lại cho ít nhất 3 nhóm độc lập. Nên bắt đầu với 10 buổi có cả 10 lớp để kiểm tra phân bố. Thay đổi nền, khoảng cách, góc và ánh sáng. Chụp cả ảnh nhiều nguyên liệu.
5. Chạy `.\.venv\Scripts\python.exe dataset.py build --seed 42 --out kitchen-v1`. Chỉ dùng ảnh riêng, không trộn bộ thử. Lệnh chia gần 70/20/10 theo số nhóm. Số ảnh thực tế có thể khác tỷ lệ này.
6. Mở `work/kitchen-v1/review.html`, đối chiếu `report.json` và các lớp thiếu. Nếu có lớp thiếu trong val hoặc test, bổ sung buổi chụp trước khi đánh giá. Chốt danh mục trong `manifest.json` trước khi huấn luyện vì thêm nhóm mới có thể thay đổi cách chia. Chỉ tăng cường ảnh train.

## Đầu ra và kiểm thử

- `images/{train,val,test}` và `labels/{train,val,test}` dùng chung tên cơ sở. Ảnh được xoay theo EXIF và thu nhỏ cạnh dài tối đa 1280 px. Mỗi dòng nhãn gồm ID lớp, tâm x, tâm y, chiều rộng, chiều cao chuẩn hóa. [Quy cách YOLO](https://docs.ultralytics.com/datasets/detect/).
- `data.yaml` chứa đường dẫn tuyệt đối của bản xuất trên máy hiện tại. Nếu chuyển sang Colab, sửa trường path cho đúng nơi đặt thư mục.
- Công cụ kiểm tra mã lớp, tọa độ, khung lặp, thiếu nguồn, ảnh đổi nội dung và ảnh trùng pixel sau chuẩn hóa. Ảnh gần giống vẫn cần rà soát thủ công. Thư mục work không được Git theo dõi.
- Với môi trường tối thiểu chạy `.\.venv\Scripts\python.exe -m unittest test_dataset -v` từ thư mục ai. Không cần GPU cho bước này.
