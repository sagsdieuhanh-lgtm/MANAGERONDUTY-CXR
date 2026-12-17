'use strict';
(function(root){
 const UNITS=['DH','PVHK','KTS','KHO'],DEFAULT={group:'Phối hợp phục vụ',delay:5,enabled:false};
 const tomorrow=(now=new Date())=>new Date(now.getTime()+7*3600000+86400000).toISOString().slice(0,10);
 const caption=d=>'TBĐH gửi lịch xe chạy ngày mai ('+d.split('-').reverse().join('/')+')';
 const norm=s=>String(s??'').normalize('NFC').replace(/\s+/g,' ').trim();
 function config(v){const group=norm(v?.group),delay=Number(v?.delay);return group&&group.length<=120&&Number.isInteger(delay)&&delay>=1&&delay<=120?{group,delay,enabled:v.enabled===true}:null}
 function confirmations(rows,day){const result=[];for(const u of UNITS){const r=(rows||[]).filter(x=>x.unit===u&&x.service_date===day&&x.status==='CONFIRMED'&&Number.isFinite(Date.parse(x.confirmed_at)));if(r.length!==1)return null;result.push([u,r[0].confirmed_at,r[0].revision??null,r[0].updated_at??null])}return result}
 function fingerprint(data,confirmed){return JSON.stringify([confirmed,data.rows.map(r=>[r.direction,r.departure_min,Number(r.line_no||0),String(r.reason||''),r.units.map(u=>u?[u.unit,u.quantity??null,u.confirmed_at??null,!!u.rule_default]:null)])])}
 function observe(previous,sig,now,delay){if(!previous||previous.sig!==sig)return {sig,since:now,ready:false,remaining:delay*60000};const remaining=Math.max(0,delay*60000-(now-previous.since));return {sig,since:previous.since,ready:remaining===0,remaining}}
 if(typeof module==='object'&&module.exports){module.exports={tomorrow,caption,config,confirmations,fingerprint,observe};return}
 const $=id=>document.getElementById(id),KEY='sags-shuttle-auto-zalo-admin-v584';
 let busy=false,watch=null,owner='',lastStatus='',lastConfig='',timer=null;
 const ctx=()=>typeof me!=='undefined'&&me?.id&&typeof sb!=='undefined'&&sb&&typeof unit!=='undefined'&&['ADMIN','DH'].includes(unit)&&(unit==='ADMIN'||typeof managerReportPermissions!=='undefined'&&managerReportPermissions?.includes('shuttle'))?{id:me.id,admin:unit==='ADMIN'}:null;
 const read=()=>{try{return config(JSON.parse(localStorage.getItem(KEY)||'null'))||{...DEFAULT}}catch{return {...DEFAULT}}};
 const status=s=>{lastStatus=s;const n=$('shuttleZaloStatus');if(n)n.textContent=s};
 function bridge(op,payload,timeout=5000){return new Promise((resolve,reject)=>{const id=crypto.randomUUID(),origin=location.origin;let timer;function end(){clearTimeout(timer);root.removeEventListener('message',receive)}function receive(e){if(e.source===root&&e.origin===origin&&e.data?.channel==='SAGS-ZALO-WEB-RESPONSE'&&e.data.id===id){end();const r=e.data.response;r?.ok?resolve(r):reject(Error(r?.error||'Tiện ích chưa sẵn sàng'))}}root.addEventListener('message',receive);timer=setTimeout(()=>{end();reject(Error('Không nhận được phản hồi tiện ích Zalo Web'))},timeout);root.postMessage({channel:'SAGS-ZALO-WEB-REQUEST',id,op,payload},origin)})}
 function bind(){const c=ctx(),box=$('shuttleZaloSetup');if(!box)return;box.hidden=!c?.admin;if(!c?.admin)return;const save=$('shuttleZaloSave');if(save?.dataset.owner!==c.id){const v=read();$('shuttleZaloGroup').value=v.group;$('shuttleZaloDelay').value=v.delay;$('shuttleZaloEnable').checked=v.enabled;save.dataset.owner=c.id;save.onclick=()=>{if(!ctx()?.admin)return;const next=config({group:$('shuttleZaloGroup').value,delay:$('shuttleZaloDelay').value,enabled:$('shuttleZaloEnable').checked});if(!next)return status('Tên nhóm và thời gian 1–120 phút phải hợp lệ.');if(next.enabled&&!confirm('Bật AUTO ZALO gửi PNG thật đến nhóm '+next.group+' sau '+next.delay+' phút ổn định? Chỉ bật trên một PC đã nghiệm thu.'))return;localStorage.setItem(KEY,JSON.stringify(next));watch=null;status('Đã lưu cấu hình trên máy gửi.');void tick()};$('shuttleZaloCheck').onclick=async()=>{if(!ctx()?.admin)return;try{const v=read();const p=await bridge('preflight',{date:tomorrow(),group:v.group},15000);status(p.ready?'Đã xác minh đúng nhóm · chưa gửi.':p.note||'Chưa sẵn sàng')}catch(e){status(e.message)}}}if(lastStatus)$('shuttleZaloStatus').textContent=lastStatus}
 async function snapshot(date){const r=await sb.from('ops_unit_forecasts').select('service_date,unit,status,confirmed_at,revision,updated_at').eq('service_date',date);if(r.error)throw Error(r.error.message);const done=confirmations(r.data,date);if(!done)return {done:null,count:UNITS.filter(u=>(r.data||[]).some(x=>x.unit===u&&x.status==='CONFIRMED'&&Number.isFinite(Date.parse(x.confirmed_at)))).length};const data=await root.SagsShuttleExport.fetchData(date);return {done,data,sig:fingerprint(data,done),count:4}}
 async function tick(){if(busy)return;busy=true;try{bind();const c=ctx(),v=read(),date=tomorrow();if(!c||!v.enabled){watch=null;return}const scope=JSON.stringify([c.id,v,date]);if(scope!==lastConfig){lastConfig=scope;watch=null}if(!root.SagsShuttleExport)return;
 const p=await bridge('status',{date,group:v.group});if(!p.paired||norm(p.group)!==v.group){watch=null;return status('Chưa ghim đúng nhóm '+v.group+' trong tiện ích.')}
 if(p.delivery){watch=null;return status(p.delivery.state==='SENT'?'ĐÃ GỬI ZALO · '+v.group+' · '+date:'Cần kiểm tra trực tiếp · '+p.delivery.state+' · không tự gửi lại.')}
 const s=await snapshot(date);if(!s.done){watch=null;return status('Chờ xác nhận '+s.count+'/4 đơn vị (ĐH, PVHK, PVSĐ, Kho). Không tính IT/QA.')}
 watch=observe(watch,s.sig,Date.now(),v.delay);if(!watch.ready)return status('Đủ 4/4 · còn '+Math.ceil(watch.remaining/1000)+' giây ổn định.');
 const pre=await bridge('preflight',{date,group:v.group},15000);if(!pre.ready)throw Error(pre.note||'Chưa xác minh nhóm');
 const blob=await root.SagsShuttleExport.buildAutoPng(s.data);if(!blob||blob.type!=='image/png'||blob.size>10*1024*1024)throw Error('PNG không hợp lệ hoặc vượt 10 MB.');
 const bytes=new Uint8Array(await blob.arrayBuffer());let raw='';for(let i=0;i<bytes.length;i+=16384)raw+=String.fromCharCode(...bytes.subarray(i,i+16384));
 const fresh=await snapshot(date);if(!fresh.done||fresh.sig!==s.sig||tomorrow()!==date||ctx()?.id!==c.id||JSON.stringify(read())!==JSON.stringify(v)){watch=null;return status('Dữ liệu/cấu hình vừa thay đổi · tính lại thời gian.')}
 const result=await bridge('send',{date,group:v.group,caption:caption(date),filename:'SAGS_CXR_XE_GIAO_CA_'+date.replaceAll('-','')+'.png',base64:btoa(raw)},90000);status(result.state==='SENT'?'ĐÃ GỬI ZALO · '+v.group:'CHƯA XÁC MINH GỬI · không tự gửi lại');
 }catch(e){watch=null;status('AUTO ZALO: '+e.message)}finally{busy=false}}
 function start(){if(timer)return;bind();timer=setInterval(()=>{bind();void tick()},15000);void tick()}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
 root.addEventListener('online',()=>void tick());root.SagsShuttleZaloWeb={check:tick};
})(typeof window!=='undefined'?window:globalThis);
