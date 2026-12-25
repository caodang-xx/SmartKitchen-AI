# SmartKitchen · Dữ liệu public-v1

Bộ thử nghiệm nhận diện 10 loại nguyên liệu, tách riêng khỏi 14 ảnh mẫu và ảnh người dùng. Mỗi hàng đếm số ảnh có ít nhất một vật thuộc lớp đó. Một ảnh có thể có nhiều lớp.

| Lớp | Train | Val | Test |
|---|---:|---:|---:|
| Trứng |132|131|47|
| Cà chua |624|99|32|
| Cà rốt |403|97|18|
| Khoai tây |339|5|2|
| Hành tây |18|7|2|
| Tỏi |17|8|4|
| Dưa chuột |495|92|26|
| Bắp cải |165|67|17|
| Ngô |112|5|3|
| Chanh |592|7|9|
| **Ảnh riêng biệt** | **1.275** | **365** | **147** |
| **Khung** | **12.155** | **1.509** | **522** |

[Xem số khung, nguồn và mã kiểm tra danh mục](public-report.json). Có 196 nhóm theo quy tắc bên dưới. 918 trong 1.275 ảnh train là khung hình video cùng ngày. Tổng số ảnh chưa phản ánh số bối cảnh độc lập.

## Dựng lại trên Windows

Từ thư mục gốc sau khi lưu thay đổi đang làm, chạy trong PowerShell. Cần mạng cho lần tải đầu, khoảng 461 MiB cho 3 tệp nguồn, cộng thêm dung lượng ảnh xuất, môi trường Python và mô hình.

```powershell
git fetch origin
git switch feat/detection-data
cd ai
py -3.12 -m venv .venv
$py = ".\.venv\Scripts\python.exe"
& $py -m pip install -r requirements-public.txt
& $py -m unittest -v
& $py build_public.py
& $py verify_public.py
Start-Process .\work\public-v1\review.html
```

Nếu đã có bản xuất, bỏ qua bước dựng. Công cụ không ghi đè. Khi di chuyển cả thư mục, cập nhật path trong data.yaml thành đường dẫn tuyệt đối tới public-v1 trên máy mới. Nếu bị yêu cầu đăng nhập khi tải, tải từ trang nguồn, giữ nguyên nội dung và đặt tên như bảng trong work/downloads. Sai SHA-256 thì dừng và tìm đúng phiên bản, không tự thay mã kiểm tra.

## Nguồn, ghi công và biến đổi

