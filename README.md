# SmartKitchen AI · Hôm nay ăn gì?

**[Mở website](https://caodang-xx.github.io/SmartKitchen-AI/)** · [Thử với tủ lạnh mẫu](https://caodang-xx.github.io/SmartKitchen-AI/?demo=1) · [Chạy trên máy](#chạy-trên-máy) · [Kiểm thử](#kiểm-thử)

SmartKitchen giúp bạn chọn món Việt từ những gì đang có trong bếp. Bạn có thể chụp ảnh hoặc nhập nguyên liệu, kiểm tra phần còn thiếu, lập thực đơn rồi nấu theo hướng dẫn từng bước. Bản web có **27 công thức, 20 nguyên liệu chính** và hoạt động ngay trên trình duyệt, không cần tài khoản.

[![Mâm cơm Việt với tôm rang tỏi, canh trứng cà chua và bắp cải xào](food/table17.webp)](https://caodang-xx.github.io/SmartKitchen-AI/)

## Dùng thử trong một bữa ăn

1. Mở [tủ lạnh mẫu](https://caodang-xx.github.io/SmartKitchen-AI/?demo=1). Tủ có 3 quả trứng, 20 g hành lá, 200 g cà chua và 150 g cà rốt. Trứng đến hạn vào ngày mai.
2. Chọn **Trứng chiên hành** cho 2 người. Kiểm tra lượng cần dùng trước khi bắt đầu.
3. Bấm **Bắt đầu nấu**. Xem minh họa, thử hẹn giờ và chuyển bước khi đã sẵn sàng.
4. Hoàn thành món rồi xác nhận dùng 3 quả trứng và 15 g hành lá. Mở **Tủ lạnh** để kiểm tra còn 5 g hành lá.
5. Tải lại trang demo để khôi phục nguyên liệu mẫu. Dùng [trang chính](https://caodang-xx.github.io/SmartKitchen-AI/) khi muốn lưu dữ liệu trên trình duyệt của bạn.

## Chức năng

| Khu vực | Bạn có thể làm gì? |
| --- | --- |
| Khám phá | Chọn nguyên liệu, tìm món theo tên, lọc nhóm món, thời gian, ngân sách, nguyên liệu cần tránh hoặc chỉ xem món đủ nguyên liệu. |
| Gợi ý trên banner | Xem món mới mỗi 6 giây, thời gian nấu và ảnh món ăn. Vuốt, chuyển trước/sau, tạm dừng hoặc bấm vào ảnh để mở công thức. Danh sách thay đổi theo bộ lọc. |
| Quét nguyên liệu | Dùng camera hoặc chọn ảnh. Kiểm tra, sửa hoặc bổ sung nguyên liệu và nhập lượng thực có trước khi lưu. |
| Tủ lạnh | Quản lý từng lô theo số lượng, đơn vị và hạn dùng. Xem nhóm sắp hết hạn, ưu tiên dùng trước và loại lô quá hạn khỏi lượng có thể dùng. |
| Thực đơn | Lập lịch 1, 3 hoặc 7 ngày. Đặt số người, ngân sách, thời gian nấu và giới hạn số lần lặp món. Xem nguyên liệu cần mua thêm. |
| Đã lưu và Đi chợ | Lưu món yêu thích, thêm phần thiếu vào danh sách mua và đánh dấu các mục đã mua. |
| Hướng dẫn nấu | Điều chỉnh khẩu phần, xem hoạt hình, nghe tiếng bếp theo thao tác, bật/tắt âm thanh và hẹn giờ. Xác nhận nguyên liệu thực dùng trước khi trừ kho. |
| Sao lưu | Xuất và nhập tệp JSON cho tủ lạnh. Tệp chứa tên nguyên liệu, số lượng và hạn dùng. |

Giá mua thêm là **ước tính** theo bảng giá mẫu. Nếu bạn chỉ chọn tên mà chưa nhập lượng, ứng dụng có thể tạm tính là có đủ. Các gia vị cơ bản như muối, dầu ăn và nước mắm không nằm trong chi phí ước tính. Hãy kiểm tra công thức và thành phần thực tế nếu có dị ứng.

## AI nhận diện và gợi ý món

Ứng dụng chạy mô hình ONNX trên thiết bị bằng WebAssembly. Ảnh quét được xử lý trong trình duyệt. Lần đầu cần mạng để tải mô hình và bộ thực thi. Có thể nhập bằng tay nếu thiết bị thiếu bộ nhớ hoặc camera không được cấp quyền.

| Chế độ | Khi nên dùng | Dung lượng tải ước tính |
| --- | --- | --- |
| Nhận diện thường | Bắt đầu với V5A, mô hình có 39 nhãn | Khoảng 30 MB lần đầu |
| Quét kết hợp | Dùng V5A và gọi thêm Core20 cho đậu cô ve, Core13 cho mướp đắng khi cần | Tối đa khoảng 106 MB lần đầu |
| Quét bổ sung | Giữ các mục đã sửa và thử tìm thêm hai loại trên | Tối đa khoảng 76 MB thêm |
| Quét chuyên sâu | Thử mô hình rau củ khác nếu còn thiếu gợi ý | Khoảng 80 MB cho mô hình |

**Phạm vi nhận diện.** Cả 20 nguyên liệu chính dùng trong 27 món đều có nhãn tương ứng. Mô hình vẫn có thể bỏ sót hoặc nhầm, chẳng hạn giữa đậu cô ve và ớt. Điểm tin cậy của một gợi ý không thể hiện độ chính xác chung. Chưa có kết quả đánh giá độc lập cho toàn bộ luồng kết hợp trên ảnh bếp thực tế.

**Cách xếp món.** Sau khi bạn xác nhận nguyên liệu, ứng dụng tính nhu cầu theo khẩu phần, đối chiếu với lượng còn dùng được và áp dụng các bộ lọc. Khi đã chọn nguyên liệu, danh sách ưu tiên ít loại còn thiếu, chi phí mua thêm thấp rồi thời gian nấu ngắn. Khi lập lịch, lượng dùng cho từng ngày được tính vào những ngày sau. Nếu không ghép đủ món, hãy thử nới thời gian, ngân sách hoặc số lần lặp.

## Mã nguồn và huấn luyện V6

Khôi phục từ [4bd0ed2](https://github.com/caodang-xx/SmartKitchen-AI/tree/4bd0ed20ca461d0f928930bed64cf233e3d68391).

- [React và TypeScript](frontend/src/main.tsx) dùng Vite. Trong `frontend/`, chạy `npm ci`, `node --test tests/*.mjs` và `npm run build`. Mã nguồn ở mốc này tạo gói JS khác bản đang chạy. Giữ riêng `frontend/dist/` để bảo toàn các cập nhật trên Pages.
- [Notebook Kaggle V6](ai/SmartKitchen-Kaggle-V6.ipynb) dùng GPU, Internet và trọng số V5A dạng `.pt` trong Input riêng tư. Chạy từng ô trong notebook riêng tư. Notebook tải mã cố định tại commit `1e02a39`. Xem [nguồn ảnh](ai/V3.md).
- Python gồm [chuẩn bị](ai/prepare_v6.py), [sàng lọc](ai/screen_v6.py), [train](ai/train_v6.py) và [đánh giá](ai/compare_v6.py). Để kiểm thử từ thư mục gốc trong môi trường Python riêng, chạy `python -m pip install Pillow PyYAML numpy` rồi `python -m unittest discover -s ai`.

## Chạy trên máy

Cần Git và Python 3. Bản web đã được đóng gói sẵn. Không cần cài thư viện Python, khóa API hoặc GPU.

```sh
git clone --depth 1 https://github.com/caodang-xx/SmartKitchen-AI.git
cd SmartKitchen-AI
python -m http.server 8000 --bind 127.0.0.1
```

Trên Windows có thể thay `python` bằng `py`, trên macOS hoặc Linux dùng `python3`. Nếu tải ZIP, giải nén rồi chạy lệnh máy chủ ở thư mục có `index.html`.

Mở [trang cục bộ](http://127.0.0.1:8000/) hoặc [demo cục bộ](http://127.0.0.1:8000/?demo=1). Dừng máy chủ bằng **Ctrl+C**. Mở trực tiếp tệp HTML bằng cách bấm đúp có thể khiến trình duyệt chặn mô-đun JavaScript. Trên điện thoại, dùng đường dẫn HTTPS ở đầu trang để cấp quyền camera.

Dữ liệu được lưu theo trình duyệt và địa chỉ web. Đổi thiết bị, đổi host hoặc xóa dữ liệu trang có thể khiến tủ cũ không còn hiển thị. Hãy sao lưu tủ trước khi chuyển. Hiện chưa có đồng bộ tài khoản tự động giữa các thiết bị.

## Cấu trúc dự án

| Tệp hoặc thư mục | Vai trò |
| --- | --- |
| [index.html](index.html) và [js/](js/), [css/](css/) và [assets/](assets/) | Điểm vào, giao diện React đã đóng gói, công thức, xử lý thực đơn và phông chữ. |
| [js/feature.mjs](js/feature.mjs) và [css/banner.css](css/banner.css) | Banner gợi ý, điều hướng, chuyển cảnh và chế độ giảm chuyển động. |
| [js/kitchen.mjs](js/kitchen.mjs) và [js/expiry.mjs](js/expiry.mjs) | Tủ mẫu, lưu thực đơn, hẹn giờ và hạn dùng. |
| [js/worker-multi.js](js/worker-multi.js), [js/scan-multi.js](js/scan-multi.js) và [js/boxes-core.js](js/boxes-core.js) | Xử lý ảnh, chạy suy luận và đọc khung phát hiện. |
| [js/combined.mjs](js/combined.mjs) và [js/scan-policy.mjs](js/scan-policy.mjs) | Phối hợp mô hình, xử lý ảnh theo vùng và gợi ý nhanh. |
| [ai/](ai/) | Mô hình, các phần dữ liệu nhị phân và ONNX Runtime Web. Giữ nguyên tên tệp khi triển khai. |
| [food/](food/), [assets/audio/](assets/audio/) và [js/sounds.mjs](js/sounds.mjs) | Ảnh minh họa món ăn và hiệu ứng âm thanh. |
| [tests/](tests/) và [legacy](https://github.com/caodang-xx/SmartKitchen-AI/tree/archive/demo-10/legacy) | Kiểm thử bản hiện tại và bản thử 10 món để đối chiếu. |

## Kiểm thử

Chạy từng lệnh từ thư mục gốc với Node.js 24. Các bài kiểm thử dùng thư viện có sẵn của Node và các tệp trong kho.

```sh
node tests/app.mjs
node tests/combined.mjs
node tests/audio.mjs
node tests/engine.mjs
```

- **app** kiểm tra 27 công thức, ảnh và liên kết banner, khẩu phần, lịch ăn, hạn dùng, trừ kho và bộ đếm.
- **combined** kiểm tra 7 tình huống phối hợp mô hình với kết quả mô phỏng.
- **audio** mô phỏng thời gian và bộ phát để kiểm tra chuyển âm, tiếng mèo, hủy và tắt tiếng.
- **engine** chạy mô hình thật bằng WebAssembly trên khung ảnh xám 640 × 640 ở môi trường giả lập Canvas. Bài này kiểm tra khả năng tải và suy luận, chưa đo độ chính xác hoặc camera điện thoại.

## Triển khai và tài nguyên

Website dùng GitHub Pages từ thư mục gốc của nhánh [web-smartkitchen-17](https://github.com/caodang-xx/SmartKitchen-AI/tree/web-smartkitchen-17). Nhánh `main` lưu bản tích hợp cùng tài liệu và kiểm thử. Khi sửa `main`, cần đồng bộ bản web đã kiểm tra sang nhánh Pages để thay đổi có hiệu lực trên website.

Xem [nguồn mô hình](ai/SOURCES.txt), [giấy phép Ultralytics](ai/ULTRALYTICS-LICENSE.txt), [giấy phép ONNX Runtime](ai/ORT-LICENSE.txt) và [giấy phép phông chữ](assets/fonts-license.txt).
