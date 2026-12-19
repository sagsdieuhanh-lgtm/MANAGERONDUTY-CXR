'use strict';
(function(root){
const iso=d=>d.toISOString().slice(0,10), add=(d,n)=>iso(new Date(Date.parse(d)+86400000*n)), md=d=>d.slice(8)+'/'+d.slice(5,7);
const today=()=>iso(new Date(Date.now()+7*3600000));
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
function normalize(v){
 const s=String(v??'').trim().toUpperCase().replace(/\s*\/\s*/g,'/').replace(/\s+/g,' ');
 if(['O','OM','ỐM'].includes(s))return 'ỐM';
 if(['LỄ','LE'].includes(s))return 'LE';
 if(s==='FDB')return 'FĐB';
 if(/^(S|C)\/COOR$/.test(s))return s;
 if(/^(ĐT|HO|HỌP|HỌC|GB|CT).*\/[SC]$/.test(s))return s.split(/[ /]/)[0]+'/'+s.slice(-1);
 if(/^[SC]\//.test(s)&&s!=='S/C')return s[0];
 if(/^(ĐT|HỌC|HO|CT|GB|HỌP|AUDIT|TC)[ /]/.test(s))return s.split(/[ /]/)[0];
 return s.slice(0,32);
}
function parse(a){
 const split=a.findIndex(r=>String(r[0]).trim().toUpperCase()==='HỌ VÀ TÊN');
 if(split<4||a[1]?.[1]!=='01/07'||a[0]?.[1]!=='THỨ 3')throw Error('Kiểm tra mẫu Lịch trực New bắt đầu 01/07/2025.');
 const names=new Set(),warnings=[];
 const groups=[0,split].map((h,g)=>{
  const dates=[],cols=[],rows=[];
  let expected='2025-07-01';
  a[h].forEach((x,i)=>{
   if(!i||!String(x||'').trim()||/TOTAL/i.test(x))return;
   const value=String(a[h+1][i]||'').trim();
   const day=new Date(expected).getUTCDay();
   if(![day?'THỨ '+(1+day):'CN',day?'THỨ '+(1+day):'CHỦ NHẬT'].includes(String(x).trim()))throw Error('Thứ không khớp ngày '+expected);
   if(value===md(expected)){dates.push(expected);cols.push(i)}
   else warnings.push((g?'NV ':'CB ')+value+' ('+expected+')');
   expected=add(expected,1);
  });
  for(let i=h+2;i<a.length;i++){
   const name=String(a[i][0]||'').trim().toUpperCase();
   if(/^TỔNG/.test(name))break;
   if(!name)continue;
   if(!/^[\p{L}0-9 _.-]{2,40}$/u.test(name)||names.has(name))throw Error('Kiểm tra mã '+name);
   names.add(name);
   rows.push([name,cols.map(j=>normalize(a[i][j]))]);
  }
  if(!rows.length||!dates.length)throw Error('Thiếu dữ liệu nhóm');
  return {dates,rows};
 });
 return {groups,warnings};
}
function stats(group,row,year,month,grant,now){
 const [name,values]=row, map=Object.fromEntries(group.dates.map((d,i)=>[d,values[i]]));
 const [quota,carry]=grant||[null,null],cut=year+'-06-30';
 let count=0,early=0,times=0,last='',work=0,nt=0,le=0,nb=0,sick=0,f=0,workedHoliday=0;
 const issues=[];
 for(const d of group.dates){
  if(!d.startsWith(year)||d>now)continue;
  const code=map[d],inPeriod=!month||d.startsWith(month);
  if(code==='F'){
   if(!last||add(last,1)!==d)times++;
   count++;if(d<=cut)early++;last=d;
  }else if(last&&code==='NT'&&add(last,1)===d)last=d;
  else last='';
  if(!inPeriod||!code)continue;
  const on=/^(S|C|SC|GÃY|CT|ĐT|HO|TC|HỌP|HỌC|VP|AUDIT|GB)(\/|$)/.test(code);
  if(on){work++;if(group.days?.includes(d))workedHoliday++}
  else if(code==='NT')nt++;
  else if(code==='LE')le++;
  else if(code==='NB')nb++;
  else if(code==='ỐM')sick++;
  else if(code==='F')f++;
  else if(!['FĐB','–'].includes(code))issues.push(md(d)+' '+code);
 }
 const expired=now>cut?Math.max(0,carry-early):0,base=quota==null?null:quota+(carry||0)-expired;
 const left=base==null?null:base-count,ratio=base>0?100*count/base:null;
 return {name,map,work,nt,le,nb,sick,f,count,times,expired,base,left,ratio,workedHoliday,issues,old:carry==null?null:Math.max(0,carry-early-expired)};
}
if(typeof module!=='undefined'){module.exports={parse,stats,normalize};return}

const rpc=async(db,op,payload={})=>{
 const {data,error}=await db.rpc('cxr_roster_api',{op,payload});
 if(error)throw Error(error.message||'Không có quyền truy cập');return data;
};
async function admin(node,db){
 node.innerHTML=`<details><summary style="cursor:pointer;font-weight:700;padding:10px">Phân quyền Cán bộ · Lịch làm việc</summary>
 <div style="display:flex;flex-wrap:wrap;align-items:center;gap:10px;padding:10px">
 <input type="search" aria-label="Tìm cán bộ" placeholder="Tìm họ tên, đơn vị…" style="flex:1 1 190px;min-width:0">
 <select aria-label="Lọc quyền cán bộ" style="width:auto"><option value="">Tất cả</option><option value="yes">Đã cấp</option><option value="no">Chưa cấp</option></select>
 <small role="status"></small></div>
 <div class="staffList" style="max-height:46vh;overflow:auto;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,310px),1fr));gap:8px"></div></details>`;
 const box=node.querySelector('.staffList'),search=node.querySelector('input'),scope=node.querySelector('select'),status=node.querySelector('small');
 let rows=[],busy=false;
 const fold=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/đ/g,'d');
 function draw(){
  const query=fold(search.value.trim());
  const visible=rows.filter(a=>(!scope.value||a.enabled===(scope.value==='yes'))&&fold([a.name,a.unit,a.uid].join(' ')).includes(query));
  status.textContent=visible.length+' / '+rows.length+' tài khoản';
  box.innerHTML=visible.map(a=>`<button type="button" aria-pressed="${!!a.enabled}" value="${esc(a.uid)}" style="display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:52px;height:auto;text-align:left;white-space:normal;background:var(--m-${a.enabled?'active':'soft'})!important;color:var(--m-ink)!important;border:1px solid ${a.enabled?'#22998e':'var(--m-line)'}!important"><span style="overflow-wrap:anywhere">${esc(a.name||a.uid)} · ${esc(a.unit)}</span><span style="flex:none">${a.enabled?'✓ Đã cấp':'+ Cấp quyền'}</span></button>`).join('')||'Không có tài khoản phù hợp.';
 }
 async function list(op,payload){
  if(busy)return;
  busy=true;search.disabled=scope.disabled=box.inert=true;status.textContent='Đang cập nhật…';
  try{rows=await rpc(db,op,payload)||[];draw()}
  catch(e){box.textContent='Đóng và mở lại để tải danh sách.';rows=[];status.textContent=e.message}
  finally{busy=false;search.disabled=scope.disabled=box.inert=false}
 }
 node.firstChild.ontoggle=e=>{if(e.target.open)list('accounts')};
 search.oninput=scope.onchange=draw;
 box.onclick=e=>{
  const a=rows.find(r=>r.uid===e.target.closest('button')?.value);
  if(!busy&&a&&confirm((a.enabled?'Thu hồi':'Cấp')+' quyền Cán bộ quản lý lịch làm việc của '+(a.name||a.uid)+' · '+a.unit+'?'))list('role',{uid:a.uid,enabled:!a.enabled});
 };
}
const style=`
:host{display:block;min-width:0;max-width:100%;font:14px system-ui;color:#eef7ff;font-variant-numeric:tabular-nums}
*{box-sizing:border-box}main{background:linear-gradient(126deg,#112e50,#092037 72%);padding:16px;border-radius:20px;box-shadow:0 8px 28px #112f501c}
header,nav,section,form div{display:flex;align-items:center;gap:8px;flex-wrap:wrap}header,section{justify-content:space-between}nav{margin:12px 0}
small{color:#bbd3ea;font-size:12px}h2{margin:2px 0;font-size:22px}button,input,select{color:inherit;background:#ffffff12;border:1px solid #ffffff40;border-radius:9px;font:inherit;padding:8px;min-width:0;cursor:pointer;color-scheme:dark}button:hover,button.active{background:#cbf2fa;color:#133955}input[type=search]{width:145px}input::placeholder{color:#bfd3e5}
article{margin:12px 0;border-radius:14px;overflow:hidden;background:white;color:#173450}
section{background:#dbf2ef;color:#175751;padding:10px 13px}article.cb section{background:#e1eafa;color:#194777}
.scroll{overflow:auto;max-height:66vh}table{border-spacing:0;width:100%;font-size:13px;text-align:center;white-space:nowrap}
td,th{padding:4px;min-width:39px;height:37px;border-bottom:1px solid #eaf0f6}
th,tfoot td{background:#f0f5fa;font-weight:650;color:#49617a;font-size:12px}thead th{position:sticky;top:0;z-index:2}
tr>:first-child{position:sticky;left:0;text-align:left;padding-left:10px;z-index:1;box-shadow:1px 0 #dee7ef;font-weight:650}thead th:first-child{z-index:3}
tbody td:first-child{background:white}tbody tr:hover td{background:#f7fbff}
i{display:block;border-radius:6px;padding:6px 3px;font:600 12px system-ui;background:#f0f3f8;max-width:86px;overflow:hidden;text-overflow:ellipsis}
.S{background:#e3edff;color:#194da4}.C{background:#d9eff6;color:#12617c}.F,.good{color:#147247}.F{background:#d7f4e7}.NT{background:#ffefbc;color:#815700}.LE{background:#efe3fa;color:#79429b}
.now{box-shadow:inset 0 0 0 1px #149bc7}.warn{color:#a45304}.bad{color:#bc253d}.ratio{border:0;color:inherit;padding:3px;font-weight:bold}progress{display:block;accent-color:currentColor;width:54px;height:6px;margin:auto}
summary{cursor:pointer}details{margin:10px 0;font-size:13px}form{padding:12px;background:#1a405e;border-radius:10px}form div{margin:5px 0}form span{width:105px}form input{width:76px}form input.days{width:100%}output{color:#ffe39f;white-space:pre-line}a{color:#ade6ff}
@media(max-width:600px){main{padding:9px}td,th{padding:2px;min-width:33px;font-size:11px}tr>:first-child{padding-left:5px}button,input{font-size:13px}section{padding:8px}nav{gap:5px}i{font-size:11px}h2{font-size:19px}}
`;
function daysFor(data,y){
 return data.holidays[y]||[y+'-01-01',y+'-04-30',y+'-05-01',y+'-09-02',...(y>=2026?[y+'-11-24']:[]),...({'2026':['2026-04-26'],'2027':['2027-04-16']}[y]||[])];
}
function mount(host,db){
 const el=host.attachShadow({mode:'open'}),now=today();
 let date=now,q='',sort=0,monthly=false,data,groups,year,days,editing=false,busy=false;
 el.innerHTML=`<style>${style}</style><main><header><div><small>SAGS CXR　/　ĐIỀU HÀNH</small><h2>Lịch làm việc</h2></div><small id="stamp"></small></header>
 <nav><button id="prev" aria-label="Tuần trước">❮</button><input type="date" id="date" aria-label="Ngày trong tuần"><button id="next" aria-label="Tuần sau">❯</button><button id="today">Tuần này</button><input type="search" id="search" placeholder="Tìm nhân viên"><button id="period"></button></nav>
 <div id="manage"></div><output id="msg" role="status">Đang tải lịch…</output><div id="tables"></div>
 <small>S · Sáng　 C · Chiều　 NT · Nghỉ tuần　 F · Phép　 LE · Lễ　 NB · Nghỉ bù　 ★ · Ngày lễ</small>
 <details><summary>Cách đọc bảng</summary>Chọn ngày để xem tuần từ thứ Hai. Bấm % phép để sắp xếp. Công và nghỉ tính theo lịch đến hôm nay trong kỳ chọn. Số dư, lượt và tỷ lệ luôn tính theo năm của ngày chọn. Dấu — là thiếu dữ liệu hoặc chưa cấp phép. Ngày nghỉ ngoài F không trừ phép. Lịch chưa chốt chỉ dùng để đối chiếu.</details></main>`;
 const $=id=>el.getElementById(id);
 function table(g){
  let rows=g.items.filter(p=>p.name.includes(q));
  if(sort)rows.sort((a,b)=>a.ratio==null?b.ratio==null?0:1:b.ratio==null?-1:sort*(a.ratio-b.ratio));
  const valid=g.items.filter(p=>p.base!=null),sum=k=>valid.reduce((n,p)=>n+p[k],0);
  const total=sum('base'),pct=total?(100*sum('count')/total).toFixed(1)+'%':'—';
  const start=add(date,-((new Date(date).getUTCDay()+6)%7)),week=Array.from({length:7},(_,i)=>add(start,i));
  const shift=(p,d,c)=>(p.map[d]||'').split('/').includes(c);
  const extra=data.manager?['Ốm','Làm lễ','Tồn cũ','Quá hạn']:[];
  return `<article class="${g.cb?'cb':''}"><section><b>${g.cb?'Cán bộ':'Nhân viên'} · ${g.items.length}</b><span>Phép ${year}　<b>${pct}</b> ${total?' · '+sum('count')+'/'+total+' ngày':''} ${valid.length!==g.items.length?' · '+valid.length+'/'+g.items.length+' đã nhập':''}</span></section>
  <div class="scroll"><table><thead><tr><th>Mã NV</th>${week.map((d,i)=>`<th class="${d===now?'now':''}">${i===6?'CN':'T'+(i+2)}${daysFor(data,d.slice(0,4)).includes(d)?' ★':''}<br>${md(d)}</th>`).join('')}
  ${['Công','NT','F','Lễ','Bù',...extra,'Còn','Lần F'].map(k=>'<th>'+k+'</th>').join('')}<th><button class="ratio">% phép ${sort===1?'↑':sort?'↓':'↕'}</button></th></tr></thead><tbody>
  ${rows.map(p=>`<tr><td>${esc(p.name)}</td>${week.map(d=>{
   const c=p.map[d]||'';
   return `<td class="${d===now?'now':''}"><i title="${esc(c)}" class="${['S','C','NT','F','LE'].includes(c)?c:''}">${esc(c)||'—'}</i></td>`;
  }).join('')}
  ${[p.work,p.nt,p.f,p.le,p.nb,...(data.manager?[p.sick,p.workedHoliday,p.old,p.expired]:[]),p.left].map(n=>`<td class="${n<0?'bad':''}">${n??'—'}</td>`).join('')}
  <td class="${p.times>=4?'bad':p.times===3?'warn':''}"><b>${p.times}/4</b></td>
  <td class="${p.ratio>=100?'bad':p.ratio>=75?'warn':p.ratio>=50?'S':'good'}">${p.ratio==null?'—':p.ratio.toFixed(1)+'%<progress max="100" value="'+p.ratio+'"></progress>'}</td></tr>`).join('')}</tbody>
  <tfoot><tr><td>Tổng S/C</td>${week.map(d=>'<td>'+['S','C'].map(c=>g.items.filter(p=>shift(p,d,c)).length).join('/')+'</td>').join('')}<td colspan="${8+extra.length}">Toàn nhóm</td></tr></tfoot></table></div></article>`;
 }


 function draw(){
  if(!data)return;
  year=date.slice(0,4);days=daysFor(data,year);
  $('date').value=date;
  $('period').textContent=(monthly?'Tháng '+date.slice(5,7)+'/':'Năm ')+year+' ⇄';
  $('stamp').textContent=data.synced?'Cập nhật '+new Date(data.synced).toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'}):'Chưa có lịch';
  groups=data.groups.map((g,i)=>g?.rows?{cb:i===0,items:g.rows.map(r=>stats({...g,days},r,year,monthly?date.slice(0,7):'',data.grants[year]?.[r[0]],now))}:null).filter(Boolean);
  $('tables').innerHTML=groups.map(table).join('')||'Chưa có lịch';
  el.querySelectorAll('.ratio').forEach(b=>b.onclick=()=>{const x=b.closest('.scroll').scrollLeft;sort=sort===-1?1:sort?0:-1;draw();el.querySelectorAll('.scroll').forEach(n=>n.scrollLeft=x)});
  if(!data.manager||editing)return;
  const people=groups.flatMap(g=>g.items);
  const alerts=people.map(p=>[p.name,[p.times>4?'Vượt 4 lần':p.times===4?'Đã đủ 4 lần':p.times===3?'Còn 1 lần':'',p.left<0?'Vượt phép':'',p.expired?p.expired+' ngày quá hạn':'',p.old>0&&now>=year+'-05-31'?'Còn '+p.old+' ngày hết hạn 30/06':''].filter(Boolean).join(' · ')]).filter(r=>r[1]);
  const issues=people.filter(p=>p.issues.length);
  $('manage').innerHTML=`<nav><button id="edit">Công & phép ${year}</button><button id="sync">Cập nhật từ Drive</button><button id="file">Nhập Excel</button><input hidden type="file" id="xlsx" accept=".xlsx"></nav>
  <details><summary>${alerts.length} cảnh báo · ${people.filter(p=>p.base==null).length} chưa nhập phép · ${issues.length} người có mã cần đối chiếu</summary>
  ${alerts.map(a=>esc(a.join(' · '))).join('<br>')}<hr>${issues.map(p=>esc(p.name+' · '+p.issues.join(', '))).join('<br>')}</details>
  <small>Hạn phép ${year} đến 30/06/${+year+1}. ${days.length<12?'Kiểm tra lịch lễ, Tết áp dụng tại đơn vị.':''}</small>`;
  $('edit').onclick=()=>settings(people);
  $('sync').onclick=()=>sync();
  $('file').onclick=()=>$('xlsx').click();
  $('xlsx').onchange=e=>{if(e.target.files[0])sync(e.target.files[0])};
 }
 function lock(value){editing=value;el.querySelectorAll('main>nav>*').forEach(x=>x.disabled=value)}
 function settings(people){
  lock(true);
  const grants=data.grants[year]||{};
  $('manage').innerHTML=`<form><b>Phép ${year} · Tồn đầu năm dùng đến hết 30/06</b>
  <div><span>Mã NV</span> Cấp năm　 Tồn cũ</div>
  ${people.map((p,i)=>`<div><span>${esc(p.name)}</span>${[0,1].map(j=>`<input type="number" min="0" max="366" step="0.5" id="v${i}-${j}" value="${esc(grants[p.name]?.[j])}" placeholder="—">`).join('')}</div>`).join('')}
  <label>Lễ, Tết tại đơn vị (ngày/tháng)<input class="days" id="days" value="${esc(days.map(md).join(', '))}"></label>
  <nav><button>Lưu</button><button type="button" id="cancel">Đóng</button></nav></form>`;
  $('cancel').onclick=()=>{if(!busy){lock(false);draw()}};
  el.querySelector('form').onsubmit=e=>{
   e.preventDefault();
   run(async()=>{
    const entries={...grants};
    people.forEach((p,i)=>{
     const [a,b]=[0,1].map(j=>$('v'+i+'-'+j).value);
     if(!a&&b)throw Error('Thiếu phép cấp '+p.name);
     if(a)entries[p.name]=[+a,+b];else delete entries[p.name];
    });
    const list=$('days').value.trim().split(/[,; ]+/).filter(Boolean).map(d=>{
     const isoDay=year+'-'+d.split('/').reverse().map(n=>n.padStart(2,'0')).join('-');
     if(!/^\d{4}-\d\d-\d\d$/.test(isoDay)||add(isoDay,0)!==isoDay)throw Error('Sai ngày '+d);
     return isoDay;
    });
    return rpc(db,'settings',{rev:data.rev,year,people:entries,days:[...new Set(list)]});
   });
  };
 }
 async function run(fn){
  if(busy)return;
  busy=true;$('msg').textContent='Đang xử lý…';
  try{const next=await fn();$('msg').textContent='';if(next){data=next;lock(false);draw()}}
  catch(e){$('msg').textContent=e.message}
  finally{busy=false}
 }
 function sync(file){
  run(async()=>{
   if(!file){
    const res=await db.functions.invoke('cxr-roster-drive',{body:{}});
    if(res.error||!res.data?.arrayBuffer)throw Error('Drive chưa trả về lịch. Kiểm tra quyền đọc file của tài khoản dịch vụ hoặc chọn Nhập Excel.');
    file=res.data;
   }
   if(!root.XLSX)await new Promise((ok,no)=>{
    const s=document.createElement('script');s.onload=ok;s.onerror=()=>no(Error('Không tải được SheetJS'));s.src='https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js';document.head.append(s);
   });
   const sheet=root.XLSX.read(await file.arrayBuffer(),{type:'array'}).Sheets['Lịch trực New'];
   if(!sheet)throw Error('Thiếu trang Lịch trực New');
   const parsed=parse(root.XLSX.utils.sheet_to_json(sheet,{header:1,defval:'',blankrows:true}));
   const labels=parsed.groups.map((g,i)=>(i?'Nhân viên':'Cán bộ')+' · '+g.rows.map(r=>r[0]).join(', '));
   if(!confirm(labels.join('\n')+'\nThay lịch hiện tại bằng dữ liệu này? Giữ nguyên hạn mức phép.\nBỏ qua cột sai ngày: '+(parsed.warnings.join(', ')||'Không')))return;
   return rpc(db,'sync',{rev:data.rev,groups:parsed.groups});
  });
 }
 function move(d){if(!editing&&d){date=d;draw()}}
 $('prev').onclick=()=>move(add(date,-7));$('next').onclick=()=>move(add(date,7));$('today').onclick=()=>move(now);
 $('date').onchange=e=>move(e.target.value);$('period').onclick=()=>{monthly=!monthly;draw()};
 $('search').oninput=e=>{q=e.target.value.trim().toUpperCase();draw()};
 run(()=>rpc(db,'read'));
}
root.CxrRoster={mount,admin};
})(globalThis);

