/* MÁY CHỦ GIẢ cho bản thử: trả dữ liệu bịa ngay trong trình duyệt, không gửi gì ra ngoài.
   Mọi tên công ty, người, số hiệu, số tiền ở đây đều là giả. Tải lại trang thì dữ liệu về như ban đầu.
   Khi khai CAU_HINH.MAY_CHU (máy chủ thật) thì tệp này tự tắt. Hình dạng dữ liệu ở đây là mẫu cho máy chủ thật. */
(function () {
  'use strict';
  if (CAU_HINH.MAY_CHU) return;

  var DV = CAU_HINH.DON_VI[0], PHONG = Object.keys(CAU_HINH.PHONG);
  var hat = 20261130;
  function ngau(n) { hat = (hat * 48271) % 2147483647; return hat % n; }
  function chon(ds) { return ds[ngau(ds.length)]; }
  function hai(n) { return ('0' + n).slice(-2); }
  function gioVn(ms) { return new Date((ms || Date.now()) + 7 * 3600000).toISOString().slice(0, 19).replace('T', ' '); }
  function tien(n) { return n.toLocaleString('vi-VN') + ' VND'; }

  /* ---------- văn bản giả ---------- */
  var DOI_TAC = ['Đối tác A', 'Đối tác B', 'Đối tác C', 'Đối tác D', 'Đối tác E'];
  var NGUOI = ['Nguyễn Văn A', 'Trần Thị B', 'Lê Văn C', 'Phạm Thị D'];
  var VIEC = ['mua văn phòng phẩm', 'thuê xe đưa đón nhân viên', 'sửa chữa nhà kho', 'cung cấp máy tính', 'bảo trì máy phát điện', 'mua vật tư sản xuất', 'vệ sinh văn phòng', 'lắp đặt camera'];
  var LOAI = [
    ['Công văn', 'CV', 'V/v đề nghị phối hợp {viec}', 0], ['Quyết định', 'QĐ', 'Quyết định phê duyệt kế hoạch {viec}', 0], ['Tờ trình', 'TTr', 'Tờ trình xin chủ trương {viec}', 1],
    ['Thông báo', 'TB', 'Thông báo lịch {viec}', 0], ['Hợp đồng', 'HĐ', 'Hợp đồng {viec}', 1], ['Biên bản', 'BB', 'Biên bản nghiệm thu {viec}', 1],
    ['Hoá đơn', 'HD', 'Hoá đơn thanh toán {viec}', 1], ['Phiếu chi', 'PC', 'Chi tiền {viec}', 1], ['Báo cáo', 'BC', 'Báo cáo tình hình {viec}', 0]
  ];
  function vanBan(phong, i, loai, viec, doiTac, nam, thang, ngay) {
    var coTien = loai[3] && ngau(5) > 0, so = coTien ? (ngau(900) + 12) * 150000 : 0;
    var mauSo = (i % 11 === 7) ? '' : hai(ngau(60) + 1) + '/' + nam + '/' + loai[1] + '-' + phong;
    var noiBan = loai[1] === 'HD' || loai[1] === 'HĐ' ? doiTac : 'Đơn vị';
    return {
      loai: loai[0], soKyHieu: mauSo, ngayIso: nam + '-' + hai(thang) + '-' + hai(ngay), nam: nam, ngay: hai(ngay) + '/' + hai(thang) + '/' + nam,
      trichYeu: loai[2].replace('{viec}', viec) + ' (mẫu)', coQuan: noiBan, doiTacB: noiBan === doiTac ? 'Đơn vị' : (loai[3] ? doiTac : ''),
      giaTri: so ? tien(so) : '', tienSo: so, nguoiKy: chon(NGUOI)
    };
  }
  var COT = ['id', 'loai', 'soKyHieu', 'ngayIso', 'nam', 'ngay', 'trichYeu', 'tenFile', 'coQuan', 'doiTacB', 'giaTri', 'tienSo', 'soTrang', 'tongTrangFile', 'trangTu', 'trangDen', 'driveId', 'tenHoSo', 'thung', 'loai1'];
  var KHO = {};
  /** Tên file kiểu máy scan: MAU_<phòng>_T<thùng>_<máy>_<ngày>_<số>.pdf; vài file tên tự đặt để thử cả trường hợp đó. */
  function tenScan(phong, f) {
    if (f % 29 === 0) return 'Ho so tu dat ten ' + f + ' (mau).pdf';
    return 'MAU_' + phong + '_T' + hai(1 + Math.floor(f / 20)) + '_00' + (1 + f % 2) + '_' + hai(1 + Math.floor(f / 8)) + '112026_' + ('000' + f).slice(-4) + '.pdf';
  }
  function khoPhong(phong) {
    if (KHO[phong]) return KHO[phong];
    var ds = [], vi = PHONG.indexOf(phong), tongFile = [84, 126, 66, 48][vi % 4];
    hat = 977 + vi * 131;
    for (var f = 1; f <= tongFile; f++) {
      var fileId = 'mau-' + phong + '-' + f, ten = tenScan(phong, f);
      var nam = 2021 + ngau(6), thang = nam === 2026 ? ngau(11) + 1 : ngau(12) + 1, ngay = ngau(27) + 1, viec = chon(VIEC), dt = chon(DOI_TAC);
      var laBo = f % 7 === 0, soVb = laBo ? 3 + ngau(3) : 1, trang = 1, tong = 0, phan = [];
      for (var k = 0; k < soVb; k++) phan.push(1 + ngau(4));
      phan.forEach(function (n) { tong += n; });
      for (var j = 0; j < soVb; j++) {
        var loai = laBo ? LOAI[[4, 2, 5, 6, 7][j]] : chon(LOAI);
        var v = vanBan(phong, f + j, loai, viec, dt, nam, thang, Math.min(28, ngay + j));
        ds.push(Object.assign(v, { id: fileId + '~' + (j + 1), tenFile: ten, soTrang: phan[j], tongTrangFile: tong, trangTu: trang, trangDen: trang + phan[j] - 1, driveId: fileId,
          tenHoSo: laBo ? 'Bộ hồ sơ ' + viec + ' đợt ' + f + ' (mẫu)' : '', thung: String(1 + Math.floor(f / 20)), loai1: '' }));
        trang += phan[j];
      }
    }
    return (KHO[phong] = ds);
  }

  /* ---------- điều khiển AI ---------- */
  var HAN_MUC = { 'model-nhanh': { rpd: 500 }, 'model-ky': { rpd: 500 } };
  var MODEL = ['model-nhanh', 'model-ky'];
  function dongMau(dong, phong, trangThai, daXong, tong, them) {
    return Object.assign({ dong: dong, thuMuc: 'thu-muc-mau-' + phong, congTy: DV, phong: phong, tab: 'KQ_' + phong, soFile: 0, tatCa: true, model: 'tu-dong', trangThai: trangThai,
      daXong: daXong, soLoi: 0, soVb: Math.round(daXong * 1.8), chiPhi: 0, soLan: Math.ceil(daXong / 60), tongPhut: Math.round(daXong / 6), lanDau: gioVn(Date.now() - 6 * 86400000),
      lanCuoi: daXong ? gioVn(Date.now() - 3600000) : '', ketQuaCuoi: '', ghiChu: '', nganSach: 10, dangKhoa: false, tokVao: daXong * 9800, tokRa: daXong * 1100,
      tongDrive: tong, demLuc: gioVn(Date.now() - 86400000), khoaDung: ['Khoá mẫu 1'] }, them || {});
  }
  var DONG = [
    dongMau(2, PHONG[0], 'Xong', 1240, 1240, { soLoi: 3 }),
    dongMau(3, PHONG[1] || PHONG[0], 'Chạy', 860, 2400, { dangKhoa: true }),
    dongMau(4, PHONG[2] || PHONG[0], 'Chạy', 120, 640),
    dongMau(5, PHONG[3] || PHONG[0], 'Dừng', 0, 310)
  ].slice(0, PHONG.length);
  var NK = [], lucDoc = Date.now(), soLo = 0;
  function ghiNhatKy(r, soFile, giay, luc, ghiChu) {
    soLo++;
    NK.unshift({ maLo: 'L' + soLo + '-' + r.dong, batDau: gioVn(luc - giay * 1000), ketThuc: gioVn(luc), giay: giay, cachGoi: 'tay', dong: String(r.dong), tab: r.tab, model: r.model,
      fileXong: soFile, fileLoi: 0, soVb: Math.round(soFile * 1.8), tokVao: soFile * 9800, tokRa: soFile * 1100, chiPhi: 0, conLai: '', ghiChu: ghiChu || '' });
    if (NK.length > 20) NK.pop();
  }
  if (DONG[1]) for (var l = 6; l >= 1; l--) ghiNhatKy(DONG[1], 52 + (l % 3) * 7, 600, Date.now() - (l - 1) * 660000 - 120000);
  /** Cho "máy" đọc tiếp theo thời gian trôi qua, giống máy chủ thật: mỗi lúc một thư mục, trên xuống dưới. */
  function tien_() {
    var buoc = Math.floor((Date.now() - lucDoc) / 2500);
    if (buoc < 1) return;
    lucDoc += buoc * 2500;
    var r = DONG.filter(function (x) { return x.dangKhoa; })[0];
    if (r) {
      var n = Math.min(buoc, r.tongDrive - r.daXong);
      r.daXong += n; r.soVb += n * 2; r.lanCuoi = gioVn();
      if (r.daXong >= r.tongDrive) { r.trangThai = 'Xong'; r.dangKhoa = false; ghiNhatKy(r, n, 60, Date.now(), 'Đã đọc hết thư mục'); }
    }
    xepHang();
  }
  function xepHang() {
    if (DONG.some(function (x) { return x.dangKhoa; })) return;
    var r = DONG.filter(function (x) { return x.trangThai === 'Chạy'; })[0];
    if (r) r.dangKhoa = true;
  }
  var KHOA = [
    { ten: 'Khoá mẫu 1', cuoi: 'MAU1', uuTien: 1, bat: true, ghiChu: 'Khoá giả', models: MODEL.slice(), loiGiaiMa: false, nghi: [] },
    { ten: 'Khoá mẫu 2', cuoi: 'MAU2', uuTien: 2, bat: false, ghiChu: 'Khoá giả', models: ['model-nhanh'], loiGiaiMa: false, nghi: [] }
  ];
  function timDong(n) { var r = DONG.filter(function (x) { return x.dong === Number(n); })[0]; if (!r) throw new Error('Không có thư mục này'); return r; }
  function timKhoa(t) { var k = KHOA.filter(function (x) { return x.ten === t; })[0]; if (!k) throw new Error('Không có khoá này'); return k; }
  function tongQuan() {
    return { dong: DONG.map(function (r) { return Object.assign({}, r); }), nhatKy: NK.slice(),
      modelChoPhep: [{ ma: 'tu-dong', ghiChu: '', gia: null }].concat(MODEL.map(function (m) { return { ma: m, ghiChu: '', gia: { vao: 0.25, ra: 1.5 } }; })),
      thuMucCoSan: PHONG.map(function (p) { var r = DONG.filter(function (x) { return x.thuMuc === 'thu-muc-mau-' + p; })[0]; return { ma: ghepDonVi(p, DV), id: 'thu-muc-mau-' + p, phong: p, congTy: DV, tab: 'KQ_' + p, dong: r ? r.dong : null }; }),
      canMa: false, modelMacDinh: 'tu-dong', nganSachMacDinh: 10, soFileToiDa: 100000, docLuc: gioVn() };
  }
  function dongKetQua(tab) {
    var phong = String(tab).replace(/^KQ_/, '').split('_')[0];
    if (PHONG.indexOf(phong) < 0) return [];
    var r = DONG.filter(function (x) { return x.tab === tab; })[0];
    if (r && !r.daXong) return [];
    var ra = [], soFile = 0, cu = '';
    khoPhong(phong).forEach(function (d, i) {
      if (d.driveId !== cu) { cu = d.driveId; soFile++; if (d.tenHoSo) ra.push({ stt_file: soFile, loai_dong: 'Bộ hồ sơ', ten_bo_ho_so: d.tenHoSo, ten_file: d.tenFile, link: linkFile(d.driveId), file_id: d.driveId, so_van_ban_con: 3, ngay_vb: d.ngayIso, trang_thai: 'bo_ho_so' }); }
      var boQua = i % 41 === 40, soat = !d.soKyHieu;
      ra.push({ stt_file: soFile, loai_dong: boQua ? 'Bỏ qua' : 'Văn bản', file_id: d.driveId, ten_file: d.tenFile, link: linkFile(d.driveId), so_trang: boQua ? 214 : d.tongTrangFile, thu_tu_trong_file: d.trangTu, so_van_ban_con: 1,
        trang_tu: boQua ? '' : d.trangTu, trang_den: boQua ? '' : d.trangDen, loai_vb_ten: boQua ? '' : d.loai, so_ky_hieu: boQua ? '' : d.soKyHieu, ngay_vb: boQua ? '' : d.ngayIso,
        trich_yeu: boQua ? '' : d.trichYeu, co_quan_ban_hanh: boQua ? '' : d.coQuan, canh_bao: boQua ? 'qua_200_trang' : soat ? 'so_hieu_khong_ro' : '', trang_thai: boQua ? 'bo_qua' : soat ? 'can_soat_xet' : 'da_trich' });
    });
    return ra;
  }
  var BOQUA = function () { var kq = {}; DONG.forEach(function (r) { kq[r.tab] = dongKetQua(r.tab).filter(function (d) { return d.trang_thai === 'bo_qua'; }).length; }); return kq; };

  var LENH = {
    tongQuan: tongQuan,
    demBoQua: BOQUA,
    thongKeNgay: function () {
      var ra = [], luot = [], dem = [0, 0, 410, 520, 0, 480, 300];
      dem.forEach(function (n, i) {
        if (!n) return;
        var ngay = new Date(Date.now() - 8 * 3600000 - i * 86400000).toISOString().slice(0, 10);
        ra.push({ ngay: ngay, dong: String(DONG[i % 2] ? DONG[i % 2].dong : 2), lo: Math.ceil(n / 60), fileXong: n, fileLoi: i % 2, vanBan: Math.round(n * 1.8), giay: n * 10, chiPhi: 0, dau: ngay + ' 15:05:00', cuoi: ngay + ' 21:40:00' });
        luot.push({ ngay: ngay, khoa: 'Khoá mẫu 1', model: 'model-nhanh', goi: n + 12, tuChoi: i % 3 });
      });
      return { theoNgay: ra.reverse(), luot: luot, soLo: soLo };
    },
    dsKhoa: function () {
      return { khoa: KHOA.map(function (k) { return Object.assign({}, k); }), model: MODEL, hanMuc: HAN_MUC,
        luot: { 'Khoá mẫu 1': { 'model-nhanh': { n: 214, vao: 2100000, ra: 236000, tc: 2 }, 'model-ky': { n: 37, vao: 380000, ra: 41000, tc: 0 } } },
        lamMoiLuc: new Date(Math.ceil((Date.now() - 8 * 3600000) / 86400000) * 86400000 + 8 * 3600000).toISOString() };
    },
    themKhoa: function () { throw new Error('Bản thử không nhận khoá. Đừng dán khoá thật vào trang này.'); },
    thuKhoa: function (p) { return { thongBao: timKhoa(p.ten).ten + ': thử đạt (giả lập)' }; },
    suaKhoa: function (p) {
      var k = timKhoa(p.ten), i = KHOA.indexOf(k);
      if (p.bat !== undefined) k.bat = !!p.bat;
      if (p.models) k.models = p.models;
      if (p.ghiChu !== undefined) k.ghiChu = p.ghiChu;
      var j = p.len ? i - 1 : p.xuong ? i + 1 : i;
      if (j !== i && KHOA[j]) { KHOA[i] = KHOA[j]; KHOA[j] = k; }
      return { thongBao: 'Đã lưu khoá ' + k.ten };
    },
    xoaKhoa: function (p) { KHOA.splice(KHOA.indexOf(timKhoa(p.ten)), 1); return { thongBao: 'Đã xoá khoá ' + p.ten }; },
    chay: function (p) {
      var r = timDong(p.dong);
      if (r.dangKhoa) return { dangDoc: true, thongBao: 'Máy đang đọc' };
      if (p.model) r.model = p.model;
      r.trangThai = r.daXong >= r.tongDrive ? 'Xong' : 'Chạy'; r.ketQuaCuoi = ''; lucDoc = Date.now(); xepHang();
      return { thongBao: 'Đã bắt đầu đọc' };
    },
    thu: function (p) {
      var r = timDong(p.dong);
      if (r.daXong < r.tongDrive) { r.daXong++; r.soVb += 2; r.lanCuoi = gioVn(); }
      ghiNhatKy(r, 1, 30, Date.now() + 1000, 'Thử 1 file');
      return { thongBao: 'Đang thử 1 file' };
    },
    dung: function (p) { var r = timDong(p.dong); r.trangThai = 'Dừng'; r.dangKhoa = false; lucDoc = Date.now(); xepHang(); return { thongBao: 'Đã dừng' }; },
    capNhat: function (p) {
      var r = timDong(p.dong);
      if (p.soFile !== undefined) { r.tatCa = p.soFile === 'Tất cả'; r.soFile = r.tatCa ? 0 : Number(p.soFile); }
      if (p.model !== undefined) r.model = p.model;
      if (p.nganSach !== undefined) r.nganSach = p.nganSach;
      if (p.ghiChu !== undefined) r.ghiChu = p.ghiChu;
      if (p.khoaDung !== undefined) r.khoaDung = p.khoaDung;
      return { thongBao: 'Đã lưu' };
    },
    them: function (p) {
      if (!p.thuMuc) throw new Error('Thiếu thư mục');
      var dong = DONG.reduce(function (m, r) { return Math.max(m, r.dong); }, 1) + 1;
      DONG.push(dongMau(dong, p.phong, 'Dừng', 0, 200, { thuMuc: p.thuMuc, congTy: p.congTy, tab: p.tab || 'KQ_' + p.phong + '_' + dong, model: p.model, khoaDung: p.khoaDung || [], ghiChu: p.ghiChu || '' }));
      return { thongBao: 'Đã thêm thư mục' };
    },
    xoa: function (p) { DONG.splice(DONG.indexOf(timDong(p.dong)), 1); return { thongBao: 'Đã xoá' }; },
    demFile: function (p) { var r = timDong(p.dong); r.demLuc = gioVn(); return { tongDrive: r.tongDrive, thongBao: ghepDonVi(r.phong, r.congTy) + ': ' + r.tongDrive + ' file PDF trong thư mục' }; },
    quetMoi: function (p) {
      var r = timDong(p.dong), moi = 8 + (r.dong * 7) % 23;
      r.tongDrive += moi; r.demLuc = gioVn();
      if (r.trangThai === 'Xong') r.trangThai = 'Dừng';
      return { tongDrive: r.tongDrive, conLai: r.tongDrive - r.daXong, daDoc: r.daXong };
    },
    ketQua: function (p) {
      var q = String(p.q || '').toLowerCase();
      var ds = dongKetQua(p.tab).filter(function (d) {
        return (!p.trangThai || d.trang_thai === p.trangThai) && (!p.canhBao || String(d.canh_bao || '').indexOf(p.canhBao) >= 0) &&
          (!q || [d.ten_file, d.so_ky_hieu, d.trich_yeu, d.loai_vb_ten, d.co_quan_ban_hanh].join(' ').toLowerCase().indexOf(q) >= 0);
      });
      var co = p.co || 50, trang = p.trang || 1;
      return { tong: ds.length, trang: trang, co: co, dong: ds.slice((trang - 1) * co, trang * co) };
    },
    baoCao: function (p) {
      var ds = dongKetQua(p.tab), vb = ds.filter(function (d) { return d.loai_dong === 'Văn bản'; }), loai = {}, file = {};
      ds.forEach(function (d) { file[d.file_id] = 1; });
      vb.forEach(function (d) { loai[d.loai_vb_ten] = (loai[d.loai_vb_ten] || 0) + 1; });
      var soat = vb.filter(function (d) { return d.trang_thai === 'can_soat_xet'; }).length, boQua = ds.filter(function (d) { return d.loai_dong === 'Bỏ qua'; }).length;
      return { tab: p.tab, soFile: Object.keys(file).length, fileTot: Object.keys(file).length, fileLoi: 0, soVanBan: vb.length, fileNhieuVanBan: ds.filter(function (d) { return d.loai_dong === 'Bộ hồ sơ'; }).length,
        soBoHoSo: ds.filter(function (d) { return d.loai_dong === 'Bộ hồ sơ'; }).length, fileBoQua: boQua, canSoatXet: soat, canhBao: soat ? [['so_hieu_khong_ro', soat]] : [],
        loaiVanBan: Object.keys(loai).map(function (k) { return [k, loai[k]]; }).sort(function (a, b) { return b[1] - a[1]; }), khopSoHieuCu: null, khopNgayCu: null,
        chiPhi: 0, chiPhiTrungBinhFile: 0, giayTrungBinhFile: 11.4, tongTokenVao: Object.keys(file).length * 9800, tongTokenCache: 0, tongTokenRa: Object.keys(file).length * 1100 };
    },
    thuLink: function (p) {
      var d = khoPhong(PHONG[0])[0];
      return { ten: 'File thử (mẫu).pdf', soTrang: 3, trangGui: '1–3', mb: 0.8, giay: 24, dung: { vao: 9400, ra: 1050 }, chiPhi: 0, maLo: 'THU-MAU', soVb: 1,
        dong: [{ thu_tu_trong_file: 1, trang_tu: 1, trang_den: 3, loai_vb_ten: d.loai, so_ky_hieu: d.soKyHieu, ngay_vb: d.ngayIso, trich_yeu: d.trichYeu, co_quan_ban_hanh: d.coQuan, ben_nhan_doi_tac: d.doiTacB, nguoi_ky: d.nguoiKy, so_tien: d.tienSo || '', don_vi_tien: d.tienSo ? 'VND' : '', canh_bao: '', phong: p.phong }] };
    }
  };

  /* ---------- nộp file ---------- */
  var NOP = [
    { ma: 'N-MAU-2', fileId: 'mau-nop-2', ten: 'Hop dong mau.pdf', luc: gioVn(Date.now() - 5400000), congTy: DV, phong: PHONG[0], nguon: 'Từ máy', mb: 1.4, trangThai: 'Đã đọc', soVb: 2, ghiChu: '' },
    { ma: 'N-MAU-1', fileId: 'mau-nop-1', ten: 'To trinh mau.pdf', luc: gioVn(Date.now() - 90000000), congTy: DV, phong: PHONG[1] || PHONG[0], nguon: 'Link Drive', mb: 0.6, trangThai: 'Chờ đọc', soVb: 0, ghiChu: '' }
  ];
  var dangTaiLen = {}, soNop = 2;
  NOP.forEach(function (x) { x.nguoiSoat = x.lucSoat = ''; });
  function themNop(o) {
    soNop++;
    var x = Object.assign({ ma: 'N-MAU-' + soNop, fileId: 'mau-nop-' + soNop, luc: gioVn(), trangThai: 'Chờ đọc', soVb: 0, ghiChu: '', nguoiSoat: '', lucSoat: '' }, o);
    NOP.unshift(x);
    return x;
  }
  function dsNop() {
    return { cauHinh: [].concat.apply([], CAU_HINH.DON_VI.map(function (c) { return PHONG.map(function (p) { return { congTy: c, phong: p, sanSang: true, lyDo: '' }; }); })),
      emailMay: 'may-doc@he-thong.example', gioiHan: { mb: 200, moiLan: 20, moiNgay: 1000 }, conTrongNgay: 1000 - NOP.length, tong: NOP.length, ds: NOP.map(function (x) { return Object.assign({}, x); }) };
  }
  function timNop(ma) { var x = NOP.filter(function (y) { return y.ma === ma; })[0]; if (!x) throw new Error('Không thấy file đã nộp'); return x; }
  var NOP_LENH = {
    taiLen: function (p) { var ma = 'demo:' + (++soNop); dangTaiLen[ma] = { ten: p.ten, mb: p.kichThuoc / 1048576, congTy: p.congTy, phong: p.phong, nguon: 'Từ máy' }; return { url: ma }; },
    ghiNhan: function (p) { var o = dangTaiLen[p.fileId]; if (!o) throw new Error('Không thấy file vừa tải'); delete dangTaiLen[p.fileId]; return themNop(o); },
    lienKet: function (p) { return { them: [themNop({ ten: 'File tu link (mau).pdf', mb: 0.9, congTy: p.congTy, phong: p.phong, nguon: 'Link Drive' })], boQua: [], conLai: 0, tong: 1 }; },
    doc: function (p) { var x = timNop(p.ma); x.trangThai = 'Đã đọc'; x.soVb = 2; return Object.assign({}, x); },
    soat: function (p) {
      var x = timNop(p.ma); if (x.trangThai !== 'Đã đọc') throw new Error('File chưa đọc xong');
      x.nguoiSoat = p.bo ? '' : (LA_QUAN_TRI ? 'admin' : 'user'); x.lucSoat = p.bo ? '' : gioVn(); return Object.assign({}, x);
    }
  };
  function ketQuaNop(ma) {
    var x = timNop(ma), ds = khoPhong(x.phong).slice(0, x.soVb || 0);
    return { file: x, dong: ds.map(function (d) { return { loai_dong: 'Văn bản', ten_bo_ho_so: '', loai_vb_ten: d.loai, so_ky_hieu: d.soKyHieu, ngay_vb: d.ngayIso, trich_yeu: d.trichYeu, co_quan_ban_hanh: d.coQuan, ben_nhan_doi_tac: d.doiTacB, nguoi_ky: d.nguoiKy, so_tien: d.tienSo ? String(d.tienSo) : '', don_vi_tien: d.tienSo ? 'VND' : '', trang_tu: String(d.trangTu), trang_den: String(d.trangDen), canh_bao: '' }; }) };
  }

  /* ---------- đón các lệnh gọi "máy chủ" ---------- */
  function tra(url, tuyChon) {
    var u = new URL(url, 'http://mau.invalid/'), than = tuyChon && tuyChon.body ? JSON.parse(tuyChon.body) : null;
    if (/\/api\/ai$/.test(u.pathname)) {
      tien_();
      if (!LENH.hasOwnProperty(than.lenh)) throw new Error('Bản thử chưa có lệnh này');
      return LENH[than.lenh](than);
    }
    if (/\/api\/nop$/.test(u.pathname)) {
      if (than) return NOP_LENH[than.lenh](than);
      return u.searchParams.get('ma') ? ketQuaNop(u.searchParams.get('ma')) : dsNop();
    }
    if (/\/api\/exec$/.test(u.pathname) && u.searchParams.get('action') === 'taiPhong') {
      var ma = String(u.searchParams.get('phamVi') || '').split('.')[1];
      var phong = PHONG.filter(function (p) { return p.toLowerCase() === ma; })[0];
      if (!phong) throw new Error('Không có phòng này');
      return { cot: COT, ds: khoPhong(phong).map(function (d) { return COT.map(function (c) { return d[c] === undefined ? '' : d[c]; }); }) };
    }
    throw new Error('Bản thử chưa có địa chỉ này');
  }
  var fetchThat = window.fetch.bind(window);
  window.fetch = function (url, tuyChon) {
    if (String(url).indexOf('demo-api/') !== 0) return fetchThat(url, tuyChon);
    return new Promise(function (xong) {
      setTimeout(function () {
        var j;
        try { j = { ok: true, data: tra(String(url), tuyChon) }; } catch (e) { j = { ok: false, loi: e.message }; }
        xong({ ok: true, status: 200, json: function () { return Promise.resolve(JSON.parse(JSON.stringify(j))); } });
      }, 250);
    });
  };
  window.DU_LIEU_MAU = {
    /** Giả việc tải file lên: không đọc, không gửi nội dung file đi đâu. */
    taiLen: function (url, tienDo) {
      return new Promise(function (xong) {
        var pt = 0, hen = setInterval(function () { pt += 20; tienDo(pt); if (pt >= 100) { clearInterval(hen); xong(url); } }, 150);
      });
    }
  };
})();
