/* Tra cứu hồ sơ: tải văn bản của 1 phòng (GET <máy chủ>/api/exec?action=taiPhong), lọc / gom bộ / phân trang ngay trên trình duyệt.
   Bộ hồ sơ: các văn bản cùng "tên hồ sơ" trong cùng thùng (≥ 2 văn bản) gom thành 1 dòng đại diện. */
var CO = 20;
var MAU_VB = ['var(--brand)', '#5B8DEF', '#D08A2E', '#9B6BC9', '#C9534F', '#3E9C9C'];
var TRUONG = [['tat', 'Tất cả trường'], ['so', 'Số ký hiệu'], ['trich', 'Trích yếu'], ['cq', 'Cơ quan ban hành'], ['doiTac', 'Đối tác'], ['hoSo', 'Tên hồ sơ'], ['file', 'Tên file']];
var KIEU = [['tat', 'Tất cả'], ['le', 'Văn bản lẻ'], ['bo', 'Bộ hồ sơ']];
/* ---------- cột của bảng: người dùng chọn hiện / ẩn, thứ tự, độ rộng (lưu trong trình duyệt) ----------
   vb(d, x) / bo(g, b, x): nội dung ô cho dòng văn bản / dòng bộ hồ sơ; x = { tus, tO } để tô sáng từ khoá */
var COTS = [
  { id: 'so', ten: 'Loại · Số ký hiệu', rong: 170, loc: 'vd: HĐ, 01/', gt: function (d) { return d.loai + ' ' + d.so; }, sap: function (d) { return d.loai + d.so; },
    vb: function (d, x) { return '<span class="loai" title="' + esc(d.loai) + '">' + esc(d.loai) + '</span>' + (d.so ? '<span class="so-kh">' + hl(d.so, S.truong === 'so' ? x.tus : x.tO) + '</span>' : '<span class="so-kh trong">Chưa có số hiệu</span>'); },
    bo: function (g, b) { var mo = laMo(g.hs); return '<button type="button" class="mui-bo" data-bo-mo="' + esc(g.hs) + '" aria-expanded="' + mo + '" aria-label="' + (mo ? 'Thu gọn ' : 'Xổ ') + esc(b.ten) + '"><span class="mui' + (mo ? ' mo' : '') + '" aria-hidden="true">' + IC.mui + '</span>' +
      '<span><span class="nhan-bo">' + IC.thu + 'Bộ hồ sơ</span><span class="dem-bo">' + (g.con.length < b.ds.length ? g.con.length + '/' + b.ds.length + ' văn bản khớp' : b.ds.length + ' văn bản') + '</span></span></button>'; } },
  { id: 'trich', ten: 'Trích yếu', rong: 0, loc: 'Lọc trích yếu…', gt: function (d) { return d.trich; }, sap: function (d) { return d.trich; },
    vb: function (d, x) { return '<button type="button" data-chon-vb="' + esc(d.id) + '" style="border:0;background:none;padding:0;text-align:left;cursor:pointer"><span class="trich">' + hl(d.trich, S.truong === 'trich' ? x.tus : x.tO) + '</span></button>' +
      (d.gia && an('gia') ? '<span class="phu">Giá trị: ' + esc(d.gia) + '</span>' : '') + (S.pb === 'tat' && !d.hs ? '<span class="phu">Phòng ' + esc(d.phong) + '</span>' : '') + khopAn(d, x.tus); },
    bo: function (g, b, x) { return '<span class="trich">' + hl(b.ten, S.truong === 'hoSo' ? x.tus : x.tO) + '</span><span class="phu">Thùng ' + esc(b.thung || '—') + ' · ' + b.nFile + ' file · ' + soVN(b.soTrang) + ' trang' + (S.pb === 'tat' ? ' · ' + esc(b.ds[0].phong) : '') + '</span>'; } },
  { id: 'cq', ten: 'Cơ quan / Đối tác', rong: 190, loc: 'Lọc cơ quan…', gt: function (d) { return d.cq + ' ' + d.doiTac; }, sap: function (d) { return d.cq; },
    vb: function (d, x) { return '<div>' + hl(d.cq || '—', S.truong === 'cq' ? x.tus : x.tO) + '</div>' + (d.doiTac ? '<div class="doi">→ ' + hl(d.doiTac, S.truong === 'doiTac' ? x.tus : x.tO) + '</div>' : ''); },
    bo: function (g, b) { var c = khac(b, 'cq'); return '<div>' + esc(c[0] || '—') + '</div>' + (c.length > 1 ? '<div class="doi">+ ' + (c.length - 1) + ' cơ quan khác</div>' : ''); } },
  { id: 'ngay', ten: 'Ngày ban hành', rong: 124, loc: 'dd/mm/yyyy', gt: function (d) { return hienNgay(d); }, sap: function (d) { return khoaNgay(d); }, lop: 'ngay',
    vb: function (d) { return esc(hienNgay(d)); }, bo: function (g, b) { return esc(ngayBo(b)).replace(' – ', ' –<br>'); } },   // khoảng ngày của bộ: 2 ngày xuống 2 dòng
  { id: 'trang', ten: 'Trang', rong: 62, sap: function (d) { return d.soTrang; }, lop: 'trang', so: true,
    vb: function (d) { return d.soTrang || '—'; }, bo: function (g, b) { return soVN(b.soTrang); } },
  { id: 'loai1', ten: 'Loại (cấp 1)', rong: 130, an: true, loc: 'Lọc loại…', gt: function (d) { return d.loai1; }, sap: function (d) { return d.loai1; },
    vb: function (d) { return esc(d.loai1); }, bo: function (g, b) { var c = khac(b, 'loai1'); return esc(c[0] || '') + (c.length > 1 ? ' <span class="doi">+' + (c.length - 1) + '</span>' : ''); } },
  { id: 'gia', ten: 'Giá trị', rong: 130, an: true, loc: 'Lọc giá trị…', gt: function (d) { return d.gia; }, sap: function (d) { return d.tienSo; }, so: true,
    vb: function (d) { return d.gia ? esc(d.gia) : '—'; }, bo: function (g, b) { var c = khac(b, 'gia'); return c.length ? esc(c[0]) + (c.length > 1 ? ' <span class="doi">+' + (c.length - 1) + '</span>' : '') : '—'; } },
  { id: 'hoSo', ten: 'Tên hồ sơ', rong: 180, an: true, loc: 'Lọc tên hồ sơ…', gt: function (d) { return d.hoSo; }, sap: function (d) { return d.hoSo; },
    vb: function (d, x) { return d.hoSo ? hl(d.hoSo, x.tus) : '—'; }, bo: function (g, b, x) { return hl(b.ten, x.tus); } },
  { id: 'thung', ten: 'Thùng', rong: 70, an: true, loc: 'Số thùng', gt: function (d) { return d.thung; }, sap: function (d) { return +d.thung || 0; }, so: true,
    vb: function (d) { return esc(d.thung || '—'); }, bo: function (g, b) { return esc(b.thung || '—'); } },
  { id: 'file', ten: 'Tên file', rong: 200, an: true, loc: 'Lọc tên file…', gt: function (d) { return d.file; }, sap: function (d) { return d.file; }, lop: 'o-file',
    vb: function (d, x) { return hl(d.file, x.tus); }, bo: function (g, b) { return b.nFile + ' file'; } },
  { id: 'phong', ten: 'Phòng', rong: 110, an: true, loc: 'Lọc phòng…', gt: function (d) { return d.cty + ' ' + d.phong; }, sap: function (d) { return d.phong; },
    vb: function (d) { return esc(ghepDonVi(d.phong, d.cty)); }, bo: function (g, b) { return esc(ghepDonVi(b.ds[0].phong, b.ds[0].cty)); } }
];
var COT_MAP = {}; COTS.forEach(function (c) { COT_MAP[c.id] = c; });
function khac(b, k) { return Array.from(new Set(b.ds.map(function (d) { return d[k]; }).filter(Boolean))); }
var CFG_MAC = function () { return { thuTu: COTS.map(function (c) { return c.id; }), an: COTS.reduce(function (o, c) { if (c.an) o[c.id] = true; return o; }, {}), rong: {}, trichGon: false }; };
var CFG = (function () {
  var m = CFG_MAC();
  try { var l = JSON.parse(localStorage.getItem('vtm_tc2_cot') || 'null'); if (l) { m.an = l.an || m.an; m.rong = l.rong || {}; m.trichGon = !!l.trichGon;
    m.thuTu = (l.thuTu || []).filter(function (id) { return COT_MAP[id]; }).concat(m.thuTu.filter(function (id) { return (l.thuTu || []).indexOf(id) < 0; })); } } catch (e) {}
  return m;
})();
function luuCfg() { try { localStorage.setItem('vtm_tc2_cot', JSON.stringify(CFG)); } catch (e) {} }
function an(id) { return !!CFG.an[id]; }
function cotHien() { return CFG.thuTu.filter(function (id) { return !CFG.an[id]; }).map(function (id) { return COT_MAP[id]; }); }
function rongCot(c) { return c.id === 'trich' && coPhai() ? 0 : CFG.rong[c.id] || c.rong; }
var NC_RONG = function () { return { phong: [], loai2: [], tuNgay: '', denNgay: '', tien: '', cq: [], doiTac: '', coSo: '' }; };
var COT_RONG = function () { return {}; };

var DOCS = [], BO = {}, LOAI_DS = [];
var S = { q: '', truong: 'tat', cty: CAU_HINH.DON_VI[0], pb: Object.keys(CAU_HINH.PHONG)[0], nam: '', loai: [], kieu: 'tat', nc: NC_RONG(), cot: COT_RONG(), sap: 'ngay', chieu: -1, trang: 1,
  sel: null, mo: {}, ct: null, tab: 'tt', boTab: 'tt', cx: false, xn: null, nhap: null, chepK: '', loaiHet: false, timLoai: '', ncThem: [], ncMoThem: false, ncTimCq: '', ncTimLoai: '', ncTimLoai2: '' };
var KQ = { kq: [], nhom: [], khop: [] };
try { S.cx = localStorage.getItem('vtm_tc2_chinh_xac') === '1'; } catch (e) {}

function $(s) { return document.querySelector(s); }
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function coBan(c) { var d = c.normalize('NFD').charAt(0).toLowerCase(); return d === 'đ' ? 'd' : d; }
/** Bỏ dấu, chữ thường (đ → d). Làm cả chuỗi một lần: nhanh hơn nhiều so với từng ký tự (gọi hàng trăm nghìn lần khi dựng dữ liệu). */
var DAU_KET_HOP = /[\u0300-\u036f]/g;
var CHI_ASCII = /^[\x00-\x7f]*$/;
function chuan(s) { s = String(s || ''); return !s ? '' : CHI_ASCII.test(s) ? s.toLowerCase() : s.normalize('NFD').replace(DAU_KET_HOP, '').toLowerCase().replace(/đ/g, 'd'); }
/** chuan() có nhớ, cho các giá trị lặp lại nhiều (loại, cơ quan, đối tác, tên hồ sơ). */
var NHO_CHUAN = new Map();
function chuanNho(s) { var r = NHO_CHUAN.get(s); if (r === undefined) { r = chuan(s); NHO_CHUAN.set(s, r); } return r; }
/** Ô trống kiểu "Không có", "N/A", "Không đề cập"… coi như chưa có. */
function sach(s) { s = String(s == null ? '' : s).trim(); return /^(không|khong|n\/?a|chưa|null|-+)(\s|$)/i.test(s) ? '' : s; }
function ngayVN(iso) { return iso ? iso.slice(8, 10) + '/' + iso.slice(5, 7) + '/' + iso.slice(0, 4) : ''; }
function hienNgay(d) { return d.ngayIso ? ngayVN(d.ngayIso) : (d.nam ? String(d.nam) : '—'); }
function khoaNgay(d) { return d.ngayIso || (d.nam ? d.nam + '-00-00' : ''); }
function soVN(n) { return Number(n || 0).toLocaleString('vi-VN'); }
function hl(text, tus) {
  var a = Array.from(String(text || '')), n = a.map(coBan).join(''), dau = new Array(a.length).fill(false);
  (tus || []).forEach(function (t) { if (!t) return; var i = n.indexOf(t); while (i >= 0) { for (var k = i; k < i + t.length; k++) dau[k] = true; i = n.indexOf(t, i + t.length); } });
  var h = '', i = 0;
  while (i < a.length) { var j = i; while (j < a.length && dau[j] === dau[i]) j++; var p = esc(a.slice(i, j).join('')); h += dau[i] ? '<mark>' + p + '</mark>' : p; i = j; }
  return h;
}
var IC = {
  chep: '<svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a1 1 0 0 1 1-1h9"/></svg>',
  da: '<svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 5 5 9-10"/></svg>',
  mat: '<svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>',
  mo: '<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M14 4h6v6M20 4l-8 8M10 6H5v13h13v-5"/></svg>',
  mui: '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="m9 6 6 6-6 6"/></svg>',
  link: '<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1"/><path d="M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1"/></svg>',
  thu: '<svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"><path d="M3 6h7l2 2h9v11H3z"/></svg>'
};
/** Nút sao chép cạnh một trường: data-chep giữ khoá, giá trị lấy từ bảng CHEP lúc vẽ. */
var CHEP = {};
function nutChep(khoa, gt) {
  if (!gt || gt === '—') return '';
  CHEP[khoa] = gt;
  var da = S.chepK === khoa;
  return '<button type="button" class="chep' + (da ? ' da' : '') + '" data-chep="' + esc(khoa) + '" title="Sao chép" aria-label="Sao chép">' + (da ? IC.da : IC.chep) + '</button>';
}
function dl(ds, tienTo) {
  return '<dl class="dl">' + ds.map(function (r, i) {
    var gt = r[1] || '—';
    return '<dt>' + esc(r[0]) + '</dt><dd><span>' + esc(gt) + '</span>' + nutChep(tienTo + i, gt === '—' ? '' : gt) + '</dd>';
  }).join('') + '</dl>';
}
function layTruong(d, k) {
  return k === 'so' ? d.so : k === 'trich' ? d.trich : k === 'cq' ? d.cq : k === 'doiTac' ? d.doiTac : k === 'hoSo' ? d.hoSo : k === 'file' ? d.file
    : [d.so, d.trich, d.cq, d.doiTac, d.loai, d.hoSo, d.file].join(' ');
}

/* ---------- tải dữ liệu ---------- */
var MA_PHONG = {};
Object.keys(CAU_HINH.PHONG).forEach(function (p) { MA_PHONG[p] = p.toLowerCase(); });
$('#chonCty').innerHTML = CAU_HINH.DON_VI.map(function (c) { return '<option value="' + esc(c) + '">' + esc(c) + '</option>'; }).join('');
$('#chonPhong').innerHTML = '<option value="tat">Tất cả</option>' + Object.keys(CAU_HINH.PHONG).map(function (p) { return '<option value="' + esc(p) + '">' + esc(CAU_HINH.PHONG[p]) + '</option>'; }).join('');
if (CAU_HINH.DON_VI.length < 2) $('#chonCty').closest('label').hidden = true;
var DA_TAI = {}, DANG_TAI = '';                      // phòng đã tải trong lần mở này; phòng đang chờ
try { var luuPv = (localStorage.getItem('vtm_tc2_pham_vi') || '').split('|'); if (CAU_HINH.DON_VI.indexOf(luuPv[0]) >= 0 && (MA_PHONG[luuPv[1]] || luuPv[1] === 'tat')) { S.cty = luuPv[0]; S.pb = luuPv[1]; } } catch (e) {}
/** Tải (hoặc lấy lại) dữ liệu của công ty · phòng đang chọn rồi vẽ. Phòng "Tất cả" = ghép dữ liệu các phòng của công ty đó. */
function nap() {
  var cty = S.cty, tat = S.pb === 'tat', phong = tat ? Object.keys(MA_PHONG) : [S.pb];
  var khoa = cty + '|' + S.pb, ten = ghepDonVi(tat ? 'tất cả phòng' : S.pb, cty);
  $('#chonCty').value = S.cty; $('#chonPhong').value = S.pb;
  try { localStorage.setItem('vtm_tc2_pham_vi', khoa); } catch (e) {}
  DANG_TAI = khoa;
  var baoCho = function (h) { DOCS = []; BO = {}; $('#than').innerHTML = '<tr><td colspan="12"><div class="dang-tai" id="dangTai">' + h + '</div></td></tr>'; $('#rong').hidden = true; $('#moTa').textContent = ''; $('#phamVi').textContent = ''; $('#cotPhai').innerHTML = ''; $('#goiYTim').hidden = true; };
  // mỗi phòng tải và nhớ riêng: đổi qua lại giữa 1 phòng và tất cả không phải tải lại phần đã có
  var xong = function () { if (DANG_TAI !== khoa) return; DANG_TAI = ''; BO = {}; dung([].concat.apply([], phong.map(function (p) { return DA_TAI[cty + '|' + p]; }))); ve(); moLinkCho(); };
  var thieu = phong.filter(function (p) { return !DA_TAI[cty + '|' + p]; });
  if (!thieu.length) return xong();
  baoCho('Đang tải dữ liệu ' + esc(ten) + '…');
  Promise.all(thieu.map(function (p) {
    return fetch(MAY_CHU + '/api/exec?action=taiPhong&phamVi=' + encodeURIComponent(cty.toLowerCase() + '.' + MA_PHONG[p]))
      .then(function (r) { return r.json(); }).then(function (j) { if (!j.ok) throw new Error(p + ': ' + (j.loi || 'API lỗi')); DA_TAI[cty + '|' + p] = doiBang(j.data, cty, p); });
  })).then(xong).catch(function (e) { if (DANG_TAI === khoa) baoCho('Không tải được dữ liệu ' + esc(ten) + ': ' + esc(e.message) + ' · <button type="button" class="lk" onclick="nap()">Thử lại</button>'); });
}
function doiPhamVi() { CHO_MO = null;   // tự đổi phạm vi: bỏ link đang chờ mở
 
  S.nam = ''; S.loai = []; S.nc = NC_RONG(); S.cot = COT_RONG(); S.sel = null; S.ct = null; S.xn = null; S.boCt = null; S.nhap = null; S.mo = {};
  document.querySelectorAll('[data-cot]').forEach(function (o) { o.value = ''; });
  datTrang1(); document.body.classList.remove('co-phai'); nap();
}
/** Bảng gọn của API (tên cột + mảng dòng) -> đối tượng cho dung(). */
function doiBang(d, cty, pb) {
  if (d.taiLen) { Object.assign(TAI_LEN.file, d.taiLen.file); Object.assign(TAI_LEN.thuMuc, d.taiLen.thuMuc); }
  return d.ds.map(function (v) {
    var r = {}; d.cot.forEach(function (t, i) { r[t] = v[i]; });
    r.nam = r.nam ? String(r.nam) : ''; r.ngay = r.ngayIso || r.nam; r.tien = r.tienSo ? { so: r.tienSo } : null; r.phong = pb; r.congTy = cty;
    return r;
  });
}
function pbMacDinh() { return Object.keys(CAU_HINH.PHONG)[0]; }
function dung(ds) {
  var daCo = {};
  DOCS = ds.filter(function (r) { if (daCo[r.id]) return false; daCo[r.id] = 1; return true; }).map(function (r, i) {
    return { id: r.id, loai: r.loai || '(chưa rõ loại)', so: sach(r.soKyHieu), ngayIso: r.ngayIso || '', nam: r.nam || '', ngayGoc: r.ngay || '',
      trich: r.trichYeu || r.tenFile || '(không có trích yếu)', cq: sach(r.coQuan), doiTac: sach(r.doiTacB), gia: r.giaTri && r.giaTri !== 'N/A' ? r.giaTri : '',
      coTien: !!(r.tien && r.tien.so), tienSo: (r.tien && r.tien.so) || 0, soTrang: Number(r.soTrang) || 0, tongTrangFile: r.tongTrangFile || 0, trangTu: r.trangTu || 0, trangDen: r.trangDen || 0, file: r.tenFile || '', driveId: r.driveId || r.id, hoSo: r.tenHoSo || '', thung: r.thung || '',
      phong: r.phong || pbMacDinh(), cty: r.congTy || CAU_HINH.DON_VI[0], hs: '', loai1Ai: r.loai1 || '' };
  });
  DOCS.forEach(function (d) { d._scan = khoaScan(d.cty, d.phong, d.file, d.trangTu, d.driveId); });
  TEP = null;
  var dem = {};
  DOCS.forEach(function (d) { if (d.hoSo) { var k = d.hoSo + '|' + d.thung + '|' + d.phong; (dem[k] = dem[k] || []).push(d); } });
  Object.keys(dem).forEach(function (k) {
    var ds2 = dem[k];
    if (ds2.length < 2) return;
    ds2.sort(soScan);
    var ngs = ds2.map(khoaNgay).filter(Boolean).sort();
    BO[k] = { ma: k, ten: ds2[0].hoSo, thung: ds2[0].thung, ds: ds2, soTrang: ds2.reduce(function (s, d) { return s + d.soTrang; }, 0), ngayTu: ngs[0] || '', ngayDen: ngs[ngs.length - 1] || '' };
    ds2.forEach(function (d) { d.hs = k; }); BO[k].nFile = new Set(ds2.map(function (d) { return d.driveId; })).size;
  });
  gopTen('cq'); gopTen('doiTac');
  var m = {};
  DOCS.forEach(function (d) { d.loai1 = d.loai1Ai || phanLoai(d.loai); m[d.loai1] = (m[d.loai1] || 0) + 1; });
  LOAI_DS = Object.keys(m).sort(function (a, b) { return m[b] - m[a]; });
  var nams = Array.from(new Set(DOCS.map(function (d) { return d.nam; }).filter(Boolean))).sort().reverse();
  $('#chonNam').innerHTML = '<option value="">Tất cả các năm</option>' + nams.map(function (n) { return '<option value="' + n + '">' + n + '</option>'; }).join('');
  // chữ đã chuẩn hoá theo từng trường (tìm nhanh, chấm điểm liên quan) + từ điển từ để gợi ý "có phải bạn muốn tìm"
  // chữ đã chuẩn hoá để tìm (tốn ~1 giây với cả công ty): dựng ngầm từng phần sau khi bảng đã hiện; gõ tìm trước khi xong thì làm nốt ngay
  TU_DIEN = null; CHU = { ds: DOCS, den: 0 }; NHO_CHUAN = new Map();
  setTimeout(dungChuNgam, 50);
  // danh sách gợi ý (giá trị khác nhau + số văn bản + chữ đã chuẩn hoá): gõ không phải quét lại cả kho
  var gom = function (lay) { var m = {}; DOCS.forEach(function (d) { var v = lay(d); if (v) m[v] = (m[v] || 0) + 1; }); return Object.keys(m).map(function (v) { return { v: v, n: m[v], c: chuan(v) }; }); };
  GY_DS = { cq: gom(function (d) { return d.cq; }), doiTac: gom(function (d) { return d.doiTac; }), loai1: gom(function (d) { return d.loai1; }),
    bo: Object.keys(BO).map(function (k) { return { k: k, c: chuan(BO[k].ten) }; }) };
  var boDau = Object.keys(BO)[0];
  S.sel = boDau ? 'bo:' + boDau : (DOCS[0] && DOCS[0].id);
}

