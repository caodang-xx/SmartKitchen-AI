# YOLO26 trên Google Colab Free

[Mở SmartKitchen-YOLO26.ipynb](https://colab.research.google.com/github/caodang-xx/SmartKitchen-AI/blob/feat/colab-yolo26/ai/SmartKitchen-YOLO26.ipynb) · [Xem mã notebook](SmartKitchen-YOLO26.ipynb)

1. Đăng nhập Google, chọn Runtime → Change runtime type → GPU miễn phí nếu còn lượt. Kiểm tra tài khoản đang dùng gói Free. Nếu chưa có GPU, đợi phiên khác. [Colab không bảo đảm thời lượng hay loại GPU](https://research.google.com/colaboratory/faq.html).
2. Xem mã trước khi cấp quyền. Mặc định là YOLO26s, ảnh 640 px, batch 8 và 50 vòng. Chọn 1 vòng nếu muốn thử nhanh. YOLO26n là phương án nhẹ hơn để so sánh sau. Chọn Runtime → Run all.
3. Xác nhận kết nối Google Drive khi Google yêu cầu. Việc gắn Drive cho phép mã trong notebook truy cập tệp của tài khoản. Dùng tài khoản riêng cho đồ án nếu cần. Dữ liệu ảnh nằm trong máy ảo, không lưu trên Git. Chỉ dùng bản lưu do chính bạn tạo.
4. Kết quả mặc định ở MyDrive/SmartKitchen/v2-yolo26s-e50-b8. Hai thư mục 0 và 1 giữ luân phiên các bản lưu. Giữ trống khoảng 1 GB mỗi cấu hình. Không chạy hai phiên ghi chung thư mục. Đợi thông báo đã lưu vòng trước khi ngắt.
5. Sau khi bị ngắt, chạy lại từ đầu với cùng thông số. Notebook dựng lại ảnh trên máy ảo mới, kiểm tra mã SHA-256 rồi đọc state.json để tiếp tục từ vòng đã lưu gần nhất. Nếu chưa lưu xong vòng đầu, chương trình chạy lại từ đầu. Nếu hết bộ nhớ GPU, giảm batch xuống 4 và bắt đầu lượt mới. Thay đổi số vòng, batch hay model sẽ tạo lượt riêng.
6. Kiểm tra best.pt, results.csv và summary.json. Xem AP50 từng lớp cùng số ảnh, đừng kết luận từ một vài ảnh. Chỉ dùng val để chọn cấu hình. Giữ nguyên 311 ảnh test đến đánh giá cuối.

## Dữ liệu và giới hạn

[Ba nguồn, giấy phép và quy tắc xử lý](PUBLIC.md) · [Danh sách và ánh xạ](ingredients.py) · [Báo cáo](expanded-report.json). Cần làm rõ quyền trước khi phân phối lại ảnh. 10 mã đầu giữ nguyên. Bổ sung thịt bò, cá hồi, cá ngừ, tôm, hàu, cà tím, ớt chuông, ớt, đậu cô ve, nấm, bông cải xanh, súp lơ trắng, gừng, táo, sữa, bánh mì, phô mai, mì sợi, dâu tây và sữa chua.

| Tập | Ảnh | Khung |
|---|---:|---:|
| Train | 1.663 | 18.522 |
| Val | 684 | 2.926 |
| Test | 311 | 1.020 |

Bộ v2 lấy lại mẫu khi mở rộng nhãn, có 1.406 ảnh trùng SHA-256 với v1, tất cả vẫn ở đúng tập cũ. Không so trực tiếp mAP của v2 với lần thử YOLO11n trên v1 vì tập ảnh và số lớp khác nhau. 924 ảnh train từ video cùng ngày. Cần bổ sung bối cảnh bếp Việt độc lập, đặc biệt gừng (3 ảnh train), bông cải xanh (8), tỏi (17) và hành tây (18). Tôm, nấm, súp lơ trắng và bánh mì mỗi loại chỉ có 1 ảnh test. Cần rà soát thủ công nhãn và các cảnh gần trùng. Không đưa kết quả này vào kho tự động.

## Kiểm tra cục bộ không cần GPU

Trong thư mục ai với Python 3.12, dùng môi trường riêng. Giữ nguyên môi trường thử nghiệm v1 nếu cần tái lập kết quả cũ.

```sh
python -m pip install -r requirements-public.txt
python -m unittest -v
python build_public.py --expanded
python verify_public.py --expanded
```

Nếu đã dựng v2, bỏ qua lệnh build. Mở work/public-v2/review.html để soát khung. Công cụ vẽ nhãn thủ công trong bản cũ vẫn sử dụng 10 loại. Notebook khóa mã tại commit 45f14a6d0c1814ee988811418615acd6456d6a55. Khi đổi thuật toán, cập nhật commit trong notebook và dùng thư mục Drive riêng.
