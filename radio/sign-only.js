'use strict';
(()=>{const $=id=>document.getElementById(id),make=(tag,value,cls)=>{const e=document.createElement(tag);if(value)e.textContent=value;if(cls)e.className=cls;return e};
const sdkURL=document.currentScript?.dataset.sdk||'../vendor/supabase.js?v=5.52';
let reportReload=false;
let client=null,clientTask=null,authSubscription=null;
const sign=$('sign');let member=null,uid=null,devices=[],choice=null,photos={},stream=null,cameraGeneration=0,cameraOpening=false,shotKey='',busy=false,loading=false,request=null,enabled=false,view='sign',stockChoice=null,canSign=false,canManage=false,holders=new Map(),permissions=[],reportOffset=0,reportQuery=null,reportBusy=false,reportGeneration=0,reportComplete=false,reportEvents=[],photoExportBusy=false,proofGeneration=0;
const embedded=new URLSearchParams(location.search).get('embedded')==='1'&&window.parent!==window;if(embedded){
 const root=document.documentElement;
 root.classList.add('radio-embedded');
 try{
  const source=window.parent.document.documentElement;
  const syncTheme=()=>{root.dataset.theme=root.dataset.managerTheme=source.dataset.managerTheme||'light'};
  syncTheme();
  new MutationObserver(syncTheme).observe(source,{attributes:true,attributeFilter:['data-manager-theme']});
 }catch{}
}
window.SagsRadioEmbedded={canLeave:()=>!busy&&!request&&!photoExportBusy&&!document.querySelector('dialog[open]')};
function loadRadioSdk(src){return new Promise(resolve=>{const script=document.createElement('script');let done=false;const finish=()=>{if(done)return;done=true;clearTimeout(timer);script.onload=script.onerror=null;resolve(typeof window.supabase?.createClient==='function')};const timer=setTimeout(()=>{script.remove();finish()},8000);script.onload=finish;script.onerror=()=>{script.remove();finish()};script.src=src;script.async=true;document.head.appendChild(script)})}
async function ensureRadioClient(){
 if(embedded){const shared=window.parent.SagsWorkspaceV300?.radioClient?.(window);if(!shared)throw Error('Phiên MANAGER chưa sẵn sàng hoặc chưa có quyền bộ đàm. Mở lại mục Ký nhận bộ đàm.');return attachRadioClient(shared)}
 if(client)return client;
 if(clientTask)return clientTask;
 clientTask=(async()=>{if(typeof window.supabase?.createClient!=='function'){for(const src of [sdkURL,sdkURL+'&retry='+Date.now(),'../supabase-auth-fallback.js?v=5.52']){if(await loadRadioSdk(src))break}}
  if(typeof window.supabase?.createClient!=='function')throw Error('Chưa tải được thư viện Supabase. Kiểm tra mạng rồi bấm Làm mới để tải lại.');
  return attachRadioClient(window.supabase.createClient("https://ivixjhwghprfxdtaupxc.supabase.co","sb_publishable_St8XpAnKgrRm9ItpWmwQXQ_micQk6zm",{auth:{persistSession:true,autoRefreshToken:true}}))
 })();try{return await clientTask}finally{clientTask=null}
}
function attachRadioClient(next){if(client===next)return client;authSubscription?.unsubscribe?.();client=next;authSubscription=client.auth.onAuthStateChange(onRadioAuth)?.data?.subscription||null;return client}

const displayCode=code=>String(code).replace(/^TBDH/,'TBĐH ').replace(/^DH/,'ĐH');
function status(s,bad=false,target='status'){const n=$(target);n.textContent=s;n.dataset.error=bad?'1':'0'}
const stamp=t=>new Date(t).toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'});
function button(text,fn,cls='secondary'){const b=make('button',text,cls);b.type='button';b.onclick=fn;return b}
function setBusy(v){busy=v;for(const n of sign.querySelectorAll('input,button,select,textarea'))n.disabled=v||!!request&&n.id!=='submit';updateReceiveGate()}
async function identity(){await ensureRadioClient();const {data,error}=await client.auth.getUser();if(error||!data?.user||data.user.app_metadata?.rns_must_change_password===true)throw Error('Vui lòng đăng nhập MANAGER trước khi ký nhận.');const u=data.user;
 const q=await client.from('ops_members').select('unit,display_name,active').eq('user_id',u.id).maybeSingle();if(q.error||!q.data?.active)throw Error('Tài khoản Manager chưa hoạt động.');
 if(uid&&uid!==u.id){location.reload();throw Error('Phiên đã thay đổi');}uid=u.id;member=q.data;const [signGrant,manageGrant]=await Promise.all([client.rpc('manager_radio_can_sign'),client.rpc('manager_radio_can_manage')]);if(signGrant.error)throw signGrant.error;if(manageGrant.error)throw manageGrant.error;canSign=signGrant.data===true;canManage=manageGrant.data===true;if(!canSign&&!canManage)throw Error('Cần quyền EREPORT để ký nhận/trả hoặc quyền QUẢN LÝ BỘ ĐÀM để quản lý kho.');if(!canManage){ledgerSeq++;$('ledger').replaceChildren();$('book13').replaceChildren();$('pdf13').hidden=true;holders.clear();permissions=[];reportGeneration++;reportQuery=null;reportOffset=0;$('reportRows').replaceChildren();$('reportPrint').disabled=true;$('reportPhotoPrint').disabled=true;reportEvents=[];reportComplete=false;$('proofBody').replaceChildren();$('permissionList').replaceChildren();if($('proofDialog').open)$('proofDialog').close();} $('account').textContent=(member.display_name||'Nhân viên MANAGER')+(canSign?' · EREPORT':'')+(canManage?' · Quản lý bộ đàm':'');}
async function load(){if(loading||busy)return;loading=true;$('refresh').disabled=true;try{$('account').textContent='Đang xác thực tài khoản…';status('Đang kết nối…');await ensureRadioClient();await identity();const q=await client.from('manager_radio_config').select('enabled').eq('id',1).single();if(q.error)throw q.error;
 enabled=q.data.enabled===true;
 const d=await client.from('manager_radio_devices').select('code,available,holder_id,holder_shift,held_at').order('code');if(d.error)throw d.error;devices=d.data||[];
 board.clear();
 try{const r=await client.rpc('manager_radio_board');if(Array.isArray(r.data))board=new Map(r.data.map(x=>[x.code,x]))}catch{}
 pendingRadios=[];
 if(canSign&&enabled){
  try{
   const p=await client.rpc('manager_radio_pending_devices');
   if(p.error||!Array.isArray(p.data))throw Error();
   pendingRadios=p.data.filter(x=>x?.code&&x.held_at);
   $('pendingMsg').textContent='';
  }catch{$('pendingMsg').textContent='Chưa tải được máy đang chờ ký trả. Hãy làm mới.'}
 }
 $('radioNav').hidden=!canManage;if(!canSign&&view==='sign')view=canManage?'manage':'sign';else if(!canManage)view='sign';
 if(!enabled&&member.unit==='ADMIN')view='stock';
 showView();status(enabled?'Đã kết nối Supabase.':'Danh mục đã tạo. Chờ ADMIN đối soát đủ máy.',!enabled);
 }catch(e){$('work').hidden=true;$('setup').hidden=true;$('warehouse').hidden=true;$('management').hidden=true;$('reportSection').hidden=true;$('radioNav').hidden=true;$('account').textContent='Chưa xác thực được tài khoản';status(e.message||'Chưa kết nối được máy chủ.',true)}finally{loading=false;$('refresh').disabled=false}}
function showView(){
 $('more13').open=false;
 $('pdf13').hidden=!canManage||view!=='pdf';
 $('pdfTab').setAttribute('aria-pressed',String(view==='pdf'));
 if(!$('pdf13').hidden)init13();else $('book13').replaceChildren();
 const admin=member?.unit==='ADMIN';$('radioNav').hidden=!canManage;$('signTab').hidden=!canSign;$('manageTab').hidden=!canManage;$('stockTab').hidden=!canManage;$('traceTab').hidden=!canManage;$('reportSection').hidden=!canManage||view!=='trace';if(!canSign&&view==='sign')view='manage';if(!canManage&&view!=='sign')view='sign';$('signTab').setAttribute('aria-pressed',String(view==='sign'));$('stockTab').setAttribute('aria-pressed',String(view==='stock'));$('manageTab').setAttribute('aria-pressed',String(view==='manage'));$('traceTab').setAttribute('aria-pressed',String(view==='trace'));$('setup').hidden=enabled||!admin||view!=='stock';$('warehouse').hidden=!canManage||view!=='stock';$('management').hidden=!canManage||view!=='manage';$('permissionSection').hidden=!admin;$('work').hidden=!canSign||!enabled||view!=='sign';if(view==='sign'&&enabled&&canSign)render();if(view==='stock'&&canManage)renderWarehouse();if(view==='manage'&&canManage)void loadManagement();if(view==='trace'&&canManage)populateReportControls();}
$('signTab').onclick=()=>{if(busy||loading||photoExportBusy)return;view='sign';showView()};$('stockTab').onclick=()=>{if(busy||loading||photoExportBusy||!canManage)return;view='stock';showView()};$('manageTab').onclick=()=>{if(busy||loading||photoExportBusy||!canManage)return;view='manage';showView()};$('traceTab').onclick=()=>{if(busy||loading||photoExportBusy||!canManage)return;view='trace';showView();void loadReport(true)};
let board=new Map();
async function markRadio(d){
 const b=board.get(d.code);
 if(busy||!b)return;
 const note=prompt(b.lost?'Xác nhận đã tìm thấy '+displayCode(d.code)+' · Nơi tìm thấy':'Báo mất '+displayCode(d.code)+' · Nhập thời điểm phát hiện và nơi gần nhất nếu biết',b.lost?'':'Chưa rõ thời điểm mất');
 if(!note?.trim())return;
 busy=true;
 try{
 const r=b.lost?await client.rpc('manager_radio_incident_resolve',{p_id:b.lost,p_resolution:'Đã tìm thấy · '+note.trim()}):await client.rpc('manager_radio_lost',{machine:d.code,details:note.trim()});
 if(r.error)throw r.error;
 }catch(e){alert(e.message)}finally{busy=false;await load()}
}
function decorate(row,d,actions){
 const b=board.get(d.code)||{},late=b.held_at&&overdue({holder_id:true,held_at:b.held_at,holder_shift:b.shift});
 row.dataset.tone=b.lost?'lost':late?'late':b.held_at?'held':'free';
 if(b.lost)row.append(make('strong','BÁO MẤT · '+stamp(b.reported),'warn29'));
 if(b.held_at)row.append(make('div',(b.name||'Đã nhận')+' · '+(b.shift==='AM'?'Ca sáng':'Ca tối')+' · '+stamp(b.held_at)),make('small',late?'Quá ca · Chưa ký trả':'Đã nhận · Chưa ký trả'));
 else if(b.last_return)row.append(make('small','Đã trả · '+stamp(b.last_return)));
 if(b.lost){const pill=row.querySelector('.pill,.stock-state');if(pill)pill.textContent='Báo mất'}
 if(!row.classList.contains('manage-row')&&actions.children.length&&(canManage||d.holder_id===uid)){
  const more=make('details');more.append(make('summary','Thêm thao tác'));
  while(actions.children.length>1)more.append(actions.children[1]);
  actions.append(more);actions=more;
 }
 if((canManage||d.holder_id===uid)&&(!b.lost||canManage))actions.append(button(b.lost?'Đã tìm thấy':'Báo mất',()=>markRadio(d)));
 if(canManage&&!row.classList.contains('manage-row'))actions.append(button('Hồ sơ',()=>{
  view='trace';showView();$('reportCode').value=d.code;$('reportPerson').value='';$('reportAction').value='';$('reportShift').value='ALL';$('traceAll').checked=true;void loadReport(true)
 }));
}
function filterBoard(){
 const term=$('radioFind').value.trim().toUpperCase(),tone=$('radioTone').value;
 for(const el of document.querySelectorAll('#work .device'))el.hidden=!(el.textContent.toUpperCase().includes(term)&&(!tone||el.dataset.tone===tone));
 if((term||tone)&&Array.from($('pendingList').children).some(el=>!el.hidden))$('pendingBox').open=true;
}
$('radioFind').oninput=$('radioTone').onchange=filterBoard;
async function lossLog(host,f,seq){
 try{
 let q=client.from('manager_radio_incidents').select('code,actor_name,description,reported_at,resolved_at,resolution,resolved_name').like('description','[MẤT]%').order('reported_at',{ascending:false});
 if(f.code)q=q.eq('code',f.code);
 if(!f.all)q=q.gte('reported_at',f.day+'T00:00:00+07:00').lt('reported_at',addDay(f.end,1)+'T00:00:00+07:00');
 if(f.person)q=q.ilike('actor_name','%'+f.person+'%');
 const {data,error}=await q;
 if(seq!==ledgerSeq||!canManage)return;
 if(error)throw error;
 host.append(make('summary','Báo mất theo ngày báo · '+data.length));
 for(const x of data)host.append(make('div',[displayCode(x.code),x.actor_name,stamp(x.reported_at),x.description,x.resolved_at?x.resolved_name+' · '+stamp(x.resolved_at)+' · '+x.resolution:'Chưa tìm thấy'].join(' · '),'entry29'));
 }catch{host.textContent='Chưa tải được lịch sử báo mất.'}
}

let pendingRadios=[];
function render(){if(!canSign)return;const pendingCodes=new Set(pendingRadios.map(d=>d.code)),free=devices.filter(d=>d.available&&!d.holder_id&&!pendingCodes.has(d.code)&&!board.get(d.code)?.held_at),held=devices.filter(d=>d.holder_id===uid);$('freeCount').textContent=free.length;$('heldCount').textContent=held.length;$('listTitle').textContent=held.length?'Máy tôi giữ và máy có thể nhận':'Chọn bộ đàm';const list=$('devices');list.replaceChildren();
 for(const d of [...held,...free]){const row=make('article','','device');const head=make('div','','device-head');head.append(make('strong',displayCode(d.code)),make('span',d.holder_id?'Tôi giữ':'Sẵn sàng','pill'));row.append(head);if(d.holder_id&&!board.has(d.code))row.append(make('p',(d.holder_shift==='AM'?'Ca sáng':'Ca tối')+' · '+stamp(d.held_at)));const actions=make('div','','actions');if(d.holder_id){actions.append(button('↩ Ký trả',()=>openSign('RETURN',d),'primary'));if(free.length)actions.append(button('⇄ Đổi máy',()=>openSign('SWAP',d)))}else actions.append(button('✓ Ký nhận',()=>openSign('ISSUE',d),'primary'));decorate(row,d,actions);row.append(actions);list.append(row)}
 const pending=$('pendingList');pending.replaceChildren();
 const ownCodes=new Set(held.map(d=>d.code)),others=pendingRadios.filter(d=>!ownCodes.has(d.code));
 $('pendingBox').hidden=!others.length;
 $('pendingSummary').textContent='Máy đang có người giữ · '+others.length;
 for(const d of others){
  const row=make('article','','device pending-device'), info=receiveSnapshot(d,board.get(d.code));
  const head=make('div','','device-head');
  head.append(make('strong',displayCode(d.code)),make('span','CHƯA KÝ TRẢ','pending-pill'));
  row.append(head);
  const a=make('div','','actions');
  const receive=button('Nhận tiếp · chưa trả',()=>openSign('ISSUE',d),'pending-action');
  receive.disabled=!info;
  a.append(receive);decorate(row,d,a);
  if(!info)row.append(make('p','Chưa xác minh được người giữ và ca. Bấm Làm mới trước khi nhận.','pending-unverified'));
  row.append(a);pending.append(row);
 }
 filterBoard();if(!list.children.length)list.append(make('p','Không có máy còn trống.'))}

function renderWarehouse(){if(!canManage)return;const stored=devices.filter(d=>!d.available),ready=devices.filter(d=>d.available&&!d.holder_id),out=devices.filter(d=>d.holder_id);$('totalStock').textContent=devices.length;$('storedCount').textContent=stored.length;$('storedLabel').textContent=enabled?'Trong kho':'Chờ đối soát';$('readyCount').textContent=ready.length;$('outCount').textContent=out.length;
 const filter=$('stockFilter').value,list=$('stockList');list.replaceChildren();for(const d of devices){const state=d.holder_id?'OUT':d.available?'READY':'STORE';if(filter!=='ALL'&&filter!==state)continue;const row=make('article','','stock-row');const info=make('div');info.append(make('strong',displayCode(d.code)),make('span',state==='OUT'?'Đang sử dụng':state==='READY'?'Sẵn sàng':enabled?'Trong kho':'Chờ đối soát','stock-state '+state));row.append(info);if(enabled&&state!=='OUT')row.append(button(state==='STORE'?'Xuất kho':'Cất kho',()=>openStock(d,state==='STORE'?'DEPLOY':'STORE'),state==='STORE'?'primary':'secondary'));else if(state==='OUT')row.append(make('small','Phải ký trả trước'));list.append(row)}if(!list.children.length)list.append(make('p','Không có máy ở trạng thái này.'));}
$('stockFilter').onchange=renderWarehouse;
const stockDetails=document.querySelector('.stock-history');stockDetails.ontoggle=()=>{if(stockDetails.open)void loadHistory()};
async function loadHistory(){if(!canManage)return;const n=$('stockHistory');n.textContent='Đang tải…';try{const q=await client.from('manager_radio_stock_events').select('code,actor_name,action,note,changed_at').order('changed_at',{ascending:false}).limit(50);if(q.error)throw q.error;n.replaceChildren();for(const x of q.data||[]){const row=make('div','','stock-event');row.append(make('strong',displayCode(x.code)+' · '+(x.action==='STORE'?'Cất kho':'Xuất kho')),make('small',x.actor_name+' · '+stamp(x.changed_at)),make('span',x.note));n.append(row)}if(!n.children.length)n.textContent='Chưa có điều chuyển.'}catch(e){n.textContent=e.message||'Không tải được lịch sử.'}}
$('activate').onclick=async()=>{if(busy||member?.unit!=='ADMIN')return;const codes=devices.map(d=>d.code);if(codes.length!==17||!$('reconciled').checked)return status('Cần đối soát đủ 17 máy và xác nhận đã bàn giao.',true);if(!confirm('Xác nhận 17 máy đều đã bàn giao về kho?'))return;busy=true;$('activate').disabled=true;try{await identity();const r=await client.rpc('manager_radio_activate',{p_codes:codes,p_confirm:true});if(r.error)throw r.error;status('Đã đối soát. Xuất kho máy cần sử dụng.')}catch(e){status(e.message,true)}finally{busy=false;$('activate').disabled=false;await load()}};
function openStock(d,action){if(busy||!enabled||!canManage||d.holder_id)return;stockChoice={code:d.code,action};$('stockTitle').textContent=(action==='STORE'?'Cất kho':'Xuất kho')+' · '+displayCode(d.code);$('stockNote').value='';$('stockError').textContent='';$('stockDialog').showModal()}
$('stockCancel').onclick=()=>{if(!busy){$('stockDialog').close();stockChoice=null}};$('stockDialog').addEventListener('cancel',e=>{if(busy)e.preventDefault();else stockChoice=null});
$('stockForm').onsubmit=async e=>{e.preventDefault();if(busy||!stockChoice)return;const note=$('stockNote').value.trim();if(!note){$('stockError').textContent='Nhập lý do điều chuyển.';return}busy=true;$('stockSubmit').disabled=true;$('stockCancel').disabled=true;try{await identity();const r=await client.rpc('manager_radio_stock',{p_code:stockChoice.code,p_action:stockChoice.action,p_note:note});if(r.error)throw r.error;$('stockDialog').close();stockChoice=null;status(r.data?'Đã điều chuyển bộ đàm.':'Máy đã ở đúng trạng thái.')}catch(e){$('stockError').textContent=e.message||'Chưa xác nhận được điều chuyển.'}finally{busy=false;$('stockSubmit').disabled=false;$('stockCancel').disabled=false;await load();if(stockDetails.open)void loadHistory()}};

const VN='Asia/Ho_Chi_Minh',dayVN=t=>{const p=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:VN,year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date(t)).map(x=>[x.type,x.value]));return p.year+'-'+p.month+'-'+p.day},addDay=(d,n)=>new Date(Date.parse(d+'T00:00:00Z')+n*86400000).toISOString().slice(0,10);
function vnMinute(t){const p=Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone:VN,hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date(t)).map(x=>[x.type,x.value]));return Number(p.hour)*60+Number(p.minute)}
// The ledger assigns night shifts before 08:00 to the previous operating day.
function receiveDutyDay(shift,time){const day=dayVN(time);return shift==='PM'&&vnMinute(time)<480?addDay(day,-1):day}
function receiveSnapshot(d,b){
 if(!d?.held_at||!b?.held_at||!Number.isFinite(Date.parse(d.held_at))||Date.parse(d.held_at)!==Date.parse(b.held_at)||!['AM','PM'].includes(b.shift)||typeof b.name!=='string'||!b.name.trim())return null;
 return {name:b.name.trim(),shift:b.shift,held_at:d.held_at};
}
function sameReceiveDuty(info,shift,now=Date.now()){
 return !!info&&info.shift===shift&&receiveDutyDay(shift,info.held_at)===receiveDutyDay(shift,now);
}
function receiveAllowed(info,shift,checked){
 return !info||(['AM','PM'].includes(shift)&&checked===true);
}
function shiftName(shift){return shift==='AM'?'Ca sáng':shift==='PM'?'Ca tối':'Chưa rõ ca'}
function updateReceiveGate(){
 const info=choice?.receive||null,shift=$('shift').value,check=$('receiveAck'),same=sameReceiveDuty(info,shift);
 $('receiveWarning').hidden=!info;
 $('receiveAckWrap').hidden=!info;
 if(info){
  $('receiveWarning').dataset.sameDuty=String(same);
  $('receiveHeading').textContent=same?'CẢNH BÁO: CÙNG CA ĐANG CÓ NGƯỜI GIỮ':'MÁY CHƯA KÝ TRẢ';
  $('receiveHolder').textContent=info.name+' · '+shiftName(info.shift);
  $('receiveDetail').textContent='Nhận lúc '+stamp(info.held_at)+' · '+(same?'Cùng ca bạn chọn. Nếu nhận tiếp, lượt trước ghi thiếu ký trả.':'Lượt trước sẽ ghi thiếu ký trả nếu bạn nhận tiếp.');
  $('receiveAckText').textContent='Tôi đã nhận trực tiếp đúng máy '+displayCode(choice.d.code)+' từ người đang giữ và hiểu lượt trước chưa ký trả.';
 }
 check.disabled=busy||!!request||!info||!['AM','PM'].includes(shift);
 $('submit').disabled=busy||(!request&&!receiveAllowed(info,shift,check.checked));
 $('submit').textContent=busy?'ĐANG GỬI…':request?'KIỂM TRA / GỬI LẠI':info?(same?'XÁC NHẬN NHẬN CÙNG CA':'XÁC NHẬN NHẬN TIẾP'):'XÁC NHẬN';
}
$('shift').addEventListener('change',()=>{$('receiveAck').checked=false;updateReceiveGate()});
$('receiveAck').addEventListener('change',updateReceiveGate);
function overdue(d){if(!d.holder_id||!d.held_at||!['AM','PM'].includes(d.holder_shift))return false;let day=dayVN(d.held_at);if(d.holder_shift==='PM')day=addDay(day,vnMinute(d.held_at)<480?0:1);return Date.now()>=Date.parse(day+'T'+(d.holder_shift==='AM'?'19:01:00':'08:30:00')+'+07:00')}
async function loadManagement(){
 if(!canManage||view!=='manage')return;
 const list=$('manageList');
 list.textContent='Đang tải…';
 try{
  const result=await client.rpc('manager_radio_holders');
  if(result.error)throw result.error;
  holders=new Map((result.data||[]).map(row=>[row.code,row.holder_name]));
  renderManagement();
 }catch(e){list.textContent=e.message||'Không tải được danh sách.'}
}
function populateReportControls(){const select=$('reportCode'),old=select.value;select.replaceChildren(make('option','Tất cả máy'));select.firstChild.value='';for(const d of devices){const o=make('option',displayCode(d.code));o.value=d.code;select.append(o)}select.value=old;if(!$('reportDate').value)$('reportDate').value=dayVN(Date.now());}
function renderManagement(){if(!canManage)return;const held=devices.filter(d=>d.holder_id),late=held.filter(overdue);$('manageHeld').textContent=held.length;$('manageLate').textContent=late.length;const filter=$('manageFilter').value,list=$('manageList');list.replaceChildren();for(const d of devices){const late=overdue(d);if(filter==='OUT'&&!d.holder_id||filter==='LATE'&&!late)continue;const row=make('article','','stock-row manage-row'),info=make('div');info.append(make('strong',displayCode(d.code)),make('span',late?'QUÁ CA CHƯA TRẢ':d.holder_id?'Đang sử dụng':d.available?'Sẵn sàng':enabled?'Trong kho':'Chờ đối soát','stock-state '+(late?'LATE':d.holder_id?'OUT':d.available?'READY':'STORE')));if(d.holder_id){info.append(make('span',holders.get(d.code)||'Chưa tải được tên'),make('small',(d.holder_shift==='AM'?'Ca sáng':'Ca tối')+' · Nhận '+stamp(d.held_at)))}const actions=make('div','','manage-actions');actions.append(button('Hồ sơ máy',()=>{if(reportBusy||photoExportBusy)return;$('reportPerson').value='';$('reportAction').value='';view='trace';showView();$('reportCode').value=d.code;$('reportShift').value='ALL';$('traceAll').checked=true;void loadReport(true);$('reportSection').scrollIntoView({block:'start'})}));if(enabled&&d.holder_id&&d.holder_id!==uid)actions.prepend(button('Ký trả thay',()=>openSign('PROXY',d),'primary'));row.append(info,actions);decorate(row,d,actions);list.append(row)}if(!list.children.length)list.append(make('p','Không có máy phù hợp.'))}
$('manageFilter').onchange=renderManagement;
$('permissionSection').ontoggle=()=>{if($('permissionSection').open&&member?.unit==='ADMIN')void loadPermissions()};
async function loadPermissions(){if(member?.unit!=='ADMIN')return;const list=$('permissionList');list.textContent='Đang tải…';try{const q=await client.rpc('manager_radio_permission_list');if(q.error)throw q.error;permissions=q.data||[];renderPermissions()}catch(e){list.textContent=e.message||'Không tải được danh sách.'}}
function renderPermissions(){const list=$('permissionList'),search=$('permissionSearch').value.trim().toLocaleLowerCase('vi');list.replaceChildren();for(const p of permissions.filter(x=>x.display_name.toLocaleLowerCase('vi').includes(search)||x.unit.toLowerCase().includes(search))){const row=make('div','','stock-row'),info=make('div');info.append(make('strong',p.display_name),make('small',p.unit+' · '+(p.granted?'Có quyền quản lý':'Chỉ ký nhận')));row.append(info);if(p.unit==='ADMIN')row.append(make('small','Mặc định'));else row.append(button(p.granted?'Thu hồi':'Cấp quyền',()=>changePermission(p),p.granted?'secondary':'primary'));list.append(row)}if(!list.children.length)list.textContent='Không có tài khoản phù hợp.'}
$('permissionSearch').oninput=renderPermissions;
async function changePermission(p){if(busy||member?.unit!=='ADMIN')return;if(!confirm((p.granted?'Thu hồi':'Cấp')+' quyền quản lý bộ đàm cho '+p.display_name+'?'))return;busy=true;try{await identity();const r=await client.rpc('manager_radio_permission_set',{p_user:p.user_id,p_granted:!p.granted});if(r.error)throw r.error;await loadPermissions();status('Đã cập nhật quyền quản lý bộ đàm.')}catch(e){status(e.message,true)}finally{busy=false}}
function eventRow(x){const row=make('article','','stock-event report-event');const action=(x.returned_for_id?'Trả thay':({ISSUE:'Nhận máy',RETURN:'Trả máy',SWAP:'Đổi máy'})[x.action])||x.action;row.append(make('strong',displayCode(x.code)+(x.new_code?' → '+displayCode(x.new_code):'')+' · '+action),make('span',x.actor_name+' · '+(x.shift==='AM'?'Ca sáng':'Ca tối')+' · '+stamp(x.signed_at)));if(x.returned_for_id)row.append(make('span','Người nhận: '+x.returned_for_name,'proxy-return'));if(x.note)row.append(make('span',x.note));row.append(button('Ảnh xác nhận',()=>openProof(x.request_id),'secondary proof-button'));return row}
async function loadReport(reset){if(!canManage||photoExportBusy)return;if(reportBusy){reportReload||=reset;return}const rows=$('reportRows');if(reset){const day=$('reportDate').value,code=$('reportCode').value,shift=$('reportShift').value,all=$('traceAll').checked;const end=$('reportEndDate').value||day,person=$('reportPerson').value.trim(),action=$('reportAction').value;if(!all&&(end<day||!/^\d{4}-\d\d-\d\d$/.test(end))){$('reportStatus').textContent='Khoảng ngày không hợp lệ.';return}if(all&&!code){$('reportStatus').textContent='Chọn một mã máy để tra cứu mọi ngày.';return}if(!all&&!/^\d{4}-\d\d-\d\d$/.test(day)){$('reportStatus').textContent='Chọn ngày khai thác.';return}reportQuery={day,end,code,shift,all,person,action,asOf:new Date().toISOString()};reportOffset=0;reportEvents=[];reportComplete=false;rows.replaceChildren();$('reportTitle').textContent=all?'Lịch sử '+displayCode(code):'Báo cáo ký nhận · '+day+(end!==day?' → '+end:'')+' · '+(shift==='AM'?'Ca sáng':shift==='PM'?'Ca tối':'Cả 2 ca');}
 if(!reportQuery)return;if(reset)void loadLedger(reportQuery);reportBusy=true;$('reportLoad').disabled=true;$('reportMore').disabled=true;$('reportPrint').disabled=true;$('reportPhotoPrint').disabled=true;const gen=++reportGeneration;try{const f=reportQuery;let q=client.from('manager_radio_events').select('request_id,actor_name,action,code,new_code,shift,signed_at,note,returned_for_id,returned_for_name').order('signed_at',{ascending:false}).order('request_id',{ascending:false}).lte('signed_at',f.asOf);if(f.person){const name=f.person.replace(/[^\p{L}\p{N} -]/gu,'').trim();if(name)q=q.or('actor_name.ilike.*'+name+'*,returned_for_name.ilike.*'+name+'*');}if(f.action)q=q.eq('action',f.action);if(f.code)q=q.or('code.eq.'+f.code+',new_code.eq.'+f.code);if(!f.all){const next=addDay(f.end,1),amStart=f.day+'T00:00:00+07:00',amEnd=next+'T00:00:00+07:00',pmStart=f.day+'T08:00:00+07:00',pmEnd=next+'T08:00:00+07:00';if(f.shift==='AM')q=q.eq('shift','AM').gte('signed_at',amStart).lt('signed_at',amEnd);else if(f.shift==='PM')q=q.eq('shift','PM').gte('signed_at',pmStart).lt('signed_at',pmEnd);else q=q.or('and(shift.eq.AM,signed_at.gte.'+amStart+',signed_at.lt.'+amEnd+'),and(shift.eq.PM,signed_at.gte.'+pmStart+',signed_at.lt.'+pmEnd+')')}
 const limit=f.all?100:500,r=await q.range(reportOffset,reportOffset+limit-1);if(r.error)throw r.error;if(gen!==reportGeneration||!canManage)return;for(const x of r.data||[]){rows.append(eventRow(x));reportEvents.push(x)}reportOffset+=(r.data||[]).length;$('reportStatus').textContent=reportOffset+' giao dịch đã tải'+((r.data||[]).length===limit?' · Có thể còn dữ liệu':'');$('reportMore').hidden=(r.data||[]).length!==limit;reportComplete=(r.data||[]).length!==limit;$('reportPrint').disabled=!reportOffset||!reportComplete;$('reportPhotoPrint').disabled=!reportOffset||!reportComplete;if(!reportOffset)rows.textContent='Không có giao dịch.'}catch(e){$('reportStatus').textContent=e.message||'Không tải được lịch sử.'}finally{reportBusy=false;$('reportLoad').disabled=false;$('reportMore').disabled=false;if(reportReload){reportReload=false;if(view==='trace')void loadReport(true)}}}
