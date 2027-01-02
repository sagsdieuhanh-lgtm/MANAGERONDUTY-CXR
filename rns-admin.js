'use strict';
(function(){
 const $=id=>document.getElementById(id);
 const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const validFullName=(name,email='')=>{const n=String(name??'').normalize('NFC').trim().replace(/\s+/g,' ');return n.length<=120&&/^[\p{L}\p{M}]+(?:[-’'][\p{L}\p{M}]+)*(?: +[\p{L}\p{M}]+(?:[-’'][\p{L}\p{M}]+)*)+$/u.test(n)&&n.toLocaleUpperCase('vi-VN')!==String(email).split('@')[0].toLocaleUpperCase('vi-VN')};
 const roles={ADMIN:'ADMIN',DH:'ĐIỀU HÀNH',KTS:'PVSĐ',PVHK:'PVHK',KHO:'KHO HÀNG',QA:'QA',IT:'IT',VIEWER:'CHỈ XEM'};
 let loading=null,accounts=[],picked=null,accountBusy=false,loaded=false,adminPanel=null,adminTab='accounts',bulkBusy=false;
 const bulkTargets=new Set();
 let tierLoaded=false,tierAvailability='unknown',tierCaps=new Map(),rosterLoaded=false,rosterGrants=new Map();
 const tierLabels={none:"KHÔNG CẤP",view:"CHỈ XEM",manage:"QUẢN LÝ",admin:"ADMIN MODULE",legacy:"THEO QUYỀN CŨ"};
 const capKey=(id,k)=>id+":"+k;
 const tierEligible=x=>x.radar_active===true&&x.radar_unit!=="ADMIN"&&x.rns_role!=="admin";
 const mobileAdmin=matchMedia('(max-width: 850px), (pointer: coarse)');
 mobileAdmin.addEventListener('change',()=>{const overview=$('paStatsDisclosure');if(overview)overview.open=!mobileAdmin.matches;if(loaded&&!bulkBusy)filter()});
 const permissionApi=()=>window.SagsReportPermissionsV406;
 const tierEntries=()=>[...permissionApi().entries,["radio-custody","KÝ NHẬN BỘ ĐÀM"],["work-roster","LỊCH LÀM VIỆC"]];
 const tierLabel=k=>tierEntries().find(x=>x[0]===k)?.[1]||k;
 const tierBase=(x,k)=>k==="work-roster"?x.radar_active===true:k==="radio-custody"?x.radio_manage||effectiveReports(x).includes("ereport"):effectiveReports(x).includes(k);
 const effectiveReports=x=>permissionApi().effective(x.radar_unit,x.report_permissions,x.radar_active===true);
 // One display model for the desktop matrix and touch-first account cards.
 let permissionLayout='matrix', matrixModule='all',matrixX=0,bulkOpen=false;const expandedPermissions=new Set();
 const tierVisibleEntries=()=>tierEntries().map(([k,label])=>[k,k==='quick-shift-report'?'BÁO CÁO NHANH / ĐÊM':label]);
 const tierState=(x,k)=>{
   if(x.radar_active!==true)return {level:'none',note:'Tài khoản chưa hoạt động',editable:false};
   if(x.radar_unit==='ADMIN')return {level:'system',note:'ADMIN hệ thống',editable:false};
   const base=tierBase(x,k), cap=tierLoaded?tierCaps.get(capKey(x.id,k)):null;
   if(!base)return {level:'none',note:cap&&cap!=='none'?'Đã mất quyền gốc':'Chưa có quyền gốc',editable:false};
   const note=k==='work-roster'?(rosterLoaded?(rosterGrants.get(x.id)?'Có quyền quản lý lịch':'Quyền xem lịch gốc'):'Chưa xác minh quản lý lịch'):k==='radio-custody'?(x.radio_manage?'Có quyền quản lý bộ đàm':'Quyền ký nhận gốc'):k==='quick-shift-report'?(x.radar_unit==='DH'?'Gồm báo cáo đêm':'Báo cáo đêm chỉ ĐH/ADMIN'):'';
   if(tierAvailability==='unknown')return {level:'unknown',note:'Không xác minh được mức quyền',editable:false};
   return {level:cap||'legacy',note,editable:tierLoaded&&tierEligible(x)};
 };
 const tierName=level=>level==='system'?'ADMIN HỆ THỐNG':tierLabels[level]||'CHƯA XÁC MINH';
 function tierCell(x,k,label){
   const v=tierState(x,k);
   const attrs=' data-tier-account="'+esc(x.id)+'" data-tier-module="'+esc(k)+'" aria-label="'+esc((x.display_name||x.email)+' · '+label)+'"';
   const content=v.editable?'<select class="paTierSelect paLevel-'+esc(v.level)+'"'+attrs+'>'+['legacy','admin','manage','view','none'].map(l=>'<option value="'+l+'" '+(l===v.level?'selected':'')+'>'+tierName(l)+'</option>').join('')+'</select>':'<span class="paLevel paLevel-'+esc(v.level)+'"'+attrs+'>'+esc(tierName(v.level))+'</span>';
   return '<div class="paMatrixCell">'+content+(v.note?'<small>'+esc(v.note)+'</small>':'')+'</div>';
 }
 function specialCells(x){
   const r=x.rns_active===true?String(x.rns_role||'').toUpperCase():'KHÔNG CẤP';
   return [['TRA CỨU VĂN BẢN','<div class="paMatrixCell"><span class="paLevel paLevel-special">'+esc(r||'CHƯA XÁC MINH')+'</span><small>Quyền RNS gốc</small></div>'],['CBTT · MẪU 54/94','<div class="paMatrixCell"><span class="paLevel paLevel-special">'+(x.cbtt===null?'CHƯA XÁC MINH':x.cbtt?'ĐÃ CẤP':'KHÔNG CẤP')+'</span><small>Quyền mẫu riêng</small></div>']];
 }
 function validTierList(rows){
   if(!Array.isArray(rows))return false;const seen=new Set(),keys=new Set(tierEntries().map(x=>x[0]));
   return rows.every(c=>{if(!c||typeof c.user_id!=='string'||!c.user_id||!keys.has(c.module_key)||!['none','view','manage','admin'].includes(c.level))return false;const k=capKey(c.user_id,c.module_key);if(seen.has(k))return false;seen.add(k);return true});
 }
 const selectedReports=id=>Array.from($(id)?.querySelectorAll('input[data-report-key]:checked')||[],x=>x.dataset.reportKey);
 const reportSummary=keys=>keys.length?keys.map(k=>permissionApi().label(k)).join(', '):'KHÔNG CẤP';
 function renderReportChecks(id,selected=[],roleId=''){
   const host=$(id);if(!host)return;
   host.innerHTML=permissionApi().entries.map(([k,label])=>'<label class="sharedAccessLine" style="display:flex;align-items:center;gap:8px;min-width:0"><input type="checkbox" data-report-key="'+esc(k)+'" '+(selected.includes(k)?'checked':'')+'><span>'+esc(label)+'</span></label>').join('');
   const update=()=>{const role=$(roleId);if(role)role.disabled=selectedReports(id).length===0};
   host.onchange=update;update();
 }

 async function invoke(action,payload={}){
   if(typeof unit==='undefined'||unit!=='ADMIN')throw Error('Chỉ ADMIN của Radar được quản lý tài khoản.');
   if(typeof sb==='undefined'||!sb)throw Error('Không có kết nối xác thực Supabase.');
   const {data,error}=await sb.functions.invoke('sagscxr-radar-register',{body:{action,...payload}});
   if(error){
     let detail=null;
     try{detail=await error.context?.json?.()}catch{}
     throw Error(detail?.message||error.message||'Không thể kết nối dịch vụ tài khoản RNS.');
   }
   if(!data?.success)throw Error(data?.message||'Máy chủ chưa xác nhận kết quả.');
   return data;
 }
 const mark=(id,message,error=false)=>{const el=$(id);if(el){el.textContent=message;el.dataset.statusTone=error?'error':'success';el.style.removeProperty('color');}};
 function filter(){
   if(bulkBusy)return;
   const div=$('rnsSharedList');if(!div)return;
   const fold=v=>String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/gi,'d').toLocaleLowerCase('vi-VN');
   const query=fold($('rnsLookup')?.value.trim());
   const scope=$('managerAdminScope')?.value||'all',dept=$('managerAdminDept')?.value||'all';
   const grant=$('paFilter')?.value;
   const filtersTitle=div.closest('#rnsSharedPanel')?.querySelector('.paFilterDisclosure>summary');if(filtersTitle){const active=Number(!!grant)+Number(scope!=='all')+Number(dept!=='all');filtersTitle.textContent='BỘ LỌC & XUẤT DANH SÁCH'+(active?' · '+active+' ĐANG ÁP DỤNG':'')}
   const visible=accounts.filter(x=>!grant||(grant==='cbtt'?x.cbtt:grant==='radio'?x.radio_manage:grant==='rns'?x.rns_active:effectiveReports(x).includes(grant))).filter(x=>(!query||fold(x.email).includes(query)||fold(x.display_name).includes(query))&&(dept==='all'||x.radar_unit===dept)&&(scope==='all'||accountStatus(x)===scope));
   drawOverview();
   const bulkEligible=x=>x.radar_unit!=='ADMIN'&&x.rns_role!=='admin'&&((x.radio_manage_eligible&&(x.radar_active===true||x.radio_manage))||((tierLoaded||rosterLoaded)&&tierEligible(x)));
   for(const id of bulkTargets)if(!visible.some(x=>x.id===id&&bulkEligible(x)))bulkTargets.delete(id);
   const choose=x=>bulkEligible(x)?'<label class="paSelect"><input type="checkbox" data-bulk-radio="'+esc(x.id)+'" '+(bulkTargets.has(x.id)?'checked':'')+' aria-label="Chọn '+esc(x.display_name||x.email)+'"> Chọn</label>':'';
   const actions=(x,hideAccess=false)=>((x.radar_unit==='ADMIN'||x.rns_role==='admin')?'—':
       (hideAccess?'':'<button type="button" class="rnsPick rnsAccessButton" data-shared-access="'+esc(x.id)+'">CHỈNH QUYỀN GỐC</button>')+
       '<button type="button" class="rnsPick rnsDeleteButton" data-shared-delete="'+esc(x.id)+'">XÓA TÀI KHOẢN</button>'+
       (x.id&&x.radar_unit?'<button type="button" class="rnsPick" data-rns-edit="'+esc(x.id)+'">SỬA HỒ SƠ</button>':'') )+
       (x.cbtt===null?'<small>Chưa tải được quyền CBTT</small>':x.cbtt||x.radar_active&&(x.radar_unit==='ADMIN'||effectiveReports(x).includes('ereport'))?'<button type="button" class="rnsPick" data-cbtt="'+esc(x.id)+'">'+(x.cbtt?'Thu hồi CBTT':'Cấp CBTT')+'</button>':'')+
       (x.id?'<button type="button" class="rnsPick rnsResetQuick" data-rns-reset="'+esc(x.id)+'">RESET MK 123456</button>':'');
   const manager=x=>esc(x.radar_unit?roles[x.radar_unit]||x.radar_unit:'CHƯA CẤP')+
     (x.radar_unit&&!x.radar_active?' · ĐÃ KHÓA':'')+'<small>'+esc(reportSummary(effectiveReports(x)))+'</small>'+(x.radio_manage?'<small>QUẢN LÝ BỘ ĐÀM</small>':'')+(rosterGrants.get(x.id)===true?'<small>QUẢN LÝ LỊCH LÀM</small>':'')+(tierLoaded?tierEntries().map(([k,label])=>{const v=tierCaps.get(capKey(x.id,k));return v?'<small class="paCap">'+esc(label)+' · '+esc(tierLabels[v])+'</small>':''}).join(''):'');
   const rns=x=>esc(x.rns_role?.toUpperCase()||'CHƯA CẤP')+(x.rns_active===true?'':' · KHÔNG HOẠT ĐỘNG');
   const account=x=>'<strong>'+esc(x.email)+'</strong><small>'+esc(statusText(accountStatus(x)))+' · '+(x.email_confirmed?'Đã xác minh email':'Chờ xác minh email')+'</small><small>Đăng nhập gần nhất: '+esc(x.last_sign_in_at?new Date(x.last_sign_in_at).toLocaleString('vi-VN'):'Chưa có dữ liệu')+'</small>';
   const rows=visible.map(x=>'<tr class="rnsAccountRow"><td>'+choose(x)+'</td><td data-label="Tài khoản / trạng thái">'+account(x)+'</td><td data-label="Họ tên">'+esc(x.display_name||'—')+'</td><td data-label="Quyền tra cứu">'+rns(x)+'</td><td data-label="Quyền Manager">'+manager(x)+'</td><td data-label="Thao tác" class="rnsAccountActions">'+actions(x)+'</td></tr>').join('');
   const cols=tierVisibleEntries();
   const moduleOptions=[...cols,['rns-special','TRA CỨU VĂN BẢN'],['cbtt-special','CBTT · 54/94']];
   const shownCols=cols.filter(([k])=>matrixModule==='all'||matrixModule===k);
   const shownSpecial=x=>specialCells(x).filter((_,i)=>matrixModule==='all'||matrixModule===['rns-special','cbtt-special'][i]);
   const baseButton=x=>x.radar_unit==='ADMIN'||x.rns_role==='admin'?'':'<button type="button" class="paBaseButton paQuickBase" data-shared-access="'+esc(x.id)+'">CHỈNH QUYỀN GỐC</button>';
   const modulePicker='<label class="paModulePicker">Xem chức năng<select id="paMatrixModule"><option value="all">Tất cả chức năng</option>'+moduleOptions.map(([k,label])=>'<option value="'+esc(k)+'" '+(matrixModule===k?'selected':'')+'>'+esc(label)+'</option>').join('')+'</select></label>';
   const cards=visible.map(x=>'<article class="paMobileCard"><div class="paCardHead"><div><b>'+esc(x.display_name||'—')+'</b>'+account(x)+'</div>'+choose(x)+'</div><div class="paCardRole">'+esc(roles[x.radar_unit]||x.radar_unit||'CHƯA CẤP')+' · '+rns(x)+'</div>'+
    (permissionLayout==='matrix'?baseButton(x)+'<details class="paMobilePermissions" data-pa-expand="'+esc(x.id)+'" '+(expandedPermissions.has(x.id)||visible.length===1||matrixModule!=='all'?'open':'')+'><summary>QUYỀN THEO CHỨC NĂNG <span>'+(shownCols.length+shownSpecial(x).length)+' chức năng</span></summary><div class="paMobileMatrix">'+shownCols.map(([k,label])=>'<div class="paMobilePermission"><strong>'+esc(label)+'</strong>'+tierCell(x,k,label)+'</div>').join('') +shownSpecial(x).map(([label,cell])=>'<div class="paMobilePermission"><strong>'+label+'</strong>'+cell+'</div>').join('')+'</div></details>':'<dl><dt>Manager</dt><dd>'+manager(x)+'</dd><dt>Tra cứu</dt><dd>'+rns(x)+'</dd></dl>')+'<div class="rnsAccountActions">'+actions(x,permissionLayout==='matrix')+'</div></article>').join('');
   const matrixRows=visible.map(x=>'<tr><th scope="row" class="paPerson"><div class="paPersonTop">'+choose(x)+'<strong>'+esc(x.display_name||x.email)+'</strong></div><small>'+esc(x.email)+'</small><small>'+esc(roles[x.radar_unit]||x.radar_unit||'CHƯA CẤP')+' · '+esc(statusText(accountStatus(x)))+'</small>'+baseButton(x)+'</th>'+shownCols.map(([k,label])=>'<td>'+tierCell(x,k,label)+'</td>').join('')+shownSpecial(x).map(([,cell])=>'<td>'+cell+'</td>').join('')+'</tr>').join('');
   const scrollTools=matrixModule==='all'?'<div class="paScrollTools" role="group" aria-label="Điều hướng bảng phân quyền"><button type="button" id="paMatrixPrev" aria-label="Sang trái">‹ TRÁI</button><input type="range" id="paMatrixRange" min="0" max="0" value="0" step="1" aria-label="Cuộn ngang bảng phân quyền"><button type="button" id="paMatrixNext" aria-label="Sang phải">PHẢI ›</button></div>':'';
   const shownHeaders=moduleOptions.filter(([k])=>matrixModule==='all'||matrixModule===k);
   const matrix=scrollTools+'<div class="paMatrixWrap" tabindex="0" aria-label="Ma trận quyền, cuộn ngang hoặc chọn chức năng"><table class="paMatrix"><thead><tr><th scope="col" class="paPerson">NHÂN VIÊN</th>'+shownHeaders.map(([,label])=>'<th scope="col">'+esc(label)+'</th>').join('')+'</tr></thead><tbody>'+(matrixRows||'<tr><td colspan="'+(shownHeaders.length+1)+'">Không có tài khoản phù hợp.</td></tr>')+'</tbody></table></div>';
   div.innerHTML='<div class="paMatrixHeader"><div><strong>QUYỀN THEO TỪNG CHỨC NĂNG</strong><small>'+(loaded?visible.length+' / '+accounts.length:'—')+' tài khoản</small></div><div class="paLayoutSwitch" role="group" aria-label="Chế độ quản lý"><button type="button" data-pa-layout="matrix" aria-pressed="'+(permissionLayout==='matrix')+'">PHÂN QUYỀN</button><button type="button" data-pa-layout="accounts" aria-pressed="'+(permissionLayout==='accounts')+'">HỒ SƠ TÀI KHOẢN</button></div></div>'+
     '<div class="paTierStatus" role="status">'+(tierLoaded?'<b>Đã kết nối dịch vụ phân quyền</b>':tierAvailability==='inactive'?'<b>Bốn mức bổ sung chưa kích hoạt. Bấm CHỈNH QUYỀN GỐC tại nhân viên để cấp/thu hồi quyền hiện có.</b>':'<b>Chưa xác minh mức quyền bổ sung — khóa chỉnh sửa mức bổ sung.</b>')+'<div class="paLegend">'+['admin','manage','view','none','legacy'].map(l=>'<span class="paLevel paLevel-'+l+'">'+tierName(l)+'</span>').join('')+'</div></div>'+
     '<details class="paBulkDisclosure" '+(bulkOpen||bulkTargets.size?'open':'')+'><summary>CẤP QUYỀN HÀNG LOẠT <span id="paBulkSelected"></span></summary><div class="paBulk"><strong id="paBulkCount"></strong><button type="button" id="paBulkAll">Chọn tài khoản hợp lệ</button><button type="button" id="paBulkClear">Bỏ chọn</button><button type="button" id="paBulkGrant">Cấp quản lý bộ đàm</button><button type="button" id="paBulkRevoke">Thu hồi quản lý bộ đàm</button></div>'+
     (rosterLoaded?'<div class="paBulk"><button type="button" id="paRosterGrant">Cấp quản lý lịch làm</button><button type="button" id="paRosterRevoke">Thu hồi quản lý lịch làm</button></div>':'')+
     '<div class="paTier"><label>Phân hệ<select id="paTierModule" '+(!tierLoaded?'disabled':'')+'>'+cols.map(([k,label])=>'<option value="'+esc(k)+'">'+esc(label)+'</option>').join('')+'</select></label><label>Mức giới hạn<select id="paTierLevel" '+(!tierLoaded?'disabled':'')+'>'+Object.entries(tierLabels).map(([k,label])=>'<option value="'+k+'">'+label+'</option>').join('')+'</select></label><button type="button" id="paTierApply" '+(!tierLoaded?'disabled':'')+'>Áp dụng tài khoản đã chọn</button><small>Chỉ điều chỉnh trong phạm vi quyền gốc. Báo cáo đêm dùng chung quyền Báo cáo nhanh, chỉ ĐH/ADMIN. Tra cứu và CBTT quản lý theo quyền riêng.</small></div></details>'+
     (permissionLayout==='matrix'?modulePicker:'')+(mobileAdmin.matches?'<div class="paMobileList">'+(cards||'<p>Không có tài khoản phù hợp.</p>')+'</div>':permissionLayout==='matrix'?matrix:
     '<div class="tablewrap"><table class="rnsSharedTable rnsAccountTable"><thead><tr><th>CHỌN</th><th>TÀI KHOẢN / TRẠNG THÁI</th><th>HỌ TÊN</th><th>QUYỀN TRA CỨU</th><th>QUYỀN MANAGER</th><th>THAO TÁC</th></tr></thead><tbody>'+(rows||'<tr><td colspan="6">Không có tài khoản phù hợp.</td></tr>')+'</tbody></table></div>');
   const moduleSelect=$('paMatrixModule');if(moduleSelect)moduleSelect.onchange=()=>{matrixModule=moduleSelect.value;matrixX=0;filter()};
   const wrap=div.querySelector('.paMatrixWrap'),range=$('paMatrixRange'),prev=$('paMatrixPrev'),next=$('paMatrixNext');
   if(wrap&&range&&prev&&next){const sync=()=>{const max=Math.max(0,Math.ceil(wrap.scrollWidth-wrap.clientWidth));matrixX=wrap.scrollLeft;range.max=String(max);range.value=String(matrixX);prev.disabled=matrixX<1;next.disabled=matrixX>=max-1;range.disabled=max===0};wrap.scrollLeft=matrixX;sync();wrap.addEventListener('scroll',sync,{passive:true});range.oninput=()=>{wrap.scrollLeft=Number(range.value);sync()};prev.onclick=()=>{wrap.scrollLeft-=Math.max(156,wrap.clientWidth-230);sync()};next.onclick=()=>{wrap.scrollLeft+=Math.max(156,wrap.clientWidth-230);sync()};}
   for(const btn of div.querySelectorAll('[data-pa-layout]'))btn.onclick=()=>{permissionLayout=btn.dataset.paLayout;filter()};
   for(const d of div.querySelectorAll('[data-pa-expand]'))d.ontoggle=()=>{if(d.open)expandedPermissions.add(d.dataset.paExpand);else expandedPermissions.delete(d.dataset.paExpand)};
   for(const sel of div.querySelectorAll('select[data-tier-account]'))sel.onchange=async()=>{const accountId=sel.dataset.tierAccount,module=sel.dataset.tierModule,level=sel.value;await bulkTier(module,level,[accountId]);if(!bulkBusy&&unit==='ADMIN')filter()};
   const bulkDetails=div.querySelector('.paBulkDisclosure');bulkDetails.ontoggle=()=>{bulkOpen=bulkDetails.open};
   const updateBulk=()=>{ $('paBulkSelected').textContent=bulkTargets.size?'· '+bulkTargets.size+' đã chọn':''; $('paBulkCount').textContent=bulkTargets.size+' đã chọn';$('paBulkGrant').disabled=$('paBulkRevoke').disabled=!bulkTargets.size; if($('paTierApply'))$('paTierApply').disabled=!tierLoaded||!bulkTargets.size;if($('paRosterGrant'))$('paRosterGrant').disabled=$('paRosterRevoke').disabled=!bulkTargets.size; };
   for(const input of div.querySelectorAll('[data-bulk-radio]'))input.onchange=()=>{if(input.checked)bulkTargets.add(input.dataset.bulkRadio);else bulkTargets.delete(input.dataset.bulkRadio);if(bulkTargets.size)bulkDetails.open=true;updateBulk()};
   $('paBulkAll').onclick=()=>{for(const x of visible.filter(bulkEligible))bulkTargets.add(x.id);filter()};
   $('paBulkClear').onclick=()=>{bulkTargets.clear();filter()};
   $('paBulkGrant').onclick=()=>void bulkRadio(true);
   $('paBulkRevoke').onclick=()=>void bulkRadio(false);
   if($('paRosterGrant')){$('paRosterGrant').onclick=()=>void bulkRoster(true);$('paRosterRevoke').onclick=()=>void bulkRoster(false);}
   if($('paTierApply'))$('paTierApply').onclick=()=>void bulkTier($('paTierModule').value,$('paTierLevel').value);
   updateBulk();
   for(const btn of div.querySelectorAll('[data-cbtt]'))btn.onclick=async()=>{
    const x=accounts.find(a=>a.id===btn.dataset.cbtt);if(!x||unit!=='ADMIN'||!confirm(btn.textContent+' · mẫu 54 và 94 · '+x.email+'?'))return;
    btn.disabled=true;
    try{const table=sb.from('manager_cbtt'),res=await (x.cbtt?table.delete().eq('user_id',x.id):table.insert({user_id:x.id})).select('user_id');
     if(res.error||res.data?.[0]?.user_id!==x.id)throw Error(res.error?.message||'Không xác nhận được thay đổi.');
     await loadShared();alert('Đã cập nhật CBTT. Đăng nhập lại trên từng máy để áp dụng.');
    }catch(err){alert(err.message)}finally{btn.disabled=false}
   };
 }
 // The existing server RPC is authoritative and records each actual change.
 // Sequential batch: failed accounts are reported, never treated as success.
 async function bulkRadio(granted){
   if(bulkBusy||accountBusy||sharedBusy||!loaded||typeof unit==='undefined'||unit!=='ADMIN')return;
   const targets=accounts.filter(x=>bulkTargets.has(x.id)&&x.radar_unit!=='ADMIN'&&x.rns_role!=='admin'&&x.radio_manage_eligible&&(x.radar_active===true||(!granted&&x.radio_manage))&&x.radio_manage!==granted);
   if(!targets.length)return mark('rnsSharedStatus','Không có quyền nào cần thay đổi.');
   if(!confirm((granted?'CẤP':'THU HỒI')+' QUẢN LÝ BỘ ĐÀM cho '+targets.length+' tài khoản?\n'+targets.map(x=>x.display_name+' · '+x.email).join('\n')+'\nChỉ thay đổi quyền này; lưu nhật ký từng tài khoản.'))return;
   bulkBusy=true;const host=$('rnsSharedList'),actor=typeof me==='undefined'?null:me?.id;
   const endWrite=typeof managerBeginWrite==='function'?managerBeginWrite():()=>{};
   host.inert=true;let failed=[],submitted=[];
   try{
     const fresh=await sb.rpc('manager_radio_permission_list');
     if(fresh.error||!Array.isArray(fresh.data))throw Error('Không xác minh được quyền trước khi lưu.');
     const byId=new Map(fresh.data.map(x=>[x.user_id,x]));
     for(const x of targets){
       if(unit!=='ADMIN'||(actor&&me?.id!==actor)){failed.push(x);continue}
       const now=byId.get(x.id);
       if(!now||now.unit==='ADMIN'||now.granted!==x.radio_manage){failed.push(x);continue}
       try{const result=await sb.rpc('manager_radio_permission_set',{p_user:x.id,p_granted:granted});if(result.error)throw result.error;submitted.push(x)}catch{failed.push(x)}
     }
     bulkTargets.clear();await loadShared();
     const confirmed=loaded?submitted.filter(x=>accounts.some(y=>y.id===x.id&&y.radio_manage===granted)):[];
     const uncertain=submitted.filter(x=>!confirmed.includes(x));
     mark('rnsSharedStatus','Đã xác minh '+confirmed.length+'/'+targets.length+' tài khoản.'+(failed.length?' Không cập nhật: '+failed.map(x=>x.display_name||x.email).join(', '):'')+(uncertain.length?' Chưa xác minh: '+uncertain.map(x=>x.display_name||x.email).join(', '):''),failed.length+uncertain.length>0);
   }catch(e){mark('rnsSharedStatus','Không thực hiện được: '+e.message,true)}
   finally{bulkBusy=false;host.inert=false;endWrite();if(unit==='ADMIN')filter()}
 }
 async function bulkTier(module,level,targetIds=null){
   if(!tierLoaded||!loaded||bulkBusy||accountBusy||sharedBusy||unit!=='ADMIN'||!tierEntries().some(x=>x[0]===module)||!Object.hasOwn(tierLabels,level))return;
   const selected=accounts.filter(x=>targetIds?targetIds.includes(x.id):bulkTargets.has(x.id));
   if(targetIds&&selected.length!==targetIds.length||!selected.length||selected.length>200||selected.some(x=>!tierEligible(x)||(level!=='none'&&level!=='legacy'&&!tierBase(x,module))))return mark('rnsSharedStatus','Chọn tối đa 200 tài khoản hoạt động, không phải ADMIN và có quyền gốc phù hợp.',true);
   const desired=level==='legacy'?null:level;
   const changes=selected.map(x=>({user_id:x.id,module,level:desired,expected:tierCaps.get(capKey(x.id,module))??null})).filter(c=>c.level!==c.expected);
   if(!changes.length)return mark('rnsSharedStatus','Không có thay đổi.');
   if(!confirm(tierLabel(module)+' → '+tierLabels[level]+'\n'+selected.map(x=>x.display_name+' · '+x.email).join('\n')+'\nÁp dụng đồng thời; không mở thêm quyền gốc.'))return;
   bulkBusy=true;const host=$('rnsSharedList'),actor=typeof me==='undefined'?null:me?.id;
   const endWrite=typeof managerBeginWrite==='function'?managerBeginWrite():()=>{};
   host.inert=true;
   try{
     if(unit!=='ADMIN'||(actor&&me?.id!==actor))throw Error('Phiên đã thay đổi.');
     const result=await sb.rpc('manager_report_tiers_set',{p_changes:changes});
     if(result.error){
       if(result.error.message?.includes('DATA_STORAGE_SCOPE_REQUIRED'))throw Error('Kho sao lưu toàn bộ yêu cầu đủ quyền gốc: Báo cáo, Xe giao ca, Báo cáo nhanh và E-REPORT. Không có quyền nào được tự cấp.');
       throw result.error;
     }
     if(!targetIds)bulkTargets.clear();await loadShared();
     if(!tierLoaded||result.data!==changes.length||!changes.every(c=>(tierCaps.get(capKey(c.user_id,c.module))??null)===desired))throw Error('Đã gửi yêu cầu nhưng chưa xác minh được toàn bộ quyền.');
     mark('rnsSharedStatus','Đã xác minh '+changes.length+' thay đổi phân quyền.');
   }catch(e){mark('rnsSharedStatus','Chưa xác minh cập nhật: '+e.message,true)}
   finally{bulkBusy=false;host.inert=false;endWrite();if(unit==='ADMIN')filter()}
 }
 async function bulkRoster(granted){
   if(!rosterLoaded||!loaded||bulkBusy||accountBusy||sharedBusy||unit!=='ADMIN')return;
   const targets=accounts.filter(x=>bulkTargets.has(x.id)&&tierEligible(x)&&rosterGrants.has(x.id)&&rosterGrants.get(x.id)!==granted);
   if(!targets.length)return mark('rnsSharedStatus','Không có quyền lịch làm cần thay đổi.');
   if(!confirm((granted?'CẤP':'THU HỒI')+' QUẢN LÝ LỊCH LÀM\n'+targets.map(x=>x.display_name+' · '+x.email).join('\n')))return;
   bulkBusy=true;const host=$('rnsSharedList'),actor=typeof me==='undefined'?null:me?.id,endWrite=typeof managerBeginWrite==='function'?managerBeginWrite():()=>{};
   host.inert=true;let done=[],failed=[];
   try{
    const fresh=await sb.rpc('cxr_roster_api',{op:'accounts',payload:{}});if(fresh.error||!Array.isArray(fresh.data))throw Error('Chưa xác minh quyền lịch làm.');
    const current=new Map(fresh.data.map(x=>[x.uid,x.enabled===true]));
    for(const x of targets){
      if(unit!=='ADMIN'||(actor&&me?.id!==actor)||!current.has(x.id)||current.get(x.id)!==rosterGrants.get(x.id)){failed.push(x);continue}
      try{const r=await sb.rpc('cxr_roster_api',{op:'role',payload:{uid:x.id,enabled:granted}});if(r.error||!Array.isArray(r.data)||!r.data.some(a=>a.uid===x.id&&a.enabled===granted))throw Error();done.push(x)}catch{failed.push(x)}
    }
    bulkTargets.clear();await loadShared();const verified=rosterLoaded?done.filter(x=>rosterGrants.get(x.id)===granted):[];
    mark('rnsSharedStatus','Đã xác minh '+verified.length+'/'+targets.length+' quyền lịch làm.'+(verified.length<targets.length?' Chưa xác minh: '+targets.filter(x=>!verified.includes(x)).map(x=>x.display_name||x.email).join(', '):''),verified.length!==targets.length);
   }catch(e){mark('rnsSharedStatus',e.message,true)}
   finally{bulkBusy=false;host.inert=false;endWrite();if(unit==='ADMIN')filter()}
 }
 async function loadShared(){
   if(typeof unit==='undefined'||unit!=='ADMIN')return;
   if(loading)return loading;
   if(!bulkBusy)bulkTargets.clear();
   mark('rnsSharedStatus','Đang tải danh sách…');
   loading=(async()=>{
     try{
       const [data,radio]=await Promise.all([invoke('list'),sb.rpc('manager_radio_permission_list')]);
       if(radio.error)throw Error('Không tải được quyền Quản lý bộ đàm: '+radio.error.message);
       let grants=null;
       try{const result=await sb.from('manager_cbtt').select('user_id');if(!result.error&&Array.isArray(result.data))grants=new Set(result.data.map(row=>row.user_id))}catch{}
       rosterLoaded=false;rosterGrants=new Map();
       try{const r=await sb.rpc("cxr_roster_api",{op:"accounts",payload:{}});if(!r.error&&Array.isArray(r.data)){rosterGrants=new Map(r.data.map(x=>[x.uid,x.enabled===true]));rosterLoaded=true}}catch{}
       tierLoaded=false;tierAvailability='unknown';tierCaps=new Map();
       try{const tiers=await sb.rpc('manager_report_tiers_list');if(!tiers.error&&validTierList(tiers.data)){tierCaps=new Map(tiers.data.map(c=>[capKey(c.user_id,c.module_key),c.level]));tierLoaded=true;tierAvailability='active'}else if(!tiers.error&&tiers.data===null){tierAvailability='inactive'}}catch{}
       const radioMap=new Map((radio.data||[]).map(x=>[x.user_id,x]));
       accounts=(data.users||[]).map(x=>{const p=radioMap.get(x.id);return {...x,cbtt:grants?grants.has(x.id):null,radio_manage_eligible:!!p,radio_manage:p?.granted===true};});loaded=true;
       filter();
       mark('rnsSharedStatus','Đã tải danh sách.');
     }catch(e){loaded=false;tierLoaded=false;tierAvailability='unknown';tierCaps.clear();rosterLoaded=false;rosterGrants.clear();drawOverview();mark('rnsSharedStatus','Chưa tải được tài khoản: '+e.message,true)}
     finally{loading=null}
   })();
   return loading;
 }
 async function invite(){
   const email=$('rnsInviteEmail')?.value.trim().toLowerCase()||'';
   const name=$('rnsInviteName')?.value.trim()||'';
   const target=$('rnsInviteUnit')?.value||'VIEWER';
   const reports=selectedReports('rnsInviteReports'),managerAccess=reports.length>0;
   const rnsAccess=$('rnsInviteRnsAccess')?.checked===true;
   if(!managerAccess&&!rnsAccess)return mark('rnsInviteStatus','Phải chọn ít nhất một ứng dụng được phép sử dụng.',true);
   if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))return mark('rnsInviteStatus','Nhập email nhân viên hợp lệ.',true);
   if(!validFullName(name,email))return mark('rnsInviteStatus','Nhập HỌ VÀ TÊN đầy đủ, không dùng mã nhân viên hoặc username.',true);
   if(!Object.hasOwn(roles,target)||target==='ADMIN')
     return mark('rnsInviteStatus','Vai trò Radar không hợp lệ.',true);
   const btn=$('rnsInviteButton');
   if(!confirm('GỬI THƯ MỜI TẠO TÀI KHOẢN?\n\n'+email+'\nBáo cáo khai thác: '+(managerAccess?(roles[target]||target)+' · '+reportSummary(reports):'KHÔNG CẤP')+'\nRNS: '+(rnsAccess?'VIEWER':'KHÔNG CẤP')+'\n\nChỉ cấp quyền ứng dụng đã chọn.'))return;
   btn.disabled=true;
   mark('rnsInviteStatus','Đang yêu cầu Supabase gửi thư mời…');
   try{
     const result=await invoke('invite',{email,display_name:name,unit:target,manager_access:managerAccess,rns_access:rnsAccess,report_permissions:reports});
     mark('rnsInviteStatus','Supabase ĐÃ TIẾP NHẬN lời mời cho '+result.email+
       '. Đây KHÔNG phải xác nhận email đã đến hộp thư. Nếu chưa nhận được, mở nhân viên kiểm tra Spam hoặc dùng chức năng đăng ký / quên mật khẩu trên Manager. Quyền tra cứu: '+(rnsAccess?'VIEWER':'KHÔNG CẤP')+'; Báo cáo: '+(managerAccess?(roles[target]||target)+' · '+reportSummary(reports):'KHÔNG CẤP')+'.');
     $('rnsInviteEmail').value='';$('rnsInviteName').value='';
     renderReportChecks('rnsInviteReports',[],'rnsInviteUnit');$('rnsInviteRnsAccess').checked=false;
     if(typeof loadAssignedMembers==='function')await loadAssignedMembers();
     await loadShared();
   }catch(e){
     mark('rnsInviteStatus','Chưa gửi được lời mời: '+e.message+
       (/đã có tài khoản RNS|ALREADY_REGISTERED/.test(e.message)?' Dùng phần CẤP QUYỀN CHO TÀI KHOẢN ĐÃ CÓ ở dưới.':''),true);
   }finally{btn.disabled=false;}
 }

 async function createAccount(){
   const email=$('rnsCreateEmail')?.value.trim().toLowerCase()||'';
   const displayName=$('rnsCreateName')?.value.trim()||'';
   const target=$('rnsCreateUnit')?.value||'VIEWER';
   const rnsRole=$('rnsCreateRnsRole')?.value||'viewer';
   const reports=selectedReports('rnsCreateReports'),managerAccess=reports.length>0;
   const rnsAccess=$('rnsCreateRnsAccess')?.checked===true;
   if(!managerAccess&&!rnsAccess)return mark('rnsCreateStatus','Phải cấp quyền cho ít nhất một ứng dụng.',true);
   if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||email.length>254)
     return mark('rnsCreateStatus','Vui lòng nhập đúng email của nhân viên.',true);
   if(!validFullName(displayName,email))
     return mark('rnsCreateStatus','Nhập HỌ VÀ TÊN đầy đủ (không dùng username, tối đa 120 ký tự).',true);
   if(!Object.hasOwn(roles,target)||target==='ADMIN'||!['viewer','editor'].includes(rnsRole))
     return mark('rnsCreateStatus','Vai trò được chọn không hợp lệ.',true);
   if(!$('rnsCreateVerifiedEmail')?.checked)
     return mark('rnsCreateStatus','Hãy kiểm tra địa chỉ email và đánh dấu xác nhận trước khi tạo.',true);
   if(!confirm('TẠO TÀI KHOẢN DÙNG CHUNG?\n\nEmail: '+email+'\nHọ tên: '+displayName+
     '\nManager: '+(managerAccess?(roles[target]||target)+' · '+reportSummary(reports):'KHÔNG CẤP')+'\nRNS: '+(rnsAccess?rnsRole.toUpperCase():'KHÔNG CẤP')+
     '\n\nMật khẩu tạm sẽ chỉ được hiển thị 1 lần; nhân viên không bắt buộc đổi khi đăng nhập.'))return;
   const button=$('rnsCreateButton');
   button.disabled=true;
   dismissSecret();
   mark('rnsCreateStatus','Đang đăng ký tài khoản và ghi quyền từng báo cáo…');
   try{
     const result=await invoke('create',{email,display_name:displayName,unit:target,
       rns_role:rnsRole,manager_access:managerAccess,rns_access:rnsAccess,report_permissions:reports,email_verified_by_admin:true});
     if(!result.temporary_password)throw Error('Máy chủ chưa trả về mật khẩu tạm. Kiểm tra trạng thái trước khi thử lại.');
     $('rnsCreatedUser').textContent='Email: '+result.email+
       ' · Manager: '+(result.manager_access?(roles[result.manager_unit]||result.manager_unit)+' · '+reportSummary(reports):'KHÔNG CẤP')+
       ' · RNS: '+(result.rns_access?String(result.rns_role).toUpperCase():'KHÔNG CẤP');
     $('rnsCreatedPassword').value=result.temporary_password;
     $('rnsCreateSecretPanel').classList.remove('hidden');
     mark('rnsCreateStatus','ĐÃ TẠO VÀ CẤP QUYỀN. Bàn giao mật khẩu tạm riêng cho nhân viên. Không cần gửi email mời.');
     $('rnsCreateEmail').value='';$('rnsCreateName').value='';
     $('rnsCreateVerifiedEmail').checked=false;
     renderReportChecks('rnsCreateReports',[],'rnsCreateUnit');$('rnsCreateRnsAccess').checked=false;
     await loadShared();
   }catch(e){mark('rnsCreateStatus','CHƯA TẠO ĐƯỢC: '+e.message,true)}
   finally{button.disabled=false}
 }
 function dismissSecret(){
   const input=$('rnsCreatedPassword');if(input)input.value='';
   const display=$('rnsCreatedUser');if(display)display.textContent='';
   $('rnsCreateSecretPanel')?.classList.add('hidden');
 }
 async function copySecret(){
   const input=$('rnsCreatedPassword'),secret=input?.value||'';
   if(!secret)return;
   try{await navigator.clipboard.writeText(secret);mark('rnsCreateStatus','Đã sao chép mật khẩu tạm. Chỉ chuyển riêng cho đúng nhân viên.');}
   catch{input.select();mark('rnsCreateStatus','Hãy sao chép phần mật khẩu đã được chọn.');}
 }

 function closeReset(){
   if($('rnsResetSecret'))$('rnsResetSecret').value='';
   $('rnsResetSecretPanel')?.classList.add('hidden');
 }
 function deselect(){
   picked=null;closeReset();
   for(const id of ['rnsEditIdentity','rnsEditEmail','rnsEditName'])if($(id))$(id).value='';
   if($('rnsEditSave'))$('rnsEditSave').disabled=true;
   if($('rnsEditReset'))$('rnsEditReset').disabled=true;
   mark('rnsEditStatus','Chọn một tài khoản đã có từ danh sách phía trên.');
 }
 function selectAccount(id){
   const x=accounts.find(a=>a.id===id);
   if(!x||!x.radar_unit||x.radar_unit==='ADMIN'||x.rns_role==='admin')
     return mark('rnsEditStatus','Tài khoản ADMIN được bảo vệ, không sửa tại đây.',true);
   picked=x.id;closeReset();
   $('rnsEditIdentity').value=x.email;
   $('rnsEditEmail').value=x.email;
   $('rnsEditName').value=x.display_name||'';$('rnsEditName').placeholder='HỌ VÀ TÊN đầy đủ (không dùng username)';
   $('rnsEditUnit').value=x.radar_unit;
   $('rnsEditActive').checked=x.radar_active===true;
   $('rnsEditSave').disabled=false;
   $('rnsEditReset').disabled=false;
   $('rnsEditReset').textContent='RESET MK 123456';
   mark('rnsEditStatus','Đang chọn '+x.email+'. Có thể reset mật khẩu, không thay đổi quyền.');
   $('rnsManagerEditPanel')?.scrollIntoView?.({behavior:'smooth',block:'start'});
 }
 async function editAccount(){
   if(!picked||accountBusy)return;
   const u=accounts.find(a=>a.id===picked);if(!u)return;
   const email=$('rnsEditEmail').value.trim().toLowerCase();
   const name=$('rnsEditName').value.trim(),target=$('rnsEditUnit').value;
   const active=$('rnsEditActive').checked;
   if(!validFullName(name,email))return mark('rnsEditStatus','Nhập HỌ VÀ TÊN đầy đủ, không dùng username (tối đa 120 ký tự).',true);
   if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||email.length>254)
     return mark('rnsEditStatus','Email không hợp lệ.',true);
   if(!Object.hasOwn(roles,target)||target==='ADMIN')
     return mark('rnsEditStatus','Không có quyền cấp vai trò ADMIN tại đây.',true);
   const changedEmail=email!==u.email.toLowerCase();
   if(changedEmail&&!confirm('Xác nhận địa chỉ email mới '+email+
     ' thực sự thuộc đúng nhân viên? Email đăng nhập RNS và Manager sẽ thay đổi.'))return;
   if(!confirm('LƯU HỒ SƠ '+u.email+'\nHọ tên: '+name+'\nQuyền: '+roles[target]+
     '\nTrạng thái Manager: '+(active?'Đang cấp':'Khóa')+'\nQuyền RNS giữ nguyên.'))return;
   accountBusy=true;$('rnsEditSave').disabled=true;closeReset();
   mark('rnsEditStatus','Đang cập nhật hồ sơ…');
   try{
     const changed=await invoke('update',{user_id:picked,email,display_name:name,
       unit:target,active,confirm:true,confirm_email_change:changedEmail});
     await loadShared();
     selectAccount(changed.user_id);
     mark('rnsEditStatus',changed.message||'Đã cập nhật hồ sơ Manager.');
     if(typeof loadAssignedMembers==='function')await loadAssignedMembers();
   }catch(err){mark('rnsEditStatus','Cập nhật chưa hoàn tất: '+err.message,true)}
   finally{accountBusy=false;$('rnsEditSave').disabled=!picked;}
 }
 async function resetAccount(id=picked){
   if(!id||accountBusy)return;
   const u=accounts.find(a=>a.id===id);
   if(!u)return;
   if(!confirm('RESET MẬT KHẨU VỀ 123456 cho '+u.email+'?\n\nMật khẩu cũ sẽ hết hiệu lực. Người dùng có thể tự đặt lại qua email; không bắt buộc đổi. Quyền của cả hai ứng dụng giữ nguyên.'))return;
   const email=prompt('Nhập chính xác email tài khoản cần reset để xác nhận:', '');
   if(email===null)return;
   if(email.trim().toLowerCase()!==u.email.toLowerCase())return mark('rnsSharedStatus','Email xác nhận không khớp. Chưa reset.',true);
   accountBusy=true;
   $('rnsEditReset').disabled=true;closeReset();
   mark('rnsSharedStatus','Đang reset mật khẩu cho '+u.email+'…');
   mark('rnsEditStatus','Đang reset mật khẩu cho '+u.email+'…');
   try{
     const changed=await invoke('reset_password',{user_id:id,confirm:true,confirm_email:email.trim().toLowerCase()});
     if(changed.temporary_password!=='123456'||changed.must_change_password!==false)throw Error('Máy chủ chưa xác nhận reset 123456. Kiểm tra lại trước khi thao tác tiếp.');
     const msg='Đã reset mật khẩu '+u.email+' về 123456. Không bắt buộc đổi mật khẩu; quyền giữ nguyên.';
     mark('rnsSharedStatus',msg);mark('rnsEditStatus',msg);
     if(typeof me!=='undefined'&&me?.id===id){
       alert(msg+' Bạn cần đăng nhập lại.');
       await sb.auth.signOut();location.reload();return;
     }
     $('rnsResetSecret').value=changed.temporary_password;
     $('rnsResetSecretPanel').classList.remove('hidden');
   }catch(err){
     const msg='Reset mật khẩu chưa thành công: '+err.message;
     mark('rnsSharedStatus',msg,true);mark('rnsEditStatus',msg,true);
   }finally{
     accountBusy=false;$('rnsEditReset').disabled=!picked;
   }
 }
 async function copyReset(){
   const pwd=$('rnsResetSecret')?.value||'';if(!pwd)return;
   try{await navigator.clipboard.writeText(pwd);
     mark('rnsEditStatus','Đã sao chép mật khẩu tạm. Chỉ chuyển riêng cho đúng nhân viên.');
   }catch{$('rnsResetSecret').select();mark('rnsEditStatus','Đã chọn mật khẩu tạm để sao chép.');}
 }


 let sharedTarget=null,sharedBusy=false;
 function ensureSharedDialog(){
   if($('sharedAccessOverlay'))return;
   const wrapper=document.createElement('dialog');
   wrapper.id='sharedAccessOverlay';
   wrapper.setAttribute('aria-labelledby','sharedAccessTitle');
   wrapper.innerHTML=`
   <style>
   html:has(#sharedAccessOverlay[open]){overflow:hidden}
   #sharedAccessOverlay{background:var(--m-surface,#fff)!important;color:var(--m-ink,#15324b)!important;border:0;border-radius:20px;width:min(690px,96vw);max-width:none;padding:0;margin:auto;box-shadow:0 24px 80px #00172d55;font:15px/1.4 system-ui}
   #sharedAccessOverlay::backdrop{background:#071e35a8;backdrop-filter:blur(5px)}
   #sharedAccessOverlay[open]{display:flex;flex-direction:column;max-height:94vh;max-height:94dvh}
   #sharedAccessOverlay *{box-sizing:border-box;min-width:0;overflow-wrap:anywhere}
   #sharedAccessOverlay :is(.paHead,.paBar,.paRow){display:flex;align-items:center;gap:10px;justify-content:space-between}
   #sharedAccessOverlay :is(.paHead,.paBar){padding:14px 18px}
   #sharedAccessOverlay .paBody{overflow:auto;overscroll-behavior:contain;background:var(--m-soft,#f4f8fa);padding:16px 18px;display:grid;gap:12px}
   #sharedAccessOverlay :is(button,select,label){font:600 14px/1.35 system-ui!important;text-transform:none!important;margin:0!important;color:inherit!important;cursor:pointer;letter-spacing:normal!important}
   #sharedAccessOverlay :is(button,select,.sharedAccessLine){background:var(--m-surface,#fff)!important;border:1px solid var(--m-line,#cadbe2)!important;border-radius:10px!important;padding:10px!important;min-height:44px;height:auto!important;box-shadow:none!important;width:auto!important}
   #sharedAccessOverlay :is(button,select){flex-shrink:0;max-width:62%}
   #sharedAccessOverlay :disabled{opacity:.55;cursor:default}
   #sharedAccessOverlay .sharedAccessLine{display:flex!important;align-items:center;gap:9px;flex:1}
   #sharedAccessOverlay input[type=checkbox]{appearance:auto!important;display:block!important;position:static!important;width:19px!important;height:19px!important;min-height:0!important;flex:none;margin:0!important;accent-color:#078175}
   #sharedAccessOverlay .sharedAccessLine:has(:checked){background:var(--m-active,#def4ef)!important;color:var(--m-active-ink,#075661)!important;border-color:#29998f!important}
   #sharedAccessOverlay #sharedManagerReports{display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:7px}
   #sharedAccessOverlay #sharedAccessSave{background:#076c64!important;color:white!important;border:0!important}
   #sharedAccessOverlay :is(#sharedAccessRevoke,#sharedAccessDelete){color:var(--m-danger,#af271d)!important}
   #sharedAccessOverlay small{display:block;font-size:13px;color:var(--m-muted,#506777)}
   #sharedAccessOverlay details summary{cursor:pointer;font-weight:600;padding:6px 0}
   #sharedAccessOverlay #sharedAccessFeedback{font-size:13px;font-weight:600}
   @media(max-width:540px){
    #sharedAccessOverlay #sharedManagerReports{grid-template-columns:1fr!important}
    #sharedAccessOverlay :is(.paHead,.paBody,.paBar){padding:12px}
    #sharedAccessOverlay .paRow{flex-wrap:wrap}
    #sharedAccessOverlay .paRow select{width:100%!important;max-width:100%}
   }
   </style>
   <div class="paHead"><div><b id="sharedAccessTitle">Phân quyền tài khoản</b><small id="sharedAccessEmail"></small></div><button type="button" id="sharedAccessClose">Đóng ×</button></div>
   <div class="paBody">
    <div class="paRow"><label for="sharedManagerRole">Vai trò / phòng nghiệp vụ</label><select id="sharedManagerRole"></select></div>
    <div class="paRow"><b id="paCount"></b><button type="button" id="paToggle"></button></div>
    <div id="sharedManagerReports" role="group" aria-label="Quyền từng báo cáo"></div>
    <div class="paRow"><label class="sharedAccessLine"><input type="checkbox" id="sharedRnsCheck">Tra cứu văn bản (RNS)</label>
    <select id="sharedRnsRole" aria-label="Vai trò RNS"><option value="viewer">Chỉ xem</option><option value="editor">Biên tập</option></select></div>
    <div><label class="sharedAccessLine"><input type="checkbox" id="sharedRadioManage">Quản lý bộ đàm · Giám sát, xuất và cất kho</label><small id="sharedRadioManageHint"></small></div>
    <details><summary>Thu hồi quyền hoặc xóa tài khoản</summary>
    <div class="paRow"><button type="button" id="sharedAccessRevoke">Thu hồi Manager, RNS và bộ đàm</button>
    <button type="button" id="sharedAccessDelete">Xóa tài khoản</button></div></details>
   </div>
   <div class="paBar"><div id="sharedAccessFeedback" role="status" aria-live="polite"></div><button type="button" id="sharedAccessSave">Lưu phân quyền</button></div>`;
   document.body.appendChild(wrapper);
   for(const [key,name] of Object.entries(roles))if(key!=='ADMIN')$('sharedManagerRole').add(new Option(name,key));
   wrapper.oncancel=e=>{e.preventDefault();closeSharedAccess()};
   wrapper.onchange=updateAccessControls;
   $('paToggle').onclick=()=>{
     const checks=Array.from($('sharedManagerReports').querySelectorAll('input'));
     const all=checks.every(c=>c.checked);
     checks.forEach(c=>c.checked=!all);
     updateAccessControls();
   };
   $('sharedAccessClose').onclick=closeSharedAccess;
   $('sharedAccessSave').onclick=saveSharedAccess;
   $('sharedAccessRevoke').onclick=()=>{if(!sharedTarget)return;renderReportChecks('sharedManagerReports',[],'sharedManagerRole');$('sharedRnsCheck').checked=false;$('sharedRadioManage').checked=false;updateAccessControls();};
   $('sharedAccessDelete').onclick=()=>{if(sharedTarget&&!sharedBusy&&!accountBusy)deleteSharedAccount(sharedTarget);};
   wrapper.onclick=e=>{if(e.target===wrapper&&!sharedBusy)closeSharedAccess();};

 }
 function updateAccessControls(){
   const n=selectedReports('sharedManagerReports').length,total=permissionApi().entries.length;
   $('paCount').textContent='Báo cáo · '+n+'/'+total;
   $('paToggle').textContent=n===total?'Bỏ chọn tất cả':'Chọn tất cả';
   $('sharedManagerRole').disabled=!n;
   $('sharedAccessFeedback').textContent=n?'Đã chọn '+n+' báo cáo':'Không cấp quyền Manager';
   $('sharedRnsRole').disabled=!$('sharedRnsCheck').checked;
 }
 function closeSharedAccess(){
   if(sharedBusy||accountBusy)return;
   sharedTarget=null;
   $('sharedAccessOverlay')?.close();
 }
 function openSharedAccess(id){
   const x=accounts.find(a=>a.id===id);
   if(!x||unit!=='ADMIN'||x.radar_unit==='ADMIN'||x.rns_role==='admin')return;
   ensureSharedDialog();sharedTarget=id;
   $('sharedAccessEmail').textContent=[x.display_name,x.email].filter(Boolean).join(' · ');
   renderReportChecks('sharedManagerReports',effectiveReports(x),'sharedManagerRole');
   $('sharedManagerRole').value=x.radar_unit&&x.radar_unit!=='ADMIN'?x.radar_unit:'VIEWER';
   $('sharedRnsCheck').checked=x.rns_active===true;
   $('sharedRnsRole').value=['viewer','editor'].includes(x.rns_role)?x.rns_role:'viewer';
   $('sharedRadioManage').checked=x.radio_manage===true;
   $('sharedRadioManage').disabled=!x.radio_manage_eligible||(!x.radar_active&&!x.radio_manage);
   $('sharedRadioManageHint').textContent=x.radio_manage_eligible?'Quyền độc lập với EREPORT. Tài khoản phải đang hoạt động để sử dụng.':'Tài khoản chưa có hồ sơ Manager; chưa thể cấp quyền này.';
   $('sharedAccessFeedback').textContent='';
   updateAccessControls();const dialog=$('sharedAccessOverlay');
   dialog.querySelector('details').open=false;
   dialog.showModal();
   dialog.querySelector('.paBody').scrollTop=0;
 }
 async function saveSharedAccess(){
   if(!sharedTarget||sharedBusy)return;
   const x=accounts.find(a=>a.id===sharedTarget);if(!x)return;
   const reports=selectedReports('sharedManagerReports'),managerActive=reports.length>0,rnsActive=$('sharedRnsCheck').checked;
   const managerUnit=$('sharedManagerRole').value,rnsRole=$('sharedRnsRole').value;
   const radioManage=$('sharedRadioManage').checked===true,oldRadio=x.radio_manage===true;
   if(radioManage&&(!x.radio_manage_eligible||x.radar_active!==true))
     return $('sharedAccessFeedback').textContent='Chỉ cấp QUẢN LÝ BỘ ĐÀM cho tài khoản Manager đang hoạt động.';
   const summary='BÁO CÁO: '+reportSummary(reports)+(managerActive?' · '+(roles[managerUnit]||managerUnit):'')+
     '\\nRNS: '+(rnsActive?rnsRole.toUpperCase():'KHÔNG CHO PHÉP')+
     '\\nQUẢN LÝ BỘ ĐÀM: '+(radioManage?'CÓ':'KHÔNG');
   if(!confirm('XÁC NHẬN PHÂN QUYỀN\\n\\n'+x.email+'\\n\\n'+summary+'\\n\\nQuyền bộ đàm độc lập với quyền EREPORT. Không thay đổi mật khẩu hoặc tài khoản đăng nhập.'))return;
   sharedBusy=true;$('sharedAccessOverlay').querySelector('.paBody').inert=true;$('sharedAccessSave').disabled=true;$('sharedAccessRevoke').disabled=true;$('sharedAccessDelete').disabled=true;
   $('sharedAccessFeedback').textContent='Đang ghi quyền trên Supabase...';
   let radioChanged=false;
   try{
     if(radioManage!==oldRadio){
       const rr=await sb.rpc('manager_radio_permission_set',{p_user:x.id,p_granted:radioManage});
       if(rr.error)throw Error('Không cập nhật được quyền Quản lý bộ đàm: '+rr.error.message);
       radioChanged=true;
     }
     let result;
     try{
       result=await invoke('set_app_access',{user_id:x.id,confirm:true,
         manager_active:managerActive,manager_unit:managerUnit,rns_active:rnsActive,rns_role:rnsRole,report_permissions:reports});
     }catch(e){
       if(radioChanged){
         const rollback=await sb.rpc('manager_radio_permission_set',{p_user:x.id,p_granted:oldRadio});
         if(rollback.error)throw Error('Quyền bộ đàm đã thay đổi nhưng quyền Báo cáo/RNS chưa lưu được; hoàn tác cũng lỗi: '+rollback.error.message+'. Cần ADMIN kiểm tra lại.');
       }
       throw e;
     }
     await loadShared();
     if(!loaded){$('sharedAccessFeedback').textContent='Đã gửi yêu cầu nhưng chưa xác minh được. Hãy tải lại danh sách.';return}
     const verified=accounts.find(a=>a.id===x.id);
     if(!verified||(verified.radar_active===true)!==managerActive||(managerActive&&verified.radar_unit!==managerUnit)||(verified.rns_active===true)!==rnsActive||(rnsActive&&verified.rns_role!==rnsRole)||verified.radio_manage!==radioManage||JSON.stringify([...effectiveReports(verified)].sort())!==JSON.stringify([...reports].sort())){
       $('sharedAccessFeedback').textContent='Máy chủ đã phản hồi nhưng quyền đọc lại không khớp. Tải lại danh sách trước khi thử lại.';return;
     }
     openSharedAccess(x.id);
     $('sharedAccessFeedback').textContent=result.message||'Đã cập nhật quyền Báo cáo, RNS và bộ đàm.';
     mark('rnsSharedStatus','ĐÃ LƯU: '+x.email+' · Báo cáo '+(managerActive?'ĐƯỢC PHÉP':'KHÓA')+' · RNS '+(rnsActive?'ĐƯỢC PHÉP':'KHÓA')+' · Quản lý bộ đàm '+(radioManage?'CÓ':'KHÔNG'));
   }catch(e){$('sharedAccessFeedback').textContent='Không lưu được: '+e.message;}
   finally{sharedBusy=false;$('sharedAccessOverlay').querySelector('.paBody').inert=false;$('sharedAccessSave').disabled=false;$('sharedAccessRevoke').disabled=false;$('sharedAccessDelete').disabled=false;}
 }
 async function deleteSharedAccount(id){
   const x=accounts.find(a=>a.id===id);
   if(!x||x.radar_unit==='ADMIN'||x.rns_role==='admin'||accountBusy||sharedBusy)return;
   const typed=prompt('XÓA TÀI KHOẢN ĐĂNG NHẬP CHUNG MANAGER + RNS\n\n'+x.email+
     '\n\nGiữ nguyên báo cáo, văn bản và lịch sử. Tài khoản sẽ mất đăng nhập, không thể cấp quyền lại cho tài khoản đã xóa.\n\nNHẬP CHÍNH XÁC EMAIL TRÊN ĐỂ XÁC NHẬN:');
   if(typed===null)return;
   if(typed.trim().toLowerCase()!==x.email.toLowerCase())return alert('Email xác nhận không trùng. Chưa xóa tài khoản.');
   if(!confirm('XÁC NHẬN LẦN CUỐI: XÓA TÀI KHOẢN '+x.email+'?\n\nKhông thể hoàn tác đăng nhập cũ. Dữ liệu nghiệp vụ vẫn được giữ.'))return;
   accountBusy=true;
   const modal=sharedTarget===id;
   const setStatus=(m,bad=false)=>{mark('rnsSharedStatus',m,bad);if(modal)mark('sharedAccessFeedback',m,bad)};
   const controls=['sharedAccessSave','sharedAccessRevoke','sharedAccessDelete','sharedAccessClose'].map($).filter(Boolean);
   controls.forEach(b=>b.disabled=true);
   setStatus('Đang xóa tài khoản đăng nhập...');
   try{
     const result=await invoke('delete_account',{user_id:x.id,confirm:true,confirm_email:typed.trim().toLowerCase(),preserve_history:true});
     if(result.deleted!==true)throw Error('Máy chủ chưa xác nhận xóa.');
     accounts=accounts.filter(a=>a.id!==x.id);if(picked===x.id)deselect();filter();
     if(modal){sharedTarget=null;$('sharedAccessOverlay')?.close()}
     await loadShared();
     if(typeof loadAssignedMembers==='function')await loadAssignedMembers();
     mark('rnsSharedStatus',result.message||'Đã xóa tài khoản '+x.email);
   }catch(e){setStatus('CHƯA XÓA: '+e.message,true)}
   finally{accountBusy=false;controls.forEach(b=>b.disabled=false);}
 }
 function accountStatus(x){
   if(!x.email_confirmed)return 'verify';
   if(x.radar_active===true||x.rns_active===true)return 'active';
   return x.radar_unit||x.rns_role?'locked':'pending';
 }
 const statusText=s=>({verify:'CHỜ XÁC MINH',active:'ĐANG CẤP QUYỀN',locked:'ĐÃ THU HỒI QUYỀN',pending:'CHỜ ADMIN CẤP QUYỀN'}[s]||s);
 function drawOverview(){
   const stats=$('managerAdminStats');if(!stats)return;
   const counts={total:accounts.length,active:0,pending:0,locked:0,verify:0};
   accounts.forEach(x=>counts[accountStatus(x)]++);
   const items=[['total','TỔNG TÀI KHOẢN'],['active','ĐANG CẤP QUYỀN'],['pending','CHỜ CẤP QUYỀN'],['locked','ĐÃ THU HỒI'],['verify','CHỜ XÁC MINH']];
   stats.innerHTML=items.map(([k,label])=>'<button type="button" class="v300-stat admin-stat" data-admin-count="'+k+'"><span>'+label+'</span><strong>'+(loaded?counts[k]:'—')+'</strong></button>').join('');
   const health=$('managerAdminHealth');if(health)health.textContent=loaded?'API quản trị: kết nối thành công · '+new Date().toLocaleString('vi-VN'):'API quản trị: chưa xác nhận';
 }
 const csvCell=v=>'"'+String(v??'').replace(/^[=+\-@\t\r\n]/,m=>"'"+m).replace(/"/g,'""')+'"';
 function exportAccounts(){
   if(!loaded)return alert('Chưa có danh sách đã xác nhận.');
   const rows=[['Họ tên','Email','Trạng thái','Vai trò Manager','Quyền báo cáo','RnS','Ngày tạo','Đăng nhập gần nhất'],...accounts.map(x=>[x.display_name,x.email,statusText(accountStatus(x)),x.radar_active?roles[x.radar_unit]||x.radar_unit:'Không cấp',reportSummary(effectiveReports(x)),x.rns_active?String(x.rns_role).toUpperCase():'Không cấp',x.created_at,x.last_sign_in_at])];
   const url=URL.createObjectURL(new Blob(['\ufeff'+rows.map(r=>r.map(csvCell).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}));const link=document.createElement('a');link.href=url;link.download='MANAGER_TAI_KHOAN_'+new Date().toISOString().slice(0,10)+'.csv';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 }
 async function loadAudit(){
   const target=$('managerAdminAuditList');if(!target)return;
   target.textContent='Đang tải nhật ký…';
   try{
     const result=await invoke('audit');
     const labels={admin_reset_password:'Reset mật khẩu',admin_create_account:'Tạo tài khoản',admin_change_access:'Cập nhật phân quyền',admin_revoke_access:'Thu hồi quyền',admin_update_profile:'Cập nhật hồ sơ'};
     const name=id=>accounts.find(x=>x.id===id)?.email||id||'—';
     const rows=(result.events||[]).map(x=>'<tr><td>'+esc(new Date(x.created_at).toLocaleString('vi-VN'))+'</td><td>'+esc(name(x.admin_user_id))+'</td><td>'+esc(labels[x.event_type]||x.event_type)+'</td><td>'+esc(name(x.target_user_id))+'</td></tr>').join('');
     target.innerHTML='<div class="tablewrap"><table class="rnsSharedTable"><thead><tr><th>THỜI GIAN</th><th>NGƯỜI THỰC HIỆN</th><th>THAO TÁC</th><th>TÀI KHOẢN</th></tr></thead><tbody>'+(rows||'<tr><td colspan="4">Chưa có bản ghi.</td></tr>')+'</tbody></table></div>';
   }catch(e){target.textContent='Chưa đọc được nhật ký: '+e.message;}
   const tierAudit=$('managerAdminTierAudit');
   if(tierAudit&&unit==='ADMIN'){
     tierAudit.textContent='Đang tải nhật ký mức quyền…';
     try{const q=await sb.rpc('manager_report_tiers_audit');if(q.error||!Array.isArray(q.data))throw Error('Chưa có dịch vụ mức quyền.');
       if(unit!=='ADMIN')return;const name=id=>accounts.find(x=>x.id===id)?.email||id;
       tierAudit.innerHTML=q.data.map(x=>'<div class="paAuditRow"><strong>'+esc(tierLabel(x.module_key))+'</strong><span>'+esc(tierLabels[x.old_level||'legacy'])+' → '+esc(tierLabels[x.new_level||'legacy'])+'</span><small>'+esc(name(x.actor_id))+' → '+esc(name(x.target_id))+' · '+esc(new Date(x.changed_at).toLocaleString('vi-VN'))+'</small></div>').join('')||'Chưa có bản ghi.';
     }catch(e){tierAudit.textContent='Chưa đọc được nhật ký mức quyền: '+e.message}
   }
   const rosterAudit=$('managerAdminRosterAudit');
   if(rosterAudit&&unit==='ADMIN'){
    rosterAudit.textContent='Đang tải nhật ký lịch làm…';
    try{const q=await sb.rpc('manager_roster_permission_audit');if(q.error||!Array.isArray(q.data))throw Error('Chưa có dịch vụ nhật ký lịch làm.');
      if(unit!=='ADMIN')return;const name=id=>accounts.find(x=>x.id===id)?.email||id;
      rosterAudit.innerHTML=q.data.map(x=>'<div class="paAuditRow"><strong>'+(x.granted?'Cấp quản lý lịch làm':'Thu hồi quản lý lịch làm')+'</strong><span>'+esc(name(x.target_id))+'</span><small>'+esc(name(x.actor_id))+' · '+esc(new Date(x.changed_at).toLocaleString('vi-VN'))+'</small></div>').join('')||'Chưa có bản ghi.';
    }catch(e){rosterAudit.textContent=e.message}
   }
   const radio=$('managerAdminRadioAudit');
   if(!radio||unit!=='ADMIN')return;
   radio.textContent='Đang tải nhật ký bộ đàm…';
   try{
     const q=await sb.from('manager_radio_permission_events').select('changed_at,actor_id,target_id,granted').order('changed_at',{ascending:false}).limit(200);
     if(q.error)throw q.error;
     if(unit!=='ADMIN')return;
     const name=id=>accounts.find(x=>x.id===id)?.email||id||'—';
     radio.innerHTML='<div class="tablewrap"><table class="rnsSharedTable"><thead><tr><th>THỜI GIAN</th><th>ADMIN</th><th>THAO TÁC</th><th>TÀI KHOẢN</th></tr></thead><tbody>'+((q.data||[]).map(x=>'<tr><td>'+esc(new Date(x.changed_at).toLocaleString('vi-VN'))+'</td><td>'+esc(name(x.actor_id))+'</td><td>'+ (x.granted?'Cấp quản lý bộ đàm':'Thu hồi quản lý bộ đàm')+'</td><td>'+esc(name(x.target_id))+'</td></tr>').join('')||'<tr><td colspan="4">Chưa có bản ghi.</td></tr>')+'</tbody></table></div>';
   }catch(e){radio.textContent='Chưa đọc được nhật ký bộ đàm: '+e.message}
 }
 function showAdminTab(tab){
   if(!adminPanel||typeof unit==='undefined'||unit!=='ADMIN'||accountBusy||sharedBusy||bulkBusy)return;
   adminTab=tab;adminPanel.dataset.adminTab=tab;
   for(const el of adminPanel.querySelectorAll('[data-admin-section]'))el.hidden=el.dataset.adminSection!==tab;
   for(const b of adminPanel.querySelectorAll('[data-admin-tab]')){b.classList.toggle('on',b.dataset.adminTab===tab);b.setAttribute('aria-pressed',String(b.dataset.adminTab===tab))}
   if(tab==='audit')void loadAudit();
   if(tab==='system')drawOverview();
   if(tab!=='create')dismissSecret();
   if(tab!=='accounts')closeReset();
 }
 function mountControlCenter(node){
   if(typeof unit==='undefined'||unit!=='ADMIN'||!node)return;
   if(node.dataset.adminCenter==='1'){adminPanel=node;return}
   adminPanel=node;node.dataset.adminCenter='1';
   const header=node.querySelector('.rnsAdminHeader');header.querySelector('h2').textContent='QUẢN TRỊ HỆ THỐNG';
   header.querySelector('p')?.remove();
   const steps=header.querySelector('.rnsAdminSteps');if(steps)steps.remove();
   const nav=document.createElement('div');nav.className='manager-admin-nav';
   nav.innerHTML='<details id="paStatsDisclosure" '+(mobileAdmin.matches?'':'open')+'><summary>TRẠNG THÁI TÀI KHOẢN</summary><div id="managerAdminStats" class="v300-stats admin-stats"></div></details><div class="manager-admin-tabs" role="group" aria-label="Quản trị"><button data-admin-tab="accounts" type="button">QUẢN LÝ PHÂN QUYỀN</button><button data-admin-tab="create" type="button">TẠO TÀI KHOẢN</button><button data-admin-tab="audit" type="button">NHẬT KÝ</button><button data-admin-tab="system" type="button">CẤU HÌNH & HỆ THỐNG</button></div>';
   header.after(nav);header.hidden=true;
   const shared=$('rnsSharedPanel'),edit=$('rnsManagerEditPanel'),existing=$('rnsExistingPanel'),create=$('rnsCreatePanel'),invite=node.querySelector('.v324-admin-optional');
   shared.querySelector('h2').textContent='TÀI KHOẢN VÀ PHÂN QUYỀN';
   const zalo=node.querySelector('#shuttleZaloSetup');if(zalo){zalo.dataset.adminSection='system';const panel=zalo.closest('.panel')||zalo;panel.dataset.adminSection='system';node.append(panel)}
   [shared,edit].forEach(x=>{if(x)x.dataset.adminSection='accounts'});if(existing){existing.hidden=true;existing.style.display='none'}[create,invite].forEach(x=>{if(x)x.dataset.adminSection='create'});
   const filters=document.createElement('div');filters.className='manager-admin-filters';filters.innerHTML='<label>Trạng thái<select id="managerAdminScope"><option value="all">TẤT CẢ</option><option value="active">ĐANG CẤP QUYỀN</option><option value="pending">CHỜ CẤP QUYỀN</option><option value="verify">CHỜ XÁC MINH</option><option value="locked">ĐÃ THU HỒI</option></select></label><label>Phòng / vai trò Manager<select id="managerAdminDept"><option value="all">TẤT CẢ</option>'+Object.entries(roles).map(([k,v])=>'<option value="'+esc(k)+'">'+esc(v)+'</option>').join('')+'</select></label><button id="managerAdminExport" type="button">XUẤT DANH SÁCH CSV / EXCEL</button>';
   const label=document.createElement('label');label.textContent='Quyền đã cấp';
   const select=document.createElement('select');select.id='paFilter';
   for(const [key,name] of [['','Tất cả quyền'],...permissionApi().entries,['rns','Tra cứu văn bản'],['cbtt','CBTT · 54 / 94'],['radio','Quản lý bộ đàm']])select.add(new Option(name,key));
   select.onchange=filter;label.append(select);filters.prepend(label);
   const filtersDisclosure=document.createElement('details');filtersDisclosure.className='paFilterDisclosure';const filtersTitle=document.createElement('summary');filtersTitle.textContent='BỘ LỌC & XUẤT DANH SÁCH';filtersDisclosure.append(filtersTitle,filters);
   shared.querySelector('#rnsSharedStatus').before(filtersDisclosure);$('managerAdminScope').onchange=filter;$('managerAdminDept').onchange=filter;$('managerAdminExport').onclick=exportAccounts;
   const audit=document.createElement('section');audit.className='panel';audit.dataset.adminSection='audit';audit.innerHTML='<h2>NHẬT KÝ QUẢN TRỊ</h2><p class="small muted">Tối đa 200 sự kiện gần nhất đã được lưu. Không ghi mật khẩu; lịch sử trước khi có chức năng ghi nhật ký có thể không đầy đủ.</p><button type="button" id="managerAdminAuditReload">↻ LÀM MỚI</button><div id="managerAdminAuditList"></div><h3>NHẬT KÝ PHÂN QUYỀN BỘ ĐÀM</h3><div id="managerAdminRadioAudit"></div><h3>NHẬT KÝ MỨC QUYỀN</h3><div id="managerAdminTierAudit"></div><h3>NHẬT KÝ QUYỀN LỊCH LÀM</h3><div id="managerAdminRosterAudit"></div>';node.append(audit);$('managerAdminAuditReload').onclick=loadAudit;
   const sys=document.createElement('section');sys.className='panel';sys.dataset.adminSection='system';sys.innerHTML='<h2>CẤU HÌNH & TRẠNG THÁI HỆ THỐNG</h2><p id="managerAdminHealth" role="status">API quản trị: chưa xác nhận</p><p>Phiên bản nội bộ: V4.6</p><button type="button" id="managerAdminCheck">KIỂM TRA KẾT NỐI</button> <button type="button" data-v300-route="norms">MỞ CẤU HÌNH ĐỊNH MỨC</button><h3>Quyền nghiệp vụ đang áp dụng</h3><div class="tablewrap"><table class="rnsSharedTable"><thead><tr><th>Nhóm</th><th>Quyền hiện tại</th></tr></thead><tbody><tr><td>ADMIN</td><td>Quản trị tài khoản, báo cáo.</td></tr><tr><td>ĐH</td><td>Báo cáo, Viber, báo cáo nhanh, EREPORT, xe giao ca.</td></tr><tr><td>Phòng ban / VIEWER</td><td>Quyền nghiệp vụ theo vai trò hiện hành.</td></tr><tr><td>Tra cứu văn bản</td><td>VIEWER / EDITOR / ADMIN</td></tr></tbody></table></div><p class="small muted">EREPORT lưu cục bộ. Không thể xem hoặc sao lưu dữ liệu EREPORT của máy khác từ ADMIN. Quyền từng báo cáo được cấp độc lập; vai trò phòng giữ quy tắc ghi dữ liệu. Kho JSON toàn bộ chỉ dành cho người có quyền riêng.</p>';node.append(sys);$('managerAdminCheck').onclick=loadShared;
   nav.onclick=e=>{const tab=e.target.closest('[data-admin-tab]');if(tab){showAdminTab(tab.dataset.adminTab);return}const count=e.target.closest('[data-admin-count]');if(count){showAdminTab('accounts');$('managerAdminScope').value=count.dataset.adminCount==='total'?'all':count.dataset.adminCount;filter();}};
   drawOverview();showAdminTab(adminTab);
 }
 function init(){
   if(!$('rnsInvitePanel'))return;
   renderReportChecks('rnsInviteReports',[],'rnsInviteUnit');renderReportChecks('rnsCreateReports',[],'rnsCreateUnit');
   for(const [check,role] of [['rnsCreateRnsAccess','rnsCreateRnsRole']]){
      const checkbox=$(check),select=$(role);
      if(checkbox&&select){select.disabled=!checkbox.checked;checkbox.onchange=()=>{select.disabled=!checkbox.checked;};}
   }
      $('rnsInviteButton').onclick=invite;
   $('rnsCreateButton').onclick=createAccount;
   $('rnsCreateCopy').onclick=copySecret;
   $('rnsCreateDismiss').onclick=dismissSecret;
   $('rnsSharedReload').onclick=loadShared;
   $('rnsEditSave').onclick=editAccount;
   $('rnsEditReset').onclick=()=>resetAccount();
   $('rnsEditClear').onclick=deselect;
   $('rnsResetCopy').onclick=copyReset;
   $('rnsResetDismiss').onclick=closeReset;
   deselect();
   $('rnsLookup').oninput=filter;
   $('rnsSharedList').onclick=e=>{
     const del=e.target.closest('[data-shared-delete]');
     if(del){deleteSharedAccount(del.dataset.sharedDelete);return;}
     const access=e.target.closest('[data-shared-access]');
     if(access){openSharedAccess(access.dataset.sharedAccess);return;}
     const reset=e.target.closest('[data-rns-reset]');
     if(reset){resetAccount(reset.dataset.rnsReset);return;}
     const edit=e.target.closest('[data-rns-edit]');
     if(edit){selectAccount(edit.dataset.rnsEdit);return}
     const b=e.target.closest('[data-rns-existing]');
     if(!b)return;
     $('memberEmail').value=b.dataset.rnsExisting||'';
     $('memberName').value=b.dataset.rnsName||'';
     const role=b.dataset.rnsRole||'VIEWER';
     $('memberUnit').value=role==='ADMIN'?'VIEWER':role;
     $('rnsExistingPanel').scrollIntoView({behavior:'smooth',block:'start'});
     mark('memberMessage','Đã chọn '+$('memberEmail').value+'. Kiểm tra vai trò Radar rồi bấm CẤP / CẬP NHẬT QUYỀN.');
   };
 }
 init();
 async function deleteById(id){await loadShared();if(!loaded)return alert('Chưa tải được danh sách tài khoản xác thực.');const target=accounts.find(a=>a.id===id);if(!target)return alert('Không tìm thấy tài khoản đang sử dụng.');return deleteSharedAccount(id)}
 window.RnsRadarAdmin={loadShared,filter,mountControlCenter,deleteById,hasActiveAuth:id=>loaded?accounts.some(a=>a.id===id):true};
})();