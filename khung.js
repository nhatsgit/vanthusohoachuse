/* Khung chung: thanh trên và menu bên. Trang gọi KHUNG.chon(mục), KHUNG.vet([...]). */
(function () {
  'use strict';
  var nv = 'viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"';
  var HINH = {
    menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
    toi: '<circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor"/>',
    kho: '<rect x="3" y="4" width="18" height="5" rx="1"/><path d="M5 9v10a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9M10 13h4"/>',
    ai: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M18 6l-2.5 2.5M8.5 15.5 6 18"/>'
  };
  function svg(t) { return '<svg ' + nv + '>' + (HINH[t] || '') + '</svg>'; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var MENU = [
    { id: 'ai', ten: 'AI đọc', hinh: 'ai', link: 'index.html' },
    { id: 'tracuu', ten: 'Tra cứu hồ sơ', hinh: 'kho', link: 'tracuu.html' }
  ];
  var dangO = '';
  var top = document.getElementById('ckTop'), ben = document.getElementById('ckBen');
  var nguoi = '';
  try { nguoi = sessionStorage.getItem('vtm_nguoi') || ''; } catch (e) {}

  function veBen() {
    ben.setAttribute('aria-label', 'Menu');
    ben.innerHTML = '<div class="ck-nhan">Phân hệ</div>' + MENU.map(function (p) {
      var chon = dangO === p.id;
      return '<a class="ck-ph-he' + (chon ? ' chon' : '') + '"' + (chon ? ' aria-current="page"' : '') + ' href="' + p.link + '">' + svg(p.hinh) + '<span>' + esc(p.ten) + '</span></a>';
    }).join('') + '<div class="ck-ben-duoi"><span>Tài liệu số hoá</span><button type="button" class="ck-nut-tron" id="nutTheme" title="Đổi giao diện sáng, tối" aria-label="Đổi giao diện sáng, tối">' + svg('toi') + '</button></div>';
    document.getElementById('nutTheme').onclick = function () {
      var r = document.documentElement, toi = r.getAttribute('data-theme') === 'dark';
      r.setAttribute('data-theme', toi ? 'light' : 'dark');
      try { localStorage.setItem('vtm_theme', toi ? 'light' : 'dark'); } catch (e) {}
    };
  }
  top.innerHTML = '<button type="button" class="ck-burger" id="ckBurger" aria-label="Mở menu" title="Mở menu">' + svg('menu') + '</button>' +
    '<a class="ck-hieu" href="index.html"><b>Văn thư số hóa</b></a>' +
    '<nav class="ck-vet" id="ckVet" aria-label="Đường dẫn"></nav>' +
    (CAU_HINH.MAY_CHU ? '<span style="margin-left:auto"></span>' : '<span class="vtm-mau">Bản thử<b> · dữ liệu giả</b></span>') +
    '<span class="vtm-nguoi"><span>' + esc(nguoi) + '</span><button type="button" id="nutRa">Đăng xuất</button></span>';
  var man = document.createElement('div');
  man.className = 'ck-man'; man.id = 'ckMan';
  document.body.appendChild(man);

  function dongNgan() { document.body.classList.remove('ck-mo'); }
  document.getElementById('ckBurger').onclick = function () { document.body.classList.toggle('ck-mo'); };
  document.getElementById('nutRa').onclick = function () {
    try { sessionStorage.removeItem('vtm_nguoi'); sessionStorage.removeItem('vtm_vai'); } catch (e) {}
    location.href = 'dangnhap.html';
  };
  man.onclick = dongNgan;
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') dongNgan(); });

  window.KHUNG = {
    chon: function (id) { dangO = id; veBen(); },
    vet: function (ds) {
      document.getElementById('ckVet').innerHTML = ds.map(function (x) { return '<span>' + esc(x) + '</span>'; }).join('<i aria-hidden="true">›</i>');
    },
    thuGon: dongNgan
  };
  veBen();
})();