$('reportLoad').onclick=()=>loadReport(true);
$('reportCode').onchange=()=>{$('traceAll').checked=false;void loadReport(true)};
$('traceToday').onclick=()=>{$('reportDate').value=dayVN(Date.now());$('reportEndDate').value='';$('reportCode').value='';$('reportShift').value='ALL';$('reportPerson').value='';$('reportAction').value='';$('traceAll').checked=false;void loadReport(true)};
$('reportPerson').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();void loadReport(true)}};
$('reportMore').onclick=()=>loadReport(false);$('reportPrint').onclick=async()=>{if(!canManage||!reportOffset||!reportComplete||photoExportBusy)return;try{await identity();if(!canManage)throw Error('Quyền quản lý đã thay đổi.');document.body.classList.add('print-radio-report');window.print();document.body.classList.remove('print-radio-report')}catch(e){status(e.message,true)}};
const validProof=url=>typeof url==='string'&&/^data:image\/(jpeg|png);base64,/.test(url);
const proofParts=d=>[['Ảnh bộ đàm',d.photo],['Ảnh máy nhận thay thế',d.new_photo],['Chữ ký (lịch sử)',d.signature]];
function addProofImages(host,d,id,download=false){
 let count=0;for(const [label,url] of proofParts(d)){if(!validProof(url))continue;count++;const im=make('img');im.src=url;im.alt=label;host.append(make('h3',label),im);if(download){const link=make('a','Tải '+label.toLowerCase(),'proof-download');link.href=url;link.download='BO-DAM-'+id+'-'+count+(url.startsWith('data:image/png')?'.png':'.jpg');host.append(link)}}
 if(!count)host.append(make('p','Không có ảnh/chữ ký hợp lệ trong giao dịch này.'));
}
$('reportPhotoPrint').onclick=async()=>{
 if(!canManage||!reportComplete||!reportEvents.length||photoExportBusy)return;
 if(reportEvents.length>60){$('reportStatus').textContent='Tối đa 60 giao dịch mỗi PDF kèm ảnh. Chọn khoảng ngày/máy nhỏ hơn; không xuất thiếu ảnh.';return}
 const gen=reportGeneration,events=reportEvents.slice(),area=$('reportPrintArea'),proofs=make('section','','report-photo-pages');
 photoExportBusy=true;$('reportPhotoPrint').disabled=true;$('reportPrint').disabled=true;$('reportLoad').disabled=true;
 try{
  await identity();if(!canManage||gen!==reportGeneration)throw Error('Quyền hoặc bộ lọc đã thay đổi.');
  for(const x of events){
   const r=await client.from('manager_radio_events').select('photo,signature,new_photo').eq('request_id',x.request_id).single();
   if(r.error)throw r.error;if(!canManage||gen!==reportGeneration)throw Error('Phiên hoặc quyền đã thay đổi.');
   const card=make('article','','report-proof-page');card.append(eventRow(x));addProofImages(card,r.data,x.request_id);proofs.append(card);
  }
  area.append(proofs);await Promise.all([...proofs.querySelectorAll('img')].map(im=>im.decode().catch(()=>{throw Error('Ảnh không giải mã được; chưa xuất PDF.')})));
  if(!canManage||gen!==reportGeneration)throw Error('Phiên hoặc quyền đã thay đổi.');
  document.body.classList.add('print-radio-report','print-radio-photos');window.print();
 }catch(e){$('reportStatus').textContent=e.message||'Không xuất được PDF kèm ảnh.'}
 finally{proofs.remove();document.body.classList.remove('print-radio-report','print-radio-photos');photoExportBusy=false;$('reportLoad').disabled=false;$('reportPrint').disabled=!canManage||!reportComplete||!reportOffset;$('reportPhotoPrint').disabled=$('reportPrint').disabled}
};
$('proofClose').onclick=()=>{$('proofDialog').close()};$('proofDialog').addEventListener('close',()=>{proofGeneration++;$('proofBody').replaceChildren()});
async function openProof(id){if(!canManage)return;const token=++proofGeneration,body=$('proofBody');body.textContent='Đang tải ảnh xác nhận…';$('proofDialog').showModal();try{const r=await client.from('manager_radio_events').select('photo,signature,new_photo').eq('request_id',id).single();if(r.error)throw r.error;if(token!==proofGeneration||!$('proofDialog').open||!canManage)return;body.replaceChildren();addProofImages(body,r.data,id,true)}catch(e){if(token===proofGeneration&&$('proofDialog').open&&canManage)body.textContent=e.message||'Không tải được ảnh.'}}

