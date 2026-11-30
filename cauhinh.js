/* Cấu hình của trang. Repo này công khai: KHÔNG ghi mật khẩu, khoá AI, mã truy cập hay địa chỉ thư mục hồ sơ vào đây. */
var CAU_HINH = {
  TEN_CONG_TY: 'Cao su Chư Sê',                    // tên ngắn ở góc trên
  TEN_DAY_DU: 'Công ty TNHH MTV Cao su Chư Sê',    // tên ở màn đăng nhập
  DON_VI: ['CRC'],                                 // mã công ty / đơn vị; chỉ 1 mã thì trang tra cứu ẩn ô chọn
  PHONG: {                                         // mã phòng: tên đầy đủ (mã là tạm đặt, chờ công ty chốt)
    VP: 'Văn phòng',
    'TCLĐ': 'Tổ chức - Lao động tiền lương',
    TCKT: 'Tài chính Kế toán',
    'ĐTXD': 'Quản lý Đầu tư và Xây dựng',
    QLKT: 'Quản lý Kỹ thuật',
    QLCL: 'Quản lý Chất lượng',
    PCTT: 'Pháp chế - Thanh tra - Bảo vệ'
  },
  MAY_CHU: '',                              // địa chỉ máy chủ thật (vd https://vanthu.ten-mien.com). Để trống = chạy thử bằng dữ liệu giả
  TEN_CO_DINH: []                           // gộp cách viết tên đơn vị: [[/mau-so-khop/, 'Tên chuẩn']]
};
var MAY_CHU = CAU_HINH.MAY_CHU || 'demo-api';
var CHU_KY = CAU_HINH.MAY_CHU ? 30 : 5;     // số giây giữa hai lần trang Chạy AI tự làm mới

(function () {
  'use strict';
  var theme = 'light';
  try { theme = localStorage.getItem('vtm_theme') || 'light'; } catch (e) {}
  document.documentElement.setAttribute('data-theme', theme);
  // Chưa đăng nhập thì về màn đăng nhập. Đây chỉ là điều hướng: việc chặn thật phải do máy chủ làm.
  if (/dangnhap\.html$/.test(location.pathname)) return;
  var nguoi = '';
  try { nguoi = sessionStorage.getItem('vtm_nguoi') || ''; } catch (e) { nguoi = 'khach'; }
  if (!nguoi) location.replace('dangnhap.html?ve=' + encodeURIComponent(location.pathname.split('/').pop() || 'index.html'));
})();

/** Đường dẫn mở / tải một file hồ sơ, và khung xem nhanh. Bản chạy thử chỉ có trang giữ chỗ. */
function linkFile(id, tai) {
  return CAU_HINH.MAY_CHU ? MAY_CHU + '/api/file/' + encodeURIComponent(id) + (tai ? '?tai=1' : '') : 'xemfile.html?id=' + encodeURIComponent(id);
}
function linkKhung(id) { return linkFile(id); }
