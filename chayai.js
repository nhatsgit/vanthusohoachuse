'use strict';
var $ = function (s, g) { return (g || document).querySelector(s); };
var $$ = function (s, g) { return Array.prototype.slice.call((g || document).querySelectorAll(s)); };
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
var NF = new Intl.NumberFormat('vi-VN');
var NF2 = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 2 });
function so(n) { return n == null || n === '' ? '' : NF.format(n); }
function thongBao(chu) {
  var t = $('#thongBao'); t.textContent = chu; t.hidden = false;
  clearTimeout(thongBao._h); thongBao._h = setTimeout(function () { t.hidden = true; }, 2600);
}
function chongDoi(fn, ms) { var h; return function () { var a = arguments, s = this; clearTimeout(h); h = setTimeout(function () { fn.apply(s, a); }, ms); }; }

/* Trang Chạy AI: theo dõi và điều khiển việc AI đọc hồ sơ. Gọi POST <máy chủ>/api/ai. */
var AI = { du: null, hen: null, kq: null, cho: null, moCT: {}, moXong: null, menu: null };
var API_AI = MAY_CHU + '/api/ai';
var UOC_TOKEN_RA = { 'gemini-2.5-flash': 4300 };   // gồm token suy nghĩ, đo trên file thử

function goiAi(lenh, thamSo) {
  return fetch(API_AI, { method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin',
    body: JSON.stringify(Object.assign({ lenh: lenh }, thamSo || {})) })
    .then(function (r) { return r.json().catch(function () { throw new Error('API trả về không phải JSON (mã ' + r.status + ')'); }); })
    .then(function (j) {
      if (j.canDangNhap) { location.replace('dangnhap.html'); throw new Error('Cần đăng nhập lại'); }
      if (!j.ok) throw new Error(j.loi || 'Lỗi không rõ');
      return j.data;
    }, function (e) { if (e instanceof TypeError) throw new Error('Không kết nối được API'); throw e; });
}
function uocPhiFile(model) {
  if (model === 'tu-dong') return 0;   // trong hạn mức miễn phí
  var m = AI.du && AI.du.modelChoPhep.filter(function (x) { return x.ma === model; })[0];
  if (!m || !m.gia) return null;
  return (7500 * m.gia.vao + (UOC_TOKEN_RA[model] || 1500) * m.gia.ra) / 1e6;
}
var NF3 = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 3 });
function usd(n) { return NF3.format(n) + ' USD'; }
/** Số file sẽ chạy của một dòng: "Tất cả" = cả thư mục Drive (cần đã đếm); số cụ thể thì không quá số file trong Drive. */
function mucFile(r) { return r.tatCa ? (r.tongDrive || 0) : (r.tongDrive != null ? Math.min(r.soFile, r.tongDrive) : r.soFile); }
// Trần = tổng file PDF trong thư mục khi đã đếm (máy chủ đếm lại lúc lưu); chưa đếm thì dùng trần chung
function oSoFile(r, toiDa) {
  var tc = r ? r.tatCa : false, tong = r && r.tongDrive ? r.tongDrive : null;
  return '<label>Số file sẽ đọc' + (tong ? ' <span class="goi-y" style="display:inline">(1–' + so(tong) + ' · thư mục có ' + so(tong) + ' file)</span>' : '') +
    '<span class="o-so-file"><input class="o" id="hopSoFile" type="number" min="1" max="' + (tong || toiDa) + '" value="' + (r && !tc ? r.soFile : 100) + '"' + (tc ? ' disabled' : '') + '>' +
    '<label class="chk"><input type="checkbox" id="hopTatCa"' + (tc ? ' checked' : '') + '> Tất cả file trong Drive</label></span></label>';
}
function giaTriSoFile(h) { return $('#hopTatCa', h).checked ? 'Tất cả' : Number($('#hopSoFile', h).value); }
function ganTatCa(h) { $('#hopTatCa', h).onchange = function () { $('#hopSoFile', h).disabled = this.checked; }; }
function tok(n) { return n >= 1e6 ? NF2.format(Math.round(n / 1e4) / 100) + ' triệu' : so(n); }

function moAi() {
  if (!AI.du) $('#aiTrangThai').innerHTML = '<div class="dang-doc dang-tai-ai">Đang tải dữ liệu…</div>';
  return lamMoiAi().then(function () {
    capNhatNop();
    clearInterval(AI.hen);
    AI.hen = setInterval(function () { if (!document.hidden && $('#aiNenHop').hidden) lamMoiAi().catch(function () {}); }, CHU_KY * 1000);
  }).catch(function (e) {
    $('#aiTrangThai').className = 'ai-tt ngat';
    $('#aiTrangThai').innerHTML = '<div class="bao-loi">Không tải được dữ liệu: ' + esc(e.message) +
      ' <button class="btn nho" type="button" onclick="moAi()">Thử lại</button></div>';
  });
}
/* 4 tab của trang Chạy AI: Tiến độ · Nộp file mới · Lịch sử chạy · Khoá AI (nhớ tab đang xem) */
/** Khung nộp file (nop.js) chỉ mở, và chỉ gọi máy chủ, khi đang xem đúng tab đó. */
function capNhatNop() {
  var nd = document.getElementById('aiNoiDung');
  NOPHOSO.hien(nd.getAttribute('data-tab') === 'nf', document.getElementById('aiNop'));
}
(function () {
  var nd = document.getElementById('aiNoiDung'), tabs = document.getElementById('aiTabs'), HOP = ['dk', 'nf', 'ls', 'kh'];
  if (!nd || !tabs) return;
  function chon(t) {
    if (HOP.indexOf(t) < 0) t = 'dk';
    nd.setAttribute('data-tab', t);
    Array.prototype.forEach.call(tabs.children, function (b) { var on = b.getAttribute('data-aitab-chon') === t; b.classList.toggle('chon', on); b.setAttribute('aria-selected', on); });
    try { localStorage.setItem('vtm_ai_tab', t); } catch (e) {}
    capNhatNop();
  }
  window.nd_tab = function () { return nd.getAttribute('data-tab'); };
  tabs.addEventListener('click', function (e) { var b = e.target.closest('[data-aitab-chon]'); if (b) { chon(b.getAttribute('data-aitab-chon')); if (b.getAttribute('data-aitab-chon') === 'ls' && AI.du) napThongKeAi(false); } });
  var cu = 'dk'; try { cu = localStorage.getItem('vtm_ai_tab') || 'dk'; } catch (e) {}
  chon(cu);
})();
/* Tải tuần tự thay vì dồn nhiều lệnh đọc Sheet cùng lúc: máy chủ vừa khởi động hoặc lô đang ghi Sheet thì đọc song song làm cả ba cùng chậm */
function lamMoiAi(ep) { if (ep) { AI.tkLuc = 0; AI.bqLuc = 0; } return goiAi('tongQuan').then(veAi).then(function () { napKhoaAi(); napBoQuaAi(); }); }
/* Số file bỏ qua vì quá giới hạn theo tab kết quả: đọc riêng, tối đa 10 phút một lần */
function napBoQuaAi() {
  if (AI.bqLuc && Date.now() - AI.bqLuc < 600000) return;
  AI.bqLuc = Date.now();
  goiAi('demBoQua').then(function (d) { AI.boQua = d; veTienDo(); }, function () { AI.bqLuc = 0; });
}
/* Thống kê theo ngày hạn mức (15:00 giờ VN đổi ngày): đọc từ nhật ký lô + bảng lượt dùng, làm mới tối đa 5 phút một lần */
function napThongKeAi(ep) {
  if (!ep && AI.tkLuc && Date.now() - AI.tkLuc < 300000) return;
  AI.tkLuc = Date.now();
  return goiAi('thongKeNgay').then(function (d) { AI.tkDu = d; veThongKeAi(d); veTienDo(); }, function (e) { $('#aiTk').innerHTML = '<div class="loi">' + esc(e.message) + '</div>'; });
}
function veThongKeAi(d) {
  var ten = {}; (AI.du ? AI.du.dong : []).forEach(function (r) { ten[String(r.dong)] = ghepDonVi(r.phong, r.congTy); });
  var ngay = {};
  d.theoNgay.forEach(function (e) { (ngay[e.ngay] = ngay[e.ngay] || { dong: [], file: 0, loi: 0, vb: 0, lo: 0, usd: 0, giay: 0, dau: '', cuoi: '' });
    var x = ngay[e.ngay]; x.dong.push(e); x.file += e.fileXong; x.loi += e.fileLoi; x.vb += e.vanBan; x.lo += e.lo; x.usd += e.chiPhi; x.giay += e.giay;
    if (!x.dau || e.dau < x.dau) x.dau = e.dau; if (e.cuoi > x.cuoi) x.cuoi = e.cuoi; });
  d.luot.forEach(function (l) { (ngay[l.ngay] = ngay[l.ngay] || { dong: [], file: 0, loi: 0, vb: 0, lo: 0, usd: 0, giay: 0, dau: '', cuoi: '' }); var x = ngay[l.ngay]; x.goi = (x.goi || 0) + l.goi; x.tc = (x.tc || 0) + l.tuChoi; });
  var ds = Object.keys(ngay).sort().reverse().slice(0, 14), toiDa = Math.max.apply(null, ds.map(function (k) { return ngay[k].file; }).concat([1]));
  var homNay = new Date(Date.now() - 8 * 3600000).toISOString().slice(0, 10);
  var dm = function (iso, g) { var t = new Date(iso + 'T00:00:00Z'); return ('0' + t.getUTCDate()).slice(-2) + '/' + ('0' + (t.getUTCMonth() + 1)).slice(-2); };
  var mai = function (iso) { var t = new Date(iso + 'T00:00:00Z'); t.setUTCDate(t.getUTCDate() + 1); return t.toISOString().slice(0, 10); };
  $('#aiTkPhu').textContent = 'Mỗi ngày tính từ 15:00 đến 15:00 hôm sau (giờ VN), khớp lúc Google làm mới hạn mức · ' + so(d.soLo) + ' đợt đã chạy';
  $('#aiTk').innerHTML = ds.length ? ds.map(function (k) {
    var x = ngay[k], dong = x.dong.map(function (e) { return esc(ten[e.dong] || ('dòng ' + (e.dong || '?'))) + ' <b>' + so(e.fileXong) + '</b> file' + (e.chiPhi ? ' (' + usd(e.chiPhi) + ')' : ''); }).join(' · ');
    return '<div' + (k === homNay ? ' class="hom-nay"' : '') + '><span class="tk-ngay"><b>' + dm(k) + '</b><small>15:00 ' + dm(k) + ' → 15:00 ' + dm(mai(k)) + '</small></span>' +
      '<span class="tk-file"><b>' + so(x.file) + '</b> file xong' + (x.loi ? ' · <span class="loi">' + so(x.loi) + ' lỗi</span>' : '') + ' · ' + so(x.vb) + ' văn bản<div class="tk-thanh"><i style="width:' + Math.round(x.file / toiDa * 100) + '%"></i></div></span>' +
      '<span class="tk-so">' + so(x.lo) + ' đợt</span><span class="tk-so">' + so(x.goi || 0) + ' lượt gọi' + (x.tc ? ' · ' + so(x.tc) + ' bị từ chối' : '') + '</span>' +
      '<span class="tk-so">' + (x.usd ? usd(x.usd) : 'miễn phí') + '</span>' +
      (x.dau ? '<span class="tk-so">' + esc(x.dau.slice(11, 16)) + ' → ' + esc(x.cuoi.slice(11, 16)) + '</span>' : '') +
      (dong ? '<span class="tk-dong">' + dong + '</span>' : '') + '</div>';
  }).join('') : '<div>Chưa có dữ liệu.</div>';
}

