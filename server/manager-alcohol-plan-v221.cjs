'use strict';
// Pure, unconnected planning functions. No report is generated or transmitted.
const STAFF=Object.freeze(['Chu Đại Nghĩa','Nguyễn Trung Kiên','Nguyễn Giang Long','Ngô Việt Cương','Nguyễn Đăng Huy','Đào Toàn Thắng','Hoàng Minh Đức']);
function slotAt(now){
 const local=new Date(new Date(now).getTime()+7*3600000);
 if(!Number.isFinite(local.getTime()))return null;
 const h=local.getUTCHours(),m=local.getUTCMinutes();
 if(![8,18].includes(h)||![30,35,40,45].includes(m))return null;
 return {date:local.toISOString().slice(0,10),shift:h===8?'S':'T',slot:(m-30)/5};
}
function selectInspector(rows,shift,mapping,{acceptC=false}={}){
 if(!Array.isArray(rows)||!['S','T'].includes(shift)||!mapping||STAFF.some(n=>typeof mapping[n]!=='string'||!mapping[n].trim())||new Set(STAFF.map(n=>mapping[n])).size!==STAFF.length)return null;
 const shifts=shift==='T'&&acceptC?['T','C']:[shift];
 // Row order is authoritative; duplicate codes mean the roster cannot be trusted.
 const codes=rows.map(r=>r?.code);
 if(new Set(codes).size!==codes.length)return null;
 const permitted=new Set(STAFF.map(n=>mapping[n]));
 const row=rows.find(r=>permitted.has(r?.code)&&shifts.includes(r.shift)&&r.eligible===true);
 return row?{code:row.code,name:STAFF.find(n=>mapping[n]===row.code)}:null;
}
function resolveMonth(date,year,folders){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(Date.parse(date))||new Date(date).toISOString().slice(0,10)!==date||String(year)!==date.slice(0,4))return null;
 const month=Number(date.slice(5,7));
 if(!Array.isArray(folders))return null;
 const matches=folders.filter(f=>f?.mimeType==='application/vnd.google-apps.folder'&&f.trashed!==true&&new RegExp('^Tháng\\s+0?'+month+'$','i').test(f.name)&&typeof f.id==='string'&&f.id);
 return matches.length===1?matches[0].id:null;
}
module.exports={STAFF,slotAt,selectInspector,resolveMonth};
