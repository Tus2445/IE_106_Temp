(function () {
  const cur = location.pathname.split('/').slice(-2, -1)[0] || '';

  // 1. Add graceful demo feedback for plain <form> elements without custom submit handlers
  const unhandledFormPages = [
    'h_i_p_v_s_n_ph_m_desktop_bibocare',
    'li_n_h_bibocare_desktop_bibocare',
    'nh_gi_s_n_ph_m_desktop_bibocare',
  ];
  if (unhandledFormPages.includes(cur)) {
    document.querySelectorAll('form').forEach((form) => {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        form.reset();
        let toast = document.getElementById('bc-form-toast');
        if (!toast) {
          toast = document.createElement('div');
          toast.id = 'bc-form-toast';
          toast.style.cssText =
            "position:fixed;top:24px;right:24px;z-index:99999;background:#006b5d;color:#fff;padding:12px 18px;border-radius:10px;font:600 14px/1.4 'Plus Jakarta Sans',sans-serif;box-shadow:0 10px 28px rgba(0,0,0,.18);transition:opacity .3s;";
          document.body.appendChild(toast);
        }
        toast.textContent =
          '✓ Đã gửi thành công! Cảm ơn bạn đã đóng góp cùng BiboCare.';
        toast.style.opacity = '1';
        clearTimeout(toast._t);
        toast._t = setTimeout(() => {
          toast.style.opacity = '0';
        }, 3200);
      });
    });
  }

  // Keep the switch in the utility row, including simplified checkout/auth headers.
  if (cur.includes('admin')) return;
  const trigger = document.querySelector('[data-category-menu-btn]');
  const panel = document.querySelector('[data-category-menu-panel]');
  const row = document.querySelector(trigger ? 'header > div:first-child > div' : 'header > div');
  if (row?.lastElementChild) {
    const link = document.createElement('a');
    link.href = '../t_ng_quan_qu_n_tr_bibocare_admin/index.html';
    link.className = 'admin-switch';
    link.textContent = 'Quản trị Admin ↗';
    row.lastElementChild.append(link);
  }

  if (!trigger || !panel) return;
  panel.id ||= 'category-menu';
  trigger.setAttribute('aria-controls', panel.id);
  panel.setAttribute('aria-label', 'Danh mục sản phẩm');
  const items = Array.from(panel.querySelectorAll('[role="menuitem"]'));
  const opened = () => trigger.getAttribute('aria-expanded') === 'true';
  trigger.addEventListener('keydown', e => {
    if (!['ArrowDown','ArrowUp','Enter',' '].includes(e.key)) return;
    e.preventDefault();
    if (!opened()) trigger.click();
    items.at(e.key === 'ArrowUp' ? -1 : 0)?.focus();
  });
  panel.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      trigger.focus({preventScroll:true});
      return; // Existing document listener closes the panel.
    }
    const i = items.indexOf(e.target);
    if (i < 0) return;
    const columns = items.filter(item => item.offsetTop === items[0].offsetTop).length;
    const next = { ArrowDown:i+columns, ArrowUp:i-columns, ArrowRight:i+1,
      ArrowLeft:i-1, Home:0, End:items.length-1 }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    items[(next+items.length)%items.length].focus();
  });
  document.addEventListener('focusin', e => {
    if (opened() && e.target !== trigger && !panel.contains(e.target)) trigger.click();
  });
})();