/* ---------- Khoá API ---------- */
var TEN_GOI_KHOA = { mien_phi: 'Miễn phí', tra_phi: 'Trả phí' };
function tenModel(ma) { return ma === 'tu-dong' ? 'Tự động (miễn phí trước)' : ma; }
function napKhoaAi() { return goiAi('dsKhoa').then(veKhoaAi, function (e) { $('#aiKhoaDs').innerHTML = '<div class="loi">' + esc(e.message) + '</div>'; }); }
function veKhoaAi(d) {
  AI.khoa = d.khoa; AI.khoaDu = d;
  var gio = function (iso) { return new Date(iso).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' }); };
  $('#aiKhoaDs').innerHTML = d.khoa.length ? d.khoa.map(function (k, i) {
    var tt = !k.bat ? '<span class="ai-pill dung">Tắt</span>' : k.loiGiaiMa ? '<span class="ai-pill dung">Lỗi giải mã</span>'
      : k.nghi.length ? '<span class="ai-pill dung">Nghỉ một phần</span>' : '<span class="ai-pill chay">Sẵn sàng</span>';
    return '<div><span class="thu-tu"><button class="btn nho" data-khoa="len" data-ten="' + esc(k.ten) + '"' + (i ? '' : ' disabled') + ' title="Dùng trước">▲</button>' +
      '<button class="btn nho" data-khoa="xuong" data-ten="' + esc(k.ten) + '"' + (i < d.khoa.length - 1 ? '' : ' disabled') + ' title="Dùng sau">▼</button></span>' +
      '<span class="ten-khoa">' + (i + 1) + '. ' + esc(k.ten) + '</span><code>••••' + esc(k.cuoi) + '</code>' +
      '<span class="ai-pill ' + (k.goi === 'tra_phi' ? 'xong' : 'chay') + '">' + TEN_GOI_KHOA[k.goi] + '</span>' + tt +
      '<span class="model-khoa">' + k.models.map(esc).join(' · ') + '</span>' +
      k.nghi.map(function (n) { return '<span class="nghi">' + esc(n.model) + (n.model === '*' ? ' (mọi model)' : '') + ': ' + esc(n.lyDo) + ' tới ' + gio(n.den) + '</span>'; }).join('') +
      (k.ghiChu ? '<span>' + esc(k.ghiChu) + '</span>' : '') +
      '<span class="nut-khoa"><button class="btn nho" data-khoa="thu" data-ten="' + esc(k.ten) + '">Thử</button>' +
      '<button class="btn nho" data-khoa="sua" data-ten="' + esc(k.ten) + '">Sửa</button>' +
      '<button class="btn nho" data-khoa="' + (k.bat ? 'tat' : 'bat') + '" data-ten="' + esc(k.ten) + '">' + (k.bat ? 'Tắt' : 'Bật') + '</button>' +
      '<button class="btn nho" data-khoa="xoa" data-ten="' + esc(k.ten) + '">Xoá</button></span></div>';
  }).join('') : '<div>Chưa có khoá nào.</div>';
  veLuotAi(d);
  veTienDo();   // số lượt còn lại, nhãn miễn phí / tốn tiền cần danh sách khoá
}
/** Bảng lượt dùng hôm nay: hàng = khoá, cột = model; khoá miễn phí so với hạn mức ngày, khoá trả phí chỉ đếm. */
function veLuotAi(d) {
  var models = d.model, lm = new Date(d.lamMoiLuc);
  var tongMp = {}, conMp = 0;
  var hang = d.khoa.map(function (k) {
    return '<tr><th>' + esc(k.ten) + ' <small>' + TEN_GOI_KHOA[k.goi] + '</small></th>' + models.map(function (m) {
      if (k.models.indexOf(m) < 0) return '<td class="khong">—</td>';
      var u = (d.luot[k.ten] || {})[m] || { n: 0, vao: 0, ra: 0 }, hm = k.goi !== 'tra_phi' && d.hanMuc[m];
      var nghi = k.nghi.filter(function (x) { return x.model === m || x.model === '*'; })[0];
      // n = mọi lượt đã gửi (Google trừ cả lượt bị từ chối); tc = bị từ chối (429); n − tc = thành công (khớp RPD trên AI Studio)
      var tc = u.tc || 0, tcHtml = '<small>' + so(u.n - tc) + ' thành công' + (tc ? ' · <span class="tu-choi">' + so(tc) + ' bị từ chối</span>' : '') + '</small>';
      var tok = (u.n ? tcHtml : '') + (u.vao ? '<small>' + tok2(u.vao) + ' vào · ' + tok2(u.ra) + ' ra</small>' : '');
      if (!hm) return '<td><b>' + so(u.n) + '</b> lần' + (nghi ? ' <span class="nghi">nghỉ</span>' : '') + tok + '</td>';
      if (k.bat) { tongMp[m] = (tongMp[m] || 0) + u.n; conMp += Math.max(0, hm.rpd - u.n); }
      var pt = Math.min(100, Math.round(u.n / hm.rpd * 100)), muc = pt >= 100 || nghi ? 'het' : pt >= 80 ? 'sap' : '';
      return '<td class="' + muc + '"><b>' + so(u.n) + '</b>/' + so(hm.rpd) + (muc === 'het' ? ' <span class="nghi">hết</span>' : muc === 'sap' ? ' <span class="sap-het">sắp hết</span>' : '') +
        '<div class="ai-tien"><i style="width:' + pt + '%"></i></div>' + tok + '</td>';
    }).join('') + '</tr>';
  }).join('');
  $('#aiLuotBang').innerHTML = '<div class="ai-muc-dau"><h3>Lượt dùng hôm nay</h3><span class="phu">Google làm mới lúc ' +
    lm.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) + ' (giờ máy bạn) · lượt miễn phí còn lại hôm nay: <b>' + so(conMp) + '</b> lượt · số lớn = đã gửi (Google trừ cả lượt bị từ chối)</span></div>' +
    '<div class="ai-bang"><table class="bang-luot"><thead><tr><th>Khoá</th>' + models.map(function (m) { return '<th>' + esc(m) + '</th>'; }).join('') +
    '</tr></thead><tbody>' + hang + '</tbody></table></div>';
}
function tok2(n) { return n >= 1e6 ? NF2.format(Math.round(n / 1e4) / 100) + 'tr' : n >= 1e3 ? NF2.format(Math.round(n / 100) / 10) + 'k' : so(n); }
/** Ô chọn gói + model cho hộp thêm / sửa khoá. */
function oGoiModel(goi, models) {
  var d = AI.khoaDu;
  return '<label>Gói<select class="o" id="hopGoi"><option value="mien_phi"' + (goi !== 'tra_phi' ? ' selected' : '') + '>Miễn phí (chi phí ghi 0 USD, đếm theo hạn mức)</option>' +
    '<option value="tra_phi"' + (goi === 'tra_phi' ? ' selected' : '') + '>Trả phí (tính tiền theo bảng giá)</option></select></label>' +
    '<div class="chon-model"><span>Model được dùng</span>' + d.model.map(function (m) {
      return '<label class="chk"><input type="checkbox" value="' + esc(m) + '"' + (models.indexOf(m) >= 0 ? ' checked' : '') + '> ' + esc(m) +
        (d.hanMuc[m] ? ' <small>(miễn phí ' + d.hanMuc[m].rpd + '/ngày)</small>' : '') + '</label>';
    }).join('') + '</div>';
}
function layModelChon(h) { return $$('.chon-model input:checked', h).map(function (x) { return x.value; }); }
function ganDoiGoi(h) {   // đổi gói thì tick sẵn model mặc định của gói đó
  $('#hopGoi', h).onchange = function () { var md = AI.khoaDu.modelGoi[this.value]; $$('.chon-model input', h).forEach(function (x) { x.checked = md.indexOf(x.value) >= 0; }); };
}
function hopThemKhoa() {
  if (!AI.khoaDu) return thongBao('Đang tải danh sách khoá, thử lại sau giây lát');
  moHopAi('<h3>Thêm khoá API Gemini</h3>' +
    '<label>Khoá API<input class="o" id="hopKhoa" type="password" autocomplete="off" placeholder="AIza… hoặc AQ.…"></label>' +
    '<div class="luoi2"><label>Tên gợi nhớ<input class="o" id="hopTenKhoa" placeholder="vd: Khoá phòng Kế toán"></label>' +
    '<label>Ghi chú<input class="o" id="hopGhiChuKhoa"></label></div>' +
    oGoiModel('mien_phi', AI.khoaDu.modelGoi.mien_phi) +
    '<div class="goi-y">Máy chủ gọi thử khoá với các model đã chọn trước khi lưu. Khoá mới được dùng trước các khoá đang có (đổi thứ tự bằng nút ▲▼).</div>' +
    '<div class="ai-loi"></div>' +
    '<div class="hang"><button class="btn" data-hop="huy" type="button">Huỷ</button><button class="btn chinh" data-hop="ok" type="button">Thử và lưu</button></div>',
    function (h) {
      ganDoiGoi(h);
      var gui = function () {
        var k = $('#hopKhoa', h).value.trim();
        if (!k) return baoLoiHop(h, 'Dán khoá API');
        if (!layModelChon(h).length) return baoLoiHop(h, 'Chọn ít nhất 1 model');
        var nut = $('[data-hop="ok"]', h);
        nut.disabled = true; nut.classList.add('dang-gui'); nut.textContent = 'Đang thử khoá…';
        goiAi('themKhoa', { khoa: k, ten: $('#hopTenKhoa', h).value, ghiChu: $('#hopGhiChuKhoa', h).value, goi: $('#hopGoi', h).value, models: layModelChon(h) })
          .then(function (kq) { dongHopAi(); thongBao(kq.thongBao); napKhoaAi(); },
            function (e) { nut.disabled = false; nut.classList.remove('dang-gui'); nut.textContent = 'Thử và lưu'; baoLoiHop(h, e.message); });
      };
      $('[data-hop="ok"]', h).onclick = gui;
      $('#hopKhoa', h).onkeydown = function (e) { if (e.key === 'Enter') gui(); };
    });
}
function hopSuaKhoa(k) {
  moHopAi('<h3>Sửa khoá ' + esc(k.ten) + ' <small>••••' + esc(k.cuoi) + '</small></h3>' + oGoiModel(k.goi, k.models) +
    '<label>Ghi chú<input class="o" id="hopGhiChuKhoa" value="' + esc(k.ghiChu) + '"></label><div class="ai-loi"></div>' +
    '<div class="hang"><button class="btn" data-hop="huy" type="button">Huỷ</button><button class="btn chinh" data-hop="ok" type="button">Lưu</button></div>',
    function (h) {
      ganDoiGoi(h);
      $('[data-hop="ok"]', h).onclick = function () {
        if (!layModelChon(h).length) return baoLoiHop(h, 'Chọn ít nhất 1 model');
        goiAi('suaKhoa', { ten: k.ten, goi: $('#hopGoi', h).value, models: layModelChon(h), ghiChu: $('#hopGhiChuKhoa', h).value })
          .then(function (kq) { dongHopAi(); thongBao(kq.thongBao); napKhoaAi(); }, function (e) { baoLoiHop(h, e.message); });
      };
    });
}

