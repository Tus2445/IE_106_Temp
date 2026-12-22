// Desktop demo: keep feedback, voucher wallet and checkout in the same tab.
(() => {
  const main = document.querySelector('main');
  if (!main) return;
  const cartKey='bibocare.checkout.v1', walletKey='bibocare.saved-codes';
  const wallet=document.querySelector('#wallet-tabs');
  const offers={
    MEIJI40K:['Giảm 40.000₫','Đơn Meiji từ 900.000₫ khi dùng VNPay'],
    BIBO50K:['Giảm 50.000₫','Đơn từ 499.000₫'],
    BIBO120K:['Giảm 120.000₫','Đơn từ 1.200.000₫'],
    FREESHIP2H:['Freeship 35.000₫','Giao hỏa tốc 2H từ 299.000₫'],
    MEIJI60K:['Giảm 60.000₫','Gian hàng Meiji · Đơn từ 900.000₫']
  };
  const saved=()=>JSON.parse(sessionStorage.getItem(walletKey)||'[]');
  const read=()=>JSON.parse(sessionStorage.getItem(cartKey)||'null') ||
    {qty:[1,2],selected:[true,true],removed:[false,false,false],extras:[],voucher:true,method:'cod'};
  const badge=document.querySelector('header a[href*="gi_h_ng"] span.rounded-full');
  function syncBadge(){
    const state=read();
    if(badge) badge.textContent=state.removed.filter(x=>!x).length+state.extras.length;
  }
  let timer;
  const notice=document.createElement('div');
  notice.id='store-feedback';
  notice.setAttribute('role','status');
  notice.setAttribute('aria-live','polite');
  document.body.append(notice);
  function notify(message,cart=false){
    clearTimeout(timer);
    notice.replaceChildren(message);
    if(cart){
      const link=document.createElement('a');
      link.href='../gi_h_ng_desktop_bibocare/index.html';
      link.textContent='Xem giỏ hàng';
      notice.append(link);
    }
    timer=setTimeout(()=>notice.replaceChildren(),4200);
  }
  window.addEventListener('bibo:added',e=>notify('Đã thêm vào giỏ hàng · '+e.detail));
  const input=main.querySelector('input[placeholder*="voucher để lưu"]');
  function paintWallet(){
    const codes=saved();
    main.querySelectorAll('[data-save-code]').forEach(b=>{
      const done=codes.includes(b.dataset.saveCode);
      b.disabled=done;
      b.textContent=done?'✓ Đã lưu':'Lưu mã';
    });
    if(!wallet)return;
    const grid=wallet.nextElementSibling;
    grid.querySelectorAll('.saved-offer').forEach(el=>el.remove());
    for(const code of codes){
      if(!Object.hasOwn(offers,code))continue;
      const card=document.createElement('article');
      card.className='saved-offer';
      const [amount,terms]=offers[code];
      const title=document.createElement('strong');
      title.textContent=code;
      card.append(title,amount+' · '+terms);
      const copy=document.createElement('button');
      copy.textContent='Dùng ngay';
      copy.type='button';
      copy.dataset.useCode=code;
      card.append(copy);
      grid.prepend(card);
    }
    wallet.querySelector('button').textContent='Có thể dùng ('+grid.querySelectorAll('article').length+')';
  }
  function saveCode(code){
    if(!code)return notify('Nhập mã voucher để lưu.');
    if(['MEIJIMOONY120','GOLDVIPSHIP',...saved()].includes(code))return notify('Mã này đã có trong kho voucher.');
    if(!Object.hasOwn(offers,code))return notify('Mã không hợp lệ hoặc không còn khả dụng.');
    sessionStorage.setItem(walletKey,JSON.stringify([...saved(),code]));
    paintWallet();
    if(wallet){input.value='';wallet.querySelector('button').click()}
    notify('Đã lưu '+code+' vào kho voucher.');
  }
  input?.addEventListener('keydown',e=>{
    if(e.key==='Enter'){e.preventDefault();saveCode(input.value.trim().toUpperCase())}
  });

  const text=e=>e?.textContent.replace(/\s+/g,' ').trim()||'';
  const price=e=>Number(text(e).replace(/\D/g,''));
  function product(b){
    const detail=b.id==='btn-add-cart';
    const combo=b.textContent.includes('Tùy Chỉnh');
    let card=b.parentElement;
    while(card!==main && !(card.querySelector('img') && /\d\s*₫/.test(card.textContent)))card=card.parentElement;
    if(detail||combo)card=main;
    const heading=card.querySelector('h1,h2,h3,h4') || card.querySelector('a.font-title-md,span.font-title-md,.line-clamp-2');
    const img=card.querySelector('img');
    const prices=[...card.querySelectorAll('span,div,p,strong,b')].filter(n=>!n.children.length && /^[\d.,]+\s*₫$/.test(text(n)));
    const amount=detail?document.querySelector('#display-price'):combo?b.closest('aside').querySelector('.font-headline-lg.text-primary'):prices.find(n=>!n.closest('.line-through,del,s'));
    const name=combo?'Combo tùy chỉnh':(text(heading)||img?.alt||'').replace(/^Hỏi Đáp:\s*/i,'');
    const unit=price(amount);
    const old=price(prices.find(n=>n.closest('.line-through,del,s')));
    const qty=detail?Number(text(document.querySelector('#quantity-input')))||1:1;
    return {name,price:unit,qty,oldPrice:old>unit?old:0,img:img?.getAttribute('src'),variant:combo?'Combo tùy chỉnh':'',selected:true,id:name+'@'+unit};
  }
  function add(b){
    const item=product(b);
    if(!item.name||!item.price||!item.img)return notify('Chưa thể thêm. Vui lòng mở chi tiết sản phẩm.');
    const state=read();
    const existing=state.extras.find(e=>e.id===item.id);
    if(b.id==='btn-add-cart' && item.price===520000){
      if(!state.removed[0] && state.qty[0]>=99)return notify('Đã đạt tối đa 99 sản phẩm.');
      state.qty[0]=Math.min(99,(state.removed[0]?0:state.qty[0])+item.qty);
      state.removed[0]=false;
      state.selected[0]=true;
    }else if(existing){
      if(existing.qty>=99)return notify('Đã đạt tối đa 99 sản phẩm.');
      existing.qty=Math.min(99,existing.qty+item.qty);
      existing.selected=true;
    }else state.extras.push(item);
    sessionStorage.setItem(cartKey,JSON.stringify(state));
    syncBadge();
    notify('Đã thêm vào giỏ hàng · '+item.name,true);
  }
  function prepare(){
    for(const b of main.querySelectorAll('button, a[title="Xem giỏ hàng"]')){
      const label=text(b).replace(/^(add_shopping_cart|shopping_bag)\s*/,'');
      if(b.matches('[data-shop^="quickAdd"]'))continue;
      if(/^(Mua ngay giá sốc|Mua ngay|Chọn mua( ngay| Combo)?|Thêm (Combo( Tùy Chỉnh)? )?vào giỏ( hàng)?)$/i.test(label)||text(b)==='add_shopping_cart'){
        b.dataset.addProduct='1';
        if(!label){b.title='Thêm vào giỏ';b.setAttribute('aria-label','Thêm vào giỏ')}
      }
    }
  }
  prepare();
  if(wallet){
    for(const button of wallet.nextElementSibling.querySelectorAll('article button')){
      if(text(button)==='Dùng ngay'){
        button.dataset.useCode=text(button.closest('article').querySelector('.promo-active'));

      }
    }
  }
  window.addEventListener('click',async e=>{
    const b=e.target.closest('main button,main a[data-add-product]');
    if(!b||b.disabled||b.getAttribute('aria-disabled')==='true')return;
    if(b.dataset.useCode){
      e.preventDefault();e.stopImmediatePropagation();
      location.href='../gi_h_ng_desktop_bibocare/index.html?voucher='+encodeURIComponent(b.dataset.useCode);
      return;
    }
    if(!b.dataset.addProduct&&!b.dataset.saveCode&&!b.dataset.copyCode&&!(input&&text(b)==='Lưu mã'))return;
    e.preventDefault();e.stopImmediatePropagation();
    if(b.dataset.copyCode){
      try{await navigator.clipboard.writeText(b.dataset.copyCode);notify('Đã sao chép '+b.dataset.copyCode)}
      catch{notify('Mã ưu đãi · '+b.dataset.copyCode)}
    }else if(b.dataset.addProduct)add(b);
    else saveCode(b.dataset.saveCode||input.value.trim().toUpperCase());
  },true);
  function refresh(){syncBadge();paintWallet()}
  refresh();
  window.addEventListener('pageshow',refresh);
  window.addEventListener('pagehide',()=>notice.replaceChildren());
})();