// Scope the mobile overlay to this frame, even if navigation removes it.
function syncRadioDialog(){
 const frame=window.frameElement;
 if(frame?.id==='managerRadioFrame')frame.toggleAttribute('data-radio-modal',!!document.querySelector('dialog[open]'));
}
const modalWatch=new MutationObserver(syncRadioDialog);
for(const dlg of document.querySelectorAll('dialog'))modalWatch.observe(dlg,{attributes:true,attributeFilter:['open']});
syncRadioDialog();
function openSign(action,d){if((action==='PROXY'?!canManage:!canSign)||busy||loading||sign.open)return;
 const receive=action==='ISSUE'&&d.held_at?receiveSnapshot(d,board.get(d.code)):null;
 if(action==='ISSUE'&&d.held_at&&!receive){status('Chưa xác minh được người đang giữ và ca trực. Bấm Làm mới.',true);return}
 choice={action,d,receive};$('receiveAck').checked=false;$('proxyReturnNote').hidden=action!=='PROXY';$('proxyReturnNote').textContent=action==='PROXY'?'Người nhận: '+(holders.get(d.code)||'—')+' · Trả thay vì người nhận quên trả':'';$('note').parentElement.hidden=action==='PROXY';photos={};request=null;$('note').value='';$('shift').value=action==='ISSUE'?'':d.holder_shift;$('shift').disabled=action!=='ISSUE';$('shiftWrap').hidden=action!=='ISSUE';$('shift').required=action==='ISSUE';$('swapWrap').hidden=action!=='SWAP';$('newCode').replaceChildren();for(const x of devices.filter(x=>x.available&&!x.holder_id)){const o=make('option',displayCode(x.code));o.value=x.code;$('newCode').append(o)}$('signTitle').textContent=({ISSUE:'Ký nhận',RETURN:'Ký trả',PROXY:'Ký trả thay',SWAP:'Đổi máy'})[action]+' · '+displayCode(d.code);const rows=$('photoRows');rows.replaceChildren();addPhoto(rows,'old',action==='SWAP'?'Ảnh máy trả':'Ảnh bộ đàm');if(action==='SWAP')addPhoto(rows,'new','Ảnh máy nhận');status('',false,'signStatus');setBusy(false);$('shift').disabled=action!=='ISSUE';sign.showModal()}