/** Sau khi bấm Chạy / Thử: làm mới 5 giây một lần tới khi nhật ký có lô mới của dòng đó (tối đa 20 phút: một lô nhận file mới trong 10 phút). */
function batDauCho(dong, thu) {
  var dau = AI.du && loCuoiCua(AI.du, dong);
  AI.cho = { dong: dong, thu: thu, maLoCu: dau ? dau.maLo : '', tu: Date.now() };
  clearTimeout(AI.henCho);
  var vong = function () {
    if (!AI.cho) return;
    if (Date.now() - AI.cho.tu > 1200000) { AI.cho = null; thongBao('Chưa thấy đợt đọc nào xong sau 20 phút — xem tab Lịch sử chạy'); lamMoiAi().catch(function () {}); return; }
    lamMoiAi().catch(function () {}).then(function () { if (AI.cho) AI.henCho = setTimeout(vong, 15000); });
  };
  veAi(AI.du);
  AI.henCho = setTimeout(vong, 4000);
}
function loCuoiCua(d, dong) { return d.nhatKy.filter(function (n) { return String(n.dong) === String(dong); })[0]; }
function kiemCho(d) {
  if (!AI.cho) return;
  var moi = loCuoiCua(d, AI.cho.dong);
  if (!moi || moi.maLo === AI.cho.maLoCu) return;
  var r = d.dong.filter(function (x) { return x.dong === AI.cho.dong; })[0];
  if (!AI.cho.thu && r && r.trangThai === 'Chạy') { AI.cho.maLoCu = moi.maLo; return; }   // đang chạy liên tục: chỉ báo khi dừng / xong
  AI.vuaXong = { dong: AI.cho.dong, luc: Date.now() };
  thongBao(/LỖI/.test(moi.ghiChu) ? 'Đợt đọc bị lỗi: ' + moi.ghiChu.slice(0, 120)
    : 'Xong một đợt: ' + so(moi.fileXong) + ' file, ' + so(moi.soVb) + ' văn bản' + (moi.chiPhi ? ', ' + usd(moi.chiPhi) : ''));
  AI.cho = null;
}

/* ---------- Tiến độ: một khung trạng thái chung, số liệu, rồi từng thư mục theo nhóm ---------- */
var TEN_PHONG_AI = CAU_HINH.PHONG;
/** Ô chọn đơn vị trong hộp thoại; chỉ có 1 đơn vị thì giấu đi. */
function oDonVi() {
  return NHIEU_DON_VI ? '<label>Đơn vị<select class="o" id="hopCongTy">' + oChon(CAU_HINH.DON_VI) + '</select></label>'
    : '<input type="hidden" id="hopCongTy" value="' + esc(CAU_HINH.DON_VI[0]) + '">';
}
function oChon(ds) { return ds.map(function (x) { return '<option value="' + esc(x) + '">' + esc(x) + '</option>'; }).join(''); }
var NHAN_TT = { gui: 'Đang gửi lệnh', chay: 'Đang đọc', cho: 'Xếp hàng', nghi: 'Hết lượt AI', ngat: 'Bị ngắt', dung: 'Tạm dừng', xong: 'Đã đọc xong' };
/** "2026-11-28 21:01:29" (giờ VN) -> mốc thời gian; không đọc được thì 0. */
function msVn(s) { return Date.parse(String(s || '').slice(0, 19).replace(' ', 'T') + '+07:00') || 0; }
function ngayVnAi(ms) { return new Date(ms + 7 * 3600000).toISOString().slice(0, 10); }
function lucAi(ms) {
  if (!ms) return '';
  var g = new Date(ms + 7 * 3600000).toISOString(), n = g.slice(0, 10), gio = g.slice(11, 16);
  return (n === ngayVnAi(Date.now()) ? 'hôm nay ' : n === ngayVnAi(Date.now() - 86400000) ? 'hôm qua ' : n.slice(8, 10) + '/' + n.slice(5, 7) + ' ') + gio;
}
function tenGon(r) { return ghepDonVi(r.phong, r.congTy); }
/** Hai thư mục cùng phòng, cùng công ty thì ghi thêm đuôi thư mục (hoặc số dòng) để khỏi nhầm. */
function phuTen(d, r) {
  var t = (d.thuMucCoSan || []).filter(function (x) { return x.id === r.thuMuc; })[0];
  if (t && t.duoi) return 'thư mục ' + t.duoi;
  return d.dong.filter(function (x) { return x.phong === r.phong && x.congTy === r.congTy; }).length > 1 ? 'thư mục số ' + r.dong : '';
}
/** Các khoá một dòng được dùng; có khoá trả phí trong đó thì dòng có thể tốn tiền. null: chưa tải được danh sách khoá. */
function khoaTraPhi(dsTen, model) {
  if (!AI.khoa) return null;
  return AI.khoa.filter(function (k) { return k.bat && k.goi === 'tra_phi' && (!dsTen || !dsTen.length || dsTen.indexOf(k.ten) >= 0) && (!model || model === 'tu-dong' || k.models.indexOf(model) >= 0); }).map(function (k) { return k.ten; });
}
/** Thông báo của lô cuối kèm giờ: "2026-11-28 00:24:39: ... CHỜ LƯỢT ..." */
function lucThongBao(r) { return msVn(r.ketQuaCuoi) || msVn(r.lanCuoi); }
/** Trạng thái dễ hiểu của một dòng. Máy chỉ đọc một dòng một lúc: dòng "Chạy" trên cùng làm trước. */
function tinhTrang(d, r) {
  if (AI.cho && AI.cho.dong === r.dong && !r.dangKhoa) return 'gui';
  if (r.dangKhoa) return 'chay';
  if (r.trangThai === 'Xong') return 'xong';
  if (r.trangThai !== 'Chạy') return 'dung';
  if (d.dong.some(function (x) { return x.dangKhoa; })) return 'cho';
  var dau = d.dong.filter(function (x) { return x.trangThai === 'Chạy'; })[0];
  if (dau !== r) return 'cho';
  if (/CHỜ LƯỢT/.test(r.ketQuaCuoi)) return 'nghi';
  return Date.now() - lucThongBao(r) < 180000 ? 'chay' : 'ngat';     // vừa xong một lô: máy đang gọi lô kế tiếp
}
/** Đã qua giờ làm mới hạn mức kể từ lúc dừng vì hết lượt chưa. null: chưa biết giờ làm mới. */
function coLuotMoi(r) {
  if (!AI.khoaDu) return null;
  var kt = Date.parse(AI.khoaDu.lamMoiLuc);
  while (kt - 86400000 > Date.now()) kt -= 86400000;
  while (kt <= Date.now()) kt += 86400000;
  return { moi: lucThongBao(r) < kt - 86400000, keTiep: kt };
}
/** Số file mỗi ngày của vài ngày gần nhất (từ thống kê), để ước số ngày còn lại. */
function fileMoiNgay() {
  if (!AI.tkDu) return 0;
  var ngay = {}, nay = new Date(Date.now() - 8 * 3600000).toISOString().slice(0, 10);
  AI.tkDu.theoNgay.forEach(function (e) { if (e.ngay !== nay && e.fileXong) ngay[e.ngay] = (ngay[e.ngay] || 0) + e.fileXong; });
  var ds = Object.keys(ngay).sort().reverse().slice(0, 3);
  return ds.length ? Math.round(ds.reduce(function (s, k) { return s + ngay[k]; }, 0) / ds.length) : 0;
}
function thanhTien(r) {
  var muc = mucFile(r), pt = muc ? Math.min(100, Math.floor(r.daXong / muc * 100)) : 0;
  return { muc: muc, pt: pt, con: muc ? Math.max(0, muc - r.daXong) : null };
}
function chuFile(r) {
  var t = thanhTien(r);
  return '<b>' + so(r.daXong) + '</b> / ' + (t.muc ? so(t.muc) + ' file (' + t.pt + '%)' : 'chưa đếm') + (t.con ? ' · còn <b>' + so(t.con) + '</b>' : '');
}
function nutAi(viec, dong, chu, lop) { return '<button class="btn nho' + (lop ? ' ' + lop : '') + '" type="button" data-ai="' + viec + '" data-dong="' + dong + '">' + chu + '</button>'; }

