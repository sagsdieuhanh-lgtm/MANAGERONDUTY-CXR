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

const sum=a=>a.reduce((n,v)=>n+v,0);
const tracksLeave=name=>name!=='HÙNG ADMIN';
function leaveStats(group,row,year,grant,sources,now){
 const [name,values]=row, codesByDate=Object.fromEntries(group.dates.map((d,i)=>[d,values[i]])), y=String(year), prior=String(+y-1), src=sources?.[y]?.people?.[name], prev=sources?.[prior]?.people?.[name];
 const byYear=(yr,code)=>Array.from({length:12},(_,i)=>{
  const month=yr+'-'+String(i+1).padStart(2,'0'), days=group.dates.filter(d=>d.startsWith(month));
  const past=days.filter(d=>d<=now), found=past.filter(d=>codesByDate[d]===code), plan=days.filter(d=>d>now&&codesByDate[d]===code);
  const end=iso(new Date(Date.UTC(+yr,i+1,0))), expected=now<month+'-01'?0:Math.min(+end.slice(8),now.startsWith(month)?+now.slice(8):+end.slice(8));
  const complete=past.length===expected&&past.every(d=>codesByDate[d]&&codesByDate[d]!=='–');
  return {month,actual:found.length,plan:plan.length,dates:found,planned:plan,complete};
 });
 const bucket=(code,quota,official)=>{const months=byYear(y,code).map((m,i)=>({...m,official:official?.[i]??null}));
  const used=sum(months.map(m=>m.actual)),planned=sum(months.map(m=>m.plan)),admin=official?sum(official):null;
  // Monthly source and roster may overlap; never add them. Conservative provisional balance, flag every mismatch or missing calendar.
  const reserved=sum(months.map(m=>group.closed?.[m.month]?.[name]?m.actual:Math.max(m.official??0,m.actual+m.plan)));
  const discrepancy=months.some(m=>m.official!=null&&(m.official!==m.actual||!m.complete)&&m.month<=now.slice(0,7));
  return {code,quota,used,planned,admin,remaining:quota==null?null:quota-reserved,months,discrepancy};
 };
 const prevConsumed=prev?sum(byYear(prior,'F').map((m,i)=>group.closed?.[m.month]?.[name]?m.actual:Math.max(prev.months[i]??0,m.actual+m.plan))):null;
 const f=bucket('F',src?.quota??grant?.[0]??null,src?.months.slice(0,12));
 const fc=bucket('FC',grant?.[1]??(prev?Math.max(0,prev.quota-prevConsumed):null),prev?[...prev.months.slice(12,18),...Array(6).fill(0)]:null);
 return {f,fc,carryProvisional:!grant&&!!prev,source:!!src,overdue:now>y+'-06-30'&&fc.remaining>0};
}
function parseLeave(a,year,codes){
 const h=a.findIndex(r=>String(r[1]).trim()==='Mã nhân viên'&&String(r[2]).trim()==='Họ và Tên'&&String(r[6]).includes('Tổng phép '+year));
 if(h<0||a[h].slice(7,19).some((v,i)=>String(v).trim()!=='T'+(i+1))||a[h].slice(19,25).some((v,i)=>String(v).trim()!=='T'+(i+1)+'/'+String(+year+1).slice(2)))throw Error('Sai mẫu PHÉP '+year);
 const fold=x=>String(x).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().replace(/Đ/g,'D');
 const candidates=a.slice(h+1).filter(r=>/^\d+(?:\.0)?$/.test(String(r[1]).trim())&&r[2]).map(r=>{const n=fold(r[2]).trim().split(/\s+/),key=n.pop()+n.map(v=>v[0]).join('');return {key,name:r[2],quota:r[6],months:Array.from({length:18},(_,i)=>r[7+i]===''||r[7+i]==null?0:r[7+i])}});
 const entries={},matched=[],missing=[];
 for(const code of codes){const rows=candidates.filter(r=>r.key===fold(code).replace(/\d+$/,''));
  if(rows.length!==1||codes.filter(c=>fold(c).replace(/\d+$/,'')===fold(code).replace(/\d+$/,'')).length!==1){missing.push(code);continue}
  const r=rows[0];if(typeof r.quota!=='number'||r.quota<0||r.quota>366||r.months.some(v=>typeof v!=='number'||!Number.isFinite(v)||v<0||v>31))throw Error('Sai số phép '+code);
  entries[code]={quota:r.quota,months:r.months};matched.push(code+' = '+r.name);
 }
 return {entries,matched,missing};
}

function stats(group,row,year,month,grant,now,sources){
 const [name,values]=row, map=Object.fromEntries(group.dates.map((d,i)=>[d,values[i]]));
 const leave=leaveStats(group,row,year,grant,sources,now);
 let count=0,times=0,last='',work=0,nt=0,le=0,nb=0,sick=0,f=0,fc=0,workedHoliday=0;
 const issues=[];
 for(const d of group.dates){
  if(!d.startsWith(year)||d>now)continue;
  const code=map[d],inPeriod=!month||d.startsWith(month);
  if(code==='F'||code==='FC'){
   if(!last||add(last,1)!==d)times++;
   if(code==='F')count++;last=d;
  }else if(last&&code==='NT'&&add(last,1)===d)last=d;
  else last='';
  if(!inPeriod||!code)continue;
  const on=/^(X|S|C|SC|GÃY|CT|ĐT|HO|TC|HỌP|HỌC|VP|AUDIT|GB)(\/|$)/.test(code);
  if(on){work++;if(group.days?.includes(d))workedHoliday++}
  else if(code==='NT')nt++;
  else if(code==='LE')le++;
  else if(code==='NB')nb++;
  else if(code==='ỐM')sick++;
  else if(code==='F')f++;else if(code==='FC')fc++;
  else if(!['FĐB','–','KHÁC'].includes(code))issues.push(md(d)+' '+code);
 }
 const base=leave.f.quota,left=leave.f.remaining,ratio=base>0?100*count/base:null,expired=leave.overdue?leave.fc.remaining:0;
 return {name,map,work,nt,le,nb,sick,f,fc,count,times,expired,base,left,ratio,workedHoliday,issues,old:leave.fc.remaining,leave};
}