var CHU = { ds: null, den: 0 };
function dungChu(den) {
  if (CHU.ds !== DOCS) CHU = { ds: DOCS, den: 0 };
  for (var i = CHU.den, het = Math.min(den, DOCS.length); i < het; i++) {
    var d = DOCS[i];
    var c = d._c = { so: chuan(d.so), trich: chuan(d.trich), loai: chuanNho(d.loai + ' ' + d.loai1), cq: chuanNho(d.cq + ' ' + (d.cqGoc || '')), doiTac: chuanNho(d.doiTac + ' ' + (d.doiTacGoc || '')), hoSo: chuanNho(d.hoSo), file: chuan(d.file) };
    d._all = c.so + ' | ' + c.trich + ' | ' + c.loai + ' | ' + c.cq + ' | ' + c.doiTac + ' | ' + c.hoSo + ' | ' + c.file;   // cùng thứ tự DIEM_TRUONG
  }
  CHU.den = Math.max(CHU.den, Math.min(den, DOCS.length));
  if (CHU.den >= DOCS.length) NHO_CHUAN = new Map();
}
/** Chắc chắn mọi văn bản đã có chữ để tìm. */
function duChu() { if (CHU.ds !== DOCS || CHU.den < DOCS.length) dungChu(DOCS.length); }
function dungChuNgam() { if (CHU.ds === DOCS && CHU.den >= DOCS.length) return; dungChu((CHU.ds === DOCS ? CHU.den : 0) + 12000); setTimeout(dungChuNgam, 0); }

