// PlaneTrack's free widgets retain their own attribution, controls and data.
const map='https://planetrack.ai/embed/map?embed=1&lat=11.9982&lon=109.219&zoom=8';
import marks from './cxr-airlines.js?v=5.98';
const zone='Asia/Ho_Chi_Minh';
const calendar=new Intl.DateTimeFormat('sv-SE',{timeZone:zone});
const dayNow=()=>calendar.format(new Date());
const clocks=[zone,'UTC'].map(timeZone=>new Intl.DateTimeFormat('en-GB',{timeZone,timeStyle:'medium'}));
const clean=x=>String(x??'').trim().toUpperCase().replace(/\s+/g,'');
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const id=x=>clean(x).replace(/^##/,'');
const minute=x=>Number.isInteger(x)&&x>=0&&x<2880?x:null;
const time=t=>t==null?'—':String(Math.floor(t/60)%24).padStart(2,'0')+':'+String(t%60).padStart(2,'0')+(t>=1440?'+':'');
const carrier=no=>/^JDL\d/.test(no)?'JG':/^HAV\d/.test(no)?'HAV':no.match(/^([A-Z0-9]{2})(?=\d)/)?.[1]||no.match(/^[A-Z]{3}/)?.[0]||'';
const urls=new Map();
function logo(code,small=false){
 const pair=marks[code],raw=pair?.[small&&pair.length>1?1:0];
 if(!raw)return '<b>'+esc(code||'—')+'</b>';
 if(!urls.has(raw))urls.set(raw,raw.startsWith('data:')?raw:'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(raw));
 return '<span class="brand '+(code==='JG'?'jdl':'')+'"><img alt="'+(code==='JG'?'JDL':esc(code))+'" src="'+esc(urls.get(raw))+'"></span>';
}
// Preserve single legs, charter designators and next-day minutes. Use current rows
// for membership, and look up the saved schedule by direction and exact number.
function legs(current,payload,arr){
 const key=arr?'arrival':'departure',plan=arr?'sta_min':'std_min',est=arr?'eta':'etd';
 const saved=payload.flights||[],detail=payload.source_detail?.[key+'s']||[];
 const byNo=new Map(saved.map(f=>[id(f[key]),f]));
 const info=new Map(detail.map(d=>[id(d.no||d.flight),d]));
 const rows=current.length?current:saved.length?saved:detail.map(d=>({[key]:d.no||d.flight}));
 return rows.filter(f=>id(f[key])).map(f=>{
  const no=id(f[key]),s=byNo.get(no)||{},d=info.get(no)||{};
  const route=clean(f[key+'_route']||d.route||s[key+'_route']).replace(/[–—]/g,'-');
  const t=minute(f[plan]??d.t??s[plan]),e=minute(f[est+'_min']??d[est]??s[est+'_min']);
  const status=d.status||f[key+'_status']||s[key+'_status']||'';
  const served=d.served===true||f[key+'_served']===true||s[key+'_served']===true||['SERVED','ĐÃ PHỤC VỤ'].includes(String(status).trim().toUpperCase());
  const charter=d.charter||clean(d.raw_no||s[key+'_raw_no']||f[key]).startsWith('##');
  return {no:(charter?'##':'')+no,code:carrier(no),route,t,e,served,status,region:window.SagsProductionV362.region(route)};
 }).sort((a,b)=>(a.t??Infinity)-(b.t??Infinity)||a.no.localeCompare(b.no));
}
function row(x){
 const delay=x.e!=null&&x.t!=null&&x.e>x.t;
 const label=x.served?'Đã phục vụ':x.status||(delay?'Trễ '+(x.e-x.t)+'′':'—');
 return `<tr><td>${logo(x.code,true)}</td><td><strong>${esc(x.no)}</strong></td><td>${esc(x.route.replace('-',' → ')||'—')}</td><td>${time(x.t)}</td><td>${time(x.e)}</td><td><span class="${x.served?'done':delay?'late':''}">${esc(label)}</span></td></tr>`;
}
const styles=`
:host{display:block;min-width:0;color:#f4f8ff;font:500 14px/1.35 system-ui,sans-serif;font-variant-numeric:tabular-nums;margin:0 0 20px;container-type:inline-size;color-scheme:dark}
*{box-sizing:border-box}section,aside,nav,article{border:1px solid #83bcff68;border-radius:16px;overflow:hidden;background:linear-gradient(130deg,#102e57ed,#0a1839f2 68%,#1d2150ee);box-shadow:inset 0 1px #d4eeff33,0 6px 18px #020c251f}
header,nav,.strip,.tools,.clocks,.meta{display:flex;align-items:center;gap:8px}
header{padding:6px 12px;min-height:44px;background:linear-gradient(105deg,#19488185,#23357842)}
h2{font-size:14px;letter-spacing:.35px;margin:0 auto 0 0}small,.meta{color:#cee2ff;font-size:12px}
button,input,a{font:inherit;color:inherit;border:1px solid #98cbff52;border-radius:9px;min-height:32px;background:#a5caff12;cursor:pointer;padding:5px 9px;text-decoration:none}
button:hover,a:hover,button[aria-pressed=true]{background:#285fa9;border-color:#8cdbff}
:focus-visible{outline:2px solid #74efff;outline-offset:-3px}
.top,.boards,.stats{display:grid;gap:12px;grid-template-columns:minmax(0,1fr) 310px}
section,aside{display:flex;flex-direction:column}
iframe{width:100%;border:0;flex:1;min-height:255px;background:#0d1b36}
section:fullscreen{border-radius:0;height:100vh}
.clocks{justify-content:space-around;padding:10px 0;text-align:center}
time{display:block;font-size:21px;letter-spacing:.6px;font-weight:650}
.tools{justify-content:center;padding:0 8px 8px}
.stats,.boards{grid-template-columns:repeat(2,minmax(0,1fr))}
.stats{gap:7px;padding:0 10px;flex:1}
.stats div{border:1px solid #a6d5ff47;border-radius:12px;padding:7px 12px;background:linear-gradient(120deg,#225fada8,#182859);color:#dceaff;font-size:13px}
.stats div:nth-child(2){background:linear-gradient(115deg,#075962,#122e4b)}
.stats div:nth-child(3){background:linear-gradient(115deg,#5d409e,#242454)}
.stats b{display:block;color:white;font-size:23px}
.meta{justify-content:center;padding:8px;text-align:center}
nav{margin:12px 0;padding:8px;gap:6px}
.strip{overflow:auto;scrollbar-width:thin;flex:1;gap:8px}
.strip{--count:8;scroll-snap-type:x mandatory;scrollbar-width:none}
@container(max-width:1040px){.strip{--count:7}}
@container(max-width:940px){.strip{--count:6}}
@container(max-width:830px){.strip{--count:5}}
@container(max-width:730px){.strip{--count:4}}
.strip button{flex:0 0 calc((100% + 8px)/var(--count) - 8px);scroll-snap-align:start;background:white;color:#13254b;height:44px;min-width:0;border:2px solid transparent;padding:4px 8px}
.strip button:hover,.strip button[aria-pressed=true]{border-color:#58f3ff;box-shadow:inset 0 0 0 2px #145cb9}
.brand{display:flex;justify-content:center;align-items:center;background:white;width:100%;height:32px;border-radius:6px;overflow:hidden}
.strip button[data-code=VN]{background:#006c92}
.strip button[data-code=VJ]{background:#d71628}
.strip button[data-code=SQ]{background:#073469}
.strip .brand{background:transparent}
.brand img{width:100%;height:100%;object-fit:contain}
.jdl img{object-fit:cover;object-position:left;width:74px}
.boards{margin-top:12px}
.scroll{max-height:344px;overflow:auto;scrollbar-color:#5086ba #101e40;scrollbar-width:thin}
table{border-collapse:collapse;width:100%;font-size:13px;white-space:nowrap;text-align:left}
td,th{padding:6px 5px}td:first-child,th:first-child{padding-left:12px}
th{position:sticky;top:0;background:#10254a;color:#cce2ff;font-size:12px;z-index:1}
td{border-bottom:1px solid #bedcff1f}tbody tr:nth-child(odd){background:#569cff0c}tbody tr:hover{background:#2065b653}
td .brand{width:36px;height:24px;padding:2px}td .jdl img{height:13px;width:30px}
td:last-child{white-space:normal;overflow-wrap:anywhere}
.done,.late{color:#80f5ce;background:#07655c66;border-radius:8px;padding:3px 5px}
.late{color:#ffdfab;background:#9c481952}
p{margin:0;padding:18px;text-align:center;color:#c6dbfe}
[hidden]{display:none}
@container(max-width:970px){.boards{grid-template-columns:1fr}.top{grid-template-columns:minmax(0,1fr) 275px}.tools{gap:4px}.tools>*{padding:4px}.top header small{display:none}}
@container(max-width:690px){.top{grid-template-columns:1fr}}
`;
function board(arr){
 return `<article><header><h2>${arr?'↘ &nbsp; CHUYẾN ĐẾN · ARRIVALS':'↗ &nbsp; CHUYẾN ĐI · DEPARTURES'}</h2><small></small></header>
 <div class="scroll" tabindex="0"><table><thead><tr><th>Hãng</th><th>Chuyến</th><th>Chặng bay</th><th>${arr?'STA':'STD'}</th><th>${arr?'ETA':'ETD'}</th><th>Trạng thái</th></tr></thead><tbody></tbody></table><p></p></div></article>`;
}
class CxrTraffic extends HTMLElement{
 constructor(){
  super();
  const ui=this.attachShadow({mode:'open'});
  ui.innerHTML=`<style>${styles}</style><div class="top">
   <section><header><h2>◎ &nbsp; CXR LIVE RADAR</h2><small>Toàn khu vực · Tham khảo</small>
   <a href="https://www.flightradar24.com/data/airports/cxr/arrivals" target="_blank" rel="noopener noreferrer">Đến CXR ↗</a>
   <button id="retry" title="Tải lại radar" aria-label="Tải lại radar">↻</button><button id="full" title="Toàn màn hình" aria-label="Toàn màn hình">⛶</button></header>
   <iframe title="Radar khu vực Cam Ranh · PlaneTrack.ai" referrerpolicy="strict-origin-when-cross-origin"></iframe></section>
   <aside><div class="clocks"><small>CXR · UTC+7<time></time></small><small>UTC<time></time></small></div>
   <div class="tools"><input type="date" aria-label="Ngày khai thác"><button id="today">Hôm nay</button><button id="sync" title="Cập nhật lịch bay" aria-label="Cập nhật lịch bay">↻</button></div>
   <div class="stats">${['Tổng chuyến','Quốc nội','Quốc tế','Đã phục vụ'].map(x=>'<div>'+x+'<b>—</b></div>').join('')}</div>
   <div class="meta" role="status"></div></aside></div>
   <nav aria-label="Lọc hãng bay" hidden><button id="all">Tất cả</button><button id="prev" aria-label="Hãng trước">‹</button><div class="strip"></div><button id="next" aria-label="Hãng sau">›</button></nav>
   <div class="boards">${board(true)+board(false)}</div>`;
  const find=this.find=s=>ui.querySelector(s);
  const section=find('section'),full=find('#full');
  full.hidden=!document.fullscreenEnabled;
  full.onclick=async()=>{
   try{await (ui.fullscreenElement?document.exitFullscreen():section.requestFullscreen())}
   catch{full.textContent='Thử lại'}
  };
  section.onfullscreenchange=()=>{full.title=ui.fullscreenElement?'Thu nhỏ':'Toàn màn hình';full.setAttribute('aria-label',full.title)};
  find('#retry').onclick=()=>find('iframe').src=map;
  const date=find('input');
  this.auto=true;
  date.value=dayNow();
  date.onchange=()=>{if(!date.value)date.value=dayNow();this.auto=date.value===dayNow();this.refresh()};
  find('#today').onclick=()=>{date.value=dayNow();date.onchange()};
  find('#sync').onclick=()=>this.refresh();
  for(const [k,dir] of [['prev',-1],['next',1]])find('#'+k).onclick=()=>find('.strip').scrollBy({left:dir*((find('.strip button')?.offsetWidth||110)+8)*2});
  find('nav').onclick=e=>{
   const b=e.target.closest('button');
   if(!b||(!b.dataset.code&&b.id!=='all'))return;
   this.filter=b.dataset.code===this.filter?'':b.dataset.code||'';
   this.paint();
  };
  this.seq=0;
 }
 paint(message=''){
  const {find,shadowRoot:ui}=this;
  const flights=this.groups.flat(),list=[...new Set(flights.map(x=>x.code).filter(Boolean))];
  if(!list.includes(this.filter))this.filter='';
  const strip=find('.strip');
  if(strip.dataset.codes!==list.join()){
   strip.dataset.codes=list.join();
   strip.innerHTML=list.map(c=>`<button data-code="${c}" title="${c==='JG'?'JG · JDL · JD Airlines':c}" aria-label="Lọc hãng ${c}">${logo(c)}</button>`).join('');
  }
  find('nav').hidden=!list.length;
  for(const b of ui.querySelectorAll('#all,[data-code]'))b.setAttribute('aria-pressed',String((b.dataset.code||'')===this.filter));
  const valid=flights.length&&flights.every(x=>x.region);
  const stats=[flights.length||null,...['QN','QT'].map(r=>valid?flights.filter(x=>x.region===r).length:null),flights.filter(x=>x.served).length||null];
  ui.querySelectorAll('.stats b').forEach((el,i)=>el.textContent=stats[i]??'—');
  ui.querySelectorAll('article').forEach((el,i)=>{
   const rows=this.groups[i].filter(x=>!this.filter||x.code===this.filter);
   el.querySelector('small').textContent=message?'':(this.filter?this.filter+' · ':'')+rows.length+' chuyến';
   el.querySelector('tbody').innerHTML=rows.map(row).join('');
   el.querySelector('p').hidden=!!rows.length;
   el.querySelector('p').textContent=message||'Không có chuyến';
   el.querySelector('.scroll').scrollTop=0;
  });
 }
 async refresh(){
  const {find}=this,client=this.scheduleClient?.(),day=find('input').value,ticket=++this.seq;
  const meta=find('.meta');
  if(day!==this.day||!client){
   this.day=day;this.groups=[[],[]];this.signature=null;
   this.paint(client?'Đang đọc lịch bay…':'Chưa có quyền xem lịch bay');
  }
  if(!client){meta.textContent='Chưa có quyền xem lịch bay';return}
  meta.textContent='Đang cập nhật…';
  try{
   const [active,snap]=await Promise.all([
    client.from('ops_flights').select('*').eq('service_date',day),
    client.from('ops_forecast_snapshots').select('revision,payload').eq('service_date',day).in('revision',[1,2])
   ]);
   if(!this.isConnected||ticket!==this.seq||this.scheduleClient()!==client)return;
   if(active.error||snap.error)throw Error();
   const payload=snap.data.find(x=>x.revision===2)?.payload||snap.data.find(x=>x.revision===1)?.payload||{};
   const groups=[true,false].map(a=>legs(active.data,payload,a)),signature=JSON.stringify(groups);
   const empty=!groups.some(a=>a.length);
   if(signature!==this.signature){
    this.groups=groups;this.paint(empty?'Chưa có lịch bay cho ngày này':'');this.signature=signature;
   }
   meta.textContent=empty?'Chưa có lịch bay':'Lịch bay MANAGER · '+clocks[0].format(new Date());
  }catch{
   if(ticket!==this.seq)return;
   meta.textContent='Chưa cập nhật được · Bấm ↻ để thử lại';
   this.signature=null;this.groups=[[],[]];this.paint('Không đọc được lịch bay');
  }
 }
 connectedCallback(){
  this.find('iframe').src=map;
  const times=this.shadowRoot.querySelectorAll('time');
  const tick=()=>{
   const now=new Date();times.forEach((el,i)=>el.textContent=clocks[i].format(now));
   if(this.auto&&this.day!==dayNow()){this.find('input').value=dayNow();this.refresh()}
  };
  this.refresh();tick();
  this.timer=setInterval(tick,1000);
  this.poll=setInterval(()=>{if(!document.hidden)this.refresh()},60000);
  this.resume=()=>{if(!document.hidden)this.refresh()};
  document.addEventListener('visibilitychange',this.resume);
 }
 disconnectedCallback(){
  ++this.seq;clearInterval(this.timer);clearInterval(this.poll);
  document.removeEventListener('visibilitychange',this.resume);
 }
}
customElements.define('cxr-traffic',CxrTraffic);