function addPhoto(parent,key,title){const box=make('section','','photo');box.append(make('label',title));const preview=make('img');preview.id='photo-'+key;preview.alt=title;preview.hidden=true;const time=make('small','','photo-time');time.id='photo-time-'+key;box.append(preview,time,button('Chụp ảnh trực tiếp',()=>openCamera(key)));parent.append(box)}
function captureStamp(now){const p=Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Ho_Chi_Minh',day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}).formatToParts(now).map(x=>[x.type,x.value]));return p.day+'/'+p.month+'/'+p.year+' '+p.hour+':'+p.minute+':'+p.second+' (GMT+7)'}
function savePhoto(key,video,w,h){if(!choice||!sign.open||!stream||video!==$('video')||video.srcObject!==stream||!stream.getVideoTracks().some(t=>t.readyState==='live'))throw Error('Chỉ chấp nhận ảnh chụp camera trực tiếp.');const now=new Date(),when=captureStamp(now),code=displayCode(key==='new'?$('newCode').value:choice.d.code),action=key==='new'?'NHẬN':choice.action==='ISSUE'?'NHẬN':choice.action==='PROXY'?'TRẢ THAY':'TRẢ';const c=document.createElement('canvas'),scale=Math.min(1,1280/Math.max(w,h));c.width=Math.max(1,Math.round(w*scale));const height=Math.max(1,Math.round(h*scale)),font=Math.max(14,Math.round(c.width*.028)),band=Math.ceil(font*3.4);c.height=height+band;const g=c.getContext('2d');g.drawImage(video,0,0,c.width,height);g.fillStyle='#142d40';g.fillRect(0,height,c.width,band);g.fillStyle='#fff';g.font='bold '+font+'px sans-serif';g.textBaseline='top';g.fillText('SAGS CXR · '+action+' · '+code,8,height+5,c.width-16);g.font=font+'px sans-serif';g.fillText(when,8,height+font*1.6,c.width-16);let url='';for(let q=.82;q>=.25;q-=.1){url=c.toDataURL('image/jpeg',q);if(url.length<=700000)break}if(url.length>700000)throw Error('Ảnh quá lớn; chụp lại.');photos[key]=url;const p=$('photo-'+key);p.src=url;p.hidden=false;
 const section=p.closest('.photo');
 if(section){section.querySelector('button').textContent='Chụp lại';requestAnimationFrame(()=>section.scrollIntoView({block:'nearest'}))}
 $('photo-time-'+key).textContent='Chụp lúc '+when}
async function openCamera(key){if(busy||request||cameraOpening||stream||!choice||!sign.open)return;const gen=++cameraGeneration,selected=choice;cameraOpening=true;let media;try{if(!navigator.mediaDevices?.getUserMedia)throw Error('Không hỗ trợ camera trực tiếp');media=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}},audio:false});if(gen!==cameraGeneration||choice!==selected||!sign.open){media.getTracks().forEach(t=>t.stop());return}shotKey=key;stream=media;const v=$('video');v.srcObject=stream;$('cameraStatus').textContent='Chỉ chụp trực tiếp · Ngày giờ tự đóng dấu trên ảnh.';$('camera').showModal();await v.play()}catch(e){media?.getTracks().forEach(t=>t.stop());if(gen===cameraGeneration){stopCamera();status('Không mở được camera trực tiếp. Cấp quyền camera và thử lại; không được chọn ảnh từ thư viện.',true,'signStatus')}}finally{cameraOpening=false}}
function stopCamera(){cameraGeneration++;stream?.getTracks().forEach(t=>t.stop());stream=null;$('video').srcObject=null;if($('camera').open)$('camera').close()}
$('cameraClose').onclick=stopCamera;$('camera').addEventListener('cancel',e=>{e.preventDefault();stopCamera()});$('snap').onclick=()=>{try{const v=$('video');if(!v.videoWidth||v.readyState<2)throw Error('Camera chưa sẵn sàng');savePhoto(shotKey,v,v.videoWidth,v.videoHeight);stopCamera()}catch(e){$('cameraStatus').textContent=e.message}};
function closeSign(){if(busy||request)return;stopCamera();if(sign.open)sign.close();choice=null;photos={}}
$('newCode').onchange=()=>{if(choice?.action==='SWAP'){delete photos.new;const p=$('photo-new');if(p){p.hidden=true;p.removeAttribute('src');$('photo-time-new').textContent='Chụp lại ảnh máy nhận mới.'}}};$('cancel').onclick=closeSign;sign.addEventListener('cancel',e=>{e.preventDefault();closeSign()});
$('signForm').onsubmit=async e=>{e.preventDefault();if(busy||!choice)return;try{if(!request){if(!photos.old||choice.action==='SWAP'&&!photos.new)throw Error('Cần chụp đầy đủ ảnh bộ đàm.');if(choice.action==='ISSUE'&&!$('shift').value)throw Error('Chọn ca trực.');if(!receiveAllowed(choice.receive,$('shift').value,$('receiveAck').checked))throw Error('Cần xác nhận đã nhận bàn giao trực tiếp từ người đang giữ máy.');request=choice.action==='PROXY'?{p_request:crypto.randomUUID(),p_code:choice.d.code,p_holder:choice.d.holder_id,p_held_at:choice.d.held_at,p_photo:photos.old}:{p_request:crypto.randomUUID(),p_action:choice.action,p_code:choice.d.code,p_shift:$('shift').value,p_photo:photos.old,p_signature:null,p_new_code:choice.action==='SWAP'?$('newCode').value:null,p_new_photo:choice.action==='SWAP'?photos.new:null,p_note:(choice.action==='ISSUE'?'@R29|'+(choice.d.held_at||'')+'|':'')+(choice.receive?'Đã xác nhận nhận bàn giao trực tiếp. '+(sameReceiveDuty(choice.receive,$('shift').value)?'Nhận tiếp cùng ca. ':''):'')+$('note').value};}setBusy(true);await identity();const r=await client.rpc(choice.action==='PROXY'?'manager_radio_return_on_behalf':'manager_radio_sign',request);if(r.error){if(r.error.code==='P0001'){request=null;throw Error(r.error.message)}throw Error('Chưa xác nhận được kết quả. Bấm KIỂM TRA / GỬI LẠI để dùng cùng mã giao dịch, không tạo lượt mới.')}if(!r.data?.ok)throw Error('Chưa xác nhận được kết quả.');const label=$('signTitle').textContent,at=r.data.signed_at;request=null;setBusy(false);closeSign();$('receipt').textContent=label+' · '+stamp(at);$('done').showModal();await load()}catch(e){status(e.message,true,'signStatus')}finally{setBusy(false);if(choice)$('shift').disabled=choice.action!=='ISSUE'}};
$('ack').onclick=()=>$('done').close();$('refresh').onclick=load;window.addEventListener('pagehide',stopCamera);document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!sign.open)void load()});window.addEventListener('beforeunload',e=>{if(busy||request){e.preventDefault();e.returnValue=''}});
// Ledger periods refer to the original issue shift, including returns in later periods.
let ledgerSeq=0;
function period29(date,month){
 const d=new Date(date+'T00:00:00Z');
 if(month)return [date.slice(0,7)+'-01',new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,0)).toISOString().slice(0,10)];
 const monday=addDay(date,-((d.getUTCDay()+6)%7));
 return [monday,addDay(monday,6)];
}
for(const id of ['week29','month29'])$(id).onclick=()=>{
 const [start,end]=period29($('reportDate').value||dayVN(Date.now()),id==='month29');
 $('reportDate').value=start;$('reportEndDate').value=end;$('traceAll').checked=false;
 $('reportShift').value='ALL';$('reportAction').value='';void loadReport(true);
};
function classify29(x,now){
 const due=Date.parse(x.due_at);
 if(x.state==='OPEN')return now>=due?'Quá hạn chưa trả':'Đang giữ';
 if(x.state==='RETURNED')return Date.parse(x.returned_at)>=due?'Trả trễ':'Đã trả';
 return ({PROXY:'Trả thay',MISSING:'Không ký trả'})[x.state]||'Cần đối chiếu';
}
const missing29=x=>['PROXY','MISSING'].includes(x.state);
function summary29(rows,device=false){
 const m=new Map();
 for(const x of rows){
  const k=device?x.device:x.actor_id;
  if(!m.has(k))m.set(k,[device?displayCode(k):x.actor_name,0,0,0,0,0,0,0]);
  const a=m.get(k);a[1]++;
  a[({RETURNED:2,PROXY:3,MISSING:4,OPEN:5})[x.state]||6]++;
  if(x.label==='Trả trễ')a[7]++;
 }
 return [...m.values()].sort((a,b)=>b[4]+b[3]-a[4]-a[3]||a[0].localeCompare(b[0],'vi'));
}
async function loadLedger(f){
 const seq=++ledgerSeq,host=$('ledger');
 host.textContent='Đang ghép lượt nhận và trả…';
 try{
  let rows=[];
  for(let offset=0;;offset+=400){
   let q=client.from('manager_radio_ledger').select('*').order('signed_at',{ascending:false}).order('request_id').lte('signed_at',f.asOf);
   if(!f.all)q=q.gte('duty_day',f.day).lte('duty_day',f.end);
   if(f.code)q=q.eq('device',f.code);
   if(f.shift!=='ALL')q=q.eq('shift',f.shift);
   const part=await q.range(offset,offset+399);
   if(seq!==ledgerSeq||!canManage)return;
   if(part.error)throw part.error;
   rows.push(...part.data);
   if(part.data.length<400)break;
  }
  const norm=v=>String(v||'').toLocaleLowerCase('vi');
  rows=rows.filter(x=>norm(x.actor_name).includes(norm(f.person))).map(x=>({...x,label:classify29(x,Date.now())}));
  const title=(f.code?displayCode(f.code):'Tất cả máy')+' · '+(f.all?'Toàn bộ lịch sử':f.day+' → '+f.end)+' · '+(f.shift==='ALL'?'Cả hai ca':f.shift)+(f.person?' · '+f.person:'');
  const head=['Nhân viên','Nhận','Tự trả','Trả thay','Không ký','Còn mở','Cần soát','Trong đó trễ'];
  const stats=summary29(rows),byDevice=summary29(rows,true),miss=rows.filter(missing29);
  const details=['Ngày ca','Ca','Máy','Người nhận','Giờ nhận','Giờ trả','Kết quả','Người trả','Người nhận tiếp','Lúc nhận tiếp','ID nhận','ID trả'];
  const line=x=>[x.duty_day,x.shift,displayCode(x.device),x.actor_name,stamp(x.signed_at),x.returned_at?stamp(x.returned_at):'',x.label,x.returned_by||'',x.replaced_by||'',x.replaced_at?stamp(x.replaced_at):'',x.request_id,x.return_id||''];
  host.replaceChildren(make('h3',title),make('p','Theo ca nhận · Bộ lọc loại giao dịch chỉ áp dụng cho nhật ký bên dưới.'));
  const totals=make('div','','totals29');
  for(const [name,n] of [['Lượt nhận',rows.length],['Tự trả',rows.filter(x=>x.state==='RETURNED').length],['Trả thay',rows.filter(x=>x.state==='PROXY').length],['Không ký',rows.filter(x=>x.state==='MISSING').length],['Còn mở',rows.filter(x=>x.state==='OPEN').length]]){
   const tile=make('div');tile.append(make('strong',String(n)),make('small',name));totals.append(tile)
  }
  const actions=make('div','','actions'),list=make('div'),people=make('details'),lossPanel=make('details');
  host.append(totals,actions,people,lossPanel,list);
  people.append(make('summary','Theo nhân viên · '+stats.length));
  for(const a of stats)people.append(button(a[0]+' · '+a[1]+' nhận · '+(a[3]+a[4])+' thiếu ký cá nhân',()=>{ $('reportPerson').value=a[0];void loadReport(true)}));
  void lossLog(lossPanel,f,seq);
  function show(arr){
   list.replaceChildren();
   let at=0;
   function more(){
    list.querySelector('.more29')?.remove();
    for(const x of arr.slice(at,at+25)){
     const card=make('article','','entry29'),controls=make('div','','actions');
     card.append(make('strong',displayCode(x.device)+' · '+x.actor_name+' · '+x.shift),make('b',x.label,missing29(x)||x.label.startsWith('Quá')?'warn29':''));const pair=make('div','','pair13');
     pair.append(make('div','Nhận · '+x.actor_name+' · '+stamp(x.signed_at)),make('div',x.returned_at?'Trả · '+(x.returned_by||x.actor_name)+' · '+stamp(x.returned_at):'Chưa có chữ ký trả'));card.append(pair);
     if(x.state==='PROXY')card.append(make('div','Người trả thay · '+x.returned_by));
     if(x.replaced_at)card.append(make('div','Nhận tiếp · '+x.replaced_by+' · '+stamp(x.replaced_at)));
     controls.append(button('Ảnh nhận',()=>openProof(x.request_id)));
     if(x.return_id)controls.append(button('Ảnh trả',()=>openProof(x.return_id)));
     card.append(controls);list.append(card);
    }
    at+=25;
    if(at<arr.length)list.append(button('Xem tiếp',more,'more29'));
    if(!arr.length)list.textContent='Không có lượt phù hợp.';
   }more();
  }
  actions.append(button('Tất cả',()=>show(rows)),button('Thiếu ký cá nhân · '+miss.length,()=>show(miss)),button('Còn mở',()=>show(rows.filter(x=>x.state==='OPEN'))));
  if(rows.length)actions.append(button('Excel',()=>excel29(title,[['Tổng hợp',head,...stats],['Chi tiết',details,...rows.map(line)],['Thiếu ký',details,...miss.map(line)],['Theo máy',['Máy',...head.slice(1)],...byDevice]])),button('Ảnh PNG',()=>png29(title,stats)));
  show(rows);
 }catch(e){if(seq===ledgerSeq)host.textContent='Không tải được hồ sơ · '+e.message}
}

