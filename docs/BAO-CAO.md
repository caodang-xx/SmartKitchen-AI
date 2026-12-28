# SmartKitchen AI · Báo cáo thử nghiệm

## Câu hỏi thực tế

Với 2 quả trứng và 200 g cà chua, gia đình 2 người có nấu được trứng xào cà chua theo công thức trong ứng dụng không? Công thức dùng 3 quả trứng. Ứng dụng chỉ đề nghị mua thêm 1 quả, giá minh họa 3.000 đồng. Nếu chỉ đánh dấu tên nguyên liệu, hệ thống tạm coi là đủ loại. Nhập lượng trong Tủ lạnh để tính phần thiếu.

## Thiết kế

Quét ảnh bằng ONNX Runtime Web trong Web Worker. Mỗi vị trí dự đoán chỉ giữ lớp có điểm cao nhất từ 0,25. Lọc các khung chồng lấn để hạn chế đếm trùng. Người dùng kiểm tra và sửa trước khi lưu. Số khung không suy ra khối lượng. Một số lớp AI chưa có trong kho 100 món.

Bản công khai lưu tủ lạnh tại trình duyệt. Mỗi lần mua là một lô riêng. Chỉ trừ kho khi xác nhận, đủ tất cả các thành phần và dữ liệu đang lưu vẫn khớp với màn hình. Có thể tải tệp JSON của tủ lạnh, xem trước và xác nhận thay thế khi khôi phục. Tệp không bao gồm sở thích hoặc chi tiêu. Bản API riêng có tài khoản và bộ giải CP-SAT. Web công khai chọn từng ngày nên có thể bỏ lỡ phương án tốt hơn cho cả tuần.

```mermaid
flowchart TD
 A[Ảnh hoặc nhập tay] --> B[Xác nhận tên và lượng]
 B --> C[Tủ lạnh theo lô]
 C --> D[Lọc món và tính lượng thiếu]
 D --> E[Thực đơn và đi chợ]
 E --> F[Nấu từng bước]
 F --> G{Đủ kho và xác nhận?}
 G -->|Có| C
 G -->|Chưa| H[Giữ nguyên tủ]
```

## Phương pháp

Lượng cần bằng định lượng gốc nhân số người rồi chia khẩu phần gốc. Khi lập lịch, làm tròn lên và chỉ xét lô còn hạn vào ngày nấu. Phần mua thêm bằng giá trị lớn hơn giữa 0 và lượng cần trừ lượng có. Món thiếu giá bị loại nếu có giới hạn ngân sách. Sau khi lọc thời gian, nguyên liệu tránh và số lần lặp, xếp theo chi phí, hạn dùng nếu bật, yêu thích nếu bật, rồi thời gian. Lập lịch chỉ mô phỏng lượng tồn.

## Kết quả đo

| Mô hình | TP | FP | FN | F1 micro | Trung vị CPU | P95 CPU |
|---|---:|---:|---:|---:|---:|---:|
| V3 | 434 | 90 | 381 | 64,82% | 407,5 ms | 461,7 ms |
| V5A | 478 | 100 | 337 | 68,63% | 386,9 ms | 583,7 ms |

F1 = 2TP / (2TP + FP + FN). Đo sự có mặt của 17 loại chung trên 684 ảnh val trước lọc khung. V5A thêm 44 lượt đúng và 10 lượt báo nhầm. F1 tăng 3,81 điểm phần trăm nhưng 544 ảnh cùng nhóm tủ lạnh, chưa đại diện cho bếp Việt. Gừng chỉ nhận ra 1/92 lượt trên V5A. Xem [số liệu từng lớp](../ai/evaluation/browser51.json).

Phép đo tốc độ riêng dùng ONNX Runtime CPU 1.32.0, một luồng, khung xám 640 × 640, bỏ 3 lượt đầu và đo 20 lượt. P95 lấy mẫu thứ 19 sau khi sắp tăng. Chưa tính tải tệp, giải mã, hậu xử lý và giao diện. Không suy rộng tốc độ sang điện thoại.

Chạy node evaluate-menu.mjs trong frontend để lặp 100 tình huống giả lập, mỗi lần chỉ định một món yêu thích khác nhau, đủ nguyên liệu, chi phí bằng 0. Khi tắt ưu tiên, 1/100 tình huống chọn đúng món được đánh dấu. Khi bật, 100/100. Đây là kiểm tra quy tắc phá hòa với 0 người tham gia. Chưa đo mức hài lòng.

