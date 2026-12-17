'use strict';
(function(root){
 const GROUP='Phối hợp phục vụ',UNITS=['DH','PVHK','KTS','QA_IT'];
 function tomorrow(now=new Date()){return new Date(now.getTime()+7*3600000+86400000).toISOString().slice(0,10)}
 function caption(d){return 'TBĐH gửi lịch xe chạy ngày mai ('+d.split('-').reverse().join('/')+')'}
 function complete(data,day,defaults){if(!data||data.date!==day||!Array.isArray(data.rows)||!data.rows.length)return false;
  const keys=new Set();
  for(const r of data.rows){const k=r.direction+'|'+r.departure_min+'|'+Number(r.line_no||0);if(keys.has(k))return false;keys.add(k);
   if(!['NHA_CXR','CXR_NHA'].includes(r.direction)||!Number.isInteger(r.departure_min)||r.departure_min<0||r.departure_min>=2880||!Array.isArray(r.units)||r.units.length!==4||r.confirmed!==4)return false;
   if((r.is_custom||Number(r.line_no||0)>0)&&!String(r.reason||'').trim())return false;
   if(!r.units.every((u,i)=>u&&u.unit===UNITS[i]&&Number.isInteger(u.quantity)&&u.quantity>=0&&u.quantity<=500&&(i===3&&u.rule_default===true||!!u.confirmed_at&&Number.isFinite(Date.parse(u.confirmed_at)))))return false;
  }
  return defaults.every(d=>keys.has(d.direction+'|'+d.departure_min+'|0'));
 }
 const fingerprint=data=>JSON.stringify(data.rows.map(r=>[r.direction,r.departure_min,Number(r.line_no||0),String(r.reason||''),r.units.map(u=>[u.unit,u.quantity,!!u.rule_default])]));
 if(typeof module==='object'&&module.exports){module.exports={tomorrow,caption,complete,fingerprint};return}
 let busy=false,last='',enabled=false,owner='',lastStatus='',timer=null;
 const $=id=>document.getElementById(id);
 const context=()=>typeof me!=='undefined'&&me?.id&&typeof sb!=='undefined'&&sb&&typeof unit!=='undefined'&&['DH','ADMIN'].includes(unit)&&typeof managerReportPermissions!=='undefined'&&managerReportPermissions?.includes('shuttle')?{id:me.id}:null;
 const status=s=>{lastStatus=s;const n=$('shuttleZaloStatus');if(n&&n.textContent!==s)n.textContent=s};
 function bridge(op,payload,timeout=4000){return new Promise((resolve,reject)=>{const id=crypto.randomUUID(),origin=location.origin;let timer;function end(){clearTimeout(timer);root.removeEventListener('message',receive)}function receive(e){if(e.source===root&&e.origin===origin&&e.data?.channel==='SAGS-ZALO-WEB-RESPONSE'&&e.data.id===id){end();const r=e.data.response;r?.ok?resolve(r):reject(Error(r?.error||'Tiện ích chưa sẵn sàng'))}}root.addEventListener('message',receive);timer=setTimeout(()=>{end();reject(Error('Không nhận được phản hồi tiện ích Zalo Web'))},timeout);root.postMessage({channel:'SAGS-ZALO-WEB-REQUEST',id,op,payload},origin)})}
 function key(uid){return 'sags-shuttle-auto-zalo-v580:'+uid}
 async function check(){const c=context(),n=$('shuttleZaloEnable'),box=$('shuttleZaloSetup');if(box)box.hidden=!c;if(!c){enabled=false;owner='';return null}
  if(owner!==c.id){owner=c.id;enabled=localStorage.getItem(key(owner))==='1';last=''}
  if(n){n.checked=enabled;n.onchange=async()=>{if(!context()||context().id!==owner)return;enabled=n.checked;localStorage.setItem(key(owner),enabled?'1':'0');last='';if(enabled)void tick();else status('AUTO ZALO đã tắt.')}}
  try{const p=await bridge('status',{date:tomorrow()});if(context()?.id!==c.id)return null;if(n)n.disabled=!p.paired;return p}catch(e){if(n)n.disabled=true;if(enabled)status(e.message);return null}
 }
 async function tick(){if(busy)return;busy=true;try{const c=context();if(!c)return;const p=await check();if(!p?.paired){status('Chưa ghim nhóm Phối hợp phục vụ trong tiện ích Zalo Web.');return}if(!enabled){status('Đã ghim nhóm · AUTO ZALO chưa bật.');return}
   const date=tomorrow(),api=root.SagsShuttleExport,defs=root.SagsShuttleModel?.defaults||[];
   if(!api||!defs.length)return;
   if(p.delivery){status(p.delivery.state==='SENT'?'ĐÃ GỬI ZALO · '+date.split('-').reverse().join('/')+' · '+GROUP:'Cần kiểm tra nhóm Zalo · '+p.delivery.state+' · '+(p.delivery.note||'Không tự gửi lại.'));return}
   const data=await api.fetchData(date);if(!complete(data,date,defs)){status('Chờ đủ số liệu đã lưu của ngày '+date.split('-').reverse().join('/')+' (gồm mọi mốc xe bổ sung).');return}
   const sig=fingerprint(data);if(last===sig)return;
   const pre=await bridge('preflight',{date},12000);if(!pre.ready)throw Error(pre.note||'Chưa xác minh được nhóm Zalo.');
   status('Đã đủ dữ liệu · đang tạo ảnh GIF xe giao ca…');const blob=await api.buildAutoGif(data);if(!blob||blob.size>10*1024*1024)throw Error('Ảnh quá 10 MB hoặc không tạo được.');
   if(!enabled||context()?.id!==c.id||tomorrow()!==date)return;
   const fresh=await api.fetchData(date);if(!complete(fresh,date,defs)||fingerprint(fresh)!==sig){status('Dữ liệu vừa thay đổi · chờ kiểm tra lại.');return}
   const bytes=new Uint8Array(await blob.arrayBuffer());let raw='';for(let i=0;i<bytes.length;i+=16384)raw+=String.fromCharCode(...bytes.subarray(i,i+16384));
   if(!enabled||context()?.id!==c.id||tomorrow()!==date)return;
   last=sig;const result=await bridge('send',{date,caption:caption(date),filename:'SAGS_CXR_XE_GIAO_CA_'+date.replaceAll('-','')+'.gif',base64:btoa(raw)},90000);
   status(result.state==='SENT'?'ĐÃ GỬI ZALO · '+date.split('-').reverse().join('/')+' · '+GROUP:'CHƯA XÁC MINH ĐÃ GỬI · '+(result.note||'Kiểm tra trực tiếp nhóm.'));
  }catch(e){status('AUTO ZALO: '+e.message)}finally{busy=false}}
 function bind(){const b=$('shuttleZaloCheck');if(b&&!b.dataset.bound){b.dataset.bound='1';b.onclick=()=>{last='';void tick()}}}
 function start(){if(timer)return;bind();timer=setInterval(()=>{bind();void tick()},60000);void tick()}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
 root.addEventListener('online',()=>void tick());
 root.SagsShuttleZaloWeb={check:tick};
})(typeof window!=='undefined'?window:globalThis);
