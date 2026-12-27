'use strict';
(function(root){
 const model=()=>root.SagsShuttleModel;
 const $=id=>document.getElementById(id);
 const V=['DH','PVHK','KTS','QA_IT'];
 const headings=['ĐH','PVHK','PVSĐ','QA & IT'];
 const missingUnits=x=>V.filter((_,i)=>!x.cells[i]).map((v)=>({'DH':'ĐH','PVHK':'PVHK','KTS':'PVSĐ','QA_IT':'QA & IT'}[v]));
 const short=(s)=>String(s??'');
 const escape=s=>short(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const fixed=[...model().defaults];
 const allowedRoles=new Set(['ADMIN','DH','KTS','PVHK','QA','IT']);
 const fieldOf=r=>r==='QA'||r==='IT'?'QA_IT':r;
 const editable=(who,field)=>['ADMIN','DH'].includes(who)||fieldOf(who)===field;
 const partKey=(x)=>x.direction+'|'+x.departure_min+'|'+Number(x.line_no||0);
 const clock=x=>model().clock(x);
 const readMinute=(s,next)=>model().parseClock(s,next);
 const timeVN=t=>t?new Date(t).toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh',day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}):'Chưa xác nhận';
 let rows=[],lines=[],activeDate='',loadedDate='',sequence=0,ready=false,viewRole=null;
 const effectiveRows=()=>{const p=overlayValues();return model().qaItDefaults(loadedDate===activeDate?activeDate:'',p.rows,p.lines);};
 // One durable entry per account/date/field. Never send a stale whole-table snapshot.
 const currentDate=()=>root.SagsWorkspaceV300?.shuttleDay?.()||$('day')?.value;
 const account=()=>typeof me!=='undefined'&&me?.id;
 const roleNow=()=>typeof unit==='undefined'?viewRole:unit;
 const prefix=()=> 'sags:shuttle:v217:'+account()+':';
 const draftMap=new Map();
 let queueOwner='',timer=null,inFlight=null,lastError='';
 function loadPending(){
   const owner=account();if(!owner)return [];
   if(queueOwner!==owner){draftMap.clear();queueOwner=owner;}
   try{for(let i=0;i<localStorage.length;i++){const id=localStorage.key(i);if(id?.startsWith(prefix())&&!draftMap.has(id)){const p=JSON.parse(localStorage.getItem(id));if(p?.owner===owner)draftMap.set(id,p);}}}catch{}
   return [...draftMap.values()];
 }
 function savePending(p){
   draftMap.set(p.id,p);
   try{localStorage.setItem(p.id,JSON.stringify(p));return true}catch{return false}
 }
 function removePending(p){
   if(draftMap.get(p.id)!==p)return;
   draftMap.delete(p.id);
   try{const saved=JSON.parse(localStorage.getItem(p.id));if(saved&&saved.editId!==p.editId){draftMap.set(p.id,saved);return;}localStorage.removeItem(p.id)}catch{}
 }
 function statusPending(text,error=false){
   for(const el of document.querySelectorAll('.v24-mount .v24-status')){el.textContent=text;el.style.color=error?'#A64036':'#17735D';}
 }
 function overlayValues(){
   let valueRows=rows.slice(),extraLines=lines.slice();
   for(const p of loadPending().filter(p=>p.date===activeDate&&p.role===roleNow())){
     if(p.kind==='reason'){extraLines=extraLines.map(x=>partKey(x)===p.key?{...x,reason:p.value}:x);continue}
     valueRows=valueRows.filter(x=>!(x.unit===p.unit&&partKey(x)===p.key));
     if(/^\d+$/.test(p.value)&&Number(p.value)<=500)valueRows.push({...p.record,quantity:Number(p.value),pending:true});
   }
   return {rows:valueRows,lines:extraLines};
 }
 function captureEdit(el){
   const who=roleNow(),owner=account(),date=activeDate;
   if(!owner||!date||date!==currentDate()||!allowedRoles.has(who))return;
   loadPending();
   const kind=el.matches('[data-v28-reason]')?'reason':'quantity';
   const key=kind==='reason'?el.dataset.v28Reason:el.closest('[data-v24-key]')?.dataset.v24Key;
   if(!key)return;
   const [direction,m,l]=key.split('|'),departure_min=Number(m),line_no=Number(l),which=el.dataset.v24Value;
   if(kind==='quantity'&&!editable(who,which))return;
   const old=kind==='reason'?lines.find(x=>partKey(x)===key):rows.find(x=>x.unit===which&&partKey(x)===key);
   if(kind==='reason'&&(!old||(!['DH','ADMIN'].includes(who)&&old.created_by!==owner)))return;
   const id=prefix()+date+':'+kind+':'+key+':'+(which||'');
   const prev=draftMap.get(id),value=el.value.trim();
   const record={service_date:date,direction,departure_min,line_no,...(which?{unit:which}:{})};
   const base=kind==='reason'?old?.reason??null:old?.quantity??null;
   if(el.validity?.badInput){statusPending('Số người chưa hợp lệ.',true);return;}
   const p={id,editId:typeof crypto!=='undefined'&&crypto.randomUUID?crypto.randomUUID():Date.now()+'-'+Math.random(),owner,role:who,date,kind,key,unit:which,record,value,base:prev&&!prev.conflict?prev.base:base,baseStamp:prev&&!prev.conflict?prev.baseStamp:old?.confirmed_at??null,known:loadedDate===date||prev?.known};
   if(!prev&&kind==='quantity'&&String(effectiveRows().find(x=>x.unit===which&&partKey(x)===key)?.quantity??'')===value)return;
   const persisted=savePending(p);lastError='';
   statusPending(persisted?'Đã lưu trên máy · Chờ đồng bộ…':'Chưa lưu được trên máy · Giữ trang mở để đồng bộ',!persisted);
   clearTimeout(timer);timer=setTimeout(()=>void flushPending(),1000);
 }
 async function applyPending(p){
   const who=roleNow();if(account()!==p.owner||p.role!==who)throw Error('Tài khoản hoặc quyền đã thay đổi.');
   const {direction,departure_min,line_no}=p.record;
   const where=q=>q.eq('service_date',p.date).eq('direction',direction).eq('departure_min',departure_min).eq('line_no',line_no);
   if(p.kind==='reason'){
     if(!p.value||p.value.length>220)throw Error('Lý do xe bổ sung phải gồm 1–220 ký tự.');
     const result=await where(sb.from('ops_shift_transport_rows').select('reason,created_by')).maybeSingle();
     if(result.error)throw result.error;
     if(!result.data)throw Error('Dòng xe bổ sung không còn tồn tại.');
     if(!['ADMIN','DH'].includes(who)&&result.data.created_by!==p.owner)throw Error('Không có quyền sửa lý do.');
     if(result.data.reason===p.value)return;
     if(!p.known||result.data.reason!==p.base){p.conflict=true;throw Error('Lý do đã thay đổi trên máy chủ; kiểm tra và nhập lại.')}
     const written=await sb.rpc('ops_set_shuttle_reason',{p_date:p.date,p_direction:direction,p_minute:departure_min,p_line:line_no,p_reason:p.value});
     if(written.error)throw written.error;return;
   }
   if(!editable(who,p.unit))throw Error('Không có quyền sửa bộ phận này.');
   if(p.value!==''&&(!/^\d+$/.test(p.value)||Number(p.value)>500))throw Error('Số người phải là số nguyên 0–500.');
   const value=p.value===''?null:Number(p.value), table='ops_shift_transport_v2';
   const q=x=>where(x).eq('unit',p.unit);
   const read=await q(sb.from(table).select('quantity,confirmed_at')).maybeSingle();
   if(read.error)throw read.error;
   const remote=read.data?.quantity??null,stamp=read.data?.confirmed_at??null;
   if(remote===value)return;
   if((!p.known&&remote!==null)||remote!==p.base||(p.baseStamp&&stamp!==p.baseStamp)){p.conflict=true;throw Error('Số liệu đã thay đổi trên máy chủ; kiểm tra và nhập lại.')}
   const payload={...p.record,quantity:value,confirmed_at:new Date().toISOString(),is_custom:line_no>0||!model().isDefault(direction,departure_min),confirmed_by:p.owner};
   let write;
   if(!read.data){if(value===null)return;write=sb.from(table).insert(payload);}
   else{
     write=q(value===null?sb.from(table).delete():sb.from(table).update(payload)).eq('quantity',remote);
     if(stamp)write=write.eq('confirmed_at',stamp);
   }
   const result=await write.select('quantity,confirmed_at').maybeSingle();
   if(result.error)throw result.error;
   if(!result.data){p.conflict=true;throw Error('Có cập nhật đồng thời; kiểm tra và nhập lại.')}
 }
 async function flushPending(){
   if(inFlight)return inFlight;
   const owner=account(),who=roleNow();
   if(!owner||!allowedRoles.has(who)||typeof sb==='undefined'||!sb)return false;
   const pending=loadPending().filter(p=>p.role===who);
   if(!pending.length)return true;
   inFlight=(async()=>{
     let failed=false,changed=false;const dates=new Set();
     for(const p of pending){
       if(account()!==owner||roleNow()!==who){failed=true;break}
       try{
         await applyPending(p);changed=true;dates.add(p.date);
         const newer=draftMap.get(p.id);
         if(newer&&newer!==p){
           newer.base=p.kind==='reason'?p.value:p.value===''?null:Number(p.value);newer.baseStamp=null;newer.known=true;savePending(newer);
         }else removePending(p);
       }catch(e){failed=true;lastError=e.message||String(e);if(p.conflict&&draftMap.get(p.id)===p){try{const saved=JSON.parse(localStorage.getItem(p.id));if(!saved||saved.editId===p.editId)savePending(p);else draftMap.set(p.id,saved)}catch{savePending(p)}}}
     }
     if(account()===owner&&(changed||pending.some(p=>p.conflict)))await refresh();
     // Auto Zalo confirmation is only advanced when this department has entered
     // every active shuttle slot. Individual partial edits never confirm a unit.
     if(account()===owner&&['DH','ADMIN','PVHK','KTS'].includes(who)){
       for(const date of dates){if(loadPending().some(p=>p.role===who&&p.date===date))continue;
         try{const [a,b]=await Promise.all([sb.from('ops_shift_transport_v2').select('unit,direction,departure_min,line_no,quantity').eq('service_date',date),sb.from('ops_shift_transport_rows').select('direction,departure_min,line_no,reason').eq('service_date',date)]);if(a.error||b.error)continue;const field=who==='ADMIN'?'DH':who;const all=assemble(a.data||[],b.data||[],date);if(all.length&&all.every(r=>r.cells[V.indexOf(field)]))await recordShuttleSave(who,date,(n,x)=>sb.rpc(n,x));}catch(e){console.warn('Shuttle confirmation:',e.message);}
       }
     }
     const remaining=loadPending().filter(p=>p.role===who);
     statusPending(remaining.length?'Chưa đồng bộ '+remaining.length+' ô · '+(lastError||'Đang chờ'):'✓ Đã lưu và đồng bộ lên máy chủ',!!remaining.length);
     return !failed&&!remaining.length;
   })().catch(e=>{lastError=e.message;statusPending('Chưa đồng bộ · '+lastError,true);return false});
   try{return await inFlight}finally{inFlight=null}
 }

 function assemble(values,additional,day=''){
   values=model().qaItDefaults(day,values,additional);
   const slots=new Map();
   for(const r of fixed)slots.set(partKey({...r,line_no:0}),{direction:r.direction,departure_min:r.departure_min,line_no:0});
   for(const r of values.filter(x=>!(x.direction==='CXR_NHA'&&Number(x.departure_min)===510)))slots.set(partKey(r),{direction:r.direction,departure_min:r.departure_min,line_no:Number(r.line_no||0)});
   for(const r of additional.filter(x=>!(x.direction==='CXR_NHA'&&Number(x.departure_min)===510)))slots.set(partKey(r),{direction:r.direction,departure_min:r.departure_min,line_no:Number(r.line_no||0),reason:r.reason||'',created_by:r.created_by||null});
   // If a custom time has extra rows but no base row, include a main slot.
   for(const x of [...slots.values()])if(x.line_no>0){
     const k=partKey({...x,line_no:0});
     if(!slots.has(k))slots.set(k,{...x,line_no:0});
   }
   // Interleave fixed and custom times in the SAME chronological sequence.
   // E.g. custom 11:00 must sit between 10:00 and 16:30, not at the end.
   const sorted=model().order([...slots.values()]);
   return sorted.map(x=>{
     const cells=V.map(u=>values.find(v=>v.unit===u&&partKey(v)===partKey(x))||null);
     const confirmed=cells.filter(c=>c&&!c.pending).length;
     return {...x,cells,confirmed,total:cells.reduce((sum,v)=>sum+(v?.quantity||0),0),
       missing:V.filter((_,i)=>!cells[i]),
       defaultTime:fixed.some(z=>z.direction===x.direction&&z.departure_min===x.departure_min)};
   });
 }
 const icon=(n)=>{
   const w=n===45?73:56,win=n===45?6:4;
   return '<svg aria-hidden="true" width="'+w+'" height="27" viewBox="0 0 '+w+' 27" xmlns="http://www.w3.org/2000/svg">'+
     '<rect x="2" y="2" rx="5" width="'+(w-4)+'" height="19" fill="#e2eff4" stroke="#287a9d" stroke-width="2"/>'+
     Array.from({length:win},(_,i)=>'<rect x="'+(7+i*(w-14)/win)+'" y="6" width="'+((w-20)/win)+'" height="6" rx="1" fill="#8bbccc"/>').join('')+
     '<circle cx="16" cy="22" r="4" fill="#25475c"/><circle cx="'+(w-16)+'" cy="22" r="4" fill="#25475c"/></svg>';
 };
 // Provisional advice uses only numbers already entered. Missing departments
 // are never silently counted as zero; the estimate is clearly labeled.
 function proposal(values,fullyConfirmed=false){
   const valid=values.filter(v=>v!==null&&v!==undefined&&v!==''&&
      Number.isSafeInteger(Number(v))&&Number(v)>=0&&Number(v)<=500);
   const entered=valid.length;
   if(!entered)return {label:'CHƯA NHẬP QUÂN SỐ',kind:'pending',entered:0,people:null,
     note:'Nhập số người để có gợi ý',units:[],count:0,official:false};
   const people=valid.reduce((sum,n)=>sum+Number(n),0);
   const plan=model().suggestVehicles(people);
   if(!plan)return {label:'CHƯA THỂ TÍNH',kind:'pending',entered,people,
     note:'Kiểm tra dữ liệu số người',units:[],count:0,official:false};
   const official=fullyConfirmed&&entered===V.length;
   return {...plan,entered,people,official,
     label:official?plan.label:'TẠM TÍNH · '+plan.label,
     note:official?plan.details+' · đủ 4/4 phòng':plan.details+' · '+entered+'/4 phòng (tạm tính)',
     kind:official?(plan.count===0?'zero':plan.count===1?(plan.n29?'small':'big'):'multi'):'estimate'};
 }
 function classify(row){
   // Accept historical aggregate callers as well as the new four-cell rows.
   if(!Array.isArray(row.cells)){
     if(row.confirmed!==V.length)return {label:'CHỜ XÁC NHẬN',kind:'pending',units:[]};
     const plan=model().suggestVehicles(row.total);
     if(!plan)return {label:'CHƯA THỂ TÍNH',kind:'pending',units:[]};
     return {...plan,kind:plan.count===0?'zero':plan.count===1?(plan.n29?'small':'big'):'multi'};
   }
   return proposal(row.cells.map(v=>v?.quantity??null),row.confirmed===V.length);
 }
 function coachImages(plan,compact=false){
   const cls=compact?'v306-vehicle-thumb':'v221-bus-type';
   return (plan.units||[]).map(item=>
     '<span class="'+cls+'"><img loading="lazy" src="./assets/shuttle-'+item.seats+'.webp"'+
     ' alt="Xe SAGS '+item.seats+' chỗ" class="v220-coach-img"><b>×'+item.quantity+'</b></span>'
   ).join('');
 }
 function vehicleCell(plan){
   return (plan.units?.length?'<span class="v221-bus-types">'+coachImages(plan)+'</span>':'')+
     '<span class="v308-plan-label"><b>'+escape(plan.label)+'</b></span>'+
     (plan.people!==null?'<small>'+escape(plan.note)+'</small>':'');
 }
 function summaryCard(plan){
   const images=coachImages(plan,true);
   return '<span class="v306-suggest-vehicles">'+
     (images||'<span class="v306-none">'+(plan.entered?'Không cần xe':'—')+'</span>')+
     '</span><span class="v306-suggest-text"><strong>'+escape(plan.label)+'</strong>'+
     '<small>'+escape(plan.note)+(plan.people!==null?' · '+plan.people+' người':'')+'</small></span>';
 }
 // Always-visible example guide, independent of network access or confirmation.
 function vehicleGuide(){
   const examples=[20,40,50,60].map(n=>{
     const p=model().suggestVehicles(n);
     return '<div class="v308-example" data-v308-example="'+n+'">'+
       '<strong>'+n+' NGƯỜI</strong>'+
       '<div class="v308-example-buses">'+coachImages(p,true)+'</div>'+
       '<b>'+escape(p.label)+'</b></div>';
   }).join('');
   return '<section class="v308-guide" aria-label="Hướng dẫn gợi ý xe 29 và 45 chỗ">'+
     '<div class="v308-guide-head"><strong>🚌 GỢI Ý XE 29 / 45 CHỖ</strong>'+
     '<small>Phương án tham khảo: đủ ghế, ưu tiên ít xe và hạn chế ghế dư</small></div>'+
     '<div class="v308-example-list">'+examples+'</div></section>';
 }
 function vehicleSuggestions(directionRows){
   const previews=directionRows.map(row=>{
     const plan=classify(row);
     return '<div class="v306-suggestion'+(plan.official?' v308-official':' v308-provisional')+
       '" data-v306-slot="'+escape(partKey(row))+'">'+
       '<span class="v306-suggest-time">'+escape(clock(row.departure_min))+
       (model().isNextDay(row.departure_min)?'<small>HÔM SAU</small>':'')+
       (row.line_no>0?' <small>Xe '+(row.line_no+1)+'</small>':'')+
       '</span>'+summaryCard(plan)+'</div>';
   });
   return '<aside class="v306-vehicle-showcase v308-vehicle-showcase" aria-label="Gợi ý loại xe theo giờ">'+
     '<div class="v308-live-head"><strong>GỢI Ý THEO TỪNG GIỜ XE</strong>'+
       '<small>Tự tính ngay khi nhập số người; phân biệt tạm tính và đủ dữ liệu</small></div>'+
     (previews.length?'<div class="v306-vehicle-list">'+previews.join('')+'</div>':
      '<p class="v306-await">Chưa có giờ xe.</p>')+'</aside>';
 }
 function makeGrid(direction,all,who){
   const active=allowedRoles.has(who);
   const route=direction==='NHA_CXR'?'NHA TRANG → CXR':'CXR → NHA TRANG';
   const what=direction==='NHA_CXR'?'CHIỀU ĐI LÀM':'CHIỀU XE VỀ';
   const directionRows=all.filter(x=>x.direction===direction);
   const body=directionRows.map(x=>{
     const key=partKey(x),child=x.line_no>0,custom=!x.defaultTime||child;
     const canReason=custom&&(who==='ADMIN'||who==='DH'||(typeof me!=='undefined'&&me?.id&&x.created_by===me.id));
     const cells=x.cells.map((v,j)=>{
       const u=V[j],edit=editable(who,u),hint=v?.rule_default?'<small class="v349-default">MĐ</small>':'';
       if(edit){
         return '<td class="v24-cell v24-edit" data-dept="'+escape(headings[j])+'"><label><input aria-label="'+escape(headings[j])+' '+clock(x.departure_min)+(child?' bổ sung '+x.line_no:'')+
           '" type="number" min="0" max="500" inputmode="numeric" enterkeyhint="next" placeholder="—" data-v24-value="'+u+'" value="'+(v?.quantity??'')+'"></label>'+
           hint+'</td>';
       }
       return '<td class="v24-cell v24-read" data-dept="'+escape(headings[j])+'"><strong>'+(v?.quantity??'—')+'</strong>'+hint+'</td>';
     }).join('');
     return '<tr class="v24-time-row'+(child?' v24-child':'')+(custom?' v28-extra-slot':'')+'" data-v24-key="'+key+'">'+
       '<td class="v24-time"><b>'+clock(x.departure_min)+'</b>'+
       (model().isNextDay(x.departure_min)?'<small class="v308-next-day">NGÀY HÔM SAU</small>':'')+
       (custom?'<span class="v307-added-badge">'+(child?'XE '+(x.line_no+1):'GIỜ THÊM')+'</span><small class="v359-reason'+(!x.reason?.trim()?' v359-reason-missing':'')+'">Lý do: '+escape(x.reason?.trim()||'CHƯA GHI LÝ DO')+'</small>':'')+
       (custom&&['ADMIN','DH'].includes(who)?'<button type="button" class="v343-remove-shuttle" data-v27-delete="'+key+'" title="Xóa xe bổ sung khỏi bảng và ảnh xuất">XÓA XE</button>':'')+'</td>'+
       cells+
       '<td class="v24-total"><b>'+(x.confirmed===V.length?'':'~')+x.total+'</b>'+
         (x.confirmed<V.length?'<small>Đủ '+x.confirmed+'/4</small>':'')+'</td>'+
       '</tr>';
   }).join('');
   // Keep delete and reason editing available in an optional compact drawer;
   // do not generate extra rows between times in the main table.
   const editExtras=directionRows.filter(x=>!x.defaultTime||x.line_no>0).map(x=>{
     const key=partKey(x),canReason=who==='ADMIN'||who==='DH'||
       (typeof me!=='undefined'&&me?.id&&x.created_by===me.id);
     return '<div class="v307-extra-edit"><strong>'+escape(clock(x.departure_min))+
       (x.line_no>0?' · Xe '+(x.line_no+1):'')+'</strong>'+
       (canReason?'<input aria-label="Lý do giờ xe '+escape(clock(x.departure_min))+
         '" maxlength="220" data-v28-reason="'+key+'" value="'+escape(x.reason||'')+'" placeholder="Lý do tăng chuyến">':
         '<span>'+escape(x.reason||'Chưa có lý do')+'</span>')+
       (['ADMIN','DH'].includes(who)?'<button type="button" data-v27-delete="'+key+'">Xóa</button>':'')+
       '</div>';
   }).join('');
   return '<section class="v24-direction" data-v24-direction="'+direction+'"><div class="v24-route-title"><div><b>'+route+'</b><small>'+what+'</small></div>'+
     '<div class="v24-route-number">'+directionRows.filter(x=>x.line_no===0).length+' giờ xe</div></div>'+
     '<p class="v222-scroll-hint">Tự lưu sau khi nhập số người.</p>'+
     '<div class="v24-table-scroll" role="region" aria-label="Bảng xe '+route+' theo giờ và đơn vị" tabindex="0"><table class="v24-table"><colgroup>'+
       '<col class="v222-col-time"><col class="v222-col-unit"><col class="v222-col-unit"><col class="v222-col-unit"><col class="v222-col-unit"><col class="v222-col-total">'+
       '</colgroup><thead><tr><th scope="col">GIỜ CHẠY</th>'+
       headings.map(t=>'<th scope="col">'+t+'</th>').join('')+'<th scope="col">TỔNG</th></tr></thead><tbody>'+body+'</tbody></table></div>'+
     (editExtras?'<details class="v307-extras"><summary>Quản lý giờ bổ sung ('+
       directionRows.filter(x=>!x.defaultTime||x.line_no>0).length+')</summary>'+editExtras+'</details>':'')+
     (active?'<details class="v24-custom"><summary>+ THÊM GIỜ XE</summary>'+
       '<div><label>Giờ chạy <input type="time" data-v24-time="'+direction+'" value="12:00"></label>'+
       '<label><input type="checkbox" data-v24-next="'+direction+'"> Ngày hôm sau (+1)</label>'+ '<label class="v28-custom-reason">Lý do thêm xe (bắt buộc, ghi rõ nhu cầu/đơn vị hoặc chuyến bay liên quan nếu có) <input maxlength="220" data-v28-custom-reason="'+direction+'" placeholder="VD: PVHK họp chuyên môn, cần xe về lúc 17:00" required></label>'+
       '<button type="button" data-v24-custom="'+direction+'">THÊM MỐC GIỜ</button></div></details>':'')+
     '</section>';
 }
 function template(who){
   const editablePart=allowedRoles.has(who);
   const activeField=who==='ADMIN'?'TẤT CẢ CỘT':headings[V.indexOf(fieldOf(who))]||'CHỈ XEM';
   return '<div class="v24-wrap v307-compact" data-v24-active="'+who+'" data-v307-render="clock-sorted"><div class="v24-heading">'+
     '<div><h2>QUÂN SỐ THEO GIỜ XE</h2></div>'+
     '<div class="v24-access">'+(editablePart?'NHẬP: '+activeField:'CHỈ XEM')+'</div></div>'+
     makeGrid('NHA_CXR',assemble(effectiveRows(),overlayValues().lines),who)+makeGrid('CXR_NHA',assemble(effectiveRows(),overlayValues().lines),who)+
     (editablePart?'<div class="v214-actions"><span>Tự lưu · đồng bộ máy chủ</span><button type="button" class="primary" data-v24-save-all>LƯU / ĐỒNG BỘ</button></div>':'')+
     '<p class="v24-footer">MĐ = mặc định QA/IT: T2–T7 3 QA + 1 IT; CN 1 IT; xe 07:00 đi / 16:30 về; tất cả giờ khác mặc định 0. Dữ liệu đã lưu được ưu tiên. Ô trống là chưa xác nhận; 0 là xác nhận không có người. Tổng tạm tính ký hiệu ~ khi chưa đủ 4 phòng. Việc điều xe do Điều hành quyết định.</p>'+
     '<div class="v24-status" role="status"></div></div>';
 }
 function mount(){
   if(ready)return;ready=true;
   root.addEventListener?.('online',()=>void flushPending());root.setInterval?.(()=>void flushPending(),30000);
   const placements=[
     ['DH','tab-home'],['KTS','tab-pvsd'],['PVHK','tab-pvhk'],
     ['QA','tab-qa-it'],['IT','tab-qa-it'],
     // V3.04: The consolidated shuttle screen must also have a LIVE entry grid.
     ['SHUTTLE','tab-shuttle-report']
   ];
   const done=new Set();
   placements.forEach(([role,id])=>{
     if(done.has(id))return;done.add(id);
     const el=$(id);if(!el)return;
     const div=document.createElement('div');div.className='v24-mount';div.id='v24-'+id;
     if(id==='tab-home')el.appendChild(div);else el.prepend(div);
     div.addEventListener('click',onClick);
     div.addEventListener('input',e=>{if(e.target.matches('input[data-v24-value],input[data-v28-reason]'))captureEdit(e.target);onQuantityInput(e);});
     div.addEventListener('keydown',onKeydown);
   });
 }
 function show(){
   if(!ready)return;
   const role=typeof unit==='undefined'?viewRole:unit;
   const mapping=[['tab-home','DH'],['tab-pvsd','KTS'],['tab-pvhk','PVHK'],
      ['tab-qa-it',role==='IT'?'IT':'QA'],['tab-shuttle-report',role]];
   for(const [tab,who] of mapping){
     const div=$('v24-'+tab);if(!div)continue;
     const adjusted=['ADMIN','DH'].includes(role)?role:who;
     div.hidden=!(root.SagsRoleAccessV225?.canOpen(role,tab.replace('tab-','').replace('qa-it','qa_it'))??true);
     // Preserve input being edited if a refresh occurs in another tab.
     if(div.contains(document.activeElement)&&document.activeElement?.matches('input[data-v24-value]'))continue;
     div.innerHTML=template(adjusted);
     if(loadPending().some(p=>p.date===activeDate&&p.role===role))div.querySelector('.v24-status').textContent='Đã giữ nháp trên máy · Chờ đồng bộ';
   }
 }
 async function refresh(){
   if(typeof me==='undefined'||!me||typeof sb==='undefined'||!sb)return;
   mount();const date=currentDate();if(!date)return;
   // Render the core table immediately. Missing network access/permissions
   // must never make the entire timetable and illustrated bus panel vanish.
   const dateChanged=activeDate!==date;if(dateChanged){rows=[];lines=[];loadedDate='';activeDate=date;document.activeElement?.blur?.();}
   show();
   const req=++sequence;const owner=account();
   const [a,b]=await Promise.all([
     sb.from('ops_shift_transport_v2').select('unit,direction,departure_min,line_no,quantity,confirmed_at,is_custom,note').eq('service_date',date),
     sb.from('ops_shift_transport_rows').select('direction,departure_min,line_no,reason,created_by').eq('service_date',date)
   ]);
   if(req!==sequence||owner!==account())return false;
   if(a.error||b.error){
     for(const status of document.querySelectorAll('.v24-mount .v24-status'))
       status.textContent='CHƯA TẢI ĐƯỢC SỐ NGƯỜI: '+(a.error||b.error).message+
         '. Bảng giờ vẫn hiển thị, nhưng không xác nhận nguồn khi chưa đồng bộ.';
     return;
   }
   activeDate=date;loadedDate=date;rows=a.data||[];lines=b.data||[];
   show();
   window.SagsShuttleExport?.renderPreview?.();
   return true;
 }
 const message=(box,s,isError=false)=>{
   const el=box?.closest('.v24-mount')?.querySelector('.v24-status')||box?.querySelector('.v24-status');if(!el)return;
   el.textContent=s;el.style.color=isError?'#A64036':'#17735D';
 };

 function collectChanges(valueEdits,reasonEdits,who,date,userId){
   const upserts=[],deletes=[],reasons=[];
   for(const e of valueEdits){
     const [direction,minuteText,lineText]=String(e.key||'').split('|');
     const minute=Number(minuteText),line=Number(lineText),which=e.unit;
     if(!editable(who,which))continue;
     if(!['NHA_CXR','CXR_NHA'].includes(direction)||!Number.isInteger(minute)||minute<0||minute>2879||!Number.isInteger(line)||line<0||line>12)
       throw Error('Mốc xe không hợp lệ; vui lòng tải lại bảng.');
     const value=String(e.value??'').trim();
     const saved=rows.find(x=>x.unit===which&&partKey(x)===e.key);
     if(value===''){
       if(saved)deletes.push({unit:which,direction,departure_min:minute,line_no:line});
       continue;
     }
     if(!/^\d+$/.test(value)||Number(value)>500)throw Error('Số người tại '+clock(minute)+' ('+which+') phải là số nguyên từ 0 đến 500.');
     if(saved&&saved.quantity===Number(value))continue;
     const fallback=effectiveRows().find(x=>x.unit===which&&partKey(x)===e.key&&x.rule_default);
     if(!saved&&fallback&&fallback.quantity===Number(value))continue;
     upserts.push({service_date:date,unit:which,direction,departure_min:minute,line_no:line,
       quantity:Number(value),is_custom:line>0||!model().isDefault(direction,minute),confirmed_by:userId});
   }
   for(const e of reasonEdits){
     const stored=lines.find(x=>partKey(x)===e.key);
     if(!stored)throw Error('Dòng xe bổ sung không còn tồn tại; vui lòng tải lại.');
     if(!(who==='DH'||who==='ADMIN'||stored.created_by===userId))continue;
     const next=String(e.value??'').trim();
     if(next===String(stored.reason||'').trim())continue;
     if(!next)throw Error('Vui lòng ghi lý do của xe bổ sung '+clock(stored.departure_min)+'.');
     if(next.length>220)throw Error('Lý do thêm xe tối đa 220 ký tự.');
     reasons.push({direction:stored.direction,minute:stored.departure_min,line:stored.line_no,reason:next});
   }
   return {upserts,deletes,reasons};
 }
 function pendingDraft(wrap,who){
   const fields=[...wrap.querySelectorAll('input[data-v24-value]')].filter(x=>editable(who,x.dataset.v24Value));
   for(const el of fields){
     const key=el.closest('[data-v24-key]')?.dataset.v24Key;
     const saved=effectiveRows().find(x=>x.unit===el.dataset.v24Value&&partKey(x)===key);
     if(String(el.value||'').trim()!==String(saved?.quantity??''))return true;
   }
   return [...wrap.querySelectorAll('input[data-v28-reason]')].some(el=>{
     const old=lines.find(x=>partKey(x)===el.dataset.v28Reason)?.reason||'';
     return el.value.trim()!==old.trim();
   });
 }
 async function recordShuttleSave(who,date,rpc){
   if(!['ADMIN','DH','PVHK','KTS'].includes(who))return false;
   const result=await rpc('ops_zalo_shuttle_saved_v591',{p_date:date});
   if(result.error)throw Error('Số liệu xe đã lưu nhưng chưa ghi nhận hoàn tất Auto Zalo: '+result.error.message);
   return result.data===true;
 }
 async function saveAll(wrap,who){
   const date=currentDate();
   if(date!==activeDate)throw Error('Ngày xe đã thay đổi.');
   clearTimeout(timer);
   const ok=await flushPending();
   if(!ok||!await refresh()||loadedDate!==date||date!==currentDate())throw Error('Chưa xác nhận đồng bộ máy chủ. Dữ liệu chưa gửi vẫn được giữ trên máy.');
   await recordShuttleSave(who,date,(name,args)=>sb.rpc(name,args));
   message(wrap,'ĐÃ LƯU · Đã đồng bộ máy chủ');
   alert('Đã lưu và đồng bộ lên máy chủ.');
 }
 function hasDeleteData(values,dir,minute,line){
   return values.some(x=>x.direction===dir&&Number(x.departure_min)===Number(minute)&&(Number(line)===0||Number(x.line_no||0)===Number(line)));
 }
 function validDeleteConfirmation(value){return typeof value==='string'&&value.trim().normalize('NFC').toUpperCase()==='XÓA';}
 let busy=false;
 async function onClick(e){
   const b=e.target.closest('button');if(!b||busy)return;
   const wrap=e.currentTarget.querySelector('.v24-wrap');if(!wrap)return;
   const own=typeof unit==='undefined'?viewRole:unit;
   if(!allowedRoles.has(own))return;
   try{
     busy=true;b.disabled=true;
     if(b.hasAttribute('data-v24-save-all')){
       await saveAll(wrap,own);
     }else if(b.dataset.v27Delete){
       if(activeDate!==currentDate())throw Error('Ngày xe đã thay đổi. Vui lòng tải lại trước khi xóa.');
       if(!await flushPending())throw Error('Còn dữ liệu chưa đồng bộ; hãy kiểm tra trạng thái trước khi xóa.');
       const [dir,min,line]=b.dataset.v27Delete.split('|');
       const isMain=Number(line)===0;
       if(isMain&&model().isDefault(dir,Number(min)))throw Error('Không được xóa mốc xe cố định.');
       if(!assemble(effectiveRows(),lines).some(x=>partKey(x)===b.dataset.v27Delete))throw Error('Xe bổ sung không còn tồn tại. Vui lòng tải lại.');
       const label=(isMain?'mốc giờ tự thêm ':'dòng bổ sung ')+clock(Number(min))+(isMain?'':' số '+line);
       if(!['ADMIN','DH'].includes(own))throw Error('Chỉ ĐH hoặc ADMIN được xóa xe đã thêm.');
       const date=activeDate;
       const affected=rows.filter(x=>x.direction===dir&&Number(x.departure_min)===Number(min)&&(isMain||Number(x.line_no||0)===Number(line)));
       let confirmation=null;
       if(hasDeleteData(rows,dir,min,line)){
         const detail=affected.map(x=>x.unit+': '+x.quantity+' người').join(', ');
         const typed=prompt('XÓA '+label+'?\nĐã có dữ liệu: '+detail+'.\nSẽ xóa cả số liệu liên quan khỏi bảng và ảnh. Không thể hoàn tác trực tiếp.\nNhập XÓA để xác nhận:','');
         if(!validDeleteConfirmation(typed)){
           message(wrap,'Đã hủy xóa: chưa nhập đúng XÓA.',true);return;
         }
         confirmation='XÓA';
       }else if(!confirm('XÁC NHẬN XÓA '+label+'?\nChưa có số người xác nhận. Mốc xe sẽ biến mất khỏi bảng và ảnh xuất.'))return;
       if(date!==currentDate())throw Error('Ngày xe đã thay đổi. Vui lòng tải lại trước khi xóa.');
       const {error}=await sb.rpc('ops_remove_shuttle_addition',{
         p_date:date,p_direction:dir,p_minute:Number(min),p_line:Number(line),p_confirmation:confirmation
       });
       if(error){
         if(/SHUTTLE_DELETE_CONFIRMATION_REQUIRED/.test(error.message||'')){
           await refresh();
           throw Error('Xe đã có dữ liệu mới. Hãy bấm XÓA XE và nhập XÓA để xác nhận.');
         }
         if(/ONLY_DH_ADMIN/.test(error.message||''))throw Error('Chỉ ĐH hoặc ADMIN được xóa các giờ xe bổ sung.');
         throw Error(error.message);
       }
       await refresh();
       message(e.currentTarget.querySelector('.v24-wrap')||wrap,'Đã xóa '+label+' khỏi bảng và ảnh xuất PNG/PDF.');
     }else if(b.dataset.v24Custom){
       if(!await flushPending())throw Error('Còn dữ liệu chưa đồng bộ; hãy kiểm tra trạng thái trước khi thêm giờ xe.');
       const direction=b.dataset.v24Custom;
       const time=e.currentTarget.querySelector('[data-v24-time="'+direction+'"]')?.value;
       const next=!!e.currentTarget.querySelector('[data-v24-next="'+direction+'"]')?.checked;
       const minute=readMinute(time,next);
       if(minute===null)throw Error('Vui lòng chọn giờ hợp lệ.');
       const reason=(e.currentTarget.querySelector('[data-v28-custom-reason="'+direction+'"]')?.value||'').trim();
       if(!reason)throw Error('Vui lòng nhập lý do thêm giờ xe (ví dụ: xe hỗ trợ họp chuyên môn).');
       if(reason.length>220)throw Error('Lý do tối đa 220 ký tự.');
       const already=assemble(effectiveRows(),lines).some(x=>x.direction===direction&&x.departure_min===minute&&x.line_no===0);
       if(already)throw Error('Giờ xe này đã có trong bảng; vui lòng nhập tại dòng tương ứng.');
       const date=currentDate();
       if(date!==activeDate||loadedDate!==date)throw Error('Chưa đồng bộ đúng ngày xe.');
       const {data:created,error}=await sb.rpc('ops_add_shuttle_slot',{p_date:date,p_direction:direction,p_minute:minute,p_reason:reason});
       if(error)throw Error(error.message);
       if(created!==true){await refresh();throw Error('Giờ xe đã tồn tại. Kiểm tra lý do đã lưu, không ghi đè.');}
       await refresh();
       // Lead staff straight to the inserted row; do not leave the impression
       // that new times were appended at the end or require a manual reload.
       const inserted=e.currentTarget.querySelector('[data-v24-key="'+direction+'|'+minute+'|0"]');
       inserted?.scrollIntoView?.({behavior:'smooth',block:'center',inline:'nearest'});
       message(e.currentTarget.querySelector('.v24-wrap')||wrap,'Đã chèn '+clock(minute)+' đúng thứ tự giờ trong chiều '+model().directionLabel[direction]+'. Nhập số người tại dòng mới; hệ thống sẽ tự lưu.');
     }
   }catch(error){message(e.currentTarget.querySelector('.v24-wrap')||wrap,'Không lưu được: '+error.message,true)}
   finally{busy=false;b.disabled=false}
 }
 function onKeydown(e){
   if(e.key==='Enter'&&e.target.matches('input[data-v24-value], input[data-v28-reason]')){
     e.preventDefault();
     const inputs=[...e.currentTarget.querySelectorAll('input[data-v24-value], input[data-v28-reason]')].filter(n=>!n.disabled&&n.getClientRects().length);
     const next=inputs[inputs.indexOf(e.target)+1];
     if(next)next.focus();else e.currentTarget.querySelector('[data-v24-save-all]')?.focus();
   }
 }

 // Live provisional estimate; persistence is handled by the separate queue.
 function onQuantityInput(e){
   if(!e.target.matches('input[data-v24-value]'))return;
   const tr=e.target.closest('tr[data-v24-key]');
   const wrap=e.currentTarget.querySelector('.v24-wrap');
   if(!tr||!wrap)return;
   const key=tr.dataset.v24Key;
   const stored=assemble(model().qaItDefaults(activeDate,rows,lines),lines).find(x=>partKey(x)===key);
   if(!stored)return;
   const cells=[...tr.querySelectorAll('td.v24-cell')];
   const counts=cells.map((cell,i)=>{
     const field=cell.querySelector('input[data-v24-value]');
     if(!field)return stored.cells[i]?.quantity??null;
     const value=field.value.trim();
     return /^\d+$/.test(value)&&Number(value)<=500?Number(value):null;
   });
   const saved=stored.cells.map(v=>v?.quantity??null);
   const dirty=counts.some((v,i)=>v!==saved[i]);
   const plan=proposal(counts,stored.confirmed===V.length&&!dirty);
   const total=tr.querySelector('.v24-total');
   if(total){
     const main=total.querySelector('b');
     if(main)main.textContent=plan.people===null?'—':(plan.official?'':'~')+plan.people;
     const note=total.querySelector('small');
     if(note)note.textContent=plan.official?'':'Đủ '+plan.entered+'/4';
   }

 }
 function setUnit(role){
   viewRole=role;mount();show();refresh();void flushPending();
 }
 root.SagsShuttleGridV24={setUnit,refresh,show,_test:{recordShuttleSave,assemble,fieldOf,editable,classify,proposal,vehicleGuide,vehicleSuggestions,collectChanges,pendingDraft,makeGrid,hasDeleteData,validDeleteConfirmation}};
})(typeof window!=='undefined'?window:globalThis);