## Demo 7 phút

| Thời gian | Thao tác | Kết quả cần quan sát |
|---|---|---|
| 0–1 | Nêu bài toán 2 quả trứng | Còn thiếu 1 quả cho 2 người |
| 1–2 | Quét ảnh, sửa nhãn và lượng | Chỉ lưu sau xác nhận. Nếu mất mạng dùng nhập tay |
| 2–3 | Tìm trứng xào cà chua và lọc chi phí | Kiểm tra định lượng và giá minh họa |
| 3–4 | Lập lịch 3 ngày, bật ưu tiên hạn dùng | Kiểm tra lô quá hạn và danh sách gộp |
| 4–5 | Sao chép danh sách, nhập thêm 1 quả vào tủ | Tủ có đủ 3 quả |
| 5–6 | Nấu theo hướng dẫn, xác nhận trừ kho | Tủ giảm đúng lượng đã dùng |
| 6–7 | Trình bày F1, lỗi gừng và giới hạn | Không tuyên bố V6 tốt hơn khi chưa đo |

## Tái lập và giới hạn

Xem [README](../README.md) để cài môi trường. Trong ai chạy python bench_cpu.py đường-dẫn-v3.onnx đường-dẫn-v5a.onnx với numpy, Pillow và onnxruntime. Trong frontend chạy node --test tests/*.mjs. Bản dự phòng tạo bằng npm run build rồi npm run build:offline. Mở tệp HTML đã tải bằng trình duyệt và nhập tay. Sao lưu trước khi đổi máy hoặc xóa dữ liệu trình duyệt.

Nguồn dữ liệu và quyền sử dụng xem [V3](../ai/V3.md) và [đánh giá quét](../ai/SCAN.md). V6 mới có 4 ảnh gà và 3 ảnh dứa cho val riêng. Cần bổ sung dữ liệu độc lập, kiểm tra trên điện thoại thật và khảo sát người dùng trước khi kết luận. Chưa chấm tập test.

## Bản trình diễn Quét chuyên sâu

V5A mặc định nhận diện 39 loại. V3 vẫn có thể chọn. Chế độ chuyên sâu chỉ tải khi bấm, dùng YOLO11m bổ sung bầu, củ cải, khoai tây và mướp đắng. Người dùng xác nhận tên rồi nhập lượng. Mô hình không cân thực phẩm. Không đưa FoodSeg103 vào bản này.

```mermaid
flowchart TD
 A[Chụp hoặc tải ảnh] --> B[Quét thường hoặc chuyên sâu trên thiết bị]
 B --> C[Xác nhận tên và nhập lượng]
 D[Nhập tay] --> C
 C --> E[Tủ lạnh trên trình duyệt]
 E --> F[Lọc món theo thời gian và thực phẩm cần tránh]
 F --> G{Có ngân sách?}
 G -->|Có| H[Chọn món trong mức chi]
 G -->|Không| I[Ưu tiên tỷ lệ nguyên liệu có sẵn]
 H --> J[Thực đơn và danh sách mua thêm]
 I --> J
 J --> K[Hướng dẫn nấu từng bước]
```

Không đặt ngân sách thì điểm mỗi món bằng trung bình tỷ lệ lượng có sẵn so với lượng cần của từng nguyên liệu, giới hạn từng tỷ lệ ở 100%. Ví dụ có 300 g mướp đắng nhưng thiếu trứng và hành lá thì điểm món mướp đắng xào trứng cho hai người là 1/3. Thuật toán chọn lần lượt theo ngày, không đảm bảo tối ưu toàn tuần.

Trong thử nghiệm CPU trên 40 ảnh có nhãn mục tiêu, gợi ý kết hợp tìm thấy đúng tên trên 30 ảnh so với 22 ảnh khi chỉ dùng V5A. Tên thừa xuất hiện trên 10/41 ảnh so với 6/41. Đây là lý do cần bước xác nhận. Xem [phạm vi phép đo](../ai/DUAL48.md). Kiểm tra giao diện Chromium ở 390 × 844 với ảnh mướp đắng, nhập 300 g, lập thực đơn cho hai người và mở bước sơ chế. Chưa đo hiệu năng điện thoại thật.
