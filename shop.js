// Shared state for the desktop checkout prototype, scoped to this tab.
(() => {
  const page = document.currentScript.dataset.page;
  const cart = page === 'gi_h';
  const checkout = page === 'thanh_to_n_d';
  const key = 'bibocare.checkout.v1';
  const itemNames = [
    'Sữa Bột Trẻ Em Meiji Hohoemi Số 0 (0-12 Tháng) 800g',
    'Bình sữa Hegen PCTO™ 240ml kèm núm ti Med',
    'Tã dán Moony Natural Newborn 62 miếng'
  ];
  const quickCatalog = [
    {
      id: 'dnee-620',
      name: 'Nước Rửa Bình Sữa D-nee Organic 620ml',
      variant: 'Chai vòi 620ml • Chiết xuất hữu cơ',
      price: 78000,
      oldPrice: 95000,
      img: '../assets/img_21_1b6864eaba.png'
    },
    {
      id: 'moony-wipes-80',
      name: 'Khăn Ướt Moony Không Mùi 80 Miếng Nước Tinh Khiết 99%',
      variant: 'Gói 80 miếng • Không cồn',
      price: 105000,
      oldPrice: 125000,
      img: '../assets/img_07_10e6910d77.png'
    },
    {
      id: 'bioamicus-d3k2',
      name: 'Vitamin D3 K2 BioAmicus Nhập Khẩu Canada (10ml)',
      variant: 'Lọ nhỏ giọt 10ml • Chuẩn Viện Nhi',
      price: 330000,
      oldPrice: 350000,
      img: '../assets/img_22_ca8ffd5573.png'
    }
  ];
  const initial = () => ({ qty:[1,2], selected:[true,true], removed:[false,false,false], extras:[], voucher:true, method:'cod' });
  const read = () => {
    const raw = JSON.parse(sessionStorage.getItem(key) || 'null') || initial();
    if (!Array.isArray(raw.removed) || raw.removed.length < 3) raw.removed = [false, false, false];
    if (!Array.isArray(raw.extras)) raw.extras = [];
    return raw;
  };
  let state = read();
  let undoSnapshot = null;
  let undoLabel = '';
  const save = () => sessionStorage.setItem(key, JSON.stringify(state));
  const names = {cod:'COD', vietqr:'VietQR', vnpay:'VNPAY-QR', momo:'MoMo', card:'Thẻ ngân hàng'};
  const money = n => (n || 0).toLocaleString('vi-VN') + '₫';
  const el = k => document.querySelector('[data-shop="'+k+'"]');
  const show = (k, yes) => { if (el(k)) el(k).style.display = yes ? '' : 'none'; };
  const code = 'BIBOCAREMEBE';
  const vouchers={BIBOCAREMEBE:[1000000,50000],BIBO50K:[499000,50000],BIBO120K:[1200000,120000],MEIJI60K:[900000,60000],MEIJIMOONY120:[999000,120000],MEIJI40K:[900000,40000]};
  const activeCode=()=>Object.hasOwn(vouchers,state.voucherCode)?state.voucherCode:code;
  const expiredCodes = new Set(['EXPIRED2024', 'HET_HAN', 'HETHAN', 'BIBO2024', 'OLD50K']);

  const message = document.createElement('p');
  message.setAttribute('role','status');
  message.setAttribute('aria-live','polite');
  message.className = 'text-sm font-medium mt-1.5 text-primary';
  el('apply')?.parentElement.after(message);

  let cartGuide = null;
  let undoBar = null;
  let emptyCard = null;
  let cartListCard = null;
  let extrasHost = null;

  if (cart) {
    cartListCard = document.querySelector('#master-select-all')?.closest('.bg-surface-container-lowest');
    undoBar = document.createElement('div');
    undoBar.id = 'cart-undo-banner';
    undoBar.setAttribute('role', 'status');
    undoBar.setAttribute('aria-live', 'polite');
    undoBar.className = 'hidden mb-4 p-4 rounded-xl bg-inverse-surface text-inverse-on-surface shadow-md flex flex-wrap items-center justify-between gap-3';
    undoBar.innerHTML = '<div class="flex items-center gap-2 text-body-sm font-medium"><span class="material-symbols-outlined text-[20px] text-secondary-fixed">delete_outline</span><span data-undo-text></span></div><button type="button" data-undo-btn class="px-4 py-1.5 rounded-full bg-secondary-fixed text-on-secondary-fixed font-label-md font-bold hover:opacity-90 transition-opacity">Hoàn tác</button>';
    if (cartListCard) cartListCard.before(undoBar);

    emptyCard = document.createElement('div');
    emptyCard.id = 'cart-empty-state';
    emptyCard.className = 'hidden bg-surface-container-lowest rounded-2xl p-10 shadow-sm text-center flex flex-col items-center gap-4';
    emptyCard.innerHTML = [
      '<div class="w-16 h-16 rounded-full bg-surface-container flex items-center justify-center text-on-surface-variant">',
      '<span class="material-symbols-outlined text-[32px]">shopping_cart_off</span>',
      '</div>',
      '<h2 class="font-headline-sm text-headline-sm text-on-surface font-bold">Giỏ hàng của bạn đang trống</h2>',
      '<p class="font-body-md text-body-md text-on-surface-variant max-w-md">Chưa có sản phẩm nào trong giỏ. Mẹ có thể quay lại chọn sữa, tã bỉm hoặc đồ dùng thiết yếu chính hãng cho bé.</p>',
      '<a href="../trang_ch_desktop_bibocare/index.html" class="mt-2 inline-flex items-center gap-2 px-6 py-3 rounded-full bg-primary text-on-primary font-label-md text-label-md font-bold hover:bg-primary-container shadow-sm transition-colors">',
      '<span class="material-symbols-outlined text-[18px]">storefront</span>',
      '<span>Tiếp tục mua sắm</span>',
      '</a>'
    ].join('');
    if (cartListCard) cartListCard.after(emptyCard);

    extrasHost = document.createElement('div');
    extrasHost.id = 'cart-extras-rows';
    const row1 = el('row1');
    if (row1) {
      const afterRow1 = row1.nextElementSibling?.classList.contains('h-px') ? row1.nextElementSibling : row1;
      afterRow1.after(extrasHost);
    }

    cartGuide = document.createElement('p');
    cartGuide.id = 'cart-selection-guide';
    cartGuide.setAttribute('role', 'status');
    cartGuide.setAttribute('aria-live', 'polite');
    cartGuide.className = 'hidden text-xs font-semibold text-error bg-error-container/50 text-on-error-container px-3 py-2 rounded-lg mt-2';
    cartGuide.textContent = 'Chọn ít nhất 1 sản phẩm để tiếp tục đặt hàng.';
    el('order')?.after(cartGuide);
  }

  function setVoucherMsg(text, isError) {
    message.textContent = text;
    message.className = 'text-sm font-medium mt-1.5 ' + (isError ? 'text-error' : 'text-secondary');
  }

  function calculate() {
    const lines = [520000,495000].map((price,i) => (!state.removed[i] && state.selected[i]) ? price*state.qty[i] : 0);
    const extrasSum = (state.extras || []).reduce((sum, it) => sum + (it.selected ? it.price * it.qty : 0), 0);
    const subtotal = lines[0] + lines[1] + extrasSum;
    const club = Math.min(75000, Math.round(subtotal*0.05));
    const [minimum,amount]=vouchers[activeCode()];
    const discount = state.voucher && subtotal >= minimum ? amount : 0;
    const saved = club + discount + (subtotal >= 299000 ? 35000 : 0);
    return {lines, extrasSum, subtotal, club, discount, saved, total:subtotal-club-discount};
  }

  function paintUndoBanner() {
    if (!undoBar) return;
    if (undoSnapshot) {
      undoBar.classList.remove('hidden');
      undoBar.querySelector('[data-undo-text]').textContent = undoLabel;
    } else {
      undoBar.classList.add('hidden');
    }
  }

  function renderExtras() {
    if (!cart || !extrasHost) return;
    extrasHost.innerHTML = '';
    (state.extras || []).forEach((item, idx) => {
      const row = document.createElement('div');
      row.dataset.extraRow = item.id;
      row.className = 'p-6 transition-colors hover:bg-surface-container-low/30 border-b border-surface-container';
      const escape=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
      const safeName=escape(item.name);
      row.innerHTML = [
        '<div class="flex flex-col sm:flex-row items-start sm:items-center gap-4">',
        '<input data-extra-check="' + idx + '" aria-label="Chọn ' + safeName + '" ' + (item.selected ? 'checked' : '') + ' class="w-5 h-5 rounded text-primary accent-primary cursor-pointer mt-1 sm:mt-0" type="checkbox">',
        '<div class="relative w-24 h-24 rounded-xl bg-surface-container p-1 flex-shrink-0 flex items-center justify-center overflow-hidden">',
        '<a class="block cursor-pointer" href="../chi_ti_t_s_n_ph_m_desktop_bibocare/index.html"><img alt="' + safeName + '" class="w-full h-full object-contain" src="' + escape(item.img) + '"></a>',
        '</div>',
        '<div class="flex-1 min-w-0">',
        '<div class="flex items-center gap-2 mb-1 flex-wrap"><span class="bg-secondary-container text-on-secondary-container px-2 py-0.5 rounded font-label-sm text-label-sm font-semibold flex items-center gap-1"><span class="material-symbols-outlined text-[14px]">bolt</span> Thêm nhanh</span></div>',
        '<a class="block hover:text-primary transition-colors cursor-pointer" href="../chi_ti_t_s_n_ph_m_desktop_bibocare/index.html"><h3 class="font-title-md text-title-md text-on-surface font-bold hover:text-primary line-clamp-2">' + safeName + '</h3></a>',
        '<p class="font-body-sm text-body-sm text-on-surface-variant mt-0.5">Phân loại: <span class="font-semibold text-on-surface">' + escape(item.variant) + '</span></p>',
        '</div>',
        '<div class="w-full sm:w-auto flex items-center justify-between sm:justify-end gap-4 mt-4 sm:mt-0 pt-3 sm:pt-0">',
        '<div class="text-left sm:text-center sm:w-28"><div class="font-price-md text-price-md text-primary">' + money(item.price) + '</div><div class="font-caption text-caption text-outline line-through">' + money(item.oldPrice) + '</div></div>',
        '<div class="inline-flex items-center bg-surface-container rounded-full p-1">',
        '<button type="button" data-extra-minus="' + idx + '" aria-label="Giảm số lượng ' + safeName + '" ' + (item.qty <= 1 ? 'disabled' : '') + ' class="w-7 h-7 rounded-full bg-surface-container-lowest text-on-surface flex items-center justify-center hover:bg-surface-variant transition-colors"><span class="material-symbols-outlined text-[16px]">remove</span></button>',
        '<span class="w-9 text-center font-title-md text-title-md font-bold text-on-surface">' + item.qty + '</span>',
        '<button type="button" data-extra-plus="' + idx + '" aria-label="Tăng số lượng ' + safeName + '" ' + (item.qty >= 99 ? 'disabled' : '') + ' class="w-7 h-7 rounded-full bg-surface-container-lowest text-on-surface flex items-center justify-center hover:bg-surface-variant transition-colors"><span class="material-symbols-outlined text-[16px]">add</span></button>',
        '</div>',
        '<div class="hidden sm:block text-right sm:w-28 font-price-md text-price-md text-on-surface font-bold">' + money(item.price * item.qty) + '</div>',
        '<button type="button" data-extra-del="' + idx + '" aria-label="Xóa ' + safeName + ' khỏi giỏ hàng" class="w-8 h-8 rounded-full text-on-surface-variant hover:text-error hover:bg-error-container/30 flex items-center justify-center transition-colors" title="Xóa sản phẩm"><span class="material-symbols-outlined text-[20px]">delete_outline</span></button>',
        '</div>',
        '</div>'
      ].join('');
      if(!item.variant) row.querySelector('p')?.remove();
      if(!item.oldPrice) row.querySelector('.line-through')?.remove();
      extrasHost.appendChild(row);
    });

    extrasHost.querySelectorAll('[data-extra-check]').forEach(cb => {
      cb.onchange = () => {
        const idx = Number(cb.dataset.extraCheck);
        if (state.extras[idx]) state.extras[idx].selected = cb.checked;
        update();
      };
    });
    extrasHost.querySelectorAll('[data-extra-minus]').forEach(btn => {
      btn.onclick = () => {
        const idx = Number(btn.dataset.extraMinus);
        if (state.extras[idx]) state.extras[idx].qty = Math.max(1, state.extras[idx].qty - 1);
        update();
      };
    });
    extrasHost.querySelectorAll('[data-extra-plus]').forEach(btn => {
      btn.onclick = () => {
        const idx = Number(btn.dataset.extraPlus);
        if (state.extras[idx]) state.extras[idx].qty = Math.min(99, state.extras[idx].qty + 1);
        update();
      };
    });
    extrasHost.querySelectorAll('[data-extra-del]').forEach(btn => {
      btn.onclick = () => {
        const idx = Number(btn.dataset.extraDel);
        const targetItem = state.extras[idx];
        if (!targetItem) return;
        const doRemoveExtra = () => {
          undoSnapshot = JSON.parse(JSON.stringify(state));
          state.extras.splice(idx, 1);
          undoLabel = 'Đã xóa "' + targetItem.name + '" khỏi giỏ hàng.';
          save();
          render();
          focusAfterRemove();
        };
        if (typeof window.biboConfirm === 'function') {
          window.biboConfirm({
            title: 'Xóa "' + targetItem.name + '" khỏi giỏ hàng?',
            message: 'Sản phẩm này sẽ được gỡ khỏi giỏ hàng. Bạn vẫn có thể bấm Hoàn tác ngay sau khi xóa.',
            cancelText: 'Giữ lại',
            confirmText: 'Xác nhận xóa',
            danger: true,
            onConfirm: doRemoveExtra
          });
        } else {
          doRemoveExtra();
        }
      };
    });
  }

  function render() {
    const {lines,subtotal,club,discount,saved,total} = calculate();
    const extras = state.extras || [];
    const availIndices = [0,1].filter(i => !state.removed[i]);
    const availCount = availIndices.length + extras.length;
    const remainingTotal = [0,1,2].filter(i => !state.removed[i]).length + extras.length;
    const isEmpty = cart && remainingTotal === 0;
    const count = lines.filter(Boolean).length + extras.filter(it => it.selected).length;
    const gift = subtotal > 1000000;
    const items = count + Number(gift);
    const method = names[state.method];
    const cash = state.method === 'cod';
    const price = money(total);
    const values = {
      subtotal:money(subtotal), club:money(-club), discount:money(-discount),
      combined:money(-club-discount), total:price, points:'+' + Math.floor(total/100).toLocaleString('vi-VN')+' điểm',
      saved:(checkout?'Tiết kiệm được ':'')+money(saved),
      cta:cart ? 'ĐẶT HÀNG ('+price+')' : 'XÁC NHẬN ĐẶT HÀNG — '+price,
      count:cart ? 'Tạm tính ('+count+' sản phẩm đã chọn)' : checkout ? 'Đơn hàng của bạn ('+count+' sản phẩm)' :
        page==='tra_c' ? items+' mặt hàng'+(gift?' (gồm quà tặng)':'') : 'Kiện hàng đã đặt ('+items+' món)',
      milkOld:money(600000*state.qty[0]), old:money(530000*state.qty[1]), timeline:cash?'thanh toán khi nhận hàng':method,
      lot:lines[0] ? 'Sữa Meiji Hohoemi có hạn dùng đến 08/2028.' : 'Bình sữa Hegen còn nguyên niêm phong.',
      label:page==='tra_c' ? 'Tổng tiền hàng ('+items+' món):' : cash ? 'Giá trị đơn hủy:' : 'Số tiền hoàn lại:',
      refund:cash ? 'Bạn chưa thanh toán nên không có khoản tiền cần hoàn lại.' : 'Số tiền '+price+' sẽ được hoàn qua '+method+'.',
      method:(cash?'Thanh toán khi nhận hàng (COD)':'Đã thanh toán qua '+method)+(page==='x_c_nh'?' — '+price:''),
      confirmBadge:cash?'Đã tiếp nhận đơn hàng':'Thanh toán thành công qua '+method,
      confirmTitle:cash?'Đã tiếp nhận đơn hàng!':'Thanh toán & đặt hàng thành công!',
      notice: !count ? 'Chọn sản phẩm để nhận ưu đãi vận chuyển.' : 'Đã miễn phí vận chuyển.'+
        (gift?' Tặng kèm khăn ướt Bambo Nature 72 tờ.':''),
      percent:count?'Đạt 100% tiến độ':'0% tiến độ',
      quick:discount&&activeCode()===code?'BIBOCAREMEBE (Đã áp dụng)':'BIBOCAREMEBE (từ 1 triệu)'
    };
    lines.forEach((amount,i) => {
      const qty = state.qty[i];
      values['q'+i] = (cart?'':page==='x_c_nh'||page==='y_u_c_u_h_y'?'SL: ':'Số lượng: ')+qty;
      values['p'+i] = money(cart ? [520000,495000][i]*qty : amount);
      show('item'+i,amount);
      if (cart) {
        if (el('c'+i)) el('c'+i).checked = !state.removed[i] && state.selected[i];
        if (el('minus'+i)) el('minus'+i).disabled = qty<=1;
        if (el('plus'+i)) el('plus'+i).disabled = qty>=99;
      }
    });
    if (page==='orders') {
      values.q0='x'+state.qty[0];
      values.q1='x'+state.qty[1];
      values.method=cash?'Thanh toán khi nhận hàng':'Đã thanh toán qua '+method;
    }
    if (page==='thanh_to_n_ch') {
      delete values.method;
      values.provider=method;
      if (state.method!=='vietqr') el('bank').textContent='Mở '+method+' để xác nhận số tiền '+price+' cho đơn mẫu #8924.';
      el('method').lastElementChild.textContent = method;
    }
    document.querySelectorAll('[data-shop]').forEach(node => {
      const k = node.dataset.shop;
      if (Object.hasOwn(values,k)) node.textContent = values[k];
    });
    if(!cart && el('item1')){
      let list=document.querySelector('#extra-summary');
      if(!list){
        list=document.createElement('div');
        list.id='extra-summary';
        el('item1').after(list);
      }
      list.replaceChildren();
      for(const item of extras.filter(x=>x.selected)){
        const entry=document.createElement('div');
        entry.style.cssText='display:flex;gap:12px;justify-content:space-between;font-size:13px;padding:10px 0';
        const amount=document.createElement('strong');
        amount.style.whiteSpace='nowrap';
        amount.textContent=money(item.qty*item.price);
        entry.append(item.name+' × '+item.qty,amount);
        list.append(entry);
      }
    }
    show('gift',gift);
    show('coupon',discount);
    document.querySelectorAll('[data-voucher-name]').forEach(n=>n.textContent=activeCode());
    document.querySelectorAll('[data-voucher-info]').forEach(n=>n.textContent='Giảm '+money(discount)+' cho đơn từ '+money(vouchers[activeCode()][0]));
    document.querySelectorAll('[data-voucher-summary]').forEach(n=>n.textContent=activeCode()+' (-'+money(discount)+')');
    show('cod',cash);
    if (cart) {
      [0,1,2].forEach(i => {
        const row = el('row'+i);
        if (row) {
          row.style.display = state.removed[i] ? 'none' : '';
          const sep = row.nextElementSibling;
          if (sep && sep.classList.contains('h-px')) sep.style.display = state.removed[i] ? 'none' : '';
        }
      });
      renderExtras();
      if (cartListCard) cartListCard.style.display = isEmpty ? 'none' : '';
      if (emptyCard) emptyCard.classList.toggle('hidden', !isEmpty);
      const summaryCol = el('summaryCard')?.parentElement;
      if (summaryCol) summaryCol.style.display = isEmpty ? 'none' : '';
      show('summaryCard', !isEmpty);
      show('voucherModule', !isEmpty);

      const master = document.querySelector('#master-select-all');
      if (master) {
        master.disabled = availCount === 0;
        master.checked = availCount > 0 && count === availCount;
        master.indeterminate = count > 0 && count < availCount;
      }
      if (el('all')) el('all').textContent = 'Chọn tất cả ('+availCount+' sản phẩm khả dụng)';
      if (el('availBadge')) el('availBadge').textContent = availCount + ' món khả dụng';
      const titleBadge = document.querySelector('main h1')?.nextElementSibling;
      if (titleBadge && /sản phẩm/i.test(titleBadge.textContent)) titleBadge.textContent = remainingTotal + ' sản phẩm';
      const headerBadge = document.querySelector('header a[href*="gi_h_ng"] span.rounded-full');
      if (headerBadge) headerBadge.textContent = String(remainingTotal);
      if (el('bar')) el('bar').style.width = count?'100%':'0%';
      if (el('shipping')) el('shipping').textContent = count?'Miễn phí':'—';
      const orderBtn = el('order');
      if (orderBtn) {
        orderBtn.style.opacity = count?'1':'0.45';
        orderBtn.style.cursor = count?'pointer':'not-allowed';
        orderBtn.setAttribute('aria-disabled',String(!count));
        orderBtn.href = count?'../thanh_to_n_desktop_bibocare/index.html':'#';
      }
      if (cartGuide) cartGuide.classList.toggle('hidden', isEmpty || count > 0);
      if (el('quick')) el('quick').disabled = !!discount && activeCode()===code;
      show('free',count);
      paintUndoBanner();
    }
  }

  function bind(node,action) {
    if (!node) return;
    window.addEventListener('click',event=>{
      if (!node.contains(event.target)) return;
      event.stopImmediatePropagation();
      event.preventDefault();
      action(event);
    },true);
  }
  function update() {
    save();
    render();
    if (state.voucher && !calculate().discount && calculate().subtotal > 0) {
      setVoucherMsg('Mã '+activeCode()+' cần đơn tối thiểu '+money(vouchers[activeCode()][0]), true);
    } else if (!state.voucher) {
      message.textContent = '';
    }
  }

  function focusAfterRemove() {
    const nextRow = [0,1,2].find(i => !state.removed[i]);
    if (nextRow !== undefined) {
      const target = el('c'+nextRow) || el('del'+nextRow);
      if (target && !target.disabled) { target.focus(); return; }
      const delBtn = el('del'+nextRow);
      if (delBtn) { delBtn.focus(); return; }
    }
    const extraCb = extrasHost?.querySelector('input[type="checkbox"]');
    if (extraCb) { extraCb.focus(); return; }
    const h1 = document.querySelector('main h1');
    if (h1) {
      h1.setAttribute('tabindex', '-1');
      h1.focus();
    }
  }

  function confirmRemove(indices, extraIndices, title, msg) {
    const doRemove = () => {
      undoSnapshot = JSON.parse(JSON.stringify(state));
      indices.forEach(i => {
        state.removed[i] = true;
        if (i < 2) state.selected[i] = false;
      });
      if (extraIndices.length) {
        const dropSet = new Set(extraIndices);
        state.extras = (state.extras || []).filter((_, idx) => !dropSet.has(idx));
      }
      const totalDropped = indices.length + extraIndices.length;
      undoLabel = totalDropped === 1 && indices.length === 1
        ? 'Đã xóa "' + itemNames[indices[0]] + '" khỏi giỏ hàng.'
        : 'Đã xóa ' + totalDropped + ' sản phẩm khỏi giỏ hàng.';
      save();
      render();
      focusAfterRemove();
    };
    if (typeof window.biboConfirm === 'function') {
      window.biboConfirm({
        title,
        message: msg,
        cancelText: 'Giữ lại',
        confirmText: 'Xác nhận xóa',
        danger: true,
        onConfirm: doRemove
      });
    } else {
      doRemove();
    }
  }

  if (cart) {
    [0,1].forEach(i=>{
      for (const [name,step] of [['minus',-1],['plus',1]]) {
        bind(el(name+i),()=>{ state.qty[i]=Math.min(99,Math.max(1,state.qty[i]+step)); update(); });
      }
      el('c'+i).onchange = e=>{ state.selected[i]=e.target.checked; update(); };
    });
    [0,1,2].forEach(i => {
      bind(el('del'+i), () => {
        confirmRemove(
          [i], [],
          'Xóa "' + itemNames[i] + '" khỏi giỏ hàng?',
          'Sản phẩm này sẽ được gỡ khỏi giỏ hàng. Bạn vẫn có thể bấm Hoàn tác ngay sau khi xóa.'
        );
      });
    });
    quickCatalog.forEach((prod, idx) => {
      const btn = el('quickAdd' + idx);
      bind(btn, () => {
        state.extras = state.extras || [];
        const existing = state.extras.find(x => x.id === prod.id);
        if (existing) {
          existing.qty = Math.min(99, existing.qty + 1);
          existing.selected = true;
        } else {
          state.extras.push({ ...prod, qty: 1, selected: true });
        }
        undoSnapshot = null;
        save();
        render();
        window.dispatchEvent(new CustomEvent('bibo:added',{detail:prod.name}));
      });
    });
    bind(el('delSelected'), () => {
      const chosen = [0,1].filter(i => !state.removed[i] && state.selected[i]);
      const chosenExtras = (state.extras || []).map((it, idx) => it.selected ? idx : -1).filter(idx => idx >= 0);
      const totalChosen = chosen.length + chosenExtras.length;
      if (!totalChosen) {
        if (cartGuide) {
          cartGuide.textContent = 'Chưa có sản phẩm nào được chọn để xóa.';
          cartGuide.classList.remove('hidden');
        }
        return;
      }
      confirmRemove(
        chosen, chosenExtras,
        'Xóa ' + totalChosen + ' sản phẩm đã chọn khỏi giỏ hàng?',
        'Các sản phẩm đang được tích chọn sẽ bị gỡ khỏi giỏ hàng và tổng tiền sẽ được tính lại. Bạn có thể Hoàn tác ngay sau đó.'
      );
    });
    undoBar?.querySelector('[data-undo-btn]')?.addEventListener('click', () => {
      if (!undoSnapshot) return;
      state = undoSnapshot;
      undoSnapshot = null;
      undoLabel = '';
      save();
      render();
      setVoucherMsg('Đã khôi phục sản phẩm vào giỏ hàng.', false);
    });
    document.querySelector('#master-select-all').onchange = e=>{
      [0,1].forEach(i => { if (!state.removed[i]) state.selected[i] = e.target.checked; });
      (state.extras || []).forEach(it => { it.selected = e.target.checked; });
      update();
    };
    const handleOrderAttempt = () => {
      if (calculate().total) {
        location.href = el('order').href;
      } else {
        if (cartGuide) {
          cartGuide.textContent = 'Chọn ít nhất 1 sản phẩm để tiếp tục đặt hàng.';
          cartGuide.classList.remove('hidden');
        }
        document.querySelector('#master-select-all')?.focus();
      }
    };
    bind(el('order'), handleOrderAttempt);
    el('order')?.addEventListener('keydown', e => {
      if (['Enter', ' '].includes(e.key) && !calculate().total) {
        e.preventDefault();
        e.stopImmediatePropagation();
        handleOrderAttempt();
      }
    }, true);
  }

  if (cart || checkout) {
    function apply() {
      const input = el('code').value.trim().toUpperCase();
      if (!input) {
        setVoucherMsg('Vui lòng nhập mã voucher trước khi áp dụng.', true);
        el('code').focus();
        return;
      }
      if (expiredCodes.has(input) || input.includes('HETHAN') || input.includes('EXPIRED')) {
        setVoucherMsg('Mã voucher "' + input + '" đã hết hạn sử dụng. Vui lòng chọn mã khác.', true);
        return;
      }
      if (input === 'GOLDVIPSHIP') return setVoucherMsg('Đơn hàng được miễn phí giao hàng trong bản demo.',false);
      if (['FREESHIP299K','FREESHIP2H'].includes(input)) {
        if (calculate().subtotal >= 299000) {
          setVoucherMsg('Đơn hàng đã đạt mức miễn phí vận chuyển tự động.', false);
        } else {
          setVoucherMsg('Mã '+input+' yêu cầu đơn hàng tối thiểu 299.000₫.', true);
        }
        return;
      }
      if (!Object.hasOwn(vouchers,input)) {
        setVoucherMsg('Mã "' + input + '" không hợp lệ hoặc không tồn tại. Gợi ý: BIBOCAREMEBE.', true);
        return;
      }
      const [minimum,amount]=vouchers[input];
      if (calculate().subtotal < minimum) return setVoucherMsg('Đơn hàng cần đạt tối thiểu '+money(minimum)+'.',true);
      if(input==='MEIJI40K' && state.method!=='vnpay')return setVoucherMsg('Chọn VNPay khi thanh toán để dùng mã này.',true);
      if(input.startsWith('MEIJI') && !calculate().lines[0] && !state.extras.some(x=>x.selected&&/meiji/i.test(x.name)))return setVoucherMsg('Chọn sản phẩm Meiji để dùng mã này.',true);
      state.voucherCode=input;
      state.voucher=true;
      update();
      setVoucherMsg('Đã áp dụng mã '+input+' (giảm '+money(amount)+').',false);
    }
    bind(el('apply'),apply);
    bind(el('quick'),()=>{ el('code').value=code; apply(); });
    el('code').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();apply();}};
    bind(el('remove'),()=>{
      state.voucher=false;
      el('code').value='';
      update();
      setVoucherMsg('Đã gỡ mã giảm giá.', false);
    });
  }

  const go = (method,target)=>{
    state.method=method;
    save();
    location.href='../'+target+'_desktop_bibocare/index.html';
  };
  const success='x_c_nh_n_n_h_ng';
  const qr='thanh_to_n_ch_x_c_nh_n';
  bind(el('qr'),()=>go('vietqr',qr));
  bind(el('momo'),()=>go('momo',qr));
  bind(el('cash'),()=>go('cod',success));
  bind(el('paid'),()=>go(state.method,success));

  if(checkout) {
    const remove = el('remove');
    if (remove) {
      remove.setAttribute('role','button');
      remove.setAttribute('aria-label','Gỡ mã');
      remove.tabIndex=0;
      remove.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();remove.click();}};
    }
    document.querySelectorAll('[name=payment_method]').forEach(radio=>{
      radio.onchange=()=>{state.method=radio.value;save();render();};
    });
    const termsBox = el('terms');
    let termsErr = null;
    if (termsBox) {
      termsErr = document.createElement('p');
      termsErr.id = 'checkout-terms-error';
      termsErr.setAttribute('role', 'alert');
      termsErr.className = 'hidden text-xs font-semibold text-error mt-1.5';
      termsErr.textContent = 'Vui lòng đồng ý với điều khoản giao dịch trước khi đặt hàng.';
      termsBox.closest('label, div')?.after(termsErr);
    }
    function syncTermsCtas() {
      const ok = !termsBox || termsBox.checked;
      document.querySelectorAll('[data-cta-for]').forEach(link => {
        link.setAttribute('aria-disabled', String(!ok));
        link.style.opacity = ok ? '1' : '0.5';
        link.style.cursor = ok ? 'pointer' : 'not-allowed';
      });
      if (ok && termsErr) termsErr.classList.add('hidden');
    }
    termsBox?.addEventListener('change', syncTermsCtas);
    syncTermsCtas();

    document.querySelectorAll('[data-cta-for]').forEach(link => {
      const trySubmit = () => {
        if (termsBox && !termsBox.checked) {
          if (termsErr) termsErr.classList.remove('hidden');
          termsBox.scrollIntoView({ block: 'center' });
          termsBox.focus();
          setVoucherMsg('Vui lòng đồng ý với điều khoản trước khi đặt hàng.', true);
          return;
        }
        save();
        location.href = link.href;
      };
      bind(link, trySubmit);
      link.addEventListener('keydown', e => {
        if (['Enter', ' '].includes(e.key) && termsBox && !termsBox.checked) {
          e.preventDefault();
          e.stopImmediatePropagation();
          trySubmit();
        }
      }, true);
    });
  }

  function restore() {
    state=read();
    const hasAnySelected = state.selected.some((sel,i)=>sel && !state.removed[i]) || (state.extras || []).some(it => it.selected);
    if(!cart && !hasAnySelected) {
      if(checkout) return location.replace('../gi_h_ng_desktop_bibocare/index.html');
      state=initial();
    }
    if(page==='thanh_to_n_ch' && !['momo','vnpay','vietqr'].includes(state.method)) state.method='vietqr';
    if(checkout) {
      const radio=document.querySelector('[name=payment_method][value="'+state.method+'"]') || document.querySelector('[value=cod]');
      if (radio) {
        radio.checked=true;
        radio.dispatchEvent(new Event('change',{bubbles:true}));
      }
    }
    if(el('code')) el('code').value=state.voucher?activeCode():'';
    const fromWallet=new URLSearchParams(location.search).get('voucher');
    if(cart && fromWallet && el('code')){
      el('code').value=fromWallet;
      history.replaceState(null,'',location.pathname);
      el('code').focus();
      el('code').scrollIntoView({block:'center'});
    }
    message.textContent='';
    render();
  }
  restore();
  window.addEventListener('pageshow',event=>{if(event.persisted)restore()});
})();