/** Khung đầu trang: máy đang làm gì, vì sao dừng, cần bấm gì. */
function veTrangThaiAi(d) {
  var theo = {}; d.dong.forEach(function (r) { var t = tinhTrang(d, r); (theo[t] = theo[t] || []).push(r); });
  var r = (theo.gui || theo.chay || theo.nghi || theo.ngat || [])[0], tt = r ? tinhTrang(d, r) : '', lop = tt, h;
  var thanh = function () { var t = thanhTien(r); return '<div class="ai-tien" role="progressbar" aria-valuenow="' + t.pt + '" aria-valuemin="0" aria-valuemax="100"><i style="width:' + t.pt + '%"></i></div><p>' + chuFile(r) + '</p>'; };
  var tiep = (theo.cho || []).map(function (x) { return esc(tenGon(x)); }).join(', ');
  var hang = tiep ? '<p class="mo">Xếp hàng sau đó: ' + tiep + '</p>' : '';
  if (tt === 'gui') {
    h = '<div class="ai-tt-chu"><h2>' + (AI.cho.thu ? 'Đang thử 1 file' : 'Đang bật') + ': ' + esc(tenGon(r)) + '</h2><p>Đã gửi lệnh, chờ máy trả lời… <span data-tu="' + AI.cho.tu + '">' + Math.round((Date.now() - AI.cho.tu) / 1000) + '</span> giây</p></div>'; lop = 'chay';
  } else if (tt === 'chay') {
    var lo = loCuoiCua(d, r.dong), moiNgay = fileMoiNgay(), t = thanhTien(r);
    h = '<div class="ai-tt-chu"><h2>AI đang đọc: ' + esc(tenGon(r)) + '</h2>' + thanh() +
      (lo && lo.fileXong ? '<p class="mo">Đợt gần nhất: ' + so(lo.fileXong) + ' file trong ' + Math.max(1, Math.round(lo.giay / 60)) + ' phút.' +
        (moiNgay && t.con ? ' Mấy ngày qua đọc khoảng ' + so(moiNgay) + ' file mỗi ngày, ước còn ' + so(Math.ceil(t.con / moiNgay)) + ' ngày.' : '') + '</p>' : '') +
      hang + '<p class="mo">Bạn có thể đóng trang, máy vẫn đọc tiếp. Số file đứng yên quá 10 phút thì bấm "Chạy lại".</p></div><div class="ai-tt-nut">' + nutAi('chayLai', r.dong, '↻ Chạy lại') + nutAi('dung', r.dong, 'Tạm dừng') + '</div>';
  } else if (tt === 'nghi') {
    var l = coLuotMoi(r);
    h = '<div class="ai-tt-chu"><h2>Đang nghỉ: đã hết lượt AI — ' + esc(tenGon(r)) + '</h2><p>' +
      (l && l.moi ? '<b>Đã có lượt mới.</b> Bấm "Chạy tiếp" để đọc tiếp từ chỗ dừng.'
        : 'Dừng lúc ' + lucAi(lucThongBao(r)) + '. ' + (l ? 'Lượt mới có lúc <b>' + lucAi(l.keTiep) + '</b>; sau giờ đó bấm "Chạy tiếp".' : 'Chờ lượt được làm mới rồi bấm "Chạy tiếp".')) +
      '</p>' + thanh() + hang + '</div><div class="ai-tt-nut">' + nutAi('chay', r.dong, '▶ Chạy tiếp', l && !l.moi ? '' : 'chinh') + nutAi('dung', r.dong, 'Tạm dừng') + '</div>';
  } else if (tt === 'ngat') {
    var loi = /LỖI/.test(r.ketQuaCuoi) ? r.ketQuaCuoi.replace(/^[\d\- :]+LỖI:?\s*/, '').slice(0, 140) : '';
    h = '<div class="ai-tt-chu"><h2>Việc đọc đã bị ngắt — ' + esc(tenGon(r)) + '</h2><p>' + (loi ? 'Lỗi gần nhất: ' + esc(loi) + '. ' : '') +
      (lucThongBao(r) ? 'Không chạy từ ' + lucAi(lucThongBao(r)) + '. ' : '') + 'Bấm "Chạy tiếp" để đọc tiếp từ chỗ dừng.</p>' + thanh() + hang +
      '</div><div class="ai-tt-nut">' + nutAi('chay', r.dong, '▶ Chạy tiếp', 'chinh') + nutAi('dung', r.dong, 'Tạm dừng') + '</div>';
  } else {
    var dung = theo.dung || [], het = d.dong.length && !dung.length;
    lop = het ? 'xong' : '';
    h = '<div class="ai-tt-chu"><h2>' + (!d.dong.length ? 'Chưa có thư mục nào' : het ? 'Đã đọc xong tất cả thư mục' : 'AI đang không chạy') + '</h2><p>' +
      (!d.dong.length ? 'Bấm "+ Thêm thư mục" để bắt đầu.' : het ? 'Có file scan mới trong thư mục nào thì mở nhóm "Đã đọc xong" và bấm "Cập nhật và chạy tiếp" ở thư mục đó.' : 'Còn ' + so(dung.length) + ' thư mục chưa đọc hết. Bấm "Chạy" ở thư mục muốn đọc bên dưới.') + '</p></div>';
  }
  var el = $('#aiTrangThai'); el.className = 'ai-tt ' + lop; el.innerHTML = h;
}
function veSoLieuAi(d) {
  var muc = 0, xong = 0, vb = 0, phi = 0, chuaDem = 0;
  var bq = AI.boQua ? Object.keys(AI.boQua).reduce(function (s, k) { return s + AI.boQua[k]; }, 0) : null;
  d.dong.forEach(function (r) { var m = mucFile(r); if (!m) chuaDem++; muc += Math.max(m, r.daXong); xong += r.daXong; vb += r.soVb; phi += r.chiPhi; });
  var con = null, lm = '';
  if (AI.khoaDu) {
    con = 0;
    AI.khoaDu.khoa.forEach(function (k) { if (!k.bat || k.goi === 'tra_phi') return; k.models.forEach(function (m) { var hm = AI.khoaDu.hanMuc[m]; if (hm) con += Math.max(0, hm.rpd - (((AI.khoaDu.luot[k.ten] || {})[m] || {}).n || 0)); }); });
    var l = coLuotMoi({ ketQuaCuoi: '', lanCuoi: '' }); lm = 'Làm mới ' + lucAi(l.keTiep);
  }
  // Google báo hết lượt trước khi bộ đếm của máy về 0: đang nghỉ vì hết lượt thì không hiện số "còn"
  var het = d.dong.some(function (r) { if (tinhTrang(d, r) !== 'nghi') return false; var l = coLuotMoi(r); return !!l && !l.moi; });
  var o = function (nhan, so1, sau, ghi) { return '<div><span>' + nhan + '</span><b>' + so1 + '</b>' + (sau ? '<small>' + sau + '</small>' : '') + (ghi ? '<em>' + ghi + '</em>' : '') + '</div>'; };
  $('#aiThe').innerHTML = o('File đã đọc', so(xong), '/ ' + so(muc), (muc ? Math.floor(xong / muc * 100) + '% các thư mục đã khai' : '') + (chuaDem ? ' · ' + chuaDem + ' thư mục chưa đếm' : '')) +
    o('Văn bản lấy được', so(vb), '', bq == null ? '' : bq ? so(bq) + ' file bỏ qua vì quá giới hạn' : 'Không có file bị bỏ qua') +
    o('Lượt AI miễn phí còn hôm nay', con == null ? '…' : het ? 'Hết' : '≈ ' + so(con), het ? '' : 'lượt gọi', lm) +
    o('Đã chi', NF2.format(Math.round(phi * 100) / 100), 'USD', 'Chỉ khoá trả phí mới tính tiền');
}
function theThuMuc(d, r) {
  var tt = tinhTrang(d, r), t = thanhTien(r), phu = phuTen(d, r), tp = khoaTraPhi(r.khoaDung, r.model), l = tt === 'nghi' ? coLuotMoi(r) : null;
  var coChay = d.dong.some(function (x) { return x !== r && /^(chay|gui|cho|nghi|ngat)$/.test(tinhTrang(d, x)); });
  var chinh = tt === 'chay' ? nutAi('chayLai', r.dong, '↻ Chạy lại') + nutAi('dung', r.dong, 'Tạm dừng') : tt === 'cho' ? nutAi('dung', r.dong, 'Bỏ khỏi hàng') : tt === 'nghi' || tt === 'ngat' ? nutAi('chay', r.dong, '▶ Chạy tiếp', tt === 'nghi' && l && !l.moi ? '' : 'chinh')
    : tt === 'dung' ? nutAi('chay', r.dong, coChay ? 'Xếp vào hàng' : '▶ Chạy', 'chinh') + nutAi('capNhatChay', r.dong, '↻ Cập nhật và chạy tiếp')
    : tt === 'xong' ? nutAi('capNhatChay', r.dong, '↻ Cập nhật và chạy tiếp', 'chinh') : '';
  var muc = function (viec, chu, lop) { return '<button type="button"' + (lop ? ' class="' + lop + '"' : '') + ' data-ai="' + viec + '" data-dong="' + r.dong + '">' + chu + '</button>'; };
  var ban = tt === 'chay' || tt === 'gui';
  var menu = '<details class="ai-them" data-menu="' + r.dong + '"' + (AI.menu === r.dong ? ' open' : '') + '><summary class="btn nho" aria-label="Việc khác cho ' + esc(tenGon(r)) + '">⋯</summary><div>' +
    (ban ? '' : muc('thu', 'Thử 1 file')) + muc('sua', 'Cài đặt') + muc('dem', 'Đếm lại số file trong Drive') +
    (tt === 'nghi' || tt === 'ngat' ? muc('dung', 'Tạm dừng') : '') + (r.trangThai !== 'Chạy' && !ban ? muc('xoa', 'Xoá khỏi danh sách', 'nguy') : '') + '</div></details>';
  var bq = AI.boQua ? AI.boQua[r.tab] || 0 : 0, chung = d.dong.filter(function (x) { return x.tab === r.tab; }).length;
  chung = chung > 1 ? chung : 0;
  var ghi = tt === 'cho' ? 'Máy đọc lần lượt từ trên xuống, tới lượt sẽ tự chạy.' : tt === 'dung' && r.daXong ? 'Đang tạm dừng, bấm chạy sẽ đọc tiếp từ chỗ dừng.' : tt === 'dung' ? 'Chưa đọc file nào.' : '';
  var ct = [['Đọc bằng', tenModel(r.model)], ['Khoá được dùng', r.khoaDung && r.khoaDung.length ? r.khoaDung.join(', ') : 'mọi khoá đang bật'], ['Giới hạn chi phí', usd(r.nganSach)],
    ['File đọc lỗi (đã thử 2 lần)', so(r.soLoi)], ['Bảng kết quả', r.tab], ['Số đợt đã chạy', so(r.soLan) + ' đợt, ' + NF2.format(r.tongPhut) + ' phút'], ['Token vào / ra', tok(r.tokVao) + ' / ' + tok(r.tokRa)],
    ['Đếm file lúc', r.demLuc ? lucAi(msVn(r.demLuc)) : 'chưa đếm'], ['Thông báo cuối', r.ketQuaCuoi ? r.ketQuaCuoi.slice(0, 300) + (r.ketQuaCuoi.length > 300 ? '…' : '') : '—'], ['Ghi chú', r.ghiChu || '—']];
  return '<article class="ai-tm ' + tt + (AI.vuaXong && AI.vuaXong.dong === r.dong && Date.now() - AI.vuaXong.luc < 1600 ? ' vua-xong' : '') + '"><div class="ai-tm-chu">' +
    '<div class="ai-tm-ten"><h3>' + esc(ghepDonVi(TEN_PHONG_AI[r.phong] || r.phong, r.congTy)) + '</h3><span class="ai-pill ' + tt + '">' + (tt === 'dung' && !r.daXong ? 'Chưa chạy' : NHAN_TT[tt]) + '</span>' +
    (tp === null || tt === 'xong' ? '' : tp.length ? '<span class="ai-chip tp">Có thể tốn tiền</span>' : '<span class="ai-chip mp">Miễn phí</span>') + (phu ? '<small>' + esc(phu) + '</small>' : '') + '</div>' +
    '<div class="ai-tien"><i style="width:' + t.pt + '%"></i></div>' +
    '<div class="ai-tm-so"><span>' + chuFile(r) + '</span><span><b>' + so(r.soVb) + '</b> văn bản</span>' + (bq ? '<span><button type="button" data-ai="boQua" data-dong="' + r.dong + '">' + so(bq) + ' file bỏ qua (quá giới hạn)</button>' + (chung ? ' — tính chung ' + chung + ' thư mục cùng phòng' : '') + '</span>' : '') +
    (r.chiPhi ? '<span>đã chi <b>' + usd(r.chiPhi) + '</b></span>' : '') + (r.lanCuoi ? '<span>đọc lần cuối ' + lucAi(msVn(r.lanCuoi)) + '</span>' : '') + '</div>' +
    (ghi ? '<p class="ai-tm-ghi">' + ghi + '</p>' : '') + '</div>' +
    '<div class="ai-tm-nut">' + chinh + nutAi('ketQua', r.dong, 'Xem kết quả') + menu + '</div>' +
    '<details class="ai-kt" data-kt="' + r.dong + '"' + (AI.moCT[r.dong] ? ' open' : '') + '><summary>Chi tiết kỹ thuật</summary><dl>' + ct.map(function (x) { return '<dt>' + x[0] + '</dt><dd>' + esc(x[1]) + '</dd>'; }).join('') + '</dl></details></article>';
}
function veThuMucAi(d) {
  if (!d.dong.length) { $('#aiDs').innerHTML = '<div class="ai-rong">Chưa có thư mục nào. Bấm "+ Thêm thư mục" để thêm thư mục Drive của một phòng.</div>'; return; }
  var nhom = { lam: [], dung: [], xong: [] };
  d.dong.forEach(function (r) { var t = tinhTrang(d, r); nhom[t === 'xong' || t === 'dung' ? t : 'lam'].push(r); });
  var khoi = function (ds) { return '<div class="ai-luoi">' + ds.map(function (r) { return theThuMuc(d, r); }).join('') + '</div>'; };
  var moXong = AI.moXong != null ? AI.moXong : !nhom.lam.length && !nhom.dung.length;
  $('#aiDs').innerHTML = (nhom.lam.length ? '<section class="ai-nhom"><h2>Đang chạy và xếp hàng<small>' + nhom.lam.length + ' thư mục</small></h2>' + khoi(nhom.lam) + '</section>' : '') +
    (nhom.dung.length ? '<section class="ai-nhom"><h2>Chưa đọc xong<small>' + nhom.dung.length + ' thư mục</small></h2>' + khoi(nhom.dung) + '</section>' : '') +
    (nhom.xong.length ? '<details class="ai-nhom" id="aiNhomXong"' + (moXong ? ' open' : '') + '><summary>Đã đọc xong<small>' + nhom.xong.length + ' thư mục, bấm để ' + (moXong ? 'thu gọn' : 'xem hoặc cập nhật file mới') + '</small></summary>' + khoi(nhom.xong) + '</details>' : '');
}
/** Thông báo của lô rút gọn cho người đọc; bản đầy đủ để trong chú giải khi rê chuột. */
function ghiGon(s) {
  if (!s) return '';
  if (/CHỜ LƯỢT/.test(s)) return 'Dừng vì hết lượt AI';
  return s.length > 140 ? s.slice(0, 140) + '…' : s;
}
function veNhatKyAi(d) {
  var ten = {}; d.dong.forEach(function (r) { ten[String(r.dong)] = tenGon(r); });
  $('#aiNk').innerHTML = d.nhatKy.length ? d.nhatKy.map(function (n) {
    return '<div><span>' + lucAi(msVn(n.batDau)) + ' → ' + esc(n.ketThuc.slice(11, 16)) + '</span><span class="ten-tm">' + esc(ten[String(n.dong)] || n.tab) + '</span>' +
      '<span><b>' + so(n.fileXong) + '</b> file · ' + so(n.soVb) + ' văn bản' + (n.fileLoi ? ' · <span class="loi">' + so(n.fileLoi) + ' lỗi</span>' : '') + (n.chiPhi ? ' · ' + usd(n.chiPhi) : '') + '</span>' +
      (n.ghiChu ? '<span class="' + (/LỖI/.test(n.ghiChu) ? 'loi' : '') + '" title="' + esc(n.ghiChu) + '">' + esc(ghiGon(n.ghiChu)) + '</span>' : '') + '</div>';
  }).join('') : '<div>Chưa có đợt nào.</div>';
}
/** Vẽ lại phần tiến độ (gọi cả khi danh sách khoá hoặc thống kê tải xong). */
function veTienDo() { var d = AI.du; if (!d) return; veTrangThaiAi(d); veSoLieuAi(d); veThuMucAi(d); }
function veAi(d) {
  AI.du = d; if (nd_tab() === 'ls' || d.dong.some(function (r) { return r.trangThai === 'Chạy'; })) napThongKeAi(false);
  kiemCho(d);
  veTienDo(); veNhatKyAi(d);
  $('#aiCapNhat').textContent = 'Số liệu lúc ' + (d.docLuc ? d.docLuc.slice(11) : new Date().toLocaleTimeString('vi-VN')) + ', tự làm mới mỗi 30 giây.';
}

