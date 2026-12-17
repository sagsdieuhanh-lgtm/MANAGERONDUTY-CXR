'use strict';
const GROUP='Phối hợp phục vụ',PAIR='sags-zalo-pair-v1',PREFIX='sags-zalo-delivery-v1:',max=10*1024*1024;
const tomorrow=()=>new Date(Date.now()+7*3600000+86400000).toISOString().slice(0,10);
const dateLabel=d=>d.split('-').reverse().join('/');
let serial=Promise.resolve();const exclusive=fn=>{const p=serial.then(fn,fn);serial=p.catch(()=>{});return p};
const get=async k=>(await chrome.storage.local.get(k))[k];
async function zaloTab(){const tabs=await chrome.tabs.query({url:'https://chat.zalo.me/*'});if(tabs.length!==1)throw Error('Cần đúng một tab Zalo Web đã đăng nhập.');return tabs[0]}
async function askZalo(m){const t=await zaloTab();return chrome.tabs.sendMessage(t.id,m)}
function payloadOK(p){if(!p||p.date!==tomorrow()||p.caption!=='TBĐH gửi lịch xe chạy ngày mai ('+dateLabel(p.date)+')'||p.filename!=='SAGS_CXR_XE_GIAO_CA_'+p.date.replaceAll('-','')+'.gif'||typeof p.base64!=='string'||p.base64.length>Math.ceil(max/3)*4+4)return false;try{const x=atob(p.base64);return x.length>32&&x.length<=max&&/^GIF8[79]a/.test(x)&&x.charCodeAt(x.length-1)===59}catch{return false}}
async function handle(m,sender){
 const popup=sender.url===chrome.runtime.getURL('popup.html'),manager=sender.url?.startsWith('https://sagsdieuhanh-lgtm.github.io/MANAGERONDUTY-CXR/');
 if(!popup&&!manager)throw Error('Nguồn yêu cầu không được phép');
 if(m.op==='diagnose'&&popup)return askZalo({op:'diagnose'});
 if(m.op==='pair'&&popup){const r=await askZalo({op:'pair',group:GROUP});if(!r?.ok)throw Error(r?.error||'Chưa xác minh đúng nhóm.');await chrome.storage.local.set({[PAIR]:r.pair});return {ok:true}}
 if(m.op==='unpair'&&popup){await chrome.storage.local.remove(PAIR);return {ok:true}}
 if(!['status','preflight','send'].includes(m.op))throw Error('Thao tác không hợp lệ');
 const p=m.payload||{},date=tomorrow(),pair=await get(PAIR),key=PREFIX+date;
 if(p.date!==date&&manager)throw Error('Chỉ xử lý lịch xe ngày mai.');
 if(m.op==='status')return {ok:true,paired:!!pair,delivery:await get(key)||null};
 if(!pair||pair.group!==GROUP)throw Error('Chưa ghim nhóm đích.');
 if(m.op==='preflight'){const old=await get(key);if(old)return {ok:true,ready:false,note:'Đã có lần gửi hôm nay: '+old.state};const r=await askZalo({op:'preflight',pair,caption:'TBĐH gửi lịch xe chạy ngày mai ('+dateLabel(date)+')'});if(!r?.ok)throw Error(r?.error||'Chưa xác minh nhóm.');return {ok:true,ready:true}}
 if(!manager||!payloadOK(p))throw Error('Ảnh, ngày hoặc caption không hợp lệ.');
 return exclusive(async()=>{const old=await get(key);if(old)return {ok:true,...old};
  const pre=await askZalo({op:'preflight',pair,caption:'TBĐH gửi lịch xe chạy ngày mai ('+dateLabel(date)+')'});if(!pre?.ok)throw Error(pre?.error||'Chưa xác minh đúng nhóm.');
  if(tomorrow()!==date)throw Error('Ngày đã thay đổi.');
  await chrome.storage.local.set({[key]:{state:'SENDING',at:new Date().toISOString(),note:'Đã khóa lượt gửi; không tự gửi lại nếu mất kết nối.'}});
  let outcome;try{const r=await askZalo({op:'send',pair,payload:p});outcome={state:r?.verified===true?'SENT':'DELIVERY_UNKNOWN',note:r?.note||r?.error||'Kiểm tra tin đã gửi trong nhóm.',at:new Date().toISOString()}}catch(e){outcome={state:'DELIVERY_UNKNOWN',note:e.message,at:new Date().toISOString()}}
  await chrome.storage.local.set({[key]:outcome});return {ok:true,...outcome}
 })
}
chrome.runtime.onMessage.addListener((m,s,reply)=>{handle(m,s).then(reply,e=>reply({ok:false,error:e.message||String(e)}));return true});
