(() => {
  const table = document.querySelector('main .product-admin');
  const count = document.querySelector('#sample-count');
  if (count && table) {
    const tbody = table.querySelector('tbody');
    const bulk=document.querySelector('#bulk-tools');
    const selectAll=table.querySelector('thead input[type=checkbox]');
    const checkedRows=()=>[...tbody.rows].filter(r=>r.style.display!=='none' && r.querySelector('input[type=checkbox]:checked'));
    table.addEventListener('change',updateCount);
    bulk.querySelector('[title="Bỏ chọn"]').onclick=()=>{
      tbody.querySelectorAll('input[type=checkbox]').forEach(c=>c.checked=false);
      updateCount();
    };
    window.addEventListener('click',e=>{
      const btn=e.target.closest('#bulk-tools button');
      if(!btn || !btn.textContent.includes('Xóa sản phẩm'))return;
      e.preventDefault();
      e.stopImmediatePropagation();
      const rows=checkedRows();
      window.biboConfirm({title:'Xóa '+rows.length+' sản phẩm?',message:'Chỉ xóa những dòng đã chọn trong kết quả hiện tại.',confirmText:'Xác nhận xóa',cancelText:'Giữ lại',danger:true,onConfirm:()=>rows.forEach(r=>r.remove())});
    },true);
    function updateCount(){
      const n = [...tbody.rows].filter(row=>row.style.display !== 'none' && !row.hidden).length;
      const selected=checkedRows().length;
      bulk.style.display=selected?'':'none';
      bulk.querySelector('strong').textContent=bulk.firstElementChild.firstElementChild.textContent=selected;
      selectAll.checked=n>0 && selected===n;
      selectAll.indeterminate=selected>0 && selected<n;
      count.textContent = n ? 'Đang hiển thị '+n+' sản phẩm mẫu' : 'Không có sản phẩm phù hợp';
    }
    for(const row of tbody.rows){
      const cell = row.cells[row.cells.length-1];
      const name = row.cells[1].querySelector('.font-title-md')?.textContent.trim() || row.cells[1].innerText.split('Mã SP')[0].trim();
      const extra = [...cell.querySelectorAll('button')].map(b=>b.textContent.trim().split(/\s+/)[0]);
      const edit = '../th_m_qu_n_tr_chi_ti_t_s_n_ph_m_bibocare_admin/index.html';
      cell.innerHTML = '<div class="sku-tools"><a title="Chỉnh sửa" href="'+edit+'"><span class="material-symbols-outlined">edit</span></a><button type="button" data-bibo-handled="1" title="Thao tác khác"><span class="material-symbols-outlined">more_vert</span></button></div>';
      const [pencil,trigger] = cell.firstChild.children;
      pencil.setAttribute('aria-label','Chỉnh sửa '+name);
      trigger.setAttribute('aria-label','Thao tác khác · '+name);
      const panel = document.createElement('div');
      panel.popover = 'auto';
      panel.className = 'sku-pop';
      panel.id = 'sku-pop-'+row.rowIndex;
      cell.append(panel);
      trigger.setAttribute('popovertarget',panel.id);
      function position(){
        const box = trigger.getBoundingClientRect();
        panel.style.left = Math.max(8,box.right-panel.offsetWidth)+'px';
        panel.style.top = (box.bottom+panel.offsetHeight+8<innerHeight ? box.bottom+5 : Math.max(5,box.top-panel.offsetHeight-5))+'px';
      }
      panel.addEventListener('toggle',()=>{
        if(panel.matches(':popover-open')){
          position();
          panel.firstChild.focus({preventScroll:true});
          window.addEventListener('scroll',position,true);
          window.addEventListener('resize',position);
        }else{
          window.removeEventListener('scroll',position,true);
          window.removeEventListener('resize',position);
        }
      });
      function option(label,href,action){
        const link = document.createElement(href?'a':'button');
        link.textContent=label;
        if(href)link.href=href;
        else link.type='button';
        link.dataset.biboHandled='1';
        link.addEventListener('click',()=>{
          panel.hidePopover();
          trigger.focus({preventScroll:true});
          if(action)action();
        });
        panel.append(link);
      }
      option('Xem chi tiết','../chi_ti_t_s_n_ph_m_desktop_bibocare/index.html');
      if(extra.includes('add_shopping_cart'))option('Nhập hàng','../t_o_phi_u_nh_p_h_ng_bibocare_admin/index.html');
      if(extra.includes('notification_add'))option('Báo khi có hàng',null,()=>window.biboToast('Đã bật thông báo có hàng','success'));
      if(extra.includes('rate_review'))option('Thẩm định',edit);
      option('Nhân bản',edit+'?copy=1');
      option('Xóa sản phẩm');

    }
    window.addEventListener('click',e=>{
      const remove=e.target.closest('.sku-pop button:last-child');
      if(remove){
        e.preventDefault();
        e.stopImmediatePropagation();
        const row=remove.closest('tr');
        const name=row.querySelector('.sku-tools a').getAttribute('aria-label').replace('Chỉnh sửa ','');
        remove.closest('.sku-pop').hidePopover();
        row.querySelector('.sku-tools button').focus({preventScroll:true});
        window.biboConfirm({title:'Xóa sản phẩm?',message:name,cancelText:'Giữ lại',confirmText:'Xác nhận xóa',danger:true,
          onConfirm:()=>{
            const next=row.nextElementSibling||row.previousElementSibling;
            row.remove();
            next?.querySelector('.sku-tools button').focus();
            window.biboToast('Đã xóa sản phẩm','success');
          }
        });
      }
    },true);
    new MutationObserver(updateCount).observe(tbody,{attributes:true,attributeFilter:['style','hidden'],subtree:true,childList:true});
    updateCount();
  }

  document.querySelectorAll('main .password-field').forEach(field=>{
    const input = field.querySelector('input');
    const button = field.querySelector('button');
    const label = input.getAttribute('aria-label');
    function paint(){
      const masked = input.type==='password';
      button.setAttribute('aria-label',(masked?'Hiện ':'Ẩn ')+label);
      button.firstChild.textContent=masked?'visibility':'visibility_off';
    }
    button.onclick=()=>{
      input.type=input.type==='password'?'text':'password';
      paint();
    };
    paint();
  });

  const save = document.querySelector('#bibo-save-settings-btn');
  if(save){
    const status = document.createElement('span');
    status.setAttribute('role','status');
    status.className='settings-status';
    save.before(status);
    const fields=[...document.querySelectorAll('.bibo-settings-panel :is(input,select,textarea)')];
    const snapshot=()=>JSON.stringify(fields.map(f=>['checkbox','radio'].includes(f.type)?f.checked:f.value));
    let baseline=snapshot();
    const dirty=()=>snapshot()!==baseline;
    function refresh(){
      save.disabled=!dirty();
      status.textContent=dirty()?'Có thay đổi chưa lưu':'';
    }
    for(const f of fields){
      f.addEventListener('input',refresh);
      f.addEventListener('change',refresh);
    }
    refresh();
    save.addEventListener('click',()=>{
      baseline=snapshot();
      refresh();
      status.textContent='Đã lưu';
    });
    window.addEventListener('click',e=>{
      const link=e.target.closest('a[href]');
      if(!link || !dirty() || link.target==='_blank' || link.getAttribute('href').startsWith('#') || e.ctrlKey || e.metaKey)return;
      e.preventDefault();
      e.stopImmediatePropagation();
      window.biboConfirm({title:'Rời trang khi chưa lưu?',message:'Các thay đổi trong cài đặt hệ thống sẽ bị mất.',confirmText:'Bỏ thay đổi',cancelText:'Tiếp tục chỉnh',danger:true,
        onConfirm:()=>{fields.forEach((f,i)=>{const value=JSON.parse(baseline)[i];if(typeof value==='boolean')f.checked=value;else f.value=value});refresh();location.href=link.href}
      });
    },true);
    window.addEventListener('beforeunload',e=>{if(dirty()){e.preventDefault();e.returnValue=true}});
  }
})();