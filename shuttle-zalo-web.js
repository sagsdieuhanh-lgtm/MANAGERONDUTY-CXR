'use strict';
(function(root){
 const UNITS=['DH','PVHK','KTS'],DEFAULT={group:'Phối hợp phục vụ',delay:5,enabled:false};
 const tomorrow=(now=new Date())=>new Date(now.getTime()+7*3600000+86400000).toISOString().slice(0,10);
 const caption=d=>'TBĐH gửi lịch xe chạy ngày mai ('+d.split('-').reverse().join('/')+')';
 const norm=s=>String(s??'').normalize('NFC').replace(/\s+/g,' ').trim();
 function config(v){const group=norm(v?.group),delay=Number(v?.delay);return group&&group.length<=120&&Number.isInteger(delay)&&delay>=1&&delay<=120?{group,delay,enabled:v.enabled===true}:null}
 function confirmations(rows,day){const result=[];for(const u of UNITS){const r=(rows||[]).filter(x=>x.unit===u&&x.service_date===day&&Number.isFinite(Date.parse(x.saved_at)));if(r.length!==1)return null;result.push([u,r[0].saved_at])}return result}
 function fingerprint(data,confirmed){return JSON.stringify([confirmed,data.rows.map(r=>[r.direction,r.departure_min,Number(r.line_no||0),String(r.reason||''),r.units.map(u=>u?[u.unit,u.quantity??null,u.confirmed_at??null,!!u.rule_default]:null)])])}
 function observe(previous,sig,now,delay){if(!previous||previous.sig!==sig)return {sig,since:now,ready:false,remaining:delay*60000};const remaining=Math.max(0,delay*60000-(now-previous.since));return {sig,since:previous.since,ready:remaining===0,remaining}}
 if(typeof module==='object'&&module.exports){module.exports={tomorrow,caption,config,confirmations,fingerprint,observe};return}

 const $=id=>document.getElementById(id),normGroup=norm;
 let owner='',busy=false,lastStatus='',timer=null;
 const ctx=()=>typeof me!=='undefined'&&me?.id&&typeof sb!=='undefined'&&sb&&typeof unit!=='undefined'&&unit==='ADMIN'?{id:me.id}:null;
 const status=s=>{lastStatus=s;const n=$('shuttleZaloStatus');if(n)n.textContent=s};
 function bridge(op,payload,timeout=5000){return new Promise((resolve,reject)=>{const id=crypto.randomUUID(),origin=location.origin;let timer;function end(){clearTimeout(timer);root.removeEventListener('message',receive)}function receive(e){if(e.source===root&&e.origin===origin&&e.data?.channel==='SAGS-ZALO-WEB-RESPONSE'&&e.data.id===id){end();const r=e.data.response;r?.ok?resolve(r):reject(Error(r?.error||'Tiện ích chưa sẵn sàng'))}}root.addEventListener('message',receive);timer=setTimeout(()=>{end();reject(Error('Không nhận được phản hồi tiện ích Zalo Web V1.3.5'))},timeout);root.postMessage({channel:'SAGS-ZALO-WEB-REQUEST',id,op,payload},origin)})}
 async function admin(action,more={}){const r=await sb.rpc('ops_zalo_admin_v585',{p_action:action,...more});if(r.error)throw Error(r.error.message);return r.data}
 const hex=bytes=>Array.from(bytes,x=>x.toString(16).padStart(2,'0')).join('');
 async function save(){const c=ctx();if(!c||busy)return;busy=true;try{
 const next=config({group:$('shuttleZaloGroup').value,delay:$('shuttleZaloDelay').value,enabled:$('shuttleZaloEnable').checked});if(!next)throw Error('Tên nhóm và thời gian 1–120 phút phải hợp lệ.');
 if(!next.enabled){const disabledHash=hex(crypto.getRandomValues(new Uint8Array(32)));await admin('save',{p_group:next.group,p_delay:next.delay,p_enabled:false,p_hash:disabledHash});status('Đã lưu cấu hình và tắt gửi tự động trên Supabase.');return}
 if(!confirm('Bật AUTO ZALO gửi PNG thật vào nhóm '+next.group+'? Chỉ bật sau khi kiểm tra nhóm trên máy gửi.'))return;
 const pre=await bridge('preflight',{group:next.group},15000);if(pre.version!=='1.3.5')throw Error('Cài AUTO ZALO V1.3.5 trước khi cấp thiết bị.');if(!pre.ready)throw Error(pre.note||'Chưa xác minh nhóm.');
 const token=hex(crypto.getRandomValues(new Uint8Array(32))),hash=hex(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token))));
 if(ctx()?.id!==c.id)throw Error('Tài khoản đã đổi.');
 // Provision with a credential not yet valid. Only then enable server; failed pairing cannot start a send.
 await bridge('provision',{token,group:next.group});
 if(ctx()?.id!==c.id)throw Error('Tài khoản đã đổi.');
 await admin('save',{p_group:next.group,p_delay:next.delay,p_enabled:true,p_hash:hash});
 status('Đã bật trên Supabase · có thể đóng tab MANAGER.');
 }catch(e){status('AUTO ZALO: '+e.message)}finally{busy=false}}
 async function bind(){const c=ctx(),box=$('shuttleZaloSetup');if(!box)return;box.hidden=!c||(box.dataset.adminSection==='system'&&box.closest('#tab-admin')?.dataset.adminTab!=='system');if(!c){owner='';return}const saveButton=$('shuttleZaloSave');if(!saveButton)return;
 if(owner!==c.id||saveButton.dataset.owner!==c.id){owner=c.id;saveButton.dataset.owner=c.id;saveButton.onclick=save;$('shuttleZaloCheck').onclick=async()=>{if(!ctx())return;try{const p=await bridge('preflight',{group:normGroup($('shuttleZaloGroup').value)},15000);status(p.ready?'Đúng nhóm · chưa gửi.':p.note||'Chưa sẵn sàng')}catch(e){status(e.message)}};
 try{const v=await admin('status');if(ctx()?.id!==c.id)return;$('shuttleZaloGroup').value=v.group;$('shuttleZaloDelay').value=v.delay;$('shuttleZaloEnable').checked=v.enabled;status('Cấu hình Supabase · '+(v.enabled?'Đang bật':'Đang tắt'))}catch(e){status(e.message)}}
 }
 async function tick(){await bind();if(!ctx()||busy)return;try{const r=await bridge('status',{});if(r.background)status(r.background)}catch(e){if(!lastStatus)status(e.message)}}
 function start(){if(timer)return;void tick();timer=setInterval(()=>void tick(),15000)}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
 root.SagsShuttleZaloWeb={check:tick,bind};
})(typeof window!=='undefined'?window:globalThis);