function compareMonth(a,month,staff){
 const fold=v=>String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().replace(/Đ/g,'D').trim();
 const title=fold(a[0]?.[0]), n=new Date(Date.UTC(+month.slice(0,4),+month.slice(5),0)).getUTCDate();
 if(!title.includes('CONG THUC TE')||+title.match(/THANG\s*(\d+)/)?.[1]!==+month.slice(5)||(title.match(/\b20\d\d\b/)||[month.slice(0,4)])[0]!==month.slice(0,4)||!fold(a[1]?.[1]).includes('HO VA TEN')||Array.from({length:n},(_,i)=>+a[1][i+2]!==i+1).some(Boolean))throw Error('Kiểm tra tháng và tiêu đề bảng công ĐH-HDCX.');
 const key=v=>fold(v).replace(/\d+$/,'');
 const rows=a.slice(2).filter(r=>r[1]&&+r[0]>0).map(r=>{
  const parts=fold(r[1]).split(/\s+/);
  return {id:parts.pop()+parts.map(v=>v[0]).join(''),name:r[1],codes:Array.from({length:n},(_,i)=>String(r[i+2]??'').trim().toUpperCase())};
 });
 const people={},missing=[],diff=[],matched=[];
 for(const p of staff.filter(p=>tracksLeave(p.name))){
  const found=rows.filter(r=>r.id===key(p.name));
  const row=found[0];
  if(found.length!==1||staff.filter(t=>key(t.name)===key(p.name)).length!==1||row.codes.some(v=>!v||!/^(X|X8|F|FC|NT|R2|NM|O|OM|ỐM|TS|ĐT|CT|LE|HO|NB)$/.test(v))){
   missing.push(p.name);continue;
  }
  matched.push(p.name+' = '+row.name);
  people[p.name]=row.codes.map((v,i)=>{
   const day=month+'-'+String(i+1).padStart(2,'0'),old=p.map[day];
   const work=/^X8?$/.test(v);
   if(!(work&&/^[SC](\/COOR)?$/.test(old))&&normalize(v)!==old)diff.push(p.name+' · '+md(day)+' · '+(old||'—')+' → '+v);
   return work||['CT','ĐT','HO'].includes(v)?'X':['NT','F','FC'].includes(v)?v:'KHÁC';
  });
 }
 return {people,missing,diff,matched};
}
function effective(g,r,closed){
 const map=Object.fromEntries(g.dates.map((d,i)=>[d,r[1][i]]));
 for(const [month,people] of Object.entries(closed||{}))people[r[0]]?.forEach((code,i)=>{map[month+'-'+String(i+1).padStart(2,'0')]=code});
 const dates=Object.keys(map).sort();
 return (...args)=>({...stats({...g,dates,closed},[r[0],dates.map(d=>map[d])],...args),actualMap:map,map:Object.fromEntries(g.dates.map((d,i)=>[d,r[1][i]]))});
}

