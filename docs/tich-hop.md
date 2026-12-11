# Cấu hình tích hợp

Trạng thái thật của từng tích hợp hiển thị ở **Quản trị → Cấu hình → Thanh toán & tích hợp**. Tích hợp chưa cấu hình luôn hiện "Chưa cấu hình" / "Chờ nhà cung cấp"; hệ thống không giả lập kết quả thành công.

## 1. Mã QR chuyển khoản (VietQR) — đã hoạt động khi cấu hình

Cấu hình → Thanh toán & tích hợp → QR: bật, nhập **mã BIN ngân hàng** (6 số, theo danh sách NAPAS), **số tài khoản**, tên ngân hàng, tên chủ tài khoản.

- Chuỗi QR theo chuẩn EMVCo/NAPAS được tạo cục bộ (`backend/app/Services/VietQr.php`), không gọi dịch vụ ngoài. Nội dung chuyển khoản = mã đặt phòng (VD `GLGAB12CD`).
- Website hiển thị QR số tiền cọc còn thiếu sau khi đặt; trang đặt phòng admin hiển thị QR số còn phải thu.
- Khoản tiền **chỉ được ghi nhận** khi: (a) lễ tân/kế toán đối soát ở Tài chính → Chờ đối soát, hoặc ghi "Thu tiền" thủ công; hoặc (b) webhook ngân hàng hợp lệ (mục 2).
- Cần kiểm tra thực tế: quét thử bằng ứng dụng ngân hàng với tài khoản thật trước khi công bố.

## 2. Webhook báo có ngân hàng — sẵn sàng, cần bộ chuyển đổi theo nhà cung cấp

```
POST /api/webhooks/payments/{provider}
Header: X-Signature: hex(HMAC-SHA256(raw_body, PAYMENT_WEBHOOK_SECRET))
Body:   {"event_id":"...","transaction_id":"...","amount":300000,"content":"GLGAB12CD coc","paid_at":"2026-11-19T10:00:00+07:00"}
```

- Đặt `PAYMENT_WEBHOOK_SECRET` trong `backend/.env`; để trống = webhook tắt (trả 503).
- Idempotent hai lớp: `(provider, event_id)` trong `webhook_events` và `(provider, external_id)` trong `payments`. Gửi lặp → `{"result":"duplicate"}`, không tạo khoản thu mới.
- Nội dung không chứa mã đặt phòng hợp lệ → `unmatched` (lưu lại để đối soát tay).
- Định dạng trên là định dạng chuẩn hóa nội bộ. **SePay đã có bộ chuyển đổi riêng (mục 2a).** Nhà cung cấp khác (ngân hàng, Casso, PayOS…) có định dạng và cách ký riêng: cần viết bộ chuyển đổi trong `WebhookController` khi có tài liệu và thông tin truy cập của họ. Endpoint cần truy cập được từ Internet (HTTPS).

## 2a. SePay — tự ghi nhận tiền chuyển khoản

SePay (sepay.vn) theo dõi tài khoản ngân hàng của khách sạn và gọi về hệ thống mỗi khi có tiền vào. Hệ thống dò **mã đặt phòng** trong nội dung chuyển khoản; khớp thì tự tạo khoản thu (cọc/thanh toán), đơn đang giữ chỗ được xác nhận.

**Các bước (làm một lần):**

1. Đăng ký tài khoản tại my.sepay.vn và liên kết tài khoản ngân hàng nhận tiền (cùng tài khoản đã nhập ở Cấu hình → Thanh toán & tích hợp → QR).
2. my.sepay.vn → **Webhooks → Thêm webhook**:
   - Sự kiện: **Có tiền vào**.
   - Gọi đến URL: `https://api.<ten-mien>/api/webhooks/payments/sepay` (URL chính xác hiển thị ở Cấu hình → Thanh toán & tích hợp → dòng SePay).
   - Kiểu dữ liệu: **application/json**.
   - Bảo mật: chọn **HMAC-SHA256** (khuyến nghị) hoặc **API Key**; chép lại khóa (SePay chỉ hiện đầy đủ một lần).
   - Bật **"Tự động gửi lại khi server trả lỗi"**.
   - Không bật "Chỉ gửi khi có mã thanh toán": mã đặt phòng của GLG là số điện thoại khách, hệ thống tự dò trong nội dung.
