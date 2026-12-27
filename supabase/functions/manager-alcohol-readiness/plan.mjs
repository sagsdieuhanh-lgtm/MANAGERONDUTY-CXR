// V2.23: Planning only, never a completed inspection or signature.
export const CODES=Object.freeze(['NGHIACD','KIENNT','LONGNG','HUYND','THANGDT','DUCHM','CUONGNV']);
export function candidateFor(roster,date,shift){
 if(!['S','T'].includes(shift)||!/^\d{4}-\d{2}-\d{2}$/.test(date))return {state:'INVALID'};
 const group=roster?.groups?.[0];if(!group||!Array.isArray(group.dates)||!Array.isArray(group.rows))return {state:'ROSTER_INVALID'};
 if(roster.warnings?.some(x=>x.group===0&&x.date===date))return {state:'ROSTER_WARNING'};
 const idx=group.dates.indexOf(date);if(idx<0||idx!==group.dates.lastIndexOf(date))return {state:'DATE_UNAVAILABLE'};
 const codes=group.rows.map(r=>r?.[0]);if(codes.length!==CODES.length||new Set(codes).size!==CODES.length||CODES.some(c=>!codes.includes(c)))return {state:'ROSTER_MAPPING_REQUIRED'};
 if(group.rows.some(r=>!Array.isArray(r[1])||r[1].length!==group.dates.length))return {state:'ROSTER_INCOMPLETE'};
 for(const row of group.rows){
  const duty=row[1][idx];
  if(!duty)return {state:'ROSTER_INCOMPLETE'}; // unknown before candidate: cannot prove row order.
  if((shift==='S'?['S']:['C','T']).includes(duty))return {state:'CANDIDATE',code:row[0]};
 }
 return {state:'NO_ELIGIBLE'};
}
export function monthFolder(date,root,folders){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(Date.parse(date))||new Date(date).toISOString().slice(0,10)!==date)return null;
 if(root?.name!==date.slice(0,4)||root?.trashed||root?.mimeType!=='application/vnd.google-apps.folder')return null;
 const month=Number(date.slice(5,7));
 const found=folders.filter(f=>!f.trashed&&f.mimeType==='application/vnd.google-apps.folder'&&new RegExp('^Tháng\\s+0?'+month+'$','i').test(f.name)&&f.parents?.includes(root.id));
 return found.length===1?found[0]:null;
}