function download29(url,ext){
 const a=document.createElement('a');a.href=url;a.download='Bo-dam-'+dayVN(Date.now())+'.'+ext;a.click();
 if(url.startsWith('blob:'))setTimeout(()=>URL.revokeObjectURL(url),30000);
}
function excel29(title,sheets){
 const escape=v=>String(v).replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g,'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
 const ns='urn:schemas-microsoft-com:office:spreadsheet';
 let xml='<?xml version="1.0" encoding="UTF-8"?><?mso-application progid="Excel.Sheet"?><Workbook xmlns="'+ns+'" xmlns:ss="'+ns+'">';
 for(const [name,...rows] of sheets){
  xml+='<Worksheet ss:Name="'+name+'"><Table><Column ss:Width="165" ss:Span="'+(rows[0].length-1)+'"/>';
  for(const row of [[title],...rows])xml+='<Row>'+row.map(v=>'<Cell><Data ss:Type="'+(typeof v==='number'?'Number':'String')+'">'+escape(v)+'</Data></Cell>').join('')+'</Row>';
  xml+='</Table></Worksheet>';
 }
 download29(URL.createObjectURL(new Blob([xml+'</Workbook>'],{type:'application/vnd.ms-excel'})),'xml');
}
function png29(title,stats){
 const c=document.createElement('canvas');c.width=1400;c.height=188+stats.length*47;
 const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.fillStyle='#153957';g.fillRect(0,0,1400,108);g.fillStyle='#fff';g.font='bold 31px Arial';g.fillText('SAGS CXR   /   SỔ NHẬN – TRẢ BỘ ĐÀM',30,45);g.font='23px Arial';g.fillText(title,30,85,1340);
 [['Nhân viên','Nhận','Tự trả','Trả thay','Không ký','Còn mở','Cần soát','Trả trễ'],...stats].forEach((row,i)=>{
  if(i%2===0){g.fillStyle='#ebf3fa';g.fillRect(0,110+47*i,1400,47)}
  g.font=(i?'':'bold ')+'21px Arial';
  row.forEach((v,j)=>{g.fillStyle=j>=3&&v>0?'#a82c2c':'#163959';g.fillText(String(v),j?340+148*(j-1):30,141+i*47,j?140:295)});
 });
 download29(c.toDataURL('image/png'),'png');
}

