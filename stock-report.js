(function stockReport(){
  const $=s=>document.querySelector(s);
  const [hub,period,category,status]=document.querySelectorAll('main select');
  [hub,period,category,status].forEach((el,i)=>el.setAttribute('aria-label',['Kho','Kỳ báo cáo','Danh mục','Trạng thái tồn'][i]));
  const query=$('main input[placeholder*="Tìm"]');
  const rows=[...document.querySelectorAll('main tbody tr')];
  const chart=$('#flow-chart');
  const format=n=>n.toLocaleString('vi-VN');
  const kpi=document.querySelectorAll('main .font-headline-lg.tabular-nums');
  const legends=chart.parentElement.previousElementSibling.querySelectorAll('span.text-on-surface');
  // Demo snapshots at the close of April and on 18 May, split by hub.
  const snapshots=window.stockSnapshots;
  function filter(){
    let count=0;
    rows.forEach((row,i)=>{
      const matches=(!hub.selectedIndex || row.cells[1].textContent.trim()===hub.value)
        && (!category.selectedIndex || category.selectedIndex===i+1)
        && (!status.selectedIndex || status.selectedIndex===[1,2,3,1,2][i])
        && row.textContent.toLowerCase().includes(query.value.toLowerCase().trim());
      row.style.display=matches?'':'none';
      if(matches) count++;
    });
    $('#stock-count').textContent=count?count+' mặt hàng minh họa':'Không có mặt hàng phù hợp';
  }
  function render(){
    const month=period.selectedIndex;
    const snapshot=snapshots[month===1?1:0];
    const data=snapshot[hub.selectedIndex-1] || snapshot[0].map((n,i)=>n+snapshot[1][i]);
    const [value,items,units,low,expiry,near]=data;
    kpi[3].nextElementSibling.textContent='Trong '+near+' lô cận hạn dưới 6 tháng';
    [format(value)+'₫',format(items),low+' mặt hàng',expiry+' lô'].forEach((label,i)=>kpi[i].textContent=label);
    kpi[1].nextElementSibling.textContent='Tổng số lượng: '+format(units)+' đơn vị';
    $('#report-scope').textContent=hub.value+' · Chốt '+(month===1?'30/04':'18/05')+'/2025 · Dữ liệu minh họa';
    const series=[];
    function addMonth(days,inbound,outbound,monthNo){

      const weights=Array.from({length:days},(_,i)=>[60+(i*37)%68,55+(i*23)%77]);
      const sums=[0,1].map(j=>weights.reduce((sum,w)=>sum+w[j],0));
      const total=[inbound,outbound];
      const left=total.slice();
      weights.forEach((w,i)=>{
        const values=w.map((n,j)=>{
          const all=i===days-1?left[j]:Math.round(total[j]*n/sums[j]);
          left[j]-=all;
          const a=Math.round(all*0.58);
          return [all,a,all-a][hub.selectedIndex];
        });
        series.push({day:(i+1)+'/'+monthNo,values});
      });
    }
    if(month!==0)addMonth(30,20800,19600,4);
    if(month!==1)addMonth(18,14280,12640,5);
    const sums=[0,1].map(j=>series.reduce((sum,s)=>sum+s.values[j],0));
    legends.forEach((el,i)=>el.textContent=(i?'Xuất':'Nhập')+' kho ('+format(sums[i])+' sp)');
    $('#flow-unit').textContent='Sản phẩm / ngày · '+series[0].day+' – '+series.at(-1).day+'/2025';
    const step=Math.ceil(Math.max(...series.flatMap(s=>s.values))/400)*100;
    const width=884/series.length;
    let svg='';
    for(let i=0;i<=4;i++){
      const y=211-46*i;
      svg+='<path stroke="#e5e3de" d="M58 '+y+'H944"/><text x="50" y="'+(y+5)+'" text-anchor="end">'+format(i*step)+'</text>';
    }
    series.forEach(({day,values},i)=>{
      const x=58+(i+.5)*width;
      if(i===series.length-1 || (i%Math.ceil(series.length/14)===0 && series.length-i>Math.ceil(series.length/14)))
        svg+='<text x="'+x+'" y="237" text-anchor="middle">'+day+'</text>';
      svg+='<g><title>'+day+' · Nhập '+format(values[0])+' · Xuất '+format(values[1])+'</title>';
      values.forEach((n,j)=>{
        const h=n*46/step;
        svg+='<rect rx="2" x="'+(x+width*(j?0.03:-.37))+'" y="'+(211-h)+'" height="'+h+'" width="'+width*.34+'" fill="'+(j?'#a43245':'#006b5d')+'"/>';
      });
      svg+='</g>';
    });
    chart.innerHTML=svg;
    rows.forEach((row,i)=>{
      const end=[278,32,84,215,31][i],april=[420,350,180,210,95][i];
      const start=month===0?april:april-20;
      const incoming=(month===1?0:[500,200,0,150,60][i])+(month===0?0:100);
      const closing=month===1?april:end;
      const price=[445000,330000,120000,210000,950000][i];
      [start,'+'+incoming,'−'+(start+incoming-closing),closing,format(closing*price)+'₫'].forEach((v,j)=>row.cells[j+2].textContent=v);
    });
    filter();
  }
  [hub,period].forEach(el=>el.addEventListener('change',render));
  [category,status].forEach(el=>el.addEventListener('change',filter));
  query.addEventListener('input',filter);
  render();
})();