function driveErrorText(code,status,email,admin){
 const detail=status===424?' (HTTP 424)':'';
 if(code==='DRIVE_ACCESS')return 'Google Drive từ chối quyền đọc lịch'+detail+'. ADMIN cấp quyền Viewer cho tài khoản dịch vụ'+(admin&&typeof email==='string'&&/^[a-z0-9._+-]+@[a-z0-9.-]+\.gserviceaccount\.com$/i.test(email)?' '+email:'')+'.';
 if(code==='DRIVE_TEMPORARY')return 'Google Drive tạm thời bận; đã thử lại. Mở lại lịch để kiểm tra.';
 if(code==='DRIVE_PROCESSING')return 'Máy chủ chưa xử lý được nguồn lịch Drive. ADMIN kiểm tra cấu hình hoặc mẫu Excel.';
 if(status===403||status===401)return 'Phiên đăng nhập hoặc quyền MANAGER không hợp lệ. Kiểm tra lại tài khoản.';
 if(status===424)return 'Máy chủ không đọc được file Google Drive (HTTP 424). ADMIN kiểm tra quyền Viewer.';
 return 'Chưa đọc được lịch Google Drive.';
}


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
.S{background:#e3edff;color:#194da4}.C{background:#d9eff6;color:#12617c}.F,.good{color:#147247}.F{background:#d7f4e7}.FC{background:#fff0c7;color:#855500}.balances{display:block;font-size:10px;font-weight:500;margin-top:2px;color:#52667d}.leave-detail{width:min(840px,calc(100vw - 24px));max-height:85vh;padding:14px;border:1px solid #8195ab;border-radius:14px;background:#fff;color:#173450;overflow:auto;font:13px system-ui}.leave-detail::backdrop{background:#0c213b99}.leave-detail header{margin-bottom:8px}.leave-detail button{color:#173450;background:#e6eff7;border-color:#93a9bb}.leave-detail .scroll{max-height:65vh}.leave-detail table{font-size:12px}.leave-detail td{height:auto;white-space:nowrap;padding:6px}.leave-detail td:first-child{position:static}.leave-detail th:first-child{left:auto}.leave-open{background:#e6eff7;color:#173450;padding:6px 9px;border:1px solid #a1b7c8;white-space:nowrap}thead tr:nth-child(2)>:first-child{left:auto;box-shadow:none;text-align:center}.leave-table thead tr:nth-child(2) th{top:37px}.tabs{display:flex;gap:8px;margin-top:10px}.NT{background:#ffefbc;color:#815700}.LE{background:#efe3fa;color:#79429b}
.now{box-shadow:inset 0 0 0 1px #149bc7}.warn{color:#a45304}.bad{color:#bc253d}.ratio{border:0;color:inherit;padding:3px;font-weight:bold}progress{display:block;accent-color:currentColor;width:54px;height:6px;margin:auto}
summary{cursor:pointer}details{margin:10px 0;font-size:13px}form{padding:12px;background:#1a405e;border-radius:10px}form div{margin:5px 0}form span{width:105px}form input{width:76px}form input.days{width:100%}output{color:#ffe39f;white-space:pre-line}a{color:#ade6ff}
/* Separate compact mobile detail layout; desktop keeps the comparison table. */
.leave-detail .leave-mobile{display:none}.leave-detail .leave-desktop{min-width:0;max-width:100%}.leave-detail{max-width:calc(100vw - 24px);max-height:85dvh;overscroll-behavior:contain}.leave-detail header{position:sticky;top:0;background:#fff;z-index:4;padding:4px 0;gap:8px}.leave-detail header b{min-width:0;overflow-wrap:anywhere}.leave-detail header button{flex:none}
@media(max-width:600px){.leave-detail{padding:12px;margin:auto;max-height:calc(100dvh - 24px)}.leave-detail .leave-desktop{display:none}.leave-detail .leave-mobile{display:grid;gap:10px;min-width:0}.leave-month{border:1px solid #b5c9d9;border-radius:10px;padding:10px;background:#f5faff;color:#173450;min-width:0}.leave-month-top{display:flex;flex-wrap:wrap;justify-content:space-between;gap:4px;font-weight:700}.leave-month dl{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin:8px 0}.leave-month dl div{padding:6px;background:#fff;border-radius:6px;min-width:0}.leave-month dt{font-size:11px;color:#49617a}.leave-month dd{margin:2px 0 0;font-size:15px;font-weight:650}.leave-month p{margin:5px 0 0;overflow-wrap:anywhere;line-height:1.4}.leave-month .leave-dates{white-space:normal}.leave-month .leave-check{font-weight:600}}
@media(max-width:600px){main{padding:9px}td,th{padding:2px;min-width:33px;font-size:11px}tr>:first-child{padding-left:5px}button,input{font-size:13px}section{padding:8px}nav{gap:5px}i{font-size:11px}h2{font-size:19px}}
`;
function daysFor(data,y){
 return data.holidays[y]||[y+'-01-01',y+'-04-30',y+'-05-01',y+'-09-02',...(y>=2026?[y+'-11-24']:[]),...({'2026':['2026-04-26'],'2027':['2027-04-16']}[y]||[])];
}
// AI roster V1.0: deterministic, read-only; never writes schedules or personnel records.
const AI_VERSION='1.0';
const LEVEL2=new Set(['DATVH','BANGTD','HUYENNT','HAINT2','DUYTK','PHUONGDD','HUYNDL','DUYNT1']);
const aiShift=c=>/^(S|C)(\/COOR)?$/.test(c||'')?c[0]:null;
const aiWork=c=>/^(X|S|C|SC|GÃY|CT|ĐT|HO|TC|HỌP|HỌC|VP|AUDIT|GB)(\/|$)/.test(c||'');
const aiKnown=c=>aiWork(c)||['NT','F','FC','LE','NB','FĐB','ỐM'].includes(c);
const range=(a,b)=>{const out=[];for(let d=a;d<=b;d=add(d,1))out.push(d);return out};
function aiHolidays(year,configured){
 const y=String(year),fixed=[y+'-01-01',y+'-04-30',y+'-05-01',y+'-09-02'];
 if(y==='2026')fixed.push(y+'-04-26',y+'-11-24');
 if(y==='2027')fixed.push(y+'-04-16',y+'-07-27',y+'-11-24');
 // Tet options per BNV announcements (2026 first day 17 Feb; 2027 first day 6 Feb).
 const starts={'2026':['2026-02-14','2026-02-15','2026-02-16'],'2027':['2027-02-03','2027-02-04','2027-02-05']}[y];
 if(!starts)return {dates:fixed,complete:false};
 const options=starts.map(d=>range(d,add(d,4))),cfg=new Set(configured||[]);
 const chosen=options.filter(o=>o.every(d=>cfg.has(d)));
 const adjacent=[y+'-09-01',y+'-09-03'].filter(d=>cfg.has(d));
 const tet=chosen.length===1&&options.flat().filter(d=>cfg.has(d)).every(d=>chosen[0].includes(d))?chosen[0]:options[0].filter(d=>options.every(o=>o.includes(d)));
 return {dates:[...new Set([...fixed,...tet,...(adjacent.length===1?adjacent:[])])].sort(),complete:tet.length===5&&adjacent.length===1};
}
function aiAnalyze(groups,data,selected,now,previous=null){
 const year=selected.slice(0,4),month=selected.slice(0,7),start=month+'-01',end=iso(new Date(Date.UTC(+year,+month.slice(5),0))),dates=range(start,end);
 const weekStart=add(selected,-((new Date(selected).getUTCDay()+6)%7)),week=range(weekStart,add(weekStart,6));
 const holidays=aiHolidays(year,data.holidays?.[year]),issues=[],missing=new Set(),all=groups.flatMap(g=>g.items.filter(p=>tracksLeave(p.name))),seen=new Set();
 const emit=(kind,key,message,priority=2)=>{const id=kind+':'+key;if(!seen.has(id)){seen.add(id);issues.push({id,kind,message,priority})}};
 const roster=(p,d)=>p.map?.[d],actual=(p,d)=>d<now?p.actualMap?.[d]:roster(p,d);
 const validMonth=p=>dates.every(d=>aiKnown(actual(p,d)));
 const isFuture=d=>d>=now;
 const future=dates.filter(isFuture);
 const skill=p=>LEVEL2.has(p.name);
 const fullDay=d=>all.length>0&&all.every(p=>aiKnown(roster(p,d)));
 const shiftOf=(p,d)=>aiShift(roster(p,d));
 const skillCount=(d,c)=>all.filter(p=>skill(p)&&shiftOf(p,d)===c).length;
 const count=(d,c)=>all.filter(p=>shiftOf(p,d)===c).length;
 if(!all.length)missing.add('chưa có nhân sự');
 if(!holidays.complete)missing.add('chưa xác nhận đủ phương án LE của đơn vị '+year);
 if(!all.every(validMonth))missing.add('lịch tháng còn ô thiếu hoặc chưa phân loại');
 if(all.some(p=>p.leave?.f?.quota==null||p.leave?.fc?.quota==null))missing.add('thiếu nguồn quỹ F/FC');
 if(all.some(p=>p.leave?.f?.months?.some(m=>m.month<now.slice(0,7)&&m.month.startsWith(year)&&!m.complete)))missing.add('lịch lũy kế năm chưa đầy đủ');
 // A swap is only advisory: same team, skill class and standard shift; never touch F/FC or other codes.
 const legal=(p,d,c)=>{const before=roster(p,add(d,-1)),after=roster(p,add(d,1));if(!aiKnown(before)||!aiKnown(after)||aiShift(before)==='C'&&c==='S'||c==='C'&&aiShift(after)==='S')return false;
  if(c==='S'||c==='C'){let streak=1;for(const dir of [-1,1])for(let i=1;i<5&&shiftOf(p,add(d,i*dir))===c;i++)streak++;if(streak>=5)return false;}return true};
 const ntCount=p=>dates.filter(d=>actual(p,d)==='NT').length;
 const fCount=p=>dates.filter(d=>actual(p,d)==='F').length;
 const candidate=(g,p,d,from,to)=>{
  if(!isFuture(d)||!fullDay(d)||roster(p,d)!==from||!legal(p,d,to))return null;
  return g.items.find(t=>t!==p&&tracksLeave(t.name)&&skill(t)===skill(p)&&roster(t,d)===to&&legal(t,d,from)&&['S','C'].every(c=>skillCount(d,c)>=2&&count(d,c)>0))||null;
 };
 for(const g of groups){
  const people=g.items.filter(p=>tracksLeave(p.name));
  for(const p of people){
   const label=p.name,vals=dates.map(d=>actual(p,d)),nt=vals.filter(c=>c==='NT').length,f=vals.filter(c=>c==='F').length;
   const sundays=dates.filter(d=>new Date(d).getUTCDay()===0).length;
   if(validMonth(p)){
    if(nt<1||nt>sundays+2)emit('NT',label,label+': '+nt+' NT tháng '+month.slice(5)+' (tối thiểu 1, tối đa '+(sundays+2)+'); rà soát ngày nghỉ.',1);
    if(f>nt)emit('FNT',label,label+': '+f+' F / '+nt+' NT tháng '+month.slice(5)+'; đối chiếu còn '+(f-nt)+' NT tương ứng, không tự gán ngày.',1);
   }
   if(validMonth(p)){
    const other=people.filter(t=>t!==p&&skill(t)===skill(p)&&validMonth(t)&&ntCount(t)>Math.max(nt+1,fCount(t),1)).sort((a,b)=>ntCount(b)-ntCount(a))[0];
    if(other&&nt<Math.min(sundays+2,ntCount(other)-1)){
     const d=future.find(d=>['S','C'].includes(roster(p,d))&&roster(other,d)==='NT'&&legal(p,d,'NT')&&legal(other,d,roster(p,d))&&fullDay(d)&&['S','C'].every(c=>skillCount(d,c)>=2));
     if(d)emit('NT-swap',label,label+' / '+other.name+': cân nhắc đổi ca/NT '+md(d)+' để cân bằng '+nt+'/'+ntCount(other)+' NT, giữ quân số và cấp.',2);
    }
   }
   const b=p.leave;
   if(b?.f?.remaining<0)emit('F',label,label+': F dự kiến vượt '+(-b.f.remaining)+' ngày; rà soát nguồn phép và kế hoạch.',1);
   if(b?.f?.discrepancy)emit('F-source',label,label+': F lệch nguồn hành chính/lịch hoặc thiếu lịch quá khứ; đối chiếu trước khi điều chỉnh.',1);
   if(b?.fc?.remaining<0||b?.overdue)emit('FC',label,label+': '+(b.fc.remaining<0?'FC vượt '+(-b.fc.remaining)+' ngày':b.fc.remaining+' FC còn sau 30/06')+'; rà soát nguồn năm trước, không tự trừ/đổi mã.',1);
   if(b?.fc?.discrepancy)emit('FC-source',label,label+': FC cần đối chiếu nguồn năm trước/lịch.',1);
   if(p.times>4)emit('F-episodes',label,label+': lịch đã qua ghi nhận '+p.times+' lượt F/FC; rà soát giới hạn 4 lượt.',1);
   let runs=0,prevDate='',inLeave=false;
   const allYear=Object.keys({...p.actualMap,...p.map}).filter(d=>d.startsWith(year)).sort();
   for(const d of allYear){const c=actual(p,d);if(add(d,-1)!==prevDate)inLeave=false;if(c==='F'||c==='FC'){if(!inLeave)runs++;inLeave=true}else if(c!=='NT')inLeave=false;prevDate=d}
   if(runs>4&&p.times<=4)emit('F-forecast',label,label+': lịch cả năm đang có '+runs+' lượt F/FC đã ghi; kiểm tra kế hoạch trước khi vượt 4.',1);
   const transitions=[],streaks=[];let len=0,lastShift=null;
   for(const d of range(add(start,-4),end)){
    const c=shiftOf(p,d),prev=shiftOf(p,add(d,-1));
    if(d>=start&&prev==='C'&&c==='S')transitions.push(d);
    if(c&&c===lastShift)len++;else len=c?1:0;
    if(d>=start&&len===5)streaks.push(d);
    lastShift=c;
   }
   if(transitions.length){const d=transitions.find(isFuture)||transitions[0],t=candidate(g,p,d,'S','C');emit('transition',label,label+': C → S ngày '+md(d)+(transitions.length>1?' (+'+(transitions.length-1)+' ngày)':'')+'; '+(t?'cân nhắc đổi S/C với '+t.name+' (cùng nhóm/cấp, kiểm tra ca liền kề).':'rà soát chuyển ca, chưa tìm được phương án đổi đủ điều kiện.'),0)}
   if(streaks.length)emit('streak',label,label+': 5 ca cùng loại liên tiếp đến '+md(streaks[0])+'; cân nhắc phân bổ lại S/C.',2);
   if(validMonth(p)){
    const s=dates.filter(d=>aiShift(roster(p,d))==='S').length,c=dates.filter(d=>aiShift(roster(p,d))==='C').length;
    // Compare only complete, comparable rows; no invented imbalance threshold.
    const peers=people.filter(t=>t!==p&&skill(t)===skill(p)&&validMonth(t));
    const counterpart=peers.find(t=>{const ts=dates.filter(d=>shiftOf(t,d)==='S').length,tc=dates.filter(d=>shiftOf(t,d)==='C').length;return s-c>1&&tc-ts>1});
    if(counterpart){const d=future.find(d=>roster(p,d)==='S'&&roster(counterpart,d)==='C'&&candidate(g,p,d,'S','C')===counterpart);if(d)emit('shift-balance',label,label+' / '+counterpart.name+': cân nhắc đổi S/C '+md(d)+' để cân bằng ca; giữ số người và cấp mỗi ca.',2)}
   }
  }
  // LE year-to-date: compare only same group and skill, complete common statutory days.
  const past=holidays.dates.filter(d=>d<now),upcoming=holidays.dates.filter(d=>d>=now&&d.startsWith(month));
  const eligible=people.filter(p=>past.length&&past.every(d=>aiWork(actual(p,d))||['LE','NT','F','FC','NB','FĐB'].includes(actual(p,d))));
  if(past.length&&eligible.length<people.length)missing.add('lịch LE quá khứ thiếu ở một số người');
  const hist=p=>past.filter(d=>aiWork(actual(p,d))).length;
  if(past.length){
   for(const d of holidays.complete?upcoming:[]){
    if(!fullDay(d))continue;
    for(const p of eligible.filter(p=>['S','C'].includes(roster(p,d)))){
     const peers=eligible.filter(t=>skill(t)===skill(p)&&roster(t,d)==='LE'&&hist(p)>hist(t)&&legal(t,d,roster(p,d))&&legal(p,d,'LE'));
     const t=peers.sort((a,b)=>hist(a)-hist(b))[0];
     if(t&&skillCount(d,'S')>=2&&skillCount(d,'C')>=2){emit('LE-swap',d+':'+p.name,p.name+' ('+hist(p)+' LE làm) / '+t.name+' ('+hist(t)+' LE làm): cân nhắc đổi ca/nghỉ LE '+md(d)+' theo lịch lũy kế; giữ cơ cấu ca.',1);break}
    }
   }
   // If no upcoming confirmed roster, provide prioritization only, not a fictitious date.
   for(const level of [true,false]){
    const comparable=eligible.filter(p=>skill(p)===level).sort((a,b)=>hist(b)-hist(a));
    if(comparable.length>1&&hist(comparable[0])>hist(comparable.at(-1)))emit('LE-balance',String(g.cb)+level,comparable[0].name+' ('+hist(comparable[0])+' ngày làm LE) / '+comparable.at(-1).name+' ('+hist(comparable.at(-1))+' ngày): '+(holidays.complete?'ưu tiên người làm nhiều được nghỉ LE kế tiếp; đối chiếu công thực tế.':'chỉ tính ngày LE đã xác định; chưa đề xuất xếp nghỉ khi thiếu phương án lễ.'),2);
   }
  }
 }
 // Staffing: no invented total headcount minimum. Qualified minimum is the agreed 2/shift.
 for(const d of [...new Set([...week.filter(isFuture),...future])].sort()){
  if(!fullDay(d)){missing.add('thiếu lịch nhân lực kỳ xem');continue}
  for(const c of ['S','C']){
   const qualified=skillCount(d,c),n=count(d,c);
   if(qualified<2)emit('staff',d+c,md(d)+' ca '+c+': xác định '+n+' người, '+qualified+'/2 cấp 2 theo mã S/C; kiểm tra phân công và bổ sung nếu thiếu.',0);
  }
  const leave=all.filter(p=>['F','FC','NT','LE'].includes(roster(p,d))).length;
  if(leave&&['S','C'].some(c=>skillCount(d,c)<2))emit('concentration',d,md(d)+': '+leave+' người nghỉ theo lịch, ca thiếu cấp 2; rà soát phân bổ nghỉ.',1);
 }
 if(previous){
  const maps=new Map(previous.flatMap(g=>g?.rows?.map(r=>[r[0],Object.fromEntries(g.dates.map((d,i)=>[d,r[1][i]]))])||[]));
  let changes=0;
  for(const p of all){const oldMap=maps.get(p.name);if(!oldMap)continue;for(const d of week)if(aiKnown(oldMap[d])&&aiKnown(roster(p,d))&&oldMap[d]!==roster(p,d))changes++}
  if(changes)emit('change',weekStart,'Lịch tuần thay đổi '+changes+' ô so với lần đọc Drive trước; đã tính lại cảnh báo.',3);
 }
 return {issues:issues.sort((a,b)=>a.priority-b.priority||a.id.localeCompare(b.id)),missing:[...missing],version:AI_VERSION};
}

if(typeof module!=='undefined'){module.exports={compareMonth,effective,parse,stats,normalize,leaveStats,parseLeave,driveErrorText,aiAnalyze,aiHolidays};return}
function mount(host,db){
 const el=host.attachShadow({mode:'open'});let now=today();
 let date=now,q='',sort=0,monthly=false,data,liveGroups,previousGroups,driveChecked,driveState='published',groups,year,days,editing=false,busy=false,view='schedule',reading=false,requestEpoch=0;
 el.innerHTML=`<style>${style}
[hidden]{display:none!important}.ai-roster{margin:10px 0;padding:10px 12px;border-radius:10px;background:#e8f2fa;color:#173450;font-size:13px;overflow-wrap:anywhere}.ai-roster ul{padding-left:18px;margin:5px 0 0;max-height:180px;overflow:auto}.ai-roster li{margin:3px 0;line-height:1.4}.ai-roster small{color:#536c82;display:block;margin-top:4px}.cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,275px),1fr));gap:10px;margin-top:12px}
.person{text-align:left;padding:14px;border-radius:14px}.person small{float:right;color:inherit}.person>span{display:grid;grid-template-columns:repeat(5,1fr);text-align:center;font-size:12px;margin-top:14px}.person b{display:block;font-size:19px;margin-top:4px}
#review article{padding:14px}#review article div{max-height:28vh;overflow:auto}#manage #actual,#review button{background:#125666;color:white;min-height:44px}#review #discard{background:#44556b}
.mr-person{padding:12px;border-bottom:1px solid #dbe6ed}.mr-name{display:flex;align-items:center;justify-content:space-between;gap:6px}.mr-week{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:3px;margin:9px 0}.mday{text-align:center;min-width:0}.mday small{display:block;font-size:10px;color:#53697f;white-space:normal}.mday i{font-size:11px;max-width:none;white-space:normal;overflow-wrap:anywhere;padding:5px 1px}.mr-stat{display:grid;grid-template-columns:repeat(4,1fr);font-size:11px;color:#53697f;gap:5px}.mr-stat b{display:block;font-size:14px;color:#173450}.mr-total{padding:10px;color:#53697f;font-size:12px}.mr-group .leave-open{min-height:40px;font-size:12px}.mr-group .ratio{min-height:40px}
</style><main><header><div><small>SAGS CXR　/　ĐIỀU HÀNH</small><h2>Lịch làm việc</h2></div><small id="stamp"></small></header>
 <div class="tabs"><button id="schedule" class="active">LỊCH LÀM</button><button id="leave">CÔNG & PHÉP</button><button id="refresh">↻ Làm mới</button></div><nav><button id="prev" aria-label="Tuần trước">❮</button><input type="month" id="month" aria-label="Tháng công" hidden><input type="date" id="date" aria-label="Ngày trong tuần"><button id="next" aria-label="Tuần sau">❯</button><button id="today">Tuần này</button><input type="search" id="search" placeholder="Tìm nhân viên"><button id="period"></button></nav>
 <div id="manage"></div><output id="msg" role="status">Đang tải lịch…</output><aside id="aiRoster" class="ai-roster" aria-live="polite" hidden></aside><div id="tables"></div><dialog id="leaveDialog" class="leave-detail"></dialog>
 <small>S · Sáng　 C · Chiều　 NT · Nghỉ tuần　 F · Phép năm　 FC · Phép cũ　 LE · Lễ　 NB · Nghỉ bù　 ★ · Ngày lễ</small>
 <details><summary>Cách đọc bảng</summary>Chọn ngày để xem tuần từ thứ Hai. Bấm % phép để sắp xếp. Công và nghỉ tính theo lịch đến hôm nay trong kỳ chọn. Số dư, lượt và tỷ lệ luôn tính theo năm của ngày chọn. Dấu — là thiếu dữ liệu hoặc chưa cấp phép. F trừ phép năm, FC trừ phép cũ. Các mã khác không trừ phép. Lịch chưa chốt chỉ dùng để đối chiếu.</details></main>`;
 const $=id=>el.getElementById(id);
 const touch=root.matchMedia?.('(max-width: 850px), (pointer: coarse)');
 touch?.addEventListener('change',()=>{if(host.isConnected&&!editing&&!busy)draw()});
 function mobileRoster(g){
  const start=add(date,-((new Date(date).getUTCDay()+6)%7)),week=Array.from({length:7},(_,i)=>add(start,i));
  let rows=g.items.filter(p=>p.name.includes(q));if(sort)rows.sort((a,b)=>a.ratio==null?b.ratio==null?0:1:b.ratio==null?-1:sort*(a.ratio-b.ratio));
  const codeCell=(p,d,i)=>{const c=p.map[d]||'';return '<div class="mday"><small>'+(i===6?'CN':'T'+(i+2))+' '+md(d)+(daysFor(data,d.slice(0,4)).includes(d)?' ★':'')+'</small><i class="'+(['S','C','NT','F','FC','LE'].includes(c)?c:'')+'">'+(esc(c)||'—')+'</i></div>'};
  return '<article class="mr-group"><section><b>'+(g.cb?'Cán bộ':'Nhân viên')+' · '+rows.length+'</b><button class="ratio">% phép '+(sort===1?'↑':sort?'↓':'↕')+'</button></section>'+rows.map(p=>'<div class="mr-person"><div class="mr-name"><strong>'+esc(p.name)+'</strong>'+(tracksLeave(p.name)?'<button class="leave-open" data-person="'+esc(p.name)+'">F: '+(p.left??'—')+' · FC: '+(p.old??'—')+'</button>':'')+'</div><div class="mr-week">'+week.map((d,i)=>codeCell(p,d,i)).join('')+'</div><div class="mr-stat"><span>Công <b>'+p.work+'</b></span><span>NT <b>'+p.nt+'</b></span><span>F / FC <b>'+p.f+'/'+p.fc+'</b></span><span>Lễ / NB <b>'+p.le+'/'+p.nb+'</b></span><span>Lần phép <b>'+p.times+'/4</b></span><span>% phép <b>'+(p.ratio==null?'—':p.ratio.toFixed(1)+'%')+'</b></span>'+(data.manager?'<span>Ốm <b>'+p.sick+'</b></span><span>Làm lễ <b>'+p.workedHoliday+'</b></span><span>FC rà soát <b>'+(p.expired??'—')+'</b></span>':'')+'</div></div>').join('')+'<div class="mr-total">Tổng S/C '+week.map(d=>['S','C'].map(c=>g.items.filter(p=>(p.map[d]||'').split('/').includes(c)).length).join('/')).join(' · ')+'</div></article>';
 }
 function table(g){
  if(touch?.matches)return mobileRoster(g);
  let rows=g.items.filter(p=>p.name.includes(q));
  if(sort)rows.sort((a,b)=>a.ratio==null?b.ratio==null?0:1:b.ratio==null?-1:sort*(a.ratio-b.ratio));
  const valid=g.items.filter(p=>p.base!=null),sum=k=>valid.reduce((n,p)=>n+p[k],0);
  const total=sum('base'),pct=total?(100*sum('count')/total).toFixed(1)+'%':'—';
  const start=add(date,-((new Date(date).getUTCDay()+6)%7)),week=Array.from({length:7},(_,i)=>add(start,i));
  const shift=(p,d,c)=>(p.map[d]||'').split('/').includes(c);
  const extra=data.manager?['Ốm','Làm lễ','FC còn','FC cần rà soát']:[];
  return `<article class="${g.cb?'cb':''}"><section><b>${g.cb?'Cán bộ':'Nhân viên'} · ${g.items.length}</b><span>Phép ${year}　<b>${pct}</b> ${total?' · '+sum('count')+'/'+total+' ngày':''} ${valid.length!==g.items.length?' · '+valid.length+'/'+g.items.length+' đã nhập':''}</span></section>
  <div class="scroll"><table><thead><tr><th>Mã NV</th>${week.map((d,i)=>`<th class="${d===now?'now':''}">${i===6?'CN':'T'+(i+2)}${daysFor(data,d.slice(0,4)).includes(d)?' ★':''}<br>${md(d)}</th>`).join('')}
  ${['Công','NT','F','FC','Lễ','Bù',...extra,'F còn','Lần F/FC'].map(k=>'<th>'+k+'</th>').join('')}<th><button class="ratio">% phép ${sort===1?'↑':sort?'↓':'↕'}</button></th></tr></thead><tbody>
  ${rows.map(p=>`<tr><td>${esc(p.name)}${tracksLeave(p.name)?`<small class="balances">F: ${p.left??'—'} · FC: ${p.old??'—'}</small>`:''}</td>${week.map(d=>{
   const c=p.map[d]||'';
   return `<td class="${d===now?'now':''}"><i title="${esc(c)}" class="${['S','C','NT','F','FC','LE'].includes(c)?c:''}">${esc(c)||'—'}</i></td>`;
  }).join('')}
  ${[p.work,p.nt,p.f,p.fc,p.le,p.nb,...(data.manager?[p.sick,p.workedHoliday,p.old,p.expired]:[]),p.left].map(n=>`<td class="${n<0?'bad':''}">${n??'—'}</td>`).join('')}
  <td class="${p.times>=4?'bad':p.times===3?'warn':''}"><b>${p.times}/4</b></td>
  <td class="${p.ratio>=100?'bad':p.ratio>=75?'warn':p.ratio>=50?'S':'good'}">${p.ratio==null?'—':p.ratio.toFixed(1)+'%<progress max="100" value="'+p.ratio+'"></progress>'}</td></tr>`).join('')}</tbody>
  <tfoot><tr><td>Tổng S/C</td>${week.map(d=>'<td>'+['S','C'].map(c=>g.items.filter(p=>shift(p,d,c)).length).join('/')+'</td>').join('')}<td colspan="${9+extra.length}">Toàn nhóm</td></tr></tfoot></table></div></article>`;
 }


 function monthPanel(){
  const month=date.slice(0,7),closed=data.closed?.[month],staff=groups.flatMap(g=>g.items).filter(p=>tracksLeave(p.name));
  const moveMonth=n=>move(iso(new Date(Date.UTC(+year,+month.slice(5)-1+n,1))));
  $('prev').onclick=()=>moveMonth(-1);$('next').onclick=()=>moveMonth(1);
  $('month').value=month;
  $('month').onchange=e=>{if(e.target.value)move(e.target.value+'-01')};
  $('manage').innerHTML='<section><b>'+(closed?'Đã chốt '+Object.keys(closed).length+'/'+staff.length:'Theo lịch làm')+'</b>'+(data.leaveAdmin&&month<now.slice(0,7)?'<button id="actual">'+(closed?'Mở lại':'Đối chiếu Excel')+'</button><input hidden id="actualFile" type="file" accept=".xlsx">':'')+'</section><div id="review"></div>';
  $('tables').innerHTML='<small>Công và nghỉ đến hôm nay · Số dư tạm tính đã trừ kế hoạch</small><div class="cards">'+staff.filter(p=>p.name.includes(q)).map(p=>{
   const valid=Object.keys(p.actualMap).some(d=>d.startsWith(month)&&d<=now&&p.actualMap[d]&&p.actualMap[d]!=='–');
   const plan=p.leave.f.months[+month.slice(5)-1].plan+p.leave.fc.months[+month.slice(5)-1].plan;
   return '<button class="person" data-person="'+esc(p.name)+'"><strong>'+esc(p.name)+'</strong><small>'+(closed?.[p.name]?'Đã chốt':!valid?'Chưa có công':closed?'Chưa chốt':'Theo lịch')+(plan?' · Dự kiến nghỉ '+plan:'')+'</small><span>'+['Công','NT','Phép','F còn','FC còn'].map((t,i)=>'<span>'+t+'<b>'+((i<3&&!valid?null:[p.work,p.nt,p.f+p.fc,p.left,p.old][i])??'—')+'</b></span>').join('')+'</span></button>';
  }).join('')+'</div>';
  el.querySelectorAll('.person').forEach(b=>b.onclick=()=>openLeaveDetails(b.dataset.person));
  if(!$('actual'))return;
  $('actual').onclick=()=>{if(!closed)return $('actualFile').click();
   if(confirm('Mở lại '+month+' và dùng lịch làm đến khi chốt lại?'))run(()=>rpc(db,'reopen-month',{rev:data.rev,month}));
  };
  $('actualFile').onchange=e=>{
   const file=e.target.files[0],rev=data.rev,review=$('review');e.target.value='';
   if(!file)return;
   review.replaceChildren();
   run(async()=>{
       if(!root.XLSX)await new Promise((ok,no)=>{const s=document.createElement('script');s.src='https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js';s.onload=ok;s.onerror=()=>no(Error('Không tải được SheetJS'));document.head.append(s)});
    const wb=root.XLSX.read(await file.arrayBuffer(),{type:'array'});
    const sheet=wb.Sheets['Đội ĐH-HDCX'];
    if(!sheet)throw Error('Thiếu trang Đội ĐH-HDCX');
    const {people,missing,diff,matched}=compareMonth(root.XLSX.utils.sheet_to_json(sheet,{header:1,defval:''}),month,staff);
    if(!review.isConnected)return;
    review.innerHTML='<article><b>'+month+' · '+matched.length+' người · '+diff.length+' ngày lệch</b><div>'+diff.map(esc).join('<br>')+'</div>'+(missing.length?'<p>Chưa chốt do thiếu công, mã lạ hoặc chưa ghép được tên · '+esc(missing.join(', '))+'</p>':'')+'<details><summary>Kiểm tra tên đã ghép</summary>'+matched.map(esc).join('<br>')+'</details>'+(matched.length?'<button id="accept">Chốt '+matched.length+' người theo Excel</button>':'')+'<button id="discard">Hủy</button></article>';
    lock(true);$('discard').onclick=()=>{review.replaceChildren();lock(false)};
    if($('accept')&&!data.closed){$('accept').replaceWith('Chưa kích hoạt chốt công trên máy chủ.');return}
    if($('accept'))$('accept').onclick=()=>run(()=>rpc(db,'close-month',{month,rev,people}));
   });
  };
 }

 function openLeaveDetails(name){
  const p=groups.flatMap(g=>g.items).find(p=>p.name===name);if(!p)return;const dialog=$('leaveDialog');
  const val=v=>esc(String(v??'—')),cell=v=>'<td class="'+(v<0?'bad':'')+'">'+val(v)+'</td>';
  // Build each record once; both layouts display identical business values.
  const rows=[p.leave.f,p.leave.fc].flatMap(b=>b.months.filter(m=>m.month<=now.slice(0,7)||m.actual||m.plan||m.official).map(m=>({
    month:m.month,code:b.code,official:m.official,actual:m.actual,plan:m.plan,
    dates:[...m.dates,...m.planned.map(d=>d+' (KH)')].map(d=>d.slice(0,10).split('-').reverse().join('/')+(d.endsWith('(KH)')?' (KH)':'')).join(', ')||'—',
    status:data.closed?.[m.month]?.[name]?'Đã chốt':!m.complete?'Thiếu lịch':m.official==null?'Chưa có HC':m.official===m.actual?'✓ Khớp':'Lệch '+(m.actual-m.official)
  })));
  const cards=rows.map(r=>'<div class="leave-month"><div class="leave-month-top"><span>'+esc(r.month)+'</span><span>'+esc(r.code)+'</span></div><dl>'+[['HC',r.official],['Đã nghỉ',r.actual],['Dự kiến',r.plan]].map(([k,v])=>'<div><dt>'+k+'</dt><dd class="'+(v<0?'bad':'')+'">'+val(v)+'</dd></div>').join('')+'</dl><p class="leave-dates"><b>Ngày nghỉ / KH:</b> '+esc(r.dates)+'</p><p class="leave-check">Đối chiếu: '+esc(r.status)+'</p></div>').join('');
  const table=rows.map(r=>'<tr><td>'+esc(r.month)+'</td><td>'+esc(r.code)+'</td>'+cell(r.official)+cell(r.actual)+cell(r.plan)+'<td>'+esc(r.dates)+'</td><td>'+esc(r.status)+'</td></tr>').join('');
  dialog.innerHTML='<header><b id="leaveDetailTitle">'+esc(p.name)+' · Phép '+year+'</b><button id="closeLeaveDialog" type="button">Đóng</button></header><div class="scroll leave-desktop"><table><thead><tr><th>Tháng</th><th>Loại</th><th>HC</th><th>Đã nghỉ</th><th>Dự kiến</th><th>Ngày nghỉ / kế hoạch</th><th>Đối chiếu</th></tr></thead><tbody>'+table+'</tbody></table></div><div class="leave-mobile">'+cards+'</div>';
  dialog.setAttribute('aria-labelledby','leaveDetailTitle');$('closeLeaveDialog').onclick=()=>dialog.close();dialog.showModal();
 }

 async function importLeave(file){
  run(async()=>{
   if(!file){const res=await db.functions.invoke('cxr-roster-drive',{body:{source:'leave'}});if(res.error||!res.data?.arrayBuffer)throw Error('Drive chưa cấp quyền đọc file phép. Dùng Nhập Excel phép hoặc cấp quyền cho tài khoản dịch vụ.');file=res.data}
   if(!root.XLSX)await new Promise((ok,no)=>{const s=document.createElement('script');s.src='https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js';s.onload=ok;s.onerror=()=>no(Error('Không tải được SheetJS'));document.head.append(s)});
   const sheet=root.XLSX.read(await file.arrayBuffer(),{type:'array'}).Sheets['PHÉP '+year];if(!sheet)throw Error('Thiếu trang PHÉP '+year);
   const codes=data.groups.filter(Boolean).flatMap(g=>g.rows.map(r=>r[0])).filter(tracksLeave);
   const parsed=parseLeave(root.XLSX.utils.sheet_to_json(sheet,{header:1,defval:'',raw:true}),year,codes);
   if(!parsed.matched.length)throw Error('Không có mã khớp');
   if(!confirm('Đối chiếu '+parsed.matched.length+'/'+codes.length+' nhân sự:\n'+parsed.matched.join('\n')+'\nChưa ghép: '+(parsed.missing.join(', ')||'Không')+'\nCập nhật phép hành chính '+year+'?'))return;
   return rpc(db,'leave-import',{rev:data.rev,year,people:parsed.entries});
  });
 }

 function updateStamp(){
  const stamp=$('stamp');if(!stamp||!data)return;
  const format=v=>v&&Number.isFinite(Date.parse(v))?new Date(v).toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'}):'chưa rõ thời điểm';
  if(view==='schedule'&&liveGroups&&driveChecked)stamp.textContent=(driveState==='fresh'?'Drive · đã đọc lúc ':driveState==='loading'?'Drive · đang kiểm tra; lần thành công ':'Drive · lịch lưu tạm; lần thành công ')+format(driveChecked);
  else stamp.textContent=(view==='schedule'&&driveState==='loading'?'Đang kiểm tra Drive · ':'')+(data.synced?'Lịch công bố · '+format(data.synced):'Chưa có lịch công bố');
 }
 function draw(){
  if(!data)return;
  const current=today();if(date===now)date=current;now=current;
  year=date.slice(0,4);days=daysFor(data,year);
  $('date').value=date;
  $('period').textContent=(monthly?'Tháng '+date.slice(5,7)+'/':'Năm ')+year+' ⇄';
  updateStamp();
  groups=(view==='schedule'&&liveGroups?liveGroups:data.groups).map((g,i)=>g?.rows?{cb:i===0,items:g.rows.map(r=>effective({...g,days},r,data.closed)(year,monthly||view==='leave'?date.slice(0,7):'',data.grants[year]?.[r[0]],now,data.leaveSources))}:null).filter(Boolean);
  const simple=view==='leave';
  $('month').hidden=!simple;
  for(const id of ['date','period'])$(id).hidden=simple;
  $('today').textContent=simple?'Tháng này':'Tuần này';
  for(const id of ['prev','next'])$(id).setAttribute('aria-label',(simple?'Tháng':'Tuần')+(id==='prev'?' trước':' sau'));
  $('prev').onclick=()=>move(add(date,-7));$('next').onclick=()=>move(add(date,7));
  $('manage').replaceChildren();
  $('aiRoster').hidden=simple;
  if(!simple){const box=$('aiRoster');try{const ai=aiAnalyze(groups,data,date,now,previousGroups);const stale=driveState!=='fresh';box.innerHTML='<b>AI PHÂN TÍCH & ĐỀ XUẤT</b>'+((stale||ai.missing.length)?'<small>'+esc([stale?'Đang dùng lịch công bố/lưu tạm; chưa xác minh lịch mới.':'',...ai.missing].filter(Boolean).join(' · '))+'</small>':'')+(ai.issues.length?'<ul>'+ai.issues.map(x=>'<li>'+esc(x.message)+'</li>').join('')+'</ul>':'<div>'+(!stale&&!ai.missing.length?'Lịch làm việc cân đối – Không có đề xuất điều chỉnh.':'Chưa đủ dữ liệu để kết luận cân đối.')+'</div>');}catch{box.textContent='AI PHÂN TÍCH & ĐỀ XUẤT · Chưa phân tích được dữ liệu lịch; bảng lịch vẫn dùng bình thường.';}}
  if(simple){$('schedule').classList.remove('active');$('leave').classList.add('active');return monthPanel()}
  $('tables').innerHTML=groups.map(table).join('')||'Chưa có lịch';$('schedule').classList.toggle('active',view==='schedule');$('leave').classList.toggle('active',view==='leave');el.querySelectorAll('.leave-open').forEach(b=>b.onclick=()=>openLeaveDetails(b.dataset.person));
  el.querySelectorAll('.ratio').forEach(b=>b.onclick=()=>{const x=b.closest('.scroll')?.scrollLeft||0;sort=sort===-1?1:sort?0:-1;draw();el.querySelectorAll('.scroll').forEach(n=>n.scrollLeft=x)});
  if(!data.manager||editing)return;
  const people=groups.flatMap(g=>g.items).filter(p=>tracksLeave(p.name));
  const alerts=people.map(p=>[p.name,[p.times>4?'Vượt 4 lần':p.times===4?'Đã đủ 4 lần':p.times===3?'Còn 1 lần':'',p.left<0?'Vượt phép':'',p.expired?p.expired+' FC cần rà soát hạn':'',p.old<0?'Vượt FC':''].filter(Boolean).join(' · ')]).filter(r=>r[1]);
  const issues=people.filter(p=>p.issues.length);
  $('manage').innerHTML=`<nav><button id="edit">Quỹ phép & ngày lễ ${year}</button><button id="sync">Cập nhật từ Drive</button><button id="file">Nhập Excel lịch</button>${data.leaveAdmin?'<button id="leaveDrive">Cập nhật phép Drive</button><button id="leaveFile">Nhập Excel phép</button><input hidden type="file" id="leaveXlsx" accept=".xlsx">':''}<input hidden type="file" id="xlsx" accept=".xlsx"></nav>
  <details><summary>${alerts.length} cảnh báo · ${people.filter(p=>p.base==null).length} chưa nhập phép · ${issues.length} người có mã cần đối chiếu</summary>
  ${alerts.map(a=>esc(a.join(' · '))).join('<br>')}<hr>${issues.map(p=>esc(p.name+' · '+p.issues.join(', '))).join('<br>')}</details>
  <small>FC theo nguồn năm trước; rà soát sau 30/06, không tự trừ hoặc đổi mã. ${days.length<12?'Kiểm tra lịch lễ, Tết áp dụng tại đơn vị.':''}</small>`;
  $('edit').onclick=()=>settings(people);
  $('sync').onclick=()=>sync();
  $('file').onclick=()=>$('xlsx').click();
  $('xlsx').onchange=e=>{if(e.target.files[0])sync(e.target.files[0])};if(data.leaveAdmin){$('leaveDrive').onclick=()=>importLeave();$('leaveFile').onclick=()=>$('leaveXlsx').click();$('leaveXlsx').onchange=e=>{if(e.target.files[0])importLeave(e.target.files[0])}}
 }
 function controls(){el.querySelectorAll('main>nav>*,main>.tabs>*').forEach(x=>x.disabled=editing||busy||(!data&&x.id!=='refresh'))}
 function lock(value){editing=value;controls()}
 function settings(people){
  lock(true);
  const grants=data.grants[year]||{};
  $('manage').innerHTML=`<form><b>Phép ${year} · F và FC riêng biệt (nguồn hành chính ưu tiên F)</b>
  <div><span>Mã NV</span> Cấp F　 Cấp FC</div>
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
  busy=true;requestEpoch++;controls();$('msg').textContent='Đang xử lý…';
  try{const next=await fn();$('msg').textContent='';if(next){data=next;lock(false);draw()}}
  catch(e){$('msg').textContent=e.message}
  finally{busy=false;controls()}
 }
 function sync(file){
  run(async()=>{
   if(!file){
    const fresh=await fetchDrive();
    if(!confirm('Cập nhật lịch đã công bố từ Google Drive? Giữ nguyên hạn mức phép. Số cột ngày lỗi: '+(fresh.warnings?.length||0)))return;
    return rpc(db,'sync',{rev:data.rev,groups:fresh.groups});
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
 function move(d){if(!busy&&!editing&&d){date=d;draw()}}
 $('schedule').onclick=()=>{if(!editing){view='schedule';draw();void refreshOnEntry()}};$('leave').onclick=()=>{if(!editing){view='leave';draw()}};$('refresh').onclick=()=>{if(!editing)refreshOnEntry()};$('prev').onclick=()=>move(add(date,-7));$('next').onclick=()=>move(add(date,7));$('today').onclick=()=>move(today());
 $('date').onchange=e=>move(e.target.value);$('period').onclick=()=>{if(!busy&&!editing){monthly=!monthly;draw()}};
 $('search').oninput=e=>{if(!busy&&!editing){q=e.target.value.trim().toUpperCase();draw()}};
 async function fetchDrive(){
  const res=await db.functions.invoke('cxr-roster-drive',{body:{source:'schedule'}});
  const fresh=res.data;
  if(res.error){
   const status=res.error.context?.status;let details={};
   try{details=await res.error.context?.json()||{}}catch{}
   throw Error(driveErrorText(details.code,status,details.service_account,data?.leaveAdmin===true));
  }
  if(!Array.isArray(fresh?.groups)||fresh.groups.length!==2||!fresh.groups.every(g=>Array.isArray(g.dates)&&g.dates.length&&Array.isArray(g.rows)&&g.rows.length)||!Number.isFinite(Date.parse(fresh.checked_at)))throw Error('Dữ liệu lịch Google Drive không hợp lệ.');
  return fresh;
 }
 async function refreshOnEntry(){
  if(busy||editing||reading)return;
  reading=true;driveState='loading';updateStamp();let epoch=requestEpoch;
  try{
   await run(()=>rpc(db,'read'));epoch=requestEpoch;
   if(!host.isConnected||!data)return;
   $('msg').textContent='Đang kiểm tra lịch mới từ Google Drive…';
   const fresh=await fetchDrive();
   if(!host.isConnected||epoch!==requestEpoch||editing||busy)return;
   previousGroups=liveGroups||null;liveGroups=fresh.groups;driveChecked=fresh.checked_at;driveState='fresh';draw();$('msg').textContent=fresh.warnings?.length?'Bỏ trống '+fresh.warnings.length+' cột có ngày ghi sai ở nguồn.':'Đã đọc lịch mới nhất từ Google Drive.';
  }catch(e){if(host.isConnected&&epoch===requestEpoch&&!editing&&!busy){
   driveState='stale';
   if(liveGroups&&data?.synced&&Date.parse(data.synced)>Date.parse(driveChecked)){liveGroups=null;driveChecked=null;}
   draw();$('msg').textContent=e.message+(liveGroups?' Đang hiển thị lịch Drive lưu tạm.':' Đang hiển thị lịch công bố gần nhất.');
  }}
  finally{reading=false;if(driveState==='loading'){driveState='stale';updateStamp();}}
 }
 host.rosterRefresh=refreshOnEntry;controls();refreshOnEntry();
}
root.CxrRoster={mount,admin,aiVersion:AI_VERSION};

})(globalThis);

