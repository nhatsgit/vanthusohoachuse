/* Cấu hình của trang. Repo này công khai: KHÔNG ghi mật khẩu, khoá AI, mã truy cập hay địa chỉ thư mục hồ sơ vào đây. */
var CAU_HINH = {
  DON_VI: ['DV'],                           // mã đơn vị dùng nội bộ; chỉ 1 mã thì không hiện ở đâu trên trang
  PHONG: {                                  // mã phòng: tên đầy đủ
    HC: 'Hành chính',
    KT: 'Kế toán',
    KH: 'Kế hoạch',
    KTH: 'Kỹ thuật'
  },
  MAY_CHU: '',                              // địa chỉ máy chủ thật (vd https://vanthu.ten-mien.com). Để trống = thử bằng dữ liệu giả
  TEN_MINH: ['Đơn vị'],                 // tên đơn vị mình, để không coi là "cùng đối tác" khi gợi ý hồ sơ liên quan
  TEN_CO_DINH: []                           // gộp cách viết tên đơn vị: [[/mau-so-khop/, 'Tên chuẩn']]
};
var MAY_CHU = CAU_HINH.MAY_CHU || 'demo-api';
var NHIEU_DON_VI = CAU_HINH.DON_VI.length > 1;
/** "Phòng · Đơn vị"; chỉ có 1 đơn vị thì chỉ hiện phòng. */
function ghepDonVi(phong, donVi) { return NHIEU_DON_VI && donVi ? phong + ' · ' + donVi : phong; }
var CHU_KY = CAU_HINH.MAY_CHU ? 30 : 5;     // số giây giữa hai lần trang AI đọc tự làm mới
var TAI_KHOAN_THU = { admin: 'quan_tri', user: 'nguoi_dung' };   // hai tài khoản dùng thử và vai của mỗi tài khoản
/** Vai của người đang đăng nhập. Chỉ quản trị thấy phần khoá AI; đây mới là ẩn trên giao diện, máy chủ thật phải tự chặn. */
var VAI = '';
try { VAI = sessionStorage.getItem('vtm_vai') || ''; } catch (e) {}
var LA_QUAN_TRI = VAI === 'quan_tri';

(function () {
  'use strict';
  var theme = 'light';
  try { theme = localStorage.getItem('vtm_theme') || 'light'; } catch (e) {}
  document.documentElement.setAttribute('data-theme', theme);
  // Chưa đăng nhập thì về màn đăng nhập. Đây chỉ là điều hướng: việc chặn thật phải do máy chủ làm.
  if (/dangnhap\.html$/.test(location.pathname)) return;
  try { sessionStorage.getItem('vtm_vai'); } catch (e) { return; }   // trình duyệt chặn bộ nhớ: không đẩy qua lại hai trang
  if (VAI !== 'quan_tri' && VAI !== 'nguoi_dung') location.replace('dangnhap.html?ve=' + encodeURIComponent((location.pathname.split('/').pop() || 'index.html') + location.search));
})();

/** Đường dẫn mở / tải một file hồ sơ, và khung xem nhanh. Bản thử chỉ có trang giữ chỗ. */
function linkFile(id, tai) {
  return CAU_HINH.MAY_CHU ? MAY_CHU + '/api/file/' + encodeURIComponent(id) + (tai ? '?tai=1' : '') : 'xemfile.html?id=' + encodeURIComponent(id);
}
/** Có tu, den thì chỉ xem các trang đó của file (máy chủ cắt sẵn). */
function linkKhung(id, tu, den) { var l = linkFile(id); return tu && den ? l + (l.indexOf('?') < 0 ? '?' : '&') + 'tu=' + tu + '&den=' + den : l; }
