'use strict';
const PAIR='sags-zalo-pair-v2',PREFIX='sags-zalo-delivery-v2:',max=10*1024*1024;
const norm=s=>String(s??'').normalize('NFC').replace(/\s+/g,' ').trim();
const validGroup=s=>!!norm(s)&&norm(s).length<=120;
const tomorrow=()=>new Date(Date.now()+7*3600000+86400000).toISOString().slice(0,10);
const dateLabel=d=>d.split('-').reverse().join('/');
const caption=d=>'TBĐH gửi lịch xe chạy ngày mai ('+dateLabel(d)+')';
let serial=Promise.resolve();const exclusive=fn=>{const p=serial.then(fn,fn);serial=p.catch(()=>{});return p};
const get=async k=>(await chrome.storage.local.get(k))[k];
async function zaloTab(){const tabs=await chrome.tabs.query({url:'https://chat.zalo.me/*'});if(tabs.length!==1)throw Error('Cần đúng một tab Zalo Web đã đăng nhập.');return tabs[0]}
async function askZalo(m){const t=await zaloTab();return chrome.tabs.sendMessage(t.id,m)}
function payloadOK(p){if(!p||p.date!==tomorrow()||!validGroup(p.group)||p.caption!==caption(p.date)||p.filename!=='SAGS_CXR_XE_GIAO_CA_'+p.date.replaceAll('-','')+'.png'||typeof p.base64!=='string'||p.base64.length>Math.ceil(max/3)*4+4)return false;try{const x=atob(p.base64);return x.length>32&&x.length<=max&&[137,80,78,71,13,10,26,10].every((v,i)=>x.charCodeAt(i)===v)&&x.slice(-8,-4)==='IEND'}catch{return false}}

