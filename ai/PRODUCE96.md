# Produce96 · kiểm tra tên nguyên liệu trên ảnh mới

Nguồn [Vegetable Image Dataset](https://www.kaggle.com/datasets/misrakahmed/vegetable-image-dataset) do misrakahmed đăng trên Kaggle, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Danh sách tuyển chọn và nhãn tiếng Việt dùng cùng giấy phép. Git chỉ lưu đường dẫn, mã băm, nhãn và số liệu.

## Phạm vi

Mỗi loại có 8 ảnh thuộc thư mục validation. Mỗi ảnh có một tên cần tìm, không có nhãn đầy đủ cho mọi vật thể. Đếm số lần tìm thấy tên chính, không suy ra precision, mAP, số lượng vật thể hay tỉ lệ quét đúng cả tủ lạnh. Không chấm test. Bộ ảnh có nhiều bối cảnh như nền trơn, cầm trên tay, cận cảnh và sạp rau. Không đại diện riêng cho người dùng Việt Nam.

`produce_eval.py` tạo 12 ứng viên mỗi lớp. Xếp theo khoảng cách Hamming tối thiểu của dHash 64 bit với tập train cùng lớp và các ứng viên đã chọn, yêu cầu ít nhất 7 bit khác nhau. Duyệt bằng mắt 144 ảnh thu nhỏ và giữ 96 ảnh trong `produce96.json` trước khi chấm. Loại ảnh mơ hồ, gồm hai ảnh trông giống hành tím trong thư mục Potato. Không đảm bảo các ảnh đến từ 96 cảnh độc lập. Không đưa 96 ảnh này vào train hoặc dùng để chọn ngưỡng.

## Chạy lại

Từ thư mục gốc dùng Python 3.12, Pillow 13.0.0, NumPy 2.3.5, ONNX Runtime 1.32.0 và Node 24. Thư mục mô hình cần ingredient-v3.onnx và ingredient-v5a.onnx đúng mã băm trong mã nguồn.

```sh
python ai/produce_eval.py veg.zip > candidates.json
python ai/check_produce.py veg.zip frontend/dist/ai > measured.json
```

Bước thứ hai dùng trực tiếp danh sách cố định, kiểm tra SHA-256 từng ảnh và hai mô hình. Tiền xử lý bằng Pillow, suy luận CPU, hậu xử lý bằng chính boxes51.js và scanReview.ts. Kết quả trình duyệt có thể khác vì Canvas và WASM. Mỗi dòng trong produce96-results.json gồm số ảnh tìm đúng tên chính ở ngưỡng 0,25, số ảnh chỉ tìm thấy tên trong gợi ý từ 0,15 đến dưới 0,25 và tổng số gợi ý bổ sung đã hiển thị. Giới hạn 3 gợi ý mỗi ảnh. Bỏ qua lớp ngoài danh mục của từng mô hình khi tính điểm.

## Kiểm tra giao diện PR #33

Commit d5626c7, Node 24, npm ci, VITE_BROWSER_AI=1 npm run build và node --test tests/* trong frontend. 30 bài kiểm thử đạt. Chromium không giao diện thử chọn khi chỉ có gợi ý và bỏ qua khi có kết quả chính ở 390 và 1280 px với worker mô phỏng. Với mô hình ONNX và runtime tải từ bản web, ảnh đầu của nhóm Tomato được cả hai mô hình gợi ý đúng tên chính. V3 thêm Táo trong phần tùy chọn. Chưa thử camera vật lý. Lệnh build thường chưa đóng gói trọng số và WASM. Dùng browser-build.sh với tài nguyên tương ứng khi triển khai.
