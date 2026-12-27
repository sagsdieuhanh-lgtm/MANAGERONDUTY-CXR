// Parse only the two official scheduling tables; never return other workbook cells.
const day=d=>d.toISOString().slice(0,10);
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

export function parseRosterSheets(sheets){
 const merged=[new Map(),new Map()], dates=new Set(), warnings=[];
 for(const {rows,start,end} of sheets){
  const split=rows.findIndex(r=>String(r[0]??'').trim().toUpperCase()==='HỌ VÀ TÊN');
  if(split<4)throw Error('Thiếu nhóm nhân viên');
  for(const [g,h] of [0,split].entries()){
   let d=new Date(start+'T00:00:00Z');const cols=[];
   for(let i=1;i<rows[h].length;i++){
    const label=String(rows[h][i]??'').trim().toUpperCase();
    if(!label||label==='TOTAL')continue;
    const weekday=d.getUTCDay(),iso=day(d);
    if(iso>end)break;
    if(!(weekday?label==='THỨ '+(weekday+1):['CN','CHỦ NHẬT'].includes(label)))throw Error('Sai thứ '+iso);
    const raw=String(rows[h+1][i]??'').trim(),match=raw.match(/^(\d{1,2})\/(\d{1,2})(?:\/\d{2,4})?$/);
    if(!match||+match[1]!==d.getUTCDate()||+match[2]!==d.getUTCMonth()+1)warnings.push({group:g,date:iso});
    else cols.push([i,iso]);dates.add(iso);d.setUTCDate(d.getUTCDate()+1);
   }
   if(day(d)<=end||!cols.length)throw Error('Lịch thiếu ngày');
   let count=0;
   for(let i=h+2;i<rows.length;i++){
    const name=String(rows[i][0]??'').trim().toUpperCase();
    if(/^TỔNG/.test(name))break;if(!name)continue;
    if(!/^[\p{L}0-9 _.-]{2,40}$/u.test(name))throw Error('Mã nhân viên không hợp lệ');
    count++;const record=merged[g].get(name)||new Map();
    for(const [c,date] of cols)record.set(date,normalize(rows[i][c]));
    merged[g].set(name,record);
   }
   if(!count)throw Error('Thiếu nhân sự');
  }
 }
 const days=[...dates].sort();
 return {groups:merged.map(group=>({dates:days,rows:[...group].map(([name,vals])=>[name,days.map(d=>vals.get(d)||'')])})),warnings};
}