function onRadioAuth(event){if(event==='SIGNED_OUT'){stopCamera();if(sign.open)sign.close();request=null;choice=null;photos={};$('work').hidden=true;$('setup').hidden=true;$('warehouse').hidden=true;$('management').hidden=true;$('reportSection').hidden=true;$('radioNav').hidden=true;canManage=false;ledgerSeq++;$('ledger').replaceChildren();reportGeneration++;reportEvents=[];reportComplete=false;$('reportPrint').disabled=true;$('reportPhotoPrint').disabled=true;holders.clear();permissions=[];$('reportRows').replaceChildren();$('proofBody').replaceChildren();for(const id of ['proofDialog'])if($(id).open)$(id).close();if($('stockDialog').open)$('stockDialog').close();stockChoice=null;status('Phiên MANAGER đã đăng xuất.',true)}}window.addEventListener('pagehide',e=>{if(!e.persisted){authSubscription?.unsubscribe?.();authSubscription=null}});
// A closed handover is only visible from its actual timestamp.
function snapshot13(rows,start,end){
 const result=[];
 for(const row of rows){
  if(Date.parse(row.signed_at)>end)continue;
  const x={...row};
  if(Date.parse(x.returned_at)>end||Date.parse(x.replaced_at)>end)
   Object.assign(x,{state:'OPEN',returned_at:null,returned_by:null,return_id:null,replaced_at:null,replaced_by:null});
  if(Date.parse(x.returned_at||x.replaced_at)<start)continue;
  x.label=classify29(x,end);
  result.push(x);
 }
 return result;
}
function init13(){
 const sel=$('code13'),prev=sel.value;
 sel.length=1;
 for(const d of devices)sel.add(new Option(displayCode(d.code),d.code));
 sel.value=prev;
 if(!sel.value)sel.selectedIndex=0;
 if(!$('from13').value)$('range13').onchange();
}
$('pdfTab').onclick=()=>{
 if(!canManage||busy||loading||photoExportBusy)return;
 view='pdf';showView();
};
$('range13').onchange=()=>{
 const i=$('range13').selectedIndex,t=dayVN(Date.now());
 if(i===3)return;
 const [a,b]=i?period29(t,i===2):[t,t];
 $('from13').value=a;$('to13').value=b;
};
for(const id of ['from13','to13'])$(id).onchange=()=>$('range13').selectedIndex=3;
$('options13').oninput=()=>{$('book13').replaceChildren();$('note13').textContent=''};
async function pages13(query){
 const rows=[];
 for(let offset=0;;offset+=400){
  const {data,error}=await query().range(offset,offset+399);
  if(error)throw error;
  rows.push(...data);
  if(data.length<400)return rows;
 }
}
$('options13').onsubmit=async e=>{
 e.preventDefault();
 if(!canManage||photoExportBusy||loading||busy)return;
 const a=$('from13').value,b=$('to13').value,code=$('code13').value,person=$('person13').value.trim().toUpperCase(),warn=$('warn13').checked,pics=$('pics13').checked;
 const start=Date.parse(a+'T00:00:00+07:00'),end=Math.min(Date.now(),Date.parse(b+'T23:59:59.999+07:00'));
 const host=$('book13'),note=$('note13'),user=uid;
 host.replaceChildren();
 if(!(start<=end)){note.textContent='Kiểm tra lại khoảng ngày.';return}
 photoExportBusy=true;
 for(const el of e.target.elements)el.disabled=true;
 note.textContent='Đang ghép các lượt nhận và trả…';
 try{
  await identity();
  const cutoff=new Date(end).toISOString();
  const [raw,loss]=await Promise.all([
   pages13(()=>client.from('manager_radio_ledger').select('*').lte('signed_at',cutoff).order('signed_at').order('request_id')),
   pages13(()=>client.from('manager_radio_incidents').select('code,actor_name,description,reported_at,resolved_at,resolution,resolved_name').like('description','[MẤT]%').lte('reported_at',cutoff).order('reported_at').order('code'))
  ]);
  const all=snapshot13(raw,start,end),codes=devices.map(d=>d.code).filter(c=>!code||c===code).sort();
  const incidents=loss.filter(x=>codes.includes(x.code)&&!(Date.parse(x.resolved_at)<start));
  const rows=all.filter(x=>codes.includes(x.device)&&[x.actor_name,x.returned_by].some(n=>(n||'').toUpperCase().includes(person))&&(!warn||!['Đã trả','Đang giữ'].includes(x.label)));
  rows.sort((x,y)=>x.device.localeCompare(y.device)||Date.parse(x.signed_at)-Date.parse(y.signed_at));
  const book=make('div');
  function table(title,headers,data,cls=''){
   book.append(make('h3',title));
   const t=make('table','',cls),head=t.createTHead().insertRow(),body=t.createTBody();
   for(const label of headers)head.append(make('th',label));
   for(const values of data){
    const r=body.insertRow();
    values.forEach((v,i)=>{const cell=r.insertCell();cell.dataset.key=headers[i];cell.textContent=v??'—'});
   }
   book.append(t);
  }
  book.append(make('h2','SAGS CXR · SỔ NHẬN – TRẢ BỘ ĐÀM'),make('p',a+' đến '+b+' · Chốt lúc '+stamp(end)+' (GMT+7) · '+codes.length+' máy'));
  const holder=(c,t)=>{
   if(incidents.some(x=>x.code===c&&Date.parse(x.reported_at)<=t&&!(Date.parse(x.resolved_at)<=t)))return 'Báo mất';
   return all.find(x=>x.device===c&&Date.parse(x.signed_at)<=t&&!(Date.parse(x.returned_at||x.replaced_at)<=t))?.actor_name||'—';
  };
  table('Tổng quan theo máy · Toàn kỳ',['Máy','Đầu kỳ','Nhận','Tự trả','Trả thay','Thiếu ký trả','Cuối kỳ'],codes.map(c=>{
   const s=all.filter(x=>x.device===c),count=k=>s.filter(x=>x.state===k).length;
   return [displayCode(c),holder(c,start-1),s.filter(x=>Date.parse(x.signed_at)>=start).length,count('RETURNED'),count('PROXY'),count('MISSING'),holder(c,end)]
  }));
  if(incidents.length)table('Báo mất và tìm thấy',['Máy','Người báo','Thời điểm báo','Ghi chú','Tìm thấy'],incidents.map(x=>[displayCode(x.code),x.actor_name,stamp(x.reported_at),x.description,Date.parse(x.resolved_at)<=end?x.resolved_name+' · '+stamp(x.resolved_at)+' · '+x.resolution:'Chưa tìm thấy']));
  book.append(make('p','Chi tiết · '+rows.length+' lượt'+(person?' · '+person:'')+(warn?' · Chỉ lượt cần kiểm tra':'')));
  if(rows.length){
   table('Đối chiếu nhận – trả',['Máy','Ca','Người nhận','Giờ nhận','Người trả','Giờ trả','Kết quả'],rows.map(x=>[displayCode(x.device),x.shift,x.actor_name,stamp(x.signed_at),x.returned_by||(x.state==='RETURNED'?x.actor_name:'—'),x.returned_at?stamp(x.returned_at):'—',x.label+(x.replaced_at?' · '+x.replaced_by+' nhận tiếp '+stamp(x.replaced_at):'')]));
   table('Theo người nhận · Tỷ lệ tự trả trên lượt đã kết thúc',['Nhân viên','Lượt','Tự trả','Trả thay','Thiếu ký','Đang giữ','Đối chiếu','Trễ','Tự trả (%)'],summary29(rows).map(s=>{
    const n=s[2]+s[3]+s[4];return [...s,n?Math.round(100*s[2]/n)+'%':'—']
   }));
   const byDay=new Map();
   for(const x of rows)for(const [time,mark] of [[x.signed_at,'N'],[x.returned_at,x.state==='PROXY'?'H':'T'],[x.replaced_at,'!']]){
    if(!time||Date.parse(time)<start)continue;
    const day=dayVN(time);
    if(!byDay.has(day))byDay.set(day,new Map());
    const m=byDay.get(day);m.set(x.device,(m.get(x.device)||'')+mark);
   }
   if(byDay.size)table('N nhận · T trả · H trả thay · ! thiếu ký trả',['Ngày',...codes.map(displayCode)],[...byDay.keys()].sort().map(d=>[d,...codes.map(c=>byDay.get(d).get(c)||'–')]),'matrix13');
  }
  if(pics)for(const [i,x] of rows.entries()){
   note.textContent='Đang tải ảnh '+(i+1)+' / '+rows.length;
   const fig=make('figure');fig.append(make('h3',displayCode(x.device)+' · '+x.actor_name+' · '+stamp(x.signed_at)+' · '+x.label));
   for(const [id,swap,label] of [[x.request_id,x.swap_in,'Nhận'],[x.return_id,false,'Trả']]){
    if(!id)continue;
    if(!canManage||user!==uid)throw Error('Phiên đã thay đổi');
    const {data,error}=await client.from('manager_radio_events').select('photo,new_photo').eq('request_id',id).single();
    if(error)throw error;
    const src=swap?data.new_photo:data.photo;
    fig.append(make('b',label+' '));
    if(!src?.startsWith('data:image/')){fig.append(make('span','Thiếu ảnh'));continue}
    const image=new Image();image.src=src;await image.decode();fig.append(image);
   }
   book.append(fig);
  }
  await identity();
  if(!canManage||user!==uid||view!=='pdf')return;
  host.append(book);note.textContent='Chọn Lưu dưới dạng PDF trong cửa sổ in.';
  document.body.classList.add('print13');window.print();
 }catch(err){note.textContent='Không thể xuất báo cáo. '+err.message}
 finally{document.body.classList.remove('print13');photoExportBusy=false;for(const el of $('options13').elements)el.disabled=false}
};
void load();
})();