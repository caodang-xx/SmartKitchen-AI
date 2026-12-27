# Đánh giá đề xuất nguyên liệu trên ảnh

So sánh bản ONNX v3 trên web và [Piyu12 YOLO11m](https://huggingface.co/Piyu12/fruit-veg-yolo11m-detector/tree/main) (AGPL-3.0). Không đưa trọng số bên ngoài vào Git. Không chạy mã từ repo mô hình. Đối chiếu SHA-256, nạp với weights_only và danh sách kiểu cho phép, sau đó sao chép tensor vào kiến trúc mới. Không cấp quyền Drive cho ứng viên.

## Cách tái lập

Python 3.12, chạy từ ai trong môi trường riêng. Bản chạy tham chiếu dùng CPU torch 2.16.0+cpu và torchvision 0.29.2+cpu. Nếu đã có work/public-v2 đúng manifest thì bỏ lệnh build_public. Khi tải bản web khác, cần kiểm tra lại mã băm trước khi so sánh.

```sh
python -m pip install torch==2.16.0 torchvision==0.29.2 --index-url https://download.pytorch.org/whl/cpu
python -m pip install -r requirements-scan.txt
python build_public.py --expanded
curl -fL https://huggingface.co/Piyu12/fruit-veg-yolo11m-detector/resolve/main/best.pt -o work/fruit.pt
curl -fL https://smartkitchen-ai-kaodang.kao-dang-7986.chatgpt.site/ai/ingredient-v3.onnx -o work/web.onnx
python compare_scan.py web work/web.onnx
python compare_scan.py fruit work/fruit.pt
python scan_thresholds.py work/web.onnx
python recipe_coverage.py
python -m unittest -q test_scan
```

## Cách đọc

- Dùng 684 ảnh val của public-v2 được giữ nguyên sang v3. Mã build_v3 kiểm tra manifest và chỉ thêm ảnh train. Mỗi ảnh chỉ tính một lần cho mỗi loại nguyên liệu. Ảnh không chứa loại nào trong chín nhãn chung vẫn được dùng để đếm gợi ý thừa. Không chấm test.
- Đệm xám 640 × 640, RGB chia 255, lấy lớp có điểm cao nhất mỗi vị trí trước khi lọc nhãn. Tính precision, recall và F1 gộp theo cặp ảnh và nhãn. Không đo vị trí khung, số lượng hay mAP. Pillow và ONNX Runtime CPU có thể sai khác với canvas và WebAssembly. Chưa đo tốc độ điện thoại.
- 544/684 ảnh thuộc nhóm fridge/20230502. Nhãn thiếu có thể làm một dự đoán đúng bị đếm thừa. Không ngoại suy ra mọi bếp. Không biết ảnh huấn luyện của bên thứ ba có trùng ảnh val hay không.
- scan_thresholds thử 13 ngưỡng cho 17 nhãn v3 có công thức. Mỗi nhóm chụp nằm trọn trong một phần, chọn ngưỡng theo F0.5 trên bốn phần khác rồi cộng kết quả phần giữ lại. Ưu tiên tránh gợi ý sai. Đây là thử nghiệm nội bộ, chưa phải tập đánh giá độc lập. Không tự thay ngưỡng hoặc trọng số.
- recipe_coverage đếm tên khớp chính xác, không gộp cá hồi và cá ngừ thành cá, không giả định người dùng có sẵn gia vị ngoài danh sách. Duyệt mọi bộ ba nhãn thiếu, tối đa hóa số công thức được phủ đủ rồi xét số lượt nguyên liệu.

## Kết quả 27/12/2026

[Notebook đã chạy](https://colab.research.google.com/github/caodang-xx/SmartKitchen-AI/blob/504d2378c7b94aefcee0754cb9fe18bd402d0bfb/ai/SmartKitchen-v5.ipynb) · T4 miễn phí, YOLO26s 8/8 vòng từ v4, batch 8, 8.500 ảnh train, 9.351 lượt mỗi vòng. [Bảng AP50](evaluation/v5a.csv) ghi lại số phần trăm hiển thị từ Colab đã làm tròn, ô trống là nhãn ngoài tập cũ. Kiểm tra trung bình các cột khớp mAP50 trong 0,01 điểm. Không đánh giá tập test.

| Val | Mô hình | mAP50 (%) | mAP50–95 (%) |
|---|---|---:|---:|
| 684 ảnh | v3 | 58,68 | 44,03 |
| 684 ảnh | v4 | 56,53 | 40,28 |
| 684 ảnh | v5A | 58,63 | 42,82 |
| 1.095 ảnh | v4 | 47,98 | 31,16 |
| 1.095 ảnh | v5A | 49,60 | 33,23 |

Các giá trị v4 suy từ chênh lệch hiển thị. V5A đạt precision 55,47% và recall 49,19% ở tập mở rộng. Hành tây và tỏi tăng mạnh nhưng chỉ có 7 và 8 ảnh val. Bắp cải trên tập cũ giảm từ 77,08% xuống 49,47%. Hành lá có mặt trong 56 món, AP50 mở rộng chỉ 29,18%. Ưu tiên thêm cảnh độc lập cho các loại này.

| Đề xuất trên 9 loại chung, 684 ảnh | Precision | Recall | F1 |
|---|---:|---:|---:|
| [v3 web](evaluation/scan-web.json) | 81,82% | 50,36% | 62,35% |
| [YOLO11m](evaluation/scan-fruit.json) | 60,66% | 39,53% | 47,87% |

YOLO11m có F1 cao hơn cho bắp cải, gừng, hành tây và cà tím. Không ghép hai mô hình chỉ dựa trên các điểm này. Cần ảnh bếp riêng để xác nhận trước khi tăng dung lượng tải và chi phí xử lý trên điện thoại.

[Thử nghiệm ngưỡng](evaluation/thresholds.json) trên 17 loại cũng không cải thiện F1, giảm từ 64,82% xuống 49,33%. Giữ v3 và ngưỡng 0,25. V5A phù hợp làm ứng viên cho lần huấn luyện kế tiếp. Ưu tiên ba nhãn thịt lợn, đậu phụ, thịt gà. Nếu gán đủ, độ phủ lý thuyết tăng từ 27 lên 60 món đủ nhãn trong 100 món. Chưa có kết quả huấn luyện cho ba lớp này.