/* ---------- thứ tự scan: tên file máy scan TIỀNTỐ_T<thùng>_<máy>_<ngày>_<số>.pdf ---------- */
function ngay8(s) {
  var a = +s.slice(0, 2), b = +s.slice(2, 4), y = s.slice(4), d = a, m = b;
  if (!/^(19|20)\d\d$/.test(y)) return '';
  if (b > 12 && a <= 12) { d = b; m = a; }
  if (m < 1 || m > 12 || d < 1 || d > 31) return '';
  return y + ('0' + m).slice(-2) + ('0' + d).slice(-2);
}
var NHO_SCAN = new Map();   // nhiều văn bản chung 1 file: đọc tên file một lần
function docTenScan(ten) { var r = NHO_SCAN.get(ten); if (r === undefined) { r = docTenScan0(ten); NHO_SCAN.set(ten, r); } return r; }
function docTenScan0(ten) {
  var p = String(ten || '').replace(/\.pdf$/i, '').replace(/\.pdf$/i, '').replace(/`/g, '').replace(/^cut_\d+_\d+_/i, '').split(/[_\-\s]+/).filter(Boolean);
  if (p.length < 2 || !/^\d{1,6}$/.test(p[p.length - 1])) return null;
  var stt = +p.pop(), i = 0, tien = [], thung = '', may = '', ngay = '', m, j = p.length - 1;
  // mã đứng trước thùng có lẫn số ("TC-HS24-25-TLHH -T01_002_03272026_0021", "TC_HSL1314_T06_…"): có T<thùng> rồi toàn số thì mọi thứ trước nó là mã
  while (j > 0 && !/^t\d{1,3}$/i.test(p[j])) j--;
  if (j > 0 && j < p.length - 1 && /^[a-z]/i.test(p[0]) && p.slice(j + 1).every(function (x) { return /^\d+$/.test(x); })) while (i < j) tien.push(p[i++].toUpperCase());
  while (i < p.length && /^[a-z]+$/i.test(p[i]) && !/^t\d+$/i.test(p[i])) tien.push(p[i++].toUpperCase());
  if (i < p.length && /^[a-z]+\d+$/i.test(p[i]) && !/^t\d{1,3}$/i.test(p[i])) { m = /^([a-z]+)(\d+)$/i.exec(p[i]); tien.push(m[1].toUpperCase()); p[i] = m[2]; }
  if (!tien.length) return null;
  if (i < p.length && /^t\d+$/i.test(p[i])) thung = p[i++].slice(1);
  for (; i < p.length; i++) {
    var s = p[i];
    if (!/^\d+$/.test(s)) return null;
    if (s.length === 8 && !ngay && ngay8(s)) ngay = ngay8(s);
    else if (s.length === 11 && !may && !ngay && ngay8(s.slice(3))) { may = s.slice(0, 3); ngay = ngay8(s.slice(3)); }
    else if (s.length === 10 && !may && !ngay && ngay8(s.slice(2))) { may = s.slice(0, 2); ngay = ngay8(s.slice(2)); }
    else if (s.length <= 3 && !may && !ngay) may = s;
    else return null;
  }
  return { tienTo: tien.join('_'), thung: thung, may: may, ngay: ngay, stt: stt };
}
function dem0(s, n) { s = String(s); while (s.length < n) s = '0' + s; return s.slice(-n); }
/* File tên tự đặt (không theo mẫu máy scan): lúc tải lên + thư mục, nếu máy chủ gửi kèm dữ liệu phòng (taiLen). { file: { driveId: [giây, mã thư mục] }, thuMuc: { mã: tên } } */
var TAI_LEN = { file: {}, thuMuc: {} };
function khoaScan(cty, phong, ten, trangTu, driveId) {
  var dv = cty + '|' + phong, t = docTenScan(ten);
  if (!t) {   // gom theo thư mục Drive, trong thư mục theo lúc tải lên; chưa biết ngày thì sau cùng, theo tên
    var l = TAI_LEN.file[driveId];
    return '1|' + dv + '|' + (l ? '0|' + (TAI_LEN.thuMuc[l[1]] || '').toLowerCase() + '|' + l[1] + '|' + dem0(l[0], 10) : '1') + '|' + String(ten || '').toLowerCase() + '|' + dem0(trangTu || 0, 5);
  }
  return '0|' + dv + '|' + t.tienTo + '|' + dem0(t.thung || 0, 5) + '|' + dem0(t.may || 0, 3) + '|' + (t.ngay || '00000000') + '|' + dem0(t.stt, 6) + '|' + dem0(trangTu || 0, 5);
}
function soScan(a, b) { return a._scan < b._scan ? -1 : a._scan > b._scan ? 1 : 0; }
function gioVN(giay) { var t = new Date((giay + 7 * 3600) * 1000).toISOString(); return t.slice(8, 10) + '/' + t.slice(5, 7) + '/' + t.slice(0, 4) + ' ' + t.slice(11, 16); }
function moTaScan(ten, driveId) {
  var c = docTenScan(ten), l = !c && TAI_LEN.file[driveId];
  if (l) return 'tải lên ' + gioVN(l[0]) + (TAI_LEN.thuMuc[l[1]] ? ' · thư mục ' + TAI_LEN.thuMuc[l[1]] : '');
  if (!c) return 'tên file không theo mẫu máy scan';
  return [c.thung ? 'Thùng ' + c.thung : '', c.may ? 'máy ' + c.may : '', c.ngay ? 'scan ' + c.ngay.slice(6, 8) + '/' + c.ngay.slice(4, 6) + '/' + c.ngay.slice(0, 4) : '', 'số ' + c.stt].filter(Boolean).join(' · ');
}
/** Các file (đang tải) theo thứ tự scan: [{ id: driveId, ds: văn bản trong file }], viTri[driveId] = thứ tự. */
var TEP = null;
function dsTep() {
  if (TEP) return TEP;
  var ds = DOCS.slice().sort(soScan), tep = [], viTri = {};
  ds.forEach(function (d) { var k = d.driveId || d.id, cuoi = tep[tep.length - 1]; if (!cuoi || cuoi.id !== k) { viTri[k] = tep.length; tep.push({ id: k, ds: [d] }); } else cuoi.ds.push(d); });
  return (TEP = { tep: tep, viTri: viTri });
}
/** File scan liền trước / sau của các văn bản cho trước (1 văn bản hoặc cả bộ). */
function htmlLanCan(docs, n) {
  var T = dsTep(), k = docs.map(function (d) { return T.viTri[d.driveId || d.id]; }).filter(function (x) { return x !== undefined; });
  if (!k.length) return '<span style="color:var(--chu-3)">Không xác định được vị trí scan.</span>';
  var tu = Math.min.apply(null, k), den = Math.max.apply(null, k), nay = {}; docs.forEach(function (d) { nay[d.driveId || d.id] = 1; });
  var N = T.tep.length, lech = S.lcLech || 0, a = Math.max(0, Math.min(tu - n + lech, N - 1)), z = Math.min(N, Math.max(den + 1 + n + lech, a + 1)), coNay = a <= den && z > tu;
  var dong = function (t, la) {
    var d = t.ds[0], bo = d.hs ? BO[d.hs] : null;
    // file thuộc bộ hồ sơ: bấm mở chi tiết bộ; văn bản lẻ: mở chi tiết văn bản (giữ tab File scan)
    var mo = bo ? 'data-bo-ct="' + esc(d.hs) + '" data-bo-tab="scan"' : 'data-ct="' + esc(d.id) + '" data-tab-mo="scan"';
    return '<div class="lc-hang" data-tep="' + esc(t.id) + '"><button type="button" class="lc' + (la ? ' nay' : '') + '" ' + mo + (la ? ' aria-current="true"' : '') + '><span class="lc-tep">' + esc(d.file || '—') + '<small>' + esc(moTaScan(d.file, d.driveId)) + '</small></span>' +
      '<span class="lc-nd"><b>' + esc(d.loai + (d.so ? ' ' + d.so : '')) + '</b> ' + esc(d.trich) + (bo ? '<small>Bộ: ' + esc(bo.ten) + '</small>' : '') + '</span><span class="lc-so">' + t.ds.length + ' văn bản' + (la ? '<br><b>đang xem</b>' : '') + '</span></button>' +
      '<button type="button" class="nut-icon lc-mat" data-xn="' + esc(d.id) + '" title="Xem nhanh file này" aria-label="Xem nhanh ' + esc(d.file || '') + '">' + IC.mat + '</button></div>';
  };
  var h = '<p class="lc-ghi">Theo thứ tự máy scan (thùng · máy · ngày scan · số thứ tự trong tên file; file tên tự đặt xếp sau cùng), trong phạm vi ' + esc(ghepDonVi(S.pb === 'tat' ? 'tất cả phòng' : 'phòng ' + S.pb, S.cty)) + ' đang tải. Bấm một file để xem chi tiết (file thuộc bộ hồ sơ thì mở chi tiết bộ, vẫn ở tab này).</p>';
  var truoc = T.tep.slice(a, Math.min(z, tu)), sau = T.tep.slice(Math.max(a, den + 1), z), ds = '';
  if (!truoc.length && coNay && a === 0) ds += '<div class="lc-ghi" style="text-align:center">Không có file nào trước.</div>';
  ds += truoc.map(function (t) { return dong(t); }).join('');
  if (coNay) {
    var bo = docs.length > 1 && docs[0].hs ? BO[docs[0].hs] : null;
    if (!bo) ds += T.tep.slice(Math.max(a, tu), Math.min(z, den + 1)).map(function (t) { return dong(t, nay[t.id]); }).join('');
    else {
      // bộ đang xem: khung nổi bật có thông tin bộ + đúng các file của bộ (file của bộ khác xen giữa thì chỉ báo số lượng)
      var cua = T.tep.slice(tu, den + 1).filter(function (t) { return nay[t.id]; }), khac = den - tu + 1 - cua.length;
      var hien = cua.length > 8 ? cua.slice(0, 4).map(function (t) { return dong(t, 1); }).join('') + '<div class="lc-moc">… thêm ' + (cua.length - 7) + ' file của bộ …</div>' + cua.slice(-3).map(function (t) { return dong(t, 1); }).join('')
        : cua.map(function (t) { return dong(t, 1); }).join('');
      ds += '<div class="lc-bo-nay"><div class="lc-bo-dau"><span class="nhan-bo">' + IC.thu + 'Bộ đang xem</span><b>' + esc(bo.ten) + '</b>' +
        '<span class="lc-bo-tt">' + [bo.ds.length + ' văn bản', cua.length + ' file', soVN(bo.soTrang) + ' trang', ngayBo(bo), bo.thung ? 'Thùng ' + bo.thung : ''].filter(Boolean).map(esc).join(' · ') + '</span>' +
        (khac > 0 ? '<small>Các file của bộ nằm từ vị trí scan ' + soVN(tu + 1) + ' đến ' + soVN(den + 1) + '; xen giữa có ' + soVN(khac) + ' file thuộc hồ sơ khác (không hiện ở đây).</small>' : '') + '</div>' + hien + '</div>';
    }
  }
  ds += sau.map(function (t) { return dong(t); }).join('');
  if (!sau.length && coNay && z >= N) ds += '<div class="lc-ghi" style="text-align:center">Không có file nào sau.</div>';
  var nut = function (du, chu, tat, chinh) { return '<button type="button" class="nut' + (chinh ? ' chinh' : '') + '" ' + du + (tat ? ' disabled' : '') + '>' + chu + '</button>'; };
  var pt = '<div class="pt-lc">' + nut('data-lc-lech="' + (lech - 20) + '"', '‹ 20 file trước', a <= 0) +
    '<span>File ' + soVN(a + 1) + '–' + soVN(z) + ' / ' + soVN(N) + (coNay ? '' : ' · <b>đang ở ' + (lech < 0 ? 'phía trước' : 'phía sau') + ' file đang xem</b>') + '</span>' +
    (lech ? nut('data-lc-lech="0"', 'Về file đang xem', false, true) : '') + nut('data-lc-lech="' + (lech + 20) + '"', '20 file sau ›', z >= N) + '</div>';
  return h + '<div class="ds-lc cuon">' + ds + '</div>' + pt;
}
/* ---------- bộ hồ sơ có thể liên quan (trong phạm vi đang tải): tên giống, cùng đối tác / cơ quan, gần ngày, cùng thùng ---------- */
var DF_BO = null, DF_BO_CUA = null;
function tuTen(t) { return chuan(t).split(/[^a-z0-9]+/).filter(function (w) { return w.length >= 2; }); }
/** Tên chính đơn vị mình (khai ở cauhinh.js) không tính là "cùng đối tác / cơ quan". */
var TEN_MINH = null;
function laMinh(t) { TEN_MINH = TEN_MINH || (CAU_HINH.TEN_MINH || []).map(khoaTen); return TEN_MINH.indexOf(khoaTen(t || '')) >= 0; }
function ngayMs(k) { return /^\d{4}-\d\d-\d\d$/.test(k || '') && !/-00/.test(k) ? Date.parse(k) : NaN; }
function htmlLienQuan(ten, docs, boMa) {
  if (DF_BO_CUA !== BO) { DF_BO = {}; DF_BO_CUA = BO; Object.keys(BO).forEach(function (k) { var b = BO[k]; b._tu = Array.from(new Set(tuTen(b.ten))); b._tu.forEach(function (w) { DF_BO[w] = (DF_BO[w] || 0) + 1; }); }); }
  var nBo = Object.keys(BO).length || 1, idf = function (w) { return Math.log(1 + nBo / ((DF_BO[w] || 0) + 1)); };
  var tus = Array.from(new Set(tuTen(ten))), tong = tus.reduce(function (s, w) { return s + idf(w); }, 0) || 1;
  var dt = {}, cq = {}, thung = docs[0] && docs[0].thung, ngs = docs.map(khoaNgay).map(ngayMs).filter(function (x) { return !isNaN(x); });
  docs.forEach(function (d) { if (d.doiTac && !laMinh(d.doiTac)) dt[d.doiTac] = 1; if (d.cq && !laMinh(d.cq)) cq[d.cq] = 1; });
  var a1 = ngs.length ? Math.min.apply(null, ngs) : NaN, a2 = ngs.length ? Math.max.apply(null, ngs) : NaN, ra = [];
  Object.keys(BO).forEach(function (k) {
    if (k === boMa) return;
    var b = BO[k], ly = [], diem = 0, set = {};
    b._tu.forEach(function (w) { set[w] = 1; });
    var g = tus.reduce(function (s, w) { return s + (set[w] ? idf(w) : 0); }, 0) / tong;
    if (g >= 0.35) ly.push('tên hồ sơ giống');
    diem += g;
    if (b.ds.some(function (d) { return d.doiTac && dt[d.doiTac]; })) { diem += 0.4; ly.push('cùng đối tác'); }
    else if (b.ds.some(function (d) { return d.cq && cq[d.cq]; })) { diem += 0.15; ly.push('cùng cơ quan'); }
    var b1 = ngayMs(b.ngayTu), b2 = ngayMs(b.ngayDen);
    if (!isNaN(a1) && !isNaN(b1)) { var cach = Math.max(0, Math.max(a1, b1) - Math.min(a2, isNaN(b2) ? b1 : b2)) / 864e5; if (cach <= 60) { diem += 0.25; ly.push(cach < 1 ? 'cùng thời gian' : 'cách ' + Math.round(cach) + ' ngày'); } }
    if (thung && b.thung === thung) { diem += 0.15; ly.push('cùng thùng ' + thung); }
    if (ly.length && diem >= 0.4) ra.push({ b: b, diem: diem, ly: ly.join(', ') });
  });
  ra.sort(function (x, y) { return y.diem - x.diem; });
  if (!ra.length) return '<span style="color:var(--chu-3)">Chưa thấy bộ hồ sơ nào có thể liên quan trong phạm vi đang tải.</span>';
  ra = ra.slice(0, 60);
  var co = 10, soTr = Math.ceil(ra.length / co), tr = Math.min(S.lqTrang || 0, soTr - 1);
  var nutQ = function (t, chu, tat) { return '<button type="button" class="nut" data-lq-trang="' + t + '"' + (tat ? ' disabled' : '') + '>' + chu + '</button>'; };
  var ptQ = soTr <= 1 ? '' : '<div class="pt-lc">' + nutQ(tr - 1, '‹ Trước', tr <= 0) + '<span>Trang ' + (tr + 1) + ' / ' + soTr + ' · ' + (tr * co + 1) + '–' + Math.min(ra.length, (tr + 1) * co) + ' / ' + ra.length + ' bộ</span>' + nutQ(tr + 1, 'Sau ›', tr >= soTr - 1) + '</div>';
  return '<p class="lc-ghi">Gợi ý trong phạm vi ' + esc(ghepDonVi(S.pb === 'tat' ? 'tất cả phòng' : 'phòng ' + S.pb, S.cty)) + ' đang tải: tên hồ sơ giống, cùng đối tác / cơ quan, gần thời gian, cùng thùng. Chỉ là gợi ý, cần tự kiểm lại.</p><div class="ds-lc cuon">' +
    ra.slice(tr * co, (tr + 1) * co).map(function (x) { var b = x.b; return '<button type="button" class="lc" data-bo-ct="' + esc(b.ma) + '" data-bo-tab="tt"><span class="lc-nd"><b>' + esc(b.ten) + '</b><small>' + esc(['Thùng ' + (b.thung || '—'), b.ds.length + ' văn bản', b.nFile + ' file', ngayBo(b), khac(b, 'doiTac')[0] || ''].filter(Boolean).join(' · ')) + '</small></span><span class="lc-ly">' + esc(x.ly) + '</span></button>'; }).join('') + '</div>' + ptQ;
}

/* ---------- chuẩn hoá: loại cấp 1, tên cơ quan / đối tác ---------- */
/** Loại cấp 1 suy từ tên loại tự do. Thứ tự quan trọng: luật cụ thể đứng trước ("biên bản thương thảo hợp đồng" là Biên bản, không phải Hợp đồng). */
var LUAT_LOAI = [
  ['Thanh lý hợp đồng', /thanh ly|liquidation/], ['Phụ lục hợp đồng', /phu luc|annex|appendix|addendum/],
  ['Packing list', /packing/], ['Chứng nhận xuất xứ, kiểm dịch', /xuat xu|kiem dich|origin|phytosanitary|fumigation/],
  ['Chứng từ vận chuyển', /van don|bill of lading|shipping|van chuyen|airway|booking|truck bill/], ['Phiếu cân', /can trong luong|phieu can|weigh/],
  ['Hồ sơ quyết toán', /quyet toan|settlement/], ['Biên bản', /bien ban|minutes|vehicle check|record of/],
  ['Thư bảo lãnh', /bao lanh|guarantee/], ['Đơn đặt hàng', /don dat hang|purchase order|^po\b/],
  ['Hồ sơ dự thầu, báo giá', /du thau|nhan thau|bao gia|quotation|offer|bid\b|proforma/], ['Hồ sơ mời thầu', /moi thau|ho so yeu cau|chi dan nha thau/],
  ['Hợp đồng', /hop dong|contract|agreement/], ['Hoá đơn', /hoa don|invoice/],
  ['Phiếu chi', /phieu chi|payment voucher/], ['Phiếu thu', /phieu thu|receipt voucher/], ['Giấy thanh toán tiền tạm ứng', /tam ung|advance/],
  ['Phiếu nhập kho', /nhap kho|goods received|receiving/], ['Phiếu xuất kho', /xuat kho|delivery note|goods issue/],
  ['Phiếu kế toán', /phieu ke toan/], ['Chứng từ ngân hàng', /uy nhiem chi|giay bao no|giay bao co|sao ke|ngan hang|bank|remittance/],
  ['Bảng chấm công', /cham cong|timesheet/], ['Bảng thanh toán', /bang thanh toan|thanh toan luong|bang luong|payroll/],
  ['Phiếu cân', /phieu can|weigh/], ['Tờ khai', /to khai|declaration/],
  ['Nghị quyết', /nghi quyet|resolution/], ['Quyết định', /quyet dinh|decision/], ['Quy chế, quy định', /quy che|quy dinh|noi quy|regulation|policy/],
  ['Tờ trình', /to trinh|phieu trinh|submission/], ['Thông báo', /thong bao|notice|notification|announcement/], ['Kế hoạch', /ke hoach|plan\b|schedule/],
  ['Báo cáo', /bao cao|report|tham dinh|danh gia/], ['Hướng dẫn', /huong dan|guideline|instruction/], ['Giấy mời', /giay moi|thu moi|invitation/],
  ['Giấy uỷ quyền, giới thiệu', /uy quyen|gioi thieu|authoriz|power of attorney/], ['Thoả thuận, ghi nhớ', /thoa thuan|ghi nho|memorandum|mou\b/],
  ['Cam kết', /cam ket|commitment|undertaking/], ['Giấy khám sức khoẻ', /suc khoe|medical|health/], ['Giấy phép lao động', /giay phep lao dong|work permit/],
  ['Hồ sơ cá nhân', /ly lich|ho so ca nhan|curriculum|\bcv\b|resume/], ['Văn bản pháp luật', /nghi dinh|thong tu|\bluat\b|decree|sub-decree|prakas|law\b/],
  ['Giấy chứng nhận, giấy phép', /chung nhan|giay phep|certificate|license|licence|permit/], ['Kiểm kê', /kiem ke|inventory/],
  ['Dự toán', /du toan|estimate|boq|khoi luong/], ['Bản vẽ, hồ sơ thiết kế', /ban ve|thiet ke|drawing|design/], ['Hồ sơ hoàn công', /hoan cong|as-built/],
  ['Nhật ký', /nhat ky|diary|log ?book/], ['Kết quả thí nghiệm, kiểm nghiệm', /thi nghiem|kiem nghiem|test|analysis|phan tich/],
  ['Hồ sơ dự án đầu tư', /du an|chu truong dau tu|bao cao kinh te|feasibility/], ['Lệnh', /^lenh|\blenh khoi cong|lenh dieu/],
  ['Danh sách', /danh sach|list\b/], ['Bảng kê', /bang ke|bieu chi tiet|danh muc|statement/], ['Bảng tổng hợp', /tong hop|summary/], ['Sổ kế toán', /^so (cai|chi tiet|nhat ky)|ledger/],
  ['Giấy đề nghị', /de nghi|de xuat|yeu cau|request|proposal|requisition/], ['Đơn', /^don\b|don xin|application/],
  ['Phiếu gửi, phiếu chuyển', /phieu gui|phieu chuyen|transmittal/], ['Giấy biên nhận, xác nhận', /bien nhan|xac nhan|receipt|confirmation|acknowledg/],
  ['Lịch, giấy công tác', /lich |cong tac|travel/], ['Phiếu khảo sát, lấy ý kiến', /khao sat|lay y kien|survey/], ['Công văn', /cong van|phuc dap|letter|v\/v/]
];
var NHO_LOAI = {};
function phanLoai(t) {
  if (NHO_LOAI[t] !== undefined) return NHO_LOAI[t];
  var c = chuan(t), r = 'Khác';
  for (var i = 0; i < LUAT_LOAI.length; i++) if (LUAT_LOAI[i][1].test(c)) { r = LUAT_LOAI[i][0]; break; }
  return (NHO_LOAI[t] = r);
}
/** Gộp các cách viết của cùng một tên (hoa/thường, dấu chấm phẩy, "Co., Ltd") về cách viết hay gặp nhất; tên cố định khai ở cauhinh.js. */
var TEN_CO_DINH = CAU_HINH.TEN_CO_DINH || [];
var NHO_KHOA_TEN = new Map();
function khoaTen(s) { var r = NHO_KHOA_TEN.get(s); if (r === undefined) { r = khoaTen0(s); NHO_KHOA_TEN.set(s, r); } return r; }
function khoaTen0(s) { return chuan(s).replace(/[^a-z0-9]/g, '').replace(/congtytnhh|congty|company|limited|coltd|ltd|cojsc|jsc/g, ''); }
function gopTen(truong) {
  var dem = {}, chon = {};
  DOCS.forEach(function (d) { var v = d[truong]; if (!v) return; var k = khoaTen(v) || v; (dem[k] = dem[k] || {})[v] = (dem[k][v] || 0) + 1; });
  Object.keys(dem).forEach(function (k) {
    var co = TEN_CO_DINH.find(function (x) { return x[0].test(k) && !/nhamay|nongtruong|congdoan|chibo|dangu|hoidongquantri|hdqt|bankiemsoat/.test(k); });
    chon[k] = co ? co[1] : Object.keys(dem[k]).sort(function (a, b) { return dem[k][b] - dem[k][a]; })[0];
  });
  DOCS.forEach(function (d) { var v = d[truong]; if (v) { d[truong + 'Goc'] = v; d[truong] = chon[khoaTen(v) || v]; } });
}

/* ---------- lọc ---------- */
function hienKhoa(k) { return /-00/.test(k) ? k.slice(0, 4) : ngayVN(k); }
function ngayBo(b) { return !b.ngayTu ? '—' : b.ngayTu === b.ngayDen ? hienKhoa(b.ngayTu) : hienKhoa(b.ngayTu) + ' – ' + hienKhoa(b.ngayDen); }
function quaLoc(d, nc, kieu, bo) {
  var nam = nc.nam !== undefined ? nc.nam : S.nam, loai = nc.loai || S.loai;
  return (!nam || String(d.nam) === nam) && (bo === 'loai' || !loai.length || loai.indexOf(d.loai1) >= 0)
    && (bo === 'loai2' || !nc.loai2 || !nc.loai2.length || nc.loai2.indexOf(d.loai) >= 0)
    && (bo === 'kieu' || kieu === 'tat' || (kieu === 'le' ? !d.hs : !!d.hs))
    && (bo === 'phong' || !nc.phong.length || nc.phong.indexOf(d.phong) >= 0)
    && (!nc.tuNgay || (d.ngayIso && d.ngayIso >= nc.tuNgay)) && (!nc.denNgay || (d.ngayIso && d.ngayIso <= nc.denNgay))
    && (!nc.tien || (nc.tien === 'co' ? d.coTien : !d.coTien)) && (bo === 'cq' || !nc.cq.length || nc.cq.indexOf(d.cq) >= 0)
    && (!nc.doiTac || chuan(d.doiTac).indexOf(chuan(nc.doiTac)) >= 0) && (!nc.coSo || (nc.coSo === 'co' ? !!d.so : !d.so));
}
function quaCot(d) {
  for (var k in S.cot) { var v = S.cot[k], c = COT_MAP[k]; if (v && c && c.gt && chuan(c.gt(d)).indexOf(chuan(v)) < 0) return false; }
  return true;
}
/* ---------- bộ máy tìm: viết tắt, "cụm", -loại trừ, năm / tháng, chấm điểm liên quan ---------- */
var TU_DIEN = null, KQ_P = {};
/** Từ điển từ (để gợi ý "có phải bạn muốn tìm"): chỉ dựng khi cần lần đầu. */
function tuDien() {
  if (TU_DIEN) return TU_DIEN;
  duChu();
  TU_DIEN = {};
  DOCS.forEach(function (d) {
    (d._c.trich + ' ' + d._c.loai + ' ' + d._c.cq + ' ' + d._c.doiTac + ' ' + d._c.hoSo).split(/[^a-z0-9]+/).forEach(function (w) { if (w.length >= 2 && !/^\d+$/.test(w)) TU_DIEN[w] = (TU_DIEN[w] || 0) + 1; });
  });
  return TU_DIEN;
}
var VIET_TAT = { hd: 'hop dong', qd: 'quyet dinh', tt: 'to trinh', bb: 'bien ban', cv: 'cong van', tb: 'thong bao', kh: 'ke hoach', bc: 'bao cao',
  pl: 'phu luc', tl: 'thanh ly', nt: 'nghiem thu', hsmt: 'ho so moi thau', pxk: 'phieu xuat kho', pnk: 'phieu nhap kho', gm: 'giay moi', ttr: 'to trinh' };
var VIET_TAT_TEN = { hd: 'hợp đồng', qd: 'quyết định', tt: 'tờ trình', bb: 'biên bản', cv: 'công văn', tb: 'thông báo', kh: 'kế hoạch', bc: 'báo cáo',
  pl: 'phụ lục', tl: 'thanh lý', nt: 'nghiệm thu', hsmt: 'hồ sơ mời thầu', pxk: 'phiếu xuất kho', pnk: 'phiếu nhập kho', gm: 'giấy mời', ttr: 'tờ trình' };
var DIEM_TRUONG = [['so', 8], ['trich', 5], ['loai', 4], ['cq', 3], ['doiTac', 3], ['hoSo', 2], ['file', 1]];
var TEN_TRUONG = { so: 'số hiệu', trich: 'trích yếu', loai: 'loại văn bản', cq: 'cơ quan', doiTac: 'đối tác', hoSo: 'tên hồ sơ', file: 'tên file' };
function phanTich(q) {
  var c = chuan(q), cum = [], tru = [], tu = [], nam = '', thang = '';
  c = c.replace(/"([^"]*)"?/g, function (_, x) { if (x.trim()) cum.push(x.trim()); return ' '; });
  var bat = [];
  c.split(/\s+/).filter(Boolean).forEach(function (t) {
    var m;
    if (t[0] === '-' && t.length > 1) tru.push(t.slice(1));
    else if (t[0] === '+' && t.length > 1) { tu.push(t.slice(1)); bat.push(t.slice(1)); }
    else if (t === '+') return;
    else if (/^(19|20)\d\d$/.test(t)) nam = t;
    else if ((m = t.match(/^(\d{1,2})[\/.-]((?:19|20)\d\d)$/)) && +m[1] >= 1 && +m[1] <= 12) thang = m[2] + '-' + ('0' + m[1]).slice(-2);
    else tu.push(t);
  });
  return { q: c.replace(/\s+/g, ' ').trim(), tu: tu, cum: cum, tru: tru, bat: bat, cx: S.cx, nam: nam, thang: thang, rong: !tu.length && !cum.length && !tru.length && !nam && !thang };
}
/** Một từ khớp ô chữ: chứa nguyên từ, hoặc chứa dạng đầy đủ của từ viết tắt. */
function coTu(txt, t) { return txt.indexOf(t) >= 0 || (VIET_TAT[t] && txt.indexOf(VIET_TAT[t]) >= 0); }
/** +từ / Khớp chính xác: phải có đúng nguyên từ (hai bên không dính chữ / số), không đổi viết tắt. */
var NHO_NGUYEN = {};
function coNguyen(txt, t) {
  var r = NHO_NGUYEN[t] || (NHO_NGUYEN[t] = new RegExp('(^|[^a-z0-9])' + t.replace(/[.*+?^${}()|[\]\\\/]/g, '\\$&') + '(?![a-z0-9])'));
  return r.test(txt);
}
/** Chấm một văn bản: {ok, diem, khopO: các trường có khớp}. Tìm trong một trường thì chỉ xét trường đó. */
var KHONG_KHOP = { ok: false };
function chamDiem(d, P, truong) {
  // lọc nhanh: phần lớn văn bản không chứa từ khoá ở đâu cả, loại ngay bằng 1 lần tìm chuỗi trên chữ gộp sẵn của mọi trường
  if (truong === 'tat') {
    var a = d._all;
    for (var q = 0; q < P.tu.length; q++) { var w = P.tu[q]; if (a.indexOf(w) < 0 && !(VIET_TAT[w] && a.indexOf(VIET_TAT[w]) >= 0)) return KHONG_KHOP; }
    for (var q2 = 0; q2 < P.cum.length; q2++) if (a.indexOf(P.cum[q2]) < 0) return KHONG_KHOP;
  }
  var ds = truong === 'tat' ? DIEM_TRUONG : DIEM_TRUONG.filter(function (x) { return x[0] === truong; });
  var tat = truong === 'tat' ? d._all : ds.map(function (x) { return d._c[x[0]]; }).join(' | '), diem = 0, khopO = {};
  for (var i = 0; i < P.tu.length; i++) {
    var t = P.tu[i], tot = 0;
    var chat = P.cx || P.bat.indexOf(t) >= 0;
    ds.forEach(function (x) { if (chat ? coNguyen(d._c[x[0]], t) : coTu(d._c[x[0]], t)) { khopO[x[0]] = 1; tot = Math.max(tot, x[1]); } });
    if (!tot) return { ok: false };
    diem += tot;
  }
  for (var j = 0; j < P.cum.length; j++) {
    var c = P.cum[j], tc = 0;
    ds.forEach(function (x) { if (d._c[x[0]].indexOf(c) >= 0) { khopO[x[0]] = 1; tc = Math.max(tc, x[1]); } });
    if (!tc) return { ok: false };
    diem += tc * 2;
  }
  if (P.tru.some(function (t) { return coTu(tat, t); })) return { ok: false };
  if (P.nam && String(d.nam) !== P.nam && tat.indexOf(P.nam) < 0) return { ok: false };
  if (P.thang && (d.ngayIso || '').slice(0, 7) !== P.thang && tat.indexOf(P.thang) < 0) return { ok: false };
  // thưởng: số hiệu trùng / bắt đầu bằng cả cụm gõ vào, trích yếu chứa nguyên cụm
  var nguyen = P.tu.concat(P.cum).join(' ');
  if (nguyen) {
    if (d._c.so && d._c.so === nguyen) diem += 60; else if (d._c.so.indexOf(nguyen) === 0) diem += 40; else if (d._c.so.indexOf(nguyen) > 0) diem += 20;
    if (P.tu.length + P.cum.length > 1 && d._c.trich.indexOf(nguyen) >= 0) diem += 15;
  }
  return { ok: true, diem: diem, khopO: Object.keys(khopO) };
}
function tuHighlight(P) { var t = P.tu.concat(P.cum); P.tu.forEach(function (x) { if (VIET_TAT[x]) t.push(VIET_TAT[x]); }); if (P.nam) t.push(P.nam); return t; }
/** Lọc theo từ khoá + lọc cột với một trạng thái cho trước (dùng cả để đếm thử khi gợi ý bỏ lọc). */
function locVoi(q, truong) {
  var P = phanTich(q);
  if (!P.rong) duChu();
  return DOCS.filter(function (d) {
    if (S.cty !== 'tat' && d.cty !== S.cty) return false;
    if (!quaCot(d)) return false;
    if (P.rong) { d._diem = 0; d._khopO = []; return true; }
    var r = chamDiem(d, P, truong); if (!r.ok) return false;
    d._diem = r.diem; d._khopO = r.khopO; return true;
  });
}
function tinh() {
  var P = phanTich(S.q), tus = tuHighlight(P);
  var coDuLieu = S.cty === 'tat' || DOCS.some(function (d) { return d.cty === S.cty; });
  if (S.sap === 'lq' && P.rong) { S.sap = 'ngay'; S.chieu = -1; }
  var khop = coDuLieu ? locVoi(S.q, S.truong) : [];
  var kq = khop.filter(function (d) { return quaLoc(d, S.nc, S.kieu, ''); }).sort(function (a, b) {
    var k = S.sap;
    if (k === 'lq') { var na = khoaNgay(a), nb = khoaNgay(b); return (b._diem - a._diem) || (nb > na ? 1 : nb < na ? -1 : 0); }
    if (k === 'scan') return soScan(a, b) * S.chieu;
    if (k === 'ngay') { var xa = khoaNgay(a), xb = khoaNgay(b); return (xa > xb ? 1 : xa < xb ? -1 : 0) * S.chieu; }   // chuỗi ISO: so thẳng, nhanh hơn localeCompare
    var c = COT_MAP[k] || COT_MAP.ngay, x = c.sap(a), y = c.sap(b);
    return (typeof x === 'number' ? x - y : String(x || '').localeCompare(String(y || ''))) * S.chieu;
  });
  KQ_P = P;
  var nhom = [], theoBo = {};
  kq.forEach(function (d) { if (!d.hs) return nhom.push({ vb: d }); if (!theoBo[d.hs]) nhom.push(theoBo[d.hs] = { hs: d.hs, con: [] }); theoBo[d.hs].con.push(d); });
  nhom.forEach(function (g) { if (g.con) g.con.sort(soScan); });
  KQ = { tus: tus, khop: khop, kq: kq, nhom: nhom, coDuLieu: coDuLieu };
}

/* ---------- vẽ ---------- */
/** Thẻ chi tiết bên phải chỉ hiện khi đã bấm một dòng văn bản hoặc bộ hồ sơ (màn rộng); màn nhỏ bấm dòng mở popup chi tiết. */
function boDangXem() { return typeof S.sel === 'string' && S.sel.indexOf('bo:') === 0 ? BO[S.sel.slice(3)] : null; }
function coPhai() { return !!S.moPhai && !manNho() && !!(boDangXem() || timDoc(S.sel)); }
/* Lọc + đếm theo loại tốn ~300 ms với hơn 100 nghìn văn bản: chỉ tính lại khi điều kiện lọc / sắp xếp / dữ liệu đổi.
   Bấm chọn dòng, mở popup, đổi trang… không đổi các thứ đó nên vẽ lại ngay. */
var KHONG_LOC = { sel: 1, moPhai: 1, ct: 1, xn: 1, boCt: 1, tab: 1, boTab: 1, lcLech: 1, lqTrang: 1, chepK: 1, mo: 1, trang: 1, nhap: 1 };
function khoaLoc() { var o = {}; for (var k in S) if (!KHONG_LOC[k]) o[k] = S[k]; return JSON.stringify(o); }
function ve() {
  if (DANG_TAI) return;
  var k = khoaLoc();
  if (k !== ve.khoa || ve.docs !== DOCS) { tinh(); ve.khoa = khoaLoc(); ve.docs = DOCS; veTrai(); }
  document.body.classList.toggle('co-phai', coPhai()); veThanh(); veBang(); vePhai(); vePopup();
}
function veTrai() {
  var dem = {};
  KQ.khop.forEach(function (d) { if (quaLoc(d, S.nc, S.kieu, 'loai')) dem[d.loai1] = (dem[d.loai1] || 0) + 1; });
  var ds = LOAI_DS.filter(function (k) { return dem[k] || S.loai.indexOf(k) >= 0; }).sort(function (a, b) { return (dem[b] || 0) - (dem[a] || 0); });
  if (S.timLoai) ds = ds.filter(function (k) { return chuan(k).indexOf(chuan(S.timLoai)) >= 0; });
  var hien = S.loaiHet || S.timLoai ? ds : ds.slice(0, 10);
  $('#dsLoai').innerHTML = hien.map(function (k) {
    var on = S.loai.indexOf(k) >= 0;
    return '<button type="button" class="muc-loc" data-loai="' + esc(k) + '" aria-pressed="' + on + '" title="' + esc(k) + '"><span class="hop' + (on ? ' on' : '') + '" aria-hidden="true">' + (on ? '✓' : '') + '</span><span class="ten">' + esc(k) + '</span><span class="dem so">' + (dem[k] || 0) + '</span></button>';
  }).join('') + (S.timLoai && !ds.length ? '<span style="font-size:13px;color:var(--chu-4);padding:4px">Không có loại khớp</span>' : '') + (!S.timLoai && ds.length > 10 ? '<button type="button" class="lk" data-act="loaiHet">' + (S.loaiHet ? 'Thu gọn' : 'Xem thêm ' + (ds.length - 10) + ' loại') + '</button>' : '');
  $('#chonNam').value = S.nam;
  $('#xoaLoc').hidden = !danhSachChip().length;
  veThoiGian(); veLuu();
}
function danhSachChip() {
  var nc = S.nc, c = [];
  if (S.nam) c.push(['Năm ' + S.nam, function () { S.nam = ''; }]);
  S.loai.forEach(function (k) { c.push([k, function () { S.loai = S.loai.filter(function (x) { return x !== k; }); }]); });
  nc.phong.forEach(function (k) { c.push(['Phòng ' + k, function () { nc.phong = nc.phong.filter(function (x) { return x !== k; }); }]); });
  if (nc.tuNgay) c.push(['Từ ' + ngayVN(nc.tuNgay), function () { nc.tuNgay = ''; }]);
  if (nc.denNgay) c.push(['Đến ' + ngayVN(nc.denNgay), function () { nc.denNgay = ''; }]);
  if (nc.tien) c.push([nc.tien === 'co' ? 'Có giá trị tiền' : 'Không có giá trị tiền', function () { nc.tien = ''; }]);
  nc.cq.forEach(function (k) { c.push([k, function () { nc.cq = nc.cq.filter(function (x) { return x !== k; }); }]); });
  nc.loai2.forEach(function (k) { c.push(['Chi tiết: ' + k, function () { nc.loai2 = nc.loai2.filter(function (x) { return x !== k; }); }]); });
  if (nc.doiTac) c.push(['Đối tác: ' + nc.doiTac, function () { nc.doiTac = ''; }]);
  if (nc.coSo) c.push([nc.coSo === 'co' ? 'Có số hiệu' : 'Chưa có số hiệu', function () { nc.coSo = ''; }]);
  return c;
}
var CHIP_BO = [];
function veThanh() {
  var soLe = KQ.nhom.filter(function (g) { return g.vb; }).length, soBo = KQ.nhom.length - soLe;
  // cho người dùng biết máy đã hiểu từ khoá thế nào
  var P = KQ_P, hieu = [];
  if (P.nam) hieu.push('“' + P.nam + '” = năm ban hành');
  if (P.thang) hieu.push('“' + P.thang.slice(5) + '/' + P.thang.slice(0, 4) + '” = tháng ban hành');
  (P.tu || []).forEach(function (t) { if (VIET_TAT[t]) hieu.push('“' + t + '” = ' + VIET_TAT_TEN[t]); });
  var cumGoc = (S.q.match(/"[^"]*"?/g) || []).map(function (c) { return c.replace(/"/g, '').trim(); }).filter(Boolean);
  if (cumGoc.length) hieu.push('cụm chính xác: ' + cumGoc.map(function (c) { return '“' + c + '”'; }).join(', '));
  var truGoc = (S.q.match(/(^|\s)-\S+/g) || []).map(function (t) { return t.trim().slice(1); });
  if (truGoc.length) hieu.push('loại trừ: ' + truGoc.join(', '));
  if ((P.bat || []).length) hieu.push('bắt buộc có đúng từ: ' + P.bat.join(', '));
  if (S.cx && !P.rong) hieu.push('khớp chính xác (không tìm gần đúng)');
  $('#moTa').innerHTML = !KQ.coDuLieu ? 'Chưa có dữ liệu'
    : esc((S.q ? 'khớp “' + S.q + '” · ' : '') + soLe + ' văn bản lẻ · ' + soBo + ' bộ hồ sơ') + (hieu.length ? ' <span class="hieu">· hiểu ' + hieu.map(esc).join(' · ') + '</span>' : '');
  var sv = S.sap + '|' + S.chieu, sel = $('#sapDt');
  sel.querySelector('[value="lq|-1"]').disabled = P.rong;
  sel.value = Array.from(sel.options).some(function (o) { return o.value === sv; }) ? sv : '';
  $('#nutMatDo').textContent = document.body.classList.contains('gon') ? '☰ Xem thoáng' : '≡ Xem gọn';
  var chips = danhSachChip(); CHIP_BO = chips.map(function (x) { return x[1]; });
  $('#chips').innerHTML = chips.map(function (x, i) { return '<button type="button" data-chip="' + i + '" aria-label="Bỏ lọc ' + esc(x[0]) + '">' + esc(x[0]) + ' <span aria-hidden="true" style="font-size:15px">×</span></button>'; }).join('') +
    (chips.length || S.q ? '<button type="button" class="luu" data-act="luuBoLoc" title="Lưu từ khoá + bộ lọc hiện tại để lần sau bấm 1 lần là ra">☆ Lưu bộ lọc này</button>' : '');
  var soNC = ['tuNgay', 'denNgay', 'tien', 'doiTac', 'coSo'].filter(function (k) { return S.nc[k]; }).length + S.nc.phong.length + S.nc.cq.length + S.nc.loai2.length + S.loai.length + (S.nam ? 1 : 0);
  $('#xoaCot').hidden = !Object.keys(S.cot).some(function (k) { return S.cot[k]; });
  veDauBang();
  ['#soNC', '#soNC2'].forEach(function (s) { var e = $(s); if (e) { e.hidden = !soNC; e.textContent = soNC; } });
}
/** Tiêu đề + hàng ô lọc + độ rộng cột. Hàng ô lọc chỉ vẽ lại khi đổi cột (giữ con trỏ khi đang gõ). */
var KHOA_LOC = '';
function veDauBang() {
  var ds = cotHien();
  $('#cotNhom').innerHTML = ds.map(function (c) { var w = rongCot(c); return '<col data-col="' + c.id + '"' + (w ? ' style="width:' + w + 'px"' : '') + '>'; }).join('') + '<col style="width:92px">';
  var rongBang = ds.reduce(function (t, c) { return t + (rongCot(c) || (coPhai() ? 200 : 260)); }, 0) + 92;
  $('.bang').style.minWidth = rongBang + 'px';
  $('.bang-khung').classList.toggle('cuon-ngang', rongBang > $('.bang-khung').clientWidth);
  document.documentElement.style.setProperty('--cao-tim', $('.tim').offsetHeight + 'px');
  $('#dauCot').innerHTML = ds.map(function (c) {
    return '<th scope="col" data-th="' + c.id + '"><button type="button" data-sap="' + c.id + '">' + esc(c.ten) + '<span>' + (S.sap === c.id ? (S.chieu > 0 ? ' ▲' : ' ▼') : '') + '</span></button>' +
      '<span class="keo" data-keo="' + c.id + '" title="Kéo để đổi độ rộng · bấm đúp để về mặc định" aria-hidden="true"></span></th>';
  }).join('') + '<th scope="col"><span class="an">Thao tác</span></th>';
  var khoa = ds.map(function (c) { return c.id; }).join(',');
  if (khoa !== KHOA_LOC) {
    KHOA_LOC = khoa;
    $('#locCot').innerHTML = ds.map(function (c) {
      return '<td>' + (c.gt ? '<input data-cot="' + c.id + '" type="search" placeholder="' + esc(c.loc || '') + '" aria-label="Lọc cột ' + esc(c.ten) + '" value="' + esc(S.cot[c.id] || '') + '">' : '') + '</td>';
    }).join('') + '<td></td>';
    $('#locCot').hidden = false;
  }
}
function moMacDinh() { return KQ.tus.length > 0 || Object.keys(S.cot).some(function (k) { return S.cot[k]; }); }
function laMo(hs) { return S.mo[hs] !== undefined ? S.mo[hs] : moMacDinh(); }
/** Văn bản khớp ở trường không hiện trên dòng (tên hồ sơ, tên file, loại gốc) -> ghi rõ "Khớp ở: …" kèm đoạn chữ tô sáng. */
function khopAn(d, tus) {
  if (!d._khopO || !d._khopO.length || KQ_P.rong) return '';
  var hien = ['so', 'trich', 'cq', 'doiTac'];
  if (d._khopO.some(function (k) { return hien.indexOf(k) >= 0; })) return '';
  var k = d._khopO[0], gt = k === 'hoSo' ? d.hoSo : k === 'file' ? d.file : d.loai;
  return '<span class="khop-o">Khớp ở ' + TEN_TRUONG[k] + ': <b>' + hl(gt, tus) + '</b></span>';
}
var NUT_VB = function (d) { return '<td class="o-tt" style="padding:6px 8px 6px 0"><div class="thao-tac"><button type="button" class="nut-icon" data-xn="' + esc(d.id) + '" title="Xem nhanh" aria-label="Xem nhanh">' + IC.mat + '</button>' +
  '<button type="button" class="nut-icon" data-ct="' + esc(d.id) + '" title="Xem đầy đủ chi tiết" aria-label="Xem đầy đủ chi tiết">' + IC.mo + '</button></div></td>'; };
function oTd(c, i, noiDung) { return '<td class="o-' + c.id + (c.lop ? ' ' + c.lop : '') + '"' + (i > 0 && ['trich', 'cq'].indexOf(c.id) < 0 ? ' data-nhan="' + esc(c.ten) + '"' : '') + '>' + noiDung + '</td>'; }
function dongVb(d, con, cuoi) {
  var x = { tus: KQ.tus, tO: S.truong === 'tat' ? KQ.tus : [] }, xem = coPhai() && S.sel === d.id;
  return '<tr class="' + (con ? 'con' + (cuoi ? ' cuoi' : '') : '') + (xem ? ' dang-xem' : '') + '" data-chon="' + esc(d.id) + '">' +
    cotHien().map(function (c, i) { return oTd(c, i, c.vb(d, x)); }).join('') + NUT_VB(d) + '</tr>';
}
function dongBo(g) {
  var b = BO[g.hs], xem = coPhai() && S.sel === 'bo:' + g.hs, x = { tus: KQ.tus, tO: S.truong === 'tat' ? KQ.tus : [] };
  return '<tr class="bo' + (xem ? ' dang-xem' : '') + '" data-bo="' + esc(g.hs) + '">' + cotHien().map(function (c, i) { return oTd(c, i, c.bo(g, b, x)); }).join('') +
    '<td class="o-tt" style="padding:6px 8px 6px 0"><div class="thao-tac"><button type="button" class="nut-icon" data-xn-bo="' + esc(g.hs) + '" title="Xem nhanh cả bộ" aria-label="Xem nhanh cả bộ">' + IC.mat + '</button>' +
    '<button type="button" class="nut-icon" data-bo-ct="' + esc(g.hs) + '" title="Xem chi tiết bộ hồ sơ" aria-label="Xem chi tiết bộ hồ sơ">' + IC.mo + '</button></div></td></tr>';
}
function veBang() {
  var nhom = KQ.nhom, soTrang = Math.max(1, Math.ceil(nhom.length / CO));
  if (S.trang > soTrang) S.trang = soTrang;
  var trang = nhom.slice((S.trang - 1) * CO, S.trang * CO), h = '';
  trang.forEach(function (g) {
    if (g.vb) { h += dongVb(g.vb, false, false); return; }
    h += dongBo(g);
    if (laMo(g.hs)) g.con.forEach(function (d, i) { h += dongVb(d, true, i === g.con.length - 1); });
  });
  $('#than').innerHTML = h;
  $('#rong').hidden = !!nhom.length;
  $('#goiYRong').innerHTML = !nhom.length && KQ.coDuLieu ? veGoiYRong() : '';
  $('#rongTieuDe').textContent = KQ.coDuLieu ? 'Không có văn bản nào khớp' : 'Chưa có dữ liệu';
  $('#phamVi').textContent = nhom.length ? 'Hiển thị ' + ((S.trang - 1) * CO + 1) + '–' + Math.min(S.trang * CO, nhom.length) + ' / ' + nhom.length + ' dòng (' + KQ.kq.length + ' văn bản) · trang ' + S.trang + '/' + soTrang : '';
  $('#trangTruoc').disabled = S.trang <= 1; $('#trangSau').disabled = S.trang >= soTrang;
  var boTr = trang.filter(function (g) { return g.hs; }), het = boTr.length && boTr.every(function (g) { return laMo(g.hs); });
  $('#moHet').hidden = !boTr.length; $('#moHet').textContent = het ? 'Thu gọn các bộ' : 'Xổ tất cả bộ';
}
/* ---------- khi không có kết quả: đếm thử từng cách nới điều kiện + "có phải bạn muốn tìm" ---------- */
var GOI_Y_RONG = [];
function demThu(sua) {
  var luu = { q: S.q, truong: S.truong, nam: S.nam, loai: S.loai, nc: S.nc, cot: S.cot };
  S.loai = S.loai.slice(); S.nc = JSON.parse(JSON.stringify(S.nc)); S.cot = Object.assign({}, S.cot);
  sua();
  var n = locVoi(S.q, S.truong).filter(function (d) { return quaLoc(d, S.nc, S.kieu, ''); }).length;
  var moi = { q: S.q, truong: S.truong, nam: S.nam, loai: S.loai, nc: S.nc, cot: S.cot };
  Object.assign(S, luu);
  return { n: n, moi: moi };
}
function khoangCach(a, b, tran) {
  if (Math.abs(a.length - b.length) > tran) return tran + 1;
  var tr = []; for (var j = 0; j <= b.length; j++) tr[j] = j;
  for (var i = 1; i <= a.length; i++) {
    var truoc = tr[0], nho = i; tr[0] = i;
    for (var k = 1; k <= b.length; k++) { var t = tr[k]; tr[k] = Math.min(tr[k] + 1, tr[k - 1] + 1, truoc + (a[i - 1] === b[k - 1] ? 0 : 1)); truoc = t; nho = Math.min(nho, tr[k]); }
    if (nho > tran) return tran + 1;
  }
  return tr[b.length];
}
function suaChinhTa(P) {
  var doi = false, tu = P.tu.map(function (t) {
    if (t.length < 3 || /\d/.test(t) || VIET_TAT[t] || Object.keys(tuDien()).some(function (w) { return w.indexOf(t) >= 0; })) return t;
    var tran = t.length <= 4 ? 1 : 2, tot = null, dTot = 9;
    var TD = tuDien(); Object.keys(TD).forEach(function (w) { var k = khoangCach(t, w, tran); if (k <= tran && (k < dTot || (k === dTot && TU_DIEN[w] > TU_DIEN[tot]))) { tot = w; dTot = k; } });
    if (tot) { doi = true; return tot; }
    return t;
  });
  return doi ? tu.concat(P.cum.map(function (c) { return '"' + c + '"'; }), P.tru.map(function (t) { return '-' + t; }), P.nam ? [P.nam] : []).join(' ') : '';
}
function veGoiYRong() {
  GOI_Y_RONG = [];
  var them = function (nhan, sua) { var r = demThu(sua); if (r.n > 0) GOI_Y_RONG.push({ nhan: nhan, n: r.n, moi: r.moi }); };
  var sua = suaChinhTa(KQ_P);
  if (sua) them('Có phải bạn muốn tìm: <b>' + esc(sua) + '</b>', function () { S.q = sua; });
  if (S.truong !== 'tat') them('Tìm trong <b>tất cả trường</b>', function () { S.truong = 'tat'; });
  danhSachChip().forEach(function (c, i) { them('Bỏ lọc <b>' + esc(c[0]) + '</b>', function () { danhSachChip()[i][1](); }); });
  if (Object.keys(S.cot).some(function (k) { return S.cot[k]; })) them('Bỏ <b>lọc theo cột</b>', function () { S.cot = COT_RONG(); });
  if ((KQ_P.tru || []).length) them('Bỏ phần <b>loại trừ</b>', function () { S.q = S.q.replace(/(^|\s)-\S+/g, ' ').trim(); });
  if (KQ_P.tu && KQ_P.tu.length > 2) them('Bỏ bớt từ, chỉ tìm <b>' + esc(KQ_P.tu.slice(0, 2).join(' ')) + '</b>', function () { S.q = KQ_P.tu.slice(0, 2).join(' '); });
  return GOI_Y_RONG.length ? GOI_Y_RONG.map(function (g, i) { return '<button type="button" data-goi-y-rong="' + i + '">' + g.nhan + ' · ' + g.n + ' kết quả</button>'; }).join('') : '';
}
/** Áp một trạng thái tìm (từ gợi ý hoặc bộ lọc đã lưu) và đồng bộ các ô nhập trên trang. */
function apTrangThai(moi) {
  S.q = moi.q || ''; S.truong = moi.truong || 'tat'; S.nam = moi.nam || ''; S.loai = (moi.loai || []).slice();
  S.nc = Object.assign(NC_RONG(), JSON.parse(JSON.stringify(moi.nc || {}))); S.cot = Object.assign(COT_RONG(), moi.cot || {});
  $('#oTim').value = S.q; $('#xoaQ').hidden = !S.q; $('#chonTruong').value = S.truong;
  document.querySelectorAll('[data-cot]').forEach(function (o) { o.value = S.cot[o.dataset.cot] || ''; });
  S.sapTay = false; S.sap = phanTich(S.q).rong ? 'ngay' : 'lq'; S.chieu = -1; datTrang1();
}

/* ---------- lọc nhanh thời gian + bộ lọc đã lưu ---------- */
function veThoiGian() {
  var y = new Date().getFullYear(), dem = function (f) { return KQ.khop.filter(function (d) { return f(d) && quaLoc(d, Object.assign({}, S.nc, { nam: '', tuNgay: '', denNgay: '' }), S.kieu, ''); }).length; };
  var ds = [['nam' + y, 'Năm nay', S.nam === String(y), dem(function (d) { return String(d.nam) === String(y); })],
    ['nam' + (y - 1), 'Năm trước', S.nam === String(y - 1), dem(function (d) { return String(d.nam) === String(y - 1); })],
    ['3nam', '3 năm gần đây', !S.nam && S.nc.tuNgay === (y - 2) + '-01-01' && !S.nc.denNgay, dem(function (d) { return +d.nam >= y - 2; })]];
  $('#nutThoiGian').innerHTML = ds.map(function (x) { return '<button type="button" data-thoi-gian="' + x[0] + '" class="' + (x[2] ? 'on' : '') + '" aria-pressed="' + x[2] + '">' + x[1] + ' <span>' + x[3] + '</span></button>'; }).join('');
}
function docLuu() { try { return JSON.parse(localStorage.getItem('vtm_tc2_bo_loc') || '[]'); } catch (e) { return []; } }
function ghiLuu(ds) { try { localStorage.setItem('vtm_tc2_bo_loc', JSON.stringify(ds)); } catch (e) { thongBao('Trình duyệt không cho lưu'); } }
function veLuu() {
  var ds = docLuu();
  $('#khungLuu').hidden = !ds.length;
  $('#dsLuu').innerHTML = ds.map(function (b, i) { return '<div><button type="button" class="ap" data-luu-ap="' + i + '" title="' + esc(b.ten) + '">☆ ' + esc(b.ten) + '</button><button type="button" class="xoa" data-luu-xoa="' + i + '" aria-label="Xoá bộ lọc ' + esc(b.ten) + '" title="Xoá">×</button></div>'; }).join('');
}
function luuBoLoc() {
  var mac = [S.q ? '“' + S.q + '”' : ''].concat(danhSachChip().map(function (c) { return c[0]; })).filter(Boolean).join(' · ').slice(0, 60) || 'Bộ lọc';
  var ten = window.prompt('Đặt tên cho bộ lọc này:', mac);
  if (!ten) return;
  var ds = docLuu();
  ds.unshift({ ten: ten.slice(0, 60), q: S.q, truong: S.truong, nam: S.nam, loai: S.loai, nc: S.nc, cot: S.cot });
  ghiLuu(ds.slice(0, 20)); thongBao('Đã lưu bộ lọc “' + ten + '”');
}

/* ---------- gợi ý khi gõ ---------- */
var GOI_Y = [], GY_CHON = -1;
var GY_DS = { cq: [], doiTac: [], loai1: [], bo: [] }, HEN_GY;
/** Gợi ý khi gõ: chờ ngừng gõ một chút rồi mới tính, để gõ không bị khựng. */
function henGoiY() { clearTimeout(HEN_GY); HEN_GY = setTimeout(veGoiY, 120); }
function veGoiY() {
  var hop = $('#goiYTim'), q = chuan(S.q).trim();
  GOI_Y = []; GY_CHON = -1;
  if (!q || q.length < 2 || !DOCS.length || S.cty !== 'tat' && !DOCS.some(function (d) { return d.cty === S.cty; })) { hop.hidden = true; return; }
  var nhom = [], them = function (ten, ds) { if (ds.length) nhom.push([ten, ds]); };
  var dau = function (s) { return chuan(s).indexOf(q) === 0 ? 0 : 1; };
  duChu();
  var so = {}; DOCS.forEach(function (d) { if (d.so && d._c.so.indexOf(q) >= 0) so[d.so] = (so[d.so] || 0) + 1; });
  them('Số hiệu', Object.keys(so).sort(function (a, b) { return dau(a) - dau(b) || so[b] - so[a]; }).slice(0, 4).map(function (s) { return { kieu: 'so', gt: s, ten: s, phu: so[s] > 1 ? so[s] + ' văn bản' : '' }; }));
  var bo = []; for (var bi = 0; bi < GY_DS.bo.length && bo.length < 3; bi++) if (GY_DS.bo[bi].c.indexOf(q) >= 0) bo.push(GY_DS.bo[bi].k);
  them('Bộ hồ sơ', bo.map(function (k) { return { kieu: 'bo', gt: BO[k].ten, ten: BO[k].ten, phu: BO[k].ds.length + ' văn bản' }; }));
  var dem = function (ds, dk) { var m = {}; ds.forEach(function (x) { if (dk(x.c)) m[x.v] = x.n; }); return m; };
  var cq = dem(GY_DS.cq, function (c) { return c.indexOf(q) >= 0; }), dt = dem(GY_DS.doiTac, function (c) { return c.indexOf(q) >= 0; });
  them('Cơ quan ban hành', Object.keys(cq).sort(function (a, b) { return cq[b] - cq[a]; }).slice(0, 3).map(function (s) { return { kieu: 'cq', gt: s, ten: s, phu: cq[s] + ' văn bản' }; }));
  them('Đối tác', Object.keys(dt).sort(function (a, b) { return dt[b] - dt[a]; }).slice(0, 3).map(function (s) { return { kieu: 'doiTac', gt: s, ten: s, phu: dt[s] + ' văn bản' }; }));
  var lo = dem(GY_DS.loai1, function (c) { return c.indexOf(q) >= 0 || (VIET_TAT[q] && c.indexOf(VIET_TAT[q]) >= 0); });
  them('Loại văn bản', Object.keys(lo).sort(function (a, b) { return lo[b] - lo[a]; }).slice(0, 3).map(function (s) { return { kieu: 'loai', gt: s, ten: s, phu: lo[s] + ' văn bản' }; }));
  if (!nhom.length) { hop.hidden = true; return; }
  var h = '', tus = [q];
  nhom.forEach(function (g) {
    h += '<h4>' + g[0] + '</h4>';
    g[1].forEach(function (x) { GOI_Y.push(x); h += '<button type="button" role="option" data-gy="' + (GOI_Y.length - 1) + '"><span class="ten">' + hl(x.ten, tus) + '</span><small>' + esc(x.phu) + '</small></button>'; });
  });
  hop.innerHTML = h + '<div class="meo"><kbd>↑</kbd> <kbd>↓</kbd> chọn · <kbd>Enter</kbd> áp dụng · <kbd>Esc</kbd> đóng · chọn cơ quan / loại sẽ thêm thành bộ lọc</div>';
  hop.hidden = false;
}
function chonGoiY(i) {
  var x = GOI_Y[i]; if (!x) return;
  // chọn số hiệu / bộ thì tạm tìm đúng trường đó; xoá ô tìm sẽ tự quay về "Tất cả trường"
  if (x.kieu === 'so') { S.q = x.gt; S.truong = 'so'; S.truongTuDong = true; }
  else if (x.kieu === 'bo') { S.q = '"' + x.gt + '"'; S.truong = 'hoSo'; S.truongTuDong = true; }
  else { S.q = ''; if (x.kieu === 'cq') { if (S.nc.cq.indexOf(x.gt) < 0) S.nc.cq.push(x.gt); } else if (x.kieu === 'doiTac') S.nc.doiTac = x.gt; else if (S.loai.indexOf(x.gt) < 0) S.loai.push(x.gt); }
  $('#oTim').value = S.q; $('#xoaQ').hidden = !S.q; $('#chonTruong').value = S.truong;
  S.sapTay = false; S.sap = S.q ? 'lq' : 'ngay'; S.chieu = -1;
  $('#goiYTim').hidden = true; datTrang1(); ve();
}
/** Văn bản chiếm một phần của file PDF: "trang 2–4 / 8 trang của file". Rỗng nếu văn bản là cả file. */
function viTri(d) { return d.trangTu && d.tongTrangFile > d.soTrang ? 'trang ' + d.trangTu + (d.trangDen > d.trangTu ? '–' + d.trangDen : '') + ' / ' + d.tongTrangFile + ' trang của file' : ''; }
/** Tra văn bản theo id bằng mục lục (dựng 1 lần cho mỗi lượt dữ liệu). Bảng hỏi hàm này ở từng dòng: dò tuần tự gần 200 nghìn văn bản làm bấm một dòng khựng 1–2 giây. */
var MUC_LUC = null, MUC_LUC_CUA = null, MUC_LUC_DAI = -1;
function timDoc(id) {
  if (id == null) return null;
  if (MUC_LUC_CUA !== DOCS || MUC_LUC_DAI !== DOCS.length) {
    MUC_LUC = new Map(); MUC_LUC_CUA = DOCS; MUC_LUC_DAI = DOCS.length;
    for (var i = 0; i < DOCS.length; i++) if (!MUC_LUC.has(DOCS[i].id)) MUC_LUC.set(DOCS[i].id, DOCS[i]);
  }
  return MUC_LUC.get(id) || null;
}
/** Thẻ bên phải chưa dính lên đầu (còn nằm dưới thanh công cụ): giới hạn cao theo chỗ còn thấy để 2 nút ở đáy không bị khuất. */
function doCaoPhai() {
  var el = $('#cotPhai'); if (!el || !el.firstChild) return;
  var tren = Math.max(0, el.getBoundingClientRect().top), day = window.innerHeight;
  el.style.maxHeight = Math.max(260, day - tren - 10) + 'px';
}
var _henCaoPhai = 0;
function henCaoPhai() { if (!_henCaoPhai) _henCaoPhai = requestAnimationFrame(function () { _henCaoPhai = 0; doCaoPhai(); }); }
window.addEventListener('scroll', henCaoPhai, { passive: true });
window.addEventListener('resize', henCaoPhai);
function vePhai() {
  var el = $('#cotPhai'), cung = el._sel === S.sel, trong = el.querySelector('.tom.bo'), y1 = cung ? el.scrollTop : 0, y2 = cung && trong ? trong.scrollTop : 0;
  if (!coPhai()) { el.innerHTML = ''; el._sel = null; return; }
  vePhaiNoi(el); el._sel = S.sel;
  // vẫn thẻ cũ: giữ chỗ đang cuộn; sang văn bản / bộ khác: về đầu thẻ
  el.scrollTop = y1; if ((trong = el.querySelector('.tom.bo'))) trong.scrollTop = y2;
}
function vePhaiNoi(el) {
  var b = boDangXem();
  el.classList.remove('co-bo');
  requestAnimationFrame(doCaoPhai);
  if (b) {
    el.classList.add('co-bo');
    el.innerHTML = '<div class="the tom bo"><div style="display:flex;gap:6px;align-items:flex-start"><span style="flex:1;min-width:0"><span class="nhan-bo" style="font-size:12px;padding:2px 9px">' + IC.thu + 'Bộ hồ sơ · ' + b.ds.length + ' văn bản</span></span><button type="button" class="dong-phai tai-phai" data-tai-bo="' + esc(b.ma) + '" aria-label="Tải xuống cả bộ (' + soVN(b.nFile || b.ds.length) + ' file)" title="Tải xuống cả bộ · ' + soVN(b.nFile || b.ds.length) + ' file">' + IC_TAI + '</button><button type="button" class="dong-phai" data-act="dongPhai" aria-label="Đóng thẻ chi tiết" title="Đóng">×</button></div>' +
      '<div style="display:flex;gap:8px;align-items:flex-start"><h2 style="flex:1">' + esc(b.ten) + '</h2>' + nutChep('bo-ten', b.ten) + '</div>' +
      dl([['Thùng', b.thung], ['Số trang', soVN(b.soTrang) + ' trang'], ['Khoảng ngày', ngayBo(b)], ['Cơ quan', khac(b, 'cq').join('; ')], ['Đối tác', khac(b, 'doiTac').join('; ')]], 'bo-') +
      '<div class="vung-ds" style="display:flex;flex-direction:column;gap:6px"><span class="tieu-nho" style="margin:0">Các văn bản trong bộ</span>' +
      '<div class="thanh-trang" aria-hidden="true">' + b.ds.map(function (d, i) { return '<span style="flex:' + Math.max(1, d.soTrang) + ' 1 0;background:' + MAU_VB[i % MAU_VB.length] + '"></span>'; }).join('') + '</div>' +
      '<div class="ds-bo">' + b.ds.map(function (d, i) {
        return '<button type="button" data-chon-con="' + esc(d.id) + '"><span class="cham" style="background:' + MAU_VB[i % MAU_VB.length] + '"></span><span style="flex:1;min-width:0"><b>' + esc(d.loai) + '</b> ' + (d.so ? '<span class="ma" style="font-size:12px">' + esc(d.so) + '</span>' : '') + '<br>' + esc(d.trich) + '</span><span class="so" style="font-size:12px;color:var(--chu-4);white-space:nowrap">' + d.soTrang + ' tr.</span></button>';
      }).join('') + '</div></div>' +
      '<div class="nut-bo" style="display:flex;flex-direction:column;gap:8px"><button type="button" class="nut-to" data-bo-ct="' + esc(b.ma) + '">Xem chi tiết bộ hồ sơ</button>' +
      '<button type="button" class="nut-to vien" data-xn-bo="' + esc(b.ma) + '">' + IC.mat + 'Xem nhanh cả bộ · ' + soVN(b.soTrang) + ' trang</button></div></div>';
    return;
  }
  var d = timDoc(S.sel);
  el.innerHTML = '<div class="the tom"><div style="display:flex;gap:6px;align-items:flex-start"><div style="flex:1;min-width:0;display:flex;flex-wrap:wrap;gap:6px"><span class="loai" style="font-size:12px;max-width:100%">' + esc(d.loai) + '</span><span class="tt">' + esc(ghepDonVi(d.phong, d.cty)) + '</span></div>' + (d.driveId ? '<a class="dong-phai tai-phai" href="' + linkTai(d.driveId) + '" target="_blank" rel="noopener" aria-label="Tải xuống file" title="Tải xuống file">' + IC_TAI + '</a>' : '') + '<button type="button" class="dong-phai" data-act="dongPhai" aria-label="Đóng thẻ chi tiết" title="Đóng">×</button></div>' +
    '<div style="display:flex;align-items:center;gap:6px"><span class="ma" style="font-size:14px">' + esc(d.so || 'Chưa có số hiệu') + '</span>' + nutChep('xem-so', d.so) + '</div>' +
    '<div style="display:flex;gap:8px;align-items:flex-start"><h2 style="flex:1">' + esc(d.trich) + '</h2>' + nutChep('xem-trich', d.trich) + '</div>' +
    dl([['Ngày', hienNgay(d)], ['Cơ quan', d.cq], ['Đối tác', d.doiTac], ['Giá trị', d.gia], ['Hồ sơ', d.hoSo], ['File', d.file]], 'xem-') +
    '<div style="display:flex;flex-direction:column;gap:8px"><button type="button" class="nut-to" data-ct="' + esc(d.id) + '">Xem đầy đủ chi tiết</button>' +
    '<button type="button" class="nut-to vien" data-xn="' + esc(d.id) + '">' + IC.mat + 'Xem nhanh · ' + (d.soTrang || '?') + ' trang</button></div></div>';
}

/* ---------- popup: lọc nâng cao, chi tiết, xem nhanh ---------- */
/* Danh sách "File scan trước / sau": bấm một file thì danh sách dựng lại quanh file đó — giữ file vừa bấm đúng chỗ đang thấy trên màn hình.
   Có thể có 2 hộp chồng nhau (bộ + văn bản): luôn lấy danh sách của hộp trên cùng. */
function dsLcTren() { var l = document.querySelectorAll('#popup .ds-lc.cuon'); return l[l.length - 1] || null; }
function khoaLc() { return [S.ct ? 'v' + S.ct + S.tab : 'b' + S.boCt + S.boTab, S.lcLech, S.lqTrang].join('|'); }
/** Trước khi vẽ lại: nhớ chỗ cuộn, vị trí trên màn hình của từng file đang thấy, file vừa bấm. */
function choLc() {
  var c = dsLcTren(); if (!c) return null;
  var k = c.getBoundingClientRect(), tren = {}, bam = document.activeElement && c.contains(document.activeElement) ? document.activeElement.closest('.lc-hang') : null;
  c.querySelectorAll('.lc-hang').forEach(function (x) { var r = x.getBoundingClientRect(); if (r.bottom > k.top && r.top < k.bottom) tren[x.dataset.tep] = r.top; });
  return { khoa: choLc.khoa, cuon: c.scrollTop, tren: tren, bam: bam ? bam.dataset.tep : '' };
}
/* Hộp chi tiết dài (bộ vài trăm văn bản): vẽ lại vì mở / đóng hộp khác hay bấm một văn bản trong bộ thì giữ chỗ đang cuộn, không về đầu. */
function khoaNen(n) {
  if (n === 'boCt') return S.boCt + '|' + S.boTab;
  if (n === 'ct') { var d = timDoc(S.ct); return S.tab === 'bo' && d && d.hs ? 'bo|' + d.hs : S.ct + '|' + S.tab; }
  return n;
}
function choNen() {
  var m = {};
  document.querySelectorAll('#popup > .phu-nen').forEach(function (e) {
    if (e.dataset.nen === 'xn') return;
    var o = m[e.dataset.nen] = { khoa: e._khoa, cuon: e.scrollTop, tren: {} };
    if (e.scrollTop && e.dataset.nen === 'ct') e.querySelectorAll('.vb-dong .vb-bo').forEach(function (b) { o.tren[b.dataset.ct] = b.getBoundingClientRect().top; });
  });
  return m;
}
function datNen(cu) {
  document.querySelectorAll('#popup > .phu-nen').forEach(function (e) {
    var n = e.dataset.nen, o = cu[n]; e._khoa = khoaNen(n);
    if (!o || o.khoa !== e._khoa || !o.cuon) return;
    e.scrollTop = o.cuon;
    var nay = e.querySelector('.vb-dong.nay .vb-bo');   // tab Bộ hồ sơ: văn bản vừa bấm đứng yên dù phần đầu hộp cao thấp khác nhau
    if (nay && nay.dataset.ct in o.tren) e.scrollTop += nay.getBoundingClientRect().top - o.tren[nay.dataset.ct];
  });
}
function datLc(cu) {
  var c = dsLcTren(), khoa = khoaLc(); choLc.khoa = khoa;
  if (!c) return;
  if (cu && cu.khoa === khoa) { c.scrollTop = cu.cuon; return; }   // vẫn danh sách cũ (vd đóng xem nhanh): giữ nguyên chỗ cuộn
  var nay = c.querySelector('.lc-bo-nay, .lc.nay'); if (!nay) return;
  var cua = Array.from(c.querySelectorAll('.lc.nay')).map(function (x) { return x.parentNode; }), k = c.getBoundingClientRect();
  var neo = cu && (cua.filter(function (x) { return x.dataset.tep === cu.bam && x.dataset.tep in cu.tren; })[0] || cua.filter(function (x) { return x.dataset.tep in cu.tren; })[0]);
  if (!neo) { c.scrollTop = Math.max(0, nay.getBoundingClientRect().top - k.top - 60); return; }
  var r = neo.getBoundingClientRect(), muon = Math.max(k.top + 8, Math.min(cu.tren[neo.dataset.tep], k.bottom - r.height - 8));
  c.scrollTop += r.top - muon;
}
function vePopup() {
  var h = '';
  if (S.nhap) h += popupNC();
  if (S.boCt) h += popupBo();
  if (S.ct) h += popupCT();
  if (S.xn) h += popupXN();
  // không có gì đổi thì không vẽ lại (vẽ lại làm khung PDF tải lại từ đầu, gây khựng)
  // (trừ Bộ lọc nâng cao: chữ gõ trong ô nằm ở trang chứ không nằm trong h, bấm Đặt lại phải vẽ lại mới xoá được)
  if (!S.nhap && h === vePopup.cu && $('#popup').innerHTML) return;
  vePopup.cu = h;
  // đổi văn bản trong xem nhanh: giữ chỗ cuộn của danh sách bên phải, chỉ kéo tới văn bản đang xem nếu nó đang khuất
  var benCu = $('#xemBen'), cuonBen = benCu ? benCu.scrollTop : 0, dsCu = benCu && benCu.querySelector('.ds-bo'), cuonDs = dsCu ? dsCu.scrollTop : 0;
  var lcCu = choLc(), nenCu = choNen();
  $('#popup').innerHTML = h;
  dongBoLink();
  // tab "File scan trước / sau": cuộn danh sách tới chỗ văn bản / bộ đang xem
  vuaLc();
  datNen(nenCu);
  datLc(lcCu);
  var ben = $('#xemBen');
  if (ben) { if (benCu) { ben.scrollTop = cuonBen; var dsMoi = ben.querySelector('.ds-bo'); if (dsMoi) dsMoi.scrollTop = cuonDs; } var m = !manNho() && ben.querySelector('.muc-bo.dang-xem'); if (m) m.scrollIntoView({ block: 'nearest' }); }
  coKhungXN();
  document.body.style.overflow = h ? 'hidden' : '';
}
/* Bộ lọc: mặc định chỉ hiện các trường quan trọng (loại văn bản, năm, khoảng ngày); các trường khác thêm bằng "+ Thêm trường lọc".
   Trường phụ đang có giá trị thì luôn hiện. */
var TRUONG_PHU = [['loai2', 'Loại chi tiết (cấp 2)'], ['cq', 'Cơ quan ban hành'], ['doiTac', 'Đối tác'], ['phong', 'Phòng'], ['tien', 'Giá trị tiền'], ['coSo', 'Số hiệu']];
function coGiaTri(N, k) { var v = N[k]; return Array.isArray(v) ? v.length > 0 : !!v; }
function popupNC() {
  var N = S.nhap, ds = KQ.khop;
  var demBy = function (bo, f) { var m = {}; ds.forEach(function (d) { if (quaLoc(d, N, N.kieu, bo)) { var k = f(d); if (k) m[k] = (m[k] || 0) + 1; } }); return m; };
  var pill = function (nhom, gt, ten, on) { return '<button type="button" class="pill' + (on ? ' on' : '') + '" data-nc="' + nhom + '" data-gt="' + esc(gt) + '" aria-pressed="' + on + '">' + esc(ten) + '</button>'; };
  var dsChon = function (nhom, dem, tim, timId, goiY) {
    var ks = Object.keys(dem).sort(function (a, b) { return dem[b] - dem[a]; });
    N[nhom].forEach(function (k) { if (ks.indexOf(k) < 0) ks.unshift(k); });
    if (tim) ks = ks.filter(function (k) { return chuan(k).indexOf(chuan(tim)) >= 0; });
    return '<input class="o-nc" style="flex:none;height:34px" id="' + timId + '" type="search" value="' + esc(tim) + '" placeholder="' + goiY + '" aria-label="' + goiY + '"><div class="vien-ds">' +
      ks.slice(0, 80).map(function (k) { var on = N[nhom].indexOf(k) >= 0; return '<button type="button" class="muc-loc" data-nc="' + nhom + '" data-gt="' + esc(k) + '" aria-pressed="' + on + '" title="' + esc(k) + '"><span class="hop' + (on ? ' on' : '') + '" aria-hidden="true">' + (on ? '✓' : '') + '</span><span class="ten">' + esc(k) + '</span><span class="dem so">' + (dem[k] || 0) + '</span></button>'; }).join('') +
      (ks.length ? '' : '<span style="font-size:13px;color:var(--chu-4)">Không có mục khớp</span>') + '</div>';
  };
  var boTruong = function (k, ten) { return '<div class="dau-truong"><b>' + ten + '</b><button type="button" class="lk" data-bo-truong="' + k + '" aria-label="Bỏ trường lọc ' + ten + '">Bỏ trường</button></div>'; };
  // năm: nút nhanh + ô chọn
  var y = new Date().getFullYear(), demNam = demBy('', function (d) { return d.nam; });
  var namNhanh = [['nam' + y, 'Năm nay', N.nam === String(y)], ['nam' + (y - 1), 'Năm trước', N.nam === String(y - 1)], ['3nam', '3 năm gần đây', !N.nam && N.tuNgay === (y - 2) + '-01-01' && !N.denNgay]];
  var h = '';
  var luu = docLuu();
  if (luu.length) h += '<div class="nhom-nc ca"><b>Bộ lọc đã lưu</b><div class="pills">' + luu.map(function (b, i) { return '<span class="pill-luu"><button type="button" class="pill" data-luu-ap="' + i + '" title="Áp ngay bộ lọc này">☆ ' + esc(b.ten) + '</button><button type="button" class="xoa" data-luu-xoa="' + i + '" aria-label="Xoá bộ lọc ' + esc(b.ten) + '">×</button></span>'; }).join('') + '</div></div>';
  h += '<div class="nhom-nc ca"><b>Loại văn bản</b>' + dsChon('loai', demBy('loai', function (d) { return d.loai1; }), S.ncTimLoai, 'ncTimLoai', 'Tìm loại văn bản…') + '</div>';
  h += '<div class="nhom-nc"><label for="ncNam" style="font-size:13px;font-weight:600">Năm ban hành</label><select id="ncNam" class="o-nc" style="flex:none" data-nc-o="nam">' + $('#chonNam').innerHTML.replace(' selected', '').replace('value="' + N.nam + '"', 'value="' + N.nam + '" selected') + '</select>' +
    '<div class="pills">' + namNhanh.map(function (x) { return '<button type="button" class="pill' + (x[2] ? ' on' : '') + '" data-nc-nam="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</div></div>';
  h += '<div class="nhom-nc"><b>Khoảng ngày ban hành</b><div style="display:flex;gap:8px;align-items:center"><input type="date" class="o-nc" data-nc-o="tuNgay" value="' + esc(N.tuNgay) + '" aria-label="Từ ngày"><span style="color:var(--chu-4)">–</span><input type="date" class="o-nc" data-nc-o="denNgay" value="' + esc(N.denNgay) + '" aria-label="Đến ngày"></div></div>';
  var hien = TRUONG_PHU.filter(function (t) { return S.ncThem.indexOf(t[0]) >= 0 || coGiaTri(N, t[0]); });
  hien.forEach(function (t) {
    var k = t[0];
    if (k === 'loai2') h += '<div class="nhom-nc ca">' + boTruong(k, t[1]) + dsChon('loai2', demBy('loai2', function (d) { return d.loai; }), S.ncTimLoai2, 'ncTimLoai2', 'Tìm loại chi tiết… (vd: thanh lý, invoice)') + '</div>';
    else if (k === 'cq') h += '<div class="nhom-nc">' + boTruong(k, t[1]) + dsChon('cq', demBy('cq', function (d) { return d.cq; }), S.ncTimCq, 'ncTimCq', 'Tìm cơ quan…') + '</div>';
    else if (k === 'doiTac') h += '<div class="nhom-nc">' + boTruong(k, 'Đối tác chứa') + '<input class="o-nc" style="flex:none" data-nc-o="doiTac" type="search" value="' + esc(N.doiTac) + '" placeholder="vd: Toyota, Sintex" aria-label="Đối tác chứa"></div>';
    else if (k === 'phong') { var ph = demBy('phong', function (d) { return d.phong; }); h += '<div class="nhom-nc">' + boTruong(k, t[1]) + '<div class="pills">' + Object.keys(CAU_HINH.PHONG).map(function (x) { return pill('phong', x, x + ' · ' + (ph[x] || 0), N.phong.indexOf(x) >= 0); }).join('') + '</div></div>'; }
    else if (k === 'tien') h += '<div class="nhom-nc">' + boTruong(k, t[1]) + '<div class="pills">' + [['', 'Tất cả'], ['co', 'Có giá trị'], ['khong', 'Không có']].map(function (o) { return pill('tien', o[0], o[1], N.tien === o[0]); }).join('') + '</div></div>';
    else if (k === 'coSo') h += '<div class="nhom-nc">' + boTruong(k, t[1]) + '<div class="pills">' + [['', 'Tất cả'], ['co', 'Có số hiệu'], ['khong', 'Chưa có số hiệu']].map(function (o) { return pill('coSo', o[0], o[1], N.coSo === o[0]); }).join('') + '</div></div>';
  });
  var chua = TRUONG_PHU.filter(function (t) { return hien.indexOf(t) < 0; });
  if (chua.length) h += '<div class="nhom-nc ca"><div class="them-truong">' + (S.ncMoThem
    ? '<span style="font-size:13px;color:var(--chu-3)">Thêm trường lọc:</span>' + chua.map(function (t) { return '<button type="button" class="pill" data-them-truong="' + t[0] + '">+ ' + t[1] + '</button>'; }).join('')
    : '<button type="button" class="nut-them" style="min-height:38px;padding:0 14px" data-them-truong="">+ Thêm trường lọc</button>') + '</div></div>';
  var dem = ds.filter(function (d) { return quaLoc(d, N, N.kieu, ''); }).length;
  return '<div class="phu-nen" data-nen="nhap"><div class="hop-thoai" role="dialog" aria-modal="true" aria-label="Bộ lọc" style="max-width:860px">' +
    '<div class="hop-dau"><h2 style="font-size:18px;margin-right:auto">Bộ lọc</h2><button type="button" class="nut-dong" data-act="dongNC" aria-label="Đóng">×</button></div>' +
    '<div class="luoi-nc">' + h + '</div><div class="hop-chan"><button type="button" class="lk" data-act="ncXoa" style="font-size:14px;padding:10px 0">Xoá điều kiện</button>' +
    '<span style="margin-left:auto;font-size:13px;color:var(--chu-3)">Khớp <b>' + dem + '</b> văn bản</span>' +
    '<button type="button" class="nut" data-act="dongNC" style="min-height:44px">Huỷ</button><button type="button" class="nut chinh" data-act="ncApDung" style="min-height:44px;padding:0 18px">Áp dụng</button></div></div></div>';
}
function popupCT() {
  var x = timDoc(S.ct); if (!x) return '';
  var i = KQ.kq.indexOf(x), b = x.hs ? BO[x.hs] : null;
  var nhom = [['Định danh', [['Loại văn bản (cấp 1)', x.loai1], ['Loại chi tiết (cấp 2)', x.loai], ['Số ký hiệu', x.so || '(chưa đọc được)'], ['Ngày ban hành', hienNgay(x)], ['Ngày (ghi trên sheet)', x.ngayGoc && x.ngayGoc !== x.ngayIso && x.ngayGoc !== String(x.nam) ? x.ngayGoc : ''], ['Năm', String(x.nam || '')]].filter(function (r) { return r[0] !== 'Ngày (ghi trên sheet)' || r[1]; })],
    ['Chủ thể', [['Cơ quan ban hành', x.cq], ['Đối tác', x.doiTac]]],
    ['Nội dung', [['Trích yếu', x.trich], ['Giá trị', x.gia]]],
    ['Lưu trữ', [['Phòng', ghepDonVi(x.phong, x.cty)], ['Tên hồ sơ', x.hoSo], ['Thùng', x.thung], ['File', x.file], ['Số trang', x.soTrang ? x.soTrang + ' trang' : ''], ['Vị trí trong file', x.trangTu ? (x.trangTu === x.trangDen ? 'trang ' + x.trangTu : 'trang ' + x.trangTu + '–' + x.trangDen) : '']]]];
  var than = S.tab === 'tt' ? '<div class="luoi-ct">' + nhom.map(function (g, gi) { return '<section class="nhom-ct"><h3 class="tieu-nho" style="margin:0">' + g[0] + '</h3>' + dl(g[1], 'ct-' + gi + '-') + '</section>'; }).join('') + '</div>'
    : S.tab === 'scan' ? htmlLanCan([x], 10)
    : S.tab === 'lq' ? htmlLienQuan(b ? b.ten : (x.hoSo || x.trich), b ? b.ds : [x], b ? b.ma : '')
    : b ? '<div style="display:flex;flex-direction:column;gap:8px"><b style="font-size:15px">' + esc(b.ten) + '</b><span style="font-size:13px;color:var(--chu-4)">Thùng ' + esc(b.thung) + ' · ' + b.ds.length + ' văn bản · ' + soVN(b.soTrang) + ' trang</span>' +
      '<div style="display:flex;flex-wrap:wrap;gap:8px"><button type="button" class="nut" data-xn-ca-bo="' + esc(x.id) + '" style="display:inline-flex;align-items:center;gap:6px">' + IC.mat + 'Xem cả bộ</button>' +
        '<button type="button" class="nut" data-tai-bo="' + esc(x.hs) + '" style="display:inline-flex;align-items:center;gap:6px">' + IC_TAI + 'Tải cả bộ · ' + b.nFile + ' file</button></div>' +
      b.ds.map(function (y) { return '<div class="vb-dong' + (y === x ? ' nay' : '') + '"><button type="button" class="vb-bo" data-ct="' + esc(y.id) + '" data-giu-tab="1"' + (y === x ? ' aria-current="true"' : '') + '><span class="so" style="font-size:12px;color:var(--chu-4);min-width:56px">' + y.soTrang + ' trang</span><span style="flex:1;min-width:0"><b style="font-size:12.5px">' + esc(y.loai) + ' ' + esc(y.so) + '</b><br><span style="font-size:13.5px">' + esc(y.trich) + '</span></span></button>' +
        '<button type="button" class="nut-icon" data-xn="' + esc(y.id) + '" title="Xem nhanh" aria-label="Xem nhanh ' + esc(y.file) + '">' + IC.mat + '</button>' +
        '<a class="nut-icon" href="' + linkTai(y.driveId) + '" target="_blank" rel="noopener" title="Tải xuống" aria-label="Tải ' + esc(y.file) + '">' + IC_TAI + '</a></div>'; }).join('') + '</div>'
    : '<span style="color:var(--chu-3)">Văn bản lẻ — không thuộc bộ hồ sơ nào.</span>';
  return '<div class="phu-nen" data-nen="ct"><div class="hop-thoai" role="dialog" aria-modal="true" aria-label="Chi tiết văn bản" style="max-width:960px">' +
    '<div style="padding:18px 22px 0;display:flex;flex-direction:column;gap:8px" class="ct-tren"><div class="ct-dau" style="display:flex;align-items:flex-start;gap:12px"><div style="flex:1;min-width:0;display:flex;flex-direction:column;gap:6px">' +
    '<div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center"><span class="loai" style="font-size:12px;max-width:100%">' + esc(x.loai) + '</span><span class="tt">' + esc(ghepDonVi(x.phong, x.cty)) + '</span><span class="ma" style="font-size:14px">' + esc(x.so || 'Chưa có số hiệu') + '</span>' + nutChep('ct-so', x.so) + '<span style="font-size:13px;color:var(--chu-4)">' + esc(hienNgay(x)) + '</span></div>' +
    '<div style="display:flex;gap:8px;align-items:flex-start"><h2 style="font-size:20px;line-height:1.35;overflow-wrap:anywhere">' + esc(x.trich) + '</h2>' + nutChep('ct-trich', x.trich) + '</div></div>' +
    '<button type="button" class="nut-vuong" data-act="ctTruoc" aria-label="Văn bản trước"' + (i <= 0 ? ' disabled' : '') + '>‹</button><button type="button" class="nut-vuong" data-act="ctSau" aria-label="Văn bản sau"' + (i < 0 || i >= KQ.kq.length - 1 ? ' disabled' : '') + '>›</button>' +
    '<button type="button" class="nut nut-link" data-act="chepLink" title="Sao chép link để gửi người khác mở thẳng tới đây">' + IC.link + 'Sao chép link</button>' +
    '<button type="button" class="nut-dong" data-act="dongCT" aria-label="Đóng">×</button></div>' +
    '<div class="hang-nut"><div class="cum"><button type="button" class="nut chinh nut-xem" data-xn="' + esc(x.id) + '" title="Xem nhanh văn bản này (' + (x.soTrang || '?') + ' trang)">' + IC.mat + 'Xem</button>' +
      aIc(linkTai(x.driveId), IC_TAI, 'Tải xuống file này') + aIc(linkXem(x.driveId), IC_DRIVE, 'Mở file') + '</div>' +
    (b ? '<div class="cum bo"><span class="cum-nhan">' + IC.thu + 'Cả bộ · ' + b.nFile + ' file · ' + soVN(b.soTrang) + ' tr</span>' +
      btnIc('data-xn-ca-bo="' + esc(x.id) + '"', IC.mat, 'Xem cả bộ (' + soVN(b.soTrang) + ' trang)', 'bo') + btnIc('data-tai-bo="' + esc(x.hs) + '"', IC_TAI, 'Tải cả bộ (' + b.nFile + ' file)', 'bo') + '</div>' : '') + '</div>' +
    '<div class="tabs" role="tablist">' + [['tt', 'Thông tin'], ['bo', 'Bộ hồ sơ'], ['lq', 'Hồ sơ có thể liên quan'], ['scan', 'File scan trước / sau']].map(function (t) { return '<button type="button" role="tab" data-tab="' + t[0] + '" aria-selected="' + (S.tab === t[0]) + '" class="' + (S.tab === t[0] ? 'on' : '') + '">' + t[1] + '</button>'; }).join('') + '</div></div>' +
    '<div style="padding:18px 22px 22px">' + than + '</div></div></div>';
}
/** Chi tiết một bộ hồ sơ: thông tin chung (có nút sao chép) + từng văn bản trong bộ với nút xem nhanh / tải / chi tiết. */
function popupBo() {
  var k = S.boCt, b = BO[k]; if (!b) return '';
  var dem = function (f) { return Array.from(new Set(b.ds.map(f).filter(Boolean))); };
  var cqs = dem(function (d) { return d.cq; }), dts = dem(function (d) { return d.doiTac; }), loais = dem(function (d) { return d.loai; });
  var gia = b.ds.filter(function (d) { return d.gia; }).map(function (d) { return d.gia; });
  var nhom = [['Thông tin chung', [['Tên hồ sơ', b.ten], ['Phòng', ghepDonVi(b.ds[0].phong, b.ds[0].cty)], ['Thùng', b.thung], ['Khoảng ngày', ngayBo(b)], ['Số văn bản', b.ds.length + ' văn bản'], ['Tổng số trang', soVN(b.soTrang) + ' trang']]],
    ['Chủ thể & nội dung', [['Cơ quan ban hành', cqs.join('; ')], ['Đối tác', dts.join('; ')], ['Loại văn bản', loais.join('; ')], ['Giá trị ghi trên văn bản', Array.from(new Set(gia)).join('; ')]]]];
  var dauBo = '<div class="phu-nen" data-nen="boCt"><div class="hop-thoai" role="dialog" aria-modal="true" aria-label="Chi tiết bộ hồ sơ" style="max-width:960px">' +
    '<div style="padding:18px 22px 0;display:flex;flex-direction:column;gap:8px" class="ct-tren"><div class="ct-dau" style="display:flex;align-items:flex-start;gap:12px"><div style="flex:1;min-width:0;display:flex;flex-direction:column;gap:6px">' +
    '<div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center"><span class="nhan-bo" style="font-size:12px;padding:2px 9px">' + IC.thu + 'Bộ hồ sơ · ' + b.ds.length + ' văn bản</span><span class="tt">' + esc(ghepDonVi(b.ds[0].phong, b.ds[0].cty)) + '</span><span style="font-size:13px;color:var(--chu-4)">' + esc(ngayBo(b)) + '</span></div>' +
    '<div style="display:flex;gap:8px;align-items:flex-start"><h2 style="font-size:20px;line-height:1.35;overflow-wrap:anywhere">' + esc(b.ten) + '</h2>' + nutChep('boct-ten', b.ten) + '</div></div>' +
    '<button type="button" class="nut nut-link" data-act="chepLink" title="Sao chép link để gửi người khác mở thẳng tới đây">' + IC.link + 'Sao chép link</button>' +
    '<button type="button" class="nut-dong" data-act="dongBo" aria-label="Đóng">×</button></div>' +
    '<div class="hang-nut" style="padding-bottom:14px;border-bottom:1px solid var(--vien)"><div class="cum"><button type="button" class="nut chinh nut-xem" data-xn-bo="' + esc(k) + '" title="Xem nhanh cả bộ (' + soVN(b.soTrang) + ' trang)">' + IC.mat + 'Xem cả bộ</button>' +
      btnIc('data-tai-bo="' + esc(k) + '"', IC_TAI, 'Tải cả bộ (' + b.nFile + ' file)') + '<span class="cum-nhan" style="margin-left:4px">' + b.nFile + ' file · ' + soVN(b.soTrang) + ' trang</span></div></div></div>' +
    '<div class="tabs" role="tablist" style="margin-top:-6px">' + [['tt', 'Thông tin & văn bản'], ['lq', 'Hồ sơ có thể liên quan'], ['scan', 'File scan trước / sau']].map(function (t) { return '<button type="button" role="tab" data-bo-tab-chon="' + t[0] + '" aria-selected="' + (S.boTab === t[0]) + '" class="' + (S.boTab === t[0] ? 'on' : '') + '">' + t[1] + '</button>'; }).join('') + '</div>';
  if (S.boTab === 'lq' || S.boTab === 'scan') return dauBo + '<div style="padding:18px 22px 22px">' + (S.boTab === 'lq' ? htmlLienQuan(b.ten, b.ds, k) : htmlLanCan(b.ds, 10)) + '</div></div></div>';
  return dauBo +
    '<div style="padding:18px 22px 22px;display:flex;flex-direction:column;gap:16px"><div class="luoi-ct">' + nhom.map(function (g, gi) { return '<section class="nhom-ct"><h3 class="tieu-nho" style="margin:0">' + g[0] + '</h3>' + dl(g[1], 'boct-' + gi + '-') + '</section>'; }).join('') + '</div>' +
    '<div style="display:flex;flex-direction:column;gap:8px"><h3 class="tieu-nho" style="margin:0">Các văn bản trong bộ</h3>' +
      '<div class="thanh-trang" aria-hidden="true">' + b.ds.map(function (d, i) { return '<span style="flex:' + Math.max(1, d.soTrang) + ' 1 0;background:' + MAU_VB[i % MAU_VB.length] + '"></span>'; }).join('') + '</div>' +
      b.ds.map(function (y, i) { return '<div class="vb-dong"><button type="button" class="vb-bo" data-ct="' + esc(y.id) + '"><span class="cham" style="background:' + MAU_VB[i % MAU_VB.length] + '"></span><span class="so" style="font-size:12px;color:var(--chu-4);min-width:56px">' + y.soTrang + ' trang</span><span style="flex:1;min-width:0"><b style="font-size:12.5px">' + esc(y.loai) + ' ' + esc(y.so) + '</b><br><span style="font-size:13.5px">' + esc(y.trich) + '</span><br><span style="font-size:12px;color:var(--chu-4)">' + esc(hienNgay(y)) + (y.cq ? ' · ' + esc(y.cq) : '') + '</span></span></button>' +
        '<button type="button" class="nut-icon" data-xn="' + esc(y.id) + '" title="Xem nhanh" aria-label="Xem nhanh ' + esc(y.file) + '">' + IC.mat + '</button>' +
        '<a class="nut-icon" href="' + linkTai(y.driveId) + '" target="_blank" rel="noopener" title="Tải xuống" aria-label="Tải ' + esc(y.file) + '">' + IC_TAI + '</a>' +
        '<button type="button" class="nut-icon" data-ct="' + esc(y.id) + '" title="Xem đầy đủ chi tiết" aria-label="Xem chi tiết ' + esc(y.file) + '">' + IC.mo + '</button></div>'; }).join('') +
    '</div></div></div></div>';
}
var IC_DRIVE = '<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M8 3h8l6 10-4 7H6l-4-7z"/><path d="m8 3 6 10H2M16 3l-6 10 4 7"/></svg>';
/** Nút chỉ có icon: chữ giải thích nằm ở tooltip (title) và aria-label. */
function btnIc(attr, ic, ten, kieu) { return '<button type="button" class="nut-ic' + (kieu ? ' ' + kieu : '') + '" ' + attr + ' title="' + esc(ten) + '" aria-label="' + esc(ten) + '">' + ic + '</button>'; }
function aIc(href, ic, ten) { return '<a class="nut-ic" href="' + href + '" target="_blank" rel="noopener" title="' + esc(ten) + '" aria-label="' + esc(ten) + '">' + ic + '</a>'; }
function linkTai(id) { return linkFile(id, true); }
function linkXem(id) { return linkFile(id); }
var IC_TAI = '<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11m0 0-4-4m4 4 4-4M5 19h14"/></svg>';
/** Cột phải của xem nhanh: văn bản đang xem, danh sách văn bản trong bộ, nút tải / chi tiết. Vẽ lại riêng khi cuộn (không nạp lại khung xem). */
function benXN() {
  var X = S.xn, b = X.bo ? BO[X.bo] : null, d = timDoc(X.id) || (b && b.ds[0]), ds = b ? b.ds : [d];
  return '<div class="thuoc"><span style="font-size:12px;color:var(--chu-3)">Đang xem' + (b ? ' · văn bản ' + (ds.indexOf(d) + 1) + '/' + ds.length : '') + '</span><b>' + esc(d.loai) + ' <span class="ma">' + esc(d.so) + '</span></b><span>' + esc(d.trich) + '</span><span style="font-size:12px;color:var(--chu-4)">' + esc(hienNgay(d)) + (d.cq ? ' · ' + esc(d.cq) : '') + '</span></div>' +
    (b ? '<div style="display:flex;align-items:center;gap:8px;margin-top:4px"><span class="tieu-nho" style="margin:0;flex:1">Các văn bản trong bộ</span>' +
      '<button type="button" class="lk" data-act="xnCaBo">' + (X.caBo ? 'Chỉ xem văn bản này' : 'Xem cả bộ · ' + soVN(b.soTrang) + ' trang') + '</button></div>' +
      '<div class="ds-bo">' + ds.map(function (y, j) {
        return '<div class="muc-bo' + (y === d ? ' dang-xem' : '') + '" style="display:flex;align-items:flex-start;gap:4px"><button type="button" data-xn-chon="' + esc(y.id) + '"' + (y === d ? ' aria-current="true"' : '') + ' style="border-bottom:0"><span class="cham" style="background:' + MAU_VB[j % MAU_VB.length] + '"></span><span style="flex:1;min-width:0"><b>' + esc(y.loai) + '</b><br>' + esc(y.trich) + '</span><span class="so" style="font-size:12px;color:var(--chu-4);white-space:nowrap">' + y.soTrang + ' tr.</span></button>' +
          '<a class="nut-icon" style="width:30px;height:30px;margin-top:6px" href="' + linkTai(y.driveId) + '" target="_blank" rel="noopener" title="Tải file này" aria-label="Tải ' + esc(y.file) + '">' + IC_TAI + '</a></div>';
      }).join('') + '</div>' : '') +
    '<div style="margin-top:auto;display:flex;flex-direction:column;gap:8px"><div class="cum">' +
    '<button type="button" class="nut chinh nut-xem" style="flex:1;justify-content:center" data-ct="' + esc(d.id) + '" data-tu-xn="1" title="Xem đầy đủ chi tiết văn bản đang xem">' + IC.mo + 'Chi tiết</button>' +
    (b && X.caBo ? btnIc('data-act="taiBo"', IC_TAI, 'Tải cả bộ (' + b.nFile + ' file)', 'bo') : aIc(linkTai(d.driveId), IC_TAI, 'Tải xuống file này')) +
    aIc(linkXem(d.driveId), IC_DRIVE, 'Mở file đang xem') + btnIc('data-act="chepLink"', IC.link, X.caBo ? 'Sao chép link cả bộ để gửi người khác' : 'Sao chép link văn bản đang xem để gửi người khác') + '</div>' +
    '<span style="font-size:12px;color:var(--chu-4)">' + (CAU_HINH.MAY_CHU ? 'Xem và tải cần tài khoản có quyền xem hồ sơ.' : 'Bản thử: chưa có file thật.') + '</span></div>';
}
/** Văn bản là một phần của file: khung xem chỉ gồm trang của văn bản đó; không thì rỗng. */
function linkCat(d) { return viTri(d) && d.driveId ? linkKhung(d.driveId, d.trangTu, d.trangDen) : ''; }
function popupXN() {
  var X = S.xn, b = X.bo ? BO[X.bo] : null, d = timDoc(X.id) || (b && b.ds[0]);
  if (!d) return '';
  var ds = b ? b.ds : [d], i = ds.indexOf(d), caBo = b && X.caBo;
  var khung = caBo
    ? '<div class="xem-cuon" id="xemCuon">' + ds.map(function (y, j) {
        var cat = linkCat(y), trung = !cat && ds.findIndex(function (z) { return z.driveId === y.driveId && !linkCat(z); }) < j, vt = y.trangTu ? ' · tr. ' + y.trangTu + (y.trangDen > y.trangTu ? '–' + y.trangDen : '') : '';
        return '<section class="xn-phan" data-vb="' + esc(y.id) + '"><div class="xn-nhan"><span class="cham" style="background:' + MAU_VB[j % MAU_VB.length] + ';margin:0"></span><b>' + (j + 1) + '. ' + esc(y.loai) + '</b><span>' + esc(y.trich) + '</span><span class="so">' + y.soTrang + ' trang' + vt + '</span></div>' +
          (trung ? '' : '<div class="xn-khung" data-trang="' + Math.max(1, cat ? y.soTrang : (y.tongTrangFile || y.soTrang)) + '" title="' + esc(y.file) + '" data-src="' + esc(cat || linkKhung(y.driveId)) + '"></div>') + '</section>';
      }).join('') + '</div>'
    : '<iframe title="Xem nhanh ' + esc(d.file) + '" src="' + esc(linkCat(d) || linkKhung(d.driveId)) + '" allow="autoplay"></iframe>';
  return '<div class="phu-nen xn" data-nen="xn"><div class="hop-thoai" role="dialog" aria-modal="true" aria-label="Xem nhanh" style="max-width:1200px;overflow:hidden">' +
    '<div class="hop-dau" style="flex-wrap:wrap;padding:12px 16px"><div style="flex:1 1 320px;min-width:0"><b style="font-size:16px;display:block">' + esc(b ? b.ten : d.loai + (d.so ? ' ' + d.so : '')) + '</b>' +
    '<span style="font-size:12.5px;color:var(--chu-4)">' + (caBo ? 'Cả bộ · ' + b.nFile + ' file · ' + soVN(b.soTrang) + ' trang' : esc(d.file) + ' · ' + (d.soTrang || '?') + ' trang' + (viTri(d) ? ' · ' + viTri(d) : '') + (b ? ' · văn bản ' + (i + 1) + '/' + ds.length + ' trong bộ' : '')) + '</span></div>' +
    (b ? '<button type="button" class="nut-vuong" data-act="xnTruoc" aria-label="Văn bản trước"' + (i <= 0 ? ' disabled' : '') + '>‹</button><button type="button" class="nut-vuong" data-act="xnSau" aria-label="Văn bản sau"' + (i >= ds.length - 1 ? ' disabled' : '') + '>›</button>' : '') +
    '<button type="button" class="nut-dong" data-act="dongXN" aria-label="Đóng xem nhanh">×</button></div>' +
    '<div class="xem-than">' + khung + '<div class="xem-ben" id="xemBen">' + benXN() + '</div></div></div></div>';
}
/** Cả bộ: mỗi file một khung xem xếp dọc, cao đủ số trang để cuộn liền một mạch như một file. */
function coKhungXN() {
  var c = $('#xemCuon'); if (!c) return;
  // Bộ vài trăm văn bản: tạo mọi khung PDF một lúc làm trang đứng cả phút — để ô trống đúng chiều cao, cuộn gần tới mới tạo khung
  var khung = c.querySelectorAll('.xn-khung'), w = (khung[0] && khung[0].clientWidth) || 600;
  khung.forEach(function (f) { f.style.height = Math.round(+f.dataset.trang * (w * 1.33 + 14) + 64) + 'px'; });
  var nap = function (o) {
    var f = document.createElement('iframe'); f.className = 'xn-khung'; f.title = o.title; f.style.height = o.style.height; f.src = o.dataset.src;
    o.replaceWith(f);
  };
  var io = new IntersectionObserver(function (ds) {
    ds.forEach(function (x) {
      clearTimeout(x.target._hen);
      if (x.isIntersecting) x.target._hen = setTimeout(function () { io.unobserve(x.target); if (x.target.isConnected) nap(x.target); }, 150);   // lướt nhanh qua thì không tải
    });
  }, { root: c, rootMargin: '900px 0px' });
  khung.forEach(function (f) { io.observe(f); });
  var hen2;
  c.addEventListener('scroll', function () {
    clearTimeout(hen2);
    hen2 = setTimeout(function () {
      var top = c.getBoundingClientRect().top + 90, id = null;
      c.querySelectorAll('.xn-phan').forEach(function (p) { if (p.getBoundingClientRect().top <= top) id = p.dataset.vb; });
      id = id || c.querySelector('.xn-phan').dataset.vb;
      if (S.xn && id !== S.xn.id) { S.xn.id = id; capNhatDauXN(); }
    }, 80);
  });
}
function capNhatDauXN() {
  var ben = $('#xemBen'), y = ben.scrollTop, dc = ben.querySelector('.ds-bo'), yd = dc ? dc.scrollTop : 0;
  ben.innerHTML = benXN(); ben.scrollTop = y; if ((dc = ben.querySelector('.ds-bo'))) dc.scrollTop = yd;
  var m = !manNho() && ben.querySelector('.muc-bo.dang-xem'); if (m) m.scrollIntoView({ block: 'nearest' });
  var b = BO[S.xn.bo], i = b.ds.indexOf(timDoc(S.xn.id)), nut = document.querySelectorAll('[data-nen="xn"] .hop-dau .nut-vuong');
  if (nut.length === 2) { nut[0].disabled = i <= 0; nut[1].disabled = i >= b.ds.length - 1; }
}
function toiPhan(id) { var p = document.querySelector('.xn-phan[data-vb="' + CSS.escape(id) + '"]'); if (p) { $('#xemCuon').scrollTop += p.getBoundingClientRect().top - $('#xemCuon').getBoundingClientRect().top; if (manNho()) document.querySelector('.phu-nen.xn').scrollTop = 0; S.xn.id = id; capNhatDauXN(); } }

/* ---------- sự kiện ---------- */
function datTrang1() { S.trang = 1; S.moPhai = false; }   // đổi từ khoá / bộ lọc: về trang 1, đóng thẻ chi tiết
var hen;
$('#oTim').addEventListener('input', function (e) {
  S.q = e.target.value; $('#xoaQ').hidden = !S.q;
  if (!S.sapTay) { if (!phanTich(S.q).rong) { S.sap = 'lq'; S.chieu = -1; } else if (S.sap === 'lq') { S.sap = 'ngay'; S.chieu = -1; } }
  // trường do bấm gợi ý / bộ lọc đã lưu tự đặt chỉ đúng với từ đó: gõ từ khác (kể cả bôi đen gõ đè) thì về Tất cả trường, kẻo tìm gì cũng không ra
  if (S.truongTuDong) { S.truong = 'tat'; S.truongTuDong = false; $('#chonTruong').value = 'tat'; }
  if (!S.q) S.sapTay = false;
  henGoiY(); clearTimeout(hen); hen = setTimeout(function () { datTrang1(); ve(); }, DOCS.length > 60000 ? 260 : 150);
});
$('#oTim').addEventListener('keydown', function (e) {
  var hop = $('#goiYTim'), mo = !hop.hidden && GOI_Y.length;
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    if (!mo) return; e.preventDefault();
    // -1 = chưa chọn gợi ý nào (Enter thì tìm theo chữ đã gõ)
    if (e.key === 'ArrowDown') GY_CHON = GY_CHON + 1 >= GOI_Y.length ? -1 : GY_CHON + 1;
    else GY_CHON = GY_CHON - 1 < -1 ? GOI_Y.length - 1 : GY_CHON - 1;
    hop.querySelectorAll('[data-gy]').forEach(function (b) { b.classList.toggle('on', +b.dataset.gy === GY_CHON); if (+b.dataset.gy === GY_CHON) b.scrollIntoView({ block: 'nearest' }); });
  } else if (e.key === 'Enter') { if (mo && GY_CHON >= 0) { e.preventDefault(); chonGoiY(GY_CHON); } else { hop.hidden = true; clearTimeout(hen); datTrang1(); ve(); } }
  else if (e.key === 'Escape') { if (!hop.hidden) { hop.hidden = true; e.stopPropagation(); } }
});
$('#oTim').addEventListener('focus', veGoiY);
$('#oTim').addEventListener('blur', function () { setTimeout(function () { $('#goiYTim').hidden = true; }, 150); });
$('#goiYTim').addEventListener('mousedown', function (e) { var b = e.target.closest('[data-gy]'); e.preventDefault(); if (b) chonGoiY(+b.dataset.gy); });
$('#nutMatDo').addEventListener('click', function () { var g = !document.body.classList.contains('gon'); document.body.classList.toggle('gon', g); try { localStorage.setItem('vtm_tc2_gon', g ? '1' : ''); } catch (x) {} veThanh(); });
try { if (localStorage.getItem('vtm_tc2_gon')) document.body.classList.add('gon'); } catch (x) {}
$('#xoaQ').addEventListener('click', function () {
  S.q = ''; $('#oTim').value = ''; this.hidden = true; S.sapTay = false; S.moPhai = false;
  if (S.truongTuDong) { S.truong = 'tat'; S.truongTuDong = false; $('#chonTruong').value = 'tat'; }
  ve(); $('#oTim').focus();
});
$('#chonTruong').innerHTML = TRUONG.map(function (t) { return '<option value="' + t[0] + '">' + t[1] + '</option>'; }).join('');
$('#chonTruong').addEventListener('change', function (e) { S.truong = e.target.value; S.truongTuDong = false; datTrang1(); ve(); });
$('#chonCty').addEventListener('change', function (e) { S.cty = e.target.value; doiPhamVi(); });
$('#chonPhong').addEventListener('change', function (e) { S.pb = e.target.value; doiPhamVi(); });
$('#timLoai').addEventListener('input', function (e) { S.timLoai = e.target.value; veTrai(); });
$('#chinhXac').checked = S.cx;
$('#chinhXac').addEventListener('change', function (e) { S.cx = e.target.checked; try { localStorage.setItem('vtm_tc2_chinh_xac', S.cx ? '1' : '0'); } catch (x) {} datTrang1(); ve(); });
$('#sapDt').addEventListener('change', function (e) { var v = e.target.value.split('|'); S.sap = v[0]; S.chieu = +v[1]; S.sapTay = S.sap !== 'lq'; datTrang1(); ve(); });
$('#chonNam').addEventListener('change', function (e) { S.nam = e.target.value; datTrang1(); ve(); });
document.addEventListener('input', function (e) {
  var t = e.target;
  if (t.dataset && t.dataset.cot) { S.cot[t.dataset.cot] = t.value; datTrang1(); clearTimeout(hen); hen = setTimeout(ve, 150); return; }
  if (t.id === 'ncTimCq' || t.id === 'ncTimLoai' || t.id === 'ncTimLoai2') { var id = t.id; S[id] = t.value; var vt = t.selectionStart, nenY = $('.phu-nen').scrollTop; vePopup(); $('.phu-nen').scrollTop = nenY; var o = $('#' + id); if (o) { o.focus(); o.setSelectionRange(vt, vt); } }
  else if (t.dataset && t.dataset.ncO && S.nhap) { S.nhap[t.dataset.ncO] = t.value; capNhatDemNC(); }
});
function capNhatDemNC() { var b = document.querySelector('.hop-chan b'); if (b) b.textContent = KQ.khop.filter(function (d) { return quaLoc(d, S.nhap, S.nhap.kieu, ''); }).length; }
function thongBao(s) { var t = document.createElement('div'); t.className = 'toast'; t.textContent = s; document.body.appendChild(t); setTimeout(function () { t.remove(); }, 1800); }
var hanhDong = {
  moNC: function () { S.nhap = JSON.parse(JSON.stringify(S.nc)); S.nhap.kieu = S.kieu; S.nhap.nam = S.nam; S.nhap.loai = S.loai.slice(); S.ncTimCq = ''; S.ncTimLoai = ''; S.ncTimLoai2 = ''; S.ncMoThem = false; },
  dongNC: function () { S.nhap = null; },
  ncXoa: function () { S.nhap = NC_RONG(); S.nhap.kieu = 'tat'; S.nhap.nam = ''; S.nhap.loai = []; },
  ncApDung: function () { var N = S.nhap; S.kieu = N.kieu; S.nam = N.nam; S.loai = N.loai; delete N.kieu; delete N.nam; delete N.loai; S.nc = N; S.nhap = null; datTrang1(); },
  xoaLoc: function () { S.nam = ''; S.loai = []; S.kieu = 'tat'; S.nc = NC_RONG(); datTrang1(); },
  xoaCot: function () { S.cot = COT_RONG(); document.querySelectorAll('[data-cot]').forEach(function (o) { o.value = ''; }); },
  xoaHet: function () { hanhDong.xoaLoc(); hanhDong.xoaCot(); S.q = ''; $('#oTim').value = ''; $('#xoaQ').hidden = true; },
  loaiHet: function () { S.loaiHet = !S.loaiHet; },
  moHet: function () {
    var tr = KQ.nhom.slice((S.trang - 1) * CO, S.trang * CO).filter(function (g) { return g.hs; }), het = tr.every(function (g) { return laMo(g.hs); });
    tr.forEach(function (g) { S.mo[g.hs] = !het; });
  },
  trangTruoc: function () { S.trang = Math.max(1, S.trang - 1); lenDau(); },
  trangSau: function () { S.trang++; lenDau(); },
  dongCT: function () { S.ct = null; },
  dongPhai: function () { S.moPhai = false; },
  dongBo: function () { S.boCt = null; },
  chepLink: function () { chepLinkChiaSe(); },
  ctTruoc: function () { var i = KQ.kq.indexOf(timDoc(S.ct)); if (i > 0) S.ct = S.sel = KQ.kq[i - 1].id; },
  ctSau: function () { var i = KQ.kq.indexOf(timDoc(S.ct)); if (i >= 0 && i < KQ.kq.length - 1) S.ct = S.sel = KQ.kq[i + 1].id; },
  dongXN: function () { S.xn = null; },
  xnTruoc: function () { buocXN(-1); }, xnSau: function () { buocXN(1); },
  xnCaBo: function () { S.xn = { bo: S.xn.bo, id: S.xn.id, caBo: !S.xn.caBo }; },
  taiBo: function () { taiCaBo(S.xn.bo); }
};
function manNho() { return window.matchMedia('(max-width:900px)').matches; }
function veHopCot() {
  var h = $('#hopCot');
  h.innerHTML = '<div style="display:flex;align-items:center;gap:8px"><h3 style="flex:1">Cột hiển thị</h3><button type="button" class="nut-dong" style="width:32px;height:32px;font-size:16px" data-cot-act="dong" aria-label="Đóng">×</button></div>' +
    '<div class="ds-cot">' + CFG.thuTu.map(function (id, i) {
      var c = COT_MAP[id];
      return '<div class="dong-cot"><label><input type="checkbox" data-cot-hien="' + id + '"' + (an(id) ? '' : ' checked') + '>' + esc(c.ten) + (CFG.rong[id] ? ' <small>' + Math.round(CFG.rong[id]) + 'px</small>' : '') + '</label>' +
        '<button type="button" class="nut-mui" data-cot-len="' + i + '"' + (i === 0 ? ' disabled' : '') + ' aria-label="Đưa ' + esc(c.ten) + ' lên" title="Lên">↑</button>' +
        '<button type="button" class="nut-mui" data-cot-xuong="' + i + '"' + (i === CFG.thuTu.length - 1 ? ' disabled' : '') + ' aria-label="Đưa ' + esc(c.ten) + ' xuống" title="Xuống">↓</button></div>';
    }).join('') + '</div>' +
    '<span style="font-size:12px;color:var(--chu-4)">Kéo mép phải tiêu đề cột để đổi độ rộng · bấm đúp mép để về mặc định.</span>' +
    '<div class="hai-cot-cot"><div><h3 style="margin-bottom:6px">Trích yếu</h3><div class="lua-chon"><button type="button" class="pill' + (CFG.trichGon ? '' : ' on') + '" data-cot-act="trichDu">Hiện đầy đủ</button><button type="button" class="pill' + (CFG.trichGon ? ' on' : '') + '" data-cot-act="trichGon">Rút gọn 2 dòng</button></div></div>' +
    '<div><h3 style="margin-bottom:6px">Mật độ dòng</h3><div class="lua-chon"><button type="button" class="pill' + (document.body.classList.contains('gon') ? '' : ' on') + '" data-cot-act="thoang">Thoáng</button><button type="button" class="pill' + (document.body.classList.contains('gon') ? ' on' : '') + '" data-cot-act="gon">Gọn</button></div></div></div>' +
    '<div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="nut" data-cot-act="rong">Đặt lại độ rộng</button><button type="button" class="nut" data-cot-act="macDinh">Về mặc định</button></div>';
}
function moHopCot() { veHopCot(); $('#hopCot').hidden = false; }
window.addEventListener('resize', function () { $('#goiYTim').hidden = true; if (DOCS.length) veDauBang(); });
function doiCot() { luuCfg(); KHOA_LOC = ''; document.body.classList.toggle('trich-gon', CFG.trichGon); ve(); if (!$('#hopCot').hidden) veHopCot(); }
document.body.classList.toggle('trich-gon', CFG.trichGon);
$('#nutCot').addEventListener('click', function (e) { e.stopPropagation(); if ($('#hopCot').hidden) moHopCot(); else $('#hopCot').hidden = true; });
$('#hopCot').addEventListener('click', function (e) {
  e.stopPropagation();
  var t = e.target, el;
  if ((el = t.closest('[data-cot-hien]'))) {
    var id = el.dataset.cotHien;
    if (!el.checked && cotHien().length <= 1) { el.checked = true; return thongBao('Cần giữ ít nhất 1 cột'); }
    CFG.an[id] = !el.checked; if (!el.checked && S.cot[id]) { delete S.cot[id]; }
    return doiCot();
  }
  if ((el = t.closest('[data-cot-len]')) || (el = t.closest('[data-cot-xuong]'))) {
    var i = +(el.dataset.cotLen || el.dataset.cotXuong), j = el.dataset.cotLen !== undefined ? i - 1 : i + 1;
    var tmp = CFG.thuTu[i]; CFG.thuTu[i] = CFG.thuTu[j]; CFG.thuTu[j] = tmp; return doiCot();
  }
  if (!(el = t.closest('[data-cot-act]'))) return;
  var a = el.dataset.cotAct;
  if (a === 'dong') { $('#hopCot').hidden = true; return; }
  if (a === 'trichDu' || a === 'trichGon') CFG.trichGon = a === 'trichGon';
  else if (a === 'gon' || a === 'thoang') { document.body.classList.toggle('gon', a === 'gon'); try { localStorage.setItem('vtm_tc2_gon', a === 'gon' ? '1' : ''); } catch (x) {} }
  else if (a === 'rong') CFG.rong = {};
  else if (a === 'macDinh') { CFG = CFG_MAC(); }
  doiCot();
});
document.addEventListener('click', function (e) { var h = $('#hopCot'); if (!h.hidden && !h.contains(e.target) && e.target !== $('#nutCot')) h.hidden = true; });
// kéo mép tiêu đề để đổi độ rộng cột
var KEO = null, VUA_KEO = 0;
document.addEventListener('pointerdown', function (e) {
  var k = e.target.closest && e.target.closest('[data-keo]'); if (!k) return;
  e.preventDefault(); e.stopPropagation();
  var id = k.dataset.keo, th = k.parentNode;
  KEO = { id: id, x: e.clientX, w: th.getBoundingClientRect().width, col: document.querySelector('col[data-col="' + id + '"]'), k: k };
  k.classList.add('dang'); document.body.classList.add('dang-keo');
});
document.addEventListener('pointermove', function (e) {
  if (!KEO) return;
  var w = Math.max(56, Math.round(KEO.w + e.clientX - KEO.x));
  KEO.col.style.width = w + 'px'; KEO.moi = w;
});
document.addEventListener('pointerup', function () {
  if (!KEO) return;
  if (KEO.moi) { CFG.rong[KEO.id] = KEO.moi; luuCfg(); VUA_KEO = Date.now(); veDauBang(); }
  KEO.k.classList.remove('dang'); document.body.classList.remove('dang-keo'); KEO = null;
});
document.addEventListener('dblclick', function (e) { var k = e.target.closest && e.target.closest('[data-keo]'); if (k) { delete CFG.rong[k.dataset.keo]; luuCfg(); veDauBang(); } });
/** Đổi trang: đưa đầu danh sách lên ngay dưới thanh tìm. */
function lenDau() { var y = $('.giua').getBoundingClientRect().top + window.scrollY - (manNho() ? 0 : $('.tim').offsetHeight) - 8; if (window.scrollY > y) window.scrollTo({ top: y }); }
/** Tải lần lượt mọi file của bộ (cách nhau 0,7 giây để trình duyệt không gộp / chặn). */
function taiCaBo(hs) {
  var ds = BO[hs].ds.filter(function (y, i, a) { return a.findIndex(function (z) { return z.driveId === y.driveId; }) === i; });
  ds.forEach(function (y, i) { setTimeout(function () { var a = document.createElement('a'); a.href = linkTai(y.driveId); a.target = '_blank'; a.rel = 'noopener'; document.body.appendChild(a); a.click(); a.remove(); }, i * 700); });
  thongBao('Đang tải ' + ds.length + ' file — nếu trình duyệt chặn cửa sổ bật lên, hãy cho phép.');
}
function buocXN(n) { var b = BO[S.xn.bo]; if (!b) return; var i = b.ds.indexOf(timDoc(S.xn.id)); var j = Math.min(b.ds.length - 1, Math.max(0, (i < 0 ? 0 : i) + n)); if (S.xn.caBo) { toiPhan(b.ds[j].id); return true; } S.xn = { bo: S.xn.bo, id: b.ds[j].id }; }
document.addEventListener('click', function (e) {
  var t = e.target, el;
  // bấm ra ngoài vùng dòng + thẻ chi tiết (và các popup mở từ đó): đóng thẻ
  if (S.moPhai && !t.closest('#than tr, #cotPhai, #popup')) { S.moPhai = false; ve(); }
  if ((el = t.closest('[data-chep]'))) {
    var k = el.dataset.chep, v = CHEP[k];
    try { navigator.clipboard.writeText(v).catch(function () {}); } catch (x) {}
    S.chepK = k; el.classList.add('da'); el.innerHTML = IC.da;
    setTimeout(function () { if (S.chepK === k) { S.chepK = ''; document.querySelectorAll('[data-chep="' + CSS.escape(k) + '"]').forEach(function (b) { b.classList.remove('da'); b.innerHTML = IC.chep; }); } }, 1600);
    return;
  }
  if ((el = t.closest('[data-act="luuBoLoc"]'))) { luuBoLoc(); veLuu(); return; }
  if ((el = t.closest('[data-act]'))) { var act = el.dataset.act; if ((act === 'xnTruoc' || act === 'xnSau') && S.xn && S.xn.caBo) { buocXN(act === 'xnTruoc' ? -1 : 1); return; } if (act === 'taiBo') { hanhDong.taiBo(); return; } if (act === 'chepLink') { chepLinkChiaSe(); return; } hanhDong[act](); ve(); return; }
  if ((el = t.closest('[data-goi-y]'))) { S.q = el.dataset.goiY; $('#oTim').value = S.q; $('#xoaQ').hidden = false; S.truong = 'tat'; $('#chonTruong').value = 'tat'; datTrang1(); ve(); return; }
  if ((el = t.closest('[data-loai]'))) { var l = el.dataset.loai; S.loai = S.loai.indexOf(l) >= 0 ? S.loai.filter(function (x) { return x !== l; }) : S.loai.concat(l); datTrang1(); ve(); return; }
  if ((el = t.closest('[data-kieu]'))) { S.kieu = el.dataset.kieu; datTrang1(); ve(); return; }
  if ((el = t.closest('[data-chip]'))) { CHIP_BO[+el.dataset.chip](); datTrang1(); ve(); return; }
  if ((el = t.closest('[data-sap]')) && Date.now() - VUA_KEO > 300) { var c = el.dataset.sap; if (S.sap === c) S.chieu = -S.chieu; else { S.sap = c; S.chieu = c === 'ngay' ? -1 : 1; } S.sapTay = true; ve(); return; }
  if ((el = t.closest('[data-goi-y-rong]'))) { apTrangThai(GOI_Y_RONG[+el.dataset.goiYRong].moi); ve(); return; }
  if ((el = t.closest('[data-thoi-gian]'))) {
    var tg = el.dataset.thoiGian, on = el.classList.contains('on'), y = new Date().getFullYear();
    if (tg === '3nam') { S.nam = ''; S.nc.tuNgay = on ? '' : (y - 2) + '-01-01'; S.nc.denNgay = ''; } else { S.nam = on ? '' : tg.slice(3); if (!on) { S.nc.tuNgay = ''; S.nc.denNgay = ''; } }
    datTrang1(); ve(); return;
  }
  if ((el = t.closest('[data-luu-ap]'))) { apTrangThai(docLuu()[+el.dataset.luuAp]); S.truongTuDong = S.truong !== 'tat'; S.nhap = null; ve(); return; }
  if ((el = t.closest('[data-luu-xoa]'))) { var dsl = docLuu(); dsl.splice(+el.dataset.luuXoa, 1); ghiLuu(dsl); veLuu(); if (S.nhap) vePopup(); return; }
  if ((el = t.closest('[data-nc]')) && S.nhap) {
    var n = el.dataset.nc, g = el.dataset.gt;
    if (n === 'phong' || n === 'cq' || n === 'loai' || n === 'loai2') S.nhap[n] = S.nhap[n].indexOf(g) >= 0 ? S.nhap[n].filter(function (x) { return x !== g; }) : S.nhap[n].concat(g);
    else S.nhap[n] = g;
    var cuons = Array.from(document.querySelectorAll('.vien-ds, .phu-nen')).map(function (c) { return c.scrollTop; });
    vePopup(); document.querySelectorAll('.vien-ds, .phu-nen').forEach(function (c, i) { c.scrollTop = cuons[i] || 0; });
    return;
  }
  if ((el = t.closest('[data-them-truong]')) && S.nhap) { var tt = el.dataset.themTruong; if (tt) { S.ncThem.push(tt); S.ncMoThem = false; } else S.ncMoThem = true; vePopup(); return; }
  if ((el = t.closest('[data-bo-truong]')) && S.nhap) { var bt = el.dataset.boTruong; S.ncThem = S.ncThem.filter(function (x) { return x !== bt; }); S.nhap[bt] = Array.isArray(S.nhap[bt]) ? [] : ''; vePopup(); return; }
  if ((el = t.closest('[data-nc-nam]')) && S.nhap) {
    var nn = el.dataset.ncNam, on2 = el.classList.contains('on'), yy = new Date().getFullYear();
    if (nn === '3nam') { S.nhap.nam = ''; S.nhap.tuNgay = on2 ? '' : (yy - 2) + '-01-01'; S.nhap.denNgay = ''; } else { S.nhap.nam = on2 ? '' : nn.slice(3); if (!on2) { S.nhap.tuNgay = ''; S.nhap.denNgay = ''; } }
    vePopup(); return;
  }
  if ((el = t.closest('[data-tab]'))) { S.tab = el.dataset.tab; S.lcLech = 0; S.lqTrang = 0; vePopup(); return; }
  if ((el = t.closest('[data-xn-chon]'))) { if (S.xn.caBo) { toiPhan(el.dataset.xnChon); return; } S.xn = { bo: S.xn.bo, id: el.dataset.xnChon }; vePopup(); return; }
  if ((el = t.closest('[data-lc-lech]'))) { S.lcLech = +el.dataset.lcLech; vePopup(); return; }
  if ((el = t.closest('[data-lq-trang]'))) { S.lqTrang = +el.dataset.lqTrang; vePopup(); return; }
  if ((el = t.closest('[data-bo-tab-chon]'))) { S.boTab = el.dataset.boTabChon; S.lcLech = 0; S.lqTrang = 0; vePopup(); return; }
  if ((el = t.closest('[data-bo-ct]'))) { S.boCt = el.dataset.boCt; S.boTab = el.dataset.boTab || 'tt'; S.ct = null; S.lcLech = 0; S.lqTrang = 0; ve(); return; }
  if ((el = t.closest('[data-tai-bo]'))) { taiCaBo(el.dataset.taiBo); return; }
  if ((el = t.closest('[data-xn-ca-bo]'))) { var dcb = timDoc(el.dataset.xnCaBo); S.xn = { bo: dcb.hs, id: dcb.id, caBo: true }; vePopup(); setTimeout(function () { toiPhan(dcb.id); }, 50); return; }
  if ((el = t.closest('[data-xn-bo]'))) { var bk = el.dataset.xnBo; S.xn = { bo: bk, id: BO[bk].ds[0].id, caBo: true }; ve(); return; }
  if ((el = t.closest('[data-xn]'))) {
    var d = timDoc(el.dataset.xn);
    // nút mắt trong "File scan trước / sau": file đó cũng thành file đang xem (chi tiết đổi sang nó, danh sách xoay quanh nó)
    if (el.classList.contains('lc-mat')) { S.ct = d.id; S.tab = 'scan'; S.lcLech = 0; S.sel = d.id; }
    S.xn = { id: d.id, bo: d.hs || '' }; if (!S.ct) S.sel = d.id; ve(); return; }
  if ((el = t.closest('[data-ct]'))) { S.ct = S.sel = el.dataset.ct; if (!el.dataset.giuTab) S.tab = el.dataset.tabMo || 'tt'; S.lcLech = 0; S.lqTrang = 0; if (el.dataset.tuXn) S.xn = null; ve(); return; }
  if ((el = t.closest('[data-chon-con]'))) { var dc = timDoc(el.dataset.chonCon); S.sel = dc.id; if (dc.hs) S.mo[dc.hs] = true; ve(); return; }
  if ((el = t.closest('[data-bo-mo]')) || (el = t.closest('tr[data-bo]'))) { var hs = el.dataset.boMo || el.dataset.bo, moLai = !laMo(hs); S.mo[hs] = moLai;
    if (S.moPhai && S.sel === 'bo:' + hs && !moLai) S.moPhai = false; else { S.sel = 'bo:' + hs; S.moPhai = true; }
    ve(); return; }
  if ((el = t.closest('[data-chon-vb]')) || (el = t.closest('tr[data-chon]'))) { var idv = el.dataset.chonVb || el.dataset.chon;
    if (manNho()) { S.sel = idv; S.ct = idv; S.tab = 'tt'; }
    else if (S.moPhai && S.sel === idv) S.moPhai = false;   // bấm lại đúng dòng đang mở: đóng thẻ
    else { S.sel = idv; S.moPhai = true; }
    ve(); return; }
  if ((el = t.closest('[data-nen]')) && t === el) { var k2 = el.dataset.nen; S[k2] = null; ve(); }
});
document.addEventListener('keydown', function (e) {
  if (e.key !== 'Escape') return;
  if (S.xn) S.xn = null; else if (S.ct) S.ct = null; else if (S.boCt) S.boCt = null; else if (S.nhap) S.nhap = null; else if (S.moPhai) S.moPhai = false; else return;
  ve();
});
/* ---------- link chia sẻ: mỗi chi tiết văn bản / bộ hồ sơ có link mở thẳng tới nó ----------
   Dạng ?pb=<phòng>&bo=<khoá bộ> hoặc &vb=<driveId>:<trang bắt đầu> (không dùng id dòng vì đọc lại AI làm đổi số dòng). */
var CHO_MO = null;
function docLink(q) {
  var p = {}; String(q || '').replace(/^[?#]/, '').split('&').forEach(function (x) { var i = x.indexOf('='); if (i > 0) { try { p[x.slice(0, i)] = decodeURIComponent(x.slice(i + 1)); } catch (e) {} } });
  return p.bo || p.vb ? p : null;
}
function maLink() {
  var d, q = '', x = S.xn;
  if (S.ct && (d = timDoc(S.ct))) q = 'vb=' + encodeURIComponent(d.driveId + ':' + (d.trangTu || 0));
  else if (S.boCt && BO[S.boCt]) { d = BO[S.boCt].ds[0]; q = 'bo=' + encodeURIComponent(S.boCt); }
  else if (x && x.bo && x.caBo && BO[x.bo]) { d = BO[x.bo].ds[0]; q = 'bo=' + encodeURIComponent(x.bo); }
  else if (x && (d = timDoc(x.id))) q = 'vb=' + encodeURIComponent(d.driveId + ':' + (d.trangTu || 0));
  return q ? (NHIEU_DON_VI ? 'cty=' + encodeURIComponent(d.cty) + '&' : '') + 'pb=' + encodeURIComponent(d.phong) + '&' + q : '';
}
function linkDayDu(q) {
  return location.origin + location.pathname + (q ? '?' + q : '');
}
/** Thanh địa chỉ luôn là link của chi tiết đang mở (đóng thì bỏ) — sao chép thẳng từ thanh địa chỉ cũng được. */
function dongBoLink() {
  if (CHO_MO) return;
  var q = maLink(); if (q === dongBoLink.cu) return; dongBoLink.cu = q;
  history.replaceState(null, '', location.pathname + (q ? '?' + q : ''));
}
function chepLinkChiaSe() {
  var u = linkDayDu(maLink());
  var xong = function () { thongBao('Đã sao chép link — dán gửi cho người khác'); };
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(u).then(xong, function () { window.prompt('Sao chép link này:', u); });
  else window.prompt('Sao chép link này:', u);
}
/** Danh sách "File scan trước / sau" / "liên quan": cao vừa phần còn lại của màn hình để hàng nút phân trang bên dưới luôn thấy. */
function vuaLc() {
  document.querySelectorAll('.phu-nen .ds-lc.cuon').forEach(function (c) {
    var nen = c.closest('.phu-nen'), duoi = c.nextElementSibling, cao = duoi ? duoi.offsetHeight + 12 : 0;
    var tren = c.getBoundingClientRect().top + (nen ? nen.scrollTop : 0);
    c.style.maxHeight = Math.max(220, window.innerHeight - tren - cao - 22 - 34) + 'px';   // 22: lề dưới hộp, 34: lề dưới nền
  });
}
window.addEventListener('resize', function () { vuaLc(); });
function moLinkCho() {
  var p = CHO_MO; if (!p || DANG_TAI) return;
  CHO_MO = null;
  S.ct = S.boCt = S.xn = null;
  if (p.bo && BO[p.bo]) { S.boCt = p.bo; S.boTab = 'tt'; }
  else if (p.vb) {
    var m = /^(.*):(\d+)$/.exec(p.vb), id = m ? m[1] : p.vb, tr = m ? +m[2] : 0;
    var d = DOCS.filter(function (x) { return x.driveId === id; }), dung1 = d.filter(function (x) { return (x.trangTu || 0) === tr; })[0] || d[0];
    if (dung1) { S.ct = dung1.id; S.tab = 'tt'; }
  }
  if (!S.ct && !S.boCt) thongBao('Không tìm thấy hồ sơ trong link (có thể dữ liệu đã đọc lại).');
  ve();
}
(function () { var p = docLink(location.search); if (p) { CHO_MO = p; if (CAU_HINH.DON_VI.indexOf(p.cty) >= 0) S.cty = p.cty; if (MA_PHONG[p.pb]) S.pb = p.pb; } })();
nap();