const DEVICE='sags-zalo-device-v585',STATUS='sags-zalo-status-v585',ALARM='sags-zalo-background';
const ENDPOINT="https://ivixjhwghprfxdtaupxc.supabase.co",PUBKEY="sb_publishable_St8XpAnKgrRm9ItpWmwQXQ_micQk6zm";
const report=async s=>{await chrome.storage.local.set({[STATUS]:s})};
async function rpc(token,action,more={}){const r=await fetch(ENDPOINT+'/rest/v1/rpc/ops_zalo_device_v585',{method:'POST',headers:{apikey:PUBKEY,...(PUBKEY.startsWith('eyJ')?{Authorization:'Bearer '+PUBKEY}:{}),'Content-Type':'application/json'},body:JSON.stringify({p_token:token,p_action:action,...more}),cache:'no-store',signal:AbortSignal.timeout(15000)});if(!r.ok)throw Error('Supabase HTTP '+r.status+' · kiểm tra cấu hình thiết bị');return r.json()}
async function render(data){const url=chrome.runtime.getURL('render.html');const contexts=await chrome.runtime.getContexts({contextTypes:['OFFSCREEN_DOCUMENT'],documentUrls:[url]});if(!contexts.length)await chrome.offscreen.createDocument({url:'render.html',reasons:['DOM_PARSER'],justification:'Render the existing shuttle PNG report using a canvas without an open Manager tab'});const result=await chrome.runtime.sendMessage({target:'render-v585',data});if(!result?.ok)throw Error(result?.error||'Không tạo được ảnh PNG');return result.base64}
async function tick(){return exclusive(async()=>{const device=await get(DEVICE),pair=await get(PAIR);if(!device||!pair||device.group!==pair.group){await report('Chưa ghim nhóm hoặc chưa cấp thiết bị từ ADMIN.');return}
 try{const s=await rpc(device.token,'poll');if(s.group!==pair.group)throw Error('Nhóm Supabase khác nhóm đã ghim.');
 if(s.state==='DELIVERY_UNKNOWN'){
  const last=await get(PREFIX+s.date+':'+pair.attr+':'+pair.value);
  await report('Chưa xác minh gửi '+s.date+' · '+(last?.note||'Kiểm tra ảnh trong nhóm')+' · Không tự gửi lại');return;
 }
 if(s.state!=='READY'){await report(s.state==='WAITING'?'Chờ '+s.count+'/3 đơn vị xác nhận':s.state==='STABILIZING'?'Đủ 3/3 · còn '+s.remaining+' giây ổn định':s.state==='SENT'?'ĐÃ GỬI ZALO · '+s.date:s.state==='DISABLED'?'AUTO ZALO đã tắt trên Supabase':s.state+' · Không tự gửi lại');return}
 if(s.date!==tomorrow())throw Error('Ngày gửi không hợp lệ');
 const key=PREFIX+s.date+':'+pair.attr+':'+pair.value,local=await get(key);if(local){await report('Máy đã ghi nhận lượt gửi '+local.state+' · không gửi trùng');return}
 const pre=await askZalo({op:'preflight',pair,caption:caption(s.date)});if(!pre?.ok)throw Error(pre?.error||'Chưa xác minh nhóm');
 const base64=await render(s.data),p={date:s.date,group:s.group,caption:caption(s.date),filename:'SAGS_CXR_XE_GIAO_CA_'+s.date.replaceAll('-','')+'.png',base64};
 if(!payloadOK(p))throw Error('PNG không hợp lệ');
 const claim=await rpc(device.token,'claim',{p_hash:s.hash});if(claim.state!=='CLAIMED'){await report(claim.state+' · chưa gửi');return}
 await chrome.storage.local.set({[key]:{state:'SENDING',at:new Date().toISOString()}});
 let outcome;try{const r=await askZalo({op:'send',pair,payload:p});outcome={state:r?.verified===true?'SENT':'DELIVERY_UNKNOWN',note:r?.note||r?.error||'Kiểm tra tin trong nhóm',at:new Date().toISOString()}}catch(e){outcome={state:'DELIVERY_UNKNOWN',note:e.message,at:new Date().toISOString()}}
 await chrome.storage.local.set({[key]:outcome});
 await rpc(device.token,'finish',{p_claim:claim.claim,p_state:outcome.state});
 await report(outcome.state+' · '+s.date+' · '+s.group);
 }catch(e){await report('AUTO ZALO: '+e.message)}
})}
async function ensureAlarm(){if(!await chrome.alarms.get(ALARM))await chrome.alarms.create(ALARM,{periodInMinutes:0.5})}
chrome.runtime.onInstalled.addListener(()=>{void ensureAlarm()});chrome.runtime.onStartup.addListener(()=>{void ensureAlarm()});chrome.alarms.onAlarm.addListener(a=>{if(a.name===ALARM)void tick()});void ensureAlarm();
void chrome.storage.local.setAccessLevel({accessLevel:'TRUSTED_CONTEXTS'});
async function handle(m,sender){
 const popup=sender.url===chrome.runtime.getURL('popup.html'),manager=sender.url?.startsWith('https://sagsdieuhanh-lgtm.github.io/MANAGERONDUTY-CXR/');
 if(!popup&&!manager)throw Error('Nguồn yêu cầu không được phép');
 if(m.op==='testImage')return exclusive(async()=>{
  const pair=await get(PAIR);
  if(!pair||pair.group!==norm(m.group))throw Error('Ghim đúng nhóm đang chọn trước khi gửi thử.');
  if(Date.now()-Number(await get('lastSample')||0)<60000)throw Error('Mỗi phút chỉ gửi thử một lần.');
  const pre=await askZalo({op:'preflight',pair});
  if(!pre?.ok)throw Error(pre?.error||'Chưa xác minh nhóm.');
  const canvas=new OffscreenCanvas(1300,1108),ctx=canvas.getContext('2d');
  ctx.fillStyle='#102848';ctx.fillRect(0,0,1300,1108);ctx.textAlign='center';
  ctx.fillStyle='#65e1ca';ctx.font='bold 50px sans-serif';ctx.fillText('SAGS CXR · GỬI THỬ',650,165);
  ctx.fillStyle='#fff';ctx.font='30px sans-serif';ctx.fillText('Ảnh kiểm tra kết nối AUTO ZALO',650,240);
  for(let i=0;i<8;i++){
   ctx.fillStyle=i%2?'#f0f6fb':'#fff';ctx.fillRect(40,310+i*92,1220,90);
   ctx.fillStyle='#183952';ctx.fillText('THỬ NGHIỆM 0'+(i+1)+'  ·  KHÔNG PHẢI LỊCH XE',650,366+i*92);
  }
  const png=await canvas.convertToBlob({type:'image/png'});
  let raw='';for(const b of new Uint8Array(await png.arrayBuffer()))raw+=String.fromCharCode(b);
  const payload={base64:btoa(raw),filename:'SAGS-TEST.png',caption:'[GỬI THỬ] AUTO ZALO · '+new Date().toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'})};
  await chrome.storage.local.set({lastSample:Date.now()});
  const outcome=await askZalo({op:'send',pair,payload}).catch(e=>({ok:false,error:e.message}));
  await chrome.storage.local.set({sampleOutcome:{group:pair.group,at:Date.now(),message:outcome?.verified?'Đã thấy ảnh thử trong nhóm':outcome?.error||'Chưa xác minh ảnh thử'}});
  return outcome;
 });
 if(m.op==='diagnose'&&popup)return exclusive(()=>askZalo({op:'diagnose',group:m.group}));
 if(m.op==='pair'&&popup)return exclusive(async()=>{if(!validGroup(m.group))throw Error('Nhập tên nhóm chính xác');const group=norm(m.group),r=await askZalo({op:'pair',group});if(!r?.ok||r.pair?.group!==group)throw Error(r?.error||'Chưa xác minh đúng nhóm.');await chrome.storage.local.set({[PAIR]:r.pair});return {ok:true,group}});
 if(m.op==='unpair'&&popup)return exclusive(async()=>{await chrome.storage.local.remove([PAIR,DEVICE]);return {ok:true}});
 const pair=await get(PAIR),p=m.payload||{};
 if(m.op==='status'){
 const device=await get(DEVICE),ready=!!(pair&&device?.token&&device.group===pair.group);
 return {ok:true,sample:popup?await get('sampleOutcome'):undefined,paired:!!pair,group:pair?.group||'',background:ready?(await get(STATUS)||'Đã cấp thiết bị · chờ kiểm tra kết nối'):'Chưa cấp thiết bị cho nhóm này · vào MANAGER trên trình duyệt này và lưu cấu hình'};}
 if(m.op==='preflight'&&manager)return exclusive(async()=>{if(!pair||pair.group!==norm(p.group))throw Error('Chưa ghim đúng nhóm đã cấu hình.');const r=await askZalo({op:'preflight',pair});if(!r?.ok)throw Error(r?.error||'Chưa xác minh nhóm.');return {ok:true,ready:true}});
 if(m.op==='provision'&&manager)return exclusive(async()=>{if(!pair||pair.group!==norm(p.group)||typeof p.token!=='string'||!/^[0-9a-f]{64}$/.test(p.token))throw Error('Thiết bị hoặc nhóm không hợp lệ');await chrome.storage.local.set({[DEVICE]:{token:p.token,group:pair.group}});await report('Đã cấp thiết bị · chờ kiểm tra kết nối');await ensureAlarm();return {ok:true}});
 throw Error('Không cho gửi trực tiếp từ MANAGER; dùng AUTO ZALO chạy nền.');
}
chrome.runtime.onMessage.addListener((m,s,reply)=>{if(m.target==='render-v585')return false;handle(m,s).then(reply,e=>reply({ok:false,error:e.message||String(e)}));return true});
