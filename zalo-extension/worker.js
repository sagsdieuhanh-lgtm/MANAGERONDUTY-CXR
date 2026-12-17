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
async function handle(m,sender){
 const popup=sender.url===chrome.runtime.getURL('popup.html'),manager=sender.url?.startsWith('https://sagsdieuhanh-lgtm.github.io/MANAGERONDUTY-CXR/');
 if(!popup&&!manager)throw Error('Nguồn yêu cầu không được phép');
 if(m.op==='diagnose'&&popup)return exclusive(()=>askZalo({op:'diagnose',group:m.group}));
 if(m.op==='pair'&&popup)return exclusive(async()=>{if(!validGroup(m.group))throw Error('Nhập tên nhóm chính xác');const group=norm(m.group),r=await askZalo({op:'pair',group});if(!r?.ok||r.pair?.group!==group)throw Error(r?.error||'Chưa xác minh đúng nhóm.');await chrome.storage.local.set({[PAIR]:r.pair});return {ok:true,group}});
 if(m.op==='unpair'&&popup)return exclusive(async()=>{await chrome.storage.local.remove(PAIR);return {ok:true}});
 if(!['status','preflight','send'].includes(m.op))throw Error('Thao tác không hợp lệ');
 const p=m.payload||{},date=tomorrow(),pair=await get(PAIR),key=pair?PREFIX+date+':'+pair.attr+':'+pair.value:'';
 if(p.date!==date&&manager)throw Error('Chỉ xử lý lịch xe ngày mai.');
 if(m.op==='status')return {ok:true,paired:!!pair,group:pair?.group||'',delivery:key?await get(key)||null:null};
 if(!pair||!validGroup(p.group)||pair.group!==norm(p.group))throw Error('Chưa ghim đúng nhóm đã cấu hình.');
 if(m.op==='preflight')return exclusive(async()=>{const current=await get(PAIR);if(JSON.stringify(current)!==JSON.stringify(pair))throw Error('Nhóm đã đổi');const old=await get(key);if(old)return {ok:true,ready:false,note:'Đã có lần gửi hôm nay: '+old.state};const r=await askZalo({op:'preflight',pair,caption:caption(date)});if(!r?.ok)throw Error(r?.error||'Chưa xác minh nhóm.');return {ok:true,ready:true}});
 if(!manager||!payloadOK(p))throw Error('Ảnh PNG, ngày hoặc caption không hợp lệ.');
 return exclusive(async()=>{if(JSON.stringify(await get(PAIR))!==JSON.stringify(pair))throw Error('Nhóm đã đổi');const old=await get(key);if(old)return {ok:true,...old};
  const pre=await askZalo({op:'preflight',pair,caption:caption(date)});if(!pre?.ok)throw Error(pre?.error||'Chưa xác minh đúng nhóm.');
  if(tomorrow()!==date)throw Error('Ngày đã thay đổi.');
  await chrome.storage.local.set({[key]:{state:'SENDING',at:new Date().toISOString(),note:'Đã khóa lượt gửi; không tự gửi lại nếu mất kết nối.'}});
  let outcome;try{const r=await askZalo({op:'send',pair,payload:p});outcome={state:r?.verified===true?'SENT':'DELIVERY_UNKNOWN',note:r?.note||r?.error||'Kiểm tra tin đã gửi trong nhóm.',at:new Date().toISOString()}}catch(e){outcome={state:'DELIVERY_UNKNOWN',note:e.message,at:new Date().toISOString()}}
  await chrome.storage.local.set({[key]:outcome});return {ok:true,...outcome}
 })
}
chrome.runtime.onMessage.addListener((m,s,reply)=>{handle(m,s).then(reply,e=>reply({ok:false,error:e.message||String(e)}));return true});