3. Quản trị → **Cấu hình → Thanh toán & tích hợp → khung "SePay"**: dán khóa vào đúng ô theo kiểu bảo mật đã chọn (Secret Key cho HMAC-SHA256, hoặc API Key) rồi bấm **Lưu khóa**. Chỉ cần một khóa.
   - Khóa được lưu mã hóa trong CSDL; giao diện chỉ hiện 4 ký tự cuối. Đổi khóa: dán khóa mới rồi lưu. Xóa khóa: nút thùng rác cạnh ô.
   - Cần quyền "Cấu hình khách sạn, tích hợp, nội dung website"; mỗi lần đổi/xóa đều ghi nhật ký (không ghi giá trị khóa).
   - Cách khác (không bắt buộc): khai báo `SEPAY_WEBHOOK_SECRET` / `SEPAY_API_KEY` trong `backend/.env` rồi chạy `php artisan config:cache`. Khóa nhập ở trang quản trị được ưu tiên hơn `.env`.
4. Kiểm tra: Cấu hình → Thanh toán & tích hợp, dòng **SePay** chuyển sang "Đang hoạt động". Bấm "Gửi thử" ở SePay phải nhận HTTP 200 với `{"success":true}` (giao dịch thử không ghi sổ). Sau đó chuyển khoản thật một số tiền nhỏ với nội dung là mã một đặt phòng thử để xác nhận khoản thu xuất hiện.

**Hành vi:**

- Chỉ ghi tiền **vào** (`transferType = in`); tiền ra và giao dịch thử (`id = 0`) được xác nhận nhưng bỏ qua.
- Chống ghi trùng theo `id` giao dịch của SePay: SePay gửi lại bao nhiêu lần cũng chỉ một khoản thu.
- Nội dung không có mã đặt phòng → `unmatched`: không ghi sổ, lễ tân/kế toán thu thủ công như trước.
- Sai khóa/chữ ký → 401; chưa khai báo khóa → 503. Chữ ký HMAC lệch giờ quá 5 phút bị từ chối (chống phát lại).
- Số tiền ghi nhận đúng bằng số tiền thực nhận, kể cả khi khách chuyển thiếu hoặc thừa so với tiền cọc.
- Một số ngân hàng chỉ báo giao dịch qua tài khoản ảo (VA) với một số loại tài khoản — xem danh sách của SePay nếu tiền vào mà không thấy webhook.

## 3. Email xác nhận đặt phòng — cần SMTP

`backend/.env`: `MAIL_MAILER=smtp`, `MAIL_HOST`, `MAIL_PORT`, `MAIL_USERNAME`, `MAIL_PASSWORD`, `MAIL_FROM_ADDRESS`, `MAIL_FROM_NAME`. Sau đó bật "Email" ở Cấu hình → Khách sạn → Thông báo và sửa mẫu (biến `{name} {code} {check_in} {check_out} {total} {deposit}`).

Mọi thông báo được ghi vào `notifications_outbox` với trạng thái `sent` / `failed` / `not_configured` (xem ở Cấu hình → Thanh toán & tích hợp). Khi `MAIL_MAILER=log` (mặc định), trạng thái là `not_configured`.

## 4. Chờ nhà cung cấp (chưa triển khai kết nối)

| Tích hợp | Hiện trạng | Cần để triển khai |
| --- | --- | --- |
| Zalo OA / ZNS | Ghi hàng đợi với trạng thái "chưa cấu hình" | Tài khoản Zalo OA, mẫu ZNS đã duyệt, access token |
| Hóa đơn điện tử | Chỉ in phiếu thu/bảng kê nội bộ | Nhà cung cấp HĐĐT (VNPT, Viettel, MISA…), tài khoản API, mẫu số/ký hiệu |
| OTA / Channel manager | Nhập tay đặt phòng nguồn "OTA" với mã tham chiếu | Nhà cung cấp channel manager và thông tin kết nối |
| Khai báo lưu trú | Xuất CSV danh sách khách đang ở (Đặt phòng → quyền `guests.export`) để khai báo thủ công | Chỉ tích hợp trực tiếp khi có kết nối chính thức |
| Cổng thanh toán thẻ/ví | Chưa có | Hợp đồng cổng thanh toán, khóa API, URL IPN |

## 5. Sao lưu

`php artisan hotel:backup` (SQLite, tự chạy 02:30 qua `schedule:run`); danh sách bản sao lưu xem ở Cấu hình. MySQL dùng `mysqldump`. Hướng dẫn phục hồi: README mục 4. Nên chép bản sao lưu ra ngoài máy chủ (ổ khác/đám mây) hằng ngày.