/* ---------- Hộp thoại ---------- */
function moHopAi(html, ganSuKien) {
  $('#aiHop').innerHTML = html; $('#aiNenHop').hidden = false;
  if (ganSuKien) ganSuKien($('#aiHop'));
  var o = $('#aiHop input:not([type=hidden]), #aiHop select'); if (o) setTimeout(function () { o.focus(); }, 50);
}
function dongHopAi() { $('#aiNenHop').hidden = true; $('#aiHop').innerHTML = ''; $('#aiHop').classList.remove('hop-rong'); AI.dangThuLink = false; }
function dongTheoSo(so2) { return AI.du.dong.filter(function (r) { return r.dong === Number(so2); })[0]; }
function chonModelHtml(id, chon) {
  return '<select class="o" id="' + id + '">' + AI.du.modelChoPhep.map(function (m) {
    return '<option value="' + esc(m.ma) + '"' + (m.ma === chon ? ' selected' : '') + '>' + esc(tenModel(m.ma)) + (m.ghiChu ? ' — ' + esc(m.ghiChu) : '') + '</option>';
  }).join('') + '</select>';
}
function baoLoiHop(h, chu) { var e = $('.ai-loi', h); if (e) e.textContent = chu; }

/** Chạy / Thử 1 file: nói rõ còn bao nhiêu file, có tốn tiền không, tới lượt khi nào. */
function hopChay(r, thu, moi) {   // moi: kết quả vừa bấm "Cập nhật" { conLai, tongDrive }
  var veUoc = function (h) {
    var m = $('#hopModel', h).value, tc = !thu && $('#hopTatCa', h).checked, tp = khoaTraPhi(r.khoaDung, m);
    var muc = tc ? r.tongDrive : mucFile(r), con = muc == null ? null : Math.max(0, muc - r.daXong), soF = thu ? 1 : con;
    var f = r.daXong >= 1 && r.chiPhi > 0 && m === r.model ? r.chiPhi / r.daXong : uocPhiFile(m === 'tu-dong' && tp && tp.length ? ((AI.khoaDu.modelGoi.tra_phi || [])[0] || m) : m);
    var tien = tp === null ? '<div class="tien">Chưa tải được danh sách khoá nên chưa biết có tốn tiền hay không.</div>'
      : tp.length ? '<div class="tien"><b>Có thể tốn tiền:</b> thư mục này được dùng khoá trả phí (' + esc(tp.join(', ')) + ').' +
        (f && soF ? ' Ước tối đa <b>' + usd(f * soF) + '</b> cho ' + so(soF) + ' file.' : '') + ' Đã chi ' + usd(r.chiPhi) + ', giới hạn ' + usd(r.nganSach) + ', chạm giới hạn thì tự dừng.' +
        (!thu && f && soF && f * soF > r.nganSach - r.chiPhi ? ' Giới hạn chỉ đủ khoảng ' + so(Math.max(0, Math.floor((r.nganSach - r.chiPhi) / f))) + ' file.' : '') + '<br>Muốn không tốn tiền: vào "Cài đặt", chỉ tích khoá miễn phí.</div>'
      : '<div class="tien mp"><b>Không tốn tiền:</b> chỉ dùng khoá miễn phí. Hết lượt trong ngày thì máy nghỉ, qua giờ làm mới thì bấm "Chạy tiếp".</div>';
    var khac = !thu && AI.du.dong.filter(function (x) { return x !== r && x.dangKhoa; })[0];
    $('.hop-con', h).innerHTML = thu ? 'Máy đọc 1 file trong thư mục, mất khoảng 1 phút. Xong bấm "Xem kết quả" để kiểm tra.'
      : (con == null ? 'Chưa đếm số file trong Drive, đợt đầu sẽ đếm.' : 'Còn <b>' + so(con) + '</b> file cần đọc.') +
        (khac ? '<br>Máy đang đọc ' + esc(tenGon(khac)) + (r.dong < khac.dong ? '. Thư mục này đứng trên nên máy chuyển sang đọc nó từ đợt kế tiếp.' : '. Thư mục này xếp hàng, tới lượt sẽ tự chạy.') : '');
    $('.hop-tien', h).innerHTML = tien;
  };
  moHopAi('<h3>' + (thu ? 'Thử 1 file' : 'Chạy') + ' · ' + esc(tenGon(r)) + '</h3>' +
    (moi ? '<div class="uoc" style="font-weight:600">Thư mục có ' + so(moi.tongDrive) + ' file, ' + so(moi.conLai) + ' file chưa đọc.</div>' : '') +
    (thu ? '' : '<label class="chk"><input type="checkbox" id="hopTatCa"' + (r.tatCa || moi ? ' checked' : '') + '> Đọc tất cả file trong thư mục' +
      (r.tongDrive != null ? ' (' + so(r.tongDrive) + ' file)' : '') + (r.tatCa ? '' : ' — hiện đặt ' + so(r.soFile) + ' file') + '</label>') +
    '<div class="uoc hop-con"></div><div class="hop-tien"></div>' +
    '<details class="nang-cao"><summary>Nâng cao: chọn model AI</summary><label>Model' + chonModelHtml('hopModel', r.model) + '</label></details>' +
    '<div class="ai-loi"></div>' +
    '<div class="hang"><button class="btn" data-hop="huy" type="button">Huỷ</button><button class="btn chinh" data-hop="ok" type="button">' + (thu ? 'Chạy thử' : '▶ Chạy') + '</button></div>',
    function (h) {
      veUoc(h);
      $('#hopModel', h).onchange = function () { veUoc(h); };
      if ($('#hopTatCa', h)) $('#hopTatCa', h).onchange = function () { veUoc(h); };
      var gui = function () {
        var nutOk = $('[data-hop="ok"]', h), chuNut = nutOk.textContent;
        nutOk.disabled = true; nutOk.classList.add('dang-gui'); nutOk.textContent = thu ? 'Đang gửi…' : 'Đang bật…';
        var tc = !thu && $('#hopTatCa', h).checked;
        var doiSo = !thu && tc !== !!r.tatCa ? goiAi('capNhat', { dong: r.dong, soFile: tc ? 'Tất cả' : Math.max(r.soFile || 100, 1) }) : Promise.resolve();
        doiSo.then(function () { return goiAi(thu ? 'thu' : 'chay', { dong: r.dong, model: $('#hopModel', h).value }); }).then(function (kq) {
          dongHopAi();
          // máy đang đọc thư mục khác thì thư mục này chỉ xếp hàng: không hiện "đang chờ máy trả lời"
          if (!thu && AI.du.dong.some(function (x) { return x.dong !== r.dong && x.dangKhoa; })) { thongBao('Đã xếp hàng: ' + tenGon(r)); return lamMoiAi().catch(function () {}); }
          thongBao(thu ? 'Đã gửi lệnh thử 1 file của ' + tenGon(r) : 'Đã bật chạy ' + tenGon(r));
          batDauCho(r.dong, thu);
        }, function (e) { nutOk.disabled = false; nutOk.classList.remove('dang-gui'); nutOk.textContent = chuNut; baoLoiHop(h, e.message); });
      };
      $('[data-hop="ok"]', h).onclick = gui;
    });
}