| Tệp | Nguồn và thông tin cấp phép của nhà cung cấp |
|---|---|
| food.zip | [Food Ingredient v2, foodie-6tcul](https://universe.roboflow.com/foodie-6tcul/food-ingredient-ylnqj/dataset/2), [bản Kaggle của hoangxuanviet](https://www.kaggle.com/datasets/hoangxuanviet/food-ingredient-detection-dataset). README.dataset.txt ghi CC BY 4.0. |
| fridge.zip | [Fridge Food Images v13, fridge-dataset](https://universe.roboflow.com/fridge-dataset/fridge-food-images/dataset/13), [bản Kaggle của ananashraf123](https://www.kaggle.com/datasets/ananashraf123/fridge). Trang Kaggle ghi Apache 2.0, README.dataset.txt và data.yaml ghi CC BY 4.0. Cần làm rõ trước khi phân phối lại. |
| bangla.parquet | [Multiple Smartphone Bangladesh Vegetable Detection, LFTTim / AgML](https://huggingface.co/datasets/LFTTim/multiple_smartphone_bangladesh_vegetable_detection/tree/87bf4f4c526551c244ebdcca6e58a787b024c601/data), tệp train-00000-of-00001.parquet. Thẻ dữ liệu ghi CC BY 4.0. |

[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Chưa xác minh quyền từng ảnh. Repo chỉ lưu công cụ và số liệu tổng hợp. Giữ ảnh, khung, hình minh họa lỗi và trọng số ngoài Git.

1. Kiểm tra SHA-256 ba nguồn. Chỉ giữ ảnh có lớp mục tiêu, ánh xạ lớp về thứ tự SmartKitchen. Chuyển đa giác thành khung bao và tọa độ pixel COCO thành tọa độ tương đối. Cắt khung tại biên, bỏ khung lặp. Nhãn do nguồn cung cấp, có thể còn thiếu vật trong ảnh.
2. Food giữ một bản theo tên gốc và tập lớp, ưu tiên val/test gốc. Fridge giữ một bản theo tên gốc, ưu tiên ít điểm ảnh gần đen. Một số ảnh vẫn có vùng bị che. Gom toàn bộ DSC vào train, gom ảnh điện thoại theo ngày. Video lấy cách đều tối đa 100 khung có lớp mục tiêu mỗi clip, chỉ dùng cho train.
3. Lọc ảnh gần trùng bằng dHash 128 bit theo hai chiều, so cả bản lật ngang, ngưỡng 5 bit. Kiểm tra không có nhóm dùng chung giữa các tập. Tên tệp chỉ là dấu hiệu thay thế khi thiếu mã buổi chụp. Cần rà soát thủ công để phát hiện cảnh trùng còn sót.
4. Khóa danh mục bằng SHA-256. Mỗi lần huấn luyện đều kiểm tra danh mục, nội dung ảnh, nhãn và cấu hình. Dùng val để chọn mô hình. Để riêng test cho lần đánh giá cuối.

## Huấn luyện và xem lỗi

Tiếp tục trong cùng cửa sổ PowerShell. Chỉ nạp trọng số từ nguồn tin cậy. Lần đầu Ultralytics tải [YOLO11n](https://github.com/ultralytics/assets/releases/download/v8.3.0/yolo11n.pt). Có thể truyền đường dẫn cục bộ bằng --weights.

```powershell
& $py -m pip install -r requirements-training.txt
& $py train.py --quick --device cpu --epochs 3 --batch 16 --imgsz 160 --workers 0
& $py check_predictions.py .\runs\public-v1\weights\best.pt --imgsz 160
```

Mỗi lần chạy tạo thư mục riêng trong runs. Dùng đúng thư mục được in ra nếu có hậu tố số. Xem args.yaml, results.csv, summary.json và weights/best.pt. Trong work/misses, ảnh bên trái là nhãn gốc, khung cam chỉ lớp bị bỏ sót. Bên phải là các dự đoán ở ngưỡng 0,25. examples.json liệt kê tối đa 6 ảnh val đầu tiên thiếu ít nhất một lớp. Kiểm tra này chỉ so tập lớp, không đo độ khớp khung.

Với GPU CUDA đã được PyTorch nhận, dùng `& $py train.py --device 0 --imgsz 640 --epochs 50 --batch 8`. Giảm batch nếu thiếu bộ nhớ GPU. Khi thử trên ảnh bếp Việt, cần bổ sung ảnh tự chụp nhiều ngày, nhất là tỏi và hành tây. Tạo phiên bản dữ liệu riêng nếu thay đổi tập chia.

## Kết quả lần chạy thử

[Chỉ số và mã SHA-256 của trọng số](pilot-results.json). Đã chạy trên Linux với Python 3.12, PyTorch 2.6.0+cpu, torchvision 0.21.0+cpu và Ultralytics 8.3.234. Dùng YOLO11n, seed 42, AdamW, 3 epoch, batch 16, 160 px, khóa 10 lớp đầu, không mosaic, không AMP. Trên 365 ảnh val, precision 12,29%, recall 41,85%, mAP50 12,68%, mAP50–95 6,69%. Chưa chấm điểm trên 147 ảnh test.

Ở ngưỡng 0,25, mô hình đã khoanh đúng vị trí hai lát dưa chuột nhưng gán nhãn chanh trong ảnh val có mã bắt đầu bằng 99a805bb. Mô hình cũng bỏ sót ngô trong ảnh 9869032b. Đây là lần thử quy trình, chưa đủ tin cậy để tự ghi vào kho. Chưa thử trên Windows hoặc GPU.
