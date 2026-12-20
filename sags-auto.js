'use strict';
(function(){
  const input=document.getElementById('exFile'), lib=window.SagsSchedule;
  if(!input||!lib)return;
  const $=id=>document.getElementById(id);
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const tell=(s,fail=false)=>{const el=$('exMessage');el.textContent=s;el.style.color=fail?'#b92835':'#64798b';};
  // V3.28: mirror atomic-import checks; never edit source flight values.
  function validateFlightRows(sags){
    const bad=[],flights=sags?.payload?.flights||[];
    const rows=new Map([
      ...(sags.arrivals||[]).map(x=>['A:'+x.no,x.sheetRow]),
      ...(sags.departures||[]).map(x=>['D:'+x.no,x.sheetRow])
    ]);
    const legal=new Set(['REG','ROUTE_UNIQUE','ARRIVAL_ONLY','DEPARTURE_ONLY']);
    for(const f of flights){
      const reasons=[],names=[f.arrival||'—',f.departure||'—'].join(' / ');
      const rowLabels=[f.arrival&&rows.get('A:'+f.arrival),
        f.departure&&rows.get('D:'+f.departure)].filter(Boolean);
      const where='dòng '+[...new Set(rowLabels)].join(', ')+': '+names;
      const validTime=x=>Number.isInteger(x)&&x>=0&&x<=2880;
      if(!f.arrival&&!f.departure)reasons.push('thiếu cả chuyến đến và đi');
      if(f.arrival&&(!/^[A-Z0-9]{2,20}$/.test(f.arrival)||!validTime(f.sta_min)))
        reasons.push('số hiệu hoặc giờ STA không hợp lệ');
      if(f.departure&&(!/^[A-Z0-9]{2,20}$/.test(f.departure)||!validTime(f.std_min)))
        reasons.push('số hiệu hoặc giờ STD không hợp lệ');
      if(f.bay!=null&&(!Number.isInteger(f.bay)||f.bay<1||f.bay>99))
        reasons.push('bãi đỗ ngoài 1–99');
      if(!legal.has(f.match_method))reasons.push('thiếu phương thức ghép chuyến');
      if(f.arrival&&f.departure&&validTime(f.sta_min)&&validTime(f.std_min)&&f.std_min<=f.sta_min)
        reasons.push('STD không sau STA');
      if(reasons.length)bad.push(where+' ('+reasons.join(', ')+')');
    }
    return bad;
  }
  let delegated=false,busy=false;
  async function xlsx(){
    if(window.XLSX)return;
    await new Promise((resolve,reject)=>{const x=document.createElement('script');
      x.src='https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js';
      x.onload=resolve;x.onerror=()=>reject(Error('Không tải được thư viện Excel'));
      document.head.appendChild(x);
    });
    if(!window.XLSX)throw Error('Thiếu thư viện đọc XLSX');
  }
  window.managerScheduleMatches=(saved,source)=>{
    const stable=v=>JSON.stringify(v,(_,x)=>x&&typeof x==='object'&&!Array.isArray(x)?Object.fromEntries(Object.keys(x).sort().map(k=>[k,x[k]])):x);
    return stable(saved)===stable(source);
  };
  async function oneClick(file){
    if(!canEdit(['ADMIN','DH']))throw Error('Chỉ ĐH và ADMIN được nhập Excel.');
    if(file.size>12*1024*1024)throw Error('File Excel vượt 12 MB.');
    tell('Đang đọc và đối chiếu file Excel '+file.name+'...');
    await xlsx();
    const buf=await file.arrayBuffer();
    const book=window.XLSX.read(buf,{type:'array',cellDates:false});
    if(!book.SheetNames.includes('LB'))return false;
    const raw=window.XLSX.utils.sheet_to_json(book.Sheets.LB,{header:1,raw:true,defval:'',blankrows:true});
    if(!lib.detect(raw).isSags)return false;
    const sags=lib.parse(raw),meta=sags.meta,stats=sags.stats;
    const invalid=validateFlightRows(sags);
    if(invalid.length)throw Error('Sheet LB có '+invalid.length+' hồ sơ chuyến không hợp lệ: '+
      invalid.slice(0,4).join('; ')+(invalid.length>4?'; và '+(invalid.length-4)+' hồ sơ khác':'')+
      '. Kiểm tra số hiệu và giờ trong file Excel; không tự sửa dữ liệu nguồn.');
    $('day').value=meta.service_date;
    $('forecastRevision').value='1';
    $('forecastSourceName').value=file.name;
    $('exSheet').innerHTML='<option>LB – tự nhận cấu trúc SAGS</option>';
    $('exMapping').classList.add('hidden');
    $('exAnalyze').disabled=true;
    tell('Nhận diện nguồn '+meta.service_date+': '+stats.arrival_count+' chuyến đến / '+
      stats.departure_count+' chuyến đi. Đang lưu an toàn vào Supabase...');
    const digest=await crypto.subtle.digest('SHA-256',buf);
    const sha=[...new Uint8Array(digest)].map(x=>x.toString(16).padStart(2,'0')).join('');
    const send=sheet=>sb.rpc('ops_import_sags_schedule',{
      p_date:meta.service_date,p_revision:1,p_filename:file.name,
      p_sheet:sheet,p_hash:sha,p_payload:sags.payload
    });
    let {data,error}=await send('LB');
    if(error?.message?.includes('CANNOT_REVERT_AFTER_SECOND_FORECAST')){
      if(!confirm('Ngày '+meta.service_date+' đã duyệt Lần 2. Chỉ cập nhật Lần 1 để so sánh? Lịch có bãi vẫn giữ nguyên. Để thay lịch hiện hành, chọn file ARRIVAL + DEPARTURE rồi duyệt Lần 2.')){tell('Đã hủy cập nhật. Lần 2 vẫn đang sử dụng.');return true}
      ({data,error}=await send('LB_CONFIRM_BASELINE'));
    }
    if(error?.message?.includes('HISTORICAL_FILE_NOT_CURRENT'))throw Error('File này thuộc lịch sử, khác bản hiện hành. Vui lòng kiểm tra lại phiên bản.');
    if(error)throw error;
    const saved=await sb.from('ops_forecast_snapshots').select('payload,source_filename').eq('service_date',meta.service_date).eq('revision',1).maybeSingle();
    if(saved.error||!saved.data?.payload?.flights?.length)throw Error('Máy chủ chưa xác nhận bản Lần 1. Hãy đồng bộ lại hoặc chọn lại file; không coi là đã lưu. '+(saved.error?.message||''));
    if(saved.data.payload.flights.length!==sags.payload.flights.length)throw Error('Số hồ sơ bản Lần 1 đã lưu khác file đang nhập. Không ghi đè bản gốc; kiểm tra lịch đã lưu.');
    if(!window.managerScheduleMatches(saved.data.payload,sags.payload))throw Error('Nội dung lịch trên máy chủ khác file vừa nhập. Đồng bộ lại trước khi xuất.');
    managerRememberDate();
    await load();
    await window.SagsWorkspaceV300?.refresh?.();
    const details=sags.issues.map(x=>'<li>'+esc(x)+'</li>').join('');
    $('exDiff').innerHTML='<div class="quickTags"><span class="quickTag">Đến: <b>'+stats.arrival_count+'</b></span>'+
      '<span class="quickTag">Đi: <b>'+stats.departure_count+'</b></span>'+
      '<span class="quickTag">Ghép theo đăng bạ: <b>'+stats.matched_reg+'</b></span>'+
      '<span class="quickTag">Ghép theo chặng & giờ: <b>'+stats.matched_route+'</b></span>'+
      '<span class="quickTag">Chưa ghép: <b>'+stats.unmatched+'</b></span></div>'+
      '<p class="note">Tự lưu '+stats.total_records+' hồ sơ, ngày '+esc(meta.service_date)+
      '. '+esc(data?.status||'IMPORTED')+'. Bản nguồn không bị mất khi nhập file mới. Dữ liệu TBA không tự đổi thành số.</p>'+
      (details?'<div class="issue"><b>CẦN ĐỐI CHIẾU / CHƯA XÁC NHẬN:</b><ul>'+details+'</ul></div>':'');
    tell(data?.status==='BASELINE_UPDATED'?'Đã cập nhật mốc so sánh Lần 1. Lịch hiện hành vẫn là Lần 2.':data?.status==='ALREADY_IMPORTED'?'File đã nhập trước đó; không ghi trùng. Radar đã đồng bộ.':
      'Đã tự lưu lịch bay '+meta.service_date+' và lập Radar thành công.');
    const p=Array.from({length:60},(_,i)=>({s:i*30,n:iNeed(i*30).pairs.length}))
      .sort((a,b)=>b.n-a.n||a.s-b.s)[0];
    selected=p?.s||0;
    $('autoImportBanner').innerHTML='<b>EXCEL ĐÃ TỰ ĐỒNG BỘ:</b> '+esc(file.name)+
      ' · '+stats.arrival_count+' đến / '+stats.departure_count+' đi · '+
      stats.matched_reg+' cặp theo đăng bạ; '+stats.matched_route+
      ' cặp ghép theo chặng (cần đối chiếu); '+stats.unmatched+
      ' chuyến chưa ghép. <button id="autoImportBack">XEM ĐỐI CHIẾU</button>';
    $('autoImportBack').onclick=()=>switchTab('sources');
    switchTab('radar');renderRadar();
    window.SagsWorkspaceV300?.go?.('report');
    return true;
  }
  // Capture intercepts the existing generic form importer; only known SAGS LB files auto-save.
  input.addEventListener('change',async ev=>{
    if(delegated){delegated=false;return;}
    ev.stopImmediatePropagation();
    const file=input.files?.[0];
    if(!file||busy)return;
    busy=true;input.disabled=true;const endWrite=managerBeginWrite();
    try{
      const handled=await oneClick(file);
      if(!handled){
        delegated=true;input.dispatchEvent(Object.assign(new Event('change',{bubbles:true}),{sagsGeneric:true}));
        tell('Không phải mẫu sheet LB: chuyển sang chế độ ghép cột và so sánh trước khi lưu.');
      }
    }catch(e){
      const message=String(e?.message||e);
      const detail=message.includes('INVALID_FLIGHT_ROW')?
        'Máy chủ không chấp nhận một hồ sơ chuyến bay. Kiểm tra số hiệu và giờ STA/STD, nhất là dấu ngày hôm sau (+).':
        message;
      tell('Không tự lưu được: '+detail+' Hãy kiểm tra trạng thái bản Lần 1 trên máy chủ trước khi thoát.',true);
      // Allow choosing the same corrected file again.
      input.value='';
    }
    finally{input.value='';input.disabled=false;busy=false;endWrite();}
  },true);
})();