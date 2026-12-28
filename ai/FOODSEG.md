# Kiểm tra FoodSeg103 trên nguyên liệu sống

Không phát hành hai mô hình này. Đây là bước sàng lọc CPU quy mô nhỏ. Không dùng tập test, không huấn luyện, không đổi mô hình đang chạy. Kết quả không đại diện cho toàn bộ FoodSeg103.

## Mô hình

- [arunapb YOLO11l](https://huggingface.co/arunapb/yolo11l-food-segmentation/tree/bb699575e8f2870d7c2faa45c3d928d8a0d62b1e) lưu best.pt thành food.pt. Tệp 222.091.248 byte. Checkpoint được nạp với weights_only và danh sách lớp cho phép. Đầu phân đoạn có nc=1, names={0: 'food'}. Không thể xuất tên cụ thể.
- [magnusdtd YOLOv8n](https://huggingface.co/magnusdtd/yolov8-foodseg103/tree/main) lưu yolov8_foodseg103.onnx thành f.onnx. Tệp 14.707.923 byte. Có 103 nhãn và nền. Dùng ảnh RGB đệm vuông 768, lấy nhãn cao nhất mỗi khung trước lọc trùng, ngưỡng 0,25. Không dùng mặt nạ để tính điểm. YOLO11l dùng 640. Cả hai kiểm tra SHA-256 trước khi chạy.

## Mẫu và kết quả

Xem foodseg16.json để lấy đường dẫn, mã băm và kết quả. Nguồn gồm 10 ảnh valid từ [Kaggle](https://www.kaggle.com/datasets/hoangxuanviet/food-ingredient-detection-dataset) và 6 ảnh Wikimedia Commons. Chỉ lưu tham chiếu, không phân phối ảnh. Gộp cá hồi và cá ngừ vào fish. Nhãn gà là chicken duck. Mẫu cá có cả cá thái lát phục vụ ăn sống. Không coi đây là bộ kiểm định độc lập.

YOLOv8n không tìm đúng tên mục tiêu trên 5 ảnh cá, 2 gà, 2 tôm, 2 thịt lợn và 1 trứng. Trong 4 ảnh đối chứng gồm 2 cà rốt và 2 bắp cải, có 1 ảnh tìm thấy cà rốt, kèm nhãn thừa. Không ảnh đối chứng nào có nhãn thuộc 5 nhóm trên. Không dùng tỷ lệ này làm mAP. Hai ảnh nghi đã nấu (44, 45) được loại khỏi thống kê.

## Chạy lại

Dùng môi trường PRETRAINED.md. Tải ảnh theo source và đặt tên theo file trong thư mục photos. Chạy từ thư mục chứa trọng số.

```sh
python ai/foodseg_probe.py photos/*.jpg
python ai/foodseg_onnx.py photos/*.jpg
```

Kiểm tra mã băm ảnh trước khi so kết quả giữa các lần chạy. Ưu tiên tìm trọng số có nhãn nguyên liệu sống, thử nhiều nền, góc chụp và ảnh nhiều loại trước khi cân nhắc cập nhật web.
