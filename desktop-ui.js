// Presentation state, accessible dialogs, validation & error prevention for the local prototype only.
(() => {
  const folder = location.pathname.split('/').at(-2);
  const page = folder.replace('_desktop_bibocare', '');
  const isAdmin = folder.endsWith('_admin');
  const path = id => '../' + id + '_desktop_bibocare/index.html';
  const $ = selector => document.querySelector(selector);
  const main = $('main');
  const target = a => a.pathname.split('/').at(-2);

  // =========================================================================
  // P5.1: Shared accessible confirmation modal (focus trap, Escape, Cancel-first)
  // =========================================================================
  let activeModalClose = null;
  function showStatusToast(text) {
    let el = document.getElementById('bibo-status-toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'bibo-status-toast';
      el.setAttribute('role', 'status');
      el.setAttribute('aria-live', 'polite');
      el.className = 'fixed bottom-6 right-6 z-[110] bg-inverse-surface text-inverse-on-surface px-4 py-3 rounded-xl shadow-lg text-body-sm font-medium flex items-center gap-2 transition-opacity duration-200';
      document.body.appendChild(el);
    }
    el.textContent = text;
    el.style.opacity = '1';
    el.style.pointerEvents = 'auto';
    clearTimeout(window.__biboStatusToastTimer);
    window.__biboStatusToastTimer = setTimeout(() => {
      el.style.opacity = '0';
      el.style.pointerEvents = 'none';
    }, 3200);
  }

  window.biboConfirm = function biboConfirm(opts) {
    const {
      title = 'Xác nhận thao tác?',
      message = 'Bạn có chắc muốn tiếp tục thao tác này không?',
      cancelText = 'Giữ lại',
      confirmText = 'Xác nhận',
      danger = true,
      onConfirm = () => {},
      onCancel = () => {}
    } = opts || {};

    if (activeModalClose) activeModalClose(false);
    const prevFocus = document.activeElement;

    const overlay = document.createElement('div');
    overlay.id = 'bibo-confirm-dialog';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-labelledby', 'bibo-confirm-title');
    overlay.setAttribute('aria-describedby', 'bibo-confirm-desc');
    overlay.className = 'fixed inset-0 z-[100] bg-on-surface/45 backdrop-blur-sm flex items-center justify-center p-4';

    const confirmBtnClass = danger
      ? 'flex-1 py-2.5 px-4 rounded-full bg-error text-on-error font-label-md font-bold hover:opacity-90 transition-opacity'
      : 'flex-1 py-2.5 px-4 rounded-full bg-primary text-on-primary font-label-md font-bold hover:bg-primary-container transition-colors';

    overlay.innerHTML = [
      '<div class="bg-surface-container-lowest rounded-2xl shadow-2xl max-w-md w-full p-6 flex flex-col gap-4 relative">',
      '<button type="button" data-modal-close aria-label="Đóng hộp thoại" class="absolute top-4 right-4 w-8 h-8 rounded-full text-on-surface-variant hover:bg-surface-container flex items-center justify-center transition-colors"><span class="material-symbols-outlined text-[20px]">close</span></button>',
      '<div class="w-12 h-12 rounded-full ' + (danger ? 'bg-error-container text-error' : 'bg-primary-fixed text-primary') + ' flex items-center justify-center mx-auto"><span class="material-symbols-outlined text-[26px]">' + (danger ? 'warning' : 'help') + '</span></div>',
      '<div class="text-center space-y-1.5">',
      '<h2 id="bibo-confirm-title" class="font-headline-sm text-headline-sm text-on-surface font-bold"></h2>',
      '<p id="bibo-confirm-desc" class="font-body-sm text-body-sm text-on-surface-variant"></p>',
      '</div>',
      '<div class="flex items-center gap-3 pt-2">',
      '<button type="button" data-modal-cancel class="flex-1 py-2.5 px-4 rounded-full bg-surface-container-high hover:bg-surface-variant text-on-surface font-label-md font-bold transition-colors"></button>',
      '<button type="button" data-modal-confirm class="' + confirmBtnClass + '"></button>',
      '</div>',
      '</div>'
    ].join('');

    overlay.querySelector('#bibo-confirm-title').textContent = title;
    overlay.querySelector('#bibo-confirm-desc').textContent = message;
    const closeBtn = overlay.querySelector('[data-modal-close]');
    const cancelBtn = overlay.querySelector('[data-modal-cancel]');
    const confirmBtn = overlay.querySelector('[data-modal-confirm]');
    cancelBtn.textContent = cancelText;
    confirmBtn.textContent = confirmText;

    const focusables = [closeBtn, cancelBtn, confirmBtn];

    function close(confirmed) {
      document.removeEventListener('keydown', onKeyDown, true);
      overlay.remove();
      activeModalClose = null;
      if (confirmed) {
        onConfirm();
      } else {
        onCancel();
        if (prevFocus && typeof prevFocus.focus === 'function' && document.contains(prevFocus)) {
          prevFocus.focus();
        }
      }
    }
    activeModalClose = close;

    function onKeyDown(e) {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopImmediatePropagation();
        close(false);
        return;
      }
      if (e.key === 'Tab') {
        const idx = focusables.indexOf(document.activeElement);
        e.preventDefault();
        if (e.shiftKey) {
          focusables[(idx <= 0 ? focusables.length : idx) - 1].focus();
        } else {
          focusables[(idx + 1) % focusables.length].focus();
        }
      }
    }

    overlay.addEventListener('click', e => {
      if (e.target === overlay) close(false);
    });
    closeBtn.addEventListener('click', () => close(false));
    cancelBtn.addEventListener('click', () => close(false));
    confirmBtn.addEventListener('click', () => close(true));
    document.addEventListener('keydown', onKeyDown, true);

    document.body.appendChild(overlay);
    // Focus ALWAYS starts on Cancel so pressing Enter never triggers destructive action by default.
    cancelBtn.focus();
  };

  // =========================================================================
  // P5.1: Destructive action guard (Address book & Admin management tables)
  // Skip gi_h_ng (handled by shop.js with Undo) & y_u_c_u_h_y_n_h_ng (already confirmation screen)
  // =========================================================================
  const guardDestructive = (page === 'a_ch_giao_h_ng') || isAdmin;
  if (guardDestructive && page !== 'y_u_c_u_h_y_n_h_ng') {
    document.addEventListener('click', e => {
      if (e.target.closest('#bibo-confirm-dialog, #deleteModal')) return;
      const btn = e.target.closest('button');
      if (!btn || btn.disabled) return;
      const iconText = [...btn.querySelectorAll('.material-symbols-outlined')].map(s => s.textContent.trim()).join(' ');
      const labelText = (btn.getAttribute('aria-label') || btn.title || btn.innerText || '').trim().toLowerCase();

      const isDelete = /\b(delete|delete_outline|delete_forever)\b/.test(iconText)
        || (/\bxóa\b/.test(labelText) && !labelText.includes('bộ lọc') && !labelText.includes('tìm kiếm'));
      const isLock = /\b(block|lock|person_off)\b/.test(iconText)
        || /\bkhóa\b/.test(labelText);

      if (!isDelete && !isLock) return;

      e.preventDefault();
      e.stopImmediatePropagation();

      const row = btn.closest('tr, article, [data-address-card], .rounded-xl, .rounded-2xl');
      const nameNode = row?.querySelector('h3, h4, td:nth-child(2), td:first-child, strong, .font-bold');
      const rawName = (nameNode?.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 60);
      const itemLabel = rawName ? '"' + rawName + '"' : 'mục đã chọn';

      if (isLock) {
        window.biboConfirm({
          title: 'Khóa tài khoản ' + itemLabel + '?',
          message: 'Tài khoản sẽ tạm ngừng quyền truy cập hệ thống cho đến khi được quản trị viên mở khóa lại.',
          cancelText: 'Giữ lại',
          confirmText: 'Xác nhận khóa',
          danger: true,
          onConfirm: () => {
            if (row) {
              row.classList.add('opacity-60');
              btn.setAttribute('aria-pressed', 'true');
            }
            showStatusToast('Đã khóa ' + itemLabel + ' (chế độ demo).');
          }
        });
      } else {
        window.biboConfirm({
          title: 'Xóa ' + itemLabel + '?',
          message: 'Mục này sẽ bị gỡ khỏi danh sách hiển thị. Thao tác này không làm thay đổi dữ liệu máy chủ bên ngoài.',
          cancelText: 'Giữ lại',
          confirmText: 'Xác nhận xóa',
          danger: true,
          onConfirm: () => {
            const nextRow = row?.nextElementSibling || row?.previousElementSibling;
            if (row && (row.tagName === 'TR' || row.tagName === 'ARTICLE' || page === 'a_ch_giao_h_ng')) {
              row.remove();
            }
            const nextFocus = nextRow?.querySelector('button, a') || main?.querySelector('h1');
            if (nextFocus) {
              if (!nextFocus.hasAttribute('tabindex') && nextFocus.tagName === 'H1') nextFocus.setAttribute('tabindex', '-1');
              nextFocus.focus();
            }
            showStatusToast('Đã xóa ' + itemLabel + '.');
          }
        });
      }
    }, true);
  }

  // =========================================================================
  // P5.2: Unsaved form leave guard (warn ONLY when user actually edited fields)
  // =========================================================================
  const isFormPage = /^(th_m_s_a_a_ch|t_o_ch_nh_s_a_|th_m_qu_n_tr_chi_ti_t_s_n_ph_m|t_o_phi_u_nh_p_h_ng|nh_gi_s_n_ph_m|t_o_y_u_c_u_h_tr|th_ng_tin_c_nh_n|c_i_t_t_i_kho_n_b_o_m_t)/.test(page)
    || /^(t_o_ch_nh_s_a_|th_m_qu_n_tr_|t_o_phi_u_)/.test(folder);
  let formDirty = false;
  if (isFormPage && main) {
    const markDirty = e => {
      if (!e.isTrusted) return;
      const t = e.target;
      if (!t || !main.contains(t)) return;
      if (t.matches('input:not([type="search"]), textarea, select')) {
        formDirty = true;
      }
    };
    main.addEventListener('input', markDirty);
    main.addEventListener('change', markDirty);

    document.addEventListener('click', e => {
      if (!formDirty || e.target.closest('#bibo-confirm-dialog')) return;
      const link = e.target.closest('a[href]');
      const cancelBtn = !link && e.target.closest('button');
      const isCancelBtn = cancelBtn && /\b(hủy|quay lại|thoát)\b/i.test(cancelBtn.textContent || '');
      if (!link && !isCancelBtn) return;
      if (link && (link.getAttribute('href') === '#' || link.href === location.href)) return;

      e.preventDefault();
      e.stopImmediatePropagation();
      const destHref = link ? link.href : null;
      window.biboConfirm({
        title: 'Rời khỏi biểu mẫu chưa lưu?',
        message: 'Các thay đổi bạn vừa nhập chưa được lưu và sẽ bị mất nếu bạn rời khỏi trang này.',
        cancelText: 'Tiếp tục chỉnh',
        confirmText: 'Bỏ thay đổi',
        danger: true,
        onConfirm: () => {
          formDirty = false;
          if (destHref) location.href = destHref;
          else history.back();
        }
      });
    }, true);
  }

  // Grouped admin sections keep the parent highlighted on detail pages.
  const sidebar = $('aside');
  const returns = ['chi_ti_t_y_u_c_u_i_tr','y_u_c_u_i_tr_ho_n_ti_n'];
  if (sidebar) {
    let section = folder === 'b_o_c_o_t_n_kho_nh_p_xu_t_h_ng_bibocare_admin' ? 'qu_n_l_kho_h_ng_bi_n_ng_t_n_bibocare_admin' : folder;
    if (returns.includes(page)) section = 'l_ch_s_i_tr_ho_n_ti_n_desktop_bibocare';
    if (folder==='th_m_qu_n_tr_chi_ti_t_s_n_ph_m_bibocare_admin') section='qu_n_l_s_n_ph_m_bibocare_admin';
    const current = [...sidebar.querySelectorAll('a[href]')].find(a => target(a) === section);
    const old = sidebar.querySelector('a[aria-current="page"]');
    if (current && current !== old) {
      if (old) {
        old.removeAttribute('aria-current');
        const normal = current.className;
        current.className = old.className;
        old.className = normal;
      }
      current.setAttribute('aria-current','page');
    }
  }
  for (const icon of document.querySelectorAll('button .material-symbols-outlined')) {
    const dir = icon.textContent.trim();
    if (!['chevron_left','chevron_right'].includes(dir)) continue;
    const btn = icon.closest('button');
    if (!btn.parentElement.querySelector('button[aria-current="page"]')) continue;
    btn.setAttribute('aria-label',dir==='chevron_left'?'Trang trước':'Trang sau');
    btn.classList.add('page-arrow');
  }
  const profile = {name:'Nguyễn Bích Ngọc', shortName:'Bích Ngọc'};
  if (isAdmin) {
    const name = $('header button .font-title-md');
    if (name && name.textContent.includes(profile.shortName)) name.textContent=profile.name;
    const toggle=$('.admin-menu-toggle');
    function syncSidebar(){
      const open=!document.body.classList.contains('bibo-sidebar-collapsed');
      toggle.setAttribute('aria-expanded',String(open));
      toggle.title=open?'Thu gọn menu':'Mở rộng menu';
      toggle.setAttribute('aria-label',toggle.title);
    }
    if(toggle){
      syncSidebar();
      toggle.addEventListener('click',syncSidebar);
      sidebar?.querySelectorAll('nav a').forEach(a=>{
        const label=a.querySelector('span:not(.material-symbols-outlined)')?.textContent.trim();
        if(label){a.title=label;a.setAttribute('aria-label',label)}
      });
    }
    for (const icon of document.querySelectorAll('main .material-symbols-outlined')) {
      if (icon.textContent.trim() !== 'arrow_back') continue;
      const a = icon.closest('a,button');
      if (!a) continue;
      const parent = sidebar && [...sidebar.querySelectorAll('a')].find(x=>x.href===a.href);
      const title = parent?.querySelector('span:not(.material-symbols-outlined)')?.textContent.trim();
      a.title = title ? 'Quay lại ' + title : 'Quay lại danh sách';
      a.setAttribute('aria-label',a.title);
    }

    // P7.2: Admin Orders live row selection counter + real interactive pagination
    if (folder === 'qu_n_l_n_h_ng_bibocare_admin') {
      const table = main?.querySelector('table');
      const tbody = table?.querySelector('tbody');
      const masterCb = table?.querySelector('thead input[type="checkbox"]');
      const bulkBar = [...(main?.querySelectorAll('div') || [])].find(d => d.classList.contains('bg-secondary-container') && /Đã chọn \d+ đơn hàng/.test(d.textContent));
      const bulkBadge = bulkBar?.querySelector('.bg-secondary.text-on-secondary');
      const bulkTitle = bulkBar?.querySelector('.font-title-md');
      const bulkTotal = bulkBar?.querySelector('strong.tabular-nums');

      const parseVnd = txt => Number((txt || '').replace(/[^\d]/g, '')) || 0;
      const fmtVnd = n => n.toLocaleString('vi-VN') + '₫';

      function syncOrderBulk() {
        if (!tbody) return;
        const rows = [...tbody.querySelectorAll('tr')];
        let checkedCount = 0;
        let sum = 0;
        rows.forEach(tr => {
          const cb = tr.querySelector('input[type="checkbox"]');
          const on = !!cb?.checked;
          tr.classList.toggle('bg-primary-fixed/15', on);
          if (on) {
            checkedCount++;
            const priceCell = tr.querySelector('td.text-right.tabular-nums');
            sum += parseVnd(priceCell?.textContent);
          }
        });
        if (masterCb) {
          masterCb.checked = rows.length > 0 && checkedCount === rows.length;
          masterCb.indeterminate = checkedCount > 0 && checkedCount < rows.length;
        }
        if (bulkBar) {
          bulkBar.style.display = checkedCount ? '' : 'none';
          if (bulkBadge) bulkBadge.textContent = String(checkedCount);
          if (bulkTitle) bulkTitle.textContent = 'Đã chọn ' + checkedCount + ' đơn hàng';
          if (bulkTotal) bulkTotal.textContent = fmtVnd(sum);
        }
      }

      tbody?.addEventListener('change', e => {
        if (e.target.matches('input[type="checkbox"]')) syncOrderBulk();
      });
      masterCb?.addEventListener('change', () => {
        tbody?.querySelectorAll('input[type="checkbox"]').forEach(cb => { cb.checked = masterCb.checked; });
        syncOrderBulk();
      });

      const page1Html = tbody?.innerHTML || '';
      const makeOrderRow = o => [
        '<tr class="hover:bg-surface-container-low/60 transition-colors">',
        '<td class="py-3.5 pl-space-md pr-2 text-center"><input class="w-4 h-4 rounded accent-primary" type="checkbox"></td>',
        '<td class="py-3.5 px-3"><a class="font-title-md text-title-md text-primary hover:underline tabular-nums" href="../chi_ti_t_n_h_ng_c_p_nh_t_tr_ng_th_i_bibocare_admin/index.html">' + o.code + '</a><div class="font-caption text-caption text-on-surface-variant">' + o.ship + '</div></td>',
        '<td class="py-3.5 px-3"><div class="font-semibold text-on-surface">' + o.cust + '</div><div class="font-caption text-caption text-on-surface-variant tabular-nums">' + o.phone + '</div></td>',
        '<td class="py-3.5 px-3"><div class="text-on-surface font-medium">' + o.prod + '</div><div class="font-caption text-caption text-on-surface-variant">' + o.sub + '</div></td>',
        '<td class="py-3.5 px-3"><div class="text-on-surface">' + o.pay + '</div><span class="font-caption text-caption text-secondary font-medium">' + o.paySt + '</span></td>',
        '<td class="py-3.5 px-3 text-right font-price-md text-price-md text-on-surface tabular-nums">' + o.total + '</td>',
        '<td class="py-3.5 px-3"><span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full ' + o.stCls + ' font-label-sm text-label-sm">' + o.st + '</span></td>',
        '<td class="py-3.5 px-3 text-on-surface-variant tabular-nums">' + o.date + '<br><span class="font-caption text-caption">' + o.time + '</span></td>',
        '<td class="py-3.5 pr-space-md pl-3 text-right"><a href="../chi_ti_t_n_h_ng_c_p_nh_t_tr_ng_th_i_bibocare_admin/index.html" class="inline-flex items-center justify-center px-2.5 py-1.5 rounded-lg bg-surface-container text-on-surface font-label-sm text-label-sm hover:bg-surface-container-high">Chi tiết</a></td>',
        '</tr>'
      ].join('');

      const orderPages = {
        1: { range: '1–5', html: page1Html },
        2: {
          range: '6–10',
          html: [
            { code:'#BBC-20250517-8865', ship:'Hỏa tốc 2H • Kho Tân Bình', cust:'Đỗ Quỳnh Trang', phone:'0903 551 209 • Q.1, TP.HCM', prod:'Sữa Aptamil Profutura Úc Số 1', sub:'1 lon 900g • Chuẩn Y khoa', pay:'VietQR Vietcombank', paySt:'Đã thanh toán', total:'1.050.000₫', st:'Đang giao hàng', stCls:'bg-surface-container-high text-on-surface', date:'17/05/2025', time:'15:18' },
            { code:'#BBC-20250517-8859', ship:'GHN • Kho Đống Đa', cust:'Hoàng Bảo Ngọc', phone:'0978 220 411 • Cầu Giấy, Hà Nội', prod:'Tã quần Merries Size L 44 miếng', sub:'3 bịch • Tặng khăn ướt', pay:'Ví MoMo', paySt:'Đã thanh toán', total:'1.125.000₫', st:'Hoàn tất', stCls:'bg-secondary-container text-on-secondary-container', date:'17/05/2025', time:'14:02' },
            { code:'#BBC-20250517-8852', ship:'Viettel Post • Kho Quận 7', cust:'Ngô Thanh Thảo', phone:'0918 602 334 • Q.2, TP.HCM', prod:'Máy tiệt trùng UV Fatzbaby King 1', sub:'Bảo hành điện tử 24 tháng', pay:'Thẻ Mastercard', paySt:'Đã thanh toán', total:'2.490.000₫', st:'Đang đóng gói', stCls:'bg-secondary-container text-on-secondary-container', date:'17/05/2025', time:'12:40' },
            { code:'#BBC-20250517-8847', ship:'Hỏa tốc 2H • Kho Tân Bình', cust:'Bùi Minh Châu', phone:'0932 889 102 • Bình Thạnh, TP.HCM', prod:'Vitamin D3 K2 BioAmicus 10ml', sub:'2 lọ • Nhập khẩu Canada', pay:'COD (Tiền mặt)', paySt:'Thu hộ 660.000₫', total:'660.000₫', st:'Chờ xác nhận', stCls:'bg-primary-fixed text-on-primary-fixed-variant', date:'17/05/2025', time:'11:15' },
            { code:'#BBC-20250517-8840', ship:'GHN • Kho Đà Nẵng', cust:'Lý Phương Anh', phone:'0964 118 773 • Sơn Trà, Đà Nẵng', prod:'Nước rửa bình sữa D-nee Organic', sub:'2 chai 620ml + 1 túi refill', pay:'VNPAY QR', paySt:'Đã thanh toán', total:'235.000₫', st:'Hoàn tất', stCls:'bg-secondary-container text-on-secondary-container', date:'17/05/2025', time:'09:50' }
          ].map(makeOrderRow).join('')
        },
        3: {
          range: '11–15',
          html: [
            { code:'#BBC-20250516-8831', ship:'Hỏa tốc 2H • Kho Đống Đa', cust:'Trịnh Thùy Dương', phone:'0915 304 881 • Thanh Xuân, Hà Nội', prod:'Bình sữa Pigeon PPSU 160ml', sub:'2 bình • Kèm núm ti SS', pay:'VietQR BIDV', paySt:'Đã thanh toán', total:'740.000₫', st:'Hoàn tất', stCls:'bg-secondary-container text-on-secondary-container', date:'16/05/2025', time:'20:10' },
            { code:'#BBC-20250516-8824', ship:'GHN • Kho Tân Bình', cust:'Nguyễn Khánh Linh', phone:'0909 441 290 • Tân Phú, TP.HCM', prod:'Bột ăn dặm HiPP Organic Đào Mơ', sub:'4 hộp • Cho bé 4M+', pay:'Ví MoMo', paySt:'Đã thanh toán', total:'520.000₫', st:'Đang giao hàng', stCls:'bg-surface-container-high text-on-surface', date:'16/05/2025', time:'18:45' },
            { code:'#BBC-20250516-8819', ship:'Viettel Post • Kho Quận 7', cust:'Phan Thị Thu Hà', phone:'0982 773 512 • Ninh Kiều, Cần Thơ', prod:'Máy hút sữa điện đôi Medela', sub:'Chính hãng Thụy Sĩ', pay:'Thẻ Visa', paySt:'Đã thanh toán', total:'4.290.000₫', st:'Hoàn tất', stCls:'bg-secondary-container text-on-secondary-container', date:'16/05/2025', time:'16:20' },
            { code:'#BBC-20250516-8813', ship:'Hỏa tốc 2H • Kho Tân Bình', cust:'Đặng Mỹ Duyên', phone:'0933 102 645 • Q.10, TP.HCM', prod:'Tã dán Moony Natural Newborn', sub:'2 bịch 62 miếng', pay:'COD (Tiền mặt)', paySt:'Thu hộ 730.000₫', total:'730.000₫', st:'Chờ xác nhận', stCls:'bg-primary-fixed text-on-primary-fixed-variant', date:'16/05/2025', time:'15:05' },
            { code:'#BBC-20250516-8809', ship:'GHN • Kho Đống Đa', cust:'Võ Ngọc Ánh', phone:'0971 809 224 • Hai Bà Trưng, Hà Nội', prod:'Kem hăm Bepanthen Balm 30g', sub:'2 tuýp • Đức', pay:'VNPAY QR', paySt:'Đã thanh toán', total:'198.000₫', st:'Hoàn tất', stCls:'bg-secondary-container text-on-secondary-container', date:'16/05/2025', time:'13:30' }
          ].map(makeOrderRow).join('')
        },
        69: {
          range: '341–342',
          html: [
            { code:'#BBC-20250401-7102', ship:'GHN • Kho Tân Bình', cust:'Tô Hải Yến', phone:'0902 615 449 • Q.5, TP.HCM', prod:'Sữa Meiji Hohoemi Số 0 800g', sub:'1 lon • Nội địa Nhật', pay:'VietQR ACB', paySt:'Đã thanh toán', total:'520.000₫', st:'Hoàn tất', stCls:'bg-secondary-container text-on-secondary-container', date:'01/04/2025', time:'10:12' },
            { code:'#BBC-20250401-7101', ship:'Viettel Post • Kho Đống Đa', cust:'Mai Thanh Tâm', phone:'0981 334 908 • Long Biên, Hà Nội', prod:'Bộ 2 núm ti Hegen Fast Flow', sub:'Cho bé 6M+', pay:'COD (Tiền mặt)', paySt:'Đã thu 250.000₫', total:'250.000₫', st:'Hoàn tất', stCls:'bg-secondary-container text-on-secondary-container', date:'01/04/2025', time:'08:40' }
          ].map(makeOrderRow).join('')
        }
      };

      const pagWrap = [...(main?.querySelectorAll('div') || [])]
        .filter(d => /Hiển thị\s+1–5/.test(d.textContent) && d.querySelector('button[aria-current="page"]'))
        .at(-1);
      if (pagWrap && tbody) {
        const rangeSpan = [...pagWrap.querySelectorAll('span')].find(s => /trên tổng số/.test(s.textContent));
        const rangeStrong = rangeSpan?.querySelector('strong.tabular-nums');
        const pageOrder = [1, 2, 3, 69];
        let currentPage = 1;
        const pageBtns = [...pagWrap.querySelectorAll('button')];
        const prevBtn = pageBtns.find(b => b.textContent.trim() === 'chevron_left');
        const nextBtn = pageBtns.find(b => b.textContent.trim() === 'chevron_right');
        const numBtns = pageBtns.filter(b => /^\d+$/.test(b.textContent.trim()));

        function goOrderPage(p) {
          if (!orderPages[p]) return;
          currentPage = p;
          tbody.innerHTML = orderPages[p].html;
          if (rangeStrong) rangeStrong.textContent = orderPages[p].range;
          numBtns.forEach(b => {
            const active = Number(b.textContent.trim()) === p;
            if (active) {
              b.setAttribute('aria-current', 'page');
              b.className = 'w-9 h-9 rounded-lg bg-primary text-on-primary font-label-md text-label-md';
            } else {
              b.removeAttribute('aria-current');
              b.className = 'w-9 h-9 rounded-lg bg-surface-container-lowest text-on-surface hover:bg-surface-container font-label-md text-label-md';
            }
          });
          if (prevBtn) prevBtn.disabled = p === 1;
          if (nextBtn) nextBtn.disabled = p === 69;
          syncOrderBulk();
        }

        numBtns.forEach(b => b.addEventListener('click', () => goOrderPage(Number(b.textContent.trim()))));
        prevBtn?.addEventListener('click', () => {
          const i = pageOrder.indexOf(currentPage);
          if (i > 0) goOrderPage(pageOrder[i - 1]);
        });
        nextBtn?.addEventListener('click', () => {
          const i = pageOrder.indexOf(currentPage);
          if (i >= 0 && i < pageOrder.length - 1) goOrderPage(pageOrder[i + 1]);
        });
      }
      syncOrderBulk();
    }
    return;
  }

  const logout = $('[data-path="dang-xuat"]');
  const sessionKey = 'bibocare.demo.member';
  const memberPage = logout || ['thanh_to_n','x_c_nh_n_n_h_ng','thanh_to_n_ch_x_c_nh_n','thanh_to_n_th_t_b_i'].includes(page);
  if (memberPage) sessionStorage.setItem(sessionKey,'yes');
  logout?.addEventListener('click',()=>sessionStorage.removeItem(sessionKey));
  const account = $('header [data-path="tai-khoan"]');
  const login = $('header [data-path="dang-nhap"]');
  document.querySelectorAll('header a[data-path="trang-chu"], header a[data-path="home"]').forEach(logo => {
    if (!logo.getAttribute('aria-label')) logo.setAttribute('aria-label', 'BiboCare – Trang chủ');
  });
  function paintAccount() {
    if (!account || !login) return;
    const member = sessionStorage.getItem(sessionKey)==='yes';
    account.textContent = member ? profile.shortName : 'Đăng nhập';
    account.href = path(member?'t_i_kho_n_c_a_t_i':'ng_nh_p');
    login.textContent = member ? 'Tài khoản của tôi' : 'Đăng ký';
    login.href = path(member?'t_i_kho_n_c_a_t_i':'ng_k_t_i_kho_n');
  }
  paintAccount();
  window.addEventListener('pageshow',e=>{
    if (e.persisted && logout && !sessionStorage.getItem(sessionKey)) return location.replace(path('ng_nh_p'));
    paintAccount();
  });

  const nav = $('header nav[aria-label="Danh mục chính"]');
  if (nav) {
    const group = {
      chi_ti_t_b_i_vi_t_c_m_nang:'c_m_nang_m_b',
      chi_ti_t_ch_ng_tr_nh_khuy_n_m_i:'ch_ng_tr_nh_khuy_n_m_i',
      danh_m_c_s_a_dinh_d_ng:'danh_m_c_th_c_ph_m_n_d_m'
    }[page] || page;
    for (const a of nav.querySelectorAll('a[href]')) {
      const destination=a.closest('[data-category-menu-panel]') ? page : group;
      if (target(a)===destination+'_desktop_bibocare' && (a.closest('[data-category-menu-panel]') || !['s_n_ph_m_theo_giai_o_n_ph_t_tri_n','danh_m_c_ch_m_s_c_v_sinh_cho_b'].includes(page))) a.setAttribute('aria-current','page');
      else a.removeAttribute('aria-current');
    }
  }

  if(['s_n_ph_m_theo_giai_o_n_ph_t_tri_n','danh_m_c_ch_m_s_c_v_sinh_cho_b'].includes(page)){
    document.querySelector('[data-category-menu-btn]')?.setAttribute('aria-current','page');
  }
  const flows = {
    gi_h_ng:[1,'Đang chọn'],
    thanh_to_n:[2,'Đang thực hiện'],
    thanh_to_n_ch_x_c_nh_n:[2,'Chờ xác nhận'],
    thanh_to_n_th_t_b_i:[2,'Chưa thành công'],
    x_c_nh_n_n_h_ng:[3,'Hoàn thành']
  };
  if (flows[page]) {
    const [step,status] = flows[page];
    const bar = document.createElement('ol');
    bar.className='checkout-steps';
    bar.setAttribute('aria-label','Tiến trình đặt hàng');
    ['Giỏ hàng','Thanh toán','Xác nhận đơn hàng'].forEach((label,i)=>{
      const li=document.createElement('li');
      const done=i+1<step || step===3;
      const active=i+1===step;
      if (active) li.setAttribute('aria-current','step');
      if (done) li.className='is-done';
      const name=document.createElement('span');
      name.textContent=label;
      const badge=document.createElement('b');
      badge.textContent=done?'✓':String(i+1);
      const state=document.createElement('small');
      state.textContent=active?status:done?'Hoàn thành':'Tiếp theo';
      li.append(badge,state,name);
      bar.append(li);
    });
    main.prepend(bar);
  }

  // Prefer a related source list, with a stable destination for direct links.
  const catalog = ['t_t_c_danh_m_c_s_n_ph_m','Danh mục sản phẩm'];
  const product = ['chi_ti_t_s_n_ph_m','Chi tiết sản phẩm'];
  const help = ['trung_t_m_h_tr','Trung tâm hỗ trợ'];
  const orders = ['n_h_ng_c_a_t_i','Đơn hàng của tôi'];
  const back = {
    chi_ti_t_b_i_vi_t_c_m_nang:['c_m_nang_m_b','Cẩm nang mẹ và bé'],
    chi_ti_t_b_i_vi_t_h_tr:help, c_u_h_i_th_ng_g_p:help, li_n_h_bibocare:help, t_o_y_u_c_u_h_tr:help,
    chi_ti_t_ch_ng_tr_nh_khuy_n_m_i:['ch_ng_tr_nh_khuy_n_m_i','Chương trình khuyến mãi'],
    chi_ti_t_th_ng_hi_u:['danh_s_ch_th_ng_hi_u','Danh sách thương hiệu'],
    chi_ti_t_s_n_ph_m:catalog, so_s_nh_s_n_ph_m:catalog,
    t_y_ch_nh_combo_s_n_ph_m:['danh_s_ch_combo_s_n_ph_m','Danh sách combo'],
    h_i_p_v_s_n_ph_m:product, t_ng_h_p_nh_gi_s_n_ph_m:product,
    ng_k_th_ng_b_o_c_h_ng:product, nh_gi_s_n_ph_m:product,
    chi_ti_t_n_h_ng:orders, tra_c_u_n_h_ng:orders, h_a_n_i_n_t:orders,
    chi_ti_t_y_u_c_u_i_tr:['l_ch_s_i_tr_ho_n_ti_n','Lịch sử đổi trả'],
    y_u_c_u_i_tr_ho_n_ti_n:orders, y_u_c_u_h_y_n_h_ng:orders,
    thanh_to_n_ch_x_c_nh_n:['thanh_to_n','Quay lại thanh toán'],
    thanh_to_n_th_t_b_i:['thanh_to_n','Quay lại thanh toán']
  };
  const params = new URLSearchParams(location.search);
  const from = document.referrer && new URL(document.referrer);
  const source = from?.origin===location.origin ? target(from)?.replace('_desktop_bibocare','') : '';
  let dest = back[page];
  if (page==='nh_gi_s_n_ph_m' && source==='n_h_ng_c_a_t_i') dest=orders;
  if (page==='so_s_nh_s_n_ph_m' && source==='chi_ti_t_s_n_ph_m') dest=product;
  if (page==='tra_c_u_n_h_ng' && source==='x_c_nh_n_n_h_ng') dest=[source,'Xác nhận đơn hàng'];
  if (page==='y_u_c_u_h_y_n_h_ng' && (params.get('from')==='detail' || source==='chi_ti_t_n_h_ng')) {
    dest=['chi_ti_t_n_h_ng','Chi tiết đơn hàng'];
  }
  if (page==='y_u_c_u_h_y_n_h_ng') {
    const backHref = dest[0]==='chi_ti_t_n_h_ng' ? path('chi_ti_t_n_h_ng') + '?order=' + (params.get('order') || '7710') : path('n_h_ng_c_a_t_i');
    document.querySelectorAll('[data-cancel-back]').forEach(a => { a.href = backHref; });
  }
  if (page==='chi_ti_t_n_h_ng') {
    const orderId = params.get('order') || '7710';
    const presets = {
      '7710': { status:'pending', code:'#BBC-20250517-7710', label:'Chờ xác nhận', cls:'bg-tertiary-fixed text-on-tertiary-fixed-variant', dot:'bg-tertiary animate-pulse' },
      '5102': { status:'delivered', code:'#BBC-20250410-5102', label:'Đã giao hàng', cls:'bg-secondary-container text-on-secondary-fixed-variant', dot:'bg-secondary' },
      '3301': { status:'cancelled', code:'#BBC-20250402-3301', label:'Đã hủy', cls:'bg-error-container text-on-error-container', dot:'bg-error' }
    };
    const info = presets[orderId] || presets['7710'];
    const h1 = main?.querySelector('h1');
    if (h1) h1.textContent = 'Chi tiết đơn hàng ' + info.code;
    const crumb = main?.querySelector('nav span.font-semibold');
    if (crumb) crumb.textContent = 'Chi tiết đơn hàng ' + info.code;
    const badge = $('#order-status-badge');
    if (badge) {
      badge.className = 'inline-flex items-center gap-space-xs px-space-md py-1 rounded-full font-label-md text-label-md ' + info.cls;
      badge.innerHTML = '<span class="w-2 h-2 rounded-full ' + info.dot + '"></span><span>' + info.label + '</span>';
    }
    document.querySelectorAll('[data-order-action]').forEach(el => {
      el.classList.toggle('hidden', el.dataset.orderAction !== info.status);
    });
    const cancelCard = $('#cancel-reason')?.closest('section');
    if (cancelCard) cancelCard.classList.toggle('hidden', info.status !== 'pending');
  }
  if (page==='n_h_ng_c_a_t_i') {
    const tabKey = 'bibocare.orders.tab';
    const tabs = [...document.querySelectorAll('[data-filter-status],[data-tab],button[data-status]')];
    const saved = sessionStorage.getItem(tabKey);
    if (saved) {
      const match = tabs.find(t => (t.dataset.filterStatus || t.dataset.tab || t.dataset.status) === saved);
      if (match) match.click();
    }
    tabs.forEach(t => t.addEventListener('click', () => {
      const val = t.dataset.filterStatus || t.dataset.tab || t.dataset.status;
      if (val) sessionStorage.setItem(tabKey, val);
    }));
  }
  if (page==='so_s_nh_s_n_ph_m' && dest===catalog) dest=null;
  if (dest===catalog && /^(danh_m_c_|t_m_ki_m_|s_n_ph_m_|mua_s_m_|trang_ch$|chi_ti_t_th_ng_hi_u)/.test(source)) {
    dest=[source,source==='trang_ch'?'Trang chủ':source.startsWith('t_m_')?'Kết quả tìm kiếm':'Danh sách sản phẩm'];
  }
  // Keep a contextual return only when the breadcrumb cannot restore the list.
  const listing = /^(danh_m_c_|t_m_ki_m_|s_n_ph_m_|mua_s_m_|chi_ti_t_th_ng_hi_u)/;
  const listKey = 'bibocare.productList';
  const controls = () => [...main.querySelectorAll('input[type=checkbox],input[type=radio],select')];
  if (main && listing.test(page)) {
    const currentNumber=()=>main.querySelector('button[aria-current="page"]')?.textContent.trim();
    const initial = controls().map(c=>c.type==='select-one'?c.selectedIndex:c.checked);
    main.addEventListener('click', e=>{
      const a=e.target.closest('a[href]');
      if (!a || target(a)!=='chi_ti_t_s_n_ph_m_desktop_bibocare') return;
      const state=controls().map(c=>c.type==='select-one'?c.selectedIndex:c.checked);
      const url=new URL(location.href);
      const search=main.querySelector('#desktop-search-input');
      if (page.startsWith('t_m_ki_m_') && search) url.searchParams.set('q',search.value);
      sessionStorage.setItem(listKey,JSON.stringify({url:url.href,state,y:scrollY,number:currentNumber(),filtered:Number(currentNumber())>1||state.some((v,i)=>v!==initial[i])||url.search.length>0}));
    },true);
    if (source==='chi_ti_t_s_n_ph_m') {
      const saved=JSON.parse(sessionStorage.getItem(listKey)||'null');
      if(saved?.url===location.href) window.addEventListener('load',()=>{
        controls().forEach((c,i)=>{
          if(saved.state[i]===undefined || saved.state[i]===initial[i]) return;
          if(c.type==='select-one') c.selectedIndex=saved.state[i]; else c.checked=saved.state[i];
          c.dispatchEvent(new Event('change',{bubbles:true}));
        });
        if(saved.number && saved.number!==currentNumber()){
          const bar=main.querySelector('button[aria-current="page"]')?.parentElement;
          [...(bar?.querySelectorAll('button')||[])].find(b=>b.textContent.trim()===saved.number)?.click();
        }
        requestAnimationFrame(()=>scrollTo(0,saved.y));
      });
    }
  }
  let returnURL;
  if (page==='chi_ti_t_s_n_ph_m') {
    dest=null;
    const saved=JSON.parse(sessionStorage.getItem(listKey)||'null');
    if (listing.test(source) && saved && (saved.filtered || source.startsWith('t_m_ki_m_'))) {
      const url=new URL(saved.url);
      if(url.origin===location.origin && url.pathname===from.pathname){
        returnURL=url.href;
        dest=[source,source.startsWith('t_m_ki_m_')?'Kết quả tìm kiếm':'Danh sách đã lọc'];
      }
    }
  }
  if(dest && !returnURL && !flows[page] && main && [...main.querySelectorAll('nav a[href]')].some(a=>target(a)===dest[0]+'_desktop_bibocare')) dest=null;
  if (dest && main) {
    const link=document.createElement('a');
    link.className='context-back';
    link.href=returnURL || path(dest[0]);
    link.textContent='← '+dest[1];
    const heading=main.querySelector('h1:not(.sr-only)');
    if (flows[page]) main.querySelector('.checkout-steps').after(link);
    else if (main.querySelector('aside')) {
      const side=main.querySelector('aside');
      const content=side.nextElementSibling;
      if (content && content.contains(heading)) content.prepend(link);
      else main.prepend(link);
    } else main.prepend(link);
  }

  const shipping = document.querySelectorAll('input[name="shipping_method"]');
  function paintDelivery() {
    const standard = sessionStorage.getItem('bibocare.demo.delivery')==='standard';
    shipping.forEach((radio,i)=>{
      radio.checked=i===Number(standard);
      const card=radio.closest('label');
      for (const cls of ['ring-2','ring-primary','shadow-md','bg-surface-container-lowest'])
        card.classList.toggle(cls,radio.checked);
      card.classList.toggle('bg-surface-container-low/40',!radio.checked);
    });
    document.querySelectorAll('[data-standard]').forEach(label=>{
      label.dataset.express ||= label.textContent;
      label.textContent=standard?label.dataset.standard:label.dataset.express;
    });
  }
  shipping.forEach((radio,i)=>radio.addEventListener('change',()=>{
    if (radio.checked) sessionStorage.setItem('bibocare.demo.delivery',i?'standard':'express');
    paintDelivery();
  }));
  paintDelivery();
  window.addEventListener('pageshow',paintDelivery);

  // =========================================================================
  // P7.1: Global Header Search query forwarding (?q=...)
  // =========================================================================
  document.querySelectorAll('header [data-search-submit]').forEach(submitLink => {
    const hdrInput = submitLink.parentElement?.querySelector('input[type="text"], input[type="search"]');
    if (!hdrInput) return;
    submitLink.addEventListener('click', e => {
      const q = hdrInput.value.trim();
      if (!q) return;
      e.preventDefault();
      location.href = '../t_m_ki_m_k_t_qu_desktop_bibocare/index.html?q=' + encodeURIComponent(q);
    });
  });

  // =========================================================================
  // P5.2 + P7.1: Search Empty State, Live Filtering, Breadcrumb & Pagination Sync
  // =========================================================================
  if (page === 't_m_ki_m_k_t_qu') {
    const searchInput = $('#desktop-search-input');
    const grid = main?.querySelector('.grid.grid-cols-4');
    const h1Span = main?.querySelector('h1 span.text-primary');
    const countStrong = main?.querySelector('h1 + span strong');
    const breadcrumbCurrent = main?.querySelector('nav span.font-bold');
    const paginationBar = [...(main?.querySelectorAll('div') || [])]
      .filter(d => d.querySelector('button[aria-current="page"]') && /Tiếp theo/.test(d.textContent))
      .at(-1) || null;
    const norm = s => (s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');

    if (searchInput && grid) {
      // Append authentic BiboCare catalog items so searching "Tã Moony", "Sữa Meiji", "D-nee" from Header returns matching cards
      const extraCatalogHtml = [
        { brand:'MOONY NHẬT BẢN', title:'Tã dán Moony Natural Newborn 62 miếng bông Organic Cotton', price:'365.000₫', old:'410.000₫', img:'../assets/img_07_10e6910d77.png', rating:'4.9', sold:'3.4k' },
        { brand:'MOONY NHẬT BẢN', title:'Tã quần Moony Natural Size M 46 miếng siêu thấm thoáng khí', price:'385.000₫', old:'425.000₫', img:'../assets/img_07_10e6910d77.png', rating:'4.9', sold:'2.8k' },
        { brand:'MEIJI NHẬT BẢN', title:'Sữa Bột Trẻ Em Meiji Hohoemi Số 0 (0–12 Tháng) 800g Nội Địa Nhật', price:'520.000₫', old:'600.000₫', img:'../assets/img_12_de379abc4a.png', rating:'5.0', sold:'4.1k' },
        { brand:'D-NEE THÁI LAN', title:'Nước Rửa Bình Sữa D-nee Organic 620ml chiết xuất hữu cơ', price:'78.000₫', old:'95.000₫', img:'../assets/img_21_1b6864eaba.png', rating:'4.8', sold:'5.2k' }
      ].map(item => [
        '<article data-extra-search-card style="display:none" class="bg-surface-container-lowest rounded-xl overflow-hidden shadow-sm hover:shadow-md transition-all duration-300 flex flex-col group relative">',
        '<div class="w-full aspect-square bg-surface-container-low p-4 relative overflow-hidden flex items-center justify-center">',
        '<a class="block cursor-pointer" href="../chi_ti_t_s_n_ph_m_desktop_bibocare/index.html"><img alt="' + item.title + '" class="w-full h-full object-contain group-hover:scale-105 transition-transform duration-300" src="' + item.img + '"></a>',
        '</div>',
        '<div class="p-space-sm flex flex-col flex-1">',
        '<span class="text-caption font-caption uppercase tracking-wider text-secondary font-bold mb-1">' + item.brand + '</span>',
        '<a class="block hover:text-primary transition-colors cursor-pointer" href="../chi_ti_t_s_n_ph_m_desktop_bibocare/index.html"><h3 class="font-title-md text-title-md text-on-surface line-clamp-2 leading-tight group-hover:text-primary transition-colors font-semibold mb-2">' + item.title + '</h3></a>',
        '<div class="flex items-center gap-1 mb-2"><div class="flex items-center text-amber-500"><span class="material-symbols-outlined text-[14px]" style="font-variation-settings:\'FILL\' 1;">star</span><span class="font-bold text-caption font-caption text-on-surface ml-0.5">' + item.rating + '</span></div><span class="text-outline text-caption font-caption">• Đã bán ' + item.sold + '</span></div>',
        '<div class="mt-auto pt-2 flex items-baseline justify-between"><div class="flex flex-col"><span class="font-price-lg text-price-lg text-primary font-bold">' + item.price + '</span><span class="font-caption text-caption text-outline line-through">' + item.old + '</span></div><a href="../gi_h_ng_desktop_bibocare/index.html" class="w-9 h-9 rounded-full bg-primary-fixed text-primary hover:bg-primary hover:text-on-primary transition-colors flex items-center justify-center shadow-sm" title="Xem giỏ hàng"><span class="material-symbols-outlined text-[20px]">add_shopping_cart</span></a></div>',
        '</div></article>'
      ].join('')).join('');
      grid.insertAdjacentHTML('beforeend', extraCatalogHtml);

      const cards = [...grid.querySelectorAll('article')];
      const emptyBox = document.createElement('div');
      emptyBox.id = 'search-empty-state';
      emptyBox.className = 'hidden bg-surface-container-lowest rounded-2xl p-10 shadow-sm text-center flex flex-col items-center gap-4 my-2';
      emptyBox.innerHTML = [
        '<div class="w-16 h-16 rounded-full bg-surface-container flex items-center justify-center text-on-surface-variant"><span class="material-symbols-outlined text-[32px]">search_off</span></div>',
        '<h2 class="font-headline-sm text-headline-sm text-on-surface font-bold">Không tìm thấy sản phẩm cho <span data-empty-keyword class="text-primary"></span></h2>',
        '<p class="font-body-sm text-body-sm text-on-surface-variant max-w-md">Không có sản phẩm nào khớp với từ khóa hoặc bộ lọc hiện tại. Mẹ có thể xóa bộ lọc hoặc quay lại danh mục chính để xem thêm sản phẩm.</p>',
        '<div class="flex flex-wrap items-center justify-center gap-3 pt-2">',
        '<button type="button" data-reset-filters class="px-5 py-2.5 rounded-full bg-primary text-on-primary font-label-md font-bold hover:bg-primary-container transition-colors">Xóa bộ lọc</button>',
        '<a href="../t_t_c_danh_m_c_s_n_ph_m_desktop_bibocare/index.html" class="px-5 py-2.5 rounded-full bg-surface-container-high hover:bg-surface-variant text-on-surface font-label-md font-bold transition-colors">Quay lại danh mục</a>',
        '</div>'
      ].join('');
      grid.after(emptyBox);

      const defaultQuery = searchInput.value;
      const sidebarChecks = [...(main.querySelectorAll('aside input[type="checkbox"]') || [])];
      const initialChecked = sidebarChecks.map(c => c.checked);

      function applySearchFilter() {
        const rawQ = searchInput.value.trim();
        const nq = norm(rawQ);
        const tokens = nq ? nq.split(/\s+/).filter(Boolean) : [];
        const extraFilters = sidebarChecks.filter((c, idx) => c.checked && !initialChecked[idx]);
        const isDefaultView = rawQ === defaultQuery && extraFilters.length === 0;

        let visible = 0;
        cards.forEach(card => {
          const isExtra = card.hasAttribute('data-extra-search-card');
          if (isDefaultView) {
            const showCard = !isExtra;
            card.style.display = showCard ? '' : 'none';
            if (showCard) visible++;
            return;
          }
          const txt = norm(card.textContent);
          let match = !tokens.length || tokens.every(tk => txt.includes(tk));
          if (match && extraFilters.length) {
            match = extraFilters.every(chk => {
              const lbl = norm(chk.closest('label')?.textContent || '').replace(/\(\d+\)/g, '').trim();
              const parts = lbl.split(/\s+/).filter(w => w.length > 2);
              return !parts.length || parts.some(p => txt.includes(p));
            });
          }
          card.style.display = match ? '' : 'none';
          if (match) visible++;
        });

        const headerField=$('header input[aria-label="Tìm kiếm sản phẩm"]');
        if (headerField) headerField.value=rawQ;
        const currentURL=new URL(location.href);
        currentURL.searchParams.set('q',rawQ);
        if (currentURL.href!==location.href) history.replaceState(history.state,'',currentURL);
        const labelText = rawQ || 'Tất cả sản phẩm';
        if (h1Span) h1Span.textContent = '“' + labelText + '”';
        if (breadcrumbCurrent) breadcrumbCurrent.textContent = 'Kết quả cho “' + labelText + '”';
        if (countStrong) countStrong.textContent = String(isDefaultView ? 34 : visible);
        const sortCount = [...main.querySelectorAll('span')].find(s => /Hiển thị\s+/i.test(s.textContent) && s.querySelector('strong'));
        if (sortCount) {
          sortCount.innerHTML = visible
            ? 'Hiển thị <strong class="text-on-surface">1 - ' + visible + '</strong> trong số <strong class="text-on-surface">' + (isDefaultView ? 34 : visible) + '</strong>'
            : 'Hiển thị <strong class="text-on-surface">0</strong> trong số <strong class="text-on-surface">0</strong>';
        }
        grid.style.display = visible ? '' : 'none';
        if (paginationBar) paginationBar.style.display = (visible > 0 && (isDefaultView || visible > 8)) ? '' : 'none';
        emptyBox.classList.toggle('hidden', visible > 0);
        if (!visible) {
          emptyBox.querySelector('[data-empty-keyword]').textContent = '“' + (rawQ || 'bộ lọc đã chọn') + '”';
        }
      }

      function resetFilters() {
        searchInput.value = '';
        sidebarChecks.forEach((c, idx) => { c.checked = initialChecked[idx]; });
        applySearchFilter();
        searchInput.focus();
      }

      const submitBtn = searchInput.closest('.flex-1')?.querySelector('button.bg-primary');
      submitBtn?.addEventListener('click', e => { e.preventDefault(); applySearchFilter(); });
      searchInput.addEventListener('keydown', e => {
        if (e.key === 'Enter') { e.preventDefault(); applySearchFilter(); }
      });
      sidebarChecks.forEach(c => c.addEventListener('change', applySearchFilter));
      emptyBox.querySelector('[data-reset-filters]')?.addEventListener('click', resetFilters);
      const clearAllBtn = [...main.querySelectorAll('button')].find(b => /xóa tất cả bộ lọc/i.test(b.textContent));
      clearAllBtn?.addEventListener('click', e => { e.preventDefault(); resetFilters(); });

      const initialQ = params.get('q');
      if (initialQ !== null) {
        searchInput.value = initialQ;
        const hdrSearch = $('header input[aria-label="Tìm kiếm sản phẩm"]');
        if (hdrSearch) hdrSearch.value = initialQ;
        applySearchFilter();
      }
    }
  }

  // =========================================================================
  // P5.2: Shared Inline Form Validation Helpers
  // =========================================================================
  const emailRx = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const vnPhoneRx = /^(0|\+84)[35789]\d{8}$/;

  function setFieldError(input, msg) {
    if (!input) return;
    const container = input.closest('.flex.flex-col') || input.parentElement;
    let err = container?.querySelector('.bibo-field-error[data-for="' + (input.id || input.name) + '"]');
    if (!msg) {
      input.setAttribute('aria-invalid', 'false');
      input.classList.remove('ring-2', 'ring-error');
      if (err) err.remove();
      return;
    }
    input.setAttribute('aria-invalid', 'true');
    input.classList.add('ring-2', 'ring-error');
    if (!err && container) {
      err = document.createElement('p');
      err.className = 'bibo-field-error text-xs font-semibold text-error mt-1 flex items-center gap-1';
      err.setAttribute('role', 'alert');
      err.dataset.for = input.id || input.name || 'field';
      container.appendChild(err);
    }
    if (err) err.textContent = msg;
  }

  // Login validation (ng_nh_p)
  if (page === 'ng_nh_p') {
    const form = $('#login-form');
    const idInp = $('#login-identifier');
    const pwInp = $('#login-password');
    const legacyIdErr = $('#identifier-error');
    if (form && idInp && pwInp) {
      form.setAttribute('novalidate', '');
      idInp.addEventListener('input', () => {
        if (legacyIdErr) legacyIdErr.classList.add('hidden');
        setFieldError(idInp, '');
      });
      pwInp.addEventListener('input', () => setFieldError(pwInp, ''));
      form.addEventListener('submit', e => {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (legacyIdErr) legacyIdErr.classList.add('hidden');
        let firstInvalid = null;
        const rawId = idInp.value.trim();
        const cleanPhone = rawId.replace(/\s+/g, '');
        if (!rawId) {
          setFieldError(idInp, 'Vui lòng nhập email hoặc số điện thoại.');
          firstInvalid ||= idInp;
        } else if (!emailRx.test(rawId) && !vnPhoneRx.test(cleanPhone)) {
          setFieldError(idInp, 'Email hoặc số điện thoại Việt Nam chưa đúng định dạng.');
          firstInvalid ||= idInp;
        } else {
          setFieldError(idInp, '');
        }
        const pw = pwInp.value;
        if (!pw) {
          setFieldError(pwInp, 'Vui lòng nhập mật khẩu.');
          firstInvalid ||= pwInp;
        } else if (pw.length < 6) {
          setFieldError(pwInp, 'Mật khẩu cần ít nhất 6 ký tự.');
          firstInvalid ||= pwInp;
        } else {
          setFieldError(pwInp, '');
        }
        if (firstInvalid) {
          firstInvalid.focus();
          return;
        }
        sessionStorage.setItem(sessionKey, 'yes');
        location.href = path('t_i_kho_n_c_a_t_i');
      }, true);
    }
  }

  // Register validation (ng_k_t_i_kho_n)
  if (page === 'ng_k_t_i_kho_n') {
    const form = $('#bibocare-register-form');
    if (form) {
      form.setAttribute('novalidate', '');
      const fullName = $('#fullName') || form.querySelector('input[name="fullName"], input[type="text"]');
      const phoneInp = $('#phone');
      const emailInp = $('#email');
      const pwInp = $('#password');
      const cfInp = $('#confirmPassword');
      const termsInp = $('#terms');
      [fullName, phoneInp, emailInp, pwInp, cfInp].forEach(inp => {
        inp?.addEventListener('input', () => setFieldError(inp, ''));
      });
      termsInp?.addEventListener('change', () => setFieldError(termsInp, ''));

      form.addEventListener('submit', e => {
        e.preventDefault();
        e.stopImmediatePropagation();
        let firstInvalid = null;

        if (fullName && !fullName.value.trim()) {
          setFieldError(fullName, 'Vui lòng nhập họ và tên.');
          firstInvalid ||= fullName;
        } else if (fullName) setFieldError(fullName, '');

        const ph = (phoneInp?.value || '').replace(/\s+/g, '');
        if (phoneInp) {
          if (!ph) {
            setFieldError(phoneInp, 'Vui lòng nhập số điện thoại.');
            firstInvalid ||= phoneInp;
          } else if (!vnPhoneRx.test(ph)) {
            setFieldError(phoneInp, 'Số điện thoại Việt Nam chưa hợp lệ (10 chữ số, bắt đầu bằng 0).');
            firstInvalid ||= phoneInp;
          } else setFieldError(phoneInp, '');
        }

        const em = (emailInp?.value || '').trim();
        if (emailInp) {
          if (!em) {
            setFieldError(emailInp, 'Vui lòng nhập địa chỉ email.');
            firstInvalid ||= emailInp;
          } else if (!emailRx.test(em)) {
            setFieldError(emailInp, 'Địa chỉ email không đúng định dạng (ví dụ: mebe@bibocare.vn).');
            firstInvalid ||= emailInp;
          } else setFieldError(emailInp, '');
        }

        const pw = pwInp?.value || '';
        const pwOk = pw.length >= 8 && /[A-Z]/.test(pw) && /[0-9]/.test(pw);
        if (pwInp) {
          if (!pw) {
            setFieldError(pwInp, 'Vui lòng nhập mật khẩu.');
            firstInvalid ||= pwInp;
          } else if (!pwOk) {
            setFieldError(pwInp, 'Mật khẩu cần tối thiểu 8 ký tự, gồm ít nhất 1 chữ hoa và 1 chữ số.');
            firstInvalid ||= pwInp;
          } else setFieldError(pwInp, '');
        }

        const cf = cfInp?.value || '';
        if (cfInp) {
          if (!cf) {
            setFieldError(cfInp, 'Vui lòng nhập lại mật khẩu để xác nhận.');
            firstInvalid ||= cfInp;
          } else if (cf !== pw) {
            setFieldError(cfInp, 'Mật khẩu xác nhận chưa trùng khớp.');
            firstInvalid ||= cfInp;
          } else setFieldError(cfInp, '');
        }

        if (termsInp && !termsInp.checked) {
          setFieldError(termsInp, 'Vui lòng đồng ý với Điều khoản sử dụng và Chính sách bảo mật.');
          firstInvalid ||= termsInp;
        } else if (termsInp) setFieldError(termsInp, '');

        if (firstInvalid) {
          firstInvalid.focus();
          return;
        }
        const fb = $('#form-feedback');
        if (fb) {
          fb.classList.remove('hidden', 'bg-error-container', 'text-on-error-container');
          fb.classList.add('bg-secondary-container', 'text-on-secondary-container');
          fb.textContent = 'Đăng ký thành công! Chào mừng mẹ đến với BiboCare.';
        }
      }, true);
    }
  }

  // Forgot Password (qu_n_m_t_kh_u): masked target + sent state + resend countdown
  if (page === 'qu_n_m_t_kh_u') {
    const form = $('#forgot-password-form');
    const inp = $('#recovery-input');
    const fb = $('#recovery-feedback');
    if (form && inp && fb) {
      fb.classList.add('hidden');
      let timerId = null;

      function maskTarget(val) {
        const v = val.trim();
        if (v.includes('@')) {
          const [u, dom] = v.split('@');
          return (u.length <= 2 ? u[0] + '***' : u.slice(0, 2) + '***') + '@' + dom;
        }
        const clean = v.replace(/\s+/g, '');
        return clean.slice(0, 3) + '****' + clean.slice(-3);
      }

      function startCountdown(masked) {
        clearInterval(timerId);
        let secs = 60;
        fb.classList.remove('hidden');
        fb.innerHTML = [
          '<span class="material-symbols-outlined text-[20px] text-on-secondary-container shrink-0 mt-0.5" style="font-variation-settings:\'FILL\' 1;">check_circle</span>',
          '<div class="flex flex-col gap-2 flex-1">',
          '<p class="font-body-sm text-body-sm text-on-secondary-fixed">Đã gửi liên kết khôi phục mật khẩu tới <strong data-masked-target></strong>. Vui lòng kiểm tra hộp thư hoặc tin nhắn.</p>',
          '<div class="flex flex-wrap items-center gap-3">',
          '<button type="button" id="resend-recovery-btn" disabled class="px-3.5 py-1.5 rounded-full bg-surface-container-lowest text-on-surface-variant font-label-sm font-bold opacity-70 cursor-not-allowed">Gửi lại sau 60s</button>',
          '<a href="../t_l_i_m_t_kh_u_desktop_bibocare/index.html" class="font-label-sm text-primary font-bold hover:underline">Mở trang đặt lại mật khẩu mẫu →</a>',
          '</div>',
          '</div>'
        ].join('');
        fb.querySelector('[data-masked-target]').textContent = masked;
        const resendBtn = fb.querySelector('#resend-recovery-btn');
        timerId = setInterval(() => {
          secs -= 1;
          if (secs <= 0) {
            clearInterval(timerId);
            resendBtn.disabled = false;
            resendBtn.className = 'px-3.5 py-1.5 rounded-full bg-primary text-on-primary font-label-sm font-bold hover:bg-primary-container transition-colors cursor-pointer';
            resendBtn.textContent = 'Gửi lại mã khôi phục';
          } else {
            resendBtn.textContent = 'Gửi lại sau ' + secs + 's';
          }
        }, 1000);
        resendBtn.addEventListener('click', () => {
          if (!resendBtn.disabled) startCountdown(masked);
        });
      }

      inp.addEventListener('input', () => setFieldError(inp, ''));
      form.addEventListener('submit', e => {
        e.preventDefault();
        e.stopImmediatePropagation();
        const raw = inp.value.trim();
        const cleanPhone = raw.replace(/\s+/g, '');
        if (!raw) {
          setFieldError(inp, 'Vui lòng nhập email hoặc số điện thoại đã đăng ký.');
          inp.focus();
          return;
        }
        if (!emailRx.test(raw) && !vnPhoneRx.test(cleanPhone)) {
          setFieldError(inp, 'Email hoặc số điện thoại Việt Nam chưa đúng định dạng.');
          inp.focus();
          return;
        }
        setFieldError(inp, '');
        startCountdown(maskTarget(raw));
      }, true);
    }
  }

  // Add/Edit Address validation (th_m_s_a_a_ch)
  if (page === 'th_m_s_a_a_ch') {
    const form = $('#address-form');
    const nameInp = $('#recipient-name');
    const phoneInp = $('#phone-number');
    const streetInp = $('#street-address');
    if (form && nameInp && phoneInp && streetInp) {
      [nameInp, phoneInp, streetInp].forEach(i => i.addEventListener('input', () => setFieldError(i, '')));
      function validateAddress(e) {
        e.preventDefault();
        e.stopImmediatePropagation();
        let firstInvalid = null;
        if (!nameInp.value.trim()) {
          setFieldError(nameInp, 'Vui lòng nhập họ và tên người nhận.');
          firstInvalid ||= nameInp;
        } else setFieldError(nameInp, '');

        const cleanPh = phoneInp.value.replace(/\s+/g, '');
        if (!cleanPh) {
          setFieldError(phoneInp, 'Vui lòng nhập số điện thoại nhận hàng.');
          firstInvalid ||= phoneInp;
        } else if (!vnPhoneRx.test(cleanPh)) {
          setFieldError(phoneInp, 'Số điện thoại không hợp lệ (cần 10 chữ số, ví dụ 0912345678).');
          firstInvalid ||= phoneInp;
        } else setFieldError(phoneInp, '');

        if (!streetInp.value.trim()) {
          setFieldError(streetInp, 'Vui lòng nhập số nhà, tên đường hoặc tòa nhà.');
          firstInvalid ||= streetInp;
        } else setFieldError(streetInp, '');

        if (firstInvalid) {
          firstInvalid.focus();
          return false;
        }
        formDirty = false;
        showStatusToast('Đã lưu địa chỉ giao hàng thành công.');
        return true;
      }
      form.addEventListener('submit', validateAddress, true);
      const saveBtn = [...form.querySelectorAll('button')].find(b => /lưu địa chỉ/i.test(b.textContent));
      saveBtn?.addEventListener('click', validateAddress, true);
    }
  }

  // =========================================================================
  // P5.2: PDP Out-of-Stock Guard (chi_ti_t_s_n_ph_m)
  // =========================================================================
  if (page === 'chi_ti_t_s_n_ph_m') {
    const addBtn = $('#btn-add-cart');
    const buyBtn = $('#btn-buy-now');
    const notifyBtn = $('#btn-notify-stock');
    if (addBtn && buyBtn && notifyBtn) {
      const oosNotice = document.createElement('p');
      oosNotice.id = 'pdp-oos-notice';
      oosNotice.setAttribute('role', 'status');
      oosNotice.className = 'hidden text-xs font-semibold text-error bg-error-container/50 text-on-error-container px-3 py-2 rounded-lg mb-space-md';
      oosNotice.textContent = 'Phân loại "Lon 800g (Mẫu mới)" hiện tạm hết hàng — không thể thêm vào giỏ. Mẹ vui lòng chọn phân loại khác hoặc nhấn "Báo tôi khi có hàng".';
      addBtn.parentElement.before(oosNotice);

      let isOutOfStock = false;
      function syncOos(inStock) {
        isOutOfStock = !inStock;
        addBtn.disabled = !inStock;
        addBtn.setAttribute('aria-disabled', String(!inStock));
        buyBtn.setAttribute('aria-disabled', String(!inStock));
        oosNotice.classList.toggle('hidden', inStock);
      }

      document.querySelectorAll('.variant-card').forEach(card => {
        card.addEventListener('click', () => {
          const oos = /tạm hết hàng/i.test(card.textContent);
          syncOos(!oos);
        });
      });

      [addBtn, buyBtn].forEach(ctrl => {
        ctrl.addEventListener('click', e => {
          if (!isOutOfStock) return;
          e.preventDefault();
          e.stopImmediatePropagation();
          oosNotice.classList.remove('hidden');
          notifyBtn.focus();
        }, true);
        ctrl.addEventListener('keydown', e => {
          if (!isOutOfStock || !['Enter', ' '].includes(e.key)) return;
          e.preventDefault();
          e.stopImmediatePropagation();
          oosNotice.classList.remove('hidden');
          notifyBtn.focus();
        }, true);
      });
    }
  }
})();

