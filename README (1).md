# Nhóm 8 WMS — Hệ thống quản lý kho

Ứng dụng web quản lý kho viết bằng HTML, CSS và JavaScript thuần (không cần máy chủ, không cần cài đặt), phục vụ tiểu luận môn Hệ thống thông tin quản lý.

Mô phỏng kho trung tâm của một nhà phân phối hàng tiêu dùng: nhận hàng, kiểm hàng, cất lên kệ, giữ chỗ theo FEFO/FIFO, lấy hàng theo đợt với tuyến đường tối ưu, đóng gói, bàn giao, kiểm kê, cảnh báo và báo cáo.

## Thành viên và tài khoản demo

Mật khẩu chung: `minhphat`

| Thành viên | Vai trò | Tên đăng nhập |
| --- | --- | --- |
| Võ Văn Tài Nguyên | Quản trị hệ thống | `quantri` |
| Phạm Đình Chương | Quản lý kho | `quanly` |
| Ngô Hoàng Thiện | Nhân viên tiếp nhận | `tiepnhan` |
| Tài Cẩm Vĩ | Nhân viên lấy hàng và đóng gói | `layhang` |
| Nguyễn Trung Tín | Nhân viên lấy hàng và đóng gói | `layhang2` |
| Chu Minh Nghĩa | Kế toán kho | `ketoan` |

## Cách chạy

Nhấp đúp vào `index.html` để mở bằng trình duyệt (Chrome, Edge, Firefox, Safari). Dữ liệu demo được lưu trong bộ nhớ của trình duyệt đó; muốn làm lại từ đầu, vào **Thông tin bản demo → Khôi phục dữ liệu demo ban đầu**.

### Đưa lên mạng bằng GitHub Pages (miễn phí)

1. Tạo kho mới trên GitHub, bấm **Add file → Upload files**, kéo toàn bộ thư mục này vào rồi bấm **Commit changes**.
2. Vào **Settings → Pages**, mục *Branch* chọn `main` và thư mục `/ (root)`, bấm **Save**.
3. Sau khoảng 1 phút, trang có địa chỉ dạng `https://<tên-tài-khoản>.github.io/<tên-kho>/`. Ai có link đều mở được, không cần tài khoản.

## Cấu trúc thư mục

```
index.html            Ứng dụng hoàn chỉnh (một tệp, mở là chạy)
build.py              Ghép các tệp trong src/ thành index.html
src/
  engine.js           Lõi nghiệp vụ: dữ liệu, giao dịch tồn kho, nhập/xuất,
                      SLAP (đề xuất vị trí), định tuyến S-shape/Return,
                      kiểm kê, cảnh báo, báo cáo, dữ liệu demo
  ui1.js              Khung giao diện, đăng nhập, tổng quan
  ui2.js              Nhập kho, xuất kho, đợt lấy hàng, nhiệm vụ
  ui3.js              Kiểm kê, danh mục, tồn kho, sơ đồ, tra cứu QR,
                      cảnh báo, báo cáo, phân quyền, nhật ký, xử lý sự kiện
  style.css           Giao diện
  test-kich-ban.js    Kiểm thử kịch bản Nước suối 500 ml bằng Node.js
```

Sửa code trong `src/` rồi chạy `python3 build.py` để tạo lại `index.html`. Chạy kiểm thử: `cd src && node test-kich-ban.js`.

## Kịch bản nghiệm thu

Nước suối 500 ml: nhận 10 thùng (8 thùng lô MP01 đạt, 2 thùng lô MP02 cách ly) → 240 chai, 192 khả dụng, 48 cách ly → giữ chỗ 72 chai → lấy hàng, đóng gói, bàn giao → 168 chai → kiểm kê đếm 118, duyệt chênh lệch −2 → **166 chai**. Báo cáo Nhập – xuất – tồn đối chiếu: 240 − 72 − 2 = 166.

## Giới hạn

- Không có máy chủ: mỗi trình duyệt giữ một bộ dữ liệu riêng.
- Quãng đường lấy hàng là ước tính trên lưới lối đi giản lược.
- Mã QR trên nhãn và font Inter tải từ internet; khi không có mạng, nhãn hiện mã dạng chữ.
- Camera quét mã cần trình duyệt hỗ trợ BarcodeDetector; luôn có thể gõ mã hoặc dùng máy quét USB.
