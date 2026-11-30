# Văn thư số hóa — giao diện

Giao diện gồm: **đăng nhập**, **AI đọc hồ sơ** (có tab nộp file mới) và **Tra cứu hồ sơ**.

## Đang là bản thử

- Toàn bộ dữ liệu là **giả**, tạo ngay trong trình duyệt (`dulieu-mau.js`). Tải lại trang là về như cũ.
- Trang **không kết nối máy chủ hay cơ sở dữ liệu nào**; mỗi trang chặn kết nối ra ngoài bằng `connect-src 'none'`. Chỉ tải phông chữ từ Google Fonts.
- **Đăng nhập thử**: tài khoản `admin` hoặc `user`, mật khẩu gõ gì cũng được (đừng gõ mật khẩu thật). Chỉ `admin` thấy phần khoá AI.
- Chưa xem được file PDF thật, chưa xuất được dữ liệu thật.

## Xem thử bằng GitHub Pages

Vào **Settings → Pages → Build and deployment**, chọn **Deploy from a branch**, nhánh `main`, thư mục `/ (root)`, bấm **Save**. Chờ khoảng một phút rồi mở địa chỉ GitHub hiện ra.

## Mở thử trên máy

Mở bằng một máy chủ tĩnh bất kỳ trong thư mục này, ví dụ `npx serve .`.

## Đổi phòng ban

Sửa `cauhinh.js`. Trang cố ý không ghi tên công ty và không có logo.

## Khi làm thật

Repo công khai chỉ chứa giao diện. **Không đưa vào repo**: mật khẩu, khoá AI, chuỗi kết nối SQL, địa chỉ thư mục hồ sơ, dữ liệu hồ sơ.

Trang tĩnh không tự bảo vệ được dữ liệu: đăng nhập và phân quyền phải do máy chủ kiểm tra ở **mọi** lệnh (các lệnh về khoá chỉ cho quản trị; người dùng thường chỉ nhận số lượt đọc, không nhận tên khoá). Cần làm:

1. Máy chủ trả các địa chỉ `/api/dang-nhap`, `/api/ai`, `/api/exec`, `/api/nop`, `/api/file/…`; hình dạng dữ liệu xem trong `dulieu-mau.js`.
2. Khai `MAY_CHU` trong `cauhinh.js`.
3. Nối phần đăng nhập ở `dangnhap.html` với máy chủ.
4. Sửa dòng `Content-Security-Policy` trong các trang để cho phép đúng địa chỉ máy chủ, và cho phép gửi cookie đăng nhập (nếu giao diện và máy chủ khác tên miền).
