// Shared demo series and chart for the dashboard and sales report.
window.drawBiboRevenue = function(total, previous, labels) {
    const count = labels.length;
    // Distribute the demo KPI across the selected intervals.
    function series(sum, pattern) {
      const weights = labels.map((_,i) => pattern[i % pattern.length] + i/count*0.4);
      const scale = sum / weights.reduce((a,b)=>a+b);
      return weights.map(w => w*scale);
    }
    const now = series(total,[.65,.78,.72,.88,.81,.97,1.05]);
    const past = series(previous,[.72,.67,.81,.75,.93,.89,.97]);
    const step = Math.ceil(Math.max(...now,...past)/4e6);
    const x = i => 80 + i*832/(count-1);
    const y = v => 218 - v*184/(4e6*step);
    const money = v => Math.round(v).toLocaleString('vi-VN')+' ₫';
    let plot = '<text x="6" y="15">Triệu ₫</text>';
    for(let j=0;j<=4;j++){
      const h = 218-j*46;
      plot += '<path stroke="#e7e3de" d="M70 '+h+'H934"/><text x="60" y="'+(h+5)+'" text-anchor="end">'+j*step+'</text>';
    }
    [past,now].forEach((values,k)=>{
      const color = k ? '#a43245' : '#006b60';
      plot += '<polyline fill="none" stroke="'+color+'" stroke-width="3" stroke-dasharray="'+(k?'none':'7 5')+'" points="'+values.map((v,i)=>x(i)+','+y(v)).join(' ')+'"/>';
      values.forEach((v,i)=>plot+='<circle fill="'+color+'" cx="'+x(i)+'" cy="'+y(v)+'" r="4"/>');
    });
    const stride = Math.ceil(count/10);
    labels.forEach((label,i)=>{
      if(i===count-1 || (i%stride===0 && count-i>stride))
        plot+='<text x="'+x(i)+'" y="244" text-anchor="middle">'+label+'</text>';
      plot+='<rect x="'+(x(i)-14)+'" y="26" width="28" height="198" fill="transparent"><title>'+label+' · Kỳ này '+money(now[i])+' · Kỳ trước '+money(past[i])+'</title></rect>';
    });
    document.getElementById('revenue-chart').innerHTML = plot;
  }