/** Ô tích chọn khoá cho một dòng: không tích khoá nào = dùng mọi khoá đang bật. */
function chonKhoaHtml(daChon) {
  var ds = AI.khoa || [];
  if (!ds.length) return '';
  return '<div class="nhom-khoa"><span>Khoá AI được dùng <small>(không tích ô nào = dùng mọi khoá đang bật, kể cả khoá trả phí)</small></span><div class="ds-chk-khoa">' + ds.map(function (k) {
    var on = (daChon || []).indexOf(k.ten) >= 0;
    return '<label class="chk' + (k.bat ? '' : ' tat') + '"><input type="checkbox" data-khoa-dong="' + esc(k.ten) + '"' + (on ? ' checked' : '') + '> ' + esc(k.ten) +
      ' <small>' + (k.goi === 'tra_phi' ? 'trả phí' : 'miễn phí') + (k.bat ? '' : ' · đang tắt') + '</small></label>';
  }).join('') + '</div></div>';
}
function giaTriKhoa(h) { return $$('[data-khoa-dong]', h).filter(function (x) { return x.checked; }).map(function (x) { return x.dataset.khoaDong; }); }
function hopSua(r) {
  moHopAi('<h3>Cài đặt · ' + esc(tenGon(r)) + '</h3>' +
    oSoFile(r, AI.du.soFileToiDa) +
    chonKhoaHtml(r.khoaDung) +
    '<label>Giới hạn chi phí (USD) — chạm mức này thì tự dừng<input class="o" id="hopNs" type="number" min="0.1" step="0.1" value="' + r.nganSach + '"></label>' +
    '<label>Ghi chú<input class="o" id="hopGhiChu" value="' + esc(r.ghiChu) + '"></label>' +
    '<details class="nang-cao"><summary>Nâng cao: chọn model AI</summary><label>Model' + chonModelHtml('hopModel', r.model) + '</label></details>' +
    '<div class="ai-loi"></div>' +
    '<div class="hang"><button class="btn" data-hop="huy" type="button">Huỷ</button><button class="btn chinh" data-hop="ok" type="button">Lưu</button></div>',
    function (h) {
      ganTatCa(h);
      $('[data-hop="ok"]', h).onclick = function () {
        var sf = giaTriSoFile(h);
        if (sf !== 'Tất cả' && r.tongDrive && sf > r.tongDrive) return baoLoiHop(h, 'Số file phải từ 1 đến ' + so(r.tongDrive) + ' (tổng file PDF trong thư mục)');
        goiAi('capNhat', { dong: r.dong, model: $('#hopModel', h).value, soFile: giaTriSoFile(h), nganSach: Number($('#hopNs', h).value),
          ghiChu: $('#hopGhiChu', h).value, khoaDung: giaTriKhoa(h) }).then(function () { dongHopAi(); thongBao('Đã lưu cài đặt ' + tenGon(r)); lamMoiAi(); }, function (e) { baoLoiHop(h, e.message); });
      };
    });
}

/** Thử 1 file theo link Drive: máy chủ đọc ngay và trả kết quả. */
function hopThuLink() {
  moHopAi('<h3>Thử file từ link Drive</h3>' +
    '<label>Link file PDF trên Drive<input class="o" id="hopLink" placeholder="https://drive.google.com/file/d/…/view"></label>' +
    '<div class="goi-y">File phải được chia sẻ quyền Xem cho tài khoản máy của hệ thống. Kết quả thử ghi riêng, không đụng kết quả của các phòng.</div>' +
    '<div class="luoi2">' + oDonVi() + '' +
    '<label>Phòng<select class="o" id="hopPhong">' + oChon(Object.keys(CAU_HINH.PHONG)) + '</select></label></div>' +
    '<label>Model' + chonModelHtml('hopModel', AI.du.modelMacDinh) + '</label>' +
    '<div class="uoc">Mất khoảng 30–90 giây · ước tính ' + (uocPhiFile(AI.du.modelMacDinh) != null ? usd(uocPhiFile(AI.du.modelMacDinh)) : '—') + '</div>' +
    '<div class="ai-loi"></div><div id="hopKq"></div>' +
    '<div class="hang"><button class="btn" data-hop="huy" type="button">Đóng</button><button class="btn chinh" data-hop="ok" type="button">▶ Chạy thử</button></div>',
    function (h) {
      $('#hopModel', h).onchange = function () { var u = uocPhiFile(this.value); $('.uoc', h).textContent = 'Mất khoảng 30–90 giây · ước tính ' + (u != null ? usd(u) : '—'); };
      var chay = function () {
        var link = $('#hopLink', h).value.trim();
        if (!link) return baoLoiHop(h, 'Dán link file PDF');
        baoLoiHop(h, '');
        var nut = $('[data-hop="ok"]', h), tu = Date.now();
        nut.disabled = true; nut.classList.add('dang-gui'); nut.textContent = 'Đang đọc…';
        AI.dangThuLink = true;
        $('#hopKq', h).innerHTML = '<div class="dang-doc">Đang tải file và gửi Gemini… <span data-tu-hop="' + tu + '">0</span> giây</div>';
        var dem = setInterval(function () { var e = $('[data-tu-hop]', h); if (e) e.textContent = Math.round((Date.now() - tu) / 1000); else clearInterval(dem); }, 1000);
        var xong = function () { clearInterval(dem); AI.dangThuLink = false; nut.disabled = false; nut.classList.remove('dang-gui'); nut.textContent = '▶ Chạy lại'; };
        goiAi('thuLink', { link: link, model: $('#hopModel', h).value, congTy: $('#hopCongTy', h).value, phong: $('#hopPhong', h).value })
          .then(function (kq) { xong(); $('#aiHop').classList.add('hop-rong'); $('#hopKq', h).innerHTML = veKqThuLink(kq); lamMoiAi().catch(function () {}); },
            function (e) { xong(); $('#hopKq', h).innerHTML = ''; baoLoiHop(h, e.message); });
      };
      $('[data-hop="ok"]', h).onclick = chay;
      $('#hopLink', h).onkeydown = function (e) { if (e.key === 'Enter') chay(); };
    });
}
function veKqThuLink(kq) {
  var d = kq.dung || {};
  var tom = '<div class="tom-tat"><span><b>' + esc(kq.ten) + '</b></span><span>' + (kq.soTrang ? so(kq.soTrang) + ' trang' : '') + (kq.trangGui ? ' · gửi trang ' + esc(kq.trangGui) : '') + '</span>' +
    '<span>' + NF2.format(kq.mb) + ' MB</span><span>' + so(kq.giay) + ' giây</span>' +
    '<span>' + so(d.vao) + ' token vào' + (d.cache ? ' (' + so(d.cache) + ' cache)' : '') + ' · ' + so((d.ra || 0) + (d.nghi || 0)) + ' ra</span>' +
    '<span><b>' + usd(kq.chiPhi) + '</b></span><span>mã ' + esc(kq.maLo) + '</span></div>';
  if (kq.loi) return tom + '<div class="bao-loi">' + esc(kq.loi) + '</div>';
  var tien = function (x) { return x.so_tien !== '' && x.so_tien != null ? so(x.so_tien) + ' ' + esc(x.don_vi_tien || '') : ''; };
  return tom + '<div style="font-size:13.5px;margin:4px 0">Tách được <b>' + so(kq.soVb) + '</b> văn bản</div>' +
    '<div class="ai-bang"><table><thead><tr><th>#</th><th>Trang</th><th>Loại · chi tiết</th><th>Số ký hiệu</th><th>Ngày</th><th>Trích yếu</th><th>Cơ quan / đối tác</th><th>Người ký</th><th>Số tiền</th><th>Cảnh báo</th></tr></thead><tbody>' +
    kq.dong.map(function (x) {
      return '<tr><td>' + esc(x.thu_tu_trong_file) + '</td><td>' + esc(!x.trang_tu ? '' : x.trang_tu === x.trang_den ? x.trang_tu : x.trang_tu + '–' + x.trang_den) + '</td>' +
        '<td>' + esc(x.loai_vb_ten || x.loai_vb) + (x.loai_vb_chi_tiet ? '<span class="cu">' + esc(x.loai_vb_chi_tiet) + '</span>' : '') + '</td>' +
        '<td class="ma">' + esc(x.so_ky_hieu) + (x.so_ky_hieu_ung_vien ? '<span class="cu">có thể: ' + esc(x.so_ky_hieu_ung_vien) + '</span>' : '') + '</td>' +
        '<td>' + esc(x.ngay_vb) + '</td><td>' + esc(x.trich_yeu) + '</td>' +
        '<td>' + esc(x.co_quan_ban_hanh) + (x.ben_nhan_doi_tac ? '<span class="cu">→ ' + esc(x.ben_nhan_doi_tac) + '</span>' : '') + '</td>' +
        '<td>' + esc(x.nguoi_ky) + '</td><td>' + tien(x) + '</td><td class="cb">' + esc(dichCanh(x.canh_bao)) + '</td></tr>';
    }).join('') + '</tbody></table></div>';
}

