'use strict';
/* V3.00 – D+1 forecast workspace. Original auth, schedule import and report
 * engines remain the only data sources. One daily confirmation per unit.
 * No positive sufficiency verdict from missing staffing, cargo or GSE data. */
(function(root){
 const $=id=>document.getElementById(id);
 const H=s=>String(s??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
 const num=x=>x==null||String(x).trim()===''?null:/^\d+$/.test(String(x))?Number(x):NaN;
 const date=()=> $('day')?.value||'';
 const tomorrowVN=(now=Date.now())=>new Date(now+7*3600000+86400000).toISOString().slice(0,10);
 let viberSelectedDay='';
 const viberDay=()=>viberSelectedDay||tomorrowVN();
 function updateTetCountdown(){const el=$('shuttleTetCountdown');if(!el)return;const today=new Date(Date.now()+7*3600000).toISOString().slice(0,10);const days=Math.round((Date.parse('2027-02-06')-Date.parse(today))/86400000);el.textContent=days>0?'Còn '+days+' ngày đến Tết Đinh Mùi 2027':days===0?'Chúc mừng năm mới 2027':'Tết Đinh Mùi 2027';}

 const role=()=>typeof unit==='undefined'?'':unit;
 const user=()=>typeof me==='undefined'?null:me;
 const db=()=>typeof sb==='undefined'?null:sb;
 let radioManagePermission=false,radioManageUserId='',radioPermissionGeneration=0;
 function refreshRadioPermission(){
  const id=user()?.id,client=db(),generation=++radioPermissionGeneration;radioManageUserId=id||'';radioManagePermission=false;
  if(!id||!client?.rpc||role()==='RNS_ONLY')return;
  const apply=allowed=>{
   if(user()?.id!==id||generation!==radioPermissionGeneration)return;
   const changed=radioManagePermission!==allowed;radioManagePermission=allowed;
   if(!changed)return;
   const nav=$('v300Nav');if(nav)nav.innerHTML=navigationHTML();
   if(view==='home-dashboard'&&$('v300Page'))renderHome();
  };
  client.rpc('manager_radio_can_manage').then(({data,error})=>apply(!error&&data===true)).catch(()=>apply(false));
 }
 const allowed=u=>['DH','ADMIN'].includes(role())||role()===u||(u==='QA_IT'&&['QA','IT'].includes(role()));
 const tagUnit={DH:'Phòng Điều hành',KTS:'Phục vụ sân đỗ',PVHK:'Phục vụ hành khách',KHO:'Kho hàng',QA_IT:'QA / IT'};
 const staffRoles={
   DH:[['COORD','Điều phối / CO (nhóm công việc)']],
   KTS:[['KTS_OFFICE','Cán bộ Phòng'],['KTS_RAMP_TEAM','Đội PVSĐ'],['BAGGAGE','HLSĐ – nhân sự chính'],['KTS_HLSD_SKO','HLSĐ – SKO'],
     ['TERMINAL_BAGGAGE','HLNG – nhân sự chính'],['KTS_HLNG_SKO','HLNG – SKO'],['KTS_PVTT','Đội PVTT – nhân sự chính'],
     ['KTS_PVTT_TC','Đội PVTT – tăng cường (TC)'],['KTS_PVTT_SKO','Đội PVTT – SKO'],
     ['KTS_WORKSHOP_SC','Xưởng SC'],['GSE_DRIVER','Lái xe GSE (dữ liệu cũ)'],
     ['COBUS_DRIVER','Lái COBUS (dữ liệu cũ)'],['SKYONE_BAGGAGE','SKYONE chưa phân nhóm (dữ liệu cũ)']],
   PVHK:[['PVHK_OFFICE','Cán bộ Phòng'],['PVHK_DEPARTURE_TEAM','Đội PVHK đi'],['PVHK_ARRIVAL_TEAM','Đội PVHK đến'],
     ['GATE','Gate / reader (dữ liệu cũ)'],['BUSGATE','Bus gate (dữ liệu cũ)'],
     ['AIRCRAFT_BOARDING','Tại tàu (dữ liệu cũ)']],
   KHO:[['WAREHOUSE_CARGO','Nhân viên kho/hàng']],
   QA_IT:[]
 };
 // V3.29: one field registry drives inputs, previews and the final report.
 const noteFields=root.SagsUnitReportV329?.FIELDS||{
   DH:[['stand_notes','Thay đổi bãi/AOC'],['peak_priority','Ưu tiên điều hành'],['escalation','Kiến nghị']],
   KTS:[['rolling_support','Phối hợp tăng cường'],['gse_risk','GSE hạn chế']],
   PVHK:[['peak_staff','Bố trí quầy/gate'],['special_pax','Khách đặc biệt']],
   KHO:[['handover_priority','Ưu tiên bàn giao'],['cargo_bottleneck','Nguy cơ chậm']],
   QA_IT:[['weather_fod','An toàn đã xác nhận'],['open_capa','Tồn tại']]
 };
 const NAV=[
  ['home-dashboard','Trang chủ','layout-dashboard'],
  ['overview','Tổng quan','layout-dashboard'],
  ['sources','Lịch bay','calendar-days'],
  ['DH','Điều hành','headset'],
  ['KTS','Phục vụ sân đỗ','truck'],
  ['PVHK','Phục vụ hành khách','users'],
  ['KHO','Kho hàng','package'],
  ['QA_IT','QA / IT','shield-check'],
  ['analysis','Radar cao điểm','activity'],
  ['report','Báo cáo BTGĐ','file-text'],
  ['viber-report','Báo cáo Viber','image'],
  ['quick-shift-report','Báo cáo nhanh','clipboard'],
  ['night-report','Báo cáo đêm','file-text'],
  ['norms','Cấu hình định mức','settings-2'],
  ['shuttle','Xe giao ca','bus-front'],
  ['ereport','E-REPORT','clipboard'],
  ['work-roster','Lịch làm việc','calendar-days'],
  ['radio-custody','Ký nhận bộ đàm','radio'],
  ['data-storage','XUẤT – LƯU DỮ LIỆU','database'],
  ['read-sign','TRA CỨU VĂN BẢN','book'],
  ['admin','QUẢN TRỊ HỆ THỐNG','shield']
 ];
 const NAV_ICONS={"layout-dashboard":"<rect x=\"3\" y=\"3\" width=\"7\" height=\"9\" rx=\"1.5\"/><rect x=\"14\" y=\"3\" width=\"7\" height=\"5\" rx=\"1.5\"/><rect x=\"3\" y=\"16\" width=\"7\" height=\"5\" rx=\"1.5\"/><rect x=\"14\" y=\"12\" width=\"7\" height=\"9\" rx=\"1.5\"/>","calendar-days":"<rect x=\"3\" y=\"5\" width=\"18\" height=\"16\" rx=\"2\"/><path d=\"M16 3v4M8 3v4M3 10h18M8 14h2m4 0h2m-8 3h2\"/>","headset":"<path d=\"M3 14v-2a9 9 0 0 1 18 0v2m-18 0v3a2 2 0 0 0 2 2h2v-7H5a2 2 0 0 0-2 2Zm18 0v3a2 2 0 0 1-2 2h-2v-7h2a2 2 0 0 1 2 2ZM17 19c0 2-2 2-5 2\"/>","truck":"<path d=\"M2 5h13v13H2zM15 10h4l3 4v4h-7\"/><circle cx=\"6\" cy=\"19\" r=\"2\"/><circle cx=\"18\" cy=\"19\" r=\"2\"/>","users":"<circle cx=\"9\" cy=\"8\" r=\"3\"/><path d=\"M3 20v-2a6 6 0 0 1 12 0v2M16 5a3 3 0 0 1 0 6m2 3a5 5 0 0 1 3 4v2\"/>","package":"<path d=\"m12 3 9 5-9 5-9-5 9-5ZM3 8v9l9 5 9-5V8M12 13v9M7.5 5.5l9 5\"/>","shield-check":"<path d=\"m12 3 8 3v6c0 5-4 8-8 10-4-2-8-5-8-10V6l8-3Zm-4 9 3 3 5-6\"/>","activity":"<path d=\"M3 12h4l3-8 4 16 3-8h4\"/>","file-text":"<path d=\"M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M8 13h8m-8 4h8\"/>","settings-2":"<path d=\"M4 7h16M4 17h16\"/><circle cx=\"9\" cy=\"7\" r=\"3\"/><circle cx=\"15\" cy=\"17\" r=\"3\"/>","bus-front":"<rect x=\"4\" y=\"3\" width=\"16\" height=\"17\" rx=\"4\"/><path d=\"M4 11h16M7 20v2m10-2v2M8 15h.01M16 15h.01M9 7h6\"/>","database":"<ellipse cx=\"12\" cy=\"5\" rx=\"8\" ry=\"3\"/><path d=\"M4 5v14c0 4 16 4 16 0V5M4 12c0 4 16 4 16 0\"/>","shield":"<path d=\"m12 3 8 3v6c0 5-4 8-8 10-4-2-8-5-8-10V6l8-3Z\"/><path d=\"M12 8v5m0 3h.01\"/>","home":"<path d=\"m3 10 9-7 9 7v10H3zM9 20v-7h6v7\"/>","menu":"<rect x=\"4\" y=\"4\" width=\"6\" height=\"6\" rx=\"1\"/><rect x=\"14\" y=\"4\" width=\"6\" height=\"6\" rx=\"1\"/><rect x=\"4\" y=\"14\" width=\"6\" height=\"6\" rx=\"1\"/><rect x=\"14\" y=\"14\" width=\"6\" height=\"6\" rx=\"1\"/>","user":"<circle cx=\"12\" cy=\"8\" r=\"4\"/><path d=\"M4 21v-2a8 8 0 0 1 16 0v2\"/>","image":"<rect x=\"3\" y=\"3\" width=\"18\" height=\"18\" rx=\"2\"/><circle cx=\"8\" cy=\"8\" r=\"2\"/><path d=\"m3 17 5-5 4 4 4-6 5 6\"/>","clipboard":"<rect x=\"5\" y=\"5\" width=\"14\" height=\"17\" rx=\"2\"/><rect x=\"9\" y=\"2\" width=\"6\" height=\"5\" rx=\"1\"/><path d=\"M9 12h6m-6 5h6\"/>","book":"<path d=\"M12 5c-3-2-6-2-9-1v15c3-1 6-1 9 1 3-2 6-2 9-1V4c-3-1-6-1-9 1Zm0 0v15\"/>"};
 NAV_ICONS.radio='<rect x="7" y="6" width="10" height="15" rx="2"/><path d="M10 6V2m4 4V4M10 10h4m-4 3h4m-4 4h4"/>';
 const keyCode=n=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+(NAV_ICONS[n]||NAV_ICONS['file-text'])+'</svg>';
 const clock=n=>n==null?'—':String(Math.floor((n%1440)/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0')+(n>=1440?' (+1)':'');
 const zone=b=>[31,32,33,34,35,36,37,51,52,53,54,55].includes(Number(b))?'K1':
  Number(b)>=38&&Number(b)<=42?'K2':Number(b)>=56&&Number(b)<=71?'K3':'?';
 const MAIN_NAV=['report','analysis','viber-report','quick-shift-report','night-report','shuttle','ereport','radio-custody','work-roster','data-storage','read-sign','admin'];
 const RNS_NATIVE='./rns/native.js?v=2.20';
 const BTGD_ROUTES=['overview','sources','DH','KTS','PVHK','KHO','QA_IT','analysis','report','norms'];
 let renderedView='',mounted=false,view='home-dashboard',state=null,loading=false, saving=false,serial=0, initialized=false,stateDay='';
 const moduleCap=k=>typeof managerModuleCaps!=='undefined'&&managerModuleCaps===null?'none':role()==='ADMIN'?'legacy':(typeof managerModuleCaps==='undefined'?'legacy':managerModuleCaps[k]||'legacy');
 const canWriteModule=k=>!['none','view'].includes(moduleCap(k));
 let moduleRefresh=null;
 async function refreshModuleCaps(){
  if(typeof managerModuleCaps==='undefined'||!user()||!db()?.rpc||role()==='RNS_ONLY'||root.navigator?.onLine===false)return false;
  if(moduleRefresh)return moduleRefresh;const uid=user().id;
  moduleRefresh=(async()=>{
   let fresh=null, confirmedInactive=false, snapshot=null;
   try{const r=await db().rpc('manager_permission_snapshot_v407');
    if(!r.error){
     if(r.data===null)confirmedInactive=true;
     else if(r.data&&typeof r.data==='object'&&['ADMIN','DH','KTS','PVHK','KHO','QA','IT','VIEWER'].includes(r.data.unit)&&Array.isArray(r.data.permissions)&&r.data.permissions.every(k=>root.SagsReportPermissionsV406.all.includes(k))&&typeof r.data.can_cbtt==='boolean'){
      const caps=root.SagsReportPermissionsV406.validateCaps(r.data.caps);
      if(caps!==null){fresh=caps;snapshot=r.data;}
     }
    }
   }catch{}
   if(user()?.id!==uid)return false;
   const changed=JSON.stringify(fresh)!==JSON.stringify(managerModuleCaps)||!!snapshot&&(snapshot.unit!==role()||JSON.stringify(snapshot.permissions)!==JSON.stringify(managerReportPermissions)||(typeof managerCbttUid!=='undefined'&&snapshot.can_cbtt!==(managerCbttUid===uid)));
   managerModuleCaps=fresh;
   if(snapshot){
    unit=snapshot.unit;managerReportPermissions=snapshot.permissions;
    if(typeof managerCbttUid!=='undefined'){
     managerCbttUid=snapshot.can_cbtt?uid:null;
     if(!snapshot.can_cbtt)await root.SagsEreportV371?.clearCbtt?.(uid);
    }
   }
   if(confirmedInactive||snapshot&&(!snapshot.permissions.includes('ereport')||['none','view'].includes(fresh.ereport)))await root.SagsEreportV371?.revokeOfflineFor?.(uid);
   if(user()?.id!==uid)return false;
   if(changed){const nav=$('v300Nav');if(nav)nav.innerHTML=navigationHTML();}
   return changed;
  })().finally(()=>{moduleRefresh=null});
  return moduleRefresh;
 }
 function hasReport(k){
   if(!user())return false;
   if(moduleCap(k)==='none')return false;
   if(role()==='ADMIN')return true;
   const stored=typeof managerReportPermissions==='undefined'?null:managerReportPermissions;
   if(root.SagsReportPermissionsV406)return root.SagsReportPermissionsV406.has(role(),stored,k);
   // Only legacy fixture / older cached client may use the old role defaults.
   return ['report','analysis','shuttle'].includes(k)&&role()!=='RNS_ONLY'||['DH','ADMIN'].includes(role())&&['ereport','data-storage','quick-shift-report','viber-report'].includes(k);
 }
 function canOpen(k){
   if(k==='home-dashboard')return !!user();
   if(role()==='RNS_ONLY')return !!user()&&k==='read-sign';
   if(!user())return false;
   if(k==='no-access')return true;
   if(typeof managerModuleCaps!=='undefined'&&managerModuleCaps===null&&k!=='read-sign')return false;
   if(k==='work-roster')return moduleCap(k)!=='none';
   if(k==='radio-custody'&&moduleCap(k)==='none')return false;
   if(k==='radio-custody')return hasReport('ereport')||(radioManageUserId===user().id&&radioManagePermission);
   if(k==='admin')return role()==='ADMIN';
   if(k==='night-report')return ['DH','ADMIN'].includes(role())&&hasReport('quick-shift-report');
   if(k==='read-sign')return typeof managerRnsAllowed==='undefined'||managerRnsAllowed==null?true:managerRnsAllowed===true;
   if(['report','analysis','shuttle','ereport','data-storage','quick-shift-report','viber-report'].includes(k))return hasReport(k);
   if(k==='overview')return hasReport('report');
   if(!hasReport('report'))return false;
   if(k==='sources')return canWriteModule('report')&&['DH','ADMIN'].includes(role());
   if(k==='norms')return canWriteModule('report')&&['DH','ADMIN','KTS','PVHK','KHO'].includes(role());
   return canWriteModule('report')&&allowed(k);
 }
 function firstRoute(){return 'home-dashboard'}

 function status(m,isBad=false){
   const el=$('v300Status');if(el){el.textContent=m;el.dataset.bad=isBad?'1':'0';}
 }
 function showLoading(loadingNow){
   const el=$('v300Busy');if(el)el.hidden=!loadingNow;
 }
 function navigationHTML(){
   const button=([k,label,ico])=>'<button type="button" data-v300-route="'+k+'" aria-label="'+H(label)+'"><span class="v300-nav-icon">'+keyCode(ico)+'</span><span><strong>'+H(label)+'</strong></span></button>';
   const main=Object.fromEntries(NAV.map(x=>[x[0],x]));
   return ['home-dashboard',...MAIN_NAV.filter(canOpen)].map(k=>button(main[k])).join('');
 }
 function layout(){
   return '<div class="v300-shell"><aside class="v300-sidebar">'+
      '<div class="v407-bottom-nav" aria-label="Điều hướng di động"><button type="button" data-v300-route="home-dashboard" class="v407-home"><span aria-hidden="true">'+keyCode('home')+'</span>Trang chủ</button><button type="button" class="v348-mobile-menu" data-v300-command="mobile-menu" aria-controls="v300Nav" aria-expanded="false"><span aria-hidden="true">'+keyCode('menu')+'</span>Nghiệp vụ<span id="v401MobileRoute" class="v407-sr-only" aria-hidden="true"></span></button><button type="button" data-v300-command="account-menu"><span aria-hidden="true">'+keyCode('user')+'</span>Tài khoản</button></div><nav id="v300Nav" aria-label="Các nhóm nghiệp vụ">'+navigationHTML()+
      '</nav><div class="v300-side-bottom"><b id="v300Version">'+(typeof APP_VERSION==='string'?H(APP_VERSION):'—')+'</b></div></aside>'+
      '<div class="v300-main"><div class="v300-top"><div>'+
      '<h1 id="v300Heading">Tổng quan ngày khai thác</h1></div>'+
      '<div class="v300-tools"><div id="v300DaySlot"></div><button type="button" data-v300-command="refresh" class="v300-outline">↻ Đồng bộ</button></div></div>'+
 '<div id="v370ReportNav" class="v370-report-nav" hidden></div><div id="v300Busy" class="v300-loading" hidden>Đang đồng bộ…</div>'+
      '<div id="v300Page"></div><div id="v368QuickHost" hidden style="display:none"></div><div id="v300LegacyDock" hidden inert aria-hidden="true" style="display:none!important"></div><div class="v300-foot"><span id="v300Status" role="status" aria-live="polite"></span>'+
      '</div></div></div>';
 }
 function mount(){
   if(!user()||!db())return false;
   if(!mounted||!$('v300Root')){
     const app=$('app');if(!app)return false;
     const rootNode=document.createElement('div');rootNode.id='v300Root';
     rootNode.innerHTML=layout();app.prepend(rootNode);

     const toolbar=$('managerCompat')?.querySelector(':scope > .panel.row.space');
     if(toolbar){$('v300DaySlot').appendChild(toolbar);}
     rootNode.addEventListener('click',handleClick);
     rootNode.addEventListener('keydown',event=>{
       if(event.key==='Escape'&&rootNode.classList.contains('v348-menu-open')&&!event.defaultPrevented){
         event.preventDefault();
         closeMobileMenu(true);
       }
     });
     rootNode.addEventListener('click',event=>{
       if(!event.target.closest('#v300Nav,.v348-mobile-menu'))closeMobileMenu(false);
     },true);
     rootNode.addEventListener('focusout',event=>{
       if(event.relatedTarget&&!event.relatedTarget.closest('#v300Nav,.v348-mobile-menu'))closeMobileMenu(false);
     });
     rootNode.addEventListener('input',event=>{
       if(event.target.closest('[data-v320-cargo-side]'))updateCargoTotals();
       if(event.target.closest('#v300Page'))updateUnitPreview();
     });
     rootNode.addEventListener('change',event=>{
       if(event.target.closest('[data-v320-cargo-side]'))updateCargoTotals();
       if(event.target.matches('[data-v329-issue-picker]'))loadIssueEditor(event.target.value);
       if(event.target.closest('#v300Page'))updateUnitPreview();
     });
     mounted=true;
     $('day')?.addEventListener('change',()=>{managerRememberDate();draftReset();refresh()});
   }
   // Clear the previous account's delegated radio grant before building either navigation surface.
   refreshRadioPermission();
   $('v300Nav').innerHTML=navigationHTML();
   // Restore the full-width workspace on every login, not only initial mount.
   document.body.classList.add('v300-ready');

   view='home-dashboard';viberSelectedDay='';
   if(location.hash==='#shuttle'&&canOpen('shuttle')){view='shuttle';if($('shuttleServiceDate'))$('shuttleServiceDate').value=tomorrowVN();}
   if(location.hash==='#quick-shift-report'&&canOpen('quick-shift-report'))view='quick-shift-report';
   if(location.hash==='#read-sign'&&canOpen('read-sign'))view='read-sign';
   if(location.hash==='#data-storage'&&canOpen('data-storage'))view='data-storage';
   if(location.hash==='#admin'&&canOpen('admin'))view='admin';
   if(!canOpen(view))view=firstRoute();
   root.SagsEreportV371?.start();
   // Native tools are usable even while forecast data is loading; no old shell fallback.
   if(['home-dashboard','shuttle','sources','norms','admin','quick-shift-report','viber-report','night-report','ereport','data-storage','read-sign','radio-custody','work-roster','no-access'].includes(view)){render();}
   else if(state&&stateDay===date())render();
   else $('v300Page').innerHTML=wrapPanel('Đang đồng bộ dữ liệu','<p class="v300-empty">Bấm Đồng bộ nếu chưa có dữ liệu.</p>');
   refresh();return true;
 }
 function draftReset(){parkNative();const node=$('v300Page');if(node)node.innerHTML='';state=null;stateDay='';}
 function wrapPanel(title,content,extra=''){
   return '<section class="v300-card '+extra+'"><div class="v300-card-head"><div><h2>'+title+'</h2></div></div>'+content+'</section>';
 }
 function smallState(s){
  if(s==='CONFIRMED')return '<span class="v300-chip ok">Đã xác nhận</span>';
  if(s==='DRAFT')return '<span class="v300-chip pending">Nháp</span>';
  return '<span class="v300-chip neutral">Chưa xác nhận</span>';
 }
 function getUnitPlan(u){return (state?.plans||[]).find(x=>x.unit===u)||null;}
 function getStaff(u,code,sh){return (state?.staff||[]).find(x=>x.unit===u&&x.role_code===code&&x.shift===sh&&x.confirmed_at);}
 function getFlights(){return state?.snap2?.payload?.flights||state?.snap1?.payload?.flights||state?.flights||[];}
 function dataRows(){return state?.snap2?.payload?.source_detail?.departures||state?.snap1?.payload?.source_detail?.departures||[];}
 const numKnown=x=>x!==''&&x!=null&&Number.isFinite(Number(x));
 function forecast(){
   const pairs=getFlights(),records=[],service=root.SagsOpsForecastV219?.serviceM;
   const groups=new Map();
   for(let start=0;start<1800;start+=30){
     const active=pairs.filter(p=>{
       const dur=service?.(p),sta=p.sta_min,std=p.std_min;
       if(p.ferry||!Number.isFinite(sta)||dur==null)return false;
       const end=Math.min(sta+dur,Number.isFinite(std)?std:Infinity);
       return start<end&&start+30>sta;
     });
     if(active.length<2)continue;
     const area=active.filter(x=>['K2','K3'].includes(zone(x.bay)));
     const tight=active.filter(x=>Number.isFinite(x.std_min)&&Number.isFinite(x.sta_min)&&x.std_min-x.sta_min<=35);
     const unknown=active.filter(x=>x.bay==null);
     const score=active.length+area.length+(tight.length?2:0);
     records.push({start,active,area,tight,unknown,score,slot:clock(start)+'–'+clock(start+30)});
   }
   const byRank=records.sort((a,b)=>b.score-a.score||a.start-b.start);
   const winners=[];
   for(const rec of byRank){
     if(winners.every(x=>Math.abs(x.start-rec.start)>=60)){winners.push(rec);if(winners.length===3)break}
   }
   return {pairs,critical:winners,total:records.length};
 }

 function aircraftGroup(f){
   const s=String(f.aircraft_type||'').toUpperCase().replace(/\s/g,'');
   if(/A3(30|40|50|80)|B?7(47|67|77|87)/.test(s))return 'WIDE';
   if(/A(318|319|320|321|220)|B?7(17|27|37|57)|ATR|AT[47]|E(170|175|190|195)|DH8|DHC|C919/.test(s))return 'NARROW';
   return null;
 }
 function confirmedStaff(u,code,t){
   const rows=(state.staff||[]).filter(x=>x.unit===u&&x.role_code===code&&x.confirmed_at&&
     Number.isFinite(Number(x.quantity))&&Number(x.start_min)<=t&&Number(x.end_min)>=t+30);
   return rows.length?rows.reduce((sum,x)=>sum+Number(x.quantity),0):null;
 }
 function deficits(forecastData){
   const saved=(state.minimumNorms||[]).filter(x=>x.confirmed_by);
   const norms=new Map(saved.map(x=>[x.airline+'|'+x.aircraft_group+'|'+x.unit,x.norm||{}]));
   const out=[];
   const count=(x,k)=>Number.isInteger(x?.[k])&&x[k]>=0?x[k]:null;
   for(const w of forecastData.critical){
     const required={DH:{COORD:0},KTS:{BAGGAGE:0,GSE_DRIVER:0}},all={DH:true,KTS:true};
     for(const f of w.active){
       const a=String(f.airline||f.carrier||'').toUpperCase()||
         (String(f.departure||f.arrival||'').replace(/^##/,'').match(/^([A-Z0-9]{2})(?=\d)/)||[])[1];
       const group=aircraftGroup(f);
       if(!a||!group){all.DH=false;all.KTS=false;continue;}
       const dh=norms.get(a+'|'+group+'|DH'),kts=norms.get(a+'|'+group+'|KTS');
       const co=count(dh,'co_loading');
       if(co==null)all.DH=false;else required.DH.COORD+=co;
       const hold=count(kts,'hold_workers'),ground=count(kts,'ground_workers'),
         tractor=count(kts,'tractor_driver'),belt=count(kts,'belt_driver');
       if([hold,ground,tractor,belt].some(x=>x==null))all.KTS=false;
       else{required.KTS.BAGGAGE+=hold+ground;required.KTS.GSE_DRIVER+=tractor+belt;}
     }
     for(const u of ['DH','KTS']){
       if(!all[u])continue;
       const shortages=[];
       for(const [code,need] of Object.entries(required[u])){
         const available=confirmedStaff(u,code,w.start);
         if(need>0&&available!=null&&available<need){
           const label={COORD:'CO kiêm Loading',BAGGAGE:'Bốc xếp',GSE_DRIVER:'Lái GSE'}[code];
           shortages.push(label+' cần '+need+', có '+available+', thiếu '+(need-available));
         }
       }
       if(shortages.length)out.push({type:'shortage',unit:tagUnit[u],
         title:w.slot+' · Nhân lực có nguy cơ thiếu',
         desc:shortages.join('; ')+'. Tính theo '+w.active.length+' cặp đang phục vụ và định mức đã xác nhận.',
         action:u==='DH'?'Cán bộ trực chủ động rà soát phân công CO, đề xuất tăng cường người đủ năng định từ ca khác hoặc trực tiếp hỗ trợ theo điều kiện, phê duyệt.':
           'PVSĐ bố trí lại tổ phục vụ, tập kết nhân lực trước giờ tàu lăn và đề xuất bổ sung người đủ năng định.',
         weight:15});
     }
   }
   return out;
 }
 function highlights(){
   if(!state)return [];
   const list=[],f=forecast(),issues=(state.issues||[]).filter(x=>x.issue_status!=='RETURNED'),
      dep=dataRows(),cargo=state.cargo||[];
   for(const win of f.critical){
     const ids=win.active.map(x=>x.departure||x.arrival).filter(Boolean).slice(0,5).join(', ');
     let risk=win.active.length+' cặp phục vụ chồng lấn ('+ids+').';
     if(win.area.length)risk+=' '+win.area.length+' cặp ở khu bãi 2–3; lưu ý khả năng dừng chờ đường công vụ.';
     if(win.tight.length)risk+=' Có '+win.tight.length+' cặp quay đầu sát.';
     list.push({type:'peak',unit:'ĐH · PVSĐ · PVHK',title:win.slot+' · Cao điểm',
       desc:risk,action:win.area.length?
       'PVSĐ chủ động chuẩn bị người, thiết bị trước khi tàu lăn và phối hợp ATC về thứ tự tàu, phép qua đường công vụ theo quy trình. PVHK bố trí nhân sự quầy check-in, cửa boarding và đón, tiễn tại tàu bay theo từng chuyến. ĐH theo dõi các chuyến ưu tiên.':
       'ĐH xác định các chuyến quay đầu ngắn cần ưu tiên; PVSĐ tập kết người, thiết bị đúng bãi. PVHK rà soát nhân sự làm thủ tục ở quầy check-in, cửa boarding và điểm đón, tiễn tại tàu bay theo các chuyến chồng giờ; chỉ điều người khi công đoạn trước đã hoàn tất.',
       weight:win.score});
   }
   list.push(...deficits(f));
   if(issues.length)list.push({type:'gse',unit:'PVSĐ',title:'Thiết bị hạn chế',
     desc:issues.length+' thiết bị đang báo hỏng/hạn chế: '+issues.slice(0,3).map(x=>x.equipment_id).join(', ')+'.',
     action:'PVSĐ xác nhận xe thay thế khả dụng trước cao điểm; không tính xe đang sửa vào nguồn lực.',weight:6});
   const packed=cargo.filter(x=>numKnown(x.cargo_kg)&&Number(x.cargo_kg)>0);
   const booked=packed.filter(x=>f.pairs.some(p=>p.departure===x.flight_no));
   const shortCargo=booked.filter(x=>{
     const p=f.pairs.find(z=>z.departure===x.flight_no);
     return p&&Number.isFinite(p.std_min)&&Number.isFinite(p.sta_min)&&p.std_min-p.sta_min<=45;
   });
   if(shortCargo.length)list.push({type:'cargo',unit:'Kho · PVSĐ',title:'Hàng đi trên chuyến quay đầu sát',
     desc:shortCargo.slice(0,4).map(x=>x.flight_no+' '+x.cargo_kg+' kg').join(', ')+'.',
     action:'Kho xác nhận thời gian sẵn sàng theo booking; PVSĐ bố trí nhân lực và xe phù hợp trước thời điểm phục vụ, theo thỏa thuận áp dụng.',weight:7});
   const missing=Object.entries(tagUnit).filter(([u])=>!getUnitPlan(u)||getUnitPlan(u).status!=='CONFIRMED').map(([u])=>tagUnit[u]);
   if(missing.length)list.push({type:'pending',unit:'ĐH',title:'Chưa đủ xác nhận các phòng',
     desc:'Chưa có dữ liệu xác nhận ngày '+date()+': '+missing.join(', ')+'.',
     action:'Phòng Điều hành đề nghị cập nhật nội dung có ảnh hưởng; không kết luận thiếu/đủ nhân sự hoặc thiết bị khi thiếu nguồn.',weight:1});
   return list.sort((a,b)=>b.weight-a.weight).slice(0,5);
 }
 function renderOverview(){
   const rev=state?.snap2?'Lần 2 có bãi đỗ':state?.snap1?'Lần 1 đã lưu':'Chưa có lịch';
   const fl=getFlights(),needed=highlights();
   const statusCount=Object.keys(tagUnit).filter(x=>getUnitPlan(x)?.status==='CONFIRMED').length;
   const stats='<div class="v300-stats">'+[
    ['LỊCH BAY',fl.length?fl.length+' cặp':'Chờ nguồn',rev],
    ['NGUY CƠ ƯU TIÊN',needed.filter(x=>x.type!=='pending').length+' nhóm','Tự tính từ lịch đã lưu'],
    ['PHÒNG XÁC NHẬN',statusCount+'/5','Không tự dùng dữ liệu ca trước'],
    ['BÁO CÁO',state?.snap2?'Lần 2':state?.snap1?'Lần 1':'Chưa có','Giữ đúng mẫu hiện hành']
   ].map(x=>'<div class="v300-stat"><span>'+x[0]+'</span><strong>'+H(x[1])+'</strong><small>'+H(x[2])+'</small></div>').join('')+'</div>';
   const cards=needed.length?needed.slice(0,4).map(x=>'<article class="v300-alert"><div><strong>'+H(x.title)+'</strong><small>'+H(x.unit)+'</small>'+
     '<p>'+H(x.desc)+'</p><div class="v300-action-note">'+H(x.action)+'</div></div></article>').join(''):
     '<p class="v300-empty">Chưa có nguy cơ đủ căn cứ để hiển thị. Cần tải lịch và xác nhận dữ liệu các phòng.</p>';
   $('v300Page').innerHTML=stats+wrapPanel('Điểm cần chủ động chuẩn bị',cards)+
    wrapPanel('Quy trình nhanh', '<div class="v300-steps">'+
    [['1','Lịch bay','Lần 1 là nền; Lần 2 cập nhật bãi.','sources'],['2','Các phòng','Nhập nguồn lực và ngoại lệ.','KTS'],
     ['3','Phân tích','Tìm điểm nghẽn trước ca.','analysis'],['4','Báo cáo','Duyệt và xuất theo form gốc.','report']].map(x=>
     '<button data-v300-route="'+x[3]+'" class="v300-step" '+(!canOpen(x[3])?'disabled':'')+'><b>'+x[0]+'</b>'+
     '<span><strong>'+x[1]+'</strong><small>'+x[2]+'</small></span><span>↗</span></button>').join('')+'</div>')+
    '<div class="v300-cta"><div><strong>Hoàn thiện dự báo D+1</strong><span>Kiểm tra những nguy cơ đã có căn cứ rồi phát hành báo cáo.</span></div>'+
    '<button class="v300-cta-btn" data-v300-route="report">XEM BÁO CÁO TGĐ →</button></div>';
 }
 // Read-only compact confirmation view. The underlying 5 role fields are
 // preserved and can always be reopened for corrections; nothing is re-summed
 // in this display to avoid counting shared duties twice.
 function savedTeamSummary(u){
   const plan=getUnitPlan(u),details=plan?.status==='CONFIRMED'?plan.details||{}:{};
   const count=(code,shift)=>getStaff(u,code,shift)?.quantity??null;
   const groups=u==='KTS'?[
     ['PVSĐ',details.pvb_morning??null,details.pvb_night??null],
     ['PVHLNG',count('TERMINAL_BAGGAGE','SÁNG'),count('TERMINAL_BAGGAGE','ĐÊM')],
     ['BỐC XẾP PVSĐ',count('BAGGAGE','SÁNG'),count('BAGGAGE','ĐÊM')],
     ['SKYONE',count('SKYONE_BAGGAGE','SÁNG'),count('SKYONE_BAGGAGE','ĐÊM')]
   ]:[
     ['Đội đến',count('PVHK_ARRIVAL_TEAM','SÁNG'),count('PVHK_ARRIVAL_TEAM','ĐÊM')],
     ['Đội đi',count('PVHK_DEPARTURE_TEAM','SÁNG'),count('PVHK_DEPARTURE_TEAM','ĐÊM')]
   ];
   const label=u==='KTS'?'PVSĐ':'PVHK';
   const show=x=>x==null||String(x).trim()===''?'CHỜ XÁC NHẬN':H(x)+' người';
   return '<div class="v317-pvsd-one-cell v318-shift-summary" role="group" aria-label="Quân số '+label+' theo ca">'+
     [['CA SÁNG',1],['CA TỐI',2]].map(([name,col])=>
       '<div class="v318-shift-cell" data-v318-shift="'+(col===1?'SÁNG':'ĐÊM')+'">'+
         '<strong>'+name+'</strong><div>'+
           groups.map(x=>'<span class="v318-shift-count"><b>'+H(x[0])+':</b> '+show(x[col])+'</span>').join(' · ')+
         '</div></div>').join('')+
     '<small>'+(u==='KTS'?'PVSĐ là tổng phòng đã xác nhận; các nhóm còn lại không cộng thêm vào tổng.':
       'Đội đến và đội đi hiển thị riêng trong mỗi ca, không cộng trùng số người.')+'</small></div>';
 }
 function pvsdSavedSummary(){return savedTeamSummary('KTS');}
 function pvhkSavedSummary(){return savedTeamSummary('PVHK');}
 function structuredStaffInputs(u){
   const schema=root.SagsStaffRosterV320?.TEAMS?.[u];
   if(!schema)return '';
   const defined=new Set(schema.flatMap(group=>group.parts.map(part=>part[0])));
   const extra=(staffRoles[u]||[]).filter(([code])=>!defined.has(code));
   const heading=u==='PVHK'?'PVHK – QUÂN SỐ THEO ĐỘI':'PVSĐ – QUÂN SỐ THEO BỘ PHẬN';
   const shiftColumn=(shift,label)=>'<section class="v320-shift-card" aria-label="'+label+'">'+
     '<h3>'+label+'</h3><div class="v320-shift-rows">'+schema.map(group=>
       '<div class="v320-staff-group"><strong>'+H(group.label)+'</strong><div class="v320-staff-parts">'+
       group.parts.map(([code,type])=>
         '<label><span>'+H(type==='Chính'?'Số người':type)+'</span>'+
         '<input type="number" min="0" max="9999" inputmode="numeric" '+
           'aria-label="'+H(group.label+' '+(type==='Chính'?'nhân sự chính':type)+' '+label)+'" '+
           'data-v300-staff="'+H(code)+'|'+shift+'" '+
           'value="'+H(getStaff(u,code,shift)?.quantity??'')+'" placeholder="—"></label>'
       ).join('')+'</div></div>').join('')+'</div></section>';
   const extraHtml=extra.length?'<details class="v300-details v320-legacy-staff">'+
     '<summary>Các nhóm nhập theo cấu trúc cũ / bổ sung ('+extra.length+') – mở khi cần</summary>'+
     '<p class="v300-hint">Dữ liệu SKYONE tổng của bản trước không tự chia vào HLSĐ, HLNG hoặc PVTT. Chỉ nhập vào ô SKO mới khi đã xác nhận đúng bộ phận.</p>'+
     '<div class="v300-table-wrap"><table class="v300-table"><thead><tr><th>Nhóm cũ</th><th>Ca sáng</th><th>Ca tối</th></tr></thead><tbody>'+
     extra.map(([code,txt])=>'<tr><th>'+H(txt)+'</th>'+
       ['SÁNG','ĐÊM'].map(shift=>'<td><input type="number" min="0" max="9999" '+
         'aria-label="'+H(txt+' '+shift)+'" data-v300-staff="'+H(code)+'|'+shift+'" '+
         'value="'+H(getStaff(u,code,shift)?.quantity??'')+'" placeholder="—"></td>').join('')+'</tr>').join('')+
     '</tbody></table></div></details>':'';
   return wrapPanel('01 · '+heading,
     '<div class="v320-roster-grid">'+shiftColumn('SÁNG','CA SÁNG')+shiftColumn('ĐÊM','CA TỐI')+'</div>'+
     '<p class="v300-hint">SKO = SKYONE, TC = nhân sự tăng cường. Nhập riêng cho từng bộ phận; không cộng trùng hoặc suy đoán số người từ nhóm khác.</p>'+
     extraHtml+
     '<div class="v300-secondary-row"><button type="button" data-v300-command="copy-previous" data-unit="'+u+'">↶ Tham khảo hôm trước</button><span>Chỉ sao chép vào ô đang trống; kiểm tra lại trước khi lưu</span></div>');
 }
 function roleInputs(u){
   const roles=staffRoles[u]||[];
   if(!roles.length)return '';
   if(['PVHK','KTS'].includes(u)&&root.SagsStaffRosterV320)return structuredStaffInputs(u);
   const primary={DH:['COORD'],KTS:['BAGGAGE','GSE_DRIVER'],PVHK:['PVHK_ARRIVAL_TEAM','PVHK_DEPARTURE_TEAM'],KHO:['WAREHOUSE_CARGO']}[u]||[];
   const rows=items=>items.map(([code,label])=>'<tr><th scope="row">'+H(label)+'</th>'+
     ['SÁNG','ĐÊM'].map(shift=>'<td><input type="number" min="0" max="9999" inputmode="numeric" aria-label="'+H(label)+' ca '+shift+'" data-v300-staff="'+H(code)+'|'+shift+'" value="'+H(getStaff(u,code,shift)?.quantity??'')+'" placeholder="—"></td>').join('')+'</tr>').join('');
   const table=items=>'<div class="v300-table-wrap"><table class="v300-table"><thead><tr><th>Nhóm nhân sự</th><th>Ca sáng</th><th>Ca đêm</th></tr></thead><tbody>'+rows(items)+'</tbody></table></div>';
   const main=roles.filter(x=>primary.includes(x[0])),other=roles.filter(x=>!primary.includes(x[0]));
   const hasSaved=roles.some(([code])=>['SÁNG','ĐÊM'].some(sh=>getStaff(u,code,sh)));
   if(u==='DH'){
     const plan=getUnitPlan('DH'),d=plan?.details||{};
     const saved=(v)=>v==null||String(v).trim()===''?'CHỜ XÁC NHẬN':H(v)+' người';
     const summary='<div class="v318-shift-summary v319-dh-total">'+
       [['CA SÁNG','morning'],['CA TỐI','night']].map(([name,k])=>
         '<label class="v318-shift-cell"><strong>'+name+' · NHÂN SỰ PHÒNG ĐH</strong>'+
           '<input data-v319-dh-total="'+k+'" type="number" min="0" max="9999" inputmode="numeric" '+
             'aria-label="Tổng nhân sự Phòng ĐH '+name+'" placeholder="Nhập tổng nhân sự phòng" '+
             'value="'+H(d['pvb_'+k]??'')+'"><small>Đã lưu: '+saved(d['pvb_'+k])+'</small></label>'
       ).join('')+'</div>';
     return wrapPanel('01 · NHÂN SỰ PHÒNG ĐIỀU HÀNH',
       summary+
       '<details class="v300-details v319-dh-role"><summary>Phân bổ chi tiết (tùy chọn) · Điều phối/CO</summary>'+
         table(roles)+'</details>'+
       '<div class="v300-secondary-row"><button type="button" data-v300-command="copy-previous" data-unit="DH">↶ Tham khảo hôm trước</button>'+
         '</div>'+
       '<p class="v300-hint">Quân số Phòng ĐH nhập riêng, không tự lấy từ số Điều phối; bỏ trống = chưa xác nhận, 0 = đã xác nhận không có.</p>');
   }
   const inputs=['KTS','PVHK'].includes(u)?
     (u==='KTS'?pvsdSavedSummary():pvhkSavedSummary())+
     '<details class="v300-details v317-pvsd-edit v318-team-edit" '+(!hasSaved?'open':'')+'><summary>NHẬP / CHỈNH SỬA QUÂN SỐ CHI TIẾT</summary>'+
     table(main)+(other.length?'<div class="v317-pvsd-extra">'+table(other)+'</div>':'')+'</details>':
     table(main)+(other.length?'<details class="v300-details v311-advanced"><summary>Nhóm nhân sự bổ sung ('+other.length+') · chỉ mở khi cần</summary>'+table(other)+'</details>':'');
   return wrapPanel(u==='KHO'?'02 · Nhân sự kho theo ca':'01 · Quân số theo ca',
     inputs+
     '<div class="v300-secondary-row"><button type="button" data-v300-command="copy-previous" data-unit="'+u+'">↶ Tham khảo hôm trước</button></div>'+
     '<p class="v300-hint">Ô trống = chưa xác nhận · 0 = xác nhận không có người · Không cộng trùng nhân sự kiêm nhiệm.</p>');
 }
 function cargoEntryRow(x={},side='departure'){
   const minute=x.ready_by_min,hasSaved=x.cargo_kg!=null&&x.flight_no;
   const weight=hasSaved?Number(x.cargo_kg):null;
   // Existing kg stay mathematically equivalent; large confirmed bookings show
   // tonnes for ease of reading (e.g. 2500 kg → 2.5 tấn).
   const unit=hasSaved&&weight>=1000?'TAN':hasSaved?'KG':side==='departure'?'TAN':'KG';
   const amount=hasSaved?(unit==='TAN'?weight/1000:weight):'';
   const ready=minute==null?'':String(Math.floor((Number(minute)%1440)/60)).padStart(2,'0')+
      ':'+String(Number(minute)%60).padStart(2,'0');
   const title=side==='departure'?'đi':'đến';
   return '<tr data-v300-cargo-row data-v320-cargo-side="'+side+'"'+
     (x.id?' data-v300-cargo-id="'+H(x.id)+'"':'')+'>'+
     '<td><input data-v300-cargo="flight" aria-label="Chuyến bay '+title+'" '+
       'list="v320CargoFlights'+side+'" maxlength="20" placeholder="Số chuyến" value="'+H(x.flight_no||'')+'"></td>'+
     '<td><input data-v300-cargo="kg" aria-label="Trọng lượng booking chuyến '+title+'" '+
       'inputmode="decimal" type="number" min="0" step="any" placeholder="0" value="'+H(amount)+'"></td>'+
     '<td><select data-v300-cargo="unit" aria-label="Đơn vị trọng lượng booking">'+
       '<option value="KG" '+(unit==='KG'?'selected':'')+'>KG</option>'+
       '<option value="TAN" '+(unit==='TAN'?'selected':'')+'>TẤN</option></select></td>'+
     '<td><input data-v300-cargo="pcs" type="number" min="0" step="1" '+
       'aria-label="Số kiện (tùy chọn)" placeholder="—" value="'+H(x.cargo_pcs??'')+'"></td>'+
     '<td><input data-v300-cargo="ready" aria-label="Hàng sẵn sàng (tùy chọn)" '+
       'type="time" value="'+H(ready)+'"></td>'+
     '<td class="v327-delete-cell"><button type="button" class="v327-delete-booking" data-v300-command="delete-cargo" '+
       'aria-label="Xóa booking chuyến '+H(x.flight_no||'đang nhập')+'">XÓA</button></td></tr>';
 }
 function cargoUnitTables(){
   const model=root.SagsCargoBookingV320;
   const pairs=getFlights(),detail=state?.snap2?.payload?.source_detail||
     state?.snap1?.payload?.source_detail||{};
   const split=model?.split((state?.cargo||[]).filter(x=>x.flight_no),pairs,detail)||
     {departure:[],arrival:[],unmatched:[]};
   const flightList=(side)=>[...new Set([
     ...pairs.map(x=>side==='departure'?x.departure:x.arrival),
     ...(detail[side==='departure'?'departures':'arrivals']||[]).map(x=>x.no||x.flight_no)
   ].filter(Boolean))].map(x=>'<option value="'+H(model.normalize(x))+'"></option>').join('');
   const table=(side,label)=>'<section class="v320-cargo-panel" data-v320-booking-panel="'+side+'">'+
     '<h3>'+label+'</h3><datalist id="v320CargoFlights'+side+'">'+flightList(side)+'</datalist>'+
     '<div class="v300-table-wrap v320-cargo-scroll"><table class="v300-table v320-cargo-table">'+
     '<thead><tr><th>Chuyến bay</th><th>Booking</th><th>Đơn vị</th><th>PCS</th><th>Sẵn sàng</th><th>Thao tác</th></tr></thead>'+
     '<tbody id="v320CargoBody'+side+'">'+
        split[side].map(x=>cargoEntryRow(x,side)).join('')+cargoEntryRow({},side)+
     '</tbody><tfoot><tr><th>TỔNG</th><td colspan="5"><strong data-v320-cargo-total="'+side+'">'+
       H(model.formattedTotal(model.total(split[side])))+'</strong></td></tr></tfoot></table></div>'+
     '<button type="button" class="v311-add" data-v300-command="add-cargo" data-side="'+side+
       '">+ THÊM CHUYẾN '+(side==='departure'?'ĐI':'ĐẾN')+'</button></section>';
   const others=split.unmatched.length?
     '<details class="v300-details v320-cargo-unmatched" data-v327-unmatched><summary>'+
       split.unmatched.length+' booking chưa khớp chuyến đi/đến trong lịch hiện tại</summary>'+
       '<p class="v300-hint">Không tự coi các dòng này là chuyến đi hoặc đến. Có thể xóa riêng booking nhập sai mà không ảnh hưởng chuyến khác.</p>'+
       split.unmatched.map(x=>'<div class="v327-orphan-row" data-v327-orphan-row><span>'+
         H(x.flight_no)+': '+H(model.formattedTotal(Number(x.cargo_kg||0)))+'</span>'+
         '<button type="button" class="v327-delete-booking" data-v300-command="delete-cargo" '+
           'data-v300-cargo-id="'+H(x.id)+'">XÓA BOOKING</button></div>').join('')+'</details>':'';
   return wrapPanel('01 · BOOKING HÀNG HÓA – CHUYẾN ĐI VÀ CHUYẾN ĐẾN',
     '<p class="v300-hint">Ví dụ: 2.5 TẤN = 2.500 KG; 500 KG = 0,5 TẤN. Tổng tự động quy đổi. Không nhập số 2.5 dưới đơn vị KG nếu thực tế là 2,5 tấn.</p>'+
     '<div class="v320-cargo-layout">'+table('departure','CHUYẾN BAY ĐI')+
       table('arrival','CHUYẾN BAY ĐẾN')+'</div>'+others+
     '<p class="v300-hint">Nhấn XÓA ở dòng vừa nhập để bỏ dòng chưa lưu. Với booking đã lưu, hệ thống yêu cầu xác nhận trước khi xóa đúng booking đó. PCS/giờ sẵn sàng để trống không mặc định bằng 0.</p>');
 }
 function ensureCargoBlankRow(side){
   const body=$('v320CargoBody'+side);
   if(body&&!body.querySelector('[data-v300-cargo-row]'))
     body.insertAdjacentHTML('beforeend',cargoEntryRow({},side));
 }
 async function deleteCargoRow(button){
   // Never delete another unit's data or a booking for another selected day.
   if(!allowed('KHO')||view!=='KHO'||saving||loading||!state)return;
   const row=button.closest('[data-v300-cargo-row]');
   const id=row?.dataset.v300CargoId||button.dataset.v300CargoId||'';
   const side=row?.dataset.v320CargoSide;
   const day=date();
   if(!id){
     if(!row)return;
     const filled=[...row.querySelectorAll('input')].some(x=>String(x.value||'').trim());
     if(filled&&!confirm('Bỏ dòng booking đang nhập (chưa lưu)?'))return;
     row.remove();
     ensureCargoBlankRow(side);
     updateCargoTotals();updateUnitPreview();
     status('Đã bỏ dòng booking chưa lưu; các dòng khác được giữ nguyên.');
     return;
   }
   const saved=(state.cargo||[]).find(x=>x.id===id&&x.service_date===day);
   if(!saved)return status('Booking đã thay đổi. Vui lòng đồng bộ lại dữ liệu trước khi xóa.',true);
   if(!confirm('XÓA BOOKING ĐÃ LƯU?\\nChuyến: '+saved.flight_no+
       '\\nNgày khai thác: '+day+
       '\\nTrọng lượng: '+Number(saved.cargo_kg||0).toLocaleString('vi-VN')+
       ' kg\\n\\nChỉ xóa booking của chuyến này; các booking khác giữ nguyên.'))return;
   const saveBtn=$('v300Page')?.querySelector('[data-v300-command="save"]');
   saving=true;button.disabled=true;if(saveBtn)saveBtn.disabled=true;
   status('Đang xóa booking '+saved.flight_no+'…');
   try{
     let query=db().from('ops_warehouse_cargo_plan').delete()
       .eq('id',saved.id).eq('service_date',day).eq('flight_no',saved.flight_no);
     // Protect against deleting a newer update from another employee.
     if(saved.updated_at)query=query.eq('updated_at',saved.updated_at);
     const {data,error}=await query.select('id');
     if(error)throw error;
     if(!Array.isArray(data)||data.length!==1)
       throw Error('Không có bản ghi nào bị xóa (có thể booking đã được người khác cập nhật). Hãy đồng bộ lại để kiểm tra.');
     state.cargo=state.cargo.filter(x=>x.id!==saved.id);
     // Do not rerender: other unsaved booking/staff edits must survive.
     if(date()===day&&view==='KHO'){
       const node=button.closest('[data-v300-cargo-row]')||button.closest('[data-v327-orphan-row]');
       const unmatched=node?.closest('[data-v327-unmatched]');
       node?.remove();
       if(side)ensureCargoBlankRow(side);
       if(unmatched){
         const left=unmatched.querySelectorAll('[data-v327-orphan-row]').length;
         if(!left)unmatched.remove();
         else unmatched.querySelector('summary').textContent=
           left+' booking chưa khớp chuyến đi/đến trong lịch hiện tại';
       }
       updateCargoTotals();updateUnitPreview();
     }
     status('Đã xóa booking '+saved.flight_no+' ngày '+day+'. Các booking khác không thay đổi.');
   }catch(e){
     status('Chưa xóa được booking '+saved.flight_no+': '+e.message,true);
   }finally{
     saving=false;
     if(button.isConnected)button.disabled=false;
     if(saveBtn?.isConnected)saveBtn.disabled=false;
   }
 }
 function updateCargoTotals(){
   const model=root.SagsCargoBookingV320,page=$('v300Page');
   if(!model||!page)return;
   for(const side of ['departure','arrival']){
     let kg=0,valid=true;
     for(const row of page.querySelectorAll('[data-v320-cargo-side="'+side+'"]')){
       const value=row.querySelector('[data-v300-cargo="kg"]')?.value||'';
       if(!value.trim())continue;
       const unit=row.querySelector('[data-v300-cargo="unit"]')?.value||'KG';
       const n=model.toKg(value,unit);
       if(n==null){valid=false;continue}
       kg+=n;
     }
     const target=page.querySelector('[data-v320-cargo-total="'+side+'"]');
     if(target)target.textContent=(valid?'':'KIỂM TRA GIÁ TRỊ · ')+model.formattedTotal(kg);
   }
 }

 function issueFields(u){
   if(u==='KTS'){
     const groups=(state?.gse||[]).filter(x=>['STAIRS','BELT','TRACTOR','COBUS_LARGE','PUSHBACK','GPU','ASU'].includes(x.code));
     const devices=groups.length?'<details class="v300-details v311-advanced"><summary>Điều chỉnh số GSE khả dụng (chỉ khi có thay đổi)</summary>'+
       '<div class="v300-device-grid">'+groups.map(x=>'<label>'+H(x.code)+' · tối đa '+H(x.catalog_total)+
       '<input data-v300-gse="'+H(x.code)+'" type="number" min="0" max="'+H(x.catalog_total)+'" placeholder="Chờ xác nhận" value="'+H(x.ready_count??'')+'"></label>').join('')+'</div></details>':'';
     const saved=(state?.issues||[]).filter(x=>x.equipment_id&&x.service_date===date());
     const picker=saved.length?'<label class="v329-wide">Chỉnh sửa thiết bị đã báo (nếu cần)<select data-v329-issue-picker>'+
       '<option value="">+ Nhập thiết bị mới</option>'+
       saved.map(x=>'<option value="'+H(x.equipment_id)+'">'+H(x.equipment_id)+' · '+H(x.issue_status)+'</option>').join('')+
       '</select></label>':'';
     return wrapPanel('02 · GSE / THIẾT BỊ HẠN CHẾ',
       '<div class="v300-fields-grid v329-gse-fields">'+picker+
       '<label>Mã thiết bị<input data-v300-issue="id" maxlength="55" placeholder="Ví dụ: 430"></label>'+
       '<label>Trạng thái<select data-v300-issue="status"><option value="OUT_OF_SERVICE">Hỏng / ngưng sử dụng</option>'+
         '<option value="REPAIR">Đang sửa</option><option value="LIMITED">Hạn chế</option>'+
         '<option value="RETURNED">Đã phục hồi</option></select></label>'+
       '<label class="v300-wide">Nội dung hư hỏng / hạn chế<textarea data-v300-issue="fault" rows="2" maxlength="260" placeholder="Tình trạng kỹ thuật đã xác nhận"></textarea></label>'+
       '<label class="v300-wide">Ảnh hưởng chuyến bay / công đoạn<textarea data-v300-issue="impact" rows="2" maxlength="300" placeholder="Chỉ ghi nếu có ảnh hưởng xác định"></textarea></label>'+
       '<label class="v300-wide">Phương án thay thế / xử lý<textarea data-v300-issue="workaround" rows="2" maxlength="350" placeholder="Thiết bị thay thế hoặc biện pháp đã xác nhận"></textarea></label>'+
       '<label class="v300-wide">Thời điểm dự kiến khắc phục (nếu đã xác nhận)<input data-v300-issue="expected_return" maxlength="100" placeholder="Không suy đoán giờ khắc phục"></label>'+
       '</div><div class="v300-secondary-row"><button type="button" data-v300-command="clear-issue">XÓA NỘI DUNG ĐANG NHẬP</button>'+
       '<span>Chỉ xóa khỏi biểu mẫu; nội dung đã lưu không bị xóa cho tới khi có thao tác cập nhật hợp lệ.</span></div>'+devices+
       (saved.length?'<p class="v300-hint">Đã có '+saved.length+' thiết bị được ghi nhận cho ngày này. Chọn một thiết bị để xem và sửa dữ liệu cũ.</p>':''));
   }
   if(u==='KHO')return cargoUnitTables();
   return '';
 }
 function loadIssueEditor(id){
   const page=$('v300Page');if(!page||view!=='KTS')return;
   const old=(state?.issues||[]).find(x=>x.equipment_id===id&&x.service_date===date());
   for(const el of page.querySelectorAll('[data-v300-issue]')){
     const key=el.dataset.v300Issue;
     el.value=old?(old[key==='id'?'equipment_id':key==='status'?'issue_status':key]??''):(key==='status'?'OUT_OF_SERVICE':'');
   }
   updateUnitPreview();
 }
 function clearIssueEditor(){
   const select=$('v300Page')?.querySelector('[data-v329-issue-picker]');
   if(select)select.value='';
   loadIssueEditor('');
 }
 function updateUnitPreview(){
   const bridge=root.SagsUnitReportV329,area=$('v329UnitPreview'),page=$('v300Page');
   if(!bridge||!area||!page||!tagUnit[view])return;
   const details={...(getUnitPlan(view)?.details||{})};
   for(const el of page.querySelectorAll('[data-v300-note]'))
     details[el.dataset.v300Note]=el.value.trim();
   const issue={};
   for(const el of page.querySelectorAll('[data-v300-issue]'))
     issue[el.dataset.v300Issue]=el.value.trim();
   const staff=[...page.querySelectorAll('[data-v300-staff]')].filter(x=>x.value.trim()!=='')
     .map(el=>({role:el.dataset.v300Staff.split('|')[0],
       shift:el.dataset.v300Staff.split('|')[1],value:el.value.trim()}))
     .filter(el=>view!=='KHO'||el.role==='WAREHOUSE_CARGO');
   if(view==='DH'){
     for(const el of page.querySelectorAll('[data-v319-dh-total]'))
       if(el.value.trim()!=='')staff.push({role:'DH_TOTAL',shift:el.dataset.v319DhTotal,value:el.value.trim()});
   }
   const cargo=[...page.querySelectorAll('[data-v300-cargo-row]')].map(row=>({
     side:row.dataset.v320CargoSide,
     flight:row.querySelector('[data-v300-cargo="flight"]')?.value.trim()||'',
     kg:row.querySelector('[data-v300-cargo="kg"]')?.value.trim()||''
   }));
   const items=bridge.preview(view,details,{issue,staff,cargo});
   if(!items.length){
     area.innerHTML='<div class="v329-preview-empty">Chưa có nội dung đơn vị để chuyển vào báo cáo. Các ô trống vẫn được hiểu là CHỜ XÁC NHẬN.</div>';
     return;
   }
   const topics=bridge.TITLES||[];
   area.innerHTML='<div class="v329-preview-list">'+items.map(item=>
     '<div class="v329-preview-item"><small>MỤC '+String(item.topic).padStart(2,'0')+
       ' · '+H(topics[item.topic-1]||'Báo cáo')+'</small>'+
       '<p><b>'+H(item.prefix)+':</b> '+H(item.value)+'</p></div>'
   ).join('')+'</div>';
 }
 function renderDepartment(u){
   const plan=getUnitPlan(u),details=plan?.details||{};
   const focus={
     DH:'Nhập tổng nhân sự toàn Phòng ĐH theo ca; Điều phối là bộ phận riêng. Bổ sung các thay đổi AOC, yêu cầu hãng/charter và đề xuất điều hành.',
     KTS:'Nhập Cán bộ Phòng, Đội PVSĐ, HLSĐ, HLNG, PVTT và Xưởng SC theo ca; tách rõ SKO/TC đúng nhóm. Đồng thời ghi phương án phối hợp khi cần.',
     PVHK:'Nhập riêng Cán bộ Phòng, Đội PVHK đi và Đội PVHK đến cho từng ca. Đội đi/đến chỉ là các nhóm trong phòng, không tự gộp thành tổng biên chế.',
     KHO:'Nhập booking CHUYẾN ĐI và CHUYẾN ĐẾN ở hai bảng riêng; chọn rõ KG/TẤN để tránh sai khối lượng. Các trường PCS và giờ sẵn sàng chỉ nhập khi có nguồn.',
     QA_IT:'Chỉ ghi vấn đề đã xác nhận về an toàn, FOD, thời tiết hoặc tồn tại ảnh hưởng ca.'
   };
   const names=noteFields[u]||[];
    // Primary input fields; other evidence keeps its original keys and report mapping.
    const mainKeys={
      DH:['stand_notes','peak_priority','escalation'],
      KTS:['rolling_support','gse_risk'],
      PVHK:['peak_staff','special_pax'],
      KHO:['handover_priority','cargo_bottleneck'],
      QA_IT:['weather_fod','open_capa','followup']
    }[u]||[];
    const primaryNames=names.filter(([key])=>mainKeys.includes(key));
    const secondaryNames=names.filter(([key])=>!mainKeys.includes(key));
    const secondaryFilled=secondaryNames.filter(([key])=>details[key]!=null&&String(details[key]).trim()!==''&&details[key]!=='PENDING').length;
    const topicNames=root.SagsUnitReportV329?.TITLES||[];
   const renderNoteFields=list=>list.map(([k,label,topic,column])=>{
     const value=details[k]??'',statusField=k==='a330_ready'||k==='b777_ready';
     const input=statusField?
       '<select data-v300-note="'+H(k)+'"><option value="">CHỜ XÁC NHẬN</option>'+
       [['READY','Sẵn sàng'],['LIMITED','Còn hạn chế']].map(([code,text])=>
         '<option value="'+code+'" '+(value===code?'selected':'')+'>'+text+'</option>').join('')+'</select>':
       '<textarea data-v300-note="'+H(k)+'" rows="2" maxlength="350" '+
         'placeholder="Chỉ ghi dữ kiện và phương án đã được xác nhận">'+H(value)+'</textarea>';
     const destination=topic?'Mục '+String(topic).padStart(2,'0')+' · '+H(topicNames[topic-1]||'Nhận định')+
       (column==='observation'?' / Nhận định':' / Phương án'):'Báo cáo đơn vị';
     return '<div class="v329-note-row"><div class="v329-note-title"><strong>'+H(label)+'</strong>'+
       '<button type="button" data-v300-command="clear-note" data-note-key="'+H(k)+
       '" title="Bỏ nội dung đang nhập, chỉ lưu khi xác nhận">XÓA NỘI DUNG</button></div>'+
       input+'<small>→ '+destination+'</small></div>';
   }).join('');
   const sectionTitle=u==='QA_IT'?'01 · AN TOÀN / TỒN TẠI ĐƯỢC XÁC NHẬN':
     (u==='DH'||u==='PVHK'?'02 · PHƯƠNG ÁN VÀ THÔNG TIN BỔ SUNG':
       '03 · ẢNH HƯỞNG VÀ PHƯƠNG ÁN PHỐI HỢP');
   const comments=wrapPanel(sectionTitle,
     '<div class="v329-notes-grid">'+renderNoteFields(primaryNames)+'</div>'+
      (secondaryNames.length?'<details class="v300-details v311-advanced v329-note-details"><summary>Thông tin bổ sung khi có phát sinh ('+secondaryFilled+'/'+secondaryNames.length+' mục có nội dung)</summary>'+
      '<div class="v329-notes-grid">'+renderNoteFields(secondaryNames)+'</div></details>':'')+
      '<p class="v300-hint">Ô trống = chưa cung cấp. Nội dung đã lưu chỉ đổi sau khi xác nhận.</p>');
    const flights=getFlights(),dep=dataRows(),bays=flights.filter(x=>x.bay!=null).length;
   const auto='<details class="v300-card v324-auto-summary"><summary>'+
     '<span><strong>DỮ LIỆU LỊCH BAY · TỰ ĐỘNG</strong><small>Không phải nhập lại thông tin chuyến bay</small></span>'+
     '<span class="v324-auto-pills"><b>'+H(flights.length||'—')+' cặp</b><b>'+H(bays)+'/'+H(flights.length)+' bãi</b>'+
     '<b>'+H(dep.filter(x=>x.charter).length)+' charter</b></span></summary>'+
     '<div class="v324-auto-body"><p>Lịch Lần 1/Lần 2 cung cấp STA, STD, số chuyến, đăng bạ, vị trí đỗ và phân tích cao điểm.</p>'+
     '<div class="v311-source-grid"><div><small>CẶP CHUYẾN</small><strong>'+H(flights.length||'Chưa có lịch')+'</strong></div>'+
     '<div><small>BÃI CÓ NGUỒN</small><strong>'+H(bays)+'/'+H(flights.length)+'</strong></div>'+
     '<div><small>CHARTER (##)</small><strong>'+H(dep.filter(x=>x.charter).length)+'</strong></div></div></div></details>';
   const khoStaff='<details class="v329-optional-staff"><summary>Nhân sự Kho hàng theo ca (bổ sung khi có nguồn)</summary>'+
     roleInputs('KHO')+'</details>';
   const equipment=u==='KTS'?'<details class="v300-details"><summary>GSE / thiết bị hạn chế – mở khi có thay đổi hoặc cần xem lại</summary>'+issueFields(u)+'</details>':issueFields(u);
   const workflow=u==='KHO'?equipment+khoStaff:roleInputs(u)+equipment;
   const previewBox='<details class="v300-card v329-preview-panel"><summary><strong>XEM TRƯỚC THÔNG TIN VÀO BÁO CÁO</strong></summary>'+
     '<p>Dữ liệu đang nhập sẽ được đưa vào các mục tương ứng sau khi LƯU & XÁC NHẬN PHÒNG.</p>'+
     '<div id="v329UnitPreview" aria-live="polite"></div>'+
     '<p class="v300-hint">Các chỉ tiêu lịch bay/giờ cao điểm lấy tự động từ nguồn; nội dung chưa lưu chưa xuất ra báo cáo.</p></details>';
   $('v300Page').innerHTML='<div class="v300-dept-head v324-dept-head"><div><strong>'+H(tagUnit[u])+'</strong><small>Ngày '+H(date())+' · theo đúng phân quyền</small></div>'+smallState(plan?.status)+'</div>'+
     '<details class="v324-entry-help"><summary>Hướng dẫn nhập của phòng</summary><p>'+H(focus[u])+'</p></details>'+
     auto+workflow+comments+previewBox+
     '<div class="v300-savebar v311-savebar v324-savebar"><div><strong>Xác nhận dữ liệu cho ngày '+H(date())+'</strong>'+
     '<small>Ô trống = CHỜ XÁC NHẬN.</small>'+
     '<label class="v300-check"><input type="checkbox" data-v300-no-exception '+(details.no_new_exceptions==='YES'?'checked':'')+'> Đã kiểm tra: không có ngoại lệ nào khác cần bổ sung</label></div>'+
     '<button type="button" class="v300-primary" data-v300-command="save" data-unit="'+u+'">LƯU & XÁC NHẬN PHÒNG</button></div>';
   updateUnitPreview();
 }

 async function getNewData(day=date()){
   if(!db())return;
   const queries=[
    db().from('ops_forecast_snapshots').select('revision,payload,source_filename').eq('service_date',day).in('revision',[1,2]),
    db().from('ops_unit_forecasts').select('*').eq('service_date',day),
    db().from('ops_staff_capacity').select('*').eq('service_date',day),
    db().from('ops_gse_capacity').select('*').eq('service_date',day),
    db().from('ops_gse_issues').select('*').eq('service_date',day),
    db().from('ops_warehouse_cargo_plan').select('*').eq('service_date',day),
    db().from('ops_flights').select('*').eq('service_date',day),
    db().from('ops_minimum_service_norms').select('*')
   ];
   const results=await Promise.all(queries);
   for(const r of results)if(r.error)throw Error(r.error.message);
   const [snaps,plans,staff,gse,issues,cargo,flights,minimumNorms]=results.map(r=>r.data||[]);
   return {snap1:snaps.find(x=>x.revision===1),snap2:snaps.find(x=>x.revision===2),
    plans,staff,gse,issues,cargo,flights,minimumNorms};
 }
 async function refresh(){
   if(!mounted||!user())return false;
   const changed=await refreshModuleCaps();if(!canOpen(view)){view='no-access';render();return false}
   if(changed){render();return true}
   if(view==='home-dashboard'||view==='no-access'){render();return true;}
   if(view==='ereport'){return root.SagsEreportV371?.refresh?.()??false;}
   if(view==='data-storage'){if(!canWriteModule('data-storage'))render();status('Kho lưu trữ dùng ngày trong file JSON, không cần đồng bộ lịch bay.');return true;}
   if(view==='admin'){if(typeof managerPendingWrites!=='undefined'&&managerPendingWrites)return false;return root.RnsRadarAdmin?.loadShared?.()??false;}
   if(view==='read-sign'){if(typeof managerPendingWrites!=='undefined'&&managerPendingWrites)return false;$('managerRnsNative')?.remove();render();return true;}
   if(view==='quick-shift-report'){render();try{await $('v368QuickFrame')?.contentWindow?.SagsQuickShiftCloud?.sync();}catch{}return true;}
   const ticket=++serial,day=date();
   loading=true;showLoading(true);
   try{
     const next=await getNewData(day);
     if(ticket!==serial||day!==date())return false;
     state=next;stateDay=day;if(view!=='data-storage')render();
     status('Đã đồng bộ dữ liệu ngày '+day+'. '+(state?.snap1?'Lần 1 đã lưu trên máy chủ.':'Chưa có bản Lần 1 trên máy chủ.'));
     return true;
   }catch(e){if(ticket===serial){status('Không đọc được dữ liệu: '+e.message,true);if(stateDay===day&&state&&view!=='data-storage')render();}return false;}
   finally{if(ticket===serial){loading=false;showLoading(false)}}
 }
 function parkNative(){
   const page=$('v300Page'),dock=$('v300LegacyDock');if(!page||!dock)return;
   for(const node of [...page.querySelectorAll(':scope > [id^="tab-"]')]){node.classList.add('hidden');dock.appendChild(node)}
 }
 function quickContext(){return canOpen('quick-shift-report')&&db()?{db:db(),userId:user().id,reporter:managerAccountFullName(user()),readOnly:!canWriteModule('quick-shift-report'),beginWrite:()=>typeof managerBeginWrite==='function'?managerBeginWrite():()=>{}}:null;}
 // Dedicated read-only cards on touch devices, table + detail on desktop.
 const viewTouch=()=>root.matchMedia?.('(max-width: 850px), (pointer: coarse)').matches===true;
 async function renderQuickViewer(host){
   host.replaceChildren();const uid=user().id;
   const controls=document.createElement('section');controls.className='v300-card paReadControls';controls.innerHTML='<label>Ngày báo cáo<input type="date" id="paQuickDate" value="'+H(date())+'"></label><label>Ca<select id="paQuickShift"><option value="">Tất cả</option><option>Sáng</option><option>Tối</option></select></label><p role="status"></p>';
   const list=document.createElement('div'),detail=document.createElement('section');detail.className='v300-card';host.append(controls,list,detail);let serial=0;
   const still=()=>host.isConnected&&view==='quick-shift-report'&&user()?.id===uid;
   const items={1:'Công tác phục vụ bay',2:'Chuyến bay delayed > 15 phút',3:'Nhân lực / trang thiết bị (GSE)',4:'Khách khai báo mất đồ HLKG',5:'Bất thường phục vụ / AN-AT',6:'Sai lỗi / KPH',7:'Phản ánh / Khen ngợi HHK',8:'Kết luận',9:'Chỉ đạo của Ban TGĐ'};
   const criteria=['Lịch bay và sản lượng','Khung giờ cao điểm','Tàu thân rộng / chuyến đặc biệt','Vị trí đỗ và hạ tầng','Nhân lực khai thác','GSE trọng yếu','Hành lý – hàng hóa','OTP và chất lượng','An toàn – an ninh','Kết quả xử lý tồn tại'];
   const show=x=>{const r=x.report_data||{};detail.innerHTML='<h3>'+H(x.service_date)+' · '+H(x.shift)+' · '+H(r.reporter||'')+'</h3>'+[...(Array.isArray(r.items)?r.items:[]).map(a=>[items[a.id]||'Mục '+a.id,a.status,a.detail]),...(Array.isArray(r.criteria)?r.criteria:[]).map(a=>[criteria[a.id-1]||'Tiêu chí '+a.id,a.result,a.remark])].map(a=>'<article class="paReadDetail"><strong>'+H(a[0])+'</strong><span>'+H(a[1])+'</span><p>'+H(a[2])+'</p></article>').join('');detail.scrollIntoView({block:'start'})};
   const refresh=async()=>{let ticket=++serial;list.replaceChildren();detail.replaceChildren();const msg=controls.querySelector('p');msg.textContent='Đang tải…';try{
     let q=db().from('ops_shift_report_latest').select('service_date,shift,revision,report_data,saved_at').eq('service_date',controls.querySelector('input').value);const sh=controls.querySelector('select').value;if(sh)q=q.eq('shift',sh);
     const r=await q.order('shift');if(r.error)throw r.error;if(!still()||ticket!==serial)return;
     msg.textContent=(r.data||[]).length+' báo cáo đã lưu';const rows=r.data||[];
     list.innerHTML=viewTouch()?'<div class="paMobileList">'+rows.map((x,i)=>'<article class="paMobileCard"><strong>'+H(x.shift)+'</strong><p>'+H(x.report_data?.reporter)+'</p><button data-read-index="'+i+'">XEM BÁO CÁO</button></article>').join('')+'</div>':'<div class="tablewrap"><table class="rnsSharedTable"><thead><tr><th>Ngày</th><th>Ca</th><th>Người báo cáo</th><th>Phiên bản</th><th></th></tr></thead><tbody>'+rows.map((x,i)=>'<tr><td>'+H(x.service_date)+'</td><td>'+H(x.shift)+'</td><td>'+H(x.report_data?.reporter)+'</td><td>'+H(x.revision)+'</td><td><button data-read-index="'+i+'">XEM</button></td></tr>').join('')+'</tbody></table></div>';
     list.querySelectorAll('[data-read-index]').forEach(b=>b.onclick=()=>show(rows[Number(b.dataset.readIndex)]));
    }catch(e){if(still()&&ticket===serial)msg.textContent='Chưa đọc được báo cáo: '+e.message}};
   controls.querySelector('input').onchange=controls.querySelector('select').onchange=refresh;await refresh();
 }
 async function renderShuttleViewer(){
   const host=$('v300Page'),uid=user().id;host.innerHTML=wrapPanel('Xe giao ca · CHỈ XEM','<label>Ngày khai thác<input id="paShuttleDate" type="date" value="'+H($('shuttleServiceDate')?.value||tomorrowVN())+'"></label><div id="paShuttleRows" role="status"></div>');
   const d=$('paShuttleDate'),rows=$('paShuttleRows');let serial=0;
   const load=async()=>{const ticket=++serial;rows.textContent='Đang tải…';try{const q=await db().from('ops_shift_transport_v2').select('unit,direction,departure_min,quantity,note,line_no').eq('service_date',d.value).order('direction').order('departure_min').order('line_no');if(q.error)throw q.error;if(!rows.isConnected||user()?.id!==uid||ticket!==serial)return;
    const vals=q.data||[],direction=x=>x.direction==='NHA_CXR'?'NHA → CXR':x.direction==='CXR_NHA'?'CXR → NHA':x.direction;
    rows.innerHTML=vals.length?(viewTouch()?'<div class="paMobileList">'+vals.map(x=>'<article class="paMobileCard"><strong>'+H(direction(x))+' · '+H(clock(x.departure_min))+'</strong><p>'+H(x.unit)+' · '+H(x.quantity??'—')+' người</p><small>'+H(x.note||'')+'</small></article>').join('')+'</div>':'<div class="tablewrap"><table class="rnsSharedTable"><thead><tr><th>Tuyến</th><th>Giờ</th><th>Phòng</th><th>Số người</th><th>Ghi chú</th></tr></thead><tbody>'+vals.map(x=>'<tr><td>'+H(direction(x))+'</td><td>'+H(clock(x.departure_min))+'</td><td>'+H(x.unit)+'</td><td>'+H(x.quantity??'—')+'</td><td>'+H(x.note||'')+'</td></tr>').join('')+'</tbody></table></div>'):'Chưa có dữ liệu xe ngày này.';
   }catch(e){if(rows.isConnected&&ticket===serial)rows.textContent='Chưa đọc được dữ liệu xe: '+e.message}};
   d.onchange=load;await load();
 }
 function renderQuick(){const host=$('v368QuickHost');if(!host||!quickContext())return;if(!canWriteModule('quick-shift-report'))return void renderQuickViewer(host);let f=$('v368QuickFrame');if(!f||f.dataset.owner!==user().id){host.replaceChildren();f=document.createElement('iframe');f.id='v368QuickFrame';f.dataset.owner=user().id;f.title='Báo cáo nhanh ca trực';f.src='./bao-cao-nhanh-ca-truc.html?v=1.7&r=5.96&embedded=1&sync=217';f.style.cssText='width:100%;height:calc(100dvh - 145px);min-height:540px;border:0;background:#fff;border-radius:12px;display:block';host.append(f)}else{try{f.contentWindow.SagsQuickShiftCloud?.sync()}catch{}}}
 function renderRadio(){
   const page=$('v300Page');let f=$('managerRadioFrame');
   if(f&&f.dataset.owner===user().id)return;
   f=document.createElement('iframe');f.id='managerRadioFrame';f.title='Ký nhận và quản lý bộ đàm';f.dataset.owner=user().id;f.allow="camera 'self'";f.src='./radio/index.html?v=5.82&r=2.18&embedded=1&ledger=216';f.style.cssText='display:block;width:100%;max-width:100%;height:calc(100dvh - 155px);min-height:400px;border:0;border-radius:12px;background:#edf2f6';
   page.replaceChildren(f);
 }
 function renderReadSign(entered=false){
   const host=$('v300Page'),uid=user()?.id;if(!host||!uid)return;
   const prior=$('managerRnsNative');if(prior?.dataset.owner===uid&&host.contains(prior)){if(!entered||(typeof managerPendingWrites!=='undefined'&&managerPendingWrites))return;prior.remove();}
   const initial='library';
   host.innerHTML='<div id="managerRnsNative" class="manager-rns"><p id="managerRnsAccess" class="rns-status" role="status">Đang kiểm tra quyền…</p></div>';
   const native=$('managerRnsNative');native.dataset.owner=uid;
   const still=()=>view==='read-sign'&&user()?.id===uid&&native.isConnected;
   native.addEventListener('click',e=>{const b=e.target.closest('[data-rns-tab]');if(b)host.dataset.rnsTab=b.dataset.rnsTab;});
   (async()=>{try{
     const {data,error}=await db().from('sags_docs_members').select('role,active').eq('user_id',uid).maybeSingle();
     if(!still())return;if(error)throw error;
     if(data?.active!==true||!['viewer','editor','admin'].includes(data.role)){$('managerRnsAccess').textContent='Tài khoản chưa được ADMIN cấp quyền tra cứu văn bản.';return;}
     const mod=await import(RNS_NATIVE);if(still())await mod.mount(native,uid,initial);
   }catch(e){if(still()){const n=native.querySelector('#managerRnsAccess');if(n){n.hidden=false;n.textContent='Không tải được văn bản: '+e.message+'. Bấm Đồng bộ để thử lại.'}}}})();
 }
 function mountRnsOnly(){
   if(!user()||role()!=='RNS_ONLY'||!db())return false;
   return mount();
 }
 // Load the external flight panel only from the authenticated desktop home.
 const desktopHome=root.matchMedia?.('(min-width: 1024px) and (hover: hover) and (pointer: fine)');
 function syncFlightPanel(){
   const hero=document.querySelector('#v300Page:not([hidden]) .v407-welcome');
   const panel=document.querySelector('cxr-traffic');
   if(!hero||!user()||view!=='home-dashboard'||!document.body.classList.contains('v300-ready')||
      !desktopHome?.matches||navigator.userAgentData?.mobile||/Android|iPhone|iPad|iPod|Mobile|Tablet|Silk/i.test(navigator.userAgent)||
      (navigator.maxTouchPoints>1&&/Mac|Linux/i.test(navigator.platform))){
     panel?.remove();
     return;
   }
   if(!panel){
     const traffic=document.createElement('cxr-traffic');
     const account=user().id;
     traffic.scheduleClient=()=>user()?.id===account&&['report','analysis','ereport','viber-report','night-report'].some(canOpen)?db():null;
     hero.after(traffic);
     import('./cxr-traffic.js?v=1.4').catch(()=>document.querySelector('cxr-traffic')?.remove());
   }
 }
 desktopHome?.addEventListener?.('change',syncFlightPanel);
 if(desktopHome&&document.body)new MutationObserver(syncFlightPanel).observe(document.body,{attributes:true,attributeFilter:['class']});
 function renderHome(){
   const cards=MAIN_NAV.filter(canOpen).map(k=>{
     const item=NAV.find(x=>x[0]===k);
     return '<button type="button" class="v407-module" data-v300-route="'+k+'" aria-label="Mở '+H(item[1])+'"><span class="v407-module-icon" aria-hidden="true">'+keyCode(item[2])+'</span><span class="v407-module-text"><strong>'+H(item[1])+'</strong></span><span class="v407-chevron" aria-hidden="true">›</span></button>';
   }).join('');
   $('v300Page').innerHTML='<section class="v407-home-page" aria-labelledby="v407HomeTitle"><div class="v407-welcome"><div><div class="cxr-station">CXR &nbsp; / &nbsp; CAM RANH</div><h2 id="v407HomeTitle">Xin chào, '+H($('sessionLabel')?.textContent?.split(' – ')[0]||user()?.email||'')+'</h2></div><span class="v407-role">'+H(role()==='RNS_ONLY'?'TRA CỨU':role())+'</span></div><div class="v407-home-heading"><h2>CHỨC NĂNG CỦA BẠN</h2><span>'+MAIN_NAV.filter(canOpen).length+' mục</span></div><div class="v407-module-grid">'+(cards||'<p class="v300-empty">Chưa được cấp quyền nghiệp vụ. Liên hệ ADMIN.</p>')+'</div></section>';
   syncFlightPanel();
 }
 function renderReportNav(){
   const nav=$('v370ReportNav');if(!nav)return;
   const active=BTGD_ROUTES.includes(view)&&hasReport('report');nav.hidden=!active;if(!active){nav.innerHTML='';return}
   const entries=[['sources','1. Lịch bay'],['overview','Tổng quan'],['analysis','3. Phân tích'],['report','4. Báo cáo']];
   const units=[['DH','Điều hành'],['KTS','Sân đỗ'],['PVHK','Hành khách'],['KHO','Kho hàng'],['QA_IT','QA / IT']];
   const tools=[['norms','Định mức']];
   const item=([k,label],showStatus=false)=>'<button type="button" data-v300-route="'+k+'" '+(view===k?'aria-current="page" class="on"':'')+'>'+H(label)+(showStatus&&stateDay===date()?'<span class="v370-unit-status '+(getUnitPlan(k)?.status==='CONFIRMED'?'done':'waiting')+'">'+(getUnitPlan(k)?.status==='CONFIRMED'?'Đã xác nhận':'Chờ xác nhận')+'</span>':'')+'</button>';
   const allowedUnits=units.filter(x=>canOpen(x[0])),allowedTools=tools.filter(x=>canOpen(x[0]));
   const unitActive=allowedUnits.some(x=>x[0]===view),unitDone=allowedUnits.filter(x=>stateDay===date()&&getUnitPlan(x[0])?.status==='CONFIRMED').length;
   const currentUnit=allowedUnits.find(x=>x[0]===view);
   nav.innerHTML='<div class="v409-report-steps"><div class="v370-nav-buttons">'+entries.filter(x=>canOpen(x[0])).map(x=>item(x)).join('')+'</div></div>'+
    (allowedUnits.length?'<details class="v409-unit-menu" '+(unitActive?'open':'')+'><summary><span>2. Nhập liệu phòng'+(currentUnit?' · '+H(currentUnit[1]):'')+'</span><span class="v409-count">'+(stateDay===date()?unitDone+'/'+allowedUnits.length+' xác nhận':'Chờ đồng bộ')+'</span></summary><div class="v370-nav-buttons">'+allowedUnits.map(x=>item(x,true)).join('')+'</div></details>':'')+
    (allowedTools.length?'<details class="v370-settings" '+(allowedTools.some(x=>x[0]===view)?'open':'')+'><summary>Cài đặt / định mức</summary><div class="v370-nav-buttons">'+allowedTools.map(x=>item(x)).join('')+'</div></details>':'');
 }
 function render(){
   if(!mounted)return;
   const entered=renderedView!==view;renderedView=view;

   parkNative();
   const nav=$('v300Nav');
   const group=BTGD_ROUTES.includes(view)&&view!=='analysis'?'report':view;
   const daySlot=$('v300DaySlot');if(daySlot)daySlot.hidden=['shuttle','viber-report'].includes(view);
   nav.querySelectorAll('[data-v300-route]').forEach(x=>{const on=x.dataset.v300Route===group;x.classList.toggle('on',on);if(on)x.setAttribute('aria-current','page');else x.removeAttribute('aria-current')});
   renderReportNav();
   const obj=NAV.find(x=>x[0]===view)||(view==='no-access'?['no-access','Chưa được cấp quyền',' ']:NAV[0]);
   $('v300Heading').textContent=obj[1]+(moduleCap(view==='night-report'?'quick-shift-report':group)==='view'?' · CHỈ XEM':'');const mobileRoute=$('v401MobileRoute');if(mobileRoute)mobileRoute.textContent=(NAV.find(x=>x[0]===group)||obj)[1];
   const homeButton=$('v300Root')?.querySelector('.v407-home');if(homeButton){if(view==='home-dashboard')homeButton.setAttribute('aria-current','page');else homeButton.removeAttribute('aria-current');}
   if(view!=='home-dashboard')document.querySelector('cxr-traffic')?.remove();
   const quick=view==='quick-shift-report'&&canOpen(view),host=$('v368QuickHost'),page=$('v300Page');if(host){host.hidden=!quick;host.style.display=quick?'block':'none';if(!canOpen('quick-shift-report'))host.replaceChildren();}if(page){page.hidden=quick;page.closest('.v300-main')?.setAttribute('data-v380-view',view);page.dataset.v370Mode=Object.keys(tagUnit).includes(view)?'input':BTGD_ROUTES.includes(view)?'btgd':view;}if(quick)return renderQuick();
   if(view!=='radio-custody'||!canOpen(view))$('managerRadioFrame')?.remove();
   if(view==='work-roster'&&canOpen(view)){
     if(page.firstElementChild?.dataset.rosterUid===user().id){if(entered)void page.firstElementChild.rosterRefresh?.();return;}
     const host=document.createElement('div');host.dataset.rosterUid=user().id;
     page.replaceChildren(host);
     import('./cxr-roster.js?v=2.22&ai=1.0&audit2=3').then(()=>{
       if(host.isConnected&&host.dataset.rosterUid===user()?.id)root.CxrRoster.mount(host,db());
     }).catch(()=>host.textContent='Không tải được lịch làm việc.');
     return;
   }
   if(view==='home-dashboard')return renderHome();
   if(view==='no-access'||!canOpen(view)){page.textContent='Tài khoản chưa được cấp quyền chức năng này. Liên hệ ADMIN.';return;}
   if(view==='ereport'&&canOpen(view)){if(!root.SagsEreportV371){page.textContent='Không tải được module EREPORT. Tải lại trang để nhận phiên bản mới.';return}try{return root.SagsEreportV371.render()}catch(e){page.textContent='Không mở được EREPORT: '+e.message;return}}
   if(view==='data-storage'&&canOpen(view)){if(!root.SagsEreportV371){page.textContent='Không tải được module lưu dữ liệu.';return}try{return root.SagsEreportV371.render()}catch(e){page.textContent='Không mở được kho dữ liệu: '+e.message;return}}
   if(view==='radio-custody'&&canOpen(view))return renderRadio();
   if(view==='read-sign'&&canOpen(view))return renderReadSign(entered);
   if(view==='viber-report'&&canOpen(view))return renderViberReport();
   if(view==='shuttle'&&!canWriteModule('shuttle'))return void renderShuttleViewer();
   if(view==='night-report'&&canOpen(view)&&!canWriteModule('quick-shift-report')){const uid=user().id;if(!root.SagsNightReportV557?.mountReadOnly){page.textContent='Chưa tải trình xem báo cáo đêm.';return}return root.SagsNightReportV557.mountReadOnly(page,{userId:uid,allowed:()=>view==='night-report'&&user()?.id===uid&&canOpen('night-report')&&!canWriteModule('quick-shift-report')})}
   if(view==='night-report'&&canOpen(view)){const uid=user().id;if(!root.SagsNightReportV557){page.textContent='Không tải được BÁO CÁO ĐÊM. Vui lòng cập nhật ứng dụng.';return}return root.SagsNightReportV557.mount(page,{userId:uid,fullName:managerAccountFullName(user()),db:db(),booking:readViberBooking,airlines:readViberAirlines,allowed:()=>view==='night-report'&&user()?.id===uid&&canOpen('night-report')})}
   if(!state||stateDay!==date()){
     if(['sources','norms','shuttle','admin'].includes(view))return attachLegacy(view);
     $('v300Page').innerHTML=wrapPanel('Chưa đồng bộ dữ liệu','<p class="v300-empty">Bấm Đồng bộ để tải dữ liệu đúng ngày khai thác.</p>');return;
   }
   if(view==='overview')return renderOverview();
   if(Object.keys(tagUnit).includes(view))return renderDepartment(view);
   if(view==='analysis')return renderAnalysis();
   if(view==='report')return renderReport();
   if(view==='sources'||view==='norms'||view==='shuttle'||view==='admin')return attachLegacy(view);
 }
 function prepareSource(node){
   if(node.dataset.v300Prepared)return;
   const panels=[...node.children].filter(el=>el.classList.contains('panel'));
   if(panels.length>1){
     const extra=document.createElement('details');extra.className='v300-source-extra v300-details';
     const head=document.createElement('summary');
     head.textContent='Mở nhập thủ công / đối chiếu dữ liệu và lịch đã lưu (khi cần)';
     extra.appendChild(head);
     panels.slice(1).forEach(panel=>extra.appendChild(panel));
     node.appendChild(extra);
   }
   const banner=document.createElement('details');banner.className='v300-source-banner v582-help';
   banner.innerHTML='<summary>Hướng dẫn cập nhật lịch bay</summary><p>Excel lần 1; cập nhật bãi đỗ lần 2. Lịch bay là nguồn duy nhất, không nhập lại sản lượng/giờ bay ở các phòng.</p>';
   node.prepend(banner);
   node.dataset.v300Prepared='1';
 }
 function prepareAdmin(node){
   if(node.dataset.v324AdminPrepared)return;
   const header=node.querySelector('.rnsAdminHeader');
   const shared=node.querySelector('#rnsSharedPanel'),edit=node.querySelector('#rnsManagerEditPanel');
   const existing=node.querySelector('#rnsExistingPanel');
   const create=node.querySelector('#rnsCreatePanel'),invite=node.querySelector('#rnsInvitePanel');
   if(!header||!shared||!edit||!existing||!create||!invite)return;
   header.querySelector('h2').textContent='QUẢN LÝ TÀI KHOẢN · ADMIN';
   const intro=header.querySelector('p');
   intro?.remove();
   const steps=header.querySelector('.rnsAdminSteps');
   if(steps)steps.innerHTML='<span><b>1</b> Tìm tài khoản</span><span><b>2</b> Sửa / Reset mật khẩu</span><span><b>3</b> Tạo hoặc cấp quyền</span>';
   shared.querySelector('h2').textContent='01 · TÌM & QUẢN LÝ TÀI KHOẢN';
   const tip=shared.querySelector('p');tip?.remove();
   edit.querySelector('h2').textContent='02 · HỒ SƠ / ĐẶT LẠI MẬT KHẨU';
   existing.querySelector('h2').textContent='03 · CẤP / CẬP NHẬT QUYỀN MANAGER';
   create.querySelector('h2').textContent='04 · TẠO TÀI KHOẢN MỚI';
   invite.querySelector('h2').textContent='GỬI LỜI MỜI EMAIL (TÙY CHỌN)';
   [header,shared,edit,existing,create].forEach(el=>node.appendChild(el));
   const optional=document.createElement('details');optional.className='v324-admin-optional';
   const summary=document.createElement('summary');summary.textContent='Gửi thư mời qua email · chỉ mở khi cần';
   optional.appendChild(summary);optional.appendChild(invite);node.appendChild(optional);
   node.dataset.v324AdminPrepared='1';
 }
 async function mountAlcoholStatus(node){
   node.querySelector('#alcoholV221Status')?.remove();
   if(role()!=='ADMIN')return;
   const uid=user()?.id,el=document.createElement('section');
   el.id='alcoholV221Status';el.className='panel';
   el.innerHTML='<h3>AUTO PDF NỒNG ĐỘ CỒN</h3><p><strong>Đang chạy kiểm tra nguồn; khóa xuất biên bản thật.</strong> · 08:30 S / 18:30 C/T (giờ Việt Nam)</p><div class="row"><a href="./forms/alcohol-draft/S.pdf" download="MAU_NHAP_NONG_DO_CON_SANG.pdf">MẪU NHÁP SÁNG (PDF)</a><a href="./forms/alcohol-draft/T.pdf" download="MAU_NHAP_NONG_DO_CON_TOI.pdf">MẪU NHÁP TỐI (PDF)</a><button type="button" id="alcoholV221Refresh">LÀM MỚI TRẠNG THÁI</button></div><p>Máy chủ chuẩn bị nháp theo ngày/ca và mã dự kiến; nháp chỉ lưu tạm 7 ngày. Không có kết quả đo, dấu Đạt hoặc chữ ký. Không phải biên bản đã kiểm tra.</p><div id="alcoholV224Test" role="status">Đang kiểm tra kết quả upload TEST…</div><div id="alcoholV221Rows" role="status">Đang đọc trạng thái máy chủ…</div>';
   el.dataset.adminSection='system';el.hidden=node.dataset.adminTab!=='system';node.append(el);
   const out=el.querySelector('#alcoholV221Rows'), testOut=el.querySelector('#alcoholV224Test');
   const refreshTest=async()=>{
     if(role()!=='ADMIN'||user()?.id!==uid||!el.isConnected)return;
     testOut.textContent='Đang đọc nhật ký upload TEST…';
     try {
       const {data,error}=await db().rpc('manager_alcohol_v224_test_status');
       if(error||data?.mode!=='TEST_ONLY'||data?.official_enabled!==false||!Array.isArray(data.receipts))throw Error('TEST_STATUS');
       if(!el.isConnected||role()!=='ADMIN'||user()?.id!==uid)return;
       const verified=data.receipts.filter(r=>r.state==='VERIFIED'&&r.confirmed_at&&['S','T'].includes(r.shift));
       const stateLabels={VERIFIED:'Đã upload và kiểm tra nội dung',PENDING:'Chưa xác minh',EXHAUSTED:'Hết lượt thử'};
       testOut.innerHTML='<p><strong>Google Apps Script · TEST: '+H(new Set(verified.map(r=>r.shift)).size)+'/2 ca xác minh.</strong> Không phải báo cáo chính thức.</p>'+data.receipts.map(r=>'<p>TEST '+H(r.service_date)+' · '+H(r.shift)+' · '+H(stateLabels[r.state]||'Chưa xác minh')+' · Lượt '+H(r.attempts)+'/4'+(r.confirmed_at?' · '+H(new Date(r.confirmed_at).toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'})):'')+'</p>').join('');
     }catch{if(el.isConnected&&role()==='ADMIN'&&user()?.id===uid)testOut.textContent='Chưa đọc được nhật ký upload TEST. Không xác nhận thành công.';}
   };
   const labels={VERIFIED_MEASUREMENTS:'Nguồn kết quả đo thực tế',SIGNATURE_AUTHORIZATION:'Quyền chữ ký theo từng ca',ROSTER_ID_MAPPING:'Xác nhận mã và họ tên 7 cán bộ',DRIVE_WRITE_PERMISSION:'Quyền ghi và xác minh kho Drive chính thức',CLEAN_PDF_TEMPLATE:'Mẫu PDF sạch',OFFICIAL_TEMPLATE_APPROVAL:'Duyệt mẫu chính thức'};
   const states={CANDIDATE:'Có mã người trực dự kiến',ROSTER_INCOMPLETE:'Lịch thiếu mã ca trước người đủ điều kiện',ROSTER_WARNING:'Cảnh báo cột ngày',ROSTER_MAPPING_REQUIRED:'Danh sách cán bộ không khớp',NO_ELIGIBLE:'Không có người trực đủ điều kiện',DATE_UNAVAILABLE:'Ngày không có trong lịch',ROSTER_ACCESS:'Không đọc được Drive lịch',ROSTER_UNAVAILABLE:'Chưa đọc được lịch',ROSTER_INVALID:'Lịch không hợp lệ',DRIVE_ACCESS:'Máy chủ chưa có quyền truy cập nơi lưu',YEAR_NOT_CONFIGURED:'Chưa cấu hình thư mục năm',MONTH_FOUND_WRITER_UNVERIFIED:'Đã thấy thư mục tháng, chưa có quyền ghi',MONTH_UNAVAILABLE:'Không xác minh được thư mục tháng',CHECK_FAILED:'Kiểm tra Drive thất bại',NOT_CHECKED:'Chưa kiểm tra Drive',PENDING:'Đang chờ',RUNNING:'Đang kiểm tra',BLOCKED:'Khóa xuất chính thức',DISPATCH_FAILED:'Lỗi gọi máy chủ',TIMEOUT:'Chưa có kết quả máy chủ',DRAFT_READY:'Có PDF nháp',DRAFT_UNAVAILABLE:'Chưa tạo được PDF nháp'};
   const refresh=async()=>{
     if(role()!=='ADMIN'||user()?.id!==uid||!el.isConnected)return;
     out.textContent='Đang đọc trạng thái máy chủ…';
     try{
       let {data,error}=await db().rpc('manager_alcohol_v223_status');
       if(error){const old=await db().rpc('manager_alcohol_v221_status');if(old.error||old.data?.official_enabled!==false)throw Error('Chưa xác minh chế độ máy chủ');if(el.isConnected&&role()==='ADMIN'&&user()?.id===uid)out.textContent='Máy chủ đang sử dụng monitor V2.21; chưa có kiểm tra Drive V2.23.';return}
       if(!el.isConnected||role()!=='ADMIN'||user()?.id!==uid)return;
       if(data?.mode!=='READINESS_ONLY'||data?.official_enabled!==false)throw Error('Chưa xác minh chế độ máy chủ');
       const blockers=Array.isArray(data.blockers)?data.blockers:[],checks=Array.isArray(data.checks)?data.checks:[];
       out.innerHTML='<p><strong>Chưa upload báo cáo chính thức.</strong> Thiếu: '+blockers.map(b=>H(labels[b]||b)).join(' · ')+'</p>'+
        (checks.length?'<div style="overflow:auto"><table><thead><tr><th>Ngày / ca</th><th>Lượt</th><th>Lịch Drive</th><th>Drive lưu trữ</th><th>Trạng thái</th><th>PDF NHÁP</th></tr></thead><tbody>'+checks.map(c=>'<tr><td>'+H(c.service_date)+' · '+H(c.shift)+'</td><td>'+H(Number(c.slot)+1)+'/4</td><td>'+H(states[c.roster_state]||c.roster_state||'—')+(c.candidate_code?' · '+H(c.candidate_code):'')+'</td><td>'+H(states[c.drive_state]||c.drive_state||'—')+'</td><td>'+H(states[c.status]||c.status)+'</td><td>'+((c.draft_state==='DRAFT_READY'&&c.status==='BLOCKED'&&!checks.some(n=>n.service_date===c.service_date&&n.shift===c.shift&&Number(n.slot)>Number(c.slot)))?'<button type="button" class="alcoholDraftDownload" data-date="'+H(c.service_date)+'" data-shift="'+H(c.shift)+'">TẢI NHÁP</button>':H(states[c.draft_state]||'—'))+'</td></tr>').join('')+'</tbody></table></div>':'<p>Chưa đến lượt chạy V2.23. Các lượt TEST không tính báo cáo thật.</p>');
     }catch{if(el.isConnected&&role()==='ADMIN'&&user()?.id===uid)out.textContent='Không đọc được trạng thái máy chủ. Không xác nhận đã chạy hoặc đã gửi.';}
   };
   el.querySelector('#alcoholV221Refresh').onclick=()=>Promise.all([refresh(),refreshTest()]);
   out.addEventListener('click',async e=>{
     const b=e.target.closest('button.alcoholDraftDownload');if(!b||b.disabled||role()!=='ADMIN'||user()?.id!==uid)return;
     const date=b.dataset.date,shift=b.dataset.shift;if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!['S','T'].includes(shift))return;
     b.disabled=true;try{
       const {data,error}=await db().rpc('manager_alcohol_v223_download_draft',{p_date:date,p_shift:shift});
       if(error||data?.mode!=='DRAFT_ONLY'||typeof data.base64!=='string'||data.base64.length>1398104||role()!=='ADMIN'||user()?.id!==uid||!el.isConnected)throw Error('Nháp không còn sẵn sàng');
       const bytes=Uint8Array.from(atob(data.base64),c=>c.charCodeAt(0));
       const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('');
       if(hash!==data.sha256||role()!=='ADMIN'||user()?.id!==uid||!el.isConnected)throw Error('Không xác minh được tệp nháp');
       const url=URL.createObjectURL(new Blob([bytes],{type:'application/pdf'})),a=document.createElement('a');a.href=url;a.download='NHAP_'+date+'_'+(shift==='S'?'SANG':'TOI')+'.pdf';a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);
     }catch{if(el.isConnected&&user()?.id===uid&&role()==='ADMIN')b.textContent='CHƯA TẢI ĐƯỢC';}finally{b.disabled=false}
   });
   await Promise.all([refresh(),refreshTest()]);
 }
 function attachLegacy(k){
   const target={sources:'tab-sources',norms:'tab-norms',shuttle:'tab-shuttle-report',admin:'tab-admin'}[k];
   const node=$(target);
   if(!node){$('v300Page').innerHTML=wrapPanel('Chưa sẵn sàng','Không tìm thấy công cụ đã lưu.');return}
   if(k==='sources')prepareSource(node);
   if(k==='admin'){
     prepareAdmin(node);
     node.querySelector('#rosterAccess')?.remove();
     // Roster grants now appear in the central permissions list.
   }
   $('v300Page').replaceChildren(node);
   node.classList.remove('hidden');
   node.classList.add('v300-embedded');
   if(k==='admin'){
     const setup=node.querySelector('#shuttleZaloSetup');
     if(role()==='ADMIN'){root.RnsRadarAdmin?.mountControlCenter?.(node);void root.SagsShuttleZaloWeb?.bind();void mountAlcoholStatus(node);}
     else if(setup)setup.hidden=true;
   }
   if(k==='sources')root.SagsSecondUI?.refresh?.();
   if(k==='norms')root.SagsMinimumV231?.refresh('norms');
   if(k==='shuttle'){
     const picker=$('shuttleServiceDate');
     if(!picker.value)picker.value=tomorrowVN();
     picker.onchange=()=>{if(!picker.value)picker.value=tomorrowVN();root.SagsShuttleGridV24?.refresh?.();};
     updateTetCountdown();
     // The old shuttle screen displayed exports only. V3.04 mounts the live
     // editable V24 matrix in the same tab and refreshes its confirmed data.
     root.SagsShuttleGridV24?.refresh?.();
     root.SagsShuttleExport?.bind?.();
     root.SagsShuttleExport?.renderPreview?.();
   }
   if(k==='admin'){root.RnsRadarAdmin?.mountControlCenter?.(node);root.RnsRadarAdmin?.loadShared?.();}
 }
 function readableRisk(text){
   const points=String(text??'').split(/;\s+|(?<=[.!?])\s+(?=[A-ZÀ-ỸĐ])/u).map(x=>x.trim()).filter(Boolean);
   return points.map(x=>'<div class="v321-action-row">'+H(x)+'</div>').join('');
 }
 function renderAnalysis(){
  const list=highlights();
  const html=list.filter(x=>x.type!=='pending').map((x,i)=>
   '<article class="v300-risk"><div class="v300-risk-number">'+String(i+1).padStart(2,'0')+'</div><div>'+
   '<div class="v300-risk-title"><h3>'+H(x.title)+'</h3><span>'+H(x.unit)+'</span></div>'+
   '<div class="v321-risk-description"><b>NHẬN ĐỊNH</b>'+readableRisk(x.desc)+'</div>'+
   '<div class="v300-action-note v321-risk-action"><b>PHƯƠNG ÁN</b>'+readableRisk(x.action)+'</div></div></article>').join('');
  $('v300Page').innerHTML=wrapPanel('Nguy cơ cần chuẩn bị trước ca',
   html||'<p class="v300-empty">Chưa xác định nguy cơ đủ căn cứ từ lịch đã có.</p>')+
   wrapPanel('Thông tin cần xác nhận',
    list.filter(x=>x.type==='pending').map(x=>'<p>'+H(x.desc)+'</p>').join('')||
     '<p>Không ghi nhận thiếu xác nhận ở cấp phòng theo dữ liệu đã lưu.</p>')+
   '<div class="v300-cta v409-radar-link"><div><strong>Báo cáo điều hành D+1</strong></div>'+
   (canOpen('report')?'<button class="v300-cta-btn" data-v300-route="report">XEM BẢN DỰ BÁO →</button>':'')+'</div>';
   const radar=$('tab-radar-report');if(radar){$('v300Page').appendChild(radar);radar.classList.remove('hidden');radar.classList.add('v300-embedded');root.SagsRadarReportV28?.preview?.().catch?.(e=>status(e.message,true));}
 }
 async function renderReport(){
   const editable=canWriteModule('report')&&['DH','ADMIN'].includes(role());
   $('v300Page').innerHTML=wrapPanel('Bản xem trước D+1',
    '<div class="v409-actions"><button data-v300-command="preview" class="v300-primary">↻ CẬP NHẬT BÁO CÁO</button>'+
    (editable?'<button data-v300-command="word">XUẤT WORD</button><button data-v300-command="pdf">XUẤT PDF</button>':'')+'</div>'+
    '<details class="v409-options"><summary>Tùy chọn xuất / lịch sử</summary>'+
    (editable?'<label class="v315-pdf-toggle"><input id="v315WorkspaceHidePending" type="checkbox" checked> Ẩn thông tin chưa xác nhận khi xuất PDF</label><button data-v300-command="archive-report">LƯU LỊCH SỬ</button>':'')+
    '<div id="v354History" class="v354-history"></div></details><div class="v300-report-preview" id="v300ReportPreview"><p class="v300-hint">Đang tổng hợp báo cáo từ dữ liệu hiện có…</p></div>');
   await previewReport();await loadReportHistory();
 }
 const viberBookingKey=d=>'sags.manager.viber.booking.v1.'+(user()?.id||'')+'.'+d;
 const viberBookingSession=new Map();
 function readViberBooking(d){const key=viberBookingKey(d);try{return viberBookingSession.get(key)||JSON.parse(localStorage.getItem(key)||'{}')}catch{return viberBookingSession.get(key)||{}}}
 const viberAirlineSession=new Map();
 const viberAirlineKey=uid=>'sags.manager.viber.airlines.v1.'+uid;
 function readViberAirlines(){const key=viberAirlineKey(user()?.id||'');try{return root.SagsProductionV362.airlineOverrides((viberAirlineSession.get(key)||JSON.parse(localStorage.getItem(key)||'[]')).filter(x=>!['LO','JG'].includes(String(x?.code||'').trim().toUpperCase())))}catch{return []}}
 function saveViberAirlines(uid,rows){if(!canWriteModule('viber-report'))throw Error('Tài khoản chỉ xem.');if(user()?.id!==uid||!canOpen('viber-report'))throw Error('Phiên đã thay đổi.');const key=viberAirlineKey(uid),clean=root.SagsProductionV362.airlineOverrides(rows);localStorage.setItem(key,JSON.stringify(clean));viberAirlineSession.set(key,clean);return clean}
 const viberManualKey=d=>'sags.manager.viber.manual.v1.'+(user()?.id||'')+'.'+d;
 function readViberManual(d){try{return root.SagsProductionV362.manualLegs(JSON.parse(localStorage.getItem(viberManualKey(d))||'[]'))}catch{return []}}
 function saveViberManual(d,rows){if(!canWriteModule('viber-report'))throw Error('Tài khoản chỉ xem.');const valid=root.SagsProductionV362.manualLegs(rows);localStorage.setItem(viberManualKey(d),JSON.stringify(valid));return valid}
 function viberBookingValues(){return {pax:$('v52ViberPax')?.value??'',load:$('v52ViberLoad')?.value??''}}
 function rememberViberBooking(d){const key=viberBookingKey(d),raw=viberBookingValues();viberBookingSession.set(key,raw);try{localStorage.setItem(key,JSON.stringify(raw))}catch{}return raw}
 function renderViberReport(){
   const dest=$('v300Page'),day=viberDay();
   if(!canOpen('viber-report')||!dest)return;
   const api=root.SagsProductionV362;
   if(!api){dest.innerHTML=wrapPanel('Báo cáo Viber','<p class="v300-error">Chưa nạp công cụ xuất ảnh. Vui lòng tải lại trang.</p>');return;}
   const saved=readViberBooking(day);
   if(!canWriteModule('viber-report')){
      dest.innerHTML=wrapPanel('Kế hoạch sản lượng · '+H(day),'<label>Ngày khai thác<input id="viberServiceDate" type="date" value="'+H(day)+'"></label><textarea readonly rows="4" class="v409-message">'+H(api.message(day))+'</textarea>');
      $('viberServiceDate').onchange=e=>{viberSelectedDay=e.target.value||tomorrowVN();renderViberReport()};return;
   }
   dest.innerHTML=wrapPanel('Kế hoạch sản lượng · '+H(day),
    '<label for="viberServiceDate">Ngày khai thác<input id="viberServiceDate" type="date" value="'+H(day)+'"></label>'+
    '<div class="v409-actions v409-viber-actions"><button class="v300-primary" data-v300-command="production-image">XUẤT ẢNH PNG</button><button data-v300-command="copy-production-message">SAO CHÉP NỘI DUNG GỬI</button></div>'+
    '<details class="v52-viber-booking"><summary>Khách trung bình / Load · tùy chọn</summary><div class="v52-viber-inputs"><label>Khách/chuyến<input id="v52ViberPax" type="number" min="0" max="1000" step="1" placeholder="Tự động" value="'+H(saved.pax??'')+'"></label><label>Load (%)<input id="v52ViberLoad" type="number" min="0" max="100" step="0.1" placeholder="Tự động" value="'+H(saved.load??'')+'"></label></div><small>Để trống: tự tính theo lịch và ngày. Số tự tính khi thiếu PAX là ước lượng kế hoạch, không phải booking/config đã xác nhận.</small></details>'+
    '<details class="v52-viber-booking" id="v62Airlines"><summary>Bổ sung hãng hàng không</summary><div class="v52-viber-inputs"><label>Mã hãng<input id="v62AirlineCode" maxlength="2" placeholder="VD: XX" autocomplete="off"></label><label>Tên hãng<input id="v62AirlineName" maxlength="60" placeholder="Tên hãng hàng không"></label><label>Nhóm<select id="v62AirlineGroup"><option value="PAXQT">PAX quốc tế</option><option value="AIRLINE">Dòng hãng riêng (QN/QT)</option><option value="CGO">Freighter/Cargo</option></select></label></div><button type="button" id="v62AirlineSave">＋ THÊM HÃNG</button><button type="button" id="v62AirlineCancel" hidden>HỦY SỬA</button><div id="v62AirlineRows"></div><p id="v62AirlineStatus" role="status"></p><small>Lưu theo tài khoản trên trình duyệt này. LO và JG đã được thiết lập sẵn.</small></details>'+
    '<details class="v52-viber-booking"><summary>Bổ sung chuyến phát sinh (nhập tay)</summary><div class="v52-viber-inputs"><label>Số hiệu<input id="v12ManualNo" placeholder="JG1234" maxlength="10"></label><label>Chiều<select id="v12ManualSide"><option value="arrival">ĐẾN</option><option value="departure">ĐI</option></select></label><label>Sân bay đối tác<input id="v12ManualAirport" placeholder="CGO" maxlength="3"></label><label>Loại tàu<input id="v12ManualType" placeholder="B738" maxlength="5"></label><label>STA/STD (LT)<input id="v12ManualTime" placeholder="08:40" maxlength="6"></label><label>Tính chất<select id="v12ManualNature"><option value="PAX">PAX</option><option value="CGO">CGO</option><option value="FERRY">FERRY</option></select></label><label>Số khách (nếu có)<input id="v12ManualPax" type="number" min="0" max="1000" placeholder="TBA"></label></div><button type="button" id="v12ManualAdd">＋ THÊM CHUYẾN</button><div id="v12ManualRows"></div><p id="v12ManualStatus" role="status"></p><small>Chỉ bổ sung ảnh Viber theo ngày; nếu chuyến đã xuất hiện trong lịch, ưu tiên lịch và không cộng trùng. Charter: thêm ## trước số hiệu.</small></details>'+
    '<label class="v409-message-label" for="v367ProductionMessage">Nội dung gửi kèm ảnh</label><textarea id="v367ProductionMessage" readonly rows="4" class="v409-message">'+H(api.message(day))+'</textarea>');
   $('viberServiceDate').addEventListener('change',event=>{viberSelectedDay=event.target.value||tomorrowVN();renderViberReport();});
   for(const id of ['v52ViberPax','v52ViberLoad'])$(id).addEventListener('input',()=>rememberViberBooking(day));
   const manualStatus=$('v12ManualStatus'),manualList=$('v12ManualRows');
   const manualFields={no:'No',side:'Side',airport:'Airport',type:'Type',time:'Time',nature:'Nature',pax:'Pax'};
   const renderManual=()=>{manualList.replaceChildren();readViberManual(day).forEach((r,i)=>{const line=document.createElement('div');line.className='v409-actions';const desc=document.createElement('span');desc.textContent=r.no+' · '+(r.side==='arrival'?'ĐẾN':'ĐI')+' · '+r.airport+' · '+r.type+' · '+r.time+' · '+r.nature;const del=document.createElement('button');del.type='button';del.textContent='Xóa';del.setAttribute('aria-label','Xóa chuyến '+r.no);del.addEventListener('click',()=>{try{saveViberManual(day,readViberManual(day).filter((_,j)=>i!==j));renderManual();manualStatus.textContent='Đã xóa.'}catch(e){manualStatus.textContent=e.message}});line.append(desc,del);manualList.append(line)})};
   $('v12ManualAdd').addEventListener('click',()=>{try{const row=Object.fromEntries(Object.entries(manualFields).map(([k,v])=>[k,$('v12Manual'+v).value]));saveViberManual(day,[...readViberManual(day),row]);for(const k of ['No','Airport','Type','Time','Pax'])$('v12Manual'+k).value='';renderManual();manualStatus.textContent='Đã thêm chuyến.'}catch(e){manualStatus.textContent=e.message}});renderManual();
   const uid=user().id,code=$('v62AirlineCode'),name=$('v62AirlineName'),group=$('v62AirlineGroup'),save=$('v62AirlineSave'),cancel=$('v62AirlineCancel'),list=$('v62AirlineRows'),msg=$('v62AirlineStatus');let editing=null;
   const reset=()=>{editing=null;code.value='';name.value='';group.value='PAXQT';save.textContent='＋ THÊM HÃNG';cancel.hidden=true};
   const refresh=()=>{list.replaceChildren();const rows=readViberAirlines();for(const x of rows){const line=document.createElement('div');line.className='v409-actions';const label=document.createElement('span');label.textContent=x.code+' – '+x.name+' · '+(x.group==='PAXQT'?'PAX quốc tế':x.group==='CGO'?'Freighter/Cargo':'Dòng hãng riêng');line.append(label);for(const [title,action] of [['Sửa',()=>{editing=x.code;code.value=x.code;name.value=x.name;group.value=x.group;save.textContent='LƯU HÃNG';cancel.hidden=false}],['Xóa',()=>{try{saveViberAirlines(uid,readViberAirlines().filter(a=>a.code!==x.code));if(editing===x.code)reset();refresh();msg.textContent='Đã xóa '+x.code}catch(e){msg.textContent=e.message}}]]){const b=document.createElement('button');b.type='button';b.textContent=title;b.setAttribute('aria-label',title+' hãng '+x.code);b.addEventListener('click',action);line.append(b)}list.append(line)}};
   code.addEventListener('input',()=>{code.value=code.value.toUpperCase()});cancel.addEventListener('click',reset);save.addEventListener('click',()=>{try{const next=readViberAirlines().filter(a=>a.code!==editing);next.push({code:code.value,name:name.value,group:group.value});saveViberAirlines(uid,next);reset();refresh();msg.textContent='Đã lưu danh sách hãng.'}catch(e){msg.textContent=e.message}});refresh();
 }
 async function loadReportHistory(){
   const target=$('v354History'),day=date();if(!target||!root.SagsReportHistoryV354)return;
   try{const rows=await root.SagsReportHistoryV354.list(db(),day);if(target!==$('v354History')||day!==date())return;
     target.innerHTML='<details><summary>LỊCH SỬ BÁO CÁO · 7 NGÀY TRƯỚC + NGÀY ĐANG CHỌN ('+rows.length+' bản mới nhất)</summary>'+(rows.length?'<div class="v354-history-list">'+rows.map(x=>'<button data-v300-command="open-archive" data-id="'+Number(x.id)+'">'+H(x.service_date)+' · Lần '+Number(x.revision)+' · XEM BẢN LƯU</button>').join('')+'</div>':'<p>Chưa có bản báo cáo được lưu. Lịch bay đã lưu trước đây vẫn dùng để phân tích; không tạo giả báo cáo cũ.</p>')+'</details>';
   }catch(e){target.textContent='Chưa tải được lịch sử: '+e.message;}
 }
 async function saveReportHistory(){if(!canWriteModule('report'))return status('Tài khoản chỉ xem.',true);try{if($('v300ReportPreview')?.querySelector('[data-v354-archived]'))return status('Bản này đã được lưu trong lịch sử.');await root.SagsReportV19.archiveLatest();status('ĐÃ LƯU LỊCH SỬ BÁO CÁO NGÀY '+date());await loadReportHistory();}catch(e){status('Chưa lưu được lịch sử: '+e.message,true)}}
 async function openReportArchive(id){const dest=$('v300ReportPreview');if(!dest)return;try{const saved=await root.SagsReportHistoryV354.read(db(),id);if(dest!==$('v300ReportPreview'))return;dest.innerHTML=root.SagsReportV19.renderHtml(saved);dest.querySelector('.v19-report-sheet')?.setAttribute('data-v354-archived','1');status('Đang xem bản lịch sử '+saved.c.date+' · Lần '+saved.c.revision+'. Bấm CẬP NHẬT BÁO CÁO để trở về báo cáo hiện hành.');}catch(e){status('Chưa mở được lịch sử: '+e.message,true)}}
 async function previewReport(){
   const dest=$('v300ReportPreview');if(!dest)return;
   dest.innerHTML='<p class="v300-hint">Đang tổng hợp báo cáo theo ngày '+H(date())+'…</p>';
   try{
     if(!root.SagsReportV19)throw Error('Chưa nạp công cụ báo cáo.');
     await root.SagsReportV19.preview();
     const src=$('v19ReportPreview')?.querySelector('.v19-report-sheet');
     if(!src)throw Error(($('v19ReportPreview')?.textContent||'').trim()||'Chưa có lịch hợp lệ để lập báo cáo');
     dest.replaceChildren(src.cloneNode(true));
     status('Đã tạo bản xem trước từ nguồn dữ liệu ngày '+date()+'.');
     if(canWriteModule('report')&&['DH','ADMIN'].includes(role())){try{await root.SagsReportV19.archiveLatest();await loadReportHistory();}catch(e){status('Bản xem trước đã tạo, nhưng chưa lưu được lịch sử: '+e.message,true);}}
   }catch(e){dest.innerHTML='<div class="v300-error">CHƯA TẠO ĐƯỢC: '+H(e.message)+'</div>';status('Báo cáo chưa sẵn sàng: '+e.message,true)}
 }
 async function copyProductionMessage(){
   if(view!=='viber-report'||!canOpen('viber-report'))return;
   const field=$('v367ProductionMessage');if(!field)return;
   field.value=root.SagsProductionV362.message(viberDay());
   try{
     if(navigator.clipboard?.writeText)await navigator.clipboard.writeText(field.value);
     else throw Error('Clipboard unavailable');
     status('Đã sao chép nội dung gửi kèm ảnh.');
   }catch(e){field.focus();field.select();status('Nội dung đã được chọn. Bấm Ctrl+C hoặc Sao chép để gửi.');}
 }
 async function exportProductionImage(button){
   if(view!=='viber-report'||!canOpen('viber-report')||button.disabled)return;
   const day=viberDay();button.disabled=true;
   try{status('Đang tổng hợp lịch bay và dữ liệu so sánh…');
     const override={...rememberViberBooking(day),airlines:readViberAirlines(),manualByDay:Object.fromEntries([-7,-1,0].map(n=>{const d=root.SagsProductionV362.dateshift(day,n);return [d,readViberManual(d)]}))};
     const result=await root.SagsProductionV362.exportImage(db(),day,()=>view==='viber-report'&&day===viberDay()&&canOpen('viber-report'),override);
     const field=$('v367ProductionMessage');if(field)field.value=result.message;
     status('Đã xuất '+result.filename+' · Sao chép nội dung gửi kèm ảnh bằng nút SAO CHÉP'+(result.missing.length?' · Thiếu lịch sử '+result.missing.join(', '):'')+(result.unknown?' · Chưa phân loại: '+(result.unresolved||[]).map(x=>x.no+' '+x.side+' ('+x.reason+')').join(', '):''));
   }catch(e){status('Chưa xuất được ảnh sản lượng: '+e.message,true);}finally{button.disabled=false;}
 }
 async function exportReport(ext){
   if(!['DH','ADMIN'].includes(role()))return;
   if(!$('v300ReportPreview')?.querySelector('.v19-report-sheet'))await previewReport();
   const src=$('v300ReportPreview')?.querySelector('.v19-report-sheet');
   if(!src)return;
   try{
     if(!root.SagsOfficeExportV29)throw Error('Công cụ xuất Word/PDF chưa sẵn sàng.');
     const target='DỰ BÁO KHAI THÁC NGÀY '+src.dataset.reportDate.split('-').reverse().join('.')+'.'+ext;
     const hidePendingWarnings=ext==='pdf'&&$('v315WorkspaceHidePending')?.checked===true;
     await root.SagsOfficeExportV29.exportElement(src,ext,target,{hidePendingWarnings});
     status('Đã xuất '+target+'.');
   }catch(e){status('Chưa xuất được '+ext.toUpperCase()+': '+e.message,true)}
 }
 async function saveDepartment(u){
   if(saving||!allowed(u))return;
   if(loading||!state||stateDay!==date())return status('Chưa đồng bộ dữ liệu đúng ngày. Bấm Đồng bộ trước khi lưu.',true);
   const page=$('v300Page'),now=new Date().toISOString(),day=date();
   const items=[],details={...(getUnitPlan(u)?.details||{})};
   const sum={SÁNG:0,ĐÊM:0};
   for(const el of page.querySelectorAll('[data-v300-staff]')){
     const v=el.value.trim();if(!v)continue;
     const n=num(v);if(!Number.isInteger(n)||n<0||n>9999)return status('Quân số phải là số nguyên 0–9999.',true);
     const [role_code,shift]=el.dataset.v300Staff.split('|');
     const morning=shift==='SÁNG';sum[shift]+=n;
     items.push({service_date:day,unit:u,role_code,shift,
       start_min:morning?495:1095,end_min:morning?1095:1935,quantity:n,
       confirmed_by:user().id,confirmed_at:now});
   }
   if(u==='DH'){
     for(const el of page.querySelectorAll('[data-v319-dh-total]')){
       const k=el.dataset.v319DhTotal,v=el.value.trim();
       if(v==='')continue; // Preserve saved value when not edited; never infer from COORD.
       const n=num(v);
       if(!Number.isInteger(n)||n<0||n>9999)return status('Tổng nhân sự Phòng ĐH phải là số nguyên 0–9999.',true);
       details['pvb_'+k]=String(n);
       details['pvb_'+k+'_status']='PENDING';details['pvb_'+k+'_required']='';
     }
   }
   for(const el of page.querySelectorAll('[data-v300-note]'))details[el.dataset.v300Note]=el.value.trim();
   if(items.length&&['KTS','PVHK'].includes(u))details.personnel_structure='V3.20';
   if(items.length&&!['DH','KTS','PVHK'].includes(u)){
     const activeShifts=new Set(items.map(x=>x.shift));
     for(const sh of activeShifts){
       const k=sh==='SÁNG'?'morning':'night';
       // Total staffing is a rollup, not independently typed by each unit.
       // The confirmation is NOT a positive sufficiency judgement.
       details['pvb_'+k]=String(sum[sh]);
       details['pvb_'+k+'_status']='PENDING';
       details['pvb_'+k+'_required']='';
     }
   }
   let issue=null,cargo=[],gseChanges=[];
   if(u==='KTS'){
     const field=k=>page.querySelector('[data-v300-issue="'+k+'"]')?.value.trim()||'';
     const id=field('id'),fault=field('fault'),impact=field('impact'),
       workaround=field('workaround'),expected=field('expected_return');
     const statusValue=field('status')||'OUT_OF_SERVICE';
     if(id){
       if(id.length<2||(!fault&&statusValue!=='RETURNED'))
         return status('Thiết bị cần mã và nội dung hạn chế; phục hồi cần mã thiết bị.',true);
       const previous=state.issues.find(x=>x.equipment_id===id&&x.service_date===day);
       const chosen=page.querySelector('[data-v329-issue-picker]')?.value||'';
       if(previous&&chosen!==id)
         return status('GSE '+id+' đã có dữ liệu lưu. Hãy chọn mã này ở mục Chỉnh sửa thiết bị đã báo để tránh ghi đè nhầm nội dung cũ.',true);
       issue={service_date:day,equipment_id:id,equipment_group:previous?.equipment_group||'OTHERS',
         issue_status:statusValue,fault:fault||previous?.fault||'Thiết bị đã phục hồi',
         impact,workaround,expected_return:expected,
         updated_by:user().id,updated_at:now};
     }else if(fault||impact||workaround||expected){
       return status('GSE: cần nhập mã thiết bị trước khi xác nhận nội dung.',true);
     }
     for(const el of page.querySelectorAll('[data-v300-gse]')){
       const original=state.gse.find(x=>x.code===el.dataset.v300Gse),newValue=el.value.trim();
       if(!original||!newValue||String(original.ready_count??'')===newValue)continue;
       const n=num(newValue);
       if(!Number.isInteger(n)||n<0||n>original.catalog_total||
          (original.ready_a330_count!=null&&n<original.ready_a330_count))
          return status('Giá trị khả dụng không hợp lệ cho '+el.dataset.v300Gse+'; cần kiểm tra số A330 khả dụng.',true);
       gseChanges.push({...original,ready_count:n,service_date:day,confirmed_by:user().id,confirmed_at:now,updated_at:now});
     }
   }
   if(u==='KHO'){
     const model=root.SagsCargoBookingV320;
     if(!model)return status('Chưa tải được bộ quy đổi booking KG/TẤN.',true);
     const pairs=getFlights(),detail=state?.snap2?.payload?.source_detail||
       state?.snap1?.payload?.source_detail||{};
     const hasSchedule=pairs.length||detail.departures?.length||detail.arrivals?.length;
     const seen=new Set();
     for(const row of page.querySelectorAll('[data-v300-cargo-row]')){
       const side=row.dataset.v320CargoSide;
       const flight_no=model.normalize(row.querySelector('[data-v300-cargo="flight"]')?.value),
         entered=(row.querySelector('[data-v300-cargo="kg"]')?.value||'').trim(),
         unit=row.querySelector('[data-v300-cargo="unit"]')?.value||'',
         pcs=(row.querySelector('[data-v300-cargo="pcs"]')?.value||'').trim(),
         ready=(row.querySelector('[data-v300-cargo="ready"]')?.value||'').trim();
       if(!flight_no&&!entered&&!pcs&&!ready)continue;
       if(!/^[A-Z0-9]{2,20}$/.test(flight_no)||entered==='')
         return status('Kho: mỗi dòng phải có số hiệu chuyến và khối lượng booking.',true);
       if(!['departure','arrival'].includes(side))return status('Không xác định được bảng HÀNG ĐI / HÀNG ĐẾN.',true);
       const matched=model.direction(flight_no,pairs,detail);
       if(hasSchedule&&matched!==side)
         return status('Kho: '+flight_no+' không khớp danh sách chuyến '+(side==='departure'?'ĐI':'ĐẾN')+
           ' trong lịch đã nhập. Kiểm tra số hiệu trước khi lưu.',true);
       if(seen.has(flight_no))return status('Kho: booking '+flight_no+' bị nhập trùng.',true);
       seen.add(flight_no);
       const kg=model.toKg(entered,unit),qty=pcs===''?null:Number(pcs);
       if(kg==null)return status('Kho: booking '+flight_no+' chưa hợp lệ. Chọn đúng KG hoặc TẤN; khối lượng phải quy đổi thành số kg hợp lệ.',true);
       if(qty!=null&&(!Number.isInteger(qty)||qty<0))return status('Kho: PCS '+flight_no+' phải là số nguyên không âm.',true);
       const ready_by_min=ready?Number(ready.split(':')[0])*60+Number(ready.split(':')[1]):null;
       const original=(state.cargo||[]).find(x=>model.normalize(x.flight_no)===flight_no);
       if(original&&Number(original.cargo_kg)===kg&&Number(original.cargo_pcs??-1)===Number(qty??-1)&&
          Number(original.ready_by_min??-1)===Number(ready_by_min??-1))continue;
       cargo.push({service_date:day,flight_no,cargo_kg:kg,cargo_pcs:qty,ready_by_min,
         plan_note:original?.plan_note||'',updated_by:user().id,updated_at:now});
     }
   }
   const noException=!!page.querySelector('[data-v300-no-exception]')?.checked;
   if(noException)details.no_new_exceptions='YES';
   else details.no_new_exceptions='';
   if(!['DH','PVHK','KTS','KHO'].includes(u)&&!noException&&!items.length&&!(u==='DH'&&[...page.querySelectorAll('[data-v319-dh-total]')].some(el=>el.value.trim()))&&!issue&&!cargo.length&&!gseChanges.length&&
      !(noteFields[u]||[]).some(([key])=>details[key]))return status('Chưa có dữ liệu để xác nhận. Có thể quay lại khi có nguồn.',true);
   saving=true; const endWrite=managerBeginWrite();const saveBtn=page.querySelector('[data-v300-command="save"]');
   if(saveBtn)saveBtn.disabled=true;status('Đang lưu và kiểm tra các nguồn đã cập nhật…');
   try{
     const write=async(promise,label)=>{const r=await promise;if(r.error)throw Error(label+': '+r.error.message);}
     if(items.length)await write(db().from('ops_staff_capacity').upsert(items,{onConflict:'service_date,unit,role_code,shift'}),'Quân số');
     if(gseChanges.length)await write(db().from('ops_gse_capacity').upsert(gseChanges,{onConflict:'service_date,code'}),'GSE');
     if(issue)await write(db().from('ops_gse_issues').upsert(issue,{onConflict:'service_date,equipment_id'}),'Thiết bị hạn chế');
     if(cargo.length)await write(db().from('ops_warehouse_cargo_plan').upsert(cargo,{onConflict:'service_date,flight_no'}),'Kho hàng');
     const old=getUnitPlan(u);
     await write(db().from('ops_unit_forecasts').upsert({
       service_date:day,unit:u,details,status:'CONFIRMED',revision:(old?.revision||0)+1,
       confirmed_by:user().id,confirmed_at:now,updated_by:user().id,updated_at:now
     },{onConflict:'service_date,unit'}),'Xác nhận đơn vị');
     const checked=await refresh();
     if(!checked||stateDay!==day||!state?.plans?.some(x=>x.unit===u&&x.status==='CONFIRMED'&&Number(x.revision)===(old?.revision||0)+1))
       throw Error('Đã gửi dữ liệu nhưng chưa đọc lại được xác nhận mới từ máy chủ');
     managerRememberDate();
     status('ĐÃ LƯU & XÁC NHẬN '+tagUnit[u]+' ngày '+day+' trên máy chủ.');
   }catch(e){status('Lưu chưa hoàn chỉnh: '+e.message+'. Kiểm tra dữ liệu trước khi lưu lại.',true)}
   finally{saving=false;endWrite();if(saveBtn)saveBtn.disabled=false;}
 }
 async function copyPrevious(u){
   if(!allowed(u)||!db())return;
   const today=date(),d=new Date(today+'T00:00:00Z');
   if(!Number.isFinite(d.getTime()))return status('Ngày khai thác chưa hợp lệ.',true);
   d.setUTCDate(d.getUTCDate()-1);
   const before=d.toISOString().slice(0,10);
   const answer=await db().from('ops_staff_capacity').select('role_code,shift,quantity,confirmed_at')
     .eq('service_date',before).eq('unit',u);
   if(answer.error)return status('Không tải được quân số tham khảo: '+answer.error.message,true);
   let count=0;
   for(const row of answer.data||[]){
     if(!row.confirmed_at)continue;
     const selector='[data-v300-staff="'+row.role_code+'|'+row.shift+'"]';
     const input=$('v300Page')?.querySelector(selector);
     if(input&&input.value===''){input.value=String(row.quantity);count++;}
   }
   status(count?'Đã điền tham khảo '+count+' ô quân số từ ngày '+before+
     '. Cần kiểm tra và bấm XÁC NHẬN cho ngày '+today+'; chưa tự lưu.':
     'Không có quân số đã xác nhận ở ngày '+before+' để tham khảo.');
 }
 function handleClick(e){
   const route=e.target.closest('[data-v300-route]');if(route){const target=route.dataset.v300Route;go(target==='report'&&!BTGD_ROUTES.includes(view)&&canOpen('sources')?'sources':target);return}
   if(!canOpen(view))return;
   const command=e.target.closest('[data-v300-command]');if(!command)return;
   const cmd=command.dataset.v300Command;
   if(cmd==='quick-shift-report'){
     if(!user()||!['DH','ADMIN'].includes(role()))return;
     go('quick-shift-report');
     return;
   }
   if(cmd==='add-cargo'){
     const side=command.dataset.side==='arrival'?'arrival':'departure';
     $('v320CargoBody'+side)?.insertAdjacentHTML('beforeend',cargoEntryRow({},side));
     updateCargoTotals();updateUnitPreview();return;
   }
   if(cmd==='clear-note'){
     const key=command.dataset.noteKey;
     const input=[...($('v300Page')?.querySelectorAll('[data-v300-note]')||[])]
       .find(el=>el.dataset.v300Note===key);
     if(input){
       if(input.value.trim()&&!confirm('Bỏ nội dung ô này khỏi bản đang nhập? Dữ liệu đã lưu chỉ đổi sau khi xác nhận.'))return;
       input.value='';updateUnitPreview();
       status('Đã xóa nội dung trên biểu mẫu. Bấm LƯU & XÁC NHẬN PHÒNG để cập nhật báo cáo.');
     }
     return;
   }
   if(cmd==='clear-issue'){
     const editor=$('v300Page');
     const had=[...(editor?.querySelectorAll('[data-v300-issue]')||[])]
       .some(el=>el.dataset.v300Issue!=='status'&&String(el.value||'').trim());
     if(had&&!confirm('Xóa nội dung GSE đang nhập? Dữ liệu đã lưu sẽ không bị xóa.'))return;
     clearIssueEditor();status('Đã bỏ nội dung thiết bị đang nhập; bản đã lưu không thay đổi.');return;
   }
   if(cmd==='delete-cargo'){deleteCargoRow(command);return;}
   if(cmd==='account-menu'){root.SagsAccountMenuV407?.open();return;}
   if(cmd==='mobile-menu'){const open=$('v300Root').classList.toggle('v348-menu-open');command.setAttribute('aria-expanded',String(open));
     if(open)($('v300Nav').querySelector('[aria-current=page]')||$('v300Nav').querySelector('button'))?.focus();
     return;}
   if(cmd==='refresh'){if(saving)return;refresh();}
   if(cmd==='save')saveDepartment(command.dataset.unit);
   if(cmd==='copy-previous')copyPrevious(command.dataset.unit);
   if(cmd==='archive-report')saveReportHistory();
   if(cmd==='open-archive')openReportArchive(command.dataset.id);
   if(cmd==='production-image')exportProductionImage(command);
   if(cmd==='copy-production-message')copyProductionMessage();
   if(cmd==='preview')previewReport();
   if(cmd==='word')exportReport('docx');
   if(cmd==='pdf')exportReport('pdf');
 }
 function closeMobileMenu(restoreFocus){
   const shell=$('v300Root');
   if(!shell?.classList.contains('v348-menu-open'))return;
   shell.classList.remove('v348-menu-open');
   const toggle=shell.querySelector('.v348-mobile-menu');
   toggle.setAttribute('aria-expanded','false');
   if(restoreFocus)toggle.focus({preventScroll:true});
 }
 function go(k){
   if(!canOpen(k))return;
   if(view==='radio-custody'&&k!==view&&$('managerRadioFrame')?.contentWindow?.SagsRadioEmbedded?.canLeave()===false)return status('Đang thao tác bộ đàm. Đóng biểu mẫu hoặc hoàn tất giao dịch trước khi chuyển.',true);
   if(view==='ereport'&&k!==view&&canWriteModule('ereport')&&(root.SagsEreportV371?.busy()||!root.SagsEreportV371?.canLeave()))return;
   if(view==='data-storage'&&k!==view&&root.SagsEreportV371?.busy())return;
   if((view==='read-sign'||view==='admin')&&k!==view&&typeof managerPendingWrites!=='undefined'&&managerPendingWrites)return status('Đang xử lý dữ liệu. Chưa chuyển màn hình.',true);
   if(saving)return status('Đang lưu dữ liệu phòng. Chưa chuyển màn hình.',true);
   const f=$('v368QuickFrame');if(view==='quick-shift-report'&&k!==view&&f?.contentWindow?.SagsQuickShiftCloud?.busy())return status('Đang lưu báo cáo ca trực. Chưa chuyển màn hình.',true);
   const previous=view,erpEntryDay=date();view=k;if(k==='viber-report'&&previous!==k)viberSelectedDay=tomorrowVN();if(k==='shuttle'&&previous!==k&&$('shuttleServiceDate'))$('shuttleServiceDate').value=tomorrowVN();try{localStorage.setItem('sags.manager.route.'+user().id,k);}catch{}
   closeMobileMenu(false);
   if(k==='read-sign'||k==='quick-shift-report'||k==='data-storage'||k==='admin'){if(location.hash!=='#'+k)history.replaceState(null,'','#'+k)}else if(['#quick-shift-report','#read-sign','#data-storage','#admin'].includes(location.hash))history.replaceState(null,'',location.pathname+location.search);
   render();void refreshModuleCaps().then(changed=>{if(changed&&view===k&&!saving&&!(typeof managerPendingWrites!=='undefined'&&managerPendingWrites)){if(!canOpen(k))view='no-access';if(view!=='ereport'||!root.SagsEreportV371?.busy())render()}});if(k==='ereport'&&previous!==k)root.SagsEreportV371?.enter?.(erpEntryDay);
   if(BTGD_ROUTES.includes(k)&&(!state||stateDay!==date()))void refresh();
   if(previous!==k)root.scrollTo?.({top:0,behavior:'instant'});
 }
 async function refreshVisibleCaps(){
  if(!mounted||!user()||document.visibilityState==='hidden'||navigator.onLine===false)return;
  const changed=await refreshModuleCaps();
  if(!changed)return;
  if(view==='home-dashboard'||view==='no-access'||(!saving&&!(typeof managerPendingWrites!=='undefined'&&managerPendingWrites)&&!root.SagsEreportV371?.busy())){
   if(!canOpen(view))view='no-access';render();
  }
 }
 root.addEventListener?.('online',()=>void refreshVisibleCaps());
 root.document?.addEventListener?.('visibilitychange',()=>{if(document.visibilityState==='visible')void refreshVisibleCaps()});
 root.setInterval?.(()=>void refreshVisibleCaps(),60000);
 root.SagsWorkspaceV300={mount,refresh,go,forecast,highlights,_test:{zone,clock,canOpen,tomorrowVN}};
 root.SagsWorkspaceV300.shuttleDay=()=>view==='shuttle'?$('shuttleServiceDate')?.value:'';
 root.SagsWorkspaceV300.isSafeForUpdate=()=>mounted&&view==='home-dashboard'&&!saving;
 root.SagsWorkspaceV300.mountRnsOnly=mountRnsOnly;
 root.SagsWorkspaceV300.quickContext=quickContext;
 root.SagsWorkspaceV300.hasReport=hasReport;
 root.SagsWorkspaceV300.canWriteModule=canWriteModule;
 root.SagsWorkspaceV300.setEreportDay=d=>{const node=$('day');if(view!=='ereport'||!node||!/^\d{4}-\d{2}-\d{2}$/.test(d)||node.value===d)return;node.value=d;managerRememberDate()};
 function managerAccountFullName(u){const member=typeof managerMemberIdentity!=='undefined'?managerMemberIdentity:null;const meta=u?.user_metadata||{};const aliases=[meta.employee_code,meta.username,String(u?.email||'').split('@')[0]].filter(Boolean).map(x=>String(x).trim().toLocaleUpperCase('vi-VN'));const valid=value=>{const n=String(value??'').normalize('NFC').trim().replace(/\s+/g,' ');return /^[\p{L}\p{M}]+(?:[-’'][\p{L}\p{M}]+)*(?: +[\p{L}\p{M}]+(?:[-’'][\p{L}\p{M}]+)*)+$/u.test(n)&&!aliases.includes(n.toLocaleUpperCase('vi-VN'))?n.slice(0,160):''};return valid(member?.userId===u?.id?member.fullName:'')||[meta.full_name,meta.fullname,meta.fullName,meta.display_name].map(valid).find(Boolean)||''}
 root.SagsWorkspaceV300.ereportContext=()=>(canOpen('ereport')||canOpen('data-storage'))&&db()?{db:db(),userId:user().id,accountCode:String(user().user_metadata?.employee_code||user().user_metadata?.username||String(user().email||'').split('@')[0]||''),accountFullName:managerAccountFullName(user()),personalProfile:{fullName:user().user_metadata?.signatureTemplateFullName||managerAccountFullName(user()),signature:user().user_metadata?.signatureTemplateData||user().user_metadata?.signature||user().user_metadata?.signature_data||user().user_metadata?.signatureDataUrl||''},role:role(),canEreport:canOpen('ereport'),canStorage:canOpen('data-storage'),ereportWrite:canWriteModule('ereport'),storageWrite:canWriteModule('data-storage'),selectedDay:date(),loadedFlights:stateDay===date()&&Array.isArray(state?.flights)?state.flights:null,beginWrite:()=>typeof managerBeginWrite==='function'?managerBeginWrite():()=>{}}:null;
 root.SagsWorkspaceV300.radioClient=frame=>{const f=$('managerRadioFrame'),u=user();return u&&f?.contentWindow===frame&&f.dataset.owner===u.id&&canOpen('radio-custody')?db():null};
})(window);

