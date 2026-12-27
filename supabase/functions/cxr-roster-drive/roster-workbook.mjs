// Minimal, read-only XLSX reader for the two roster tables. No whole-workbook
// spreadsheet engine or dependency; no macros, styles, formulas or other sheets executed.
const MAX_ROWS=40,MAX_COLS=720,MAX_XML=16*1024*1024,MAX_SMALL=2*1024*1024;
const decoder=new TextDecoder('utf-8',{fatal:true});
const u16=(v,o)=>v.getUint16(o,true),u32=(v,o)=>v.getUint32(o,true);
function xmlText(s){
 return s.replace(/&(#x[\da-fA-F]+|#\d+|amp|lt|gt|quot|apos);/g,(_,x)=>{
  if(x[0]==='#'){const n=x[1]==='x'?parseInt(x.slice(2),16):parseInt(x.slice(1),10);return n>=0&&n<=0x10ffff?String.fromCodePoint(n):''}
  return {amp:'&',lt:'<',gt:'>',quot:'"',apos:"'"}[x];
 });
}
function attr(s,name){
 const esc=name.replace(/[.*+?^$\x7b\x7d()|[\]\\]/g,'\\$&');
 const m=s.match(new RegExp('(?:^|\\s)'+esc+'\\s*=\\s*("([^"]*)"|\'([^\']*)\')'));
 return m?xmlText(m[2]??m[3]):'';
}
function textTags(s){return [...s.matchAll(/<(?:\w+:)?t(?:\s[^>]*?)?>([\s\S]*?)<\/(?:\w+:)?t>/g)].map(m=>xmlText(m[1])).join('')}
function zipEntries(bytes){
 const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);let e=-1;
 for(let i=bytes.length-22;i>=Math.max(0,bytes.length-65557);i--)if(u32(v,i)===0x06054b50&&i+22+u16(v,i+20)===bytes.length){e=i;break}
 if(e<0||u16(v,e+4)!==0||u16(v,e+6)!==0)throw Error('XLSX ZIP directory invalid');
 const count=u16(v,e+10),length=u32(v,e+12),start=u32(v,e+16);
 if(count>1000||start+length>e)throw Error('XLSX ZIP directory exceeds limits');
 const entries=new Map();let p=start;
 for(let i=0;i<count;i++){
  if(p+46>e||u32(v,p)!==0x02014b50)throw Error('XLSX ZIP entry invalid');
  const flags=u16(v,p+8),method=u16(v,p+10),compressed=u32(v,p+20),size=u32(v,p+24),n=u16(v,p+28),extra=u16(v,p+30),comment=u16(v,p+32),local=u32(v,p+42);
  if(p+46+n+extra+comment>e)throw Error('XLSX ZIP entry bounds');
  const name=decoder.decode(bytes.subarray(p+46,p+46+n));
  if(entries.has(name))throw Error('XLSX ZIP duplicate entry');
  entries.set(name,{flags,method,compressed,size,local});p+=46+n+extra+comment;
 }
 async function read(name,max=MAX_SMALL){
  const z=entries.get(name);if(!z)throw Error('Thiếu thành phần XLSX');
  if(z.size>max||z.compressed>MAX_XML||(z.flags&1)||![0,8].includes(z.method)||z.local+30>start||u32(v,z.local)!==0x04034b50)throw Error('XLSX ZIP entry exceeds limits');
  const begin=z.local+30+u16(v,z.local+26)+u16(v,z.local+28),end=begin+z.compressed;
  if(end>start)throw Error('XLSX ZIP data bounds');
  if(z.method===0){if(z.size!==z.compressed)throw Error('XLSX ZIP size mismatch');return decoder.decode(bytes.subarray(begin,end))}
  const stream=new Blob([bytes.subarray(begin,end)]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  const reader=stream.getReader();const dest=new Uint8Array(z.size);let used=0;
  try{while(true){const {value,done}=await reader.read();if(done)break;if(used+value.length>z.size||used+value.length>max)throw Error('XLSX ZIP decompressed size exceeds limit');dest.set(value,used);used+=value.length}}finally{await reader.cancel().catch(()=>{})}
  if(used!==z.size)throw Error('XLSX ZIP decompressed size mismatch');
  return decoder.decode(dest);
 }
 return {read,has:name=>entries.has(name)};
}
const specs=[['Lịch Làm 2026','2025-07-01','2026-12-31'],['Lịch Làm 2027','2027-01-01','2027-12-31']];
function excelDate(s,date1904){
 if(!/^\d+(?:\.\d+)?$/.test(s))return s;
 const serial=Number(s);if(!Number.isFinite(serial)||serial<20000||serial>80000)return s;
 const d=new Date((Math.floor(serial)+(date1904?-24107:-25569))*86400000);
 return d.toISOString().slice(0,10).split('-').reverse().join('/');
}
function readRows(xml,shared,date1904){
 const rows=Array.from({length:MAX_ROWS},()=>[]);let last=0;
 const re=/<row\b([^>]*?)>/g;let m;
 while((m=re.exec(xml))){
  const row=Number(attr(m[1],'r'));if(!Number.isInteger(row)||row<=last)throw Error('XLSX row order invalid');last=row;
  if(row>MAX_ROWS)break;
  if(m[1].trim().endsWith('/'))continue;
  const end=xml.indexOf('</row>',re.lastIndex);if(end<0)throw Error('XLSX row not closed');
  const segment=xml.slice(re.lastIndex,end);re.lastIndex=end+6;
  if(segment.length>MAX_SMALL)throw Error('XLSX row too large');
  for(const c of segment.matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)){
   const ref=attr(c[1],'r'),rc=ref.match(/^([A-Z]+)(\d+)$/);
   if(!rc||Number(rc[2])!==row)throw Error('XLSX cell coordinate invalid');
   const col=[...rc[1]].reduce((n,v)=>n*26+v.charCodeAt(0)-64,0)-1;
   if(col>=MAX_COLS)continue;
   const type=attr(c[1],'t'),body=c[2]||'';
   const value=body.match(/<v(?:\s[^>]*)?>([\s\S]*?)<\/v>/);let s=value?xmlText(value[1]):'';
   if(type==='s'&&s!==''){const i=Number(s);if(!Number.isInteger(i)||i<0||i>=shared.length)throw Error('XLSX shared string invalid');s=shared[i]}
   else if(type==='inlineStr')s=textTags(body);
   else if(type==='d'&&/^\d{4}-\d{2}-\d{2}/.test(s))s=s.slice(0,10).split('-').reverse().join('/');
   if(s!=='')rows[row-1][col]=s;
  }
 }
 const split=rows.findIndex(r=>String(r[0]??'').trim().toUpperCase()==='HỌ VÀ TÊN');
 const total=r=>/^TỔNG/i.test(String(r[0]??'').trim());
 if(split<4||!rows.slice(2,split).some(total)||!rows.slice(split+2).some(total))throw Error('Bảng lịch chính vượt vùng đọc an toàn hoặc thiếu dòng tổng');
 // Only date headers may use Excel numeric serials. Other numeric values remain literal.
 for(const i of [1,split+1])rows[i]=rows[i].map(v=>excelDate(String(v??''),date1904));
 return rows;
}
export async function readRosterWorkbook(input){
 const bytes=input instanceof Uint8Array?input:new Uint8Array(input);
 if(bytes.length>8*1024*1024)throw Error('XLSX file exceeds limit');
 const zip=zipEntries(bytes),wb=await zip.read('xl/workbook.xml'),rel=await zip.read('xl/_rels/workbook.xml.rels');
 const rels=new Map();
 for(const m of rel.matchAll(/<Relationship\b([^>]*?)\/?>(?:<\/Relationship>)?/g)){
  if(attr(m[1],'TargetMode').toLowerCase()==='external')continue;
  const id=attr(m[1],'Id'),target=attr(m[1],'Target'),type=attr(m[1],'Type');
  if(!type.endsWith('/worksheet'))continue;
  const path=target.startsWith('/')?target.slice(1):'xl/'+target;
  if(/^xl\/worksheets\/[a-zA-Z0-9_.-]+\.xml$/.test(path))rels.set(id,path);
 }
 const sheets=new Map();
 for(const m of wb.matchAll(/<sheet\b([^>]*?)\/?>(?:<\/sheet>)?/g)){const name=attr(m[1],'name'),id=attr(m[1],'r:id');if(name&&rels.has(id))sheets.set(name,rels.get(id))}
 const shared=zip.has('xl/sharedStrings.xml')?[...(await zip.read('xl/sharedStrings.xml')).matchAll(/<si(?:\s[^>]*)?>([\s\S]*?)<\/si>/g)].map(m=>textTags(m[1])):[];
 const date1904=/\bdate1904\s*=\s*["'](?:1|true)["']/i.test(wb);
 const result=[];
 for(const [name,start,end] of specs){const path=sheets.get(name);if(!path)throw Error('Thiếu trang '+name);result.push({rows:readRows(await zip.read(path,MAX_XML),shared,date1904),start,end})}
 return result;
}