function hopThem() {
  // Thư mục có sẵn (API trả kèm tổng quan) nhóm theo phòng; chọn "Nhập link khác…" để dán link tay
  var san = AI.du.thuMucCoSan || [], nhomPh = [];
  san.forEach(function (t) { if (nhomPh.indexOf(t.phong) < 0) nhomPh.push(t.phong); });
  var chonSan = '<select class="o" id="hopSan"><option value="">— Chọn thư mục có sẵn —</option>' + nhomPh.map(function (p) {
    return '<optgroup label="' + esc(p) + '">' + san.filter(function (t) { return t.phong === p; }).map(function (t) {
      return '<option value="' + esc(t.ma) + '">' + esc(t.ma) + (t.dong ? ' (đã có dòng ' + t.dong + ')' : '') + '</option>';
    }).join('') + '</optgroup>';
  }).join('') + '<option value="__tay">Nhập link khác…</option></select>';
  moHopAi('<h3>Thêm thư mục cần đọc</h3>' +
    '<label>Thư mục Drive' + chonSan + '</label>' +
    '<label id="hopNhanLink" hidden>Link thư mục Drive<input class="o" id="hopThuMuc" placeholder="https://drive.google.com/drive/folders/…"></label>' +
    '<div class="goi-y">Thư mục phải được chia sẻ quyền Xem cho tài khoản máy của hệ thống (kể cả thư mục con).</div>' +
    '<div class="luoi2">' + oDonVi() + '' +
    '<label>Phòng<select class="o" id="hopPhong">' + oChon(Object.keys(CAU_HINH.PHONG)) + '</select></label></div>' +
    oSoFile(null, AI.du.soFileToiDa) +
    chonKhoaHtml((AI.khoa || []).filter(function (k) { return k.bat && k.goi !== 'tra_phi'; }).map(function (k) { return k.ten; })) +
    '<label>Giới hạn chi phí (USD) — chạm mức này thì tự dừng<input class="o" id="hopNs" type="number" min="0.1" step="0.1" value="' + AI.du.nganSachMacDinh + '"></label>' +
    '<label>Ghi chú<input class="o" id="hopGhiChu"></label>' +
    '<details class="nang-cao"><summary>Nâng cao: model AI, tên bảng kết quả</summary><label>Model' + chonModelHtml('hopModel', AI.du.modelMacDinh) + '</label>' +
    '<label>Tên bảng kết quả (để trống: tự đặt theo phòng)<input class="o" id="hopTab" placeholder="KQ_KT"></label></details>' +
    '<div class="ai-loi"></div>' +
    '<div class="hang"><button class="btn" data-hop="huy" type="button">Huỷ</button><button class="btn chinh" data-hop="ok" type="button">Thêm</button></div>',
    function (h) {
      ganTatCa(h);
      $('#hopSan', h).onchange = function () {
        var t = san.filter(function (x) { return x.ma === this.value; }, this)[0];
        $('#hopNhanLink', h).hidden = this.value !== '__tay';
        if (t) {   // điền sẵn theo thư mục đã lưu
          $('#hopThuMuc', h).value = t.id; $('#hopCongTy', h).value = t.congTy; $('#hopPhong', h).value = t.phong; $('#hopTab', h).value = t.tab;
          baoLoiHop(h, t.dong ? 'Thư mục này đã có ở dòng ' + t.dong + ' — thêm nữa sẽ chạy lại từ đầu vào tab khác.' : '');
        } else if (this.value === '__tay') { $('#hopThuMuc', h).value = ''; $('#hopTab', h).value = ''; baoLoiHop(h, ''); $('#hopThuMuc', h).focus(); }
      };
      $('[data-hop="ok"]', h).onclick = function () {
        if (!$('#hopThuMuc', h).value.trim()) return baoLoiHop(h, 'Chọn thư mục có sẵn hoặc dán link thư mục Drive');
        goiAi('them', { thuMuc: $('#hopThuMuc', h).value, congTy: $('#hopCongTy', h).value, phong: $('#hopPhong', h).value, model: $('#hopModel', h).value,
          soFile: giaTriSoFile(h), nganSach: Number($('#hopNs', h).value), tab: $('#hopTab', h).value, ghiChu: $('#hopGhiChu', h).value, khoaDung: giaTriKhoa(h) })
          .then(function () { dongHopAi(); thongBao('Đã thêm thư mục. Bấm "Chạy" ở thư mục đó để bắt đầu đọc.'); lamMoiAi(); }, function (e) { baoLoiHop(h, e.message); });
      };
    });
}

function hopXacNhan(tieuDe, noiDung, nhanOk, lam) {
  moHopAi('<h3>' + esc(tieuDe) + '</h3><div>' + noiDung + '</div><div class="ai-loi"></div>' +
    '<div class="hang"><button class="btn" data-hop="huy" type="button">Huỷ</button><button class="btn chinh" data-hop="ok" type="button">' + esc(nhanOk) + '</button></div>',
    function (h) { $('[data-hop="ok"]', h).onclick = function () { lam().then(function (kq) { dongHopAi(); thongBao(kq.thongBao); lamMoiAi(); }, function (e) { baoLoiHop(h, e.message); }); }; });
}

/* ---------- Kết quả + báo cáo của một dòng ---------- */
var CANH_AI = { so_hieu_khong_ro: 'Số hiệu chưa rõ', doc_mot_phan: 'Mới đọc một phần', dung_doc_som: 'AI dừng đọc sớm', qua_200_trang: 'Quá 200 trang', nhieu_van_ban_trong_file: 'File có nhiều văn bản',
  ngay_khong_ro: 'Ngày chưa rõ', so_tien_khong_ro: 'Số tiền chưa rõ', chat_luong_scan_kem: 'Bản scan kém', do_tin_cay_thap: 'Độ tin cậy thấp', loai_chua_co_trong_danh_muc: 'Loại chưa có trong danh mục', qua_200_trang: 'Quá 200 trang',
  nghi_nham_nguoi_dai_dien: 'Có thể nhầm người đại diện', van_ban_roi_khong_cung_bo: 'Văn bản không cùng một bộ', loi_file: 'Lỗi đọc file', qua_dung_luong: 'File quá lớn' };
/** "so_hieu_khong_ro; dung_doc_som (…)" -> chữ người đọc được; mã lạ giữ nguyên. */
function dichCanh(s) { return String(s || '').split(';').map(function (x) { return x.trim().replace(/^[a-z0-9_]+/, function (m) { return CANH_AI[m] || m; }); }).filter(Boolean).join(' · '); }
function moKetQuaAi(r, locTT) {
  $('#aiTienDo').hidden = true;
  $('#aiLocTT').value = locTT || ''; $('#aiLocCB').value = ''; $('#aiLocQ').value = '';
  AI.kq = { tab: r.tab, ten: tenGon(r), trang: 1 };
  $('#aiMucKq').hidden = false;
  $('#aiTieuDeKq').textContent = 'Kết quả đọc · ' + AI.kq.ten;
  $('#aiBaoCao').innerHTML = '<button class="btn nho" type="button" id="aiNutBaoCao">Xem số liệu tổng hợp (mất khoảng một phút)</button>';
  $('#aiNutBaoCao').onclick = function () {
    var tab = r.tab, loi = function (e) { if (AI.kq && AI.kq.tab === tab) $('#aiBaoCao').innerHTML = '<div class="bao-loi">' + esc(e.message) + '</div>'; };
    $('#aiBaoCao').innerHTML = '<div class="dang-tai-ai">Đang tổng hợp…</div>';
    goiAi('baoCao', { tab: tab }).then(function (b) { if (AI.kq && AI.kq.tab === tab) veBaoCaoAi(b); }, loi);
  };
  napKetQuaAi();
  $('#aiMucKq').scrollIntoView({ behavior: 'smooth', block: 'start' });
}
function veBaoCaoAi(b) {
  var tl = function (x) { return x ? x[0] + '/' + x[1] + ' (' + Math.round(x[0] / x[1] * 100) + '%)' : '—'; };
  var o = function (n, chu) { return '<span><b>' + so(n) + '</b> ' + chu + '</span>'; };
  $('#aiBaoCao').innerHTML = !b.soFile ? '' : '<div class="ai-bc-tom">' + o(b.soFile, 'file') + o(b.soVanBan, 'văn bản') + o(b.canSoatXet, 'văn bản cần soát xét') + (b.fileBoQua ? o(b.fileBoQua, 'file bỏ qua (trên 200 trang)') : '') + '</div>' +
    '<details class="ai-bc-them"><summary>Báo cáo chi tiết: cảnh báo, loại văn bản, chi phí</summary><div class="ai-bc">' +
    '<div><h3>Cần để ý</h3><ul>' + (b.canhBao.map(function (c) { return '<li>' + esc(dichCanh(c[0])) + ': ' + so(c[1]) + '</li>'; }).join('') || '<li>Không có</li>') + '</ul></div>' +
    '<div><h3>Loại văn bản</h3><ul>' + b.loaiVanBan.slice(0, 8).map(function (c) { return '<li>' + esc(c[0]) + ': ' + so(c[1]) + '</li>'; }).join('') + '</ul></div>' +
    '<div><h3>Chi phí, thời gian</h3>' + usd(b.chiPhi) + ' · trung bình ' + usd(b.chiPhiTrungBinhFile) + '/file<br>Trung bình ' + NF2.format(b.giayTrungBinhFile) + ' giây/file<br>' +
      'Tổng ' + tok(b.tongTokenVao) + ' token vào' + (b.tongTokenCache ? ' (' + tok(b.tongTokenCache) + ' trúng cache, giá 10%)' : '') + ', ' + tok(b.tongTokenRa) + ' token ra</div>' +
    '<div><h3>Khối lượng</h3>' + so(b.fileLoi) + ' file đọc lỗi sau 2 lần thử<br>' + so(b.fileNhieuVanBan) + ' file chứa nhiều văn bản' + (b.soBoHoSo ? ' (' + so(b.soBoHoSo) + ' dòng bộ hồ sơ)' : '') + '<br>Khớp dữ liệu cũ — số ký hiệu: ' + tl(b.khopSoHieuCu) + ', ngày: ' + tl(b.khopNgayCu) + '</div></div></details>';
}
function napKetQuaAi() {
  if (!AI.kq) return;
  $('#aiThanKq').innerHTML = '<tr><td colspan="9" class="rong">Đang tải… thư mục nhiều file có thể mất vài chục giây.</td></tr>';
  $('#aiPhanTrang').innerHTML = '';
  goiAi('ketQua', { tab: AI.kq.tab, trang: AI.kq.trang, co: 50, trangThai: $('#aiLocTT').value, canhBao: $('#aiLocCB').value, q: $('#aiLocQ').value.trim() })
    .then(function (d) {
      var cu = function (moi, cu2) { return cu2 && String(cu2) !== String(moi) ? '<span class="cu">cũ: ' + esc(cu2) + '</span>' : ''; };
      $('#aiThanKq').innerHTML = d.dong.length ? d.dong.map(function (x) {
        var sttf = '<td class="stt">' + esc(x.stt_file) + '</td>';
        if (x.loai_dong === 'Bộ hồ sơ') {   // dòng thông tin chung của bộ hồ sơ
          return '<tr class="dong-bo">' + sttf + '<td><a href="' + esc(x.link) + '" target="_blank" rel="noopener">' + esc(x.ten_file) + '</a></td>' +
            '<td colspan="7"><b>Bộ hồ sơ: ' + esc(x.ten_bo_ho_so) + '</b>' + (x.loai_vb_ten ? ' · ' + esc(x.loai_vb_ten) : '') +
            ' · ' + so(x.so_van_ban_con) + ' văn bản' + (x.ngay_vb ? ' · ' + esc(x.ngay_vb) + (x.ngay_den && x.ngay_den !== x.ngay_vb ? ' → ' + esc(x.ngay_den) : '') : '') +
            (x.so_ky_hieu ? ' · số hiệu bộ ' + esc(x.so_ky_hieu) : '') + (x.trich_yeu ? '<span class="cu">' + esc(x.trich_yeu) + '</span>' : '') +
            (x.canh_bao ? '<span class="cb">' + esc(dichCanh(x.canh_bao)) + '</span>' : '') + '</td></tr>';
        }
        return '<tr>' + sttf + '<td><a href="' + esc(x.link) + '" target="_blank" rel="noopener">' + esc(x.ten_file) + '</a>' +
          (x.so_van_ban_con > 1 ? '<span class="cu">văn bản ' + x.thu_tu_trong_file + '/' + x.so_van_ban_con + '</span>' : '') + '</td>' +
          '<td>' + esc(x.trang_tu ? x.trang_tu + '–' + x.trang_den : x.trang_thai === 'bo_qua' && x.so_trang ? x.so_trang + ' trang' : '') + '<span class="cu">' + esc(x.trang_da_gui ? 'gửi ' + x.trang_da_gui + ' / ' + x.so_trang : '') + '</span></td>' +
          '<td>' + esc(x.loai_vb_ten || x.loai_vb) + (x.loai_vb_chi_tiet ? ' · ' + esc(x.loai_vb_chi_tiet) : '') + cu(x.loai_vb_ten, x.loai_cu) + '</td>' +
          '<td class="ma">' + esc(x.so_ky_hieu) + (x.so_ky_hieu_ung_vien ? '<span class="cu">có thể: ' + esc(x.so_ky_hieu_ung_vien) + '</span>' : '') + cu(x.so_ky_hieu, x.so_ky_hieu_cu) + '</td>' +
          '<td>' + esc(x.ngay_vb) + cu(x.ngay_vb, x.ngay_cu) + '</td>' +
          '<td>' + esc(x.trich_yeu) + cu(x.trich_yeu, x.trich_yeu_cu) + '</td>' +
          '<td class="cb">' + esc(dichCanh(x.canh_bao)) + '</td>' +
          '<td>' + esc({ da_trich: 'Đã trích', can_soat_xet: 'Cần soát xét', loi: 'Lỗi', bo_qua: 'Bỏ qua — chuyên viên soát xét' }[x.trang_thai] || x.trang_thai) + '</td></tr>';
      }).join('') : '<tr><td colspan="9" class="rong">Chưa có kết quả nào khớp.</td></tr>';
      var soTrang = Math.max(1, Math.ceil(d.tong / d.co));
      $('#aiPhanTrang').innerHTML = '<span>' + so(d.tong) + ' dòng · trang ' + d.trang + '/' + soTrang + '</span>' +
        (d.trang > 1 ? '<button class="btn nho" data-ai-trang="' + (d.trang - 1) + '">‹ Trước</button>' : '') +
        (d.trang < soTrang ? '<button class="btn nho" data-ai-trang="' + (d.trang + 1) + '">Sau ›</button>' : '');
    }, function (e) { $('#aiThanKq').innerHTML = '<tr><td colspan="9"><div class="bao-loi">' + esc(e.message) + '</div></td></tr>'; });
}