// [value, items, units, low stock, expires within 60 days, expires within six months]
window.stockSnapshots=[
    [[2850000000,285,20100,20,4,5],[1970000000,197,14150,12,3,4]],
    [[2780000000,280,19300,18,3,5],[1910000000,192,13310,11,2,3]]
  ];
;(function setupDesktop(){
  const wallet=document.querySelector('#wallet-tabs');
  function wireTabs(buttons,update){
    function select(index){
      buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)));
      update(index);
    }
    buttons.forEach((b,i)=>{
      b.dataset.biboHandled='1';
      b.addEventListener('click',()=>select(i));
      b.addEventListener('keydown',e=>{
        if(!['ArrowLeft','ArrowRight'].includes(e.key))return;
        e.preventDefault();
        const next=(i+(e.key==='ArrowLeft'?-1:1)+buttons.length)%buttons.length;
        buttons[next].focus();select(next);
      });
    });
    select(0);
    return select;
  }
  if(wallet){
    const available=wallet.nextElementSibling;
    const history=available.nextElementSibling;
    const buttons=[...wallet.querySelectorAll('button')];
    const used=[...history.querySelectorAll('article')];
    wireTabs(buttons,i=>{
      available.hidden=i!==0;
      history.hidden=i===0;
      history.querySelector('h2').textContent=i===1?'Voucher đã sử dụng':'Voucher đã hết hạn';
      used.forEach((el,n)=>el.hidden=n!==i-1);
    });
  }
  const filters=[...document.querySelectorAll('[data-filter-promo]')];
  if(filters.length){
    const kind=document.querySelector('[data-promo-kind]');
    const records=[...document.querySelectorAll('main tr[data-promo]')];
    const campaign=records.some(row=>row.dataset.promo==='scheduled');
    const keys=['all','active',campaign?'scheduled':'used','expired'];
    const search=document.createElement('input');
    search.type='search'; search.placeholder='Tìm theo tên hoặc mã';
    search.setAttribute('aria-label',search.placeholder);
    search.className='promo-search';
    const toolbar=filters[0].parentElement.parentElement;
    toolbar.classList.add('promo-toolbar');
    kind.before(search);
    const empty=document.createElement('div');
    empty.className='promo-empty';
    empty.innerHTML='<span role="status">Không có kết quả phù hợp.</span> <button type="button" data-bibo-handled="1">Xóa bộ lọc</button>';
    toolbar.after(empty);
    let active=0;
    const labels=filters.map(b=>b.textContent.split(' (')[0]);
    function render(index){
      active=index;
      let count=0;
      const totals=[0,0,0,0];
      records.forEach(row=>{
        const type=Number(row.dataset.kind);
        const match=(!kind.selectedIndex || type===kind.selectedIndex) && row.textContent.toLowerCase().includes(search.value.trim().toLowerCase());
        const group=keys.indexOf(row.dataset.promo);
        if(match){totals[0]++;totals[group]++}
        row.hidden=!match || (index!==0 && index!==group);
        if(!row.hidden)count++;
      });
      filters.forEach((btn,i)=>btn.textContent=labels[i]+' ('+totals[i]+')');
      empty.hidden=count!==0;
    }
    const activate=wireTabs(filters,render);
    search.addEventListener('input',()=>render(active));
    kind.addEventListener('change',()=>render(active));
    empty.querySelector('button').addEventListener('click',()=>{
      search.value='';kind.selectedIndex=0;activate(0);search.focus();
    });
  }
  const names={notification_add:'Thông báo khi có hàng',remove:'Giảm số lượng',add:'Tăng số lượng',share:'Chia sẻ',favorite_border:'Thêm vào yêu thích',favorite:'Bỏ yêu thích',edit:'Chỉnh sửa',delete:'Xóa dòng',visibility:'Xem chi tiết',more_vert:'Thao tác khác',close:'Đóng',format_bold:'In đậm',format_italic:'In nghiêng',format_underlined:'Gạch chân',format_list_bulleted:'Danh sách dấu đầu dòng',format_list_numbered:'Danh sách đánh số',table_chart:'Chèn bảng'};
  document.querySelectorAll('main button:not([aria-label])').forEach(b=>{
    const icon=b.textContent.trim();
    let label=names[icon];
    if(icon==='star')label=([...b.parentElement.querySelectorAll('button')].indexOf(b)+1)+' sao';
    if(!label)return;
    const context=b.closest('tr,article')?.querySelector('h3,.font-title-md,td a')?.textContent.trim();
    b.setAttribute('aria-label',b.title||label+(context?' · '+context:''));
    if(!b.title)b.title=b.getAttribute('aria-label');
  });
  if(!location.pathname.includes('_bibocare_admin/'))return;
  document.body.classList.add('admin-layout');
  document.querySelectorAll('main table').forEach(table=>{
    const box=table.parentElement;
    if(!['auto','scroll'].includes(getComputedStyle(box).overflowX))return;
    box.tabIndex=0;
    box.setAttribute('role','region');
    box.setAttribute('aria-label',table.querySelector('thead')?.innerText.trim().slice(0,70)||'Bảng dữ liệu');
    const hint=document.createElement('p');
    hint.className='scroll-note';
    box.before(hint);
    function update(){
      const right=box.scrollWidth-box.clientWidth-box.scrollLeft;
      hint.hidden=box.scrollWidth<=box.clientWidth+1;
      hint.textContent=right>1?'Cuộn ngang để xem thêm cột →':'← Cuộn về đầu bảng';
    }
    new ResizeObserver(update).observe(box);
    new ResizeObserver(update).observe(table);
    box.addEventListener('scroll',update);
    update();
  });
  if(!/qu_n_l_kho_|qu_n_l_s_n_ph_m_|b_o_c_o_t_n_|t_ng_quan_qu_n_tr/.test(location.pathname))return;
  function classify(txt){
    if(/cận hạn|sắp hết hạn|còn \d+ tháng/i.test(txt))return 'expiry';
    if(/sắp hết|dưới ngưỡng|cảnh báo: còn/i.test(txt))return 'low';
    if(/hết hàng|cháy hàng|hết khả dụng/i.test(txt))return 'out';
    if(/đủ hàng|^an toàn$|^còn \d+|tồn kho an toàn/i.test(txt))return 'ok';
  }
  document.querySelectorAll('main span,main p,main [data-bibo-dd-opt]').forEach(el=>{
    const txt=el.textContent.trim();
    if(txt.length>54 || el.querySelector('a,button') || el.closest('header'))return;
    const state=classify(txt);
    if(!state)return;
    el.dataset.stockTone=state;
    if(el.matches('td .rounded-full,td .rounded')||el.querySelector('span[class*="rounded-full"]'))el.classList.add('stock-label');
  });
  const lot=document.querySelector('#lot-warning');
  if(lot)lot.textContent=window.stockSnapshots[0].reduce((total,row)=>total+row[5],0);
})();