function ganSuKienAi() {
  setInterval(function () {   // số giây "đang chạy… N giây" nhảy từng giây giữa hai lần làm mới
    $$('#manAi [data-tu]').forEach(function (e) { e.textContent = Math.round((Date.now() - Number(e.dataset.tu)) / 1000); });
  }, 1000);
  $('#aiLamMoi').onclick = function () { lamMoiAi(true).then(function () { thongBao('Đã làm mới'); }, function (e) { thongBao(e.message); }); };
  $('#aiThem').onclick = hopThem;
  $('#aiThuLink').onclick = hopThuLink;
  $('#aiThemKhoa').onclick = hopThemKhoa;
  $('#aiKhoaDs').addEventListener('click', function (e) {
    var b = e.target.closest('[data-khoa]'); if (!b) return;
    var ten = b.dataset.ten, v = b.dataset.khoa;
    var xong = function (kq) { thongBao(kq.thongBao); napKhoaAi(); }, loi = function (er) { thongBao(er.message); napKhoaAi(); };
    if (v === 'sua') return hopSuaKhoa(AI.khoa.filter(function (x) { return x.ten === ten; })[0]);
    if (v === 'xoa') return hopXacNhan('Xoá khoá ' + ten, 'Khoá bị xoá khỏi hệ thống. Muốn dùng lại phải thêm lại.', 'Xoá',
      function () { return goiAi('xoaKhoa', { ten: ten }).then(function (kq) { napKhoaAi(); return kq; }); });
    b.disabled = true;
    if (v === 'thu') { b.classList.add('dang-gui'); b.textContent = 'Đang thử'; goiAi('thuKhoa', { ten: ten }).then(xong, loi); }
    else if (v === 'bat' || v === 'tat') goiAi('suaKhoa', { ten: ten, bat: v === 'bat' }).then(xong, loi);
    else goiAi('suaKhoa', { ten: ten, len: v === 'len', xuong: v === 'xuong' }).then(xong, loi);
  });
  $('#aiDongKq').onclick = function () { $('#aiMucKq').hidden = true; $('#aiTienDo').hidden = false; AI.kq = null; };
  $('#aiLocTT').onchange = $('#aiLocCB').onchange = function () { if (AI.kq) { AI.kq.trang = 1; napKetQuaAi(); } };
  $('#aiLocQ').addEventListener('input', chongDoi(function () { if (AI.kq) { AI.kq.trang = 1; napKetQuaAi(); } }, 400));
  $('#aiPhanTrang').addEventListener('click', function (e) { var b = e.target.closest('[data-ai-trang]'); if (b && AI.kq) { AI.kq.trang = Number(b.dataset.aiTrang); napKetQuaAi(); } });
  var dongMenu = function (tru) { $$('#aiDs .ai-them[open]').forEach(function (m) { if (m !== tru) m.open = false; }); if (!tru) AI.menu = null; };
  $('#aiTienDo').addEventListener('click', function (e) {
    var b = e.target.closest('[data-ai]'); if (!b) return;
    var r = dongTheoSo(b.dataset.dong); if (!r) return;
    var v = b.dataset.ai;
    dongMenu();
    if (v === 'chay') hopChay(r, false);
    else if (v === 'thu') hopChay(r, true);
    else if (v === 'capNhatChay') { b.disabled = true; b.textContent = 'Đang đếm file…';
      goiAi('quetMoi', { dong: r.dong }).then(function (kq) {
        return lamMoiAi().catch(function () {}).then(function () {
          if (!kq.conLai) return thongBao('Không có file mới: ' + tenGon(r) + ' có ' + so(kq.tongDrive) + ' file, đã đọc hết.');
          var moiNhat = dongTheoSo(r.dong) || r;
          hopChay(Object.assign({}, moiNhat, { tongDrive: kq.tongDrive, daXong: kq.daDoc }), false, kq);
        });
      }, function (e) { thongBao(e.message); veTienDo(); }); }
    else if (v === 'chayLai') { b.disabled = true; b.textContent = 'Đang gửi…';
      goiAi('chay', { dong: r.dong }).then(function (kq) {
        if (kq.dangDoc) thongBao('Máy vẫn đang đọc ' + tenGon(r) + ', không cần chạy lại. Nếu máy đã ngưng thật, khoảng 5 phút nữa bấm lại là chạy.');
        else { thongBao('Đã chạy lại ' + tenGon(r)); batDauCho(r.dong, false); }
        lamMoiAi().catch(function () {});
      }, function (e) { thongBao(e.message); lamMoiAi().catch(function () {}); }); }
    else if (v === 'sua') hopSua(r);
    else if (v === 'ketQua') moKetQuaAi(r);
    else if (v === 'boQua') moKetQuaAi(r, 'bo_qua');
    else if (v === 'dem') { thongBao('Đang đếm file trong Drive…');
      goiAi('demFile', { dong: r.dong }).then(function (kq) { thongBao(kq.thongBao); lamMoiAi(); }, function (e) { thongBao(e.message); }); }
    else if (v === 'dung') hopXacNhan('Tạm dừng ' + tenGon(r), 'Đợt đang đọc (nếu có) sẽ làm xong rồi ngừng. Bấm Chạy để đọc tiếp từ chỗ dừng.', 'Tạm dừng',
      function () { return goiAi('dung', { dong: r.dong }).then(function () { return { thongBao: 'Đã tạm dừng ' + tenGon(r) }; }); });
    else if (v === 'xoa') hopXacNhan('Xoá ' + tenGon(r) + ' khỏi danh sách', 'Chỉ bỏ thư mục khỏi danh sách chạy. Kết quả đã đọc (bảng <b>' + esc(r.tab) + '</b>) vẫn giữ nguyên.', 'Xoá',
      function () { return goiAi('xoa', { dong: r.dong }).then(function () { return { thongBao: 'Đã xoá ' + tenGon(r) + ' khỏi danh sách' }; }); });
  });
  // nhớ phần đang mở để lần tự làm mới sau không đóng lại
  $('#aiDs').addEventListener('toggle', function (e) {
    var m = e.target;
    if (m.dataset.menu) { var d = Number(m.dataset.menu); if (m.open) { AI.menu = d; dongMenu(m); } else if (AI.menu === d) AI.menu = null; }
    else if (m.dataset.kt) AI.moCT[m.dataset.kt] = m.open;
    else if (m.id === 'aiNhomXong') AI.moXong = m.open;
  }, true);
  document.addEventListener('click', function (e) { if (!e.target.closest('.ai-them')) dongMenu(); });
  $('#aiNenHop').addEventListener('click', function (e) {
    if (e.target.closest('[data-hop="huy"]') || (e.target === this && !AI.dangThuLink)) dongHopAi();   // đang đọc file: bấm ra ngoài không đóng
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !$('#aiNenHop').hidden && !AI.dangThuLink) dongHopAi(); });
}

/* ---------- mở trang ---------- */
document.body.classList.add('che-do-ai');
KHUNG.chon('ai'); KHUNG.vet(['Chạy AI', 'Theo dõi, điều khiển']);
ganSuKienAi();
moAi();
